const a = require('../agents');
const Message = require('../models/Message');
const Customer = require('../models/Customer');
const Escalation = require('../models/Escalation');

module.exports = async function handle(conversation, content) {
  const history = (await Message.find({ conversation: conversation._id }).sort('-createdAt').limit(8).lean()).reverse();
  const prior = conversation.analysis || {};
  const found = await a.understand(content, history, prior.missing?.[0]); // fails before anything is saved
  const customer = await Customer.findById(conversation.customer);
  // Facts are recalled per order, so one order's details never leak into another
  const orders = customer.facts?.orders || {};
  const orderId = found.facts.orderId || conversation.facts?.orderId;
  const facts = a.remember(a.remember(orders[orderId], conversation.facts), found.facts);
  const categories = [...new Set([...(prior.categories || []), ...found.categories])];
  const policies = await a.retrievePolicies();
  const result = a.recommend(categories, facts, policies);

  const message = await Message.create({ conversation: conversation._id, role: 'customer', content });
  for (const i of result.issues.filter((x) => x.status === 'escalated'))
    await Escalation.updateOne({ conversation: conversation._id, category: i.category }, { $setOnInsert: { reason: i.reason } }, { upsert: true });
  const reply = await Message.create({ conversation: conversation._id, role: 'assistant', content: a.compose(result) });

  const relevant = new Set([...categories, ...(categories.includes('damaged_product') ? ['return', 'refund'] : [])]);
  conversation.facts = result.facts;
  conversation.analysis = {
    categories, sentiment: found.sentiment, entities: result.facts, missing: result.missing, issues: result.issues,
    policies: policies.filter((p) => result.applied.some((x) => x.code === p.code) || p.categories.some((c) => relevant.has(c))).map(({ code, title, text }) => ({ code, title, text })),
    escalated: result.issues.some((i) => i.status === 'escalated'),
  };
  conversation.status = conversation.analysis.escalated ? 'escalated' : result.missing.length || !categories.length ? 'awaiting_info' : 'resolved';
  await conversation.save();
  if (result.facts.orderId) {
    customer.facts = { ...customer.facts, orders: { ...orders, [result.facts.orderId]: result.facts } };
    customer.markModified('facts');
    await customer.save();
  }
  return { message, reply, conversation };
};
