import React, { useState, useEffect } from 'react';

const FALLBACK_RATES = [
  { symbol: 'NIFTY 50', name: 'Nifty 50 Index', price: 24365.80, change_pct: 0.52, type: 'index', formatted: '24,365.80' },
  { symbol: 'SENSEX', name: 'BSE Sensex', price: 79940.10, change_pct: 0.48, type: 'index', formatted: '79,940.10' },
  { symbol: 'GOLD 24K', name: 'Gold 24K (10g)', price: 69850.00, change_pct: 0.65, type: 'gold', formatted: '₹69,850/10g' },
  { symbol: 'NIFTY BANK', name: 'Nifty Bank Index', price: 51820.40, change_pct: -0.15, type: 'index', formatted: '51,820.40' },
  { symbol: 'NIFTY IT', name: 'Nifty IT Index', price: 38950.00, change_pct: 1.10, type: 'index', formatted: '38,950.00' },
  { symbol: 'BSE MIDCAP', name: 'BSE MidCap Index', price: 46250.00, change_pct: 0.65, type: 'index', formatted: '46,250.00' },
  { symbol: 'RELIANCE', name: 'Reliance Industries', price: 2980.00, change_pct: 0.60, type: 'stock', formatted: '₹2,980.00' },
  { symbol: 'TCS', name: 'Tata Consultancy Svcs', price: 4180.00, change_pct: 0.85, type: 'stock', formatted: '₹4,180.00' },
  { symbol: 'HDFC BANK', name: 'HDFC Bank Ltd', price: 1640.50, change_pct: 0.35, type: 'stock', formatted: '₹1,640.50' },
  { symbol: 'ICICI BANK', name: 'ICICI Bank Ltd', price: 1215.50, change_pct: 0.90, type: 'stock', formatted: '₹1,215.50' },
  { symbol: 'SBIN', name: 'State Bank of India', price: 845.20, change_pct: 0.75, type: 'stock', formatted: '₹845.20' },
  { symbol: 'TATA MOTORS', name: 'Tata Motors Ltd', price: 1085.00, change_pct: 1.35, type: 'stock', formatted: '₹1,085.00' },
  { symbol: 'INFY', name: 'Infosys Ltd', price: 1820.00, change_pct: 1.20, type: 'stock', formatted: '₹1,820.00' },
  { symbol: 'BAJFINANCE', name: 'Bajaj Finance Ltd', price: 6890.00, change_pct: 0.80, type: 'stock', formatted: '₹6,890.00' },
  { symbol: 'L&T', name: 'Larsen & Toubro', price: 3620.00, change_pct: 0.45, type: 'stock', formatted: '₹3,620.00' },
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
        // Fallback rates will remain active
      }
    };

    fetchRates();
    const interval = setInterval(fetchRates, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const getIcon = (type) => {
    switch (type) {
      case 'gold': return 'workspace_premium';
      case 'commodity': return 'diamond';
      case 'reit': return 'domain';
      case 'stock': return 'trending_up';
      default: return 'show_chart';
    }
  };

  // Duplicate items for infinite marquee loop
  const tickerItems = [...rates, ...rates];

  return (
    <div className="w-full bg-surface-container-high/60 backdrop-blur-md border-b border-outline-variant/30 text-on-surface overflow-hidden py-1.5 px-4 relative flex items-center z-40 select-none">
      {/* Live Badge */}
      <div className="flex items-center gap-1.5 bg-primary/10 border border-primary/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-primary mr-3 flex-shrink-0 z-10">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
        </span>
        LIVE MARKET
      </div>

      {/* Marquee Track */}
      <div 
        className="flex-1 overflow-hidden group"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div 
          className="flex items-center gap-6 whitespace-nowrap animate-marquee group-hover:[animation-play-state:paused]"
          style={{
            animationPlayState: isPaused ? 'paused' : 'running',
            display: 'inline-flex',
          }}
        >
          {tickerItems.map((item, idx) => {
            const isPos = item.change_pct >= 0;
            return (
              <div 
                key={idx} 
                className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-surface/50 border border-outline-variant/20 hover:border-primary/40 hover:bg-surface/80 transition-all cursor-pointer text-[11px]"
                title={`${item.name}: ${item.formatted} (${isPos ? '+' : ''}${item.change_pct}% 1-Day Change vs Prev Close)`}
              >
                <span className="material-symbols-outlined text-[14px] text-primary/80">
                  {getIcon(item.type)}
                </span>
                <span className="font-bold text-on-surface uppercase tracking-wide">
                  {item.symbol}
                </span>
                <span className="font-semibold text-on-surface-variant">
                  {item.formatted}
                </span>
                <span className={`font-bold px-1.5 py-0.2 rounded ${isPos ? 'text-[#4caf50] bg-[#4caf50]/10' : 'text-[#f44336] bg-[#f44336]/10'}`}>
                  {isPos ? '+' : ''}{item.change_pct}% <span className="text-[9px] opacity-80 font-normal">1D</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
