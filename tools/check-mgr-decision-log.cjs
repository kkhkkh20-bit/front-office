/* 감독의 판단(개선 기획 P0-1): 경기 기록에서 감독의 교체·작전을 뽑아 카드로 그리는지 확인한다.
   실제 경기를 돌려 기록을 만든 뒤, 항목이 우리 구단 감독 것만인지·결과 문구가 붙는지·전광판 안에 자리 잡는지 본다. */
const assert=require('node:assert/strict'),path=require('node:path');const {chromium}=require('playwright');const {startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;const errors=[];
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
  const page=await browser.newPage({viewport:{width:1366,height:768}});page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**',r=>r.fulfill({body:'',contentType:'text/css'}));
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.waitForSelector('[data-a="tsGo"][data-v="mode"]');
  const out=await page.evaluate(()=>{
    DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.day=G.cal.open;for(const t of G.teams)setEntry(t.id);
    const op=G.teams.find(t=>t.id!==G.user).id;const games=[];let rec=null,log=null;
    for(let i=0;i<200&&!rec;i++){G.day++;const home=i%2?G.user:op,away=home===G.user?op:G.user;const g=simGame(G.day,home,away,false);applyGame(G.day,home,away,g,false);const r=gameRecord(G.day,home,away,g,'');
      const L=pgMgrLog(r);if(L.length){rec=r;log=L;games.push(r);}}
    if(!rec)return {ok:false,why:'감독 판단이 남은 경기를 만들지 못함'};
    const card=pgMgrCard(rec), board=pgBoard(rec);
    const host=document.createElement('div');host.innerHTML=card;document.body.appendChild(host);
    const li=[...host.querySelectorAll('.pgb-mgr li')].map(x=>({inn:x.children[0].textContent,t:x.children[1].textContent,res:x.children[2].textContent}));
    const hostB=document.createElement('div');hostB.innerHTML=board;document.body.appendChild(hostB);
    const inBoard=!!hostB.querySelector('.pgb-mgr');
    const names=new Set([...rec.box.h.bat,...rec.box.h.pit,...rec.box.a.bat,...rec.box.a.pit].map(x=>x.n));
    host.remove();hostB.remove();
    const mine=rec.home===G.user?'h':'a',other=mine==='h'?'a':'h';
    const otherNames=new Set([...rec.box[other].bat,...rec.box[other].pit].map(x=>x.n));
    const onlyMine=li.every(x=>!otherNames.has(x.t.replace(/^.*?:\s*/,'').trim()));
    return {ok:true,mine:rec.home===G.user?'home':'away',count:li.length,li,inBoard,cardLen:card.length,onlyMine,names:names.size};});
  assert.equal(out.ok,true,out.why||'실패');
  assert.ok(out.count>0,'항목 없음');
  assert.ok(out.li.every(x=>/이닝|타수/.test(x.res)),'결과 문구 없음 '+JSON.stringify(out.li));
  assert.ok(out.li.every(x=>x.t.length>0),'문장 없음');
  assert.ok(out.inBoard,'전광판 안에 카드가 없음');
  assert.ok(out.onlyMine,'다른 구단 판단이 섞임');
  console.log(`PASS 감독 판단 ${out.count}건 · 결과 문구 · 전광판 포함 · 우리 구단만`);
  if(errors.length)throw new Error('페이지 오류: '+errors.join(' | '));
 }catch(e){console.error('FAIL',e.message);process.exitCode=1;}
 finally{try{await browser?.close();}catch(e){}await server.close();}})();
