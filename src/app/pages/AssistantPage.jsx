import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router";
import { apiRequest } from "../../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { VoiceJobModal } from "../components/voice/VoiceJobModal";
import {
  Send,
  Sparkles,
  Mic,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  CheckCircle,
} from "lucide-react";

const AI_SERVICE_URL = import.meta.env.VITE_AI_SERVICE_URL || "http://localhost:8000";

const QUICK_PROMPTS = [
  { text: "Mujhe kal plumber chahiye, pipe leak ho raha hai", label: "🔧 Plumber Hindi" },
  { text: "Bijli ka kaam karna hai, switchboard sparking kar raha hai", label: "⚡ Electrician" },
  { text: "I need a carpenter to fix my door today", label: "🪚 Carpenter English" },
  { text: "मला आज सफाई कामगार हवा", label: "🧹 Cleaner Marathi" },
  { text: "నాకు ప్లంబర్ కావాలి అర్జెంట్‌గా", label: "💧 Plumber Telugu" },
  { text: "AC repair karna hai, gas fill karo", label: "🛠️ Technician" },
];

export function AssistantPage() {
  const navigate = useNavigate();
  const { accessToken, profile } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [processing, setProcessing] = useState(false);
  const [showQuick, setShowQuick] = useState(true);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const bottomRef = useRef(null);

  // ── Multi-turn text session state (mirrors voice session) ──
  const [textCollectedParams, setTextCollectedParams] = useState({});
  const [textIsConfirmation, setTextIsConfirmation] = useState(false);
  const [textLang, setTextLang] = useState("hi");

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, processing]);

  // Load chat history if logged in
  useEffect(() => {
    if (!accessToken) return;
    apiRequest("/ai/chat/history", {}, accessToken)
      .then((data) => {
        if (data.history?.length > 0) {
          const msgs = data.history.slice(-10).map((h) => ({
            id: `h_${Math.random()}`,
            role: h.role,
            content: h.content,
            timestamp: new Date(h.timestamp),
          }));
          setMessages(msgs);
          setShowQuick(false);
        }
      })
      .catch(() => { });
  }, [accessToken]);

  // ── MULTI-TURN text chat via /api/voice_session ──
  const handleSend = async (text = input) => {
    if (!text.trim() || processing) return;

    const userMsg = { id: Date.now().toString(), role: "user", content: text.trim(), timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setShowQuick(false);
    setProcessing(true);

    try {
      const res = await fetch(`${AI_SERVICE_URL}/api/voice_session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: text.trim(),
          collected_params: textCollectedParams,
          language: textLang,
          is_confirmation: textIsConfirmation,
        }),
      });
      const data = await res.json();

      // Merge collected params
      const merged = {
        ...textCollectedParams,
        ...Object.fromEntries(
          Object.entries(data.collected_params || {}).filter(([, v]) => v != null)
        ),
      };
      setTextCollectedParams(merged);

      if (data.job_confirmed) {
        const qp = new URLSearchParams();
        if (merged.job_type) qp.set("skill", merged.job_type);
        if (merged.location) qp.set("location", merged.location);
        if (merged.date) qp.set("date", merged.date);
        if (merged.time) qp.set("time", merged.time);
        if (merged.budget) qp.set("budget", String(merged.budget).replace(/[^0-9]/g, ""));
        if (merged.description) qp.set("desc", merged.description.slice(0, 100));
        if (merged.urgency) qp.set("urgency", merged.urgency);
        setMessages((prev) => [...prev, {
          id: (Date.now() + 1).toString(), role: "assistant",
          content: data.next_question || "Job post ho gayi! 🎉 Redirecting...", timestamp: new Date(),
        }]);
        setTextCollectedParams({});
        setTextIsConfirmation(false);
        setTimeout(() => navigate(`/create-job?${qp}`), 1500);
        return;
      }

      if (data.is_complete && !textIsConfirmation) {
        setTextIsConfirmation(true);
        setMessages((prev) => [...prev, {
          id: (Date.now() + 1).toString(), role: "assistant",
          content: data.next_question,
          result: {
            intent: "POST_JOB",
            skill: merged.job_type,
            location: merged.location,
            budget: merged.budget ? `₹${merged.budget}` : null,
            preferred_date: merged.date,
            preferred_time: merged.time,
            issue_description: merged.description,
            urgency: merged.urgency,
            confidence_score: 0.95,
            language_detected: textLang,
            is_emergency: merged.urgency === "emergency",
            _raw: merged,
          },
          timestamp: new Date(),
        }]);
      } else {
        if (!data.is_complete && textIsConfirmation) setTextIsConfirmation(false);
        setMessages((prev) => [...prev, {
          id: (Date.now() + 1).toString(), role: "assistant",
          content: data.next_question, timestamp: new Date(),
        }]);
      }
    } catch {
      setMessages((prev) => [...prev, {
        id: (Date.now() + 1).toString(), role: "assistant",
        content: "Sorry, I had trouble processing that. Please try again.", timestamp: new Date(),
      }]);
    } finally {
      setProcessing(false);
    }
  };

  // ── Voice modal ──
  const openVoiceModal = () => setVoiceModalOpen(true);

  const handleVoiceComplete = (params) => {
    setVoiceModalOpen(false);
    setShowQuick(false);
    const result = {
      intent: "POST_JOB",
      skill: params.job_type,
      location: params.location,
      budget: params.budget ? `₹${params.budget}` : null,
      preferred_date: params.date,
      preferred_time: params.time,
      issue_description: params.description,
      urgency: params.urgency,
      confidence_score: 0.97,
      language_detected: "hi",
      is_emergency: params.urgency === "emergency",
      _raw: params,
    };
    setMessages((prev) => [...prev, {
      id: Date.now().toString(), role: "assistant",
      content: `✅ Voice job collected! Review the details below and click "Post This Job" to confirm.`,
      result,
      timestamp: new Date(),
    }]);
  };

  const handlePostJob = (result) => {
    if (!profile) {
      navigate(`/login?redirect=${encodeURIComponent("/create-job")}`);
      return;
    }
    const raw = result._raw || {};
    const qp = new URLSearchParams();
    if (raw.job_type || result.skill) qp.set("skill", raw.job_type || result.skill);
    if (raw.location || result.location) qp.set("location", raw.location || result.location);
    if (raw.date || result.preferred_date) qp.set("date", raw.date || result.preferred_date);
    if (raw.time || result.preferred_time) qp.set("time", raw.time || result.preferred_time);
    if (raw.budget || result.budget) qp.set("budget", String(raw.budget || result.budget).replace(/[^0-9]/g, ""));
    if (raw.description || result.issue_description) qp.set("desc", (raw.description || result.issue_description || "").slice(0, 100));
    if (raw.urgency || result.urgency) qp.set("urgency", raw.urgency || result.urgency);
    navigate(`/create-job?${qp}`);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 h-screen flex flex-col" style={{ maxHeight: "calc(100vh - 80px)" }}>

      {/* Header */}
      <div className="rounded-2xl p-4 mb-4 flex items-center gap-3" style={{ background: "linear-gradient(135deg, #1E3A5F, #2D5499)" }}>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "linear-gradient(135deg, #F97316, #EA580C)" }}>
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="font-bold text-white">BoloRozgaar AI Assistant</div>
          <div className="text-xs" style={{ color: "#94A3B8" }}>Type in Hindi, Marathi, Telugu or English — I understand all!</div>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs" style={{ color: "#94A3B8" }}>Live</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1">
        {messages.length === 0 && (
          <div className="text-center py-8">
            <div className="text-5xl mb-3">🤖</div>
            <h3 className="font-bold text-lg mb-2" style={{ color: "#1E3A5F" }}>Namaste! मैं BoloRozgaar AI हूं</h3>
            <p className="text-sm" style={{ color: "#6B7280", maxWidth: "400px", margin: "0 auto" }}>
              Tell me what work you need in <strong>any language</strong>. I'll collect details and help you post the job!
            </p>
          </div>
        )}

        {showQuick && (
          <div>
            <p className="text-xs font-semibold mb-2" style={{ color: "#9CA3AF" }}>💡 Try these examples:</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((p, i) => (
                <button key={i} onClick={() => handleSend(p.text)}
                  className="px-3 py-1.5 rounded-xl border text-xs transition-all hover:shadow-sm"
                  style={{ background: "#FFF7ED", borderColor: "#FED7AA", color: "#EA580C", fontWeight: 500 }}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id}>
            {msg.role === "user" && (
              <div className="flex justify-end">
                <div className="max-w-sm rounded-2xl rounded-tr-sm px-4 py-3"
                  style={{ background: "linear-gradient(135deg, #F97316, #EA580C)", color: "white" }}>
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                  <p className="text-xs opacity-70 mt-1 text-right">
                    {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            )}
            {msg.role === "assistant" && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: "linear-gradient(135deg, #1E3A5F, #2D5499)" }}>
                    <Sparkles className="w-3.5 h-3.5 text-white" />
                  </div>
                  <span className="text-xs" style={{ color: "#9CA3AF" }}>BoloRozgaar AI</span>
                </div>
                {msg.content && (
                  <div className="rounded-2xl rounded-tl-sm px-4 py-3 max-w-md"
                    style={{ background: "white", border: "1px solid #E5E7EB" }}>
                    <p className="text-sm leading-relaxed" style={{ color: "#374151" }}>{msg.content}</p>
                  </div>
                )}
                {msg.result && msg.result.intent !== "UNKNOWN" && (
                  <ResultCard result={msg.result} onPostJob={handlePostJob} />
                )}
              </div>
            )}
          </div>
        ))}

        {processing && (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #1E3A5F, #2D5499)" }}>
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="px-4 py-3 rounded-2xl rounded-tl-sm" style={{ background: "white", border: "1px solid #E5E7EB" }}>
              <div className="flex items-center gap-1">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="w-2 h-2 rounded-full"
                    style={{ background: "#F97316", animation: `bounce 0.8s ${i * 0.15}s infinite alternate` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="rounded-2xl border p-3" style={{ background: "white", borderColor: "#FED7AA" }}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          placeholder="Type in any language... e.g. 'Mujhe kal plumber chahiye'"
          rows={2}
          className="w-full resize-none outline-none text-sm"
          style={{ color: "#1F2937", lineHeight: 1.5, background: "transparent" }}
        />
        <div className="flex items-center justify-between mt-2">
          <div className="flex flex-col gap-1.5">
            {/* Language selector */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs" style={{ color: "#94A3B8" }}>Chat in:</span>
              {[{ code: "hi", label: "हिंदी" }, { code: "mr", label: "मराठी" }, { code: "gu", label: "ગુજ." }, { code: "en", label: "EN" }].map(({ code, label }) => (
                <button key={code}
                  onClick={() => { setTextLang(code); setTextCollectedParams({}); setTextIsConfirmation(false); }}
                  className="px-2.5 py-0.5 rounded-full text-xs font-medium border transition-all"
                  style={{
                    background: textLang === code ? "#F97316" : "transparent",
                    color: textLang === code ? "white" : "#64748B",
                    borderColor: textLang === code ? "#F97316" : "#E2E8F0",
                  }}>{label}</button>
              ))}
            </div>
            {/* Clear button */}
            {messages.length > 0 && (
              <button onClick={() => { setMessages([]); setShowQuick(true); setInput(""); setTextCollectedParams({}); setTextIsConfirmation(false); }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs border transition-all hover:bg-gray-50 w-fit"
                style={{ borderColor: "#E5E7EB", color: "#9CA3AF" }}>
                <RotateCcw className="w-3 h-3" /> Clear
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button onClick={openVoiceModal}
              className="p-2 rounded-xl border transition-all hover:bg-orange-50"
              style={{ borderColor: "#F97316", color: "#F97316" }}
              title="Voice job posting (Groq Whisper + AI)">
              <Mic className="w-5 h-5" />
            </button>
            <button onClick={() => handleSend()} disabled={!input.trim() || processing}
              className="px-4 py-2 rounded-xl text-white font-semibold text-sm transition-all hover:opacity-90 disabled:opacity-40 flex items-center gap-1.5"
              style={{ background: "linear-gradient(135deg, #F97316, #EA580C)" }}>
              <Send className="w-4 h-4" /> Send
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes bounce {
          0% { transform: translateY(0); opacity: 0.4; }
          100% { transform: translateY(-4px); opacity: 1; }
        }
      `}</style>

      <VoiceJobModal
        isOpen={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        onComplete={handleVoiceComplete}
        language={profile?.language || "hi"}
      />
    </div>
  );
}

function ResultCard({ result, onPostJob }) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="rounded-2xl border overflow-hidden max-w-md"
      style={{ background: result.is_emergency ? "#FEF2F2" : "white", borderColor: result.is_emergency ? "#FCA5A5" : "#E5E7EB" }}>

      {result.is_emergency && (
        <div className="px-4 py-2 flex items-center gap-2" style={{ background: "#DC2626" }}>
          <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
          <span className="text-white font-bold text-sm">🚨 EMERGENCY DETECTED</span>
        </div>
      )}

      <button className="w-full flex items-center justify-between px-4 py-2.5" style={{ background: "#1E3A5F" }}
        onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4" style={{ color: "#F97316" }} />
          <span className="text-sm font-semibold text-white">AI Analysis</span>
          <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: "#F0FDF4", color: "#16A34A" }}>
            {Math.round((result.confidence_score || 0.9) * 100)}% confident
          </span>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-white/60" /> : <ChevronDown className="w-4 h-4 text-white/60" />}
      </button>

      {expanded && (
        <div className="p-4 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {result.skill && <InfoChip icon="🔧" label="Service" value={result.skill} />}
            <InfoChip icon={result.is_emergency ? "🚨" : "⚡"} label="Urgency" value={result.urgency || "normal"} />
            {(result.location) && <InfoChip icon="📍" label="Location" value={result.location} />}
            {result.budget && <InfoChip icon="💰" label="Budget" value={result.budget} />}
            {result.preferred_date && <InfoChip icon="📅" label="Date" value={result.preferred_date} />}
            {result.preferred_time && <InfoChip icon="🕐" label="Time" value={result.preferred_time} />}
            {result.issue_description && <InfoChip icon="🔩" label="Issue" value={result.issue_description} />}
          </div>
          <div className="flex items-center justify-between mt-1">
            <span className="text-xs px-2 py-1 rounded-lg" style={{ background: "#F1F5F9", color: "#475569" }}>
              🌐 {result.language_detected}
            </span>
            <span className="text-xs px-2 py-1 rounded-lg" style={{ background: "#EFF6FF", color: "#2563EB" }}>
              {result.intent}
            </span>
          </div>
          {result.intent === "POST_JOB" && (
            <button onClick={() => onPostJob(result)}
              className="w-full mt-2 py-2.5 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 transition-all hover:opacity-90"
              style={{ background: "linear-gradient(135deg, #16A34A, #15803D)" }}>
              <CheckCircle className="w-4 h-4" /> Post This Job →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function InfoChip({ icon, label, value }) {
  return (
    <div className="flex items-center gap-2 p-2 rounded-xl" style={{ background: "#F8FAFC" }}>
      <span className="text-sm">{icon}</span>
      <div>
        <div className="text-xs" style={{ color: "#9CA3AF" }}>{label}</div>
        <div className="text-xs font-semibold capitalize" style={{ color: "#374151" }}>{value}</div>
      </div>
    </div>
  );
}