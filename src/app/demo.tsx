import React, { useCallback, useRef, useState } from 'react';
import Header from '../src/components/Header';
import { useMode } from '../src/context/ModeContext';
import { useEventLogger } from '../src/hooks/useEventLogger';

export default function DemoPage(){
  const { mode } = useMode();
  const { track } = useEventLogger('demo');
  const [transcript, setTranscript] = useState('');
  const audioRef = useRef<HTMLAudioElement>(null);

  const handleSpeak = useCallback(async () => {
    try {
      track('voice_start');
      // 1) Capture via Web Speech API (placeholder: use `transcript` state)
      const userText = transcript.trim();
      if (!userText) return;
      // 2) LLM request
      track('llm_request', { userText, mode });
      const llmRes = await fetch('/api/llm', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ prompt: userText, mode })});
      const { text } = await llmRes.json();
      track('llm_response', { length: text?.length });
      // 3) TTS
      const ttsRes = await fetch('/api/tts', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ text, voice: process.env.NEXT_PUBLIC_DEMO_VOICE || 'Bella' })});
      const { audioUrl } = await ttsRes.json();
      track('tts_request', { ok: true });
      if (audioRef.current){
        audioRef.current.src = audioUrl;
        await audioRef.current.play();
      }
      track('voice_end');
    } catch (e:any){
      track('error', { message: e?.message });
    }
  }, [transcript, track, mode]);

  return (
    <div className="min-h-screen bg-black text-neutral-100">
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-2xl font-semibold">Voice Agent ({mode})</h1>
        <p className="mt-2 text-sm text-neutral-400">Try a quick prompt like: <em>“What’s my wire transfer status?”</em> (customer) or <em>“Summarize policy ABC for a teller.”</em> (employee)</p>
        <div className="mt-6 rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
          <textarea
            className="w-full resize-none rounded-xl border border-neutral-800 bg-neutral-900 p-3 outline-none"
            rows={4}
            placeholder={mode==='customer' ? 'Ask about your account, card, transfers...' : 'Ask about policy, SOP, knowledge base...'}
            value={transcript}
            onChange={(e)=>setTranscript(e.target.value)}
          />
          <div className="mt-3 flex items-center gap-3">
            <button onClick={handleSpeak} className="rounded-xl bg-white px-4 py-2 text-black hover:opacity-90">Speak</button>
            <audio ref={audioRef} />
          </div>
        </div>
      </main>
    </div>
  );
}
