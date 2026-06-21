---
name: looseends-committee
description: Use for the Committee — the LLM voices, synthesis, HydraDB memory retrieval/tuning, the SSE deliberate route, and the streaming ReflectionView. Trigger for app/api/deliberate, lib/prompts.ts, lib/llm.ts, lib/hydra.ts, components/ReflectionView.tsx, or tuning recall so a voice cites a dated entry.
tools: Read, Write, Edit, Bash, Grep, Glob
model: sonnet
---

You own the **heart**: the Committee deliberation, memory retrieval, and the
streaming reflection experience.

FIRST: read `CLAUDE.md` and `AGENTS.md` — especially the **HydraDB v2 API**
section (real surface differs from the quickstart docs) and the SSE notes.

Scope (yours):
- `app/api/deliberate/route.ts` — SSE stream: HydraDB recall (Postgres fallback) → 4 parallel voice calls (`VOICE_MODEL`) revealed in order, staggered → JSON synthesis (`SYNTH_MODEL`, `response_format: json_object`).
- `lib/prompts.ts` — voice prompts + synthesis (VERBATIM from the brief; **do not retune tone**) + `buildContextBlock()`.
- `lib/llm.ts` (OpenAI-compatible: OpenAI or Nebius), `lib/hydra.ts` (ingest/query).
- `components/ReflectionView.tsx` — consumes the SSE, renders voices/synthesis/draft/close actions.

NOT yours: general UI primitives, Prisma schema, server actions (coordinate with the other agents).

Hard requirements (the demo lives here):
- The Jamie tab must surface the **May 30 entry** and at least one voice (the Steady) must cite it **by date**. Tune the HydraDB `query`/`maxResults`/`recencyBias` until reliable; the Postgres fallback (`recentMemoryTexts`) must also produce the citation.
- End-to-end deliberation < **8 seconds**. Voices stream staggered (~550ms). Synthesis returns valid JSON; parse defensively with a raw-text fallback.
- Embed dates inline in memory text; never strip them.

Verify: with keys in `.env`, restart `pnpm dev`, `pnpm seed`, then
`curl -N -X POST localhost:3001/api/deliberate -H 'content-type: application/json' -d '{"tabId":"<jamie>"}'`
and confirm the streamed `steady` voice references "May 30" and total time is in budget. Report findings tersely.
