/* Pitch metrics. Supply CHROMIUM_EXECUTABLE_PATH for a local Chromium.
   node tools/capture-pitch-metrics-1212.cjs <repo> <index.html> <outDir> [--check]
   The default saves the record tabs. --check also checks the analysis, skills
   and batted-ball tabs against the same game's ledgers in both viewports. */
const fs=require('node:fs'), path=require('node:path');
const assert=require('node:assert/strict');
const [repo,file,outDir]=process.argv.slice(2);
const {chromium}=require('playwright');
const {startHtmlServer}=require(path.join(repo,'tools/lib/ui-server.cjs'));
const verify=process.argv.includes('--check');
const fallback='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync(fallback)?fallback:undefined);
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function boot({days,full}){return withRng(90691,()=>{
  DEMO.on=false; localStorage.setItem('fo_snd','0');
  // The light world skips the prior season needed to check the spray chart.
  withRng(112724,()=>{ buildWorld({lite:!full}); claimTeam(6); });
  ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
  patchMark(); UI.title=false; UI.trimHidden=true;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  if(!peOn())throw Error('not default-on'); let n=0; while(n++<400&&!(period()==='season'&&G.day>=G.cal.open+days)){ G.live=null; G.res=null; G.stops=[];
    for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
    if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
    if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){} (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} });
    try{ if(rosterN(G.user)>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX); }catch(x){} try{ replyFA(); }catch(x){} advance('day'); }
  if(period()!=='season'||G.day<G.cal.open+days)throw Error('Did not reach the target day');
  G.live=null;G.res=null; G.evs=[]; G.stops=[]; UI.tab='home'; render();
  const Y=G.year, PY=G.pitchY?.[Y]||{}, BY=G.batPY?.[Y]||{};
  const sp=ownedOf(G.user).filter(p=>p.isP&&PY[p.id]).sort((a,b)=>PY[b.id].n-PY[a.id].n)[0];
  const bt=ownedOf(G.user).filter(p=>!p.isP&&BY[p.id]).sort((a,b)=>BY[b.id].n-BY[a.id].n)[0];
  if(!sp||!bt)throw Error('Missing season pitch data');
  window.__sp=sp.id; window.__bt=bt.id;
  return [period(),G.day-G.cal.open,sp&&sp.name,sp&&PY[sp.id].n,bt&&bt.name,bt&&BY[bt.id].n,JSON.stringify(G).length];
});}
async function sheet(page,id,tab,scrollSel){
  await page.evaluate(([id,tab])=>{ closeSheets(); A.player(id); A.ptab(tab); },[id,tab]); await wait(500);
  const out=[await page.screenshot()];
  if(scrollSel){ const ok=await page.evaluate(sel=>{ const e=document.querySelector(sel); if(!e)return false; e.scrollIntoView({block:'start'}); return true; },scrollSel); if(ok){ await wait(300); out.push(await page.screenshot()); } }
  return out;
}
const SHOTS={
  pit:async page=>sheet(page,await page.evaluate(()=>window.__sp),'rec','.ppt-w'),
  bat:async page=>sheet(page,await page.evaluate(()=>window.__bt),'rec',null),
};
const shots=[
  ['bt','analysis','.an-bar','존 안 컨택%'],
  ['bt','rec','.pct-r','볼 스윙%'],
  ['bt','abil','.pf-screen',''],
  ['bt','bip','.pf-screen',''],
  ['sp','analysis','.an-pitch','시즌 투구 백분위'],
  ['sp','rec','.ppt-w','구종별 투구'],
  ['sp','bip','.pf-screen','']
];
// In addition to playing a season independently on each device, load the
// exact same save on both after the spray preference reload. Compare the
// field and both pitch cards, then play one more game from that position.
function sameSave({save,bat,pit}){
  DEMO.on=false;
  G=JSON.parse(save);
  worldReset();
  UI.analysisY=G.year;
  const data=id=>{
    const root=document.createElement('div');
    root.innerHTML=playerAnalysisTab(G.players[id]);
    const contact=root.querySelector('.an-contact')?.textContent;
    const bars=Array.from(root.querySelectorAll('.an-bar'),n=>n.textContent);
    const circles=Array.from(root.querySelectorAll('.an-field circle'),n=>[n.getAttribute('cx'),n.getAttribute('cy'),n.textContent]);
    if(!contact||bars.length<3||id===bat&&!circles.length)throw Error('Empty metric in reloaded save');
    return {contact,bars,circles};
  };
  const batter=data(bat),pitcher=data(pit);
  const next=withRng(12142026,()=>{
    const away=G.teams.find(t=>t.id!==G.user).id;
    const g=simGame(G.day,G.user,away,false);
    const rows=g.pbp.filter(r=>r[15]?.simulated);
    if(!g.pitchStats||!g.batPitch||rows.length<40)throw Error('No tracked game on reload');
    return {score:g.score,pa:rows.length,pitches:JSON.stringify([g.pitchStats,g.batPitch]),
      plays:JSON.stringify(g.pbp.map(r=>[r[1],r[2],r[3],r[15],r[19],r[20]])),rng:R()};
  });
  return {batter,pitcher,next};
}
/* Independent threshold check: one current batter, 12 archived batters,
   and the batting sides of one active and one archived two-way player.
   The best of 15 is the 97th percentile with half the ties counted. */
function checkPeers(){
  const original=G, cache=_pctC, tracked=_bxPool, prior=UI.analysisY, y=G.year;
  const b=G.players[window.__bt], arm=G.players[window.__sp], ledger={};
  const row={...ZB,y,t:b.team,lvl:'1군',g:28,ab:95,bb:5,h:25,pa:100,qb:[40,4000,140,240,0,0,5,18,12,7,3,17,13,10]};
  const record=whiffs=>({n:414,swings:180,whiffs,zone:200,outside:214,chases:56,zswings:124,zwhiffs:14});
  const p={...arm,tw:{m:'two',hist:[row],pos:'DH',r:{...b.r},pot:b.pot}}, arch={};
  ledger[b.id]=record(36);ledger[p.id]=record(54);
  for(let id=910001;id<=910013;id++){
    arch[id]=id<910013?{id,isP:false,rows:[row]}:{id,isP:true,rows:[],tw:{isP:false,rows:[row]}};
    ledger[id]=record(54);
  }
  try{
    UI.analysisY=y;
    G={...original,players:{[b.id]:b,[p.id]:p},arch,batPY:{[y]:ledger}};
    const read=qualified=>{
      const root=document.createElement('section');
      const html=pctCard(b,y);
      // Below 15 the record card is hidden. Analysis keeps its measured
      // value but omits the rank, even if the batter has enough swings.
      if(!!html!==qualified)throw Error('Threshold did not control season card visibility');
      root.innerHTML=html+playerAnalysisTab(b)+bxPctBars(b,y,seasonTotal(b,y,'1군'));
      const find=sel=>Array.from(root.querySelectorAll(sel)).find(el=>el.firstElementChild.textContent==='헛스윙%');
      const card=find('.pct-r'),analysis=find('.an-bar');
      if(!!card!==qualified||analysis?.querySelector('strong')?.textContent!=='20.0%')throw Error('Missing measured whiff rate');
      const tracked=root.querySelector('.bx-pct .pct-r');
      if(!tracked?.textContent.includes('평균 타구속도'))throw Error('Missing batted-ball percentile');
      return [card?.querySelector('.pct-b em')?.textContent,analysis.querySelector('.an-track b')?.textContent,tracked.querySelector('.pct-b em')?.textContent];
    };
    const enough=read(true);
    if(!enough.every(x=>x==='97'))throw Error('Two-way or archived player missing from peer group '+enough);
    delete arch[910013];
    const few=read(false);
    if(few.some(x=>x!=null))throw Error('Percentile shown with only 14 peers '+few);
    return {enough,few};
  }finally{G=original;_pctC=cache;_bxPool=tracked;UI.analysisY=prior;}
}
async function inspect(page,dev,role,tab,sel,label){
  await page.evaluate(([role,tab])=>{closeSheets(); A.player(window['__'+role]); A.ptab(tab);},[role,tab]);await wait(300);
  if(tab==='rec'&&dev==='pc'){
    const group=async title=>{
      const nav=page.locator('.pf-screen button:visible').filter({hasText:title}).first();
      await nav.click({timeout:5000});await wait(180);
    };
    if(role==='bt'){
      await group(/올해 플레이 기록/);
      const ok=await page.evaluate(()=>{
        const box=document.querySelector('.pf-screen .play-style-stats'),s=G.players[window.__bt].playStyleStats;
        return !!box&&s.firstAB>0&&box.innerText.includes(fmt3((s.firstH||0)/s.firstAB));
      });
      if(!ok)throw Error('missing first-pitch average');
      await page.screenshot({path:path.join(outDir,'first-'+dev+'.png')});
    }
    await group(/리그 백분위/);
  }
  const check=await page.evaluate(([role,tab,sel,label])=>{
    const root=document.querySelector('.pf-screen'),row=G.batPY[G.year][window.__bt],pit=G.pitchY[G.year][window.__sp];
    if(!root)throw Error('No sheet');
    const target=Array.from(root.querySelectorAll(sel)).find(x=>x.innerText.includes(label))||root.querySelector(sel)||root;
    const text=root.innerText;
    if(!text.includes(label))throw Error('Missing '+label+' '+text.slice(-400));
    if(!root.querySelector('[data-a=ptab].on[data-v="'+tab+'"]'))throw Error('wrong tab '+tab);
    const bars=Array.from(root.querySelectorAll('.an-bar')).map(el=>[el.firstElementChild.textContent,el.querySelector('strong').textContent,el.querySelector('.an-track b')?.textContent]);
    const width=document.documentElement.scrollWidth,height=document.documentElement.scrollHeight;
    const want=role==='bt'?[['헛스윙%',row.whiffs/row.swings],['볼 스윙%',row.chases/row.outside],['존 안 컨택%',1-row.zwhiffs/row.zswings]]:
      [['헛스윙률',pit.whiffs/pit.swings],['체이스율',pit.chases/pit.outside],['CSW%',(pit.called+pit.whiffs)/pit.n]];
    if(tab==='analysis')for(const [title,rate] of want){
      const bar=bars.find(x=>x[0]===title);
      if(!bar||bar[1]!== (100*rate).toFixed(1)+'%')throw Error(JSON.stringify({title,rate,bars}));
    }
    if(tab==='analysis'){
      const player=G.players[window['__'+role]],r=role==='bt'?row:pit;
      const foul=root.querySelector('.an-contact')?.innerText;
      // old→new: caught fouls are terminal batted balls. They must not
      // also count as ordinary fouls or as fair balls.
      if(!foul?.includes('일반 파울 '+r.fouls+'개 / 컨택 '+(r.fouls+r.inplay)+'개')||
        !foul.includes('페어 타구 '+(r.inplay-r.foulOuts)+'개')||!foul.includes('파울 아웃 '+r.foulOuts+'개')||
        !foul.includes((100*r.fouls/(r.fouls+r.inplay)).toFixed(1)+'%'))throw Error('Incorrect contact totals '+role);
      const required=['스윙 '+r.swings+'회 중 헛스윙 '+r.whiffs+'회','존 밖 '+r.outside+'구 중 스윙 '+r.chases+'회',role==='bt'?'존 안 스윙 '+r.zswings+'회 중 컨택 '+(r.zswings-r.zwhiffs)+'회':r.n+'구 중 루킹 스트라이크 '+r.called+'구 · 헛스윙 '+r.whiffs+'구'];
      for(const line of required)if(!text.includes(line))throw Error('pitch counts '+line);
      if(role==='bt'){
        const h=seasonTotal(player,G.year,'1군'),s=pctVals(player,h);
        for(const [n,k] of ['whiffR','chaseR','zc'].entries()){
          const v=bars.find(b=>b[0]===want[n][0]);
          if(v[2]!==String(pctOf(player,k,s[k],G.year)))throw Error('percentile mismatch '+v);
        }
      }
    }
    if(tab==='bip'){
      const player=G.players[window['__'+role]],h=seasonTotal(player,G.year,'1군'),s=bxStats(h,!!player.isP);
      for(const x of ['xba','xslg','xwoba'])if(!Number.isFinite(s[x])||!root.textContent.includes(bxF3(s[x])))throw Error('expectation '+x+' '+s[x]);
    }
    if(tab==='rec'&&role==='bt'&&text.includes('초구 타율')){
      const stats=G.players[window.__bt].playStyleStats;
      if(stats?.firstAB&&!text.includes(fmt3((stats.firstH||0)/stats.firstAB)))throw Error('first pitch avg');
    }
    if(tab==='rec'&&role==='sp'&&(!text.includes('실제 투구 '+pit.n+'구')||root.querySelectorAll('.ppt tbody tr').length!==Object.keys(pit.types).length))throw Error('pitch metrics');
    if(tab==='rec'&&role==='bt'&&!text.includes('실제 투구 '+row.n+'구'))throw Error('bat metrics');
    if(/NaN|undefined|Infinity/.test(text))throw Error('invalid output');
    target.scrollIntoView({block:'center'});
    return {width,height,viewport:[innerWidth,innerHeight],sheet:[root.scrollWidth,root.clientWidth],rates:bars.filter(x=>want.some(k=>k[0]===x[0])),items:root.querySelectorAll('.an-bar,.pct-r').length};
  },[role,tab,sel,label]);
  await wait(200); await page.screenshot({path:path.join(outDir,role+'-'+tab+'-'+dev+'.png')});
  console.log(dev,role,tab,JSON.stringify(check));
  if(check.width>check.viewport[0]||(dev==='pc'&&check.height>check.viewport[1])||check.sheet[0]>check.sheet[1]+1)throw Error('overflow');
}
(async()=>{
  fs.mkdirSync(outDir,{recursive:true});
  const server=await startHtmlServer(path.resolve(file));
  let browser,shared,control;
  const errors=[];
  try{
    browser=await chromium.launch({executablePath:exe,headless:true,args:['--disable-dev-shm-usage']});
    for(const dev of ['pc','m']){
      const phone=dev==='m',page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone});
      page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto(server.url,{timeout:120000});
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
      page.setDefaultTimeout(600000);
      console.log(dev,'boot',JSON.stringify(await page.evaluate(boot,{days:verify?34:45,full:verify})));
      if(!verify){
        for(const [key,capture] of Object.entries(SHOTS)){
          const images=await capture(page);
          images.forEach((b,i)=>fs.writeFileSync(path.join(outDir,key+'-'+dev+(images.length>1?'-'+(i+1):'')+'.png'),b));
        }
        await page.close();
        continue;
      }
      if(!shared)shared=await page.evaluate(()=>({save:JSON.stringify(G),bat:window.__bt,pit:window.__sp}));
      for(const shot of shots){try{await inspect(page,dev,...shot)}catch(e){errors.push([dev,shot.join(' '),e.message]);await page.screenshot({path:path.join(outDir,'err-'+dev+'-'+shot[0]+'-'+shot[1]+'.png')})}}
      console.log(dev,'15 / 14 peers',await page.evaluate(checkPeers));
      console.log(dev,'screening',await page.evaluate(()=>{
        const p=G.players[window.__bt],pit=G.players[window.__sp],old=spoilG;
        try{spoilG=()=>({season:G.year,kind:''});const html=pctCard(p)+pctCard(pit)+playerAnalysisTab(p)+playerAnalysisTab(pit)+playStyleStats(p);
        if(/구종별 투구|존 안 컨택%|초구 타율|실제 투구 [0-9]+구|시즌 컨택 중 파울/.test(html))throw Error('pitch info leaked');return {hidden:true,patch:PATCH[0].t};
        }finally{spoilG=old;}
      }));
      await require('./lib/check-spray-1214.cjs')(page,dev,outDir);
      const reloaded=await page.evaluate(sameSave,shared);
      if(!control)control=reloaded;
      else{
        assert.deepEqual(reloaded,control,'Cross-device records or next game changed');
        console.log('PASS same save on PC and mobile',control.batter.circles.length,'points and',control.next.pa,'simulated PAs');
      }
      await page.close();
    }
    if(errors.length)throw Error(JSON.stringify(errors));
    if(verify)console.log('PASS 2 viewports x 7 tabs, values, denominators, percentiles, xStats, replay masking');
  }finally{ await browser?.close();await server.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
