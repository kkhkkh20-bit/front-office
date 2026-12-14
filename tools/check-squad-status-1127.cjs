/* Owner 11-27 (squad status rebuilt FM-style): 선수단 > 출전 시간 view (동의한 위상 · 실제 위상 · 경기 · 출전 시간 만족도 · 목표(다음 5경기) ·
   미래 위상, header sort by real clicks, row opens the player) and the player 상황판 tab (만족도 reasons, 출전 시간 계획 with 변경 menu that
   really changes the agreed status, 단기/장기 계획 tabs, 선수 목표, 출전 계획 목표 제안, 관계, 선수단 세력 구도). Real game state at PC 1366
   and phone 390: PC has no page scroll, 390 has no horizontal overflow, text sizes stay on the 12/13/16/20/24 scale, no page errors.
   SQ1127_OUT: screenshot directory. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.SQ1127_OUT||path.join(os.tmpdir(),'squad-status-1127');
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'sq-1127-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [width,height,touch] of [[1366,768,0],[390,844,1]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:!!touch,hasTouch:!!touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url,{timeout:90000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
  const fx=await page.evaluate(()=>{withRng(1127,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
   worldReset();UI.title=false;UI.trimHidden=true;UI.patchClosed=true;G.day=KD(5,10);G.aiTruth=1;sqAutoTeam(G.user);
   const L=playersOf(G.user).filter(q=>!q.ys&&!q.prospect&&!q.foreign&&!q.isP&&healthy(q)&&!(q.joinY>G.year));
   /* one unhappy regular (discontent after a manager talk), one player who plays a lot, usage shares for everybody */
   L.forEach((q,i)=>{ q.sqU={tid:q.team,y:G.year,gp:teamGP(q.team),pa:0,outs:0,g:0,n:30,s:Math.round(30*(i%4===0?.95:i%4===1?.55:i%4===2?.25:.02)*100)/100}; });
   const p=L.find(q=>sqOf(q)==='reg')||L[0]; p.sqU.s=12; p.sqD=5; p.sqMt0={d:G.day-9,r:'stay',mid:G.mgr[G.user].id}; p.pers={pro:10,amb:10,loy:10,temp:10};
   const r=L.find(q=>q!==p&&!q.sqFix&&(sqOf(q)==='rot'||sqOf(q)==='bak'))||L[L.length-1];
   return {pid:p.id,rid:r.id,rk:sqOf(r)};});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n').slice(0,process.env.SQ1127_V?12:1).join(' / '));}};
  const fitOk=async w=>{const f=await page.evaluate(()=>({x:document.documentElement.scrollWidth<=innerWidth+1,y:innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+1,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));assert.ok(f.x,w+': horizontal overflow '+f.sw);assert.ok(f.y,w+': PC page scrolls '+f.sh);};
  const sizes=async sel=>page.evaluate(sel=>{const ok=new Set([12,13,16,20,24]),bad=[];for(const root of document.querySelectorAll(sel))for(const el of [root,...root.querySelectorAll('*')]){if(!el.getClientRects().length||![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const f=parseFloat(getComputedStyle(el).fontSize);if(!ok.has(f))bad.push(el.tagName+'.'+el.className+':'+f);}return bad.slice(0,5);},sel);
  const open=async(id,tab)=>{await page.evaluate(([v,k])=>{closeSheets();A.go('roster');A.player(v);A.ptab(k);},[id,tab]);await page.locator('#sheet .sheet').waitFor();await page.waitForTimeout(150);};

  await t('선수단 > 출전 시간: columns, sort by header click, colored cells, row opens the player',async()=>{
   await page.evaluate(()=>{closeSheets();A.go('roster');A.itab('roster:ptime');});await page.locator('#app .sqp-t').waitFor();
   const head=await page.evaluate(()=>[...document.querySelectorAll('#app .sqp-t thead th')].map(e=>e.textContent.replace(/[▲▼]/g,'').trim()));
   for(const k of ['선수','동의한 위상','실제 위상','경기','출전 시간 만족도','목표(다음 5경기)','미래 위상'])assert.ok(head.includes(k),'column '+k+': '+head);
   const n=await page.locator('#app .sqp-t tbody tr').count();assert.ok(n>=20,'rows '+n);
   const unhappy=await page.evaluate(id=>{const tr=document.querySelector('#app .sqp-t tr[data-v="'+id+'"]');return tr?tr.children[4].textContent:'';},fx.pid);assert.ok(/불만/.test(unhappy),'unhappy player cell: '+unhappy);
   const tab=page.locator('#app [data-a="itab"][data-v="roster:ptime"]:visible').first();if(await tab.count()){await tab.click();await page.waitForTimeout(100);}
   const sb=page.locator('#app .sqp-sort[data-v="sat"]');await sb.scrollIntoViewIfNeeded();await sb.click();await page.waitForTimeout(450);
   const first=await page.evaluate(()=>[...document.querySelectorAll('#app .sqp-t tbody tr')].slice(0,3).map(tr=>tr.children[4].textContent));assert.ok(/매우 만족|만족/.test(first[0]),'sorted by satisfaction desc: '+first);
   await page.locator('#app .sqp-sort[data-v="sat"]').click();await page.waitForTimeout(450);const f2=await page.evaluate(()=>document.querySelector('#app .sqp-t tbody tr').children[4].textContent);assert.ok(/불만|아쉬움|보통|판단 전/.test(f2),'second click ascending: '+f2);
   assert.equal(await page.evaluate(()=>document.querySelector('#app .sqp-sort.on').closest('th').getAttribute('aria-sort')),'ascending','aria-sort');
   await page.locator('#app .sqp [data-a="ptSeg"][data-v="pit"]').click();await page.waitForTimeout(450);assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#app .sqp-t tbody tr')].every(tr=>G.players[+tr.dataset.v].isP)),'pitcher filter');
   await page.locator('#app .sqp [data-a="ptSeg"][data-v="all"]').click();await page.waitForTimeout(450);
   await fitOk('ptime');{const bad=await sizes('#app .sqp');assert.deepEqual(bad,[],'type scale '+JSON.stringify(bad));}await page.screenshot({path:path.join(OUT,`ptime-${width}.png`)});
   const row=page.locator(`#app .sqp-t tr[data-v="${fx.pid}"]`);await row.scrollIntoViewIfNeeded();await row.click();await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>String(UI.sheet)),String(fx.pid),'row opens the player');});

  await t('상황판: 만족도 reasons, 출전 시간 계획 (actual, agreed + opinion, target with why, future), plans, goals, 관계, 세력 구도',async()=>{
   await open(fx.pid,'sit');const L=await page.evaluate(()=>[...document.querySelectorAll('#sheet .ptabs [data-a="ptab"]')].map(b=>b.textContent.trim()));assert.ok(L.includes('상황판'),'tab '+L);
   const txt=await page.locator('#sheet .sqb').innerText();
   for(const w of ['만족도','긍정적','부정적','출전 시간 계획','실제 위상','동의한 위상','목표(다음 5경기)','미래 위상','단기 계획','장기 계획','선수 목표','출전 계획 목표 제안','관계','단장과의 관계','단장에 대한 생각','선수단 세력 구도','계층','선수 그룹'])assert.ok(txt.includes(w),'has '+w);
   assert.ok(/약속한 .* 위상만큼 뛰지 못하고/.test(txt),'negative reason from the squad status');assert.ok(/"[^"]{6,}"/.test(txt),'player opinion line');assert.ok(/감독 면담/.test(txt),'manager talk in short-term plan');
   const lp=page.locator('#sheet [data-a="sqPlan"][data-v="long"]');await lp.scrollIntoViewIfNeeded();await lp.click();await page.waitForTimeout(120);assert.ok((await page.locator('#sheet .sqb-plan').innerText()).includes('계약 만료'),'long-term plan');
   await fitOk('board');{const bad=await sizes('#sheet .sqb');assert.deepEqual(bad,[],'type scale '+JSON.stringify(bad));}await page.screenshot({path:path.join(OUT,`board-${width}.png`),fullPage:false});
   const sum=page.locator('#sheet .sqb-menu[data-k="sqSugM"] > summary');await sum.scrollIntoViewIfNeeded();await sum.click();await page.waitForTimeout(100);
   const b=page.locator('#sheet [data-a="sqSug"][data-v$=":up"]');await b.click();await page.waitForTimeout(150);const msg=await page.locator('#sheet .sqb-plan .note').innerText();assert.ok(/감독/.test(msg),'manager answers the suggestion: '+msg);
   assert.ok(await page.evaluate(id=>G.players[id].sqSg===G.day,fx.pid),'suggestion recorded');});

  await t('변경: raise the agreed status by a real click; the player reacts, expectation rises; contract floor and 14-day limit say why',async()=>{
   await open(fx.rid,'sit');const sum=page.locator('#sheet .sqb-menu[data-k="sqChg"] > summary');await sum.scrollIntoViewIfNeeded();await sum.click();await page.waitForTimeout(100);
   const items=await page.evaluate(()=>[...document.querySelectorAll('#sheet .sqb-menu[data-k="sqChg"] li')].map(li=>({t:li.querySelector('button').textContent,off:li.classList.contains('off'),why:li.querySelector('span')?.textContent||''})));
   assert.ok(items.length>=3,'status choices '+items.length);assert.ok(items.filter(i=>i.off).every(i=>i.why.length>5),'disabled choices say why');
   const before=await page.evaluate(id=>({k:sqOf(G.players[id]),m:G.players[id].mor,e:sqExp(G.players[id])}),fx.rid);
   await page.locator('#sheet [data-a="sqSet"][data-v$=":reg"]').click();await page.waitForTimeout(150);
   const after=await page.evaluate(id=>({k:sqOf(G.players[id]),m:G.players[id].mor,e:sqExp(G.players[id]),src:G.players[id].sqA.src}),fx.rid);
   assert.ok(after.k==='reg'&&after.m>before.m&&after.e>before.e&&after.src==='gm','raised '+JSON.stringify([before,after]));
   assert.ok(/주전/.test(await page.locator('#sheet .sqb-ag').innerText()),'agreed status shows 주전');assert.ok((await page.locator('#sheet .sqb-plan .note').innerText()).includes('기분 상승'),'reaction note');
   await sum.click();await page.waitForTimeout(100);const lock=await page.evaluate(()=>[...document.querySelectorAll('#sheet .sqb-menu[data-k="sqChg"] li.off span')].map(e=>e.textContent).join('|'));assert.ok(/다시 바꿀 수/.test(lock),'14-day limit: '+lock);
   await fitOk('change');await page.screenshot({path:path.join(OUT,`change-${width}.png`)});
   await page.evaluate(()=>closeSheets());await page.evaluate(()=>{A.go('roster');A.itab('roster:ptime');});await page.locator('#app .sqp-t').waitFor();
   const cell=await page.evaluate(id=>document.querySelector('#app .sqp-t tr[data-v="'+id+'"]').children[1].textContent,fx.rid);assert.ok(/주전/.test(cell)&&/단장이 정함/.test(cell),'table follows the change: '+cell);});

  await t('만족도 screen shows the same playing-time word as the 출전 시간 view',async()=>{
   await page.evaluate(()=>{closeSheets();A.go('roster');A.itab('roster:sat');});await page.locator('#app .sat-t').waitFor();
   const w=await page.evaluate(id=>{const tr=document.querySelector('#app .sat-t tr[data-v="'+id+'"]');const ci=[...document.querySelectorAll('#app .sat-t thead th')].findIndex(th=>th.textContent.trim()==='출전 시간');return tr&&ci>=0?tr.children[ci].textContent:'';},fx.pid) /* 12-12: column found by its header (was children[7]; 만족도 columns reordered) */;const want=await page.evaluate(id=>sqSat(G.players[id]).l,fx.pid);assert.equal(w,want,'same satisfaction word');});

  assert.deepEqual(errors,[],'page errors '+errors.join(' | '));
  await ctx.close();}
 }catch(e){fails++;console.error('FAIL setup: '+e.stack);}finally{if(browser)await browser.close();srv.close&&srv.close();fs.rmSync(dir,{recursive:true,force:true});}
 console.log(fails?`squad status 1127: ${fails} failed`:'squad status 1127: all passed ('+OUT+')');process.exit(fails?1:0);
})();
