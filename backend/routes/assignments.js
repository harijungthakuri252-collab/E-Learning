const express = require('express');
const router = express.Router();
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadAssignment } = require('../config/multer');
const path = require('path');

// Get all assignments (filtered by role and subject)
router.get('/', authenticate, async (req, res) => {
  try {
    const { subject, class: className } = req.query;
    let filter = {};

    if (req.user.role === 'student') {
      // Get student's class subjects from school structure
      const SchoolStructure = require('../models/SchoolStructure');
      const structure = await SchoolStructure.findOne();
      
      filter.class = req.user.class;
      
      if (structure) {
        const classData = structure.classes.find(c => c.name === req.user.class);
        if (classData && classData.subjects.length > 0) {
          // Only show assignments for subjects in student's class
          filter.subject = { $in: classData.subjects };
        }
      }
      
      // Further filter by specific subject if requested
      if (subject && subject !== 'all') {
        filter.subject = subject;
      }
    } else if (req.user.role === 'teacher') {
      filter.teacherId = req.user._id;
      if (subject && subject !== 'all') filter.subject = subject;
      if (className) filter.class = className;
    }

    const assignments = await Assignment.find(filter)
      .populate('teacherId', 'name')
      .sort({ createdAt: -1 });

    res.json({ assignments });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get unique subjects for student's class
router.get('/subjects', authenticate, authorize('student'), async (req, res) => {
  try {
    const subjects = await Assignment.distinct('subject', { class: req.user.class });
    res.json({ subjects });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create assignment (teacher only) — supports optional file attachment
router.post('/', authenticate, authorize('teacher', 'admin'), (req, res) => {
  uploadAssignment(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    try {
      const { title, description, subject, class: className, dueDate, totalMarks } = req.body;

      const attachments = [];
      if (req.file) {
        const fs = require('fs');
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = path.extname(req.file.originalname);
        const filename = unique + ext;
        const localPath = path.join(__dirname, '..', 'uploads', 'assignments', filename);
        fs.writeFileSync(localPath, req.file.buffer);
        attachments.push({
          filename: req.file.originalname,
          url: `/uploads/assignments/${filename}`,
          size: req.file.size,
          mimetype: req.file.mimetype
        });
      }

      const assignment = new Assignment({
        title,
        description,
        subject,
        class: className,
        teacherId: req.user._id,
        dueDate,
        totalMarks,
        attachments
      });

      await assignment.save();

      const students = await User.find({ role: 'student', class: className });
      const notifications = students.map(student => ({
        userId: student._id,
        title: 'New Assignment',
        message: `New assignment "${title}" for ${subject}`,
        type: 'assignment',
        relatedId: assignment._id
      }));
      await Notification.insertMany(notifications);

      res.status(201).json({ message: 'Assignment created', assignment });
    } catch (error) {
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  });
});

// Submit assignment with file upload (student only)
router.post('/:id/submit', authenticate, authorize('student'), (req, res) => {
  uploadAssignment(req, res, async (err) => {
    if (err) {
      console.error('Multer error on assignment submit:', err.message);
      return res.status(400).json({ message: err.message });
    }

    try {
      const assignment = await Assignment.findById(req.params.id);
      if (!assignment) return res.status(404).json({ message: 'Assignment not found' });

      const existingSubmission = await Submission.findOne({
        assignmentId: req.params.id,
        studentId: req.user._id
      });
      if (existingSubmission) return res.status(400).json({ message: 'Already submitted' });

      const attachments = [];
      if (req.file) {
        // Save buffer to local disk
        const fs = require('fs');
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = path.extname(req.file.originalname);
        const filename = unique + ext;
        const localPath = path.join(__dirname, '..', 'uploads', 'assignments', filename);
        fs.writeFileSync(localPath, req.file.buffer);

        attachments.push({
          filename: req.file.originalname,
          url: `/uploads/assignments/${filename}`,
          size: req.file.size,
          mimetype: req.file.mimetype
        });
      }

      const submission = new Submission({
        assignmentId: req.params.id,
        studentId: req.user._id,
        content: req.body.content || '',
        attachments,
        status: new Date() > assignment.dueDate ? 'late' : 'submitted'
      });

      await submission.save();
      res.status(201).json({ message: 'Assignment submitted successfully', submission });
    } catch (error) {
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  });
});

// Edit assignment (teacher only)
router.put('/:id', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const { title, description, dueDate, totalMarks, questions } = req.body;
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (req.user.role === 'teacher' && assignment.teacherId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized' });

    if (title) assignment.title = title;
    if (description) assignment.description = description;
    if (dueDate) assignment.dueDate = dueDate;
    if (totalMarks !== undefined && totalMarks !== null) assignment.totalMarks = totalMarks;
    if (questions) assignment.questions = questions;
    await assignment.save();
    res.json({ message: 'Assignment updated', assignment });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete assignment (teacher only)
router.delete('/:id', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (req.user.role === 'teacher' && assignment.teacherId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized' });
    await Assignment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Assignment deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Resubmit assignment (student — only before deadline and if not yet graded)
router.put('/:id/resubmit', authenticate, authorize('student'), (req, res) => {
  uploadAssignment(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    try {
      const assignment = await Assignment.findById(req.params.id);
      if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
      if (new Date() > assignment.dueDate) return res.status(400).json({ message: 'Deadline has passed — resubmission not allowed' });

      const existing = await Submission.findOne({ assignmentId: req.params.id, studentId: req.user._id });
      if (!existing) return res.status(404).json({ message: 'No existing submission found' });
      if (existing.status === 'graded') return res.status(400).json({ message: 'Already graded — cannot resubmit' });

      const attachments = [];
      if (req.file) {
        const fs = require('fs');
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = path.extname(req.file.originalname);
        const filename = unique + ext;
        const localPath = path.join(__dirname, '..', 'uploads', 'assignments', filename);
        fs.writeFileSync(localPath, req.file.buffer);
        attachments.push({ filename: req.file.originalname, url: `/uploads/assignments/${filename}`, size: req.file.size, mimetype: req.file.mimetype });
      }

      existing.content = req.body.content || existing.content;
      if (attachments.length > 0) existing.attachments = attachments;
      existing.submittedAt = new Date();
      existing.status = 'submitted';
      await existing.save();
      res.json({ message: 'Resubmitted successfully', submission: existing });
    } catch (error) {
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  });
});

// Export submissions as CSV (teacher)
router.get('/:id/submissions/export', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });

    const submissions = await Submission.find({ assignmentId: req.params.id })
      .populate('studentId', 'name email class section');

    const rows = [['Student Name', 'Email', 'Class', 'Section', 'Status', 'Score', 'Total Marks', 'Percentage', 'Submitted At', 'Graded At', 'Feedback']];
    submissions.forEach(s => {
      const pct = s.marks != null && assignment.totalMarks > 0 ? ((s.marks / assignment.totalMarks) * 100).toFixed(1) : '';
      rows.push([
        s.studentId?.name || '',
        s.studentId?.email || '',
        s.studentId?.class || '',
        s.studentId?.section || '',
        s.status,
        s.marks ?? '',
        assignment.totalMarks,
        pct,
        s.submittedAt ? new Date(s.submittedAt).toLocaleString() : '',
        s.gradedAt ? new Date(s.gradedAt).toLocaleString() : '',
        (s.feedback || '').replace(/,/g, ';')
      ]);
    });

    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${assignment.title.replace(/[^a-z0-9]/gi, '_')}_grades.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
router.get('/:id/my-submission', authenticate, authorize('student'), async (req, res) => {
  try {
    const submission = await Submission.findOne({
      assignmentId: req.params.id,
      studentId: req.user._id
    }).populate('assignmentId', 'title subject totalMarks');
    res.json({ submission: submission || null });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get submissions for an assignment (teacher)
router.get('/:id/submissions', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const submissions = await Submission.find({ assignmentId: req.params.id })
      .populate('studentId', 'name email class');

    res.json({ submissions });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Grade submission (teacher) - full grade with per-question marks
router.put('/submissions/:id/grade', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const { marks, feedback, questionGrades } = req.body;

    const submission = await Submission.findByIdAndUpdate(
      req.params.id,
      { marks, feedback, questionGrades: questionGrades || [], status: 'graded', gradedAt: new Date(), gradingDraft: null },
      { new: true }
    ).populate('studentId assignmentId');

    if (!submission) return res.status(404).json({ message: 'Submission not found' });

    if (submission.studentId && submission.assignmentId) {
      await Notification.create({
        userId: submission.studentId._id,
        title: 'Assignment Graded',
        message: `Your assignment "${submission.assignmentId.title}" has been graded. Score: ${marks}`,
        type: 'assignment',
        relatedId: submission.assignmentId._id
      });
    }

    res.json({ message: 'Submission graded', submission });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Auto-save grading draft
router.put('/submissions/:id/draft', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const { gradingDraft } = req.body;
    await Submission.findByIdAndUpdate(req.params.id, { gradingDraft });
    res.json({ message: 'Draft saved' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single submission detail
router.get('/submissions/:id', authenticate, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id)
      .populate('studentId', 'name email class section')
      .populate('assignmentId');
    if (!submission) return res.status(404).json({ message: 'Not found' });
    res.json({ submission });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
