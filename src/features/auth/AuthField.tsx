import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type InputHTMLAttributes } from "react";

interface AuthFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

/** A labeled input on the badge. Password fields get a show button. */
export default function AuthField({
  label,
  value,
  onChange,
  error,
  type = "text",
  ...rest
}: AuthFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const [isShown, setIsShown] = useState(false);
  const isPassword = type === "password";
  const EyeIcon = isShown ? EyeOff : Eye;

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="text-sm font-bold"
        style={{ color: "var(--color-text-id-label)" }}
      >
        {label}
      </label>
      <div
        className="field-box flex h-[47px] items-center gap-2.5 rounded-xl px-4"
        style={{
          backgroundColor: "var(--color-bg-field)",
          border: `1.5px solid ${error ? "var(--color-expense-text)" : "var(--color-border-input)"}`,
        }}
      >
        <input
          {...rest}
          id={id}
          type={isPassword && isShown ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--color-text-muted)]"
          style={{ color: "var(--color-text-primary)" }}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setIsShown((shown) => !shown)}
            aria-label="Show password"
            aria-pressed={isShown}
            className="shrink-0 rounded"
            style={{ color: "var(--color-border-input)" }}
          >
            <EyeIcon size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium"
          style={{ color: "var(--color-expense-text)" }}
        >
          {error}
        </p>
      )}
    </div>
  );
}
