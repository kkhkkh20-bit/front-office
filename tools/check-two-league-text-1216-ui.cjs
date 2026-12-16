/* 12-16 two-league plan stage 7 (wording and division awards): browser checks at 1366x768 and 390x844.
   World: 20 clubs in two 10-club leagues with divisions (10+10), mid-season. Screens: league standings (division tables, wildcard games behind),
   league > 역사 > 시상 (one award race per league), then the season's awards made and announced: the ceremony sheet (both leagues' stages and winners),
   시상 역대 and the season summary card text.
   Checks: both league names show, no "undefined"/"리그 리그"; PC: no page scroll; 390: no horizontal overflow; no page errors.
   SHOTS=<dir> writes screenshots. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
let fails=0;const bad=m=>{fails++;console.error('FAIL '+m);},good=m=>console.log('ok   '+m);
const SHOTS=process.env.SHOTS||'';
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'lg2-txt-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [w,h] of [[1366,768],[390,844]]){
  const touch=w<768,ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,deviceScaleFactor:SHOTS?2:1}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  let srv;for(let k=0;k<30;k++){srv=await startHtmlServer(file);try{await page.goto(srv.url);break;}catch(e){if(!/UNSAFE_PORT/.test(String(e)))throw e;srv.close&&srv.close();}}
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const info=await page.evaluate(()=>{ DEMO.on=false; newGame(6); fdStart(); fdAdvance(false); let n=0; while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true); hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false;
    const fix=()=>{ for(const t of G.teams){ if(t.born>G.year)t.born=G.year; G.sea.rec[t.id]=G.sea.rec[t.id]||{w:0,l:0,t:0}; } }, add=pair=>{ G.day=KD(11,20); const c=popExpPick(true); expPropose(c,pair?{pair:expPairOf(c,0)}:undefined); const E=G.exp; E.stage='approved'; E.ay=G.year; E.userGm=false; expDraft(); fix(); };
    for(let k=10;k<16;k++)add(false); lg2St().on=true; G.lg2.from=G.year; lg2Assign(); add(true); add(true); /* as the rule tests (LG2DV): 16 clubs split, then two paired foundings bring the 10+10 divisions */
    G.cal=buildCalendar(G.year); const y=G.year;
    if(!lg2DivOn(y))return {err:'no divisions '+G.teams.length};
    G.teams.forEach((t,i)=>{ G.sea.rec[t.id]={w:45+((i*7)%19),l:55-((i*7)%19),t:0}; }); G.sea.tl=G.teams.map(()=>[]); G.day=G.cal.open+80;
    const bat=(tid,hr)=>{ const p=domestic(tid).find(p=>!p.isP); Object.assign(lineFor(p,y,tid,'1군'),{g:100,pa:430,ab:370,h:130,hr,d:25,tr:2,rbi:95,bb:55,so:70}); return p; };
    for(const i of [0,1]){ const T=G.teams.filter(t=>lg2Of(t.id)===i).map(t=>t.id); [44,33,27].forEach((hr,j)=>bat(T[j],hr-i*3)); }
    G.stops=[]; G.live=null; G.res=null; save(); render(); return {n:G.teams.length,y,lg:[lg2Name(0),lg2Name(1)],me:lg2Of(G.user)}; });
  if(info.err){ bad(`${w}: setup ${JSON.stringify(info)}`); await ctx.close(); srv.close&&srv.close(); continue; }
  good(`${w}: ${info.n} clubs, division season ${info.y}`);
  const fit=async tag=>{ await page.waitForTimeout(250); const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,t:document.body.innerText}));
   if(m.sw>m.cw+1)bad(`${w} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); else good(`${w} ${tag}: no horizontal overflow`);
   if(w>=1100){ if(m.sh>m.ch+1)bad(`${w} ${tag}: page scroll ${m.sh}>${m.ch}`); else good(`${w} ${tag}: no page scroll`); }
   if(/undefined|NaN|리그 리그/.test(m.t))bad(`${w} ${tag}: undefined/NaN/doubled 리그 in text`);
   if(SHOTS){ fs.mkdirSync(SHOTS,{recursive:true}); await page.screenshot({path:path.join(SHOTS,`txt-${w}-${tag}.png`)}); } return m.t.replace(/\s+/g,' '); };
  const need=(t,tag,L)=>{ for(const s of L)(t.includes(s)?good:bad)(`${w} ${tag}: ${t.includes(s)?'shows':'lacks'} "${s}"`); };
  await page.evaluate(()=>{ A.go('league:stand'); A.itab('stand:tbl'); }); need(await fit('stand'),'stand',[info.lg[0]+' 순위',info.lg[1]+' 순위','와일드카드','경기 차']);
  /* stage 8: futures tables use 퓨처스 북부/남부 in split seasons */
  if(await page.evaluate(()=>{ if(!G.fl&&typeof flInit==='function')withRng(rngHash('ui8fl'),()=>flInit()); if(G.fl&&!G.fl.games.length){ const N=G.fl.div.N; G.fl.games.push({d:G.day,h:N[0],a:N[1],r:0,hs:3,as:2,inn:9,w:null,l:null,sv:null,hr:[]}); } return !!G.fl; })){ await page.evaluate(()=>{ A.go('league:stand'); A.itab('stand:fut'); }); need(await fit('fut'),'fut',['퓨처스 북부','퓨처스 남부']); } else good(`${w}: no futures season yet (fut skipped)`);
  await page.evaluate(y=>A.awOpen(String(y)),info.y); need(await fit('race'),'race',[info.lg[0]+' 시상 레이스',info.lg[1]+' 시상 레이스']);
  const aw=await page.evaluate(y=>{ G.day=KD(11,20); const A0=withRng(rngHash('ui7aw'),()=>seasonAwards(y)); (G.awards=G.awards||{})[y]=A0; awPredict('mvp',y); awPredict('gg',y); A0.pend.mvp=false; A0.pend.gg=false;
    render(); return {m0:A0.mvp&&A0.mvp.name,m1:A0.L1&&A0.L1.mvp&&A0.L1.mvp.name,st:cerStages(A0,'mvp').map(s=>s[0]),gs:cerStages(A0,'gg').length}; },info.y);
  good(`${w}: ceremony stages ${aw.st.join(',')} · GG stages ${aw.gs}`); if(!aw.st.includes(info.lg[0]+' MVP')||!aw.st.includes(info.lg[1]+' MVP')||!aw.m0||!aw.m1)bad(`${w}: award setup ${JSON.stringify(aw)}`);
  await page.evaluate(y=>A.cerOpen(y+':mvp'),info.y); need(await fit('cer-mvp'),'cer-mvp',[info.lg[0]+' MVP']);
  await page.evaluate(()=>A.cerAll()); need(await fit('cer-mvp-end'),'cer-mvp-end',[aw.m0,aw.m1,info.lg[1]+' MVP']);
  await page.evaluate(()=>closeSheets()); await page.evaluate(y=>A.cerOpen(y+':gg'),info.y); await page.evaluate(()=>A.cerAll()); need(await fit('cer-gg-end'),'cer-gg-end',[info.lg[0]+' 골든글러브',info.lg[1]+' 골든글러브']);
  await page.evaluate(()=>closeSheets()); await page.evaluate(y=>A.awOpen(String(y)),info.y); need(await fit('award-board'),'award-board',[aw.m0,aw.m1]);
  await page.evaluate(()=>{ A.go('league:hist'); A.itab('histv:awhist'); }); need(await fit('awhist'),'awhist',[info.lg[1]+' MVP',aw.m1]);
  if(errors.length)bad(`${w}: page errors ${errors.slice(0,3).join(' | ')}`); else good(`${w}: no page errors`);
  await ctx.close(); srv.close&&srv.close();
 }
 await browser.close();
 console.log(fails?`${fails} failures`:'all ok'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
