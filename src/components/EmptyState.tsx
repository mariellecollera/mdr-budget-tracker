import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Shown where a list has nothing in it. */
export default function EmptyState({
  icon: Icon,
  title,
  body,
  boxed = false,
  children,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  /** Draws it as a dashed box with the icon in a circle, for use in a card. */
  boxed?: boolean;
  /** An optional action under the text. */
  children?: ReactNode;
}) {
  if (boxed) {
    return (
      <div
        className="flex flex-col items-center gap-3 rounded-2xl p-8 text-center"
        style={{ border: "1.5px dashed var(--color-border-soft)" }}
      >
        <span
          className="flex size-11 items-center justify-center rounded-full"
          style={{
            backgroundColor: "var(--color-bg-input)",
            color: "var(--color-text-primary)",
          }}
        >
          <Icon size={20} aria-hidden="true" />
        </span>
        <p
          className="font-display text-sm"
          style={{ color: "var(--color-text-primary)" }}
        >
          {title}
        </p>
        <p
          className="max-w-md text-sm"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {body}
        </p>
        {children}
      </div>
    );
  }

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
      <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
        {body}
      </p>
      {children}
    </div>
  );
}
