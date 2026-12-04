import { Duplex } from 'node:stream';
import { request, type Server } from 'node:http';

/** Actual Node HTTP parsing over paired memory streams, without opening network sockets.
 * This tests HTTP middleware/storage/crypto, not live TCP, browser networking, DNS, or TLS.
 */
class LocalSocket extends Duplex {
  peer?:LocalSocket;
  remoteAddress='127.0.0.1';
  remotePort=1;
  _read():void{}
  _write(chunk:Buffer,_encoding:BufferEncoding,done:(error?:Error|null)=>void):void{this.peer?.push(chunk);done();}
  _final(done:()=>void):void{this.peer?.push(null);done();}
  _destroy(error:Error|null,done:(error?:Error|null)=>void):void{const peer=this.peer;this.peer=undefined;if(peer){peer.peer=undefined;peer.destroy(error??undefined);}done(error);}
  setTimeout(){return this;}
  setNoDelay(){return this;}
  setKeepAlive(){return this;}
  address(){return {address:'127.0.0.1',family:'IPv4',port:1};}
}
export function localSocket(server:Server){const client=new LocalSocket(),remote=new LocalSocket();client.peer=remote;remote.peer=client;server.emit('connection',remote);return client;}
export function localHttp(server:Server,url:string,options:{method?:string;headers?:Record<string,string>;body?:string}={}):Promise<Response>{
  return new Promise((resolve,reject)=>{
    const client=localSocket(server),remote=client.peer!;
    const target=new URL(url);
    const timer=setTimeout(()=>{client.destroy();remote.destroy();reject(new Error('In-process HTTP timed out.'));},150000);
    const req=request({hostname:target.hostname,port:target.port,path:target.pathname+target.search,method:options.method??'GET',headers:{Host:target.host,Connection:'close',...options.headers},createConnection:()=>client},res=>{
      const chunks:Buffer[]=[];res.on('data',chunk=>chunks.push(Buffer.from(chunk)));res.on('error',reject);res.on('end',()=>{clearTimeout(timer);const headers=new Headers();for(const [key,value]of Object.entries(res.headers))for(const item of Array.isArray(value)?value:value===undefined?[]:[value])headers.append(key,item);resolve(new Response([204,304].includes(res.statusCode??200)?null:Buffer.concat(chunks),{status:res.statusCode??500,headers}));client.destroy();remote.destroy();});
    });req.on('error',error=>{clearTimeout(timer);client.destroy();remote.destroy();reject(error);});if(options.body)req.write(options.body);req.end();
  });
}
