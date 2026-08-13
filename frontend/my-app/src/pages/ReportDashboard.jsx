import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts';
import ThemeToggle from '../components/ThemeToggle';

const fmt = (n) => n ? `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : '₹0';
const fmtLakhs = (n) => {
  if (!n || isNaN(n)) return '₹0';
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  return `₹${Number(n).toLocaleString('en-IN')}`;
};
const fmtPct = (n) => n ? `${(n * 100).toFixed(1)}%` : '0%';

// Helper to clean raw Markdown asterisks like **text**
const renderCleanText = (text) => {
  if (!text) return null;
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx} className="font-bold text-on-surface">{part.slice(2, -2)}</strong>;
    }
    return part;
  });
};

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

const InstrumentCard = ({ instruments, label, color }) => {
  if (!instruments || instruments.length === 0) return null;
  return (
    <div className="space-y-2">
      <h4 className="text-[12px] uppercase tracking-wider font-bold" style={{ color }}>{label}</h4>
      {instruments.map((inst, i) => (
        <div key={i} className="flex justify-between items-center p-3.5 bg-surface-container-high/40 rounded-xl border border-outline-variant/40 backdrop-blur-sm hover:border-primary/40 transition-all">
          <div>
            <p className="text-[13px] text-on-surface font-bold">{inst.name}</p>
            <p className="text-[11px] text-on-surface-variant font-medium">{inst.type}</p>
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

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'growth' | 'allocation' | 'agents' | 'full_report'

  if (!report) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-on-surface p-4">
        <div className="text-center p-8 max-w-md bg-surface/80 rounded-3xl border border-outline-variant/30 backdrop-blur-xl shadow-2xl">
          <span className="material-symbols-outlined text-[64px] text-primary mb-4 block">analytics</span>
          <h2 className="text-[24px] font-bold mb-2">No Report Generated Yet</h2>
          <p className="text-on-surface-variant mb-6 text-[14px]">Complete the questionnaire to get your personalized financial plan.</p>
          <button onClick={() => navigate('/questionnaire')}
            className="px-8 py-3 btn-primary rounded-xl font-bold text-[13px] uppercase tracking-wider hover:opacity-90 transition-all shadow-lg">
            Start Questionnaire
          </button>
        </div>
      </div>
    );
  }

  const gcm = report.goal_contribution_monthly || 0;
  const targetCorpus = report.inflated_target || 10000000;
  const expectedPortfolioReturn = (
    ((report.equity_pct || 60) * 0.12) +
    ((report.debt_pct || 30) * 0.07) +
    ((report.gold_pct || 6) * 0.08) +
    ((report.reit_pct || 4) * 0.09)
  ) / 100;
  const returnRate = (report.required_nominal_return && report.required_nominal_return > 0) 
    ? report.required_nominal_return 
    : (report.expected_portfolio_return || expectedPortfolioReturn || 0.10);

  // Generate 15-Year Compounding Projection Trajectory for Recharts AreaChart
  const trajectoryYears = 15;
  const growthData = [];
  let currentCompounded = 0;
  const monthlyRate = Math.pow(1 + returnRate, 1 / 12) - 1;

  for (let yr = 0; yr <= trajectoryYears; yr++) {
    if (yr === 0) {
      currentCompounded = gcm * 6; // starting liquid cushion
    } else {
      for (let m = 0; m < 12; m++) {
        currentCompounded = (currentCompounded + gcm) * (1 + monthlyRate);
      }
    }
    const targetCompounded = targetCorpus * Math.pow(1 + 0.06, yr - trajectoryYears);
    growthData.push({
      year: `Yr ${yr}`,
      fullYear: 2026 + yr,
      Portfolio: Math.round(currentCompounded),
      Target: Math.round(Math.min(targetCorpus, targetCompounded)),
    });
  }

  // Pie Chart Data for Asset Allocation
  const pieData = [
    { name: 'Equity', value: report.equity_pct, color: '#76d6d5', monthly: (gcm * report.equity_pct) / 100 },
    { name: 'Debt', value: report.debt_pct, color: '#bac8dc', monthly: (gcm * report.debt_pct) / 100 },
    { name: 'Gold', value: report.gold_pct, color: '#f4c430', monthly: (gcm * report.gold_pct) / 100 },
    { name: 'REITs', value: report.reit_pct, color: '#a78bfa', monthly: (gcm * report.reit_pct) / 100 },
  ].filter(item => item.value > 0);

  return (
    <div className="bg-background text-on-surface min-h-screen font-body-md overflow-x-hidden flex antialiased">
      
      {/* Sidebar Navigation */}
      <nav className="hidden lg:flex flex-col fixed left-0 top-0 h-full w-64 bg-surface/80 backdrop-blur-2xl border-r border-outline-variant/20 shadow-2xl z-50">
        <div className="px-6 py-5 border-b border-outline-variant/20">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
            <span className="material-symbols-outlined text-primary text-[28px]">psychology</span>
            <div>
              <h1 className="text-[18px] font-bold text-primary leading-none">GoalWiser</h1>
              <span className="text-[11px] text-on-surface-variant font-medium">Institutional AI Wealth</span>
            </div>
          </div>
        </div>

        <div className="flex-1 py-6 px-3 space-y-1.5">
          {[
            { id: 'overview', icon: 'dashboard', label: 'Executive Summary' },
            { id: 'growth', icon: 'trending_up', label: 'Growth Trajectory' },
            { id: 'allocation', icon: 'pie_chart', label: 'Asset Allocation' },
            { id: 'agents', icon: 'hub', label: '8-Agent Insights' },
            { id: 'full_report', icon: 'description', label: 'Full AI Advisory Report' },
          ].map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-left ${
                  isActive 
                    ? 'bg-primary/15 text-primary font-bold border-r-4 border-primary shadow-sm' 
                    : 'text-on-surface-variant hover:bg-surface-variant/50 hover:text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>{item.icon}</span>
                <span className="text-[13px]">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="px-4 py-4 border-t border-outline-variant/20 space-y-2">
          <button onClick={() => navigate('/questionnaire')}
            className="w-full py-2.5 rounded-xl btn-primary text-[12px] font-bold uppercase tracking-wider hover:shadow-lg transition-all shadow-md">
            New Plan
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 p-4 md:p-8 max-w-[1440px] mx-auto w-full">

        {/* Top Header Banner */}
        <header className="bg-surface/80 backdrop-blur-xl border border-outline-variant/30 rounded-3xl p-6 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden shadow-xl">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-[#76d6d5] to-transparent" />
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="material-symbols-outlined text-primary text-[20px]">verified</span>
              <span className="text-[12px] font-bold text-primary uppercase tracking-wider">Lakshya AI Advisory Blueprint</span>
            </div>
            <h2 className="text-[22px] md:text-[28px] font-bold text-on-surface">Institutional Financial Strategy Report</h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ThemeToggle />
            <ProfileBadge profile={report.risk_profile} />
            <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full border shadow-sm ${report.feasible ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-error/10 border-error/30 text-error'}`}>
              <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${report.feasible ? 'bg-primary' : 'bg-error'}`} />
              <span className="text-[12px] font-bold uppercase tracking-wider">
                {report.feasible ? '100% Feasible' : 'Needs Adjustment'}
              </span>
            </div>
          </div>
        </header>

        {/* Key Metrics Executive Stat Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { icon: 'account_balance', label: 'Target Wealth Corpus', value: fmtLakhs(report.inflated_target), sub: 'Inflated 6% CPI per annum' },
            { icon: 'savings', label: 'Monthly SIP Needed', value: fmt(gcm), sub: 'Net investable contribution' },
            { 
              icon: 'trending_up', 
              label: (report.required_nominal_return && report.required_nominal_return > 0) ? 'Target CAGR Return' : 'Expected Portfolio CAGR', 
              value: fmtPct(returnRate), 
              sub: (report.required_nominal_return && report.required_nominal_return > 0) ? 'Required nominal annual rate' : 'Approx annual growth rate' 
            },
            { icon: 'health_and_safety', label: 'Emergency Cushion', value: report.emergency_fund_status?.toUpperCase() || 'ADEQUATE', sub: `${report.retirement_cushion_strength} retirement buffer` },
          ].map((m, idx) => (
            <div key={idx} className="glass-card rounded-2xl p-5 border border-outline-variant/40 hover:border-primary/40 transition-all shadow-md">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-[18px]">{m.icon}</span>
                </div>
                <span className="text-[11px] text-on-surface-variant font-bold uppercase tracking-wider">{m.label}</span>
              </div>
              <p className="text-[22px] font-bold text-on-surface mt-1">{m.value}</p>
              <p className="text-[11px] text-on-surface-variant/80 mt-1 font-medium">{m.sub}</p>
            </div>
          ))}
        </div>

        {/* Tab Selector Bar for Desktop & Mobile */}
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2 border-b border-outline-variant/30 text-[13px] font-bold">
          {[
            { id: 'overview', label: 'Executive Dashboard' },
            { id: 'growth', label: 'Wealth Trajectory Graph' },
            { id: 'allocation', label: 'Asset Allocation' },
            { id: 'agents', label: '8 AI Agent Insights' },
            { id: 'full_report', label: 'Full SEBI Advisory Text' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-primary text-on-primary shadow-md font-bold'
                  : 'bg-surface-container-high/40 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface border border-outline-variant/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── TAB 1: EXECUTIVE DASHBOARD OVERVIEW ───────────────────────────── */}
        {(activeTab === 'overview' || activeTab === 'growth') && (
          <div className="space-y-6 mb-8">
            
            {/* Wealth Compounding Interactive Graph Card */}
            <div className="glass-card rounded-3xl p-6 md:p-8 border border-outline-variant shadow-xl">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[22px]">show_chart</span>
                    <h3 className="text-[20px] font-bold text-on-surface">15-Year Wealth Compounding Trajectory</h3>
                  </div>
                  <p className="text-[13px] text-on-surface-variant mt-0.5">
                    Projected growth path of your monthly SIP ({fmt(gcm)}/mo) at target return vs inflation-adjusted goal trajectory.
                  </p>
                </div>
                <div className="flex items-center gap-4 text-[12px] font-bold">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-primary" />
                    <span>Portfolio Growth</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-outline/60" />
                    <span>Target Goal Path</span>
                  </div>
                </div>
              </div>

              {/* Recharts Area Chart */}
              <div className="w-full h-[340px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={growthData} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="portfolioGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#76d6d5" stopOpacity={0.6}/>
                        <stop offset="95%" stopColor="#76d6d5" stopOpacity={0.0}/>
                      </linearGradient>
                      <linearGradient id="targetGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#bac8dc" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#bac8dc" stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="year" stroke="#475569" fontSize={12} tickLine={false} />
                    <YAxis stroke="#475569" fontSize={12} tickLine={false} tickFormatter={(v) => fmtLakhs(v)} />
                    <Tooltip 
                      formatter={(val) => [fmtLakhs(val)]}
                      contentStyle={{ backgroundColor: '#0d1b2a', borderColor: '#3e4949', borderRadius: '12px', color: '#d7e2ff', fontSize: '12px' }}
                    />
                    <Area type="monotone" dataKey="Target" stroke="#bac8dc" strokeDasharray="4 4" fillOpacity={1} fill="url(#targetGrad)" strokeWidth={2} />
                    <Area type="monotone" dataKey="Portfolio" stroke="#76d6d5" fillOpacity={1} fill="url(#portfolioGrad)" strokeWidth={3} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2 & 3: ASSET ALLOCATION & INSTRUMENTS ──────────────────────── */}
        {(activeTab === 'overview' || activeTab === 'allocation') && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-8">
            
            {/* Interactive Pie Donut Chart */}
            <div className="xl:col-span-6 glass-card rounded-3xl p-6 md:p-8 border border-outline-variant shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-primary text-[22px]">pie_chart</span>
                  <h3 className="text-[20px] font-bold text-on-surface">Target Asset Allocation</h3>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center my-4">
                  <div className="sm:col-span-6 h-[220px] relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(val) => [`${val}%`, 'Allocation']}
                          contentStyle={{ backgroundColor: '#0d1b2a', borderColor: '#3e4949', borderRadius: '12px', color: '#d7e2ff', fontSize: '12px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute text-center pointer-events-none">
                      <p className="text-[20px] font-bold text-primary">100%</p>
                      <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Balanced</p>
                    </div>
                  </div>

                  <div className="sm:col-span-6 space-y-3">
                    {pieData.map(item => (
                      <div key={item.name} className="p-3 bg-surface-container-high/40 rounded-xl border border-outline-variant/30 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-sm" style={{ background: item.color }} />
                          <span className="text-[13px] text-on-surface font-bold">{item.name}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[13px] font-bold" style={{ color: item.color }}>{item.value}%</span>
                          <p className="text-[11px] text-on-surface-variant font-medium">{fmt(item.monthly)}/mo</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Insurance Safety Status */}
              <div className="mt-4 pt-4 border-t border-outline-variant/30">
                {report.coverage_gap_notes ? (
                  <div className="p-4 bg-error/10 border border-error/30 rounded-2xl flex items-start gap-3">
                    <span className="material-symbols-outlined text-error text-[22px] flex-shrink-0">warning</span>
                    <div>
                      <h4 className="text-[13px] font-bold text-error mb-0.5">Insurance Coverage Gap Flagged</h4>
                      <p className="text-[12px] text-on-surface-variant leading-relaxed">{report.coverage_gap_notes}</p>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-primary/10 border border-primary/30 rounded-2xl flex items-center gap-3">
                    <span className="material-symbols-outlined text-primary text-[22px]">verified</span>
                    <div>
                      <h4 className="text-[13px] font-bold text-primary">Insurance Coverage Adequate</h4>
                      <p className="text-[12px] text-on-surface-variant">Life & health cover meet Indian benchmark guidelines.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Suggested Instruments Breakdown */}
            <div className="xl:col-span-6 glass-card rounded-3xl p-6 md:p-8 border border-outline-variant shadow-xl">
              <div className="flex items-center gap-2 mb-6">
                <span className="material-symbols-outlined text-primary text-[22px]">account_tree</span>
                <h3 className="text-[20px] font-bold text-on-surface">Recommended Direct Instruments</h3>
              </div>
              <div className="space-y-5">
                <InstrumentCard instruments={report.equity_instruments} label="Equity SIP Instruments" color="#76d6d5" />
                <InstrumentCard instruments={report.debt_instruments} label="Debt & Debt Mutual Funds" color="#bac8dc" />
                <InstrumentCard instruments={report.gold_instruments} label="Gold / Sovereign Gold Bonds" color="#f4c430" />
                <InstrumentCard instruments={report.reit_instruments} label="Real Estate Investment Trusts" color="#a78bfa" />
              </div>
            </div>

          </div>
        )}

        {/* ── TAB 4: 8-AGENT EXECUTIVE INSIGHT CARDS ───────────────────────── */}
        {(activeTab === 'overview' || activeTab === 'agents') && (
          <div className="space-y-6 mb-8">
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-primary text-[22px]">hub</span>
              <h3 className="text-[20px] font-bold text-on-surface">8 AI Agent Executive Analysis</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              
              <div className="glass-card rounded-2xl p-6 border border-outline-variant/40">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-primary text-[20px]">psychology</span>
                  <h4 className="text-[14px] font-bold text-on-surface">1. Risk Profiler</h4>
                </div>
                <p className="text-[20px] font-bold text-primary">{report.risk_profile}</p>
                <p className="text-[12px] text-on-surface-variant mt-1">Calculated Score: {report.risk_score ? report.risk_score.toFixed(2) : '1.00'} / 5.0</p>
              </div>

              <div className="glass-card rounded-2xl p-6 border border-outline-variant/40">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-primary text-[20px]">payments</span>
                  <h4 className="text-[14px] font-bold text-on-surface">2. Cashflow Surplus</h4>
                </div>
                <p className="text-[20px] font-bold text-primary">{fmt(gcm)}/mo</p>
                <p className="text-[12px] text-on-surface-variant mt-1">Allocated to target goals</p>
              </div>

              <div className="glass-card rounded-2xl p-6 border border-outline-variant/40">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-primary text-[20px]">account_balance</span>
                  <h4 className="text-[14px] font-bold text-on-surface">3. Retirement Cushion</h4>
                </div>
                <p className="text-[20px] font-bold text-primary capitalize">{report.retirement_cushion_strength || 'Moderate'}</p>
                <p className="text-[12px] text-on-surface-variant mt-1">EPF / PPF / NPS compounding</p>
              </div>

              <div className="glass-card rounded-2xl p-6 border border-outline-variant/40">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-primary text-[20px]">verified_user</span>
                  <h4 className="text-[14px] font-bold text-on-surface">4. Safety Net</h4>
                </div>
                <p className={`text-[20px] font-bold ${report.life_cover_adequate ? 'text-primary' : 'text-error'}`}>
                  {report.life_cover_adequate ? 'Protected' : 'Gap Flagged'}
                </p>
                <p className="text-[12px] text-on-surface-variant mt-1">Life & health cover audit</p>
              </div>

            </div>
          </div>
        )}

        {/* ── TAB 5: FULL SEBI ADVISORY TEXT REPORT ────────────────────────── */}
        {(activeTab === 'full_report') && (
          <div className="glass-card rounded-3xl p-6 md:p-10 border border-outline-variant shadow-2xl mb-8">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-5 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-[22px]">description</span>
                </div>
                <div>
                  <h3 className="text-[18px] font-bold text-on-surface">Full AI Agent Advisory Synthesis Report</h3>
                  <span className="text-[12px] text-primary">SEBI Fiduciary Compliant Documentation</span>
                </div>
              </div>
              <button onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 transition-colors text-[12px] font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">print</span> Print / Export
              </button>
            </div>

            {/* Infeasible alternatives */}
            {!report.feasible && report.alternatives && report.alternatives.length > 0 && (
              <div className="mb-6 p-5 bg-error/10 border border-error/30 rounded-2xl">
                <h4 className="text-[14px] font-bold text-error mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px]">warning</span> Goal Feasibility — Required Adjustments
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

            {/* Clean Markdown Report Container */}
            <div className="prose prose-invert max-w-none text-[14px] leading-relaxed text-on-surface-variant space-y-4">
              {report.final_report.split('\n').map((line, i) => {
                if (line.startsWith('# ')) return <h1 key={i} className="text-[22px] font-bold text-on-surface mb-3 pb-2 border-b border-outline-variant/30">{renderCleanText(line.slice(2))}</h1>;
                if (line.startsWith('## ')) return <h2 key={i} className="text-[18px] font-bold text-primary mt-6 mb-2">{renderCleanText(line.slice(3))}</h2>;
                if (line.startsWith('### ')) return <h3 key={i} className="text-[15px] font-semibold text-on-surface mt-4 mb-2">{renderCleanText(line.slice(4))}</h3>;
                if (line.startsWith('> ')) return <blockquote key={i} className="border-l-4 border-primary pl-4 py-2 bg-primary/5 rounded-r-xl text-[13px] text-on-surface-variant font-medium my-3">{renderCleanText(line.slice(2))}</blockquote>;
                if (line.startsWith('---')) return <hr key={i} className="border-outline-variant/30 my-6" />;
                if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-[13px] text-on-surface-variant">{renderCleanText(line.slice(2))}</li>;
                if (line.trim() === '') return <div key={i} className="h-2" />;
                return <p key={i} className="text-[13px] leading-relaxed text-on-surface-variant">{renderCleanText(line)}</p>;
              })}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
