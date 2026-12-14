/* Real interactions on the compiled game. Anonymous, disposable contexts.
   The visual gallery also checks routes without opening secondary controls. */
const {reviewBrowser,reviewMeasure}=require('./ui-review-1213.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');

function measureGM(){
  const el=(q,r=document)=>r.querySelector(q);
  const rect=e=>e.getBoundingClientRect();
  const main=el('main.content'),card=el('.me-pc'),face=el('.pf-fm-face',card),img=el('.av',face);
  const panels=[...main.querySelectorAll('.ws-panels>.ws-panel')].filter(x=>x.offsetWidth);
  const title=e=>e.querySelector('.row.between:first-child,h2.sec:first-child');
  const a=rect(card),f=rect(face),im=rect(img),id=rect(el('.pf-fm-name',card)),key=rect(el('.pc-keys',card));
  const attr=rect(el('.pc-attrs',card)), summary=rect(el('.pc-sum',card));
  const top=panels.slice(0,3).map(e=>rect(title(e)||e).top);
  const diff=l=>Math.max(...l)-Math.min(...l);
  const stats=Array.from(main.querySelectorAll('.me-tb .tbk .tile>.g')).map(e=>[e.scrollWidth-e.clientWidth,e.getBoundingClientRect().height/parseFloat(getComputedStyle(e).lineHeight)]);
  const overlaps=(r,b)=>Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1&&Math.min(r.right,b.right)-Math.max(r.left,b.left)>1;
  return {width:main.clientWidth,cols:panels.slice(0,3).map(e=>rect(e).width),titles:diff(top),
    sym:Math.abs(f.left-a.left-(a.right-f.right)),gutter:f.left-a.left,
    inset:Math.max(Math.abs(f.width-im.width),Math.abs(f.height-im.height)),stats,
    blocks:[f.bottom<=id.top+1,f.bottom<=key.top+1,!overlaps(id,key),Math.max(id.bottom,key.bottom)<=summary.top+1,summary.bottom<=attr.top+1],
    src:img.complete&&img.naturalHeight>0,pages:document.querySelectorAll('.gm-pages .ws-page').length};
}
function measureRoster(){
  const root=document.querySelector('.roster-actions'),sel=q=>root.querySelector(q);
  const controls=[sel('.rseg-cap>button'),sel('[data-list-action=rscope]'),sel('.fbar-b'),sel('.roster-limit'),sel('.mmenu-b')];
  const boxes=controls.map(b=>b.getBoundingClientRect());
  const range=k=>Math.max(...boxes.map(r=>r[k]))-Math.min(...boxes.map(r=>r[k]));
  const pitch=sel('.rseg-cap>button:last-of-type'), r=pitch.getBoundingClientRect();
  const target=document.elementFromPoint(r.right-1.5,r.top+r.height/2)?.closest('button');
  return {y:range('top'),h:range('height'),heights:boxes.map(r=>Math.round(r.height)),
    pitch:target===pitch,cut:controls.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className),
    fit:boxes.every(r=>r.width>0&&r.left>=0&&r.right<=innerWidth+.1),options:sel('[data-list-action=rscope]').selectedOptions[0].textContent,
    traitShortcut:!!document.querySelector('main [data-v="roster:traits"],.fm-sub [data-v="roster:traits"]')};
}
async function run(){
  const app=await reviewBrowser(process.env.HTML||'index.html');
  const out=process.env.SHOT_DIR;
  if(out)fs.mkdirSync(out,{recursive:true});
  try{
    for(const phone of [true,false]){
      const sizes=phone?[[390,844],[320,667],[360,800],[430,932]]:[[1366,768],[768,1024],[1100,768],[1280,720],[1710,900],[1920,1080]];
      const {page:p,go,settle,errors}=await app.prepare(...sizes[0]);
      p.setDefaultTimeout(10000);
      const loc=x=>p.locator(x);
      const click=async(x,after=450)=>{const b=typeof x==='string'?loc(x):x;if(phone)await b.tap();else await b.click();await settle(after);};
      const shot=async n=>{if(out)await p.screenshot({path:path.join(out,n+'.png'),animations:'disabled'});};
      const check=async name=>{
        const m=await p.evaluate(reviewMeasure);
        assert.ok(m.x<=1&&m.y<=1,name+' document overflow');
        for(const k of ['hidden','double','touchConflicts','tabSpills'])assert.deepEqual(m[k],[],name+' '+k);
        assert.deepEqual(m.lostText.filter(([s])=>s!=='.pst-fill'),[],name+' clipped text');
      };
      const budget=()=>p.evaluate(()=>Array.from(document.querySelectorAll('#app .bud')).filter(b=>b.offsetWidth).map(b=>b.innerText));
      for(const [w,h] of sizes){
        if(p.viewportSize().width!==w){await p.setViewportSize({width:w,height:h}); await settle(350);}
        await go('me'); await check('GM '+w);
        const a=await p.evaluate(measureGM);
        assert.ok(a.src&&a.sym<=1&&a.gutter<=14&&a.inset<=1,w+' profile photograph '+JSON.stringify(a));
        assert.ok(a.blocks.every(Boolean),w+' identity, stats or detail obscured '+JSON.stringify(a.blocks));
        assert.ok(a.stats.length===3&&a.stats.every(([x,lines])=>x<2&&lines<1.05),w+' GM KPI '+JSON.stringify(a.stats));
        if(w>=1366){
          assert.equal(a.cols.length,3); assert.ok(Math.max(...a.cols)-Math.min(...a.cols)<1,w+' equal widths');
          assert.ok(a.titles<=1&&a.pages>1,w+' title rows '+JSON.stringify(a));
          assert.equal((await budget()).length,0,'budget hidden in profile');
          assert.equal(await loc('#app [data-v="inbox"]:visible').count(),1,w+' inbox shortcut');
          assert.equal(await loc('aside.fmside [data-v="inbox"]:visible').count(),1);
        }
        if([1366,390,1710].includes(w))await shot('gm-'+w);
        if(w===1366){
          for(const index of [1,2,0]){
            await click(loc('.gm-pages button').nth(index));
            assert.ok(await loc('.gm-pages button').nth(index).evaluate(b=>b.classList.contains('on')));
          }
          assert.ok(await loc('.me-pc').isVisible());
          await p.keyboard.press('F4');await settle(280);assert.equal(await p.evaluate(()=>UI.tab),'inbox','F4 remains available');
        }
        await go('roster:all');
        const r=await p.evaluate(measureRoster);
        assert.ok(r.y<=1&&r.h<=1&&r.fit&&r.pitch&&!r.traitShortcut,w+' one toolbar and hit boxes '+JSON.stringify(r));
        assert.equal(r.options,'전체');assert.deepEqual(r.cut,[],w+' toolbar clipping');
        await check('roster '+w);
        console.log('ok',w,'aligned GM and roster',a.cols.map(x=>Math.round(x)).join('/'),r.heights[0]);
      }
      await p.setViewportSize({width:sizes[0][0],height:sizes[0][1]});await settle(350);
      await go('roster:list');
      const count=()=>loc('.rt-slot thead th').count(), n=await count();
      await click('.roster-limit'); assert.ok(await loc('.roster-counts').isVisible()); assert.ok(await loc('.roster-counts [data-n=now]').isVisible());
      await click('.roster-limit'); assert.ok(await loc('.roster-counts').isHidden());
      await click('.roster-manage .mmenu-b');
      for(const a of ['noEditOpen','trimOn','edrOpen'])assert.ok(await loc('.roster-manage [data-a='+a+']').isVisible(),a);
      await click('.roster-manage [data-a=noEditOpen]'); assert.ok(await loc('.ne-sheet').isVisible());
      await click('.ne-sheet .ne-foot [data-a=noEditClose]');assert.equal(await loc('.ne-sheet').count(),0);
      const filter='.roster-fbar .fbar-b', chooser='.roster-fbar [data-list-action=rosterPreset]';
      await click(filter);
      for(const key of ['full','base']){
        if(!await loc(chooser).isVisible())await click(filter);
        await loc(chooser).selectOption('p:'+key);await settle(300);
        if(key==='full')assert.ok(await count()>n,'detailed recording preset adds stat columns');
        else assert.equal(await count(),n);
      }
      await p.evaluate(()=>fbarClose()); await settle();
      for(const a of ['go','itab']){
        await p.evaluate(k=>A[k]('roster:traits'),a);await settle();
        assert.deepEqual(await p.evaluate(()=>[UI.tab,curSub('cfg')]),['cfg','traits'],a+' legacy link');
        assert.ok(await loc('.trait-book-body').isVisible());
      }
      await go('transfer:foreign');assert.equal((await budget()).length,1,'recruitment budget visible');
      await go('roster:list');assert.equal((await budget()).length,0,'no unrelated budget in roster');
      const cash=await p.evaluate(()=>{const t=team(G.user),c=t.cash;t.cash=-17844;render();return c;});
      await settle();assert.equal(await loc('.bud-alert:visible').count(),1,'debt remains visible');
      await p.evaluate(c=>{team(G.user).cash=c;render();},cash);
      await go('me');
      const area='.pl-contacts[data-pg="personalTarget"]';
      await p.evaluate(s=>workspaceReveal(s),area);await settle();
      const ids=()=>loc(area+' [data-k="personalTarget"]').evaluateAll(bs=>bs.map(b=>b.dataset.v));
      const first=await ids();assert.equal(first.length,6);
      await click(area+' .pgr button:last-child');
      const second=await ids();assert.ok(second.length&&!second.some(id=>first.includes(id)));
      await click(loc(area+' [data-k="personalTarget"]').first());
      assert.equal(await p.evaluate(()=>String(UI.personalTarget)),second[0]);
      await click(area+' .pgr button:first-child');
      assert.equal(await p.evaluate(()=>String(UI.personalTarget)),second[0],'paging never changes selection');
      assert.ok((await loc(area+' .pl-current').innerText()).includes(await p.evaluate(()=>G.players[UI.personalTarget].name)));
      assert.deepEqual(errors,[]);
      console.log('ok',phone?'touch':'desktop','management, count, detailed stats, links, budget and selected contact');
      await p.close();
    }
  }finally{await app.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
