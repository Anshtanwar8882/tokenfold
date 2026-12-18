# Automated tests

Use Node 26 and npm ci. Run all 49 tests with `npm test`. The HTTP tests use loopback and simulated provider responses. No API key or paid calls required.

## engine.test.mjs

Run `node --test engine.test.mjs`. Each item below is one test.
- standard text rates
- empty traffic
- no batching
- full batch
- commitment excludes savings already claimed
- annual savings
- invalid share
- invalid volume
- mixed bills add independently
- deferred traffic earns no extra cache credit
- one cache write and nine hits
- one cold request gets no cache benefit
- unknown model rejected
- unsupported batch omitted
- all estimates reconcile
- all model and task pairs have evidence
- task changes eligibility
- frontier excludes cheap routes
- explicit upgrade reports extra spend
- split uses separate destination costs
- zero easy disables routes
- reject corrupt shares
- routing can beat replacement
- mixed totals reconcile across tasks and floors
- expensive retained traffic favors a full switch
- three distinct options rank by net cost across all tasks and grades
- batch excludes half the traffic before cache writes and commitment
- routing conserves odd request counts and recalculates each discount
- replacement uses destination batch rules and resets the baseline

## intake.test.mjs

Run `node --test intake.test.mjs`. Each item below is one test.

- Mark missing fields and keep explicit numbers.
- Reject unknown models.
- Reject negative request volumes.
- Reject percentages above 100.
- Reject extra commitment fields.
- Reject unknown tasks.
- Reject numeric strings.
- Reject six workloads.
- Limit each IP independently and reset next minute.
- Enforce the global cap across database restart and reset next UTC day.
- Accept valid structured HTTP responses.
- Return 503 without a key.
- Return 502 for invalid output.
- Return 502 on a simulated upstream timeout.
- Return 400 for overlong descriptions.
- Reject truncated provider replies even when the JSON parses.
- Exhaust the final daily reservation on a failed call and verify no second dispatch.
- Reopen a private snapshot and check for plaintext model names and access keys.
- Check access immediately before and at the 30-day expiry boundary.
- Reject forged totals, unknown fields and invalid or oversized workload lists.
