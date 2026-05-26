const express = require('express');
const router = express.Router();
const SchoolStructure = require('../models/SchoolStructure');
const { authenticate, authorize } = require('../middleware/auth');

// Get school structure
router.get('/', authenticate, async (req, res) => {
  try {
    let structure = await SchoolStructure.findOne();
    
    // Create default structure if none exists
    if (!structure) {
      structure = new SchoolStructure({
        classes: [],
        allSubjects: []
      });
      await structure.save();
    }
    
    res.json({ structure });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update school structure (admin only)
router.put('/', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { classes, allSubjects } = req.body;
    
    let structure = await SchoolStructure.findOne();
    
    if (!structure) {
      structure = new SchoolStructure({ classes, allSubjects });
    } else {
      structure.classes = classes;
      structure.allSubjects = allSubjects;
      structure.updatedAt = Date.now();
    }
    
    await structure.save();
    
    res.json({ message: 'School structure updated', structure });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Add a class
router.post('/classes', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { name, sections, subjects } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ message: 'Class name is required' });
    if (/^\d+$/.test(name.trim())) return res.status(400).json({ message: 'Class name cannot be numbers only' });
    if (!sections || sections.length === 0) return res.status(400).json({ message: 'At least one section is required' });
    const invalidSec = sections.find(s => /^\d+$/.test(s));
    if (invalidSec) return res.status(400).json({ message: `Section "${invalidSec}" cannot be numbers only` });
    if (!subjects || subjects.length === 0) return res.status(400).json({ message: 'Assign at least one subject to the class' });
    
    let structure = await SchoolStructure.findOne();
    if (!structure) {
      structure = new SchoolStructure({ classes: [], allSubjects: [] });
    }
    
    structure.classes.push({ name, sections, subjects });
    structure.updatedAt = Date.now();
    await structure.save();
    
    res.json({ message: 'Class added', structure });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update a class — uses _id for safe identification (not array index)
router.put('/classes/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { name, sections, subjects } = req.body;

    let structure = await SchoolStructure.findOne();
    if (!structure) return res.status(404).json({ message: 'School structure not found' });

    const cls = structure.classes.id(req.params.id);
    if (!cls) return res.status(404).json({ message: 'Class not found' });

    cls.name = name;
    cls.sections = sections;
    cls.subjects = subjects;
    structure.updatedAt = Date.now();
    await structure.save();

    res.json({ message: 'Class updated', structure });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete a class — uses _id for safe identification (not array index)
router.delete('/classes/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    let structure = await SchoolStructure.findOne();
    if (!structure) return res.status(404).json({ message: 'School structure not found' });

    const cls = structure.classes.id(req.params.id);
    if (!cls) return res.status(404).json({ message: 'Class not found' });

    cls.deleteOne();
    structure.updatedAt = Date.now();
    await structure.save();

    res.json({ message: 'Class deleted', structure });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Add subject to master list
router.post('/subjects', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { subject } = req.body;
    if (!subject || !subject.trim()) return res.status(400).json({ message: 'Subject name is required' });
    if (/^\d+$/.test(subject.trim())) return res.status(400).json({ message: 'Subject name cannot be numbers only' });
    if (subject.trim().length < 2) return res.status(400).json({ message: 'Subject name must be at least 2 characters' });
    
    let structure = await SchoolStructure.findOne();
    if (!structure) {
      structure = new SchoolStructure({ classes: [], allSubjects: [] });
    }
    
    if (!structure.allSubjects.includes(subject)) {
      structure.allSubjects.push(subject);
      structure.updatedAt = Date.now();
      await structure.save();
    }
    
    res.json({ message: 'Subject added', structure });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete a subject from master list
router.delete('/subjects/:subject', authenticate, authorize('admin'), async (req, res) => {
  try {
    const subject = decodeURIComponent(req.params.subject);
    let structure = await SchoolStructure.findOne();
    if (!structure) return res.status(404).json({ message: 'School structure not found' });

    structure.allSubjects = structure.allSubjects.filter(s => s !== subject);
    // Also remove from any classes that had this subject
    structure.classes.forEach(cls => {
      cls.subjects = cls.subjects.filter(s => s !== subject);
    });
    structure.updatedAt = Date.now();
    await structure.save();

    res.json({ message: 'Subject deleted', structure });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
