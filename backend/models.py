from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any


# ── Input Models ──────────────────────────────────────────────────────────────

class CustomerProfile(BaseModel):
    name: str
    location: str                    # e.g. "Shimla, Himachal Pradesh"
    occupation: str                  # e.g. "Salesman", "Farmer", "Delivery Driver"
    socio_economic_status: str       # low | mid | high


class VehicleSpecifications(BaseModel):
    make: str                        # e.g. "Toyota"
    model: str                       # e.g. "Hilux"
    year: int
    kerb_weight_kg: float
    torque_nm: float
    drivetrain: str                  # FWD | RWD | AWD | 4WD
    vehicle_class: str               # micro | sedan | suv | truck | van
    tyre_size: str                   # e.g. "265/65R17"


class RoadWeatherData(BaseModel):
    region_type: str                 # urban | suburban | rural | mountain | highway
    min_temp_c: float
    max_temp_c: float
    annual_rainfall_mm: float
    snow_days_per_year: int
    road_quality: str                # excellent | good | fair | poor


class UsagePattern(BaseModel):
    driving_style: str               # eco | normal | aggressive
    annual_km: float
    primary_use: str                 # commute | commercial | offroad | mixed
    typical_load_kg: float = 0.0


class RecommendationRequest(BaseModel):
    customer_profile: CustomerProfile
    vehicle_specifications: VehicleSpecifications
    road_weather_data: RoadWeatherData
    budget_range: str                # budget | mid | premium
    usage_patterns: UsagePattern


# ── Agent Output Models ───────────────────────────────────────────────────────

class DimensionScore(BaseModel):
    name: str
    score: float = Field(ge=0.0, le=1.0)
    reasoning: str


class AgentOutput(BaseModel):
    agent_name: str
    scores: List[DimensionScore]
    summary: str


# ── Recommendation Models ─────────────────────────────────────────────────────

class TireRecommendation(BaseModel):
    brand_model: str
    load_index: int
    speed_rating: str
    utqg: str
    price_tier: str                  # optimal | alternative | budget
    performance_summary: str


class RecommendationReport(BaseModel):
    id: str
    timestamp: str
    request_summary: Dict[str, str]
    executive_summary: str
    agent_outputs: List[AgentOutput]
    suitability_score: float
    priority_characteristics: List[str]
    recommendations: List[TireRecommendation]
    technical_specs: Dict[str, str]
    risk_assessment: str


# ── History Models ────────────────────────────────────────────────────────────

class FeedbackUpdate(BaseModel):
    user_feedback: str               # correct | incorrect | partial
    accuracy_notes: Optional[str] = None


class CaseHistoryItem(BaseModel):
    id: str
    timestamp: str
    customer_name: str
    location: str
    vehicle: str
    top_recommendation: str
    suitability_score: float
    user_feedback: Optional[str] = None
    accuracy_notes: Optional[str] = None
    full_report: Optional[Dict[str, Any]] = None


class AccuracyStats(BaseModel):
    total_cases: int
    cases_with_feedback: int
    correct: int
    incorrect: int
    partial: int
    accuracy_pct: float              # correct / cases_with_feedback * 100
    avg_suitability_score: float
