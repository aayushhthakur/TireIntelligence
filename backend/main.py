"""
Tire Recommendation Engine — FastAPI entry point
"""
import json
import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
from groq import Groq
from pydantic import BaseModel

import database
from models import (
    AccuracyStats,
    CaseHistoryItem,
    FeedbackUpdate,
    RecommendationRequest,
    RecommendationReport,
)
from agents.orchestrator import MasterOrchestrator

# Always load .env from the same directory as this file
load_dotenv(Path(__file__).parent / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GROQ_API_KEY   = os.getenv("GROQ_API_KEY", "")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await database.init_db()
    if GEMINI_API_KEY:
        print(f"✓ Gemini API key loaded ({GEMINI_API_KEY[:8]}…)")
    else:
        print("✗ WARNING: GEMINI_API_KEY not set in .env")
    if GROQ_API_KEY:
        print(f"✓ Groq API key loaded ({GROQ_API_KEY[:8]}…)")
    else:
        print("⚠ GROQ_API_KEY not set — no Gemini fallback available")
    yield


app = FastAPI(
    title="Tire Recommendation Engine",
    description="Multi-Agent AI tyre recommendation system",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Vehicle Lookup ────────────────────────────────────────────────────────────

class VehicleLookupRequest(BaseModel):
    query: str   # e.g. "Toyota Hilux 2023" or "Honda City"


VEHICLE_SCHEMA = {
    "type": "object",
    "required": ["make", "model", "year", "kerb_weight_kg", "torque_nm",
                 "drivetrain", "vehicle_class", "tyre_size"],
    "properties": {
        "make":            {"type": "string"},
        "model":           {"type": "string"},
        "year":            {"type": "integer"},
        "kerb_weight_kg":  {"type": "number"},
        "torque_nm":       {"type": "number"},
        "drivetrain":      {"type": "string", "enum": ["FWD", "RWD", "AWD", "4WD"]},
        "vehicle_class":   {"type": "string", "enum": ["micro", "sedan", "suv", "truck", "van"]},
        "tyre_size":       {"type": "string"},
        "confidence_note": {"type": "string"},
    },
}

VEHICLE_SYSTEM = (
    "You are an automotive database expert. Given a vehicle name/description, "
    "return the most accurate real-world specifications for that vehicle. "
    "Use the most common trim/variant if not specified. "
    "For tyre_size use the OEM standard size (e.g. '265/65R17'). "
    "Drivetrain must be one of: FWD, RWD, AWD, 4WD. "
    "vehicle_class must be one of: micro, sedan, suv, truck, van. "
    "Add a brief confidence_note if the specs are estimated."
)


@app.post("/api/vehicle-lookup")
async def vehicle_lookup(req: VehicleLookupRequest):
    if not GEMINI_API_KEY and not GROQ_API_KEY:
        raise HTTPException(status_code=500, detail="No AI API key configured")
    prompt = (
        f"Vehicle:{req.query}. "
        "Return JSON:{make,model,year,kerb_weight_kg,torque_nm,"
        "drivetrain(FWD/RWD/AWD/4WD),vehicle_class(micro/sedan/suv/truck/van),"
        "tyre_size,confidence_note}. No markdown."
    )
    # Try Gemini first; on quota error fall back to Groq
    if GEMINI_API_KEY:
        try:
            client = genai.Client(api_key=GEMINI_API_KEY)
            response = client.models.generate_content(
                model="gemini-2.0-flash-lite",
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=VEHICLE_SYSTEM,
                    response_mime_type="application/json",
                    temperature=0.1,
                    max_output_tokens=300,
                ),
            )
            return json.loads(response.text)
        except Exception as e:
            if ("429" not in str(e) and "RESOURCE_EXHAUSTED" not in str(e)) or not GROQ_API_KEY:
                raise HTTPException(status_code=500, detail=str(e))
            # Fall through to Groq

    if not GROQ_API_KEY:
        raise HTTPException(status_code=500, detail="No AI API key configured")
    try:
        groq_client = Groq(api_key=GROQ_API_KEY)
        response = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": VEHICLE_SYSTEM},
                {"role": "user",   "content": prompt},
            ],
            response_format={"type": "json_object"},
            temperature=0.1,
            max_tokens=300,
        )
        return json.loads(response.choices[0].message.content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── Recommendation ────────────────────────────────────────────────────────────

@app.post("/api/recommend", response_model=RecommendationReport)
async def recommend(req: RecommendationRequest):
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY not configured")
    try:
        groq_client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None
        orchestrator = MasterOrchestrator(GEMINI_API_KEY, groq_client)
        report = await orchestrator.run(req)          # ← now truly async
        await database.save_case(report.model_dump())
        return report
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── History ───────────────────────────────────────────────────────────────────

@app.get("/api/history", response_model=list[CaseHistoryItem])
async def get_history():
    return await database.get_all_cases()


@app.get("/api/history/{case_id}", response_model=CaseHistoryItem)
async def get_case(case_id: str):
    case = await database.get_case_by_id(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    return case


@app.patch("/api/history/{case_id}/feedback")
async def update_feedback(case_id: str, body: FeedbackUpdate):
    case = await database.get_case_by_id(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    await database.update_feedback(case_id, body.user_feedback, body.accuracy_notes)
    return {"status": "updated"}


# ── Stats ─────────────────────────────────────────────────────────────────────

@app.get("/api/stats", response_model=AccuracyStats)
async def get_stats():
    return await database.get_accuracy_stats()


@app.get("/api/health")
async def health():
    return {"status": "ok", "gemini_key_set": bool(GEMINI_API_KEY)}
