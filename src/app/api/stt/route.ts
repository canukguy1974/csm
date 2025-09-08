import { NextRequest, NextResponse } from 'next/server';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const API_KEY = process.env.OPENAI_API_KEY || process.env.OPENROUTER_API_KEY; // supports OpenAI or OpenRouter
    if (!API_KEY) return NextResponse.json({ error: 'Missing OPENAI_API_KEY or OPENROUTER_API_KEY' }, { status: 400 });

    const form = await req.formData();
    const file = form.get('file');
    if (!file || !(file instanceof Blob)) return NextResponse.json({ error: 'No file' }, { status: 400 });

    const useOpenRouter = !!process.env.OPENROUTER_API_KEY && !process.env.OPENAI_API_KEY;
    const endpoint = useOpenRouter
      ? 'https://openrouter.ai/api/v1/audio/transcriptions'
      : 'https://api.openai.com/v1/audio/transcriptions';

    const outForm = new FormData();
    // Re-append as File with a filename
    const buf = Buffer.from(await file.arrayBuffer());
    const up = new File([buf], 'audio.webm', { type: 'audio/webm' });
    outForm.append('file', up);
    outForm.append('model', 'whisper-1');
    if (useOpenRouter) outForm.append('provider', 'openai');

    const r = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${API_KEY}` },
      body: outForm,
    });
    const j = await r.json();
    const text = j.text || j.result || j?.data?.text || '';
    return NextResponse.json({ text });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'stt failed' }, { status: 500 });
  }
}