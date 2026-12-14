/* Compensation grades must explain their recorded basis without changing the engine. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.resolve(__dirname,'..'),out=process.env.FAGRADE_OUT||path.join(root,'artifacts/fa-grade-reason-1122');fs.mkdirSync(out,{recursive:true});
const checks=[];function check(name,ok,data){checks.push({name,ok:!!ok,data});console.log((ok?'PASS ':'FAIL ')+name+' '+JSON.stringify(data));}
async function playerCategories(page,width){
 const tabs=async label=>{
  const values=await page.locator('#sheet [data-a="ptab"]').evaluateAll(es=>es.map(e=>e.dataset.v));
  check(width+' '+label+' starts with ability and has no summary',values[0]==='abil'&&!values.includes('sum')&&await page.evaluate(()=>UI.ptab==='abil'));
  check(width+' '+label+' contains visible information',await page.locator('#sheet .psh').isVisible()&&(await page.locator('#sheet .psh').innerText()).length>150);
 };
 // Lite worlds omit completed season lines. Use the real record constructor so the
 // wRC+/FIP navigation boundary is visible without running unrelated season simulation.
 await page.evaluate(()=>{closeSheets();for(const p of playersOf(G.user)){const h=lineFor(p,G.year,G.user,'1군');Object.assign(h,p.isP?{g:8,outs:90,bf:128,h:24,hr:3,bb:8,hbp:1,so:27,er:9}:{g:30,pa:120,ab:100,h:30,d:6,tr:1,hr:5,bb:16,hbp:2,so:22,r:18,rbi:20,sb:2,cs:1,sf:2});}UI.trimHidden=true;UI.rscope='all';UI.seg='bat';UI.rlayout='table';UI.rpos={bat:'all',pit:'all'};A.go('roster:list');});
 await page.locator('main.content .roster-list tr[data-a="player"]:visible').first().locator('.rtc-name').click();await tabs('own professional');
 const rank=page.locator('#sheet [data-a="recGo"][data-v="bat:wrc"]:visible').first();
 check(width+' compact ability statistics retain wRC+ rank link',await rank.count()===1);await rank.click();
 check(width+' wRC+ native link opens wRC+ instead of WAR',await page.evaluate(()=>UI.tab==='league'&&curSub('league')==='rec'&&UI.lrec==='bat'&&UI.ls.bat.k==='wrc'));
 await page.evaluate(()=>{closeSheets();UI.seg='pit';A.go('roster:list');});
 await page.locator('main.content .roster-list tr[data-a="player"]:visible').first().locator('.rtc-name').click();
 const fip=page.locator('#sheet .pf-fm-stats>div,#sheet .pf-season-grid>div').filter({has:page.locator('span').filter({hasText:/^FIP$/})});
 check(width+' FIP remains informational without a league-rank action',await fip.count()>0&&await fip.evaluateAll(es=>es.every(e=>!e.hasAttribute('data-a'))));
 check(width+' own pitcher retains unique load explanation',(await page.locator('#sheet .pf-state').innerText()).includes(await page.evaluate(()=>loadText(G.players[UI.sheet]))));
 await page.evaluate(()=>{closeSheets();UI.it={...(UI.it||{}),fview:'market'};UI.ff={t:'yb',r:'all',s:'rk'};if(!(G.fmarket||[]).some(id=>G.players[id]&&G.players[id].foreign==='용병'))withRng(11243901,()=>{const p=newForeign('용병',{market:true});G.fmarket.push(p.id);});A.go('transfer:foreign');});
 const foreign=page.locator('main.content [data-a="player"]:visible').first(),fid=+(await foreign.getAttribute('data-v'));
 check(width+' foreign opens from the real candidate list',await page.evaluate(id=>!!G.players[id].foreign&&G.players[id].team==null,fid));await foreign.click();await tabs('foreign candidate');
 const masked=await page.evaluate(()=>{const p=G.players[UI.sheet],r=scoutReport(p),f=fScout(p,r);return {exact:r.exact,mid:f.mid,lo:f.lo,hi:f.hi};});
 const current=await page.locator('#sheet .pf-current-score').innerText();
 check(width+' foreign rating retains the existing scouted range',!masked.exact&&(masked.mid==null?/[?미확인]/.test(current):current.replace(/\s/g,'').includes(masked.lo+'~'+masked.hi)),{masked,current});
 await page.locator('#sheet [data-a="negOpen"][data-v="fm:'+fid+'"]:visible').first().click();
 check(width+' foreign negotiation remains reachable',await page.locator('#sheet .negw').isVisible()&&await page.evaluate(id=>UI.negWin.k==='fm'&&UI.negWin.id===id,fid));
 await page.locator('#sheet .negw [data-a="negClose"]:visible').first().click();await page.screenshot({path:path.join(out,'foreign-ability-'+width+'.png')});
 await page.evaluate(()=>{closeSheets();if(!(G.draftClass||[]).length)withRng(11243902,()=>makeDraftClass());UI.df={pos:'all',typ:'all',reg:'all',star:false,sort:'rk',seg:'board',more:20};UI.drv=null;UI.dview='table';A.go('transfer:draft');});
 const amateur=page.locator('main.content [data-a="player"]:visible').first(),aid=+(await amateur.getAttribute('data-v'));await amateur.click();await tabs('amateur candidate');
 // 12-05: single .kbar estimate → scout range on the photo card and school years on 기록.
 const am=await page.evaluate(()=>{
   const p=G.players[UI.sheet],r=scoutReport(p),estimate=scoutShow(p,r).cur;
   return {id:p.id,prospect:!!p.prospect,exact:r.exact,current:estimate?String(estimate.mid)+(estimate.lo==null?'':estimate.lo+'~'+estimate.hi):'?',
     phone:estimate==null?'미확인':estimate.lo==null?String(estimate.mid):estimate.lo+'~'+estimate.hi,
     school:p.school,years:(p.amY||[]).length,following:amFollowing(G.user,p.id)};
 });
 // On phones the visible estimate is in the shared header. The desktop photo card also shows its midpoint.
 const phone=width<1100;
 const score=page.locator(phone?'#sheet .pf-masthead .pf-contract-head>span:first-child>b':'#sheet .am-fmcard .pf-current-score');
 const shown=await score.textContent(),expected=phone?am.phone:am.current;
 check(width+' amateur ability keeps its masked scouting estimate',am.prospect&&!am.exact&&await score.isVisible()&&shown===expected,{shown,expected});
 const amText=await page.locator('#sheet .psh').innerText();
 // Desktop moves the active tab strip into the shared navigation.
 const amTab=k=>page.locator('[data-a="ptab"][data-v="'+k+'"]:visible').first();
 await amTab('rec').click();
 const records=page.locator('#sheet .am-rec');
 check(width+' school and school-year records survive summary removal',amText.includes(am.school)&&await records.isVisible()&&(await records.innerText()).includes('학년별 기록')&&await records.locator('table tbody tr').count()>=Math.min(am.years,3));
 await amTab('abil').click();
 await page.locator('#sheet [data-a="star"][data-v="'+aid+'"]:visible').first().click();check(width+' amateur interest action remains functional',await page.evaluate(({id,old})=>amFollowing(G.user,id)!==old,{id:aid,old:am.following}));
 await page.screenshot({path:path.join(out,'amateur-ability-'+width+'.png')});
 // Founding drafts require the real new-game historical records and waiting flow.
 await page.evaluate(()=>{closeSheets();withRng(11243903,()=>newGame(6));G.tut={done:true,step:99};G.medSet=true;UI.title=false;fdWelcome();G.fdOrd=[G.user,...G.teams.filter(t=>t.id!==G.user).map(t=>t.id)];A.go('home');});
 await page.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=400);await page.locator('main.content [data-a="fdBegin"]:visible').first().click();
 const started=await page.evaluate(()=>({waiting:!!G.fdWait,pool:G.fd?.pool?.length||0,open:G.fd?.open,done:G.fd?.done}));check(width+' native founding begin opens candidate preview',!started.waiting&&started.pool>0&&started.open===false&&!started.done,started);
 await page.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=400);await page.locator('[data-a="fdOpen"]:visible').first().click();
 const did=await page.locator('main.content .fdnm[data-a="player"]:visible').evaluateAll(es=>es.map(e=>+e.dataset.v).find(id=>{const p=G.players[id];return p.fdPool&&!p.isP&&(p.hist||[]).some(h=>h.lvl==='1군'&&h.pa>=100);}));assert.ok(did,'real founding batter has public professional records');
 const founding=page.locator('main.content .fdnm[data-a="player"][data-v="'+did+'"]:visible').first();await founding.click();await tabs('founding candidate');
 const season=await page.evaluate(()=>{const h=curLine(G.players[UI.sheet]);return {year:h.y,wrc:String(wrcPlus(h,h.y)??'-')};});
 const wrc=page.locator('#sheet .pf-candidate-season [data-a="recGo"][data-v="bat:wrc"]');check(width+' founding ability retains actual public wRC+ and its season',await wrc.count()===1&&(await wrc.locator('b').innerText())===season.wrc&&(await page.locator('#sheet .pf-candidate-season h3').innerText()).includes(String(season.year)),season);
 const fd=await page.evaluate(()=>{const p=G.players[UI.sheet];return {pool:!!p.fdPool,team:p.team,expected:fdScoutTools(p).L.map(t=>String(dv(t.raw))),star:(G.shortlist||[]).includes(p.id)};});
 check(width+' founding ability keeps scouted tools rather than true ratings',fd.pool&&fd.team==null&&JSON.stringify(await page.locator('#sheet .fdop .fdtv').allInnerTexts())===JSON.stringify(fd.expected));
 check(width+' founding draft choice remains enabled',await page.locator('#sheet [data-a="fdPick"][data-v="'+did+'"]:visible').count()===1&&await page.locator('#sheet [data-a="fdPick"][data-v="'+did+'"]:visible').isEnabled());
 await page.locator('#sheet [data-a="star"][data-v="'+did+'"]:visible').first().click();check(width+' founding interest action remains functional',await page.evaluate(({id,old})=>(G.shortlist||[]).includes(id)!==old,{id:did,old:fd.star}));
 await page.screenshot({path:path.join(out,'founding-ability-'+width+'.png')});
 check(width+' all profile types avoid viewport overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+2)));
}
(async()=>{const server=await startHtmlServer(path.join(root,'index.html'));let browser;try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath())});
 for(const width of (process.env.FAGRADE_WIDTHS?process.env.FAGRADE_WIDTHS.split(",").map(Number):[1366,390,320])){const ctx=await browser.newContext({viewport:{width,height:width<600?844:768},isMobile:width<600,hasTouch:width<600}),page=await ctx.newPage();const pageErrors=[];page.on('pageerror',e=>{pageErrors.push(e.message);console.error('PAGEERROR',e.message);});await page.route('https://**/*',r=>r.abort());await page.addInitScript(()=>{const original=Math.random;let calls=0;Math.random=()=>{calls++;return original();};window.gradeRngCalls=()=>calls;});await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&UI.title===true);
  const unit=await page.evaluate(()=>{withRng(1122,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.day=KD(11,1);G.comp=[];const sc=G.scouts[0];if(sc){sc.role='pro';sc.region=teamScoutReg(1);sc.skill=5;}
   const make=(name,sal,prior)=>{const p=newPlayer({age:28,isP:false,pos:'3B',base:55,pot:65,team:1});Object.assign(p,{name,sal,salH:[{y:2024,s:sal},{y:2025,s:sal},{y:2026,s:sal}],faN:prior,faPrevGrade:'A'});return p;};
   const high=make('고액재FA',2245,1),low=make('첫FA투수',650,0),middle=make('첫FAB',575,0),others=Array.from({length:31},(_,i)=>{const p=make('비교선수'+i,600,0);p.team=i%10;return p;});
   high.lastFA=2022;G.startY=2026;const pool=[high,low,middle,...others];for(const p of [high,low,middle]){p.faGrade=faGradeOf(p,pool);p.faFrom=p.team;p.team=null;p.faPrevSal=p.sal;p.ask={annual:p.sal*1.2,years:4};p.ask0=p.ask.annual;}
   G.fa={pool:[high.id,low.id,middle.id],offers:{},ai:{},open:true,openDay:G.day+5,closed:false,results:[],cap:3,outN:{},y0:G.year};UI.faPos='all';UI.faQ='';UI.faSel=null;UI.it={};window.gradeIds={high:high.id,low:low.id,middle:middle.id};window.faListIds=()=>{const root=document.querySelector('.tf-fa')||[...document.querySelectorAll('section.card')].find(e=>e.querySelector('h2')?.textContent.startsWith('전체 FA'));return [...(root?.querySelectorAll('[data-fa-grade]')||[])].map(x=>+x.dataset.faGrade);};A.go('transfer:fa');render();
   const before=JSON.stringify(G),rng=gradeRngCalls();
   const html=[faCenter0(),faFM(),faBig(high)],supported=typeof faGradeInfo==='function';
   const info=supported?[high,low,middle].map(faGradeInfo):[];
   const legacy=supported?faGradeInfo({id:999999,faGrade:'B',age:28,sal:9999}):null;const exceptions=supported?[{id:1,faGrade:'C',age:35,faN:0},{id:2,faGrade:'C',age:30,faN:2},{id:3,faGrade:'C',age:30,faN:1,faPrevGrade:'C'},{id:4,faGrade:'B',age:30,lastFA:2022}].map(p=>faGradeInfo(Object.freeze(p))):[];
   return {grades:[high.faGrade,low.faGrade,middle.faGrade],html:html.map(x=>x.includes('두 번째 FA')&&x.includes('data-fa-grade')),info,legacy,exceptions,pure:before===JSON.stringify(G)&&rng===gradeRngCalls()};});
  check(width+' unchanged compensation classification',JSON.stringify(unit.grades)==='["B","A","B"]',unit.grades);
  check(width+' all list/card renderers expose grade reasons',unit.html.every(Boolean),unit.html);
  check(width+' first/repeat FA use recorded ranks',unit.info.length===3&&unit.info[0].label==='재FA'&&unit.info[0].detail.includes('두 번째 FA')&&unit.info[0].detail.includes('2022년 (게임 시작 전 설정)')&&unit.info[1].label==='첫 FA'&&unit.info[1].detail.includes('구단 1위')&&unit.info[2].detail.includes('리그 34위'),unit.info);
  check(width+' legacy saves do not invent a ranking',unit.legacy?.label==='기준 미보관'&&!unit.legacy.detail.includes('9999')&&unit.legacy.detail.includes('순위 기록이 없습니다'),unit.legacy);
  check(width+' age, repeated C and legacy FA history stay supported',unit.exceptions.length===4&&unit.exceptions[0].label==='35세 이상'&&unit.exceptions[1].label==='3번째 FA 이상'&&unit.exceptions[2].detail.includes('이전 C등급')&&unit.exceptions[3].label==='재FA',unit.exceptions);
  check(width+' rendering preserves save and RNG',unit.pure);
  if(unit.info.length){const chip=page.locator('[data-fa-grade]:visible').filter({hasText:'재FA'}).first();
   // Keep connected badge geometry and computed styles in the same browser task.
   const badgeReady=await page.waitForFunction(()=>{
    const el=[...document.querySelectorAll('[data-fa-grade]')].find(e=>{const r=e.getBoundingClientRect();return e.isConnected&&e.textContent.includes('재FA')&&r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden';});if(!el)return false;
    const s=getComputedStyle(el),r=el.getBoundingClientRect(),border=['Top','Right','Bottom','Left'].map(k=>parseFloat(s['border'+k+'Width']));if(!border.every(Number.isFinite))return false;
    const v=[r.x,r.y,r.width,r.height],prev=el._faGradeReady,same=prev&&v.every((n,i)=>Math.abs(n-prev.box[i])<.1),frames=same?prev.frames+1:1;el._faGradeReady={box:v,frames};if(frames<3)return false;
    const text=el.querySelector('.fa-grade-label'),ts=text&&getComputedStyle(text),plain=!!ts&&parseFloat(ts.borderTopWidth)===0&&parseFloat(ts.paddingLeft)===0&&ts.backgroundColor==='rgba(0, 0, 0, 0)';
    return {border:Math.max(...border),height:r.height,tag:el.tagName,tab:el.tabIndex,label:el.getAttribute('aria-label'),plain,connected:el.isConnected,frames};
   });const badge=await badgeReady.jsonValue();await badgeReady.dispose();
   check(width+' grade badge has no native button frame and remains compact',badge.border===0&&badge.height<=32,badge);
   check(width+' compact grade control remains accessible',badge.tag==='BUTTON'&&badge.tab>=0&&!!badge.label);
   check(width+' grade reason stays plain text beside its badge',badge.plain);
   await page.screenshot({path:path.join(out,'grades-clean-'+width+'.png')});
   await chip.click();check(width+' touch/click opens reason without starting negotiation',await page.evaluate(()=>document.querySelector('#tipb.on')?.textContent.includes('두 번째 FA')&&UI.faSel==null));await page.keyboard.press('Escape');
   await page.evaluate(()=>{UI.faPos='gA';render();});check(width+' A filter keeps its real membership',await page.evaluate(()=>{const ids=faListIds();return ids.includes(gradeIds.low)&&!ids.includes(gradeIds.high)&&!ids.includes(gradeIds.middle);}));
   await page.evaluate(()=>{UI.faPos='gB';render();});check(width+' B filter keeps its real membership',await page.evaluate(()=>{const ids=faListIds();return ids.includes(gradeIds.high)&&ids.includes(gradeIds.middle)&&!ids.includes(gradeIds.low);}));
   await page.evaluate(()=>{UI.faPos='all';UI.faSel=null;render();});
   const marketPlayer=page.locator('main.content [data-a="player"][data-v="'+await page.evaluate(()=>gradeIds.high)+'"]:visible').first();
   await marketPlayer.click();
   check(width+' native FA name opens ability first',await page.evaluate(()=>UI.sheet===gradeIds.high&&UI.ptab==='abil'));
   check(width+' ability includes portrait/current and detailed ratings',await page.locator('#sheet .pf-overview').isVisible()&&await page.locator('#sheet .psh .av').count()>0&&await page.locator('#sheet .pf-attribute-grid').innerText().then(t=>/\d/.test(t))&&await page.locator('#sheet .pf-core-grid').innerText().then(t=>/\d/.test(t)));
   await page.screenshot({path:path.join(out,'fa-ability-'+width+'.png')});
   const ptab=k=>page.locator('[data-a="ptab"][data-v="'+k+'"]:visible').first(),next=d=>page.locator('#sheet .detail-navigation [data-a="peopleStep"][data-v="'+d+'"]:visible');
   check(width+' redundant summary tab is absent',await page.locator('[data-a="ptab"][data-v="sum"]').count()===0);
   await page.evaluate(()=>{UI.ptab='sum';renderSheet();});check(width+' legacy summary resolves to ability',await page.evaluate(()=>UI.ptab==='abil')&&await page.locator('#sheet .pf-overview').isVisible());
   await ptab('rec').click();await page.evaluate(()=>renderSheet());check(width+' explicit records survive redraw',await page.evaluate(()=>UI.ptab==='rec')&&await page.locator('#sheet .pf-rec-season').count()===1);
   const first=await page.evaluate(()=>UI.sheet);await next(1).click();const second=await page.evaluate(()=>UI.sheet);check(width+' FA next preserves chosen records',second!==first&&await page.evaluate(()=>UI.ptab==='rec'));
   await next(-1).click();check(width+' FA previous restores player and chosen records',await page.evaluate(id=>UI.sheet===id&&UI.ptab==='rec',first));
   await ptab('abil').click();await next(1).click();check(width+' next also preserves explicit ability',await page.evaluate(id=>UI.sheet===id&&UI.ptab==='abil',second)&&await page.locator('#sheet .pf-overview').isVisible());
   // 12-12: the FA preview (.negw) → direct contract terms (.ngt). Foreign players still use .negw.
   await page.locator('[data-a="negOpen"][data-v="fa:'+second+'"]:visible').first().click();
   check(width+' FA negotiation remains available',await page.locator('#sheet .sheet.ngt').isVisible()&&await page.evaluate(id=>UI.ngt?.k==='fa'&&UI.ngt.id===id&&UI.ngt.tab==='terms',second));
   await page.keyboard.press('Escape');
   check(width+' no document overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+2)));await page.screenshot({path:path.join(out,'grades-'+width+'.png')});}
  await playerCategories(page,width);
  check(width+' profile routes avoid runtime errors',pageErrors.length===0,pageErrors);
  await ctx.close();
 }
}finally{await browser?.close();await server.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(checks,null,2));}assert.ok(checks.every(x=>x.ok));console.log('FA grade reason checks passed: '+checks.length);
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
