/** A pulsing block that holds a card's place while it loads. */
export default function Skeleton({ className = "h-20" }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={`animate-pulse rounded-2xl motion-reduce:animate-none ${className}`}
      style={{ backgroundColor: "var(--color-border-soft)" }}
    />
  );
}
