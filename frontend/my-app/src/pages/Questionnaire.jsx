import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';

const STEPS = [
  'Personal Profile',
  'Risk Profiling',
  'Affordability',
  'Retirement Assets',
  'Insurance',
  'Goal Details'
];

const RISK_QUESTIONS = [
  "1. How would you react if your investment portfolio lost 20% in a year?",
  "2. If you unexpectedly received ₹5 Lakh, how would you invest it?",
  "3. How familiar are you with investing in equity markets?",
  "4. In financial decision-making, what is your primary focus?",
  "5. Which statement best describes your view on taking financial risks?",
  "6. How long are you willing to wait for your investments to recover from a downturn?",
  "7. What kind of returns do you expect from your investments?",
  "8. How comfortable are you with fluctuations in the value of your investments?"
];

const Questionnaire = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  
  // State for all form data
  const [formData, setFormData] = useState({
    user_age: 30,
    retirement_age: 60,
    dependents: 0,
    
    // Risk (1-5 for each of the 8 questions)
    section_a: [3, 3, 3, 3, 3, 3, 3, 3],
    
    // Affordability
    monthly_income: '',
    income_type: 'fixed',
    fixed_expenses: '',
    discretionary_expenses: '',
    liquid_savings: '',
    loans: [], // simplified for now
    
    // Retirement
    epf: { balance: 0, monthly_employee: 0, monthly_employer: 0 },
    ppf: { balance: 0, monthly_contribution: 0 },
    nps: { balance: 0, monthly_contribution: 0, mode: 'auto', equity_pct_if_active: 0 },
    
    // Insurance
    has_life_insurance: false,
    life_sum_assured: 0,
    has_health_insurance: false,
    health_sum_insured: 0,
    covers_all_dependents: false,
    
    // Goal
    goal_type: 'retirement',
    goal_amount: '',
    timeline_years: 10,
    existing_goal_savings: 0,
    loan_financed_pct: 0,
  });

  const handleInputChange = (e, section = null, subfield = null) => {
    const { name, value, type, checked } = e.target;
    const val = type === 'checkbox' ? checked : type === 'number' ? Number(value) : value;
    
    if (section && subfield) {
      setFormData(prev => ({
        ...prev,
        [section]: {
          ...prev[section],
          [subfield]: val
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: val
      }));
    }
  };

  const handleRiskChange = (index, value) => {
    const newRisk = [...formData.section_a];
    newRisk[index] = parseInt(value, 10);
    setFormData(prev => ({ ...prev, section_a: newRisk }));
  };

  const nextStep = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
      window.scrollTo(0, 0);
    } else {
      submitForm();
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
      window.scrollTo(0, 0);
    }
  };

  const submitForm = async () => {
    // Navigate to dashboard immediately, simulating processing
    navigate('/dashboard', { state: { reportData: null } });
    
    // Note: Here you would make the fetch call to your FastAPI backend
    // fetch('http://localhost:8000/api/chat', { ... })
  };

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="animate-fade-in">
            <h2 className="text-2xl mb-6">Personal Profile</h2>
            <div className="form-group">
              <label className="form-label">Current Age</label>
              <input type="number" name="user_age" value={formData.user_age} onChange={handleInputChange} className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label">Planned Retirement Age</label>
              <input type="number" name="retirement_age" value={formData.retirement_age} onChange={handleInputChange} className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label">Number of Dependents</label>
              <input type="number" name="dependents" value={formData.dependents} onChange={handleInputChange} className="form-input" />
            </div>
          </div>
        );
      case 1:
        return (
          <div className="animate-fade-in">
            <h2 className="text-2xl mb-6">Risk Profiling</h2>
            <p className="text-secondary mb-6">Answer on a scale of 1 (Very Conservative) to 5 (Very Aggressive).</p>
            {RISK_QUESTIONS.map((question, idx) => (
              <div key={idx} className="form-group mb-6 p-4 rounded-md border border-border-color bg-bg-secondary">
                <label className="form-label mb-3">{question}</label>
                <input 
                  type="range" 
                  min="1" max="5" 
                  value={formData.section_a[idx]} 
                  onChange={(e) => handleRiskChange(idx, e.target.value)} 
                  className="w-full" 
                />
                <div className="flex justify-between text-xs text-muted mt-2">
                  <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span>
                </div>
              </div>
            ))}
          </div>
        );
      case 2:
        return (
          <div className="animate-fade-in">
            <h2 className="text-2xl mb-6">Affordability</h2>
            <div className="form-group">
              <label className="form-label">Monthly Income (₹)</label>
              <input type="number" name="monthly_income" value={formData.monthly_income} onChange={handleInputChange} className="form-input" placeholder="e.g. 150000" />
            </div>
            <div className="form-group">
              <label className="form-label">Income Type</label>
              <select name="income_type" value={formData.income_type} onChange={handleInputChange} className="form-select">
                <option value="fixed">Fixed Salary</option>
                <option value="variable">Variable / Business</option>
              </select>
            </div>
            <div className="flex gap-4">
              <div className="form-group flex-1">
                <label className="form-label">Fixed Monthly Expenses (₹)</label>
                <input type="number" name="fixed_expenses" value={formData.fixed_expenses} onChange={handleInputChange} className="form-input" />
              </div>
              <div className="form-group flex-1">
                <label className="form-label">Discretionary Expenses (₹)</label>
                <input type="number" name="discretionary_expenses" value={formData.discretionary_expenses} onChange={handleInputChange} className="form-input" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Liquid Savings / Emergency Fund (₹)</label>
              <input type="number" name="liquid_savings" value={formData.liquid_savings} onChange={handleInputChange} className="form-input" />
            </div>
            {/* Note: Loans section omitted for brevity in UI draft, but would be a dynamic list */}
          </div>
        );
      case 3:
        return (
          <div className="animate-fade-in">
            <h2 className="text-2xl mb-6">Retirement Assets</h2>
            
            <h3 className="text-lg text-accent mb-4">EPF (Employee Provident Fund)</h3>
            <div className="flex gap-4 flex-wrap">
              <div className="form-group flex-1 min-w-[200px]">
                <label className="form-label">Current Balance (₹)</label>
                <input type="number" name="balance" value={formData.epf.balance} onChange={(e) => handleInputChange(e, 'epf', 'balance')} className="form-input" />
              </div>
              <div className="form-group flex-1 min-w-[200px]">
                <label className="form-label">Monthly Employee Contribution (₹)</label>
                <input type="number" name="monthly_employee" value={formData.epf.monthly_employee} onChange={(e) => handleInputChange(e, 'epf', 'monthly_employee')} className="form-input" />
              </div>
            </div>

            <h3 className="text-lg text-accent mb-4 mt-4">NPS (National Pension System)</h3>
            <div className="flex gap-4 flex-wrap">
              <div className="form-group flex-1 min-w-[200px]">
                <label className="form-label">Current Balance (₹)</label>
                <input type="number" name="balance" value={formData.nps.balance} onChange={(e) => handleInputChange(e, 'nps', 'balance')} className="form-input" />
              </div>
              <div className="form-group flex-1 min-w-[200px]">
                <label className="form-label">Monthly Contribution (₹)</label>
                <input type="number" name="monthly_contribution" value={formData.nps.monthly_contribution} onChange={(e) => handleInputChange(e, 'nps', 'monthly_contribution')} className="form-input" />
              </div>
            </div>
          </div>
        );
      case 4:
        return (
          <div className="animate-fade-in">
            <h2 className="text-2xl mb-6">Insurance Adequacy</h2>
            
            <div className="glass p-6 rounded-lg mb-6">
              <div className="flex items-center gap-3 mb-4">
                <input type="checkbox" name="has_life_insurance" checked={formData.has_life_insurance} onChange={handleInputChange} className="form-checkbox" />
                <label className="text-lg font-medium">I have Life Insurance</label>
              </div>
              {formData.has_life_insurance && (
                <div className="form-group pl-8">
                  <label className="form-label">Total Sum Assured (₹)</label>
                  <input type="number" name="life_sum_assured" value={formData.life_sum_assured} onChange={handleInputChange} className="form-input max-w-sm" />
                </div>
              )}
            </div>

            <div className="glass p-6 rounded-lg">
              <div className="flex items-center gap-3 mb-4">
                <input type="checkbox" name="has_health_insurance" checked={formData.has_health_insurance} onChange={handleInputChange} className="form-checkbox" />
                <label className="text-lg font-medium">I have Health Insurance</label>
              </div>
              {formData.has_health_insurance && (
                <div className="pl-8">
                  <div className="form-group">
                    <label className="form-label">Total Sum Insured (₹)</label>
                    <input type="number" name="health_sum_insured" value={formData.health_sum_insured} onChange={handleInputChange} className="form-input max-w-sm" />
                  </div>
                  <div className="flex items-center gap-3">
                    <input type="checkbox" name="covers_all_dependents" checked={formData.covers_all_dependents} onChange={handleInputChange} className="form-checkbox" />
                    <label className="text-sm">Covers all my dependents</label>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      case 5:
        return (
          <div className="animate-fade-in">
            <h2 className="text-2xl mb-6">Goal Details</h2>
            
            <div className="form-group">
              <label className="form-label">Goal Type</label>
              <select name="goal_type" value={formData.goal_type} onChange={handleInputChange} className="form-select">
                <option value="retirement">Retirement</option>
                <option value="house">Buying a House</option>
                <option value="education">Child's Education</option>
                <option value="marriage">Marriage</option>
                <option value="car">Buying a Car</option>
                <option value="other">Other</option>
              </select>
            </div>
            
            <div className="flex gap-4 flex-wrap">
              <div className="form-group flex-1 min-w-[250px]">
                <label className="form-label">Goal Amount (in today's ₹)</label>
                <input type="number" name="goal_amount" value={formData.goal_amount} onChange={handleInputChange} className="form-input" />
              </div>
              <div className="form-group flex-1 min-w-[250px]">
                <label className="form-label">Timeline (Years)</label>
                <input type="number" name="timeline_years" value={formData.timeline_years} onChange={handleInputChange} className="form-input" />
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Savings already earmarked for this goal (₹)</label>
              <input type="number" name="existing_goal_savings" value={formData.existing_goal_savings} onChange={handleInputChange} className="form-input" />
            </div>
            
            <div className="form-group">
              <label className="form-label">Percentage to be loan-financed (%)</label>
              <input type="number" name="loan_financed_pct" value={formData.loan_financed_pct} onChange={handleInputChange} className="form-input" max="100" min="0" />
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col flex-1 pb-12">
      <nav className="container flex items-center py-6 border-b border-color mb-8">
        <span className="text-xl font-bold">GoalWiser</span>
      </nav>

      <main className="container flex-1 max-w-4xl mx-auto w-full">
        {/* Progress Bar */}
        <div className="mb-10 hidden sm:flex justify-between items-center relative">
          <div className="absolute top-1/2 left-0 right-0 h-1 bg-bg-secondary -z-10 -translate-y-1/2"></div>
          <div 
            className="absolute top-1/2 left-0 h-1 bg-accent-primary -z-10 -translate-y-1/2 transition-all duration-300"
            style={{ width: `${(currentStep / (STEPS.length - 1)) * 100}%` }}
          ></div>
          
          {STEPS.map((step, idx) => (
            <div key={idx} className="flex flex-col items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold mb-2 transition-colors ${
                idx < currentStep ? 'bg-accent-primary text-white' : 
                idx === currentStep ? 'bg-bg-primary border-2 border-accent-primary text-accent-primary' : 
                'bg-bg-secondary text-muted'
              }`}>
                {idx < currentStep ? <Check size={20} /> : idx + 1}
              </div>
              <span className={`text-xs ${idx <= currentStep ? 'text-primary' : 'text-muted'}`}>
                {step}
              </span>
            </div>
          ))}
        </div>

        {/* Form Container */}
        <div className="glass-panel min-h-[400px] flex flex-col justify-between">
          <div>{renderStep()}</div>
          
          <div className="flex justify-between mt-12 pt-6 border-t border-color">
            <button 
              onClick={prevStep} 
              disabled={currentStep === 0}
              className="btn btn-secondary"
            >
              <ArrowLeft size={18} /> Back
            </button>
            <button 
              onClick={nextStep} 
              className="btn btn-primary"
            >
              {currentStep === STEPS.length - 1 ? 'Analyze My Profile' : 'Continue'} 
              {currentStep !== STEPS.length - 1 && <ArrowRight size={18} />}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Questionnaire;
