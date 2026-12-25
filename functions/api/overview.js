import { json, isAdmin } from '../_auth.js';
import { statsFor, summarizePlayers } from '../_tables.js';
import { loadRegistry, applyRegistry, playerPage } from '../_players.js';

// GET /api/overview: everything the public leaderboard needs, from stored results.
// Never includes edit codes.
// Everyone who watches the leaderboard asks for the same answer every 30 seconds, so the answer is kept at
// Cloudflare for 30 seconds and shared. The database is read once per half minute however many people watch.
// X-Cache says HIT or MISS, which is how to check that it works. If the cache is not available the answer is
// simply built every time, as before.
const FRESH_SECONDS = 30;
export async function onRequestGet(context) {
  const { request, env } = context;
  // /api/overview?player=<id> is one player's own page (see playerPage): never taken from, or put into, the shared cache below
  const asked = new URL(request.url).searchParams.get('player');
  if (asked !== null) return playerPage(env, asked, isAdmin(request, env));
  let cache = null;
  try { cache = typeof caches !== 'undefined' ? caches.default : null; } catch (e) { cache = null; }
  const sp = new URL(request.url).searchParams, origin = new URL(request.url).origin;
  // /api/overview?home=1 is the home page's smaller answer: only the sessions of this month and the latest few (kept apart in the cache)
  const home = sp.get('home') === '1';
  // /api/overview?from=YYYY-MM-DD&to=YYYY-MM-DD (and &day=<session id>) is the leaderboard's answer for one period:
  // the players of the tables in that period (and that session) only. Every other played table comes without its players,
  // so the page still knows which months and modes have games. ?from and ?to missing means everything, as before.
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const from = sp.get('from'), to = sp.get('to'), day = (sp.get('day') || '').slice(0, 80);
  const ranged = !home && D.test(from || '') && D.test(to || '') && from <= to;
  const fullKey = new Request(origin + '/api/overview' + (home ? '?home=1' : ''));
  let res;
  if (!ranged) res = await cached(context, cache, fullKey, function () { return build(env, home); });
  else {
    const key = new Request(origin + '/api/overview?from=' + from + '&to=' + to + (day ? '&day=' + encodeURIComponent(day) : ''));
    res = await cached(context, cache, key, async function () {
      const full = await cached(context, cache, fullKey, function () { return build(env, false); });
      if (full.status !== 200) return full;
      const o = await full.json();
      return json(trim(o, from, to, day));
    });
  }
  return res;
}

// the answer from the cache when it is there (X-Cache: HIT), otherwise made and kept for FRESH_SECONDS (X-Cache: MISS)
async function cached(context, cache, key, make) {
  if (cache) {
    try {
      const hit = await cache.match(key);
      if (hit) { const r = new Response(hit.body, hit); r.headers.set('X-Cache', 'HIT'); return r; }
    } catch (e) { /* fall through and build it */ }
  }
  const built = await make();
  if (!built.ok) return built;                      // an error is never kept
  const body = await built.text();
  const out = new Response(body, { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, s-maxage=' + FRESH_SECONDS, 'X-Content-Type-Options': 'nosniff' } });
  if (cache) {
    try {
      const put = cache.put(key, out.clone());
      if (context.waitUntil) context.waitUntil(put); else await put;
    } catch (e) { /* not cached this time */ }
  }
  out.headers.set('X-Cache', 'MISS');
  return out;
}

// one period of the full answer: all days, the tables of the period (and of one session) in full,
// and the other played tables as {id, day_id, mode, events, lite} only
function trim(o, from, to, day) {
  const inR = {};
  (o.days || []).forEach(function (d) { const ds = String(d.date || '').slice(0, 10); if ((ds >= from && ds <= to) || (day && d.id === day)) inR[d.id] = true; });
  const tables = [];
  (o.tables || []).forEach(function (t) {
    if (inR[t.day_id]) tables.push(t);
    else if (t.events > 0) tables.push({ id: t.id, day_id: t.day_id, mode: t.mode, events: t.events, lite: 1 });
  });
  const out = { days: o.days, tables: tables, range: { from: from, to: to, day: day || null } };
  if (o.skipped) out.skipped = o.skipped;
  return out;
}

async function build(env, home) {
  try {
    const dayRes = await env.DB.prepare('SELECT id, label, date FROM days ORDER BY date DESC, created_at DESC').all();
    const tblRes = await env.DB.prepare('SELECT id, day_id, label, view_code, players, stats, updated_at FROM tables ORDER BY created_at ASC').all();
    if (home) {
      // the home page shows this month's leaderboard (and its numbers) and the latest sessions: the days of this month
      // (Surabaya time, a day early and late so the month edges are safe) and the 5 latest days with a table (the latest sessions list) are enough
      const wib = new Date(Date.now() + 7 * 3600e3), month = wib.toISOString().slice(0, 7);
      const prev = new Date(wib.getTime() - 24 * 3600e3).toISOString().slice(0, 7);
      const withTables = {}; tblRes.results.forEach(function (t) { withTables[t.day_id] = true; });
      const keep = {}; let latest = 0;
      dayRes.results.forEach(function (d) {
        const m = String(d.date || '').slice(0, 7);
        if (m === month || m === prev) keep[d.id] = true;
        if (withTables[d.id] && latest < 5) { keep[d.id] = true; latest++; }
      });
      dayRes.results = dayRes.results.filter(function (d) { return keep[d.id]; });
      tblRes.results = tblRes.results.filter(function (t) { return keep[t.day_id]; });
    }
    const reg = await loadRegistry(env);   // admin decisions about who is who; empty until the registry is enabled
    const tables = [];
    const budget = { left: 12 };   // see statsFor: old statistics are renewed a dozen tables per request
    let skipped = 0;
    for (const t of tblRes.results) {
      try {   // one table whose saved data is damaged is left out; it must not take the whole leaderboard down
        const stats = await statsFor(env, t, budget);
        tables.push({
          id: t.id, day_id: t.day_id, label: t.label, view_code: t.view_code,
          events: stats.events, hands: stats.hands, winds: stats.winds, progress: stats.progress, mode: stats.mode || 'casual', locked: !!stats.locked, rules: stats.rules || null,
          updatedAt: t.updated_at, players: applyRegistry(reg, summarizePlayers(stats), t.id),
        });
      } catch (e) { skipped++; }
    }
    return json(skipped ? { days: dayRes.results, tables: tables, skipped: skipped } : { days: dayRes.results, tables: tables });
  } catch (err) {
    return json({ error: String(err) }, 500);
  }
}
