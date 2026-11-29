const config = require('./config/config');
const { disconnectDB } = require('./config/db');
const { createApp } = require('./app');
const { ensureReady } = require('./bootstrap');

async function main() {
  console.log(`[server] Starting ClassMate API in ${config.env} mode...`);

  // Warn early (not fatal) when Cloudinary is not configured — files will be stored on disk.
  const { useCloudinary } = require('./services/storage');
  if (!useCloudinary) {
    console.warn(
      '[server] Cloudinary is not configured — uploaded files will be stored on the server disk.\n' +
        '         Set CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET before deploying to production.'
    );
  }

  await ensureReady();

  if (config.env === 'production' && String(config.mongoUri).includes('127.0.0.1')) {
    console.warn('[server] WARNING: production is using a local MongoDB URI. Did you forget MONGODB_URI?');
  }

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`[server] API listening on http://localhost:${config.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] ${signal} received — shutting down.`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (config.isServerless) {
  // Vercel runs the exported Express app as a function; the DB connects lazily per instance.
  module.exports = createApp();
} else {
  main().catch((err) => {
    console.error('[server] Fatal startup error:', err);
    process.exit(1);
  });
}
