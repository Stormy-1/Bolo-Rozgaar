import React, { useContext } from 'react';
import { LandingPage } from '../components/LandingPage';
import { RoleSelectionPopup } from '../components/RoleSelectionPopup';
import { LanguageContext } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export function LandingPageWrapper() {
  const { lang } = useContext(LanguageContext);
  const { profile, loading } = useAuth();
  const isLoggedIn = !!profile;

  return (
    <>
      <LandingPage lang={lang} />
      {!loading && !isLoggedIn && <RoleSelectionPopup />}
    </>
  );
}