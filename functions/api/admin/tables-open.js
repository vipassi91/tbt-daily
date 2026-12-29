import { isAdmin, json, unauthorized } from '../../_auth.js';
import { statsFor, summarizePlayers } from '../../_tables.js';

// GET /api/admin/tables-open?days=30: admin only. The tables that still need a look:
//  - "open": hands were recorded but the table was never saved as final (locked)
//  - "unused": no hand was ever recorded
// Only sessions dated in the last `days` days (0 = all). Locked tables are left out.
export async function onRequestGet({ request, env }) {
  if (!isAdmin(request, env)) return unauthorized();
  try {
    const days = Math.max(0, Math.min(3650, parseInt(new URL(request.url).searchParams.get('days') || '30', 10) || 0));
    const since = days ? new Date(Date.now() - days * 86400000 + 7 * 3600000).toISOString().slice(0, 10) : '0000-00-00';
    const { results } = await env.DB.prepare(
      'SELECT t.id, t.code, t.view_code, t.label, t.players, t.rounds, t.stats, t.created_at, t.updated_at, d.id AS day_id, d.label AS day_label, d.date AS day_date FROM tables t JOIN days d ON d.id = t.day_id WHERE d.date >= ? ORDER BY d.date DESC, t.created_at ASC'
    ).bind(since).all();
    // who made each table (hosts), and which tables belong to a tournament
    const nick = {}, by = {}, tour = {};
    try { (await env.DB.prepare('SELECT id, nickname FROM registry').all()).results.forEach(function (x) { nick[x.id] = x.nickname; }); } catch (e) { }
    try { (await env.DB.prepare('SELECT t.id, t.created_by FROM tables t JOIN days d ON d.id = t.day_id WHERE d.date >= ? AND t.created_by IS NOT NULL').bind(since).all()).results.forEach(function (x) { by[x.id] = nick[x.created_by] || null; }); } catch (e) { }
    try { (await env.DB.prepare('SELECT x.table_id, e.title FROM tour_tables x JOIN events e ON e.id = (CASE WHEN instr(x.event_id, \'~\') > 0 THEN substr(x.event_id, 1, instr(x.event_id, \'~\') - 1) ELSE x.event_id END)').all()).results.forEach(function (x) { tour[x.table_id] = x.title; }); } catch (e) { }
    const open = [], unused = [];
    for (const t of results) {
      const stats = await statsFor(env, t);
      if (stats.locked) continue;
      const item = {
        code: t.code, viewCode: t.view_code, label: t.label, dayId: t.day_id, dayLabel: t.day_label, date: t.day_date,
        createdAt: t.created_at, updatedAt: t.updated_at, createdBy: by[t.id] || null, tournament: tour[t.id] || null,
        mode: stats.mode || 'casual', events: stats.events, progress: stats.progress,
        players: summarizePlayers(stats).filter(function (p) { return !p.placeholder; }).map(function (p) { return p.name; }),
      };
      (stats.events ? open : unused).push(item);
    }
    return json({ days: days, open: open, unused: unused });
  } catch (err) {
    return json({ error: String(err) }, 500);
  }
}
