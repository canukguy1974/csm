import type { EventPayload } from './types';


const ENDPOINT = '/api/events';


export async function logEvent(evt: EventPayload) {
const body = {
...evt,
timestamp: evt.timestamp || new Date().toISOString(),
};
try {
await fetch(ENDPOINT, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify(body),
keepalive: true,
});
} catch (e) {
// Non-fatal in demo
console.warn('logEvent failed', e);
}
}
