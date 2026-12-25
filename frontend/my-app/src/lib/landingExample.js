// The home page follows one made-up visitor: a 35-year-old parent.
export const INFLATION = 0.06;
export const RETURN = 0.1;
const AGE = 35;

export const later = (goal) => goal.today * (1 + INFLATION) ** goal.years;
export const lakh = (n) => `₹${+(n / 100000).toFixed(1)} lakh`;
export const ageAt = (years) => AGE + years;

export const HOME = { name: 'A home', years: 5, today: 5000000 };
export const DEGREE = { name: 'Your child’s degree', years: 12, today: 2000000 };
export const WEDDING = { name: 'Your child’s wedding', years: 20, today: 1500000 };
export const RETIREMENT = { name: 'Retirement', years: 25 };

const monthlyRate = (1 + RETURN) ** (1 / 12) - 1;
/** Value of ₹1 saved at the start of every month. */
export const grown = (months) => (((1 + monthlyRate) ** months - 1) / monthlyRate) * (1 + monthlyRate);

/** Monthly saving that pays for the degree. */
export const MONTHLY = later(DEGREE) / grown(DEGREE.years * 12);
const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
export const MONTHLY_TEXT = rupees(MONTHLY);
/** The same degree on the same date, but saving starts this many years late. */
export const WAIT = 5;
export const WAIT_TEXT = rupees(later(DEGREE) / grown((DEGREE.years - WAIT) * 12));

/** Hero chart, one point per birthday. `total` keeps counting money already used for a goal, so it only rises. */
export const LIFE_MONTHLY = 100000;
export function lifeYears() {
  const points = [{ age: ageAt(0), total: 0, putIn: 0, left: 0, spent: 0 }];
  let left = 0;
  let used = 0;
  for (let years = 1; years <= RETIREMENT.years; years += 1) {
    left = left * (1 + RETURN) + LIFE_MONTHLY * grown(12);
    const total = left + used;
    const goal = [HOME, DEGREE, WEDDING].find((g) => g.years === years);
    const spent = goal ? later(goal) : 0;
    left -= spent;
    used += spent;
    points.push({ age: ageAt(years), total, putIn: LIFE_MONTHLY * 12 * years, left, spent });
  }
  return points;
}
