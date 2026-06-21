import { prisma } from "@/lib/db";
import { llm, SYNTH_MODEL, llmEnabled } from "@/lib/llm";
import { recallMemories } from "@/lib/hydra";
import { recentMemoryTexts } from "@/lib/entries";

export type FollowUp = {
  message: string;
  timing: string;
  source: "hydra" | "postgres";
  memoryCount: number;
};

/**
 * Draft a follow-up message for a "connect" tab. Recalls what was talked about
 * (HydraDB → Postgres fallback) and writes a short, warm note that references
 * specifics so the other person remembers who you are. One LLM call — no
 * Committee theater needed here.
 */
export async function draftFollowUp(tabId: string): Promise<FollowUp> {
  if (!llmEnabled()) {
    throw new Error("LLM_API_KEY is not set — can't draft a follow-up.");
  }

  const tab = await prisma.tab.findUnique({
    where: { id: tabId },
    include: { person: true },
  });
  if (!tab) throw new Error("Tab not found");
  const person = tab.person;

  // Always include this person's own notes (guaranteed on-topic), then enrich
  // with HydraDB's semantic recall. Dedupe and cap.
  const own = await recentMemoryTexts(person.id, person.name, 6);
  const query = `Met ${person.name}. ${person.summary} ${tab.description}`;
  const recalled = (await recallMemories(query, 6)).map((m) => m.text);
  const source: "hydra" | "postgres" = recalled.length > 0 ? "hydra" : "postgres";
  const memories = [...new Set([...own, ...recalled])].slice(0, 8);

  const context = `WHO THEY ARE
Name: ${person.name}
How Maya knows them: ${person.relationshipToUser}
Notes: ${person.summary || "(none)"} ${person.notes || ""}

WHAT TO FOLLOW UP ON
${tab.description}

WHAT MAYA REMEMBERS (cite specifics so they recognize her):
${memories.length ? memories.map((m, i) => `${i + 1}. ${m}`).join("\n") : "(nothing specific recorded)"}`;

  const res = await llm.chat.completions.create({
    model: SYNTH_MODEL,
    temperature: 0.7,
    max_tokens: 400,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You help the user write a short follow-up message to someone they recently met. The goal: jog the other person's memory by naming something specific they actually talked about, then propose staying in touch. Warm, plainspoken, human. No therapy-speak, no flattery, no exclamation overload. 2-4 sentences. Return only valid JSON.",
      },
      {
        role: "user",
        content: `${context}\n\nWrite the message Maya could send. Return JSON: { "message": string, "timing": string }. "timing" is a short nudge like "send within 48 hours while it's fresh".`,
      },
    ],
  });

  const raw = res.choices[0]?.message?.content?.trim() ?? "{}";
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  const candidate = start >= 0 && end > start ? raw.slice(start, end + 1) : raw;

  let message = "";
  let timing = "send within 48 hours while it's fresh";
  try {
    const parsed = JSON.parse(candidate) as {
      message?: string;
      timing?: string;
    };
    message = (parsed.message ?? "").trim();
    if (parsed.timing) timing = parsed.timing.trim();
  } catch {
    message = raw;
  }

  return { message, timing, source, memoryCount: memories.length };
}
