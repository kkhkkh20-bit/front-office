/* #948/952/953/969 생산 기록·보관 카드·소식함 버튼. 날짜·최종 승리/공사는 재현 fixture. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const out=process.env.CHAMP_ARCHIVE_AUDIT_OUT||'/tmp/champion-archive-audit-948';fs.mkdirSync(out,{recursive:true});const server=await startHtmlServer(process.env.CHAMP_ARCHIVE_AUDIT_HTML||path.resolve(__dirname,'../index.html'));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});for(const [width,height] of [[390,844],[1366,900]]){const ctx=await browser.newContext({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));try{
await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await page.waitForFunction(()=>UI.title===true&&UI.sstep==='main');await page.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);uiSaveSync();G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.stops=[];G.evs=[];G.offers=[];G.history=[];G.mgrH={};G.mgrFinish=null;G.news=[];G.mail=[];G.noRain=true;team(G.user).cash=100000;});
await page.evaluate(()=>{const U=G.user,O=G.teams.find(t=>t.id!==U).id,Y=G.year,old=G.mgr[U];old.name='검수우승전임';for(const t of G.teams){for(const p of playersOf(t.id)){p.injOut=0;p.fat=0;}setEntry(t.id);}G.day=G.cal.end+5;const order=[U,O,...G.teams.map(t=>t.id).filter(id=>id!==U&&id!==O)].map((tid,i)=>({tid,w:i?70:74,l:i?74:68,t:i?0:2}));G.sea.rec[U]={w:74,l:68,t:2};const s=mkSeries('ks',U,O,G.day);s.gi=6;s.wh=3;s.wl=3;s.pts=Array.from({length:6},()=>[3,2]);G.day=s.days[6];G.ps={y:Y,order,seeds:order.slice(0,5).map(x=>x.tid),res:{wc:[order[3].tid,order[4].tid,2,0],spo:[order[2].tid,order[3].tid,3,1],po:[O,order[2].tid,3,2]},round:'ks',done:false,cur:s};const sim=simGame;try{simGame=(...a)=>{const g=sim(...a);g.score.h=Math.max(g.score.h,g.score.a+1);return g;};psDay(G.day);}finally{simGame=sim;}if(!G.ps.done||G.ps.champ!==U)throw Error('실제KS준비실패');const next=G.mmarket.find(m=>m.id!==old.id);next.name='검수결산후임';if(hireMgr(next.id,3))throw Error('후임선임실패');const h={y:Y,champ:U,runner:O,order,ps:psArchiveSnapshot(G.ps,Y)};G.history.push(h);histSnapSeason(h);G._ca={U,O,Y,old:old.id,next:next.id};G.last=null;G.stops=[];G.evs=[];G.offers=[];closeSheets();UI.it={...(UI.it||{}),histv:'champs'};A.go('league:hist');render();});
if(await page.locator('[data-a="champSceneClose"]:visible').count())await page.locator('[data-a="champSceneClose"]:visible').click();
if(!await page.evaluate(()=>helpOn())){
  const help=page.locator('[data-a="help"]:visible').first();
  if(!await help.isVisible())await page.locator('.bnav [data-a="menu"]').tap();
  await help.click();
  assert.ok(await page.evaluate(()=>helpOn()),'우승 시즌 설명 펼치기');
  if(await page.evaluate(()=>UI.menu))await page.locator('.menu-sheet [data-a=go][data-v="league:hist"]').tap();
}
await page.evaluate(()=>workspaceReveal('.ldrs'));assert.match(await page.locator('#app').innerText(),/검수우승전임/);assert.ok(!(await page.locator('#app').innerText()).includes('감독 검수결산후임'));await page.screenshot({path:path.join(out,width+'-champion-manager.png'),fullPage:width<1000});
const value='itab|histv:mgrs';
const historyMenu=page.locator('select[data-a=secsel]').filter({has:page.locator('option[value="'+value+'"]')});
if(await historyMenu.isVisible())await historyMenu.selectOption(value);
else await page.getByRole('button',{name:'역대 감독',exact:true}).last().click();
assert.equal(await page.evaluate(()=>UI.it.histv),'mgrs');
await page.evaluate(()=>workspaceReveal('.sqt tr.me'));assert.match(await page.locator('#app').innerText(),/검수우승전임/);assert.match(await page.locator('#app').innerText(),/74-68-2/);assert.ok(!(await page.locator('#app').innerText()).includes('검수결산후임'));await page.screenshot({path:path.join(out,width+'-manager-history.png'),fullPage:width<1000});console.log(width+' #948 실제KS→감독교체→우승팀·역대감독 탭 통과');
const archived=await page.evaluate(()=>{const {U,O,Y}=G._ca,p=playersOf(U).find(p=>!p.isP&&!p.prospect);p.name='검수PS전용MVP';p.hist=[];p.aw=[];delete p.psY;G.psSer={};const g={S:{h:{tid:U,pitchers:[],box:new Map([[p.id,{pa:5,ab:4,h:3,d:1,tr:0,hr:1,rbi:3,bb:1,so:0,r:2,sb:1,cs:0}]])},a:{tid:O,pitchers:[],box:new Map()}},dec:{w:null,l:null,sv:null,hld:[]}};psRec('ks',g);retireOut(p,'한국시리즈뒤은퇴검수');G.champEvents={};G.champNew=null;G.psMvp={};G.ps={y:Y,done:true,champ:U,runner:O,res:{ks:[U,O,4,3]},finDay:G.day+2};champCelebrate();G.stops=[];G.evs=[];G.mail=[];closeSheets();UI.it={...(UI.it||{}),histv:'psrec'};A.go('league:hist');render();return {id:p.id,name:p.name,Y,club:tshort(U,Y)};});
await page.evaluate(id=>A.player(id),archived.id);const sheet=page.locator('#sheet');assert.match(await sheet.innerText(),/리그를 떠난 선수/);assert.match(await sheet.innerText(),/포스트시즌/);
const award=sheet.locator('.ch-tl li').filter({hasText:'한국시리즈 최우수선수'});
assert.equal(await award.locator('b.num').innerText(),String(archived.Y),'수상 연표의 연도');
const trophies=sheet.locator('.ch-shelf');
assert.doesNotMatch(await trophies.innerText(),/아직 수상이 없습니다/,'연표에 있는 한국시리즈 MVP가 진열장에서도 보임');
assert.equal(await trophies.locator('.k-ksmvp b').innerText(),'1');
assert.equal(await sheet.locator('.ch-cl .ch-c b').innerText(),archived.club);
assert.equal(await sheet.locator('.ch-cl .ch-c .num').innerText(),String(archived.Y));
assert.equal(await sheet.locator('.ch-sum-i').filter({hasText:'소속 구단'}).locator('b').innerText(),'1');
assert.equal(await sheet.locator('.ch-sum-i').first().locator('b').innerText(),'0','포스트시즌만으로 정규시즌 경력은 늘지 않음');
assert.doesNotMatch(await sheet.innerText(),/아직 기록이 없습니다|소속 기록이 없습니다/);
const ps=sheet.locator('table').last();assert.match(await ps.innerText(),/타석/);assert.equal(await ps.locator('tbody tr td').nth(2).innerText(),'1');assert.equal(await ps.locator('tbody tr td').nth(3).innerText(),'5');
assert.equal(await ps.locator('tbody .ui-club-season').innerText(),archived.club);
const extras=await page.evaluate(id=>{
  const q=archPv(G.arch[id]), y=G._ca.Y, t=G._ca.U, html=document.createElement('div');
  const read=()=>{
    const source=JSON.stringify([q.hist,q.aw,q.psY]);
    html.innerHTML=careerHub(q);
    if(source!==JSON.stringify([q.hist,q.aw,q.psY]))throw Error('경력 화면에서 기록이 바뀜');
    return {
      clubs:[...html.querySelectorAll('.ch-c b')].map(b=>b.textContent),
      reserve:html.querySelectorAll('.ch-c i').length,
      awards:[...html.querySelectorAll('.ch-tro')].map(e=>e.querySelector('span:last-child').textContent)
    };
  };
  q.aw=[y+' 수비상(중견수)'];
  q.psY={[y]:{t,g:0,tw:{g:1}}};
  const two=read();
  q.hist=[{...ZB,g:1,y,t,lvl:'1군'}];
  const both=read();
  q.hist=[];q.aw=[];q.psY={[y]:{t,g:0}};
  const none=read();
  return {two,both,none};
},archived.id);
assert.deepEqual(extras.two,{clubs:[archived.club],reserve:0,awards:['기타 수상']},'이도류 반대 역할만 출전한 시즌과 기타 수상');
assert.deepEqual(extras.both.clubs,[archived.club],'정규시즌과 포스트시즌의 같은 소속 중복 방지');
assert.deepEqual(extras.none,{clubs:[],reserve:0,awards:[]},'빈 기록에서 소속·수상 생성 방지');
await page.screenshot({path:path.join(out,width+'-archived-ps-mvp.png'),fullPage:width<1000});console.log(width+' #952·953 실제PS-only은퇴→생산선수상세동작→보관PS·MVP카드 통과');
await page.evaluate(()=>{closeSheets();const {U,Y}=G._ca,t=team(U);t.indie=false;delete t.champFacY;facInit();for(const k of FACK)G.fac.it[k]=FAC_MAX;G.fac.it.rehab=5;G.fac.bld={};const opts=champGiftOpts(t,Y),i=opts.findIndex(o=>o.l==='훈련 시설 투자');if(i<0)throw Error('시설선택준비실패');const e=evNew('champGift','검수시설포상','승인뒤유상공사중선택',opts,{exp:14,def:1,data:{tid:U,y:Y}});const paid=FACI.rehab.c[6];G.fac.bld.rehab={lv:6,c:paid,done:G.day+100,pm:G.day-1,from:G.day};t.cash-=paid;G._ca.job=JSON.stringify(G.fac.bld.rehab);G._ca.cash=t.cash;G._ca.ev=e.id;G.stops=[];A.openMail(e.mid);render();});
await page.evaluate(()=>workspaceReveal('.ibm-acts'));await page.getByRole('button',{name:'훈련 시설 투자',exact:true}).click();assert.ok(await page.evaluate(()=>{const q=G._ca,e=G.evs.find(x=>x.id===q.ev);return e.done&&JSON.stringify(G.fac.bld.rehab)===q.job&&G.fac.it.rehab===5&&team(q.U).cash===q.cash+2000&&team(q.U).champFacY!==q.Y;}),'실제시설포상버튼은유상공사를유지');await page.screenshot({path:path.join(out,width+'-facility-gift-paid-work.png'),fullPage:width<1000});await page.evaluate(()=>{closeSheets();A.go('club:inv');render();});if(width>1000){await page.evaluate(()=>workspaceReveal('[data-a="invSel"][data-v="fac:rehab"]'));await page.locator('[data-a="invSel"][data-v="fac:rehab"]:visible').click();const card=page.locator('[data-a="invSel"][data-v="fac:rehab"]:visible');assert.match(await card.innerText(),/공사/);assert.match((await card.innerText()).replace(/\s/g,''),/5\/6/);}else{await page.evaluate(()=>workspaceReveal('#fci-rehab'));assert.match(await page.locator('#fci-rehab').innerText(),/공사 중/);assert.match(await page.locator('#fci-rehab').innerText(),/5\/6/);}await page.screenshot({path:path.join(out,width+'-facility-still-building.png'),fullPage:width<1000});console.log(width+' #969 실제소식함시설포상→기존유상공사·납부계약·완공일 보존 통과');
const fit=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,h:innerHeight,sh:document.documentElement.scrollHeight}));assert.ok(fit.sw<=fit.w+2,'가로 넘침 '+JSON.stringify(fit));if(width>1000)assert.ok(fit.sh<=fit.h+2,'PC 전체 스크롤 '+JSON.stringify(fit));assert.deepEqual(errors,[],'브라우저 오류');
}catch(e){await page.screenshot({path:path.join(out,width+'-failed.png'),fullPage:width<1000});throw e;}finally{await ctx.close();}}}finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
