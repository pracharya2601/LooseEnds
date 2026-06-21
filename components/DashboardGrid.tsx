"use client";

import { motion } from "framer-motion";
import { TabCard, type TabCardData } from "@/components/TabCard";
import { staggerContainer } from "@/lib/motion";

export function DashboardGrid({ tabs }: { tabs: TabCardData[] }) {
  return (
    <motion.div
      variants={staggerContainer(0.09)}
      initial="hidden"
      animate="show"
      className="grid gap-4 sm:grid-cols-2"
    >
      {tabs.map((tab) => (
        <TabCard key={tab.id} tab={tab} />
      ))}
    </motion.div>
  );
}
