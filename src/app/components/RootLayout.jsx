import { useState, useContext, useEffect } from 'react';
import { Outlet } from 'react-router';
import { Layout } from './Layout';
import { LanguageProvider, LanguageContext } from '../context/LanguageContext';
import { RolePickerModal } from './RolePickerModal';
import { useAuth } from '../context/AuthContext';
import { getUser } from '../../lib/api';

function RootInner() {
  const { lang, setLang } = useContext(LanguageContext);
  const { profile, loading } = useAuth();
  const [showRolePicker, setShowRolePicker] = useState(false);

  useEffect(() => {
    if (loading) return;

    // Don't show if user is already logged in (Supabase or JWT)
    const jwtUser = getUser();
    const isLoggedIn = !!profile || !!jwtUser;
    if (isLoggedIn) return;

    // Don't show if they've already chosen a role
    const storedRole = localStorage.getItem('kaamsetu_role');
    if (!storedRole) {
      // Small delay so the page renders first
      const timer = setTimeout(() => setShowRolePicker(true), 600);
      return () => clearTimeout(timer);
    }
  }, [loading, profile]);

  return (
    <Layout lang={lang} setLang={setLang}>
      <Outlet />
      {showRolePicker && (
        <RolePickerModal onClose={(role) => setShowRolePicker(false)} />
      )}
    </Layout>
  );
}

export function RootLayout() {
  return (
    <LanguageProvider>
      <RootInner />
    </LanguageProvider>
  );
}