import { PostgresDatabase } from './postgres.ts';
export { supabasePoolConfig } from './postgres-config.ts';

export async function verifySupabaseConnection(env:NodeJS.ProcessEnv){
  const database=new PostgresDatabase(env);
  try{
    return await database.transaction(async()=>{
      const {rows}=await database.query<{table_count:number;all_rls_enabled:boolean;client_readable_tables:number;schema_version:number}>(`SELECT
        (SELECT count(*)::int FROM pg_tables WHERE schemaname='alternateos') AS table_count,
        (SELECT bool_and(rowsecurity) FROM pg_tables WHERE schemaname='alternateos') AS all_rls_enabled,
        (SELECT count(*)::int FROM pg_tables WHERE schemaname='alternateos' AND
          (has_table_privilege('anon',format('%I.%I',schemaname,tablename),'SELECT') OR
           has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'SELECT'))) AS client_readable_tables,
        (SELECT max(version) FROM alternateos.migrations) AS schema_version`);
      const row=rows[0];
      if(!row||row.table_count!==21||!row.all_rls_enabled||row.client_readable_tables!==0||row.schema_version!==10)throw new Error('The linked schema or its private-access safeguards do not match the expected preparation.');
      return {projectRef:env.SUPABASE_PROJECT_REF,connection:'verified',tlsVerification:true,readOnlyProbe:true,tableCount:row.table_count,allRlsEnabled:row.all_rls_enabled,clientReadableTables:row.client_readable_tables,schemaVersion:row.schema_version,runtimeStore:'sqlite',runtimeMigrated:false};
    },{readOnly:true});
  }finally{await database.close();}
}
