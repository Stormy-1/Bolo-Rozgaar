import React, { useState } from 'react';
import { t } from '../utils/translations';
import { SAMPLE_JOBS, WORKERS, SKILL_ICONS, SKILL_BG } from '../data/mockData';
import {
  Briefcase, MessageSquare, TrendingUp, Star, MapPin, Clock,
  Calendar, AlertTriangle, CheckCircle, X, ChevronDown, ChevronUp,
  IndianRupee } from
'lucide-react';




const URGENCY_CONFIG = {
  emergency: { label: '🚨 Emergency', color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5' },
  high: { label: '⚡ Urgent', color: '#D97706', bg: '#FFFBEB', border: '#FCD34D' },
  normal: { label: '📅 Scheduled', color: '#16A34A', bg: '#F0FDF4', border: '#86EFAC' }
};








function QuoteModal({
  job, lang, onSubmit, onClose
}) {
  const tr = t[lang];
  const [price, setPrice] = useState('');
  const [note, setNote] = useState('');
  const [includesMaterial, setIncludesMaterial] = useState(true);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="rounded-2xl overflow-hidden w-full max-w-md shadow-2xl" style={{ background: 'white' }}>
        <div
          className="px-5 py-4 flex items-center justify-between border-b"
          style={{ borderColor: '#FED7AA', background: '#FFF7ED' }}>
          
          <h3 style={{ fontWeight: 700, color: '#1E3A5F' }}>{tr.quoteModal}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-orange-100">
            <X className="w-5 h-5" style={{ color: '#6B7280' }} />
          </button>
        </div>
        <div className="p-5 space-y-4">
          {/* Job summary */}
          <div className="rounded-xl p-3 border" style={{ background: '#F8FAFC', borderColor: '#E5E7EB' }}>
            <div style={{ fontWeight: 600, color: '#111827', fontSize: '0.875rem' }}>
              {SKILL_ICONS[job.skill]} {job.skill.charAt(0).toUpperCase() + job.skill.slice(1)} — {job.description}
            </div>
            <div style={{ color: '#9CA3AF', fontSize: '0.78rem', marginTop: '4px' }}>
              {job.preferred_date} · {job.preferred_time} · {job.location || 'Location TBD'}
            </div>
          </div>

          {/* Price */}
          <div>
            <label style={{ fontWeight: 600, color: '#374151', fontSize: '0.875rem' }}>{tr.quotePrice}</label>
            <div className="relative mt-1.5">
              <span
                className="absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: '#9CA3AF', fontWeight: 600 }}>
                ₹</span>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 800"
                className="w-full pl-8 pr-4 py-2.5 rounded-xl border outline-none focus:ring-2"
                style={{ borderColor: '#E5E7EB', fontSize: '0.95rem' }} />
              
            </div>
          </div>

          {/* Material */}
          <div className="flex gap-3">
            {[
            { val: true, label: tr.quoteMaterialYes },
            { val: false, label: tr.quoteMaterialNo }].
            map(({ val, label }) =>
            <button
              key={String(val)}
              onClick={() => setIncludesMaterial(val)}
              className="flex-1 py-2.5 rounded-xl border transition-all"
              style={{
                borderColor: includesMaterial === val ? '#F97316' : '#E5E7EB',
                background: includesMaterial === val ? '#FFF7ED' : 'white',
                color: includesMaterial === val ? '#EA580C' : '#374151',
                fontWeight: includesMaterial === val ? 700 : 400,
                fontSize: '0.875rem'
              }}>
              
                {label}
              </button>
            )}
          </div>

          {/* Note */}
          <div>
            <label style={{ fontWeight: 600, color: '#374151', fontSize: '0.875rem' }}>{tr.quoteNote}</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="e.g. Can come in 30 mins, material alag"
              className="w-full mt-1.5 px-3 py-2.5 rounded-xl border outline-none resize-none focus:ring-2"
              style={{ borderColor: '#E5E7EB', fontSize: '0.875rem', lineHeight: 1.5 }} />
            
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border"
              style={{ borderColor: '#E5E7EB', color: '#6B7280', fontWeight: 600 }}>
              
              {tr.cancelQuote}
            </button>
            <button
              onClick={() => {
                if (!price) return;
                onSubmit({ jobId: job.id, price, includesMaterial, note });
                onClose();
              }}
              className="flex-1 py-2.5 rounded-xl text-white transition-all hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)', fontWeight: 700 }}
              disabled={!price}>
              
              {tr.submitQuote}
            </button>
          </div>
        </div>
      </div>
    </div>);

}

function JobFeedCard({
  job, lang, onAccept, onQuote
}) {
  const tr = t[lang];
  const [expanded, setExpanded] = useState(false);
  const urgency = URGENCY_CONFIG[job.urgency];
  const skillIcon = SKILL_ICONS[job.skill] || '👷';
  const skillBg = SKILL_BG[job.skill] || '#F3F4F6';

  return (
    <div
      className="rounded-2xl border overflow-hidden transition-all hover:shadow-md"
      style={{
        background: 'white',
        borderColor: job.urgency === 'emergency' ? '#FCA5A5' : '#E5E7EB',
        borderWidth: job.urgency === 'emergency' ? '2px' : '1px'
      }}>
      
      {job.urgency === 'emergency' &&
      <div className="px-4 py-1.5 flex items-center gap-2" style={{ background: '#DC2626' }}>
          <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          <span style={{ color: 'white', fontWeight: 700, fontSize: '0.75rem' }}>
            🚨 EMERGENCY — Client needs help immediately!
          </span>
        </div>
      }

      <div className="p-4">
        <div className="flex items-start gap-3">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
            style={{ background: skillBg }}>
            
            {skillIcon}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div style={{ fontWeight: 700, color: '#111827' }}>
                  {job.skill.charAt(0).toUpperCase() + job.skill.slice(1)} Needed
                </div>
                <div style={{ color: '#6B7280', fontSize: '0.82rem', marginTop: '2px' }}>{job.description}</div>
              </div>
              <span
                className="px-2.5 py-1 rounded-full text-xs flex-shrink-0"
                style={{ background: urgency.bg, color: urgency.color, fontWeight: 600, border: `1px solid ${urgency.border}` }}>
                
                {urgency.label}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 mt-2.5">
              <span className="flex items-center gap-1 text-xs" style={{ color: '#6B7280' }}>
                <Calendar className="w-3.5 h-3.5" /> {job.preferred_date}
              </span>
              <span className="flex items-center gap-1 text-xs" style={{ color: '#6B7280' }}>
                <Clock className="w-3.5 h-3.5" /> {job.preferred_time}
              </span>
              {job.location &&
              <span className="flex items-center gap-1 text-xs" style={{ color: '#6B7280' }}>
                  <MapPin className="w-3.5 h-3.5" /> {job.location}
                </span>
              }
              <span className="flex items-center gap-1 text-xs" style={{ color: '#16A34A', fontWeight: 600 }}>
                <IndianRupee className="w-3.5 h-3.5" /> {job.budgetEstimate}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between mt-3 pt-3 border-t" style={{ borderColor: '#F3F4F6' }}>
          <div style={{ fontSize: '0.72rem', color: '#9CA3AF' }}>
            Posted {job.postedAt} · {job.quotes.length} quote(s) submitted
          </div>
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-xs"
            style={{ color: '#9CA3AF' }}>
            
            Details {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {expanded &&
        <div
          className="mt-3 rounded-xl p-3"
          style={{ background: '#F8FAFC', border: '1px solid #E5E7EB' }}>
          
            <div style={{ fontSize: '0.82rem', color: '#374151', lineHeight: 1.6 }}>
              <strong>Client:</strong> {job.clientName}<br />
              <strong>Language:</strong> {job.language}<br />
              <strong>Budget:</strong> {job.budgetEstimate}<br />
              {job.workerAssigned && <><strong>Assigned to:</strong> {job.workerAssigned}</>}
            </div>
          </div>
        }

        <div className="flex gap-2 mt-3">
          <button
            onClick={onAccept}
            className="flex-1 py-2.5 rounded-xl text-white transition-all hover:opacity-90 text-sm"
            style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)', fontWeight: 700 }}>
            
            <CheckCircle className="w-4 h-4 inline mr-1.5" />
            {tr.acceptJob}
          </button>
          <button
            onClick={onQuote}
            className="flex-1 py-2.5 rounded-xl border transition-all hover:bg-orange-50 text-sm"
            style={{ borderColor: '#F97316', color: '#EA580C', fontWeight: 700 }}>
            
            <MessageSquare className="w-4 h-4 inline mr-1.5" />
            {tr.sendQuote}
          </button>
        </div>
      </div>
    </div>);

}

export function WorkerPortal({ lang }) {
  const tr = t[lang];
  const [tab, setTab] = useState('jobs');
  const [jobs, setJobs] = useState(SAMPLE_JOBS);
  const [acceptedJobs, setAcceptedJobs] = useState([]);
  const [myQuotes, setMyQuotes] = useState([]);
  const [quoteModal, setQuoteModal] = useState(null);

  // Worker profile (demo)
  const myProfile = WORKERS[1]; // Suresh Naidu

  const handleAccept = (jobId) => {
    setAcceptedJobs((prev) => [...prev, jobId]);
    setJobs((prev) => prev.map((j) => j.id === jobId ? { ...j, status: 'accepted' } : j));
  };

  const handleQuoteSubmit = (quote) => {
    const job = jobs.find((j) => j.id === quote.jobId);
    if (job) setMyQuotes((prev) => [...prev, { ...quote, job }]);
  };

  const openJobs = jobs.filter((j) => j.status === 'open' && !acceptedJobs.includes(j.id));
  const myAcceptedJobs = jobs.filter((j) => acceptedJobs.includes(j.id));

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Worker profile banner */}
      <div
        className="rounded-2xl p-5 mb-6 border flex flex-col sm:flex-row items-start sm:items-center gap-4"
        style={{ background: 'linear-gradient(135deg, #1E3A5F, #2D5499)', borderColor: '#2D5499' }}>
        
        <img
          src={myProfile.image}
          alt={myProfile.name}
          className="w-14 h-14 rounded-full object-cover border-2 border-white" />
        
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span style={{ color: 'white', fontWeight: 800, fontSize: '1.1rem' }}>{myProfile.name}</span>
            {myProfile.verified &&
            <CheckCircle className="w-4 h-4" style={{ color: '#60A5FA' }} />
            }
          </div>
          <div style={{ color: '#94A3B8', fontSize: '0.82rem' }}>
            {myProfile.skill.charAt(0).toUpperCase() + myProfile.skill.slice(1)} · {myProfile.city} ·
            {myProfile.experienceYears}y experience
          </div>
        </div>
        <div className="flex gap-4">
          <div className="text-center">
            <div style={{ color: '#F97316', fontWeight: 800, fontSize: '1.2rem' }}>
              {myProfile.rating}★
            </div>
            <div style={{ color: '#94A3B8', fontSize: '0.7rem' }}>Rating</div>
          </div>
          <div className="text-center">
            <div style={{ color: '#60A5FA', fontWeight: 800, fontSize: '1.2rem' }}>
              {myProfile.jobsCompleted}
            </div>
            <div style={{ color: '#94A3B8', fontSize: '0.7rem' }}>Jobs Done</div>
          </div>
          <div className="text-center">
            <div style={{ color: '#4ADE80', fontWeight: 800, fontSize: '1.2rem' }}>
              {myProfile.responseRate}%
            </div>
            <div style={{ color: '#94A3B8', fontSize: '0.7rem' }}>Response</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div
        className="flex gap-1 p-1 rounded-xl mb-6 w-fit"
        style={{ background: '#F1F5F9' }}>
        
        {[
        { key: 'jobs', label: `${tr.availableJobs} (${openJobs.length})`, icon: <Briefcase className="w-4 h-4" /> },
        { key: 'quotes', label: `${tr.myQuotes} (${myQuotes.length})`, icon: <MessageSquare className="w-4 h-4" /> },
        { key: 'earnings', label: tr.earnings, icon: <TrendingUp className="w-4 h-4" /> }].
        map((tb) =>
        <button
          key={tb.key}
          onClick={() => setTab(tb.key)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg transition-all"
          style={{
            background: tab === tb.key ? 'white' : 'transparent',
            color: tab === tb.key ? '#EA580C' : '#6B7280',
            fontWeight: tab === tb.key ? 700 : 400,
            boxShadow: tab === tb.key ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            fontSize: '0.875rem'
          }}>
          
            {tb.icon}
            <span className="hidden sm:inline">{tb.label}</span>
            <span className="sm:hidden">{tb.key === 'jobs' ? 'Jobs' : tb.key === 'quotes' ? 'Quotes' : 'Earn'}</span>
          </button>
        )}
      </div>

      {/* Tab content */}
      {tab === 'jobs' &&
      <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {/* Emergency jobs first */}
            {openJobs.filter((j) => j.urgency === 'emergency').map((job) =>
          <JobFeedCard key={job.id} job={job} lang={lang}
          onAccept={() => handleAccept(job.id)}
          onQuote={() => setQuoteModal(job)} />

          )}
            {openJobs.filter((j) => j.urgency !== 'emergency').map((job) =>
          <JobFeedCard key={job.id} job={job} lang={lang}
          onAccept={() => handleAccept(job.id)}
          onQuote={() => setQuoteModal(job)} />

          )}
            {openJobs.length === 0 &&
          <div
            className="rounded-2xl p-10 text-center border"
            style={{ background: 'white', borderColor: '#E5E7EB' }}>
            
                <div className="text-4xl mb-3">🎉</div>
                <div style={{ fontWeight: 600, color: '#374151' }}>No open jobs right now</div>
                <div style={{ color: '#9CA3AF', fontSize: '0.875rem', marginTop: '4px' }}>
                  You've accepted all available jobs. More will appear shortly.
                </div>
              </div>
          }
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {myAcceptedJobs.length > 0 &&
          <div
            className="rounded-2xl p-4 border"
            style={{ background: '#F0FDF4', borderColor: '#86EFAC' }}>
            
                <h3 style={{ fontWeight: 700, color: '#15803D', marginBottom: '12px' }}>
                  ✅ Jobs Accepted ({myAcceptedJobs.length})
                </h3>
                {myAcceptedJobs.map((job) =>
            <div key={job.id} className="rounded-xl p-3 mb-2" style={{ background: 'white', border: '1px solid #86EFAC' }}>
                    <div style={{ fontWeight: 600, color: '#111827', fontSize: '0.875rem' }}>
                      {SKILL_ICONS[job.skill]} {job.skill.charAt(0).toUpperCase() + job.skill.slice(1)}
                    </div>
                    <div style={{ color: '#6B7280', fontSize: '0.78rem' }}>
                      {job.clientName} · {job.preferred_date}
                    </div>
                  </div>
            )}
              </div>
          }

            <div
            className="rounded-2xl p-4 border"
            style={{ background: 'white', borderColor: '#FED7AA' }}>
            
              <h3 style={{ fontWeight: 700, color: '#1E3A5F', marginBottom: '8px' }}>💡 Quick Tips</h3>
              <ul className="space-y-2" style={{ fontSize: '0.82rem', color: '#6B7280' }}>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#DC2626' }} />
                  Emergency jobs pay 20–30% premium. Accept fast!
                </li>
                <li className="flex items-start gap-2">
                  <Star className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#D97706' }} />
                  Respond within 5 mins to improve your response rate.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#16A34A' }} />
                  Add a note to your quote to stand out from others.
                </li>
              </ul>
            </div>
          </div>
        </div>
      }

      {tab === 'quotes' &&
      <div className="space-y-4">
          {myQuotes.length === 0 ?
        <div
          className="rounded-2xl p-10 text-center border"
          style={{ background: 'white', borderColor: '#E5E7EB' }}>
          
              <div className="text-4xl mb-3">💬</div>
              <div style={{ fontWeight: 600, color: '#374151' }}>No quotes sent yet</div>
              <div style={{ color: '#9CA3AF', fontSize: '0.875rem', marginTop: '4px' }}>
                Send quotes on available jobs to win more work
              </div>
            </div> :

        myQuotes.map((q, i) =>
        <div
          key={i}
          className="rounded-2xl border p-4"
          style={{ background: 'white', borderColor: '#E5E7EB' }}>
          
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div style={{ fontWeight: 700, color: '#111827' }}>
                      {SKILL_ICONS[q.job.skill]} {q.job.skill.charAt(0).toUpperCase() + q.job.skill.slice(1)} — {q.job.description}
                    </div>
                    <div style={{ color: '#6B7280', fontSize: '0.82rem', marginTop: '2px' }}>
                      {q.job.clientName} · {q.job.preferred_date}
                    </div>
                  </div>
                  <div className="text-right">
                    <div style={{ fontWeight: 800, color: '#EA580C', fontSize: '1.1rem' }}>₹{q.price}</div>
                    <div style={{ fontSize: '0.72rem', color: q.includesMaterial ? '#16A34A' : '#D97706' }}>
                      {q.includesMaterial ? '✓ Incl. material' : '+ Material extra'}
                    </div>
                  </div>
                </div>
                {q.note &&
          <div
            className="mt-3 rounded-xl p-2.5"
            style={{ background: '#F8FAFC', fontSize: '0.82rem', color: '#374151' }}>
            
                    Note: "{q.note}"
                  </div>
          }
                <div
            className="mt-2 px-2.5 py-1 rounded-full inline-flex items-center gap-1 text-xs"
            style={{ background: '#FFF7ED', color: '#D97706', border: '1px solid #FCD34D' }}>
            
                  <Clock className="w-3 h-3" /> Awaiting client response
                </div>
              </div>
        )
        }
        </div>
      }

      {tab === 'earnings' &&
      <div className="space-y-5">
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
          { label: tr.earningsTotal, value: '₹42,800', icon: IndianRupee, color: '#16A34A', bg: '#F0FDF4' },
          { label: tr.earningsMonth, value: '₹8,500', icon: TrendingUp, color: '#2563EB', bg: '#EFF6FF' },
          { label: tr.earningsJobs, value: '156', icon: Briefcase, color: '#F97316', bg: '#FFF7ED' },
          { label: 'Avg Rating', value: `${myProfile.rating}★`, icon: Star, color: '#D97706', bg: '#FFFBEB' }].
          map((stat) =>
          <div
            key={stat.label}
            className="rounded-2xl p-4 border"
            style={{ background: stat.bg, borderColor: '#E5E7EB' }}>
            
                <div
              className="w-9 h-9 rounded-xl flex items-center justify-center mb-2"
              style={{ background: `${stat.color}20` }}>
              
                  <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
                </div>
                <div style={{ fontWeight: 800, fontSize: '1.3rem', color: stat.color }}>{stat.value}</div>
                <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '2px' }}>{stat.label}</div>
              </div>
          )}
          </div>

          {/* Monthly breakdown */}
          <div className="rounded-2xl border p-5" style={{ background: 'white', borderColor: '#E5E7EB' }}>
            <h3 style={{ fontWeight: 700, color: '#1E3A5F', marginBottom: '16px' }}>Monthly Earnings</h3>
            <div className="space-y-3">
              {[
            { month: 'February 2026', amount: 8500, jobs: 18, color: '#F97316' },
            { month: 'January 2026', amount: 11200, jobs: 24, color: '#2563EB' },
            { month: 'December 2025', amount: 9800, jobs: 21, color: '#7C3AED' },
            { month: 'November 2025', amount: 7400, jobs: 16, color: '#16A34A' }].
            map((row) =>
            <div key={row.month} className="flex items-center gap-3">
                  <div style={{ width: '140px', fontSize: '0.82rem', color: '#374151', flexShrink: 0 }}>
                    {row.month}
                  </div>
                  <div className="flex-1 rounded-full overflow-hidden" style={{ background: '#F1F5F9', height: '8px' }}>
                    <div
                  className="h-full rounded-full"
                  style={{
                    width: `${row.amount / 12000 * 100}%`,
                    background: row.color
                  }} />
                
                  </div>
                  <div className="text-right" style={{ width: '80px' }}>
                    <div style={{ fontWeight: 700, color: '#111827', fontSize: '0.875rem' }}>₹{row.amount.toLocaleString()}</div>
                    <div style={{ color: '#9CA3AF', fontSize: '0.7rem' }}>{row.jobs} jobs</div>
                  </div>
                </div>
            )}
            </div>
          </div>

          {/* Payout info */}
          <div
          className="rounded-2xl p-4 border flex items-start gap-3"
          style={{ background: '#EFF6FF', borderColor: '#BFDBFE' }}>
          
            <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: '#2563EB' }} />
            <div>
              <div style={{ fontWeight: 700, color: '#1E40AF', fontSize: '0.875rem' }}>
                Next Payout: ₹2,400
              </div>
              <div style={{ color: '#6B7280', fontSize: '0.82rem', marginTop: '2px' }}>
                Payouts are processed every Monday via UPI / Bank transfer. Complete more jobs to increase payout.
              </div>
            </div>
          </div>
        </div>
      }

      {/* Quote Modal */}
      {quoteModal &&
      <QuoteModal
        job={quoteModal}
        lang={lang}
        onSubmit={handleQuoteSubmit}
        onClose={() => setQuoteModal(null)} />

      }
    </div>);

}