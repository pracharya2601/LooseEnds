import {
  MessageCircleOff,
  Swords,
  HeartHandshake,
  Waves,
  Scale,
  Handshake,
  type LucideIcon,
} from "lucide-react";

export type Kind =
  | "silence"
  | "conflict"
  | "apology"
  | "drift"
  | "decision"
  | "connect";
export type Goal = "reconnect" | "apologize" | "decide" | "let_go" | "follow_up";

type KindMeta = {
  label: string;
  icon: LucideIcon;
  /** small chip */
  chip: string;
  /** the card's faint surface wash */
  wash: string;
  /** left accent bar */
  bar: string;
  /** descriptor for forms */
  hint: string;
};

// NOTE: class strings are literal so Tailwind can see them.
export const KINDS: Record<Kind, KindMeta> = {
  silence: {
    label: "Silence",
    icon: MessageCircleOff,
    chip: "bg-silence text-silence-ink",
    wash: "bg-silence/40",
    bar: "bg-silence-ink/40",
    hint: "A quiet that's gone on too long.",
  },
  conflict: {
    label: "Conflict",
    icon: Swords,
    chip: "bg-conflict text-conflict-ink",
    wash: "bg-conflict/40",
    bar: "bg-conflict-ink/40",
    hint: "Something unresolved between you.",
  },
  apology: {
    label: "Apology",
    icon: HeartHandshake,
    chip: "bg-apology text-apology-ink",
    wash: "bg-apology/40",
    bar: "bg-apology-ink/40",
    hint: "Something you've been meaning to say.",
  },
  drift: {
    label: "Drift",
    icon: Waves,
    chip: "bg-drift text-drift-ink",
    wash: "bg-drift/40",
    bar: "bg-drift-ink/40",
    hint: "A closeness that's quietly faded.",
  },
  decision: {
    label: "Decision",
    icon: Scale,
    chip: "bg-decision text-decision-ink",
    wash: "bg-decision/40",
    bar: "bg-decision-ink/40",
    hint: "A choice you keep postponing.",
  },
  connect: {
    label: "Connect",
    icon: Handshake,
    chip: "bg-connect text-connect-ink",
    wash: "bg-connect/40",
    bar: "bg-connect-ink/40",
    hint: "Someone new you want to stay in touch with.",
  },
};

export const GOALS: Record<Goal, string> = {
  reconnect: "Reconnect",
  apologize: "Apologize",
  decide: "Decide",
  let_go: "Let go",
  follow_up: "Follow up",
};

export const KIND_OPTIONS = Object.entries(KINDS).map(([value, m]) => ({
  value: value as Kind,
  label: m.label,
  hint: m.hint,
}));

export const GOAL_OPTIONS = Object.entries(GOALS).map(([value, label]) => ({
  value: value as Goal,
  label,
}));
