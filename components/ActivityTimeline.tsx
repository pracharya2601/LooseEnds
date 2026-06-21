"use client";

import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Users,
  CircleCheck,
  ChevronDown,
  Database,
  CalendarDays,
  ArrowUpRight,
  Handshake,
  Send,
} from "lucide-react";
import { fadeRise, staggerContainer } from "@/lib/motion";

export type ActivityEvent = {
  id: string;
  kind: string;
  summary: string;
  personName: string | null;
  tabId: string | null;
  createdAt: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  detail: any;
};

const KIND_META: Record<
  string,
  { icon: typeof Sparkles; tint: string; ring: string; label: string }
> = {
  intake: {
    icon: Sparkles,
    tint: "bg-sage-tint text-sage-deep",
    ring: "border-sage-soft/50",
    label: "Opened a tab",
  },
  deliberation: {
    icon: Users,
    tint: "bg-clay-tint text-clay",
    ring: "border-clay-soft/50",
    label: "Committee",
  },
  tab_closed: {
    icon: CircleCheck,
    tint: "bg-drift text-drift-ink",
    ring: "border-drift-ink/30",
    label: "Closed a tab",
  },
  connection: {
    icon: Handshake,
    tint: "bg-connect text-connect-ink",
    ring: "border-connect-ink/30",
    label: "New connection",
  },
  follow_up: {
    icon: Send,
    tint: "bg-connect text-connect-ink",
    ring: "border-connect-ink/30",
    label: "Follow-up",
  },
};

const VOICE_LABEL: Record<string, string> = {
  tender: "The Tender",
  honest: "The Honest",
  steady: "The Steady",
  protector: "The Protector",
};

function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return days === 1 ? "yesterday" : `${days}d ago`;
}

function DeliberationDetail({ d }: { d: ActivityEvent["detail"] }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
        <span className="inline-flex items-center gap-1.5">
          <Database className="size-3.5 text-sage" />
          recalled {d.memoryCount}{" "}
          {d.memoryCount === 1 ? "memory" : "memories"} from{" "}
          {d.source === "hydra" ? "HydraDB" : "Postgres"}
        </span>
        {typeof d.elapsedMs === "number" ? (
          <span>{(d.elapsedMs / 1000).toFixed(1)}s</span>
        ) : null}
        {Array.isArray(d.citedDates) && d.citedDates.length > 0 ? (
          <span className="inline-flex items-center gap-1.5 text-sage-deep">
            <CalendarDays className="size-3.5" />
            cited {d.citedDates.join(", ")}
          </span>
        ) : null}
      </div>

      {d.voices ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {(["tender", "honest", "steady", "protector"] as const).map((k) =>
            d.voices[k] ? (
              <div
                key={k}
                className="rounded-xl border border-line-soft bg-cream/40 p-3"
              >
                <p className="text-xs font-medium text-sage-deep">
                  {VOICE_LABEL[k]}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                  {d.voices[k]}
                </p>
              </div>
            ) : null,
          )}
        </div>
      ) : null}

      {d.synthesis?.draft_message ? (
        <div className="rounded-xl border border-sage-soft/40 bg-sage-tint/40 p-3">
          <p className="text-xs font-medium text-sage-deep">Drafted message</p>
          <p className="mt-1 text-sm leading-relaxed text-ink">
            {d.synthesis.draft_message}
          </p>
          {d.synthesis.next_action ? (
            <p className="mt-2 text-xs text-ink-faint">
              Suggested: {d.synthesis.next_action}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function IntakeDetail({ d }: { d: ActivityEvent["detail"] }) {
  return (
    <div className="space-y-2 text-sm text-ink-soft">
      <div className="flex flex-wrap gap-2">
        {d.kind ? (
          <span className="rounded-full bg-cream-deep px-2.5 py-0.5 text-xs text-ink-soft">
            {d.kind}
          </span>
        ) : null}
        {d.goal ? (
          <span className="rounded-full bg-cream-deep px-2.5 py-0.5 text-xs text-ink-soft">
            goal: {d.goal}
          </span>
        ) : null}
        {d.occurredOn ? (
          <span className="inline-flex items-center gap-1 text-xs text-ink-faint">
            <CalendarDays className="size-3.5" />
            {d.occurredOn}
          </span>
        ) : null}
      </div>
      {d.noteBody ? (
        <p className="leading-relaxed text-ink-soft">
          Remembered: “{d.noteBody}”
        </p>
      ) : null}
    </div>
  );
}

function ClosedDetail({ d }: { d: ActivityEvent["detail"] }) {
  return (
    <div className="text-sm text-ink-soft">
      <span className="rounded-full bg-cream-deep px-2.5 py-0.5 text-xs">
        {d.status}
      </span>
      {d.outcomeNote ? (
        <p className="mt-2 leading-relaxed">{d.outcomeNote}</p>
      ) : null}
    </div>
  );
}

function ConnectionDetail({ d }: { d: ActivityEvent["detail"] }) {
  return (
    <div className="space-y-2 text-sm text-ink-soft">
      <div className="flex flex-wrap gap-2">
        {d.metAt ? (
          <span className="rounded-full bg-cream-deep px-2.5 py-0.5 text-xs text-ink-soft">
            met at {d.metAt}
          </span>
        ) : null}
        {d.topics ? (
          <span className="rounded-full bg-cream-deep px-2.5 py-0.5 text-xs text-ink-soft">
            talked about {d.topics}
          </span>
        ) : null}
      </div>
      {d.hook ? <p className="leading-relaxed">Hook: {d.hook}</p> : null}
      {d.noteBody ? (
        <p className="leading-relaxed text-ink-soft">Remembered: “{d.noteBody}”</p>
      ) : null}
    </div>
  );
}

function FollowUpDetail({ d }: { d: ActivityEvent["detail"] }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
        <span className="inline-flex items-center gap-1.5">
          <Database className="size-3.5 text-sage" />
          recalled {d.memoryCount}{" "}
          {d.memoryCount === 1 ? "memory" : "memories"} from{" "}
          {d.source === "hydra" ? "HydraDB" : "Postgres"}
        </span>
      </div>
      {d.message ? (
        <div className="rounded-xl border border-connect-ink/30 bg-connect/30 p-3">
          <p className="text-xs font-medium text-connect-ink">Drafted message</p>
          <p className="mt-1 text-sm leading-relaxed text-ink">{d.message}</p>
          {d.timing ? (
            <p className="mt-2 text-xs text-ink-faint">Suggested: {d.timing}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function EventRow({ e }: { e: ActivityEvent }) {
  const meta = KIND_META[e.kind] ?? KIND_META.intake;
  const Icon = meta.icon;
  const [open, setOpen] = React.useState(false);
  const hasDetail = e.detail && Object.keys(e.detail).length > 0;

  return (
    <motion.li variants={fadeRise} className="relative pl-12">
      {/* node on the rail */}
      <span
        className={`absolute left-2.5 top-1 flex size-7 items-center justify-center rounded-full border bg-paper ${meta.ring}`}
      >
        <span
          className={`flex size-7 items-center justify-center rounded-full ${meta.tint}`}
        >
          <Icon className="size-3.5" />
        </span>
      </span>

      <div className="rounded-2xl border border-line bg-paper/70 shadow-soft">
        <button
          onClick={() => hasDetail && setOpen((o) => !o)}
          className="flex w-full items-start justify-between gap-3 p-4 text-left"
          aria-expanded={open}
        >
          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-wide text-ink-faint">
                {meta.label}
              </span>
              <span className="text-[11px] text-ink-faint">·</span>
              <span
                className="text-[11px] text-ink-faint"
                suppressHydrationWarning
              >
                {timeAgo(e.createdAt)}
              </span>
            </div>
            <p className="text-[0.97rem] leading-snug text-ink">{e.summary}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {e.tabId ? (
              <Link
                href={`/tabs/${e.tabId}`}
                onClick={(ev) => ev.stopPropagation()}
                className="text-ink-faint transition-colors hover:text-sage"
                aria-label="Open tab"
              >
                <ArrowUpRight className="size-4" />
              </Link>
            ) : null}
            {hasDetail ? (
              <ChevronDown
                className={`size-4 text-ink-faint transition-transform ${
                  open ? "rotate-180" : ""
                }`}
              />
            ) : null}
          </div>
        </button>

        <AnimatePresence initial={false}>
          {open && hasDetail ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div className="border-t border-line-soft px-4 py-4">
                {e.kind === "deliberation" ? (
                  <DeliberationDetail d={e.detail} />
                ) : e.kind === "tab_closed" ? (
                  <ClosedDetail d={e.detail} />
                ) : e.kind === "connection" ? (
                  <ConnectionDetail d={e.detail} />
                ) : e.kind === "follow_up" ? (
                  <FollowUpDetail d={e.detail} />
                ) : (
                  <IntakeDetail d={e.detail} />
                )}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.li>
  );
}

export function ActivityTimeline({ events }: { events: ActivityEvent[] }) {
  return (
    <motion.ul
      initial="hidden"
      animate="show"
      variants={staggerContainer(0.07)}
      className="relative space-y-3 before:absolute before:left-[23px] before:top-2 before:bottom-2 before:w-px before:bg-line"
    >
      {events.map((e) => (
        <EventRow key={e.id} e={e} />
      ))}
    </motion.ul>
  );
}
