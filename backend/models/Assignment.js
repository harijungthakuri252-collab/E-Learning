const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  label: { type: String, required: true },
  maxMarks: { type: Number, required: true, default: 10 }
}, { _id: false });

const assignmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  subject: { type: String, required: true },
  class: { type: String, required: true },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  dueDate: { type: Date, required: true },
  totalMarks: { type: Number, default: 100 },
  questions: [questionSchema],
  attachments: [{ filename: String, url: String }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Assignment', assignmentSchema);
