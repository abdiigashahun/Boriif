import { NextResponse, type NextRequest } from "next/server";
import { getDictionary } from "@/i18n";
import { aiChatRequestSchema } from "@/lib/support/schemas";
import {
  BORIIF_ASSISTANT_SYSTEM_PROMPT,
  buildFallbackAssistantReply,
  classifySupportQuestion,
} from "@/lib/support/knowledge";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { checkSlidingWindowMemory } from "@/lib/security/rate-limit";

const ipWindows = new Map<string, number[]>();

async function askGemini(
  apiKey: string,
  messages: { role: "user" | "assistant"; content: string }[]
): Promise<string | null> {
  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: BORIIF_ASSISTANT_SYSTEM_PROMPT }],
        },
        contents,
        generationConfig: {
          temperature: 0.5,
          maxOutputTokens: 600,
        },
      }),
    }
  );

  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  return reply || null;
}

async function askOpenAI(
  apiKey: string,
  messages: { role: "user" | "assistant"; content: string }[]
): Promise<string | null> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.5,
      max_tokens: 600,
      messages: [
        { role: "system", content: BORIIF_ASSISTANT_SYSTEM_PROMPT },
        ...messages,
      ],
    }),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const reply = data.choices?.[0]?.message?.content?.trim();
  return reply || null;
}

export async function POST(request: NextRequest) {
  const dict = getDictionary("om");

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const windowRes = checkSlidingWindowMemory(
    ipWindows.get(ip) ?? [],
    Date.now(),
    20,
    300
  );
  ipWindows.set(ip, windowRes.nextTimestamps);

  if (!windowRes.allowed) {
    return NextResponse.json(
      { error: dict.security.rateLimited },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: dict.common.errorTitle },
      { status: 400 }
    );
  }

  const parsed = aiChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? dict.common.errorTitle },
      { status: 400 }
    );
  }

  const sanitizedMessages = parsed.data.messages.map((m) => ({
    role: m.role,
    content: sanitizePlainText(m.content),
  }));

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openAiKey = process.env.OPENAI_API_KEY?.trim();

  let reply: string | null = null;
  if (geminiKey) {
    reply = await askGemini(geminiKey, sanitizedMessages);
  } else if (openAiKey) {
    reply = await askOpenAI(openAiKey, sanitizedMessages);
  }

  if (!reply) {
    const userMessages = sanitizedMessages.filter((m) => m.role === "user");
    const lastUserMessage = userMessages.at(-1)?.content ?? "";
    const hasPriorBoriifContext = userMessages
      .slice(0, -1)
      .some((m) => classifySupportQuestion(m.content) === "boriif");
    reply = buildFallbackAssistantReply(lastUserMessage, hasPriorBoriifContext);
  }

  return NextResponse.json({ reply });
}
