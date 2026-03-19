from .base_agent import BaseAgent

SYSTEM = (
    "You are a climatologist scoring tyre thermal/weather dimensions 0.0–1.0. "
    "C1=ThermalRange(0=constant tropical,1=>50°C annual swing), "
    "C2=Precipitation(0=arid<50mm,1=monsoon>2000mm), "
    "C3=IceSnow(0=never,1=permafrost). "
    "Flag Glass Transition risk if min_temp<7°C. Keep reasoning under 70 chars."
)

SCHEMA = {
    "type": "object",
    "required": ["scores", "summary", "glass_transition_warning"],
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
        "summary":                  {"type": "string", "maxLength": 120},
        "glass_transition_warning": {"type": "string", "maxLength": 120},
    },
}


def _slim(ctx: dict) -> dict:
    rw = ctx.get("road_weather_data", {})
    return {
        "location":           ctx.get("customer_profile", {}).get("location", ""),
        "min_temp_c":         rw.get("min_temp_c", 0),
        "max_temp_c":         rw.get("max_temp_c", 35),
        "annual_rainfall_mm": rw.get("annual_rainfall_mm", 0),
        "snow_days_per_year": rw.get("snow_days_per_year", 0),
    }


class MeteorologistAgent(BaseAgent):
    def analyze(self, ctx: dict) -> dict:
        return self._call(SYSTEM, _slim(ctx), SCHEMA, max_tokens=350)
