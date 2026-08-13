import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import MarketTicker from '../components/MarketTicker';

const LandingPage = () => {
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (idx) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  return (
    <div className="bg-background text-on-surface font-body-md min-h-screen flex flex-col antialiased">
      {/* TopNavBar */}
      <header className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-xl border-b border-outline-variant/30 shadow-md transition-all duration-300">
        <div className="flex justify-between items-center px-6 h-20 max-w-[1440px] mx-auto">
          {/* Brand */}
          <a className="text-[22px] font-bold text-primary hover:opacity-80 transition-opacity flex items-center gap-2 flex-shrink-0" href="/">
            <span className="material-symbols-outlined text-[28px]">psychology</span> GoalWiser
          </a>

          {/* Navigation Links */}
          <nav className="hidden md:flex gap-8">
            <a className="text-[14px] font-semibold text-primary border-b-2 border-primary pb-1" href="#platform">Platform</a>
            <a className="text-[14px] text-on-surface-variant hover:text-primary transition-colors" href="#agents">8-Agent Engine</a>
            <a className="text-[14px] text-on-surface-variant hover:text-primary transition-colors" href="#comparison">Why GoalWiser</a>
            <a className="text-[14px] text-on-surface-variant hover:text-primary transition-colors" href="#faq">FAQ</a>
          </nav>
          {/* Trailing Action */}
          <div className="hidden md:flex items-center gap-4 flex-shrink-0">
            <ThemeToggle />
            <button 
              onClick={() => navigate('/questionnaire')}
              className="btn-primary px-6 py-2.5 rounded-xl font-bold text-[13px] uppercase tracking-wider shadow-md hover:shadow-lg transition-all"
            >
              Start Planning
            </button>
          </div>
          {/* Mobile Menu Toggle */}
          <div className="md:hidden flex items-center gap-3">
            <ThemeToggle />
            <button onClick={() => navigate('/questionnaire')} className="btn-primary px-4 py-2 rounded-lg text-[12px] font-bold uppercase">
              Start
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow pt-20">

        {/* Full-Width Market Ticker Carousel Bar (Across whole page below Header) */}
        <div className="w-full z-40 relative">
          <MarketTicker />
        </div>

        {/* Hero Section */}
        <section className="relative py-16 md:py-24 px-6 overflow-hidden" id="platform">
          <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
            
            {/* Left Column: Headline & CTA */}
            <div className="lg:col-span-7 flex flex-col gap-6 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-[12px] font-bold uppercase tracking-wider w-fit">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                Institutional AI Financial Advisory
              </div>
              <h1 className="text-[36px] sm:text-[48px] lg:text-[60px] font-bold text-on-surface leading-[1.15]">
                Intelligent Strategy for <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary-container">Lifetime Wealth Goals</span>
              </h1>
              <p className="text-[16px] md:text-[18px] text-on-surface-variant leading-relaxed">
                GoalWiser combines 8 specialized AI planning agents to analyze your cash flow, existing EPF/PPF/NPS holdings, inflation rates, and risk tolerance to craft a precise, actionable investment roadmap.
              </p>
              <div className="pt-4 flex flex-col sm:flex-row gap-4">
                <button 
                  onClick={() => navigate('/questionnaire')}
                  className="btn-primary px-8 py-3.5 rounded-xl font-bold text-[14px] uppercase tracking-wider text-center shadow-lg hover:shadow-xl transition-all"
                >
                  Build Your Plan Now
                </button>
                <a href="#agents" className="glass-card px-8 py-3.5 rounded-xl font-semibold text-[14px] uppercase tracking-wider text-on-surface text-center hover:bg-surface-container-high transition-colors border border-outline-variant flex items-center justify-center gap-2">
                  How It Works <span className="material-symbols-outlined text-[18px]">arrow_downward</span>
                </a>
              </div>

              {/* Key Metrics */}
              <div className="grid grid-cols-3 gap-4 pt-8 border-t border-outline-variant/30 mt-4">
                <div>
                  <p className="text-[22px] md:text-[28px] font-bold text-primary">8 AI Agents</p>
                  <p className="text-[12px] text-on-surface-variant uppercase tracking-wider">Sequential Pipeline</p>
                </div>
                <div>
                  <p className="text-[22px] md:text-[28px] font-bold text-primary">100% Inflation</p>
                  <p className="text-[12px] text-on-surface-variant uppercase tracking-wider">Adjusted Planning</p>
                </div>
                <div>
                  <p className="text-[22px] md:text-[28px] font-bold text-primary">&lt; 60 Sec</p>
                  <p className="text-[12px] text-on-surface-variant uppercase tracking-wider">Instant Strategy</p>
                </div>
              </div>
            </div>

            {/* Right Column: Financial Plan Interactive Showcase */}
            <div className="lg:col-span-5 relative">
              <div className="glass-card rounded-3xl p-6 md:p-8 border border-outline-variant shadow-2xl relative">
                <div className="flex justify-between items-center pb-4 border-b border-outline-variant/30 mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary text-[20px]">analytics</span>
                    </div>
                    <div>
                      <h3 className="text-[15px] font-bold text-on-surface">GoalWiser AI Blueprint</h3>
                      <p className="text-[11px] text-on-surface-variant">Real-Time Plan Preview</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-bold uppercase">Feasible</span>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-surface-container-high/40 rounded-2xl border border-outline-variant/30">
                    <p className="text-[11px] text-on-surface-variant uppercase tracking-wider mb-1">Target Wealth Goal</p>
                    <p className="text-[24px] font-bold text-on-surface">₹1,25,00,000</p>
                    <p className="text-[12px] text-primary mt-1">Inflated Future Value (15 Year Horizon)</p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-[12px] font-semibold">
                      <span className="text-on-surface-variant">Recommended Asset Allocation</span>
                      <span className="text-primary font-bold">100% Balanced</span>
                    </div>
                    <div className="flex h-3 rounded-full overflow-hidden gap-1">
                      <div className="bg-[#76d6d5] w-[60%]" title="Equity 60%" />
                      <div className="bg-[#bac8dc] w-[25%]" title="Debt 25%" />
                      <div className="bg-[#f4c430] w-[10%]" title="Gold 10%" />
                      <div className="bg-[#a78bfa] w-[5%]" title="REIT 5%" />
                    </div>
                    <div className="grid grid-cols-4 text-[11px] text-center pt-1 text-on-surface-variant">
                      <span>Equity 60%</span>
                      <span>Debt 25%</span>
                      <span>Gold 10%</span>
                      <span>REIT 5%</span>
                    </div>
                  </div>

                  <div className="p-4 bg-surface-container-high/40 rounded-2xl border border-outline-variant/30 flex justify-between items-center">
                    <div>
                      <p className="text-[11px] text-on-surface-variant uppercase tracking-wider">Required Monthly SIP</p>
                      <p className="text-[18px] font-bold text-primary">₹32,500 / month</p>
                    </div>
                    <button onClick={() => navigate('/questionnaire')} className="px-4 py-2 btn-primary rounded-xl text-[12px] font-bold">
                      Customize
                    </button>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* 8-Agent Intelligence Engine Section */}
        <section className="py-20 px-6 bg-surface-container-high/20 border-y border-outline-variant/30" id="agents">
          <div className="max-w-[1440px] mx-auto">
            <div className="text-center mb-16 max-w-3xl mx-auto">
              <h2 className="text-[28px] md:text-[36px] font-bold text-on-surface mb-4">The 8-Agent Intelligence Pipeline</h2>
              <p className="text-[16px] text-on-surface-variant">Unlike basic calculators that use single static formulas, GoalWiser deploys 8 sequential AI agents that cross-evaluate your complete financial ecosystem.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { step: '01', icon: 'psychology', title: 'Risk Tolerance Agent', desc: 'Evaluates your behavioral loss sensitivity using standard 8-stage scenarios.' },
                { step: '02', icon: 'payments', title: 'Cashflow Agent', desc: 'Calculates true investable surplus while factoring in fixed costs, loan EMIs, and variable buffers.' },
                { step: '03', icon: 'account_balance', title: 'Retirement Aggregator', desc: 'Sums existing EPF, PPF, and NPS holdings to ensure existing wealth is not double-counted.' },
                { step: '04', icon: 'verified_user', title: 'Insurance Safety Net', desc: 'Checks health and life sum-assured coverage before allowing high-risk capital deployment.' },
                { step: '05', icon: 'trending_up', title: 'Goal Inflation Solver', desc: 'Inflates each financial goal with target timeline compounding and computes required return.' },
                { step: '06', icon: 'pie_chart', title: 'Asset Allocation Engine', desc: 'Maps risk score to optimal Equity, Debt, Gold, and REIT percentage targets.' },
                { step: '07', icon: 'account_tree', title: 'Instrument Selector', desc: 'Matches asset categories to specific index funds, liquid debt, sovereign gold, and REITs.' },
                { step: '08', icon: 'description', title: 'Executive Report Writer', desc: 'Synthesizes a crisp, clear executive Markdown report with actionable step-by-step guidance.' },
              ].map(agent => (
                <div key={agent.step} className="glass-card rounded-2xl p-6 border border-outline-variant/40 hover:-translate-y-1 transition-transform duration-300 relative overflow-hidden">
                  <div className="flex justify-between items-center mb-4">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary text-[20px]">{agent.icon}</span>
                    </div>
                    <span className="text-[12px] font-bold text-primary/60 font-mono">STEP {agent.step}</span>
                  </div>
                  <h3 className="text-[17px] font-bold text-on-surface mb-2">{agent.title}</h3>
                  <p className="text-[13px] text-on-surface-variant leading-relaxed">{agent.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Institutional Comparison Table */}
        <section className="py-20 px-6" id="comparison">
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
                      <th className="p-5 font-bold text-primary">GoalWiser AI</th>
                      <th className="p-5 font-bold text-on-surface-variant">Traditional Advisors</th>
                      <th className="p-5 font-bold text-on-surface-variant">Basic Calculators</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/20">
                    {[
                      { feature: 'Inflation-Adjusted Multi-Goal Target', gw: '✓ Included Automatically', trad: 'Manual / Extra Fee', calc: '❌ Single Fixed Rate' },
                      { feature: 'EPF / PPF / NPS Holdings Aggregation', gw: '✓ Integrated', trad: 'Manual Statements', calc: '❌ Ignored' },
                      { feature: 'Insurance Adequacy Pre-Check', gw: '✓ Safety Gated', trad: 'Varies', calc: '❌ Ignored' },
                      { feature: 'Specific Fund & Instrument Allocation', gw: '✓ Tailored SIPs', trad: 'Commission-biased', calc: '❌ Generic % only' },
                      { feature: 'Execution Speed', gw: '< 60 Seconds', trad: '3 - 7 Days', calc: 'Instant (Incomplete)' },
                      { feature: 'Advisory Fee / Commission', gw: 'Free & Transparent', trad: '1% - 2% AUM Fee', calc: 'Free' },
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
        <section className="py-20 px-6 bg-surface-container-high/10 border-t border-outline-variant/30" id="faq">
          <div className="max-w-[900px] mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-[28px] md:text-[36px] font-bold text-on-surface mb-4">Frequently Asked Questions</h2>
              <p className="text-[16px] text-on-surface-variant">Everything you need to know about GoalWiser's AI financial planning.</p>
            </div>

            <div className="space-y-4">
              {[
                { q: 'How does GoalWiser calculate inflation for future goals?', a: 'GoalWiser applies a compound annual inflation rate (defaulting to 6% per annum) to your target amounts based on your specified timeline years, ensuring you save for the true future purchasing cost.' },
                { q: 'Why does GoalWiser ask about my EPF, PPF, and NPS balances?', a: 'Your existing provident fund and retirement accounts grow over time. By incorporating them, our AI pipeline calculates your net deficit so you only invest what is required to bridge the gap.' },
                { q: 'Is my financial data secure?', a: 'Yes. All calculations are executed locally in your session or via encrypted API streams. We do not store or sell your personal financial records.' },
                { q: 'What happens if my goal turns out to be infeasible?', a: 'If your current monthly surplus is insufficient to meet all targets, GoalWiser provides explicit alternative choices (e.g. extending timeline by 2 years or increasing monthly contribution) to make your plan realistic.' },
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
            <h2 className="text-[32px] md:text-[44px] font-bold text-on-surface mb-4">Take Control of Your Wealth Strategy</h2>
            <p className="text-[16px] text-on-surface-variant max-w-2xl mx-auto mb-8">
              Generate your personalized, multi-goal wealth advisory report in under 60 seconds with our 8-agent AI engine.
            </p>
            <button 
              onClick={() => navigate('/questionnaire')}
              className="btn-primary px-10 py-4 rounded-xl font-bold text-[14px] uppercase tracking-wider shadow-xl hover:shadow-2xl transition-all"
            >
              Start Free Questionnaire
            </button>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="w-full py-12 bg-surface/80 border-t border-outline-variant/30">
        <div className="flex flex-col md:flex-row justify-between items-center px-6 gap-6 max-w-[1440px] mx-auto w-full">
          <div className="flex items-center gap-2 text-[20px] font-bold text-primary">
            <span className="material-symbols-outlined text-[24px]">psychology</span> GoalWiser
          </div>
          <div className="text-[13px] text-on-surface-variant text-center">
            © 2026 GoalWiser AI. Institutional-grade autonomous wealth advisory.
          </div>
          <nav className="flex gap-6 text-[13px] text-on-surface-variant">
            <a className="hover:text-primary transition-colors" href="#">Privacy Policy</a>
            <a className="hover:text-primary transition-colors" href="#">Terms of Use</a>
            <a className="hover:text-primary transition-colors" href="#">Disclaimer</a>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;

