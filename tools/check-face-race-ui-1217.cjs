/* Cafe 12-17 race-matched face templates (browser): the player editor lists the player's race first
   (default: same race only, [전체] shows all with the same race first), the re-pick button fixes a mismatched
   face, the bulk editor offers the same fix. PC has no page scroll; 390px has no horizontal overflow.
   Usage: bash build.sh && node tools/check-face-race-ui-1217.cjs   (FACE_RACE_OUT=screenshot dir, CHROMIUM_EXECUTABLE_PATH) */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=process.env.FACE_RACE_OUT||'/tmp/face-race-ui';fs.mkdirSync(OUT,{recursive:true});
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
const server=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(ROOT,u==='/'?'index.html':u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
const setup=()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};UI.title=false;UI.patchClosed=true;render();};
const geo=page=>page.evaluate(()=>({doc:document.scrollingElement.scrollHeight-innerHeight,wide:document.documentElement.scrollWidth-innerWidth}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--no-sandbox']});
  for(const [w,h] of [[1366,768],[390,844]]){const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:w<1100,hasTouch:w<1100}),page=await ctx.newPage(),errs=[];page.setDefaultTimeout(20000);
   page.on('pageerror',e=>errs.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
   await page.goto(url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await page.waitForFunction(()=>typeof newGame==='function');
   await page.evaluate(setup);
   // An older save: this candidate shows a white template although the data says black.
   const pid=await page.evaluate(()=>{const q=Object.values(G.players).find(x=>x.foreign&&x.foreign!=='아시아'&&x.team==null&&!x.race&&cBaseRace(x)==='black');
    const white=FACE17.ids.findIndex((x,i)=>x.q===0&&faceRaceTag('17',i)==='white');(G.f17=G.f17||{})[q.id]=white;
    closeSheets();UI.sheet=q.id;UI.ptab='sum';renderSheet();A.pEditOpen(q.id);return q.id;});
   await page.waitForFunction(()=>{renderSheet();return document.querySelectorAll('#sheet .pe-box .pe-face img').length>=6;},null,{timeout:30000,polling:1000});
   const s1=await page.evaluate(id=>{const t=[...document.querySelectorAll('#sheet .pe-box .pe-face')].map(b=>+b.dataset.v.split(':')[1]),cur=G.f17[id];
    return {races:[...new Set(t.filter(c=>c!==cur).map(c=>faceRaceTag('17',c)))],seg:[...document.querySelectorAll('#sheet .cosm-race button')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')),
     fix:!!document.querySelector('#sheet [data-a="cosmRaceFix"]'),head:document.querySelector('#sheet .cosm-face>p').textContent};},pid);
   assert.deepEqual(s1.races,['black'],'default list has other races '+s1.races);
   assert.ok(s1.seg.length===2&&s1.seg[0].startsWith('흑인 ')&&s1.seg[0].endsWith('*')&&s1.seg[1].startsWith('전체 '),'seg '+s1.seg);
   assert.ok(s1.fix,'re-pick button missing for a mismatched face');
   await page.screenshot({path:path.join(OUT,`${w}-editor-same-race.png`)});
   let g=await geo(page);if(w>=1100)assert.ok(g.doc<=1,'PC page scroll '+g.doc);assert.ok(g.wide<=1,'horizontal overflow '+g.wide);
   await page.click('#sheet .cosm-race button:nth-child(2)');
   const s2=await page.evaluate(id=>{const t=[...document.querySelectorAll('#sheet .pe-box .pe-face')].map(b=>+b.dataset.v.split(':')[1]).filter(c=>c!==G.f17[id]);return t.map(c=>faceRaceTag('17',c)==='black'?1:0);},pid);
   assert.ok(s2.every(x=>x===1),'all view must start with the same race (first page) '+s2.join(''));
   await page.screenshot({path:path.join(OUT,`${w}-editor-all.png`)});
   await page.click('#sheet [data-a="cosmRaceFix"]');
   const s3=await page.evaluate(id=>({race:faceRaceTag('17',G.f17[id]),fix:!!document.querySelector('#sheet [data-a="cosmRaceFix"]')}),pid);
   assert.equal(s3.race,'black','re-pick did not give a black template');assert.equal(s3.fix,false,'button stays after the fix');
   await page.screenshot({path:path.join(OUT,`${w}-editor-fixed.png`)});
   // Bulk editor: 소속 없음 scope. This setup did not pass through the new-game action, so the
   // world counts as an older save and its candidates keep their nationality-only defaults.
   const n=await page.evaluate(pid=>{const L=Object.values(G.players).filter(x=>x.id!==pid&&x.foreign&&x.foreign!=='아시아'&&x.team==null&&!x.race&&cBaseRace(x)==='black').slice(0,2),white=FACE17.ids.findIndex((x,i)=>x.q===0&&faceRaceTag('17',i)==='white');for(const q of L)G.f17[q.id]=white;
    closeSheets();UI.pEdit=null;A.cosmOpen('fa');return cosmRaceFixPlan(cosmList('fa')).length;},pid);
   assert.ok(n>=2,'plan '+n);
   await page.waitForSelector('#sheet .cosm-sheet [data-a="cosmRaceFixAll"]');
   assert.equal(await page.locator('#sheet [data-a="cosmRaceFixAll"]').innerText(),'인종에 맞게 얼굴 다시 고르기 ('+n+'명)');
   await page.screenshot({path:path.join(OUT,`${w}-bulk.png`)});
   g=await geo(page);if(w>=1100)assert.ok(g.doc<=1,'PC page scroll (bulk) '+g.doc);assert.ok(g.wide<=1,'horizontal overflow (bulk) '+g.wide);
   await page.click('#sheet [data-a="cosmRaceFixAll"]');
   assert.ok((await page.locator('#sheet .cosm-sheet [role=status]').first().innerText()).includes(n+'명'));
   assert.equal(await page.locator('#sheet [data-a="cosmRaceFixAll"]').count(),0);
   assert.equal(await page.evaluate(()=>cosmList('fa').filter(p=>{const s=faceRaceShown(p);return s&&s.race&&s.race!==faceRaceWant(p);}).length),0,'mismatch left after the bulk fix');
   assert.deepEqual(errs,[]);await ctx.close();console.log('PASS '+w);
  }
  console.log('face race UI PASS');
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
