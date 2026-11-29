const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const config = require('./config/config');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { apiLimiter, csrfGuard } = require('./middleware/security');
const { ensureReady } = require('./bootstrap');

function createApp() {
  const app = express();
  app.set('trust proxy', 1); // correct client IPs behind Render/Vercel-like proxies

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'same-site' },
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // CORS: only the configured frontend origin (plus no-credential callers in dev).
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true); // curl / same-origin / server-to-server
        const normalized = origin.replace(/\/$/, '');
        if (config.isTest || normalized === config.clientUrl.replace(/\/$/, '')) return cb(null, true);
        return cb(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  app.use('/api', csrfGuard, apiLimiter);

  app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'ClassMate API is running', timestamp: new Date().toISOString() });
  });

  if (!config.isTest) {
    app.use('/api', async (req, res, next) => {
      if (config.problems.length > 0) {
        return res.status(503).json({
          success: false,
          message: `Server is not configured. Missing environment variables: ${config.problems
            .map((p) => p.split(' ')[0])
            .join(', ')}.`,
        });
      }
      try {
        await ensureReady();
        next();
      } catch (err) {
        res.status(503).json({
          success: false,
          message: 'Cannot connect to the database right now. Please try again shortly.',
        });
      }
    });
  }

  app.use('/api/auth', require('./routes/authRoutes'));
  app.use('/api/users', require('./routes/userRoutes'));
  app.use('/api/subjects', require('./routes/subjectRoutes'));
  app.use('/api/materials', require('./routes/materialRoutes'));
  app.use('/api/admin', require('./routes/adminRoutes'));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
