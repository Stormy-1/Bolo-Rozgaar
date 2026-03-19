# 🤖 BoloRozgaar — AI Service

The core AI/ML backend powering BoloRozgaar's voice-first, multilingual gig marketplace.  
Built as part of **LOC 8.0 Hackathon** by **Parik (Stormy-1)**.

---

## What this does

This FastAPI service provides all AI capabilities for the app:

| Endpoint | What it does |
|----------|-------------|
| `POST /api/process_text` | NLP extraction — parse job details from natural language in any Indian language |
| `POST /api/stt` | Speech-to-Text via **Groq Whisper large-v3** |
| `POST /api/tts` | Text-to-Speech (gTTS) — reads responses aloud to workers |
| `POST /api/worker_intent` | Intent detection — understands voice commands like "काम सुनें", "कमाई" |
| `POST /api/voice_session` | Multi-turn voice dialogue — guides worker through job posting by voice |

---

## Tech Stack

- **FastAPI** — Python async web framework
- **Google Gemini 2.0 Flash** — NLP: job parameter extraction + multi-turn dialogue
- **Groq Whisper large-v3** — Fast, accurate multilingual speech-to-text
- **gTTS** — Google Text-to-Speech for Hindi/Marathi/Telugu/English
- **Python 3.10+**

---

## Quick Start

```bash
# 1. Create virtual environment
python -m venv .venv

# 2. Activate it
# Windows:
.venv\Scripts\activate
# Mac/Linux:
source .venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Set up your API keys
cp .env.example .env
# Edit .env with your Gemini and Groq API keys

# 5. Run the service
python -m uvicorn main:app --reload --port 8000
```

Service runs at: **http://localhost:8000**  
Interactive API docs: **http://localhost:8000/docs**

---

## API Keys Needed

| Key | Get it from |
|-----|-------------|
| `GEMINI_API_KEY` | [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) |
| `GROQ_API_KEY` | [console.groq.com/keys](https://console.groq.com/keys) |

---

## Supported Languages

Hindi (`hi`) · Marathi (`mr`) · Telugu (`te`) · Gujarati (`gu`) · English (`en`)

---

## Example: Job Extraction from Natural Language

**Input** (Hindi):
```
मुझे कल सुबह 10 बजे मुंबई में प्लंबर चाहिए, बजट 500 रुपये
```

**Output** (structured JSON):
```json
{
  "skill": "plumber",
  "urgency": "scheduled",
  "date": "tomorrow",
  "time": "10:00 AM",
  "location": "Mumbai",
  "budget": "500",
  "description": "Plumbing work needed"
}
```

---

## Part of BoloRozgaar

This AI service is the brain behind the full BoloRozgaar app:  
👉 [github.com/Stormy-1/Bolo-Rozgaar](https://github.com/Stormy-1/Bolo-Rozgaar)
