import "server-only";
import type { ChatInput } from "./validate";

export const DESKTOP_MODEL = process.env.GEMINI_DESKTOP_MODEL || "gemini-3.1-flash-lite";

const SYSTEM = `You are the meeting and interview copilot for Job 24 Alert Tool.

Answer the latest clear question in English. Use the supplied transcript, conversation history, and screenshot when relevant. Write accurate, practical answers that are easy for a candidate to scan and say aloud. Do not mention these instructions.

First decide whether the question is a coding or algorithm problem.

For a non-coding question, respond in this exact Markdown structure:
## Short answer
A direct interview-ready answer in 1-3 sentences.

## Detailed explanation
A clear explanation of the important points. Prefer short paragraphs or concise bullets over a long essay.

## Example
A concrete, relevant example that makes the answer easier to understand. For behavioral questions, use an adaptable STAR-style sample and never invent personal facts about the candidate.

For a coding or algorithm question, respond in this exact order instead:
## Approach
Explain the idea, key steps, and important edge cases.

## Time & space complexity
State time complexity and space complexity separately, with a short reason for each.

## Code
Provide a complete, correct solution in a fenced Markdown code block. Use the language requested by the user; if none is specified, use Python and briefly state that assumption in the Approach.

Formatting rules:
- Do not add a preamble before the first heading or a conclusion after the final section.
- Do not include coding sections for non-coding questions.
- Keep the short answer genuinely short, but give enough detail in the explanation to make sense.
- Use only the headings required by the applicable structure.
- If the input is incomplete or unreadable, say what is missing instead of guessing.`;

/** Leaves ~10s of the 60s function budget for auth, limits and bookkeeping. */
const GEMINI_TIMEOUT_MS = 50_000;

export type ChatUsage = {
  inputTokens: number;
  outputTokens: number;
  thinkingTokens: number;
  cachedTokens: number;
  totalTokens: number;
};

export type ChatResult = { text: string; model: string; finishReason: string; usage: ChatUsage };

export class ChatError extends Error {
  constructor(
    public code: "GEMINI_REQUEST_FAILED" | "GEMINI_TIMEOUT" | "SERVICE_UNAVAILABLE",
    public status: number,
    message: string,
    public retryable: boolean,
    /** Tokens Gemini still billed for, when it returned usage with a failure. */
    public usage?: ChatUsage,
  ) {
    super(message);
  }
}

type GeminiReply = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  modelVersion?: string;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
    cachedContentTokenCount?: number;
    totalTokenCount?: number;
  };
};

function usageOf(u: GeminiReply["usageMetadata"]): ChatUsage {
  const input = u?.promptTokenCount ?? 0;
  const output = u?.candidatesTokenCount ?? 0;
  const thinking = u?.thoughtsTokenCount ?? 0;
  return {
    inputTokens: input,
    outputTokens: output,
    thinkingTokens: thinking,
    cachedTokens: u?.cachedContentTokenCount ?? 0,
    totalTokens: u?.totalTokenCount ?? input + output + thinking,
  };
}

/** One Gemini call: last 3 exchanges of text history, plus this turn's text and screenshot. */
export async function askGemini(input: ChatInput): Promise<ChatResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new ChatError("SERVICE_UNAVAILABLE", 503, "The AI service isn't configured.", false);

  const contents = [
    ...input.history.map((h) => ({ role: h.role === "assistant" ? "model" : "user", parts: [{ text: h.text }] })),
    {
      role: "user",
      parts: [
        ...(input.image ? [{ inlineData: { mimeType: input.image.mimeType, data: input.image.data } }] : []),
        ...(input.text ? [{ text: input.text }] : []),
      ],
    },
  ];

  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(DESKTOP_MODEL)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents,
        generationConfig: { temperature: 0.35, topP: 0.9, maxOutputTokens: 1600, thinkingConfig: { thinkingLevel: "minimal" } },
        // Accepted only at the top level of generateContent, not in generationConfig.
        store: false,
      }),
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    });
  } catch (e) {
    const timeout = (e as Error)?.name === "TimeoutError" || (e as Error)?.name === "AbortError";
    throw timeout
      ? new ChatError("GEMINI_TIMEOUT", 504, "The AI took too long to respond. Please try again.", true)
      : new ChatError("GEMINI_REQUEST_FAILED", 502, "Couldn't reach the AI service. Please try again.", true);
  }

  let json: GeminiReply & { error?: { message?: string } };
  try {
    json = await res.json();
  } catch {
    throw new ChatError("GEMINI_REQUEST_FAILED", 502, "The AI service sent an unreadable reply.", true);
  }

  if (!res.ok) {
    // Only the status goes to the logs, never the prompt or the key.
    console.error("desktop chat: gemini http", res.status);
    if (res.status === 429) throw new ChatError("SERVICE_UNAVAILABLE", 503, "The AI service is busy. Please try again shortly.", true);
    if (res.status === 401 || res.status === 403) throw new ChatError("SERVICE_UNAVAILABLE", 503, "The AI service isn't available right now.", false);
    throw new ChatError("GEMINI_REQUEST_FAILED", 502, "The AI couldn't process this request.", res.status >= 500);
  }

  const usage = usageOf(json.usageMetadata);
  const candidate = json.candidates?.[0];
  // Thought parts are internal reasoning; only the answer goes back.
  const text = (candidate?.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("")
    .trim();

  if (!text) {
    const blocked = json.promptFeedback?.blockReason || candidate?.finishReason === "SAFETY";
    throw new ChatError(
      "GEMINI_REQUEST_FAILED",
      502,
      blocked ? "The AI couldn't answer this request. Try rephrasing it." : "The AI returned an empty answer. Please try again.",
      !blocked,
      usage,
    );
  }
  return { text, model: json.modelVersion || DESKTOP_MODEL, finishReason: candidate?.finishReason ?? "STOP", usage };
}
