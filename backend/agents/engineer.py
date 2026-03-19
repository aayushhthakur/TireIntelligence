from .base_agent import BaseAgent

SYSTEM = (
    "You are a senior tyre engineer. Given environment scores and vehicle specs, "
    "score tyre DNA and recommend 3 real tyre products (optimal/alternative/budget). "
    "T1=Tread(0=slick,1=open-lug), T2=Compound(0=soft grip,1=hard longevity), T3=NVH(0=quiet,1=aggressive). "
    "Match recommendations to the exact tyre_size provided. "
    "Use real brand/model names (Michelin, BF Goodrich, Apollo, MRF, CEAT, Bridgestone). "
    "Performance summaries max 80 chars. Risk assessment max 120 chars."
)

SCHEMA = {
    "type": "object",
    "required": ["scores", "summary", "priority_characteristics", "recommendations", "technical_specs", "risk_assessment"],
    "properties": {
        "scores": {
            "type": "array",
            "items": {
                "type": "object",
                "required": ["name", "score", "reasoning"],
                "properties": {
                    "name":      {"type": "string"},
                    "score":     {"type": "number"},
                    "reasoning": {"type": "string", "maxLength": 80},
                },
            },
        },
        "summary": {"type": "string", "maxLength": 120},
        "priority_characteristics": {
            "type": "array",
            "maxItems": 4,
            "items": {"type": "string", "maxLength": 80},
        },
        "recommendations": {
            "type": "array",
            "minItems": 3,
            "maxItems": 3,
            "items": {
                "type": "object",
                "required": ["brand_model", "load_index", "speed_rating", "utqg", "price_tier", "performance_summary"],
                "properties": {
                    "brand_model":          {"type": "string"},
                    "load_index":           {"type": "integer"},
                    "speed_rating":         {"type": "string"},
                    "utqg":                 {"type": "string"},
                    "price_tier":           {"type": "string", "enum": ["optimal", "alternative", "budget"]},
                    "performance_summary":  {"type": "string", "maxLength": 90},
                },
            },
        },
        "technical_specs": {
            "type": "object",
            "properties": {
                "min_load_index":             {"type": "string"},
                "speed_rating":               {"type": "string"},
                "utqg_minimum":               {"type": "string"},
                "glass_transition_temp_range": {"type": "string"},
            },
        },
        "risk_assessment": {"type": "string", "maxLength": 150},
    },
}


def _slim(ctx: dict) -> dict:
    """Engineer receives only scores + minimal vehicle context — not raw agent dumps."""
    vs = ctx.get("vehicle_specifications", {})

    def _scores(key):
        raw = ctx.get(key, {})
        return {s["name"]: round(s["score"], 2) for s in raw.get("scores", [])}

    return {
        "tyre_size":    vs.get("tyre_size", ""),
        "vehicle":      f"{vs.get('make','')} {vs.get('model','')} {vs.get('vehicle_class','')}",
        "budget":       ctx.get("budget_range", ""),
        "location":     ctx.get("customer_profile", {}).get("location", ""),
        "geo":          _scores("geography_analysis"),
        "pop":          _scores("population_analysis"),
        "climate":      _scores("climate_analysis"),
        "vehicle_dyn":  _scores("vehicle_analysis"),
        "infra":        _scores("infrastructure_analysis"),
        "glass_warning": ctx.get("climate_analysis", {}).get("glass_transition_warning", ""),
        "min_load_index": ctx.get("vehicle_analysis", {}).get("min_load_index", 100),
    }


class EngineerAgent(BaseAgent):
    def analyze(self, ctx: dict) -> dict:
        return self._call(SYSTEM, _slim(ctx), SCHEMA, max_tokens=700)
