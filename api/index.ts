import type { IncomingMessage, ServerResponse } from 'node:http';
import { startServices } from '../apps/api/src/main.ts';

// Reuse the existing Express routes and ownership checks. No second backend or ephemeral SQLite.
let services:ReturnType<typeof startServices>|undefined;
export default async function handler(req:IncomingMessage,res:ServerResponse){
  try{
    services??=startServices({serverless:true,listen:false,fixture:false,database:'postgres',dataRoot:'/tmp/alternateos'}).catch(error=>{services=undefined;throw error;});
    const {app}=await services;
    app(req,res);
  }catch{
    res.statusCode=503;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
    res.end(JSON.stringify({error:{code:'SERVICE_UNAVAILABLE',message:'The application service is not configured. Please contact the owner.'}}));
  }
}
