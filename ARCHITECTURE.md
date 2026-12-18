# How Tokenfold builds an estimate

```mermaid
flowchart TD
  M[Manual editor] --> E[TypeScript cost engine]
  D[Plain English description] --> A[Node intake endpoint]
  A --> L[(SQLite attempt ledger)]
  L -->|Reservation granted| G[Gemini]
  G --> Z[Validate structured output]
  Z --> R[Editable review]
  R -->|Apply| M
  E --> V[Ranked options and monthly totals]
  V -->|Create report| S[Validate and recompute on server]
  S --> P[(Encrypted input snapshot)]
  S --> C[(Contact record)]
  S --> U[(Public projection)]
  U --> H[HTML and PNG]
  S -->|Public link only| T[Resend]
```

## Follow one workload

A developer describes a support bot and a nightly classifier. The browser sends the description to the intake endpoint. A completed response must satisfy the Zod schema for at most five workloads. Missing values get visible defaults. Changing a draft leaves the active bill intact until the developer chooses to append or replace. A rejected response leaves manual entry available.

The calculator prices each model using the same token averages. It screens full replacements against the task grade and prices eligible split routes independently. Each destination gets its own deferred traffic, cache writes and hits. The optional commitment applies last. The results page shows the three lowest qualifying full-workload totals alongside the routing decision. See [the worked calculation](README.md#comparing-monthly-estimates).

## Why this stack

React makes the editor, draft and report separate views of a small local state. Vite builds static assets for a single Node service. Sharing TypeScript functions between browser and server keeps immediate edits cheap and lets the server reject client-supplied totals. SQLite gives one process persistent counters and transactional writes without a separate database service. It requires durable local storage.

## Limits and trust boundaries

Manual calculations make zero model calls. Intake accepts up to 1,600 characters within 8 KiB, reserves one of 100 daily attempts before dispatch, limits output to 2,048 tokens and aborts the provider request after 12 seconds. Timeouts still consume a reservation. The [budget model](PROMPTS.md#budget) assumes a dedicated key and stable prices. Monitor actual billing separately.

The browser stores editor state locally. Creating a report sends up to 50 workloads and contact fields to the server. The private key decrypts the snapshot. The public route reads only an allowlisted summary. Contact records are separate but plaintext on disk. Restrict database access and encrypt the volume. Report creation and recovery share an IP limit. Email has an eight-second timeout and failure leaves a usable report link.

## At 10,000 reports a day

That averages 0.116 writes per second and roughly 300,000 active snapshots at 30 days. Measure burst rates, payload sizes and PNG generation time before sizing workers. Move records and atomic reservations to shared Postgres before adding replicas. Queue email with idempotency keys, generate cards once per report, expire cached objects with the report and schedule daily deletion. Track p95 save latency and queue age. Retain the global cap. At most 1% of those reports could each use one fresh AI call under today's allowance, so keep manual entry prominent.
