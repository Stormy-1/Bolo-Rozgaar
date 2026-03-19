import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { apiCall, API_BASE } from '../../lib/api';
import { useAuth } from '../context/AuthContext';
import { t } from '../utils/translations';
import {
  Briefcase, MessageSquare, TrendingUp, Star, MapPin, Clock,
  Calendar, CheckCircle, X,
  IndianRupee, Loader2, RefreshCw, ToggleLeft, ToggleRight, Camera
} from
  'lucide-react';


























const URGENCY_CONFIG = {
  emergency: { label: '🚨 Emergency', color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5' },
  high: { label: '⚡ Urgent', color: '#D97706', bg: '#FFFBEB', border: '#FCD34D' },
  normal: { label: '📅 Scheduled', color: '#16A34A', bg: '#F0FDF4', border: '#86EFAC' }
};

const SKILL_ICONS = {
  plumber: '🔧', electrician: '⚡', carpenter: '🪚', painter: '🎨',
  mechanic: '🔩', cleaner: '🧹', technician: '🛠️', other: '👷'
};



export function WorkerPortalPage({ lang }) {
  const tr = t[lang];
  const navigate = useNavigate();
  const { accessToken, profile, workerProfile, setWorkerProfile, refreshProfile } = useAuth();
  const [tab, setTab] = useState('jobs');
  const [jobs, setJobs] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quoteModal, setQuoteModal] = useState(null);
  const [quotePrice, setQuotePrice] = useState('');
  const [quoteNote, setQuoteNote] = useState('');
  const [includeMaterial, setIncludeMaterial] = useState(true);
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [acceptingJob, setAcceptingJob] = useState('');
  const [availToggling, setAvailToggling] = useState(false);
  const [completionJob, setCompletionJob] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const fetchJobs = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data = await apiCall('GET', '/jobs/feed', null, accessToken);
      setJobs(data.jobs || []);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  const fetchMyQuotes = useCallback(async () => {
    if (!accessToken) return;
    const data = await apiCall('GET', '/quotes/my', null, accessToken);
    setQuotes(data.quotes || []);
  }, [accessToken]);

  useEffect(() => {
    fetchJobs();
    fetchMyQuotes();
  }, [fetchJobs, fetchMyQuotes]);

  // Check onboarding
  useEffect(() => {
    if (!loading && workerProfile && !workerProfile.onboarding_complete) {
      navigate('/worker-onboarding', { replace: true });
    }
  }, [workerProfile, loading, navigate]);

  const toggleAvailability = async () => {
    if (!workerProfile || availToggling) return;
    setAvailToggling(true);
    try {
      const newVal = !workerProfile.is_available;
      await apiCall('PUT', '/workers/availability', { is_available: newVal }, accessToken);
      setWorkerProfile({ ...workerProfile, is_available: newVal });
    } finally {
      setAvailToggling(false);
    }
  };

  const handleAcceptJob = async (jobId) => {
    setAcceptingJob(jobId);
    try {
      await apiCall('PUT', `/jobs/${jobId}/status`, { status: 'accepted', assigned_worker_id: profile?.id }, accessToken);
      await fetchJobs();
    } finally {
      setAcceptingJob('');
    }
  };

  const handleSubmitQuote = async () => {
    if (!quoteModal || !quotePrice) return;
    setSubmittingQuote(true);
    try {
      await apiCall('POST', '/quotes', {
        job_id: quoteModal.id,
        amount: Number(quotePrice),
        includes_material: includeMaterial,
        note: quoteNote
      }, accessToken);
      setQuoteModal(null);
      setQuotePrice('');
      setQuoteNote('');
      await fetchMyQuotes();
    } finally {
      setSubmittingQuote(false);
    }
  };

  const handlePhotoUpload = async () => {
    if (!completionJob || !photoFile) return;
    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append('photo', photoFile);
      const res = await fetch(`${API_BASE}/jobs/${completionJob}/complete`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: formData
      });
      if (!res.ok) throw new Error('Upload failed');
      setCompletionJob(null);
      setPhotoFile(null);
      await fetchJobs();
      alert('✅ Completion photo uploaded! Waiting for client confirmation.');
    } catch (e) {
      alert('Upload failed');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const emergencyJobs = jobs.filter((j) => j.urgency === 'emergency');
  const normalJobs = jobs.filter((j) => j.urgency !== 'emergency');

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Worker profile banner */}
      <div
        className="rounded-2xl p-5 mb-6 border"
        style={{ background: 'linear-gradient(135deg, #1E3A5F, #2D5499)', borderColor: '#2D5499' }}>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="relative">
            {workerProfile?.profile_photo_url ?
              <img src={workerProfile.profile_photo_url} alt="Profile" className="w-14 h-14 rounded-full object-cover border-2 border-white" /> :

              <div className="w-14 h-14 rounded-full flex items-center justify-center text-2xl border-2 border-white" style={{ background: 'rgba(255,255,255,0.1)' }}>👷</div>
            }
            <div
              className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-white"
              style={{ background: workerProfile?.is_available ? '#4ADE80' : '#6B7280' }} />

          </div>

          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-lg">{profile?.name || 'Worker'}</span>
              <CheckCircle className="w-4 h-4" style={{ color: '#60A5FA' }} />
            </div>
            <div style={{ color: '#94A3B8', fontSize: '0.82rem' }}>
              {workerProfile?.skills?.join(', ') || 'Skills not set'} · {workerProfile?.service_radius || 10}km radius
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Stats */}
            <div className="text-center">
              <div style={{ color: '#F97316', fontWeight: 800, fontSize: '1.2rem' }}>{workerProfile?.rating?.toFixed(1) || '—'}★</div>
              <div style={{ color: '#94A3B8', fontSize: '0.7rem' }}>Rating</div>
            </div>
            <div className="text-center">
              <div style={{ color: '#60A5FA', fontWeight: 800, fontSize: '1.2rem' }}>{workerProfile?.jobs_completed || 0}</div>
              <div style={{ color: '#94A3B8', fontSize: '0.7rem' }}>Jobs</div>
            </div>

            {/* Availability toggle */}
            <div className="flex flex-col items-center gap-1">
              <button
                onClick={toggleAvailability}
                disabled={availToggling}
                className="flex items-center gap-2 px-3 py-2 rounded-xl transition-all"
                style={{
                  background: workerProfile?.is_available ? 'rgba(74,222,128,0.2)' : 'rgba(107,114,128,0.2)',
                  border: `2px solid ${workerProfile?.is_available ? '#4ADE80' : '#6B7280'}`
                }}>

                {availToggling ?
                  <Loader2 className="w-5 h-5 animate-spin" style={{ color: '#94A3B8' }} /> :
                  workerProfile?.is_available ?
                    <ToggleRight className="w-6 h-6" style={{ color: '#4ADE80' }} /> :

                    <ToggleLeft className="w-6 h-6" style={{ color: '#6B7280' }} />
                }
                <span className="text-xs font-bold" style={{ color: workerProfile?.is_available ? '#4ADE80' : '#9CA3AF' }}>
                  {workerProfile?.is_available ? 'Available' : 'Offline'}
                </span>
              </button>
              <span style={{ color: '#94A3B8', fontSize: '0.65rem' }}>Tap to toggle</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl mb-6 w-fit" style={{ background: '#F1F5F9' }}>
        {[
          { key: 'jobs', label: `Jobs (${jobs.length})`, icon: <Briefcase className="w-4 h-4" /> },
          { key: 'quotes', label: `Quotes (${quotes.length})`, icon: <MessageSquare className="w-4 h-4" /> },
          { key: 'earnings', label: 'Earnings', icon: <TrendingUp className="w-4 h-4" /> }].
          map((tb) =>
            <button
              key={tb.key}
              onClick={() => setTab(tb.key)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg transition-all text-sm"
              style={{
                background: tab === tb.key ? 'white' : 'transparent',
                color: tab === tb.key ? '#EA580C' : '#6B7280',
                fontWeight: tab === tb.key ? 700 : 400,
                boxShadow: tab === tb.key ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
              }}>

              {tb.icon}
              <span className="hidden sm:inline">{tb.label}</span>
              <span className="sm:hidden">{tb.key === 'jobs' ? 'Jobs' : tb.key === 'quotes' ? 'Quotes' : 'Earn'}</span>
            </button>
          )}
      </div>

      {/* ─── Jobs Tab ─── */}
      {tab === 'jobs' &&
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-bold" style={{ color: '#1E3A5F' }}>Job Feed</h2>
            <button onClick={fetchJobs} className="p-2 rounded-xl border transition-all hover:bg-gray-50" style={{ borderColor: '#E5E7EB' }}>
              <RefreshCw className="w-4 h-4" style={{ color: '#6B7280' }} />
            </button>
          </div>

          {loading ?
            <div className="flex flex-col items-center py-16">
              <Loader2 className="w-8 h-8 animate-spin mb-3" style={{ color: '#F97316' }} />
              <p style={{ color: '#6B7280' }}>Loading job feed...</p>
            </div> :
            jobs.length === 0 ?
              <div className="rounded-2xl p-10 text-center border" style={{ background: 'white', borderColor: '#E5E7EB' }}>
                <div className="text-4xl mb-3">🎉</div>
                <div className="font-bold mb-2" style={{ color: '#374151' }}>No open jobs right now</div>
                <p className="text-sm" style={{ color: '#9CA3AF' }}>New jobs matching your skills will appear here. Stay available!</p>
              </div> :

              <div className="space-y-4">
                {/* Emergency jobs first */}
                {emergencyJobs.map((job) =>
                  <JobFeedCard
                    key={job.id}
                    job={job}
                    onAccept={() => handleAcceptJob(job.id)}
                    onQuote={() => setQuoteModal(job)}
                    onComplete={() => setCompletionJob(job.id)}
                    accepting={acceptingJob === job.id} />

                )}
                {normalJobs.map((job) =>
                  <JobFeedCard
                    key={job.id}
                    job={job}
                    onAccept={() => handleAcceptJob(job.id)}
                    onQuote={() => setQuoteModal(job)}
                    onComplete={() => setCompletionJob(job.id)}
                    accepting={acceptingJob === job.id} />

                )}
              </div>
          }
        </div>
      }

      {/* ─── Quotes Tab ─── */}
      {tab === 'quotes' &&
        <div className="space-y-4">
          {quotes.length === 0 ?
            <div className="rounded-2xl p-10 text-center border" style={{ background: 'white', borderColor: '#E5E7EB' }}>
              <div className="text-4xl mb-3">💬</div>
              <div className="font-bold mb-2" style={{ color: '#374151' }}>No quotes sent yet</div>
              <p className="text-sm" style={{ color: '#9CA3AF' }}>Send quotes on jobs to win work</p>
            </div> :

            quotes.map((q) =>
              <div key={q.id} className="rounded-2xl border p-4" style={{ background: 'white', borderColor: '#E5E7EB' }}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm mb-0.5" style={{ color: '#111827' }}>Job #{q.job_id.slice(-6)}</div>
                    <div className="text-xs" style={{ color: '#6B7280' }}>
                      {q.includes_material ? '✓ Material included' : '+ Material extra'}
                    </div>
                    {q.note && <div className="text-xs mt-1 italic" style={{ color: '#374151' }}>"{q.note}"</div>}
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-lg" style={{ color: '#EA580C' }}>₹{q.amount}</div>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        background: q.status === 'accepted' ? '#DCFCE7' : '#FFF7ED',
                        color: q.status === 'accepted' ? '#16A34A' : '#D97706'
                      }}>

                      {q.status === 'accepted' ? '✓ Accepted' : '⏳ Pending'}
                    </span>
                  </div>
                </div>
                <div className="text-xs mt-2" style={{ color: '#9CA3AF' }}>
                  {new Date(q.created_at).toLocaleDateString('en-IN')}
                </div>
              </div>
            )
          }
        </div>
      }

      {/* ─── Earnings Tab ─── */}
      {tab === 'earnings' &&
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { label: 'Jobs Done', value: String(workerProfile?.jobs_completed || 0), icon: Briefcase, color: '#F97316', bg: '#FFF7ED' },
              { label: 'Rating', value: workerProfile?.rating ? `${workerProfile.rating.toFixed(1)}★` : '—', icon: Star, color: '#D97706', bg: '#FFFBEB' },
              { label: 'On-time Rate', value: `${workerProfile?.on_time_rate || 100}%`, icon: Clock, color: '#16A34A', bg: '#F0FDF4' }].
              map((stat) =>
                <div key={stat.label} className="rounded-2xl p-4 border" style={{ background: stat.bg, borderColor: '#E5E7EB' }}>
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-2" style={{ background: `${stat.color}20` }}>
                    <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
                  </div>
                  <div className="font-bold text-xl" style={{ color: stat.color }}>{stat.value}</div>
                  <div className="text-xs mt-0.5" style={{ color: '#6B7280' }}>{stat.label}</div>
                </div>
              )}
          </div>

          <div className="rounded-2xl p-5 border" style={{ background: 'white', borderColor: '#E5E7EB' }}>
            <h3 className="font-bold mb-3" style={{ color: '#1E3A5F' }}>Accepted Quotes Earnings</h3>
            {quotes.filter((q) => q.status === 'accepted').length === 0 ?
              <p className="text-sm text-center py-6" style={{ color: '#9CA3AF' }}>No accepted quotes yet. Win jobs to see earnings here!</p> :

              <div className="space-y-3">
                {quotes.filter((q) => q.status === 'accepted').map((q) =>
                  <div key={q.id} className="flex items-center justify-between p-3 rounded-xl" style={{ background: '#F0FDF4', border: '1px solid #86EFAC' }}>
                    <div className="text-sm font-semibold" style={{ color: '#111827' }}>Job #{q.job_id.slice(-6)}</div>
                    <div className="font-bold" style={{ color: '#16A34A' }}>₹{q.amount}</div>
                  </div>
                )}
                <div className="pt-2 border-t flex justify-between items-center" style={{ borderColor: '#E5E7EB' }}>
                  <span className="font-semibold text-sm" style={{ color: '#374151' }}>Total Earned</span>
                  <span className="font-bold text-lg" style={{ color: '#16A34A' }}>
                    ₹{quotes.filter((q) => q.status === 'accepted').reduce((sum, q) => sum + q.amount, 0).toLocaleString()}
                  </span>
                </div>
              </div>
            }
          </div>

          <div className="rounded-2xl p-4 border flex items-start gap-3" style={{ background: '#EFF6FF', borderColor: '#BFDBFE' }}>
            <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: '#2563EB' }} />
            <div>
              <div className="font-bold text-sm" style={{ color: '#1E40AF' }}>Payouts via UPI / Bank Transfer</div>
              <p className="text-xs mt-1" style={{ color: '#6B7280' }}>Payments are released after client confirms job completion. Processed every Monday.</p>
            </div>
          </div>
        </div>
      }

      {/* Quote Modal */}
      {quoteModal &&
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)' }}>
          <div className="rounded-2xl overflow-hidden w-full max-w-md shadow-2xl" style={{ background: 'white' }}>
            <div className="px-5 py-4 flex items-center justify-between border-b" style={{ borderColor: '#FED7AA', background: '#FFF7ED' }}>
              <h3 className="font-bold" style={{ color: '#1E3A5F' }}>Bargain / Send Quote</h3>
              <button onClick={() => setQuoteModal(null)}><X className="w-5 h-5" style={{ color: '#9CA3AF' }} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="p-3 rounded-xl border" style={{ background: '#F8FAFC', borderColor: '#E5E7EB' }}>
                <div className="font-semibold text-sm" style={{ color: '#111827' }}>
                  {SKILL_ICONS[quoteModal.required_skill]} {quoteModal.required_skill} — {quoteModal.issue_text.slice(0, 60)}...
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>
                  Your Price (₹) * <span className="text-xs font-normal" style={{ color: '#F97316' }}>(Auto-accepts if &le; budget)</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-semibold" style={{ color: '#9CA3AF' }}>₹</span>
                  <input
                    type="number"
                    value={quotePrice}
                    onChange={(e) => setQuotePrice(e.target.value)}
                    placeholder="e.g. 800"
                    className="w-full pl-8 pr-4 py-3 rounded-xl border outline-none focus:ring-2 focus:ring-orange-300"
                    style={{ borderColor: '#E5E7EB' }} />

                </div>
              </div>

              <div className="flex gap-3">
                {[{ val: true, label: '✓ Material included' }, { val: false, label: '+ Material extra' }].map(({ val, label }) =>
                  <button
                    key={String(val)}
                    onClick={() => setIncludeMaterial(val)}
                    className="flex-1 py-2.5 rounded-xl border transition-all text-sm"
                    style={{
                      borderColor: includeMaterial === val ? '#F97316' : '#E5E7EB',
                      background: includeMaterial === val ? '#FFF7ED' : 'white',
                      color: includeMaterial === val ? '#EA580C' : '#374151',
                      fontWeight: includeMaterial === val ? 700 : 400
                    }}>

                    {label}
                  </button>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>Note (optional)</label>
                <textarea
                  value={quoteNote}
                  onChange={(e) => setQuoteNote(e.target.value)}
                  rows={2}
                  placeholder="e.g. Can come in 30 mins"
                  className="w-full px-3 py-2.5 rounded-xl border outline-none resize-none"
                  style={{ borderColor: '#E5E7EB', fontSize: '0.875rem' }} />

              </div>

              <div className="flex gap-3">
                <button onClick={() => setQuoteModal(null)} className="flex-1 py-2.5 rounded-xl border font-semibold" style={{ borderColor: '#E5E7EB', color: '#6B7280' }}>Cancel</button>
                <button
                  onClick={handleSubmitQuote}
                  disabled={submittingQuote || !quotePrice}
                  className="flex-1 py-2.5 rounded-xl text-white font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>

                  {submittingQuote ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Submit Quote
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      {/* Completion Photo Modal */}
      {completionJob &&
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)' }}>
          <div className="rounded-2xl overflow-hidden w-full max-w-md shadow-2xl" style={{ background: 'white' }}>
            <div className="px-5 py-4 flex items-center justify-between border-b" style={{ borderColor: '#FED7AA', background: '#FFF7ED' }}>
              <h3 className="font-bold" style={{ color: '#1E3A5F' }}>📸 Upload Completion Photo</h3>
              <button onClick={() => { setCompletionJob(null); setPhotoFile(null); }}><X className="w-5 h-5" style={{ color: '#9CA3AF' }} /></button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm" style={{ color: '#6B7280' }}>Upload a photo of completed work. Client will review and confirm.</p>

              <label className="block cursor-pointer">
                <div
                  className="rounded-2xl border-2 border-dashed p-8 text-center transition-all hover:bg-orange-50"
                  style={{ borderColor: photoFile ? '#F97316' : '#E5E7EB' }}>

                  {photoFile ?
                    <div>
                      <Camera className="w-8 h-8 mx-auto mb-2" style={{ color: '#F97316' }} />
                      <p className="text-sm font-semibold" style={{ color: '#EA580C' }}>{photoFile.name}</p>
                      <p className="text-xs mt-1" style={{ color: '#9CA3AF' }}>Tap to change</p>
                    </div> :

                    <div>
                      <Camera className="w-8 h-8 mx-auto mb-2" style={{ color: '#9CA3AF' }} />
                      <p className="text-sm font-semibold" style={{ color: '#374151' }}>Select Photo</p>
                      <p className="text-xs mt-1" style={{ color: '#9CA3AF' }}>JPG, PNG up to 10MB</p>
                    </div>
                  }
                </div>
                <input type="file" accept="image/*" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} className="hidden" />
              </label>

              <div className="flex gap-3">
                <button onClick={() => { setCompletionJob(null); setPhotoFile(null); }} className="flex-1 py-2.5 rounded-xl border font-semibold" style={{ borderColor: '#E5E7EB', color: '#6B7280' }}>Cancel</button>
                <button
                  onClick={handlePhotoUpload}
                  disabled={!photoFile || uploadingPhoto}
                  className="flex-1 py-2.5 rounded-xl text-white font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)' }}>

                  {uploadingPhoto ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                  {uploadingPhoto ? 'Uploading...' : 'Submit Completion'}
                </button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>);

}

function JobFeedCard({ job, onAccept, onQuote, onComplete, accepting

}) {
  const [expanded, setExpanded] = useState(false);
  const urgency = URGENCY_CONFIG[job.urgency];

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
          <span className="text-white font-bold text-xs">🚨 EMERGENCY — Client needs help now!</span>
        </div>
      }

      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0" style={{ background: '#FFF7ED' }}>
            {SKILL_ICONS[job.required_skill] || '👷'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-bold" style={{ color: '#111827' }}>{job.required_skill.charAt(0).toUpperCase() + job.required_skill.slice(1)} Needed</div>
                <div className="text-sm mt-0.5" style={{ color: '#6B7280' }}>{job.issue_text.slice(0, 70)}...</div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold flex-shrink-0 border" style={{ background: urgency.bg, color: urgency.color, borderColor: urgency.border }}>
                {urgency.label}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 mt-2">
              <span className="flex items-center gap-1 text-xs" style={{ color: '#6B7280' }}>
                <Calendar className="w-3.5 h-3.5" /> {job.preferred_date}
              </span>
              <span className="flex items-center gap-1 text-xs" style={{ color: '#6B7280' }}>
                <Clock className="w-3.5 h-3.5" /> {job.preferred_time}
              </span>
              {job.location_text &&
                <span className="flex items-center gap-1 text-xs" style={{ color: '#6B7280' }}>
                  <MapPin className="w-3.5 h-3.5" /> {job.location_text}
                </span>
              }
              <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: '#16A34A' }}>
                <IndianRupee className="w-3.5 h-3.5" /> {job.budget_estimate}
              </span>
            </div>
          </div>
        </div>

        {/* Big action buttons */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={onAccept}
            disabled={accepting}
            className="flex-1 py-3 rounded-xl text-white font-bold flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)', fontSize: '0.9rem' }}>

            {accepting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
            Accept Job
          </button>
          <button
            onClick={onQuote}
            className="flex-1 py-3 rounded-xl border font-bold flex items-center justify-center gap-2 transition-all hover:bg-orange-50"
            style={{ borderColor: '#F97316', color: '#EA580C', fontSize: '0.9rem' }}>

            <MessageSquare className="w-4 h-4" /> Bargain / Send Quote
          </button>
        </div>

        {job.status === 'accepted' &&
          <button
            onClick={onComplete}
            className="w-full mt-2 py-2.5 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 transition-all hover:bg-blue-50"
            style={{ borderColor: '#BFDBFE', color: '#2563EB' }}>

            <Camera className="w-4 h-4" /> Upload Completion Photo
          </button>
        }
      </div>
    </div>);

}