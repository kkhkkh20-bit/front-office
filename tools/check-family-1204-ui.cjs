/* owner 12-04 family ties: the son's card says "○○○의 아들" (link to the father), the father's card lists "아들 ○○○ · 학교/구단",
   and the drafted son's 상황판 lists the father first among 좋아하는 인물. 1366x768 and 390x844: no page scroll on PC, no horizontal
   overflow on mobile. Screenshots go to FAM_1204_SHOTS (optional). */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),{build}=require('./build.cjs'),{chromium}=require(root+'/tools/node_modules/playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const SHOTS=process.env.FAM_1204_SHOTS||'';
const FIXTURE=`(()=>{ localStorage.clear(); DEMO.on=false; withRng(1204,()=>{ _achMem=achMetaFix(null); _achChamp0={}; buildWorld({lite:true}); claimTeam(6); hireMgr(G.mmarket[0].id,3); });
  G.tut={done:true,step:99}; G.medSet=true; UI.title=false; G.day=KD(1,20); G.evs=[]; G.stops=[];
  const o=G.ob.find(o=>/^[가-힣]{3}$/.test(o.name)); const k=famObKey(o), sur=o.name[0];
  const kid=G.draftClass.map(id=>G.players[id]).find(q=>q&&q.prospect&&!q.foreign); kid.name=sur+'지환'; kid.fam={k,rel:'father'};
  const pro=playersOf(G.user).find(q=>!q.foreign&&!q.prospect&&q.age<=24); pro.name=sur+'지훈'; pro.fam={k,rel:'father'}; G.famN=(G.famN||0)+1; G.famY=G.year;
  return {oid:o.id,oname:o.name,kid:kid.id,kname:kid.name,school:kid.school,pro:pro.id,pname:pro.name}; })()`;
(async()=>{ const built=build({write:false}), dir=fs.mkdtempSync(path.join(os.tmpdir(),'fam-1204-')), file=path.join(dir,'index.html'); fs.writeFileSync(file,built.html);
  const server=await startHtmlServer(file); let b, n=0; const check=(v,m)=>{ assert.ok(v,m); n++; console.log('PASS '+m); };
  try{ b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){ const ctx=await b.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390}), p=await ctx.newPage(), errors=[]; p.on('pageerror',e=>errors.push(e.message)); p.setDefaultTimeout(15000);
      await p.route('https://**/*',r=>r.abort()); await p.goto(server.url); await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0); await p.waitForFunction(()=>typeof newGame==='function');
      const fx=await p.evaluate(FIXTURE); check(fx.kid&&fx.pro,width+': 준비');
      const txt=()=>p.evaluate(()=>{ const s=document.querySelector('#sheet'); return s?s.innerText:''; });
      const noOver=async w=>check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),w+': 가로 넘침 없음');
      const noScroll=async w=>{ if(width>=1366)check(await p.evaluate(()=>document.scrollingElement.scrollHeight<=innerHeight+2),w+': PC 페이지 세로 스크롤 없음'); };
      /* son (draft prospect) */
      await p.evaluate(id=>{ closeSheets(); A.go('roster:list'); A.player(id); },fx.kid); await p.waitForFunction(()=>UI.sheet!=null);
      check((await txt()).includes(fx.oname+'의 아들'),width+': 아들 카드에 "아버지 이름의 아들"');
      check(await p.locator('#sheet .fam-tag button.lnk').first().isVisible(),width+': 아버지 이름이 링크');
      await noOver(width+' 아들 카드'); await noScroll(width+' 아들 카드');
      if(SHOTS)await p.screenshot({path:path.join(SHOTS,'fam1204-son-'+width+'.png')});
      /* drafted son on our club: 상황판 좋아하는 인물 */
      await p.evaluate(id=>{ closeSheets(); A.player(id); A.ptab('abil'); },fx.pro); await p.waitForFunction(()=>UI.sheet!=null);
      check((await txt()).includes(fx.oname+'의 아들'),width+': 프로 아들 머리글에 아버지'); await noOver(width+' 프로 아들 능력'); await noScroll(width+' 프로 아들 능력');
      if(SHOTS)await p.screenshot({path:path.join(SHOTS,'fam1204-son-pro-head-'+width+'.png')});
      await p.evaluate(()=>A.ptab('sit')); const t2=await txt(); check(/좋아하는 인물[\s\S]*?아버지/.test(t2),width+': 좋아하는 인물에 아버지');
      await noOver(width+' 프로 아들 상황판'); await noScroll(width+' 프로 아들 상황판');
      if(SHOTS)await p.screenshot({path:path.join(SHOTS,'fam1204-son-pro-'+width+'.png')});
      /* father's card: click the link on the son's card */
      await p.evaluate(id=>{ closeSheets(); A.player(id); },fx.kid); await p.locator('#sheet .fam-tag button.lnk').first().click(); await p.waitForFunction(()=>UI.person!=null);
      const t3=await txt(); check(t3.includes('아들 '+fx.kname)&&t3.includes(fx.school),width+': 아버지 카드에 아들·학교'); check(t3.includes('아들 '+fx.pname),width+': 아버지 카드에 프로 아들');
      await noOver(width+' 아버지 카드'); await noScroll(width+' 아버지 카드');
      if(SHOTS)await p.screenshot({path:path.join(SHOTS,'fam1204-father-'+width+'.png')});
      check(!errors.length,width+': 페이지 오류 없음 '+errors.join(' | '));
      await ctx.close(); }
    console.log('가족 12-04 화면 점검 '+n+'개 통과');
  } finally{ if(b)await b.close(); await server.close(); } })().catch(e=>{ console.error(e); process.exit(1); });
