import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, TrendingUp, Target } from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col flex-1">
      {/* Navbar */}
      <nav className="container flex justify-between items-center py-6">
        <div className="flex items-center gap-2">
          <Target className="text-accent" size={28} />
          <span className="text-xl font-bold">GoalWiser</span>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="container flex-1 flex flex-col justify-center items-center text-center mt-12 mb-12 animate-fade-in">
        <h1 className="text-5xl md:text-6xl mb-6">
          Plan your future with <span className="gradient-text">Agentic AI</span>
        </h1>
        <p className="text-xl text-secondary max-w-2xl mb-10">
          GoalWiser isn't just a calculator. It's an intelligent financial planner that evaluates your affordability, checks your insurance gaps, and recommends India-specific strategies.
        </p>
        
        <button 
          onClick={() => navigate('/questionnaire')}
          className="btn btn-primary text-lg px-8 py-4"
        >
          Start Your Planning <ArrowRight size={20} />
        </button>

        {/* Features */}
        <div className="flex flex-wrap justify-center gap-6 mt-16">
          <div className="glass-panel text-left max-w-xs flex-1 min-w-[280px]">
            <ShieldCheck className="text-accent mb-4" size={32} />
            <h3 className="text-xl mb-2">Holistic Review</h3>
            <p className="text-secondary">Evaluates your emergency fund and insurance coverage before recommending investments.</p>
          </div>
          
          <div className="glass-panel text-left max-w-xs flex-1 min-w-[280px]">
            <TrendingUp className="text-accent mb-4" size={32} />
            <h3 className="text-xl mb-2">Inflation Aware</h3>
            <p className="text-secondary">Automatically adjusts your goal for future inflation, ensuring you actually hit your target.</p>
          </div>

          <div className="glass-panel text-left max-w-xs flex-1 min-w-[280px]">
            <Target className="text-accent mb-4" size={32} />
            <h3 className="text-xl mb-2">India Specific</h3>
            <p className="text-secondary">Smart aggregation of EPF, PPF, and NPS based on actual withdrawal regulations.</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="container py-8 text-center text-muted border-t border-color mt-auto">
        <p>© 2026 GoalWiser (Lakshya). For educational and decision-support purposes only.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
