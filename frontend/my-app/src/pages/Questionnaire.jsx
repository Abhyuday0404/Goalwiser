import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Questionnaire = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    currentAge: '',
    monthlyIncome: '',
    riskTolerance: 'medium',
    maxLoss: '',
    monthlySip: '',
    lumpsum: '',
    retirementAge: '',
    retirementCorpus: '',
    healthInsurance: '',
    lifeInsurance: '',
    goalAmount: '',
    goalYears: ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (currentStep < 6) {
      setCurrentStep(currentStep + 1);
    } else {
      console.log('Submitting Form', formData);
      navigate('/dashboard');
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      navigate('/');
    }
  };

  const steps = [
    { id: 1, label: 'Profile', icon: 'person', desc: 'Basic Profile Information' },
    { id: 2, label: 'Risk', icon: 'query_stats', desc: 'Risk Assessment' },
    { id: 3, label: 'Affordability', icon: 'payments', desc: 'Investment Capacity' },
    { id: 4, label: 'Retirement', icon: 'account_balance', desc: 'Retirement Goals' },
    { id: 5, label: 'Insurance', icon: 'verified_user', desc: 'Insurance Coverage' },
    { id: 6, label: 'Goal', icon: 'flag', desc: 'Specific Financial Goals' }
  ];

  const currentStepData = steps[currentStep - 1];
  const progressPercent = Math.round((currentStep / steps.length) * 100);

  return (
    <div className="bg-background text-on-surface min-h-screen flex overflow-hidden font-body-md relative antialiased">
      {/* Atmospheric Background */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[80vh] bg-[radial-gradient(circle,rgba(118,214,213,0.05)_0%,rgba(7,19,39,0)_70%)] -z-10 pointer-events-none"></div>
      <div className="fixed inset-0 bg-background -z-20"></div>
      
      {/* TopAppBar */}
      <header className="bg-surface/60 backdrop-blur-md border-b border-outline-variant/30 shadow-primary/10 fixed top-0 w-full z-50 flex justify-between items-center px-container-margin py-4">
        <div className="flex items-center gap-4 hidden md:flex w-64"></div>
        <div className="font-headline-lg-mobile text-headline-lg-mobile font-bold text-primary md:font-headline-lg md:text-headline-lg cursor-pointer" onClick={() => navigate('/')}>
          GoalWiser
        </div>
        <div className="flex items-center gap-stack-sm">
          <button className="text-on-surface-variant hover:text-primary transition-colors scale-95 active:scale-90">
            <span className="material-symbols-outlined">account_balance_wallet</span>
          </button>
          <button className="text-on-surface-variant hover:text-primary transition-colors scale-95 active:scale-90">
            <span className="material-symbols-outlined">shield</span>
          </button>
          <button className="text-on-surface-variant hover:text-primary transition-colors scale-95 active:scale-90">
            <span className="material-symbols-outlined">account_circle</span>
          </button>
        </div>
      </header>

      {/* SideNavBar (Hidden on Mobile) */}
      <nav className="hidden md:flex flex-col fixed left-0 h-full p-stack-md bg-surface/80 backdrop-blur-xl border-r border-outline-variant/20 shadow-2xl w-64 top-0 z-40 pt-24">
        <div className="mb-stack-lg">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-surface-variant border border-outline-variant overflow-hidden flex items-center justify-center">
              <span className="material-symbols-outlined text-primary">psychology</span>
            </div>
            <div>
              <h2 className="font-headline-lg-mobile text-[18px] text-primary leading-tight">Questionnaire</h2>
              <p className="font-label-md text-label-md text-on-surface-variant">{progressPercent}% Complete</p>
            </div>
          </div>
          {/* Progress Bar */}
          <div className="w-full h-1 bg-surface-variant rounded-full overflow-hidden mt-2">
            <div className="h-full bg-primary shadow-[0_0_10px_#76d6d5]" style={{ width: `${progressPercent}%` }}></div>
          </div>
        </div>
        <ul className="flex-1 space-y-2">
          {steps.map(step => (
            <li key={step.id}>
              <button 
                onClick={() => setCurrentStep(step.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-lg transition-all duration-300 ease-in-out ${currentStep === step.id ? 'text-primary font-bold border-r-4 border-primary bg-primary-container/10' : 'text-on-surface-variant hover:bg-surface-variant/50'}`}
              >
                <span className="material-symbols-outlined" style={{ fontVariationSettings: currentStep === step.id ? "'FILL' 1" : "'FILL' 0" }}>{step.icon}</span>
                <span className="font-label-md text-label-md uppercase tracking-wider">{step.label}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-stack-md border-t border-outline-variant/30">
          <button className="w-full bg-transparent border border-outline text-primary py-3 px-4 rounded-lg hover:border-primary hover:bg-primary/5 transition-all font-label-md text-label-md uppercase flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-sm">save</span> Save Progress
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col pt-24 md:pl-64 overflow-y-auto px-gutter md:px-container-margin pb-20">
        <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center min-h-[calc(100vh-160px)] gap-stack-lg">
          
          {/* Mobile Horizontal Progress Tracker */}
          <div className="md:hidden w-full mb-stack-md">
            <div className="flex justify-between items-center relative z-10 px-4">
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-px bg-outline-variant/50 -z-10"></div>
              {steps.map(step => (
                <div key={step.id} className="flex flex-col items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border ${currentStep === step.id ? 'bg-primary-container text-on-primary-container shadow-[0_0_15px_rgba(118,214,213,0.4)] border-primary' : currentStep > step.id ? 'bg-primary/20 text-primary border-primary' : 'bg-surface-variant text-on-surface-variant border-outline-variant'}`}>
                    <span className="material-symbols-outlined text-[16px]">{step.icon}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Glassmorphic Card Container */}
          <div className="w-full max-w-2xl bg-surface/80 backdrop-blur-[40px] rounded-[24px] border border-outline-variant/50 p-6 md:p-12 shadow-2xl relative overflow-hidden group">
            {/* Subtle internal glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-primary/10 blur-[50px] rounded-full pointer-events-none opacity-50"></div>
            
            <div className="relative z-10">
              <div className="mb-stack-lg text-center">
                <h1 className="font-headline-lg-mobile md:text-[32px] text-on-surface mb-2">{currentStepData.desc}</h1>
                <p className="font-body-md text-on-surface-variant">Provide accurate details for the AI to calculate the best strategy.</p>
              </div>

              <form className="space-y-stack-md" onSubmit={handleNext}>
                
                {/* Step 1: Profile */}
                {currentStep === 1 && (
                  <>
                    <div className="space-y-2">
                      <label className="block font-label-md text-on-surface uppercase tracking-wider">Current Age</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                          <span className="material-symbols-outlined text-outline">calendar_today</span>
                        </div>
                        <input className="w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-4 pl-12 pr-4 text-on-surface font-mono-data focus:border-primary focus:ring-1 focus:ring-primary outline-none" id="currentAge" name="currentAge" type="number" placeholder="e.g., 34" value={formData.currentAge} onChange={handleChange} required />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="block font-label-md text-on-surface uppercase tracking-wider">Monthly Income</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                          <span className="material-symbols-outlined text-outline">attach_money</span>
                        </div>
                        <input className="w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-4 pl-12 pr-16 text-on-surface font-mono-data focus:border-primary focus:ring-1 focus:ring-primary outline-none" id="monthlyIncome" name="monthlyIncome" type="number" placeholder="0.00" value={formData.monthlyIncome} onChange={handleChange} required />
                        <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none"><span className="font-label-md text-outline">USD</span></div>
                      </div>
                    </div>
                  </>
                )}

                {/* Step 2: Risk */}
                {currentStep === 2 && (
                  <>
                    <div className="space-y-2">
                      <label className="block font-label-md text-on-surface uppercase tracking-wider">Risk Tolerance</label>
                      <select className="w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-4 px-4 text-on-surface font-mono-data focus:border-primary focus:ring-1 focus:ring-primary outline-none" name="riskTolerance" value={formData.riskTolerance} onChange={handleChange}>
                        <option value="low">Low (Conservative)</option>
                        <option value="medium">Medium (Balanced)</option>
                        <option value="high">High (Aggressive)</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="block font-label-md text-on-surface uppercase tracking-wider">Max Acceptable Loss (%)</label>
                      <input className="w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-4 px-4 text-on-surface font-mono-data focus:border-primary focus:ring-1 focus:ring-primary outline-none" name="maxLoss" type="number" placeholder="e.g., 15" value={formData.maxLoss} onChange={handleChange} />
                    </div>
                  </>
                )}

                {/* Step 3: Affordability */}
                {currentStep === 3 && (
                  <>
                    <div className="space-y-2">
                      <label className="block font-label-md text-on-surface uppercase tracking-wider">Monthly SIP Amount</label>
                      <input className="w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-4 px-4 text-on-surface font-mono-data focus:border-primary focus:ring-1 focus:ring-primary outline-none" name="monthlySip" type="number" placeholder="0.00" value={formData.monthlySip} onChange={handleChange} />
                    </div>
                    <div className="space-y-2">
                      <label className="block font-label-md text-on-surface uppercase tracking-wider">Lumpsum Investment</label>
                      <input className="w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-4 px-4 text-on-surface font-mono-data focus:border-primary focus:ring-1 focus:ring-primary outline-none" name="lumpsum" type="number" placeholder="0.00" value={formData.lumpsum} onChange={handleChange} />
                    </div>
                  </>
                )}

                {/* Step 4: Retirement */}
                {currentStep === 4 && (
                  <>
                    <div className="space-y-2">
                      <label className="block font-label-md text-on-surface uppercase tracking-wider">Target Retirement Age</label>
                      <input className="w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-4 px-4 text-on-surface font-mono-data focus:border-primary focus:ring-1 focus:ring-primary outline-none" name="retirementAge" type="number" placeholder="e.g., 60" value={formData.retirementAge} onChange={handleChange} />
                    </div>
                    <div className="space-y-2">
                      <label className="block font-label-md text-on-surface uppercase tracking-wider">Current Retirement Corpus</label>
                      <input className="w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-4 px-4 text-on-surface font-mono-data focus:border-primary focus:ring-1 focus:ring-primary outline-none" name="retirementCorpus" type="number" placeholder="0.00" value={formData.retirementCorpus} onChange={handleChange} />
                    </div>
                  </>
                )}

                {/* Step 5: Insurance */}
                {currentStep === 5 && (
                  <>
                    <div className="space-y-2">
                      <label className="block font-label-md text-on-surface uppercase tracking-wider">Health Insurance Cover</label>
                      <input className="w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-4 px-4 text-on-surface font-mono-data focus:border-primary focus:ring-1 focus:ring-primary outline-none" name="healthInsurance" type="number" placeholder="0.00" value={formData.healthInsurance} onChange={handleChange} />
                    </div>
                    <div className="space-y-2">
                      <label className="block font-label-md text-on-surface uppercase tracking-wider">Life Insurance Cover</label>
                      <input className="w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-4 px-4 text-on-surface font-mono-data focus:border-primary focus:ring-1 focus:ring-primary outline-none" name="lifeInsurance" type="number" placeholder="0.00" value={formData.lifeInsurance} onChange={handleChange} />
                    </div>
                  </>
                )}

                {/* Step 6: Goal */}
                {currentStep === 6 && (
                  <>
                    <div className="space-y-2">
                      <label className="block font-label-md text-on-surface uppercase tracking-wider">Specific Goal Amount</label>
                      <input className="w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-4 px-4 text-on-surface font-mono-data focus:border-primary focus:ring-1 focus:ring-primary outline-none" name="goalAmount" type="number" placeholder="0.00" value={formData.goalAmount} onChange={handleChange} />
                    </div>
                    <div className="space-y-2">
                      <label className="block font-label-md text-on-surface uppercase tracking-wider">Years to Goal</label>
                      <input className="w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-4 px-4 text-on-surface font-mono-data focus:border-primary focus:ring-1 focus:ring-primary outline-none" name="goalYears" type="number" placeholder="e.g., 5" value={formData.goalYears} onChange={handleChange} />
                    </div>
                  </>
                )}

                {/* Divider */}
                <div className="h-px w-full bg-gradient-to-r from-transparent via-outline-variant to-transparent my-stack-md"></div>
                
                {/* Footer Actions */}
                <div className="flex flex-col-reverse sm:flex-row justify-between items-center gap-4 pt-4">
                  <button onClick={handleBack} className="w-full sm:w-auto px-8 py-3 rounded-lg border border-outline text-on-surface-variant font-label-md uppercase tracking-wider hover:border-primary hover:text-primary transition-all duration-300 flex items-center justify-center gap-2" type="button">
                    <span className="material-symbols-outlined text-[18px]">arrow_back</span> Back
                  </button>
                  <button className="w-full sm:w-auto px-8 py-3 rounded-lg bg-gradient-to-r from-[#76d6d5] to-[#008080] text-[#002020] font-label-md font-bold uppercase tracking-wider shadow-[0_0_15px_rgba(118,214,213,0.2)] hover:shadow-[0_0_25px_rgba(118,214,213,0.5)] transition-all duration-300 flex items-center justify-center gap-2" type="submit">
                    {currentStep < 6 ? 'Continue' : 'Analyze Portfolio'}
                    <span className="material-symbols-outlined text-[18px]">
                      {currentStep < 6 ? 'arrow_forward' : 'analytics'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Questionnaire;
