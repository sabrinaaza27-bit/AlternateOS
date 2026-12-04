import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { z } from 'zod';
import type { TargetGrant } from '../../shared-types/src/product.ts';

const grantSchema=z.object({id:z.string().regex(/^[a-z0-9-]{1,80}$/),origin:z.string().url(),ownerId:z.string().uuid(),allowMutations:z.boolean(),allowLoopback:z.boolean().optional(),secretNames:z.array(z.string().regex(/^[A-Z][A-Z0-9_]{0,50}$/)).max(10).optional()}).strict();
export function targetGrants(value:string|undefined):TargetGrant[]{return value?z.array(grantSchema).max(100).parse(JSON.parse(value)):[];}
export function publicIPv4(address:string):boolean {
  if(isIP(address)!==4)return false;
  const [a=0,b=0,c=0]=address.split('.').map(Number);
  return !(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&(b===168||b===0||b===88)||a===100&&b>=64&&b<=127||a===198&&(b===18||b===19||b===51&&c===100)||a===203&&b===0&&c===113);
}
export interface TargetResponse {status:number;headers:Record<string,string>;body:Buffer;cookies:string[]}
export type TargetTransport=(request:{url:URL;address:string;method:string;headers:Record<string,string>;body?:Buffer;signal?:AbortSignal})=>Promise<TargetResponse>;
export class TargetPolicy {
  readonly grants:TargetGrant[];
  grantSource?:()=>TargetGrant[]|Promise<TargetGrant[]>;
  async getAllGrants():Promise<TargetGrant[]>{const persisted=(await this.grantSource?.())??[];if(persisted.length)new TargetPolicy(persisted);return [...this.grants,...persisted];}
  constructor(grants:TargetGrant[],readonly transport?:TargetTransport){this.grants=z.array(grantSchema).parse(grants);for(const g of this.grants){const u=new URL(g.origin);if(u.origin!==g.origin||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw new Error('Target grants must contain canonical origins.');if(g.allowLoopback){if(u.hostname!=='127.0.0.1'||u.protocol!=='http:')throw new Error('Loopback grants require a numeric 127.0.0.1 HTTP origin.');}else if(u.protocol!=='https:'||(u.port&&u.port!=='443')||u.hostname.endsWith('.localhost'))throw new Error('Public targets require HTTPS port 443.');}}
  async authorize(userId:string,grantId:string,url:string):Promise<TargetGrant> {const u=new URL(url);const grant=(await this.getAllGrants()).find(g=>g.id===grantId&&g.ownerId===userId&&g.origin===u.origin);if(!grant||u.username||u.password||u.hash||u.search)throw new Error('Target is not approved for this account.');return grant;}
  async pin(userId:string,grantId:string,url:string):Promise<PinnedTarget>{const grant=(await this.authorize(userId,grantId,url));const u=new URL(url);let address:string;
    if(grant.allowLoopback)address='127.0.0.1';
    else {let timer:ReturnType<typeof setTimeout>|undefined;const addresses=await Promise.race([lookup(u.hostname,{family:4,all:true}),new Promise<never>((_resolve,reject)=>{timer=setTimeout(()=>reject(new Error('Target DNS lookup timed out.')),5000);})]).finally(()=>clearTimeout(timer));if(!addresses.length||addresses.some(a=>!publicIPv4(a.address)))throw new Error('Target DNS resolves to a prohibited address.');address=addresses[0]!.address;}
    return new PinnedTarget(grant,address,this.transport);
  }
}
export class PinnedTarget {
  private requestCount=0;
  private transferredBytes=0;
  constructor(readonly grant:TargetGrant,readonly address:string,readonly transport?:TargetTransport){}
  secrets():Record<string,string>{return Object.fromEntries((this.grant.secretNames??[]).map(name=>[name,process.env[`ALTERNATEOS_SECRET_${name}`]??'']));}
  scrub(value:string):string{let result=value;for(const secret of Object.values(this.secrets()))if(secret)result=result.split(secret).join('[redacted]');return result;}
  async fetch(value:string,method='GET',headers:Record<string,string>={},body?:Buffer,signal?:AbortSignal):Promise<TargetResponse>{
    signal=AbortSignal.any([AbortSignal.timeout(8000),...(signal?[signal]:[])]);signal.throwIfAborted();
    if(++this.requestCount>240)throw new Error('Target request quota exceeded.');
    const url=new URL(value);if(url.origin!==this.grant.origin||url.username||url.password||!['GET','HEAD','POST','PUT','PATCH','DELETE','OPTIONS'].includes(method))throw new Error('Request outside the approved target.');
    if(!['GET','HEAD','OPTIONS'].includes(method)&&!this.grant.allowMutations)throw new Error('Administrator has not approved state-changing requests.');
    if(body&&body.length>65536)throw new Error('Target request body limit exceeded.');
    const safeHeaders=Object.fromEntries(Object.entries(headers).filter(([k])=>!['host','connection','content-length','transfer-encoding','proxy-authorization','proxy-connection','accept-encoding'].includes(k.toLowerCase())));safeHeaders['accept-encoding']='identity';
    if(this.transport){const response=await this.transport({url,address:this.address,method,headers:safeHeaders,body,signal});this.transferredBytes+=response.body.length;if(response.status>=300&&response.status<400)throw new Error('Redirects are not authorized; configure the final target URL.');if(response.body.length>4*1024*1024||this.transferredBytes>32*1024*1024)throw new Error('Target response limit exceeded.');return response;}
    return new Promise((resolve,reject)=>{const request=(url.protocol==='https:'?httpsRequest:httpRequest)(url,{method,headers:safeHeaders,signal,timeout:8000,family:4,lookup:(_host,_options,done)=>done(null,this.address,4)},response=>{
      const parts:Buffer[]=[];let size=0;
      response.on('data',(chunk:Buffer)=>{size+=chunk.length;this.transferredBytes+=chunk.length;if(size>4*1024*1024||this.transferredBytes>32*1024*1024){request.destroy(new Error('Target response limit exceeded.'));return;}parts.push(chunk);});
      response.on('error',reject);response.on('end',()=>{const status=response.statusCode??502;if(status>=300&&status<400){reject(new Error('Redirects are not authorized; configure the final target URL.'));return;}const output:Record<string,string>={};for(const [key,v]of Object.entries(response.headers))if(v!==undefined&&!['connection','transfer-encoding','content-length','set-cookie'].includes(key))output[key]=Array.isArray(v)?v.join(', '):v;resolve({status,headers:output,body:Buffer.concat(parts),cookies:response.headers['set-cookie']??[]});});
    });request.on('error',reject);request.on('timeout',()=>request.destroy(new Error('Target request timed out.')));if(body)request.write(body);request.end();});
  }
}

/** Accept cookies only for the approved host; credentials stay in the disposable browser context. */
export function targetCookies(raw:string[],origin:string){
  const url=new URL(origin);
  return raw.slice(0,30).flatMap(value=>{
    if(value.length>4096)return [];
    const [pair,...attributes]=value.split(';');const equals=pair!.indexOf('=');if(equals<1)return [];
    const settings:Record<string,string>={};for(const part of attributes){const [key,...v]=part.trim().split('=');settings[key!.toLowerCase()]=v.join('=');}
    if(settings.domain&&settings.domain.replace(/^\./,'').toLowerCase()!==url.hostname.toLowerCase())return [];
    const sameSite=settings.samesite?.toLowerCase();
    return [{name:pair!.slice(0,equals),value:pair!.slice(equals+1),...(pair!.startsWith('__Host-')?{url:origin+'/'}:{domain:url.hostname,path:settings.path?.startsWith('/')?settings.path:'/'}),httpOnly:'httponly' in settings,secure:'secure' in settings,sameSite:sameSite==='strict'?'Strict' as const:sameSite==='none'?'None' as const:'Lax' as const,...(settings['max-age']!==undefined?{expires:Math.max(1,Math.floor(Date.now()/1000)+Math.min(Number(settings['max-age'])||0,86400))}:{})}];
  });
}
