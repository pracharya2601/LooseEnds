import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { llm, VOICE_MODEL, SYNTH_MODEL, llmEnabled } from "@/lib/llm";
import { recallMemories } from "@/lib/hydra";
import { recentMemoryTexts } from "@/lib/entries";
import { recordAgentEvent } from "@/lib/activity";
import {
  VOICES,
  SYNTHESIS_PROMPT,
  buildContextBlock,
  voiceSystemPrompt,
  type VoiceKey,
} from "@/lib/prompts";

export const runtime = "nodejs";

const STAGGER_MS = 550;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Synthesis = {
  perspective: string;
  draft_message: string;
  next_action: string;
};

async function voiceReflection(
  role: string,
  contextBlock: string,
): Promise<string> {
  const res = await llm.chat.completions.create({
    model: VOICE_MODEL,
    temperature: 0.7,
    max_tokens: 220,
    messages: [
      { role: "system", content: voiceSystemPrompt(role) },
      {
        role: "user",
        content: `${contextBlock}\n\nOffer your reflection now. 2-3 sentences.`,
      },
    ],
  });
  return res.choices[0]?.message?.content?.trim() ?? "";
}

async function synthesize(
  contextBlock: string,
  reflections: Record<VoiceKey, string>,
): Promise<Synthesis> {
  const joined = VOICES.map(
    (v) => `${v.label}: ${reflections[v.key]}`,
  ).join("\n\n");

  const res = await llm.chat.completions.create({
    model: SYNTH_MODEL,
    temperature: 0.7,
    max_tokens: 600,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You synthesize the user's Committee into a single grounded response. Return only valid JSON.",
      },
      {
        role: "user",
        content: `${contextBlock}\n\nThe four reflections from the Committee:\n\n${joined}\n\n${SYNTHESIS_PROMPT}`,
      },
    ],
  });

  const raw = res.choices[0]?.message?.content?.trim() ?? "{}";
  // Be defensive: some models wrap JSON in fences or emit stray prose around it.
  const fenced = raw.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = fenced.indexOf("{");
  const end = fenced.lastIndexOf("}");
  const candidate = start >= 0 && end > start ? fenced.slice(start, end + 1) : fenced;

  try {
    const parsed = JSON.parse(candidate) as Partial<Synthesis>;
    return {
      perspective: parsed.perspective ?? "",
      draft_message: parsed.draft_message ?? "",
      next_action: parsed.next_action ?? "",
    };
  } catch {
    // Never let a malformed synthesis kill the flow — degrade to raw text.
    return { perspective: fenced, draft_message: "", next_action: "" };
  }
}

export async function POST(req: NextRequest) {
  const { tabId, extra } = (await req.json().catch(() => ({}))) as {
    tabId?: string;
    extra?: string;
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));

      const startedAt = Date.now();
      try {
        if (!tabId) throw new Error("Missing tabId");
        if (!llmEnabled())
          throw new Error(
            "LLM_API_KEY is not set — add it to .env to hear the Committee.",
          );

        const tab = await prisma.tab.findUnique({
          where: { id: tabId },
          include: { person: true },
        });
        if (!tab) throw new Error("Tab not found");

        const person = tab.person;

        // 1) Retrieve memory: HydraDB first, Postgres fallback.
        const query = `${tab.title}. ${tab.description} Person: ${person.name} (${person.relationshipToUser}).`;
        let memories = (await recallMemories(query, 8)).map((m) => m.text);
        let source: "hydra" | "postgres" = "hydra";
        if (memories.length === 0) {
          memories = await recentMemoryTexts(person.id, person.name, 10);
          source = "postgres";
        }

        const priorTabs = await prisma.tab.findMany({
          where: {
            personId: person.id,
            status: { in: ["closed", "released"] },
          },
          orderBy: { closedAt: "desc" },
          take: 5,
        });

        const baseContext = buildContextBlock({
          person,
          tab,
          memories,
          priorTabs: priorTabs.map((p) => ({
            title: p.title,
            outcomeNote: p.outcomeNote,
            closedAt: p.closedAt,
            status: p.status,
          })),
        });

        // Optional context the user typed right before asking the Committee.
        const extraTrimmed = extra?.trim();
        const contextBlock = extraTrimmed
          ? `${baseContext}\n\nWHAT MAYA ADDED JUST NOW (most current — weigh it heavily):\n${extraTrimmed}`
          : baseContext;

        send({
          type: "context",
          memoryCount: memories.length,
          source,
        });

        // 2) Fire all four voices in parallel; reveal in order, staggered.
        const pending = new Map<VoiceKey, Promise<string>>();
        for (const v of VOICES) {
          pending.set(v.key, voiceReflection(v.role, contextBlock));
        }

        const reflections = {} as Record<VoiceKey, string>;
        for (const v of VOICES) {
          const text = await pending.get(v.key)!;
          reflections[v.key] = text;
          send({ type: "voice", key: v.key, text });
          await sleep(STAGGER_MS);
        }

        // 3) Synthesize.
        const synthesis = await synthesize(contextBlock, reflections);
        send({ type: "synthesis", ...synthesis });
        send({ type: "done" });

        // 4) Record what the agent did — provenance + the dates it surfaced.
        const elapsedMs = Date.now() - startedAt;
        const citedDates = Array.from(
          new Set(
            VOICES.flatMap((v) =>
              (reflections[v.key].match(
                /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:st|nd|rd|th)?\b/g,
              ) ?? []),
            ),
          ),
        );
        await recordAgentEvent({
          kind: "deliberation",
          summary: `The Committee deliberated on "${tab.title}" — recalled ${memories.length} ${
            memories.length === 1 ? "memory" : "memories"
          } from ${source === "hydra" ? "HydraDB" : "Postgres"}${
            citedDates.length ? `, cited ${citedDates.join(", ")}` : ""
          }`,
          tabId: tab.id,
          personName: person.name,
          detail: {
            source,
            memoryCount: memories.length,
            citedDates,
            elapsedMs,
            voices: reflections,
            synthesis,
          },
        });
      } catch (err) {
        send({
          type: "error",
          message: err instanceof Error ? err.message : "Something went wrong.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
