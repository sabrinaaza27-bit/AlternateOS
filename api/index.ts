import type { VercelRequest, VercelResponse } from '@vercel/node';

type ExpressApplication = (req: VercelRequest, res: VercelResponse) => void;
type RuntimeModule = {
  assertPublicRuntime(env: NodeJS.ProcessEnv): void;
  startServices(options: { serverless: boolean; listen: boolean; fixture: boolean; database: 'postgres'; dataRoot: string }): Promise<{ app: ExpressApplication }>;
};

let app: ExpressApplication | undefined;
let startup: Promise<ExpressApplication> | undefined;
async function getApp(){
  if(app)return app;
  startup??=(async()=>{
    // Import the generated bundle at runtime so Vercel does not try to trace workspace TS files outside /api.
    const runtimePath = './dist/index.js';
    const runtime = await import(runtimePath) as unknown as RuntimeModule;
    runtime.assertPublicRuntime(process.env);
    app=(await runtime.startServices({serverless:true,listen:false,fixture:false,database:'postgres',dataRoot:'/tmp/alternateos'})).app;
    return app;
  })().catch(error=>{startup=undefined;throw error;});
  return startup;
}
export default async function handler(req:VercelRequest,res:VercelResponse){
  try{
    res.setHeader('Content-Type','application/json');
    const server=await getApp();
    return server(req as never,res as never);
  }catch(error){
    console.error(JSON.stringify({level:'error',event:'api.startup_failed',kind:error instanceof Error?error.name:'unknown'}));
    return res.status(503).json({error:{code:'SERVICE_UNAVAILABLE',message:'Account service is unavailable. Check its database and server configuration, then try again.'}});
  }
}
