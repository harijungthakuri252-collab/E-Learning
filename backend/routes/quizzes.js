const express = require('express');
const router = express.Router();
const Quiz = require('../models/Quiz');
const QuizResult = require('../models/QuizResult');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');

// ── GET /  — list quizzes ──────────────────────────────────────────────────
router.get('/', authenticate, async (req, res) => {
  try {
    const { subject, class: className } = req.query;

    if (req.user.role === 'student') {
      const SchoolStructure = require('../models/SchoolStructure');
      const structure = await SchoolStructure.findOne();
      const now = new Date();

      let filter = {
        isActive: true,
        isDraft: { $ne: true },
        class: req.user.class,
        $or: [
          { isExam: { $ne: true } },
          { isExam: true, releaseAt: { $lte: now } }
        ]
      };

      if (structure) {
        const classData = structure.classes.find(c => c.name === req.user.class);
        if (classData && classData.subjects.length > 0) {
          filter.subject = { $in: classData.subjects };
        }
      }
      if (subject && subject !== 'all') filter.subject = subject;

      const quizzes = await Quiz.find(filter)
        .populate('teacherId', 'name')
        .select('-questions.correctAnswer')
        .sort({ createdAt: -1 });
      return res.json({ quizzes });
    }

    if (req.user.role === 'teacher') {
      let filter = { teacherId: req.user._id };
      if (subject) filter.subject = subject;
      if (className) filter.class = className;
      const quizzes = await Quiz.find(filter)
        .populate('teacherId', 'name')
        .sort({ createdAt: -1 });
      return res.json({ quizzes });
    }

    // Admin — see all
    const quizzes = await Quiz.find({}).populate('teacherId', 'name').sort({ createdAt: -1 });
    res.json({ quizzes });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── POST /  — create quiz ──────────────────────────────────────────────────
router.post('/', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const { title, subject, class: className, questions, duration, isExam, isDraft, releaseAt } = req.body;

    if (!title || !title.trim()) return res.status(400).json({ message: 'Quiz title is required' });
    if (/^\d+$/.test(title.trim())) return res.status(400).json({ message: 'Title cannot be numbers only' });
    if (!subject) return res.status(400).json({ message: 'Subject is required' });
    if (!className) return res.status(400).json({ message: 'Class is required' });
    if (!duration || Number(duration) < 1) return res.status(400).json({ message: 'Duration must be at least 1 minute' });
    if (!questions || questions.length === 0) return res.status(400).json({ message: 'At least one question is required' });

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question || !q.question.trim()) return res.status(400).json({ message: `Question ${i + 1} text is required` });
      if (!q.options || q.options.length !== 4 || q.options.some(o => !o.trim()))
        return res.status(400).json({ message: `All 4 options are required for question ${i + 1}` });
      if (q.correctAnswer < 0 || q.correctAnswer > 3)
        return res.status(400).json({ message: `Invalid correct answer for question ${i + 1}` });
      if (!q.marks || Number(q.marks) < 1)
        return res.status(400).json({ message: `Marks must be at least 1 for question ${i + 1}` });
    }

    const totalMarks = questions.reduce((sum, q) => sum + (q.marks || 1), 0);

    const quiz = new Quiz({
      title, subject, class: className,
      teacherId: req.user._id,
      questions, duration, totalMarks,
      isExam:   !!isExam,
      isDraft:  !!isDraft,
      releaseAt: releaseAt ? new Date(releaseAt) : null,
      isActive: isDraft ? false : true
    });

    await quiz.save();

    if (!isDraft) {
      const students = await User.find({ role: 'student', class: className });
      const notifTitle = isExam ? 'New Exam Scheduled' : 'New Quiz Available';
      const notifMsg   = isExam
        ? `Exam "${title}" for ${subject} has been scheduled`
        : `New quiz "${title}" for ${subject}`;
      const notifications = students.map(s => ({
        userId: s._id, title: notifTitle, message: notifMsg, type: 'quiz', relatedId: quiz._id
      }));
      if (notifications.length > 0) await Notification.insertMany(notifications);
    }

    res.status(201).json({ message: isDraft ? 'Saved as draft' : 'Quiz created', quiz });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── GET /leaderboard  — MUST be before /:id routes ────────────────────────
router.get('/leaderboard', authenticate, async (req, res) => {
  try {
    const { subject, period } = req.query;
    let matchFilter = {};

    const targetClass = req.user.class || req.query.class;
    if (targetClass) {
      const classQuizzes = await Quiz.find({ class: targetClass }).select('_id');
      matchFilter.quizId = { $in: classQuizzes.map(q => q._id) };
    } else if (req.user.role === 'student') {
      return res.json({ leaderboard: [] });
    }

    if (period === 'week') {
      const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
      matchFilter.createdAt = { $gte: weekAgo };
    } else if (period === 'month') {
      const monthAgo = new Date(); monthAgo.setDate(monthAgo.getDate() - 30);
      matchFilter.createdAt = { $gte: monthAgo };
    }

    if (subject) {
      const quizzes = await Quiz.find({ subject, ...(targetClass && { class: targetClass }) }).select('_id');
      matchFilter.quizId = { $in: quizzes.map(q => q._id) };
    }

    const leaderboard = await QuizResult.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$studentId',
          totalScore:    { $sum: '$score' },
          totalMarks:    { $sum: '$totalMarks' },
          quizzesTaken:  { $sum: 1 },
          avgPercentage: { $avg: '$percentage' }
        }
      },
      { $sort: { totalScore: -1 } },
      { $limit: 50 }
    ]);

    const populatedLeaderboard = await User.populate(leaderboard, { path: '_id', select: 'name class' });
    res.json({ leaderboard: populatedLeaderboard });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── PUT /:id/release  — release a draft ───────────────────────────────────
router.put('/:id/release', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    if (req.user.role === 'teacher' && quiz.teacherId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized' });

    quiz.isDraft  = false;
    quiz.isActive = true;
    quiz.releaseAt = new Date();
    await quiz.save();

    const students = await User.find({ role: 'student', class: quiz.class });
    const notifTitle = quiz.isExam ? 'Exam Now Available' : 'New Quiz Available';
    const notifMsg   = quiz.isExam
      ? `Exam "${quiz.title}" for ${quiz.subject} is now available`
      : `New quiz "${quiz.title}" for ${quiz.subject}`;
    const notifications = students.map(s => ({
      userId: s._id, title: notifTitle, message: notifMsg, type: 'quiz', relatedId: quiz._id
    }));
    if (notifications.length > 0) await Notification.insertMany(notifications);

    res.json({ message: 'Released successfully', quiz });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── GET /:id/my-result ────────────────────────────────────────────────────
router.get('/:id/my-result', authenticate, authorize('student'), async (req, res) => {
  try {
    const result = await QuizResult.findOne({ quizId: req.params.id, studentId: req.user._id });
    if (!result) return res.json({ result: null });

    const quiz = await Quiz.findById(req.params.id).select('questions title subject totalMarks');
    const enrichedAnswers = result.answers.map(a => {
      const q = quiz?.questions[a.questionIndex];
      return {
        questionIndex:  a.questionIndex,
        questionText:   q?.question || '',
        options:        q?.options || [],
        correctAnswer:  q?.correctAnswer,
        selectedAnswer: a.selectedAnswer,
        isCorrect:      a.isCorrect,
        marksAwarded:   a.marksAwarded,
        maxMarks:       q?.marks || 1,
      };
    });

    res.json({
      result: {
        ...result.toObject(),
        enrichedAnswers,
        quizTitle:   quiz?.title,
        quizSubject: quiz?.subject,
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── POST /:id/submit ──────────────────────────────────────────────────────
router.post('/:id/submit', authenticate, authorize('student'), async (req, res) => {
  try {
    const { answers, questionOrder, optionOrders } = req.body;

    const existing = await QuizResult.findOne({ quizId: req.params.id, studentId: req.user._id });
    if (existing) return res.status(400).json({ message: 'You have already submitted this quiz.' });

    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    let score = 0;
    const gradedAnswers = [];

    answers.forEach(answer => {
      const origQIdx = questionOrder ? questionOrder[answer.questionIndex] : answer.questionIndex;
      const question = quiz.questions[origQIdx];
      if (!question) return;

      let origSelected = answer.selectedAnswer;
      if (optionOrders && optionOrders[answer.questionIndex]) {
        origSelected = optionOrders[answer.questionIndex][answer.selectedAnswer];
      }

      const isCorrect = question.correctAnswer === origSelected;
      if (isCorrect) score += question.marks || 1;

      gradedAnswers.push({
        questionIndex: origQIdx,
        selectedAnswer: origSelected,
        isCorrect,
        marksAwarded: isCorrect ? (question.marks || 1) : 0
      });
    });

    const percentage = (score / quiz.totalMarks) * 100;

    const result = new QuizResult({
      quizId: req.params.id,
      studentId: req.user._id,
      answers: gradedAnswers,
      score,
      totalMarks: quiz.totalMarks,
      percentage
    });

    await result.save();

    res.json({
      message: 'Quiz submitted',
      result: { score, totalMarks: quiz.totalMarks, percentage: percentage.toFixed(2) }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── GET /:id/analytics ────────────────────────────────────────────────────
router.get('/:id/analytics', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    const results = await QuizResult.find({ quizId: req.params.id });
    const totalAttempts = results.length;
    if (totalAttempts === 0) return res.json({ analytics: null, totalAttempts: 0 });

    const avgScore  = results.reduce((s, r) => s + r.score, 0) / totalAttempts;
    const avgPct    = results.reduce((s, r) => s + r.percentage, 0) / totalAttempts;
    const passCount = results.filter(r => r.percentage >= 60).length;

    const questionStats = quiz.questions.map((q, qi) => {
      let correct = 0, attempted = 0;
      results.forEach(r => {
        const ans = r.answers.find(a => a.questionIndex === qi);
        if (ans !== undefined) { attempted++; if (ans.isCorrect) correct++; }
      });
      return {
        index: qi, question: q.question, marks: q.marks, correct, attempted,
        correctRate: attempted > 0 ? ((correct / attempted) * 100).toFixed(1) : '0.0'
      };
    });

    const distribution = { '0-20': 0, '21-40': 0, '41-60': 0, '61-80': 0, '81-100': 0 };
    results.forEach(r => {
      const p = r.percentage;
      if (p <= 20) distribution['0-20']++;
      else if (p <= 40) distribution['21-40']++;
      else if (p <= 60) distribution['41-60']++;
      else if (p <= 80) distribution['61-80']++;
      else distribution['81-100']++;
    });

    res.json({
      totalAttempts,
      avgScore: avgScore.toFixed(1),
      avgPercentage: avgPct.toFixed(1),
      passRate: ((passCount / totalAttempts) * 100).toFixed(1),
      questionStats,
      distribution
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── GET /:id/results/export ───────────────────────────────────────────────
router.get('/:id/results/export', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    const results = await QuizResult.find({ quizId: req.params.id })
      .populate('studentId', 'name email class section');

    const rows = [['Student Name', 'Email', 'Class', 'Section', 'Score', 'Total Marks', 'Percentage', 'Result', 'Submitted At']];
    results.forEach(r => {
      rows.push([
        r.studentId?.name || '', r.studentId?.email || '',
        r.studentId?.class || '', r.studentId?.section || '',
        r.score, r.totalMarks,
        parseFloat(r.percentage).toFixed(1),
        r.percentage >= 60 ? 'Pass' : 'Fail',
        r.createdAt ? new Date(r.createdAt).toLocaleString() : ''
      ]);
    });

    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${quiz.title.replace(/[^a-z0-9]/gi, '_')}_results.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── PUT /:id  — edit quiz ─────────────────────────────────────────────────
router.put('/:id', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    if (req.user.role === 'teacher' && quiz.teacherId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized' });

    const hasResults = await QuizResult.countDocuments({ quizId: req.params.id });
    if (hasResults > 0) return res.status(400).json({ message: 'Cannot edit quiz after students have taken it' });

    const { title, subject, class: className, duration, questions, isExam, isDraft, releaseAt } = req.body;
    if (title) quiz.title = title;
    if (subject) quiz.subject = subject;
    if (className) quiz.class = className;
    if (duration) quiz.duration = duration;
    if (typeof isExam === 'boolean') quiz.isExam = isExam;
    if (typeof isDraft === 'boolean') { quiz.isDraft = isDraft; quiz.isActive = !isDraft; }
    if (releaseAt !== undefined) quiz.releaseAt = releaseAt ? new Date(releaseAt) : null;
    if (questions && questions.length > 0) {
      quiz.questions = questions;
      quiz.totalMarks = questions.reduce((s, q) => s + (q.marks || 1), 0);
    }
    if (req.body.totalMarks !== undefined && req.body.totalMarks !== null && !questions) {
      quiz.totalMarks = req.body.totalMarks;
    }
    await quiz.save();
    res.json({ message: 'Quiz updated', quiz });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ── DELETE /:id ───────────────────────────────────────────────────────────
router.delete('/:id', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    if (req.user.role === 'teacher' && quiz.teacherId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized to delete this quiz' });
    await Quiz.findByIdAndDelete(req.params.id);
    res.json({ message: 'Quiz deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
