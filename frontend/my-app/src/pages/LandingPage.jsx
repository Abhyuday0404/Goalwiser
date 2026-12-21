import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'architecture', label: 'How it works' },
  { id: 'limits', label: 'What it is not' },
  { id: 'faq', label: 'FAQ' },
];

const AGENT_PIPELINE = [
  {
    step: '01', id: 'risk', phase: 'About you', icon: 'psychology', title: 'Risk comfort',
    desc: 'Eight everyday questions show how you feel about ups and downs in the value of your money.',
    formula: 'Score = average of your 8 answers, from 1 to 5',
    inputs: ['Your 8 answers'],
    outputs: ['Cautious, moderate or aggressive', 'A note if your answers disagree'],
    guarantee: 'If your answers pull in opposite directions, we lean cautious.',
  },
  {
    step: '02', id: 'cashflow', phase: 'About you', icon: 'payments', title: 'What you can set aside',
    desc: 'Takes your income, subtracts spending and loan payments, and keeps some back for emergencies.',
    formula: 'Left over = income - spending - loan payments',
    inputs: ['Monthly income', 'Spending', 'Loan payments', 'Savings'],
    outputs: ['A monthly amount for your goal', 'Emergency fund status'],
    guarantee: 'The monthly amount never exceeds what you have left over.',
  },
  {
    step: '03', id: 'retirement', phase: 'About you', icon: 'account_balance', title: 'Retirement savings',
    desc: 'Adds up your EPF, PPF and NPS so you do not plan to save the same money twice.',
    formula: 'Total = EPF + PPF + NPS and similar balances',
    inputs: ['EPF / VPF balance', 'PPF', 'NPS'],
    outputs: ['What you already have for later'],
    guarantee: 'Shows these separately so you can check them.',
  },
  {
    step: '04', id: 'insurance', phase: 'Safety first', icon: 'verified_user', title: 'Insurance check',
    desc: 'Looks for gaps in life and health cover before you think about investing.',
    formula: 'Compares your cover with your income and dependents',
    inputs: ['Life cover', 'Health cover', 'Dependents'],
    outputs: ['Any gap, in rupees'],
    guarantee: 'Gaps are shown clearly. They do not stop you from seeing your plan.',
  },
  {
    step: '05', id: 'inflation', phase: 'The maths', icon: 'trending_up', title: 'Future cost',
    desc: 'Works out what your goal may cost later, because prices rise over time.',
    formula: 'Future cost = cost today x (1 + 6%) ^ years',
    inputs: ['Cost today', 'Years to go', 'Money you expect to receive'],
    outputs: ['Amount needed', 'Whether it looks reachable'],
    guarantee: '6% is an assumption. Actual prices may rise faster or slower.',
  },
  {
    step: '06', id: 'allocation', phase: 'The maths', icon: 'pie_chart', title: 'Example mix',
    desc: 'Shows an example split between equity, debt and gold funds. Shorter goals hold less equity.',
    formula: 'Equity + Debt + Gold = 100%',
    inputs: ['Risk comfort', 'Years to go', 'Age'],
    outputs: ['An example percentage split'],
    guarantee: 'An example to learn from, not a recommendation.',
  },
  {
    step: '07', id: 'categories', phase: 'The maths', icon: 'account_tree', title: 'Fund categories and tax',
    desc: 'Explains which types of mutual fund are commonly used for each part, and how they are taxed.',
    formula: 'Monthly amount for each part = total x its percentage',
    inputs: ['Example mix', 'Monthly amount'],
    outputs: ['Fund categories', 'Estimated tax effect'],
    guarantee: 'Categories only. We never name a fund house or scheme.',
  },
  {
    step: '08', id: 'synthesis', phase: 'Your report', icon: 'article', title: 'Plain-English summary',
    desc: 'Puts it together in one report, with options if your goal looks out of reach.',
    formula: 'Each year: last year, plus growth and savings, minus goal spending',
    inputs: ['All the steps above'],
    outputs: ['Summary report', 'Year-by-year table'],
    guarantee: 'Returns are estimates and are never promised.',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const [openFaq, setOpenFaq] = useState(null);
  const [activeNav, setActiveNav] = useState('overview');
  const [selectedAgentIdx, setSelectedAgentIdx] = useState(0);

  const activeAgent = AGENT_PIPELINE[selectedAgentIdx];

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
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-main)] flex flex-col font-sans antialiased selection:bg-[var(--primary-subtle)]">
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
                <span>Sign in</span>
                <span className="material-symbols-outlined text-[16px]">login</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow pt-16">
        {/* Hero Section */}
        <section className="py-16 md:py-24 px-6 max-w-7xl mx-auto" id="overview">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Left Column: Thesis & Call to Action */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] text-xs font-medium w-fit">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--success-emerald)]" />
                <span>Free learning tool · Not investment advice</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[var(--text-main)] tracking-tight leading-[1.12]">
                Understand what your goal needs, in plain language.
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-muted)] leading-relaxed max-w-2xl font-normal">
                See what a goal may cost later, how much to set aside each month, and how different mutual fund categories work. GoalWiser uses your income, EPF, PPF, NPS, inflation and tax rules to explain it step by step.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleStartPlanning}
                  className="px-6 py-3 rounded-lg btn-primary text-sm font-semibold tracking-wide flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  <span>Plan a goal</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>

                <a
                  href="#architecture"
                  className="px-6 py-3 rounded-lg btn-secondary text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <span>How it works</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_downward</span>
                </a>
              </div>

              {/* Fiduciary Pillars Checklist */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-[var(--success-emerald)]">check_circle</span>
                  <span>No product names</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-[var(--success-emerald)]">check_circle</span>
                  <span>Every number explained</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-[var(--success-emerald)]">check_circle</span>
                  <span>No buy or sell calls</span>
                </div>
              </div>
            </div>

            {/* Right Column: Real-World Plan Specimen */}
            <div className="lg:col-span-5">
              <div className="card-fiduciary p-6 md:p-7 space-y-6">
                <div className="flex justify-between items-start pb-4 border-b border-[var(--border-hairline)]">
                  <div>
                    <span className="text-xs font-mono uppercase tracking-widest text-[var(--text-muted)]">Example only</span>
                    <h3 className="text-base font-bold text-[var(--text-main)] mt-0.5">A couple in their early 30s</h3>
                    <p className="text-[11px] text-[var(--text-subtle)] mt-0.5">Home in 6 years, retirement at 55</p>
                  </div>
                  <span className="badge-emerald font-mono">
                    Looks reachable
                  </span>
                </div>

                {/* Target Metric */}
                <div className="p-4 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Amount needed</span>
                  <div className="text-2xl font-bold font-mono text-[var(--text-main)] tabular-nums">
                    ₹ 1,45,00,000
                  </div>
                  <p className="text-xs text-[var(--text-muted)] flex items-center gap-1 mt-1">
                    <span className="material-symbols-outlined text-[14px] text-[var(--accent-gold)]">trending_up</span>
                    <span>Assumes prices rise 6% a year</span>
                  </p>
                </div>

                {/* Asset Mix Breakdown */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-[var(--text-main)]">Example mix</span>
                    <span className="text-[var(--text-muted)] font-mono">Moderate Balanced</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden flex bg-[var(--bg-muted)]">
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
                    <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Example monthly amount</span>
                    <div className="text-lg font-bold font-mono text-[var(--text-main)] tabular-nums">
                      ₹ 32,500 <span className="text-xs font-normal text-[var(--text-muted)] font-sans">/ month</span>
                    </div>
                  </div>
                  <button
                    onClick={handleStartPlanning}
                    className="px-3.5 py-1.5 rounded-lg btn-secondary text-xs font-medium cursor-pointer"
                  >
                    Try yours
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── How it works ── */}
        <section className="py-20 px-6 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]" id="architecture">
          <div className="max-w-7xl mx-auto space-y-10">
            {/* Section Heading */}
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] text-xs font-medium mb-3">
                <span className="material-symbols-outlined text-[16px] text-[var(--primary-base)]">verified</span>
                <span>How it works</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[var(--text-main)] tracking-tight">
                Eight steps, each one you can check.
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-muted)] mt-2.5 leading-relaxed">
                GoalWiser breaks goal planning into small steps and shows the working for each.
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
                      onClick={() => setSelectedAgentIdx(idx)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${isSelected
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
              <div className="lg:col-span-7 card-fiduciary p-6 sm:p-8 bg-[var(--bg-surface)] border-2 border-[var(--border-subtle)] flex flex-col justify-between shadow-lg relative overflow-hidden">
                {/* Background Accent Subtle Glow */}
                <div className="absolute top-0 right-0 w-48 h-48 bg-[var(--primary-subtle)]/20 rounded-full blur-3xl pointer-events-none" />

                <div className="space-y-6 relative z-10">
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
                      What this step does
                    </h4>
                    <p className="text-sm sm:text-base text-[var(--text-main)] leading-relaxed font-medium">
                      {activeAgent.desc}
                    </p>
                  </div>

                  {/* Verified Financial Logic Box */}
                  <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] space-y-1.5 font-mono">
                    <div className="flex justify-between items-center text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                      <span className="font-sans">How it is worked out</span>
                      <span className="text-[var(--primary-base)] dark:text-[var(--primary-hover)] font-sans">Formula</span>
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

                  {/* Note box */}
                  <div className="p-3.5 rounded-lg bg-[var(--success-subtle)] border border-[var(--success-emerald)]/20 text-xs text-[var(--text-main)] flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-[18px] text-[var(--success-emerald)] flex-shrink-0 mt-0.5">
                      verified
                    </span>
                    <div>
                      <strong className="text-[var(--success-emerald)] font-bold text-[11px] uppercase tracking-wider block font-sans">
                        Good to know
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

        {/* What it is not */}
        <section className="py-20 px-6 border-t border-[var(--border-hairline)]" id="limits">
          <div className="max-w-4xl mx-auto space-y-6">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-main)] tracking-tight">
              A learning tool, not an adviser.
            </h2>
            <ul className="space-y-3 text-sm sm:text-base text-[var(--text-muted)] leading-relaxed list-disc pl-5">
              <li>It does not tell you which fund, company or product to buy or sell.</li>
              <li>It does not predict or promise returns.</li>
              <li>It is not registered with SEBI as an investment adviser.</li>
              <li>Before investing, speak to a SEBI-registered investment adviser.</li>
            </ul>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-20 px-6 border-t border-[var(--border-hairline)]" id="faq">
          <div className="max-w-4xl mx-auto space-y-8">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-[var(--text-muted)]">Frequently Asked Questions</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-main)] mt-1 tracking-tight">
                Common questions.
              </h2>
            </div>

            <div className="space-y-3">
              {[
                { q: 'Is this investment advice?', a: 'No. GoalWiser is an educational tool. It shows how goal planning works using your numbers, and does not recommend any fund, company or product.' },
                { q: 'How is my monthly amount worked out?', a: 'It takes your income, subtracts spending and loan payments, and keeps part back for an emergency fund if you need one.' },
                { q: 'Why 6% inflation?', a: 'It is a planning assumption for how fast prices rise. Real inflation changes from year to year, so review your plan regularly.' },
                { q: 'How is tax handled?', a: 'The report estimates tax using current capital gains rules and a 30% slab. Your own tax may be different, so check with a tax professional.' },
              ].map((faq, idx) => (
                <div key={idx} className="card-fiduciary overflow-hidden">
                  <button
                    onClick={() => toggleFaq(idx)}
                    className="w-full p-4 text-left font-bold text-sm sm:text-base text-[var(--text-main)] flex justify-between items-center cursor-pointer hover:bg-[var(--bg-subtle)] transition-colors"
                  >
                    <span>{faq.q}</span>
                    <span className="material-symbols-outlined text-[18px] text-[var(--text-muted)] transition-transform duration-200"
                      style={{ transform: openFaq === idx ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                      expand_more
                    </span>
                  </button>
                  {openFaq === idx && (
                    <div className="p-4 pt-0 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="py-20 px-6 border-t border-[var(--border-hairline)] bg-[var(--primary-base)] text-[var(--primary-text)]">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Ready to see what your goal needs?
            </h2>
            <p className="text-sm sm:text-base text-[var(--primary-text)]/80 max-w-xl mx-auto leading-relaxed">
              Answer a few questions and see the numbers, with each one explained.
            </p>
            <div className="pt-2">
              <button
                onClick={handleStartPlanning}
                className="px-8 py-3.5 rounded-lg bg-[var(--bg-surface)] text-[var(--primary-base)] font-bold text-sm tracking-wide shadow-md hover:bg-[var(--bg-subtle)] transition-all cursor-pointer"
              >
                Start the questions
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-8 text-xs text-[var(--text-muted)]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-[var(--primary-base)] text-[var(--primary-text)] flex items-center justify-center font-serif text-xs font-bold">
              GW
            </span>
            <span className="font-bold text-[var(--text-main)]">GoalWiser (Lakshya)</span>
            <span>· Goal planning, explained</span>
          </div>
          <p>© {new Date().getFullYear()} GoalWiser. For education only. Not investment advice.</p>
        </div>
      </footer>
    </div>
  );
}
