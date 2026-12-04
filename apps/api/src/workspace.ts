import type { PrivateArtifacts } from './artifacts.ts';
import { GoogleIntegration } from './google.ts';
import { JourneyRecorder } from '../../../packages/browser-runner/src/recorder.ts';
import { randomUUID } from 'node:crypto';
import type { Express, Request } from 'express';
import { join } from 'node:path';
import { lstat, rm } from 'node:fs/promises';
import { z } from 'zod';
import { Authentication, digest, hashPassword, verifyPassword, HttpError } from './auth.ts';
import { GitHubIntegration } from './github.ts';
import { applicationUrlSchema, connectionInputSchema, environmentSchema, scenarioSchema, type Scenario, type Environment, type RepositoryLink } from '../../../packages/shared-types/src/product.ts';
import type { Store } from '../../../packages/database/src/index.ts';
import type { Engine } from '../../../packages/core-engine/src/index.ts';
import type { Experiment } from '../../../packages/shared-types/src/index.ts';
import type { TargetPolicy } from '../../../packages/browser-runner/src/targets.ts';
import { timelineIdPattern } from '../../../packages/browser-runner/src/security.ts';

const credentials=z.object({email:z.string().email().max(254).transform(v=>v.toLowerCase()),password:z.string().min(12).max(128)}).strict();
const projectInput=z.object({name:z.string().trim().min(1).max(80),archived:z.boolean().optional()}).strict();
export class ProductContext {
  privateArtifacts?:PrivateArtifacts;
  readonly auth:Authentication;
  readonly github:GitHubIntegration;
  readonly google:GoogleIntegration;
  readonly recordings=new JourneyRecorder();
  readonly recorderEnabled=process.env.ALTERNATEOS_RECORDER==='1';
  constructor(readonly store:Store,readonly engine:Engine,readonly policy:TargetPolicy,dataRoot:string,readonly origin:string,readonly artifactRoot:string){this.policy.grantSource=async ()=>(await store.workspace.approvedTargets());this.auth=new Authentication(store.workspace,dataRoot,origin);this.github=new GitHubIntegration(this.auth);this.google=new GoogleIntegration(this.auth);}
  async user(req:Request,mutation=false){return (await this.auth.require(req,mutation)).user;}
  async project(req:Request,id=String(req.headers['x-alternateos-project']??''),includeArchived=true){const user=(await this.user(req));if(!(await this.store.workspace.owns(user.id,id,includeArchived)))throw new HttpError(404,'Project not found.');return (await this.store.workspace.projects(user.id)).find(p=>p.id===id)!;}
  async scenario(req:Request):Promise<Scenario>{const project=(await this.project(req,undefined,false));const id=String(req.headers['x-alternateos-scenario']??'');const scenarios=(await this.store.workspace.scenarios(project.id));const scenario=id?scenarios.find(s=>s.id===id):scenarios[0];if(!scenario)throw new HttpError(422,'Create and select a scenario before running an experiment.');return scenario;}
  async environment(req:Request,projectId:string,id:string){(await this.project(req,projectId,false));const e=(await this.store.workspace.environments(projectId)).find(e=>e.id===id);if(!e)throw new HttpError(404,'Environment not found.');(await this.policy.authorize((await this.user(req)).id,e.grantId,e.url));return e;}
  async experiment(req:Request,id:string):Promise<Experiment>{const record=(await this.store.get(id));if(!record)throw new HttpError(404,'Experiment not found.');(await this.project(req,record.projectId));if(req.headers['x-alternateos-project']&&record.projectId!==req.headers['x-alternateos-project'])throw new HttpError(404,'Experiment not found in this project.');return record;}
  async list(req:Request):Promise<Experiment[]>{const user=(await this.user(req));const id=req.headers['x-alternateos-project'];if(id)(await this.project(req,String(id)));return (await this.store.workspace.experiments(user.id,id?String(id):undefined));}
  async executionContext(req:Request){const scenario=(await this.scenario(req));if(!scenario.rules.length)throw new HttpError(422,'Define at least one observable invariant.');const user=(await this.user(req)),environment=(await this.environment(req,scenario.projectId,scenario.environmentId));if(!environment.executionConsent||!(await this.policy.authorize(user.id,environment.grantId,environment.url)).allowMutations)throw new HttpError(403,'An administrator must approve state-changing experiments for this target.');const active=(await this.store.workspace.experiments(user.id)).filter(e=>['running','queued'].includes(e.status));if(active.length>=3)throw new HttpError(429,'Account execution quota: three active or queued experiments.');const today=(await this.store.db.prepare('SELECT count(*) AS count FROM experiments e JOIN projects p ON e.project_id=p.id WHERE p.owner_id=? AND e.created_at>=?').get(user.id,new Date(Date.now()-86400000).toISOString())) as {count:number};if(today.count>=200)throw new HttpError(429,'Account execution quota: 200 executions per 24 hours.');return {ownerId:user.id,scenario,environment};}
  private async demo(userId:string){
    const url=process.env.ALTERNATEOS_DEMO_URL,grantId=process.env.ALTERNATEOS_DEMO_GRANT_ID;
    if(!url||!grantId)return {available:false as const};
    try{applicationUrlSchema.parse(url);const grant=(await this.policy.authorize(userId,grantId,url));if(!grant.allowMutations)return {available:false as const};return {available:true as const,url,name:'Owner-provided demonstration'};}catch{return {available:false as const};}
  }
  private async commitConnection(req:Request,name:string,token:string){
    const user=(await this.user(req));
    let ticket:{ownerId:string;projectId:string;existing:boolean;name:string;environment:Environment;repository?:RepositoryLink;issuedAt:number};
    try{ticket=JSON.parse(this.auth.unseal(token));}catch{throw new HttpError(400,'Invalid connection verification. Validate the application again.');}
    if(ticket.ownerId!==user.id||ticket.name!==name||!Number.isFinite(ticket.issuedAt)||Date.now()-ticket.issuedAt>300000||ticket.issuedAt>Date.now())throw new HttpError(403,'Connection verification expired or belongs to another account. Validate again.');
    (await this.policy.authorize(user.id,ticket.environment.grantId,ticket.environment.url));
    const already=(await this.store.workspace.owns(user.id,ticket.projectId));
    if(ticket.existing&&!already)throw new HttpError(404,'Project not found.');
    if(already){
      if(!(await this.store.workspace.owns(user.id,ticket.projectId,false)))throw new HttpError(409,'Restore the archived project before connecting an environment.');
      const environments=(await this.store.workspace.environments(ticket.projectId));
      if(environments.some(e=>e.id===ticket.environment.id))return (await this.store.workspace.projects(user.id)).find(p=>p.id===ticket.projectId)!;
      if(!ticket.existing)throw new HttpError(409,'This connection was already used.');
      if(environments.length>=5)throw new HttpError(429,'Environment quota reached (5).');
    }
    await this.store.db.transaction(async()=>{
      if(!already)(await this.store.workspace.createProject(user,name,ticket.projectId));
      (await this.store.workspace.saveEnvironment(environmentSchema.parse(ticket.environment)));
      if(ticket.repository)(await this.store.workspace.linkRepository(ticket.projectId,ticket.repository));
      });
    return (await this.store.workspace.projects(user.id)).find(p=>p.id===ticket.projectId)!;
  }
  routes(app:Express):void{
    const authAttempts=new Map<string,{count:number;until:number}>();
    app.use('/api/auth',(req,_res,next)=>{if(req.method==='GET'){next();return;}if(req.headers.origin!==this.origin&&!(this.origin.startsWith('http://127.0.0.1:')&&req.headers.origin==='http://127.0.0.1:5173'))throw new HttpError(403,'Authentication requests require the application origin.');const key=digest(`${req.socket.remoteAddress}:${req.path==='/register'?'register':req.path==='/login'?'login':'session'}`),now=Date.now();const old=authAttempts.get(key);const state=old&&old.until>now?old:{count:0,until:now+60000};if(++state.count>15)throw new HttpError(429,'Too many authentication attempts. Try again in one minute.');authAttempts.set(key,state);next();});
    app.get('/api/auth/config',(_req,res)=>res.json({githubConfigured:this.github.configured,googleConfigured:this.google.configured,sourceUpload:false,sourceExecution:false,recorder:this.recorderEnabled}));
    app.post('/api/auth/register',async(req,res)=>{const input=credentials.extend({name:z.string().trim().min(1).max(80)}).parse(req.body);const hash=await hashPassword(input.password);if((await this.store.db.prepare('SELECT id FROM users WHERE email=?').get(input.email)))throw new HttpError(409,'Account cannot be created with these details.');const account=(await this.store.workspace.createAccount(input.email,input.name,hash));res.status(201).json((await this.auth.start(res,account)));});
    app.post('/api/auth/login',async(req,res)=>{const input=credentials.parse(req.body);const row=(await this.store.db.prepare('SELECT id,password_hash FROM users WHERE email=?').get(input.email)) as {id:string;password_hash:string|null}|undefined;if(!await verifyPassword(input.password,row?.password_hash))throw new HttpError(401,'Email or password was not accepted.');res.json((await this.auth.start(res,(await this.store.workspace.account(row!.id))!)));});
    app.get('/api/auth/me',async (req,res)=>{const auth=(await this.auth.require(req));res.json({user:auth.user,csrf:auth.bearer?null:this.auth.csrf(auth.token)});});
    app.post('/api/auth/logout',async (req,res)=>{const auth=(await this.auth.require(req,true));(await this.auth.revoke(auth.token));res.append('Set-Cookie',this.auth.cookieString('',0));res.json({signedOut:true});});
    app.post('/api/auth/revoke-sessions',async (req,res)=>{const auth=(await this.auth.require(req,true));(await this.store.db.prepare('DELETE FROM sessions WHERE user_id=?').run(auth.user.id));res.append('Set-Cookie',this.auth.cookieString('',0));res.json({revoked:true});});
    this.github.routes(app);
    this.google.routes(app);
    app.use('/api',async (req,_res,next)=>{if(req.path==='/health'){next();return;}(await this.auth.require(req,!['GET','HEAD'].includes(req.method)));next();});
    app.get('/api/account',async (req,res)=>res.json((await this.user(req))));
    app.patch('/api/account',async (req,res)=>{const body=z.object({name:z.string().trim().min(1).max(80)}).strict().parse(req.body);(await this.store.db.prepare('UPDATE users SET name=? WHERE id=?').run(body.name,(await this.user(req)).id));res.json((await this.store.workspace.account((await this.user(req)).id)));});
    app.get('/api/account/tokens',async (req,res)=>res.json((await this.store.db.prepare('SELECT substr(token_hash,1,12) AS id,name,expires_at AS expiresAt FROM api_tokens WHERE user_id=?').all((await this.user(req)).id))));
    app.post('/api/account/tokens',async (req,res)=>{const body=z.object({name:z.string().min(1).max(80)}).strict().parse(req.body);const count=(await this.store.db.prepare('SELECT count(*) AS count FROM api_tokens WHERE user_id=? AND expires_at>?').get((await this.user(req)).id,Date.now())) as {count:number};if(count.count>=5)throw new HttpError(429,'Revoke an existing MCP token before creating another.');res.status(201).json((await this.auth.createToken((await this.user(req)).id,body.name)));});
    app.delete('/api/account/tokens/:id',async (req,res)=>{if(!/^[a-f0-9]{12}$/.test(String(req.params.id)))throw new HttpError(400,'Invalid token reference.');(await this.store.db.prepare('DELETE FROM api_tokens WHERE user_id=? AND substr(token_hash,1,12)=?').run((await this.user(req)).id,String(req.params.id)));res.json({revoked:true});});
    app.get('/api/target-grants',async(req,res)=>{const user=await this.user(req);res.json((await this.policy.getAllGrants()).filter(g=>g.ownerId===user.id).map(g=>({id:g.id,origin:g.origin,allowMutations:g.allowMutations,secretNames:g.secretNames??[]})));});
    app.get('/api/project-connections',async (req,res)=>res.json({sourceUpload:false,demo:(await this.demo((await this.user(req)).id))}));
    app.get('/api/target-authorizations',async (req,res)=>res.json((await this.store.workspace.targetAuthorizations((await this.user(req)).id)).map(request=>({...request,grant:undefined}))));
    app.post('/api/target-authorizations',async (req,res)=>{
      const body=z.object({url:applicationUrlSchema,purpose:z.string().trim().min(10).max(500),ownershipConfirmed:z.literal(true)}).strict().parse(req.body);
      res.status(201).json((await this.store.workspace.requestTarget((await this.user(req)).id,new URL(body.url).href,body.purpose)));
    });
    app.post('/api/project-connections/validate',async(req,res)=>{
      const body=connectionInputSchema.parse(req.body),user=(await this.user(req)),url=new URL(body.url).href;
      const existing=body.projectId?(await this.project(req,body.projectId,false)):undefined;
      if(existing&&existing.environments.length>=5)throw new HttpError(429,'Environment quota reached (5).');
      const grant=(await this.policy.getAllGrants()).find(g=>g.ownerId===user.id&&g.origin===new URL(url).origin&&g.allowMutations);
      if(!grant)throw new HttpError(403,'This application needs authorization. Request approval below; no project has been created.');
      if(body.source==='demo'){const demo=(await this.demo(user.id));if(!demo.available||demo.url!==body.url)throw new HttpError(403,'No authorized demonstration target is configured for this account.');}
      const repository=body.source==='github'?await this.github.link(user.id,body.repositoryId!,body.branch!):undefined;
      const target=await this.policy.pin(user.id,grant.id,url);
      let status:number;
      try{status=(await target.fetch(url)).status;}catch{throw new HttpError(422,'The approved application could not be reached securely. Check the final URL, redirects, application availability and worker access.');}
      if(status<200||status>=300)throw new HttpError(422,`Application returned HTTP ${status}. No project has been created.`);
      const projectId=existing?.id??randomUUID(),issuedAt=Date.now();
      const environment=environmentSchema.parse({id:randomUUID(),projectId,name:body.environmentName,url,grantId:grant.id,version:repository?.commit??body.version,executionConsent:true,connectionStatus:'connected'});
      const connectionToken=this.auth.seal(JSON.stringify({ownerId:user.id,projectId,existing:Boolean(existing),name:existing?.name??body.name,environment,repository,issuedAt}));
      res.json({connectionToken,name:existing?.name??body.name,status,verifiedAt:new Date(issuedAt).toISOString(),environment,repository,expiresInSeconds:300});
    });
    app.get('/api/projects',async (req,res)=>res.json((await this.store.workspace.projects((await this.user(req)).id))));
    app.post('/api/projects',async (req,res)=>{const input=projectInput.extend({connectionToken:z.string().max(16000).optional()}).parse(req.body);res.status(201).json(input.connectionToken?(await this.commitConnection(req,input.name,input.connectionToken)):(await this.store.workspace.createProject((await this.user(req)),input.name)));});
    app.get('/api/projects/:id',async (req,res)=>res.json((await this.project(req,String(req.params.id)))));
    app.patch('/api/projects/:id',async (req,res)=>{const project=(await this.project(req,String(req.params.id))),input=projectInput.parse(req.body);(await this.store.workspace.updateProject(project.id,input.name,input.archived??project.archived));res.json((await this.project(req,project.id)));});
    app.delete('/api/projects/:id',async(req,res)=>{const project=(await this.project(req,String(req.params.id)));const input=z.object({confirmName:z.string()}).strict().parse(req.body);if(input.confirmName!==project.name)throw new HttpError(422,'Type the current project name to confirm deletion.');if((await this.store.workspace.experiments((await this.user(req)).id,project.id)).some(e=>['running','queued'].includes(e.status)))throw new HttpError(409,'Cancel this projectâ€™s active jobs before deleting it.');for(const recording of this.recordings.list((await this.user(req)).id,project.id))if(recording.status==='recording')await this.recordings.stop((await this.user(req)).id,recording.id);if(this.privateArtifacts){while(await this.privateArtifacts.purge(project.id)>0){ /* Remove private evidence before deleting its ownership records. */ }}const ids=(await this.store.workspace.deleteProject(project.id));for(const id of ids)if(timelineIdPattern.test(id)){const directory=join(this.artifactRoot,id);const stat=await lstat(directory).catch(()=>undefined);if(stat&&!stat.isSymbolicLink())await rm(directory,{recursive:true,force:true});}res.json({deleted:true});});
    app.post('/api/projects/:id/environments',async (req,res)=>{const project=(await this.project(req,String(req.params.id),false));if(project.environments.length>=5)throw new HttpError(429,'Environment quota reached (5).');const e=environmentSchema.omit({id:true,projectId:true,connectionStatus:true}).parse(req.body);(await this.policy.authorize((await this.user(req)).id,e.grantId,e.url));res.status(201).json((await this.store.workspace.saveEnvironment({...e,id:randomUUID(),projectId:project.id,connectionStatus:'unverified'})));});
    app.put('/api/projects/:id/environments/:environmentId',async (req,res)=>{const project=(await this.project(req,String(req.params.id),false)),id=String(req.params.environmentId);if(!project.environments.some(e=>e.id===id))throw new HttpError(404,'Environment not found.');const e=environmentSchema.omit({id:true,projectId:true,connectionStatus:true}).parse(req.body);(await this.policy.authorize((await this.user(req)).id,e.grantId,e.url));res.json((await this.store.workspace.saveEnvironment({...e,id,projectId:project.id,connectionStatus:'unverified'})));});
    app.post('/api/projects/:id/environments/:environmentId/validate',async(req,res)=>{const e=(await this.environment(req,String(req.params.id),String(req.params.environmentId)));try{const target=await this.policy.pin((await this.user(req)).id,e.grantId,e.url);const response=await target.fetch(e.url);e.connectionStatus=response.status>=200&&response.status<300?'connected':'unavailable';}catch{e.connectionStatus='unavailable';}res.json((await this.store.workspace.saveEnvironment(e)));});
    app.get('/api/projects/:id/scenarios',async (req,res)=>res.json((await this.store.workspace.scenarios((await this.project(req,String(req.params.id))).id))));
    app.post('/api/projects/:id/scenarios',async (req,res)=>{const project=(await this.project(req,String(req.params.id),false));if((await this.store.workspace.scenarios(project.id)).length>=20)throw new HttpError(429,'Scenario quota reached (20).');const input=scenarioSchema.parse({...req.body,id:randomUUID(),projectId:project.id});(await this.environment(req,project.id,input.environmentId));res.status(201).json((await this.store.workspace.saveScenario({...input,id:randomUUID(),projectId:project.id})));});
    app.put('/api/projects/:id/scenarios/:scenarioId',async (req,res)=>{const project=(await this.project(req,String(req.params.id),false)),id=String(req.params.scenarioId);const existing=(await this.store.workspace.scenarios(project.id)).find(s=>s.id===id);if(!existing)throw new HttpError(404,'Scenario not found.');const input=scenarioSchema.parse({...req.body,id:randomUUID(),projectId:project.id});(await this.environment(req,project.id,input.environmentId));if(input.journey.version!==existing.journey.version)throw new HttpError(409,'This scenario changed in another window. Reload before saving.');res.json((await this.store.workspace.saveScenario({...input,id,projectId:project.id,journey:{...input.journey,version:existing.journey.version+1}})));});
    app.delete('/api/projects/:id/scenarios/:scenarioId',async (req,res)=>{const project=(await this.project(req,String(req.params.id),false));(await this.store.workspace.deleteScenario(project.id,String(req.params.scenarioId)));res.json({deleted:true});});
    app.get('/api/projects/:id/recordings',async (req,res)=>res.json(this.recordings.list((await this.user(req)).id,(await this.project(req,String(req.params.id))).id)));
    app.post('/api/projects/:id/recordings',async(req,res)=>{if(!this.recorderEnabled)throw new HttpError(503,'The local recorder is disabled. Configure ALTERNATEOS_RECORDER=1 on the local interactive computer.');const p=(await this.project(req,String(req.params.id),false)),body=z.object({environmentId:z.string().uuid()}).strict().parse(req.body),e=(await this.environment(req,p.id,body.environmentId)),ownerId=(await this.user(req)).id;if(!e.executionConsent)throw new HttpError(403,'Approve state-changing interactions before recording.');const target=await this.policy.pin(ownerId,e.grantId,e.url);res.status(201).json(await this.recordings.start(ownerId,e,target));});
    app.get('/api/projects/:id/recordings/:recordingId',async (req,res)=>{const p=(await this.project(req,String(req.params.id))),record=this.recordings.get((await this.user(req)).id,String(req.params.recordingId));if(record.projectId!==p.id)throw new HttpError(404,'Recording not found.');res.json(record);});
    app.post('/api/projects/:id/recordings/:recordingId/stop',async(req,res)=>{const p=(await this.project(req,String(req.params.id))),record=this.recordings.get((await this.user(req)).id,String(req.params.recordingId));if(record.projectId!==p.id)throw new HttpError(404,'Recording not found.');res.json(await this.recordings.stop((await this.user(req)).id,record.id));});
    app.get('/api/activity',async (req,res)=>res.json((await this.store.workspace.experiments((await this.user(req)).id))));
    app.get('/api/projects/:id/repository/branches',async(req,res)=>{const p=(await this.project(req,String(req.params.id)));if(!p.repository)throw new HttpError(404,'No repository connected.');res.json(await this.github.branches((await this.user(req)).id,p.repository.id));});
    app.put('/api/projects/:id/repository',async(req,res)=>{const p=(await this.project(req,String(req.params.id),false));const input=z.object({repositoryId:z.number().int().positive(),branch:z.string().min(1).max(200)}).strict().parse(req.body);const repository=await this.github.link((await this.user(req)).id,input.repositoryId,input.branch);(await this.store.workspace.linkRepository(p.id,repository));res.json(repository);});
    app.delete('/api/projects/:id/repository',async (req,res)=>{const p=(await this.project(req,String(req.params.id)));(await this.store.workspace.linkRepository(p.id,null));res.json({disconnected:true});});
  }
}
