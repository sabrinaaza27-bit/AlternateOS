import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { startServices } from '../../apps/api/src/main.ts';
import type { TargetTransport } from '../../packages/browser-runner/src/targets.ts';
import { localHttp } from '../helpers/http.ts';

describe('guided project onboarding through actual HTTP handlers and persistence',()=>{
  let services:Awaited<ReturnType<typeof startServices>>,directory:string,requests=0;
  type Session={cookie:string;csrf:string;id:string};let alice:Session,bob:Session,requestId:string,token:string,projectId:string;
  const appOrigin='http://127.0.0.1:25811';
  // A bounded HTTP test handler, not a project demo or invented browser outcome.
  const target=createServer((req,res)=>{res.statusCode=req.url==='/unavailable'?503:200;res.setHeader('Content-Type','text/html');res.end('<h1>Owned application connection test</h1>');});
  const transport:TargetTransport=async input=>{requests++;const response=await localHttp(target,input.url.href,{method:input.method,headers:input.headers});return {status:response.status,body:Buffer.from(await response.arrayBuffer()),headers:{'content-type':'text/html'},cookies:[]};};
  const call=async(path:string,body?:unknown,session=alice)=>{
    const response=await localHttp(services.server,`${services.origin}/api${path}`,{method:body===undefined?'GET':'POST',headers:{Origin:services.origin,'Content-Type':'application/json',...(session?{Cookie:session.cookie,'X-CSRF-Token':session.csrf}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
    return {status:response.status,data:await response.json()};
  };
  const input=(patch:Record<string,unknown>={})=>({source:'website',name:'My application',url:appOrigin+'/',environmentName:'Staging',version:'v1',consent:true,...patch});
  beforeAll(async()=>{
    directory=await mkdtemp(join(tmpdir(),'alternateos-onboarding-'));
    services=await startServices({listen:false,port:25810,dataRoot:directory,targetTransport:transport});
    for(const email of ['onboarding-alice@example.test','onboarding-bob@example.test']){
      const response=await localHttp(services.server,`${services.origin}/api/auth/register`,{method:'POST',headers:{Origin:services.origin,'Content-Type':'application/json'},body:JSON.stringify({email,name:email.split('@')[0],password:'genuine-connection-test-password'})});
      const data=await response.json();const session={cookie:response.headers.get('set-cookie')!.split(';')[0]!,csrf:data.csrf,id:data.user.id};if(!alice)alice=session;else bob=session;
    }
  });
  afterAll(async()=>{await services?.close();target.closeAllConnections();if(directory)await rm(directory,{recursive:true,force:true});});
  it('keeps unavailable capabilities honest and creates no project on entry',async()=>{
    expect((await call('/project-connections')).data.sourceUpload).toBe(false);
    expect((await call('/projects')).data).toEqual([]);
    expect((await call('/target-authorizations')).data).toEqual([]);
  });
  it('requires approval without contacting the target or making incomplete projects',async()=>{
    expect((await call('/project-connections/validate',input())).status).toBe(403);
    expect(requests).toBe(0);expect((await call('/projects')).data).toEqual([]);
    for(const url of ['not a url','http://169.254.169.254/','https://user:secret@example.org/','https://example.org/?token=secret'])expect((await call('/project-connections/validate',input({url}))).status).toBe(400);
    const result=await call('/target-authorizations',{url:appOrigin+'/',purpose:'I own this isolated staging application.',ownershipConfirmed:true});expect(result.status).toBe(201);requestId=result.data.id;expect(result.data.status).toBe('pending');
    const again=await call('/target-authorizations',{url:appOrigin+'/another-path',purpose:'Same authorized application.',ownershipConfirmed:true});expect(again.data.id).toBe(requestId);expect(requests).toBe(0);
  });
  it('scopes requests to the account and allows approval only from the local operator',async()=>{
    expect((await call('/target-authorizations',undefined,bob)).data).toEqual([]);
    expect((await call('/target-authorizations',{url:appOrigin+'/',purpose:'Trying to self-approve.',ownershipConfirmed:true,status:'approved',ownerId:alice.id},bob)).status).toBe(400);
    const run=promisify(execFile);const cli=resolve('apps/api/src/manage-targets.ts');
    const result=await run(process.execPath,[resolve('node_modules/tsx/dist/cli.mjs'),cli,'approve',requestId,'--allow-mutations','--allow-loopback','--reason','Verified local test ownership by the test operator.'],{env:{...process.env,ALTERNATEOS_DATA_DIR:directory},timeout:10000});
    expect(JSON.parse(result.stdout).status).toBe('approved');expect((await call('/target-grants')).data).toHaveLength(1);expect((await call('/target-grants',undefined,bob)).data).toEqual([]);
  });
  it('validates an approved real HTTP handler before project creation',async()=>{
    const unavailable=await call('/project-connections/validate',input({url:appOrigin+'/unavailable'}));expect(unavailable.status).toBe(422);expect((await call('/projects')).data).toEqual([]);
    const result=await call('/project-connections/validate',input());expect(result.status).toBe(200);expect(result.data.status).toBe(200);expect(result.data.environment.connectionStatus).toBe('connected');token=result.data.connectionToken;
    expect((await call('/projects')).data).toEqual([]);expect(requests).toBe(2);
    expect((await call('/projects',{name:'My application',connectionToken:token},bob)).status).toBe(403);
  });
  it('atomically connects projects, prevents repeated submit duplicates and supports another project',async()=>{
    const first=await call('/projects',{name:'My application',connectionToken:token});expect(first.status).toBe(201);projectId=first.data.id;expect(first.data.environments).toHaveLength(1);expect(first.data.experimentCount).toBe(0);
    expect((await call('/projects',{name:'My application',connectionToken:token})).data.id).toBe(projectId);expect((await call('/projects')).data).toHaveLength(1);
    const second=await call('/project-connections/validate',input({name:'Another application'}));await call('/projects',{name:'Another application',connectionToken:second.data.connectionToken});expect((await call('/projects')).data).toHaveLength(2);
    const existing=await call('/project-connections/validate',input({projectId,environmentName:'Preview'}));const attached=await call('/projects',{name:'My application',connectionToken:existing.data.connectionToken});expect(attached.data.environments).toHaveLength(2);expect((await call('/projects')).data).toHaveLength(2);
  });
  it('persists approvals and projects across service restart without environment-variable grants',async()=>{
    await services.close();services=await startServices({listen:false,port:25810,dataRoot:directory,targetTransport:transport});
    expect((await call('/projects')).data).toHaveLength(2);expect((await call('/target-grants')).data).toHaveLength(1);expect((await call('/projects',undefined,bob)).data).toEqual([]);
  });
  it('rejects expired proofs and approvals revoked after validation without creating projects',async()=>{
    const pending=await call('/project-connections/validate',input({name:'Must not be created'}));const ticket=JSON.parse(services.product!.auth.unseal(pending.data.connectionToken));ticket.issuedAt=Date.now()-301000;
    expect((await call('/projects',{name:'Must not be created',connectionToken:services.product!.auth.seal(JSON.stringify(ticket))})).status).toBe(403);
    (await services.store.workspace.reviewTarget(requestId,'revoked','Revoked by authorized test operator.'));
    expect((await call('/projects',{name:'Must not be created',connectionToken:pending.data.connectionToken})).status).toBe(403);expect((await call('/projects')).data).toHaveLength(2);
  });
  it('does not treat administrator inspection of the live database as an application restart',async()=>{
    // Queue-preservation storage fixture only, never a browser result.
    const id='operator-inspection-queued';const document=JSON.stringify({id,status:'queued',timelines:[],invariants:[],journey:{steps:[]},createdAt:new Date().toISOString()});
    (await services.store.db.prepare('INSERT INTO experiments VALUES(?,?,?,?)').run(id,projectId,new Date().toISOString(),document));
    await promisify(execFile)(process.execPath,[resolve('node_modules/tsx/dist/cli.mjs'),resolve('apps/api/src/manage-targets.ts'),'list'],{env:{...process.env,ALTERNATEOS_DATA_DIR:directory},timeout:10000});
    const row=(await services.store.db.prepare('SELECT document FROM experiments WHERE id=?').get(id)) as {document:string};expect(JSON.parse(row.document).status).toBe('queued');
  });
});
