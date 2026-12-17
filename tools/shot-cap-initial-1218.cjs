/* 12-18 cap lettering (cafe): screenshots of 2-3 letter caps in the settings editor, 구단 표,
   a player portrait and the 3D broadcast, at 1366x768 and 390x844. Checks page overflow.
   Use: CHROMIUM_EXECUTABLE_PATH=... OUT=dir node tools/shot-cap-initial-1218.cjs */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;const errors=[];const out=process.env.OUT||'.';try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1366,height:768}});page.on('pageerror',e=>errors.push(String(e)));
 await page.route('https://**',r=>r.fulfill({body:'',contentType:'text/css'}));
 await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,{},{timeout:180000});
 await page.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;
   const other=G.teams.find(t=>t.id!==G.user).id;
   if(setTeamCap(G.user,'dc')||setTeamCap(other,'ABC'))throw Error('setTeamCap');
   window.__other=other;UI.title=false;render();});
 const fit=async(size,name)=>{const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
   console.log(name,size.width,JSON.stringify(m));assert.ok(m.sw<=m.cw+1,name+' 가로 넘침');if(size.width>1000)assert.ok(m.sh<=m.ch+1,name+' PC 페이지 스크롤');};
 for(const size of [{width:1366,height:768},{width:390,height:844}]){
  await page.setViewportSize(size);await page.waitForTimeout(400);
  // settings > 구단 이름·로고 > 로고 editor of our club
  await page.evaluate(()=>{closeSheets?.();UI.lgEdit=G.user;UI.lgMsg='';fmGoKey('cfg:set:team');});await page.waitForTimeout(800);
  await page.evaluate(()=>{const el=document.querySelector('[data-lgcap]');el?.closest('.lg-ed')?.scrollIntoView({block:'center'});});await page.waitForTimeout(300);
  const lg=await page.evaluate(()=>({val:document.querySelector('[data-lgcap]')?.value,label:document.querySelector('.lg-ed b')?.textContent}));
  console.log('lgEditor',JSON.stringify(lg));assert.equal(lg.val,'DC');assert.ok(/DC/.test(lg.label||''),'모자 · DC 표시');
  await fit(size,'settings');await page.screenshot({path:path.join(out,'cap-settings-'+size.width+'.png')});
  // invalid input message
  await page.evaluate(()=>{const el=document.querySelector('[data-lgcap]');el.value='가나';el.dispatchEvent(new Event('change',{bubbles:true}));});await page.waitForTimeout(300);
  const msg=await page.evaluate(()=>UI.lgMsg);assert.equal(msg,'모자 글자는 영문·숫자 1~3자로 적어 주세요.');assert.equal(await page.evaluate(()=>G.teams[G.user].capText),'DC');
  // editor 구단 표
  await page.evaluate(()=>{UI.lgEdit=null;A.edrOpen('clubs');});await page.waitForTimeout(800);
  const cl=await page.evaluate(()=>{const i=document.querySelector('[data-ck="'+G.user+'|capText"]');i?.scrollIntoView({block:'center',inline:'center'});return i?.value;});
  console.log('clubs table',cl);assert.equal(cl,'DC');
  await fit(size,'clubs');await page.screenshot({path:path.join(out,'cap-clubs-'+size.width+'.png')});
  await page.evaluate(()=>A.edrClose?.()||closeSheets?.());await page.waitForTimeout(300);
  // player portrait (our club, DC)
  await page.evaluate(()=>{const p=Object.values(G.players).filter(p=>p.team===G.user&&!p.isP).sort((a,b)=>ovr(b)-ovr(a))[0];A.player(p.id);});await page.waitForTimeout(1500);
  await fit(size,'player');await page.screenshot({path:path.join(out,'cap-portrait-'+size.width+'.png')});
 }
 // 3D broadcast: our club (DC) vs ABC
 await page.setViewportSize({width:1366,height:768});
 await page.evaluate(()=>{localStorage.setItem('fo_pitch_view','broadcast');closeSheets?.();G.day=G.cal.open+2;for(const t of G.teams)setEntry(t.id);const other=window.__other,g=simGame(G.day,G.user,other,false);applyGame(G.day,G.user,other,g,false);G.games=[gameRecord(G.day,G.user,other,g,'')];UI.tab='home';render();A.cast(0);castJump(0,false);});
 await page.waitForFunction(()=>Match3D.ready(),{},{timeout:240000});
 const art=await page.evaluate(()=>{const a=castTeamArt(G.user),b=castTeamArt(window.__other);return [a.capLetter,b.capLetter,!!a.capMark,!!b.capMark];});
 console.log('cast art',JSON.stringify(art));assert.deepEqual(art,['DC','ABC',true,true]);
 await page.evaluate(()=>{UI.cast.mode='all';UI.cast.spd=1;A.castPlay();});
 await page.waitForFunction(()=>UI.cast?.pitch?.shown>0,{},{timeout:120000});
 await page.evaluate(()=>{if(UI.cast.play)A.castPlay();});await page.waitForTimeout(1500);
 await page.screenshot({path:path.join(out,'cap-3d-1366.png')});
 // the cap artwork the 3D hats load (castTeamArt capMark), enlarged
 await page.evaluate(()=>{const d=document.createElement('div');d.id='capdump';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#223;display:flex;gap:24px;align-items:center;justify-content:center';
   for(const tid of [G.user,window.__other]){const im=new Image();im.src=castTeamArt(tid).capMark;im.width=im.height=256;im.style.background=tpal(G.teams[tid])[0];d.appendChild(im);}document.body.appendChild(d);});
 await page.waitForTimeout(500);await page.screenshot({path:path.join(out,'cap-3d-art.png')});
 assert.deepEqual(errors,[]);console.log('PASS cap initial 12-18');
}finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e);process.exit(1);});
