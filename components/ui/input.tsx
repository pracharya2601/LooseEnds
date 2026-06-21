import * as React from "react";
import { cn } from "@/lib/utils";

const base =
  "w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-ink placeholder:text-ink-faint shadow-[inset_0_1px_2px_rgba(44,40,34,0.03)] transition-colors duration-200 focus:border-sage-soft focus:outline-none";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(base, "h-11", className)} {...props} />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(base, "min-h-28 resize-y leading-relaxed", className)}
    {...props}
  />
));
Textarea.displayName = "Textarea";
