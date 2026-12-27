import { Search } from "lucide-react";

interface SearchBarProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  /** Placeholder and accessible name. */
  label?: string;
}

export default function SearchBar({
  id = "search",
  value,
  onChange,
  label = "Search transactions",
}: SearchBarProps) {
  return (
    <div className="relative flex-1">
      <Search
        size={16}
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"
        style={{ color: "var(--color-text-secondary)" }}
      />
      <input
        id={id}
        name={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        aria-label={label}
        className="w-full rounded-full py-2.5 pl-10 pr-4 text-sm outline-none"
        style={{
          border: "1.5px solid var(--color-border)",
          color: "var(--color-text-primary)",
          backgroundColor: "var(--color-bg-card)",
        }}
      />
    </div>
  );
}
