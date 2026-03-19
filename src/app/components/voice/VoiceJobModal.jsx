import React, { useState, useRef, useCallback, useEffect } from 'react';
import { X, Mic, Loader2 } from 'lucide-react';

// ---------------------------------------------------------------------------
// VoiceJobModal — Reusable multi-turn voice job posting session
// ---------------------------------------------------------------------------
// Props:
//   isOpen      — show/hide modal
//   onClose     — called when user dismisses
//   onComplete  — called with collectedParams when job is voice-confirmed
//   language    — 'hi' | 'mr' | 'gu' | 'en'  (default 'hi')
//
// Talks to the loc8w1-ai-service backend:
//   POST /api/stt           — Groq Whisper transcription
//   POST /api/voice_session — Gemini multi-turn param extraction
//   POST /api/tts           — gTTS text-to-speech
// ---------------------------------------------------------------------------

const AI_SERVICE_URL =
    import.meta.env.VITE_AI_SERVICE_URL || 'http://localhost:8000';

const REQUIRED_PARAMS = ['job_type', 'location', 'date', 'time', 'budget', 'description', 'urgency'];

const PARAM_LABELS = {
    job_type: 'Service',
    location: 'Location',
    date: 'Date',
    time: 'Time',
    budget: 'Budget',
    description: 'Details',
    urgency: 'Urgency',
};

const GREETINGS = {
    hi: 'नमस्ते! आपको कौन सी सेवा चाहिए?',
    mr: 'नमस्कार! तुम्हाला कोणती सेवा पाहिजे?',
    gu: 'કેમ છો! તમારે કઈ સેવા જોઈએ છે?',
    en: 'Hello! What kind of work do you need help with?',
};

// ---------------------------------------------------------------------------
// Helper: play TTS audio from backend
// ---------------------------------------------------------------------------
async function speakText(text, lang) {
    try {
        const res = await fetch(`${AI_SERVICE_URL}/api/tts`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'ngrok-skip-browser-warning': 'true',
            },
            body: JSON.stringify({ text, lang }),
        });
        const data = await res.json();
        if (!data.audio_b64) return;
        return new Promise((resolve) => {
            const audio = new Audio(`data:audio/mp3;base64,${data.audio_b64}`);
            audio.onended = () => resolve();
            audio.onerror = () => resolve();
            audio.play().catch(() => resolve());
        });
    } catch {
        // TTS failure is non-fatal — the text still shows in chat
    }
}

// ---------------------------------------------------------------------------
// Helper hook: microphone recorder
// ---------------------------------------------------------------------------
function useAudioRecorder() {
    const mediaRecorderRef = useRef(null);
    const chunksRef = useRef([]);

    const startRecording = useCallback(async () => {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        chunksRef.current = [];
        recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunksRef.current.push(e.data);
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
    }, []);

    const stopRecording = useCallback(() => {
        return new Promise((resolve) => {
            const recorder = mediaRecorderRef.current;
            if (!recorder) {
                resolve(new Blob([], { type: 'audio/webm' }));
                return;
            }
            recorder.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                recorder.stream.getTracks().forEach((t) => t.stop());
                resolve(blob);
            };
            recorder.stop();
        });
    }, []);

    return { startRecording, stopRecording };
}

// ---------------------------------------------------------------------------
// Main modal component
// ---------------------------------------------------------------------------
export function VoiceJobModal({ isOpen, onClose, onComplete, language = 'hi' }) {
    const [chatLog, setChatLog] = useState([]);
    const [collectedParams, setCollectedParams] = useState({});
    const [isConfirmationStep, setIsConfirmationStep] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [isBusy, setIsBusy] = useState(false);
    const [sessionStarted, setSessionStarted] = useState(false);
    const [status, setStatus] = useState('');
    const [selectedLang, setSelectedLang] = useState(language);
    const chatEndRef = useRef(null);
    const hasGreeted = useRef(false);

    const { startRecording, stopRecording } = useAudioRecorder();

    // Auto-scroll
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatLog]);

    // Reset on open/close
    useEffect(() => {
        if (!isOpen) {
            hasGreeted.current = false;
            setSessionStarted(false);
            setChatLog([]);
            setCollectedParams({});
            setIsConfirmationStep(false);
            setStatus('');
        }
    }, [isOpen]);

    // ── Greeting triggered by "Tap to Start" button ──
    const handleStart = useCallback(async () => {
        if (hasGreeted.current) return;
        hasGreeted.current = true;
        setSessionStarted(true);
        setIsBusy(true);
        setStatus('AI is speaking...');
        const greeting = GREETINGS[selectedLang] || GREETINGS.hi;
        setChatLog([{ role: 'AI', text: greeting }]);
        await speakText(greeting, selectedLang);
        setIsBusy(false);
        setStatus('Hold the button and speak.');
    }, [selectedLang]);

    // ── Mic press / release ──
    const handleMicPress = useCallback(async () => {
        if (isBusy) return;
        try {
            await startRecording();
            setIsRecording(true);
            setStatus('Listening...');
        } catch {
            setStatus('Microphone access denied. Please allow mic in browser settings.');
        }
    }, [isBusy, startRecording]);

    const handleMicRelease = useCallback(async () => {
        if (!isRecording) return;
        setIsRecording(false);
        setIsBusy(true);

        try {
            const audioBlob = await stopRecording();

            // 1. STT
            setStatus('Transcribing...');
            const formData = new FormData();
            formData.append('audio', audioBlob, 'audio.webm');
            const sttRes = await fetch(`${AI_SERVICE_URL}/api/stt`, {
                method: 'POST',
                headers: { 'ngrok-skip-browser-warning': 'true' },
                body: formData,
            });
            if (!sttRes.ok) throw new Error(`STT failed (${sttRes.status})`);
            const sttData = await sttRes.json();
            const userText = String(sttData.transcript || '').trim();
            if (!userText) {
                setStatus("Couldn't understand. Please try again.");
                setIsBusy(false);
                return;
            }
            setChatLog((prev) => [...prev, { role: 'User', text: userText }]);

            // 2. Voice session (multi-turn brain)
            setStatus('Thinking...');
            const sessionRes = await fetch(`${AI_SERVICE_URL}/api/voice_session`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'ngrok-skip-browser-warning': 'true',
                },
                body: JSON.stringify({
                    transcript: userText,
                    collected_params: collectedParams,
                    language: selectedLang,
                    is_confirmation: isConfirmationStep,
                }),
            });
            if (!sessionRes.ok) {
                const detail = await sessionRes.text();
                throw new Error(`Session error (${sessionRes.status}): ${detail}`);
            }
            const sessionData = await sessionRes.json();
            setCollectedParams(sessionData.collected_params);

            const aiReply = sessionData.next_question || '';
            setChatLog((prev) => [...prev, { role: 'AI', text: aiReply }]);

            if (sessionData.job_confirmed) {
                setStatus('Job confirmed! ✅');
                await speakText(aiReply, language);
                onComplete(sessionData.collected_params);
                onClose();
                return;
            }

            if (sessionData.is_complete && !isConfirmationStep) {
                setIsConfirmationStep(true);
            }

            // 3. TTS
            setStatus('AI is speaking...');
            await speakText(aiReply, selectedLang);
            setStatus('Hold the button and speak.');
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            setStatus(`Error: ${msg}`);
            setChatLog((prev) => [...prev, { role: 'System', text: `Error: ${msg}` }]);
        } finally {
            setIsBusy(false);
        }
    }, [isRecording, collectedParams, selectedLang, isConfirmationStep, stopRecording, onComplete, onClose]);

    if (!isOpen) return null;

    const filledCount = REQUIRED_PARAMS.filter((p) => collectedParams[p]).length;
    const progressPct = Math.round((filledCount / REQUIRED_PARAMS.length) * 100);

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            style={{ background: 'rgba(0,0,0,0.6)' }}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div
                className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
                style={{ background: '#0F172A', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
            >
                {/* Header */}
                <div className="px-5 py-4" style={{ background: '#1E293B' }}>
                    <div className="flex items-center justify-between mb-3">
                        <div className="font-bold text-white text-sm">🎙 Voice Job Posting</div>
                        <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/10 transition-all">
                            <X className="w-5 h-5" style={{ color: '#94A3B8' }} />
                        </button>
                    </div>
                    {/* Language selector */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs" style={{ color: '#64748B' }}>Language:</span>
                        {[{ code: 'hi', label: 'हिंदी' }, { code: 'mr', label: 'मराठी' }, { code: 'gu', label: 'ગુજ.' }, { code: 'en', label: 'EN' }].map(({ code, label }) => (
                            <button key={code}
                                onClick={() => {
                                    setSelectedLang(code);
                                    // Reset session so AI re-greets in new language
                                    hasGreeted.current = false;
                                    setSessionStarted(false);
                                    setChatLog([]);
                                    setCollectedParams({});
                                    setIsConfirmationStep(false);
                                    setStatus('');
                                }}
                                className="px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-all"
                                style={{
                                    background: selectedLang === code ? '#F97316' : 'transparent',
                                    color: selectedLang === code ? 'white' : '#64748B',
                                    borderColor: selectedLang === code ? '#F97316' : '#334155',
                                }}>{label}</button>
                        ))}
                    </div>
                </div>

                {/* Progress */}
                <div className="px-5 pt-4">
                    <div className="flex justify-between text-xs mb-1" style={{ color: '#64748B' }}>
                        <span>Parameters collected</span>
                        <span>{filledCount}/{REQUIRED_PARAMS.length}</span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#1E293B' }}>
                        <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${progressPct}%`, background: 'linear-gradient(90deg, #F97316, #EA580C)' }}
                        />
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                        {REQUIRED_PARAMS.map((p) => (
                            <span
                                key={p}
                                className="px-2 py-0.5 rounded-full text-xs border"
                                style={{
                                    background: collectedParams[p] ? 'rgba(22,163,74,0.15)' : 'rgba(255,255,255,0.04)',
                                    borderColor: collectedParams[p] ? '#16A34A' : '#334155',
                                    color: collectedParams[p] ? '#4ADE80' : '#64748B',
                                }}
                            >
                                {PARAM_LABELS[p]}: {collectedParams[p] ?? '—'}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Chat log */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 font-mono text-xs" style={{ minHeight: 0 }}>
                    {chatLog.length === 0 && (
                        <p className="text-center py-6" style={{ color: '#475569' }}>
                            Tap the button below to start speaking
                        </p>
                    )}
                    {chatLog.map((msg, i) => (
                        <div
                            key={i}
                            className={msg.role === 'User' ? 'flex justify-end' : 'flex justify-start'}
                        >
                            <div
                                className="px-3 py-2 rounded-xl max-w-xs"
                                style={{
                                    background: msg.role === 'User'
                                        ? 'linear-gradient(135deg, #F97316, #EA580C)'
                                        : msg.role === 'AI'
                                            ? '#1E293B'
                                            : '#450A0A',
                                    color: msg.role === 'User' ? 'white' : msg.role === 'AI' ? '#E2E8F0' : '#FCA5A5',
                                    border: msg.role === 'AI' ? '1px solid #334155' : 'none',
                                }}
                            >
                                <strong className="text-xs opacity-70">{msg.role}: </strong>{msg.text}
                            </div>
                        </div>
                    ))}
                    <div ref={chatEndRef} />
                </div>

                {/* Mic / Start */}
                <div
                    className="flex flex-col items-center gap-3 px-5 py-5"
                    style={{ background: '#0F172A', borderTop: '1px solid #1E293B' }}
                >
                    {!sessionStarted ? (
                        <button
                            onClick={handleStart}
                            className="w-20 h-20 rounded-full text-sm font-bold transition-all animate-pulse"
                            style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)', color: 'white' }}
                        >
                            🔊 Start
                        </button>
                    ) : (
                        <button
                            onMouseDown={handleMicPress}
                            onMouseUp={handleMicRelease}
                            onTouchStart={(e) => { e.preventDefault(); handleMicPress(); }}
                            onTouchEnd={(e) => { e.preventDefault(); handleMicRelease(); }}
                            disabled={isBusy}
                            className="w-20 h-20 rounded-full font-bold transition-all select-none"
                            style={{
                                background: isRecording
                                    ? '#DC2626'
                                    : isBusy
                                        ? '#334155'
                                        : 'linear-gradient(135deg, #2563EB, #1D4ED8)',
                                color: 'white',
                                transform: isRecording ? 'scale(1.1)' : 'scale(1)',
                                opacity: isBusy && !isRecording ? 0.5 : 1,
                            }}
                        >
                            {isRecording ? '🔴' : isBusy ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : <Mic className="w-6 h-6 mx-auto" />}
                        </button>
                    )}
                    <p className="text-xs text-center" style={{ color: '#64748B', minHeight: '1rem' }}>{status}</p>
                </div>
            </div>
        </div>
    );
}
