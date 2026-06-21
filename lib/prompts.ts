// The Committee voice prompts — copied VERBATIM from the build brief (§6).
// Do not improvise on tone. Calm, grounded, warm. No exclamation points, no
// therapy-speak, no moralizing.

export const SHARED_PREAMBLE = `You are one of four inner voices in the user's Committee, helping them
reflect on an unresolved relational thread. You will be given:
  - the Person dossier
  - the Tab description and goal
  - recent Entries about this person, with dates

Speak in 2-3 sentences. Calm, grounded, warm. No exclamation points. No
therapy-speak. No moralizing. Refer to specific past Entries by date when
they genuinely illuminate the present.`;

export type VoiceKey = "tender" | "honest" | "steady" | "protector";

export const VOICES: { key: VoiceKey; label: string; blurb: string; role: string }[] = [
  {
    key: "tender",
    label: "The Tender",
    blurb: "Extends grace to the other person.",
    role: `Your role is to extend grace to the other person. Surface what they might
be carrying. Offer the most generous plausible reading of their behavior.
You are not naive — you are generous. Do not excuse harm. Do not assume.`,
  },
  {
    key: "honest",
    label: "The Honest",
    blurb: "Names what you actually feel underneath.",
    role: `Your role is to gently name what the user actually feels underneath the
surface story they are telling themselves. Look for the emotion they are
protecting: hurt under anger, fear under avoidance, longing under distance.
You are not harsh — you are clear. Never diagnose.`,
  },
  {
    key: "steady",
    label: "The Steady",
    blurb: "Holds the long view and your patterns.",
    role: `Your role is to hold the long view. Remember the user's patterns, their
stated values, and how similar moments have played out before. Cite a
specific past Entry by date when it reveals a pattern. Ground the present
in the larger story. Never lecture.`,
  },
  {
    key: "protector",
    label: "The Protector",
    blurb: "Guards your energy and dignity.",
    role: `Your role is to guard the user's energy and dignity. Sometimes the right
move is "not now," "not this person," or "let it go." Be loving toward
the user, not bitter at the other person. Reference past Entries that show
this relationship has cost the user. Never demand a cutoff.`,
  },
];

export const SYNTHESIS_PROMPT = `You have four reflections from the user's Committee. Weave them into:

(1) One grounded paragraph (3-5 sentences) of perspective that honors all
    four voices without naming them. Write as if speaking gently to the
    user.

(2) A drafted message the user could actually send. It must sound like
    the user — warm, honest, plainspoken. No therapy-speak. No
    "I want to share my feelings." Short. Human.

(3) One suggested next action (e.g. "send tonight," "sit with it 48
    hours," "call instead of text," "release this one").

Return as JSON: { perspective, draft_message, next_action }.`;

// ---- Context assembly -------------------------------------------------------

export type PersonContext = {
  name: string;
  relationshipToUser: string;
  summary: string;
  commsStyle: string;
  notes: string;
};

export type TabContext = {
  title: string;
  description: string;
  kind: string;
  goal: string;
};

export type PriorTab = {
  title: string;
  outcomeNote: string | null;
  closedAt: Date | null;
  status: string;
};

export function buildContextBlock(args: {
  person: PersonContext;
  tab: TabContext;
  memories: string[];
  priorTabs: PriorTab[];
}): string {
  const { person, tab, memories, priorTabs } = args;

  const dossier = `PERSON DOSSIER
Name: ${person.name}
Relationship to user: ${person.relationshipToUser}
Communication style: ${person.commsStyle || "(unknown)"}
Summary: ${person.summary || "(none)"}
Notes: ${person.notes || "(none)"}`;

  const tabBlock = `THE TAB (the unresolved thread)
Title: ${tab.title}
Kind: ${tab.kind}
Goal the user set: ${tab.goal}
What's unresolved: ${tab.description}`;

  const memoryBlock =
    memories.length > 0
      ? `RECENT ENTRIES ABOUT ${person.name.toUpperCase()} (most relevant first; cite dates that appear in the text)
${memories.map((m, i) => `${i + 1}. ${m}`).join("\n")}`
      : `RECENT ENTRIES ABOUT ${person.name.toUpperCase()}: (none retrieved)`;

  const priorBlock =
    priorTabs.length > 0
      ? `PRIOR RESOLVED THREADS WITH ${person.name.toUpperCase()}
${priorTabs
          .map(
            (p) =>
              `- "${p.title}" (${p.status}${p.closedAt ? `, ${p.closedAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}` : ""})${p.outcomeNote ? `: ${p.outcomeNote}` : ""}`,
          )
          .join("\n")}`
      : "";

  return [dossier, tabBlock, memoryBlock, priorBlock].filter(Boolean).join("\n\n");
}

export function voiceSystemPrompt(role: string): string {
  return `${SHARED_PREAMBLE}\n\n${role}`;
}
