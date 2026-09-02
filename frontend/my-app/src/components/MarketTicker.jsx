import React, { useState, useEffect } from 'react';

const FALLBACK_RATES = [
  { symbol: 'NIFTY 50', name: 'Nifty 50 Index', price: 24365.80, change_pct: 0.52, type: 'index', formatted: '24,365.80' },
  { symbol: 'SENSEX', name: 'BSE Sensex', price: 79940.10, change_pct: 0.48, type: 'index', formatted: '79,940.10' },
  { symbol: 'GOLD 24K', name: 'Gold 24K (10g)', price: 69850.00, change_pct: 0.65, type: 'gold', formatted: '₹69,850/10g' },
  { symbol: 'NIFTY BANK', name: 'Nifty Bank Index', price: 51820.40, change_pct: -0.15, type: 'index', formatted: '51,820.40' },
  { symbol: '10Y G-SEC', name: '10-Year Benchmark Yield', price: 6.85, change_pct: -0.04, type: 'bond', formatted: '6.85% YTM' },
  { symbol: 'NIFTY MIDCAP 150', name: 'Nifty Midcap 150', price: 20450.00, change_pct: 0.72, type: 'index', formatted: '20,450.00' },
  { symbol: 'RELIANCE', name: 'Reliance Industries', price: 2980.00, change_pct: 0.60, type: 'stock', formatted: '₹2,980.00' },
  { symbol: 'TCS', name: 'Tata Consultancy Svcs', price: 4180.00, change_pct: 0.85, type: 'stock', formatted: '₹4,180.00' },
  { symbol: 'HDFC BANK', name: 'HDFC Bank Ltd', price: 1640.50, change_pct: 0.35, type: 'stock', formatted: '₹1,640.50' },
  { symbol: 'INFY', name: 'Infosys Ltd', price: 1820.00, change_pct: 1.20, type: 'stock', formatted: '₹1,820.00' },
];

export default function MarketTicker() {
  const [rates, setRates] = useState(FALLBACK_RATES);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const fetchRates = async () => {
      try {
        const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
        const res = await fetch(`${apiBase}/api/market-rates`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setRates(data);
          }
        }
      } catch {
        // Fallback rates stay active
      }
    };

    fetchRates();
    const interval = setInterval(fetchRates, 30000);
    return () => clearInterval(interval);
  }, []);

  const tickerItems = [...rates, ...rates];

  return (
    <div className="w-full bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] text-[var(--text-main)] overflow-hidden py-1.5 px-4 flex items-center z-40 select-none">
      {/* Benchmark Indicator */}
      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[11px] font-mono font-medium text-[var(--text-muted)] mr-4 flex-shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--success-emerald)] animate-pulse" />
        <span className="font-semibold text-[var(--text-main)]">NSE / BSE</span>
      </div>

      {/* Marquee Track */}
      <div
        className="flex-1 overflow-hidden"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div
          className="flex items-center gap-6 whitespace-nowrap animate-marquee"
          style={{ animationPlayState: isPaused ? 'paused' : 'running', display: 'inline-flex' }}
        >
          {tickerItems.map((item, idx) => {
            const isPos = item.change_pct >= 0;
            return (
              <div
                key={idx}
                className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded border border-transparent hover:border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer text-xs"
                title={`${item.name}: ${item.formatted}`}
              >
                <span className="font-semibold text-[var(--text-main)] font-sans">
                  {item.symbol}
                </span>
                <span className="font-mono text-[var(--text-muted)] tabular-nums">
                  {item.formatted}
                </span>
                <span
                  className={`font-mono text-[11px] font-medium tabular-nums ${
                    isPos ? 'text-[var(--success-emerald)]' : 'text-[var(--danger-rose)]'
                  }`}
                >
                  {isPos ? '+' : ''}{item.change_pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
