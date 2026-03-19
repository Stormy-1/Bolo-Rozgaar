import React, { createContext, useState } from 'react';

export const LanguageContext = createContext({
  lang: 'en',
  setLang: () => { },
});

// Map our DB language codes to app language codes
const LANG_MAP = { en: 'en', hi: 'hi', mr: 'mr', te: 'te' };

function getInitialLang() {
  try {
    const stored = localStorage.getItem('jwt_user');
    if (stored) {
      const user = JSON.parse(stored);
      const pref = user?.language || user?.language_preference;
      if (pref && LANG_MAP[pref]) return pref;
    }
  } catch { /* ignore */ }
  return 'en';
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(getInitialLang);
  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

