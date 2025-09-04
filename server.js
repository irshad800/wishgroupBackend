const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cloudinary = require('cloudinary').v2;
const nodemailer = require('nodemailer');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');

// 1) Hardcoded configuration (replacing .env)
const CONFIG = {
  PORT: 4000,
  MONGO_URI: 'mongodb+srv://WIshgroup:Wish%402000@wishgroup.nzahuj8.mongodb.net/jobdb?retryWrites=true&w=majority',
  CLOUDINARY_CLOUD_NAME: 'dkvwqsjwh',
  CLOUDINARY_API_KEY: '949336422124144',
  CLOUDINARY_API_SECRET: 'FO0jHSUIVhFb4YLvrIWGXfUxCnY',
  EMAIL_HOST: 'mail.wishgroup.ae',
  EMAIL_PORT: 465,
  EMAIL_USER: 'verification@wishgroup.ae',
  EMAIL_PASS: 'kSTokxVeII8i',
  EMAIL_RECIPIENT: 'verification@wishgroup.ae',
  ALLOWED_ORIGINS: 'https://wishgroup.ae,https://www.wishgroup.ae,http://127.0.0.1:5502,http://localhost:3000,http://127.0.0.1:5500,http://wishgroup.ae', // Added http://wishgroup.ae
  JWT_SECRET: 'your_jwt_secret_key_here',
};

// 2) Basic sanity logs (remove in production if noisy)
['PORT', 'MONGO_URI', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'EMAIL_HOST', 'EMAIL_USER', 'EMAIL_RECIPIENT', 'JWT_SECRET']
  .forEach(k => console.log(`[CONFIG] ${k}:`, CONFIG[k] ? 'OK' : 'MISSING'));

// 3) App + Middleware
const app = express();

// CORS (allow multiple origins from ALLOWED_ORIGINS)
const ALLOWED_ORIGINS = CONFIG.ALLOWED_ORIGINS
  .split(',')
  .map(s => s.trim());

app.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    return cb(new Error(`CORS: Origin ${origin} not allowed`));
  },
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));

// 4) Cloudinary (if used for file uploads elsewhere)
if (CONFIG.CLOUDINARY_CLOUD_NAME && CONFIG.CLOUDINARY_API_KEY && CONFIG.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: CONFIG.CLOUDINARY_CLOUD_NAME,
    api_key: CONFIG.CLOUDINARY_API_KEY,
    api_secret: CONFIG.CLOUDINARY_API_SECRET,
  });
  console.log('[CLOUDINARY] configured');
} else {
  console.warn('[CLOUDINARY] missing config – skipping');
}

// 4.1) Email Transporter
let transporter;
if (CONFIG.EMAIL_HOST && CONFIG.EMAIL_PORT && CONFIG.EMAIL_USER && CONFIG.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    host: CONFIG.EMAIL_HOST,
    port: CONFIG.EMAIL_PORT,
    secure: true,
    auth: {
      user: CONFIG.EMAIL_USER,
      pass: CONFIG.EMAIL_PASS,
    },
  });
  app.set('transporter', transporter);
  console.log('[EMAIL] configured');
} else {
  console.warn('[EMAIL] missing config – emails will not be sent');
}

// 5) MongoDB
const mongoUri = CONFIG.MONGO_URI;
if (!mongoUri) {
  console.error('[MONGO] MONGO_URI is missing.');
  process.exit(1);
} else {
  mongoose.connect(mongoUri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    serverSelectionTimeoutMS: 5000,
  })
    .then(() => console.log('[MONGO] Connected to MongoDB successfully'))
    .catch(err => {
      console.error('[MONGO] Connection error:', err.message, err.stack);
      process.exit(1);
    });

  mongoose.connection.on('connected', () => console.log('[MONGO] MongoDB connection established'));
  mongoose.connection.on('disconnected', () => console.warn('[MONGO] MongoDB connection disconnected'));
  mongoose.connection.on('error', (err) => console.error('[MONGO] MongoDB connection error:', err.message, err.stack));
}

// 6) JWT Authentication Middleware
const authenticate = (req, res, next) => {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Authentication required' });

  try {
    const decoded = jwt.verify(token, CONFIG.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// 7) Routes
const jobRoutes = require('./routes/jobs');
const applicationRoutes = require('./routes/applications');
const enquiryRoutes = require('./routes/enquiries');
const subscribeRoutes = require('./routes/subscribe');
const authRoutes = require('./routes/auth');

app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/subscribe', subscribeRoutes);
app.use('/api/auth', authRoutes);

// Protect admin routes
app.use('/api/subscribe', authenticate, subscribeRoutes);
app.use('/api/enquiries', authenticate, enquiryRoutes);
app.use('/api/jobs', authenticate, jobRoutes);
app.use('/api/applications/job', authenticate, applicationRoutes);

// 8) Health & root
app.get('/health', async (_req, res) => {
  try {
    await mongoose.connection.db.admin().ping();
    res.json({ ok: true, ts: new Date().toISOString(), mongo: 'connected' });
  } catch (err) {
    res.status(500).json({ ok: false, error: 'MongoDB not connected', details: err.message });
  }
});
app.get('/', (_req, res) => res.send('Wish Group backend is running.'));

// 9) Error handler (last)
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err.message || err, err.stack);
  res.status(500).json({ error: 'Server error', details: err.message });
});

// 10) Start server
const PORT = Number(CONFIG.PORT) || 5000;
app.listen(PORT, () => console.log(`[BOOT] Server running on port ${PORT}`));