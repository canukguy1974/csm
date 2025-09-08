// src/components/ChatWidget.tsx
'use client';

import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';

// lazy-load the waveform recorder overlay (client-only)
const MicRecorder = dynamic(() => import('@/components/MicRecorder'), { ssr: false });

type ChatMsg = { role: 'user' | 'assistant'; content: string };

// Client-safe envs
const USE_VIDEO = process.env.NEXT_PUBLIC_USE_VIDEO === 'true';
const AVATAR_IMG = process.env.NEXT_PUBLIC_AVATAR_IMAGE_URL || '';

export default function ChatWidget() {
  const [messages, setMessages] = useState<ChatMsg[]>([
    { role: 'assistant', content: "Hi! I'm Sam. Ask me something and I'll speak the answer." },
  ]);
  const [input, setInput] = useState('');
  const [voice, setVoice] = useState<'male' | 'female'>(() => {
    if (typeof window === 'undefined') return 'female';
    const v = localStorage.getItem('mm.voice') as 'male' | 'female' | null;
    return v ?? 'female';
  });
  const [busy, setBusy] = useState(false);
  const [showRec, setShowRec] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // ------- helpers --------

  async function playTTS(text: string, v: 'male' | 'female') {
    const ttsRes = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice: v }),
    });
    const { audioBase64, error } = await ttsRes.json();
    if (error) throw new Error(error);
    if (audioBase64 && audioRef.current) {
      const b = Uint8Array.from(atob(audioBase64), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([b.buffer], { type: 'audio/mpeg' }));
      audioRef.current.src = url;
      await audioRef.current.play();
    }
  }

  // Send supports optional prompt override (used by recorder ✓)
  async function send(promptOverride?: string) {
    const prompt = (promptOverride ?? input).trim();
    if (!prompt || busy) return;

    setInput('');
    const next = [...messages, { role: 'user', content: prompt } as ChatMsg];
    setMessages(next);
    setBusy(true);

    try {
      // 1) LLM
      const llmRes = await fetch('/api/llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-12) }),
      });
      const { text, error: llmError } = await llmRes.json();
      if (llmError) throw new Error(llmError);

      const bot = { role: 'assistant', content: text || '...' } as ChatMsg;
      const withBot = [...next, bot];
      setMessages(withBot);

      // 2) Talk back (video if enabled, else TTS)
      if (USE_VIDEO && AVATAR_IMG) {
        const vidRes = await fetch('/api/talking-head', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: bot.content, voice, imageUrl: AVATAR_IMG }),
        });
        const { videoUrl, videoBase64, fallback, error } = await vidRes.json();
        if (error) throw new Error(error);

        if (!fallback) {
          if (videoUrl && videoRef.current) {
            videoRef.current.src = videoUrl;
            await videoRef.current.play();
            return;
          } else if (videoBase64 && videoRef.current) {
            const b = Uint8Array.from(atob(videoBase64), (c) => c.charCodeAt(0));
            const url = URL.createObjectURL(new Blob([b.buffer], { type: 'video/mp4' }));
            videoRef.current.src = url;
            await videoRef.current.play();
            return;
          }
        }
      }

      // Fallback to audio-only
      await playTTS(bot.content, voice);
    } catch (e: any) {
      setMessages((m) => [...m, { role: 'assistant', content: `Error: ${e?.message || 'failed'}` }]);
    } finally {
      setBusy(false);
    }
  }

  // Waveform overlay controls (MediaRecorder → Whisper)
  function openRec() {
    setShowRec(true);
  }
  function closeRec() {
    setShowRec(false);
  }
  async function handleTranscribed(text: string) {
    setShowRec(false);
    if (!text) return;
    setInput(text);
    await send(text); // auto-send after ✓
  }

  // ------- UI --------

  return (
    <div className="mx-auto w-full max-w-2xl rounded-2xl border border-neutral-800 bg-neutral-950 p-4 text-neutral-100">
      {USE_VIDEO && (
        <div className="mb-3 overflow-hidden rounded-xl border border-neutral-800 bg-black">
          <video
            ref={videoRef}
            playsInline
            autoPlay
            controls={false}
            muted={false}
            className="w-full max-h-72 object-contain"
          />
        </div>
      )}

      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm text-neutral-400">MirrorMind Chat</div>
        <div className="inline-flex items-center gap-2">
          <label className="text-xs text-neutral-400">Voice</label>
          <select
            className="rounded-lg border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
            value={voice}
            onChange={(e) => {
              const v = e.target.value as 'male' | 'female';
              setVoice(v);
              if (typeof window !== 'undefined') localStorage.setItem('mm.voice', v);
            }}
          >
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </div>
      </div>

      <div className="mb-3 h-72 w-full overflow-y-auto rounded-xl border border-neutral-800 bg-black/30 p-3">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`mb-2 whitespace-pre-wrap leading-relaxed ${
              m.role === 'user' ? 'text-neutral-200' : 'text-neutral-300'
            }`}
          >
            <span
              className={`mr-2 rounded px-2 py-0.5 text-xs ${
                m.role === 'user' ? 'bg-emerald-700/40 text-emerald-200' : 'bg-sky-700/40 text-sky-200'
              }`}
            >
              {m.role}
            </span>
            {m.content}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          className="min-w-0 flex-1 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 outline-none"
          placeholder="Type your message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') send();
          }}
        />
        <button
          onClick={() => send()}
          disabled={busy}
          className="rounded-xl bg-white px-4 py-2 text-black disabled:opacity-50"
        >
          {busy ? 'Thinking…' : 'Send'}
        </button>
        <button onClick={openRec} className="rounded-xl border border-neutral-700 px-3 py-2">
          🎛️ Mic (wave)
        </button>
        <audio ref={audioRef} />
      </div>

      {showRec && <MicRecorder onClose={closeRec} onTranscribed={handleTranscribed} />}
    </div>
  );
}
