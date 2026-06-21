import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

// Load today's draft transcript (so a refresh resumes where you left off).
export async function GET() {
  const draft = await prisma.recordingDraft.findUnique({
    where: { date: today() },
  });
  return Response.json({ transcript: draft?.transcript ?? "" });
}

// Debounced autosave of the live transcript as "details about today".
export async function POST(req: NextRequest) {
  const { transcript } = (await req.json().catch(() => ({}))) as {
    transcript?: string;
  };
  const text = typeof transcript === "string" ? transcript : "";
  const date = today();
  const draft = await prisma.recordingDraft.upsert({
    where: { date },
    create: { date, transcript: text, status: "draft" },
    update: { transcript: text, status: "draft" },
  });
  return Response.json({ ok: true, savedAt: draft.updatedAt.toISOString() });
}
