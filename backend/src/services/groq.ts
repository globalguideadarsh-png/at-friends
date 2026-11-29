import { Env } from "../types";

export const SUPPORTED_LANGUAGES: Record<string, { name: string; scriptRule: string }> = {
  hi: { name: "Hindi", scriptRule: "Write in formal Sarkari Hindi using Devanagari script." },
  en: { name: "English", scriptRule: "Write in formal Official Indian English." },
  mr: { name: "Marathi", scriptRule: "Write in formal Sarkari Marathi using Devanagari script." },
  bn: { name: "Bengali", scriptRule: "Write in formal Official Bengali using Bengali script." },
  gu: { name: "Gujarati", scriptRule: "Write in formal Official Gujarati using Gujarati script." },
  ta: { name: "Tamil", scriptRule: "Write in formal Official Tamil using Tamil script." },
  te: { name: "Telugu", scriptRule: "Write in formal Official Telugu using Telugu script." },
  kn: { name: "Kannada", scriptRule: "Write in formal Official Kannada using Kannada script." },
  ml: { name: "Malayalam", scriptRule: "Write in formal Official Malayalam using Malayalam script." },
  pa: { name: "Punjabi", scriptRule: "Write in formal Official Punjabi using Gurmukhi script." },
  or: { name: "Odia", scriptRule: "Write in formal Official Odia using Odia script." },
  ur: { name: "Urdu", scriptRule: "Write in formal Official Urdu using Nastaliq/Urdu script." }
};

export async function generateLegalDraft(
  env: Env,
  templatePrompt: string,
  languageCode: string,
  validatedFields: Record<string, string>
): Promise<{ content: string; promptTokens: number; completionTokens: number }> {
  const langInfo = SUPPORTED_LANGUAGES[languageCode] || SUPPORTED_LANGUAGES.hi;

  const systemPrompt = `You are an expert Indian Government & Legal Document Drafter for "AT Friends".
LANGUAGE RULE: ${langInfo.scriptRule}

STRICT LEGAL & FACTUAL SAFEGUARDS (MANDATORY):
1. NEVER invent, guess, or fabricate IPC, BNS, CrPC, BNSS, CPC, or statutory section numbers unless explicitly provided by the user.
2. NEVER invent court judgments, case numbers, FIR/NCR numbers, dates, witness names, or evidence.
3. Use ONLY the facts provided in USER DETAILS below. If a mandatory detail (such as date, reference number, or address) is missing, insert a clear bracket placeholder like [दिनांक भरें / FILL DATE] or [विवरण भरें / FILL DETAIL].
4. Format as a clean, print-ready formal Indian application or legal draft with proper salutation, subject line, body paragraphs, and sign-off block.
5. Output ONLY the final document text. Do NOT include chat greetings, explanations, or markdown symbols like ***, ###, or backticks.`;

  const formattedInputs = Object.entries(validatedFields)
    .map(([key, val]) => `- ${key}: ${val || "[Not Provided]"}`)
    .join("\n");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `TEMPLATE INSTRUCTION:\n${templatePrompt}\n\nUSER DETAILS:\n${formattedInputs}`
          }
        ],
        temperature: 0.3,
        max_tokens: 1800
      })
    });

    const data = await response.json<any>();
    if (!response.ok) {
      throw new Error(data?.error?.message || `AI service error (${response.status})`);
    }

    const rawContent: string = data?.choices?.[0]?.message?.content || "";
    const cleanedContent = rawContent
      .replace(/^```[\s\S]*?\n/, "")
      .replace(/```$/g, "")
      .replace(/\*\*/g, "")
      .trim();

    if (cleanedContent.length < 40) {
      throw new Error("Generated draft was incomplete. Please try again.");
    }

    return {
      content: cleanedContent,
      promptTokens: data?.usage?.prompt_tokens || 0,
      completionTokens: data?.usage?.completion_tokens || 0
    };
  } finally {
    clearTimeout(timeout);
  }
      }
