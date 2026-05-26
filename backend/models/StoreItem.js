const mongoose = require('mongoose');

const storeItemSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['pdf', 'book', 'research', 'notes'],
    required: true
  },
  subject: String,
  price: {
    type: Number,
    required: true,
    default: 0
  },
  fileUrl: {
    type: String,
    required: true
  },
  coverImage: String,
  author: String,
  pages: Number,
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  downloads: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('StoreItem', storeItemSchema);
