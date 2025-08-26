const mongoose = require('mongoose');

const enquirySchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'] },
  subject: { type: String, required: true }, // Added required subject field
  phoneNumber: { type: String }, // Added optional phoneNumber field
  message: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Enquiry', enquirySchema);