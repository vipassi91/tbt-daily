import './_tourlib.js';
import { replay, modeConfig } from './_scoring.js';

// The recap of a finished tournament, for its public event page: the final top 4 and a set of award cards
// (biggest hand, rarest pattern, most Zi Mo, most hands won, best win rate, the Iron Wall, the best and the hardest session,
// the best comeback, always in the plus, the hottest table, the most generous). Made from the saved tournament (its rounds and
// standings) and from every scoreboard of the current draw (the hands). Kept beside the tournament and made again when it changed
// or after 10 minutes (a scoreboard can still be corrected after the last round).
const TT = globalThis.TBTTOUR;
const KEEP_MS = 10 * 60 * 1000;
let recapCol = false;   // the cache column is added once per server instance

function nkey(v) { return String(v == null ? '' : v).trim().replace(/\s+/g, ' ').toLowerCase(); }
function r2(v) { return Math.round((Number(v) || 0) * 100) / 100; }
function tilesOf(ev, i) {
  const t = ev.tiles && (ev.tiles[i] || ev.tiles[String(i)]);
  if (!t || !Array.isArray(t.h)) return null;
  const n = function (x) { x = Number(x); return Number.isInteger(x) && x >= 0 && x < 42 ? x : null; };
  return { h: t.h.map(n).filter(function (x) { return x !== null; }).slice(0, 18), m: (Array.isArray(t.m) ? t.m : []).slice(0, 5).map(function (m) { return [String(m && m[0] || '').slice(0, 1), n(m && m[1]), m && m[2] ? 1 : 0]; }).filter(function (m) { return m[1] !== null; }), w: n(t.w), f: (Array.isArray(t.f) ? t.f : []).map(n).filter(function (x) { return x !== null; }).slice(0, 8) };
}

// the helper's Stats tab: the same numbers at any time once the tournament started (not cached)
export async function statsFor(env, eventId) {
  const row = await env.DB.prepare('SELECT state FROM tournaments WHERE event_id = ?').bind(String(eventId)).first();
  if (!row) return { error: 'There is no tournament yet.', status: 404 };
  let st = null; try { st = JSON.parse(row.state); } catch (e) { st = null; }
  if (!st || !st.started || !Array.isArray(st.rounds) || !st.rounds.some(function (r) { return r.done; })) return { ok: true, empty: true };
  return { ok: true, stats: await build(env, eventId, st, true), finished: !!st.finished };
}
// why (optional): an object that gets the reason when there is no recap (for /api/events/:id?why=1)
export async function recapFor(env, eventId, why) {
  const no = function (r) { if (why) why.reason = r; return null; };
  let row = null;
  if (!recapCol) { try { await env.DB.prepare('ALTER TABLE tournaments ADD COLUMN recap TEXT').run(); } catch (e) { } recapCol = true; }
  try { row = await env.DB.prepare('SELECT * FROM tournaments WHERE event_id = ?').bind(String(eventId)).first(); } catch (e) { return no('read: ' + (e && e.message)); }
  if (!row) return no('no tournament for this event');
  let st = null; try { st = JSON.parse(row.state); } catch (e) { return no('state unreadable'); }
  if (!st || !st.started || !Array.isArray(st.rounds) || !st.rounds.length) return no('not started');
  if (!st.finished) return no('not finished (' + st.rounds.length + ' rounds, last ' + (st.rounds[st.rounds.length - 1].done ? 'done' : 'open') + ')');   // only once the helper marks the tournament finished
  try { const c = row.recap ? JSON.parse(row.recap) : null; if (c && c.v === row.version && Date.now() - c.at < KEEP_MS) return c.data; } catch (e) { }
  let data;
  try { data = await build(env, eventId, st); } catch (e) { return no('build: ' + (e && e.message) + ' ' + String(e && e.stack || '').split('\n').slice(1, 3).join(' | ')); }
  try { await env.DB.prepare('UPDATE tournaments SET recap = ? WHERE event_id = ?').bind(JSON.stringify({ v: row.version, at: Date.now(), data: data }), String(eventId)).run(); } catch (e) { }
  return data;
}

async function build(env, eventId, st, full) {
  const players = (st.players || []).filter(function (p) { return p && p.id != null; });
  const NAME = {}; players.forEach(function (p) { NAME[p.id] = String(p.name || ''); });
  const byKey = {}; players.forEach(function (p) { const k = nkey(p.name); if (k) (byKey[k] = byKey[k] || []).push(String(p.id)); });
  const name = function (id) { return NAME[id] || ''; };
  const real = players.map(function (p) { return p.id; }).filter(function (id) { return !TT.isShadow(id); });
  const rounds = st.rounds, last = rounds[rounds.length - 1];
  const label = function (i) { return 'Round ' + (i + 1); };
  // ---- the final standings, as the TV shows them ----
  const qual = rounds.filter(function (r) { return r.stage === 'qual'; });
  let list;
  if (last.stage === 'qual') list = TT.standings(real, qual, st.score);
  else if (last.stage === 'stage2' && st.stage2) list = TT.standings(st.stage2, (st.fmt && st.fmt.carry ? qual : []).concat(rounds.filter(function (r) { return r.stage === 'stage2'; })), st.score);
  else { const ids = []; last.tables.forEach(function (t) { t.forEach(function (p) { if (!TT.isShadow(p)) ids.push(p); }); }); list = TT.standings(ids, [last], st.score); }
  list = list.filter(function (x) { return x.played; });
  const shown = []; list.forEach(function (x, k) { const pv = list[k - 1]; shown.push(pv && pv.rank === x.rank ? shown[k - 1] : k + 1); x.shown = shown[k]; });
  const by = (st.score && st.score.by) || 'total', val = function (x) { return by === 'tp' ? x.tp : by === 'place' ? x.place : x.total; }, unit = by === 'tp' ? 'TP' : by === 'place' ? 'Pts' : 'Total';
  const top = list.map(function (x) { return { place: x.shown, name: name(x.id), value: r2(val(x)), net: r2(x.total), played: x.played, firsts: Math.round(x.firsts * 10) / 10, wr: x.handData ? Math.round(x.winRate) : null }; });
  const finalPlace = {}; list.forEach(function (x) { finalPlace[x.id] = x.shown; });

  // ---- the sessions: each player's score in each round ----
  const sess = [];   // {id, i, v}
  rounds.forEach(function (r, i) { if (!r.done) return; r.tables.forEach(function (t) { t.forEach(function (p) { if (TT.isShadow(p)) return; const v = r.scores && r.scores[p]; if (v == null || v === '') return; sess.push({ id: p, i: i, v: +v || 0 }); }); }); });

  // each player's place at their table in each round (1 = the top score of the table)
  const places = {};
  rounds.forEach(function (r) { if (!r.done) return; r.tables.forEach(function (t) { const sc = t.map(function (p) { return +(r.scores && r.scores[p]) || 0; }); t.forEach(function (p, i) { if (TT.isShadow(p) || r.scores == null || r.scores[p] == null || r.scores[p] === '') return; (places[p] = places[p] || []).push(1 + sc.filter(function (v) { return v > sc[i]; }).length); }); }); });

  // ---- the hands, from the scoreboards of this draw ----
  const H = {};   // per player: hands won (hu from a discard, zi mo), deal-ins, hands played
  const get = function (id) { return H[id] = H[id] || { won: 0, hu: 0, zimo: 0, dealt: 0, hands: 0, fl: 0, flw: 0, big: 0, bestD: null, bestPt: null }; };
  const seq = {};   // per player, every hand they played: [round, hand, won, dealt], for the streaks
  const pat = {};   // pattern → how often it was made
  // the best of each kind, all of them when tied: [item, ...] (best keeps those with the highest v)
  const bigL = [], ptsL = [], ouchL = [], pingL = [], hotL = [];
  const best = function (L, o, v) { if (!L.length || v > L[0]._v + 1e-9) { L.length = 0; o._v = v; L.push(o); } else if (Math.abs(v - L[0]._v) <= 1e-9) { o._v = v; L.push(o); } };
  const bigP = {};   // the big hands (a pattern of 8 points or more): label → { n, p, who: { id: times } }
  const T = { hands: 0, hu: 0, zimo: 0, draws: 0, moved: 0, ptSum: 0, ptN: 0, tables: 0 };
  const at = function (ri, ti) { return label(ri) + ' · Table ' + (ti + 1); };
  try {
    const q = await env.DB.prepare('SELECT x.rkey, x.ti, x.seats, t.rounds FROM tour_tables x JOIN tables t ON t.id = x.table_id WHERE x.event_id = ?').bind(String(eventId)).all();
    const pre = 'r' + (st.seed || 0) + '-';
    q.results.forEach(function (x) {
      if (String(x.rkey).indexOf(pre) !== 0) return;   // a scoreboard of an earlier draw (shuffled again) does not count
      const ri = +String(x.rkey).slice(pre.length); if (!Number.isInteger(ri)) return;
      let ids = [], game = {}; try { ids = JSON.parse(x.seats); game = JSON.parse(x.rounds); } catch (e) { return; }
      // the score follows the name written on the scoreboard (as on the TV)
      const sn = Array.isArray(game.names) ? game.names : [];
      const pick = [0, 1, 2, 3].map(function (i) { const h = byKey[nkey(sn[i])]; return h && h.length === 1 ? h[0] : null; });
      const seen = {}; let ok = true; pick.forEach(function (id, i) { const v = id || ids[i]; if (!v) return; if (seen[v]) ok = false; seen[v] = 1; });
      if (ok) ids = pick.map(function (id, i) { return id || ids[i]; });
      const real = function (i) { const id = ids[i]; return id && !TT.isShadow(id) ? id : null; };
      const cfg = modeConfig(game), rp = replay(game.events || [], cfg), rii = cfg.rs && cfg.rs.pay === 'riichi', div = rii ? 1000 : 1;
      let moved = 0, n = 0; const pair = {};
      rp.hands.forEach(function (h, hi) {
        if (h.late) return;
        n++; T.hands++;
        const ev = (game.events || [])[h.i] || {}, pats = h.patterns || ev.patterns || {}, ws = h.winners || [], zm = h.kind === 'zimo';
        const D = [0, 1, 2, 3].map(function (i) { return r2((Number(h.deltas && h.deltas[i]) || 0) / div); });
        D.forEach(function (d) { if (d > 0) moved += d; });
        if (!ws.length) T.draws++; else if (zm) T.zimo++; else T.hu++;
        const disc = !zm && ws.length && Number.isInteger(h.disc) && ws.indexOf(h.disc) < 0 ? h.disc : null;
        [0, 1, 2, 3].forEach(function (i) {
          const id = real(i); if (!id) return;
          get(id).hands++;
          (seq[id] = seq[id] || []).push([ri, hi, ws.indexOf(i) >= 0 ? 1 : 0, disc === i ? 1 : 0]);
          // the biggest loss in one hand
          if (D[i] < 0) best(ouchL, { id: id, d: D[i], by: ws.map(real).filter(Boolean), zm: zm, ri: ri, ti: x.ti, p: ws.length === 1 ? labelsOf(pats, ws[0]).map(function (c) { return c.l; }).slice(0, 4) : [] }, -D[i]);
        });
        if (disc !== null && real(disc)) get(real(disc)).dealt++;
        ws.forEach(function (i) {
          const id = real(i); if (!id) return;
          const s = get(id); s.won++; if (zm) s.zimo++; else s.hu++;
          const labels = labelsOf(pats, i);
          labels.forEach(function (c) { if (isBonus(c.l)) return; const o = pat[c.l] = pat[c.l] || { n: 0, who: id, ri: ri, ti: x.ti }; o.n++; });   // the pattern counts leave out flowers and win bonuses
          // a big hand: its patterns (flowers and bonuses left out) add up to 8 points or more, one pattern or several stacked
          const nb = labels.filter(function (c) { return !isBonus(c.l); }).sort(function (a, b) { return b.p - a.p; }), nbSum = nb.reduce(function (t, c) { return t + c.p; }, 0);
          if (nbSum >= 8) { const bk = nb.map(function (c) { return c.l; }).join(' + '), b = bigP[bk] = bigP[bk] || { n: 0, p: Math.min(nbSum, 13), who: {} }; b.n++; b.who[id] = (b.who[id] || 0) + 1; s.big++; }
          const pv = ev.pts ? (ev.pts[i] != null ? +ev.pts[i] : ev.pts[String(i)] != null ? +ev.pts[String(i)] : null) : null;
          if (pv != null && isFinite(pv)) { T.ptSum += pv; T.ptN++; }
          const tl = tilesOf(ev, i); if (tl) { s.flw++; s.fl += tl.f.length; }   // flowers: only from a hand entered with Pick Tiles
          const hand = { id: id, pt: pv, d: D[i], ri: ri, ti: x.ti, p: labels.map(function (c) { return c.l; }).slice(0, 5), t: tilesOf(ev, i), zm: zm };
          if (s.bestD == null || D[i] > s.bestD) s.bestD = D[i]; if (pv != null && (s.bestPt == null || pv > s.bestPt)) s.bestPt = pv;
          if (D[i] > 0) best(bigL, hand, D[i]);                  // the most won with one hand
          if (pv != null && pv > 0) best(ptsL, hand, pv);        // the most points (before the score)
        });
        // ping pong: two players who keep winning from each other at one table
        if (disc !== null && ws.length === 1 && real(ws[0]) && real(disc)) { const a = ws[0], b = disc, k = Math.min(a, b) + '-' + Math.max(a, b); const o = pair[k] = pair[k] || { a: Math.min(a, b), b: Math.max(a, b), ab: 0, ba: 0 }; if (a === o.a) o.ab++; else o.ba++; }
      });
      if (n) T.tables++;
      T.moved += moved;
      if (moved > 0) best(hotL, { v: r2(moved), ri: ri, ti: x.ti, who: [0, 1, 2, 3].map(real).filter(Boolean) }, r2(moved));
      Object.keys(pair).forEach(function (k) { const o = pair[k], tot = o.ab + o.ba; if (o.ab && o.ba && tot >= 3) best(pingL, { a: real(o.a), b: real(o.b), ab: o.ab, ba: o.ba, tot: tot, ri: ri, ti: x.ti }, tot); });
    });
  } catch (e) { }

  // ---- the cards: each with its title, a nickname and a line to smile at; when several share the best, one card each ----
  const cards = [], CAP = 6;
  const add = function (c) { cards.push(c); };
  // one card per tied winner (at most CAP), each marked "tied, 1 of n"
  // more than CAP: one card with all their names instead
  const each = function (L, mk) {
    if (L.length > CAP) { const cs = L.map(mk).filter(Boolean); if (!cs.length) return; const c = cs[0], nm = cs.map(function (x) { return x.name; }).filter(function (v, i, a) { return a.indexOf(v) === i; }); c.name = nm.slice(0, 10).join(', ') + (nm.length > 10 ? ' +' + (nm.length - 10) : ''); c.detail = nm.length + ' players share this'; delete c.sub; delete c.tiles; c.many = cs.length; add(c); return; }
    L.forEach(function (o, k) { const c = mk(o); if (!c) return; if (L.length > 1) c.tie = [k + 1, L.length]; add(c); });
  };
  const mostAll = function (f, min) { const L = []; Object.keys(H).forEach(function (id) { const v = f(H[id], id); if (v == null || (min != null && v < min)) return; best(L, { id: id, v: v }, v); }); return L; };
  const maxHands = Object.keys(H).reduce(function (m, id) { return Math.max(m, H[id].hands); }, 0), minHands = Math.max(4, Math.ceil(maxHands * 0.5));
  const sign = function (v) { return (v > 0 ? '+' : '') + r2(v); };
  // fifth place: one step from the podium
  const p4 = list.filter(function (x) { return x.shown === 4; })[0];
  if (p4) each(list.filter(function (x) { return x.shown === 5; }), function (p5) { return { k: 'near', title: 'So close to the podium', nick: 'Almost There', line: 'One step from the podium. Next time!', name: name(p5.id), big: String(r2(val(p4) - val(p5))), unit: unit + ' from the podium', detail: 'Finished 5th, behind ' + name(p4.id) }; });
  each(bigL, function (b) { return { k: 'big', title: 'Biggest hand', nick: 'The Big Catch', line: 'One hand, and the whole table went quiet.', name: name(b.id), big: sign(b.d), unit: 'in one hand', detail: b.p.join(', '), sub: at(b.ri, b.ti), tiles: b.t }; });
  each(ptsL, function (b) { return { k: 'pts', title: 'Highest points', nick: 'The Pattern Collector', line: 'Stacked every pattern in the book.', name: name(b.id), big: String(b.pt), unit: 'points', detail: b.p.join(', '), sub: at(b.ri, b.ti) + (b.d > 0 ? ' · ' + sign(b.d) : ''), tiles: bigL.indexOf(b) >= 0 ? null : b.t }; });
  each(ouchL, function (o) { return { k: 'ouch', title: 'Biggest loss in one hand', nick: 'That One Hurt', line: 'Some hands are best forgotten.', name: name(o.id), big: sign(o.d), unit: 'in one hand', detail: o.by.length ? (o.zm ? 'Zi Mo by ' : 'Won by ') + o.by.map(name).join(', ') + (o.p.length ? ' · ' + o.p.join(', ') : '') : '', sub: at(o.ri, o.ti), fun: true }; });
  each(mostAll(function (s) { return s.hands >= minHands && s.won ? Math.round(s.won / s.hands * 1000) / 1000 : null; }), function (w) { return { k: 'rate', title: 'Highest win rate', nick: 'The Hu Machine', line: 'Won more often than anyone at the tables.', name: name(w.id), big: Math.round(w.v * 100) + '%', unit: 'win rate', detail: 'Won ' + H[w.id].won + ' of ' + H[w.id].hands + ' hands' }; });
  const loL = mostAll(function (s) { return s.hands >= minHands ? -Math.round(s.dealt / s.hands * 1000) / 1000 : null; });
  each(loL, function (w) { const h = H[w.id]; return { k: 'wall', title: 'Lowest deal-in rate', nick: 'The Iron Wall', line: 'Nothing got past them.', name: name(w.id), big: Math.round(-w.v * 100) + '%', unit: 'deal-in rate', detail: h.dealt === 0 ? 'Never dealt in, in ' + h.hands + ' hands' : 'Dealt in ' + (h.dealt === 1 ? 'once' : h.dealt + ' times') + ' in ' + h.hands + ' hands' }; });
  each(mostAll(function (s, id) { return s.hands >= minHands && s.dealt && !loL.some(function (o) { return o.id === id; }) ? Math.round(s.dealt / s.hands * 1000) / 1000 : null; }), function (w) { return { k: 'gen', title: 'Highest deal-in rate', nick: 'The Generous One', line: 'Sharing is caring.', name: name(w.id), big: Math.round(w.v * 100) + '%', unit: 'deal-in rate', detail: 'Dealt in ' + H[w.id].dealt + ' times in ' + H[w.id].hands + ' hands', fun: true }; });
  each(mostAll(function (s) { return s.hu; }, 1), function (w) { return { k: 'hu', title: 'Most Hu', nick: 'The Sniper', line: 'Always waiting for your tile.', name: name(w.id), big: String(w.v), unit: 'Hu from a discard', detail: 'Won ' + H[w.id].won + ' hands in all' }; });
  each(mostAll(function (s) { return s.zimo; }, 1), function (w) { return { k: 'zimo', title: 'Most Zi Mo', nick: 'Self-Made', line: 'Did not need anyone else’s tiles.', name: name(w.id), big: String(w.v), unit: 'Zi Mo', detail: 'Won ' + H[w.id].won + ' hands in all' }; });
  if (sess.length) {
    const hiL = [], loS = []; sess.forEach(function (x) { best(hiL, x, x.v); if (x.v < 0) best(loS, x, -x.v); });
    each(hiL, function (x) { return { k: 'best', title: 'Best session', nick: 'On Fire', line: 'The session where everything clicked.', name: name(x.id), big: sign(x.v), unit: 'in one session', sub: label(x.i) }; });
    each(loS, function (x) { return { k: 'hard', title: 'Toughest session', nick: 'A Tough Day', line: 'The tiles will be kinder next time.', name: name(x.id), big: sign(x.v), unit: 'in one session', sub: label(x.i), fun: true }; });
  }
  // the comeback and the slide: the place after an earlier round against the final place
  const steps = last.stage === 'qual' ? qual.length : 0;
  if (steps >= 2) {
    const cbB = {}, flB = {};   // per player: their biggest climb and their biggest fall
    for (let k = 1; k <= steps - 1; k++) {
      const l2 = TT.standings(real, qual.slice(0, k), st.score).filter(function (x) { return x.played; }), pl = {};
      l2.forEach(function (x, j) { const pv = l2[j - 1]; pl[x.id] = pv && pv.rank === x.rank ? pl[pv.id] : j + 1; });
      Object.keys(pl).forEach(function (id) {
        const f = finalPlace[id]; if (!f) return; const up = pl[id] - f;
        if (up > 0 && (!cbB[id] || up > cbB[id].up)) cbB[id] = { id: id, up: up, from: pl[id], to: f, k: k };
        if (up < 0 && (!flB[id] || -up > flB[id].down)) flB[id] = { id: id, down: -up, from: pl[id], to: f, k: k };
      });
    }
    const cbL = [], flL = []; Object.keys(cbB).forEach(function (id) { best(cbL, cbB[id], cbB[id].up); }); Object.keys(flB).forEach(function (id) { best(flL, flB[id], flB[id].down); });
    if (cbL.length && cbL[0].up >= 3) each(cbL, function (cb) { return { k: 'comeback', title: 'Best comeback', nick: 'Never Count Them Out', line: 'From the bottom of the list to the top half.', name: name(cb.id), big: '+' + cb.up, unit: 'places up', detail: 'No. ' + cb.from + ' after ' + label(cb.k - 1) + ', No. ' + cb.to + ' at the end' }; });
    if (flL.length && flL[0].down >= 3) each(flL, function (fl) { return { k: 'fall', title: 'Biggest slide', nick: 'Gravity Wins', line: 'What goes up must come down.', name: name(fl.id), big: '−' + fl.down, unit: 'places down', detail: 'No. ' + fl.from + ' after ' + label(fl.k - 1) + ', No. ' + fl.to + ' at the end', fun: true }; });
  }
  each(pingL, function (pg) { return { k: 'ping', title: 'Ping pong table', nick: 'This Is Mahjong, Not Ping Pong', line: 'The other two just watched the ball go back and forth.', name: name(pg.a) + ' & ' + name(pg.b), big: String(pg.tot), unit: 'hands between the two', detail: name(pg.a) + ' won from ' + name(pg.b) + ' ' + pg.ab + '×, ' + name(pg.b) + ' from ' + name(pg.a) + ' ' + pg.ba + '×', sub: at(pg.ri, pg.ti), fun: true }; });
  // the streaks: hands in a row, in the order played (round by round)
  const wsL = [], dsL = [], dryL = [];
  Object.keys(seq).forEach(function (id) {
    const a = seq[id].sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
    let w = 0, d = 0, n = 0, bw = 0, bd = 0, bn = 0;
    a.forEach(function (h) { w = h[2] ? w + 1 : 0; d = h[3] ? d + 1 : 0; n = h[2] ? 0 : n + 1; bw = Math.max(bw, w); bd = Math.max(bd, d); bn = Math.max(bn, n); });
    get(id).ws = bw; get(id).ds = bd;
    if (bw) best(wsL, { id: id, v: bw }, bw); if (bd) best(dsL, { id: id, v: bd }, bd); if (bn) best(dryL, { id: id, v: bn }, bn);
  });
  if (wsL.length && wsL[0].v >= 2) each(wsL, function (o) { return { k: 'streak', title: 'Longest win streak', nick: 'Unstoppable', line: 'Hu, hu, and hu again.', name: name(o.id), big: String(o.v), unit: 'hands won in a row' }; });
  if (dsL.length && dsL[0].v >= 2) each(dsL, function (o) { return { k: 'dstreak', title: 'Longest deal-in streak', nick: 'Could Not Stop Giving', line: 'Every discard found a new home.', name: name(o.id), big: String(o.v), unit: 'deal-ins in a row', fun: true }; });
  if (dryL.length && dryL[0].v >= 8) each(dryL, function (o) { return { k: 'dry', title: 'Longest dry spell', nick: 'Patience of a Saint', line: 'Still smiling at the end of it.', name: name(o.id), big: String(o.v), unit: 'hands in a row without a win', fun: true }; });
  // always in the plus: every player who never went below zero (best total first)
  const per = {}; sess.forEach(function (x) { (per[x.id] = per[x.id] || []).push(x.v); });
  const alL = []; Object.keys(per).forEach(function (id) { const a = per[id]; if (a.length < 2 || a.some(function (v) { return v <= 0; })) return; alL.push({ id: id, t: a.reduce(function (s, v) { return s + v; }, 0), n: a.length }); });
  alL.sort(function (a, b) { return b.t - a.t; });
  each(alL, function (al) { return { k: 'plus', title: 'Always in the plus', nick: 'Mr. Consistent', line: 'Not one session below zero.', name: name(al.id), big: al.n + '/' + al.n, unit: 'sessions in the plus', detail: sign(al.t) + ' in all' }; });
  // first or second at the table in every session: everyone who did it (first every time shown first)
  const twL = []; Object.keys(places).forEach(function (id) { const a = places[id]; if (a.length < 2 || a.some(function (v) { return v > 2; })) return; twL.push({ id: id, n: a.length, ones: a.filter(function (v) { return v === 1; }).length, fp: finalPlace[id] || 999 }); });
  twL.sort(function (a, b) { return b.ones - a.ones || a.fp - b.fp; });
  const twMk = function (tw) { return tw.ones === tw.n ? { k: 'top2', title: 'First in every session', nick: 'Unbeaten', line: 'Top of the table, every single time.', name: name(tw.id), big: tw.n + '/' + tw.n, unit: 'sessions in 1st place' }
    : { k: 'top2', title: 'Always first or second', nick: 'Never Below Second', line: 'First or second, every single session.', name: name(tw.id), big: tw.n + '/' + tw.n, unit: 'sessions in 1st or 2nd', detail: tw.ones + '× first, ' + (tw.n - tw.ones) + '× second' }; };
  each(twL.filter(function (t) { return t.ones === t.n; }), twMk); each(twL.filter(function (t) { return t.ones < t.n; }), twMk);
  // the most uma (when the tournament gives uma for the places)
  const umL = []; list.forEach(function (x) { if (x.uma > 1e-9) best(umL, x, r2(x.uma)); });
  each(umL, function (um) { return { k: 'uma', title: 'Most uma', nick: 'The Racehorse', line: 'Galloping to the top of every table.', name: name(um.id), big: sign(um.uma), unit: 'uma', detail: 'Net score ' + sign(um.total) }; });
  // flowers in the winning hands (from Pick Tiles): the florist, and the barren one who wins without them
  const fh = Object.keys(H).filter(function (id) { return H[id].flw >= 3; });
  if (fh.some(function (id) { return H[id].fl > 0; })) {
    const foL = [], caL = []; fh.forEach(function (id) { best(foL, { id: id }, H[id].fl); best(caL, { id: id }, -Math.round(H[id].fl / H[id].flw * 1000) / 1000); });
    each(foL, function (o) { return { k: 'flower', title: 'Most flowers', nick: 'The Florist', line: 'Every win came with a bouquet.', name: name(o.id), big: String(H[o.id].fl), unit: 'flowers in winning hands', detail: 'From ' + H[o.id].flw + ' winning hands' }; });
    each(caL.filter(function (o) { return !foL.some(function (f) { return f.id === o.id; }); }), function (o) { return { k: 'cactus', title: 'Fewest flowers', nick: 'Barren Land', line: 'No flowers needed to win.', name: name(o.id), big: String(H[o.id].fl), unit: 'flowers in winning hands', detail: 'From ' + H[o.id].flw + ' winning hands', fun: true }; });
  }
  each(hotL, function (h) { return { k: 'hot', title: 'The hottest table', nick: 'Fireworks', line: 'Points flew in every direction.', name: h.who.map(name).filter(Boolean).join(', '), big: String(h.v), unit: 'points moved', sub: at(h.ri, h.ti) }; });
  // the big hands (a pattern of 8 points or more): the one made most often, who made one, and how often each was made
  const BP = Object.keys(bigP).map(function (l) { return { l: l, n: bigP[l].n, p: bigP[l].p, who: bigP[l].who }; }).sort(function (a, b) { return b.n - a.n || b.p - a.p; });
  if (BP.length) {
    const bpTop = BP.filter(function (b) { return b.n === BP[0].n; });   // only when one big hand (or up to 3 tied) was made more than once
    if (BP[0].n >= 2 && bpTop.length <= 3) each(bpTop, function (b) { const w = Object.keys(b.who); return { k: 'bigpat', title: 'Big hand made most often', nick: 'Crowd Favourite', line: 'Everyone wanted a piece of it.', name: b.l, big: String(b.n), unit: b.n === 1 ? 'time' : 'times', detail: 'By ' + w.map(function (id) { return name(id) + (b.who[id] > 1 ? ' ×' + b.who[id] : ''); }).join(', ') }; });
    // the big hand club: everyone who made one, with what (8 a card)
    // per member: how many big hands, and their best one (the most points)
    const club = {}; BP.forEach(function (b) { Object.keys(b.who).forEach(function (id) { const m = club[id] = club[id] || { n: 0, best: null }; m.n += b.who[id]; if (!m.best || b.p > m.best.p) m.best = b; }); });
    const rows = Object.keys(club).sort(function (a, b) { return club[b].n - club[a].n || club[b].best.p - club[a].best.p || (finalPlace[a] || 999) - (finalPlace[b] || 999); }).map(function (id) { return [name(id), club[id].n + '×', club[id].best.l + ' · ' + club[id].best.p + ' pts']; });
    for (let q = 0; q < rows.length; q += 8) add({ k: 'bigclub', title: 'The big hand club', nick: 'Members Only', rows: rows.slice(q, q + 8), page: rows.length > 8 ? [q / 8 + 1, Math.ceil(rows.length / 8)] : null });
    // every big hand and how often it was made
    const rows2 = BP.map(function (b) { return [b.l, b.n + '×', b.p + ' pts']; });
    add({ k: 'biglist', title: 'Big hands of the day', nick: 'The Hall of Fame', rows: rows2.slice(0, rows2.length > 8 ? 7 : 8), more: rows2.length > 8 ? rows2.length - 7 : 0 });   // the 8 made most often (the helper's Stats tab lists them all)
  }
  // the tournament in numbers
  const PK = Object.keys(pat).map(function (k) { return { l: k, n: pat[k].n }; }).sort(function (a, b) { return b.n - a.n; });
  const stats = T.hands ? { hands: T.hands, tables: T.tables, hu: T.hu, zimo: T.zimo, draws: T.draws, moved: r2(T.moved), avg: T.ptN ? Math.round(T.ptSum / T.ptN * 10) / 10 : null, fav: PK[0] ? PK[0].l : null, favN: PK[0] ? PK[0].n : 0, rare: PK.length > 2 && PK[PK.length - 1].n <= 2 ? PK[PK.length - 1].l : null } : null;
  // the bottom of the standings, as a podium the wrong way up (only with enough players)
  const bottom = list.length >= 8 ? list.slice(-3).reverse().map(function (x) { return { place: x.shown, name: name(x.id), value: r2(val(x)) }; }) : [];
  const out = { players: real.length, rounds: rounds.length, hands: T.hands, unit: unit, top: top, bottom: bottom, stats: stats, cards: cards };
  if (full) {
    // for the helper's Stats tab: every player's numbers, every pattern and every big hand
    out.table = list.map(function (x) { const h = H[x.id] || get(x.id), sv = per[x.id] || []; return { place: x.shown, name: name(x.id), value: r2(val(x)), net: r2(x.total), uma: r2(x.uma), sessions: x.played, hands: h.hands, won: h.won, hu: h.hu, zimo: h.zimo, dealt: h.dealt, wr: h.hands ? Math.round(h.won / h.hands * 1000) / 10 : null, dr: h.hands ? Math.round(h.dealt / h.hands * 1000) / 10 : null, bestD: h.bestD, bestPt: h.bestPt, bestS: sv.length ? r2(Math.max.apply(null, sv)) : null, worstS: sv.length ? r2(Math.min.apply(null, sv)) : null, ws: h.ws || 0, ds: h.ds || 0, big: h.big, fl: h.flw ? h.fl : null, places: places[x.id] || [] }; });
    out.patterns = PK.map(function (p) { return [p.l, p.n]; });
    out.bigHands = BP.map(function (b) { return { l: b.l, n: b.n, p: b.p, who: Object.keys(b.who).map(function (id) { return [name(id), b.who[id]]; }) }; });
  }
  return out;
}
// flowers, seasons and the win bonuses (last tile, replacement tile, robbing a kong, self-pick): not patterns of the hand itself
const BONUS = new Set(["all flowers or all seasons", "double kong replacement", "double replacement tile", "eight flowers", "flower in season", "imperial garden", "last tile", "no flower / season", "no flowers or seasons", "replacement tile", "robbing a kong", "robbing the kong", "royal garden", "seat flower or season", "self-pick", "set of flowers / seasons", "seven flowers", "win by imperial garden", "win by royal garden", "win by kong replacement"]);
export function isBonus(l) { const k = String(l).toLowerCase().replace(/\s*\(x\d+\)$/, ''); return BONUS.has(k) || /flower|season|garden/.test(k); }
function labelsOf(pats, i) {
  const pk = pats[i] || pats[String(i)] || {};
  return (Array.isArray(pk.counted) ? pk.counted : []).map(function (c) { return { l: String(c && c.label || '').slice(0, 40), p: +(c && c.p) || 0 }; }).filter(function (c) { return c.l; });
}
