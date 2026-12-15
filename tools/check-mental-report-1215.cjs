'use strict';
// Run after building index.html. Only an allowed editor reveal may show numbers in the mental group.
const path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');

async function setup(page,scale){
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&typeof newGame==='function');
  const state=await page.evaluate(scale=>{
    withRng(1215,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});
    G.cfg={...G.cfg,hard:false,scale};G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];G.day=KD(3,10);
    UI.title=false;UI.trimHidden=true;UI.patchClosed=true;closeSheets();A.go('roster:list');
    const players=Object.values(G.players);
    const id=(tid,isP)=>players.find(q=>q.team===tid&&!!q.isP===isP&&!q.foreign&&!q.ys&&q.lv!==3)?.id;
    const ids=[id(G.user,false),id(G.user,true),id(1,false),id(1,true)];
    // An unattached player without a previous club or scout is unknown, even on a legacy save.
    const p={...G.players[ids[0]],team:null,faFrom:null,prospect:false};
    delete p.lead;delete p.pers;delete p.mor;
    const before=JSON.stringify(p),missing=rt2MindRows(p);
    return {ids,missing,untouched:before===JSON.stringify(p),reveal:edrRevealOn(),small:dv20()};
  },scale);
  assert(state.ids.every(Number.isInteger)&&new Set(state.ids).size===4);
  assert(!state.reveal&&state.untouched);assert.equal(state.small,scale==='2080');
  assert.equal(state.missing.length,6);assert(state.missing.every(([,v])=>v==='알 수 없음'));
  return state.ids;
}

async function readProfile(page,id,mode){
  const result=await page.evaluate(({id,mode})=>{
    closeSheets();
    G.cfg.hard=mode==='locked';
    // Keep a previous reveal flag on the locked save to exercise the permission check.
    if(mode!=='locked'&&!edrRevealSet(mode==='reveal').ok)throw Error('Cannot set reveal');
    if(mode==='locked'&&(!G.cfg.reveal||!edrRevealSet(true).err))throw Error('Missing hard-mode check');
    A.player(id);
    const p=G.players[id],before=JSON.stringify(p),rows=rt2MindRows(p);
    const intact=before===JSON.stringify(p),q={...p};initPers(q);
    const exact=[clamp(20+(persV(q,'pro')-4)/16*60,20,80),mentalRt(q),consRt(q),bigRt(q),adaptRt(q),leadRt(q)].map(x=>String(dv(x)));
    return {intact,exact,reveal:edrRevealOn(),values:rows.map(row=>row[1]),sd:mentalRead(q,'pro').sd};
  },{id,mode});
  assert(result.intact);assert.equal(result.reveal,mode==='reveal');
  const group=page.locator('#sheet .pf-attribute-group[data-group="정신"]:visible');
  await group.waitFor({state:'visible',timeout:12000});await group.scrollIntoViewIfNeeded();
  const rows=await group.evaluate(g=>[...g.querySelectorAll('.pf-attribute-row')].map(row=>{
    const label=row.querySelector('span'),value=row.querySelector('.pf-score');
    const fit=[label,value,row].every(e=>e.scrollWidth<=e.clientWidth+1)&&value.getBoundingClientRect().right<=innerWidth+1;
    return {key:label.textContent.replace('●','').trim(),text:value.textContent.trim(),graded:value.hasAttribute('data-grade'),fit};
  }));
  assert.deepEqual(rows.map(r=>r.key),['프로의식','승부처','꾸준함','큰 경기','적응력','리더십']);
  const actual=rows.map(r=>r.text);assert.deepEqual(actual,result.values);
  for(const r of rows){
    assert(r.fit,'Clipped '+r.key+' on '+id);
    if(mode==='reveal')continue;
    assert(r.text&&!/[0-9]/.test(r.text)&&!r.graded,'Unexpected rating or grade on '+r.key);
    if(result.sd>=99)assert.equal(r.text,'알 수 없음');
    else assert.equal(r.text.endsWith(' 같음'),result.sd>=4);
  }
  if(mode==='reveal')assert.deepEqual(actual,result.exact);
  return actual;
}

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    for(const [width,height,scale] of [[1366,768,'2080'],[390,844,'100'],[320,720,'2080']]){
      const page=await browser.newPage({viewport:{width,height},isMobile:width<800,hasTouch:width<800});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',route=>route.abort());
      page.setDefaultTimeout(90000);await page.goto(server.url);
      for(const id of await setup(page,scale)){
        const normal=await readProfile(page,id,'normal');
        await readProfile(page,id,'reveal');
        assert.deepEqual(await readProfile(page,id,'locked'),normal);
        assert.deepEqual(await readProfile(page,id,'normal'),normal);
      }
      assert.deepEqual(errors,[]);await page.close();
      console.log('PASS',width,scale,'own and opposing batters and pitchers, reveal, hard mode and restored words');
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
