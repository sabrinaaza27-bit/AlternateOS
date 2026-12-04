import { AsyncLocalStorage } from 'node:async_hooks';
import { Pool, type PoolClient, type QueryResultRow } from 'pg';
import { supabasePoolConfig } from './postgres-config.ts';

interface TransactionContext {client:PoolClient;readOnly:boolean;active:boolean;savepoint:number}

/** Server-only connection owner. Each transaction retains one client for its full lifetime. */
export class PostgresDatabase {
  private readonly pool:Pool;
  private readonly transactions=new AsyncLocalStorage<TransactionContext>();
  private closing=false;
  constructor(env:NodeJS.ProcessEnv){
    this.pool=new Pool({...supabasePoolConfig(env),application_name:'alternateos-backend'});
    // Pool removes failed idle clients. Never log connection strings or provider error details.
    this.pool.on('error',()=>console.error('[alternateos-database] An idle database connection closed.'));
  }
  async query<T extends QueryResultRow=QueryResultRow>(text:string,values:unknown[]=[]){
    const context=this.transactions.getStore();
    if(context&&!context.active)throw new Error('The transaction has already ended.');
    if(this.closing&&!context)throw new Error('Database is closing.');
    return (context?.client??this.pool).query<T>(text,values);
  }
  async transaction<T>(work:()=>Promise<T>,options:{readOnly?:boolean}={}):Promise<T>{
    const current=this.transactions.getStore();
    if(current){
      if(!current.active)throw new Error('The transaction has already ended.');
      if(options.readOnly!==undefined&&options.readOnly!==current.readOnly)throw new Error('A nested transaction cannot change its read-only mode.');
      const savepoint=`alternateos_sp_${++current.savepoint}`;
      await current.client.query(`SAVEPOINT ${savepoint}`);
      try{
        const result=await work();
        await current.client.query(`RELEASE SAVEPOINT ${savepoint}`);
        return result;
      }catch(error){
        await current.client.query(`ROLLBACK TO SAVEPOINT ${savepoint}`);
        await current.client.query(`RELEASE SAVEPOINT ${savepoint}`);
        throw error;
      }
    }
    if(this.closing)throw new Error('Database is closing.');
    const client=await this.pool.connect();
    const context:TransactionContext={client,readOnly:options.readOnly??false,active:true,savepoint:0};
    let discard=false;
    let connectionError:Error|undefined;
    const failed=(error:Error)=>{connectionError=error;discard=true;};
    client.on('error',failed);
    try{
      await client.query('SET search_path TO alternateos, pg_catalog');
      await client.query(context.readOnly?'BEGIN READ ONLY':'BEGIN');
      await client.query("SET LOCAL idle_in_transaction_session_timeout = '10s'");
      const result=await this.transactions.run(context,work);
      if(connectionError)throw connectionError;
      await client.query('COMMIT');
      return result;
    }catch(error){
      try{await client.query('ROLLBACK');}catch{discard=true;}
      throw error;
    }finally{context.active=false;client.removeListener('error',failed);client.release(discard);}
  }
  async close():Promise<void>{this.closing=true;await this.pool.end();}
}
