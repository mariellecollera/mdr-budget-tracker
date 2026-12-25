/** Scrolls to the top of the page, smoothly unless motion is reduced. */
export function scrollToTop(): void {
  const reduceMotion = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
}

/** The parts of a click that tell a plain click from "open in a new tab". */
interface ClickLike {
  button: number;
  defaultPrevented: boolean;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

/**
 * For a link's onClick: scrolls to the top only on a plain click that stays
 * in this tab. Ctrl/Cmd/Shift/Alt-clicks and middle clicks open the link
 * elsewhere, so this page should stay where it is.
 */
export function scrollToTopOnClick(event: ClickLike): void {
  const plain =
    event.button === 0 &&
    !event.defaultPrevented &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey;
  if (plain) scrollToTop();
}
