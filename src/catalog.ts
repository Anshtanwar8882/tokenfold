export const sources = {
  OpenAI: "https://developers.openai.com/api/docs/pricing",
  Anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
  Google: "https://aistudio.google.com/docs/pricing",
  Mistral: "https://docs.mistral.ai/inference/pricing",
  DeepSeek: "https://api-docs.deepseek.com/quick_start/pricing",
  Together: "https://www.together.ai/pricing",
};
export type Provider = keyof typeof sources;
export const providers = Object.keys(sources) as Provider[];
function rate(
  provider: Provider,
  name: string,
  input: number,
  output: number,
  hit: number | null,
  batch = true,
  write = input,
) {
  return { provider, name, input, output, hit, batch, write };
}
export const catalog = [
  rate("OpenAI", "GPT-6.3 Astra", 8, 40, 0.4, true, 10),
  rate("OpenAI", "GPT-6.2 Sol", 2, 10, 0.1, true, 2.5),
  rate("OpenAI", "GPT-6.1 Terra", 1, 5, 0.05, true, 1.25),
  rate("OpenAI", "GPT-6 Luna", 0.1, 0.5, 0.01, true, 0.125),
  rate("Anthropic", "Claude Fable 5.2", 8, 40, 0.2, true, 10),
  rate("Anthropic", "Claude Opus 5.5", 4, 20, 0.2, true, 5),
  rate("Anthropic", "Claude Sonnet 5.5", 2, 10, 0.1, true, 2.5),
  rate("Anthropic", "Claude Haiku 5.5", 0.1, 0.5, 0.01, true, 0.125),
  rate("Google", "Gemini 4 Carbon", 4, 20, 0.2),
  rate("Google", "Gemini 4 Neon", 3, 15, 0.15),
  rate("Google", "Gemini 4 Hydrogen", 1.5, 7.5, 0.075),
  rate("Google", "Gemini 2.5 Flash-Lite", 0.1, 0.4, null),
  rate("Mistral", "Mistral Large 4", 0.7, 2.1, 0.07),
  rate("Mistral", "Mistral Small 4", 0.15, 0.6, null),
  rate("Mistral", "Ministral 3B", 0.1, 0.1, null),
  rate("DeepSeek", "V4 Pro · peak", 1.32, 3.96, 0.044, false),
  rate("DeepSeek", "V4 Pro · off-peak", 0.66, 1.98, 0.022, false),
  rate("DeepSeek", "V4.1 Flash · peak", 0.3, 1.2, 0.006, false),
  rate("DeepSeek", "V4.1 Flash · off-peak", 0.15, 0.6, 0.003, false),
  rate("Together", "Qwen4 Max", 1.5, 4.5, 0.075, false),
  rate("Together", "Qwen3.7 Plus", 0.32, 1.28, null, false),
  rate("Together", "Qwen3.5 9B", 0.17, 0.25, null, false),
  rate("Together", "DeepSeek V4.1 Flash 1017", 0.3, 1.2, 0.006, false),
];
export const tasks = [
  "Chat",
  "Classification / extraction",
  "Summarisation",
  "Code generation",
  "RAG / Q&A",
  "Agentic / multi-step",
];
export const qualities = [
  "Must stay frontier",
  "Good enough is fine",
  "Cheapest that works",
];
export function lookup(name: string) {
  const model = catalog.find((m) => m.name === name);
  if (!model) throw Error("Unknown model");
  return model;
}
