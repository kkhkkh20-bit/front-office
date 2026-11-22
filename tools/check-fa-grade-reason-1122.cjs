/* Compensation grades must explain their recorded basis without changing the engine. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.resolve(__dirname,'..'),out=process.env.FAGRADE_OUT||path.join(root,'artifacts/fa-grade-reason-1122');fs.mkdirSync(out,{recursive:true});
const checks=[];function check(name,ok,data){checks.push({name,ok:!!ok,data});console.log((ok?'PASS ':'FAIL ')+name+' '+JSON.stringify(data));}
(async()=>{const server=await startHtmlServer(path.join(root,'index.html'));let browser;try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath())});
 for(const width of [1366,390]){const ctx=await browser.newContext({viewport:{width,height:width===390?844:768}}),page=await ctx.newPage();await page.route('https://**/*',r=>r.abort());await page.addInitScript(()=>{const original=Math.random;let calls=0;Math.random=()=>{calls++;return original();};window.gradeRngCalls=()=>calls;});await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&UI.title===true);
  const unit=await page.evaluate(()=>{withRng(1122,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.day=KD(11,1);G.comp=[];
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
  if(unit.info.length){const chip=page.locator('[data-fa-grade]').filter({hasText:'재FA'}).first();
   const badge=await chip.evaluate(el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect();return {border:Math.max(...['Top','Right','Bottom','Left'].map(k=>parseFloat(s['border'+k+'Width']))),height:r.height,tag:el.tagName,tab:el.tabIndex,label:el.getAttribute('aria-label')};});
   check(width+' grade badge has no native button frame and remains compact',badge.border===0&&badge.height<=32,badge);
   check(width+' compact grade control remains accessible',badge.tag==='BUTTON'&&badge.tab>=0&&!!badge.label);
   check(width+' grade reason stays plain text beside its badge',await chip.locator('.fa-grade-label').evaluate(el=>{const s=getComputedStyle(el);return parseFloat(s.borderTopWidth)===0&&parseFloat(s.paddingLeft)===0&&s.backgroundColor==='rgba(0, 0, 0, 0)';}));
   await page.screenshot({path:path.join(out,'grades-clean-'+width+'.png')});
   await chip.click();check(width+' touch/click opens reason without starting negotiation',await page.evaluate(()=>document.body.textContent.includes('두 번째 FA')&&UI.faSel==null));await page.keyboard.press('Escape');
   await page.evaluate(()=>{UI.faPos='gA';render();});check(width+' A filter keeps its real membership',await page.evaluate(()=>{const ids=faListIds();return ids.includes(gradeIds.low)&&!ids.includes(gradeIds.high)&&!ids.includes(gradeIds.middle);}));
   await page.evaluate(()=>{UI.faPos='gB';render();});check(width+' B filter keeps its real membership',await page.evaluate(()=>{const ids=faListIds();return ids.includes(gradeIds.high)&&ids.includes(gradeIds.middle)&&!ids.includes(gradeIds.low);}));
   check(width+' no document overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+2)));await page.screenshot({path:path.join(out,'grades-'+width+'.png')});}
  await ctx.close();
 }
}finally{await browser?.close();await server.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(checks,null,2));}assert.ok(checks.every(x=>x.ok));console.log('FA grade reason checks passed: '+checks.length);
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
