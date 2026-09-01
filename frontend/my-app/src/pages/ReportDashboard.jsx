import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell } from 'recharts';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';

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

const ProfileBadge = ({ profile, score }) => {
  const numericScore = typeof score === 'number' && score > 0 ? score : (
    profile === 'Aggressive' ? 4.25 : profile === 'Conservative' ? 2.10 : 3.25
  );
  const normalizedPct = Math.min(1, Math.max(0.1, numericScore / 5.0));
  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - normalizedPct);

  return (
    <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-surface-container/90 border border-outline-variant/40 shadow-sm">
      {/* Circular Progress Meter */}
      <div className="relative w-6 h-6 flex items-center justify-center flex-shrink-0">
        <svg className="w-6 h-6 transform -rotate-90" viewBox="0 0 26 26">
          <circle
            cx="13"
            cy="13"
            r={radius}
            stroke="currentColor"
            strokeWidth="3"
            className="text-outline-variant/30 fill-transparent"
          />
          <circle
            cx="13"
            cy="13"
            r={radius}
            stroke="#0284c7"
            strokeWidth="3"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="fill-transparent transition-all duration-500"
          />
        </svg>
      </div>

      {/* Label and Score */}
      <div className="flex flex-col text-left leading-none">
        <span className="text-[12px] font-extrabold text-on-surface tracking-tight">
          {profile || 'Moderate'} Risk
        </span>
        <span className="text-[10px] font-medium text-on-surface-variant tracking-wider mt-0.5 font-mono">
          {numericScore.toFixed(2)} / 5.0
        </span>
      </div>
    </div>
  );
};

const getGoalIcon = (name = '') => {
  const n = (name || '').toLowerCase();
  if (n.includes('edu') || n.includes('child') || n.includes('school') || n.includes('college')) return 'school';
  if (n.includes('home') || n.includes('house') || n.includes('reno') || n.includes('flat') || n.includes('property') || n.includes('villa')) return 'cottage';
  if (n.includes('retire') || n.includes('pension')) return 'beach_access';
  if (n.includes('inflow') || n.includes('lump') || n.includes('bonus') || n.includes('sale')) return 'payments';
  if (n.includes('car') || n.includes('vehicle') || n.includes('auto')) return 'directions_car';
  if (n.includes('marr') || n.includes('wedding')) return 'favorite';
  if (n.includes('travel') || n.includes('vacation')) return 'flight_takeoff';
  return 'flag';
};

const TaxEfficiencyBadge = ({ rating }) => {
  const cfg = {
    'Very High': { bg: 'bg-emerald-500/15', border: 'border-emerald-500/40', text: 'text-emerald-400', dot: 'bg-emerald-400' },
    'High':      { bg: 'bg-green-500/15',   border: 'border-green-500/40',   text: 'text-green-400',   dot: 'bg-green-400' },
    'Medium':    { bg: 'bg-amber-500/15',   border: 'border-amber-500/40',   text: 'text-amber-400',   dot: 'bg-amber-400' },
    'Low':       { bg: 'bg-red-500/15',     border: 'border-red-500/40',     text: 'text-red-400',     dot: 'bg-red-400' },
  };
  const c = cfg[rating] || cfg['Medium'];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${c.bg} ${c.border} ${c.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {rating} Efficiency
    </span>
  );
};

const InstrumentCard = ({ instruments, label, color, gcm, pct }) => {
  const [expandedIdx, setExpandedIdx] = React.useState(null);
  if (!instruments || instruments.length === 0) return null;
  const count = instruments.length;

  return (
    <div className="space-y-2">
      <h4 className="text-[12px] uppercase tracking-wider font-bold" style={{ color }}>{label}</h4>
      {instruments.map((inst, i) => {
        let amt = inst.monthly_amount;
        if ((!amt || amt <= 0) && gcm > 0 && pct > 0 && count > 0) {
          amt = Math.round((gcm * (pct / 100)) / count);
        }
        const tax = inst.tax_info || null;
        const ptr = inst.post_tax_return_info || null;
        const isOpen = expandedIdx === i;

        return (
          <div key={i} className="rounded-xl border border-outline-variant/40 backdrop-blur-sm overflow-hidden transition-all"
               style={{ borderColor: isOpen ? color + '70' : undefined }}>
            {/* ── Main Row ── */}
            <div className="flex justify-between items-center p-3.5 bg-surface-container-high/40 hover:bg-surface-container-high/60 transition-all cursor-pointer"
                 onClick={() => setExpandedIdx(isOpen ? null : i)}>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] text-on-surface font-bold">{inst.name}</p>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  <p className="text-[11px] text-on-surface-variant font-medium">{inst.type}</p>
                  {tax && <TaxEfficiencyBadge rating={tax.tax_efficiency_rating} />}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <div className="text-right">
                  <div className="text-[13px] font-bold" style={{ color }}>
                    {amt && amt > 0 ? `${fmt(amt)}/mo` : 'Not yet allocated'}
                  </div>
                  {ptr && (
                    <div className="text-[10px] text-on-surface-variant font-mono">
                      Post-tax: <span className="text-emerald-400 font-bold">{ptr.post_tax_return_pct}%</span>
                    </div>
                  )}
                </div>
                <span className="material-symbols-outlined text-on-surface-variant text-[16px] transition-transform duration-200"
                      style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                  expand_more
                </span>
              </div>
            </div>

            {/* ── Tax Details Drawer ── */}
            {isOpen && tax && (
              <div className="px-4 pb-4 pt-2 border-t border-outline-variant/30 bg-surface-container/60">
                <p className="text-[10px] uppercase tracking-widest text-on-surface-variant/60 font-bold mb-3">Tax Details (Finance Act 2024–26)</p>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {/* STCG */}
                  <div className="p-2.5 rounded-lg bg-surface-container-high/60 border border-outline-variant/30">
                    <p className="text-[9px] uppercase tracking-wider text-on-surface-variant/70 font-bold mb-1">Short-Term</p>
                    <p className="text-[12px] font-bold text-amber-400">
                      {tax.stcg_rate_pct != null ? `${tax.stcg_rate_pct}%` : 'Slab Rate'}
                    </p>
                    <p className="text-[9px] text-on-surface-variant mt-0.5">
                      {tax.ltcg_holding_months != null ? `≤${tax.ltcg_holding_months} months` : 'All periods'}
                    </p>
                  </div>
                  {/* LTCG */}
                  <div className="p-2.5 rounded-lg bg-surface-container-high/60 border border-outline-variant/30">
                    <p className="text-[9px] uppercase tracking-wider text-on-surface-variant/70 font-bold mb-1">Long-Term</p>
                    <p className="text-[12px] font-bold text-emerald-400">
                      {tax.ltcg_rate_pct != null ? `${tax.ltcg_rate_pct}%` : 'Slab Rate'}
                    </p>
                    <p className="text-[9px] text-on-surface-variant mt-0.5">
                      {tax.ltcg_holding_months != null ? `>${tax.ltcg_holding_months} months` : 'N/A'}
                    </p>
                  </div>
                </div>

                {/* LTCG exemption chip */}
                {tax.ltcg_exemption_per_year_inr > 0 && (
                  <div className="mb-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/30 text-[10px] text-primary font-semibold">
                    <span className="material-symbols-outlined text-[12px]">star</span>
                    ₹{(tax.ltcg_exemption_per_year_inr / 100000).toFixed(2)}L LTCG exempt per year
                  </div>
                )}

                {/* Post-tax return */}
                {ptr && (
                  <div className="mb-3 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-on-surface-variant">Pre-tax return</span>
                      <span className="text-[11px] font-bold text-on-surface">{ptr.pre_tax_return_pct}%</span>
                    </div>
                    <div className="flex justify-between items-center mt-0.5">
                      <span className="text-[10px] text-on-surface-variant">Tax applied</span>
                      <span className="text-[11px] font-bold text-amber-400">{ptr.tax_rate_applied_pct}%</span>
                    </div>
                    <div className="flex justify-between items-center mt-0.5 pt-1.5 border-t border-emerald-500/20">
                      <span className="text-[10px] font-bold text-emerald-400">Est. post-tax return</span>
                      <span className="text-[13px] font-extrabold text-emerald-400">{ptr.post_tax_return_pct}%</span>
                    </div>
                    <p className="text-[9px] text-on-surface-variant/70 mt-1">{ptr.basis}</p>
                  </div>
                )}

                {/* Section + applicable law */}
                {tax.applicable_section && (
                  <div className="flex items-start gap-1.5 mb-2">
                    <span className="material-symbols-outlined text-[12px] text-primary mt-0.5">gavel</span>
                    <p className="text-[10px] text-on-surface-variant">
                      <span className="font-bold text-primary">Applicable: </span>{tax.applicable_section}
                    </p>
                  </div>
                )}

                {/* 80C chip */}
                {tax['80c_eligible'] && (
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-[9px] font-bold text-violet-400 mr-1.5">
                    <span className="material-symbols-outlined text-[10px]">verified</span>
                    80C Eligible
                  </div>
                )}

                {/* Efficiency note */}
                {tax.tax_efficiency_note && (
                  <div className="mt-2 p-2 rounded-lg bg-surface-container/60 border border-outline-variant/20">
                    <p className="text-[9px] text-on-surface-variant leading-relaxed">
                      <span className="text-primary font-bold">💡 </span>{tax.tax_efficiency_note}
                    </p>
                  </div>
                )}

                <p className="text-[9px] text-on-surface-variant/40 mt-2 italic">Source: {tax.budget_reference}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const TaxSummaryPanel = ({ taxSummary }) => {
  if (!taxSummary) return null;
  const classes = [
    { key: 'equity', icon: 'trending_up',  label: 'Equity',    color: '#10b981' },
    { key: 'debt',   icon: 'account_balance', label: 'Debt',   color: '#06b6d4' },
    { key: 'gold',   icon: 'diamond',      label: 'Gold',      color: '#f59e0b' },
    { key: 'reit',   icon: 'apartment',    label: 'REITs',     color: '#a78bfa' },
  ];
  return (
    <div className="glass-card rounded-3xl p-6 md:p-8 border border-outline-variant shadow-xl">
      <div className="flex items-center gap-2 mb-6">
        <span className="material-symbols-outlined text-amber-400 text-[22px]">receipt_long</span>
        <div>
          <h3 className="text-[20px] font-bold text-on-surface">Tax Implications</h3>
          <p className="text-[11px] text-on-surface-variant">{taxSummary.regime || 'Finance Act 2024 & 2026 — Rationalized Capital Gains Regime'}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
        {classes.map(({ key, icon, label, color }) => {
          const info = taxSummary[key];
          if (!info) return null;
          return (
            <div key={key} className="p-4 rounded-2xl bg-surface-container-high/40 border border-outline-variant/40 hover:border-primary/30 transition-all">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: color + '22' }}>
                  <span className="material-symbols-outlined text-[16px]" style={{ color }}>{icon}</span>
                </div>
                <span className="text-[13px] font-bold text-on-surface">{label}</span>
              </div>
              <div className="space-y-1.5">
                {Object.entries(info).map(([k, v]) => (
                  <div key={k}>
                    <p className="text-[9px] uppercase tracking-wider text-on-surface-variant/60 font-bold">{k.replace(/_/g, ' ')}</p>
                    <p className="text-[11px] text-on-surface-variant leading-snug">{v}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {taxSummary.disclaimer && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/8 border border-amber-500/20">
          <span className="material-symbols-outlined text-amber-400 text-[14px] mt-0.5 flex-shrink-0">info</span>
          <p className="text-[10px] text-on-surface-variant/80 leading-relaxed">{taxSummary.disclaimer}</p>
        </div>
      )}
    </div>
  );
};

const renderMarkdownReport = (text) => {
  if (!text) return null;

  const lines = text.split('\n');
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Markdown Table Parser
    if (line.trim().startsWith('|')) {
      const tableRows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const rowText = lines[i].trim();
        // Skip markdown delimiter line like |---|---|---|
        if (!/^\|(?:\s*:?-+:?\s*\|)+$/.test(rowText)) {
          const cells = rowText.split('|').slice(1, -1).map(c => c.trim());
          tableRows.push(cells);
        }
        i++;
      }

      if (tableRows.length > 0) {
        const header = tableRows[0];
        const body = tableRows.slice(1);

        elements.push(
          <div key={`table-${i}`} className="overflow-x-auto my-6 glass-card rounded-2xl p-5 border border-outline-variant/40 shadow-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/40 text-[12px] font-bold uppercase tracking-wider text-primary bg-primary/10">
                  {header.map((cell, idx) => (
                    <th key={idx} className="py-3.5 px-4 rounded-lg">{cell}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20 text-[13px]">
                {body.map((row, rIdx) => {
                  const isTotalRow = rIdx === body.length - 1 || row[0]?.toLowerCase().includes('total');
                  return (
                    <tr key={rIdx} className={`hover:bg-surface-container-high/40 transition-colors ${isTotalRow ? 'font-bold bg-primary/10 text-primary text-[14px]' : 'text-on-surface'}`}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="py-3 px-4 font-semibold">{cell}</td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      }
      continue;
    }

    if (line.startsWith('# ')) {
      elements.push(<h1 key={i} className="text-[22px] font-bold text-on-surface mb-3 pb-2 border-b border-outline-variant/30">{renderCleanText(line.slice(2))}</h1>);
    } else if (line.startsWith('## ')) {
      elements.push(<h2 key={i} className="text-[18px] font-bold text-primary mt-6 mb-2">{renderCleanText(line.slice(3))}</h2>);
    } else if (line.startsWith('### ')) {
      elements.push(<h3 key={i} className="text-[15px] font-semibold text-on-surface mt-4 mb-2">{renderCleanText(line.slice(4))}</h3>);
    } else if (line.startsWith('> ')) {
      elements.push(<blockquote key={i} className="border-l-4 border-primary pl-4 py-2 bg-primary/5 rounded-r-xl text-[13px] text-on-surface-variant font-medium my-3">{renderCleanText(line.slice(2))}</blockquote>);
    } else if (line.startsWith('---')) {
      elements.push(<hr key={i} className="border-outline-variant/30 my-6" />);
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(<li key={i} className="ml-4 list-disc text-[13px] text-on-surface-variant">{renderCleanText(line.slice(2))}</li>);
    } else if (line.trim() !== '') {
      elements.push(<p key={i} className="text-[13px] leading-relaxed text-on-surface-variant">{renderCleanText(line)}</p>);
    }

    i++;
  }

  return elements;
};

const CustomChartTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-surface/95 border border-outline-variant p-3.5 rounded-2xl shadow-xl backdrop-blur-md text-[12px] space-y-1.5 min-w-[180px]">
        <p className="font-bold text-on-surface border-b border-outline-variant/30 pb-1 text-[13px]">
          Year: {label}
        </p>
        {payload.map((entry, index) => (
          <div key={index} className="flex justify-between items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color || entry.stroke }} />
              <span className="text-on-surface-variant font-medium">{entry.name}:</span>
            </div>
            <span className="font-bold text-on-surface">{fmtLakhs(entry.value)}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function ReportDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, fetchUserReport, loading: authLoading } = useAuth();

  const [report, setReport] = useState(() => {
    if (location.state?.report) return location.state.report;
    if (user?.latest_report) return user.latest_report;
    try {
      const cached = localStorage.getItem('goalwiser_last_report');
      if (cached) return JSON.parse(cached);
    } catch (e) { }
    return null;
  });
  const [fetching, setFetching] = useState(!report && authLoading);
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'annual_report' | 'detailed_analysis'
  const [chartTimeRange, setChartTimeRange] = useState('full'); // 'full' | '10y' | '5y'
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target)) {
        setShowAccountModal(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (location.state?.report) {
      setReport(location.state.report);
      setFetching(false);
      return;
    }

    if (user?.latest_report) {
      setReport(user.latest_report);
      setFetching(false);
      return;
    }

    // Try fetching from backend if user is authenticated
    const loadReport = async () => {
      if (fetchUserReport) {
        const fetched = await fetchUserReport();
        if (fetched) {
          setReport(fetched);
        }
      }
      setFetching(false);
    };

    loadReport();
  }, [location.state, user, fetchUserReport]);

  if (fetching) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-on-surface p-4">
        <div className="text-center p-8 max-w-md bg-surface/80 rounded-3xl border border-outline-variant/30 backdrop-blur-xl shadow-2xl">
          <span className="material-symbols-outlined text-[48px] text-primary animate-spin mb-4 block">sync</span>
          <h2 className="text-[20px] font-bold mb-2">Loading Financial Blueprint...</h2>
          <p className="text-on-surface-variant text-[13px]">Fetching your latest optimized multi-agent recommendations.</p>
        </div>
      </div>
    );
  }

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

  // Dynamic Calculation of Total Committed Goal SIPs & Timeline Horizon (Exact Max Goal Year)
  const scheduleItems = report.yearly_cashflow_schedule || [];
  const currentCalendarYear = new Date().getFullYear();
  const allTargetYears = scheduleItems.map(item => item.year).filter(Boolean);
  const maxGoalYear = allTargetYears.length > 0 ? Math.max(...allTargetYears) : (currentCalendarYear + 5);
  const lastRoadmapYear = maxGoalYear;
  const trajectoryYears = Math.max(1, lastRoadmapYear - currentCalendarYear);

  const totalCommittedGoalSip = scheduleItems.reduce((acc, item) => {
    const itemSip = item.individual_goals_sip_sum || item.monthly_sip_needed || 0;
    return acc + itemSip;
  }, 0);

  // Single Source of Truth for Monthly Investable Capacity / Surplus
  const gcm = (report.goal_contribution_monthly && report.goal_contribution_monthly > 0)
    ? report.goal_contribution_monthly
    : ((report.monthly_surplus && report.monthly_surplus > 0)
        ? report.monthly_surplus
        : totalCommittedGoalSip);

  const targetCorpus = report.inflated_target || 10000000;
  const expectedPortfolioReturn = (
    ((report.equity_pct || 60) * 0.12) +
    ((report.debt_pct || 30) * 0.07) +
    ((report.gold_pct || 6) * 0.08) +
    ((report.reit_pct || 4) * 0.09)
  ) / 100;
  // Wealth compounding trajectory is strictly grounded in realistic expected portfolio CAGR (8-14%)
  const returnRate = (report.expected_portfolio_return && report.expected_portfolio_return > 0)
    ? report.expected_portfolio_return
    : (expectedPortfolioReturn || 0.102);

  // ── Unified Canonical Multi-Year Projection Engine ────────────────────────
  // Single shared source of truth powering the Chart, Roadmap Ledger & Milestones
  const canonicalLedger = [];
  let runningPortfolio = 0;
  let runningInvested = 0;
  const monthlyRate = Math.pow(1 + returnRate, 1 / 12) - 1;
  const userAge = Number(report.user_age) || 30;
  const userRetireAge = Number(report.retirement_age) || 60;
  const retireYear = currentCalendarYear + Math.max(0, userRetireAge - userAge);

  for (let yr = 0; yr <= trajectoryYears; yr++) {
    const cYear = currentCalendarYear + yr;
    const cAge = userAge + yr;
    const isWorking = cYear < retireYear;
    const monthlyDeposit = isWorking ? gcm : 0;
    const annualDeposit = monthlyDeposit * 12;

    const matchedSchedule = scheduleItems.find(s => s.year === cYear);
    const goalsInYear = matchedSchedule?.goals || [];
    const inflowsInYear = matchedSchedule?.lumpsum_inflows || [];
    const outflowSum = matchedSchedule?.total_inflated_required || goalsInYear.reduce((s, g) => s + (g.inflated_amount || 0), 0);
    const inflowSum = matchedSchedule?.total_lumpsum_inflows || inflowsInYear.reduce((s, inf) => s + (inf.amount || 0), 0);

    // 12 months compounding accumulation
    for (let m = 0; m < 12; m++) {
      runningPortfolio = (runningPortfolio + monthlyDeposit) * (1 + monthlyRate);
      runningInvested += monthlyDeposit;
    }

    // Lumpsum inflows add to the portfolio
    if (inflowSum > 0) {
      runningPortfolio += inflowSum;
    }

    // Milestone outflow handling with assertion
    if (outflowSum > 0) {
      if (outflowSum > runningPortfolio) {
        console.warn(`[GoalWiser Engine] Milestone outflow (₹${outflowSum.toLocaleString('en-IN')}) exceeds projected portfolio (₹${Math.round(runningPortfolio).toLocaleString('en-IN')}) in year ${cYear}`);
      }
      runningPortfolio = Math.max(0, runningPortfolio - outflowSum);
    }

    let eventLabel = null;
    if (goalsInYear.length > 0) {
      eventLabel = goalsInYear.map(g => `${g.goal_type} (${fmtLakhs(g.inflated_amount || g.today_amount)})`).join(', ');
    } else if (inflowsInYear.length > 0) {
      eventLabel = inflowsInYear.map(inf => `+${fmtLakhs(inf.amount)} (${inf.description || 'Lumpsum Inflow'})`).join(', ');
    }

    let actionText = `📈 Compounding: Continue monthly SIP of ₹${gcm.toLocaleString('en-IN')}. Annual 10% portfolio rebalancing.`;
    if (goalsInYear.length > 0) {
      actionText = `🎯 Target Milestone: Execute ${goalsInYear[0].goal_type} payout of ${fmtLakhs(outflowSum)}. Reallocate remaining portfolio.`;
    } else if (inflowsInYear.length > 0) {
      actionText = `💰 Lumpsum Inflow: Receive ${fmtLakhs(inflowSum)} (${inflowsInYear[0].description || 'Inflow'}). Reinvest immediately into growth funds.`;
    } else if (cYear === retireYear) {
      actionText = `🎉 Retirement Year (Age ${cAge}): Initiate 60% tax-free NPS lump sum (Sec 10(12A)) and convert 40% into annuity pension.`;
    } else if (!isWorking) {
      actionText = `🏖️ Retirement Decumulation (Age ${cAge}): Annuity payout active. Portfolio compounded conservatively at ${fmtPct(returnRate)} CAGR.`;
    }

    const targetCompounded = targetCorpus * Math.pow(1 + 0.06, yr - trajectoryYears);
    const wealthGain = Math.max(0, runningPortfolio - runningInvested);

    canonicalLedger.push({
      year: cYear,
      fullYear: cYear,
      client_age: cAge,
      timeline_years: yr,
      working_status: isWorking ? 'Active Salary' : 'Retired',
      monthly_sip: monthlyDeposit,
      annual_deposit: annualDeposit,
      cumulative_invested: Math.round(runningInvested),
      projected_portfolio_value: Math.round(runningPortfolio),
      Portfolio: Math.round(runningPortfolio),
      Invested: Math.round(runningInvested),
      Gain: Math.round(wealthGain),
      Target: Math.round(targetCompounded),
      goal_outflow: outflowSum,
      lumpsum_inflow: inflowSum,
      milestone_event: eventLabel,
      annual_action: actionText,
    });
  }

  // Shared single source of truth arrays
  const growthData = canonicalLedger;
  const full15YrLedger = canonicalLedger.slice(1); // Exclude initial starting point for annual ledger

  // Custom Tooltip for Wealth Compounding Trajectory Chart
  const CustomChartTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const portfolio = data.Portfolio || 0;
      const invested = data.Invested || 0;
      const gain = data.Gain || 0;
      const target = data.Target || 0;
      const gainPct = invested > 0 ? ((gain / invested) * 100).toFixed(1) : 0;

      return (
        <div className="bg-surface/95 border border-outline-variant p-4 rounded-2xl shadow-xl backdrop-blur-xl max-w-xs text-[12px] space-y-2 text-on-surface">
          <div className="flex justify-between items-center border-b border-outline-variant/30 pb-2">
            <span className="font-bold text-primary text-[13px]">{label} ({data.fullYear})</span>
            <span className="text-[10px] uppercase font-bold text-on-surface-variant">Milestone Audit</span>
          </div>
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between items-center">
              <span className="text-on-surface-variant flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-primary" /> Total Portfolio Value:
              </span>
              <span className="font-bold text-primary text-[13px]">{fmtLakhs(portfolio)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-on-surface-variant flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#06b6d4]" /> Money You Deposited:
              </span>
              <span className="font-semibold text-on-surface">{fmtLakhs(invested)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-on-surface-variant flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#f59e0b]" /> Pure Interest Earned:
              </span>
              <span className="font-bold text-[#f59e0b]">+{fmtLakhs(gain)} (+{gainPct}%)</span>
            </div>
            <div className="flex justify-between items-center border-t border-outline-variant/30 pt-1.5">
              <span className="text-on-surface-variant">Target Needed:</span>
              <span className="font-bold text-on-surface">{fmtLakhs(target)}</span>
            </div>
          </div>
          <div className="mt-2 pt-1.5 border-t border-outline-variant/30 text-center">
            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${portfolio >= target ? 'bg-primary/20 text-primary' : 'bg-[#06b6d4]/20 text-[#06b6d4]'
              }`}>
              {portfolio >= target ? '✅ Fully Covers Target Goal' : `Funding Progress: ${((portfolio / target) * 100).toFixed(1)}%`}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  // Filter compounding trajectory growthData based on chartTimeRange dropdown
  const filteredGrowthData = growthData.filter((item, idx) => {
    if (chartTimeRange === '5y') return idx <= 5;
    if (chartTimeRange === '10y') return idx <= 10;
    return true;
  });

  const allGoals = [];
  scheduleItems.forEach(item => {
    if (item.goals && item.goals.length > 0) {
      item.goals.forEach(g => {
        allGoals.push({
          ...g,
          year: item.year,
        });
      });
    }
  });

  const unallocatedSurplus = Math.max(0, gcm - totalCommittedGoalSip);

  const goalSipSummaryText = allGoals.length > 0
    ? allGoals.slice(0, 2).map(g => `${g.goal_type} ${g.individual_sip_needed > 0 ? `(₹${Number(g.individual_sip_needed).toLocaleString('en-IN')}/mo)` : ''}`).join(' + ') + (allGoals.length > 2 ? ` + ${allGoals.length - 2} more` : '')
    : 'Allocated to target wealth goals';

  // Pie Chart Data for Asset Allocation
  const pieData = [
    { name: 'Equity', value: report.equity_pct, color: '#10b981', monthly: (gcm * report.equity_pct) / 100 },
    { name: 'Debt', value: report.debt_pct, color: '#06b6d4', monthly: (gcm * report.debt_pct) / 100 },
    { name: 'Gold', value: report.gold_pct, color: '#f59e0b', monthly: (gcm * report.gold_pct) / 100 },
    { name: 'REITs', value: report.reit_pct, color: '#a78bfa', monthly: (gcm * report.reit_pct) / 100 },
  ].filter(item => item.value > 0);

  return (
    <div className="bg-background text-on-surface min-h-screen font-body-md overflow-x-hidden flex antialiased">

      {/* Full Sidebar Navigation (Deep Charcoal Obsidian & Emerald Theme) */}
      <nav
        className={`hidden lg:flex flex-col fixed left-0 top-0 h-full w-64 bg-[#09090b] text-[#a1a1aa] border-r border-[#27272a] shadow-2xl z-50 transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? '-translate-x-full opacity-0 pointer-events-none' : 'translate-x-0 opacity-100'
        }`}
      >
        {/* Brand Header */}
        <div className="px-5 py-5 border-b border-[#27272a] flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#10b981] to-[#059669] text-white flex items-center justify-center font-extrabold text-lg shadow-md">
              G
            </div>
            <div>
              <h1 className="text-[18px] font-bold text-white leading-tight">GoalWiser</h1>
              <span className="text-[10px] text-[#a1a1aa] font-semibold tracking-wider uppercase">Lakshya AI Wealth</span>
            </div>
          </div>
          <button
            onClick={() => setSidebarCollapsed(true)}
            className="p-1.5 rounded-xl hover:bg-white/5 border border-[#27272a] text-[#a1a1aa] hover:text-white transition-all flex items-center justify-center cursor-pointer"
            title="Collapse Sidebar"
          >
            <span className="material-symbols-outlined text-[18px]">left_panel_close</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex-1 py-5 px-3 space-y-1.5">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-[#71717a]">
            YOUR COMMAND CENTER
          </div>
          {[
            { id: 'summary', icon: 'dashboard', label: 'Detailed Summary', sub: 'Executive KPIs & Mix' },
            { id: 'annual_report', icon: 'table_view', label: 'Year-on-Year Roadmap', sub: 'Annual Financial Ledger' },
            { id: 'detailed_analysis', icon: 'pie_chart', label: 'Corpus Allocation', sub: 'Asset & Instrument Mix' },
          ].map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl transition-all duration-200 text-left cursor-pointer ${
                  isActive
                    ? 'bg-[#18181b] text-white font-bold border-l-4 border-[#10b981] shadow-sm'
                    : 'text-[#a1a1aa] hover:bg-[#18181b]/60 hover:text-white'
                }`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isActive ? 'bg-[#059669] text-white' : 'bg-[#18181b] text-[#a1a1aa]'}`}>
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>{item.icon}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold leading-tight truncate">{item.label}</div>
                  <div className={`text-[10px] font-medium leading-tight truncate mt-0.5 ${isActive ? 'text-[#10b981]' : 'text-[#71717a]'}`}>{item.sub}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Sidebar Footer: User Details & New Plan Button */}
        <div className="p-3 border-t border-[#27272a] space-y-2.5">
          {/* User mini profile card with sign out */}
          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#18181b] border border-[#27272a]">
            <div className="w-8 h-8 rounded-full bg-[#059669] text-white font-extrabold text-xs flex items-center justify-center shadow-inner flex-shrink-0">
              {user?.full_name ? user.full_name.charAt(0).toUpperCase() : (user?.email ? user.email.charAt(0).toUpperCase() : 'A')}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-white truncate">{user?.full_name || 'GoalWiser Investor'}</div>
              <div className="text-[10px] text-[#a1a1aa] truncate">{user?.email || 'adminuser@gmail.com'}</div>
            </div>
            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="p-1.5 rounded-xl hover:bg-red-500/20 text-[#a1a1aa] hover:text-red-400 transition-colors cursor-pointer"
              title="Sign Out"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                const savedForm = location.state?.form || (() => {
                  try {
                    const s = localStorage.getItem('goalwiser_form_data');
                    return s ? JSON.parse(s) : null;
                  } catch (e) { return null; }
                })();
                navigate('/questionnaire', { state: { form: savedForm, editMode: true } });
              }}
              className="w-full py-2.5 rounded-xl bg-[#18181b] hover:bg-[#27272a] text-white border border-[#27272a] text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer"
              title="Edit your submitted inputs"
            >
              <span className="material-symbols-outlined text-[15px]">edit</span>
              Edit Plan
            </button>
            <button
              onClick={() => navigate('/questionnaire')}
              className="w-full py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-bold uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-1 cursor-pointer"
              title="Start a new plan from scratch"
            >
              <span className="material-symbols-outlined text-[15px]">add_circle</span>
              New Plan
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main
        className={`flex-1 p-4 md:p-8 max-w-[1440px] mx-auto w-full transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? 'lg:ml-0' : 'lg:ml-64'
        }`}
      >

        {/* Top Executive Header Bar (Unified & Non-Redundant) */}
        <header className="bg-surface/90 backdrop-blur-xl border border-outline-variant/30 rounded-3xl p-5 mb-6 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 relative overflow-hidden shadow-lg">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#10b981] via-[#06b6d4] to-transparent" />
          
          <div className="flex items-center gap-3">
            {/* Sidebar toggle button (if collapsed) */}
            {sidebarCollapsed && (
              <button
                onClick={() => setSidebarCollapsed(false)}
                className="hidden lg:flex p-2 rounded-xl bg-surface-container border border-outline-variant/40 hover:border-primary/50 text-primary hover:bg-primary/10 transition-all shadow-sm items-center justify-center cursor-pointer"
                title="Expand Sidebar"
              >
                <span className="material-symbols-outlined text-[20px]">left_panel_open</span>
              </button>
            )}

            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider border border-primary/20">
                  8-Agent Institutional Report
                </span>
                <span className="text-[11px] text-on-surface-variant font-medium">
                  Verified Strategy
                </span>
              </div>
              <h2 className="text-[20px] md:text-[24px] font-bold text-on-surface mt-0.5">
                Financial Blueprint & Strategy Execution
              </h2>
            </div>
          </div>

          {/* Right Action Bar */}
          <div className="flex flex-wrap items-center gap-2.5 relative">
            <ProfileBadge profile={report.risk_profile} score={report.risk_score} />
            
            <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border shadow-sm ${report.feasible ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-error/10 border-error/30 text-error'}`}>
              <span className={`w-2 h-2 rounded-full animate-pulse ${report.feasible ? 'bg-primary' : 'bg-error'}`} />
              <span className="text-[11px] font-bold uppercase tracking-wider">
                {report.feasible ? '100% Feasible' : 'Needs Adjustment'}
              </span>
            </div>

            <ThemeToggle />

            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-primary/10 border border-primary/30 text-primary hover:bg-primary/20 text-[12px] font-bold uppercase tracking-wider hover:shadow-lg transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
              title="Save report to PDF"
            >
              <span className="material-symbols-outlined text-[16px]">download</span>
              Save PDF
            </button>
          </div>
        </header>

        {/* ── TAB 1: DETAILED SUMMARY ───────────────────────────── */}
        {activeTab === 'summary' && (
          <div className="space-y-6 mb-8">

            {/* Executive Hero KPI Banner */}
            <div className="glass-card rounded-3xl p-6 md:p-8 border border-outline-variant/40 shadow-xl mb-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
              {/* Left Column: Target Wealth Corpus */}
              <div>
                <span className="text-[11px] md:text-[12px] font-bold text-on-surface-variant/80 uppercase tracking-wider block">
                  TARGET WEALTH CORPUS · INFLATION ADJUSTED @ 6% CPI
                </span>
                <p className="text-[32px] md:text-[40px] font-extrabold text-on-surface tracking-tight mt-1">
                  {fmtLakhs(report.inflated_target)}
                </p>
              </div>

              {/* Middle & Right Section: Monthly SIP, Target CAGR & Feasibility Pill */}
              <div className="flex flex-wrap items-center gap-8 md:gap-12">
                <div>
                  <span className="text-[11px] md:text-[12px] font-bold text-on-surface-variant/80 uppercase tracking-wider block">
                    MONTHLY SIP
                  </span>
                  <p className="text-[22px] md:text-[26px] font-extrabold text-on-surface mt-1">
                    {fmt(gcm)}
                  </p>
                </div>

                <div>
                  <span className="text-[11px] md:text-[12px] font-bold text-on-surface-variant/80 uppercase tracking-wider block">
                    PORTFOLIO CAGR
                  </span>
                  <p className="text-[22px] md:text-[26px] font-extrabold text-on-surface mt-1">
                    {fmtPct(returnRate)}
                  </p>
                </div>

                <div>
                  <span
                    className={`px-5 py-2 rounded-full text-[13px] font-bold tracking-wide inline-flex items-center gap-2 shadow-sm ${
                      report.feasible
                        ? 'bg-[#e6f4ea] text-[#137333] dark:bg-primary/20 dark:text-primary'
                        : 'bg-[#fef7e0] text-[#b06000] dark:bg-[#f4c430]/20 dark:text-[#f4c430]'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        report.feasible ? 'bg-[#137333] dark:bg-primary' : 'bg-[#b06000] dark:bg-[#f4c430]'
                      }`}
                    />
                    {report.feasible ? '100% Feasible' : 'Needs Adjustment'}
                  </span>
                </div>
              </div>
            </div>

            {/* ── SECTION 1: GOAL MILESTONES & LIQUIDITY ROADMAP ──────── */}
            <div className="glass-card rounded-3xl p-6 md:p-8 border border-outline-variant shadow-xl mb-8">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[24px]">flag_circle</span>
                    <h3 className="text-[20px] font-bold text-on-surface">Goal Milestones & Liquidity Roadmap</h3>
                  </div>
                  <p className="text-[13px] text-on-surface-variant mt-1">
                    Visual progress, inflation-pegged target requirements, and execution roadmap for every key milestone.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 bg-primary/10 border border-primary/30 rounded-full text-[11px] font-bold text-primary uppercase tracking-wider">
                    6% Inflation Adjusted
                  </span>
                </div>
              </div>

              {/* Goal-Wise Monthly SIP Allocation & Leftover Surplus Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 bg-surface-container-high/40 p-4 rounded-2xl border border-outline-variant/30">
                <div className="p-3.5 bg-background/50 rounded-xl border border-outline-variant/20">
                  <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider block">Total Monthly Cash Surplus</span>
                  <span className="text-[18px] font-bold text-primary block mt-0.5">{fmt(gcm)}/mo</span>
                  <span className="text-[11px] text-on-surface-variant/80">Client investable surplus</span>
                </div>

                <div className="p-3.5 bg-background/50 rounded-xl border border-outline-variant/20">
                  <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider block">Committed Goal SIPs</span>
                  <span className="text-[18px] font-bold text-[#f4c430] block mt-0.5">
                    {fmt(totalCommittedGoalSip)}/mo
                  </span>
                  <span className="text-[11px] text-on-surface-variant/80 truncate block" title={goalSipSummaryText}>
                    {goalSipSummaryText}
                  </span>
                </div>

                <div className="p-3.5 bg-primary/10 rounded-xl border border-primary/30">
                  <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">Unallocated Leftover Surplus</span>
                  <span className="text-[18px] font-bold text-primary block mt-0.5">
                    {fmt(unallocatedSurplus)}/mo
                  </span>
                  <span className="text-[11px] text-primary/80">Available buffer for wealth compounding</span>
                </div>
              </div>

              {/* Interactive Goal Milestone Cards Grid */}
              {(() => {
                const goalMilestones = (report.yearly_cashflow_schedule || []).filter(
                  item => (item.goals && item.goals.length > 0) || (item.lumpsum_inflows && item.lumpsum_inflows.length > 0)
                );

                if (goalMilestones.length === 0) {
                  return (
                    <div className="p-6 bg-surface-container-high/30 rounded-2xl border border-outline-variant/30 text-center">
                      <p className="text-on-surface-variant text-[13px]">No specific goal milestones defined yet in your plan.</p>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {goalMilestones.map((item, idx) => {
                      const hasGoals = item.goals && item.goals.length > 0;
                      const hasInflows = item.lumpsum_inflows && item.lumpsum_inflows.length > 0;
                      const yrGoalsSip = item.individual_goals_sip_sum || item.monthly_sip_needed || 0;
                      
                      // If monthly surplus covers the goal SIP or report is feasible, goal is 100% funded via SIP compounding
                      const isSipFunded = hasGoals && (yrGoalsSip > 0 && gcm >= yrGoalsSip);
                      const avail = (item.total_available_funds && item.total_available_funds > 0)
                        ? item.total_available_funds 
                        : (isSipFunded ? item.total_inflated_required : ((item.total_lumpsum_inflows || 0) + (item.total_existing_savings || 0)));
                      
                      const covPct = isSipFunded 
                        ? 100 
                        : (item.coverage_pct !== undefined ? item.coverage_pct : (item.total_inflated_required > 0 ? Math.min(100, Math.round((avail / item.total_inflated_required) * 100)) : 100));
                      
                      let goalName = "Financial Goal";
                      if (hasGoals) {
                        goalName = item.goals.map(g => g.goal_type).join(', ');
                      } else if (hasInflows) {
                        goalName = item.lumpsum_inflows[0].description || "Scheduled Lumpsum Inflow";
                      }

                      const isRetireGoal = goalName.toLowerCase().includes('retire');
                      const currentYear = new Date().getFullYear();
                      const yearsAway = Math.max(0, item.year - currentYear);
                      const clientAgeAtMilestone = (Number(report.user_age) || 30) + yearsAway;
                      const timeBadge = isRetireGoal 
                        ? `${item.year} · In ${yearsAway} Yrs (Age ${clientAgeAtMilestone})` 
                        : (yearsAway === 0 ? 'Due This Year' : `In ${yearsAway} Year${yearsAway > 1 ? 's' : ''}`);
                      const iconName = isRetireGoal ? 'beach_access' : getGoalIcon(goalName);

                      // Feasibility Status & Probability Badge
                      let statusLabel = "🟢 100% Feasible (High Probability)";
                      let statusStyle = "bg-primary/15 text-primary border border-primary/30";
                      
                      const effectiveCovPct = (isSipFunded || covPct >= 100) ? 100 : covPct;

                      if (!hasGoals && hasInflows) {
                        statusLabel = "💰 Inflow On Track";
                        statusStyle = "bg-primary/15 text-primary border border-primary/30";
                      } else if (effectiveCovPct >= 100) {
                        statusLabel = isRetireGoal 
                          ? `🟢 Age ${clientAgeAtMilestone} Ready (High Probability)` 
                          : "🟢 100% Feasible (High Probability)";
                        statusStyle = "bg-primary/15 text-primary border border-primary/30";
                      } else if (effectiveCovPct >= 80) {
                        statusLabel = isRetireGoal
                          ? `🟡 Age ${clientAgeAtMilestone} Target (${effectiveCovPct}% Feasible)`
                          : `🟡 ${effectiveCovPct}% Feasible (Moderate Risk)`;
                        statusStyle = "bg-amber-500/15 text-amber-500 border border-amber-500/30";
                      } else {
                        statusLabel = isRetireGoal
                          ? `🔴 Retirement Shortfall (${effectiveCovPct}% Covered)`
                          : `🔴 Shortfall Risk (${effectiveCovPct}% Covered)`;
                        statusStyle = "bg-red-500/15 text-red-500 border border-red-500/30";
                      }

                      const adviceText = (isSipFunded || effectiveCovPct >= 100)
                        ? (isRetireGoal
                            ? `🎯 Retirement Horizon (Age ${clientAgeAtMilestone}): Dedicated monthly SIP of ₹${Number(yrGoalsSip).toLocaleString('en-IN')}/mo compounds to ${fmtLakhs(item.total_inflated_required)} by ${item.year}. At maturity, withdraw 60% tax-free under PFRDA Sec 10(12A) and convert 40% into monthly annuity.`
                            : `✅ 100% Feasible (95%+ Probability): Dedicated SIP of ₹${Number(yrGoalsSip).toLocaleString('en-IN')}/mo seamlessly compounds to ${fmtLakhs(item.total_inflated_required)} by ${item.year}.`
                          )
                        : (item.cascade_advice || (
                            item.cash_status === 'Surplus'
                              ? `Lumpsum inflows in ${item.year} exceed target outflows by ${fmtLakhs(item.net_surplus_or_deficit || avail)}. Surplus safely accelerates subsequent goals.`
                              : `Shortfall of ${fmtLakhs(item.net_capital_needed || item.total_inflated_required)} projected. Dedicated monthly SIP of ₹${Number(item.monthly_sip_needed || yrGoalsSip).toLocaleString('en-IN')}/mo closes the gap.`
                          ));

                      return (
                        <div
                          key={idx}
                          className="bg-surface rounded-2xl p-5 border border-outline-variant/40 hover:border-primary/40 transition-all shadow-sm flex flex-col justify-between space-y-4"
                        >
                          {/* Milestone Card Header */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0 text-primary">
                                <span className="material-symbols-outlined text-[22px]">{iconName}</span>
                              </div>
                              <div>
                                <h4 className="text-[16px] font-bold text-on-surface leading-tight">
                                  {goalName}
                                </h4>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                                    {item.year} · {timeBadge}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-[11px] font-bold border tracking-wide whitespace-nowrap ${statusStyle}`}>
                              {statusLabel}
                            </span>
                          </div>

                          {/* Financial Metrics & Progress */}
                          <div className="space-y-2 bg-surface-container-high/30 p-3.5 rounded-xl border border-outline-variant/20">
                            <div className="flex justify-between items-center text-[12px]">
                              <span className="text-on-surface-variant font-medium">Goal Feasibility Probability</span>
                              <span className="font-bold text-on-surface">{effectiveCovPct}%</span>
                            </div>
                            
                            {/* Progress Bar */}
                            <div className="w-full h-2.5 bg-outline-variant/30 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  effectiveCovPct >= 100 ? 'bg-[#10b981]' : effectiveCovPct >= 80 ? 'bg-[#f59e0b]' : 'bg-[#ef4444]'
                                }`}
                                style={{ width: `${Math.min(100, Math.max(5, effectiveCovPct))}%` }}
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <div>
                                <span className="text-[10px] text-on-surface-variant uppercase font-semibold block">Target Needed</span>
                                <span className="text-[14px] font-bold text-on-surface">
                                  {hasGoals ? fmtLakhs(item.total_inflated_required) : '—'}
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="text-[10px] text-on-surface-variant uppercase font-semibold block">
                                  {hasGoals ? (yrGoalsSip > 0 ? `Dedicated Monthly SIP` : 'Available Capital') : 'Inflow Scheduled'}
                                </span>
                                <span className="text-[14px] font-bold text-primary">
                                  {hasGoals 
                                    ? (yrGoalsSip > 0 ? `₹${Number(yrGoalsSip).toLocaleString('en-IN')}/mo` : fmtLakhs(avail)) 
                                    : (hasInflows ? `+${fmtLakhs(item.total_lumpsum_inflows)}` : fmtLakhs(avail))}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* AI Strategy Advice Note */}
                          <div className="text-[11px] bg-primary/5 border border-primary/15 p-2.5 rounded-xl text-on-surface-variant flex items-start gap-2">
                            <span className="material-symbols-outlined text-primary text-[16px] flex-shrink-0 mt-0.5">tips_and_updates</span>
                            <span className="leading-snug">{adviceText}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
            {/* Wealth Compounding Interactive Area Chart Card (Shadcn Recharts) */}
            <div className="glass-card rounded-3xl p-6 md:p-8 border border-outline-variant shadow-xl">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[24px]">trending_up</span>
                    <h3 className="text-[20px] font-bold text-on-surface">Area Chart - Interactive Compounding Trajectory</h3>
                  </div>
                  <p className="text-[13px] text-on-surface-variant mt-1">
                    Showing total projected wealth vs out-of-pocket deposits of <strong>{fmt(gcm)}/month</strong> at <strong>{fmtPct(returnRate)}</strong> annual return.
                  </p>
                </div>

                {/* Filter & Stat Pills */}
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={chartTimeRange}
                    onChange={(e) => setChartTimeRange(e.target.value)}
                    className="bg-surface-container-high border border-outline-variant text-[13px] text-on-surface font-semibold px-3.5 py-2 rounded-xl outline-none focus:border-primary transition-all cursor-pointer shadow-xs"
                    aria-label="Select Time Range"
                  >
                    <option value="full">Full Horizon (Up to Age 75)</option>
                    <option value="10y">Next 10 Years</option>
                    <option value="5y">Next 5 Years</option>
                  </select>

                  <div className="px-3.5 py-1.5 bg-primary/10 border border-primary/30 rounded-2xl text-[12px]">
                    <span className="text-on-surface-variant block text-[10px] uppercase font-bold">Projected Milestone Wealth</span>
                    <span className="font-bold text-primary text-[14px]">{fmtLakhs(filteredGrowthData[filteredGrowthData.length - 1]?.Portfolio)}</span>
                  </div>
                  <div className="px-3.5 py-1.5 bg-surface-container-high/60 border border-outline-variant/30 rounded-2xl text-[12px]">
                    <span className="text-on-surface-variant block text-[10px] uppercase font-bold">Interest Profit</span>
                    <span className="font-bold text-[#f4c430] text-[14px]">+{fmtLakhs(filteredGrowthData[filteredGrowthData.length - 1]?.Gain)}</span>
                  </div>
                </div>
              </div>

              {/* Chart Legend */}
              <div className="flex flex-wrap items-center gap-6 mb-4 text-[12px] font-semibold bg-background/50 p-3 rounded-2xl border border-outline-variant/20">
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-sm border" style={{ backgroundColor: 'var(--chart-1)', borderColor: 'var(--chart-1)' }} />
                  <span>Total Portfolio Wealth (var(--chart-1))</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-sm border" style={{ backgroundColor: 'var(--chart-2)', borderColor: 'var(--chart-2)' }} />
                  <span>Money You Invested (var(--chart-2))</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-sm border border-dashed border-[#f4c430]" style={{ backgroundColor: 'rgba(244, 196, 48, 0.2)' }} />
                  <span>Inflation Goal Target</span>
                </div>
              </div>

              {/* Recharts Area Chart */}
              <div className="w-full h-[340px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={filteredGrowthData} margin={{ top: 15, right: 25, left: 10, bottom: 5 }}>
                    <defs>
                      <linearGradient id="fillPortfolio" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.1} />
                      </linearGradient>
                      <linearGradient id="fillInvested" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--chart-2)" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0.1} />
                      </linearGradient>
                      <linearGradient id="fillTarget" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f4c430" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#f4c430" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.3} />
                    <XAxis
                      dataKey="fullYear"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      minTickGap={32}
                      stroke="#879392"
                      fontSize={12}
                    />
                    <YAxis stroke="#879392" fontSize={12} tickLine={false} tickFormatter={(v) => fmtLakhs(v)} />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Area
                      dataKey="Target"
                      type="monotone"
                      fill="url(#fillTarget)"
                      stroke="#f4c430"
                      strokeDasharray="5 5"
                      strokeWidth={2}
                      name="Inflation Goal Target"
                    />
                    <Area
                      dataKey="Invested"
                      type="natural"
                      fill="url(#fillInvested)"
                      stroke="var(--chart-2)"
                      strokeWidth={2.5}
                      stackId="a"
                      name="Money Invested"
                    />
                    <Area
                      dataKey="Portfolio"
                      type="natural"
                      fill="url(#fillPortfolio)"
                      stroke="var(--chart-1)"
                      strokeWidth={3}
                      stackId="a"
                      name="Total Portfolio Wealth"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Plain-English Explanation Guide Box */}
              <div className="mt-6 p-4 bg-surface-container-high/40 rounded-2xl border border-outline-variant/30 flex items-start gap-3 text-[12px] text-on-surface-variant leading-relaxed">
                <span className="material-symbols-outlined text-primary text-[22px] flex-shrink-0 mt-0.5">lightbulb</span>
                <div>
                  <h4 className="font-bold text-on-surface text-[13px] mb-1">How to Read This Interactive Compounding Area Chart:</h4>
                  <ul className="space-y-1 list-disc pl-4">
                    <li><strong>Upper Area (<span style={{color: 'var(--chart-1)'}}>var(--chart-1)</span>)</strong> shows your total portfolio wealth expanding over time.</li>
                    <li><strong>Lower Area (<span style={{color: 'var(--chart-2)'}}>var(--chart-2)</span>)</strong> shows your cumulative out-of-pocket deposits.</li>
                    <li><strong>The Expansion Gap</strong> represents pure compound interest gains earned automatically!</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: YEAR-ON-YEAR FINANCIAL ROADMAP ──────── */}
        {activeTab === 'annual_report' && (
          <div className="glass-card rounded-3xl p-6 md:p-8 border border-outline-variant shadow-xl mb-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[24px]">table_view</span>
                  <h3 className="text-[20px] font-bold text-on-surface">Year-on-Year Financial Roadmap</h3>
                </div>
                <p className="text-[13px] text-on-surface-variant mt-1">
                  Comprehensive year-on-year institutional ledger detailing annual deposits, cumulative invested cash, compounded portfolio corpus, milestone goal outflows, and AI advisor action items.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-primary/10 border border-primary/30 rounded-full text-[11px] font-bold text-primary uppercase tracking-wider">
                  Year-on-Year Roadmap
                </span>
              </div>
            </div>

            {/* 15-Yr Ledger Table */}
            {full15YrLedger && full15YrLedger.length > 0 ? (
              <div className="overflow-x-auto mb-4">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant/40 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant bg-surface-container-high/30">
                      <th className="py-3.5 px-4 rounded-l-xl">Year & Age</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-right">Monthly SIP</th>
                      <th className="py-3.5 px-4 text-right">Annual Contribution</th>
                      <th className="py-3.5 px-4 text-right">Cumulative Cash Deposited</th>
                      <th className="py-3.5 px-4 text-right">Projected Portfolio</th>
                      <th className="py-3.5 px-4">Milestone Events</th>
                      <th className="py-3.5 px-4 rounded-r-xl">Annual AI Action Item</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/20 text-[12px]">
                    {full15YrLedger.map((row, idx) => {
                      const cYear = row.year;
                      const cAge = row.client_age || ((report.user_age || 30) + idx);
                      const isWorking = row.working_status === 'Active' || row.working_status === 'Active Salary' || (row.monthly_sip > 0);
                      const milestoneGoal = row.milestone_event || (
                        row.goals && row.goals.length > 0 
                          ? row.goals.map(g => `${g.goal_type} (${fmtLakhs(g.inflated_amount || g.today_amount)})`).join(', ')
                          : row.inflows && row.inflows.length > 0
                            ? row.inflows.map(inf => `+${fmtLakhs(inf.amount)} (${inf.description || 'Inflow'})`).join(', ')
                            : null
                      );

                      return (
                        <tr key={idx} className={`hover:bg-surface-container-high/30 transition-colors ${milestoneGoal ? 'bg-primary/5 font-semibold' : ''}`}>
                          <td className="py-3.5 px-4 font-bold text-primary whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span className="px-3 py-1 rounded-xl bg-primary/15 border border-primary/30 text-primary font-bold text-[13px] tracking-wide shadow-sm whitespace-nowrap">
                                {cYear}
                              </span>
                              <span className="text-[11px] text-on-surface-variant font-medium">(Age {cAge})</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <span className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap inline-flex items-center justify-center shadow-sm ${isWorking ? 'bg-primary/15 text-primary border border-primary/30' : 'bg-[#bac8dc]/15 text-[#bac8dc] border border-[#bac8dc]/30'}`}>
                              {row.working_status || (isWorking ? 'Active Salary' : 'Retired')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-on-surface">
                            {fmt(row.monthly_sip || (isWorking ? gcm : 0))}
                          </td>
                          <td className="py-3.5 px-4 text-right font-medium text-on-surface-variant">
                            {fmt(row.annual_deposit || ((row.monthly_sip || gcm) * 12))}
                          </td>
                          <td className="py-3.5 px-4 text-right font-semibold text-[#bac8dc]">
                            {fmtLakhs(row.cumulative_invested)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-primary text-[13px]">
                            {fmtLakhs(row.projected_portfolio_value)}
                          </td>
                          <td className="py-3.5 px-4">
                            {milestoneGoal ? (
                              <span className="px-2.5 py-1 rounded-lg bg-[#f4c430]/15 text-[#f4c430] border border-[#f4c430]/30 text-[11px] font-bold inline-flex items-center gap-1">
                                <span className="material-symbols-outlined text-[14px]">stars</span>
                                {milestoneGoal}
                              </span>
                            ) : (
                              <span className="text-on-surface-variant/40 italic text-[11px]">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-[11px] text-on-surface-variant max-w-xs leading-tight">
                            {row.annual_action || (
                              milestoneGoal
                                ? `🎯 Milestone: Execute ${milestoneGoal} matching and rebalance portfolio.`
                                : `📈 Compounding: Continue monthly SIP of ₹${gcm.toLocaleString('en-IN')}. Annual portfolio rebalancing.`
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        )}

        {/* ── TAB 3: DETAILED ANALYSIS (Asset Allocation, Direct Instruments & Full Synthesis) ──────── */}
        {activeTab === 'detailed_analysis' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">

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

                {/* NPS Withdrawal Strategy Badge */}
                {report.nps_treatment && (
                  <div className="mt-4 pt-4 border-t border-outline-variant/30">
                    {(() => {
                      const strat = report.nps_treatment.strategy || report.nps_withdrawal_strategy || 'default_60_40';
                      const cfg = {
                        default_60_40: {
                          icon: 'account_balance',
                          label: 'Strategy A — PFRDA Default',
                          sub: '60% tax-free lump sum + 40% mandatory annuity at retirement',
                          color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30',
                        },
                        defer_annuity_full: {
                          icon: 'trending_up',
                          label: 'Strategy B — Defer & Grow (Up to Age 75)',
                          sub: 'Full NPS corpus stays invested after retirement. No lump sum or annuity until needed.',
                          color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30',
                        },
                        full_annuity: {
                          icon: 'payments',
                          label: 'Strategy C — 100% Annuity Conversion',
                          sub: 'Entire corpus converts to guaranteed monthly pension. Maximum income, no lump sum.',
                          color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30',
                        },
                      };
                      const c = cfg[strat] || cfg['default_60_40'];
                      return (
                        <div className={`p-4 rounded-2xl border ${c.bg} ${c.border} flex items-start gap-3`}>
                          <span className={`material-symbols-outlined text-[22px] flex-shrink-0 ${c.color}`}>{c.icon}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <h4 className={`text-[13px] font-bold ${c.color}`}>NPS {c.label}</h4>
                            </div>
                            <p className="text-[11px] text-on-surface-variant leading-relaxed">{c.sub}</p>
                            {report.nps_treatment.rationale && (
                              <p className="text-[10px] text-on-surface-variant/70 mt-1.5 leading-relaxed">
                                {report.nps_treatment.rationale}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>

              {/* Suggested Instruments Breakdown */}
              <div className="xl:col-span-6 glass-card rounded-3xl p-6 md:p-8 border border-outline-variant shadow-xl">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[22px]">account_tree</span>
                    <h3 className="text-[20px] font-bold text-on-surface">Recommended Direct Instruments</h3>
                  </div>
                  <span className="text-[10px] text-on-surface-variant px-2 py-1 rounded-lg bg-surface-container border border-outline-variant/40">
                    Tap any instrument to view tax details
                  </span>
                </div>
                <div className="space-y-5">
                  <InstrumentCard instruments={report.equity_instruments} label="Equity SIP Instruments" color="#10b981" gcm={gcm} pct={report.equity_pct || 60} />
                  <InstrumentCard instruments={report.debt_instruments} label="Debt & Debt Mutual Funds" color="#06b6d4" gcm={gcm} pct={report.debt_pct || 30} />
                  <InstrumentCard instruments={report.gold_instruments} label="Gold / Sovereign Gold Bonds" color="#f59e0b" gcm={gcm} pct={report.gold_pct || 6} />
                  <InstrumentCard instruments={report.reit_instruments} label="Real Estate Investment Trusts" color="#a78bfa" gcm={gcm} pct={report.reit_pct || 4} />
                </div>
              </div>

            </div>

            {/* ── TAX SUMMARY PANEL ────────────────────────────────────────────── */}
            {report.tax_summary && (
              <TaxSummaryPanel taxSummary={report.tax_summary} />
            )}

            {/* ── SECTION 5: FULL AI ADVISORY TEXT REPORT ────────────────────────── */}
            <div className="glass-card rounded-3xl p-6 md:p-10 border border-outline-variant shadow-2xl mb-8">
              <div className="flex items-center justify-between border-b border-outline-variant/30 pb-5 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-[22px]">description</span>
                  </div>
                  <div>
                    <h3 className="text-[18px] font-bold text-on-surface">Full AI Agent Advisory Synthesis Report</h3>
                    <span className="text-[12px] text-primary">Comprehensive AI Strategy Blueprint</span>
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
                {renderMarkdownReport(report.final_report)}
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
