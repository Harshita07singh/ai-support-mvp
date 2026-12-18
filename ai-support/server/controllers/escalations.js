const Escalation = require('../models/Escalation');

exports.list = async (req, res) => res.json(await Escalation.find().sort('-createdAt').limit(100));
exports.setStatus = async (req, res) => {
  const { status } = req.body || {};
  if (!Escalation.schema.path('status').enumValues.includes(status))
    return res.status(400).json({ error: 'Invalid status' });
  const doc = await Escalation.findByIdAndUpdate(req.params.id, { status }, { new: true });
  return doc ? res.json(doc) : res.status(404).json({ error: 'Not found' });
};
