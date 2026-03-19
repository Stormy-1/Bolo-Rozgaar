import React, { useState, useRef, useEffect } from 'react';
import { processInput, sampleInputs } from '../utils/aiProcessor';
import { t } from '../utils/translations';
import { WORKERS, SKILL_ICONS, SKILL_COLORS, SKILL_BG } from '../data/mockData';
import { WorkerCard } from './WorkerCard';
import {
  Send, Sparkles, AlertTriangle, CheckCircle, Clock, MapPin,
  Calendar, Wrench, RotateCcw, ChevronDown, ChevronUp } from
'lucide-react';














function JSONBlock({ result }) {
  const [expanded, setExpanded] = useState(true);
  const jsonStr = JSON.stringify(result, null, 2);

  const colorizeJSON = (str) => {
    return str.
    replace(/("(?:[^"\\]|\\.)*")(\s*:)/g, '<span style="color:#7C3AED">$1</span>$2').
    replace(/:\s*("(?:[^"\\]|\\.)*")/g, ': <span style="color:#16A34A">$1</span>').
    replace(/:\s*(\d+\.?\d*)/g, ': <span style="color:#2563EB">$1</span>').
    replace(/:\s*(true|false|null)/g, ': <span style="color:#D97706">$1</span>');
  };

  return (
    <div className="rounded-xl overflow-hidden border" style={{ borderColor: '#1E3A5F', background: '#0F1F33' }}>
      <div
        className="flex items-center justify-between px-4 py-2 cursor-pointer"
        style={{ background: '#1E3A5F' }}
        onClick={() => setExpanded(!expanded)}>
        
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4" style={{ color: '#F97316' }} />
          <span style={{ color: '#E2E8F0', fontWeight: 600, fontSize: '0.82rem' }}>AI JSON Output</span>
        </div>
        {expanded ?
        <ChevronUp className="w-4 h-4" style={{ color: '#94A3B8' }} /> :

        <ChevronDown className="w-4 h-4" style={{ color: '#94A3B8' }} />
        }
      </div>
      {expanded &&
      <pre
        className="px-4 py-3 overflow-x-auto"
        style={{ fontSize: '0.78rem', lineHeight: 1.6, color: '#CBD5E1', fontFamily: 'monospace' }}
        dangerouslySetInnerHTML={{ __html: colorizeJSON(jsonStr) }} />

      }
    </div>);

}

function ResultCard({ result, lang }) {
  const tr = t[lang];

  const urgencyConfig = {
    emergency: { label: tr.urgencyEmergency, color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5', pulse: true },
    high: { label: tr.urgencyHigh, color: '#D97706', bg: '#FFFBEB', border: '#FCD34D', pulse: false },
    normal: { label: tr.urgencyNormal, color: '#16A34A', bg: '#F0FDF4', border: '#86EFAC', pulse: false }
  };
  const urgencyCfg = result.urgency ? urgencyConfig[result.urgency] : null;
  const skillIcon = result.skill ? SKILL_ICONS[result.skill] || '👷' : null;
  const skillColor = result.skill ? SKILL_COLORS[result.skill] || '#6B7280' : null;
  const skillBg = result.skill ? SKILL_BG[result.skill] || '#F3F4F6' : null;

  const intentLabels = {
    POST_JOB: { icon: '📋', label: 'Post Job', color: '#2563EB' },
    CHECK_STATUS: { icon: '🔍', label: 'Check Status', color: '#7C3AED' },
    CANCEL_JOB: { icon: '❌', label: 'Cancel Job', color: '#DC2626' },
    ACCEPT_JOB: { icon: '✅', label: 'Accept Job', color: '#16A34A' },
    SEND_QUOTE: { icon: '💰', label: 'Send Quote', color: '#D97706' },
    REPEAT_BOOKING: { icon: '🔄', label: 'Repeat Booking', color: '#6366F1' },
    UNKNOWN: { icon: '❓', label: 'Unknown', color: '#6B7280' }
  };
  const intentCfg = intentLabels[result.intent] || intentLabels.UNKNOWN;

  return (
    <div
      className="rounded-2xl border overflow-hidden"
      style={{
        background: result.is_emergency ? '#FEF2F2' : 'white',
        borderColor: result.is_emergency ? '#FCA5A5' : '#E5E7EB'
      }}>
      
      {/* Emergency banner */}
      {result.is_emergency &&
      <div
        className="px-4 py-2.5 flex items-center gap-2"
        style={{ background: '#DC2626' }}>
        
          <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
          <span style={{ color: 'white', fontWeight: 700, fontSize: '0.875rem' }}>
            🚨 EMERGENCY DETECTED — Notifying nearest workers immediately
          </span>
        </div>
      }

      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span
              className="px-2.5 py-1 rounded-lg text-xs"
              style={{ background: '#EFF6FF', color: intentCfg.color, fontWeight: 700 }}>
              
              {intentCfg.icon} {intentCfg.label}
            </span>
            <span
              className="px-2.5 py-1 rounded-lg text-xs"
              style={{ background: '#F0FDF4', color: '#16A34A', fontWeight: 600 }}>
              
              ✓ {(result.confidence_score * 100).toFixed(0)}% confident
            </span>
          </div>
          <span
            className="text-xs px-2 py-1 rounded-lg"
            style={{ background: '#F1F5F9', color: '#475569', fontWeight: 500 }}>
            
            🌐 {result.language_detected}
          </span>
        </div>

        {result.intent === 'POST_JOB' &&
        <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {result.skill &&
            <div className="flex items-center gap-2 p-2.5 rounded-xl" style={{ background: skillBg }}>
                  <span>{skillIcon}</span>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>{tr.jobSkillLabel}</div>
                    <div style={{ fontWeight: 600, color: skillColor, fontSize: '0.875rem' }}>
                      {result.skill.charAt(0).toUpperCase() + result.skill.slice(1)}
                    </div>
                  </div>
                </div>
            }
              {urgencyCfg &&
            <div className="flex items-center gap-2 p-2.5 rounded-xl" style={{ background: urgencyCfg.bg }}>
                  <AlertTriangle className="w-4 h-4" style={{ color: urgencyCfg.color }} />
                  <div>
                    <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>Urgency</div>
                    <div style={{ fontWeight: 600, color: urgencyCfg.color, fontSize: '0.875rem' }}>
                      {urgencyCfg.label}
                    </div>
                  </div>
                </div>
            }
              <div className="flex items-center gap-2 p-2.5 rounded-xl" style={{ background: '#EFF6FF' }}>
                <Calendar className="w-4 h-4" style={{ color: '#2563EB' }} />
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>{tr.jobDateLabel}</div>
                  <div style={{ fontWeight: 600, color: '#1E40AF', fontSize: '0.875rem', textTransform: 'capitalize' }}>
                    {result.preferred_date || tr.flexible}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl" style={{ background: '#FFF7ED' }}>
                <Clock className="w-4 h-4" style={{ color: '#EA580C' }} />
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>{tr.jobTimeLabel}</div>
                  <div style={{ fontWeight: 600, color: '#C2410C', fontSize: '0.875rem' }}>
                    {result.preferred_time || tr.flexible}
                  </div>
                </div>
              </div>
            </div>

            {result.issue_description &&
          <div className="flex items-start gap-2 p-2.5 rounded-xl" style={{ background: '#F8FAFC' }}>
                <Wrench className="w-4 h-4 mt-0.5" style={{ color: '#64748B' }} />
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>{tr.jobDescLabel}</div>
                  <div style={{ fontWeight: 500, color: '#374151', fontSize: '0.875rem' }}>
                    {result.issue_description}
                  </div>
                </div>
              </div>
          }

            {result.location_if_mentioned &&
          <div className="flex items-center gap-2 p-2.5 rounded-xl" style={{ background: '#F8FAFC' }}>
                <MapPin className="w-4 h-4" style={{ color: '#64748B' }} />
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>{tr.jobLocationLabel}</div>
                  <div style={{ fontWeight: 500, color: '#374151', fontSize: '0.875rem' }}>
                    {result.location_if_mentioned}
                  </div>
                </div>
              </div>
          }
          </div>
        }

        {result.intent === 'SEND_QUOTE' &&
        <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 rounded-xl" style={{ background: '#FFF7ED' }}>
                <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>Quoted Price</div>
                <div style={{ fontWeight: 700, color: '#EA580C', fontSize: '1.1rem' }}>
                  {result.quoted_price ? `₹${result.quoted_price}` : 'Not specified'}
                </div>
              </div>
              <div className="p-3 rounded-xl" style={{ background: '#F0FDF4' }}>
                <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>Material</div>
                <div style={{ fontWeight: 600, color: result.includes_material ? '#16A34A' : '#DC2626', fontSize: '0.875rem' }}>
                  {result.includes_material ? '✓ Included' : '✗ Extra charge'}
                </div>
              </div>
            </div>
            {result.additional_notes &&
          <div className="p-2.5 rounded-xl" style={{ background: '#F8FAFC' }}>
                <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>Note</div>
                <div style={{ color: '#374151', fontSize: '0.875rem' }}>{result.additional_notes}</div>
              </div>
          }
          </div>
        }

        {(result.intent === 'CHECK_STATUS' || result.intent === 'CANCEL_JOB' || result.intent === 'ACCEPT_JOB') &&
        <div
          className="p-3 rounded-xl text-center"
          style={{ background: '#F8FAFC', color: '#374151', fontSize: '0.875rem' }}>
          
            Intent <strong>{result.intent}</strong> detected. Routing to job management module.
          </div>
        }
      </div>
    </div>);

}

export function AIChat({ lang, onJobPosted }) {
  const tr = t[lang];
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [showSamples, setShowSamples] = useState(true);
  const [postedJob, setPostedJob] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, processing]);

  const handleSend = (text = input) => {
    if (!text.trim() || processing) return;
    const userMsg = {
      id: Date.now().toString(),
      type: 'user',
      text: text.trim(),
      timestamp: new Date()
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setShowSamples(false);
    setProcessing(true);

    setTimeout(() => {
      const result = processInput(text);
      const aiMsg = {
        id: (Date.now() + 1).toString(),
        type: 'ai',
        result,
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, aiMsg]);
      setProcessing(false);
    }, 1400 + Math.random() * 600);
  };

  const handleConfirmPost = (result) => {
    setPostedJob(result);
    onJobPosted?.(result);
    const sysMsg = {
      id: Date.now().toString(),
      type: 'system',
      text: tr.postJobSuccess,
      timestamp: new Date()
    };
    setMessages((prev) => [...prev, sysMsg]);
  };

  const handleReset = () => {
    setMessages([]);
    setShowSamples(true);
    setPostedJob(null);
    setInput('');
  };

  const matchedWorkers = postedJob?.skill ?
  WORKERS.filter((w) => w.skill === postedJob.skill && w.availability === 'available').slice(0, 3) :
  [];

  return (
    <div className="flex flex-col h-full">
      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4" style={{ minHeight: '360px', maxHeight: '480px' }}>
        {/* Welcome */}
        {messages.length === 0 &&
        <div className="text-center py-6">
            <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-3"
            style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
            
              <Sparkles className="w-7 h-7 text-white" />
            </div>
            <h3 style={{ fontWeight: 700, color: '#1E3A5F', marginBottom: '0.25rem' }}>{tr.aiTitle}</h3>
            <p style={{ color: '#6B7280', fontSize: '0.875rem', maxWidth: '360px', margin: '0 auto' }}>
              {tr.aiSubtitle}
            </p>
          </div>
        }

        {/* Sample prompts */}
        {showSamples &&
        <div>
            <p style={{ fontSize: '0.78rem', color: '#9CA3AF', marginBottom: '8px', fontWeight: 600 }}>
              💡 {tr.trySamples}:
            </p>
            <div className="flex flex-wrap gap-2">
              {sampleInputs.map((sample, i) =>
            <button
              key={i}
              onClick={() => handleSend(sample.text)}
              className="px-3 py-1.5 rounded-xl border text-left transition-all hover:shadow-sm"
              style={{
                fontSize: '0.75rem',
                color: '#EA580C',
                background: '#FFF7ED',
                borderColor: '#FED7AA',
                fontWeight: 500
              }}>
              
                  {sample.label}
                </button>
            )}
            </div>
          </div>
        }

        {messages.map((msg) =>
        <div key={msg.id}>
            {msg.type === 'user' &&
          <div className="flex justify-end">
                <div
              className="max-w-xs rounded-2xl rounded-tr-sm px-4 py-3"
              style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)', color: 'white' }}>
              
                  <p style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>{msg.text}</p>
                  <p style={{ fontSize: '0.65rem', opacity: 0.7, marginTop: '4px', textAlign: 'right' }}>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
          }

            {msg.type === 'ai' && msg.result &&
          <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div
                className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #1E3A5F, #2D5499)' }}>
                
                    <Sparkles className="w-3.5 h-3.5 text-white" />
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>AI Assistant</span>
                </div>
                <ResultCard result={msg.result} lang={lang} />
                <JSONBlock result={msg.result} />
                {msg.result.intent === 'POST_JOB' && !postedJob &&
            <div className="flex gap-2">
                    <button
                onClick={() => handleConfirmPost(msg.result)}
                className="flex-1 py-2.5 rounded-xl text-white transition-all hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)', fontWeight: 600 }}>
                
                      <CheckCircle className="w-4 h-4 inline mr-1.5" />
                      {tr.aiConfirm}
                    </button>
                    <button
                onClick={handleReset}
                className="px-4 py-2.5 rounded-xl border transition-all hover:bg-gray-50"
                style={{ borderColor: '#D1D5DB', color: '#6B7280' }}>
                
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
            }
              </div>
          }

            {msg.type === 'system' &&
          <div
            className="rounded-xl px-4 py-3 flex items-center gap-2"
            style={{ background: '#F0FDF4', border: '1px solid #86EFAC' }}>
            
                <CheckCircle className="w-4 h-4" style={{ color: '#16A34A' }} />
                <span style={{ color: '#15803D', fontSize: '0.875rem', fontWeight: 500 }}>{msg.text}</span>
              </div>
          }
          </div>
        )}

        {/* Processing */}
        {processing &&
        <div className="flex items-center gap-2">
            <div
            className="w-7 h-7 rounded-full flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #1E3A5F, #2D5499)' }}>
            
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <div
            className="px-4 py-3 rounded-2xl rounded-tl-sm"
            style={{ background: 'white', border: '1px solid #E5E7EB' }}>
            
              <div className="flex items-center gap-2" style={{ color: '#9CA3AF', fontSize: '0.875rem' }}>
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) =>
                <span
                  key={i}
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    background: '#F97316',
                    animation: `bounce 0.8s ease-in-out ${i * 0.15}s infinite alternate`
                  }} />

                )}
                </div>
                {tr.aiAnalyzing}
              </div>
            </div>
          </div>
        }
        <div ref={bottomRef} />
      </div>

      {/* Matched workers */}
      {matchedWorkers.length > 0 &&
      <div className="px-4 py-4 border-t" style={{ borderColor: '#FED7AA' }}>
          <h4 style={{ fontWeight: 700, color: '#1E3A5F', marginBottom: '12px' }}>
            {tr.matchedWorkers} ({matchedWorkers.length})
          </h4>
          <div className="grid gap-3">
            {matchedWorkers.map((w) =>
          <WorkerCard key={w.id} worker={w} lang={lang} compact onHire={() => {}} />
          )}
          </div>
        </div>
      }

      {/* Input */}
      <div className="px-4 py-3 border-t" style={{ borderColor: '#FED7AA', background: 'white' }}>
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {e.preventDefault();handleSend();}
            }}
            placeholder={tr.aiPlaceholder}
            rows={2}
            className="flex-1 resize-none rounded-xl border px-3 py-2.5 outline-none transition-all focus:ring-2"
            style={{
              fontSize: '0.875rem',
              borderColor: '#FED7AA',
              color: '#1F2937',
              background: '#FFFBF5',
              lineHeight: 1.5
            }} />
          
          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || processing}
              className="p-2.5 rounded-xl text-white transition-all hover:opacity-90 disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
              
              <Send className="w-4 h-4" />
            </button>
            {messages.length > 0 &&
            <button
              onClick={handleReset}
              className="p-2.5 rounded-xl border transition-all hover:bg-gray-50"
              style={{ borderColor: '#E5E7EB', color: '#9CA3AF' }}>
              
                <RotateCcw className="w-4 h-4" />
              </button>
            }
          </div>
        </div>
      </div>

      <style>{`
        @keyframes bounce {
          0% { transform: translateY(0); opacity: 0.4; }
          100% { transform: translateY(-4px); opacity: 1; }
        }
      `}</style>
    </div>);

}