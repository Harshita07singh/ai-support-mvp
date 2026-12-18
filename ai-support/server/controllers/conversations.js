const { randomUUID } = require('crypto');
const Customer = require('../models/Customer');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const handle = require('../services/orchestrator');
const { isAdmin } = require('../routes/auth');

const findCustomer = (req) => {
  const key = req.get('x-customer-key');
  return key ? Customer.findOne({ accessKey: key }) : null;
};
// Returns the conversation only to its owner or an admin
const findAllowed = async (req) => {
  const convo = await Conversation.findById(req.params.id);
  if (!convo || isAdmin(req)) return convo;
  const customer = await findCustomer(req);
  return customer && convo.customer.equals(customer._id) ? convo : null;
};

exports.create = async (req, res) => {
  const { name, email } = req.body || {};
  const customer = (await findCustomer(req)) || (await Customer.create({ name, email, accessKey: randomUUID() }));
  const conversation = await Conversation.create({ customer: customer._id });
  res.status(201).json({ conversation, customerKey: customer.accessKey });
};
exports.list = async (req, res) =>
  res.json(await Conversation.find().populate('customer', 'name email').sort('-updatedAt').limit(100));
exports.get = async (req, res) => {
  const conversation = await findAllowed(req);
  if (!conversation) return res.status(404).json({ error: 'Not found' });
  res.json({ conversation, messages: await Message.find({ conversation: conversation._id }).sort('createdAt') });
};
exports.addMessage = async (req, res) => {
  const conversation = await findAllowed(req);
  if (!conversation) return res.status(404).json({ error: 'Not found' });
  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
  if (!content) return res.status(400).json({ error: 'content required' });
  if (content.length > 4000) return res.status(400).json({ error: 'Message too long' });
  res.status(201).json(await handle(conversation, content));
};
