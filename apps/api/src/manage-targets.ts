import { PostgresDatabase } from '../../../packages/database/src/postgres.ts';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Store } from '../../../packages/database/src/index.ts';
import { TargetPolicy } from '../../../packages/browser-runner/src/targets.ts';

// Local administrator operation, never exposed as a web or MCP privilege.
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../..');
if(existsSync(join(root,'.env')))process.loadEnvFile(join(root,'.env'));
const store=(await Store.open(join(process.env.ALTERNATEOS_DATA_DIR??join(root,'data'),'alternateos.sqlite'),{fixture:false,recover:false,...(process.env.ALTERNATEOS_DATABASE==='postgres'?{postgres:new PostgresDatabase(process.env)}:{})}));
try {
  const [command='list',id,...flags]=process.argv.slice(2);
  if(command==='list') {
    console.log(JSON.stringify((await store.workspace.targetAuthorizations()),null,2));
  } else {
    if(!['approve','reject','revoke'].includes(command)||!id)throw new Error('Use targets list, or targets approve|reject|revoke REQUEST_ID --reason "ownership decision" [--allow-mutations] [--allow-loopback].');
    const reasonIndex=flags.indexOf('--reason'),reason=reasonIndex<0?'':flags[reasonIndex+1]?.trim();
    if(!reason||reason.length>500)throw new Error('Supply --reason with an actual administrator ownership/authorization decision (1–500 characters).');
    const request=(await store.workspace.targetAuthorizations()).find(item=>item.id===id);
    if(!request)throw new Error('Request not found.');
    const grant=command==='approve'?{id:`approved-${request.id}`,ownerId:request.ownerId,origin:request.origin,allowMutations:flags.includes('--allow-mutations'),...(flags.includes('--allow-loopback')?{allowLoopback:true}:{})}:undefined;
    if(grant)new TargetPolicy([grant]);
    console.log(JSON.stringify((await store.workspace.reviewTarget(id,command==='approve'?'approved':command==='reject'?'rejected':'revoked',reason,grant)),null,2));
  }
} catch(error) {
  console.error(error instanceof Error?error.message:'Target administration failed.');process.exitCode=1;
} finally {(await store.close());}
