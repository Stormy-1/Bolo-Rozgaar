import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { Loader2, RefreshCw, Calendar, ClipboardList } from 'lucide-react';
import { workerDashboardApi } from '../../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { LanguageContext } from '../../context/LanguageContext';
import { t } from '../../utils/translations';
import { useToast } from '../../context/ToastContext';
import { EarningsCard } from '../../components/worker/EarningsCard';
import { JobCard } from '../../components/worker/JobCard';
import { JobCompletionModal } from '../../components/worker/JobCompletionModal';

// Helper: group jobs by day
function groupJobsByDay(jobs, tr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const keyToday = tr?.wdToday || 'Today';
  const keyTomorrow = tr?.wdTomorrow || 'Tomorrow';
  const keyYesterday = tr?.wdYesterday || 'Yesterday';
  const keyUpcoming = tr?.wdUpcoming || 'Upcoming';

  const groups = { [keyToday]: [], [keyTomorrow]: [], [keyYesterday]: [], [keyUpcoming]: [] };

  jobs.forEach((job) => {
    const jobDate = job.schedule?.date ? new Date(job.schedule.date) : null;
    if (!jobDate) {
      groups[keyToday].push(job);
      return;
    }
    jobDate.setHours(0, 0, 0, 0);
    if (jobDate.getTime() === today.getTime()) groups[keyToday].push(job);
    else if (jobDate.getTime() === tomorrow.getTime()) groups[keyTomorrow].push(job);
    else if (jobDate.getTime() === yesterday.getTime()) groups[keyYesterday].push(job);
    else groups[keyUpcoming].push(job);
  });

  return groups;
}

export function WorkerDashboard() {
  const navigate = useNavigate();
  const { user, workerProfile } = useAuth();
  const { lang } = React.useContext(LanguageContext) || { lang: 'en' };
  const tr = t[lang] || t.en;
  const toast = useToast();
  const workerId = workerProfile?._id;

  const [loading, setLoading] = useState(true);
  const [dashData, setDashData] = useState(null);
  const [completingJob, setCompletingJob] = useState(null);

  const fetchDashboard = useCallback(async () => {
    if (!workerId) return;
    setLoading(true);
    try {
      const data = await workerDashboardApi.getDashboard(workerId);
      // Only show jobs that the worker has actually committed to
      if (data && data.current_jobs) {
        data.current_jobs = data.current_jobs.filter(j =>
          ['accepted', 'in_progress'].includes(j.job_status)
        );
      }
      setDashData(data);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [workerId]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleStartJob = async (job) => {
    try {
      const { jobsApi } = await import('../../../lib/api');
      await jobsApi.startJob(job._id);
      toast.success('Job started! The timer is running.');
      fetchDashboard();
    } catch (err) {
      toast.error('Could not start job: ' + err.message);
    }
  };

  const handleEndJob = (job) => {
    // Open the completion modal — photo upload → review → payment confirmation
    setCompletingJob(job);
  };

  const handleMaskedCall = async (job) => {
    navigate(`/call/${job._id}?role=worker&name=${encodeURIComponent(user?.name || 'Worker')}`);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-10 h-10 animate-spin mb-3" style={{ color: '#F97316' }} />
        <p className="text-base font-medium" style={{ color: '#6B7280' }}>{tr.wdLoading || 'Loading dashboard...'}</p>
      </div>
    );
  }

  const groups = groupJobsByDay(dashData?.current_jobs || [], tr);
  const hasJobs = Object.values(groups).some((g) => g.length > 0);

  return (
    <div>
      {/* Earnings Card */}
      <EarningsCard
        totalEarnings={dashData?.total_earnings_month || 0}
        estimatedEarnings={dashData?.estimated_month_earnings || 0}
        jobsCompleted={dashData?.total_jobs_completed || 0}
        ratingAvg={dashData?.rating_avg || 0}
      />

      {/* Current Jobs Section */}
      <div className="px-4 mt-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold" style={{ color: '#1E3A5F' }}>{tr.wdCurrentJobs || 'Current Jobs'}</h2>
          <button
            onClick={fetchDashboard}
            className="p-2.5 rounded-xl border active:scale-90 transition-all"
            style={{ borderColor: '#E5E7EB' }}
          >
            <RefreshCw className="w-5 h-5" style={{ color: '#6B7280' }} />
          </button>
        </div>

        {!hasJobs ? (
          <div className="rounded-2xl p-10 text-center border" style={{ background: 'white', borderColor: '#E5E7EB' }}>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: '#F3F4F6' }}>
              <ClipboardList className="w-7 h-7" style={{ color: '#9CA3AF' }} />
            </div>
            <div className="font-bold text-lg mb-2" style={{ color: '#374151' }}>{tr.wdNoJobs || 'No current jobs'}</div>
            <p className="text-sm" style={{ color: '#9CA3AF' }}>{tr.wdNoJobsDesc || 'Accept jobs from the Available Jobs tab to see them here.'}</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groups).map(([label, jobList]) => {
              if (jobList.length === 0) return null;
              return (
                <div key={label}>
                  <div className="flex items-center gap-2 mb-3">
                    <Calendar className="w-4 h-4" style={{ color: '#F97316' }} />
                    <span className="text-sm font-bold uppercase tracking-wide" style={{ color: '#F97316' }}>
                      {label}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#FFF7ED', color: '#EA580C' }}>
                      {jobList.length}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {jobList
                      .sort((a, b) => (a.schedule?.time || '').localeCompare(b.schedule?.time || ''))
                      .map((job) => (
                        <JobCard
                          key={job._id}
                          job={job}
                          variant="current"
                          onStart={() => handleStartJob(job)}
                          onEnd={() => handleEndJob(job)}
                          onCall={() => handleMaskedCall(job)}
                          onViewDetails={() => { }}
                        />
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Job Completion Modal */}
      {completingJob && (
        <JobCompletionModal
          job={completingJob}
          workerId={workerId}
          onClose={() => setCompletingJob(null)}
          onComplete={fetchDashboard}
        />
      )}
    </div>
  );
}
