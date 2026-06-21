@AGENTS.md

# LooseEnds

A memory-native relational companion: helps the user close unfinished relational
threads ("tabs") with people in their life, via a four-voice "Committee"
grounded in the user's own past notes. Hackathon build. Single hardcoded user
"Maya". The win condition is the **memory moment** — a voice citing a specific
dated entry ("On May 30th you wrote…"). That is impossible without real
retrieval, which is the whole point.

## Stack (pinned — do not casually upgrade)
- **Next.js 16.2.9**, App Router, TypeScript, **Tailwind v4**. ⚠️ See `AGENTS.md` — Next 16 has breaking changes; read `node_modules/next/dist/docs/` before writing framework code.
- **Postgres 16** in Docker (`looseends-db`, host port **5433**) + **Prisma 6** (`@prisma/client@^6`). ⚠️ Prisma was downgraded from 7 on purpose — v7 requires driver adapters + `prisma.config.ts`. Stay on 6: `url` in `schema.prisma` works.
- **LLM via the `openai` SDK** (OpenAI-compatible) — works with **OpenAI OR Nebius** by swapping `LLM_BASE_URL`. No Anthropic.
- **HydraDB** (`@hydradb/sdk@^2`) — the memory spine.
- framer-motion, lucide-react, class-variance-authority, clsx, tailwind-merge.

## Agent surfaces (beyond the Committee)
- **Connect / follow-up** — for people you *just met*. Dashboard `components/Composer.tsx` toggles **Open a tab** (`ThoughtIntake`) ↔ **Just met someone** (`ConnectionRecorder`). `ConnectionRecorder` is **record-first / no upfront forms**: live-transcribes via the **Web Speech API** (`webkitSpeechRecognition`, continuous + auto-restart on `onend`; Chrome/Edge only, typed fallback). The transcript **debounce-autosaves** (~1s) to a per-day `RecordingDraft` (`/api/recording` GET resume / POST save, upsert by `date`). **"Generate connections"** → `/api/recording/generate` → `lib/intake.ts` `interpretConnections()` splits the day into **all distinct people** (array), matching existing People; missing names land in `missing[]` (never invented). Review list lets you keep/drop/edit each → `createConnectionsBulk` (JSON `payload`) creates each via shared `persistConnection()` (Person + `connect`/`follow_up` tab + **dated** memory + `connection` event), then marks the draft `processed`. Connect-tab detail renders `FollowUpView`: `lib/followup.ts` `draftFollowUp()` → `/api/follow-up` → "remember-me" message + timing. Dashboard splits connect tabs into collapsible `components/ConnectionsSection.tsx` (hide/show in `localStorage`). ⚠️ Don't use a derived value (e.g. transcript+interim) as a controlled `<textarea value>` — caused a render loop; bind to the raw state and show interim separately.
- **Committee extra context** — `ReflectionView` idle state has an optional "Anything else they should know?" textarea; sent as `extra` to `/api/deliberate` and appended to the context block ("WHAT MAYA ADDED JUST NOW…") so the voices weigh the latest detail.
- **Date display gotcha** — `formatEntryDate` anchors bare `YYYY-MM-DD` strings to local noon (`T12:00:00`); parsing them as UTC midnight rendered a day early in negative-offset timezones.

- **Auto-tab from a thought** — user types a free-form thought; the agent decides person/kind/goal/title/when and drafts the tab. `lib/intake.ts` (`interpretThought`) → `app/api/intake/route.ts` (returns a draft) → confirm via `createTabFromIntake` server action (creates the person if new, opens the tab, logs the thought as a **dated** memory using the resolved `occurredOn`). UI: `components/ThoughtIntake.tsx` on the dashboard. It resolves relative dates ("two weeks ago") against today.
- **Memory graph** (`/graph`) — visualizes HydraDB's **inferred** entity/relationship graph (not hand-drawn). `lib/hydra.ts` `recallGraph()` → `components/MemoryGraph.tsx` (dependency-free SVG radial layout, click a node for the evidence: predicate + source context + date + confidence).
- **Activity history** (`/activity`) — append-only log of what the agent did. `AgentEvent` model + `lib/activity.ts` (`recordAgentEvent`/`recentAgentEvents`). Recorded on intake, deliberation (with provenance: source, memoryCount, citedDates, elapsedMs, the 4 voices, synthesis), and tab close. UI: `components/ActivityTimeline.tsx`.

## Architecture: two stores (important)
- **Postgres = source of truth** for People, Tabs, Entries (deterministic lists, exact status updates).
- **HydraDB = memory mirror** for retrieval. Every Entry is **dual-written**: Postgres + `addMemories()` to HydraDB.
- The Committee retrieves from HydraDB; if recall returns nothing it **falls back to recent Postgres entries** (`recentMemoryTexts`) so the demo never dies.

## Key files
- `lib/db.ts` — Prisma singleton. `prisma/schema.prisma` — Person/Tab/Entry + enums.
- `lib/hydra.ts` — HydraDB client + `addMemories()` / `recallMemories()`.
- `lib/llm.ts` — OpenAI-compatible client; `VOICE_MODEL`, `SYNTH_MODEL`.
- `lib/prompts.ts` — the 4 Committee voice prompts + synthesis (VERBATIM from brief; do not retune tone) + `buildContextBlock()`.
- `lib/entries.ts` — `logEntry()` (dual-write) + `recentMemoryTexts()` (fallback).
- `lib/kinds.ts` — tab kind/goal metadata + Tailwind tint class strings (must stay literal).
- `lib/motion.ts` — framer-motion variants (fadeRise, stagger, exhale).
- `app/actions.ts` — server actions: `createPerson`, `createTab`, `closeTab`.
- `app/api/deliberate/route.ts` — **the heart**: SSE stream, 4 parallel voices + JSON synthesis.
- `app/page.tsx` dashboard · `app/tabs/[id]/page.tsx` + `components/ReflectionView.tsx` (streaming UI) · `app/tabs/new`, `app/people/new`, `app/review`, `app/styleguide`.
- `components/ui/*` primitives · `components/{TabCard,CommitteeVoice,DraftCard,DashboardGrid,PageContainer}.tsx`.
- `scripts/seed.ts` — 5 people, 6 tabs, 15 dated entries (hero = Jamie, May 30).

## HydraDB v2 API (real surface — differs from the quickstart docs)
- Client: `new HydraDBClient({ token })`.
- Ingest memories: `client.context.ingest({ tenantId, subTenantId, type: "memory", memories })` where `memories` is a **JSON string** of `[{ text, infer, user_name, additional_metadata }]`.
- Query: `client.query({ tenantId, subTenantId, query, type: "memory", mode: "fast", maxResults, recencyBias })` → `res.data.chunks[]` with `chunkContent`, `relevancyScore`, `sourceUploadTime`.
- Tenancy: `tenant_id="looseends"`, `sub_tenant_id="maya"`. Ingestion is **async** — seed ahead of the demo so indexing completes.
- **Always embed the date + person inline in memory text** so a voice can cite it.

### HydraDB operational gotchas (learned the hard way)
- The **tenant must exist + be provisioned** before ingest, and creation is async. `lib/hydra.ts` `ensureTenant()` creates it and polls `tenants.status()` until `infra.ready_for_ingestion`. Called automatically by `addMemories()`.
- Each memory's `additional_metadata` must be a **nested object**, NOT a JSON string (docs are wrong; a string → `INVALID_INPUT`). The whole `memories` array is still `JSON.stringify`'d.
- `context.list` `pageSize` max is **100** (1000 → `INVALID_INPUT`). `clearMemories()` pages in 100s.
- `seed.ts` calls `clearMemories()` first so re-runs don't accumulate duplicates (Postgres-clear alone is not enough — HydraDB persists separately).
- Query response: `res.data.chunks[]`. List response: memories at `res.user_memories[]` (or `res.data.user_memories`), each with `memory_id`.
- **Knowledge graph**: `client.context.relations({ tenantId, subTenantId, type: "memory", limit })` → `res.data.relations[]` of triplets `{ source: {name,type}, target: {name,type}, relations: [{ canonicalPredicate, confidence, context, temporalDetails, timestamp }] }`. Built async from `infer:true` ingests; populated for the seeded tenant.
- **SVG hydration gotcha** (graph): round computed `cos/sin` coords to integers — server/client serialize raw floats with differing trailing digits → hydration mismatch. Avoid framer-motion `pathLength` on SSR'd SVG (needs DOM measure); use CSS transitions instead.

### Working model picks (Nebius Token Factory, confirmed)
- Base URL `https://api.tokenfactory.nebius.com/v1/`.
- Voices: `Qwen/Qwen3-30B-A3B-Instruct-2507` (fast, ~1.3s). Synthesis: `Qwen/Qwen3-235B-A22B-Instruct-2507` (valid JSON, ~1.9s, strong prose).
- **Avoid "-Thinking" / reasoning models** (e.g. DeepSeek-V3.2) for voices/synthesis — they leak reasoning instead of clean JSON and add latency. Full end-to-end deliberation measured ~7s.

### Running scripts with tsx (env)
- Use `pnpm exec tsx --env-file=.env scripts/x.ts` — the `openai` client reads env at import. `@/` alias works in static imports; **dynamic `import('@/...')` under `tsx -e` drops named exports** — prefer a real script file with static imports.

## Next 16 gotchas
- `params` and `searchParams` are **`Promise`** — `await` them in pages and route handlers.
- `headers()` / `cookies()` are async.
- Route handler streaming = return `new Response(ReadableStream, { headers: { "Content-Type": "text/event-stream" } })`; deliberate route uses `export const runtime = "nodejs"` (Prisma).
- Server Components read Prisma directly; mutations go through server actions in `app/actions.ts`.

## Design language
Calm, warm, "exhale". Palette tokens in `app/globals.css` (`@theme`): cream/paper/ink/sage/clay + per-kind tints. Fraunces (serif headers) + Inter (body). Slow fades; tab-close = exhale. **No** badges/streaks/points/emoji/exclamation points in product copy.

## Commands (run inside `looseends/`)
- `docker compose up -d` — start Postgres (:5433).
- `pnpm exec prisma db push` / `pnpm exec prisma generate` — sync schema / regen client.
- `pnpm seed` — load demo data (Postgres + HydraDB mirror if key set).
- `pnpm dev` — dev server (Turbopack). Restart after editing `.env`.
- `pnpm exec tsc --noEmit` — typecheck. `@/` path alias works in `tsx` too.
- Screenshot for visual QA: headless Chrome `--screenshot` against `http://localhost:3001/...`.

## Env (`.env`)
`DATABASE_URL` (preset), `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_SYNTHESIS_MODEL`, `HYDRA_DB_API_KEY`. The app degrades gracefully without LLM/Hydra keys (Committee shows an error; recall falls back to Postgres).

## Subagents
Delegate scoped work to the agents in `.claude/agents/` to keep the main context
small: `looseends-frontend`, `looseends-backend`, `looseends-committee`,
`looseends-demo`. Each reads this file first.
