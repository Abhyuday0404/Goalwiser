import React from 'react';
import { DEGREE, MONTHLY, MONTHLY_TEXT, grown, lakh, later } from '../../lib/landingExample';

const YEARS = DEGREE.years;
const TARGET = later(DEGREE);
const TOP = 4500000;
const y = (value) => 100 - (value / TOP) * 100;
const points = Array.from({ length: 61 }, (_, i) => {
  const months = (i / 60) * YEARS * 12;
  return { x: (i / 60) * 100, saved: MONTHLY * months, value: MONTHLY * grown(months) };
});
const line = (key) => points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)},${y(p[key]).toFixed(2)}`).join('');
const area = (key) => `${line(key)}L100,100L0,100Z`;

export default function GrowthChart() {
  return (
    <figure className="growth m-0">
      <div className="growth-plot" role="img" aria-label={`Saving ${MONTHLY_TEXT} a month grows to ${lakh(TARGET)} in ${YEARS} years, of which ${lakh(MONTHLY * YEARS * 12)} is money put in`}>
        {[10, 20, 30].map((mark) => (
          <span key={mark} className="growth-grid" style={{ top: `${y(mark * 100000)}%` }}>₹{mark} L</span>
        ))}
        <svg className="draw" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={area('value')} fill="var(--line)" fillOpacity=".14" />
          <path d={area('saved')} fill="var(--line)" fillOpacity=".3" />
          <path d={line('value')} fill="none" stroke="var(--line)" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="mark mark-end" style={{ left: '100%', top: `${y(TARGET)}%` }}>
          <span className="mark-label"><b>{lakh(TARGET)}</b>Degree paid for</span>
        </span>
      </div>
      <div className="growth-axis">
        <span>Today</span><span>{YEARS / 2} years</span><span>{YEARS} years</span>
      </div>
      <figcaption className="flex flex-wrap gap-x-6 gap-y-2 mt-6 text-sm text-[var(--text-muted)]">
        <span><i className="key" style={{ opacity: 0.6 }} />What you put in</span>
        <span><i className="key" style={{ opacity: 0.2 }} />Growth on top</span>
      </figcaption>
    </figure>
  );
}
