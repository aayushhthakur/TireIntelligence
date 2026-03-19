import json
import re
import time
import logging
from google import genai
from google.genai import types
from google.genai import errors as genai_errors

logger = logging.getLogger(__name__)

GEMINI_MODEL = "gemini-2.0-flash"
GROQ_MODEL   = "llama-3.3-70b-versatile"

MAX_RETRIES     = 2
INITIAL_BACKOFF = 20  # seconds


class BaseAgent:
    """
    Tries Gemini first.
    On quota exhaustion (429), automatically switches the whole session to Groq.
    The class-level flag `_gemini_exhausted` is shared across all agent instances
    so once any agent fails, all subsequent calls go directly to Groq.
    """

    _gemini_exhausted: bool = False   # class-level flag — shared across instances

    def __init__(self, gemini_client: genai.Client, groq_client=None):
        self.gemini_client = gemini_client
        self.groq_client   = groq_client   # optional; injected by Orchestrator

    # ── Public interface ──────────────────────────────────────────────────────

    def _call(
        self,
        system_prompt: str,
        context: dict,
        output_schema: dict,
        max_tokens: int = 400,
    ) -> dict:
        if BaseAgent._gemini_exhausted and self.groq_client:
            logger.info("Gemini exhausted — routing to Groq")
            return self._call_groq(system_prompt, context, output_schema, max_tokens)

        user_msg = (
            f"Data:{json.dumps(context, separators=(',', ':'))}\n"
            f"Schema:{json.dumps(output_schema, separators=(',', ':'))}\n"
            "Return ONLY valid compact JSON matching the schema. No markdown."
        )

        backoff = INITIAL_BACKOFF
        for attempt in range(1, MAX_RETRIES + 1):
            try:
                response = self.gemini_client.models.generate_content(
                    model=GEMINI_MODEL,
                    contents=user_msg,
                    config=types.GenerateContentConfig(
                        system_instruction=system_prompt,
                        response_mime_type="application/json",
                        temperature=0.2,
                        max_output_tokens=max_tokens,
                    ),
                )
                return self._parse(response.text)

            except genai_errors.ClientError as e:
                if "429" in str(e) or "RESOURCE_EXHAUSTED" in str(e):
                    if attempt < MAX_RETRIES:
                        logger.warning("Gemini rate-limited — retrying in %ds (attempt %d/%d)",
                                       backoff, attempt, MAX_RETRIES)
                        time.sleep(backoff)
                        backoff = min(backoff * 2, 90)
                    else:
                        # Exhausted retries — switch to Groq for the rest of the session
                        if self.groq_client:
                            BaseAgent._gemini_exhausted = True
                            logger.warning("Gemini quota exhausted — switching session to Groq (%s)", GROQ_MODEL)
                            return self._call_groq(system_prompt, context, output_schema, max_tokens)
                        raise RuntimeError(
                            "Gemini quota exhausted and no GROQ_API_KEY configured as fallback."
                        ) from e
                else:
                    raise

    # ── Groq fallback ─────────────────────────────────────────────────────────

    def _call_groq(
        self,
        system_prompt: str,
        context: dict,
        output_schema: dict,
        max_tokens: int,
    ) -> dict:
        user_msg = (
            f"Data:{json.dumps(context, separators=(',', ':'))}\n"
            f"Schema:{json.dumps(output_schema, separators=(',', ':'))}\n"
            "Return ONLY valid compact JSON matching the schema. No markdown."
        )
        response = self.groq_client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user",   "content": user_msg},
            ],
            response_format={"type": "json_object"},
            temperature=0.2,
            max_tokens=max_tokens,
        )
        return self._parse(response.choices[0].message.content)

    # ── Shared parser ─────────────────────────────────────────────────────────

    @staticmethod
    def _parse(text: str) -> dict:
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            match = re.search(r"\{.*\}", text, re.DOTALL)
            if match:
                return json.loads(match.group())
            raise ValueError(f"Unparseable JSON response: {text[:200]}")
