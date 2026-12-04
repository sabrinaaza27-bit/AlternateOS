/** A fixed trusted origin, never inferred from forwarded headers or caller-controlled input. */
export function ingress(port:number,serverless:boolean){
  const configured=process.env.ALTERNATEOS_PUBLIC_ORIGIN;
  if(!serverless)return {origin:`http://127.0.0.1:${port}`,host:`127.0.0.1:${port}`,allowedOrigins:[`http://127.0.0.1:${port}`,'http://127.0.0.1:5173']};
  if(!configured)throw new Error('Set the exact ALTERNATEOS_PUBLIC_ORIGIN for this deployment.');
  const url=new URL(configured);
  if(url.protocol!=='https:'||url.origin!==configured||url.username||url.password||url.port||url.hostname==='localhost'||url.hostname.endsWith('.localhost')||/^[\d.]+$/.test(url.hostname))throw new Error('Public origin must be an exact HTTPS hostname without a path or wildcard.');
  if(!process.env.ALTERNATEOS_MASTER_KEY||Buffer.from(process.env.ALTERNATEOS_MASTER_KEY,'base64').length!==32)throw new Error('Public sessions require a persistent 32-byte master key.');
  if(process.env.ALTERNATEOS_RECORDER==='1')throw new Error('The interactive local recorder cannot run on public serverless ingress.');
  return {origin:url.origin,host:url.host,allowedOrigins:[url.origin]};
}
