/* Cafe 11-27 (three reports), real game state at PC 1366x768 / 1600x800 / 1920x1080 and phone 390:
   (1) 다다고: the 능력 차트 (radar) on the player ability screen was squeezed to ~20px between 스카우트 조사 and 구속·사용 구종 for foreign
       candidates (and cramped for domestic pitchers). The chart must be fully visible and large enough to read, without page scroll.
   (2) 노르디: 선수단 > 전력 구성 1군 투수진 showed only 7 bullpen arms (slice(0,7)); 8th+ 1군 pitchers (usually 추격조) were missing.
   (3) 날두날두맥도날두: a player's own injury history (date, days out, body part, diagnosis) and a durability summary in a 부상 tab. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.PROFILE_1127_OUT||path.join(os.tmpdir(),'profile-depth-injury-1127');
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'profile-1127-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [width,height] of (process.env.PROFILE_1127_W?process.env.PROFILE_1127_W.split(',').map(s=>s.split('x').map(Number)):[[1366,768],[1600,800],[1920,1080],[390,844]])){ /* PROFILE_1127_W=1366x768 runs one size */
  const phone=width<900,ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const fx=await page.evaluate(()=>{withRng(1127,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(3,10);
   const P=Object.values(G.players),fm=(G.fmarket||[]).map(i=>G.players[i]).filter(Boolean);
   const pick={ownP:P.find(q=>q.team===G.user&&q.isP&&!q.foreign&&!q.prospect),ownB:P.find(q=>q.team===G.user&&!q.isP&&!q.foreign),fP:fm.find(q=>q.isP),fB:fm.find(q=>!q.isP),aiP:P.find(q=>q.team===1&&q.isP&&!q.foreign)};
   const o={};for(const k in pick)o[k]=pick[k]&&pick[k].id;return o;});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+'x'+height+' '+name);}catch(e){fails++;console.error('FAIL '+width+'x'+height+' '+name+': '+e.message.split('\n')[0]);}};
  const fits=async()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+2));
  const open=async(id,tab)=>{await page.evaluate(([v,tb])=>{closeSheets();A.go('roster:list');A.player(v);if(tb)A.ptab(tb);},[id,tab]);await page.locator('#sheet .sheet').waitFor();await page.waitForTimeout(400);}; /* the sheet slides in */

  for(const k of ['fP','fB','ownP','ownB'])await t(`ability chart readable (${k})`,async()=>{
   assert.ok(fx[k]!=null,'fixture player '+k);await open(fx[k]);
   const m=await page.evaluate(()=>{const c=document.querySelector('#sheet .pf-radar'),s=c&&c.querySelector('svg.radar'),h=c&&c.querySelector('h3'),key=c&&c.querySelector('.pf-rd-key');if(!s)return null;const R=e=>e.getBoundingClientRect();
    const cr=R(c),sr=R(s),hr=R(h),kr=R(key),inside=r=>r.top>=cr.top-1&&r.bottom<=cr.bottom+1&&r.height>0;
    return {cardH:cr.height,svgH:sr.height,svgW:sr.width,svgIn:inside(sr),titleIn:inside(hr),keyIn:inside(kr),onScreen:cr.top>=0&&cr.bottom<=innerHeight+1,overflow:c.scrollHeight>c.clientHeight+2};});
   assert.ok(m,'radar svg rendered');
   if(width>=1100){
    assert.ok(m.svgH>=Math.min(165,height*.22),'chart too small: '+JSON.stringify(m));assert.ok(m.svgIn&&m.titleIn&&m.keyIn,'chart, title and legend inside the card: '+JSON.stringify(m));
    assert.ok(m.onScreen,'chart card on screen');assert.ok(!m.overflow,'chart card does not clip its content');assert.ok(await fits(),'PC page does not scroll');
   }else{assert.ok(m.svgW>=120&&m.svgH>=120,'phone chart size '+JSON.stringify(m));assert.ok(await fits(),'no horizontal overflow');}
   await page.screenshot({path:path.join(OUT,`chart-${k}-${width}x${height}.png`)});});

  await t('전력 구성 1군 투수진 lists every healthy 1군 pitcher (no 7-arm bullpen cut)',async()=>{
   const s=await page.evaluate(()=>{closeSheets();G.day=G.cal.open+5;G.entryY=G.year;for(const tm of G.teams)setEntry(tm.id);
    const pit=()=>playersOf(G.user).filter(p=>p.e1&&p.isP&&healthy(p));let extra=0;
    for(const p of playersOf(G.user).filter(p=>p.isP&&!p.e1&&healthy(p)&&!p.ys&&psOk(p))){if(depth(G.user).pen.length>=9)break;p.e1=true;extra++;} /* scenario: a 9-arm bullpen (KBO clubs often carry 13-14 pitchers) */
    UI.lufView='list';A.go('roster:depth');return {ids:pit().map(p=>p.id),pen:depth(G.user).pen.length,extra};});
   assert.ok(s.pen>7,'fixture has more than 7 bullpen arms: '+s.pen);
   if(await page.evaluate(()=>!!document.querySelector('#app .gl1')?.closest('.ws-panel[hidden], .ws-panel:not(:has(.gl1:not([hidden])))')||document.querySelector('#app .gl1')?.getBoundingClientRect().height===0)){ /* phone: one panel at a time, pick the 1군 panel */
    await page.locator('#app .ws-navigation button, #app .ws-navigation [role="tab"], #app .ws-tab-row button',{hasText:'1군'}).first().click();await page.waitForTimeout(200);}
   await page.locator('#app .gl1').first().waitFor();
   const shown=await page.evaluate(()=>[...document.querySelectorAll('#app .gl1 .gl-r[data-v]')].map(e=>+e.dataset.v));
   const missing=s.ids.filter(id=>!shown.includes(id));assert.deepEqual(missing,[],'1군 pitchers missing from 전력 구성');
   const labs=await page.evaluate(()=>[...document.querySelectorAll('#app .gl1 .gl-r .gl-l')].map(e=>e.textContent.trim()));
   assert.ok(labs.includes('추격조'),'추격조 label shown: '+labs.join(','));assert.ok(labs.filter(l=>l==='마무리').length===1,'one closer');
   assert.ok(await fits(),'roster page fits (internal scroll only)');
   const lastIn=await page.evaluate(()=>{const r=[...document.querySelectorAll('#app .gl1 .gl-r')].pop();r.scrollIntoView({block:'nearest'});const b=r.getBoundingClientRect();return b.height>0&&b.bottom<=innerHeight+1&&b.top>=0;});
   assert.ok(lastIn,'last bullpen arm reachable by the card scroll');assert.ok(await fits(),'still fits after scrolling the card');
   await page.screenshot({path:path.join(OUT,`depth-${width}x${height}.png`)});});

  await t('부상 tab: own player full history + durability summary',async()=>{
   const id=await page.evaluate(()=>{const p=playersOf(G.user).find(q=>!q.isP&&!q.foreign&&healthy(q));const H=injRecords(p);H.length=0;
    const d0=dnum(G.year-1,5,3),d1=dnum(G.year-3,7,20);H.push({y:G.year-3,d:d1,days:40,k:'ham2',t:G.user,ret:d1+40,bk:d1+44,id:'inj:t1'},{y:G.year-1,d:d0,days:20,k:'ankle',t:2,ret:d0+20,bk:d0+18,id:'inj:t2'},{y:G.year-6,days:15,k:null,id:'inj:t0'});
    H.sort((a,b)=>(a.d??0)-(b.d??0));return p.id;});
   await open(id,'inj');
   // 12-13 old injury table -> FM history grid. Preserve the same four data checks.
   const r=await page.evaluate(()=>{const tab=document.querySelector('#sheet .itab');if(!tab)return null;return {txt:tab.innerText,rows:[...tab.querySelectorAll('.ith-l .ith-r')].map(r=>[...r.children].map(c=>c.innerText.trim())),tabBtn:!!document.querySelector('#sheet .ptabs [data-v="inj"].on')};});
   assert.ok(r&&r.tabBtn,'부상 tab exists and is selected');assert.equal(r.rows.length,3,'three records: '+JSON.stringify(r.rows));
   // The newer injury model uses a more precise diagnosis for the same ankle code.
   const diagnosis=await page.evaluate(()=>injName('ankle'));
   assert.deepEqual(r.rows[0].slice(1,4),['발목',diagnosis,'18일'],'newest first, actual days out (returned early): '+JSON.stringify(r.rows[0]));
   assert.ok(/^\d{4}\.05\.03$/.test(r.rows[0][0]),'date shown: '+r.rows[0][0]);
   assert.equal(r.rows[1][1],'햄스트링',JSON.stringify(r.rows));assert.equal(r.rows[1][3],'44일','extended rehab counted to the real return day: '+JSON.stringify(r.rows));
   assert.ok(/최근 3년.*1회 · 18일 결장/s.test(r.txt)&&/통산\s*3회 · 77일 결장/.test(r.txt),'summary counts: '+r.txt.slice(0,300));
   assert.ok(/부상 체질/.test(r.txt)&&!/부상 체질\(추정\)/.test(r.txt),'own player: exact body type');
   assert.ok(await fits(),'tab fits');await page.screenshot({path:path.join(OUT,`injury-own-${width}x${height}.png`)});});

  await t('부상 tab: other club player shows records with an estimated body type; career box links to the tab',async()=>{
   const id=fx.aiP;await page.evaluate(v=>{const p=G.players[v];const H=injRecords(p);const d=dnum(G.year-1,6,1);H.push({y:G.year-1,d,days:30,k:'elbowInf',t:p.team,ret:d+30,bk:d+30,id:'inj:t3'});},id);
   await open(id,'inj');
   const r=await page.evaluate(()=>document.querySelector('#sheet .itab')?.innerText||'');
   assert.ok(/팔꿈치 염증/.test(r)&&/30일/.test(r),'record shown');assert.ok(/부상 체질\(추정\)/.test(r),'estimate label for other clubs');
   if(width>=1600){await open(id);const b=page.locator('#sheet .pf-career [data-a="ptab"][data-v="inj"]');assert.equal(await b.count(),1,'career box link');await b.click();await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>UI.ptab),'inj');}
   assert.ok(await fits(),'tab fits');});

  assert.deepEqual(errors,[],'page errors '+errors.join(' | '));
  await ctx.close();}
 }catch(e){fails++;console.error('FAIL setup: '+e.stack);}finally{if(browser)await browser.close();srv.close&&srv.close();}
 console.log(fails?`profile/depth/injury 1127: ${fails} failed`:'profile/depth/injury 1127: all passed ('+OUT+')');process.exit(fails?1:0);
})();
