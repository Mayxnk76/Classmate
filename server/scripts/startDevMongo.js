/**
 * Development helper: start a local MongoDB without installing one.
 * Uses the same mongodb-memory-server binary that tests use.
 *
 *   node scripts/startDevMongo.js
 *   (keep this terminal running, then start the API in another terminal)
 *
 * It prints the MONGODB_URI to copy into server/.env for that session.
 * NOT for production — data is wiped when the process stops.
 */
const { MongoMemoryServer } = require('mongodb-memory-server');

(async () => {
  const mongod = await MongoMemoryServer.create({
    instance: { port: 27017, ip: '127.0.0.1', dbName: 'classmate' },
  });
  console.log(`[devMongo] Running at ${mongod.getUri()}`);
  console.log('[devMongo] Keep this window open. Press Ctrl+C to stop.');
  const stop = () => mongod.stop();
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
})();
