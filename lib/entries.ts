import { prisma } from "@/lib/db";
import { addMemories } from "@/lib/hydra";
import { formatEntryDate } from "@/lib/utils";
import type { EntrySource } from "@prisma/client";

/**
 * Fallback when HydraDB recall returns nothing: pull this person's most recent
 * entries straight from Postgres, formatted with dates inline so a voice can
 * still cite them. The demo's memory moment must never depend on the network.
 */
export async function recentMemoryTexts(
  personId: string,
  personName: string,
  limit = 10,
): Promise<string[]> {
  const entries = await prisma.entry.findMany({
    where: { personIds: { has: personId } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return entries.map(
    (e) =>
      `On ${formatEntryDate(e.createdAt, true)}, Maya wrote about ${personName}: ${e.body}`,
  );
}

/**
 * Create an Entry in Postgres AND mirror it into HydraDB as a memory.
 * The mirrored text embeds the date + person inline so a Committee voice can
 * cite it ("On May 30th you wrote..."). HydraDB failures never block the write.
 */
export async function logEntry(args: {
  body: string;
  personIds?: string[];
  personName?: string | null;
  source?: EntrySource;
  createdAt?: Date;
}) {
  const entry = await prisma.entry.create({
    data: {
      body: args.body,
      personIds: args.personIds ?? [],
      source: args.source ?? "manual",
      ...(args.createdAt ? { createdAt: args.createdAt } : {}),
    },
  });

  const who = args.personName ? ` about ${args.personName}` : "";
  const text = `On ${formatEntryDate(entry.createdAt, true)}, Maya wrote${who}: ${args.body}`;

  try {
    await addMemories([
      {
        text,
        personName: args.personName ?? null,
        date: entry.createdAt.toISOString(),
      },
    ]);
  } catch (err) {
    console.error("[entries] hydra mirror failed (non-fatal):", err);
  }

  return entry;
}
