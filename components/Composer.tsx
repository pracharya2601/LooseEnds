"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PenLine, Handshake } from "lucide-react";
import { ThoughtIntake } from "@/components/ThoughtIntake";
import { ConnectionRecorder } from "@/components/ConnectionRecorder";
import { cn } from "@/lib/utils";

type Mode = "reflect" | "connect";

export function Composer() {
  const [mode, setMode] = React.useState<Mode>("reflect");

  const seg = (active: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
      active
        ? "bg-sage text-cream shadow-soft"
        : "text-ink-soft hover:text-ink",
    );

  return (
    <div className="mb-9">
      <div className="mb-4 inline-flex rounded-full border border-line bg-paper/70 p-1">
        <button
          type="button"
          onClick={() => setMode("reflect")}
          className={seg(mode === "reflect")}
        >
          <PenLine className="size-4" />
          Open a tab
        </button>
        <button
          type="button"
          onClick={() => setMode("connect")}
          className={seg(mode === "connect")}
        >
          <Handshake className="size-4" />
          Just met someone
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={mode}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25 }}
        >
          {mode === "reflect" ? <ThoughtIntake /> : <ConnectionRecorder />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
