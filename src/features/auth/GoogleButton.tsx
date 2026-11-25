import Button from "../../components/Button";

function Line() {
  return (
    <span
      aria-hidden="true"
      className="h-px flex-1"
      style={{ backgroundColor: "var(--color-border-soft)" }}
    />
  );
}

/** The "or" divider and the Google option under a form. */
export default function GoogleButton({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <>
      <div className="flex items-center gap-3">
        <Line />
        <span
          className="text-xs"
          style={{ color: "var(--color-text-secondary)" }}
        >
          or
        </span>
        <Line />
      </div>
      <Button
        variant="secondary"
        onClick={onClick}
        disabled={disabled}
        className="w-full py-3.5"
      >
        Continue with Google
      </Button>
    </>
  );
}
