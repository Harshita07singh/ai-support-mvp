const mongoose = require('mongoose');
const env = require('./config/env');
const app = require('./app');

if (!env.jwtSecret) throw new Error('JWT_SECRET is required');
mongoose.connect(env.mongoUri)
  .then(() => app.listen(env.port, () => console.log(`API on :${env.port}`)))
  .catch((e) => { console.error(e.message); process.exit(1); });
