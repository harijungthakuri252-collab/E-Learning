const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directories exist
const uploadDirs = ['uploads/assignments', 'uploads/videos', 'uploads/materials', 'uploads/chat', 'uploads/thumbnails'];
uploadDirs.forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ── Memory storage — for videos/thumbnails going to Cloudinary ──
const memoryStorage = multer.memoryStorage();

// ── Disk storage — for assignments, chat, materials (local) ──
const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (req.baseUrl.includes('assignments')) cb(null, 'uploads/assignments/');
    else if (req.baseUrl.includes('messages') || req.baseUrl.includes('groups')) cb(null, 'uploads/chat/');
    else cb(null, 'uploads/materials/');
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});
// ── Allowed extension sets ──
const ALLOWED_ASSIGNMENT_EXTS = new Set([
  'pdf','doc','docx','ppt','pptx','txt','jpg','jpeg','png','gif','webp',
  'mp4','mp3','wav','avi','mov',
  'c','cpp','cs','java','py','js','ts','rb','php','go','rs','swift','kt','r',
  'html','htm','css','scss','json','xml',
  'ipynb','csv','xlsx','xls',
  'zip','rar','7z','tar','gz',
  'md','sh','bat','yaml','yml','toml','ini','env'
]);

// ── File filters ──
const assignmentFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  if (ALLOWED_ASSIGNMENT_EXTS.has(ext)) return cb(null, true);
  cb(new Error(`File type .${ext} is not allowed for assignments`));
};

const videoFileFilter = (req, file, cb) => {
  const videoExts = new Set(['mp4','avi','mov','wmv','flv','mkv','webm']);
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  if (videoExts.has(ext)) return cb(null, true);
  cb(new Error(`Video files only. Got: .${ext}`));
};

const materialFileFilter = (req, file, cb) => {
  const materialExts = new Set(['pdf','doc','docx','ppt','pptx','txt','jpg','jpeg','png']);
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  if (materialExts.has(ext)) return cb(null, true);
  cb(new Error(`File type .${ext} not allowed`));
};

const chatFileFilter = (req, file, cb) => {
  const allowed = /jpg|jpeg|png|gif|webp|mp4|avi|mov|mkv|pdf|doc|docx|ppt|pptx|txt|zip/;
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  if (allowed.test(ext)) cb(null, true);
  else cb(new Error('File type not allowed in chat'));
};

const imageFileFilter = (req, file, cb) => {
  const allowed = /jpg|jpeg|png|webp|gif/;
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  if (allowed.test(ext)) cb(null, true);
  else cb(new Error('Thumbnail must be an image (JPG, PNG, WEBP, GIF)'));
};

// ── Multer instances ──

// Assignments — local disk
const uploadAssignment = multer({
  storage: diskStorage,
  fileFilter: assignmentFileFilter,
  limits: { fileSize: 50 * 1024 * 1024 }
}).single('file');

// Videos — disk storage first, then streamed to Cloudinary (no RAM buffering)
const uploadVideo = multer({
  storage: diskStorage,
  fileFilter: videoFileFilter,
  // No fileSize limit
}).single('video');

// Combined video + optional thumbnail
// Video → disk → Cloudinary stream
// Thumbnail → memory (small, fine in RAM)
const uploadVideoWithThumbnail = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      if (file.fieldname === 'thumbnail') cb(null, 'uploads/thumbnails/');
      else cb(null, 'uploads/videos/');
    },
    filename: (req, file, cb) => {
      const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, unique + path.extname(file.originalname));
    }
  }),
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'thumbnail') return imageFileFilter(req, file, cb);
    videoFileFilter(req, file, cb);
  }
}).fields([
  { name: 'video', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 }
]);

// Materials — local disk
const uploadMaterial = multer({
  storage: diskStorage,
  fileFilter: materialFileFilter,
  limits: { fileSize: 20 * 1024 * 1024 }
}).single('file');

// Chat files — local disk
const uploadChatFile = multer({
  storage: diskStorage,
  fileFilter: chatFileFilter,
  limits: { fileSize: 50 * 1024 * 1024 }
}).single('file');

// Thumbnail only — memory (small image, fine in RAM)
const uploadThumbnail = multer({
  storage: memoryStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
}).single('thumbnail');

module.exports = {
  uploadAssignment,
  uploadVideo,
  uploadMaterial,
  uploadChatFile,
  uploadThumbnail,
  uploadVideoWithThumbnail,
};
