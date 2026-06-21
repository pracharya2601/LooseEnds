"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Mic,
  Square,
  Handshake,
  ArrowRight,
  Info,
  Sparkles,
  Check,
  Cloud,
  RotateCcw,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createConnectionsBulk } from "@/app/actions";

// --- Minimal Web Speech API typing (not in standard lib.dom) ----------------
interface SpeechResultAlt {
  transcript: string;
}
interface SpeechResult {
  isFinal: boolean;
  0: SpeechResultAlt;
}
interface SpeechResultEvent {
  resultIndex: number;
  results: ArrayLike<SpeechResult>;
}
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}
type SRCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SRCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SRCtor;
    webkitSpeechRecognition?: SRCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

type Draft = {
  personId: string | null;
  personName: string;
  isNewPerson: boolean;
  relationshipGuess: string;
  metAt: string;
  topics: string;
  hook: string;
  occurredOn: string;
  confidence: number;
  missing: string[];
};
type ReviewItem = Draft & { include: boolean };

type Phase = "record" | "loading" | "review" | "error";
type SaveStatus = "idle" | "saving" | "saved";

export function ConnectionRecorder() {
  const [phase, setPhase] = React.useState<Phase>("record");
  const [transcript, setTranscript] = React.useState("");
  const [interim, setInterim] = React.useState("");
  const [recording, setRecording] = React.useState(false);
  const [supported, setSupported] = React.useState(true);
  const [saveStatus, setSaveStatus] = React.useState<SaveStatus>("idle");
  const [items, setItems] = React.useState<ReviewItem[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  const recRef = React.useRef<SpeechRecognitionLike | null>(null);
  const wantRef = React.useRef(false);
  const loadedRef = React.useRef(false);
  const lastSavedRef = React.useRef("");
  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load today's saved draft so a refresh resumes mid-conversation.
  React.useEffect(() => {
    setSupported(getRecognitionCtor() !== null);
    (async () => {
      try {
        const res = await fetch("/api/recording");
        const data = await res.json();
        if (typeof data.transcript === "string" && data.transcript) {
          setTranscript(data.transcript);
          lastSavedRef.current = data.transcript;
        }
      } catch {
        /* ignore */
      } finally {
        loadedRef.current = true;
      }
    })();
    return () => {
      wantRef.current = false;
      try {
        recRef.current?.stop();
      } catch {
        /* ignore */
      }
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  // Debounced autosave of the live transcript to the backend.
  React.useEffect(() => {
    if (!loadedRef.current) return;
    if (transcript === lastSavedRef.current) return;
    setSaveStatus("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await fetch("/api/recording", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transcript }),
        });
        lastSavedRef.current = transcript;
        setSaveStatus("saved");
      } catch {
        setSaveStatus("idle");
      }
    }, 1000);
  }, [transcript]);

  function start() {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setSupported(false);
      return;
    }
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    rec.onresult = (e) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalChunk += r[0].transcript;
        else interimChunk += r[0].transcript;
      }
      if (finalChunk) setTranscript((t) => (t ? t + " " : "") + finalChunk.trim());
      setInterim(interimChunk);
    };
    rec.onerror = () => {
      /* onend decides whether to restart */
    };
    rec.onend = () => {
      if (wantRef.current) {
        try {
          rec.start();
        } catch {
          /* ignore */
        }
      } else {
        setRecording(false);
        setInterim("");
      }
    };
    recRef.current = rec;
    wantRef.current = true;
    try {
      rec.start();
      setRecording(true);
    } catch {
      /* ignore */
    }
  }

  function stop() {
    wantRef.current = false;
    try {
      recRef.current?.stop();
    } catch {
      /* ignore */
    }
    setRecording(false);
    setInterim("");
  }

  async function generate() {
    stop();
    const text = transcript.trim();
    if (!text) return;
    setPhase("loading");
    setError(null);
    try {
      const res = await fetch("/api/recording/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Could not generate.");
      const list = (data.connections as Draft[]) ?? [];
      setItems(list.map((d) => ({ ...d, include: true })));
      setPhase("review");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setPhase("error");
    }
  }

  function reset() {
    setPhase("record");
    setItems([]);
    setError(null);
  }

  function patch(i: number, patch: Partial<ReviewItem>) {
    setItems((arr) => arr.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  }

  // ----------------------------------------------------------------- review --
  if (phase === "review") {
    const included = items.filter((it) => it.include);
    // Only named items get saved; a nameless one shouldn't block the rest.
    const saveable = included.filter((it) => it.personName.trim());
    const payload = JSON.stringify(
      saveable.map((it) => ({
        personId: it.personId,
        personName: it.personName,
        relationshipGuess: it.relationshipGuess,
        metAt: it.metAt,
        topics: it.topics,
        hook: it.hook,
        occurredOn: it.occurredOn,
      })),
    );

    return (
      <form
        action={createConnectionsBulk}
        className="rounded-2xl border border-line bg-paper/70 p-5 shadow-soft sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2 text-sm text-ink-soft">
          <Sparkles className="size-4 text-connect-ink" />
          <span>
            I found {items.length}{" "}
            {items.length === 1 ? "person" : "people"}{" "}
            in today&apos;s recording. Keep the ones you want.
          </span>
        </div>

        {items.length === 0 ? (
          <p className="py-6 text-center text-ink-soft">
            I couldn&apos;t pick out a distinct person. Add a bit more and try
            again.
          </p>
        ) : (
          <div className="space-y-3">
            {items.map((it, i) => {
              const needsName = it.include && !it.personName.trim();
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.04 }}
                  className={`rounded-xl border p-4 transition-colors ${
                    it.include
                      ? "border-connect-ink/30 bg-connect/20"
                      : "border-line bg-cream/30 opacity-60"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        value={it.personName}
                        onChange={(e) => patch(i, { personName: e.target.value })}
                        placeholder={
                          needsName ? "Who was this? (name missing)" : "Name"
                        }
                        className={`w-44 rounded-lg border bg-paper/70 px-2.5 py-1.5 text-sm font-medium text-ink focus:outline-none ${
                          needsName
                            ? "border-clay-soft focus:border-clay"
                            : "border-line focus:border-sage-soft"
                        }`}
                      />
                      {needsName ? (
                        <span className="text-[11px] text-clay">
                          add a name to save
                        </span>
                      ) : !it.isNewPerson && it.personName ? (
                        <span className="rounded-full bg-sage-tint px-2 py-0.5 text-[11px] text-sage-deep">
                          known
                        </span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => patch(i, { include: !it.include })}
                      className="text-ink-faint transition-colors hover:text-ink"
                      aria-label={it.include ? "Drop" : "Keep"}
                    >
                      {it.include ? (
                        <X className="size-4" />
                      ) : (
                        <Check className="size-4" />
                      )}
                    </button>
                  </div>

                  <input
                    value={it.metAt}
                    onChange={(e) => patch(i, { metAt: e.target.value })}
                    placeholder="where you met (optional)"
                    className="mb-2 w-full rounded-lg border border-line bg-paper/70 px-2.5 py-1.5 text-sm text-ink focus:border-sage-soft focus:outline-none"
                  />
                  <textarea
                    value={it.topics}
                    onChange={(e) => patch(i, { topics: e.target.value })}
                    placeholder="what you talked about"
                    className="mb-2 min-h-16 w-full resize-y rounded-lg border border-line bg-paper/70 px-2.5 py-1.5 text-sm leading-relaxed text-ink focus:border-sage-soft focus:outline-none"
                  />
                  <input
                    value={it.hook}
                    onChange={(e) => patch(i, { hook: e.target.value })}
                    placeholder="follow up on… (optional)"
                    className="w-full rounded-lg border border-line bg-paper/70 px-2.5 py-1.5 text-sm text-ink focus:border-sage-soft focus:outline-none"
                  />
                </motion.div>
              );
            })}
          </div>
        )}

        <input type="hidden" name="payload" value={payload} />

        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 text-sm text-ink-faint transition-colors hover:text-ink-soft"
          >
            <RotateCcw className="size-3.5" />
            Back to recording
          </button>
          <Button type="submit" disabled={saveable.length === 0}>
            Save {saveable.length}{" "}
            {saveable.length === 1 ? "connection" : "connections"}
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </form>
    );
  }

  // ------------------------------------------------------------------ error --
  if (phase === "error") {
    return (
      <div className="rounded-2xl border border-line bg-paper/70 p-6 text-center shadow-soft">
        <p className="text-ink-soft">{error}</p>
        <div className="mt-4 flex justify-center gap-3">
          <Button variant="secondary" onClick={reset}>
            Back to recording
          </Button>
          {transcript.trim() ? <Button onClick={generate}>Try again</Button> : null}
        </div>
      </div>
    );
  }

  // ----------------------------------------------------------------- record --
  const loading = phase === "loading";
  return (
    <div className="rounded-2xl border border-line bg-paper/70 p-5 shadow-soft sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-ink-soft">
          <Handshake className="size-4 text-connect-ink" />
          <span>
            Record your conversations — saved as you go. Generate when you&apos;re
            done.
          </span>
        </div>
        {saveStatus === "saving" ? (
          <span className="inline-flex items-center gap-1 text-xs text-ink-faint">
            <Cloud className="size-3.5" /> Saving…
          </span>
        ) : saveStatus === "saved" ? (
          <span className="inline-flex items-center gap-1 text-xs text-sage">
            <Check className="size-3.5" /> Saved
          </span>
        ) : null}
      </div>

      <div className="flex flex-col items-center gap-3 py-2">
        {supported ? (
          <button
            type="button"
            onClick={recording ? stop : start}
            disabled={loading}
            className={`flex size-16 items-center justify-center rounded-full transition-all ${
              recording
                ? "bg-clay text-cream shadow-lift"
                : "bg-connect text-connect-ink shadow-soft hover:brightness-95"
            }`}
            aria-label={recording ? "Stop recording" : "Start recording"}
          >
            {recording ? (
              <Square className="size-6 fill-current" />
            ) : (
              <Mic className="size-7" />
            )}
          </button>
        ) : null}

        <div className="h-5 text-xs">
          {recording ? (
            <span className="inline-flex items-center gap-2 text-clay">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-clay/60" />
                <span className="relative inline-flex size-2.5 rounded-full bg-clay" />
              </span>
              Listening… tap to stop
            </span>
          ) : transcript ? (
            <span className="text-ink-faint">Tap to add more</span>
          ) : supported ? (
            <span className="text-ink-faint">Tap to start recording</span>
          ) : null}
        </div>
      </div>

      <textarea
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        placeholder={
          supported
            ? "Your conversations will appear here as you talk…"
            : "Voice capture needs Chrome or Edge — type the conversation here."
        }
        className="mt-2 min-h-28 w-full resize-y rounded-xl border border-line bg-cream/40 px-3.5 py-2.5 leading-relaxed text-ink placeholder:text-ink-faint focus:border-sage-soft focus:outline-none"
      />
      {interim ? (
        <p className="mt-1.5 px-1 text-sm italic text-ink-faint">{interim}</p>
      ) : null}

      {!supported ? (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-faint">
          <Info className="size-3.5" />
          Voice capture needs Chrome or Edge — you can type it instead.
        </p>
      ) : null}

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-xs text-ink-faint">
          One recording can hold everyone you met today.
        </span>
        <Button onClick={generate} disabled={!transcript.trim() || loading}>
          {loading ? (
            <>
              <Sparkles className="size-4 animate-pulse" />
              Finding people…
            </>
          ) : (
            <>
              <Sparkles className="size-4" />
              Generate connections
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
