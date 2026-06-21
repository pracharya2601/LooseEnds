import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "opened 12 days ago" style relative age. */
export function relativeAge(from: Date | string, now: Date = new Date()): string {
  const then = typeof from === "string" ? new Date(from) : from;
  const days = Math.floor((now.getTime() - then.getTime()) / 86_400_000);
  if (days <= 0) return "opened today";
  if (days === 1) return "opened yesterday";
  if (days < 7) return `opened ${days} days ago`;
  const weeks = Math.floor(days / 7);
  if (weeks === 1) return "opened 1 week ago";
  if (days < 30) return `opened ${weeks} weeks ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "opened 1 month ago" : `opened ${months} months ago`;
}

/** Format a date as "May 30" / "May 30, 2026". */
export function formatEntryDate(d: Date | string, withYear = false): string {
  // A bare YYYY-MM-DD parses as UTC midnight and can render a day early in
  // negative-offset timezones — anchor it to local noon so the date is stable.
  const date =
    typeof d === "string"
      ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T12:00:00` : d)
      : d;
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    ...(withYear ? { year: "numeric" } : {}),
  });
}
