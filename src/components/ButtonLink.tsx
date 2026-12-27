import type { ComponentProps } from "react";
import { Link } from "react-router-dom";

/**
 * A link that looks like the primary Button. Use it instead of putting a
 * Button inside a Link, which would be two controls for one action.
 */
export default function ButtonLink({
  className = "",
  style,
  ...rest
}: ComponentProps<typeof Link>) {
  return (
    <Link
      className={`inline-flex items-center justify-center gap-1.5 rounded-full px-6 py-3 text-xs font-semibold font-display transition-opacity hover:opacity-80 ${className}`}
      style={{
        backgroundColor: "var(--color-btn-primary-bg)",
        color: "var(--color-btn-primary-text)",
        ...style,
      }}
      {...rest}
    />
  );
}
