const Policy = require('../models/Policy');
const FIELDS = ['code', 'title', 'text', 'categories', 'conditions', 'effect', 'resolutions', 'overrides', 'active'];
const pick = (body = {}) => Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));
const send = (res, doc) => (doc ? res.json(doc) : res.status(404).json({ error: 'Not found' }));

exports.list = async (req, res) => res.json(await Policy.find().sort('code'));
exports.create = async (req, res) => res.status(201).json(await Policy.create(pick(req.body)));
exports.update = async (req, res) =>
  send(res, await Policy.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true }));
exports.remove = async (req, res) => send(res, await Policy.findByIdAndDelete(req.params.id));
