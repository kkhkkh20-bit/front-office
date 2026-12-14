// Verify the floating editor on the local release with isolated test saves.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');

async function check(page,width,url){
  page.setDefaultTimeout(14000);
  const errors=[];
  page.on('pageerror',e=>{ errors.push(e.message); console.error(e.stack); });
  await page.route('https://**/*',r=>r.abort());
  await openSiteGame(page,url);
  const data=await page.evaluate(async full=>{
    DEMO.on=false;
    if(full)withRng(112724,()=>newGame(6));
    else withRng(112724,()=>{buildWorld({lite:true});claimTeam(6)});
    ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
    UI.title=false; UI.patchClosed=true; UI.tab='home'; G.cfg={...G.cfg,edrAck:true};
    CUR_SLOT=1; slotRevSync(1); SLOT_NEW=true;localStorage.setItem(RP_CFG,'off');
    const [p,q]=playersOf(G.user).filter(x=>!x.foreign&&!x.prospect),t=G.teams[G.user];
    const f=Object.values(G.players).find(p=>p.foreign&&p.team!=null);
    Object.assign(p,{mor:20,grv:{pt:12,sal:8},treq:{day:G.day},pd:{st:2,d:G.day},boy:G.day+5,wantOut:{tid:G.user},mil:null});
    q.grv={sal:21}; t.loans=[{bal:1240,accI:10,rate:.05,from:G.day}];
    const entries={};
    edrWorld.entries((ref,name,team,info,tag,group,id)=>{
      const k=ref.split(':')[0]; if(!entries[k])entries[k]={ref,name,team,group,id};
    });
    const senior=Object.values(G.players).find(edrWorld.senior);
    if(!await saveCurrentConfirmed())throw Error(SAVE_ERR);
    render();
    return {tid:G.user,id:p.id,name:p.name,q:q.id,foreign:f?.id,pro:edrPersOf(p).pro,cash:t.cash,sign:b3Left(G.user,'s'),pay:b3Left(G.user,'p'),ops:b3Left(G.user,'o'),
      entries,senior:senior?.id,year:G.year};
  },!!process.env.FULL);
  const {entries:E,id,tid,q}=data;
  const select=(a,v)=>'[data-a="'+a+'"]'+(v==null?'':'[data-v="'+v+'"]');
  const btn=(a,v)=>page.locator(select(a,v)+':visible').first();
  const go=async(a,v)=>{ await btn(a,v).click(); };
  const fl=k=>page.locator('#edr-fl [data-edr="'+k+'"]');
  const query=()=>page.locator('.ef-query input');
  const shot=async (label,openEditors=1)=>{
    const state=await page.evaluate(()=>{
      const find=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length);
      const all=find('#edr-menu,.edr-fw .edr-pp'),bad=[];
      for(const root of all)for(const e of [root,...root.querySelectorAll('.ef-list,.pp-body,.pp-f,.eq-grid,.ef-query,.ui-bar')]){
        if(!e.getClientRects().length)continue;
        const r=e.getBoundingClientRect();
        // A second rating grid can sit below the scroll fold. Verify its last shortcut separately.
        const outer=!e.matches('.eq-grid');
        if(r.left< -1||r.right>innerWidth+1||outer&&(r.top< -1||r.bottom>innerHeight+1)||e.scrollWidth>e.clientWidth+2||
          (e.matches('.ef-list,.pp-body')&&r.height<48))bad.push([e.className,Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height),e.scrollWidth]);
      }
      return [all.length,bad,document.documentElement.scrollWidth>innerWidth+1||innerWidth>=1100&&document.documentElement.scrollHeight>innerHeight+1];
    });
    if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'world-'+label+'-'+width+'.png')});
    assert.deepEqual(state,[openEditors,[],false],label+' '+JSON.stringify(state));
  };
  const topic=async k=>{
    await page.keyboard.press('Shift+F2');
    await query().waitFor();
    if(k)await go('efKind',k);
  };
  const choose=async(ref,name)=>{
    if(name)await query().fill(name);
    await go('efPick',ref);
  };
  const note=msg=>console.log(width,'PASS',msg);
  // The first keystroke can precede the idle callback that adds overseas and school rows.
  const immediate=await page.evaluate(({op,hf})=>{
    const pick=ref=>[...document.querySelectorAll('.ef-list button')].some(b=>b.dataset.v===ref);
    const query=q=>{const input=document.querySelector('.ef-query input'); input.value=q; input.dispatchEvent(new Event('input',{bubbles:true}));};
    A.edrFind(); query('#'+op.id); const foreign=pick(op.ref); A.efClose();
    A.edrFind(); A.efKind('hs'); query(hf.name); const school=pick(hf.ref); A.efClose();
    A.edrFind();
    return [foreign,school,document.querySelector('.ef-list button')?.dataset.v];
  },{op:E.op,hf:E.hf});
  assert.deepEqual(immediate,[true,true,'c:'+tid]);
  await page.waitForFunction(()=>document.querySelector('.ef-pages [role="status"]')?.textContent.includes('/'));
  assert.equal(await page.locator('.ef-list button').first().getAttribute('data-v'),'c:'+tid);
  // The photo for an old query must never replace the result of a later keystroke.
  const syncWork=await page.evaluate(({id,q})=>{
    const input=document.querySelector('.ef-query input'),original=avImg;
    let calls=0;
    try{
      avImg=(...args)=>{ calls++; return original(...args); };
      for(const key of [q,id]){
        input.value='#'+key; input.dispatchEvent(new Event('input',{bubbles:true}));
      }
      return calls;
    }finally{ avImg=original; }
  },{id,q});
  assert.equal(syncWork,0,'Rendering the filtered names must not wait for player photos');
  const chosen=btn('efPick','p:'+id);
  await chosen.locator('.ef-portrait .av').waitFor();
  assert.equal(await chosen.locator('.ef-person b').innerText(),data.name);
  await query().fill('');
  const last=page.locator('.ef-list button').last();
  await last.scrollIntoViewIfNeeded();
  await last.locator('.ef-portrait .av').waitFor();
  await go('efClose');
  await topic('s');
  await page.locator('.ef-list button').first().click();
  const age=page.locator('#edr-fl [data-patch-field="ability-age"]');
  const v=(await age.inputValue())==='52'?'53':'52'; await age.fill(v);
  await go('edrFind'); await shot('staff-switch');
  assert.equal(await page.isVisible('#edr-fl .edr-pp'),false);
  await page.keyboard.press('Escape');
  assert.equal(await age.inputValue(),v);
  await go('edrFind'); await go('efTools');
  await shot('tools'); await go('edrMenuClose'); assert.equal(await age.inputValue(),v);
  await go('flReset'); await go('edrFind');
  await page.selectOption('.ef-query select','issues'); await choose('p:'+id,'#'+id);
  await shot('overview');
  assert.equal(await page.evaluate(()=>!!G.cfg.reveal||!!G.edited),false);
  const pro=btn('edrPPAt',id+'|pers|pers.pro');
  assert.match(await pro.innerText(),new RegExp(data.pro+'/20'));
  await pro.click();
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.tc),id+'|pers.pro');
  await go('ppTab','basic');
  const end=page.locator('#edr-pp .eq-grid').last().locator('button').last(),jump=await end.getAttribute('data-v');
  await end.click();
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.tc),jump.replace('|abil|','|'));
  await go('ppTab','basic'); await go('ppPreset','calm'); await shot('calm');
  assert.match(await page.innerText('#edr-pp .pp-review'),/트레이드 요청/);
  assert.equal(await page.evaluate(id=>G.players[id].mor,id),20);
  await go('ppConfirm'); assert.equal(await page.evaluate(id=>sqGrade(G.players[id]),id),0);
  await go('ppRevert'); assert.equal(await page.evaluate(id=>sqGrade(G.players[id]),id),4);
  await go('ppPreset','milDone'); await go('ppConfirm');
  assert.equal(await page.evaluate(id=>edrMilLabel(G.players[id]),id),'군필');
  await go('ppRevert'); await go('ppPreset','milExempt'); await go('ppConfirm');
  assert.equal(await page.evaluate(id=>edrMilLabel(G.players[id]),id),'면제');
  note('one window, preserved staff draft, hidden field, grievance and military status');
  await go('edrEnt','c:'+tid); await shot('finance');
  await go('efPreview','calm'); await go('efAll','none');
  await page.locator('#edr-fl [data-ef-id="'+id+'"]').check(); await shot('batch');
  await go('efApply');
  assert.deepEqual(await page.evaluate(([id,q])=>[sqGrade(G.players[id]),G.players[q].grv.sal],[id,q]),[0,21]);
  assert.equal(await btn('flUnit','eok').getAttribute('aria-pressed'),'true');
  assert.equal(+(await fl('cash').inputValue()),data.cash/100);
  await fl('cash').fill('1,2'); await go('flApply');
  assert.equal(await page.evaluate(()=>G.teams[G.user].cash),data.cash);
  assert.match(await page.innerText('#edr-fl .pp-msg'),/숫자/);
  await fl('cash').fill('1,250.5'); await go('flReview');
  assert.match(await page.innerText('#edr-fl .fl-review'),/1,250.5억 원 \(125,050백만 원\)/);
  await go('flReview');
  await fl('cash').fill('12.5'); await go('flUnit','base');
  assert.equal(+(await fl('cash').inputValue()),1250);
  await go('flReset'); await go('flUnit','eok');
  assert.equal(await btn('flApply').isDisabled(),true);
  await go('flFunds','50');
  await page.selectOption('.eq-funds select','sign'); await go('flFunds','10'); await go('flFunds','debt');
  await page.selectOption('.eq-funds select','pay'); await go('flFunds','100');
  await page.selectOption('.eq-funds select','ops'); await go('flFunds','10');
  assert.equal(+(await fl('cash').inputValue()),data.cash/100+50);
  await go('flReview'); await shot('money');
  await go('flApply');
  assert.deepEqual(await page.evaluate(()=>[G.teams[G.user].cash,b3Left(G.user,'s'),edrDebt(G.user)]),[data.cash+5000,data.sign+1000,0]);
  const budgets=()=>page.evaluate(()=>[b3Left(G.user,'p'),b3Left(G.user,'o')]);
  assert.deepEqual(await budgets(),[data.pay+10000,data.ops+1000]);
  await page.locator('.pp-f [data-a="flUndo"]').click();
  assert.deepEqual(await budgets(),[data.pay,data.ops]);
  assert.deepEqual(await page.evaluate(()=>[G.teams[G.user].cash,b3Left(G.user,'s'),edrDebt(G.user)]),[data.cash,data.sign,1250]);
  await go('flFunds','10'); await go('flApply'); await go('flClose');
  await page.evaluate(id=>A.player(String(id)),id);
  await go('edrOpen','pp:'+id);
  assert.equal(await page.evaluate(()=>UI.edrPP?.id),id); await shot('player-card');
  await go('ppClose');
  await page.evaluate(()=>{closeSheets();A.go('roster:list');});
  note('selected complaints, all budgets, debt, undo and profile button');
  await topic('f'); await shot('foreign');
  assert.ok(data.foreign);
  await choose('p:'+data.foreign,'#'+data.foreign);
  assert.equal(await btn('ppPreset','milDone').count(),0);
  await go('edrPPAt',data.foreign+'|det|rx.adp');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.tc),data.foreign+'|rx.adp');
  const adapt=page.locator('[data-tc$="|rx.adp"]'), old=await adapt.inputValue();
  const val=await page.evaluate(()=>String(dv(60)));
  await adapt.fill(val===old?await page.evaluate(()=>String(dv(53))):val);
  await go('ppApply'); assert.notEqual(await adapt.inputValue(),old); await go('ppRevert'); assert.equal(await adapt.inputValue(),old);
  await go('ppClose');
  await topic('f'); await choose(E.of.ref,'#'+E.of.id);
  await fl('ad').fill('83'); await go('flApply'); await go('flClose');
  await topic('ov'); await shot('overseas');
  await page.selectOption('.ef-query select',E.op.team); await go('efPick',E.op.team);
  await shot('club'); await go('efRoster'); await choose(E.op.ref,'#'+E.op.id);
  await shot('ov-player');
  const key=await page.locator('#edr-fl [data-edr^="r."]').first().getAttribute('data-edr');
  await fl('name').fill('해외검수'); await fl(key).fill('200'); await go('flApply');
  assert.match(await page.innerText('#edr-fl .pp-msg'),/20~80/);
  assert.equal(await fl('name').inputValue(),'해외검수');
  await fl(key).fill('73.5'); await go('flReview'); await go('flApply');
  assert.equal(await fl('name').inputValue(),'해외검수'); await go('flClose');
  await page.evaluate(id=>A.ovlPlayer(id),E.op.id);
  assert.equal(await page.evaluate(()=>edrLockEnt()),E.op.ref);
  if(!await page.evaluate(()=>fmOn())){
    // A portrait repaint can detach a resolved button while the tab is switching.
    // Read the active tab and centre hit target in one frame, without scrolling the sheet.
    const edit='.ov-player-card .pf-name '+select('edrEnt',E.op.ref);
    const checkTarget=tab=>page.waitForFunction(({edit,tab})=>{
      const card=document.querySelector('.ov-player-card');
      const el=document.querySelector(edit);
      if(!el||card?.querySelector('.ptabs .on')?.dataset.v!==tab)return false;
      const r=el.getBoundingClientRect();
      return r.width>0&&r.height>0&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    },{edit,tab});
    await checkTarget('abil');
    await page.locator('.ov-player-card .ptabs [data-v="rec"]').click();
    await checkTarget('rec');
    await shot('ov-profile',0);
  }
  await go('edrEnt',E.op.ref); await shot('card');
  assert.equal(await page.evaluate(()=>UI.edrFl?.ref),E.op.ref);
  await go('flClose'); await page.evaluate(()=>{closeSheets(); A.go('roster:list');});
  note('foreign and Asian slots, candidate, overseas club and real player card');
  await topic('hs'); await shot('schools');
  await page.selectOption('.ef-query select',E.hf.team); await go('efPick',E.hf.team);
  await shot('school'); await fl('acct').fill('320'); await go('flApply');
  await go('efRoster'); await choose(E.hf.ref,E.hf.name);
  await shot('member'); await fl('name').fill('김부원'); await go('flApply'); await go('flClose');
  await topic('hs'); await choose(E.ha.ref,'#'+E.ha.id); await fl('name').fill('박저학'); await go('flApply'); await go('flClose');
  await topic('hs'); await choose('p:'+data.senior,'#'+data.senior);
  assert.equal(await page.evaluate(()=>UI.edrPP.id),data.senior); await go('ppClose');
  await page.evaluate(ref=>A.amSch(ref.slice(3)),E.hf.team);
  if(await page.evaluate(()=>fmOn()))await go('edrLock'); else await go('edrEnt',E.hf.team);
  assert.equal(await page.evaluate(()=>UI.edrFl?.ref),E.hf.team); await go('flClose');
  await page.evaluate(ref=>A.amP(ref.slice(3)),E.hf.ref);
  assert.equal(await page.evaluate(()=>edrLockEnt()),E.hf.ref);
  await go('edrEnt',E.hf.ref);
  assert.equal(await page.evaluate(()=>UI.edrFl?.ref),E.hf.ref);
  await shot('am-card'); await go('flClose');
  await page.evaluate(()=>A.amBack());
  assert.equal(await page.evaluate(()=>schPageName()),E.hf.team.slice(3));
  const readBack=()=>page.evaluate(({E,id,key})=>{
    const val=(ref,k)=>edrWorld.view(ref)?.fields.find(f=>f.k===k)?.v;
    return [edrMilLabel(G.players[id]),sqGrade(G.players[id]),G.teams[G.user].cash,
      val(E.of.ref,'ad'),val(E.op.ref,key),val(E.op.ref,'name'),val(E.hf.team,'acct'),val(E.hf.ref,'name'),val(E.ha.ref,'name'),!!G.edited];
  },{E,id,key});
  const want=['면제',0,data.cash+1000,83,73.5,'해외검수',320,'김부원','박저학',true];
  assert.deepEqual(await readBack(),want);
  await page.evaluate(async()=>{ if(!await saveCurrentConfirmed())throw Error(SAVE_ERR); });
  await openSiteGame(page,url);
  await page.evaluate(async()=>{if(!await A.slotLoad(1))throw Error('load failed');});
  assert.deepEqual(await readBack(),want); assert.equal(await page.evaluate(()=>edrStack().length),0);
  assert.deepEqual(errors,[]);
  note('high school team, grades, generated members, live shortcuts and reload');
  const school=await page.evaluate(()=>{
    G.unemp=true;
    const n=hsDirOpenings()[0],err=hsDirTake(n);
    if(err)throw Error(err);
    A.hsdGo('fin');
    return {ref:'hs:'+n,bud:G.hsDir.bud,dis:G.hsDir.dis};
  });
  if(!await btn('edrLock').count())await go('menu');
  await go('edrLock');
  assert.equal(await page.evaluate(()=>UI.edrFl?.ref),school.ref);
  await shot('director');
  await fl('bud').fill('211.25'); await go('flSchoolFunds','100'); await go('flSchoolFunds','dis');
  assert.equal(await fl('bud').inputValue(),'311.25');
  assert.match(await page.innerText('#edr-fl .eq-amount'),/31,125만 원/);
  await go('flApply');
  const balance=()=>page.evaluate(()=>[G.hsDir.bud,G.hsDir.dis]);
  assert.deepEqual(await balance(),[311.25,0]);
  await page.locator('.pp-f [data-a="flUndo"]').click();
  assert.deepEqual(await balance(),[school.bud,school.dis]);
  await go('flClose');
  await page.locator('.hsj-h '+select('edrEnt',school.ref)).click();
  assert.equal(await page.evaluate(()=>UI.edrFl?.ref),school.ref);
  await go('flClose');
  assert.deepEqual(errors,[]);
  note('school director editor shortcut, active balance and parent complaints');
}
(async()=>{
  const server=await startSiteServer(path.resolve(process.argv[2]||'site'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  try{
    for(const width of process.env.WIDTH?[+process.env.WIDTH]:[1366,390]){
      const phone=width<=700;
      const page=await browser.newPage({viewport:{width,height:phone?844:768},isMobile:phone,hasTouch:phone});
      try{ await check(page,width,server.url); }
      catch(e){
        if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'world-error-'+width+'.png')});
        console.error(await page.locator('.pp-msg,.pp-err').allTextContents()); throw e;
      }finally{await page.close();}
    }
  }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e.stack); process.exitCode=1;});
