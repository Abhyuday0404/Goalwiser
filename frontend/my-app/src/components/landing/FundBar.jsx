import React from 'react';
import { asOf, funds } from '../../lib/topFunds.json';

const DATE = new Date(asOf).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

function Change({ value }) {
  return <b className={value < 0 ? 'down' : 'up'}>{value < 0 ? '−' : '+'}{Math.abs(value).toFixed(1)}%</b>;
}

function Row({ copy }) {
  return (
    <ul aria-hidden={copy || undefined}>
      {funds.map((fund) => (
        <li key={fund.name}>
          <span className="fund-name">{fund.name}</span>
          1 yr <Change value={fund.one} />
          <span className="fund-five">5 yrs <Change value={fund.five} /> a year</span>
        </li>
      ))}
    </ul>
  );
}

/** Moving bar of the largest funds. Figures come from `npm run funds`. */
export default function FundBar() {
  return (
    <section className="fund-bar" aria-label="Returns of India’s largest mutual funds">
      <p className="fund-title"><b>Largest funds</b><span>{DATE}</span></p>
      <div className="fund-window" tabIndex={0} role="group" aria-label="Fund returns">
        <div className="fund-track"><Row /><Row copy /></div>
      </div>
    </section>
  );
}
