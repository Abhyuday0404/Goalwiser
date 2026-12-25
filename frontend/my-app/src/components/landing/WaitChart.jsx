import React from 'react';
import { DEGREE, MONTHLY_TEXT, WAIT, WAIT_TEXT, grown, lakh, later } from '../../lib/landingExample';

const YEARS = DEGREE.years;
const TARGET = later(DEGREE);
const TOP = TARGET * 1.04;

/** Savings that begin after `start` years and reach the target on the same date. */
const curve = (start) => Array.from({ length: 49 }, (_, i) => {
  const years = ((YEARS - start) * i) / 48;
  const value = (TARGET * grown(years * 12)) / grown((YEARS - start) * 12);
  return `${i ? 'L' : 'M'}${(((start + years) / YEARS) * 100).toFixed(2)},${(100 - (value / TOP) * 100).toFixed(2)}`;
}).join('');

export default function WaitChart() {
  return (
    <div role="img" aria-label={`Starting today takes ${MONTHLY_TEXT} a month. Starting in ${WAIT} years takes ${WAIT_TEXT} a month for the same ${lakh(TARGET)}.`}>
      <p className="wait-goal"><b>{lakh(TARGET)}</b>Child’s degree</p>
      <div className="wait-plot">
        <svg className="draw" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={curve(WAIT)} fill="none" stroke="#d9b56a" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d={curve(0)} fill="none" stroke="#5fd3a6" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="wait-end" style={{ top: `${100 - (TARGET / TOP) * 100}%` }} />
        <p className="wait-now"><span>Start today</span><b>{MONTHLY_TEXT}</b>a month</p>
        <p className="wait-late"><span>Start in {WAIT} years</span><b>{WAIT_TEXT}</b>a month</p>
      </div>
      <div className="wait-axis">
        <span>Today</span>
        <span style={{ position: 'absolute', left: `${(WAIT / YEARS) * 100}%`, translate: '-50% 0' }}>{WAIT} years</span>
        <span>{YEARS} years</span>
      </div>
    </div>
  );
}
