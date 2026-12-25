import React, { useState } from 'react';
import { DEGREE, HOME, RETIREMENT, WEDDING, lakh, lifeYears } from '../../lib/landingExample';

const POINTS = lifeYears();
const LAST = POINTS.length - 1;
const TOP = 85000000;
const x = (i) => (i / LAST) * 100;
const y = (total) => 100 - (total / TOP) * 100;
const money = (n) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(1)} crore` : lakh(n));

// Smooth curve through every birthday
const slope = (i) => {
  const a = Math.max(i - 1, 0);
  const b = Math.min(i + 1, LAST);
  return (y(POINTS[b].total) - y(POINTS[a].total)) / (b - a);
};
const step = x(1) / 3;
const LINE = POINTS.map((p, i) => {
  if (!i) return `M0,${y(p.total)}`;
  const before = POINTS[i - 1];
  return `C${x(i - 1) + step},${y(before.total) + slope(i - 1) / 3} ${x(i) - step},${y(p.total) - slope(i) / 3} ${x(i)},${y(p.total)}`;
}).join('');

const GOALS = [
  { name: 'Home', at: HOME.years },
  { name: 'Child’s education', at: DEGREE.years },
  { name: 'Child’s wedding', at: WEDDING.years },
  { name: 'Retirement', at: RETIREMENT.years },
].map((goal) => ({ ...goal, amount: money(POINTS[goal.at].spent || POINTS[goal.at].left) }));

export default function LifeChart() {
  const [at, setAt] = useState(LAST);
  const point = POINTS[at];

  const follow = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left) / box.width;
    setAt(Math.round(Math.min(Math.max(share, 0), 1) * LAST));
  };

  return (
    <div className="life">
      <p className="life-soft text-sm">Built by age {point.age}</p>
      <p className="life-total">{money(point.total)}</p>
      <p className="life-soft text-sm">You put in {money(point.putIn)}</p>

      <div className="life-plot">
        {[2, 4, 6].map((crore) => (
          <span key={crore} className="life-grid" style={{ top: `${y(crore * 1e7)}%` }}><i>₹{crore} Cr</i></span>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="lifeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#5fd3a6" stopOpacity=".32" />
              <stop offset="1" stopColor="#5fd3a6" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${LINE}L100,100L0,100Z`} fill="url(#lifeFill)" />
          <path d={LINE} fill="none" stroke="#5fd3a6" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {GOALS.map((goal) => (
          <span key={goal.name} className="life-goal" style={{ left: `${x(goal.at)}%`, top: `${y(POINTS[goal.at].total)}%`, '--at': `${0.3 + goal.at * 0.05}s` }}>
            <span><b>{goal.name}</b>{goal.amount}</span>
          </span>
        ))}
        {at !== LAST && (
          <>
            <span className="life-guide" style={{ left: `${x(at)}%` }} />
            <span className="life-dot" style={{ left: `${x(at)}%`, top: `${y(point.total)}%` }} />
          </>
        )}
        <input
          type="range" min="0" max={LAST} value={at} aria-label="Age"
          aria-valuetext={`Age ${point.age}, ${money(point.total)}`}
          onChange={(e) => setAt(Number(e.target.value))} onPointerMove={follow} onPointerLeave={() => setAt(LAST)}
        />
      </div>
      <div className="life-ages" aria-hidden="true">
        {[35, 40, 45, 50, 55, 60].map((age) => <span key={age}>{age}</span>)}
      </div>
    </div>
  );
}
