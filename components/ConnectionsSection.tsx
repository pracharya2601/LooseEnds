"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Handshake, Eye, EyeOff } from "lucide-react";
import { DashboardGrid } from "@/components/DashboardGrid";
import type { TabCardData } from "@/components/TabCard";

const KEY = "le_connections_open";

export function ConnectionsSection({
  connections,
}: {
  connections: TabCardData[];
}) {
  // Default open; read the saved preference after mount (avoids hydration drift).
  const [open, setOpen] = React.useState(true);
  React.useEffect(() => {
    const v = localStorage.getItem(KEY);
    if (v !== null) setOpen(v === "1");
  }, []);

  function toggle() {
    setOpen((o) => {
      const next = !o;
      try {
        localStorage.setItem(KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  if (connections.length === 0) return null;

  return (
    <section className="mt-12">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Handshake className="size-4 text-connect-ink" />
          <h2 className="font-serif text-2xl text-ink">Connections</h2>
          <span className="text-ink-faint">{connections.length}</span>
        </div>
        <button
          type="button"
          onClick={toggle}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-ink-soft transition-colors hover:bg-cream-deep/60 hover:text-ink"
        >
          {open ? (
            <>
              <EyeOff className="size-4" /> Hide
            </>
          ) : (
            <>
              <Eye className="size-4" /> Show
            </>
          )}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <DashboardGrid tabs={connections} />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
