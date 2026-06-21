"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Sparkles, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { DraftCard } from "@/components/DraftCard";
import { closeTab } from "@/app/actions";
import { exhaleEase } from "@/lib/motion";

type Phase = "idle" | "loading" | "ready" | "error";

export function FollowUpView({ tabId }: { tabId: string }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [draft, setDraft] = useState("");
  const [timing, setTiming] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);

  async function generate() {
    setPhase("loading");
    setError(null);
    try {
      const res = await fetch("/api/follow-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tabId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Could not draft.");
      setDraft(data.message ?? "");
      setTiming(data.timing ?? "");
      setPhase("ready");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setPhase("error");
    }
  }

  async function handleClose() {
    setClosing(true);
    if (draft) {
      try {
        await navigator.clipboard.writeText(draft);
      } catch {
        /* ignore */
      }
    }
    try {
      await closeTab(tabId, "closed", draft || "Reached out.");
    } catch {
      /* ignore */
    }
    setTimeout(() => router.push("/"), 700);
  }

  if (phase === "idle" || phase === "loading") {
    return (
      <Card>
        <CardBody className="flex flex-col items-center gap-4 py-10 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-connect text-connect-ink">
            <Send className="size-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl text-ink">Draft a follow-up</h2>
            <p className="mx-auto max-w-sm text-ink-soft">
              I&apos;ll pull up what you talked about and write a short note that
              helps them remember you.
            </p>
          </div>
          <Button size="lg" onClick={generate} disabled={phase === "loading"}>
            {phase === "loading" ? (
              <>
                <Sparkles className="size-4 animate-pulse" />
                Remembering…
              </>
            ) : (
              <>
                <Sparkles className="size-4" />
                Draft a follow-up
              </>
            )}
          </Button>
        </CardBody>
      </Card>
    );
  }

  if (phase === "error") {
    return (
      <Card>
        <CardBody className="space-y-4 text-center">
          <p className="text-ink-soft">{error}</p>
          <Button onClick={generate}>Try again</Button>
        </CardBody>
      </Card>
    );
  }

  return (
    <motion.div
      animate={closing ? { opacity: 0, y: -10, scale: 0.99 } : {}}
      transition={{ duration: 0.6, ease: exhaleEase }}
      className="space-y-5"
    >
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: exhaleEase }}
          className="space-y-5"
        >
          {draft ? (
            <DraftCard key={draft} initial={draft} onChange={setDraft} />
          ) : null}

          {timing ? (
            <div className="flex items-center justify-center gap-2 text-sm text-ink-soft">
              <Clock className="size-4 text-connect-ink" />
              <span>
                Suggested: <span className="text-ink">{timing}</span>
              </span>
            </div>
          ) : null}

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:justify-center">
            <Button onClick={handleClose} disabled={closing}>
              Copy &amp; close tab
            </Button>
            <Button variant="secondary" onClick={generate} disabled={closing}>
              Redraft
            </Button>
            <Button
              variant="ghost"
              onClick={() => router.push("/")}
              disabled={closing}
            >
              Keep open
            </Button>
          </div>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
