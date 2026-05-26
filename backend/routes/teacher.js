const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');

// All teacher routes require authentication and teacher role
router.use(authenticate);
router.use(authorize('teacher'));

// Get teacher profile
router.get('/profile', async (req, res) => {
  res.json({ teacher: req.user });
});

// Get students (for teacher's classes)
router.get('/students', async (req, res) => {
  try {
    const students = await User.find({ role: 'student' }).select('-password');
    res.json({ students });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
