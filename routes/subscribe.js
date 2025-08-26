const express = require('express');
const router = express.Router();
const Subscriber = require('../models/subscriber');

// POST /api/subscribe - Subscribe a new user (public)
router.post('/', async (req, res) => {
  const { email } = req.body;

  if (!email || !/\S+@\S+\.\S+/.test(email)) {
    return res.status(400).json({ error: 'Valid email is required' });
  }

  try {
    const existing = await Subscriber.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'Email already subscribed' });
    }

    const newSubscriber = new Subscriber({ email });
    await newSubscriber.save();

    const transporter = req.app.get('transporter');
    if (transporter) {
      await transporter.sendMail({
        from: process.env.EMAIL_USER || 'verification@wishgroup.ae',
        to: email,
        subject: 'Welcome to Wish Group',
        text: 'Thank you for subscribing to Wish Group! We look forward to keeping you updated.',
        html: '<p>Thank you for subscribing to <strong>Wish Group</strong>! We look forward to keeping you updated.</p>',
      });

      await transporter.sendMail({
        from: process.env.EMAIL_USER || 'verification@wishgroup.ae',
        to: process.env.EMAIL_RECIPIENT || 'verification@wishgroup.ae',
        subject: 'New Subscriber Alert',
        text: `A new user has subscribed: ${email}`,
        html: `<p>A new user has subscribed: <strong>${email}</strong></p>`,
      });
    } else {
      console.warn('[SUBSCRIBE] Emails not sent due to missing config');
    }

    res.json({ success: true, message: 'Subscribed successfully' });
  } catch (err) {
    console.error('[SUBSCRIBE ERROR]', err.message, err.stack);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/subscribe - List all subscribers (admin only)
router.get('/', async (req, res) => {
  try {
    const subscribers = await Subscriber.find({}, 'email subscribedAt').sort({ subscribedAt: -1 });
    res.json({ success: true, subscribers });
  } catch (err) {
    console.error('[SUBSCRIBER LIST ERROR]', err.message, err.stack);
    res.status(500).json({ error: 'Server error', details: err.message });
  }
});

module.exports = router;