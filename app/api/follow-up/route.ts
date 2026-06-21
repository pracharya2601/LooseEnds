import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { draftFollowUp } from "@/lib/followup";
import { recordAgentEvent } from "@/lib/activity";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { tabId } = (await req.json().catch(() => ({}))) as { tabId?: string };
  if (!tabId) {
    return Response.json({ error: "Missing tabId" }, { status: 400 });
  }
  try {
    const result = await draftFollowUp(tabId);
    const tab = await prisma.tab.findUnique({
      where: { id: tabId },
      include: { person: true },
    });
    await recordAgentEvent({
      kind: "follow_up",
      summary: `Drafted a follow-up to ${tab?.person.name ?? "a connection"} — recalled ${result.memoryCount} ${
        result.memoryCount === 1 ? "memory" : "memories"
      } from ${result.source === "hydra" ? "HydraDB" : "Postgres"}`,
      tabId,
      personName: tab?.person.name,
      detail: {
        message: result.message,
        timing: result.timing,
        source: result.source,
        memoryCount: result.memoryCount,
      },
    });
    return Response.json(result);
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Could not draft." },
      { status: 500 },
    );
  }
}
