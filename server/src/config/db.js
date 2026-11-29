const mongoose = require('mongoose');
const config = require('./config');

let connectionPromise = null;

function logConnectionError(err) {
  if (/auth|password|bad user/i.test(String(err.message))) {
    console.error(
      '[db] MongoDB rejected the credentials in MONGODB_URI.\n' +
        '     Check the username/password inside the URI (Atlas → Database Access).'
    );
  } else if (/ENOTFOUND|ECONNREFUSED|timeout|Selection/i.test(String(err.name + err.message))) {
    console.error(
      `[db] Could not reach MongoDB (${err.name}).\n` +
        '     - Using Atlas? In Atlas → Network Access, allow your current IP (0.0.0.0/0 for Vercel).\n' +
        '     - No database yet? Run "npm run mongo:dev" in another terminal, or fill MONGODB_URI in server/.env and verify with "npm run check:config".'
    );
  } else {
    console.error('[db] MongoDB connection failed:', err.message);
  }
}

/** Connects once and reuses the connection across requests (important for serverless functions). */
async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!connectionPromise) {
    mongoose.set('strictQuery', true);
    connectionPromise = mongoose
      .connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 })
      .then(() => {
        console.log(`[db] MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
        return mongoose.connection;
      })
      .catch((err) => {
        connectionPromise = null; // allow the next request to retry
        logConnectionError(err);
        throw err;
      });
  }
  return connectionPromise;
}

async function disconnectDB() {
  connectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectDB, disconnectDB };
