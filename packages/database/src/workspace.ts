import type { DatabaseSync } from 'node:sqlite';
import type { SqlDatabase } from './sql.ts';
import { randomUUID } from 'node:crypto';
import type { Account, Environment, Project, RepositoryLink, Scenario, TargetAuthorization, TargetGrant } from '../../shared-types/src/product.ts';
import type { Experiment } from '../../shared-types/src/index.ts';

/** Product queries extend the same database; legacy ownerless fixture records stay private. */
export class WorkspaceData {
  readonly db:SqlDatabase;
  constructor(native:DatabaseSync|undefined,database:SqlDatabase) {
    this.db=database;
    if(!native)return;
    const db=native;
    db.exec(`CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,name TEXT NOT NULL,password_hash TEXT,github_id TEXT UNIQUE);
      CREATE TABLE IF NOT EXISTS workspaces(id TEXT PRIMARY KEY,owner_id TEXT NOT NULL UNIQUE REFERENCES users(id),name TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),expires_at INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
      CREATE TABLE IF NOT EXISTS api_tokens(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),name TEXT NOT NULL,expires_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS environments(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),document TEXT NOT NULL CHECK(json_valid(document)));
      CREATE INDEX IF NOT EXISTS environments_project ON environments(project_id);
      CREATE TABLE IF NOT EXISTS github_connections(user_id TEXT PRIMARY KEY REFERENCES users(id),document TEXT NOT NULL CHECK(json_valid(document)));
      CREATE TABLE IF NOT EXISTS oauth_challenges(state_hash TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id),browser_hash TEXT NOT NULL,verifier TEXT NOT NULL,expires_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS project_integrations(project_id TEXT PRIMARY KEY REFERENCES projects(id),document TEXT NOT NULL CHECK(json_valid(document)));`);
    db.exec(`CREATE TABLE IF NOT EXISTS account_identities(provider TEXT NOT NULL,subject TEXT NOT NULL,user_id TEXT NOT NULL REFERENCES users(id),PRIMARY KEY(provider,subject),UNIQUE(provider,user_id));
      CREATE TABLE IF NOT EXISTS rate_limit_windows(key TEXT PRIMARY KEY,window_start INTEGER NOT NULL,hits INTEGER NOT NULL);`);
    const columns = new Set((db.prepare('PRAGMA table_info(projects)').all() as { name: string }[]).map(c => c.name));
    for (const [name, definition] of [['owner_id','TEXT REFERENCES users(id)'],['workspace_id','TEXT REFERENCES workspaces(id)'],['archived','INTEGER NOT NULL DEFAULT 0'],['created_at',"TEXT NOT NULL DEFAULT ''"]]) {
      if (!columns.has(name!)) db.exec(`ALTER TABLE projects ADD COLUMN ${name} ${definition}`);
    }
    db.exec('CREATE INDEX IF NOT EXISTS projects_owner ON projects(owner_id,archived); INSERT OR IGNORE INTO migrations VALUES(9);');
    db.exec(`CREATE TABLE IF NOT EXISTS target_authorizations(
      id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id), origin TEXT NOT NULL,
      document TEXT NOT NULL CHECK(json_valid(document)), UNIQUE(owner_id,origin));
      CREATE INDEX IF NOT EXISTS target_authorizations_owner ON target_authorizations(owner_id);
      INSERT OR IGNORE INTO migrations VALUES(10);`);
  }
  async account(id: string): Promise<Account | undefined> {
    return (await this.db.prepare('SELECT u.id,u.email,u.name,w.id AS workspaceId FROM users u JOIN workspaces w ON w.owner_id=u.id WHERE u.id=?').get(id)) as Account | undefined;
  }
  async createAccount(email: string, name: string, passwordHash: string | null, githubId: string | null = null): Promise<Account> {
    const id=randomUUID(), workspaceId=randomUUID();
    await this.db.transaction(async()=>{
      (await this.db.prepare('INSERT INTO users VALUES(?,?,?,?,?)').run(id,email,name,passwordHash,githubId));
      (await this.db.prepare('INSERT INTO workspaces VALUES(?,?,?)').run(workspaceId,id,`${name}'s workspace`));
      });
    return (await this.account(id))!;
  }
  async owns(userId: string, projectId: string, includeArchived = true): Promise<boolean> {
    return Boolean((await this.db.prepare(`SELECT id FROM projects WHERE id=? AND owner_id=? ${includeArchived?'':'AND archived=0'}`).get(projectId,userId)));
  }
  async projects(userId: string): Promise<Project[]> {
    const rows=(await this.db.prepare('SELECT id,name,archived,created_at FROM projects WHERE owner_id=? ORDER BY created_at DESC').all(userId)) as {id:string;name:string;archived:number;created_at:string}[];
    return (await Promise.all(rows.map(async r=>{
      const stats=(await this.db.prepare('SELECT count(*) AS count,max(created_at) AS last FROM experiments WHERE project_id=?').get(r.id)) as {count:number;last:string|null};
      const failures=(await this.db.prepare("SELECT count(*) AS count FROM timelines t JOIN experiments e ON t.experiment_id=e.id WHERE e.project_id=? AND t.status='failed'").get(r.id)) as {count:number};
      const repository=(await this.db.prepare('SELECT document FROM project_integrations WHERE project_id=?').get(r.id)) as {document:string}|undefined;
      return {id:r.id,name:r.name,archived:Boolean(r.archived),createdAt:r.created_at,environments:(await this.environments(r.id)),repository:repository?JSON.parse(repository.document):undefined,experimentCount:stats.count,failureCount:failures.count,lastExperimentAt:stats.last??undefined};
    })));
  }
  async createProject(user: Account, name: string, id: string = randomUUID()): Promise<Project> {
    if ((await this.projects(user.id)).length>=50) throw new Error('Project quota reached (50).');
    (await this.db.prepare('INSERT INTO projects(id,name,target_url,owner_id,workspace_id,created_at) VALUES(?,?,?,?,?,?)').run(id,name,'',user.id,user.workspaceId,new Date().toISOString()));
    return (await this.projects(user.id)).find(p=>p.id===id)!;
  }
  async updateProject(id:string,name:string,archived:boolean):Promise<void> { (await this.db.prepare('UPDATE projects SET name=?,archived=? WHERE id=?').run(name,archived?1:0,id)); }
  async environments(projectId:string):Promise<Environment[]> { return ((await this.db.prepare('SELECT document FROM environments WHERE project_id=? ORDER BY rowid').all(projectId)) as {document:string}[]).map(r=>JSON.parse(r.document)); }
  async saveEnvironment(e:Environment):Promise<Environment> { (await this.db.prepare('INSERT INTO environments VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET document=excluded.document WHERE environments.project_id=excluded.project_id').run(e.id,e.projectId,JSON.stringify(e))); return e; }
  async scenarios(projectId:string):Promise<Scenario[]> { return ((await this.db.prepare('SELECT document FROM journeys WHERE project_id=? ORDER BY rowid').all(projectId)) as {document:string}[]).map(r=>JSON.parse(r.document)); }
  async saveScenario(s:Scenario):Promise<Scenario> { (await this.db.prepare('INSERT INTO journeys VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET document=excluded.document WHERE journeys.project_id=excluded.project_id').run(s.id,s.projectId,JSON.stringify(s))); return s; }
  async deleteScenario(projectId:string,id:string):Promise<void> { (await this.db.prepare('DELETE FROM journeys WHERE project_id=? AND id=?').run(projectId,id)); }
  async experiments(userId:string,projectId?:string):Promise<Experiment[]> {
    const rows=(await this.db.prepare(`SELECT e.document FROM experiments e JOIN projects p ON e.project_id=p.id WHERE p.owner_id=? ${projectId?'AND p.id=?':''} ORDER BY e.created_at DESC LIMIT 100`).all(...(projectId?[userId,projectId]:[userId]))) as {document:string}[];
    return rows.map(r=>JSON.parse(r.document));
  }
  async timelineExperiment(userId:string,timelineId:string):Promise<Experiment|undefined> {
    const row=(await this.db.prepare('SELECT e.document FROM timelines t JOIN experiments e ON e.id=t.experiment_id JOIN projects p ON p.id=e.project_id WHERE t.id=? AND p.owner_id=?').get(timelineId,userId)) as {document:string}|undefined;
    return row?JSON.parse(row.document):undefined;
  }
  async linkRepository(projectId:string,repository:RepositoryLink|null):Promise<void> {
    if (!repository) (await this.db.prepare('DELETE FROM project_integrations WHERE project_id=?').run(projectId));
    else (await this.db.prepare('INSERT INTO project_integrations VALUES(?,?) ON CONFLICT(project_id) DO UPDATE SET document=excluded.document').run(projectId,JSON.stringify(repository)));
  }
  async targetAuthorizations(ownerId?:string):Promise<TargetAuthorization[]> {
    const rows=ownerId ? (await this.db.prepare('SELECT document FROM target_authorizations WHERE owner_id=? ORDER BY rowid DESC').all(ownerId)) : (await this.db.prepare('SELECT document FROM target_authorizations ORDER BY rowid DESC').all());
    return (rows as {document:string}[]).map(row=>JSON.parse(row.document));
  }
  async requestTarget(ownerId:string,url:string,purpose:string):Promise<TargetAuthorization> {
    const origin=new URL(url).origin;
    const existing=(await this.targetAuthorizations(ownerId)).find(item=>item.origin===origin);
    if(existing)return existing;
    if((await this.targetAuthorizations(ownerId)).length>=20)throw new Error('Target authorization request quota reached (20).');
    const request:TargetAuthorization={id:randomUUID(),ownerId,origin,url,purpose,status:'pending',createdAt:new Date().toISOString()};
    (await this.db.prepare('INSERT INTO target_authorizations VALUES(?,?,?,?)').run(request.id,ownerId,origin,JSON.stringify(request)));
    return request;
  }
  async reviewTarget(id:string,status:'approved'|'rejected'|'revoked',decision:string,grant?:TargetGrant):Promise<TargetAuthorization> {
    const request=(await this.targetAuthorizations()).find(item=>item.id===id);
    if(!request)throw new Error('Target authorization request not found.');
    if(status==='approved'&&(!grant||grant.ownerId!==request.ownerId||grant.origin!==request.origin))throw new Error('Approval must match the requested owner and exact origin.');
    const updated:TargetAuthorization={...request,status,decision,reviewedAt:new Date().toISOString(),grant:status==='approved'?grant:undefined};
    (await this.db.prepare('UPDATE target_authorizations SET document=? WHERE id=?').run(JSON.stringify(updated),id));
    return updated;
  }
  async approvedTargets():Promise<TargetGrant[]> {return (await this.targetAuthorizations()).flatMap(item=>item.status==='approved'&&item.grant?[item.grant]:[]);}
  /** Delete child evidence records transactionally. Artifact byte deletion is handled by the caller. */
  async deleteProject(projectId:string):Promise<string[]> {
    const timelines=((await this.db.prepare('SELECT t.id FROM timelines t JOIN experiments e ON e.id=t.experiment_id WHERE e.project_id=?').all(projectId)) as {id:string}[]).map(r=>r.id);
    await this.db.transaction(async()=>{
      (await this.db.prepare('DELETE FROM analysis_steps WHERE analysis_id IN (SELECT a.id FROM butterfly_analyses a JOIN experiments e ON a.source_experiment_id=e.id WHERE e.project_id=?)').run(projectId));
      (await this.db.prepare('DELETE FROM regression_results WHERE healing_id IN (SELECT h.id FROM healing_sessions h JOIN experiments e ON h.source_experiment_id=e.id WHERE e.project_id=?)').run(projectId));
      for(const table of ['butterfly_analyses','healing_sessions']) (await this.db.prepare(`DELETE FROM ${table} WHERE source_experiment_id IN (SELECT id FROM experiments WHERE project_id=?)`).run(projectId));
      (await this.db.prepare('DELETE FROM artifact_registry WHERE timeline_id IN (SELECT t.id FROM timelines t JOIN experiments e ON e.id=t.experiment_id WHERE e.project_id=?)').run(projectId));
      (await this.db.prepare('DELETE FROM invariant_snapshots WHERE experiment_id IN (SELECT id FROM experiments WHERE project_id=?)').run(projectId));
      (await this.db.prepare('DELETE FROM timelines WHERE experiment_id IN (SELECT id FROM experiments WHERE project_id=?)').run(projectId));
      (await this.db.prepare('DELETE FROM experiments WHERE project_id=?').run(projectId));
      for(const table of ['journeys','project_invariants','environments','project_integrations']) (await this.db.prepare(`DELETE FROM ${table} WHERE project_id=?`).run(projectId));
      (await this.db.prepare('DELETE FROM projects WHERE id=?').run(projectId));
      });
    return timelines;
  }
}
