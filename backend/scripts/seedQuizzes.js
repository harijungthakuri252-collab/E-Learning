require('dotenv').config();
const mongoose = require('mongoose');
const Quiz = require('../models/Quiz');
const User = require('../models/User');

const CLASS10_QUIZZES = [
  {
    title: 'Mathematics — Algebra Basics',
    subject: 'Mathematics',
    class: 'Grade 10',
    duration: 20,
    questions: [
      { question: 'What is the value of x in 2x + 6 = 14?', options: ['3', '4', '5', '6'], correctAnswer: 1, marks: 2 },
      { question: 'Simplify: 3(x + 4) - 2x', options: ['x + 12', 'x + 4', '5x + 12', 'x - 12'], correctAnswer: 0, marks: 2 },
      { question: 'What is the slope of y = 3x - 5?', options: ['-5', '3', '5', '-3'], correctAnswer: 1, marks: 2 },
      { question: 'Solve: x² = 49', options: ['x = 7', 'x = ±7', 'x = -7', 'x = 49'], correctAnswer: 1, marks: 2 },
      { question: 'Which is a quadratic equation?', options: ['2x + 3 = 0', 'x² + 3x + 2 = 0', '3x - 1 = 5', 'x/2 = 4'], correctAnswer: 1, marks: 2 },
    ]
  },
  {
    title: 'Science — Forces & Motion',
    subject: 'Science',
    class: 'Grade 10',
    duration: 20,
    questions: [
      { question: "Newton's First Law is also called the law of:", options: ['Gravity', 'Inertia', 'Acceleration', 'Action-Reaction'], correctAnswer: 1, marks: 2 },
      { question: 'What is the unit of force?', options: ['Joule', 'Watt', 'Newton', 'Pascal'], correctAnswer: 2, marks: 2 },
      { question: 'F = ma represents:', options: ['Work-energy theorem', "Newton's 2nd Law", "Newton's 3rd Law", 'Hooke\'s Law'], correctAnswer: 1, marks: 2 },
      { question: 'An object at rest has what type of energy?', options: ['Kinetic', 'Thermal', 'Potential', 'Chemical'], correctAnswer: 2, marks: 2 },
      { question: 'Speed is a _____ quantity.', options: ['Vector', 'Scalar', 'Tensor', 'None'], correctAnswer: 1, marks: 2 },
    ]
  },
  {
    title: 'English — Grammar & Comprehension',
    subject: 'English',
    class: 'Grade 10',
    duration: 15,
    questions: [
      { question: 'Which sentence is in passive voice?', options: ['She wrote the letter.', 'The letter was written by her.', 'She writes letters.', 'She will write a letter.'], correctAnswer: 1, marks: 2 },
      { question: 'Identify the noun in: "The quick brown fox jumps."', options: ['quick', 'brown', 'fox', 'jumps'], correctAnswer: 2, marks: 2 },
      { question: 'What is the past tense of "run"?', options: ['runned', 'ran', 'runs', 'running'], correctAnswer: 1, marks: 2 },
      { question: 'A synonym for "happy" is:', options: ['sad', 'angry', 'joyful', 'tired'], correctAnswer: 2, marks: 2 },
      { question: 'Which punctuation ends a question?', options: ['.', '!', '?', ','], correctAnswer: 2, marks: 2 },
    ]
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  // Find an admin or teacher to assign as creator
  let creator = await User.findOne({ role: 'admin' });
  if (!creator) creator = await User.findOne({ role: 'teacher' });
  if (!creator) { console.log('No admin/teacher found. Create one first.'); process.exit(1); }

  for (const q of CLASS10_QUIZZES) {
    const exists = await Quiz.findOne({ title: q.title, class: q.class });
    if (exists) { console.log(`Skipping (exists): ${q.title}`); continue; }
    const totalMarks = q.questions.reduce((s, qu) => s + qu.marks, 0);
    await Quiz.create({ ...q, teacherId: creator._id, totalMarks, isActive: true });
    console.log(`Created: ${q.title}`);
  }

  console.log('Seeding complete!');
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });
