// Regression for the packaged game's real editor. Everything stays on localhost in a temporary profile.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs'),{openSiteGame}=require('./lib/open-site-game.cjs');

async function check(page,width,url){
  const desktop=width>700, errors=[];
  page.setDefaultTimeout(9500);
  page.on('pageerror',e=>{ errors.push(e.message); console.error(e.stack); });
  await page.route('https://**/*',r=>r.abort());
  await openSiteGame(page,url);
  const info=await page.evaluate(async()=>{
    DEMO.on=false; withRng(112724,()=>{buildWorld({lite:true});claimTeam(6)});
    ovsWorldStart(); wpsMigrate(); G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
    UI.title=false; UI.patchClosed=true; UI.tab='home'; G.cfg=G.cfg||{}; delete G.cfg.edrAck;
    CUR_SLOT=1; slotRevSync(1); SLOT_NEW=true; localStorage.setItem(RP_CFG,'off');
    const all=playersOf(G.user).filter(p=>!p.foreign&&!p.prospect);
    const p=all.find(p=>!p.isP&&p.age>21), pit=all.find(p=>p.isP);
    p.fat=59; p.injOut=3;
    if(!await saveCurrentConfirmed())throw Error(SAVE_ERR);
    render();
    return {id:p.id,pit:pit.id,age:p.age,name:p.name,team:G.user,trust:G.teams[G.user].trust,styles:ppStyOn(p)};
  });
  const loc=s=>page.locator(s).first();
  const act=(a,v)=>loc('[data-a="'+a+'"]'+(v==null?'':'[data-v="'+v+'"]')).click();
  const field=k=>loc('#edr-pp [data-tc$="|'+k+'"]');
  const club=k=>loc('#edr-fl [data-edr="'+k+'"]');
  const state=()=>page.evaluate(id=>{const p=G.players[id];return [p.age,p.fat,p.injOut,!!G.edited];},info.id);
  const shot=async label=>{
    const prefix=label+'-'+(page.viewportSize().width);
    if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,prefix+'.png')});
    const bad=await page.evaluate(()=>{
      const rows=[];
      if(document.documentElement.scrollWidth>innerWidth+1||innerWidth>=1100&&document.documentElement.scrollHeight>innerHeight+1)rows.push('page');
      const pencil=document.querySelector('.tbar .edr-top');
      if(innerWidth<1100){
        const r=pencil?.getBoundingClientRect();
        if(!r||!pencil.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))rows.push('pencil covered');
      }
      // Overlapping finder + form → one visible surface, with the draft preserved.
      if([...document.querySelectorAll('#edr-menu,.edr-fw .edr-pp')].filter(e=>e.getClientRects().length).length!==1)rows.push('expected one visible editor');
      if(document.querySelector('.edr-fw')&&!document.querySelector('.edr-fw .pp-body:not([hidden])'))rows.push('missing body');
      for(const q of ['#edr-menu','.edr-fw .edr-pp','.edr-fw .pp-body:not([hidden])','.edr-fw .pp-f','.ef-list','.ef-query']){
        const el=document.querySelector(q); if(!el||el.closest('#edr-pp[hidden],#edr-fl[hidden]'))continue; const r=el.getBoundingClientRect();
        if(r.x< -1||r.right>innerWidth+1||r.top< -1||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+2||((q.includes('body')||q==='.ef-list')&&r.height<52))
          rows.push([q,r.x,r.y,r.width,r.height,el.scrollWidth]);
      }
      return rows;
    });
    assert.deepEqual(bad,[],prefix+' bounds '+JSON.stringify(bad));
  };
  const find=async id=>{
    await page.keyboard.press('Shift+F2');
    await page.fill('.ef-query input','#'+id);
    await act('efPick','p:'+id);
  };
  const cancel=async action=>{
    const raised=page.waitForEvent('dialog').then(d=>d.dismiss()); await action(); await raised;
  };
  if(desktop){
    await page.keyboard.press('Control+Shift+E');
    assert.deepEqual(await page.evaluate(()=>[UI.tab,curSub('league'),!!UI.edrMenu]),['league','score',false]);
  }
  const initial=page.viewportSize();
  await page.keyboard.press('Shift+F2');
  await loc('#edr-menu .edr-dd-ack').waitFor();
  await page.setViewportSize(desktop?{width:2560,height:1440}:{width:844,height:390});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await shot('consent-resize');
  await act('edrMenuClose');
  await page.setViewportSize(initial);
  await page.evaluate(id=>A.player(String(id)),info.id);
  if(desktop)await page.keyboard.press('Shift+E'); else await page.tap('#app .top .edr-top');
  await shot('first');
  const [file]=await Promise.all([page.waitForEvent('download'),act('edrBackup')]);
  const backup=await fs.readFile(await file.path(),'utf8');
  const original=await page.evaluate(([text,id])=>{
    const g=JSON.parse(LZString.decompressFromBase64(text));
    return [g.players[id].age,g.players[id].fat,g.players[id].injOut,!!g.edited,!!g.cfg.edrAck];
  },[backup,info.id]);
  assert.deepEqual(original,[info.age,59,3,false,false]);
  assert.match(await page.innerText('[data-edr-backup]'),/파일/);
  await act('edrMenuAck');
  assert.equal(await page.evaluate(()=>UI.edrPP?.id),info.id);
  await shot('player');
  await act('ppPreset','heal');
  assert.deepEqual(await state(),[info.age,59,3,false]);
  assert.match(await page.innerText('.pp-review'),/59\s*→\s*0/);
  await shot('preset');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.pp-review').count(),0);
  assert.deepEqual(await state(),[info.age,59,3,false]);
  await act('ppPreset','young');
  await page.evaluate(id=>G.players[id].age++,info.id);
  await act('ppConfirm');
  assert.match(await page.innerText('#edr-pp .pp-msg'),/상태가 바뀌/);
  assert.deepEqual(await state(),[info.age+1,59,3,false]);
  await page.evaluate(id=>{G.players[id].age--;ppDraw()},info.id);
  await field('age').fill('23');
  await field('name').fill('테스트선수');
  await act('ppTab','body');
  await field('fat').fill('101');
  await act('ppReview');
  assert.ok(await page.isDisabled('[data-a=ppConfirm]'));
  await shot('invalid');
  await act('ppReviewDrop','fat');
  await act('ppReviewDrop','name');
  assert.equal(await page.locator('.pp-review .pp-row').count(),1);
  await act('ppConfirm');
  assert.deepEqual(await state(),[23,59,3,true]);
  assert.equal(await page.evaluate(id=>G.players[id].name,info.id),info.name);
  const saved=await page.evaluate(async id=>{
    if(!await saveCurrentConfirmed())throw Error(SAVE_ERR);
    const g=unpack((await sbCommitted(1)).body); return [g.players[id].age,!!g.edited,!!g.cfg.edrAck];
  },info.id);
  assert.deepEqual(saved,[23,true,true]);
  await act('ppRevert');
  assert.deepEqual(await state(),[info.age,59,3,true]);
  await act('ppTab','sty');
  await loc('[data-a="ppSty"]:enabled').click();
  assert.deepEqual(await page.evaluate(id=>ppStyOn(G.players[id]),info.id),info.styles);
  await act('ppReview'); await act('ppConfirm');
  assert.notDeepEqual(await page.evaluate(id=>ppStyOn(G.players[id]),info.id),info.styles);
  await act('ppRevert');
  assert.deepEqual(await page.evaluate(id=>ppStyOn(G.players[id]),info.id),info.styles);
  await act('ppTab','ct'); await shot('contract');
  console.log(width,'PASS backup, preview, invalid field, selective apply, saved data, traits and undo');
  const dragBottom=async()=>{
    const r=await loc('.edr-fw .pp-h:visible').boundingBox();
    await page.mouse.move(r.x+12,r.y+8); await page.mouse.down();
    await page.mouse.move(1,page.viewportSize().height-1,{steps:6}); await page.mouse.up();
  };
  if(desktop){await dragBottom(); await shot('dragged');}
  await find(info.pit); await act('ppTab','pit');
  await shot('pitch');
  const velocity=loc('[data-ars="velo"]'), before=await velocity.inputValue();
  const actualVelocity=()=>page.evaluate(id=>String(veloOf(G.players[id])),info.pit);
  await velocity.fill(''); await act('ppApply');
  assert.ok(await page.isVisible('.pp-msg.bad')); await act('ppRevert');
  assert.equal(await velocity.inputValue(),before);
  await velocity.fill(String(+before===145?146:145));
  await act('ppReview'); await shot('arsenal'); await act('ppConfirm');
  assert.notEqual(await velocity.inputValue(),before); assert.equal(await actualVelocity(),await velocity.inputValue());
  await act('ppRevert');
  assert.equal(await actualVelocity(),before); assert.equal(await velocity.inputValue(),before);
  // Reproduce a legacy editor list that received two camp pitches without usage weights.
  const legacy=await page.evaluate(id=>{
    const q=playersOf(G.user).find(p=>p.id!==id&&p.isP&&!p.foreign&&!p.prospect);
    q.role='RP'; q.fbU=30;
    q.ars=['커브','포크','체인지업','투심','스플리터','너클볼','싱커'].map((k,i)=>i<5?{k,q:0,u:14}:{k,q:1});
    return q.id;
  },info.pit);
  await find(legacy); await act('ppTab','pit');
  assert.match(await page.innerText('#edr-pp'),/기존 변화구 7개/);
  assert.match(await page.innerText('#edr-pp'),/비율 합 100%/);
  assert.equal(await page.locator('#edr-pp [data-ars="add"]').count(),0);
  const checkLegacy=()=>page.evaluate(id=>{
    const p=G.players[id];
    return [p.ars.length,p.ars[0].k,p.ars.filter(x=>x.u==null).length,xpGb(p),knShare(p)];
  },legacy);
  assert.deepEqual(await checkLegacy(),[7,'커브',2,0,0]);
  await shot('legacy-arsenal');
  for(let i=6;i>0;i--)await act('ppArsUp',i);
  await act('ppReview'); await act('ppConfirm');
  assert.deepEqual(await checkLegacy(),[7,'싱커',0,.8,0]);
  assert.deepEqual(await page.evaluate(async id=>{
    if(!await saveCurrentConfirmed())throw Error(SAVE_ERR);
    const p=unpack((await sbCommitted(1)).body).players[id];
    return [p.ars.length,p.ars[0].k,p.fbU+p.ars.reduce((a,x)=>a+x.u,0)];
  },legacy),[7,'싱커',100]);
  await act('ppRevert');
  assert.deepEqual(await checkLegacy(),[7,'커브',2,0,0]);
  console.log(width,'PASS legacy camp pitches, active effects, saved shares and undo');
  await act('edrFind'); await act('efPick','c:'+info.team);
  const jump=loc('.fl-jump select[aria-label="구단 항목으로 이동"]');
  await jump.selectOption({label:'시설 단계'});
  assert.ok(await page.evaluate(()=>document.querySelector('.edr-fl-body').scrollTop>0));
  await shot('jump');
  await jump.selectOption({label:'자금·예산'});
  assert.equal(await club('cash').getAttribute('data-eok'),'1');
  await act('flUnit','base');
  const trust=info.trust===68?'70':'68', cash=await club('cash').inputValue();
  await club('trust').fill(trust); await club('cash').fill('잘못된 값');
  await act('flApply');
  assert.match(await page.innerText('#edr-fl .pp-msg'),/숫자/);
  assert.equal(await club('trust').inputValue(),trust);
  await cancel(()=>club('tt').selectOption({index:0}));
  assert.equal(await club('tt').inputValue(),String(info.team));
  assert.equal(await club('trust').inputValue(),trust);
  await cancel(()=>page.keyboard.press('Escape'));
  if(!desktop){
    await cancel(()=>page.tap('.tbar .edr-top'));
    assert.equal(await club('trust').inputValue(),trust);
  }
  await club('cash').fill('12000');
  assert.equal(await page.locator('#edr-fl .pp-msg.bad').count(),0);
  await act('flReview');
  assert.equal(await page.locator('.fl-review .pp-row').count(),2);
  assert.match(await page.innerText('.fl-review'),/12,000백만 원/);
  await shot('clubdiff');
  await page.getByRole('button',{name:'구단 자금 변경 제외'}).click();
  await act('flReview');
  assert.equal(await club('cash').inputValue(),cash);
  assert.equal(await club('trust').inputValue(),trust);
  await act('flReview'); await act('flApply');
  assert.equal(await page.evaluate(()=>G.teams[G.user].trust),+trust);
  await loc('.pp-f [data-a=flUndo]').click();
  assert.equal(await page.evaluate(()=>G.teams[G.user].trust),info.trust);
  await act('flKind','staff'); await shot('staff');
  const age=loc('[data-patch-field="ability-age"]'), staffAge=await age.inputValue();
  const next=staffAge==='49'?'50':'49';
  await age.fill(next); await act('flReview'); await act('flReset');
  assert.equal(await age.inputValue(),staffAge);
  assert.ok(await page.isDisabled('#edr-fl [data-a=flApply]'));
  await age.fill(next); await act('flReview');
  assert.match(await page.innerText('.fl-review'),/나이/);
  await act('flApply');
  assert.equal(await age.inputValue(),next);
  await act('flUndo');
  assert.equal(await age.inputValue(),staffAge);
  if(desktop)await act('flClose'); else await page.tap('.tbar .edr-top');
  assert.equal(await page.locator('#edr-fl').count(),0);
  console.log(width,'PASS pitcher edits, club errors, switch and close cancellation, staff undo');
  await page.evaluate(id=>{
    closeSheets(); A.go('roster:list');
    G.players[id].name='다니엘로페스주니어';
    A.edrPP(id);
  },info.id);
  for(const [w,h] of (desktop?[[1280,720],[1920,1080],[2560,1440]]:[[320,568],[360,640],[568,320],[844,390]])){
    await page.setViewportSize({width:w,height:h});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await act('ppTab','basic'); await shot('long');
    await act('ppTab','abil'); await shot('attributes');
    await act('edrFind'); await shot('target');
    if(!desktop)assert.equal(await page.evaluate(()=>document.activeElement?.matches('.ef-query input')),false);
    await page.fill('.ef-query input','ㄷㄴㅇㄹㅍㅅㅈㄴㅇ');
    assert.equal(await loc('.ef-list button').getAttribute('data-v'),'p:'+info.id);
    await act('efClose');
    console.log(w,h,'PASS long names, attributes, Korean initials and viewport');
  }
  // Cafe 977: a short form can fit even when the full club editor extends past the screen.
  await act('ppClose');
  await page.setViewportSize(desktop?{width:3440,height:1400}:{width:390,height:844});
  // The earlier drag sets its own inline height. Exercise the default placement with all facilities.
  await page.evaluate(()=>{closeSheets(); UI.edrFlPos=null; facInit(); A.go('cfg:set');});
  await loc('#app .edr-lock:visible').click();
  await act('efPick','c:'+info.team);
  await shot('club-settings');
  const body=loc('#edr-fl .edr-fl-body'), facility=body.locator('[data-edr^="fac."]').last();
  const level=await facility.inputValue(), changed=level==='1'?'2':'1';
  await facility.fill(changed);
  if(desktop){
    assert.ok(await page.evaluate(()=>uiZ()>1));
    await page.setViewportSize({width:3840,height:2160});
    await page.waitForFunction(()=>uiZ()===2);
    await body.hover();
    await page.mouse.wheel(0,10000);
  }else await jump.selectOption({label:'구단 설정'});
  await page.waitForFunction(()=>{
    const b=document.querySelector('#edr-fl .edr-fl-body');
    return b.scrollTop>0&&b.lastElementChild.getBoundingClientRect().bottom<=b.getBoundingClientRect().bottom+1;
  });
  await shot('club-end');
  assert.ok(await body.evaluate(b=>{
    const bar=b.querySelector('.fl-jump'), field=b.querySelector('[data-edr="pName"]');
    field.scrollIntoView({block:'start'});
    return Math.abs(bar.getBoundingClientRect().top-b.getBoundingClientRect().top)<1&&
      field.getBoundingClientRect().top>=bar.getBoundingClientRect().bottom;
  }),'the sticky selector must cover the scroll edge without obscuring the field');
  await act('flApply');
  assert.equal(await facility.inputValue(),changed);
  await loc('.pp-f [data-a=flUndo]').click();
  assert.equal(await facility.inputValue(),level);
  if(desktop){
    await act('flKind','staff');
    await dragBottom();
    await age.fill(''); await act('flApply');
    assert.ok(await loc('#edr-fl .pp-msg.bad').isVisible());
    await shot('dragged-error');
    await act('flReset');
  }
  await act('flClose');
  console.log(width,'PASS settings to club, last section, apply and undo');
  assert.deepEqual(errors,[]);
}
(async()=>{
  const server=await startSiteServer(path.resolve(process.argv[2]||'site'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  try{
    for(const width of process.env.WIDTH?[+process.env.WIDTH]:[1366,390]){
      const phone=width===390;
      const page=await browser.newPage({viewport:{width,height:phone?844:768},isMobile:phone,hasTouch:phone});
      try{await check(page,width,server.url);}
      catch(e){
        if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'error-'+width+'.png')});
        console.error(await page.locator('.pp-msg,.pp-err').allTextContents()); throw e;
      }finally{await page.close();}
    }
  }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
