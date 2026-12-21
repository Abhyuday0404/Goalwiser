import React, { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../../lib/motion';

/** A large word drawn as particles that scatter away from the pointer. */
export function ParticleWord({ text }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!wrap || !ctx || reducedMotion()) return undefined;

    const BLEED = 40; // room for particles to fly past the letters
    const pointer = { x: -9999, y: -9999 };
    let particles = [];
    let colors = ['#000', '#000'];
    let width = 0;
    let height = 0;
    let frame = 0;
    let onScreen = true;
    let alive = true;

    const readColors = () => {
      const css = getComputedStyle(document.documentElement);
      colors = [css.getPropertyValue('--primary-base').trim(), css.getPropertyValue('--accent-gold').trim()];
    };

    const build = () => {
      const box = wrap.getBoundingClientRect();
      width = Math.round(box.width);
      height = Math.round(box.height);
      if (!width || !height) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = (width + BLEED * 2) * dpr;
      canvas.height = (height + BLEED * 2) * dpr;
      canvas.style.width = `${width + BLEED * 2}px`;
      canvas.style.height = `${height + BLEED * 2}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Draw the word off screen, then keep one particle per filled grid cell.
      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const o = off.getContext('2d', { willReadFrequently: true });
      const style = getComputedStyle(wrap);
      o.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      o.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
      o.textBaseline = 'middle';
      o.fillText(text, 0, height / 2);
      const data = o.getImageData(0, 0, width, height).data;
      const gap = width < 420 ? 3 : 4;

      particles = [];
      for (let y = 0; y < height; y += gap) {
        for (let x = 0; x < width; x += gap) {
          if (data[(y * width + x) * 4 + 3] < 128) continue;
          particles.push({
            hx: x + BLEED,
            hy: y + BLEED,
            x: Math.random() * (width + BLEED * 2),
            y: Math.random() * (height + BLEED * 2),
            vx: 0,
            vy: 0,
            size: gap - 1.4 + Math.random() * 0.8,
            tone: x / width > 0.72 || Math.random() < 0.06 ? 1 : 0,
          });
        }
      }
      readColors();
      wrap.classList.add('has-particles');
    };

    const draw = () => {
      ctx.clearRect(0, 0, width + BLEED * 2, height + BLEED * 2);
      for (const p of particles) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 4900 && d2 > 0.1) {
          const push = (1 - Math.sqrt(d2) / 70) * 6;
          const d = Math.sqrt(d2);
          p.vx += (dx / d) * push;
          p.vy += (dy / d) * push;
        }
        p.vx = (p.vx + (p.hx - p.x) * 0.03) * 0.84;
        p.vy = (p.vy + (p.hy - p.y) * 0.03) * 0.84;
        p.x += p.vx;
        p.y += p.vy;
        ctx.fillStyle = colors[p.tone];
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      frame = requestAnimationFrame(draw);
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      if (onScreen && !document.hidden) frame = requestAnimationFrame(draw);
    };

    const move = (e) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = e.clientX - box.left;
      pointer.y = e.clientY - box.top;
    };

    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    const theme = new MutationObserver(readColors);
    let resizeTimer = 0;
    const resize = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (Math.round(wrap.getBoundingClientRect().width) !== width) build();
      }, 150);
    });

    const style = getComputedStyle(wrap);
    document.fonts.load(`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, text)
      .catch(() => {})
      .then(() => {
        if (!alive) return;
        build();
        visibility.observe(wrap);
        theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        resize.observe(wrap);
        sync();
      });

    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('visibilitychange', sync);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      clearTimeout(resizeTimer);
      visibility.disconnect();
      theme.disconnect();
      resize.disconnect();
      window.removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', sync);
      wrap.classList.remove('has-particles');
    };
  }, [text]);

  return (
    <div className="particle-box">
      <span ref={wrapRef} className="particle-word">
        <span className="particle-text">{text}</span>
        <canvas ref={canvasRef} aria-hidden="true" />
      </span>
    </div>
  );
}

/** Spinning target reticle that snaps around buttons and links. Mouse only. */
export function CustomCursor() {
  const ringRef = useRef(null);
  const dotRef = useRef(null);

  useEffect(() => {
    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!ring || !dot || reducedMotion()) return undefined;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;

    const root = document.documentElement;
    const pos = { x: -100, y: -100 };
    const ringPos = { x: -100, y: -100, w: 34, h: 34 };
    let target = null;
    let frame = 0;

    const tick = () => {
      let goal = { x: pos.x, y: pos.y, w: 34, h: 34 };
      if (target?.isConnected) {
        const r = target.getBoundingClientRect();
        goal = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width + 14, h: r.height + 14 };
      }
      for (const key of ['x', 'y', 'w', 'h']) ringPos[key] += (goal[key] - ringPos[key]) * 0.22;
      ring.style.width = `${ringPos.w}px`;
      ring.style.height = `${ringPos.h}px`;
      ring.style.translate = `${ringPos.x - ringPos.w / 2}px ${ringPos.y - ringPos.h / 2}px`;
      dot.style.translate = `${pos.x}px ${pos.y}px`;
      frame = requestAnimationFrame(tick);
    };

    // Small controls get the lock-on; big cards keep the free reticle.
    const lockOn = (el) => {
      const hit = el?.closest?.('a, button');
      target = hit && hit.offsetWidth < 360 ? hit : null;
      ring.classList.toggle('is-locked', Boolean(target));
    };
    const move = (e) => {
      if (e.pointerType !== 'mouse') return;
      pos.x = e.clientX;
      pos.y = e.clientY;
      root.classList.add('has-cursor');
      lockOn(e.target);
    };
    // Scrolling moves the page under a still mouse, so check again.
    const scrolled = () => lockOn(document.elementFromPoint(pos.x, pos.y));
    const down = () => root.classList.add('cursor-down');
    const up = () => root.classList.remove('cursor-down');
    const out = () => root.classList.remove('has-cursor');

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('scroll', scrolled, { passive: true });
    document.addEventListener('mouseleave', out);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('scroll', scrolled);
      document.removeEventListener('mouseleave', out);
      root.classList.remove('has-cursor', 'cursor-down');
    };
  }, []);

  return (
    <>
      <div ref={ringRef} className="gw-cursor" aria-hidden="true"><i /></div>
      <div ref={dotRef} className="gw-cursor-dot" aria-hidden="true" />
    </>
  );
}

/** Gradient line along the header showing how far down the page you are. */
export function ScrollProgress() {
  const ref = useRef(null);
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (ref.current) ref.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  return <div ref={ref} className="scroll-progress" aria-hidden="true" />;
}

const introSeen = () => {
  try {
    return sessionStorage.getItem('gw_intro') === '1';
  } catch {
    return true;
  }
};

/** Short opening screen, once per browser session. Click to skip. */
export function Intro() {
  const [show, setShow] = useState(() => !reducedMotion() && !introSeen());

  useEffect(() => {
    if (!show) return undefined;
    const timer = setTimeout(() => setShow(false), 1200);
    return () => {
      clearTimeout(timer);
      try {
        sessionStorage.setItem('gw_intro', '1');
      } catch {
        // Private mode: the intro simply plays again next time.
      }
    };
  }, [show]);

  if (!show) return null;
  return (
    <div className="intro" onClick={() => setShow(false)} aria-hidden="true">
      <p>{'Set your lakshya'.split('').map((ch, i) => (
        <span key={i} style={{ animationDelay: `${i * 28}ms` }}>{ch === ' ' ? '\u00a0' : ch}</span>
      ))}</p>
      <div className="intro-bar" />
    </div>
  );
}

const rupees = (n) => `₹ ${Math.round(n).toLocaleString('en-IN')}`;

/** Rupee amount that counts up the first time it is seen. */
export function CountUp({ to }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return undefined;
    let frame = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const started = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - started) / 1600);
        el.textContent = rupees(to * (1 - (1 - t) ** 3));
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = rupees(to);
    };
  }, [to]);
  return <span ref={ref}>{rupees(to)}</span>;
}
