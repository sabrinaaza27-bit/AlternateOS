import { existsSync } from 'node:fs';
import { Store } from '../../../packages/database/src/index.ts';
import { PostgresDatabase } from '../../../packages/database/src/postgres.ts';
import { PrivateArtifacts } from './artifacts.ts';

// Trusted operator command; no public maintenance endpoint or user-supplied path.
if(existsSync('.env'))process.loadEnvFile('.env');
if(!process.env.SUPABASE_SERVICE_ROLE_KEY)throw new Error('Set the server-only storage credential before retention maintenance.');
const store=await Store.open('/tmp/alternateos-retention-unused.sqlite',{postgres:new PostgresDatabase(process.env)});
try{
  const artifacts=new PrivateArtifacts(store,process.env.SUPABASE_SERVICE_ROLE_KEY,process.env.SUPABASE_PROJECT_REF??'');
  const removed=await artifacts.purge();
  console.log(JSON.stringify({removed,moreMayRemain:removed===100}));
}finally{await store.close();}
