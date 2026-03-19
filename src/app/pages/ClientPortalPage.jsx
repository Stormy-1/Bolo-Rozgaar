import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router';
import { apiCall, getToken, jobsApi } from '../../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { t } from '../utils/translations';
import {
  Sparkles, List, Clock, CheckCircle,
  ChevronRight, MapPin, Calendar, Plus,
  Camera, IndianRupee, Loader2, RefreshCw, Star,
  Phone, PhoneOff
} from
  'lucide-react';
import io from 'socket.io-client';































const STATUS_CONFIG = {
  open: { label: 'Open', color: '#2563EB', bg: '#DBEAFE' },
  matched: { label: 'Matched', color: '#D97706', bg: '#FEF3C7' },
  accepted: { label: 'Accepted', color: '#7C3AED', bg: '#EDE9FE' },
  in_progress: { label: 'In Progress', color: '#EA580C', bg: '#FFF7ED' },
  awaiting_confirmation: { label: 'Confirm Work', color: '#F97316', bg: '#FFF7ED' },
  completed: { label: 'Completed', color: '#16A34A', bg: '#DCFCE7' },
  cancelled: { label: 'Cancelled', color: '#6B7280', bg: '#F3F4F6' }
};

const SKILL_ICONS = {
  plumber: '🔧', electrician: '⚡', carpenter: '🪚', painter: '🎨',
  mechanic: '🔩', cleaner: '🧹', technician: '🛠️', other: '👷'
};



export function ClientPortalPage({ lang }) {
  const tr = t[lang];
  const navigate = useNavigate();
  const { accessToken, profile } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('jobs');
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);
  const [quotes, setQuotes] = useState([]);
  const [quotesLoading, setQuotesLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [reviewModal, setReviewModal] = useState(null);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [incomingCall, setIncomingCall] = useState(null);
  const [negotiatingQuote, setNegotiatingQuote] = useState(null);
  const [counterAmount, setCounterAmount] = useState('');
  const [counterNote, setCounterNote] = useState('');
  const socketRef = useRef(null);
  const jobsRef = useRef([]);

  // Keep jobsRef in sync with jobs state
  useEffect(() => { jobsRef.current = jobs; }, [jobs]);

  const joinRooms = useCallback((socket) => {
    const activeJobIds = (jobsRef.current || [])
      .filter(j => !['completed', 'cancelled'].includes(j.status))
      .map(j => j.id)
      .filter(Boolean);
    activeJobIds.forEach(jobId => {
      socket.emit('joinRoom', { jobId, userName: profile?.name || 'Client', role: 'client' });
      console.log('🏠 Joined room for job:', jobId);
    });
  }, [profile?.name]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchJobs = async () => {
    if (!accessToken) return;
    try {
      setLoading(true);
      const data = await jobsApi.getMyJobs();
      setJobs(data.jobs || []);
    } catch (e) {
      setError('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [accessToken]);

  // ─── Socket.IO: connect eagerly & listen for calls ─────────────────
  useEffect(() => {
    if (socketRef.current?.connected) return;

    const socket = io.connect(window.location.origin, {
      reconnectionAttempts: 5,
      transports: ['websocket', 'polling']
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('📞 Client portal socket connected:', socket.id);
      joinRooms(socket); // Join any rooms already loaded
    });

    socket.on('connect_error', (err) => {
      console.warn('Socket connection failed:', err.message);
    });

    socket.on('callRequest', (data) => {
      console.log('📲 Incoming call request!', data);
      // Only filter if we already have jobs loaded — otherwise show the overlay
      const myJobs = jobsRef.current || [];
      if (myJobs.length > 0 && data.jobId) {
        const myActiveJobIds = myJobs
          .filter(j => !['completed', 'cancelled'].includes(j.status))
          .map(j => j.id)
          .filter(Boolean);
        if (!myActiveJobIds.includes(data.jobId)) {
          console.log('📲 callRequest ignored (job not mine):', data.jobId);
          return;
        }
      }
      setIncomingCall({ jobId: data.jobId, callerName: data.name || 'Worker', from: data.from });
    });

    return () => { socket.disconnect(); socketRef.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Join rooms whenever jobs load (if socket already connected) ─────
  useEffect(() => {
    if (socketRef.current?.connected) {
      joinRooms(socketRef.current);
    }
  }, [jobs, joinRooms]);

  const fetchQuotes = async (jobId) => {
    setQuotesLoading(true);
    try {
      const data = await apiCall('GET', `/quotes/job/${jobId}`, null, accessToken || getToken());
      setQuotes(data.quotes || []);
    } finally {
      setQuotesLoading(false);
    }
  };

  const handleAcceptQuote = async (quote) => {
    try {
      await apiCall('PUT', `/quotes/${quote._id}/accept`, null, accessToken || getToken());
      await fetchJobs();
      setSelectedJob(null);
    } catch (e) {
      toast.error('Failed to accept quote');
    }
  };

  const handleCounterOffer = async (quote) => {
    if (!counterAmount || Number(counterAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    try {
      await apiCall('PUT', `/quotes/${quote._id}/counter`, {
        amount: Number(counterAmount),
        note: counterNote
      }, accessToken || getToken());

      toast.success('Counter-offer sent!');
      setNegotiatingQuote(null);
      setCounterAmount('');
      setCounterNote('');
      fetchQuotes(selectedJob.id);
    } catch (e) {
      toast.error('Failed to send counter-offer');
    }
  };

  const handleConfirmCompletion = async (job) => {
    try {
      await apiCall('POST', `/jobs/${job.id}/confirm`, null, accessToken || getToken());
      await fetchJobs();
      setReviewModal(job);
    } catch {
      toast.error('Failed to confirm completion');
    }
  };

  const handlePayment = async (job) => {
    try {
      setPaymentLoading(true);
      const token = accessToken || getToken();

      // Derive jobId — MongoDB returns _id, Mongoose virtualises it as id
      const jobId = job._id || job.id;
      if (!jobId) { alert('Cannot process payment: job ID missing'); return; }

      // Derive amount — try multiple fields, fallback ₹500
      const amount = Number(job.total_amount)
        || Number(job.accepted_quote_amount)
        || Number((job.budget_estimate || '').replace(/[^\d.]/g, ''))
        || 500;

      console.log('[Payment] job:', jobId, 'amount:', amount);

      // 1. Create order on backend
      const data = await apiCall('POST', '/payments/create-order', { job_id: jobId, amount }, token);
      console.log('[Payment] create-order response:', data);

      if (data.demo_mode) {
        await apiCall('POST', '/payments/verify', { job_id: jobId, payment_id: 'demo_' + Date.now(), demo_mode: true }, token);
        await fetchJobs();
        toast.success('Payment successful! (Demo mode — Razorpay keys not configured)');
        return;
      }

      // 2. Load Razorpay SDK once
      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://checkout.razorpay.com/v1/checkout.js';
          s.onload = resolve;
          s.onerror = () => reject(new Error('Failed to load Razorpay SDK'));
          document.body.appendChild(s);
        });
      }

      // 3. Open checkout
      await new Promise((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: data.key_id,
          amount: data.order.amount,
          currency: 'INR',
          name: 'BoloRozgaar',
          description: `Payment for ${job.required_skill} job`,
          order_id: data.order.id,
          config: {
            display: {
              blocks: {
                upi: { name: 'Pay via UPI', instruments: [{ method: 'upi' }] },
                other: { name: 'Other Methods', instruments: [{ method: 'card' }, { method: 'netbanking' }, { method: 'wallet' }] },
              },
              sequence: ['block.upi', 'block.other'],
              preferences: { show_default_blocks: true },
            },
          },
          prefill: {
            name: profile?.name || '',
            email: profile?.email || '',
            contact: profile?.phone || '',
          },
          handler: async (response) => {
            try {
              await apiCall('POST', '/payments/verify', {
                job_id: jobId,
                payment_id: response.razorpay_payment_id,
                order_id: response.razorpay_order_id,
                signature: response.razorpay_signature,
              }, token);
              await fetchJobs();
              alert('✅ Payment successful! Thank you.');
              resolve();
            } catch (err) {
              reject(err);
            }
          },
          modal: { ondismiss: () => resolve() },
          theme: { color: '#F97316' },
        });
        rzp.open();
      });
    } catch (e) {
      toast.error('Payment failed: ' + (e instanceof Error ? e.message : 'Unknown error'));
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewModal) return;
    try {
      await apiCall(
        'POST',
        '/reviews',
        { job_id: reviewModal.id, rating, comment: reviewText },
        accessToken || getToken()
      );
      setReviewModal(null);
      setReviewText('');
      setRating(5);
    } catch {
      toast.error('Failed to submit review');
    }
  };

  const activeJobs = jobs.filter((j) => !['completed', 'cancelled'].includes(j.status));
  const historyJobs = jobs.filter((j) => ['completed', 'cancelled'].includes(j.status));

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: '#1E3A5F' }}>👤 My Jobs</h1>
          <p className="text-sm mt-1" style={{ color: '#6B7280' }}>
            Welcome back, {profile?.name || 'Client'}!
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchJobs}
            className="p-2.5 rounded-xl border transition-all hover:bg-gray-50"
            style={{ borderColor: '#E5E7EB' }}>

            <RefreshCw className="w-4 h-4" style={{ color: '#6B7280' }} />
          </button>
          <button
            onClick={() => navigate('/create-job')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white font-semibold text-sm transition-all hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>

            <Plus className="w-4 h-4" /> Post Job
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl mb-6 w-fit" style={{ background: '#F1F5F9' }}>
        {[
          { key: 'jobs', label: `Active (${activeJobs.length})`, icon: <Sparkles className="w-4 h-4" /> },
          { key: 'history', label: `History (${historyJobs.length})`, icon: <List className="w-4 h-4" /> }].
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

              {tb.icon} {tb.label}
            </button>
          )}
      </div>

      {loading ?
        <div className="flex flex-col items-center py-16">
          <Loader2 className="w-8 h-8 animate-spin mb-3" style={{ color: '#F97316' }} />
          <p style={{ color: '#6B7280' }}>Loading your jobs...</p>
        </div> :
        error ?
          <div className="text-center py-8">
            <p style={{ color: '#DC2626' }}>{error}</p>
            <button onClick={fetchJobs} className="mt-3 px-4 py-2 rounded-xl border text-sm" style={{ borderColor: '#E5E7EB' }}>Retry</button>
          </div> :

          <div className="space-y-4">
            {(tab === 'jobs' ? activeJobs : historyJobs).length === 0 ?
              <div className="rounded-2xl p-10 text-center border" style={{ background: 'white', borderColor: '#E5E7EB' }}>
                <div className="text-4xl mb-3">{tab === 'jobs' ? '📋' : '📁'}</div>
                <div className="font-bold mb-2" style={{ color: '#374151' }}>
                  {tab === 'jobs' ? 'No active jobs' : 'No completed jobs yet'}
                </div>
                <p className="text-sm mb-4" style={{ color: '#9CA3AF' }}>
                  {tab === 'jobs' ? 'Post your first job to get started' : 'Your completed jobs will appear here'}
                </p>
                {tab === 'jobs' &&
                  <button
                    onClick={() => navigate('/create-job')}
                    className="px-6 py-2.5 rounded-xl text-white font-semibold"
                    style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>

                    Post a Job
                  </button>
                }
              </div> :

              (tab === 'jobs' ? activeJobs : historyJobs).map((job) =>
                <JobCard
                  key={job.id}
                  job={job}
                  onViewQuotes={() => { setSelectedJob(job); fetchQuotes(job.id); }}
                  onConfirmCompletion={handleConfirmCompletion}
                  onPay={handlePayment}
                  paymentLoading={paymentLoading} />

              )
            }
          </div>
      }

      {/* Quotes Modal */}
      {selectedJob &&
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)' }}>
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b" style={{ background: '#FFF7ED', borderColor: '#FED7AA' }}>
              <h3 className="font-bold" style={{ color: '#1E3A5F' }}>
                Quotes & Bargains for {selectedJob.required_skill} job
              </h3>
              <button onClick={() => setSelectedJob(null)} className="text-2xl leading-none" style={{ color: '#9CA3AF' }}>×</button>
            </div>
            <div className="p-5 max-h-96 overflow-y-auto">
              {quotesLoading ?
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" style={{ color: '#F97316' }} /></div> :
                quotes.length === 0 ?
                  <div className="text-center py-8">
                    <div className="text-3xl mb-2">💬</div>
                    <p style={{ color: '#6B7280' }}>No quotes or bargains yet. Workers will submit offers soon.</p>
                  </div> :

                  <div className="space-y-3">
                    {quotes.map((q) =>
                      <div key={q._id} className="rounded-2xl p-4 border" style={{ background: q.status === 'accepted' ? '#F0FDF4' : '#FFF7ED', borderColor: q.status === 'accepted' ? '#86EFAC' : '#FED7AA' }}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-sm" style={{ color: '#111827' }}>{q.worker_name}</div>
                            <div className="text-xs mt-0.5" style={{ color: '#6B7280' }}>
                              {q.includes_material ? '✓ Material included' : '+ Material extra'}
                            </div>
                            {q.note && <div className="text-xs mt-1 italic" style={{ color: '#374151' }}>"{q.note}"</div>}
                            {q.ai_flag_lowball && <div className="text-xs mt-1" style={{ color: '#D97706' }}>⚠️ Unusually low price</div>}
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div className="font-bold text-lg" style={{ color: '#EA580C' }}>₹{q.amount}</div>
                            {q.status === 'accepted' ?
                              <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#DCFCE7', color: '#16A34A' }}>✓ Accepted</span> :
                              q.status === 'rejected' ?
                                <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#F3F4F6', color: '#6B7280' }}>✗ Rejected</span> :
                                (
                                  <div className="mt-2 space-y-2">
                                    <button
                                      onClick={() => handleAcceptQuote(q)}
                                      className="w-full px-3 py-1.5 rounded-xl text-white text-xs font-bold"
                                      style={{ background: '#16A34A' }}>
                                      Accept
                                    </button>
                                    <button
                                      onClick={() => {
                                        setNegotiatingQuote(q);
                                        setCounterAmount(String(q.amount));
                                      }}
                                      className="w-full px-3 py-1.5 rounded-xl border text-xs font-bold"
                                      style={{ borderColor: '#3B82F6', color: '#2563EB', background: 'white' }}>
                                      Re-negotiate
                                    </button>
                                  </div>
                                )
                            }
                          </div>
                        </div>

                        {negotiatingQuote?._id === q._id && (
                          <div className="mt-4 pt-4 border-t space-y-3" style={{ borderColor: '#FED7AA' }}>
                            <div>
                              <label className="block text-[10px] font-bold uppercase mb-1" style={{ color: '#9CA3AF' }}>Your Counter Price</label>
                              <div className="relative">
                                <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5" style={{ color: '#9CA3AF' }} />
                                <input
                                  type="number"
                                  value={counterAmount}
                                  onChange={(e) => setCounterAmount(e.target.value)}
                                  className="w-full pl-8 pr-3 py-2 rounded-xl border text-sm font-bold outline-none"
                                  style={{ borderColor: '#E5E7EB' }}
                                />
                              </div>
                            </div>
                            <textarea
                              placeholder="Add a note (optional)"
                              value={counterNote}
                              onChange={(e) => setCounterNote(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border text-xs outline-none resize-none"
                              rows={2}
                              style={{ borderColor: '#E5E7EB' }}
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => setNegotiatingQuote(null)}
                                className="flex-1 py-2 rounded-xl border text-xs font-bold"
                                style={{ borderColor: '#E5E7EB', color: '#6B7280' }}>
                                Cancel
                              </button>
                              <button
                                onClick={() => handleCounterOffer(q)}
                                className="flex-[2] py-2 rounded-xl text-white text-xs font-bold"
                                style={{ background: '#2563EB' }}>
                                Send Offer
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
              }
            </div>
          </div>
        </div>
      }

      {/* Review Modal */}
      {reviewModal &&
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)' }}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b" style={{ background: '#FFF7ED', borderColor: '#FED7AA' }}>
              <h3 className="font-bold" style={{ color: '#1E3A5F' }}>Rate the Worker</h3>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((s) =>
                  <button key={s} onClick={() => setRating(s)}>
                    <Star className="w-8 h-8" style={{ color: s <= rating ? '#F59E0B' : '#E5E7EB', fill: s <= rating ? '#F59E0B' : 'none' }} />
                  </button>
                )}
              </div>
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Write a review (optional)"
                rows={3}
                className="w-full px-4 py-3 rounded-xl border outline-none resize-none"
                style={{ borderColor: '#E5E7EB' }} />

              <div className="flex gap-3">
                <button onClick={() => setReviewModal(null)} className="flex-1 py-2.5 rounded-xl border font-semibold" style={{ borderColor: '#E5E7EB', color: '#6B7280' }}>Skip</button>
                <button onClick={handleSubmitReview} className="flex-1 py-2.5 rounded-xl text-white font-bold" style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>Submit Review</button>
              </div>
            </div>
          </div>
        </div>
      }

      {/* ─── Incoming Call Overlay ─── */}
      {incomingCall && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: 'rgba(15, 23, 42, 0.95)', backdropFilter: 'blur(8px)' }}>
          <div className="text-center max-w-sm w-full">
            {/* Pulsing phone icon */}
            <div className="relative w-28 h-28 mx-auto mb-8">
              <div className="absolute inset-0 rounded-full animate-ping"
                style={{ background: 'rgba(249,115,22,0.2)' }} />
              <div className="absolute inset-0 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(249,115,22,0.15)' }}>
                <Phone size={48} className="animate-pulse" style={{ color: '#F97316' }} />
              </div>
            </div>

            <h2 className="text-white text-2xl font-bold mb-2">
              {incomingCall.callerName} is calling...
            </h2>
            <p className="text-slate-400 mb-10 text-lg">Incoming voice call</p>

            <div className="flex gap-4 justify-center">
              <button
                onClick={() => setIncomingCall(null)}
                className="flex-1 max-w-[150px] py-4 rounded-2xl text-white font-bold text-lg flex items-center justify-center gap-2 transition-all active:scale-95"
                style={{ background: 'linear-gradient(135deg, #EF4444, #DC2626)', boxShadow: '0 6px 20px rgba(239,68,68,0.4)' }}>
                <PhoneOff size={24} /> Reject
              </button>
              <button
                onClick={() => {
                  const jobId = incomingCall.jobId;
                  const name = profile?.name || 'Client';
                  setIncomingCall(null);
                  navigate(`/call/${jobId}?role=client&name=${encodeURIComponent(name)}`);
                }}
                className="flex-1 max-w-[150px] py-4 rounded-2xl text-white font-bold text-lg flex items-center justify-center gap-2 transition-all active:scale-95"
                style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)', boxShadow: '0 6px 20px rgba(22,163,74,0.4)' }}>
                <Phone size={24} /> Answer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>);

}

function JobCard({ job, onViewQuotes, onConfirmCompletion, onPay, paymentLoading





}) {
  const status = STATUS_CONFIG[job.status] || STATUS_CONFIG.open;

  return (
    <div
      className="rounded-2xl border overflow-hidden"
      style={{
        background: 'white',
        borderColor: job.urgency === 'emergency' ? '#FCA5A5' : '#E5E7EB',
        borderWidth: job.urgency === 'emergency' ? '2px' : '1px'
      }}>

      {job.urgency === 'emergency' &&
        <div className="px-4 py-1.5 flex items-center gap-2" style={{ background: '#DC2626' }}>
          <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          <span className="text-white font-semibold text-xs">EMERGENCY JOB</span>
        </div>
      }

      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0" style={{ background: '#FFF7ED' }}>
              {SKILL_ICONS[job.required_skill || 'other'] || '👷'}
            </div>
            <div>
              <div className="font-bold" style={{ color: '#111827' }}>
                {job.required_skill ? job.required_skill.charAt(0).toUpperCase() + job.required_skill.slice(1) : 'Worker'} Required
              </div>
              <div className="text-sm mt-0.5" style={{ color: '#6B7280' }}>
                {(job.issue_text || "").slice(0, 80)}{(job.issue_text || "").length > 80 ? '...' : ''}
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold flex-shrink-0" style={{ background: status.bg, color: status.color }}>
            {status.label}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 mb-3">
          <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full" style={{ background: '#F8FAFC', color: '#475569' }}>
            <Calendar className="w-3 h-3" /> {job.preferred_date}
          </span>
          <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full" style={{ background: '#F8FAFC', color: '#475569' }}>
            <Clock className="w-3 h-3" /> {job.preferred_time}
          </span>
          {job.location_text &&
            <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full" style={{ background: '#F8FAFC', color: '#475569' }}>
              <MapPin className="w-3 h-3" /> {job.location_text}
            </span>
          }
          {job.budget_estimate !== 'TBD' &&
            <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full" style={{ background: '#F0FDF4', color: '#16A34A' }}>
              <IndianRupee className="w-3 h-3" /> {job.budget_estimate}
            </span>
          }
        </div>

        <div className="flex items-center justify-between border-t pt-3" style={{ borderColor: '#F3F4F6' }}>
          <div className="text-xs" style={{ color: '#9CA3AF' }}>
            {new Date(job.created_at).toLocaleDateString('en-IN')} · {job.quotes_count} quote(s)
          </div>
          <div className="flex gap-2">
            {job.quotes_count > 0 &&
              <button
                onClick={onViewQuotes}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all hover:bg-orange-50"
                style={{ color: '#EA580C', border: '1px solid #FED7AA' }}>

                {job.quotes_count} Quote{job.quotes_count > 1 ? 's' : ''} <ChevronRight className="w-3 h-3" />
              </button>
            }

            {/* Confirm completion */}
            {job.status === 'awaiting_confirmation' &&
              <div className="space-y-2">
                {job.completion_photo_url &&
                  <a href={job.completion_photo_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-xl" style={{ background: '#EFF6FF', color: '#2563EB' }}>
                    <Camera className="w-3.5 h-3.5" /> View Photo
                  </a>
                }
                <button
                  onClick={() => onConfirmCompletion(job)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-white"
                  style={{ background: '#16A34A' }}>

                  <CheckCircle className="w-3.5 h-3.5" /> Confirm Done
                </button>
              </div>
            }

            {/* Pay button */}
            {job.status === 'completed' && job.payment_status !== 'PAID' &&
              <button
                onClick={() => onPay(job)}
                disabled={paymentLoading}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)' }}>

                {paymentLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <IndianRupee className="w-3.5 h-3.5" />}
                Pay ₹{job.accepted_quote_amount || '—'}
              </button>
            }

            {job.status === 'completed' && job.payment_status === 'PAID' &&
              <span className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold" style={{ background: '#DCFCE7', color: '#16A34A' }}>
                <CheckCircle className="w-3.5 h-3.5" /> Paid
              </span>
            }
          </div>
        </div>
      </div>
    </div>);

}