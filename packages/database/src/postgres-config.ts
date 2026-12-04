import type { PoolConfig } from 'pg';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const providerCa=readFileSync(new URL('../../../supabase/certs/prod-ca-2021.crt',import.meta.url),'utf8');
if(createHash('sha256').update(providerCa).digest('hex')!=='700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7')throw new Error('The bundled provider CA changed; review its official provenance before updating the pin.');

/** Server-only PostgreSQL connection. This does not silently replace the local Store. */
export function supabasePoolConfig(env:NodeJS.ProcessEnv):PoolConfig {
  const ref=env.SUPABASE_PROJECT_REF;
  if(!ref||!(/^[a-z]{20}$/).test(ref))throw new Error('Set SUPABASE_PROJECT_REF to the linked project reference.');
  if(!env.SUPABASE_DATABASE_URL)throw new Error('Set SUPABASE_DATABASE_URL privately in the backend environment.');
  let url:URL;
  try{url=new URL(env.SUPABASE_DATABASE_URL);}catch{throw new Error('The private database connection string is not a valid PostgreSQL URL.');}
  const user=decodeURIComponent(url.username);
  const direct=url.hostname===`db.${ref}.supabase.co`;
  const pooler=/^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname)&&user.endsWith(`.${ref}`);
  if(!['postgres:','postgresql:'].includes(url.protocol)||(!direct&&!pooler)||url.hash||url.pathname!=='/postgres'||!url.username||!url.password||!['','5432','6543'].includes(url.port))throw new Error('Use the linked Supabase project’s direct or session-pooler PostgreSQL connection string.');
  if(url.searchParams.has('sslmode')&&!['require','verify-ca','verify-full'].includes(url.searchParams.get('sslmode')!))throw new Error('Database TLS verification cannot be disabled.');
  // Parse fields explicitly: URL sslmode/sslrootcert options must not overwrite strict TLS.
  return {host:url.hostname,port:Number(url.port||5432),database:'postgres',user,password:decodeURIComponent(url.password),ssl:{rejectUnauthorized:true,ca:env.SUPABASE_CA_CERT||providerCa},max:3,connectionTimeoutMillis:8000,idleTimeoutMillis:10000,statement_timeout:8000,query_timeout:10000,application_name:'alternateos-connection-verification',allowExitOnIdle:true};
}

