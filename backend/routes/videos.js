const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const Video = require('../models/Video');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadVideoWithThumbnail } = require('../config/multer');
const { uploadFileToCloudinary, uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const cloudinary = require('cloudinary').v2;

// ── Generate signed upload params for direct browser → Cloudinary upload ──
// This lets the browser upload directly to Cloudinary, bypassing the server entirely.
router.get('/upload-signature', authenticate, authorize('teacher', 'admin'), (req, res) => {
  const timestamp = Math.round(Date.now() / 1000);
  const folder = 'elearning/videos';
  const paramsToSign = { folder, timestamp };

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET
  );

  res.json({
    signature,
    timestamp,
    folder,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/video/upload`,
  });
});

// ── Local video streaming (fallback for old locally-stored videos) ──
router.get('/stream/:filename', authenticate, (req, res) => {
  const filePath = path.join(__dirname, '..', 'uploads', 'videos', req.params.filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'File not found' });

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + 1024 * 1024, fileSize - 1);
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': 'video/mp4',
      'Cache-Control': 'public, max-age=3600',
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=3600',
    });
    fs.createReadStream(filePath).pipe(res);
  }
});

// ── Serve local thumbnails (fallback) ──
router.get('/thumbnail/:filename', (req, res) => {
  const filePath = path.join(__dirname, '..', 'uploads', 'thumbnails', req.params.filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'Thumbnail not found' });
  res.sendFile(filePath);
});

// ── Get all videos ──
router.get('/', authenticate, async (req, res) => {
  try {
    const { subject, class: className } = req.query;
    let filter = {};

    if (req.user.role === 'student') {
      const SchoolStructure = require('../models/SchoolStructure');
      const structure = await SchoolStructure.findOne();
      filter.class = req.user.class;
      if (structure) {
        const classData = structure.classes.find(c => c.name === req.user.class);
        if (classData && classData.subjects.length > 0) {
          filter.subject = { $in: classData.subjects };
        }
      }
      if (subject && subject !== 'all') filter.subject = subject;
    } else if (req.user.role === 'teacher') {
      filter.teacherId = req.user._id;
      if (subject) filter.subject = subject;
      if (className) filter.class = className;
    }

    const videos = await Video.find(filter)
      .populate('teacherId', 'name')
      .sort({ createdAt: -1 });

    res.json({ videos });
  } catch (error) {
    console.error('GET /api/videos error:', error.message);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Save video metadata after direct Cloudinary upload ──
// Called by the frontend AFTER it has uploaded the file directly to Cloudinary.
// No file transfer through the server — just saves the URL and metadata.
router.post('/save', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const { title, description, subject, class: className, videoUrl, thumbnailUrl, cloudinaryPublicId, duration } = req.body;

    if (!title?.trim()) return res.status(400).json({ message: 'Title is required' });
    if (!description?.trim()) return res.status(400).json({ message: 'Description is required' });
    if (!subject) return res.status(400).json({ message: 'Subject is required' });
    if (!className) return res.status(400).json({ message: 'Class is required' });
    if (!videoUrl) return res.status(400).json({ message: 'Video URL is required' });

    // Auto-generate thumbnail from Cloudinary if not provided
    let finalThumbnail = thumbnailUrl || '';
    if (!finalThumbnail && cloudinaryPublicId) {
      finalThumbnail = cloudinary.url(cloudinaryPublicId, {
        resource_type: 'video',
        format: 'jpg',
        transformation: [{ width: 640, height: 360, crop: 'fill' }, { start_offset: '3' }]
      });
    }

    const video = new Video({
      title: title.trim(),
      description: description.trim(),
      subject,
      class: className,
      teacherId: req.user._id,
      videoUrl,
      thumbnail: finalThumbnail,
      duration: duration || '',
      isUploaded: true,
      cloudinaryPublicId: cloudinaryPublicId || null,
    });

    await video.save();

    const students = await User.find({ role: 'student', class: className });
    const notifications = students.map(s => ({
      userId: s._id,
      title: 'New Video Tutorial',
      message: `New video "${title.trim()}" for ${subject}`,
      type: 'video',
      relatedId: video._id
    }));
    if (notifications.length > 0) await Notification.insertMany(notifications);

    res.status(201).json({ message: 'Video saved', video });
  } catch (error) {
    console.error('Video save error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Upload video (teacher only) — stored on Cloudinary CDN ──
router.post('/', authenticate, authorize('teacher', 'admin'), (req, res) => {
  uploadVideoWithThumbnail(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });

    try {
      const { title, description, subject, class: className, duration, videoUrl } = req.body;

      if (!title || !title.trim()) return res.status(400).json({ message: 'Title is required' });
      if (/^\d+$/.test(title.trim())) return res.status(400).json({ message: 'Title cannot be numbers only' });
      if (!description || !description.trim()) return res.status(400).json({ message: 'Description is required' });
      if (!subject) return res.status(400).json({ message: 'Subject is required' });
      if (!className) return res.status(400).json({ message: 'Class is required' });

      const videoFile = req.files?.video?.[0];
      const thumbFile = req.files?.thumbnail?.[0];

      let finalVideoUrl = videoUrl || '';
      let thumbnailUrl = '';
      let videoPublicId = null;

      if (videoFile) {
        // File is on disk — stream it to Cloudinary (no RAM buffering, handles large files)
        const videoPath = path.join(__dirname, '..', 'uploads', 'videos', videoFile.filename);
        console.log(`Uploading to Cloudinary: ${videoFile.originalname} (${(videoFile.size / 1024 / 1024).toFixed(1)} MB)`);

        try {
          const result = await uploadFileToCloudinary(
            videoPath,
            'elearning/videos',
            videoFile.originalname
          );
          finalVideoUrl = result.url;
          videoPublicId = result.publicId;
          console.log('Video on Cloudinary CDN:', finalVideoUrl);

          // Delete the local temp file after successful Cloudinary upload
          fs.unlink(videoPath, () => {});

          // Auto-generate thumbnail from Cloudinary video transformation
          if (!thumbFile) {
            const cloudinaryLib = require('cloudinary').v2;
            thumbnailUrl = cloudinaryLib.url(result.publicId, {
              resource_type: 'video',
              format: 'jpg',
              transformation: [
                { width: 640, height: 360, crop: 'fill' },
                { start_offset: '3' }
              ]
            });
          }
        } catch (cloudErr) {
          // Cloudinary upload failed — keep the local file as fallback
          console.error('Cloudinary upload failed, keeping local file:', cloudErr.message);
          finalVideoUrl = `/api/videos/stream/${videoFile.filename}`;
        }
      }

      if (thumbFile) {
        // Thumbnail is on disk — upload to Cloudinary
        const thumbPath = path.join(__dirname, '..', 'uploads', 'thumbnails', thumbFile.filename);
        try {
          const result = await uploadFileToCloudinary(
            thumbPath,
            'elearning/thumbnails',
            thumbFile.originalname
          );
          thumbnailUrl = result.url;
          fs.unlink(thumbPath, () => {});
        } catch (e) {
          // Keep local thumbnail as fallback
          thumbnailUrl = `/api/videos/thumbnail/${thumbFile.filename}`;
        }
      }

      if (!finalVideoUrl) {
        return res.status(400).json({ message: 'Please provide a video URL or upload a video file' });
      }

      // YouTube URL validation (only when no file uploaded)
      if (!videoFile && finalVideoUrl) {
        const ytPattern = /^https:\/\/(www\.)?(youtube\.com\/embed\/|youtu\.be\/)[\w-]{11}/;
        if (!ytPattern.test(finalVideoUrl)) {
          return res.status(400).json({ message: 'Invalid YouTube URL. Use embed format: https://www.youtube.com/embed/VIDEO_ID' });
        }
        const ytMatch = finalVideoUrl.match(/(?:embed\/|youtu\.be\/)([\w-]{11})/);
        if (ytMatch && !thumbnailUrl) {
          thumbnailUrl = `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
        }
      }

      const video = new Video({
        title: title.trim(),
        description: description.trim(),
        subject,
        class: className,
        teacherId: req.user._id,
        videoUrl: finalVideoUrl,
        thumbnail: thumbnailUrl,
        duration: duration || '',
        isUploaded: !!videoFile,
        cloudinaryPublicId: videoPublicId,
      });

      await video.save();

      const students = await User.find({ role: 'student', class: className });
      const notifications = students.map(student => ({
        userId: student._id,
        title: 'New Video Tutorial',
        message: `New video "${title.trim()}" for ${subject}`,
        type: 'video',
        relatedId: video._id
      }));
      if (notifications.length > 0) await Notification.insertMany(notifications);

      res.status(201).json({ message: 'Video uploaded', video });
    } catch (error) {
      console.error('Video upload error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  });
});

// ── Edit video metadata ──
router.put('/:id', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: 'Video not found' });
    if (req.user.role === 'teacher' && video.teacherId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized' });

    const { title, description, subject, class: className } = req.body;
    if (title?.trim()) video.title = title.trim();
    if (description?.trim()) video.description = description.trim();
    if (subject) video.subject = subject;
    if (className) video.class = className;
    await video.save();
    res.json({ message: 'Video updated', video });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Increment video views — deduplicated per user per session ──
router.put('/:id/view', authenticate, async (req, res) => {
  try {
    const WatchHistory = require('../models/WatchHistory');
    // Only count a view if the user hasn't watched this video in the last hour
    const recentView = await WatchHistory.findOne({
      studentId: req.user._id,
      videoId: req.params.id,
      lastWatched: { $gte: new Date(Date.now() - 60 * 60 * 1000) }
    });

    if (!recentView) {
      await Video.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
    }

    res.json({ message: 'View recorded' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Save watch progress ──
router.put('/:id/progress', authenticate, async (req, res) => {
  try {
    const { watchedSeconds, duration } = req.body;
    const watchedPercent = duration > 0 ? Math.round((watchedSeconds / duration) * 100) : 0;
    const completed = watchedPercent >= 90;

    const WatchHistory = require('../models/WatchHistory');
    await WatchHistory.findOneAndUpdate(
      { studentId: req.user._id, videoId: req.params.id },
      { watchedSeconds, duration, watchedPercent, completed, lastWatched: new Date() },
      { upsert: true, new: true }
    );
    res.json({ message: 'Progress saved', watchedPercent });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Get watch history for current user ──
router.get('/history/me', authenticate, async (req, res) => {
  try {
    const WatchHistory = require('../models/WatchHistory');
    const history = await WatchHistory.find({ studentId: req.user._id })
      .populate('videoId', 'title subject thumbnail teacherId')
      .sort({ lastWatched: -1 })
      .limit(20);
    res.json({ history });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Get single video progress ──
router.get('/:id/progress', authenticate, async (req, res) => {
  try {
    const WatchHistory = require('../models/WatchHistory');
    const record = await WatchHistory.findOne({ studentId: req.user._id, videoId: req.params.id });
    res.json({ progress: record || null });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Get notes for a video ──
router.get('/:id/notes', authenticate, async (req, res) => {
  try {
    const VideoNote = require('../models/VideoNote');
    const record = await VideoNote.findOne({ studentId: req.user._id, videoId: req.params.id });
    res.json({ notes: record?.notes || [] });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Save notes for a video ──
router.put('/:id/notes', authenticate, async (req, res) => {
  try {
    const { notes } = req.body;
    const VideoNote = require('../models/VideoNote');
    await VideoNote.findOneAndUpdate(
      { studentId: req.user._id, videoId: req.params.id },
      { notes, updatedAt: new Date() },
      { upsert: true, new: true }
    );
    res.json({ message: 'Notes saved' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── Delete video ──
router.delete('/:id', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: 'Video not found' });

    if (req.user.role === 'teacher' && video.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this video' });
    }

    // Delete from Cloudinary if stored there
    if (video.cloudinaryPublicId) {
      await deleteFromCloudinary(video.cloudinaryPublicId, 'video');
      console.log('Deleted from Cloudinary:', video.cloudinaryPublicId);
    } else if (video.isUploaded && video.videoUrl) {
      // Delete old locally-stored file
      const filename = path.basename(video.videoUrl);
      const filePath = path.join(__dirname, '..', 'uploads', 'videos', filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    await Video.findByIdAndDelete(req.params.id);
    res.json({ message: 'Video deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
