from .base_agent import BaseAgent

SYSTEM = (
    "You are a consumer behaviorist scoring driver dimensions 0.0–1.0. "
    "P1=DrivingStyle(0=eco,1=aggressive), P2=AnnualMileage(0=<5k km,1=>80k km), "
    "P3=BrandLoyalty(0=price-driven,1=performance-driven), P4=SES(0=lowest,1=highest income). "
    "Keep reasoning under 70 chars."
)

SCHEMA = {
    "type": "object",
    "required": ["scores", "summary"],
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
    },
}


def _slim(ctx: dict) -> dict:
    cp = ctx.get("customer_profile", {})
    up = ctx.get("usage_patterns", {})
    return {
        "occupation":           cp.get("occupation", ""),
        "socio_economic_status": cp.get("socio_economic_status", ""),
        "driving_style":        up.get("driving_style", ""),
        "annual_km":            up.get("annual_km", 0),
        "primary_use":          up.get("primary_use", ""),
        "budget_range":         ctx.get("budget_range", ""),
        "vehicle_class":        ctx.get("vehicle_specifications", {}).get("vehicle_class", ""),
    }


class SociologistAgent(BaseAgent):
    def analyze(self, ctx: dict) -> dict:
        return self._call(SYSTEM, _slim(ctx), SCHEMA, max_tokens=350)
