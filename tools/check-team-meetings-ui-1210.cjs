/* Team meetings (owner 12-07): season review, pre-FA and pre-draft scenes show staff faces, 2-4 decisions with "이 결정은 … 반영됩니다",
   and clicking a decision persists it. PC 1366x768 has no page scroll; 390px has no horizontal overflow. SHOT=<dir> saves screenshots. */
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
   await page.evaluate(()=>{
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    G.proj=G.teams.map(t=>t.id);teamMeetingProjection();G.day=G.cal.open-1;
    teamMeetingReview(G.year-1,G.teams.map(t=>({tid:t.id})));
   });
   const fit=async tag=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
    assert.ok(m.sw<=m.cw+1,`${width} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width} ${tag}: page scroll ${m.sh}>${m.ch}`);
    const inner=await page.evaluate(()=>[...document.querySelectorAll('.team-meeting *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.className).slice(0,3));
    assert.deepEqual(inner,[],`${width} ${tag}: element past the right edge`);
    if(process.env.SHOT){fs.mkdirSync(process.env.SHOT,{recursive:true});await page.screenshot({path:path.join(process.env.SHOT,`meeting-${tag}-${width}.png`)});} };
   const open=async kind=>{ await page.evaluate(k=>{ const y=k==='review'?G.year-1:G.year; A.teamMeetingOpen(G.user+':'+y+':'+k); },kind); await page.locator('.team-meeting').waitFor(); await page.waitForTimeout(200); };
   /* season review */
   await open('review');
   assert.ok(await page.locator('.tm-spk .av, .tm-spk img, .tm-spk svg').count()>=2,'speaker faces');
   assert.ok((await page.locator('.tm-fx').first().innerText()).startsWith('이 결정은'),'reflection line');
   await fit('review');
   await page.locator('.tm-dec').first().locator('button[data-v="p1:def"]').click();
   assert.equal(await page.evaluate(()=>teamMeetingFind('review',G.year-1).pri[0]),'def','review choice persists');
   /* pre-FA */
   await page.evaluate(()=>{ A.meetClose(); const y=G.year; G.fa={y0:y,pool:[],offers:{},ai:{},closed:false,outN:{},cap:3}; G.day=dnum(y,11,1); teamMeetingMarket('fa',y);
     const pool=Object.values(G.players).filter(p=>p.team!=null&&p.team!==G.user&&!p.foreign).slice(0,8); for(const p of pool){ p.team=null; p.ask={years:2,annual:900+p.id%7*100}; p.faGrade='B'; p.faFrom=0; } G.fa.pool=pool.map(p=>p.id); });
   await open('fa');
   await page.locator('.tm-tg button[data-v^="sl:"]').first().click();
   await page.locator('.tm-chip').first().waitFor();
   assert.equal(await page.evaluate(()=>Object.keys(teamMeetingFind('fa',G.year).short).length),1,'shortlist persists');
   await fit('fa');
   /* pre-draft */
   await page.evaluate(()=>{ A.meetClose(); G.fa.closed=true; G.day=G.cal.draft-7; teamMeetingDaily(G.day); });
   await open('draft');
   await page.locator('button[data-v="prof:HS"]').click();
   assert.equal(await page.evaluate(()=>teamMeetingFind('draft',G.year).prof),'HS','draft profile persists');
   await fit('draft');
   assert.deepEqual(errors,[],`${width}: page errors`);
   console.log(width,'ok');
   await context.close();
  }
  console.log('PASS team meetings UI');
 }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
