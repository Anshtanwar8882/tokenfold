# Tokenfold

Tokenfold helps engineering teams estimate text API bills across six providers. Compare three models for each task, simulate split routing and see the effects of batching and prompt caching. Review [quality grades](MODEL_TIERS.md) and [price assumptions](PRICING_SOURCES.md) before switching.

## Watch the 42-second demo

[![Play the narrated Tokenfold demo showing the workload editor and savings calculator](media/overview.png)](https://anshtanwar8882.github.io/tokenfold/demo.mp4)

[Open the live calculator preview](https://anshtanwar8882.github.io/tokenfold/) · [Watch the narrated server walkthrough](https://anshtanwar8882.github.io/tokenfold/demo.mp4) · [View MP4 on GitHub](media/demo.mp4)

The public preview supports sample review, manual editing, routing comparisons and printing. The full Node app adds Gemini extraction, hosted reports, recovery and optional email. The walkthrough uses the local sample and synthetic contact details. No email was sent.

## Choose a currency

Use the currency selector beside the theme button. USD is the default. The calculator remembers your choice locally and supports 30 currencies, including INR with Indian digit grouping. The estimate uses the [ECB reference rates](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html) from 18 December 2026. This fixed snapshot works offline. Actual bank and provider rates may differ.

The engine compares USD costs before converting values for display. The conversion multiplies the USD amount by the target units per euro divided by USD per euro. Changing currency leaves rankings and savings percentages unchanged. Public reports preserve the original quote. Restoring inputs uses the current bundled rates for the saved currency.

### Review the inputs

![Two workloads with inferred fields marked for review](media/review.png)

### Inspect the monthly bill

![Two workloads with estimated monthly savings of $7.34](media/estimate.png)

### Compare alternatives

![Ranked models and an expanded monthly calculation](media/models.png)

### Share a limited report in the server edition

![Public result with costs and volumes](media/public-report.png)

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

## Save and share

Choose **Create shareable report** to publish a 30-day snapshot. The server validates up to 50 workloads and recomputes prices. The public URL and social preview show modeled costs. Anyone with the URL can see model names, request counts, routing and savings. No contact fields, raw intake text or recovery keys appear on that page. Social platforms may cache previews after expiration.

Save the private recovery key separately. Use **Restore a private report** to preview the workload count and confirm replacement. Restored inputs use current rates. The original public estimate stays fixed. Keep the key out of messages and logs.

### Hosting and email

- Set `REPORT_PATH` to a persistent, access-restricted SQLite file outside the web root. Use one server. Private inputs are encrypted with the recovery key. The separate leads table stores email, optional company, role, spend band and alert preference in plaintext. Protect the database and backups with disk encryption and restricted permissions. The alert checkbox registers interest only.
- Set `PUBLIC_ORIGIN` to the external HTTPS origin. For Brevo, set `BREVO_FROM` to a verified sender email and `BREVO_API_KEY` to a server-side key. For Resend, leave `BREVO_API_KEY` empty and set `REPORT_FROM` and `RESEND_API_KEY`. Restart after changes. Without these settings, users can copy the URL locally. A loopback URL only works on the host computer.
- The selected provider receives the recipient and public link only when configured. An accepted request does not guarantee inbox delivery. Failure leaves the saved URL available. Avoid logging request bodies or private responses.
- Report creation and recovery share five submissions per socket IP per minute. Requests above 32 KiB are rejected. Use trusted ingress limits behind proxies. Expired public links and keys stop working after 30 days. Expired contact and public rows are purged on the next successful creation, encrypted snapshots on subsequent store access. Schedule separate retention cleanup on idle deployments.

## Decisions

1. Keep manual entry usable without credentials. The extra review step makes inferred numbers visible before they affect a bill.
2. Use task-specific quality grades. Maintaining a grade matrix takes work, but it makes a low-cost tagging model easier to distinguish from a suitable coding model.
3. Price each routing destination separately. This takes more calculations and prevents sharing cache hits between models.
4. Run one Node service with persistent SQLite. This keeps operations simple at the cost of requiring a durable disk and a single writer deployment.
5. Publish a limited snapshot and issue a separate recovery key. Users must keep the key themselves, but the public page never needs to read the private inputs.

## Deploy a single instance

Use a Node 26 web service with a persistent volume mounted at /data. Build with `npm ci && npm run build` and start with `npm start`. Set `HOST=0.0.0.0`, accept the host's injected `PORT`, set `LEDGER_PATH=/data/usage.sqlite` and `REPORT_PATH=/data/reports.sqlite`, and configure the HTTPS origin and optional server secrets described above. Keep the volume out of the static directory. Before public access, configure ingress limits and check the public page, card and recovery behavior using synthetic data in a fresh browser session.

## Engineering and product notes

Read the [architecture](ARCHITECTURE.md), [distribution plan](GTM.md), [unit economics](UNIT_ECONOMICS.md), [landing page copy](LANDING_COPY.md) and [measurement plan](METRICS.md).

## Container option

Build with `docker build -t tokenfold .` and run with `docker run --rm -p 127.0.0.1:4180:4180 -v tokenfold-data:/data -e PUBLIC_ORIGIN=http://127.0.0.1:4180 tokenfold`. Set provider secrets at runtime only. The image runs as the node user and needs write access to /data. For a remote host use the actual HTTPS origin. The container recipe has not been run on the development machine.

## Release notes

See the [retrospective](RETRO.md), [build log](BUILD_LOG.md) and [customer research status](CUSTOMER_CONVERSATIONS.md). The research requirement is still open.
