'use client';
import { ReactNode } from 'react';
// if you added ModeProvider earlier, keep it; otherwise delete this import + wrapper
// import { ModeProvider } from '@/context/ModeContext';

export default function Providers({ children }: { children: ReactNode }) {
  // return <ModeProvider>{children}</ModeProvider>;
  return <>{children}</>;
}
