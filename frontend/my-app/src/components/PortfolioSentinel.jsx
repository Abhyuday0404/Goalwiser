import React, { useState, useEffect } from 'react';

// Formatting helpers
const fmt = (v) => {
  if (v === null || v === undefined || isNaN(v)) return '₹0';
  return '₹' + Math.round(v).toLocaleString('en-IN');
};

const CATEGORY_COLORS = {
  Equity: '#059669', // Emerald
  Debt: '#2563eb',   // Blue
  Gold: '#d97706',   // Amber
  REIT: '#7c3aed',   // Purple
};

export default function PortfolioSentinel() {
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  // Statement Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [statementFile, setStatementFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState(null);

  // Manual Add Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedScheme, setSelectedScheme] = useState(null);
  const [newUnits, setNewUnits] = useState('');
  const [newBuyNav, setNewBuyNav] = useState('');
  const [savingHolding, setSavingHolding] = useState(false);

  // Fetch verified portfolio summary
  const fetchSummary = async () => {
    try {
      setError(null);
      const url = `http://localhost:8000/api/portfolio/summary`;
      const token = localStorage.getItem('goalwiser_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const res = await fetch(url, { headers });
      if (res.status === 401) {
        setError('Sign in to see your portfolio.');
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error('Failed to fetch portfolio summary:', err);
      setError('Unable to retrieve portfolio data. Ensure the backend server is running.');
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  // Trigger 9:00 PM AMFI Sync
  const handleSyncAMFI = async () => {
    setSyncing(true);
    try {
      const token = localStorage.getItem('goalwiser_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch('http://localhost:8000/api/portfolio/sync-navs', {
        method: 'POST',
        headers,
      });
      if (!res.ok) throw new Error('Sync failed');
      const json = await res.json();
      if (json.summary) setData(json.summary);
    } catch (err) {
      alert('Error synchronizing with AMFI: ' + err.message);
    } finally {
      setSyncing(false);
    }
  };

  // Upload Statement (CAS PDF, CSV, Excel)
  const handleUploadStatement = async (e) => {
    e.preventDefault();
    if (!statementFile) {
      alert('Please select a statement file (CAMS/KFintech CAS PDF or CSV/Excel).');
      return;
    }
    setUploading(true);
    setUploadMessage(null);
    try {
      const token = localStorage.getItem('goalwiser_token');
      const formData = new FormData();
      formData.append('file', statementFile);

      const res = await fetch('http://localhost:8000/api/portfolio/upload-statement', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      if (!res.ok) throw new Error('Upload failed with status ' + res.status);
      const json = await res.json();
      if (json.summary) {
        setData(json.summary);
        setShowUploadModal(false);
        setStatementFile(null);
        alert(`Successfully parsed and imported ${json.imported_count || 0} mutual fund holdings from your statement!`);
      }
    } catch (err) {
      setUploadMessage('Error parsing statement: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  // Delete holding
  const handleDeleteHolding = async (holdingId) => {
    if (!window.confirm('Remove this holding from your portfolio?')) return;
    try {
      const token = localStorage.getItem('goalwiser_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`http://localhost:8000/api/portfolio/holdings/${holdingId}`, {
        method: 'DELETE',
        headers,
      });
      const json = await res.json();
      if (json.summary) setData(json.summary);
    } catch (err) {
      alert('Failed to delete holding: ' + err.message);
    }
  };

  // Live scheme search autocomplete
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`http://localhost:8000/api/portfolio/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const list = await res.json();
          setSearchResults(list);
        }
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Save manual holding
  const handleSaveHolding = async (e) => {
    e.preventDefault();
    if (!selectedScheme || !newUnits || !newBuyNav) {
      alert('Please select a fund and provide valid units and buy NAV.');
      return;
    }
    setSavingHolding(true);
    try {
      const token = localStorage.getItem('goalwiser_token');
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      const payload = {
        scheme_code: selectedScheme.scheme_code,
        scheme_name: selectedScheme.scheme_name,
        category: selectedScheme.category,
        units: parseFloat(newUnits),
        avg_buy_nav: parseFloat(newBuyNav),
      };
      const res = await fetch('http://localhost:8000/api/portfolio/holdings', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.summary) {
        setData(json.summary);
        setShowAddModal(false);
        setSelectedScheme(null);
        setSearchQuery('');
        setNewUnits('');
        setNewBuyNav('');
      }
    } catch (err) {
      alert('Error saving holding: ' + err.message);
    } finally {
      setSavingHolding(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-12 text-[var(--text-main)]">
        <div className="card-fiduciary p-8 max-w-sm w-full text-center space-y-4">
          <div className="w-8 h-8 border-2 border-[var(--primary-base)] border-t-transparent rounded-full animate-spin mx-auto" />
          <h3 className="text-base font-bold text-[var(--text-main)]">Loading MF Tracker</h3>
          <p className="text-xs text-[var(--text-muted)]">Verifying portfolio state against AMFI closing registry...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-md mx-auto text-center space-y-4">
        <span className="material-symbols-outlined text-4xl text-[var(--danger-rose)]">error</span>
        <h3 className="text-base font-bold text-[var(--text-main)]">MF Tracker Error</h3>
        <p className="text-xs text-[var(--text-muted)]">{error || 'Failed to load portfolio'}</p>
        <button onClick={() => fetchSummary()} className="btn-primary text-xs px-4 py-2">
          Retry
        </button>
      </div>
    );
  }

  const {
    has_statement,
    total_invested,
    total_current_value,
    total_pnl,
    total_pnl_pct,
    daily_pnl,
    daily_pnl_pct,
    category_split,
    target_allocation,
    holdings = [],
    alerts = [],
    last_sync_time,
    is_balanced,
  } = data;

  const hasHoldings = has_statement && holdings && holdings.length > 0;
  const isDailyProfit = daily_pnl >= 0;
  const isTotalProfit = total_pnl >= 0;

  return (
    <div className="space-y-6 pb-12">
      {/* ── 1. MF TRACKER HEADER & 9:00 PM STATUS BANNER ─────────────────────────── */}
      <div className="card-fiduciary p-4 bg-gradient-to-r from-[var(--bg-surface)] via-[var(--bg-subtle)] to-[var(--bg-surface)] border border-[var(--border-hairline)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 border border-emerald-500/20">
            <span className="material-symbols-outlined text-2xl">monitoring</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold tracking-tight text-[var(--text-main)]">
                MF Tracker
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                Official 9:00 PM AMFI Feed
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Verified ground truth from official AMFI closing NAV registry (<span className="font-mono text-[11px]">api.mfapi.in</span>). Zero synthetic estimates.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {hasHoldings && (
            <button
              onClick={handleSyncAMFI}
              disabled={syncing}
              className="px-3 py-1.5 rounded-md text-xs font-semibold btn-primary flex items-center gap-1.5 shadow-xs cursor-pointer"
              title="Fetch today's verified 9:00 PM closing NAVs from AMFI"
            >
              <span className={`material-symbols-outlined text-[16px] ${syncing ? 'animate-spin' : ''}`}>
                sync
              </span>
              <span>{syncing ? 'Syncing AMFI...' : "Sync Today's Closing NAVs"}</span>
            </button>
          )}

          <button
            onClick={() => setShowUploadModal(true)}
            className="px-3 py-1.5 rounded-md text-xs font-semibold btn-secondary flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">upload_file</span>
            <span>Upload Statement</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-3 py-1.5 rounded-md text-xs font-semibold btn-secondary flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>+ Add Fund</span>
          </button>
        </div>
      </div>

      {/* ── 2. EMPTY STATE: STATEMENT TO BE ADDED ─────────────────────────────────── */}
      {!hasHoldings ? (
        <div className="card-fiduciary border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center mx-auto">
            <span className="material-symbols-outlined text-3xl">receipt_long</span>
          </div>

          <div className="max-w-md mx-auto space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              Statement to be added
            </div>
            <h3 className="text-xl font-extrabold text-[var(--text-main)] tracking-tight">
              Statement to be added
            </h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              You have not added your mutual fund holdings yet. Upload your CAMS or KFintech Consolidated Account Statement (CAS), or add your funds manually to track your portfolio against verified 9:00 PM AMFI closing NAVs.
            </p>
          </div>

          {/* Action Choice Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto pt-2">
            <div
              onClick={() => setShowUploadModal(true)}
              className="p-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--primary-base)] transition-all cursor-pointer text-left space-y-2 group"
            >
              <div className="w-9 h-9 rounded-lg bg-[var(--primary-base)]/10 text-[var(--primary-base)] flex items-center justify-center font-bold">
                <span className="material-symbols-outlined text-[20px]">upload_file</span>
              </div>
              <h4 className="text-sm font-bold text-[var(--text-main)] group-hover:text-[var(--primary-base)] transition-colors">
                Upload Statement (CAS)
              </h4>
              <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                Upload your CAMS / KFintech Consolidated Account Statement in PDF, CSV, or Excel format.
              </p>
            </div>

            <div
              onClick={() => setShowAddModal(true)}
              className="p-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--primary-base)] transition-all cursor-pointer text-left space-y-2 group"
            >
              <div className="w-9 h-9 rounded-lg bg-[var(--primary-base)]/10 text-[var(--primary-base)] flex items-center justify-center font-bold">
                <span className="material-symbols-outlined text-[20px]">add_circle</span>
              </div>
              <h4 className="text-sm font-bold text-[var(--text-main)] group-hover:text-[var(--primary-base)] transition-colors">
                + Add Fund Manually
              </h4>
              <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                Search and add any Indian mutual fund with live AMFI autocomplete, units, and purchase NAV.
              </p>
            </div>
          </div>

          {/* Explanation of how 9:00 PM AMFI Tracking operates */}
          <div className="pt-6 border-t border-[var(--border-hairline)] max-w-2xl mx-auto text-left space-y-3">
            <h5 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider font-mono">
              How MF Tracker Operates (Zero Guesswork)
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[var(--text-muted)]">
              <div className="p-3 rounded-lg bg-[var(--bg-subtle)] space-y-1">
                <span className="font-mono text-[10px] font-bold text-[var(--primary-base)]">01. ONE-TIME INPUT</span>
                <p className="leading-snug">You upload your statement once. Units and purchase costs are securely recorded.</p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-subtle)] space-y-1">
                <span className="font-mono text-[10px] font-bold text-[var(--primary-base)]">02. 9:00 PM SYNC</span>
                <p className="leading-snug">Every evening at 9 PM IST, official AMFI closing NAVs are matched with 100% mathematical certainty.</p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-subtle)] space-y-1">
                <span className="font-mono text-[10px] font-bold text-[var(--primary-base)]">03. SILENT SENTINEL</span>
                <p className="leading-snug">Stays completely quiet when balanced; speaks only when your asset mix drifts beyond ±5%.</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ── 3. REAL VERIFIED PORTFOLIO METRICS & HOLDINGS ────────────────────────── */
        <>
          {/* Fiduciary Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card-fiduciary p-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
              <div className="flex items-center justify-between text-[var(--text-muted)]">
                <span className="text-[11px] font-semibold uppercase tracking-wider font-mono">
                  Total Portfolio Value
                </span>
                <span className="material-symbols-outlined text-[18px]">account_balance_wallet</span>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-[var(--text-main)] font-mono tabular-nums">
                {fmt(total_current_value)}
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-[var(--border-hairline)] text-xs font-mono">
                <span className="text-[var(--text-muted)]">Invested: {fmt(total_invested)}</span>
                <span className={`font-semibold ${isTotalProfit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {isTotalProfit ? '+' : ''}{fmt(total_pnl)} ({total_pnl_pct >= 0 ? '+' : ''}{total_pnl_pct}%)
                </span>
              </div>
            </div>

            <div className="card-fiduciary p-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
              <div className="flex items-center justify-between text-[var(--text-muted)]">
                <span className="text-[11px] font-semibold uppercase tracking-wider font-mono">
                  Today's Day-End Move
                </span>
                <span className={`material-symbols-outlined text-[18px] ${isDailyProfit ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {isDailyProfit ? 'north_east' : 'south_east'}
                </span>
              </div>
              <div className={`text-2xl font-extrabold tracking-tight font-mono tabular-nums ${isDailyProfit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {isDailyProfit ? '+' : ''}{fmt(daily_pnl)}
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-[var(--border-hairline)] text-xs font-mono">
                <span className="text-[var(--text-muted)]">Day Change</span>
                <span className={`font-semibold ${isDailyProfit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {isDailyProfit ? '+' : ''}{daily_pnl_pct}%
                </span>
              </div>
            </div>

            <div className="card-fiduciary p-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
              <div className="flex items-center justify-between text-[var(--text-muted)]">
                <span className="text-[11px] font-semibold uppercase tracking-wider font-mono">
                  Allocation Tolerance
                </span>
                <span className="material-symbols-outlined text-[18px]">balance</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${is_balanced ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                <span className="text-base font-bold text-[var(--text-main)]">
                  {is_balanced ? 'Balanced' : 'Drift Detected'}
                </span>
              </div>
              <div className="pt-1 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                Band: <span className="font-mono text-[var(--text-main)] font-semibold">±5% Tolerance</span> from plan
              </div>
            </div>

            <div className="card-fiduciary p-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
              <div className="flex items-center justify-between text-[var(--text-muted)]">
                <span className="text-[11px] font-semibold uppercase tracking-wider font-mono">
                  Holdings Count
                </span>
                <span className="material-symbols-outlined text-[18px] text-[var(--primary-base)]">
                  folder_open
                </span>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-[var(--text-main)] font-mono tabular-nums">
                {holdings.length} Funds
              </div>
              <div className="pt-1 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)] truncate">
                Sync Date: {last_sync_time}
              </div>
            </div>
          </div>

          {/* Sentinel Alert Feed (Only displayed when actual alerts exist) */}
          {alerts && alerts.length > 0 && (
            <div className="card-fiduciary border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
              <div className="p-3.5 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[var(--primary-base)]">shield_person</span>
                  <h4 className="text-xs font-bold text-[var(--text-main)]">
                    Sentinel Fiduciary Notice
                  </h4>
                </div>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  Speaks only when meaningful movement occurs
                </span>
              </div>

              <div className="p-4 space-y-3">
                {alerts.map((alert, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border ${
                      alert.severity === 'warning'
                        ? 'bg-amber-500/5 border-amber-500/30'
                        : alert.severity === 'info'
                        ? 'bg-rose-500/5 border-rose-500/30'
                        : 'bg-emerald-500/5 border-emerald-500/30'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-xl text-[var(--text-main)] mt-0.5">
                        {alert.severity === 'warning' ? 'warning' : 'info'}
                      </span>
                      <div className="space-y-1 flex-1">
                        <h5 className="text-xs font-bold text-[var(--text-main)]">{alert.title}</h5>
                        <p className="text-xs text-[var(--text-muted)] leading-relaxed">{alert.message}</p>
                        {alert.action_recommendation && (
                          <div className="mt-2 pt-2 border-t border-[var(--border-hairline)] text-xs font-medium text-[var(--text-main)]">
                            <span className="text-[10px] font-mono uppercase text-[var(--primary-base)] font-bold mr-1.5">Action:</span>
                            {alert.action_recommendation}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4-Bucket Asset Allocation vs Target */}
          <div className="card-fiduciary p-5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
              <div>
                <h4 className="text-xs font-bold text-[var(--text-main)] flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-[var(--primary-base)]">donut_large</span>
                  4-Bucket Allocation vs Lakshya Target
                </h4>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Tolerance Band: ±5%. Rebalancing advisory triggers if actual allocation drifts beyond this threshold.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {['Equity', 'Debt', 'Gold', 'REIT'].map((cat) => {
                const actual = category_split[cat] || 0.0;
                const target = target_allocation[cat] || 0.0;
                const drift = actual - target;
                const isDrifted = Math.abs(drift) >= 5.0;
                const color = CATEGORY_COLORS[cat];

                return (
                  <div
                    key={cat}
                    className={`p-3.5 rounded-xl border ${
                      isDrifted
                        ? 'border-amber-500/50 bg-amber-500/5'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                        <span className="text-xs font-bold text-[var(--text-main)]">{cat}</span>
                      </div>
                      {isDrifted ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                          Drift {drift > 0 ? '+' : ''}{drift.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                          Within ±5%
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline justify-between mb-1">
                      <span className="text-xl font-extrabold text-[var(--text-main)] font-mono tabular-nums">
                        {actual}%
                      </span>
                      <span className="text-[11px] font-mono text-[var(--text-muted)]">
                        Target: {target}%
                      </span>
                    </div>

                    <div className="relative w-full h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden mt-2">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, actual)}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Holdings Breakdown Table */}
          <div className="card-fiduciary border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
            <div className="p-4 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-[var(--text-main)]">
                  Verified Mutual Fund Holdings (Official AMFI Registry)
                </h4>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  Units held × Official day-end closing NAV = Mathematical truth
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[10px] uppercase font-mono tracking-wider text-[var(--text-muted)]">
                    <th className="py-2.5 px-4 font-semibold">Scheme Name</th>
                    <th className="py-2.5 px-3 font-semibold">Bucket</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Units</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Avg Buy NAV</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Closing NAV</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Today's Move</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Current Value</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Total P&L</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {holdings.map((h) => {
                    const dayChg = (h.latest_nav || 0) - (h.prev_nav || h.latest_nav || 0);
                    const isDayUp = dayChg >= 0;
                    const isTotalUp = h.pnl >= 0;
                    const catColor = CATEGORY_COLORS[h.category] || '#059669';

                    return (
                      <tr key={h.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[var(--text-main)] leading-snug">
                            {h.scheme_name}
                          </div>
                          <div className="text-[10px] font-mono text-[var(--text-muted)] mt-0.5">
                            Code: {h.scheme_code}
                            {h.latest_nav_date && ` • NAV Date: ${h.latest_nav_date}`}
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-mono font-bold"
                            style={{
                              color: catColor,
                              backgroundColor: `${catColor}15`,
                              border: `1px solid ${catColor}30`,
                            }}
                          >
                            {h.category}
                          </span>
                        </td>

                        <td className="py-3 px-3 text-right font-mono text-[var(--text-main)] tabular-nums">
                          {h.units.toLocaleString('en-IN', { maximumFractionDigits: 3 })}
                        </td>

                        <td className="py-3 px-3 text-right font-mono text-[var(--text-muted)] tabular-nums">
                          ₹{h.avg_buy_nav.toFixed(2)}
                        </td>

                        <td className="py-3 px-3 text-right font-mono font-semibold text-[var(--text-main)] tabular-nums">
                          ₹{h.latest_nav ? h.latest_nav.toFixed(2) : '—'}
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          <span className={`inline-flex items-center gap-0.5 font-medium ${isDayUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                            {isDayUp ? '+' : ''}{(h.daily_pnl_pct || 0).toFixed(2)}%
                          </span>
                        </td>

                        <td className="py-3 px-3 text-right font-mono font-bold text-[var(--text-main)] tabular-nums">
                          {fmt(h.current_value)}
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          <div className={`font-semibold ${isTotalUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                            {isTotalUp ? '+' : ''}{fmt(h.pnl)}
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)]">
                            {isTotalUp ? '+' : ''}{(h.pnl_pct || 0).toFixed(1)}%
                          </div>
                        </td>

                        <td className="py-3 px-3 text-center">
                          <button
                            onClick={() => handleDeleteHolding(h.id)}
                            className="text-[var(--text-muted)] hover:text-rose-600 p-1 rounded transition-colors cursor-pointer"
                            title="Remove holding"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── 4. UPLOAD STATEMENT MODAL ────────────────────────────────────────────── */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] card-fiduciary p-6 max-w-lg w-full space-y-4 shadow-2xl border border-[var(--border-hairline)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
              <h3 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-[var(--primary-base)]">upload_file</span>
                Upload Mutual Fund Statement (CAS)
              </h3>
              <button
                onClick={() => setShowUploadModal(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleUploadStatement} className="space-y-4">
              <div className="p-6 border-2 border-dashed border-[var(--border-hairline)] hover:border-[var(--primary-base)] rounded-xl text-center space-y-3 bg-[var(--bg-subtle)] transition-colors">
                <span className="material-symbols-outlined text-4xl text-[var(--primary-base)]">description</span>
                <div>
                  <label htmlFor="cas-file-input" className="text-xs font-bold text-[var(--text-main)] cursor-pointer hover:underline">
                    Click to select CAS PDF / CSV file
                  </label>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">
                    Supports CAMS CAS, KFintech CAS, or portfolio CSV exports.
                  </p>
                </div>
                <input
                  id="cas-file-input"
                  type="file"
                  accept=".pdf,.csv,.xlsx,.txt"
                  onChange={(e) => setStatementFile(e.target.files[0])}
                  className="hidden"
                />
                {statementFile && (
                  <div className="p-2 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono text-xs font-bold border border-emerald-500/20">
                    Selected: {statementFile.name} ({(statementFile.size / 1024).toFixed(1)} KB)
                  </div>
                )}
              </div>

              {uploadMessage && (
                <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs">
                  {uploadMessage}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-3 py-1.5 rounded text-xs btn-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || !statementFile}
                  className="px-4 py-1.5 rounded text-xs btn-primary flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {uploading ? 'Parsing Statement...' : 'Parse & Import Statement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 5. ADD MANUAL HOLDING MODAL WITH AMFI SEARCH ─────────────────────────── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] card-fiduciary p-6 max-w-lg w-full space-y-4 shadow-2xl border border-[var(--border-hairline)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
              <h3 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-[var(--primary-base)]">add_circle</span>
                Add Mutual Fund Holding Manually
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveHolding} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--text-main)]">
                  Search Mutual Fund (AMFI Live Registry)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Type e.g. UTI Nifty 50, Parag Parikh Flexi, HDFC Mid-Cap, ICICI Liquid..."
                    className="w-full px-3 py-2 text-xs rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:outline-hidden focus:border-[var(--primary-base)]"
                  />
                  {searching && (
                    <div className="absolute right-3 top-2.5 w-3.5 h-3.5 border-2 border-[var(--primary-base)] border-t-transparent rounded-full animate-spin" />
                  )}
                </div>

                {searchResults.length > 0 && !selectedScheme && (
                  <div className="max-h-48 overflow-y-auto rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-lg divide-y divide-[var(--border-hairline)]">
                    {searchResults.map((item) => (
                      <button
                        key={item.scheme_code}
                        type="button"
                        onClick={() => {
                          setSelectedScheme(item);
                          setSearchQuery(item.scheme_name);
                          setSearchResults([]);
                        }}
                        className="w-full text-left p-2.5 text-xs hover:bg-[var(--bg-subtle)] transition-colors flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <div className="font-semibold text-[var(--text-main)]">{item.scheme_name}</div>
                          <span className="text-[10px] font-mono text-[var(--text-muted)]">Code: {item.scheme_code}</span>
                        </div>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--bg-subtle)] text-[var(--primary-base)]">
                          {item.category}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {selectedScheme && (
                  <div className="p-2.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-xs flex items-center justify-between">
                    <div>
                      <span className="font-bold text-emerald-700 dark:text-emerald-300">Selected: {selectedScheme.scheme_name}</span>
                      <div className="text-[10px] font-mono text-[var(--text-muted)]">Category: {selectedScheme.category}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedScheme(null)}
                      className="text-xs text-rose-500 underline cursor-pointer"
                    >
                      Change
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--text-main)]">
                    Total Units Held
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    value={newUnits}
                    onChange={(e) => setNewUnits(e.target.value)}
                    placeholder="e.g. 500"
                    required
                    className="w-full px-3 py-2 text-xs rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[var(--text-main)] font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--text-main)]">
                    Average Buy NAV (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={newBuyNav}
                    onChange={(e) => setNewBuyNav(e.target.value)}
                    placeholder="e.g. 125.50"
                    required
                    className="w-full px-3 py-2 text-xs rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[var(--text-main)] font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 rounded text-xs btn-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingHolding || !selectedScheme}
                  className="px-4 py-1.5 rounded text-xs btn-primary flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {savingHolding ? 'Fetching NAV...' : 'Save & Calculate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
