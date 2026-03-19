"""
Master Orchestrator — The Concierge

Execution plan (parallel):
  Phase 1: Cartographer + Sociologist + Meteorologist + Mechanic + Inspector  → run simultaneously
  Phase 2: Engineer (synthesises Phase-1 outputs)
  Phase 3: Executive Summary

Suitability Score:  S = (G_avg + C_avg + I_avg + V_avg) / 4 * W_pop
"""

import asyncio
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

from google import genai
from google.genai import types
from groq import Groq

from models import (
    AgentOutput,
    DimensionScore,
    RecommendationRequest,
    RecommendationReport,
    TireRecommendation,
)
from .cartographer import CartographerAgent
from .sociologist import SociologistAgent
from .meteorologist import MeteorologistAgent
from .mechanic import MechanicAgent
from .inspector import InspectorAgent
from .engineer import EngineerAgent

MODEL = "gemini-2.0-flash-lite"


# ── Helpers ───────────────────────────────────────────────────────────────────

def _avg(scores: list[dict]) -> float:
    vals = [s["score"] for s in scores]
    return sum(vals) / len(vals) if vals else 0.0


def _population_weight(p_scores: list[dict]) -> float:
    m = {s["name"]: s["score"] for s in p_scores}
    raw = 0.4 + m.get("driving_style", 0.5) * 0.3 + m.get("annual_mileage", 0.5) * 0.5 + m.get("socio_economic_status", 0.5) * 0.3
    return max(0.5, min(1.5, raw))


def _to_agent_output(agent_name: str, raw: dict) -> AgentOutput:
    return AgentOutput(
        agent_name=agent_name,
        scores=[DimensionScore(**s) for s in raw.get("scores", [])],
        summary=raw.get("summary", ""),
    )


# Slim context sent to each specialist — avoids sending the full engineer dump
def _slim_ctx(req_dict: dict) -> dict:
    return {
        "customer_profile":      req_dict["customer_profile"],
        "vehicle_specifications": req_dict["vehicle_specifications"],
        "road_weather_data":     req_dict["road_weather_data"],
        "usage_patterns":        req_dict["usage_patterns"],
        "budget_range":          req_dict["budget_range"],
    }


# ── Orchestrator ──────────────────────────────────────────────────────────────

class MasterOrchestrator:
    def __init__(self, gemini_api_key: str, groq_client=None):
        self.client      = genai.Client(api_key=gemini_api_key)
        self.groq_client = groq_client
        # One executor shared across all agents
        self._pool = ThreadPoolExecutor(max_workers=6)

        self.cartographer  = CartographerAgent(self.client,  groq_client)
        self.sociologist   = SociologistAgent(self.client,   groq_client)
        self.meteorologist = MeteorologistAgent(self.client, groq_client)
        self.mechanic      = MechanicAgent(self.client,      groq_client)
        self.inspector     = InspectorAgent(self.client,     groq_client)
        self.engineer      = EngineerAgent(self.client,      groq_client)

    # ── Public async entry point ──────────────────────────────────────────────

    async def run(self, req: RecommendationRequest) -> RecommendationReport:
        loop = asyncio.get_event_loop()
        ctx  = req.model_dump()
        slim = _slim_ctx(ctx)

        def _run(agent, data):
            return loop.run_in_executor(self._pool, agent.analyze, data)

        # ── Phase 1: all 5 environment agents in parallel ─────────────────────
        geo_raw, pop_raw, climate_raw, vehicle_raw, infra_raw = await asyncio.gather(
            _run(self.cartographer,  slim),
            _run(self.sociologist,   slim),
            _run(self.meteorologist, slim),
            _run(self.mechanic,      slim),
            _run(self.inspector,     slim),
        )

        # ── Phase 2: Engineer — passes slim scores, not raw agent dumps ──────────
        eng_ctx = {
            **slim,
            "geography_analysis":      geo_raw,
            "population_analysis":     pop_raw,
            "climate_analysis":        climate_raw,
            "vehicle_analysis":        vehicle_raw,
            "infrastructure_analysis": infra_raw,
        }
        eng_raw = await loop.run_in_executor(self._pool, self.engineer.analyze, eng_ctx)

        # ── Scoring ───────────────────────────────────────────────────────────
        suitability = round(min(1.0,
            (_avg(geo_raw.get("scores", [])) +
             _avg(climate_raw.get("scores", [])) +
             _avg(infra_raw.get("scores", [])) +
             _avg(vehicle_raw.get("scores", []))) / 4.0
            * _population_weight(pop_raw.get("scores", []))
        ), 3)

        agent_outputs = [
            _to_agent_output("The Cartographer (Geography)",    geo_raw),
            _to_agent_output("The Sociologist (Population)",    pop_raw),
            _to_agent_output("The Meteorologist (Climate)",     climate_raw),
            _to_agent_output("The Mechanic (Vehicle)",          vehicle_raw),
            _to_agent_output("The Inspector (Infrastructure)",  infra_raw),
            _to_agent_output("The Engineer (Tyre DNA)",         eng_raw),
        ]
        recommendations = [TireRecommendation(**r) for r in eng_raw.get("recommendations", [])]

        request_summary = {
            "customer":   req.customer_profile.name,
            "location":   req.customer_profile.location,
            "occupation": req.customer_profile.occupation,
            "vehicle":    f"{req.vehicle_specifications.year} {req.vehicle_specifications.make} {req.vehicle_specifications.model}",
            "tyre_size":  req.vehicle_specifications.tyre_size,
            "budget":     req.budget_range,
            "use":        req.usage_patterns.primary_use,
            "annual_km":  str(req.usage_patterns.annual_km),
        }

        # ── Phase 3: executive summary (fast, small prompt) ───────────────────
        exec_summary = await loop.run_in_executor(
            self._pool, self._executive_summary,
            req, suitability, agent_outputs, recommendations,
        )

        return RecommendationReport(
            id=str(uuid.uuid4()),
            timestamp=datetime.now(timezone.utc).isoformat(),
            request_summary=request_summary,
            executive_summary=exec_summary,
            agent_outputs=agent_outputs,
            suitability_score=suitability,
            priority_characteristics=eng_raw.get("priority_characteristics", []),
            recommendations=recommendations,
            technical_specs=eng_raw.get("technical_specs", {}),
            risk_assessment=eng_raw.get("risk_assessment", ""),
        )

    # ── Helpers ───────────────────────────────────────────────────────────────

    def _executive_summary(self, req, score, agent_outputs, recommendations):
        from .base_agent import BaseAgent
        top_rec = recommendations[0].brand_model if recommendations else "N/A"
        summaries = "; ".join(ao.summary[:90] for ao in agent_outputs if ao.summary)
        prompt = (
            f"2 concise technical sentences for a tyre report.\n"
            f"{req.customer_profile.occupation}, {req.customer_profile.location}, "
            f"{req.vehicle_specifications.make} {req.vehicle_specifications.model}, "
            f"score={score}, top={top_rec}. {summaries}"
        )
        if BaseAgent._gemini_exhausted and self.groq_client:
            resp = self.groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=120,
            )
            return resp.choices[0].message.content.strip()
        resp = self.client.models.generate_content(
            model=MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(temperature=0.3, max_output_tokens=120),
        )
        return resp.text.strip()
