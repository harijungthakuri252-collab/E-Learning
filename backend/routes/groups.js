const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const Group = require('../models/Group');
const GroupMessage = require('../models/GroupMessage');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const multer = require('multer');

// Ensure chat upload dir exists
const chatDir = 'uploads/chat';
if (!fs.existsSync(chatDir)) fs.mkdirSync(chatDir, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpg|jpeg|png|gif|webp|mp4|avi|mov|mkv|pdf|doc|docx|ppt|pptx|txt|zip/;
    const ext = path.extname(file.originalname).toLowerCase().slice(1);
    allowed.test(ext) ? cb(null, true) : cb(new Error('File type not allowed'));
  }
}).single('file');

// ── Get all groups the current user belongs to ──
router.get('/', authenticate, async (req, res) => {
  try {
    const groups = await Group.find({ members: req.user._id })
      .populate('createdBy', 'name role')
      .populate('members', 'name role class')
      .sort({ createdAt: -1 });
    res.json({ groups });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── Get all users (for adding to group) ──
router.get('/users', authenticate, async (req, res) => {
  try {
    const users = await User.find({ isActive: true, _id: { $ne: req.user._id } })
      .select('name role class section subjects');
    res.json({ users });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── Create group ──
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, description, memberIds } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ message: 'Group name is required' });
    if (!memberIds || memberIds.length === 0) return res.status(400).json({ message: 'Add at least one member' });

    const allMembers = [...new Set([req.user._id.toString(), ...memberIds])];
    const group = new Group({
      name: name.trim(),
      description: description || '',
      createdBy: req.user._id,
      members: allMembers,
      admins: [req.user._id]
    });
    await group.save();
    await group.populate('members', 'name role class');
    await group.populate('createdBy', 'name role');
    res.status(201).json({ group });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── Get messages for a group ──
router.get('/:groupId/messages', authenticate, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (!group.members.map(m => m.toString()).includes(req.user._id.toString()))
      return res.status(403).json({ message: 'Not a member of this group' });

    const messages = await GroupMessage.find({ groupId: req.params.groupId })
      .populate('senderId', 'name role')
      .sort({ createdAt: 1 });

    // Mark all as read
    await GroupMessage.updateMany(
      { groupId: req.params.groupId, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );

    res.json({ messages });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── Send text message to group ──
router.post('/:groupId/messages', authenticate, async (req, res) => {
  try {
    const { message } = req.body;
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (!group.members.map(m => m.toString()).includes(req.user._id.toString()))
      return res.status(403).json({ message: 'Not a member' });
    if (!message || !message.trim()) return res.status(400).json({ message: 'Message cannot be empty' });

    const msg = new GroupMessage({
      groupId: req.params.groupId,
      senderId: req.user._id,
      message: message.trim(),
      readBy: [req.user._id]
    });
    await msg.save();
    await msg.populate('senderId', 'name role');
    res.status(201).json({ message: msg });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── Send file to group ──
router.post('/:groupId/upload', authenticate, (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    try {
      const group = await Group.findById(req.params.groupId);
      if (!group) return res.status(404).json({ message: 'Group not found' });
      if (!group.members.map(m => m.toString()).includes(req.user._id.toString()))
        return res.status(403).json({ message: 'Not a member' });
      if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

      const ext = path.extname(req.file.originalname).toLowerCase();
      const imageExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
      const videoExts = ['.mp4', '.avi', '.mov', '.mkv'];
      let fileType = 'file';
      if (imageExts.includes(ext)) fileType = 'image';
      else if (videoExts.includes(ext)) fileType = 'video';

      // Save buffer to local disk
      const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const filename = unique + ext;
      fs.writeFileSync(path.join(chatDir, filename), req.file.buffer);

      const msg = new GroupMessage({
        groupId: req.params.groupId,
        senderId: req.user._id,
        message: req.body.message || '',
        attachment: {
          filename,
          originalName: req.file.originalname,
          url: `/uploads/chat/${filename}`,
          mimetype: req.file.mimetype,
          size: req.file.size,
          fileType
        },
        readBy: [req.user._id]
      });
      await msg.save();
      await msg.populate('senderId', 'name role');
      res.status(201).json({ message: msg });
    } catch (e) { res.status(500).json({ message: e.message }); }
  });
});

// ── Add members ──
router.post('/:groupId/members', authenticate, async (req, res) => {
  try {
    const { memberIds } = req.body;
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (!group.admins.map(a => a.toString()).includes(req.user._id.toString()))
      return res.status(403).json({ message: 'Only admins can add members' });

    memberIds.forEach(id => {
      if (!group.members.map(m => m.toString()).includes(id)) group.members.push(id);
    });
    await group.save();
    await group.populate('members', 'name role class');
    res.json({ group });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── Remove member / leave group ──
router.delete('/:groupId/members/:userId', authenticate, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    const isSelf = req.params.userId === req.user._id.toString();
    const isAdmin = group.admins.map(a => a.toString()).includes(req.user._id.toString());
    if (!isSelf && !isAdmin) return res.status(403).json({ message: 'Not authorized' });

    group.members = group.members.filter(m => m.toString() !== req.params.userId);
    group.admins = group.admins.filter(a => a.toString() !== req.params.userId);
    await group.save();
    res.json({ message: 'Member removed' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── Auto-create class groups from school structure ──
router.post('/auto-create-class-groups', authenticate, async (req, res) => {
  try {
    const SchoolStructure = require('../models/SchoolStructure');
    const structure = await SchoolStructure.findOne();
    if (!structure) return res.status(404).json({ message: 'No school structure found' });

    const created = [];
    const skipped = [];

    for (const cls of structure.classes) {
      const groupName = `📚 ${cls.name} — Class Group`;

      // Skip if already exists
      const existing = await Group.findOne({ name: groupName, isClassGroup: true });
      if (existing) { skipped.push(cls.name); continue; }

      // Get all students in this class
      const students = await User.find({ role: 'student', class: cls.name, isActive: true }).select('_id');
      // Get all teachers assigned to this class
      const teachers = await User.find({ role: 'teacher', assignedClasses: cls.name, isActive: true }).select('_id');
      // Get admin
      const admins = await User.find({ role: 'admin', isActive: true }).select('_id');

      const memberIds = [
        ...students.map(s => s._id),
        ...teachers.map(t => t._id),
        ...admins.map(a => a._id),
      ];

      if (memberIds.length === 0) { skipped.push(cls.name); continue; }

      // Use first admin or first teacher as creator
      const creator = admins[0]?._id || teachers[0]?._id || memberIds[0];

      const group = new Group({
        name: groupName,
        description: `Official class group for ${cls.name}. All students and teachers of this class are members.`,
        createdBy: creator,
        members: memberIds,
        admins: [...admins.map(a => a._id), ...teachers.map(t => t._id)],
        isClassGroup: true,
        className: cls.name,
      });
      await group.save();
      created.push(cls.name);
    }

    res.json({ message: 'Class groups processed', created, skipped });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── Sync a class group (add new students/teachers) ──
router.post('/sync-class-group/:className', authenticate, async (req, res) => {
  try {
    const { className } = req.params;
    const groupName = `📚 ${className} — Class Group`;
    let group = await Group.findOne({ name: groupName });
    if (!group) return res.status(404).json({ message: 'Class group not found. Create it first.' });

    const students = await User.find({ role: 'student', class: className, isActive: true }).select('_id');
    const teachers = await User.find({ role: 'teacher', assignedClasses: className, isActive: true }).select('_id');
    const admins   = await User.find({ role: 'admin', isActive: true }).select('_id');

    const allIds = [
      ...students.map(s => s._id.toString()),
      ...teachers.map(t => t._id.toString()),
      ...admins.map(a => a._id.toString()),
    ];

    // Add any missing members
    const existing = group.members.map(m => m.toString());
    const toAdd = allIds.filter(id => !existing.includes(id));
    if (toAdd.length > 0) {
      group.members.push(...toAdd);
      await group.save();
    }

    res.json({ message: `Synced. Added ${toAdd.length} new members.` });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
router.get('/unread/counts', authenticate, async (req, res) => {
  try {
    const groups = await Group.find({ members: req.user._id }).select('_id');
    const counts = {};
    await Promise.all(groups.map(async g => {
      const c = await GroupMessage.countDocuments({ groupId: g._id, readBy: { $ne: req.user._id } });
      if (c > 0) counts[g._id.toString()] = c;
    }));
    res.json({ counts });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;
