import React, { useContext } from 'react';
import { useNavigate } from 'react-router';
import { LanguageContext } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { ClientPortalPage } from './ClientPortalPage';
import { Loader2 } from 'lucide-react';

export function ClientPortalWrapper() {
  const { lang } = useContext(LanguageContext);
  const { profile, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin mb-3" style={{ color: '#F97316' }} />
        <p style={{ color: '#6B7280' }}>Loading...</p>
      </div>);

  }

  if (!profile) {
    // Redirect to login
    navigate('/login?redirect=/browse', { replace: true });
    return null;
  }

  // Allow both clients and workers to view the client dashboard since workers can also post jobs

  return <ClientPortalPage lang={lang} />;
}