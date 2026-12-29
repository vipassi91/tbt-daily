import { isAdmin, json, unauthorized } from '../../../_auth.js';
import { getTour, saveTour, makeTables, tableResults, newScreen, newControl, clearTour, saveSponsors, timerFor, tourStats, tileTour } from '../../../_tour.js';

// The tournament of one event, for the admin. GET: everything the page needs. POST { action: save | tables | results | screen | clear }
export async function onRequestGet({ request, env, params }) {
  if (!isAdmin(request, env)) return unauthorized();
  try { const r = await getTour(env, { admin: true }, params.id, new URL(request.url).searchParams.get('part')); return json(r.error ? { error: r.error } : r, r.error ? (r.status || 400) : 200); }
  catch (err) { return json({ error: 'Something went wrong. Please try again.' }, 500); }
}
export async function onRequestPost({ request, env, params }) {
  if (!isAdmin(request, env)) return unauthorized();
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Invalid data' }, 400); }
  try { const r = await act(env, { admin: true }, params.id, b); return json(r.error ? r : r, r.error ? (r.status || 400) : 200); }
  catch (err) { return json({ error: 'Something went wrong. Please try again.' }, 500); }
}
async function act(env, actor, id, b) {
  const a = b && b.action;
  if (a === 'save') return saveTour(env, actor, id, b);
  if (a === 'tables') return makeTables(env, actor, id, b);
  if (a === 'results') return tableResults(env, actor, id, b.key);
  if (a === 'screen') return newScreen(env, actor, id);
  if (a === 'control') return newControl(env, actor, id);
  if (a === 'clear') return clearTour(env, actor, id);
  if (a === 'sponsors') return saveSponsors(env, actor, id, b);
  if (a === 'timer') return timerFor(env, actor, id, b);
  if (a === 'stats') return tourStats(env, actor, id);
  if (a === 'tile') return tileTour(env, actor, id, b);
  return { error: 'Unknown action', status: 400 };
}
