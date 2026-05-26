const express = require('express');
const router = express.Router();
const StoreItem = require('../models/StoreItem');
const Purchase = require('../models/Purchase');
const { authenticate, authorize } = require('../middleware/auth');

// Get my purchases (student) — must be BEFORE /:id route
router.get('/my-purchases', authenticate, authorize('student'), async (req, res) => {
  try {
    const purchases = await Purchase.find({ studentId: req.user._id })
      .populate('itemId')
      .sort({ purchasedAt: -1 });
    res.json({ purchases });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all store items
router.get('/', authenticate, async (req, res) => {
  try {
    const { type, subject } = req.query;
    let filter = {};

    if (req.user.role === 'student') {
      filter.isActive = true;
      const SchoolStructure = require('../models/SchoolStructure');
      const structure = await SchoolStructure.findOne();
      if (structure) {
        const classData = structure.classes.find(c => c.name === req.user.class);
        if (classData && classData.subjects.length > 0) {
          filter.subject = { $in: classData.subjects };
        }
      }
      if (subject && subject !== 'all') {
        filter.subject = subject;
      }
    } else {
      // Admin/teacher — show ALL items including inactive
      if (type) filter.type = type;
      if (subject) filter.subject = subject;
    }

    const items = await StoreItem.find(filter)
      .populate('uploadedBy', 'name')
      .sort({ createdAt: -1 });

    res.json({ items });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Add store item (admin/teacher)
router.post('/', authenticate, authorize('admin', 'teacher'), async (req, res) => {
  try {
    const { title, description, type, subject, price, fileUrl, coverImage, author, pages } = req.body;

    if (!title || !title.trim()) return res.status(400).json({ message: 'Title is required' });
    if (/^\d+$/.test(title.trim())) return res.status(400).json({ message: 'Title cannot be numbers only' });
    if (!description || !description.trim()) return res.status(400).json({ message: 'Description is required' });
    if (/^\d+$/.test(description.trim())) return res.status(400).json({ message: 'Description cannot be numbers only' });
    if (price === undefined || price === null || Number(price) < 0) return res.status(400).json({ message: 'Price must be 0 or greater' });
    if (!fileUrl || !fileUrl.trim()) return res.status(400).json({ message: 'File URL is required' });
    try { new URL(fileUrl); } catch (e) { return res.status(400).json({ message: 'File URL must be a valid URL' }); }
    if (author && /^\d+$/.test(author.trim())) return res.status(400).json({ message: 'Author name cannot be numbers only' });

    const item = new StoreItem({
      title,
      description,
      type,
      subject,
      price,
      fileUrl,
      coverImage,
      author,
      pages,
      uploadedBy: req.user._id
    });

    await item.save();

    res.status(201).json({ message: 'Item added to store', item });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Purchase item (student)
router.post('/:id/purchase', authenticate, authorize('student'), async (req, res) => {
  try {
    const item = await StoreItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    // Prevent purchasing deactivated items
    if (!item.isActive) {
      return res.status(400).json({ message: 'This item is no longer available' });
    }

    // Check if already purchased
    const existingPurchase = await Purchase.findOne({
      studentId: req.user._id,
      itemId: req.params.id
    });

    if (existingPurchase) {
      return res.status(400).json({ message: 'Already purchased' });
    }

    const purchase = new Purchase({
      studentId: req.user._id,
      itemId: req.params.id,
      price: item.price
    });

    await purchase.save();

    // Increment downloads
    item.downloads += 1;
    await item.save();

    res.json({ message: 'Purchase successful', fileUrl: item.fileUrl });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete store item (admin)
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    await StoreItem.findByIdAndDelete(req.params.id);
    res.json({ message: 'Item deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Edit store item (admin)
router.put('/:id', authenticate, authorize('admin', 'teacher'), async (req, res) => {
  try {
    const { title, description, type, subject, price, fileUrl, coverImage, author, pages, isActive } = req.body;
    if (title && /^\d+$/.test(title.trim())) return res.status(400).json({ message: 'Title cannot be numbers only' });
    if (price !== undefined && Number(price) < 0) return res.status(400).json({ message: 'Price must be 0 or greater' });

    const item = await StoreItem.findByIdAndUpdate(
      req.params.id,
      { title, description, type, subject, price: price !== undefined ? Number(price) : undefined, fileUrl, coverImage, author, pages, isActive },
      { new: true, runValidators: true }
    );
    if (!item) return res.status(404).json({ message: 'Item not found' });
    res.json({ message: 'Item updated', item });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
