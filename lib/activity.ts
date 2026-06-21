import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export type AgentEventKind =
  | "intake"
  | "deliberation"
  | "tab_closed"
  | "connection"
  | "follow_up";

/**
 * Append an entry to the agent's activity log. Best-effort: a logging failure
 * must never break the user-facing action it describes.
 */
export async function recordAgentEvent(args: {
  kind: AgentEventKind;
  summary: string;
  tabId?: string | null;
  personName?: string | null;
  detail?: Prisma.InputJsonValue;
}): Promise<void> {
  try {
    await prisma.agentEvent.create({
      data: {
        kind: args.kind,
        summary: args.summary,
        tabId: args.tabId ?? null,
        personName: args.personName ?? null,
        detail: args.detail ?? undefined,
      },
    });
  } catch (err) {
    console.error("[activity] recordAgentEvent failed (non-fatal):", err);
  }
}

export async function recentAgentEvents(limit = 50) {
  return prisma.agentEvent.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
