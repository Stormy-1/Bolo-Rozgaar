import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { languageLabels, languages, t } from '../utils/translations';
import { useAuth } from '../context/AuthContext';
import { getUser, clearAuth } from '../../lib/api';
import { Globe, Menu, X, Zap, LogOut, User, ChevronDown, Bot } from 'lucide-react';







export function Layout({ children, lang, setLang }) {
  const tr = t[lang];
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { profile: supabaseProfile, workerProfile, signOut, loading } = useAuth();

  // Use Supabase profile if available, otherwise fall back to JWT user in localStorage
  const jwtUser = getUser();
  const profile = supabaseProfile || (jwtUser ? {
    name: jwtUser.name,
    role: jwtUser.role?.toUpperCase() || 'CLIENT',
    email: jwtUser.email,
    phone: jwtUser.phone,
  } : null);

  const isLoggedIn = !!profile;
  const isWorker = profile?.role === 'WORKER' || profile?.role === 'worker';
  const isClient = !isWorker && isLoggedIn;

  const navLinks = [
    { path: '/', label: tr.navHome },
    { path: '/browse', label: 'Browse' },
    { path: '/leaderboard', label: 'Leaderboard' },
    { path: '/assistant', label: 'AI Assistant' }];


  const handleLogout = async () => {
    if (signOut) await signOut();   // Supabase logout
    clearAuth();                    // JWT logout
    setUserMenuOpen(false);
    navigate('/');
  };

  const handleHireNow = () => {
    navigate(isLoggedIn ? '/browse' : '/login?redirect=/browse');
  };

  const handleFindWork = () => {
    if (!isLoggedIn) {
      navigate('/login?redirect=/worker');
    } else if (isWorker && workerProfile && !workerProfile.onboarding_complete) {
      navigate('/worker-onboarding');
    } else {
      navigate('/worker');
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#FFF7ED' }}>
      {/* Navbar */}
      <nav
        className="sticky top-0 z-50 border-b"
        style={{ background: 'rgba(255,247,237,0.97)', backdropFilter: 'blur(12px)', borderColor: '#FED7AA' }}>

        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm"
              style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>

              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="leading-none" style={{ color: '#1E3A5F', fontWeight: 700, fontSize: '1.1rem' }}>
                {tr.appName}
              </div>
              <div className="leading-none" style={{ color: '#9A3412', fontSize: '0.65rem', fontWeight: 500 }}>
                {tr.appTagline}
              </div>
            </div>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-0.5">
            {navLinks.map((link) =>
              <Link
                key={link.path}
                to={link.path}
                className="px-3 py-2 rounded-lg transition-all text-sm"
                style={{
                  color: location.pathname === link.path ? '#EA580C' : '#374151',
                  background: location.pathname === link.path ? '#FED7AA' : 'transparent',
                  fontWeight: location.pathname === link.path ? 600 : 400
                }}>

                {link.label}
              </Link>
            )}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {/* Language selector */}
            <div className="relative">
              <button
                onClick={() => { setLangOpen(!langOpen); setUserMenuOpen(false); }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border transition-all"
                style={{ borderColor: '#FED7AA', color: '#374151', background: 'white' }}>

                <Globe className="w-4 h-4" style={{ color: '#F97316' }} />
                <span className="text-sm hidden sm:inline">{languageLabels[lang]}</span>
              </button>
              {langOpen &&
                <div
                  className="absolute right-0 top-full mt-1 rounded-xl shadow-xl border overflow-hidden z-50"
                  style={{ background: 'white', borderColor: '#FED7AA', minWidth: '140px' }}>

                  {languages.map((l) =>
                    <button
                      key={l}
                      onClick={() => { setLang(l); setLangOpen(false); }}
                      className="w-full text-left px-4 py-2.5 transition-colors hover:bg-orange-50"
                      style={{
                        color: lang === l ? '#EA580C' : '#374151',
                        fontWeight: lang === l ? 600 : 400,
                        background: lang === l ? '#FFF7ED' : 'white'
                      }}>

                      {languageLabels[l]}
                    </button>
                  )}
                </div>
              }
            </div>

            {loading ?
              <div className="w-8 h-8 rounded-full animate-pulse" style={{ background: '#E5E7EB' }} /> :
              isLoggedIn ?
                <>
                  {/* Portal quick access */}
                  {isClient &&
                    <button
                      onClick={() => navigate('/create-job')}
                      className="hidden md:flex px-4 py-2 rounded-lg text-white text-sm transition-all hover:opacity-90"
                      style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)', fontWeight: 600 }}>

                      + Post Job
                    </button>
                  }
                  {isWorker &&
                    <button
                      onClick={() => navigate('/worker')}
                      className="hidden md:flex px-4 py-2 rounded-lg text-white text-sm transition-all hover:opacity-90"
                      style={{ background: 'linear-gradient(135deg, #2563EB, #1D4ED8)', fontWeight: 600 }}>

                      My Jobs
                    </button>
                  }

                  {/* User menu */}
                  <div className="relative">
                    <button
                      onClick={() => { setUserMenuOpen(!userMenuOpen); setLangOpen(false); }}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl border transition-all hover:bg-orange-50"
                      style={{ borderColor: '#FED7AA' }}>

                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white text-sm font-bold"
                        style={{ background: isWorker ? 'linear-gradient(135deg, #2563EB, #1D4ED8)' : 'linear-gradient(135deg, #F97316, #EA580C)' }}>

                        {profile.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm font-semibold hidden sm:inline" style={{ color: '#374151', maxWidth: '80px' }} title={profile.name}>
                        {profile.name.split(' ')[0]}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5" style={{ color: '#9CA3AF' }} />
                    </button>

                    {userMenuOpen &&
                      <div
                        className="absolute right-0 top-full mt-1 rounded-xl shadow-xl border overflow-hidden z-50"
                        style={{ background: 'white', borderColor: '#FED7AA', minWidth: '180px' }}>

                        <div className="px-4 py-3 border-b" style={{ borderColor: '#F3F4F6' }}>
                          <div className="font-semibold text-sm" style={{ color: '#111827' }}>{profile.name}</div>
                          <div className="text-xs mt-0.5" style={{ color: '#9CA3AF' }}>{isWorker ? '👷 Worker' : '👤 Client'}</div>
                        </div>
                        {isClient &&
                          <Link to="/client" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2.5 hover:bg-orange-50 transition-colors text-sm" style={{ color: '#374151' }}>
                            <User className="w-4 h-4" /> My Jobs
                          </Link>
                        }
                        {isWorker &&
                          <Link to="/worker" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2.5 hover:bg-orange-50 transition-colors text-sm" style={{ color: '#374151' }}>
                            <User className="w-4 h-4" /> My Dashboard
                          </Link>
                        }
                        <Link to="/assistant" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2.5 hover:bg-orange-50 transition-colors text-sm" style={{ color: '#374151' }}>
                          <Bot className="w-4 h-4" /> AI Assistant
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-4 py-2.5 text-left transition-colors text-sm border-t hover:bg-red-50"
                          style={{ color: '#DC2626', borderColor: '#F3F4F6' }}>

                          <LogOut className="w-4 h-4" /> Sign Out
                        </button>
                      </div>
                    }
                  </div>
                </> :

                <>
                  <button
                    onClick={handleHireNow}
                    className="hidden md:flex px-4 py-2 rounded-lg text-white text-sm transition-all hover:opacity-90"
                    style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)', fontWeight: 600 }}>

                    {tr.clientPortal}
                  </button>
                  <Link
                    to="/login"
                    className="hidden md:flex px-3 py-2 rounded-lg text-sm transition-all hover:bg-orange-50"
                    style={{ color: '#374151' }}>

                    Login
                  </Link>
                </>
            }

            {/* Mobile menu toggle */}
            <button
              className="md:hidden p-2 rounded-lg"
              onClick={() => setMenuOpen(!menuOpen)}
              style={{ color: '#374151' }}>

              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen &&
          <div className="md:hidden border-t px-4 py-3 space-y-2" style={{ borderColor: '#FED7AA', background: 'white' }}>
            {navLinks.map((link) =>
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMenuOpen(false)}
                className="block px-4 py-3 rounded-lg text-sm"
                style={{
                  color: location.pathname === link.path ? '#EA580C' : '#374151',
                  background: location.pathname === link.path ? '#FFF7ED' : 'transparent',
                  fontWeight: location.pathname === link.path ? 600 : 400
                }}>

                {link.label}
              </Link>
            )}

            {isLoggedIn ?
              <div className="pt-2 space-y-2 border-t" style={{ borderColor: '#F3F4F6' }}>
                <div className="px-4 py-2 text-sm font-semibold" style={{ color: '#374151' }}>
                  👋 Hi, {profile?.name?.split(' ')[0]}
                </div>
                {isClient &&
                  <button onClick={() => { navigate('/create-job'); setMenuOpen(false); }} className="w-full py-2.5 rounded-xl text-white text-sm font-semibold" style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
                    + Post Job
                  </button>
                }
                {isWorker &&
                  <button onClick={() => { navigate('/worker'); setMenuOpen(false); }} className="w-full py-2.5 rounded-xl text-white text-sm font-semibold" style={{ background: 'linear-gradient(135deg, #2563EB, #1D4ED8)' }}>
                    My Dashboard
                  </button>
                }
                <button onClick={() => { handleLogout(); setMenuOpen(false); }} className="w-full py-2.5 rounded-xl border text-sm font-semibold" style={{ borderColor: '#FCA5A5', color: '#DC2626' }}>
                  Sign Out
                </button>
              </div> :

              <div className="pt-2 flex gap-2 border-t" style={{ borderColor: '#F3F4F6' }}>
                <button onClick={() => { navigate('/login'); setMenuOpen(false); }} className="flex-1 py-2.5 rounded-lg text-white text-sm font-semibold" style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
                  Login
                </button>
                <button onClick={() => { navigate('/signup'); setMenuOpen(false); }} className="flex-1 py-2.5 rounded-lg border text-sm font-semibold" style={{ borderColor: '#F97316', color: '#EA580C' }}>
                  Sign Up
                </button>
              </div>
            }
          </div>
        }
      </nav>

      {/* Click outside handler */}
      {(langOpen || userMenuOpen) &&
        <div className="fixed inset-0 z-40" onClick={() => { setLangOpen(false); setUserMenuOpen(false); }} />
      }

      {/* Page content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="py-8 px-4 text-center border-t" style={{ background: '#1E3A5F', borderColor: '#2D4F6F' }}>
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white">{tr.appName}</span>
          </div>
          <p className="text-sm mb-4" style={{ color: '#94A3B8' }}>{tr.footer}</p>
          <div className="flex justify-center flex-wrap gap-6 text-xs" style={{ color: '#64748B' }}>
            <Link to="/browse" className="hover:text-orange-400 transition-colors">Browse Services</Link>
            <Link to="/leaderboard" className="hover:text-orange-400 transition-colors">Leaderboard</Link>
            <Link to="/assistant" className="hover:text-orange-400 transition-colors">AI Assistant</Link>
            <span className="cursor-pointer hover:text-orange-400 transition-colors">Privacy Policy</span>
            <span className="cursor-pointer hover:text-orange-400 transition-colors">Terms of Use</span>
            <span className="cursor-pointer hover:text-orange-400 transition-colors">Help Center</span>
          </div>
        </div>
      </footer>
    </div>);

}