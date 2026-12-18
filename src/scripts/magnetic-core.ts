// Magnetic buttons: the math, kept pure so it can be tested.
// The same effect ships on the blog (blog-source: assets/js/magnetic.js). Keep the two in sync.

export interface Box { left: number; top: number; width: number; height: number }
export interface Offset { x: number; y: number }

/** Largest pull, in px. Small on purpose: the button leans toward the cursor, it doesn't chase it. */
export const MAX_PULL: Offset = { x: 6, y: 4 };

/** Elements that pull. Non-interactive chips (spans) stay still. */
export const MAGNETIC_SELECTOR = 'a.btn, button.btn, .ws-btn, a.chip, button.chip, [data-magnetic]';

const clamp = (n: number) => Math.max(-1, Math.min(1, n));

/**
 * Offset for a pointer at (px, py) over an element whose on-screen box is `box`.
 * `applied` is the offset already on the element: getBoundingClientRect includes the
 * transform, so it is taken back out to find the element's resting centre (no feedback loop).
 */
export function pull(px: number, py: number, box: Box, applied: Offset, max: Offset = MAX_PULL): Offset {
  const cx = box.left - applied.x + box.width / 2;
  const cy = box.top - applied.y + box.height / 2;
  const nx = box.width ? clamp((px - cx) / (box.width / 2)) : 0;
  const ny = box.height ? clamp((py - cy) / (box.height / 2)) : 0;
  const round = (n: number) => Math.round(n * 100) / 100 || 0;
  return { x: round(nx * max.x), y: round(ny * max.y) };
}
