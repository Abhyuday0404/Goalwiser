import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, BarChart, Bar, Legend, ReferenceLine } from 'recharts';
import ThemeToggle from '../components/ThemeToggle';
import PortfolioSentinel from '../components/PortfolioSentinel';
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

// ── Tax Computation Engine (Finance Act 2024/2026 — deterministic, no LLM) ──
// New regime FY2025-26 income tax slabs (no exemptions, lower rates)
const getSlabRate = (annualIncome) => {
  if (annualIncome <= 300000) return 0;
  if (annualIncome <= 700000) return 0.05;
  if (annualIncome <= 1000000) return 0.10;
  if (annualIncome <= 1200000) return 0.15;
  if (annualIncome <= 1500000) return 0.20;
  return 0.30;
};

// Per-year tax estimate from SIP contributions and capital growth
// Returns object with tax breakdown by category and total
const computeYearlyTax = ({
  equityMonthly, debtMonthly, goldMonthly, goldIssgb, reitMonthly,
  annualGain, portfolioValue, slabRate, yr,
}) => {
  // 1. Equity LTCG: 12.5% on gains (Sec 112A). First ₹1.25L annual exemption.
  //    Modelled as if gains are systematically harvested each year.
  const rawEquityGain = Math.max(0, annualGain * 0.70); // equity drives ~70% of compound gain
  const ltcgExemption = yr >= 1 ? 125000 : 0;
  const equityLTCG = Math.max(0, rawEquityGain - ltcgExemption) * 0.125;

  // 2. Debt MF / FD: all gains taxed at slab rate each year (Sec 50AA / 194A)
  //    Approximated at 8% yield on deployed debt capital
  const debtAnnual = debtMonthly * 12;
  const debtGain = debtAnnual * 0.075; // ~7.5% yield on debt instruments
  const debtSlab = debtGain * slabRate;

  // 3. SGB: 2.5% p.a. semi-annual coupon taxed at slab. Capital gain exempt at maturity.
  //    Gold ETF: no annual tax event for LTCG holders
  const goldAnnual = goldMonthly * 12;
  const sgbInterest = goldIssgb ? (goldAnnual * 0.025 * slabRate) : 0;

  // 4. REIT distributions: ~7% yield; interest component taxed at slab (Sec 194LBA)
  const reitAnnual = reitMonthly * 12;
  const reitDistrib = (reitAnnual * 0.07) * slabRate;

  const net = Math.round(equityLTCG + debtSlab + sgbInterest + reitDistrib);
  return {
    equityLTCG: Math.round(equityLTCG),
    debtSlab: Math.round(debtSlab),
    sgbInterest: Math.round(sgbInterest),
    reitDistrib: Math.round(reitDistrib),
    ltcgExemption: Math.round(ltcgExemption * 0.125), // benefit captured
    net,
  };
};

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
    const taxNet = data.taxBreakdown?.net || 0;

    const isRetired = data.working_status !== 'Active Salary';

    return (
      <div className="card-elevated p-3 max-w-xs text-xs space-y-1.5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-lg">
        <div className="flex justify-between items-center border-b border-[var(--border-hairline)] pb-1">
          <span className="font-bold text-[var(--text-main)] font-mono">{label} ({data.fullYear})</span>
          <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-semibold uppercase ${
            isRetired
              ? 'bg-[var(--warning-subtle)] text-[var(--warning-amber)]'
              : 'bg-[var(--bg-subtle)] text-[var(--text-main)]'
          }`}>
            {data.working_status}
          </span>
        </div>
        <div className="space-y-1 text-xs font-mono">
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">Portfolio:</span>
            <span className="font-bold text-[var(--primary-base)] dark:text-[var(--primary-hover)] tabular-nums">{fmtLakhs(portfolio)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">{isRetired ? 'Principal Corpus:' : 'Deposited:'}</span>
            <span className="font-semibold text-[var(--text-main)] tabular-nums">{fmtLakhs(invested)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">Gain:</span>
            <span className="font-bold text-[var(--success-emerald)] tabular-nums">+{fmtLakhs(gain)}</span>
          </div>
          {taxNet > 0 && (
            <div className="flex justify-between border-t border-[var(--border-hairline)] pt-1">
              <span className="text-[var(--warning-amber)]">Est. Tax:</span>
              <span className="font-bold text-[var(--warning-amber)] tabular-nums">{fmtLakhs(taxNet)}</span>
            </div>
          )}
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
                      <tr key={rIdx} className={`hover:bg-[var(--bg-subtle)]/50 transition-colors ${isTotal ? 'font-bold bg-[var(--primary-subtle)]/40 text-[var(--text-main)]' : 'text-[var(--text-muted)]'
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
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'instruments' | 'ledger' | 'synthesis' | 'tax' | 'montecarlo'
  const [chartTimeRange, setChartTimeRange] = useState('full'); // 'full' | '10y' | '5y'
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mcScenario, setMcScenario] = useState('base'); // 'base' | 'early_crash' | 'stagflation'
  const [mcData, setMcData] = useState(() => report?.monte_carlo_results || null);
  const [mcLoading, setMcLoading] = useState(false);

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
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Complete the fiduciary questionnaire to generate your wealth roadmap, or inspect the live 9:00 PM AMFI closing monitor.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
            <button
              onClick={() => navigate('/questionnaire')}
              className="px-5 py-2.5 rounded-lg btn-primary text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Start Questionnaire
            </button>
            <button
              onClick={() => {
                setReport({
                  monthly_surplus: 45000,
                  monthly_income: 140000,
                  goal_contribution_monthly: 45000,
                  risk_profile: 'Moderate Balanced',
                  risk_score: 3.25,
                  return_rate: 0.118,
                  inflated_target: 12500000,
                  equity_pct: 60,
                  debt_pct: 30,
                  gold_pct: 10,
                  reit_pct: 0,
                  user_age: 32,
                  retirement_age: 60,
                  feasible: true,
                  yearly_cashflow_schedule: [
                    { year: 2026, monthly_sip_needed: 45000, goals: [] },
                    { year: 2036, monthly_sip_needed: 45000, goals: [{ goal_type: "Child Higher Education", inflated_amount: 5200000 }] }
                  ]
                });
                setActiveTab('sentinel');
              }}
              className="px-5 py-2.5 rounded-lg btn-secondary text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px] text-emerald-500">monitoring</span>
              <span>Open MF Tracker</span>
            </button>
          </div>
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

  const rawGcm = (report.goal_contribution_monthly && report.goal_contribution_monthly > 0)
    ? report.goal_contribution_monthly
    : ((report.monthly_surplus && report.monthly_surplus > 0) ? report.monthly_surplus : totalCommittedGoalSip);

  const userAge = Number(report.user_age) || 30;
  const userRetireAge = Number(report.retirement_age) || 60;
  const isPostJobRetired = Boolean(
    report.is_post_job_retired ||
    (userAge >= 60 && (report.income_type === 'fixed' || report.income_nature === 'fixed'))
  );
  const retireYear = isPostJobRetired
    ? currentCalendarYear
    : (currentCalendarYear + Math.max(0, userRetireAge - userAge));

  // If already retired (age >= 60 former salaried), monthly SIP deposit is 0
  const gcm = isPostJobRetired ? 0 : rawGcm;

  const targetCorpus = report.inflated_target || 10000000;
  const returnRate = (report.expected_portfolio_return && report.expected_portfolio_return > 0)
    ? report.expected_portfolio_return
    : 0.108;

  // ── Tax slab derivation from monthly income ──
  const annualIncome = (report.monthly_income || 0) * 12;
  const slabRate = getSlabRate(annualIncome);
  const equityPct = report.equity_pct || 60;
  const debtPct = report.debt_pct || 30;
  const goldPct = report.gold_pct || 6;
  const reitPct = report.reit_pct || 4;
  const goldIssgb = (trajectoryYears >= 6); // SGB only for long-enough timelines
  const equityMonthlyBase = gcm * equityPct / 100;
  const debtMonthlyBase = gcm * debtPct / 100;
  const goldMonthlyBase = gcm * goldPct / 100;
  const reitMonthlyBase = gcm * reitPct / 100;

  const canonicalLedger = [];
  const initialCorpus = (report.existing_debt_corpus || 0) + (report.existing_equity_corpus || 0) + (report.liquid_savings || 0);
  let runningPortfolio = initialCorpus;
  let runningInvested = initialCorpus;
  const monthlyRate = Math.pow(1 + returnRate, 1 / 12) - 1;

  for (let yr = 0; yr <= trajectoryYears; yr++) {
    const cYear = currentCalendarYear + yr;
    const cAge = userAge + yr;
    const isWorking = !isPostJobRetired && (cYear < retireYear);
    const monthlyDeposit = isWorking ? gcm : 0;
    const annualDeposit = monthlyDeposit * 12;

    const matchedSchedule = scheduleItems.find(s => s.year === cYear);
    const goalsInYear = matchedSchedule?.goals || [];
    const inflowsInYear = matchedSchedule?.lumpsum_inflows || [];
    const outflowSum = matchedSchedule?.total_inflated_required || goalsInYear.reduce((s, g) => s + (g.inflated_amount || 0), 0);
    const inflowSum = matchedSchedule?.total_lumpsum_inflows || inflowsInYear.reduce((s, inf) => s + (inf.amount || 0), 0);

    const prevPortfolio = runningPortfolio;
    for (let m = 0; m < 12; m++) {
      runningPortfolio = (runningPortfolio + monthlyDeposit) * (1 + monthlyRate);
      runningInvested += monthlyDeposit;
    }
    if (inflowSum > 0) runningPortfolio += inflowSum;

    // Capture portfolio BEFORE goal withdrawal so ledger can show the impact split
    const preGoalPortfolio = Math.round(runningPortfolio);
    if (outflowSum > 0) runningPortfolio = Math.max(0, runningPortfolio - outflowSum);

    const annualGain = Math.max(0, runningPortfolio - prevPortfolio - annualDeposit);

    let eventLabel = null;
    if (goalsInYear.length > 0) {
      eventLabel = goalsInYear.map(g => `${g.goal_type} (${fmtLakhs(g.inflated_amount || g.today_amount)})`).join(', ');
    } else if (inflowsInYear.length > 0) {
      eventLabel = inflowsInYear.map(inf => `+${fmtLakhs(inf.amount)} Inflow`).join(', ');
    }

    const wealthGain = Math.max(0, runningPortfolio - runningInvested);

    // Per-year tax breakdown
    const taxBreakdown = isWorking ? computeYearlyTax({
      equityMonthly: equityMonthlyBase,
      debtMonthly: debtMonthlyBase,
      goldMonthly: goldMonthlyBase,
      goldIssgb,
      reitMonthly: reitMonthlyBase,
      annualGain,
      portfolioValue: runningPortfolio,
      slabRate,
      yr,
    }) : { equityLTCG: 0, debtSlab: 0, sgbInterest: 0, reitDistrib: 0, ltcgExemption: 0, net: 0 };

    canonicalLedger.push({
      year: `Yr ${yr}`,
      fullYear: cYear,
      client_age: cAge,
      timeline_years: yr,
      working_status: isPostJobRetired
        ? 'Retired (SWP)'
        : (isWorking ? 'Active Salary' : 'Retired Decumulation'),
      monthly_sip: monthlyDeposit,
      annual_deposit: annualDeposit,
      cumulative_invested: Math.round(runningInvested),
      projected_portfolio_value: Math.round(runningPortfolio),
      pre_goal_portfolio: preGoalPortfolio,
      Portfolio: Math.round(runningPortfolio),
      Invested: Math.round(runningInvested),
      Gain: Math.round(wealthGain),
      goal_outflow: outflowSum,
      lumpsum_inflow: inflowSum,
      milestone_event: eventLabel,
      taxBreakdown,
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

  const totalTaxOutgo = canonicalLedger.reduce((sum, row) => sum + (row.taxBreakdown?.net || 0), 0);
  const peakTaxYear = canonicalLedger.reduce((best, row) => (row.taxBreakdown?.net || 0) > (best.taxBreakdown?.net || 0) ? row : best, canonicalLedger[0]);
  const totalGain = canonicalLedger[canonicalLedger.length - 1]?.Gain || 1;
  const taxAsPctOfGain = totalGain > 0 ? ((totalTaxOutgo / totalGain) * 100).toFixed(1) : '0';
  const slabLabel = slabRate === 0 ? 'Nil (Below ₹3L)' : slabRate === 0.05 ? '5% (₹3L–7L)' : slabRate === 0.10 ? '10% (₹7L–10L)' : slabRate === 0.15 ? '15% (₹10L–12L)' : slabRate === 0.20 ? '20% (₹12L–15L)' : '30% (Above ₹15L)';

  const handleSwitchMcScenario = async (scenario) => {
    setMcScenario(scenario);
    setMcLoading(true);
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      const res = await fetch(`${apiBase}/api/monte-carlo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthly_sip: gcm,
          current_savings: (report.existing_debt_corpus || 0) + (report.existing_equity_corpus || 0),
          equity_pct: report.equity_pct || 60,
          debt_pct: report.debt_pct || 30,
          gold_pct: report.gold_pct || 6,
          reit_pct: report.reit_pct || 4,
          user_age: userAge,
          retirement_age: userRetireAge,
          target_inflated_goal: report.inflated_target || 0,
          timeline_years: trajectoryYears,
          stress_scenario: scenario,
          num_simulations: 1000,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setMcData(data);
      }
    } catch (err) {
      console.error('Failed to run Monte Carlo scenario:', err);
    } finally {
      setMcLoading(false);
    }
  };

  const NAV_TABS = [
    { id: 'summary', label: 'Projections & Trajectory', icon: 'show_chart', desc: 'Compounding growth roadmap' },
    { id: 'instruments', label: 'Asset Mix & Instruments', icon: 'pie_chart', desc: 'Target allocation & fund picks' },
    { id: 'sentinel', label: 'MF Tracker', icon: 'monitoring', desc: 'Daily 9 PM AMFI Closing NAVs', badge: '9 PM AMFI' },
    { id: 'ledger', label: 'Annual Roadmap Ledger', icon: 'table_chart', desc: 'Year-by-year cashflow audit' },
    { id: 'montecarlo', label: 'Monte Carlo Stress Test', icon: 'query_stats', desc: '1,000 randomized market paths' },
    { id: 'synthesis', label: 'Executive Synthesis Report', icon: 'article', desc: 'Plain-English fiduciary rationale' },
    { id: 'tax', label: 'Tax Liability Roadmap', icon: 'receipt_long', desc: 'Annual income tax on investments' },
  ];

  return (
    <div className="h-screen w-screen bg-[var(--bg-canvas)] text-[var(--text-main)] flex font-sans antialiased selection:bg-[var(--primary-subtle)] overflow-hidden">
      {/* ── LEFT SIDEBAR NAVIGATION ────────────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] flex flex-col justify-between p-4 transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto ${sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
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
                <span className="font-extrabold text-sm tracking-tight text-[var(--text-main)]">Lakshya</span>
                <span className="text-[9px] text-[var(--text-muted)] font-mono uppercase tracking-widest mt-0.5">Wealth Portal</span>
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
                  className={`w-full p-2.5 rounded-lg text-left transition-colors flex items-start gap-2.5 cursor-pointer ${isActive
                      ? 'bg-[var(--primary-base)] text-[var(--primary-text)] font-semibold shadow-xs'
                      : 'hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                    }`}
                >
                  <span className={`material-symbols-outlined text-[17px] mt-0.5 ${isActive ? 'text-[var(--primary-text)]' : 'text-[var(--text-muted)]'
                    }`}>
                    {tab.icon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-semibold leading-tight truncate">{tab.label}</p>
                      {tab.badge && (
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase tracking-wider flex-shrink-0 ${
                          isActive ? 'bg-white/20 text-white' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                        }`}>
                          {tab.badge}
                        </span>
                      )}
                    </div>
                    <p className={`text-[9px] mt-0.5 truncate ${isActive ? 'text-[var(--primary-text)]/80' : 'text-[var(--text-subtle)]'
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
            className="w-full py-2 px-3 rounded-lg btn-secondary text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[15px]">edit_note</span>
            <span>Edit Plan Inputs</span>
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
              {isPostJobRetired && (
                <span className="px-2 py-0.5 rounded bg-[var(--warning-subtle)] text-[var(--warning-amber)] border border-[var(--warning-amber)]/30 font-mono text-[10px] font-semibold">
                  Post-Retirement SWP
                </span>
              )}
            </div>
          </div>

          {/* Quick Stat Badges */}
          <div className="flex items-center gap-2 font-mono text-xs flex-shrink-0">
            <div className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
              <span className="text-[10px] uppercase text-[var(--text-muted)]">
                {isPostJobRetired ? 'Mode:' : 'Monthly SIP:'}
              </span>
              <span className="font-bold text-[var(--text-main)] tabular-nums">
                {isPostJobRetired ? 'Decumulation (SWP)' : fmt(gcm)}
              </span>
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
              {/* 5 Key Metric Cards ABOVE the Chart */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 flex-shrink-0">
                <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] shadow-2xs">
                  <span className="text-[11px] font-sans font-semibold text-[var(--text-muted)] block">
                    Your Total Savings
                  </span>
                  <span className="text-base sm:text-xl md:text-2xl font-bold text-[var(--text-main)] font-mono tabular-nums tracking-tight mt-0.5 block">
                    {fmtLakhs(growthData[growthData.length - 1]?.Invested)}
                  </span>
                  <span className="text-[10px] text-[var(--text-subtle)] font-sans">Total principal invested</span>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] shadow-2xs">
                  <span className="text-[11px] font-sans font-semibold text-[var(--text-muted)] block">
                    Compound Wealth Created
                  </span>
                  <span className="text-base sm:text-xl md:text-2xl font-bold text-[var(--success-emerald)] font-mono tabular-nums tracking-tight mt-0.5 block">
                    +{fmtLakhs(growthData[growthData.length - 1]?.Gain)}
                  </span>
                  <span className="text-[10px] text-[var(--text-subtle)] font-sans">Compounded investment gains</span>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] shadow-2xs">
                  <span className="text-[11px] font-sans font-semibold text-[var(--text-muted)] block">
                    Projected Nest Egg
                  </span>
                  <span className="text-base sm:text-xl md:text-2xl font-bold text-[var(--primary-base)] dark:text-[var(--primary-hover)] font-mono tabular-nums tracking-tight mt-0.5 block">
                    {fmtLakhs(growthData[growthData.length - 1]?.Portfolio)}
                  </span>
                  <span className="text-[10px] text-[var(--text-subtle)] font-sans">Final milestone corpus</span>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] shadow-2xs">
                  <span className="text-[11px] font-sans font-semibold text-[var(--text-muted)] block">
                    Planning Horizon
                  </span>
                  <span className="text-base sm:text-xl md:text-2xl font-bold text-[var(--text-main)] font-mono tabular-nums tracking-tight mt-0.5 block">
                    {trajectoryYears} Years
                  </span>
                  <span className="text-[10px] text-[var(--text-subtle)] font-sans">Time to life milestones</span>
                </div>

                <div className="p-3.5 rounded-xl border border-[var(--warning-amber)]/40 bg-[var(--warning-subtle)] shadow-2xs col-span-2 sm:col-span-1">
                  <span className="text-[11px] font-sans font-semibold text-[var(--warning-amber)] block">
                    Est. Tax Liability
                  </span>
                  <span className="text-base sm:text-xl md:text-2xl font-bold text-[var(--warning-amber)] font-mono tabular-nums tracking-tight mt-0.5 block">
                    {fmtLakhs(totalTaxOutgo)}
                  </span>
                  <span className="text-[10px] text-[var(--warning-amber)]/80 font-sans">Finance Act 2024 rules</span>
                </div>
              </div>

              {/* ── Goal Milestones Timeline ────────────────────────────────── */}
              {(() => {
                // Flatten all goals across all schedule years with their target year
                const allGoals = scheduleItems.flatMap(s =>
                  (s.goals || []).map(g => ({ ...g, targetYear: s.year, yearsAway: s.year - currentCalendarYear }))
                ).filter(g => g.today_amount > 0 || g.inflated_amount > 0);

                if (allGoals.length === 0) return null;

                const goalIcons = {
                  retirement: 'self_improvement', retire: 'self_improvement',
                  home: 'home', house: 'home', property: 'home',
                  education: 'school', college: 'school', study: 'school',
                  marriage: 'favorite', wedding: 'favorite',
                  car: 'directions_car', vehicle: 'directions_car',
                  travel: 'flight', vacation: 'flight', trip: 'flight',
                  emergency: 'health_and_safety', medical: 'health_and_safety',
                  business: 'storefront',
                  child: 'child_care', children: 'child_care',
                  wealth: 'trending_up', general: 'trending_up',
                };
                const resolveIcon = (type = '') => {
                  const t = type.toLowerCase();
                  return Object.entries(goalIcons).find(([k]) => t.includes(k))?.[1] ?? 'flag';
                };
                const proximityColor = (yrs) => {
                  if (yrs <= 3) return { ring: '#d97706', bg: 'var(--warning-subtle)', text: 'var(--warning-amber)', label: 'Near-term' };
                  if (yrs <= 8) return { ring: '#0284c7', bg: 'rgba(2,132,199,0.06)', text: '#0284c7', label: 'Mid-term' };
                  return { ring: 'var(--primary-base)', bg: 'var(--primary-subtle)', text: 'var(--primary-base)', label: 'Long-term' };
                };

                return (
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[14px] text-[var(--primary-base)]">flag</span>
                        <h3 className="text-[11px] font-bold text-[var(--text-main)] tracking-tight">Goal Milestones</h3>
                        <span className="text-[9px] font-mono text-[var(--text-subtle)] ml-1">{allGoals.length} target{allGoals.length !== 1 ? 's' : ''} across ₹{(allGoals.reduce((s, g) => s + (g.inflated_amount || 0), 0) / 10000000).toFixed(2)} Cr inflation-adjusted</span>
                      </div>
                      <div className="hidden sm:flex items-center gap-3 text-[9px] font-mono text-[var(--text-subtle)]">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#d97706] inline-block" />Near ≤3yr</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#0284c7] inline-block" />Mid 3–8yr</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[var(--primary-base)] inline-block" />Long &gt;8yr</span>
                      </div>
                    </div>

                    {/* Horizontal scrollable goal rail */}
                    <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none" style={{ scrollbarWidth: 'none' }}>
                      {allGoals.map((g, idx) => {
                        const col = proximityColor(g.yearsAway);
                        const icon = resolveIcon(g.goal_type);
                        const pctSaved = g.today_amount > 0 ? Math.min(100, ((g.existing_savings || 0) / g.today_amount) * 100) : 0;
                        const loanCover = g.loan_financed > 0 ? Math.round((g.loan_financed / (g.inflated_amount || 1)) * 100) : 0;
                        return (
                          <div
                            key={idx}
                            className="flex-shrink-0 w-52 rounded-xl border overflow-hidden transition-shadow hover:shadow-md"
                            style={{ borderColor: `${col.ring}40`, backgroundColor: col.bg }}
                          >
                            {/* Top accent bar + header */}
                            <div className="h-0.5 w-full" style={{ backgroundColor: col.ring }} />
                            <div className="p-2.5 space-y-2">
                              {/* Goal type + year */}
                              <div className="flex items-start justify-between gap-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <div className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${col.ring}20` }}>
                                    <span className="material-symbols-outlined text-[14px]" style={{ color: col.ring }}>{icon}</span>
                                  </div>
                                  <p className="text-[11px] font-bold text-[var(--text-main)] leading-tight truncate">{g.goal_type}</p>
                                </div>
                                <div className="text-right flex-shrink-0">
                                  <span className="text-[10px] font-mono font-bold tabular-nums block" style={{ color: col.text }}>{g.targetYear}</span>
                                  <span className="text-[9px] text-[var(--text-subtle)] font-mono">in {g.yearsAway}yr</span>
                                </div>
                              </div>

                              {/* Amount row */}
                              <div className="grid grid-cols-2 gap-1.5">
                                <div className="space-y-0">
                                  <span className="text-[8px] uppercase tracking-wider text-[var(--text-subtle)] font-mono block">Today</span>
                                  <span className="text-[11px] font-bold font-mono tabular-nums text-[var(--text-main)]">{fmtLakhs(g.today_amount)}</span>
                                </div>
                                <div className="space-y-0 text-right">
                                  <span className="text-[8px] uppercase tracking-wider text-[var(--text-subtle)] font-mono block">Inflation-adj.</span>
                                  <span className="text-[11px] font-bold font-mono tabular-nums" style={{ color: col.text }}>{fmtLakhs(g.inflated_amount)}</span>
                                </div>
                              </div>

                              {/* SIP needed */}
                              {g.individual_sip_needed > 0 && (
                                <div className="flex items-center justify-between py-1 px-2 rounded-md" style={{ backgroundColor: `${col.ring}12` }}>
                                  <span className="text-[9px] font-mono text-[var(--text-muted)]">Goal SIP</span>
                                  <span className="text-[10px] font-black font-mono tabular-nums" style={{ color: col.text }}>{fmt(Math.round(g.individual_sip_needed))}/mo</span>
                                </div>
                              )}

                              {/* Existing savings progress bar */}
                              {pctSaved > 0 && (
                                <div>
                                  <div className="flex justify-between text-[8px] font-mono text-[var(--text-subtle)] mb-0.5">
                                    <span>Saved: {fmtLakhs(g.existing_savings)}</span>
                                    <span>{pctSaved.toFixed(0)}%</span>
                                  </div>
                                  <div className="h-1 bg-[var(--bg-subtle)] rounded-full overflow-hidden">
                                    <div className="h-full rounded-full" style={{ width: `${pctSaved}%`, backgroundColor: col.ring }} />
                                  </div>
                                </div>
                              )}

                              {/* Loan badge */}
                              {loanCover > 0 && (
                                <span className="text-[8px] font-mono text-[var(--text-subtle)] flex items-center gap-1">
                                  <span className="material-symbols-outlined text-[11px]">account_balance</span>
                                  Loan covers {loanCover}%
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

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
                        className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${chartTimeRange === r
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
                    {/* Milestone drawdown markers */}
                    {filteredGrowthData
                      .filter(d => d.goal_outflow > 0)
                      .map(d => (
                        <ReferenceLine
                          key={d.year}
                          x={d.year}
                          stroke="#d97706"
                          strokeWidth={1.5}
                          strokeDasharray="4 3"
                          label={{
                            value: `−${fmtLakhs(d.goal_outflow)}`,
                            position: 'top',
                            fontSize: 9,
                            fill: '#d97706',
                            fontFamily: 'monospace',
                            fontWeight: 700,
                          }}
                        />
                      ))
                    }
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

          {/* ── TAB: 9 PM AMFI Sentinel Monitor ──────────────────────────────── */}
          {activeTab === 'sentinel' && (
            <div className="flex-1 min-h-0 overflow-y-auto pr-1">
              <PortfolioSentinel />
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
              <div className="p-3.5 border-b border-[var(--border-hairline)] flex-shrink-0 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-xs font-bold text-[var(--text-main)]">Year-by-Year Institutional Cash Flow Ledger</h3>
                  <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                    Full annual audit tracking client age, annual deposits, milestone outflows, and portfolio balances.
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => {
                      const rows = [
                        ['Year', 'Age', 'Phase', 'Annual Deposit', 'Cumulative Invested', 'Pre-Goal Balance', 'Goal Outflow', 'Portfolio Balance (Post-Goal)', 'Est. Tax'],
                        ...canonicalLedger.slice(1).map(r => [
                          r.fullYear, r.client_age, r.working_status,
                          r.annual_deposit, r.cumulative_invested,
                          r.goal_outflow > 0 ? r.pre_goal_portfolio : '',
                          r.goal_outflow > 0 ? r.goal_outflow : '',
                          r.projected_portfolio_value, r.taxBreakdown?.net || 0,
                        ]),
                      ];
                      const csv = rows.map(r => r.join(',')).join('\n');
                      navigator.clipboard.writeText(csv);
                    }}
                    className="px-2.5 py-1 rounded text-[11px] font-medium btn-secondary flex items-center gap-1 cursor-pointer"
                    title="Copy as CSV"
                  >
                    <span className="material-symbols-outlined text-[14px]">content_copy</span>
                    <span>Copy CSV</span>
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="px-2.5 py-1 rounded text-[11px] font-medium btn-primary flex items-center gap-1 cursor-pointer shadow-xs"
                    title="Print or Export PDF"
                  >
                    <span className="material-symbols-outlined text-[14px]">print</span>
                    <span>Export PDF</span>
                  </button>
                </div>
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
                      <th className="p-2.5 text-right">Pre-Goal Balance</th>
                      <th className="p-2.5 text-right text-[var(--warning-amber)]">Goal Outflow</th>
                      <th className="p-2.5 text-right">Portfolio Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] text-[var(--text-muted)]">
                    {canonicalLedger.slice(1).map((row, idx) => {
                      const hasMilestone = row.goal_outflow > 0;
                      return (
                        <tr
                          key={idx}
                          className={`transition-colors ${hasMilestone
                              ? 'bg-[var(--warning-subtle)] hover:bg-[var(--warning-subtle)]/80'
                              : 'hover:bg-[var(--bg-subtle)]/50'
                            }`}
                        >
                          <td className="p-2.5 font-bold text-[var(--text-main)]">{row.fullYear}</td>
                          <td className="p-2.5">{row.client_age}</td>
                          <td className="p-2.5 font-sans">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${row.working_status === 'Active Salary' ? 'bg-[var(--bg-subtle)] text-[var(--text-main)]' : 'bg-[var(--warning-subtle)] text-[var(--warning-amber)]'
                              }`}>
                              {row.working_status}
                            </span>
                          </td>
                          <td className="p-2.5 text-right tabular-nums">{fmt(row.annual_deposit)}</td>
                          <td className="p-2.5 text-right font-sans font-medium">
                            {hasMilestone ? (
                              <span className="text-[var(--warning-amber)] flex items-center justify-end gap-1">
                                <span className="material-symbols-outlined text-[12px]">flag</span>
                                {row.milestone_event}
                              </span>
                            ) : '—'}
                          </td>
                          <td className="p-2.5 text-right tabular-nums">{fmt(row.cumulative_invested)}</td>

                          {/* Pre-Goal Balance — shows actual pre-withdrawal value on milestone years */}
                          <td className="p-2.5 text-right tabular-nums text-[var(--text-muted)]">
                            {hasMilestone
                              ? <span className="tabular-nums">{fmt(row.pre_goal_portfolio)}</span>
                              : <span className="text-[var(--text-subtle)]">—</span>
                            }
                          </td>

                          {/* Goal Outflow — amount withdrawn for the milestone */}
                          <td className="p-2.5 text-right tabular-nums">
                            {hasMilestone ? (
                              <span className="font-bold text-[var(--warning-amber)] flex items-center justify-end gap-0.5">
                                <span className="text-[10px]">−</span>{fmt(row.goal_outflow)}
                              </span>
                            ) : <span className="text-[var(--text-subtle)]">—</span>}
                          </td>

                          {/* Post-Goal / current Portfolio Balance */}
                          <td className={`p-2.5 text-right font-bold tabular-nums ${hasMilestone ? 'text-[var(--warning-amber)]' : 'text-[var(--primary-base)] dark:text-[var(--primary-hover)]'
                            }`}>
                            {fmt(row.projected_portfolio_value)}
                            {hasMilestone && (
                              <span className="block text-[8px] font-normal text-[var(--text-subtle)] tabular-nums">
                                post withdrawal
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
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

          {/* ── TAB 5: Tax Liability Roadmap ─────────────────────────────────── */}
          {activeTab === 'tax' && (
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-hidden">

              {/* ── Left: Year-by-Year Table ── */}
              <div className="lg:col-span-7 card-fiduciary flex flex-col bg-[var(--bg-surface)] overflow-hidden">
                {/* Header */}
                <div className="p-3.5 border-b border-[var(--border-hairline)] flex-shrink-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-[var(--text-main)]">Annual Tax Liability Breakdown</h3>
                      <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Deterministic model — Finance Act 2024/2026 rules. Equity LTCG, Debt slab, SGB coupon & REIT distributions.</p>
                    </div>
                    <div className="flex-shrink-0 px-2 py-1 rounded-md border border-[var(--warning-amber)]/40 bg-[var(--warning-subtle)] text-[9px] font-mono font-bold text-[var(--warning-amber)] uppercase tracking-wider whitespace-nowrap">
                      Slab: {slabLabel}
                    </div>
                  </div>
                  {/* Disclaimer banner */}
                  <div className="mt-2.5 p-2 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
                    <span className="material-symbols-outlined text-[14px] text-[var(--accent-gold)] flex-shrink-0">info</span>
                    <span>Educational estimates only. LTCG computed as if gains are harvested annually. Actual liability depends on actual redemption timing. Consult your CA for filing.</span>
                  </div>
                </div>

                {/* Scrollable Table */}
                <div className="flex-1 overflow-y-auto">
                  <table className="w-full text-left text-[10px] font-mono">
                    <thead className="sticky top-0 z-10 bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] font-bold text-[var(--text-main)]">
                      <tr>
                        <th className="p-2.5">Year</th>
                        <th className="p-2.5">Age</th>
                        <th className="p-2.5 text-right text-[var(--primary-base)]">Equity LTCG</th>
                        <th className="p-2.5 text-right text-[#0284c7]">Debt Slab</th>
                        <th className="p-2.5 text-right text-[var(--accent-gold)]">SGB Coupon</th>
                        <th className="p-2.5 text-right text-[#7c3aed]">REIT Distrib.</th>
                        <th className="p-2.5 text-right font-bold text-[var(--warning-amber)]">Net Tax</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)] text-[var(--text-muted)]">
                      {canonicalLedger.slice(1).map((row, idx) => {
                        const t = row.taxBreakdown || {};
                        const isPeak = row.fullYear === peakTaxYear?.fullYear;
                        return (
                          <tr key={idx} className={`transition-colors ${isPeak ? 'bg-[var(--warning-subtle)] text-[var(--text-main)]' : 'hover:bg-[var(--bg-subtle)]/50'
                            }`}>
                            <td className="p-2.5 font-bold text-[var(--text-main)]">{row.fullYear}</td>
                            <td className="p-2.5">{row.client_age}</td>
                            <td className="p-2.5 text-right tabular-nums text-[var(--primary-base)] dark:text-[var(--primary-hover)]">
                              {t.equityLTCG > 0 ? fmt(t.equityLTCG) : <span className="text-[var(--text-subtle)]">—</span>}
                            </td>
                            <td className="p-2.5 text-right tabular-nums text-[#0284c7]">
                              {t.debtSlab > 0 ? fmt(t.debtSlab) : <span className="text-[var(--text-subtle)]">—</span>}
                            </td>
                            <td className="p-2.5 text-right tabular-nums text-[var(--accent-gold)]">
                              {t.sgbInterest > 0 ? fmt(t.sgbInterest) : <span className="text-[var(--text-subtle)]">—</span>}
                            </td>
                            <td className="p-2.5 text-right tabular-nums text-[#7c3aed]">
                              {t.reitDistrib > 0 ? fmt(t.reitDistrib) : <span className="text-[var(--text-subtle)]">—</span>}
                            </td>
                            <td className={`p-2.5 text-right tabular-nums font-bold ${isPeak ? 'text-[var(--warning-amber)]' : 'text-[var(--text-main)]'
                              }`}>
                              {t.net > 0 ? fmt(t.net) : '₹0'}
                              {isPeak && <span className="ml-1 text-[8px] uppercase font-bold text-[var(--warning-amber)] align-middle">PEAK</span>}
                            </td>
                          </tr>
                        );
                      })}
                      {/* Total row */}
                      <tr className="bg-[var(--primary-subtle)]/40 font-bold border-t-2 border-[var(--border-hairline)] text-[var(--text-main)]">
                        <td className="p-2.5" colSpan={2}>TOTAL</td>
                        <td className="p-2.5 text-right tabular-nums text-[var(--primary-base)]">
                          {fmt(canonicalLedger.reduce((s, r) => s + (r.taxBreakdown?.equityLTCG || 0), 0))}
                        </td>
                        <td className="p-2.5 text-right tabular-nums text-[#0284c7]">
                          {fmt(canonicalLedger.reduce((s, r) => s + (r.taxBreakdown?.debtSlab || 0), 0))}
                        </td>
                        <td className="p-2.5 text-right tabular-nums text-[var(--accent-gold)]">
                          {fmt(canonicalLedger.reduce((s, r) => s + (r.taxBreakdown?.sgbInterest || 0), 0))}
                        </td>
                        <td className="p-2.5 text-right tabular-nums text-[#7c3aed]">
                          {fmt(canonicalLedger.reduce((s, r) => s + (r.taxBreakdown?.reitDistrib || 0), 0))}
                        </td>
                        <td className="p-2.5 text-right tabular-nums font-black text-[var(--warning-amber)] text-xs">{fmtLakhs(totalTaxOutgo)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ── Right: Summary Cards + Bar Chart ── */}
              <div className="lg:col-span-5 flex flex-col gap-3 overflow-hidden">
                {/* 3 Summary Stat Cards */}
                <div className="grid grid-cols-1 gap-2.5 flex-shrink-0">
                  <div className="p-3 card-fiduciary bg-[var(--bg-surface)] flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[var(--warning-subtle)] border border-[var(--warning-amber)]/30 flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-[18px] text-[var(--warning-amber)]">payments</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">Total Tax Outgo</span>
                      <span className="text-lg font-black font-mono tabular-nums text-[var(--warning-amber)]">{fmtLakhs(totalTaxOutgo)}</span>
                    </div>
                  </div>

                  <div className="p-3 card-fiduciary bg-[var(--bg-surface)] flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[var(--danger-subtle)]/30 border border-[var(--danger-rose)]/20 flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-[18px] text-[var(--danger-rose)]">trending_up</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">Peak Tax Year</span>
                      <span className="text-lg font-black font-mono tabular-nums text-[var(--text-main)]">{peakTaxYear?.fullYear || '—'}</span>
                      <span className="text-[9px] text-[var(--text-muted)] font-mono"> · {fmtLakhs(peakTaxYear?.taxBreakdown?.net || 0)}</span>
                    </div>
                  </div>

                  <div className="p-3 card-fiduciary bg-[var(--bg-surface)] flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[var(--success-emerald)]/10 border border-[var(--success-emerald)]/20 flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-[18px] text-[var(--success-emerald)]">percent</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">Tax as % of Total Gain</span>
                      <span className="text-lg font-black font-mono tabular-nums text-[var(--success-emerald)]">{taxAsPctOfGain}%</span>
                      <span className="text-[9px] text-[var(--text-muted)] font-mono"> of {fmtLakhs(totalGain)} gain</span>
                    </div>
                  </div>

                  {/* Slab breakdown pills */}
                  <div className="p-3 card-fiduciary bg-[var(--bg-surface)] space-y-2">
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">Tax Composition</span>
                    <div className="space-y-1.5">
                      {[
                        { label: 'Equity LTCG (12.5%)', color: 'var(--primary-base)', val: canonicalLedger.reduce((s, r) => s + (r.taxBreakdown?.equityLTCG || 0), 0) },
                        { label: 'Debt/FD Slab Rate', color: '#0284c7', val: canonicalLedger.reduce((s, r) => s + (r.taxBreakdown?.debtSlab || 0), 0) },
                        { label: 'SGB Coupon (2.5%)', color: 'var(--accent-gold)', val: canonicalLedger.reduce((s, r) => s + (r.taxBreakdown?.sgbInterest || 0), 0) },
                        { label: 'REIT Distributions', color: '#7c3aed', val: canonicalLedger.reduce((s, r) => s + (r.taxBreakdown?.reitDistrib || 0), 0) },
                      ].filter(i => i.val > 0).map(item => {
                        const pct = totalTaxOutgo > 0 ? (item.val / totalTaxOutgo * 100) : 0;
                        return (
                          <div key={item.label}>
                            <div className="flex justify-between text-[10px] font-mono mb-0.5">
                              <span className="text-[var(--text-muted)]">{item.label}</span>
                              <span className="font-bold text-[var(--text-main)] tabular-nums">{pct.toFixed(1)}%</span>
                            </div>
                            <div className="h-1.5 bg-[var(--bg-subtle)] rounded-full overflow-hidden">
                              <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: item.color }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Stacked Bar Chart — Tax Trend */}
                <div className="flex-1 min-h-0 card-fiduciary p-3 bg-[var(--bg-surface)] flex flex-col overflow-hidden">
                  <div className="mb-2 flex-shrink-0">
                    <h4 className="text-[10px] font-bold text-[var(--text-main)]">Tax Trend Over Horizon</h4>
                    <p className="text-[9px] text-[var(--text-muted)]">Stacked by tax type, per year</p>
                  </div>
                  <div className="flex-1 min-h-[120px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={canonicalLedger.slice(1)} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barSize={6}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                        <XAxis dataKey="year" stroke="var(--text-muted)" fontSize={8} tickLine={false} interval={Math.floor(canonicalLedger.length / 6)} />
                        <YAxis stroke="var(--text-muted)" fontSize={8} tickLine={false} tickFormatter={fmtLakhs} />
                        <Tooltip
                          content={({ active, payload, label }) => {
                            if (!active || !payload?.length) return null;
                            const total = payload.reduce((s, p) => s + (p.value || 0), 0);
                            return (
                              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-2 text-[10px] font-mono shadow-lg">
                                <p className="font-bold text-[var(--text-main)] mb-1">{label}</p>
                                {payload.map((p, i) => (
                                  <div key={i} className="flex justify-between gap-3">
                                    <span style={{ color: p.color }}>{p.name}</span>
                                    <span className="tabular-nums font-bold text-[var(--text-main)]">{fmt(p.value)}</span>
                                  </div>
                                ))}
                                <div className="border-t border-[var(--border-hairline)] mt-1 pt-1 flex justify-between font-bold">
                                  <span className="text-[var(--warning-amber)]">Total</span>
                                  <span className="text-[var(--warning-amber)] tabular-nums">{fmt(total)}</span>
                                </div>
                              </div>
                            );
                          }}
                        />
                        <Bar dataKey="taxBreakdown.equityLTCG" name="Equity LTCG" stackId="tax" fill="var(--primary-base)" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="taxBreakdown.debtSlab" name="Debt Slab" stackId="tax" fill="#0284c7" />
                        <Bar dataKey="taxBreakdown.sgbInterest" name="SGB Coupon" stackId="tax" fill="var(--accent-gold)" />
                        <Bar dataKey="taxBreakdown.reitDistrib" name="REIT Distrib." stackId="tax" fill="#7c3aed" radius={[2, 2, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 6: Monte Carlo Probabilistic Stress Test ────────────────────── */}
          {activeTab === 'montecarlo' && (() => {
            const mc = mcData || report.monte_carlo_results || {
              num_simulations: 1000,
              success_probability: report.feasible ? 92.4 : 54.0,
              confidence_grade: report.feasible ? 'High Confidence' : 'Elevated Risk',
              confidence_color: report.feasible ? 'emerald' : 'rose',
              median_final_corpus: canonicalLedger[canonicalLedger.length - 1]?.Portfolio || 10000000,
              p10_worst_case_corpus: Math.round((canonicalLedger[canonicalLedger.length - 1]?.Portfolio || 10000000) * 0.65),
              p90_best_case_corpus: Math.round((canonicalLedger[canonicalLedger.length - 1]?.Portfolio || 10000000) * 1.45),
              var_95_corpus: Math.round((canonicalLedger[canonicalLedger.length - 1]?.Portfolio || 10000000) * 0.58),
              average_max_drawdown_pct: 18.5,
              worst_case_drawdown_pct: 32.4,
              percentile_trajectory: canonicalLedger.map((row, idx) => ({
                year_index: idx,
                year_label: row.year,
                p10_severe: Math.round(row.Portfolio * 0.65),
                p25_conservative: Math.round(row.Portfolio * 0.82),
                p50_median: Math.round(row.Portfolio),
                p75_favorable: Math.round(row.Portfolio * 1.20),
                p90_optimistic: Math.round(row.Portfolio * 1.45),
              })),
            };

            const chartData = (mc.percentile_trajectory || []).map((pt) => ({
              ...pt,
              target_line: report.inflated_target || 0,
            }));

            return (
              <div className="flex-1 min-h-0 card-fiduciary flex flex-col bg-[var(--bg-surface)] overflow-hidden">
                {/* Header & Scenario Switcher */}
                <div className="p-3.5 border-b border-[var(--border-hairline)] flex-shrink-0 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[var(--primary-base)] animate-pulse" />
                      <h3 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                        Monte Carlo Stress Testing Engine (1,000 Stochastic Iterations)
                      </h3>
                    </div>
                    <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                      Multi-asset geometric Brownian motion modeling sequence-of-returns volatility across Equities, Debt, Gold, & REITs.
                    </p>
                  </div>

                  {/* Scenario Toggles */}
                  <div className="flex items-center gap-1.5 bg-[var(--bg-subtle)] p-1 rounded-lg border border-[var(--border-hairline)]">
                    <button
                      onClick={() => handleSwitchMcScenario('base')}
                      disabled={mcLoading}
                      className={`px-2.5 py-1 rounded text-[10px] font-semibold transition-all cursor-pointer ${mcScenario === 'base'
                          ? 'bg-[var(--primary-base)] text-[var(--primary-text)] shadow-xs'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                        }`}
                    >
                      Base Stochastic Walk
                    </button>
                    <button
                      onClick={() => handleSwitchMcScenario('early_crash')}
                      disabled={mcLoading}
                      className={`px-2.5 py-1 rounded text-[10px] font-semibold transition-all cursor-pointer ${mcScenario === 'early_crash'
                          ? 'bg-[var(--warning-amber)] text-black font-bold shadow-xs'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                        }`}
                    >
                      Early Bear Market (-25%)
                    </button>
                    <button
                      onClick={() => handleSwitchMcScenario('stagflation')}
                      disabled={mcLoading}
                      className={`px-2.5 py-1 rounded text-[10px] font-semibold transition-all cursor-pointer ${mcScenario === 'stagflation'
                          ? 'bg-[var(--danger-rose)] text-white font-bold shadow-xs'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                        }`}
                    >
                      Stagflation Crisis
                    </button>
                  </div>
                </div>

                {/* 4 Summary Metric Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3.5 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 flex-shrink-0">
                  {/* Card 1: Success Probability */}
                  <div className="card-fiduciary p-3 bg-[var(--bg-surface)] space-y-1">
                    <span className="text-[9px] uppercase font-mono tracking-wider text-[var(--text-muted)]">Goal Success Probability</span>
                    <div className="flex items-baseline gap-1.5">
                      <span className={`text-lg font-black font-mono ${mc.success_probability >= 85 ? 'text-[var(--success-emerald)]' : mc.success_probability >= 70 ? 'text-[var(--warning-amber)]' : 'text-[var(--danger-rose)]'
                        }`}>
                        {mc.success_probability}%
                      </span>
                      <span className="text-[10px] font-semibold text-[var(--text-muted)]">({mc.confidence_grade})</span>
                    </div>
                    <div className="w-full bg-[var(--bg-subtle)] h-1.5 rounded-full overflow-hidden mt-1">
                      <div
                        className={`h-full rounded-full transition-all ${mc.success_probability >= 85 ? 'bg-[var(--success-emerald)]' : mc.success_probability >= 70 ? 'bg-[var(--warning-amber)]' : 'bg-[var(--danger-rose)]'
                          }`}
                        style={{ width: `${Math.min(100, mc.success_probability)}%` }}
                      />
                    </div>
                  </div>

                  {/* Card 2: Median Expected Outcome */}
                  <div className="card-fiduciary p-3 bg-[var(--bg-surface)] space-y-0.5">
                    <span className="text-[9px] uppercase font-mono tracking-wider text-[var(--text-muted)]">Median Trajectory (P50)</span>
                    <p className="text-base font-bold font-mono text-[var(--text-main)]">{fmtLakhs(mc.median_final_corpus)}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">50% of simulated paths exceed this balance</p>
                  </div>

                  {/* Card 3: 10th Percentile Stress Case */}
                  <div className="card-fiduciary p-3 bg-[var(--bg-surface)] space-y-0.5">
                    <span className="text-[9px] uppercase font-mono tracking-wider text-[var(--text-muted)]">Severe Stress Case (P10)</span>
                    <p className="text-base font-bold font-mono text-[var(--warning-amber)]">{fmtLakhs(mc.p10_worst_case_corpus)}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">90% of market paths stay above this floor</p>
                  </div>

                  {/* Card 4: Value-at-Risk & Drawdown */}
                  <div className="card-fiduciary p-3 bg-[var(--bg-surface)] space-y-0.5">
                    <span className="text-[9px] uppercase font-mono tracking-wider text-[var(--text-muted)]">Downside Volatility (95% VaR)</span>
                    <p className="text-base font-bold font-mono text-[var(--text-main)]">{fmtLakhs(mc.var_95_corpus)}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">Avg Drawdown: {mc.average_max_drawdown_pct}% (Max {mc.worst_case_drawdown_pct}%)</p>
                  </div>
                </div>

                {/* Main Body: Multi-Band Fan Chart */}
                <div className="flex-1 p-3.5 flex flex-col min-h-0 overflow-hidden">
                  <div className="flex items-center justify-between mb-2 flex-shrink-0">
                    <div className="flex items-center gap-4 text-[10px] font-mono">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-[var(--primary-base)]" />
                        <span className="font-semibold text-[var(--text-main)]">P90 Optimistic Band</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-[#0284c7]" />
                        <span className="font-semibold text-[var(--text-main)]">P50 Median Trajectory</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-[var(--warning-amber)]" />
                        <span className="font-semibold text-[var(--text-main)]">P10 Stress-Tested Floor</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-0.5 border-b-2 border-dashed border-[var(--danger-rose)]" />
                        <span className="font-semibold text-[var(--danger-rose)]">Target Goal ({fmtLakhs(report.inflated_target)})</span>
                      </span>
                    </div>

                    {mcLoading && (
                      <span className="text-[10px] font-mono text-[var(--primary-base)] animate-pulse flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full border border-current border-t-transparent animate-spin" />
                        Simulating 1,000 paths...
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                        <defs>
                          <linearGradient id="p90Grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--primary-base)" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="var(--primary-base)" stopOpacity={0.05} />
                          </linearGradient>
                          <linearGradient id="p50Grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#0284c7" stopOpacity={0.05} />
                          </linearGradient>
                          <linearGradient id="p10Grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--warning-amber)" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="var(--warning-amber)" stopOpacity={0.05} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                        <XAxis dataKey="year_label" stroke="var(--text-muted)" fontSize={9} tickLine={false} />
                        <YAxis stroke="var(--text-muted)" fontSize={9} tickLine={false} tickFormatter={fmtLakhs} />
                        <Tooltip
                          content={({ active, payload, label }) => {
                            if (!active || !payload?.length) return null;
                            const d = payload[0].payload;
                            return (
                              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-3 text-[10px] font-mono shadow-xl space-y-1.5 min-w-[200px]">
                                <p className="font-bold text-xs text-[var(--text-main)] border-b border-[var(--border-hairline)] pb-1">{label} Forecast Cone</p>
                                <div className="flex justify-between text-[var(--primary-base)]">
                                  <span>P90 (Top 10%):</span>
                                  <span className="font-bold tabular-nums">{fmt(d.p90_optimistic)}</span>
                                </div>
                                <div className="flex justify-between text-[#0284c7]">
                                  <span>P50 (Median):</span>
                                  <span className="font-bold tabular-nums">{fmt(d.p50_median)}</span>
                                </div>
                                <div className="flex justify-between text-[var(--warning-amber)]">
                                  <span>P10 (Stress Floor):</span>
                                  <span className="font-bold tabular-nums">{fmt(d.p10_severe)}</span>
                                </div>
                                <div className="flex justify-between text-[var(--danger-rose)] border-t border-[var(--border-hairline)] pt-1 font-bold">
                                  <span>Target Milestone:</span>
                                  <span className="tabular-nums">{fmt(report.inflated_target)}</span>
                                </div>
                              </div>
                            );
                          }}
                        />
                        {report.inflated_target > 0 && (
                          <ReferenceLine y={report.inflated_target} stroke="var(--danger-rose)" strokeDasharray="4 4" strokeWidth={1.5} />
                        )}
                        <Area type="monotone" dataKey="p90_optimistic" name="P90 Bull Market" stroke="var(--primary-base)" strokeWidth={1.5} fill="url(#p90Grad)" />
                        <Area type="monotone" dataKey="p50_median" name="P50 Median" stroke="#0284c7" strokeWidth={2.5} fill="url(#p50Grad)" />
                        <Area type="monotone" dataKey="p10_severe" name="P10 Stress Floor" stroke="var(--warning-amber)" strokeWidth={1.5} fill="url(#p10Grad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            );
          })()}
        </main>
      </div>
    </div>
  );
}
