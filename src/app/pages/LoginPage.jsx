import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router';
import { authApi, saveAuth } from '../../lib/api';
import { useAuth } from '../context/AuthContext';
import { Zap, Eye, EyeOff, Phone, Mail, AlertCircle, Loader2 } from 'lucide-react';
import logoImg from '../../assets/Logo.png';

export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get('redirect') || '/browse';
  const { refreshProfile } = useAuth();

  const [mode, setMode] = useState('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const body = mode === 'email'
        ? { email, password }
        : { phone_number: phone, password };

      const data = await authApi.login(body);

      // Save JWT + user profile to localStorage
      saveAuth(data.token, data.user);

      // Sync auth state before navigating
      await refreshProfile();

      // Redirect based on user role: workers → /worker, customers → /browse
      const explicitRedirect = params.get('redirect');
      if (explicitRedirect) {
        navigate(explicitRedirect, { replace: true });
      } else if (data.user?.role === 'worker') {
        navigate('/worker', { replace: true });
      } else {
        navigate('/browse', { replace: true });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login failed';
      setError(msg.includes('Invalid') ? 'Invalid email/phone or password' : msg);
    } finally {
      setLoading(false);
    }
  };


  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-12"
      style={{ background: 'linear-gradient(135deg, #1E3A5F 0%, #2D5499 100%)' }}>

      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-10" style={{ background: '#F97316', transform: 'translate(30%, -30%)' }} />
        <div className="absolute bottom-0 left-0 w-72 h-72 rounded-full opacity-10" style={{ background: '#F59E0B', transform: 'translate(-30%, 30%)' }} />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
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
            <h1 className="text-xl font-bold" style={{ color: '#1E3A5F' }}>Welcome Back</h1>
            <p className="text-sm mt-1" style={{ color: '#6B7280' }}>Sign in to your BoloRozgaar account</p>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4">
            {/* Mode toggle */}
            <div className="flex rounded-xl overflow-hidden border" style={{ borderColor: '#E5E7EB' }}>
              {['email', 'phone'].map((m) =>
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className="flex-1 py-2.5 flex items-center justify-center gap-2 text-sm transition-all"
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
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full px-4 py-3 rounded-xl border outline-none focus:ring-2 focus:ring-orange-300 transition-all"
                  style={{ borderColor: '#E5E7EB', fontSize: '0.95rem' }} />

              </div> :

              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>Phone Number</label>
                <div className="flex gap-2">
                  <span className="flex items-center px-3 rounded-xl border text-sm font-medium" style={{ borderColor: '#E5E7EB', color: '#374151', background: '#F9FAFB' }}>+91</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    required
                    className="flex-1 px-4 py-3 rounded-xl border outline-none focus:ring-2 focus:ring-orange-300 transition-all"
                    style={{ borderColor: '#E5E7EB', fontSize: '0.95rem' }} />

                </div>
              </div>
            }

            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  required
                  className="w-full px-4 py-3 pr-12 rounded-xl border outline-none focus:ring-2 focus:ring-orange-300 transition-all"
                  style={{ borderColor: '#E5E7EB', fontSize: '0.95rem' }} />

                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: '#9CA3AF' }}>
                  {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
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
              {loading ? 'Signing in...' : 'Sign In'}
            </button>

            <div className="text-center pt-2">
              <span className="text-sm" style={{ color: '#6B7280' }}>Don't have an account? </span>
              <Link to="/signup" className="text-sm font-semibold" style={{ color: '#EA580C' }}>Sign up free</Link>
            </div>
          </form>
        </div>
      </div>
    </div>);

}