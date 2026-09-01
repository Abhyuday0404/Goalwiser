import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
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
  nps_withdrawal_strategy: 'default_60_40',  // 'default_60_40' | 'defer_annuity_full' | 'full_annuity'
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

  let shortFormat = '';
  if (rupees >= 10000000) {
    const cr = (rupees / 10000000).toLocaleString('en-IN', { maximumFractionDigits: 2 });
    shortFormat = `₹ ${cr} Crore${rupees >= 20000000 ? 's' : ''}`;
  } else if (rupees >= 100000) {
    const lakh = (rupees / 100000).toLocaleString('en-IN', { maximumFractionDigits: 2 });
    shortFormat = `₹ ${lakh} Lakh${rupees >= 200000 ? 's' : ''}`;
  } else if (rupees >= 1000) {
    const th = (rupees / 1000).toLocaleString('en-IN', { maximumFractionDigits: 2 });
    shortFormat = `₹ ${th} Thousand`;
  } else {
    shortFormat = `₹ ${rupees.toLocaleString('en-IN')}`;
  }

  const formattedCurrency = formatIndianCurrency(rupees);

  return {
    rupees,
    words,
    shortFormat,
    formattedCurrency,
    displayStr: `${shortFormat} (${words})`
  };
}

export function AmountWordsBadge({ value, isLakhs = false }) {
  const info = getAmountWordsDisplay(value, isLakhs);
  if (!info) return null;

  return (
    <div className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#f0f7f6] border border-[#cce3e1] text-[#132625] transition-all shadow-2xs">
      <span className="material-symbols-outlined text-[15px] text-[#f59e0b]">payments</span>
      <span className="text-[12px] font-extrabold tracking-tight text-[#132625]">
        {info.shortFormat}
      </span>
      <span className="text-[11px] text-[#475569] font-medium">
        ({info.words})
      </span>
    </div>
  );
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
  const location = useLocation();
  const { user, isAuthenticated, saveReport } = useAuth();
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/questionnaire' } } });
    }
  }, [isAuthenticated, navigate]);

  const [form, setForm] = useState(() => {
    const saved = location.state?.form || (() => {
      try {
        const stored = localStorage.getItem('goalwiser_form_data');
        return stored ? JSON.parse(stored) : null;
      } catch (e) {
        return null;
      }
    })();

    if (saved && typeof saved === 'object') {
      return {
        ...initialForm,
        ...saved,
        section_a: { ...initialForm.section_a, ...(saved.section_a || {}) },
        epf: { ...initialForm.epf, ...(saved.epf || {}) },
        ppf: { ...initialForm.ppf, ...(saved.ppf || {}) },
        nps: { ...initialForm.nps, ...(saved.nps || {}) },
        vpf: { ...initialForm.vpf, ...(saved.vpf || {}) },
        superannuation: { ...initialForm.superannuation, ...(saved.superannuation || {}) },
        other_retirement: { ...initialForm.other_retirement, ...(saved.other_retirement || {}) },
        goals: Array.isArray(saved.goals) && saved.goals.length > 0 ? saved.goals : initialForm.goals,
        loans: Array.isArray(saved.loans) ? saved.loans : initialForm.loans,
        lumpsum_inflows: Array.isArray(saved.lumpsum_inflows) ? saved.lumpsum_inflows : initialForm.lumpsum_inflows,
      };
    }
    return initialForm;
  });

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
                try {
                  localStorage.setItem('goalwiser_form_data', JSON.stringify(form));
                } catch (e) {}
                navigate('/dashboard', { state: { report: data.report, form: form } });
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
      nps_withdrawal_strategy: form.nps_withdrawal_strategy || 'default_60_40',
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

  const currentRiskQuestion = RISK_QUESTIONS[currentRiskQ];
  const currentRiskAnswer = form.section_a[currentRiskQuestion?.id];
  const canProceedStep2 = step === 2 ? (currentRiskAnswer > 0) : true;

  return (
    <div className="bg-[#f8f7f4] text-[#1e293b] min-h-screen flex overflow-x-hidden font-sans antialiased">
      {/* ── Left Sidebar ────────────────────────────────────────────────── */}
      <nav className="hidden md:flex flex-col fixed left-0 top-0 h-full w-72 bg-[#132625] text-slate-300 border-r border-[#1e3a38] z-40">
        {/* Brand Header */}
        <div className="p-6 border-b border-[#1e3a38]">
          <div className="flex items-center gap-2.5 text-[#f59e0b] font-extrabold text-[20px] cursor-pointer" onClick={() => navigate('/')}>
            <span className="material-symbols-outlined text-[24px]">account_balance</span>
            <span className="text-white tracking-tight">GoalWiser</span>
          </div>
          <p className="text-[11px] text-[#8a9a97] font-medium tracking-wide mt-1">Institutional Wealth Planning</p>
        </div>

        {/* Navigation Steps */}
        <div className="py-4 space-y-1 flex-1 overflow-y-auto">
          {STEPS.map((s) => {
            const isActive = step === s.id;
            const hasSavedData = Boolean(form.age || form.monthly_income || (form.goals && form.goals[0]?.goal_amount));
            const isCompleted = step > s.id || hasSavedData;
            return (
              <div
                key={s.id}
                onClick={() => setStep(s.id)}
                className={`flex items-center gap-3.5 px-6 py-3.5 text-[13px] font-semibold transition-all cursor-pointer relative ${
                  isActive
                    ? 'bg-[#1c3634] text-white border-l-4 border-[#f59e0b]'
                    : isCompleted
                    ? 'text-slate-300 hover:bg-[#182e2c]'
                    : 'text-[#6c7d7a] hover:text-slate-300'
                }`}
              >
                <span className={`material-symbols-outlined text-[18px] ${isActive ? 'text-[#f59e0b]' : isCompleted ? 'text-[#f59e0b]' : 'text-[#526461]'}`}>
                  {isCompleted && !isActive ? 'check_circle' : s.icon}
                </span>
                <span>{s.label}</span>
              </div>
            );
          })}
        </div>

        {/* Sidebar Footer */}
        <div className="p-6 border-t border-[#1e3a38] mt-auto">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#8a9a97]">
            <span>Step {step} of 7</span>
            <span>{progressPct}%</span>
          </div>
          <div className="w-full h-1.5 bg-[#1e3a38] rounded-full overflow-hidden mb-4">
            <div className="h-full bg-[#f59e0b] transition-all duration-300" style={{ width: `${progressPct}%` }} />
          </div>
          <button type="button" className="flex items-center gap-2 text-[12px] text-[#8a9a97] hover:text-white transition-colors">
            <span className="material-symbols-outlined text-[16px]">save</span>
            <span>Save Draft</span>
          </button>
        </div>
      </nav>

      {/* ── Main Content Area ────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col md:pl-72 pb-24 min-h-screen">
        {/* Mobile Header */}
        <header className="md:hidden bg-[#132625] border-b border-[#1e3a38] px-4 py-3 flex items-center justify-between text-white sticky top-0 z-30">
          <div className="flex items-center gap-2 text-[#f59e0b] font-bold text-[18px]" onClick={() => navigate('/')}>
            <span className="material-symbols-outlined">account_balance</span>
            <span className="text-white">GoalWiser</span>
          </div>
          <span className="text-[12px] text-[#8a9a97] font-semibold">Step {step} of 7</span>
        </header>

        {/* Canvas & Form Container */}
        <div className="w-full max-w-4xl mx-auto px-4 md:px-10 pt-8 md:pt-12">
          {/* Edit Mode Banner */}
          {location.state?.editMode && (
            <div className="mb-6 p-4 rounded-xl bg-[#f0f7f6] border border-[#cce3e1] flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-3 text-[#132625] font-bold text-[13px]">
                <span className="material-symbols-outlined text-[#f59e0b]">edit_note</span>
                <span>Editing Your Existing Plan — All your previous inputs have been loaded below. Modify any values and click Continue to update your roadmap.</span>
              </div>
            </div>
          )}

          {/* Section Header */}
          <div className="mb-8">
            <h1 className="text-[32px] md:text-[36px] font-extrabold text-[#0f172a] tracking-tight mb-2">
              {step === 1 && "Personal Profile"}
              {step === 2 && "Risk Assessment"}
              {step === 3 && "Income & Expenses"}
              {step === 4 && "Retirement Assets"}
              {step === 5 && "Insurance Coverage"}
              {step === 6 && "Financial Goals"}
              {step === 7 && "Review & Submit"}
            </h1>
            <p className="text-[14px] md:text-[15px] text-[#64748b] font-normal">
              {step === 1 && "Define your core personal details to build a targeted plan."}
              {step === 2 && "Understand your risk mindset to determine optimal asset allocation."}
              {step === 3 && "Define your monthly net cash flow and investable surplus."}
              {step === 4 && "Aggregate your existing long-term retirement accounts and EPF/PPF/NPS."}
              {step === 5 && "Check health and life protection net before allocating long-term investments."}
              {step === 6 && "Define what you are saving towards to build a targeted plan."}
              {step === 7 && "Review expected lump-sum inflows and execute your personalized strategy."}
            </p>
            <div className="h-px bg-[#e2e8f0] w-full mt-6" />
          </div>

          <form onSubmit={handleNext}>
            {/* Main Content Card */}
            <div className="bg-white rounded-xl border border-[#e2e8f0] shadow-sm p-6 md:p-8 mb-6">
              {/* ── STEP 1: Profile ──────────────────────────────────── */}
              {step === 1 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">Your Age</label>
                      <input
                        type="number"
                        name="age"
                        value={form.age}
                        onChange={handleChange}
                        placeholder="e.g. 32"
                        min="18"
                        max="75"
                        required
                        className="w-full bg-[#f8fafc] border border-[#cbd5e1] focus:border-[#132625] focus:bg-white text-[14px] text-[#0f172a] font-medium px-4 py-3 rounded-lg outline-none transition-all"
                      />
                      <p className="text-[11px] text-[#64748b] mt-1.5">Used to calculate investment horizon.</p>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">Target Retirement Age</label>
                      <input
                        type="number"
                        name="retirement_age"
                        value={form.retirement_age}
                        onChange={handleChange}
                        placeholder="e.g. 60"
                        min="40"
                        max="85"
                        className="w-full bg-[#f8fafc] border border-[#cbd5e1] focus:border-[#132625] focus:bg-white text-[14px] text-[#0f172a] font-medium px-4 py-3 rounded-lg outline-none transition-all"
                      />
                      <p className="text-[11px] text-[#64748b] mt-1.5">Default: 60.</p>
                    </div>
                  </div>

                  {/* Quick Age Presets */}
                  <div>
                    <span className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">Quick Select Age</span>
                    <div className="flex flex-wrap gap-2">
                      {['25', '30', '35', '40', '45'].map(a => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => set('age', a)}
                          className={`px-4 py-2 rounded-lg border text-[12px] font-bold transition-all ${form.age === a ? 'bg-[#f59e0b] border-[#f59e0b] text-white shadow-xs' : 'bg-[#f8fafc] border-[#e2e8f0] text-slate-600 hover:border-slate-300'}`}
                        >
                          {a} yrs old
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">Number of Dependents</label>
                    <input
                      type="number"
                      name="dependents"
                      value={form.dependents}
                      onChange={handleChange}
                      placeholder="0"
                      min="0"
                      className="w-full bg-[#f8fafc] border border-[#cbd5e1] focus:border-[#132625] focus:bg-white text-[14px] text-[#0f172a] font-medium px-4 py-3 rounded-lg outline-none transition-all"
                    />
                    <p className="text-[11px] text-[#64748b] mt-1.5">People who rely on your income (spouse, children, parents).</p>
                  </div>
                </div>
              )}

              {/* ── STEP 2: Risk (8 MCQ questions) ──────────────────── */}
              {step === 2 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between text-[12px] font-bold text-[#64748b]">
                    <span>Question {currentRiskQ + 1} of {RISK_QUESTIONS.length}</span>
                    <span>{Math.round(((currentRiskQ + (currentRiskAnswer > 0 ? 1 : 0)) / RISK_QUESTIONS.length) * 100)}% Answered</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#f59e0b] transition-all duration-300" style={{ width: `${((currentRiskQ + (currentRiskAnswer > 0 ? 1 : 0)) / RISK_QUESTIONS.length) * 100}%` }} />
                  </div>

                  <p className="text-[16px] text-[#0f172a] font-semibold leading-relaxed">
                    {currentRiskQuestion.text}
                  </p>

                  <div className="space-y-3 pt-2">
                    {currentRiskQuestion.options.map(opt => (
                      <button
                        key={opt.score}
                        type="button"
                        onClick={() => setRiskAnswer(currentRiskQuestion.id, opt.score)}
                        className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 ${
                          currentRiskAnswer === opt.score
                            ? 'border-[#132625] bg-[#f0f7f6] text-[#0f172a] font-semibold shadow-xs'
                            : 'border-[#e2e8f0] bg-[#f8fafc] text-[#334155] hover:border-slate-300'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center ${currentRiskAnswer === opt.score ? 'border-[#132625] bg-[#132625]' : 'border-slate-300'}`}>
                          {currentRiskAnswer === opt.score && <div className="w-2 h-2 rounded-full bg-[#f59e0b]" />}
                        </div>
                        <span className="text-[13.5px] leading-relaxed">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ── STEP 3: Finances ─────────────────────────────────── */}
              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">Monthly Take-Home Income</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                      <input
                        type="number"
                        name="monthly_income"
                        value={form.monthly_income}
                        onChange={handleChange}
                        placeholder="0"
                        required
                        className="w-full bg-[#f8fafc] border border-[#cbd5e1] focus:border-[#132625] focus:bg-white text-[14px] text-[#0f172a] font-medium pl-9 pr-4 py-3 rounded-lg outline-none transition-all"
                      />
                    </div>
                    <AmountWordsBadge value={form.monthly_income} />
                    <p className="text-[11px] text-[#64748b] mt-1.5">Net after taxes.</p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">Income Type</label>
                    <div className="grid grid-cols-2 gap-3">
                      {['fixed', 'variable'].map(t => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => set('income_type', t)}
                          className={`py-3 rounded-lg border text-[13px] font-bold capitalize transition-all ${
                            form.income_type === t ? 'border-[#132625] bg-[#f0f7f6] text-[#132625]' : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {t === 'fixed' ? '🏢 Fixed (Salaried)' : '📈 Variable (Business)'}
                        </button>
                      ))}
                    </div>
                    {form.income_type === 'variable' && <p className="text-[12px] text-[#f59e0b] font-medium mt-1.5">A 20% safety buffer will be applied to your surplus.</p>}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">Fixed Monthly Expenses</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                        <input
                          type="number"
                          name="fixed_expenses"
                          value={form.fixed_expenses}
                          onChange={handleChange}
                          placeholder="0"
                          className="w-full bg-[#f8fafc] border border-[#cbd5e1] focus:border-[#132625] focus:bg-white text-[14px] text-[#0f172a] font-medium pl-9 pr-4 py-3 rounded-lg outline-none transition-all"
                        />
                      </div>
                      <AmountWordsBadge value={form.fixed_expenses} />
                      <p className="text-[11px] text-[#64748b] mt-1.5">Rent, EMIs, utilities.</p>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">Discretionary Expenses</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                        <input
                          type="number"
                          name="discretionary_expenses"
                          value={form.discretionary_expenses}
                          onChange={handleChange}
                          placeholder="0"
                          className="w-full bg-[#f8fafc] border border-[#cbd5e1] focus:border-[#132625] focus:bg-white text-[14px] text-[#0f172a] font-medium pl-9 pr-4 py-3 rounded-lg outline-none transition-all"
                        />
                      </div>
                      <AmountWordsBadge value={form.discretionary_expenses} />
                      <p className="text-[11px] text-[#64748b] mt-1.5">Food, entertainment, lifestyle.</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">Liquid Savings / Emergency Fund</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                      <input
                        type="number"
                        name="liquid_savings"
                        value={form.liquid_savings}
                        onChange={handleChange}
                        placeholder="0"
                        className="w-full bg-[#f8fafc] border border-[#cbd5e1] focus:border-[#132625] focus:bg-white text-[14px] text-[#0f172a] font-medium pl-9 pr-4 py-3 rounded-lg outline-none transition-all"
                      />
                    </div>
                    <AmountWordsBadge value={form.liquid_savings} />
                    <p className="text-[11px] text-[#64748b] mt-1.5">Cash in savings/FD easily accessible.</p>
                  </div>

                  {/* Active Loans */}
                  <div className="pt-4 border-t border-[#e2e8f0]">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[11px] font-bold text-[#475569] uppercase tracking-wider">Active Loans</span>
                      <button type="button" onClick={addLoan} className="flex items-center gap-1 text-[12px] font-bold text-[#f59e0b] hover:text-[#b45309] transition-colors">
                        <span className="material-symbols-outlined text-[16px]">add_circle</span> Add Loan
                      </button>
                    </div>

                    {form.loans.length === 0 ? (
                      <p className="text-[12px] text-slate-400 italic">No active loans added.</p>
                    ) : (
                      <div className="space-y-4">
                        {form.loans.map((loan, i) => (
                          <div key={i} className="p-4 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-[12px] font-bold text-[#0f172a]">Loan #{i + 1}</span>
                              <button type="button" onClick={() => removeLoan(i)} className="text-red-500 hover:text-red-700 text-[12px] flex items-center gap-1 font-bold">
                                <span className="material-symbols-outlined text-[16px]">delete</span> Delete
                              </button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1">Loan Type</label>
                                <select className="w-full bg-white border border-[#cbd5e1] rounded-lg py-2.5 px-3 text-[13px] font-medium outline-none"
                                  value={loan.type} onChange={e => updateLoan(i, 'type', e.target.value)}>
                                  {LOAN_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1">Outstanding (₹)</label>
                                <input type="number" value={loan.outstanding} onChange={e => updateLoan(i, 'outstanding', e.target.value)} placeholder="0" className="w-full bg-white border border-[#cbd5e1] rounded-lg py-2.5 px-3 text-[13px] outline-none" />
                                <AmountWordsBadge value={loan.outstanding} />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1">Interest Rate (%)</label>
                                <input type="number" step="0.1" value={loan.rate_pct} onChange={e => updateLoan(i, 'rate_pct', e.target.value)} placeholder="e.g. 8.5" className="w-full bg-white border border-[#cbd5e1] rounded-lg py-2.5 px-3 text-[13px] outline-none" />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1">EMI / Month (₹)</label>
                                <input type="number" value={loan.emi} onChange={e => updateLoan(i, 'emi', e.target.value)} placeholder="0" className="w-full bg-white border border-[#cbd5e1] rounded-lg py-2.5 px-3 text-[13px] outline-none" />
                                <AmountWordsBadge value={loan.emi} />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── STEP 4: Retirement Assets ─────────────────────────── */}
              {step === 4 && (
                <div className="space-y-6">
                  {/* EPF */}
                  <div className="p-4 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] space-y-3">
                    <div className="flex items-center justify-between cursor-pointer" onClick={() => set('has_epf', !form.has_epf)}>
                      <span className="text-[14px] font-bold text-[#0f172a]">Employees' Provident Fund (EPF)</span>
                      <button type="button" className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${form.has_epf ? 'bg-[#f59e0b]' : 'bg-slate-300'}`}>
                        <div className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${form.has_epf ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    {form.has_epf && (
                      <div className="pt-3 border-t border-[#e2e8f0] grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1">Current EPF Balance (₹)</label>
                          <input type="number" value={form.epf.balance} onChange={e => setNested('epf', 'balance', e.target.value)} placeholder="0" className="w-full bg-white border border-[#cbd5e1] rounded-lg py-2.5 px-3 text-[13px] outline-none" />
                          <AmountWordsBadge value={form.epf.balance} />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1">Your Monthly (₹)</label>
                          <input type="number" value={form.epf.monthly_employee} onChange={e => setNested('epf', 'monthly_employee', e.target.value)} placeholder="0" className="w-full bg-white border border-[#cbd5e1] rounded-lg py-2.5 px-3 text-[13px] outline-none" />
                          <AmountWordsBadge value={form.epf.monthly_employee} />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1">Employer Monthly (₹)</label>
                          <input type="number" value={form.epf.monthly_employer} onChange={e => setNested('epf', 'monthly_employer', e.target.value)} placeholder="0" className="w-full bg-white border border-[#cbd5e1] rounded-lg py-2.5 px-3 text-[13px] outline-none" />
                          <AmountWordsBadge value={form.epf.monthly_employer} />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* PPF */}
                  <div className="p-4 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] space-y-3">
                    <div className="flex items-center justify-between cursor-pointer" onClick={() => set('has_ppf', !form.has_ppf)}>
                      <span className="text-[14px] font-bold text-[#0f172a]">Public Provident Fund (PPF)</span>
                      <button type="button" className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${form.has_ppf ? 'bg-[#f59e0b]' : 'bg-slate-300'}`}>
                        <div className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${form.has_ppf ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    {form.has_ppf && (
                      <div className="pt-3 border-t border-[#e2e8f0] grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1">PPF Balance (₹)</label>
                          <input type="number" value={form.ppf.balance} onChange={e => setNested('ppf', 'balance', e.target.value)} placeholder="0" className="w-full bg-white border border-[#cbd5e1] rounded-lg py-2.5 px-3 text-[13px] outline-none" />
                          <AmountWordsBadge value={form.ppf.balance} />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1">Monthly Contribution (₹)</label>
                          <input type="number" value={form.ppf.monthly_contribution} onChange={e => setNested('ppf', 'monthly_contribution', e.target.value)} placeholder="0" className="w-full bg-white border border-[#cbd5e1] rounded-lg py-2.5 px-3 text-[13px] outline-none" />
                          <AmountWordsBadge value={form.ppf.monthly_contribution} />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* NPS */}
                  <div className="p-4 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] space-y-3">
                    <div className="flex items-center justify-between cursor-pointer" onClick={() => set('has_nps', !form.has_nps)}>
                      <span className="text-[14px] font-bold text-[#0f172a]">National Pension Scheme (NPS)</span>
                      <button type="button" className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${form.has_nps ? 'bg-[#f59e0b]' : 'bg-slate-300'}`}>
                        <div className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${form.has_nps ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    {form.has_nps && (
                      <div className="pt-3 border-t border-[#e2e8f0] space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1">NPS Balance (₹)</label>
                            <input type="number" value={form.nps.balance} onChange={e => setNested('nps', 'balance', e.target.value)} placeholder="0" className="w-full bg-white border border-[#cbd5e1] rounded-lg py-2.5 px-3 text-[13px] outline-none" />
                            <AmountWordsBadge value={form.nps.balance} />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1">Monthly Contribution (₹)</label>
                            <input type="number" value={form.nps.monthly_contribution} onChange={e => setNested('nps', 'monthly_contribution', e.target.value)} placeholder="0" className="w-full bg-white border border-[#cbd5e1] rounded-lg py-2.5 px-3 text-[13px] outline-none" />
                            <AmountWordsBadge value={form.nps.monthly_contribution} />
                          </div>
                        </div>

                        {/* ── NPS Withdrawal Strategy ─────────────────────── */}
                        <div className="pt-3 border-t border-[#e2e8f0]">
                          <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-3">
                            NPS Withdrawal Strategy at Retirement
                          </label>
                          <div className="space-y-2">
                            {[
                              {
                                key: 'default_60_40',
                                title: 'Option A — PFRDA Default (60% Lump Sum + 40% Annuity)',
                                desc: 'Withdraw 60% tax-free at retirement (Sec 10(12A)). Remaining 40% converts to a monthly annuity pension.',
                                tag: 'Most Common',
                                tagColor: 'bg-emerald-100 text-emerald-800',
                              },
                              {
                                key: 'defer_annuity_full',
                                title: 'Option B — Defer & Let Full Corpus Grow (Up to Age 75)',
                                desc: 'Keep the entire NPS corpus invested and compounding after retirement. Withdraw later when needed (PFRDA allows deferral to age 75). Best if you have other post-retirement income.',
                                tag: 'Maximise Growth',
                                tagColor: 'bg-blue-100 text-blue-800',
                              },
                              {
                                key: 'full_annuity',
                                title: 'Option C — Full Annuity (100% Corpus → Monthly Pension)',
                                desc: 'Voluntarily convert the entire NPS corpus into a guaranteed life annuity at retirement for maximum monthly income. No lump sum taken.',
                                tag: 'Maximum Guaranteed Income',
                                tagColor: 'bg-amber-100 text-amber-800',
                              },
                            ].map(opt => (
                              <div
                                key={opt.key}
                                onClick={() => set('nps_withdrawal_strategy', opt.key)}
                                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                                  form.nps_withdrawal_strategy === opt.key
                                    ? 'border-[#132625] bg-[#132625]/5'
                                    : 'border-[#e2e8f0] bg-white hover:border-[#132625]/40'
                                }`}
                              >
                                <div className="flex items-start gap-3">
                                  <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center ${
                                    form.nps_withdrawal_strategy === opt.key
                                      ? 'border-[#132625] bg-[#132625]'
                                      : 'border-[#cbd5e1]'
                                  }`}>
                                    {form.nps_withdrawal_strategy === opt.key && (
                                      <div className="w-1.5 h-1.5 rounded-full bg-white" />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap mb-1">
                                      <p className="text-[12px] font-bold text-[#0f172a]">{opt.title}</p>
                                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${opt.tagColor}`}>{opt.tag}</span>
                                    </div>
                                    <p className="text-[11px] text-[#64748b] leading-relaxed">{opt.desc}</p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── STEP 5: Insurance ──────────────────────────────────── */}
              {step === 5 && (
                <div className="space-y-6">
                  {/* Life Insurance */}
                  <div className="p-5 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[15px] font-bold text-[#0f172a]">Life Insurance Cover</span>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => set('has_life_insurance', true)} className={`px-4 py-1.5 rounded-md text-[12px] font-bold ${form.has_life_insurance ? 'bg-[#132625] text-white' : 'bg-slate-200 text-slate-700'}`}>Yes</button>
                        <button type="button" onClick={() => { set('has_life_insurance', false); set('life_sum_assured', ''); }} className={`px-4 py-1.5 rounded-md text-[12px] font-bold ${!form.has_life_insurance ? 'bg-slate-300 text-slate-800' : 'bg-slate-200 text-slate-700'}`}>No</button>
                      </div>
                    </div>
                    {form.has_life_insurance && (
                      <div className="pt-3 border-t border-[#e2e8f0]">
                        <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">Total Sum Assured (₹)</label>
                        <input type="number" value={form.life_sum_assured} onChange={handleChange} name="life_sum_assured" placeholder="e.g. 10000000 (1 Crore)" className="w-full bg-white border border-[#cbd5e1] rounded-lg py-3 px-4 text-[14px] outline-none" />
                        <AmountWordsBadge value={form.life_sum_assured} />
                      </div>
                    )}
                  </div>

                  {/* Health Insurance */}
                  <div className="p-5 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[15px] font-bold text-[#0f172a]">Health Insurance Cover</span>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => set('has_health_insurance', true)} className={`px-4 py-1.5 rounded-md text-[12px] font-bold ${form.has_health_insurance ? 'bg-[#132625] text-white' : 'bg-slate-200 text-slate-700'}`}>Yes</button>
                        <button type="button" onClick={() => { set('has_health_insurance', false); set('health_sum_insured', ''); }} className={`px-4 py-1.5 rounded-md text-[12px] font-bold ${!form.has_health_insurance ? 'bg-slate-300 text-slate-800' : 'bg-slate-200 text-slate-700'}`}>No</button>
                      </div>
                    </div>
                    {form.has_health_insurance && (
                      <div className="pt-3 border-t border-[#e2e8f0]">
                        <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">Total Sum Insured (₹)</label>
                        <input type="number" value={form.health_sum_insured} onChange={handleChange} name="health_sum_insured" placeholder="e.g. 1000000 (10 Lakhs)" className="w-full bg-white border border-[#cbd5e1] rounded-lg py-3 px-4 text-[14px] outline-none" />
                        <AmountWordsBadge value={form.health_sum_insured} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── STEP 6: Goal ───────────────────────────────────────── */}
              {step === 6 && (
                <div className="space-y-6">
                  {form.goals.map((goal, i) => {
                    const targetWords = getAmountWordsDisplay(goal.goal_amount, true);

                    return (
                      <div key={i} className="p-6 rounded-xl border border-[#e2e8f0] bg-white space-y-5 shadow-xs">
                        {/* Goal Header */}
                        <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-md bg-[#132625] text-[#f59e0b] flex items-center justify-center font-bold text-[13px]">
                              <span className="material-symbols-outlined text-[18px]">payments</span>
                            </div>
                            <h3 className="text-[16px] font-bold text-[#0f172a]">Goal Details</h3>
                          </div>
                          {form.goals.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeGoal(i)}
                              className="text-slate-400 hover:text-red-600 transition-colors p-1"
                              title="Delete Goal"
                            >
                              <span className="material-symbols-outlined text-[20px]">delete</span>
                            </button>
                          )}
                        </div>

                        {/* Goal Type */}
                        <div>
                          <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">GOAL TYPE</label>
                          <select
                            value={goal.goal_type}
                            onChange={e => updateGoal(i, 'goal_type', e.target.value)}
                            required
                            className="w-full bg-[#f8fafc] border border-[#cbd5e1] focus:border-[#132625] focus:bg-white text-[14px] text-[#0f172a] font-medium px-4 py-3 rounded-lg outline-none transition-all"
                          >
                            <option value="">Select Goal Type...</option>
                            {GOAL_TYPES.map(g => <option key={g.value} value={g.label}>{g.label}</option>)}
                          </select>
                        </div>

                        {/* Target Amount */}
                        <div>
                          <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">TARGET AMOUNT (in Lakhs ₹)</label>
                          <div className="relative flex items-center">
                            <span className="absolute left-4 text-slate-400 font-bold text-[14px]">₹</span>
                            <input
                              type="number"
                              value={goal.goal_amount}
                              onChange={e => updateGoal(i, 'goal_amount', e.target.value)}
                              placeholder="100"
                              required
                              className="w-full bg-[#f8fafc] border border-[#cbd5e1] focus:border-[#132625] focus:bg-white text-[15px] font-bold text-[#0f172a] pl-9 pr-20 py-3 rounded-lg outline-none transition-all"
                            />
                            <span className="absolute right-4 text-[11px] font-bold text-slate-400 tracking-wider">LAKHS</span>
                          </div>

                          {/* Quick Presets */}
                          <div className="flex flex-wrap items-center gap-1.5 mt-3">
                            {[
                              { label: '5L', val: '5' },
                              { label: '10L', val: '10' },
                              { label: '25L', val: '25' },
                              { label: '50L', val: '50' },
                              { label: '1Cr', val: '100' },
                              { label: '2.5Cr', val: '250' }
                            ].map(p => (
                              <button
                                key={p.val}
                                type="button"
                                onClick={() => updateGoal(i, 'goal_amount', p.val)}
                                className={`px-3 py-1 rounded-md text-[11px] font-bold border transition-all ${
                                  goal.goal_amount === p.val
                                    ? 'bg-[#f59e0b] border-[#f59e0b] text-white shadow-xs'
                                    : 'bg-[#f8fafc] border-[#e2e8f0] text-slate-600 hover:border-slate-300'
                                }`}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>

                          {/* In Words Display */}
                          <AmountWordsBadge value={goal.goal_amount} isLakhs={true} />
                        </div>

                        {/* Target Timeline */}
                        <div>
                          <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">TARGET TIMELINE (Years)</label>
                          <div className="relative flex items-center">
                            <input
                              type="number"
                              value={goal.timeline_years}
                              onChange={e => updateGoal(i, 'timeline_years', e.target.value)}
                              placeholder="10"
                              min="1"
                              required
                              className="w-full bg-[#f8fafc] border border-[#cbd5e1] focus:border-[#132625] focus:bg-white text-[14px] text-[#0f172a] font-medium pr-20 pl-4 py-3 rounded-lg outline-none transition-all"
                            />
                            <span className="absolute right-4 text-[12px] text-slate-400 font-semibold">Years</span>
                          </div>
                        </div>

                        {/* Inflation Toggle */}
                        <div className="pt-2 flex items-center justify-between border-t border-[#e2e8f0]">
                          <div>
                            <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#f59e0b]">
                              <span className="material-symbols-outlined text-[16px]">trending_up</span>
                              <span>Inflation Adjusted</span>
                            </div>
                            <p className="text-[12px] text-slate-500 font-normal">Amount already accounts for inflation</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => updateGoal(i, 'amount_is_future_value', !goal.amount_is_future_value)}
                            className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${goal.amount_is_future_value ? 'bg-[#f59e0b]' : 'bg-slate-300'}`}
                          >
                            <div className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${goal.amount_is_future_value ? 'translate-x-5' : 'translate-x-0'}`} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ── STEP 7: Expected Future Lumpsum Inflows ───────────────────────── */}
              {step === 7 && (
                <div className="space-y-6">
                  <div className="p-4 bg-[#f0f7f6] border border-[#cce3e1] rounded-lg text-[13px] text-[#132625] font-medium">
                    List any expected lump-sum inflows (real estate sale, maturing policy) to offset monthly investments.
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#475569] uppercase tracking-wider">Future Inflow List</span>
                    <button type="button" onClick={addInflow} className="flex items-center gap-1 text-[12px] font-bold text-[#f59e0b] hover:text-[#b45309]">
                      <span className="material-symbols-outlined text-[16px]">add_circle</span> Add Inflow
                    </button>
                  </div>

                  {form.lumpsum_inflows.length === 0 ? (
                    <p className="text-[12px] text-slate-400 italic">No future lump-sum inflows added.</p>
                  ) : (
                    <div className="space-y-3">
                      {form.lumpsum_inflows.map((inflow, i) => (
                        <div key={i} className="p-4 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] space-y-2">
                          <div className="flex items-center gap-4">
                            <input type="number" placeholder="Inflow Amount (₹)" value={inflow.amount} onChange={e => updateInflow(i, 'amount', e.target.value)} className="w-1/2 bg-white border border-[#cbd5e1] rounded-lg py-2.5 px-3 text-[13px]" />
                            <input type="number" placeholder="Expected Year" value={inflow.expected_year} onChange={e => updateInflow(i, 'expected_year', e.target.value)} className="w-1/2 bg-white border border-[#cbd5e1] rounded-lg py-2.5 px-3 text-[13px]" />
                            <button type="button" onClick={() => removeInflow(i)} className="text-red-500"><span className="material-symbols-outlined">delete</span></button>
                          </div>
                          <AmountWordsBadge value={inflow.amount} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Error Box */}
              {error && (
                <div className="mt-6 p-4 rounded-lg text-[13px] font-medium flex items-start gap-3 bg-[#1e0a0a] border border-[#dc2626] text-[#fca5a5]">
                  <span className="material-symbols-outlined text-[18px] text-red-500 flex-shrink-0">error</span>
                  <span>{error}</span>
                </div>
              )}
            </div>
          </form>
        </div>
      </main>

      {/* ── Sticky Bottom Navigation Footer ────────────────────────────── */}
      <footer className="fixed bottom-0 right-0 left-0 md:left-72 bg-white border-t border-[#e2e8f0] py-3.5 px-6 md:px-10 z-50 flex items-center justify-between shadow-md">
        <button
          type="button"
          onClick={handleBack}
          className="px-6 py-2.5 rounded-md border border-[#cbd5e1] text-[#334155] text-[12px] font-extrabold uppercase tracking-wider hover:bg-slate-50 transition-all flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          Back
        </button>

        <div className="flex items-center gap-3">
          {step === 6 && (
            <button
              type="button"
              onClick={addGoal}
              className="px-5 py-2.5 rounded-md border border-[#f59e0b] bg-[#fffbe6] text-[#b45309] hover:bg-[#fef3c7] text-[12px] font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 shadow-2xs"
            >
              <span className="material-symbols-outlined text-[16px]">add_circle</span>
              Add Goal
            </button>
          )}

          <button
            type="submit"
            onClick={handleNext}
            disabled={submitting || !canProceedStep2}
            className="px-7 py-2.5 rounded-md bg-[#132625] hover:bg-[#1a3331] text-white text-[12px] font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            {submitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                {loadingText}
              </>
            ) : (
              <>
                {step === 7 ? 'Analyse My Portfolio' : step === 2 && currentRiskQ < 7 ? 'Next Question' : 'Continue'}
                <span className="material-symbols-outlined text-[16px]">{step === 7 ? 'analytics' : 'arrow_forward'}</span>
              </>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
