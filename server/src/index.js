const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const config = require('./config');
const db = require('./db');
const { seedDatabase } = require('./seed');

const authRoutes = require('./routes/auth');
const contentRoutes = require('./routes/content');
const learningRoutes = require('./routes/learning');
const contactRoutes = require('./routes/contact');
const adminRoutes = require('./routes/admin');

const app = express();

// Security & Middleware
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', apiLimiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: { error: 'Too many authentication attempts. Please try again shortly.' },
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'PHOTORA API',
    database: db.getClientName(),
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

// 404 for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Serve built Android APK directly from project root (outside client/dist)
const rootApk = path.resolve(__dirname, '../../PHOTORA.apk');
app.get('/PHOTORA.apk', (req, res) => {
  if (!fs.existsSync(rootApk)) {
    return res.status(404).json({ error: 'PHOTORA.apk is not currently available.' });
  }
  res.download(rootApk, 'PHOTORA.apk');
});

// Serve built React SPA if present
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Global error handler
app.use((err, req, res, _next) => {
  console.error('[API Error]', err);
  res.status(err.status || 500).json({
    error: config.nodeEnv === 'production' ? 'An unexpected server error occurred.' : err.message || 'Server error',
  });
});

async function start() {
  await db.initDb();
  await seedDatabase();
  app.listen(config.port, () => {
    console.log(`[PHOTORA] Server running at http://localhost:${config.port} (DB: ${db.getClientName()})`);
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start PHOTORA server:', err);
    process.exit(1);
  });
}

module.exports = app;
