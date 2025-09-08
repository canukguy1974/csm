'use client';
import { useCallback, useRef, useState } from 'react';

type Opts = { lang?: string; maxMs?: number; silenceMs?: number; debug?: boolean };

export function useSpeechInput(opts: Opts = {}) {
  const { lang = 'en-CA', maxMs = 10000, silenceMs = 1500, debug = false } = opts;

  const recRef = useRef<any>(null);
  const [listening, setListening] = useState(false);

  const resolvesRef = useRef<Array<(t: string) => void>>([]);
  const rejectsRef  = useRef<Array<() => void>>([]);
  const finalTextRef = useRef('');
  const interimTextRef = useRef('');

  const maxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneRef = useRef(false);

  const log = (...a: any[]) => { if (debug) console.log('[speech]', ...a); };

  const resolveAndCleanup = (out: string) => {
    if (doneRef.current) return;
    doneRef.current = true;
    try {
      resolvesRef.current.forEach(fn => fn(out));
    } finally {
      resolvesRef.current = [];
      rejectsRef.current  = [];
      if (maxTimerRef.current) clearTimeout(maxTimerRef.current);
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      maxTimerRef.current = null;
      silenceTimerRef.current = null;
      setListening(false);
    }
  };

  const stopRec = () => { try { recRef.current?.stop(); } catch {} };
  const armSilence = () => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = setTimeout(() => {
      log('silence timeout');
      stopRec();
    }, silenceMs);
  };

  const start = useCallback(() => {
    const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) throw new Error('SpeechRecognition not supported');

    const rec = new SR();
    recRef.current = rec;
    rec.continuous = true;          // accumulate until silence/end
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.lang = lang;

    finalTextRef.current = '';
    interimTextRef.current = '';
    doneRef.current = false;
    setListening(true);
    log('start');

    rec.onresult = (e: any) => {
      // collect interim + final
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const t = r?.[0]?.transcript || '';
        if (!t) continue;
        if (r.isFinal) {
          finalTextRef.current = (finalTextRef.current ? finalTextRef.current + ' ' : '') + t;
          interimTextRef.current = '';
          log('final +=', t);
        } else {
          interimTextRef.current = t;
          log('interim =', t);
        }
      }
      armSilence();
    };

    rec.onerror = (ev: any) => {
      log('error', ev?.error);
      // resolve with whatever we have
      const out = (finalTextRef.current || interimTextRef.current || '').trim();
      resolveAndCleanup(out);
    };

    rec.onspeechstart = () => { log('speech start'); armSilence(); };
    rec.onspeechend   = () => { log('speech end'); stopRec(); };

    rec.onend = () => {
      log('end');
      const out = (finalTextRef.current || interimTextRef.current || '').trim();
      resolveAndCleanup(out);
    };

    if (maxTimerRef.current) clearTimeout(maxTimerRef.current);
    maxTimerRef.current = setTimeout(() => {
      log('max timeout');
      stopRec();
    }, maxMs);

    rec.start();
  }, [lang, maxMs, silenceMs, debug]);

  // IMPORTANT: register the resolver BEFORE starting recognition
  const once = () => new Promise<string>((res, rej) => {
    resolvesRef.current.push(res);
    rejectsRef.current.push(rej);
  });

  return { start, once, listening };
}
