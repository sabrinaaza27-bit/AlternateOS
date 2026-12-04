import { createServer, type Server } from 'node:http';

/** Isolated non-product regression targets. They are never imported by production startup. */
export function regressionTargets(){
  const counts=new Map<string,number>();
  const research=createServer((req,res)=>{
    const path=new URL(req.url??'/','http://127.0.0.1').pathname;
    if(req.method==='POST'&&(path==='/api/submit'||path==='/api/fixed')){
      let body='';req.on('data',chunk=>body+=String(chunk));req.on('end',()=>{const input=JSON.parse(body) as {session:string};const before=counts.get(input.session)??0;const count=path==='/api/fixed'&&before>0?before:before+1;counts.set(input.session,count);res.setHeader('Content-Type','application/json');res.end(JSON.stringify({count}));});return;
    }
    const fixed=path==='/fixed';res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><html><head><title>Research approvals</title></head><body><h1>Research approvals</h1><button data-testid="submit-task">Submit approval</button><div data-testid="count">0</div><div data-testid="settled" style="display:none">Settled</div><script>
      const session=crypto.randomUUID();let pending=0,done=false;
      document.querySelector('button').addEventListener('click',async()=>{if(done)return;pending++;document.querySelector('[data-testid=settled]').style.display='none';try{const response=await fetch('${fixed?'/api/fixed':'/api/submit'}',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session})});const result=await response.json();document.querySelector('[data-testid=count]').textContent=String(result.count);}catch{document.querySelector('[data-testid=count]').textContent='unavailable';}finally{pending--;if(pending===0){done=true;document.querySelector('[data-testid=settled]').style.display='block';}}});
    </script></body></html>`);
  });
  const education=createServer((req,res)=>{
    if(req.method==='POST'&&req.url==='/learn/complete'){res.setHeader('Content-Type','application/json');res.end('{"state":"Complete"}');return;}
    res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><html><head><title>Learning portal</title></head><body><h1>Learning portal</h1><button data-testid="complete-lesson">Complete lesson</button><div data-testid="lesson-status">Not started</div><div data-testid="settled" style="display:none">Settled</div><script>document.querySelector('button').addEventListener('click',async()=>{const response=await fetch('/learn/complete',{method:'POST'});const result=await response.json();document.querySelector('[data-testid=lesson-status]').textContent=result.state;document.querySelector('[data-testid=settled]').style.display='block';});</script></body></html>`);
  });
  const byOrigin=new Map<string,Server>([['http://127.0.0.1:26421',research],['http://127.0.0.1:26422',education]]);
  return {research,education,byOrigin,close:async()=>{for(const server of byOrigin.values()){server.closeAllConnections();if(server.listening)await new Promise<void>(resolve=>server.close(()=>resolve()));}}};
}
