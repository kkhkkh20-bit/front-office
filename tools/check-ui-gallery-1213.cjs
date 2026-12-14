// Serve only the standalone gallery over loopback. Reject every external dependency.
const assert=require('node:assert/strict');
const path=require('node:path');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const {chromium}=require('playwright');

async function run(){
 const file=path.resolve(process.argv[2]||'docs/claude/ui-review-1213/index.html');
 const executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
 const browser=await chromium.launch(executablePath?{executablePath}:{});
 const errors=[];let server;
 try{
   server=await startHtmlServer(file);const {url}=server;
   const page=await browser.newPage({viewport:{width:1366,height:768},locale:'ko-KR',acceptDownloads:true});
   page.on('pageerror',e=>errors.push(e.message));
   await page.route(/^https?:/,route=>{if(route.request().url()===url)return route.continue();errors.push(route.request().url());return route.abort();});
   await page.goto(url);
   const loc=s=>page.locator(s);
   const validate=async(width,count)=>{
     const r=await page.evaluate(async()=>{
       const list=[...document.querySelectorAll('#stage img')];
       await Promise.all(list.map(i=>i.decode()));
       const layout=document.querySelector('#layout');
       return {sizes:list.map(i=>[i.naturalWidth,i.naturalHeight]),overflow:Math.max(document.documentElement.scrollWidth-innerWidth,layout.scrollWidth-layout.clientWidth),
         controls:[...document.querySelectorAll('button,select,a')].filter(e=>e.offsetWidth>0&&!e.closest('aside,dialog')).filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.textContent)};
     });
     assert.deepEqual(r.sizes,Array.from({length:count},()=>[width,width===1366?768:844]));
     assert.ok(r.overflow<=1,JSON.stringify(r));assert.deepEqual(r.controls,[]);
   };
   const total=await loc('#list button').count();
   assert.ok(total>90);
   assert.equal(await loc('#mobileRoute option').count(),total);
   assert.deepEqual(await loc('#list button').evaluateAll(ns=>ns.map(n=>n.dataset.key)),await loc('#mobileRoute option').evaluateAll(ns=>ns.map(n=>n.value)));
   assert.equal(await loc('#title').innerText(),'선수 명단');
   await validate(1366,1);
   await loc('#next').click();assert.match(page.url(),/#player:/);
   await page.keyboard.press('ArrowLeft');assert.match(page.url(),/#roster:list$/);
   await loc('#q').fill('구단 버스');await loc('#list [data-key="club:bus"]').click();
   assert.equal(await loc('#title').innerText(),'구단 버스');await validate(1366,1);
   await loc('#q').fill('프런트 팀장');await loc('#list [data-key="staff:frontCandidates"]').click();
   assert.ok(await loc('#fixture').isVisible());await validate(1366,1);
   await loc('#q').fill('국내 스카우트망');await loc('#list [data-key="staff:map"]').click();assert.equal(await loc('#title').innerText(),'국내 스카우트망');
   await loc('#q').fill('no-such-route-1213');assert.ok(await loc('#empty').isVisible()&&await loc('#next').isDisabled());
   await loc('#q').fill('');await loc('#group').selectOption({label:'선수단'});
   assert.ok(await loc('#list button').count()<total);
   await loc('#list [data-key="roster:status"]').click();assert.ok(await loc('#fixture').isVisible());
   await loc('[data-mode="before"]').click();
   const dlPromise=page.waitForEvent('download');await loc('#save').click();
   const download=await dlPromise;assert.match(download.suggestedFilename(),/roster-status-1366-before\.webp$/);
   assert.equal(await download.failure(),null);
   await loc('[data-mode="pair"]').click();await validate(1366,2);
   await loc('.shot').last().click();await loc('#native').click();
   assert.ok(await loc('#zoom[open] #big.native').isVisible());
   await page.keyboard.press('Escape');assert.ok(!await loc('#zoom').isVisible());
   await loc('[data-mode="slide"]').click();await validate(1366,2);
   await loc('.compare input').focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowRight');
   assert.equal(await loc('.compare').evaluate(e=>e.style.getPropertyValue('--percent')),'1%');
   await loc('#group').selectOption('');await loc('[data-w="390"]').click();await validate(390,2);
   for(const [width,height] of [[390,844],[320,667],[844,390]]){
     await page.setViewportSize({width,height});
     await loc('#mobileRoute').selectOption('staff:coachCard');
     assert.match(page.url(),/#staff:coachCard/);
     await loc('#otherPerson').selectOption('player:bat');
     await validate(390,2);
     assert.ok(await page.evaluate(()=>{
       const text=[...document.querySelectorAll('#stage img')].map(i=>i.alt);
       const imgs=[...document.querySelectorAll('#stage img')].map(i=>i.src);
       return text.every(x=>x.endsWith('개선안'))&&['player:bat','staff:coachCard'].every(id=>
         imgs.includes(images[routes.find(r=>r.id===id).pics[390][1]]));
     }),'pair uses both current profiles');
     await loc('#otherPerson').selectOption('');
     await validate(390,1);
     for(const mode of ['pair','slide','before','after']){
       await loc('[data-mode="'+mode+'"]').click();
       await validate(390,mode==='pair'||mode==='slide'?2:1);
     }
     await loc('.shot').click();await loc('#close').click();
     await loc('#mobileRoute').selectOption('roster:list');
     await loc('[data-w="1366"]').click();await validate(1366,1);
     await loc('[data-w="390"]').click();
   }
   // Decode unique files one at a time to bound memory, then verify every reference.
   const result=await page.evaluate(async()=>{
     const sizes=[];
     for(const src of images){
       const img=new Image();img.src=src;await img.decode();sizes.push([img.naturalWidth,img.naturalHeight]);
     }
     const seen=new Set();
     for(const r of routes)for(const w of [1366,390]){
       if(r.pics[w].length!==2)throw Error('Missing pair '+r.id);
       for(const i of r.pics[w]){
         seen.add(i);
         if(sizes[i][0]!==w||sizes[i][1]!== (w===1366?768:844))throw Error('Incorrect capture '+r.id);
       }
     }
     return {references:routes.length*4,decoded:sizes.length,used:seen.size};
   });
   assert.equal(result.references,total*4);assert.equal(result.decoded,result.used);
   assert.deepEqual(errors,[]);
   console.log('PASS offline viewer, search, keyboard, compare, zoom, file download',JSON.stringify(result));
 }finally{await browser.close();await server?.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
