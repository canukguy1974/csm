import React from 'react';
import Header from '../src/components/Header';
import { useMode } from '../src/context/ModeContext';
import { useEventLogger } from '../src/hooks/useEventLogger';

export default function ConsolePage(){
  const { mode } = useMode();
  useEventLogger('console');

  const cards = mode === 'customer' ? [
    { title: 'Containment %', value: '84%' },
    { title: 'Avg Handle Time', value: '42s' },
    { title: 'CSAT (last 1h)', value: '4.7/5' },
  ] : [
    { title: 'Agent Assist Uptake', value: '63%' },
    { title: 'Time Saved / Agent', value: '6m 12s' },
    { title: 'SOP Coverage', value: '92%' },
  ];

  return (
    <div className="min-h-screen bg-black text-neutral-100">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-2xl font-semibold">Operations Console ({mode})</h1>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <div key={c.title} className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5">
              <div className="text-sm text-neutral-400">{c.title}</div>
              <div className="mt-1 text-3xl font-semibold">{c.value}</div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
