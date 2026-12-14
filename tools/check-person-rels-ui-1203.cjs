/* Person relations (owner 12-03, FM Favoured/Disliked Personnel): a player whose requests we ignored and whose contract talks
   we blew up lists our GM under 싫어하는 인물 on his profile; a coach and an AI GM show their lists on the person card; our GM
   profile shows who favours / dislikes us. PC 1366x768 has no page scroll; 390px has no horizontal overflow. SHOT=<dir> saves screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..');
 let server,browser;
 try{
  server=await startHtmlServer(path.join(root,'index.html'));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort());await page.goto(server.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const S=await page.evaluate(()=>{
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false; G.day=G.cal.open+30;
    const L=domestic(G.user).filter(q=>!q.prospect&&!q.foreign).sort((a,b)=>ovr(b)-ovr(a)), p=L[0], f=L[1];
    p.treq={day:G.day,done:true}; relPlGm(p,G.user,'ign'); relNegOut(p,G.user,'fold'); relNegOut(p,G.user,'close');
    relNegOut(f,G.user,'ok',900,4); relPlGm(f,G.user,'kpt');
    const t=G.teams.find(x=>x.id!==G.user&&x.gm&&!x.gm.interim), q=playersOf(t.id).filter(x=>!x.foreign&&!x.prospect)[0]; relNegOut(q,t.id,'close'); relNegOut(q,t.id,'low');
    const role=Object.keys(coachesOf(G.user)).find(r=>coachesOf(G.user)[r]), c=coachesOf(G.user)[role]; relAdd(relKeyOf(c,'coach'),'pl:'+p.id,14,'col');
    A.tab('home');
    return {p:p.id,pn:p.name,f:f.name,me:meName()||'우리 단장',t:t.id,gm:t.gm.name,qn:q.name,role,cn:c.name}; });
   const fit=async tag=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
    assert.ok(m.sw<=m.cw+1,`${width} ${tag}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${width} ${tag}: page scroll ${m.sh}>${m.ch}`);
    const wide=await page.evaluate(()=>[...document.querySelectorAll('.rel-likes-box')].some(b=>b.scrollWidth>b.clientWidth+1)); assert.ok(!wide,`${width} ${tag}: list wider than its box`);
    if(process.env.SHOT){fs.mkdirSync(process.env.SHOT,{recursive:true});await page.screenshot({path:path.join(process.env.SHOT,`rels-${tag}-${width}.png`)});} };
   const boxText=async(sc='.sheet ')=>{ await page.locator(sc+'.rel-likes-box:visible').first().waitFor(); await page.waitForTimeout(400); const b=page.locator(sc+'.rel-likes-box:visible').first(); await b.scrollIntoViewIfNeeded(); const tx=await b.innerText(); assert.ok(!/KBO/.test(tx),'no league abbreviation');
    const bar=await page.evaluate(()=>[...document.querySelectorAll('.rel-likes-box .rel-likes')].some(r=>{ const cs=getComputedStyle(r); return cs.borderLeftStyle!=='none'&&parseFloat(cs.borderLeftWidth)>0; })); assert.ok(!bar,'left accent bar'); return tx; };
   /* player profile: 역사 tab */
   await page.evaluate(id=>{ A.player(String(id)); },S.p); await page.evaluate(()=>A.ptab('story'));
   let tx=await boxText(); assert.ok(tx.includes('싫어하는 인물')&&tx.includes(S.me)&&/단장/.test(tx),'player disliked list: '+tx); assert.ok(tx.includes('좋아하는 인물')&&tx.includes(S.cn),'player favoured list: '+tx); await fit('player');
   /* the GM link goes to our GM profile */
   await page.locator('.rel-likes-box button[data-a="tab"][data-v="me"]').first().click();
   await page.waitForFunction(()=>UI.tab==='me');
   // 12-13 old page buttons -> a native page picker when the group names
   // are long. Use the same visible control and retain both relationship checks.
   const picker=page.locator('main select.ws-sel:visible').filter({hasText:'나를 보는 사람들'}).first();
   if(await picker.count()){
    const value=await picker.locator('option',{hasText:'나를 보는 사람들'}).first().getAttribute('value');
    await picker.selectOption(value);
   }else{
    const pg=page.locator('button:visible',{hasText:'나를 보는 사람들'});
    if(await pg.count())await pg.first().click();
   }
   tx=await boxText(''); assert.ok(tx.includes('나를 싫어하는 인물')&&tx.includes(S.pn)&&tx.includes('나를 좋아하는 인물')&&tx.includes(S.f),'GM profile lists: '+tx); await fit('gm-me');
   /* coach (staff) and an AI GM person card */
   await page.evaluate(r=>{ A.person('c:'+r); A.psTab('rel'); },S.role); /* person cards keep the lists on the 관계·성향 tab */ tx=await boxText(); assert.ok(tx.includes(S.pn)&&!tx.includes('나를'),'coach list: '+tx); await fit('coach');
   await page.evaluate(t=>{ closeSheets(); A.person('gm:'+t); A.psTab('rel'); },S.t); tx=await boxText(); assert.ok(tx.includes('싫어하는 인물')&&tx.includes(S.qn),'AI GM list: '+tx); await fit('ai-gm');
   assert.deepEqual(errors,[],'page errors'); console.log(width,'ok'); await context.close();
  }
  console.log('PASS person rels ui 1203');
 }catch(e){ console.error(e); process.exitCode=1; } finally{ if(browser)await browser.close(); if(server)await server.close(); }
})();
