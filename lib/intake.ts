import { prisma } from "@/lib/db";
import { llm, SYNTH_MODEL, llmEnabled } from "@/lib/llm";
import type { Kind, Goal } from "@/lib/kinds";

const KINDS: Kind[] = ["silence", "conflict", "apology", "drift", "decision"];
const GOALS: Goal[] = ["reconnect", "apologize", "decide", "let_go"];

export type IntakeDraft = {
  /** Resolved against existing People; null when the agent wants to create a new one. */
  personId: string | null;
  personName: string;
  isNewPerson: boolean;
  relationshipGuess: string;
  title: string;
  description: string;
  kind: Kind;
  goal: Goal;
  /** ISO date (YYYY-MM-DD) the thing happened, resolved from relative language. */
  occurredOn: string | null;
  whenText: string | null;
  /** First-person note to store as the dated memory. */
  noteBody: string;
  confidence: number;
};

function buildPrompt(
  thought: string,
  people: { name: string; relationshipToUser: string }[],
  today: string,
): string {
  const roster =
    people.length > 0
      ? people.map((p) => `- ${p.name} (${p.relationshipToUser})`).join("\n")
      : "(none yet)";

  return `Today is ${today}. The user (Maya) just shared a raw thought about an
unresolved relationship. Turn it into a structured "tab" — one unfinished thread
she might want to close.

PEOPLE SHE ALREADY TRACKS (reuse the exact name if the thought is about one of them):
${roster}

HER THOUGHT:
"""
${thought}
"""

Decide:
- person_name: who this is about. Reuse an existing name verbatim if it matches; otherwise the new person's name (or a best guess like "my manager" if unnamed).
- is_new_person: true only if they are not already in the roster.
- relationship_guess: short relationship descriptor (e.g. "best friend", "coworker", "mom"). Use the existing one if known.
- title: a short lowercase first-person fragment naming the thread, like "she went quiet after my promotion" or "i owe him an apology". No period.
- description: 1-2 sentences, first person, describing what's unresolved.
- kind: one of ${KINDS.join(", ")}.
- goal: one of ${GOALS.join(", ")}.
- occurred_on: the date the event happened, as YYYY-MM-DD, resolving relative language ("yesterday", "last week", "on Tuesday") against today's date. Null if truly unknowable.
- when_text: the user's own words for when, if any (e.g. "yesterday", "at Christmas"). Null otherwise.
- note_body: a clean first-person diary version of the thought to remember, 1-3 sentences. Keep her voice.
- confidence: 0-1, how confident you are in this interpretation.

Return ONLY JSON:
{"person_name": str, "is_new_person": bool, "relationship_guess": str, "title": str, "description": str, "kind": str, "goal": str, "occurred_on": str|null, "when_text": str|null, "note_body": str, "confidence": number}`;
}

function coerceKind(v: unknown): Kind {
  const s = String(v ?? "").toLowerCase() as Kind;
  return KINDS.includes(s) ? s : "drift";
}
function coerceGoal(v: unknown): Goal {
  const s = String(v ?? "").toLowerCase() as Goal;
  return GOALS.includes(s) ? s : "reconnect";
}
function coerceDate(v: unknown): string | null {
  const s = String(v ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

/**
 * Interpret a free-form thought into a tab draft. The user shares what happened;
 * the agent decides the person, kind, goal, title, and when. Throws if the LLM
 * is unavailable so the caller can surface a clear message.
 */
export async function interpretThought(thought: string): Promise<IntakeDraft> {
  if (!llmEnabled()) {
    throw new Error("LLM_API_KEY is not set — the agent can't read your thought.");
  }
  const trimmed = thought.trim();
  if (!trimmed) throw new Error("Nothing to interpret.");

  const people = await prisma.person.findMany({
    select: { id: true, name: true, relationshipToUser: true },
  });
  const today = new Date().toISOString().slice(0, 10);

  const res = await llm.chat.completions.create({
    model: SYNTH_MODEL,
    temperature: 0.4,
    max_tokens: 500,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You convert messy human thoughts into one structured relational 'tab'. Return only valid JSON.",
      },
      { role: "user", content: buildPrompt(trimmed, people, today) },
    ],
  });

  const raw = res.choices[0]?.message?.content?.trim() ?? "{}";
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  const candidate = start >= 0 && end > start ? raw.slice(start, end + 1) : raw;

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    throw new Error("The agent couldn't structure that thought. Try rephrasing.");
  }

  const personName = String(parsed.person_name ?? "Someone").trim() || "Someone";
  const match = people.find(
    (p) => p.name.toLowerCase() === personName.toLowerCase(),
  );

  return {
    personId: match?.id ?? null,
    personName: match?.name ?? personName,
    isNewPerson: !match,
    relationshipGuess:
      match?.relationshipToUser ??
      String(parsed.relationship_guess ?? "someone in my life").trim(),
    title: String(parsed.title ?? "an unfinished thread").trim().replace(/\.$/, ""),
    description: String(parsed.description ?? "").trim(),
    kind: coerceKind(parsed.kind),
    goal: coerceGoal(parsed.goal),
    occurredOn: coerceDate(parsed.occurred_on),
    whenText:
      parsed.when_text == null ? null : String(parsed.when_text).trim() || null,
    noteBody: String(parsed.note_body ?? trimmed).trim(),
    confidence:
      typeof parsed.confidence === "number"
        ? Math.max(0, Math.min(1, parsed.confidence))
        : 0.7,
  };
}

// ---- Connection capture (from a recorded conversation) ----------------------

export type ConnectionDraft = {
  personId: string | null;
  personName: string; // "" when the transcript never names them
  isNewPerson: boolean;
  relationshipGuess: string;
  metAt: string;
  topics: string;
  hook: string;
  occurredOn: string; // today (the recording happened now)
  confidence: number;
  /** Fields the agent couldn't fill and should ask the user about. */
  missing: string[];
};

function buildConnectionPrompt(
  transcript: string,
  people: { name: string; relationshipToUser: string }[],
  today: string,
): string {
  const roster =
    people.length > 0
      ? people.map((p) => `- ${p.name} (${p.relationshipToUser})`).join("\n")
      : "(none yet)";

  return `Today is ${today}. Below is Maya's recording from today — raw
speech-to-text (mixed speakers, no labels). She may have talked with SEVERAL
different people over the course of the day. Identify EACH distinct person she
met and summarize each one separately so she can follow up.

PEOPLE SHE ALREADY KNOWS (reuse the exact name if a conversation is with one of them):
${roster}

TRANSCRIPT:
"""
${transcript}
"""

For EACH distinct person, give:
- person_name: their name if stated or clearly inferable; otherwise null. Do NOT invent a name.
- relationship_guess: short descriptor if hinted (e.g. "founder", "researcher", "recruiter"); else "someone I just met".
- met_at: where/which event, if mentioned; else null.
- topics: a concise first-person summary of what they talked about (1-3 sentences), in Maya's voice. This becomes the memory she'll follow up on.
- hook: any follow-up intent (e.g. "send the docs", "grab coffee"); else null.
- confidence: 0-1.

If the transcript clearly covers only one person, return one item. If you truly
can't find any distinct person, return an empty array.

Return ONLY JSON:
{"connections": [ {"person_name": str|null, "relationship_guess": str, "met_at": str|null, "topics": str, "hook": str|null, "confidence": number} ]}`;
}

/**
 * Interpret a day's recording into ALL the distinct people Maya met. The user
 * just records; the agent splits it into a list of connection drafts. Anything
 * it can't determine (often a name) lands in `missing` so the UI can ask.
 */
export async function interpretConnections(
  transcript: string,
): Promise<ConnectionDraft[]> {
  if (!llmEnabled()) {
    throw new Error("LLM_API_KEY is not set — the agent can't read the recording.");
  }
  const trimmed = transcript.trim();
  if (!trimmed) throw new Error("Nothing was recorded.");

  const people = await prisma.person.findMany({
    select: { id: true, name: true, relationshipToUser: true },
  });
  const today = new Date().toISOString().slice(0, 10);

  const res = await llm.chat.completions.create({
    model: SYNTH_MODEL,
    temperature: 0.3,
    max_tokens: 1200,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You split a day's recording into each distinct new contact Maya met. Return only valid JSON. Never invent a name that wasn't said.",
      },
      { role: "user", content: buildConnectionPrompt(trimmed, people, today) },
    ],
  });

  const raw = res.choices[0]?.message?.content?.trim() ?? "{}";
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  const candidate = start >= 0 && end > start ? raw.slice(start, end + 1) : raw;

  let parsed: { connections?: Record<string, unknown>[] };
  try {
    parsed = JSON.parse(candidate) as { connections?: Record<string, unknown>[] };
  } catch {
    throw new Error("Couldn't make sense of the recording. Try again.");
  }

  const list = Array.isArray(parsed.connections) ? parsed.connections : [];
  const str = (v: unknown) => (v == null ? "" : String(v).trim());

  return list.map((item) => {
    const rawName =
      item.person_name == null ? "" : String(item.person_name).trim();
    const match = rawName
      ? people.find((p) => p.name.toLowerCase() === rawName.toLowerCase())
      : undefined;
    const missing: string[] = [];
    if (!rawName) missing.push("name");

    return {
      personId: match?.id ?? null,
      personName: match?.name ?? rawName,
      isNewPerson: !match,
      relationshipGuess:
        match?.relationshipToUser ||
        str(item.relationship_guess) ||
        "someone I just met",
      metAt: str(item.met_at),
      topics: str(item.topics) || trimmed,
      hook: str(item.hook),
      occurredOn: today,
      confidence:
        typeof item.confidence === "number"
          ? Math.max(0, Math.min(1, item.confidence))
          : 0.7,
      missing,
    };
  });
}
