/**
 * Demo seed for "Maya". 5 People, 6 open Tabs, 15 vivid dated Entries spanning
 * late May – mid June 2026. The entries ARE the demo — written by hand so the
 * Committee has something real to ground on. Hero: the May 30 Jamie entry.
 *
 * Run: pnpm seed   (writes to Postgres AND mirrors entries into HydraDB)
 */
try {
  // Node 20.12+/22: load .env so HYDRA_DB_API_KEY etc. are present.
  (process as NodeJS.Process & { loadEnvFile?: () => void }).loadEnvFile?.();
} catch {
  /* Prisma also auto-loads .env */
}

import { prisma } from "@/lib/db";
import { logEntry } from "@/lib/entries";
import { hydraEnabled, clearMemories } from "@/lib/hydra";
import type { Kind, Goal } from "@/lib/kinds";

const d = (iso: string) => new Date(`${iso}T17:00:00`);

async function main() {
  console.log("Clearing existing data...");
  await prisma.recordingDraft.deleteMany();
  await prisma.agentEvent.deleteMany();
  await prisma.tab.deleteMany();
  await prisma.entry.deleteMany();
  await prisma.person.deleteMany();
  if (hydraEnabled()) {
    const cleared = await clearMemories();
    console.log(`Cleared ${cleared} HydraDB memories.`);
  }

  console.log("Creating people...");
  const linda = await prisma.person.create({
    data: {
      name: "Linda",
      relationshipToUser: "mom",
      commsStyle: "calls on Sunday afternoons, leaves long warm voicemails",
      summary:
        "Maya's mother. Loving and a little anxious about Maya's choices. Tends to circle back to stability and 'settling down.' Means well, lands heavy.",
      notes:
        "Recent friction about Maya's career. Calls more when she senses distance.",
    },
  });
  const jamie = await prisma.person.create({
    data: {
      name: "Jamie",
      relationshipToUser: "best friend since college",
      commsStyle:
        "texts in essays when she's happy; goes quiet when she's overwhelmed",
      summary:
        "Maya's closest friend of ~10 years. Fiercely loyal. Her silences read as distance but almost always mean she's underwater, not done.",
      notes: "Works in product. Big launches swallow her whole for weeks.",
    },
  });
  const marc = await prisma.person.create({
    data: {
      name: "Marc",
      relationshipToUser: "coworker and friend",
      commsStyle: "smooth and easy in meetings; slippery in one-on-ones",
      summary:
        "A colleague Maya genuinely likes, which makes the credit-taking harder to name. This is the second time he's presented her work as his.",
      notes: "Maya is conflict-avoidant and has said she wants to be more direct this year.",
    },
  });
  const sam = await prisma.person.create({
    data: {
      name: "Sam",
      relationshipToUser: "ex (broke up 8 months ago, amicable)",
      commsStyle: "warm but careful now; minimal contact",
      summary:
        "Maya's ex. The breakup was kind. Maya has been doing genuinely well. Contact is rare and gentle.",
      notes: "Unsure of her own motives when she thinks about reaching out.",
    },
  });
  const dad = await prisma.person.create({
    data: {
      name: "Dad",
      relationshipToUser: "father (distant)",
      commsStyle: "talks logistics, rarely feelings",
      summary:
        "Maya's father. The relationship runs on practical talk. Something was said at Christmas that's been sitting with her for months.",
      notes: "An apology would crack the surface open. She's been getting closer to ready.",
    },
  });

  console.log("Writing entries (Postgres + HydraDB mirror)...");
  const entries: {
    date: string;
    person: { id: string; name: string };
    body: string;
  }[] = [
    // Jamie — the hero pattern lives on May 30.
    {
      date: "2026-05-30",
      person: jamie,
      body: "Jamie went quiet again, right after I told her about the promotion. I keep spiraling that she's pulling away. But I looked back — her silences almost always mean she's underwater at work, not that she's done with me. That's been true for two years now.",
    },
    {
      date: "2026-06-12",
      person: jamie,
      body: "Still nothing from Jamie. I drafted three texts and deleted all of them. I don't want to make my good news her problem.",
    },
    {
      date: "2026-06-18",
      person: jamie,
      body: "Saw Jamie posted that she's slammed with the product launch. So it probably is the work thing again. I should just send something small.",
    },
    {
      date: "2026-06-19",
      person: jamie,
      body: "I keep score in my head of who reaches out first. I don't want to be that person, especially not with Jamie.",
    },
    // Mom / Linda
    {
      date: "2026-05-28",
      person: linda,
      body: "Mom called Sunday afternoon. I let it ring. I knew she'd want to talk about Thanksgiving and the job thing and I wasn't ready.",
    },
    {
      date: "2026-06-06",
      person: linda,
      body: "Mom called again. Second time this week. I feel guilty every time her name lights up the screen.",
    },
    {
      date: "2026-06-14",
      person: linda,
      body: "Last real conversation with Mom ended with her asking when I'm going to 'settle into something stable.' I know she means well. It still stung.",
    },
    // Marc
    {
      date: "2026-06-03",
      person: marc,
      body: "Marc presented my deck in the leadership review and never said my name once. Second time this has happened. I sat there and said nothing, again.",
    },
    {
      date: "2026-06-08",
      person: marc,
      body: "I told myself this year I'd be more direct. And then Marc does this and I freeze. I hate how conflict-avoidant I get.",
    },
    {
      date: "2026-06-17",
      person: marc,
      body: "Still haven't said anything to Marc. The longer I wait the weirder it'll feel to bring it up.",
    },
    // Sam
    {
      date: "2026-06-01",
      person: sam,
      body: "Honestly I've been doing really well since Sam and I ended things. Eight months. We're amicable, barely text. It's been good.",
    },
    {
      date: "2026-06-15",
      person: sam,
      body: "Sam's birthday is Friday. Part of me wants to reach out. Part of me can't tell if that's kindness or just me poking an old wound.",
    },
    // Dad
    {
      date: "2026-05-24",
      person: dad,
      body: "I've been thinking about what I said to Dad at Christmas for months. I wasn't ready to apologize. Maybe I'm getting closer.",
    },
    {
      date: "2026-06-10",
      person: dad,
      body: "Dad and I only ever talk logistics now. Never the actual thing. I know an apology would crack it open.",
    },
    {
      date: "2026-06-20",
      person: dad,
      body: "I think I'm finally ready to say sorry to Dad. Not for all of it — for the way I said it.",
    },
  ];

  for (const e of entries) {
    await logEntry({
      body: e.body,
      personIds: [e.person.id],
      personName: e.person.name,
      source: "manual",
      createdAt: d(e.date),
    });
  }

  console.log("Opening tabs...");
  const tabs: {
    person: { id: string };
    title: string;
    description: string;
    kind: Kind;
    goal: Goal;
    openedAt: string;
  }[] = [
    {
      person: jamie,
      title: "she went quiet after my promotion",
      description:
        "I told Jamie about the promotion and she barely responded. It's been weeks. I've been spiraling that she's pulling away.",
      kind: "drift",
      goal: "reconnect",
      openedAt: "2026-06-09",
    },
    {
      person: linda,
      title: "haven't called Mom back in 3 weeks",
      description:
        "She's called twice. I keep letting it ring because I'm not ready for the career conversation. The guilt is piling up.",
      kind: "silence",
      goal: "reconnect",
      openedAt: "2026-05-30",
    },
    {
      person: marc,
      title: "he took credit for my deck and I said nothing",
      description:
        "Second time Marc has presented my work as his. I want to say something this time but I keep freezing.",
      kind: "conflict",
      goal: "decide",
      openedAt: "2026-06-04",
    },
    {
      person: sam,
      title: "his birthday is Friday — do I say something?",
      description:
        "Sam's birthday is this week. I can't tell if reaching out is kindness or just me reopening something.",
      kind: "decision",
      goal: "decide",
      openedAt: "2026-06-15",
    },
    {
      person: dad,
      title: "I owe him an apology for Christmas",
      description:
        "Something I said at Christmas has been sitting with me for months. I think I'm finally ready.",
      kind: "apology",
      goal: "apologize",
      openedAt: "2026-06-11",
    },
    {
      person: linda,
      title: "the Thanksgiving plan I keep dodging",
      description:
        "Mom wants to lock in Thanksgiving and I keep changing the subject. I need to actually decide what I want.",
      kind: "decision",
      goal: "decide",
      openedAt: "2026-06-16",
    },
  ];

  for (const t of tabs) {
    await prisma.tab.create({
      data: {
        personId: t.person.id,
        title: t.title,
        description: t.description,
        kind: t.kind,
        goal: t.goal,
        openedAt: d(t.openedAt),
      },
    });
  }

  const [pc, tc, ec] = await Promise.all([
    prisma.person.count(),
    prisma.tab.count(),
    prisma.entry.count(),
  ]);
  console.log(
    `\nSeeded ${pc} people, ${tc} tabs, ${ec} entries. HydraDB mirror: ${
      hydraEnabled() ? "ON" : "OFF (set HYDRA_DB_API_KEY)"
    }`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
