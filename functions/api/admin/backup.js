import { isAdmin, json, unauthorized } from '../../_auth.js';

// GET /api/admin/backup: the whole database as one SQL file (admin only), to keep a copy outside Cloudflare.
// Every table is written as its CREATE TABLE and one INSERT per row, so the file can be loaded into an empty D1 database
// with: wrangler d1 execute <database> --remote --file=<this file>
export async function onRequestGet({ request, env }) {
  if (!isAdmin(request, env)) return unauthorized();
  // ?info=1: only when the last backup was downloaded (for the reminder on the admin page)
  if (new URL(request.url).searchParams.get('info')) {
    try {
      const r = await env.DB.prepare("SELECT value FROM site_settings WHERE key = 'last_backup'").first();
      return json({ last: r ? r.value : null });
    } catch (e) { return json({ last: null }); }
  }
  try {
    const list = await env.DB.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name NOT LIKE 'd1_%' ORDER BY name").all();
    const idx = await env.DB.prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL AND name NOT LIKE 'sqlite_%'").all();
    const q = function (v) {
      if (v === null || v === undefined) return 'NULL';
      if (typeof v === 'number') return isFinite(v) ? String(v) : 'NULL';
      if (typeof v === 'boolean') return v ? '1' : '0';
      if (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) { const b = new Uint8Array(v.buffer || v); return "X'" + Array.prototype.map.call(b, function (x) { return x.toString(16).padStart(2, '0'); }).join('') + "'"; }
      return "'" + String(v).replace(/'/g, "''") + "'";
    };
    const now = new Date(), stamp = new Date(now.getTime() + 7 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
    const parts = ['-- Tiles by Tiles database backup, ' + stamp + ' (Surabaya time)', '-- ' + list.results.length + ' tables', 'PRAGMA foreign_keys = OFF;', ''];
    let rowsAll = 0;
    for (const t of list.results) {
      const name = t.name.replace(/"/g, '""');
      parts.push('DROP TABLE IF EXISTS "' + name + '";', t.sql + ';');
      let off = 0;
      for (;;) {
        const r = await env.DB.prepare('SELECT * FROM "' + name + '" LIMIT 500 OFFSET ' + off).all();
        const rows = r.results || [];
        rows.forEach(function (row) {
          const cols = Object.keys(row);
          parts.push('INSERT INTO "' + name + '" (' + cols.map(function (c) { return '"' + c.replace(/"/g, '""') + '"'; }).join(', ') + ') VALUES (' + cols.map(function (c) { return q(row[c]); }).join(', ') + ');');
        });
        rowsAll += rows.length; off += rows.length;
        if (rows.length < 500) break;
      }
      parts.push('');
    }
    idx.results.forEach(function (i) { parts.push(i.sql.replace(/^CREATE (UNIQUE )?INDEX /i, function (m) { return m + 'IF NOT EXISTS '; }) + ';'); });
    parts.push('', '-- ' + rowsAll + ' rows');
    const file = 'tbt-backup-' + stamp.slice(0, 10) + '.sql';
    // remember when this backup was made (after the dump, so the file holds the time of the backup before it)
    try {
      await env.DB.prepare('CREATE TABLE IF NOT EXISTS site_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT)').run();
      await env.DB.prepare("INSERT INTO site_settings (key, value, updated_at) VALUES ('last_backup', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at").bind(now.toISOString(), now.toISOString()).run();
    } catch (e) {}
    return new Response(parts.join('\n') + '\n', { status: 200, headers: { 'Content-Type': 'application/sql; charset=utf-8', 'Content-Disposition': 'attachment; filename="' + file + '"', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Rows': String(rowsAll), 'X-Tables': String(list.results.length) } });
  } catch (err) {
    return json({ error: 'Could not make the backup: ' + String(err) }, 500);
  }
}
