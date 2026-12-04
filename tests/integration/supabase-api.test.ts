import { describe,it,expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { startServices } from '../../apps/api/src/main.ts';
import { localHttp } from '../helpers/http.ts';

describe.skipIf(process.env.ALTERNATEOS_TEST_SUPABASE!=='1')('existing API with Supabase persistence',()=>{
  it('registers and authenticates through existing routes and rolls back the isolated test account',async()=>{
    const services=await startServices({database:'postgres',fixture:false,listen:false,port:26545,dataRoot:'work/supabase-api-check'});
    const email=`${randomUUID()}@example.test`,password='private-synthetic-postgres-test-password';
    try{
      await expect(services.store.db.transaction(async()=>{
        const response=await localHttp(services.server,services.origin+'/api/auth/register',{method:'POST',headers:{Origin:services.origin,'Content-Type':'application/json'},body:JSON.stringify({email,password,name:'API persistence verification'})});
        expect(response.status).toBe(201);
        const registered=await response.json() as {user:{id:string;email:string};csrf:string};
        expect(registered.user.email).toBe(email);
        const cookie=response.headers.getSetCookie()[0]!.split(';')[0]!;
        const session=await localHttp(services.server,services.origin+'/api/auth/me',{headers:{Cookie:cookie,Origin:services.origin}});
        expect(session.status).toBe(200);expect((await session.json() as {user:{id:string}}).user.id).toBe(registered.user.id);
        const projects=await localHttp(services.server,services.origin+'/api/projects',{headers:{Cookie:cookie,Origin:services.origin}});
        expect(projects.status).toBe(200);expect(await projects.json()).toEqual([]);
        const anonymous=await localHttp(services.server,services.origin+'/api/projects',{headers:{Origin:services.origin}});
        expect(anonymous.status).toBe(401);
        throw new Error('Rollback the test API account');
      })).rejects.toThrow('Rollback the test API account');
      expect(await services.store.db.prepare('SELECT id FROM users WHERE email=?').get(email)).toBeUndefined();
    }finally{await services.close();}
  },30000);
});
