const p = (code, title, text, categories, effect, conditions, resolutions = [], overrides = []) =>
  ({ code, title, text, categories, effect, conditions, resolutions, overrides });
module.exports = [
  p('POL001', 'Damaged products', 'Damaged products qualify for a full refund or replacement.', ['damaged_product'], 'allow', { productCondition: 'damaged' }, ['refund', 'replacement']),
  p('POL002', 'Unused returns', 'Unused products can be returned within seven days.', ['return'], 'allow', { productCondition: 'unused', maxDaysSinceDelivery: 7 }, ['return']),
  p('POL003', 'Personalized products', 'Personalized products cannot be returned unless damaged.', ['return'], 'deny', { personalized: true, productConditionNot: 'damaged' }, [], ['POL002']),
  p('POL004', 'Order ID required', 'Refunds require a valid order ID.', ['refund'], 'require', { fields: ['orderId'] }),
];
