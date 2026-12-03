import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { ButterflyAnalysis, Experiment, HealingSession, Invariant, Journey } from '../../shared-types/src/index.ts';
import { defaultInvariants, defaultJourney } from '../../shared-types/src/index.ts';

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
      CREATE TABLE IF NOT EXISTS butterfly_analyses(id TEXT PRIMARY KEY, source_experiment_id TEXT NOT NULL, source_timeline_id TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, document TEXT NOT NULL CHECK(json_valid(document)));
      CREATE TABLE IF NOT EXISTS healing_sessions(id TEXT PRIMARY KEY, source_experiment_id TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, document TEXT NOT NULL CHECK(json_valid(document)));
      CREATE INDEX IF NOT EXISTS timelines_experiment ON timelines(experiment_id);
      CREATE INDEX IF NOT EXISTS timelines_signature ON timelines(signature);
      CREATE INDEX IF NOT EXISTS butterfly_source ON butterfly_analyses(source_experiment_id);
      CREATE INDEX IF NOT EXISTS healing_source ON healing_sessions(source_experiment_id);
      INSERT OR IGNORE INTO migrations VALUES(1);
      INSERT OR IGNORE INTO migrations VALUES(2);`);

    // Migration 3: Invariant snapshot history
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS invariant_snapshots(
        id TEXT PRIMARY KEY,
        experiment_id TEXT REFERENCES experiments(id),
        invariant_id TEXT NOT NULL,
        operator TEXT NOT NULL,
        field TEXT NOT NULL,
        expected TEXT,
        label TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS invariant_snapshots_experiment ON invariant_snapshots(experiment_id);
      INSERT OR IGNORE INTO migrations VALUES(3);
    `);

    // Migration 4: Artifact registry
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS artifact_registry(
        id TEXT PRIMARY KEY,
        timeline_id TEXT REFERENCES timelines(id),
        name TEXT NOT NULL CHECK(name IN ('screenshot.png', 'trace.zip')),
        path TEXT NOT NULL,
        size_bytes INTEGER,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS artifact_registry_timeline ON artifact_registry(timeline_id);
      INSERT OR IGNORE INTO migrations VALUES(4);
    `);

    // Migration 5: Analysis step evidence
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS analysis_steps(
        id TEXT PRIMARY KEY,
        analysis_id TEXT REFERENCES butterfly_analyses(id),
        step_index INTEGER NOT NULL,
        faults_tested TEXT NOT NULL,
        signature_matched INTEGER NOT NULL,
        experiment_id TEXT REFERENCES experiments(id),
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS analysis_steps_analysis ON analysis_steps(analysis_id);
      INSERT OR IGNORE INTO migrations VALUES(5);
    `);

    // Migration 6: Regression result evidence
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS regression_results(
        id TEXT PRIMARY KEY,
        healing_id TEXT REFERENCES healing_sessions(id),
        timeline_id TEXT REFERENCES timelines(id),
        original_signature TEXT,
        verification_signature TEXT,
        outcome TEXT NOT NULL CHECK(outcome IN ('resolved','persistent','new-failure','inconclusive')),
        verification_experiment_id TEXT REFERENCES experiments(id),
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS regression_results_healing ON regression_results(healing_id);
      INSERT OR IGNORE INTO migrations VALUES(6);
    `);

    // Migration 7: Editable project invariants
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS project_invariants(
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id),
        document TEXT NOT NULL CHECK(json_valid(document)),
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS project_invariants_project ON project_invariants(project_id);
      INSERT OR IGNORE INTO migrations VALUES(7);
    `);
    // Widen the existing registry in place, preserving its rows, for bounded action screenshots.
    if (!this.db.prepare('SELECT version FROM migrations WHERE version=8').get()) this.db.exec(`BEGIN;
      CREATE TABLE artifact_registry_next(id TEXT PRIMARY KEY, timeline_id TEXT REFERENCES timelines(id),
        name TEXT NOT NULL CHECK(name IN ('screenshot.png','trace.zip') OR name GLOB 'step-[0-9][0-9].png'),
        path TEXT NOT NULL, size_bytes INTEGER, created_at TEXT NOT NULL);
      INSERT INTO artifact_registry_next SELECT * FROM artifact_registry;
      DROP TABLE artifact_registry;
      ALTER TABLE artifact_registry_next RENAME TO artifact_registry;
      CREATE INDEX artifact_registry_timeline ON artifact_registry(timeline_id);
      INSERT INTO migrations VALUES(8); COMMIT;`);

    this.db.prepare('INSERT OR IGNORE INTO projects VALUES(?,?,?)').run('quantumcart', 'QuantumCart', 'controlled-loopback-demo');
    this.db.prepare('INSERT OR IGNORE INTO journeys VALUES(?,?,?)').run('checkout', 'quantumcart', JSON.stringify(defaultJourney));
    for (const experiment of this.list()) {
      if (['running', 'queued'].includes(experiment.status)) {
        experiment.status = 'error'; experiment.finishedAt = new Date().toISOString();
        for (const timeline of experiment.timelines) if (['running', 'queued'].includes(timeline.status)) {
          timeline.status = 'inconclusive'; timeline.error = 'Execution interrupted by application restart.';
        }
        this.save(experiment);
      }
    }

    this.backfillFromBlobs();
  }

  /**
   * Reads existing JSON blob rows and populates the normalized tables introduced in
   * migrations 3–6. Uses INSERT OR IGNORE throughout so it is safe to call multiple times.
   */
  backfillFromBlobs(): void {
    const now = new Date().toISOString();

    // --- Migration 3 backfill: invariant_snapshots ---
    const insertInvariantSnapshot = this.db.prepare(
      'INSERT OR IGNORE INTO invariant_snapshots(id,experiment_id,invariant_id,operator,field,expected,label,created_at) VALUES(?,?,?,?,?,?,?,?)'
    );
    for (const row of this.db.prepare('SELECT id, document FROM experiments').all() as Array<{ id: string; document: string }>) {
      let exp: Experiment;
      try { exp = JSON.parse(row.document) as Experiment; } catch { continue; }
      const createdAt = exp.createdAt ?? now;
      if (!Array.isArray(exp.invariants)) continue;
      for (const inv of exp.invariants) {
        const snapId = `${exp.id}::${inv.id}`;
        insertInvariantSnapshot.run(
          snapId,
          exp.id,
          inv.id,
          inv.operator,
          inv.path,
          inv.expected !== undefined ? String(inv.expected) : null,
          inv.name ?? null,
          createdAt,
        );
      }
    }

    // --- Migration 4 backfill: artifact_registry ---
    const insertArtifact = this.db.prepare(
      'INSERT OR IGNORE INTO artifact_registry(id,timeline_id,name,path,size_bytes,created_at) VALUES(?,?,?,?,?,?)'
    );
    for (const row of this.db.prepare('SELECT id, document FROM timelines').all() as Array<{ id: string; document: string }>) {
      let tl: { id: string; screenshot?: string; trace?: string };
      try { tl = JSON.parse(row.document) as typeof tl; } catch { continue; }
      if (tl.screenshot) {
        insertArtifact.run(`${tl.id}::screenshot`, tl.id, 'screenshot.png', tl.screenshot, null, now);
      }
      if (tl.trace) {
        insertArtifact.run(`${tl.id}::trace`, tl.id, 'trace.zip', tl.trace, null, now);
      }
    }

    // --- Migration 5 backfill: analysis_steps ---
    const insertAnalysisStep = this.db.prepare(
      'INSERT OR IGNORE INTO analysis_steps(id,analysis_id,step_index,faults_tested,signature_matched,experiment_id,created_at) VALUES(?,?,?,?,?,?,?)'
    );
    for (const row of this.db.prepare('SELECT id, document FROM butterfly_analyses').all() as Array<{ id: string; document: string }>) {
      let analysis: ButterflyAnalysis;
      try { analysis = JSON.parse(row.document) as ButterflyAnalysis; } catch { continue; }
      const createdAt = analysis.createdAt ?? now;
      if (!Array.isArray(analysis.attempts)) continue;
      for (let i = 0; i < analysis.attempts.length; i++) {
        const attempt = analysis.attempts[i];
        if (!attempt) continue;
        insertAnalysisStep.run(
          `${analysis.id}::${i}`,
          analysis.id,
          i,
          JSON.stringify(attempt.faults ?? []),
          attempt.reproduced ? 1 : 0,
          attempt.experimentId ?? null,
          createdAt,
        );
      }
    }

    // --- Migration 6 backfill: regression_results ---
    const insertRegression = this.db.prepare(
      'INSERT OR IGNORE INTO regression_results(id,healing_id,timeline_id,original_signature,verification_signature,outcome,verification_experiment_id,created_at) VALUES(?,?,?,?,?,?,?,?)'
    );
    for (const row of this.db.prepare('SELECT id, document FROM healing_sessions').all() as Array<{ id: string; document: string }>) {
      let session: HealingSession;
      try { session = JSON.parse(row.document) as HealingSession; } catch { continue; }
      const createdAt = session.createdAt ?? now;
      if (!Array.isArray(session.results)) continue;
      for (const result of session.results) {
        const rowId = `${session.id}::${result.originalTimelineId}`;
        insertRegression.run(
          rowId,
          session.id,
          result.originalTimelineId,
          result.originalSignature ?? null,
          result.verificationSignature ?? null,
          result.outcome,
          result.verificationExperimentId ?? null,
          createdAt,
        );
      }
    }
  }

  journey(): Journey {
    const row = this.db.prepare('SELECT document FROM journeys WHERE id=?').get('checkout');
    return row ? JSON.parse(String((row as { document: string }).document)) : defaultJourney;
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
      const invariantRow = this.db.prepare('INSERT OR IGNORE INTO invariant_snapshots VALUES(?,?,?,?,?,?,?,?)');
      for (const inv of experiment.invariants) invariantRow.run(`${experiment.id}::${inv.id}`, experiment.id, inv.id, inv.operator, inv.path, inv.expected === undefined ? null : String(inv.expected), inv.name, experiment.createdAt);
      const artifactRow = this.db.prepare('INSERT OR IGNORE INTO artifact_registry VALUES(?,?,?,?,?,?)');
      for (const timeline of experiment.timelines) {
        for (const reference of [timeline.screenshot, timeline.trace, ...timeline.steps.map(step => step.screenshot)].filter((url): url is string => Boolean(url))) {
          const name = reference.split('/').at(-1)!;
          const suffix = name === 'screenshot.png' ? 'screenshot' : name === 'trace.zip' ? 'trace' : name;
          artifactRow.run(`${timeline.id}::${suffix}`, timeline.id, name, reference, null, experiment.createdAt);
        }
      }
      this.db.exec('COMMIT');
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }
  list(): Experiment[] {
    return this.db.prepare('SELECT document FROM experiments ORDER BY created_at DESC LIMIT 100').all().map(row => JSON.parse(String((row as { document: string }).document)));
  }
  get(id: string): Experiment | undefined {
    const row = this.db.prepare('SELECT document FROM experiments WHERE id=?').get(id);
    return row ? JSON.parse(String((row as { document: string }).document)) : undefined;
  }
  saveAnalysis(analysis: ButterflyAnalysis): void {
    this.db.prepare('INSERT INTO butterfly_analyses VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status, document=excluded.document')
      .run(analysis.id, analysis.sourceExperimentId, analysis.sourceTimelineId, analysis.status, analysis.createdAt, JSON.stringify(analysis));
    const row = this.db.prepare('INSERT OR IGNORE INTO analysis_steps VALUES(?,?,?,?,?,?,?)');
    analysis.attempts.forEach((attempt, index) => row.run(`${analysis.id}::${index}`, analysis.id, index, JSON.stringify(attempt.faults), attempt.reproduced ? 1 : 0, attempt.experimentId, analysis.createdAt));
  }
  getAnalysis(id: string): ButterflyAnalysis | undefined {
    const row = this.db.prepare('SELECT document FROM butterfly_analyses WHERE id=?').get(id);
    return row ? JSON.parse(String((row as { document: string }).document)) : undefined;
  }
  listAnalyses(sourceExperimentId: string): ButterflyAnalysis[] {
    return this.db.prepare('SELECT document FROM butterfly_analyses WHERE source_experiment_id=? ORDER BY created_at DESC').all(sourceExperimentId).map(row => JSON.parse(String((row as { document: string }).document)));
  }
  saveHealing(session: HealingSession): void {
    this.db.prepare('INSERT INTO healing_sessions VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status, document=excluded.document')
      .run(session.id, session.sourceExperimentId, session.status, session.createdAt, JSON.stringify(session));
    const row = this.db.prepare('INSERT OR IGNORE INTO regression_results VALUES(?,?,?,?,?,?,?,?)');
    for (const result of session.results) row.run(`${session.id}::${result.originalTimelineId}`, session.id, result.originalTimelineId, result.originalSignature, result.verificationSignature, result.outcome, result.verificationExperimentId, session.createdAt);
  }
  getHealing(id: string): HealingSession | undefined {
    const row = this.db.prepare('SELECT document FROM healing_sessions WHERE id=?').get(id);
    return row ? JSON.parse(String((row as { document: string }).document)) : undefined;
  }
  listHealings(sourceExperimentId: string): HealingSession[] {
    return this.db.prepare('SELECT document FROM healing_sessions WHERE source_experiment_id=? ORDER BY created_at DESC').all(sourceExperimentId).map(row => JSON.parse(String((row as { document: string }).document)));
  }
  listInvariants(projectId: string): Invariant[] {
    const rows = this.db.prepare('SELECT document FROM project_invariants WHERE project_id=? ORDER BY created_at ASC').all(projectId) as Array<{ document: string }>;
    if (rows.length === 0) return this.saveInvariants(projectId, defaultInvariants);
    return rows.map(row => JSON.parse(row.document) as Invariant);
  }
  saveInvariants(projectId: string, invariants: Invariant[]): Invariant[] {
    const now = new Date().toISOString();
    this.db.exec('BEGIN');
    try {
      this.db.prepare('DELETE FROM project_invariants WHERE project_id=?').run(projectId);
      const insert = this.db.prepare('INSERT INTO project_invariants(id,project_id,document,created_at) VALUES(?,?,?,?)');
      for (const inv of invariants) insert.run(inv.id, projectId, JSON.stringify(inv), now);
      this.db.exec('COMMIT');
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
    return invariants;
  }
  close(): void { this.db.close(); }
}
