import { useState, useEffect, useCallback, useContext } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router';
import {
  LayoutDashboard, Search, Clock, Trophy, UserCircle, User,
  Bell, AlertTriangle, Mic, X, Loader2, LogOut, Zap,
  Globe, ChevronDown, Menu
} from 'lucide-react';
import { notificationsApi, emergenciesApi } from '../../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { WorkerVoiceAssistant } from './WorkerVoiceAssistant';
import { clearAuth } from '../../../lib/api';
import { LanguageContext } from '../../context/LanguageContext';
import { t, languages, languageLabels } from '../../utils/translations';

export function WorkerDashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, workerProfile, loading: authLoading, signOut } = useAuth();
  const toast = useToast();
  const { lang, setLang } = useContext(LanguageContext);
  const tr = t[lang];

  const [unreadCount, setUnreadCount] = useState(0);
  const [showSOS, setShowSOS] = useState(false);
  const [sosMessage, setSosMessage] = useState('');
  const [sendingSOS, setSendingSOS] = useState(false);
  const [showVoice, setShowVoice] = useState(false);
  const [autoOpened, setAutoOpened] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false); // Added userMenuOpen state
  const [menuOpen, setMenuOpen] = useState(false);

  // Current active tab key derived from URL
  const currentPath = location.pathname.replace('/worker', '').replace(/^\//, '');

  const NAV_TABS = [
    { key: '', label: tr.workerDashboard || 'Dashboard', icon: LayoutDashboard },
    { key: 'available', label: tr.wNavJobs || 'Jobs', icon: Search },
    { key: 'history', label: tr.wNavHistory || 'History', icon: Clock },
    { key: 'leaderboard', label: tr.wNavLeaderboard || 'Leaderboard', icon: Trophy },
    { key: 'profile', label: tr.wNavProfile || 'Profile', icon: UserCircle },
  ];

  useEffect(() => {
    if (!authLoading && !workerProfile) {
      navigate('/worker-onboarding', { replace: true });
    }
  }, [authLoading, workerProfile, navigate]);

  // Auto-open voice assistant on first load
  useEffect(() => {
    if (!authLoading && workerProfile && !autoOpened) {
      const alreadyGreeted = sessionStorage.getItem('worker_voice_greeted');
      if (!alreadyGreeted) {
        setShowVoice(true);
        setAutoOpened(true);
        sessionStorage.setItem('worker_voice_greeted', 'true');
      }
    }
  }, [authLoading, workerProfile, autoOpened]);

  const fetchUnread = useCallback(async () => {
    if (!user?._id) return;
    try {
      const data = await notificationsApi.getUnread(user._id);
      setUnreadCount(data.unread_count || 0);
    } catch { /* ignore */ }
  }, [user?._id]);

  useEffect(() => {
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, [fetchUnread]);

  const handleSignOut = async () => {
    if (signOut) await signOut();
    clearAuth();
    navigate('/login');
  };

  const handleSOS = async () => {
    setSendingSOS(true);
    try {
      await emergenciesApi.create({
        user_id: user?._id,
        message: sosMessage || 'Emergency! Need help immediately!',
        location: { type: 'Point', coordinates: [0, 0] },
      });
      toast.success('Emergency request sent! Help is on the way.');
      setShowSOS(false);
      setSosMessage('');
    } catch {
      toast.error('Failed to send emergency request');
    } finally {
      setSendingSOS(false);
    }
  };

  if (authLoading || !workerProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen" style={{ background: '#FFF7ED' }}>
        <Loader2 className="w-10 h-10 animate-spin mb-3" style={{ color: '#F97316' }} />
        <p className="font-medium tracking-wide" style={{ color: '#6B7280' }}>Loading Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#FFF7ED' }}>
      {/* ─── Navbar (matches Layout.jsx style) ─── */}
      <nav
        className="sticky top-0 z-50 border-b"
        style={{ background: 'rgba(255,247,237,0.97)', backdropFilter: 'blur(12px)', borderColor: '#FED7AA' }}
      >
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          {/* Logo */}
          <Link to="/worker" className="flex items-center gap-2 group">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm"
              style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}
            >
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <div style={{ color: '#1E3A5F', fontWeight: 700, fontSize: '1.1rem', lineHeight: 1 }}>
                {tr.appName}
              </div>
              <div style={{ color: '#9A3412', fontSize: '0.65rem', fontWeight: 500, lineHeight: 1 }}>
                {tr.workerPortalLabel || 'Worker Portal'}
              </div>
            </div>
          </Link>

          {/* Desktop nav tabs */}
          <div className="hidden md:flex items-center gap-0.5">
            {NAV_TABS.map((tab) => {
              const isActive = currentPath === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => navigate(`/worker${tab.key ? '/' + tab.key : ''}`)}
                  className="px-3 py-2 rounded-lg transition-all text-sm flex items-center gap-1.5"
                  style={{
                    color: isActive ? '#EA580C' : '#374151',
                    background: isActive ? '#FED7AA' : 'transparent',
                    fontWeight: isActive ? 600 : 400,
                  }}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {/* Language */}
            <div className="relative">
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border transition-all hover:bg-orange-50"
                style={{ borderColor: '#FED7AA', color: '#374151', background: 'white' }}
              >
                <Globe className="w-4 h-4" style={{ color: '#F97316' }} />
                <span className="text-sm hidden sm:inline">{languageLabels[lang]}</span>
              </button>
              {langOpen && (
                <div
                  className="absolute right-0 top-full mt-1 rounded-xl shadow-xl border overflow-hidden z-50"
                  style={{ background: 'white', borderColor: '#FED7AA', minWidth: '140px' }}
                >
                  {languages.map((l) => (
                    <button
                      key={l}
                      onClick={() => { setLang(l); setLangOpen(false); }}
                      className="w-full text-left px-4 py-2.5 transition-colors hover:bg-orange-50 text-sm"
                      style={{
                        color: lang === l ? '#EA580C' : '#374151',
                        fontWeight: lang === l ? 600 : 400,
                        background: lang === l ? '#FFF7ED' : 'white'
                      }}
                    >
                      {languageLabels[l]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Bell / Notifications */}
            <button
              onClick={() => navigate('/worker/notifications')}
              className="relative p-2 rounded-lg border transition-all hover:bg-orange-50"
              style={{ borderColor: '#FED7AA', background: 'white' }}
            >
              <Bell className="w-4 h-4" style={{ color: '#374151' }} />
              {unreadCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-white"
                  style={{ background: '#EF4444', fontSize: '0.6rem', fontWeight: 700 }}
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* User menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border transition-all hover:bg-orange-50"
                style={{ borderColor: '#FED7AA', background: 'white' }}>
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-white text-sm font-bold"
                  style={{ background: 'linear-gradient(135deg, #2563EB, #1D4ED8)' }}>
                  {(user?.name || 'W').charAt(0).toUpperCase()}
                </div>
                <span className="text-sm font-semibold hidden sm:inline" style={{ color: '#374151', maxWidth: '80px' }}>
                  {user?.name?.split(' ')[0] || 'Worker'}
                </span>
                <ChevronDown className="w-3.5 h-3.5" style={{ color: '#9CA3AF' }} />
              </button>

              {userMenuOpen && (
                <div
                  className="absolute right-0 top-full mt-2 w-48 rounded-xl shadow-xl border overflow-hidden z-50 p-2"
                  style={{ background: 'white', borderColor: '#FED7AA' }}>
                  <div className="px-3 py-2 mb-1 border-b" style={{ borderColor: '#F3F4F6' }}>
                    <div className="font-bold text-sm" style={{ color: '#111827' }}>{user?.name || 'Worker'}</div>
                    <div className="text-xs" style={{ color: '#6B7280' }}>{user?.email || 'worker@example.com'}</div>
                  </div>
                  <button
                    onClick={() => { setUserMenuOpen(false); navigate('/worker/profile'); }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors hover:bg-orange-50 text-sm mb-1"
                    style={{ color: '#374151' }}>
                    <User className="w-4 h-4" /> {tr.navProfile || 'Profile'}
                  </button>
                  <button
                    onClick={() => { setUserMenuOpen(false); handleSignOut(); }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors hover:bg-red-50 text-sm"
                    style={{ color: '#DC2626' }}>
                    <LogOut className="w-4 h-4" /> {tr.signOut || 'Sign Out'}
                  </button>
                </div>
              )}
            </div>

            {/* Mobile hamburger */}
            <button
              className="md:hidden p-2 rounded-lg"
              onClick={() => setMenuOpen(!menuOpen)}
              style={{ color: '#374151' }}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile nav menu */}
        {menuOpen && (
          <div className="md:hidden border-t px-4 py-3 space-y-1" style={{ borderColor: '#FED7AA', background: 'white' }}>
            {NAV_TABS.map((tab) => {
              const isActive = currentPath === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => { navigate(`/worker${tab.key ? '/' + tab.key : ''}`); setMenuOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm"
                  style={{
                    color: isActive ? '#EA580C' : '#374151',
                    background: isActive ? '#FFF7ED' : 'transparent',
                    fontWeight: isActive ? 600 : 400,
                  }}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
            <button
              onClick={() => { handleSignOut(); setMenuOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm border-t mt-2"
              style={{ color: '#DC2626', borderColor: '#F3F4F6' }}
            >
              <LogOut className="w-4 h-4" />
              {tr.signOut || 'Sign Out'}
            </button>
          </div>
        )}
      </nav>

      {/* Click-outside to close lang dropdown */}
      {langOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
      )}

      {/* ─── Page Content ─── */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>

      {/* ─── Floating SOS Button ─── */}
      <button
        onClick={() => setShowSOS(true)}
        className="fixed z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-transform"
        style={{
          background: 'linear-gradient(135deg, #EF4444, #DC2626)',
          bottom: '24px', right: '16px',
          boxShadow: '0 4px 20px rgba(239,68,68,0.5)',
        }}
        title={tr.sosLabel || 'SOS Emergency'}
      >
        <AlertTriangle className="w-7 h-7 text-white" />
      </button>

      {/* ─── Floating Mic Button ─── */}
      <button
        onClick={() => setShowVoice(true)}
        className="fixed z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-transform"
        style={{
          background: 'linear-gradient(135deg, #8B5CF6, #7C3AED)',
          bottom: '24px', left: '16px',
          boxShadow: '0 4px 20px rgba(139,92,246,0.5)',
        }}
        title={tr.voiceLabel || 'Voice Assistant'}
      >
        <Mic className="w-7 h-7 text-white" />
      </button>

      {/* ─── SOS Modal ─── */}
      {showSOS && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
          <div className="rounded-2xl w-full max-w-sm overflow-hidden" style={{ background: 'white' }}>
            <div className="p-4 flex items-center justify-between" style={{ background: '#FEF2F2' }}>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-6 h-6" style={{ color: '#DC2626' }} />
                <h3 className="font-bold text-lg" style={{ color: '#DC2626' }}>Emergency SOS</h3>
              </div>
              <button onClick={() => setShowSOS(false)}><X className="w-5 h-5" style={{ color: '#9CA3AF' }} /></button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm" style={{ color: '#6B7280' }}>Send an emergency request. Help will be dispatched immediately.</p>
              <textarea
                value={sosMessage}
                onChange={(e) => setSosMessage(e.target.value)}
                placeholder="Describe your emergency (optional)..."
                rows={3}
                className="w-full px-4 py-3 rounded-xl border outline-none resize-none text-base"
                style={{ borderColor: '#FCA5A5', fontSize: '1rem' }}
              />
              <button
                onClick={handleSOS}
                disabled={sendingSOS}
                className="w-full py-4 rounded-xl text-white font-bold text-lg flex items-center justify-center gap-2 active:scale-95 transition-transform disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #EF4444, #DC2626)' }}
              >
                {sendingSOS ? <Loader2 className="w-5 h-5 animate-spin" /> : <AlertTriangle className="w-5 h-5" />}
                {sendingSOS ? 'Sending...' : '🚨 SEND SOS'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Worker Voice Assistant ─── */}
      <WorkerVoiceAssistant
        isOpen={showVoice}
        onClose={() => setShowVoice(false)}
        language={lang}
        workerId={workerProfile?._id}
        professionId={workerProfile?.profession_id?._id || workerProfile?.profession_id}
      />
    </div>
  );
}
