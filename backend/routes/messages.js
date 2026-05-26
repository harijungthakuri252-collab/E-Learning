const express = require('express');
const router = express.Router();
const path = require('path');
const Message = require('../models/Message');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { uploadChatFile } = require('../config/multer');

// Get all teachers (for students to chat with)
router.get('/teachers', authenticate, async (req, res) => {
  try {
    const teachers = await User.find({ role: 'teacher', isActive: true })
      .select('name subjects assignedClasses');
    res.json({ teachers });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all students (for teachers to chat with — teachers/admins only)
router.get('/students', authenticate, async (req, res) => {
  try {
    if (!['teacher', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const filter = { role: 'student', isActive: true };
    // Teachers only see students in their assigned classes
    if (req.user.role === 'teacher' && req.user.assignedClasses?.length > 0) {
      filter.class = { $in: req.user.assignedClasses };
    }
    const students = await User.find(filter).select('name class section');
    res.json({ students });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get conversation with a user
router.get('/:userId', authenticate, async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [
        { senderId: req.user._id, receiverId: req.params.userId },
        { senderId: req.params.userId, receiverId: req.user._id }
      ]
    })
      .populate('senderId', 'name role')
      .populate('receiverId', 'name role')
      .sort({ createdAt: 1 });
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Send text message
router.post('/', authenticate, async (req, res) => {
  try {
    const { receiverId, message } = req.body;
    if (!receiverId) return res.status(400).json({ message: 'receiverId is required' });
    if (!message || !message.trim()) return res.status(400).json({ message: 'Message cannot be empty' });

    const newMessage = new Message({
      senderId: req.user._id,
      receiverId,
      message: message.trim()
    });
    await newMessage.save();
    await newMessage.populate('senderId receiverId', 'name role');
    res.status(201).json({ message: 'Message sent', data: newMessage });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Send file/image/video message
router.post('/upload', authenticate, (req, res) => {
  uploadChatFile(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    try {
      const { receiverId, message } = req.body;
      if (!receiverId) return res.status(400).json({ message: 'receiverId is required' });
      if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

      const ext = path.extname(req.file.originalname).toLowerCase();
      const imageExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
      const videoExts = ['.mp4', '.avi', '.mov', '.mkv'];
      let fileType = 'file';
      if (imageExts.includes(ext)) fileType = 'image';
      else if (videoExts.includes(ext)) fileType = 'video';

      // Save buffer to local disk
      const fs = require('fs');
      const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const filename = unique + ext;
      fs.writeFileSync(path.join(__dirname, '..', 'uploads', 'chat', filename), req.file.buffer);

      const newMessage = new Message({
        senderId: req.user._id,
        receiverId,
        message: message || '',
        attachment: {
          filename,
          originalName: req.file.originalname,
          url: `/uploads/chat/${filename}`,
          mimetype: req.file.mimetype,
          size: req.file.size,
          fileType
        }
      });
      await newMessage.save();
      await newMessage.populate('senderId receiverId', 'name role');
      res.status(201).json({ message: 'File sent', data: newMessage });
    } catch (error) {
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  });
});

// Mark messages as read
router.put('/read/:userId', authenticate, async (req, res) => {
  try {
    await Message.updateMany(
      { senderId: req.params.userId, receiverId: req.user._id, isRead: false },
      { isRead: true }
    );
    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get unread count total
router.get('/unread/count', authenticate, async (req, res) => {
  try {
    const count = await Message.countDocuments({ receiverId: req.user._id, isRead: false });
    res.json({ unreadCount: count });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get unread count per sender
router.get('/unread/by-sender', authenticate, async (req, res) => {
  try {
    const unread = await Message.aggregate([
      { $match: { receiverId: req.user._id, isRead: false } },
      { $group: { _id: '$senderId', count: { $sum: 1 } } }
    ]);
    const map = {};
    unread.forEach(u => { map[u._id.toString()] = u.count; });
    res.json({ unreadBySender: map });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
