const llm = require('../services/llm');
const Policy = require('../models/Policy');
const CONDITION_KEYS = ['productCondition', 'productConditionNot', 'personalized', 'maxDaysSinceDelivery'];
const UNSUPPORTED = { duplicate_payment: 'duplicate or double charges', other: 'this issue' };
const QUESTIONS = {
  orderId: 'What is your order ID?',
  productCondition: 'Is the product damaged, unused, or used?',
  personalized: 'Was the product personalized (yes or no)?',
  daysSinceDelivery: 'How many days ago was it delivered?',
};

// 1. Complaint understanding (the only LLM call)
const understand = (text, history, asked) => llm.understand(text, history, asked);

// 2. Conversation memory: newer customer statements win
const remember = (old = {}, found) => ({ ...old, ...found });

// 3. Policy retrieval
const retrievePolicies = () => Policy.find({ active: true }).sort('code').lean();

const matches = (c, f) => Object.entries(c).every(([k, v]) =>
  k === 'productCondition' ? f.productCondition === v
  : k === 'productConditionNot' ? !!f.productCondition && f.productCondition !== v
  : k === 'personalized' ? f.personalized === v
  : f.daysSinceDelivery !== undefined && f.daysSinceDelivery <= v);

// 4. Conflict detection: an allow and a deny both apply and neither is overridden
function detectConflict(facts, policies) {
  const rules = policies.filter((p) => p.effect !== 'require');
  const bad = rules.find((p) => !Object.keys(p.conditions || {}).length || Object.keys(p.conditions).some((k) => !CONDITION_KEYS.includes(k)));
  const hit = rules.filter((p) => p !== bad && matches(p.conditions || {}, facts));
  const overridden = new Set(hit.flatMap((p) => p.overrides || []));
  const applied = hit.filter((p) => !overridden.has(p.code));
  const allow = applied.filter((p) => p.effect === 'allow');
  const deny = applied.filter((p) => p.effect === 'deny');
  const reason = bad ? `Policy ${bad.code} has conditions that cannot be evaluated`
    : allow.length && deny.length ? `Contradictory policies: ${[...allow, ...deny].map((p) => p.code).join(', ')}` : null;
  return { applied, allow, deny, reason };
}

// 6. Information gathering: only what is still unknown
const gather = (f) => [
  !f.orderId && 'orderId',
  !f.productCondition && 'productCondition',
  f.productCondition === 'unused' && f.personalized === undefined && 'personalized',
  f.productCondition === 'unused' && f.daysSinceDelivery === undefined && 'daysSinceDelivery',
].filter(Boolean);

// 5. Resolution recommendation (deterministic; never executes anything)
function recommend(categories, input, policies) {
  const facts = categories.includes('damaged_product') ? { ...input, productCondition: 'damaged' } : input;
  const issues = categories.filter((c) => UNSUPPORTED[c]).map((category) => ({
    category, status: 'escalated', reason: `No company policy covers ${UNSUPPORTED[category]}`,
  }));
  let missing = [], applied = [];
  if (categories.some((c) => !UNSUPPORTED[c])) {
    const category = categories.includes('damaged_product') ? 'damaged_product' : categories.includes('refund') ? 'refund' : 'return';
    const r = detectConflict(facts, policies);
    applied = r.applied;
    missing = gather(facts);
    const issue = { category, policies: applied.map((p) => p.code) };
    if (r.reason) Object.assign(issue, { status: 'escalated', reason: r.reason });
    else if (missing.length) issue.status = 'needs_info';
    else if (r.deny.length) Object.assign(issue, { status: 'not_eligible', reason: r.deny.map((p) => p.text).join(' ') });
    else if (r.allow.length) Object.assign(issue, { status: 'eligible', options: [...new Set(r.allow.flatMap((p) => p.resolutions))] });
    else {
      const late = facts.productCondition === 'unused' && policies.find((p) => p.effect === 'allow' && p.conditions.maxDaysSinceDelivery < facts.daysSinceDelivery);
      Object.assign(issue, late ? { status: 'not_eligible', reason: late.text, policies: [late.code] } : { status: 'escalated', reason: 'No policy covers this situation' });
    }
    if (issue.status === 'escalated') missing = missing.filter((m) => m === 'orderId');
    issues.push(issue);
  }
  return { facts, issues, missing, applied };
}

function compose({ issues, missing, facts }) {
  if (!issues.length) return 'Could you describe what went wrong with your order?';
  const lines = issues.map((i) => {
    const name = i.category.replace('_', ' ');
    if (i.status === 'escalated') return `${name}: I have passed this to a human agent. ${i.reason}.`;
    if (i.status === 'not_eligible') return `${name}: this does not qualify. ${i.reason}`;
    if (i.status === 'eligible') return `${name}: based on ${i.policies.join(', ')}, you qualify for ${i.options.join(' or ')}, subject to our team verifying order ${facts.orderId}. Nothing has been processed yet.`;
    return facts.productCondition === 'damaged'
      ? `${name}: damaged products qualify for a refund or replacement, even if personalized. I need a bit more to continue.`
      : `${name}: I need a bit more information.`;
  });
  return [...lines, ...missing.map((m) => QUESTIONS[m])].join('\n');
}

module.exports = { understand, remember, retrievePolicies, detectConflict, gather, recommend, compose };
