'use strict';
// Browser-only checks for the same game's current and initial season.
// Run from capture-pitch-metrics-1212.cjs --check.
const path=require('node:path');
const assert=require('node:assert/strict');

// The open player sheet can be replaced between font loading and the
// screenshot's scroll step. Resolve the locator again only for that race.
async function capture(locator,file){
  for(let attempt=1;;attempt++){
    await locator.waitFor({state:'visible',timeout:6000});
    try{return await locator.screenshot({path:file});}
    catch(e){if(attempt>=3||!e.message.includes('not attached to the DOM'))throw e;}
  }
}

function checkGeometry(){
  const check=(x,s)=>{if(!x)throw Error('Spray: '+s);};
  const b=G.players[window.__bt], old=FO_RNG, before=JSON.stringify(b);
  const hits=s=>(s?.points||[]).filter(pt=>['1B','2B','3B','HR'].includes(pt[1]));
  const previous=Object.values(G.players).filter(p=>!p.isP&&p.hist?.some(h=>h.y===G.year-1&&h.lvl==='1군'))
    .map(p=>({p,s:analysisSpr(p,G.year-1)})).filter(x=>x.s?.points?.length&&x.s.points.every(pt=>pt.length===2));
  const current=hits(analysisSpr(b,G.year));
  check(previous.length>20&&current.length>0&&current.every(pt=>Number.isFinite(pt[2])&&Number.isFinite(pt[3])),'need recorded and position-only seasons');
  const gaps=rows=>[-1,1].map(d=>rows.filter(r=>d*r.angle>=12&&d*r.angle<=24&&['CF','LF','RF'].includes(r.pos)).length);
  const rows=previous.flatMap(({p,s})=>analysisSprayPoints(p,{y:s.y,s}).filter(t=>t.o!=='OUT'));
  const deep=rows.filter(r=>r.o==='2B'||r.o==='3B');
  check(rows.every(r=>r.estimated&&Math.abs(r.angle)<=45&&r.depth>0&&(r.o==='HR'?r.depth>100:r.depth<=100)),'legacy bounds');
  for(const pos of ['C','P','1B','2B','SS','3B']){
    const [left,right]=SPRA_Z[pos];
    for(let i=0;i<30;i++){
      const [a,d]=analysisSprayEstimate(pos,'2B',b.id,G.year,i);
      check(a>=left&&a<=right&&d>50&&d<=100,'old double left the recorded infield sector '+pos);
    }
  }
  check(gaps(rows).every(n=>n>rows.length*.06)&&gaps(deep).every(n=>n>deep.length*.12),'missing alleys in historical diagram');
  check(new Set(rows.filter(r=>r.o==='HR').map(r=>Math.round(r.depth))).size>=10,'identical historical HR distances');
  const countRows=s=>analysisSprayPoints(b,{y:G.year,s});
  const points=[['RF','2B',-18,87],['LF','3B',17,92],['CF','1B',0,57],['LF','HR',-44,163],
    ['CF','HR',0,172],['CF','OUT',0,63],['LF','1B'],['RF','HR'],['LF','2B',-19,null],
    ['C','OUT',168,12],['1B','OUT',54,30],['LF','OUT',-49,78]];
  const s={points,z:{CF:[300]}}, fixture=JSON.stringify(s);
  try{
    FO_RNG=()=>{throw Error('Chart consumed RNG');};
    const wide=countRows(s), again=countRows(JSON.parse(fixture));
    check(JSON.stringify(wide)===JSON.stringify(again)&&JSON.stringify(s)===fixture,'unstable display or save mutation');
    check(wide.slice(0,6).every((r,i)=>!r.estimated&&r.angle===points[i][2]&&r.depth===points[i][3]),'recorded coordinate replaced by fielder');
    check(wide[8].angle===-19&&wide[8].estimated,'partial row');
    check(wide.filter(r=>r.foulOut).length===3&&wide.slice(9).every(r=>r.foulOut&&!r.estimated),'caught foul markers');
    const malformed=countRows({points:[['LF','1B',-52,50],['1B','OUT',61,null],['C','OUT',190,7],['LF','OUT',-54,108]]});
    check(malformed.every(r=>!r.foulOut&&r.estimated&&Math.abs(r.angle)<=45),'invented foul');
    const rolled=countRows({z:{CF:[301]},points:[...points.slice(1),['CF','1B',6,44]]});
    check(wide[6].angle===rolled[5].angle&&wide[6].depth===rolled[5].depth,'old dot moved as window rolled');
    const root=document.createElement('div');
    root.innerHTML=analysisDots(b,{y:G.year,s});
    const svg=root.querySelector('svg'), [x,y,w,h]=svg.getAttribute('viewBox').split(' ').map(Number);
    const dots=[...svg.querySelectorAll('circle')];
    check(dots.length===8&&dots.filter(d=>d.hasAttribute('stroke')).length===3,'hits or estimate markers');
    for(const [i,d] of dots.entries()){
      const [cx,cy,r]=['cx','cy','r'].map(k=>Number(d.getAttribute(k)));
      check(cx-r>=x&&cx+r<=x+w&&cy-r>=y&&cy+r<=y+h,'long HR clipped');
      if(i<5){
        const a=Math.atan2(cx,-cy)*180/Math.PI;
        check(Math.abs(a-points[i][2])<.01,'angle changed when plotted');
        const f=122-23*Math.pow(Math.abs(a)/45,1.3);
        check(Math.abs(Math.hypot(cx,cy)/f*100-points[i][3])<.02,'depth changed when plotted');
      }
    }
    check(dots[0].textContent.includes('좌중간')&&dots[1].textContent.includes('우중간'),'both alleys named');
    check(!svg.textContent.includes('파울 아웃'),'foul among hits');
    const all=document.createElement('div');
    all.innerHTML=analysisSpraySvg(wide,'all');
    const field=all.querySelector('svg'), bounds=field.getAttribute('viewBox').split(' ').map(Number);
    const catches=[...field.querySelectorAll('circle')].filter(d=>d.textContent.includes('파울 아웃'));
    check(field.querySelectorAll('circle').length===points.length&&catches.length===3,'all batted balls');
    for(const [i,d] of catches.entries()){
      const [cx,cy,r]=['cx','cy','r'].map(k=>Number(d.getAttribute(k)));
      check(cx-r>=bounds[0]&&cx+r<=bounds[0]+bounds[2]&&cy-r>=bounds[1]&&cy+r<=bounds[1]+bounds[3],'foul catch clipped');
      check(Math.abs(cx)>-cy&&Math.abs(Math.atan2(cx,-cy)*180/Math.PI-points[9+i][2])<.04,'foul catch moved into fair territory');
    }
    check(catches[0].textContent.includes('홈 뒤')&&catches[0].textContent.includes('포수'),'catcher behind plate');
    const tracked=document.createElement('div');
    tracked.innerHTML=bxSpray({...b,spr:{...s,y:G.year}},G.year);
    // old→new: terminal contacts include caught fouls, still five recorded hits.
    const official=[...tracked.querySelectorAll('.bx-spray circle.bx-d:not(.out):not(.fo)')];
    const recorded=[...tracked.querySelectorAll('.bx-spray circle.bx-d.fo')];
    check(recorded.length===3&&tracked.textContent.includes('파울 아웃 3')&&tracked.querySelectorAll('circle.bx-d.out').length===1,'tracking catch count');
    check(recorded.every((d,i)=>['cx','cy'].every(k=>d.getAttribute(k)===catches[i].getAttribute(k))),'foul positions across tabs');
    check(official.length===5&&tracked.innerText.includes('좌표 없는 3개 제외'),'estimates in tracking tab');
    check(official.every((pt,i)=>['cx','cy'].every(k=>pt.getAttribute(k)===dots[i].getAttribute(k))),'different positions across tabs');
    const positions=document.createElement('div');
    positions.innerHTML=sprayCard(b,{y:G.year,z:{P:[1,1,0,0],C:[1,0,0,0],RF:[2,1,1,0]},t:{GB:[4,2]}});
    const shares=[...positions.querySelectorAll('.spr-z tbody tr')].filter(t=>Number(t.cells[1].textContent)>0);
    check(shares.length===3&&shares.map(t=>t.cells[2].textContent).sort().join(',')==='25%,25%,50%','pitcher/catcher omitted from denominator');
    check(analysisFouls({fouls:7,inplay:9}).includes('43.8%')&&!analysisFouls({fouls:5})&&analysisFouls({fouls:0,inplay:0}).includes('—'),'foul denominator');
    const sharesF=analysisFouls({fouls:7,inplay:9,foulOuts:2});
    check(['43.8%','일반 파울 7개 / 컨택 16개','페어 타구 7개','파울 아웃 2개'].every(t=>sharesF.includes(t)),'foul counted twice');
    check(!analysisFouls({fouls:7,inplay:9}).includes('파울 아웃')&&!analysisFouls({fouls:0,inplay:1,foulOuts:2}),'absent or invalid foul detail');
    check(!analysisDots(b,{y:G.year,s:{points:[['CF','OUT',0,60]]}}).includes('<circle'),'out among hits');
    check(JSON.stringify(b)===before,'player mutation');
  }finally{FO_RNG=old;}
  const prior=previous.sort((a,b)=>Math.abs(hits(a.s).length-95)-Math.abs(hits(b.s).length-95))[0];
  const s0=analysisSpr(b,G.year);
  return {id:b.id,y:G.year,recorded:current.length,total:s0.points.length,foulOuts:s0.points.filter(pt=>Math.abs(pt[2])>45).length,oldId:prior.p.id,old:hits(prior.s).length,
    oldTotal:prior.s.points.length,oldAlley:gaps(rows),oldDeep:gaps(deep),oldSample:rows.length};
}

async function checkSpray(page,dev,outDir){
  const data=await page.evaluate(checkGeometry);
  console.log(dev,'spray sample',JSON.stringify(data));
  const card=page.locator('.pf-screen .card:has(.an-spray-head)');
  const select=async(id,y)=>{
    await page.evaluate(([id,y])=>{closeSheets(); A.player(id); A.ptab('analysis'); A.analysisY(y);},[id,y]);
    await card.waitFor({state:'visible',timeout:6000});
  };
  const button=mode=>card.locator('[data-a="analysisSpray"][data-v="'+mode+'"]');
  const verify=async (file,count,old,mode)=>{
    await card.evaluate(e=>e.scrollIntoView({block:'center'}));
    await page.waitForTimeout(180);
    await capture(card,path.join(outDir,'spray-'+file+'-'+dev+'.png'));
    const view=await card.evaluate(el=>{
      const svg=el.querySelector('svg.an-field'),screen=document.querySelector('.pf-screen');
      const over=[el,screen,document.documentElement].map(x=>x.scrollWidth-x.clientWidth);
      const fouls=el.querySelector('.an-contact'), r=batPitchRow(window.__bt,G.year);
      if(UI.analysisY===G.year&&(!r?.fouls||!fouls||!fouls.innerText.includes((100*r.fouls/(r.inplay+r.fouls)).toFixed(1)+'%')))throw Error('Displayed foul share');
      if(UI.analysisY===G.year-1&&fouls)throw Error('Leaked current pitch stats into initial year');
      return {n:svg?.querySelectorAll('circle').length,est:svg?.querySelectorAll('circle[stroke]').length,
        text:el.innerText,over,scroll:document.documentElement.scrollHeight-innerHeight,tagged:!!el.querySelector('.an-spray-note')};
    });
    assert.equal(view.n,count,view.text);
    assert.equal(view.est,old?count:0,view.text);
    assert.equal(view.tagged,old);
    if(!old&&mode==='all'&&data.foulOuts)assert.ok(view.text.includes('파울 아웃 '+data.foulOuts),view.text);
    assert.ok(view.over.every(n=>n<=1)&&(dev!=='pc'||view.scroll<=1),JSON.stringify(view));
    assert.ok(!/NaN|undefined|Infinity/.test(view.text));
    assert.equal(await button(mode).getAttribute('aria-pressed'),'true');
  };
  await select(data.id,data.y);
  const zones=page.locator('.pf-screen .an-grid .card:has(.spr-g)');
  await zones.evaluate(e=>e.scrollIntoView({block:'start'}));
  await capture(zones,path.join(outDir,'spray-zones-'+dev+'.png'));
  const zoneCheck=await zones.evaluate(e=>{
    const table=e.querySelector('table.spr-z'),t=table.closest('.tw');
    const n=Array.from(table.tBodies[0].rows).reduce((sum,row)=>sum+Number(row.cells[1].textContent),0);
    return [n,t.scrollWidth-t.clientWidth,t.clientWidth];
  });
  assert.equal(zoneCheck[0],data.total);
  assert.ok(zoneCheck[1]<=1&&zoneCheck[2]>=270,'clipped zone table '+zoneCheck);
  await verify('hits',data.recorded,false,'hits');
  await button('all').click({timeout:5000});
  await verify('all',data.total,false,'all');
  await select(data.oldId,data.y-1);
  await verify('prior-all',data.oldTotal,true,'all');
  await button('hits').click({timeout:5000});
  await verify('prior-hits',data.old,true,'hits');
  await button('all').click({timeout:5000});
  await page.reload({timeout:120000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
  assert.equal(await page.evaluate(()=>analysisSprayMode()),'all');
  console.log('PASS',dev,'hits/all, previous/current, coordinates, foul denominator, storage');
}
module.exports=checkSpray;
