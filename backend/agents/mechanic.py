from .base_agent import BaseAgent

SYSTEM = (
    "You are a vehicle dynamics engineer scoring tyre stress dimensions 0.0–1.0. "
    "V1=LoadStress(0=<800kg micro,1=>4000kg GVW truck+cargo), "
    "V2=Torque(0=<100Nm,1=>700Nm EV/diesel), "
    "V3=CoG(0=low sedan,1=high SUV/van). "
    "Add cargo to kerb weight. State minimum load index. Keep reasoning under 70 chars."
)

SCHEMA = {
    "type": "object",
    "required": ["scores", "summary", "min_load_index"],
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
        "summary":        {"type": "string", "maxLength": 120},
        "min_load_index": {"type": "integer"},
    },
}


def _slim(ctx: dict) -> dict:
    vs = ctx.get("vehicle_specifications", {})
    up = ctx.get("usage_patterns", {})
    return {
        "make":             vs.get("make", ""),
        "model":            vs.get("model", ""),
        "kerb_weight_kg":   vs.get("kerb_weight_kg", 0),
        "torque_nm":        vs.get("torque_nm", 0),
        "drivetrain":       vs.get("drivetrain", ""),
        "vehicle_class":    vs.get("vehicle_class", ""),
        "typical_load_kg":  up.get("typical_load_kg", 0),
    }


class MechanicAgent(BaseAgent):
    def analyze(self, ctx: dict) -> dict:
        return self._call(SYSTEM, _slim(ctx), SCHEMA, max_tokens=300)
