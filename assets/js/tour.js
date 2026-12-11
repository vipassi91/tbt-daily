/* Tiles by Tiles: the tournament helper's engine (tables, seats, movements and standings). No page, no storage: tournament.html uses it.
   A player is an id. Shadow players (the referee or a volunteer, as the PB ORAMA rules allow) fill the tables to a multiple of 4: their ids start with "~".
   A round is one stretch of play (1, 2 or 4 wind rounds) at one table: { tables: [[E, S, W, N], ...], scores: { id: points of that stretch } }. */
(function (root) {
  'use strict';
  var WINDS = ['East', 'South', 'West', 'North'];
  // MCR seat chart: in wind round k (0 East ... 3 North) the player who started the game in seat s sits at wind SEAT_ORDER[k].indexOf(s)
  var MCR = [[0, 1, 2, 3], [1, 0, 3, 2], [2, 3, 1, 0], [3, 2, 0, 1]];
  // the wind a player takes after a move: the same wind, or the wind the MCR seat chart gives from wind round `from` to wind round `to`
  function windMap(mode, from, to) {
    if (mode !== 'mcr') return function (w) { return w; };
    var a = MCR[((from % 4) + 4) % 4], b = MCR[((to % 4) + 4) % 4];
    return function (w) { return b.indexOf(a[w]); };
  }
  function isShadow(id) { return String(id).charAt(0) === '~'; }
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function key(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  // how often each pair has sat at one table, and how often each player had each seat
  function history(rounds) {
    var meet = {}, seat = {}, tbl = {};
    (rounds || []).forEach(function (r) { r.tables.forEach(function (t, ti) { t.forEach(function (p, i) {
      seat[p] = seat[p] || [0, 0, 0, 0]; seat[p][i]++; tbl[p] = tbl[p] || {}; tbl[p][ti] = (tbl[p][ti] || 0) + 1;
      for (var j = i + 1; j < 4; j++) { var k = key(p, t[j]); meet[k] = (meet[k] || 0) + 1; }
    }); }); });
    return { meet: meet, seat: seat, tbl: tbl };
  }
  function withShadows(ids) { var out = ids.slice(), n = (4 - ids.length % 4) % 4; for (var i = 1; i <= n; i++) out.push('~' + i); return out; }
  // the cost of a split into tables: pairs that met before (more each time), two shadows at one table, and (Swiss) players far from their place
  function tcost(g, ti, H, want) {
    var c = 0, sh = 0;
    for (var i = 0; i < 4; i++) {
      if (isShadow(g[i])) sh++;
      else if (want && want[g[i]] != null) { var d = want[g[i]] - ti; c += d * d * 3; }
      for (var j = i + 1; j < 4; j++) { var m = H.meet[key(g[i], g[j])] || 0; c += m * m * 100; }
    }
    if (sh > 1) c += 5000 * (sh - 1);
    return c;
  }
  function cost(groups, H, want) { var c = 0; groups.forEach(function (g, ti) { c += tcost(g, ti, H, want); }); return c; }
  // swaps of two players between tables while any swap makes it better; only the two tables touched are counted again
  function improve(g, H, want, sameSeat) {
    var T = g.length, tc = g.map(function (t, ti) { return tcost(t, ti, H, want); }), improved = true, guard = 0;
    while (improved && guard++ < 50) {
      improved = false;
      for (var a = 0; a < T; a++) for (var b = a + 1; b < T; b++) for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
        if (sameSeat && i !== j) continue;
        var x = g[a][i]; g[a][i] = g[b][j]; g[b][j] = x;
        var ca = tcost(g[a], a, H, want), cb = tcost(g[b], b, H, want);
        if (ca + cb < tc[a] + tc[b]) { tc[a] = ca; tc[b] = cb; improved = true; } else { x = g[a][i]; g[a][i] = g[b][j]; g[b][j] = x; }
      }
    }
    return tc.reduce(function (s, v) { return s + v; }, 0);
  }
  // split the players into tables of four: random starts, then swaps of two players between tables while it gets better
  function group(ids, H, want, seed, tries) {
    var r = rng(seed), best = null, bestC = Infinity, T = ids.length / 4;
    for (var t = 0; t < (tries || 40); t++) {
      var order = want ? ids.slice().sort(function (a, b) { return (want[a] == null ? 99 : want[a]) - (want[b] == null ? 99 : want[b]) || r() - .5; }) : shuffle(ids, r);
      if (want && t) order = order.map(function (x, i) { return [x, i + (r() - .5) * 6]; }).sort(function (a, b) { return a[1] - b[1]; }).map(function (x) { return x[0]; });
      var g = []; for (var k = 0; k < T; k++) g.push(order.slice(k * 4, k * 4 + 4));
      var c = improve(g, H, want, false);
      if (c < bestC) { bestC = c; best = g.map(function (x) { return x.slice(); }); }
      if (bestC === 0) break;
    }
    return best;
  }
  function groupW(cls, H, want, seed, tries) {
    var r = rng(seed), T = cls[0].length, best = null, bestC = Infinity;
    for (var t = 0; t < (tries || 40); t++) {
      var cols = cls.map(function (c) { var o = want ? c.slice().sort(function (a, b) { return (want[a] == null ? 99 : want[a]) - (want[b] == null ? 99 : want[b]) + (t ? (r() - .5) * 3 : 0); }) : shuffle(c, r); return o; });
      var g = []; for (var k = 0; k < T; k++) g.push([cols[0][k], cols[1][k], cols[2][k], cols[3][k]]);
      var c = improve(g, H, want, true);
      if (c < bestC) { bestC = c; best = g.map(function (x) { return x.slice(); }); }
      if (bestC === 0) break;
    }
    return best;
  }
  // the seats at one table: each player toward the wind they had least, and not the same seat as last time when it can be helped
  var PERMS = (function () { var out = []; (function p(a, rest) { if (!rest.length) { out.push(a); return; } rest.forEach(function (x, i) { p(a.concat([x]), rest.slice(0, i).concat(rest.slice(i + 1))); }); })([], [0, 1, 2, 3]); return out; })();
  // stay: the players who were at this same table last round keep their seat (the game goes on at that table)
  function seat(g, H, last, r, stay) {
    var best = null, bc = Infinity;
    PERMS.forEach(function (pm) {
      var c = 0; pm.forEach(function (w, i) { var p = g[i], s = H.seat[p] || [0, 0, 0, 0]; c += s[w] * s[w] * 10 + (last && last[p] === w ? 3 : 0) + (stay && stay[p] != null && stay[p] !== w ? 400 : 0); });
      c += r() * .5;
      if (c < bc) { bc = c; best = pm; }
    });
    var t = [null, null, null, null]; best.forEach(function (w, i) { t[w] = g[i]; }); return t;
  }
  function lastSeat(rounds) { var o = {}; var r = rounds && rounds[rounds.length - 1]; if (r) r.tables.forEach(function (t) { t.forEach(function (p, w) { o[p] = w; }); }); return o; }
  // the next round, optimized: new opponents first (round robin) or players of the same strength together (Swiss: want = the table each one should be at)
  // wmap: after a move every player takes a set wind (the same one, or the MCR seat chart's), so each table gets one player of each wind
  function nextOptimized(ids, rounds, want, seed, keep, wmap) {   // keep: the game goes on after the move (1 or 2 wind rounds), so players who stay keep their seat
    var H = history(rounds), r = rng(seed + 7), last = lastSeat(rounds);
    if (wmap && rounds && rounds.length) {
      var cls = [[], [], [], []]; ids.forEach(function (p) { cls[wmap(last[p])].push(p); });
      var gw = groupW(cls, H, want, seed, want ? 30 : 60);
      if (want) gw.sort(function (a, b) { var f = function (t) { var s = 0, n = 0; t.forEach(function (p) { if (want[p] != null) { s += want[p]; n++; } }); return n ? s / n : 99; }; return f(a) - f(b); });
      else gw = byTable(gw, rounds);
      return gw;
    }
    var g = group(ids, H, want, seed, want ? 30 : 60);
    if (want) g.sort(function (a, b) { var f = function (t) { var s = 0, n = 0; t.forEach(function (p) { if (want[p] != null) { s += want[p]; n++; } }); return n ? s / n : 99; }; return f(a) - f(b); });
    else g = byTable(g, rounds);
    var prev = rounds && rounds[rounds.length - 1];
    return g.map(function (t, ti) { var stay = {}; if (keep && prev && prev.tables[ti]) prev.tables[ti].forEach(function (p, w) { if (t.indexOf(p) >= 0) stay[p] = w; }); return seat(t, H, last, r, stay); });
  }
  // Swiss, bracket by bracket: Table 1 takes the best-ranked player still free and the next best who met none of the others;
  // then Table 2 the same from who is left, and so on. A depth-first search goes back when a later table cannot be made without a repeat,
  // trying the nearest ranks first, so players move out of their bracket only as far as needed. ranked: the real players, best first.
  // wmap (the game goes on after the move): every table needs one player of each wind, so each seat is taken by that wind's player.
  // Returns null when no draw without a repeat is found in time (the caller then uses nextOptimized, which allows the fewest repeats).
  function swissNext(ids, rounds, ranked, seed, keep, wmap, budgetMs, loose) {
    var H = history(rounds), last = lastSeat(rounds), r = rng(seed + 11), t0 = Date.now(), budget = budgetMs || 400;
    var order = ranked.filter(function (p) { return ids.indexOf(p) >= 0; }).concat(ids.filter(function (p) { return ranked.indexOf(p) < 0 && !isShadow(p); })).concat(ids.filter(isShadow));
    var cls = {}; if (wmap && rounds && rounds.length) order.forEach(function (p) { cls[p] = isShadow(p) ? -1 : wmap(last[p] != null ? last[p] : 0); });
    var useW = !!(wmap && rounds && rounds.length);
    if (useW) { // shadows take the winds nobody has, so the classes stay even
      var cnt = [0, 0, 0, 0], T0 = ids.length / 4; order.forEach(function (p) { if (cls[p] >= 0) cnt[cls[p]]++; });
      if (cnt.some(function (c) { return c > T0; })) useW = false;
      else order.forEach(function (p) { if (cls[p] === -1) { var w = cnt.indexOf(Math.min.apply(null, cnt)); cls[p] = w; cnt[w]++; } });
    }
    function ok(a, b) { if (isShadow(a) && isShadow(b)) return false; return !(H.meet[key(a, b)] > (loose ? 1 : 0)); }   // loose: a pair may meet a second time, never a third
    var used = {}, out = [], timeUp = false;
    function dfs() {
      if (Date.now() - t0 > budget) { timeUp = true; return false; }
      var free = order.filter(function (p) { return !used[p]; });
      if (!free.length) return true;
      var head = free[0], rest = free.slice(1), tbl = [head];
      function pick(k) {
        if (tbl.length === 4) { tbl.forEach(function (p) { used[p] = 1; }); out.push(tbl.slice()); if (dfs()) return true; out.pop(); tbl.forEach(function (p) { delete used[p]; }); return false; }
        for (var i = k; i < rest.length; i++) {
          var p = rest[i];
          if (!tbl.every(function (q) { return ok(p, q); })) continue;
          if (useW && tbl.some(function (q) { return cls[q] === cls[p]; })) continue;
          tbl.push(p); if (pick(i + 1)) return true; tbl.pop();
          if (timeUp) return false;
        }
        return false;
      }
      return pick(0);
    }
    if (!dfs()) return null;
    // then swaps of two players between tables while it brings players nearer their bracket, never making a repeat (and, with winds, only same wind for same wind)
    var pos = {}; order.forEach(function (p, i) { pos[p] = isShadow(p) ? out.length * 4 : i; });
    function dcost(p, ti) { var d = Math.floor(pos[p] / 4) - ti; return d * d; }
    function fits(p, t, skip) { return t.every(function (q) { return q === skip || ok(p, q); }); }
    for (var guard = 0, better = true; better && guard < 40; guard++) {
      better = false;
      for (var a = 0; a < out.length; a++) for (var b = a + 1; b < out.length; b++) for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
        var x = out[a][i], y = out[b][j];
        if (useW && cls[x] !== cls[y]) continue;
        if (dcost(x, b) + dcost(y, a) >= dcost(x, a) + dcost(y, b)) continue;
        if (!fits(y, out[a], x) || !fits(x, out[b], y)) continue;
        out[a][i] = y; out[b][j] = x; better = true;
      }
    }
    var prev = rounds && rounds[rounds.length - 1];
    return out.map(function (t, ti) {
      if (useW) { var s = [null, null, null, null]; t.forEach(function (p) { s[cls[p]] = p; }); return s; }
      var stay = {}; if (keep && prev && prev.tables[ti]) prev.tables[ti].forEach(function (p, w) { if (t.indexOf(p) >= 0) stay[p] = w; });
      return seat(t, H, last, r, stay);
    });
  }
  // put each new table where most of its players already sit, so the fewest people walk
  function byTable(g, rounds) {
    var prev = rounds && rounds[rounds.length - 1]; if (!prev) return g;   // a smaller stage only uses the first tables
    var T = g.length, out = new Array(T), used = {}, pairs = [];
    g.forEach(function (t, gi) { prev.tables.forEach(function (pt, ti) { if (ti >= T) return; var n = t.filter(function (p) { return pt.indexOf(p) >= 0 && String(p).charAt(0) !== '~'; }).length; pairs.push([n, gi, ti]); }); });
    pairs.sort(function (a, b) { return b[0] - a[0]; });
    var done = {}; pairs.forEach(function (x) { if (done[x[1]] || used[x[2]]) return; out[x[2]] = g[x[1]]; done[x[1]] = 1; used[x[2]] = 1; });
    return out;
  }
  // the next round by a fixed rule that is easy to call out in the room: East stays, South moves 1 table up, West 2, North 3 (seats stay the same)
  // shifts[w]: how many tables up the player in seat w moves (by the seat before the move); the classic rule is [0, 1, 2, 3]
  function nextFixed(prev, wmap, shifts) {
    var T = prev.tables.length, out = prev.tables.map(function () { return [null, null, null, null]; }), sh = shifts || [0, 1, 2, 3];
    prev.tables.forEach(function (t, ti) { t.forEach(function (p, w) { out[(ti + sh[w]) % T][wmap ? wmap(w) : w] = p; }); });
    return out;
  }
  // the standings: total score, placement points (shared when tied at a table), first places; shadows are left out
  function standings(ids, rounds, opt) {
    opt = opt || {}; var pts = opt.place || [4, 2, 1, 0], S = {};
    ids.forEach(function (p) { S[p] = { id: p, total: 0, place: 0, uma: 0, tp: 0, firsts: 0, played: 0, L: { cur: [], net: [], won: 0, hands: 0, wv: 0, wn: 0, di: 0 } }; });
    var CURVE = [100, 60, 30, 0], uma = opt.umaV || [0, 0, 0, 0];
    (rounds || []).forEach(function (r) {
      if (!r.done) return;
      r.tables.forEach(function (t) {
        var sc = t.map(function (p) { return +(r.scores && r.scores[p]) || 0; });
        t.forEach(function (p, i) {
          if (!S[p]) return;
          var above = sc.filter(function (v) { return v > sc[i]; }).length, same = sc.filter(function (v) { return v === sc[i]; }).length, share = 0;
          for (var k = above; k < above + same; k++) share += pts[k] || 0;
          S[p].total += sc[i]; S[p].place += share / same; S[p].played++; if (above === 0) S[p].firsts += 1 / same;
          // tournament points: the net score plus the uma of the place, once per round (a shared place shares its uma)
          var u = 0; for (var k2 = above; k2 < above + same; k2++) u += +uma[k2] || 0; S[p].uma += u / same; S[p].tp = S[p].total + S[p].uma;
          // TBT League Score parts: from the scoreboard (each wind round, hands won, points per win) when the round was played on one;
          // a round typed by hand gives only its place at the table and its score
          var L = S[p].L, ls = r.ls && r.ls[p];
          if (ls && ls.wr && ls.wr.length) { ls.wr.forEach(function (x) { L.cur.push(+x[0] || 0); L.net.push(+x[1] || 0); }); L.won += +ls.won || 0; L.hands += +ls.hands || 0; L.di += +ls.di || 0; L.wv += +ls.wv || 0; L.wn += +ls.wn || 0; }
          else { var c = 0; for (var q = above; q < above + same; q++) c += CURVE[q] || 0; L.cur.push(c / same); L.net.push(sc[i]); }
        });
      });
    });
    ids.forEach(function (p) {
      var L = S[p].L, av = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }, cl = function (v) { return Math.max(0, Math.min(100, v)); };
      L.placement = av(L.cur); L.netScore = cl((av(L.net) + 240) / 480 * 100); L.winRate = L.hands ? L.won / L.hands * 100 : 0; L.pointValue = L.wn ? cl((L.wv / L.wn - 8) / 172 * 100) : 0;
      S[p].league = S[p].played ? Math.round((0.35 * L.placement + 0.25 * L.pointValue + 0.25 * L.winRate + 0.15 * L.netScore) * 100) / 100 : 0;
      S[p].handData = L.hands > 0; S[p].winRate = L.winRate; S[p].dealRate = L.hands ? L.di / L.hands * 100 : 0; S[p].dealLow = -S[p].dealRate;
    });
    // ranked by: total score; placement points; TBT League Score (hidden for now); or tournament points: net score plus uma, then win rate (high first), deal-in rate (low first); placement points: then total net, win rate, deal-in rate
    var by = opt.by === 'place' ? ['place', 'total', 'winRate', 'dealLow'] : opt.by === 'league' ? ['league', 'total', 'place'] : opt.by === 'tp' ? ['tp', 'winRate', 'dealLow', 'firsts'] : ['total', 'place', 'firsts'];
    var list = ids.map(function (p) { return S[p]; }).sort(function (a, b) { for (var i = 0; i < by.length; i++) { var d = b[by[i]] - a[by[i]]; if (Math.abs(d) > 1e-9) return d; } return 0; });
    list.forEach(function (x, i) { var p = list[i - 1]; x.rank = p && by.every(function (k) { return Math.abs(p[k] - x[k]) < 1e-9; }) ? p.rank : i + 1; });
    return list;
  }
  // elimination seeding: 1, 8, 9, 16 at table 1, 2, 7, 10, 15 at table 2 ... (snake), so the strongest do not meet early
  function snake(ranked) {
    var T = Math.ceil(ranked.length / 4), out = []; for (var k = 0; k < T; k++) out.push([]);
    ranked.forEach(function (p, i) { var row = Math.floor(i / T), col = i % T; out[row % 2 ? T - 1 - col : col].push(p); });
    return out;
  }
  // how many pairs meet again over a whole plan (0 is a perfect plan)
  function repeats(rounds) { var H = history(rounds), n = 0; Object.keys(H.meet).forEach(function (k) { if (k.indexOf('~') < 0 && H.meet[k] > 1) n += H.meet[k] - 1; }); return n; }
  // a whole plan with new opponents every round (round robin): many full tries, the one with the fewest pairs meeting again
  // base: rounds played before this stage (a second stage avoids pairs who already met in the first one too)
  function planRR(ids, n, seed, budgetMs, keep, wmapAt, base) {
    var best = null, bc = Infinity, t0 = Date.now(), B = (base || []).map(function (x) { return { tables: x.tables }; });
    for (var s = 0; s < 60; s++) {
      var P = []; for (var r = 0; r < n; r++) P.push({ tables: nextOptimized(ids, B.concat(P), null, (seed || 1) * 7919 + s * 1000 + r, keep, wmapAt && r ? wmapAt(r) : null) });
      var c = repeats(P) * 1000 + (B.length ? repeats(B.concat(P)) - repeats(B) : 0); if (c < bc) { bc = c; best = P; }
      if (!bc || Date.now() - t0 > (budgetMs || 2500)) break;
    }
    return { rounds: best.map(function (x) { return x.tables; }), repeats: repeats(best), again: B.length ? repeats(B.concat(best)) - repeats(B) - repeats(best) : 0 };
  }
  function planFixed(first, n, wmapAt, shifts, base) { var P = [{ tables: first }]; for (var r = 1; r < n; r++) P.push({ tables: nextFixed(P[r - 1], wmapAt ? wmapAt(r) : null, shifts) }); var B = (base || []).map(function (x) { return { tables: x.tables }; }); return { rounds: P.map(function (x) { return x.tables; }), repeats: repeats(P), again: B.length ? repeats(B.concat(P)) - repeats(B) - repeats(P) : 0, shifts: shifts || [0, 1, 2, 3] }; }
  // the one rule for the room, round by round: before each move one call for the whole room ("East stays, South 1 table up, West 2,
  // North 3"), chosen so no one meets an opponent again. With 5 or 7 tables one rule works for every move; with other numbers of
  // tables the call can change from move to move. A search over the calls (East staying put and small moves first) keeps the plan
  // with the fewest pairs meeting again.
  function planRule(ids, n, seed, wmapAt, base, budgetMs) {
    var T = ids.length / 4, t0 = Date.now(), budget = budgetMs || 2500, B = (base || []).map(function (x) { return { tables: x.tables }; });
    var cand = [];
    var M = Math.min(T, 6);   // with many tables, calls of up to 5 tables are enough (and easier to say)
    for (var a = 0; a < M; a++) for (var b = 0; b < M; b++) for (var c = 0; c < M; c++) for (var d = 0; d < M; d++) cand.push([a, b, c, d]);
    cand.sort(function (x, y) { return (x[0] ? 1 : 0) - (y[0] ? 1 : 0) || (x[0] + x[1] + x[2] + x[3]) - (y[0] + y[1] + y[2] + y[3]); });
    var best = null, bk = Infinity;
    function score(P) { return repeats(P) * 1000 + (B.length ? repeats(B.concat(P)) - repeats(B) - repeats(P) : 0); }
    for (var f = 0; f < 8 && bk > 0; f++) {
      var first = nextOptimized(ids, B, null, (seed || 1) * 31 + f, false, null), P = [{ tables: first }], calls = [null];
      (function dfs() {
        if (bk === 0 || Date.now() - t0 > budget) return;
        if (P.length === n) { var k = score(P); if (k < bk) { bk = k; best = { rounds: P.map(function (x) { return x.tables; }), calls: calls.slice(), repeats: repeats(P), again: B.length ? repeats(B.concat(P)) - repeats(B) - repeats(P) : 0 }; } return; }
        var r = P.length, opts = [], base0 = score(P);
        for (var i = 0; i < cand.length; i++) { var t = nextFixed(P[r - 1], wmapAt ? wmapAt(r) : null, cand[i]); P.push({ tables: t }); opts.push([score(P) - base0, i, t]); P.pop(); }
        opts.sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; });
        var lim = Math.min(opts.length, 6);
        for (var o = 0; o < lim; o++) {
          if (bk !== Infinity && base0 + opts[o][0] >= bk) break;
          P.push({ tables: opts[o][2] }); calls.push(cand[opts[o][1]]); dfs(); P.pop(); calls.pop();
          if (bk === 0) return;
        }
      })();
      if (Date.now() - t0 > budget) break;
    }
    return best;
  }
  root.TBTTOUR = { swissNext: swissNext, planRule: planRule, windMap: windMap, MCR: MCR, planRR: planRR, planFixed: planFixed, WINDS: WINDS, isShadow: isShadow, withShadows: withShadows, history: history, nextOptimized: nextOptimized, nextFixed: nextFixed, seat: seat, standings: standings, snake: snake, repeats: repeats, rng: rng, shuffle: shuffle };
})(typeof window !== 'undefined' ? window : globalThis);
