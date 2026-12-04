import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCheck, Clock3, ExternalLink, FileArchive, FlaskConical, Globe2, LoaderCircle, ShieldCheck, X } from 'lucide-react';
import { GitHubIcon as Github } from './brand.tsx';
import { connectionInputSchema, type Account, type ConnectionAvailability, type Environment, type Project, type RepositoryLink, type TargetAuthorization } from '../../../../packages/shared-types/src/product.ts';
import { request } from '../client.ts';
import { trapDialogFocus } from './dialog-focus.ts';

export type ConnectionMethod = 'github'|'website'|'upload'|'demo';
const methods = [
  {id:'github',title:'Connect GitHub',description:'Import your repositories and select a branch.',icon:Github,tone:'violet',hint:'Repository connection'},
  {id:'website',title:'Connect Website',description:'Test your running web application.',icon:Globe2,tone:'cyan',hint:'Running application'},
  {id:'upload',title:'Upload Project',description:'Import your application source files.',icon:FileArchive,tone:'blue',hint:'Isolated worker required'},
  {id:'demo',title:'Explore Demo',description:'Discover how AlternateOS investigates failures.',icon:FlaskConical,tone:'green',hint:'Optional guided exploration'},
] as const;

export function ConnectionMethods({onChoose}:{onChoose:(method:ConnectionMethod)=>void}) {
  return <div className="connection-methods">{methods.map(method=><article key={method.id} className={`connection-card ${method.tone}`}>
    <div className="connection-card-top"><span className="connection-icon"><method.icon size={23}/></span><span>{method.hint}</span></div>
    <h3>{method.title}</h3><p>{method.description}</p>
    <button className="connection-start" aria-label={`Get started with ${method.title}`} onClick={()=>onChoose(method.id)}>Get started <ArrowRight size={15}/></button>
  </article>)}</div>;
}

interface Grant {id:string;origin:string;allowMutations:boolean}
interface GitHubStatus {configured:boolean;connected:boolean;installationUrl:string|null}
interface Repository {id:number;full_name:string;private:boolean}
interface Branch {name:string;commit:{sha:string}}
interface Verification {connectionToken:string;name:string;status:number;verifiedAt:string;environment:Environment;repository?:RepositoryLink;expiresInSeconds:number}
interface Draft {ownerId:string;at:number;name:string;url:string;environmentName:string;version:string;projectId:string}
const resumeKey='alternateos:github-onboarding';
function readResume(ownerId:string):Draft|undefined {
  try{const draft=JSON.parse(sessionStorage.getItem(resumeKey)??'null') as Draft|null;if(draft?.ownerId===ownerId&&Date.now()-draft.at<900000)return draft;}catch{/* Storage is optional; no credentials are stored here. */}
}
export function hasGitHubOnboarding(ownerId:string):boolean {return Boolean(readResume(ownerId));}
export function clearGitHubOnboarding(){try{sessionStorage.removeItem(resumeKey);}catch{/* No sensitive state. */}}

export function ProjectOnboarding({method,onMethod,onClose,account,projects,onConnected,initialProjectId}:{initialProjectId?:string;method:ConnectionMethod|'choose';onMethod:(method:ConnectionMethod|'choose')=>void;onClose:()=>void;account:Account;projects:Project[];onConnected:(project:Project)=>Promise<void>}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const resumed=useRef(readResume(account.id));
  const [name,setName]=useState(resumed.current?.name??''),[url,setUrl]=useState(resumed.current?.url??'');
  const [environmentName,setEnvironmentName]=useState(resumed.current?.environmentName??'Staging'),[version,setVersion]=useState(resumed.current?.version??'unversioned'),[projectId,setProjectId]=useState(initialProjectId??resumed.current?.projectId??'');
  const [consent,setConsent]=useState(false),[purpose,setPurpose]=useState(''),[step,setStep]=useState<'details'|'authorization'|'verified'>('details');
  const [github,setGithub]=useState<GitHubStatus>(),[availability,setAvailability]=useState<ConnectionAvailability>(),[grants,setGrants]=useState<Grant[]>([]),[authorizations,setAuthorizations]=useState<TargetAuthorization[]>([]);
  const [repositories,setRepositories]=useState<Repository[]>([]),[repositoryId,setRepositoryId]=useState(0),[branches,setBranches]=useState<Branch[]>([]),[branch,setBranch]=useState(''),[query,setQuery]=useState('');
  const [verification,setVerification]=useState<Verification>(),[busy,setBusy]=useState(false),[repositoriesLoading,setRepositoriesLoading]=useState(false),[branchesLoading,setBranchesLoading]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState('');

  useEffect(()=>{const element=dialog.current;element?.showModal();return()=>element?.close();},[]);
  const loadApprovals=useCallback(async()=>{const [approved,pending]=await Promise.all([request<Grant[]>('/target-grants'),request<TargetAuthorization[]>('/target-authorizations')]);setGrants(approved);setAuthorizations(pending);},[]);
  useEffect(()=>{
    let active=true;
    void Promise.all([request<GitHubStatus>('/integrations/github'),request<ConnectionAvailability>('/project-connections'),request<Grant[]>('/target-grants'),request<TargetAuthorization[]>('/target-authorizations')]).then(([g,a,t,r])=>{
      if(!active)return;setGithub(g);setAvailability(a);setGrants(t);setAuthorizations(r);setLoading(false);
    }).catch(e=>{if(active){setError(String(e));setLoading(false);}});
    return()=>{active=false;};
  },[]);
  useEffect(()=>{
    if(method!=='demo'||!availability?.demo.available)return;
    setUrl(availability.demo.url??'');setName(previous=>previous||'My investigation');setEnvironmentName('Demonstration');
  },[method,availability]);
  useEffect(()=>{
    if(method!=='github'||!github?.connected||!github.configured)return;
    let active=true;setRepositoriesLoading(true);
    void request<Repository[]>('/integrations/github/repositories').then(data=>{if(active)setRepositories(data);}).catch(e=>{if(active)setError(String(e));}).finally(()=>{if(active)setRepositoriesLoading(false);});
    return()=>{active=false;};
  },[method,github?.connected,github?.configured]);
  useEffect(()=>{
    if(!repositoryId){setBranches([]);return;}
    let active=true;setBranchesLoading(true);
    void request<Branch[]>(`/integrations/github/repositories/${repositoryId}/branches`).then(data=>{if(active)setBranches(data);}).catch(e=>{if(active)setError(String(e));}).finally(()=>{if(active)setBranchesLoading(false);});
    return()=>{active=false;};
  },[repositoryId]);
  useEffect(()=>{
    if(step!=='authorization')return;
    let active=true;const interval=setInterval(()=>{if(active)void loadApprovals().catch(e=>{if(active)setError(String(e));});},5000);
    return()=>{active=false;clearInterval(interval);};
  },[step,loadApprovals]);

  let origin='';try{origin=new URL(url).origin;}catch{/* The input schema supplies the user-facing validation error. */}
  const grant=grants.find(item=>item.origin===origin&&item.allowMutations);
  const authorization=authorizations.find(item=>item.origin===origin);
  const existing=projects.find(project=>project.id===projectId);
  const title=method==='choose'?'Connect your application':methods.find(item=>item.id===method)!.title;
  const resetMethod=(next:ConnectionMethod|'choose')=>{setStep('details');setVerification(undefined);setError('');onMethod(next);};
  const act=async(work:()=>Promise<void>)=>{setBusy(true);setError('');try{await work();}catch(e){setError(e instanceof Error?e.message:'Connection could not be completed.');}finally{setBusy(false);}};
  const validate=()=>act(async()=>{
    const body=connectionInputSchema.parse({source:method==='github'?'github':method==='demo'?'demo':'website',name:existing?.name??name,url,environmentName,version,consent,...(projectId?{projectId}:{}),...(method==='github'?{repositoryId,branch}:{})});
    setVerification(await request<Verification>('/project-connections/validate',body));setStep('verified');
  });
  const submitDetails=(event:FormEvent)=>{
    event.preventDefault();setError('');
    const parsed=connectionInputSchema.safeParse({source:method==='github'?'github':method==='demo'?'demo':'website',name:existing?.name??name,url,environmentName,version,consent,...(projectId?{projectId}:{}),...(method==='github'?{repositoryId,branch}:{})});
    if(!parsed.success){setError(parsed.error.issues.map(issue=>issue.message).join(' '));return;}
    setStep('authorization');
  };
  const requestApproval=()=>act(async()=>{
    const result=await request<TargetAuthorization>('/target-authorizations',{url,purpose,ownershipConfirmed:consent});
    setAuthorizations(previous=>[result,...previous.filter(item=>item.id!==result.id)]);
  });
  const authorizeGitHub=()=>{
    try{sessionStorage.setItem(resumeKey,JSON.stringify({ownerId:account.id,at:Date.now(),name,url,environmentName,version,projectId} satisfies Draft));}catch{/* OAuth still works without restoring optional form fields. */}
    location.assign('/api/integrations/github/start');
  };
  const complete=()=>act(async()=>{
    if(!verification)return;
    const project=await request<Project>('/projects',{name:verification.name,connectionToken:verification.connectionToken});
    clearGitHubOnboarding();await onConnected(project);
  });
  const close=()=>{if(!busy){clearGitHubOnboarding();onClose();}};

  return <dialog ref={dialog} className="onboarding-dialog" aria-labelledby="onboarding-title" onKeyDown={event=>{if(dialog.current)trapDialogFocus(event,dialog.current);}} onCancel={event=>{event.preventDefault();close();}}>
    <div className="onboarding-heading"><div><span className="eyebrow">YOUR NEXT APPLICATION</span><h2 id="onboarding-title">{title}</h2></div><button className="icon-button" aria-label="Close project connection" disabled={busy} onClick={close}><X size={19}/></button></div>
    {method==='choose'?<><p className="onboarding-intro">Choose how to bring your application into AlternateOS. Your existing projects stay right where they are.</p><ConnectionMethods onChoose={resetMethod}/></>:<>
      <button className="onboarding-back" disabled={busy} onClick={()=>resetMethod('choose')}><ArrowLeft size={14}/>All connection methods</button>
      {error&&<p className="form-error" role="alert">{error}</p>}
      {loading?<p className="onboarding-loading" role="status"><LoaderCircle className="spin" size={18}/>Checking available connections…</p>:method==='upload'?<div className="connection-unavailable"><span className="connection-icon blue"><FileArchive size={28}/></span><h3>Secure source upload is not available yet.</h3><p>Uploading and running source requires private archive storage, archive validation, and a disposable execution worker with resource and network limits. That infrastructure is not configured here.</p><p>No files will be accepted or executed on the application host. Connect an already running website, or associate an authorized GitHub repository instead.</p><button className="secondary" onClick={()=>resetMethod('website')}>Connect a running website <ArrowRight size={14}/></button></div>:method==='demo'&&!availability?.demo.available?<div className="connection-unavailable"><span className="connection-icon green"><FlaskConical size={28}/></span><h3>No demonstration target is configured.</h3><p>The owner can provide a running demonstration and approve access to its exact origin. It will remain optional and separate from your own applications.</p><p>No demo projects or experiment results have been added to your workspace.</p><button className="secondary" onClick={()=>resetMethod('website')}>Connect your own application <ArrowRight size={14}/></button></div>:method==='github'&&(!github?.configured||!github.connected)?<div className="connection-unavailable"><span className="connection-icon violet"><Github size={28}/></span><h3>{github?.configured?'Authorize your repositories.':'GitHub configuration required.'}</h3>{github?.configured?<><p>Authorize the existing GitHub App, then select a repository and branch. Only repositories you and the App can access will be listed. Source code is not executed.</p><button className="primary" onClick={authorizeGitHub}>Authorize GitHub <ExternalLink size={14}/></button>{github.installationUrl&&<a className="secondary" href={github.installationUrl} target="_blank" rel="noreferrer">Manage repository access <ExternalLink size={13}/></a>}</>:<><p>The administrator must configure the read-only GitHub App before repositories can be connected. No repository list or authorization is simulated.</p><details className="setup-instructions"><summary>Administrator setup instructions</summary><ol><li>Create a GitHub App with read-only Contents and Metadata, and email read access for sign-in.</li><li>Set its callback to <code>http://127.0.0.1:4310/api/auth/github/callback</code>.</li><li>Configure <code>GITHUB_CLIENT_ID</code>, <code>GITHUB_CLIENT_SECRET</code>, and <code>GITHUB_APP_SLUG</code> privately on the server, then restart it.</li><li>Install the App on selected repositories. Return here to authorize your account.</li></ol></details><button className="secondary" onClick={()=>resetMethod('website')}>Connect a website instead</button></>}</div>:<>
        <ol className="connection-progress" aria-label="Connection progress">{['Application','Authorization','Open project'].map((label,index)=><li className={index===(step==='details'?0:step==='authorization'?1:2)?'current':''} aria-current={index===(step==='details'?0:step==='authorization'?1:2)?'step':undefined} key={label}><span>{index+1}</span>{label}</li>)}</ol>
        {step==='details'?<form className="connection-form" onSubmit={submitDetails}>
          {method==='github'&&<fieldset className="repository-connection"><legend>Choose an authorized repository</legend>{repositoriesLoading?<p role="status">Loading authorized repositories…</p>:repositories.length===0?<p>No authorized repositories are available. <a href={github?.installationUrl??'/app/integrations'} target="_blank" rel="noreferrer">Manage GitHub App access</a>, then reopen this connection.</p>:<><label className="field-label">Search repositories<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search authorized repositories…"/></label><div className="form-grid"><label className="field-label">Repository<select aria-label="Repository" required value={repositoryId||''} onChange={event=>{setRepositoryId(Number(event.target.value));setBranch('');}}><option value="">Select repository</option>{repositories.filter(repo=>repo.full_name.toLowerCase().includes(query.toLowerCase())).map(repo=><option key={repo.id} value={repo.id}>{repo.full_name}{repo.private?' · private':''}</option>)}</select></label><label className="field-label">Branch<select aria-label="Branch" required disabled={!repositoryId||branchesLoading} value={branch} onChange={event=>setBranch(event.target.value)}><option value="">{branchesLoading?'Loading branches…':'Select branch'}</option>{branches.map(item=><option key={item.name}>{item.name}</option>)}</select></label></div>{branch&&<p className="branch-commit">Latest branch commit <code>{branches.find(item=>item.name===branch)?.commit.sha}</code><small>The actual branch head is checked again when validating the connection. Arbitrary commit selection is not supported.</small></p>}</>}</fieldset>}
          <p className="onboarding-intro">{method==='github'?'Repository metadata connects your source history. Add the running application where browser experiments will execute.':method==='demo'?'Review the owner-provided target before explicitly creating your own project.':'Start with your running application. We will guide you through authorization before creating a project.'}</p>
          <label className="field-label">Destination<select aria-label="Destination" value={projectId} onChange={event=>setProjectId(event.target.value)}><option value="">Create a new project</option>{projects.filter(project=>!project.archived).map(project=><option key={project.id} value={project.id}>Add environment to {project.name}</option>)}</select></label>
          {!projectId&&<label className="field-label">Project name<input autoComplete="off" required value={name} onChange={event=>setName(event.target.value)} maxLength={80} placeholder="My application"/></label>}
          <label className="field-label">Application URL<input autoComplete="url" type="url" required readOnly={method==='demo'} value={url} onChange={event=>setUrl(event.target.value)} placeholder="https://staging.your-application.com" maxLength={500}/></label>
          <div className="form-grid"><label className="field-label">Environment name<input required value={environmentName} onChange={event=>setEnvironmentName(event.target.value)} maxLength={60}/></label><label className="field-label">Application version<input value={version} onChange={event=>setVersion(event.target.value)} maxLength={100} placeholder="Version or release"/></label></div>
          <label className="check-field"><input required type="checkbox" checked={consent} onChange={event=>setConsent(event.target.checked)}/>I own this application or have permission to test it, including state-changing actions and fault injection.</label>
          <div className="onboarding-footer"><span>No project is created until validation succeeds.</span><button className="primary" type="submit">Continue to authorization <ArrowRight size={14}/></button></div>
        </form>:step==='authorization'?<div className="connection-authorization"><div className="connection-summary"><Globe2 size={20}/><div><b>{existing?.name??name}</b><span>{url}</span><small>{environmentName} · {method==='github'?repositories.find(repo=>repo.id===repositoryId)?.full_name:version}</small></div></div>
          {grant?<><div className="authorization-state approved"><ShieldCheck size={20}/><div><h3>This application is approved for your account.</h3><p>We will validate the final URL using the existing protected application transport. Redirects and unapproved origins remain blocked.</p></div></div><button className="primary" disabled={busy} onClick={()=>void validate()}>{busy?<><LoaderCircle className="spin" size={15}/>Validating connection…</>:<>Validate connection <ArrowRight size={15}/></>}</button></>:<><div className="authorization-state"><Clock3 size={21}/><div><h3>{authorization?.status==='pending'?'Waiting for authorization':authorization?.status==='rejected'||authorization?.status==='revoked'?'Authorization needs review':'Request permission for this application'}</h3><p>{authorization?'Your request is saved. An administrator must verify your authorization before any connection is attempted.':'Tell the administrator which application you are authorized to test. This request does not contact the target or create a project.'}</p></div></div>
            {authorization?<div className="approval-request" role="status"><span className="approval-status">{authorization.status}</span><p>Request <code>{authorization.id}</code></p>{authorization.decision&&<p>{authorization.decision}</p>}<p>You can close this window and return to this application later. Its approval remains associated with your account.</p></div>:<><label className="field-label">Authorization details<textarea value={purpose} onChange={event=>setPurpose(event.target.value)} minLength={10} maxLength={500} placeholder="Explain your ownership or permission and the staging environment. Do not include passwords or tokens."/></label><button className="primary" disabled={busy||purpose.trim().length<10} onClick={()=>void requestApproval()}>{busy?'Saving request…':'Request authorization'}</button></>}
            <button className="secondary" disabled={busy} onClick={()=>void act(loadApprovals)}>Check approval status</button>
            <details className="setup-instructions"><summary>How administrator approval works</summary><p>The administrator reviews the saved request on the trusted server using <code>npm run targets -- list</code>, verifies ownership, then explicitly approves only this account and exact origin. You do not need to edit server environment variables. No self-service domain proof is currently configured.</p><p>Full administrator commands are in <code>docs/deployment/PRODUCT_SETUP.md</code>.</p></details>
          </>}
          <button className="onboarding-back" disabled={busy} onClick={()=>{setStep('details');setError('');}}><ArrowLeft size={14}/>Edit application details</button>
        </div>:verification&&<div className="connection-verified"><span className="verified-icon"><CheckCheck size={30}/></span><h3>Application connection verified.</h3><p>The approved target returned HTTP {verification.status}. No experiment has been run yet.</p><div className="connection-summary"><Check size={20}/><div><b>{verification.name}</b><span>{verification.environment.url}</span><small>{verification.environment.name} · {verification.environment.version}</small></div></div>{verification.repository&&<p className="branch-commit"><Github size={15}/>{verification.repository.fullName} · {verification.repository.branch}<code>{verification.repository.commit}</code><small>{verification.repository.framework}</small></p>}<p className="scope-note">Verification expires after five minutes. Browser scenarios and invariants are configured in your project dashboard.</p><button className="primary" disabled={busy} onClick={()=>void complete()}>{busy?'Saving connection…':projectId?'Save connection & open project':'Create project & open dashboard'}<ArrowRight size={15}/></button><button className="onboarding-back" disabled={busy} onClick={()=>{setVerification(undefined);setStep('details');}}>Edit connection</button></div>}
      </>}
    </>}
    <div className="onboarding-cancel"><button className="secondary" disabled={busy} onClick={close}>Cancel & return to workspace</button></div>
  </dialog>;
}
