# AI Customer Support Assistant

A MERN-stack MVP that understands customer complaints, asks only for missing details, checks company policies stored in MongoDB, and recommends a resolution or escalates to a human.

**Key principle:** the LLM only extracts structured data from text. Every policy decision is deterministic JavaScript, so the AI can never approve a refund or invent a policy. No refund is ever executed.

## Features

- Complaint understanding: categories, sentiment, and facts (order ID, product condition, personalized, days since delivery)
- Clarifying questions for missing facts only; answered questions are never repeated
- Policies retrieved dynamically from MongoDB and editable by admins
- Conversation memory in MongoDB, per conversation and per order ID
- Multiple issues in one complaint are evaluated independently
- Conflict detection: contradictory policies and unsupported issues are escalated
- Admin dashboard: statistics, policy management, escalations, conversation review
- Mock mode, so it runs with no API key
<img width="1335" height="602" alt="image" src="https://github.com/user-attachments/assets/26831ad2-01f1-4a9e-9c16-cdd6fc17e751" />

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| AI | Groq through the OpenAI SDK |
| Tests | Jest, Supertest |

## How it works

```
Customer message
  -> Complaint Understanding (LLM or mock)   categories, sentiment, facts, validated
  -> Conversation Memory                     merge with saved facts
  -> Policy Retrieval                        active policies from MongoDB
  -> Conflict Detection + Recommendation     deterministic rules
  -> Information Gathering                   what is still missing
  -> Reply (template), save, escalate if needed
```

- One LLM call per message. Its output is validated: categories and conditions come from fixed lists, and an order ID is accepted only if it appears in the customer's message.
- Without an order ID, no resolution is recommended.
- Damaged products qualify for refund or replacement, including personalized ones. Personalized undamaged products cannot be returned. Unused products can be returned within seven days.
- Duplicate payments have no policy, so they are escalated.
- If an allow policy and a deny policy both match and neither overrides the other, the case is escalated.
<img width="1203" height="490" alt="image" src="https://github.com/user-attachments/assets/1fbcc597-91ba-42d4-9062-634ead788516" />

<img width="1194" height="530" alt="image" src="https://github.com/user-attachments/assets/389c9241-cfe7-4b29-952e-d8e2791ccc41" />

## Project structure

```
client/                 React app (chat, analysis panel, admin)
server/
  agents/               the six agent functions
  config/               environment config
  controllers/          request handlers
  models/               User, Customer, Conversation, Message, Policy, Escalation
  routes/               API routes and auth middleware
  seed/                 sample policies and seed script
  services/             llm.js (mock and live) and orchestrator.js
  tests/                Jest tests
```

## Setup

Requires Node.js 20.19+ and MongoDB (local or Atlas).

```bash
cp .env.example server/.env      # then edit server/.env
cd ai-support
cd server
npm install
npm run seed                     # loads policies and creates the admin user
npm run dev                      # API on http://localhost:5000

cd ../client                     # in a second terminal
npm install
npm run dev                      # app on http://localhost:5173
```

## Environment variables (`server/.env`)

| Variable | Description |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Required. Long random string for signing admin tokens |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created by `npm run seed` |
| `CLIENT_ORIGIN` | Allowed frontend origin (default http://localhost:5173) |
| `AI_MODE` | `mock` (default) or `live` |
| `GROQ_API_KEY` | Required for live mode |
| `GROQ_MODEL` | Groq model name, e.g. `openai/gpt-oss-120b`. Check Groq's current model list, as models are retired over time |
| `AI_DEBUG` | Set to `1` to log the raw model output |

Restart the server after changing `.env`. Never commit it.

## Mock and live modes

Only the understanding step differs; everything after it is identical.

- **Mock:** keyword and regex matching, no network, no key, repeatable. English only.
- **Live:** sends the message to Groq and validates the JSON reply. It has a 20-second timeout and two retries. On failure the API returns 503 before saving anything, so the customer can resend.

## API

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/login` | Public |
| POST | `/api/conversations` | Public. Returns a `customerKey` |
| GET | `/api/conversations` | Admin |
| GET | `/api/conversations/:id` | Owner (header `x-customer-key`) or admin |
| POST | `/api/conversations/:id/messages` | Owner or admin |
| GET, POST | `/api/policies` | Admin |
| PUT, DELETE | `/api/policies/:id` | Admin |
| GET | `/api/escalations` | Admin |
| PATCH | `/api/escalations/:id/status` | Admin (`open`, `in_review`, `resolved`) |
| GET | `/api/stats` | Admin |

Admin routes need `Authorization: Bearer <token>` from the login endpoint.

## Policy format

```json
{
  "code": "POL001",
  "title": "Damaged products",
  "text": "Damaged products qualify for a full refund or replacement.",
  "effect": "allow",
  "conditions": { "productCondition": "damaged" },
  "resolutions": ["refund", "replacement"],
  "overrides": [],
  "active": true
}
```

- `effect`: `allow`, `deny` or `require`
- `conditions`: `productCondition`, `productConditionNot`, `personalized`, `maxDaysSinceDelivery`
- `overrides`: codes of policies this one takes priority over
- `require` policies are informational; the order ID check is enforced in code

## Demo scenarios

Click **Start new** between scenarios.

| Message | Expected |
|---|---|
| I received my order yesterday, but I'm not happy with the product. I want my money back. | Asks for order ID and product condition |
| My personalized mug arrived broken. I want a replacement. | Damaged exception applies; asks for order ID |
| My order arrived damaged, and I was charged twice. | Duplicate payment escalated; damage asks for order ID |
| Contradictory policies | In Admin, add a `deny` policy with conditions `{"productCondition":"damaged"}`, then report a damaged item with an order ID. It escalates. Delete the policy afterward. |

## Tests

```bash
cd server
npm test
```

Covers the four scenarios, output validation and API access control. No database is needed.

## Limitations

- Order IDs are not checked against an order system; results are "subject to verification".
- The policy editor is raw JSON.
- Customers are identified by a key stored in the browser, not by login.
- Mock mode understands English keywords only.
- Single admin role; admin actions are not logged.
