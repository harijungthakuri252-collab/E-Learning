const mongoose = require('mongoose');

const videoNoteSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  videoId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Video', required: true },
  notes: [{
    timestamp: { type: Number, default: 0 }, // seconds into video
    text:      { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  }],
  updatedAt: { type: Date, default: Date.now }
});

videoNoteSchema.index({ studentId: 1, videoId: 1 }, { unique: true });

module.exports = mongoose.model('VideoNote', videoNoteSchema);
