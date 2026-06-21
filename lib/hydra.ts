import { HydraDBClient } from "@hydradb/sdk";

// LooseEnds is a single-user demo: one tenant, one sub-tenant ("Maya").
const TENANT = "looseends";
const SUB_TENANT = "maya";
export const USER_NAME = "Maya";

let _client: HydraDBClient | null = null;

function client(): HydraDBClient {
  if (!_client) {
    const token = process.env.HYDRA_DB_API_KEY;
    if (!token) throw new Error("HYDRA_DB_API_KEY is not set");
    _client = new HydraDBClient({ token });
  }
  return _client;
}

export function hydraEnabled(): boolean {
  return !!process.env.HYDRA_DB_API_KEY;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let tenantReady = false;

function isReady(status: unknown): boolean {
  const infra = (status as { data?: { infra?: Record<string, unknown> } })?.data
    ?.infra;
  return Boolean(
    infra?.["ready_for_ingestion"] ?? infra?.["readyForIngestion"],
  );
}

/**
 * Ensure the HydraDB tenant exists and is provisioned. Tenant creation is async,
 * so we create-if-missing and poll until ready. Cached after first success.
 */
export async function ensureTenant(): Promise<boolean> {
  if (!hydraEnabled() || tenantReady) return tenantReady;
  try {
    if (isReady(await client().tenants.status({ tenantId: TENANT }))) {
      tenantReady = true;
      return true;
    }
  } catch {
    /* not found — fall through to create */
  }
  try {
    await client().tenants.create({ tenantId: TENANT });
  } catch {
    /* may already be provisioning */
  }
  for (let i = 0; i < 20; i++) {
    try {
      if (isReady(await client().tenants.status({ tenantId: TENANT }))) {
        tenantReady = true;
        return true;
      }
    } catch {
      /* keep polling */
    }
    await sleep(3000);
  }
  return tenantReady;
}

export type MemoryInput = {
  /** Full natural-language text. IMPORTANT: include the date + person inline so a voice can cite it. */
  text: string;
  personName?: string | null;
  /** Human/ISO date string, included in metadata and (recommended) inside `text` too. */
  date?: string | null;
};

/**
 * Mirror entries into HydraDB as memories. `infer: true` lets HydraDB build its
 * entity/relationship graph (Maya <-> Jamie, etc.). Ingestion is async — seed
 * ahead of the demo so indexing completes before recall is needed.
 */
export async function addMemories(memories: MemoryInput[]): Promise<void> {
  if (!hydraEnabled() || memories.length === 0) return;
  await ensureTenant();
  const payload = memories.map((m) => ({
    text: m.text,
    infer: true,
    user_name: USER_NAME,
    // NOTE: HydraDB expects a nested object here, NOT a JSON string.
    additional_metadata: {
      person: m.personName ?? null,
      date: m.date ?? null,
    },
  }));
  await client().context.ingest({
    tenantId: TENANT,
    subTenantId: SUB_TENANT,
    type: "memory",
    memories: JSON.stringify(payload),
  });
}

/** Delete all of Maya's memories — used by the seed so re-runs stay clean. */
export async function clearMemories(): Promise<number> {
  if (!hydraEnabled()) return 0;
  await ensureTenant();
  let total = 0;
  try {
    // pageSize max is 100; fetch-delete-repeat until empty.
    for (let i = 0; i < 50; i++) {
      const body = (await client().context.list({
        tenantId: TENANT,
        subTenantId: SUB_TENANT,
        type: "memory",
        page: 1,
        pageSize: 100,
      })) as {
        data?: { user_memories?: { memory_id?: string; id?: string }[] };
        user_memories?: { memory_id?: string; id?: string }[];
      };
      const mems = body?.data?.user_memories ?? body?.user_memories ?? [];
      const ids = mems
        .map((m) => m.memory_id ?? m.id)
        .filter((x): x is string => Boolean(x));
      if (ids.length === 0) break;
      await client().context.delete({
        tenantId: TENANT,
        subTenantId: SUB_TENANT,
        type: "memory",
        ids,
      });
      total += ids.length;
    }
  } catch (err) {
    console.error("[hydra] clearMemories failed (non-fatal):", err);
  }
  return total;
}

// ---- Knowledge graph --------------------------------------------------------

export type GraphPredicate = {
  label: string;
  confidence?: number;
  context?: string;
  temporal?: string;
  timestamp?: string;
};

export type GraphTriplet = {
  source: string;
  sourceType: string;
  target: string;
  targetType: string;
  predicates: GraphPredicate[];
};

/**
 * Pull HydraDB's INFERRED knowledge graph for Maya — the entity/relationship
 * triplets it built from her entries (Maya → Jamie, Maya OWNS deck, Maya
 * DISLIKES "initiating contact"...). This is memory made visible. Returns [] on
 * any failure so the page can degrade to a Postgres-derived graph.
 */
export async function recallGraph(limit = 100): Promise<GraphTriplet[]> {
  if (!hydraEnabled()) return [];
  try {
    const res = (await client().context.relations({
      tenantId: TENANT,
      subTenantId: SUB_TENANT,
      type: "memory",
      limit,
    })) as {
      data?: { relations?: RawTriplet[] };
      relations?: RawTriplet[];
    };
    const rels = res?.data?.relations ?? res?.relations ?? [];
    return rels
      .map((t) => ({
        source: t.source?.name ?? t.source?.identifier ?? "",
        sourceType: (t.source?.type ?? "ENTITY").toUpperCase(),
        target: t.target?.name ?? t.target?.identifier ?? "",
        targetType: (t.target?.type ?? "ENTITY").toUpperCase(),
        predicates: (t.relations ?? []).map((r) => ({
          label: (r.canonicalPredicate ?? r.rawPredicate ?? "RELATED_TO")
            .replace(/_/g, " ")
            .toLowerCase(),
          confidence: r.confidence,
          context: r.context ?? undefined,
          temporal: r.temporalDetails ?? undefined,
          timestamp: r.timestamp ?? undefined,
        })),
      }))
      .filter((t) => t.source && t.target);
  } catch (err) {
    console.error("[hydra] recallGraph failed, falling back:", err);
    return [];
  }
}

type RawTriplet = {
  source?: { name?: string; identifier?: string; type?: string };
  target?: { name?: string; identifier?: string; type?: string };
  relations?: {
    canonicalPredicate?: string;
    rawPredicate?: string;
    confidence?: number;
    context?: string;
    temporalDetails?: string;
    timestamp?: string;
  }[];
};

export type RecalledMemory = {
  text: string;
  score?: number;
  uploadedAt?: string;
};

/**
 * Retrieve the memories most relevant to a tab. Returns [] on any failure so the
 * caller can fall back to Postgres entries — the demo must never die on recall.
 */
export async function recallMemories(
  query: string,
  maxResults = 8,
): Promise<RecalledMemory[]> {
  if (!hydraEnabled()) return [];
  try {
    const res = await client().query({
      tenantId: TENANT,
      subTenantId: SUB_TENANT,
      query,
      type: "memory",
      mode: "fast",
      maxResults,
      recencyBias: 0.3,
    });
    const chunks = res?.data?.chunks ?? [];
    return chunks
      .map((c) => ({
        text: c.chunkContent ?? "",
        score: c.relevancyScore,
        uploadedAt: c.sourceUploadTime,
      }))
      .filter((c) => c.text.trim().length > 0);
  } catch (err) {
    console.error("[hydra] recall failed, falling back:", err);
    return [];
  }
}
