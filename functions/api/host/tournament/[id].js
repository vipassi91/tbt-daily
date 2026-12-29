import { respond, requireHost } from '../../../_hostauth.js';
import { getTour, saveTour, makeTables, tableResults, newScreen, newControl, clearTour, saveSponsors, timerFor, tourStats, tileTour } from '../../../_tour.js';

// The tournament of one event, for its hosts (host login; only the events they were made host of). Same as the admin's.
export async function onRequestGet({ request, env, params }) {
  try {
    const g = await requireHost(request, env); if (g.res) return g.res;
    const r = await getTour(env, { host: g.host }, params.id, new URL(request.url).searchParams.get('part'));
    return respond(r.error ? { error: r.error } : r, r.error ? (r.status || 400) : 200);
  } catch (err) { return respond({ error: 'Something went wrong. Please try again.' }, 500); }
}
export async function onRequestPost({ request, env, params }) {
  let b; try { b = await request.json(); } catch (e) { return respond({ error: 'Invalid data' }, 400); }
  try {
    const g = await requireHost(request, env); if (g.res) return g.res;
    const r = await act(env, { host: g.host }, params.id, b);
    return respond(r, r.error ? (r.status || 400) : 200);
  } catch (err) { return respond({ error: 'Something went wrong. Please try again.' }, 500); }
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
