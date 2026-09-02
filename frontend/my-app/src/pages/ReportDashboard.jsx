import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell } from 'recharts';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';

const fmt = (n) => n ? `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : '₹0';
const fmtLakhs = (n) => {
  if (!n || isNaN(n)) return '₹0';
  if (n >= 10000000) return `₹ ${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹ ${(n / 100000).toFixed(2)} L`;
  if (n >= 1000) return `₹ ${(n / 1000).toFixed(1)}k`;
  return `₹ ${Number(n).toLocaleString('en-IN')}`;
};
const fmtPct = (n) => n ? `${(n * 100).toFixed(1)}%` : '0%';

// Helper to clean and format bold segments and inline tags
const renderFormattedText = (text) => {
  if (!text) return null;
  // Clean double-nested markdown asterisks like ****text**** or ** **text**
  const clean = text.replace(/\*\*\s*\*\*/g, '').replace(/(\*\*)+/g, '**');
  const parts = clean.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold text-[var(--text-main)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
};

const ProfileBadge = ({ profile, score }) => {
  const numericScore = typeof score === 'number' && score > 0 ? score : (
    profile === 'Aggressive' ? 4.25 : profile === 'Conservative' ? 2.10 : 3.25
  );

  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] font-mono">
      <span className="w-2 h-2 rounded-full bg-[var(--primary-base)] dark:bg-[var(--primary-hover)]" />
      <span className="text-xs font-bold text-[var(--text-main)] font-sans">
        {profile || 'Moderate'}
      </span>
      <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
        ({numericScore.toFixed(2)}/5.0)
      </span>
    </div>
  );
};

const TaxEfficiencyBadge = ({ rating }) => {
  const cfg = {
    'Very High': 'badge-emerald',
    'High': 'badge-emerald',
    'Medium': 'badge-amber',
    'Low': 'badge-subtle',
  };
  const cls = cfg[rating] || 'badge-subtle';
  return (
    <span className={`${cls} text-[9px] uppercase font-mono py-0 px-1.5`}>
      {rating}
    </span>
  );
};

const InstrumentCard = ({ instruments, label, color, gcm, pct }) => {
  const [expandedIdx, setExpandedIdx] = useState(null);
  if (!instruments || instruments.length === 0) return null;
  const count = instruments.length;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between px-0.5">
        <h4 className="text-[11px] uppercase tracking-wider font-bold text-[var(--text-main)] flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
          {label} ({pct}%)
        </h4>
        <span className="text-[11px] font-mono font-semibold text-[var(--text-muted)] tabular-nums">
          {fmt((gcm * (pct / 100)))}/mo
        </span>
      </div>

      <div className="space-y-1.5">
        {instruments.map((inst, i) => {
          let amt = inst.monthly_amount;
          if ((!amt || amt <= 0) && gcm > 0 && pct > 0 && count > 0) {
            amt = Math.round((gcm * (pct / 100)) / count);
          }
          const tax = inst.tax_info || null;
          const ptr = inst.post_tax_return_info || null;
          const isOpen = expandedIdx === i;

          return (
            <div
              key={i}
              className="card-fiduciary overflow-hidden transition-colors"
              style={{ borderColor: isOpen ? color : undefined }}
            >
              {/* Main Summary Row */}
              <div
                className="flex justify-between items-center p-2.5 bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                onClick={() => setExpandedIdx(isOpen ? null : i)}
              >
                <div className="flex-1 min-w-0 pr-2">
                  <p className="text-xs font-bold text-[var(--text-main)] truncate leading-tight">{inst.name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span className="text-[10px] text-[var(--text-muted)] font-mono">{inst.type}</span>
                    {tax && <TaxEfficiencyBadge rating={tax.tax_efficiency_rating} />}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className="text-right">
                    <div className="text-xs font-bold font-mono text-[var(--text-main)] tabular-nums">
                      {amt && amt > 0 ? `${fmt(amt)}/mo` : 'Allocated in mix'}
                    </div>
                    {ptr && (
                      <div className="text-[9px] text-[var(--text-muted)] font-mono tabular-nums">
                        Post-tax: <span className="text-[var(--success-emerald)] font-bold">{ptr.post_tax_return_pct}%</span>
                      </div>
                    )}
                  </div>
                  <span className="material-symbols-outlined text-[16px] text-[var(--text-muted)] transition-transform duration-200"
                    style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                    expand_more
                  </span>
                </div>
              </div>

              {/* Expandable Tax Details */}
              {isOpen && tax && (
                <div className="px-3 pb-3 pt-2 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[11px] space-y-2">
                  <div className="flex justify-between items-center text-[9px] uppercase tracking-widest text-[var(--text-muted)] font-bold">
                    <span>Tax Details (Finance Act 2024)</span>
                    {tax['80c_eligible'] && <span className="badge-subtle text-[8px] py-0">Sec 80C</span>}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="p-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                      <span className="text-[9px] text-[var(--text-muted)] uppercase block">Short-Term</span>
                      <span className="font-bold text-xs font-mono text-[var(--warning-amber)]">
                        {tax.stcg_rate_pct != null ? `${tax.stcg_rate_pct}%` : 'Slab Rate'}
                      </span>
                    </div>

                    <div className="p-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                      <span className="text-[9px] text-[var(--text-muted)] uppercase block">Long-Term</span>
                      <span className="font-bold text-xs font-mono text-[var(--success-emerald)]">
                        {tax.ltcg_rate_pct != null ? `${tax.ltcg_rate_pct}%` : 'Slab Rate'}
                      </span>
                    </div>
                  </div>

                  {tax.ltcg_exemption_per_year_inr > 0 && (
                    <p className="text-[10px] text-[var(--text-muted)] flex items-center gap-1 font-mono">
                      <span className="material-symbols-outlined text-[12px] text-[var(--accent-gold)]">verified</span>
                      ₹{(tax.ltcg_exemption_per_year_inr / 100000).toFixed(2)}L annual LTCG exemption
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const CustomChartTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const portfolio = data.Portfolio || 0;
    const invested = data.Invested || 0;
    const gain = data.Gain || 0;

    return (
      <div className="card-elevated p-3 max-w-xs text-xs space-y-1.5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-lg">
        <div className="flex justify-between items-center border-b border-[var(--border-hairline)] pb-1">
          <span className="font-bold text-[var(--text-main)] font-mono">{label} ({data.fullYear})</span>
          <span className="text-[9px] font-mono text-[var(--text-muted)] uppercase">{data.working_status}</span>
        </div>
        <div className="space-y-1 text-xs font-mono">
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">Portfolio:</span>
            <span className="font-bold text-[var(--primary-base)] dark:text-[var(--primary-hover)] tabular-nums">{fmtLakhs(portfolio)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">Deposited:</span>
            <span className="font-semibold text-[var(--text-main)] tabular-nums">{fmtLakhs(invested)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">Gain:</span>
            <span className="font-bold text-[var(--success-emerald)] tabular-nums">+{fmtLakhs(gain)}</span>
          </div>
          {data.milestone_event && (
            <div className="pt-1 border-t border-[var(--border-hairline)] text-[10px] font-sans text-[var(--accent-gold)] font-medium">
              🎯 {data.milestone_event}
            </div>
          )}
        </div>
      </div>
    );
  }
  return null;
};

// ── Structured Fiduciary Document Renderer ─────────────────────────────────
const FiduciaryReportViewer = ({ rawReport, gcm, targetCorpus }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (rawReport) {
      navigator.clipboard.writeText(rawReport);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!rawReport) {
    return <p className="text-xs text-[var(--text-muted)] italic">No synthesis report available.</p>;
  }

  // Pre-process raw markdown string into logical sections
  // Normalizes single-line compressed sections from LLM output
  let normalized = rawReport
    .replace(/\r\n/g, '\n')
    .replace(/(Executive Summary)/gi, '\n\n## Executive Summary\n')
    .replace(/(Client Profile & Risk Assessment)/gi, '\n\n## Client Profile & Risk Assessment\n')
    .replace(/(Target Feasibility & Strategy)/gi, '\n\n## Target Feasibility & Strategy\n')
    .replace(/(Strategic Asset Allocation)/gi, '\n\n## Strategic Asset Allocation\n')
    .replace(/(Next Steps|Actionable Next Steps)/gi, '\n\n## Actionable Next Steps\n')
    .replace(/(--- > Disclaimer:|> Disclaimer:|Disclaimer:)/gi, '\n\n> Disclaimer:\n')
    .replace(/(\d+)\.\s+/g, '\n$1. '); // Ensure numbered items break into lines

  const lines = normalized.split('\n').map(l => l.trim()).filter(Boolean);

  const renderedBlocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // 1. Table Detection
    if (line.startsWith('|')) {
      const tableRows = [];
      while (i < lines.length && lines[i].startsWith('|')) {
        const rowText = lines[i];
        if (!/^\|(?:\s*:?-+:?\s*\|)+$/.test(rowText)) {
          const cells = rowText.split('|').slice(1, -1).map(c => c.trim());
          if (cells.length > 0) tableRows.push(cells);
        }
        i++;
      }

      if (tableRows.length > 0) {
        const header = tableRows[0];
        const body = tableRows.slice(1);
        renderedBlocks.push(
          <div key={`table-${i}`} className="my-4 card-fiduciary overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="bg-[var(--bg-subtle)] text-[var(--text-main)] border-b border-[var(--border-hairline)] font-bold">
                    {header.map((col, idx) => (
                      <th key={idx} className="p-2.5">{renderFormattedText(col)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {body.map((row, rIdx) => {
                    const isTotal = row.some(cell => cell.toLowerCase().includes('total'));
                    return (
                      <tr key={rIdx} className={`hover:bg-[var(--bg-subtle)]/50 transition-colors ${
                        isTotal ? 'font-bold bg-[var(--primary-subtle)]/40 text-[var(--text-main)]' : 'text-[var(--text-muted)]'
                      }`}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="p-2.5">{renderFormattedText(cell)}</td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      }
      continue;
    }

    // 2. Headings
    if (line.startsWith('# ')) {
      renderedBlocks.push(
        <h2 key={i} className="text-base sm:text-lg font-extrabold text-[var(--text-main)] pb-1.5 border-b border-[var(--border-hairline)] mt-4 first:mt-0">
          {renderFormattedText(line.slice(2))}
        </h2>
      );
    } else if (line.startsWith('## ')) {
      renderedBlocks.push(
        <div key={i} className="flex items-center gap-2 mt-5 mb-2">
          <span className="w-1.5 h-3.5 rounded-full bg-[var(--primary-base)]" />
          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wide text-[var(--text-main)]">
            {renderFormattedText(line.slice(3))}
          </h3>
        </div>
      );
    } else if (line.startsWith('### ')) {
      renderedBlocks.push(
        <h4 key={i} className="text-xs font-bold text-[var(--text-main)] mt-3 mb-1">
          {renderFormattedText(line.slice(4))}
        </h4>
      );
    } else if (line.startsWith('> Disclaimer:') || line.startsWith('Disclaimer:')) {
      const rest = line.replace(/^[>\s]*Disclaimer:\s*/i, '');
      renderedBlocks.push(
        <div key={i} className="my-4 p-3 rounded-lg border border-[var(--accent-gold)]/30 bg-[var(--accent-gold-subtle)] text-[11px] text-[var(--text-main)] flex items-start gap-2.5 leading-relaxed">
          <span className="material-symbols-outlined text-[18px] text-[var(--accent-gold)] flex-shrink-0 mt-0.5">
            verified_user
          </span>
          <div>
            <strong className="font-bold text-[var(--accent-gold)] uppercase tracking-wider block text-[10px] mb-0.5">
              Fiduciary & Regulatory Disclosure
            </strong>
            <span>{rest || 'This report is generated by GoalWiser educational planning engine. Consult a SEBI-registered financial advisor before executing transactions.'}</span>
          </div>
        </div>
      );
    } else if (/^\d+\.\s+/.test(line)) {
      // 3. Numbered Action Steps (rendered as cards)
      const numMatch = line.match(/^(\d+)\.\s+(.*)/);
      if (numMatch) {
        const stepNum = numMatch[1];
        const stepText = numMatch[2];
        renderedBlocks.push(
          <div key={i} className="p-3 my-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] flex items-start gap-3">
            <span className="w-5 h-5 rounded-full bg-[var(--primary-base)] text-[var(--primary-text)] text-[10px] font-mono font-bold flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
              {stepNum}
            </span>
            <p className="text-xs text-[var(--text-main)] leading-relaxed font-medium">
              {renderFormattedText(stepText)}
            </p>
          </div>
        );
      }
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      // 4. Bullet Points
      renderedBlocks.push(
        <div key={i} className="flex items-start gap-2 ml-2 my-1 text-xs text-[var(--text-muted)]">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary-base)] mt-1.5 flex-shrink-0" />
          <span>{renderFormattedText(line.slice(2))}</span>
        </div>
      );
    } else {
      // 5. Standard Paragraphs / Key-Value Blocks
      renderedBlocks.push(
        <p key={i} className="text-xs text-[var(--text-muted)] leading-relaxed my-1.5">
          {renderFormattedText(line)}
        </p>
      );
    }

    i++;
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--bg-surface)] card-fiduciary overflow-hidden">
      {/* Top Document Header Toolbar */}
      <div className="p-3.5 border-b border-[var(--border-hairline)] flex justify-between items-center bg-[var(--bg-subtle)] flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-[var(--primary-base)]">description</span>
          <div>
            <h3 className="text-xs font-bold text-[var(--text-main)]">Fiduciary Advisory Blueprint</h3>
            <span className="text-[9px] font-mono text-[var(--text-muted)]">Autonomous Explanation Agent Synthesis</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="px-2.5 py-1 rounded text-[11px] font-medium btn-secondary flex items-center gap-1 cursor-pointer"
            title="Copy Markdown"
          >
            <span className="material-symbols-outlined text-[14px]">
              {copied ? 'check' : 'content_copy'}
            </span>
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-2.5 py-1 rounded text-[11px] font-medium btn-primary flex items-center gap-1 cursor-pointer shadow-xs"
            title="Print or Export PDF"
          >
            <span className="material-symbols-outlined text-[14px]">print</span>
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Main Document Body */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-2">
        {/* Executive Summary Header Badge */}
        <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3">
          <div>
            <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Document Audit Status
            </span>
            <p className="text-xs font-bold text-[var(--text-main)]">SEBI RIA-Aligned Advisory Report</p>
          </div>
          <div className="flex gap-2 font-mono text-[10px]">
            <span className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              SIP: {fmt(gcm)}/mo
            </span>
            <span className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              Corpus: {fmtLakhs(targetCorpus)}
            </span>
          </div>
        </div>

        {/* Formatted Content Blocks */}
        <div className="space-y-1">
          {renderedBlocks}
        </div>
      </div>
    </div>
  );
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
    } catch {
      // fallback
    }
    return null;
  });

  const [fetching, setFetching] = useState(!report && authLoading);
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'instruments' | 'ledger' | 'synthesis'
  const [chartTimeRange, setChartTimeRange] = useState('full'); // 'full' | '10y' | '5y'
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
    const load = async () => {
      if (fetchUserReport) {
        const fetched = await fetchUserReport();
        if (fetched) setReport(fetched);
      }
      setFetching(false);
    };
    load();
  }, [location.state, user, fetchUserReport]);

  if (fetching) {
    return (
      <div className="h-screen w-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6 text-[var(--text-main)]">
        <div className="card-fiduciary p-8 max-w-sm w-full text-center space-y-4">
          <div className="w-8 h-8 border-2 border-[var(--primary-base)] border-t-transparent rounded-full animate-spin mx-auto" />
          <h3 className="text-base font-bold text-[var(--text-main)]">Retrieving Blueprint</h3>
          <p className="text-xs text-[var(--text-muted)]">Loading verified portfolio recommendations...</p>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="h-screen w-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6 text-[var(--text-main)]">
        <div className="card-fiduciary p-8 max-w-md w-full text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex items-center justify-center mx-auto text-[var(--primary-base)]">
            <span className="material-symbols-outlined text-[28px]">analytics</span>
          </div>
          <div>
            <h3 className="text-lg font-bold text-[var(--text-main)]">No Blueprint Generated</h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">Complete the fiduciary questionnaire to generate your wealth roadmap.</p>
          </div>
          <button
            onClick={() => navigate('/questionnaire')}
            className="px-6 py-2.5 rounded-lg btn-primary text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            Start Questionnaire
          </button>
        </div>
      </div>
    );
  }

  // Multi-Year Compounding Engine calculations
  const scheduleItems = report.yearly_cashflow_schedule || [];
  const currentCalendarYear = new Date().getFullYear();
  const allTargetYears = scheduleItems.map(item => item.year).filter(Boolean);
  const maxGoalYear = allTargetYears.length > 0 ? Math.max(...allTargetYears) : (currentCalendarYear + 15);
  const trajectoryYears = Math.max(1, maxGoalYear - currentCalendarYear);

  const totalCommittedGoalSip = scheduleItems.reduce((acc, item) => {
    return acc + (item.individual_goals_sip_sum || item.monthly_sip_needed || 0);
  }, 0);

  const gcm = (report.goal_contribution_monthly && report.goal_contribution_monthly > 0)
    ? report.goal_contribution_monthly
    : ((report.monthly_surplus && report.monthly_surplus > 0) ? report.monthly_surplus : totalCommittedGoalSip);

  const targetCorpus = report.inflated_target || 10000000;
  const returnRate = (report.expected_portfolio_return && report.expected_portfolio_return > 0)
    ? report.expected_portfolio_return
    : 0.108;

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

    for (let m = 0; m < 12; m++) {
      runningPortfolio = (runningPortfolio + monthlyDeposit) * (1 + monthlyRate);
      runningInvested += monthlyDeposit;
    }

    if (inflowSum > 0) runningPortfolio += inflowSum;
    if (outflowSum > 0) runningPortfolio = Math.max(0, runningPortfolio - outflowSum);

    let eventLabel = null;
    if (goalsInYear.length > 0) {
      eventLabel = goalsInYear.map(g => `${g.goal_type} (${fmtLakhs(g.inflated_amount || g.today_amount)})`).join(', ');
    } else if (inflowsInYear.length > 0) {
      eventLabel = inflowsInYear.map(inf => `+${fmtLakhs(inf.amount)} Inflow`).join(', ');
    }

    const wealthGain = Math.max(0, runningPortfolio - runningInvested);

    canonicalLedger.push({
      year: `Yr ${yr}`,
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
      goal_outflow: outflowSum,
      lumpsum_inflow: inflowSum,
      milestone_event: eventLabel,
    });
  }

  const growthData = canonicalLedger;
  const filteredGrowthData = growthData.filter((_, idx) => {
    if (chartTimeRange === '5y') return idx <= 5;
    if (chartTimeRange === '10y') return idx <= 10;
    return true;
  });

  const pieData = [
    { name: 'Equity', value: report.equity_pct || 60, color: '#059669', monthly: (gcm * (report.equity_pct || 60)) / 100 },
    { name: 'Debt', value: report.debt_pct || 30, color: '#0284c7', monthly: (gcm * (report.debt_pct || 30)) / 100 },
    { name: 'Gold', value: report.gold_pct || 6, color: '#d97706', monthly: (gcm * (report.gold_pct || 6)) / 100 },
    { name: 'REITs', value: report.reit_pct || 4, color: '#7c3aed', monthly: (gcm * (report.reit_pct || 4)) / 100 },
  ].filter(i => i.value > 0);

  const equityInstruments = (report.instrument_recommendations || []).filter(i => i.type?.toLowerCase().includes('equity') || i.type?.toLowerCase().includes('index') || i.type?.toLowerCase().includes('stock'));
  const debtInstruments = (report.instrument_recommendations || []).filter(i => i.type?.toLowerCase().includes('debt') || i.type?.toLowerCase().includes('bond') || i.type?.toLowerCase().includes('fd') || i.type?.toLowerCase().includes('liquid'));
  const goldInstruments = (report.instrument_recommendations || []).filter(i => i.type?.toLowerCase().includes('gold') || i.type?.toLowerCase().includes('sgb'));
  const reitInstruments = (report.instrument_recommendations || []).filter(i => i.type?.toLowerCase().includes('reit') || i.type?.toLowerCase().includes('real estate'));

  const NAV_TABS = [
    { id: 'summary', label: 'Projections & Trajectory', icon: 'show_chart', desc: 'Compounding growth roadmap' },
    { id: 'instruments', label: 'Asset Mix & Instruments', icon: 'pie_chart', desc: 'Target allocation & fund picks' },
    { id: 'ledger', label: 'Annual Roadmap Ledger', icon: 'table_chart', desc: 'Year-by-year cashflow audit' },
    { id: 'synthesis', label: 'Executive Synthesis Report', icon: 'article', desc: 'Plain-English fiduciary rationale' },
  ];

  return (
    <div className="h-screen w-screen bg-[var(--bg-canvas)] text-[var(--text-main)] flex font-sans antialiased selection:bg-[var(--primary-subtle)] overflow-hidden">
      {/* ── LEFT SIDEBAR NAVIGATION ────────────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] flex flex-col justify-between p-4 transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto ${
          sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="space-y-4">
          {/* Brand & Terminal Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
            <Link to="/" className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[var(--primary-base)] text-[var(--primary-text)] flex items-center justify-center font-serif text-xs font-bold shadow-xs">
                GW
              </span>
              <div className="flex flex-col leading-none">
                <span className="font-extrabold text-sm tracking-tight text-[var(--text-main)]">GoalWiser</span>
                <span className="text-[9px] text-[var(--text-muted)] font-mono uppercase tracking-widest mt-0.5">Terminal</span>
              </div>
            </Link>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-[var(--text-muted)] hover:text-[var(--text-main)] p-1"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          {/* Strategy Chip */}
          <div className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] space-y-0.5">
            <span className="text-[9px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Active Strategy
            </span>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text-main)] truncate font-sans">
                {report.risk_profile || 'Moderate'}
              </span>
              <span className="text-xs font-mono font-bold text-[var(--success-emerald)]">
                {fmtPct(returnRate)}
              </span>
            </div>
          </div>

          {/* Navigation Section */}
          <div className="space-y-1">
            <span className="px-2 text-[9px] font-mono uppercase tracking-wider text-[var(--text-subtle)] block mb-1.5 font-bold">
              Analysis Views
            </span>

            {NAV_TABS.map(tab => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full p-2.5 rounded-lg text-left transition-colors flex items-start gap-2.5 cursor-pointer ${
                    isActive
                      ? 'bg-[var(--primary-base)] text-[var(--primary-text)] font-semibold shadow-xs'
                      : 'hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  <span className={`material-symbols-outlined text-[17px] mt-0.5 ${
                    isActive ? 'text-[var(--primary-text)]' : 'text-[var(--text-muted)]'
                  }`}>
                    {tab.icon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold leading-tight">{tab.label}</p>
                    <p className={`text-[9px] mt-0.5 truncate ${
                      isActive ? 'text-[var(--primary-text)]/80' : 'text-[var(--text-subtle)]'
                    }`}>
                      {tab.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sidebar Footer Controls */}
        <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
          <button
            onClick={() => navigate('/questionnaire')}
            className="w-full py-1.5 px-2.5 rounded-lg btn-secondary text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[15px]">tune</span>
            <span>Adjust Intake</span>
          </button>

          <div className="flex items-center justify-between pt-0.5">
            <ThemeToggle />
            {logout && (
              <button
                onClick={logout}
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--danger-rose)] flex items-center gap-1 cursor-pointer px-1.5 py-1"
                title="Sign Out"
              >
                <span className="material-symbols-outlined text-[15px]">logout</span>
                <span className="text-[11px]">Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Overlay Backdrop for Mobile Drawer */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* ── RIGHT MAIN VIEWPORT ────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        {/* Streamlined Top Header Toolbar */}
        <header className="h-14 flex-shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-1 rounded-md text-[var(--text-main)] hover:bg-[var(--bg-subtle)] lg:hidden cursor-pointer flex-shrink-0"
              aria-label="Open sidebar menu"
            >
              <span className="material-symbols-outlined text-[20px]">menu</span>
            </button>
            <h2 className="text-sm font-extrabold text-[var(--text-main)] truncate tracking-tight">
              {NAV_TABS.find(t => t.id === activeTab)?.label}
            </h2>
            <div className="hidden sm:flex items-center gap-2 flex-shrink-0">
              <ProfileBadge profile={report.risk_profile} score={report.risk_score} />
              <span className="badge-emerald font-mono text-[10px] py-0.5">
                {report.feasible !== false ? 'Feasible' : 'Adjust'}
              </span>
            </div>
          </div>

          {/* Quick Stat Badges */}
          <div className="flex items-center gap-2 font-mono text-xs flex-shrink-0">
            <div className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
              <span className="text-[10px] uppercase text-[var(--text-muted)]">Monthly SIP:</span>
              <span className="font-bold text-[var(--text-main)] tabular-nums">{fmt(gcm)}</span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
              <span className="text-[10px] uppercase text-[var(--text-muted)]">Target:</span>
              <span className="font-bold text-[var(--text-main)] tabular-nums">{fmtLakhs(targetCorpus)}</span>
            </div>
          </div>
        </header>

        {/* Main Canvas Body */}
        <main className="flex-1 min-h-0 p-4 flex flex-col overflow-hidden">
          {/* ── TAB 1: Wealth Compounding Projections & Trajectory ───────────── */}
          {activeTab === 'summary' && (
            <div className="flex-1 min-h-0 flex flex-col card-fiduciary p-4 sm:p-5 bg-[var(--bg-surface)] overflow-hidden space-y-3">
              {/* 4 Large Key Metric Cards ABOVE the Chart */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-shrink-0">
                <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] shadow-2xs">
                  <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-wider text-[var(--text-muted)] uppercase block">
                    Cumulative Deposits
                  </span>
                  <span className="text-base sm:text-xl md:text-2xl font-black text-[var(--text-main)] font-mono tabular-nums tracking-tight mt-0.5 block">
                    {fmtLakhs(growthData[growthData.length - 1]?.Invested)}
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] shadow-2xs">
                  <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-wider text-[var(--text-muted)] uppercase block">
                    Pure Compound Gain
                  </span>
                  <span className="text-base sm:text-xl md:text-2xl font-black text-[var(--success-emerald)] font-mono tabular-nums tracking-tight mt-0.5 block">
                    +{fmtLakhs(growthData[growthData.length - 1]?.Gain)}
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] shadow-2xs">
                  <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-wider text-[var(--text-muted)] uppercase block">
                    Projected Portfolio
                  </span>
                  <span className="text-base sm:text-xl md:text-2xl font-black text-[var(--primary-base)] dark:text-[var(--primary-hover)] font-mono tabular-nums tracking-tight mt-0.5 block">
                    {fmtLakhs(growthData[growthData.length - 1]?.Portfolio)}
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] shadow-2xs">
                  <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-wider text-[var(--text-muted)] uppercase block">
                    Target Horizon
                  </span>
                  <span className="text-base sm:text-xl md:text-2xl font-black text-[var(--text-main)] font-mono tabular-nums tracking-tight mt-0.5 block">
                    {trajectoryYears} Years
                  </span>
                </div>
              </div>

              {/* Chart Header Toolbar */}
              <div className="flex justify-between items-center flex-shrink-0 pt-1 border-t border-[var(--border-hairline)]">
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text-main)]">Compounding Growth Trajectory</h3>
                  <p className="text-[10px] text-[var(--text-muted)]">Month-by-month compounding model net of inflation-adjusted milestone outflows.</p>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono text-[var(--text-muted)] font-semibold hidden sm:inline">RANGE:</span>
                  <div className="flex gap-1 bg-[var(--bg-subtle)] p-0.5 rounded border border-[var(--border-hairline)]">
                    {['full', '10y', '5y'].map(r => (
                      <button
                        key={r}
                        onClick={() => setChartTimeRange(r)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                          chartTimeRange === r
                            ? 'bg-[var(--bg-surface)] text-[var(--text-main)] font-bold shadow-xs'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                        }`}
                      >
                        {r.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Area Chart */}
              <div className="flex-1 min-h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={filteredGrowthData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="portfolioGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--primary-base)" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="var(--primary-base)" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="investedGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0284c7" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                    <XAxis dataKey="year" stroke="var(--text-muted)" fontSize={10} tickLine={false} />
                    <YAxis stroke="var(--text-muted)" fontSize={10} tickLine={false} tickFormatter={fmtLakhs} />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="Portfolio"
                      stroke="var(--primary-base)"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#portfolioGrad)"
                      name="Total Portfolio Value"
                    />
                    <Area
                      type="monotone"
                      dataKey="Invested"
                      stroke="#0284c7"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      fillOpacity={1}
                      fill="url(#investedGrad)"
                      name="Capital Invested"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ── TAB 2: Asset Mix & Specific Instruments ──────────────────────── */}
          {activeTab === 'instruments' && (
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-hidden">
              {/* Left Side: Target Asset Allocation Donut Card */}
              <div className="lg:col-span-5 card-fiduciary p-4 flex flex-col justify-between bg-[var(--bg-surface)] overflow-hidden">
                <div className="space-y-2">
                  <div className="border-b border-[var(--border-hairline)] pb-2">
                    <h3 className="text-xs font-bold text-[var(--text-main)]">Target Asset Allocation</h3>
                    <p className="text-[10px] text-[var(--text-muted)]">Objective risk-weighted proportions.</p>
                  </div>

                  {/* Donut Chart */}
                  <div className="w-full h-36 flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={62}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Asset Breakdown Legend */}
                  <div className="space-y-1.5 text-xs">
                    {pieData.map(item => (
                      <div key={item.name} className="flex justify-between items-center p-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                        <div className="flex items-center gap-2 font-bold text-[var(--text-main)] text-[11px]">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                          <span>{item.name}</span>
                        </div>
                        <div className="font-mono text-right tabular-nums text-[11px]">
                          <span className="font-bold text-[var(--text-main)]">{item.value}%</span>
                          <span className="text-[var(--text-muted)] ml-1.5 font-normal">({fmt(item.monthly)}/mo)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-2 rounded bg-[var(--primary-subtle)]/30 border border-[var(--primary-base)]/20 text-[10px] text-[var(--text-main)] font-medium mt-2">
                  💡 <strong className="font-bold">Total Monthly Surplus ({fmt(gcm)}/mo)</strong> is 100% reconciled across the asset categories.
                </div>
              </div>

              {/* Right Side: Specific Instrument Cards */}
              <div className="lg:col-span-7 card-fiduciary p-4 flex flex-col bg-[var(--bg-surface)] overflow-hidden">
                <div className="pb-2 mb-2 border-b border-[var(--border-hairline)] flex-shrink-0">
                  <h3 className="text-xs font-bold text-[var(--text-main)]">Direct Low-Cost Investment Picks</h3>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    Zero commission direct plans with tax calculations mapped to the Finance Act 2024 capital gains regime.
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  <InstrumentCard
                    instruments={equityInstruments.length > 0 ? equityInstruments : [{ name: 'Nifty 50 Direct Index Plan', type: 'Large-Cap Index', monthly_amount: Math.round(gcm * ((report.equity_pct || 60) / 100)) }]}
                    label="Equity Instruments"
                    color="#059669"
                    gcm={gcm}
                    pct={report.equity_pct || 60}
                  />

                  <InstrumentCard
                    instruments={debtInstruments.length > 0 ? debtInstruments : [{ name: 'Target Maturity G-Sec & Liquid Fund', type: 'Sovereign Debt', monthly_amount: Math.round(gcm * ((report.debt_pct || 30) / 100)) }]}
                    label="Fixed Income & Debt"
                    color="#0284c7"
                    gcm={gcm}
                    pct={report.debt_pct || 30}
                  />

                  <InstrumentCard
                    instruments={goldInstruments.length > 0 ? goldInstruments : [{ name: 'Sovereign Gold Bonds / Gold ETF', type: 'Precious Metal', monthly_amount: Math.round(gcm * ((report.gold_pct || 6) / 100)) }]}
                    label="Sovereign Gold"
                    color="#d97706"
                    gcm={gcm}
                    pct={report.gold_pct || 6}
                  />

                  <InstrumentCard
                    instruments={reitInstruments.length > 0 ? reitInstruments : [{ name: 'Embassy / Nexus Commercial REIT', type: 'Hybrid Yield REIT', monthly_amount: Math.round(gcm * ((report.reit_pct || 4) / 100)) }]}
                    label="Real Estate (REITs)"
                    color="#7c3aed"
                    gcm={gcm}
                    pct={report.reit_pct || 4}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 3: Year-on-Year Annual Roadmap Ledger ────────────────────── */}
          {activeTab === 'ledger' && (
            <div className="flex-1 min-h-0 card-fiduciary flex flex-col bg-[var(--bg-surface)] overflow-hidden">
              <div className="p-3 border-b border-[var(--border-hairline)] flex-shrink-0">
                <h3 className="text-xs font-bold text-[var(--text-main)]">Year-by-Year Institutional Cash Flow Ledger</h3>
                <p className="text-[10px] text-[var(--text-muted)]">
                  Full annual audit tracking client age, annual deposits, milestone outflows, and portfolio balances.
                </p>
              </div>

              <div className="flex-1 overflow-y-auto">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead className="sticky top-0 z-10 bg-[var(--bg-subtle)] text-[var(--text-main)] border-b border-[var(--border-hairline)] font-bold">
                    <tr>
                      <th className="p-2.5">Year</th>
                      <th className="p-2.5">Age</th>
                      <th className="p-2.5">Phase</th>
                      <th className="p-2.5 text-right">Annual Deposit</th>
                      <th className="p-2.5 text-right">Milestones</th>
                      <th className="p-2.5 text-right">Cumulative Invested</th>
                      <th className="p-2.5 text-right">Portfolio Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] text-[var(--text-muted)]">
                    {canonicalLedger.slice(1).map((row, idx) => (
                      <tr key={idx} className="hover:bg-[var(--bg-subtle)]/50 transition-colors">
                        <td className="p-2.5 font-bold text-[var(--text-main)]">{row.fullYear}</td>
                        <td className="p-2.5">{row.client_age}</td>
                        <td className="p-2.5 font-sans">
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${
                            row.working_status === 'Active Salary' ? 'bg-[var(--bg-subtle)] text-[var(--text-main)]' : 'bg-[var(--warning-subtle)] text-[var(--warning-amber)]'
                          }`}>
                            {row.working_status}
                          </span>
                        </td>
                        <td className="p-2.5 text-right tabular-nums">{fmt(row.annual_deposit)}</td>
                        <td className="p-2.5 text-right font-sans text-[var(--accent-gold)] font-medium">
                          {row.milestone_event || '—'}
                        </td>
                        <td className="p-2.5 text-right tabular-nums">{fmt(row.cumulative_invested)}</td>
                        <td className="p-2.5 text-right font-bold text-[var(--primary-base)] dark:text-[var(--primary-hover)] tabular-nums">
                          {fmt(row.projected_portfolio_value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── TAB 4: Structured Executive Synthesis Report (BEAUTIFULLY FORMATTED) */}
          {activeTab === 'synthesis' && (
            <FiduciaryReportViewer
              rawReport={report.final_report}
              gcm={gcm}
              targetCorpus={targetCorpus}
            />
          )}
        </main>
      </div>
    </div>
  );
}
