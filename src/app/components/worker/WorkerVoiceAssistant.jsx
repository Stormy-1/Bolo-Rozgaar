import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Mic, X, Loader2 } from 'lucide-react';
import { workerDashboardApi, jobsApi } from '../../../lib/api';

// ---------------------------------------------------------------------------
// WorkerVoiceAssistant — Voice-first interface for workers.
// Reads everything aloud: jobs, earnings, history. Worker responds by voice.
// ---------------------------------------------------------------------------

const AI_URL = import.meta.env.VITE_AI_SERVICE_URL || 'http://localhost:8000';

// ── Cancellable TTS helper ──
let _currentAudio = null;
let _speechAborted = false;

function cancelSpeech() {
    _speechAborted = true;
    if (_currentAudio) {
        _currentAudio.pause();
        _currentAudio.currentTime = 0;
        _currentAudio.src = '';
        _currentAudio = null;
    }
    // Also cancel any browser SpeechSynthesis
    if (window.speechSynthesis) window.speechSynthesis.cancel();
}

async function speak(text, lang) {
    _speechAborted = false;
    try {
        const res = await fetch(`${AI_URL}/api/tts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
            body: JSON.stringify({ text, lang }),
        });
        if (_speechAborted) return; // cancelled while fetching
        const data = await res.json();
        if (!data.audio_b64 || _speechAborted) return;
        return new Promise((resolve) => {
            const audio = new Audio(`data:audio/mp3;base64,${data.audio_b64}`);
            _currentAudio = audio;
            audio.onended = () => { _currentAudio = null; resolve(); };
            audio.onerror = () => { _currentAudio = null; resolve(); };
            audio.play().catch(() => { _currentAudio = null; resolve(); });
        });
    } catch { /* non-fatal */ }
}

// ── STT helper ──
async function transcribe(audioBlob) {
    const fd = new FormData();
    fd.append('audio', audioBlob, 'audio.webm');
    const res = await fetch(`${AI_URL}/api/stt`, {
        method: 'POST',
        headers: { 'ngrok-skip-browser-warning': 'true' },
        body: fd,
    });
    const data = await res.json();
    return String(data.transcript || '').trim();
}

// ── Intent helper ──
async function detectIntent(transcript, lang, context = 'navigation') {
    const res = await fetch(`${AI_URL}/api/worker_intent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
        body: JSON.stringify({ transcript, language: lang, context }),
    });
    return (await res.json()).intent;
}

// ── Audio recorder hook ──
function useRecorder() {
    const recRef = useRef(null);
    const chunks = useRef([]);
    const start = useCallback(async () => {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const rec = new MediaRecorder(stream);
        chunks.current = [];
        rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.current.push(e.data); };
        rec.start();
        recRef.current = rec;
    }, []);
    const stop = useCallback(() => new Promise((resolve) => {
        const rec = recRef.current;
        if (!rec) { resolve(new Blob([], { type: 'audio/webm' })); return; }
        rec.onstop = () => {
            const blob = new Blob(chunks.current, { type: 'audio/webm' });
            rec.stream.getTracks().forEach((t) => t.stop());
            resolve(blob);
        };
        rec.stop();
    }), []);
    return { start, stop };
}

// ── All text messages per language ──
const T = {
    greeting: {
        hi: 'नमस्ते! मैं आपका वॉइस असिस्टेंट हूँ। आप क्या करना चाहते हैं? बोलें: काम सुनें, कमाई, इतिहास, डैशबोर्ड, लीडरबोर्ड, सूचनाएं, या प्रोफाइल।',
        mr: 'नमस्कार! मी तुमचा वॉइस असिस्टंट आहे। तुम्हाला काय करायचे? बोला: काम ऐका, कमाई, इतिहास, डॅशबोर्ड, लीडरबोर्ड, सूचना, किंवा प्रोफाइल.',
        gu: 'કેમ છો! હું તમારો વૉઇસ આસિસ્ટન્ટ છું। તમારે શું કરવું છે? બોલો: કામ સાંભળો, કમાણી, ઇતિહાસ, ડેશબોર્ડ, લીડરબોર્ડ, સૂચના, કે પ્રોફાઇલ.',
        en: 'Hello! I\'m your voice assistant. What would you like to do? Say: jobs, earnings, history, dashboard, leaderboard, notifications, or profile.',
    },
    noJobs: {
        hi: 'अभी कोई काम उपलब्ध नहीं है। बाद में फिर पूछें।',
        mr: 'सध्या कोणतेही काम उपलब्ध नाही. नंतर पुन्हा विचारा.',
        gu: 'અત્યારે કોઈ કામ ઉપલબ્ધ નથી. પછી ફરી પૂછો.',
        en: 'No jobs available right now. Ask again later.',
    },
    jobIntro: {
        hi: (n) => `आपके लिए ${n} काम उपलब्ध हैं। एक-एक करके सुनिए।`,
        mr: (n) => `तुमच्यासाठी ${n} काम उपलब्ध आहेत. एक-एक करून ऐका.`,
        gu: (n) => `તમારા માટે ${n} કામ ઉપલબ્ધ છે. એક-એક કરીને સાંભળો.`,
        en: (n) => `${n} jobs available for you. Let me read them one by one.`,
    },
    jobSummary: {
        hi: (i, loc, budget) => `काम ${i}: ${loc} में, बजट ${budget} रुपये। और सुनना चाहते हैं? हाँ या ना बोलें।`,
        mr: (i, loc, budget) => `काम ${i}: ${loc} मध्ये, बजेट ${budget} रुपये. अजून ऐकायचे? हो किंवा नाही बोला.`,
        gu: (i, loc, budget) => `કામ ${i}: ${loc} માં, બજેટ ${budget} રૂપિયા. વધુ સાંભળવું છે? હા કે ના બોલો.`,
        en: (i, loc, budget) => `Job ${i}: at ${loc}, budget ${budget} rupees. Want to hear more? Say yes or no.`,
    },
    jobFull: {
        hi: (desc, date, time, urgency) => `विवरण: ${desc}। तारीख: ${date}, समय: ${time}। अर्जेंसी: ${urgency}। क्या यह काम स्वीकार करें? हाँ या ना बोलें।`,
        mr: (desc, date, time, urgency) => `वर्णन: ${desc}. तारीख: ${date}, वेळ: ${time}. तातडी: ${urgency}. हे काम स्वीकारायचे? हो किंवा नाही बोला.`,
        gu: (desc, date, time, urgency) => `વર્ણન: ${desc}. તારીખ: ${date}, સમય: ${time}. તાકીદ: ${urgency}. આ કામ સ્વીકારવું? હા કે ના બોલો.`,
        en: (desc, date, time, urgency) => `Description: ${desc}. Date: ${date}, Time: ${time}. Urgency: ${urgency}. Accept this job? Say yes or no.`,
    },
    accepted: {
        hi: 'काम स्वीकार हो गया! अगला काम सुनें।',
        mr: 'काम स्वीकारले! पुढचे काम ऐका.',
        gu: 'કામ સ્વીકારાયું! આગળનું કામ સાંભળો.',
        en: 'Job accepted! Next job.',
    },
    skipping: {
        hi: 'ठीक है, अगला काम सुनिए।',
        mr: 'ठीक आहे, पुढचे काम ऐका.',
        gu: 'ઠીક છે, આગળનું કામ સાંભળો.',
        en: 'Okay, next job.',
    },
    allJobsDone: {
        hi: 'सभी काम सुना दिए। और कुछ जानना है? कमाई, इतिहास, या फिर से काम सुनें?',
        mr: 'सर्व काम ऐकवले. अजून काही जाणायचे? कमाई, इतिहास, किंवा पुन्हा काम ऐका?',
        gu: 'બધા કામ સંભળાવ્યા. બીજું કંઈ જાણવું છે? કમાણી, ઇતિહાસ, કે ફરી કામ સાંભળો?',
        en: 'All jobs read. Anything else? Earnings, history, or listen to jobs again?',
    },
    earnings: {
        hi: (total, count, month) => `इस महीने आपने ${count} काम पूरे किए और कुल ${total} रुपये कमाए। और कुछ जानना है?`,
        mr: (total, count, month) => `या महिन्यात तुम्ही ${count} काम पूर्ण केले आणि एकूण ${total} रुपये कमावले. अजून काही?`,
        gu: (total, count, month) => `આ મહિનામાં તમે ${count} કામ પૂરા કર્યા અને કુલ ${total} રૂપિયા કમાયા. બીજું કંઈ?`,
        en: (total, count, month) => `This month you completed ${count} jobs and earned ${total} rupees total. Anything else?`,
    },
    noEarnings: {
        hi: 'अभी तक कोई कमाई नहीं हुई। काम स्वीकार करके कमाई शुरू करें! और कुछ?',
        mr: 'अजून कमाई नाही. काम स्वीकारून कमाई सुरू करा! अजून काही?',
        gu: 'હજુ સુધી કોઈ કમાણી નથી. કામ સ્વીકારીને કમાણી શરૂ કરો! બીજું કંઈ?',
        en: 'No earnings yet. Accept jobs to start earning! Anything else?',
    },
    history: {
        hi: (count, total) => `आपने कुल ${count} काम पूरे किए हैं और ${total} रुपये कमाए हैं। और कुछ जानना है?`,
        mr: (count, total) => `तुम्ही एकूण ${count} काम पूर्ण केले आणि ${total} रुपये कमावले. अजून काही?`,
        gu: (count, total) => `તમે કુલ ${count} કામ પૂરા કર્યા છે અને ${total} રૂપિયા કમાયા છે. બીજું કંઈ?`,
        en: (count, total) => `You've completed ${count} jobs total and earned ${total} rupees. Anything else?`,
    },
    notUnderstood: {
        hi: 'समझ नहीं आया। कृपया बोलें: काम, कमाई, इतिहास, डैशबोर्ड, लीडरबोर्ड, सूचनाएं, या प्रोफाइल।',
        mr: 'समजले नाही. कृपया बोला: काम, कमाई, इतिहास, डॅशबोर्ड, लीडरबोर्ड, सूचना, किंवा प्रोफाइल.',
        gu: 'સમજાયું નહીં. કૃપા કરી બોલો: કામ, કમાણી, ઇતિહાસ, ડેશબોર્ડ, લીડરબોર્ડ, સૂચના, કે પ્રોફાઇલ.',
        en: 'Didn\'t understand. Please say: jobs, earnings, history, dashboard, leaderboard, notifications, or profile.',
    },
    yesNoOnly: {
        hi: 'कृपया हाँ या ना बोलें।',
        mr: 'कृपया हो किंवा नाही बोला.',
        gu: 'કૃપા કરી હા કે ના બોલો.',
        en: 'Please say yes or no.',
    },
};

// ── Main component ──
export function WorkerVoiceAssistant({ isOpen, onClose, language = 'hi', workerId, professionId }) {
    const navigate = useNavigate();
    const [lang, setLang] = useState(language);
    const [status, setStatus] = useState('');
    const [recording, setRecording] = useState(false);
    const [busy, setBusy] = useState(false);
    const [log, setLog] = useState([]);
    // State machine
    const [mode, setMode] = useState('menu'); // menu | jobs_summary | jobs_full | jobs_accept
    const [jobs, setJobs] = useState([]);
    const [jobIdx, setJobIdx] = useState(0);
    const greeted = useRef(false);
    const endRef = useRef(null);
    const { start, stop } = useRecorder();

    const addMsg = (role, text) => setLog(prev => [...prev, { role, text }]);
    useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [log]);

    // Reset on close
    useEffect(() => {
        if (!isOpen) {
            cancelSpeech();
            greeted.current = false;
            setLog([]);
            setMode('menu');
            setJobs([]);
            setJobIdx(0);
            setStatus('');
            setBusy(false);
        }
    }, [isOpen]);

    // Auto-greet
    useEffect(() => {
        if (!isOpen || greeted.current) return;
        greeted.current = true;
        (async () => {
            setBusy(true);
            const msg = T.greeting[lang] || T.greeting.hi;
            addMsg('AI', msg);
            setStatus('AI बोल रहा है...');
            await speak(msg, lang);
            setBusy(false);
            setStatus('बटन दबाकर बोलें');
        })();
    }, [isOpen, lang]);

    // ── Handle user voice input ──
    const handleMicDown = useCallback(async () => {
        if (busy) return;
        try { await start(); setRecording(true); setStatus('सुन रहा हूँ...'); }
        catch { setStatus('माइक एक्सेस नहीं मिला'); }
    }, [busy, start]);

    const handleMicUp = useCallback(async () => {
        if (!recording) return;
        setRecording(false);
        setBusy(true);
        try {
            const blob = await stop();
            setStatus('समझ रहा हूँ...');
            const text = await transcribe(blob);
            if (!text) { setStatus('सुनाई नहीं दिया, फिर से बोलें'); setBusy(false); return; }
            addMsg('You', text);

            // ── MENU MODE: detect what worker wants ──
            if (mode === 'menu') {
                const intent = await detectIntent(text, lang, 'navigation');

                // Voice-first: read data aloud inside the modal
                if (intent === 'navigate_jobs') {
                    await fetchAndReadJobs();
                } else if (intent === 'navigate_earnings') {
                    await readEarnings();
                } else if (intent === 'navigate_history') {
                    await readHistory();
                }
                // Navigation intents: close modal and go to the page
                else if (intent === 'navigate_dashboard') {
                    const msgs = { hi: 'डैशबोर्ड खोल रहे हैं...', mr: 'डॅशबोर्ड उघडत आहे...', gu: 'ડેશબોર્ડ ખોલી રહ્યા છીએ...', en: 'Opening dashboard...' };
                    addMsg('AI', msgs[lang] || msgs.hi);
                    await speak(msgs[lang] || msgs.hi, lang);
                    onClose(); navigate('/worker');
                } else if (intent === 'navigate_leaderboard') {
                    const msgs = { hi: 'लीडरबोर्ड खोल रहे हैं...', mr: 'लीडरबोर्ड उघडत आहे...', gu: 'લીડરબોર્ડ ખોલી રહ્યા છીએ...', en: 'Opening leaderboard...' };
                    addMsg('AI', msgs[lang] || msgs.hi);
                    await speak(msgs[lang] || msgs.hi, lang);
                    onClose(); navigate('/worker/leaderboard');
                } else if (intent === 'navigate_notifications') {
                    const msgs = { hi: 'सूचनाएं खोल रहे हैं...', mr: 'सूचना उघडत आहे...', gu: 'સૂચનાઓ ખોલી રહ્યા છીએ...', en: 'Opening notifications...' };
                    addMsg('AI', msgs[lang] || msgs.hi);
                    await speak(msgs[lang] || msgs.hi, lang);
                    onClose(); navigate('/worker/notifications');
                } else if (intent === 'navigate_profile') {
                    const msgs = { hi: 'प्रोफाइल खोल रहे हैं...', mr: 'प्रोफाइल उघडत आहे...', gu: 'પ્રોફાઇલ ખોલી રહ્યા છીએ...', en: 'Opening profile...' };
                    addMsg('AI', msgs[lang] || msgs.hi);
                    await speak(msgs[lang] || msgs.hi, lang);
                    onClose(); navigate('/worker/profile');
                } else {
                    const msg = T.notUnderstood[lang] || T.notUnderstood.hi;
                    addMsg('AI', msg);
                    await speak(msg, lang);
                    setBusy(false);
                    setStatus('बटन दबाकर बोलें');
                }
                return;
            }

            // ── JOB READING MODES: yes/no ──
            const yn = await detectIntent(text, lang, 'job_yesno');

            if (mode === 'jobs_summary') {
                if (yn === 'yes') {
                    await readJobFull(jobIdx);
                } else if (yn === 'no') {
                    const msg = T.skipping[lang] || T.skipping.hi;
                    addMsg('AI', msg);
                    await speak(msg, lang);
                    await readNextJobSummary(jobIdx + 1);
                } else {
                    const msg = T.yesNoOnly[lang] || T.yesNoOnly.hi;
                    addMsg('AI', msg);
                    await speak(msg, lang);
                    setBusy(false);
                    setStatus('हाँ या ना बोलें');
                }
            } else if (mode === 'jobs_accept') {
                if (yn === 'yes') {
                    // Accept job
                    try {
                        await workerDashboardApi.acceptJob(jobs[jobIdx]._id, workerId);
                        const msg = T.accepted[lang] || T.accepted.hi;
                        addMsg('AI', '✅ ' + msg);
                        await speak(msg, lang);
                    } catch (err) {
                        addMsg('AI', '❌ Accept failed: ' + err.message);
                    }
                    await readNextJobSummary(jobIdx + 1);
                } else if (yn === 'no') {
                    const msg = T.skipping[lang] || T.skipping.hi;
                    addMsg('AI', msg);
                    await speak(msg, lang);
                    await readNextJobSummary(jobIdx + 1);
                } else {
                    const msg = T.yesNoOnly[lang] || T.yesNoOnly.hi;
                    addMsg('AI', msg);
                    await speak(msg, lang);
                    setBusy(false);
                    setStatus('हाँ या ना बोलें');
                }
            }
        } catch (err) {
            setStatus('Error: ' + err.message);
            setBusy(false);
        }
    }, [recording, stop, lang, mode, jobs, jobIdx, workerId]);

    // ── Fetch available jobs and start reading ──
    const fetchAndReadJobs = async () => {
        setStatus('काम ढूंढ रहे हैं...');
        try {
            const data = professionId
                ? await workerDashboardApi.getAvailableJobs(professionId)
                : [];
            const jobList = Array.isArray(data) ? data : [];
            setJobs(jobList);

            if (jobList.length === 0) {
                const msg = T.noJobs[lang] || T.noJobs.hi;
                addMsg('AI', msg);
                await speak(msg, lang);
                setMode('menu');
                setBusy(false);
                setStatus('बटन दबाकर बोलें');
                return;
            }

            const intro = T.jobIntro[lang]?.(jobList.length) || T.jobIntro.en(jobList.length);
            addMsg('AI', intro);
            await speak(intro, lang);
            await readNextJobSummary(0, jobList);
        } catch (err) {
            addMsg('AI', 'Error: ' + err.message);
            setBusy(false);
        }
    };

    // ── Read job summary by index ──
    const readNextJobSummary = async (idx, jobList) => {
        const list = jobList || jobs;
        if (idx >= list.length) {
            const msg = T.allJobsDone[lang] || T.allJobsDone.hi;
            addMsg('AI', msg);
            await speak(msg, lang);
            setMode('menu');
            setBusy(false);
            setStatus('बटन दबाकर बोलें');
            return;
        }
        setJobIdx(idx);
        setMode('jobs_summary');
        const job = list[idx];
        const loc = job.location?.address || job.location || 'Unknown';
        const budget = job.total_amount || job.budget_estimate || '—';
        const msg = T.jobSummary[lang]?.(idx + 1, loc, budget) || T.jobSummary.en(idx + 1, loc, budget);
        addMsg('AI', `📋 ${msg}`);
        await speak(msg, lang);
        setBusy(false);
        setStatus('हाँ या ना बोलें');
    };

    // ── Read full job details ──
    const readJobFull = async (idx) => {
        setMode('jobs_accept');
        const job = jobs[idx];
        const desc = job.description || job.issue_description || 'No description';
        const date = job.schedule?.date || job.preferred_date || 'Flexible';
        const time = job.schedule?.time || job.preferred_time || 'Flexible';
        const urgency = job.priority || job.urgency || 'Normal';
        const msg = T.jobFull[lang]?.(desc, date, time, urgency) || T.jobFull.en(desc, date, time, urgency);
        addMsg('AI', msg);
        await speak(msg, lang);
        setBusy(false);
        setStatus('स्वीकार करें? हाँ या ना');
    };

    // ── Read earnings ──
    const readEarnings = async () => {
        setStatus('कमाई देख रहे हैं...');
        try {
            if (workerId) {
                const data = await workerDashboardApi.getDashboard(workerId);
                const earnings = data?.earnings_this_month || data?.total_earnings || 0;
                const count = data?.jobs_completed_this_month || data?.total_jobs || 0;
                if (count > 0) {
                    const msg = T.earnings[lang]?.(earnings, count) || T.earnings.en(earnings, count);
                    addMsg('AI', `💰 ${msg}`);
                    await speak(msg, lang);
                } else {
                    const msg = T.noEarnings[lang] || T.noEarnings.hi;
                    addMsg('AI', msg);
                    await speak(msg, lang);
                }
            } else {
                const msg = T.noEarnings[lang] || T.noEarnings.hi;
                addMsg('AI', msg);
                await speak(msg, lang);
            }
        } catch {
            const msg = T.noEarnings[lang] || T.noEarnings.hi;
            addMsg('AI', msg);
            await speak(msg, lang);
        }
        setMode('menu');
        setBusy(false);
        setStatus('बटन दबाकर बोलें');
    };

    // ── Read history ──
    const readHistory = async () => {
        setStatus('इतिहास देख रहे हैं...');
        try {
            if (workerId) {
                const data = await jobsApi.getByWorker(workerId);
                const completed = (Array.isArray(data) ? data : []).filter(j => j.job_status === 'completed');
                const total = completed.reduce((s, j) => s + (j.total_amount || 0), 0);
                const msg = T.history[lang]?.(completed.length, total) || T.history.en(completed.length, total);
                addMsg('AI', `📜 ${msg}`);
                await speak(msg, lang);
            } else {
                addMsg('AI', T.noEarnings[lang] || T.noEarnings.hi);
                await speak(T.noEarnings[lang] || T.noEarnings.hi, lang);
            }
        } catch {
            addMsg('AI', T.notUnderstood[lang] || T.notUnderstood.hi);
        }
        setMode('menu');
        setBusy(false);
        setStatus('बटन दबाकर बोलें');
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
            style={{ background: 'rgba(0,0,0,0.7)' }}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
                style={{ background: '#0F172A', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>

                {/* Header */}
                <div className="px-5 py-4" style={{ background: 'linear-gradient(135deg, #7C3AED, #6D28D9)' }}>
                    <div className="flex items-center justify-between mb-3">
                        <div className="font-bold text-white text-sm">🎙 AI Voice Assistant</div>
                        <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/10"><X className="w-5 h-5" style={{ color: '#C4B5FD' }} /></button>
                    </div>
                    {/* Language pills */}
                    <div className="flex items-center gap-1.5">
                        <span className="text-xs" style={{ color: '#A78BFA' }}>भाषा:</span>
                        {[{ c: 'hi', l: 'हिंदी' }, { c: 'mr', l: 'मराठी' }, { c: 'gu', l: 'ગુજ.' }, { c: 'en', l: 'EN' }].map(({ c, l }) => (
                            <button key={c}
                                onClick={() => { cancelSpeech(); setBusy(false); setLang(c); greeted.current = false; setLog([]); setMode('menu'); }}
                                className="px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-all"
                                style={{
                                    background: lang === c ? '#8B5CF6' : 'transparent',
                                    color: lang === c ? 'white' : '#A78BFA',
                                    borderColor: lang === c ? '#8B5CF6' : '#4C1D95',
                                }}>{l}</button>
                        ))}
                    </div>
                </div>

                {/* Mode indicator */}
                <div className="px-5 py-2 flex items-center gap-2" style={{ background: '#1E293B', borderBottom: '1px solid #334155' }}>
                    <div className="w-2 h-2 rounded-full animate-pulse" style={{
                        background: mode === 'menu' ? '#8B5CF6' : mode.startsWith('jobs') ? '#F59E0B' : '#10B981',
                    }} />
                    <span className="text-xs font-medium" style={{ color: '#94A3B8' }}>
                        {mode === 'menu' ? 'Main Menu' : mode === 'jobs_summary' ? `Job ${jobIdx + 1}/${jobs.length} — Summary` : mode === 'jobs_accept' ? `Job ${jobIdx + 1}/${jobs.length} — Accept?` : 'Listening...'}
                    </span>
                </div>

                {/* Chat log */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 text-sm" style={{ minHeight: 0 }}>
                    {log.length === 0 && <p className="text-center py-8" style={{ color: '#475569' }}>Starting...</p>}
                    {log.map((m, i) => (
                        <div key={i} className={m.role === 'You' ? 'flex justify-end' : 'flex justify-start'}>
                            <div className="px-3 py-2 rounded-xl max-w-xs"
                                style={{
                                    background: m.role === 'You' ? 'linear-gradient(135deg, #8B5CF6, #7C3AED)' : '#1E293B',
                                    color: m.role === 'You' ? 'white' : '#E2E8F0',
                                    border: m.role === 'AI' ? '1px solid #334155' : 'none',
                                }}>
                                <strong className="text-xs opacity-60">{m.role}: </strong>{m.text}
                            </div>
                        </div>
                    ))}
                    <div ref={endRef} />
                </div>

                {/* Mic button */}
                <div className="flex flex-col items-center gap-3 px-5 py-5" style={{ borderTop: '1px solid #1E293B' }}>
                    <button
                        onMouseDown={handleMicDown}
                        onMouseUp={handleMicUp}
                        onTouchStart={(e) => { e.preventDefault(); handleMicDown(); }}
                        onTouchEnd={(e) => { e.preventDefault(); handleMicUp(); }}
                        disabled={busy}
                        className="w-20 h-20 rounded-full font-bold transition-all select-none"
                        style={{
                            background: recording ? '#DC2626' : busy ? '#334155' : 'linear-gradient(135deg, #8B5CF6, #7C3AED)',
                            color: 'white',
                            transform: recording ? 'scale(1.15)' : 'scale(1)',
                            opacity: busy && !recording ? 0.5 : 1,
                            boxShadow: recording ? '0 0 30px rgba(220,38,38,0.6)' : '0 4px 20px rgba(139,92,246,0.4)',
                        }}>
                        {recording ? '🔴' : busy ? <Loader2 className="w-7 h-7 animate-spin mx-auto" /> : <Mic className="w-7 h-7 mx-auto" />}
                    </button>
                    <p className="text-xs text-center" style={{ color: '#A78BFA', minHeight: '1.2rem' }}>{status}</p>
                </div>
            </div>
        </div>
    );
}
