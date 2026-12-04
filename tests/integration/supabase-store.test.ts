import { describe,it,expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { Store } from '../../packages/database/src/index.ts';
import { PostgresDatabase } from '../../packages/database/src/postgres.ts';
import { Authentication } from '../../apps/api/src/auth.ts';

describe.skipIf(process.env.ALTERNATEOS_TEST_SUPABASE!=='1')('existing Store on real Supabase',()=>{
  it('uses the same account/project/session methods with nested transactions and complete rollback',async()=>{
    const connection=new PostgresDatabase(process.env);
    const store=await Store.open('unused',{fixture:false,recover:false,postgres:connection});
    const id=randomUUID();
    try{
      await expect(connection.transaction(async()=>{
        const alice=await store.workspace.createAccount(`${id}@example.test`,'Store integration',null);
        const bob=await store.workspace.createAccount(`${id}-other@example.test`,'Other owner',null);
        expect(alice.workspaceId).toBeTruthy();
        const project=await store.workspace.createProject(alice,'Real PostgreSQL project');
        expect(await store.workspace.owns(alice.id,project.id)).toBe(true);
        expect(await store.workspace.owns(bob.id,project.id)).toBe(false);
        const auth=new Authentication(store.workspace,'work/supabase-store-auth','http://127.0.0.1:4310');
        const token=await auth.createToken(alice.id,'Transactional MCP token');
        expect((await auth.authenticate({headers:{authorization:`Bearer ${token.token}`}}))?.user.id).toBe(alice.id);
        await store.db.prepare('DELETE FROM api_tokens WHERE user_id=?').run(alice.id);
        expect(await auth.authenticate({headers:{authorization:`Bearer ${token.token}`}})).toBeUndefined();
        throw new Error('Rollback all synthetic test records');
      })).rejects.toThrow('Rollback all synthetic test records');
      expect(await store.db.prepare('SELECT id FROM users WHERE email=?').get(`${id}@example.test`)).toBeUndefined();
    }finally{await store.close();}
  });
});
