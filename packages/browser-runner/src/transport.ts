import type { BrowserContext, Route } from 'playwright';
import { setTimeout as delay } from 'node:timers/promises';
import { targetCookies, type PinnedTarget } from './targets.ts';

/** One pinned HTTP transport is shared by execution and the local interaction recorder. */
export async function fulfillTarget(route:Route,context:BrowserContext,target:PinnedTarget,signal:AbortSignal,latencyMs=0):Promise<void>{
  const request=route.request();
  const response=await target.fetch(request.url(),request.method(),await request.allHeaders(),request.postDataBuffer()??undefined,signal);
  if(response.cookies.length)await context.addCookies(targetCookies(response.cookies,target.grant.origin));
  if(latencyMs)await delay(latencyMs,undefined,{signal});
  await route.fulfill({status:response.status,headers:response.headers,body:response.body});
}
