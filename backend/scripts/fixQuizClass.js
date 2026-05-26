require('dotenv').config();
const mongoose = require('mongoose');
const Quiz = require('../models/Quiz');
const SchoolStructure = require('../models/SchoolStructure');

async function fix() {
  await mongoose.connect(process.env.MONGODB_URI);

  // Fix class name: "Grade 10" → "10" to match student records
  const r = await Quiz.updateMany({ class: 'Grade 10' }, { $set: { class: '10' } });
  console.log('Quizzes updated (Grade 10 → 10):', r.modifiedCount);

  // Add "General Knowledge" to class 10 subjects so the filter passes
  const structure = await SchoolStructure.findOne();
  if (structure) {
    const cls10 = structure.classes.find(c => c.name === '10');
    if (cls10 && !cls10.subjects.includes('General Knowledge')) {
      cls10.subjects.push('General Knowledge');
      await structure.save();
      console.log('Added General Knowledge to class 10 subjects');
    } else {
      console.log('General Knowledge already in class 10 or class not found');
    }
    console.log('Class 10 subjects now:', cls10?.subjects);
  }

  process.exit(0);
}

fix().catch(e => { console.error(e.message); process.exit(1); });
