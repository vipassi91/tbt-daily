// One admin login for every admin page: after the password is accepted once, the browser keeps a signed cookie
// (HttpOnly, only sent to /api) for 7 days. Pages then send the word __session__ instead of the password,
// and the /api middleware swaps it for the real password when the cookie is valid.
export const SESSION_WORD = '__session__';
const COOKIE = 'tbt_admin', MARK = 'tbt_admin_on', DAYS = 7;
const enc = new TextEncoder();
async function sign(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode('tbt-admin-session|' + secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
}
function readCookie(request, name) {
  const h = request.headers.get('cookie') || '';
  for (const part of h.split(';')) { const i = part.indexOf('='); if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim(); }
  return '';
}
function same(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
export async function validSession(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const v = readCookie(request, COOKIE); const dot = v.indexOf('.');
  if (dot < 1) return false;
  const exp = Number(v.slice(0, dot)); if (!exp || exp < Date.now()) return false;
  return same(v.slice(dot + 1), await sign(env.ADMIN_PASSWORD, 'admin|' + exp));
}
export async function sessionCookies(request, env) {
  const exp = Date.now() + DAYS * 864e5, age = DAYS * 86400;
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return [
    `${COOKIE}=${exp}.${await sign(env.ADMIN_PASSWORD, 'admin|' + exp)}; Path=/api; Max-Age=${age}; HttpOnly; SameSite=Strict${secure}`,
    `${MARK}=1; Path=/; Max-Age=${age}; SameSite=Strict${secure}`
  ];
}
export function clearCookies() {
  return [`${COOKIE}=; Path=/api; Max-Age=0; HttpOnly; SameSite=Strict`, `${MARK}=; Path=/; Max-Age=0; SameSite=Strict`];
}
