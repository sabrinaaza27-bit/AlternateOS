import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { randomUUID } from 'node:crypto';
import { stepSchema, type Journey } from '../../shared-types/src/index.ts';
import type { Environment } from '../../shared-types/src/product.ts';
import type { PinnedTarget } from './targets.ts';
import { fulfillTarget } from './transport.ts';

interface Recording { id:string;ownerId:string;projectId:string;status:'recording'|'stopped'|'expired';steps:Journey['steps'];browser:Browser;context:BrowserContext;page:Page;controller:AbortController;timer:ReturnType<typeof setTimeout> }
export class JourneyRecorder {
  private readonly sessions=new Map<string,Recording>();
  constructor(readonly headless=false){}
  async start(ownerId:string,environment:Environment,target:PinnedTarget){
    if([...this.sessions.values()].filter(s=>s.status==='recording').length>=2||[...this.sessions.values()].some(s=>s.ownerId===ownerId&&s.status==='recording'))throw new Error('Recorder quota reached. Stop an active recording first.');
    const browser=await chromium.launch({headless:this.headless,chromiumSandbox:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined});
    try{
      const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1180,height:800}}),controller=new AbortController();
      await context.route('**/*',route=>fulfillTarget(route,context,target,controller.signal).catch(()=>route.abort('blockedbyclient').catch(()=>undefined)));
      await context.routeWebSocket('**/*',socket=>socket.close());
      const page=await context.newPage(),id=randomUUID();
      const recording:Recording={id,ownerId,projectId:environment.projectId,status:'recording',steps:[{id:'visit',type:'navigate',timeout:3000,interventionPoint:false}],browser,context,page,controller,timer:setTimeout(()=>{void this.stop(ownerId,id,'expired');},180000)};
      recording.timer.unref();this.sessions.set(id,recording);
      await context.exposeBinding('__alternateosRecord',({frame,page:source},value:unknown)=>{
        if(source!==page||frame!==page.mainFrame()||new URL(page.url()).origin!==target.grant.origin||recording.status!=='recording'||recording.steps.length>=20||!value||typeof value!=='object')return;
        const data=value as Record<string,unknown>;
        if(!['click','fill','select','submit'].includes(String(data.type)))return;
        if(typeof data.value==='string'&&(/Bearer\s|password\s*[:=]|token\s*[:=]|secret\s*[:=]/i.test(data.value)||data.value.length>300))return;
        const parsed=stepSchema.safeParse({id:`recorded-${String(recording.steps.length).padStart(2,'0')}`,type:data.type,target:data.target,value:data.value,locatorMode:'css',timeout:3000,interventionPoint:false});
        if(parsed.success)recording.steps.push(parsed.data);
      });
      await context.addInitScript(({origin})=>{
        if(window!==window.top||location.origin!==origin)return;
        const selector=(element:Element)=>{if(element.getAttribute('data-testid'))return `[data-testid="${CSS.escape(element.getAttribute('data-testid')!)}"]`;if(element.id)return `#${CSS.escape(element.id)}`;const parts:string[]=[];let node:Element|null=element;while(node&&node!==document.documentElement&&parts.length<6){const parent:Element|null=node.parentElement;const index=parent?[...parent.children].filter(c=>c.tagName===node!.tagName).indexOf(node)+1:1;parts.unshift(`${node.tagName.toLowerCase()}:nth-of-type(${index})`);node=parent;}return parts.join(' > ');};
        const send=(event:Event,type:string)=>{if(!event.isTrusted||!(event.target instanceof Element))return;const element=event.target;const field=element instanceof HTMLInputElement||element instanceof HTMLTextAreaElement||element instanceof HTMLSelectElement?element:null;if(field&&/password|token|secret|credit.?card|cc-number|cc-csc/i.test([field.getAttribute('type'),field.getAttribute('name'),field.getAttribute('autocomplete'),field.id].join(' ')))return;const target=type==='click'?element.closest('button,a,[role="button"],input[type="submit"]'):element;if(!target)return;const record=Reflect.get(window,'__alternateosRecord');if(typeof record==='function')void record({type:field instanceof HTMLSelectElement?'select':type,target:selector(target),...(type==='fill'||type==='select'?{value:field?.value??''}:{})});};
        document.addEventListener('click',e=>send(e,'click'),true);document.addEventListener('change',e=>send(e,'fill'),true);
      },{origin:target.grant.origin});
      page.on('framenavigated',frame=>{if(frame!==page.mainFrame()||recording.status!=='recording'||recording.steps.length>=20)return;const url=new URL(page.url());if(url.origin!==target.grant.origin)return;if(recording.steps.length===1)return;const previous=recording.steps.at(-1);if(previous?.type!=='navigate'||previous.value!==url.pathname)recording.steps.push({id:`recorded-${String(recording.steps.length).padStart(2,'0')}`,type:'navigate',value:url.pathname,timeout:3000,interventionPoint:false});});
      context.on('page',popup=>{if(popup!==page)void popup.close();});
      page.on('close',()=>{if(recording.status==='recording')void this.stop(ownerId,id);});
      await page.goto(environment.url,{waitUntil:'domcontentloaded',timeout:10000});return this.get(ownerId,id);
    }catch(error){await browser.close();throw error;}
  }
  list(ownerId:string,projectId:string){return [...this.sessions.values()].filter(s=>s.ownerId===ownerId&&s.projectId===projectId).reverse().slice(0,10).map(s=>this.get(ownerId,s.id));}
  get(ownerId:string,id:string){const session=this.sessions.get(id);if(!session||session.ownerId!==ownerId)throw new Error('Recording not found.');return {id,projectId:session.projectId,status:session.status,journey:{name:'Recorded journey',version:1,steps:session.steps}};}
  async stop(ownerId:string,id:string,status:Recording['status']='stopped'){const session=this.sessions.get(id);if(!session||session.ownerId!==ownerId)throw new Error('Recording not found.');session.status=status;clearTimeout(session.timer);session.controller.abort();await session.context.close().catch(()=>undefined);await session.browser.close().catch(()=>undefined);const cleanup=setTimeout(()=>this.sessions.delete(id),300000);cleanup.unref();return this.get(ownerId,id);}
  async close(){for(const session of this.sessions.values())await this.stop(session.ownerId,session.id);this.sessions.clear();}
}
