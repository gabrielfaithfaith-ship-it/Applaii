import { cn } from "@/lib/utils";

/**
 * A margin bracket framing a citation block: the two marks that turn a line
 * of text into a checked piece of evidence. Flat, single-colour, legible at
 * favicon size.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      className={cn("shrink-0", className)}
    >
      <path d="M5.5 14.5v-9h9" stroke="currentColor" strokeWidth="2.2" />
      <rect x="15" y="15" width="4.5" height="4.5" fill="currentColor" />
    </svg>
  );
}
