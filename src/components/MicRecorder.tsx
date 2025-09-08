// src/components/MicRecorder.tsx
'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';

export default function MicRecorder({
  onClose,
  onTranscribed,
  autoStart = true,
  maxMs = 15_000, // hard cap
}: {
  onClose: () => void;
  onTranscribed: (text: string) => void;
  autoStart?: boolean;
  maxMs?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [recording, setRecording] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);

  const isRecordingRef = useRef(false);
  const stoppingRef = useRef(false);
  const maxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---- drawing ---------------------------------------------------
  const stopDraw = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);

    // waveform
    const bufLen = analyser.fftSize;
    const data = new Uint8Array(bufLen);
    analyser.getByteTimeDomainData(data);

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#9ae6b4';
    ctx.beginPath();

    const slice = width / bufLen;
    let x = 0;
    for (let i = 0; i < bufLen; i++) {
      const v = data[i] / 128;
      const y = (v * height) / 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      x += slice;
    }
    ctx.stroke();

    // level bar
    const fdata = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(fdata);
    const avg = fdata.reduce((a, b) => a + b, 0) / (fdata.length || 1);
    const level = Math.min(1, avg / 200);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(0, height - 6, width * level, 6);

    rafRef.current = requestAnimationFrame(draw);
  }, []);

  // ---- utils -----------------------------------------------------
  async function safeCloseAudioCtx() {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    try {
      // Only close if not already closed
      if ((ctx as any).state !== 'closed') {
        await ctx.close();
      }
    } catch {
      // ignore "Cannot close a closed AudioContext"
    } finally {
      audioCtxRef.current = null;
      analyserRef.current = null;
    }
  }

  function stopTracks() {
    try {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    } catch {}
    streamRef.current = null;
  }

  function clearMaxTimer() {
    if (maxTimerRef.current) clearTimeout(maxTimerRef.current);
    maxTimerRef.current = null;
  }

  // ---- start/stop ------------------------------------------------
  const start = useCallback(async () => {
    if (isRecordingRef.current) return; // already running
    setError(null);

    const constraints = {
      audio: { channelCount: 1, noiseSuppression: true, echoCancellation: true } as MediaTrackConstraints,
    };
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    streamRef.current = stream;

    // Web Audio setup
    const Ctx: any = (window as any).AudioContext || (window as any).webkitAudioContext;
    const audioCtx: AudioContext = new Ctx();
    audioCtxRef.current = audioCtx;

    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
    analyserRef.current = analyser;

    draw();

    // MediaRecorder
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm';
    const mr = new MediaRecorder(stream, { mimeType: mime });
    mediaRecorderRef.current = mr;
    chunksRef.current = [];

    mr.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };

    mr.onstop = () => {
      // no-op here; we handle finishing in stop()
    };

    isRecordingRef.current = true;
    stoppingRef.current = false;
    setRecording(true);
    mr.start(150);

    // hard timeout
    clearMaxTimer();
    maxTimerRef.current = setTimeout(() => {
      if (isRecordingRef.current && !stoppingRef.current) stop();
    }, maxMs);
  }, [draw, maxMs]);

  const stop = useCallback(async () => {
    if (!isRecordingRef.current || stoppingRef.current) return;
    stoppingRef.current = true;
    setRecording(false);
    clearMaxTimer();
    stopDraw();

    // Stop recorder first to finalize chunks
    try {
      const mr = mediaRecorderRef.current;
      if (mr && mr.state !== 'inactive') {
        const done = new Promise<void>((resolve) => {
          // ensure we resolve after 'stop' flushes data
          const handler = () => {
            mr.removeEventListener('stop', handler as any);
            resolve();
          };
          mr.addEventListener('stop', handler as any);
        });
        mr.stop();
        await done;
      }
    } catch {}

    await safeCloseAudioCtx();
    stopTracks();

    // Build blob & call STT
    const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
    chunksRef.current = [];

    setThinking(true);
    try {
      const fd = new FormData();
      fd.append('file', blob, 'audio.webm');
      const r = await fetch('/api/stt', { method: 'POST', body: fd });
      const j = await r.json();
      if (j?.text) onTranscribed(j.text as string);
      else setError(j?.error || 'Transcription failed');
    } catch (e: any) {
      setError(e?.message || 'Transcription error');
    } finally {
      setThinking(false);
      isRecordingRef.current = false;
      stoppingRef.current = false;
      onClose();
    }
  }, [onClose, onTranscribed]);

  useEffect(() => {
    if (autoStart) start();
    return () => {
      // Component unmount guard — be gentle, idempotent
      try {
        if (isRecordingRef.current) stop();
        else {
          stopDraw();
          safeCloseAudioCtx();
          stopTracks();
        }
      } catch {}
    };
  }, [autoStart, start, stop]);

  // ---- UI --------------------------------------------------------
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70">
      <div className="w-[680px] max-w-[92vw] rounded-2xl border border-neutral-800 bg-neutral-950 p-5 text-neutral-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="text-sm text-neutral-400">Recording — speak naturally, then press ✓</div>
          <button onClick={onClose} className="rounded-lg border border-neutral-700 px-3 py-1 text-sm">
            ✕
          </button>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-black p-3">
          <canvas ref={canvasRef} width={1280} height={260} className="h-48 w-full" />
        </div>

        {!!error && <div className="mt-2 text-rose-400 text-sm">{error}</div>}

        <div className="mt-4 flex items-center justify-between">
          <div className="text-xs text-neutral-400">
            {recording ? 'Listening…' : thinking ? 'Transcribing…' : 'Ready'}
          </div>
          <div className="flex items-center gap-2">
            {recording ? (
              <button
                onClick={stop}
                className="rounded-xl bg-emerald-400 px-4 py-2 font-medium text-black hover:opacity-90"
              >
                ✓ Send
              </button>
            ) : (
              <button onClick={start} className="rounded-xl border border-neutral-700 px-3 py-2">
                ⏺️ Record
              </button>
            )}
            <button onClick={onClose} className="rounded-xl border border-neutral-700 px-3 py-2">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
