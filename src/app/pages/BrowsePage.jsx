import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { apiCall } from '../../lib/api';
import { LanguageContext } from '../context/LanguageContext';
import { t } from '../utils/translations';
import {
  Search, MapPin, Filter,
  Navigation, Loader2, ArrowRight, CheckCircle, X
} from
  'lucide-react';

const CATEGORIES = [
  { id: 'plumber', icon: '🔧', name: 'Plumber', nameHi: 'प्लंबर', color: '#2563EB', bg: '#DBEAFE', desc: 'Pipe repair, leakage, drainage' },
  { id: 'electrician', icon: '⚡', name: 'Electrician', nameHi: 'इलेक्ट्रीशियन', color: '#D97706', bg: '#FEF3C7', desc: 'Wiring, fans, AC, fittings' },
  { id: 'carpenter', icon: '🪚', name: 'Carpenter', nameHi: 'बढ़ई', color: '#92400E', bg: '#FEF9C3', desc: 'Furniture, doors, custom work' },
  { id: 'painter', icon: '🎨', name: 'Painter', nameHi: 'पेंटर', color: '#7C3AED', bg: '#EDE9FE', desc: 'Walls, polish, interior' },
  { id: 'mechanic', icon: '🔩', name: 'Mechanic', nameHi: 'मैकेनिक', color: '#475569', bg: '#F1F5F9', desc: 'Car, bike, auto repair' },
  { id: 'cleaner', icon: '🧹', name: 'Cleaner', nameHi: 'सफाईकर्मी', color: '#059669', bg: '#D1FAE5', desc: 'Home, office, deep clean' },
  { id: 'technician', icon: '🛠️', name: 'Technician', nameHi: 'तकनीशियन', color: '#0891B2', bg: '#CFFAFE', desc: 'AC, fridge, appliances' }];














export function BrowsePage() {
  const navigate = useNavigate();
  const { profile, accessToken } = useAuth();
  const { lang } = useContext(LanguageContext);
  const tr = t[lang];
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [loadingWorkers, setLoadingWorkers] = useState(false);
  const [userLoc, setUserLoc] = useState(null);
  const [locLoading, setLocLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [radius, setRadius] = useState('50');
  const [minRating, setMinRating] = useState('0');
  const [language, setLanguage] = useState('any');
  const [urgent, setUrgent] = useState(false);

  const getLocation = () => {
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocLoading(false);
      },
      () => setLocLoading(false)
    );
  };

  useEffect(() => {
    getLocation();
  }, []);

  const fetchWorkers = async (skill) => {
    setLoadingWorkers(true);
    try {
      const params = new URLSearchParams();
      if (skill) params.set('skill', skill);
      if (userLoc) {
        params.set('lat', String(userLoc.lat));
        params.set('lng', String(userLoc.lng));
      }
      if (radius && radius !== '50') params.set('radius', radius);
      else params.set('radius', '50');

      if (minRating && minRating !== '0') params.set('minRating', minRating);
      if (language && language !== 'any') params.set('language', language);
      if (urgent) params.set('urgent', 'true');
      const data = await apiCall(
        'GET',
        `/workers/nearby?${params}`,
        null,
        accessToken
      );
      setWorkers(Array.isArray(data) ? data : (data.workers || []));
    } catch {
      setWorkers([]);
    } finally {
      setLoadingWorkers(false);
    }
  };

  const handleCategoryClick = (skill) => {
    // If clicking the same category, close it
    if (selectedSkill === skill) {
      setSelectedSkill(null);
      setWorkers([]);
    } else {
      setSelectedSkill(skill);
      // fetchWorkers uses the latest state, but setState is async. 
      // We pass the new skill directly to ensure it fetches correctly.
      fetchWorkers(skill);
    }
  };

  // Re-fetch when filters change (if a category is already selected)
  useEffect(() => {
    if (selectedSkill) {
      fetchWorkers(selectedSkill);
    }
  }, [radius, minRating, language, urgent]);

  const handleHireNow = (skill) => {
    if (!profile) {
      navigate(`/login?redirect=${encodeURIComponent(`/create-job?skill=${skill}`)}`);
    } else {
      navigate(`/create-job?skill=${skill}`);
    }
  };

  const handleHireWorker = (skill, workerId) => {
    if (!profile) {
      navigate(`/login?redirect=${encodeURIComponent(`/create-job?skill=${skill}&worker=${workerId}`)}`);
    } else {
      navigate(`/create-job?skill=${skill}&worker=${workerId}`);
    }
  };

  const filteredCategories = searchQuery ?
    CATEGORIES.filter((c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.nameHi.includes(searchQuery)
    ) :
    CATEGORIES;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2" style={{ color: '#1E3A5F' }}>{tr.browseTitle || 'Browse Services'}</h1>
        <p style={{ color: '#6B7280' }}>{tr.browseSubtitle || 'Find skilled workers near you — verified & rated by real customers'}</p>
      </div>

      {/* Search */}
      <div className="relative mb-8">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: '#9CA3AF' }} />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={tr.browseSearch || 'Search for plumber, electrician, painter...'}
          className="w-full pl-12 pr-4 py-4 rounded-2xl border outline-none focus:ring-2 focus:ring-orange-300 text-base shadow-sm"
          style={{ borderColor: '#FED7AA', background: 'white' }} />

        {userLoc &&
          <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1 text-xs" style={{ color: '#16A34A' }}>
            <MapPin className="w-3.5 h-3.5" /> {tr.browseLocDetected || 'Location detected'}
          </div>
        }
      </div>

      {/* Category Grid */}
      <div className="mb-10">
        <h2 className="text-lg font-bold mb-4" style={{ color: '#1E3A5F' }}>{tr.browseCategory || 'What do you need?'}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredCategories.map((cat) =>
            <div
              key={cat.id}
              className="rounded-2xl p-5 border-2 transition-all hover:shadow-lg hover:-translate-y-1 cursor-pointer group"
              style={{
                background: selectedSkill === cat.id ? cat.bg : 'white',
                borderColor: selectedSkill === cat.id ? cat.color : '#FED7AA'
              }}
              onClick={() => handleCategoryClick(cat.id)}>

              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mb-3 transition-transform group-hover:scale-110"
                style={{ background: cat.bg }}>

                {cat.icon}
              </div>
              <div className="font-bold text-sm mb-0.5" style={{ color: '#111827' }}>{cat.name}</div>
              <div className="text-xs mb-2" style={{ color: '#9CA3AF' }}>{cat.nameHi}</div>
              <div className="text-xs mb-4" style={{ color: '#6B7280', lineHeight: 1.5 }}>{cat.desc}</div>
              <button
                onClick={(e) => { e.stopPropagation(); handleHireNow(cat.id); }}
                className="w-full py-2 rounded-xl text-white text-xs font-bold transition-all hover:opacity-90"
                style={{ background: `linear-gradient(135deg, ${cat.color}, ${cat.color}CC)` }}>
                {tr.browseHireNow || 'Hire Now'} →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Workers Section */}
      {selectedSkill &&
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold" style={{ color: '#1E3A5F' }}>
                {CATEGORIES.find((c) => c.id === selectedSkill)?.icon}{' '}
                {tr.browseAvailable || 'Available'} {CATEGORIES.find((c) => c.id === selectedSkill)?.name}s {tr.browseNearYou || 'Near You'}
              </h2>
              {!userLoc &&
                <button onClick={getLocation} className="flex items-center gap-1 text-sm mt-1" style={{ color: '#2563EB' }}>
                  {locLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                  {tr.browseEnableLoc || 'Enable location for better results'}
                </button>
              }
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm transition-colors ${showFilters ? 'bg-orange-50 border-orange-200 text-orange-600' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                <Filter className="w-4 h-4" /> {showFilters ? (tr.browseHideFilter || 'Hide Filters') : (tr.browseFilter || 'Filter')}
              </button>
              <button
                onClick={() => handleHireNow(selectedSkill)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-[20px] text-white text-sm font-bold shadow-sm hover:opacity-90 transition-opacity"
                style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
                {tr.browsePostJob || 'Post Job'} <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Inline Pill Filters Panel */}
          {showFilters && (
            <div className="mb-6 flex flex-wrap gap-3 items-center p-3 rounded-2xl bg-gray-50 border border-gray-100">

              {/* Distance Pills */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-500 mr-1 uppercase tracking-wider">Distance</span>
                {[
                  { label: '5km', val: '5' },
                  { label: '10km', val: '10' },
                  { label: '20km', val: '20' },
                  { label: 'Any', val: '50' }
                ].map(d => (
                  <button
                    key={d.val}
                    onClick={() => setRadius(d.val)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${radius === d.val ? 'bg-orange-500 text-white shadow-md' : 'bg-white text-gray-600 border border-gray-200 hover:border-orange-300'} `}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <div className="w-px h-6 bg-gray-300 mx-2 hidden md:block"></div>

              {/* Rating Select */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-500 mr-1 uppercase tracking-wider">Rating</span>
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(e.target.value)}
                  className="px-3 py-1.5 bg-white text-gray-700 rounded-full border border-gray-200 text-sm font-medium outline-none focus:border-orange-400 cursor-pointer"
                >
                  <option value="0">Any ⭐</option>
                  <option value="3">3.0+ ⭐</option>
                  <option value="4">4.0+ ⭐</option>
                  <option value="4.5">4.5+ ⭐</option>
                </select>
              </div>

              <div className="w-px h-6 bg-gray-300 mx-2 hidden md:block"></div>

              {/* Language Select */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-500 mr-1 uppercase tracking-wider">Language</span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="px-3 py-1.5 bg-white text-gray-700 rounded-full border border-gray-200 text-sm font-medium outline-none focus:border-orange-400 cursor-pointer"
                >
                  <option value="any">Any</option>
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="mr">Marathi</option>
                  <option value="te">Telugu</option>
                  <option value="ta">Tamil</option>
                </select>
              </div>

              <div className="flex-1"></div>

              {/* Urgent Toggle Pill */}
              <button
                onClick={() => setUrgent(!urgent)}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-bold transition-all border ${urgent ? 'bg-red-50 text-red-600 border-red-300 shadow-sm' : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'}`}
              >
                🚨 Urgent
              </button>

              {/* Reset Button */}
              {(radius !== '50' || minRating !== '0' || language !== 'any' || urgent) && (
                <button
                  onClick={() => { setRadius('50'); setMinRating('0'); setLanguage('any'); setUrgent(false); }}
                  className="p-1.5 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                  title="Clear filters"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          )}



          {loadingWorkers ?
            <div className="flex flex-col items-center py-16">
              <Loader2 className="w-8 h-8 animate-spin mb-3" style={{ color: '#F97316' }} />
              <p style={{ color: '#6B7280' }}>{tr.browseFinding || 'Finding workers near you...'}</p>
            </div> :
            workers.length === 0 ?
              <div className="rounded-2xl p-10 text-center border" style={{ background: 'white', borderColor: '#E5E7EB' }}>
                <div className="text-4xl mb-3">🔍</div>
                <div className="font-bold mb-2" style={{ color: '#374151' }}>{tr.browseNoWorkers || 'No workers found yet'}</div>
                <p className="text-sm mb-4" style={{ color: '#9CA3AF' }}>{tr.browseNoWorkersDesc || 'Be the first to post a job for this skill — workers will be notified!'}</p>
                <button
                  onClick={() => handleHireNow(selectedSkill)}
                  className="px-6 py-3 rounded-xl text-white font-bold"
                  style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
                  {tr.browsePostInstead || 'Post a Job Instead →'}
                </button>
              </div> :

              <div className="flex flex-col gap-4">
                {workers.map((w) =>
                  <WorkerCard key={w._id} worker={w} onHire={() => handleHireWorker(selectedSkill, w._id)} />
                )}
              </div>
          }
        </div>
      }

      {/* CTA if no category selected */}
      {!selectedSkill &&
        <div
          className="rounded-2xl p-8 text-center border mt-4"
          style={{ background: 'linear-gradient(135deg, #FFF7ED, #FEF3C7)', borderColor: '#FED7AA' }}>
          <div className="text-4xl mb-3">🏠</div>
          <h3 className="text-lg font-bold mb-2" style={{ color: '#1E3A5F' }}>{tr.browseNotSure || 'Not sure what you need?'}</h3>
          <p className="text-sm mb-4" style={{ color: '#6B7280' }}>{tr.browseNotSureDesc || 'Just describe your problem in your language — our AI will figure out the right worker'}</p>
          <button
            onClick={() => handleHireNow('other')}
            className="px-6 py-3 rounded-xl text-white font-bold"
            style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
            {tr.browseDescribe || 'Describe My Problem →'}
          </button>
        </div>
      }
    </div>);

}

function WorkerCard({ worker, onHire }) {
  return (
    <div className="rounded-2xl border overflow-hidden transition-all hover:shadow-lg bg-white" style={{ borderColor: '#E5E7EB' }}>
      <div className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">

        {/* Left Side: Avatar & Basic Info */}
        <div className="flex items-start sm:items-center gap-4 flex-1">
          <div className="relative flex-shrink-0">
            {worker.profile_photo_url ?
              <img src={worker.profile_photo_url} alt={worker.name} className="w-16 h-16 rounded-full object-cover shadow-sm" /> :
              <div className="w-16 h-16 rounded-full flex items-center justify-center text-2xl shadow-sm" style={{ background: '#FFF7ED' }}>
                👷
              </div>
            }
            {worker.availability_status === 'available' &&
              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white" style={{ background: '#16A34A' }} />
            }
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-bold text-lg" style={{ color: '#111827' }}>{worker.user_id?.name || 'Pro Worker'}</span>
              <CheckCircle className="w-4 h-4 flex-shrink-0" style={{ color: '#2563EB' }} />

              {/* Match Score Badge */}
              {worker.matchScore !== undefined && (
                <span className="ml-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700 border border-green-200">
                  <span className="text-green-600">✨</span>
                  {(worker.matchScore * 100).toFixed(0)}% Match
                </span>
              )}
            </div>

            <div className="text-sm truncate mb-2" style={{ color: '#6B7280' }}>
              {worker.profession_id?.profession_name || 'Worker'} • {worker.language === 'en' ? 'English' : worker.language === 'hi' ? 'Hindi' : 'Local Language'}
            </div>

            {/* Stats Row */}
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg" style={{ background: '#FFFBEB' }}>
                <span className="text-sm">⭐</span>
                <span className="font-bold text-sm" style={{ color: '#D97706' }}>{worker.rating_avg ? worker.rating_avg.toFixed(1) : 'New'}</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg" style={{ background: '#F0FDF4' }}>
                <span className="font-bold text-sm" style={{ color: '#16A34A' }}>{worker.total_jobs_completed || 0}</span>
                <span className="text-xs" style={{ color: '#9CA3AF' }}>Jobs</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg" style={{ background: '#EFF6FF' }}>
                <span className="font-bold text-sm" style={{ color: '#2563EB' }}>{worker.distance_km > 0 ? `${worker.distance_km}km` : '—'}</span>
                <span className="text-xs" style={{ color: '#9CA3AF' }}>Away</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Action Button */}
        <div className="w-full sm:w-auto mt-2 sm:mt-0 pl-0 sm:pl-4 sm:border-l border-gray-100 flex flex-col justify-center">
          <button
            onClick={onHire}
            className="w-full sm:w-[140px] py-3 rounded-xl text-white font-bold text-sm transition-all hover:opacity-90 shadow-sm flex items-center justify-center gap-2"
            style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
            Hire Now <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
}