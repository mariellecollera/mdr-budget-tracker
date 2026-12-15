import { useId, type ReactNode } from "react";
import wordmark from "../../assets/mdr-wordmark.svg";

const wordmarkMask = `url("${wordmark}") center / 100% 100% no-repeat`;

interface AuthCardProps {
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
  /** Sits under the card, such as the demo link. */
  footer?: ReactNode;
}

/** The ID badge that frames log in, sign up and password reset. */
export default function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: AuthCardProps) {
  const titleId = useId();

  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center gap-5 px-4 py-6"
      style={{ backgroundColor: "var(--color-bg-app)" }}
    >
      <section
        aria-labelledby={titleId}
        className="w-full max-w-[420px] rounded-[32px]"
        style={{
          backgroundColor: "var(--color-bg-input)",
          border: "1px solid var(--color-border-soft)",
          boxShadow: "var(--shadow-panel)",
        }}
      >
        <div className="flex flex-col items-center gap-6 px-9 pt-5 pb-6">
          <div
            aria-hidden="true"
            className="h-[30px] w-[140px] rounded-[32px]"
            style={{
              backgroundColor: "var(--color-bg-app)",
              border: "1px solid var(--color-border-soft)",
              boxShadow: "var(--shadow-clip-slot)",
            }}
          />
          {/* Masked so the one wordmark file can take each theme's color. */}
          <span
            role="img"
            aria-label="MDR"
            className="h-[35.414px] w-[160px]"
            style={{
              backgroundColor: "var(--color-logo)",
              mask: wordmarkMask,
            }}
          />
        </div>

        <div className="flex flex-col gap-5 p-6">
          <div className="flex flex-col gap-2">
            <h1
              id={titleId}
              className="font-display text-xl"
              style={{ color: "var(--color-text-primary)" }}
            >
              {title}
            </h1>
            <p
              className="text-sm break-words"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {subtitle}
            </p>
          </div>
          {children}
        </div>
      </section>
      {footer}
    </main>
  );
}
