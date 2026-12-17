# Tokenfold

Estimate text API bills across six providers. Compare three models for each task, simulate split routing and see the effects of batching and prompt caching. Review [quality grades](MODEL_TIERS.md) and [price assumptions](PRICING_SOURCES.md) before switching.

## Run locally

With Node 26, run `npm ci`, `npm run build` and `npm start`. Open http://127.0.0.1:4180. For hot reload run `npm run dev` in another terminal with the server running on port 4180. Run `npm test` to execute [the test suite](TESTS.md).

Manual entry and **Try a sample review** work offline after installation. For live extraction copy `.env.example` to `.env`, set a dedicated `GEMINI_API_KEY` locally and restart the server. Never commit credentials. **Extract with AI** sends only the entered description from the form to Gemini via the server. Review all values before applying. Pricing and recommendations run locally.

The server uses `PORT` (4180), `HOST` (127.0.0.1) and `LEDGER_PATH` (usage.sqlite). Use one persistent instance. Read [prompt and budget assumptions](PROMPTS.md) before deploying.

See [development history](DEVLOG.md), [remaining work](PLAN.md) and [interview guide](INTERVIEWS.md).

## Comparing monthly estimates

Each task shows the three lowest monthly estimates that meet its quality grade. The current model can appear in that list. Each card compares a full workload against the current model at list price, before discounts. Open **Monthly calculation** to see the new list cost and each credit. Figures round to cents for display.

Split routing is evaluated separately. For eligible grades, the easy share rounds down to whole requests and the current model handles the rest. Both destinations use the same token averages and batch and prefix percentages. Each has its own cache. The estimate excludes router overhead, retries and migration costs. Validate the easy share and quality on representative examples before switching.

For models that support batching, deferred traffic gets a 50% discount and earns no cache credit. For remaining whole requests, the estimate assumes one cold prefix write per group of up to ten requests and hits thereafter. It subtracts write premiums and ignores negative cache savings. The optional 20% commitment scenario applies last. Actual cache eligibility, hit rates and contract terms can differ.

For example, 20 Astra requests with 10,000 input tokens each and no output cost $1.60 at the catalog rate. Batching half saves $0.40. With a fully repeated prefix, nine hits less one write premium save $0.664. Applying the commitment to the remaining $0.536 gives $0.4288, displayed as $0.43.
