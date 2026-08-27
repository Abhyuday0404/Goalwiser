import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import MarketTicker from '../components/MarketTicker';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'agents', label: 'AI Agents' },
  { id: 'pillars', label: 'Methodology' },
  { id: 'faq', label: 'Pricing' },
];

const LandingPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const [openFaq, setOpenFaq] = useState(null);
  const [activeNav, setActiveNav] = useState('home');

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
      const scrollPosition = window.scrollY + 120;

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
      const yOffset = -90;
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-background text-on-surface font-sans min-h-screen flex flex-col antialiased transition-colors duration-300">
      {/* TopNavBar Header */}
      <header className="fixed top-0 w-full z-50 bg-surface/90 dark:bg-[#09090b]/90 backdrop-blur-md border-b border-outline-variant/30 dark:border-[#27272a] transition-all duration-300">
        <div className="flex justify-between items-center px-6 md:px-8 h-16 max-w-[1440px] mx-auto">
          {/* Brand Logo */}
          <a className="text-[20px] font-extrabold text-on-surface flex items-center gap-2 tracking-tight" href="/">
            <span className="material-symbols-outlined text-[24px] text-primary">account_balance</span>
            <span>GoalWiser</span>
          </a>

          {/* Navigation Links (Home, AI Agents, Methodology, Pricing) */}
          <nav className="hidden md:flex items-center gap-8">
            {NAV_ITEMS.map(item => {
              const isActive = activeNav === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => scrollToSection(e, item.id)}
                  className={`text-[15px] transition-colors ${
                    isActive ? 'text-primary font-bold' : 'text-on-surface-variant font-semibold hover:text-on-surface'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Action Buttons & Theme Toggle */}
          <div className="flex items-center gap-3">
            <ThemeToggle />

            {isAuthenticated ? (
              <button
                onClick={logout}
                className="text-[12px] font-bold text-on-surface-variant hover:text-red-500 transition-colors px-2 py-1 flex items-center gap-1 cursor-pointer"
                title="Sign Out"
              >
                <span className="material-symbols-outlined text-[16px]">logout</span>
                Sign Out
              </button>
            ) : (
              <button
                onClick={() => navigate('/login')}
                className="text-[12px] font-bold text-on-surface hover:text-primary transition-colors px-2 py-1 cursor-pointer"
              >
                Sign In
              </button>
            )}

            <button
              onClick={handleStartPlanning}
              className="px-5 py-2 rounded-xl btn-primary text-[12px] font-bold uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
            >
              {isAuthenticated && (user?.has_report || user?.latest_report) ? (
                <>
                  <span>View Dashboard</span>
                  <span className="material-symbols-outlined text-[16px]">analytics</span>
                </>
              ) : (
                <>
                  <span>Build Your Plan</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow pt-16">

        {/* Live Market Ticker Carousel Bar */}
        <div className="w-full z-40 relative border-b border-outline-variant/30 bg-surface-container-high/30 py-1">
          <MarketTicker />
        </div>

        {/* Hero Section */}
        <section className="relative py-12 md:py-20 px-6 max-w-[1440px] mx-auto" id="home">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

            {/* Left Column */}
            <div className="lg:col-span-7 flex flex-col gap-6 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[11px] font-bold uppercase tracking-wider w-fit">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                INSTITUTIONAL AUTONOMOUS AI WEALTH PLANNING
              </div>

              <h1 className="text-[38px] sm:text-[50px] lg:text-[62px] font-extrabold text-on-surface leading-[1.08] tracking-tight">
                Unbiased Wealth Strategy, <br />
                Tailored <span className="text-primary">100%</span> to Your Life
              </h1>

              <p className="text-[16px] md:text-[17px] text-on-surface-variant leading-relaxed font-normal">
                Powered by an autonomous engine of <strong className="text-on-surface font-bold">8 specialized AI agents</strong> that audit your cash flows, EPF/PPF/NPS holdings, inflation rates, and insurance gaps — generating an institutional-grade, zero-commission roadmap in under 60 seconds.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row gap-4">
                <button
                  onClick={handleStartPlanning}
                  className="px-8 py-3.5 rounded-xl btn-primary text-white font-extrabold text-[12px] uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl cursor-pointer"
                >
                  BUILD YOUR PLAN NOW
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </button>

                <a
                  href="#agents"
                  className="px-8 py-3.5 rounded-xl bg-surface-container-high hover:bg-surface-container-highest border border-outline-variant/40 text-on-surface font-bold text-[12px] uppercase tracking-wider transition-all flex items-center justify-center gap-2"
                >
                  EXPLORE 8 AI AGENTS
                  <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
                </a>
              </div>
            </div>

            {/* Right Column: GoalWiser AI Blueprint Showcase */}
            <div className="lg:col-span-5">
              <div className="glass-card rounded-3xl p-6 md:p-8 border border-outline-variant/40 shadow-2xl relative space-y-6">
                
                {/* Blueprint Card Header */}
                <div className="flex justify-between items-center pb-4 border-b border-outline-variant/30">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-[20px]">analytics</span>
                    </div>
                    <div>
                      <h3 className="text-[16px] font-extrabold text-on-surface">GoalWiser AI Blueprint</h3>
                      <p className="text-[11px] text-on-surface-variant font-medium">Real-Time Multi-Agent Output</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-primary/15 text-primary text-[10px] font-bold uppercase tracking-wider border border-primary/30">
                    ● 100% FEASIBLE
                  </span>
                </div>

                {/* Target Wealth Corpus Box */}
                <div className="p-5 bg-surface-container-high/60 rounded-2xl border border-outline-variant/30 space-y-1">
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">TARGET WEALTH CORPUS (INFLATED)</p>
                  <p className="text-[30px] font-extrabold text-on-surface tracking-tight">₹1,25,00,000</p>
                  <p className="text-[11px] text-on-surface-variant font-semibold flex items-center gap-1">
                    <span className="material-symbols-outlined text-primary text-[14px]">verified</span> Grounded in 6% Indian CPI Compounding
                  </p>
                </div>

                {/* Asset Allocation Progress Bar */}
                <div className="space-y-2">
                  <div className="flex justify-between text-[12px] font-bold text-on-surface">
                    <span>Optimized Asset Allocation</span>
                    <span className="text-primary font-bold">Moderate Balanced</span>
                  </div>
                  <div className="flex h-2.5 rounded-full overflow-hidden gap-1">
                    <div className="bg-[#10b981] w-[60%]" />
                    <div className="bg-[#06b6d4] w-[30%]" />
                    <div className="bg-[#f59e0b] w-[10%]" />
                  </div>
                  <div className="grid grid-cols-3 text-[11px] text-center pt-1 text-on-surface-variant font-medium">
                    <span className="text-[#10b981] font-bold">Equity 60%</span>
                    <span className="text-[#06b6d4] font-bold">Debt 30%</span>
                    <span className="text-[#f59e0b] font-bold">Gold 10%</span>
                  </div>
                </div>

                {/* Monthly SIP Box */}
                <div className="pt-3 border-t border-outline-variant/30 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">REQUIRED MONTHLY SIP</p>
                    <p className="text-[20px] font-extrabold text-on-surface">₹32,500 <span className="text-[13px] font-normal text-on-surface-variant">/ month</span></p>
                  </div>
                  <button
                    onClick={handleStartPlanning}
                    className="px-4 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest border border-outline-variant/40 text-on-surface hover:text-primary font-bold text-[11px] uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Customize Yours
                  </button>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* ── CORE PILLARS SECTION: Trust, Hyper-Customization, Agentic AI ──── */}
        <section className="py-20 px-6" id="pillars">
          <div className="max-w-[1440px] mx-auto">
            <div className="text-center mb-16 max-w-3xl mx-auto">
              <h2 className="text-[28px] md:text-[38px] font-bold text-on-surface mb-4">Built on Three Uncompromising Pillars</h2>
              <p className="text-[16px] text-on-surface-variant leading-relaxed">
                Why modern Indian investors trust GoalWiser to construct their life financial blueprints.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

              {/* Pillar 1: Unbiased Fiduciary Trust */}
              <div className="glass-card rounded-3xl p-8 border border-outline-variant hover:border-primary/40 transition-all duration-300 relative overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center mb-6">
                    <span className="material-symbols-outlined text-primary text-[28px]">gavel</span>
                  </div>
                  <h3 className="text-[22px] font-bold text-on-surface mb-3">1. Fiduciary Trust & Transparency</h3>
                  <p className="text-[14px] text-on-surface-variant leading-relaxed mb-4">
                    Traditional distributors earn undisclosed commission kickbacks by selling high-cost funds. GoalWiser operates under a strict <strong className="text-on-surface">zero-commission, fiduciary-first framework</strong>.
                  </p>
                  <ul className="space-y-2 text-[13px] text-on-surface-variant">
                    <li className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[16px]">check_circle</span>
                      <span>Zero product commissions or distributor kickbacks</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[16px]">check_circle</span>
                      <span>Mathematical step-by-step reasoning for every choice</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[16px]">check_circle</span>
                      <span>256-bit bank-grade encryption & local privacy</span>
                    </li>
                  </ul>
                </div>
                <div className="pt-6 mt-6 border-t border-outline-variant/30 text-[12px] font-bold text-primary uppercase tracking-wider">
                  100% Unbiased Advisory
                </div>
              </div>

              {/* Pillar 2: Hyper-Individual Customization */}
              <div className="glass-card rounded-3xl p-8 border border-outline-variant hover:border-primary/40 transition-all duration-300 relative overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center mb-6">
                    <span className="material-symbols-outlined text-primary text-[28px]">tune</span>
                  </div>
                  <h3 className="text-[22px] font-bold text-on-surface mb-3">2. Hyper-Individual Customization</h3>
                  <p className="text-[14px] text-on-surface-variant leading-relaxed mb-4">
                    No cookie-cutter rules or generic templates. GoalWiser models your unique financial reality, accounting for tax regimes, family liabilities, and existing provident funds.
                  </p>
                  <ul className="space-y-2 text-[13px] text-on-surface-variant">
                    <li className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[16px]">check_circle</span>
                      <span>EPF, PPF, NPS & VPF exact balance integration</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[16px]">check_circle</span>
                      <span>Custom future lump-sum inflows (ESOPs, bonuses)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[16px]">check_circle</span>
                      <span>Dependents & health cover gap calculations</span>
                    </li>
                  </ul>
                </div>
                <div className="pt-6 mt-6 border-t border-outline-variant/30 text-[12px] font-bold text-primary uppercase tracking-wider">
                  Tailored to Your Life
                </div>
              </div>

              {/* Pillar 3: Multi-Agent AI Engine */}
              <div className="glass-card rounded-3xl p-8 border border-outline-variant hover:border-primary/40 transition-all duration-300 relative overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center mb-6">
                    <span className="material-symbols-outlined text-primary text-[28px]">hub</span>
                  </div>
                  <h3 className="text-[22px] font-bold text-on-surface mb-3">3. Autonomous 8-Agent Engine</h3>
                  <p className="text-[14px] text-on-surface-variant leading-relaxed mb-4">
                    Instead of a single static script, GoalWiser deploys 8 specialized AI agents that cross-evaluate risk, cash flows, inflation, and insurance gaps in a deterministic pipeline.
                  </p>
                  <ul className="space-y-2 text-[13px] text-on-surface-variant">
                    <li className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[16px]">check_circle</span>
                      <span>8 specialized AI domain agents operating in sequence</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[16px]">check_circle</span>
                      <span>Real-time safety checks before equity allocation</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[16px]">check_circle</span>
                      <span>Instant synthesis in under 60 seconds</span>
                    </li>
                  </ul>
                </div>
                <div className="pt-6 mt-6 border-t border-outline-variant/30 text-[12px] font-bold text-primary uppercase tracking-wider">
                  Agentic AI Technology
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ── 8-Agent Intelligence Pipeline Section (MUST HAVE) ──────────────── */}
        <section className="py-20 px-6 bg-surface-container-high/20 border-y border-outline-variant/30" id="agents">
          <div className="max-w-[1440px] mx-auto">
            <div className="text-center mb-16 max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-bold uppercase tracking-wider mb-3">
                Agentic Architecture
              </div>
              <h2 className="text-[28px] md:text-[38px] font-bold text-on-surface mb-4">The 8-Agent Intelligence Pipeline</h2>
              <p className="text-[16px] text-on-surface-variant leading-relaxed">
                Each AI agent specializes in a distinct financial domain, collaborating sequentially to audit your complete wealth ecosystem.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { step: '01', icon: 'psychology', title: 'Risk Tolerance Agent', desc: 'Evaluates your behavioral loss sensitivity using 8 standard psychometric loss-sensitivity tests.' },
                { step: '02', icon: 'payments', title: 'Affordability Agent', desc: 'Calculates true investable surplus while factoring in fixed costs, loan EMIs, and variable buffers.' },
                { step: '03', icon: 'account_balance', title: 'Retirement Aggregator', desc: 'Sums existing EPF, PPF, NPS & VPF holdings so existing compounding wealth is not double-counted.' },
                { step: '04', icon: 'verified_user', title: 'Insurance Safety Net', desc: 'Checks health and life sum-assured coverage before allowing high-risk capital deployment.' },
                { step: '05', icon: 'trending_up', title: 'Goal Inflation Solver', desc: 'Inflates each financial goal with 6% compounding Indian CPI inflation and calculates required returns.' },
                { step: '06', icon: 'pie_chart', title: 'Asset Allocation Engine', desc: 'Maps risk score to optimal Equity, Debt, and Gold percentage targets.' },
                { step: '07', icon: 'account_tree', title: 'Instrument Selector', desc: 'Matches asset categories to specific low-cost Nifty index funds, liquid debt, and sovereign gold.' },
                { step: '08', icon: 'description', title: 'Executive Synthesis Agent', desc: 'Synthesizes an executive-grade Markdown report explaining the exact reasoning behind every step.' },
              ].map(agent => (
                <div key={agent.step} className="glass-card rounded-2xl p-6 border border-outline-variant/40 hover:-translate-y-1 transition-transform duration-300 relative overflow-hidden">
                  <div className="flex justify-between items-center mb-4">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary text-[20px]">{agent.icon}</span>
                    </div>
                    <span className="text-[12px] font-bold text-primary/60 font-mono">AGENT {agent.step}</span>
                  </div>
                  <h3 className="text-[17px] font-bold text-on-surface mb-2">{agent.title}</h3>
                  <p className="text-[13px] text-on-surface-variant leading-relaxed">{agent.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── TRUST & COMPLIANCE SECTION ───────────────────────────────────── */}
        <section className="py-20 px-6" id="trust">
          <div className="max-w-[1200px] mx-auto">
            <div className="glass-card rounded-3xl p-8 md:p-14 border border-outline-variant relative overflow-hidden shadow-2xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-bold uppercase tracking-wider">
                    Institutional Standards
                  </div>
                  <h2 className="text-[28px] md:text-[36px] font-bold text-on-surface leading-tight">
                    Grounded in Fiduciary Standards & Indian Regulations
                  </h2>
                  <p className="text-[15px] text-on-surface-variant leading-relaxed">
                    GoalWiser is engineered around investor protection principles. We believe financial advice should be transparent, verifiable, and free from commercial bias.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="p-4 bg-surface-container-high/40 rounded-2xl border border-outline-variant/30">
                      <h4 className="text-[14px] font-bold text-on-surface mb-1">Zero Distributor Fees</h4>
                      <p className="text-[12px] text-on-surface-variant">We recommend low-cost direct plans and index funds with zero commission markups.</p>
                    </div>
                    <div className="p-4 bg-surface-container-high/40 rounded-2xl border border-outline-variant/30">
                      <h4 className="text-[14px] font-bold text-on-surface mb-1">Local Data Security</h4>
                      <p className="text-[12px] text-on-surface-variant">Your personal data is encrypted locally and never sold to third-party lenders.</p>
                    </div>
                  </div>
                </div>
                <div className="lg:col-span-5 flex justify-center">
                  <div className="w-full max-w-sm p-6 bg-surface-container-high/60 rounded-3xl border border-outline-variant/60 text-center space-y-4 shadow-xl">
                    <div className="w-16 h-16 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center mx-auto">
                      <span className="material-symbols-outlined text-primary text-[32px]">verified_user</span>
                    </div>
                    <h3 className="text-[18px] font-bold text-on-surface">The GoalWiser Pledge</h3>
                    <p className="text-[13px] text-on-surface-variant leading-relaxed">
                      "Every calculation is mathematically verifiable. Every recommendation is made strictly in the investor's best interest."
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Institutional Comparison Table */}
        <section className="py-20 px-6 bg-surface-container-high/10 border-t border-outline-variant/30" id="comparison">
          <div className="max-w-[1200px] mx-auto">
            <div className="text-center mb-16 max-w-2xl mx-auto">
              <h2 className="text-[28px] md:text-[36px] font-bold text-on-surface mb-4">Why GoalWiser Outperforms</h2>
              <p className="text-[16px] text-on-surface-variant">See how autonomous multi-agent financial planning compares to conventional options.</p>
            </div>

            <div className="glass-card rounded-3xl overflow-hidden border border-outline-variant shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[14px]">
                  <thead>
                    <tr className="bg-surface-container-high/60 text-on-surface border-b border-outline-variant">
                      <th className="p-5 font-bold">Feature</th>
                      <th className="p-5 font-bold text-primary">GoalWiser AI (8 Agents)</th>
                      <th className="p-5 font-bold text-on-surface-variant">Traditional Advisors</th>
                      <th className="p-5 font-bold text-on-surface-variant">Basic Calculators</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/20">
                    {[
                      { feature: 'Unbiased Zero-Commission Advisory', gw: '✓ 100% Fee-Free Fiduciary', trad: '❌ Commission-biased', calc: '✓ Free (No advice)' },
                      { feature: 'Hyper-Individual EPF / PPF / NPS Aggregation', gw: '✓ Integrated Automatically', trad: 'Manual Statements', calc: '❌ Ignored' },
                      { feature: 'Inflation-Adjusted Multi-Goal Target', gw: '✓ 6% Compounded CPI', trad: 'Manual / Extra Fee', calc: '❌ Single Fixed Rate' },
                      { feature: 'Insurance Adequacy Pre-Check', gw: '✓ Safety Gated', trad: 'Varies', calc: '❌ Ignored' },
                      { feature: 'Specific Fund & Instrument Allocation', gw: '✓ Low-Cost Direct SIPs', trad: 'Commission-biased', calc: '❌ Generic % only' },
                      { feature: 'Execution Speed', gw: '< 60 Seconds', trad: '3 - 7 Days', calc: 'Instant (Incomplete)' },
                    ].map((row, i) => (
                      <tr key={i} className="hover:bg-surface-container-high/20 transition-colors">
                        <td className="p-5 font-medium text-on-surface">{row.feature}</td>
                        <td className="p-5 font-bold text-primary bg-primary/5">{row.gw}</td>
                        <td className="p-5 text-on-surface-variant">{row.trad}</td>
                        <td className="p-5 text-on-surface-variant">{row.calc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-20 px-6" id="faq">
          <div className="max-w-[900px] mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-[28px] md:text-[36px] font-bold text-on-surface mb-4">Frequently Asked Questions</h2>
              <p className="text-[16px] text-on-surface-variant">Everything you need to know about GoalWiser's AI financial planning engine.</p>
            </div>

            <div className="space-y-4">
              {[
                { q: 'How does GoalWiser ensure unbiased, trustworthy advice?', a: 'GoalWiser does not sell financial products or earn distributor commissions. Our 8-agent AI engine operates strictly on fiduciary principles, recommending direct index funds, sovereign gold bonds, and government-backed fixed income.' },
                { q: 'How is my plan customized to my personal financial situation?', a: 'GoalWiser models your exact financial reality: income stability, loan EMIs, number of dependents, existing EPF/PPF/NPS balances, tax regime, and future lump-sum inflows like ESOP vesting or property sales.' },
                { q: 'Why is the 8-Agent AI Architecture essential?', a: 'Financial planning requires multi-domain expertise. By assigning specialized AI agents to risk, cash flow, retirement compounding, insurance gaps, and asset allocation, GoalWiser eliminates human bias and single-formula errors.' },
                { q: 'How does GoalWiser calculate inflation for future goals?', a: 'GoalWiser applies compounding annual inflation (defaulting to 6% p.a. based on Indian CPI benchmarks) over your target timeline, calculating the true future cost of education, home purchases, or retirement.' },
                { q: 'Is my personal financial data secure?', a: 'Yes. All data processing occurs securely in your encrypted session. GoalWiser never stores or sells your personal financial records to third parties.' },
              ].map((item, idx) => (
                <div key={idx} className="glass-card rounded-2xl border border-outline-variant/40 overflow-hidden">
                  <button
                    onClick={() => toggleFaq(idx)}
                    className="w-full p-6 text-left font-bold text-[16px] text-on-surface flex justify-between items-center gap-4 hover:text-primary transition-colors"
                  >
                    <span>{item.q}</span>
                    <span className="material-symbols-outlined text-primary text-[20px]">{openFaq === idx ? 'remove' : 'add'}</span>
                  </button>
                  {openFaq === idx && (
                    <div className="px-6 pb-6 text-[14px] text-on-surface-variant leading-relaxed border-t border-outline-variant/20 pt-4">
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA Banner */}
        <section className="py-20 px-6">
          <div className="max-w-[1100px] mx-auto glass-card rounded-3xl p-10 md:p-16 text-center relative overflow-hidden border border-outline-variant shadow-2xl">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-[#93f2f2] to-transparent" />
            <h2 className="text-[32px] md:text-[44px] font-bold text-on-surface mb-4">Build Your Personalized Wealth Strategy</h2>
            <p className="text-[16px] text-on-surface-variant max-w-2xl mx-auto mb-8">
              Generate your unbiased, 8-agent AI financial planning blueprint tailored 100% to your life goals in under 60 seconds.
            </p>
            <button
              onClick={handleStartPlanning}
              className="btn-primary px-10 py-4 rounded-xl font-bold text-[14px] uppercase tracking-wider shadow-xl hover:shadow-2xl transition-all"
            >
              Start Questionnaire
            </button>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="w-full py-12 bg-surface-container-high/40 border-t border-outline-variant/30 text-on-surface-variant">
        <div className="flex flex-col md:flex-row justify-between items-start px-6 gap-8 max-w-[1440px] mx-auto w-full">
          <div className="max-w-sm space-y-2">
            <div className="flex items-center gap-2 text-[18px] font-extrabold text-on-surface">
              <span className="material-symbols-outlined text-[22px] text-primary">account_balance</span> GoalWiser
            </div>
            <p className="text-[12px] text-on-surface-variant leading-relaxed font-normal">
              Autonomous AI wealth planning for the institutional fiduciary. Immutable, precise, and professional.
            </p>
          </div>

          <div className="flex gap-16 text-[12px]">
            <div className="space-y-2">
              <p className="font-bold text-on-surface uppercase tracking-wider">Platform</p>
              <ul className="space-y-1.5 text-on-surface-variant">
                <li><a href="#agents" className="hover:text-primary transition-colors">AI Agents</a></li>
                <li><a href="#pillars" className="hover:text-primary transition-colors">Strategy</a></li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-on-surface uppercase tracking-wider">Firm</p>
              <ul className="space-y-1.5 text-on-surface-variant">
                <li><a href="#pillars" className="hover:text-primary transition-colors">About Us</a></li>
                <li><a href="#trust" className="hover:text-primary transition-colors">Compliance</a></li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
