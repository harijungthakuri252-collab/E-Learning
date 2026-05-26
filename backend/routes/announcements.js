const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { authenticate, authorize } = require('../middleware/auth');
const Notification = require('../models/Notification');
const User = require('../models/User');

// Simple Announcement model inline
const announcementSchema = new mongoose.Schema({
  title:     { type: String, required: true },
  message:   { type: String, required: true },
  authorId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  authorRole:{ type: String, enum: ['admin','teacher'], required: true },
  targetClass: { type: String, default: 'all' }, // 'all' or specific class
  pinned:    { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const Announcement = mongoose.models.Announcement || mongoose.model('Announcement', announcementSchema);

// Get announcements (student/teacher/admin)
router.get('/', authenticate, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'student') {
      filter = { $or: [{ targetClass: 'all' }, { targetClass: req.user.class }] };
    }
    const announcements = await Announcement.find(filter)
      .populate('authorId', 'name role')
      .sort({ pinned: -1, createdAt: -1 })
      .limit(20);
    res.json({ announcements });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Create announcement (admin or teacher)
router.post('/', authenticate, authorize('admin', 'teacher'), async (req, res) => {
  try {
    const { title, message, targetClass, pinned } = req.body;
    if (!title?.trim() || !message?.trim()) return res.status(400).json({ message: 'Title and message required' });

    const ann = await Announcement.create({
      title: title.trim(),
      message: message.trim(),
      authorId: req.user._id,
      authorRole: req.user.role,
      targetClass: targetClass || 'all',
      pinned: !!pinned
    });

    // Notify students
    const filter = targetClass && targetClass !== 'all'
      ? { role: 'student', class: targetClass }
      : { role: 'student' };
    const students = await User.find(filter).select('_id');
    if (students.length > 0) {
      await Notification.insertMany(students.map(s => ({
        userId: s._id,
        title: `📢 ${title.trim()}`,
        message: message.trim().substring(0, 100),
        type: 'general',
        relatedId: ann._id
      })));
    }

    res.status(201).json({ announcement: ann });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Delete announcement
router.delete('/:id', authenticate, authorize('admin', 'teacher'), async (req, res) => {
  try {
    await Announcement.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;
