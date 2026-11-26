import { useEffect, useState } from "react";

const DEFAULT_TYPING_SPEED_MS = 45;
const DEFAULT_DELETING_SPEED_MS = 28;
const DEFAULT_HOLD_MS = 1800;
const DEFAULT_GAP_MS = 400;

/**
 * Cycles a search-bar-style placeholder through several example phrases —
 * typing each one out character by character, holding it briefly, then
 * deleting it before moving to the next — so a single static hint doesn't
 * have to speak for every kind of question the search bar understands.
 *
 * Starts with `phrases[0]` already fully typed (not animated in from
 * empty), so the very first paint looks identical to a plain static
 * placeholder — the cycling only kicks in after the initial hold.
 *
 * No-ops for prefers-reduced-motion and for fewer than 2 phrases, since
 * there'd be nothing to cycle through either way — in both cases this
 * just returns `phrases[0]` unanimated.
 *
 * Purely additive: swap a static placeholder string for this hook's
 * return value — no markup or CSS changes required.
 *
 * @param {string[]} phrases - pass a stable reference (e.g. a module-level
 *   constant), not a new array literal on every render
 * @param {{ typingSpeedMs?: number, deletingSpeedMs?: number, holdMs?: number, gapMs?: number }} [options]
 * @returns {string} the text to render right now
 */
export function useTypewriterPlaceholder(phrases, options = {}) {
  const {
    typingSpeedMs = DEFAULT_TYPING_SPEED_MS,
    deletingSpeedMs = DEFAULT_DELETING_SPEED_MS,
    holdMs = DEFAULT_HOLD_MS,
    gapMs = DEFAULT_GAP_MS,
  } = options;

  const [text, setText] = useState(phrases[0] || "");

  useEffect(() => {
    if (phrases.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let phraseIndex = 0;
    let charIndex = phrases[0].length;
    let deleting = false;
    let timeoutId;

    const tick = () => {
      const phrase = phrases[phraseIndex];

      if (deleting) {
        charIndex -= 1;
        setText(phrase.slice(0, charIndex));

        if (charIndex === 0) {
          deleting = false;
          phraseIndex = (phraseIndex + 1) % phrases.length;
          timeoutId = setTimeout(tick, gapMs);
        } else {
          timeoutId = setTimeout(tick, deletingSpeedMs);
        }
        return;
      }

      charIndex += 1;
      setText(phrase.slice(0, charIndex));

      if (charIndex === phrase.length) {
        timeoutId = setTimeout(() => {
          deleting = true;
          tick();
        }, holdMs);
      } else {
        timeoutId = setTimeout(tick, typingSpeedMs);
      }
    };

    // phrases[0] starts already fully typed (see initial state above), so
    // the first scheduled tick must go straight into deleting — not the
    // typing branch, which would increment charIndex past phrase.length
    // and never see it hit that length again, freezing the text forever.
    timeoutId = setTimeout(() => {
      deleting = true;
      tick();
    }, holdMs);

    return () => clearTimeout(timeoutId);
  }, [phrases, typingSpeedMs, deletingSpeedMs, holdMs, gapMs]);

  return text;
}
