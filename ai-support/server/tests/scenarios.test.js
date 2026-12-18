const { recommend } = require('../agents');
const { mock, validate } = require('../services/llm');
const policies = require('../seed/policies');

const run = (text, extra = policies) => { const u = mock(text); return recommend(u.categories, u.facts, extra); };

test('1: asks for order ID and condition', () => {
  expect(run("I received my order yesterday, but I'm not happy with the product. I want my money back.").missing).toEqual(['orderId', 'productCondition']);
});
test('2: damaged exception for personalized mug', () => {
  const r = run('My personalized mug arrived broken. I want a replacement.');
  expect(r.missing).toEqual(['orderId']);
  expect(r.applied.map((p) => p.code)).toEqual(['POL001']);
});
test('3: handles both issues and escalates duplicate payment', () => {
  const r = run('My order arrived damaged, and I was charged twice.');
  expect(r.issues.map((i) => i.status)).toEqual(['escalated', 'needs_info']);
});
test('4: contradictory policies escalate', () => {
  const clash = { code: 'X1', effect: 'deny', conditions: { productCondition: 'damaged' }, categories: [], text: 'No.' };
  expect(run('It is broken, order 123456', [...policies, clash]).issues[0].status).toBe('escalated');
});
test('personalized undamaged is refused; order ID is grounded', () => {
  expect(run('Return my unused personalized mug, order 123456, 2 days ago').issues[0].status).toBe('not_eligible');
  expect(validate({ facts: { orderId: '999999' } }, 'hello').facts).toEqual({});
});
