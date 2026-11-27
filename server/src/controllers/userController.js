const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { publicUser } = require('./authController');

const getProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, data: publicUser(req.user) });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, currentPassword, newPassword, confirmNewPassword } = req.body || {};

  const user = await User.findById(req.user._id).select('+passwordHash');

  if (name !== undefined) {
    if (String(name).trim().length < 2 || String(name).trim().length > 80) {
      throw ApiError.badRequest('Name must be between 2 and 80 characters.');
    }
    user.name = String(name).trim();
  }

  if (newPassword) {
    if (!currentPassword || !(await user.comparePassword(currentPassword))) {
      throw ApiError.badRequest('Your current password is incorrect.');
    }
    if (String(newPassword).length < 8) {
      throw ApiError.badRequest('New password must be at least 8 characters.');
    }
    if (newPassword !== confirmNewPassword) {
      throw ApiError.badRequest('New passwords do not match.');
    }
    user.passwordHash = await User.hashPassword(newPassword);
  }

  await user.save();
  res.json({ success: true, message: 'Profile updated.', data: publicUser(user) });
});

module.exports = { getProfile, updateProfile };
