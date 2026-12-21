const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const multer = require('multer');
const authRoutes = require('./routes/authRoutes');
const postRoutes = require('./routes/postRoutes');

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin(origin, callback) {
      // Allow Postman/curl (no Origin) and every configured frontend origin.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.get('/', (_req, res) => {
  res.json({ message: 'Mini Social Post API is running', health: '/api/health' });
});
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'mini-social-post-backend', time: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);

app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));

// Central error handler keeps API errors consistent for the frontend.
// eslint-disable-next-line no-unused-vars
app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Image must be 2 MB or smaller' });
  }
  if (error.name === 'ValidationError') {
    const message = Object.values(error.errors).map((item) => item.message).join(', ');
    return res.status(400).json({ message });
  }
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || 'value';
    return res.status(409).json({ message: `${field} is already registered` });
  }
  console.error(error);
  return res.status(error.status || 500).json({ message: error.message || 'Something went wrong' });
});

module.exports = app;
