import React, { useState } from 'react';
import { DEGREE, MONTHLY, MONTHLY_TEXT, grown, lakh, later } from '../../lib/landingExample';

// Every rule and figure here matches what the app calculates for this example family:
// age 35, earning ₹2.5 lakh a month, two dependents, medium risk.

function Fall() {
  return (
    <>
      <div className="plot">
        <svg className="draw" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,40 C10,34 16,38 24,30 S38,24 46,18" fill="none" stroke="#5fd3a6" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d="M46,18 C52,26 55,40 61,46 S70,66 76,72 S90,78 100,82" fill="none" stroke="#e8927f" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="tag" style={{ left: '46%', top: '18%' }}><b>₹10 lakh</b></span>
        <span className="tag tag-end" style={{ left: '100%', top: '82%' }}><b>₹8 lakh</b></span>
      </div>
      <p className="answers"><span>Sell</span><span className="on">Hold and wait</span><span>Buy more</span></p>
    </>
  );
}

// The bar is the whole income; each part is as wide as its share of it
const INCOME = 250000;
const PARTS = [
  { name: 'You spend on the household', short: 'Spending', amount: 110000, color: '#e8927f' },
  { name: 'You pay in loan EMIs', short: 'EMIs', amount: 40000, color: '#d9b56a' },
  { name: 'Left for your goals', short: 'Goals', amount: 100000, color: '#5fd3a6' },
];
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
function Money() {
  const left = PARTS[2];
  return (
    <div className="money">
      <div className="split" aria-hidden="true">
        {PARTS.map((part) => (
          <i key={part.name} style={{ flexGrow: part.amount, background: part.color }}>{part.short}</i>
        ))}
      </div>
      <dl className="sum">
        <div><dt>You earn</dt><dd>{rupees(INCOME)}</dd></div>
        {PARTS.slice(0, 2).map((part) => (
          <div key={part.name}><dt><i style={{ background: part.color }} />{part.name}</dt><dd>− {rupees(part.amount)}</dd></div>
        ))}
        <div className="total"><dt><i style={{ background: left.color }} />{left.name}</dt><dd>= {rupees(left.amount)}</dd></div>
      </dl>
    </div>
  );
}

// Where every ₹100 goes at each distance from the goal; each row adds up to 100
const MIXES = [
  { when: 'Goal over 7 years away', equity: 63, debt: 31, gold: 6 },
  { when: 'Goal 3 to 7 years away', equity: 43, debt: 51, gold: 6 },
  { when: 'Goal under 3 years away', equity: 24, debt: 70, gold: 6 },
];
function Mix() {
  return (
    <>
      <ul className="mixes">
        {MIXES.map((mix) => (
          <li key={mix.when}>
            <p>{mix.when}</p>
            <div className="split">
              <i style={{ flexGrow: mix.equity, background: '#5fd3a6' }}>₹{mix.equity}</i>
              <i style={{ flexGrow: mix.debt, background: '#8fb3c9' }}>₹{mix.debt}</i>
              <i style={{ flexGrow: mix.gold, background: '#d9b56a' }} />
            </div>
          </li>
        ))}
      </ul>
      <p className="legend">
        <span><i style={{ background: '#5fd3a6' }} />Equity funds: grow more, swing more</span>
        <span><i style={{ background: '#8fb3c9' }} />Debt funds: steadier</span>
        <span><i style={{ background: '#d9b56a' }} />Gold: ₹6 each time</span>
      </p>
    </>
  );
}

const COVER = [
  { name: 'Life cover', has: '₹1 crore', needs: '₹3.6 crore', short: '₹2.6 crore', share: 27.8 },
  { name: 'Health cover', has: '₹10 lakh', needs: '₹15 lakh', short: '₹5 lakh', share: 66.7 },
];
function Cover() {
  return (
    <ul className="bars cover">
      {COVER.map((row) => (
        <li key={row.name}>
          <p><span>{row.name}</span><b>Needs {row.needs}</b></p>
          <div><i style={{ width: `${row.share}%`, background: '#5fd3a6' }} /></div>
          <p><span>Has {row.has}</span><span>Short by {row.short}</span></p>
        </li>
      ))}
    </ul>
  );
}

const TARGET = later(DEGREE);
const TOP = TARGET * 1.05;
const path = (value) => Array.from({ length: 49 }, (_, i) => (
  `${i ? 'L' : 'M'}${(i / 48) * 100},${100 - (value((i / 48) * DEGREE.years * 12) / TOP) * 100}`
)).join('');
const SAVED = path((months) => MONTHLY * grown(months));
const PUT_IN = path((months) => MONTHLY * months);
function Plan() {
  return (
    <>
      <div className="plot">
        <svg className="draw" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={PUT_IN} fill="none" stroke="#7d978d" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
          <path d={SAVED} fill="none" stroke="#5fd3a6" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="tag tag-end" style={{ left: '100%', top: `${100 - (TARGET / TOP) * 100}%` }}><b>{lakh(TARGET)}</b></span>
      </div>
      <p className="ends"><span>Today</span><span>{DEGREE.years} years</span></p>
      <p className="legend">
        <span><i style={{ background: '#5fd3a6' }} />Your savings</span>
        <span><i style={{ background: '#7d978d' }} />What you put in</span>
      </p>
    </>
  );
}

const STEPS = [
  {
    title: 'Tell us where you stand',
    text: 'Your income, spending, loans, EPF, PPF, NPS, insurance and goals. Close estimates are fine. We also ask how you would react if the market fell.',
    label: 'One of the questions', big: 'Your money drops 20%', note: 'What would you do first?', Graph: Fall,
  },
  {
    title: 'See what you can really save',
    text: 'We take away spending and EMIs. If your savings cover less than six months of fixed costs, part of what is left builds that up first. If your income changes month to month, we count only 80% of it.',
    label: 'Left for goals each month', big: '₹1,00,000', note: 'From an income of ₹2,50,000', Graph: Money,
  },
  {
    title: 'Match each goal to the right mix',
    text: 'A goal far away has time to recover from a bad year, so it can hold more in equity funds. A goal that is close holds more in debt funds. Your age and comfort with risk count too.',
    label: 'Where every ₹100 goes', big: 'Closer goal, safer mix', note: 'Age 35, medium risk', Graph: Mix,
  },
  {
    title: 'Check that your family is covered',
    text: 'If something happens to you, the goals still have to be paid for. We look for life cover of 10 times your yearly income, plus one more for each dependent, and ₹5 lakh of health cover per person.',
    label: 'Life cover missing', big: '₹2.6 crore', note: 'Family of three, earning ₹30 lakh a year', Graph: Cover,
  },
  {
    title: 'Get a plan you can act on',
    text: 'You see how much to invest each month, which types of mutual fund to use, popular AMCs, the tax to expect and a year-by-year table. You invest it yourself, and can change your answers any time.',
    label: 'For your child’s degree', big: `${MONTHLY_TEXT} a month`, note: 'If returns average 10% a year', Graph: Plan,
  },
];

export default function HowItWorks() {
  const [open, setOpen] = useState(0);
  const show = (i, button) => {
    setOpen(i);
    // On phones the step above closes, which can push this one off the screen
    requestAnimationFrame(() => button.scrollIntoView({ block: 'nearest' }));
  };
  return (
    <ol className="steps">
      {STEPS.map(({ title, text, label, big, note, Graph }, i) => (
        <li key={title} className={i === open ? 'open' : undefined}>
          <h3>
            <button type="button" aria-expanded={i === open} onClick={(e) => show(i, e.currentTarget)}>
              <span>{i + 1}</span>{title}
            </button>
          </h3>
          {i === open && (
            <>
              <p className="step-text">{text}</p>
              <figure className="step-panel">
                <figcaption><span>{label}</span><b>{big}</b><span>{note}</span></figcaption>
                <Graph />
              </figure>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}
