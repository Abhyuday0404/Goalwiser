import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Activity, CheckCircle, AlertTriangle } from 'lucide-react';

const ReportDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const reportData = location.state?.reportData || null;

  return (
    <div className="flex flex-col flex-1">
      <nav className="container flex items-center py-6">
        <button 
          onClick={() => navigate('/')} 
          className="flex items-center gap-2 text-muted hover:text-primary transition-colors"
        >
          <ArrowLeft size={20} /> Back to Home
        </button>
      </nav>

      <main className="container flex-1 animate-fade-in mb-12">
        <h1 className="text-4xl mb-2">Your Financial Plan</h1>
        <p className="text-secondary mb-8">Synthesized by GoalWiser AI Agents</p>
        
        {reportData ? (
          <div className="glass-panel">
            <h2 className="text-2xl mb-4 text-accent flex items-center gap-2">
              <CheckCircle size={24} /> Report Ready
            </h2>
            <div className="text-secondary whitespace-pre-wrap">
              {JSON.stringify(reportData, null, 2)}
            </div>
            {/* In the future, this will render the markdown or structured response from the Explanation Agent */}
          </div>
        ) : (
          <div className="glass-panel text-center py-16">
            <Activity className="text-accent mx-auto mb-4" size={48} />
            <h2 className="text-2xl mb-2">Generating your plan...</h2>
            <p className="text-secondary mb-6">Our agents are deliberating on your financial profile.</p>
            <div className="flex flex-col items-center gap-2 text-sm text-muted">
              <span>Risk Profiling Agent... Done</span>
              <span>Affordability Agent... Done</span>
              <span>Goal Planning Agent... In Progress</span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ReportDashboard;
