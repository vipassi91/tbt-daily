import './_tourlib.js';
import { replay, modeConfig } from './_scoring.js';

// The recap of a finished tournament, for its public event page: the final top 4 and a set of award cards
// (biggest hand, rarest pattern, most Zi Mo, most hands won, best win rate, the Iron Wall, the best and the hardest session,
// the best comeback, always in the plus, the hottest table, the most generous). Made from the saved tournament (its rounds and
// standings) and from every scoreboard of the current draw (the hands). Kept beside the tournament and made again when it changed
// or after 10 minutes (a scoreboard can still be corrected after the last round).
const TT = globalThis.TBTTOUR;
const KEEP_MS = 10 * 60 * 1000;

function nkey(v) { return String(v == null ? '' : v).trim().replace(/\s+/g, ' ').toLowerCase(); }
function r2(v) { return Math.round((Number(v) || 0) * 100) / 100; }
function tilesOf(ev, i) {
  const t = ev.tiles && (ev.tiles[i] || ev.tiles[String(i)]);
  if (!t || !Array.isArray(t.h)) return null;
  const n = function (x) { x = Number(x); return Number.isInteger(x) && x >= 0 && x < 42 ? x : null; };
  return { h: t.h.map(n).filter(function (x) { return x !== null; }).slice(0, 18), m: (Array.isArray(t.m) ? t.m : []).slice(0, 5).map(function (m) { return [String(m && m[0] || '').slice(0, 1), n(m && m[1]), m && m[2] ? 1 : 0]; }).filter(function (m) { return m[1] !== null; }), w: n(t.w), f: (Array.isArray(t.f) ? t.f : []).map(n).filter(function (x) { return x !== null; }).slice(0, 8) };
}

// why (optional): an object that gets the reason when there is no recap (for /api/events/:id?why=1)
export async function recapFor(env, eventId, why) {
  const no = function (r) { if (why) why.reason = r; return null; };
  let row = null;
  try { await env.DB.prepare('ALTER TABLE tournaments ADD COLUMN recap TEXT').run(); } catch (e) { }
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

async function build(env, eventId, st) {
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
  const get = function (id) { return H[id] = H[id] || { won: 0, hu: 0, zimo: 0, dealt: 0, hands: 0, fl: 0, flw: 0 }; };
  const seq = {};   // per player, every hand they played: [round, hand, won, dealt], for the streaks
  const pat = {};   // pattern → how often it was made
  let big = null, pts = null, ouch = null, ping = null, hot = null;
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
          if (D[i] < 0 && (!ouch || D[i] < ouch.d)) ouch = { id: id, d: D[i], by: ws.map(real).filter(Boolean), zm: zm, ri: ri, ti: x.ti, p: ws.length === 1 ? labelsOf(pats, ws[0]).map(function (c) { return c.l; }).slice(0, 4) : [] };
        });
        if (disc !== null && real(disc)) get(real(disc)).dealt++;
        ws.forEach(function (i) {
          const id = real(i); if (!id) return;
          const s = get(id); s.won++; if (zm) s.zimo++; else s.hu++;
          const labels = labelsOf(pats, i);
          labels.forEach(function (c) { const o = pat[c.l] = pat[c.l] || { n: 0, who: id, ri: ri, ti: x.ti }; o.n++; });
          const pv = ev.pts ? (ev.pts[i] != null ? +ev.pts[i] : ev.pts[String(i)] != null ? +ev.pts[String(i)] : null) : null;
          if (pv != null && isFinite(pv)) { T.ptSum += pv; T.ptN++; }
          const tl = tilesOf(ev, i); if (tl) { s.flw++; s.fl += tl.f.length; }   // flowers: only from a hand entered with Pick Tiles
          const hand = { id: id, pt: pv, d: D[i], ri: ri, ti: x.ti, p: labels.map(function (c) { return c.l; }).slice(0, 5), t: tilesOf(ev, i), zm: zm };
          if (!big || D[i] > big.d) big = hand;                                                     // the most won with one hand
          if (pv != null && (!pts || pv > pts.pt || (pv === pts.pt && D[i] > pts.d))) pts = hand;   // the most points (before the score)
        });
        // ping pong: two players who keep winning from each other at one table
        if (disc !== null && ws.length === 1 && real(ws[0]) && real(disc)) { const a = ws[0], b = disc, k = Math.min(a, b) + '-' + Math.max(a, b); const o = pair[k] = pair[k] || { a: Math.min(a, b), b: Math.max(a, b), ab: 0, ba: 0 }; if (a === o.a) o.ab++; else o.ba++; }
      });
      if (n) T.tables++;
      T.moved += moved;
      if (moved > 0 && (!hot || moved > hot.v)) hot = { v: r2(moved), ri: ri, ti: x.ti, who: [0, 1, 2, 3].map(real).filter(Boolean) };
      Object.keys(pair).forEach(function (k) { const o = pair[k], tot = o.ab + o.ba; if (o.ab && o.ba && tot >= 3 && (!ping || tot > ping.tot || (tot === ping.tot && tot / n > ping.share))) ping = { a: real(o.a), b: real(o.b), ab: o.ab, ba: o.ba, tot: tot, share: tot / n, n: n, ri: ri, ti: x.ti }; });
    });
  } catch (e) { }

  // ---- the cards: each with its title, a nickname and a line to smile at ----
  const cards = [];
  const add = function (c) { cards.push(c); };
  const most = function (f, min) { let b = null; Object.keys(H).forEach(function (id) { const v = f(H[id], id); if (v == null || (min != null && v < min)) return; if (!b || v > b.v) b = { id: id, v: v }; }); return b; };
  const maxHands = Object.keys(H).reduce(function (m, id) { return Math.max(m, H[id].hands); }, 0), minHands = Math.max(4, Math.ceil(maxHands * 0.5));
  const sign = function (v) { return (v > 0 ? '+' : '') + r2(v); };
  // fifth place: one step from the podium
  const p5 = list.filter(function (x) { return x.shown === 5; })[0], p4 = list.filter(function (x) { return x.shown === 4; })[0];
  if (p5 && p4) add({ k: 'near', title: 'So close to the podium', nick: 'Almost There', line: 'One step from the podium. Next time!', name: name(p5.id), big: String(r2(val(p4) - val(p5))), unit: unit + ' from the podium', detail: 'Finished 5th, behind ' + name(p4.id) });
  if (big && big.d > 0) add({ k: 'big', title: 'Biggest hand', nick: 'The Big Catch', line: 'One hand, and the whole table went quiet.', name: name(big.id), big: sign(big.d), unit: 'in one hand', detail: big.p.join(', '), sub: at(big.ri, big.ti), tiles: big.t });
  if (pts && pts.pt > 0) add({ k: 'pts', title: 'Highest points', nick: 'The Pattern Collector', line: 'Stacked every pattern in the book.', name: name(pts.id), big: String(pts.pt), unit: 'points', detail: pts.p.join(', '), sub: at(pts.ri, pts.ti) + (pts.d > 0 ? ' · ' + sign(pts.d) : ''), tiles: pts === big ? null : pts.t });
  if (ouch) add({ k: 'ouch', title: 'Biggest loss in one hand', nick: 'That One Hurt', line: 'Some hands are best forgotten.', name: name(ouch.id), big: sign(ouch.d), unit: 'in one hand', detail: ouch.by.length ? (ouch.zm ? 'Zi Mo by ' : 'Won by ') + ouch.by.map(name).join(', ') + (ouch.p.length ? ' · ' + ouch.p.join(', ') : '') : '', sub: at(ouch.ri, ouch.ti), fun: true });
  const wr = most(function (s) { return s.hands >= minHands ? s.won / s.hands : null; });
  if (wr && wr.v > 0) add({ k: 'rate', title: 'Highest win rate', nick: 'The Hu Machine', line: 'Won more often than anyone at the tables.', name: name(wr.id), big: Math.round(wr.v * 100) + '%', unit: 'win rate', detail: 'Won ' + H[wr.id].won + ' of ' + H[wr.id].hands + ' hands' });
  const lo = most(function (s) { return s.hands >= minHands ? -s.dealt / s.hands : null; });
  if (lo) add({ k: 'wall', title: 'Lowest deal-in rate', nick: 'The Iron Wall', line: 'Nothing got past them.', name: name(lo.id), big: Math.round(-lo.v * 100) + '%', unit: 'deal-in rate', detail: H[lo.id].dealt === 0 ? 'Never dealt in, in ' + H[lo.id].hands + ' hands' : 'Dealt in ' + (H[lo.id].dealt === 1 ? 'once' : H[lo.id].dealt + ' times') + ' in ' + H[lo.id].hands + ' hands' });
  const hiD = most(function (s) { return s.hands >= minHands && s.dealt ? s.dealt / s.hands : null; });
  if (hiD && (!lo || hiD.id !== lo.id)) add({ k: 'gen', title: 'Highest deal-in rate', nick: 'The Generous One', line: 'Sharing is caring.', name: name(hiD.id), big: Math.round(hiD.v * 100) + '%', unit: 'deal-in rate', detail: 'Dealt in ' + H[hiD.id].dealt + ' times in ' + H[hiD.id].hands + ' hands', fun: true });
  const hu = most(function (s) { return s.hu; }, 1);
  if (hu) add({ k: 'hu', title: 'Most Hu', nick: 'The Sniper', line: 'Always waiting for your tile.', name: name(hu.id), big: String(hu.v), unit: 'Hu from a discard', detail: 'Won ' + H[hu.id].won + ' hands in all' });
  const zm = most(function (s) { return s.zimo; }, 1);
  if (zm) add({ k: 'zimo', title: 'Most Zi Mo', nick: 'Self-Made', line: 'Did not need anyone else’s tiles.', name: name(zm.id), big: String(zm.v), unit: 'Zi Mo', detail: 'Won ' + H[zm.id].won + ' hands in all' });
  if (sess.length) {
    const hi = sess.slice().sort(function (a, b) { return b.v - a.v; })[0], lw = sess.slice().sort(function (a, b) { return a.v - b.v; })[0];
    add({ k: 'best', title: 'Best session', nick: 'On Fire', line: 'The session where everything clicked.', name: name(hi.id), big: sign(hi.v), unit: 'in one session', sub: label(hi.i) });
    if (lw.v < 0) add({ k: 'hard', title: 'Toughest session', nick: 'A Tough Day', line: 'The tiles will be kinder next time.', name: name(lw.id), big: sign(lw.v), unit: 'in one session', sub: label(lw.i), fun: true });
  }
  // the comeback and the slide: the place after an earlier round against the final place
  const steps = last.stage === 'qual' ? qual.length : 0;
  if (steps >= 2) {
    let cb = null, fl = null;
    for (let k = 1; k <= steps - 1; k++) {
      const l2 = TT.standings(real, qual.slice(0, k), st.score).filter(function (x) { return x.played; }), pl = {};
      l2.forEach(function (x, j) { const pv = l2[j - 1]; pl[x.id] = pv && pv.rank === x.rank ? pl[pv.id] : j + 1; });
      Object.keys(pl).forEach(function (id) {
        const f = finalPlace[id]; if (!f) return; const up = pl[id] - f;
        if (up > 0 && (!cb || up > cb.up || (up === cb.up && f < cb.to))) cb = { id: id, up: up, from: pl[id], to: f, k: k };
        if (up < 0 && (!fl || -up > fl.down || (-up === fl.down && pl[id] < fl.from))) fl = { id: id, down: -up, from: pl[id], to: f, k: k };
      });
    }
    if (cb && cb.up >= 3) add({ k: 'comeback', title: 'Best comeback', nick: 'Never Count Them Out', line: 'From the bottom of the list to the top half.', name: name(cb.id), big: '+' + cb.up, unit: 'places up', detail: 'No. ' + cb.from + ' after ' + label(cb.k - 1) + ', No. ' + cb.to + ' at the end' });
    if (fl && fl.down >= 3) add({ k: 'fall', title: 'Biggest slide', nick: 'Gravity Wins', line: 'What goes up must come down.', name: name(fl.id), big: '−' + fl.down, unit: 'places down', detail: 'No. ' + fl.from + ' after ' + label(fl.k - 1) + ', No. ' + fl.to + ' at the end', fun: true });
  }
  if (ping) add({ k: 'ping', title: 'Ping pong table', nick: 'This Is Mahjong, Not Ping Pong', line: 'The other two just watched the ball go back and forth.', name: name(ping.a) + ' & ' + name(ping.b), big: String(ping.tot), unit: 'hands between the two', detail: name(ping.a) + ' won from ' + name(ping.b) + ' ' + ping.ab + '×, ' + name(ping.b) + ' from ' + name(ping.a) + ' ' + ping.ba + '×', sub: at(ping.ri, ping.ti), fun: true });
  // the streaks: hands in a row, in the order played (round by round)
  let ws = null, ds = null, dry = null;
  Object.keys(seq).forEach(function (id) {
    const a = seq[id].sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
    let w = 0, d = 0, n = 0;
    a.forEach(function (h) {
      w = h[2] ? w + 1 : 0; d = h[3] ? d + 1 : 0; n = h[2] ? 0 : n + 1;
      if (w && (!ws || w > ws.v)) ws = { id: id, v: w };
      if (d && (!ds || d > ds.v)) ds = { id: id, v: d };
      if (n && (!dry || n > dry.v)) dry = { id: id, v: n };
    });
  });
  if (ws && ws.v >= 2) add({ k: 'streak', title: 'Longest win streak', nick: 'Unstoppable', line: 'Hu, hu, and hu again.', name: name(ws.id), big: String(ws.v), unit: 'hands won in a row' });
  if (ds && ds.v >= 2) add({ k: 'dstreak', title: 'Longest deal-in streak', nick: 'Could Not Stop Giving', line: 'Every discard found a new home.', name: name(ds.id), big: String(ds.v), unit: 'deal-ins in a row', fun: true });
  if (dry && dry.v >= 8) add({ k: 'dry', title: 'Longest dry spell', nick: 'Patience of a Saint', line: 'Still smiling at the end of it.', name: name(dry.id), big: String(dry.v), unit: 'hands in a row without a win', fun: true });
  const per = {}; sess.forEach(function (x) { (per[x.id] = per[x.id] || []).push(x.v); });
  let al = null; Object.keys(per).forEach(function (id) { const a = per[id]; if (a.length < 2 || a.some(function (v) { return v <= 0; })) return; const t = a.reduce(function (s, v) { return s + v; }, 0); if (!al || t > al.t) al = { id: id, t: t, n: a.length }; });
  if (al) add({ k: 'plus', title: 'Always in the plus', nick: 'Mr. Consistent', line: 'Not one session below zero.', name: name(al.id), big: al.n + '/' + al.n, unit: 'sessions in the plus', detail: sign(al.t) + ' in all' });
  // first or second at the table in every session (first every time is better still)
  let tw = null;
  Object.keys(places).forEach(function (id) { const a = places[id]; if (a.length < 2 || a.some(function (v) { return v > 2; })) return; const ones = a.filter(function (v) { return v === 1; }).length, fp = finalPlace[id] || 999; if (!tw || ones > tw.ones || (ones === tw.ones && fp < tw.fp)) tw = { id: id, n: a.length, ones: ones, fp: fp }; });
  if (tw) add(tw.ones === tw.n ? { k: 'top2', title: 'First in every session', nick: 'Unbeaten', line: 'Top of the table, every single time.', name: name(tw.id), big: tw.n + '/' + tw.n, unit: 'sessions in 1st place' }
    : { k: 'top2', title: 'Always first or second', nick: 'Never Below Second', line: 'First or second, every single session.', name: name(tw.id), big: tw.n + '/' + tw.n, unit: 'sessions in 1st or 2nd', detail: tw.ones + '× first, ' + (tw.n - tw.ones) + '× second' });
  // the most uma (when the tournament gives uma for the places)
  const um = list.filter(function (x) { return Math.abs(x.uma) > 1e-9; }).sort(function (a, b) { return b.uma - a.uma; })[0];
  if (um && um.uma > 0) add({ k: 'uma', title: 'Most uma', nick: 'The Racehorse', line: 'Galloping to the top of every table.', name: name(um.id), big: sign(um.uma), unit: 'uma', detail: 'Net score ' + sign(um.total) });
  // flowers in the winning hands (from Pick Tiles): the florist, and the cactus who wins without them
  const fh = Object.keys(H).filter(function (id) { return H[id].flw >= 3; });
  if (fh.some(function (id) { return H[id].fl > 0; })) {
    const fo = fh.slice().sort(function (a, b) { return H[b].fl - H[a].fl || H[b].flw - H[a].flw; })[0];
    const ca = fh.slice().sort(function (a, b) { return H[a].fl / H[a].flw - H[b].fl / H[b].flw || H[b].flw - H[a].flw; })[0];
    add({ k: 'flower', title: 'Most flowers', nick: 'The Florist', line: 'Every win came with a bouquet.', name: name(fo), big: String(H[fo].fl), unit: 'flowers in winning hands', detail: 'From ' + H[fo].flw + ' winning hands' });
    if (ca !== fo) add({ k: 'cactus', title: 'Fewest flowers', nick: 'Barren Land', line: 'No flowers needed to win.', name: name(ca), big: String(H[ca].fl), unit: 'flowers in winning hands', detail: 'From ' + H[ca].flw + ' winning hands', fun: true });
  }
  if (hot) add({ k: 'hot', title: 'The hottest table', nick: 'Fireworks', line: 'Points flew in every direction.', name: hot.who.map(name).filter(Boolean).join(', '), big: String(hot.v), unit: 'points moved', sub: at(hot.ri, hot.ti) });
  // the tournament in numbers
  const PK = Object.keys(pat).map(function (k) { return { l: k, n: pat[k].n }; }).sort(function (a, b) { return b.n - a.n; });
  const stats = T.hands ? { hands: T.hands, tables: T.tables, hu: T.hu, zimo: T.zimo, draws: T.draws, moved: r2(T.moved), avg: T.ptN ? Math.round(T.ptSum / T.ptN * 10) / 10 : null, fav: PK[0] ? PK[0].l : null, favN: PK[0] ? PK[0].n : 0, rare: PK.length > 2 && PK[PK.length - 1].n <= 2 ? PK[PK.length - 1].l : null } : null;
  // the bottom of the standings, as a podium the wrong way up (only with enough players)
  const bottom = list.length >= 8 ? list.slice(-3).reverse().map(function (x) { return { place: x.shown, name: name(x.id), value: r2(val(x)) }; }) : [];
  return { players: real.length, rounds: rounds.length, hands: T.hands, unit: unit, top: top, bottom: bottom, stats: stats, cards: cards };
}
function labelsOf(pats, i) {
  const pk = pats[i] || pats[String(i)] || {};
  return (Array.isArray(pk.counted) ? pk.counted : []).map(function (c) { return { l: String(c && c.label || '').slice(0, 40), p: +(c && c.p) || 0 }; }).filter(function (c) { return c.l; });
}
