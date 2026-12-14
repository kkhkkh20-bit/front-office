/* Cafe 12-14 (뤼롱, owner 12-14): coach offered another role. The candidate detail shows the offered role's 지도/육성 big, the home role's
   values small, a step word (약간/조금/꽤 낮아짐) with a help button, never an exact percent, and the acceptance chance word.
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
     const k=['hc','ic','pc','bc'].find(k=>k!==c.role&&cRolePref(c,k)!=='dislike')||CKEYS.find(k=>k!==c.role&&cRolePref(c,k)!=='dislike');UI.cmRole={id:c.id,k};UI.cmPrem=cRoleMinPrem(c,k);A.globalSearchCandidate('coach:'+c.id);const v=cRoleSkDv(c,k);return {id:c.id,k,big:[dv(v.sk),dv(v.dv)],home:[dv(c.sk),dv(c.dv)],word:cRoleDropL(v.f),hl:CROLE[c.role].l};});
   await page.waitForTimeout(400);
   const r=await page.evaluate(()=>{const keys=[...document.querySelectorAll('.pc-keys > div')].map(d=>d.innerText.replace(/\s+/g,' '));const cand=document.querySelector('.pc-cand');return {keys,cand:cand?cand.textContent:'',helpHtml:cand?[...cand.querySelectorAll('[data-tip]')].map(x=>x.className+'/'+x.tagName).join(','):'',help:!!(cand&&cand.querySelector('[data-tip]')),all:document.body.innerText};});
   assert.ok(r.keys.length>=2&&r.keys[0].includes(String(fx.big[0]))&&r.keys[0].includes(fx.hl)&&r.keys[0].includes(String(fx.home[0])),'big = offered role, small = home role '+JSON.stringify([r.keys,fx]));
   await page.screenshot({path:path.join(OUT,`coach-fit-top-${width}x${height}.png`)});
   assert.ok(r.cand.includes(fx.word)&&r.help,'step word and help '+fx.word+' :: '+r.helpHtml+' :: '+r.cand.slice(r.cand.indexOf('일하면')-60,r.cand.indexOf('일하면')+400));
   assert.ok(/받아들일 가능성|틀림없이/.test(r.cand),'acceptance word');
   assert.ok(!/\d+(\.\d+)?%\s*(낮|감소)|비율 0\./.test(r.all),'no exact ratio percent');
   assert.ok(await fits(),'fits');
   await page.screenshot({path:path.join(OUT,`coach-fit-top-${width}x${height}.png`)});
   await page.evaluate(()=>document.querySelector('.pc-cand')?.scrollIntoView({block:'start'}));await page.waitForTimeout(150);
   await page.screenshot({path:path.join(OUT,`coach-fit-offer-${width}x${height}.png`)});
  });
  await t('no page errors',async()=>assert.deepEqual(errors,[],errors.join(' | ')));
  await ctx.close();}
 }catch(e){fails++;console.error('FAIL setup: '+e.stack);}finally{if(browser)await browser.close();srv.close&&srv.close();}
 console.log(fails?`coach fit 1214: ${fails} failed`:'coach fit 1214: all passed ('+OUT+')');process.exit(fails?1:0);
})();
