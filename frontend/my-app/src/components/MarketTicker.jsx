import React, { useState } from 'react';

const FIDUCIARY_INDICATORS = [
  { icon: 'trending_up', label: 'Long-Term Indian CPI Inflation', value: '6.0% p.a.', note: 'Lakshya baseline deflator' },
  { icon: 'shield', label: 'Term Life Safety Gating', value: '12× Annual Income', note: 'Prerequisite family protection' },
  { icon: 'account_balance', label: 'EPF Compounding Rate', value: '8.25% p.a.', note: 'Sovereign retirement bedrock' },
  { icon: 'savings', label: 'PPF Tax-Free Interest', value: '7.10% p.a.', note: 'Exempt-Exempt-Exempt (EEE)' },
  { icon: 'show_chart', label: 'Nifty 50 15Y Compounded CAGR', value: '~12.8% p.a.', note: 'Passive equity asset class' },
  { icon: 'verified', label: 'Direct Mutual Funds', value: '0.0% Commissions', note: 'Saves ~1.2%/yr vs regular plans' },
  { icon: 'receipt_long', label: 'Finance Act 2024 LTCG Exemption', value: '₹1.25 Lakh / year', note: 'Tax-free equity capital gains' },
  { icon: 'medical_services', label: 'Health Floater Floor', value: '₹10 Lakh+ Cover', note: 'Prevents medical wealth erosion' },
];

export default function MarketTicker() {
  const [isPaused, setIsPaused] = useState(false);
  const tickerItems = [...FIDUCIARY_INDICATORS, ...FIDUCIARY_INDICATORS];

  return (
    <div className="w-full bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] text-[var(--text-main)] overflow-hidden py-1.5 px-4 flex items-center z-40 select-none">
      {/* Benchmark Indicator */}
      <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[11px] font-mono font-medium text-[var(--text-muted)] mr-4 flex-shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--success-emerald)]" />
        <span className="font-semibold text-[var(--text-main)] font-sans">FIDUCIARY STANDARDS</span>
      </div>

      {/* Marquee Track */}
      <div
        className="flex-1 overflow-hidden"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div
          className="flex items-center gap-7 whitespace-nowrap animate-marquee"
          style={{ animationPlayState: isPaused ? 'paused' : 'running', display: 'inline-flex' }}
        >
          {tickerItems.map((item, idx) => (
            <div
              key={idx}
              className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md border border-transparent hover:border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] transition-colors text-xs"
              title={`${item.label}: ${item.value} — ${item.note}`}
            >
              <span className="material-symbols-outlined text-[15px] text-[var(--primary-base)]">
                {item.icon}
              </span>
              <span className="text-[var(--text-muted)] font-sans">
                {item.label}
              </span>
              <span className="font-mono font-bold text-[var(--text-main)] tabular-nums">
                {item.value}
              </span>
              <span className="text-[10px] text-[var(--text-subtle)] font-sans">
                ({item.note})
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
