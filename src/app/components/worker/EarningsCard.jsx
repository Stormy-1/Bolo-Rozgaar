import { IndianRupee, Briefcase, Star, TrendingUp } from 'lucide-react';

export function EarningsCard({ totalEarnings = 0, estimatedEarnings = 0, jobsCompleted = 0, ratingAvg = 0 }) {
  return (
    <div
      className="rounded-2xl p-5 mx-4 mt-4"
      style={{
        background: 'linear-gradient(135deg, #1E3A5F 0%, #2D5499 50%, #3B82F6 100%)',
        boxShadow: '0 8px 32px rgba(30,58,95,0.3)',
      }}
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.15)' }}>
          <TrendingUp className="w-5 h-5 text-white" />
        </div>
        <span className="text-white font-semibold text-sm" style={{ opacity: 0.9 }}>This Month</span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Total Earnings */}
        <div>
          <div className="text-xs mb-1" style={{ color: '#94A3B8' }}>Total Earned</div>
          <div className="flex items-center gap-1">
            <IndianRupee className="w-5 h-5 text-emerald-300" />
            <span className="text-2xl font-extrabold text-white">{totalEarnings.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Estimated Earnings */}
        <div>
          <div className="text-xs mb-1" style={{ color: '#94A3B8' }}>Est. End of Month</div>
          <div className="flex items-center gap-1">
            <IndianRupee className="w-5 h-5 text-yellow-300" />
            <span className="text-2xl font-extrabold text-white">{estimatedEarnings.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Jobs Completed */}
        <div className="pt-2 border-t" style={{ borderColor: 'rgba(255,255,255,0.15)' }}>
          <div className="text-xs mb-1" style={{ color: '#94A3B8' }}>Jobs Done</div>
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-orange-300" />
            <span className="text-xl font-bold text-white">{jobsCompleted}</span>
          </div>
        </div>

        {/* Rating */}
        <div className="pt-2 border-t" style={{ borderColor: 'rgba(255,255,255,0.15)' }}>
          <div className="text-xs mb-1" style={{ color: '#94A3B8' }}>Rating</div>
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-300" fill="#FDE047" />
            <span className="text-xl font-bold text-white">{ratingAvg > 0 ? ratingAvg.toFixed(1) : '—'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
