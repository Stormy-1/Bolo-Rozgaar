import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { authApi, saveAuth } from '../../lib/api';
import { useAuth } from '../context/AuthContext';
import { Zap, Eye, EyeOff, Phone, Mail, User, Briefcase, HardHat, AlertCircle, Loader2, CheckCircle } from 'lucide-react';
import logoImg from '../../assets/Logo.png';

export function SignupPage() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [step, setStep] = useState('role');
  const [role, setRole] = useState(null);
  const [mode, setMode] = useState('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [language, setLanguage] = useState('en');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPass) { setError('Passwords do not match'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
    if (!name.trim()) { setError('Please enter your name'); return; }

    setLoading(true);
    try {
      const body = {
        name: name.trim(),
        password,
        role: role === 'WORKER' ? 'worker' : 'customer',
        language_preference: language,
        ...(mode === 'email' ? { email } : { phone_number: phone }),
      };

      const data = await authApi.register(body);

      // Save JWT + user profile to localStorage
      saveAuth(data.token, data.user);

      // Sync auth state before navigating
      await refreshProfile();

      if (role === 'WORKER') {
        navigate('/worker', { replace: true });
      } else {
        navigate('/browse', { replace: true });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Signup failed';
      setError(msg.includes('already') ? 'This email/phone is already registered' : msg);
    } finally {
      setLoading(false);
    }
  };


  const LANGUAGES = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'हिंदी' },
    { code: 'mr', label: 'मराठी' },
    { code: 'te', label: 'తెలుగు' }];


  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-12"
      style={{ background: 'linear-gradient(135deg, #1E3A5F 0%, #2D5499 100%)' }}>

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-10" style={{ background: '#F97316', transform: 'translate(30%, -30%)' }} />
        <div className="absolute bottom-0 left-0 w-72 h-72 rounded-full opacity-10" style={{ background: '#F59E0B', transform: 'translate(-30%, 30%)' }} />
      </div>

      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-3">
            <img src={logoImg} alt="BoloRozgaar" className="w-12 h-12 rounded-2xl object-contain shadow-lg" />
            <div className="text-left">
              <div className="text-white font-bold text-xl">BoloRozgaar</div>
              <div className="text-orange-300 text-xs">Rozgaar, bas bolkar.</div>
            </div>
          </Link>
        </div>

        <div className="rounded-2xl shadow-2xl overflow-hidden" style={{ background: 'white' }}>
          <div className="px-6 py-5 border-b" style={{ background: '#FFF7ED', borderColor: '#FED7AA' }}>
            <h1 className="text-xl font-bold" style={{ color: '#1E3A5F' }}>Create Account</h1>
            <p className="text-sm mt-1" style={{ color: '#6B7280' }}>Join India's largest blue-collar marketplace</p>
            {/* Steps */}
            <div className="flex items-center gap-2 mt-3">
              {['Choose Role', 'Your Details'].map((s, i) =>
                <React.Fragment key={s}>
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{
                        background: step === 'role' && i === 0 || step === 'details' && i <= 1 ? '#F97316' : '#E5E7EB',
                        color: step === 'role' && i === 0 || step === 'details' && i <= 1 ? 'white' : '#9CA3AF'
                      }}>

                      {step === 'details' && i === 0 ? <CheckCircle className="w-3.5 h-3.5" /> : i + 1}
                    </div>
                    <span className="text-xs" style={{ color: '#6B7280' }}>{s}</span>
                  </div>
                  {i === 0 && <div className="flex-1 h-px" style={{ background: step === 'details' ? '#F97316' : '#E5E7EB' }} />}
                </React.Fragment>
              )}
            </div>
          </div>

          {step === 'role' ?
            <div className="p-6">
              <p className="text-sm font-semibold mb-4" style={{ color: '#374151' }}>I am joining as:</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { r: 'CLIENT', icon: User, title: 'Client', sub: 'I need workers for home / commercial jobs', bg: '#FFF7ED', border: '#F97316', color: '#EA580C' },
                  { r: 'WORKER', icon: HardHat, title: 'Worker', sub: 'I provide skilled services (plumber, electrician, etc.)', bg: '#EFF6FF', border: '#2563EB', color: '#2563EB' }].
                  map(({ r, icon: Icon, title, sub, bg, border, color }) =>
                    <button
                      key={r}
                      onClick={() => setRole(r)}
                      className="rounded-2xl p-4 border-2 text-left transition-all hover:shadow-md"
                      style={{
                        background: role === r ? bg : 'white',
                        borderColor: role === r ? border : '#E5E7EB'
                      }}>

                      <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: role === r ? `${color}20` : '#F3F4F6' }}>
                        <Icon className="w-5 h-5" style={{ color: role === r ? color : '#9CA3AF' }} />
                      </div>
                      <div className="font-bold text-sm mb-1" style={{ color: role === r ? color : '#374151' }}>{title}</div>
                      <div className="text-xs leading-relaxed" style={{ color: '#6B7280' }}>{sub}</div>
                    </button>
                  )}
              </div>
              <button
                onClick={() => role && setStep('details')}
                disabled={!role}
                className="w-full mt-4 py-3 rounded-xl text-white font-bold transition-all hover:opacity-90 disabled:opacity-40"
                style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>

                Continue →
              </button>
              <p className="text-center text-sm mt-3" style={{ color: '#6B7280' }}>
                Already have an account?{' '}
                <Link to="/login" className="font-semibold" style={{ color: '#EA580C' }}>Sign in</Link>
              </p>
            </div> :

            <form onSubmit={handleSignup} className="p-6 space-y-4">
              {/* Role badge */}
              <div className="flex items-center gap-2 p-2.5 rounded-xl border" style={{ background: role === 'WORKER' ? '#EFF6FF' : '#FFF7ED', borderColor: role === 'WORKER' ? '#BFDBFE' : '#FED7AA' }}>
                {role === 'WORKER' ? <Briefcase className="w-4 h-4" style={{ color: '#2563EB' }} /> : <User className="w-4 h-4" style={{ color: '#EA580C' }} />}
                <span className="text-sm font-semibold" style={{ color: role === 'WORKER' ? '#2563EB' : '#EA580C' }}>
                  Signing up as {role === 'WORKER' ? 'Worker' : 'Client'}
                </span>
                <button type="button" onClick={() => setStep('role')} className="ml-auto text-xs underline" style={{ color: '#9CA3AF' }}>Change</button>
              </div>

              {/* Name */}
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>Full Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  required
                  className="w-full px-4 py-3 rounded-xl border outline-none focus:ring-2 focus:ring-orange-300"
                  style={{ borderColor: '#E5E7EB' }} />

              </div>

              {/* Mode toggle */}
              <div className="flex rounded-xl overflow-hidden border" style={{ borderColor: '#E5E7EB' }}>
                {['email', 'phone'].map((m) =>
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className="flex-1 py-2 flex items-center justify-center gap-2 text-sm transition-all"
                    style={{
                      background: mode === m ? '#FFF7ED' : 'white',
                      color: mode === m ? '#EA580C' : '#6B7280',
                      fontWeight: mode === m ? 700 : 400,
                      borderRight: m === 'email' ? '1px solid #E5E7EB' : 'none'
                    }}>

                    {m === 'email' ? <Mail className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
                    {m === 'email' ? 'Email' : 'Phone'}
                  </button>
                )}
              </div>

              {mode === 'email' ?
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full px-4 py-3 rounded-xl border outline-none focus:ring-2 focus:ring-orange-300"
                  style={{ borderColor: '#E5E7EB' }} /> :


                <div className="flex gap-2">
                  <span className="flex items-center px-3 rounded-xl border text-sm font-medium" style={{ borderColor: '#E5E7EB', color: '#374151', background: '#F9FAFB' }}>+91</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    required
                    className="flex-1 px-4 py-3 rounded-xl border outline-none focus:ring-2 focus:ring-orange-300"
                    style={{ borderColor: '#E5E7EB' }} />

                </div>
              }

              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>Preferred Language</label>
                <div className="flex gap-2">
                  {LANGUAGES.map((l) =>
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setLanguage(l.code)}
                      className="flex-1 py-2 rounded-xl border text-xs transition-all"
                      style={{
                        borderColor: language === l.code ? '#F97316' : '#E5E7EB',
                        background: language === l.code ? '#FFF7ED' : 'white',
                        color: language === l.code ? '#EA580C' : '#6B7280',
                        fontWeight: language === l.code ? 700 : 400
                      }}>

                      {l.label}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>Password</label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 chars"
                      required
                      className="w-full px-4 py-3 pr-10 rounded-xl border outline-none focus:ring-2 focus:ring-orange-300"
                      style={{ borderColor: '#E5E7EB', fontSize: '0.875rem' }} />

                    <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: '#9CA3AF' }}>
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>Confirm</label>
                  <input
                    type="password"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder="Repeat password"
                    required
                    className="w-full px-4 py-3 rounded-xl border outline-none focus:ring-2 focus:ring-orange-300"
                    style={{ borderColor: '#E5E7EB', fontSize: '0.875rem' }} />

                </div>
              </div>

              {error &&
                <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: '#FEF2F2', border: '1px solid #FCA5A5' }}>
                  <AlertCircle className="w-4 h-4 flex-shrink-0" style={{ color: '#DC2626' }} />
                  <span className="text-sm" style={{ color: '#DC2626' }}>{error}</span>
                </div>
              }

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl text-white font-bold transition-all hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2"
                style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>

                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                {loading ? 'Creating Account...' : role === 'WORKER' ? 'Create & Set Up Profile →' : 'Create Account →'}
              </button>
            </form>
          }
        </div>
      </div>
    </div>);

}