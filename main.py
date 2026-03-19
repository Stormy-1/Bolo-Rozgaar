import json
import os
import asyncio
import base64
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai
from google.genai import types
from groq import AsyncGroq
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

if not os.environ.get("GROQ_API_KEY") or not os.environ.get("GEMINI_API_KEY"):
    print("WARNING: API Keys missing in .env file!")

groq_client = AsyncGroq(api_key=os.environ.get("GROQ_API_KEY"))

# --- New google.genai client ---
gemini_client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

CLIENT_INTENTS = {"post_job", "search_workers", "check_status", "cancel_job", "general_chat"}
WORKER_INTENTS = {"find_jobs", "accept_job", "decline_job", "update_availability", "submit_quote", "general_chat"}

# --- JSON Schema for structured output ---
PIPELINE_SCHEMA = types.Schema(
    type=types.Type.OBJECT,
    properties={
        "translated_text": types.Schema(type=types.Type.STRING),
        "tts_input": types.Schema(type=types.Type.STRING),
        "intent": types.Schema(
            type=types.Type.OBJECT,
            properties={
                "action": types.Schema(type=types.Type.STRING),
                "confidence": types.Schema(type=types.Type.STRING),
                "parameters": types.Schema(
                    type=types.Type.OBJECT,
                    properties={
                        "service_type": types.Schema(type=types.Type.STRING, nullable=True),
                        "raw_spoken_location": types.Schema(type=types.Type.STRING, nullable=True),
                        "urgency": types.Schema(type=types.Type.STRING, nullable=True),
                        "price": types.Schema(type=types.Type.INTEGER, nullable=True),
                        "eta": types.Schema(type=types.Type.STRING, nullable=True),
                    },
                    required=["service_type", "raw_spoken_location", "urgency", "price", "eta"],
                ),
            },
            required=["action", "confidence", "parameters"],
        ),
        "clarification_needed": types.Schema(type=types.Type.BOOLEAN),
        "clarification_prompt": types.Schema(type=types.Type.STRING, nullable=True),
        "detected_language": types.Schema(type=types.Type.STRING),
    },
    required=["translated_text", "tts_input", "intent", "clarification_needed", "clarification_prompt", "detected_language"],
)

class PipelineRequest(BaseModel):
    transcript: str
    role: str
    user_lang: str
    target_lang: str
    last_two_exchanges: list
    active_job_id: str | None

class TTSRequest(BaseModel):
    text: str
    lang: str

SYSTEM_PROMPT = """You are the routing brain for a multilingual voice-assistant serving blue-collar workers and clients in India.
Your input is transcribed speech (often in Hindi, Marathi, or Gujarati). Your output must be strictly valid JSON.

INPUTS:
ROLE: {role}
SOURCE_LANG: {user_lang}
TARGET_LANG: {target_lang}
CONTEXT: {context}
TRANSCRIPT: "{transcript}"

LANGUAGE HANDLING:
- Hindi (hi): Default working language. Understand colloquial terms like 'mistri', 'karigar', 'kaam chahiye'.
- Marathi (mr): Understand terms like 'kaamgaar' (worker), 'nalkawala' (plumber), 'sutar' (carpenter), 'rangari' (painter). City references: Pune, Nashik, Nagpur, Thane.
- Gujarati (gu): Understand terms like 'karigar' (worker), 'nalwala' (plumber), 'sutar' (carpenter), 'rangar' (painter). City references: Ahmedabad, Surat, Vadodara, Rajkot.
- Detect and return the correct BCP-47 code: hi, mr, gu, en, etc.

CRITICAL: DO NOT infer or hallucinate parameters like 'location' or 'service_type' if they are not explicitly spoken in the transcript. If a detail is missing, return null for that parameter and set clarification_needed to true. Ask the user for the missing detail in clarification_prompt using SOURCE_LANG.

STRICT RULES:
1. action MUST be exactly one of: [post_job, search_workers, check_status, cancel_job, accept_job, decline_job, update_availability, submit_quote, find_jobs, general_chat].
2. confidence MUST be one of: [high, medium, low]. If low, clarification_needed MUST be true.
3. service_type MUST be exactly one of: [plumber, carpenter, electrician, painter, mechanic]. Map regional slang semantically (Hindi 'mistri' -> mechanic/carpenter, Marathi 'nalkawala' -> plumber, Gujarati 'nalwala' -> plumber). If ambiguous or unmappable, return null and set clarification_needed to true.
4. urgency MUST be one of: [low, medium, high]. Default to medium if not stated.
5. price MUST be an integer, no currency symbols.
6. detected_language MUST be a valid BCP-47 code (hi, mr, gu, en, etc.).
7. If the spoken intent seems to contradict the user's ROLE, set action to general_chat and clarification_needed to true. Ask politely in SOURCE_LANG.
8. tts_input must spell out numbers and currencies naturally for speech in SOURCE_LANG. e.g., 500 -> "paanch sau rupaye" (hi), "paachshe rupaye" (mr), "panchso rupiya" (gu).
9. translated_text MUST be a faithful translation. DO NOT add details that were not in the original transcript.
"""

# --- Retry helper for Gemini rate limits ---
MAX_RETRIES = 3
RETRY_DELAY_SECONDS = [5, 15, 30]  # generous backoff for free tier
GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash"]  # fallback chain


async def call_gemini_with_retry(prompt: str) -> dict:
    """Calls Gemini with automatic retry on rate-limit / transient errors.
    Falls back to alternate model if primary is rate-limited.
    """
    last_error = None
    for model_name in GEMINI_MODELS:
        for attempt in range(MAX_RETRIES):
            try:
                response = await gemini_client.aio.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        temperature=0.1,
                        response_mime_type="application/json",
                        response_schema=PIPELINE_SCHEMA,
                    ),
                )
                return json.loads(response.text)
            except Exception as e:
                last_error = e
                error_str = str(e).lower()
                # Retry on rate-limit (429) or transient server errors (5xx)
                if "429" in str(e) or "resource_exhausted" in error_str or "500" in str(e) or "503" in str(e):
                    delay = RETRY_DELAY_SECONDS[min(attempt, len(RETRY_DELAY_SECONDS) - 1)]
                    print(f"[Gemini] {model_name} rate limited (attempt {attempt+1}/{MAX_RETRIES}). Retrying in {delay}s...")
                    await asyncio.sleep(delay)
                else:
                    # Non-retryable error — break to try next model
                    break
        print(f"[Gemini] All retries exhausted for {model_name}. Trying next model...")
    raise last_error


@app.post("/api/tts")
def text_to_speech(payload: TTSRequest):
    """
    Free TTS using gTTS. Zero API keys or billing required.
    """
    try:
        from gtts import gTTS
        import io

        # gTTS uses 2-letter codes (e.g., 'hi' instead of 'hi-IN')
        lang_code = payload.lang.split('-')[0] if '-' in payload.lang else payload.lang

        # Generate audio directly into memory (no saving to disk)
        tts = gTTS(text=payload.text, lang=lang_code)
        fp = io.BytesIO()
        tts.write_to_fp(fp)

        # Convert raw bytes to Base64 for the frontend
        audio_b64_string = base64.b64encode(fp.getvalue()).decode('utf-8')

        return {"audio_b64": audio_b64_string}

    except Exception as e:
        return {"audio_b64": None, "fallback": True, "error": str(e)}


@app.post("/api/pipeline")
async def run_pipeline(payload: PipelineRequest):
    context_str = json.dumps(payload.last_two_exchanges)
    prompt = SYSTEM_PROMPT.format(
        role=payload.role,
        user_lang=payload.user_lang,
        target_lang=payload.target_lang,
        context=context_str,
        transcript=payload.transcript
    )

    try:
        result = await call_gemini_with_retry(prompt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gemini error: {str(e)}")

    action = result.get("intent", {}).get("action", "general_chat")
    role = payload.role.upper()

    if role == "CLIENT" and action in WORKER_INTENTS - {"general_chat"}:
        result["intent"]["action"] = "general_chat"
        result["clarification_needed"] = True
        result["clarification_prompt"] = "Yeh action aapke liye available nahi hai."

    elif role == "WORKER" and action in CLIENT_INTENTS - {"general_chat"}:
        result["intent"]["action"] = "general_chat"
        result["clarification_needed"] = True
        result["clarification_prompt"] = "Yeh action aapke liye available nahi hai."

    if result["intent"]["action"] == "submit_quote" and not payload.active_job_id:
        result["intent"]["action"] = "general_chat"
        result["clarification_needed"] = True
        result["clarification_prompt"] = "Kaunsi job ke liye quote dena chahte hain?"

    return result


@app.post("/api/stt")
async def process_audio(audio: UploadFile = File(...), language: str = Form(default="hi")):
    """
    Receives WebM audio from the browser, sends it to Groq Whisper.
    The `language` param (BCP-47 like 'hi', 'mr', 'gu') tells Whisper the expected
    language, preventing it from auto-detecting and outputting wrong scripts.
    """
    try:
        audio_bytes = await audio.read()

        # Map language codes to Whisper-supported ISO 639-1 codes
        whisper_lang_map = {"hi": "hi", "mr": "mr", "gu": "gu", "en": "en"}
        whisper_lang = whisper_lang_map.get(language.split("-")[0], "hi")

        transcription = await groq_client.audio.transcriptions.create(
            file=("audio.webm", audio_bytes),
            model="whisper-large-v3",
            response_format="text",
            language=whisper_lang,   # ← prevent wrong-script hallucinations
            temperature=0.0,
            prompt="BoloRozgaar gig labour marketplace. Plumber, carpenter, electrician, mechanic. Mumbai, Pune, Delhi, Bangalore."
        )

        return {"transcript": transcription}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Groq STT error: {str(e)}")


@app.get("/api/health")
def health():
    return {"status": "ok"}


class WorkerForMatch(BaseModel):
    worker_id: str
    name: str
    distance_km: float
    rating: float
    is_available_now: bool
    is_verified: bool
    jobs_completed: int

class MatchRequest(BaseModel):
    urgency: str
    workers: list[WorkerForMatch]

@app.post("/api/match_workers")
def match_workers(payload: MatchRequest):
    """
    Advanced heuristic matching engine implementing the weighted formula:
    0.35(Distance) + 0.25(Rating) + 0.20(Availability) + 0.20(Trust) + UrgencyBoost
    """
    scored_workers = []

    for worker in payload.workers:
        distance_score = max(0.0, 100.0 - (worker.distance_km * 5.0))
        rating_score = (worker.rating / 5.0) * 100.0
        availability_score = 100.0 if worker.is_available_now else 0.0
        experience_points = min(50.0, worker.jobs_completed * 2.0)
        trust_score = (50.0 if worker.is_verified else 0.0) + experience_points

        base_score = (0.35 * distance_score) + \
                     (0.25 * rating_score) + \
                     (0.20 * availability_score) + \
                     (0.20 * trust_score)

        urgency_boost = 0.0
        if payload.urgency.lower() == "high" and worker.is_available_now:
            urgency_boost = 15.0

        final_score = base_score + urgency_boost

        scored_workers.append({
            "worker_id": worker.worker_id,
            "name": worker.name,
            "match_score": round(final_score, 2),
            "breakdown": {
                "distance": round(distance_score, 1),
                "rating": round(rating_score, 1),
                "trust": round(trust_score, 1)
            }
        })

    scored_workers.sort(key=lambda x: x["match_score"], reverse=True)

    return {"ranked_workers": scored_workers}


# =============================================================================
# VOICE SESSION — Multi-Turn Job Posting Conversation Engine
# -----------------------------------------------------------------------------
# This is a standalone, self-contained feature designed to be merged into the
# main BoloRozgaar app. It manages a stateful voice dialogue to collect all job
# posting parameters through natural speech. State travels on the CLIENT —
# no server-side session storage is needed.
# =============================================================================

REQUIRED_JOB_PARAMS = ["job_type", "location", "date", "time", "budget", "description", "urgency"]

class VoiceSessionRequest(BaseModel):
    """
    Single turn in the voice job-posting conversation.
    - transcript: what the user just said (from STT)
    - collected_params: dict of params gathered so far (maintained by frontend)
    - language: BCP-47 code (hi, mr, gu, en)
    - is_confirmation: True when the AI has asked "confirm job?" and user replied
    """
    transcript: str
    collected_params: dict
    language: str = "hi"
    is_confirmation: bool = False


VOICE_SESSION_SCHEMA = types.Schema(
    type=types.Type.OBJECT,
    properties={
        # Newly extracted params from this single turn
        "extracted_params": types.Schema(
            type=types.Type.OBJECT,
            properties={
                "job_type":    types.Schema(type=types.Type.STRING, nullable=True),
                "location":    types.Schema(type=types.Type.STRING, nullable=True),
                "date":        types.Schema(type=types.Type.STRING, nullable=True),
                "time":        types.Schema(type=types.Type.STRING, nullable=True),
                "budget":      types.Schema(type=types.Type.STRING, nullable=True),
                "description": types.Schema(type=types.Type.STRING, nullable=True),
            },
            required=["job_type", "location", "date", "time", "budget", "description"],
        ),
        # What the AI should say next (fed directly to /api/tts)
        "next_question": types.Schema(type=types.Type.STRING),
        # True when ALL 5 core params are filled (job_type, location, date, time, budget)
        "is_complete": types.Schema(type=types.Type.BOOLEAN),
        # True ONLY when is_confirmation=True and user said yes/haan/ha
        "job_confirmed": types.Schema(type=types.Type.BOOLEAN),
    },
    required=["extracted_params", "next_question", "is_complete", "job_confirmed"],
)


VOICE_SESSION_PROMPT = """You are a voice assistant for BoloRozgaar, an Indian gig-labour app.
Your ONLY job: collect 7 params to post a job, ONE question at a time.

!!CRITICAL LANGUAGE AND SCRIPT RULE!!
You MUST respond ONLY in: {language}
  hi = Hindi in DEVANAGARI SCRIPT (हिंदी). Example: "आपको कौन सी सेवा चाहिए?" NOT "Aapko kaunsi seva chahiye?"
  mr = Marathi in DEVANAGARI SCRIPT (मराठी). Example: "तुम्हाला कोणती सेवा हवी आहे?"
  gu = Gujarati in GUJARATI SCRIPT (ગુજરાતી). Example: "તમારે કઈ સેવા જોઈએ છે?"
  en = English in Latin script.

  ABSOLUTELY NEVER use romanized/transliterated text for hi, mr, or gu.
  ALWAYS use the NATIVE SCRIPT of the language.
  NEVER mix languages. NEVER use Hindi when language is gu or mr.
  If user speaks in another language, STILL reply in {language} using its native script.

=== ALREADY COLLECTED (DO NOT ASK FOR THESE AGAIN) ===
{collected_params_text}

=== USER JUST SAID ===
"{transcript}"

=== STEP 1: EXTRACT new params from what user just said ===
  job_type    → plumber/carpenter/electrician/painter/mechanic
               (nalkawala/nalwala=plumber, sutar=carpenter, mistri=mechanic, rangari/rangar=painter)
               (gu: nalwalo=plumber, sutar=carpenter; mr: nalkawala=plumber, sutar=carpenter)
  location    → any city, area, or neighborhood name
  date        → aaj/aaje/today, kal/ukal=tomorrow, specific date
  time        → morning/subah/savare, afternoon/dopahar, evening/sham, specific time like "12 baje"
  budget      → any number in rupees (sau=100, paanchsau=500, hazaar/hazar=1000)
  description → the specific problem (nal tutyu/tuta=pipe broke, wiring issue, etc.)
  urgency     → Map to exactly one of: normal / high / emergency
               - normal: "aa koi jaldi nathi", "days maa", "scheduled", "kalyak"
               - high:   "aaj", "today", "jaldi", "urgent", "arjant", "turat"
               - emergency: "abhi", "hame abhi", "ekdam", "right now", "AAƁHI", "tatkal"
               If user says "ekdam urgent" or "ekdam arjant" → emergency

=== STEP 2: FIND the first missing param in this order ===
  1. job_type    ← SKIP completely if already in ALREADY COLLECTED
  2. location    ← SKIP completely if already in ALREADY COLLECTED
  3. date        ← SKIP completely if already in ALREADY COLLECTED
  4. time        ← SKIP completely if already in ALREADY COLLECTED
  5. budget      ← SKIP completely if already in ALREADY COLLECTED
  6. description ← SKIP completely if already in ALREADY COLLECTED
  7. urgency     ← SKIP completely if already in ALREADY COLLECTED
                    For urgency question: offer 3 options in {language}

=== STEP 3: ASK one short question for the FIRST missing param in {language} using NATIVE SCRIPT ===
  - If ALL 7 are filled: set is_complete=true, ask confirmation summarizing the job in {language} native script
  - NEVER re-ask a param that is already in ALREADY COLLECTED
  - NEVER switch to Hindi/English if language is gu or mr
  - NEVER use romanized text. ALWAYS use native script (Devanagari for hi/mr, Gujarati for gu)

IS_CONFIRMATION: {is_confirmation}
(If true and user says yes → job_confirmed=true. If no → job_confirmed=false.)

Respond ONLY with valid JSON, no extra text:
{{
  "extracted_params": {{"job_type": null, "location": null, "date": null, "time": null, "budget": null, "description": null, "urgency": null}},
  "next_question": "<ONE question in {language} native script only>",
  "is_complete": false,
  "job_confirmed": false
}}"""



@app.post("/api/voice_session")
async def voice_session(payload: VoiceSessionRequest):
    """
    Multi-turn voice job posting conversation engine — powered by Groq LLaMA.
    Confirmation step is handled server-side (keyword matching) — not LLaMA.
    """

    # ── SERVER-SIDE CONFIRMATION BYPASS ──────────────────────────────────────
    # Don't trust LLaMA for yes/no. Detect directly from the transcript.
    if payload.is_confirmation:
        t = payload.transcript.strip().lower()
        # YES words across Hindi, Marathi, Gujarati, English
        YES = {
            # Hindi
            "हाँ", "हां", "haan", "ha", "ji", "ji haan", "bilkul", "theek", "thik",
            "haa", "ho", "kar do", "karo", "post karo", "sure", "confirm", "yes", "ok", "okay",
            # Gujarati
            "ha", "haa", "han", "haaru", "hoy", "chhe", "post karjo", "post karo",
            "kem nahi", "bilkul", "thaay", "thaase",
            # Marathi
            "ho", "hoy", "hokar", "aho", "nakkicha", "barobar", "thik ahe",
            # English
            "yes", "ok", "okay", "sure", "confirm", "do it", "post it",
        }
        NO = {
            "नहीं", "nahi", "no", "nope", "mat", "ruko", "band", "cancel",
            "nako", "nai", "nahin", "nakko",  # Marathi/Gujarati no
        }
        words = set(t.replace(",", " ").replace(".", " ").split())
        if words & YES or any(y in t for y in YES):
            confirm_done = {
                "hi": "जॉब पोस्ट हो गई! जल्द ही एक कारीगर आपसे संपर्क करेगा। 🎉",
                "mr": "जॉब पोस्ट झाली! लवकरच एक कारागीर तुमच्याशी संपर्क करेल। 🎉",
                "gu": "જોબ પોસ્ટ થઈ ગઈ! ટૂંક સમયમાં એક કારીગર તમારો સંપર્ક કરશે। 🎉",
                "en": "Job posted! A worker will contact you soon. 🎉",
            }
            return {
                "collected_params": payload.collected_params,
                "next_question": confirm_done.get(payload.language, confirm_done["hi"]),
                "is_complete": True,
                "job_confirmed": True,
            }
        if words & NO or any(n in t for n in NO):
            confirm_no = {
                "hi": "ठीक है, क्या आप कुछ बदलना चाहते हैं?",
                "mr": "ठीक आहे, काही बदलायचे आहे का?",
                "gu": "ઠીક છે, શું તમે કંઈ બદલવા માંગો છો?",
                "en": "Okay, would you like to change anything?",
            }
            return {
                "collected_params": payload.collected_params,
                "next_question": confirm_no.get(payload.language, confirm_no["hi"]),
                "is_complete": False,
                "job_confirmed": False,
            }
        # Ambiguous — fall through to LLaMA

    # ── SERVER-SIDE URGENCY BYPASS ────────────────────────────────────────────
    # LLaMA often fails to extract urgency from regional variations. Detect directly.
    if not payload.collected_params.get("urgency"):
        t_lower = payload.transcript.strip().lower()
        # Strip nukta (◌़ U+093C) so ज़रूरी == जरूरी for matching
        t_lower_clean = t_lower.replace("\u093c", "")
        NORMAL = {
            "samanya", "samania", "saadharan", "normal", "ordinary", "scheduled",
            "kalyak", "koi jaldi nahi", "baad mein", "धीरे", "सामान्य", "साधारण",
            "satvik", "theek hai", "slow", "within days", "days maa", "sadhaaran",
        }
        HIGH = {
            "zaruri", "zaroorim", "zaroori", "zaruuri", "urgent", "arjant", "jaldi", "high",
            "uchch", "उच्च", "उच्चः", "उच्चा",   # उच्चा = extra vowel variant
            "ज़रूरी", "जरूरी", "जल्दी",           # without nukta variants
            "turat", "aaj", "today", "abhi chahiye", "jaldi chahiye",
        }
        EMERGENCY = {
            "ekdam", "ekdam urgent", "tatkal", "right now", "emergency",
            "emergencay", "abhi abhi", "इमरजेंसी", "tumrat",
            "इधम", "idham", "ekdum", "ekdham",   # voice transcriptions of 'ekdam'
        }
        t_words = set(t_lower_clean.replace(",", " ").replace(".", " ").split())
        urgency_val = None
        if t_words & EMERGENCY or any(e in t_lower_clean for e in EMERGENCY):
            urgency_val = "emergency"
        elif t_words & HIGH or any(h in t_lower_clean for h in HIGH):
            urgency_val = "high"
        elif t_words & NORMAL or any(n in t_lower_clean for n in NORMAL):
            urgency_val = "normal"

        if urgency_val:
            # Merge and check completeness immediately
            merged = {**payload.collected_params, "urgency": urgency_val}
            server_complete = all(merged.get(p) for p in REQUIRED_JOB_PARAMS)
            if server_complete:
                lang = payload.language
                confirm_msgs = {
                    "hi": f"ठीक है! {merged.get('job_type','').capitalize()} के लिए {merged.get('location','')} में {merged.get('date','')} को {merged.get('time','')} बजे। बजट: {merged.get('budget','')} रुपये। क्या मैं यह जॉब पोस्ट करूं?",
                    "gu": f"સરસ! {merged.get('job_type','').capitalize()} માટે {merged.get('location','')} માં {merged.get('date','')} ના {merged.get('time','')} વાગે. બજેટ: {merged.get('budget','')} રૂપિયા. આ જોબ પોસ્ટ કરું?",
                    "mr": f"ठीक आहे! {merged.get('job_type','').capitalize()} साठी {merged.get('location','')} मध्ये {merged.get('date','')} ला {merged.get('time','')} वाजता. बजेट: {merged.get('budget','')} रुपये. ही जॉब पोस्ट करू का?",
                    "en": f"Great! {merged.get('job_type','').capitalize()} at {merged.get('location','')} on {merged.get('date','')} at {merged.get('time','')}. Budget: {merged.get('budget','')} rupees. Shall I post this job?",
                }
                return {
                    "collected_params": merged,
                    "next_question": confirm_msgs.get(lang, confirm_msgs["hi"]),
                    "is_complete": True,
                    "job_confirmed": False,
                }
            # Not all params complete — inject urgency and let LLaMA ask next missing param
            payload.collected_params["urgency"] = urgency_val

    # ── FORMAT COLLECTED PARAMS AS BULLET LIST FOR LLAMA ────────────────────
    known = payload.collected_params
    bullets = []
    for key in ["job_type", "location", "date", "time", "budget", "description", "urgency"]:
        v = str(known[key]) if known.get(key) else None
        bullets.append(f"  - {key}: {v}" if v else f"  - {key}: (not yet collected)")
    collected_params_text = "\n".join(bullets)

    prompt = VOICE_SESSION_PROMPT.format(
        language=payload.language,
        collected_params_text=collected_params_text,
        transcript=payload.transcript,
        is_confirmation=payload.is_confirmation,
    )

    try:
        chat = await groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are a JSON-only response bot. "
                        "Always respond with a single valid JSON object — no markdown, no explanation. "
                        "CRITICAL: For the next_question field, you MUST use the NATIVE SCRIPT of the requested language. "
                        "For Hindi (hi) use Devanagari: e.g. 'आपको कौन सी सेवा चाहिए?' NOT 'Aapko kaunsi seva chahiye?'. "
                        "For Marathi (mr) use Devanagari: e.g. 'तुम्हाला कोणती सेवा हवी आहे?'. "
                        "For Gujarati (gu) use Gujarati script: e.g. 'તમારે કઈ સેવા જોઈએ છે?'. "
                        "NEVER use romanized/transliterated text for hi, mr, or gu."
                    ),
                },
                {"role": "user", "content": prompt},
            ],
            response_format={"type": "json_object"},
            temperature=0.2,
            max_tokens=512,
        )
        result = json.loads(chat.choices[0].message.content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Groq voice session error: {str(e)}")

    # Merge newly extracted params (never overwrite already-confirmed data)
    new_params = result.get("extracted_params", {})
    merged_params = dict(payload.collected_params)
    for key, value in new_params.items():
        if value is not None and key not in merged_params:
            merged_params[key] = value

    # Server-side completeness guard
    server_is_complete = all(merged_params.get(p) for p in REQUIRED_JOB_PARAMS)

    return {
        "collected_params": merged_params,
        "next_question": result.get("next_question", ""),
        "is_complete": server_is_complete,
        "job_confirmed": result.get("job_confirmed", False),
    }


# =============================================================================
# WORKER VOICE ASSISTANT — Intent Detection for Navigation & Job Actions
# =============================================================================

class WorkerIntentRequest(BaseModel):
    transcript: str
    language: str = "hi"
    context: str = "navigation"  # "navigation" | "job_yesno" | "job_accept"

WORKER_NAV_KEYWORDS = {
    "navigate_jobs": {
        "hi": ["available", "jobs", "kaam", "kaam dikhao", "naukri", "उपलब्ध", "काम", "काम दिखाओ"],
        "mr": ["kaam", "kaam dakhva", "काम", "काम दाखवा", "उपलब्ध"],
        "gu": ["kaam", "kaam batavo", "કામ", "કામ બતાવો", "ઉપલબ્ધ"],
        "en": ["jobs", "available", "find jobs", "show jobs", "work"],
    },
    "navigate_earnings": {
        "hi": ["kamai", "earnings", "paisa", "kitna kamaya", "कमाई", "पैसा", "कितना कमाया"],
        "mr": ["kamai", "kamavi", "कमाई", "किती कमावले"],
        "gu": ["kamai", "kamani", "કમાણી", "કેટલા કમાયા"],
        "en": ["earnings", "money", "earned", "income", "salary"],
    },
    "navigate_history": {
        "hi": ["history", "itihaas", "purane kaam", "इतिहास", "पुराने काम", "पिछला"],
        "mr": ["itihas", "junhe kaam", "इतिहास", "जुने काम"],
        "gu": ["itihas", "juna kaam", "ઇતિહાસ", "જૂના કામ"],
        "en": ["history", "past jobs", "completed", "old jobs", "previous"],
    },
    "navigate_leaderboard": {
        "hi": ["leaderboard", "ranking", "top workers", "रैंकिंग", "लीडरबोर्ड"],
        "mr": ["leaderboard", "ranking", "रँकिंग", "लीडरबोर्ड"],
        "gu": ["leaderboard", "ranking", "રેન્કિંગ", "લીડરબોર્ડ"],
        "en": ["leaderboard", "ranking", "top", "leaders", "rank"],
    },
    "navigate_notifications": {
        "hi": ["notification", "suchna", "message", "सूचना", "नोटिफिकेशन", "मैसेज"],
        "mr": ["notification", "suchana", "सूचना", "नोटिफिकेशन"],
        "gu": ["notification", "suchana", "સૂચના", "નોટિફિકેશન"],
        "en": ["notifications", "alerts", "messages", "updates"],
    },
    "navigate_profile": {
        "hi": ["profile", "meri profile", "प्रोफाइल", "मेरी प्रोफाइल"],
        "mr": ["profile", "maze profile", "प्रोफाइल", "माझे प्रोफाइल"],
        "gu": ["profile", "maru profile", "પ્રોફાઇલ", "મારું પ્રોફાઇલ"],
        "en": ["profile", "my profile", "account", "settings"],
    },
    "navigate_dashboard": {
        "hi": ["dashboard", "home", "ghar", "wapas", "डैशबोर्ड", "घर", "वापस"],
        "mr": ["dashboard", "home", "ghar", "डॅशबोर्ड", "घर"],
        "gu": ["dashboard", "home", "ghar", "ડેશબોર્ડ", "ઘર"],
        "en": ["dashboard", "home", "main", "back"],
    },
}

YES_WORDS = {
    "हाँ", "हां", "haan", "ha", "ji", "bilkul", "theek", "haa", "ho",
    "yes", "ok", "okay", "sure", "confirm",
    "हो", "होय", "aho", "barobar",
    "hoy", "haaru", "thaay",
}
NO_WORDS = {
    "नहीं", "nahi", "no", "nope", "mat", "skip", "agle", "next",
    "nako", "nai", "nakko", "छोड़ो", "अगला",
}


@app.post("/api/worker_intent")
async def worker_intent(payload: WorkerIntentRequest):
    """
    Detects worker voice intent using keyword matching (fast, no LLM call).
    Returns the detected intent for frontend to act on.
    """
    t = payload.transcript.strip().lower()
    t_clean = t.replace("\u093c", "")  # strip nukta
    words = set(t_clean.replace(",", " ").replace(".", " ").split())

    # ── Yes/No context (for job reading flow) ──
    if payload.context in ("job_yesno", "job_accept"):
        if words & YES_WORDS or any(y in t_clean for y in YES_WORDS):
            return {"intent": "yes", "confidence": "high"}
        if words & NO_WORDS or any(n in t_clean for n in NO_WORDS):
            return {"intent": "no", "confidence": "high"}
        return {"intent": "unknown", "confidence": "low"}

    # ── Navigation intent detection ──
    best_intent = "unknown"
    best_score = 0

    for intent, lang_keywords in WORKER_NAV_KEYWORDS.items():
        # Check all languages, not just the selected one
        for lang, kws in lang_keywords.items():
            for kw in kws:
                kw_lower = kw.lower()
                if kw_lower in t_clean:
                    score = len(kw_lower)  # longer match = more specific
                    if lang == payload.language:
                        score += 10  # boost same-language matches
                    if score > best_score:
                        best_score = score
                        best_intent = intent

    confidence = "high" if best_score > 5 else "medium" if best_score > 0 else "low"

    return {"intent": best_intent, "confidence": confidence}
