const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');

// All student routes require authentication and student role
router.use(authenticate);
router.use(authorize('student'));

// Get student profile
router.get('/profile', async (req, res) => {
  res.json({ student: req.user });
});

// Get student dashboard
router.get('/dashboard', async (req, res) => {
  res.json({
    message: 'Student dashboard',
    class: req.user.class
  });
});

module.exports = router;
