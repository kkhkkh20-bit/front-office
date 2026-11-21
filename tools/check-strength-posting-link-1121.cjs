/* Synthetic saves, actual UI buttons. No user saves or external site mutation. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'),out=process.env.CONFIRMED038_OUT||path.join(root,'artifacts','confirmed038');fs.mkdirSync(out,{recursive:true});
 const server=await startHtmlServer(process.env.CONFIRMED038_HTML||path.join(root,'index.html')),results=[],errors=[];let browser;
 const check=(width,name,ok,data)=>{results.push({width,name,ok:!!ok,data});console.log((ok?'PASS ':'FAIL ')+width+' '+name+' '+JSON.stringify(data));};
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const width of [1366,390]){
   const context=await browser.newContext({viewport:{width,height:width===390?844:900}}),p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.route('https://**/*',r=>r.abort());
   await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   await p.evaluate(()=>{withRng(1121,()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;G.live=null;G.res=null;UI.title=false;window.confirmedBase=JSON.stringify(G);window.confirmedReset=()=>{G=JSON.parse(confirmedBase);worldReset();uiSaveSync();UI.title=false;UI.sheet=null;UI.cfm=null;UI._clk=null;UI.sub={};UI.it={};};});
   const settledClick=async locator=>{await p.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=400);await locator.scrollIntoViewIfNeeded();await locator.click();};
   try{
    const before=await p.evaluate(()=>{confirmedReset();const L=domestic(G.user).filter(p=>!p.isP&&!p.foreign&&!p.ys);for(const p of L){delete p.mil;p.injOut=0;p.pos='1B';setOvr(p,30);}const q=L[0];setOvr(q,79);window.confirmedPid=q.id;A.go('league:stand');A.itab('stand:map');return {pid:q.id,value:dv(allStrength()[G.user]['1B']),day:G.day};});
    const mapValue=()=>p.evaluate(()=>{const H=[...document.querySelectorAll('.pmap th')].map(x=>x.textContent),row=document.querySelector('.pmap tr.me');return row?.children[H.indexOf(POSS['1B'])]?.textContent.trim();});
    assert.equal(await mapValue(),String(before.value),'initial real map cell');await p.screenshot({path:path.join(out,'map-before-'+width+'.png')});
    await p.evaluate(()=>A.player(String(confirmedPid)));await settledClick(p.locator('[data-a="ptab"][data-v="mgmt"]').first());await settledClick(p.locator('[data-a="relAsk"][data-v="'+before.pid+'"]').first());await settledClick(p.locator('[data-a="release"][data-v="'+before.pid+'"]').first());
    if(await p.locator('[data-a="cfmOk"]').count())await settledClick(p.locator('[data-a="cfmOk"]').first());
    const expected=await p.evaluate(()=>{const released=G.players[confirmedPid].team!==G.user;A.go('league:stand');A.itab('stand:map');return {released,value:dv(posStrength(rosterList(G.user))['1B']),day:G.day};});
    const actual=await mapValue();check(width,'same-day release refreshes actual map',expected.released&&expected.day===before.day&&expected.value!==before.value&&actual===String(expected.value),{before:before.value,actual,expected:expected.value});await p.screenshot({path:path.join(out,'map-after-'+width+'.png')});
   }catch(e){check(width,'map UI path completed',false,e.stack);}
   try{
    const f=await p.evaluate(()=>{confirmedReset();G.year++;G.day=dnum(G.year,11,20);const from=G.teams.find(t=>t.id!==G.user).id,q=domestic(from).find(p=>!p.foreign&&!p.ys&&!p.isP);delete q.mil;delete q.lastFA;delete q.extNext;q.prospect=false;q.age=29;q.joinY=G.year-6;q.draft={y:G.year-6};q.ctT=from;q.faC=true;q.ext=true;q.yrs=3;q.sal=200;q.postPromise=G.year+1;q.postPromiseC=q.postPromise;q.postPromiseT=from;for(const t of G.teams)t.cash=100000;G.spend={};G.sd2={y:G.year,stage:'pick',cur:0,wait:0,exp:G.day+1,order:G.teams.map(t=>t.id),seq:[{tid:G.user,rd:1}],prot:Object.fromEntries(G.teams.map(t=>[t.id,[]])),pool:Object.fromEntries(G.teams.map(t=>[t.id,t.id===from?[q.id]:[]]))};window.confirmedPid=q.id;A.go('transfer:kbo');return {pid:q.id,sal:q.sal,yrs:q.yrs,year:q.postPromise};});
    const pick=p.locator('[data-a="sdPick"][data-v="'+f.pid+'"]');await pick.waitFor();assert.equal(await pick.isDisabled(),false,'actual pick button enabled');await settledClick(pick);
    const got=await p.evaluate(()=>{const q=G.players[confirmedPid];return {team:q.team,user:G.user,sal:q.sal,yrs:q.yrs,year:q.postPromise,owner:q.postPromiseT,clause:postClause(q)};});
    check(width,'actual second-draft pick carries posting clause',got.team===got.user&&got.owner===got.user&&got.clause&&got.year===f.year&&got.sal===f.sal&&got.yrs===f.yrs,got);
    await p.evaluate(()=>A.player(String(confirmedPid)));await p.screenshot({path:path.join(out,'draft-clause-'+width+'.png')});
   }catch(e){check(width,'draft UI path completed',false,e.stack);}
   if(width>=1100)try{
    await p.evaluate(()=>{confirmedReset();G.wire=[];A.go('league:wire');});const btn=p.locator('button').filter({hasText:'우리 구단 기사'}).first();await btn.waitFor();await settledClick(btn);
    const got=await p.evaluate(()=>({tab:UI.tab,sub:UI.sub?.club,text:document.querySelector('main')?.textContent?.slice(0,160)}));check(width,'our articles opens club news',got.tab==='club'&&got.sub==='news',got);await p.screenshot({path:path.join(out,'article-destination-'+width+'.png')});
   }catch(e){check(width,'news shortcut UI path completed',false,e.stack);}
   check(width,'no horizontal overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await context.close();
  }
  check('all','no browser errors',errors.length===0,errors);fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({results,errors},null,2));if(results.some(x=>!x.ok))process.exitCode=1;
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
