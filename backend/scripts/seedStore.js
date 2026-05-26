require('dotenv').config();
const mongoose = require('mongoose');
const StoreItem = require('../models/StoreItem');
const User = require('../models/User');

const BOOKS = [
  {
    title: 'Mathematics Class 10 — Complete Guide',
    description: 'A comprehensive guide covering all Class 10 Mathematics topics including Algebra, Geometry, Trigonometry, Statistics and Probability with solved examples and practice exercises.',
    type: 'book',
    subject: 'Mathematics',
    price: 5.99,
    author: 'Dr. R.K. Sharma',
    pages: 320,
    coverImage: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=400&q=80',
    fileUrl: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF1.pdf'
  },
  {
    title: 'Science Class 10 — Physics & Chemistry',
    description: 'Detailed notes on Physics (Forces, Motion, Electricity, Light) and Chemistry (Acids, Bases, Metals, Carbon Compounds) for Class 10 students with diagrams and MCQs.',
    type: 'book',
    subject: 'Science',
    price: 6.49,
    author: 'Prof. S. Mehta',
    pages: 280,
    coverImage: 'https://images.unsplash.com/photo-1532094349884-543559c5f185?w=400&q=80',
    fileUrl: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF1.pdf'
  },
  {
    title: 'English Grammar & Composition — Grade 10',
    description: 'Master English grammar rules, essay writing, comprehension passages, letter writing and creative writing. Includes 200+ practice exercises with answer keys.',
    type: 'book',
    subject: 'English',
    price: 4.99,
    author: 'Mrs. P. Collins',
    pages: 240,
    coverImage: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=400&q=80',
    fileUrl: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF1.pdf'
  },
  {
    title: 'Social Studies — History & Geography Class 10',
    description: 'Complete coverage of World History, Nepal History, Physical Geography, Human Geography and Civics for Class 10 board examination preparation.',
    type: 'book',
    subject: 'Social',
    price: 5.49,
    author: 'B.K. Thapa',
    pages: 300,
    coverImage: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=400&q=80',
    fileUrl: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF1.pdf'
  },
  {
    title: 'Mathematics Formula Handbook',
    description: 'Quick reference handbook containing all important formulas, theorems and identities for Class 9-10 Mathematics. Perfect for last-minute revision before exams.',
    type: 'notes',
    subject: 'Mathematics',
    price: 2.99,
    author: 'My School Faculty',
    pages: 80,
    coverImage: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&q=80',
    fileUrl: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF1.pdf'
  },
  {
    title: 'Science Lab Manual — Class 10',
    description: 'Step-by-step instructions for all Class 10 Science practical experiments including observations, results, precautions and viva questions.',
    type: 'pdf',
    subject: 'Science',
    price: 3.49,
    author: 'My School Science Dept.',
    pages: 120,
    coverImage: 'https://images.unsplash.com/photo-1507413245164-6160d8298b31?w=400&q=80',
    fileUrl: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF1.pdf'
  },
  {
    title: 'English Literature — Poems & Prose Class 10',
    description: 'Detailed analysis of all prescribed poems and prose chapters for Class 10 English Literature. Includes character sketches, themes, and model answers.',
    type: 'book',
    subject: 'English',
    price: 4.49,
    author: 'Dr. A. Patel',
    pages: 190,
    coverImage: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&q=80',
    fileUrl: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF1.pdf'
  },
  {
    title: 'General Knowledge Encyclopedia for Students',
    description: 'A comprehensive general knowledge book covering Science, History, Geography, Sports, Current Affairs and Nepal-specific topics for competitive exams and quizzes.',
    type: 'book',
    subject: 'General Knowledge',
    price: 7.99,
    author: 'Editorial Team',
    pages: 450,
    coverImage: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=400&q=80',
    fileUrl: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF1.pdf'
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  const admin = await User.findOne({ role: 'admin' });
  if (!admin) { console.log('No admin found'); process.exit(1); }

  let added = 0, skipped = 0;
  for (const book of BOOKS) {
    const exists = await StoreItem.findOne({ title: book.title });
    if (exists) { console.log(`Skipping (exists): ${book.title}`); skipped++; continue; }
    await StoreItem.create({ ...book, uploadedBy: admin._id, isActive: true, downloads: 0 });
    console.log(`✅ Added: ${book.title}`);
    added++;
  }

  console.log(`\nDone! Added: ${added}, Skipped: ${skipped}`);
  process.exit(0);
}

seed().catch(e => { console.error(e.message); process.exit(1); });
