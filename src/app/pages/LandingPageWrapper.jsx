import React, { useContext } from 'react';
import { LandingPage } from '../components/LandingPage';
import { LanguageContext } from '../context/LanguageContext';

export function LandingPageWrapper() {
  const { lang } = useContext(LanguageContext);
  return <LandingPage lang={lang} />;
}