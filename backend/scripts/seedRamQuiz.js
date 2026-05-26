require('dotenv').config();
const mongoose = require('mongoose');
const Quiz = require('../models/Quiz');
const User = require('../models/User');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);

  const teacher = await User.findOne({ name: 'Ram sir', role: 'teacher' });
  if (!teacher) { console.log('Teacher "Ram sir" not found'); process.exit(1); }

  const existing = await Quiz.findOne({ title: 'General Knowledge — Class 10', class: 'Grade 10' });
  if (existing) { console.log('Quiz already exists, deleting and recreating...'); await Quiz.deleteOne({ _id: existing._id }); }

  const questions = [
    {
      question: 'What is the capital city of Nepal?',
      options: ['Pokhara', 'Kathmandu', 'Biratnagar', 'Lalitpur'],
      correctAnswer: 1,
      marks: 2
    },
    {
      question: 'Which planet is known as the Red Planet?',
      options: ['Venus', 'Jupiter', 'Mars', 'Saturn'],
      correctAnswer: 2,
      marks: 2
    },
    {
      question: 'What is the chemical symbol for water?',
      options: ['O2', 'CO2', 'H2O', 'NaCl'],
      correctAnswer: 2,
      marks: 2
    },
    {
      question: 'How many sides does a hexagon have?',
      options: ['5', '6', '7', '8'],
      correctAnswer: 1,
      marks: 2
    },
    {
      question: 'Who wrote "Romeo and Juliet"?',
      options: ['Charles Dickens', 'William Shakespeare', 'Jane Austen', 'Mark Twain'],
      correctAnswer: 1,
      marks: 2
    },
    {
      question: 'What is the value of π (pi) to two decimal places?',
      options: ['3.12', '3.14', '3.16', '3.18'],
      correctAnswer: 1,
      marks: 2
    },
    {
      question: 'Which gas do plants absorb during photosynthesis?',
      options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Hydrogen'],
      correctAnswer: 2,
      marks: 2
    },
    {
      question: 'What is the largest ocean on Earth?',
      options: ['Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean', 'Pacific Ocean'],
      correctAnswer: 3,
      marks: 2
    },
    {
      question: 'In which year did World War II end?',
      options: ['1943', '1944', '1945', '1946'],
      correctAnswer: 2,
      marks: 2
    },
    {
      question: 'What is the square root of 144?',
      options: ['10', '11', '12', '13'],
      correctAnswer: 2,
      marks: 2
    },
  ];

  const totalMarks = questions.reduce((s, q) => s + q.marks, 0);

  const quiz = await Quiz.create({
    title: 'General Knowledge — Class 10',
    subject: 'General Knowledge',
    class: 'Grade 10',
    teacherId: teacher._id,
    questions,
    duration: 20,
    totalMarks,
    isActive: true
  });

  console.log(`✅ Quiz created: "${quiz.title}"`);
  console.log(`   Questions: ${questions.length}`);
  console.log(`   Total Marks: ${totalMarks}`);
  console.log(`   Duration: 20 minutes`);
  console.log(`   Teacher: ${teacher.name}`);
  process.exit(0);
}

seed().catch(e => { console.error(e.message); process.exit(1); });
