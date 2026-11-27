const mongoose = require('mongoose');
const Material = require('../models/Material');
const Subject = require('../models/Subject');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { validateUpload } = require('../utils/fileValidation');
const storage = require('../services/storage');
const config = require('../config/config');

const MAX_PAGE_SIZE = 50;

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, parseInt(query.limit, 10) || 12));
  const sort =
    query.sort === 'title'
      ? { title: 1 }
      : query.sort === 'oldest'
      ? { createdAt: 1 }
      : { createdAt: -1 };
  return { page, limit, sort, skip: (page - 1) * limit };
}

async function resolveSubject(subjectId, semester) {
  if (!mongoose.isValidObjectId(subjectId)) {
    throw ApiError.badRequest('Please choose a valid subject.');
  }
  const subject = await Subject.findById(subjectId);
  if (!subject) throw ApiError.badRequest('Please choose a valid subject.');
  if (semester && subject.semester !== Number(semester)) {
    throw ApiError.badRequest('The selected subject belongs to a different semester.');
  }
  return subject;
}

function fileMetaFromStorage(meta, valid) {
  return {
    originalName: meta.originalName || valid.baseName,
    mimeType: valid.mimeType,
    size: valid.size,
    fileType: valid.fileType,
    storage: meta.storage,
    publicId: meta.publicId || null,
    storageKey: meta.storageKey || null,
  };
}

/**
 * Build a Mongo filter for the public browse/search endpoint.
 * Only APPROVED materials are ever returned to ordinary students.
 */
function buildSearchFilter(query) {
  const filter = { status: 'approved' };
  const semester = parseInt(query.semester, 10);
  if (Number.isInteger(semester) && semester >= 1 && semester <= 4) filter.semester = semester;

  if (query.subject && mongoose.isValidObjectId(query.subject)) filter.subject = query.subject;

  if (query.unit && String(query.unit).trim()) {
    filter.unit = { $regex: String(query.unit).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }

  if (query.fileType && Material.FILE_TYPES.includes(String(query.fileType))) {
    filter['file.fileType'] = String(query.fileType);
  }

  const keyword = String(query.keyword || '').trim();
  if (keyword) {
    filter.$text = { $search: keyword };
  }

  const tag = String(query.tag || '').trim().toLowerCase();
  if (tag) filter.tags = tag;

  return filter;
}

/** POST /api/materials — students upload; file lands in 'pending' state. */
const createMaterial = asyncHandler(async (req, res) => {
  const { title, description, semester, subject: subjectId, unit, tags } = req.body || {};

  if (!title || String(title).trim().length < 3) {
    throw ApiError.badRequest('Title must be at least 3 characters.');
  }
  const semesterNum = parseInt(semester, 10);
  if (!Number.isInteger(semesterNum) || semesterNum < 1 || semesterNum > 4) {
    throw ApiError.badRequest('Semester must be between 1 and 4.');
  }
  const subject = await resolveSubject(subjectId, semesterNum);

  const valid = validateUpload(req.file, config.maxFileSizeMb);
  if (valid.error) throw ApiError.badRequest(valid.error);

  const storageMeta = await storage.uploadFile({
    buffer: req.file.buffer,
    displayName: valid.baseName,
    fileType: valid.fileType,
  });

  const material = await Material.create({
    title: String(title).trim(),
    description: String(description || '').trim(),
    semester: semesterNum,
    subject: subject._id,
    unit: String(unit || '').trim(),
    tags: Array.isArray(tags) ? tags : String(tags || '').split(','),
    file: fileMetaFromStorage(storageMeta, { ...valid, mimeType: req.file.mimetype, size: req.file.size }),
    uploadedBy: req.user._id,
    status: 'pending',
  });

  res.status(201).json({
    success: true,
    message: 'Upload received. Your material is pending administrator approval.',
    data: material,
  });
});

/** GET /api/materials — approved materials only, with search/filter/sort/pagination. */
const listApproved = asyncHandler(async (req, res) => {
  const { page, limit, sort, skip } = parsePagination(req.query);
  const filter = buildSearchFilter(req.query);

  const [items, total] = await Promise.all([
    Material.find(filter, filter.$text ? { score: { $meta: 'textScore' } } : undefined)
      .populate('subject', 'name code semester')
      .populate('uploadedBy', 'name')
      .sort(filter.$text ? { score: { $meta: 'textScore' } } : sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Material.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { items, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

/** GET /api/materials/mine — the student's own uploads in every status. */
const listMine = asyncHandler(async (req, res) => {
  const { page, limit, sort, skip } = parsePagination(req.query);
  const filter = { uploadedBy: req.user._id };
  const status = req.query.status;
  if (status && Material.STATUSES.includes(status)) filter.status = status;

  const [items, total] = await Promise.all([
    Material.find(filter)
      .populate('subject', 'name code semester')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Material.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { items, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

/** GET /api/materials/:id — visible if approved, or if the requester owns it / is admin. */
const getMaterial = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid material id.');
  const material = await Material.findById(req.params.id)
    .populate('subject', 'name code semester')
    .populate('uploadedBy', 'name')
    .populate('reviewedBy', 'name');
  if (!material) throw ApiError.notFound('Material not found.');

  const isOwner = material.uploadedBy?._id?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (material.status !== 'approved' && !isOwner && !isAdmin) {
    throw ApiError.notFound('Material not found.'); // do not leak existence of pending/rejected items
  }
  res.json({ success: true, data: material });
});

/** GET /api/materials/:id/file — authorized preview/download link. */
const getMaterialFile = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid material id.');
  const material = await Material.findById(req.params.id).select('file status uploadedBy title');
  if (!material) throw ApiError.notFound('Material not found.');

  const isOwner = material.uploadedBy?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (material.status !== 'approved' && !isOwner && !isAdmin) {
    throw ApiError.notFound('Material not found.');
  }

  const download = req.query.download === '1';
  const filename = (material.file.originalName || `material.${material.file.fileType}`).replace(/["\\]/g, '');

  if (material.file.storage === 'cloudinary') {
    const url = storage.getSecureFileUrl(material.file, {
      download,
      filename,
    });
    if (!url) throw ApiError.notFound('Stored file could not be resolved.');
    return res.json({ success: true, data: { url, expiresIn: 300 } });
  }

  const buffer = await storage.getLocalFileStream(material.file);
  if (!buffer) throw ApiError.notFound('Stored file is missing on the server.');

  res.setHeader(
    'Content-Type',
    material.file.mimeType || 'application/octet-stream'
  );
  res.setHeader(
    'Content-Disposition',
    `${download ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(filename)}`
  );
  res.setHeader('Content-Length', buffer.length);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(buffer);
});

/**
 * PATCH /api/materials/:id — owner updates a rejected/pending material.
 * Editing re-submits it for approval (status back to pending) unless only metadata changed... 
 * we keep it simple and safe: any owner edit re-queues the material as pending.
 */
const updateMaterial = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid material id.');
  const material = await Material.findById(req.params.id);
  if (!material) throw ApiError.notFound('Material not found.');

  const isOwner = material.uploadedBy.toString() === req.user._id.toString();
  if (!isOwner) {
    throw ApiError.forbidden('You can only edit your own materials.');
  }
  if (req.user.role !== 'admin' && material.status === 'approved') {
    throw ApiError.badRequest('Approved materials cannot be edited. Ask an administrator to reject it first.');
  }

  const { title, description, semester, subject: subjectId, unit, tags } = req.body || {};

  if (title !== undefined) {
    if (String(title).trim().length < 3) throw ApiError.badRequest('Title must be at least 3 characters.');
    material.title = String(title).trim();
  }
  if (description !== undefined) material.description = String(description).trim();
  if (unit !== undefined) material.unit = String(unit).trim().slice(0, 80);
  if (tags !== undefined) {
    material.tags = Array.isArray(tags) ? tags : String(tags).split(',');
  }
  if (semester !== undefined) {
    const semesterNum = parseInt(semester, 10);
    if (!Number.isInteger(semesterNum) || semesterNum < 1 || semesterNum > 4) {
      throw ApiError.badRequest('Semester must be between 1 and 4.');
    }
    material.semester = semesterNum;
  }
  if (subjectId !== undefined) {
    const subject = await resolveSubject(subjectId, material.semester);
    material.subject = subject._id;
  }

  // Optional replacement file upload
  if (req.file) {
    const valid = validateUpload(req.file, config.maxFileSizeMb);
    if (valid.error) throw ApiError.badRequest(valid.error);
    const storageMeta = await storage.uploadFile({
      buffer: req.file.buffer,
      displayName: valid.baseName,
      fileType: valid.fileType,
    });
    const oldFile = material.file;
    material.file = fileMetaFromStorage(storageMeta, {
      ...valid,
      mimeType: req.file.mimetype,
      size: req.file.size,
    });
    if (oldFile) await storage.deleteFile(oldFile); // clean up replaced file
  }

  material.status = 'pending';
  material.reviewedBy = null;
  material.reviewedAt = null;
  material.rejectionReason = '';

  await material.save();
  res.json({
    success: true,
    message: 'Material updated and re-submitted for approval.',
    data: material,
  });
});

/** DELETE /api/materials/:id — owner deletes own non-approved material; admin deletes anything. */
const deleteMaterial = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid material id.');
  const material = await Material.findById(req.params.id);
  if (!material) throw ApiError.notFound('Material not found.');

  const isOwner = material.uploadedBy.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isAdmin) {
    if (!isOwner) throw ApiError.forbidden('You can only delete your own materials.');
    if (material.status === 'approved') {
      throw ApiError.forbidden('Approved materials can only be removed by an administrator.');
    }
  }

  await storage.deleteFile(material.file);
  await material.deleteOne();
  res.json({ success: true, message: 'Material deleted.' });
});

module.exports = {
  createMaterial,
  listApproved,
  listMine,
  getMaterial,
  getMaterialFile,
  updateMaterial,
  deleteMaterial,
};
