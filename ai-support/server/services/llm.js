const OpenAI = require("openai");
const CATEGORIES = [
  "damaged_product",
  "refund",
  "return",
  "duplicate_payment",
  "other",
];

function mock(text, asked) {
  const t = text.toLowerCase(),
    f = {};
  const categories = [
    /damag|broken|cracked|defect|shattered/.test(t) &&
      !/not (damaged|broken)|undamaged/.test(t) &&
      "damaged_product",
    /refund|money back/.test(t) && "refund",
    /\breturn|replace/.test(t) && "return",
    /(charged|paid|billed).{0,15}(twice|two times)|double.?charg|duplicate (payment|charge)/.test(
      t,
    ) && "duplicate_payment",
  ].filter(Boolean);
  const id =
    text.match(/\b(ORD-?\d{3,}|\d{5,})\b/i) ||
    text.match(
      /order\s*(?:id|number|no\.?|#)\s*(?:is|:)?\s*#?([A-Z-]*\d{3,})/i,
    );
  if (id) f.orderId = id[1];
  if (
    /unused|not used|unopened|not opened|undamaged|not (damaged|broken)/.test(t)
  )
    f.productCondition = "unused";
  else if (categories.includes("damaged_product"))
    f.productCondition = "damaged";
  else if (/\bused\b|opened/.test(t)) f.productCondition = "used";
  if (/not personali[sz]ed/.test(t)) f.personalized = false;
  else if (/personali[sz]ed|custom/.test(t)) f.personalized = true;
  else if (asked === "personalized" && /^\s*(yes|no)\b/.test(t))
    f.personalized = t.trim().startsWith("yes");
  const days =
    t.match(/(\d+)\s*days?/) ||
    (asked === "daysSinceDelivery" && t.match(/^\s*(\d+)\s*$/));
  if (days) f.daysSinceDelivery = Number(days[1]);
  else if (/yesterday/.test(t)) f.daysSinceDelivery = 1;
  else if (/today/.test(t)) f.daysSinceDelivery = 0;
  const sentiment =
    /not happy|unhappy|angry|terrible|broken|damaged|twice|worst|disappoint/.test(
      t,
    )
      ? "negative"
      : "neutral";
  return { categories, sentiment, facts: f };
}

// Validate model output; drop anything unexpected or not grounded in the message
function validate(raw, text) {
  const r = raw?.facts || {},
    f = {};
  if (
    typeof r.orderId === "string" &&
    r.orderId &&
    text.toLowerCase().includes(r.orderId.toLowerCase())
  )
    f.orderId = r.orderId;
  if (["damaged", "unused", "used"].includes(r.productCondition))
    f.productCondition = r.productCondition;
  if (typeof r.personalized === "boolean") f.personalized = r.personalized;
  if (Number.isInteger(r.daysSinceDelivery) && r.daysSinceDelivery >= 0)
    f.daysSinceDelivery = r.daysSinceDelivery;
  return {
    categories: CATEGORIES.filter((c) => raw?.categories?.includes(c)),
    sentiment: ["positive", "neutral", "negative"].includes(raw?.sentiment)
      ? raw.sentiment
      : "neutral",
    facts: f,
  };
}

async function understand(text, history = [], asked) {
  if (process.env.AI_MODE === "mock") return mock(text, asked);
  try {
    const client = new OpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: "https://api.groq.com/openai/v1",
      timeout: 20000,
      maxRetries: 2,
    });
    const res = await client.chat.completions.create({
      model: process.env.GROQ_MODEL,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You extract data from the latest customer support message. Reply with JSON only: {"categories":[...],"sentiment":"positive|neutral|negative","facts":{"orderId":string,"productCondition":"damaged|unused|used","personalized":boolean,"daysSinceDelivery":integer}}.
categories, any of: damaged_product (item arrived broken or defective), refund (wants money back), return (wants to return or replace), duplicate_payment (charged twice), other (ONLY a clear complaint about something else, such as late delivery or rude staff).
Use [] for greetings, questions, short answers to our questions (an order number, yes/no, a number of days) and anything unclear. Never use "other" for those.
Omit any fact the customer did not state. Never guess. Last question we asked: ${asked || "none"}.`,
        },
        ...history.map((m) => ({
          role: m.role === "customer" ? "user" : "assistant",
          content: m.content,
        })),
        { role: "user", content: text },
      ],
    });
    if (process.env.AI_DEBUG)
      console.log("LLM raw:", res.choices[0].message.content);
    return validate(JSON.parse(res.choices[0].message.content), text);
  } catch (e) {
    console.error("AI error:", e.message);
    throw Object.assign(
      new Error("The assistant is busy. Please send your message again."),
      { status: 503, expose: true },
    );
  }
}
module.exports = { understand, validate, mock };
