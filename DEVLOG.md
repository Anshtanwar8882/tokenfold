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
