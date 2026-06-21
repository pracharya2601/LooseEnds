"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Wind, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { CommitteeVoice } from "@/components/CommitteeVoice";
import { DraftCard } from "@/components/DraftCard";
import { VOICES, type VoiceKey } from "@/lib/prompts";
import { closeTab } from "@/app/actions";
import { exhaleEase } from "@/lib/motion";

type Phase = "idle" | "streaming" | "ready" | "error";
type Synthesis = {
  perspective: string;
  draft_message: string;
  next_action: string;
};

export function ReflectionView({ tabId }: { tabId: string }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [voices, setVoices] = useState<Partial<Record<VoiceKey, string>>>({});
  const [synthesis, setSynthesis] = useState<Synthesis | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [extra, setExtra] = useState("");

  async function startDeliberation() {
    setPhase("streaming");
    setVoices({});
    setSynthesis(null);
    setError(null);

    try {
      const res = await fetch("/api/deliberate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tabId, extra: extra.trim() || undefined }),
      });
      if (!res.body) throw new Error("No response stream");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() ?? "";
        for (const part of parts) {
          const line = part.trim();
          if (!line.startsWith("data:")) continue;
          handleEvent(JSON.parse(line.slice(5).trim()));
        }
      }
    } catch {
      setError("The Committee couldn't convene. Try again.");
      setPhase("error");
    }
  }

  function handleEvent(ev: {
    type: string;
    key?: VoiceKey;
    text?: string;
    message?: string;
    perspective?: string;
    draft_message?: string;
    next_action?: string;
  }) {
    switch (ev.type) {
      case "voice":
        if (ev.key) setVoices((p) => ({ ...p, [ev.key!]: ev.text ?? "" }));
        break;
      case "synthesis": {
        const s: Synthesis = {
          perspective: ev.perspective ?? "",
          draft_message: ev.draft_message ?? "",
          next_action: ev.next_action ?? "",
        };
        setSynthesis(s);
        setDraft(s.draft_message);
        break;
      }
      case "done":
        setPhase("ready");
        break;
      case "error":
        setError(ev.message ?? "Something went wrong.");
        setPhase("error");
        break;
    }
  }

  async function handleClose(status: "closed" | "released") {
    setClosing(true);
    const note =
      status === "released"
        ? "Chose to let this one rest."
        : draft || "Reached out.";
    if (status === "closed" && draft) {
      try {
        await navigator.clipboard.writeText(draft);
      } catch {
        /* ignore */
      }
    }
    try {
      await closeTab(tabId, status, note);
    } catch {
      /* ignore */
    }
    setTimeout(() => router.push("/"), 700);
  }

  if (phase === "idle") {
    return (
      <Card>
        <CardBody className="space-y-6 py-9">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-sage-tint text-sage-deep">
              <Sparkles className="size-5" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-serif text-2xl text-ink">Ask the Committee</h2>
              <p className="mx-auto max-w-sm text-ink-soft">
                Four quiet voices will reflect on this — grounded in what
                you&apos;ve written before.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="extra"
              className="block text-sm font-medium text-ink-soft"
            >
              Anything else they should know?{" "}
              <span className="font-normal text-ink-faint">(optional)</span>
            </label>
            <Textarea
              id="extra"
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              placeholder="A detail that isn't in your notes — what just happened, how you're feeling right now…"
              className="min-h-20 bg-cream/40"
            />
          </div>

          <div className="flex justify-center">
            <Button size="lg" onClick={startDeliberation}>
              Ask the Committee
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  }

  if (phase === "error") {
    return (
      <Card>
        <CardBody className="space-y-4 text-center">
          <p className="text-ink-soft">{error}</p>
          <Button onClick={startDeliberation}>Try again</Button>
        </CardBody>
      </Card>
    );
  }

  return (
    <motion.div
      animate={closing ? { opacity: 0, y: -10, scale: 0.99 } : {}}
      transition={{ duration: 0.6, ease: exhaleEase }}
      className="space-y-6"
    >
      {/* The four voices */}
      <Card>
        <CardBody className="space-y-7">
          {VOICES.map((v) =>
            voices[v.key] ? (
              <CommitteeVoice key={v.key} voice={v.key} text={voices[v.key]} />
            ) : phase === "streaming" ? (
              <CommitteeVoice key={v.key} voice={v.key} pending />
            ) : null,
          )}
        </CardBody>
      </Card>

      {/* Synthesis */}
      <AnimatePresence>
        {synthesis ? (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: exhaleEase }}
            className="space-y-5"
          >
            <div className="rounded-2xl border border-line bg-sage-tint/40 p-6">
              <p className="font-serif text-lg italic leading-relaxed text-ink">
                {synthesis.perspective}
              </p>
            </div>

            {draft ? (
              <DraftCard
                key={synthesis.draft_message}
                initial={draft}
                onChange={setDraft}
              />
            ) : null}

            {synthesis.next_action ? (
              <div className="flex items-center justify-center gap-2 text-sm text-ink-soft">
                <ArrowRight className="size-4 text-clay" />
                <span>
                  Suggested:{" "}
                  <span className="text-ink">{synthesis.next_action}</span>
                </span>
              </div>
            ) : null}

            {/* Close actions */}
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:justify-center">
              <Button onClick={() => handleClose("closed")} disabled={closing}>
                Copy &amp; close tab
              </Button>
              <Button
                variant="clay"
                onClick={() => handleClose("released")}
                disabled={closing}
              >
                <Wind className="size-4" />
                Released — let it rest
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
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
