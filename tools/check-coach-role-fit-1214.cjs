/* Coach offered another role. Old (cafe 12-14 뤼롱): home x fit ratio with a step word. New (owner 12-15, FM rule): every screen shows the
   per-role 지도/육성 table (each role's own value, may be higher than the current role) with the preference and price; the candidate detail
   shows the offered role's values big and the current role's small; the poach card and our coach's role move show the same table.
   PC 1366x768 (no page scroll) and phone 390 (no horizontal overflow). Screenshots to COACH_FIT_OUT or the temp folder. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.COACH_FIT_OUT||path.join(os.tmpdir(),'coach-fit-1214');
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'coach-fit-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [width,height] of [[1366,768],[390,844]]){
  const phone=width<900,ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{withRng(1214,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(5,20);G.aiTruth=1;});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+'x'+height+' '+name);}catch(e){fails++;console.error('FAIL '+width+'x'+height+' '+name+': '+e.message.split('\n')[0]);}};
  const fits=async()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+2));
  await t('offered role detail',async()=>{
   const fx=await page.evaluate(()=>{closeSheets();const c=G.cmarket.find(x=>x.role==='dc'&&!x.res&&x.age<66)||G.cmarket.find(x=>!x.res&&x.age<66);c.name='오래수비하던코치';c.gmFol={k:'me'};
     const k=['hc','ic','pc','bc'].find(k=>k!==c.role&&!cRoleTerms(c,k).no)||CKEYS.find(k=>k!==c.role&&!cRoleTerms(c,k).no);UI.cmRole={id:c.id,k};UI.cmPrem=cRoleMinPrem(c,k);A.globalSearchCandidate('coach:'+c.id);const v=cRoleSkDv(c,k);
     return {id:c.id,k,big:[dv(v.sk),dv(v.dv)],home:[dv(c.sk),dv(c.dv)],hl:CROLE[c.role].l,rows:cRolePrefList(c).map(r=>r.l+dv(r.sk)+'/'+dv(r.dv))};});
   await page.waitForTimeout(400);
   const r=await page.evaluate(()=>{const keys=[...document.querySelectorAll('.pc-keys > div')].map(d=>d.innerText.replace(/\s+/g,' '));const cand=document.querySelector('.pc-cand');return {keys,cand:cand?cand.textContent:'',chips:cand?[...cand.querySelectorAll('.cmr-c')].map(x=>x.textContent):[],help:!!(cand&&cand.querySelector('[data-tip],.hq,[data-a="hq"]')),all:document.body.innerText};});
   assert.ok(r.keys.length>=2&&r.keys[0].includes(String(fx.big[0]))&&r.keys[0].includes(fx.hl)&&r.keys[0].includes(String(fx.home[0])),'big = offered role, small = current role '+JSON.stringify([r.keys,fx]));
   assert.ok(r.chips.length===fx.rows.length&&fx.rows.every(v=>r.chips.some(x=>x.startsWith(v))),'per-role table values '+JSON.stringify([r.chips.slice(0,4),fx.rows.slice(0,4)]));
   assert.ok(r.help,'help button');
   assert.ok(/받아들일 가능성|틀림없이/.test(r.cand),'acceptance word');
   assert.ok(!/낮아짐/.test(r.cand),'no ratio step word');
   assert.ok(await fits(),'fits');
   await page.screenshot({path:path.join(OUT,`coach-fit-top-${width}x${height}.png`)});
   await page.evaluate(()=>document.querySelector('.pc-cand')?.scrollIntoView({block:'start'}));await page.waitForTimeout(150);
   await page.screenshot({path:path.join(OUT,`coach-fit-offer-${width}x${height}.png`)});
  });
  await t('poach card table',async()=>{
   await page.evaluate(()=>{closeSheets();G.day=KD(12,1);UI.smkK='coach';UI.smkSrc='oth';UI.cmkView='c';UI.crole='dc';A.go('staff:smkt');});
   await page.waitForTimeout(500);
   const r=await page.evaluate(()=>{const f=document.querySelector('.cmr-fold');if(f)f.open=true;return {n:document.querySelectorAll('.cmr-fold').length,chips:f?f.querySelectorAll('.cmr-c').length:0,want:CKEYS.length};});
   assert.ok(r.n>0&&r.chips===r.want,'poach table '+JSON.stringify(r));
   assert.ok(await fits(),'fits');
   await page.evaluate(()=>document.querySelector('.cmr-fold')?.scrollIntoView({block:'center'}));await page.waitForTimeout(150);
   await page.screenshot({path:path.join(OUT,`coach-poach-${width}x${height}.png`)});
  });
  await t('no page errors',async()=>assert.deepEqual(errors,[],errors.join(' | ')));
  await ctx.close();}
 }catch(e){fails++;console.error('FAIL setup: '+e.stack);}finally{if(browser)await browser.close();srv.close&&srv.close();}
 console.log(fails?`coach fit 1214: ${fails} failed`:'coach fit 1214: all passed ('+OUT+')');process.exit(fails?1:0);
})();
