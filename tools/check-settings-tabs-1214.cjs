// Check both arrangements against the same controls in a disposable game.
// Run after bash build.sh. SHOT_DIR is optional and stays outside the repo.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {reviewBrowser}=require('./ui-review-1213.cjs');

function inspectSettings(){
  const hub=document.querySelector('.cfg-hub');
  const doc=document.scrollingElement,area=hub.querySelector('.cfg-scroll');
  const rect=e=>e.getBoundingClientRect();
  const bad=[];
  for(const el of hub.querySelectorAll('.cfg-toolbar button,.cfg-grid .card,.cfg-column button,.tn-r input')){
    if(!el.offsetWidth)continue;
    const r=rect(el);
    // Mobile buttons grow a transparent tap area via ::after. Measure the visible
    // text and icon instead, including the small information-button glyphs.
    let clipped=false;
    if(el.matches('button')){
      const range=document.createRange();range.selectNodeContents(el);
      clipped=[...range.getClientRects()].some(c=>c.width>0&&(c.x<r.x-1||c.right>r.right+1));
    }
    if(r.x<rect(hub).x-1||r.right>rect(hub).right+1||clipped)
      bad.push([el.className,el.innerText.slice(0,40),r.x,r.right,el.scrollWidth,el.clientWidth]);
  }
  // The older layout combines secondary help buttons, not the actual settings.
  const controls=[...hub.querySelectorAll('.card [data-a]:not(.hi-i),.card input[data-tn],#secNameIn')].map(e=>
    [e.tagName,e.id,e.dataset.a,e.dataset.v,e.dataset.tn,e.dataset.k].join('|'));
  return {controls,bad,x:doc.scrollWidth-innerWidth,y:doc.scrollHeight-innerHeight,
    dx:area.scrollWidth-area.clientWidth,dy:area.scrollHeight-area.clientHeight,
    active:hub.querySelector('.cfg-tabs .on')?.dataset.v,layout:hub.querySelector('.cfg-layout [aria-pressed=true]').dataset.v};
}
async function verify(app,w,h){
  const {page:p,errors,go,settle}=await app.prepare(w,h);
  p.setDefaultTimeout(9000);
  const touch=w<700,desk=w>=1100,dir=process.env.SHOT_DIR;
  const hit=async q=>{
    const b=p.locator(q).first();
    if(touch)await b.tap();else await b.click();
    await settle(225);
  };
  const layout=v=>hit(`[data-a=cfgLayout][data-v="${v}"]`);
  const choose=k=>hit(`.cfg-tabs [data-v="setg:${k}"]`);
  const seen=async(label,full=desk)=>{
    const s=await p.evaluate(inspectSettings);
    assert.deepEqual(errors,[],label);
    assert.deepEqual([s.x,s.y,s.dx],[0,0,0],label+' overflow outside settings');
    assert.deepEqual(s.bad,[],label+' clipped controls');
    if(full)assert(s.dy<=1,`${label} scrolls ${s.dy}px`);
    if(dir){
      fs.mkdirSync(dir,{recursive:true});
      await p.screenshot({path:path.join(dir,`${label}-${w}.png`),animations:'disabled'});
    }
    return s;
  };
  try{
    await go('cfg:set');
    assert.equal((await seen('first')).active,'setg:view');
    assert.equal(await p.locator('[data-a=foRatingChoose][aria-pressed=true]').getAttribute('data-v'),'previous');
    const current=[],previous=[];
    for(const k of desk?['view','run','rule','team']:['view','menu','run','rule','team']){
      await choose(k);
      const s=await seen(k);
      assert.equal(s.active,'setg:'+k);
      assert.equal(s.layout,'tabs');
      current.push(...s.controls);
    }
    const tid=await p.evaluate(()=>G.user);
    const nick=`[data-tn="${tid}"][data-k=nick]`;
    const names=()=>p.evaluate(()=>[team(G.user).nick,G.secName||'']);
    const original=await names();
    await p.fill(nick,'가나다라마바사아자차');
    await p.fill('#secNameIn','테스트비서');
    await choose('view');
    await hit('[data-a=foRatingChoose][data-v=current]');
    await hit('[data-a=foWallChoose][data-v=park]');
    await seen('stadium');
    await hit('[data-a=foSkinChoose][data-v=custom]');
    await seen('custom',w>=1366);
    await hit('[data-a=foWallChoose][data-v=base]');
    await hit('[data-a=foSkinChoose][data-v=team]');
    await choose('team');
    assert.equal(await p.inputValue(nick),'가나다라마바사아자차');
    assert.equal(await p.inputValue('#secNameIn'),'테스트비서');
    assert.deepEqual(await names(),original);
    await layout('legacy');
    if(desk)previous.push(...(await seen('legacy',false)).controls);
    else for(const k of ['run','rule','view']){
      await choose(k);
      previous.push(...(await seen('legacy-'+k,false)).controls);
    }
    assert.equal(await p.evaluate(()=>localStorage.getItem(CFG_LAYOUT_KEY)),'legacy');
    assert.deepEqual(current.sort(),previous.sort(),'missing, changed or duplicated control');
    assert.equal(await p.inputValue(nick),'가나다라마바사아자차');
    await p.locator('.cfg-hub .cfg-scroll').evaluate(e=>{e.scrollTop=e.scrollHeight;});
    await settle();
    assert(await p.locator('[data-a=bdayOff]').first().evaluate(e=>{
      const r=e.getBoundingClientRect(),bottom=e.closest('.cfg-scroll').getBoundingClientRect().bottom;
      return r.top>=0&&r.bottom<=bottom+1&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),'last option must be reachable in legacy mode');
    await layout('tabs');
    await choose('view');
    assert.equal(await p.locator('[data-a=foRatingChoose][data-v=current]').getAttribute('aria-pressed'),'true');
    assert.equal(await p.evaluate(()=>localStorage.getItem(CFG_LAYOUT_KEY)),'tabs');
    await go('cfg:auth');
    await hit('.authx [data-a=stopCfg]');
    assert.equal((await seen('stop-link')).active,'setg:run');
    await p.evaluate(()=>A.moneyCfg());
    await settle();
    assert.equal((await seen('money-link')).active,desk?'setg:view':'setg:menu');
    await p.locator('[data-a=moneyView]').first().waitFor({state:'visible'});
    if(desk){
      // Exercise the extra names without simulating a second season.
      await choose('team');
      await p.evaluate(()=>{
        window.initialClubs=G.teams;
        G.teams=G.teams.concat(G.teams.map((t,i)=>({...t,id:i+G.teams.length})));
        render();
      });
      try{
        assert.equal(await p.locator('.tn-r:visible').count(),10);
        assert.equal(await p.locator('.tn-r [data-tn]').count(),60);
        await hit('[data-a=cfgTeamPage][data-v="1"]');
        const last='input[data-tn="19"][data-k=nick]';
        await p.fill(last,'스무번째');
        await seen('expanded');
        await hit('[data-a=cfgTeamPage][data-v="0"]');
        assert.equal(await p.inputValue(nick),'가나다라마바사아자차');
        assert.equal(await p.evaluate(()=>tnRead().find(t=>t.id===19).nick),'스무번째');
      }finally{
        await p.evaluate(()=>{G.teams=window.initialClubs;delete window.initialClubs;render();});
      }
    }
    assert.deepEqual(await names(),original);
    await layout('legacy');
    await p.reload({waitUntil:'domcontentloaded',timeout:90000});
    await p.waitForFunction(()=>typeof cfgLegacy==='function');
    assert(await p.evaluate(()=>cfgLegacy()),'legacy preference lost on reload');
    assert.deepEqual(errors,[]);
    console.log('PASS',w,current.length,'controls, both layouts, drafts, shortcuts, colour and reload');
  }finally{await p.close();}
}
(async()=>{
  const app=await reviewBrowser(path.resolve('index.html'));
  try{for(const [w,h] of [[1366,768],[390,844]])await verify(app,w,h);}
  finally{await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
