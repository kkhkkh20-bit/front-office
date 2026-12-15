/* ratings S1 12-14 browser check + screenshots: node tools/check-ratings-s1-1214.cjs <index.html> <outDir>
   Player card: tendencies are words (no 1-100 pull/ground-ball rows), velocity is a km range, derived rows of another club's player go through
   the fixed scouting error (deterministic, engine values unchanged; the main-RNG count is checked in check-logic [12-14 능력치 S1]), detail rows fold under '세부', core tools show one visible grade on both devices.
   Layout: PC no page scroll, 390px no horizontal overflow. Set CHROMIUM_EXECUTABLE_PATH. */
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const [file,outDir]=process.argv.slice(2);
const {chromium}=require('playwright');
const {startHtmlServer}=require(path.join(__dirname,'lib/ui-server.cjs'));
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function boot(days){
  DEMO.on=false; localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
  ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
  UI.title=false; UI.trimHidden=true;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  let n=0; while(n++<400&&!(period()==='season'&&G.day>=G.cal.open+days)){ G.live=null; G.res=null; G.stops=[];
    for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
    if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
    if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){} (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} });
    try{ if(rosterN(G.user)>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX); }catch(x){} try{ replyFA(); }catch(x){} advance('day'); }
  G.evs=[]; G.stops=[]; UI.tab='home'; render();
  const reg=q=>!q.prospect&&q.team!=null, bat=q=>{ const h=seasonTotal(q,G.year,'1군'); return h&&h.qb?h.qb[0]:0; };
  const ob=ownedOf(G.user).filter(q=>!q.isP&&reg(q)).sort((a,b)=>bat(b)-bat(a))[0], op=ownedOf(G.user).filter(q=>q.isP&&reg(q)).sort((a,b)=>(seasonTotal(b,G.year,'1군')?.outs||0)-(seasonTotal(a,G.year,'1군')?.outs||0))[0];
  const xb=Object.values(G.players).filter(q=>!q.isP&&reg(q)&&q.team!==G.user).sort((a,b)=>bat(b)-bat(a))[0];
  window.__ids={ob:ob.id,op:op.id,xb:xb.id};
  return [period(),G.day-G.cal.open,window.__ids];
}
function data(){ const P=G.players, I=window.__ids, ob=P[I.ob], op=P[I.op], xb=P[I.xb];
  const rows=d=>d.groups.flatMap(g=>g[1].map(r=>[g[0],r[0],r[1],r[2]||'']));
  const v0=RT2_FIELDS.map(f=>rt2Applies(xb,f[0])?rt2Val(xb,f[0]):null);
  const dOb=detailOf(ob,scoutReport(ob),true), dOp=detailOf(op,scoutReport(op),true), rx=scoutReport(xb), dX1=detailOf(xb,rx), dX2=detailOf(xb,scoutReport(xb)), dXe=(()=>{ const t=xb.team; xb.team=G.user; try{ return detailOf(xb,scoutReport(xb)); }finally{ xb.team=t; } })();
  let diff=0; dX1.groups.forEach((g,i)=>g[1].forEach((r,j)=>{ const e=dXe.groups[i]&&dXe.groups[i][1][j]; if(e&&typeof r[1]==='number'&&Math.abs(r[1]-e[1])>1e-9)diff++; }));
  return {ob:rows(dOb),op:rows(dOp),same:JSON.stringify(dX1.groups)===JSON.stringify(dX2.groups),diff,engine:RT2_FIELDS.every((f,i)=>v0[i]===(rt2Applies(xb,f[0])?rt2Val(xb,f[0]):null)),velo:[veloOf(op),veloMax(op)]}; }
// The same report must drive the chart, pitch summary and compact player sheet.
// Only disposable copies get the exaggerated hidden grades and unused sinker.
function reportChecks(){
  const b=G.players[window.__ids.xb];
  const src=Object.values(G.players).find(p=>p.isP&&!p.foreign&&!p.prospect&&p.team!=null&&p.team!==G.user&&scoutReport(p)?.tools?.length);
  const group=(d,k)=>d.groups.find(g=>g[0]===k)[1];
  const box=document.createElement('div');
  const p={...src,role:'RP',velo:-9,addP:null,pitchDn:null,fbU:50,ars:[{k:'커브',q:-14,u:13},{k:'투심',q:-9,u:20},{k:'싱커',q:20,u:17}]};
  const report={...scoutReport(src),exact:false,sd:6,tools:['stf','ctl','sta'].map(k=>({k,cur:42,fut:45}))};
  const show=v=>String(showRg(scoutShow(p,report).rg(v)));
  const view=stf=>{
    const q={...p,r:{...p.r,stf}};
    delete q.lead; delete q.pers; delete q.mor;
    const saved=JSON.stringify(q);
    const d=detailOf(q,report), rows=group(d,'구종'), best=rows.find(r=>r[0].endsWith(' · 결정구'));
    const velo=group(d,'투구').find(r=>r[0]==='구속(km/h)')[1];
    const chart=profileRadar(d.radar,show,false);
    box.innerHTML=chart;
    const axes=[...box.querySelectorAll('.rd-axis')], axis=k=>axes.find(e=>e.querySelector('.rd-n').textContent===k)?.querySelector('.rd-v')?.textContent;
    const speedOk=axis('구속(km/h)')===velo&&!!box.querySelector('.rd-area');
    const bestOk=!!best&&axis('결정구')===show(best[1])&&d.radar.at(-1)[1]===best[1]&&rows.some(r=>r[0].endsWith(' · 보유')&&r[1]>best[1]);
    box.innerHTML=pitcherRepertoireCard(q,report);
    const grades=[...box.querySelectorAll('.pr-pitch strong')].map(x=>x.textContent);
    return {chart,speedOk,bestOk,consistent:JSON.stringify(grades)===JSON.stringify(rows.map(r=>show(r[1]))),pure:saved===JSON.stringify(q)};
  };
  // A raw grade and its rounded report can fall on opposite sides of a km/h boundary.
  let precise=false;
  for(let i=321;i<600;i++){
    const q={...p,r:{...p.r,stf:i/10}}, rounded=Math.round(i/10);
    const now=veloRangeTxt(q,q.r.stf,''), then=veloRangeTxt(q,rounded,'');
    if(now===then)continue;
    const exact={...report,exact:true,tools:report.tools.map(t=>t.k==='stf'?{...t,cur:rounded}:t)};
    const speed=r=>group(detailOf(q,r),'투구').find(x=>x[0]==='구속(km/h)')[1];
    precise=speed(exact)===now&&speed({...exact,historicalTools:true})===then;
    break;
  }
  const cfg=G.cfg;
  const checks=[];
  try{
    for(const mode of ['100','2080']){
      G.cfg={...cfg,scale:mode};
      const u=view(22),v=view(74);
      const r=scoutReport(b), shown={...r,tools:r.tools.map(t=>({...t,cur:r.exact?b.r[t.k]:t.cur}))};
      const def=group(detailOf(b,shown),'수비'), label=k=>showRg(scoutShow(b,r).rg(def.find(x=>x[0]===k)[1]));
      box.innerHTML=playerReadout(b,r);
      const defense=box.textContent.includes('수비 범위 '+label('수비 범위')+' · 송구 '+label('송구 강도')+' · 포구 '+label('포구'));
      // The labels are speeds, not 130 or 155 points. Hidden raw values cannot change the ranking.
      const side=(km,raw)=>{
        box.innerHTML=profileHighlights({exact:true,radar:[['구속(km/h)',raw,raw,km+'~'+(km+4)]]});
        return box.querySelector('.pf-signal')?.classList.contains('strong')?'high':
          box.querySelector('.pf-signal')?.classList.contains('train')?'low':'missing';
      };
      const ranks=side(130,80)==='low'&&side(155,20)==='high'&&side(130,20)==='low';
      checks.push({mode,precise,ranks,same:u.chart===v.chart,speed:u.speedOk&&v.speedOk,best:u.bestOk&&v.bestOk,
        grades:u.consistent&&v.consistent,pure:u.pure&&v.pure,defense});
    }
  }finally{ if(cfg===undefined)delete G.cfg;else G.cfg=cfg; }
  return {id:src.id,checks};
}
// Use a disposable career. An unobserved player has no evaluation. A former
// club's exact report is still the report on file at departure.
function reportHistoryChecks(){
  closeSheets();
  const players=Object.values(G.players).filter(p=>p.team!=null&&!p.prospect&&!p.foreign&&!p.ys&&!(p.joinY>G.year)&&p.r);
  const own=players.filter(p=>p.team===G.user),away=players.filter(p=>p.team!==G.user);
  G.scouts=[];
  const [ref,pit]=own.filter(p=>p.isP), bat=own.find(p=>!p.isP&&POS_F.includes(p.pos));
  const unseen=away.find(p=>p.isP&&scoutReport(p).unseen);
  const seen=away.find(p=>p.isP&&scoutReport(p).exact&&!scoutReport(p).historical);
  if(!ref||!pit||!bat||!unseen||!seen)throw Error('Missing comparison players');
  // An exact 55 on the internal scale displays as 53 in 20–80. A fractional
  // grade must also survive conversion to the 100-point scale.
  ref.r={...ref.r,stf:55.4,ctl:40.4,sta:45};
  delete pit.role; delete unseen.role;
  const dest=unseen.team;
  for(const p of [pit,bat]){
    mvLog('보상선수',p,G.user,dest,'');
    p.team=dest;
  }
  const div=document.createElement('div');
  const unseenBat=away.find(q=>!q.isP&&POS_F.includes(q.pos)&&scoutReport(q).unseen);
  const knownBat=away.find(q=>!q.isP&&POS_F.includes(q.pos)&&scoutReport(q).exact&&!scoutReport(q).historical);
  if(!unseenBat||!knownBat||!POS_F.includes(bat.pos))throw Error('Missing defensive samples');
  function positionView(q,r){
    div.innerHTML=posFieldBox(q,r)+posCard(q,true,r);
    const diamond=div.querySelector('.pf-diamond'), spots=[...diamond.querySelectorAll('.pf-place')];
    const numbers=spots.map(e=>e.querySelector('b')?.textContent||null);
    const cells=[...div.querySelectorAll('.posfit>div')].map(e=>e.querySelector('.rc:not(.q)')?.textContent||null);
    if(spots.length!==8||JSON.stringify(numbers)!==JSON.stringify(cells))throw Error('Position field and list disagree');
    const aria=diamond.getAttribute('aria-label');
    const grades=[...div.querySelectorAll('.card>.row>.small.muted')].filter(t=>t.textContent.startsWith('다재다능 ')).map(t=>t.textContent);
    if(grades.length!==2)throw Error('Missing versatility');
    if(r.unseen&&!r.reveal){
      if(numbers.some(Boolean)||/수비 \d/.test(aria)||grades.some(t=>!t.includes('?')))throw Error('Unscouted defensive grades '+JSON.stringify({numbers,aria,grades}));
    }else if(!numbers[POS_F.indexOf(q.pos)]||!/수비 \d/.test(aria))throw Error('Missing observed defense');
    return JSON.stringify({numbers,aria,grades});
  }
  function checkPositions(){
    for(const q of [unseenBat,bat,knownBat]){
      const old=q.r, fixed=scoutReport(q);
      const sample=v=>{
        q.r={...old,def:v,spd:v};
        const rp=scoutReport(q);
        const pos=positionView(q,rp), edit=positionView(q,edrRevealRep(q,rp));
        div.innerHTML=playerProfileOverview(q,rp,null,null,'');
        if(!div.querySelector('.posfit'))throw Error('Missing defensive list in player profile');
        const profile=[...div.querySelectorAll('.pf-place b,.posfit .rc:not(.q)')].map(e=>e.textContent).join('/');
        return {pos,edit,profile};
      };
      try{
        const a=sample(22), b=sample(74), known=q===knownBat;
        if((a.pos!==b.pos)!==known||(a.profile!==b.profile)!==known||a.edit===b.edit)throw Error('Position disclosure '+q.id);
        if(fixed.historical&&(!a.profile||!a.pos.includes('수비 ')))throw Error('Missing historical grades');
        if(fixed.unseen&&a.profile)throw Error('Profile contains unscouted defensive grades');
      }finally{q.r=old;}
    }
    div.innerHTML=pfReportTab(unseen);
    const none=div.querySelector('.pfr-cmp h3')?.textContent;
    if(!none?.includes('투수')||/불펜|선발/.test(none))throw Error('Assumed pitcher role '+none);
    div.innerHTML=pfReportTab(bat);
    if(div.querySelector('.pfr-k')?.textContent!=='이적 당시 능력')throw Error('Missing departure label');
    for(const sta of [30,65]){
      const saved={...scoutReport(pit),tools:scoutReport(pit).tools.map(t=>t.k==='sta'?{...t,cur:sta}:t)};
      div.innerHTML=pfPosCmp(pit,saved);
      if(!div.querySelector('.pfr-cmp h3')?.textContent.includes(sta===65?'선발 투수':'불펜 투수'))throw Error('Saved position comparison');
    }
  }
  function row(p){
    const r=scoutReport(p), tools=scoutShow(p,r).tools.map(t=>t.v);
    div.innerHTML=playerProfileOverview(p,r,null,null,'');
    const core=[...div.querySelectorAll('.pf-core-now')].map(t=>t.textContent);
    const rank=div.querySelector('.pf-teampos')?.textContent;
    const status=playerState(p,r).labels;
    if(p===unseen&&!status.includes('보직 미배정'))throw Error('Unknown role was derived from hidden stamina');
    const chart=div.querySelector('.pf-radar .radar')?.getAttribute('aria-label');
    const sug=pc2Sugg(p).map(x=>x.p.id);
    if(!p.isP)return {tools,core,rank,chart,sug};
    UI.pcmp=[p.id,ref.id];
    div.innerHTML=pcmpView();
    const two=div.querySelector('.pc2-tools .pc2-r:last-child .pc2-v.a')?.textContent;
    const vals=['stf','ctl','sta'].map(k=>String(dvG(ref.r[k],true)));
    const pr=[...div.querySelectorAll('.pc2-tools .pc2-r')].slice(0,3);
    if(pr.length!==3)throw Error('Missing pair rows');
    for(const [i,line] of pr.entries()){
      const left=line.querySelector('.pc2-v.a'),right=line.querySelector('.pc2-v.b');
      if(right.textContent!==vals[i])throw Error('1:1 '+right.textContent+' / '+vals[i]);
      const v=Number(left.textContent),w=Number(right.textContent);
      if(left.classList.contains('w')!==(v>w)||right.classList.contains('w')!==(v<w))throw Error('Wrong comparison winner');
    }
    UI.pcmp.push(bat.id);
    div.innerHTML=pcmpView();
    const three=[...div.querySelectorAll('table.pcmp tr')].find(tr=>tr.firstElementChild?.textContent==='구속')?.children[1].textContent;
    const read=label=>[...div.querySelectorAll('table.pcmp tr')].find(tr=>tr.firstElementChild.textContent===label)?.children[2].textContent.trim();
    if(!['구위','제구','체력'].every((k,i)=>read(k)===vals[i]))throw Error('Three-player grades');
    div.innerHTML=rosterTable([['투수',[ref]]],true,{public:true,keys:['t_stf','t_ctl','t_sta']});
    if(!['stf','ctl','sta'].every((k,i)=>div.querySelector('tbody .rtc-t_'+k)?.textContent.trim()===vals[i]))throw Error('Roster grades');
    div.innerHTML=rosterTable([['투수',[p,ref]]],true,{public:true,keys:['velo','t_stf','cur']});
    const roster=div.querySelector('tbody .rtc-velo')?.textContent;
    const vst=scoutReport(ref), refStf=vst.tools.find(t=>t.k==='stf');
    if(!refStf||!vst.exact)throw Error('Missing visible reference');
    const sorted=[['투수',[p,ref]]];
    for(const dir of [1,-1]){
      div.innerHTML=rosterTable(sorted,true,{public:true,keys:['velo'],sort:{k:'velo',dir}});
      const speeds=[...div.querySelectorAll('tbody .rtc-velo')].map(e=>e.textContent);
      const target=[roster,String(veloOf(ref))].sort((a,b)=>a==='-'?1:b==='-'?-1:dir*(Number(a)-Number(b)));
      if(JSON.stringify(speeds)!==JSON.stringify(target))throw Error('Roster order '+speeds+' / '+target);
    }
    UI.findSort='velo'; UI.findNT='show'; UI.findTeam=String(p.team); tcFind();
    const order=UI._findPool.findIndex(q=>q.id===p.id);
    return {tools,core,rank,status,chart,sug,two,three,roster,order};
  }
  const out=[];
  for(const scale of ['100','2080']){
    G.cfg={...G.cfg,scale};
    checkPositions();
    for(const [role,p] of [['unseen',unseen],['formerP',pit],['formerB',bat],['known',seen]]){
      const real=p.r;
      const see=grade=>{
        p.r=Object.fromEntries(Object.entries(real).map(([k,v])=>[k,typeof v==='number'?grade:v]));
        const before=JSON.stringify(p.r);
        const result=row(p);
        if(before!==JSON.stringify(p.r))throw Error('Comparison changed the player');
        return result;
      };
      try{
        const saved=scoutReport(p);
        const low=see(22),high=see(74);
        const delta=Object.keys(low).filter(k=>JSON.stringify(low[k])!==JSON.stringify(high[k]));
        if(role==='known'){
          if(!delta.includes('core')||!delta.includes('two')||!delta.includes('roster'))throw Error('A visible player must still update');
        }else{
          if(delta.length)throw Error(role+' changed with hidden attributes '+delta.join(', '));
          if(p.isP&&low.order<0)throw Error('Missing from trade search');
          if(role==='unseen'){
            if(low.two!=='?'||low.three!=='-'||low.roster!=='-'||low.sug.length||low.core.length||low.chart)throw Error('Unobserved '+JSON.stringify(low));
          }else{
            const grades=saved.tools.map(t=>t.cur);
            if(!saved.historical||!saved.exact||!low.chart||!low.core.length||JSON.stringify(low.tools)!==JSON.stringify(grades))throw Error(role+' missing recorded tools');
            const keys=p.isP?['stf','ctl','sta']:['con','pow','eye','spd','def','vit'];
            const expected=keys.map(k=>String(dvG(saved.tools.find(t=>t.k===k).cur,true)));
            if(JSON.stringify(low.core)!==JSON.stringify(expected))throw Error(role+' missing recorded grades '+low.core);
            if(p.isP){
              const view={...p,r:{...p.r,stf:saved.tools.find(t=>t.k==='stf').cur}};
              if(low.roster!==String(veloOf(view))||low.two!==veloOf(view)+'km'||low.three!==veloRangeTxt(view,view.r.stf))throw Error('Former club velocity '+JSON.stringify(low));
            }
            const revealed=edrRevealRep(p,saved);
            if(!scoutShow(p,revealed).tools.every(t=>t.v===74))throw Error('Editor reveal did not use live tools');
          }
        }
        out.push({scale,role,delta});
      }finally{p.r=real;}
    }
  }
  return {out,pit:pit.id,unseen:unseen.id,ref:ref.id};
}
async function open(page,id){ await page.evaluate(id=>{ closeSheets(); UI.pfDet=false; A.player(id); A.ptab('abil'); },id); await wait(600); }
const layout=page=>page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.documentElement.scrollHeight,innerHeight]);
(async()=>{
  fs.mkdirSync(outDir,{recursive:true});
  const server=await startHtmlServer(path.resolve(file));
  const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{ for(const dev of ['pc','m']){ const phone=dev==='m';
      const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone}); const errs=[];
      page.on('pageerror',e=>errs.push(e.message));
      await page.route('https://**/*',r=>r.abort()); await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
      page.setDefaultTimeout(600000);
      console.log(dev,'boot',JSON.stringify(await page.evaluate(boot,30)));
      if(!phone){ const D=await page.evaluate(data);
        assert.ok(![...D.ob,...D.op].some(r=>/당겨치기|땅볼 성향/.test(r[1])),'pull/ground-ball left as a 1-100 row');
        const tb=D.ob.filter(r=>r[0]==='성향'), tp=D.op.filter(r=>r[0]==='성향'); assert.ok(tb.length===4&&tb.every(r=>r[3]==='t')&&tp.length===1,'tendency rows '+JSON.stringify(tb));
        assert.ok(D.ob.some(r=>r[1]==='타구 방향'&&/(당겨치기|밀어치기|보통)( · \d+%)?$/.test(r[2])),'spray label '+JSON.stringify(tb));
        const v=D.op.find(r=>r[1]==='구속(km/h)'); assert.equal(v[2],D.velo[0]+'~'+D.velo[1]);
        assert.ok(D.same&&D.diff>=5&&D.engine,'fog '+JSON.stringify({same:D.same,diff:D.diff,engine:D.engine}));
        console.log('tendency',JSON.stringify(tb),JSON.stringify(tp),'velo',v[2],'fog rows',D.diff); }
      const ids=await page.evaluate(()=>window.__ids);
      const report=await page.evaluate(reportChecks);
      for(const row of report.checks)assert.ok(row.precise&&row.ranks&&row.same&&row.speed&&row.best&&row.grades&&row.pure&&row.defense,'shared report '+JSON.stringify(row));
      console.log(dev,'PASS scouting estimates, active out pitch, velocity range and defense on both scales');
      for(const [k,id] of [['own-bat',ids.ob],['own-pit',ids.op],['other-bat',ids.xb],['other-pit',report.id]]){
        await open(page,id);
        if(k.endsWith('-pit')){
          const ok=await page.evaluate(id=>{
            const p=G.players[id],rp=scoutReport(p),sn=scoutShow(p,rp);
            const tools=rp.tools.map(t=>({...t,cur:rp.exact?p.r[t.k]:t.cur}));
            const rows=detailOf(p,{...rp,tools}).groups.find(g=>g[0]==='구종')[1];
            const expected=rows.filter(r=>!r[0].endsWith(' · 보유')).map(r=>r[0].split(' · ')[0]+' '+showRg(sn.rg(r[1])));
            const items=[...document.querySelectorAll('.pf-insights .pf-status .pill')].map(e=>e.textContent.trim());
            return expected.length>0&&expected.every(x=>items.includes(x));
          },id);
          assert.ok(ok,k+' active pitch grades disagree');
        }
        // Old: secondary per-tool futures on desktop and a phone toggle.
        // New: current visible values only, including the scouted ranges.
        const st=await page.evaluate(id=>{ const det=[...document.querySelectorAll('.pf-attributes .pf-attribute-row.det')], vis=e=>!!e.getClientRects().length;
          const player=G.players[id],rp=scoutReport(player),ss=scoutShow(player,rp);
          const keys=player.isP?['stf','ctl','sta']:['con','pow','eye','spd','def','vit'];
          const expected=keys.map(k=>{const t=rp.tools.find(x=>x.k===k);return String(showRg(ss.rg(rp.exact&&!scoutSaved(rp)&&!rp.historicalTools?player.r[k]:t.cur)));});
          const panel=document.querySelector('.pf-radar');
          const overlap=[panel,...panel.querySelectorAll('.pf-core-grid,.pf-core-cell,.pf-core-now,.pf-core-cell>span,.pf-rd-key')]
            .filter(e=>vis(e)&&e.scrollWidth>e.clientWidth+1).map(e=>e.className+' '+e.scrollWidth+'/'+e.clientWidth);
          const values=[...panel.querySelectorAll('.pf-core-cell .pf-core-now')].filter(vis).map(e=>e.textContent);
          const area=panel.querySelector('.rd-area'),ref=panel.querySelector('.rd-ref'),style=getComputedStyle(area);
          // Owner 12-15: opaque blue → five bands. The reference must still
          // stay behind the white outline, with both strokes clipped together.
          const edge=panel.querySelector('.rd-ref-edge'),rings=panel.querySelectorAll('.rd-ring');
          const clip=panel.querySelector('clipPath'),cut=clip?.querySelector('path');
          const before=(a,b)=>a&&b&&!!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);
          return {det:det.length,detVis:det.filter(e=>vis(e)&&!e.classList.contains('dom')).length,tend:!!document.querySelector('.pf-attribute-group[data-group="성향"]'),
            values,expected,overlap,future:!!panel.querySelector('.pf-core-fut,.pf-core-tg,[data-a="pfCorePot"]')||panel.textContent.includes('잠재'),
            bands:style.fill!=='none'&&style.fill!=='transparent'&&+style.fillOpacity===1&&+style.opacity===1&&
              style.stroke==='rgb(255, 255, 255)'&&area.points.length===6&&!panel.querySelector('.rd-axis circle'),
            clipped:cut?.getAttribute('clip-rule')==='evenodd'&&cut.getAttribute('d').includes(area.getAttribute('points'))&&
              edge.parentNode===ref.parentNode&&ref.parentNode.getAttribute('clip-path')==='url(#'+clip.id+')',
            ref:rings.length===5&&before(rings[4],edge)&&before(panel.querySelector('.rd-spokes'),edge)&&
              before(edge,ref)&&before(ref,area)&&before(area,panel.querySelector('.rd-axis'))&&
              edge.getAttribute('points')===ref.getAttribute('points')&&getComputedStyle(ref).strokeDasharray!=='none'};
        },id);
        assert.ok(st.det>0&&st.detVis===0&&st.tend,k+' fold/tendency '+JSON.stringify(st));
        assert.deepEqual(st.values,st.expected,k+' current grades');
        assert.deepEqual(st.overlap,[],k+' radar labels or grades spill out');
        assert.ok(!st.future&&st.bands&&st.clipped&&st.ref,k+' radar and reference '+JSON.stringify(st));
        let L=await layout(page); assert.ok(L[0]<=L[1],k+' horizontal overflow '+L); if(!phone)assert.ok(L[2]<=L[3],k+' PC page scroll '+L);
        fs.writeFileSync(path.join(outDir,`${k}-${dev}.png`),await page.screenshot());
        if(k==='own-bat'){ await page.evaluate(()=>A.pfDet()); await wait(400);
          const n=await page.evaluate(()=>[...document.querySelectorAll('.pf-attributes .pf-attribute-row.det')].filter(e=>e.getClientRects().length).length); assert.ok(n>0,'세부 does not unfold');
          L=await layout(page); assert.ok(L[0]<=L[1],'overflow after 세부 '+L); if(!phone)assert.ok(L[2]<=L[3],'PC page scroll after 세부 '+L);
          fs.writeFileSync(path.join(outDir,`${k}-detail-${dev}.png`),await page.screenshot());
          if(phone){ await page.evaluate(()=>A.pfDet()); await wait(400);
            const e=page.locator('.pf-radar');await e.scrollIntoViewIfNeeded();await wait(200);
            assert.equal(await e.locator('.pf-core-now:visible').count(),6,'one grade per core tool after folding');
            fs.writeFileSync(path.join(outDir,`${k}-radar-${dev}.png`),await page.screenshot()); } } }
      /* compare screen: velocity range in the table */
      await page.evaluate(()=>{ const I=window.__ids, P=G.players; const p2=Object.values(P).find(q=>q.isP&&!q.prospect&&q.team!=null&&q.team!==G.user&&scoutReport(q).tools?.some(t=>t.k==='stf'&&Number.isFinite(t.cur))); closeSheets(); UI.pcmp=[I.op,p2.id,I.ob]; A.pcmpOpen(); }); await wait(600);
      const vt=await page.evaluate(()=>{ const r=[...document.querySelectorAll('table.pcmp tr')].find(tr=>tr.firstElementChild&&tr.firstElementChild.textContent==='구속'); return r?[...r.children].slice(1).map(td=>td.textContent):null; });
      assert.ok(vt&&/^\d+~\d+km$/.test(vt[0])&&/^\d+~\d+km$/.test(vt[1]),'compare velocity '+vt);
      const L=await layout(page); assert.ok(L[0]<=L[1],'compare overflow '+L);
      fs.writeFileSync(path.join(outDir,`compare-${dev}.png`),await page.screenshot());
      const held=await page.evaluate(reportHistoryChecks);
      assert.equal(held.out.length,8);
      await open(page,held.pit);
      assert.ok((await page.locator('.pf-overview').innerText()).includes('이적 당시'));
      assert.match(await page.locator('.pf-radar .pf-rd-key').innerText(),/이적 당시/);
      assert.equal(await page.locator('.pf-radar .pf-core-fut,.pf-radar [data-a="pfCorePot"]').count(),0);
      assert.ok(await page.locator('.pf-radar').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'former-player key too wide');
      await page.evaluate(({unseen,ref})=>{ closeSheets(); UI.pcmp=[unseen,ref]; A.pcmpOpen(); },held);
      const cell=page.locator('.pc2-tools .pc2-r:last-child .pc2-v.a');
      assert.equal(await cell.innerText(),'?');
      const size=await layout(page);
      assert.ok(size[0]<=size[1]&&(phone||size[2]<=size[3]),'1:1 compare overflow '+size);
      fs.writeFileSync(path.join(outDir,`unseen-${dev}.png`),await page.screenshot());
      console.log(dev,'PASS unseen, former, observed and editor view on both scales');
      assert.deepEqual(errs,[],'page errors'); console.log(dev,'ok');
      await page.close(); } }
  finally{ await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
