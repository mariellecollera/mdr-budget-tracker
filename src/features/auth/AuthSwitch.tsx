import { Link } from "react-router-dom";

const LINK = "underline hover:opacity-70";
const LINK_STYLE = { color: "var(--color-text-primary)" };

interface AuthSwitchProps {
  prompt: string;
  label: string;
  /** Where the link goes. Leave out to act on this screen with `onClick`. */
  to?: string;
  onClick?: () => void;
  state?: unknown;
}

/** The line under a form that leads somewhere else. */
export default function AuthSwitch({
  prompt,
  label,
  to,
  onClick,
  state,
}: AuthSwitchProps) {
  return (
    <p
      className="text-center text-xs"
      style={{ color: "var(--color-text-secondary)" }}
    >
      {prompt}{" "}
      {to ? (
        <Link to={to} state={state} className={LINK} style={LINK_STYLE}>
          {label}
        </Link>
      ) : (
        <button
          type="button"
          onClick={onClick}
          className={LINK}
          style={LINK_STYLE}
        >
          {label}
        </button>
      )}
    </p>
  );
}
