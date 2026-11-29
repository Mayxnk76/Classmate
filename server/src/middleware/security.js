const rateLimit = require('express-rate-limit');
const config = require('../config/config');
const ApiError = require('../utils/ApiError');

/**
 * Brute-force protection for login/register.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest,
  message: { success: false, message: 'Too many attempts. Please try again in 15 minutes.' },
});

/**
 * Generic API limiter to blunt abuse of authenticated endpoints.
 */
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest,
  message: { success: false, message: 'Too many requests, slow down.' },
});

/**
 * CSRF defense for a cross-site cookie session (Vercel frontend + Render backend):
 * the JWT lives in an HttpOnly cookie, so a plain HTML form cannot read it — but a
 * browser may still *send* it on cross-site requests. We reject any state-changing
 * request whose Origin header does not match one of our own origins.
 * Production: CLIENT_URL (frontend) and the API's own domain.
 * Development: CLIENT_URL + localhost + null (safe dev Chrome).
 */
const allowedOrigins = new Set(
  [config.clientUrl, config.isProd ? '' : `http://localhost:5173`, config.isProd ? '' : `http://127.0.0.1:5173`]
    .filter(Boolean)
    .map((o) => o.replace(/\/$/, ''))
);

function csrfGuard(req, res, next) {
  const unsafe = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  if (!unsafe) return next();

  const origin = req.headers.origin;
  if (!origin || origin === 'null') {
    // Same-origin requests without an Origin header (curl, server-to-server) are fine;
    // browsers always send Origin on unsafe requests.
    if (origin === 'null') {
      return next(ApiError.forbidden('Cross-origin request rejected.'));
    }
    return next();
  }
  const normalized = origin.replace(/\/$/, '');
  if (allowedOrigins.has(normalized)) return next();

  // Same-origin requests (e.g. Vercel Services: client and API share one domain, including
  // per-deployment preview URLs) are allowed when the Origin host matches the request host.
  if (isSameOrigin(req, normalized)) return next();

  return next(ApiError.forbidden('Cross-origin request rejected.'));
}

function isSameOrigin(req, origin) {
  let originHost;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  const requestHost = forwardedHost || req.headers.host;
  return Boolean(requestHost) && originHost === requestHost;
}

module.exports = { authLimiter, apiLimiter, csrfGuard };
