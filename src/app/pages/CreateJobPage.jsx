import React, { useState, useContext, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { jobsApi } from '../../lib/api';
import { useAuth } from '../context/AuthContext';
import { VoiceJobModal } from '../components/voice/VoiceJobModal';
import { LanguageContext } from '../context/LanguageContext';
import { t } from '../utils/translations';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { format } from 'date-fns';
import { DateTimePicker } from '../components/ui/date-time-picker';
import {
  MapPin, Calendar, Clock, AlertTriangle, CheckCircle,
  Navigation, Loader2, ArrowLeft, Send, Mic,
  Wrench, Zap, Hammer, Paintbrush, Settings, Sparkles, HardHat, PenTool
} from 'lucide-react';

// Fix Leaflet default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
});

const SKILLS = [
  { id: 'plumber', Icon: Wrench, txKey: 'skillPlumber' },
  { id: 'electrician', Icon: Zap, txKey: 'skillElectrician' },
  { id: 'carpenter', Icon: Hammer, txKey: 'skillCarpenter' },
  { id: 'painter', Icon: Paintbrush, txKey: 'skillPainter' },
  { id: 'mechanic', Icon: Settings, txKey: 'skillMechanic' },
  { id: 'cleaner', Icon: Sparkles, txKey: 'skillCleaner' },
  { id: 'technician', Icon: PenTool, txKey: 'skillTechnician' },
  { id: 'other', Icon: HardHat, txKey: 'skillOther' },
];

function LocationMarker({ position, setPosition, setLocationText }) {
  const markerRef = useRef(null);
  useMapEvents({
    click(e) {
      setPosition(e.latlng);
      reverseGeocode(e.latlng.lat, e.latlng.lng, setLocationText);
    }
  });
  return position === null ? null : (
    <Marker draggable={true}
      eventHandlers={{
        dragend() {
          const marker = markerRef.current;
          if (marker != null) {
            const newPos = marker.getLatLng();
            setPosition(newPos);
            reverseGeocode(newPos.lat, newPos.lng, setLocationText);
          }
        }
      }}
      position={position} ref={markerRef} />
  );
}

async function reverseGeocode(lat, lon, setLocationText) {
  try {
    const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
    const data = await res.json();
    if (data && (data.city || data.locality || data.principalSubdivision)) {
      const parts = [data.locality, data.city, data.principalSubdivision].filter(Boolean);
      setLocationText([...new Set(parts)].join(', ') || 'Location detected');
    } else {
      setLocationText('Location detected');
    }
  } catch (err) {
    console.error('Geocoding error:', err);
    setLocationText('Location detected');
  }
}

export function CreateJobPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { accessToken, profile } = useAuth();
  const { language } = useContext(LanguageContext);
  const tx = t[language] || t.en;

  const preSkill = searchParams.get('skill') || '';
  const workerId = searchParams.get('worker') || '';
  const preUrgency = searchParams.get('urgency') || 'normal';
  const preDate = searchParams.get('date') || '';
  const preDesc = searchParams.get('desc') || '';

  const [skill, setSkill] = useState(preSkill);
  const [description, setDescription] = useState(preDesc);
  const [urgency, setUrgency] = useState(preUrgency);
  const [preferredDate, setPreferredDate] = useState(preDate ? new Date(preDate) : null);
  const [preferredTime, setPreferredTime] = useState('');
  const [location, setLocation] = useState('');
  const [position, setPosition] = useState(null);
  const [budget, setBudget] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);

  const handleVoiceComplete = (params) => {
    if (params.job_type) setSkill(params.job_type.toLowerCase());
    if (params.location) setLocation(params.location);
    if (params.date) setPreferredDate(params.date);
    if (params.time) setPreferredTime(params.time);
    if (params.budget) setBudget(String(params.budget).replace(/[^0-9]/g, ''));
    if (params.description) setDescription(params.description);
    if (params.urgency) {
      const u = params.urgency.toLowerCase();
      setUrgency(u === 'high' || u === 'urgent' ? 'high' : u === 'emergency' ? 'emergency' : 'normal');
    }
    setVoiceModalOpen(false);
  };

  const detectLocation = () => {
    setGeoLoading(true);
    if (!navigator.geolocation) {
      setLocation('Geolocation is not supported by your browser');
      setGeoLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPosition(coords);
        await reverseGeocode(coords.lat, coords.lng, setLocation);
        setGeoLoading(false);
      },
      (err) => {
        if (err.code === 1) setLocation('Please allow location access in your browser settings');
        else if (err.code === 2) setLocation('Location unavailable');
        else if (err.code === 3) setLocation('Location request timed out');
        else setLocation('Failed to get location');
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!skill) { setError(tx.errSelectSkill || 'Please select a skill.'); return; }
    if (!description.trim()) { setError(tx.errDescribeIssue || 'Please describe your issue.'); return; }
    if (!preferredDate) { setError(tx.errDate || 'Please specify a preferred date.'); return; }
    if (!preferredTime) { setError(tx.errTime || 'Please specify a preferred time.'); return; }
    if (!location) { setError(tx.errLocation || 'Please select a location.'); return; }
    if (!budget) { setError(tx.errBudget || 'Please enter a valid quotation amount.'); return; }
    setError('');
    setLoading(true);
    try {
      const newJob = await jobsApi.create({
        skill,
        description: description.trim(),
        urgency,
        preferred_date: preferredDate ? format(preferredDate, 'yyyy-MM-dd') : tx.flexible,
        preferred_time: preferredTime || tx.flexible,
        location,
        latitude: position?.lat,
        longitude: position?.lng,
        budget_estimate: budget ? `₹${budget}` : tx.notMentioned,
        language: profile?.language || language || 'en'
      });

      if (workerId) {
        // If coming directly from a worker profile, auto-assign here and go to dashboard
        try {
          await jobsApi.assign(newJob._id, workerId);
          setTimeout(() => navigate('/client'), 2000);
        } catch (assignErr) {
          console.error('Auto-assignment failed:', assignErr);
          // Fallback to manual selection if auto-assign fails
          setTimeout(() => navigate('/select-worker/' + newJob._id + '?skill=' + skill), 2000);
        }
      } else {
        // Standard flow: allow them to select a worker from the list
        setTimeout(() => navigate('/select-worker/' + newJob._id + '?skill=' + skill), 2000);
      }

      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : tx.errPostJob);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
          style={{ background: '#F0FDF4', border: '4px solid #86EFAC' }}>
          <CheckCircle className="w-10 h-10" style={{ color: '#16A34A' }} />
        </div>
        <h2 className="text-2xl font-bold mb-2" style={{ color: '#1E3A5F' }}>{tx.jobPostedSuccessTitle}</h2>
        <p className="text-sm mb-2" style={{ color: '#6B7280' }}>{tx.jobPostedSuccessDesc}</p>
        <p className="text-xs" style={{ color: '#9CA3AF' }}>{tx.redirectingDashboard}</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Back */}
      <button onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm mb-6 transition-colors hover:text-orange-600"
        style={{ color: '#6B7280' }}>
        <ArrowLeft className="w-4 h-4" /> {tx.back}
      </button>

      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: '#1E3A5F' }}>{tx.postJobHeading || 'Post a Job'}</h1>
            <p className="text-sm mt-1" style={{ color: '#6B7280' }}>{tx.postJobSubheading || 'Describe your requirement — workers will send you quotes'}</p>
          </div>
          {/* Voice shortcut */}
          <button type="button" onClick={() => setVoiceModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl font-semibold text-sm border-2 transition-all hover:shadow-md"
            style={{ borderColor: '#F97316', color: '#EA580C', background: '#FFF7ED' }}
            title="Post job by speaking">
            <Mic className="w-4 h-4" />
            <span className="hidden sm:inline">Use Voice</span>
          </button>
        </div>
        {(skill || location || preferredDate) && (
          <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-xl text-xs"
            style={{ background: '#F0FDF4', border: '1px solid #86EFAC', color: '#16A34A' }}>
            <CheckCircle className="w-3.5 h-3.5" />
            Fields pre-filled from voice. Review and click Post Job.
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Skill */}
        <div>
          <label className="block font-semibold text-sm mb-3" style={{ color: '#374151' }}>
            {tx.createJobServiceLabel} <span style={{ color: '#DC2626' }}>*</span>
          </label>
          <div className="grid grid-cols-4 gap-2">
            {SKILLS.map((s) => (
              <button key={s.id} type="button" onClick={() => setSkill(s.id)}
                className="rounded-xl p-3 border-2 text-center transition-all hover:shadow-sm"
                style={{ borderColor: skill === s.id ? '#F97316' : '#E5E7EB', background: skill === s.id ? '#FFF7ED' : 'white' }}>
                <div className="flex justify-center mb-1.5">
                  <s.Icon className="w-6 h-6" style={{ color: skill === s.id ? '#EA580C' : '#6B7280' }} />
                </div>
                <div className="text-xs font-semibold" style={{ color: skill === s.id ? '#EA580C' : '#374151' }}>{tx[s.txKey]}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block font-semibold text-sm mb-2" style={{ color: '#374151' }}>
            {tx.createJobIssueLabel} <span style={{ color: '#DC2626' }}>*</span>
          </label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder={tx.createJobIssuePlaceholder} rows={4}
            className="w-full px-4 py-3 rounded-xl border outline-none focus:ring-2 focus:ring-orange-300 resize-none"
            style={{ borderColor: '#E5E7EB', fontSize: '0.95rem', lineHeight: 1.6 }} />
          <p className="text-xs mt-1" style={{ color: '#9CA3AF' }}>{tx.createJobIssueHint}</p>
        </div>

        {/* Urgency */}
        <div>
          <label className="block font-semibold text-sm mb-2" style={{ color: '#374151' }}>{tx.createJobUrgencyLabel}</label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { v: 'normal', icon: '📅', labelKey: 'urgencyScheduled', subKey: 'urgencyDays', color: '#16A34A', bg: '#F0FDF4' },
              { v: 'high', icon: '⚡', labelKey: 'urgencyUrgent', subKey: 'urgencyToday', color: '#D97706', bg: '#FFFBEB' },
              { v: 'emergency', icon: '🚨', labelKey: 'urgencyEmergencyLabel', subKey: 'urgencyRightNow', color: '#DC2626', bg: '#FEF2F2' },
            ].map(({ v, icon, labelKey, subKey, color, bg }) => (
              <button key={v} type="button" onClick={() => setUrgency(v)}
                className="rounded-xl p-3 border-2 text-center transition-all"
                style={{ borderColor: urgency === v ? color : '#E5E7EB', background: urgency === v ? bg : 'white' }}>
                <div className="text-xl mb-1">{icon}</div>
                <div className="font-bold text-xs" style={{ color: urgency === v ? color : '#374151' }}>{tx[labelKey]}</div>
                <div className="text-xs" style={{ color: '#9CA3AF' }}>{tx[subKey]}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Date & Time — shadcn DateTimePicker */}
        <div>
          <label className="block font-semibold text-sm mb-2" style={{ color: '#374151' }}>
            <Calendar className="w-4 h-4 inline mr-1" />
            {tx.createJobDateLabel || 'Preferred Date & Time'} <span style={{ color: '#DC2626' }}>*</span>
          </label>
          <DateTimePicker
            date={preferredDate}
            onDateChange={setPreferredDate}
            time={preferredTime}
            onTimeChange={setPreferredTime}
            placeholder="Select date and time for the job"
          />
          {preferredDate && preferredTime && (
            <p className="text-xs mt-1.5 font-medium" style={{ color: '#16A34A' }}>
              <CheckCircle className="w-3.5 h-3.5 inline mr-1" />
              Scheduled for {format(preferredDate, 'EEEE, d MMMM yyyy')}
              {' at '}
              {(() => {
                const [h, m] = preferredTime.split(':').map(Number);
                return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
              })()}
            </p>
          )}
        </div>

        {/* Location */}
        <div>
          <label className="block font-semibold text-sm mb-2" style={{ color: '#374151' }}>
            <MapPin className="w-4 h-4 inline mr-1" />{tx.createJobLocationLabel} <span style={{ color: '#DC2626' }}>*</span>
          </label>
          <div className="flex gap-2">
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)}
              placeholder={tx.createJobLocationPlaceholder}
              className="flex-1 px-4 py-3 rounded-xl border outline-none focus:ring-2 focus:ring-orange-300"
              style={{ borderColor: '#E5E7EB' }} />
            <button type="button" onClick={detectLocation}
              className="flex items-center gap-1.5 px-3 py-3 rounded-xl border transition-all hover:bg-blue-50"
              style={{ borderColor: '#BFDBFE', color: '#2563EB' }}>
              {geoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
              <span className="text-xs font-semibold hidden sm:inline">{position ? tx.detected : tx.autoDetect}</span>
            </button>
          </div>
          {position && (
            <>
              <div className="mt-2 h-40 w-full rounded-xl overflow-hidden border border-gray-200">
                <MapContainer center={position} zoom={15} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
                  <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <LocationMarker position={position} setPosition={setPosition} setLocationText={setLocation} />
                </MapContainer>
              </div>
              <p className="text-xs mt-1 flex items-center gap-1" style={{ color: '#16A34A' }}>
                <CheckCircle className="w-3 h-3" /> {tx.gpsCaptured}
              </p>
            </>
          )}
        </div>

        {/* Budget */}
        <div>
          <label className="block font-semibold text-sm mb-2" style={{ color: '#374151' }}>{tx.createJobBudgetLabel || 'Quotation Amount'} <span style={{ color: '#DC2626' }}>*</span></label>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium" style={{ color: '#374151' }}>₹</span>
            <input type="number" value={budget} onChange={(e) => setBudget(e.target.value)}
              placeholder="e.g. 500"
              className="flex-1 px-4 py-3 rounded-xl border outline-none focus:ring-2 focus:ring-orange-300"
              style={{ borderColor: '#E5E7EB' }} />
          </div>
        </div>

        {/* Emergency notice */}
        {urgency === 'emergency' && (
          <div className="flex items-start gap-3 p-4 rounded-2xl" style={{ background: '#FEF2F2', border: '1px solid #FCA5A5' }}>
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: '#DC2626' }} />
            <div>
              <div className="font-bold text-sm" style={{ color: '#DC2626' }}>{tx.emergencyJobTitle}</div>
              <p className="text-xs mt-1" style={{ color: '#6B7280' }}>{tx.emergencyJobDesc}</p>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: '#FEF2F2', border: '1px solid #FCA5A5' }}>
            <AlertTriangle className="w-4 h-4 flex-shrink-0" style={{ color: '#DC2626' }} />
            <span className="text-sm" style={{ color: '#DC2626' }}>{error}</span>
          </div>
        )}

        <button type="submit" disabled={loading}
          className="w-full py-4 rounded-2xl text-white font-bold text-base flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-60"
          style={{ background: urgency === 'emergency' ? 'linear-gradient(135deg, #DC2626, #B91C1C)' : 'linear-gradient(135deg, #F97316, #EA580C)' }}>
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          {loading ? tx.btnPosting : urgency === 'emergency' ? tx.btnPostEmergency : tx.btnPostJob}
        </button>
      </form>

      {/* Voice job posting modal */}
      <VoiceJobModal
        isOpen={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        onComplete={handleVoiceComplete}
        language={profile?.language || 'hi'}
      />
    </div>
  );
}