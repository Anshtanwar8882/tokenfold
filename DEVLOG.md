# Development history • 15 December 2026

## First estimate • 8858f0a
A manual estimate had to work without AI. Codex scaffolded React and TypeScript in Vite, isolated the calculation, added Google text pricing and stored numbers in the browser. Switched from CommonJS to ES modules to run native Node tests. Eight tests passed.

## Provider pricing and calculation order
A single rate could misprice mixed bills. Checked each provider's price sheet and separated model rates from arithmetic. DeepSeek only lists two direct models, so peak and off-peak are explicit variants. Kept unsupported discounts out. Split deferred requests from live traffic, charged a cold cache write per ten live requests and applied commitment to remaining spend. Added seven tests and ran npm test. All 15 passed.

## Multi-workload editor
Users need to compare tasks without retyping each scenario. Added a workload array with independent selectors, duplicate and remove controls, local storage migration and a combined savings breakdown. Added theme switching and responsive layouts. Task and quality are inputs only until the recommendation engine is ready.

Browser check on the local build: duplicating a $656 monthly bill showed $1,312. Removing the duplicate and enabling commitment restored $419.84 optimized spend after reload. This validates the sample flow, not live provider invoices.

## Git workflow
1. Inspect changed files with git status and git diff.
2. Run npm test and npm run build. Check the calculator in a browser.
3. Stage related files with git add. Review git diff --cached --stat and git diff --cached --check.
4. Use git commit with a concise subject and paragraphs explaining the problem, impact, changes and verification.
5. Push with git push origin main and compare git rev-parse HEAD with git ls-remote origin refs/heads/main.

## 15 December • Comparing qualified plans
The old calculation used only the selected model. Task and quality had no effect. A cheap model can fail a difficult task, so each model now has a documented screening grade for each task. Check MODEL_TIERS.md for evidence and uncertainty.

1. Validate the workload and determine the minimum grade. Preserve the DeepSeek time band.
2. Price each model for the whole workload, filter by grade and rank the best three by net monthly spend.
3. For non-frontier workloads with a qualifying current model, simulate the easy share on a basic model. Calculate batching and caching separately for each destination.
4. Compare retaining the model, switching and splitting. Never add savings from two competing strategies. Show additional cost when quality requires a more expensive model.

Testing exposed a mistaken assumption that routing 95% off Astra would always win. The remaining 5% was too expensive. Kept that switch case and verified a routing win with Mistral Small 4. All 25 tests and the production build passed.

## 15 December • Making the recommendation auditable
A combined savings figure could hide a costly upgrade. Added three evidence-linked cards per workload, a current-model alternative with the same discounts and a configurable easy share. The summary separates routing from full model changes and labels additional spend explicitly.

Local browser check with a $656 baseline and the optional discount enabled. Frontier showed $7,104 monthly, cheapest showed $296.96 and restoring standard showed $629.76. Keeping the original Basic model with discounts would cost $419.84 but miss the estimated Standard grade. These are illustrative estimates, not measured model performance.

Git steps for both changes used git add on related files, git diff --cached --stat and --check, then git commit with separate subject, rationale, implementation and verification paragraphs. Publish with git push origin main and compare git rev-parse HEAD against git ls-remote origin refs/heads/main.

## 16 December • Server-side extraction
Manual token counts are hard to estimate. The server asks Gemini for structured facts and rejects untrusted output with Zod. Missing values are visibly defaulted during review. API secrets and persistent SQLite counters stay outside the browser bundle. Reserve an allowance before contacting Gemini to prevent concurrent requests from overspending. See PROMPTS.md for assumptions.

Ran npm test with simulated Gemini replies and real loopback HTTP. All 40 tests passed including a restart at the global limit. TypeScript passed. No live key was available.

## 16 December • Editable review
Automatic defaults could overwrite the current bill. Keep drafts in separate React state, mark missing fields, validate edits and wait for an explicit add or replace action. On failure retain all calculator values. The sample is local and labeled.

Browser verification on port 4180 showed the disabled-key message and the existing bill. Zero input tokens blocked applying the sample. Editing to 1,500 and applying two lines produced $23.60 current and $17.46 optimized monthly. Checked the production build and reran the full suite before staging the UI and documentation separately from the API.

## 16 December • Live Gemini verification
The initial model rejected new users. Switched intake to Gemini 3.5 Flash-Lite, recalculated the conservative request allowance and retested with fictional workloads. The first two-line response silently assumed overnight jobs were fully batchable. Requiring explicit numeric percentages returned null for both lines on retest, making the default visible in review. Verified 40 tests and the running HTTP endpoint. No key included.

## 17 December • Auditable comparisons

The three ranked cards already showed net costs. Added a comparison against current list spend and a disclosure for list price, batch, cache and commitment savings. Kept split routing separate because it prices two destinations. Documented the assumptions and a hand-calculated example in README.

Verified distinct sorted options across tasks and grades, the 20-request example, an odd split and a switch between models with different batch rules. All 44 tests passed. TypeScript and Vite production build passed with two lucide-react directive warnings.

## 18 December • Failure handling and private storage

Used simulated HTTP responses to confirm that a truncated reply fails validation and a failed 100th dispatch leaves no further daily reservations. The $5 allowance uses 100 estimated $0.05 reservations per UTC day. This tests the application counter, not provider billing.

Added a server-only SQLite store for up to 50 reviewed workloads per report. The server recalculates the result and encrypts the snapshot with a fresh AES-256-GCM key. The private token is that key. Only its digest indexes the record. Keep tokens out of URLs, logs and public cards. Access expires after 30 days and the next save or valid-format read purges expired rows. No HTTP report endpoints yet.

Fixed Windows test cleanup by closing SQLite first. All 49 tests and the production build passed. No live provider calls today.

## 18 December • Report sharing brought forward

Connected the report store to the calculator. Separate contact records from the public projection. The public page reads only the projection, while a private key restores the workload inputs after confirmation. Added email status, copyable fallback URL, a dynamic PNG and social metadata. Below $50 monthly savings the form offers a waitlist. Above $1,000 it links to commitment settings.

Ran 53 tests and a production build. Chrome at 375 px created a report, recovered inputs, opened the public page without horizontal overflow and loaded a 1200 px wide card. A repeat browser test caught an empty entry file after an encoding failure. Restored the file, applied the UI change in UTF-8, rebuilt and repeated the successful check. Email tests used a simulated provider. No interviews, public deployment or live email delivery were claimed.

## 18 December • Automated checks and launch planning

Added Oxlint and a separate type check. Resolved an unused schema binding while retaining the omission of JSON Schema metadata in provider requests. Lint, type checking, 53 tests and the production build passed locally. The [first Ubuntu run](https://github.com/Anshtanwar8882/tokenfold/actions/runs/50259960637) passed on commit 59d5f18.

Documented the architecture, single-instance deployment, acquisition experiments, hypothetical contract economics, landing copy and measurement plan. The forecasts are planning assumptions. Customer conversations and measured conversion data remain outstanding.

## 19 December • Public preview and release checks

Published a browser-only build on GitHub Pages. It uses a separate storage key, omits network intake and contact collection, and offers print to PDF. The server edition remains the reference implementation for hosted reports. Added a Dockerfile with a restricted build context for that edition. The first deployment and CI passed on a563b0d, the fifth distinct commit date.

An initial mobile audit on loopback scored 97 / 100 / 96 and recorded a missing favicon. Added an inline icon. Repeated local and deployed checks are in TESTS.md. Created a Chrome regression check for sample review, persistence and report recovery, including an independent public view. Ran it alongside the 53 existing tests.

Captured six local browser views using synthetic data. The 42-second demo uses English VoiceStudio narration and caption timing from the audio segments. It shows the complete server flow with email disabled. No interview evidence or verified time records were available.

## 19 December • Currency selection

Added a display preference on the calculator and preview. Used a dated ECB snapshot so the browser and server can reproduce conversions without sending usage data to an exchange-rate service. Saved public projections include the rate and date. Older snapshots default to USD. Verified 55 tests and mobile recovery across currency changes.
