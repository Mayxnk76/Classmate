/**
 * One-time, secure admin creation script.
 *
 * Usage (Administrator credentials come ONLY from environment variables):
 *   PowerShell:  cd server; npm run seed:admin
 *   Bash:        cd server && npm run seed:admin
 *
 * Requires .env to define ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD.
 * - Creates the administrator account unless the email already exists.
 * - Never logs the password. Role is set server-side; no API can elevate a
 *   student to admin.
 */
require('dotenv').config();
const path = require('path');
const config = require(path.join(__dirname, '..', 'src', 'config', 'config'));
const { connectDB, disconnectDB } = require(path.join(__dirname, '..', 'src', 'config', 'db'));
const User = require(path.join(__dirname, '..', 'src', 'models', 'User'));

async function run() {
  const { email, password, name } = config.admin;
  if (!email || !password) {
    console.error(
      '[createAdmin] ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env before creating the first admin.\n' +
        'Copy .env.example to .env, set the values, then re-run this script.'
    );
    process.exit(1);
  }
  if (String(password).length < 8) {
    console.error('[createAdmin] ADMIN_PASSWORD must be at least 8 characters.');
    process.exit(1);
  }

  await connectDB();
  try {
    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.role === 'admin') {
        console.log(`[createAdmin] An administrator with email ${email} already exists. Nothing to do.`);
      } else {
        console.error(
          `[createAdmin] A STUDENT account with email ${email} already exists.\n` +
            'Choose a different ADMIN_EMAIL to avoid collisions.'
        );
        process.exitCode = 1;
      }
      return;
    }

    const passwordHash = await User.hashPassword(password);
    await User.create({ name, email, passwordHash, role: 'admin' });
    console.log(`[createAdmin] Administrator created: ${email}`);
    console.log('[createAdmin] Change the password after your first login (Profile page).');
  } finally {
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('[createAdmin] Failed:', err.message);
  process.exit(1);
});
