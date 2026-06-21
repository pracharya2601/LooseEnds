"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { logEntry } from "@/lib/entries";
import { recordAgentEvent } from "@/lib/activity";
import type { Kind, Goal } from "@/lib/kinds";
import type { TabStatus } from "@prisma/client";

export async function createPerson(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const relationshipToUser = String(
    formData.get("relationshipToUser") ?? "",
  ).trim();
  const context = String(formData.get("context") ?? "").trim();

  if (!name) return;

  const person = await prisma.person.create({
    data: {
      name,
      relationshipToUser: relationshipToUser || "someone in my life",
      summary: context,
      notes: context,
    },
  });

  if (context) {
    await logEntry({
      body: context,
      personIds: [person.id],
      personName: person.name,
      source: "manual",
    });
  }

  revalidatePath("/");
  redirect(`/tabs/new?person=${person.id}`);
}

export async function createTab(formData: FormData) {
  const personId = String(formData.get("personId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const kind = String(formData.get("kind") ?? "") as Kind;
  const goal = String(formData.get("goal") ?? "") as Goal;

  if (!personId || !title) return;

  const person = await prisma.person.findUnique({ where: { id: personId } });
  if (!person) return;

  await prisma.tab.create({
    data: { personId, title, description, kind, goal },
  });

  // Opening a tab is itself a note worth remembering.
  if (description) {
    await logEntry({
      body: `Opened a tab about ${person.name} — "${title}": ${description}`,
      personIds: [personId],
      personName: person.name,
      source: "manual",
    });
  }

  revalidatePath("/");
  redirect("/");
}

type ConnectionInput = {
  personId?: string | null;
  personName: string;
  relationshipGuess?: string;
  metAt?: string;
  topics?: string;
  hook?: string;
  occurredOn?: string;
};

/**
 * Create one connection: person (if new) + a "connect" tab + a dated memory of
 * the conversation + an activity event. Shared by the single form and the bulk
 * (multi-person recording) path. Returns the new tab id.
 */
async function persistConnection(c: ConnectionInput): Promise<string | null> {
  const name = c.personName.trim();
  if (!name) return null;

  const metAt = (c.metAt ?? "").trim();
  const topics = (c.topics ?? "").trim();
  const hook = (c.hook ?? "").trim();
  const occurredOn = (c.occurredOn ?? "").trim();
  const relationship =
    (c.relationshipGuess ?? "").trim() ||
    (metAt ? `met at ${metAt}` : "someone I just met");

  let personId = (c.personId ?? "").trim();
  if (!personId) {
    const person = await prisma.person.create({
      data: {
        name,
        relationshipToUser: relationship,
        summary: [metAt ? `Met at ${metAt}.` : "", topics ? `We talked about ${topics}.` : ""]
          .filter(Boolean)
          .join(" "),
        notes: hook ? `Wants to follow up: ${hook}` : "",
      },
    });
    personId = person.id;
  }

  const tab = await prisma.tab.create({
    data: {
      personId,
      title: `follow up with ${name}`,
      description:
        hook ||
        (topics ? `We talked about ${topics}.` : `Stay in touch with ${name}.`),
      kind: "connect",
      goal: "follow_up",
    },
  });

  const noteBody = [
    `Met ${name}${metAt ? ` at ${metAt}` : ""}.`,
    topics ? `We talked about ${topics}.` : "",
    hook ? `I want to follow up: ${hook}.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  await logEntry({
    body: noteBody,
    personIds: [personId],
    personName: name,
    source: "manual",
    createdAt: /^\d{4}-\d{2}-\d{2}$/.test(occurredOn)
      ? new Date(`${occurredOn}T17:00:00`)
      : undefined,
  });

  await recordAgentEvent({
    kind: "connection",
    summary: `Logged a new connection — met ${name}${metAt ? ` at ${metAt}` : ""}`,
    tabId: tab.id,
    personName: name,
    detail: { metAt: metAt || null, topics: topics || null, hook: hook || null, noteBody },
  });

  return tab.id;
}

/** Single connection from the manual form. */
export async function createConnection(formData: FormData) {
  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const name = get("name");
  if (!name) return;

  const tabId = await persistConnection({
    personId: get("personId") || null,
    personName: name,
    relationshipGuess: get("relationshipGuess"),
    metAt: get("metAt"),
    topics: get("topics"),
    hook: get("hook"),
    occurredOn: get("occurredOn"),
  });

  revalidatePath("/");
  if (tabId) redirect(`/tabs/${tabId}`);
}

/**
 * Save several connections at once — the people the agent pulled out of today's
 * recording. Payload is a JSON array; each saved item becomes its own tab. Marks
 * today's recording draft processed afterward.
 */
export async function createConnectionsBulk(formData: FormData) {
  let items: ConnectionInput[] = [];
  try {
    items = JSON.parse(String(formData.get("payload") ?? "[]")) as ConnectionInput[];
  } catch {
    return;
  }

  for (const item of items) {
    if (item?.personName?.trim()) {
      await persistConnection(item);
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  await prisma.recordingDraft.updateMany({
    where: { date: today },
    data: { status: "processed", transcript: "" },
  });

  revalidatePath("/");
  redirect("/");
}

/**
 * Commit a tab the agent drafted from a free-form thought. Creates the person if
 * new, opens the tab, logs the thought as a dated memory (so the Committee can
 * later cite it), and records the agent's interpretation in the activity log.
 */
export async function createTabFromIntake(formData: FormData) {
  const get = (k: string) => String(formData.get(k) ?? "").trim();

  const title = get("title");
  if (!title) return;

  const kind = get("kind") as Kind;
  const goal = get("goal") as Goal;
  const description = get("description");
  const noteBody = get("noteBody");
  const occurredOn = get("occurredOn"); // YYYY-MM-DD or ""
  let personId = get("personId");
  const personName = get("personName") || "Someone";
  const relationship = get("relationshipGuess") || "someone in my life";

  if (!personId) {
    const person = await prisma.person.create({
      data: {
        name: personName,
        relationshipToUser: relationship,
        summary: description,
        notes: description,
      },
    });
    personId = person.id;
  }

  const tab = await prisma.tab.create({
    data: { personId, title, description, kind, goal },
  });

  if (noteBody) {
    const createdAt = /^\d{4}-\d{2}-\d{2}$/.test(occurredOn)
      ? new Date(`${occurredOn}T17:00:00`)
      : undefined;
    await logEntry({
      body: noteBody,
      personIds: [personId],
      personName,
      source: "manual",
      createdAt,
    });
  }

  await recordAgentEvent({
    kind: "intake",
    summary: `Read a thought and opened a tab about ${personName} — "${title}"`,
    tabId: tab.id,
    personName,
    detail: {
      kind,
      goal,
      occurredOn: occurredOn || null,
      description,
      noteBody,
    },
  });

  revalidatePath("/");
  redirect(`/tabs/${tab.id}`);
}

export async function closeTab(
  tabId: string,
  status: Extract<TabStatus, "closed" | "released">,
  outcomeNote: string,
) {
  const tab = await prisma.tab.findUnique({
    where: { id: tabId },
    include: { person: true },
  });
  if (!tab) return;

  await prisma.tab.update({
    where: { id: tabId },
    data: { status, closedAt: new Date(), outcomeNote: outcomeNote || null },
  });

  const verb = status === "released" ? "Released" : "Closed";
  await logEntry({
    body: `${verb} the tab about ${tab.person.name} — "${tab.title}".${
      outcomeNote ? ` ${outcomeNote}` : ""
    }`,
    personIds: [tab.personId],
    personName: tab.person.name,
    source: "tab_outcome",
  });

  await recordAgentEvent({
    kind: "tab_closed",
    summary: `${verb} the tab about ${tab.person.name} — "${tab.title}"`,
    tabId: tab.id,
    personName: tab.person.name,
    detail: { status, outcomeNote: outcomeNote || null },
  });

  revalidatePath("/");
}
