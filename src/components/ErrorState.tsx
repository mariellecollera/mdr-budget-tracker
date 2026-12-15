import Button from "./Button";

/** Shown where data failed to load, with a way to try again. */
export default function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-8">
      <p
        className="text-center text-sm"
        style={{ color: "var(--color-text-primary)" }}
      >
        {message} Check your connection and try again.
      </p>
      <Button variant="secondary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
