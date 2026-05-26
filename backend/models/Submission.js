const mongoose = require('mongoose');

const questionGradeSchema = new mongoose.Schema({
  questionNumber: Number,
  questionLabel: String,
  marksAwarded: { type: Number, default: 0 },
  maxMarks: { type: Number, default: 0 },
  feedback: { type: String, default: '' }
}, { _id: false });

const submissionSchema = new mongoose.Schema({
  assignmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Assignment',
    required: true
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: String,
  attachments: [{
    filename: String,
    url: String,
    publicId: String,
    size: Number,
    mimetype: String
  }],
  marks: { type: Number, default: null },
  questionGrades: [questionGradeSchema],
  feedback: { type: String, default: '' },
  status: {
    type: String,
    enum: ['submitted', 'graded', 'late'],
    default: 'submitted'
  },
  submittedAt: { type: Date, default: Date.now },
  gradedAt: Date,
  gradingDraft: { type: mongoose.Schema.Types.Mixed, default: null }
});

module.exports = mongoose.model('Submission', submissionSchema);
