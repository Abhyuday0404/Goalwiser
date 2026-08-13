import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';

const fmt = (n) => n ? `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : '₹0';
const fmtPct = (n) => n ? `${(n * 100).toFixed(1)}%` : '0%';

const ProfileBadge = ({ profile }) => {
  const colors = {
    Conservative: 'text-[#76d6d5] bg-[#76d6d5]/10 border-[#76d6d5]/30',
    Moderate: 'text-[#bac8dc] bg-[#bac8dc]/10 border-[#bac8dc]/30',
    Aggressive: 'text-[#ffb4ab] bg-[#ffb4ab]/10 border-[#ffb4ab]/30',
  };
  return (
    <span className={`px-3 py-1 rounded-full border text-[12px] font-bold uppercase tracking-wider ${colors[profile] || colors.Moderate}`}>
      {profile}
    </span>
  );
};

const AllocationBar = ({ equity, debt, gold, reit }) => {
  const segs = [
    { label: 'Equity', pct: equity, color: '#76d6d5' },
    { label: 'Debt', pct: debt, color: '#bac8dc' },
    { label: 'Gold', pct: gold, color: '#f4c430' },
    { label: 'REITs', pct: reit, color: '#a78bfa' },
  ].filter(s => s.pct > 0);
  return (
    <div>
      <div className="flex h-4 rounded-full overflow-hidden gap-0.5 mb-3 shadow-inner">
        {segs.map(s => (
          <div key={s.label} title={`${s.label}: ${s.pct}%`} style={{ width: `${s.pct}%`, background: s.color }} className="transition-all duration-700" />
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        {segs.map(s => (
          <div key={s.label} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ background: s.color }} />
            <span className="text-[12px] text-on-surface-variant">{s.label} <strong className="text-on-surface font-semibold">{s.pct}%</strong></span>
          </div>
        ))}
      </div>
    </div>
  );
};

const InstrumentCard = ({ instruments, label, color, monthly }) => {
  if (!instruments || instruments.length === 0) return null;
  return (
    <div className="space-y-2">
      <h4 className="text-[12px] uppercase tracking-wider font-bold" style={{ color }}>{label}</h4>
      {instruments.map((inst, i) => (
        <div key={i} className="flex justify-between items-center p-3 bg-surface-container-high/30 rounded-xl border border-outline-variant/30 backdrop-blur-sm">
          <div>
            <p className="text-[13px] text-on-surface font-medium">{inst.name}</p>
            <p className="text-[11px] text-on-surface-variant">{inst.type}</p>
          </div>
          <span className="text-[13px] font-bold" style={{ color }}>{fmt(inst.monthly_amount)}/mo</span>
        </div>
      ))}
    </div>
  );
};

export default function ReportDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const report = location.state?.report;

  // If no report data (direct navigation), show placeholder
  if (!report) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-on-surface p-4">
        <div className="text-center p-8 max-w-md bg-surface/80 rounded-3xl border border-outline-variant/30 backdrop-blur-xl shadow-2xl">
          <span className="material-symbols-outlined text-[64px] text-primary mb-4 block">analytics</span>
          <h2 className="text-[24px] font-bold mb-2">No Report Generated Yet</h2>
          <p className="text-on-surface-variant mb-6 text-[14px]">Complete the questionnaire to get your personalized financial plan.</p>
          <button onClick={() => navigate('/questionnaire')}
            className="px-8 py-3 bg-gradient-to-r from-[#76d6d5] to-[#008080] text-[#002020] rounded-xl font-bold text-[13px] uppercase tracking-wider hover:opacity-90 transition-all shadow-lg">
            Start Questionnaire
          </button>
        </div>
      </div>
    );
  }

  const gcm = report.goal_contribution_monthly || 0;

  return (
    <div className="bg-background text-on-surface min-h-screen font-body-md overflow-x-hidden flex antialiased">
      {/* Sidebar */}
      <nav className="hidden lg:flex flex-col fixed left-0 top-0 h-full w-64 bg-surface/80 backdrop-blur-2xl border-r border-outline-variant/20 shadow-2xl z-50">
        <div className="px-6 py-5 border-b border-outline-variant/20">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
            <span className="material-symbols-outlined text-primary text-[28px]">psychology</span>
            <div>
              <h1 className="text-[18px] font-bold text-primary leading-none">GoalWiser</h1>
              <span className="text-[11px] text-on-surface-variant">Institutional AI Grade</span>
            </div>
          </div>
        </div>
        <div className="flex-1 py-4 px-3 space-y-1">
          {[
            { icon: 'insights', label: 'Wealth Strategy', active: true },
            { icon: 'pie_chart', label: 'Portfolio' },
            { icon: 'security', label: 'Risk Engine' },
            { icon: 'psychology', label: 'AI Advisor' },
          ].map(item => (
            <a key={item.label} href="#"
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${item.active ? 'bg-primary/10 text-primary font-bold border-r-4 border-primary' : 'text-on-surface-variant hover:bg-surface-variant/50 hover:text-primary'}`}>
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: item.active ? "'FILL' 1" : "'FILL' 0" }}>{item.icon}</span>
              <span className="text-[14px]">{item.label}</span>
            </a>
          ))}
        </div>
        <div className="px-4 py-4 border-t border-outline-variant/20">
          <button onClick={() => navigate('/questionnaire')}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-primary to-[#006a6a] text-[#002020] text-[12px] font-bold uppercase tracking-wider hover:shadow-lg hover:shadow-primary/20 transition-all">
            New Analysis
          </button>
        </div>
      </nav>

      {/* Main */}
      <main className="flex-1 lg:ml-64 p-4 md:p-6 max-w-[1440px] mx-auto w-full">

        {/* Banner */}
        <header className="bg-surface/80 backdrop-blur-xl border border-outline-variant/30 rounded-2xl p-6 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden shadow-xl">
          <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-primary via-[#93f2f2] to-transparent" />
          <div>
            <h2 className="text-[22px] md:text-[28px] font-bold text-on-surface mb-1">Financial Strategy Report</h2>
            <p className="text-[14px] text-on-surface-variant">AI analysis complete — your personalised wealth roadmap is ready.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <ThemeToggle />
            <ProfileBadge profile={report.risk_profile} />
            <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full border shadow-sm ${report.feasible ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-error/10 border-error/30 text-error'}`}>
              <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${report.feasible ? 'bg-primary' : 'bg-error'}`} />
              <span className="text-[12px] font-bold uppercase tracking-widest">
                {report.feasible ? 'Feasible' : 'Needs Adjustment'}
              </span>
            </div>
          </div>
        </header>

        {/* Key Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { icon: 'account_balance', label: 'Total Target', value: fmt(report.inflated_target), sub: 'all goals inflated' },
            { icon: 'savings', label: 'Monthly Investable', value: fmt(gcm), sub: 'goal contribution' },
            { icon: 'trending_up', label: 'Required Return', value: fmtPct(report.required_nominal_return), sub: 'nominal annual' },
            { icon: 'health_and_safety', label: 'Emergency Fund', value: report.emergency_fund_status?.toUpperCase() || 'UNKNOWN', sub: report.retirement_cushion_strength + ' retirement cushion' },
          ].map(m => (
            <div key={m.label} className="glass-card rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="material-symbols-outlined text-primary text-[18px]">{m.icon}</span>
                <span className="text-[11px] text-on-surface-variant uppercase tracking-wider">{m.label}</span>
              </div>
              <p className="text-[20px] font-bold text-on-surface">{m.value}</p>
              <p className="text-[11px] text-on-surface-variant mt-0.5">{m.sub}</p>
            </div>
          ))}
        </div>

        {/* Two column */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">

          {/* Left: Allocation + Instruments */}
          <section className="xl:col-span-5 space-y-6">

            {/* Allocation visual */}
            <div className="glass-card rounded-xl p-6">
              <h3 className="text-[18px] font-bold text-on-surface mb-4">Asset Allocation</h3>
              <AllocationBar
                equity={report.equity_pct} debt={report.debt_pct}
                gold={report.gold_pct} reit={report.reit_pct}
              />
              <div className="mt-6 border-t border-outline-variant/20 pt-4">
                <table className="w-full text-[13px]">
                  <thead><tr className="text-on-surface-variant text-[11px] uppercase tracking-wider">
                    <th className="text-left pb-2">Class</th><th className="text-right pb-2">%</th><th className="text-right pb-2">Monthly</th>
                  </tr></thead>
                  <tbody className="divide-y divide-outline-variant/10">
                    {[
                      { label: 'Equity', pct: report.equity_pct, color: '#76d6d5' },
                      { label: 'Debt', pct: report.debt_pct, color: '#bac8dc' },
                      { label: 'Gold', pct: report.gold_pct, color: '#f4c430' },
                      { label: 'REITs', pct: report.reit_pct, color: '#a78bfa' },
                    ].map(r => (
                      <tr key={r.label}>
                        <td className="py-2 flex items-center gap-2"><div className="w-2 h-2 rounded-sm" style={{ background: r.color }} />{r.label}</td>
                        <td className="text-right py-2" style={{ color: r.color }}>{r.pct}%</td>
                        <td className="text-right py-2 text-on-surface">{fmt(gcm * r.pct / 100)}</td>
                      </tr>
                    ))}
                    <tr className="font-bold">
                      <td className="pt-3 text-on-surface">Total</td>
                      <td className="text-right pt-3 text-primary">100%</td>
                      <td className="text-right pt-3 text-primary">{fmt(gcm)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Insurance */}
            {(report.coverage_gap_notes) && (
              <div className="glass-card rounded-xl p-5 border-l-4 border-[#ffb4ab]">
                <div className="flex items-center gap-2 mb-2">
                  <span className="material-symbols-outlined text-[#ffb4ab] text-[20px]">warning</span>
                  <h4 className="text-[14px] font-bold text-[#ffb4ab]">Insurance Gap Alert</h4>
                </div>
                <p className="text-[13px] text-on-surface-variant leading-relaxed">{report.coverage_gap_notes}</p>
                <p className="text-[12px] text-[#ffb4ab]/80 mt-2">Addressing insurance gaps before long-term investing is strongly recommended.</p>
              </div>
            )}
            {!report.coverage_gap_notes && (
              <div className="glass-card rounded-xl p-5 border-l-4 border-primary">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">verified</span>
                  <h4 className="text-[14px] font-bold text-primary">Insurance Coverage Adequate</h4>
                </div>
              </div>
            )}

            {/* Instruments */}
            <div className="glass-card rounded-xl p-6">
              <h3 className="text-[18px] font-bold text-on-surface mb-5">Suggested Instruments</h3>
              <div className="space-y-5">
                <InstrumentCard instruments={report.equity_instruments} label="Equity" color="#76d6d5" monthly={gcm} />
                <InstrumentCard instruments={report.debt_instruments} label="Debt" color="#bac8dc" monthly={gcm} />
                <InstrumentCard instruments={report.gold_instruments} label="Gold" color="#f4c430" monthly={gcm} />
                <InstrumentCard instruments={report.reit_instruments} label="REITs" color="#a78bfa" monthly={gcm} />
              </div>
            </div>
          </section>

          {/* Right: AI Report */}
          <section className="xl:col-span-7">
            <div className="glass-card rounded-xl p-6 md:p-8 h-full">
              <div className="flex items-center gap-3 border-b border-outline-variant/30 pb-5 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary-container/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-[22px]">psychology</span>
                </div>
                <div>
                  <h3 className="text-[18px] font-bold text-on-surface">AI Agent Analysis</h3>
                  <span className="text-[12px] text-primary">Generated by Lakshya — GoalWiser AI</span>
                </div>
              </div>

              {/* Infeasible alternatives */}
              {!report.feasible && report.alternatives && report.alternatives.length > 0 && (
                <div className="mb-6 p-4 bg-[#93000a]/10 border border-[#ffb4ab]/20 rounded-xl">
                  <h4 className="text-[13px] font-bold text-[#ffb4ab] mb-3 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">warning</span> Goal Feasibility — Alternatives
                  </h4>
                  <div className="space-y-2">
                    {report.alternatives.filter(a => a.description !== 'N/A').map((alt, i) => (
                      <div key={i} className="flex items-start gap-2 text-[13px] text-on-surface-variant">
                        <span className="text-primary font-bold text-[14px]">{String.fromCharCode(65 + i)}.</span>
                        <p>{alt.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Full markdown report */}
              <div className="prose prose-invert max-w-none text-[14px] leading-relaxed text-on-surface-variant space-y-4 overflow-y-auto max-h-[600px] pr-2 custom-scrollbar">
                {report.final_report.split('\n').map((line, i) => {
                  if (line.startsWith('# ')) return <h1 key={i} className="text-[20px] font-bold text-on-surface mb-2">{line.slice(2)}</h1>;
                  if (line.startsWith('## ')) return <h2 key={i} className="text-[16px] font-bold text-primary mt-5 mb-2">{line.slice(3)}</h2>;
                  if (line.startsWith('### ')) return <h3 key={i} className="text-[14px] font-semibold text-on-surface mt-3 mb-1">{line.slice(4)}</h3>;
                  if (line.startsWith('> ')) return <blockquote key={i} className="border-l-2 border-outline-variant pl-3 text-[12px] text-on-surface-variant/80 italic">{line.slice(2)}</blockquote>;
                  if (line.startsWith('---')) return <hr key={i} className="border-outline-variant/30" />;
                  if (line.startsWith('| ')) {
                    // Render table row inline (simple)
                    const cells = line.split('|').filter(c => c.trim() && !c.trim().match(/^[-:]+$/));
                    if (cells.length === 0) return null;
                    return (
                      <div key={i} className="grid text-[12px] gap-1" style={{ gridTemplateColumns: `repeat(${cells.length}, 1fr)` }}>
                        {cells.map((c, j) => <span key={j} className="text-on-surface border-b border-outline-variant/20 pb-1">{c.trim()}</span>)}
                      </div>
                    );
                  }
                  if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-[13px]">{line.slice(2)}</li>;
                  if (line.trim() === '') return <div key={i} className="h-2" />;
                  return <p key={i} className="text-[13px] leading-relaxed">{line}</p>;
                })}
              </div>

              <div className="mt-6 flex justify-end gap-3 border-t border-outline-variant/20 pt-5">
                <button onClick={() => navigate('/questionnaire')}
                  className="px-5 py-2 rounded-xl border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors text-[12px]">
                  Edit Inputs
                </button>
                <button onClick={() => window.print()} className="px-5 py-2 rounded-xl bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 transition-colors text-[12px] font-semibold flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]">print</span> Export PDF
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
