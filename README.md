# Tokenfold

Estimate a monthly text API bill across six providers. Add workloads for different tasks and compare batching, repeated prefixes and an optional fictional Meterline discount. Each workload ranks three full-model options and compares them with a simulated split route. Review [task grades](MODEL_TIERS.md) before acting on a recommendation. No requests are sent to model APIs.

## Run locally

Use Node 26. Run `npm ci`, then `npm run dev`. Run `npm test` and `npm run build` before committing. No keys needed for this prototype.

See [pricing assumptions](PRICING_SOURCES.md), [development history](DEVLOG.md), [remaining work](PLAN.md) and [interview guide](INTERVIEWS.md).
