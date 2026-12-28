import { json, isAdmin, unauthorized } from '../../_auth.js';
import { replay, modeConfig, T } from '../../_scoring.js';
import { loadRegistry, seatOwner, nameKey } from '../../_players.js';
import { isBonus } from '../../_recap.js';

// GET /api/admin/stats?year=2026 (or all): the numbers behind each ruleset, to review how its points play out.
// Admin only. Every scoreboard of the period is replayed with the rules it was played under, and the answer is grouped
// per sub-mode and ruleset version ("mode|v"), in parts the page can add up (so it can show one version or all of them).
// Read on demand only (nothing polls it): one pass over the days and the scoreboards.
export async function onRequestGet({ request, env }) {
  if (!isAdmin(request, env)) return unauthorized();
  try {
    const year = (new URL(request.url).searchParams.get('year') || 'all').slice(0, 4);
    const days = {}; (await env.DB.prepare('SELECT id, date FROM days').all()).results.forEach(function (d) { days[d.id] = d.date || ''; });
    const rows = (await env.DB.prepare('SELECT id, day_id, rounds, players FROM tables').all()).results;
    const reg = await loadRegistry(env);
    const G = {}, years = {}, gnames = {};   // gnames: a guest's name as typed
    const r2 = function (v) { return Math.round(v * 100) / 100; };
    for (const t of rows) {
      const date = days[t.day_id] || ''; if (date) years[date.slice(0, 4)] = 1;
      if (year !== 'all' && date.slice(0, 4) !== year) continue;
      let game; try { game = JSON.parse(t.rounds); } catch (e) { continue; }
      if (!game || !Array.isArray(game.events) || !game.events.length) continue;
      let stored = []; try { stored = JSON.parse(t.players || '[]'); } catch (e) { stored = []; }
      const cfg = modeConfig(game), rs = cfg.rs || {}, mode = game.mode || 'casual', v = rs.v || 1, key = mode + '|' + v;
      let rp; try { rp = replay(game.events, cfg); } catch (e) { continue; }
      const div = rs.pay === 'riichi' ? 1000 : 1;
      const g = G[key] = G[key] || { mode: mode, v: v, name: rs.name || mode, short: rs.short || '', fam: rs.fam || '', unit: rs.unit || 'points', min: cfg.minPoint, limit: rs.limit || 0,
        tables: 0, hands: 0, rounds: 0, kinds: {}, dealerHands: 0, dealerWins: 0, otherWins: 0, streaks: {}, pts: [], ptsHu: [], ptsZimo: [], gains: [], dealIn: [], zimoPay: [],
        pats: {}, perHand: {}, combos: {}, tbl: [], players: {} };
      const hands = rp.hands.filter(function (h) { return !h.late; });
      if (!hands.length) continue;
      g.tables++;
      // who sat where: the registered player, or the name as typed (a guest)
      const who = [0, 1, 2, 3].map(function (i) { const nm = String((game.names || [])[i] || '').trim(); if (!nm || /^shadow \d+$/i.test(nm)) return null; gnames['~' + nameKey(nm)] = gnames['~' + nameKey(nm)] || nm; const k = nameKey(String(stored[i] && stored[i].name || stored[i] || nm)); const o = seatOwner(reg, t.id, i, k); return o.id || ('~' + nameKey(nm)); });
      const tot = [0, 0, 0, 0], won = [0, 0, 0, 0], winds = {};
      let run = 0, lastDealer = null, lastWind = null, firstLeader = null, firstWind = null;
      hands.forEach(function (h) {
        g.hands++; winds[h.wind] = 1;
        if (firstWind === null) firstWind = h.wind;
        const ev = game.events[h.i] || {}, ws = h.winners || [], zm = h.kind === 'zimo';
        const k = ws.length >= 3 ? 'triple' : ws.length === 2 ? 'double' : (h.kind || 'other'); g.kinds[k] = (g.kinds[k] || 0) + 1;
        const D = [0, 1, 2, 3].map(function (i) { return r2((Number(h.deltas && h.deltas[i]) || 0) / div); });
        D.forEach(function (d, i) { tot[i] += d; });
        // the dealer: their wins against everyone else's, and how long one dealer keeps the deal
        if (Number.isInteger(h.dealer)) {
          g.dealerHands++; if (ws.indexOf(h.dealer) >= 0) g.dealerWins++; g.otherWins += ws.filter(function (w) { return w !== h.dealer; }).length;
          if (h.dealer === lastDealer && h.wind === lastWind) run++; else { if (run) g.streaks[run] = (g.streaks[run] || 0) + 1; run = 1; }
          lastDealer = h.dealer; lastWind = h.wind;
        }
        if (h.wind !== firstWind && firstLeader === null) { const m = Math.max.apply(null, tot.map(function (v, i) { return v - D[i]; })); firstLeader = [0, 1, 2, 3].filter(function (i) { return tot[i] - D[i] === m; }); }
        const pats = h.patterns || ev.patterns || {};
        ws.forEach(function (i) {
          won[i]++;
          let pv = ev.pts ? Number(ev.pts[i] != null ? ev.pts[i] : ev.pts[String(i)]) : NaN;
          if (!isFinite(pv) && ev.hf && isFinite(+ev.hf.han)) pv = +ev.hf.han;   // Riichi: the han
          if (isFinite(pv)) { g.pts.push(pv); (zm ? g.ptsZimo : g.ptsHu).push(pv); }
          g.gains.push(D[i]);
          const pk = pats[i] || pats[String(i)] || {}, cs = (Array.isArray(pk.counted) ? pk.counted : []).map(function (c) { return { l: String(c && c.label || '').slice(0, 50), p: +(c && c.p) || 0 }; }).filter(function (c) { return c.l; });
          const core = cs.filter(function (c) { return !isBonus(c.l); });
          if (cs.length) { g.perHand[core.length] = (g.perHand[core.length] || 0) + 1; const ck = core.map(function (c) { return c.l; }).sort().join(' + ') || '(bonus only)'; g.combos[ck] = (g.combos[ck] || 0) + 1; }
          cs.forEach(function (c) { const o = g.pats[c.l] = g.pats[c.l] || { n: 0, p: 0, hp: 0, hn: 0, b: isBonus(c.l) ? 1 : 0 }; o.n++; o.p += c.p; if (isFinite(pv)) { o.hp += pv; o.hn++; } });
          const id = who[i]; if (id) { const P = g.players[id] = g.players[id] || { h: 0, w: 0, d: 0, net: 0, pt: 0, ptn: 0, t: 0 }; P.w++; if (isFinite(pv)) { P.pt += pv; P.ptn++; } }
        });
        // what a deal-in costs, and what each player pays on a Zi Mo
        if (!zm && ws.length && Number.isInteger(h.disc) && ws.indexOf(h.disc) < 0) { g.dealIn.push(-D[h.disc]); const id = who[h.disc]; if (id) { const P = g.players[id] = g.players[id] || { h: 0, w: 0, d: 0, net: 0, pt: 0, ptn: 0, t: 0 }; P.d++; } }
        if (zm && ws.length === 1) [0, 1, 2, 3].forEach(function (i) { if (i !== ws[0] && D[i] < 0) g.zimoPay.push(-D[i]); });
        [0, 1, 2, 3].forEach(function (i) { const id = who[i]; if (!id) return; const P = g.players[id] = g.players[id] || { h: 0, w: 0, d: 0, net: 0, pt: 0, ptn: 0, t: 0 }; P.h++; });
      });
      if (run) g.streaks[run] = (g.streaks[run] || 0) + 1;
      g.rounds += Object.keys(winds).length;
      [0, 1, 2, 3].forEach(function (i) { const id = who[i]; if (!id) return; const P = g.players[id]; if (P) { P.net = r2(P.net + tot[i]); P.t++; } });
      // the table at the end: the spread between first and last, who won most hands, and whether the early leader held on
      const seats = [0, 1, 2, 3].filter(function (i) { return who[i]; });
      if (seats.length === 4 && hands.length >= 8) {
        const order = seats.slice().sort(function (a, b) { return tot[b] - tot[a]; }), top = order[0];
        const mostWins = Math.max.apply(null, won), bigTop = Math.max.apply(null, hands.map(function (h) { return (h.winners || []).indexOf(top) >= 0 ? (Number(h.deltas[top]) || 0) / div : 0; }));
        g.tbl.push([r2(tot[order[0]]), r2(tot[order[1]]), r2(tot[order[2]]), r2(tot[order[3]]), won[top] === mostWins ? 1 : 0, firstLeader ? (firstLeader.indexOf(top) >= 0 ? 1 : 0) : -1, tot[top] > 0 ? r2(bigTop / tot[top]) : -1, hands.length]);
      }
    }
    // the ruleset's own patterns, to list the ones never made
    const lists = {};
    Object.keys(G).forEach(function (k) { const g = G[k]; try { const rs = T.version(g.mode, g.v) || {}; lists[k] = (rs.patterns || []).map(function (p) { return p && (p.n || p.name || p.label); }).filter(Boolean); } catch (e) { lists[k] = []; } });
    // the nicknames of the registered players who appear (admin only, so the page can name them)
    const names = {}; Object.keys(G).forEach(function (k) { Object.keys(G[k].players).forEach(function (id) { const p = reg.players && reg.players.get(id); if (p) names[id] = p.nickname; else if (gnames[id]) names[id] = gnames[id]; }); });
    return json({ year: year, years: Object.keys(years).sort().reverse(), groups: G, lists: lists, names: names, at: new Date().toISOString() });
  } catch (err) {
    return json({ error: 'The stats could not be made: ' + String(err && err.message || err) }, 500);
  }
}
