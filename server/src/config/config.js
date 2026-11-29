/**
 * Central configuration loader.
 * Validates required environment variables at startup and fails fast with
 * helpful errors instead of letting the server run half-configured.
 */
require('dotenv').config();

const required = (name) => {
  const value = process.env[name];
  if (!value || !value.trim()) {
    console.error(
      `[config] Missing required environment variable: ${name}.\n` +
        `Copy server/.env.example to server/.env and fill it in. See README for details.`
    );
    process.exit(1);
  }
  return value;
};

const optional = (name, fallback = '') => (process.env[name] ?? fallback);

const config = {
  env: process.env.NODE_ENV || 'development',
  isProd: (process.env.NODE_ENV || 'development') === 'production',
  isTest: (process.env.NODE_ENV || 'development') === 'test',
  port: parseInt(process.env.PORT || '5000', 10),
  mongoUri:
    process.env.MONGODB_URI ||
    process.env.MONGODB_CONNECTION_STRING_2 ||
    process.env.MONGODB_CONNECTION_STRING ||
    '',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresInDays: parseInt(process.env.JWT_EXPIRES_IN_DAYS || '7', 10),
  maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB || '10', 10),
  cloudinary: {
    cloudName: optional('CLOUDINARY_CLOUD_NAME'),
    apiKey: optional('CLOUDINARY_API_KEY'),
    apiSecret: optional('CLOUDINARY_API_SECRET'),
    folder: optional('CLOUDINARY_FOLDER', 'classmate-materials'),
  },
  admin: {
    name: optional('ADMIN_NAME', 'Class Admin'),
    email: (optional('ADMIN_EMAIL') || '').toLowerCase(),
    password: optional('ADMIN_PASSWORD'),
  },
};

const problems = [];
if (!config.mongoUri) {
  problems.push(
    'MONGODB_URI — paste your MongoDB Atlas connection string into server/.env, or run "npm run mongo:dev" first for a temporary local database'
  );
}
if (!config.jwtSecret && !config.isTest) problems.push('JWT_SECRET');

// Cloudinary is optional (falls back to local disk), but must be fully configured when partially set.
const c = config.cloudinary;
const cSet = [c.cloudName, c.apiKey, c.apiSecret].filter(Boolean).length;
if (cSet > 0 && cSet < 3) {
  problems.push('CLOUDINARY_* (all three of CLOUDINARY_NAME/API_KEY/API_SECRET must be set together, or none)');
}

config.isServerless = Boolean(process.env.VERCEL);
config.problems = problems;

if (problems.length > 0) {
  console.error('[config] Environment problems detected:\n  - ' + problems.join('\n  - '));
  // On Vercel, exiting kills the function and every request fails with FUNCTION_INVOCATION_FAILED.
  // Keep the process alive so the API can answer with a clear 503 explaining what is missing.
  if (!config.isTest && !config.isServerless) process.exit(1);
}

module.exports = config;
