import { X } from "lucide-react";
import { useEffect, useId } from "react";
import Button from "../../components/Button";
import { useLeaveDemo } from "./useLeaveDemo";

/** Tells a demo visitor that nothing can be saved, and offers the way out. */
export default function DemoPromptModal({ onClose }: { onClose: () => void }) {
  const titleId = useId();
  const leaveDemo = useLeaveDemo();

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  async function choose(to: "/login" | "/signup") {
    if (await leaveDemo(to)) onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ backgroundColor: "var(--color-bg-scrim)" }}
      role="presentation"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm rounded-2xl p-6 sm:p-8"
        style={{
          backgroundColor: "var(--color-bg-card)",
          boxShadow: "var(--shadow-card)",
          border: "1px solid var(--color-border-soft)",
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 rounded p-1 hover:opacity-70"
          style={{ color: "var(--color-text-primary)" }}
        >
          <X size={18} aria-hidden="true" />
        </button>

        <h2
          id={titleId}
          className="pr-6 font-display text-lg font-bold"
          style={{ color: "var(--color-text-primary)" }}
        >
          Log in or create an account
        </h2>
        <p
          className="mt-3 text-sm"
          style={{ color: "var(--color-text-secondary)" }}
        >
          This is a demo account, so nothing can be saved or changed. Log in or
          create an account to track your own money.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Button
            autoFocus
            variant="secondary"
            onClick={() => choose("/login")}
          >
            Log in
          </Button>
          <Button variant="primary" onClick={() => choose("/signup")}>
            Create account
          </Button>
        </div>
      </div>
    </div>
  );
}
