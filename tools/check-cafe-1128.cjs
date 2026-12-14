/* Cafe 11-28 (뤼롱 suggestions, owner-approved), real UI at PC 1366x768 / 1920x1080 and phone 390:
   (1) 선수 기록 탭 최근 경기별 기록 (gameLogCard): newest first, opponent, batter/pitcher lines with decisions.
   (2) 코치 시장 보직 제안 (cmRoleBox): every role with 좋아함/괜찮음/싫어함, refusal and +20% minimum (12-14; was +10%), hire into the offered role.
   (3) 유니폼 판매 순위: finance report section, season settlement list, player 인기·유니폼 판매 card.
   (4) 팬 게시판 여론 투표 (81b_fan_polls): covet / FA / prospect poll threads end with a 여론 정리 box. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.CAFE_1128_OUT||path.join(os.tmpdir(),'cafe-1128');
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'cafe-1128-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const [width,height] of (process.env.CAFE_1128_W?process.env.CAFE_1128_W.split(',').map(s=>s.split('x').map(Number)):[[1366,768],[1920,1080],[390,844]])){
  const phone=width<900,ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const fx=await page.evaluate(()=>{withRng(1128,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(5,20);
   const P=Object.values(G.players);return {ownB:P.find(q=>q.team===G.user&&!q.isP&&!q.foreign&&!q.prospect).id,aiP:P.find(q=>q.team===1&&q.isP&&!q.foreign&&!q.prospect).id};});
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+'x'+height+' '+name);}catch(e){fails++;console.error('FAIL '+width+'x'+height+' '+name+': '+e.message.split('\n')[0]);}};
  const fits=async()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+2));
  const open=async(id,tab)=>{await page.evaluate(([v,tb])=>{closeSheets();A.go('roster:list');A.player(v);if(tb)A.ptab(tb);},[id,tab]);await page.locator('#sheet .sheet').waitFor();await page.waitForTimeout(400);};

  await t('기록 탭 최근 경기별 기록 (batter, own club)',async()=>{
   await page.evaluate(v=>{const p=G.players[v];p.gl={y:G.year,g:[]};for(let i=0;i<18;i++)p.gl.g.push([KD(5,1)+i,4,4,i%4,i%4,0,1,i===17?1:0,0,0,0,(i+1)%G.teams.length===G.user?2:(i+1)%G.teams.length,i===17?2:0,i===17?1:0,1,0,0]);},fx.ownB);
   await open(fx.ownB,'rec');
   const r=await page.evaluate(()=>{const c=document.querySelector('#sheet .pgl');return c&&{rows:[...c.querySelectorAll('.pgl-r')].map(x=>[...x.children].map(c=>c.innerText.trim()).join(' ').replace(/\s+/g,' ')),txt:c.innerText};});
   assert.ok(r,'card shown');assert.equal(r.rows.length,15,'15 newest games');
   assert.ok(/^5월 18일 vs .+ 4타수 1안타 1홈런 1도루 1삼진 \(2타점 1득점\)$/.test(r.rows[0]),'newest first + text: '+r.rows[0]);
   assert.ok(await fits(),'fits');
   await page.evaluate(()=>{const b=[...document.querySelectorAll('#sheet .ws-page')].find(x=>/최근 경기별/.test(x.textContent));if(b)b.click();document.querySelector('#sheet .pgl')?.scrollIntoView({block:'start'});});await page.waitForTimeout(150);await page.screenshot({path:path.join(OUT,`gamelog-bat-${width}x${height}.png`)});});
  await t('기록 탭 최근 경기별 기록 (pitcher, other club)',async()=>{
   await page.evaluate(v=>{const p=G.players[v];p.gl={y:G.year,g:[[KD(5,3),9,6,1,1,2,0,1,1,(p.team+1)%G.teams.length,1,1],[KD(5,8),4,3,0,0,1,0,0,0,(p.team+2)%G.teams.length,4,0]]};},fx.aiP);
   await open(fx.aiP,'rec');
   const r=await page.evaluate(()=>[...document.querySelectorAll('#sheet .pgl .pgl-r')].map(x=>[...x.children].map(c=>c.innerText.trim()).join(' ').replace(/\s+/g,' ')));
   assert.equal(r.length,2);assert.ok(/^5월 8일 vs .+ 1이닝 0실점 1피안타 홀$/.test(r[0]),r[0]);assert.ok(/^5월 3일 vs .+ 2이닝 1실점 2피안타 1삼진 1볼넷 승$/.test(r[1]),r[1]);
   assert.ok(await fits(),'fits');});

  await t('코치 시장: 보직 제안(좋아함/괜찮음/싫어함)과 보직별 계약',async()=>{
   const id=await page.evaluate(()=>{closeSheets();UI.cmRole=null;UI.cmPrem=0;const c=G.cmarket.find(x=>!x.res&&x.age<66&&['ok','dislike','like'].every(p=>CKEYS.some(k=>k!==x.role&&cRolePref(x,k)===p))&&CKEYS.some(k=>k!==x.role&&cRolePref(x,k)==='ok'&&(typeof cRoleAccepts!=='function'||cRoleAccepts(x,k,cRoleMinPrem(x,k),G.user))));c.gmFol={k:'me'};A.globalSearchCandidate('coach:'+c.id);return c.id;});
   await page.waitForTimeout(300);
   const box=await page.evaluate(()=>{const b=document.querySelector('.cmr');return b&&{n:b.querySelectorAll(".cmr-c").length,k:CKEYS.length,txt:b.innerText};});
   assert.ok(box&&box.n===box.k,'role chips for every role: '+JSON.stringify(box));assert.ok(/좋아함/.test(box.txt)&&/괜찮음/.test(box.txt)&&/싫어함/.test(box.txt)&&/후보 보직/.test(box.txt),'labels');
   assert.ok(await fits(),'fits');
   await page.evaluate(()=>document.querySelector('.cmr')?.scrollIntoView({block:'start'}));await page.waitForTimeout(150);await page.screenshot({path:path.join(OUT,`coach-roles-${width}x${height}.png`)});
   const k=await page.evaluate(v=>{const c=G.cmarket.find(x=>x.id===v);return CKEYS.find(k=>k!==c.role&&cRolePref(c,k)==='dislike');},id);
   await page.locator(`.cmr-c[data-v="${id}:${k}"]`).click();await page.waitForTimeout(200);
   const no=await page.evaluate(()=>({msg:document.querySelector('.cmr-no')?.innerText||'',btn:document.querySelectorAll('.pc-cand [data-a="hireCoach"]').length}));
   assert.ok(/원하지 않습니다/.test(no.msg)&&no.btn===0,'disliked role: refusal and no contract buttons '+JSON.stringify(no));
   const k2=await page.evaluate(v=>{const c=G.cmarket.find(x=>x.id===v);return CKEYS.find(k=>k!==c.role&&cRolePref(c,k)==='ok'&&(typeof cRoleAccepts!=='function'||cRoleAccepts(c,k,cRoleMinPrem(c,k),G.user)));},id); /* 12-14: an ok-role offer can be turned down this month; hire with one he accepts */
   await page.locator(`.cmr-c[data-v="${id}:${k2}"]`).click();await page.waitForTimeout(200);
   const okr=await page.evaluate(()=>({dis:document.querySelector('.pc-cand [data-a="cmPrem"][data-v="0"]')?.disabled,v:document.querySelector('.pc-cand [data-a="hireCoach"]')?.dataset.v}));
   assert.ok(okr.dis===true&&okr.v===`${id}:1:0.2:${k2}`,'ok role: +20% minimum (old +10%, owner 12-14) and role in the offer '+JSON.stringify(okr));
   await page.locator('.pc-cand [data-a="hireCoach"]').first().click();await page.waitForTimeout(200);
   const conf=page.locator('[data-a="confirmOk"],[data-a="cfmOk"],.confirm .btn.primary').first();if(await conf.count())await conf.click();await page.waitForTimeout(300);
   const got=await page.evaluate(([v,kk])=>{const c=G.coach[G.user][kk];return c&&c.id===v&&c.role===kk;},[id,k2]);assert.ok(got,'hired into the offered role');});

  await t('유니폼 판매 순위: 재정 보고서·시즌 결산·선수 인기 카드',async()=>{
   const pid=await page.evaluate(()=>{G.aiTruth=1;const L=merchSplit(G.user,30000,G.year);const y=G.year-1;L.slice(0,6).forEach((x,i)=>{x.p.mchH=[[y-1,i===1?0:2000+i*100],[y,x.v]].filter(r=>r[1]>0);});
     if(!G.last){G.last={y,d:G.day,tid:G.user,order:G.teams.map(t=>({tid:t.id,w:72,l:72,t:0})),ps:{champ:1,runner:2},fins:{[G.user]:{inc:[['유니폼·상품 판매',30000]],exp:[]}},trust:{before:50,after:52,delta:2},notes:[],leaders:[],gate:0,pool:0,months:[],awards:null,pr:null};}
     G.last.y=y;G.last.mch=merchRank(G.user,y,10);UI.it=Object.assign(UI.it||{},{fin:'rep'});closeSheets();A.go('club:fin');return L[0].p.id;});
   await page.waitForTimeout(400);
   const rep=await page.evaluate(()=>{const s=[...document.querySelectorAll('section,.csec,.card')].find(x=>/유니폼 판매 순위/.test(x.querySelector('h2,h3,.sec,.eyebrow')?.textContent||''));return s&&{n:s.querySelectorAll('.mch-l li').length,txt:s.innerText};});
   assert.ok(rep&&rep.n===8&&/%/.test(rep.txt),'finance report ranking: '+JSON.stringify(rep));assert.ok(await fits(),'finance fits');
   await page.evaluate(()=>{const s=[...document.querySelectorAll('.mch-l')][0];s&&s.scrollIntoView({block:'center'});});await page.waitForTimeout(150);await page.screenshot({path:path.join(OUT,`merch-finance-${width}x${height}.png`)});
   await page.evaluate(()=>{closeSheets();A.go('club:result');});await page.waitForTimeout(400);
   const res=await page.evaluate(()=>{const l=document.querySelector('.res2 .mch-l');return l&&[...l.querySelectorAll('li')].map(x=>[...x.children].map(c=>c.innerText.trim()).join(' '));});
   assert.ok(res&&res.length===5,'settlement top 5: '+JSON.stringify(res));assert.ok(/신규|[+-]\d+%/.test(res.join(' ')),'change vs last year');
   assert.ok(await fits(),'settlement fits');await page.screenshot({path:path.join(OUT,`merch-settle-${width}x${height}.png`)});
   await open(pid,'rec');
   await page.evaluate(()=>{const b=[...document.querySelectorAll('#sheet .ws-page')].find(x=>/인기/.test(x.textContent));if(b)b.click();document.querySelector('#sheet .ppop')?.scrollIntoView({block:'start'});});await page.waitForTimeout(150);
   const pc=await page.evaluate(()=>document.querySelector('#sheet .ppop')?.innerText||'');
   assert.ok(/인기·유니폼 판매/.test(pc)&&/유니폼 판매 예상 \d+위/.test(pc)&&/판매/.test(pc),'player card: '+pc.slice(0,200));
   assert.ok(await fits(),'profile fits');await page.screenshot({path:path.join(OUT,`merch-player-${width}x${height}.png`)});});

  for(const k of ['covet','fa','pros'])await t(`팬 게시판 여론 투표 (${k})`,async()=>{
   const poll=await page.evaluate(kind=>{closeSheets();const b=fpBlock(G.day);let x=fpMake(b,kind);
     /* the lite world has no season lines yet: fixed snapshots exercise the screen (fpMake is covered by the rule test) */
     const oth=Object.values(G.players).filter(q=>q.team!=null&&q.team!==G.user&&!q.prospect).slice(0,3), own=playersOf(G.user).find(q=>!q.foreign&&!q.prospect);
     if(!x&&kind==='covet')x={b,k:'covet',d:G.day,c:oth.map((q,i)=>[q.id,[14,9,7][i]]),n:30,weak:{k:'SS',v:.612,lg:.701}};
     if(!x&&kind==='fa')x={b,k:'fa',d:G.day,y:G.year,pid:own.id,yes:72,pop:70,rk:2};
     if(!x)return null;
     G.fanPoll={v:1,L:[x]};
     const th=fpThread(x);
     // The route now starts at the news hub. Use the mail link to open the post in the gallery.
     A.fbOpen(th.id);
     return {post:'fb:'+th.id,bars:th.poll.bars.map(([l,v])=>[l,v+'%'])};
   },k);
   assert.ok(poll,'poll made');
   const post=page.locator('.fth.open .fpoll');
   await post.waitFor({state:'visible'});
   assert.equal(await page.evaluate(()=>UI.galO),poll.post);
   await page.evaluate(()=>A.fbf('여론'));
   const r=await post.evaluate(b=>({
     bars:[...b.querySelectorAll('.fpoll-r')].map(el=>[el.querySelector('.fpoll-l').textContent.trim(),el.querySelector('b.num').textContent]),
     txt:b.innerText,cms:b.closest('.fth.open').querySelectorAll('.fcm').length,
     chip:!!document.querySelector('[data-a="fbf"][data-v="여론"].on')
   }));
   assert.ok(r.bars.length>=2&&/여론 정리/.test(r.txt)&&r.cms>=2&&r.chip,'poll thread with 여론 정리: '+JSON.stringify(r));
   assert.deepEqual(r.bars,poll.bars,'all poll labels and percentages match this thread');
   assert.ok(await fits(),'fits');await page.evaluate(()=>document.querySelector('.fth.open .fpoll')?.scrollIntoView({block:'center'}));await page.waitForTimeout(150);await page.screenshot({path:path.join(OUT,`fanpoll-${k}-${width}x${height}.png`)});
   await page.locator('[data-a="fbf"][data-v="여론"].on').click();
   assert.equal(await page.evaluate(()=>UI.fbf),'all','clear the legacy chip');
   assert.equal(await page.locator('[data-a="fbf"][data-v="여론"].on').count(),0);
  });

  assert.deepEqual(errors,[],'page errors '+errors.join(' | '));
  await ctx.close();}
 }catch(e){fails++;console.error('FAIL setup: '+e.stack);}finally{if(browser)await browser.close();srv.close&&srv.close();}
 console.log(fails?`cafe 1128: ${fails} failed`:'cafe 1128: all passed ('+OUT+')');process.exit(fails?1:0);
})();
