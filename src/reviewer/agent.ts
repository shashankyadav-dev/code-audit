import { GoogleGenAI } from "@google/genai";
import "dotenv/config";
import { ZodError } from "zod";

import { buildReviewPrompt } from "./prompts.js";
import { ReviewSchema, type ReviewResult } from "./schema.js";

const DEFAULT_MODEL = "gemini-3.8-flash";
const REQUEST_TIMEOUT_MS = 60_000;

export function redactSecrets(text: string): string {
  let redacted = text;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
    redacted = redacted.split(apiKey).join("[REDACTED]");
  }

  const patterns: RegExp[] = [
    /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
    /\bAKIA[0-9A-Z]{16}\b/g,
    /\bAIza[0-9A-Za-z\-_]{20,}\b/g,
    /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g,
    /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
    /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g,
    /\bsk-[A-Za-z0-9]{20,}\b/g,
    /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
    /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9._-]+\.[A-Za-z0-9._-]+\b/g,
    /((?:api[_-]?key|secret|password|passwd|token|authorization)\s*[:=]\s*["']?)([^\s"']+)/gi,
  ];

  for (const pattern of patterns) {
    redacted = redacted.replace(pattern, (match, prefix?: string) => {
      if (typeof prefix === "string" && match.startsWith(prefix)) {
        return `${prefix}[REDACTED]`;
      }

      return "[REDACTED]";
    });
  }

  return redacted;
}

function getGeminiClient(): { ai: GoogleGenAI; model: string } {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in .env");
  }

  return {
    ai: new GoogleGenAI({ apiKey }),
    model: process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL,
  };
}

function parseReviewJson(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new Error("Gemini returned invalid JSON");
  }
}

export async function reviewCode(
  diff: string,
  context: string,
  auditTask: string,
  repositoryRules: string
): Promise<ReviewResult> {
  const { ai, model } = getGeminiClient();
  const prompt = buildReviewPrompt(
    redactSecrets(diff),
    redactSecrets(context),
    auditTask,
    redactSecrets(repositoryRules)
  );

  let responseText: string | undefined;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        abortSignal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        httpOptions: {
          timeout: REQUEST_TIMEOUT_MS,
        },
      },
    });

    responseText = response.text;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" ||
        error.name === "AbortError" ||
        /timed? ?out/i.test(error.message))
    ) {
      throw new Error("Gemini API request timed out");
    }

    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Gemini API request failed: ${message}`);
  }

  if (!responseText?.trim()) {
    throw new Error("Gemini returned an empty response");
  }

  const parsedResponse = parseReviewJson(responseText);

  try {
    return ReviewSchema.parse(parsedResponse);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new Error("Gemini returned an invalid review response");
    }

    throw error;
  }
}
