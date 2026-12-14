/* 국사왕 건의(11-15): 관심 선수 잠재력 열, 트레이드 매물·불가 표시와 검색 조건, 통산 기록 1군/2군 범위 선택을 실제 화면에서 확인한다. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;const out=process.env.REVIEW_OUT;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const [width,height,touch] of [[1366,768,false],[390,664,true]]){
 const c=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:2}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
 const shot=async name=>{ if(out){ fs.mkdirSync(out,{recursive:true}); await p.screenshot({path:path.join(out,name+'-'+width+'.png')}); } };
 const fx=await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.day=dnum(G.year,6,15);
  const tid=G.teams.find(t=>t.id!==G.user).id, L=domestic(tid).filter(q=>!q.ys&&!q.isP&&!(q.joinY>G.year)).sort((a,b)=>ovr(b)-ovr(a));
  const blk=L[0], urg=L[1], fa=L[2], ntc=L[3];
  blk.aiListed=true; blk.aiUrg=false; blk.aiLd=G.day; urg.aiListed=true; urg.aiUrg=true; urg.aiLd=G.day;
  fa.faTrY=G.year+1; ntc.ctT=ntc.team; ntc.ntc=G.year+1; ntc.ntcAsk={[G.user]:G.day}; /* 11-25 조항 감사 뒤로 상대 거부권 선수는 물어볼 수 있어 숨기지 않는다. 숨김 대상은 30일 안에 우리 구단행을 거절한 선수(old: ntc만 걸어도 숨김) */
  const mine=domestic(G.user).filter(q=>!q.ys&&!q.isP&&!(q.joinY>G.year)).sort((a,b)=>ovr(b)-ovr(a)); mine[0].noTrade=true; mine[1].faTrY=G.year+1;
  return {tid,blk:blk.id,urg:urg.id,fa:fa.id,ntc:ntc.id,mineNo:mine[0].id,mineFa:mine[1].id}; });
 /* 1. 선수 찾기: 트레이드 불가 기본 숨김, 매물만 */
 const ids=()=>p.evaluate(()=>UI._findPool.map(q=>q.id));
 await p.evaluate(()=>{UI.it=Object.assign(UI.it||{},{mkv:'find'});UI.findTeam='all';A.go('trade:market');});
 let pool=await ids(); assert.ok(!pool.includes(fx.fa)&&!pool.includes(fx.ntc),'트레이드 불가 선수는 기본으로 숨김');assert.ok(pool.includes(fx.blk)&&pool.includes(fx.urg));
 /* 12-03 화면 정리: 매물·트레이드 불가 조건은 버튼 줄이 아니라 필터 줄의 고르기 칸(select)이다(old: [data-a="opt"][data-k="findBlk"] 버튼 2개) */ assert.ok(await p.locator('select[data-list-action="findBlk"]').count()>=1,'매물만 조건 고르기 칸');
 await p.evaluate(()=>{document.querySelectorAll('details.ws-filter-controls').forEach(d=>d.open=true);}); const fsel=p.locator('select[data-list-action="findBlk"]').first(); if(!(await fsel.isVisible()))await p.evaluate(()=>{const b=document.querySelector('[data-a="fbarTog"]');if(b)b.click();}); await p.locator('select[data-list-action="findBlk"]:visible').first().selectOption('blk'); await p.keyboard.press('Escape');pool=await ids();
 assert.ok(pool.length>=2&&await p.evaluate(()=>UI._findPool.every(q=>q.aiListed)),'매물만: 매물 선수만');assert.ok(pool.includes(fx.blk)&&pool.includes(fx.urg));
 await p.evaluate(t=>{UI.findTeam=String(t);render();},fx.tid);
 const tags=await p.locator('.trtag').allInnerTexts();assert.ok(tags.includes('매물')&&tags.includes('급매'),'매물·급매 꼬리표 '+tags.join(','));
 await shot('find-blk');
 await p.evaluate(()=>{UI.findBlk='all';UI.findNT='show';render();});pool=await ids();assert.ok(pool.includes(fx.fa)&&pool.includes(fx.ntc),'트레이드 불가 포함');
 // Test the actual fixture players. High-rated pitchers can push either
 // batter onto another page, particularly in the ten-row mobile list.
 for(const [id,reason] of [[fx.fa,/FA로 계약/],[fx.ntc,/거부권/]]){
   const pos=pool.indexOf(id),per=await p.evaluate(()=>tradeListSize());
   const pageNo=Math.floor(pos/per);
   const pager=p.locator('.trade-finder .pgr');
   if(await pager.count()){
     const current=async()=>parseInt(await pager.locator('.num').innerText(),10)-1;
     let index=await current();
     while(index!==pageNo){
       const step=Math.sign(pageNo-index);
       await pager.locator('button').nth(step>0?1:0).click();
       assert.equal(await current(),index+step,'선수 찾기 페이지 이동');
       index+=step;
     }
   }
   const tag=p.locator(`.trade-finder [data-a="player"][data-v="${id}"] .trtag`,{hasText:'트레이드 불가'}).first();
   await tag.waitFor({state:'visible'});
   assert.match(await tag.getAttribute('data-tip'),reason,'선수별 불가 이유');
   await tag.scrollIntoViewIfNeeded();await tag.click();
   await p.locator('#tipb.on').waitFor({state:'visible'});
   assert.match(await p.locator('#tipb.on').innerText(),reason,'꼬리표를 누르면 이유가 뜸');
   assert.equal(await p.evaluate(()=>UI.sheet==null),true,'꼬리표로 선수창을 열지 않음');
   await p.keyboard.press('Escape');
 }
 await shot('find-nt');
 await p.evaluate(()=>{UI.findNT='hide';UI.findName='';render();});
 /* 2. 협상하기: 상대 선수 숨김·표시, 우리 선수는 숨기지 않음 */
 await p.evaluate(t=>{A.tpartnerGo(t);},fx.tid);
 /* owner 12-01: PC 협상 화면은 양쪽 선수단 나란히(tradeBoth)가 기본이고, 자세히 고르기(.trws)는 tr.det일 때 열린다(old: 처음부터 .trws) */ const poolIds=()=>p.evaluate(()=>[...document.querySelectorAll('.trws [data-a="tpick"]')].map(b=>+b.dataset.v.split(':')[1]));
 await p.evaluate(()=>{UI.trade.sort='cur';UI.trade.det=true;render();});
 if(width<700)await p.evaluate(()=>{UI.trade.stage=null;render();});
 let tp=await poolIds();assert.ok(!tp.includes(fx.fa)&&!tp.includes(fx.ntc)&&tp.includes(fx.blk),'협상 상대 목록 기본 숨김 fa:'+tp.includes(fx.fa)+' ntc:'+tp.includes(fx.ntc)+' blk:'+tp.includes(fx.blk)+' n:'+tp.length);
 await p.evaluate(()=>{UI.findBlk='blk';render();});tp=await poolIds();assert.ok(tp.length>=2&&await p.evaluate(v=>v.every(id=>G.players[id].aiListed),tp),'협상 목록 매물만');
 await shot('table-get');
 await p.evaluate(()=>{UI.findBlk='all';A.tside('give');});
 tp=await poolIds();assert.ok(tp.includes(fx.mineNo)&&tp.includes(fx.mineFa),'우리 선수는 숨기지 않음');
 const mineTags=await p.evaluate(f=>{const r=[...document.querySelectorAll('.trws .trw')].find(e=>e.querySelector(`[data-v="give:${f}"]`));return r?[...r.querySelectorAll('.trtag')].map(e=>e.textContent+'|'+e.dataset.tip):[];},fx.mineFa);assert.ok(mineTags.some(t=>t.startsWith('트레이드 불가|FA로 계약')),'우리 FA 계약 선수 꼬리표 '+mineTags);
 const noTags=await p.evaluate(f=>{const r=[...document.querySelectorAll('.trws .trw')].find(e=>e.querySelector(`[data-v="give:${f}"]`));return r?[...r.querySelectorAll('.trtag')].map(e=>e.dataset.tip):[];},fx.mineNo);/* 조항 감사 11-25: 문구가 '트레이드 불가 선수입니다…우리가 먼저 제안할 수는 있습니다'로 바뀜(old: /지정한 선수/) */ assert.ok(noTags.some(t=>/트레이드 불가 선수/.test(t)),'트레이드 불가 지정 꼬리표 '+noTags.join('|'));
 await shot('table-give');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'가로 넘침 없음');
 /* 3. 관심 선수 명단: 잠재력 열(스카우트 추정만) */
 const pw=await p.evaluate(f=>{G.pwatch=[f.blk,f.urg,f.fa];const h=pwatchTable(false);return {head:h.includes('<th>잠재력</th>'),same:G.pwatch.every(id=>{const q=G.players[id];return h.includes('<td class="pw-pot">'+potChip(scoutReport(q),q)+'</td>');}),chip:(h.match(/class="ptier/g)||[]).length};},fx);
 assert.ok(pw.head&&pw.chip===3,'잠재력 열 '+JSON.stringify(pw));assert.ok(pw.same,'다른 목록과 같은 스카우트 추정 잠재력(scoutReport) 사용');
 /* 스카우트 1단계(11-16): 관심 선수 화면은 '관찰 명단'으로 합쳐졌다. KBO 관심 선수를 고르면 리포트 칸에 같은 스카우트 추정 잠재력이 나온다 */await p.evaluate(f=>{UI.it=Object.assign(UI.it||{},{scoutpg:'watch'});UI.obsF='kbo';UI.obsSel=f.blk;A.go('staff:scouts');},fx);await p.waitForTimeout(100);assert.ok(await p.evaluate(f=>{const e=document.querySelector('.obs-det .obs-pot');const q=G.players[f.blk];return !!e&&e.innerHTML.includes(potChip(scoutReport(q),q));},fx),'관찰 명단 리포트 잠재력');
 await shot('watch');
 /* 4. 통산 기록: 1군만(기본) · 2군 포함 · 2군만 */
 const cid=await p.evaluate(()=>{const q=domestic(G.user).find(q=>!q.isP&&!q.ys);const Y=G.year;const B=(y,lvl,pa,h,hr)=>Object.assign({},ZB,{y,lvl,t:G.user,g:30,pa,ab:pa-5,h,hr,bb:5,so:20,d:5,tr:0,r:10,rbi:12,sb:1});q.hist=[B(Y-1,'1군',300,80,10),B(Y-2,'1군',200,50,5),B(Y-1,'퓨처스',100,30,4),B(Y-2,'퓨처스',150,40,6)];q.prev=null;q.am=null;UI.cLvl=undefined;A.player(q.id);return q.id;});
 // Old bare cell → separate estimate badge. Keep the same home runs and team checks.
 const rows=()=>p.evaluate(()=>[...document.querySelectorAll('.sheet .tw table:not(.sqt), .pf-season-table .tw table:not(.sqt)')].filter(t=>t.offsetWidth).slice(0,1).flatMap(t=>[...t.querySelectorAll('tbody tr')].map(r=>{
   const cell=r.children[1].cloneNode(true);cell.querySelectorAll('.st-est').forEach(tag=>tag.remove());
   return cell.textContent.trim()+'|'+r.children[13]?.textContent;
 })));
 // PC hoists the active tabs into the shell. Mobile keeps them in the profile.
 const rec=p.locator('[data-a="ptab"]:is([data-v="stats"],[data-v="rec"]):visible').first();
 await rec.click();
 const level=async v=>{
   const select=p.locator('select[data-list-action="cLvl"]:visible');
   if(await select.count())await select.first().selectOption(v);
   else await p.locator(`[data-a="opt"][data-k="cLvl"][data-v="${v}"]:visible`).first().click();
   await p.waitForFunction(x=>UI.cLvl===x,v);
 };
 await p.locator('[data-k="cLvl"]:visible,select[data-list-action="cLvl"]:visible').first().waitFor();
 let R=await rows();
 if(!R.length){ const tabs=await p.evaluate(()=>[...document.querySelectorAll('[data-a="ptab"]')].map(b=>b.dataset.v+':'+b.textContent)); throw Error('기록 표를 찾지 못함 '+tabs.join(',')); }
 assert.ok(R.some(r=>r.startsWith('1군 합계'))&&!R.some(r=>r.startsWith('2군 합계'))&&!R.some(r=>/ F\|/.test(r)),'1군만 기본 '+R);
 assert.ok(R.find(r=>r.startsWith('1군 합계')).endsWith('|15'),'1군 합계 홈런 15 '+R);
 await shot('career-1');
 await level('2'); R=await rows();
 assert.ok(R.some(r=>r.startsWith('2군 합계|10'))||R.find(r=>r.startsWith('2군 합계')).endsWith('|10'),'2군만 합계 '+R);assert.ok(!R.some(r=>r.startsWith('1군 합계'))&&R.filter(r=>/ F\|/.test(r)).length===2,'2군만 '+R);
 await level('all'); R=await rows();
 assert.ok(R.some(r=>r.startsWith('1군 합계'))&&R.some(r=>r.startsWith('2군 합계'))&&R.length===6,'2군 포함 '+R);
 await shot('career-all');
 assert.equal(await p.evaluate(()=>UI.cLvl),'all','선택이 UI 상태에 남음');
 assert.deepEqual(errors,[]);console.log(width+'×'+height+' 관심 선수 잠재력·매물/불가 표시·매물만·불가 숨김·통산 범위 통과');await c.close();
}
}finally{await browser?.close();await server.close();}console.log('small0b 검사 통과');})().catch(e=>{console.error(e.stack);process.exitCode=1;});
