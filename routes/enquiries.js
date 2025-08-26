const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const Enquiry = require('../models/Enquiry');

const router = express.Router();

// CORS (handled by server.js, but kept for compatibility)
const ALLOWED_ORIGINS = [
  'http://127.0.0.1:5502',
  'http://localhost:3000',
  'https://wishgroup.ae',
  'https://www.wishgroup.ae'
];

router.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true);
    const norm = origin.replace(/\/+$/, '');
    if (ALLOWED_ORIGINS.includes(norm)) return cb(null, true);
    return cb(new Error(`CORS: Origin ${origin} not allowed`));
  },
  credentials: true,
}));

// Email Config (hardcoded)
const EMAIL_HOST = 'mail.wishgroup.ae';
const EMAIL_PORT = 465;
const EMAIL_USER = 'enquiry@wishgroup.ae';
const EMAIL_PASS = 'izUmP!0}#,O*Z^BZ';
const EMAIL_RECIPIENT = 'verification@wishgroup.ae';

let transporter = nodemailer.createTransport({
  host: EMAIL_HOST,
  port: EMAIL_PORT,
  secure: EMAIL_PORT === 465,
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS,
  },
});

transporter.verify((err, success) => {
  if (err) console.error('[EMAIL] verify error:', err);
  else if (success) console.log('[EMAIL] transporter is ready');
  else console.log('[EMAIL] transporter verification returned falsey success');
});

// Submit enquiry (public)
router.post('/', async (req, res) => {
  const { name, email, subject, phoneNumber, message } = req.body || {};
  try {
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'All required fields must be provided' });
    }

    const enquiry = new Enquiry({ name, email, subject, phoneNumber, message });
    await enquiry.save();

    await transporter.sendMail({
      from: EMAIL_USER,
      to: EMAIL_RECIPIENT,
      subject: `New Enquiry: ${subject}`,
      html: `
        <h2>New Enquiry Received</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Subject:</strong> ${subject}</p>
        <p><strong>Phone Number:</strong> ${phoneNumber || 'Not provided'}</p>
        <p><strong>Message:</strong> ${message}</p>
        <p><strong>Submitted At:</strong> ${new Date().toISOString()}</p>
      `,
      text: `
New Enquiry Received
Name: ${name}
Email: ${email}
Subject: ${subject}
Phone Number: ${phoneNumber || 'Not provided'}
Message: ${message}
Submitted At: ${new Date().toISOString()}
      `.trim(),
    });

    res.status(201).json({ message: 'Enquiry submitted and email sent' });
  } catch (err) {
    console.error('[ENQUIRY] POST error:', err);
    res.status(500).json({ error: 'Failed to process enquiry. Please try again later.' });
  }
});

// Get all enquiries (admin only)
router.get('/', async (_req, res) => {
  try {
    const enquiries = await Enquiry.find().sort({ createdAt: -1 });
    res.json(enquiries);
  } catch (err) {
    console.error('[ENQUIRY] GET error:', err);
    res.status(500).json({ error: 'Failed to retrieve enquiries.' });
  }
});

// Reply to enquiry (admin only)
router.post('/reply', async (req, res) => {
  const { to, subject, message } = req.body;
  try {
    if (!to || !subject || !message) {
      return res.status(400).json({ error: 'To, subject, and message are required' });
    }

    await transporter.sendMail({
      from: EMAIL_USER,
      to,
      subject,
      html: `<p>${message}</p>`,
      text: message,
    });

    res.json({ message: 'Reply sent successfully' });
  } catch (err) {
    console.error('[ENQUIRY REPLY] error:', err);
    res.status(500).json({ error: 'Failed to send reply.' });
  }
});

module.exports = router;