const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Quiz = require('../models/Quiz');
const QuizResult = require('../models/QuizResult');
const Video = require('../models/Video');

// GET /api/progress/me — student's own progress summary
router.get('/me', authenticate, authorize('student'), async (req, res) => {
  try {
    const studentId = req.user._id;
    const studentClass = req.user.class;

    // Assignments
    const totalAssignments = await Assignment.countDocuments({ class: studentClass });
    const submissions = await Submission.find({ studentId }).populate('assignmentId', 'totalMarks subject');
    const submittedCount = submissions.length;
    const gradedSubmissions = submissions.filter(s => s.status === 'graded');
    const avgAssignmentScore = gradedSubmissions.length > 0
      ? gradedSubmissions.reduce((sum, s) => {
          const pct = s.assignmentId?.totalMarks > 0 ? (s.marks / s.assignmentId.totalMarks) * 100 : 0;
          return sum + pct;
        }, 0) / gradedSubmissions.length
      : 0;

    // Quizzes — only count quizzes for the student's class
    const classQuizIds = await Quiz.find({ class: studentClass, isActive: true }).select('_id');
    const classQuizIdSet = classQuizIds.map(q => q._id.toString());
    const totalQuizzes = classQuizIds.length;

    const allQuizResults = await QuizResult.find({ studentId }).populate('quizId', 'class');
    // Filter to only results for quizzes in this student's class
    const quizResults = allQuizResults.filter(r =>
      r.quizId && classQuizIdSet.includes(r.quizId._id?.toString() || r.quizId.toString())
    );
    const quizzesTaken = quizResults.length;
    const avgQuizScore = quizResults.length > 0
      ? quizResults.reduce((sum, r) => sum + r.percentage, 0) / quizResults.length
      : 0;

    // Videos
    const totalVideos = await Video.countDocuments({ class: studentClass });

    // Per-subject breakdown
    const subjectMap = {};
    submissions.forEach(s => {
      const subj = s.assignmentId?.subject;
      if (!subj) return;
      if (!subjectMap[subj]) subjectMap[subj] = { submitted: 0, graded: 0, totalPct: 0 };
      subjectMap[subj].submitted++;
      if (s.status === 'graded' && s.assignmentId?.totalMarks > 0) {
        subjectMap[subj].graded++;
        subjectMap[subj].totalPct += (s.marks / s.assignmentId.totalMarks) * 100;
      }
    });
    quizResults.forEach(r => {
      // We'd need to populate quiz subject — skip for now, use overall
    });

    const subjectBreakdown = Object.entries(subjectMap).map(([subject, data]) => ({
      subject,
      submitted: data.submitted,
      avgScore: data.graded > 0 ? (data.totalPct / data.graded).toFixed(1) : null
    }));

    // Recent activity
    const recentSubmissions = await Submission.find({ studentId })
      .populate('assignmentId', 'title subject')
      .sort({ submittedAt: -1 })
      .limit(5);

    const recentQuizzes = await QuizResult.find({
      studentId,
      quizId: { $in: classQuizIds.map(q => q._id) }
    })
      .populate('quizId', 'title subject')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      assignments: {
        total: totalAssignments,
        submitted: submittedCount,
        graded: gradedSubmissions.length,
        pending: totalAssignments - submittedCount,
        avgScore: avgAssignmentScore.toFixed(1),
        submissionRate: totalAssignments > 0 ? ((submittedCount / totalAssignments) * 100).toFixed(0) : 0
      },
      quizzes: {
        total: totalQuizzes,
        taken: quizzesTaken,
        remaining: totalQuizzes - quizzesTaken,
        avgScore: avgQuizScore.toFixed(1)
      },
      videos: { total: totalVideos },
      subjectBreakdown,
      recentSubmissions: recentSubmissions.map(s => ({
        title: s.assignmentId?.title,
        subject: s.assignmentId?.subject,
        status: s.status,
        marks: s.marks,
        totalMarks: s.assignmentId?.totalMarks,
        date: s.submittedAt || s.createdAt
      })),
      recentQuizzes: recentQuizzes.map(r => ({
        title: r.quizId?.title,
        subject: r.quizId?.subject,
        score: r.score,
        totalMarks: r.totalMarks,
        percentage: r.percentage,
        date: r.createdAt
      }))
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// GET /api/progress/grades — all graded results for student
router.get('/grades', authenticate, authorize('student'), async (req, res) => {
  try {
    const studentId    = req.user._id;
    const studentClass = req.user.class;

    const submissions = await Submission.find({ studentId, status: 'graded' })
      .populate('assignmentId', 'title subject totalMarks dueDate')
      .sort({ gradedAt: -1 });

    // Only return quiz results for quizzes in the student's class
    const classQuizIds = await Quiz.find({ class: studentClass }).select('_id');
    const classQuizIdSet = new Set(classQuizIds.map(q => q._id.toString()));

    const allQuizResults = await QuizResult.find({ studentId })
      .populate('quizId', 'title subject totalMarks')
      .sort({ createdAt: -1 });

    const quizResults = allQuizResults.filter(r =>
      r.quizId && classQuizIdSet.has(r.quizId._id?.toString() || r.quizId.toString())
    );

    res.json({ submissions, quizResults });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// GET /api/progress/class/:class — teacher sees class overview
router.get('/class/:className', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const { className } = req.params;
    const students = await require('../models/User').find({ role: 'student', class: className }).select('name email');
    const totalAssignments = await Assignment.countDocuments({ class: className });
    const totalQuizzes = await Quiz.countDocuments({ class: className, isActive: true });

    const studentStats = await Promise.all(students.map(async (student) => {
      const subs = await Submission.countDocuments({ studentId: student._id });
      const graded = await Submission.find({ studentId: student._id, status: 'graded' });
      const avgAssignment = graded.length > 0
        ? graded.reduce((s, r) => s + (r.marks || 0), 0) / graded.length : 0;
      const quizRes = await QuizResult.find({ studentId: student._id });
      const avgQuiz = quizRes.length > 0
        ? quizRes.reduce((s, r) => s + r.percentage, 0) / quizRes.length : 0;
      return {
        _id: student._id,
        name: student.name,
        email: student.email,
        submitted: subs,
        submissionRate: totalAssignments > 0 ? Math.round((subs / totalAssignments) * 100) : 0,
        avgAssignmentScore: avgAssignment.toFixed(1),
        quizzesTaken: quizRes.length,
        avgQuizScore: avgQuiz.toFixed(1)
      };
    }));

    res.json({ students: studentStats, totalAssignments, totalQuizzes });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;
