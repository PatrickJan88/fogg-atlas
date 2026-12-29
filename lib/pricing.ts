// USD per million tokens, before discounts. Keep the references visible in Crew.
export const rates = {
  openrouter: {
    input: 0,
    output: 0,
    url: "https://openrouter.ai/docs/guides/routing/model-variants/free",
    basis: "Free models only",
  },
  deepseek: {
    input: 0.3,
    output: 1.2,
    url: "https://api-docs.deepseek.com/quick_start/pricing/",
    basis: "DeepSeek peak rates, uncached input",
  },
  mistral: {
    input: 0.15,
    output: 0.6,
    url: "https://docs.mistral.ai/inference/pricing",
    basis: "Mistral Small 4 rates for the latest Small alias",
  },
  kimi: {
    input: 3,
    output: 15,
    url: "https://platform.kimi.ai/docs/pricing/chat",
    basis: "Kimi K3 standard rates before cache fees",
  },
  grok: {
    input: 2,
    output: 6,
    url: "https://docs.grok.com/developers/pricing",
    basis: "Grok 4.7 short context rates",
  },
};
export const searchFees = {
  web: "$0.005 per web search call",
  x: "$0.005 per X post and $0.01 per profile retrieved",
};
export function estimate(
  provider: keyof typeof rates,
  content: string,
  output: number,
) {
  // Rough multilingual approximation plus space for the system instructions.
  const input = Math.ceil(new TextEncoder().encode(content).length / 3) + 220;
  const rate = rates[provider];
  return {
    input,
    output,
    usd: (input * rate.input + output * rate.output) / 1_000_000,
  };
}
