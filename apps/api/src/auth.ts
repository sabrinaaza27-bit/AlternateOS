import { randomBytes, createHash, createHmac, scrypt, timingSafeEqual, createCipheriv, createDecipheriv } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Request, Response } from 'express';
import type { WorkspaceData } from '../../../packages/database/src/workspace.ts';
import type { Account } from '../../../packages/shared-types/src/product.ts';

export class HttpError extends Error { constructor(readonly status:number,message:string){super(message);} }
export const digest=(value:string)=>createHash('sha256').update(value).digest('hex');
export function constantEqual(a:string,b:string):boolean { const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y); }
export function cookie(req:{headers:{cookie?:string}},name:string):string|undefined { return req.headers.cookie?.split(';').map(v=>v.trim()).find(v=>v.startsWith(`${name}=`))?.slice(name.length+1); }
async function derive(password:string,salt:string):Promise<Buffer> { return new Promise((resolve,reject)=>scrypt(password,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024},(e,key)=>e?reject(e):resolve(key))); }
export async function hashPassword(password:string):Promise<string> {const salt=randomBytes(16).toString('hex');return `scrypt$${salt}$${(await derive(password,salt)).toString('hex')}`;}
export async function verifyPassword(password:string,stored?:string|null):Promise<boolean> {const [,salt,hash]=stored?.split('$')??[];const actual=await derive(password,salt??'00000000000000000000000000000000');return Boolean(hash&&constantEqual(actual.toString('hex'),hash));}

export class Authentication {
  readonly key:Buffer;
  readonly cookieName:string;
  constructor(readonly data:WorkspaceData,dataRoot:string,readonly origin:string,readonly sessionMs=8*60*60*1000) {
    mkdirSync(dataRoot,{recursive:true});
    const keyPath=join(dataRoot,'master.key');
    if(process.env.ALTERNATEOS_MASTER_KEY) this.key=Buffer.from(process.env.ALTERNATEOS_MASTER_KEY,'base64');
    else {if(!existsSync(keyPath))writeFileSync(keyPath,randomBytes(32),{mode:0o600,flag:'wx'});this.key=readFileSync(keyPath);}
    if(this.key.length!==32)throw new Error('ALTERNATEOS_MASTER_KEY must be 32 random bytes in base64.');
    this.cookieName=origin.startsWith('https:')?'__Host-alternateos':'alternateos_session';
  }
  seal(value:string):string {const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',this.key,iv);const body=Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64');}
  unseal(value:string):string {const bytes=Buffer.from(value,'base64'),cipher=createDecipheriv('aes-256-gcm',this.key,bytes.subarray(0,12));cipher.setAuthTag(bytes.subarray(12,28));return Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString('utf8');}
  csrf(token:string):string {return createHmac('sha256',this.key).update(`csrf:${token}`).digest('hex');}
  async authenticate(req:{headers:{cookie?:string;authorization?:string}}):Promise<{user:Account;token:string;bearer:boolean}|undefined> {
    const bearer=req.headers.authorization?.startsWith('Bearer ')??false;
    const token=bearer?req.headers.authorization!.slice(7):cookie(req,this.cookieName);
    if(!token||token.length>128)return;
    const row=(await this.data.db.prepare(`SELECT user_id FROM ${bearer?'api_tokens':'sessions'} WHERE token_hash=? AND expires_at>?`).get(digest(token),Date.now())) as {user_id:string}|undefined;
    const user=row?(await this.data.account(row.user_id)):undefined;
    return user?{user,token,bearer}:undefined;
  }
  async start(res:Response,user:Account):Promise<{user:Account;csrf:string}> {const token=randomBytes(32).toString('base64url');(await this.data.db.prepare('DELETE FROM sessions WHERE expires_at<=?').run(Date.now()));(await this.data.db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(token),user.id,Date.now()+this.sessionMs));res.append('Set-Cookie',this.cookieString(token,Math.floor(this.sessionMs/1000)));return {user,csrf:this.csrf(token)};}
  cookieString(value:string,maxAge:number):string{return `${this.cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${this.origin.startsWith('https:')?'; Secure':''}`;}
  async require(req:Request,mutation=false){const auth=(await this.authenticate(req));if(!auth)throw new HttpError(401,'Sign in to continue.');if(mutation&&!auth.bearer&&!constantEqual(String(req.headers['x-csrf-token']??''),this.csrf(auth.token)))throw new HttpError(403,'Invalid CSRF token.');return auth;}
  async revoke(token:string):Promise<void>{(await this.data.db.prepare('DELETE FROM sessions WHERE token_hash=?').run(digest(token)));}
  async createToken(userId:string,name:string):Promise<{token:string;expiresAt:number}>{const token=randomBytes(32).toString('base64url'),expiresAt=Date.now()+7*86400000;(await this.data.db.prepare('INSERT INTO api_tokens VALUES(?,?,?,?)').run(digest(token),userId,name,expiresAt));return {token,expiresAt};}
}
