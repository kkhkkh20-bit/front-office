/* 12-16 two-league plan stage 6 (records and careers): browser checks at 1366x768 and 390x844.
   World: 8+8 split league, the climax postseason played to the end and the season settled by the real day loop (archive with league membership,
   manager and GM records), plus one fabricated single-league season before it. Screens: league > 역사 (지난 시즌, 구단 역대, 우승팀, 포스트시즌 기록,
   시상·올스타 역대, 역대 감독, 우승 트로피, 리그 연감), club page.
   Checks: league names / league ranks / climax series names show, no "undefined"; PC: no page scroll; 390: no horizontal overflow; no page errors.
   SHOTS=<dir> writes screenshots. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
let fails=0;const bad=m=>{fails++;console.error('FAIL '+m);},good=m=>console.log('ok   '+m);
const SHOTS=process.env.SHOTS||'';
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'lg2-rec-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [w,h] of [[1366,768],[390,844]]){
  const touch=w<768,ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,deviceScaleFactor:SHOTS?2:1}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  let srv;for(let k=0;k<30;k++){srv=await startHtmlServer(file);try{await page.goto(srv.url);break;}catch(e){if(!/UNSAFE_PORT/.test(String(e)))throw e;srv.close&&srv.close();}}
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const info=await page.evaluate(()=>{ DEMO.on=false; newGame(6); fdStart(); fdAdvance(false); let n=0; while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true); hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false;
    G.day=KD(11,20); for(let k=10;k<16;k++){ const c=popExpPick(true); expPropose(c); const E=G.exp; E.stage='approved'; E.ay=G.year; E.userGm=false; expDraft(); }
    lg2St().on=true; G.lg2.from=G.year; lg2Assign(); for(const t of G.teams){ if(t.born>G.year)t.born=G.year; } G.cal=buildCalendar(G.year);
    /* the user's club 3rd in its league but 8th overall: a climax seed outside the overall top 5 */
    const lgU=lg2Of(G.user), L=G.teams.map(t=>t.id).filter(t=>t!==G.user&&lg2Of(t)===lgU), O=G.teams.map(t=>t.id).filter(t=>lg2Of(t)!==lgU); L.splice(2,0,G.user);
    const WA=[90,86,82,74,72,58,56,54], WB=[78,70,66,64,52,50,48,46]; L.forEach((t,i)=>{ G.sea.rec[t]={w:WB[i],l:144-WB[i],t:0}; }); O.forEach((t,i)=>{ G.sea.rec[t]={w:WA[i],l:144-WA[i],t:0}; });
    G.sea.tl=G.teams.map(()=>[]); G.ps=null; G.day=G.cal.end+1; const y=G.year;
    const st=standingsNow().map(o=>({tid:o.tid,w:o.w,l:o.l,t:o.t||0}));
    G.history=[{y:y-1,order:st.map(o=>({...o})),champ:st[1].tid,runner:st[0].tid,ps:{y:y-1,wc:[st[3].tid,st[4].tid,1,0],spo:[st[2].tid,st[3].tid,3,1],po:[st[1].tid,st[2].tid,3,1],ks:[st[1].tid,st[0].tid,4,2]}}];
    try{ psLg2Start(st); }catch(e){ return {err:'start '+String(e&&e.stack||e).slice(0,300)}; }
    let k=0; while(G.ps&&!G.ps.done&&k++<80){ try{ psDay(G.day); }catch(e){ return {err:'psDay '+String(e&&e.stack||e).slice(0,300)}; } G.day++; }
    k=0; while(!(G.last&&G.last.y===y)&&k++<40){ G.stops=[]; G.live=null; G.res=null; try{ advance('day'); }catch(e){ return {err:'advance '+String(e&&e.stack||e).slice(0,300)}; } }
    G.stops=[]; G.live=null; G.res=null; save(); render(); const hh=G.history.find(x=>x.y===y), mc=(G.myC&&G.myC.seas||[]).find(s=>s.y===y);
    return {n:G.teams.length,split:lg2Split(),settled:!!hh,L:!!(hh&&hh.ps&&hh.ps.L),champ:G.last&&G.last.ps&&G.last.ps.champ,myc:mc||null,mvp:Object.keys(((G.psMvp||{})[y]||{}).s||{}),ser:Object.keys((G.psSer||{})[y]||{})}; });
  if(info.err||!info.split||!info.settled){ bad(`${w}: setup ${JSON.stringify(info)}`); await ctx.close(); srv.close&&srv.close(); continue; }
  good(`${w}: ${info.n} clubs settled, archive league map ${info.L}, GM row ${JSON.stringify(info.myc)}, series MVP ${info.mvp.join(',')}, series records ${info.ser.join(',')}`);
  if(!info.L)bad(`${w}: archive lacks league membership`); if(!info.myc||info.myc.lr!==3||info.myc.ps!==1)bad(`${w}: GM season row ${JSON.stringify(info.myc)}`);
  if(!['cs1','cs1b','cs2','cs2b'].every(k=>info.mvp.includes(k)))bad(`${w}: climax series MVP missing ${info.mvp}`);
  const fit=async tag=>{ await page.waitForTimeout(250); const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,t:document.body.innerText}));
   if(m.sw>m.cw+1)bad(`${w} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); else good(`${w} ${tag}: no horizontal overflow`);
   if(w>=1100){ if(m.sh>m.ch+1)bad(`${w} ${tag}: page scroll ${m.sh}>${m.ch}`); else good(`${w} ${tag}: no page scroll`); }
   if(/undefined|NaN위/.test(m.t))bad(`${w} ${tag}: undefined/NaN in text`);
   if(SHOTS){ fs.mkdirSync(SHOTS,{recursive:true}); await page.screenshot({path:path.join(SHOTS,`rec-${w}-${tag}.png`)}); } return m.t.replace(/\s+/g,' '); };
  const W=await page.evaluate(()=>{ const y=G.last.y; return {y,lg:lg2Name(lg2Of(G.user)).replace(/\s*리그$/,''),cs:psRoundName('cs2',y),csb:psRoundName('cs2b',y),lgN:[lg2Name(0),lg2Name(1)]}; });
  const tab=async(v,tag,need)=>{ await page.evaluate(v=>{ A.go('league:hist'); A.itab('histv:'+v); },v); const t=await fit(tag); for(const s of need)(t.includes(s)?good:bad)(`${w} ${tag}: ${t.includes(s)?'shows':'lacks'} "${s}"`); return t; };
  await tab('sum','hist-sum',fmOnW(w)?[W.lg+' 3위']:[]);
  await tab('teams','hist-teams',[]);
  await tab('champs','hist-champs',[]);
  await tab('psrec','hist-psrec',[W.cs,W.csb]);
  await tab('awhist','hist-awhist',[]);
  await tab('mgrs','hist-mgrs',[]);
  await tab('tro','hist-trophy',[]);
  await tab('book','hist-book',[W.lgN[0]+' 1위',W.lgN[1]+' 1위']);
  await page.evaluate(()=>A.go('club')); await fit('club');
  if(errors.length)bad(`${w}: page errors ${errors.slice(0,3).join(' | ')}`); else good(`${w}: no page errors`);
  await ctx.close(); srv.close&&srv.close();
 }
 await browser.close();
 console.log(fails?`${fails} failures`:'all ok'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
function fmOnW(w){ return w>=1100; }
