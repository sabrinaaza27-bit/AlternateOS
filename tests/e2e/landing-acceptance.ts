import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { resolve,join } from 'node:path';
import { chromium } from 'playwright';
import { startServices } from '../../apps/api/src/main.ts';

const preview=process.argv.includes('--preview');
const root=resolve('.'),output=join(root,'docs/screenshots',...(preview?['landing-preview']:[]));
const service=await startServices({port:26540,dataRoot:join(root,'work',`landing-runtime-${Date.now()}`)});
const checks:string[]=[],errors:string[]=[],requests:string[]=[];
const browser=await chromium.launch({headless:true,chromiumSandbox:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined});
const context=await browser.newContext({viewport:{width:1500,height:1000},reducedMotion:'no-preference'});
await context.addInitScript(()=>{
  const stats={cls:0,longTasks:0,maxLongTaskMs:0};
  Object.assign(window,{__landingPerformance:stats});
  if(PerformanceObserver.supportedEntryTypes.includes('layout-shift'))new PerformanceObserver(list=>{for(const entry of list.getEntries()){const shift=entry as PerformanceEntry & {hadRecentInput:boolean;value:number};if(!shift.hadRecentInput)stats.cls+=shift.value;}}).observe({type:'layout-shift',buffered:true});
  if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(list=>{for(const entry of list.getEntries()){stats.longTasks++;stats.maxLongTaskMs=Math.max(stats.maxLongTaskMs,entry.duration);}}).observe({type:'longtask',buffered:true});
});
const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
const settle=()=>page.waitForTimeout(1100);
try{
  await mkdir(output,{recursive:true});
  await page.goto(service.origin);await page.getByRole('heading',{name:'Every decision creates a new timeline.',exact:true}).waitFor();await settle();
  assert.equal(await page.locator('h1').count(),1);assert.equal(await page.locator('.lp').getAttribute('data-motion'),'on');
  assert.equal(requests.some(url=>/workspace-app.*\.js/.test(url)),false);
  checks.push('real product landing loads with one accessible headline; workspace code is not requested');
  const initialPerformance=await page.evaluate(()=>(window as unknown as Window & {__landingPerformance:{cls:number;longTasks:number;maxLongTaskMs:number}}).__landingPerformance);assert.ok(initialPerformance.cls<=.1);checks.push('initial desktop layout shift remains within 0.1; optional animation and product assets load separately');
  await page.screenshot({path:join(output,'landing-desktop-hero.png')});
  await page.keyboard.press('Tab');assert.equal(await page.locator('.lp-skip').evaluate(e=>document.activeElement===e),true);await page.keyboard.press('Enter');assert.equal(await page.locator('#main-content').evaluate(e=>document.activeElement===e),true);
  const broken=await page.locator('a[href^="#"]').evaluateAll(links=>links.map(a=>a.getAttribute('href')!).filter(href=>!document.getElementById(href.slice(1))));assert.deepEqual(broken,[]);checks.push('keyboard skip link focuses main content and every section navigation anchor exists');
  const before=await page.evaluate(()=>scrollY);await page.mouse.wheel(0,520);await settle();assert.ok(await page.evaluate(()=>scrollY)>before);checks.push('real wheel input scrolls normally with Lenis; no pinned scroll trap');
  for(let i=0;i<6;i++){await page.locator(`[data-story-step="${i}"]`).evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-innerHeight*.3));await settle();assert.equal(await page.locator(`.lp-story-graph.stage-${i}`).count(),1);}
  checks.push('all six scroll-driven investigation stages update the existing illustration in order');
  await page.locator('#butterfly').scrollIntoViewIfNeeded();await settle();
  const slow=page.getByRole('button',{name:/Slow response/}),repeat=page.getByRole('button',{name:/Repeated click/});
  assert.match(await page.locator('.lp-play-result').innerText(),/stays on track/);await slow.click();assert.match(await page.locator('.lp-play-result').innerText(),/stays on track/);await slow.click();await repeat.click();assert.match(await page.locator('.lp-play-result').innerText(),/stays on track/);await slow.click();assert.match(await page.locator('.lp-play-result').innerText(),/combination changes/);
  assert.equal(await slow.getAttribute('aria-pressed'),'true');await page.waitForTimeout(350);assert.equal(await page.locator('.lp-outcome-circle').evaluate(e=>getComputedStyle(e).stroke),'rgb(225, 140, 169)');await page.screenshot({path:join(output,'landing-butterfly.png')});
  await page.getByRole('button',{name:'Illustrate a fix',exact:true}).click();assert.match(await page.locator('.lp-play-result').innerText(),/illustrated fix/);await page.getByRole('button',{name:'Reset illustration',exact:true}).click();assert.equal(await slow.getAttribute('aria-pressed'),'false');assert.equal(await repeat.getAttribute('aria-pressed'),'false');
  checks.push('all four illustrative combinations, explicit disclosure, fix illustration, reset and accessible pressed states');
  assert.equal(requests.filter(url=>/\/api\/(experiments|analyze|heal|replay)/.test(url)).length,0);checks.push('educational interactions never execute experiments or create fake evidence');
  await slow.focus();await page.keyboard.press('Space');assert.equal(await slow.getAttribute('aria-pressed'),'true');await page.keyboard.press('Space');assert.equal(await slow.getAttribute('aria-pressed'),'false');
  assert.equal(await page.getByRole('button',{name:/pause motion|resume motion|stop animation/i}).count(),0);assert.equal(await page.locator('.lp').getAttribute('data-motion'),'on');checks.push('keyboard condition toggles work; landing motion runs automatically without a stop control');
  for(const summary of await page.locator('.lp-faq summary').all()){await summary.click();assert.equal(await summary.evaluate(e=>e.parentElement?.hasAttribute('open')),true);await summary.click();}
  checks.push('all six native FAQ disclosures open and close');
  for(const width of [1500,820,390,320]){await page.setViewportSize({width,height:width>900?1000:900});await page.evaluate(()=>scrollTo(0,0));await settle();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);if(width!==320)await page.screenshot({path:join(output,`landing-${width===1500?'desktop':width===820?'tablet':'mobile'}-hero.png`)});}
  checks.push('desktop 1500, tablet 820, mobile 390 and small mobile 320 layouts have zero horizontal overflow');
  await page.setViewportSize({width:1500,height:1000});
  for(const section of await page.locator('.lp-section').all()){await section.scrollIntoViewIfNeeded();await settle();}
  await page.screenshot({path:join(output,'landing-desktop-full.png'),fullPage:true});
  const capture=page.locator('.lp-product-figure img');assert.ok(await capture.evaluate(img=>(img as HTMLImageElement).complete&&(img as HTMLImageElement).naturalWidth===1600));assert.match(await page.locator('.lp-product-figure figcaption').innerText(),/Historical records/);checks.push('actual historical workspace capture loads with intrinsic dimensions and honest provenance');
  if(preview){
    await page.locator('.lp-header-cta').click();await page.getByRole('heading',{name:'Frontend is online. Backend setup is pending.',exact:true}).waitFor();assert.equal(await page.locator('input').count(),0);assert.equal(requests.some(url=>new URL(url).pathname.startsWith('/api/')),false);checks.push('frontend preview Launch App opens an honest unavailable state, with no credential forms or API calls');
  }else{
  await page.evaluate(()=>scrollTo(0,0));await page.locator('.lp-header-cta').click();await page.getByRole('heading',{name:'Welcome back.',exact:true}).waitFor();
  await page.getByRole('button',{name:'New here? Create account',exact:true}).click();await page.getByLabel('Name',{exact:true}).fill('Landing acceptance');await page.getByLabel('Email',{exact:true}).fill('landing-check@example.test');await page.getByLabel('Password',{exact:true}).fill('private-synthetic-landing-password');await page.getByRole('button',{name:'Create account',exact:true}).click();await page.getByRole('heading',{name:'Your workspace.',exact:true}).waitFor();
  await page.goto(service.origin);await page.getByRole('heading',{name:'Every decision creates a new timeline.',exact:true}).waitFor();await page.locator('.lp-header-cta').click();await page.getByRole('heading',{name:'Your workspace.',exact:true}).waitFor();checks.push('Launch App opens real authentication, creates an actual local account and returns an authenticated visitor to the same workspace');
  }
  const reduced=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),rp=await reduced.newPage(),reducedRequests:string[]=[];rp.on('request',r=>reducedRequests.push(r.url()));rp.on('pageerror',e=>errors.push(e.message));await rp.goto(service.origin);await rp.getByRole('heading',{name:'Every decision creates a new timeline.',exact:true}).waitFor();await rp.waitForTimeout(300);assert.equal(await rp.locator('.lp').getAttribute('data-motion'),'off');assert.equal(reducedRequests.some(url=>/landing-motion.*\.js/.test(url)),false);assert.equal(await rp.locator('html').evaluate(e=>e.classList.contains('lenis')),false);await rp.screenshot({path:join(output,'landing-reduced-motion.png')});await reduced.close();checks.push('reduced-motion mobile loads no motion chunk, no Lenis and a complete static visual');
  const nojs=await browser.newContext({javaScriptEnabled:false}),np=await nojs.newPage();await np.goto(service.origin);assert.equal(await np.getByRole('heading',{name:'Every decision creates a new timeline.',exact:true}).count(),1);assert.match(await np.locator('noscript').innerText(),/JavaScript is required/);await nojs.close();checks.push('JavaScript-disabled visitors receive readable native fallback content');
  const postNavigationMetrics=await page.evaluate(()=>({domNodes:document.querySelectorAll('*').length,navigation:performance.getEntriesByType('navigation').map(e=>({duration:e.duration}))}));assert.deepEqual(errors,[]);
  const result={recordedAt:new Date().toISOString(),browser:browser.version(),status:'passed',mode:preview?'frontend-preview':'local-product',checks,pageErrors:errors,postNavigationMetrics,initialPerformance,limitations:['Local loopback browser verification only. No deployment was performed.','No public database or worker was activated. Performance timing is local observation, not a field score.']};await writeFile(join(root,preview?'docs/experiments/LANDING_PREVIEW_ACCEPTANCE.json':'docs/experiments/LANDING_ACCEPTANCE.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({status:'passed',checks:checks.length,pageErrors:errors}));
}finally{await context.close();await browser.close();await service.close();}
