/* 12-15 two-league plan stage 0+1 (89c_league_race, playoffOdds per league): browser checks at 1366x768 and 390x844.
   Three worlds: single league (10 clubs), two leagues (8+8), divisions (10+10). Each plays ~35 days, then the daily screens are opened:
   home, 리그 > 순위 (순위표 · 상세 순위 · 순위 변동 · 구단 전력), 리그 > 일정·결과, 달력, 스태프 > 데이터, 선수단, and the legacy home blocks shown while a live game is open.
   Split worlds: rank text carries the league name, tables are per league (division), no "5위" line wording. Single league: the old wording stays.
   PC: no page scroll; 390: no horizontal overflow; no page errors. SHOTS=<dir> writes screenshots. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
let fails=0;const bad=m=>{fails++;console.error('FAIL '+m);},good=m=>console.log('ok   '+m);
const SHOTS=process.env.SHOTS||'';
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'lg2-race-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [w,h] of [[1366,768],[390,844]])for(const mode of ['single','split','dv']){
  const touch=w<768,ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,deviceScaleFactor:1}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  let srv;for(let k=0;k<30;k++){srv=await startHtmlServer(file);try{await page.goto(srv.url);break;}catch(e){if(!/UNSAFE_PORT/.test(String(e)))throw e;srv.close&&srv.close();}}
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const info=await page.evaluate(mode=>{ DEMO.on=false; newGame(6); fdStart(); fdAdvance(false); let n=0; while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true); hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false;
    if(mode!=='single'){ G.day=KD(11,20); for(let k=10;k<16;k++){ const c=popExpPick(true); expPropose(c); const E=G.exp; E.stage='approved'; E.ay=G.year; E.userGm=false; expDraft(); }
      lg2St().on=true; G.lg2.from=G.year; lg2Assign();
      if(mode==='dv')for(let k=0;k<2;k++){ const c=popExpPick(true), c2=expPairOf(c,0); expPropose(c,{pair:c2}); const E=G.exp; E.stage='approved'; E.ay=G.year; E.userGm=false; expDraft(); }
      for(const t of G.teams){ if(t.born>G.year)t.born=G.year; G.sea.rec[t.id]=G.sea.rec[t.id]||{w:0,l:0,t:0}; } G.cal=buildCalendar(G.year); }
    G.day=G.cal.open-1; G.evs=[]; let k=0; while(G.day<G.cal.open+34&&k++<80){ G.stops=[]; G.live=null; G.res=null; G.evs=(G.evs||[]).filter(e=>e.done); try{ processDay(); }catch(e){ return {err:String(e&&e.stack||e).slice(0,300)}; } }
    G.stops=[]; G.live=null; G.res=null; UI.wkres=null; save(); render();
    return {n:G.teams.length,split:lg2Split(),dv:lg2Split()&&lg2DivOn(),day:G.day-G.cal.open,g:G.sea.rec[G.user],rh:(G.sea.rh||[]).length,short:lg2Split()?raceInfo(G.user).short:rankOf(G.user)+'위',label:lg2Split()?raceInfo(G.user).label:''}; },mode);
  if(info.err||info.split!==(mode!=='single')||info.dv!==(mode==='dv')||info.day<25){ bad(`${w} ${mode}: setup ${JSON.stringify(info)}`); await ctx.close(); srv.close&&srv.close(); continue; }
  good(`${w} ${mode}: ${info.n} clubs, day ${info.day}, ${info.short}`);
  const fit=async tag=>{ await page.waitForTimeout(250); const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,t:document.body.innerText}));
   if(m.sw>m.cw+1)bad(`${w} ${mode} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); else good(`${w} ${mode} ${tag}: no horizontal overflow`);
   if(w>=1100){ if(m.sh>m.ch+1)bad(`${w} ${mode} ${tag}: page scroll ${m.sh}>${m.ch}`); else good(`${w} ${mode} ${tag}: no page scroll`); }
   if(SHOTS){ fs.mkdirSync(SHOTS,{recursive:true}); await page.screenshot({path:path.join(SHOTS,`race-${w}-${mode}-${tag}.png`)}); } return m.t; };
  const no5=(tag,t)=>{ if(mode==='single')return; const m=t.match(/.{0,14}(5위와|6위와|5위 안|1~5위|5개 팀이 가을야구).{0,14}/); m?bad(`${w} ${mode} ${tag}: single-league wording "${m[0].replace(/\s+/g,' ')}"`):good(`${w} ${mode} ${tag}: no fifth-place wording`); };
  /* home + top chip */
  await page.evaluate(()=>{ A.go('home'); }); let t=await fit('home'); no5('home',t);
  const chip=await page.evaluate(()=>{ const b=document.querySelector('.sumst .ss-rk'); return b?b.textContent:''; });
  if(w>=1100)chip?bad(`${w} ${mode} top chip on PC "${chip}"`):good(`${w} ${mode} PC top bar has no rank chip (owner 12-13)`); else chip===info.short?good(`${w} ${mode} top chip "${chip}"`):bad(`${w} ${mode} top chip "${chip}" want "${info.short}"`);
  /* standings: table, detail, chart, power map */
  for(const [tab,tag] of [['tbl','stand'],['full','stand-full'],['chart','stand-chart'],['map','stand-map']]){ await page.evaluate(v=>{ A.go('league:stand'); A.itab('stand:'+v); },tab); t=await fit(tag); no5(tag,t);
   if(tab==='full'){ const f=await page.evaluate(()=>({tb:[...document.querySelectorAll('table.sf-full tbody')].map(b=>b.querySelectorAll('tr').length),cut:document.querySelectorAll('table.sf-full tr.cut').length,od:[...document.querySelectorAll('table.sf-full .sf-po b')].length}));
    const want=mode==='single'?[10]:mode==='split'?[8,8]:[5,5,5,5]; JSON.stringify(f.tb)===JSON.stringify(want)&&f.cut===want.length?good(`${w} ${mode} detail standings ${JSON.stringify(f.tb)}, lines ${f.cut}, odds cells ${f.od}`):bad(`${w} ${mode} detail standings ${JSON.stringify(f)}`); }
   if(tab==='chart'){ const c=await page.evaluate(()=>({n:document.querySelectorAll('.rchart-big .rc-l').length,t:(document.querySelector('.rchart-big')||{}).textContent||''}));
    const want=mode==='single'?10:mode==='split'?8:10; c.n===want&&(mode==='single'?c.t.includes('가을야구권'):mode==='split'?c.t.includes('클라이맥스권'):!c.t.includes('가을야구권'))?good(`${w} ${mode} rank chart: ${c.n} clubs`):bad(`${w} ${mode} rank chart ${c.n} ${c.t.slice(0,60)}`); } }
  /* results, calendar, data lab, squad */
  for(const [go,tag] of [["A.go('league:score')",'score'],["A.calOpen()",'calendar'],["A.go('staff:data')",'data'],["A.go('roster')",'roster']]){ await page.evaluate(v=>{ eval(v); },go); t=await fit(tag); no5(tag,t); }
  /* odds: per league sums */
  const od=await page.evaluate(()=>{ const o=playoffOdds(); if(!o)return null; const s=k=>o.filter(x=>!lg2Split()||lg2Of(x.tid)===k).reduce((a,x)=>a+x.ps,0); return lg2Split()?[s(0),s(1)]:[s(0)]; });
  const wantS=mode==='single'?5:mode==='split'?3:4; od&&od.every(v=>Math.abs(v-wantS)<1e-9)?good(`${w} ${mode} odds sum ${wantS} per league`):bad(`${w} ${mode} odds ${JSON.stringify(od)}`);
  /* weekly result sheet */
  await page.evaluate(()=>{ A.go('home'); const L=tlOf(G.user), a=L[L.length-5][5], b=L[L.length-1][5]; UI.wkres={from:a,to:b,rk0:Math.min(raceRank(G.user)+1,8),n:5}; renderSheet(); }); t=await fit('weekly'); no5('weekly',t);
  const wk=await page.evaluate(()=>(document.querySelector('.wk-sum')||{}).textContent||''); (mode==='single'?/순위 \d+위/.test(wk):wk.includes(await page.evaluate(()=>lg2Name(lg2Of(G.user)))+' 순위'))?good(`${w} ${mode} weekly sheet: ${wk.replace(/\s+/g,' ').slice(0,70)}`):bad(`${w} ${mode} weekly sheet "${wk.slice(0,90)}"`);
  await page.evaluate(()=>{ UI.wkres=null; renderSheet(); });
  /* legacy home blocks (the home screen while a live game is open): band, tiles, small table, next game */
  const lg=await page.evaluate(()=>{ const out={}; for(const [k,f] of [['band',stBand],['tiles',dashTiles],['mini',miniStand],['next',nextCard],['status',teamStatusBox]])try{ out[k]=f(); }catch(e){ out[k]='ERR '+e.message; }
    const host=document.querySelector('#view')||document.querySelector('main')||document.body, d=document.createElement('div'); d.id='lg2raceprobe'; d.innerHTML=out.band+out.tiles+out.mini+out.next; host.prepend(d); const tx=d.innerText; return {err:Object.entries(out).filter(x=>String(x[1]).startsWith('ERR')).map(x=>x.join(':')),tx,cells:d.querySelectorAll('.stb-c').length,mst:[...d.querySelectorAll('table.mst tbody')].map(b=>b.querySelectorAll('tr').length),status:out.status.replace(/<[^>]+>/g,' ')}; });
  if(lg.err.length)bad(`${w} ${mode} legacy home: ${lg.err.join(' | ')}`); else { const wc=mode==='single'?10:mode==='split'?8:10, wm=mode==='single'?[10]:mode==='split'?[8,8]:[5,5,5,5];
   lg.cells===wc&&JSON.stringify(lg.mst)===JSON.stringify(wm)?good(`${w} ${mode} legacy home: band ${lg.cells}, small tables ${JSON.stringify(lg.mst)}`):bad(`${w} ${mode} legacy home band ${lg.cells} tables ${JSON.stringify(lg.mst)}`);
   no5('legacy-home',lg.tx+' '+lg.status); if(mode!=='single')(lg.tx.includes(info.label)&&lg.status.includes(info.label))?good(`${w} ${mode} legacy home and squad status name "${info.label}"`):bad(`${w} ${mode} legacy home label missing: ${lg.status.slice(0,80)}`); }
  if(SHOTS)await page.screenshot({path:path.join(SHOTS,`race-${w}-${mode}-legacy-home.png`),fullPage:true});
  await page.evaluate(()=>{ const d=document.getElementById('lg2raceprobe'); if(d)d.remove(); });
  errors.length?bad(`${w} ${mode} page errors: ${errors.slice(0,3).join(' | ')}`):good(`${w} ${mode} no page errors`);
  await ctx.close(); srv.close&&srv.close();
 }
 await browser.close();
 console.log(fails?`FAIL ${fails}`:'PASS two-league race UI'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
