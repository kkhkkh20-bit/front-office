/* Club meetings (12-11): the review meeting offers the development focus with the staff pick marked, the FA meeting shows the manager's wanted
   type and the staff direction, and choosing a direction is saved. Checked at 1366 and 390: PC no page scroll, 390 no horizontal overflow,
   no page errors. SHOT=<dir> saves screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'); let server,browser;
 try{
  server=await startHtmlServer(path.join(root,'index.html'));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort()); await page.goto(server.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const ids=await page.evaluate(()=>{
    FO_RNG=seededRand('team-meeting-fa-1211');DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    const y=G.year, young=playersOf(G.user).filter(p=>!p.prospect&&!p.foreign).sort((a,b)=>a.age-b.age||a.id-b.id).slice(0,4);
    const R=teamMeetingCreate('review',y,{rank:4,forecast:6,depth:teamMeetingDepth(G.user).map(({slot,count,active})=>({slot,count,active})),
      dev:young.map((p,i)=>({id:p.id,name:p.name,slot:pSlot(p),war:1.2-i*.3})),over:[],under:[],staff:young[0].id});
    const pool=G.teams.filter(t=>t.id!==G.user).map((t,i)=>playersOf(t.id).find(p=>!p.foreign&&!p.prospect&&p.isP===(i%3===2))).filter(Boolean).slice(0,6);
    // Bare player IDs → the archived FA brief requires public asking terms.
    G.day=dnum(y,11,1);
    for(const [i,p] of pool.entries()){
      p.faFrom=p.team;p.faGrade='C';p.faPrevSal=p.sal;p.team=null;
      p.ask={annual:250+65*i,years:2+i%2};
    }
    G.fa={y0:y,pool:pool.map(p=>p.id),closed:false,open:false,openDay:G.day+5,offers:{},outN:{}};
    faMktFix(y);teamMeetingMarket('fa',y);
    const M=teamMeetingFind('fa',y);
    const offers=M.brief.external.map(x=>[x.name,'선수 요구 '+x.years+'년 · 연 '+money(x.ask)+' / 회의 견적 연 '+money(x.quote)]);
    save();return {review:R.id,fa:M.id,staff:young[0].id,pick:young[1].id,offers}; });
   const measure=()=>page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
   const check=async(tag)=>{ const m=await measure(); assert.ok(m.sw<=m.cw+1,`${width} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width} ${tag}: page scroll ${m.sh}>${m.ch}`); };
   await page.evaluate(id=>A.teamMeetingOpen(id),ids.review);
   await page.locator('.team-meeting .mt-o').first().waitFor();
   const t=await page.locator('.team-meeting').innerText();
   assert.ok(t.includes('겨울 집중 육성')&&t.includes('스태프 추천')&&t.includes('스태프 추천대로'),'review: focus choice with staff pick');
   assert.equal(await page.locator('.team-meeting .mt-o').count(),4,'four focus candidates');
   await check('review');
   if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`meeting-review-${width}.png`)}); }
   await page.locator(`.team-meeting .mt-o[data-v="${ids.pick}"]`).click();
   assert.equal(await page.evaluate(id=>G.teamMeetings[id].choice,ids.review),ids.pick,'GM choice saved');
   assert.equal(await page.locator('.team-meeting .mt-o.selected').count(),1,'one selected');
   await page.evaluate(()=>A.meetClose());
   await page.evaluate(id=>A.teamMeetingOpen(id),ids.fa);
   await page.locator('.team-meeting .mt-o').first().waitFor();
   const f=await page.locator('.team-meeting').innerText();
   assert.ok(/감독 · .+를 원합니다/.test(f)&&f.includes('스태프 추천'),'FA: wanted type and staff direction');
   const candidates=page.locator('.team-meeting-section').filter({hasText:'스카우트 · 외부 FA 추천'}).locator('li');
   assert.equal(ids.offers.length,5,'FA: five recommendations in the brief');
   assert.deepEqual(await candidates.locator('b').allInnerTexts(),ids.offers.map(x=>x[0]));
   assert.deepEqual(await candidates.locator('span.muted').allInnerTexts(),ids.offers.map(x=>x[1]));
   await check('fa');
   if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,`meeting-fa-${width}.png`)});
   assert.deepEqual(errors,[],'page errors'); console.log(`ok ${width}`); await context.close(); }
  console.log('PASS 구단 회의 UI');
 } finally { if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
