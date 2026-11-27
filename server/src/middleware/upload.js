const multer = require('multer');
const config = require('../config/config');
const ApiError = require('../utils/ApiError');

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/octet-stream', // some browsers send this; signature check catches impostors later
]);

// Memory storage: we validate content signatures before anything touches disk or Cloudinary.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxFileSizeMb * 1024 * 1024, files: 1 },
  fileFilter(req, file, cb) {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      const err = new Error('Unsupported file type. Only PDF, PPT and PPTX files are allowed.');
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

const singleMaterialUpload = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(ApiError.badRequest(`File is too large. Maximum allowed size is ${config.maxFileSizeMb} MB.`));
      }
      return next(err.status ? ApiError.badRequest(err.message) : err);
    }
    next();
  });
};

module.exports = { singleMaterialUpload };
