import React from 'react';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="bg-background text-on-background font-body-md min-h-screen flex flex-col antialiased">
      {/* TopNavBar */}
      <header className="fixed top-0 w-full z-50 bg-surface/60 backdrop-blur-xl border-b border-white/10 shadow-2xl transition-all duration-300 ease-in-out">
        <div className="flex justify-between items-center px-container-margin h-20 max-w-[1440px] mx-auto">
          {/* Brand */}
          <a className="font-headline-lg text-headline-lg font-bold text-primary hover:opacity-80 transition-opacity duration-300 ease-in-out flex items-center gap-2" href="/">
            <span className="material-symbols-outlined text-[28px]">psychology</span> GoalWiser
          </a>
          {/* Navigation Links (Desktop) */}
          <nav className="hidden md:flex gap-stack-md">
            <a className="font-body-md text-body-md text-primary border-b-2 border-primary pb-1 duration-300 ease-in-out hover:opacity-80 transition-opacity" href="#">Platform</a>
            <a className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors duration-300 ease-in-out hover:opacity-80 transition-opacity" href="#">Strategy</a>
            <a className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors duration-300 ease-in-out hover:opacity-80 transition-opacity" href="#">Insights</a>
            <a className="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors duration-300 ease-in-out hover:opacity-80 transition-opacity" href="#">Security</a>
          </nav>
          {/* Trailing Action */}
          <div className="hidden md:flex items-center gap-4">
            <ThemeToggle />
            <button 
              onClick={() => navigate('/questionnaire')}
              className="btn-primary px-6 py-2 rounded-lg font-label-md text-label-md uppercase tracking-wider"
            >
              Start Planning
            </button>
          </div>
          {/* Mobile Menu Toggle */}
          <button className="md:hidden text-primary">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 0" }}>menu</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow pt-24">
        {/* Hero Section */}
        <section className="relative min-h-[921px] flex items-center justify-center px-container-margin py-stack-lg overflow-hidden">
          {/* Abstract background elements */}
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-container/20 rounded-full blur-[100px] pointer-events-none"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-inverse-primary/30 rounded-full blur-[120px] pointer-events-none"></div>
          
          <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-stack-lg items-center relative z-10">
            {/* Text Content */}
            <div className="flex flex-col gap-stack-md max-w-2xl">
              <h1 className="font-display-lg text-display-lg md:text-[64px] md:leading-[72px] text-on-surface">
                Agentic AI for <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary-container">Generational Wealth</span>
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant text-lg">
                Precision intelligence that doesn't just analyze the market—it actively manages your strategy. Experience the future of financial planning with autonomous, transparent, and adaptive wealth management.
              </p>
              <div className="pt-stack-sm flex flex-col sm:flex-row gap-base">
                <button 
                  onClick={() => navigate('/questionnaire')}
                  className="btn-primary px-8 py-3 rounded-lg font-label-md text-label-md uppercase tracking-wider text-center"
                >
                  Start Planning
                </button>
                <button className="glass-card px-8 py-3 rounded-lg font-label-md text-label-md uppercase tracking-wider text-primary text-center hover:bg-surface-variant transition-colors">
                  Explore Strategy
                </button>
              </div>
            </div>

            {/* Floating Glass Card (HUD) */}
            <div className="relative w-full aspect-square md:aspect-auto md:h-[600px] flex items-center justify-center">
              <div className="glass-elevated rounded-xl p-stack-md w-full max-w-md animate-[float_6s_ease-in-out_infinite]">
                <div className="flex justify-between items-center mb-stack-md">
                  <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-widest">Live Agent Status</span>
                  <span className="flex items-center gap-2 text-primary font-mono-data text-mono-data">
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span> Active
                  </span>
                </div>
                <div className="space-y-stack-sm mb-stack-md">
                  <div className="flex justify-between items-end border-b border-outline-variant pb-2">
                    <span className="font-body-sm text-body-sm text-on-surface-variant">Portfolio Alpha</span>
                    <span className="font-headline-lg-mobile text-headline-lg-mobile text-primary">+12.4%</span>
                  </div>
                  <div className="flex justify-between items-end border-b border-outline-variant pb-2">
                    <span className="font-body-sm text-body-sm text-on-surface-variant">Risk Exposure</span>
                    <span className="font-headline-lg-mobile text-headline-lg-mobile text-secondary">Low</span>
                  </div>
                </div>
                <div className="bg-surface-container-high rounded-lg p-base mt-stack-md border border-outline-variant">
                  <p className="font-mono-data text-mono-data text-primary text-sm">
                    &gt; Executing automated rebalancing based on CPI data...<br/>
                    &gt; Inflation hedge active.
                  </p>
                </div>
              </div>
              {/* Decorative blurred card behind */}
              <div className="absolute glass-card rounded-xl w-3/4 h-3/4 -z-10 translate-x-8 translate-y-8 opacity-50 blur-sm"></div>
            </div>
          </div>
        </section>

        {/* Value Proposition Grid */}
        <section className="py-stack-lg px-container-margin relative z-10 bg-surface-container-lowest/50 backdrop-blur-md micro-border">
          <div className="max-w-[1440px] mx-auto">
            <div className="text-center mb-stack-lg max-w-3xl mx-auto">
              <h2 className="font-headline-lg text-headline-lg text-on-surface mb-stack-sm">Democratizing Financial Precision</h2>
              <p className="font-body-md text-body-md text-on-surface-variant">Our autonomous agents break down traditional barriers, offering institutional-grade wealth management tailored to your unique lifecycle.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-stack-md">
              {/* Card 1 */}
              <div className="glass-card rounded-xl p-stack-md hover:-translate-y-2 transition-transform duration-300">
                <div className="w-12 h-12 rounded-full bg-primary-container/20 flex items-center justify-center mb-stack-sm">
                  <span className="material-symbols-outlined text-primary text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>account_balance_wallet</span>
                </div>
                <h3 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface mb-2">Affordability</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Transparent pricing models and autonomous execution democratize access to strategies previously reserved for ultra-high-net-worth individuals.</p>
              </div>

              {/* Card 2 */}
              <div className="glass-card rounded-xl p-stack-md hover:-translate-y-2 transition-transform duration-300">
                <div className="w-12 h-12 rounded-full bg-primary-container/20 flex items-center justify-center mb-stack-sm">
                  <span className="material-symbols-outlined text-primary text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>security</span>
                </div>
                <h3 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface mb-2">Insurance Gating</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Smart risk protection dynamically adjusts your exposure, acting as an intelligent gatekeeper against unprecedented market volatility.</p>
              </div>

              {/* Card 3 */}
              <div className="glass-card rounded-xl p-stack-md hover:-translate-y-2 transition-transform duration-300">
                <div className="w-12 h-12 rounded-full bg-primary-container/20 flex items-center justify-center mb-stack-sm">
                  <span className="material-symbols-outlined text-primary text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>trending_up</span>
                </div>
                <h3 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface mb-2">Inflation Awareness</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Real-time macro-economic data parsing ensures your portfolio aggressively defends your purchasing power against inflationary pressures.</p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-stack-lg px-container-margin relative z-10" id="start">
          <div className="max-w-[1000px] mx-auto glass-elevated rounded-xl p-stack-lg text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-primary/10 to-transparent pointer-events-none"></div>
            <h2 className="font-display-lg text-display-lg md:text-[48px] text-on-surface mb-stack-sm relative z-10">Ready to Deploy Your Agent?</h2>
            <p className="font-body-md text-body-md text-on-surface-variant mb-stack-md max-w-2xl mx-auto relative z-10">
                Join the vanguard of modern investors utilizing GoalWiser's Agentic AI for proactive, intelligent wealth creation.
            </p>
            <button 
              onClick={() => navigate('/questionnaire')}
              className="inline-block btn-primary px-10 py-4 rounded-lg font-label-md text-label-md uppercase tracking-widest relative z-10 shadow-lg shadow-primary/20"
            >
                Start Planning Now
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full py-stack-lg bg-surface-container-lowest border-t border-outline-variant duration-200">
        <div className="flex flex-col md:flex-row justify-between items-center px-container-margin gap-base max-w-[1440px] mx-auto w-full">
          <div className="font-headline-lg text-headline-lg text-on-surface hover:text-primary transition-colors">
            GoalWiser
          </div>
          <div className="font-label-md text-label-md text-tertiary text-center md:text-left">
            © 2024 GoalWiser AI. Precision intelligence for the modern investor.
          </div>
          <nav className="flex gap-stack-sm flex-wrap justify-center">
            <a className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors" href="#">Privacy Policy</a>
            <a className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors" href="#">Terms of Service</a>
            <a className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors" href="#">Risk Disclosure</a>
            <a className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors" href="#">Contact Intelligence</a>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
