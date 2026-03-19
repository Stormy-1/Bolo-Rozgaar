import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getToken, getUser, clearAuth, apiCall, authApi } from '../../lib/api';

const AuthContext = createContext({
  user: null,
  profile: null,
  workerProfile: null,
  loading: true,
  isClient: false,
  isWorker: false,
  accessToken: null,
  signOut: async () => { },
  refreshProfile: async () => { },
  setWorkerProfile: () => { },
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [workerProfile, setWorkerProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accessToken, setAccessToken] = useState(null);

  const fetchProfile = useCallback(async (token) => {
    try {
      const data = await apiCall('GET', '/users/me', null, token);
      const u = data.user || data;
      setProfile({
        id: u._id || u.id,
        name: u.name,
        email: u.email || null,
        phone: u.phone_number || null,
        role: u.role || 'customer',
        language: u.language_preference || 'en',
        created_at: u.created_at,
      });

      // Try to fetch worker profile if user is a worker
      if (u.role === 'worker') {
        try {
          const workers = await apiCall('GET', `/workers/user/${u._id || u.id}`, null, token);
          const w = Array.isArray(workers) ? workers[0] : workers;
          if (w) {
            setWorkerProfile(w);
          } else {
            // Fallback: This account is a worker but has no Worker document yet.
            // We auto-create one silently built off their minimal user base!
            const newWorker = await apiCall('POST', '/workers', {
              user_id: u._id || u.id,
              profession_id: null,
              description: "New Worker",
              is_verified: false,
              availability_status: "online",
              rating_avg: 0,
              total_jobs_completed: 0,
              distance_km: 5.0,
              language: u.language_preference || 'en',
              onboarding_complete: true
            }, token);
            setWorkerProfile(newWorker);
          }
        } catch {
          // If the GET request threw a 404, we catch it here and also auto-create
          try {
            const newWorker = await apiCall('POST', '/workers', {
              user_id: u._id || u.id,
              profession_id: null,
              description: "New Worker",
              is_verified: false,
              availability_status: "online",
              rating_avg: 0,
              total_jobs_completed: 0,
              distance_km: 5.0,
              language: u.language_preference || 'en',
              onboarding_complete: true
            }, token);
            setWorkerProfile(newWorker);
          } catch (createErr) {
            console.log('Failed to auto-create worker:', createErr);
          }
        }
      }
    } catch (e) {
      console.log('Profile fetch error:', e);
      clearAuth();
      setAccessToken(null);
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = getToken();
    if (token) {
      setLoading(true);
      await fetchProfile(token);
    }
  }, [fetchProfile]);

  useEffect(() => {
    const token = getToken();
    const savedUser = getUser();

    if (token && savedUser) {
      setAccessToken(token);
      setUser(savedUser);
      fetchProfile(token);
    } else {
      setLoading(false);
    }

    // Listen for storage changes (e.g. login from another tab)
    const onStorage = (e) => {
      if (e.key === 'jwt_token') {
        const newToken = e.newValue;
        if (newToken) {
          setAccessToken(newToken);
          const u = getUser();
          setUser(u);
          fetchProfile(newToken);
        } else {
          setUser(null);
          setProfile(null);
          setWorkerProfile(null);
          setAccessToken(null);
        }
      }
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [fetchProfile]);

  const signOut = async () => {
    try { await authApi.logout(); } catch (e) { }
    clearAuth();
    setUser(null);
    setAccessToken(null);
    setProfile(null);
    setWorkerProfile(null);
  };

  const isClient = profile?.role?.toLowerCase() === 'customer' || profile?.role === 'CLIENT';
  const isWorker = profile?.role?.toLowerCase() === 'worker' || profile?.role === 'WORKER';

  return (
    <AuthContext.Provider
      value={{
        user,
        session: null,
        profile,
        workerProfile,
        loading,
        isClient,
        isWorker,
        accessToken,
        signOut,
        refreshProfile,
        setWorkerProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
