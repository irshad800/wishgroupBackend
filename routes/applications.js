const express = require('express');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const Application = require('../models/Application');

const router = express.Router();

// Cloudinary storage for resumes
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'resumes',
    allowed_formats: ['pdf', 'doc', 'docx'],
    resource_type: 'raw',
    access_mode: 'public',
  },
});

const upload = multer({ storage });

// Apply for job (public)
router.post('/:jobId', upload.single('resume'), async (req, res) => {
  const { applicantName, applicantEmail, coverLetter } = req.body;
  try {
    if (!req.file) return res.status(400).json({ message: 'Resume required' });
    if (!applicantName || !applicantEmail) {
      return res.status(400).json({ message: 'Name and email required' });
    }
    console.log('Cloudinary Upload Response:', req.file);
    const application = new Application({
      jobId: req.params.jobId,
      applicantName,
      applicantEmail,
      resumeUrl: req.file.path,
      coverLetter,
    });
    await application.save();

    const transporter = req.app.get('transporter');
    if (transporter) {
      await transporter.sendMail({
        from: process.env.EMAIL_USER || 'verification@wishgroup.ae',
        to: applicantEmail,
        subject: 'Job Application Received',
        text: `Thank you, ${applicantName}, for applying to the job. We have received your application and will review it shortly.`,
        html: `<p>Thank you, <strong>${applicantName}</strong>, for applying to the job. We have received your application and will review it shortly.</p>`,
      });

      await transporter.sendMail({
        from: process.env.EMAIL_USER || 'verification@wishgroup.ae',
        to: process.env.EMAIL_RECIPIENT || 'verification@wishgroup.ae',
        subject: 'New Job Application Alert',
        text: `A new application has been submitted by ${applicantName} (${applicantEmail}) for job ID: ${req.params.jobId}.`,
        html: `<p>A new application has been submitted by <strong>${applicantName}</strong> (${applicantEmail}) for job ID: ${req.params.jobId}.</p>`,
      });
    } else {
      console.warn('[APPLICATION] Emails not sent due to missing config');
    }

    res.status(201).json(application);
  } catch (err) {
    console.error('Application Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Get applications for a job (admin only)
router.get('/job/:jobId', async (req, res) => {
  try {
    const applications = await Application.find({ jobId: req.params.jobId });
    res.json(applications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;