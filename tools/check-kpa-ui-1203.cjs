/* Players' association (owner 12-02): 리그 > 협회 > 선수협회 shows president, secretary-general, club reps, agenda,
   statements and our relation. PC 1366x768 has no page scroll; 390px has no horizontal overflow; no popup; no league
   abbreviation; no left accent bars. SHOT=<dir> saves screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..');
 let server,browser;
 try{
  server=await startHtmlServer(path.join(root,'index.html'));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort());await page.goto(server.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const info=await page.evaluate(()=>{
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    G.day=G.cal.open+10; kpaDaily(G.day); const S=G.kpa; const ai=G.teams.find(t=>t.id!==G.user).id;
    kpaHarsh(ai,'imp',{pid:domestic(ai)[0].id}); kpaHarsh(G.user,'wave',{n:9,v:3,pid:'ui'}); S.cd.talks=null; kpaTalks();
    /* 12-11: positions on the territory-pick and expansion votes */ S.pres.st='hard'; G.terrD={on:false,from:null,last:null,prop:{y:G.year,by:ai,kind:'on'},hist:[]}; G.exp=Object.assign(expInit(),{stage:'talk',city:'가상시',vd:G.day+10}); kpaPosSay(KD(12,4));
    A.go('league:assoc'); return {pres:S.pres.name,sg:S.sg.name,stops:(G.stops||[]).length}; });
   { await page.evaluate(()=>A.itab('mg_league_assoc:assoc')); await page.locator('text=대한프로야구협회') /* tab heading renamed from 리그 협회 (12-11 old->new) */.first().waitFor(); const a=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
     assert.ok(a.sw<=a.cw+1,`${width} league assoc tab: horizontal overflow`); if(width>=1100)assert.ok(a.sh<=a.ch+1,`${width} league assoc tab: page scroll ${a.sh}>${a.ch}`);
     if(process.env.SHOT){fs.mkdirSync(process.env.SHOT,{recursive:true});await page.screenshot({path:path.join(process.env.SHOT,`assoc-${width}.png`)});} }
   await page.evaluate(()=>A.itab('mg_league_assoc:kpa'));
   const box=page.locator('.kpa-grid').first(); await box.waitFor();
   const text=await box.innerText();
   assert.ok(text.includes(info.pres)&&text.includes(info.sg)&&text.includes('구단별 선수 대표')&&text.includes('우리 구단과')&&text.includes('안건과 협상')&&text.includes('최근 성명')&&text.includes('리그 표결 입장')&&text.includes('1차 지명 부활')&&text.includes('가상시 신생 구단 창단'),'kpa content: '+text.slice(0,300));
   assert.ok(!/KBO|KPBA/.test(text),'no league abbreviation');
   const reps=await page.locator('.kpa-rep').count(); assert.ok(reps>=10,'reps rows '+reps);
   const bars=await page.evaluate(()=>[...document.querySelectorAll('.kpa-grid *')].filter(e=>{ const c=getComputedStyle(e); return c.borderLeftStyle!=='none'&&parseFloat(c.borderLeftWidth)>=2&&c.borderTopStyle==='none'; }).length); assert.equal(bars,0,'left accent bars');
   const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,modal:!!document.querySelector('.modal.show,.modal-bg.show,dialog[open]')}));
   assert.ok(m.sw<=m.cw+1,`${width}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width}: page scroll ${m.sh}>${m.ch}`); assert.ok(!m.modal,'popup shown');
   const ov=await page.evaluate(()=>{ const g=document.querySelector('.kpa-grid').getBoundingClientRect(); return [...document.querySelectorAll('.kpa-grid *')].filter(e=>{ const r=e.getBoundingClientRect(); return r.width>0&&r.right>g.right+1; }).length; }); assert.equal(ov,0,'content wider than the panel');
   if(process.env.SHOT){fs.mkdirSync(process.env.SHOT,{recursive:true});await page.screenshot({path:path.join(process.env.SHOT,`kpa-${width}.png`)});}
   assert.deepEqual(errors,[],'page errors'); console.log(width,'ok',info.pres,reps); await context.close();
  }
  console.log('PASS kpa ui 1203 (+12-11 vote positions)');
 }catch(e){ console.error(e); process.exitCode=1; } finally{ if(browser)await browser.close(); if(server)await server.close(); }
})();
