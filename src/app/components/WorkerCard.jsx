import React from 'react';
import { SKILL_ICONS, SKILL_COLORS, SKILL_BG } from '../data/mockData';
import { t } from '../utils/translations';
import { Star, MapPin, CheckCircle, Clock } from 'lucide-react';








export function WorkerCard({ worker, lang, onHire, compact = false }) {
  const tr = t[lang];
  const skillIcon = SKILL_ICONS[worker.skill] || '👷';
  const skillColor = SKILL_COLORS[worker.skill] || '#6B7280';
  const skillBg = SKILL_BG[worker.skill] || '#F3F4F6';

  const availabilityConfig = {
    available: { label: tr.available, color: '#16A34A', bg: '#DCFCE7' },
    busy: { label: tr.busy, color: '#D97706', bg: '#FEF3C7' },
    offline: { label: tr.offline, color: '#6B7280', bg: '#F3F4F6' }
  };
  const avail = availabilityConfig[worker.availability];

  return (
    <div
      className="rounded-2xl border overflow-hidden transition-all hover:shadow-lg hover:-translate-y-0.5"
      style={{ background: 'white', borderColor: '#FED7AA' }}>
      
      {/* Header */}
      <div className="p-4 flex items-start gap-3">
        <div className="relative flex-shrink-0">
          <img
            src={worker.image}
            alt={worker.name}
            className="rounded-full object-cover"
            style={{ width: compact ? '48px' : '64px', height: compact ? '48px' : '64px' }} />
          
          {worker.availability === 'available' &&
          <span
            className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white"
            style={{ background: '#16A34A' }} />

          }
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span style={{ fontWeight: 700, color: '#111827', fontSize: compact ? '0.95rem' : '1.05rem' }}>
                  {worker.name}
                </span>
                {worker.verified &&
                <CheckCircle className="w-4 h-4 flex-shrink-0" style={{ color: '#2563EB' }} />
                }
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs"
                  style={{ background: skillBg, color: skillColor, fontWeight: 600 }}>
                  
                  {skillIcon} {worker.skill.charAt(0).toUpperCase() + worker.skill.slice(1)}
                </span>
              </div>
            </div>
            <div
              className="px-2 py-1 rounded-full text-xs flex-shrink-0"
              style={{ background: avail.bg, color: avail.color, fontWeight: 600 }}>
              
              {avail.label}
            </div>
          </div>

          {/* Rating & Distance */}
          <div className="flex items-center gap-3 mt-2" style={{ fontSize: '0.8rem', color: '#6B7280' }}>
            <span className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5" style={{ color: '#F59E0B', fill: '#F59E0B' }} />
              <span style={{ color: '#111827', fontWeight: 600 }}>{worker.rating}</span>
              <span>({worker.reviews})</span>
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {worker.distanceKm} {tr.distance}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {worker.experienceYears}y exp
            </span>
          </div>
        </div>
      </div>

      {!compact &&
      <>
          {/* About */}
          <div className="px-4 pb-3">
            <p style={{ color: '#6B7280', fontSize: '0.82rem', lineHeight: 1.5 }}>{worker.about}</p>
          </div>

          {/* Stats */}
          <div
          className="px-4 py-3 flex items-center gap-4 border-t"
          style={{ borderColor: '#FEF3C7', background: '#FFFBF5' }}>
          
            <div className="flex-1 text-center">
              <div style={{ fontWeight: 700, color: '#111827', fontSize: '0.95rem' }}>{worker.jobsCompleted}</div>
              <div style={{ color: '#6B7280', fontSize: '0.72rem' }}>Jobs Done</div>
            </div>
            <div className="w-px h-8" style={{ background: '#FED7AA' }} />
            <div className="flex-1 text-center">
              <div style={{ fontWeight: 700, color: '#111827', fontSize: '0.95rem' }}>{worker.responseRate}%</div>
              <div style={{ color: '#6B7280', fontSize: '0.72rem' }}>Response Rate</div>
            </div>
            <div className="w-px h-8" style={{ background: '#FED7AA' }} />
            <div className="flex-1 text-center">
              <div style={{ fontWeight: 700, color: '#16A34A', fontSize: '0.95rem' }}>{worker.priceRange}</div>
              <div style={{ color: '#6B7280', fontSize: '0.72rem' }}>Est. Price</div>
            </div>
          </div>

          {/* Languages */}
          <div className="px-4 py-2.5 flex items-center gap-1.5 flex-wrap border-t" style={{ borderColor: '#FEF3C7' }}>
            <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>Speaks:</span>
            {worker.languages.map((l) =>
          <span
            key={l}
            className="px-2 py-0.5 rounded-full"
            style={{ background: '#FFF7ED', color: '#EA580C', fontSize: '0.72rem', border: '1px solid #FED7AA' }}>
            
                {l}
              </span>
          )}
          </div>

          {/* CTA */}
          {onHire &&
        <div className="p-3 pt-0">
              <button
            onClick={onHire}
            className="w-full py-2.5 rounded-xl text-white transition-all hover:opacity-90 active:scale-95"
            style={{
              background: worker.availability === 'available' ?
              'linear-gradient(135deg, #F97316, #EA580C)' :
              '#D1D5DB',
              fontWeight: 600,
              cursor: worker.availability === 'available' ? 'pointer' : 'not-allowed'
            }}
            disabled={worker.availability !== 'available'}>
            
                {worker.availability === 'available' ? tr.hirNow : tr.busy}
              </button>
            </div>
        }
        </>
      }

      {compact && onHire &&
      <div className="px-4 pb-3">
          <button
          onClick={onHire}
          className="w-full py-2 rounded-xl text-white transition-all hover:opacity-90"
          style={{
            background: 'linear-gradient(135deg, #F97316, #EA580C)',
            fontWeight: 600,
            fontSize: '0.875rem'
          }}>
          
            {tr.hirNow}
          </button>
        </div>
      }
    </div>);

}