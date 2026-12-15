// Exercise isolated browser games. Never open a user's save or contact a live server.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {reviewBrowser}=require('./ui-review-1213.cjs');

function checkPalette(previous){
  const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
  const inks=previous?['--prev-red','--prev-orange','--prev-yellow','--prev-lime','--prev-green','--prev-cyan','--prev-blue','--prev-sky']:['--grade-low','--grade-40','--grade-55','--grade-70','--grade-80'];
  const css=getComputedStyle(document.documentElement);
  for(const small of [false,true]){
    const steps=previous?(small?[33,43,48,53,63,67,73]:[33,43,51,58,74,78,88]):(small?[41,50,60,68]:[40,55,70,80]);
    const ranges=ratingRanges(small).reverse();
    assert(ranges.length===inks.length,'legend size');
    for(let n=small?20:0;n<=(small?80:100);n++){
      const idx=steps.filter(x=>n>=x).length,ink='var('+inks[idx]+')';
      const expected=(small?[0,41,50,60,68]:[0,40,55,70,80]).filter(x=>n>=x).length-1;
      const grade=[0,40,55,70,80][expected];
      assert(ratingInk(n,small)===ink&&ranges[idx].ink===ink,'ink '+small+' '+n);
      const cell=ratingChip(n,small);
      assert(cell.includes('data-grade="'+grade+'"')&&cell.includes('--c:'+ink)&&cell.includes('>'+n+'</b>'),'chip '+n);
    }
    const guide=ranges.map(r=>r.range),max=small?80:100;
    assert(guide[0]===(steps[0]-1)+' 이하','lower guide');
    steps.forEach((n,i)=>assert(guide[i+1]===n+'~'+(i+1===steps.length?max:steps[i+1]-1),'guide '+n));
  }
  assert(new Set(inks.map(i=>css.getPropertyValue(i).trim()).filter(Boolean)).size===inks.length,'missing CSS ink');
  assert(!profileMetric('능력','?').includes('data-grade')&&!profileMetric('능력','미확인',{text:true}).includes('--c:'),'unknown ability');
  assert(profileMetric('능력','51~59').includes('--c:'+ratingInk(55)),'public interval');
  assert(profileMetric('의료',65,{absolute:true}).includes('--c:'+ratingInk(65,false)),'absolute rating');
  assert(ratingTextInk('35~45')===ratingInk(40)&&ratingTextInk('?')==='var(--muted)','range or unknown');
}
async function verify(app,w,h){
  const {page:p,errors,go,settle}=await app.prepare(w,h);
  p.setDefaultTimeout(8000);
  const out=process.env.SHOT_DIR;
  const snap=async name=>{
    assert.deepEqual(errors,[]);
    assert.deepEqual(await p.evaluate(()=>{const d=document.scrollingElement;return [d.scrollWidth-innerWidth,d.scrollHeight-innerHeight]}),[0,0],name+' page overflow');
    if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,name+'-'+w+'.png'),animations:'disabled'});}
  };
  const settings=async()=>{
    await go('cfg:set');
    if(w<1100){await p.evaluate(()=>A.itab('setg:view'));await settle();}
    await p.locator('.fo-rating-card').scrollIntoViewIfNeeded();await settle();
  };
  const button=k=>p.locator('[data-a=foRatingChoose][data-v='+k+']');
  const classicChart=p.locator('.fo-rating-card input[data-radar-classic]');
  const switchChart=async on=>{
    if(w<700)await classicChart.locator('..').tap();
    else{await classicChart.focus();await p.keyboard.press('Space');}
    assert.equal(await classicChart.isChecked(),on);
    assert.equal(await p.evaluate(()=>localStorage.getItem(FO_RADAR_CLASSIC_KEY)),on?'1':'0');
  };
  const radar=async classic=>{
    await go('player:bat');
    const el=p.locator('.pf-radar .rd-big').first();
    await el.scrollIntoViewIfNeeded();
    const poly=el.locator('.rd-area');
    assert.deepEqual(await poly.evaluate(e=>[e.points.length,getComputedStyle(e).stroke]),[6,classic?'rgb(20, 43, 52)':'rgb(255, 255, 255)']);
    assert.equal(await el.locator('.rd-axis circle:visible').count(),classic?6:0);
    assert.equal(await el.locator('clipPath').count(),classic?0:1);
    await snap(classic?'radar-classic':'radar-line');
    return [await poly.getAttribute('points'),await el.locator('.rd-ref').getAttribute('points'),await el.getAttribute('aria-label')];
  };
  const pick=async k=>{
    const b=button(k);
    if(w<700)await b.tap();else{await b.focus();await p.keyboard.press('Enter');}
    await settle();
    assert.equal(await b.getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('.fo-rating-choice[aria-pressed=true]').count(),1);
    await p.evaluate(checkPalette,k==='previous');
  };
  const checkSettings=async()=>{
    const dims=await p.locator('.fo-rating-choice').evaluateAll(list=>list.map(el=>{
      const r=el.getBoundingClientRect(),v=el.querySelector('.fo-rating-preview');
      return [r.width,r.height,Math.max(el.scrollWidth-el.clientWidth,v.scrollWidth-v.clientWidth),[...v.children].map(n=>getComputedStyle(n).color)];
    }));
    assert.equal(dims.length,2);
    assert(Math.abs(dims[0][0]-dims[1][0])<1&&dims.every(([,h,over,colors])=>h>=44&&over<=1&&new Set(colors).size===5),JSON.stringify(dims));
    assert.notDeepEqual(dims[0][3],dims[1][3]);
  };
  const screen=async route=>{
    await go(route);
    const v=await p.evaluate(()=>{
      const root=document.querySelector('#sheet .detail-page')||document.querySelector('main.content');
      const all=[...root.querySelectorAll('.rc[data-grade],.pf-score[data-grade]')].filter(n=>n.offsetWidth&&n.offsetHeight);
      return all.map(n=>[n.textContent,n.dataset.grade,getComputedStyle(n).color,n.offsetWidth,n.offsetHeight]);
    });
    assert(v.length>0,route+' no ratings');
    return v;
  };
  try{
    await settings();await checkSettings();
    assert.equal(await p.evaluate(()=>localStorage.getItem(FO_RATING_KEY)),null);
    assert.equal(await classicChart.isChecked(),false);
    assert.equal(await button('previous').getAttribute('aria-pressed'),'true');
    await p.evaluate(checkPalette,true);await snap('setting-previous');
    await p.evaluate(()=>{window.__ratingsWorld=JSON.stringify(G);});
    await pick('current');await snap('setting-current');
    await pick('previous');
    assert.equal(await p.evaluate(()=>JSON.stringify(G)===window.__ratingsWorld),true,'display choice changed career');
    await p.evaluate(()=>{A.foSkinChoose('gold');A.foRatingChoose('invalid')});
    await settle();
    assert.deepEqual(await p.evaluate(()=>[foSkin(),localStorage.getItem(FO_RATING_KEY),ratingUsePrevious]),['gold','previous',true]);
    await p.evaluate(()=>A.foSkinChoose('team'));await pick('current');
    // White outline and previous filled chart must plot the same report.
    const line=await radar(false);
    await settings();await switchChart(true);
    assert.deepEqual(await radar(true),line);
    await settings();await switchChart(false);
    assert.deepEqual(await radar(false),line);
    const routes=['roster:list','player:bat','staff:coachMarket','staff:coachCard'];
    const ref={};
    for(const r of routes){ref[r]=await screen(r);await snap(r.replace(':','-')+'-current');}
    await settings();await pick('previous');
    for(const r of routes){
      const now=await screen(r);
      const content=list=>list.map(([s,g,c,w,h])=>[s,g,w,h]);
      assert.deepEqual(content(now),content(ref[r]),r+' value, grade or size changed');
      assert(now.some((x,i)=>x[2]!==ref[r][i][2]),r+' no color change');
      await snap(r.replace(':','-')+'-previous');
      if(r==='player:bat'){
        await p.locator('.rating-guide:visible').first().click();await settle();
        assert.equal(await p.locator('#tipb .grade-panel b').count(),8);
        await snap('key');await p.keyboard.press('Escape');
      }
    }
    // The two familiar presentations are independent on PC, including after a skin change.
    if(w>=1100){
      const mode=p.locator('.roster-fbar select[data-list-action=rviewMode]:visible').first();
      await go('roster:list');
      const checkRoster=async (layout,previous)=>{
        assert.equal(await mode.inputValue(),layout);
        assert.equal(await p.locator('table.rt-classic:visible').count(),Number(layout==='classic'));
        const values=await p.locator('.rt-slot .rc[data-grade]').evaluateAll(cells=>cells.map(el=>el.style.getPropertyValue('--c')));
        assert(values.length&&values.every(v=>v.startsWith(previous?'var(--prev-':'var(--grade-')),layout+' wrong colour family');
        await snap('roster-'+layout+'-'+(previous?'previous':'current'));
      };
      await mode.selectOption('classic');await settle();await checkRoster('classic',true);
      await settings();await pick('current');await p.evaluate(()=>A.foSkinChoose('classic'));await settle();
      await go('roster:list');await checkRoster('classic',false);
      await mode.selectOption('table');await settle();await checkRoster('table',false);
      await settings();await pick('previous');await p.evaluate(()=>A.foSkinChoose('team'));await settle();
      await go('roster:list');await checkRoster('table',true);
      await mode.selectOption('classic');await settle();
    }
    await p.evaluate(()=>{closeSheets();G.cfg={...G.cfg,scale:'2080'};});
    await settings();await checkSettings();await pick('current');await pick('previous');
    await p.evaluate(()=>{UI.title=true;UI.sstep='settings';render();});await settle();
    assert.equal(await button('previous').getAttribute('aria-pressed'),'true');
    await switchChart(true);
    await pick('current');
    await p.reload({timeout:90000});
    await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
    assert.equal(await p.evaluate(()=>ratingUsePrevious),false,'explicit current choice lost after reload');
    assert.equal(await p.evaluate(()=>foRadarClassic),true,'chart view choice lost after reload');
    await p.evaluate(()=>A.foRatingChoose('previous'));
    await p.reload({timeout:90000});
    await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
    assert.deepEqual(await p.evaluate(()=>[ratingUsePrevious,localStorage.getItem(FO_RATING_KEY)]),[true,'previous'],'explicit previous choice lost after reload');
    if(w>=1100)assert.equal(await p.evaluate(()=>localStorage.getItem('fronttime-roster-classic')),'1','lost PC roster choice');
    await p.evaluate(()=>{
      const changes=v=>window.dispatchEvent(new StorageEvent('storage',{key:FO_RATING_KEY,newValue:v}));
      changes('current');if(ratingUsePrevious)throw Error('unseen current choice');
      changes('bad');if(!ratingUsePrevious)throw Error('invalid stored colour');
      changes('previous');if(!ratingUsePrevious)throw Error('unseen tab choice');
      window.dispatchEvent(new StorageEvent('storage',{key:null,newValue:null}));
      if(!ratingUsePrevious)throw Error('cleared storage');
      if(foRadarClassic)throw Error('previous chart survived a storage clear');
      const put=Storage.prototype.setItem;
      try{
        Storage.prototype.setItem=function(){throw Error('blocked')};
        A.foRatingChoose('current');
        if(ratingUsePrevious||!foRatingLocalOnly)throw Error('blocked storage lost the choice');
      }finally{Storage.prototype.setItem=put;}
    });
    assert.deepEqual(errors,[]);
    console.log('PASS',w,'settings, public ratings, roster, player, coach market and card, legend, both scales, device storage');
  }finally{await p.close();}
}
(async()=>{
  const app=await reviewBrowser(process.argv[2]||'index.html');
  try{for(const w of (process.env.WIDTHS||'1366,390,320').split(',').map(Number))await verify(app,w,w===320?640:w===390?844:768);}
  finally{await app.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
