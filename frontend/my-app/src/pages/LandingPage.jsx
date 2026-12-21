import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { CountUp, CustomCursor, Intro, ParticleWord, ScrollProgress } from '../components/landing/Effects';
import { useReveal, useSpotlight } from '../lib/motion';
import './landing.css';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'architecture', label: 'Advisory Engine' },
  { id: 'fiduciary', label: 'Our Standards' },
  { id: 'comparison', label: 'Comparison' },
  { id: 'faq', label: 'FAQ' },
];

const GOALS = ['your dream home.', 'a relaxed retirement.', "your child's future.", 'the big trip.'];

const MARQUEE = ['Goal-based SIPs', 'EPF · PPF · NPS', 'Inflation-adjusted targets', 'Direct mutual funds', 'Insurance check', 'Tax estimates'];

const AGENT_PIPELINE = [
  {
    step: '01',
    id: 'risk',
    phase: 'Phase I: Discovery',
    icon: 'psychology',
    title: 'Risk Tolerance Analysis',
    tagline: 'Psychometric Loss Aversion Engine',
    desc: 'Evaluates behavioral loss aversion across 8 calibrated psychometric dimensions rather than relying on arbitrary labels or generic survey checkboxes.',
    formula: 'Score = Σ (Weight_i × QuestionScore_i) / Σ Weight_i  →  [1.00 – 5.00]',
    inputs: ['8 Behavioral Responses', 'Crash Scenario Reactions', 'Liquidity Horizons'],
    outputs: ['Loss Aversion Index (e.g. 3.25/5.0)', 'Calibrated Profile (e.g. Moderate Balanced)'],
    guarantee: 'Psychometric framework that guards against emotional over-allocation to equities.',
  },
  {
    step: '02',
    id: 'cashflow',
    phase: 'Phase I: Discovery',
    icon: 'payments',
    title: 'Cash Flow & Affordability',
    tagline: 'Deterministic Monthly Surplus Solver',
    desc: 'Audits recurring living costs, non-negotiable fixed expenses, active EMI debt obligations, and emergency reserve adequacy to compute the client’s true uncompromised monthly investable capacity (gcm).',
    formula: 'Surplus (gcm) = Net Take-Home – (Fixed Living Costs + EMIs + Minimum Reserve Buffer)',
    inputs: ['Monthly Salary / Inflow', 'Living Expenses', 'Existing EMIs', 'Emergency Reserves'],
    outputs: ['Investable Monthly Surplus (gcm)', 'Debt-to-Income Ratio', '6-Month Emergency Buffer Status'],
    guarantee: 'Strictly bounds monthly SIP commitments to actual disposable cash flows.',
  },
  {
    step: '03',
    id: 'retirement',
    phase: 'Phase I: Discovery',
    icon: 'account_balance',
    title: 'Provident & Pension Aggregator',
    tagline: 'Statutory Retirement Holdings Audit',
    desc: 'Consolidates EPF, PPF, VPF, and NPS Tier-1 holdings under prevailing statutory PFRDA & EPFO compounding rules so existing retirement balances are accurately deducted from future required corpus targets.',
    formula: 'FV_Holdings = EPF_balance × (1 + r_epf)^t + NPS_equity × (1 + r_nps)^t',
    inputs: ['EPF / VPF Account Balances', 'PPF Yearly Contributions', 'NPS Tier-1 Allocation'],
    outputs: ['Consolidated Maturity Value at Retirement', 'Pre-Funded Corpus Deduction Offset'],
    guarantee: 'Eliminates double-counting of mandatory employer-matched retirement savings.',
  },
  {
    step: '04',
    id: 'insurance',
    phase: 'Phase II: Protection',
    icon: 'verified_user',
    title: 'Insurance Safety Gating',
    tagline: 'Prerequisite Risk Transfer Validator',
    desc: 'Checks protection first: validates whether the client possesses 10–15× annual income in pure term life cover and adequate family floater health insurance before unlocking aggressive equity growth allocations.',
    formula: 'Term Adequacy = (Cover >= 12 × Annual Income) ∧ Health Cover >= ₹10,00,000',
    inputs: ['Existing Term Life Cover', 'Family Health Insurance Cover', 'Number of Dependents'],
    outputs: ['Safety Gating Audit (Passed / Action Required)', 'Identified Coverage Gap in ₹ Lakhs'],
    guarantee: 'Helps protect your wealth plan from an unexpected medical or mortality shock.',
  },
  {
    step: '05',
    id: 'inflation',
    phase: 'Phase III: Mathematical Solvers',
    icon: 'trending_up',
    title: 'Compounded Inflation Solver',
    tagline: '6.0% Compounded CPI Goal Deflator',
    desc: 'Compounds future life milestones (Child Higher Education, Home Purchase, Healthcare, Retirement) at a strict 6.0% Indian CPI inflation rate, subtracting any scheduled one-off lump-sum inflows.',
    formula: 'Target_FV = PV × (1 + 0.06)^Years – Σ [ LumpSum_inflow_k × (1 + r)^(Years - t_k) ]',
    inputs: ['Current Goal Costs in Today’s Rupees', 'Target Horizon in Years', 'Expected Lumpsum Inflows'],
    outputs: ['Inflated Rupee Requirement', 'Milestone Outflow Schedule by Calendar Year'],
    guarantee: 'Prevents purchasing power erosion by mathematically compounding real Indian consumer inflation.',
  },
  {
    step: '06',
    id: 'allocation',
    phase: 'Phase III: Mathematical Solvers',
    icon: 'pie_chart',
    title: 'Asset Allocation & Glide Path',
    tagline: 'Risk-Weighted Multi-Asset Engine',
    desc: 'Determines custom asset class weights across Equity (Growth), Fixed Income (Debt/Liquidity), and Gold (Hedge) with automatic glide-path de-risking as goals near maturity.',
    formula: 'W_Equity + W_Debt + W_Gold = 100.0%  (Asset-weighted expected CAGR)',
    inputs: ['Risk Profile (1.0–5.0)', 'Target Horizon (5–35 Years)', 'Client Age & Retirement Timeline'],
    outputs: ['Exact Asset Weight Proportions (%)', 'Expected Asset-Weighted Portfolio CAGR (%)'],
    guarantee: 'Eliminates arbitrary guesswork with proven modern portfolio theory & glide-path de-risking.',
  },
  {
    step: '07',
    id: 'tax',
    phase: 'Phase III: Mathematical Solvers',
    icon: 'account_tree',
    title: 'Instrument & Tax Optimizer',
    tagline: 'Finance Act 2024 Direct Fund Engine',
    desc: 'Matches index, debt and gold mutual fund categories to your plan, lists popular AMCs, and applies Finance Act 2024 LTCG (12.5% over ₹1.25L) & STCG (20%) tax optimization and penny-rounded rupee sum reconciliation.',
    formula: 'Rupee_Allocation_j = Round( gcm × Weight_j )  →  Σ Rupee_Allocation = gcm (Exact)',
    inputs: ['Asset Proportions', 'Monthly Surplus (gcm)', 'Finance Act 2024 Capital Gains Rules'],
    outputs: ['Fund Categories & Popular AMCs', 'Rupee SIP per Category', 'Post-Tax Return Estimates'],
    guarantee: '100% direct mutual funds with zero distributor trail commissions and exact rupee reconciliation.',
  },
  {
    step: '08',
    id: 'synthesis',
    phase: 'Phase IV: Review',
    icon: 'article',
    title: 'Executive Synthesis Agent',
    tagline: 'Plain-English Report & Ledger',
    desc: 'Synthesizes all mathematical proofs, asset allocation rationale, tax efficiency notes, and year-by-year cashflow ledgers into an explainable, auditable executive report.',
    formula: 'Ledger: Year_t = Portfolio_(t-1) × (1 + r) + Deposits_t – MilestoneOutflows_t',
    inputs: ['Outputs from Agents 01 through 07', 'Year-by-Year Cashflow Schedule'],
    outputs: ['Executive Strategy Report', 'Auditable Cashflow Ledger Table', 'Actionable Next Steps'],
    guarantee: 'Every recommendation is completely explainable, verifiable, and free of hidden sales pitches.',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const [openFaq, setOpenFaq] = useState(null);
  const [activeNav, setActiveNav] = useState('overview');
  const [selectedAgentIdx, setSelectedAgentIdx] = useState(0);

  const activeAgent = AGENT_PIPELINE[selectedAgentIdx];

  const rootRef = useRef(null);
  useReveal(rootRef);
  useSpotlight(rootRef);
  const [pastHero, setPastHero] = useState(false);

  const handleStartPlanning = () => {
    if (isAuthenticated) {
      if (user?.has_report || user?.latest_report) {
        navigate('/dashboard', { state: { report: user?.latest_report } });
      } else {
        navigate('/questionnaire');
      }
    } else {
      navigate('/login');
    }
  };

  const toggleFaq = (idx) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  useEffect(() => {
    const handleScroll = () => {
      const sections = NAV_ITEMS.map(item => document.getElementById(item.id)).filter(Boolean);
      const scrollPosition = window.scrollY + 140;
      setPastHero(window.scrollY > 600);

      for (let i = sections.length - 1; i >= 0; i--) {
        const section = sections[i];
        if (section.offsetTop <= scrollPosition) {
          setActiveNav(NAV_ITEMS[i].id);
          break;
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (e, id) => {
    e.preventDefault();
    setActiveNav(id);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div ref={rootRef} className="landing min-h-screen bg-[var(--bg-canvas)] text-[var(--text-main)] flex flex-col font-sans antialiased selection:bg-[var(--primary-subtle)]">
      <Intro />
      <CustomCursor />

      {/* Top Navigation */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[var(--bg-canvas)]/90 backdrop-blur-md border-b border-[var(--border-hairline)] px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[var(--primary-base)] text-[var(--primary-text)] flex items-center justify-center font-serif text-sm font-bold shadow-xs">
              GW
            </span>
            <div className="flex flex-col leading-none">
              <span className="font-extrabold text-base tracking-tight text-[var(--text-main)]">GoalWiser</span>
              <span className="text-[10px] text-[var(--text-muted)] font-mono uppercase tracking-widest mt-0.5">Lakshya</span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {NAV_ITEMS.map(item => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => scrollToSection(e, item.id)}
                className={`transition-colors py-1 ${activeNav === item.id
                    ? 'text-[var(--text-main)] border-b-2 border-[var(--primary-base)] font-bold'
                    : 'hover:text-[var(--text-main)]'
                  }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* User Controls */}
          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={logout}
                  className="px-3 py-1.5 rounded-lg btn-secondary text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  title="Sign Out"
                >
                  <span className="material-symbols-outlined text-[16px]">logout</span>
                  <span>Sign Out</span>
                </button>
                <button
                  onClick={handleStartPlanning}
                  className="px-4 py-1.5 rounded-lg btn-primary text-xs font-semibold tracking-wide flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  <span>{user?.has_report || user?.latest_report ? 'View Dashboard' : 'Open Planner'}</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => navigate('/login')}
                className="px-4 py-1.5 rounded-lg btn-primary text-xs font-semibold tracking-wide flex items-center gap-1 shadow-xs cursor-pointer"
              >
                <span className="hidden sm:inline">Access Terminal</span>
                <span className="sm:hidden">Sign in</span>
                <span className="material-symbols-outlined text-[16px]">login</span>
              </button>
            )}
          </div>
        </div>
        <ScrollProgress />
      </header>

      {/* Main Content */}
      <main className="flex-grow pt-16">
        {/* Hero Section */}
        <section className="hero py-12 md:py-20 px-6 max-w-7xl mx-auto" id="overview">
          <div className="aurora one" />
          <div className="aurora two" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Left Column: Thesis & Call to Action */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] text-xs font-medium w-fit">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--success-emerald)]" />
                <span>100% Commission-Free · Direct Mutual Funds</span>
              </div>

              <ParticleWord text="LAKSHYA" />

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[var(--text-main)] tracking-tight leading-[1.12]">
                <span className="sr-only">Clear, commission-free wealth planning for what truly matters in life.</span>
                <span aria-hidden="true">
                  Commission-free wealth planning for
                  <span className="swap">
                    <span>{[...GOALS, GOALS[0]].map((goal, i) => <b key={i}>{goal}</b>)}</span>
                  </span>
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-muted)] leading-relaxed max-w-2xl font-normal">
                Know exactly when you can retire, how to protect your family, and how to fund your children's dreams. We analyze your salary, EPF, PPF, NPS, real 6% Indian inflation, and latest tax rules to give you an exact, personalized wealth roadmap.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleStartPlanning}
                  className="px-6 py-3 rounded-lg btn-primary text-sm font-semibold tracking-wide flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  <span>Build Your Personal Plan</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>

                <a
                  href="#architecture"
                  className="px-6 py-3 rounded-lg btn-secondary text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <span>How We Plan Your Wealth</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_downward</span>
                </a>
              </div>

              {/* Pillars Checklist */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-[var(--success-emerald)]">check_circle</span>
                  <span>Zero distributor kickbacks</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-[var(--success-emerald)]">check_circle</span>
                  <span>Exact rupee allocation</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-[var(--success-emerald)]">check_circle</span>
                  <span>Confidential & ad-free</span>
                </div>
              </div>
            </div>

            {/* Right Column: Real-World Plan Specimen */}
            <div className="lg:col-span-5">
              <div className="card-fiduciary beam p-6 md:p-7 space-y-6" data-reveal data-tilt>
                <div className="flex justify-between items-start pb-4 border-b border-[var(--border-hairline)]">
                  <div>
                    <span className="text-xs font-mono uppercase tracking-widest text-[var(--text-muted)]">Client Plan Specimen</span>
                    <h3 className="text-base font-bold text-[var(--text-main)] mt-0.5">Rahul (32) & Pooja (30) · Bengaluru</h3>
                    <p className="text-[11px] text-[var(--text-subtle)] mt-0.5">Dream Home in 6 Yrs + Retirement at 55</p>
                  </div>
                  <span className="badge-emerald font-mono">
                    Plan Feasible
                  </span>
                </div>

                {/* Target Metric */}
                <div className="p-4 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Required Target Corpus</span>
                  <div className="text-2xl font-bold font-mono text-[var(--text-main)] tabular-nums">
                    <CountUp to={14500000} />
                  </div>
                  <p className="text-xs text-[var(--text-muted)] flex items-center gap-1 mt-1">
                    <span className="material-symbols-outlined text-[14px] text-[var(--accent-gold)]">trending_up</span>
                    <span>Compounded at 6.0% annual Indian CPI</span>
                  </p>
                </div>

                {/* Asset Mix Breakdown */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-[var(--text-main)]">Target Asset Allocation</span>
                    <span className="text-[var(--text-muted)] font-mono">Moderate Balanced</span>
                  </div>
                  <div className="alloc-bar h-2 rounded-full overflow-hidden flex bg-[var(--bg-muted)]">
                    <div className="bg-[#059669] w-[55%]" title="Equity 55%" />
                    <div className="bg-[#0284c7] w-[30%]" title="Debt 30%" />
                    <div className="bg-[#d97706] w-[15%]" title="Gold 15%" />
                  </div>
                  <div className="grid grid-cols-3 text-[11px] font-mono text-[var(--text-muted)] pt-1">
                    <div><span className="inline-block w-2 h-2 rounded-full bg-[#059669] mr-1" />55% Eq</div>
                    <div><span className="inline-block w-2 h-2 rounded-full bg-[#0284c7] mr-1" />30% Debt</div>
                    <div><span className="inline-block w-2 h-2 rounded-full bg-[#d97706] mr-1" />15% Gold</div>
                  </div>
                </div>

                {/* Monthly Surplus Allocation */}
                <div className="pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Recommended Monthly SIP</span>
                    <div className="text-lg font-bold font-mono text-[var(--text-main)] tabular-nums">
                      <CountUp to={32500} /> <span className="text-xs font-normal text-[var(--text-muted)] font-sans">/ month</span>
                    </div>
                  </div>
                  <button
                    onClick={handleStartPlanning}
                    className="px-3.5 py-1.5 rounded-lg btn-secondary text-xs font-medium cursor-pointer"
                  >
                    Calculate Yours
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div>
            {[0, 1].map((copy) => (
              <React.Fragment key={copy}>
                {[...MARQUEE, ...MARQUEE].map((word, i) => <span key={i}>{word} ✦</span>)}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* ── 8-Agent Interactive Pipeline Orchestrator (REDESIGNED FORMAT) ── */}
        <section className="py-20 px-6 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]" id="architecture">
          <div className="max-w-7xl mx-auto space-y-10">
            {/* Section Heading */}
            <div className="max-w-3xl" data-reveal>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] text-xs font-medium mb-3">
                <span className="material-symbols-outlined text-[16px] text-[var(--primary-base)]">verified</span>
                <span>The Lakshya Advisory Method</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[var(--text-main)] tracking-tight">
                Eight specialized planning stages acting as your personal wealth committee.
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-muted)] mt-2.5 leading-relaxed">
                Rather than relying on a generic sales pitch or a rigid calculator, Lakshya breaks down financial planning into eight verified steps, ensuring every rupee is protected and strategically invested.
              </p>
            </div>

            {/* Quick Interactive Stage Stepper Bar */}
            <div className="overflow-x-auto pb-2 -mx-2 px-2 no-scrollbar">
              <div className="flex items-center gap-2 min-w-max">
                {AGENT_PIPELINE.map((agent, idx) => {
                  const isSelected = selectedAgentIdx === idx;
                  return (
                    <button
                      key={agent.step}
                      onClick={() => setSelectedAgentIdx(idx)}
                      className={`px-3 py-2 rounded-lg text-left transition-all duration-150 flex items-center gap-2 cursor-pointer border ${isSelected
                          ? 'bg-[var(--primary-base)] text-[var(--primary-text)] border-transparent shadow-xs font-bold'
                          : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-hairline)] hover:border-[var(--border-subtle)] hover:text-[var(--text-main)]'
                        }`}
                    >
                      <span className={`text-[11px] font-mono font-bold ${isSelected ? 'text-[var(--primary-text)]' : 'text-[var(--text-subtle)]'
                        }`}>
                        {agent.step}
                      </span>
                      <span className="text-xs font-medium whitespace-nowrap">{agent.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Split Pipeline Visualizer */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left Column: Structured Pipeline Stages Rail (5 Cols) */}
              <div className="lg:col-span-5 space-y-2">
                {AGENT_PIPELINE.map((agent, idx) => {
                  const isSelected = selectedAgentIdx === idx;
                  return (
                    <div
                      key={agent.step}
                      data-reveal
                      style={{ '--d': `${idx * 60}ms` }}
                      onClick={() => setSelectedAgentIdx(idx)}
                      className={`fill-row p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${isSelected
                          ? 'bg-[var(--bg-surface)] border-[var(--primary-base)] shadow-md'
                          : 'bg-[var(--bg-surface)]/60 border-[var(--border-hairline)] hover:bg-[var(--bg-surface)] hover:border-[var(--border-subtle)]'
                        }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${isSelected
                            ? 'bg-[var(--primary-base)] text-[var(--primary-text)] shadow-xs'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border-hairline)]'
                          }`}>
                          <span className="material-symbols-outlined text-[20px]">{agent.icon}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono font-bold text-[var(--text-subtle)]">STAGE {agent.step}</span>
                            <span className="text-[10px] font-mono text-[var(--text-muted)] hidden sm:inline">· {agent.phase.split(':')[0]}</span>
                          </div>
                          <h3 className={`text-xs sm:text-sm font-bold truncate ${isSelected ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)]'
                            }`}>
                            {agent.title}
                          </h3>
                        </div>
                      </div>

                      <span className={`material-symbols-outlined text-[18px] transition-transform ${isSelected ? 'text-[var(--primary-base)] translate-x-0.5' : 'text-[var(--text-subtle)] opacity-40'
                        }`}>
                        arrow_forward
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Right Column: Active Stage Deep-Dive Inspector Terminal (7 Cols) */}
              <div className="lg:col-span-7 card-fiduciary beam p-6 sm:p-8 bg-[var(--bg-surface)] border-2 border-[var(--border-subtle)] flex flex-col justify-between shadow-lg relative overflow-hidden">
                {/* Background Accent Subtle Glow */}
                <div className="absolute top-0 right-0 w-48 h-48 bg-[var(--primary-subtle)]/20 rounded-full blur-3xl pointer-events-none" />

                <div key={activeAgent.id} className="stage-pop space-y-6 relative z-10">
                  {/* Inspector Header */}
                  <div className="flex justify-between items-start pb-4 border-b border-[var(--border-hairline)]">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-[var(--primary-base)] text-[var(--primary-text)] flex items-center justify-center shadow-xs">
                        <span className="material-symbols-outlined text-[26px]">{activeAgent.icon}</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-[var(--primary-base)] dark:text-[var(--primary-hover)]">
                            STAGE {activeAgent.step} OF 08
                          </span>
                          <span className="badge-subtle text-[10px]">{activeAgent.phase}</span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-extrabold text-[var(--text-main)] tracking-tight mt-0.5">
                          {activeAgent.title}
                        </h3>
                      </div>
                    </div>
                  </div>

                  {/* Core Description & Tagline */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] font-bold">
                      Domain Mandate & Role
                    </h4>
                    <p className="text-sm sm:text-base text-[var(--text-main)] leading-relaxed font-medium">
                      {activeAgent.desc}
                    </p>
                  </div>

                  {/* Verified Financial Logic Box */}
                  <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] space-y-1.5 font-mono">
                    <div className="flex justify-between items-center text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                      <span className="font-sans">Verified Financial Logic & Formula</span>
                      <span className="text-[var(--primary-base)] dark:text-[var(--primary-hover)] font-sans">Exact Calculation</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--text-main)] font-semibold break-all">
                      {activeAgent.formula}
                    </p>
                  </div>

                  {/* Inputs & Outputs Flow */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
                    <div className="p-3.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
                      <span className="text-[10px] font-mono font-bold text-[var(--text-muted)] uppercase block">
                        What We Analyze
                      </span>
                      <ul className="space-y-1.5">
                        {activeAgent.inputs.map((inp, idx) => (
                          <li key={idx} className="flex items-center gap-2 text-[var(--text-main)] font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-subtle)]" />
                            <span>{inp}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
                      <span className="text-[10px] font-mono font-bold text-[var(--success-emerald)] uppercase block">
                        What You Receive
                      </span>
                      <ul className="space-y-1.5">
                        {activeAgent.outputs.map((out, idx) => (
                          <li key={idx} className="flex items-center gap-2 text-[var(--text-main)] font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--success-emerald)]" />
                            <span>{out}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Guarantee Box */}
                  <div className="p-3.5 rounded-lg bg-[var(--success-subtle)] border border-[var(--success-emerald)]/20 text-xs text-[var(--text-main)] flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-[18px] text-[var(--success-emerald)] flex-shrink-0 mt-0.5">
                      verified
                    </span>
                    <div>
                      <strong className="text-[var(--success-emerald)] font-bold text-[11px] uppercase tracking-wider block font-sans">
                        Our Quality Guarantee
                      </strong>
                      <span className="text-xs leading-relaxed text-[var(--text-main)] font-sans">
                        {activeAgent.guarantee}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Navigation Controls Footer */}
                <div className="pt-6 mt-6 border-t border-[var(--border-hairline)] flex justify-between items-center relative z-10">
                  <button
                    onClick={() => setSelectedAgentIdx((selectedAgentIdx - 1 + AGENT_PIPELINE.length) % AGENT_PIPELINE.length)}
                    className="px-3.5 py-1.5 rounded-lg btn-secondary text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                    <span>Previous Stage</span>
                  </button>

                  <div className="text-xs font-mono text-[var(--text-muted)] font-semibold">
                    {selectedAgentIdx + 1} / {AGENT_PIPELINE.length}
                  </div>

                  <button
                    onClick={() => setSelectedAgentIdx((selectedAgentIdx + 1) % AGENT_PIPELINE.length)}
                    className="px-4 py-1.5 rounded-lg btn-primary text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <span>Next Stage</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Standards & Trust */}
        <section className="py-20 px-6 border-t border-[var(--border-hairline)]" id="fiduciary">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-6 space-y-6" data-reveal>
                <div>
                  <span className="text-xs font-mono uppercase tracking-widest text-[var(--text-muted)]">Unbiased by design</span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-main)] mt-1 tracking-tight">
                    Why objective wealth advice requires zero distributor commissions.
                  </h2>
                </div>

                <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
                  In India, the majority of mutual fund distributors earn ongoing trailing commissions between 1.0% and 2.0% per year paid directly out of your invested corpus. Over a 20-year horizon, this silent fee can erode up to 30% of your total compound returns.
                </p>

                <div className="space-y-3 pt-2">
                  <div className="flex items-start gap-3 p-3.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                    <span className="material-symbols-outlined text-[20px] text-[var(--success-emerald)] mt-0.5">verified</span>
                    <div>
                      <h4 className="text-sm font-bold text-[var(--text-main)]">100% Direct Plans & Low-Cost Index Funds</h4>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">We suggest direct mutual fund plans with low expense ratios.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                    <span className="material-symbols-outlined text-[20px] text-[var(--success-emerald)] mt-0.5">account_balance_wallet</span>
                    <div>
                      <h4 className="text-sm font-bold text-[var(--text-main)]">Exact Rupee Allocation Integrity</h4>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">Every single rupee of monthly surplus is allocated across asset classes with zero rounding drift.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                    <span className="material-symbols-outlined text-[20px] text-[var(--success-emerald)] mt-0.5">lock</span>
                    <div>
                      <h4 className="text-sm font-bold text-[var(--text-main)]">Encrypted & Confidential Session Data</h4>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">Your personal financial records remain private and are never monetized or sold to third-party lenders.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pledge Box */}
              <div className="lg:col-span-6">
                <div data-reveal data-tilt className="card-fiduciary p-8 space-y-6 bg-[var(--bg-surface)] border-2 border-[var(--primary-base)]/20 shadow-lg">
                  <div className="flex items-center gap-3 pb-4 border-b border-[var(--border-hairline)]">
                    <span className="w-10 h-10 rounded-xl bg-[var(--primary-base)] text-[var(--primary-text)] flex items-center justify-center font-bold text-lg">
                      §
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-[var(--text-main)]">The GoalWiser Commitment</h3>
                      <span className="text-xs font-mono text-[var(--text-muted)]">No commissions, no sales incentives</span>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed italic">
                    "Every mathematical calculation, inflation compounding rate, and instrument selection executed within GoalWiser is designed strictly for client wealth maximization. We accept zero kickbacks, zero trailing commissions, and zero affiliate incentives from asset management companies."
                  </p>

                  <div className="grid grid-cols-2 gap-3 pt-2 text-xs font-mono">
                    <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
                      <span className="text-[10px] text-[var(--text-muted)] block">DISTRIBUTOR FEES</span>
                      <span className="text-sm font-bold text-[var(--danger-rose)]">0.00%</span>
                    </div>
                    <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
                      <span className="text-[10px] text-[var(--text-muted)] block">PLAN TYPE</span>
                      <span className="text-sm font-bold text-[var(--success-emerald)]">100% DIRECT</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Objective Comparison Table */}
        <section className="py-20 px-6 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]" id="comparison">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="max-w-2xl" data-reveal>
              <span className="text-xs font-mono uppercase tracking-widest text-[var(--text-muted)]">Objective Standard</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-main)] mt-1 tracking-tight">
                How GoalWiser compares to conventional financial advisory.
              </h2>
            </div>

            <div data-reveal className="card-fiduciary overflow-hidden bg-[var(--bg-surface)]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[var(--bg-subtle)] text-[var(--text-main)] border-b border-[var(--border-hairline)] font-bold">
                      <th className="p-4">Advisory Dimension</th>
                      <th className="p-4 text-[var(--text-muted)]">Mutual Fund Distributors (Regular Plans)</th>
                      <th className="p-4 text-[var(--text-muted)]">Generic Online SIP Calculators</th>
                      <th className="p-4 bg-[var(--primary-subtle)] text-[var(--primary-base)] dark:text-[var(--primary-hover)] font-extrabold">GoalWiser</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] text-[var(--text-muted)]">
                    <tr>
                      <td className="p-4 font-bold text-[var(--text-main)]">Commission Structure</td>
                      <td className="p-4 text-[var(--danger-rose)]">1.0%–2.0% annual trailing fees</td>
                      <td className="p-4">Free (leads monetized to distributors)</td>
                      <td className="p-4 bg-[var(--primary-subtle)]/40 font-bold text-[var(--success-emerald)]">0% Commission (100% Direct Plans)</td>
                    </tr>
                    <tr>
                      <td className="p-4 font-bold text-[var(--text-main)]">Retirement EPF / NPS Integration</td>
                      <td className="p-4">Ignored (focus on selling fresh funds)</td>
                      <td className="p-4">None</td>
                      <td className="p-4 bg-[var(--primary-subtle)]/40 font-bold text-[var(--text-main)]">Full EPF, PPF & NPS Tier-1 deduction</td>
                    </tr>
                    <tr>
                      <td className="p-4 font-bold text-[var(--text-main)]">Inflation Modeling</td>
                      <td className="p-4">Static nominal growth assumptions</td>
                      <td className="p-4">Flat rate, no milestone timing</td>
                      <td className="p-4 bg-[var(--primary-subtle)]/40 font-bold text-[var(--text-main)]">6.0% Compounded Indian CPI per goal</td>
                    </tr>
                    <tr>
                      <td className="p-4 font-bold text-[var(--text-main)]">Tax Optimization</td>
                      <td className="p-4">Rarely accounted for in pitch books</td>
                      <td className="p-4">None</td>
                      <td className="p-4 bg-[var(--primary-subtle)]/40 font-bold text-[var(--text-main)]">Finance Act 2024 LTCG/STCG rules applied</td>
                    </tr>
                    <tr>
                      <td className="p-4 font-bold text-[var(--text-main)]">Rupee Allocation Precision</td>
                      <td className="p-4">Approximated per fund push</td>
                      <td className="p-4">Isolated SIP amounts</td>
                      <td className="p-4 bg-[var(--primary-subtle)]/40 font-bold text-[var(--text-main)]">Exact penny reconciliation to surplus</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-20 px-6 border-t border-[var(--border-hairline)]" id="faq">
          <div className="max-w-4xl mx-auto space-y-8">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-[var(--text-muted)]">Frequently Asked Questions</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-main)] mt-1 tracking-tight">
                Clear answers about how GoalWiser works.
              </h2>
            </div>

            <div className="space-y-3">
              {[
                { q: 'How are the AMCs chosen?', a: 'They are the five largest fund houses in India by average assets managed, listed in that order. Size is not a measure of returns, so compare direct plans and expense ratios before choosing.' },
                { q: 'How does GoalWiser calculate my monthly investable surplus?', a: 'Our Affordability Agent subtracts fixed non-negotiable living costs, ongoing EMIs, and a designated emergency reserve from your net monthly income to find your exact unencumbered investment capacity.' },
                { q: 'Why is 6% inflation used for goal compounding?', a: 'Historical consumer price index (CPI) inflation in India averages between 5.5% and 6.5%. Compounding future targets (like education and retirement) at 6% ensures you build purchasing power rather than just nominal paper wealth.' },
                { q: 'How are capital gains taxes handled under Finance Act 2024?', a: 'Our Instrument & Tax Optimizer models the new capital gains regime: listed equity LTCG at 12.5% (with ₹1.25L yearly exemption) and STCG at 20%, ensuring post-tax portfolio returns are accurately projected.' },
              ].map((faq, idx) => (
                <div key={idx} className="card-fiduciary overflow-hidden" data-reveal style={{ '--d': `${idx * 80}ms` }}>
                  <button
                    onClick={() => toggleFaq(idx)}
                    aria-expanded={openFaq === idx}
                    className="w-full p-4 text-left font-bold text-sm sm:text-base text-[var(--text-main)] flex justify-between items-center cursor-pointer hover:bg-[var(--bg-subtle)] transition-colors"
                  >
                    <span>{faq.q}</span>
                    <span className="material-symbols-outlined text-[18px] text-[var(--text-muted)] transition-transform duration-200"
                      style={{ transform: openFaq === idx ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                      expand_more
                    </span>
                  </button>
                  <div className={`faq-body ${openFaq === idx ? 'open' : ''}`} inert={openFaq !== idx}>
                    <div>
                      <p className="p-4 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                        {faq.a}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="py-20 px-6 border-t border-[var(--border-hairline)] bg-[var(--primary-base)] text-[var(--primary-text)]">
          <div className="max-w-4xl mx-auto text-center space-y-6" data-reveal>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Ready to build your wealth blueprint?
            </h2>
            <p className="text-sm sm:text-base text-[var(--primary-text)]/80 max-w-xl mx-auto leading-relaxed">
              Experience transparent, eight-agent wealth reasoning with zero commissions, exact rupee reconciliation, and Finance Act 2024 tax optimization.
            </p>
            <div className="pt-2">
              <button
                onClick={handleStartPlanning}
                className="px-8 py-3.5 rounded-lg bg-[var(--bg-surface)] text-[var(--primary-base)] font-bold text-sm tracking-wide shadow-md hover:bg-[var(--bg-subtle)] transition-all cursor-pointer"
              >
                Start the Questionnaire
              </button>
            </div>
          </div>
        </section>
      </main>

      {pastHero && (
        <button onClick={handleStartPlanning} className="fab px-5 py-3 btn-primary text-sm font-bold cursor-pointer">
          Plan my goal →
        </button>
      )}

      {/* Footer */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-8 text-xs text-[var(--text-muted)]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-[var(--primary-base)] text-[var(--primary-text)] flex items-center justify-center font-serif text-xs font-bold">
              GW
            </span>
            <span className="font-bold text-[var(--text-main)]">GoalWiser (Lakshya)</span>
            <span>· Wealth Architecture</span>
          </div>
          <p>© {new Date().getFullYear()} GoalWiser. Not SEBI registered. Mutual funds are subject to market risks.</p>
        </div>
      </footer>
    </div>
  );
}
