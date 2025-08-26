const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

const envPath = 'C:/Users/ahmed/Downloads/backenwishgroup/.env';
console.log('Attempting to load .env file from:', envPath);

if (!fs.existsSync(envPath)) {
  console.error('Error: .env file does not exist at:', envPath);
  process.exit(1);
}

const result = dotenv.config({ path: envPath });
if (result.error) {
  console.error('Error loading .env file:', result.error);
  process.exit(1);
} else {
  console.log('.env file loaded successfully:', result.parsed);
}

console.log('Environment Variables Loaded:', {
  MONGO_URI: process.env.MONGO_URI ? 'Set' : 'Undefined',
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  PORT: process.env.PORT,
  EMAIL_HOST: process.env.EMAIL_HOST,
  EMAIL_PORT: process.env.EMAIL_PORT,
  EMAIL_USER: process.env.EMAIL_USER,
  EMAIL_PASS: process.env.EMAIL_PASS ? 'Set' : 'Undefined',
  EMAIL_RECIPIENT: process.env.EMAIL_RECIPIENT,
});