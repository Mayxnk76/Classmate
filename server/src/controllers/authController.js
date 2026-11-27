const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { setAuthCookie, clearAuthCookie } = require('../middleware/auth');
const { signSessionToken } = require('../utils/tokens');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

async function registerUser({ name, email, password, confirmPassword }) {
  if (!name || String(name).trim().length < 2) {
    throw ApiError.badRequest('Name must be at least 2 characters.');
  }
  if (!email || !EMAIL_RE.test(String(email).trim())) {
    throw ApiError.badRequest('Please enter a valid email address.');
  }
  if (!password || String(password).length < 8) {
    throw ApiError.badRequest('Password must be at least 8 characters.');
  }
  if (String(password).length > 128) {
    throw ApiError.badRequest('Password must be at most 128 characters.');
  }
  if (password !== confirmPassword) {
    throw ApiError.badRequest('Passwords do not match.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists. Please log in instead.');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({ name: String(name).trim(), email: normalizedEmail, passwordHash });
  return user;
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, confirmPassword } = req.body || {};
  const user = await registerUser({ name, email, password, confirmPassword });

  setAuthCookie(res, signSessionToken(user));
  res.status(201).json({ success: true, message: 'Account created successfully.', data: publicUser(user) });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !EMAIL_RE.test(String(email).trim()) || !password) {
    throw ApiError.badRequest('Please provide your email and password.');
  }

  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+passwordHash');
  // Uniform error for unknown email / wrong password (no account enumeration).
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password.');
  }
  if (!user.isActive) {
    throw ApiError.forbidden('This account has been disabled by an administrator.');
  }

  setAuthCookie(res, signSessionToken(user));
  if (user.lastLoginAt !== undefined) user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  res.json({ success: true, message: 'Logged in successfully.', data: publicUser(user) });
});

const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Logged out.' });
});

const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: publicUser(req.user) });
});

module.exports = { register, login, logout, me, registerUser, publicUser };
