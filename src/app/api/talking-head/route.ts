import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const { text = '', voice = 'female', imageUrl = '' } = await req.json();
  const SADTALKER = process.env.SADTALKER_URL;

  if (!SADTALKER) return NextResponse.json({ fallback: true });

  // Build absolute URL for internal call
  const origin =
    req.headers.get('x-forwarded-host')
      ? `${req.headers.get('x-forwarded-proto') || 'https'}://${req.headers.get('x-forwarded-host')}`
      : req.nextUrl.origin;

  const ttsUrl = new URL('/api/tts', origin).toString();

  const ttsRes = await fetch(ttsUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voice }),
  });
  const { audioBase64, error: ttsError } = await ttsRes.json();
  if (ttsError) return NextResponse.json({ error: ttsError }, { status: 500 });

  const r = await fetch(SADTALKER, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image_url: imageUrl, audio_base64: audioBase64 }),
  });

  const j = await r.json().catch(() => ({}));
  return NextResponse.json({ videoUrl: j.video_url, videoBase64: j.video_base64, fallback: false });
}