/**
 * Test bootstrap: in-memory MongoDB, a fresh database per test, test-safe config.
 * Uses the local-disk storage fallback automatically (no Cloudinary creds in tests).
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-jest-runs';
require('../src/config/config');

const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongoServer.getUri('classmate-test');
  mongoose.set('strictQuery', true);
  await mongoose.connect(process.env.MONGODB_URI);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

// Tests build intentional cross-test state (approval workflow); the in-memory DB
// is recreated per test *run*, so no per-test wipe is used.
