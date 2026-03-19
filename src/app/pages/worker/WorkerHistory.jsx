import { useState, useEffect, useCallback } from 'react';
import { Loader2, Clock, IndianRupee, Calendar, CheckCircle, FileText } from 'lucide-react';
import { jobsApi } from '../../../lib/api';
import { useAuth } from '../../context/AuthContext';

const FILTERS = [
  { key: 'month', label: 'This Month' },
  { key: 'last', label: 'Last Month' },
  { key: 'all', label: 'All Time' },
];

export function WorkerHistory() {
  const { workerProfile } = useAuth();
  const workerId = workerProfile?._id;

  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState([]);
  const [filter, setFilter] = useState('month');

  const fetchHistory = useCallback(async () => {
    if (!workerId) return;
    setLoading(true);
    try {
      const data = await jobsApi.getByWorker(workerId);
      const completed = (Array.isArray(data) ? data : []).filter((j) => j.job_status === 'completed');
      setJobs(completed);
    } catch (err) {
      console.error('History fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [workerId]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Filter jobs by time period
  const now = new Date();
  const filteredJobs = jobs.filter((job) => {
    const jobDate = new Date(job.created_at);
    if (filter === 'month') {
      return jobDate.getMonth() === now.getMonth() && jobDate.getFullYear() === now.getFullYear();
    }
    if (filter === 'last') {
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
      return jobDate >= lastMonth && jobDate <= lastMonthEnd;
    }
    return true; // all time
  });

  // Parse money from either a number or a string like "1500" or "₹1,500"
  const parseMoney = (val) => {
    if (!val) return 0;
    if (typeof val === 'number') return val;
    return Number(String(val).replace(/[^0-9.]/g, '')) || 0;
  };

  const totalEarned = filteredJobs.reduce(
    (sum, j) => sum + parseMoney(j.total_amount || j.budget_estimate), 0
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-10 h-10 animate-spin mb-3" style={{ color: '#F97316' }} />
        <p className="text-base font-medium" style={{ color: '#6B7280' }}>Loading history...</p>
      </div>
    );
  }

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-5 h-5" style={{ color: '#F97316' }} />
        <h2 className="text-lg font-bold" style={{ color: '#1E3A5F' }}>Job History</h2>
      </div>

      {/* Filter Buttons */}
      <div className="flex gap-2 mb-4">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95"
            style={{
              background: filter === f.key ? 'linear-gradient(135deg, #F97316, #EA580C)' : 'white',
              color: filter === f.key ? 'white' : '#6B7280',
              border: filter === f.key ? 'none' : '1px solid #E5E7EB',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Summary */}
      <div className="rounded-xl p-4 mb-4 flex items-center justify-between"
        style={{ background: '#F0FDF4', border: '1px solid #86EFAC' }}>
        <div>
          <div className="text-xs font-medium" style={{ color: '#6B7280' }}>{FILTERS.find((f) => f.key === filter)?.label} Earnings</div>
          <div className="text-xl font-extrabold" style={{ color: '#16A34A' }}>₹{totalEarned.toLocaleString('en-IN')}</div>
        </div>
        <div className="text-right">
          <div className="text-xs font-medium" style={{ color: '#6B7280' }}>Jobs Completed</div>
          <div className="text-xl font-extrabold" style={{ color: '#1E3A5F' }}>{filteredJobs.length}</div>
        </div>
      </div>

      {filteredJobs.length === 0 ? (
        <div className="rounded-2xl p-10 text-center border" style={{ background: 'white', borderColor: '#E5E7EB' }}>
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: '#F3F4F6' }}>
            <FileText className="w-7 h-7" style={{ color: '#9CA3AF' }} />
          </div>
          <div className="font-bold text-lg mb-2" style={{ color: '#374151' }}>No completed jobs</div>
          <p className="text-sm" style={{ color: '#9CA3AF' }}>Completed jobs will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredJobs.map((job) => {
            const customer = job.customer_id;
            const customerName = customer?.user_id?.name || customer?.address || 'Customer';
            return (
              <div key={job._id} className="rounded-2xl border p-4" style={{ background: 'white', borderColor: '#E5E7EB' }}>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: '#F0FDF4' }}>
                      <CheckCircle className="w-6 h-6" style={{ color: '#16A34A' }} />
                    </div>
                    <div>
                      <div className="font-bold text-sm" style={{ color: '#111827' }}>{customerName}</div>
                      <div className="flex items-center gap-1 text-xs" style={{ color: '#6B7280' }}>
                        <Calendar className="w-3 h-3" />
                        {new Date(job.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-lg" style={{ color: '#16A34A' }}>
                      ₹{parseMoney(job.total_amount || job.budget_estimate).toLocaleString('en-IN')}
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#DCFCE7', color: '#16A34A' }}>
                      Completed
                    </span>
                  </div>
                </div>

                {/* Status Timeline */}
                {job.history && job.history.length > 0 && (
                  <div className="mt-3 pt-3 border-t" style={{ borderColor: '#F1F5F9' }}>
                    <div className="flex flex-wrap gap-2">
                      {job.history.map((h, i) => (
                        <div key={i} className="flex items-center gap-1.5 text-xs">
                          <div className="w-2 h-2 rounded-full" style={{ background: '#16A34A' }} />
                          <span className="font-medium" style={{ color: '#374151' }}>{h.status}</span>
                          <span style={{ color: '#9CA3AF' }}>
                            {new Date(h.changed_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {i < job.history.length - 1 && <span style={{ color: '#D1D5DB' }}>→</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
