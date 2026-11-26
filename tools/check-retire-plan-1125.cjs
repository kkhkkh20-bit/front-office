/* fmkorea 11-25 (retirement): settings 진행 멈춤 has '선수가 은퇴를 고려할 때' (off by default), and a retirement notice arrives in the inbox
   with the 만류 buttons; pressing one resolves it. Real game state, real clicks, 1366 and 390 (PC no page scroll, phone no horizontal overflow). */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'retire-plan-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const width of [1366,390]){
  const mobile=width===390,ctx=await browser.newContext({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url,{timeout:120000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
  await page.evaluate(()=>{withRng(1125,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;worldReset();UI.title=false;closeSheets();});
  const fit=()=>page.evaluate(()=>{ const d=document.scrollingElement||document.documentElement; return {sw:d.scrollWidth,w:innerWidth,sh:d.scrollHeight,h:innerHeight}; });
  const chkFit=async(w)=>{ const f=await fit(); if(mobile)assert.ok(f.sw<=f.w+1,w+' horizontal overflow '+JSON.stringify(f)); else assert.ok(f.sh<=f.h+1,w+' page scroll '+JSON.stringify(f)); };
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);}};
  await t('settings: retirement stop toggle, off by default',async()=>{
   await page.evaluate(()=>A.stopCfg());
   const box=page.locator('#stopCard input[data-a=stopTg][data-v=retire]');await box.waitFor({state:'visible'});
   assert.equal(await box.isChecked(),false,'off by default');
   assert.ok((await page.locator('#stopCard').innerText()).includes('선수가 은퇴를 고려할 때'),'label');
   await box.click();await page.waitForFunction(()=>G.stopCfg&&G.stopCfg.retire===true);
   await page.locator('#stopCard input[data-a=stopTg][data-v=retire]').waitFor({state:'visible'});
   assert.equal(await page.locator('#stopCard input[data-a=stopTg][data-v=retire]').isChecked(),true,'on after click');await chkFit('settings');
  });
  await t('inbox: retirement notice with 만류 buttons stops progress and resolves',async()=>{
   const id=await page.evaluate(()=>{ G.retPlanY=G.year; G.stops=[]; const p=domestic(G.user).find(q=>!q.isP&&!q.faC&&!q.ys); p.age=39; setOvr(p,32); p.hist=(p.hist||[]); p.hist.push({...bz(),y:G.year-1,t:G.user,lvl:'1군',pa:420,ab:380,h:100,g:120}); for(let k=2;k<=6;k++)p.hist.push({...bz(),y:G.year-k,t:G.user,lvl:'1군',pa:400,ab:360,h:90,g:110}); retNotice(p,'dec'); const e=G.evs.find(x=>x.k==='retPlan'&&x.data.pid===p.id); return {pid:p.id,eid:e&&e.id,mid:e&&e.mid,stop:G.stops.some(s=>e&&s.id===e.mid)}; });
   assert.ok(id.eid,'notice event');assert.ok(id.stop,'progress stops with the option on');
   await page.evaluate(()=>{ closeSheets(); stopsOpen(); render(); });
   const btn=page.locator(`[data-a=mailAct][data-v="${id.mid}:1"]:visible`).first();await btn.waitFor({state:'visible'});
   assert.ok((await btn.innerText()).includes('만류'),'persuade button text');await chkFit('inbox');
   await btn.click();await page.waitForFunction((pid)=>{ const p=G.players[pid]; return p&&p.retN&&p.retN.tr; },id.pid);
   const tr=await page.evaluate((pid)=>G.players[pid].retN.tr,id.pid);assert.equal(tr.offer,1,'offer attempt recorded');await chkFit('after pick');
  });
  assert.deepEqual(errors,[],width+' page errors');await ctx.close(); }
 }finally{ if(browser)await browser.close(); await srv.close(); fs.rmSync(dir,{recursive:true,force:true}); }
 if(fails){ console.error(fails+' failed'); process.exit(1); } console.log('retire plan UI: all passed');
})().catch(e=>{ console.error(e); process.exit(1); });
