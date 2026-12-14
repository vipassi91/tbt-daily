import { isAdmin, json, unauthorized } from '../../_auth.js';
import { sessionCookies, clearCookies } from '../../_adminsession.js';

// Right password (or a valid admin session) -> a fresh 7-day session for all admin pages.
export async function onRequestPost({ request, env }) {
  if (!isAdmin(request, env)) return unauthorized();
  const res = json({ ok: true });
  for (const c of await sessionCookies(request, env)) res.headers.append('Set-Cookie', c);
  return res;
}
// Sign out: ends the session on this browser.
export async function onRequestDelete() {
  const res = json({ ok: true });
  for (const c of clearCookies()) res.headers.append('Set-Cookie', c);
  return res;
}
