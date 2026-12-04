import { readFile, lstat, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Store } from '../../../packages/database/src/index.ts';
import { artifactName, timelineIdPattern, defaultArtifactPolicy } from '../../../packages/browser-runner/src/security.ts';

/** Server-only private object access. The application route checks ownership before calling read. */
export class PrivateArtifacts {
  readonly bucket='alternateos-evidence';
  private readonly origin:string;
  constructor(readonly store:Store,private readonly key:string,ref:string){
    if(!/^[a-z]{20}$/.test(ref)||!key)throw new Error('Private artifact storage requires the linked project and server credential.');
    this.origin=`https://${ref}.supabase.co/storage/v1`;
  }
  private object(ownerId:string,timelineId:string,name:string){
    if(!/^[a-f0-9-]{36}$/.test(ownerId)||!timelineIdPattern.test(timelineId)||!artifactName.test(name))throw new Error('Invalid evidence reference.');
    return `${ownerId}/${timelineId}/${name}`;
  }
  private async request(path:string,init:RequestInit={}){
    return fetch(`${this.origin}${path}`,{...init,redirect:'error',signal:AbortSignal.timeout(10000),headers:{Authorization:`Bearer ${this.key}`,apikey:this.key,...init.headers}});
  }
  async read(ownerId:string,timelineId:string,name:string){
    const row=await this.store.db.prepare('SELECT created_at FROM artifact_registry WHERE timeline_id=? AND name=?').get(timelineId,name) as {created_at:string}|undefined;
    if(!row||Date.now()-Date.parse(row.created_at)>defaultArtifactPolicy.retentionMs)return;
    const response=await this.request(`/object/authenticated/${this.bucket}/${this.object(ownerId,timelineId,name)}`);
    if(response.status===404)return;
    if(!response.ok)throw new Error('Private evidence is unavailable.');
    const bytes=await response.arrayBuffer();
    if(bytes.byteLength>4*1024*1024)throw new Error('Evidence exceeds its size limit.');
    return Buffer.from(bytes);
  }
  async publish(ownerId:string,timelineId:string,directory:string){
    // Only generated, nonsymlink files can leave the private staging directory.
    const parent=await lstat(directory);if(!parent.isDirectory()||parent.isSymbolicLink())throw new Error('Invalid artifact staging directory.');
    for(const entry of await readdir(directory,{withFileTypes:true})){
      if(!entry.isFile()||entry.isSymbolicLink()||!artifactName.test(entry.name))continue;
      const object=this.object(ownerId,timelineId,entry.name),path=join(directory,entry.name),stat=await lstat(path);
      if(stat.isSymbolicLink()||stat.size>4*1024*1024)throw new Error('Evidence file exceeds its size limit.');
      const suffix=entry.name==='screenshot.png'?'screenshot':entry.name==='trace.zip'?'trace':entry.name;
      const id=`${timelineId}::${suffix}`;
      const reserved=await this.store.db.transaction(async()=>{
        // One transaction-level lock protects aggregate reservations across API/worker instances.
        if(this.store.db.dialect==='postgres')await this.store.db.exec('SELECT pg_advisory_xact_lock(78264153)');
        const usage=await this.store.db.prepare('SELECT COALESCE(sum(a.size_bytes),0) AS bytes FROM artifact_registry a JOIN timelines t ON t.id=a.timeline_id JOIN experiments e ON e.id=t.experiment_id JOIN projects p ON p.id=e.project_id WHERE p.owner_id=?').get(ownerId);
        const total=await this.store.db.prepare('SELECT COALESCE(sum(size_bytes),0) AS bytes FROM artifact_registry').get();
        if(Number(usage?.bytes)+stat.size>64*1024*1024||Number(total?.bytes)+stat.size>defaultArtifactPolicy.maxBytes)throw new Error('Private evidence quota reached.');
        // A reservation survives interruption and counts toward quota until retention cleans it.
        const current=await this.store.db.prepare('SELECT size_bytes FROM artifact_registry WHERE id=?').get(id);
        if(current?.size_bytes!==null&&current?.size_bytes!==undefined)return false;
        await this.store.db.prepare('INSERT INTO artifact_registry(id,timeline_id,name,path,size_bytes,created_at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET size_bytes=excluded.size_bytes').run(id,timelineId,entry.name,`/api/artifacts/${timelineId}/${entry.name}`,stat.size,new Date().toISOString());
        return true;
      });
      if(!reserved)continue;
      try{
        const bytes=await readFile(path);
        const result=await this.request(`/object/${this.bucket}/${object}`,{method:'POST',headers:{'Content-Type':entry.name.endsWith('.png')?'image/png':'application/zip','x-upsert':'false'},body:new Uint8Array(bytes).buffer});
        if(!result.ok)throw new Error('Private evidence upload failed.');
      }catch(error){await this.store.db.prepare('DELETE FROM artifact_registry WHERE id=?').run(id);throw error;}
    }
  }
  async purge(projectId?:string){
    const records=await this.store.db.prepare(`SELECT a.id,a.timeline_id,a.name,p.owner_id FROM artifact_registry a JOIN timelines t ON t.id=a.timeline_id JOIN experiments e ON e.id=t.experiment_id JOIN projects p ON p.id=e.project_id WHERE ${projectId?'p.id=?':'a.created_at<?'} LIMIT 100`).all(projectId??new Date(Date.now()-defaultArtifactPolicy.retentionMs).toISOString());
    for(const row of records){
      const object=this.object(String(row.owner_id),String(row.timeline_id),String(row.name));
      const result=await this.request(`/object/${this.bucket}`,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:[object]})});
      if(!result.ok)throw new Error('Private evidence cleanup failed.');
      await this.store.db.prepare('DELETE FROM artifact_registry WHERE id=?').run(String(row.id));
    }
    return records.length;
  }
}
