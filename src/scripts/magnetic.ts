import { MAGNETIC_SELECTOR, pull, type Offset } from './magnetic-core';

// Buttons lean slightly toward the cursor. Mouse only (no touch or pen), off under reduced motion.
// Sets --mx/--my through the CSSOM, which the CSP (style-src 'self') allows; CSS does the transform.
export function initMagnetic() {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const enabled = () => fine.matches && !still.matches;

  let cur: HTMLElement | null = null;
  let applied: Offset = { x: 0, y: 0 };
  let px = 0;
  let py = 0;
  let frame = 0;

  const release = () => {
    if (!cur) return;
    cur.classList.remove('is-magnet');
    cur.style.removeProperty('--mx');
    cur.style.removeProperty('--my');
    cur = null;
    applied = { x: 0, y: 0 };
  };

  const draw = () => {
    frame = 0;
    if (!cur) return;
    applied = pull(px, py, cur.getBoundingClientRect(), applied);
    cur.style.setProperty('--mx', `${applied.x}px`);
    cur.style.setProperty('--my', `${applied.y}px`);
  };

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !enabled()) return release();
    const el = e.target instanceof Element ? e.target.closest<HTMLElement>(MAGNETIC_SELECTOR) : null;
    if (el !== cur) {
      release();
      if (!el) return;
      cur = el;
      cur.classList.add('is-magnet');
    }
    px = e.clientX;
    py = e.clientY;
    if (!frame) frame = requestAnimationFrame(draw);
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', release);
  window.addEventListener('blur', release);
  still.addEventListener('change', release);
}
