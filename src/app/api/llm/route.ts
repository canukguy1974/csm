import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest){
  const body = await req.json();
  const messages = body?.messages || [];
  const sys = { role: 'system', content: 'You are MirrorMind, a polite, concise assistant for a banking demo.' };
  const chat = [sys, ...messages];

  try {
    const OPENROUTER = process.env.OPENROUTER_API_KEY;
    const OPENAI = process.env.OPENAI_API_KEY;

    let text = '';
    if (OPENROUTER){
      const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${OPENROUTER}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini', messages: chat, max_tokens: 300 })
      });
      const j = await r.json();
      text = j.choices?.[0]?.message?.content || '';
    } else if (OPENAI){
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method:'POST', headers:{ 'Authorization': `Bearer ${OPENAI}`, 'Content-Type':'application/json' },
        body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini', messages: chat, max_tokens: 300 })
      });
      const j = await r.json();
      text = j.choices?.[0]?.message?.content || '';
    } else {
      text = 'LLM key not configured. Set OPENROUTER_API_KEY or OPENAI_API_KEY.';
    }
    return NextResponse.json({ text });
  } catch (e:any){
    return NextResponse.json({ error: e?.message || 'LLM failed' }, { status: 500 });
  }
}
