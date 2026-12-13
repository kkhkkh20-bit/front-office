// Run the trade desk in a disposable browser using the same team across views.
// No real save, network calls, acceptance or rejection of an offer.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {reviewBrowser,reviewMeasure}=require('./ui-review-1213.cjs');

function seedOffers(){
  // Real inbound proposal with two willing clubs. The test world has no
  // mutually acceptable pick-only deal, so cover pick rendering separately.
  autoSet('tro',false);
  withRng(892,()=>slotsHold(()=>{
    for(let i=0;i<8&&!G.offers.length;i++){
      for(const t of G.teams){
        if(t.id!==G.user)aiOfferFrom(t);
        if(G.offers.length)break;
      }
    }
  }));
  const offer=G.offers[0];
  if(!offer||offerBlockMsg(offer,true)||!outgoingOfferAccepted(offer))
    throw Error('Expected a usable AI proposal');
  const core=myCoreIds();
  const mine=domestic(G.user).filter(p=>!core.has(p.id)&&!offer.get.includes(p.id)&&tradeEligible(p,{}))
    .sort((a,b)=>ovr(b)-ovr(a)).slice(0,4);
  for(const [i,p] of mine.entries()){
    blockAdd(p.id);setBlkWant(p.id,i<2?'pick':'any',null);
  }
  const others=Object.values(G.players).filter(p=>p.team!=null&&p.team!==G.user&&!p.ys&&!p.foreign&&!p.aiListed&&p.r).slice(0,3);
  others.forEach((p,i)=>{p.aiListed=true;p.aiLd=G.day-i-2;p.aiUrg=i===0;});
  return {mine:mine.length,offers:G.offers.length,others:others.length,
    players:[...offer.give,...offer.get].map(i=>G.players[i].name)};
}
function inspectSpecialRows(){
  const mine=Object.values(G.players).find(p=>p.r&&p.team===G.user);
  const other=Object.values(G.players).find(p=>p.r&&p.team!=null&&p.team!==G.user);
  const body=document.createElement('div'),arch=G.arch,cfg=G.cfg;
  const id=10000007, problems=[];
  try{
    // A trade might reference a retired player or just a draft name. Neither
    // one should be attributed to the player's current team at render time.
    G.arch={...arch,[id]:{...mine,id,retired:true}};
    for(const scale of ['100','2080']){
      G.cfg={...cfg,scale};
      body.innerHTML=trhItems({get:[{id,n:'과거 선수'},{n:'지명 선수',dr:true}]});
      if(body.querySelector('.pm-o')?.textContent!==String(dv(ovr(G.arch[id])))||
         body.querySelector('.pm-heading b')?.textContent!=='과거 선수'||
         !body.querySelector('.trh-po')?.textContent.includes('은퇴')||
         !body.textContent.includes('지명 선수 (지명)')||body.querySelectorAll('.trade-result').length!==1||
         body.querySelector('.trade-result-club'))problems.push('historical row or rating '+scale);
    }
    const pick=pkHeldF(other.team)[0];
    body.innerHTML=offerSum({get:[mine.id],give:[],from:other.team,pk:{give:[],get:[pick],y:pkYear()}});
    if(!pick||!/지명권/.test(body.textContent)||/받는 선수 0/.test(body.textContent)||
      !body.querySelector('.of-side.in')?.textContent.includes('지명권'))problems.push('pick-only offer');
    for(const cash of [100,-100,0]){
      body.innerHTML=offerSum({get:[mine.id],give:[other.id],cash,pk:null});
      const find=s=>body.querySelector('.of-side.'+s+' .trade-result')?.dataset.v;
      if(find('in')!==String(other.id)||find('out')!==String(mine.id))problems.push('player direction');
      const amount=s=>body.querySelector('.of-side.'+s+' .of-lab')?.textContent.includes('현금 '+money(Math.abs(cash)));
      if(amount('in')!==(cash<0)||amount('out')!==(cash>0)||
         (body.textContent.match(/현금/g)||[]).length!==Number(!!cash))problems.push('cash direction '+cash);
    }
  }finally{G.arch=arch;G.cfg=cfg;}
  return problems;
}
function inspectTrade(){
  const root=document.querySelector('.trade-workspace');
  const box=n=>n.getBoundingClientRect(),all=s=>[...root.querySelectorAll(s)].filter(n=>n.offsetWidth);
  const problems=[],cols=[...root.querySelectorAll('.fnd-t thead th')].map(t=>t.textContent),profiles=[];
  const mobile=innerWidth<700;
  for(const row of all('.trade-result')){
    const face=row.querySelector('.av'),name=row.querySelector('.pm-heading b'),rating=row.querySelector('.pm-o');
    const r=box(row),a=box(face),b=box(name),c=box(rating);
    const visible=target=>target.scrollWidth<=target.clientWidth+1;
    if(!visible(row)||!visible(name)||b.left<a.right||b.right>c.left+.1||c.right>r.right)problems.push('player '+name.textContent+' '+row.scrollWidth+'/'+row.clientWidth);
    if(row.querySelector('button,select'))problems.push('child action nested in profile');
    if(!row.matches('[data-rowtap][data-a=player][tabindex="0"]'))problems.push('no profile action');
    if(!row.closest('.trh-r')&&!row.querySelector('.trade-result-club'))problems.push('no team '+name.textContent);
    if(mobile)profiles.push([a.left,a.width,b.left,innerWidth-c.right].map(Math.round));
  }
  // A table can page the data columns, but never the player's identity or controls.
  for(const table of all('.fnd-t')){
    const parent=table.parentElement;
    if(table.offsetWidth>parent.clientWidth+2)problems.push('table wider than panel');
    for(const row of table.rows){
      const start=row.cells[0],end=row.cells[row.cells.length-1];
      if(!start.offsetWidth||!end.offsetWidth||box(end).right>box(parent).right+1)problems.push('missing identity or action');
      if(end.classList.contains('trade-table-actions')&&
        [...end.querySelectorAll('button')].some(b=>!b.offsetWidth||b.scrollWidth>b.clientWidth+1||box(b).right>box(end).right+1))problems.push('clipped PC action');
    }
  }
  for(const bar of all('.trade-task-tools')){
    const controls=[...bar.querySelectorAll(':scope>button,:scope>label select,:scope>.trade-extra>[data-mmenu]')].map(box);
    const [a,b]=controls;
    if(controls.length!==2||Math.abs(a.width-b.width)>1||Math.abs(a.height-b.height)>1||
        Math.abs(a.y-b.y)>1||a.right>b.left+.5||b.right>box(bar).right+1||bar.scrollWidth>bar.clientWidth+1)
      problems.push('toolbar alignment '+controls.map(c=>[c.x,c.width]).join(' '));
  }
  for(const group of all('.of-btns,.trade-packages .deal>.row:not(:empty),.trade-packages .mko>.row:not(:empty)')){
    const controls=[...group.querySelectorAll('button')].map(box);
    if(controls.some(c=>Math.abs(c.width-controls[0].width)>1||c.right>box(group).right+1||c.height>34||Math.abs(c.height-controls[0].height)>1))
      problems.push('offer/package actions wrap or overflow');
  }
  const active=all('.trade-workspace button,.trade-workspace select,.trade-workspace summary');
  for(const button of active){
    const r=box(button);
    if(button.closest('.tw,.fbar-p,.mmenu-p')||button.classList.contains('hi-i'))continue;
    if(r.left<-.5||r.right>innerWidth+.5||button.scrollWidth>button.clientWidth+1)problems.push([button.dataset.a||button.className,r.x,r.width,button.scrollWidth]);
  }
  for(const stat of all('.trade-result .pm-stat')){
    if(stat.scrollWidth>stat.clientWidth+1||box(stat).height>parseFloat(getComputedStyle(stat).lineHeight)+1)
      problems.push('split season stat '+stat.textContent);
  }
  for(const controls of all('.trade-sell-actions')){
    const [l,r]=[...controls.children].map(box);
    if(Math.abs(l.width-r.width)>1||l.right>r.left)problems.push('sell actions');
  }
  const tasks=[...document.querySelectorAll('[data-a="secgo"][data-v^="trade|"]')].filter(e=>e.offsetWidth).map(e=>e.textContent.trim());
  return {profiles,cols,problems,tasks,rows:all('.trade-result,.fnd-t tbody tr').length,offers:all('.of-card').length,
    tab:curSub('trade'),hiddenClipping:all('.trade-result .pm>span:not(.pm-o) i').filter(e=>e.textContent.trim()&&e.scrollWidth>e.clientWidth+1).map(e=>e.innerText)};
}
async function run(){
  const app=await reviewBrowser(process.env.HTML||'index.html'),out=process.env.SHOT_DIR;
  if(out)fs.mkdirSync(out,{recursive:true});
  const faults=[];
  try{
    for(const dims of [[[390,844],[320,667],[430,932]],[[1366,768],[1100,720],[768,1024]]]){
      const {page,go,settle,errors}=await app.prepare(...dims[0]);
      page.setDefaultTimeout(15000);
      const locate=q=>page.locator(q);
      const check=(v,msg)=>{if(!v){faults.push(msg);console.log('FAIL',msg);}};
      const populated=await page.evaluate(seedOffers);
      assert.ok(populated.offers&&populated.mine&&populated.others,JSON.stringify(populated));
      assert.deepEqual(await page.evaluate(inspectSpecialRows),[]);
      const routes=[['market','find'],['sell','value'],['block'],['sell','listed'],['market','listed'],['market','sug'],['market','req'],['sell','detail'],['hist']];
      for(const [width,height] of dims){
        await page.setViewportSize({width,height});await settle(300);
        let table,anchors;
        for(const [tab,mode] of routes){
          const tag='trade-'+tab+(['listed','sug','req','detail'].includes(mode)?'-'+mode:'')+'-'+width;
          await page.evaluate(([tab,mode])=>{
            UI.it=UI.it||{};if(mode)UI.it[tab==='market'?'mkv':'tsv']=mode==='detail'?'value':mode;
            UI.findM=mode==='detail'?domestic(G.user).filter(p=>!p.ys&&!p.noTrade).sort((a,b)=>ovr(b)-ovr(a))[2].id:null;
            UI.findT=null;
            if(mode==='req'){UI.rec={k:'LF',type:'now',age:'',sal:''};UI._rec=null;}
          },[tab,mode]);
          await go('trade:'+tab);
          if(mode==='req'){
            const run=locate('.trade-rec-form [data-a=rqGo]');
            if(!await run.isVisible())await locate('details.ws-filter-controls>summary').first().click();
            // Include the original, uncached search once when auditing performance.
            // Same browser, same initialized game, no mocks of valuations or filters.
            if(process.env.REPORT_PARITY==='1'&&width===390){
              console.log('Checking cached and direct scouting reports');
              const parity=await page.evaluate(()=>{
                const c={k:'LF',type:'now',age:0,sal:0};
                function read(fn){
                  const prev=FO_RNG;
                  let calls=0;
                  FO_RNG=()=>{calls++;return prev();};
                  try{
                    const clock=performance.now();
                    const val=fn(c);
                    return {ms:Math.round(performance.now()-clock),calls,val};
                  }finally{FO_RNG=prev;}
                }
                const baseline=JSON.stringify(G),cached=read(requestTradeReport);
                const clean=baseline===JSON.stringify(G),direct=read(recruitReport);
                return {cached,direct,clean,unchanged:baseline===JSON.stringify(G),released:!_rosM&&!_slHold};
              });
              console.log('Scouting report timings (ms)',parity.cached.ms,parity.direct.ms);
              assert.deepEqual(parity.cached.val,parity.direct.val,'same candidates, terms, reasons and ordering');
              assert.deepEqual([parity.cached.calls,parity.direct.calls],[0,0],'no calls to the main random stream');
              assert(parity.clean&&parity.unchanged&&parity.released,JSON.stringify({...parity,cached:null,direct:null}));
            }
            if(width===390){
              const cancelled=await run.evaluate(b=>{
                b.click();
                const busy=b.disabled&&b.ariaBusy==='true'&&b.textContent.includes('분석 중');
                const filter=b.parentElement.querySelector('select[data-v=k]');
                filter.value='CF';filter.dispatchEvent(new Event('change',{bubbles:true}));
                return busy;
              });
              await settle(450);
              check(cancelled&&await page.evaluate(()=>!UI._rec&&UI.rec.k==='CF'),tag+' pending report survived a filter change');
              const position=locate('.trade-rec-form select[data-v=k]');
              if(!await position.isVisible())await locate('details.ws-filter-controls>summary').first().click();
              await position.selectOption('LF');await settle(450);
              if(!await run.isVisible())await locate('details.ws-filter-controls>summary').first().click();
            }
            const started=Date.now();
            // Chromium can hold pointer-up until the deferred analysis finishes on a loaded runner.
            await run.click({timeout:60000});
            await page.waitForFunction(()=>!!UI._rec,null,{timeout:60000});
            await settle(420);
            const report=await page.evaluate(()=>({k:UI._rec?.k,type:UI._rec?.type,
              count:UI._rec?.list.length,released:!_rosM&&!_slHold}));
            check(report.k==='LF'&&report.type==='now'&&report.count>0&&report.released,tag+' failed request '+JSON.stringify(report));
            console.log('report',width,report.count,Date.now()-started,'ms including settle');
          }
          const m=await page.evaluate(inspectTrade),layout=await page.evaluate(reviewMeasure);
          if(out&&(width===390||width===1366||width===320))await page.screenshot({path:path.join(out,tag+'.png'),animations:'disabled'});
          check(m.tab===tab&&m.rows>0,tag+' no rows');
          check(m.tasks.join('|')==='선수 찾기|선수 제안|받은 제안|거래 기록',tag+' different tab labels '+m.tasks.join('|'));
          if(mode==='value'||mode==='find')check(m.rows===(width>=1100?18:10),tag+' page size '+m.rows);
          check(!m.problems.length&&!m.hiddenClipping.length,tag+' '+JSON.stringify(m.problems.concat(m.hiddenClipping).slice(0,4)));
          check(layout.x<=1&&layout.y<=1,tag+' page overflow');
          if(mode==='req'&&width===390){
            const hint=await page.evaluate(()=>{
              UI._rec={...UI._rec,list:[],hint:'현재 조건에 맞는 후보가 없습니다.'};render();return UI._rec.hint;
            });
            await settle(220);
            const msg=locate('.trade-packages .empty-state').first();
            check(await msg.isVisible()&&(await msg.innerText()).includes(hint),tag+' empty result hidden');
          }
          if(tab==='block'){
            check(m.offers===populated.offers,tag+' missing offer');
            const summary=await locate('.of-card').first().innerText();
            const more=locate('.trade-task-tools .trade-extra>[data-mmenu]');
            check(await more.getAttribute('aria-expanded')==='false',tag+' menu unexpectedly restored');
            await more.click();await settle(130);
            const canUse=await locate('.trade-extra .mmenu-p').evaluate(e=>{
              const b=e.getBoundingClientRect(),s=e.previousElementSibling.getBoundingClientRect();
              return (innerWidth<=700||Math.abs(b.width-s.width)<1)&&b.top>=0&&b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&[...e.querySelectorAll('button')].every(button=>{
                const r=button.getBoundingClientRect();
                return button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
              });
            });
            check(canUse,tag+' menu clipped or behind first offer');
            if(out&&width===390)await page.screenshot({path:path.join(out,'trade-extra-390.png')});
            if(width===390||width===1366){
              await locate('.trade-extra .mmenu-p [data-v="trade:report"]').click();await settle(350);
              check(/우리 트레이드 성적표/.test(await locate('main.content').innerText()),tag+' report not reached');
              await go('trade:block');
              check(await more.getAttribute('aria-expanded')==='false',tag+' menu covers offers on return');
              await more.click();
              await locate('.trade-extra .mmenu-p [data-a=tradeNews]').click();await settle(350);
              check(await page.evaluate(()=>curSub('trade')==='market'&&UI.it.mkv==='news'),tag+' trade news not reached');
            }else{
              await page.keyboard.press('Escape');
              check(await more.evaluate(b=>b.getAttribute('aria-expanded')==='false'&&b===document.activeElement),tag+' Escape focus');
            }
            check(populated.players.every(n=>summary.includes(n)),tag+' missing player in active offer');
          }
          if(width>=1100&&['find','value'].includes(mode)){
            table ||=m.cols;check(m.cols.length===11&&table.slice(0,10).join('|')===m.cols.slice(0,10).join('|'),tag+' different columns '+m.cols.join(','));
          }
          for(const current of m.profiles){
            anchors ||=current;
            if(current.some((v,i)=>Math.abs(v-anchors[i])>1)){check(false,tag+' profile anchors '+current+' expected '+anchors);break;}
          }
          console.log('checked',tag,m.rows,m.profiles[0]?.join('/')||m.cols.length);
        }
      }
      // Test actual navigation and secondary actions. Never finish a deal.
      await page.setViewportSize({width:dims[0][0],height:dims[0][1]});await settle(300);
      await page.evaluate(()=>{UI.it.tsv='value';UI.it.mkv='find';});await go('trade:sell');
      const chosen=await locate('.trade-sell-actions [data-a=findMine]').first().getAttribute('data-v');
      await locate('.trade-sell-actions [data-a=findMine]').first().click();await settle(480);
      check(await page.evaluate(id=>String(UI.findM)===id,chosen),'value action opens wrong player');
      await locate('[data-a=findMine][data-v=""]').first().click();await settle(480);
      await locate('.trade-sell-actions [data-a=toTradeGive]').first().click();await settle(480);
      check(await page.evaluate(id=>UI.trade?.give?.some(k=>String(k)===id),chosen),'negotiation action opens wrong draft');
      await go('trade:hist');
      const row=locate('.trade-result').first(),id=await row.getAttribute('data-v');
      await row.focus();await page.keyboard.press('Enter');await settle(420);
      check(await page.evaluate(id=>String(UI.sheet)===id,id),'keyboard profile target');
      assert.deepEqual(errors,[]);await page.close();
    }
    assert.deepEqual(faults,[]);
  }finally{await app.close();}
}
run().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
