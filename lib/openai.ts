import OpenAI from "openai";

let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!client) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error(
        "OPENAI_API_KEY is not set. Copy .env.example to .env.local and add your key."
      );
    }
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}

/**
 * Sends a decision-node prompt to the LLM and forces a strict YES/NO answer.
 * Throws if the model cannot be coerced into one of the two allowed tokens,
 * so the caller (an Inngest step) can retry or surface the error.
 */
export async function askYesNo(prompt: string, context: string): Promise<"YES" | "NO"> {
  const openai = getClient();
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const completion = await openai.chat.completions.create({
    model,
    temperature: 0,
    max_tokens: 5,
    messages: [
      {
        role: "system",
        content:
          "You are a binary decision node in an automated workflow. " +
          "Given the user's input and a yes/no question, respond with " +
          "EXACTLY one word: YES or NO. No punctuation, no explanation, " +
          "no other words.",
      },
      {
        role: "user",
        content: `User input: "${context}"\n\nQuestion: "${prompt}"\n\nAnswer with exactly YES or NO.`,
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content?.trim().toUpperCase() ?? "";

  if (raw.startsWith("YES")) return "YES";
  if (raw.startsWith("NO")) return "NO";

  throw new Error(`Model returned a non-binary response: "${raw}"`);
}
