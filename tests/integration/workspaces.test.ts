import { localHttp,localSocket } from '../helpers/http.ts';
import { WebSocket } from 'ws';
import type { Socket } from 'node:net';
import { runSchema,journeySchema,type Experiment } from '../../packages/shared-types/src/index.ts';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import { mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { startServices } from '../../apps/api/src/main.ts';
import { digest } from '../../apps/api/src/auth.ts';

describe('authenticated product boundaries through in-process HTTP',()=>{
  let services:Awaited<ReturnType<typeof startServices>>,directory:string;
  let alice:{cookie:string;csrf:string;id:string},bob:typeof alice,projectId:string;
  const call=async(path:string,body?:unknown,account?:typeof alice,method=body===undefined?'GET':'POST')=>{
    const response=await localHttp(services.server,`${services.origin}/api${path}`,{method,headers:{Origin:services.origin,'Content-Type':'application/json',...(account?{Cookie:account.cookie,'X-CSRF-Token':account.csrf}:{})},body:body===undefined?undefined:JSON.stringify(body)});
    return {response,data:await response.json()};
  };
  beforeAll(async()=>{directory=await mkdtemp(join(tmpdir(),'alternateos-product-'));services=await startServices({listen:false,port:25710,dataRoot:directory});});
  afterAll(async()=>{await services?.close();if(directory)await rm(directory,{recursive:true,force:true});});
  it('creates real isolated accounts with empty persistent workspaces',async()=>{
    const a=await call('/auth/register',{email:'alice@example.test',name:'Alice',password:'correct-horse-test-password'});expect(a.response.status).toBe(201);alice={cookie:a.response.headers.get('set-cookie')!.split(';')[0]!,csrf:a.data.csrf,id:a.data.user.id};
    const b=await call('/auth/register',{email:'bob@example.test',name:'Bob',password:'another-genuine-test-password'});bob={cookie:b.response.headers.get('set-cookie')!.split(';')[0]!,csrf:b.data.csrf,id:b.data.user.id};
    expect((await call('/projects',undefined,alice)).data).toEqual([]);expect((await call('/projects',undefined,bob)).data).toEqual([]);
    expect((await services.store.db.prepare('SELECT id FROM projects').all())).toEqual([]);
    expect((await call('/projects')).response.status).toBe(401);
    expect(a.response.headers.get('set-cookie')).toContain('HttpOnly');
  });
  it('persists multiple projects and rejects forged identity and cross-owner access',async()=>{
    const a=await call('/projects',{name:'Research portal'},alice),b=await call('/projects',{name:'Learning portal'},alice);projectId=a.data.id;
    expect(a.response.status).toBe(201);expect(a.data.id).not.toBe(b.data.id);expect((await call('/projects',undefined,alice)).data).toHaveLength(2);
    expect((await call(`/projects/${projectId}`,undefined,bob)).response.status).toBe(404);
    expect((await call(`/projects/${projectId}`,{name:'Stolen'},bob,'PATCH')).response.status).toBe(404);
    const forged=await localHttp(services.server,`${services.origin}/api/projects`,{headers:{'X-User-ID':alice.id}});expect(forged.status).toBe(401);
    const missingCsrf=await localHttp(services.server,`${services.origin}/api/projects`,{method:'POST',headers:{Cookie:alice.cookie,'Content-Type':'application/json',Origin:services.origin},body:'{"name":"CSRF"}'});expect(missingCsrf.status).toBe(403);
  });
  it('requires an administrator grant bound to an account ID before accepting targets',async()=>{
    const environment={name:'Staging',url:'http://127.0.0.1:25711/',grantId:'research-staging',version:'v1'};
    expect((await call(`/projects/${projectId}/environments`,environment,alice)).response.status).toBe(403);
    services.policy.grants.push({id:'research-staging',origin:'http://127.0.0.1:25711',ownerId:alice.id,allowMutations:true,allowLoopback:true});
    const e=await call(`/projects/${projectId}/environments`,environment,alice);expect(e.response.status).toBe(201);
    await expect(services.policy.authorize(bob.id,'research-staging',environment.url)).rejects.toThrow();
    const scenario=await call(`/projects/${projectId}/scenarios`,{name:'Open portal',environmentId:e.data.id,journey:{name:'Open portal',version:1,steps:[{id:'visit',type:'navigate'}]},rules:[{id:'title',name:'Portal visible',ruleType:'dom',selector:'h1',domOperator:'visible',severity:'high'}],config:{faults:[],budget:1}},alice);expect(scenario.response.status).toBe(201);
    expect((await call(`/projects/${projectId}/scenarios`,undefined,bob)).response.status).toBe(404);
  });
  it('authorizes actual WebSocket upgrades and filters frames by account and project',async()=>{
    const open=(account:typeof alice,project?:string)=>new Promise<WebSocket>((resolve,reject)=>{const socket=new WebSocket(services.origin.replace('http:','ws:')+`/ws${project?`?projectId=${project}`:''}`,{headers:{Origin:services.origin,Cookie:account.cookie},createConnection:()=>localSocket(services.server) as unknown as Socket});socket.once('open',()=>resolve(socket));socket.once('error',reject);});
    await expect(open(bob,projectId)).rejects.toThrow();
    const bobProject=(await call('/projects',{name:'Bob private project'},bob)).data;
    const first=await open(alice,projectId),second=await open(bob);const a:string[]=[],b:string[]=[];
    first.on('message',value=>a.push(JSON.parse(String(value)).experimentId));second.on('message',value=>b.push(JSON.parse(String(value)).experimentId));
    // ACL-only queued documents; these are not fabricated browser execution outcomes.
    const queued=(ownerId:string,project:string):Experiment=>({id:randomUUID(),ownerId,projectId:project,config:runSchema.parse({faults:[],budget:1}),journey:journeySchema.parse({name:'Access control fixture',version:1,steps:[{id:'visit',type:'navigate'}]}),invariants:[],status:'queued',createdAt:new Date().toISOString(),timelines:[],journeyHash:'acl-only',totalPossibleCombinations:1,executedCombinations:1});
    const one=queued(alice.id,projectId),two=queued(bob.id,bobProject.id),other=queued(alice.id,(await services.store.workspace.projects(alice.id)).find(p=>p.id!==projectId)!.id);
    for(const record of [one,two,other]){(await services.store.save(record));services.engine.emit('update',{type:'experiment.queued',experimentId:record.id});}
    await new Promise(resolve=>setTimeout(resolve,20));expect(a).toEqual([one.id]);expect(b).toEqual([two.id]);
    await Promise.all([new Promise<void>(resolve=>{first.once('close',()=>resolve());first.close();}),new Promise<void>(resolve=>{second.once('close',()=>resolve());second.close();})]);
  });
  it('rejects cross-owner access to an existing artifact and stale scenario revisions',async()=>{
    const record=(await services.store.workspace.experiments(alice.id,projectId))[0]!;
    const id=`${record.id}-t00`;
    // Authorization-only queued record and text bytes, never represented as browser evidence.
    record.timelines=[{id,experimentId:record.id,parentTimelineId:null,scenarioHash:'acl-only',faults:[],seed:2026,status:'queued',durationMs:0,network:[],consoleErrors:[],steps:[],invariants:[],failureSignature:null}];
    (await services.store.save(record));
    const directoryPath=join(directory,'artifacts',id);await mkdir(directoryPath,{recursive:true});await writeFile(join(directoryPath,'screenshot.png'),'ACL test bytes, not a screenshot');
    const own=await localHttp(services.server,`${services.origin}/api/artifacts/${id}/screenshot.png`,{headers:{Cookie:alice.cookie}});expect(own.status).toBe(200);expect(await own.text()).toBe('ACL test bytes, not a screenshot');
    expect((await localHttp(services.server,`${services.origin}/api/artifacts/${id}/screenshot.png`,{headers:{Cookie:bob.cookie}})).status).toBe(404);
    expect((await call(`/reports/${id}?format=json`,undefined,bob)).response.status).toBe(404);
    expect((await call(`/reports/${id}?format=json`,undefined,alice)).data.experiment.id).toBe(record.id);
    const scenario=(await services.store.workspace.scenarios(projectId))[0]!;
    expect((await call(`/projects/${projectId}/scenarios/${scenario.id}`,scenario,alice,'PUT')).response.status).toBe(200);
    expect((await call(`/projects/${projectId}/scenarios/${scenario.id}`,scenario,alice,'PUT')).response.status).toBe(409);
    expect((await call('/integrations/github',undefined,bob)).data.connected).toBe(false);
  });
  it('protects artifacts, reports, investigations, and session expiration',async()=>{
    const id=`${randomUUID()}-t00`;
    expect((await localHttp(services.server,`${services.origin}/api/artifacts/${id}/screenshot.png`,{headers:{Cookie:bob.cookie}})).status).toBe(404);
    expect((await localHttp(services.server,`${services.origin}/api/reports/${id}?format=json`,{headers:{Cookie:bob.cookie}})).status).toBe(404);
    expect((await call(`/analyses/${randomUUID()}`,undefined,bob)).response.status).toBe(404);
    const token=await call('/account/tokens',{name:'MCP client'},alice);expect(token.response.status).toBe(201);const hash=digest(token.data.token);expect((await services.store.db.prepare('SELECT token_hash FROM api_tokens WHERE token_hash=?').get(hash))).toBeTruthy();
    const bearer=await localHttp(services.server,`${services.origin}/api/projects`,{headers:{Authorization:`Bearer ${token.data.token}`}});expect(bearer.status).toBe(200);
    const idPrefix=hash.slice(0,12);await call(`/account/tokens/${idPrefix}`,undefined,alice,'DELETE');expect((await localHttp(services.server,`${services.origin}/api/projects`,{headers:{Authorization:`Bearer ${token.data.token}`}})).status).toBe(401);
    await call('/auth/logout',{},bob);expect((await call('/auth/me',undefined,bob)).response.status).toBe(401);
    (await services.store.db.prepare('UPDATE sessions SET expires_at=0 WHERE user_id=?').run(alice.id));expect((await call('/auth/me',undefined,alice)).response.status).toBe(401);
  });
});
