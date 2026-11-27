const mongoose = require('mongoose');

const SEMESTERS = [1, 2, 3, 4];
const STATUSES = ['pending', 'approved', 'rejected'];
const FILE_TYPES = ['pdf', 'ppt', 'pptx'];

const fileMetaSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true, min: 0 },
    fileType: { type: String, enum: FILE_TYPES, required: true },
    // Cloudinary: { publicId, url }; local storage: { storageKey (random name on disk) }
    publicId: { type: String, default: null },
    storageKey: { type: String, default: null },
    storage: { type: String, enum: ['cloudinary', 'local'], required: true },
  },
  { _id: false }
);

const materialSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [150, 'Title is too long'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description is too long'],
      default: '',
    },
    semester: {
      type: Number,
      required: [true, 'Semester is required'],
      min: [1, 'Semester must be between 1 and 4'],
      max: [4, 'Semester must be between 1 and 4'],
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject is required'],
    },
    unit: {
      type: String,
      trim: true,
      maxlength: [80, 'Unit is too long'],
      default: '',
    },
    tags: {
      type: [String],
      default: [],
      set: (tags) =>
        Array.isArray(tags)
          ? tags
              .map((t) => String(t).trim().toLowerCase())
              .filter(Boolean)
              .slice(0, 10)
          : [],
    },
    file: { type: fileMetaSchema, required: true },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: { type: String, enum: STATUSES, default: 'pending', index: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, maxlength: [1000, 'Reason is too long'], default: '' },
  },
  { timestamps: true }
);

materialSchema.index({ status: 1, semester: 1, subject: 1 });
materialSchema.index({ title: 'text', description: 'text', tags: 'text' });
materialSchema.index({ uploadedBy: 1, status: 1 });
materialSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Material', materialSchema);
module.exports.STATUSES = STATUSES;
module.exports.FILE_TYPES = FILE_TYPES;
module.exports.SEMESTERS = SEMESTERS;
