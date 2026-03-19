import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router';
import { Globe } from 'lucide-react';
import { LanguageContext } from '../context/LanguageContext';
import { languages, languageLabels } from '../utils/translations';

export function RoleSelectionPopup() {
    const [visible, setVisible] = useState(false);
    const [animating, setAnimating] = useState(false);
    const navigate = useNavigate();
    const { lang, setLang } = useContext(LanguageContext);

    useEffect(() => {
        const timer = setTimeout(() => {
            setVisible(true);
            requestAnimationFrame(() => setAnimating(true));
        }, 300);
        return () => clearTimeout(timer);
    }, []);

    const handleSelect = (role) => {
        setAnimating(false);
        setTimeout(() => {
            setVisible(false);
            if (role === 'worker') {
                navigate('/worker-onboarding');
            }
        }, 250);
    };

    const titles = {
        en: 'How do you want to use KaamSetu?',
        hi: 'आप KaamSetu कैसे उपयोग करना चाहते हैं?',
        mr: 'तुम्ही KaamSetu कसे वापरू इच्छिता?',
        te: 'మీరు KaamSetu ఎలా ఉపయోగించాలనుకుంటున్నారు?',
    };
    const subtitles = {
        en: 'You can always change later',
        hi: 'आप बाद में बदल सकते हैं',
        mr: 'तुम्ही नंतर बदलू शकता',
        te: 'మీరు తరువాత మార్చవచ్చు',
    };
    const clientLabels = {
        en: ['I need a service', 'Find & hire skilled workers nearby'],
        hi: ['मुझे सेवा चाहिए', 'पास के कुशल कर्मचारी खोजें और बुक करें'],
        mr: ['मला सेवा हवी आहे', 'जवळील कुशल कामगार शोधा आणि बुक करा'],
        te: ['నాకు సేవ కావాలి', 'సమీపంలో నైపుణ్యం కల కార్మికులను కనుగొనండి'],
    };
    const workerLabels = {
        en: ['I provide services', 'Register as a worker & get jobs'],
        hi: ['मैं सेवा देता हूं', 'कर्मचारी के रूप में रजिस्टर करें और काम पाएं'],
        mr: ['मी सेवा देतो', 'कामगार म्हणून नोंदणी करा आणि काम मिळवा'],
        te: ['నేను సేవలు అందిస్తాను', 'కార్మికుడిగా నమోదు చేసి పనులు పొందండి'],
    };

    if (!visible) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center px-4"
            style={{
                background: animating ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0)',
                backdropFilter: animating ? 'blur(6px)' : 'blur(0px)',
                transition: 'all 0.35s ease',
            }}
        >
            <div
                className="relative w-full rounded-2xl shadow-2xl overflow-hidden"
                style={{
                    maxWidth: '420px',
                    maxHeight: '50vh',
                    overflowY: 'auto',
                    background: 'white',
                    opacity: animating ? 1 : 0,
                    transform: animating ? 'translateY(0) scale(1)' : 'translateY(24px) scale(0.97)',
                    transition: 'all 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
            >
                {/* Accent bar */}
                <div
                    style={{
                        height: '4px',
                        background: 'linear-gradient(90deg, #F97316, #EA580C)',
                    }}
                />

                <div className="p-6 sm:p-8">
                    {/* Language selector */}
                    <div className="flex justify-center mb-4">
                        <div
                            className="inline-flex items-center gap-1 rounded-full border px-1 py-1"
                            style={{ borderColor: '#E5E7EB', background: '#F9FAFB' }}
                        >
                            <Globe className="w-3.5 h-3.5 ml-2" style={{ color: '#9CA3AF' }} />
                            {languages.map((l) => (
                                <button
                                    key={l}
                                    onClick={() => setLang(l)}
                                    className="px-3 py-1 rounded-full text-xs font-semibold transition-all"
                                    style={{
                                        background: lang === l ? '#F97316' : 'transparent',
                                        color: lang === l ? 'white' : '#6B7280',
                                    }}
                                >
                                    {languageLabels[l]}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Title */}
                    <div className="text-center mb-5">
                        <h2
                            style={{
                                color: '#1E3A5F',
                                fontWeight: 800,
                                fontSize: 'clamp(1.05rem, 3vw, 1.3rem)',
                                lineHeight: 1.3,
                            }}
                        >
                            {titles[lang] || titles.en}
                        </h2>
                        <p
                            className="mt-1.5"
                            style={{ color: '#6B7280', fontSize: '0.85rem' }}
                        >
                            {subtitles[lang] || subtitles.en}
                        </p>
                    </div>

                    {/* Options */}
                    <div className="flex flex-col gap-3">
                        {/* Client */}
                        <button
                            onClick={() => handleSelect('client')}
                            className="group flex items-center gap-4 w-full rounded-xl p-4 border-2 text-left transition-all hover:shadow-lg hover:-translate-y-0.5"
                            style={{
                                borderColor: '#FED7AA',
                                background: '#FFF7ED',
                            }}
                        >
                            <div className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 text-3xl transition-transform group-hover:scale-110">
                                👤
                            </div>
                            <div>
                                <div style={{ fontWeight: 700, color: '#1E3A5F', fontSize: '1rem' }}>
                                    {(clientLabels[lang] || clientLabels.en)[0]}
                                </div>
                                <div style={{ color: '#6B7280', fontSize: '0.8rem', marginTop: '2px' }}>
                                    {(clientLabels[lang] || clientLabels.en)[1]}
                                </div>
                            </div>
                        </button>

                        {/* Worker */}
                        <button
                            onClick={() => handleSelect('worker')}
                            className="group flex items-center gap-4 w-full rounded-xl p-4 border-2 text-left transition-all hover:shadow-lg hover:-translate-y-0.5"
                            style={{
                                borderColor: '#BFDBFE',
                                background: '#EFF6FF',
                            }}
                        >
                            <div className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 text-3xl transition-transform group-hover:scale-110">
                                👷
                            </div>
                            <div>
                                <div style={{ fontWeight: 700, color: '#1E3A5F', fontSize: '1rem' }}>
                                    {(workerLabels[lang] || workerLabels.en)[0]}
                                </div>
                                <div style={{ color: '#6B7280', fontSize: '0.8rem', marginTop: '2px' }}>
                                    {(workerLabels[lang] || workerLabels.en)[1]}
                                </div>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
