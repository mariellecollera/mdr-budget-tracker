import { useRef, type InputHTMLAttributes, type ReactNode } from "react";
import { Calendar, ChevronDown } from "lucide-react";
import type { DropdownOption } from "./Dropdown";

export function FieldLabel({
  children,
  htmlFor,
}: {
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-2 block text-sm font-bold font-display"
      style={{ color: "var(--color-text-primary)" }}
    >
      {children}
    </label>
  );
}

/** Opens the browser's calendar, or just focuses the field without one. */
function openPicker(input: HTMLInputElement | null) {
  if (!input) return;
  try {
    input.showPicker();
  } catch {
    input.focus();
  }
}

interface TextInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  value: string;
  onChange?: (value: string) => void;
  error?: string;
}

export function TextInput({
  id,
  value,
  onChange,
  placeholder,
  type = "text",
  readOnly,
  error,
  ...rest
}: TextInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isDate = type === "date";
  const isCurrency = type === "number";

  return (
    <div>
      <div className={isDate || isCurrency ? "relative" : undefined}>
        {isCurrency && (
          <span
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm"
            style={{ color: "var(--color-text-primary)" }}
          >
            ₱
          </span>
        )}
        <input
          ref={isDate ? inputRef : undefined}
          id={id}
          type={type}
          value={value}
          onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          placeholder={placeholder}
          readOnly={readOnly}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full rounded-xl px-4 py-3 text-sm outline-none disabled:opacity-60 ${isDate ? "pl-11" : ""} ${isCurrency ? "pl-8" : ""}`}
          style={{
            border: `1.5px solid ${error ? "var(--color-expense-text)" : "var(--color-border)"}`,
            color: "var(--color-text-primary)",
            backgroundColor: readOnly
              ? "var(--color-bg-input)"
              : "var(--color-bg-card)",
          }}
          {...rest}
        />
        {isDate && !readOnly && (
          <button
            type="button"
            onClick={() => openPicker(inputRef.current)}
            aria-label="Open calendar"
            className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded p-1 transition-opacity hover:opacity-70"
          >
            <Calendar
              size={18}
              style={{ color: "var(--color-text-primary)" }}
            />
          </button>
        )}
      </div>
      {error && (
        <p
          id={`${id}-error`}
          className="mt-1 text-xs font-medium"
          style={{ color: "var(--color-expense-text)" }}
        >
          {error}
        </p>
      )}
    </div>
  );
}

interface SelectInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** A plain string serves as both the value and the label. */
  options: (string | DropdownOption)[];
  placeholder?: string;
  error?: string;
}

export function SelectInput({
  id,
  value,
  onChange,
  options,
  placeholder,
  error,
}: SelectInputProps) {
  return (
    <div>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="w-full appearance-none rounded-xl px-4 py-3 text-sm outline-none"
          style={{
            border: `1.5px solid ${error ? "var(--color-expense-text)" : "var(--color-border)"}`,
            color: value
              ? "var(--color-text-primary)"
              : "var(--color-text-muted)",
            backgroundColor: "var(--color-bg-card)",
          }}
        >
          <option value="" disabled>
            {placeholder || "Select…"}
          </option>
          {options.map((opt) => {
            const { value: optionValue, label } =
              typeof opt === "string" ? { value: opt, label: opt } : opt;
            return (
              <option key={optionValue} value={optionValue}>
                {label}
              </option>
            );
          })}
        </select>
        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
          style={{ color: "var(--color-text-primary)" }}
        />
      </div>
      {error && (
        <p
          id={`${id}-error`}
          className="mt-1 text-xs font-medium"
          style={{ color: "var(--color-expense-text)" }}
        >
          {error}
        </p>
      )}
    </div>
  );
}
