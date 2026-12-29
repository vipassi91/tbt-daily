import { T, replay, modeConfig, scoreGame } from './_scoring.js';
import { nameKey, ensureRegistryTables } from './_players.js';
import { createTableRow } from './_tables.js';
import { ensureEventTables, loadEvents, eventRow, randomId, randomToken, nowIso } from './_events.js';
import { mayManage } from './_eventsadmin.js';
import { statsFor } from './_recap.js';

// Tournaments, kept on the server and tied to an event. Only the admin and the hosts of that event may run one.
// The tournament page keeps the whole tournament as one state object (the same one it keeps on the device) and saves it here
// with a version number, so two hosts on two phones never overwrite each other without knowing.
// - a screen link (a long random token) shows the tournament read only on a TV: draw, seating chart, standings
// - "Meja saya": a player types their name and sees their table and seat
// - scoreboard tables are made per round from here, with the names already in their seats; their scores come back to the standings

const SQL = [
  'CREATE TABLE IF NOT EXISTS tournaments (event_id TEXT PRIMARY KEY, state TEXT NOT NULL, pub TEXT, version INTEGER NOT NULL, screen_token TEXT UNIQUE, updated_at TEXT NOT NULL, updated_by TEXT)',
  'CREATE TABLE IF NOT EXISTS tour_tables (event_id TEXT NOT NULL, rkey TEXT NOT NULL, ti INTEGER NOT NULL, table_id TEXT NOT NULL, code TEXT NOT NULL, view_code TEXT, seats TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (event_id, rkey, ti))',
];
let ready = false;
export async function ensureTourTables(env) {
  if (ready) return;
  await ensureEventTables(env);
  for (const q of SQL) await env.DB.prepare(q).run();
  // sponsor logos (added later): kept beside the state, so the phones do not send them on every save
  for (const q of ['ALTER TABLE tournaments ADD COLUMN sponsors TEXT', 'ALTER TABLE tournaments ADD COLUMN sponsors_at TEXT', 'ALTER TABLE tournaments ADD COLUMN control_token TEXT', 'ALTER TABLE tournaments ADD COLUMN timer TEXT', 'ALTER TABLE tournaments ADD COLUMN tables_at TEXT']) { try { await env.DB.prepare(q).run(); } catch (e) { } }
  // the TV finds its tournament by either link: an index for the control link too (the screen link has one)
  try { await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_tournaments_control ON tournaments(control_token)').run(); } catch (e) { }
  ready = true;
}
const NOT_YOURS = { error: 'You are not a host of this event.', status: 403 };
const PLAYING = "('confirmed','venue')";
const MAX_STATE = 400000;

// full: with the sessions and their booked seats (only the page load and making scoreboards need those); otherwise the event row
// alone, which is all the frequent calls (saving, scores, the timer) need to check who may change it
// A tournament's id is its event's id, or "<event id>~<session id>" when each session (a location of a team battle) runs its own
// tournament at the same time: its own state, scoreboards, TV link and timer.
export function tourKey(id) { id = String(id || ''); const i = id.indexOf('~'); return i < 0 ? { ev: id, sid: '' } : { ev: id.slice(0, i), sid: id.slice(i + 1) }; }
export const EV_OF = "(CASE WHEN instr(t.event_id, '~') > 0 THEN substr(t.event_id, 1, instr(t.event_id, '~') - 1) ELSE t.event_id END)";
async function eventFor(env, actor, id, full) {
  await ensureTourTables(env);
  const k = tourKey(id);
  let ev = null;
  if (full) ev = (await loadEvents(env, 'id = ?', [k.ev]))[0];
  else { const e = await env.DB.prepare('SELECT * FROM events WHERE id = ?').bind(k.ev).first(); ev = e ? eventRow(e) : null; }
  if (!ev) return { err: { error: 'This event was not found.', status: 404 } };
  if (actor && !mayManage(actor, ev)) return { err: NOT_YOURS };
  if (k.sid && full && !ev.sessions.some(function (s) { return s.id === k.sid; })) return { err: { error: 'This location was not found.', status: 404 } };
  return { ev: ev, key: k.sid ? ev.id + '~' + k.sid : ev.id, sid: k.sid };
}
// the name of a location's tournament: the event's title and the session's label
async function titleOf(env, key, title) {
  const k = tourKey(key); if (!k.sid) return title;
  try { const r = await env.DB.prepare('SELECT label FROM event_sessions WHERE id = ?').bind(k.sid).first(); return r && r.label ? title + ' · ' + r.label : title; } catch (e) { return title; }
}
// the Trojan Horse of a team battle is the admin's secret: hosts and screens get the state without it until it is revealed
function hideTroj(st, admin) {
  if (!st || !st.team || admin || st.team.reveal) return st;
  const c = Object.assign({}, st, { team: Object.assign({}, st.team) }); delete c.team.troj; return c;
}
function who(actor) { return actor.admin ? 'admin' : (actor.host ? actor.host.nickname : ''); }
// a mode's wind rounds in one full game: Poin 108 and Riichi (hanchan) play East and South only
function modeName(mode) { if (mode === 'chicken') return 'Chicken Hand'; const rs = T.current(mode); return rs ? (rs.short || rs.name || mode) : mode; }
function gameWinds(mode) { const rs = T.current(mode) || T.current('casual'); return rs.pay === 'p108' || rs.pay === 'riichi' ? 2 : 4; }

// The players of the event: every confirmed booking (paid, or paying at the venue), one line per player and session.
// A registered player shows with their leaderboard nickname, the way their name goes on a scoreboard.
async function playersOf(env, ev, sid) {
  const ids = ev.sessions.map(function (s) { return s.id; }).filter(function (x) { return !sid || x === sid; });
  if (!ids.length) return [];
  const q = 'SELECT p.id, p.name, p.level, p.registry_id, s.session_id, b.ref, b.team FROM booking_seats s JOIN booking_players p ON p.id = s.player_id JOIN bookings b ON b.id = s.booking_id WHERE s.session_id IN (' + ids.map(function () { return '?'; }).join(',') + ') AND b.status IN ' + PLAYING + ' ORDER BY b.created_at, p.position';
  const r = await env.DB.prepare(q).bind(...ids).all();
  const rids = r.results.map(function (p) { return p.registry_id; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
  const nick = {};
  if (rids.length) { try { const n = await env.DB.prepare('SELECT id, nickname FROM registry WHERE id IN (' + rids.map(function () { return '?'; }).join(',') + ')').bind(...rids).all(); n.results.forEach(function (x) { nick[x.id] = x.nickname; }); } catch (e) { } }
  return r.results.map(function (p) {
    const reg = p.registry_id && nick[p.registry_id] ? p.registry_id : '';
    return { bookingPlayer: p.id, name: reg ? nick[reg] : p.name, registered: !!reg, level: p.level, session: p.session_id, ref: p.ref, team: p.team || '' };
  });
}
async function tablesOf(env, eventId) {
  const r = await env.DB.prepare('SELECT rkey, ti, code, view_code, seats FROM tour_tables WHERE event_id = ? ORDER BY rkey, ti').bind(eventId).all();
  const out = {};
  r.results.forEach(function (x) { (out[x.rkey] = out[x.rkey] || [])[x.ti] = { code: x.code, viewCode: x.view_code }; });
  return out;
}
function tourRow(row) {
  if (!row) return null;
  let state = null; try { state = JSON.parse(row.state); } catch (e) { state = null; }
  return { state: state, version: row.version, screenToken: row.screen_token, controlToken: row.control_token || '', updatedAt: row.updated_at, updatedBy: row.updated_by || '', sponsorsAt: row.sponsors_at || '', tablesAt: row.tables_at || '', timer: timerOf(row.timer), now: Date.now() };
}

// ---- everything the tournament page needs ----
export async function getTour(env, actor, eventId, part) {
  // the phones ask every few seconds whether anything changed: one event row and one tournament row only
  if (part === 'ping') {
    await ensureTourTables(env);
    const k = tourKey(eventId);
    const e = await env.DB.prepare('SELECT * FROM events WHERE id = ?').bind(k.ev).first();
    if (!e) return { error: 'This event was not found.', status: 404 };
    if (actor && !mayManage(actor, eventRow(e))) return NOT_YOURS;
    const x = await env.DB.prepare('SELECT version, sponsors_at, timer, tables_at FROM tournaments WHERE event_id = ?').bind(k.sid ? e.id + '~' + k.sid : e.id).first();
    return { ping: true, tour: x ? { version: x.version, sponsorsAt: x.sponsors_at || '', tablesAt: x.tables_at || '', timer: timerOf(x.timer), now: Date.now() } : null };
  }
  const g = await eventFor(env, actor, eventId, true); if (g.err) return g.err;
  const ev = g.ev, key = g.key;
  // the logos only when asked (they are the heavy part; the page asks again only when sponsorsAt changes)
  if (part === 'sponsors') {
    const x = await env.DB.prepare('SELECT sponsors, sponsors_at FROM tournaments WHERE event_id = ?').bind(key).first();
    let logos = []; try { logos = x && x.sponsors ? JSON.parse(x.sponsors) : []; } catch (e) { logos = []; }
    return { sponsors: logos, sponsorsAt: x ? x.sponsors_at || '' : '' };
  }
  const sess = function (s) { return { id: s.id, label: s.label || '', final: !!s.final, start: s.start, hours: s.hours, mode: s.mode, modeName: modeName(s.mode), gameWinds: gameWinds(s.mode), dayId: s.dayId }; };
  const event = { id: ev.id, key: key, title: ev.title, type: ev.type, place: ev.place, teamSize: ev.teamSize || 0,
    sessions: ev.sessions.filter(function (s) { return !g.sid || s.id === g.sid; }).map(sess) };
  // a team battle with several locations: each location runs its own tournament, so the page asks which one first
  if (ev.teamSize && !g.sid && ev.sessions.length > 1) return { pick: true, event: Object.assign(event, { sessions: ev.sessions.map(sess) }), role: actor.admin ? 'admin' : 'host', me: who(actor) };
  const row = await env.DB.prepare('SELECT * FROM tournaments WHERE event_id = ?').bind(key).first();
  const tour = tourRow(row); if (tour) tour.state = hideTroj(tour.state, actor.admin);
  // a final: the tournaments of the other locations (their top teams go on), the Trojan Horse hidden until revealed there
  let regions;
  const me = ev.sessions.filter(function (x) { return x.id === g.sid; })[0];
  if (me && me.final) {
    const others = ev.sessions.filter(function (x) { return !x.final; });
    regions = [];
    for (const o of others) {
      const r = await env.DB.prepare('SELECT state FROM tournaments WHERE event_id = ?').bind(ev.id + '~' + o.id).first();
      let st = null; try { st = r ? JSON.parse(r.state) : null; } catch (e) { st = null; }
      regions.push({ sid: o.id, label: o.label || '', state: hideTroj(st, actor.admin) });
    }
  }
  return {
    event: event, regions: regions,
    players: await playersOf(env, ev, g.sid),
    tour: tour,
    tables: await tablesOf(env, key),
    role: actor.admin ? 'admin' : 'host', me: who(actor),
  };
}

// ---- save the state: refused (409, with the latest copy) when someone else saved in between ----
export async function saveTour(env, actor, eventId, b) {
  const g = await eventFor(env, actor, eventId); if (g.err) return g.err;
  const ev = g.ev, key = g.key;
  if (!b || typeof b.state !== 'object' || b.state === null || Array.isArray(b.state)) return { error: 'Invalid data', status: 400 };
  // a host's save never carries the Trojan Horse: the one the admin picked stays
  if (!actor.admin && b.state.team) {
    const old = await env.DB.prepare('SELECT state FROM tournaments WHERE event_id = ?').bind(key).first();
    let os = null; try { os = old ? JSON.parse(old.state) : null; } catch (e) { os = null; }
    b.state.team = Object.assign({}, b.state.team); delete b.state.team.troj;
    if (os && os.team && os.team.troj) b.state.team.troj = os.team.troj;
    b.state.team.reveal = !!(os && os.team && os.team.reveal);   // only the admin reveals
  }
  const text = JSON.stringify(b.state);
  if (text.length > MAX_STATE) return { error: 'This tournament is too large to save.', status: 413 };
  const pub = cleanPub(b.pub);
  const row = await env.DB.prepare('SELECT version, screen_token FROM tournaments WHERE event_id = ?').bind(key).first();
  const now = nowIso(), by = who(actor);
  if (!row) {
    const token = randomToken();
    try {
      await env.DB.prepare('INSERT INTO tournaments (event_id, state, pub, version, screen_token, updated_at, updated_by) VALUES (?,?,?,?,?,?,?)').bind(key, text, pub, 1, token, now, by).run();
    } catch (e) { return conflict(env, key, actor); }
    return { ok: true, version: 1, screenToken: token, updatedAt: now };
  }
  const base = Number(b.version);
  if (base !== row.version) return conflict(env, key, actor);
  const res = await env.DB.prepare('UPDATE tournaments SET state = ?, pub = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE event_id = ? AND version = ?').bind(text, pub, now, by, key, base).run();
  if (!res.meta || res.meta.changes !== 1) return conflict(env, key, actor);
  return { ok: true, version: base + 1, screenToken: row.screen_token, updatedAt: now };
}
async function conflict(env, eventId, actor) {
  const row = await env.DB.prepare('SELECT * FROM tournaments WHERE event_id = ?').bind(eventId).first();
  const tour = tourRow(row); if (tour) tour.state = hideTroj(tour.state, actor && actor.admin);
  return { error: 'conflict', status: 409, tour: tour };
}
// ---- sponsor logos: up to 8 small images (data URLs made small by the page), each on the left or the right of the screen title ----
export async function saveSponsors(env, actor, eventId, b) {
  const g = await eventFor(env, actor, eventId); if (g.err) return g.err;
  const list = Array.isArray(b && b.logos) ? b.logos : null;
  if (!list || list.length > 8) return { error: 'Up to 8 logos.', status: 400 };
  const ok = /^data:image\/(png|webp|jpeg|svg\+xml);base64,[A-Za-z0-9+/=]+$/;
  const out = [];
  for (const x of list) {
    const img = String(x && x.img || '');
    if (!ok.test(img) || img.length > 160000) return { error: 'One of the logos is not a usable image, or it is too big.', status: 400 };
    out.push({ img: img, side: x.side === 'r' ? 'r' : 'l' });
  }
  const text = JSON.stringify(out);
  if (text.length > 900000) return { error: 'These logos are too big together. Use fewer or smaller ones.', status: 413 };
  const res = await env.DB.prepare('UPDATE tournaments SET sponsors = ?, sponsors_at = ? WHERE event_id = ?').bind(text, nowIso(), g.key).run();
  if (!res.meta || res.meta.changes !== 1) return { error: 'Save the tournament first.', status: 400 };
  return { ok: true, count: out.length };
}
// a new screen link (the old one stops working)
export async function newScreen(env, actor, eventId) {
  const g = await eventFor(env, actor, eventId); if (g.err) return g.err;
  const token = randomToken();
  const res = await env.DB.prepare('UPDATE tournaments SET screen_token = ? WHERE event_id = ?').bind(token, g.key).run();
  if (!res.meta || res.meta.changes !== 1) return { error: 'Save the tournament first.', status: 400 };
  return { ok: true, screenToken: token };
}
// the screen link with controls (Spin and Stop for the first draw): made on request, a new one makes the old one stop working
export async function newControl(env, actor, eventId) {
  const g = await eventFor(env, actor, eventId); if (g.err) return g.err;
  const token = randomToken();
  const res = await env.DB.prepare('UPDATE tournaments SET control_token = ? WHERE event_id = ?').bind(token, g.key).run();
  if (!res.meta || res.meta.changes !== 1) return { error: 'Save the tournament first.', status: 400 };
  return { ok: true, controlToken: token };
}
// what the screen with controls may change: only the first draw, only while nothing is played
function preGame(st) {
  if (!st || !st.started || st.finished || !Array.isArray(st.rounds) || st.rounds.length !== 1) return false;
  const r = st.rounds[0] || {};
  if (r.done || Object.keys(r.scores || {}).length || Object.keys(r.man || {}).length) return false;
  return !(st.fmt && Number(st.fmt.flights) > 1);
}
function idsOf(st) { return (st.players || []).map(function (p) { return p.id + '\u0001' + p.name; }).sort().join('|'); }
function seatsOf(r) { const a = []; (r.tables || []).forEach(function (t) { (t || []).forEach(function (id) { a.push(String(id)); }); }); return a.sort().join('|'); }
export async function screenAct(env, token, b) {
  await ensureTourTables(env);
  if (!token || String(token).length < 20) return { error: 'not_found', status: 404 };
  const row = await env.DB.prepare('SELECT event_id, state, version FROM tournaments WHERE control_token = ?').bind(String(token)).first();
  if (!row) return { error: 'This screen link has no controls.', status: 403 };
  if (b && b.action === 'timer') return timerAct(env, row.event_id, b);   // the timer works the whole tournament long
  if (b && b.action === 'tile') { const r = await tileSave(env, row.event_id, b.i, 'screen'); if (r.state) r.state = hideTroj(r.state, false); return r; }   // a team battle: the captain taps a tile on the screen
  if (b && b.action === 'winstep') {   // the winners screen: the next place (4th, 3rd, 2nd, 1st, then all four), or back to the start
    let st0 = null; try { st0 = JSON.parse(row.state); } catch (e) { st0 = null; }
    if (!st0 || !st0.show || st0.show.k !== 'winners') return { error: 'The TV is not showing the winners.', status: 409 };
    const step = b.reset ? 0 : Math.min(8, (Number(st0.show.step) || 0) + 1);
    st0.show = Object.assign({}, st0.show, { step: step, id: Date.now() });
    const res0 = await env.DB.prepare('UPDATE tournaments SET state = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE event_id = ? AND version = ?').bind(JSON.stringify(st0), nowIso(), 'screen', row.event_id, row.version).run();
    if (!res0.meta || res0.meta.changes !== 1) return { error: 'conflict', status: 409 };
    return { ok: true, version: row.version + 1, step: step };
  }
  let cur = null; try { cur = JSON.parse(row.state); } catch (e) { cur = null; }
  if (!preGame(cur)) return { error: 'The first round has started: the draw cannot change any more.', status: 409 };
  const made = await env.DB.prepare("SELECT COUNT(*) AS n FROM tour_tables WHERE event_id = ? AND rkey = ?").bind(row.event_id, 'r' + (cur.seed || 0) + '-0').first();
  if (made && made.n) return { error: 'The scoreboard tables of the first round are made: the draw cannot change any more.', status: 409 };
  if (Number(b && b.version) !== row.version) return { error: 'conflict', status: 409, version: row.version };
  let next = cur, pub = null;
  if (b.action === 'show') {
    const k = b.show && b.show.k;
    if (['spin', 'chart', 'draw'].indexOf(k) < 0) return { error: 'Invalid data', status: 400 };
    next = Object.assign({}, cur, { show: { k: k, r: 0, id: Date.now(), how: b.show.how === 'one' ? 'one' : undefined } });
  } else if (b.action === 'spin') {
    const st = b.state;
    // a new draw of the same tournament: the same players and settings, one round, nothing played
    if (!st || typeof st !== 'object' || !preGame(st) || idsOf(st) !== idsOf(cur) || JSON.stringify(st.fmt) !== JSON.stringify(cur.fmt)
      || seatsOf(st.rounds[0]) !== seatsOf(cur.rounds[0]) || JSON.stringify(st.score) !== JSON.stringify(cur.score)) return { error: 'This is not a new draw of this tournament.', status: 400 };
    next = st; pub = cleanPub(b.pub);
  } else return { error: 'Unknown action', status: 400 };
  const text = JSON.stringify(next);
  if (text.length > MAX_STATE) return { error: 'This tournament is too large to save.', status: 413 };
  const q = pub === null ? 'UPDATE tournaments SET state = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE event_id = ? AND version = ?'
    : 'UPDATE tournaments SET state = ?, pub = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE event_id = ? AND version = ?';
  const args = pub === null ? [text, nowIso(), 'screen', row.event_id, row.version] : [text, pub, nowIso(), 'screen', row.event_id, row.version];
  const res = await env.DB.prepare(q).bind(...args).run();
  if (!res.meta || res.meta.changes !== 1) return { error: 'conflict', status: 409 };
  return { ok: true, version: row.version + 1 };
}
// ---- a team battle's tile draw: each captain, in turn, taps one of 4 face-down wind tiles (on a phone or the screen with controls).
// The wind under the tile is picked here, at the tap, from the winds still face down; the last team gets the last tile.
// st.team.dorder: the teams in drawing order (arrival at the locations, TP order at the final); st.team.tiles: [{ x: wind 0-3, team }] per tile.
function windOf() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0]; }
function tileOn(st, i) {
  const tm = st && st.team;
  if (!st || !st.fmt || st.fmt.type !== 'team' || !tm) return { error: 'This is not a team battle.', status: 400 };
  if (st.started) return { error: 'The seating is made: the tiles cannot change any more.', status: 409 };
  const ord = Array.isArray(tm.dorder) ? tm.dorder : [];
  if (ord.length !== 4 || ord.some(function (n) { return !tm.cap || !tm.cap[n]; })) return { error: 'All 4 teams must be here with a captain before the tiles are drawn.', status: 409 };
  const tiles = Array.isArray(tm.tiles) && tm.tiles.length === 4 ? tm.tiles.slice() : [null, null, null, null];
  const n = tiles.filter(Boolean).length;
  if (n >= 4) return { error: 'All the tiles are drawn.', status: 409 };
  if (i == null || i === '' || i < 0) i = tiles.findIndex(function (t) { return !t; });
  i = Math.floor(Number(i));
  if (!(i >= 0 && i < 4) || tiles[i]) return { error: 'This tile is already open.', status: 409 };
  const free = function () { return [0, 1, 2, 3].filter(function (x) { return !tiles.some(function (t) { return t && t.x === x; }); }); };
  const f = free(); tiles[i] = { x: f[windOf() % f.length], team: ord[n] };
  const flip = [i];
  if (n === 2) { const j = tiles.findIndex(function (t) { return !t; }); tiles[j] = { x: free()[0], team: ord[3], auto: 1 }; flip.push(j); }
  return { state: Object.assign({}, st, { team: Object.assign({}, tm, { tiles: tiles }), show: { k: 'tiles', flip: flip, id: Date.now() } }) };
}
async function tileSave(env, key, i, by) {
  for (let k = 0; k < 3; k++) {
    const row = await env.DB.prepare('SELECT state, version FROM tournaments WHERE event_id = ?').bind(key).first();
    if (!row) return { error: 'Save the tournament first.', status: 400 };
    let st = null; try { st = JSON.parse(row.state); } catch (e) { st = null; }
    const r = tileOn(st, i); if (r.error) return r;
    const res = await env.DB.prepare('UPDATE tournaments SET state = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE event_id = ? AND version = ?').bind(JSON.stringify(r.state), nowIso(), by, key, row.version).run();
    if (res.meta && res.meta.changes === 1) return { ok: true, version: row.version + 1, state: r.state };
  }
  return { error: 'conflict', status: 409 };
}
export async function tileTour(env, actor, eventId, b) {
  const g = await eventFor(env, actor, eventId); if (g.err) return g.err;
  const r = await tileSave(env, g.key, b && b.i, who(actor));
  if (r.state) r.state = hideTroj(r.state, actor.admin);
  return r;
}

// ---- the session timer on the TV ----
// Kept in its own column beside the state, so starting or pausing it never clashes with a save of the tournament.
// { r: the round it runs for, min: its length in minutes, run: running or not, end: when it reaches 0 (ms, while running),
//   left: ms left (while paused, below 0 when it went over), mins: { round: minutes } remembered per round, on: shown on the TV }
function timerOf(text) { let t = null; try { t = text ? JSON.parse(text) : null; } catch (e) { t = null; } return t && typeof t === 'object' ? t : null; }
function clampMin(v) { v = Math.round(Number(v)); return isFinite(v) ? Math.max(1, Math.min(600, v)) : 90; }
export async function timerAct(env, eventId, b) {
  await ensureTourTables(env);
  const row = await env.DB.prepare('SELECT timer FROM tournaments WHERE event_id = ?').bind(eventId).first();
  if (!row) return { error: 'Save the tournament first.', status: 400 };
  const now = Date.now(), op = b && b.op;
  const t = timerOf(row.timer) || { r: 0, min: 90, run: false, left: 90 * 60000, mins: {}, on: false };
  t.mins = t.mins && typeof t.mins === 'object' ? t.mins : {};
  const left = function () { return t.run ? t.end - now : Number(t.left) || 0; };
  if (op === 'set') {   // the round and its length; a timer that runs keeps running (only its length changes)
    const r = Math.max(0, Math.min(200, Math.round(Number(b.r)) || 0)), min = clampMin(b.min);
    const was = left(), used = t.min * 60000 - was;
    if (r !== t.r) { t.r = r; t.min = min; t.run = false; t.left = min * 60000; delete t.end; }
    else { t.min = min; const l = min * 60000 - used; if (t.run) t.end = now + l; else t.left = l; }
    t.mins[r] = min;
  } else if (op === 'start') {   // start, or go on after a pause; a timer at its full length starts from the top
    if (!t.run) { t.end = now + left(); t.run = true; delete t.left; }
    t.on = true;
  } else if (op === 'pause') {
    if (t.run) { t.left = t.end - now; t.run = false; delete t.end; }
  } else if (op === 'reset') {
    t.run = false; t.left = t.min * 60000; delete t.end;
  } else if (op === 'add') {   // plus or minus whole minutes
    const d = Math.max(-60, Math.min(60, Math.round(Number(b.min)) || 0)) * 60000;
    if (t.run) t.end = (Number(t.end) || now) + d; else t.left = left() + d;
  } else if (op === 'show') {
    t.on = !!b.on;
  } else return { error: 'Unknown timer action', status: 400 };
  t.at = now;
  await env.DB.prepare('UPDATE tournaments SET timer = ? WHERE event_id = ?').bind(JSON.stringify(t), eventId).run();
  return { ok: true, timer: t, now: now };
}
export async function timerFor(env, actor, eventId, b) {
  const g = await eventFor(env, actor, eventId); if (g.err) return g.err;
  return timerAct(env, g.key, b);
}

// start over: the saved state goes (the scoreboard tables already made stay on the leaderboard day)
export async function clearTour(env, actor, eventId) {
  const g = await eventFor(env, actor, eventId); if (g.err) return g.err;
  await env.DB.prepare('DELETE FROM tournaments WHERE event_id = ?').bind(g.key).run();
  await env.DB.prepare('DELETE FROM tour_tables WHERE event_id = ?').bind(g.key).run();
  return { ok: true };
}

// The public copy for "Meja saya": names, and per round the tables with the names in seat order. Made by the tournament page.
function cleanPub(p) {
  if (!p || typeof p !== 'object') return null;
  const s = function (x, n) { return String(x == null ? '' : x).slice(0, n); };
  const out = {
    rounds: (Array.isArray(p.rounds) ? p.rounds : []).slice(0, 80).map(function (r) {
      return { label: s(r && r.label, 60), when: s(r && r.when, 40), done: !!(r && r.done), planned: !!(r && r.planned),
        tables: (Array.isArray(r && r.tables) ? r.tables : []).slice(0, 64).map(function (t) { return (Array.isArray(t) ? t : []).slice(0, 4).map(function (x) { return s(x, 60); }); }) };
    }),
    out: (Array.isArray(p.out) ? p.out : []).slice(0, 400).map(function (x) { return s(x, 60); }),
  };
  const text = JSON.stringify(out);
  return text.length > 300000 ? null : text;
}

// ---- the screen on the TV (read only, by its token) ----
export async function screenOf(env, token, part) {
  await ensureTourTables(env);
  if (!token || String(token).length < 20) return { error: 'not_found', status: 404 };
  const row = await env.DB.prepare('SELECT t.event_id, t.state, t.version, t.updated_at, t.sponsors_at, t.sponsors, t.screen_token, t.timer, e.title FROM tournaments t JOIN events e ON e.id = ' + EV_OF + ' WHERE t.screen_token = ? OR t.control_token = ?').bind(String(token), String(token)).first();
  if (!row) return { error: 'not_found', status: 404 };
  let state = null; try { state = JSON.parse(row.state); } catch (e) { state = null; }
  state = hideTroj(state, false);
  if (part === 'logos') { let logos = []; try { logos = row.sponsors ? JSON.parse(row.sponsors) : []; } catch (e) { logos = []; } return { logos: logos }; }
  const out = { title: await titleOf(env, row.event_id, row.title), version: row.version, updatedAt: row.updated_at, state: state, logosAt: row.sponsors_at || '', control: row.screen_token !== String(token), timer: timerOf(row.timer), now: Date.now() };
  // live scores: while the TV shows a round live, the scores come straight from its scoreboards (no phone has to fetch them)
  const sh = state && state.show;
  if (sh && (sh.k === 'live' || sh.k === 'standings' || sh.k === 'winners' || sh.k === 'teams') && Number.isInteger(sh.r)) {
    if (sh.k === 'winners') { try { out.best = await bestHands(env, row.event_id); } catch (e) { out.best = {}; } }
    try { out.live = (await resultsOf(env, row.event_id, 'r' + (state.seed || 0) + '-' + sh.r)).map(function (t) { return { table: t.table, hands: t.hands, done: t.done, scores: t.scores, ls: t.ls, last: t.last }; }); } catch (e) { out.live = []; }
  }
  return out;
}

// ---- "Meja saya": find a player by name ----
// /meja without an event: the tournament being played now (saved in the last 24 hours); several at once are offered to pick from
export async function seatLookup(env, eventId, q) {
  await ensureTourTables(env);
  if (!eventId || eventId === 'now') {
    const since = new Date(Date.now() - 24 * 3600e3).toISOString();
    const r = await env.DB.prepare("SELECT t.event_id, e.title FROM tournaments t JOIN events e ON e.id = " + EV_OF + " WHERE t.pub IS NOT NULL AND t.updated_at > ? AND e.status != 'draft' ORDER BY t.updated_at DESC LIMIT 5").bind(since).all();
    const live = r.results.filter(function (x) { return x; });
    if (live.length !== 1) return { event: null, ready: false, choices: await Promise.all(live.map(async function (x) { return { id: x.event_id, title: await titleOf(env, x.event_id, x.title) }; })), matches: [] };
    eventId = live[0].event_id;
  }
  const tk = tourKey(eventId);
  const ev = (await loadEvents(env, 'id = ?', [tk.ev]))[0];
  if (!ev || ev.status === 'draft') return { error: 'not_found', status: 404 };
  const row = await env.DB.prepare('SELECT pub, updated_at FROM tournaments WHERE event_id = ?').bind(tk.sid ? ev.id + '~' + tk.sid : ev.id).first();
  let pub = null; try { pub = row && row.pub ? JSON.parse(row.pub) : null; } catch (e) { pub = null; }
  const base = { event: { id: tk.sid ? ev.id + '~' + tk.sid : ev.id, title: await titleOf(env, eventId, ev.title), place: ev.place }, ready: !!(pub && pub.rounds && pub.rounds.length), updatedAt: row ? row.updated_at : null };
  const k = nameKey(q);
  if (!base.ready || k.length < 3) return Object.assign(base, { matches: [] });
  const all = {};
  pub.rounds.forEach(function (r) { r.tables.forEach(function (t) { t.forEach(function (n) { if (n) all[nameKey(n)] = n; }); }); });
  const hits = Object.keys(all).filter(function (key) {
    return key.indexOf(k) >= 0;
  }).slice(0, 6);
  const W = ['East', 'South', 'West', 'North'];
  const matches = hits.map(function (key) {
    const rounds = [];
    pub.rounds.forEach(function (r, ri) {
      r.tables.forEach(function (t, ti) {
        const seat = t.map(nameKey).indexOf(key);
        if (seat < 0) return;
        rounds.push({ round: ri, label: r.label, when: r.when, done: r.done, planned: r.planned, table: ti + 1, seat: W[seat],
          with: t.filter(function (n, i) { return i !== seat && n; }).filter(Boolean) });
      });
    });
    return { name: all[key], out: (pub.out || []).map(nameKey).indexOf(key) >= 0, rounds: rounds };
  });
  return Object.assign(base, { matches: matches });
}

// ---- scoreboard tables for one round ----
// b: { key, sessionId, mode, seg: { from, n } | null, title, tables: [{ ids: [4 player ids, East first], names: [4 names, East first] }] }
// A table already made for this round and number is kept (a second tap never makes two).
async function dayFor(env, ev, s, hostId) {
  if (s.dayId) {
    const d = await env.DB.prepare('SELECT id, label, date FROM days WHERE id = ?').bind(s.dayId).first();
    if (d) return d;
  }
  if (hostId) { for (const q of ['ALTER TABLE tables ADD COLUMN created_by TEXT', 'ALTER TABLE days ADD COLUMN created_by TEXT']) { try { await env.DB.prepare(q).run(); } catch (e) { } } }
  const date = s.start.slice(0, 10);
  const sameDay = ev.sessions.filter(function (x) { return x.start.slice(0, 10) === date; }).length > 1;
  const label = s.label ? (ev.title.slice(0, 22).trim() + ' · ' + s.label).slice(0, 40).trim() : (sameDay ? ev.title.slice(0, 33) + ' ' + s.start.slice(11, 16) : ev.title.slice(0, 40)).trim();
  const id = 'day-' + Date.now() + '-' + randomId('').slice(0, 4);
  if (hostId) await env.DB.prepare('INSERT INTO days (id, label, date, created_at, created_by) VALUES (?,?,?,?,?)').bind(id, label, date, nowIso(), hostId).run();
  else await env.DB.prepare('INSERT INTO days (id, label, date, created_at) VALUES (?,?,?,?)').bind(id, label, date, nowIso()).run();
  await env.DB.prepare('UPDATE event_sessions SET day_id = ? WHERE id = ?').bind(id, s.id).run();
  return { id: id, label: label, date: date };
}
export async function makeTables(env, actor, eventId, b) {
  const g = await eventFor(env, actor, eventId, true); if (g.err) return g.err;
  const ev = g.ev, tkey = g.key;
  const key = String(b && b.key || '').slice(0, 40);
  if (!/^[A-Za-z0-9:_-]{1,40}$/.test(key)) return { error: 'Invalid round', status: 400 };
  const s = ev.sessions.filter(function (x) { return x.id === (g.sid || String(b.sessionId)); })[0] || ev.sessions[0];
  if (!s) return { error: 'This event has no session.', status: 400 };
  const mode = T.exists(b.mode) ? b.mode : (T.exists(s.mode) ? s.mode : 'casual');
  if ((T.current(mode) || {}).pay === undefined) return { error: 'Unknown game mode', status: 400 };
  let seg = null;
  if (b.seg && Number.isInteger(b.seg.from) && Number.isInteger(b.seg.n)) {
    const gw = gameWinds(mode), from = b.seg.from, n = b.seg.n;
    if (from >= 0 && from < gw && n >= 1 && from + n <= gw && !(from === 0 && n === gw)) seg = { from: from, n: n };
  }
  const list = Array.isArray(b.tables) ? b.tables.slice(0, 64) : [];
  if (!list.length) return { error: 'There are no tables to make.', status: 400 };
  const hostId = actor.host ? actor.host.id : null;
  const day = await dayFor(env, ev, s, hostId);
  const have = await env.DB.prepare('SELECT ti FROM tour_tables WHERE event_id = ? AND rkey = ?').bind(tkey, key).all();
  const made = {}; have.results.forEach(function (x) { made[x.ti] = 1; });
  let reg = new Map();
  try { await ensureRegistryTables(env); const n = await env.DB.prepare('SELECT name_key, registry_id FROM registry_names').all(); n.results.forEach(function (x) { reg.set(x.name_key, x.registry_id); }); } catch (e) { reg = null; }
  const rot = (T.current(mode) || {}).seat === 'host' && !!(T.current(mode) || {}).seatDefault;
  const SEAT_ORDER = [[0, 1, 2, 3], [1, 0, 3, 2], [2, 3, 1, 0], [3, 2, 0, 1]];
  // the seat (0-3 on the scoreboard) of each wind at the start of the part: with MCR seat rotation the West round's East is seat 2, and so on
  const seatOf = seg && rot ? SEAT_ORDER[seg.from] : [0, 1, 2, 3];
  const title = String(b.title || '').slice(0, 40);
  for (let ti = 0; ti < list.length; ti++) {
    if (made[ti]) continue;
    const t = list[ti] || {}, wn = (Array.isArray(t.names) ? t.names : []).slice(0, 4).map(function (x) { return String(x || '').trim().slice(0, 30); });
    const wi = (Array.isArray(t.ids) ? t.ids : []).slice(0, 4).map(function (x) { return String(x || '').slice(0, 20); });
    while (wn.length < 4) wn.push(''); while (wi.length < 4) wi.push('');
    const names = ['', '', '', ''], ids = ['', '', '', ''];
    for (let i = 0; i < 4; i++) { names[seatOf[i]] = wn[i]; ids[seatOf[i]] = wi[i]; }
    if (!names.some(function (x) { return x; })) continue;
    const label = 'Table ' + (ti + 1);
    const tour = (title ? title + ' · ' : '') + label;
    const row = await createTableRow(env, { id: day.id, date: day.date }, label, names, hostId, mode, { seg: seg, tour: tour });
    try { await env.DB.prepare('INSERT INTO tour_tables (event_id, rkey, ti, table_id, code, view_code, seats, created_at) VALUES (?,?,?,?,?,?,?,?)').bind(tkey, key, ti, row.id, row.code, row.view_code, JSON.stringify(ids), nowIso()).run(); }
    catch (e) { await env.DB.prepare('DELETE FROM tables WHERE id = ?').bind(row.id).run(); continue; }   // made at the same moment from another phone
    if (reg) {
      const now = nowIso();
      for (let i = 0; i < 4; i++) {
        if (!names[i]) continue;
        const k = nameKey(names[i]);
        if (!reg.has(k)) continue;
        try { await env.DB.prepare('INSERT INTO registry_seats (table_id, seat, name_key, registry_id, created_at) VALUES (?,?,?,?,?) ON CONFLICT(table_id, seat) DO UPDATE SET name_key=excluded.name_key, registry_id=excluded.registry_id').bind(row.id, i, k, reg.get(k), now).run(); } catch (e) { }
      }
    }
  }
  try { await env.DB.prepare('UPDATE tournaments SET tables_at = ? WHERE event_id = ?').bind(nowIso(), tkey).run(); } catch (e) { }   // the other phones see new scoreboards at their next check
  const all = await tablesOf(env, tkey);
  return { ok: true, tables: all[key] || [], dayId: day.id };
}

// ---- the tournament's statistics, for the helper's Stats tab ----
export async function tourStats(env, actor, eventId) {
  const g = await eventFor(env, actor, eventId); if (g.err) return g.err;
  return statsFor(env, g.key);
}

// ---- the scores of a round's scoreboard tables, per player id (the scorer's totals; a finished table says so) ----
export async function tableResults(env, actor, eventId, key) {
  const g = await eventFor(env, actor, eventId); if (g.err) return g.err;
  return { ok: true, tables: await resultsOf(env, g.key, key) };
}
// the tiles of a winning hand when they were picked (Pick Tiles): { h: hand, m: melds, w: winning tile, f: flowers }, kept small
function tilesOf(ev, i) {
  const t = ev.tiles && (ev.tiles[i] || ev.tiles[String(i)]);
  if (!t || !Array.isArray(t.h)) return null;
  const n = function (x) { x = Number(x); return Number.isInteger(x) && x >= 0 && x < 42 ? x : null; };
  return { h: t.h.map(n).filter(function (x) { return x !== null; }).slice(0, 18), m: (Array.isArray(t.m) ? t.m : []).slice(0, 5).map(function (m) { return [String(m && m[0] || '').slice(0, 1), n(m && m[1]), m && m[2] ? 1 : 0]; }).filter(function (m) { return m[1] !== null; }), w: n(t.w), f: (Array.isArray(t.f) ? t.f : []).map(n).filter(function (x) { return x !== null; }).slice(0, 8) };
}
// Who sits in each seat of a scoreboard: the seats were filled with the tournament's players when the table was made.
// When someone corrects a name on the scoreboard (two players were in each other's seats), the score must follow the name:
// a scoreboard name that is exactly one tournament player's name (case and spaces aside) gives that seat to that player.
function nkey(v) { return String(v == null ? '' : v).trim().replace(/\s+/g, ' ').toLowerCase(); }
async function namesOf(env, eventId) {
  const m = {};
  try {
    const row = await env.DB.prepare('SELECT state FROM tournaments WHERE event_id = ?').bind(eventId).first();
    const st = row ? JSON.parse(row.state) : null;
    ((st && st.players) || []).forEach(function (p) { if (!p || p.id == null) return; const k = nkey(p.name); if (!k) return; (m[k] = m[k] || []).push(String(p.id)); });
  } catch (e) { }
  return m;
}
function byName(ids, game, names) {
  const sn = Array.isArray(game && game.names) ? game.names : [];
  const out = (ids || []).slice(0, 4); while (out.length < 4) out.push('');
  const pick = [0, 1, 2, 3].map(function (i) { const hit = names[nkey(sn[i])]; return hit && hit.length === 1 ? hit[0] : null; });
  // use the names only when they name four different players (or leave a seat to its first player): no player may end up twice
  const seen = {}; let ok = true;
  pick.forEach(function (id, i) { const v = id || out[i]; if (!v) return; if (seen[v]) ok = false; seen[v] = 1; });
  return ok ? pick.map(function (id, i) { return id || out[i]; }) : out;
}
// the biggest hand each player won in the whole tournament (all its scoreboards): the points and the patterns, for the winners screen
async function bestHands(env, eventId) {
  const names = await namesOf(env, eventId);
  const r = await env.DB.prepare('SELECT x.seats, t.rounds FROM tour_tables x JOIN tables t ON t.id = x.table_id WHERE x.event_id = ?').bind(eventId).all();
  const best = {};
  r.results.forEach(function (x) {
    let ids = [], game = {}; try { ids = JSON.parse(x.seats); game = JSON.parse(x.rounds); } catch (e) { return; }
    ids = byName(ids, game, names);
    const cfg = modeConfig(game), rp = replay(game.events || [], cfg), rii = cfg.rs && cfg.rs.pay === 'riichi';
    rp.hands.forEach(function (h) {
      if (h.late) return;
      const ev = (game.events || [])[h.i] || {}, pats = h.patterns || ev.patterns || {};
      (h.winners || []).forEach(function (i) {
        const id = ids[i]; if (!id) return;
        const d = Math.round((Number(h.deltas && h.deltas[i]) || 0) / (rii ? 1000 : 1) * 100) / 100;
        if (d <= 0 || (best[id] && best[id].d >= d)) return;
        const pk = pats[i] || pats[String(i)] || {};
        best[id] = { d: d, p: (Array.isArray(pk.counted) ? pk.counted : []).map(function (c) { return String(c && c.label || '').slice(0, 40); }).filter(Boolean).slice(0, 5) };
      });
    });
  });
  return best;
}
async function resultsOf(env, eventId, key) {
  const names = await namesOf(env, eventId);
  const r = await env.DB.prepare('SELECT x.ti, x.seats, x.code, t.rounds FROM tour_tables x JOIN tables t ON t.id = x.table_id WHERE x.event_id = ? AND x.rkey = ?').bind(eventId, String(key || '')).all();
  const out = [];
  r.results.forEach(function (x) {
    let ids = [], game = {}; try { ids = JSON.parse(x.seats); game = JSON.parse(x.rounds); } catch (e) { return; }
    ids = byName(ids, game, names);
    const cfg = modeConfig(game), rp = replay(game.events || [], cfg), tot = [0, 0, 0, 0];
    rp.hands.forEach(function (h) { if (!h.late) h.deltas.forEach(function (v, i) { tot[i] += v; }); });
    let shown = tot;
    if (cfg.rs && cfg.rs.pay === 'riichi') { const st = (cfg.riichi && cfg.riichi.start) || 30000; shown = T.riichiFinal(tot.map(function (v) { return v + st; }), rp.chombo, st).map(function (f) { return f.total; }); }
    const scores = {}, ls = {};
    ids.forEach(function (id, i) { if (id) scores[id] = Math.round(shown[i] * 100) / 100; });
    // the parts of the TBT League Score, per player: each wind round played (placement curve, net), hands won and played, points per win (capped at 144)
    try {
      const sg = scoreGame(game.names || [], game), played = sg.rounds.filter(function (w) { return w.hands.length; });
      ids.forEach(function (id, i) {
        if (!id) return;
        const n = sg.names[i]; let wv = 0, wn = 0, di = 0;
        played.forEach(function (w) { w.hands.forEach(function (h) { if (h.winners.length && h.winners.indexOf(i) < 0 && h.disc === i) di++; if (h.winners.indexOf(i) >= 0) { const v = h.deltas[i]; if (typeof v === 'number' && v > 0) { wv += Math.min(v, 144); wn++; } } }); });
        ls[id] = { wr: played.map(function (w) { return [Math.round((w.placementCurve[n] || 0) * 100) / 100, Math.round((w.nets[n] || 0) * 100) / 100]; }),
          won: played.reduce(function (s2, w) { return s2 + (w.handsWon[n] || 0); }, 0), hands: played.reduce(function (s2, w) { return s2 + w.totalHands; }, 0), wv: wv, wn: wn, di: di };
      });
    } catch (e) { }
    // the last hand played: who won it, the points it brought and its patterns (for "New leader" on the TV)
    let last = null;
    try {
      const hs = rp.hands.filter(function (h) { return !h.late; }), lh = hs[hs.length - 1];
      if (lh) {
        const ev = (game.events || [])[lh.i] || {}, pats = lh.patterns || ev.patterns || {};
        last = { n: hs.length, w: (lh.winners || []).filter(function (i) { return ids[i]; }).map(function (i) {
          const pk = pats[i] || pats[String(i)] || {};
          const rii = cfg.rs && cfg.rs.pay === 'riichi';   // Riichi: points in thousands, as its scores are shown
          return { id: ids[i], d: Math.round((Number(lh.deltas && lh.deltas[i]) || 0) / (rii ? 1000 : 1) * 100) / 100, p: (Array.isArray(pk.counted) ? pk.counted : []).map(function (c) { return String(c && c.label || '').slice(0, 40); }).filter(Boolean).slice(0, 4), t: tilesOf(ev, i), pt: (ev.pts && ev.pts[i] != null) ? Number(ev.pts[i]) || 0 : (ev.pts && ev.pts[String(i)] != null ? Number(ev.pts[String(i)]) || 0 : null) };   // pt: the points of the hand itself (its patterns), d: what it brought
        }) };
      }
    } catch (e) { last = null; }
    out.push({ table: x.ti, code: x.code, hands: rp.hands.filter(function (h) { return !h.late; }).length, done: !!rp.done || !!game.lockedAt, scores: scores, ls: ls, last: last });
  });
  return out;
}
