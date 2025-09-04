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
      const currentYear = new Date().getFullYear();

      // Welcome email to subscriber
      await transporter.sendMail({
        from: process.env.EMAIL_USER || 'info@wishgroup.ae',
        to: email,
        subject: 'Welcome to Wish Group!',
        text:
`Thank you for subscribing to Wish Group!

About Wish Group
Founded in 2000 in the UAE, Wish Group is a purpose-driven global conglomerate headquartered in Dubai’s Business Bay. Operating across 7+ countries, we span real estate, hospitality, seafood, trading, and capital ventures. Guided by the vision of "One Capital World," we connect capital with compassion through sustainable, inclusive, and innovative development. Our mission is to empower people and shape futures by uniting investment with impact.

Stay Connected
Email: info@wishgroup.ae
Phone: +971 4259 7167
Website: www.wishgroup.ae

© ${currentYear} Wish Group. All rights reserved.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <img src="https://res.cloudinary.com/dkvwqsjwh/image/upload/v1756214320/logo2-removebg-preview_pmbnrk.png" alt="Wish Group Logo" style="max-width: 150px; display: block; margin: 0 auto;">
            <h2 style="color: #333; text-align: center;">Welcome to Wish Group!</h2>
            <p style="color: #555; line-height: 1.6;">
              Thank you for subscribing to <strong>Wish Group</strong>! We’re thrilled to have you with us. Expect updates, exclusive insights, and opportunities from across our businesses.
            </p>

            <h3 style="color: #333; margin-top: 24px;">About Wish Group</h3>
            <p style="color: #555; line-height: 1.6;">
              <strong>Wish Group</strong>, founded in <strong>2000</strong> in the UAE, is a purpose-driven global conglomerate headquartered in Dubai’s <strong>Business Bay</strong>. Operating across <strong>7+ countries</strong>, we span sectors including <em>real estate, hospitality, seafood, trading,</em> and <em>capital ventures</em>.
              Guided by the vision of <strong>“One Capital World”</strong>, we connect capital with compassion through sustainable, inclusive, and innovative development. Our mission is to empower people and shape futures by uniting investment with impact.
            </p>

            <h3 style="color: #333; margin-top: 20px;">At a Glance</h3>
            <ul style="color: #555; line-height: 1.6; padding-left: 18px;">
              <li><strong>7+ Countries</strong> of operation</li>
              <li><strong>Headquarters:</strong> Business Bay, Dubai</li>
              <li><strong>Founded:</strong> 2000</li>
              <li><strong>Sectors:</strong> Real Estate, Hospitality, Seafood, Trading, Capital Ventures</li>
            </ul>

            <h3 style="color: #333; margin-top: 20px;">Stay Connected</h3>
            <p style="color: #555; line-height: 1.6;">
              Email: <a href="mailto:info@wishgroup.ae">info@wishgroup.ae</a><br>
              Phone: +971 4259 7167<br>
              Website: <a href="https://www.wishgroup.ae">www.wishgroup.ae</a>
            </p>

            <p style="color: #999; text-align: center; font-size: 12px; margin-top: 20px;">
              &copy; ${currentYear} Wish Group. All rights reserved.
            </p>
          </div>
        `,
      });

      // Notification email to admin
      await transporter.sendMail({
        from: process.env.EMAIL_USER || 'info@wishgroup.ae',
        to: process.env.EMAIL_RECIPIENT || 'info@wishgroup.ae',
        subject: 'New Subscriber Alert — Wish Group',
        text: `A new user has subscribed: ${email}`,
        html: `<p style="font-family: Arial, sans-serif; color: #333;">A new user has subscribed: <strong>${email}</strong></p>`,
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
