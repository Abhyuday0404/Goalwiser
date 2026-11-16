"""
monte_carlo_engine.py — Institutional Monte Carlo Simulation Engine
===================================================================
Models asset class volatility, sequence-of-returns risk, and probabilistic goal
achievement for multi-asset Indian portfolios (Equity, Debt, Gold, REITs).

Parameters are grounded in Indian capital market empirical distributions:
  - Equity (Nifty 50 / Flexicap): Mean = 12.0%, Annual Volatility = 15.0%
  - Debt (G-Sec / Corporate / FD): Mean = 7.0%, Annual Volatility = 3.5%
  - Gold (SGB / ETF): Mean = 8.5%, Annual Volatility = 11.0%
  - REITs (Commercial Yield): Mean = 9.0%, Annual Volatility = 9.0%
"""

from __future__ import annotations

import math
import random
from typing import Dict, List, Any, Optional


# Asset Class Historical Parameters (Annualized)
ASSET_PARAMS = {
    "equity": {"mean": 0.120, "volatility": 0.150},
    "debt":   {"mean": 0.070, "volatility": 0.035},
    "gold":   {"mean": 0.085, "volatility": 0.110},
    "reit":   {"mean": 0.090, "volatility": 0.090},
}


def run_monte_carlo_simulation(
    monthly_sip: float,
    current_savings: float,
    equity_pct: float,
    debt_pct: float,
    gold_pct: float,
    reit_pct: float,
    user_age: int,
    retirement_age: int,
    target_inflated_goal: float,
    timeline_years: int,
    milestone_schedule: Optional[List[Dict[str, Any]]] = None,
    num_simulations: int = 1000,
    stress_scenario: str = "base",  # "base" | "early_crash" | "stagflation"
    random_seed: Optional[int] = 42,
) -> Dict[str, Any]:
    """
    Executes N Monte Carlo trials with monthly time-steps.
    Returns percentile trajectories (P10, P25, P50, P75, P90), goal success probability,
    Value-at-Risk (VaR), and stress metrics.
    """
    if random_seed is not None:
        random.seed(random_seed)

    # Normalize weights
    total_w = equity_pct + debt_pct + gold_pct + reit_pct
    if total_w <= 0:
        w_eq, w_debt, w_gold, w_reit = 0.60, 0.30, 0.06, 0.04
    else:
        w_eq = equity_pct / total_w
        w_debt = debt_pct / total_w
        w_gold = gold_pct / total_w
        w_reit = reit_pct / total_w

    # Portfolio blended annualized mean & volatility
    # Using conservative covariance matrix assumption (Equities & Gold have low/negative correlation)
    mean_ann = (
        w_eq * ASSET_PARAMS["equity"]["mean"] +
        w_debt * ASSET_PARAMS["debt"]["mean"] +
        w_gold * ASSET_PARAMS["gold"]["mean"] +
        w_reit * ASSET_PARAMS["reit"]["mean"]
    )

    vol_ann = math.sqrt(
        (w_eq * ASSET_PARAMS["equity"]["volatility"]) ** 2 +
        (w_debt * ASSET_PARAMS["debt"]["volatility"]) ** 2 +
        (w_gold * ASSET_PARAMS["gold"]["volatility"]) ** 2 +
        (w_reit * ASSET_PARAMS["reit"]["volatility"]) ** 2 +
        2 * w_eq * w_debt * 0.15 * ASSET_PARAMS["equity"]["volatility"] * ASSET_PARAMS["debt"]["volatility"] +
        2 * w_eq * w_gold * (-0.05) * ASSET_PARAMS["equity"]["volatility"] * ASSET_PARAMS["gold"]["volatility"]
    )

    # Apply stress scenarios if requested
    if stress_scenario == "stagflation":
        mean_ann = max(0.04, mean_ann - 0.025)
        vol_ann = vol_ann * 1.20

    horizon_years = max(1, int(timeline_years))
    total_months = horizon_years * 12
    working_years = max(0, retirement_age - user_age)
    working_months = min(total_months, working_years * 12)

    # Prepare milestone outflow map by month
    outflow_by_month: Dict[int, float] = {}
    if milestone_schedule:
        import datetime
        curr_yr = datetime.date.today().year
        for s in milestone_schedule:
            s_yr = int(s.get("year", curr_yr))
            m_offset = max(1, (s_yr - curr_yr) * 12)
            if m_offset <= total_months:
                outflow_by_month[m_offset] = outflow_by_month.get(m_offset, 0.0) + float(s.get("total_inflated_required", 0))

    dt = 1.0 / 12.0
    drift = (mean_ann - 0.5 * (vol_ann ** 2)) * dt
    diffusion = vol_ann * math.sqrt(dt)

    # Store year-by-year trajectory distributions across all trials
    # yearly_trajectories[year_idx] = list of balances for all trials
    yearly_trajectories: List[List[float]] = [[] for _ in range(horizon_years + 1)]
    final_balances: List[float] = []
    success_count = 0
    max_drawdowns: List[float] = []

    for trial in range(num_simulations):
        portfolio = float(current_savings)
        peak_value = portfolio
        max_dd = 0.0

        yearly_trajectories[0].append(portfolio)

        for m in range(1, total_months + 1):
            # Monthly deposit only during active working years
            is_active = m <= working_months
            dep = monthly_sip if is_active else 0.0

            # Early market crash stress scenario (-25% market shock in months 6-18)
            if stress_scenario == "early_crash" and 6 <= m <= 18:
                z = random.gauss(-0.8, 1.0)
            else:
                z = random.gauss(0.0, 1.0)

            monthly_return = math.exp(drift + diffusion * z) - 1.0
            portfolio = (portfolio + dep) * (1.0 + monthly_return)

            # Deduct milestone outflow if scheduled
            if m in outflow_by_month:
                portfolio = max(0.0, portfolio - outflow_by_month[m])

            if portfolio > peak_value:
                peak_value = portfolio
            elif peak_value > 0:
                dd = (peak_value - portfolio) / peak_value
                if dd > max_dd:
                    max_dd = dd

            # Record end of calendar year
            if m % 12 == 0:
                y_idx = m // 12
                if y_idx <= horizon_years:
                    yearly_trajectories[y_idx].append(round(portfolio, 2))

        final_balances.append(portfolio)
        max_drawdowns.append(max_dd)

        # Check goal achievement
        if target_inflated_goal > 0:
            if portfolio >= target_inflated_goal * 0.95:  # 95% threshold considered successful
                success_count += 1
        else:
            success_count += 1

    # Extract statistical percentiles for each year
    percentiles_by_year = []
    for y_idx in range(horizon_years + 1):
        balances = sorted(yearly_trajectories[y_idx])
        n = len(balances)
        p10 = balances[int(n * 0.10)]
        p25 = balances[int(n * 0.25)]
        p50 = balances[int(n * 0.50)]  # Median
        p75 = balances[int(n * 0.75)]
        p90 = balances[int(n * 0.90)]

        percentiles_by_year.append({
            "year_index": y_idx,
            "year_label": f"Yr {y_idx}",
            "p10_severe": round(p10, 2),
            "p25_conservative": round(p25, 2),
            "p50_median": round(p50, 2),
            "p75_favorable": round(p75, 2),
            "p90_optimistic": round(p90, 2),
        })

    # Summary Statistics
    final_sorted = sorted(final_balances)
    success_probability = round((success_count / num_simulations) * 100.0, 1)

    # 95% 1-Year Value-at-Risk (VaR)
    var_95 = round(final_sorted[int(num_simulations * 0.05)], 2)
    median_final = round(final_sorted[int(num_simulations * 0.50)], 2)
    p10_final = round(final_sorted[int(num_simulations * 0.10)], 2)
    p90_final = round(final_sorted[int(num_simulations * 0.90)], 2)
    avg_max_drawdown = round((sum(max_drawdowns) / len(max_drawdowns)) * 100.0, 1)
    worst_drawdown = round(max(max_drawdowns) * 100.0, 1)

    # Success Confidence Rating
    if success_probability >= 85.0:
        confidence_grade = "High Confidence"
        confidence_color = "emerald"
    elif success_probability >= 70.0:
        confidence_grade = "Moderate Confidence"
        confidence_color = "amber"
    else:
        confidence_grade = "Elevated Risk / Action Advised"
        confidence_color = "rose"

    return {
        "num_simulations": num_simulations,
        "horizon_years": horizon_years,
        "stress_scenario": stress_scenario,
        "blended_mean_return_pct": round(mean_ann * 100.0, 2),
        "blended_volatility_pct": round(vol_ann * 100.0, 2),
        "success_probability": success_probability,
        "confidence_grade": confidence_grade,
        "confidence_color": confidence_color,
        "median_final_corpus": median_final,
        "p10_worst_case_corpus": p10_final,
        "p90_best_case_corpus": p90_final,
        "var_95_corpus": var_95,
        "average_max_drawdown_pct": avg_max_drawdown,
        "worst_case_drawdown_pct": worst_drawdown,
        "percentile_trajectory": percentiles_by_year,
    }
