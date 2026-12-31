import { json, isAdmin, unauthorized } from '../../_auth.js';
import { replay, modeConfig } from '../../_scoring.js';
import { loadRegistry, seatOwner, nameKey } from '../../_players.js';
import { statsFor, summarizePlayers } from '../../_tables.js';
import { isBonus } from '../../_recap.js';

// GET /api/admin/recap?year=2026: the year of all of TBT, for the admin's year recap cards (the same card set as the tournament recap).
// Admin only, read on demand (nothing polls it): one pass over the year's sessions and scoreboards.
// The standings and the point awards count the TBT modes only (MCR, HK and Riichi are scored on other scales, as on the leaderboard)
// and registered players only (guests are counted in the numbers, not ranked). Counts (tables, hands won, Zi Mo) take every mode.
const MIN_HANDS = 60;   // a rate award needs this many hands
const r2 = function (v) { return Math.round((Number(v) || 0) * 100) / 100; };
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function tilesOf(ev, i) {
  const tl = (ev.tiles && (ev.tiles[i] || ev.tiles[String(i)])) || null;
  const ok = x => Number.isInteger(x) && x >= 0 && x < 42;
  if (!tl || !Array.isArray(tl.h) || !tl.h.every(ok)) return null;
  return { h: tl.h.slice(0, 18), m: Array.isArray(tl.m) ? tl.m.slice(0, 5).filter(m => Array.isArray(m) && ok(m[1])).map(m => [String(m[0]).slice(0, 1), m[1], m[2] ? 1 : 0]) : [], w: ok(tl.w) ? tl.w : null, f: Array.isArray(tl.f) ? tl.f.filter(ok).slice(0, 8) : [] };
}

export async function onRequestGet({ request, env }) {
  if (!isAdmin(request, env)) return unauthorized();
  try {
    const year = String(new URL(request.url).searchParams.get('year') || new Date().getFullYear()).slice(0, 4);
    if (!/^\d{4}$/.test(year)) return json({ error: 'Bad year' }, 400);
    // scope: the whole recap counts one family of modes (fam:tbt, fam:mcr, ...) or one mode (mode:default); TBT modes by default
    const scope = String(new URL(request.url).searchParams.get('scope') || 'fam:tbt').slice(0, 60), FAMN = { tbt: 'TBT modes', mcr: 'MCR', hk: 'HK Classic', riichi: 'Riichi', p108: 'Poin 108', none: 'Other modes' }, OPT = {};
    const inScope = function (fam, mk) { return scope === 'all' || scope === 'fam:' + fam || scope === 'mode:' + mk; };
    // 'all': every mode together, for what adds up across scales (counts); scores and points stay out (no standings, no biggest hand)
    const days = {}; (await env.DB.prepare('SELECT id, label, date FROM days').all()).results.forEach(function (d) { if ((d.date || '').slice(0, 4) === year) days[d.id] = d; });
    const rows = (await env.DB.prepare('SELECT id, day_id, label, players, rounds, stats, updated_at FROM tables').all()).results.filter(function (t) { return days[t.day_id]; });
    const reg = await loadRegistry(env);
    const tbtScope = scope !== 'all';
    const P = {}, M = {}, guests = {}, months = {}, sessions = {}, pats = {}, big = [];
    let tables = 0, hands = 0, winds = 0, hu = 0, zimo = 0, draws = 0, ptsSum = 0, ptsN = 0, moved = 0;
    const who = function (id, nick) { return P[id] = P[id] || { id: id, name: nick, tables: 0, tbtTables: 0, net: 0, hands: 0, tbtHands: 0, won: 0, zimo: 0, dealIns: 0, firsts: 0, streak: 0, ptsSum: 0, wonTbt: 0, days: {} }; };
    for (const t of rows) {
      let game; try { game = JSON.parse(t.rounds); } catch (e) { continue; }
      if (!game || !Array.isArray(game.events) || !game.events.length) continue;
      const cfg = modeConfig(game), fam = (cfg.rs && cfg.rs.fam) || 'none', d = days[t.day_id], ym = d.date.slice(0, 7), mk = String(game.mode || 'casual');
      let stats; try { stats = await statsFor(env, t); } catch (e) { continue; }
      if (!stats || !stats.hands) continue;   // a table with no hand played counts nowhere, not even in the filter
      // the choices of the filter: every family and every mode played this year, with their tables
      const of = OPT['fam:' + fam] = OPT['fam:' + fam] || { id: 'fam:' + fam, name: FAMN[fam] || fam, fam: fam, tables: 0, modes: {} }; of.tables++;
      of.modes[mk] = of.modes[mk] || { id: 'mode:' + mk, name: (cfg.rs && (cfg.rs.short || cfg.rs.name)) || mk, tables: 0 }; of.modes[mk].tables++;
      if (!inScope(fam, mk)) continue;
      const tbt = scope !== 'all', unit = (cfg.rs && cfg.rs.unit) || 'points';
      tables++; hands += stats.hands; winds += stats.winds || 0;
      months[ym] = (months[ym] || 0) + 1;
      const S = sessions[d.id] = sessions[d.id] || { label: d.label || '', date: d.date, tables: 0, players: {} }; S.tables++;
      let stored = []; try { stored = JSON.parse(t.players || '[]'); } catch (e) { stored = []; }
      const all = summarizePlayers(stats), ids = [];
      all.forEach(function (p, seat) {
        if (p.placeholder) { ids.push(null); return; }
        const typed = String(stored[seat] || p.name || ''), o = seatOwner(reg, t.id, seat, nameKey(typed));
        S.players[o.id || ('~' + nameKey(typed))] = 1;
        if (!o.id) { guests[nameKey(typed)] = 1; ids.push(null); return; }
        const pl = reg.players.get(o.id), q = who(o.id, (pl && pl.nickname) || typed), f = (stats.facts && stats.facts[p.name]) || {};
        ids.push(q);
        q.tables++; q.hands += stats.hands; q.won += f.won || 0; q.zimo += f.zimo || 0; q.dealIns += f.dealIns || 0; q.days[d.date] = 1;
        if (p.rank === 1) q.firsts++;
        if ((f.streak || 0) > q.streak) q.streak = f.streak || 0;
        if (tbt) { q.tbtTables++; q.tbtHands += stats.hands; q.net = r2(q.net + p.netTotal); q.ptsSum += f.ptsSum || 0; q.wonTbt += f.won || 0; }
      });
      // the hands themselves: how they ended, the patterns and the biggest hands (TBT modes)
      let rp; try { rp = replay(game.events, cfg); } catch (e) { rp = null; }
      if (!rp) continue;
      rp.hands.forEach(function (h) {
        if (h.late) return;
        const ev = game.events[h.i] || {}, ws = h.winners || [];
        if (!ws.length) { if (h.kind === 'draw') draws++; return; }
        if (h.kind === 'zimo') zimo++; else if (h.kind === 'hu' || h.kind === 'double' || h.kind === 'triple') hu++;
        (h.deltas || []).forEach(function (v) { if (v > 0) moved += v; });
        ws.forEach(function (w) {
          const pv = ev.pts ? Number(ev.pts[w] != null ? ev.pts[w] : ev.pts[String(w)]) : NaN;
          if (tbt && isFinite(pv)) { ptsSum += pv; ptsN++; }
          const pk = (h.patterns || ev.patterns || {})[w] || (ev.patterns || {})[String(w)] || {}, cs = Array.isArray(pk.counted) ? pk.counted : [];
          cs.forEach(function (c) { const l = String(c && c.label || '').trim().slice(0, 50); if (l && !isBonus(l)) pats[l] = (pats[l] || 0) + 1; });
          const q = ids[w]; if (!tbt || !q || !isFinite(pv)) return;
          big.push({ name: q.name, pts: pv, gain: r2(h.deltas[w]), kind: h.kind, date: d.date, session: d.label || '', pats: cs.filter(function (c) { return c && c.label && !isBonus(c.label); }).map(function (c) { return String(c.label).slice(0, 40); }).slice(0, 4), tiles: tilesOf(ev, w) });
        });
      });
    }
    const list = Object.keys(P).map(function (k) { const q = P[k]; q.sessions = Object.keys(q.days).length; delete q.days; return q; });
    const ranked = list.filter(function (q) { return tbtScope && q.tbtTables > 0; }).sort(function (a, b) { return b.net - a.net || b.firsts - a.firsts; });
    let place = 0; ranked.forEach(function (q, i) { place = i > 0 && ranked[i - 1].net === q.net ? place : i + 1; q.place = place; });
    const rank = function (arr) { arr.sort(function (a, b) { return b.net - a.net || b.firsts - a.firsts; }); let pl = 0; arr.forEach(function (q, i) { pl = i > 0 && arr[i - 1].net === q.net ? pl : i + 1; q.place = pl; }); return arr; };
    const STAND = 32;
    const top = function (arr, key, min, low) { const a = arr.filter(function (q) { return (min ? q.hands >= min : true) && q[key] != null; }).sort(function (x, y) { return low ? x[key] - y[key] : y[key] - x[key]; }); return a.length ? a.filter(function (q) { return q[key] === a[0][key]; }) : []; };
    list.forEach(function (q) { q.rate = q.hands ? Math.round(q.won / q.hands * 1000) / 10 : null; q.dealRate = q.hands ? Math.round(q.dealIns / q.hands * 1000) / 10 : null; });
    big.sort(function (a, b) { return b.pts - a.pts || b.gain - a.gain; });
    const patList = Object.keys(pats).map(function (l) { return [l, pats[l]]; }).sort(function (a, b) { return b[1] - a[1]; });
    const sess = Object.keys(sessions).map(function (k) { const s = sessions[k]; return { label: s.label, date: s.date, tables: s.tables, players: Object.keys(s.players).length }; }).sort(function (a, b) { return b.tables - a.tables || b.players - a.players; });
    const mon = Object.keys(months).sort(function (a, b) { return months[b] - months[a]; });
    // events and bookings of the year
    let events = 0, booked = 0, tours = [];
    try {
      const ss = (await env.DB.prepare("SELECT e.id, e.title, e.type, s.start, s.mode FROM events e JOIN event_sessions s ON s.event_id = e.id WHERE e.status <> 'draft'").all()).results, EV = {};
      ss.forEach(function (x) { if (String(x.start || '').slice(0, 4) !== year) return; const mk = String(x.mode || 'casual'); let fm = 'none'; try { fm = (modeConfig({ mode: mk }).rs || {}).fam || 'none'; } catch (e) { } if (!inScope(fm, mk)) return; const e = EV[x.id] = EV[x.id] || { id: x.id, title: x.title, type: x.type, start: x.start }; if (x.start < e.start) e.start = x.start; });
      const evs = Object.keys(EV).map(function (k) { return EV[k]; });
      events = evs.length;
      if (evs.length) {
        const ids = evs.map(function (e) { return e.id; });
        for (let i = 0; i < ids.length; i += 40) { const part = ids.slice(i, i + 40); const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM booking_players bp JOIN bookings b ON b.id = bp.booking_id WHERE b.status = 'confirmed' AND (b.removed IS NULL OR b.removed = 0) AND b.event_id IN (" + part.map(function () { return '?'; }).join(',') + ')').bind(...part).first(); booked += (r && r.n) || 0; }
        // the champions of the year's finished tournaments, from their saved recap
        for (const e of evs) {
          if (e.type !== 'tour') continue;
          const tr = await env.DB.prepare('SELECT state, recap FROM tournaments WHERE event_id = ?').bind(e.id).first();
          if (!tr) continue; let st = null, rc = null; try { st = JSON.parse(tr.state); rc = tr.recap ? JSON.parse(tr.recap) : null; } catch (x) { }
          if (!st || !st.finished) continue;
          const champ = rc && rc.data && rc.data.top && rc.data.top[0];
          tours.push({ title: e.title, date: String(e.start).slice(0, 10), champ: champ ? champ.name : '' });
        }
      }
    } catch (e) { }
    const newcomers = []; reg.players.forEach(function (p) { if (String(p.createdAt || '').slice(0, 4) === year && !p.hidden) newcomers.push(p.nickname); });
    const pick = function (a, f) { return a.map(f); };
    return json({
      ok: true, year: year,
      totals: { sessions: Object.keys(sessions).length, tables: tables, hands: hands, winds: winds, hu: hu, zimo: zimo, draws: draws, moved: Math.round(moved), avgPts: ptsN ? Math.round(ptsSum / ptsN * 10) / 10 : null,
        players: list.length, guests: Object.keys(guests).length, newcomers: newcomers.length, events: events, booked: booked },
      standings: ranked.slice(0, STAND).map(function (q) { return { place: q.place, name: q.name, net: q.net, tables: q.tbtTables, firsts: q.firsts, rate: q.rate }; }),
      scope: scope, unit: (function () { const m = /^mode:(.+)$/.exec(scope); return m ? (modeConfig({ mode: m[1] }).rs || {}).unit || 'points' : scope === 'fam:riichi' ? 'han' : 'points'; })(),
      options: Object.keys(OPT).map(function (k) { const o = OPT[k]; return { id: o.id, name: o.name, tables: o.tables, modes: Object.keys(o.modes).map(function (m) { return o.modes[m]; }).sort(function (a, b) { return b.tables - a.tables; }) }; }).sort(function (a, b) { return (a.id === 'fam:tbt' ? -1 : b.id === 'fam:tbt' ? 1 : b.tables - a.tables); }),
      awards: {
        rajin: pick(top(list, 'tables'), function (q) { return { name: q.name, v: q.tables, sessions: q.sessions }; }),
        won: pick(top(list, 'won'), function (q) { return { name: q.name, v: q.won, hands: q.hands }; }),
        zimo: pick(top(list, 'zimo'), function (q) { return { name: q.name, v: q.zimo, won: q.won }; }),
        rate: pick(top(list, 'rate', MIN_HANDS), function (q) { return { name: q.name, v: q.rate, won: q.won, hands: q.hands }; }),
        wall: pick(top(list, 'dealRate', MIN_HANDS, true), function (q) { return { name: q.name, v: q.dealRate, dealIns: q.dealIns, hands: q.hands }; }),
        gen: pick(top(list, 'dealIns'), function (q) { return { name: q.name, v: q.dealIns, hands: q.hands }; }),
        streak: pick(top(list, 'streak'), function (q) { return { name: q.name, v: q.streak }; }),
        firsts: pick(top(list, 'firsts'), function (q) { return { name: q.name, v: q.firsts, tables: q.tables }; })
      },
      minHands: MIN_HANDS,
      big: big.slice(0, 8),
      patterns: { fav: patList[0] || null, rare: patList.length > 1 ? patList[patList.length - 1] : null, kinds: patList.length },
      busiest: sess[0] || null,
      month: mon.length ? { ym: mon[0], name: MON[+mon[0].slice(5, 7) - 1], tables: months[mon[0]], sessions: Object.keys(sessions).filter(function (k) { return sessions[k].date.slice(0, 7) === mon[0]; }).length } : null,
      tours: tours
    });
  } catch (err) {
    return json({ error: 'server', detail: String((err && err.message) || err).slice(0, 200) }, 500);
  }
}
