import { useEffect, useRef } from "react";

const RESUME_DELAY_MS = 4000;

/**
 * Auto-advances a horizontally scrollable row one card at a time instead
 * of leaving it sitting still waiting for a swipe. Pauses the instant the
 * user touches/drags the row and resumes a few seconds after they let go,
 * so it never fights a manual scroll. Loops back to the start after the
 * last card. No-ops for prefers-reduced-motion and for rows with fewer
 * than 2 items.
 *
 * Purely additive: attach the returned ref to the existing scrollable
 * row element — no markup or CSS changes required.
 *
 * @param {number} itemCount
 * @param {number} [intervalMs] time between auto-advances
 * @returns {import("react").RefObject<HTMLElement>}
 */
export function useAutoScrollCarousel(itemCount, intervalMs = 3500) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || itemCount < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let paused = false;
    let resumeTimeout;

    const pause = () => {
      paused = true;
      clearTimeout(resumeTimeout);
      resumeTimeout = setTimeout(() => {
        paused = false;
      }, RESUME_DELAY_MS);
    };

    // Measures the real rendered card width + gap instead of assuming a
    // fixed size, so this works unmodified across carousels with very
    // different card layouts (percentage-based, fixed-width, image cards...).
    const getStep = () => {
      const firstItem = container.children[0];
      if (!firstItem) return container.clientWidth;
      const gap = parseFloat(
        getComputedStyle(container).columnGap || getComputedStyle(container).gap || "0",
      );
      return firstItem.getBoundingClientRect().width + gap;
    };

    const advance = () => {
      if (paused) return;
      const { scrollLeft, scrollWidth, clientWidth } = container;
      const atEnd = scrollLeft + clientWidth >= scrollWidth - 4;

      container.scrollTo({
        left: atEnd ? 0 : scrollLeft + getStep(),
        behavior: "smooth",
      });
    };

    const intervalId = setInterval(advance, intervalMs);
    container.addEventListener("pointerdown", pause);
    container.addEventListener("touchstart", pause, { passive: true });

    return () => {
      clearInterval(intervalId);
      clearTimeout(resumeTimeout);
      container.removeEventListener("pointerdown", pause);
      container.removeEventListener("touchstart", pause);
    };
  }, [itemCount, intervalMs]);

  return containerRef;
}
