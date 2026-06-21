import * as React from "react";
import { cn } from "@/lib/utils";
import { KINDS, type Kind } from "@/lib/kinds";

export function Badge({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        className,
      )}
      {...props}
    />
  );
}

export function KindBadge({ kind }: { kind: Kind }) {
  const meta = KINDS[kind];
  const Icon = meta.icon;
  return (
    <Badge className={meta.chip}>
      <Icon className="size-3.5" />
      {meta.label}
    </Badge>
  );
}
