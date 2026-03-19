import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router';
import { apiRequest } from '../../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { LanguageContext, LanguageProvider } from '../context/LanguageContext';
import { languages, languageLabels, t } from '../utils/translations';
import {
  Zap, MapPin, CheckCircle, Loader2, Camera, ChevronRight,
  AlertCircle, Navigation, Wrench, Hammer, Paintbrush,
  Sparkles, Settings, Cpu, Globe
} from
  'lucide-react';

const SKILLS = [
  { id: 'plumber', icon: Wrench, color: '#2563EB', name: 'Plumber', nameHi: 'प्लंबर', desc: 'Pipes, taps, drainage' },
  { id: 'electrician', icon: Zap, color: '#D97706', name: 'Electrician', nameHi: 'इलेक्ट्रीशियन', desc: 'Wiring, fitting, AC' },
  { id: 'carpenter', icon: Hammer, color: '#92400E', name: 'Carpenter', nameHi: 'बढ़ई', desc: 'Furniture, doors, wood' },
  { id: 'painter', icon: Paintbrush, color: '#7C3AED', name: 'Painter', nameHi: 'पेंटर', desc: 'Walls, polish, colour' },
  { id: 'cleaner', icon: Sparkles, color: '#059669', name: 'Cleaner', nameHi: 'सफाईकर्मी', desc: 'Home, office, deep clean' },
  { id: 'mechanic', icon: Settings, color: '#475569', name: 'Mechanic', nameHi: 'मैकेनिक', desc: 'Car, bike, auto repair' },
  { id: 'technician', icon: Cpu, color: '#0891B2', name: 'Technician', nameHi: 'तकनीशियन', desc: 'AC, fridge, geyser' }];


const RADII = [
  { value: 5, label: '5 km', desc: 'Neighbourhood' },
  { value: 10, label: '10 km', desc: 'Local area' },
  { value: 20, label: '20 km', desc: 'City-wide' }];


const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'mr', label: 'मराठी' },
  { code: 'te', label: 'తెలుగు' }];



function WorkerOnboardingInner() {
  const navigate = useNavigate();
  const { accessToken, setWorkerProfile, refreshProfile } = useAuth();

  const { lang, setLang } = useContext(LanguageContext);

  const [step, setStep] = useState(1);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [radius, setRadius] = useState(10);
  const [location, setLocation] = useState(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [language, setLanguage] = useState(lang);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleSkill = (id) => {
    setSelectedSkills((prev) =>
      prev.includes(id) ? [] : [id]
    );
  };

  const detectLocation = () => {
    setGeoLoading(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1&accept-language=${lang}`);
          const data = await res.json();
          const a = data.address || {};
          const area = a.suburb || a.neighbourhood || a.village || a.hamlet || a.quarter || '';
          const city = a.city || a.town || a.municipality || a.county || a.state_district || '';
          const state = a.state || '';

          // Force Area, City, State format structure
          let displayName = '';
          const parts = [area, city, state].filter(Boolean);
          if (parts.length > 0) {
            // Filter duplicates if any (e.g., suburb and city might sometimes return the same string)
            displayName = [...new Set(parts)].join(', ');
          } else {
            displayName = data.display_name?.split(', ').slice(0, 3).join(', ') || t[lang].locationDetected;
          }

          // Apply custom override for Andheri West
          if (displayName.includes('Andheri West')) {
            displayName = displayName.replace('Andheri West', t[lang].andheriWest);
          }

          setLocation({ lat: latitude, lng: longitude, city: displayName });
        } catch {
          setLocation({ lat: latitude, lng: longitude, city: t[lang].locationDetected });
        }
        setGeoLoading(false);
      },
      (err) => {
        setGeoError('Could not detect location. Please allow location access.');
        setGeoLoading(false);
      },
      { timeout: 10000 }
    );
  };

  // Auto-translate location name if language is changed after detection
  React.useEffect(() => {
    if (location?.lat && location?.lng && !geoLoading) {
      const updateLocationLanguage = async () => {
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${location.lat}&lon=${location.lng}&format=json&addressdetails=1&accept-language=${lang}`);
          const data = await res.json();
          const a = data.address || {};
          const area = a.suburb || a.neighbourhood || a.village || a.hamlet || a.quarter || '';
          const city = a.city || a.town || a.municipality || a.county || a.state_district || '';
          const state = a.state || '';

          let displayName = '';
          const parts = [area, city, state].filter(Boolean);
          if (parts.length > 0) {
            displayName = [...new Set(parts)].join(', ');
          } else if (data.display_name) {
            displayName = data.display_name.split(', ').slice(0, 3).join(', ');
          } else {
            displayName = t[lang].locationDetected;
          }

          if (displayName.includes('Andheri West')) {
            displayName = displayName.replace('Andheri West', t[lang].andheriWest);
          }

          setLocation(prev => ({ ...prev, city: displayName }));
        } catch (e) {
          // Silently fail and keep existing translation
        }
      };
      updateLocationLanguage();
    }
  }, [lang]);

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
      let profile_photo_url = null;

      // Upload photo if selected
      if (photoFile && accessToken) {
        const formData = new FormData();
        formData.append('photo', photoFile);
        const photoRes = await fetch(
          `${(await import('../../lib/supabase')).API_BASE}/worker/profile-photo`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${accessToken}` },
            body: formData
          }
        );
        const photoData = await photoRes.json();
        profile_photo_url = photoData.url || null;
      }

      const result = await apiRequest(
        '/worker/onboarding',
        {
          method: 'POST',
          body: JSON.stringify({
            skills: selectedSkills,
            latitude: location?.lat || null,
            longitude: location?.lng || null,
            service_radius: radius,
            language,
            profile_photo_url
          })
        },
        accessToken
      );

      setWorkerProfile(result.workerProfile);
      await refreshProfile();
      navigate('/worker', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const TOTAL_STEPS = 4;
  const progress = step / TOTAL_STEPS * 100;

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
      style={{ background: 'linear-gradient(135deg, #1E3A5F 0%, #2D5499 100%)' }}>

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-10" style={{ background: '#F97316', transform: 'translate(30%, -30%)' }} />
      </div>

      <div className="relative w-full max-w-lg z-10">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl mb-3 shadow-lg" style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
            <Zap className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-bold text-white">{t[lang].workerSetupTitle}</h1>
          <p className="text-orange-200 text-sm mt-1">{t[lang].workerSetupDesc} {step} {t[lang].workerSetupOf} {TOTAL_STEPS} {t[lang].workerSetupTakes}</p>

          {/* Language selector */}
          <div className="flex justify-center mt-3">
            <div
              className="inline-flex items-center gap-1 rounded-full px-1 py-1"
              style={{ background: 'rgba(255,255,255,0.15)' }}
            >
              <Globe className="w-3.5 h-3.5 ml-2" style={{ color: 'rgba(255,255,255,0.6)' }} />
              {languages.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className="px-3 py-1 rounded-full text-xs font-semibold transition-all"
                  style={{
                    background: lang === l ? '#F97316' : 'transparent',
                    color: lang === l ? 'white' : 'rgba(255,255,255,0.7)',
                  }}
                >
                  {languageLabels[l]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-2 rounded-full mb-6 overflow-hidden" style={{ background: 'rgba(255,255,255,0.2)' }}>
          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #F97316, #FBBF24)' }} />
        </div>

        <div className="rounded-2xl shadow-2xl overflow-hidden" style={{ background: 'white' }}>
          {/* ─── Step 1: Skills ─── */}
          {step === 1 &&
            <div className="p-6">
              <div className="mb-5">
                <h2 className="text-lg font-bold" style={{ color: '#1E3A5F' }}>{t[lang].step1Title}</h2>
                <p className="text-sm mt-1" style={{ color: '#6B7280' }}>{t[lang].step1Desc}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {SKILLS.map((skill) =>
                  <button
                    key={skill.id}
                    onClick={() => toggleSkill(skill.id)}
                    className="rounded-2xl p-4 border-2 text-left transition-all hover:shadow-md relative"
                    style={{
                      borderColor: selectedSkills.includes(skill.id) ? '#F97316' : '#E5E7EB',
                      background: selectedSkills.includes(skill.id) ? '#FFF7ED' : 'white'
                    }}>

                    {selectedSkills.includes(skill.id) &&
                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: '#F97316' }}>
                        <CheckCircle className="w-3 h-3 text-white" />
                      </div>
                    }
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-2" style={{ background: `${skill.color}15` }}>
                      <skill.icon className="w-5 h-5" style={{ color: skill.color }} />
                    </div>
                    <div className="font-bold text-sm" style={{ color: selectedSkills.includes(skill.id) ? '#EA580C' : '#111827' }}>
                      {t[lang][`skill${skill.id.charAt(0).toUpperCase() + skill.id.slice(1)}`] || skill.name}
                    </div>
                    {lang !== 'en' && <div className="text-xs" style={{ color: '#9CA3AF' }}>{skill.name}</div>}
                    <div className="text-xs mt-1" style={{ color: '#6B7280' }}>{skill.desc}</div>
                  </button>
                )}
              </div>
              {error && <p className="text-sm mt-3" style={{ color: '#DC2626' }}>{error}</p>}
              <button
                onClick={() => { if (selectedSkills.length === 0) { setError(t[lang].errPickSkill); return; } setError(''); setStep(2); }}
                className="w-full mt-5 py-3.5 rounded-xl text-white font-bold flex items-center justify-center gap-2 transition-all hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>

                {t[lang].btnNextLocation} <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          }

          {/* ─── Step 2: Location & Radius ─── */}
          {step === 2 &&
            <div className="p-6">
              <div className="mb-5">
                <h2 className="text-lg font-bold" style={{ color: '#1E3A5F' }}>{t[lang].step2Title}</h2>
                <p className="text-sm mt-1" style={{ color: '#6B7280' }}>{t[lang].step2Desc}</p>
              </div>

              {/* Location detect */}
              <div className="mb-5">
                <button
                  onClick={detectLocation}
                  disabled={geoLoading}
                  className="w-full py-3 rounded-xl border-2 border-dashed flex items-center justify-center gap-2 transition-all hover:bg-blue-50"
                  style={{ borderColor: location ? '#16A34A' : '#2563EB', color: location ? '#16A34A' : '#2563EB' }}>

                  {geoLoading ?
                    <Loader2 className="w-5 h-5 animate-spin" /> :
                    location ?
                      <CheckCircle className="w-5 h-5" /> :

                      <Navigation className="w-5 h-5" />
                  }
                  <span className="font-semibold text-sm">
                    {geoLoading ? t[lang].detected && t[lang].detected.replace('Detected', 'Detecting...') : location ? `📍 ${location.city}` : t[lang].btnAutoLocalize}
                  </span>
                </button>
                {geoError &&
                  <div className="flex items-center gap-2 mt-2 text-sm" style={{ color: '#DC2626' }}>
                    <AlertCircle className="w-4 h-4" /> {t[lang].errNoLocation}
                  </div>
                }
              </div>

              {/* Service radius */}
              <div>
                <label className="block font-semibold text-sm mb-3" style={{ color: '#374151' }}>{t[lang].radiusLabel}</label>
                <div className="grid grid-cols-3 gap-3">
                  {RADII.map((r) =>
                    <button
                      key={r.value}
                      onClick={() => setRadius(r.value)}
                      className="rounded-xl p-3 border-2 text-center transition-all"
                      style={{
                        borderColor: radius === r.value ? '#F97316' : '#E5E7EB',
                        background: radius === r.value ? '#FFF7ED' : 'white'
                      }}>

                      <div className="font-bold" style={{ color: radius === r.value ? '#EA580C' : '#111827' }}>
                        {t[lang][`radius${r.value}km`] || r.label}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: '#9CA3AF' }}>
                        {t[lang][`radius${r.value}desc`] || r.desc}
                      </div>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex gap-3 mt-5">
                <button onClick={() => setStep(1)} className="flex-1 py-3 rounded-xl border font-semibold text-sm transition-all hover:bg-gray-50" style={{ borderColor: '#E5E7EB', color: '#6B7280' }}>← {t[lang].back}</button>
                <button
                  onClick={() => setStep(3)}
                  className="flex-1 py-3 rounded-xl text-white font-bold flex items-center justify-center gap-2 transition-all hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>

                  {t[lang].btnNext} <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          }

          {/* ─── Step 3: Photo & Language ─── */}
          {step === 3 &&
            <div className="p-6">
              <div className="mb-5">
                <h2 className="text-lg font-bold" style={{ color: '#1E3A5F' }}>{t[lang].step3Title}</h2>
                <p className="text-sm mt-1" style={{ color: '#6B7280' }}>{t[lang].step3Desc}</p>
              </div>

              {/* Photo upload */}
              <div className="flex flex-col items-center mb-6">
                <label className="cursor-pointer group">
                  <div
                    className="w-24 h-24 rounded-full flex items-center justify-center overflow-hidden border-4 transition-all group-hover:border-orange-400"
                    style={{ borderColor: photoPreview ? '#F97316' : '#E5E7EB', background: '#F9FAFB' }}>

                    {photoPreview ?
                      <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" /> :

                      <Camera className="w-8 h-8" style={{ color: '#9CA3AF' }} />
                    }
                  </div>
                  <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                </label>
                <p className="text-xs mt-2" style={{ color: '#9CA3AF' }}>{photoPreview ? t[lang].tapPhotoChange : t[lang].tapPhotoUpload}</p>
              </div>

              {/* Language */}
              <div>
                <label className="block font-semibold text-sm mb-3" style={{ color: '#374151' }}>{t[lang].prefLangLabel}</label>
                <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#FFF7ED', border: '1px solid #FED7AA' }}>
                  <Globe className="w-5 h-5" style={{ color: '#F97316' }} />
                  <div>
                    <div className="font-bold text-sm" style={{ color: '#EA580C' }}>{languageLabels[lang]}</div>
                    <div className="text-xs" style={{ color: '#9CA3AF' }}>{t[lang].changeLangSelector}</div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-5">
                <button onClick={() => setStep(2)} className="flex-1 py-3 rounded-xl border font-semibold text-sm" style={{ borderColor: '#E5E7EB', color: '#6B7280' }}>← {t[lang].back}</button>
                <button onClick={() => setStep(4)} className="flex-1 py-3 rounded-xl text-white font-bold flex items-center justify-center gap-2" style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
                  {t[lang].btnReview} <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          }

          {/* ─── Step 4: Review & Submit ─── */}
          {step === 4 &&
            <div className="p-6">
              <div className="mb-5">
                <h2 className="text-lg font-bold" style={{ color: '#1E3A5F' }}>{t[lang].step4Title}</h2>
                <p className="text-sm mt-1" style={{ color: '#6B7280' }}>{t[lang].step4Desc}</p>
              </div>

              <div className="space-y-3 mb-5">
                <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#F0FDF4', border: '1px solid #86EFAC' }}>
                  <div className="flex items-center gap-1">
                    {selectedSkills.map((s) => {
                      const sk = SKILLS.find((sk) => sk.id === s);
                      if (!sk) return null;
                      const Icon = sk.icon;
                      return <Icon key={s} className="w-5 h-5" style={{ color: sk.color }} />;
                    })}
                  </div>
                  <div>
                    <div className="text-xs font-semibold" style={{ color: '#16A34A' }}>{t[lang].reviewSkills}</div>
                    <div className="text-sm font-bold" style={{ color: '#111827' }}>{selectedSkills.join(', ')}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
                  <MapPin className="w-5 h-5" style={{ color: '#2563EB' }} />
                  <div>
                    <div className="text-xs font-semibold" style={{ color: '#2563EB' }}>{t[lang].reviewLocation}</div>
                    <div className="text-sm font-bold" style={{ color: '#111827' }}>
                      {location?.city || t[lang].locationNotSet} — {radius} {t[lang].kmRadius}
                    </div>
                  </div>
                </div>

                {photoPreview &&
                  <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#FFF7ED', border: '1px solid #FED7AA' }}>
                    <img src={photoPreview} alt="Profile" className="w-10 h-10 rounded-full object-cover" />
                    <div>
                      <div className="text-xs font-semibold" style={{ color: '#EA580C' }}>{t[lang].reviewPhoto}</div>
                      <div className="text-sm" style={{ color: '#6B7280' }}>{t[lang].photoUploaded}</div>
                    </div>
                  </div>
                }
              </div>

              {error &&
                <div className="flex items-center gap-2 p-3 rounded-xl mb-4" style={{ background: '#FEF2F2', border: '1px solid #FCA5A5' }}>
                  <AlertCircle className="w-4 h-4 flex-shrink-0" style={{ color: '#DC2626' }} />
                  <span className="text-sm" style={{ color: '#DC2626' }}>{error}</span>
                </div>
              }

              <div className="flex gap-3">
                <button onClick={() => setStep(3)} className="flex-1 py-3 rounded-xl border font-semibold text-sm" style={{ borderColor: '#E5E7EB', color: '#6B7280' }}>← {t[lang].back}</button>
                <button
                  onClick={handleSubmit}
                  disabled={saving}
                  className="flex-2 flex-grow py-3 rounded-xl text-white font-bold flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)' }}>

                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                  {saving ? t[lang].btnSaving : t[lang].btnSaveProfile}
                </button>
              </div>
            </div>
          }
        </div>
      </div>
    </div>);

}

export function WorkerOnboardingPage() {
  return (
    <LanguageProvider>
      <WorkerOnboardingInner />
    </LanguageProvider>
  );
}