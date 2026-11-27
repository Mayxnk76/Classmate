const config = require('../config/config');
const { verifySessionToken } = require('../utils/tokens');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

const COOKIE_NAME = 'classmate_token';

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: config.isProd,           // HTTPS only in production
    sameSite: config.isProd ? 'none' : 'lax', // cross-site (Vercel <-> Render) needs 'none'
    maxAge: (config.jwtExpiresInDays || 7) * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: config.isProd,
    sameSite: config.isProd ? 'none' : 'lax',
    path: '/',
  });
}

/** Reads the JWT session cookie, loads the user, attaches it to req. */
const protect = async (req, res, next) => {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      throw ApiError.unauthorized('You are not logged in. Please log in to continue.');
    }
    let payload;
    try {
      payload = verifySessionToken(token);
    } catch (err) {
      throw ApiError.unauthorized('Your session has expired or is invalid. Please log in again.');
    }
    const user = await User.findById(payload.sub).select('-passwordHash');
    if (!user) {
      throw ApiError.unauthorized('Your account no longer exists. Please log in again.');
    }
    if (!user.isActive) {
      throw ApiError.forbidden('Your account has been disabled by an administrator.');
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

/** Role-based authorization middleware. Usage: protect, requireRole('admin'). */
const requireRole = (role) => (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (req.user.role !== role) {
    return next(ApiError.forbidden('You do not have permission to perform this action.'));
  }
  next();
};

const adminOnly = [protect, requireRole('admin')];

module.exports = { protect, requireRole, adminOnly, setAuthCookie, clearAuthCookie, COOKIE_NAME };
