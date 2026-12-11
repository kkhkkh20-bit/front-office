/* 12-10 two leagues (89b_two_leagues): browser checks at 1366x768 and 390x844.
   A 16-club world split into two leagues: 리그 > 순위 (one table per league, 8 rows each), 리그 > 순위 > 포스트시즌 (projected, then live climax series),
   리그 > 협회 (league names + rename inputs), 리그 > 올스타 labels. PC: no page scroll; 390: no horizontal overflow; no page errors.
   SHOTS=<dir> writes screenshots. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
let fails=0;const bad=m=>{fails++;console.error('FAIL '+m);},good=m=>console.log('ok   '+m);
const SHOTS=process.env.SHOTS||'';
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'lg2-1210-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [w,h] of [[1366,768],[390,844]]){
  const touch=w<768,ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  let srv;for(let k=0;k<30;k++){srv=await startHtmlServer(file);try{await page.goto(srv.url);break;}catch(e){if(!/UNSAFE_PORT/.test(String(e)))throw e;srv.close&&srv.close();}}
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{ DEMO.on=false; newGame(6); fdStart(); fdAdvance(false); let n=0; while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true); hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false;
    G.day=KD(11,20); for(let k=10;k<16;k++){ const c=popExpPick(true); expPropose(c); const E=G.exp; E.stage='approved'; E.ay=G.year; E.userGm=false; expDraft(); }
    for(const t of G.teams){ if(t.born>G.year)t.born=G.year; }
    lg2St().on=true; G.lg2.from=G.year; lg2Assign(); G.cal=buildCalendar(G.year); G.sea.rec=G.teams.map((t,i)=>({w:20+((i*5)%13),l:30-((i*5)%13),t:0})); G.day=G.cal.open+50; G.evs=[]; G.stops=[]; save(); render(); });
  const fit=async tag=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
   if(m.sw>m.cw+1)bad(`${w} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); else good(`${w} ${tag}: no horizontal overflow`);
   if(w>=1100){ if(m.sh>m.ch+1)bad(`${w} ${tag}: page scroll ${m.sh}>${m.ch}`); else good(`${w} ${tag}: no page scroll`); }
   if(SHOTS){ fs.mkdirSync(SHOTS,{recursive:true}); await page.screenshot({path:path.join(SHOTS,`lg2-${w}-${tag}.png`)}); } };
  /* standings */
  await page.evaluate(()=>{ A.go('league:stand'); A.itab('stand:tbl'); }); await page.waitForTimeout(300);
  const st=await page.evaluate(()=>({h:[...document.querySelectorAll('h2.sec')].map(x=>x.textContent),rows:[...document.querySelectorAll('table.stt tbody')].map(b=>b.querySelectorAll('tr').length),n0:lg2Name(0),n1:lg2Name(1)}));
  st.rows.length===2&&st.rows.every(n=>n===8)?good(`${w} standings: two league tables of 8`):bad(`${w} standings rows ${JSON.stringify(st.rows)}`);
  st.h.some(x=>x.includes(st.n0))&&st.h.some(x=>x.includes(st.n1))?good(`${w} standings headed by league names`):bad(`${w} standings headings ${JSON.stringify(st.h)}`);
  await fit('standings');
  /* projected bracket */
  await page.evaluate(()=>{ A.itab('stand:ps'); }); await page.waitForTimeout(300);
  const pj=await page.evaluate(()=>({c:document.querySelectorAll('.psl2 .psl2-c').length,t:(document.querySelector('.psl2')||{}).textContent||''}));
  pj.c===5&&pj.t.includes('예상')?good(`${w} projected bracket: 5 series`):bad(`${w} projected bracket ${pj.c} ${pj.t.slice(0,80)}`);
  await fit('bracket-proj');
  /* live climax series */
  await page.evaluate(()=>{ G.day=G.cal.end+1; G.ps=null; seasonEnd(); for(let k=0;k<4;k++){ G.day++; G.stops=[]; G.live=null; G.res=null; psDay(G.day); } G.stops=[]; save(); A.go('league:stand'); A.itab('stand:ps'); });
  await page.waitForTimeout(300);
  const lv=await page.evaluate(()=>({c:document.querySelectorAll('.psl2 .psl2-c').length,done:document.querySelectorAll('.psl2 .psl2-c.done,.psl2 .psl2-c.live').length,rd:G.ps.round}));
  lv.c===5&&lv.done>=1?good(`${w} live bracket: ${lv.done} started (${lv.rd})`):bad(`${w} live bracket ${JSON.stringify(lv)}`);
  await fit('bracket-live');
  /* association: league names */
  await page.evaluate(()=>{ A.go('league:assoc'); }); await page.waitForTimeout(300);
  const as=await page.evaluate(()=>({t:document.body.textContent.includes('양대 리그'),inp:document.querySelectorAll('#lg2n0,#lg2n1').length}));
  as.t&&as.inp===2?good(`${w} association: two-league box with name inputs`):bad(`${w} association ${JSON.stringify(as)}`);
  await fit('assoc');
  await page.evaluate(()=>{ document.getElementById('lg2n0').value='한강 리그'; A.lg2Ren('0'); }); await page.waitForTimeout(200);
  (await page.evaluate(()=>lg2Name(0)==='한강 리그'&&ROUNDK.cs1.startsWith('한강 리그')))?good(`${w} rename applies to rounds`):bad(`${w} rename`);
  /* stage 3: 20 clubs in divisions */
  await page.evaluate(()=>{ G.ps=null; G.day=KD(11,20); G.year=G.year; for(let k=0;k<2;k++){ const c=popExpPick(true), c2=expPairOf(c,0); expPropose(c,{pair:c2}); const E=G.exp; E.stage='approved'; E.ay=G.year; E.userGm=false; expDraft(); }
    for(const t of G.teams){ if(t.born>G.year)t.born=G.year; } G.cal=buildCalendar(G.year); G.sea.rec=[]; G.teams.forEach((t,i)=>{ G.sea.rec[t.id]={w:20+((i*7)%19),l:38-((i*7)%19),t:0}; }); G.day=G.cal.open+60; G.stops=[]; save(); A.go('league:stand'); A.itab('stand:tbl'); });
  await page.waitForTimeout(300);
  const dv=await page.evaluate(()=>({on:lg2DivOn(),rows:[...document.querySelectorAll('table.stt tbody')].map(b=>b.querySelectorAll('tr').length),h:[...document.querySelectorAll('.dv-h')].map(x=>x.textContent)}));
  dv.on&&dv.rows.length===4&&dv.rows.every(n=>n===5)&&dv.h.length===4?good(`${w} division standings: 4 tables of 5`):bad(`${w} division standings ${JSON.stringify(dv)}`);
  await fit('dv-standings');
  await page.evaluate(()=>{ A.itab('stand:ps'); }); await page.waitForTimeout(300);
  const dp=await page.evaluate(()=>({c:document.querySelectorAll('.psdv .psl2-c').length,t:(document.querySelector('.psdv')||{}).textContent||''}));
  dp.c===7&&dp.t.includes('와일드카드')&&dp.t.includes('챔피언십')?good(`${w} division bracket: 7 series`):bad(`${w} division bracket ${dp.c}`);
  await fit('dv-bracket');
  await page.evaluate(()=>{ G.day=G.cal.end+1; G.ps=null; seasonEnd(); for(let k=0;k<3;k++){ G.day++; G.stops=[]; G.live=null; G.res=null; psDay(G.day); } G.stops=[]; save(); A.go('league:stand'); A.itab('stand:ps'); });
  await page.waitForTimeout(300);
  const dl=await page.evaluate(()=>({c:document.querySelectorAll('.psdv .psl2-c').length,live:document.querySelectorAll('.psdv .psl2-c.live,.psdv .psl2-c.done').length,rd:G.ps.round}));
  dl.c===7&&dl.live>=1?good(`${w} live division bracket (${dl.rd})`):bad(`${w} live division bracket ${JSON.stringify(dl)}`);
  await fit('dv-bracket-live');
  await page.evaluate(()=>{ const y=G.year; for(const i of [0,1]){ const tid=G.ps.seedsL[i][0], p=domestic(tid).find(p=>!p.isP); Object.assign(lineFor(p,y,tid,'1군'),{g:140,pa:600,ab:510,h:170,hr:50-i,d:30,tr:2,rbi:110,bb:80,so:90}); }
    const Aw=seasonAwards(y); Aw.pend={mvp:false,gg:false}; A.awOpen(String(y)); });
  await page.waitForTimeout(300);
  const aw=await page.evaluate(()=>{ const t=(document.querySelector('.awb')||{}).textContent||''; return {n0:t.includes(lg2Name(0)+' MVP'),n1:t.includes(lg2Name(1)+' MVP')}; });
  aw.n0&&aw.n1?good(`${w} award board per league`):bad(`${w} award board ${JSON.stringify(aw)}`);
  await fit('dv-awards');
  errors.length?bad(`${w} page errors: ${errors.slice(0,2).join(' | ')}`):good(`${w} no page errors`);
  await ctx.close(); srv.close&&srv.close();
 }
 await browser.close();
 console.log(fails?`FAIL ${fails}`:'PASS two leagues UI'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
