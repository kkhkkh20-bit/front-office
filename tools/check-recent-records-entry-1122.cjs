/* Actual match recording plus real roster controls; explicit fixtures for reported boundaries. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const out=process.env.RECENT_OUT||path.resolve(__dirname,'../artifacts/recent-records-entry-1122');fs.mkdirSync(out,{recursive:true});const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;const rows=[],errors=[];
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath())});
  for(const width of [1366,390]){
   const context=await browser.newContext({viewport:{width,height:width===390?844:768}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&UI.title===true);
   const check=(name,ok,data)=>{rows.push({width,name,ok:!!ok,data});console.log((ok?'PASS ':'FAIL ')+width+' '+name+' '+JSON.stringify(data));assert.ok(ok,name);};
   async function tap(selector,text){let target=page.locator(selector+':visible');if(text)target=target.filter({hasText:text});if(!await target.count()){const filter=page.locator('[data-a="fbarTog"][data-v="roster"]:visible');if(await filter.count())await filter.click();}target=page.locator(selector+':visible');if(text)target=target.filter({hasText:text});let inside=page.locator('.fbar-p:not([hidden]) '+selector+':visible');if(text)inside=inside.filter({hasText:text});if(await inside.count())target=inside;await target.first().click();}
   async function shutFilter(){const close=page.locator('.fbar-x:visible');if(await close.count())await close.first().click();}

   await page.evaluate(()=>{withRng(1122,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.day=G.cal.open+20;render();});
   const actual=await page.evaluate(()=>{
    const op=G.teams.find(t=>t.id!==G.user).id;let bat=null,pit=null,games=0;
    for(let i=0;i<50&&(!bat||!pit);i++){
     G.day++;const g=withRng(112200+i,()=>simGame(G.day,G.user,op,false));withRng(112300+i,()=>applyGame(G.day,G.user,op,g,false));const rec=gameRecord(G.day,G.user,op,g,'정규시즌');keepGame(rec);games++;
     for(const q of rec.box.h.bat)if(q.tr&&!bat){const row=G.players[q.id].gl.g.at(-1);bat={id:q.id,d:q.d,tr:q.tr,savedD:row[11],savedTr:row[12]};}
     for(const q of rec.box.h.pit)if(q.hbp&&!pit){const row=G.players[q.id].gl.g.at(-1);pit={id:q.id,hbp:q.hbp,savedHbp:row[9]};}
    }return {bat,pit,games};
   });
   check('real simulated triples and HBP survive match recording',actual.bat&&actual.pit&&actual.bat.d===actual.bat.savedD&&actual.bat.tr===actual.bat.savedTr&&actual.pit.hbp===actual.pit.savedHbp,actual);
   const ids=await page.evaluate(({bat,pit})=>{
    const b=G.players[bat.id],p=G.players[pit.id];b.injOut=p.injOut=0;b.gl={y:G.year,g:[]};p.gl={y:G.year,g:[]};glAdd(b,G.day,{pa:4,ab:4,h:1,d:0,tr:1,hr:0});glAdd(p,G.day,{bf:5,outs:3,so:0,bb:1,h:0,hr:0,er:0,r:0,hbp:1});b.hist=[{...ZB,y:G.year,t:G.user,lvl:'1군',g:1,pa:4,ab:4,h:1,tr:1}];p.hist=[{...ZP,y:G.year,t:G.user,lvl:'1군',g:1,outs:3,bb:1,hbp:1}];UI.it=UI.it||{};UI.rcols={bat:['g','slg'],pit:['ip']};UI.seg='bat';UI.rscope='all';UI.it.roster='list';A.go('roster');return {bat:b.id,pit:p.id};
   },actual);
   const tableMode=page.locator('[data-a="rviewMode"][data-v="table"]:visible');if(await tableMode.count())await tableMode.first().click();
   await page.screenshot({path:path.join(out,'roster-before-'+width+'.png')});
   await tap('[data-a="rcolCfg"]');await tap('[data-a="rcolTg"][data-v="d"]');await tap('[data-a="rcolCfg"]','닫기');await tap('[data-a="rsea"][data-v="w1"]');await shutFilter();
   const batRow=page.locator('.rt tr[data-a="player"][data-v="'+ids.bat+'"]');
   check('recent doubles column shows zero for the triple fixture',(await batRow.locator('.rtc-d').innerText()).trim()==='0',await batRow.innerText());
   check('recent slugging remains .750',(await batRow.locator('.rtc-slg').innerText()).trim()==='.750');
   await page.screenshot({path:path.join(out,'recent-batter-'+width+'.png')});
   await tap('[data-a="seg"][data-v="pit"]');await tap('[data-a="rcolCfg"]');await tap('[data-a="rcolTg"][data-v="fip"]');await tap('[data-a="rcolCfg"]','닫기');
   const fip=()=>page.locator('.rt tr[data-a="player"][data-v="'+ids.pit+'"] .rtc-fip');
   check('recent FIP includes HBP',(await fip().innerText()).trim()==='9.20');await tap('[data-a="rsea"][data-v="cur"]');await shutFilter();check('season FIP agrees',(await fip().innerText()).trim()==='9.20');
   await page.screenshot({path:path.join(out,'recent-pitcher-'+width+'.png')});
   await page.evaluate(({bat,pit})=>{G.players[bat].gl.g=G.players[bat].gl.g.map(x=>x.slice(0,11));G.players[pit].gl.g=G.players[pit].gl.g.map(x=>x.slice(0,9));G.games=[];G.gamesOff=[];saveNow();},ids);
   await page.reload();await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await page.locator('[data-a="tsCont"]').click();await page.evaluate(()=>{UI.seg='pit';UI.rscope='all';A.go('roster');});await tap('[data-a="rsea"][data-v="w1"]');await shutFilter();
   check('unrecoverable legacy FIP remains unknown after real reload',(await fip().innerText()).trim()==='-');await tap('[data-a="seg"][data-v="bat"]');check('unrecoverable legacy doubles remain unknown',(await batRow.locator('.rtc-d').innerText()).trim()==='-');check('known legacy slugging remains .750',(await batRow.locator('.rtc-slg').innerText()).trim()==='.750');
   const fut=await page.evaluate(()=>{
    const F=flInit(),op=G.teams.find(t=>t.id!==G.user).id,l=domestic(op).find(p=>p.isP),id=999999;F.games=[{d:G.day,h:G.user,a:op,r:0,hs:2,as:0,inn:9,w:id,l:l.id,sv:null,hr:[],box:{h:{sp:id,pit:[[id,18,0,0,0,0,0,70,'육성 이석진']],bat:[],line:[2]},a:{sp:l.id,pit:[[l.id,18,2,2,2,0,0,70,l.name]],bat:[],line:[0]}}}];UI.it.stand='fut';A.go('league:stand');return id;
   });
   const summary=page.locator('.fl-r summary').first();check('futures summary recovers old temporary winner name',(await summary.innerText()).includes('승 육성 이석진'));
   await page.evaluate(()=>{flMigrate();delete G.fl.games[0].box;render();});check('futures saved winner name survives box pruning',(await summary.innerText()).includes('승 육성 이석진'));
   check('rendering summary leaves saved state unchanged',await page.evaluate(()=>{const s=JSON.stringify(G);flGameRow(G.fl.games[0]);return s===JSON.stringify(G);}));
   await page.screenshot({path:path.join(out,'futures-'+width+'.png')});
   check('page layout stays within viewport',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+2)));
   await context.close();
  }assert.deepEqual(errors,[]);console.log('Browser checks passed: '+rows.length);
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({rows,errors},null,2));await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
