import { useId } from "react";

export interface FilterOption {
  value: string;
  label: string;
}

/** One choice out of several, inside a filter chip's panel. */
export default function FilterOptions({
  legend,
  options,
  value,
  onPick,
}: {
  legend: string;
  options: FilterOption[];
  value: string;
  onPick: (value: string) => void;
}) {
  const name = useId();

  return (
    <fieldset className="flex max-h-64 flex-col overflow-y-auto">
      <legend className="sr-only">{legend}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm hover:opacity-70"
          style={{ color: "var(--color-text-primary)" }}
        >
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            onChange={() => onPick(option.value)}
            style={{ accentColor: "var(--color-btn-primary-bg)" }}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
