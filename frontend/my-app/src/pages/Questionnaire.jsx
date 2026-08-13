import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';

// ── Risk question definitions ─────────────────────────────────────────────────
const RISK_QUESTIONS = [
  {
    id: 'q1',
    text: "You're offered two sealed boxes. Box A definitely contains ₹10,000. Box B has a 50% chance of ₹25,000 and 50% chance of ₹2,000. Which do you pick?",
    options: [
      { score: 1, label: 'Definitely Box A — certainty matters most to me.' },
      { score: 2, label: 'Probably Box A — I lean toward the sure thing.' },
      { score: 3, label: "I'm genuinely torn between the two." },
      { score: 4, label: 'Probably Box B — the upside is worth the risk.' },
      { score: 5, label: 'Definitely Box B — I go for maximum potential.' },
    ],
  },
  {
    id: 'q2',
    text: 'Imagine you invested in something and, purely due to market conditions, its value dropped 20% in a month with no change in the underlying reason you invested. What\'s your instinct?',
    options: [
      { score: 1, label: 'Sell immediately — I cannot handle watching it fall further.' },
      { score: 2, label: 'Sell most of it and preserve what I can.' },
      { score: 3, label: 'Hold and monitor closely before deciding.' },
      { score: 4, label: 'Hold, and wait for it to recover — I trust the rationale.' },
      { score: 5, label: 'Buy more — this looks like an opportunity to average down.' },
    ],
  },
  {
    id: 'q3',
    text: "You're choosing between two hypothetical 10-year plans: Plan A grows steadily and predictably to a known amount. Plan B could end up much higher or somewhat lower than Plan A, unpredictably. Which appeals more?",
    options: [
      { score: 1, label: 'Plan A, strongly — I value predictability above all.' },
      { score: 2, label: 'Plan A, moderately — some certainty is important.' },
      { score: 3, label: "I'm roughly indifferent — depends on how much higher B could be." },
      { score: 4, label: 'Plan B, moderately — the higher potential is worth it.' },
      { score: 5, label: 'Plan B, strongly — I actively prefer the higher-upside path.' },
    ],
  },
  {
    id: 'q4',
    text: 'If you look back at decisions in your life generally (career, purchases, etc.), how would you describe yourself?',
    options: [
      { score: 1, label: 'Very cautious — I research extensively and avoid uncertainty.' },
      { score: 2, label: 'Somewhat cautious — I prefer safer options when available.' },
      { score: 3, label: 'Balanced — I weigh risks and rewards equally.' },
      { score: 4, label: 'Somewhat bold — I take calculated risks when odds look good.' },
      { score: 5, label: 'Bold — I actively seek high-upside opportunities.' },
    ],
  },
  {
    id: 'q5',
    text: 'A friend describes an opportunity that could double your money in 2 years, but could also lose half of it. Your first reaction?',
    options: [
      { score: 1, label: 'No — the downside is too severe to consider.' },
      { score: 2, label: "Unlikely — I'd need a lot more information and probably still pass." },
      { score: 3, label: "Maybe — I'd seriously evaluate it depending on details." },
      { score: 4, label: "Probably yes — it's an interesting risk-reward profile." },
      { score: 5, label: 'Excited — I love high-potential asymmetric bets.' },
    ],
  },
  {
    id: 'q6',
    text: 'Picture checking on something valuable to you every day and seeing its value change unpredictably — sometimes up a lot, sometimes down a lot. How would that feel over months?',
    options: [
      { score: 1, label: "Extremely stressful — I'd struggle to sleep." },
      { score: 2, label: 'Quite uncomfortable — I\'d feel anxious regularly.' },
      { score: 3, label: 'Mildly uncomfortable but manageable.' },
      { score: 4, label: 'Mostly okay — I understand volatility is part of the journey.' },
      { score: 5, label: 'Fine — I can emotionally detach from short-term swings.' },
    ],
  },
  {
    id: 'q7',
    text: "You're given a choice: a guaranteed small reward now, or a chance at a much bigger reward later that isn't guaranteed. Which do you lean toward, generally?",
    options: [
      { score: 1, label: 'Guaranteed small reward, always — certainty over waiting.' },
      { score: 2, label: 'Usually the guaranteed option, unless the bigger reward is compelling.' },
      { score: 3, label: 'Depends entirely on the gap and the probability.' },
      { score: 4, label: 'Usually the larger later reward if the odds are reasonable.' },
      { score: 5, label: 'Larger later reward — I am comfortable waiting and accepting uncertainty.' },
    ],
  },
  {
    id: 'q8',
    text: 'If a decision you made turned out badly due to factors outside your control, how would you typically react?',
    options: [
      { score: 1, label: "Devastated — I'd regret the decision for a long time." },
      { score: 2, label: 'Very upset, and I\'d be much more cautious next time.' },
      { score: 3, label: "Disappointed but I'd reflect, learn, and move on." },
      { score: 4, label: "I'd accept it — external factors are beyond my control." },
      { score: 5, label: "I'd stay calm — I expected some losses as part of the process." },
    ],
  },
];

const GOAL_TYPES = [
  { value: 'retirement', label: 'Retirement Corpus', icon: 'account_balance' },
  { value: 'house', label: 'Buy a House', icon: 'home' },
  { value: 'education', label: "Child's Education", icon: 'school' },
  { value: 'marriage', label: 'Marriage', icon: 'favorite' },
  { value: 'car', label: 'Buy a Car', icon: 'directions_car' },
  { value: 'vacation', label: 'Vacation / Travel', icon: 'flight' },
  { value: 'emergency', label: 'Emergency Fund', icon: 'shield' },
  { value: 'general', label: 'General Wealth Building', icon: 'trending_up' },
];

const LOAN_TYPES = ['Home', 'Car', 'Personal', 'Education', 'Gold', 'Loan Against Property', 'Credit Card', 'Other'];

const STEPS = [
  { id: 1, label: 'Profile', icon: 'person', desc: 'Basic Profile' },
  { id: 2, label: 'Risk', icon: 'query_stats', desc: 'Risk Tolerance' },
  { id: 3, label: 'Finances', icon: 'payments', desc: 'Income & Expenses' },
  { id: 4, label: 'Assets', icon: 'account_balance', desc: 'Retirement Assets' },
  { id: 5, label: 'Insurance', icon: 'verified_user', desc: 'Insurance' },
  { id: 6, label: 'Goal', icon: 'flag', desc: 'Your Goal' },
];

// ── Initial form state ────────────────────────────────────────────────────────
const initialForm = {
  // Section B
  age: '',
  retirement_age: '60',
  dependents: '0',
  monthly_income: '',
  income_type: 'fixed',
  fixed_expenses: '',
  discretionary_expenses: '',
  liquid_savings: '',
  loans: [],
  // Section A
  section_a: { q1: 0, q2: 0, q3: 0, q4: 0, q5: 0, q6: 0, q7: 0, q8: 0 },
  // Section C
  has_epf: false, epf: { balance: '', monthly_employee: '', monthly_employer: '' },
  has_ppf: false, ppf: { balance: '', monthly_contribution: '' },
  has_nps: false, nps: { balance: '', monthly_contribution: '', mode: 'auto', equity_pct_if_active: '50' },
  has_vpf: false, vpf: { balance: '', monthly_contribution: '' },
  has_superannuation: false, superannuation: { balance: '' },
  other_retirement: { description: '', balance: '' },
  // Section F
  has_life_insurance: false, life_sum_assured: '',
  has_health_insurance: false, health_sum_insured: '', covers_all_dependents: false,
  // Section D
  goals: [{ goal_type: '', goal_amount: '', amount_is_future_value: false, timeline_years: '', existing_goal_savings: '', loan_financed_pct: '0' }],
  // Section G
  lumpsum_inflows: [],
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const Input = ({ label, name, value, onChange, type = 'number', placeholder = '', hint = '', prefix = '', suffix = '', min, max, required }) => (
  <div className="space-y-2">
    <label className="block font-label-md text-[11px] text-on-surface uppercase tracking-wider">{label}</label>
    <div className="relative">
      {prefix && <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><span className="material-symbols-outlined text-outline text-[18px]">{prefix}</span></div>}
      {suffix && <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none"><span className="font-label-md text-[11px] text-outline">{suffix}</span></div>}
      <input
        className={`w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-3 ${prefix ? 'pl-11' : 'pl-4'} ${suffix ? 'pr-14' : 'pr-4'} text-on-surface text-[14px] focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-on-surface-variant/40`}
        type={type} name={name} value={value} onChange={onChange}
        placeholder={placeholder} min={min} max={max} required={required}
      />
    </div>
    {hint && <p className="text-[12px] text-on-surface-variant/70 mt-1">{hint}</p>}
  </div>
);

const Toggle = ({ label, checked, onChange, hint }) => (
  <div className="flex items-center justify-between p-3 bg-surface-container-high/30 rounded-xl border border-outline-variant/40">
    <div>
      <span className="text-[13px] text-on-surface font-medium">{label}</span>
      {hint && <p className="text-[11px] text-on-surface-variant/70 mt-0.5">{hint}</p>}
    </div>
    <button
      type="button"
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${checked ? 'bg-primary' : 'bg-surface-variant'}`}
    >
      <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform duration-200 ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  </div>
);

export default function Questionnaire() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(initialForm);
  const [currentRiskQ, setCurrentRiskQ] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [loadingText, setLoadingText] = useState('Analysing with AI...');
  const [error, setError] = useState('');

  const progressPct = Math.round((step / STEPS.length) * 100);

  // ── Generic handlers ─────────────────────────────────────────────────────
  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));
  const setNested = (parent, key, val) => setForm(f => ({ ...f, [parent]: { ...f[parent], [key]: val } }));
  const setRiskAnswer = (qid, score) => setForm(f => ({ ...f, section_a: { ...f.section_a, [qid]: score } }));

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    set(name, type === 'checkbox' ? checked : value);
  };

  // ── Loan helpers ─────────────────────────────────────────────────────────
  const addLoan = () => setForm(f => ({ ...f, loans: [...f.loans, { type: 'Personal', outstanding: '', rate_pct: '', emi: '', tenure_months: '' }] }));
  const removeLoan = (i) => setForm(f => ({ ...f, loans: f.loans.filter((_, idx) => idx !== i) }));
  const updateLoan = (i, field, val) => setForm(f => ({ ...f, loans: f.loans.map((l, idx) => idx === i ? { ...l, [field]: val } : l) }));

  // ── Lumpsum helpers ──────────────────────────────────────────────────────
  const addInflow = () => setForm(f => ({ ...f, lumpsum_inflows: [...f.lumpsum_inflows, { amount: '', expected_year: new Date().getFullYear() + 5 }] }));
  const removeInflow = (i) => setForm(f => ({ ...f, lumpsum_inflows: f.lumpsum_inflows.filter((_, idx) => idx !== i) }));
  const updateInflow = (i, field, val) => setForm(f => ({ ...f, lumpsum_inflows: f.lumpsum_inflows.map((l, idx) => idx === i ? { ...l, [field]: val } : l) }));

  // ── Goal helpers ─────────────────────────────────────────────────────────
  const addGoal = () => setForm(f => ({ ...f, goals: [...f.goals, { goal_type: '', goal_amount: '', amount_is_future_value: false, timeline_years: '', existing_goal_savings: '', loan_financed_pct: '0' }] }));
  const removeGoal = (i) => setForm(f => ({ ...f, goals: f.goals.filter((_, idx) => idx !== i) }));
  const updateGoal = (i, field, val) => setForm(f => ({ ...f, goals: f.goals.map((g, idx) => idx === i ? { ...g, [field]: val } : g) }));

  // ── Navigation ────────────────────────────────────────────────────────────
  const handleNext = async (e) => {
    e.preventDefault();

    if (step === 1 && (!form.age || !form.retirement_age)) {
      setError('Please fill in your age and retirement age.');
      return;
    }
    if (step === 3 && !form.monthly_income) {
      setError('Please enter your monthly income.');
      return;
    }
    if (step === 6) {
      const invalidGoal = form.goals.find(g => !g.goal_type || !g.goal_amount);
      if (invalidGoal) {
        setError('Please select a goal type and enter a target amount for all goals.');
        return;
      }
    }
    setError('');

    if (step === 2 && currentRiskQ < 7) {
      setCurrentRiskQ(q => q + 1);
      return;
    }
    if (step < 6) { setStep(s => s + 1); return; }
    // Submit
    await handleSubmit();
  };

  const handleBack = () => {
    if (step === 2 && currentRiskQ > 0) { setCurrentRiskQ(q => q - 1); return; }
    if (step > 1) { setStep(s => s - 1); return; }
    navigate('/');
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    setLoadingText('Initializing AI Pipeline...');
    try {
      const payload = buildPayload();
      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      const res = await fetch(`${apiBase}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errData = await res.json();
        let errMsg = `Server error ${res.status}`;
        if (errData.detail) {
          if (Array.isArray(errData.detail)) {
            errMsg = 'Please check your inputs: ' + errData.detail.map(d => `${d.loc[d.loc.length - 1]} - ${d.msg}`).join(', ');
          } else {
            errMsg = errData.detail;
          }
        }
        throw new Error(errMsg);
      }
      
      const NODE_MESSAGES = {
        start: 'Initializing AI Strategy Pipeline...',
        risk_profiling: 'Scoring Risk Tolerance Profile...',
        affordability: 'Calculating Cashflow & Investable Surplus...',
        retirement_aggregation: 'Aggregating EPF, PPF & Retirement Holdings...',
        insurance_adequacy: 'Checking Health & Life Protection Cover...',
        goal_planning: 'Solving Goal Projections & Inflation Targets...',
        asset_allocation: 'Optimizing Risk-Adjusted Asset Allocation...',
        instrument_recommendation: 'Selecting Specific Investment Instruments...',
        explanation: 'Synthesizing Personalized Executive Report...',
      };

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let done = false;
      let buffer = "";

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split("\n\n");
          buffer = parts.pop(); // keep incomplete chunk in buffer
          for (const part of parts) {
            if (part.startsWith("data: ")) {
              const data = JSON.parse(part.slice(6));
              if (data.type === "progress") {
                const nodeName = data.node;
                const msg = NODE_MESSAGES[nodeName] || `Processing ${nodeName}...`;
                setLoadingText(msg);
              } else if (data.type === "complete") {
                navigate('/dashboard', { state: { report: data.report } });
                return;
              } else if (data.type === "error") {
                throw new Error(data.detail);
              }
            }
          }
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to connect to backend. Check Ollama is running.');
      setSubmitting(false);
    }
  };

  const buildPayload = () => ({
    section_a: {
      q1: form.section_a.q1, q2: form.section_a.q2, q3: form.section_a.q3,
      q4: form.section_a.q4, q5: form.section_a.q5, q6: form.section_a.q6,
      q7: form.section_a.q7, q8: form.section_a.q8,
    },
    section_b: {
      age: parseInt(form.age),
      retirement_age: parseInt(form.retirement_age),
      monthly_income: parseFloat(form.monthly_income),
      income_type: form.income_type,
      fixed_expenses: parseFloat(form.fixed_expenses) || 0,
      discretionary_expenses: parseFloat(form.discretionary_expenses) || 0,
      liquid_savings: parseFloat(form.liquid_savings) || 0,
      dependents: parseInt(form.dependents) || 0,
      loans: form.loans.map(l => ({
        type: l.type,
        outstanding: parseFloat(l.outstanding) || 0,
        rate_pct: parseFloat(l.rate_pct) || 0,
        emi: parseFloat(l.emi) || 0,
        tenure_months: parseInt(l.tenure_months) || 0,
      })),
    },
    section_c: {
      has_epf: form.has_epf,
      epf: { balance: parseFloat(form.epf.balance) || 0, monthly_employee: parseFloat(form.epf.monthly_employee) || 0, monthly_employer: parseFloat(form.epf.monthly_employer) || 0 },
      has_ppf: form.has_ppf,
      ppf: { balance: parseFloat(form.ppf.balance) || 0, monthly_contribution: parseFloat(form.ppf.monthly_contribution) || 0 },
      has_nps: form.has_nps,
      nps: { balance: parseFloat(form.nps.balance) || 0, monthly_contribution: parseFloat(form.nps.monthly_contribution) || 0, mode: form.nps.mode, equity_pct_if_active: parseFloat(form.nps.equity_pct_if_active) || 50 },
      has_vpf: form.has_vpf,
      vpf: form.has_vpf ? { balance: parseFloat(form.vpf.balance) || 0, monthly_contribution: parseFloat(form.vpf.monthly_contribution) || 0 } : null,
      has_superannuation: form.has_superannuation,
      superannuation: form.has_superannuation ? { balance: parseFloat(form.superannuation.balance) || 0 } : null,
      other: form.other_retirement.balance ? { description: form.other_retirement.description, balance: parseFloat(form.other_retirement.balance) || 0 } : null,
    },
    section_d: {
      goals: form.goals.map(g => ({
        goal_type: g.goal_type,
        goal_amount: parseFloat(g.goal_amount) || 0,
        amount_is_future_value: g.amount_is_future_value,
        timeline_years: parseFloat(g.timeline_years) || 10,
        existing_goal_savings: parseFloat(g.existing_goal_savings) || 0,
        loan_financed_pct: parseFloat(g.loan_financed_pct) / 100 || 0,
      }))
    },
    section_f: {
      has_life_insurance: form.has_life_insurance,
      life_sum_assured: parseFloat(form.life_sum_assured) || 0,
      has_health_insurance: form.has_health_insurance,
      health_sum_insured: parseFloat(form.health_sum_insured) || 0,
      covers_all_dependents: form.covers_all_dependents,
    },
    section_g: {
      lumpsum_inflows: form.lumpsum_inflows.map(i => ({ amount: parseFloat(i.amount) || 0, expected_year: parseInt(i.expected_year) })).filter(i => i.amount > 0),
    },
    assumed_inflation_rate: 0.06,
  });

  // ── Render helpers ────────────────────────────────────────────────────────
  const cardClass = "w-full max-w-2xl glass-card rounded-[24px] border border-outline-variant p-6 md:p-10 shadow-xl relative overflow-hidden";
  const sectionTitle = (icon, text, sub) => (
    <div className="mb-6 text-center">
      <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mx-auto mb-3">
        <span className="material-symbols-outlined text-primary">{icon}</span>
      </div>
      <h1 className="text-[22px] md:text-[26px] font-bold text-on-surface mb-1">{text}</h1>
      <p className="text-[14px] text-on-surface-variant">{sub}</p>
    </div>
  );

  const riskAnswered = RISK_QUESTIONS.every(q => form.section_a[q.id] > 0);
  const currentRiskQuestion = RISK_QUESTIONS[currentRiskQ];
  const currentRiskAnswer = form.section_a[currentRiskQuestion?.id];

  const canProceedStep2 = step === 2 ? (currentRiskAnswer > 0) : true;

  return (
    <div className="bg-background text-on-surface min-h-screen flex overflow-hidden font-body-md relative antialiased">
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[80vh] bg-[radial-gradient(circle,rgba(118,214,213,0.05)_0%,rgba(7,19,39,0)_70%)] -z-10 pointer-events-none" />
      <div className="fixed inset-0 bg-background -z-20" />

      {/* Header */}
      <header className="bg-surface/60 backdrop-blur-md border-b border-outline-variant/30 fixed top-0 w-full z-50 flex justify-between items-center px-6 py-4">
        <div className="hidden md:flex w-64" />
        <div className="font-bold text-[20px] text-primary cursor-pointer flex items-center gap-2" onClick={() => navigate('/')}>
          <span className="material-symbols-outlined text-[24px]">psychology</span> GoalWiser
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <button className="text-on-surface-variant hover:text-primary transition-colors"><span className="material-symbols-outlined text-[20px]">account_circle</span></button>
        </div>
      </header>

      {/* Sidebar */}
      <nav className="hidden md:flex flex-col fixed left-0 h-full bg-surface/80 backdrop-blur-xl border-r border-outline-variant/20 shadow-2xl w-64 top-0 z-40 pt-20 pb-6 px-4">
        <div className="mb-6 px-2">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
              <span className="material-symbols-outlined text-primary text-[18px]">psychology</span>
            </div>
            <div>
              <p className="text-[14px] font-semibold text-primary">Questionnaire</p>
              <p className="text-[11px] text-on-surface-variant">{progressPct}% Complete</p>
            </div>
          </div>
          <div className="w-full h-1 bg-surface-variant rounded-full overflow-hidden">
            <div className="h-full bg-primary shadow-[0_0_8px_#76d6d5] transition-all duration-500" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
        <ul className="flex-1 space-y-1">
          {STEPS.map(s => (
            <li key={s.id}>
              <button
                onClick={() => setStep(s.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl transition-all duration-200 text-left ${step === s.id ? 'text-primary font-bold bg-primary/15 shadow-sm' : step > s.id ? 'text-primary/80 font-medium' : 'text-on-surface-variant hover:bg-surface-container-high/50'}`}
              >
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: step === s.id ? "'FILL' 1" : "'FILL' 0" }}>{s.icon}</span>
                <span className="text-[12px] uppercase tracking-wider">{s.label}</span>
                {step > s.id && <span className="ml-auto material-symbols-outlined text-[16px] text-primary/80">check_circle</span>}
              </button>
            </li>
          ))}
        </ul>
        <div className="border-t border-outline-variant/30 pt-4">
          <button className="w-full bg-transparent border border-outline-variant text-primary py-2 px-4 rounded-xl hover:bg-primary/5 transition-all text-[12px] uppercase tracking-wider flex items-center justify-center gap-2 font-semibold">
            <span className="material-symbols-outlined text-[16px]">save</span> Save Progress
          </button>
        </div>
      </nav>

      {/* Main */}
      <main className="flex-1 flex flex-col pt-20 md:pl-64 overflow-y-auto px-4 md:px-6 pb-20">
        <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center min-h-[calc(100vh-140px)] py-8">

          {/* Mobile step dots */}
          <div className="md:hidden flex gap-2 mb-6">
            {STEPS.map(s => (
              <div key={s.id} className={`w-2 h-2 rounded-full transition-all ${step === s.id ? 'bg-primary w-6' : step > s.id ? 'bg-primary/40' : 'bg-surface-variant'}`} />
            ))}
          </div>

          <form className="w-full flex flex-col items-center" onSubmit={handleNext}>
            <div className={cardClass}>
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-24 bg-primary/10 blur-[40px] rounded-full pointer-events-none opacity-40" />
              <div className="relative z-10">

                {/* ── STEP 1: Profile ──────────────────────────────────── */}
                {step === 1 && (
                  <>
                    {sectionTitle('person', "Let's start with your profile", 'Basic details about your age, retirement horizon, and family count.')}
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <Input label="Your Age" name="age" value={form.age} onChange={handleChange} placeholder="e.g. 32" min="18" max="75" required hint="Used to calculate investment horizon." />
                        <Input label="Target Retirement Age" name="retirement_age" value={form.retirement_age} onChange={handleChange} placeholder="e.g. 60" min="40" max="85" hint="Default: 60." />
                      </div>
                      
                      {/* Quick Age Presets */}
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">Quick Select Age</span>
                        <div className="flex flex-wrap gap-2">
                          {['25', '30', '35', '40', '45'].map(a => (
                            <button
                              key={a}
                              type="button"
                              onClick={() => set('age', a)}
                              className={`px-3.5 py-1.5 rounded-xl border text-[12px] font-medium transition-all ${form.age === a ? 'border-primary bg-primary/15 text-primary font-bold shadow-sm' : 'border-outline-variant text-on-surface-variant hover:border-primary/50'}`}
                            >
                              {a} yrs old
                            </button>
                          ))}
                        </div>
                      </div>

                      <Input label="Number of Dependents" name="dependents" value={form.dependents} onChange={handleChange} placeholder="0" min="0" hint="People who rely on your income (spouse, children, parents)." />
                    </div>
                  </>
                )}

                {/* ── STEP 2: Risk (8 MCQ questions) ──────────────────── */}
                {step === 2 && (
                  <>
                    {sectionTitle('query_stats', 'Understanding your risk mindset', `Question ${currentRiskQ + 1} of ${RISK_QUESTIONS.length} — answer naturally based on what feels right for you.`)}
                    <div className="mb-2">
                      <div className="w-full h-1 bg-surface-variant rounded-full mb-6 overflow-hidden">
                        <div className="h-full bg-primary/60 transition-all duration-300" style={{ width: `${((currentRiskQ + (currentRiskAnswer > 0 ? 1 : 0)) / RISK_QUESTIONS.length) * 100}%` }} />
                      </div>
                      <p className="text-[15px] text-on-surface font-medium leading-relaxed mb-5">
                        {currentRiskQuestion.text}
                      </p>
                      <div className="space-y-2">
                        {currentRiskQuestion.options.map(opt => (
                          <button
                            key={opt.score}
                            type="button"
                            onClick={() => setRiskAnswer(currentRiskQuestion.id, opt.score)}
                            className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${currentRiskAnswer === opt.score ? 'border-primary bg-primary/10 text-primary font-medium shadow-sm' : 'border-outline-variant bg-surface-container-high/30 text-on-surface hover:border-primary/50 hover:bg-primary/5'}`}
                          >
                            <div className="flex items-start gap-3">
                              <div className={`w-5 h-5 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center ${currentRiskAnswer === opt.score ? 'border-primary bg-primary' : 'border-outline-variant'}`}>
                                {currentRiskAnswer === opt.score && <div className="w-2 h-2 rounded-full bg-[#002020]" />}
                              </div>
                              <span className="text-[13px] leading-relaxed">{opt.label}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* ── STEP 3: Finances ─────────────────────────────────── */}
                {step === 3 && (
                  <>
                    {sectionTitle('payments', 'Monthly Cash Flow', 'Tell us about your net income and expenses so we can calculate your true surplus.')}
                    <div className="space-y-4">
                      <Input label="Monthly Take-Home Income" name="monthly_income" value={form.monthly_income} onChange={handleChange} placeholder="0" prefix="attach_money" suffix="₹" required hint="Net after taxes." />
                      <div className="space-y-2">
                        <label className="block text-[11px] text-on-surface uppercase tracking-wider font-semibold">Income Type</label>
                        <div className="flex gap-3">
                          {['fixed', 'variable'].map(t => (
                            <button key={t} type="button" onClick={() => set('income_type', t)}
                              className={`flex-1 py-3 rounded-xl border text-[13px] capitalize transition-all ${form.income_type === t ? 'border-primary bg-primary/10 text-primary font-bold' : 'border-outline-variant text-on-surface-variant hover:border-primary/50'}`}>
                              {t === 'fixed' ? '🏢 Fixed (Salaried)' : '📈 Variable (Freelance/Business)'}
                            </button>
                          ))}
                        </div>
                        {form.income_type === 'variable' && <p className="text-[12px] text-primary/80">A 20% buffer will be applied to your surplus for safety.</p>}
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <Input label="Fixed Monthly Expenses" name="fixed_expenses" value={form.fixed_expenses} onChange={handleChange} prefix="home" suffix="₹" placeholder="0" hint="Rent, EMIs, utilities." />
                        <Input label="Discretionary Expenses" name="discretionary_expenses" value={form.discretionary_expenses} onChange={handleChange} prefix="shopping_cart" suffix="₹" placeholder="0" hint="Food, entertainment, etc." />
                      </div>
                      <Input label="Liquid Savings / Emergency Fund" name="liquid_savings" value={form.liquid_savings} onChange={handleChange} prefix="savings" suffix="₹" placeholder="0" hint="Cash in savings/FD easily accessible." />

                      {/* Loans */}
                      <div className="pt-2">
                        <div className="flex items-center justify-between mb-3">
                          <label className="text-[11px] text-on-surface uppercase tracking-wider font-semibold">Active Loans</label>
                          <button type="button" onClick={addLoan} className="flex items-center gap-1 text-[12px] text-primary hover:text-primary/80 transition-colors font-semibold">
                            <span className="material-symbols-outlined text-[16px]">add_circle</span> Add Loan
                          </button>
                        </div>
                        {form.loans.length === 0 && (
                          <div className="text-center py-4 text-[13px] text-on-surface-variant/60 border border-dashed border-outline-variant/60 rounded-xl">
                            No active loans. Click "Add Loan" if you pay monthly EMIs.
                          </div>
                        )}
                        {form.loans.map((loan, i) => (
                          <div key={i} className="mb-3 p-4 bg-surface-container-high/30 rounded-xl border border-outline-variant/40">
                            <div className="flex justify-between items-center mb-3">
                              <span className="text-[13px] text-on-surface font-medium">Loan #{i + 1}</span>
                              <button type="button" onClick={() => removeLoan(i)} className="text-[#ffb4ab] hover:text-[#ff8a80] text-[12px] flex items-center gap-1">
                                <span className="material-symbols-outlined text-[16px]">delete</span>
                              </button>
                            </div>
                            <div className="space-y-3">
                              <div className="space-y-1">
                                <label className="text-[11px] text-on-surface-variant uppercase tracking-wider">Loan Type</label>
                                <select className="w-full bg-surface-container-high/50 border border-outline-variant rounded-xl py-2.5 px-3 text-[13px] text-on-surface outline-none focus:border-primary"
                                  value={loan.type} onChange={e => updateLoan(i, 'type', e.target.value)}>
                                  {LOAN_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                  <label className="text-[11px] text-on-surface-variant uppercase tracking-wider">Outstanding (₹)</label>
                                  <input className="w-full bg-surface-container-high/50 border border-outline-variant rounded-xl py-2.5 px-3 text-[13px] text-on-surface outline-none focus:border-primary" type="number" placeholder="0" value={loan.outstanding} onChange={e => updateLoan(i, 'outstanding', e.target.value)} />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[11px] text-on-surface-variant uppercase tracking-wider">Interest Rate (%)</label>
                                  <input className="w-full bg-surface-container-high/50 border border-outline-variant rounded-xl py-2.5 px-3 text-[13px] text-on-surface outline-none focus:border-primary" type="number" step="0.1" placeholder="e.g. 8.5" value={loan.rate_pct} onChange={e => updateLoan(i, 'rate_pct', e.target.value)} />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[11px] text-on-surface-variant uppercase tracking-wider">EMI / Month (₹)</label>
                                  <input className="w-full bg-surface-container-high/50 border border-outline-variant rounded-xl py-2.5 px-3 text-[13px] text-on-surface outline-none focus:border-primary" type="number" placeholder="0" value={loan.emi} onChange={e => updateLoan(i, 'emi', e.target.value)} />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[11px] text-on-surface-variant uppercase tracking-wider">Remaining (months)</label>
                                  <input className="w-full bg-surface-container-high/50 border border-outline-variant rounded-xl py-2.5 px-3 text-[13px] text-on-surface outline-none focus:border-primary" type="number" placeholder="0" value={loan.tenure_months} onChange={e => updateLoan(i, 'tenure_months', e.target.value)} />
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* ── STEP 4: Retirement Assets ─────────────────────────── */}
                {step === 4 && (
                  <>
                    {sectionTitle('account_balance', 'Existing Long-Term Savings', 'EPF, PPF, NPS, or other retirement accounts you already have saved.')}
                    <div className="space-y-4">
                      {/* EPF */}
                      <Toggle label="Employees' Provident Fund (EPF)" checked={form.has_epf} onChange={() => set('has_epf', !form.has_epf)} hint="Salaried employees with EPF deductions." />
                      {form.has_epf && (
                        <div className="ml-4 p-4 bg-surface-container-high/20 rounded-xl border border-primary/20 space-y-3">
                          <Input label="Current EPF Balance" name="balance" value={form.epf.balance} onChange={e => setNested('epf', 'balance', e.target.value)} suffix="₹" placeholder="0" />
                          <div className="grid grid-cols-2 gap-3">
                            <Input label="Your Monthly Contribution" name="monthly_employee" value={form.epf.monthly_employee} onChange={e => setNested('epf', 'monthly_employee', e.target.value)} suffix="₹" placeholder="0" />
                            <Input label="Employer's Monthly Contribution" name="monthly_employer" value={form.epf.monthly_employer} onChange={e => setNested('epf', 'monthly_employer', e.target.value)} suffix="₹" placeholder="0" />
                          </div>
                        </div>
                      )}
                      {/* PPF */}
                      <Toggle label="Public Provident Fund (PPF)" checked={form.has_ppf} onChange={() => set('has_ppf', !form.has_ppf)} />
                      {form.has_ppf && (
                        <div className="ml-4 p-4 bg-surface-container-high/20 rounded-xl border border-primary/20 space-y-3">
                          <div className="grid grid-cols-2 gap-3">
                            <Input label="PPF Balance" name="balance" value={form.ppf.balance} onChange={e => setNested('ppf', 'balance', e.target.value)} suffix="₹" placeholder="0" />
                            <Input label="Monthly Contribution" name="monthly_contribution" value={form.ppf.monthly_contribution} onChange={e => setNested('ppf', 'monthly_contribution', e.target.value)} suffix="₹" placeholder="0" hint="Max ₹12,500/month (₹1.5L/yr)." />
                          </div>
                        </div>
                      )}
                      {/* NPS */}
                      <Toggle label="National Pension Scheme (NPS)" checked={form.has_nps} onChange={() => set('has_nps', !form.has_nps)} />
                      {form.has_nps && (
                        <div className="ml-4 p-4 bg-surface-container-high/20 rounded-xl border border-primary/20 space-y-3">
                          <div className="grid grid-cols-2 gap-3">
                            <Input label="NPS Balance" name="balance" value={form.nps.balance} onChange={e => setNested('nps', 'balance', e.target.value)} suffix="₹" placeholder="0" />
                            <Input label="Monthly Contribution" name="monthly_contribution" value={form.nps.monthly_contribution} onChange={e => setNested('nps', 'monthly_contribution', e.target.value)} suffix="₹" placeholder="0" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[11px] text-on-surface uppercase tracking-wider">Allocation Type</label>
                            <div className="flex gap-3">
                              {['auto', 'active'].map(m => (
                                <button key={m} type="button" onClick={() => setNested('nps', 'mode', m)}
                                  className={`flex-1 py-2 rounded-lg border text-[13px] capitalize transition-all ${form.nps.mode === m ? 'border-primary bg-primary/10 text-primary font-bold' : 'border-outline-variant text-on-surface-variant'}`}>
                                  {m === 'auto' ? '🤖 Auto Choice' : '✋ Active Choice'}
                                </button>
                              ))}
                            </div>
                          </div>
                          {form.nps.mode === 'active' && (
                            <Input label="Equity % (Active Choice)" name="equity_pct_if_active" value={form.nps.equity_pct_if_active} onChange={e => setNested('nps', 'equity_pct_if_active', e.target.value)} suffix="%" placeholder="50" min="0" max="75" hint="Max 75% equity under Active Choice." />
                          )}
                        </div>
                      )}
                      {/* VPF */}
                      <Toggle label="Voluntary Provident Fund (VPF)" checked={form.has_vpf} onChange={() => set('has_vpf', !form.has_vpf)} hint="Additional EPF contributions beyond mandatory." />
                      {form.has_vpf && (
                        <div className="ml-4 p-4 bg-surface-container-high/20 rounded-xl border border-primary/20 space-y-3">
                          <div className="grid grid-cols-2 gap-3">
                            <Input label="VPF Balance" name="balance" value={form.vpf.balance} onChange={e => setNested('vpf', 'balance', e.target.value)} suffix="₹" placeholder="0" />
                            <Input label="Monthly Contribution" name="monthly_contribution" value={form.vpf.monthly_contribution} onChange={e => setNested('vpf', 'monthly_contribution', e.target.value)} suffix="₹" placeholder="0" />
                          </div>
                        </div>
                      )}
                      {/* Superannuation */}
                      <Toggle label="Superannuation Fund" checked={form.has_superannuation} onChange={() => set('has_superannuation', !form.has_superannuation)} hint="Employer-provided superannuation benefit." />
                      {form.has_superannuation && (
                        <div className="ml-4 p-4 bg-surface-container-high/20 rounded-xl border border-primary/20">
                          <Input label="Superannuation Balance" name="balance" value={form.superannuation.balance} onChange={e => setNested('superannuation', 'balance', e.target.value)} suffix="₹" placeholder="0" />
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* ── STEP 5: Insurance ──────────────────────────────────── */}
                {step === 5 && (
                  <>
                    {sectionTitle('verified_user', 'Protection & Insurance Safety', 'We check your health and life safety net before allocating investments.')}
                    <div className="space-y-4">
                      <Toggle label="I have Life Insurance" checked={form.has_life_insurance} onChange={() => set('has_life_insurance', !form.has_life_insurance)} hint="Term plan, whole life, or ULIP." />
                      {form.has_life_insurance && (
                        <div className="ml-4 p-4 bg-surface-container-high/20 rounded-xl border border-primary/20">
                          <Input label="Total Sum Assured (across all policies)" name="life_sum_assured" value={form.life_sum_assured} onChange={handleChange} suffix="₹" placeholder="0" hint="Add up all life policy cover amounts." />
                        </div>
                      )}

                      <Toggle label="I have Health Insurance" checked={form.has_health_insurance} onChange={() => set('has_health_insurance', !form.has_health_insurance)} hint="Individual or family floater policy." />
                      {form.has_health_insurance && (
                        <div className="ml-4 p-4 bg-surface-container-high/20 rounded-xl border border-primary/20 space-y-3">
                          <Input label="Total Sum Insured" name="health_sum_insured" value={form.health_sum_insured} onChange={handleChange} suffix="₹" placeholder="0" />
                          <Toggle label="Policy covers all dependents" checked={form.covers_all_dependents} onChange={() => set('covers_all_dependents', !form.covers_all_dependents)} hint="Includes spouse, children, parents if applicable." />
                        </div>
                      )}

                      <div className="mt-4 p-4 bg-primary/5 border border-primary/20 rounded-xl">
                        <p className="text-[12px] text-primary/80 leading-relaxed">
                          <span className="font-bold">Why this matters:</span> The AI checks if your coverage meets Indian practice benchmarks (10–15× annual income for life, ₹5 lakh/person for health). Gaps are flagged as a prerequisite — adequate insurance is your safety net before long-term investing.
                        </p>
                      </div>
                    </div>
                  </>
                )}

                {/* ── STEP 6: Goal ───────────────────────────────────────── */}
                {step === 6 && (
                  <>
                    {sectionTitle('flag', 'Your Financial Goals', 'What are you saving for? You can add multiple goals.')}
                    <div className="space-y-4">

                      <div className="flex items-center justify-between mb-2">
                        <label className="text-[11px] text-on-surface uppercase tracking-wider">Your Target Goals</label>
                        <button type="button" onClick={addGoal} className="flex items-center gap-1 text-[12px] text-primary hover:text-primary/80 transition-colors">
                          <span className="material-symbols-outlined text-[16px]">add_circle</span> Add Goal
                        </button>
                      </div>

                      {form.goals.map((goal, i) => (
                        <div key={i} className="mb-4 p-5 bg-surface-container-high/30 rounded-xl border border-outline-variant/40 relative">
                          {form.goals.length > 1 && (
                            <button type="button" onClick={() => removeGoal(i)} className="absolute top-4 right-4 text-[#ffb4ab] hover:text-[#ff8a80] text-[12px] flex items-center gap-1">
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                            </button>
                          )}
                          <h3 className="text-[13px] font-bold text-primary mb-4">Goal #{i + 1}</h3>

                          <div className="space-y-4">
                            <div className="space-y-1">
                              <label className="block font-label-md text-[11px] text-on-surface uppercase tracking-wider">Goal Type or Name</label>
                              <input
                                list="goal-suggestions"
                                className="w-full bg-surface-container-high/50 backdrop-blur-sm border border-outline-variant rounded-xl py-3 px-4 text-on-surface text-[14px] focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-on-surface-variant/40"
                                value={goal.goal_type}
                                onChange={e => updateGoal(i, 'goal_type', e.target.value)}
                                placeholder="E.g., Retirement, Buy a House..."
                                required
                              />
                              <datalist id="goal-suggestions">
                                {GOAL_TYPES.map(g => <option key={g.value} value={g.label} />)}
                              </datalist>

                              {/* Goal Quick Presets */}
                              <div className="space-y-1.5 pt-2">
                                <span className="text-[10px] font-semibold text-on-surface-variant uppercase tracking-wider">Quick Presets</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {GOAL_TYPES.map(gt => (
                                    <button
                                      key={gt.value}
                                      type="button"
                                      onClick={() => updateGoal(i, 'goal_type', gt.label)}
                                      className={`px-3 py-1 rounded-xl border text-[11px] font-medium transition-all ${goal.goal_type === gt.label ? 'border-primary bg-primary/15 text-primary font-bold shadow-sm' : 'border-outline-variant text-on-surface-variant hover:border-primary/50'}`}
                                    >
                                      {gt.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                              <div className="col-span-2">
                                <Input label="Target Amount" name={`goal_amount_${i}`} value={goal.goal_amount} onChange={e => updateGoal(i, 'goal_amount', e.target.value)} prefix="currency_rupee" suffix="₹" placeholder="e.g. 5000000" required hint="Enter the amount you need." />
                              </div>
                              <div className="col-span-2">
                                <Toggle
                                  label="This amount is already in future terms"
                                  checked={goal.amount_is_future_value}
                                  onChange={() => updateGoal(i, 'amount_is_future_value', !goal.amount_is_future_value)}
                                  hint="Toggle ON if your amount accounts for inflation already."
                                />
                              </div>
                              <Input label="Target Timeline (years)" name={`timeline_years_${i}`} value={goal.timeline_years} onChange={e => updateGoal(i, 'timeline_years', e.target.value)} placeholder="e.g. 10" min="1" hint="Years from now." />
                              <Input label="Existing Savings" name={`existing_goal_savings_${i}`} value={goal.existing_goal_savings} onChange={e => updateGoal(i, 'existing_goal_savings', e.target.value)} suffix="₹" placeholder="0" hint="Saved specifically for this." />
                            </div>

                            <div className="space-y-2">
                              <label className="text-[11px] text-on-surface uppercase tracking-wider">Loan Financing %</label>
                              <input type="range" min="0" max="80" step="5" value={goal.loan_financed_pct}
                                onChange={e => updateGoal(i, 'loan_financed_pct', e.target.value)}
                                className="w-full accent-primary" />
                              <div className="flex justify-between text-[12px] text-on-surface-variant">
                                <span>0%</span>
                                <span className="text-primary font-bold">{goal.loan_financed_pct}% via loan</span>
                                <span>80%</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}

                      {/* Lumpsum inflows */}
                      <div className="pt-2">
                        <div className="flex items-center justify-between mb-3">
                          <label className="text-[11px] text-on-surface uppercase tracking-wider">Expected Future Lumpsum Inflows</label>
                          <button type="button" onClick={addInflow} className="flex items-center gap-1 text-[12px] text-primary hover:text-primary/80">
                            <span className="material-symbols-outlined text-[16px]">add_circle</span> Add Inflow
                          </button>
                        </div>
                        <p className="text-[12px] text-on-surface-variant/70 mb-3">e.g., property sale, inheritance, maturing policy (optional)</p>
                        {form.lumpsum_inflows.map((inflow, i) => (
                          <div key={i} className="mb-2 p-3 bg-surface-container-high/20 rounded-xl border border-outline-variant/40 flex gap-3 items-start">
                            <div className="flex-1 grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <label className="text-[10px] text-on-surface-variant uppercase">Amount (₹)</label>
                                <input className="w-full bg-surface-container-high/50 border border-outline-variant rounded-lg py-2 px-3 text-[13px] text-on-surface outline-none focus:border-primary" type="number" placeholder="0" value={inflow.amount} onChange={e => updateInflow(i, 'amount', e.target.value)} />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] text-on-surface-variant uppercase">Expected Year</label>
                                <input className="w-full bg-surface-container-high/50 border border-outline-variant rounded-lg py-2 px-3 text-[13px] text-on-surface outline-none focus:border-primary" type="number" placeholder={new Date().getFullYear() + 5} value={inflow.expected_year} onChange={e => updateInflow(i, 'expected_year', e.target.value)} />
                              </div>
                            </div>
                            <button type="button" onClick={() => removeInflow(i)} className="mt-6 text-[#ffb4ab] hover:text-[#ff8a80]">
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Error message */}
                {error && (
                  <div className="mt-4 p-3 bg-[#93000a]/20 border border-[#ffb4ab]/30 rounded-xl text-[13px] text-[#ffb4ab]">
                    <span className="material-symbols-outlined text-[16px] mr-2">error</span>
                    {error}
                  </div>
                )}

                {/* Divider */}
                <div className="h-px w-full bg-gradient-to-r from-transparent via-outline-variant to-transparent my-6" />

                {/* Navigation buttons */}
                <div className="flex flex-col-reverse sm:flex-row justify-between items-center gap-3">
                  <button type="button" onClick={handleBack}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl border border-outline text-on-surface-variant text-[12px] uppercase tracking-wider hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">arrow_back</span> Back
                  </button>
                  <button type="submit"
                    disabled={submitting || !canProceedStep2}
                    className="w-full sm:w-auto px-8 py-3 rounded-xl btn-primary text-[12px] font-bold uppercase tracking-wider shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                    {submitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-[#002020] border-t-transparent rounded-full animate-spin" />
                        {loadingText}
                      </>
                    ) : (
                      <>
                        {step === 6 ? 'Analyse My Portfolio' : step === 2 && currentRiskQ < 7 ? 'Next Question' : 'Continue'}
                        <span className="material-symbols-outlined text-[18px]">{step === 6 ? 'analytics' : 'arrow_forward'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
