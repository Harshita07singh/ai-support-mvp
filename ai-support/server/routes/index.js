const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const { requireAdmin: admin } = require('./auth');
const auth = require('../controllers/auth');
const c = require('../controllers/conversations');
const p = require('../controllers/policies');
const e = require('../controllers/escalations');

router.post('/auth/login', rateLimit({ windowMs: 15 * 60000, limit: 20 }), auth.login);
const chat = rateLimit({ windowMs: 60000, limit: 30 });
router.post('/conversations', chat, c.create);
router.get('/conversations', admin, c.list);
router.get('/conversations/:id', c.get);
router.post('/conversations/:id/messages', chat, c.addMessage);
router.route('/policies').get(admin, p.list).post(admin, p.create);
router.route('/policies/:id').put(admin, p.update).delete(admin, p.remove);
router.get('/escalations', admin, e.list);
router.patch('/escalations/:id/status', admin, e.setStatus);
router.get('/stats', admin, async (req, res) => {
  const rows = await require('../models/Conversation').aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]);
  res.json(Object.fromEntries(rows.map((r) => [r._id, r.n])));
});
module.exports = router;
