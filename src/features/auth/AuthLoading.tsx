/** Shown while Supabase restores the saved session. */
export default function AuthLoading() {
  return (
    <p
      role="status"
      className="flex min-h-screen items-center justify-center font-display text-sm"
      style={{ color: "var(--color-text-secondary)" }}
    >
      Checking your badge…
    </p>
  );
}
