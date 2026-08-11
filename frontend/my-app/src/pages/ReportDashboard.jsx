import React from 'react';
import { useNavigate } from 'react-router-dom';

const ReportDashboard = () => {
  const navigate = useNavigate();

  return (
    <div className="bg-background-deep text-on-surface min-h-screen font-body-md overflow-x-hidden flex antialiased">
      {/* SideNavBar */}
      <nav className="hidden lg:flex flex-col fixed left-0 top-0 h-full py-base bg-surface/60 backdrop-blur-2xl border-r border-outline-variant/20 shadow-2xl transition-all duration-300 ease-in-out z-50 w-64">
        <div className="px-6 py-4 flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-3xl cursor-pointer" onClick={() => navigate('/')}>psychology</span>
            <div>
              <h1 className="font-headline-lg text-headline-lg text-primary text-xl leading-none cursor-pointer" onClick={() => navigate('/')}>GoalWiser</h1>
              <span className="font-label-md text-label-md text-on-surface-variant">Institutional Grade</span>
            </div>
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-2 px-4 flex-grow">
          <a className="flex items-center gap-4 px-4 py-3 rounded-lg bg-primary-container/20 text-primary border-r-4 border-primary transition-all duration-300 ease-in-out" href="#">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>dashboard</span>
            <span className="font-body-md text-body-md">Command Center</span>
          </a>
          <a className="flex items-center gap-4 px-4 py-3 rounded-lg text-on-surface-variant hover:bg-surface-variant/50 hover:bg-primary-container/10 hover:text-primary transition-all duration-300 ease-in-out" href="#">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>insights</span>
            <span className="font-body-md text-body-md">Wealth Strategy</span>
          </a>
          <a className="flex items-center gap-4 px-4 py-3 rounded-lg text-on-surface-variant hover:bg-surface-variant/50 hover:bg-primary-container/10 hover:text-primary transition-all duration-300 ease-in-out" href="#">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>security</span>
            <span className="font-body-md text-body-md">Risk Engine</span>
          </a>
          <a className="flex items-center gap-4 px-4 py-3 rounded-lg text-on-surface-variant hover:bg-surface-variant/50 hover:bg-primary-container/10 hover:text-primary transition-all duration-300 ease-in-out" href="#">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>pie_chart</span>
            <span className="font-body-md text-body-md">Portfolio</span>
          </a>
          <a className="flex items-center gap-4 px-4 py-3 rounded-lg text-on-surface-variant hover:bg-surface-variant/50 hover:bg-primary-container/10 hover:text-primary transition-all duration-300 ease-in-out" href="#">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
            <span className="font-body-md text-body-md">AI Advisor</span>
          </a>
        </div>
        <div className="px-6 py-4 flex flex-col gap-4">
          <button className="w-full bg-gradient-to-r from-primary to-inverse-primary text-[#002020] font-label-md text-label-md uppercase tracking-wider py-3 rounded-lg hover:shadow-lg hover:shadow-primary/20 transition-all font-bold">
            Optimize Portfolio
          </button>
          <div className="flex flex-col gap-2">
            <a className="flex items-center gap-4 px-4 py-2 rounded-lg text-on-surface-variant hover:bg-surface-variant/50 hover:text-primary transition-all" href="#">
              <span className="material-symbols-outlined text-sm">settings</span>
              <span className="font-body-sm text-body-sm">Settings</span>
            </a>
            <a className="flex items-center gap-4 px-4 py-2 rounded-lg text-on-surface-variant hover:bg-surface-variant/50 hover:text-primary transition-all" href="#">
              <span className="material-symbols-outlined text-sm">help_outline</span>
              <span className="font-body-sm text-body-sm">Support</span>
            </a>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 p-container-margin pt-8 max-w-[1440px] mx-auto w-full">
        {/* Summary Banner */}
        <header className="glass-card rounded-xl p-8 mb-stack-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden" style={{ boxShadow: '0 0 20px rgba(118, 214, 213, 0.2)' }}>
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-[#93f2f2] to-transparent"></div>
          <div>
            <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">Wealth Strategy Report</h2>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">Analysis complete. Portfolio trajectory aligned with defined long-term objectives. Adjustments recommended for near-term volatility.</p>
          </div>
          <div className="flex items-center gap-3 bg-primary-container/20 border border-primary/30 px-6 py-3 rounded-full shadow-[0_0_15px_rgba(118,214,213,0.3)]">
            <span className="w-3 h-3 rounded-full bg-primary animate-pulse"></span>
            <span className="font-label-md text-label-md text-primary tracking-widest uppercase font-bold">Feasible</span>
          </div>
        </header>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter">
          {/* Left Column: Data Visualization (5 cols) */}
          <section className="xl:col-span-5 flex flex-col gap-stack-md">
            <div className="glass-card rounded-xl p-6 h-full flex flex-col">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">Asset Allocation</h3>
                <button className="text-primary hover:text-primary transition-colors">
                  <span className="material-symbols-outlined">more_horiz</span>
                </button>
              </div>

              {/* Chart Placeholder */}
              <div className="flex-grow flex items-center justify-center relative min-h-[300px] mb-8">
                <div className="w-48 h-48 rounded-full border-[16px] border-surface-container-high relative flex items-center justify-center">
                  <div className="absolute inset-[-16px] rounded-full border-[16px] border-transparent border-t-primary border-r-primary transform rotate-45"></div>
                  <div className="absolute inset-[-16px] rounded-full border-[16px] border-transparent border-b-[#bac8dc] transform -rotate-12"></div>
                  <div className="absolute inset-[-16px] rounded-full border-[16px] border-transparent border-l-[#e3e2e2] transform rotate-12"></div>
                  <div className="text-center">
                    <span className="block font-mono-data text-mono-data text-on-surface-variant">Total Value</span>
                    <span className="block font-headline-lg text-headline-lg text-on-surface">$2.4M</span>
                  </div>
                </div>
              </div>

              {/* Legend */}
              <div className="grid grid-cols-2 gap-4 mt-auto border-t border-outline-variant/30 pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-sm bg-primary"></div>
                  <div>
                    <span className="block font-label-md text-label-md text-on-surface-variant">Equities</span>
                    <span className="block font-mono-data text-mono-data text-on-surface">55%</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-sm bg-[#bac8dc]"></div>
                  <div>
                    <span className="block font-label-md text-label-md text-on-surface-variant">Fixed Income</span>
                    <span className="block font-mono-data text-mono-data text-on-surface">25%</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-sm bg-[#e3e2e2]"></div>
                  <div>
                    <span className="block font-label-md text-label-md text-on-surface-variant">Alternatives</span>
                    <span className="block font-mono-data text-mono-data text-on-surface">15%</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-sm bg-surface-container-high border border-outline-variant"></div>
                  <div>
                    <span className="block font-label-md text-label-md text-on-surface-variant">Cash</span>
                    <span className="block font-mono-data text-mono-data text-on-surface">5%</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Right Column: AI Explanation Agent (7 cols) */}
          <section className="xl:col-span-7">
            <div className="glass-card rounded-xl p-8 h-full">
              <div className="flex items-center gap-4 border-b border-outline-variant/30 pb-6 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary-container/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-xl">psychology</span>
                </div>
                <div>
                  <h3 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface leading-tight">AI Agent Analysis</h3>
                  <span className="font-label-md text-label-md text-primary">Generated 2 mins ago</span>
                </div>
              </div>

              <div className="prose prose-invert max-w-none font-body-md text-body-md text-on-surface-variant space-y-6">
                <div>
                  <h4 className="font-body-md text-body-md font-bold text-on-surface mb-3 flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm text-[#bac8dc]">target</span> Strategic Analysis
                  </h4>
                  <p>Current allocation is well-positioned for moderate growth. Exposure to tech equities (<span className="font-mono-data text-primary bg-primary-container/10 px-1 rounded">22.4%</span>) is driving recent outperformance, offsetting drag from traditional fixed income. The projected yield for the next quarter is estimated at <span className="font-mono-data text-primary bg-primary-container/10 px-1 rounded">4.2%</span>.</p>
                </div>
                <div className="pl-4 border-l-2 border-outline-variant/50">
                  <h4 className="font-body-md text-body-md font-bold text-on-surface mb-3 flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm text-[#ffb4ab]">warning</span> Risk Assessment
                  </h4>
                  <p>Beta sits at <span className="font-mono-data text-on-surface">1.15</span>, indicating slightly higher volatility than the benchmark. Inflationary pressures remain a primary headwind. We detect a <span className="font-mono-data text-[#ffb4ab] bg-[#93000a]/20 px-1 rounded">12%</span> concentration risk in the financial sector.</p>
                </div>
                <div className="bg-surface-container-high/30 rounded-lg p-6 border border-outline-variant/20">
                  <h4 className="font-body-md text-body-md font-bold text-on-surface mb-4 flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm text-primary">bolt</span> Action Items
                  </h4>
                  <ul className="space-y-4">
                    <li className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-primary mt-1 text-lg">check_circle</span>
                      <div>
                        <span className="block text-on-surface font-medium">Rebalance Equities</span>
                        <span className="text-sm">Harvest gains from Large Cap Tech; rotate <span className="font-mono-data text-primary">$45,000</span> into defensive healthcare ETFs.</span>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-primary mt-1 text-lg">check_circle</span>
                      <div>
                        <span className="block text-on-surface font-medium">Increase Duration</span>
                        <span className="text-sm">Extend fixed income duration by 1.5 years using Treasury futures to lock in current yields.</span>
                      </div>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="mt-8 flex justify-end gap-4">
                <button className="px-6 py-2 rounded-lg border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors font-label-md text-label-md">
                  Export PDF
                </button>
                <button className="px-6 py-2 rounded-lg bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 transition-colors font-label-md text-label-md">
                  Execute Actions
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default ReportDashboard;
