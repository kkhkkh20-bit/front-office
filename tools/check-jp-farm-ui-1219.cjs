/* 12-19 Japan farm: the NPB club page shows the farm division table, 지배하/육성 counts and the farm roster; the player card shows farm lines.
   1366x768: no page scroll; 390x844: no horizontal overflow; rendering does not change the save. Screenshots in $JF1219_OUT. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.JF1219_OUT||path.join(os.tmpdir(),'jp-farm-1219');
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'jf1219-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  for(const [width,height,touch] of [[1366,768,0],[390,844,1]]){
   const ctx=await browser.newContext({viewport:{width,height},isMobile:!!touch,hasTouch:!!touch}),page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   await page.evaluate(()=>{DEMO.on=false;withRng(121901,()=>{buildWorld({lite:true});claimTeam(6);});ovlInit();wpsMigrate();ovsWorldStart();
     G.gmP={name:'김해외',age:40,ay0:G.year};G.startY=G.year;G.day=ovgWin()[0]-1;ovgDaily();const [a]=ovgmBounds('NPB',G.year);for(G.day=a;G.day<a+40;G.day++)ovgDaily();
     G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;render();});
   const c=3;
   const r=await page.evaluate(c=>{const before=JSON.stringify(G);UI.tab='club';UI.clubInspect=null;UI.clubExt='ovs:NPB:'+c;UI.clubExtTab='roster';render();
     const box=[...document.querySelectorAll('section,div.card,details')].find(x=>/2군/.test(x.textContent||'')&&/이스턴|웨스턴/.test(x.textContent||''));
     box&&box.scrollIntoView({block:'start'});
     return {has:!!box,ik:/육성/.test(document.body.textContent),sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,same:before===JSON.stringify(G)};},c);
   const ok=r.has&&r.ik&&r.sw<=width+1&&(width<1100||r.sh<=height+1)&&r.same&&!errors.length;if(!ok)fails++;
   console.log((ok?'PASS ':'FAIL ')+width+' NPB club page farm · box '+r.has+' · 육성 '+r.ik+' · scroll '+r.sw+'x'+r.sh+(r.same?'':' · save changed')+(errors.length?' · errors '+errors.slice(0,2).join(' | '):''));
   await page.screenshot({path:path.join(OUT,'club-'+width+'.png')});
   await page.evaluate(()=>{const b=[...document.querySelectorAll('.ui-heading,h2,h3,b,strong,div')].find(x=>/^2군 · /.test((x.textContent||'').trim()));b&&b.scrollIntoView({block:'start'});});await page.waitForTimeout(200);
   await page.screenshot({path:path.join(OUT,'club-farm-'+width+'.png')});
   const p=await page.evaluate(c=>{const e=G.ovr.JF.find(x=>x.c===c&&x.jf&&(x.jf.g||x.jf.bf));if(!e)return {none:true};const d=ovPlayerData(e.i);const L=(d&&d.lines)||[];
     return {n:e.n,lines:L.filter(l=>/2군/.test(l.lvl||l.l||'')).length};},c);
   const okp=!p.none&&p.lines>0;if(!okp)fails++;console.log((okp?'PASS ':'FAIL ')+width+' farm player lines '+JSON.stringify(p));
  await ctx.close();}
 }finally{browser&&await browser.close();srv.close&&srv.close();}
 console.log(fails?'FAIL '+fails:'PASS jp farm ui');process.exitCode=fails?1:0;
})().catch(e=>{console.error(e);process.exit(1);});
