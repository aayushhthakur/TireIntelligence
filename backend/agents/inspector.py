from .base_agent import BaseAgent

SYSTEM = (
    "You are a road infrastructure engineer scoring dimensions 0.0–1.0. "
    "I1=RoadQuality(0=smooth motorway IRI<1,1=potholed/gravel IRI>8), "
    "I2=Sinuosity(0=straight grid,1=constant hairpins), "
    "I3=Abrasiveness(0=polished concrete,1=sharp chip-seal). "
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
    rw = ctx.get("road_weather_data", {})
    return {
        "location":    ctx.get("customer_profile", {}).get("location", ""),
        "region_type": rw.get("region_type", ""),
        "road_quality": rw.get("road_quality", ""),
    }


class InspectorAgent(BaseAgent):
    def analyze(self, ctx: dict) -> dict:
        return self._call(SYSTEM, _slim(ctx), SCHEMA, max_tokens=300)
