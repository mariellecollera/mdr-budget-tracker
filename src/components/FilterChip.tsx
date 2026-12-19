import { ChevronDown, Plus, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useClickOutside } from "../hooks/useClickOutside";

const PANEL_WIDTH = 264;
/** For a panel with two columns, from the desktop breakpoint up. */
const WIDE_PANEL_WIDTH = 480;
const DESKTOP = 768;

interface FilterChipProps {
  /** What the filter is about, such as "Category". */
  label: string;
  /** What is chosen. Leave it out while the filter is off. */
  value?: string;
  /** Turns the filter off. Only offered while it is on. */
  onClear: () => void;
  /** Gives the panel room for two columns on desktop. */
  wide?: boolean;
  /** The choices, shown in a panel. Call `close` once a choice is final. */
  children: (close: () => void) => ReactNode;
}

/**
 * A filter shown as a pill. Dashed while off, filled once something is chosen,
 * with its own button to remove it. Clicking it opens the choices.
 */
export default function FilterChip({
  label,
  value,
  onClear,
  wide = false,
  children,
}: FilterChipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const isOn = value !== undefined;

  useClickOutside(root, () => setIsOpen(false), isOpen);

  useEffect(() => {
    if (!isOpen) return;
    // A chip near the right edge opens its panel leftward, to stay on screen.
    const left = root.current?.getBoundingClientRect().left ?? 0;
    const width =
      wide && window.innerWidth >= DESKTOP ? WIDE_PANEL_WIDTH : PANEL_WIDTH;
    setAlignRight(left + width > window.innerWidth - 12);

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      trigger.current?.focus();
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isOpen, wide]);

  return (
    <div ref={root} className="shrink-0 whitespace-nowrap md:relative">
      <div
        className="inline-flex items-center rounded-full text-sm"
        style={{
          border: `1.5px ${isOn ? "solid" : "dashed"} var(--color-border)`,
          backgroundColor: isOn
            ? "var(--color-btn-primary-bg)"
            : "var(--color-bg-card)",
          color: isOn
            ? "var(--color-btn-primary-text)"
            : "var(--color-text-primary)",
        }}
      >
        {isOn && (
          <button
            type="button"
            onClick={onClear}
            aria-label={`Remove ${label} filter`}
            className="rounded-full py-2 pr-1 pl-3 hover:opacity-70"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
        <button
          ref={trigger}
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-label={isOn ? `${label}: ${value}` : undefined}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls={isOpen ? panelId : undefined}
          className={`flex items-center gap-1.5 rounded-full py-2 pr-3 hover:opacity-70 ${isOn ? "pl-1" : "pl-3"}`}
        >
          {!isOn && <Plus size={14} aria-hidden="true" />}
          {isOn ? (
            <span className="font-semibold">{value}</span>
          ) : (
            <span>{label}</span>
          )}
          <ChevronDown size={14} aria-hidden="true" />
        </button>
      </div>

      {isOpen && (
        <div
          id={panelId}
          role="dialog"
          aria-label={`Filter by ${label.toLowerCase()}`}
          className={`absolute top-full left-0 z-20 mt-2 w-[264px] rounded-2xl p-3 whitespace-normal ${wide ? "md:w-[480px]" : ""} ${alignRight ? "md:right-0 md:left-auto" : ""}`}
          style={{
            maxWidth: "calc(100vw - 2rem)",
            backgroundColor: "var(--color-bg-card)",
            border: "1.5px solid var(--color-border)",
            boxShadow: "var(--shadow-panel)",
          }}
        >
          {children(() => setIsOpen(false))}
        </div>
      )}
    </div>
  );
}
