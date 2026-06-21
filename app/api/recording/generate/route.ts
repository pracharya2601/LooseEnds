import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { interpretConnections } from "@/lib/intake";

export const runtime = "nodejs";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

// Split today's recording into every distinct person Maya met.
export async function POST(req: NextRequest) {
  const { transcript } = (await req.json().catch(() => ({}))) as {
    transcript?: string;
  };

  let text = (transcript ?? "").trim();
  if (!text) {
    const draft = await prisma.recordingDraft.findUnique({
      where: { date: today() },
    });
    text = (draft?.transcript ?? "").trim();
  }
  if (!text) {
    return Response.json({ error: "Nothing was recorded yet." }, { status: 400 });
  }

  try {
    const connections = await interpretConnections(text);
    return Response.json({ connections });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Could not generate." },
      { status: 500 },
    );
  }
}
