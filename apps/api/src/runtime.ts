import { createHash } from 'node:crypto';
import { supabaseCaCertificate } from '../../../supabase/certs/index.ts';

/** Provider startup guard, called before Express registration and database use. */
export function assertPublicRuntime(env:NodeJS.ProcessEnv){
  const origin=env.ALTERNATEOS_PUBLIC_ORIGIN??'';
  const url=new URL(origin);
  if(url.protocol!=='https:'||url.origin!==origin||url.username||url.password||url.port||url.hostname==='localhost'||url.hostname.endsWith('.localhost')||/^[\d.]+$/.test(url.hostname))throw new Error('Public origin must be an exact HTTPS hostname without a path or wildcard.');
  if(!env.ALTERNATEOS_MASTER_KEY||Buffer.from(env.ALTERNATEOS_MASTER_KEY,'base64').length!==32)throw new Error('Public sessions require a persistent 32-byte master key.');
  if(!env.SUPABASE_DATABASE_URL||!env.SUPABASE_PROJECT_REF)throw new Error('Private Supabase connection is missing.');
  if(!env.SUPABASE_SERVICE_ROLE_KEY)throw new Error('SUPABASE_SERVICE_ROLE_KEY is missing.');
  if(!/^(?:sb_secret_[A-Za-z0-9_-]{20,}|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.test(env.SUPABASE_SERVICE_ROLE_KEY))throw new Error('SUPABASE_SERVICE_ROLE_KEY must be a server secret key.');
  if(env.ALTERNATEOS_RECORDER==='1')throw new Error('The interactive local recorder cannot run on public serverless ingress.');
  if(createHash('sha256').update(supabaseCaCertificate).digest('hex')!=='700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7')throw new Error('The provider certificate is invalid.');
}
