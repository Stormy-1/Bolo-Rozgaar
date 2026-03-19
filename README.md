# 🎙️ BoloRozgaar — Rozgaar, bas bolkar.

> India's AI-first blue-collar job marketplace. Workers find jobs and navigate the entire app **by voice** in Hindi, Marathi, Telugu, and English.

![BoloRozgaar](src/assets/Logo.png)

---

## ✨ Features

- 🎤 **Voice-first worker interface** — speak to find jobs, check earnings, and navigate
- 🤖 **AI job posting** — type or speak in your language; AI extracts all job details
- 🌐 **Multilingual** — Hindi, Marathi, Telugu, Gujarati, English
- 💳 **Razorpay payments** — integrated payment flow with demo mode fallback
- 📍 **Location-based matching** — GPS-powered worker discovery
- 🔔 **Real-time notifications** — Socket.IO powered live updates
- 🏆 **Leaderboard** — gamified worker ranking system
- 🚨 **SOS Emergency** — instant emergency job dispatch

---

## 🏗️ Architecture

```
BoloRozgaar/
├── src/                  # React frontend (Vite)
├── backend/              # Node.js + Express + MongoDB API
├── ai-service/           # Python FastAPI (Gemini + Groq Whisper)
└── supabase/             # Supabase edge functions (optional)
```

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version |
|------|---------|
| Node.js | v18+ |
| Python | v3.10+ |
| MongoDB Atlas | Free tier works |
| npm | v9+ |

---

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/BoloRozgaar.git
cd BoloRozgaar
```

---

### 2. Frontend Setup

```bash
# Install dependencies
npm install

# Start dev server
npm run dev
```

Frontend runs at: **https://localhost:5173**

---

### 3. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create your .env file (copy from example)
cp .env.example .env
# → Fill in your values in backend/.env

# Start server
npm start
```

Backend runs at: **http://localhost:5000**

#### Seed the database (optional)
```bash
node seed.js
```

---

### 4. AI Service Setup

```bash
cd ai-service

# Create virtual environment
python -m venv .venv

# Activate it
# Windows:
.venv\Scripts\activate
# Mac/Linux:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create your .env file
cp .env.example .env
# → Fill in your API keys in ai-service/.env

# Start AI service
python -m uvicorn main:app --reload --port 8000
```

AI service runs at: **http://localhost:8000**

---

## 🔑 Environment Variables

### `backend/.env`

```env
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/Worker_platform
JWT_SECRET=your_super_secret_jwt_key
PORT=5000
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_secret
```

### `ai-service/.env`

```env
GEMINI_API_KEY=your_google_gemini_api_key
GROQ_API_KEY=your_groq_api_key
```

#### Where to get keys:
| Key | Link |
|-----|------|
| `GEMINI_API_KEY` | [aistudio.google.com](https://aistudio.google.com/app/apikey) |
| `GROQ_API_KEY` | [console.groq.com](https://console.groq.com/keys) |
| `RAZORPAY_KEY_ID/SECRET` | [dashboard.razorpay.com](https://dashboard.razorpay.com/app/keys) |
| `MONGO_URI` | [cloud.mongodb.com](https://cloud.mongodb.com) |

---

## 👥 User Roles

| Role | Default Login | Access |
|------|--------------|--------|
| **Client** | Register → select "I Need a Worker" | Post jobs, hire workers, pay |
| **Worker** | Register → select "I Want Work" | Find & accept jobs, voice assistant |
| **Admin** | seed.js creates admin user | Full access |

---

## 🤖 AI Features

| Feature | Tech |
|---------|------|
| Multilingual NLP job parsing | Google Gemini 2.0 |
| Speech-to-Text (STT) | Groq Whisper large-v3 |
| Text-to-Speech (TTS) | gTTS / Web Speech API |
| Worker voice navigation | Keyword intent detection |
| Multi-turn voice job posting | Gemini stateful dialogue |

---

## 🛠️ Tech Stack

**Frontend:** React 18, Vite, React Router, Lucide Icons, Leaflet Maps, Socket.IO Client  
**Backend:** Node.js, Express, MongoDB, Mongoose, JWT, Razorpay, Socket.IO  
**AI Service:** Python, FastAPI, Google Gemini, Groq Whisper, gTTS  

---

## 📁 Project Structure

```
src/
├── app/
│   ├── components/       # Shared components (Layout, LandingPage, etc.)
│   ├── context/          # React contexts (Auth, Language, Toast)
│   ├── pages/            # Route pages (Browse, CreateJob, ClientPortal, etc.)
│   └── utils/            # translations.js, helpers
├── assets/               # Logo.png and static assets
└── lib/
    └── api.js            # API client

backend/
├── models/               # Mongoose schemas (Job, Worker, Customer, etc.)
├── routes/               # Express routes (jobs, workers, payments, etc.)
├── middleware/           # auth.js JWT verification
└── server.js             # Entry point

ai-service/
├── main.py               # FastAPI app with all AI endpoints
└── requirements.txt      # Python dependencies
```

---

## 🌐 API Endpoints

### Backend (port 5000)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| GET  | `/api/jobs` | List all jobs |
| POST | `/api/jobs` | Create job |
| GET  | `/api/workers` | Browse workers |
| POST | `/api/payments/create-order` | Initiate Razorpay payment |

### AI Service (port 8000)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/process_text` | NLP job extraction from text |
| POST | `/api/stt` | Speech-to-text (Whisper) |
| POST | `/api/tts` | Text-to-speech |
| POST | `/api/worker_intent` | Voice intent detection |
| POST | `/api/voice_session` | Multi-turn voice dialogue |

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

MIT License — feel free to use, modify, and distribute.

---

*Built with ❤️ for India's blue-collar workforce — BoloRozgaar, Rozgaar bas bolkar.*