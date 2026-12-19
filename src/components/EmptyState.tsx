import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Shown where a list has nothing in it. */
export default function EmptyState({
  icon: Icon,
  title,
  body,
  children,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  /** An optional action under the text. */
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <Icon
        size={32}
        aria-hidden="true"
        style={{ color: "var(--color-text-secondary)" }}
      />
      <p
        className="font-display text-sm"
        style={{ color: "var(--color-text-primary)" }}
      >
        {title}
      </p>
      <p
        className="text-sm"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {body}
      </p>
      {children}
    </div>
  );
}
