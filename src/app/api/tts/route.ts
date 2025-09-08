import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest){
  const body = await req.json();
  const text = body?.text || '';
  const voice = body?.voice || 'female';

  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return NextResponse.json({ error: 'Missing ELEVENLABS_API_KEY' }, { status: 400 });

  const voiceId = voice === 'male' ? (process.env.ELEVENLABS_VOICE_ID_MALE || '') : (process.env.ELEVENLABS_VOICE_ID_FEMALE || '');
  if (!voiceId) return NextResponse.json({ error: 'Missing voice id envs' }, { status: 400 });

  try {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text || '...', model_id: process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2', voice_settings: { stability: 0.4, similarity_boost: 0.7 } })
    });
    const buf = Buffer.from(await r.arrayBuffer());
    const audioBase64 = buf.toString('base64');
    return NextResponse.json({ audioBase64 });
  } catch (e:any){
    return NextResponse.json({ error: e?.message || 'TTS failed' }, { status: 500 });
  }
}
