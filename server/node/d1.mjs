import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';

/** Ta część interfejsu D1, której używa worker, na zwykłym pliku SQLite. */
class Statement {
  constructor(db, sql, args = []) {
    this.db = db;
    this.sql = sql;
    this.args = args;
  }
  bind(...args) {
    return new Statement(this.db, this.sql, args);
  }
  exec() {
    return Number(this.db.prepare(this.sql).run(...this.args).changes);
  }
  rows() {
    // Wszystkie wiersze naraz, żeby zmiana z RETURNING na pewno się dokończyła.
    return this.db
      .prepare(this.sql)
      .all(...this.args)
      .map((row) => ({ ...row }));
  }
  async run() {
    return { success: true, meta: { changes: this.exec() } };
  }
  async all() {
    return { success: true, results: this.rows() };
  }
  async first() {
    return this.rows()[0] ?? null;
  }
}

function transaction(db, work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const out = work();
    db.exec('COMMIT');
    return out;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

/** Otwiera bazę i dogrywa brakujące migracje. */
export function openDatabase(file, migrations) {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  db.exec('CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY)');
  db.exec('CREATE TABLE IF NOT EXISTS _jobs (name TEXT PRIMARY KEY, hour INTEGER NOT NULL)');
  const done = new Set(
    db
      .prepare('SELECT name FROM _migrations')
      .all()
      .map((m) => m.name),
  );
  for (const name of readdirSync(migrations).sort()) {
    if (!name.endsWith('.sql') || done.has(name)) continue;
    transaction(db, () => {
      db.exec(readFileSync(join(migrations, name), 'utf8'));
      db.prepare('INSERT INTO _migrations (name) VALUES (?)').run(name);
    });
    console.log(`Baza: ${name}`);
  }
  return {
    prepare: (sql) => new Statement(db, sql),
    async batch(statements) {
      return transaction(db, () =>
        statements.map((s) => ({ success: true, meta: { changes: s.exec() } })),
      );
    },
    /** Zwraca true tylko raz na godzinę, także po ponownym uruchomieniu. */
    claimHour: (hour) =>
      !!db
        .prepare(
          `INSERT INTO _jobs (name, hour) VALUES ('cron', ?1)
           ON CONFLICT (name) DO UPDATE SET hour = ?1 WHERE hour < ?1`,
        )
        .run(hour).changes,
    /** Spójna kopia w osobnym pliku. Kopiowanie otwartej bazy mogłoby ją uszkodzić. */
    backup(target) {
      const temp = `${target}.tmp`;
      rmSync(temp, { force: true });
      db.prepare('VACUUM INTO ?').run(temp);
      renameSync(temp, target);
    },
    close: () => db.close(),
  };
}
