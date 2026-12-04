import type { Page } from 'playwright';
import type { BrowserRule, BrowserState, Environment } from '../../shared-types/src/product.ts';
import type { PinnedTarget } from './targets.ts';
import { redact } from './security.ts';

export async function browserState(page:Page,rules:BrowserRule[],environment:Environment,target:PinnedTarget,errorCount:number,signal:AbortSignal):Promise<BrowserState>{
  const dom:BrowserState['dom']=[];const scrub=(v:string)=>redact(target.scrub(v)).slice(0,300);
  for(const rule of rules)if(rule.ruleType==='dom'){
    try{const locator=page.locator(rule.selector).first();const present=await locator.count()>0;const sensitive=present&&await locator.getAttribute('type')==='password';dom.push({selector:rule.selector,present,visible:present?await locator.isVisible():false,text:present&&!sensitive?scrub((await locator.textContent({timeout:500}))??''):undefined});}catch{ /* Missing observation remains UNKNOWN. */ }
  }
  const values:BrowserState['values']={};
  if(environment.statePath&&rules.some(r=>r.ruleType==='json'))try{
    const response=await target.fetch(new URL(environment.statePath,environment.url).href,'GET',{cookie:(await page.context().cookies(environment.url)).map(c=>`${c.name}=${c.value}`).join('; ')},undefined,signal);
    if(response.status===200&&response.body.length<=65536){const state:unknown=JSON.parse(response.body.toString('utf8'));for(const r of rules)if(r.ruleType==='json'){
      let value:unknown=state;for(const key of r.path.split('.').slice(0,8)){if(!key||['__proto__','constructor','prototype'].includes(key)){value=undefined;break;}value=value&&typeof value==='object'?Reflect.get(value,key):undefined;}
      if(typeof value==='string')values[r.path]=scrub(value);else if(typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value)||value===null)values[r.path]=value;
    }}
  }catch{ /* An unavailable adapter never creates a passing value. */ }
  return {url:new URL(page.url()).pathname,dom,values,consoleErrorCount:errorCount};
}
