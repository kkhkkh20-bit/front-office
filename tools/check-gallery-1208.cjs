/* 야구 갤러리 · 인터뷰 다양화 (owner 12-08): gallery board at PC and phone widths (no page scroll on PC, no horizontal overflow at 390),
   tabs/heads/board switch, 불판 and a post view with 베스트 댓글, old fan-board links (UI.fbo) still open a .fth.open post.
   Builds in memory; never writes index.html or dist. GALLERY_OUT=<dir> saves screenshots. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {build}=require('./build.cjs');
const root=path.resolve(__dirname,'..');
async function checkBrowser(html){
  const {chromium}=require('playwright');
  const server=http.createServer((req,res)=>{ const rel=decodeURIComponent(req.url.split('?')[0]);
    if(rel==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return;}
    if(rel.startsWith('/api/')){res.writeHead(503,{'Content-Type':'application/json'});res.end('{"ok":false}');return;}
    const file=path.join(root,rel);if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()){res.writeHead(200);fs.createReadStream(file).pipe(res);return;}res.writeHead(404);res.end(); });
  await new Promise(r=>server.listen(0,'127.0.0.1',r)); let browser;
  const layout=async(page,width,tag)=>{
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'no horizontal overflow '+width+' '+tag);
    if(width>=1000)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'no desktop page scroll '+tag);
    assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.gal-card, .gal-card *, .gal-tabs, .gal-sw, .gal-post p')].every(el=>{const r=el.getBoundingClientRect();return r.width===0||r.right<=innerWidth+2;})),'rows fit '+width+' '+tag); };
  /* phones fold role=tablist rows into a select; tap the button when visible, else pick the tab through its action */
  const tab=async(page,v)=>{ const b=page.locator('[data-a="galT"][data-v="'+v+'"]').first(); if(await b.isVisible())await b.click(); else await page.evaluate(x=>A.galT(x),v); };
  const shot=async(page,name)=>{ if(process.env.GALLERY_OUT){ fs.mkdirSync(process.env.GALLERY_OUT,{recursive:true}); await page.screenshot({path:path.join(process.env.GALLERY_OUT,name+'.png')}); } };
  try{
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1440,900],[1366,768],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
      await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      /* a season 12 days in, played by the engine (auto answers), so boards have real games, 불판 and predictions */
      await page.evaluate(()=>{DEMO.on=false;withRng(120801,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;closeSheets();
        G.auto={sal:true,fre:true,mgr:true,tro:true,raid:true};G.scoutAuto=true;try{G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1]));}catch(e){}
        withRng(120802,()=>{ let n=0; while(n++<400&&!(period()==='season'&&G.day>=G.cal.open+(+(window.__GD||12)))){ G.live=null;G.res=null;G.stops=[];G.matchAwait=null; for(const e of (G.evs||[]))if(!e.done)try{evPick(e.id,e.def??0,true);}catch(x){e.done=true;}
          if(G.iv&&!G.iv.done){let k=0;while(!G.iv.done&&k++<9)ivAnswer(0);} if(G.offers&&G.offers.length)try{answerOffer(G.offers[0].id,false);}catch(x){} if(G.draft&&!G.draft.done)try{advanceDraft(false);}catch(x){} advance('day'); } });
        G.mails=[];UI.galB=null;UI.galP=0;UI.galO=null;UI.galT='all';UI.galH='all';A.go('club:fans');UI.it=UI.it||{};UI.it.mg_club_fans='fans';render();});
      await page.waitForTimeout(300);
      const phone=width<700; const rowSel=phone?'.gal-card':'.gal-list tbody tr';
      assert.ok(await page.locator(rowSel).count()>=5,'gallery rows '+width);
      let txt=await page.locator('main').innerText(); assert.match(txt,/갤러리/); assert.match(txt,/전체글/); assert.match(txt,/개념글/); assert.match(txt,/불판/); assert.doesNotMatch(txt,/KBO/);
      if(!phone){ const hd=await page.locator('.gal-list thead').innerText(); for(const h of ['번호','제목','글쓴이','작성일','조회','추천'])assert.ok(hd.includes(h),'column '+h); }
      await layout(page,width,'list'); await shot(page,'gallery-list-'+width);
      /* 불판 tab, open the first 불판 */
      await tab(page,'bul'); await page.waitForTimeout(150);
      assert.ok(await page.locator(rowSel).count()>=1,'불판 rows'); await page.locator(rowSel).first().click(); await page.waitForTimeout(200);
      const post=page.locator('.gal-post'); assert.equal(await post.count(),1,'post view'); txt=await post.innerText(); assert.match(txt,/불판/); assert.ok(await post.locator('.fcm').count()>=4,'불판 comments'); assert.ok(await post.locator('.gal-inn').count()>=3,'inning tags');
      if(await post.locator('.gal-best').count())assert.match(await post.locator('.gal-best').innerText(),/베스트 댓글/);
      await layout(page,width,'bul'); await shot(page,'gallery-bul-'+width);
      /* 전체글 → 말머리 분석 → prediction post with 고닉 memory */
      await tab(page,'all'); await page.locator('[data-a="galH"][data-v="분석"]').first().click(); await page.waitForTimeout(150);
      const pred=page.locator(rowSel,{hasText:'순위 예상 모음'}); if(await pred.count()){ await pred.first().click(); await page.waitForTimeout(150); const pt=await page.locator('.gal-post').innerText(); assert.match(pt,/작년/); assert.ok(await page.locator('.gal-post .gal-tbl').count()===1,'prediction table'); await layout(page,width,'pred'); await shot(page,'gallery-pred-'+width); }
      /* 12-08b: main board is the league-wide gallery, paged, with filler posts and 고닉 fights */
      await page.locator('[data-a="galH"][data-v="all"]').first().click(); await page.locator('.gal-sw [data-a="galB"][data-v="lg"]').click(); await page.waitForTimeout(200);
      assert.ok(await page.locator('.gal-pg').count()===1,'pager'); const n1=await page.locator(rowSel).count(); assert.ok(n1>=20,'main board rows '+n1);
      await page.locator('.gal-pg [data-a="galP"][data-v="1"]').first().click(); await page.waitForTimeout(150); assert.ok(await page.locator(rowSel).count()>=1,'page 2 rows'); await layout(page,width,'page2'); await shot(page,'gallery-page2-'+width);
      const fid=await page.evaluate(()=>{ const q=galPosts('lg',galBaseOf('lg')).find(p=>(p.cm||[]).some(c=>c.fight)); if(!q)return null; UI.galP=0; UI.galO=q.id; render(); return q.id; });
      if(fid){ await page.waitForTimeout(150); assert.ok(await page.locator('.gal-post .fcm.re').count()>=3,'fight replies'); await layout(page,width,'fight'); await shot(page,'gallery-fight-'+width); }
      await page.evaluate(()=>{ UI.galO=null; UI.galP=0; render(); });
      /* league board */
      await page.locator('[data-a="galH"][data-v="all"]').first().click(); await page.locator('.gal-sw [data-a="galB"][data-v="lg"]').click(); await page.waitForTimeout(200);
      txt=await page.locator('main').innerText(); assert.match(txt,/야구 갤러리/); assert.ok(await page.locator(rowSel).count()>=3,'league rows'); await layout(page,width,'league'); await shot(page,'gallery-league-'+width);
      /* another club through the select */
      const other=await page.evaluate(()=>String(G.teams.find(t=>t.id!==G.user).id)); await page.locator('.gal-sw select').selectOption(other); await page.waitForTimeout(200);
      txt=await page.locator('main').innerText(); assert.ok(txt.includes(await page.evaluate(id=>tnick(+id)+' 갤러리',other)),'other club board'); await layout(page,width,'other');
      /* old fan-board link: UI.fbo opens the thread inside .fth.open */
      const fb=await page.evaluate(()=>{ const t=fanThreads()[0]; if(!t)return null; UI.fbf='all'; UI.fbo=t.id; A.go('club:fans'); UI.it=UI.it||{}; UI.it.mg_club_fans='fans'; render(); return t.title; });
      if(fb){ await page.waitForTimeout(150); assert.equal(await page.locator('.fth.open').count(),1,'legacy open'); assert.ok((await page.locator('.fth.open').innerText()).includes(fb.slice(0,10)),'legacy title'); }
      /* news hub community column links into the gallery */
      await page.evaluate(()=>{ A.go('club:hub'); UI.it=UI.it||{}; UI.it.mg_club_fans='hub'; render(); }); await page.waitForTimeout(150);
      if(!phone||await page.locator('[data-a="hubC"][data-v="comm"]').count()){ if(phone)await page.locator('[data-a="hubC"][data-v="comm"]').click(); const h=page.locator('[data-a="galHub"]').first(); if(await h.count()){ await h.click(); await page.waitForTimeout(200); assert.equal(await page.locator('.gal-post').count(),1,'hub → gallery post'); } }
      await layout(page,width,'hub-open'); await shot(page,'gallery-from-hub-'+width);
      assert.deepEqual(errors,[],'browser errors '+width);
      console.log('PASS gallery UI '+width+'x'+height);
      await context.close(); }
  }finally{ await browser?.close(); await new Promise(r=>server.close(r)); } }
(async()=>{ const bundle=build({root,write:false}); await checkBrowser(bundle.html); })().catch(e=>{ console.error(e.stack||e); process.exitCode=1; });
