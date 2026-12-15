/* Open a player's two reports and the pitching board without warming the
   simulation's daily manager cache. Optional SAVE=/path/to/offseason.json. */
'use strict';
const path=require('node:path'), fs=require('node:fs'), assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

async function setup(load){
  DEMO.on=false;
  if(load){
    G=await (await fetch('/long.json')).json();
    migrateDraft();
  }else{
    withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});
    ovsWorldStart();wpsMigrate();
    G.day=G.cal.open-1;
  }
  G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.patchClosed=true;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.entryY=G.year;
  for(const t of G.teams)setEntry(t.id);
  roleSync(G.user);closeSheets();A.tab('home');
  const p=actOf(G.user).find(q=>q.isP&&!isSPr(q)&&healthy(q)&&!playerState(q,scoutReport(q)).blocked);
  if(!p||!G.mgr[G.user])throw Error('A manager and a healthy relief pitcher are required');
  return p.id;
}
function preview(id){
  const p=G.players[id], rp=scoutReport(p), original=G._push;
  const word=relAvail(p,G.day,false,true,{v:{}})?'불펜 가용 조건 충족':'오늘 불펜 운용 제한';
  const result=[];
  function probe(name,cache,read){
    G._push=cache;
    const before=JSON.stringify(cache);
    const matches=read();
    if(G._push!==cache||JSON.stringify(G._push)!==before)throw Error(name+' changed the simulation cache');
    if(!matches)throw Error(name+' disagrees with engine availability');
    result.push(name);
  }
  try{
    closeSheets();UI.player=null;A.tab('home');
    probe('readout',null,()=>playerReadout(p,rp).includes(word));
    probe('overview',{d:G.day,v:{},k:{}},()=>playerProfileOverview(p,rp,'','','').includes(word));
    probe('profile',{d:G.day-1,v:{},k:{}},()=>{
      A.player(id);
      return document.body.innerText.includes(word);
    });
    closeSheets();UI.player=null;gpChooseTab('pit');
    probe('pitchers',{d:G.day-1,v:{},k:{}},()=>{
      const view=document.createElement('div');
      view.innerHTML=gpView();
      const cells=[...view.querySelectorAll('tr[data-gpm] .gav-s')];
      const game=teamGames(G.user,G.day,1)[0];
      const ps=game?.d===G.day&&game.ps&&G.ps?.cur?psGameContext(G.ps.cur):false;
      return cells.length>0&&cells.every(el=>{
        const q=G.players[el.closest('tr').dataset.gpm];
        return q&&el.textContent===gpBullpenStatus(q,G.day,ps,{v:{}});
      });
    });
    const memo={d:G.day,v:{},k:{}};
    mgrPush(G.user,false,memo);
    probe('same day',memo,()=>playerReadout(p,rp).includes(word));
  }finally{ G._push=original; }
  return result;
}
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let b;
  try{
    b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    const page=await b.newPage({viewport:{width:1366,height:768}}), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.abort());
    if(process.env.SAVE)await page.route('**/long.json',r=>r.fulfill({contentType:'application/json',body:fs.readFileSync(process.env.SAVE)}));
    await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length,null,{timeout:120000});
    const id=await page.evaluate(setup,!!process.env.SAVE);
    for(const [width,height] of [[1366,768],[390,844]]){
      await page.setViewportSize({width,height});
      const checks=await page.evaluate(preview,id);
      assert.deepEqual(errors,[]);
      console.log('PASS',width,checks.join(', '));
    }
  }finally{await b?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
