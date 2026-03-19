import { useState, useEffect } from 'react';
import { Loader2, Trophy, Star, RefreshCw } from 'lucide-react';
import { workerDashboardApi } from '../../../lib/api';

export function WorkerLeaderboard() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ top3: [], by_profession: {} });
  const [error, setError] = useState('');

  const fetchBoard = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await workerDashboardApi.getLeaderboard();
      setData(result || { top3: [], by_profession: {} });
    } catch (err) {
      console.error('Leaderboard error:', err);
      setError('Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoard();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-10 h-10 animate-spin mb-3" style={{ color: '#F97316' }} />
        <p className="text-base font-medium" style={{ color: '#6B7280' }}>Loading leaderboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <p className="mb-4" style={{ color: '#DC2626' }}>{error}</p>
        <button onClick={fetchBoard} className="flex items-center gap-2 mx-auto px-4 py-2 rounded-xl border text-sm" style={{ borderColor: '#E5E7EB' }}>
          <RefreshCw className="w-4 h-4" /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 py-6">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-3" style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
          <Trophy className="w-7 h-7 text-white" />
        </div>
        <h1 className="text-2xl font-bold" style={{ color: '#1E3A5F' }}>Global Leaders</h1>
        <p className="text-sm mt-1" style={{ color: '#6B7280' }}>
          Top performers based on completed jobs and ratings
        </p>
      </div>

      {data.top3.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border" style={{ background: 'white', borderColor: '#E5E7EB' }}>
          <div className="text-5xl mb-4">🏗️</div>
          <h3 className="font-bold text-lg mb-2" style={{ color: '#374151' }}>No workers ranked yet</h3>
          <p className="text-sm" style={{ color: '#9CA3AF' }}>Workers will appear here as they complete jobs</p>
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          <div className="mb-10">
            <h3 className="font-bold text-sm mb-6 text-center" style={{ color: '#9CA3AF', letterSpacing: '0.05em' }}>OVERALL TOP 3</h3>
            <div className="flex items-end justify-center gap-3">
              {/* 2nd place */}
              {data.top3[1] && <PodiumCard entry={data.top3[1]} rank={2} height="h-28" />}
              {/* 1st place */}
              {data.top3[0] && <PodiumCard entry={data.top3[0]} rank={1} height="h-36" isChampion />}
              {/* 3rd place */}
              {data.top3[2] && <PodiumCard entry={data.top3[2]} rank={3} height="h-20" />}
            </div>
          </div>

          {/* Category-wise Leaders styled as LeaderboardRows */}
          {Object.keys(data.by_profession).length > 0 && (
            <div className="space-y-6">
              {Object.entries(data.by_profession).map(([profName, workers]) => {
                if (workers.length === 0) return null;
                return (
                  <div key={profName}>
                    <h3 className="font-bold text-sm mb-3 uppercase" style={{ color: '#F97316', letterSpacing: '0.05em' }}>{profName} Leaders</h3>
                    <div className="space-y-3">
                      {workers.slice(0, 5).map((worker, idx) => (
                        <LeaderboardRow key={worker._id} entry={worker} rank={idx + 1} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function PodiumCard({ entry, rank, height, isChampion = false }) {
  const colors = { 1: '#F59E0B', 2: '#94A3B8', 3: '#D97706' };
  const color = colors[rank];
  const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
  const name = entry.user_id?.name || 'Worker';
  const score = (entry.rating_avg || 0) * 0.4 + (entry.total_jobs_completed || 0) * 0.4;

  return (
    <div className="flex flex-col items-center flex-1">
      <div className="relative mb-2">
        {entry.profile_photo_url ? (
          <img
            src={entry.profile_photo_url}
            alt={name}
            className="rounded-full object-cover border-4"
            style={{
              width: isChampion ? '68px' : '56px',
              height: isChampion ? '68px' : '56px',
              borderColor: color,
              background: 'white'
            }}
          />
        ) : (
          <div
            className="rounded-full flex items-center justify-center font-bold text-white border-4"
            style={{
              width: isChampion ? '68px' : '56px',
              height: isChampion ? '68px' : '56px',
              borderColor: color,
              background: `${color}40`,
              fontSize: isChampion ? '1.5rem' : '1.2rem'
            }}
          >
            {name.charAt(0)}
          </div>
        )}
        <div className="absolute -top-3 -right-3 text-2xl">{medals[rank]}</div>
        {rank === 1 && (
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[0.65rem] font-bold text-white shadow-sm" style={{ background: '#F97316' }}>
            Champion
          </div>
        )}
      </div>
      <div
        className={`w-full rounded-t-2xl flex flex-col items-center justify-end pb-3 pt-6 ${height}`}
        style={{ background: `${color}15`, borderTop: `2px solid ${color}`, borderLeft: `1px solid ${color}40`, borderRight: `1px solid ${color}40` }}
      >
        <div className="text-sm font-bold text-center px-1 leading-tight truncate w-full" style={{ color: '#111827' }}>
          {name.split(' ')[0]}
        </div>
        <div className="flex items-center gap-1 mt-1 text-xs" style={{ color: '#D97706' }}>
          <Star className="w-3 h-3 fill-current" /> {(entry.rating_avg || 0).toFixed(1)}
        </div>
        <div className="text-[0.65rem] mt-0.5 font-bold" style={{ color }}>{score.toFixed(1)} pts</div>
      </div>
    </div>
  );
}

function LeaderboardRow({ entry, rank }) {
  const name = entry.user_id?.name || 'Worker';
  const profName = entry.profession_id?.profession_name || 'Professional';
  const score = (entry.rating_avg || 0) * 0.4 + (entry.total_jobs_completed || 0) * 0.4;
  
  return (
    <div
      className="rounded-2xl p-4 border flex items-center gap-4 transition-all hover:shadow-md"
      style={{ background: 'white', borderColor: '#E5E7EB' }}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-base"
        style={{ background: rank <= 3 ? '#FFF7ED' : '#F1F5F9', color: rank <= 3 ? '#F97316' : '#6B7280' }}
      >
        {rank <= 3 ? ['🥇', '🥈', '🥉'][rank - 1] : `#${rank}`}
      </div>

      {entry.profile_photo_url ? (
        <img src={entry.profile_photo_url} alt={name} className="w-11 h-11 rounded-full object-cover flex-shrink-0 border" style={{ borderColor: '#E5E7EB' }} />
      ) : (
        <div className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-white flex-shrink-0 shadow-sm" style={{ background: 'linear-gradient(135deg, #1E3A5F, #2D5499)' }}>
          {name.charAt(0)}
        </div>
      )}

      <div className="flex-1 min-w-0">
        <div className="font-bold text-sm truncate" style={{ color: '#111827' }}>{name}</div>
        <div className="text-xs truncate mt-0.5" style={{ color: '#9CA3AF' }}>{profName}</div>
      </div>

      <div className="flex items-center gap-4 flex-shrink-0">
        <div className="text-center">
          <div className="font-bold text-sm flex items-center justify-center gap-0.5" style={{ color: '#D97706' }}>
            <Star className="w-3.5 h-3.5 fill-current" /> {(entry.rating_avg || 0).toFixed(1)}
          </div>
          <div className="text-[0.65rem] mt-0.5" style={{ color: '#9CA3AF' }}>Rating</div>
        </div>
        <div className="text-center">
          <div className="font-bold text-sm" style={{ color: '#2563EB' }}>{entry.total_jobs_completed || 0}</div>
          <div className="text-[0.65rem] mt-0.5" style={{ color: '#9CA3AF' }}>Jobs</div>
        </div>
        <div className="text-center ml-1">
          <div className="font-bold text-sm px-2 py-0.5 rounded-lg" style={{ background: '#F0FDF4', color: '#16A34A' }}>
            {score.toFixed(1)}
          </div>
          <div className="text-[0.65rem] mt-0.5" style={{ color: '#9CA3AF' }}>Score</div>
        </div>
      </div>
    </div>
  );
}
