import { afterAll,beforeAll,describe,it,expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PostgresDatabase } from '../../packages/database/src/postgres.ts';

// External-database tests are explicit opt-in; the live run loads the owner's ignored .env.
const enabled=process.env.ALTERNATEOS_TEST_SUPABASE==='1';
describe.skipIf(!enabled)('actual Supabase transaction isolation',()=>{
  let db:PostgresDatabase;
  const ids:string[]=[];
  const next=()=>{const id=randomUUID();ids.push(id);return id;};
  const insert=(id:string)=>db.query('INSERT INTO alternateos.users(id,email,name) VALUES($1,$2,$3)',[id,`${id}@example.test`,'Transactional integration check']);
  beforeAll(()=>{db=new PostgresDatabase(process.env);});
  afterAll(async()=>{
    if(db){try{await db.query('DELETE FROM alternateos.users WHERE id=ANY($1::text[])',[ids]);}finally{await db.close();}}
  });
  it('uses a verified TLS connection and read-only transaction',async()=>{
    const result=await db.transaction(()=>db.query<{read_only:string}>("SELECT current_setting('transaction_read_only') AS read_only"),{readOnly:true});
    expect(result.rows[0]?.read_only).toBe('on');
  });
  it('commits related work and rolls back failed work without leaving a test account',async()=>{
    const committed=next();await db.transaction(()=>insert(committed));
    expect((await db.query('SELECT id FROM alternateos.users WHERE id=$1',[committed])).rowCount).toBe(1);
    await db.query('DELETE FROM alternateos.users WHERE id=$1',[committed]);
    const rejected=next();
    await expect(db.transaction(async()=>{await insert(rejected);throw new Error('Requested rollback');})).rejects.toThrow('Requested rollback');
    expect((await db.query('SELECT id FROM alternateos.users WHERE id=$1',[rejected])).rowCount).toBe(0);
  });
  it('rolls back a nested savepoint while retaining the outer transaction',async()=>{
    const outer=next(),inner=next();
    await db.transaction(async()=>{
      await insert(outer);
      await expect(db.transaction(async()=>{await insert(inner);throw new Error('Inner rollback');})).rejects.toThrow('Inner rollback');
      expect((await db.query('SELECT id FROM alternateos.users WHERE id=ANY($1::text[])',[[outer,inner]])).rows.map(r=>r.id)).toEqual([outer]);
    });
    expect((await db.query('SELECT id FROM alternateos.users WHERE id=$1',[inner])).rowCount).toBe(0);
    await db.query('DELETE FROM alternateos.users WHERE id=$1',[outer]);
  });
  it('keeps two concurrently active transactions on separate clients',async()=>{
    const a=next(),b=next();
    let release!:()=>void;const barrier=new Promise<void>(resolve=>{release=resolve;});let entered=0;
    const pids=await Promise.all([a,b].map(id=>db.transaction(async()=>{
      await insert(id);if(++entered===2)release();
      let timer:ReturnType<typeof setTimeout>|undefined;
      try{await Promise.race([barrier,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Transaction barrier timed out')),5000);})]);}finally{if(timer)clearTimeout(timer);}
      const visible=await db.query('SELECT id FROM alternateos.users WHERE id=ANY($1::text[])',[[a,b]]);
      expect(visible.rows.map(r=>r.id)).toEqual([id]);
      const pid=(await db.query<{pid:number}>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
      await db.query('DELETE FROM alternateos.users WHERE id=$1',[id]);return pid;
    })));
    expect(new Set(pids).size).toBe(2);
  });
  it('does not permit a read-only scope to become writable',async()=>{
    const id=next();
    await expect(db.transaction(()=>insert(id),{readOnly:true})).rejects.toMatchObject({code:'25006'});
    expect((await db.query('SELECT id FROM alternateos.users WHERE id=$1',[id])).rowCount).toBe(0);
  });
});
