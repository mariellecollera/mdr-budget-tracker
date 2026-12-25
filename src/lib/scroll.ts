/** Scrolls to the top of the page, smoothly unless motion is reduced. */
export function scrollToTop(): void {
  const reduceMotion = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
}
