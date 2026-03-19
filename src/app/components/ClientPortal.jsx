import React, { useState } from 'react';
import { t } from '../utils/translations';
import { AIChat } from './AIChat';
import { WorkerCard } from './WorkerCard';
import { WORKERS, SAMPLE_JOBS, SKILL_ICONS, SKILL_COLORS, SKILL_BG } from '../data/mockData';

import {
  Sparkles, List, Clock, CheckCircle, AlertTriangle,
  XCircle, ChevronRight, MapPin, Calendar } from
'lucide-react';





const STATUS_CONFIG = {
  open: { label: 'Open', color: '#2563EB', bg: '#DBEAFE', icon: <Clock className="w-3.5 h-3.5" /> },
  matched: { label: 'Matched', color: '#D97706', bg: '#FEF3C7', icon: <ChevronRight className="w-3.5 h-3.5" /> },
  accepted: { label: 'Accepted', color: '#7C3AED', bg: '#EDE9FE', icon: <CheckCircle className="w-3.5 h-3.5" /> },
  in_progress: { label: 'In Progress', color: '#EA580C', bg: '#FFF7ED', icon: <Sparkles className="w-3.5 h-3.5" /> },
  completed: { label: 'Completed', color: '#16A34A', bg: '#DCFCE7', icon: <CheckCircle className="w-3.5 h-3.5" /> },
  cancelled: { label: 'Cancelled', color: '#6B7280', bg: '#F3F4F6', icon: <XCircle className="w-3.5 h-3.5" /> }
};

const URGENCY_CONFIG = {
  emergency: { label: '🚨 Emergency', color: '#DC2626', bg: '#FEF2F2' },
  high: { label: '⚡ Urgent', color: '#D97706', bg: '#FFFBEB' },
  normal: { label: '📅 Scheduled', color: '#16A34A', bg: '#F0FDF4' }
};

function JobCard({ job }) {
  const [expanded, setExpanded] = useState(false);
  const status = STATUS_CONFIG[job.status] || STATUS_CONFIG.open;
  const urgency = URGENCY_CONFIG[job.urgency];
  const skillIcon = SKILL_ICONS[job.skill] || '👷';
  const skillColor = SKILL_COLORS[job.skill] || '#6B7280';
  const skillBg = SKILL_BG[job.skill] || '#F3F4F6';

  return (
    <div
      className="rounded-2xl border overflow-hidden transition-all"
      style={{
        background: 'white',
        borderColor: job.urgency === 'emergency' ? '#FCA5A5' : '#E5E7EB',
        borderWidth: job.urgency === 'emergency' ? '2px' : '1px'
      }}>
      
      {job.urgency === 'emergency' &&
      <div className="px-4 py-1.5 flex items-center gap-1.5" style={{ background: '#DC2626' }}>
          <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          <span style={{ color: 'white', fontWeight: 600, fontSize: '0.75rem' }}>EMERGENCY JOB</span>
        </div>
      }
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
              style={{ background: skillBg }}>
              
              {skillIcon}
            </div>
            <div>
              <div style={{ fontWeight: 700, color: '#111827' }}>
                {job.skill.charAt(0).toUpperCase() + job.skill.slice(1)} Required
              </div>
              <div style={{ color: '#6B7280', fontSize: '0.82rem', marginTop: '2px' }}>{job.description}</div>
            </div>
          </div>
          <div
            className="flex items-center gap-1 px-2.5 py-1 rounded-full flex-shrink-0 text-xs"
            style={{ background: status.bg, color: status.color, fontWeight: 600 }}>
            
            {status.icon}
            {status.label}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-3">
          <span
            className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs"
            style={{ background: urgency.bg, color: urgency.color, fontWeight: 500 }}>
            
            {urgency.label}
          </span>
          <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full" style={{ background: '#F8FAFC', color: '#475569' }}>
            <Calendar className="w-3 h-3" /> {job.preferred_date}
          </span>
          <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full" style={{ background: '#F8FAFC', color: '#475569' }}>
            <Clock className="w-3 h-3" /> {job.preferred_time}
          </span>
          {job.location &&
          <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full" style={{ background: '#F8FAFC', color: '#475569' }}>
              <MapPin className="w-3 h-3" /> {job.location}
            </span>
          }
        </div>

        <div className="flex items-center justify-between mt-3 pt-3 border-t" style={{ borderColor: '#F3F4F6' }}>
          <div style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>
            Posted {job.postedAt} · {job.language} · Budget: {job.budgetEstimate}
          </div>
          {job.quotes.length > 0 &&
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs transition-all hover:bg-orange-50"
            style={{ color: '#EA580C', fontWeight: 600 }}>
            
              {job.quotes.length} Quote{job.quotes.length > 1 ? 's' : ''} received
              <ChevronRight className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-90' : ''}`} />
            </button>
          }
        </div>

        {/* Quotes */}
        {expanded && job.quotes.length > 0 &&
        <div className="mt-3 space-y-2">
            {job.quotes.map((q, i) =>
          <div
            key={i}
            className="rounded-xl p-3 flex items-center justify-between"
            style={{ background: '#FFF7ED', border: '1px solid #FED7AA' }}>
            
                <div>
                  <div style={{ fontWeight: 600, color: '#111827', fontSize: '0.875rem' }}>{q.workerName}</div>
                  <div style={{ color: '#6B7280', fontSize: '0.78rem' }}>
                    {q.includesMaterial ? '✓ Incl. material' : '+ Material extra'} · {q.note}
                  </div>
                </div>
                <div>
                  <div style={{ fontWeight: 800, color: '#EA580C', fontSize: '1rem' }}>₹{q.price}</div>
                  <button
                className="text-xs px-3 py-1 rounded-lg text-white mt-1"
                style={{ background: '#16A34A', fontWeight: 600 }}>
                
                    Accept
                  </button>
                </div>
              </div>
          )}
          </div>
        }
      </div>
    </div>);

}

export function ClientPortal({ lang }) {
  const tr = t[lang];
  const [tab, setTab] = useState('post');
  const [postedJobs, setPostedJobs] = useState(SAMPLE_JOBS.slice(0, 2));

  const handleJobPosted = (result) => {
    if (result.intent !== 'POST_JOB') return;
    const newJob = {
      id: `j_${Date.now()}`,
      skill: result.skill || 'other',
      description: result.issue_description || 'Service required',
      urgency: result.urgency || 'normal',
      status: 'open',
      preferred_date: result.preferred_date || 'Flexible',
      preferred_time: result.preferred_time || 'Flexible',
      location: result.location_if_mentioned || null,
      budgetEstimate: 'TBD',
      clientName: 'You',
      postedAt: 'Just now',
      quotes: [],
      language: result.language_detected
    };
    setPostedJobs((prev) => [newJob, ...prev]);
    setTab('jobs');
  };

  const allWorkers = WORKERS.filter((w) => w.availability === 'available');

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6">
        <h1 style={{ color: '#1E3A5F', fontWeight: 800 }}>
          👤 {tr.clientPortal}
        </h1>
        <p style={{ color: '#6B7280', marginTop: '4px' }}>
          Post a job using AI or browse your active jobs
        </p>
      </div>

      {/* Tabs */}
      <div
        className="flex gap-1 p-1 rounded-xl mb-6 w-fit"
        style={{ background: '#F1F5F9' }}>
        
        {[
        { key: 'post', label: tr.aiTitle, icon: <Sparkles className="w-4 h-4" /> },
        { key: 'jobs', label: `${tr.myJobs} (${postedJobs.length})`, icon: <List className="w-4 h-4" /> }].
        map((tb) =>
        <button
          key={tb.key}
          onClick={() => setTab(tb.key)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg transition-all"
          style={{
            background: tab === tb.key ? 'white' : 'transparent',
            color: tab === tb.key ? '#EA580C' : '#6B7280',
            fontWeight: tab === tb.key ? 700 : 400,
            boxShadow: tab === tb.key ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
          }}>
          
            {tb.icon}
            {tb.label}
          </button>
        )}
      </div>

      {tab === 'post' &&
      <div className="grid lg:grid-cols-5 gap-6">
          {/* AI Chat */}
          <div className="lg:col-span-3">
            <div
            className="rounded-2xl border overflow-hidden"
            style={{ background: 'white', borderColor: '#FED7AA' }}>
            
              <div
              className="px-4 py-3 border-b flex items-center gap-2"
              style={{ borderColor: '#FED7AA', background: '#FFF7ED' }}>
              
                <Sparkles className="w-5 h-5" style={{ color: '#F97316' }} />
                <span style={{ fontWeight: 700, color: '#1E3A5F' }}>{tr.aiTitle}</span>
              </div>
              <AIChat lang={lang} onJobPosted={handleJobPosted} />
            </div>
          </div>

          {/* Workers sidebar */}
          <div className="lg:col-span-2 space-y-4">
            <div
            className="rounded-2xl border p-4"
            style={{ background: 'white', borderColor: '#FED7AA' }}>
            
              <h3 style={{ fontWeight: 700, color: '#1E3A5F', marginBottom: '12px' }}>
                🔥 Available Now
              </h3>
              <div className="space-y-3">
                {allWorkers.slice(0, 4).map((w) =>
              <WorkerCard key={w.id} worker={w} lang={lang} compact onHire={() => {}} />
              )}
              </div>
            </div>

            {/* Emergency tip */}
            <div
            className="rounded-2xl p-4 border"
            style={{ background: '#FEF2F2', borderColor: '#FCA5A5' }}>
            
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: '#DC2626' }} />
                <div>
                  <div style={{ fontWeight: 700, color: '#DC2626', fontSize: '0.875rem' }}>
                    Emergency? Type it in chat!
                  </div>
                  <div style={{ color: '#6B7280', fontSize: '0.78rem', marginTop: '4px', lineHeight: 1.5 }}>
                    Words like "leak", "sparking", "urgent", "jal raha hai" automatically trigger
                    emergency mode with instant worker notification.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      }

      {tab === 'jobs' &&
      <div className="space-y-4">
          {postedJobs.length === 0 ?
        <div
          className="rounded-2xl p-10 text-center border"
          style={{ background: 'white', borderColor: '#E5E7EB' }}>
          
              <div className="text-4xl mb-3">📋</div>
              <div style={{ fontWeight: 600, color: '#374151', marginBottom: '8px' }}>No jobs posted yet</div>
              <div style={{ color: '#9CA3AF', fontSize: '0.875rem' }}>
                Post your first job using the AI chat
              </div>
              <button
            onClick={() => setTab('post')}
            className="mt-4 px-6 py-2.5 rounded-xl text-white"
            style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)', fontWeight: 600 }}>
            
                Post a Job
              </button>
            </div> :

        <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
              const count = postedJobs.filter((j) => j.status === key).length;
              if (count === 0) return null;
              return (
                <div key={key} className="rounded-xl p-3 border" style={{ background: 'white', borderColor: '#E5E7EB' }}>
                      <div style={{ fontWeight: 800, fontSize: '1.2rem', color: cfg.color }}>{count}</div>
                      <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>{cfg.label}</div>
                    </div>);

            })}
              </div>
              {postedJobs.map((job) =>
          <JobCard key={job.id} job={job} />
          )}
            </>
        }
        </div>
      }
    </div>);

}