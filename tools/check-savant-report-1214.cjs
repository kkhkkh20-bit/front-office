/* Optional report in the normal analysis tab. Uses disposable, offline
   new games only. Run after build.sh with CHROMIUM_EXECUTABLE_PATH set.
   Pass a packaged site directory with SITE=1 to check deployed assets. */
const assert=require('node:assert/strict'),path=require('node:path');
const {reviewBrowser,seedReview}=require('./ui-review-1213.cjs');

function moreGames(){
  // seedReview played the first ten dates. Continue the same schedule.
  const days=Object.keys(G.cal.sched).map(Number).filter(d=>d>=G.cal.open);
  // Continue through rest days and let teams replace injured players, as
  // in the regular-season fixture in check-fatigue-season-1211.
  for(let day=days[9]+1;day<=days[54];day++){
    G.day=day;
    recoverAll(1);
    for(const p of apVals())if(p.injOut>0)injRecoveryTick(p);
    pofHold(()=>{
      for(const [h,a] of G.cal.sched[day]||[]){
        for(const tid of [h,a])entryManage(tid,false,true);
        const game=simGame(day,h,a,false);
        applyGame(day,h,a,game,false);
        if(h===G.user||a===G.user)keepGame(gameRecord(day,h,a,game,'정규시즌'));
      }
    });
  }
  G.live=null;G.res=null;G.evs=[];G.stops=[];
  const y=G.year;
  const rows=Object.values(G.players).filter(q=>!hideOvr(q)).map(q=>({q,h:seasonTotal(q,y,'1군')}));
  const ps=rows.filter(({q,h})=>q.isP&&pctQual(true,h)&&h.qp?.[0]>=40&&pitchTypeValue(G.pitchY[y][q.id],'직구','velo')!=null&&pitchStatValue(G.pitchY[y][q.id],'whiff')!=null);
  const {q:p,h}=ps.find(({q})=>q.hist.some(r=>r.y===y-1&&!r.pre&&r.lvl==='1군'&&r.outs));
  const {q:other,h:peer}=ps.find(({q,h:r})=>q.id!==p.id&&r.t!=null&&r.t!==h.t);
  const bat=rows.find(({q,h})=>!q.isP&&pctQual(false,h)&&h.qb?.[0]>=40&&batPitchValue(batPitchRow(q.id,y),'whiff')!=null).q;
  const r=G.pitchY[y][p.id], peers=Object.values(G.pitchY[y]), wh=pitchStatValue(r,'whiff');
  const ev=bxStats(h,true).ev, b=G.batPY[y][bat.id];
  // A name is text even if an editor added punctuation.
  other.name='아주 긴 이름 <선수> & "후보"';
  UI.analysisY=y;
  A.player(p.id);
  return {id:p.id,y,bat:bat.id,other:other.id,name:other.name,club:peer.t,
    whiff:(wh*100).toFixed(1)+'%',rank:pitchStatPercentile(peers,'whiff',wh),sw:r.swings,
    era:pctOf(p,'era',pRate(h).era,y),ev:bxRank(bxPool(y).P,'ev',ev,-1),
    batWhiff:(b.whiffs/b.swings*100).toFixed(1)+'%'};
}
// Read the values off the rendered report and rank raw contact counts.
// In particular, lower EV/HH/Barrels are good for a pitcher, higher for a batter.
function contactValues(id){
  const player=G.players[id], arm=!!player.isP, field=arm?'qp':'qb', y=G.year;
  const sample=seasonTotal(player,y,'1군')[field];
  const peers=pctPeers(arm,y,(_,h)=>h?.[field]?.[0]>=40).map(([,h])=>h[field]);
  if(!sample||sample[0]<40||peers.length<15)throw Error('contact sample insufficient');
  for(const [k,i] of [['ev',1],['hh',4],['brl',5],arm?['gb',7]:['sw',6]]){
    const v=sample[i]/sample[0], dir=arm&&k!=='gb'?-1:1;
    const values=peers.map(q=>q[i]/q[0]).sort((a,b)=>dir*(a-b));
    const rank=Math.round((values.indexOf(v)+values.lastIndexOf(v)+1)*50/values.length);
    const expected=k==='ev'?v.toFixed(1)+'km/h':(v*100).toFixed(1)+'%';
    const row=document.querySelector('.sv-stat[data-v="'+k+'"]');
    const shown=row.querySelector('.sv-value').textContent, pc=row.querySelector('.sv-track b').textContent;
    if(!values.includes(v)||shown!==expected||pc!==String(rank))throw Error(field+' '+k+' got '+shown+' / '+pc+', expected '+expected+' / '+rank);
  }
}
function boundaries(id){
  const p=G.players[id], y=G.year, ledger=G.pitchY[y], row=ledger[id];
  const one=()=>{const box=document.createElement('div');box.innerHTML=savantReport.tab(p);return box;};
  const has=(state,k)=>state.querySelector('.sv-stat[data-v="'+k+'"] .sv-track');
  const before=JSON.stringify(G), rng=FO_RNG;
  let state;
  try{
    FO_RNG=()=>{throw Error('report consumed main random stream');};
    state=one();
  }finally{FO_RNG=rng;}
  if(JSON.stringify(G)!==before||!has(state,'whiff'))throw Error('report changed the game or omitted whiff');
  try{
    ledger[id]={...row,swings:99,whiffs:31};
    const small=one().querySelector('[data-v=whiff]');
    if(!small.innerText.includes('표본 부족')||small.querySelector('.sv-track'))throw Error('small sample');
    G.pitchY[y]={[id]:row};
    if(!one().querySelector('[data-v=whiff]').textContent.includes('비교 부족'))throw Error('small pool');
    G.pitchY[y]={};
    if(!one().querySelector('.sv-empty')||has(one(),'velo'))throw Error('untracked season');
    G.live={i:0,upto:0};
    if(!spoilG()||spoilYear(spoilG())!==y)throw Error('no regular-season game in fixture');
    const locked=one();
    if(locked.querySelector('.sv-card')||!locked.textContent.includes('중계'))throw Error('spoiler');
  }finally{G.live=null;ledger[id]=row;G.pitchY[y]=ledger;}
}
function archivePool(id){
  const y=G.year,old=G.arch,base=bxPool(y).P.length;
  const n=Math.max(...Object.keys(old||{}),...Object.keys(G.players))+1;
  const h=seasonTotal(G.players[id],y,'1군');
  const row={y,lvl:'1군',t:h.t,qp:h.qp},prior={...row,y:y-1};
  try{
    G.arch={...old,
      [n]:{id:n,isP:true,rows:[prior,row]},
      [n+1]:{id:n+1,isP:true,rows:[prior],preStats:[row]},
      [n+2]:{id:n+2,isP:true,rows:[prior]},
      [n+3]:{id:n+3,isP:true,rows:[],preStats:[{...row,src:'import'}]},
      [id]:{id,isP:true,rows:[row]}
    };
    if(bxPool(y).P.length!==base+2)throw Error('archived seasons, imports or duplicate player in comparison pool');
  }finally{G.arch=old;}
}
function layout(){
  const html=document.documentElement, sheet=sheetScrollHost();
  if(html.scrollWidth>innerWidth+1||html.scrollHeight>innerHeight+1||sheet.scrollWidth>sheet.clientWidth+1)throw Error('page or sheet overflow');
  const check='.sv-card,.sv-picks,.sv-tools,.sv-stat,.sv-identity,.sv-heading,.sv-side,.sv-guide,.sv-person,.sv-note,.sv-picker,.sv-find,.sv-results,.sv-candidate';
  for(const e of document.querySelectorAll(check)){
    if(e.scrollWidth>e.clientWidth+1)throw Error('overflow '+e.className+' '+e.scrollWidth+'/'+e.clientWidth);
  }
  for(const el of document.querySelectorAll('.sv-stat .sv-track b')){
    const box=el.getBoundingClientRect(),parent=el.closest('.sv-side,.sv-stat').getBoundingClientRect();
    if(box.left<parent.left-1||box.right>parent.right+1||box.top<parent.top-1||box.bottom>parent.bottom+1)throw Error('disc out of bounds');
  }
  if(/NaN|undefined|Infinity/.test(document.querySelector('.sv-report').textContent))throw Error('invalid displayed value');
}

async function check(app,width){
  const phone=width<800;
  const {page:p,errors}=await app.prepare(width,phone?844:768);
  const data=await p.evaluate(moreGames);
  p.setDefaultTimeout(12000);
  const click=async s=>{
    const el=p.locator(s).filter({visible:true}).first();
    if(phone)await el.tap();else await el.click();
    await p.waitForTimeout(450);
  };
  const text=s=>p.locator(s).first().innerText();
  const tab='[data-a=ptab][data-v=analysis]', toggle='[data-a=svView]', stat=k=>'.sv-stat[data-v='+k+']';
  const mode=m=>click('[data-a=svMode][data-v='+m+']');
  const change=async(k,v)=>{await p.selectOption('select.sv-'+k,String(v));await p.waitForTimeout(300);};
  const pc=async k=>Number(await text(stat(k)+' .sv-track b'));
  await click(tab);
  assert.equal(await text(toggle),'서번트 리포트');
  assert.equal(await p.locator('.sv-card').count(),0);
  await click(toggle);await p.evaluate(layout);
  assert.equal(await text(toggle),'기존 분석');
  assert.equal(await p.evaluate(()=>localStorage.getItem('fronttime-savant-report')),'1');
  assert.equal(await pc('whiff'),data.rank);
  assert.equal(await pc('era'),data.era);
  assert.equal(await pc('ev'),data.ev);
  await p.evaluate(contactValues,data.id);
  const tip=k=>p.locator(stat(k)).getAttribute('data-tip');
  assert.match(await tip('hh'),/153km\/h.*95마일/);
  assert.match(await tip('brl'),/98마일.*100마일/);
  assert.equal(await text(stat('whiff')+' .sv-value'),data.whiff);
  const box=await p.locator(stat('era')).boundingBox();
  assert.ok(box.y>0&&box.y+box.height<p.viewportSize().height-48,'first row in view');
  await click(stat('whiff'));
  assert.match(await text('#tipb.on'),new RegExp('스윙 '+data.sw.toLocaleString('ko-KR')+'회'));
  await p.keyboard.press('Escape');assert.equal(await p.locator('#tipb.on').count(),0);
  await p.evaluate(boundaries,data.id);await p.evaluate(archivePool,data.id);
  await mode('years');await change('year',data.y-1);await p.evaluate(layout);
  await p.evaluate(({id,y})=>{
    const original=G.bxLg;
    try{
      G.bxLg={...original,[y-1]:{'1군':{...original?.[y-1]?.['1군'],hardMin:152}}};
      const pane=document.createElement('div');
      pane.innerHTML=savantReport.tab(G.players[id]);
      for(const k of ['hh','brl']){
        const help=pane.querySelector('.sv-stat[data-v="'+k+'"]').dataset.tip;
        for(const season of [y-1,y]){
          if(!help.includes(season+'년 · '+bxMetricTip(k,season)))throw Error('Missing season-specific rule '+k+' '+season);
        }
      }
    }finally{G.bxLg=original;}
  },data);
  assert.deepEqual(await p.locator('.sv-person strong span').allTextContents(),[String(data.y-1),String(data.y)]);
  await change('base',data.y-1);assert.equal(await p.inputValue('select.sv-year'),String(data.y));
  await change('base',data.y);
  await mode('players');await p.evaluate(layout);
  const ids=()=>p.locator('.sv-candidate').evaluateAll(es=>es.map(e=>Number(e.dataset.v)));
  const first=await ids();assert.equal(first.length,width>1240?18:width>=820?10:6);
  assert.ok(!first.includes(data.id)&&!first.includes(data.bat));
  await click('.sv-results .pgr [aria-label="다음"]');
  assert(!(await ids()).some(id=>first.includes(id)));
  const search=p.locator('[data-a=svSearch]');
  await search.fill('결과없는검색어');
  assert.deepEqual(await ids(),[]);
  await search.fill('아주긴이름');assert.deepEqual(await ids(),[data.other]);
  assert.ok(await search.evaluate(e=>document.activeElement===e));
  await change('club',data.club);
  assert.deepEqual(await ids(),[data.other]);
  await click('.sv-candidate');await p.evaluate(layout);
  assert.ok((await text('.sv-person:last-child')).includes(data.name));
  assert.equal(await p.locator('.sv-duo').count(),1);
  if(phone){
    await p.setViewportSize({width:320,height:650});await p.waitForTimeout(500);await p.evaluate(layout);
    await p.setViewportSize({width:390,height:844});await p.waitForTimeout(500);
  }
  await click('[data-a=svChange]');
  await click('.sv-results .pgr [aria-label="다음"]');
  await search.fill('결과없는검색어');await click('[data-a=svChange]');
  assert.equal(await p.locator('.sv-picker').count(),0);
  assert.ok((await text('.sv-person:last-child')).includes(data.name));
  // A different save can reuse both player IDs. Only the view follows it.
  await p.evaluate(({id,other})=>{
    closeSheets();
    G=JSON.parse(JSON.stringify(G));G.players[other].name='다른 리그의 선수';
    worldReset();render();A.player(id);
  },data);
  await click(tab);
  assert.equal(await p.locator('.sv-card .sv-person').count(),1);
  assert.equal(await p.evaluate(()=>UI._svCompare==null&&UI.analysisY==null),true);
  await p.evaluate(({bat,y})=>{closeSheets();UI.analysisY=y;A.player(bat);},data);
  await click(tab);await p.evaluate(layout);
  assert.equal(await text(stat('whiffR')+' .sv-value'),data.batWhiff);
  await p.evaluate(contactValues,data.bat);
  assert.equal(await p.locator(stat('drs')).count(),1);
  if(phone){
    await p.reload({timeout:90000});
    if(process.env.SITE){
      // A website reload first returns to the lightweight title screen.
      // The acknowledged release should stay dismissed on this second visit.
      await p.waitForFunction(()=>typeof window.fronttimeOpen==='function');
      assert.equal(await p.locator('.tpn-ok:visible').count(),0);
      await p.evaluate(()=>window.fronttimeOpen());
    }
    await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
    const next=await p.evaluate(seedReview);await p.evaluate(id=>A.player(id),next.bat);
    await click(tab);assert.equal(await text(toggle),'기존 분석');
  }
  await click(toggle);
  assert.equal(await p.locator('.sv-report').count(),0);
  assert.equal(await text(toggle),'서번트 리포트');
  assert.equal(await p.evaluate(()=>localStorage.getItem('fronttime-savant-report')),'0');
  assert.deepEqual(errors,[]);
  console.log('PASS',width,'original, tracked stats, thresholds, spoiler, read-only, both comparisons, save switch, controls, layout',phone?'touch + reload':'desktop');
  await p.close();
}
module.exports={moreGames};
if(require.main===module)(async()=>{
  const app=await reviewBrowser(process.argv[2]||path.resolve(__dirname,'../index.html'),{site:!!process.env.SITE});
  try{for(const w of (process.env.WIDTHS||'1366,390').split(',').map(Number))await check(app,w);}
  finally{await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
