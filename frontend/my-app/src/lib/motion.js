import { useEffect } from 'react';

export const reducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Fades in every [data-reveal] element under `ref` as it scrolls into view.
 * Nothing is hidden unless this runs, and state lives in a data attribute so
 * React re-renders cannot wipe it.
 */
export function useReveal(ref) {
  useEffect(() => {
    const root = ref.current;
    if (!root || reducedMotion() || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.dataset.shown = '1';
        io.unobserve(entry.target);
      }),
      { threshold: 0.1 },
    );
    root.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
    root.classList.add('reveal-ready');
    return () => {
      io.disconnect();
      root.classList.remove('reveal-ready');
    };
  }, [ref]);
}

/** Cards get a glow that follows the pointer; [data-tilt] cards also lean toward it. */
export function useSpotlight(ref) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const tilt = !reducedMotion();
    let tilted = null;
    const reset = () => {
      if (tilted) tilted.style.transform = '';
      tilted = null;
    };
    const move = (e) => {
      const card = e.target.closest?.('.card-fiduciary');
      if (tilted && card !== tilted) reset();
      if (!card) return;
      const box = card.getBoundingClientRect();
      const x = e.clientX - box.left;
      const y = e.clientY - box.top;
      card.style.setProperty('--x', `${x}px`);
      card.style.setProperty('--y', `${y}px`);
      if (tilt && e.pointerType === 'mouse' && card.hasAttribute('data-tilt')) {
        tilted = card;
        const rx = (0.5 - y / box.height) * 9;
        const ry = (x / box.width - 0.5) * 9;
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      }
    };
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerleave', reset);
    return () => {
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', reset);
    };
  }, [ref]);
}
