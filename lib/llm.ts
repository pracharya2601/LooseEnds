import OpenAI from "openai";

// OpenAI-compatible client — works with OpenAI or Nebius by swapping LLM_BASE_URL.
export const llm = new OpenAI({
  apiKey: process.env.LLM_API_KEY ?? "",
  baseURL: process.env.LLM_BASE_URL || "https://api.openai.com/v1",
});

export const VOICE_MODEL = process.env.LLM_MODEL || "gpt-4.1-mini";
export const SYNTH_MODEL = process.env.LLM_SYNTHESIS_MODEL || VOICE_MODEL;

export function llmEnabled(): boolean {
  return !!process.env.LLM_API_KEY;
}
