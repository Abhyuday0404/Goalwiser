"""
Lakshya (GoalWiser) — Agent Package

Agents (run order):
  Parallel tier (no interdependencies):
    - risk_profiling_agent
    - affordability_agent
    - retirement_aggregation_agent
    - insurance_adequacy_agent

  Sequential tier (each depends on prior):
    - goal_planning_agent
    - asset_allocation_agent
    - instrument_recommendation_agent
    - explanation_agent
"""

from .risk_profiling_agent import RiskProfilingAgent
from .affordability_agent import AffordabilityAgent
from .retirement_aggregation_agent import RetirementAggregationAgent
from .insurance_adequacy_agent import InsuranceAdequacyAgent
from .goal_planning_agent import GoalPlanningAgent
from .asset_allocation_agent import AssetAllocationAgent
from .instrument_recommendation_agent import InstrumentRecommendationAgent
from .explanation_agent import ExplanationAgent

__all__ = [
    "RiskProfilingAgent",
    "AffordabilityAgent",
    "RetirementAggregationAgent",
    "InsuranceAdequacyAgent",
    "GoalPlanningAgent",
    "AssetAllocationAgent",
    "InstrumentRecommendationAgent",
    "ExplanationAgent",
]
