import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { t } from '../utils/translations';
import { WORKERS } from '../data/mockData';
import { WorkerCard } from './WorkerCard';
import { AIChat } from './AIChat';
import { useAuth } from '../context/AuthContext';
import { getUser } from '../../lib/api';
import {
  ArrowRight, Shield, Clock, Star, Users, MapPin, Zap,
  CheckCircle, ChevronRight, Phone
} from
  'lucide-react';



const HERO_PHRASES = [
  { text: 'अपने पास कुशल कर्मचारी खोजें', lang: 'हिंदी' },
  { text: 'तुमच्या जवळ कुशल कामगार शोधा', lang: 'मराठी' },
  { text: 'మీ దగ్గర नైपुण्यं గల కార్మికులు', lang: 'తెలుగు' },
  { text: 'Find Skilled Workers Near You', lang: 'English' }];


const SERVICES = [
  { id: 'plumber', icon: '🔧', color: '#2563EB', bg: '#DBEAFE', name: 'Plumber', nameHi: 'प्लंबर' },
  { id: 'electrician', icon: '⚡', color: '#D97706', bg: '#FEF3C7', name: 'Electrician', nameHi: 'इलेक्ट्रीशियन' },
  { id: 'carpenter', icon: '🪚', color: '#92400E', bg: '#FEF9C3', name: 'Carpenter', nameHi: 'बढ़ई' },
  { id: 'painter', icon: '🎨', color: '#7C3AED', bg: '#EDE9FE', name: 'Painter', nameHi: 'पेंटर' },
  { id: 'mechanic', icon: '🔩', color: '#475569', bg: '#F1F5F9', name: 'Mechanic', nameHi: 'मैकेनिक' },
  { id: 'cleaner', icon: '🧹', color: '#059669', bg: '#D1FAE5', name: 'Cleaner', nameHi: 'सफाईकर्मी' },
  { id: 'technician', icon: '🛠️', color: '#0891B2', bg: '#CFFAFE', name: 'Technician', nameHi: 'तकनीशियन' },
  { id: 'other', icon: '👷', color: '#6B7280', bg: '#F3F4F6', name: 'Other', nameHi: 'अन्य' }];


const STATS = [
  { value: '50,000+', labelKey: 'statsWorkersLabel', icon: Users, color: '#F97316' },
  { value: '200+', labelKey: 'statsCitiesLabel', icon: MapPin, color: '#2563EB' },
  { value: '1M+', labelKey: 'statsJobsLabel', icon: CheckCircle, color: '#16A34A' },
  { value: '4.8★', labelKey: 'statsRatingLabel', icon: Star, color: '#D97706' }];


export function LandingPage({ lang }) {
  const tr = t[lang];
  const navigate = useNavigate();
  const { profile: supabaseProfile } = useAuth();
  const profile = supabaseProfile || getUser();

  // Features built from translations
  const FEATURES = [
    { icon: Zap, title: tr.feature1Title || 'Instant Matching', desc: tr.feature1Desc || 'AI-powered matching in seconds.', color: '#F97316' },
    { icon: Shield, title: tr.feature2Title || 'Verified Workers', desc: tr.feature2Desc || 'All workers are ID-verified.', color: '#2563EB' },
    { icon: Clock, title: tr.feature3Title || '24/7 Emergency', desc: tr.feature3Desc || 'Emergency jobs dispatched within minutes.', color: '#DC2626' },
    { icon: Star, title: tr.feature4Title || 'Rated & Reviewed', desc: tr.feature4Desc || 'Real ratings from real customers.', color: '#D97706' },
  ];

  const [heroIdx, setHeroIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setHeroIdx((i) => (i + 1) % HERO_PHRASES.length);
        setVisible(true);
      }, 400);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const featuredWorkers = WORKERS.filter((w) => w.rating >= 4.8).slice(0, 3);

  return (
    <div>
      {/* ===== HERO ===== */}
      <section
        className="relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #1E3A5F 0%, #2D5499 50%, #1A2F5A 100%)',
          minHeight: '90vh'
        }}>

        {/* Decorative circles */}
        <div
          className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-10"
          style={{ background: '#F97316', transform: 'translate(30%, -30%)' }} />

        <div
          className="absolute bottom-0 left-0 w-72 h-72 rounded-full opacity-10"
          style={{ background: '#F59E0B', transform: 'translate(-30%, 30%)' }} />


        <div className="relative max-w-7xl mx-auto px-4 py-16 lg:py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left: Hero text */}
            <div>
              {/* Badge */}
              <div
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6"
                style={{ background: 'rgba(249,115,22,0.2)', border: '1px solid rgba(249,115,22,0.4)' }}>

                <div className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
                <span style={{ color: '#FDBA74', fontSize: '0.8rem', fontWeight: 600 }}>
                  India's #1 Blue-Collar Job Marketplace
                </span>
              </div>

              {/* Dynamic headline */}
              <div style={{ minHeight: '80px' }}>
                <h1
                  style={{
                    color: 'white',
                    fontSize: 'clamp(1.6rem, 3.5vw, 2.8rem)',
                    fontWeight: 800,
                    lineHeight: 1.2,
                    opacity: visible ? 1 : 0,
                    transform: visible ? 'translateY(0)' : 'translateY(8px)',
                    transition: 'all 0.4s ease'
                  }}>

                  {HERO_PHRASES[heroIdx].text}
                </h1>
              </div>

              <div className="flex gap-1.5 mt-2 mb-4">
                {HERO_PHRASES.map((_, i) =>
                  <div
                    key={i}
                    className="rounded-full transition-all"
                    style={{
                      width: i === heroIdx ? '20px' : '6px',
                      height: '6px',
                      background: i === heroIdx ? '#F97316' : 'rgba(255,255,255,0.3)'
                    }} />

                )}
              </div>

              <p style={{ color: '#94A3B8', fontSize: '1rem', lineHeight: 1.7, maxWidth: '480px', marginBottom: '2rem' }}>
                {tr.heroSubtitle}
              </p>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => {
                    if (!profile) navigate('/signup'); else
                      if (profile.role === 'WORKER' || profile.role === 'worker') navigate('/worker'); else
                        navigate('/create-job');
                  }}
                  className="flex items-center gap-2 px-6 py-3.5 rounded-xl text-white transition-all hover:opacity-90 hover:shadow-lg hover:shadow-orange-500/30"
                  style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)', fontWeight: 700 }}>

                  {tr.heroBtn1}
                  <ArrowRight className="w-4 h-4" />
                </button>
                {/* Hide 'Find Work' button for logged-in clients */}
                {!(profile && (profile.role === 'CLIENT' || profile.role === 'customer')) &&
                  <button
                    onClick={() => {
                      if (!profile) navigate('/signup'); else
                        navigate('/worker');
                    }}
                    className="flex items-center gap-2 px-6 py-3.5 rounded-xl border transition-all hover:bg-white hover:text-blue-900"
                    style={{ borderColor: 'rgba(255,255,255,0.3)', color: 'white', fontWeight: 600 }}>

                    {tr.heroBtn2}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                }
              </div>

              <div className="flex flex-wrap gap-6 mt-8">
                {[
                  { value: '50K+', labelKey: 'miniWorkers' },
                  { value: '200+', labelKey: 'miniCities' },
                  { value: '4.8★', labelKey: 'miniRating' }].
                  map((s) =>
                    <div key={s.labelKey}>
                      <div style={{ color: '#F97316', fontWeight: 800, fontSize: '1.3rem' }}>{s.value}</div>
                      <div style={{ color: '#94A3B8', fontSize: '0.75rem' }}>{tr[s.labelKey] || s.labelKey}</div>
                    </div>
                  )}
              </div>
            </div>

            {/* Right: AI Chat Demo */}
            <div>
              <div
                className="rounded-2xl overflow-hidden shadow-2xl"
                style={{ background: '#FFF7ED', border: '1px solid #FED7AA' }}>

                <div
                  className="px-4 py-3 flex items-center gap-3 border-b"
                  style={{ background: 'white', borderColor: '#FED7AA' }}>

                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full" style={{ background: '#FE5F57' }} />
                    <div className="w-3 h-3 rounded-full" style={{ background: '#FEBC2E' }} />
                    <div className="w-3 h-3 rounded-full" style={{ background: '#28C840' }} />
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4" style={{ color: '#F97316' }} />
                    <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#374151' }}>
                      BoloRozgaar AI — Multilingual Job Posting
                    </span>
                  </div>
                </div>
                <AIChat lang={lang} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== STATS BAR ===== */}
      <section className="border-y" style={{ background: 'white', borderColor: '#FED7AA' }}>
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {STATS.map((stat) =>
              <div key={stat.labelKey} className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: `${stat.color}15` }}>

                  <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.2rem', color: '#111827' }}>{stat.value}</div>
                  <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>{tr[stat.labelKey]}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===== SERVICES ===== */}
      <section className="py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <h2 style={{ color: '#1E3A5F', fontWeight: 800, marginBottom: '8px' }}>{tr.servicesTitle}</h2>
            <p style={{ color: '#6B7280' }}>{tr.servicesSubtitle || 'One platform for all your home & work service needs'}</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {SERVICES.map((service) =>
              <button
                key={service.id}
                onClick={() => {
                  if (!profile) navigate(`/login?redirect=${encodeURIComponent(`/create-job?skill=${service.id}`)}`); else
                    navigate(`/create-job?skill=${service.id}`);
                }}
                className="group rounded-2xl p-5 flex flex-col items-center gap-3 border transition-all hover:shadow-lg hover:-translate-y-1"
                style={{
                  background: 'white',
                  borderColor: '#FED7AA'
                }}>

                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl transition-all group-hover:scale-110"
                  style={{ background: service.bg }}>

                  {service.icon}
                </div>
                <div className="text-center">
                  <div style={{ fontWeight: 700, color: '#111827', fontSize: '0.95rem' }}>{service.name}</div>
                  <div style={{ color: '#6B7280', fontSize: '0.78rem' }}>{service.nameHi}</div>
                </div>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ===== HOW IT WORKS — only shown to logged-out visitors ===== */}
      {!profile &&
        <section className="py-16 px-4" style={{ background: 'white' }}>
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12">
              <h2 style={{ color: '#1E3A5F', fontWeight: 800 }}>{tr.howTitle}</h2>
            </div>
            <div className="grid md:grid-cols-2 gap-8">
              {/* Client flow */}
              <div
                className="rounded-2xl p-6 border"
                style={{ background: '#FFF7ED', borderColor: '#FED7AA' }}>

                <div
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6"
                  style={{ background: '#F97316', color: 'white', fontWeight: 600, fontSize: '0.82rem' }}>

                  👤 {tr.clientLabel}
                </div>
                <div className="space-y-4">
                  {[
                    { step: '1', title: tr.clientStep1Title, desc: tr.clientStep1Desc, icon: '📝' },
                    { step: '2', title: tr.clientStep2Title, desc: tr.clientStep2Desc, icon: '🤖' },
                    { step: '3', title: tr.clientStep3Title, desc: tr.clientStep3Desc, icon: '✅' }].
                    map((item, i) =>
                      <div key={i} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div
                            className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-base"
                            style={{ background: '#F97316', color: 'white', fontWeight: 800 }}>

                            {item.step}
                          </div>
                          {i < 2 && <div className="w-0.5 h-full mt-1" style={{ background: '#FED7AA' }} />}
                        </div>
                        <div className="pb-4">
                          <div style={{ fontWeight: 700, color: '#111827' }}>
                            {item.icon} {item.title}
                          </div>
                          <div style={{ color: '#6B7280', fontSize: '0.875rem', marginTop: '2px' }}>{item.desc}</div>
                        </div>
                      </div>
                    )}
                </div>
                <button
                  onClick={() => navigate('/signup')}
                  className="w-full py-3 rounded-xl text-white transition-all hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)', fontWeight: 700 }}>

                  {tr.heroBtn1} →
                </button>
              </div>

              {/* Worker flow */}
              <div
                className="rounded-2xl p-6 border"
                style={{ background: '#EFF6FF', borderColor: '#BFDBFE' }}>

                <div
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6"
                  style={{ background: '#2563EB', color: 'white', fontWeight: 600, fontSize: '0.82rem' }}>

                  👷 {tr.workerLabel}
                </div>
                <div className="space-y-4">
                  {[
                    { step: '1', title: tr.workerStep1Title, desc: tr.workerStep1Desc, icon: '📲' },
                    { step: '2', title: tr.workerStep2Title, desc: tr.workerStep2Desc, icon: '🔔' },
                    { step: '3', title: tr.workerStep3Title, desc: tr.workerStep3Desc, icon: '💰' }].
                    map((item, i) =>
                      <div key={i} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div
                            className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                            style={{ background: '#2563EB', color: 'white', fontWeight: 800 }}>

                            {item.step}
                          </div>
                          {i < 2 && <div className="w-0.5 h-full mt-1" style={{ background: '#BFDBFE' }} />}
                        </div>
                        <div className="pb-4">
                          <div style={{ fontWeight: 700, color: '#111827' }}>
                            {item.icon} {item.title}
                          </div>
                          <div style={{ color: '#6B7280', fontSize: '0.875rem', marginTop: '2px' }}>{item.desc}</div>
                        </div>
                      </div>
                    )}
                </div>
                <button
                  onClick={() => navigate('/signup')}
                  className="w-full py-3 rounded-xl text-white transition-all hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #2563EB, #1D4ED8)', fontWeight: 700 }}>

                  {tr.heroBtn2} →
                </button>
              </div>
            </div>
          </div>
        </section>
      }

      {/* ===== FEATURES ===== */}
      <section className="py-16 px-4" style={{ background: '#FFF7ED' }}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <h2 style={{ color: '#1E3A5F', fontWeight: 800 }}>{tr.whyTitle || 'Why BoloRozgaar?'}</h2>
            <p style={{ color: '#6B7280', marginTop: '8px' }}>{tr.whySubtitle || "Built for India's real workers and real clients"}</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f) =>
              <div
                key={f.title}
                className="rounded-2xl p-5 border transition-all hover:shadow-md"
                style={{ background: 'white', borderColor: '#FED7AA' }}>

                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center mb-3"
                  style={{ background: `${f.color}15` }}>

                  <f.icon className="w-5 h-5" style={{ color: f.color }} />
                </div>
                <div style={{ fontWeight: 700, color: '#111827', marginBottom: '4px' }}>{f.title}</div>
                <div style={{ color: '#6B7280', fontSize: '0.875rem', lineHeight: 1.5 }}>{f.desc}</div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===== FEATURED WORKERS ===== */}
      <section className="py-16 px-4" style={{ background: 'white' }}>
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 style={{ color: '#1E3A5F', fontWeight: 800 }}>{tr.featuredTitle}</h2>
            <button
              onClick={() => navigate('/browse')}
              className="flex items-center gap-1 px-4 py-2 rounded-lg border transition-all hover:bg-orange-50"
              style={{ borderColor: '#FED7AA', color: '#EA580C', fontWeight: 600, fontSize: '0.875rem' }}>

              {tr.viewAll || 'View All'} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredWorkers.map((w) =>
              <WorkerCard key={w.id} worker={w} lang={lang} onHire={() => {
                if (!profile) navigate('/signup'); else
                  navigate('/create-job?skill=' + w.skill);
              }} />
            )}
          </div>
        </div>
      </section>

      {/* ===== EMERGENCY BANNER ===== */}
      <section
        className="py-12 px-4"
        style={{ background: 'linear-gradient(135deg, #DC2626, #B91C1C)' }}>

        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 mb-3">
            <div className="w-3 h-3 rounded-full bg-white animate-pulse" />
            <span style={{ color: '#FCA5A5', fontWeight: 600, fontSize: '0.875rem' }}>{tr.emergencyBadge || 'EMERGENCY SERVICES'}</span>
          </div>
          <h2 style={{ color: 'white', fontWeight: 800, marginBottom: '8px' }}>
            {tr.emergencyTitle || '🚨 Pipe Burst? Sparking? Flood?'}
          </h2>
          <p style={{ color: '#FECACA', fontSize: '1rem', marginBottom: '24px' }}>
            {tr.emergencyDesc || 'Emergency workers dispatched within 15–30 minutes. Available 24/7 across 200+ cities.'}
          </p>
          <button
            onClick={() => {
              if (!profile) navigate('/signup'); else
                navigate('/create-job?urgency=emergency');
            }}
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-white transition-all hover:shadow-lg"
            style={{ color: '#DC2626', fontWeight: 800 }}>
            <Phone className="w-5 h-5" />
            {tr.emergencyBtn || 'Get Emergency Help Now'}
          </button>
        </div>
      </section>

      {/* ===== MULTILINGUAL HIGHLIGHT ===== */}
      <section className="py-16 px-4" style={{ background: '#FFF7ED' }}>
        <div className="max-w-4xl mx-auto">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <div
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-4"
                style={{ background: '#F97316', color: 'white', fontWeight: 600, fontSize: '0.8rem' }}>

                🌐 {tr.mlBadge || 'AI-Powered Language Understanding'}
              </div>
              <h2 style={{ color: '#1E3A5F', fontWeight: 800, marginBottom: '12px' }}>
                {tr.mlTitle || 'Type in YOUR Language'}
              </h2>
              <p style={{ color: '#6B7280', lineHeight: 1.7, marginBottom: '16px' }}>
                {tr.mlDesc || 'Our AI understands Hindi, Marathi, Telugu, and English. Just describe your problem naturally.'}
              </p>
              <div className="space-y-2">
                {[
                  { lang: 'हिंदी', example: '"मुझे कल प्लंबर चाहिए"' },
                  { lang: 'मराठी', example: '"मला आज इलेक्ट्रिशियन हवा"' },
                  { lang: 'తెలుగు', example: '"నాకు ప్లంబర్ కావాలి"' },
                  { lang: 'English', example: '"Need a carpenter tomorrow morning"' }].
                  map((item) =>
                    <div key={item.lang} className="flex items-center gap-3">
                      <span
                        className="px-2 py-0.5 rounded-full text-xs"
                        style={{ background: '#FFF7ED', border: '1px solid #FED7AA', color: '#EA580C', fontWeight: 600 }}>

                        {item.lang}
                      </span>
                      <span style={{ color: '#374151', fontSize: '0.875rem' }}>{item.example}</span>
                      <CheckCircle className="w-4 h-4" style={{ color: '#16A34A' }} />
                    </div>
                  )}
              </div>
            </div>
              <div
              className="rounded-2xl p-5 border"
              style={{ background: 'white', borderColor: '#FED7AA' }}>
              <div className="flex items-center gap-2 mb-4">
                <Zap className="w-5 h-5" style={{ color: '#F97316' }} />
                <span style={{ fontWeight: 700, color: '#1E3A5F' }}>{tr.mlAiOutput || 'AI Output Example'}</span>
              </div>
              <div
                className="rounded-xl p-4"
                style={{ background: '#0F1F33', fontFamily: 'monospace', fontSize: '0.78rem', lineHeight: 1.7 }}>

                <span style={{ color: '#CBD5E1' }}>{'{'}</span><br />
                <span style={{ color: '#7C3AED' }}>  "intent"</span><span style={{ color: '#CBD5E1' }}>: </span>
                <span style={{ color: '#16A34A' }}>"POST_JOB"</span><span style={{ color: '#CBD5E1' }}>,</span><br />
                <span style={{ color: '#7C3AED' }}>  "skill"</span><span style={{ color: '#CBD5E1' }}>: </span>
                <span style={{ color: '#16A34A' }}>"plumber"</span><span style={{ color: '#CBD5E1' }}>,</span><br />
                <span style={{ color: '#7C3AED' }}>  "urgency"</span><span style={{ color: '#CBD5E1' }}>: </span>
                <span style={{ color: '#16A34A' }}>"emergency"</span><span style={{ color: '#CBD5E1' }}>,</span><br />
                <span style={{ color: '#7C3AED' }}>  "preferred_date"</span><span style={{ color: '#CBD5E1' }}>: </span>
                <span style={{ color: '#16A34A' }}>"tomorrow"</span><span style={{ color: '#CBD5E1' }}>,</span><br />
                <span style={{ color: '#7C3AED' }}>  "preferred_time"</span><span style={{ color: '#CBD5E1' }}>: </span>
                <span style={{ color: '#16A34A' }}>"9:00 AM"</span><span style={{ color: '#CBD5E1' }}>,</span><br />
                <span style={{ color: '#7C3AED' }}>  "language_detected"</span><span style={{ color: '#CBD5E1' }}>: </span>
                <span style={{ color: '#16A34A' }}>"Hindi"</span><span style={{ color: '#CBD5E1' }}>,</span><br />
                <span style={{ color: '#7C3AED' }}>  "confidence_score"</span><span style={{ color: '#CBD5E1' }}>: </span>
                <span style={{ color: '#2563EB' }}>0.94</span><br />
                <span style={{ color: '#CBD5E1' }}>{'}'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>);

}