import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { languageLabels, languages, t } from '../utils/translations';
import { useAuth } from '../context/AuthContext';
import { getUser, clearAuth, apiCall, getToken } from '../../lib/api';
import { Globe, Menu, X, Zap, LogOut, User, ChevronDown, Bot, Bell, CheckCircle } from 'lucide-react';
import logoImg from '../../assets/Logo.png';







import { WorkerReviewModal } from './ui/WorkerReviewModal';

export function Layout({ children, lang, setLang }) {
  const tr = t[lang];
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);

  // Review Modal State
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewData, setReviewData] = useState({ jobId: null, workerId: null, workerName: '' });

  const notifRef = useRef(null);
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

  const storedRole = typeof window !== 'undefined' ? localStorage.getItem('kaamsetu_role') : null;

  const navLinks = isWorker
    ? [{ path: '/assistant', label: 'AI Assistant' }]
    : [
      { path: '/', label: tr.navHome },
      { path: '/browse', label: 'Browse' },
      ...(!isLoggedIn ? [{ path: '/leaderboard', label: 'Leaderboard' }] : []),
      { path: '/assistant', label: 'AI Assistant' }
    ];


  const handleLogout = async () => {
    if (signOut) await signOut();   // Supabase logout
    clearAuth();                    // JWT logout
    setUserMenuOpen(false);
    navigate('/');
  };

  // ── Notification polling for CLIENT ──────────────────────────
  const userId = jwtUser?.id || jwtUser?._id;
  const fetchNotifications = useCallback(async () => {
    if (!isClient || !userId) return;
    try {
      const data = await apiCall('GET', `/notifications/user/${userId}`, null, getToken());
      const list = Array.isArray(data) ? data : (data?.notifications || []);
      const sorted = list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setNotifications(sorted);
      setUnread(sorted.filter(n => !n.is_read).length);
    } catch { /* silent */ }
  }, [isClient, userId]);

  useEffect(() => {
    fetchNotifications();
    const iv = setInterval(fetchNotifications, 30000);
    return () => clearInterval(iv);
  }, [fetchNotifications]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const markRead = async (id) => {
    try {
      await apiCall('PUT', `/notifications/${id}/read`, null, getToken());
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, is_read: true } : n));
      setUnread(prev => Math.max(0, prev - 1));
    } catch { /* silent */ }
  };

  const markAllRead = async () => {
    if (!userId) return;
    try {
      await apiCall('PUT', `/notifications/user/${userId}/read-all`, null, getToken());
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnread(0);
    } catch { /* silent */ }
  };

  // ── Payment Flow ──────────────────────────────────────────────
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (document.getElementById('razorpay-sdk')) return resolve(true);
      const script = document.createElement('script');
      script.id = 'razorpay-sdk';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayment = async (notif) => {
    if (!notif.job_id || !notif.amount) return;

    try {
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) return alert('Razorpay SDK failed to load. Are you online?');

      const data = await apiCall('POST', '/payments/create-order', {
        job_id: notif.job_id,
        amount: notif.amount,
      }, getToken());

      if (data.demo_mode) {
        // Fallback for demo
        await handlePaymentSuccess(notif, 'demo_txn_' + Date.now(), true);
        return;
      }

      const options = {
        key: data.key_id,
        amount: data.order.amount,
        currency: "INR",
        name: "BoloRozgaar",
        description: "Job Payment",
        order_id: data.order.id,
        handler: async function (response) {
          try {
            await handlePaymentSuccess(notif, response.razorpay_payment_id, false, data.order.id, response.razorpay_signature);
          } catch (err) {
            alert("Payment verification failed");
          }
        },
        prefill: {
          name: profile?.name,
          email: profile?.email,
          contact: profile?.phone
        },
        theme: {
          color: "#EA580C"
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      alert(err.message || 'Failed to initiate payment');
    }
  };

  const handlePaymentSuccess = async (notif, paymentId, isDemo, orderId = null, signature = null) => {
    try {
      await apiCall('POST', '/payments/verify', {
        job_id: notif.job_id,
        payment_id: paymentId,
        order_id: orderId,
        signature: signature,
        demo_mode: isDemo
      }, getToken());

      alert("Payment successful!");
      markRead(notif._id);

      // Get the job details to extract the worker ID for review
      try {
        const jobData = await apiCall('GET', `/jobs/${notif.job_id}`, null, getToken());
        setReviewData({
          jobId: notif.job_id,
          workerId: jobData.worker_id?._id || jobData.worker_id,
          workerName: jobData.worker_id?.name || 'Worker'
        });
        setReviewModalOpen(true);
      } catch (err) {
        console.warn("Could not fetch job for review", err);
      }

    } catch (err) {
      alert("Verification Error: " + err.message);
    }
  };
  // ─────────────────────────────────────────────────────────────

  const handleHireNow = () => {
    navigate(isLoggedIn ? '/browse' : '/login?redirect=/browse');
  };

  const handleFindWork = () => {
    if (!isLoggedIn) {
      navigate('/login?redirect=/browse');
    } else {
      navigate('/worker');
    }
  };

  const isWorkerRoute = location.pathname.startsWith('/worker');

  // Worker routes have their own full layout (header + nav tabs) — skip global navbar/footer
  if (isWorkerRoute) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#FFF7ED' }}>
      {/* Navbar */}
      <nav
        className="sticky top-0 z-50 border-b"
        style={{ background: 'rgba(255,247,237,0.97)', backdropFilter: 'blur(12px)', borderColor: '#FED7AA' }}>

        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2 group">
            <img src={logoImg} alt="BoloRozgaar" className="h-9 w-9 rounded-xl object-contain" />
            <div>
              <div className="leading-none" style={{ color: '#1E3A5F', fontWeight: 700, fontSize: '1.1rem' }}>
                {tr.appName}
              </div>
              <div className="leading-none" style={{ color: '#9A3412', fontSize: '0.65rem', fontWeight: 500 }}>
                {tr.appTagline}
              </div>
            </div>
          </div>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-0.5">
            {isClient ? (
              // Client specific nav
              <>
                {[
                  { path: '/browse', label: tr.navBrowse || 'Browse' },
                  { path: '/assistant', label: tr.navAssistant || 'AI Assistant' },
                  { path: '/client', label: tr.navMyJobs || 'My Jobs' },
                  // { path: '/messages', label: tr.navMessages || 'Messages' },
                ].map((link) =>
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
                {/* Post Job as a stand-out nav link for clients */}
                <Link
                  to="/create-job"
                  className="px-4 py-2 ml-2 rounded-lg text-white text-sm transition-all hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)', fontWeight: 600 }}>
                  {tr.navPostJob || 'Post Job'}
                </Link>
              </>
            ) : (
              // General / Guest / Worker nav
              (isWorker ? [] : navLinks).map((link) =>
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
              )
            )}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {/* Language selector */}
            <div className="relative">
              <button
                onClick={() => { setLangOpen(!langOpen); setUserMenuOpen(false); }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border transition-all hover:bg-orange-50"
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
                  {isClient && (
                    <>
                      {/* Notification Bell — dropdown */}
                      <div ref={notifRef} className="relative">
                        <button
                          onClick={() => { setNotifOpen(o => !o); if (!notifOpen) fetchNotifications(); }}
                          className="p-2 rounded-lg border transition-all hover:bg-orange-50 relative"
                          style={{ borderColor: '#FED7AA', background: 'white' }}
                          title="Notifications">
                          <Bell className="w-5 h-5" style={{ color: '#374151' }} />
                          {unread > 0 && (
                            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">
                              {unread > 9 ? '9+' : unread}
                            </span>
                          )}
                        </button>

                        {notifOpen && (
                          <div className="absolute right-0 top-12 w-80 rounded-2xl shadow-2xl border overflow-hidden z-50" style={{ background: 'white', borderColor: '#E5E7EB' }}>
                            {/* Header */}
                            <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: '#F3F4F6', background: '#FAFAFA' }}>
                              <span className="font-bold text-sm flex items-center gap-1.5" style={{ color: '#111827' }}>
                                <Bell className="w-4 h-4" /> Notifications
                              </span>
                              {unread > 0 && (
                                <button onClick={markAllRead} className="text-xs font-semibold" style={{ color: '#3B82F6' }}>Mark all read</button>
                              )}
                            </div>

                            {/* List */}
                            <div className="max-h-96 overflow-y-auto divide-y" style={{ divideBorderColor: '#F3F4F6' }}>
                              {notifications.length === 0 ? (
                                <div className="py-10 text-center">
                                  <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-2" style={{ background: '#F3F4F6' }}>
                                    <Bell className="w-6 h-6" style={{ color: '#9CA3AF' }} />
                                  </div>
                                  <p className="text-sm" style={{ color: '#9CA3AF' }}>No notifications yet</p>
                                </div>
                              ) : notifications.slice(0, 15).map(n => (
                                <div
                                  key={n._id}
                                  onClick={() => !n.is_read && markRead(n._id)}
                                  className="px-4 py-3 cursor-pointer transition-colors hover:bg-orange-50"
                                  style={{ background: n.is_read ? 'white' : '#FFF7ED' }}
                                >
                                  <div className="flex items-start gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${n.type === 'job_completed' ? 'bg-green-100' : 'bg-orange-100'}`}>
                                      {n.type === 'job_completed'
                                        ? <CheckCircle className="w-4 h-4" style={{ color: '#16A34A' }} />
                                        : <Bell className="w-4 h-4" style={{ color: '#EA580C' }} />
                                      }
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="font-bold text-sm" style={{ color: '#111827' }}>{n.title}</div>
                                      <p className="text-xs mt-0.5 leading-relaxed" style={{ color: '#6B7280' }}>{n.message}</p>

                                      {/* Payment Button for job_completed */}
                                      {n.type === 'job_completed' && n.amount > 0 && n.title.includes("✅") && (
                                        <button
                                          onClick={(e) => { e.stopPropagation(); handlePayment(n); }}
                                          className="mt-2 text-xs font-bold text-white px-3 py-1.5 rounded-lg w-fit flex items-center gap-1 shadow-sm transition-transform active:scale-95"
                                          style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)' }}
                                        >
                                          <Zap className="w-3.5 h-3.5" />
                                          Pay ₹{n.amount} via Razorpay
                                        </button>
                                      )}

                                      <div className="text-xs mt-1 font-medium" style={{ color: '#9CA3AF' }}>
                                        {new Date(n.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                      </div>
                                    </div>
                                    {!n.is_read && <div className="w-2 h-2 rounded-full bg-orange-400 flex-shrink-0 mt-1" />}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>                    </>
                  )}

                  {isWorker && (
                    <>
                      <Link
                        to="/assistant"
                        className="hidden md:flex px-3 py-2 rounded-lg text-sm transition-all hover:bg-orange-50"
                        style={{
                          color: location.pathname === '/assistant' ? '#EA580C' : '#374151',
                          background: location.pathname === '/assistant' ? '#FED7AA' : 'transparent',
                          fontWeight: location.pathname === '/assistant' ? 600 : 400
                        }}
                      >
                        AI Assistant
                      </Link>
                      <button
                        onClick={() => navigate('/worker/history')}
                        className="hidden md:flex px-4 py-2 rounded-lg text-white text-sm transition-all hover:opacity-90"
                        style={{ background: 'linear-gradient(135deg, #2563EB, #1D4ED8)', fontWeight: 600 }}>

                        My Jobs
                      </button>
                    </>
                  )}

                  {/* User Profile menu */}
                  <div className="relative">
                    <button
                      onClick={() => { setUserMenuOpen(!userMenuOpen); setLangOpen(false); }}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl border transition-all hover:bg-orange-50"
                      style={{ borderColor: '#FED7AA', background: 'white' }}>

                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white text-sm font-bold"
                        style={{ background: isWorker ? 'linear-gradient(135deg, #2563EB, #1D4ED8)' : 'linear-gradient(135deg, #F97316, #EA580C)' }}>

                        {profile.name.charAt(0).toUpperCase()}
                      </div>
                      {/* Explicitly show 'Profile' text for clients as requested */}
                      {isClient ? (
                        <span className="text-sm font-semibold hidden sm:inline" style={{ color: '#374151' }}>
                          Profile
                        </span>
                      ) : (
                        <span className="text-sm font-semibold hidden sm:inline" style={{ color: '#374151', maxWidth: '80px' }} title={profile.name}>
                          {profile.name.split(' ')[0]}
                        </span>
                      )}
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
                          <>
                            <Link to="/worker/history" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2.5 hover:bg-orange-50 transition-colors text-sm" style={{ color: '#374151' }}>
                              <User className="w-4 h-4" /> My Jobs
                            </Link>
                            <Link to="/worker" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2.5 hover:bg-orange-50 transition-colors text-sm" style={{ color: '#374151' }}>
                              <Bot className="w-4 h-4" /> Worker Dashboard
                            </Link>
                          </>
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
                  {/* Role switcher pill for guests */}
                  {storedRole && storedRole !== 'skip' && (
                    <button
                      onClick={() => {
                        const newRole = storedRole === 'worker' ? 'client' : 'worker';
                        localStorage.setItem('kaamsetu_role', newRole);
                        window.location.reload();
                      }}
                      className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm transition-all hover:shadow-sm"
                      style={{
                        borderColor: storedRole === 'worker' ? '#BFDBFE' : '#FED7AA',
                        background: storedRole === 'worker' ? '#EFF6FF' : '#FFF7ED',
                        color: storedRole === 'worker' ? '#1D4ED8' : '#EA580C',
                        fontWeight: 600
                      }}>
                      {storedRole === 'worker' ? '👷 ' + (tr.youAreWorker || 'Worker Mode') : '👤 ' + (tr.youAreClient || 'Client Mode')}
                      <span style={{ opacity: 0.6, fontSize: '0.7rem' }}>⇄</span>
                    </button>
                  )}
                  {/* Show contextual CTA based on picked role */}
                  {storedRole !== 'worker' && (
                    <button
                      onClick={handleHireNow}
                      className="hidden md:flex px-4 py-2 rounded-lg text-white text-sm transition-all hover:opacity-90"
                      style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)', fontWeight: 600 }}>
                      {tr.clientPortal}
                    </button>
                  )}
                  {storedRole !== 'client' && (
                    <button
                      onClick={handleFindWork}
                      className="hidden md:flex px-4 py-2 rounded-lg text-white text-sm transition-all hover:opacity-90"
                      style={{ background: 'linear-gradient(135deg, #2563EB, #1D4ED8)', fontWeight: 600 }}>
                      {tr.workerPortal}
                    </button>
                  )}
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
                {storedRole !== 'worker' && (
                  <button onClick={() => { navigate('/browse'); setMenuOpen(false); }} className="flex-1 py-2.5 rounded-lg border text-sm font-semibold" style={{ borderColor: '#F97316', color: '#EA580C' }}>
                    {tr.clientPortal}
                  </button>
                )}
                {storedRole !== 'client' && (
                  <button onClick={() => { navigate('/login'); setMenuOpen(false); }} className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white" style={{ background: 'linear-gradient(135deg, #2563EB, #1D4ED8)' }}>
                    {tr.workerPortal}
                  </button>
                )}
              </div>
            }
          </div>
        }
      </nav>

      {/* Click outside handler */}
      {(langOpen || userMenuOpen) &&
        <div className="fixed inset-0 z-40" onClick={() => { setLangOpen(false); setUserMenuOpen(false); }} />
      }

      {/* Worker Review Modal */}
      <WorkerReviewModal
        isOpen={reviewModalOpen}
        onClose={(success) => {
          setReviewModalOpen(false);
          if (success) alert("Review submitted successfully! Thank you.");
        }}
        workerId={reviewData.workerId}
        jobId={reviewData.jobId}
        workerName={reviewData.workerName}
      />

      {/* Page content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="py-8 px-4 text-center border-t" style={{ background: '#1E3A5F', borderColor: '#2D4F6F' }}>
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center gap-2 mb-3">
            <img src={logoImg} alt="BoloRozgaar" className="h-7 w-7 rounded-lg object-contain" />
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