const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Assignment = require('../models/Assignment');
const Video = require('../models/Video');
const Quiz = require('../models/Quiz');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.use(authorize('admin'));

// Get all users
router.get('/users', async (req, res) => {
  try {
    const { role } = req.query;
    const filter = role ? { role } : {};
    const users = await User.find(filter).select('-password');
    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Assign classes to teacher
router.put('/teachers/:id/assign-classes', async (req, res) => {
  try {
    const { assignedClasses, subjects } = req.body;

    const teacher = await User.findByIdAndUpdate(
      req.params.id,
      { assignedClasses, subjects },
      { new: true }
    ).select('-password');

    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    res.json({ message: 'Classes assigned', teacher });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update user
router.put('/users/:id', async (req, res) => {
  try {
    const { name, email, role, class: userClass, section, subjects, assignedClasses, isActive } = req.body;

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (role !== undefined) updateData.role = role;
    if (isActive !== undefined) updateData.isActive = isActive;

    // Role-specific fields
    if (role === 'student' || userClass !== undefined) {
      if (userClass !== undefined) updateData.class = userClass;
      if (section !== undefined) updateData.section = section;
    }
    if (role === 'teacher' || subjects !== undefined || assignedClasses !== undefined) {
      if (subjects !== undefined) updateData.subjects = subjects;
      if (assignedClasses !== undefined) updateData.assignedClasses = assignedClasses;
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User updated', user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete user — cascade removes all related data
router.delete('/users/:id', async (req, res) => {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Cascade delete all user-related data
    const Submission = require('../models/Submission');
    const QuizResult = require('../models/QuizResult');
    const Message = require('../models/Message');
    const WatchHistory = require('../models/WatchHistory');
    const Purchase = require('../models/Purchase');
    const Notification = require('../models/Notification');

    await Promise.all([
      Submission.deleteMany({ studentId: userId }),
      QuizResult.deleteMany({ studentId: userId }),
      Message.deleteMany({ $or: [{ senderId: userId }, { receiverId: userId }] }),
      WatchHistory.deleteMany({ studentId: userId }),
      Purchase.deleteMany({ studentId: userId }),
      Notification.deleteMany({ userId }),
      User.findByIdAndDelete(userId),
    ]);

    res.json({ message: 'User and all related data deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Toggle user active/inactive status
router.put('/users/:id/toggle-status', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') return res.status(400).json({ message: 'Cannot deactivate admin accounts' });

    user.isActive = !user.isActive;
    await user.save();

    res.json({ message: `User ${user.isActive ? 'activated' : 'deactivated'}`, user: { _id: user._id, isActive: user.isActive } });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Auto-promote students to next class
router.post('/promote-students', async (req, res) => {
  try {
    const SchoolStructure = require('../models/SchoolStructure');
    const structure = await SchoolStructure.findOne();
    if (!structure) return res.status(404).json({ message: 'School structure not found' });

    const classes = structure.classes.map(c => c.name);
    if (classes.length === 0) return res.status(400).json({ message: 'No classes defined in school structure' });

    const students = await User.find({ role: 'student', isActive: true });
    let promoted = 0, graduated = 0, skipped = 0;
    const details = [];

    for (const student of students) {
      const currentIndex = classes.indexOf(student.class);
      if (currentIndex === -1) { skipped++; details.push({ name: student.name, status: 'skipped', reason: 'Class not in structure' }); continue; }
      if (currentIndex === classes.length - 1) {
        // Last class — mark as graduated (deactivate or tag)
        await User.findByIdAndUpdate(student._id, { isActive: false });
        graduated++;
        details.push({ name: student.name, from: student.class, status: 'graduated' });
      } else {
        const nextClass = classes[currentIndex + 1];
        await User.findByIdAndUpdate(student._id, { class: nextClass });
        promoted++;
        details.push({ name: student.name, from: student.class, to: nextClass, status: 'promoted' });
      }
    }

    res.json({ message: `Promotion complete`, promoted, graduated, skipped, details });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Bulk import students via CSV
// CSV format: name,email,password,class,section
router.post('/bulk-import-students', async (req, res) => {
  try {
    const { csvData } = req.body; // raw CSV string
    if (!csvData) return res.status(400).json({ message: 'csvData is required' });

    const lines = csvData.trim().split('\n').filter(l => l.trim());
    // Skip header row if present
    const dataLines = lines[0].toLowerCase().includes('name') ? lines.slice(1) : lines;

    const results = { created: 0, skipped: 0, errors: [] };

    for (const line of dataLines) {
      const parts = line.split(',').map(p => p.trim().replace(/^"|"$/g, ''));
      const [name, email, password, userClass, section] = parts;
      if (!name || !email || !password || !userClass) {
        results.errors.push(`Skipped: ${line} — missing required fields`);
        results.skipped++;
        continue;
      }
      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) { results.skipped++; results.errors.push(`Skipped: ${email} — already exists`); continue; }

      const user = new User({ name, email: email.toLowerCase(), password, role: 'student', class: userClass, section: section || 'A' });
      await user.save();
      results.created++;
    }

    res.json({ message: `Import complete`, ...results });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Export all students as CSV
router.get('/export-students', async (req, res) => {
  try {
    const students = await User.find({ role: 'student' }).select('-password').sort({ class: 1, name: 1 });
    const rows = [['Name', 'Email', 'Class', 'Section', 'Status', 'Created At']];
    students.forEach(s => rows.push([s.name, s.email, s.class || '', s.section || '', s.isActive ? 'Active' : 'Inactive', new Date(s.createdAt).toLocaleDateString()]));
    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="students.csv"');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
router.get('/stats', async (req, res) => {
  try {
    const Purchase = require('../models/Purchase');
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalTeachers = await User.countDocuments({ role: 'teacher' });
    const totalAssignments = await Assignment.countDocuments();
    const totalVideos = await Video.countDocuments();
    // Only count active (released) quizzes — exclude drafts
    const totalQuizzes = await Quiz.countDocuments({ isActive: true, isDraft: { $ne: true } });
    const totalPurchases = await Purchase.countDocuments();
    const revenueResult = await Purchase.aggregate([{ $group: { _id: null, total: { $sum: '$price' } } }]);
    const totalRevenue = revenueResult[0]?.total || 0;

    res.json({
      stats: {
        totalStudents,
        totalTeachers,
        totalAssignments,
        totalVideos,
        totalQuizzes,
        activeUsers: await User.countDocuments({ isActive: true }),
        totalPurchases,
        totalRevenue
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── STORE ANALYTICS ──

// All purchases with full details
router.get('/purchases', async (req, res) => {
  try {
    const Purchase = require('../models/Purchase');
    const { itemId, from, to } = req.query;
    const filter = {};
    if (itemId) filter.itemId = itemId;
    if (from || to) {
      filter.purchasedAt = {};
      if (from) filter.purchasedAt.$gte = new Date(from);
      if (to)   filter.purchasedAt.$lte = new Date(to);
    }
    const purchases = await Purchase.find(filter)
      .populate('studentId', 'name email class section')
      .populate('itemId', 'title type subject price author')
      .sort({ purchasedAt: -1 });
    res.json({ purchases });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Per-item sales summary
router.get('/store-analytics', async (req, res) => {
  try {
    const Purchase = require('../models/Purchase');
    const StoreItem = require('../models/StoreItem');

    const items = await StoreItem.find({}).select('title type subject price author downloads isActive');
    const analytics = await Promise.all(items.map(async (item) => {
      const purchases = await Purchase.countDocuments({ itemId: item._id });
      const revenueResult = await Purchase.aggregate([
        { $match: { itemId: item._id } },
        { $group: { _id: null, total: { $sum: '$price' } } }
      ]);
      const revenue = revenueResult[0]?.total || 0;
      return {
        _id: item._id,
        title: item.title,
        type: item.type,
        subject: item.subject,
        price: item.price,
        author: item.author,
        isActive: item.isActive,
        totalSold: purchases,
        totalRevenue: revenue,
        downloads: item.downloads
      };
    }));

    const totalRevenue = analytics.reduce((s, a) => s + a.totalRevenue, 0);
    const totalSold = analytics.reduce((s, a) => s + a.totalSold, 0);

    res.json({ analytics, totalRevenue, totalSold });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
