import { MapPin, Clock, IndianRupee, Phone, Play, Square, Eye, Loader2, Zap, Wrench, Bolt, User } from 'lucide-react';

const PRIORITY_STYLES = {
  urgent: { bg: '#FEF2F2', color: '#DC2626', border: '#FCA5A5', glow: 'rgba(239,68,68,0.15)' },
  high: { bg: '#FFFBEB', color: '#D97706', border: '#FCD34D', glow: 'rgba(217,119,6,0.1)' },
  normal: { bg: '#F0FDF4', color: '#16A34A', border: '#86EFAC', glow: 'rgba(22,163,74,0.08)' },
};

const PRIORITY_LABELS = {
  urgent: { label: 'Urgent', Icon: Zap, color: '#DC2626' },
  high: { label: 'High', Icon: Bolt, color: '#D97706' },
  normal: { label: 'Normal', Icon: Clock, color: '#16A34A' },
};

export function JobCard({
  job,
  onStart,
  onEnd,
  onCall,
  onViewDetails,
  onAccept,
  onDecline,
  onNegotiate,
  accepting = false,
  variant = 'current', // 'current' | 'available'
}) {
  const customer = job.customer_id;
  const priority = PRIORITY_STYLES[job.priority || 'normal'] || PRIORITY_STYLES.normal;
  const priorityLabel = PRIORITY_LABELS[job.priority || 'normal'] || PRIORITY_LABELS.normal;
  const PriorityIcon = priorityLabel.Icon;
  const customerName = customer?.user_id?.name || customer?.address || 'Customer';
  const address = job.location?.address || job.job_address || '—';
  const time = job.schedule?.time || '—';

  const isInProgress = job.job_status === 'in_progress';

  // Display price
  let displayAmount = '';
  if (job.accepted_quote_amount) {
    displayAmount = `₹${Number(job.accepted_quote_amount).toLocaleString('en-IN')}`;
  } else if (job.total_amount) {
    displayAmount = `₹${job.total_amount.toLocaleString('en-IN')}`;
  } else if (job.budget_estimate) {
    displayAmount = job.budget_estimate.toString().includes('₹')
      ? job.budget_estimate
      : `₹${job.budget_estimate}`;
  } else {
    displayAmount = 'TBD';
  }

  return (
    <div
      className="rounded-2xl border overflow-hidden transition-all"
      style={{
        background: 'white',
        borderColor: isInProgress ? '#6EE7B7' : priority.border,
        borderWidth: (job.priority === 'urgent' || isInProgress) ? '2px' : '1px',
        boxShadow: isInProgress
          ? '0 2px 12px rgba(16,185,129,0.15)'
          : `0 2px 12px ${priority.glow}`,
      }}
    >
      {/* Status bar */}
      {isInProgress && (
        <div className="px-4 py-1.5 flex items-center gap-2" style={{ background: '#059669' }}>
          <Wrench className="w-3.5 h-3.5 text-white animate-pulse" />
          <span className="text-white font-bold text-xs">IN PROGRESS — Tap End Job when done</span>
        </div>
      )}
      {!isInProgress && job.priority === 'urgent' && (
        <div className="px-4 py-1.5 flex items-center gap-2" style={{ background: '#DC2626' }}>
          <Zap className="w-3.5 h-3.5 text-white animate-pulse" />
          <span className="text-white font-bold text-xs">URGENT — Customer needs help now!</span>
        </div>
      )}

      <div className="p-4">
        {/* Customer + Priority badge */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: '#FFF7ED' }}>
              <User className="w-6 h-6" style={{ color: '#EA580C' }} />
            </div>
            <div>
              <div className="font-bold text-base" style={{ color: '#111827' }}>{customerName}</div>
              <div className="flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5" style={{ color: '#9CA3AF' }} />
                <span className="text-sm" style={{ color: '#6B7280' }}>{address}</span>
              </div>
            </div>
          </div>
          <span
            className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold flex-shrink-0 border"
            style={{ background: priority.bg, color: priorityLabel.color, borderColor: priority.border }}
          >
            <PriorityIcon className="w-3 h-3" />
            {priorityLabel.label}
          </span>
        </div>

        {/* Time + Amount row */}
        <div className="flex flex-wrap gap-4 mb-4 px-1">
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4" style={{ color: '#6B7280' }} />
            <span className="text-sm font-medium" style={{ color: '#374151' }}>{time}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <IndianRupee className="w-4 h-4" style={{ color: '#16A34A' }} />
            <span className="text-sm font-bold" style={{ color: '#16A34A' }}>{displayAmount}</span>
          </div>
          {job.distance && (
            <div className="flex items-center gap-1.5">
              <Zap className="w-4 h-4" style={{ color: '#8B5CF6' }} />
              <span className="text-sm" style={{ color: '#8B5CF6' }}>{job.distance} km</span>
            </div>
          )}
        </div>

        {/* Action Buttons — CURRENT variant */}
        {variant === 'current' && (
          <div className="flex gap-2">
            {isInProgress ? (
              <button
                onClick={onEnd}
                className="flex-1 py-3.5 rounded-xl text-white font-bold flex items-center justify-center gap-2 active:scale-95 transition-all"
                style={{ background: 'linear-gradient(135deg, #DC2626, #B91C1C)', fontSize: '0.95rem' }}
              >
                <Square className="w-5 h-5" /> End Job
              </button>
            ) : (
              <button
                onClick={onStart}
                className="flex-1 py-3.5 rounded-xl text-white font-bold flex items-center justify-center gap-2 active:scale-95 transition-all"
                style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)', fontSize: '0.95rem' }}
              >
                <Play className="w-5 h-5" /> Start Job
              </button>
            )}
            <button
              onClick={onCall}
              className="w-14 h-14 rounded-xl border flex items-center justify-center active:scale-95 transition-all"
              style={{ borderColor: '#3B82F6', background: '#EFF6FF' }}
            >
              <Phone className="w-6 h-6" style={{ color: '#2563EB' }} />
            </button>
            <button
              onClick={onViewDetails}
              className="w-14 h-14 rounded-xl border flex items-center justify-center active:scale-95 transition-all"
              style={{ borderColor: '#E5E7EB' }}
            >
              <Eye className="w-6 h-6" style={{ color: '#6B7280' }} />
            </button>
          </div>
        )}

        {/* Action Buttons — AVAILABLE variant */}
        {variant === 'available' && (
          <div className="flex gap-2">
            <button
              onClick={onAccept}
              disabled={accepting}
              className="flex-1 py-3.5 rounded-xl text-white font-bold flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)', fontSize: '0.95rem' }}
            >
              {accepting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-4 h-4" />}
              {accepting ? 'Accepting...' : 'Accept'}
            </button>
            <button
              onClick={onNegotiate}
              className="flex-1 py-3.5 rounded-xl border font-bold flex items-center justify-center gap-2 active:scale-95 transition-all"
              style={{ borderColor: '#3B82F6', color: '#2563EB', fontSize: '0.95rem', background: '#EFF6FF' }}
            >
              Negotiate
            </button>
            <button
              onClick={onDecline}
              className="flex-1 py-3.5 rounded-xl border font-bold flex items-center justify-center gap-2 active:scale-95 transition-all"
              style={{ borderColor: '#FCA5A5', color: '#DC2626', fontSize: '0.95rem' }}
            >
              Decline
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
