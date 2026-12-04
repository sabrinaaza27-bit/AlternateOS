import { existsSync,readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifySupabaseConnection } from '../../../packages/database/src/supabase.ts';

const root=fileURLToPath(new URL('../../../',import.meta.url));
if(existsSync(resolve(root,'.env')))process.loadEnvFile(resolve(root,'.env'));
if(!process.env.SUPABASE_PROJECT_REF)process.env.SUPABASE_PROJECT_REF=/^project_id\s*=\s*"([a-z]{20})"/m.exec(readFileSync(resolve(root,'supabase/config.toml'),'utf8'))?.[1];
try{
  const result=await verifySupabaseConnection(process.env);
  console.log(JSON.stringify({recordedAt:new Date().toISOString(),...result},null,2));
}catch(error){
  const configured=Boolean(process.env.SUPABASE_DATABASE_URL);
  // Connection errors can contain provider details. Never print a connection URL or password.
  console.error(JSON.stringify({status:configured?'unverified':'configuration-required',message:configured?'Supabase connection could not be verified. Check project credentials, network access and the trusted CA certificate; no TLS checks were disabled.':'Set SUPABASE_PROJECT_REF and SUPABASE_DATABASE_URL in the backend .env, then rerun npm run supabase:check.',code:error&&typeof error==='object'&&'code'in error?String(error.code):'CONFIG_OR_VERIFICATION',runtimeMigrated:false},null,2));
  process.exitCode=2;
}
