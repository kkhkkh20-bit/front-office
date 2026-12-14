/* Owner 11-27 (FM-style player screens): 보고서 · 역사 (season-per-club table, click a season for its breakdown) · 일대기 ·
   계약·관계 (contract frame + 계약 업무 menu with disabled reasons) tabs, and the new 선수단 > 만족도 screen (hierarchy groups,
   colored word cells, row opens the player). Real game state, real clicks at PC 1366 and phone 390: PC has no page scroll,
   390 has no horizontal overflow, text sizes follow the shared frame and legacy display sizes. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.PLAYER_TABS_1127_OUT||path.join(os.tmpdir(),'player-tabs-1127');
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'tabs-1127-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [width,height,touch] of [[1366,768,0],[390,844,1]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:!!touch,hasTouch:!!touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url,{timeout:90000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
  const fx=await page.evaluate(()=>{withRng(1127,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(5,10);
   const p=Object.values(G.players).find(q=>q.team===G.user&&!q.isP&&!q.foreign&&!(q.joinY>G.year)), ai=Object.values(G.players).find(q=>q.team===1&&!q.isP&&!q.foreign), o=1;
   p.hist=[0,1,2,3].map(i=>Object.assign({},ZB,{y:G.year-1-i,t:i>1?o:G.user,lvl:i===3?'퓨처스':'1군',g:120,pa:480,ab:420,h:125,d:22,tr:3,hr:18,rbi:70,r:60,sb:8,bb:50,so:90}));
   p.draft={tid:o,y:G.year-5,rd:1,no:4}; p.aw=[(G.year-1)+' 골든글러브']; G.moves=[{seq:1,y:G.year-2,d:G.day-400,t:'트레이드',pid:p.id,n:p.name,from:o,to:G.user,note:'1:1 트레이드',amt:0},...(G.moves||[])];
   return {pid:p.id,ai:ai.id};});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);}};
  const fits=async()=>page.evaluate(()=>({x:document.documentElement.scrollWidth<=innerWidth+1,y:innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+1,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));
  const fitOk=async w=>{const f=await fits();assert.ok(f.x,w+': horizontal overflow '+f.sw);assert.ok(f.y,w+': PC page scrolls '+f.sh);};
  // 12-13 old 16px section headings -> the shared 15px title. The
  // 13px body grows to 14px on phones. Keep checking all visible text.
  const sizes=async sel=>page.evaluate(sel=>{
   const ok=new Set([12,13,16,20,24]),bad=[];
   if(innerWidth<700)ok.add(14);
   for(const root of document.querySelectorAll(sel))for(const el of [root,...root.querySelectorAll('*')]){if(!el.getClientRects().length||![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const f=parseFloat(getComputedStyle(el).fontSize);if(el.matches('h2.sec')?f!==15:!ok.has(f))bad.push(el.tagName+'.'+el.className+':'+f);}return bad.slice(0,5);},sel);
  const open=async(id,tab)=>{await page.evaluate(([v,k])=>{closeSheets();A.go('roster');A.player(v);A.ptab(k);},[id,tab]);await page.locator('#sheet .sheet').waitFor();
   // A deferred portrait repaint can replace the contract summary just
   // before a real click. Wait for the loaded face or the offline fallback.
   await page.waitForFunction(()=>!_faceRfT&&Object.values(F6IMG).every(im=>im.ok||im.bad),null,{timeout:90000});
   await page.waitForTimeout(150);};
  const tabBtn=k=>page.locator(`#app .fm-sub [data-a="ptab"][data-v="${k}"]:visible, #sheet [data-a="ptab"][data-v="${k}"]:visible`);

  await t('own player: tab bar has 보고서 · 역사 · 일대기 · 계약 (owner 11-30: was 계약·관계; 성격·관계 moved to 상황판)',async()=>{
   await open(fx.pid,'abil');const L=await page.evaluate(()=>[...document.querySelectorAll('#sheet .ptabs [data-a="ptab"]')].map(b=>b.textContent.trim()));
   for(const k of ['보고서','역사','일대기','계약'])assert.ok(L.includes(k),'tab '+k+': '+L.join(','));
   const b=tabBtn('report').first();await b.scrollIntoViewIfNeeded();await b.click();await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>UI.ptab),'report','real click opens 보고서');});

  await t('보고서: headline verdict, current/potential stars with text, pros/cons with icons, role, position comparison with him highlighted',async()=>{
   await open(fx.pid,'report');const r=await page.evaluate(()=>({vd:document.querySelector('#sheet .pfr-vd')?.textContent.trim(),stars:document.querySelectorAll('#sheet .pfr-stars .pst').length,tx:[...document.querySelectorAll('#sheet .pfr-tx')].map(e=>e.textContent.trim()),pc:document.querySelectorAll('#sheet .pfr-pc li i').length,role:document.querySelector('#sheet .pfr-role')?.innerText||'',cmp:document.querySelectorAll('#sheet .pfr-cmp-r').length,on:document.querySelector('#sheet .pfr-cmp-r.on')?.dataset.v}));
   assert.ok(r.vd&&r.vd.length>4,'verdict '+r.vd);assert.equal(r.stars,2,'current + potential stars');assert.ok(r.tx.every(x=>x.length>2),'star text');assert.ok(r.pc>=1,'pro/con icons');assert.ok(/최적 역할/.test(r.role)&&/포지션/.test(r.role),'role box');
   assert.ok(r.cmp>=2,'position comparison rows');assert.equal(r.on,String(fx.pid),'this player highlighted');
   await fitOk('report');{const bad=await sizes('#sheet .pfr');assert.deepEqual(bad,[],'type scale '+JSON.stringify(bad));}await page.screenshot({path:path.join(OUT,`report-${width}.png`)});});

  await t('역사: one row per season per club stint, newest first, join info + league + stats + awards; a click shows that season broken down',async()=>{
   await open(fx.pid,'story');const r=await page.evaluate(()=>[...document.querySelectorAll('#sheet .pfh > .pfh-tw tbody tr')].map(tr=>[...tr.children].map(td=>td.innerText.trim())));
   assert.ok(r.length>=4,'rows '+r.length);const ys=r.map(x=>parseInt(x[0],10));assert.ok(ys.every((y,i)=>!i||ys[i-1]>=y),'newest first '+ys);
   const tr=r.find(x=>x[2].includes('트레이드')),dr=r.find(x=>x[2].includes('신인 지명'));assert.ok(tr&&tr[2].includes('1:1 트레이드'),'trade row with its note');assert.ok(dr,'draft row');assert.ok(r.some(x=>x[3]==='2군'),'2군 league');assert.ok(r.some(x=>x[x.length-1].includes('골든글러브')),'award cell');
   assert.ok(await page.locator('#sheet .pfh .pfh-club svg, #sheet .pfh .pfh-club img, #sheet .pfh .pfh-club .badge, #sheet .pfh .pfh-club [class*="bdg"]').count()>0||await page.evaluate(()=>document.querySelector('#sheet .pfh .pfh-club').children.length>1),'club logo');
   const row=page.locator('#sheet .pfh > .pfh-tw tbody tr').nth(1);await row.scrollIntoViewIfNeeded();await row.click();await page.waitForTimeout(150);
   const s=await page.evaluate(()=>({h:document.querySelector('#sheet .pfh-sea h3')?.textContent,rows:[...document.querySelectorAll('#sheet .pfh-sea tbody tr')].map(t=>t.children[0].textContent)}));
   assert.ok(s.h&&/시즌 자세히/.test(s.h),'season box');assert.ok(s.rows.length>=1&&s.rows.every(x=>/정규시즌|2군|포스트시즌|국가대표/.test(x)||x.length),'breakdown rows '+s.rows);
   await fitOk('history');{const bad=await sizes('#sheet .pfh');assert.deepEqual(bad,[],'type scale '+JSON.stringify(bad));}await page.screenshot({path:path.join(OUT,`history-${width}.png`)});});

  await t('일대기: narrative paragraphs from records (origin, entry, transfers, awards, now)',async()=>{
   await open(fx.pid,'bio');const r=await page.evaluate(()=>[...document.querySelectorAll('#sheet .pfb-p')].map(e=>e.innerText));
   assert.ok(r.length>=4,'paragraphs '+r.length);const all=r.join(' ');for(const w of ['신인 드래프트','트레이드','골든글러브','평가받는다'])assert.ok(all.includes(w),'bio mentions '+w);assert.ok(!/undefined|NaN/.test(all),'no empty values');
   await fitOk('bio');{const bad=await sizes('#sheet .pfb');assert.deepEqual(bad,[],'type scale '+JSON.stringify(bad));}await page.screenshot({path:path.join(OUT,`bio-${width}.png`)});});

  await t('계약·관계: contract frame first (salary, expiry, payroll share, agent) and a 계약 업무 menu: legal actions work, illegal ones disabled with a reason',async()=>{
   await open(fx.pid,'mgmt');const top=await page.locator('#sheet .pfc .pfc-top').innerText();for(const w of ['연봉','계약 만료','팀 연봉 대비','에이전트'])assert.ok(top.includes(w),'frame '+w);
   const sum=page.locator('#sheet .pfc-menu > summary');await sum.scrollIntoViewIfNeeded();await sum.click();await page.waitForTimeout(100);
   const items=await page.evaluate(()=>[...document.querySelectorAll('#sheet .pfc-menu li')].map(li=>({t:li.querySelector('button').textContent.trim(),off:li.classList.contains('off'),why:li.querySelector('span')?.textContent||''})));
   for(const k of ['계약 협상 시작','에이전트와 논의','방출','상호 해지'])assert.ok(items.some(i=>i.t.startsWith(k)),'menu '+k);
   assert.ok(items.filter(i=>i.off).every(i=>i.why.length>5),'disabled items say why');assert.ok(items.find(i=>i.t==='상호 해지').off,'mutual termination is not modelled');
   const ext=await page.evaluate(id=>canExtend(G.players[id]),fx.pid);assert.equal(items.find(i=>i.t.startsWith('계약 협상')).off,!ext,'extension item follows canExtend');
   await fitOk('contract menu');await page.screenshot({path:path.join(OUT,`contract-${width}.png`)});
   await page.locator('#sheet .pfc-menu li:not(.off) [data-a="pfRel"]').click();await page.waitForTimeout(150);assert.ok(await page.locator('#sheet [data-a="release"]').isVisible(),'release asks for confirmation');
   await page.locator('#sheet [data-a="relCancel"]').click();assert.equal(await page.evaluate(id=>G.players[id].team===G.user,fx.pid),true,'still ours');{const bad=await sizes('#sheet .pfc');assert.deepEqual(bad,[],'type scale '+JSON.stringify(bad));}});

  await t('other club player: 보고서·역사·일대기 shown, no contract tab or menu (knowledge limits stay with scoutReport)',async()=>{
   await open(fx.ai,'report');const L=await page.evaluate(()=>[...document.querySelectorAll('#sheet .ptabs [data-a="ptab"]')].map(b=>b.dataset.v));
   assert.ok(L.includes('report')&&L.includes('story')&&L.includes('bio')&&!L.includes('mgmt'),'tabs '+L);assert.equal(await page.locator('#sheet .pfc-menu').count(),0);
   assert.ok((await page.locator('#sheet .pfr-vd').innerText()).length>3);await fitOk('ai report');});

  await t('선수단 > 만족도: hierarchy groups, colored word cells, 라커룸 분위기, row opens the player',async()=>{
   await page.evaluate(()=>{closeSheets();A.go('roster');A.itab('roster:sat');});await page.locator('#app .sat-t').waitFor();
   const r=await page.evaluate(()=>({g:[...document.querySelectorAll('#app .sat-g th')].map(e=>e.textContent),head:[...document.querySelectorAll('#app .sat-t thead th')].map(e=>e.textContent),rows:document.querySelectorAll('#app .sat-r').length,cells:[...document.querySelectorAll('#app .sat-c')].map(e=>e.className),chem:document.querySelector('#app .sat-h .pill')?.textContent}));
   assert.ok(r.g[0].startsWith('팀 리더')&&r.g.length>=3,'groups '+r.g);for(const k of ['약속','사기','훈련','대우','구단','감독','출전 시간','종합 만족도'])assert.ok(r.head.includes(k),'column '+k);
   assert.ok(r.rows>=20,'rows '+r.rows);{ const tips=await page.evaluate(()=>[...document.querySelectorAll('#app .sat-r td[title]')].map(e=>e.getAttribute('title'))); const nRows=await page.locator('#app .sat-r').count(); assert.ok(tips.length>=nRows*7&&tips.every(t=>t&&t.length>=4),'hover reason on every satisfaction cell (owner 11-27) '+tips.length+'/'+nRows*7); }assert.ok(r.cells.every(c=>/sat-c (good|warn|bad|mid)/.test(c)),'colored cells');assert.ok(r.chem&&r.chem.length>=2,'locker room word');
   await fitOk('satisfaction');{const bad=await sizes('#app .sat');assert.deepEqual(bad,[],'type scale '+JSON.stringify(bad));}await page.screenshot({path:path.join(OUT,`satisfaction-${width}.png`)});
   const row=page.locator('#app .sat-r').first(),id=await row.getAttribute('data-v');await row.scrollIntoViewIfNeeded();await row.click();await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>String(UI.sheet)),id,'row opens the player');});

  assert.deepEqual(errors,[],'page errors '+errors.join(' | '));
  await ctx.close();}
 }catch(e){fails++;console.error('FAIL setup: '+e.stack);}finally{if(browser)await browser.close();srv.close&&srv.close();}
 console.log(fails?`player tabs 1127: ${fails} failed`:'player tabs 1127: all passed ('+OUT+')');process.exit(fails?1:0);
})();
