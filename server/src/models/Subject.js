const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      minlength: [2, 'Subject name must be at least 2 characters'],
      maxlength: [100, 'Subject name is too long'],
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [20, 'Subject code is too long'],
      default: '',
    },
    semester: {
      type: Number,
      required: [true, 'Semester is required'],
      min: [1, 'Semester must be between 1 and 4'],
      max: [4, 'Semester must be between 1 and 4'],
    },
    units: {
      type: [String],
      validate: {
        validator: (units) => units.length <= 20,
        message: 'Too many units',
      },
    },
  },
  { timestamps: true }
);

// Prevent duplicate subjects within the same semester.
subjectSchema.index({ name: 1, semester: 1 }, { unique: true });
subjectSchema.index({ semester: 1 });

module.exports = mongoose.model('Subject', subjectSchema);
