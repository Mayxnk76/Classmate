const mongoose = require('mongoose');
const Material = require('../models/Material');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const storage = require('../services/storage');

/** GET /api/admin/stats — summary cards for the admin dashboard. */
const getStats = asyncHandler(async (req, res) => {
  const [totalUsers, totalMaterials, pending, approved, rejected] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    Material.countDocuments({}),
    Material.countDocuments({ status: 'pending' }),
    Material.countDocuments({ status: 'approved' }),
    Material.countDocuments({ status: 'rejected' }),
  ]);
  res.json({
    success: true,
    data: { totalUsers, totalMaterials, pending, approved, rejected },
  });
});

/** GET /api/admin/materials?status=pending — moderation queue with filters/pagination. */
const listMaterials = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const filter = {};
  if (req.query.status && Material.STATUSES.includes(req.query.status)) {
    filter.status = req.query.status;
  }
  const semester = parseInt(req.query.semester, 10);
  if (Number.isInteger(semester) && semester >= 1 && semester <= 4) filter.semester = semester;

  const sort =
    req.query.sort === 'title' ? { title: 1 } : { createdAt: -1 };

  const [items, total] = await Promise.all([
    Material.find(filter)
      .populate('subject', 'name code semester')
      .populate('uploadedBy', 'name email')
      .populate('reviewedBy', 'name')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Material.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { items, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

/** PATCH /api/admin/materials/:id/review — approve or reject (admin only). */
const reviewMaterial = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid material id.');

  const { decision, rejectionReason } = req.body || {};
  if (!['approved', 'rejected'].includes(decision)) {
    throw ApiError.badRequest("Decision must be 'approved' or 'rejected'.");
  }

  const material = await Material.findById(req.params.id);
  if (!material) throw ApiError.notFound('Material not found.');
  if (material.status === decision) {
    throw ApiError.badRequest(`Material is already ${decision}.`);
  }

  if (decision === 'rejected' && !(rejectionReason || '').trim()) {
    throw ApiError.badRequest('A rejection reason is required.');
  }

  material.status = decision;
  material.reviewedBy = req.user._id;
  material.reviewedAt = new Date();
  material.rejectionReason = decision === 'rejected' ? String(rejectionReason).trim().slice(0, 1000) : '';

  await material.save();
  res.json({ success: true, message: `Material ${decision}.`, data: material });
});

/** DELETE /api/admin/materials/:id — remove inappropriate material permanently (admin only). */
const deleteMaterial = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid material id.');
  const material = await Material.findById(req.params.id);
  if (!material) throw ApiError.notFound('Material not found.');

  await storage.deleteFile(material.file);
  await material.deleteOne();
  res.json({ success: true, message: 'Material deleted.' });
});

/** GET /api/admin/users — user account list with pagination. */
const listUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const search = String(req.query.search || '').trim();
  const filter = search
    ? { $or: [{ name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }, { email: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }] }
    : {};

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { items, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

/** PATCH /api/admin/users/:id/status — enable or disable an account. Admins cannot disable admins. */
const setUserStatus = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid user id.');

  const { isActive } = req.body || {};
  if (typeof isActive !== 'boolean') {
    throw ApiError.badRequest("Body must include a boolean 'isActive'.");
  }

  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found.');
  if (user.role === 'admin') {
    throw ApiError.badRequest('Administrator accounts cannot be disabled from the dashboard.');
  }
  if (user._id.toString() === req.user._id.toString()) {
    throw ApiError.badRequest('You cannot disable your own account.');
  }

  user.isActive = isActive;
  await user.save();
  res.json({
    success: true,
    message: isActive ? 'Account enabled.' : 'Account disabled.',
    data: user,
  });
});

module.exports = { getStats, listMaterials, reviewMaterial, deleteMaterial, listUsers, setUserStatus };
