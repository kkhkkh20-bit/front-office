/* 12-16 two-league plan stage 2 (owner evaluation and money): browser checks at 1366x768 and 390x844.
   Worlds: single league (10 clubs) and two leagues (8+8), ~35 days played. Screens: 구단 > 구단주 (목표 목록, 평가 기록), 구단 > 스폰서 (계약 조항), PC 구단 정보의 팬·여론 탭, 휴대폰의 월간 보고, 받은 편지의 여론·신뢰 묶음.
   Split world is checked twice: with a goal set after the split (lg:1, "<리그 이름> N위 이내", current place = league rank) and with an old goal without lg ("통합 N위 이내", overall rank).
   Single league: the old wording. PC: no page scroll; 390: no horizontal overflow; no page errors. SHOTS=<dir> writes screenshots. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
let fails=0;const bad=m=>{fails++;console.error('FAIL '+m);},good=m=>console.log('ok   '+m);
const SHOTS=process.env.SHOTS||'';
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'lg2-owner-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [w,h] of [[1366,768],[390,844]])for(const mode of ['single','split']){
  const touch=w<768,ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,deviceScaleFactor:SHOTS?2:1}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  let srv;for(let k=0;k<30;k++){srv=await startHtmlServer(file);try{await page.goto(srv.url);break;}catch(e){if(!/UNSAFE_PORT/.test(String(e)))throw e;srv.close&&srv.close();}}
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const info=await page.evaluate(mode=>{ DEMO.on=false; newGame(6); fdStart(); fdAdvance(false); let n=0; while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true); hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false;
    if(mode!=='single'){ G.day=KD(11,20); for(let k=10;k<16;k++){ const c=popExpPick(true); expPropose(c); const E=G.exp; E.stage='approved'; E.ay=G.year; E.userGm=false; expDraft(); }
      lg2St().on=true; G.lg2.from=G.year; lg2Assign();
      for(const t of G.teams){ if(t.born>G.year)t.born=G.year; G.sea.rec[t.id]=G.sea.rec[t.id]||{w:0,l:0,t:0}; } G.cal=buildCalendar(G.year); }
    G.day=G.cal.open-1; G.evs=[]; let k=0; while(G.day<G.cal.open+34&&k++<80){ G.stops=[]; G.live=null; G.res=null; G.evs=(G.evs||[]).filter(e=>e.done); try{ processDay(); }catch(e){ return {err:String(e&&e.stack||e).slice(0,300)}; } }
    G.stops=[]; G.live=null; G.res=null; UI.wkres=null; if(!G.goals||G.goals.y!==G.year)return {err:'no goals'}; save(); render();
    return {n:G.teams.length,split:lg2Split(),day:G.day-G.cal.open,lg:G.goals.lg||0,plan:!!team(G.user).ownerPlan,ovr:rankOf(G.user),lr:lg2Split()?raceInfo(G.user).rank:rankOf(G.user),lgN:lg2Split()?lg2Name(lg2Of(G.user)):''}; },mode);
  if(info.err||info.split!==(mode!=='single')||info.day<25){ bad(`${w} ${mode}: setup ${JSON.stringify(info)}`); await ctx.close(); srv.close&&srv.close(); continue; }
  good(`${w} ${mode}: ${info.n} clubs, day ${info.day}, overall ${info.ovr}, league ${info.lr}, goal lg ${info.lg}`);
  const fit=async tag=>{ await page.waitForTimeout(250); const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,t:document.body.innerText}));
   if(m.sw>m.cw+1)bad(`${w} ${mode} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); else good(`${w} ${mode} ${tag}: no horizontal overflow`);
   if(w>=1100){ if(m.sh>m.ch+1)bad(`${w} ${mode} ${tag}: page scroll ${m.sh}>${m.ch}`); else good(`${w} ${mode} ${tag}: no page scroll`); }
   if(SHOTS){ fs.mkdirSync(SHOTS,{recursive:true}); await page.screenshot({path:path.join(SHOTS,`owner-${w}-${mode}-${tag}.png`)}); } return m.t; };
  for(const kind of mode==='single'?['old']:['old','lg']){
   // Opening day can replace the preseason goal. Install both saved formats explicitly.
   const st=await page.evaluate(kind=>{
     const g=G.goals, plan=team(G.user).ownerPlan;
     for(const target of [g,plan].filter(Boolean)){
       if(kind==='lg')target.lg=1;
       else delete target.lg;
       target.rank=kind==='lg'?3:4;
     }
     save();
     const s=goalStatus();
     return {goal:goalTxt(g.lg,G.user,g.rank),cur:s.rank.cur,max:goalDownMax(g),n:s.rank.n};
   },kind);
   const wantCur=kind==='lg'?info.lr:info.ovr; st.cur===wantCur?good(`${w} ${mode} ${kind}: goal "${st.goal} 이내", current ${st.cur}`):bad(`${w} ${mode} ${kind}: goalStatus current ${st.cur} want ${wantCur}`);
   const pre=mode==='single'?'':kind==='lg'?info.lgN+' ':'통합 ';
   const size=kind==='lg'?8:info.n;
   if(st.n!==size||st.max!==size-1)bad(`${w} ${mode} ${kind}: wrong goal size or limit ${st.n}/${st.max}`);
   if(st.goal!==pre+(kind==='lg'?3:4)+'위')bad(`${w} ${mode} ${kind}: goal text "${st.goal}" lacks "${pre}"`);
   /* owner screen */
   await page.evaluate(()=>{ UI.ownView='main'; A.go('club:owner'); }); await fit('owner-'+kind);
   const row=await page.evaluate(()=>{ const li=[...document.querySelectorAll('.owner-goal-list li')].find(x=>x.textContent.includes('정규시즌 순위')); return li?li.innerText.replace(/\s+/g,' '):''; });
   row.includes(st.goal+' 이내')&&row.includes(st.cur+'위')?good(`${w} ${mode} ${kind} owner goal row: ${row}`):bad(`${w} ${mode} ${kind} owner goal row "${row}" want "${st.goal} 이내" and ${st.cur}위`);
   if(w>=1100){ await page.evaluate(()=>{ UI.ownView='rec'; A.go('club:owner'); }); await fit('owner-rec-'+kind); await page.evaluate(()=>{ UI.ownView='main'; }); }
   const other=await page.evaluate(()=>{
     const read=html=>{const d=document.createElement('div');d.innerHTML=html;return d.textContent.replace(/\s+/g,' ');};
     const report=[...document.querySelectorAll('.goals .goal')].find(x=>x.textContent.includes('정규시즌 순위'));
     return {report:report?.innerText.replace(/\s+/g,' ')||'',pct:parseFloat(report?.querySelector('.gauge i')?.style.width),
       status:read(teamStatusBox()),card:read(clubCard()),person:read(personSheet('own'))};
   });
   for(const name of ['card','status','person']){
     if(!other[name].includes('목표'+(name==='person'?': ':' ')+st.goal))bad(`${w} ${mode} ${kind} ${name} lacks goal ${st.goal}`);
     else good(`${w} ${mode} ${kind} ${name} ${st.goal}`);
   }
   if(touch){
     const pct=Math.min(100,(size+1-st.cur)/(size+1-(kind==='lg'?3:4))*100);
     if(!other.report.includes('목표 '+st.goal+' 이내')||!other.report.includes('현재 '+st.cur+'위')||!(Math.abs(other.pct-pct)<.01))
       bad(`${w} ${mode} ${kind} monthly report "${other.report}", ${other.pct}% want ${st.goal} and ${pct}%`);
     else good(`${w} ${mode} ${kind} monthly report ${other.report}, ${other.pct}%`);
   }else{
     // Fans is an inner desktop tab. "club" alone keeps the previous owner subtab.
     await page.evaluate(()=>{ A.go('club:info'); A.itab('clubppl:pr'); }); await fit('club-pr-'+kind);
     const cell=await page.evaluate(()=>{ const f=[...document.querySelectorAll('.fx-prs .fx-facts > *')].find(x=>x.textContent.includes('목표 순위')); return f?f.innerText.replace(/\s+/g,' '):''; });
     cell.includes(st.goal+' 이내')&&cell.includes('지금 '+st.cur+'위')?good(`${w} ${mode} ${kind} club 목표 순위: ${cell}`):bad(`${w} ${mode} ${kind} club 목표 순위 "${cell}" want "${st.goal} 이내 · 지금 ${st.cur}위"`);
   }
   /* inbox block (rendered by ibdPR): same text */
   const ib=await page.evaluate(()=>{ const d=document.createElement('div'); d.innerHTML=ibdPR(true); return d.innerText.replace(/\s+/g,' '); });
   ib.includes(st.goal+' 이내')&&ib.includes('지금 '+st.cur+'위')?good(`${w} ${mode} ${kind} inbox 목표 순위 ok`):bad(`${w} ${mode} ${kind} inbox "${ib.slice(0,160)}"`);
  }
  /* goal talk buttons (preseason only): the lowest rank offered is the engine limit */
  const talk=await page.evaluate(()=>{ const g=G.goals, keep={pre:g.pre,talk:g.talk,rank:g.rank}, per=period; g.pre=true; delete g.talk; g.rank=goalDownMax(g)-1; const d0=G.day; G.day=G.cal.open-3; let html=''; try{ html=period()==='pre'?ownerDash():''; }catch(e){ html='ERR '+e.message; } G.day=d0; Object.assign(g,keep); if(keep.talk==null)delete g.talk; if(!keep.pre)delete g.pre; const d=document.createElement('div'); d.innerHTML=html; const b=d.querySelector('[data-a="goalTalk"][data-v="down"]'); return {err:html.startsWith('ERR')?html:'',txt:b?b.textContent:'',dis:b?b.disabled:null,max:goalDownMax(g),skip:!html}; });
  if(talk.err)bad(`${w} ${mode} goal talk: ${talk.err}`); else if(talk.skip)bad(`${w} ${mode} goal talk: expected preseason negotiation`); else talk.txt.startsWith(talk.max+'위')&&talk.dis===false?good(`${w} ${mode} goal talk: "${talk.txt}" (limit ${talk.max})`):bad(`${w} ${mode} goal talk button "${talk.txt}" disabled ${talk.dis}, limit ${talk.max}`);
  /* sponsor terms wording */
  await page.evaluate(()=>{ A.go('club:spon'); }); const sp=await fit('sponsor');
  const terms=await page.evaluate(()=>{ const all=G.spon?.c||{},k=Object.keys(all).find(k=>all[k]?.ps)||Object.keys(all)[0],c=all[k]?.ps?all[k]:{...all[k],amt:1000,ps:100,y0:G.year,until:G.year+1}; const d=document.createElement('div'); d.innerHTML=sponTerms(c,k,G.year); return d.innerText; });
  if(!terms)bad(`${w} ${mode} sponsor: missing postseason bonus text`); else (mode==='single'?terms.includes('정규시즌 5위 안에 들면'):terms.includes('가을야구에 진출하면')&&!terms.includes('5위 안'))?good(`${w} ${mode} sponsor terms wording`):bad(`${w} ${mode} sponsor terms "${terms.slice(0,120)}"`);
  errors.length?bad(`${w} ${mode} page errors: ${errors.slice(0,3).join(' | ')}`):good(`${w} ${mode} no page errors`);
  await ctx.close(); srv.close&&srv.close();
 }
 await browser.close();
 console.log(fails?`FAIL ${fails}`:'PASS two-league owner UI'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
