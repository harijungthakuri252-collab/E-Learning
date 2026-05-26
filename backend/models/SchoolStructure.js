const mongoose = require('mongoose');

const SchoolStructureSchema = new mongoose.Schema({
  classes: [{
    name: { type: String, required: true }, // e.g., "Grade 10", "Class 10"
    sections: [{ type: String }], // e.g., ["A", "B", "C"]
    subjects: [{ type: String }] // e.g., ["Mathematics", "Science", "English"]
  }],
  allSubjects: [{ type: String }], // Master list of all subjects in school
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('SchoolStructure', SchoolStructureSchema);
