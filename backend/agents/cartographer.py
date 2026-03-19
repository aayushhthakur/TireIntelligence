from .base_agent import BaseAgent

SYSTEM = (
    "You are a GIS expert scoring geographic tyre-demand dimensions 0.0–1.0. "
    "G1=Elevation(0=flat,1=extreme hills), G2=Terrain(0=smooth,1=rugged), "
    "G3=PopType(0=urban,1=rural), G4=Density(0=highest,1=lowest), G5=Income(0=richest,1=poorest). "
    "Use global scale. Keep reasoning under 70 chars."
)

# Only fields this agent actually needs
CTX_KEYS = ("location", "region_type", "road_quality")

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
    rw = ctx.get("road_weather_data", {})
    return {
        "location":    cp.get("location", ""),
        "region_type": rw.get("region_type", ""),
        "road_quality": rw.get("road_quality", ""),
    }


class CartographerAgent(BaseAgent):
    def analyze(self, ctx: dict) -> dict:
        return self._call(SYSTEM, _slim(ctx), SCHEMA, max_tokens=350)
