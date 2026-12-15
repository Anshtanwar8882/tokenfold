# Text API pricing
Checked 2026-12-15. All rates in USD per million tokens. Batch shows the reduction on both token rates. A dash means excluded from this estimate. We use the [Mistral batch discount](https://mistral.ai/pricing) with the more specific API table for base prices where pages differ.

OpenAI uses 30-minute writes and Anthropic uses five-minute writes. Other modeled misses assume standard input. Assume one cold write per ten eligible live requests with a shared prefix, reused before expiry. Explicit cache storage is excluded, so Flash-Lite caching is disabled. The calculator cannot verify minimum lengths or actual cache hits. Standard text only, up to 100k input tokens. DeepSeek direct has two model families with two time bands each. Together is a separate host. Meterline's optional 20% applies last per the fictional brief.

Provider | Model | Input | Output | Hit | Write | Batch | Official source
--- | --- | --- | --- | --- | --- | --- | ---
OpenAI | GPT-6.3 Astra | 8 | 40 | 0.4 | 10 | 50% | https://developers.openai.com/api/docs/pricing
OpenAI | GPT-6.2 Sol | 2 | 10 | 0.1 | 2.5 | 50% | https://developers.openai.com/api/docs/pricing
OpenAI | GPT-6.1 Terra | 1 | 5 | 0.05 | 1.25 | 50% | https://developers.openai.com/api/docs/pricing
OpenAI | GPT-6 Luna | 0.1 | 0.5 | 0.01 | 0.125 | 50% | https://developers.openai.com/api/docs/pricing
Anthropic | Claude Fable 5.2 | 8 | 40 | 0.2 | 10 | 50% | https://platform.claude.com/docs/en/about-claude/pricing
Anthropic | Claude Opus 5.5 | 4 | 20 | 0.2 | 5 | 50% | https://platform.claude.com/docs/en/about-claude/pricing
Anthropic | Claude Sonnet 5.5 | 2 | 10 | 0.1 | 2.5 | 50% | https://platform.claude.com/docs/en/about-claude/pricing
Anthropic | Claude Haiku 5.5 | 0.1 | 0.5 | 0.01 | 0.125 | 50% | https://platform.claude.com/docs/en/about-claude/pricing
Google | Gemini 4 Carbon | 4 | 20 | 0.2 | 4 | 50% | https://aistudio.google.com/docs/pricing
Google | Gemini 4 Neon | 3 | 15 | 0.15 | 3 | 50% | https://aistudio.google.com/docs/pricing
Google | Gemini 4 Hydrogen | 1.5 | 7.5 | 0.075 | 1.5 | 50% | https://aistudio.google.com/docs/pricing
Google | Gemini 2.5 Flash-Lite | 0.1 | 0.4 | - | - | 50% | https://aistudio.google.com/docs/pricing
Mistral | Mistral Large 4 | 0.7 | 2.1 | 0.07 | 0.7 | 50% | https://docs.mistral.ai/inference/pricing
Mistral | Mistral Small 4 | 0.15 | 0.6 | - | - | 50% | https://docs.mistral.ai/inference/pricing
Mistral | Ministral 3B | 0.1 | 0.1 | - | - | 50% | https://docs.mistral.ai/inference/pricing
DeepSeek | V4 Pro · peak | 1.32 | 3.96 | 0.044 | 1.32 | - | https://api-docs.deepseek.com/quick_start/pricing
DeepSeek | V4 Pro · off-peak | 0.66 | 1.98 | 0.022 | 0.66 | - | https://api-docs.deepseek.com/quick_start/pricing
DeepSeek | V4.1 Flash · peak | 0.3 | 1.2 | 0.006 | 0.3 | - | https://api-docs.deepseek.com/quick_start/pricing
DeepSeek | V4.1 Flash · off-peak | 0.15 | 0.6 | 0.003 | 0.15 | - | https://api-docs.deepseek.com/quick_start/pricing
Together | Qwen4 Max | 1.5 | 4.5 | 0.075 | 1.5 | - | https://www.together.ai/pricing
Together | Qwen3.7 Plus | 0.32 | 1.28 | - | - | - | https://www.together.ai/pricing
Together | Qwen3.5 9B | 0.17 | 0.25 | - | - | - | https://www.together.ai/pricing
Together | DeepSeek V4.1 Flash 1017 | 0.3 | 1.2 | 0.006 | 0.3 | - | https://www.together.ai/pricing
