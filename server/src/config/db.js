const mongoose = require('mongoose');
const config = require('./config');

async function connectDB() {
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });
  } catch (err) {
    if (/auth|password|bad user/i.test(String(err.message))) {
      console.error(
        '[db] MongoDB rejected the credentials in MONGODB_URI.\n' +
          '     Check the username/password inside the URI (Atlas → Database Access).'
      );
    } else if (/ENOTFOUND|ECONNREFUSED|timeout|Selection/i.test(String(err.name + err.message))) {
      console.error(
        `[db] Could not reach MongoDB (${err.name}).\n` +
          '     - Using Atlas? In Atlas → Network Access, allow your current IP.\n' +
          '     - No database yet? Run "npm run mongo:dev" in another terminal, or fill MONGODB_URI in server/.env and verify with "npm run check:config".'
      );
    } else {
      console.error('[db] MongoDB connection failed:', err.message);
    }
    throw err;
  }
  console.log(`[db] MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectDB, disconnectDB };
