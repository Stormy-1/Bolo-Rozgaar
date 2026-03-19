import React, { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { LanguageContext } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { WorkerPortalPage } from './WorkerPortalPage';
import { Loader2 } from 'lucide-react';

export function WorkerPortalWrapper() {
  const { lang } = useContext(LanguageContext);
  const { profile, workerProfile, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading) {
      if (!profile) {
        navigate('/login?redirect=/worker', { replace: true });
      } else if (profile.role !== 'WORKER') {
        navigate('/client', { replace: true });
      } else if (workerProfile && !workerProfile.onboarding_complete) {
        navigate('/worker-onboarding', { replace: true });
      }
    }
  }, [loading, profile, workerProfile, navigate]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin mb-3" style={{ color: '#F97316' }} />
        <p style={{ color: '#6B7280' }}>Loading...</p>
      </div>);

  }

  if (!profile || profile.role !== 'WORKER') return null;

  return <WorkerPortalPage lang={lang} />;
}