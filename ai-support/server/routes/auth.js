const jwt = require('jsonwebtoken');
const env = require('../config/env');

const isAdmin = (req) => {
  try {
    return jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), env.jwtSecret).role === 'admin';
  } catch { return false; }
};
const requireAdmin = (req, res, next) => (isAdmin(req) ? next() : res.status(401).json({ error: 'Unauthorized' }));
module.exports = { isAdmin, requireAdmin };
