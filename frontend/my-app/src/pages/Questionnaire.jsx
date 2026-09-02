import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';

// ── 8 Psychometric Risk Questions ───────────────────────────────────────────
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
    text: "Imagine you invested in an asset and its value dropped 20% in a month purely due to general market conditions. What is your initial instinct?",
    options: [
      { score: 1, label: 'Sell immediately — I cannot handle watching it fall further.' },
      { score: 2, label: 'Sell most of it and preserve what capital remains.' },
      { score: 3, label: 'Hold and monitor closely before deciding.' },
      { score: 4, label: 'Hold, and wait for it to recover — I trust the long-term thesis.' },
      { score: 5, label: 'Buy more — this represents an attractive opportunity to average down.' },
    ],
  },
  {
    id: 'q3',
    text: "You're choosing between two hypothetical 10-year plans: Plan A grows predictably to a fixed amount. Plan B could end up significantly higher or somewhat lower. Which appeals more?",
    options: [
      { score: 1, label: 'Plan A, strongly — I value predictability above all.' },
      { score: 2, label: 'Plan A, moderately — some certainty is important.' },
      { score: 3, label: "I'm roughly indifferent — depends on how much higher Plan B could be." },
      { score: 4, label: 'Plan B, moderately — the higher potential is worth the uncertainty.' },
      { score: 5, label: 'Plan B, strongly — I actively prefer the higher-upside path.' },
    ],
  },
  {
    id: 'q4',
    text: 'When making important life decisions (career, large purchases, relocation), how do you generally evaluate risk?',
    options: [
      { score: 1, label: 'Very cautious — I prioritize security and avoid uncertain paths.' },
      { score: 2, label: 'Somewhat cautious — I prefer safer options when available.' },
      { score: 3, label: 'Balanced — I weigh risks and rewards equally.' },
      { score: 4, label: 'Calculated boldness — I take calculated risks when odds look favourable.' },
      { score: 5, label: 'Aggressive — I actively seek high-upside opportunities.' },
    ],
  },
  {
    id: 'q5',
    text: 'A trusted colleague presents an opportunity that could double your invested capital in 2 years, but also carries a 50% downside risk. Your reaction?',
    options: [
      { score: 1, label: 'Decline — the downside risk is unacceptable.' },
      { score: 2, label: 'Unlikely — I would need extraordinary proof and still likely pass.' },
      { score: 3, label: 'Evaluate — I would seriously assess the risk/reward details.' },
      { score: 4, label: 'Interested — it is an attractive asymmetric risk-reward profile.' },
      { score: 5, label: 'Eager — I welcome high-potential asymmetric opportunities.' },
    ],
  },
  {
    id: 'q6',
    text: 'If you checked your investment portfolio daily and saw values fluctuating unpredictably week-to-week, how would that affect your daily mindset?',
    options: [
      { score: 1, label: 'Extremely stressful — I would struggle to sleep.' },
      { score: 2, label: 'Uncomfortable — I would feel recurring anxiety.' },
      { score: 3, label: 'Mildly uncomfortable but manageable.' },
      { score: 4, label: 'Comfortable — I understand volatility is natural for equities.' },
      { score: 5, label: 'Completely unbothered — I emotionally detach from short-term swings.' },
    ],
  },
  {
    id: 'q7',
    text: 'Given a choice between a guaranteed immediate payout and a significantly larger, probability-weighted payout in 3 years:',
    options: [
      { score: 1, label: 'Guaranteed immediate payout, always.' },
      { score: 2, label: 'Usually immediate, unless the deferred payout is massive.' },
      { score: 3, label: 'Depends strictly on mathematical expected value and discount rate.' },
      { score: 4, label: 'Usually deferred if the probability is reasonable.' },
      { score: 5, label: 'Deferred payout — I am very comfortable waiting for compounding.' },
    ],
  },
  {
    id: 'q8',
    text: 'If an investment decision underperformed due to unexpected macro events outside anyone’s control, how would you respond?',
    options: [
      { score: 1, label: 'Devastated — I would regret taking the risk for a long time.' },
      { score: 2, label: 'Very upset — I would revert to conservative fixed deposits.' },
      { score: 3, label: 'Disappointed — but I would analyze lessons and rebalance.' },
      { score: 4, label: 'Accepting — macro drawdowns are an inherent cost of investing.' },
      { score: 5, label: 'Composed — systematic diversification accounts for macro shocks.' },
    ],
  },
];

const GOAL_TYPES = [
  { value: 'Retirement Corpus', label: 'Retirement Corpus', icon: 'account_balance' },
  { value: 'Buy a House', label: 'Buy a House', icon: 'home' },
  { value: "Child's Education", label: "Child's Education", icon: 'school' },
  { value: 'Marriage', label: 'Marriage', icon: 'favorite' },
  { value: 'Buy a Car', label: 'Buy a Car', icon: 'directions_car' },
  { value: 'Vacation / Travel', label: 'Vacation / Travel', icon: 'flight' },
  { value: 'Emergency Fund', label: 'Emergency Fund', icon: 'shield' },
  { value: 'General Wealth Building', label: 'General Wealth Building', icon: 'trending_up' },
];

const STEPS = [
  { id: 1, label: 'Profile', icon: 'person', desc: 'Personal & Family' },
  { id: 2, label: 'Risk', icon: 'psychology', desc: 'Behavioral Risk' },
  { id: 3, label: 'Cash Flow', icon: 'payments', desc: 'Income & Costs' },
  { id: 4, label: 'Retirement', icon: 'account_balance', desc: 'EPF / PPF / NPS' },
  { id: 5, label: 'Insurance', icon: 'verified_user', desc: 'Life & Health' },
  { id: 6, label: 'Goals', icon: 'flag', desc: 'Milestone Targets' },
  { id: 7, label: 'Inflows', icon: 'savings', desc: 'Future Inflows' },
];

const initialForm = {
  age: '30',
  retirement_age: '60',
  dependents: '0',
  monthly_income: '',
  income_type: 'fixed',
  fixed_expenses: '',
  discretionary_expenses: '',
  liquid_savings: '',
  loans: [],
  section_a: { q1: 0, q2: 0, q3: 0, q4: 0, q5: 0, q6: 0, q7: 0, q8: 0 },
  has_epf: false, epf: { balance: '', monthly_employee: '', monthly_employer: '' },
  has_ppf: false, ppf: { balance: '', monthly_contribution: '' },
  has_nps: false, nps: { balance: '', monthly_contribution: '', mode: 'auto', equity_pct_if_active: '50' },
  has_vpf: false, vpf: { balance: '', monthly_contribution: '' },
  has_superannuation: false, superannuation: { balance: '' },
  other_retirement: { description: '', balance: '' },
  has_life_insurance: false, life_sum_assured: '',
  has_health_insurance: false, health_sum_insured: '', covers_all_dependents: true,
  goals: [{ goal_type: 'Retirement Corpus', goal_amount: '10000000', amount_is_future_value: false, timeline_years: '30', existing_goal_savings: '', loan_financed_pct: '0' }],
  lumpsum_inflows: [],
};

// ── Indian Currency Words Helper ───────────────────────────────────────────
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
  return words.trim() + ' Rupees';
}

export function formatIndianCurrency(num) {
  if (!num && num !== 0) return '₹0';
  const val = Number(num);
  if (isNaN(val)) return '₹0';
  return '₹ ' + val.toLocaleString('en-IN');
}

export function AmountWordsBadge({ value }) {
  if (!value || isNaN(value) || Number(value) <= 0) return null;
  const num = Number(value);
  let shortFormat = '';
  if (num >= 10000000) {
    shortFormat = `₹ ${(num / 10000000).toFixed(2)} Cr`;
  } else if (num >= 100000) {
    shortFormat = `₹ ${(num / 100000).toFixed(2)} Lakh`;
  } else if (num >= 1000) {
    shortFormat = `₹ ${(num / 1000).toFixed(2)}k`;
  } else {
    shortFormat = `₹ ${num.toLocaleString('en-IN')}`;
  }

  const words = numberToWordsIndian(num);

  return (
    <div className="mt-1.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs text-[var(--text-muted)] font-mono">
      <span className="font-bold text-[var(--text-main)] tabular-nums">{shortFormat}</span>
      <span className="text-[11px] font-sans text-[var(--text-subtle)]">({words})</span>
    </div>
  );
}

export default function Questionnaire() {
  const navigate = useNavigate();
  const { isAuthenticated, saveReport } = useAuth();
  const [step, setStep] = useState(1);
  const [currentRiskQ, setCurrentRiskQ] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/questionnaire' } } });
    }
  }, [isAuthenticated, navigate]);

  const [form, setForm] = useState(() => {
    try {
      const stored = localStorage.getItem('goalwiser_form_data');
      if (stored) {
        const parsed = JSON.parse(stored);
        return { ...initialForm, ...parsed };
      }
    } catch {
      // fallback to initialForm
    }
    return initialForm;
  });

  const [submitting, setSubmitting] = useState(false);
  const [loadingText, setLoadingText] = useState('Initializing Multi-Agent Pipeline...');
  const [error, setError] = useState('');

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));
  const setNested = (parent, key, val) => setForm(f => ({ ...f, [parent]: { ...f[parent], [key]: val } }));
  const setRiskAnswer = (qid, score) => setForm(f => ({ ...f, section_a: { ...f.section_a, [qid]: score } }));

  // Goal handlers
  const addGoal = () => {
    setForm(f => ({
      ...f,
      goals: [...f.goals, { goal_type: 'General Wealth Building', goal_amount: '', amount_is_future_value: false, timeline_years: '10', existing_goal_savings: '', loan_financed_pct: '0' }]
    }));
  };

  const removeGoal = (i) => {
    setForm(f => ({
      ...f,
      goals: f.goals.filter((_, idx) => idx !== i)
    }));
  };

  const updateGoal = (i, field, val) => {
    setForm(f => ({
      ...f,
      goals: f.goals.map((g, idx) => {
        if (idx !== i) return g;
        const updated = { ...g, [field]: val };
        if (field === 'goal_type' && String(val).toLowerCase().includes('retire')) {
          const years = Math.max(1, (Number(f.retirement_age) || 60) - (Number(f.age) || 30));
          updated.timeline_years = String(years);
        }
        return updated;
      })
    }));
  };

  // Loan handlers
  const addLoan = () => {
    setForm(f => ({
      ...f,
      loans: [...f.loans, { type: 'Home', outstanding: '', rate_pct: '8.5', emi: '', tenure_months: '120' }]
    }));
  };

  const removeLoan = (i) => {
    setForm(f => ({
      ...f,
      loans: f.loans.filter((_, idx) => idx !== i)
    }));
  };

  const updateLoan = (i, field, val) => {
    setForm(f => ({
      ...f,
      loans: f.loans.map((l, idx) => idx === i ? { ...l, [field]: val } : l)
    }));
  };

  // Lumpsum Inflow handlers
  const addInflow = () => {
    setForm(f => ({
      ...f,
      lumpsum_inflows: [...f.lumpsum_inflows, { amount: '', expected_year: new Date().getFullYear() + 5 }]
    }));
  };

  const removeInflow = (i) => {
    setForm(f => ({
      ...f,
      lumpsum_inflows: f.lumpsum_inflows.filter((_, idx) => idx !== i)
    }));
  };

  const updateInflow = (i, field, val) => {
    setForm(f => ({
      ...f,
      lumpsum_inflows: f.lumpsum_inflows.map((inf, idx) => idx === i ? { ...inf, [field]: val } : inf)
    }));
  };

  const buildPayload = () => {
    const age = Number(form.age) || 30;
    const retirement_age = Number(form.retirement_age) || 60;
    const monthly_income = Number(form.monthly_income) || 0;
    const fixed_expenses = Number(form.fixed_expenses) || 0;
    const discretionary_expenses = Number(form.discretionary_expenses) || 0;
    const liquid_savings = Number(form.liquid_savings) || 0;
    const dependents = Number(form.dependents) || 0;

    const loans = (form.loans || []).map(l => ({
      type: l.type || 'Personal',
      outstanding: Number(l.outstanding) || 0,
      rate_pct: Number(l.rate_pct) || 0,
      emi: Number(l.emi) || 0,
      tenure_months: Number(l.tenure_months) || 0,
    }));

    const epf = {
      balance: Number(form.epf?.balance) || 0,
      monthly_employee: Number(form.epf?.monthly_employee) || 0,
      monthly_employer: Number(form.epf?.monthly_employer) || 0,
    };

    const ppf = {
      balance: Number(form.ppf?.balance) || 0,
      monthly_contribution: Number(form.ppf?.monthly_contribution) || 0,
    };

    const nps = {
      balance: Number(form.nps?.balance) || 0,
      monthly_contribution: Number(form.nps?.monthly_contribution) || 0,
      mode: form.nps?.mode || 'auto',
      equity_pct_if_active: Number(form.nps?.equity_pct_if_active) || 50,
    };

    const vpf = form.has_vpf ? {
      balance: Number(form.vpf?.balance) || 0,
      monthly_contribution: Number(form.vpf?.monthly_contribution) || 0,
    } : null;

    const superannuation = form.has_superannuation ? {
      balance: Number(form.superannuation?.balance) || 0,
    } : null;

    const other = form.other_retirement?.balance ? {
      description: form.other_retirement?.description || '',
      balance: Number(form.other_retirement?.balance) || 0,
    } : null;

    const goals = (form.goals || []).map(g => ({
      goal_type: g.goal_type || 'General Wealth Building',
      goal_amount: Number(g.goal_amount) || 1000000,
      amount_is_future_value: !!g.amount_is_future_value,
      timeline_years: Math.max(1, Number(g.timeline_years) || 5),
      existing_goal_savings: Number(g.existing_goal_savings) || 0,
      loan_financed_pct: Number(g.loan_financed_pct) || 0,
    }));

    const lumpsum_inflows = (form.lumpsum_inflows || []).map(inf => ({
      amount: Number(inf.amount) || 0,
      expected_year: Number(inf.expected_year) || (new Date().getFullYear() + 5),
    })).filter(inf => inf.amount > 0);

    return {
      section_a: form.section_a,
      section_b: {
        age,
        retirement_age,
        monthly_income,
        income_type: form.income_type || 'fixed',
        fixed_expenses,
        discretionary_expenses,
        liquid_savings,
        dependents,
        loans,
      },
      section_c: {
        has_epf: !!form.has_epf,
        epf,
        has_ppf: !!form.has_ppf,
        ppf,
        has_nps: !!form.has_nps,
        nps,
        has_vpf: !!form.has_vpf,
        vpf,
        has_superannuation: !!form.has_superannuation,
        superannuation,
        other,
      },
      section_d: {
        goals: goals.length > 0 ? goals : [{
          goal_type: 'General Wealth Building',
          goal_amount: 10000000,
          amount_is_future_value: false,
          timeline_years: 15,
          existing_goal_savings: 0,
          loan_financed_pct: 0,
        }],
      },
      section_f: {
        has_life_insurance: !!form.has_life_insurance,
        life_sum_assured: Number(form.life_sum_assured) || 0,
        has_health_insurance: !!form.has_health_insurance,
        health_sum_insured: Number(form.health_sum_insured) || 0,
        covers_all_dependents: !!form.covers_all_dependents,
      },
      section_g: {
        lumpsum_inflows,
      },
      assumed_inflation_rate: 0.06,
    };
  };

  const handleNext = async (e) => {
    e?.preventDefault();
    setError('');

    if (step === 1) {
      if (!form.age || Number(form.age) < 18 || Number(form.age) > 90) {
        setError('Please enter a valid age between 18 and 90.');
        return;
      }
      if (!form.retirement_age || Number(form.retirement_age) <= Number(form.age)) {
        setError('Target retirement age must be greater than current age.');
        return;
      }
    }

    if (step === 2) {
      if (currentRiskQ < RISK_QUESTIONS.length - 1) {
        const qKey = `q${currentRiskQ + 1}`;
        if (!form.section_a[qKey] || form.section_a[qKey] < 1) {
          setError('Please select an option before continuing.');
          return;
        }
        setCurrentRiskQ(q => q + 1);
        return;
      } else {
        const qKey = `q${RISK_QUESTIONS.length}`;
        if (!form.section_a[qKey] || form.section_a[qKey] < 1) {
          setError('Please select an option to complete the risk assessment.');
          return;
        }
      }
    }

    if (step === 3) {
      if (!form.monthly_income || Number(form.monthly_income) <= 0) {
        setError('Please enter your monthly take-home income.');
        return;
      }
    }

    if (step === 6) {
      if (!form.goals || form.goals.length === 0) {
        setError('Please specify at least one primary financial goal.');
        return;
      }
      for (let i = 0; i < form.goals.length; i++) {
        const g = form.goals[i];
        if (!g.goal_amount || Number(g.goal_amount) <= 0) {
          setError(`Goal #${i + 1} (${g.goal_type || 'Custom'}) requires a target amount.`);
          return;
        }
        if (!g.timeline_years || Number(g.timeline_years) <= 0) {
          setError(`Goal #${i + 1} requires a timeline in years.`);
          return;
        }
      }
    }

    if (step < 7) {
      setStep(s => s + 1);
      return;
    }

    // Submit on step 7
    await handleSubmit();
  };

  const handleBack = () => {
    setError('');
    if (step === 2 && currentRiskQ > 0) {
      setCurrentRiskQ(q => q - 1);
      return;
    }
    if (step > 1) {
      setStep(s => s - 1);
      return;
    }
    navigate('/');
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    setLoadingNode('start');
    setLoadingText('Initializing Multi-Agent Reasoning Pipeline...');

    try {
      const payload = buildPayload();
      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

      const res = await fetch(`${apiBase}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Backend returned error code ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let done = false;
      let buffer = '';

      const NODE_LABELS = {
        start: 'Initializing Pipeline...',
        risk_profiling: 'Risk Profiling Agent — Scoring loss aversion...',
        affordability: 'Affordability Agent — Auditing investable surplus...',
        retirement_aggregation: 'Retirement Aggregator — Consolidating EPF/PPF/NPS...',
        insurance_adequacy: 'Insurance Agent — Checking safety net...',
        goal_planning: 'Goal Solver — Compounding 6% CPI inflation...',
        asset_allocation: 'Asset Allocation — Optimizing glide path...',
        instrument_recommendation: 'Instrument Selector — Mapping direct funds & tax...',
        explanation: 'Synthesis Agent — Building explainable blueprint...',
      };

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split('\n\n');
          buffer = parts.pop();

          for (const part of parts) {
            if (part.startsWith('data: ')) {
              try {
                const data = JSON.parse(part.slice(6));
                if (data.type === 'progress') {
                  setLoadingNode(data.node);
                  setLoadingText(NODE_LABELS[data.node] || `Stage: ${data.node}`);
                } else if (data.type === 'complete') {
                  if (saveReport) {
                    try {
                      await saveReport(data.report);
                    } catch (e) {
                      console.warn('Could not persist report:', e);
                    }
                  }
                  try {
                    localStorage.setItem('goalwiser_form_data', JSON.stringify(form));
                  } catch (e) {}

                  navigate('/dashboard', { state: { report: data.report }, replace: true });
                  return;
                }
              } catch (e) {}
            }
          }
        }
      }
    } catch (err) {
      setError(err.message || 'Analysis could not be completed. Please verify inputs.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-main)] font-sans antialiased selection:bg-[var(--primary-subtle)]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-[var(--bg-canvas)]/90 backdrop-blur-md border-b border-[var(--border-hairline)] px-6 py-3.5 flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-md bg-[var(--primary-base)] text-[var(--primary-text)] flex items-center justify-center font-serif text-sm font-bold shadow-xs">
            GW
          </span>
          <span className="font-extrabold text-base tracking-tight text-[var(--text-main)]">GoalWiser Intake</span>
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            to="/"
            className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
            <span>Exit</span>
          </Link>
        </div>
      </header>

      {/* Stepper Progress Bar */}
      <div className="w-full bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-6 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between overflow-x-auto gap-2 text-xs">
          {STEPS.map((s, idx) => {
            const isCurrent = step === s.id;
            const isDone = step > s.id;
            return (
              <div
                key={s.id}
                onClick={() => { if (s.id < step) setStep(s.id); }}
                className={`flex items-center gap-2 whitespace-nowrap px-2.5 py-1 rounded-md transition-colors ${
                  isCurrent
                    ? 'bg-[var(--bg-subtle)] border border-[var(--border-hairline)] font-bold text-[var(--text-main)]'
                    : isDone
                    ? 'text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer'
                    : 'text-[var(--text-subtle)] opacity-50'
                }`}
              >
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono ${
                  isDone
                    ? 'bg-[var(--success-subtle)] text-[var(--success-emerald)]'
                    : isCurrent
                    ? 'bg-[var(--primary-base)] text-[var(--primary-text)]'
                    : 'bg-[var(--bg-muted)] text-[var(--text-subtle)]'
                }`}>
                  {isDone ? '✓' : s.id}
                </span>
                <span>{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Questionnaire Canvas */}
      <main className="flex-1 max-w-3xl w-full mx-auto p-6 md:py-10">
        <div className="card-fiduciary p-6 sm:p-10 bg-[var(--bg-surface)]">
          {/* Step Heading */}
          <div className="mb-8 pb-4 border-b border-[var(--border-hairline)]">
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--text-muted)]">
              Stage {step} of 7 — {STEPS[step - 1].desc}
            </span>
            <h2 className="text-2xl font-extrabold text-[var(--text-main)] mt-1">
              {step === 1 && 'Personal Profile & Horizon'}
              {step === 2 && `Psychometric Risk Assessment (${currentRiskQ + 1} of 8)`}
              {step === 3 && 'Cash Flow, Income & Debt'}
              {step === 4 && 'Provident & Pension Holdings'}
              {step === 5 && 'Insurance Safety Gating'}
              {step === 6 && 'Life Financial Goals'}
              {step === 7 && 'Future Lump-Sum Inflows'}
            </h2>
          </div>

          {/* Form Error Banner */}
          {error && (
            <div className="mb-6 p-3.5 rounded-lg border border-[var(--danger-rose)]/30 bg-[var(--danger-subtle)] text-[var(--danger-rose)] text-xs flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[18px] flex-shrink-0">error</span>
              <span>{error}</span>
            </div>
          )}

          {/* ── STEP 1: Personal Profile ───────────────────────────────────── */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-main)] mb-1.5">
                    Current Age
                  </label>
                  <input
                    type="number"
                    min="18"
                    max="90"
                    value={form.age}
                    onChange={(e) => set('age', e.target.value)}
                    placeholder="30"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold"
                  />
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">Between 18 and 90 years.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-main)] mb-1.5">
                    Target Retirement Age
                  </label>
                  <input
                    type="number"
                    min="40"
                    max="85"
                    value={form.retirement_age}
                    onChange={(e) => set('retirement_age', e.target.value)}
                    placeholder="60"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold"
                  />
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">Horizon: {Math.max(0, (Number(form.retirement_age) || 60) - (Number(form.age) || 30))} compounding years remaining.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-main)] mb-1.5">
                    Financial Dependents
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={form.dependents}
                    onChange={(e) => set('dependents', e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold"
                  />
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">Children, spouse, or dependent parents.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-main)] mb-1.5">
                    Current Emergency Fund (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.liquid_savings}
                    onChange={(e) => set('liquid_savings', e.target.value)}
                    placeholder="250000"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold font-mono"
                  />
                  <AmountWordsBadge value={form.liquid_savings} />
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: Psychometric Risk Assessment ───────────────────────── */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="p-4 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
                <span className="text-xs font-mono font-semibold text-[var(--text-muted)]">SCENARIO {currentRiskQ + 1} OF 8</span>
                <p className="text-sm font-medium text-[var(--text-main)] mt-1 leading-relaxed">
                  {RISK_QUESTIONS[currentRiskQ].text}
                </p>
              </div>

              <div className="space-y-2.5">
                {RISK_QUESTIONS[currentRiskQ].options.map((opt) => {
                  const qKey = `q${currentRiskQ + 1}`;
                  const isSelected = form.section_a[qKey] === opt.score;
                  return (
                    <button
                      key={opt.score}
                      type="button"
                      onClick={() => setRiskAnswer(qKey, opt.score)}
                      className={`w-full p-4 text-left rounded-lg border transition-all cursor-pointer flex items-start justify-between gap-4 ${
                        isSelected
                          ? 'border-[var(--primary-base)] bg-[var(--primary-subtle)]/40 text-[var(--text-main)] font-semibold shadow-xs'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-mono border ${
                          isSelected
                            ? 'border-[var(--primary-base)] bg-[var(--primary-base)] text-[var(--primary-text)] font-bold'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                        }`}>
                          {opt.score}
                        </span>
                        <span className="text-xs sm:text-sm">{opt.label}</span>
                      </div>
                      {isSelected && (
                        <span className="material-symbols-outlined text-[18px] text-[var(--primary-base)] dark:text-[var(--primary-hover)] flex-shrink-0">
                          check_circle
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── STEP 3: Cash Flow & Debt ───────────────────────────────────── */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-main)] mb-1.5">
                    Monthly Take-Home Income (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.monthly_income}
                    onChange={(e) => set('monthly_income', e.target.value)}
                    placeholder="150000"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold font-mono"
                  />
                  <AmountWordsBadge value={form.monthly_income} />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-main)] mb-1.5">
                    Income Nature
                  </label>
                  <select
                    value={form.income_type}
                    onChange={(e) => set('income_type', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold"
                  >
                    <option value="fixed">Fixed Salaried</option>
                    <option value="variable">Variable / Freelance / Business</option>
                  </select>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">Variable income buffers a larger emergency reserve.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-main)] mb-1.5">
                    Fixed Living Expenses (₹/mo)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.fixed_expenses}
                    onChange={(e) => set('fixed_expenses', e.target.value)}
                    placeholder="50000"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold font-mono"
                  />
                  <AmountWordsBadge value={form.fixed_expenses} />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-main)] mb-1.5">
                    Discretionary Expenses (₹/mo)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.discretionary_expenses}
                    onChange={(e) => set('discretionary_expenses', e.target.value)}
                    placeholder="25000"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold font-mono"
                  />
                  <AmountWordsBadge value={form.discretionary_expenses} />
                </div>
              </div>

              {/* Debt / Loans Section */}
              <div className="pt-4 border-t border-[var(--border-hairline)] space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-main)]">
                    Existing Loans & EMIs
                  </span>
                  <button
                    type="button"
                    onClick={addLoan}
                    className="px-2.5 py-1 rounded btn-secondary text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[14px]">add</span>
                    Add Loan
                  </button>
                </div>

                {form.loans.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] italic">No active debt obligations added.</p>
                ) : (
                  <div className="space-y-3">
                    {form.loans.map((loan, idx) => (
                      <div key={idx} className="p-3.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-[var(--text-main)]">Loan #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => removeLoan(idx)}
                            className="text-xs text-[var(--danger-rose)] hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Type</label>
                            <select
                              value={loan.type}
                              onChange={(e) => updateLoan(idx, 'type', e.target.value)}
                              className="w-full p-2 text-xs rounded"
                            >
                              <option value="Home">Home Loan</option>
                              <option value="Car">Car Loan</option>
                              <option value="Personal">Personal</option>
                              <option value="Education">Education</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Outstanding (₹)</label>
                            <input
                              type="number"
                              value={loan.outstanding}
                              onChange={(e) => updateLoan(idx, 'outstanding', e.target.value)}
                              placeholder="2000000"
                              className="w-full p-2 text-xs rounded font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Interest %</label>
                            <input
                              type="number"
                              step="0.1"
                              value={loan.rate_pct}
                              onChange={(e) => updateLoan(idx, 'rate_pct', e.target.value)}
                              placeholder="8.5"
                              className="w-full p-2 text-xs rounded font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Monthly EMI (₹)</label>
                            <input
                              type="number"
                              value={loan.emi}
                              onChange={(e) => updateLoan(idx, 'emi', e.target.value)}
                              placeholder="25000"
                              className="w-full p-2 text-xs rounded font-mono"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── STEP 4: Provident & Pension Holdings ───────────────────────── */}
          {step === 4 && (
            <div className="space-y-6">
              {/* EPF */}
              <div className="p-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-main)]">Employees' Provident Fund (EPF)</h4>
                    <p className="text-[11px] text-[var(--text-muted)]">Government-backed 8.25% fixed statutory compounding.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.has_epf}
                    onChange={(e) => set('has_epf', e.target.checked)}
                    className="rounded"
                  />
                </div>
                {form.has_epf && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <div>
                      <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Current Balance (₹)</label>
                      <input
                        type="number"
                        value={form.epf.balance}
                        onChange={(e) => setNested('epf', 'balance', e.target.value)}
                        placeholder="500000"
                        className="w-full p-2 text-xs rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Employee Share (₹/mo)</label>
                      <input
                        type="number"
                        value={form.epf.monthly_employee}
                        onChange={(e) => setNested('epf', 'monthly_employee', e.target.value)}
                        placeholder="6000"
                        className="w-full p-2 text-xs rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Employer Share (₹/mo)</label>
                      <input
                        type="number"
                        value={form.epf.monthly_employer}
                        onChange={(e) => setNested('epf', 'monthly_employer', e.target.value)}
                        placeholder="6000"
                        className="w-full p-2 text-xs rounded font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* PPF */}
              <div className="p-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-main)]">Public Provident Fund (PPF)</h4>
                    <p className="text-[11px] text-[var(--text-muted)]">Tax-exempt EEE compounding fixed income.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.has_ppf}
                    onChange={(e) => set('has_ppf', e.target.checked)}
                    className="rounded"
                  />
                </div>
                {form.has_ppf && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Current Balance (₹)</label>
                      <input
                        type="number"
                        value={form.ppf.balance}
                        onChange={(e) => setNested('ppf', 'balance', e.target.value)}
                        placeholder="200000"
                        className="w-full p-2 text-xs rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Annual Contribution (₹/yr)</label>
                      <input
                        type="number"
                        value={form.ppf.monthly_contribution}
                        onChange={(e) => setNested('ppf', 'monthly_contribution', e.target.value)}
                        placeholder="150000"
                        className="w-full p-2 text-xs rounded font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* NPS */}
              <div className="p-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-main)]">National Pension System (NPS Tier-1)</h4>
                    <p className="text-[11px] text-[var(--text-muted)]">PFRDA-regulated market linked pension with 60% tax-free lump sum.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.has_nps}
                    onChange={(e) => set('has_nps', e.target.checked)}
                    className="rounded"
                  />
                </div>
                {form.has_nps && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <div>
                      <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">NPS Balance (₹)</label>
                      <input
                        type="number"
                        value={form.nps.balance}
                        onChange={(e) => setNested('nps', 'balance', e.target.value)}
                        placeholder="300000"
                        className="w-full p-2 text-xs rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Monthly Deposit (₹/mo)</label>
                      <input
                        type="number"
                        value={form.nps.monthly_contribution}
                        onChange={(e) => setNested('nps', 'monthly_contribution', e.target.value)}
                        placeholder="5000"
                        className="w-full p-2 text-xs rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Choice Mode</label>
                      <select
                        value={form.nps.mode}
                        onChange={(e) => setNested('nps', 'mode', e.target.value)}
                        className="w-full p-2 text-xs rounded"
                      >
                        <option value="auto">Auto Choice (Lifecycle)</option>
                        <option value="active">Active Choice</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── STEP 5: Insurance Safety Gating ────────────────────────────── */}
          {step === 5 && (
            <div className="space-y-6">
              <div className="p-4 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-xs text-[var(--text-muted)] leading-relaxed">
                A robust insurance foundation protects your family against catastrophic health or mortality shocks before aggressive equity investing begins.
              </div>

              {/* Term Life Insurance */}
              <div className="p-4 rounded-lg border border-[var(--border-hairline)] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-main)]">Pure Term Life Insurance</h4>
                    <p className="text-[11px] text-[var(--text-muted)]">Benchmark: 10× to 15× annual income sum assured.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.has_life_insurance}
                    onChange={(e) => set('has_life_insurance', e.target.checked)}
                    className="rounded"
                  />
                </div>
                {form.has_life_insurance && (
                  <div>
                    <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Total Life Cover (₹)</label>
                    <input
                      type="number"
                      value={form.life_sum_assured}
                      onChange={(e) => set('life_sum_assured', e.target.value)}
                      placeholder="15000000"
                      className="w-full p-2.5 text-sm rounded font-mono"
                    />
                    <AmountWordsBadge value={form.life_sum_assured} />
                  </div>
                )}
              </div>

              {/* Health Insurance */}
              <div className="p-4 rounded-lg border border-[var(--border-hairline)] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-main)]">Family Health Insurance</h4>
                    <p className="text-[11px] text-[var(--text-muted)]">Comprehensive hospitalization cover independent of employer.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.has_health_insurance}
                    onChange={(e) => set('has_health_insurance', e.target.checked)}
                    className="rounded"
                  />
                </div>
                {form.has_health_insurance && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Sum Insured (₹)</label>
                      <input
                        type="number"
                        value={form.health_sum_insured}
                        onChange={(e) => set('health_sum_insured', e.target.value)}
                        placeholder="1000000"
                        className="w-full p-2.5 text-sm rounded font-mono"
                      />
                      <AmountWordsBadge value={form.health_sum_insured} />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="covers_all"
                        checked={form.covers_all_dependents}
                        onChange={(e) => set('covers_all_dependents', e.target.checked)}
                        className="rounded"
                      />
                      <label htmlFor="covers_all" className="text-xs text-[var(--text-muted)] cursor-pointer">
                        Covers all dependent family members
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── STEP 6: Goal Planning ──────────────────────────────────────── */}
          {step === 6 && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-main)]">
                  Financial Goals ({form.goals.length})
                </span>
                <button
                  type="button"
                  onClick={addGoal}
                  className="px-2.5 py-1 rounded btn-secondary text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[14px]">add</span>
                  Add Another Goal
                </button>
              </div>

              <div className="space-y-4">
                {form.goals.map((g, idx) => (
                  <div key={idx} className="p-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-[var(--text-main)]">Goal #{idx + 1}</span>
                      {form.goals.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeGoal(idx)}
                          className="text-xs text-[var(--danger-rose)] hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Goal Purpose</label>
                        <select
                          value={g.goal_type}
                          onChange={(e) => updateGoal(idx, 'goal_type', e.target.value)}
                          className="w-full p-2 text-xs rounded font-semibold"
                        >
                          {GOAL_TYPES.map(gt => (
                            <option key={gt.value} value={gt.value}>{gt.label}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Target Amount (₹ Today)</label>
                        <input
                          type="number"
                          required
                          min="10000"
                          value={g.goal_amount}
                          onChange={(e) => updateGoal(idx, 'goal_amount', e.target.value)}
                          placeholder="5000000"
                          className="w-full p-2 text-xs rounded font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Timeline (Years)</label>
                        <input
                          type="number"
                          required
                          min="1"
                          max="50"
                          value={g.timeline_years}
                          onChange={(e) => updateGoal(idx, 'timeline_years', e.target.value)}
                          placeholder="10"
                          className="w-full p-2 text-xs rounded font-mono"
                        />
                      </div>
                    </div>

                    <AmountWordsBadge value={g.goal_amount} />

                    <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span>Compounded at 6% CPI inflation</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          id={`fv_${idx}`}
                          checked={g.amount_is_future_value}
                          onChange={(e) => updateGoal(idx, 'amount_is_future_value', e.target.checked)}
                          className="rounded"
                        />
                        <label htmlFor={`fv_${idx}`} className="cursor-pointer">
                          Amount is already future-inflated
                        </label>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── STEP 7: Future Inflows ─────────────────────────────────────── */}
          {step === 7 && (
            <div className="space-y-6">
              <div className="p-4 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-xs text-[var(--text-muted)] leading-relaxed">
                List expected large future capital inflows (such as ESOP vesting, maturing policies, or property sales) that will offset your ongoing monthly SIP requirements.
              </div>

              <div className="flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-main)]">
                  Expected Inflows ({form.lumpsum_inflows.length})
                </span>
                <button
                  type="button"
                  onClick={addInflow}
                  className="px-2.5 py-1 rounded btn-secondary text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[14px]">add</span>
                  Add Inflow
                </button>
              </div>

              {form.lumpsum_inflows.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] italic">No future lump-sum inflows entered.</p>
              ) : (
                <div className="space-y-3">
                  {form.lumpsum_inflows.map((inf, idx) => (
                    <div key={idx} className="p-3.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-[var(--text-main)]">Inflow #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => removeInflow(idx)}
                          className="text-xs text-[var(--danger-rose)] hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Expected Amount (₹)</label>
                          <input
                            type="number"
                            value={inf.amount}
                            onChange={(e) => updateInflow(idx, 'amount', e.target.value)}
                            placeholder="1000000"
                            className="w-full p-2 text-xs rounded font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[var(--text-muted)] uppercase mb-1">Expected Calendar Year</label>
                          <input
                            type="number"
                            value={inf.expected_year}
                            onChange={(e) => updateInflow(idx, 'expected_year', e.target.value)}
                            placeholder="2030"
                            className="w-full p-2 text-xs rounded font-mono"
                          />
                        </div>
                      </div>
                      <AmountWordsBadge value={inf.amount} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Navigation Controls */}
          <div className="mt-8 pt-6 border-t border-[var(--border-hairline)] flex justify-between items-center">
            <button
              type="button"
              onClick={handleBack}
              disabled={submitting}
              className="px-4 py-2 rounded-lg btn-secondary text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>{step === 1 ? 'Cancel' : 'Back'}</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={submitting}
              className="px-6 py-2.5 rounded-lg btn-primary text-xs font-semibold tracking-wide flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  <span>Synthesizing...</span>
                </>
              ) : (
                <>
                  <span>
                    {step === 7 ? 'Generate Fiduciary Blueprint' : step === 2 && currentRiskQ < 7 ? 'Next Question' : 'Continue'}
                  </span>
                  <span className="material-symbols-outlined text-[16px]">
                    {step === 7 ? 'analytics' : 'arrow_forward'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </main>

      {/* SSE Live Streaming Modal Overlay */}
      {submitting && (
        <div className="fixed inset-0 z-50 bg-[var(--bg-canvas)]/80 backdrop-blur-md flex items-center justify-center p-6">
          <div className="card-elevated p-8 max-w-md w-full text-center space-y-6 bg-[var(--bg-surface)]">
            <div className="w-12 h-12 rounded-full border-3 border-[var(--primary-base)] border-t-transparent animate-spin mx-auto" />
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-[var(--text-muted)]">Autonomous Engine Active</span>
              <h3 className="text-lg font-bold text-[var(--text-main)] mt-1">Generating Wealth Blueprint</h3>
              <p className="text-xs text-[var(--text-muted)] mt-2 font-mono">{loadingText}</p>
            </div>
            <div className="w-full bg-[var(--bg-muted)] h-1.5 rounded-full overflow-hidden">
              <div className="bg-[var(--primary-base)] h-full animate-pulse w-3/4" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
