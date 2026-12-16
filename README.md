# Tokenfold

Estimate text API bills across six providers. Compare three models for each task, simulate split routing and see the effects of batching and prompt caching. Review [quality grades](MODEL_TIERS.md) and [price assumptions](PRICING_SOURCES.md) before switching.

## Run locally

With Node 26, run `npm ci`, `npm run build` and `npm start`. Open http://127.0.0.1:4180. For hot reload run `npm run dev` in another terminal with the server running on port 4180. Run `npm test` to execute [the test suite](TESTS.md).

Manual entry and **Try a sample review** work offline after installation. For live extraction copy `.env.example` to `.env`, set a dedicated `GEMINI_API_KEY` locally and restart the server. Never commit credentials. **Extract with AI** sends only the entered description from the form to Gemini via the server. Review all values before applying. Pricing and recommendations run locally.

The server uses `PORT` (4180), `HOST` (127.0.0.1) and `LEDGER_PATH` (usage.sqlite). Use one persistent instance. Read [prompt and budget assumptions](PROMPTS.md) before deploying.

See [development history](DEVLOG.md), [remaining work](PLAN.md) and [interview guide](INTERVIEWS.md).
