import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts';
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
        <div className="bg-[#071327]/95 border border-primary/40 p-4 rounded-2xl shadow-2xl backdrop-blur-xl max-w-xs text-[12px] space-y-2 text-on-surface">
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
                <span className="w-2 h-2 rounded-full bg-[#bac8dc]" /> Money You Deposited:
              </span>
              <span className="font-semibold text-on-surface">{fmtLakhs(invested)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-on-surface-variant flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#f4c430]" /> Pure Interest Earned:
              </span>
              <span className="font-bold text-[#f4c430]">+{fmtLakhs(gain)} (+{gainPct}%)</span>
            </div>
            <div className="flex justify-between items-center border-t border-outline-variant/30 pt-1.5">
              <span className="text-on-surface-variant">Target Needed:</span>
              <span className="font-bold text-on-surface">{fmtLakhs(target)}</span>
            </div>
          </div>
          <div className="mt-2 pt-1.5 border-t border-outline-variant/30 text-center">
            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${portfolio >= target ? 'bg-primary/20 text-primary' : 'bg-[#bac8dc]/20 text-[#bac8dc]'
              }`}>
              {portfolio >= target ? '✅ Fully Covers Target Goal' : `Funding Progress: ${((portfolio / target) * 100).toFixed(1)}%`}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  // Generate 15-Year Compounding Projection Trajectory for Recharts AreaChart
  const trajectoryYears = 15;
  const growthData = [];
  let currentCompounded = 0;
  let totalInvested = gcm * 6; // starting liquid cushion
  const monthlyRate = Math.pow(1 + returnRate, 1 / 12) - 1;

  for (let yr = 0; yr <= trajectoryYears; yr++) {
    if (yr === 0) {
      currentCompounded = gcm * 6;
      totalInvested = gcm * 6;
    } else {
      for (let m = 0; m < 12; m++) {
        currentCompounded = (currentCompounded + gcm) * (1 + monthlyRate);
        totalInvested += gcm;
      }
    }
    const targetCompounded = targetCorpus * Math.pow(1 + 0.06, yr - trajectoryYears);
    const wealthGain = Math.max(0, currentCompounded - totalInvested);

    growthData.push({
      year: `Yr ${yr}`,
      fullYear: 2026 + yr,
      Portfolio: Math.round(currentCompounded),
      Invested: Math.round(totalInvested),
      Gain: Math.round(wealthGain),
      Target: Math.round(targetCompounded),
    });
  }

  // Dynamic Calculation of Total Committed Goal SIPs from User's Actual Schedule
  const scheduleItems = report.yearly_cashflow_schedule || [];
  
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

  const totalCommittedGoalSip = scheduleItems.reduce((acc, item) => {
    const itemSip = item.individual_goals_sip_sum || item.monthly_sip_needed || 0;
    return acc + itemSip;
  }, 0);

  const unallocatedSurplus = Math.max(0, gcm - totalCommittedGoalSip);

  const goalSipSummaryText = allGoals.length > 0
    ? allGoals.slice(0, 2).map(g => `${g.goal_type} ${g.individual_sip_needed > 0 ? `(₹${Number(g.individual_sip_needed).toLocaleString('en-IN')}/mo)` : ''}`).join(' + ') + (allGoals.length > 2 ? ` + ${allGoals.length - 2} more` : '')
    : 'Allocated to target wealth goals';

  // Dynamic 15-Year Ledger from User's Actual Schedule and Inputs
  const full15YrLedger = (scheduleItems.length > 0 && scheduleItems[0]?.full_15yr_ledger)
    ? scheduleItems[0].full_15yr_ledger
    : growthData.slice(1).map((row, idx) => {
        const cYear = row.fullYear;
        const matchedSchedule = scheduleItems.find(s => s.year === cYear);
        const goalsInYear = matchedSchedule?.goals || [];
        const inflowsInYear = matchedSchedule?.lumpsum_inflows || [];
        const outflowSum = matchedSchedule?.total_inflated_required || goalsInYear.reduce((s, g) => s + (g.inflated_amount || 0), 0);
        const inflowSum = matchedSchedule?.total_lumpsum_inflows || inflowsInYear.reduce((s, inf) => s + (inf.amount || 0), 0);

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
        }

        return {
          year: cYear,
          timeline_years: idx,
          client_age: (report.user_age || 30) + idx,
          working_status: idx < 15 ? 'Active Salary' : 'Retired',
          monthly_sip: gcm,
          annual_deposit: gcm * 12,
          cumulative_invested: row.Invested,
          projected_portfolio_value: row.Portfolio,
          goal_outflow: outflowSum,
          lumpsum_inflow: inflowSum,
          milestone_event: eventLabel,
          annual_action: actionText,
        };
      });

  // Pie Chart Data for Asset Allocation
  const pieData = [
    { name: 'Equity', value: report.equity_pct, color: '#76d6d5', monthly: (gcm * report.equity_pct) / 100 },
    { name: 'Debt', value: report.debt_pct, color: '#bac8dc', monthly: (gcm * report.debt_pct) / 100 },
    { name: 'Gold', value: report.gold_pct, color: '#f4c430', monthly: (gcm * report.gold_pct) / 100 },
    { name: 'REITs', value: report.reit_pct, color: '#a78bfa', monthly: (gcm * report.reit_pct) / 100 },
  ].filter(item => item.value > 0);

  return (
    <div className="bg-background text-on-surface min-h-screen font-body-md overflow-x-hidden flex antialiased">

      {/* Full Sidebar Navigation */}
      <nav
        className={`hidden lg:flex flex-col fixed left-0 top-0 h-full w-64 bg-surface/90 backdrop-blur-2xl border-r border-outline-variant/30 shadow-2xl z-50 transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? '-translate-x-full opacity-0 pointer-events-none' : 'translate-x-0 opacity-100'
        }`}
      >
        {/* Brand Header */}
        <div className="px-5 py-5 border-b border-outline-variant/20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center shadow-inner">
              <span className="material-symbols-outlined text-primary text-[24px]">psychology</span>
            </div>
            <div>
              <h1 className="text-[17px] font-bold text-primary leading-tight">GoalWiser</h1>
              <span className="text-[10px] text-on-surface-variant font-semibold tracking-wider uppercase">Lakshya AI Wealth</span>
            </div>
          </div>
          <button
            onClick={() => setSidebarCollapsed(true)}
            className="p-1.5 rounded-xl hover:bg-surface-container-high border border-outline-variant/30 text-on-surface-variant hover:text-primary transition-all flex items-center justify-center cursor-pointer"
            title="Collapse Sidebar"
          >
            <span className="material-symbols-outlined text-[18px]">left_panel_close</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex-1 py-5 px-3 space-y-1.5">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/70">
            Strategy Reports
          </div>
          {[
            { id: 'summary', icon: 'dashboard', label: 'Detailed Summary', sub: 'Executive KPIs & Mix' },
            { id: 'annual_report', icon: 'table_view', label: '15-Yr Annual Report', sub: 'Yearly Goal Cashflows' },
            { id: 'detailed_analysis', icon: 'analytics', label: 'Detailed Analysis', sub: '8-Agent System Audit' },
          ].map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl transition-all duration-200 text-left cursor-pointer ${
                  isActive
                    ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20 scale-[1.02]'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-primary'
                }`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isActive ? 'bg-on-primary/20 text-on-primary' : 'bg-surface-container border border-outline-variant/30 text-primary'}`}>
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>{item.icon}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold leading-tight truncate">{item.label}</div>
                  <div className={`text-[10px] font-medium leading-tight truncate mt-0.5 ${isActive ? 'text-on-primary/80' : 'text-on-surface-variant/70'}`}>{item.sub}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Sidebar Footer: User Details & New Plan Button */}
        <div className="p-3 border-t border-outline-variant/20 space-y-2.5">
          {/* User mini profile card with sign out */}
          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-surface-container border border-outline-variant/30">
            <div className="w-8 h-8 rounded-full bg-primary text-on-primary font-bold text-xs flex items-center justify-center shadow-inner flex-shrink-0">
              {user?.full_name ? user.full_name.charAt(0).toUpperCase() : (user?.email ? user.email.charAt(0).toUpperCase() : 'A')}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-on-surface truncate">{user?.full_name || 'GoalWiser Investor'}</div>
              <div className="text-[10px] text-on-surface-variant truncate">{user?.email || 'adminuser@gmail.com'}</div>
            </div>
            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="p-1.5 rounded-xl hover:bg-error/10 text-on-surface-variant hover:text-error transition-colors cursor-pointer"
              title="Sign Out"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
            </button>
          </div>

          <button
            onClick={() => navigate('/questionnaire')}
            className="w-full py-2.5 rounded-xl btn-primary text-[12px] font-bold uppercase tracking-wider hover:shadow-lg transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add_circle</span>
            New Plan
          </button>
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
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-[#76d6d5] to-transparent" />
          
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
                    TARGET CAGR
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

            {/* ── 8 AI AGENT EXECUTIVE ANALYSIS ───────────────────────────── */}
            <div className="space-y-4 mb-8">
              <div className="flex items-center gap-2 mb-2">
                <span className="material-symbols-outlined text-primary text-[22px]">hub</span>
                <h3 className="text-[20px] font-bold text-on-surface">8 AI Agent Executive Analysis</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

                <div className="glass-card rounded-2xl p-6 border border-outline-variant/40 hover:border-primary/40 transition-all shadow-md">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="material-symbols-outlined text-primary text-[20px]">psychology</span>
                    <h4 className="text-[14px] font-bold text-on-surface">1. Risk Profiler</h4>
                  </div>
                  <p className="text-[20px] font-bold text-primary">{report.risk_profile}</p>
                  <p className="text-[12px] text-on-surface-variant mt-1">Calculated Score: {report.risk_score ? report.risk_score.toFixed(2) : '1.00'} / 5.0</p>
                </div>

                <div className="glass-card rounded-2xl p-6 border border-outline-variant/40 hover:border-primary/40 transition-all shadow-md">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="material-symbols-outlined text-primary text-[20px]">payments</span>
                    <h4 className="text-[14px] font-bold text-on-surface">2. Cashflow Surplus</h4>
                  </div>
                  <p className="text-[20px] font-bold text-primary">{fmt(gcm)}/mo</p>
                  <p className="text-[12px] text-on-surface-variant mt-1">Allocated to target goals</p>
                </div>

                <div className="glass-card rounded-2xl p-6 border border-outline-variant/40 hover:border-primary/40 transition-all shadow-md">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="material-symbols-outlined text-primary text-[20px]">account_balance</span>
                    <h4 className="text-[14px] font-bold text-on-surface">3. Retirement Cushion</h4>
                  </div>
                  <p className="text-[20px] font-bold text-primary capitalize">{report.retirement_cushion_strength || 'Moderate'}</p>
                  <p className="text-[12px] text-on-surface-variant mt-1">EPF / PPF / NPS compounding</p>
                </div>

                <div className="glass-card rounded-2xl p-6 border border-outline-variant/40 hover:border-primary/40 transition-all shadow-md">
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



            {/* ── SECTION 1: YEAR-BY-YEAR CASH FLOW & CAPITAL REQUIREMENT SCHEDULE ──────── */}
            <div className="glass-card rounded-3xl p-6 md:p-8 border border-outline-variant shadow-xl mb-8">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[24px]">calendar_month</span>
                    <h3 className="text-[20px] font-bold text-on-surface">Year-by-Year Financial Requirements & Cash Flow Schedule</h3>
                  </div>
                  <p className="text-[13px] text-on-surface-variant mt-1">
                    Chronological liquidity matching of client goals, inflation-adjusted outflows, and matched lumpsum inflows per target year.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 bg-primary/10 border border-primary/30 rounded-full text-[11px] font-bold text-primary uppercase tracking-wider">
                    6% Inflation Pegged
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

              {/* Schedule Table */}
              {report.yearly_cashflow_schedule && report.yearly_cashflow_schedule.length > 0 ? (
                <div className="overflow-x-auto mb-6">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-outline-variant/40 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/80">
                        <th className="py-4 px-6">TARGET YEAR</th>
                        <th className="py-4 px-6">GOAL</th>
                        <th className="py-4 px-6 text-right">TARGET NEEDED</th>
                        <th className="py-4 px-6 text-right">AVAILABLE</th>
                        <th className="py-4 px-6 text-center">COVERAGE</th>
                        <th className="py-4 px-6 text-center">STATUS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/20 text-[14px]">
                      {report.yearly_cashflow_schedule.map((item, idx) => {
                        const hasGoals = item.goals && item.goals.length > 0;
                        const hasInflows = item.lumpsum_inflows && item.lumpsum_inflows.length > 0;
                        const isShortfall = item.cash_status === 'Shortfall';
                        const avail = item.total_available_funds !== undefined ? item.total_available_funds : ((item.total_lumpsum_inflows || 0) + (item.total_existing_savings || 0));
                        const covPct = item.coverage_pct !== undefined ? item.coverage_pct : (item.total_inflated_required > 0 ? Math.min(100, Math.round((avail / item.total_inflated_required) * 100)) : 100);
                        
                        // Goal title
                        let goalName = "General Milestone";
                        if (hasGoals) {
                          goalName = item.goals.map(g => g.goal_type).join(', ');
                        } else if (hasInflows) {
                          goalName = item.lumpsum_inflows[0].description || "Lumpsum Inflow Buffer";
                        }

                        // Target Needed text
                        const targetNeededText = hasGoals ? fmtLakhs(item.total_inflated_required) : "—";
                        
                        // Available text
                        const availableText = hasGoals 
                          ? fmtLakhs(avail) 
                          : (hasInflows ? `+${fmtLakhs(item.total_lumpsum_inflows)}` : fmtLakhs(avail));

                        // Coverage text
                        const coverageText = hasGoals ? `${covPct}%` : "—";

                        // Status Badge styling
                        let statusLabel = "Feasible";
                        let statusStyle = "bg-[#e6f4ea] text-[#137333] dark:bg-primary/20 dark:text-primary";
                        
                        if (!hasGoals && hasInflows) {
                          statusLabel = "On Track";
                          statusStyle = "bg-[#e0f2f1] text-[#00695c] dark:bg-primary/20 dark:text-primary";
                        } else if (isShortfall || covPct < 100) {
                          statusLabel = "Needs Adjustment";
                          statusStyle = "bg-[#fef7e0] text-[#b06000] dark:bg-[#f4c430]/20 dark:text-[#f4c430]";
                        } else {
                          statusLabel = "Feasible";
                          statusStyle = "bg-[#e6f4ea] text-[#137333] dark:bg-primary/20 dark:text-primary";
                        }

                        return (
                          <tr key={idx} className="hover:bg-surface-container-high/40 transition-colors">
                            <td className="py-5 px-6 font-extrabold text-[16px] text-on-surface whitespace-nowrap">
                              {item.year}
                            </td>
                            <td className="py-5 px-6 font-semibold text-[14px] text-on-surface">
                              {goalName}
                            </td>
                            <td className="py-5 px-6 text-right font-medium text-[14px] text-on-surface-variant">
                              {targetNeededText}
                            </td>
                            <td className="py-5 px-6 text-right font-medium text-[14px] text-on-surface-variant">
                              {availableText}
                            </td>
                            <td className="py-5 px-6 text-center font-bold text-[14px] text-on-surface">
                              {coverageText}
                            </td>
                            <td className="py-5 px-6 text-center">
                              <span className={`px-4 py-1 rounded-full text-[12px] font-bold tracking-wide inline-flex items-center justify-center ${statusStyle}`}>
                                {statusLabel}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-6 bg-surface-container-high/30 rounded-2xl border border-outline-variant/30 text-center">
                  <p className="text-on-surface-variant text-[13px]">No multi-year schedule available for the current inputs.</p>
                </div>
              )}

              {/* Detailed Year-by-Year Feasibility & Breakdown Cards */}
              <div className="mt-6 pt-6 border-t border-outline-variant/30 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {report.yearly_cashflow_schedule && report.yearly_cashflow_schedule.map((item, idx) => {
                  const avail = item.total_available_funds !== undefined ? item.total_available_funds : ((item.total_lumpsum_inflows || 0) + (item.total_existing_savings || 0));
                  const covPct = item.coverage_pct !== undefined ? item.coverage_pct : (item.total_inflated_required > 0 ? Math.min(100, Math.round((avail / item.total_inflated_required) * 100)) : 100);

                  return (
                    <div key={idx} className="p-4 bg-surface-container-high/40 rounded-2xl border border-outline-variant/30 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-bold text-primary uppercase tracking-wider">Year {item.year} Roadmap</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.cash_status === 'Surplus' ? 'bg-primary/20 text-primary' : 'bg-error/20 text-error'}`}>
                          {item.cash_status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] bg-background/50 p-2.5 rounded-xl border border-outline-variant/20">
                        <div>
                          <span className="text-on-surface-variant font-medium block">Money Needed:</span>
                          <span className="font-bold text-on-surface text-[12px]">{fmt(item.total_inflated_required)}</span>
                        </div>
                        <div>
                          <span className="text-on-surface-variant font-medium block">Money Available:</span>
                          <span className="font-bold text-primary text-[12px]">{fmt(avail)}</span>
                        </div>
                        <div>
                          <span className="text-on-surface-variant font-medium block">Coverage:</span>
                          <span className="font-bold text-on-surface text-[12px]">{covPct}%</span>
                        </div>
                        <div>
                          <span className="text-on-surface-variant font-medium block">Net Shortfall:</span>
                          <span className="font-bold text-error text-[12px]">{fmt(item.net_capital_needed)}</span>
                        </div>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold text-primary block mb-0.5">Is it possible to reach goal?</span>
                        <p className="text-[12px] text-on-surface font-semibold">
                          {item.feasibility_verdict || (item.cash_status === 'Surplus' ? '✅ 100% Feasible (Fully Covered)' : '⚠️ Feasible via Monthly SIP')}
                        </p>
                      </div>

                      {item.cascade_advice && (
                        <div className="text-[11px] bg-primary/10 border border-primary/20 p-2 rounded-xl text-primary font-medium flex items-start gap-1.5">
                          <span className="material-symbols-outlined text-[16px] flex-shrink-0 mt-0.5">trending_up</span>
                          <span>{item.cascade_advice}</span>
                        </div>
                      )}

                      {item.early_retire_audit && (
                        <div className="text-[11px] bg-surface-container-high/60 border border-outline-variant/30 p-2 rounded-xl text-on-surface-variant flex items-start gap-1.5">
                          <span className="material-symbols-outlined text-[16px] flex-shrink-0 mt-0.5">warning</span>
                          <span>{item.early_retire_audit}</span>
                        </div>
                      )}

                      <p className="text-[11px] text-on-surface-variant leading-relaxed border-t border-outline-variant/20 pt-2">
                        {item.cash_status === 'Surplus'
                          ? `Lumpsum inflows in ${item.year} exceed target outflows by ${fmtLakhs(item.net_surplus_or_deficit)}. Reinvest surplus into long-term equity goals.`
                          : item.cash_status === 'Shortfall'
                            ? `Shortfall of ${fmtLakhs(item.net_capital_needed)} in ${item.year}. ${item.monthly_sip_needed ? `Start a ₹${Number(item.monthly_sip_needed).toLocaleString('en-IN')}/mo SIP.` : 'Allocate monthly surplus or explore education loan options.'}`
                            : `Capital requirement in ${item.year} is fully balanced.`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
            {/* Wealth Compounding Interactive Graph Card (Detailed Summary Tab) */}
            <div className="glass-card rounded-3xl p-6 md:p-8 border border-outline-variant shadow-xl">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[24px]">trending_up</span>
                    <h3 className="text-[20px] font-bold text-on-surface">15-Year Wealth Compounding Trajectory</h3>
                  </div>
                  <p className="text-[13px] text-on-surface-variant mt-1">
                    How your monthly deposit of <strong>{fmt(gcm)}/month</strong> grows at <strong>{fmtPct(returnRate)}</strong> annual return vs your inflation-adjusted targets.
                  </p>
                </div>

                {/* Milestone Stat Pills */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="px-3.5 py-1.5 bg-primary/10 border border-primary/30 rounded-2xl text-[12px]">
                    <span className="text-on-surface-variant block text-[10px] uppercase font-bold">15-Yr Projected Wealth</span>
                    <span className="font-bold text-primary text-[14px]">{fmtLakhs(growthData[15]?.Portfolio)}</span>
                  </div>
                  <div className="px-3.5 py-1.5 bg-surface-container-high/60 border border-outline-variant/30 rounded-2xl text-[12px]">
                    <span className="text-on-surface-variant block text-[10px] uppercase font-bold">Interest Earned</span>
                    <span className="font-bold text-[#f4c430] text-[14px]">+{fmtLakhs(growthData[15]?.Gain)}</span>
                  </div>
                </div>
              </div>

              {/* Chart Legend */}
              <div className="flex flex-wrap items-center gap-6 mb-4 text-[12px] font-semibold bg-background/50 p-3 rounded-2xl border border-outline-variant/20">
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-sm bg-primary border border-primary" />
                  <span>Total Portfolio Wealth (Green Gradient Area)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3 rounded-sm bg-[#bac8dc] border border-[#bac8dc]" />
                  <span>Money You Invested (Out-of-Pocket Line)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-0.5 border-b-2 border-dashed border-[#f4c430]" />
                  <span>Goal Target Needed (Inflation Pegged)</span>
                </div>
              </div>

              {/* Recharts Area Chart */}
              <div className="w-full h-[360px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={growthData} margin={{ top: 15, right: 25, left: 10, bottom: 5 }}>
                    <defs>
                      <linearGradient id="portfolioGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#76d6d5" stopOpacity={0.6} />
                        <stop offset="95%" stopColor="#76d6d5" stopOpacity={0.05} />
                      </linearGradient>
                      <linearGradient id="targetGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f4c430" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#f4c430" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="year" stroke="#879392" fontSize={12} tickLine={false} />
                    <YAxis stroke="#879392" fontSize={12} tickLine={false} tickFormatter={(v) => fmtLakhs(v)} />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Area type="monotone" dataKey="Target" stroke="#f4c430" strokeDasharray="5 5" fillOpacity={1} fill="url(#targetGrad)" strokeWidth={2} name="Inflation Goal Target" />
                    <Area type="monotone" dataKey="Invested" stroke="#bac8dc" strokeDasharray="3 3" fillOpacity={0} strokeWidth={2} name="Money Invested" />
                    <Area type="monotone" dataKey="Portfolio" stroke="#76d6d5" fillOpacity={1} fill="url(#portfolioGrad)" strokeWidth={3.5} name="Total Portfolio" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Plain-English Explanation Guide Box */}
              <div className="mt-6 p-4 bg-surface-container-high/40 rounded-2xl border border-outline-variant/30 flex items-start gap-3 text-[12px] text-on-surface-variant leading-relaxed">
                <span className="material-symbols-outlined text-primary text-[22px] flex-shrink-0 mt-0.5">lightbulb</span>
                <div>
                  <h4 className="font-bold text-on-surface text-[13px] mb-1">How to Read This Compounding Trajectory:</h4>
                  <ul className="space-y-1 list-disc pl-4">
                    <li><strong>Green Gradient Area</strong> shows your total portfolio value expanding as compound interest accelerates year over year.</li>
                    <li><strong>Dashed Gray Line</strong> shows the actual out-of-pocket money you deposited ({fmt(gcm)}/mo).</li>
                    <li><strong>The Gap Between Gray & Green</strong> represents pure compound interest profit — money earned without you working for it!</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: 15-YEAR CONSECUTIVE FINANCIAL AUDIT REPORT & ROADMAP ──────── */}
        {activeTab === 'annual_report' && (
          <div className="glass-card rounded-3xl p-6 md:p-8 border border-outline-variant shadow-xl mb-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[24px]">table_view</span>
                  <h3 className="text-[20px] font-bold text-on-surface">15-Year Consecutive Financial Audit Report (2026 – 2040)</h3>
                </div>
                <p className="text-[13px] text-on-surface-variant mt-1">
                  Complete year-by-year 15-calendar-year institutional ledger detailing annual deposits, cumulative invested cash, compounded portfolio corpus, milestone goal outflows, and AI advisor action items.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-primary/10 border border-primary/30 rounded-full text-[11px] font-bold text-primary uppercase tracking-wider">
                  Full 15-Yr Roadmap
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
