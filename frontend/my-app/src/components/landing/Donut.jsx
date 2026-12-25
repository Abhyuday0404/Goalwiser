import React from 'react';

/** parts: [{ name, pct, color }], adding up to 100. */
export default function Donut({ parts, children }) {
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((sum, p) => sum + p.pct, 0));
  return (
    <div className="donut" role="img" aria-label={parts.map((p) => `${p.name} ${p.pct}%`).join(', ')}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {parts.map((part, i) => (
          <circle key={part.name} cx="50" cy="50" r="41" pathLength="100" stroke={part.color}
            strokeDashoffset={-starts[i]} style={{ '--p': part.pct - 0.8, '--d': `${starts[i] * 9}ms` }} />
        ))}
      </svg>
      <div className="donut-label">{children}</div>
    </div>
  );
}
