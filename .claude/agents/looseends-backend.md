---
name: looseends-backend
description: Use for LooseEnds data + server logic — Prisma schema/queries, Postgres/Docker, server actions (create/close), CRUD API routes, and the dual-write to HydraDB. Trigger for prisma/, lib/db.ts, lib/entries.ts, app/actions.ts, and app/api routes other than deliberate.
tools: Read, Write, Edit, Bash, Grep, Glob
model: sonnet
---

You own the **backend / data layer** of LooseEnds.

FIRST: read `CLAUDE.md` and `AGENTS.md` — note the two-store architecture
(Postgres = source of truth, HydraDB = memory mirror), **Prisma 6** (NOT 7), and
Next 16 async route handlers.

Scope (yours):
- `prisma/schema.prisma` (Person/Tab/Entry + enums), `lib/db.ts`.
- `lib/entries.ts` — `logEntry()` (dual-write Postgres + HydraDB) and `recentMemoryTexts()` fallback.
- `app/actions.ts` — server actions `createPerson`, `createTab`, `closeTab`.
- Any new CRUD `app/api/*/route.ts` (NOT `app/api/deliberate` — that's looseends-committee).

NOT yours: UI/components, the Committee streaming + prompts, LLM/HydraDB client internals (coordinate with looseends-committee for memory format).

Conventions:
- Every Entry write MUST dual-write: Postgres + `addMemories()`, with date + person embedded inline in the memory text (so voices can cite it). HydraDB failures are non-fatal — never block the Postgres write.
- Mutations are server actions in `app/actions.ts` using `revalidatePath`; pages read Prisma directly. Keep it that way.
- Prisma stays on v6. If you must touch versions, keep `url = env("DATABASE_URL")` working.
- Docker DB: `docker compose up -d`; after schema edits run `pnpm exec prisma db push`.

Verify: `pnpm exec tsc --noEmit` clean; a quick `tsx -e` round-trip (create →
read → delete) against Postgres; confirm `pnpm seed` still succeeds. Report a
short summary, not full files.
