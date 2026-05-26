const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema({
  title: { type: String, required: true },
  subject: { type: String, required: true },
  class: { type: String, required: true },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questions: [{
    question: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctAnswer: { type: Number, required: true },
    marks: { type: Number, default: 1 }
  }],
  duration: { type: Number, required: true },
  totalMarks: Number,
  isActive: { type: Boolean, default: true },
  // Exam / draft fields
  isExam:    { type: Boolean, default: false },  // true = exam (not a regular quiz)
  isDraft:   { type: Boolean, default: false },  // true = saved as draft, not visible to students
  releaseAt: { type: Date, default: null },       // scheduled release date/time
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Quiz', quizSchema);
