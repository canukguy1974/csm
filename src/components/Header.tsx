'use client';
import React from 'react';
import { useMode } from '../context/ModeContext';
import { useEventLogger } from '../hooks/useEventLogger';

export default function Header(){
  const { mode, setMode } = useMode();
  const { track } = useEventLogger('header');

  const onToggle = (m: 'customer'|'employee') => {
    if (m === mode) return;
    setMode(m);
    track('mode_switch', { to: m });
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-neutral-800 bg-black/60 backdrop-blur supports-[backdrop-filter]:bg-black/40">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="text-xl font-bold tracking-tight">MirrorMind</span>
          <span className="rounded bg-neutral-800 px-2 py-0.5 text-xs text-neutral-300">demo</span>
        </div>
        <nav className="flex items-center gap-2">
          <a href="/" className="px-3 py-1.5 text-sm hover:text-white text-neutral-300">Home</a>
          <a href="/promo" className="px-3 py-1.5 text-sm hover:text-white text-neutral-300">Promo</a>
          <a href="/demo" className="px-3 py-1.5 text-sm hover:text-white text-neutral-300">Voice Agent</a>
          <a href="/console" className="px-3 py-1.5 text-sm hover:text-white text-neutral-300">Console</a>
          <div className="mx-2 h-5 w-px bg-neutral-800" />
          <div className="inline-flex rounded-xl bg-neutral-900 p-1 ring-1 ring-neutral-800">
            <button
              onClick={() => onToggle('customer')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${mode==='customer' ? 'bg-white text-black' : 'text-neutral-300 hover:text-white'}`}
            >Customer</button>
            <button
              onClick={() => onToggle('employee')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${mode==='employee' ? 'bg-white text-black' : 'text-neutral-300 hover:text-white'}`}
            >Employee</button>
          </div>
        </nav>
      </div>
    </header>
  );
}
