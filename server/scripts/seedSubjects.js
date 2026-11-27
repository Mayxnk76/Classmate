/**
 * Optional starter data: first-semester MCA subjects.
 * Enabled with SEED_SUBJECTS=true in .env when starting the server, or run explicitly:
 *   npm run seed:subjects
 * Safe to run repeatedly — reposits missing entries only.
 */
const path = require('path');
const config = require(path.join(__dirname, '..', 'src', 'config', 'config'));
const { connectDB, disconnectDB } = require(path.join(__dirname, '..', 'src', 'config', 'db'));
const mongoose = require('mongoose');
require(path.join(__dirname, '..', 'src', 'models', 'Subject'));

const STARTER_SUBJECTS = [
  { name: 'SM', semester: 1, units: [] },
  { name: 'DBMS-Lab', semester: 1, units: [] },
  { name: 'DBMS-Th', semester: 1, units: [] },
  { name: 'Ai lab', semester: 1, units: [] },
  { name: 'Python', semester: 1, units: [] },
  { name: 'PCTP', semester: 1, units: [] },
];
const LEGACY_STARTER_CODES = ['MCA201', 'MCA202', 'MCA203', 'MCA204', 'MCA301', 'MCA302'];

/** Reuse an existing Mongoose connection (e.g. the running API's) or open+close our own. */
async function runIsolated(fn) {
  const mongoose = require('mongoose');
  const owned = mongoose.connection.readyState === 0;
  if (owned) await connectDB();
  try {
    return await fn();
  } finally {
    if (owned) await disconnectDB();
  }
}

async function seed() {
  const Subject = mongoose.model('Subject');
  const Material = require(path.join(__dirname, '..', 'src', 'models', 'Material'));
  let created = 0;
  let removed = 0;

  const legacySubjects = await Subject.find({ code: { $in: LEGACY_STARTER_CODES } });
  for (const subject of legacySubjects) {
    const isInUse = await Material.exists({ subject: subject._id });
    if (!isInUse) {
      await Subject.deleteOne({ _id: subject._id });
      removed += 1;
    }
  }

  for (const s of STARTER_SUBJECTS) {
    const exists = await Subject.findOne({ name: s.name, semester: s.semester });
    if (!exists) {
      await Subject.create(s);
      created += 1;
    }
  }
  console.log(`[seedSubjects] Added ${created} subject(s); ${STARTER_SUBJECTS.length - created} already existed; removed ${removed} unused legacy subject(s).`);
}

async function seedSubjectsIfEmpty() {
  return runIsolated(async () => {
    const Subject = mongoose.model('Subject');
    const count = await Subject.countDocuments({});
    if (count === 0) await seed();
  });
}

module.exports = { seedSubjectsIfEmpty, seed };

if (require.main === module) {
  runIsolated(seed).catch((err) => {
    console.error('[seedSubjects] Failed:', err.message);
    process.exit(1);
  });
}
