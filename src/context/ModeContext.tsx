'use client';
import React, {createContext, useContext, useEffect, useMemo, useState} from 'react';

export type AppMode = 'customer' | 'employee';

type Ctx = {
  mode: AppMode;
  setMode: (m: AppMode) => void;
};

const ModeContext = createContext<Ctx | null>(null);

const STORAGE_KEY = 'mirrormind.mode';

export function ModeProvider({children}:{children: React.ReactNode}) {
  const [mode, setModeState] = useState<AppMode>('customer');

  // initialize from URL ?mode= and localStorage
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      const qMode = (url.searchParams.get('mode') as AppMode) || null;
      const saved = (localStorage.getItem(STORAGE_KEY) as AppMode) || null;
      const initial: AppMode = qMode || saved || 'customer';
      setModeState(initial);
      if (qMode && qMode !== saved) localStorage.setItem(STORAGE_KEY, qMode);
    } catch {}
  }, []);

  const setMode = (m: AppMode) => {
    setModeState(m);
    try {
      localStorage.setItem(STORAGE_KEY, m);
      const url = new URL(window.location.href);
      url.searchParams.set('mode', m);
      window.history.replaceState({}, '', url.toString());
    } catch {}
  };

  const value = useMemo(() => ({mode, setMode}), [mode]);
  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>;
}

export function useMode(){
  const ctx = useContext(ModeContext);
  if(!ctx) throw new Error('useMode must be used within <ModeProvider>');
  return ctx;
}
