const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const [width,height,touch] of [[1366,768,false],[768,1024,true],[390,664,true],[568,320,true]]){
 const c=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
 await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;A.go('home');A.player(domestic(G.user).find(p=>!p.isP).id);});
 const selector=width>=1100?'.pf-fm-key .current-rating-stars':'.pf-contract-head .current-rating-stars';assert.ok(await p.locator(selector).isVisible());const expected=await p.evaluate(()=>{const rp=scoutReport(G.players[UI.sheet]);return '별 '+potStarN(rp.cur)+'개';});assert.equal(await p.locator(selector+' .pst').getAttribute('aria-label'),expected);
 const semantics=await p.evaluate(()=>{const rp={cur:53,ofp:60,sd:0,exact:true},p={id:98765,age:23,pot:21};const current=currentAbilityStars(rp),future=potChip(rp,p);p.pot=80;return {current,future,sameHidden:future===potChip(rp,p),unknown:currentAbilityStars({cur:null}),estimated:currentAbilityStars({cur:53,exact:false}),help:POT_HELP};});assert.ok(semantics.current.includes('별 3개'));assert.ok(semantics.future.includes('별 4개'));assert.ok(semantics.sameHidden,'추정 별 표시에 실제 숨은 잠재력 미사용');assert.ok(!semantics.unknown.includes('class="pst"'),'미확인은 별을 지어내지 않음');assert.ok(semantics.estimated.includes('스카우트 추정'));assert.ok(semantics.help.includes('100점')&&semantics.help.includes('최대 5개'));
 await p.locator(selector).first().waitFor({state:'visible',timeout:15000});const box=await p.locator(selector).boundingBox();assert.ok(box.width>15&&box.height>6&&box.x>=0&&box.x+box.width<=width+1,'별이 잘리지 않음');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'가로 넘침 없음');
 // The current draft profile shows a university player's two star overlays
 // in the desktop portrait card or the compact masthead. A high school
 // senior's desktop card uses a different set of individual glyphs.
 const prospect=await p.evaluate(()=>{
   const q=G.draftClass.map(id=>G.players[id]).find(p=>p?.prospect&&p.college&&bestScout(p.region,p));
   if(!q)throw Error('No scouted university prospect');
   gmObserve(q);
   const rp=scoutReport(q);
   if(rp.cur==null||rp.ofp==null||rp.exact)throw Error('Missing prospect estimates');
   A.player(q.id);A.ptab('abil');
   return [potStarN(rp.cur),potTierP(rp,q).st].map(n=>'별 '+n+'개');
 });
 const starRoot=width>=1100?'#sheet .am-fmcard .pf-fm-key':'#sheet .pf-masthead .pf-contract-head';
 const stars=p.locator(starRoot+' .pst');
 await stars.nth(1).waitFor({state:'visible'});
 await p.evaluate(()=>document.fonts.ready);
 const geometry=await stars.evaluateAll(es=>es.map(e=>{const fill=e.querySelector('i'),a=e.getBoundingClientRect(),b=fill.getBoundingClientRect(),s=getComputedStyle(e),t=getComputedStyle(fill);return {label:e.getAttribute('aria-label'),a:a.toJSON(),b:b.toJSON(),same:['fontFamily','fontWeight','fontSize','lineHeight','letterSpacing'].every(k=>s[k]===t[k])};}));
 assert.deepEqual(geometry.map(g=>g.label),prospect,'현재·잠재력 별 모두 표시');
 for(const g of geometry){
   assert.ok(g.a.width>15&&g.a.height>6&&g.a.x>=0&&g.a.right<=width+1,'신인 별점 가로 잘림 없음');
   assert.ok(g.same,'바탕별과 채움별 글꼴 일치');
   assert.ok(Math.abs(g.a.x-g.b.x)<1&&Math.abs(g.a.y-g.b.y)<1&&Math.abs(g.a.height-g.b.height)<1,'바탕별과 채움별 겹침 원점 일치 '+JSON.stringify(g));
   assert.ok(g.b.width<=g.a.width+1);
 }
 if(process.env.REVIEW_OUT){fs.mkdirSync(process.env.REVIEW_OUT,{recursive:true});await p.screenshot({path:path.join(process.env.REVIEW_OUT,'prospect-stars-'+width+'.png'),scale:'css'});}
 // Frame and radar must agree with the chosen scale. The labelled endpoints,
 // marker and reference are checked using the actual prospect card.
 const cards=await p.evaluate(()=>{
   const old=G.cfg,player=G.players[UI.sheet],out=[];
   try{
     for(const scale of ['2080','100']){
       G.cfg={...old,scale};renderSheet();
       const cap=scale==='2080'?80:100, pct=x=>scale==='2080'?(x-20)*100/60:x;
       const root=document.querySelector('#sheet .am-core'), heading=root.querySelector('h3').textContent;
       const ref=radarReference();
       if(!heading.includes(scale==='2080'?'20–80':'100점')||!heading.includes('1군')||!heading.includes(String(ref)))throw Error('신인 평가 척도 '+scale+' '+heading);
       const shown=scoutShow(player).tools, marks=[...root.querySelectorAll('.am-bar')];
       const cmp=(v,expected)=>Math.abs(parseFloat(v)-expected)<.01;
       for(const row of marks){
         const tool=shown.find(t=>TOOLK[t.k]===row.querySelector('.am-bl').textContent);
         const label=row.querySelector('b').textContent;
         if(!tool||label!==String(showRg(tool)))throw Error('신인 평가 범위 '+label);
         const lo=tool.lo??tool.mid,hi=tool.hi??tool.mid;
         if(!(lo>=20&&lo<=tool.mid&&tool.mid<=hi&&hi<=cap))throw Error('척도 밖 평가 '+label);
         const band=row.querySelector('.am-bb').style;
         const w=Math.max(1.5,pct(hi)-pct(lo));
         if(!cmp(band.width,w)||!cmp(band.left,Math.min(pct(lo),100-w)))throw Error('신인 평가 구간 '+label);
         if(!cmp(row.querySelector('.am-bm').style.left,pct(Math.round((lo+hi)/2)))||!cmp(row.querySelector('.am-ba').style.left,pct(ref)))throw Error('신인 평가 기준선 '+label);
       }
       if(marks.length!==(player.isP?3:6)||root.scrollWidth>root.clientWidth+1)throw Error('신인 능력 막대 누락 또는 잘림');
       out.push(scale);
     }
   }finally{G.cfg=old;renderSheet();}
   return out;
 });
 assert.deepEqual(cards,['2080','100']);
 // 보이는 종합과 별은 외국인 후보의 종합 추정도 같은 값을 쓴다.
 await p.evaluate(()=>{const q=(G.fmarket||[]).map(id=>G.players[id]).find(p=>p&&p.team==null);if(q)A.player(q.id);});if(await p.evaluate(()=>G.players[UI.sheet]?.foreign&&G.players[UI.sheet]?.team==null)){const expectedForeign=await p.evaluate(()=>{const q=G.players[UI.sheet],rp=scoutReport(q),f=fScout(q,rp);return '별 '+potStarN(f.raw??rp.cur)+'개';});assert.equal(await p.locator(selector+' .pst').getAttribute('aria-label'),expectedForeign);}
 if(process.env.REVIEW_OUT){fs.mkdirSync(process.env.REVIEW_OUT,{recursive:true});await p.screenshot({path:path.join(process.env.REVIEW_OUT,'stars-'+width+'.png'),scale:'css'});}assert.deepEqual(errors,[]);console.log(width+'×'+height+' 현재·잠재력 동일 별 척도·미확인·추정·숨은 상한 비노출·외국인·화면 배치 통과');await c.close();
}
}finally{await browser?.close();await server.close();}console.log('현재 능력 별·신인 평가 척도 검사 통과');})().catch(e=>{console.error(e.stack);process.exitCode=1;});
