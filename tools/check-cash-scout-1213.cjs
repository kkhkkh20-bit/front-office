/* Browser regression for deferred scout assignments. Captures remain outside the repository. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const out=process.env.CAPTURE_DIR||'/tmp/cash-flat/screenshots';
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=await startHtmlServer(path.resolve('index.html'));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
 try{
  for(const width of (process.env.ONLY_WIDTH?[+process.env.ONLY_WIDTH]:[1366,390])){
   const page=await browser.newPage({viewport:{width,height:width===1366?768:844},hasTouch:width===390,isMobile:width===390});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const native=[];page.on('dialog',async d=>{native.push(d.type());await d.dismiss();});
   const dialog=page.locator('#cfm [role="dialog"]');
   const press=async el=>{if(width===390)await el.tap();else await el.click();};
   const home=page.locator('button[data-a="tab"][data-v="home"]:visible,button[data-a="go"][data-v="home"]:visible').first();
   const stay=dialog.getByRole('button',{name:'계속 편집',exact:true});
   const apply=dialog.getByRole('button',{name:'확정하고 이동',exact:true});
   await page.route('https://**/*',r=>r.abort());
   await page.goto(server.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
   await page.evaluate(()=>{
    DEMO.on=false;localStorage.setItem('fo_snd','0');
    withRng(1213,()=>{buildWorld({lite:true});claimTeam(6);});
    G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
    UI.title=false;G.day=dnum(G.year,11,5);UI.tab='staff';UI.sub={staff:'scouts'};UI.it={scoutpg:'team'};
    for(const s of G.scouts){delete s.moveD;s.since=G.day-100;}
    const book=scNetEnsure(G.user,scNetYear());book.lv.jp=0;book.cost.jp=0;delete book.fixed?.jp;
    render();
   });
   const check=await page.evaluate(()=>{
    const oldRng=FO_RNG;let mainCalls=0;FO_RNG=()=>{mainCalls++;return .5;};try{
    const ok=(v,m)=>{if(!v)throw Error(m);};
    const s=G.scouts.find(s=>!s.nat);ok(s,'scout fixture');
    const before=JSON.stringify(G.scouts),net=JSON.stringify(G.scNet),cash=team(G.user).cash;
    // The overseas board stages a league and an optional division, distinct from an IREG region.
    for(const [key,title] of [['MLB:E','MLB 동부'],['MLB:W','MLB 서부'],['AAA:W','AAA 서부'],['NPB','NPB']]){
      scDraftStage('sbRole',[s.id,'intl']);scDraftStage('sbWhere',[s.id,key]);
      const d=scDraftCurrent(),p=d?.preview.copy.scouts.find(x=>x.id===s.id);
      const [lg,half]=key.split(':');
      ok(d?.ops.length===1&&p?.role==='intl'&&p.lg===lg&&(p.half||'')===(half||''),'wrong preview '+key);
      ok(document.querySelector('.sc-draft')?.textContent.includes('해외 · '+title),'missing destination '+key);
      ok(JSON.stringify(G.scouts)===before,'league already applied '+key);
      A.scDraftUndo();ok(JSON.stringify(G.scouts)===before&&!scDraftCurrent(),'undo failed '+key);
    }
    const reg=REG.find(r=>r!==s.region);
    scDraftStage('scMove',[s.id+':am:'+reg]);
    ok(JSON.stringify(G.scouts)===before,'assignment committed before confirmation');
    ok(scDraftCurrent()?.preview.copy.scouts.find(x=>x.id===s.id).region===reg,'assignment missing in preview');
    A.scDraftUndo();ok(JSON.stringify(G.scouts)===before&&!scDraftCurrent(),'undo changed real state');
    scDraftStage('sbRole',[s.id,'pro']);scDraftStage('sbWhere',[s.id,reg]);
    ok(scDraft.ops.length===1,'same scout counted twice');
    ok(scDraft.preview.copy.scouts.find(x=>x.id===s.id).role==='pro','pending role lost by destination edit');
    A.scDraftApply();ok(s!==G.scouts.find(x=>x.id===s.id),'confirmation must use batch');
    const applied=G.scouts.find(x=>x.id===s.id);ok(applied.role==='pro'&&applied.region===reg,'batch not applied');
    const original=intlNet('jp');scDraftStage('setIntl',['jp:3']);
    ok(intlNet('jp')===original&&JSON.stringify(G.scNet)===net,'network changed before confirmation');
    ok(scDraft.preview.cost>=0&&scDraftBar().includes('추가 확정 비용'),'cost not shown');
    A.scDraftUndo();ok(team(G.user).cash===cash,'cancel spent cash');
    scDraftStage('scgdSet',['pos','P']);scDraftStage('scgdSet',['type','stuff']);
    ok(G.scgd?.pos!=='P','target prematurely applied');
    A.scDraftApply();ok(G.scgd.pos==='P'&&G.scgd.type==='stuff','targets not applied');
    ok(mainCalls===0,'main R consumed '+mainCalls);return {scout:s.id,region:reg,mainCalls};
    }finally{FO_RNG=oldRng;}
   });
   await page.evaluate(()=>{UI.ff={t:'asia',r:'all',s:'rk'};A.go('scout:intl');});
   await page.locator('[data-a="setIntl"][data-v="jp:3"]').click();
   assert(await page.evaluate(()=>intlNet('jp')===0&&!!scDraftCurrent()),'DOM level click applied early');
   // The actual tab click is intercepted before the action dispatcher.
   await press(home);
   assert.deepEqual(native,[]);
   assert.equal(await dialog.count(),1);
   assert.match(await dialog.innerText(),/일본 정보망/);
   assert.match(await dialog.innerText(),/총비용.*증가/);
   assert.equal(await dialog.locator('li strong').innerText(),'3단계');
   assert.equal(await dialog.locator('li span').innerText(),'0단계');
   if(width===390)for(const b of [apply,stay])assert.ok((await b.boundingBox()).height>=44,'touch target');
   assert(await page.evaluate(()=>document.activeElement?.getAttribute('role')==='dialog'));
   await page.screenshot({path:path.join(out,'scout-leave-network-'+width+'.png')});
   await page.keyboard.press('Escape');
   assert.equal(await dialog.count(),0);
   assert(await page.evaluate(()=>intlNet('jp')===0&&!!scDraftCurrent()),'Esc applied or discarded network change');
   // Use the actual history stack. A synthetic popstate alone does not pop the guard.
   for(const state of ['visible','hidden']){
    await page.evaluate(()=>history.back());
    await dialog.waitFor({state,timeout:5000});
    assert(await page.evaluate(()=>history.state?.foGuard&&intlNet('jp')===0&&!!scDraftCurrent()),'back applied or discarded network change');
   }
   await press(home);await press(stay);
   assert(await page.evaluate(()=>intlNet('jp')===0&&!!scDraftCurrent()),'stay applied or discarded network change');
   await page.locator('[data-a="scDraftApply"]').click();
   const committed=await page.evaluate(()=>{const y=scNetYear();return {level:intlNet('jp'),cost:scNetRecord(G.user,y).cost.jp};});
   assert.equal(committed.level,3);assert(committed.cost>0,'confirmed level missing its cost');
   await page.evaluate(()=>A.scDraftApply());
   assert.equal(await page.evaluate(()=>scNetRecord(G.user,scNetYear()).cost.jp),committed.cost,'cost charged twice');
   await page.evaluate(()=>{A.go('staff:scouts');UI.it.scoutpg='team';render();const s=G.scouts.find(s=>!s.nat);delete s.moveD;UI.scSel=s.id;render();});
   const move=page.locator('[data-a="scMove"]').first();
   if(await move.count())await move.click();
   else await page.locator('[data-a="opt"][data-k="sAssign"]:not(.on)').first().click();
   assert(await page.evaluate(()=>!!scDraftCurrent()),'DOM assignment did not stage');
   await page.screenshot({path:path.join(out,'scout-pending-'+width+'.png')});
   const dims=await page.evaluate(()=>({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight,iw:innerWidth,ih:innerHeight}));
   assert(dims.w<=dims.iw,'page horizontal overflow '+JSON.stringify(dims));
   if(width===1366)assert(dims.h<=dims.ih,'PC page scroll '+JSON.stringify(dims));
   // old → new 12-15: browser confirm → one in-game comparison, same commit/stay semantics.
   await page.evaluate(()=>A.go('home'));
   assert.equal(await dialog.count(),1);
   assert.match(await dialog.innerText(),/스카우트 · 변경 1건/);
   await page.screenshot({path:path.join(out,'scout-leave-assignment-'+width+'.png')});
   await press(stay);
   assert(await page.evaluate(()=>!!scDraftCurrent()),'cancelled navigation discarded changes');
   assert.equal(await dialog.count(),0,'asked more than once');
   const want=await page.evaluate(()=>{const p=scDraftCurrent().preview.copy;return Object.fromEntries(Object.keys(p).filter(k=>JSON.stringify(p[k])!==JSON.stringify(G[k])).map(k=>[k,JSON.stringify(p[k])]));});
   assert(Object.keys(want).length>0,'no pending change to commit');
   await press(home);await press(apply);
   assert.equal(await dialog.count(),0);assert(await page.evaluate(()=>UI.tab==='home'&&!scDraftCurrent()),'did not resume home');
   const got=await page.evaluate(k=>Object.fromEntries(Object.keys(k).map(x=>[x,JSON.stringify(G[x])])),want);assert.deepEqual(got,want,'OK on leave must commit the pending changes');
   if(width===390){
    await page.evaluate(()=>{A.go('staff:scouts');scDraftStage('scgdSet',['pool','fa']);history.back();});
    await dialog.waitFor({state:'visible',timeout:5000});
    await press(apply);
    assert(await page.evaluate(()=>UI.tab==='home'&&!scDraftCurrent()&&G.scgd?.pool==='fa'),'phone back did not finish the confirmed move');
   }
   await page.evaluate(()=>{UI.tab='staff';UI.sub.staff='scouts';UI.it.scoutpg='team';render();scDraftStage('scgdSet',['pos','C']);});
   assert(await page.evaluate(()=>!!scDraftCurrent()),'missing pending change before switching saves');
   const oldSlot=await page.evaluate(()=>{const old=G;G={...G};const active=!!scDraftCurrent();G=old;return active;});
   assert.equal(oldSlot,false,'pending edits leaked across saves');
   await page.evaluate(()=>{G.last={...(G.last||{}),y:G.year-1,fins:{[G.user]:{inc:[['입장 수입',1000],['모기업 지원',2000]],exp:[['선수 연봉',3000]],support:2000,cash0:-2535,cash:-2535}}};A.go('club:fin');UI.it.fin='out';render();});
   assert(await page.locator('.fo-note').filter({hasText:'모기업 지원'}).count()>0,'settlement explanation missing');
   const help=page.locator('[aria-label="결산 설명 보기"]');await help.click();assert(await page.locator('#tipb.on').count(),'settlement help not opened');assert((await page.locator('#tipb.on').innerText()).includes('기존 마이너스 현금'),'wrong settlement explanation');await page.evaluate(()=>tipHide());
   await page.screenshot({path:path.join(out,'finance-outlook-'+width+'.png')});
   const finDims=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight,innerWidth,innerHeight]);
   assert(finDims[0]<=finDims[2]&&(width!==1366||finDims[1]<=finDims[3]),'finance page overflow '+finDims);
   assert.deepEqual(native,[],'browser dialog was opened');
   assert.deepEqual(errors,[],'browser errors');
   console.log('PASS scout pending/undo/role+destination/confirm/cost/target/leave/slot '+width,JSON.stringify(check),JSON.stringify(dims));
   await page.close();
  }
 }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
