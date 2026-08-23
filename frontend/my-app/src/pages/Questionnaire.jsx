import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';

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
  { id: 6, label: 'Goals', icon: 'flag', desc: 'Financial Goals' },
  { id: 7, label: 'Inflows', icon: 'savings', desc: 'Future Inflows' },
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

// ── Indian Currency Utilities ───────────────────────────────────────────────
export function numberToWordsIndian(num) {
  if (num === undefined || num === null || num === '' || isNaN(num)) return '';
  let n = Math.floor(Number(num));
  if (n <= 0) return '';

  const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertChunk(val) {
    let str = '';
    if (val >= 100) {
      str += units[Math.floor(val / 100)] + ' Hundred ';
      val %= 100;
    }
    if (val >= 20) {
      str += tens[Math.floor(val / 10)] + (val % 10 !== 0 ? ' ' + units[val % 10] : '') + ' ';
    } else if (val > 0) {
      str += units[val] + ' ';
    }
    return str;
  }

  let words = '';

  if (n >= 10000000) {
    words += convertChunk(Math.floor(n / 10000000)) + 'Crore ';
    n %= 10000000;
  }
  if (n >= 100000) {
    words += convertChunk(Math.floor(n / 100000)) + 'Lakh ';
    n %= 100000;
  }
  if (n >= 1000) {
    words += convertChunk(Math.floor(n / 1000)) + 'Thousand ';
    n %= 1000;
  }
  if (n > 0) {
    words += convertChunk(n);
  }

  return words.trim().replace(/\s+/g, ' ') + ' Rupees';
}

export function parseAmountToRupees(val) {
  if (!val && val !== 0) return 0;
  const num = parseFloat(val);
  if (isNaN(num) || num <= 0) return 0;
  if (num <= 1000) {
    return Math.round(num * 100000);
  }
  return Math.round(num);
}

export function formatIndianCurrency(num) {
  if (!num && num !== 0) return '₹0';
  const val = Number(num);
  if (isNaN(val)) return '₹0';
  return '₹ ' + val.toLocaleString('en-IN');
}

export function getAmountWordsDisplay(val, isLakhs = false) {
  if (val === undefined || val === null || val === '' || isNaN(val)) return null;
  const num = parseFloat(val);
  if (isNaN(num) || num <= 0) return null;

  let rupees = num;
  if (isLakhs) {
    rupees = parseAmountToRupees(val);
  } else {
    rupees = Math.round(num);
  }

  const words = numberToWordsIndian(rupees);
  if (!words) return null;
  const formattedCurrency = formatIndianCurrency(rupees);

  return {
    rupees,
    words,
    formattedCurrency,
    displayStr: `In Words: ${words} (${formattedCurrency})`
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const Input = ({
  label,
  name,
  value,
  onChange,
  type = 'number',
  placeholder = '',
  hint = '',
  prefix = '',
  suffix = '',
  min,
  max,
  step,
  required,
  showWords,
  isLakhs
}) => {
  const shouldShowWords = showWords ?? (
    prefix === 'currency_rupee' ||
    prefix === 'attach_money' ||
    prefix === 'home' ||
    prefix === 'shopping_cart' ||
    prefix === 'savings' ||
    suffix === '₹' ||
    suffix === 'Lakhs'
  );

  const wordsObj = shouldShowWords ? getAmountWordsDisplay(value, isLakhs || suffix === 'Lakhs') : null;

  return (
    <div className="space-y-1.5">
      {label && <label className="block font-label-md text-[11px] text-on-surface uppercase tracking-wider font-semibold">{label}</label>}
      <div className="relative">
        {prefix && (
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <span className="material-symbols-outlined text-outline text-[18px]">{prefix}</span>
          </div>
        )}
        {suffix && (
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
            <span className="font-label-md text-[11px] text-outline font-semibold">{suffix}</span>
          </div>
        )}
        <input
          className={`w-full bg-surface-container-high border border-outline-variant/80 rounded-xl py-3 ${prefix ? 'pl-11' : 'pl-4'} ${suffix ? 'pr-16' : 'pr-4'} text-on-surface text-[14px] font-semibold focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all placeholder:text-on-surface-variant/40 shadow-inner`}
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          min={min}
          max={max}
          step={step}
          required={required}
        />
      </div>

      {wordsObj && (
        <div className="mt-1.5 px-3 py-1.5 bg-primary/10 rounded-lg border border-primary/20 flex items-center gap-1.5 text-primary animate-fadeIn">
          <span className="material-symbols-outlined text-[15px]">translate</span>
          <span className="text-[11px] font-bold">
            {wordsObj.displayStr}
          </span>
        </div>
      )}

      {hint && <p className="text-[12px] text-on-surface-variant/70 mt-1">{hint}</p>}
    </div>
  );
};

const Toggle = ({ label, checked, onChange, hint }) => (
  <div className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${checked ? 'bg-primary/10 border-primary/40 shadow-sm' : 'bg-surface-container-high/40 border-outline-variant/60'}`}>
    <div className="pr-4">
      <span className="text-[13px] text-on-surface font-bold">{label}</span>
      {hint && <p className="text-[11px] text-on-surface-variant/80 mt-0.5">{hint}</p>}
    </div>
    <button
      type="button"
      onClick={onChange}
      className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border border-outline-variant transition-colors duration-200 ease-in-out focus:outline-none ${checked ? 'bg-primary' : 'bg-surface-variant/90 hover:bg-surface-variant'
        }`}
      role="switch"
      aria-checked={checked}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full shadow-md ring-0 transition duration-200 ease-in-out mt-0.5 ${checked ? 'translate-x-5 bg-white' : 'translate-x-0.5 bg-outline'
          }`}
      />
    </button>
  </div>
);

export default function Questionnaire() {
  const navigate = useNavigate();
  const { user, isAuthenticated, saveReport } = useAuth();
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/questionnaire' } } });
    }
  }, [isAuthenticated, navigate]);
  const [form, setForm] = useState(initialForm);
  const [currentRiskQ, setCurrentRiskQ] = useState(0);
  const [expandedGoalIndex, setExpandedGoalIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [loadingText, setLoadingText] = useState('Analysing with AI...');
  const [error, setError] = useState('');

  const progressPct = Math.round((step / STEPS.length) * 100);

  // ── Generic handlers ─────────────────────────────────────────────────────
  const set = (key, val) => setForm(f => {
    const nextForm = { ...f, [key]: val };
    if (key === 'age' || key === 'retirement_age') {
      const userAge = Number(key === 'age' ? val : f.age) || 30;
      const retAge = Number(key === 'retirement_age' ? val : f.retirement_age) || 60;
      const yearsToRetire = Math.max(1, retAge - userAge);
      nextForm.goals = (f.goals || []).map(g => {
        if (g.goal_type && String(g.goal_type).toLowerCase().includes('retire')) {
          return { ...g, timeline_years: String(yearsToRetire) };
        }
        return g;
      });
    }
    return nextForm;
  });
  const setNested = (parent, key, val) => setForm(f => ({ ...f, [parent]: { ...f[parent], [key]: val } }));
  const setRiskAnswer = (qid, score) => setForm(f => ({ ...f, section_a: { ...f.section_a, [qid]: score } }));

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const finalVal = type === 'checkbox' ? checked : value;
    set(name, finalVal);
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
  const addGoal = () => {
    setForm(f => {
      const newGoals = [...f.goals, { goal_type: '', goal_amount: '', amount_is_future_value: false, timeline_years: '', existing_goal_savings: '', loan_financed_pct: '0' }];
      setExpandedGoalIndex(newGoals.length - 1);
      return { ...f, goals: newGoals };
    });
  };
  const removeGoal = (i) => {
    setForm(f => {
      const updated = f.goals.filter((_, idx) => idx !== i);
      setExpandedGoalIndex(prev => {
        if (prev === i) return Math.max(0, updated.length - 1);
        if (prev > i) return prev - 1;
        return prev;
      });
      return { ...f, goals: updated };
    });
  };
  const updateGoal = (i, field, val) => {
    setForm(f => {
      const userAge = Number(f.age) || 30;
      const retAge = Number(f.retirement_age) || 60;
      const yearsToRetire = Math.max(1, retAge - userAge);

      const updatedGoals = f.goals.map((g, idx) => {
        if (idx !== i) return g;
        const updated = { ...g, [field]: val };
        // If the goal is set to Retirement, automatically calculate and set timeline to (retirement_age - user_age)
        if (field === 'goal_type' && (String(val).toLowerCase().includes('retire') || val === 'Retirement Corpus')) {
          updated.timeline_years = String(yearsToRetire);
        }
        return updated;
      });

      return { ...f, goals: updatedGoals };
    });
  };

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
      for (let i = 0; i < form.goals.length; i++) {
        const g = form.goals[i];
        const label = g.goal_type ? `"${g.goal_type}"` : `Goal #${i + 1}`;
        if (!g.goal_type) {
          setError(`Goal #${i + 1} is missing a goal type. Please select what you're saving for.`);
          return;
        }
        if (!g.goal_amount || parseFloat(g.goal_amount) <= 0) {
          setError(`${label} is missing a target amount. Please enter how much you need.`);
          return;
        }
        if (!g.timeline_years || parseFloat(g.timeline_years) <= 0) {
          setError(`${label} is missing a target timeline. Please enter how many years you have to achieve this goal.`);
          return;
        }
      }
    }
    setError('');

    if (step === 2 && currentRiskQ < 7) {
      setCurrentRiskQ(q => q + 1);
      return;
    }
    if (step < 7) { setStep(s => s + 1); return; }
    // Submit on Step 7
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
      // ── Pre-submission validation ─────────────────────────────────────────
      const riskAnswers = form.section_a;
      const unansweredRisk = [1,2,3,4,5,6,7,8].filter(n => !(riskAnswers[`q${n}`] >= 1));
      if (unansweredRisk.length > 0) {
        const qLabels = {
          1: 'Certainty vs. Risk preference',
          2: 'Reaction to 20% portfolio drop',
          3: 'Steady vs. variable growth',
          4: 'General risk self-assessment',
          5: 'Double-or-half opportunity',
          6: 'Comfort with daily fluctuations',
          7: 'Guaranteed vs. uncertain reward',
          8: 'Response to bad outcomes',
        };
        const missing = unansweredRisk.map(n => `Q${n}: ${qLabels[n]}`).join(', ');
        setError(`Please answer all 8 risk questionnaire questions before submitting. You missed: ${missing}.`);
        setSubmitting(false);
        return;
      }

      const payload = buildPayload();
      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      const res = await fetch(`${apiBase}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errData = await res.json();
        let errMsg = `Something went wrong on our end (error ${res.status}). Please try again.`;
        if (errData.detail) {
          if (Array.isArray(errData.detail)) {
            // Map raw field validation errors to plain English
            const FIELD_LABELS = {
              q1: 'Risk Q1 (Certainty vs. Risk)',
              q2: 'Risk Q2 (Reaction to drop)',
              q3: 'Risk Q3 (Growth preference)',
              q4: 'Risk Q4 (Self-assessment)',
              q5: 'Risk Q5 (Double-or-half)',
              q6: 'Risk Q6 (Daily fluctuations)',
              q7: 'Risk Q7 (Guaranteed reward)',
              q8: 'Risk Q8 (Bad outcome response)',
              age: 'Your current age',
              retirement_age: 'Your target retirement age',
              monthly_income: 'Your monthly income',
              fixed_expenses: 'Your fixed monthly expenses',
              goal_amount: 'Goal target amount',
              timeline_years: 'Goal timeline (years)',
            };
            const messages = errData.detail.map((d) => {
              const fieldKey = d.loc[d.loc.length - 1];
              const label = FIELD_LABELS[fieldKey] || fieldKey;
              if (d.msg.includes('greater than or equal to 1')) {
                return `"${label}" — you haven't answered this question yet (please select an option).`;
              }
              if (d.msg.includes('greater than')) {
                return `"${label}" — this value must be greater than 0.`;
              }
              return `"${label}" — ${d.msg}.`;
            });
            errMsg = 'Please fix the following before submitting:\n• ' + messages.join('\n• ');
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
                if (saveReport) {
                  try {
                    await saveReport(data.report);
                  } catch (e) {
                    console.warn('Could not save report:', e);
                  }
                }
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
      goals: form.goals.map(g => {
        const isRetire = g.goal_type && String(g.goal_type).toLowerCase().includes('retire');
        const retireTimeline = Math.max(1, (parseInt(form.retirement_age) || 60) - (parseInt(form.age) || 30));
        const timelineYears = isRetire
          ? retireTimeline
          : (parseFloat(g.timeline_years) || 10);
        return {
          goal_type: g.goal_type,
          goal_amount: parseAmountToRupees(g.goal_amount),
          amount_is_future_value: g.amount_is_future_value,
          timeline_years: timelineYears,
          existing_goal_savings: parseAmountToRupees(g.existing_goal_savings),
          loan_financed_pct: parseFloat(g.loan_financed_pct) / 100 || 0,
        };
      })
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

  const currentRiskQuestion = RISK_QUESTIONS[currentRiskQ];
  const currentRiskAnswer = form.section_a[currentRiskQuestion?.id];

  const canProceedStep2 = step === 2 ? (currentRiskAnswer > 0) : true;

  return (
    <div className="bg-background text-on-surface min-h-screen flex overflow-hidden font-body-md relative antialiased">
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[80vh] bg-[radial-gradient(circle,rgba(118,214,213,0.05)_0%,rgba(7,19,39,0)_70%)] -z-10 pointer-events-none" />
      <div className="fixed inset-0 bg-background -z-20" />

      {/* Header */}
      <header className="bg-surface/60 backdrop-blur-md border-b border-outline-variant/30 fixed top-0 w-full z-50 flex justify-between items-center px-4 md:px-6 py-4">
        <div className="font-bold text-[20px] text-primary cursor-pointer flex items-center gap-2" onClick={() => navigate('/')}>
          <span className="material-symbols-outlined text-[26px]">psychology</span> GoalWiser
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
      <main className="flex-1 flex flex-col pt-20 md:pl-64 overflow-y-auto pb-20">
        <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center min-h-[calc(100vh-140px)] py-8 px-4 md:px-6">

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
                                <label className="text-[11px] text-on-surface-variant uppercase tracking-wider font-semibold">Loan Type</label>
                                <select className="w-full bg-surface-container-high/50 border border-outline-variant rounded-xl py-3 px-4 text-[14px] text-on-surface outline-none focus:border-primary"
                                  value={loan.type} onChange={e => updateLoan(i, 'type', e.target.value)}>
                                  {LOAN_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <Input label="Outstanding Amount" name={`loan_outstanding_${i}`} value={loan.outstanding} onChange={e => updateLoan(i, 'outstanding', e.target.value)} suffix="₹" placeholder="0" />
                                <Input label="Interest Rate (%)" name={`loan_rate_${i}`} value={loan.rate_pct} onChange={e => updateLoan(i, 'rate_pct', e.target.value)} suffix="%" placeholder="e.g. 8.5" step="0.1" />
                                <Input label="EMI / Month" name={`loan_emi_${i}`} value={loan.emi} onChange={e => updateLoan(i, 'emi', e.target.value)} suffix="₹" placeholder="0" />
                                <Input label="Remaining Tenure" name={`loan_tenure_${i}`} value={loan.tenure_months} onChange={e => updateLoan(i, 'tenure_months', e.target.value)} suffix="mos" placeholder="0" />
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
                    <div className="space-y-5">

                      {/* Life Insurance Block */}
                      <div className="p-4 bg-surface-container-high/30 rounded-xl border border-outline-variant/40 space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div>
                            <h4 className="text-[14px] font-bold text-on-surface flex items-center gap-2">
                              <span className="material-symbols-outlined text-primary text-[20px]">shield</span>
                              Life Insurance Cover
                            </h4>
                            <p className="text-[11px] text-on-surface-variant/70">Term plan, whole life, or ULIP policies.</p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => set('has_life_insurance', true)}
                              className={`px-4 py-2 rounded-xl text-[12px] font-bold transition-all ${form.has_life_insurance ? 'bg-primary text-on-primary shadow-md' : 'bg-surface-variant text-on-surface-variant hover:bg-primary/20'}`}
                            >
                              Yes, I Have
                            </button>
                            <button
                              type="button"
                              onClick={() => { set('has_life_insurance', false); set('life_sum_assured', ''); }}
                              className={`px-4 py-2 rounded-xl text-[12px] font-bold transition-all ${!form.has_life_insurance ? 'bg-surface-variant text-on-surface font-bold border border-outline-variant' : 'bg-surface-variant/40 text-on-surface-variant hover:bg-surface-variant'}`}
                            >
                              No Cover
                            </button>
                          </div>
                        </div>

                        {form.has_life_insurance && (
                          <div className="pt-2 border-t border-outline-variant/30 space-y-2.5 animate-fadeIn">
                            <Input
                              label="Total Sum Assured (across all policies)"
                              name="life_sum_assured"
                              value={form.life_sum_assured}
                              onChange={handleChange}
                              prefix="currency_rupee"
                              suffix="₹"
                              placeholder="e.g. 10000000 (1 Crore)"
                              hint="Sum assured of all your active term / life insurance policies."
                            />

                            {/* Quick Amount Presets for Life Insurance */}
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <span className="text-[10px] text-on-surface-variant font-medium">Quick Presets:</span>
                              {[
                                { label: '50 Lakhs', val: '5000000' },
                                { label: '1 Crore', val: '10000000' },
                                { label: '1.5 Crores', val: '15000000' },
                                { label: '2 Crores', val: '20000000' },
                                { label: '3 Crores', val: '30000000' },
                              ].map(p => (
                                <button
                                  key={p.val}
                                  type="button"
                                  onClick={() => set('life_sum_assured', p.val)}
                                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-all ${form.life_sum_assured === p.val ? 'border-primary bg-primary text-on-primary font-bold shadow-sm' : 'border-outline-variant/60 text-on-surface-variant hover:border-primary/50'}`}
                                >
                                  {p.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Health Insurance Block */}
                      <div className="p-4 bg-surface-container-high/30 rounded-xl border border-outline-variant/40 space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div>
                            <h4 className="text-[14px] font-bold text-on-surface flex items-center gap-2">
                              <span className="material-symbols-outlined text-primary text-[20px]">health_and_safety</span>
                              Health Insurance Cover
                            </h4>
                            <p className="text-[11px] text-on-surface-variant/70">Individual or family floater mediclaim policy.</p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => set('has_health_insurance', true)}
                              className={`px-4 py-2 rounded-xl text-[12px] font-bold transition-all ${form.has_health_insurance ? 'bg-primary text-on-primary shadow-md' : 'bg-surface-variant text-on-surface-variant hover:bg-primary/20'}`}
                            >
                              Yes, I Have
                            </button>
                            <button
                              type="button"
                              onClick={() => { set('has_health_insurance', false); set('health_sum_insured', ''); }}
                              className={`px-4 py-2 rounded-xl text-[12px] font-bold transition-all ${!form.has_health_insurance ? 'bg-surface-variant text-on-surface font-bold border border-outline-variant' : 'bg-surface-variant/40 text-on-surface-variant hover:bg-surface-variant'}`}
                            >
                              No Cover
                            </button>
                          </div>
                        </div>

                        {form.has_health_insurance && (
                          <div className="pt-2 border-t border-outline-variant/30 space-y-3 animate-fadeIn">
                            <Input
                              label="Total Sum Insured (Family/Individual)"
                              name="health_sum_insured"
                              value={form.health_sum_insured}
                              onChange={handleChange}
                              prefix="currency_rupee"
                              suffix="₹"
                              placeholder="e.g. 1000000 (10 Lakhs)"
                            />

                            {/* Quick Amount Presets for Health Insurance */}
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <span className="text-[10px] text-on-surface-variant font-medium">Quick Presets:</span>
                              {[
                                { label: '5 Lakhs', val: '500000' },
                                { label: '10 Lakhs', val: '1000000' },
                                { label: '15 Lakhs', val: '1500000' },
                                { label: '25 Lakhs', val: '2500000' },
                                { label: '50 Lakhs', val: '5000000' },
                              ].map(p => (
                                <button
                                  key={p.val}
                                  type="button"
                                  onClick={() => set('health_sum_insured', p.val)}
                                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-all ${form.health_sum_insured === p.val ? 'border-primary bg-primary text-on-primary font-bold shadow-sm' : 'border-outline-variant/60 text-on-surface-variant hover:border-primary/50'}`}
                                >
                                  {p.label}
                                </button>
                              ))}
                            </div>

                            <Toggle
                              label="Policy covers all dependents"
                              checked={form.covers_all_dependents}
                              onChange={() => set('covers_all_dependents', !form.covers_all_dependents)}
                              hint="Includes spouse, children, or dependent parents."
                            />
                          </div>
                        )}
                      </div>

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
                        <label className="text-[11px] text-on-surface uppercase tracking-wider font-semibold">Your Target Goals</label>
                      </div>

                      {form.goals.map((goal, i) => {
                        const isExpanded = (expandedGoalIndex === i);
                        const targetWords = getAmountWordsDisplay(goal.goal_amount, true);
                        const savingsWords = getAmountWordsDisplay(goal.existing_goal_savings, true);

                        if (!isExpanded) {
                          return (
                            <div
                              key={i}
                              onClick={() => setExpandedGoalIndex(i)}
                              className="mb-3 p-4 bg-surface-container-high/40 hover:bg-surface-container-high/70 rounded-xl border border-outline-variant/50 hover:border-primary/50 transition-all cursor-pointer flex items-center justify-between group shadow-sm"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center font-bold text-[13px] border border-primary/20">
                                  #{i + 1}
                                </div>
                                <div>
                                  <h4 className="text-[14px] font-bold text-on-surface flex items-center gap-2">
                                    {goal.goal_type || `Goal #${i + 1}`}
                                    {goal.timeline_years && (
                                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-surface-variant text-on-surface-variant">
                                        {goal.timeline_years} yrs
                                      </span>
                                    )}
                                  </h4>
                                  <p className="text-[12px] text-primary font-medium mt-0.5">
                                    {targetWords ? targetWords.displayStr : 'Amount not specified'}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-[11px] text-on-surface-variant group-hover:text-primary font-medium transition-colors flex items-center gap-1">
                                  <span className="material-symbols-outlined text-[16px]">edit</span> Edit
                                </span>
                                <span className="material-symbols-outlined text-[20px] text-on-surface-variant group-hover:text-primary transition-transform">
                                  expand_more
                                </span>
                                {form.goals.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); removeGoal(i); }}
                                    className="ml-2 p-1.5 text-[#ffb4ab] hover:text-[#ff8a80] hover:bg-error/15 rounded-lg transition-colors"
                                    title="Delete Goal"
                                  >
                                    <span className="material-symbols-outlined text-[18px]">delete</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div key={i} className="mb-4 p-5 bg-surface-container-high/30 rounded-xl border border-primary/40 relative shadow-md transition-all">
                            <div className="flex items-center justify-between mb-4 border-b border-outline-variant/30 pb-3">
                              <div className="flex items-center gap-2">
                                <span className="w-6 h-6 rounded-md bg-primary text-on-primary flex items-center justify-center font-bold text-[12px]">
                                  #{i + 1}
                                </span>
                                <h3 className="text-[14px] font-bold text-primary">
                                  {goal.goal_type ? `Goal #${i + 1}: ${goal.goal_type}` : `Goal #${i + 1}`}
                                </h3>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setExpandedGoalIndex(null)}
                                  className="text-[12px] text-on-surface-variant hover:text-primary flex items-center gap-1 px-3 py-1 rounded-lg bg-surface-container-high border border-outline-variant/40 hover:border-primary/40 transition-all font-medium"
                                >
                                  <span className="material-symbols-outlined text-[16px]">expand_less</span> Minimize
                                </button>
                                {form.goals.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeGoal(i)}
                                    className="text-[#ffb4ab] hover:text-[#ff8a80] text-[12px] flex items-center gap-1 px-3 py-1 rounded-lg bg-error/10 border border-error/20 hover:bg-error/20 transition-all font-medium"
                                  >
                                    <span className="material-symbols-outlined text-[16px]">delete</span> Delete
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="space-y-4">
                              {/* Goal Type */}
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

                                {/* Quick Presets */}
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

                              {/* Amount Input in Lakhs */}
                              <div className="space-y-2 bg-surface-container-high/20 p-3.5 rounded-xl border border-outline-variant/30">
                                <div className="flex items-center justify-between">
                                  <label className="block font-label-md text-[11px] text-on-surface uppercase tracking-wider font-semibold">
                                    Target Amount (in Lakhs ₹)
                                  </label>
                                  <span className="text-[10px] text-primary font-semibold bg-primary/10 px-2 py-0.5 rounded-md">
                                    National Currency (₹ Lakhs)
                                  </span>
                                </div>

                                <Input
                                  label=""
                                  name={`goal_amount_${i}`}
                                  value={goal.goal_amount}
                                  onChange={e => updateGoal(i, 'goal_amount', e.target.value)}
                                  prefix="currency_rupee"
                                  suffix="Lakhs"
                                  placeholder="e.g. 50 (for 50 Lakhs) or 5000000"
                                  required
                                  hint="Enter target amount in Lakhs (e.g., enter 50 for ₹ 50 Lakhs)."
                                />

                                {/* Quick Amount Presets */}
                                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                  <span className="text-[10px] text-on-surface-variant font-medium">Presets:</span>
                                  {[
                                    { label: '5 Lakhs', val: '5' },
                                    { label: '10 Lakhs', val: '10' },
                                    { label: '25 Lakhs', val: '25' },
                                    { label: '50 Lakhs', val: '50' },
                                    { label: '1 Crore', val: '100' },
                                    { label: '2.5 Crores', val: '250' }
                                  ].map(p => (
                                    <button
                                      key={p.val}
                                      type="button"
                                      onClick={() => updateGoal(i, 'goal_amount', p.val)}
                                      className={`px-2.5 py-0.5 rounded-lg border text-[11px] transition-all ${goal.goal_amount === p.val ? 'border-primary bg-primary text-on-primary font-bold' : 'border-outline-variant/60 text-on-surface-variant hover:border-primary'}`}
                                    >
                                      {p.label}
                                    </button>
                                  ))}
                                </div>

                                {/* Amount displayed in Words */}
                                {targetWords && (
                                  <div className="mt-2 p-2.5 bg-primary/10 rounded-lg border border-primary/20 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-primary text-[18px]">translate</span>
                                    <span className="text-[12px] font-bold text-primary">
                                      {targetWords.displayStr}
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="col-span-2">
                                <Toggle
                                  label="This amount is already in future terms"
                                  checked={goal.amount_is_future_value}
                                  onChange={() => updateGoal(i, 'amount_is_future_value', !goal.amount_is_future_value)}
                                  hint="Toggle ON if your amount accounts for inflation already."
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <Input
                                  label="Target Timeline (years)"
                                  name={`timeline_years_${i}`}
                                  value={goal.timeline_years}
                                  onChange={e => updateGoal(i, 'timeline_years', e.target.value)}
                                  placeholder="e.g. 10"
                                  min="1"
                                  hint={
                                    (goal.goal_type && String(goal.goal_type).toLowerCase().includes('retire'))
                                      ? `🎯 Auto-pegged to Retirement Age ${form.retirement_age || 60} (${goal.timeline_years || (Math.max(1, (Number(form.retirement_age || 60) - Number(form.age || 30))))} yrs).`
                                      : "Years from now."
                                  }
                                />

                                <div>
                                  <Input
                                    label="Existing Savings (in Lakhs)"
                                    name={`existing_goal_savings_${i}`}
                                    value={goal.existing_goal_savings}
                                    onChange={e => updateGoal(i, 'existing_goal_savings', e.target.value)}
                                    suffix="Lakhs"
                                    placeholder="e.g. 5"
                                    hint="Saved specifically for this goal."
                                  />
                                  {savingsWords && (
                                    <div className="mt-1 text-[11px] text-primary font-semibold">
                                      {savingsWords.displayStr}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-2">
                                <label className="text-[11px] text-on-surface uppercase tracking-wider">Loan Financing %</label>
                                <input
                                  type="range"
                                  min="0"
                                  max="80"
                                  step="5"
                                  value={goal.loan_financed_pct}
                                  onChange={e => updateGoal(i, 'loan_financed_pct', e.target.value)}
                                  className="w-full accent-primary"
                                />
                                <div className="flex justify-between text-[12px] text-on-surface-variant">
                                  <span>0%</span>
                                  <span className="text-primary font-bold">{goal.loan_financed_pct}% via loan</span>
                                  <span>80%</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* ── STEP 7: Expected Future Lumpsum Inflows ───────────────────────── */}
                {step === 7 && (
                  <>
                    {sectionTitle('savings', 'Expected Future Lumpsum Inflows', 'Known one-time future cash inflows (property sale, inheritance, maturing policy) to help achieve your goals.')}
                    <div className="space-y-4">

                      <div className="p-4 bg-primary/10 border border-primary/20 rounded-xl space-y-2">
                        <div className="flex items-center gap-2 text-primary font-bold text-[13px]">
                          <span className="material-symbols-outlined text-[18px]">info</span>
                          Why list future inflows?
                        </div>
                        <p className="text-[12px] text-primary/90 leading-relaxed">
                          If you expect a major lump-sum cash inflow in future years (e.g., selling real estate, maturing fixed deposits, or an inheritance), the AI Goal Planning agent will automatically factor it in to offset and reduce your required monthly investments!
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <label className="text-[11px] text-on-surface uppercase tracking-wider font-semibold">Future Inflow List</label>
                        <button
                          type="button"
                          onClick={addInflow}
                          className="flex items-center gap-1.5 text-[12px] font-bold text-primary bg-primary/10 hover:bg-primary/20 px-3 py-1.5 rounded-lg border border-primary/30 transition-all"
                        >
                          <span className="material-symbols-outlined text-[16px]">add_circle</span> Add Inflow
                        </button>
                      </div>

                      {form.lumpsum_inflows.length === 0 ? (
                        <div className="text-center py-8 px-4 bg-surface-container-high/20 border border-dashed border-outline-variant/60 rounded-xl space-y-2">
                          <span className="material-symbols-outlined text-[32px] text-on-surface-variant/40">account_balance_wallet</span>
                          <p className="text-[13px] font-medium text-on-surface-variant">No future inflows added yet</p>
                          <p className="text-[12px] text-on-surface-variant/60 max-w-sm mx-auto">
                            If you don't expect any major one-time inflows, you can directly click <span className="text-primary font-bold">"Analyse My Portfolio"</span> below to generate your plan.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {form.lumpsum_inflows.map((inflow, i) => {
                            const currentYr = new Date().getFullYear();
                            return (
                              <div key={i} className="p-4 bg-surface-container-high/30 rounded-xl border border-outline-variant/40 relative shadow-sm">
                                <div className="flex items-center justify-between mb-3 border-b border-outline-variant/30 pb-2">
                                  <span className="text-[12px] font-bold text-primary flex items-center gap-1.5">
                                    <span className="w-5 h-5 rounded-md bg-primary/20 text-primary flex items-center justify-center text-[11px]">#{i + 1}</span>
                                    Inflow Entry #{i + 1}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => removeInflow(i)}
                                    className="text-[#ffb4ab] hover:text-[#ff8a80] text-[12px] flex items-center gap-1 px-2.5 py-1 rounded-lg bg-error/10 hover:bg-error/20 transition-all font-medium"
                                  >
                                    <span className="material-symbols-outlined text-[16px]">delete</span> Delete
                                  </button>
                                </div>

                                <div className="space-y-3">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <Input
                                      label="Inflow Amount (₹)"
                                      name={`inflow_amount_${i}`}
                                      value={inflow.amount}
                                      onChange={e => updateInflow(i, 'amount', e.target.value)}
                                      prefix="currency_rupee"
                                      suffix="₹"
                                      placeholder="e.g. 1000000"
                                    />

                                    <div className="space-y-1.5">
                                      <Input
                                        label="Expected Year"
                                        name={`inflow_year_${i}`}
                                        value={inflow.expected_year}
                                        onChange={e => updateInflow(i, 'expected_year', e.target.value)}
                                        placeholder={currentYr + 5}
                                        min={currentYr}
                                        max={currentYr + 40}
                                      />
                                      {/* Quick Year Presets */}
                                      <div className="flex flex-wrap gap-1 pt-1">
                                        <span className="text-[10px] text-on-surface-variant font-medium self-center">Presets:</span>
                                        {[
                                          { label: `+3 yrs (${currentYr + 3})`, yr: currentYr + 3 },
                                          { label: `+5 yrs (${currentYr + 5})`, yr: currentYr + 5 },
                                          { label: `+7 yrs (${currentYr + 7})`, yr: currentYr + 7 },
                                          { label: `+10 yrs (${currentYr + 10})`, yr: currentYr + 10 },
                                        ].map(p => (
                                          <button
                                            key={p.yr}
                                            type="button"
                                            onClick={() => updateInflow(i, 'expected_year', p.yr)}
                                            className={`px-2 py-0.5 rounded-md border text-[10px] transition-all ${Number(inflow.expected_year) === p.yr ? 'border-primary bg-primary text-on-primary font-bold' : 'border-outline-variant/60 text-on-surface-variant hover:border-primary'}`}
                                          >
                                            {p.label}
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                    </div>
                  </>
                )}

                {/* Error message */}
                {error && (
                  <div className="mt-4 p-4 rounded-xl text-[13px] font-medium flex items-start gap-3" style={{ background: '#1e0a0a', border: '1px solid #dc2626', borderLeft: '4px solid #dc2626', color: '#fca5a5' }}>
                    <span className="material-symbols-outlined text-[18px] flex-shrink-0" style={{ color: '#ef4444' }}>error</span>
                    <span>{error}</span>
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

                  <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                    {/* Add Another Goal — only show on Step 6 */}
                    {step === 6 && (
                      <button
                        type="button"
                        onClick={() => { addGoal(); }}
                        className="w-full sm:w-auto px-6 py-3 rounded-xl text-[12px] font-bold uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
                        style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: '#1a1000', border: '1px solid #f59e0b' }}
                      >
                        <span className="material-symbols-outlined text-[18px]">add_circle</span>
                        Add Another Goal
                      </button>
                    )}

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
                          {step === 7 ? 'Analyse My Portfolio' : step === 2 && currentRiskQ < 7 ? 'Next Question' : 'Continue'}
                          <span className="material-symbols-outlined text-[18px]">{step === 7 ? 'analytics' : 'arrow_forward'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
