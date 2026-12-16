/* Run with node tools/check-amateur-follow-1215.cjs after building index.html.
   Use the real watch list, draft board, save slot and star button on both layouts. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
 const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  const failures=[];
  for(const width of [390,1366]){
   const touch=width<700,ctx=await browser.newContext({viewport:{width,height:touch?844:768},hasTouch:touch,isMobile:touch});
   try{
    const page=await ctx.newPage(),errors=[];
    const tap=loc=>touch?loc.tap():loc.click();
    const ready=()=>page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
    await page.route('https://**/*',r=>r.abort());
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(server.url);await ready();
    const sample=await page.evaluate(()=>{
     DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();
     G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(5,10);
     const rows=amProspectRows('all'),big=x=>amTier(amEstOf(x)).t===AM_TIERS[0][1];
     const player=rows.find(x=>x.kind==='e'&&big(x)),manual=rows.find(x=>x.kind==='e'&&!big(x));
     if(!player||!manual)throw Error('Need both an automatic prospect and an ordinary prospect');
     const gr=AM_GRS.slice(1).find(([g])=>amProspectRows(g).some(x=>x.id===player.id))[0];
     UI.amF={gr,pg:'all',ar:'all',srt:'est',p:0};
     G.cfg=G.cfg||{};G.cfg.amAuto=false;
     G.amFw=G.amFw||{};G.amFw[G.user]=[];G.shortlist=[];
     amFollow(manual.id,true);amFollow('s:'+player.sch,true);
     A.go('league:am');A.itab('amhub:ply');
     return {id:player.id,manual:manual.id,school:'s:'+player.sch,gr,club:G.user,day:G.day};
    });
    const checkbox=page.locator('input[data-a="amAuto"]');
    const star=page.locator('.am-ptable button.am-star[data-v="'+sample.id+'"]');
    async function state(on,step){
     const value=await page.evaluate(({id,manual,school})=>{
      const ids=amFollowIds(G.user);
      return {mode:G.cfg.amAuto,followed:ids.includes(id),watch:obsFollowSet(G.user).has(id),manual:ids.includes(manual),school:ids.includes(school),
        pressed:document.querySelector('.am-ptable button.am-star[data-v="'+id+'"]')?.getAttribute('aria-pressed'),
        bounded:ids.length<=AM_FW_MAX&&document.documentElement.scrollWidth<=innerWidth+1};
     },sample);
     assert.deepEqual(value,{mode:true,followed:on,watch:on,manual:true,school:true,pressed:String(on),bounded:true},step+' '+JSON.stringify(value));
    }
    assert.equal(await checkbox.isChecked(),false);
    if(touch){
     const list=page.locator('.am-pscroll');
     const next=list.locator('[aria-label="다음 열"]'),prev=list.locator('[aria-label="앞 열"]');
     const headers=()=>list.locator('thead th:visible').allTextContents();
     const initial=await headers(),seen=new Set(initial);
     const rows=await list.locator('tbody tr').count();
     assert.ok(rows>1&&rows<=100);
     let n=0;
     while(await next.isEnabled()){
      assert.ok(++n<=3,'unexpected number of prospect pages');
      await tap(next);
      for(const heading of await headers())seen.add(heading);
      assert.equal(await list.locator('tbody tr').count(),rows);
      assert.equal(await star.isVisible(),true,'pinned name and star');
     }
     assert.ok(n>0&&seen.size===4,'all four columns remain accessible');
     await page.evaluate(()=>render());
     assert.ok(await next.isDisabled(),'last column page survives repaint');
     for(let i=0;i<n;i++)await tap(prev);
     assert.deepEqual(await headers(),initial);
     assert.ok(await prev.isDisabled());
    }
    await tap(checkbox);await state(true,'initial automatic registration');
    await tap(star);await state(false,'manual removal survives the immediate repaint');
    await page.evaluate(()=>render());await state(false,'second repaint');
    await tap(checkbox);await tap(checkbox);await state(false,'off and on');
    const slot=await page.evaluate(async()=>{if(!await saveCurrentConfirmed())throw Error('Save failed');return curSlot();});
    await page.reload();await ready();
    const open=page.locator('[data-a="tsCont"][data-v="'+slot+'"]:visible').first();
    await tap(open);await page.waitForFunction(()=>G&&!UI.title);
    assert.deepEqual(await page.evaluate(()=>[curSlot(),G.user,G.day]),[slot,sample.club,sample.day]);
    await page.evaluate(gr=>{UI.amF={gr,pg:'all',ar:'all',srt:'est',p:0};A.go('league:am');A.itab('amhub:ply');},sample.gr);
    await state(false,'reload and revisit');
    await tap(star);await state(true,'explicit re-add');
    await page.evaluate(id=>A.obsDrop('am:'+id),sample.id);await state(false,'observation list removal');
    await tap(star);await state(true,'explicit re-add from the list');
    const audit=await page.evaluate(({id,club})=>{
     const ok=(v,msg)=>{if(!v)throw Error(msg);};
     const candidates=amProspectRows('all'),big=x=>amTier(amEstOf(x)).t===AM_TIERS[0][1];
     const seniors=candidates.filter(x=>x.kind==='p'),senior=seniors.find(big);
     ok(senior,'Need a draft prospect rated at the top tier');
     const key=senior.id,has=()=>amFollowIds(club).includes(key)&&G.shortlist.includes(key);
     ok(has(),'senior appears on both lists');
     A.star(String(key));render();
     ok(!amFollowIds(club).includes(key)&&!G.shortlist.includes(key),'draft board removal');
     A.star(String(key));ok(has(),'draft board re-add');
     A.obsDrop('dr:'+key);render();
     ok(!amFollowIds(club).includes(key)&&!G.shortlist.includes(key),'draft observation removal');
     A.amFollow(id);ok(!amFollowIds(club).includes(id),'repeat removal');
     const other=G.teams.find(t=>t.id!==club).id,otherList=amFollowIds(other);
     // The same player can be a top prospect for another club. Hold the rating fixed for this check.
     const target=G.amU.L[id];target.pot=99;target.hidT=0;
     G.user=other;G.shortlist=[];G.amFw[other]=[];
     ok(big(amProspectRows('all').find(x=>x.id===id)),'other club rating');
     amAutoFollow();ok(amFollowIds(other).includes(id),'removal must be local to the first club');
     G.user=club;G.shortlist=[];G.amFw[other]=otherList;
     amAutoFollow();ok(!amFollowIds(club).includes(id),'return to the first club');
     // Old saves may have only a full ordered draft shortlist. It owns the same 80 slots.
     const full=seniors.filter(x=>!big(x)).slice(0,AM_FW_MAX).map(x=>x.id);
     ok(full.length===AM_FW_MAX,'Need at least 80 ordinary draft prospects');
     G.amFw[club]=[];G.shortlist=full.slice();
     const original=window.R;let calls=0;window.R=(...a)=>{calls++;return original(...a);};
     try{
      ok(amAutoFollow()===0,'a full board must not receive automatic registrations');
      ok(JSON.stringify(G.shortlist)===JSON.stringify(full),'legacy board order and membership');
      ok(amFollowIds(club).length===AM_FW_MAX,'shared cap');
      amFollow(full.at(-1),false);ok(amAutoFollow()===1,'fill only the available slot');
      ok(amFollowIds(club).length===AM_FW_MAX&&full.slice(0,-1).every(x=>amFollowIds(club).includes(x)),'keep manual entries');
      ok(!calls,'automatic registration consumed the main random sequence');
     }finally{window.R=original;}
     return {id,key,max:AM_FW_MAX,calls};
    },sample);
    assert.deepEqual(errors,[]);
    console.log(width,'관심 해제·재등록·저장 복구·다른 구단·기존 보드',audit);
   }catch(e){failures.push(width+' '+e.message);console.error(width,e.stack);}
   finally{await ctx.close();}
  }
  assert.deepEqual(failures,[]);
 }finally{if(browser)await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
