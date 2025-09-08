export function getSessionId(): string {
try {
const KEY = 'mirrormind.sid';
let sid = localStorage.getItem(KEY);
if (!sid) {
sid = crypto.randomUUID();
localStorage.setItem(KEY, sid);
}
return sid;
} catch {
return 'anon';
}
}
