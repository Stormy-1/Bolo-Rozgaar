import { useState, useEffect, useCallback, useContext } from 'react';
import { useNavigate } from 'react-router';
import { Loader2, RefreshCw, Search, MessageSquare, Volume2, Settings } from 'lucide-react';
import { workerDashboardApi } from '../../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { NegotiateModal } from '../../components/worker/NegotiateModal';
import { JobCard } from '../../components/worker/JobCard';
import { MyNegotiations } from '../../components/worker/MyNegotiations';
import { LanguageContext } from '../../context/LanguageContext';
import { t } from '../../utils/translations';
import { JobVoiceReader } from '../../components/worker/JobVoiceReader';

export function WorkerAvailableJobs() {
  const { workerProfile } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const professionId = workerProfile?.profession_id?._id || workerProfile?.profession_id;
  const workerId = workerProfile?._id;
  const { lang } = useContext(LanguageContext) || { lang: 'en' };
  const tr = t[lang] || t.en;
  const workerLang = workerProfile?.user_id?.language_preference || 'hi';

  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState([]);
  const [accepting, setAccepting] = useState('');
  const [negotiatingJob, setNegotiatingJob] = useState(null);
  const [activeTab, setActiveTab] = useState('available'); // 'available' | 'negotiations'
  const [voiceReaderOpen, setVoiceReaderOpen] = useState(false);
  const [highlightedJobId, setHighlightedJobId] = useState(null);

  const fetchAvailable = useCallback(async () => {
    if (!professionId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [availableData, dashData] = await Promise.all([
        workerDashboardApi.getAvailableJobs(professionId),
        workerId
          ? workerDashboardApi.getDashboard(workerId)
          : Promise.resolve({ current_jobs: [] }),
      ]);

      const availableJobs = Array.isArray(availableData) ? availableData : [];
      const dashboardJobs = (dashData?.current_jobs || []).filter(
        (j) => j.job_status === 'pending' || j.job_status === 'assigned',
      );

      // Merge, de-duplicate by _id
      const combined = [...availableJobs];
      dashboardJobs.forEach((dj) => {
        if (!combined.find((c) => c._id === dj._id)) combined.push(dj);
      });

      setJobs(combined);
    } catch (err) {
      console.error('Failed to fetch jobs:', err);
    } finally {
      setLoading(false);
    }
  }, [professionId, workerId]);

  useEffect(() => {
    fetchAvailable();
  }, [fetchAvailable]);

  // Auto-open voice reader once per session when jobs arrive
  useEffect(() => {
    if (!loading && jobs.length > 0) {
      const alreadyRead = sessionStorage.getItem('jobs_voice_read');
      if (!alreadyRead) {
        setVoiceReaderOpen(true);
        sessionStorage.setItem('jobs_voice_read', 'true');
      }
    }
  }, [loading, jobs]);

  const handleAccept = async (jobId) => {
    setAccepting(jobId);
    try {
      await workerDashboardApi.acceptJob(jobId, workerId);
      setJobs((prev) => prev.filter((j) => j._id !== jobId));
      toast.success('Job accepted!');
    } catch (err) {
      toast.error('Failed to accept: ' + err.message);
    } finally {
      setAccepting('');
    }
  };

  const handleVoiceAccept = async (jobId) => {
    try {
      await workerDashboardApi.acceptJob(jobId, workerId);
      setJobs((prev) => prev.filter((j) => j._id !== jobId));
    } catch (err) {
      console.error('Voice accept failed:', err);
    }
  };

  const handleDecline = (jobId) => {
    setJobs((prev) => prev.filter((j) => j._id !== jobId));
    toast.info('Job declined.');
  };

  const handleNegotiate = (job) => {
    setNegotiatingJob(job);
  };

  // ── Loading state ──────────────────────────────────────────────
  if (loading && jobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-10 h-10 animate-spin mb-3" style={{ color: '#F97316' }} />
        <p className="text-base font-medium" style={{ color: '#6B7280' }}>
          {tr.waLoading || 'Finding available jobs...'}
        </p>
      </div>
    );
  }

  return (
    <div className="px-4 pt-4 pb-8">
      {/* Tab switcher */}
      <div className="flex gap-1 p-1 rounded-2xl mb-5" style={{ background: '#F1F5F9' }}>
        <button
          onClick={() => setActiveTab('available')}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all"
          style={{
            background: activeTab === 'available' ? 'white' : 'transparent',
            color: activeTab === 'available' ? '#EA580C' : '#6B7280',
            boxShadow: activeTab === 'available' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
          }}>
          <Search className="w-4 h-4" />
          {tr.waTabAvailable || 'Available Jobs'}
        </button>
        <button
          onClick={() => setActiveTab('negotiations')}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all"
          style={{
            background: activeTab === 'negotiations' ? 'white' : 'transparent',
            color: activeTab === 'negotiations' ? '#2563EB' : '#6B7280',
            boxShadow: activeTab === 'negotiations' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
          }}>
          <MessageSquare className="w-4 h-4" />
          {tr.waTabNegotiations || 'Negotiations'}
        </button>
      </div>

      {/* ── Negotiations tab ── */}
      {activeTab === 'negotiations' ? (
        <MyNegotiations />
      ) : (
        <>
          {/* Header row */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Search className="w-5 h-5" style={{ color: '#F97316' }} />
              <h2 className="text-lg font-bold" style={{ color: '#1E3A5F' }}>
                {tr.waTitle || 'Available Jobs'}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {jobs.length > 0 && (
                <button
                  onClick={() => {
                    sessionStorage.removeItem('jobs_voice_read');
                    setVoiceReaderOpen(true);
                  }}
                  className="p-2.5 rounded-xl border active:scale-90 transition-all"
                  style={{ borderColor: '#059669', color: '#059669' }}
                  title="Listen to jobs">
                  <Volume2 className="w-5 h-5" />
                </button>
              )}
              <button
                onClick={fetchAvailable}
                className="p-2.5 rounded-xl border active:scale-90 transition-all"
                style={{ borderColor: '#E5E7EB' }}>
                <RefreshCw className="w-5 h-5" style={{ color: '#6B7280' }} />
              </button>
            </div>
          </div>

          {/* No profession set */}
          {!professionId && (
            <div className="rounded-2xl p-8 text-center border" style={{ background: 'white', borderColor: '#FED7AA' }}>
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: '#F3F4F6' }}>
                <Settings className="w-7 h-7" style={{ color: '#9CA3AF' }} />
              </div>
              <div className="font-bold text-lg mb-2" style={{ color: '#374151' }}>
                {tr.waSetupProfile || 'Set up your profile'}
              </div>
              <p className="text-sm mb-4" style={{ color: '#9CA3AF' }}>
                {tr.waSetupProfileDesc || 'Complete your profile with your profession to see available jobs.'}
              </p>
              <button
                onClick={() => navigate('/worker/profile')}
                className="px-6 py-2.5 rounded-xl text-white font-bold transition-all hover:opacity-90 active:scale-95"
                style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
                Go to Profile
              </button>
            </div>
          )}

          {/* No jobs available */}
          {professionId && jobs.length === 0 && (
            <div className="rounded-2xl p-10 text-center border" style={{ background: 'white', borderColor: '#E5E7EB' }}>
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: '#F3F4F6' }}>
                <Search className="w-7 h-7" style={{ color: '#9CA3AF' }} />
              </div>
              <div className="font-bold text-lg mb-2" style={{ color: '#374151' }}>
                {tr.waNoJobs || 'No jobs available'}
              </div>
              <p className="text-sm" style={{ color: '#9CA3AF' }}>
                {tr.waNoJobsDesc || 'New jobs matching your skills will appear here. Pull to refresh!'}
              </p>
            </div>
          )}

          {/* Job cards */}
          <div className="space-y-4">
            {jobs.map((job) => (
              <JobCard
                key={job._id}
                job={job}
                variant="available"
                onAccept={() => handleAccept(job._id)}
                onDecline={() => handleDecline(job._id)}
                onNegotiate={() => handleNegotiate(job)}
                accepting={accepting === job._id}
              />
            ))}
          </div>

          {/* Negotiate Modal */}
          {negotiatingJob && (
            <NegotiateModal
              job={negotiatingJob}
              workerId={workerId}
              onClose={() => setNegotiatingJob(null)}
              onComplete={fetchAvailable}
            />
          )}
        </>
      )}

      {/* Voice Job Reader */}
      <JobVoiceReader
        isOpen={voiceReaderOpen}
        onClose={() => setVoiceReaderOpen(false)}
        jobs={jobs}
        language={workerLang}
        onAcceptJob={handleVoiceAccept}
        highlightJobId={setHighlightedJobId}
      />
    </div>
  );
}
