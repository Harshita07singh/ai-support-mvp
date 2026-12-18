const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const User = require('../models/User');
const Policy = require('../models/Policy');

(async () => {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD');
  await mongoose.connect(env.mongoUri);
  for (const p of require('./policies')) // insert only, so admin edits survive
    await Policy.updateOne({ code: p.code }, { $setOnInsert: p }, { upsert: true });
  await User.updateOne({ email: email.toLowerCase() }, { passwordHash: await bcrypt.hash(password, 10) }, { upsert: true });
  console.log('Seeded');
})().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
