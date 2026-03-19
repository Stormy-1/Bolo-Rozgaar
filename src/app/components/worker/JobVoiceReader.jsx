import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Mic, X, Loader2, Volume2 } from 'lucide-react';

// ---------------------------------------------------------------------------
// JobVoiceReader — Reads available jobs one-by-one via TTS, accept/skip by voice
// ---------------------------------------------------------------------------

const AI_SERVICE_URL =
    import.meta.env.VITE_AI_SERVICE_URL || 'http://localhost:8000';

const MSGS = {
    noJobs: {
        hi: 'अभी कोई काम उपलब्ध नहीं है। बाद में फिर देखें।',
        mr: 'सध्या कोणतेही काम उपलब्ध नाही। नंतर पुन्हा पहा।',
        gu: 'અત્યારે કોઈ કામ ઉપલબ્ધ નથી। પછી ફરી જુઓ.',
        en: 'No jobs available right now. Check back later.',
    },
    readJob: {
        hi: (loc, budget) => `${loc} में काम है, बजट ${budget} रुपये। सुनना चाहते हैं?`,
        mr: (loc, budget) => `${loc} मध्ये काम आहे, बजेट ${budget} रुपये. ऐकायचे आहे का?`,
        gu: (loc, budget) => `${loc} માં કામ છે, બજેટ ${budget} રૂપિયા. સાંભળવું છે?`,
        en: (loc, budget) => `Job at ${loc}, budget ${budget} rupees. Want to hear more?`,
    },
    readFull: {
        hi: (desc, date, time, urgency) => `विवरण: ${desc}। तारीख: ${date}, समय: ${time}। अर्जेंसी: ${urgency}। क्या आप यह काम स्वीकार करना चाहते हैं?`,
        mr: (desc, date, time, urgency) => `वर्णन: ${desc}. तारीख: ${date}, वेळ: ${time}. तातडी: ${urgency}. हे काम स्वीकारायचे आहे का?`,
        gu: (desc, date, time, urgency) => `વર્ણન: ${desc}. તારીખ: ${date}, સમય: ${time}. તાકીદ: ${urgency}. આ કામ સ્વીકારવું છે?`,
        en: (desc, date, time, urgency) => `Description: ${desc}. Date: ${date}, Time: ${time}. Urgency: ${urgency}. Do you want to accept this job?`,
    },
    accepted: {
        hi: 'काम स्वीकार हो गया! अगला काम सुनें।',
        mr: 'काम स्वीकारले! पुढचे काम ऐका।',
        gu: 'કામ સ્વીકારાયું! આગળનું કામ સાંભળો.',
        en: 'Job accepted! Listening to next job.',
    },
    skipping: {
        hi: 'ठीक है, अगला काम सुनिए।',
        mr: 'ठीक आहे, पुढचे काम ऐका.',
        gu: 'ઠીક છે, આગળનું કામ સાંભળો.',
        en: 'Okay, next job.',
    },
    allDone: {
        hi: 'सभी काम पढ़ लिए गए। और काम बाद में आ सकते हैं।',
        mr: 'सर्व काम वाचले. अजून काम नंतर येऊ शकतात.',
        gu: 'બધા કામ વાંચી લીધા. વધુ કામ પછી આવી શકે.',
        en: 'All jobs read. More may come later.',
    },
    notUnderstood: {
        hi: 'समझ नहीं आया। हाँ या ना बोलें।',
        mr: 'समजले नाही. हो किंवा नाही बोला.',
        gu: 'સમજાયું નહીં. હા કે ના બોલો.',
        en: "Didn't understand. Say yes or no.",
    },
};

// TTS helper
async function speakText(text, lang) {
    try {
        const res = await fetch(`${AI_SERVICE_URL}/api/tts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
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
    } catch { /* non-fatal */ }
}

// Audio recorder hook
function useAudioRecorder() {
    const mediaRecorderRef = useRef(null);
    const chunksRef = useRef([]);
    const startRecording = useCallback(async () => {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        chunksRef.current = [];
        recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
        recorder.start();
        mediaRecorderRef.current = recorder;
    }, []);
    const stopRecording = useCallback(() => {
        return new Promise((resolve) => {
            const recorder = mediaRecorderRef.current;
            if (!recorder) { resolve(new Blob([], { type: 'audio/webm' })); return; }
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

// Get yes/no from voice
async function getVoiceYesNo(audioBlob, lang) {
    // STT
    const fd = new FormData();
    fd.append('audio', audioBlob, 'audio.webm');
    const sttRes = await fetch(`${AI_SERVICE_URL}/api/stt`, {
        method: 'POST',
        headers: { 'ngrok-skip-browser-warning': 'true' },
        body: fd,
    });
    const sttData = await sttRes.json();
    const transcript = String(sttData.transcript || '').trim();
    if (!transcript) return { intent: 'unknown', transcript: '' };

    // Intent
    const intentRes = await fetch(`${AI_SERVICE_URL}/api/worker_intent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
        body: JSON.stringify({ transcript, language: lang, context: 'job_yesno' }),
    });
    const intentData = await intentRes.json();
    return { intent: intentData.intent, transcript };
}


// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export function JobVoiceReader({ isOpen, onClose, jobs = [], language = 'hi', onAcceptJob, highlightJobId }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [phase, setPhase] = useState('idle'); // idle | reading_summary | waiting_interest | reading_full | waiting_accept | accepting
    const [status, setStatus] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const [isBusy, setIsBusy] = useState(false);
    const [chatLog, setChatLog] = useState([]);
    const chatEndRef = useRef(null);
    const hasStarted = useRef(false);
    const { startRecording, stopRecording } = useAudioRecorder();

    useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatLog]);

    // Reset on close
    useEffect(() => {
        if (!isOpen) {
            hasStarted.current = false;
            setCurrentIndex(0);
            setPhase('idle');
            setChatLog([]);
            setStatus('');
        }
    }, [isOpen]);

    // Auto-start reading when opened
    useEffect(() => {
        if (!isOpen || hasStarted.current) return;
        hasStarted.current = true;

        const start = async () => {
            setIsBusy(true);
            if (!jobs || jobs.length === 0) {
                const msg = MSGS.noJobs[language] || MSGS.noJobs.hi;
                setChatLog([{ role: 'AI', text: msg }]);
                await speakText(msg, language);
                setIsBusy(false);
                return;
            }
            // Read first job summary
            await readJobSummary(0);
        };
        start();
    }, [isOpen, jobs, language]);

    const readJobSummary = async (index) => {
        if (index >= jobs.length) {
            const msg = MSGS.allDone[language] || MSGS.allDone.hi;
            setChatLog(prev => [...prev, { role: 'AI', text: msg }]);
            setStatus('');
            await speakText(msg, language);
            setIsBusy(false);
            setPhase('idle');
            return;
        }

        setIsBusy(true);
        setCurrentIndex(index);
        setPhase('reading_summary');

        const job = jobs[index];
        const loc = job.location?.address || job.location || 'Unknown';
        const budget = job.total_amount || job.budget_estimate || '—';
        const msg = MSGS.readJob[language]?.(loc, budget) || MSGS.readJob.en(loc, budget);

        setChatLog(prev => [...prev, { role: 'AI', text: `📋 Job ${index + 1}/${jobs.length}: ${msg}` }]);
        if (highlightJobId) highlightJobId(job._id);

        setStatus('AI is speaking...');
        await speakText(msg, language);
        setPhase('waiting_interest');
        setIsBusy(false);
        setStatus('Hold and say Yes or No');
    };

    const readJobFull = async (index) => {
        setIsBusy(true);
        setPhase('reading_full');
        const job = jobs[index];
        const desc = job.description || job.issue_description || 'No description';
        const date = job.schedule?.date || job.preferred_date || 'Flexible';
        const time = job.schedule?.time || job.preferred_time || 'Flexible';
        const urgency = job.priority || job.urgency || 'Normal';

        const msg = MSGS.readFull[language]?.(desc, date, time, urgency) || MSGS.readFull.en(desc, date, time, urgency);
        setChatLog(prev => [...prev, { role: 'AI', text: msg }]);
        setStatus('AI is speaking...');
        await speakText(msg, language);
        setPhase('waiting_accept');
        setIsBusy(false);
        setStatus('Hold and say Yes or No');
    };

    // Mic handlers
    const handleMicPress = useCallback(async () => {
        if (isBusy) return;
        try { await startRecording(); setIsRecording(true); setStatus('Listening...'); }
        catch { setStatus('Microphone access denied.'); }
    }, [isBusy, startRecording]);

    const handleMicRelease = useCallback(async () => {
        if (!isRecording) return;
        setIsRecording(false);
        setIsBusy(true);

        try {
            const audioBlob = await stopRecording();
            setStatus('Transcribing...');
            const { intent, transcript } = await getVoiceYesNo(audioBlob, language);

            if (transcript) setChatLog(prev => [...prev, { role: 'User', text: transcript }]);

            if (phase === 'waiting_interest') {
                if (intent === 'yes') {
                    await readJobFull(currentIndex);
                } else if (intent === 'no') {
                    const msg = MSGS.skipping[language] || MSGS.skipping.hi;
                    setChatLog(prev => [...prev, { role: 'AI', text: msg }]);
                    await speakText(msg, language);
                    await readJobSummary(currentIndex + 1);
                } else {
                    const msg = MSGS.notUnderstood[language] || MSGS.notUnderstood.hi;
                    setChatLog(prev => [...prev, { role: 'AI', text: msg }]);
                    await speakText(msg, language);
                    setIsBusy(false);
                    setStatus('Hold and say Yes or No');
                }
            } else if (phase === 'waiting_accept') {
                if (intent === 'yes') {
                    setPhase('accepting');
                    if (onAcceptJob) {
                        await onAcceptJob(jobs[currentIndex]._id);
                    }
                    const msg = MSGS.accepted[language] || MSGS.accepted.hi;
                    setChatLog(prev => [...prev, { role: 'AI', text: '✅ ' + msg }]);
                    await speakText(msg, language);
                    await readJobSummary(currentIndex + 1);
                } else if (intent === 'no') {
                    const msg = MSGS.skipping[language] || MSGS.skipping.hi;
                    setChatLog(prev => [...prev, { role: 'AI', text: msg }]);
                    await speakText(msg, language);
                    await readJobSummary(currentIndex + 1);
                } else {
                    const msg = MSGS.notUnderstood[language] || MSGS.notUnderstood.hi;
                    setChatLog(prev => [...prev, { role: 'AI', text: msg }]);
                    await speakText(msg, language);
                    setIsBusy(false);
                    setStatus('Hold and say Yes or No');
                }
            }
        } catch (err) {
            setStatus(`Error: ${err.message}`);
            setIsBusy(false);
        }
    }, [isRecording, stopRecording, language, phase, currentIndex, jobs, onAcceptJob]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
            style={{ background: 'rgba(0,0,0,0.6)' }}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div
                className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
                style={{ background: '#0F172A', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}
            >
                {/* Header */}
                <div className="px-5 py-4" style={{ background: 'linear-gradient(135deg, #059669, #047857)' }}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Volume2 className="w-5 h-5 text-white" />
                            <div className="font-bold text-white text-sm">🎧 Job Reader</div>
                            <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.2)', color: 'white' }}>
                                {currentIndex + 1}/{jobs.length}
                            </span>
                        </div>
                        <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/10 transition-all">
                            <X className="w-5 h-5" style={{ color: '#A7F3D0' }} />
                        </button>
                    </div>
                </div>

                {/* Progress pills */}
                <div className="px-5 pt-3 flex gap-1 flex-wrap">
                    {jobs.map((_j, i) => (
                        <div key={i} className="h-1.5 rounded-full flex-1 transition-all"
                            style={{
                                background: i < currentIndex ? '#16A34A' : i === currentIndex ? '#F59E0B' : '#334155',
                                minWidth: '12px',
                            }} />
                    ))}
                </div>

                {/* Chat log */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 font-mono text-xs" style={{ minHeight: 0 }}>
                    {chatLog.map((msg, i) => (
                        <div key={i} className={msg.role === 'User' ? 'flex justify-end' : 'flex justify-start'}>
                            <div className="px-3 py-2 rounded-xl max-w-xs"
                                style={{
                                    background: msg.role === 'User' ? 'linear-gradient(135deg, #059669, #047857)' : '#1E293B',
                                    color: msg.role === 'User' ? 'white' : '#E2E8F0',
                                    border: msg.role === 'AI' ? '1px solid #334155' : 'none',
                                }}>
                                <strong className="text-xs opacity-70">{msg.role}: </strong>{msg.text}
                            </div>
                        </div>
                    ))}
                    <div ref={chatEndRef} />
                </div>

                {/* Mic */}
                <div className="flex flex-col items-center gap-3 px-5 py-5"
                    style={{ background: '#0F172A', borderTop: '1px solid #1E293B' }}>
                    <button
                        onMouseDown={handleMicPress}
                        onMouseUp={handleMicRelease}
                        onTouchStart={(e) => { e.preventDefault(); handleMicPress(); }}
                        onTouchEnd={(e) => { e.preventDefault(); handleMicRelease(); }}
                        disabled={isBusy || phase === 'idle'}
                        className="w-20 h-20 rounded-full font-bold transition-all select-none"
                        style={{
                            background: isRecording ? '#DC2626'
                                : isBusy ? '#334155'
                                    : 'linear-gradient(135deg, #059669, #047857)',
                            color: 'white',
                            transform: isRecording ? 'scale(1.1)' : 'scale(1)',
                            opacity: (isBusy || phase === 'idle') && !isRecording ? 0.5 : 1,
                        }}
                    >
                        {isRecording ? '🔴' : isBusy ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : <Mic className="w-6 h-6 mx-auto" />}
                    </button>
                    <p className="text-xs text-center" style={{ color: '#6EE7B7', minHeight: '1rem' }}>{status}</p>
                </div>
            </div>
        </div>
    );
}
