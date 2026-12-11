import { json } from '../../_auth.js';
import { screenOf } from '../../_tour.js';

// The tournament screen for the TV, read only, by the long link the admin or a host gives out. The page asks every few seconds.
export async function onRequestGet({ request, env, params }) {
  try { const r = await screenOf(env, params.token, new URL(request.url).searchParams.get('part')); return json(r.error ? { error: r.error } : r, r.error ? (r.status || 400) : 200); }
  catch (err) { return json({ error: 'Something went wrong. Please try again.' }, 500); }
}
