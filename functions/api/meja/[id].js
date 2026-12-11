import { json } from '../../_auth.js';
import { seatLookup } from '../../_tour.js';

// "Meja saya": /api/meja/<event id>?q=<name>. Public: a player finds their table and seat for each round.
export async function onRequestGet({ request, env, params }) {
  try {
    const q = new URL(request.url).searchParams.get('q') || '';
    const r = await seatLookup(env, params.id, q.slice(0, 60));
    return json(r.error ? { error: r.error } : r, r.error ? (r.status || 400) : 200);
  } catch (err) { return json({ error: 'Something went wrong. Please try again.' }, 500); }
}
