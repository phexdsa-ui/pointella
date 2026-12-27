// Last Man Standing: what the server keeps on its disk (docs/lms/people.md, docs/lms-vps.md). One SQLite file with
// one table of JSON values by kind and key; everything is read once at the start and lives in memory after that.
//
//   const disk = await openDisk(dir)     dir: a folder outside the app's, so a release leaves it alone; ':memory:' for a try-out
//   disk.all(kind)  disk.put(kind, key, value)  disk.del(kind, key)
//   disk.backup(day)                     a copy of today's file into dir/backup, once a day, the newest KEEP stay
//   disk.close()
//
// Node 22.12 (the OVH server) has SQLite only with --experimental-sqlite: server/lms.service starts it that way.

import { mkdirSync, existsSync, readdirSync, rmSync, renameSync, chmodSync } from 'node:fs';
import { join } from 'node:path';

const KEEP = 7;

export async function openDisk(dir) {
  const { DatabaseSync } = await import('node:sqlite');
  const memory = dir === ':memory:', file = memory ? dir : join(dir, 'lms.db'), backups = join(dir, 'backup');
  if (!memory) mkdirSync(backups, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  if (!memory) chmodSync(file, 0o600);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; CREATE TABLE IF NOT EXISTS kept (kind TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY (kind, key)) WITHOUT ROWID;');
  const all = db.prepare('SELECT key, value FROM kept WHERE kind = ?');
  const put = db.prepare('INSERT INTO kept (kind, key, value) VALUES (?, ?, ?) ON CONFLICT (kind, key) DO UPDATE SET value = excluded.value');
  const del = db.prepare('DELETE FROM kept WHERE kind = ? AND key = ?');
  return {
    all: (kind) => all.all(kind).map((r) => [r.key, JSON.parse(r.value)]),
    put(kind, key, value) { put.run(kind, String(key), JSON.stringify(value)); },
    del(kind, key) { del.run(kind, String(key)); },
    // written under another name first: a backup cut off half way is never taken for a whole one
    backup(day = new Date().toISOString().slice(0, 10)) {
      if (memory) return false;
      const to = join(backups, `lms-${day}.db`), half = `${to}.part`;
      if (existsSync(to)) return false;
      rmSync(half, { force: true });
      db.exec(`VACUUM INTO '${half.replaceAll("'", "''")}'`);
      chmodSync(half, 0o600); renameSync(half, to);
      for (const f of readdirSync(backups).filter((n) => /^lms-\d{4}-\d\d-\d\d\.db$/.test(n)).sort().slice(0, -KEEP)) rmSync(join(backups, f));
      return true;
    },
    close() { db.close(); },
  };
}
