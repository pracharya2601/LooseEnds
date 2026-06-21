"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function DraftCard({
  initial,
  onChange,
  className,
}: {
  initial: string;
  onChange?: (value: string) => void;
  className?: string;
}) {
  const [value, setValue] = useState(initial);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  }

  return (
    <div
      className={cn(
        "rounded-2xl border border-line bg-cream/50 p-1.5 shadow-soft",
        className,
      )}
    >
      <div className="flex items-center justify-between px-3.5 pt-2.5">
        <span className="text-xs font-medium uppercase tracking-wide text-ink-faint">
          A message you could send
        </span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-sage-deep transition-colors hover:bg-sage-tint"
        >
          {copied ? (
            <>
              <Check className="size-3.5" /> Copied
            </>
          ) : (
            <>
              <Copy className="size-3.5" /> Copy
            </>
          )}
        </button>
      </div>
      <Textarea
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          onChange?.(e.target.value);
        }}
        className="min-h-32 border-0 bg-transparent text-[0.98rem] leading-relaxed shadow-none focus:border-0"
      />
    </div>
  );
}
