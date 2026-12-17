// Disposable player UI checks. No game is saved or sent to a server.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {reviewBrowser,reviewMeasure}=require('./ui-review-1213.cjs');

function inspectStates(){
  const player=playersOf(G.user).find(p=>!p.isP), other=G.teams.find(t=>t.id!==G.user);
  const list=[],el=document.createElement('div');
  const raw=JSON.stringify(player);
  for(let v=-5;v<=5;v++){
    const p={...player,sf:{y:G.year,v:0,m:v/.9},fat:0,mor:60};
    el.innerHTML=condChip(p)+playerStateIcon(p,'cond');
    const full=el.querySelector('.p-state-cond'),chip=el.querySelector('.ca');
    const read=n=>n.querySelector('path').getAttribute('transform');
    const text=v>0?'+'+v:String(v);
    const rotation='rotate('+(v>=2?-90:v===1?-45:v>=-1?0:v===-2?45:90)+' 8 8)';
    if(!full||!chip||full.dataset.value!=v||full.textContent!==text||read(full)!==rotation||
        full.querySelector('svg').innerHTML!==chip.querySelector('svg').innerHTML||
        !chip.title.includes('('+text+')')||/#|NaN|undefined/.test(chip.title))list.push('condition '+v);
    const guest={...p,team:other.id};el.innerHTML=condChip(guest);
    if(/기분|피로|폼/.test(el.querySelector('.ca').title))list.push('opponent private data');
  }
  const faces=[12,30,45,65,80].map(mor=>{
    el.innerHTML=playerStateIcon({...player,mor},'mor');
    return el.querySelector('path').getAttribute('d');
  });
  if(new Set(faces).size!==5)list.push('mood icons');
  if(condChip({...player,team:null})||!condChip({...player,sf:{y:G.year}}).includes('정보 없음'))list.push('unknown data');
  if(JSON.stringify(player)!==raw)list.push('mutated player');
  return list;
}

function inspectControls(){
  const list=[];
  for(const n of document.querySelectorAll('.helpbtn,.hi-i,.cnd.ca,.p-state-cond,.p-state-mor,.pf-focus')){
    if(!n.offsetWidth||n.closest('svg'))continue;
    const box=n.getBoundingClientRect();
    if(n.matches('.pf-focus')){
      const bar=n.closest('.pf-section-title').getBoundingClientRect();
      if(box.left<bar.left-1||box.right>bar.right+1||box.bottom>bar.bottom+1)list.push('focus beyond bar');
      continue;
    }
    const svg=n.querySelector('svg');
    if(!svg||!n.getAttribute('aria-label')){list.push(n.className+' missing graphic or name');continue;}
    const b=svg.getBoundingClientRect(),c=n.querySelector('b')?.getBoundingClientRect();
    if(b.width<11||Math.abs(b.width-b.height)>1||b.top<box.top-1||b.bottom>box.bottom+1||
        b.left<box.left-1||b.right>box.right+1||(c&&b.right>c.left+.5))list.push(n.className+' icon dimensions '+[b.width,b.height,box.height].join('/'));
    if(!c&&(Math.abs((box.left+box.right-b.left-b.right)/2)>1||Math.abs((box.top+box.bottom-b.top-b.bottom)/2)>1))list.push(n.className+' center');
  }
  return [...new Set(list)];
}

function inspectPositionMap(){
  const box=document.querySelector('#sheet .pf-pos-mini');
  const player=G.players[window.reviewSeed.bat],source=[...box.childNodes];
  const issues=[],bounds=n=>n.getBoundingClientRect();
  function measure(key){
    const field=box.querySelector('.pf-diamond');
    if(!field){issues.push(key+' field missing');return;}
    const r=bounds(field);
    const marks=[...field.querySelectorAll('.pf-place')];
    if(!field.ariaLabel?.includes('주 포지션')||marks.length!==8||field.querySelectorAll('.is-main').length!==1)
      issues.push(key+' position labels');
    for(const [i,marker] of marks.entries()){
      const a=bounds(marker);
      if(a.left<r.left-1||a.top<r.top-1||a.right>r.right+1||a.bottom>r.bottom+1)
        issues.push(key+' marker outside '+marker.textContent.trim());
      for(const next of marks.slice(i+1)){
        const b=bounds(next);
        if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+.5&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+.5)
          issues.push(key+' marker overlap '+marker.textContent.trim()+' '+next.textContent.trim());
      }
      const rating=marker.querySelector('b');
      if(parseFloat(getComputedStyle(marker).fontSize)<12||rating&&parseFloat(getComputedStyle(rating).fontSize)<12)
        issues.push(key+' unreadable grade');
    }
    for(const n of field.querySelectorAll('[fill^="url("],[clip-path]')){
      const ref=(n.getAttribute('clip-path')||n.getAttribute('fill')).match(/#([\w-]+)/);
      if(ref&&!field.querySelector('#'+ref[1]))issues.push('missing paint '+ref[1]);
    }
  }
  try{
    measure('starter');
    const sample={...player,pos:'C',pexp:Object.fromEntries(POS_F.map(k=>[k,92]))};
    box.innerHTML=posFieldBox(sample);
    measure('all');
    if(box.querySelectorAll('.pf-place b').length!==8)issues.push('missing grade');
    box.innerHTML=posFieldBox({...sample,prospect:true});
    if(box.querySelector('.pf-place b')||/수비 \d/.test(box.querySelector('.pf-diamond').ariaLabel))issues.push('hidden grade disclosed');
  }finally{box.replaceChildren(...source);}
  return issues;
}

async function main(){
 const app=await reviewBrowser('index.html'),out=process.env.SHOT_DIR;
 if(out)fs.mkdirSync(out,{recursive:true});
 const faults=[];
 try{
  for(const dims of [[[390,844],[320,667],[568,320]],[[1366,768],[1100,720],[768,1024]]]){
   const {page:p,go,errors,settle}=await app.prepare(...dims[0]);
   p.setDefaultTimeout(12000);
   const q=s=>p.locator(s),click=async s=>{await q(s).first().click();await settle(260);};
   assert.deepEqual(await p.evaluate(inspectStates),[]);
   for(const [w,h] of dims){
    console.log('width',w);
    await p.setViewportSize({width:w,height:h});await settle(320);
    const check=(b,s)=>{if(!b){faults.push(w+' '+s);console.log('FAIL',w,s);}};
    const capture=async route=>{
      const m=await p.evaluate(reviewMeasure), issues=await p.evaluate(inspectControls);
      if(out)await p.screenshot({path:path.join(out,route+'-'+w+'.png'),animations:'disabled'});
      check(m.x<=1&&m.y<=1,route+' overflow '+[m.x,m.y]);check(!issues.length,route+' '+issues.slice(0,4).join(','));
    };
    await go('roster:list');
    await capture('form-roster');
    if(w>=1100){
      const button=q('.fm1 .helpbtn');
      check(await button.getAttribute('aria-pressed')==='false','help default');
      await click('.fm1 .helpbtn');
      check(await button.getAttribute('aria-pressed')==='true'&&await p.evaluate(()=>helpOn()&&document.body.classList.contains('help')),'show help');
      await click('.fm1 .helpbtn');
      check(!await p.evaluate(()=>helpOn()),'dismiss help');
    }
    if(await q('.roster-actions .hi-i').first().isVisible()){
      await click('.roster-actions .hi-i');
      check(await q('#tipb').isVisible(),'roster hint');
      await p.keyboard.press('Escape');await settle(150);
      check(!await q('#tipb').isVisible(),'Escape closes roster hint');
    }
    // At 568px the centre of the first row falls on the potential stars.
    // Normal lists show the hint there. Picking a pair must select the row.
    const stars='.rtc-fut .ptier .pst';
    if(w===568||w===390||w===1366){
      await click('.rt-slot tbody '+stars);
      check(await q('#tipb').isVisible(),'potential hint outside comparison');
      if(w===390){
        const removed=await p.evaluate(()=>{
          const before=foBackSig();
          return foAppBack()&&foBackSig()===before&&!document.querySelector('#tipb.on');
        });
        check(removed,'phone back closes the hint and stays on roster');
        await click('.rt-slot tbody '+stars);
        check(await q('#tipb').isVisible(),'potential hint reopens');
        const scroll=q('.rt-slot').first();
        const moved=await scroll.evaluate(n=>{
          const s=n.closest('.ws-scroll'),start=s.scrollTop;
          s.scrollTop+=156;
          return s.scrollTop-start;
        });await settle(180);
        check(moved>8&&!await q('#tipb').isVisible(),'dismiss hint after scrolling '+moved+'px');
        await scroll.evaluate(n=>{n.closest('.ws-scroll').scrollTop=0;});await settle(160);
      }else{
        if(w===568){
          await q('#tipb').evaluate(n=>{n.scrollTop=n.scrollHeight;});await settle(170);
          check(await q('#tipb').isVisible(),'long hint scrolls independently');
        }
        await p.keyboard.press('Escape');await settle(140);
      }
    }
    await click('.roster-manage .mmenu-b');
    await click('.roster-manage [data-a=rPairStart]');
    const rows=q('.rt-slot [data-a=rPairPick]');
    const wanted=await rows.evaluateAll(ns=>ns.slice(0,3).map(n=>+n.dataset.v));
    check(wanted.length===3,'roster comparison rows');
    await rows.nth(0).click();await settle(120);
    assert.deepEqual(await p.evaluate(()=>UI.rPair.ids),wanted.slice(0,1),'first row on '+w);
    check(await q('[data-a=rPairCompare]').isDisabled(),'single selection cannot compare');
    if(w===568||w===390||w===1366){
      const star=rows.first().locator(stars);
      await star.click();await settle(150);
      assert.deepEqual(await p.evaluate(()=>UI.rPair.ids),[],'deselect via stars');
      await star.click();await settle(150);
      assert.deepEqual(await p.evaluate(()=>UI.rPair.ids),wanted.slice(0,1),'reselect via stars');
      check(!await q('#tipb').isVisible(),'no potential hint over comparison');
    }
    await rows.nth(1).focus();await p.keyboard.press('Enter');await settle(160);
    check(await q('.rt-slot .rpair-on').count()===2,'keyboard selection');
    await capture('player-pair');
    await rows.nth(2).click();await settle(120);
    check(await q('.rt-slot .rpair-on').count()===2,'selection stays at two');
    await click('.rpair-item');
    await rows.nth(2).click();await settle(120);
    await q('#toast.on').waitFor({state:'hidden',timeout:5500});
    await click('[data-a=rPairCompare]');
    check(await q('.pc2-tools').isVisible(),'comparison opened');
    assert.deepEqual(await p.evaluate(()=>UI.pcmp),wanted.slice(1));
    const toolbar=await q('.pc2-nav').evaluate(n=>{
      const r=n.getBoundingClientRect(),c=[...n.querySelectorAll('button,select')].map(e=>e.getBoundingClientRect());
      return n.scrollWidth<=n.clientWidth+1&&c.every(b=>b.left>=r.left&&b.right<=r.right+1&&b.width>0&&b.bottom<=r.bottom+1)&&
        c.slice(1).every((b,i)=>b.left>=c[i].right-1);
    });
    check(toolbar,'compare toolbar overflow');
    const checkCards=async ids=>{
      const cards=await q('.pc2-pair .pc2-card').evaluateAll(ns=>ns.map(n=>{
        const tag=n.querySelector('.pc2-name'),r=n.getBoundingClientRect(),t=tag.getBoundingClientRect();
        const at=document.elementFromPoint(t.left+t.width/2,t.top+t.height/2);
        return {id:+tag.dataset.v,y:r.y,width:r.width,x:r.x,visible:!!at&&tag.contains(at)&&
          tag.innerText.trim()===G.players[tag.dataset.v].name&&t.width>8&&t.height>10&&
          t.left>=r.left&&t.right<=r.right+.5&&tag.scrollWidth<=tag.clientWidth+1&&
          tag.scrollHeight<=tag.clientHeight+1&&n.scrollWidth<=n.clientWidth+1};
      }));
      assert.deepEqual(cards.map(c=>c.id),ids);
      check(cards.every(c=>c.visible)&&cards[0].x<cards[1].x&&
        Math.abs(cards[0].width-cards[1].width)<1&&Math.abs(cards[0].y-cards[1].y)<1,
        'compare columns or name visibility '+JSON.stringify(cards));
    };
    await checkCards(wanted.slice(1));
    await capture('player-compare');
    await click('[data-a=pcmpSwap]');
    assert.deepEqual(await p.evaluate(()=>UI.pcmp),wanted.slice(1).reverse());
    await checkCards(wanted.slice(1).reverse());
    const selectB=q('.pc2-actions select');
    const other=await selectB.locator('option').nth(1).getAttribute('value');
    await selectB.selectOption(other);await settle(280);
    assert.deepEqual(await p.evaluate(()=>UI.pcmp),[wanted[2],+other]);
    await checkCards([wanted[2],+other]);
    if(w===320||w===390||w===1366){
      const original=await p.evaluate(id=>{
        const player=G.players[id],saved=player.name;
        player.name='라이넬 마르티네스';renderSheet();return saved;
      },+other);
      await settle(240);
      await checkCards([wanted[2],+other]);
      await capture('player-compare-long');
      await p.evaluate(([id,saved])=>{G.players[id].name=saved;},[+other,original]);
    }
    await p.evaluate(()=>{closeSheets();render();});await settle(180);
    check(await q('.rt-slot [data-a=player]').count()>0,'regular profile action restored');
    for(const type of ['bat','pit']){
      await go('player:'+type);
      const select=q('#sheet .pf-focus');
      const old=await q('#sheet .pf-attribute-row .pf-score').allTextContents();
      const choice=type==='bat'?'DH':'SP'; /* old->new 12-17: archetype list (slug/start) became the position/role list */
      await select.selectOption(choice);await settle(360);
      const expect=type==='bat'?'홈런 파워':'스태미나';
      check((await q('#sheet .pf-attributes .ui-metric.dom').allTextContents()).some(t=>t.includes(expect)),type+' key ability');
      check(await select.inputValue()===choice,type+' focus not retained');
      assert.deepEqual(await q('#sheet .pf-attribute-row .pf-score').allTextContents(),old);
      if(type==='bat'&&w>=1100){
        const posIssues=await p.evaluate(inspectPositionMap);
        check(!posIssues.length,posIssues.join(', '));
      }
      await capture('roles-'+type);
      await select.selectOption('off');await settle(320); /* old->new 12-17: '' (no focus) became '강조 끄기' (off); the default is the player's own position */
      check(!await q('#sheet .pf-attributes .dom').count(),type+' focus clear');
    }
    for(const tab of ['def','off','pit']){
      await go('gp:'+tab);
      check(await q('.gt-cond .p-state-cond,.fmc-cd .state-glyph').count()>0,'no gameplan indicator '+tab);
      await capture('form-'+tab);
    }
    await go('trade:market');
    check(await q('.trade-workspace .ca .state-glyph').count()>0,'no trade indicator');
    await capture('form-trade');
    console.log('checked',w,'roster help, comparison, roles, gameplan, trade');
   }
   assert.deepEqual(errors,[]);await p.close();
  }
  assert.deepEqual(faults,[]);
  console.log('PASS condition -5..5, morale levels, focus and comparison across 6 sizes');
 }finally{await app.close();}
}
main().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
