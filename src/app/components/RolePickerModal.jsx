import { useContext } from 'react';
import { useNavigate } from 'react-router';
import { Zap, Briefcase, HardHat, X } from 'lucide-react';
import { LanguageContext } from '../context/LanguageContext';
import { t } from '../utils/translations';

/**
 * RolePickerModal — shown on first visit when the user isn't logged in.
 * Choice is saved to localStorage so it survives refreshes.
 * Calls onClose when dismissed.
 */
export function RolePickerModal({ onClose }) {
  const { lang } = useContext(LanguageContext);
  const tr = t[lang];
  const navigate = useNavigate();

  const pick = (role) => {
    localStorage.setItem('kaamsetu_role', role);
    onClose(role);
    if (role === 'worker') {
      navigate('/login');
    } else {
      navigate('/browse');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }}
    >
      <div
        className="w-full max-w-md rounded-3xl overflow-hidden shadow-2xl"
        style={{ background: 'white' }}
      >
        {/* Header */}
        <div
          className="px-6 pt-8 pb-5 text-center relative"
          style={{ background: 'linear-gradient(135deg, #FFF7ED, #FFEDD5)' }}
        >
          <button
            onClick={() => { localStorage.setItem('kaamsetu_role', 'skip'); onClose('skip'); }}
            className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-orange-100 transition-colors"
          >
            <X className="w-4 h-4" style={{ color: '#9CA3AF' }} />
          </button>

          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-md"
            style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}
          >
            <Zap className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-2xl font-bold" style={{ color: '#1E3A5F' }}>
            {tr.rolePickerTitle}
          </h2>
          <p className="text-sm mt-1" style={{ color: '#6B7280' }}>
            {tr.rolePickerHint}
          </p>
        </div>

        {/* Role cards */}
        <div className="p-5 grid grid-cols-2 gap-4">
          {/* Client */}
          <button
            onClick={() => pick('client')}
            className="group flex flex-col items-center gap-3 p-5 rounded-2xl border-2 transition-all hover:scale-105 active:scale-95"
            style={{ borderColor: '#FED7AA', background: '#FFF7ED' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#F97316'; e.currentTarget.style.background = '#FFEDD5'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#FED7AA'; e.currentTarget.style.background = '#FFF7ED'; }}
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm"
              style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}
            >
              <Briefcase className="w-7 h-7 text-white" />
            </div>
            <div className="text-center">
              <div className="font-bold text-base leading-tight" style={{ color: '#1E3A5F' }}>
                {tr.rolePickerClient}
              </div>
              <div className="text-xs mt-1" style={{ color: '#6B7280' }}>
                {tr.rolePickerClientDesc}
              </div>
            </div>
          </button>

          {/* Worker */}
          <button
            onClick={() => pick('worker')}
            className="group flex flex-col items-center gap-3 p-5 rounded-2xl border-2 transition-all hover:scale-105 active:scale-95"
            style={{ borderColor: '#BFDBFE', background: '#EFF6FF' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#3B82F6'; e.currentTarget.style.background = '#DBEAFE'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#BFDBFE'; e.currentTarget.style.background = '#EFF6FF'; }}
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm"
              style={{ background: 'linear-gradient(135deg, #2563EB, #1D4ED8)' }}
            >
              <HardHat className="w-7 h-7 text-white" />
            </div>
            <div className="text-center">
              <div className="font-bold text-base leading-tight" style={{ color: '#1E3A5F' }}>
                {tr.rolePickerWorker}
              </div>
              <div className="text-xs mt-1" style={{ color: '#6B7280' }}>
                {tr.rolePickerWorkerDesc}
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
