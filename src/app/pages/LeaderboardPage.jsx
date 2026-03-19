import React, { useState, useEffect } from 'react';
import { apiRequest } from '../../lib/supabase';
import { Trophy, Star, Loader2, RefreshCw } from 'lucide-react';

const CATEGORIES = [
{ id: 'all', icon: '🏆', name: 'All' },
{ id: 'plumber', icon: '🔧', name: 'Plumber' },
{ id: 'electrician', icon: '⚡', name: 'Electrician' },
{ id: 'carpenter', icon: '🪚', name: 'Carpenter' },
{ id: 'painter', icon: '🎨', name: 'Painter' },
{ id: 'cleaner', icon: '🧹', name: 'Cleaner' },
{ id: 'mechanic', icon: '🔩', name: 'Mechanic' },
{ id: 'technician', icon: '🛠️', name: 'Technician' }];













const MONTH_LABEL = new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' });

export function LeaderboardPage() {
  const [activeTab, setActiveTab] = useState('plumber');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLeaderboard = async (category) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(
        `/leaderboard/${category}`
      );
      setData(res.leaderboard || []);
    } catch (e) {
      setError('Failed to load leaderboard');
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard(activeTab);
  }, [activeTab]);

  const top3 = data.slice(0, 3);
  const rest = data.slice(3);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-3" style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
          <Trophy className="w-7 h-7 text-white" />
        </div>
        <h1 className="text-2xl font-bold" style={{ color: '#1E3A5F' }}>Worker Leaderboard</h1>
        <p className="text-sm mt-1" style={{ color: '#6B7280' }}>
          Top performers for <strong>{MONTH_LABEL}</strong> — based on jobs, rating & on-time delivery
        </p>
      </div>

      {/* Score formula */}
      <div
        className="rounded-2xl p-4 mb-6 border flex flex-wrap gap-4 justify-center text-center"
        style={{ background: '#0F1F33', borderColor: '#1E3A5F' }}>
        
        <div>
          <div className="text-xs font-semibold mb-1" style={{ color: '#94A3B8' }}>Score Formula</div>
          <div className="font-mono text-xs" style={{ color: '#7C3AED' }}>
            (jobs × 0.4) + <span style={{ color: '#F97316' }}>(rating × 0.4)</span> + <span style={{ color: '#16A34A' }}>(on_time × 0.2)</span>
          </div>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 hide-scrollbar">
        {CATEGORIES.map((cat) =>
        <button
          key={cat.id}
          onClick={() => setActiveTab(cat.id)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap flex-shrink-0"
          style={{
            background: activeTab === cat.id ? 'linear-gradient(135deg, #F97316, #EA580C)' : 'white',
            color: activeTab === cat.id ? 'white' : '#374151',
            border: activeTab === cat.id ? 'none' : '1px solid #E5E7EB',
            boxShadow: activeTab === cat.id ? '0 2px 8px rgba(249,115,22,0.3)' : 'none'
          }}>
          
            <span>{cat.icon}</span> {cat.name}
          </button>
        )}
      </div>

      {loading ?
      <div className="flex flex-col items-center py-20">
          <Loader2 className="w-8 h-8 animate-spin mb-3" style={{ color: '#F97316' }} />
          <p style={{ color: '#6B7280' }}>Loading leaderboard...</p>
        </div> :
      error ?
      <div className="text-center py-16">
          <p className="mb-4" style={{ color: '#DC2626' }}>{error}</p>
          <button onClick={() => fetchLeaderboard(activeTab)} className="flex items-center gap-2 mx-auto px-4 py-2 rounded-xl border text-sm" style={{ borderColor: '#E5E7EB' }}>
            <RefreshCw className="w-4 h-4" /> Retry
          </button>
        </div> :
      data.length === 0 ?
      <div className="text-center py-16">
          <div className="text-5xl mb-4">🏗️</div>
          <h3 className="font-bold text-lg mb-2" style={{ color: '#374151' }}>No workers ranked yet</h3>
          <p className="text-sm" style={{ color: '#9CA3AF' }}>Workers in this category will appear here as they complete jobs</p>
        </div> :

      <>
          {/* Top 3 Podium */}
          {top3.length > 0 &&
        <div className="mb-6">
              <div className="flex items-end justify-center gap-4 mb-4">
                {/* 2nd place */}
                {top3[1] &&
            <PodiumCard entry={top3[1]} rank={2} height="h-28" />
            }
                {/* 1st place */}
                {top3[0] &&
            <PodiumCard entry={top3[0]} rank={1} height="h-36" isChampion />
            }
                {/* 3rd place */}
                {top3[2] &&
            <PodiumCard entry={top3[2]} rank={3} height="h-20" />
            }
              </div>
            </div>
        }

          {/* Rest of list */}
          {rest.length > 0 &&
        <div className="space-y-3">
              <h3 className="font-bold text-sm mb-3" style={{ color: '#9CA3AF' }}>RANKINGS 4–10</h3>
              {rest.map((entry, idx) =>
          <LeaderboardRow key={entry.user_id} entry={entry} rank={idx + 4} />
          )}
            </div>
        }
        </>
      }

      <style>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>);

}

function PodiumCard({ entry, rank, height, isChampion = false }) {
  const colors = { 1: '#F59E0B', 2: '#94A3B8', 3: '#D97706' };
  const color = colors[rank];
  const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };

  return (
    <div className="flex flex-col items-center flex-1">
      <div className="relative mb-2">
        {entry.profile_photo_url ?
        <img
          src={entry.profile_photo_url}
          alt={entry.name}
          className="rounded-full object-cover border-4"
          style={{
            width: isChampion ? '64px' : '52px',
            height: isChampion ? '64px' : '52px',
            borderColor: color
          }} /> :


        <div
          className="rounded-full flex items-center justify-center font-bold text-white border-4"
          style={{
            width: isChampion ? '64px' : '52px',
            height: isChampion ? '64px' : '52px',
            borderColor: color,
            background: `${color}40`,
            fontSize: isChampion ? '1.5rem' : '1.2rem'
          }}>
          
            {entry.name.charAt(0)}
          </div>
        }
        <div className="absolute -top-2 -right-2 text-lg">{medals[rank]}</div>
        {rank === 1 &&
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold text-white" style={{ background: '#F97316' }}>
            Worker of Month
          </div>
        }
      </div>
      <div
        className={`w-full rounded-t-xl flex flex-col items-center justify-end pb-3 pt-6 ${height}`}
        style={{ background: `${color}20`, border: `2px solid ${color}40` }}>
        
        <div className="text-sm font-bold text-center px-2 leading-tight" style={{ color: '#111827' }}>{entry.name}</div>
        <div className="flex items-center gap-1 mt-1 text-xs" style={{ color: '#D97706' }}>
          <Star className="w-3 h-3 fill-current" /> {entry.rating.toFixed(1)}
        </div>
        <div className="text-xs mt-0.5 font-bold" style={{ color }}>Score: {entry.score.toFixed(1)}</div>
      </div>
    </div>);

}

function LeaderboardRow({ entry, rank }) {
  return (
    <div
      className="rounded-2xl p-4 border flex items-center gap-4 transition-all hover:shadow-md"
      style={{ background: 'white', borderColor: '#E5E7EB' }}>
      
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-sm"
        style={{ background: '#F1F5F9', color: '#6B7280' }}>
        
        {rank}
      </div>

      {entry.profile_photo_url ?
      <img src={entry.profile_photo_url} alt={entry.name} className="w-10 h-10 rounded-full object-cover flex-shrink-0" /> :

      <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white flex-shrink-0" style={{ background: '#1E3A5F' }}>
          {entry.name.charAt(0)}
        </div>
      }

      <div className="flex-1 min-w-0">
        <div className="font-bold text-sm" style={{ color: '#111827' }}>{entry.name}</div>
        <div className="text-xs" style={{ color: '#9CA3AF' }}>{entry.skills.join(', ')}</div>
      </div>

      <div className="flex items-center gap-4 flex-shrink-0">
        <div className="text-center">
          <div className="font-bold text-sm flex items-center gap-1" style={{ color: '#D97706' }}>
            <Star className="w-3.5 h-3.5 fill-current" /> {entry.rating.toFixed(1)}
          </div>
          <div className="text-xs" style={{ color: '#9CA3AF' }}>Rating</div>
        </div>
        <div className="text-center">
          <div className="font-bold text-sm" style={{ color: '#2563EB' }}>{entry.jobs_completed}</div>
          <div className="text-xs" style={{ color: '#9CA3AF' }}>Jobs</div>
        </div>
        <div className="text-center hidden sm:block">
          <div className="font-bold text-sm" style={{ color: '#16A34A' }}>{entry.on_time_rate}%</div>
          <div className="text-xs" style={{ color: '#9CA3AF' }}>On-time</div>
        </div>
        <div className="text-center">
          <div className="font-bold text-sm px-2 py-1 rounded-lg" style={{ background: '#FFF7ED', color: '#EA580C' }}>
            {entry.score.toFixed(1)}
          </div>
          <div className="text-xs" style={{ color: '#9CA3AF' }}>Score</div>
        </div>
      </div>
    </div>);

}