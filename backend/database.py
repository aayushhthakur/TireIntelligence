import aiosqlite
import json
from typing import List, Optional
from models import CaseHistoryItem, AccuracyStats

DB_PATH = "cases.db"


async def init_db():
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS cases (
                id TEXT PRIMARY KEY,
                timestamp TEXT NOT NULL,
                customer_name TEXT NOT NULL,
                location TEXT NOT NULL,
                vehicle TEXT NOT NULL,
                top_recommendation TEXT NOT NULL,
                suitability_score REAL NOT NULL,
                user_feedback TEXT,
                accuracy_notes TEXT,
                full_report TEXT NOT NULL
            )
        """)
        await db.commit()


async def save_case(report_dict: dict):
    """Persist a completed recommendation report."""
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            """INSERT INTO cases
               (id, timestamp, customer_name, location, vehicle,
                top_recommendation, suitability_score, full_report)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                report_dict["id"],
                report_dict["timestamp"],
                report_dict["request_summary"].get("customer", ""),
                report_dict["request_summary"].get("location", ""),
                report_dict["request_summary"].get("vehicle", ""),
                report_dict["recommendations"][0]["brand_model"]
                if report_dict["recommendations"] else "N/A",
                report_dict["suitability_score"],
                json.dumps(report_dict),
            ),
        )
        await db.commit()


async def get_all_cases() -> List[CaseHistoryItem]:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            "SELECT * FROM cases ORDER BY timestamp DESC"
        ) as cursor:
            rows = await cursor.fetchall()
    return [
        CaseHistoryItem(
            id=r["id"],
            timestamp=r["timestamp"],
            customer_name=r["customer_name"],
            location=r["location"],
            vehicle=r["vehicle"],
            top_recommendation=r["top_recommendation"],
            suitability_score=r["suitability_score"],
            user_feedback=r["user_feedback"],
            accuracy_notes=r["accuracy_notes"],
        )
        for r in rows
    ]


async def get_case_by_id(case_id: str) -> Optional[CaseHistoryItem]:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            "SELECT * FROM cases WHERE id = ?", (case_id,)
        ) as cursor:
            row = await cursor.fetchone()
    if not row:
        return None
    return CaseHistoryItem(
        id=row["id"],
        timestamp=row["timestamp"],
        customer_name=row["customer_name"],
        location=row["location"],
        vehicle=row["vehicle"],
        top_recommendation=row["top_recommendation"],
        suitability_score=row["suitability_score"],
        user_feedback=row["user_feedback"],
        accuracy_notes=row["accuracy_notes"],
        full_report=json.loads(row["full_report"]),
    )


async def update_feedback(case_id: str, feedback: str, notes: Optional[str]):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "UPDATE cases SET user_feedback = ?, accuracy_notes = ? WHERE id = ?",
            (feedback, notes, case_id),
        )
        await db.commit()


async def get_accuracy_stats() -> AccuracyStats:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT COUNT(*) as total, AVG(suitability_score) as avg_score FROM cases") as cur:
            row = await cur.fetchone()
        total = row["total"] or 0
        avg_score = row["avg_score"] or 0.0

        async with db.execute(
            "SELECT user_feedback, COUNT(*) as cnt FROM cases WHERE user_feedback IS NOT NULL GROUP BY user_feedback"
        ) as cur:
            feedback_rows = await cur.fetchall()

    counts = {r["user_feedback"]: r["cnt"] for r in feedback_rows}
    correct = counts.get("correct", 0)
    incorrect = counts.get("incorrect", 0)
    partial = counts.get("partial", 0)
    with_feedback = correct + incorrect + partial
    accuracy = round((correct / with_feedback * 100) if with_feedback else 0.0, 1)

    return AccuracyStats(
        total_cases=total,
        cases_with_feedback=with_feedback,
        correct=correct,
        incorrect=incorrect,
        partial=partial,
        accuracy_pct=accuracy,
        avg_suitability_score=round(avg_score, 3),
    )
