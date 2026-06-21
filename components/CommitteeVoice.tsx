"use client";

import { motion } from "framer-motion";
import { Heart, Eye, Compass, Shield, type LucideIcon } from "lucide-react";
import type { VoiceKey } from "@/lib/prompts";
import { cn } from "@/lib/utils";
import { exhaleEase } from "@/lib/motion";

const VOICE_UI: Record<
  VoiceKey,
  { label: string; blurb: string; icon: LucideIcon; ring: string; ink: string }
> = {
  tender: {
    label: "The Tender",
    blurb: "extends grace",
    icon: Heart,
    ring: "bg-apology/50 text-apology-ink",
    ink: "text-apology-ink",
  },
  honest: {
    label: "The Honest",
    blurb: "names what's underneath",
    icon: Eye,
    ring: "bg-clay-tint text-clay",
    ink: "text-clay",
  },
  steady: {
    label: "The Steady",
    blurb: "holds the long view",
    icon: Compass,
    ring: "bg-sage-tint text-sage-deep",
    ink: "text-sage-deep",
  },
  protector: {
    label: "The Protector",
    blurb: "guards your energy",
    icon: Shield,
    ring: "bg-silence/60 text-silence-ink",
    ink: "text-silence-ink",
  },
};

export function CommitteeVoice({
  voice,
  text,
  pending = false,
}: {
  voice: VoiceKey;
  text?: string;
  pending?: boolean;
}) {
  const ui = VOICE_UI[voice];
  const Icon = ui.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: exhaleEase }}
      className="flex gap-4"
    >
      <div
        className={cn(
          "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full",
          ui.ring,
        )}
      >
        <Icon className="size-[1.15rem]" />
      </div>
      <div className="min-w-0 flex-1 pb-1">
        <div className="flex items-baseline gap-2">
          <h3 className={cn("font-serif text-lg", ui.ink)}>{ui.label}</h3>
          <span className="text-xs text-ink-faint">{ui.blurb}</span>
        </div>
        {pending ? (
          <div className="mt-2 flex gap-1.5" aria-label="thinking">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="size-1.5 rounded-full bg-ink-faint"
                animate={{ opacity: [0.25, 1, 0.25] }}
                transition={{
                  duration: 1.1,
                  repeat: Infinity,
                  delay: i * 0.18,
                }}
              />
            ))}
          </div>
        ) : (
          <p className="mt-1.5 leading-relaxed text-ink/90">{text}</p>
        )}
      </div>
    </motion.div>
  );
}
