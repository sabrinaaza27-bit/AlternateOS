import { randomBytes, createHash } from 'node:crypto';
import type { Express } from 'express';
import { Authentication, cookie, constantEqual, digest, HttpError } from './auth.ts';

/** Google supplies identity only; the existing account, ownership and session system remains authoritative. */
export class GoogleIntegration {
  readonly clientId=process.env.GOOGLE_CLIENT_ID??'';
  readonly clientSecret=process.env.GOOGLE_CLIENT_SECRET??'';
  get configured(){return Boolean(this.clientId&&this.clientSecret);}
  constructor(readonly auth:Authentication){}
  routes(app:Express){
    for(const [path,link] of [['/api/auth/google/start',false],['/api/integrations/google/start',true]] as const){
      app.get(path,async(req,res)=>{
        if(!this.configured)throw new HttpError(503,'Google sign-in is not configured by the application owner.');
        const account=link?(await this.auth.require(req)).user:undefined;
        const state=randomBytes(32).toString('base64url'),browser=randomBytes(32).toString('base64url'),verifier=randomBytes(32).toString('base64url');
        await this.auth.data.db.prepare('DELETE FROM oauth_challenges WHERE expires_at<=?').run(Date.now());
        await this.auth.data.db.prepare('INSERT INTO oauth_challenges VALUES(?,?,?,?,?)').run(digest(state),account?.id??null,digest(browser),this.auth.seal(JSON.stringify({provider:'google',verifier})),Date.now()+600000);
        res.append('Set-Cookie',`alternateos_google=${browser}; HttpOnly; SameSite=Lax; Path=/api; Max-Age=600${this.auth.origin.startsWith('https:')?'; Secure':''}`);
        const url=new URL('https://accounts.google.com/o/oauth2/v2/auth');
        url.search=new URLSearchParams({client_id:this.clientId,redirect_uri:`${this.auth.origin}/api/auth/google/callback`,response_type:'code',scope:'openid email profile',state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',prompt:'select_account'}).toString();
        res.redirect(url.href);
      });
    }
    app.get('/api/auth/google/callback',async(req,res)=>{
      if(!this.configured)throw new HttpError(503,'Google sign-in is not configured.');
      const state=String(req.query.state??''),code=String(req.query.code??'');
      if(!state||state.length>100||code.length>2048)throw new HttpError(400,'Invalid Google authorization callback.');
      const challenge=await this.auth.data.db.prepare('DELETE FROM oauth_challenges WHERE state_hash=? AND expires_at>? RETURNING user_id,browser_hash,verifier').get(digest(state),Date.now()) as {user_id:string|null;browser_hash:string;verifier:string}|undefined;
      if(!challenge||!constantEqual(challenge.browser_hash,digest(cookie(req,'alternateos_google')??'')))throw new HttpError(403,'Google authorization did not match this browser.');
      res.append('Set-Cookie',`alternateos_google=; HttpOnly; SameSite=Lax; Path=/api; Max-Age=0${this.auth.origin.startsWith('https:')?'; Secure':''}`);
      const proof=JSON.parse(this.auth.unseal(challenge.verifier)) as {provider:string;verifier:string};
      if(proof.provider!=='google')throw new HttpError(403,'Invalid authorization provider.');
      if(challenge.user_id&&(await this.auth.authenticate(req))?.user.id!==challenge.user_id)throw new HttpError(403,'Sign in to the account that started Google authorization.');
      if(req.query.error||!code)throw new HttpError(400,'Google authorization was cancelled.');
      const tokenResponse=await fetch('https://oauth2.googleapis.com/token',{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:this.clientId,client_secret:this.clientSecret,redirect_uri:`${this.auth.origin}/api/auth/google/callback`,grant_type:'authorization_code',code,code_verifier:proof.verifier})});
      const token=await tokenResponse.json() as {access_token?:string;token_type?:string};
      if(!tokenResponse.ok||!token.access_token||token.token_type?.toLowerCase()!=='bearer')throw new HttpError(502,'Google authorization could not be completed.');
      // Identity is obtained directly over authenticated HTTPS, never from an unverified decoded JWT.
      const identityResponse=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{redirect:'error',signal:AbortSignal.timeout(10000),headers:{Authorization:`Bearer ${token.access_token}`}});
      const identity=await identityResponse.json() as {sub?:string;email?:string;email_verified?:boolean;name?:string};
      if(!identityResponse.ok||typeof identity.sub!=='string'||!/^\d{1,255}$/.test(identity.sub)||identity.email_verified!==true||typeof identity.email!=='string'||identity.email.length>254||!identity.email.includes('@'))throw new HttpError(422,'A verified Google email is required.');
      const account=await this.auth.data.db.transaction(async()=>{
        const existing=await this.auth.data.db.prepare('SELECT user_id FROM account_identities WHERE provider=? AND subject=?').get('google',identity.sub) as {user_id:string}|undefined;
        if(existing){if(challenge.user_id&&challenge.user_id!==existing.user_id)throw new HttpError(409,'This Google account is already linked to another account.');return this.auth.data.account(existing.user_id);}
        const email=identity.email!.toLowerCase();
        let user=challenge.user_id?await this.auth.data.account(challenge.user_id):undefined;
        if(!user){
          if(await this.auth.data.db.prepare('SELECT id FROM users WHERE email=?').get(email))throw new HttpError(409,'Sign in to your existing account, then connect Google in Account Settings.');
          user=await this.auth.data.createAccount(email,(identity.name||email.split('@')[0]!).slice(0,80),null);
        }
        if(!user)throw new HttpError(401,'Account is no longer available.');
        await this.auth.data.db.prepare('INSERT INTO account_identities(provider,subject,user_id) VALUES(?,?,?)').run('google',identity.sub,user.id);
        return user;
      });
      if(!account)throw new HttpError(401,'Account is no longer available.');
      await this.auth.start(res,account);res.redirect('/app');
    });
  }
}
