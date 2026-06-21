"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ArrowRight, RotateCcw, CalendarDays } from "lucide-react";
import { Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { KindBadge } from "@/components/ui/badge";
import { KIND_OPTIONS, GOAL_OPTIONS, type Kind, type Goal } from "@/lib/kinds";
import { createTabFromIntake } from "@/app/actions";
import { fadeRise, exhaleEase } from "@/lib/motion";
import { formatEntryDate } from "@/lib/utils";

type Draft = {
  personId: string | null;
  personName: string;
  isNewPerson: boolean;
  relationshipGuess: string;
  title: string;
  description: string;
  kind: Kind;
  goal: Goal;
  occurredOn: string | null;
  whenText: string | null;
  noteBody: string;
  confidence: number;
};

const PROMPTS = [
  "Jamie went quiet again after I told her my news…",
  "I think I finally owe Dad an apology for Christmas…",
  "Marc took credit for my work again and I froze…",
];

export function ThoughtIntake() {
  const [thought, setThought] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [placeholder] = React.useState(
    () => PROMPTS[Math.floor(thought.length) % PROMPTS.length] ?? PROMPTS[0],
  );

  async function interpret() {
    if (!thought.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thought }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Could not read that.");
      setDraft(data.draft as Draft);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setDraft(null);
    setError(null);
  }

  return (
    <div className="rounded-2xl border border-line bg-paper/70 shadow-soft">
      <AnimatePresence mode="wait">
        {!draft ? (
          <motion.div
            key="intake"
            initial="hidden"
            animate="show"
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
            variants={fadeRise}
            className="p-5 sm:p-6"
          >
            <div className="mb-3 flex items-start gap-2 text-sm text-ink-soft">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-sage" />
              <span className="min-w-0">
                Just say what happened. The agent will sort it into a tab.
              </span>
            </div>
            <Textarea
              value={thought}
              onChange={(e) => setThought(e.target.value)}
              placeholder={placeholder}
              className="min-h-24 border-line-soft bg-cream/40 text-[1.02rem]"
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") interpret();
              }}
            />
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="order-2 text-xs leading-relaxed text-ink-faint sm:order-1">
                Names a person, a kind, a goal, and when it happened — on its own.
              </span>
              <Button
                onClick={interpret}
                disabled={!thought.trim() || loading}
                className="order-1 w-full shrink-0 sm:order-2 sm:w-auto"
              >
                {loading ? (
                  <>
                    <Sparkles className="size-4 animate-pulse" />
                    Reading…
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" />
                    Sort into a tab
                  </>
                )}
              </Button>
            </div>
            {error ? (
              <p className="mt-3 text-sm text-clay">{error}</p>
            ) : null}
          </motion.div>
        ) : (
          <motion.form
            key="preview"
            action={createTabFromIntake}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: exhaleEase } }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            className="p-5 sm:p-6"
          >
            <div className="mb-4 flex items-center gap-2 text-sm text-ink-soft">
              <Sparkles className="size-4 text-sage" />
              <span>Here&apos;s what I understood — open it, or tweak first.</span>
            </div>

            {/* hidden values the agent decided */}
            {draft.personId ? (
              <input type="hidden" name="personId" value={draft.personId} />
            ) : null}
            <input type="hidden" name="personName" value={draft.personName} />
            <input
              type="hidden"
              name="relationshipGuess"
              value={draft.relationshipGuess}
            />
            <input type="hidden" name="noteBody" value={draft.noteBody} />
            <input
              type="hidden"
              name="occurredOn"
              value={draft.occurredOn ?? ""}
            />

            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-tint px-2.5 py-1 text-xs font-medium text-sage-deep">
                {draft.personName}
                <span className="text-sage/70">· {draft.relationshipGuess}</span>
              </span>
              {draft.isNewPerson ? (
                <span className="rounded-full bg-clay-tint px-2 py-1 text-xs font-medium text-clay">
                  new person
                </span>
              ) : null}
              {draft.occurredOn || draft.whenText ? (
                <span className="inline-flex items-center gap-1 text-xs text-ink-faint">
                  <CalendarDays className="size-3.5" />
                  {draft.occurredOn
                    ? formatEntryDate(draft.occurredOn)
                    : draft.whenText}
                </span>
              ) : null}
            </div>

            <label className="mb-1 block text-xs font-medium text-ink-soft">
              Title
            </label>
            <input
              name="title"
              defaultValue={draft.title}
              className="mb-4 w-full rounded-xl border border-line bg-cream/40 px-3.5 py-2.5 font-serif text-lg text-ink focus:border-sage-soft focus:outline-none"
            />

            <label className="mb-1 block text-xs font-medium text-ink-soft">
              What&apos;s unresolved
            </label>
            <textarea
              name="description"
              defaultValue={draft.description}
              className="mb-4 min-h-20 w-full resize-y rounded-xl border border-line bg-cream/40 px-3.5 py-2.5 leading-relaxed text-ink focus:border-sage-soft focus:outline-none"
            />

            <div className="mb-5 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-soft">
                  Kind
                </label>
                <select
                  name="kind"
                  defaultValue={draft.kind}
                  className="h-11 w-full rounded-xl border border-line bg-cream/40 px-3 text-ink focus:border-sage-soft focus:outline-none"
                >
                  {KIND_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-soft">
                  Goal
                </label>
                <select
                  name="goal"
                  defaultValue={draft.goal}
                  className="h-11 w-full rounded-xl border border-line bg-cream/40 px-3 text-ink focus:border-sage-soft focus:outline-none"
                >
                  {GOAL_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 text-sm text-ink-faint transition-colors hover:text-ink-soft"
              >
                <RotateCcw className="size-3.5" />
                Start over
              </button>
              <div className="flex items-center gap-2">
                <KindBadge kind={draft.kind} />
                <Button type="submit">
                  Open this tab
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
