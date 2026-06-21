import type { NextRequest } from "next/server";
import { interpretThought } from "@/lib/intake";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { thought } = (await req.json().catch(() => ({}))) as {
    thought?: string;
  };
  if (!thought || !thought.trim()) {
    return Response.json({ error: "Share a thought first." }, { status: 400 });
  }
  try {
    const draft = await interpretThought(thought);
    return Response.json({ draft });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Could not interpret." },
      { status: 500 },
    );
  }
}
