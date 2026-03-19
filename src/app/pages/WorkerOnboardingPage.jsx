import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { apiCall, getToken, getUser } from '../../lib/api';
import { useAuth } from '../context/AuthContext';
import {
  Zap, MapPin, CheckCircle, Loader2, Camera, ChevronRight,
  AlertCircle, Navigation
} from 'lucide-react';

const SKILLS = [
  { id: 'plumber', icon: '🔧', name: 'Plumber', nameHi: 'प्लंबर', desc: 'Pipes, taps, drainage' },
  { id: 'electrician', icon: '⚡', name: 'Electrician', nameHi: 'इलेक्ट्रीशियन', desc: 'Wiring, fitting, AC' },
  { id: 'carpenter', icon: '🪚', name: 'Carpenter', nameHi: 'बढ़ई', desc: 'Furniture, doors, wood' },
  { id: 'painter', icon: '🎨', name: 'Painter', nameHi: 'पेंटर', desc: 'Walls, polish, colour' },
  { id: 'cleaner', icon: '🧹', name: 'Cleaner', nameHi: 'सफाईकर्मी', desc: 'Home, office, deep clean' },
  { id: 'mechanic', icon: '🔩', name: 'Mechanic', nameHi: 'मैकेनिक', desc: 'Car, bike, auto repair' },
  { id: 'technician', icon: '🛠️', name: 'Technician', nameHi: 'तकनीशियन', desc: 'AC, fridge, geyser' },
];

const RADII = [
  { value: 5, label: '5 km', desc: 'Neighbourhood' },
  { value: 10, label: '10 km', desc: 'Local area' },
  { value: 20, label: '20 km', desc: 'City-wide' },
];

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'mr', label: 'मराठी' },
  { code: 'te', label: 'తెలుగు' },
];

export function WorkerOnboardingPage() {
  const navigate = useNavigate();
  const { workerProfile, setWorkerProfile, refreshProfile } = useAuth();

  useEffect(() => {
    if (workerProfile) {
      navigate('/worker', { replace: true });
    }
  }, [workerProfile, navigate]);

  const [step, setStep] = useState(1);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [radius, setRadius] = useState(10);
  const [location, setLocation] = useState(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [language, setLanguage] = useState('en');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleSkill = (id) => {
    setSelectedSkills((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const detectLocation = () => {
    setGeoLoading(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(`/nominatim/reverse?lat=${latitude}&lon=${longitude}&format=json`);
          const data = await res.json();
          const city = data.address?.city || data.address?.town || data.address?.state || 'Your Location';
          setLocation({ lat: latitude, lng: longitude, city });
        } catch {
          setLocation({ lat: latitude, lng: longitude, city: 'Location Detected' });
        }
        setGeoLoading(false);
      },
      () => {
        setGeoError('Could not detect location. Please allow location access.');
        setGeoLoading(false);
      },
      { timeout: 10000 }
    );
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPhotoPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (selectedSkills.length === 0) {
      setError('Please select at least one skill');
      return;
    }
    setError('');
    setSaving(true);

    try {
      const token = getToken();
      const user = getUser();

      if (!user || !token) {
        setError('Not logged in. Please sign in first.');
        setSaving(false);
        return;
      }

      // Call our MongoDB backend to create worker profile
      const result = await apiCall('POST', '/workers/onboard', {
        user_id: user.id || user._id,
        skills: selectedSkills,
        latitude: location?.lat || null,
        longitude: location?.lng || null,
        service_radius: radius,
        language,
        profile_photo_url: photoPreview || null, // base64 for now
      }, token);

      if (result) {
        setWorkerProfile(result);
      }
      await refreshProfile();
      navigate('/worker', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const TOTAL_STEPS = 4;
  const progress = (step / TOTAL_STEPS) * 100;

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
      style={{ background: 'linear-gradient(135deg, #1E3A5F 0%, #2D5499 100%)' }}
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-10" style={{ background: '#F97316', transform: 'translate(30%, -30%)' }} />
      </div>

      <div className="relative w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl mb-3 shadow-lg" style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
            <Zap className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-bold text-white">Set Up Your Worker Profile</h1>
          <p className="text-orange-200 text-sm mt-1">Step {step} of {TOTAL_STEPS} — Take only 2 minutes</p>
        </div>

        {/* Progress bar */}
        <div className="h-2 rounded-full mb-6 overflow-hidden" style={{ background: 'rgba(255,255,255,0.2)' }}>
          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #F97316, #FBBF24)' }} />
        </div>

        <div className="rounded-2xl shadow-2xl overflow-hidden" style={{ background: 'white' }}>
          {/* ─── Step 1: Skills ─── */}
          {step === 1 && (
            <div className="p-6">
              <div className="mb-5">
                <h2 className="text-lg font-bold" style={{ color: '#1E3A5F' }}>1️⃣ What work do you do?</h2>
                <p className="text-sm mt-1" style={{ color: '#6B7280' }}>Select all that apply (multi-select)</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {SKILLS.map((skill) => (
                  <button
                    key={skill.id}
                    onClick={() => toggleSkill(skill.id)}
                    className="rounded-2xl p-4 border-2 text-left transition-all hover:shadow-md relative"
                    style={{
                      borderColor: selectedSkills.includes(skill.id) ? '#F97316' : '#E5E7EB',
                      background: selectedSkills.includes(skill.id) ? '#FFF7ED' : 'white',
                    }}
                  >
                    {selectedSkills.includes(skill.id) && (
                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: '#F97316' }}>
                        <CheckCircle className="w-3 h-3 text-white" />
                      </div>
                    )}
                    <div className="text-2xl mb-2">{skill.icon}</div>
                    <div className="font-bold text-sm" style={{ color: selectedSkills.includes(skill.id) ? '#EA580C' : '#111827' }}>{skill.name}</div>
                    <div className="text-xs" style={{ color: '#9CA3AF' }}>{skill.nameHi}</div>
                    <div className="text-xs mt-1" style={{ color: '#6B7280' }}>{skill.desc}</div>
                  </button>
                ))}
              </div>
              {error && <p className="text-sm mt-3" style={{ color: '#DC2626' }}>{error}</p>}
              <button
                onClick={() => { if (selectedSkills.length === 0) { setError('Pick at least one skill'); return; } setError(''); setStep(2); }}
                className="w-full mt-5 py-3.5 rounded-xl text-white font-bold flex items-center justify-center gap-2 transition-all hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}
              >
                Next: Service Area <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* ─── Step 2: Location & Radius ─── */}
          {step === 2 && (
            <div className="p-6">
              <div className="mb-5">
                <h2 className="text-lg font-bold" style={{ color: '#1E3A5F' }}>2️⃣ Where do you work?</h2>
                <p className="text-sm mt-1" style={{ color: '#6B7280' }}>We'll show you nearby jobs</p>
              </div>

              {/* Location detect */}
              <div className="mb-5">
                <button
                  onClick={detectLocation}
                  disabled={geoLoading}
                  className="w-full py-3 rounded-xl border-2 border-dashed flex items-center justify-center gap-2 transition-all hover:bg-blue-50"
                  style={{ borderColor: location ? '#16A34A' : '#2563EB', color: location ? '#16A34A' : '#2563EB' }}
                >
                  {geoLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : location ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <Navigation className="w-5 h-5" />
                  )}
                  <span className="font-semibold text-sm">
                    {geoLoading ? 'Detecting...' : location ? `📍 ${location.city}` : 'Auto-detect My Location'}
                  </span>
                </button>
                {geoError && (
                  <div className="flex items-center gap-2 mt-2 text-sm" style={{ color: '#DC2626' }}>
                    <AlertCircle className="w-4 h-4" /> {geoError}
                  </div>
                )}
              </div>

              {/* Service radius */}
              <div>
                <label className="block font-semibold text-sm mb-3" style={{ color: '#374151' }}>How far will you travel?</label>
                <div className="grid grid-cols-3 gap-3">
                  {RADII.map((r) => (
                    <button
                      key={r.value}
                      onClick={() => setRadius(r.value)}
                      className="rounded-xl p-3 border-2 text-center transition-all"
                      style={{
                        borderColor: radius === r.value ? '#F97316' : '#E5E7EB',
                        background: radius === r.value ? '#FFF7ED' : 'white',
                      }}
                    >
                      <div className="font-bold" style={{ color: radius === r.value ? '#EA580C' : '#111827' }}>{r.label}</div>
                      <div className="text-xs mt-0.5" style={{ color: '#9CA3AF' }}>{r.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 mt-5">
                <button onClick={() => setStep(1)} className="flex-1 py-3 rounded-xl border font-semibold text-sm transition-all hover:bg-gray-50" style={{ borderColor: '#E5E7EB', color: '#6B7280' }}>← Back</button>
                <button
                  onClick={() => setStep(3)}
                  className="flex-1 py-3 rounded-xl text-white font-bold flex items-center justify-center gap-2 transition-all hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ─── Step 3: Photo & Language ─── */}
          {step === 3 && (
            <div className="p-6">
              <div className="mb-5">
                <h2 className="text-lg font-bold" style={{ color: '#1E3A5F' }}>3️⃣ Profile Photo & Language</h2>
                <p className="text-sm mt-1" style={{ color: '#6B7280' }}>Photo builds trust with clients (optional)</p>
              </div>

              {/* Photo upload */}
              <div className="flex flex-col items-center mb-6">
                <label className="cursor-pointer group">
                  <div
                    className="w-24 h-24 rounded-full flex items-center justify-center overflow-hidden border-4 transition-all group-hover:border-orange-400"
                    style={{ borderColor: photoPreview ? '#F97316' : '#E5E7EB', background: '#F9FAFB' }}
                  >
                    {photoPreview ? (
                      <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-8 h-8" style={{ color: '#9CA3AF' }} />
                    )}
                  </div>
                  <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                </label>
                <p className="text-xs mt-2" style={{ color: '#9CA3AF' }}>{photoPreview ? 'Tap to change photo' : 'Tap to upload photo'}</p>
              </div>

              {/* Language */}
              <div>
                <label className="block font-semibold text-sm mb-3" style={{ color: '#374151' }}>Preferred Language</label>
                <div className="grid grid-cols-2 gap-2">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => setLanguage(l.code)}
                      className="py-2.5 rounded-xl border text-sm transition-all"
                      style={{
                        borderColor: language === l.code ? '#F97316' : '#E5E7EB',
                        background: language === l.code ? '#FFF7ED' : 'white',
                        color: language === l.code ? '#EA580C' : '#374151',
                        fontWeight: language === l.code ? 700 : 400,
                      }}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 mt-5">
                <button onClick={() => setStep(2)} className="flex-1 py-3 rounded-xl border font-semibold text-sm" style={{ borderColor: '#E5E7EB', color: '#6B7280' }}>← Back</button>
                <button onClick={() => setStep(4)} className="flex-1 py-3 rounded-xl text-white font-bold flex items-center justify-center gap-2" style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
                  Review <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ─── Step 4: Review & Submit ─── */}
          {step === 4 && (
            <div className="p-6">
              <div className="mb-5">
                <h2 className="text-lg font-bold" style={{ color: '#1E3A5F' }}>4️⃣ Review Your Profile</h2>
                <p className="text-sm mt-1" style={{ color: '#6B7280' }}>Everything looks good? Let's go!</p>
              </div>

              <div className="space-y-3 mb-5">
                <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#F0FDF4', border: '1px solid #86EFAC' }}>
                  <span className="text-xl">{selectedSkills.map((s) => SKILLS.find((sk) => sk.id === s)?.icon).join(' ')}</span>
                  <div>
                    <div className="text-xs font-semibold" style={{ color: '#16A34A' }}>Skills</div>
                    <div className="text-sm font-bold" style={{ color: '#111827' }}>{selectedSkills.join(', ')}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
                  <MapPin className="w-5 h-5" style={{ color: '#2563EB' }} />
                  <div>
                    <div className="text-xs font-semibold" style={{ color: '#2563EB' }}>Service Area</div>
                    <div className="text-sm font-bold" style={{ color: '#111827' }}>
                      {location?.city || 'Location not set'} — {radius} km radius
                    </div>
                  </div>
                </div>

                {photoPreview && (
                  <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#FFF7ED', border: '1px solid #FED7AA' }}>
                    <img src={photoPreview} alt="Profile" className="w-10 h-10 rounded-full object-cover" />
                    <div>
                      <div className="text-xs font-semibold" style={{ color: '#EA580C' }}>Profile Photo</div>
                      <div className="text-sm" style={{ color: '#6B7280' }}>Photo uploaded ✓</div>
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl mb-4" style={{ background: '#FEF2F2', border: '1px solid #FCA5A5' }}>
                  <AlertCircle className="w-4 h-4 flex-shrink-0" style={{ color: '#DC2626' }} />
                  <span className="text-sm" style={{ color: '#DC2626' }}>{error}</span>
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => setStep(3)} className="flex-1 py-3 rounded-xl border font-semibold text-sm" style={{ borderColor: '#E5E7EB', color: '#6B7280' }}>← Back</button>
                <button
                  onClick={handleSubmit}
                  disabled={saving}
                  className="flex-2 flex-grow py-3 rounded-xl text-white font-bold flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)' }}
                >
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                  {saving ? 'Saving...' : 'Go to My Dashboard! 🎉'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
