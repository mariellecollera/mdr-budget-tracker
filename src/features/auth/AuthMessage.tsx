import type { ReactNode } from "react";

/** A message about the whole form: a failed request, or a heads-up. */
export default function AuthMessage({
  tone = "error",
  children,
}: {
  tone?: "error" | "notice";
  children: ReactNode;
}) {
  const isError = tone === "error";
  return (
    <p
      role={isError ? "alert" : "status"}
      className="text-sm font-medium"
      style={{
        color: isError
          ? "var(--color-expense-text)"
          : "var(--color-text-primary)",
      }}
    >
      {children}
    </p>
  );
}
