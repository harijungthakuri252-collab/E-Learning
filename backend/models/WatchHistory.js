const mongoose = require('mongoose');

const watchHistorySchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  videoId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Video', required: true },
  watchedSeconds: { type: Number, default: 0 },
  duration:       { type: Number, default: 0 }, // total video duration in seconds
  watchedPercent: { type: Number, default: 0 },
  completed:      { type: Boolean, default: false },
  lastWatched:    { type: Date, default: Date.now }
});

// One record per student per video
watchHistorySchema.index({ studentId: 1, videoId: 1 }, { unique: true });

module.exports = mongoose.model('WatchHistory', watchHistorySchema);
