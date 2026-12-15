# Task-specific screening • 15 December 2026

1 = Basic, 2 = Standard, 3 = Frontier. Each row links to the evidence used across its six tasks. The scores are engineering judgments based on provider positioning, size and documented capabilities. Providers do not certify these grades. Cross-provider results depend on prompt, language, reasoning mode and model version. Use held-out examples before migration.

Model | Chat | Extraction | Summary | Code | RAG | Agent | Rationale
---|---|---|---|---|---|---|---
[GPT-6.3 Astra](https://developers.openai.com/api/docs/models) | 3 | 3 | 3 | 3 | 3 | 3 | Flagship for complex reasoning and code.
[GPT-6.2 Sol](https://developers.openai.com/api/docs/models) | 2 | 2 | 2 | 3 | 2 | 2 | Everyday agent and coding work. Reserve the highest rating for code.
[GPT-6.1 Terra](https://developers.openai.com/api/docs/models) | 2 | 2 | 2 | 1 | 2 | 1 | Writing and visual reasoning support summaries. Test deeper tool chains.
[GPT-6 Luna](https://developers.openai.com/api/docs/models) | 1 | 2 | 1 | 1 | 1 | 1 | Focused high-volume tasks favor extraction.
[Claude Fable 5.2](https://platform.claude.com/docs/en/about-claude/pricing) | 3 | 3 | 3 | 3 | 3 | 3 | Demanding reasoning and long-running agents.
[Claude Opus 5.5](https://platform.claude.com/docs/en/about-claude/pricing) | 3 | 2 | 3 | 3 | 3 | 3 | Agentic coding and knowledge work. Less direct evidence for extraction.
[Claude Sonnet 5.5](https://platform.claude.com/docs/en/about-claude/pricing) | 2 | 2 | 2 | 2 | 2 | 2 | General speed and quality balance.
[Claude Haiku 5.5](https://platform.claude.com/docs/en/about-claude/pricing) | 1 | 2 | 1 | 1 | 1 | 1 | Designed for classification and routing.
[Gemini 4 Carbon](https://aistudio.google.com/docs/pricing) | 3 | 3 | 3 | 3 | 3 | 3 | Advanced reasoning, engineering and agent work.
[Gemini 4 Neon](https://aistudio.google.com/docs/pricing) | 3 | 2 | 3 | 3 | 3 | 2 | Strong software and knowledge work. Prefer Carbon for long agent loops.
[Gemini 4 Hydrogen](https://aistudio.google.com/docs/pricing) | 2 | 2 | 2 | 2 | 2 | 2 | Everyday code and agent use.
[Gemini 2.5 Flash-Lite](https://aistudio.google.com/docs/pricing) | 1 | 2 | 1 | 1 | 1 | 1 | High-volume model. Treat complex reasoning as experimental.
[Mistral Large 4](https://docs.mistral.ai/models) | 2 | 2 | 2 | 2 | 2 | 2 | General large model. Require workload evidence before a frontier rating.
[Mistral Small 4](https://docs.mistral.ai/models) | 2 | 2 | 2 | 1 | 2 | 1 | Prefer compact general use over difficult code or long tool chains.
[Ministral 3B](https://docs.mistral.ai/models) | 1 | 1 | 1 | 1 | 1 | 1 | Small footprint. Pilot only on narrow tasks.
[V4 Pro · peak](https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro) | 2 | 2 | 2 | 3 | 2 | 2 | Strong coding candidate. Reasoning mode affects results.
[V4 Pro · off-peak](https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro) | 2 | 2 | 2 | 3 | 2 | 2 | Strong coding candidate. Reasoning mode affects results.
[V4.1 Flash · peak](https://api-docs.deepseek.com/) | 2 | 2 | 2 | 2 | 2 | 2 | Agent improvements support routine tool use. Timing only changes cost.
[V4.1 Flash · off-peak](https://api-docs.deepseek.com/) | 2 | 2 | 2 | 2 | 2 | 2 | Agent improvements support routine tool use. Timing only changes cost.
[Qwen4 Max](https://www.alibabacloud.com/help/en/model-studio/text-generation-model/) | 3 | 2 | 2 | 2 | 3 | 2 | High reasoning and comprehension target. Validate hosted behavior.
[Qwen3.7 Plus](https://www.alibabacloud.com/help/en/model-studio/text-generation-model/) | 2 | 2 | 2 | 2 | 2 | 2 | General balance across tasks.
[Qwen3.5 9B](https://huggingface.co/Qwen/Qwen3.5-9B) | 1 | 2 | 1 | 1 | 1 | 1 | Compact model. Limit standard use to bounded extraction.
[DeepSeek V4.1 Flash 1017](https://docs.together.ai/docs/serverless-models) | 1 | 2 | 1 | 1 | 1 | 1 | Older hosted variant with structured output support. Do not transfer newer agent ratings.

For full switches, require 3 for frontier, 2 for good enough, 1 for cheapest. Only test a smaller model below standard for independently identifiable routine cases. Keep frontier strict. Default easy shares are hypotheses, highest for repetitive tagging and lowest for multi-step tasks where early errors propagate. Set to zero without a reliable rule. Split by known task metadata before dispatch. Assume equal average tokens per request, no classifier charge, retries or migration costs. The calculator simulates this split and never sends prompts.

Recheck factual support on RAG answers, label accuracy for extraction, factual coverage for summaries, regression tests for code, completion of agent tool sequences and human preference for chat. If quality falls short, reject the change regardless of savings.
