"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { KindBadge } from "@/components/ui/badge";
import { KINDS, type Kind } from "@/lib/kinds";
import { relativeAge, cn } from "@/lib/utils";
import { fadeRise } from "@/lib/motion";

export type TabCardData = {
  id: string;
  title: string;
  kind: Kind;
  openedAt: string;
  personName: string;
};

export function TabCard({ tab }: { tab: TabCardData }) {
  const meta = KINDS[tab.kind];
  return (
    <motion.div variants={fadeRise} whileHover={{ y: -3 }} className="list-none">
      <Link href={`/tabs/${tab.id}`} className="block focus-visible:outline-none">
        <div className="group relative overflow-hidden rounded-2xl border border-line bg-paper shadow-soft transition-shadow duration-300 hover:shadow-lift">
          <div className={cn("absolute inset-y-0 left-0 w-1.5", meta.bar)} />
          <div
            className={cn(
              "absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100",
              meta.wash,
            )}
          />
          <div className="relative p-5 pl-7">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-ink-soft">
                {tab.personName}
              </p>
              <KindBadge kind={tab.kind} />
            </div>
            <h3 className="mt-2 font-serif text-xl leading-snug text-ink">
              {tab.title}
            </h3>
            <p className="mt-3 text-xs text-ink-faint">
              {relativeAge(tab.openedAt)}
            </p>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
