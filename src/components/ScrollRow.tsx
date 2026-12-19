import type { ReactNode } from "react";

/**
 * One row that swipes sideways on phones and wraps on desktop. There is no
 * scrollbar; the chip cut off at the edge shows there is more.
 */
export default function ScrollRow({ children }: { children: ReactNode }) {
  return (
    // Positioned only on phones, so panels hang from the row there.
    <div className="relative min-w-0 md:static">
      {/* On phones it reaches past the card's padding (p-4) to the card's
          edges, so chips slide off the card instead of being cut short. */}
      <div className="-mx-4 -my-1 flex items-center gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:-mx-1 md:flex-wrap md:overflow-visible md:px-1 [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
    </div>
  );
}
