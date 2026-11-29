const config = require('./config/config');
const { connectDB } = require('./config/db');
const User = require('./models/User');

/**
 * Creates the administrator from ADMIN_EMAIL / ADMIN_PASSWORD when it does not exist yet.
 * Hosts like Vercel have no shell for `npm run seed:admin`, so this runs on first request.
 * Existing accounts are never modified or elevated.
 */
async function ensureAdmin() {
  const { email, password, name } = config.admin;
  if (!email || !password) return;
  if (String(password).length < 8) {
    console.warn('[bootstrap] ADMIN_PASSWORD must be at least 8 characters — admin not created.');
    return;
  }

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') {
      console.warn(`[bootstrap] ${email} already belongs to a student account — admin not created.`);
    }
    return;
  }

  const passwordHash = await User.hashPassword(password);
  try {
    await User.create({ name, email, passwordHash, role: 'admin' });
    console.log(`[bootstrap] Administrator created: ${email}`);
  } catch (err) {
    if (err.code !== 11000) throw err; // a concurrent instance created it first
  }
}

let readyPromise = null;

/** Connects to MongoDB and runs one-time setup. Safe to call on every request. */
function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await connectDB();
      await ensureAdmin();
      if (process.env.SEED_SUBJECTS === 'true') {
        const { seedSubjectsIfEmpty } = require('../scripts/seedSubjects');
        await seedSubjectsIfEmpty();
      }
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

module.exports = { ensureReady, ensureAdmin };
