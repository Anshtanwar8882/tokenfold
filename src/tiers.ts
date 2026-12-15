import { tasks } from "./catalog.ts";
const profiles: Record<string, { tiers: string; note: string; url: string }> = {
  "GPT-6.3 Astra": {
    tiers: "333333",
    note: "Flagship for complex reasoning and code.",
    url: "https://developers.openai.com/api/docs/models",
  },
  "GPT-6.2 Sol": {
    tiers: "222322",
    note: "Everyday agent and coding work. Reserve the highest rating for code.",
    url: "https://developers.openai.com/api/docs/models",
  },
  "GPT-6.1 Terra": {
    tiers: "222121",
    note: "Writing and visual reasoning support summaries. Test deeper tool chains.",
    url: "https://developers.openai.com/api/docs/models",
  },
  "GPT-6 Luna": {
    tiers: "121111",
    note: "Focused high-volume tasks favor extraction.",
    url: "https://developers.openai.com/api/docs/models",
  },
  "Claude Fable 5.2": {
    tiers: "333333",
    note: "Demanding reasoning and long-running agents.",
    url: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  "Claude Opus 5.5": {
    tiers: "323333",
    note: "Agentic coding and knowledge work. Less direct evidence for extraction.",
    url: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  "Claude Sonnet 5.5": {
    tiers: "222222",
    note: "General speed and quality balance.",
    url: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  "Claude Haiku 5.5": {
    tiers: "121111",
    note: "Designed for classification and routing.",
    url: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  "Gemini 4 Carbon": {
    tiers: "333333",
    note: "Advanced reasoning, engineering and agent work.",
    url: "https://aistudio.google.com/docs/pricing",
  },
  "Gemini 4 Neon": {
    tiers: "323332",
    note: "Strong software and knowledge work. Prefer Carbon for long agent loops.",
    url: "https://aistudio.google.com/docs/pricing",
  },
  "Gemini 4 Hydrogen": {
    tiers: "222222",
    note: "Everyday code and agent use.",
    url: "https://aistudio.google.com/docs/pricing",
  },
  "Gemini 2.5 Flash-Lite": {
    tiers: "121111",
    note: "High-volume model. Treat complex reasoning as experimental.",
    url: "https://aistudio.google.com/docs/pricing",
  },
  "Mistral Large 4": {
    tiers: "222222",
    note: "General large model. Require workload evidence before a frontier rating.",
    url: "https://docs.mistral.ai/models",
  },
  "Mistral Small 4": {
    tiers: "222121",
    note: "Prefer compact general use over difficult code or long tool chains.",
    url: "https://docs.mistral.ai/models",
  },
  "Ministral 3B": {
    tiers: "111111",
    note: "Small footprint. Pilot only on narrow tasks.",
    url: "https://docs.mistral.ai/models",
  },
  "V4 Pro · peak": {
    tiers: "222322",
    note: "Strong coding candidate. Reasoning mode affects results.",
    url: "https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro",
  },
  "V4 Pro · off-peak": {
    tiers: "222322",
    note: "Strong coding candidate. Reasoning mode affects results.",
    url: "https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro",
  },
  "V4.1 Flash · peak": {
    tiers: "222222",
    note: "Agent improvements support routine tool use. Timing only changes cost.",
    url: "https://api-docs.deepseek.com/",
  },
  "V4.1 Flash · off-peak": {
    tiers: "222222",
    note: "Agent improvements support routine tool use. Timing only changes cost.",
    url: "https://api-docs.deepseek.com/",
  },
  "Qwen4 Max": {
    tiers: "322232",
    note: "High reasoning and comprehension target. Validate hosted behavior.",
    url: "https://www.alibabacloud.com/help/en/model-studio/text-generation-model/",
  },
  "Qwen3.7 Plus": {
    tiers: "222222",
    note: "General balance across tasks.",
    url: "https://www.alibabacloud.com/help/en/model-studio/text-generation-model/",
  },
  "Qwen3.5 9B": {
    tiers: "121111",
    note: "Compact model. Limit standard use to bounded extraction.",
    url: "https://huggingface.co/Qwen/Qwen3.5-9B",
  },
  "DeepSeek V4.1 Flash 1017": {
    tiers: "121111",
    note: "Older hosted variant with structured output support. Do not transfer newer agent ratings.",
    url: "https://docs.together.ai/docs/serverless-models",
  },
};
export const labels = ["", "Basic", "Standard", "Frontier"];
export function profile(name: string, task: string) {
  const item = profiles[name];
  const level = Number(item?.tiers[tasks.indexOf(task)]);
  if (!labels[level]) throw Error("Missing model tier");
  return { level, label: labels[level], note: item.note, url: item.url };
}
