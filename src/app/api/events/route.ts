import { NextRequest, NextResponse } from 'next/server';


const WEBHOOK = process.env.LOG_WEBHOOK_URL; // optional


export async function POST(req: NextRequest){
const evt = await req.json();
console.log('[event]', JSON.stringify(evt));
if (WEBHOOK) {
try {
await fetch(WEBHOOK, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(evt) });
} catch (e){
console.warn('Failed forwarding event', e);
}
}
return NextResponse.json({ ok: true });
}
