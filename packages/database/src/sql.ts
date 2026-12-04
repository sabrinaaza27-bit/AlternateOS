import { AsyncLocalStorage } from 'node:async_hooks';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { PostgresDatabase } from './postgres.ts';

export interface Statement {
  get(...values:(SQLInputValue|undefined)[]):Promise<Record<string,unknown>|undefined>;
  all(...values:(SQLInputValue|undefined)[]):Promise<Record<string,unknown>[]>;
  run(...values:(SQLInputValue|undefined)[]):Promise<unknown>;
}
export interface SqlDatabase {
  readonly dialect:'sqlite'|'postgres';
  prepare(sql:string):Statement;
  exec(sql:string):Promise<void>;
  transaction<T>(work:()=>Promise<T>):Promise<T>;
  close():Promise<void>;
}

/** Serialize SQLite operations across asynchronous handlers; transactions retain the slot. */
export class SqliteDatabase implements SqlDatabase {
  readonly dialect='sqlite' as const;
  private readonly context=new AsyncLocalStorage<{active:boolean;transaction:boolean;savepoint:number}>();
  private pending:Promise<unknown>=Promise.resolve();
  constructor(readonly native:DatabaseSync){}
  private async exclusive<T>(work:()=>Promise<T>):Promise<T>{
    const current=this.context.getStore();
    if(current){if(!current.active)throw new Error('The database scope has ended.');return work();}
    const run=this.pending.then(async()=>{const context={active:true,transaction:false,savepoint:0};try{return await this.context.run(context,work);}finally{context.active=false;}});
    this.pending=run.catch(()=>undefined);return run;
  }
  prepare(sql:string):Statement{
    const statement=this.native.prepare(sql);
    const values=(input:(SQLInputValue|undefined)[])=>input.map(v=>v??null);
    return {get:(...input)=>this.exclusive(async()=>statement.get(...values(input))),all:(...input)=>this.exclusive(async()=>statement.all(...values(input))),run:(...input)=>this.exclusive(async()=>statement.run(...values(input)))};
  }
  exec(sql:string){return this.exclusive(async()=>{this.native.exec(sql);});}
  transaction<T>(work:()=>Promise<T>):Promise<T>{return this.exclusive(async()=>{
    const context=this.context.getStore()!;
    if(context.transaction){
      const name=`alternateos_sp_${++context.savepoint}`;this.native.exec(`SAVEPOINT ${name}`);
      try{const result=await work();this.native.exec(`RELEASE SAVEPOINT ${name}`);return result;}catch(error){this.native.exec(`ROLLBACK TO SAVEPOINT ${name}; RELEASE SAVEPOINT ${name}`);throw error;}
    }
    context.transaction=true;
    this.native.exec('BEGIN IMMEDIATE');
    try{const result=await work();this.native.exec('COMMIT');return result;}catch(error){this.native.exec('ROLLBACK');throw error;}finally{context.transaction=false;}
  });}
  close(){return this.exclusive(async()=>{this.native.close();});}
}

const tables=new Set(['migrations','users','workspaces','projects','journeys','experiments','timelines','butterfly_analyses','healing_sessions','invariant_snapshots','artifact_registry','analysis_steps','regression_results','project_invariants','sessions','api_tokens','environments','github_connections','oauth_challenges','project_integrations','target_authorizations','account_identities','rate_limit_windows']);

/** Translate only the fixed internal SQLite statement dialect, never user-supplied SQL. */
export function postgresStatement(source:string):string{
  let sql=source.replace(/\bINSERT OR IGNORE INTO\b/gi,'INSERT INTO');
  if(/\bINSERT OR IGNORE INTO\b/i.test(source))sql=sql.replace(/;?\s*$/,' ON CONFLICT DO NOTHING');
  sql=sql.replace(/\bcount\(\*\)/gi,'count(*)::int').replace(/json_extract\((\w+),\s*'\$\.([a-zA-Z_]+)'\)/g,"($1::jsonb->>'$2')");
  sql=sql.replace(/\b(FROM|JOIN|INTO|UPDATE)\s+([a-z_]+)/gi,(full,keyword:string,table:string)=>tables.has(table)?`${keyword} alternateos.${table}`:full);
  sql=sql.replace(/INSERT INTO alternateos\.migrations VALUES/gi,'INSERT INTO alternateos.migrations(version) VALUES');
  const columns:Record<string,string>={journeys:'id,project_id,document',environments:'id,project_id,document',target_authorizations:'id,owner_id,origin,document'};
  sql=sql.replace(/INSERT INTO alternateos\.(journeys|environments|target_authorizations) VALUES/gi,(_,table:string)=>`INSERT INTO alternateos.${table}(${columns[table]}) VALUES`);
  sql=sql.replace(/\browid\b/g,'_ordinal');
  sql=sql.replace(/\bAS ([a-z_]+[A-Z][a-zA-Z_]*)/g,'AS "$1"');
  let quote='',parameter=0,output='';
  for(let i=0;i<sql.length;i++){
    const c=sql[i]!;
    if(quote){output+=c;if(c===quote){if(sql[i+1]===quote)output+=sql[++i];else quote='';}}
    else if(c==="'"||c==='"'){quote=c;output+=c;}else output+=c==='?'?`$${++parameter}`:c;
  }
  return output;
}

export class PostgresStatements implements SqlDatabase {
  readonly dialect='postgres' as const;
  constructor(readonly connection:PostgresDatabase){}
  prepare(source:string):Statement{
    const sql=postgresStatement(source),query=(values:(SQLInputValue|undefined)[])=>this.connection.query(sql,values.map(v=>v??null));
    const normalize=(row:Record<string,unknown>)=>Object.fromEntries(Object.entries(row).map(([key,value])=>{
      if(['expires_at','expiresAt','size_bytes','_ordinal'].includes(key)&&typeof value==='string'&&/^-?\d+$/.test(value)){const number=Number(value);if(!Number.isSafeInteger(number))throw new Error('Database integer exceeds the safe application range.');return [key,number];}return [key,value];
    }));
    return {get:async(...values)=>{const row=(await query(values)).rows[0];return row?normalize(row):undefined;},all:async(...values)=>(await query(values)).rows.map(normalize),run:async(...values)=>query(values)};
  }
  async exec(sql:string){await this.connection.query(postgresStatement(sql));}
  transaction<T>(work:()=>Promise<T>){return this.connection.transaction(work);}
  close(){return this.connection.close();}
}
