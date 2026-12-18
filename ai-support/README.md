# AI Customer Support Assistant (MERN)

Needs Node 20.19+ and MongoDB.

    cp .env.example server/.env   # set JWT_SECRET and ADMIN_PASSWORD
    cd server && npm install && npm run seed && npm run dev
    cd client && npm install && npm run dev     # second terminal, http://localhost:5173

- `AI_MODE=mock` (default) needs no API key. It uses English keyword matching.
- For Groq set `AI_MODE=live` and `GROQ_API_KEY`; `GROQ_MODEL` picks the model.
- `npm test` in `server/` runs the tests (no database needed).
- The LLM only extracts facts. Policy decisions are plain JavaScript, and no refund is ever executed.
- Order IDs are not checked against an order system, so results are "subject to verification".

## Policy fields
`effect`: allow, deny or require. `conditions`: productCondition, productConditionNot, personalized, maxDaysSinceDelivery.
An allow and a deny that both match, with neither listed in `overrides`, escalate to a human.
To demo scenario 4, add a policy in Admin with effect `deny` and conditions `{"productCondition":"damaged"}`.
`require` policies are informational; the order ID check is enforced in code.
