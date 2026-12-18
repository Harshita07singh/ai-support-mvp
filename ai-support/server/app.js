const express = require('express');
const cors = require('cors');
const env = require('./config/env');

const app = express();
app.use(cors({ origin: env.origin }), express.json({ limit: '20kb' }));
app.use('/api', require('./routes'));
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  const status = err.code === 11000 ? 409 : ['ValidationError', 'CastError'].includes(err.name) ? 400 : err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 && !err.expose ? 'Server error' : err.message });
});
module.exports = app;
