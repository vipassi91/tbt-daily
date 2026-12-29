import { json } from '../../_auth.js';
import { ensureEventTables, expireNow, loadEvents, goingOf, publicEvent, waitingBySession, teamsOf } from '../../_events.js';
import { recapFor } from '../../_recap.js';

// GET /api/events/:id : one published event, its sessions, and who is coming (when the admin shows it). Public.
export async function onRequestGet({ env, params, request }) {
  try {
    await ensureEventTables(env);
    await expireNow(env);
    const e = (await loadEvents(env, "id = ? AND status = 'published'", [String(params.id)]))[0];
    if (!e) return json({ error: 'This event was not found.' }, 404);
    const out = publicEvent(e, Date.now());
    if (e.showGoing) out.going = await goingOf(env, e.id);
    if (e.teamSize && e.showGoing) out.teams = await teamsOf(env, e.id);   // a team event: the teams of each location
    const w = await waitingBySession(env, e.id);
    out.sessions.forEach(function (s) { s.waiting = w[s.id] || 0; });
    // a finished tournament: its recap (top 4 and the award cards)
    const why = {};
    try { const rc = await recapFor(env, e.id, why); if (rc) out.recap = rc; } catch (err) { why.reason = 'error: ' + (err && err.message); }
    if (!out.recap && e.type === 'tour' && new URL(request.url).searchParams.has('why')) out.recapWhy = why.reason || 'unknown';   // for checking why a tournament has no recap
    return json(out);
  } catch (err) {
    return json({ error: 'Can’t load this event right now.' }, 500);
  }
}
