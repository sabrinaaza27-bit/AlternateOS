import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Experiment, Journey } from '../../shared-types/src/index.ts';
import { defaultJourney } from '../../shared-types/src/index.ts';

export class Store {
  readonly db: DatabaseSync;
  constructor(path: string) {
    mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS migrations(version INTEGER PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, name TEXT NOT NULL, target_url TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS journeys(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), document TEXT NOT NULL CHECK(json_valid(document)));
      CREATE TABLE IF NOT EXISTS experiments(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), created_at TEXT NOT NULL, document TEXT NOT NULL CHECK(json_valid(document)));
      CREATE TABLE IF NOT EXISTS timelines(id TEXT PRIMARY KEY, experiment_id TEXT NOT NULL REFERENCES experiments(id), status TEXT NOT NULL, signature TEXT, document TEXT NOT NULL CHECK(json_valid(document)));
      CREATE INDEX IF NOT EXISTS timelines_experiment ON timelines(experiment_id);
      CREATE INDEX IF NOT EXISTS timelines_signature ON timelines(signature);
      INSERT OR IGNORE INTO migrations VALUES(1);`);
    this.db.prepare('INSERT OR IGNORE INTO projects VALUES(?,?,?)').run('quantumcart', 'QuantumCart', 'controlled-loopback-demo');
    this.db.prepare('INSERT OR IGNORE INTO journeys VALUES(?,?,?)').run('checkout', 'quantumcart', JSON.stringify(defaultJourney));
    // A process interruption is not a completed experiment. Preserve evidence and flag interrupted work.
    for (const experiment of this.list()) {
      if (['running', 'queued'].includes(experiment.status)) {
        experiment.status = 'error'; experiment.finishedAt = new Date().toISOString();
        for (const timeline of experiment.timelines) if (['running', 'queued'].includes(timeline.status)) {
          timeline.status = 'inconclusive'; timeline.error = 'Execution interrupted by application restart.';
        }
        this.save(experiment);
      }
    }
  }
  journey(): Journey {
    const row = this.db.prepare('SELECT document FROM journeys WHERE id=?').get('checkout');
    return row ? JSON.parse(String(row.document)) : defaultJourney;
  }
  saveJourney(journey: Journey): Journey {
    const saved = { ...journey, version: this.journey().version + 1 };
    this.db.prepare('UPDATE journeys SET document=? WHERE id=?').run(JSON.stringify(saved), 'checkout');
    return saved;
  }
  save(experiment: Experiment): void {
    this.db.exec('BEGIN');
    try {
      this.db.prepare('INSERT INTO experiments VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET document=excluded.document').run(experiment.id, experiment.projectId, experiment.createdAt, JSON.stringify(experiment));
      const upsert = this.db.prepare('INSERT INTO timelines VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status, signature=excluded.signature, document=excluded.document');
      for (const t of experiment.timelines) upsert.run(t.id, experiment.id, t.status, t.failureSignature, JSON.stringify(t));
      this.db.exec('COMMIT');
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }
  list(): Experiment[] {
    return this.db.prepare('SELECT document FROM experiments ORDER BY created_at DESC LIMIT 100').all().map(row => JSON.parse(String(row.document)));
  }
  get(id: string): Experiment | undefined {
    const row = this.db.prepare('SELECT document FROM experiments WHERE id=?').get(id);
    return row ? JSON.parse(String(row.document)) : undefined;
  }
  close(): void { this.db.close(); }
}
