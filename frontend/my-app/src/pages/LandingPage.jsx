import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import FundBar from '../components/landing/FundBar';
import HowItWorks from '../components/landing/HowItWorks';
import LifeChart from '../components/landing/LifeChart';
import GrowthChart from '../components/landing/GrowthChart';
import Donut from '../components/landing/Donut';
import ToTop from '../components/landing/ToTop';
import WaitChart from '../components/landing/WaitChart';
import { useAuth } from '../context/AuthContext';
import {
  DEGREE, HOME, INFLATION, LIFE_MONTHLY, MONTHLY_TEXT, RETURN, WAIT, WEDDING, lakh, later,
} from '../lib/landingExample';
import { asOf } from '../lib/topFunds.json';
import './landing.css';

const TABS = [
  ['how', 'How it works'],
  ['prices', 'Rising prices'],
  ['savings', 'Your savings'],
  ['sample', 'Sample plan'],
  ['questions', 'Questions'],
];

const PRICES = [HOME, DEGREE, WEDDING];
const highest = Math.max(...PRICES.map(later));

// One plan the app produced for a made-up household saving ₹65,000 a month.
const MIX = [
  { name: 'Equity', pct: 66.6, amount: '₹43,290', funds: 'Nifty 50 index fund, flexi cap fund', color: '#2c7a62' },
  { name: 'Debt', pct: 27.4, amount: '₹17,810', funds: 'Corporate bond fund, target maturity fund', color: '#6c8ea8' },
  { name: 'Gold', pct: 6, amount: '₹3,900', funds: 'Gold savings fund', color: '#c9a55c' },
];

const FAQ = [
  { q: 'Does GoalWiser invest the money for me?', a: 'No. It gives you the plan. Your money stays with you, and you choose where to invest it.' },
  { q: 'Do you suggest individual stocks?', a: 'No. Plans use mutual funds only.' },
  { q: 'Are the returns guaranteed?', a: 'No. They are assumptions used for planning. Markets fall, and you can lose money.' },
  { q: 'How are the AMCs chosen?', a: 'They are the largest fund houses by average assets managed. Size says nothing about future returns.' },
  { q: 'Do you earn commission?', a: 'No. GoalWiser does not sell funds or take money from fund houses.' },
  { q: 'Is GoalWiser registered with SEBI?', a: 'No, it is not a SEBI-registered investment adviser. Read scheme documents before you invest.' },
];

/** Adds .in to each .reveal element the first time it scrolls into view. */
function useReveal() {
  const root = useRef(null);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e) => {
        e.target.classList.add('in');
        observer.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    root.current.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return root;
}

/** The id of the tab whose section is on screen, or '' at the top of the page. */
function useCurrentTab() {
  const [current, setCurrent] = useState('');
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const shown = entries.find((e) => e.isIntersecting);
      if (shown) setCurrent(shown.target.id);
    }, { rootMargin: '-35% 0px -64% 0px' });
    document.querySelectorAll('.landing main > section').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  // On phones the row of tabs slides, so keep the current one in view
  useEffect(() => {
    const row = document.querySelector('.landing .tabs');
    const tab = row.querySelector('[aria-current]');
    row.scrollTo({ left: tab ? tab.offsetLeft - 20 : 0, behavior: 'smooth' });
  }, [current]);
  return current;
}

export default function LandingPage() {
  const currentTab = useCurrentTab();
  const root = useReveal();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const hasReport = Boolean(user?.has_report || user?.latest_report);
  const startLabel = hasReport ? 'View my plan' : 'Build my plan';

  const start = () => {
    if (!isAuthenticated) navigate('/login');
    else if (hasReport) navigate('/dashboard', { state: { report: user?.latest_report } });
    else navigate('/questionnaire');
  };

  return (
    <div ref={root} className="landing min-h-screen bg-[var(--bg-canvas)] text-[var(--text-main)] font-sans antialiased">
      <header className="site-head">
        <div className="page flex flex-wrap items-center justify-between gap-x-6">
          <Link to="/" onClick={() => window.scrollTo(0, 0)} className="font-bold text-xl tracking-tight">GoalWiser</Link>
          <nav className="tabs" aria-label="Page sections">
            {TABS.map(([id, name]) => (
              <a key={id} href={`#${id}`} aria-current={currentTab === id ? 'true' : undefined}>{name}</a>
            ))}
          </nav>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <button onClick={isAuthenticated ? logout : () => navigate('/login')} className="text-sm font-semibold cursor-pointer whitespace-nowrap hover:underline underline-offset-4">
              {isAuthenticated ? 'Sign out' : 'Sign in'}
            </button>
          </div>
        </div>
      </header>
      <FundBar />

      <main>
        <section className="page pt-8 sm:pt-12 grid lg:grid-cols-[minmax(23rem,1fr)_2fr] gap-x-12 gap-y-12 items-center">
          <div>
            <h1 className="text-[2.5rem] sm:text-[3.2rem] leading-[1.1] text-balance">Big goals, broken into monthly steps</h1>
            <p className="text-lg text-[var(--text-muted)] leading-relaxed mt-5 max-w-md">
              Find out what your home, your child’s education and your retirement will cost, and what to save each month to get there.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
              <button onClick={start} className="btn-primary px-7 py-3.5 text-base cursor-pointer">{startLabel}</button>
              <a href="#how" className="font-semibold underline underline-offset-4 decoration-[var(--text-subtle)] hover:decoration-current">How it works</a>
            </div>
          </div>
          <div className="min-w-0">
            <LifeChart />
            <p className="text-xs text-[var(--text-muted)] mt-4 leading-relaxed">
              Example: {lakh(LIFE_MONTHLY)} a month from age 35, {RETURN * 100}% yearly returns, {INFLATION * 100}% inflation. The total includes money already used for goals.
            </p>
          </div>
        </section>

        <section id="how" className="mt-20 sm:mt-24 py-20 sm:py-28 bg-[var(--soft-band)]">
          <div className="page">
            <h2 className="reveal text-3xl sm:text-[2.6rem] leading-tight">How it works</h2>
            <p className="reveal text-lg text-[var(--text-muted)] mt-4 max-w-xl">
              Five steps, shown with one example family: a 35-year-old earning ₹2.5 lakh a month, with two dependents.
            </p>
            <HowItWorks />
          </div>
        </section>

        <section id="prices" className="px-5 pt-20 sm:pt-28">
          <div className="max-w-4xl mx-auto">
            <h2 className="reveal text-3xl sm:text-[2.6rem] leading-tight text-balance">The price climbs while you save</h2>
            <p className="reveal text-[var(--text-muted)] text-lg mt-4">What today’s prices become at {INFLATION * 100}% inflation.</p>
            <div className="mt-12 space-y-9">
              {PRICES.map((goal) => (
                <div key={goal.name} className="reveal">
                  <div className="flex flex-wrap justify-between items-baseline gap-x-4">
                    <h3 className="text-xl">{goal.name} <span className="text-[var(--text-muted)] font-sans text-sm font-normal tracking-normal">in {goal.years} years</span></h3>
                    <p><span className="text-[var(--text-muted)]">{lakh(goal.today)} →</span> <b className="text-xl">{lakh(later(goal))}</b></p>
                  </div>
                  <div className="grow flex h-2.5 mt-4 rounded-[3px] overflow-hidden" style={{ width: `${(later(goal) / highest) * 100}%` }}>
                    <span className="bg-[var(--line)]" style={{ width: `${(goal.today / later(goal)) * 100}%` }} />
                    <span className="flex-1 bg-[var(--brass)]" />
                  </div>
                </div>
              ))}
            </div>
            <p className="reveal text-[var(--text-muted)] text-sm mt-9 flex flex-wrap gap-x-6 gap-y-2">
              <span><i className="inline-block w-2.5 h-2.5 rounded-[2px] bg-[var(--line)] mr-2" />Price today</span>
              <span><i className="inline-block w-2.5 h-2.5 rounded-[2px] bg-[var(--brass)] mr-2" />Added by inflation</span>
            </p>
          </div>
        </section>

        <section id="savings" className="px-5 pt-20 sm:pt-28">
          <div className="max-w-4xl mx-auto">
            <h2 className="reveal text-3xl sm:text-[2.6rem] leading-tight text-balance">Small steps catch up with it</h2>
            <p className="reveal text-lg text-[var(--text-muted)] mt-4 max-w-2xl">
              {MONTHLY_TEXT} a month pays for that degree in {DEGREE.years} years, if returns average {RETURN * 100}% a year.
            </p>
            <div className="reveal mt-14"><GrowthChart /></div>
          </div>
        </section>

        <section id="sample" className="px-5 py-20 sm:py-28">
          <div className="max-w-4xl mx-auto">
            <h2 className="reveal text-3xl sm:text-[2.6rem] leading-tight text-balance">Every rupee gets a place to go</h2>
            <p className="reveal text-lg text-[var(--text-muted)] mt-4 max-w-2xl">
              A sample household saving ₹65,000 a month would split it like this.
            </p>
            <div className="mt-12 grid md:grid-cols-[auto_1fr] gap-10 md:gap-16 items-center">
              <div className="reveal">
                <Donut parts={MIX}><b>₹65,000</b>a month</Donut>
              </div>
              <dl>
                {MIX.map((part) => (
                  <div key={part.name} className="reveal grid grid-cols-[1fr_auto] gap-x-4 items-baseline py-5 border-b border-[var(--border-subtle)]">
                    <dt className="text-xl font-semibold">
                      <i className="inline-block w-2.5 h-2.5 rounded-[2px] mr-3" style={{ background: part.color }} />{part.name}
                    </dt>
                    <dd className="m-0 text-xl font-semibold">{part.amount}</dd>
                    <dd className="m-0 pl-6 mt-1 text-[var(--text-muted)] col-span-2">{part.funds}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="reveal text-[var(--text-muted)] mt-8 leading-relaxed">
              You also see popular AMCs for each type of fund: SBI, ICICI Prudential, HDFC, Nippon India and Kotak Mahindra.
            </p>
          </div>
        </section>

        <section id="questions" className="px-5 py-20 sm:py-28">
          <div className="max-w-4xl mx-auto">
            <h2 className="reveal text-3xl sm:text-[2.6rem] leading-tight mb-8">Fair questions</h2>
            {FAQ.map((item) => (
              <details key={item.q} className="reveal border-b border-[var(--border-subtle)]">
                <summary className="flex justify-between items-center gap-4 py-5 text-lg font-semibold cursor-pointer">
                  {item.q}
                  <span className="chev material-symbols-outlined text-[22px] transition-transform">add</span>
                </summary>
                <p className="pb-5 text-[var(--text-muted)] leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="max-w-6xl mx-auto px-5 pb-16">
          <div className="reveal wait grid lg:grid-cols-[5fr_6fr] gap-x-16 gap-y-12 items-center">
            <div>
              <h2 className="text-[2.1rem] sm:text-[2.7rem] leading-[1.12] text-balance">Start now, save less each month</h2>
              <p className="wait-soft text-lg leading-relaxed mt-5 max-w-md">
                Same degree, same date. Wait {WAIT} years to begin and the monthly amount more than doubles.
              </p>
              <button onClick={start} className="wait-btn mt-8 px-7 py-3.5 rounded-lg font-semibold cursor-pointer">{startLabel}</button>
            </div>
            <WaitChart />
          </div>
        </section>
      </main>

      <footer className="max-w-6xl mx-auto px-5 pb-10 text-xs leading-relaxed text-[var(--text-muted)]">
        © {new Date().getFullYear()} GoalWiser (Lakshya). Not a SEBI-registered investment adviser. Mutual fund investments are subject to market risks. Examples assume {RETURN * 100}% yearly returns.
        The moving bar shows the 10 largest equity and hybrid funds by assets (direct plan, growth), worked out from AMFI prices up to {new Date(asOf).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}. It is not a recommendation, and past returns do not tell you future returns.
      </footer>
      <ToTop />
    </div>
  );
}
