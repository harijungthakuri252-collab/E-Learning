/**
 * Run this script WHILE the backend server is already running
 * (so MongoDB is already connected via the server process).
 * 
 * Usage: node fix-content.js
 */
require('dotenv').config();
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
  .then(async () => {
    const Assignment = require('./models/Assignment');
    const Quiz       = require('./models/Quiz');
    const Video      = require('./models/Video');

    console.log('Connected. Fixing content...\n');

    // Fix class "10" → "Class 10"
    const a = await Assignment.updateMany({ class: '10' }, { $set: { class: 'Class 10' } });
    console.log('Assignments fixed (10 → Class 10):', a.modifiedCount);

    const q = await Quiz.updateMany({ class: '10' }, { $set: { class: 'Class 10' } });
    console.log('Quizzes fixed (10 → Class 10):', q.modifiedCount);

    const v = await Video.updateMany({ class: '10' }, { $set: { class: 'Class 10' } });
    console.log('Videos fixed (10 → Class 10):', v.modifiedCount);

    // Delete junk content with nonsense class names
    const validClasses = ['Class 9', 'Class 10', 'Class 11', 'Class 12', 'lkg'];
    const badA = await Assignment.deleteMany({ class: { $nin: validClasses } });
    console.log('Junk assignments deleted:', badA.deletedCount);

    const badQ = await Quiz.deleteMany({ class: { $nin: validClasses } });
    console.log('Junk quizzes deleted:', badQ.deletedCount);

    const badV = await Video.deleteMany({ class: { $nin: validClasses } });
    console.log('Junk videos deleted:', badV.deletedCount);

    // Fix YouTube watch URLs → embed URLs
    const watchVideos = await Video.find({ videoUrl: /youtube\.com\/watch/ });
    let urlFixed = 0;
    for (const vid of watchVideos) {
      const m = vid.videoUrl.match(/[?&]v=([\w-]{11})/);
      if (m) {
        vid.videoUrl = `https://www.youtube.com/embed/${m[1]}`;
        await vid.save();
        urlFixed++;
        console.log('Fixed YouTube URL:', vid.title);
      }
    }
    console.log('YouTube URLs fixed:', urlFixed);

    // Final counts
    console.log('\n=== Final counts ===');
    for (const cls of validClasses) {
      const [ac, qc, vc] = await Promise.all([
        Assignment.countDocuments({ class: cls }),
        Quiz.countDocuments({ class: cls }),
        Video.countDocuments({ class: cls }),
      ]);
      if (ac + qc + vc > 0) console.log(`${cls}: ${ac} assignments, ${qc} quizzes, ${vc} videos`);
    }

    mongoose.disconnect();
    console.log('\n✅ Done — restart your backend server');
  })
  .catch(err => {
    console.error('MongoDB connection failed:', err.message);
    console.error('Make sure your internet is connected and MongoDB Atlas is accessible.');
    process.exit(1);
  });
