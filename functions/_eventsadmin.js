import { T } from './_scoring.js';
import { cleanText, normWhatsapp, normInstagram, nameKey, ensureRegistryTables } from './_players.js';
import { createTableRow } from './_tables.js';
import { ensureEventTables, expireNow, loadEvents, takenBySession, cleanBanks, validStart, randomId, randomToken, newRef, nowIso, pickCode, registryByWa, eventBookings, goingOf, bookingView, waitlistOf,
  TYPES, MODES, LEVELS, ACTIVE, HOLD_MINUTES, MAX_PLAYERS } from './_events.js';

// Managing events, for the admin (every event) and for hosts (only the events the admin made them host of).
// The admin pages call /api/admin/... with the admin password; a host's browser calls /api/host/... with the host login.
// Both end up here with an "actor": { admin: true } or { host: { id, nickname } }.
// A host may do everything the admin does for their events, except choose the hosts and make new events.

export function mayManage(actor, ev) { return !!(actor.admin || (actor.host && ev && (ev.hosts || []).indexOf(actor.host.id) >= 0)); }
const NOT_YOURS = { error: 'You are not a host of this event.', status: 403 };

// ---- list ----
export async function listEvents(env, actor) {
  await ensureEventTables(env);
  await expireNow(env);
  let list = await loadEvents(env, '', []);
  if (!actor.admin) list = list.filter(function (e) { return mayManage(actor, e); });
  const counts = await env.DB.prepare('SELECT event_id, status, COUNT(*) AS n FROM bookings GROUP BY event_id, status').all();
  const by = {};
  counts.results.forEach(function (r) { (by[r.event_id] = by[r.event_id] || {})[r.status] = r.n; });
  const refunds = await env.DB.prepare('SELECT event_id, COUNT(*) AS n FROM bookings WHERE refund > 0 GROUP BY event_id').all();
  const rf = {}; refunds.results.forEach(function (r) { rf[r.event_id] = r.n; });
  let wl = {};
  try { const w = await env.DB.prepare("SELECT event_id, COUNT(*) AS n FROM event_waitlist WHERE status IN ('waiting','offered') GROUP BY event_id").all(); w.results.forEach(function (r) { wl[r.event_id] = r.n; }); } catch (e) { }
  list.forEach(function (e) { e.bookings = by[e.id] || {}; e.refunds = rf[e.id] || 0; e.waiting = wl[e.id] || 0; });
  list.sort(function (a, b) { return b.sessions.length && a.sessions.length ? b.sessions[0].start.localeCompare(a.sessions[0].start) : 0; });
  const out = { events: list, role: actor.admin ? 'admin' : 'host', me: actor.host ? actor.host.nickname : '' };
  if (actor.admin) {
    // what a new event starts from: the bank accounts and contact of the latest one
    const last = list.slice().sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); })[0];
    out.defaults = last ? { banks: last.banks, contactWa: last.contactWa, place: last.place } : { banks: [], contactWa: '', place: '' };
    out.hostOptions = await hostOptions(env);
  }
  return out;
}
// players who have a host account (made on the Players page)
async function hostOptions(env) {
  try {
    const r = await env.DB.prepare('SELECT h.registry_id AS id, r.nickname FROM registry_hosts h JOIN registry r ON r.id = h.registry_id').all();
    return r.results.sort(function (a, b) { return a.nickname.toLowerCase() < b.nickname.toLowerCase() ? -1 : 1; });
  } catch (e) { return []; }
}

// ---- one event with every booking ----
export async function getEvent(env, actor, id) {
  await ensureEventTables(env);
  await expireNow(env);
  const ev = (await loadEvents(env, 'id = ?', [String(id)]))[0];
  if (!ev) return { error: 'This event was not found.', status: 404 };
  if (!mayManage(actor, ev)) return NOT_YOURS;
  ev.bookingList = await eventBookings(env, ev);
  ev.going = await goingOf(env, ev.id);
  ev.waitlist = await waitlistOf(env, ev.id);
  // the player list, for adding a booking by hand: names only (the number and Instagram are filled in by the server)
  try {
    const r = await env.DB.prepare('SELECT id, nickname, full_name FROM registry').all();
    ev.registry = r.results.map(function (x) { return { id: x.id, nickname: x.nickname, fullName: x.full_name || '' }; });
  } catch (e) { ev.registry = []; }
  if (actor.admin) ev.hostOptions = await hostOptions(env);
  ev.role = actor.admin ? 'admin' : 'host';
  return ev;
}

// ---- make or change an event ----
export async function saveEvent(env, actor, b) {
  await ensureEventTables(env);
  await expireNow(env);
  if (!b.id && !actor.admin) return { error: 'Only the admin makes new events.', status: 403 };
  const type = TYPES.indexOf(b.type) >= 0 ? b.type : 'other';
  const title = cleanText(b.title, 80);
  if (title.length < 3) return { error: 'Give the event a title.', status: 400 };
  const status = ['draft', 'published'].indexOf(b.status) >= 0 ? b.status : 'draft';
  const contact = b.contactWa ? normWhatsapp(b.contactWa) : '';
  if (contact === null) return { error: 'The contact WhatsApp number is not valid.', status: 400 };
  const banks = cleanBanks(b.banks);
  const closeHours = Math.max(0, Math.min(72, Number(b.closeHours) || 0));
  const teamSize = Math.floor(Number(b.teamSize) || 0) >= 2 ? Math.min(8, Math.floor(Number(b.teamSize))) : 0;   // 0: people book one by one
  const raw = Array.isArray(b.sessions) ? b.sessions.slice(0, 20) : [];
  if (!raw.length) return { error: 'Add at least one session.', status: 400 };
  const sessions = [];
  for (let i = 0; i < raw.length; i++) {
    const s = raw[i] || {}, n = 'Session ' + (i + 1);
    const start = String(s.start || '');
    if (!validStart(start)) return { error: n + ': pick a date and a start time.', status: 400 };
    const hours = Math.round((Number(s.hours) || 0) * 4) / 4;
    if (hours <= 0 || hours > 24) return { error: n + ': the length is not right.', status: 400 };
    const seats = Math.floor(Number(s.seats));
    if (!(seats >= 1 && seats <= 400)) return { error: n + ': seats must be between 1 and 400.', status: 400 };
    if (b.fours && seats % 4) return { error: n + ': with "Seats in fours" on, seats must be a multiple of 4.', status: 400 };
    const fin = !!(teamSize && s.final);
    if (teamSize && !fin && seats % teamSize) return { error: n + ': with teams of ' + teamSize + ', seats must be a multiple of ' + teamSize + ' (teams × ' + teamSize + ').', status: 400 };
    const price = Math.floor(Number(s.price) || 0);
    if (price < 0 || price > 100000000) return { error: n + ': the price is not right.', status: 400 };
    const levels = (Array.isArray(s.levels) ? s.levels : []).filter(function (l) { return LEVELS.indexOf(l) >= 0; });
    if (Array.isArray(s.levels) && !levels.length) return { error: n + ': pick at least one level.', status: 400 };
    const mode = (MODES.indexOf(s.mode) >= 0 || T.exists(s.mode)) ? s.mode : 'default';   // 'chicken' is a session-only label for now
    sessions.push({ id: s.id ? String(s.id) : '', start: start, hours: hours, seats: seats, price: price, levels: levels.length === LEVELS.length ? [] : levels, mode: mode, label: cleanText(s.label, 60), final: fin ? 1 : 0 });
  }
  if (status === 'published' && sessions.some(function (s) { return s.price > 0; }) && !banks.length && !b.venuePay) return { error: 'Add a bank account so people can transfer.', status: 400 };

  const at = nowIso(), id = b.id ? String(b.id) : randomId('ev'), stmts = [];
  const place = cleanText(b.place, 120), about = String(b.about || '').trim().slice(0, 2000);
  if (b.id) {
    const cur = (await loadEvents(env, 'id = ?', [id]))[0];
    if (!cur) return { error: 'This event was not found.', status: 404 };
    if (!mayManage(actor, cur)) return NOT_YOURS;
    const taken = await takenBySession(env, cur.sessions.map(function (s) { return s.id; }));
    const keep = {}; sessions.forEach(function (s) { if (s.id) keep[s.id] = s; });
    for (const s of cur.sessions) {
      if (!keep[s.id] && taken[s.id]) return { error: 'The session on ' + s.start.replace('T', ' ') + ' has ' + taken[s.id] + ' booked seat' + (taken[s.id] === 1 ? '' : 's') + ', so it cannot be removed. Remove those bookings first.', status: 409 };
      if (keep[s.id] && keep[s.id].seats < (taken[s.id] || 0)) return { error: 'The session on ' + s.start.replace('T', ' ') + ' already has ' + taken[s.id] + ' booked seats, more than ' + keep[s.id].seats + '.', status: 409 };
    }
    const known = {}; cur.sessions.forEach(function (s) { known[s.id] = 1; });
    if (sessions.some(function (s) { return s.id && !known[s.id]; })) return { error: 'A session was not found. Reload the page.', status: 409 };
    // only the admin chooses the hosts; a host saving the event keeps the list as it is
    const hosts = actor.admin && Array.isArray(b.hosts) ? await cleanHosts(env, b.hosts) : cur.hosts;
    stmts.push(env.DB.prepare('UPDATE events SET type=?, title=?, place=?, about=?, contact_wa=?, banks=?, venue_pay=?, fours=?, show_going=?, close_hours=?, status=?, hosts=?, updated_at=? WHERE id=?')
      .bind(type, title, place, about, contact || null, JSON.stringify(banks), b.venuePay ? 1 : 0, b.fours ? 1 : 0, b.showGoing ? 1 : 0, closeHours, status, JSON.stringify(hosts), at, id));
    cur.sessions.forEach(function (s) { if (!keep[s.id]) stmts.push(env.DB.prepare('DELETE FROM event_sessions WHERE id = ?').bind(s.id)); });
  } else {
    const hosts = Array.isArray(b.hosts) ? await cleanHosts(env, b.hosts) : [];
    stmts.push(env.DB.prepare('INSERT INTO events (id, type, title, place, about, contact_wa, banks, venue_pay, fours, show_going, close_hours, status, hosts, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(id, type, title, place, about, contact || null, JSON.stringify(banks), b.venuePay ? 1 : 0, b.fours ? 1 : 0, b.showGoing ? 1 : 0, closeHours, status, JSON.stringify(hosts), at, at));
  }
  sessions.forEach(function (s, i) {
    if (s.id) stmts.push(env.DB.prepare('UPDATE event_sessions SET position=?, start=?, hours=?, seats=?, price=?, levels=?, mode=?, label=?, final=? WHERE id=? AND event_id=?').bind(i, s.start, s.hours, s.seats, s.price, JSON.stringify(s.levels), s.mode, s.label || null, s.final, s.id, id));
    else stmts.push(env.DB.prepare('INSERT INTO event_sessions (id, event_id, position, start, hours, seats, price, levels, mode, label, final) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(randomId('es'), id, i, s.start, s.hours, s.seats, s.price, JSON.stringify(s.levels), s.mode, s.label || null, s.final));
  });
  stmts.push(env.DB.prepare('UPDATE events SET team_size = ? WHERE id = ?').bind(teamSize, id));
  await env.DB.batch(stmts);
  return { ok: true, id: id };
}
async function cleanHosts(env, ids) {
  const opts = await hostOptions(env), ok = {};
  opts.forEach(function (h) { ok[h.id] = 1; });
  return ids.map(String).filter(function (x, i, a) { return ok[x] && a.indexOf(x) === i; }).slice(0, 20);
}

// ---- what is done with one booking ----
export async function bookingAction(env, actor, bookingId, body) {
  await ensureEventTables(env);
  await expireNow(env);
  const b = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(String(bookingId)).first();
  if (!b) return { error: 'This booking was not found.', status: 404 };
  const ev = (await loadEvents(env, 'id = ?', [b.event_id]))[0];
  if (!mayManage(actor, ev)) return NOT_YOURS;
  const v = await bookingView(env, b, true);
  const active = ACTIVE.indexOf(b.status) >= 0, at = nowIso(), a = body && body.action;
  // what has been paid so far: a confirmed transfer (or one the booker says is sent), a venue booking marked paid, or what was written when it was added by hand
  const paidNow = b.paid_amount || ((b.status === 'confirmed' || b.status === 'review') && b.pay !== 'free' ? (b.pay === 'transfer' ? v.total + b.code : v.total) : 0);
  if (a === 'confirm') {
    if (['held', 'review', 'rejected', 'venue'].indexOf(b.status) < 0) return { error: 'This booking cannot be confirmed now.', status: 409 };
    await env.DB.prepare("UPDATE bookings SET status = 'confirmed', confirmed_at = ?, hold_until = NULL WHERE id = ?").bind(at, b.id).run();
  } else if (a === 'notfound') {
    if (b.status !== 'review') return { error: 'Only a booking marked as transferred can be marked not found.', status: 409 };
    await env.DB.prepare("UPDATE bookings SET status = 'rejected', hold_until = ? WHERE id = ?").bind(new Date(Date.now() + HOLD_MINUTES * 60e3).toISOString(), b.id).run();
  } else if (a === 'remove') {
    if (!active) return { error: 'This booking is not active.', status: 409 };
    // what is still paid for: the players left in the booking (a player taken out earlier had their own part refunded)
    const refund = body.refund && paidNow ? (b.pay === 'manual' ? Math.min(paidNow, v.total) : v.total + (b.pay === 'transfer' ? b.code : 0)) : 0;
    await env.DB.prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ?, reason = ?, refund = refund + ? WHERE id = ?").bind(at, cleanText(body.reason, 60) || 'Removed by the admin', refund, b.id).run();
  } else if (a === 'removePlayer') {
    if (!active) return { error: 'This booking is not active.', status: 409 };
    const p = v.players.filter(function (x) { return x.id === String(body.player || ''); })[0];
    if (!p) return { error: 'This player was not found in the booking.', status: 404 };
    if (v.players.length < 2) return { error: 'This is the only player. Remove the whole booking instead.', status: 409 };
    const prices = {}; v.event.sessions.forEach(function (s) { prices[s.id] = s.price; });
    const cost = p.sessions.reduce(function (t, id) { return t + (prices[id] || 0); }, 0);
    const removed = v.removed.concat(p.name);
    const stmts = [env.DB.prepare('DELETE FROM booking_seats WHERE booking_id = ? AND player_id = ?').bind(b.id, p.id)];
    if (paidNow) stmts.push(env.DB.prepare('UPDATE bookings SET paid_amount = ?, refund = refund + ?, removed = ?, amount = ? WHERE id = ?').bind(paidNow, body.refund ? cost : 0, JSON.stringify(removed), v.total - cost, b.id));
    else stmts.push(env.DB.prepare('UPDATE bookings SET removed = ?, amount = ? WHERE id = ?').bind(JSON.stringify(removed), v.total - cost, b.id));
    await env.DB.batch(stmts);
  } else if (a === 'movePlayer') {
    // move one player to other sessions of the same event (another time or another game mode)
    if (!active) return { error: 'This booking is not active.', status: 409 };
    const p = v.players.filter(function (x) { return x.id === String(body.player || ''); })[0];
    if (!p) return { error: 'This player was not found in the booking.', status: 404 };
    const byId = {}; ev.sessions.forEach(function (s) { byId[s.id] = s; });
    const to = (Array.isArray(body.sessions) ? body.sessions : []).map(String).filter(function (id, i, arr) { return byId[id] && arr.indexOf(id) === i; });
    if (!to.length) return { error: 'Pick at least one session.', status: 400 };
    const added = to.filter(function (id) { return p.sessions.indexOf(id) < 0; }), gone = p.sessions.filter(function (id) { return to.indexOf(id) < 0; });
    if (!added.length && !gone.length) return { error: 'Nothing changed.', status: 400 };
    if (!body.over) {
      for (const id of added) { const s = byId[id]; if (s.taken + 1 > s.seats) return { error: 'The session at ' + s.start.slice(11, 16) + ' (' + (T.exists(s.mode) ? T.current(s.mode).short : s.mode === 'chicken' ? 'Chicken Hand' : s.mode) + ') is full. Tick "Allow over the seat limit" to move them anyway.', status: 409 }; }
    }
    const cost = function (ids) { return ids.reduce(function (t, id) { return t + (byId[id] ? byId[id].price : 0); }, 0); };
    const diff = cost(to) - cost(p.sessions);
    const stmts = [env.DB.prepare('DELETE FROM booking_seats WHERE booking_id = ? AND player_id = ?').bind(b.id, p.id)];
    to.forEach(function (id) { stmts.push(env.DB.prepare('INSERT INTO booking_seats (booking_id, player_id, session_id) VALUES (?,?,?)').bind(b.id, p.id, id)); });
    let memo = b.note || '';
    if (paidNow && diff > 0 && paidNow < v.total + diff + (b.pay === 'transfer' ? b.code : 0)) memo = (memo ? memo + ' | ' : '') + p.name + ' moved: owes Rp ' + (v.total + diff + (b.pay === 'transfer' ? b.code : 0) - paidNow).toLocaleString('id-ID') + ' more';
    // a booking already paid keeps what was paid; a cheaper move may become a refund, a dearer one is noted to collect
    if (paidNow) stmts.push(env.DB.prepare('UPDATE bookings SET paid_amount = ?, refund = refund + ?, amount = ?, note = ? WHERE id = ?').bind(paidNow, diff < 0 && body.refund ? Math.min(-diff, Math.max(0, paidNow - (v.total + diff))) : 0, v.total + diff, memo.slice(0, 300), b.id));
    else stmts.push(env.DB.prepare('UPDATE bookings SET amount = ? WHERE id = ?').bind(v.total + diff, b.id));
    await env.DB.batch(stmts);
  } else if (a === 'editPlayer') {
    // the admin or a host corrects a player: name, WhatsApp, Instagram, level, and who they are (a TBT player, or a guest)
    const p = v.players.filter(function (x) { return x.id === String(body.player || ''); })[0];
    if (!p) return { error: 'This player was not found in the booking.', status: 404 };
    const name = cleanText(body.name, 40);
    if (!name) return { error: 'The name is required.', status: 400 };
    if (b.team && v.players.some(function (x) { return x.id !== p.id && x.name.trim().toLowerCase() === name.toLowerCase(); })) return { error: 'Another player in this team already has this name.', status: 409 };
    let rid = body.registryId ? String(body.registryId) : '', reg = null;
    if (rid) { reg = await env.DB.prepare('SELECT id, whatsapp, instagram FROM registry WHERE id = ?').bind(rid).first(); if (!reg) return { error: 'This TBT player was not found.', status: 404 }; }
    let wa = '';
    if (body.wa && String(body.wa).trim()) {
      wa = normWhatsapp(body.wa);
      // the number already in the booking, left as it was, stays (even an old one the check would not take now)
      const dig = String(body.wa).replace(/\D/g, ''), old = String(p.wa || '').replace(/\D/g, '');
      if (!wa && old && (dig === old || dig === old.replace(/^62/, '0'))) wa = p.wa;
      if (!wa) return { error: 'This WhatsApp number is not valid.', status: 400 };
    }
    else if (reg) wa = reg.whatsapp || '';
    if (wa && v.players.some(function (x) { return x.id !== p.id && x.wa && normWhatsapp(x.wa) === wa; })) return { error: 'This WhatsApp number is already in the booking.', status: 409 };
    if (b.team && p.position === 0 && !wa) return { error: 'The team\u2019s contact needs a WhatsApp number.', status: 400 };
    let ig = body.ig ? normInstagram(body.ig) : (reg ? reg.instagram || '' : '');
    if (ig === null) return { error: 'This Instagram username is not valid.', status: 400 };
    const level = LEVELS.indexOf(body.level) >= 0 ? body.level : '';
    // no TBT player picked: a registered WhatsApp number still links them (as for an online booking), otherwise a guest
    if (!rid && wa && !body.guest) { const byWa = await registryByWa(env, [wa]); rid = byWa[wa] || ''; }
    await env.DB.prepare('UPDATE booking_players SET name = ?, wa = ?, ig = ?, level = ?, registry_id = ? WHERE id = ? AND booking_id = ?').bind(name, wa, ig || null, level, rid || null, p.id, b.id).run();
  } else if (a === 'editTeam') {
    if (!b.team) return { error: 'This is not a team booking.', status: 400 };
    const team = String(body.team || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    if (team.length < 2) return { error: 'Give the team a name.', status: 400 };
    const same = await env.DB.prepare("SELECT 1 AS x FROM bookings WHERE event_id = ? AND id != ? AND team IS NOT NULL AND LOWER(team) = ? AND status IN ('held','review','rejected','confirmed','venue') LIMIT 1").bind(b.event_id, b.id, team.toLowerCase()).first();
    if (same) return { error: 'Another team already uses the name ' + team + '.', status: 409 };
    await env.DB.prepare('UPDATE bookings SET team = ? WHERE id = ?').bind(team, b.id).run();
  } else if (a === 'refunded') {
    await env.DB.prepare('UPDATE bookings SET refund = 0 WHERE id = ?').bind(b.id).run();
  } else {
    return { error: 'Unknown action', status: 400 };
  }
  const fresh = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(b.id).first();
  return bookingView(env, fresh, true);
}

// ---- a booking added by hand (WhatsApp, Instagram DM, walk-in) ----
// { source: 'wa'|'ig'|'walk'|'other', players: [{ name, wa?, ig?, level?, sessions, registryId? }], pay: 'paid'|'link'|'venue'|'free', paid?, over?, note? }
// WhatsApp and level may be left out. "Over" lets a walk-in in when a session is full. Paying at the venue is fine for guests here.
const SOURCES = ['wa', 'ig', 'walk', 'other'];
export async function addBooking(env, actor, eventId, b) {
  await ensureEventTables(env);
  await expireNow(env);
  const ev = (await loadEvents(env, 'id = ?', [String(eventId)]))[0];
  if (!ev) return { error: 'This event was not found.', status: 404 };
  if (!mayManage(actor, ev)) return NOT_YOURS;
  const byId = {}; ev.sessions.forEach(function (s) { byId[s.id] = s; });
  const list = Array.isArray(b.players) ? b.players : [];
  if (!list.length) return { error: 'Add at least one player.', status: 400 };
  if (list.length > MAX_PLAYERS) return { error: 'Up to ' + MAX_PLAYERS + ' people per booking.', status: 400 };
  // players picked from the list: their registered number and Instagram fill what was left empty
  const regInfo = {}, pickIds = list.map(function (p) { return p && p.registryId ? String(p.registryId) : ''; }).filter(Boolean);
  if (pickIds.length) { try { const r = await env.DB.prepare('SELECT id, whatsapp, instagram FROM registry WHERE id IN (' + pickIds.map(function () { return '?'; }).join(',') + ')').bind(...pickIds).all(); r.results.forEach(function (x) { regInfo[x.id] = { wa: x.whatsapp || '', ig: x.instagram || '' }; }); } catch (e) { } }
  const players = [], waSeen = {};
  for (let i = 0; i < list.length; i++) {
    const p = list[i] || {}, who = 'Player ' + (i + 1);
    const name = cleanText(p.name, 40);
    if (!name) return { error: who + ': name is required.', status: 400 };
    let wa = '';
    if (p.wa && String(p.wa).trim()) { wa = normWhatsapp(p.wa); if (!wa) return { error: who + ': WhatsApp number is not valid.', status: 400 }; }
    else if (p.registryId && regInfo[String(p.registryId)]) wa = regInfo[String(p.registryId)].wa;   // picked from the player list: their registered number
    if (wa && waSeen[wa]) return { error: who + ': this WhatsApp number is already in the booking.', status: 400 };
    if (wa) waSeen[wa] = 1;
    const ig = (!p.ig && p.registryId && regInfo[String(p.registryId)]) ? regInfo[String(p.registryId)].ig : normInstagram(p.ig);
    if (ig === null) return { error: who + ': Instagram username is not valid.', status: 400 };
    const level = LEVELS.indexOf(p.level) >= 0 ? p.level : '';
    const ids = Array.isArray(p.sessions) ? p.sessions.map(String).filter(function (x, k, a) { return a.indexOf(x) === k && byId[x]; }) : [];
    if (!ids.length) return { error: who + ': pick at least one session.', status: 400 };
    players.push({ name: name, wa: wa, ig: ig || '', level: level, sessions: ids, registryId: p.registryId ? String(p.registryId) : '' });
  }
  // registry: the player picked from the list, or a WhatsApp number that is registered
  const reg = await registryByWa(env, players.map(function (p) { return p.wa; }).filter(Boolean));
  let known = {};
  const picked = players.map(function (p) { return p.registryId; }).filter(Boolean);
  if (picked.length) { try { const r = await env.DB.prepare('SELECT id FROM registry WHERE id IN (' + picked.map(function () { return '?'; }).join(',') + ')').bind(...picked).all(); r.results.forEach(function (x) { known[x.id] = 1; }); } catch (e) { known = {}; } }
  players.forEach(function (p) { p.rid = (p.registryId && known[p.registryId]) ? p.registryId : (p.wa ? reg[p.wa] || null : null); });

  const total = players.reduce(function (t, p) { return t + p.sessions.reduce(function (u, id) { return u + byId[id].price; }, 0); }, 0);
  let pay = ['paid', 'link', 'venue', 'free'].indexOf(b.pay) >= 0 ? b.pay : 'paid';
  if (total === 0) pay = 'free';
  const over = !!b.over;
  if (!over) {
    const want = {};
    players.forEach(function (p) { p.sessions.forEach(function (id) { want[id] = (want[id] || 0) + 1; }); });
    for (const id in want) { const s = byId[id], left = s.seats - s.taken; if (want[id] > left) return { error: (left <= 0 ? 'The ' + s.start.slice(11) + ' session is full.' : 'Only ' + left + ' seat' + (left === 1 ? '' : 's') + ' left in the ' + s.start.slice(11) + ' session.') + ' Switch on "Allow over the seat limit" to add them anyway.', status: 409 }; }
  }
  const map = { paid: ['confirmed', 'manual'], link: ['held', 'transfer'], venue: ['venue', 'venue'], free: ['confirmed', 'free'] }[pay];
  const status = map[0], payCol = map[1], now = Date.now(), at = nowIso();
  const code = payCol === 'transfer' ? await pickCode(env, ev.id, total) : 0;
  if (payCol === 'transfer' && !code) return { error: 'Too many bookings are waiting for payment. Choose another payment for now.', status: 409 };
  const paid = pay === 'paid' ? Math.max(0, Math.floor(Number(String(b.paid == null ? total : b.paid).replace(/[^\d]/g, '')) || 0)) : null;
  const id = randomId('bk'), token = randomToken(), ref = newRef();
  const source = SOURCES.indexOf(b.source) >= 0 ? b.source : 'other';
  const by = actor.admin ? 'admin' : actor.host.nickname;
  // a team event: the team's name (once per event); a team added by hand may have fewer players for now
  let team = null;
  if (ev.teamSize) {
    team = String(b.team || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    if (team.length < 2) return { error: 'Give the team a name.', status: 400 };
    if (players.length > ev.teamSize) return { error: 'A team has ' + ev.teamSize + ' players.', status: 400 };
    if (players.some(function (p) { return p.sessions.length !== 1 || p.sessions[0] !== players[0].sessions[0]; })) return { error: 'A team plays in one session (location): pick the same one for every player.', status: 400 };
    const same = await env.DB.prepare("SELECT 1 AS x FROM bookings WHERE event_id = ? AND team IS NOT NULL AND LOWER(team) = ? AND status IN ('held','review','rejected','confirmed','venue') LIMIT 1").bind(ev.id, team.toLowerCase()).first();
    if (same) return { error: 'Another team already uses the name ' + team + '.', status: 409 };
  }
  const stmts = [env.DB.prepare('INSERT INTO bookings (id, event_id, token, ref, status, pay, amount, code, hold_until, confirmed_at, paid_amount, source, note, added_by, created_at, team) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(id, ev.id, token, ref, status, payCol, total, code, payCol === 'transfer' ? new Date(now + HOLD_MINUTES * 60e3).toISOString() : null, status === 'confirmed' ? at : null, paid, source, cleanText(b.note, 200) || null, by, at, team)];
  const seatIdx = [];
  players.forEach(function (p, i) {
    const pid = randomId('bp');
    stmts.push(env.DB.prepare('INSERT INTO booking_players (id, booking_id, position, name, wa, ig, level, registry_id) VALUES (?,?,?,?,?,?,?,?)').bind(pid, id, i, p.name, p.wa, p.ig || null, p.level, p.rid));
    p.sessions.forEach(function (sid) {
      seatIdx.push(stmts.length);
      if (over) stmts.push(env.DB.prepare('INSERT INTO booking_seats (booking_id, player_id, session_id) VALUES (?,?,?)').bind(id, pid, sid));
      else stmts.push(env.DB.prepare("INSERT INTO booking_seats (booking_id, player_id, session_id) SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM booking_seats s JOIN bookings k ON k.id = s.booking_id WHERE s.session_id = ? AND k.status IN ('held','review','rejected','confirmed','venue')) < (SELECT seats FROM event_sessions WHERE id = ?)").bind(id, pid, sid, sid, sid));
    });
  });
  const res = await env.DB.batch(stmts);
  if (seatIdx.some(function (i) { return !res[i] || !res[i].meta || res[i].meta.changes !== 1; })) {
    await env.DB.batch([env.DB.prepare('DELETE FROM booking_seats WHERE booking_id = ?').bind(id), env.DB.prepare('DELETE FROM booking_players WHERE booking_id = ?').bind(id), env.DB.prepare('DELETE FROM bookings WHERE id = ?').bind(id)]);
    return { error: 'Someone just took the last seat. Check the sessions, or allow over the seat limit.', status: 409 };
  }
  // a booking made from the waiting list closes that entry
  if (b.waitId) { try { await env.DB.prepare("UPDATE event_waitlist SET status = 'booked', booking_id = ?, done_at = ? WHERE id = ? AND event_id = ?").bind(id, nowIso(), String(b.waitId), ev.id).run(); } catch (e) { } }
  const fresh = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first();
  return bookingView(env, fresh, true);
}

// ---- deleting an event (admin only) ----
// Allowed only when no booking still holds a seat and no refund is waiting, so no seat or money disappears from view.
// Everything that belongs to the event goes: sessions, bookings, players, seats. Leaderboard sessions and tables are separate and stay.
export async function deleteEvent(env, actor, id) {
  if (!actor.admin) return { error: 'Only the admin deletes events.', status: 403 };
  await ensureEventTables(env);
  await expireNow(env);
  const ev = await env.DB.prepare('SELECT id FROM events WHERE id = ?').bind(String(id)).first();
  if (!ev) return { error: 'This event was not found.', status: 404 };
  const act = await env.DB.prepare("SELECT COUNT(*) AS n FROM bookings WHERE event_id = ? AND status IN ('held','review','rejected','confirmed','venue')").bind(ev.id).first();
  if (act && act.n) return { error: act.n + ' booking' + (act.n === 1 ? ' is' : 's are') + ' still active. Remove ' + (act.n === 1 ? 'it' : 'them') + ' first.', status: 409 };
  const rf = await env.DB.prepare('SELECT COUNT(*) AS n FROM bookings WHERE event_id = ? AND refund > 0').bind(ev.id).first();
  if (rf && rf.n) return { error: rf.n + ' refund' + (rf.n === 1 ? ' is' : 's are') + ' still waiting. Mark ' + (rf.n === 1 ? 'it' : 'them') + ' as sent first.', status: 409 };
  await env.DB.batch([
    env.DB.prepare('DELETE FROM booking_seats WHERE booking_id IN (SELECT id FROM bookings WHERE event_id = ?)').bind(ev.id),
    env.DB.prepare('DELETE FROM booking_players WHERE booking_id IN (SELECT id FROM bookings WHERE event_id = ?)').bind(ev.id),
    env.DB.prepare('DELETE FROM bookings WHERE event_id = ?').bind(ev.id),
    env.DB.prepare('DELETE FROM event_sessions WHERE event_id = ?').bind(ev.id),
    env.DB.prepare('DELETE FROM events WHERE id = ?').bind(ev.id),
  ]);
  return { ok: true };
}

// ---- event day: the booked players of one session go to scoreboard tables ----
// One leaderboard session (a "days" row) per event session, made the first time; later calls add tables to it.
// Players are sent by their booking player id; the server writes the name (a registered player's nickname, otherwise the booked name)
// and ties each registered player to their seat, so the leaderboard counts them for the right person.
// Event day tables do not count toward a host's 24 tables a day.
export const DAY_MODES = ['casual', 'default', 'tournament', 'custom', 'mcr4', 'mcr8', 'mcrc', 'hkc', 'hkf'];
const SEATED = "('held','review','rejected','confirmed','venue')";

async function sessionPlayers(env, sessionId) {
  const r = await env.DB.prepare('SELECT p.id, p.name, p.level, p.registry_id, b.status, b.pay, b.ref, b.created_at FROM booking_seats s JOIN booking_players p ON p.id = s.player_id JOIN bookings b ON b.id = s.booking_id WHERE s.session_id = ? AND b.status IN ' + SEATED + ' ORDER BY b.created_at, p.position').bind(sessionId).all();
  const rids = r.results.map(function (p) { return p.registry_id; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
  const nick = {};
  if (rids.length) {
    try { const n = await env.DB.prepare('SELECT id, nickname FROM registry WHERE id IN (' + rids.map(function () { return '?'; }).join(',') + ')').bind(...rids).all(); n.results.forEach(function (x) { nick[x.id] = x.nickname; }); } catch (e) { }
  }
  return r.results.map(function (p) {
    const reg = p.registry_id && nick[p.registry_id] ? p.registry_id : '';
    return { id: p.id, name: p.name, table: reg ? nick[reg] : p.name, registryId: reg, level: p.level, status: p.status, pay: p.pay, ref: p.ref };
  });
}
async function dayTables(env, dayId) {
  if (!dayId) return null;
  const d = await env.DB.prepare('SELECT id, label, date FROM days WHERE id = ?').bind(dayId).first();
  if (!d) return null;
  const t = await env.DB.prepare('SELECT id, code, view_code, label, players, rounds FROM tables WHERE day_id = ? ORDER BY created_at').bind(dayId).all();
  return { id: d.id, label: d.label, date: d.date, tables: t.results.map(function (x) {
    let mode = 'casual'; try { mode = JSON.parse(x.rounds).mode || 'casual'; } catch (e) { }
    let players = []; try { players = JSON.parse(x.players) || []; } catch (e) { }
    return { id: x.id, code: x.code, viewCode: x.view_code, label: x.label, players: players, mode: mode };
  }) };
}
export async function getEventDay(env, actor, eventId, sessionId) {
  await ensureEventTables(env);
  await expireNow(env);
  const ev = (await loadEvents(env, 'id = ?', [String(eventId)]))[0];
  if (!ev) return { error: 'This event was not found.', status: 404 };
  if (!mayManage(actor, ev)) return NOT_YOURS;
  const s = ev.sessions.filter(function (x) { return x.id === String(sessionId); })[0];
  if (!s) return { error: 'This session was not found.', status: 404 };
  return { event: { id: ev.id, title: ev.title, place: ev.place, sessions: ev.sessions }, session: s, players: await sessionPlayers(env, s.id), day: await dayTables(env, s.dayId), role: actor.admin ? 'admin' : 'host' };
}
export async function makeEventDay(env, actor, eventId, b) {
  await ensureEventTables(env);
  await expireNow(env);
  const ev = (await loadEvents(env, 'id = ?', [String(eventId)]))[0];
  if (!ev) return { error: 'This event was not found.', status: 404 };
  if (!mayManage(actor, ev)) return NOT_YOURS;
  const s = ev.sessions.filter(function (x) { return x.id === String(b && b.sessionId); })[0];
  if (!s) return { error: 'This session was not found.', status: 404 };
  if (s.mode === 'chicken') return { error: 'Chicken Hand sessions are not on the leaderboard, so they have no tables.', status: 400 };
  const asked = Array.isArray(b.tables) ? b.tables.slice(0, 40) : [];
  if (!asked.length) return { error: 'There are no tables to make.', status: 400 };
  const players = await sessionPlayers(env, s.id), byId = {};
  players.forEach(function (p) { byId[p.id] = p; });
  let day = await dayTables(env, s.dayId);
  // a player already at a table of this session is not seated twice (a second tap, two people on two phones)
  const used = {}, plan = [], seated = {};
  if (day) day.tables.forEach(function (t) { t.players.forEach(function (n) { seated[nameKey(n)] = 1; }); });
  players.forEach(function (p) { if (seated[nameKey(p.table)]) used[p.id] = 1; });
  for (const t of asked) {
    const ids = (Array.isArray(t.players) ? t.players : []).map(String).filter(function (id) { return byId[id] && !used[id]; }).slice(0, 4);
    if (!ids.length) continue;
    ids.forEach(function (id) { used[id] = 1; });
    plan.push({ mode: T.exists(t.mode) ? t.mode : (T.exists(s.mode) ? s.mode : 'casual'), players: ids.map(function (id) { return byId[id]; }) });
  }
  if (!plan.length) return { error: 'There are no players at these tables.', status: 400 };
  const hostId = actor.host ? actor.host.id : null;
  if (hostId) { for (const q of ['ALTER TABLE tables ADD COLUMN created_by TEXT', 'ALTER TABLE days ADD COLUMN created_by TEXT']) { try { await env.DB.prepare(q).run(); } catch (e) { } } }
  if (!day) {
    const date = s.start.slice(0, 10);
    const sameDay = ev.sessions.filter(function (x) { return x.start.slice(0, 10) === date; }).length > 1;
    const label = (sameDay ? ev.title.slice(0, 33) + ' ' + s.start.slice(11, 16) : ev.title.slice(0, 40)).trim();
    const id = 'day-' + Date.now() + '-' + randomId('').slice(0, 4);
    if (hostId) await env.DB.prepare('INSERT INTO days (id, label, date, created_at, created_by) VALUES (?,?,?,?,?)').bind(id, label, date, nowIso(), hostId).run();
    else await env.DB.prepare('INSERT INTO days (id, label, date, created_at) VALUES (?,?,?,?)').bind(id, label, date, nowIso()).run();
    await env.DB.prepare('UPDATE event_sessions SET day_id = ? WHERE id = ?').bind(id, s.id).run();
    day = { id: id, label: label, date: date, tables: [] };
  }
  // seat links: a registered player is tied to their seat; a guest who shares a name with a registered player is marked as a guest
  let names = new Map();
  try {
    await ensureRegistryTables(env);
    const n = await env.DB.prepare('SELECT name_key, registry_id FROM registry_names').all();
    n.results.forEach(function (x) { names.set(x.name_key, x.registry_id); });
  } catch (e) { names = null; }
  let number = day.tables.length;
  for (const t of plan) {
    number++;
    const made = await createTableRow(env, { id: day.id, date: day.date }, 'Table ' + number, t.players.map(function (p) { return p.table; }), hostId, t.mode);
    if (names) {
      const now = nowIso();
      for (let i = 0; i < t.players.length; i++) {
        const p = t.players[i], key = nameKey(p.table), to = p.registryId || (names.has(key) ? 'guest' : '');
        if (!to || to === names.get(key)) continue;   // the name already points to the right person
        try { await env.DB.prepare('INSERT INTO registry_seats (table_id, seat, name_key, registry_id, created_at) VALUES (?,?,?,?,?) ON CONFLICT(table_id, seat) DO UPDATE SET name_key=excluded.name_key, registry_id=excluded.registry_id').bind(made.id, i, key, to, now).run(); } catch (e) { }
      }
    }
  }
  return { ok: true, day: await dayTables(env, day.id) };
}

// ---- the waiting list: offered (messaged on WhatsApp), back to waiting, removed ----
export async function waitAction(env, actor, waitId, body) {
  await ensureEventTables(env);
  const w = await env.DB.prepare('SELECT * FROM event_waitlist WHERE id = ?').bind(String(waitId)).first();
  if (!w) return { error: 'This entry was not found.', status: 404 };
  const ev = (await loadEvents(env, 'id = ?', [w.event_id]))[0];
  if (!mayManage(actor, ev)) return NOT_YOURS;
  const a = body && body.action, at = nowIso();
  if (a === 'offered') await env.DB.prepare("UPDATE event_waitlist SET status = 'offered', offered_at = ? WHERE id = ?").bind(at, w.id).run();
  else if (a === 'waiting') await env.DB.prepare("UPDATE event_waitlist SET status = 'waiting', offered_at = NULL WHERE id = ?").bind(w.id).run();
  else if (a === 'remove') await env.DB.prepare("UPDATE event_waitlist SET status = 'removed', done_at = ? WHERE id = ?").bind(at, w.id).run();
  else return { error: 'Unknown action', status: 400 };
  return { ok: true, waitlist: await waitlistOf(env, ev.id) };
}
