/**
 * DEMO SEED SCRIPT
 * Creates: school structure, 1 teacher, students (5 per class),
 *          videos (YouTube), assignments, and quizzes for demo.
 *
 * Run: node backend/scripts/seedDemo.js
 */

const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const User            = require('../models/User');
const SchoolStructure = require('../models/SchoolStructure');
const Video           = require('../models/Video');
const Assignment      = require('../models/Assignment');
const Quiz            = require('../models/Quiz');

// ─── CONFIG ────────────────────────────────────────────────────────────────

const CLASSES = [
  { name: 'Class 9',  subjects: ['Mathematics', 'Science', 'English', 'History'] },
  { name: 'Class 10', subjects: ['Mathematics', 'Science', 'English', 'History'] },
  { name: 'Class 11', subjects: ['Mathematics', 'Physics',  'Chemistry', 'English'] },
  { name: 'Class 12', subjects: ['Mathematics', 'Physics',  'Chemistry', 'English'] },
];

const ALL_SUBJECTS = ['Mathematics', 'Science', 'English', 'History', 'Physics', 'Chemistry'];

const TEACHER = {
  name: 'Mr. Ahmed Khan',
  email: 'teacher@school.com',
  password: 'Teacher@123',
  role: 'teacher',
  subjects: ALL_SUBJECTS,
  assignedClasses: CLASSES.map(c => c.name),
};

// 5 students per class
const STUDENT_NAMES = [
  ['Ali Hassan',    'ali.hassan'],
  ['Sara Ahmed',    'sara.ahmed'],
  ['Usman Malik',   'usman.malik'],
  ['Fatima Noor',   'fatima.noor'],
  ['Bilal Raza',    'bilal.raza'],
];

// YouTube embed URLs (real educational videos)
const VIDEOS = [
  {
    title: 'Introduction to Algebra',
    description: 'Learn the basics of algebra — variables, expressions and equations explained simply.',
    subject: 'Mathematics',
    videoUrl: 'https://www.youtube.com/embed/NybHckSEQBI',
    thumbnail: 'https://img.youtube.com/vi/NybHckSEQBI/hqdefault.jpg',
  },
  {
    title: 'Quadratic Equations Explained',
    description: 'Step-by-step guide to solving quadratic equations using the quadratic formula.',
    subject: 'Mathematics',
    videoUrl: 'https://www.youtube.com/embed/i7idZfS8t8w',
    thumbnail: 'https://img.youtube.com/vi/i7idZfS8t8w/hqdefault.jpg',
  },
  {
    title: 'Newton\'s Laws of Motion',
    description: 'Understanding Newton\'s three laws of motion with real-world examples.',
    subject: 'Physics',
    videoUrl: 'https://www.youtube.com/embed/kKKM8Y-u7ds',
    thumbnail: 'https://img.youtube.com/vi/kKKM8Y-u7ds/hqdefault.jpg',
  },
  {
    title: 'Photosynthesis Process',
    description: 'How plants make food using sunlight — the complete photosynthesis process.',
    subject: 'Science',
    videoUrl: 'https://www.youtube.com/embed/uixA8ZXx0KU',
    thumbnail: 'https://img.youtube.com/vi/uixA8ZXx0KU/hqdefault.jpg',
  },
  {
    title: 'English Grammar: Tenses',
    description: 'Master all 12 English tenses with clear examples and practice exercises.',
    subject: 'English',
    videoUrl: 'https://www.youtube.com/embed/3sBMFBzMBYs',
    thumbnail: 'https://img.youtube.com/vi/3sBMFBzMBYs/hqdefault.jpg',
  },
  {
    title: 'World War II Overview',
    description: 'A comprehensive overview of the causes, events and outcomes of World War II.',
    subject: 'History',
    videoUrl: 'https://www.youtube.com/embed/fo2Rb9h788s',
    thumbnail: 'https://img.youtube.com/vi/fo2Rb9h788s/hqdefault.jpg',
  },
  {
    title: 'Chemical Bonding Basics',
    description: 'Ionic, covalent and metallic bonds explained with diagrams and examples.',
    subject: 'Chemistry',
    videoUrl: 'https://www.youtube.com/embed/CGA8sRwqIFg',
    thumbnail: 'https://img.youtube.com/vi/CGA8sRwqIFg/hqdefault.jpg',
  },
  {
    title: 'Trigonometry Fundamentals',
    description: 'Sin, cos, tan and the unit circle — everything you need to know about trig.',
    subject: 'Mathematics',
    videoUrl: 'https://www.youtube.com/embed/PUB0TaZ7bhA',
    thumbnail: 'https://img.youtube.com/vi/PUB0TaZ7bhA/hqdefault.jpg',
  },
];

// Assignments per subject
const ASSIGNMENTS = [
  {
    title: 'Algebra Problem Set',
    description: 'Solve the following algebra problems showing all working steps clearly.',
    subject: 'Mathematics',
    totalMarks: 50,
    questions: [
      { label: 'Solve: 2x + 5 = 15', maxMarks: 10 },
      { label: 'Expand: (x+3)(x-2)', maxMarks: 15 },
      { label: 'Factorise: x² - 9', maxMarks: 15 },
      { label: 'Word problem: A train travels...', maxMarks: 10 },
    ],
    dueDays: 7,
  },
  {
    title: 'Science Lab Report',
    description: 'Write a lab report on the experiment conducted in class. Include hypothesis, method, results and conclusion.',
    subject: 'Science',
    totalMarks: 40,
    questions: [
      { label: 'Hypothesis and aim', maxMarks: 10 },
      { label: 'Materials and method', maxMarks: 10 },
      { label: 'Results and observations', maxMarks: 10 },
      { label: 'Conclusion and evaluation', maxMarks: 10 },
    ],
    dueDays: 10,
  },
  {
    title: 'English Essay: Technology in Education',
    description: 'Write a 500-word essay discussing the impact of technology on modern education.',
    subject: 'English',
    totalMarks: 30,
    questions: [
      { label: 'Introduction paragraph', maxMarks: 5 },
      { label: 'Body paragraph 1 — Benefits', maxMarks: 10 },
      { label: 'Body paragraph 2 — Challenges', maxMarks: 10 },
      { label: 'Conclusion', maxMarks: 5 },
    ],
    dueDays: 5,
  },
  {
    title: 'History: Causes of World War I',
    description: 'Analyse the main causes of World War I. Use MAIN (Militarism, Alliances, Imperialism, Nationalism) as your framework.',
    subject: 'History',
    totalMarks: 40,
    questions: [
      { label: 'Militarism — explain with examples', maxMarks: 10 },
      { label: 'Alliance system — how did it escalate conflict?', maxMarks: 10 },
      { label: 'Imperialism — role in tensions', maxMarks: 10 },
      { label: 'Nationalism — assassination of Franz Ferdinand', maxMarks: 10 },
    ],
    dueDays: 8,
  },
  {
    title: 'Physics: Forces and Motion',
    description: 'Answer all questions on Newton\'s Laws and their applications.',
    subject: 'Physics',
    totalMarks: 50,
    questions: [
      { label: 'State Newton\'s First Law and give an example', maxMarks: 10 },
      { label: 'Calculate force: m=5kg, a=3m/s²', maxMarks: 15 },
      { label: 'Explain Newton\'s Third Law with diagram', maxMarks: 15 },
      { label: 'Real-world application problem', maxMarks: 10 },
    ],
    dueDays: 6,
  },
  {
    title: 'Chemistry: Periodic Table',
    description: 'Complete the following questions about the periodic table and element properties.',
    subject: 'Chemistry',
    totalMarks: 40,
    questions: [
      { label: 'Explain periodic trends in atomic radius', maxMarks: 10 },
      { label: 'Compare metals and non-metals', maxMarks: 10 },
      { label: 'Electron configuration of Na, Cl, Ca', maxMarks: 10 },
      { label: 'Why are noble gases unreactive?', maxMarks: 10 },
    ],
    dueDays: 9,
  },
];

// Quizzes per subject
const QUIZZES = [
  {
    title: 'Mathematics Quiz — Algebra',
    subject: 'Mathematics',
    duration: 20,
    questions: [
      { question: 'What is the value of x in: 2x + 4 = 10?', options: ['2', '3', '4', '5'], correctAnswer: 1, marks: 2 },
      { question: 'Which of the following is a quadratic equation?', options: ['2x + 1 = 0', 'x² + 3x + 2 = 0', '3x = 9', 'x/2 = 4'], correctAnswer: 1, marks: 2 },
      { question: 'Simplify: 3x + 2x', options: ['5x', '6x', '5x²', 'x⁵'], correctAnswer: 0, marks: 2 },
      { question: 'What is the slope of y = 3x + 7?', options: ['7', '3', '10', '1/3'], correctAnswer: 1, marks: 2 },
      { question: 'Solve: x² = 25', options: ['x = 5', 'x = ±5', 'x = 25', 'x = ±25'], correctAnswer: 1, marks: 2 },
      { question: 'What is the y-intercept of y = 2x - 4?', options: ['2', '-4', '4', '-2'], correctAnswer: 1, marks: 2 },
      { question: 'Factor: x² - 4', options: ['(x-2)(x-2)', '(x+2)(x-2)', '(x+4)(x-1)', '(x-4)(x+1)'], correctAnswer: 1, marks: 2 },
      { question: 'If f(x) = x² + 1, what is f(3)?', options: ['7', '9', '10', '4'], correctAnswer: 2, marks: 2 },
      { question: 'What is the degree of 4x³ + 2x - 1?', options: ['1', '2', '3', '4'], correctAnswer: 2, marks: 2 },
      { question: 'Solve: 3(x - 2) = 9', options: ['x = 3', 'x = 5', 'x = 7', 'x = 1'], correctAnswer: 1, marks: 2 },
    ],
  },
  {
    title: 'Science Quiz — Biology',
    subject: 'Science',
    duration: 15,
    questions: [
      { question: 'What is the powerhouse of the cell?', options: ['Nucleus', 'Ribosome', 'Mitochondria', 'Vacuole'], correctAnswer: 2, marks: 2 },
      { question: 'Which gas do plants absorb during photosynthesis?', options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Hydrogen'], correctAnswer: 2, marks: 2 },
      { question: 'What is the basic unit of life?', options: ['Atom', 'Cell', 'Tissue', 'Organ'], correctAnswer: 1, marks: 2 },
      { question: 'DNA stands for?', options: ['Deoxyribonucleic Acid', 'Dinitrogen Acid', 'Dynamic Nucleic Acid', 'Deoxyribose Nitrogen Acid'], correctAnswer: 0, marks: 2 },
      { question: 'Which organ produces insulin?', options: ['Liver', 'Kidney', 'Pancreas', 'Heart'], correctAnswer: 2, marks: 2 },
      { question: 'How many chromosomes does a human cell have?', options: ['23', '44', '46', '48'], correctAnswer: 2, marks: 2 },
      { question: 'What type of blood cells fight infection?', options: ['Red blood cells', 'Platelets', 'White blood cells', 'Plasma'], correctAnswer: 2, marks: 2 },
      { question: 'Photosynthesis occurs in which organelle?', options: ['Mitochondria', 'Chloroplast', 'Nucleus', 'Ribosome'], correctAnswer: 1, marks: 2 },
    ],
  },
  {
    title: 'English Quiz — Grammar',
    subject: 'English',
    duration: 15,
    questions: [
      { question: 'Which sentence is in the past tense?', options: ['She runs fast', 'She ran fast', 'She will run fast', 'She is running'], correctAnswer: 1, marks: 2 },
      { question: 'What is the plural of "child"?', options: ['Childs', 'Childes', 'Children', 'Childrens'], correctAnswer: 2, marks: 2 },
      { question: 'Choose the correct article: ___ apple a day keeps the doctor away.', options: ['A', 'An', 'The', 'No article'], correctAnswer: 1, marks: 2 },
      { question: 'Which is a proper noun?', options: ['city', 'London', 'river', 'mountain'], correctAnswer: 1, marks: 2 },
      { question: 'Identify the adjective: "The tall boy ran quickly."', options: ['boy', 'ran', 'tall', 'quickly'], correctAnswer: 2, marks: 2 },
      { question: 'What is the synonym of "happy"?', options: ['Sad', 'Angry', 'Joyful', 'Tired'], correctAnswer: 2, marks: 2 },
      { question: 'Which sentence uses the correct form of "their/there/they\'re"?', options: ['Their going home', 'There going home', 'They\'re going home', 'Theyre going home'], correctAnswer: 2, marks: 2 },
    ],
  },
  {
    title: 'History Quiz — World Wars',
    subject: 'History',
    duration: 20,
    questions: [
      { question: 'When did World War I begin?', options: ['1912', '1914', '1916', '1918'], correctAnswer: 1, marks: 2 },
      { question: 'Who was assassinated to trigger WWI?', options: ['Kaiser Wilhelm', 'Franz Ferdinand', 'Tsar Nicholas', 'Winston Churchill'], correctAnswer: 1, marks: 2 },
      { question: 'Which country did Germany invade to start WWII?', options: ['France', 'Russia', 'Poland', 'Belgium'], correctAnswer: 2, marks: 2 },
      { question: 'What year did WWII end?', options: ['1943', '1944', '1945', '1946'], correctAnswer: 2, marks: 2 },
      { question: 'The Treaty of Versailles ended which war?', options: ['WWII', 'WWI', 'Korean War', 'Cold War'], correctAnswer: 1, marks: 2 },
      { question: 'Which event brought the USA into WWII?', options: ['D-Day', 'Battle of Britain', 'Pearl Harbor', 'Hiroshima'], correctAnswer: 2, marks: 2 },
      { question: 'What does NATO stand for?', options: ['North Atlantic Treaty Organization', 'National Army Treaty Office', 'North American Trade Organization', 'Naval Alliance Treaty Organization'], correctAnswer: 0, marks: 2 },
      { question: 'Who was the British Prime Minister during WWII?', options: ['Neville Chamberlain', 'Tony Blair', 'Winston Churchill', 'Margaret Thatcher'], correctAnswer: 2, marks: 2 },
    ],
  },
  {
    title: 'Physics Quiz — Forces & Motion',
    subject: 'Physics',
    duration: 20,
    questions: [
      { question: 'What is the unit of force?', options: ['Joule', 'Newton', 'Watt', 'Pascal'], correctAnswer: 1, marks: 2 },
      { question: 'F = ma is Newton\'s which law?', options: ['First', 'Second', 'Third', 'Fourth'], correctAnswer: 1, marks: 2 },
      { question: 'What is the speed of light?', options: ['3×10⁶ m/s', '3×10⁸ m/s', '3×10¹⁰ m/s', '3×10⁴ m/s'], correctAnswer: 1, marks: 2 },
      { question: 'Which quantity has both magnitude and direction?', options: ['Speed', 'Mass', 'Temperature', 'Velocity'], correctAnswer: 3, marks: 2 },
      { question: 'What is the SI unit of energy?', options: ['Newton', 'Watt', 'Joule', 'Pascal'], correctAnswer: 2, marks: 2 },
      { question: 'An object at rest stays at rest — which law?', options: ['Newton\'s 2nd', 'Newton\'s 1st', 'Newton\'s 3rd', 'Hooke\'s Law'], correctAnswer: 1, marks: 2 },
      { question: 'What is the acceleration due to gravity on Earth?', options: ['8.9 m/s²', '9.8 m/s²', '10.8 m/s²', '11 m/s²'], correctAnswer: 1, marks: 2 },
      { question: 'Power = Work / ?', options: ['Force', 'Distance', 'Time', 'Mass'], correctAnswer: 2, marks: 2 },
    ],
  },
  {
    title: 'Chemistry Quiz — Periodic Table',
    subject: 'Chemistry',
    duration: 15,
    questions: [
      { question: 'What is the chemical symbol for Gold?', options: ['Go', 'Gd', 'Au', 'Ag'], correctAnswer: 2, marks: 2 },
      { question: 'How many elements are in the periodic table?', options: ['108', '112', '118', '120'], correctAnswer: 2, marks: 2 },
      { question: 'What is the atomic number of Carbon?', options: ['4', '6', '8', '12'], correctAnswer: 1, marks: 2 },
      { question: 'Which group are the noble gases in?', options: ['Group 1', 'Group 7', 'Group 17', 'Group 18'], correctAnswer: 3, marks: 2 },
      { question: 'What is H₂O?', options: ['Hydrogen Peroxide', 'Water', 'Hydrochloric Acid', 'Ammonia'], correctAnswer: 1, marks: 2 },
      { question: 'Which element has the symbol Na?', options: ['Nitrogen', 'Nickel', 'Sodium', 'Neon'], correctAnswer: 2, marks: 2 },
      { question: 'What type of bond forms between Na and Cl?', options: ['Covalent', 'Metallic', 'Ionic', 'Hydrogen'], correctAnswer: 2, marks: 2 },
      { question: 'The pH of pure water is?', options: ['0', '5', '7', '14'], correctAnswer: 2, marks: 2 },
    ],
  },
];

// ─── HELPERS ───────────────────────────────────────────────────────────────

function dueDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

// ─── MAIN ──────────────────────────────────────────────────────────────────

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ Connected to MongoDB\n');

  // 1. School Structure
  console.log('📚 Setting up school structure...');
  await SchoolStructure.deleteMany({});
  await SchoolStructure.create({
    classes: CLASSES,
    allSubjects: ALL_SUBJECTS,
  });
  console.log('   Classes:', CLASSES.map(c => c.name).join(', '));

  // 2. Teacher
  console.log('\n👨‍🏫 Creating teacher...');
  await User.deleteOne({ email: TEACHER.email });
  const teacher = new User({ ...TEACHER, isActive: true });
  await teacher.save(); // pre-save hook hashes password
  console.log(`   ✅ ${teacher.name} — ${TEACHER.email} / ${TEACHER.password}`);

  // 3. Students — 5 per class
  console.log('\n🎓 Creating students...');
  const createdStudents = [];

  for (const cls of CLASSES) {
    for (const [name, emailBase] of STUDENT_NAMES) {
      const email = `${emailBase}.${cls.name.replace(/\s/g, '').toLowerCase()}@school.com`;
      await User.deleteOne({ email });
      const student = new User({
        name,
        email,
        password: 'Student@123',
        role: 'student',
        class: cls.name,
        section: 'A',
        subjects: cls.subjects,
        isActive: true,
      });
      await student.save(); // pre-save hook hashes password
      createdStudents.push(student);
      console.log(`   ✅ [${cls.name}] ${name} — ${email}`);
    }
  }

  // 4. Videos — for each class
  console.log('\n🎥 Creating videos...');
  await Video.deleteMany({ teacherId: teacher._id });

  for (const cls of CLASSES) {
    for (const v of VIDEOS) {
      // Only add video if subject is in this class
      if (!cls.subjects.includes(v.subject)) continue;
      await Video.create({
        title: v.title,
        description: v.description,
        subject: v.subject,
        class: cls.name,
        teacherId: teacher._id,
        videoUrl: v.videoUrl,
        thumbnail: v.thumbnail,
        duration: 'Auto-detected',
        isUploaded: false,
        views: Math.floor(Math.random() * 50),
      });
      console.log(`   ✅ [${cls.name}] ${v.subject}: ${v.title}`);
    }
  }

  // 5. Assignments — for each class
  console.log('\n📝 Creating assignments...');
  await Assignment.deleteMany({ teacherId: teacher._id });

  for (const cls of CLASSES) {
    for (const a of ASSIGNMENTS) {
      if (!cls.subjects.includes(a.subject)) continue;
      await Assignment.create({
        title: a.title,
        description: a.description,
        subject: a.subject,
        class: cls.name,
        teacherId: teacher._id,
        dueDate: dueDate(a.dueDays),
        totalMarks: a.totalMarks,
        questions: a.questions,
      });
      console.log(`   ✅ [${cls.name}] ${a.subject}: ${a.title}`);
    }
  }

  // 6. Quizzes — for each class
  console.log('\n❓ Creating quizzes...');
  await Quiz.deleteMany({ teacherId: teacher._id });

  for (const cls of CLASSES) {
    for (const q of QUIZZES) {
      if (!cls.subjects.includes(q.subject)) continue;
      const totalMarks = q.questions.reduce((s, qu) => s + qu.marks, 0);
      await Quiz.create({
        title: q.title,
        subject: q.subject,
        class: cls.name,
        teacherId: teacher._id,
        questions: q.questions,
        duration: q.duration,
        totalMarks,
        isActive: true,
      });
      console.log(`   ✅ [${cls.name}] ${q.subject}: ${q.title}`);
    }
  }

  // ─── SUMMARY ───────────────────────────────────────────────────────────
  console.log('\n' + '═'.repeat(60));
  console.log('🎉 DEMO SEED COMPLETE!');
  console.log('═'.repeat(60));
  console.log('\n📋 LOGIN CREDENTIALS\n');
  console.log('👑 ADMIN');
  console.log('   Email:    admin@school.com');
  console.log('   Password: Admin@123  (or whatever you set)\n');
  console.log('👨‍🏫 TEACHER');
  console.log(`   Email:    ${TEACHER.email}`);
  console.log(`   Password: ${TEACHER.password}\n`);
  console.log('🎓 STUDENTS (password for all: Student@123)');
  for (const cls of CLASSES) {
    console.log(`\n   ${cls.name}:`);
    for (const [name, emailBase] of STUDENT_NAMES) {
      const email = `${emailBase}.${cls.name.replace(/\s/g, '').toLowerCase()}@school.com`;
      console.log(`     ${name.padEnd(18)} ${email}`);
    }
  }
  console.log('\n' + '═'.repeat(60));

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
