import OpenAI from "openai";

export type YesNo = "YES" | "NO";

const SYSTEM_PROMPT =
  "You are one decision step in an automated workflow. Read the input and answer the question about it. " +
  "Reply with exactly one word: YES or NO. No punctuation, no explanation.";

function getClient() {
  // Created on demand so a missing key gives a clear error at run time, not at import time.
  return new OpenAI({
    baseURL: process.env.LLM_BASE_URL,
    apiKey: process.env.LLM_API_KEY,
    timeout: 30_000, // never wait forever
    maxRetries: 0, // retries are handled by Inngest, per step
  });
}

/** Asks the model a YES/NO question about the input. Throws if the answer is not YES or NO. */
export async function askYesNo(question: string, input: string): Promise<YesNo> {
  const res = await getClient().chat.completions.create({
    model: process.env.LLM_MODEL ?? "openrouter/free",
    temperature: 0,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `Question: ${question}\n\nInput:\n${input}` },
    ],
  });
  const text = (res.choices[0]?.message?.content ?? "").trim().toUpperCase();
  const match = text.match(/\b(YES|NO)\b/);
  if (!match) throw new Error(`The model did not answer YES or NO (it said: "${text.slice(0, 80)}")`);
  return match[1] as YesNo;
}
