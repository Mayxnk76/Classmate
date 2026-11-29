/**
 * Connectivity validator — run after filling in real credentials in .env:
 *
 *   npm run check:config
 *
 * Checks:
 *   1. server/.env exists and required variables are filled
 *   2. MongoDB URI is shaped realistically (Atlas sb+srv or localhost) and reachable
 *   3. Cloudinary credentials authenticate (or all empty -> disk mode notice)
 * Exits non-zero on hard failures so it can be used in CI or a Render pre-deploy step.
 */
require('dotenv').config();
const dns = require('dns');

const results = [];
const ok = (msg) => results.push({ level: 'pass', msg });
const warn = (msg) => results.push({ level: 'warn', msg });
const fail = (msg, hint = '') => results.push({ level: 'fail', msg: hint ? `${msg}\n      → ${hint}` : msg });

let hardFailure = false;

// --- 1. .env presence -------------------------------------------------------
const fs = require('fs');
const path = require('path');
if (!fs.existsSync(path.join(__dirname, '..', '.env'))) {
  fail(
    'server/.env not found',
    'Copy .env.example: PowerShell  copy .env.example .env   (bash: cp .env.example .env)'
  );
  hardFailure = true;
}

const MONGODB_URI =
  process.env.MONGODB_URI ||
  process.env.MONGODB_CONNECTION_STRING_2 ||
  process.env.MONGODB_CONNECTION_STRING ||
  '';
const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

// --- 2. MongoDB --------------------------------------------------------------
function looksLikeMongoDb(uri) {
  return uri.startsWith('mongodb://') || uri.startsWith('mongodb+srv://');
}

function hasPlaceholder(uri) {
  return /<|>|password|username|YOUR_|example/i.test(uri.replace(/mongodb\.net/i, ''));
}

async function checkMongo() {
  if (!MONGODB_URI) {
    fail('MONGODB_URI is empty in server/.env', 'Paste your Atlas connection string (Connect → Drivers → copy).');
    hardFailure = true;
    return;
  }
  if (!looksLikeMongoDb(MONGODB_URI)) {
    fail('MONGODB_URI does not look like a connection string', "It should start with 'mongodb+srv://' (Atlas) or 'mongodb://' (local).");
    hardFailure = true;
    return;
  }
  if (hasPlaceholder(MONGODB_URI)) {
    fail(
      'MONGODB_URI still contains placeholder text',
      'Replace <password> and the sample user with your real Atlas database username/password.'
    );
    hardFailure = true;
    return;
  }

  try {
    const mongoose = require('mongoose');
    const isAtlas = MONGODB_URI.startsWith('mongodb+srv://');
    if (isAtlas) {
      // Atlas resolves via SRV records; surface DNS problems separately from auth problems.
      const host = MONGODB_URI.split('@')[1]?.split('/')[0];
      await new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('DNS timeout')), 7000);
        dns.resolveSrv(`_mongodb._tcp.${host}`, (err) => {
          clearTimeout(t);
          err ? reject(err) : resolve();
        });
      });
      ok(`Atlas SRV DNS resolves for ${host}`);
    }
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    const { host, name } = mongoose.connection;
    await mongoose.connection.db.admin().command({ ping: 1 });
    ok(`MongoDB reachable and authenticated (${host}, database "${name}")${isAtlas ? ' — Atlas' : ''}`);
    await mongoose.connection.close();
  } catch (err) {
    const msg = String(err.message || err);
    if (/bad auth|authentication failed/i.test(msg)) {
      fail('MongoDB authentication failed', 'Check the username/password part of MONGODB_URI in Atlas → Database Access.');
    } else if (/ENOTFOUND|ETIMEOUT|timeout|SRV/i.test(msg)) {
      fail(`Could not reach MongoDB: ${msg}`, 'In Atlas → Network Access, allow your current IP (or 0.0.0.0/0 for a Render/Vercel deployment).');
    } else {
      fail(`MongoDB connection failed: ${msg}`);
    }
    hardFailure = true;
  }
}

// --- 3. Cloudinary ------------------------------------------------------------
const allCloudinary = [cloudName, apiKey, apiSecret];
const someCloudinary = allCloudinary.filter(Boolean).length;

async function checkCloudinary() {
  if (someCloudinary === 0) {
    warn(
      'Cloudinary not configured — uploads will be stored on the server disk.',
      'Fine for local development. For Render/Vercel deployments set all three CLOUDINARY_* variables (render disks are ephemeral).'
    );
    return;
  }
  if (someCloudinary < 3) {
    fail('CLOUDINARY_* is half-configured', 'All three of CLOUDINARY_CLOUD_NAME / _API_KEY / _API_SECRET must be set together.');
    hardFailure = true;
    return;
  }
  try {
    const { v2: cloudinary } = require('cloudinary');
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    // ping() only validates signature/credentials against the account.
    const res = await cloudinary.api.ping();
    ok(`Cloudinary credentials valid for cloud "${res.name}"`);
  } catch (err) {
    fail('Cloudinary rejected the credentials', 'Re-copy the API key/secret from Cloudinary → Dashboard. The secret is normally masked.');
    hardFailure = true;
  }
}

// --- run ----------------------------------------------------------------------
(async () => {
  console.log('\nClassMate — configuration check\n' + '-'.repeat((process.stdout.columns || 60)));
  await checkMongo();
  await checkCloudinary();

  for (const r of results) {
    const icon = r.level === 'pass' ? '√' : r.level === 'warn' ? '!' : '×';
    console.log(`  ${icon}  ${r.msg}`);
    if (r.msg.includes('→')) console.log('');
  }
  console.log('-'.repeat((process.stdout.columns || 60)));
  console.log(
    hardFailure
      ? 'RESULT: ✗ fix the failures above, then run "npm run check:config" again.\n'
      : 'RESULT: ✓ configuration OK — start the API with "npm start".\n'
  );
  process.exit(hardFailure ? 1 : 0);
})();
