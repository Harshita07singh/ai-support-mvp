require('dotenv').config({ quiet: true });
process.env.AI_MODE ||= 'mock';
module.exports = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai_support',
  jwtSecret: process.env.JWT_SECRET,
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};
