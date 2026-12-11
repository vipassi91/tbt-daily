import { json } from '../../_auth.js';
import { seatLookup } from '../../_tour.js';

// "Meja saya" without an event: the tournament being played now. /api/meja?q=<name>
export async function onRequestGet({ request, env }) {
  try {
    const u = new URL(request.url);
    const r = await seatLookup(env, u.searchParams.get('e') || 'now', (u.searchParams.get('q') || '').slice(0, 60));
    return json(r.error ? { error: r.error } : r, r.error ? (r.status || 400) : 200);
  } catch (err) { return json({ error: 'Something went wrong. Please try again.' }, 500); }
}
