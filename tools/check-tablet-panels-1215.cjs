// Reproduce the two-column inbox and relationship board, plus a filled player panel.
// bash build.sh && node tools/check-tablet-panels-1215.cjs
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const {measureGaps}=require('./lib/ui-gap-audit.cjs');

async function checkMeter(browser){
  const p=await browser.newPage({viewport:{width:900,height:768}});
  try{
    await p.setContent(`<main class="content"><div class="probe" style="display:grid;grid-template-columns:1fr 1fr">
      <div><div style="display:contents"><div style="display:contents"><section class="card" style="height:640px"></section></div></div>
      <section class="card" style="height:40px"></section></div>
      <section class="card"><p style="height:30px">Only one row</p></section>
    </div></main>`);
    const gaps=(await p.evaluate(measureGaps)).filter(x=>x.container==='probe'&&x.ratio>30);
    assert.deepEqual(gaps.map(x=>x.column),[2],'only the genuinely blank column should fail');
  }finally{await p.close();}
}

async function checkSummary(p,width){
  await p.setViewportSize({width,height:768});
  await p.waitForTimeout(240);
  const result=await p.evaluate(()=>{
    closeSheets();A.go('inbox');
    const saved={mail:G.mail,live:G.live,iv:G.iv},i=G.games.length;
    try{
      G.games.push({day:G.day,gid:'held-game',line:{a:[1],h:[0]}});
      G.live={i,upto:0};
      const msg=(id,subj,from)=>({id,from,subj,day:G.day,kind:'구단',read:false,body:'본문'});
      const only=msg('visible','확인할 제목','홍보팀');
      G.iv={day:G.day,done:false};
      G.mail=[{...msg('held','중계 중 숨길 결과','홍보팀'),sgid:'held-game'},msg('other','다른 보낸이','운영팀'),only,
        ...Array.from({length:7},(_,j)=>msg('decision'+j,'[인터뷰 요청] '+j,'기자'))];
      UI.mf='all';UI.mfFrom=only.from;UI.mfPriority='all';UI.mfUnread=false;
      UI.mailFocus=UI.ibSel=UI.ibOpen=null;
      const get=()=>{
        const root=document.createElement('div');root.innerHTML=inboxView();
        const boxes=root.querySelectorAll('.ibx-dash .ibs-box');
        return {ids:[...root.querySelectorAll('.ibx-dash .ibs-box:last-child [data-a="mailJump"]')].map(x=>x.dataset.v),
          count:boxes[1]?.querySelector('em')?.textContent,entries:boxes[1]?.querySelectorAll('.ibs-li').length,
          held:root.textContent.includes('중계 중 숨길 결과')};
      };
      const before=get();G.live.upto=2;const after=get();
      return {before,after,unread:G.mail.every(m=>!m.read)};
    }finally{Object.assign(G,saved);G.games.length=i;UI.mfFrom=null;}
  });
  assert.equal(result.before.held,false,'result visible before playback ends '+width);
  assert.deepEqual(result.before.ids,['visible'],'recent section follows the sender filter');
  assert.equal(result.before.count,'7건');
  assert.equal(result.before.entries,6);
  assert.deepEqual(result.after.ids,['held','visible']);
  assert(result.after.held&&result.unread);
  console.log('PASS',width,'held result, sender filter, decision count and unread state');
}

async function panels(p,width,height){
  await p.setViewportSize({width,height});
  await p.waitForTimeout(220);
  async function check(selector){
    const node=p.locator(selector);
    await node.waitFor({state:'visible'});
    await p.waitForTimeout(100);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflow '+width);
    const gaps=await p.evaluate(measureGaps);
    assert.deepEqual(gaps.filter(x=>x.ratio>30),[],width+' '+selector);
  }
  await p.evaluate(()=>{
    closeSheets();UI.cfm=null;UI.mailFocus=UI.ibSel=UI.ibOpen=null;
    UI.mf='all';UI.mfFrom=null;UI.mfUnread=false;
    A.go('inbox');
  });
  await check('.ibx-list');
  if(width>=720){
    const dash=p.locator('.ibx-dash');
    assert(await dash.isVisible(),'wide overview '+width);
    assert.equal(await dash.locator('.ibs-box').count(),3);
    assert(await dash.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'inbox overview overflow '+width);
    if(width<1100)assert.match(await dash.innerText(),/소식을 고르세요/);
    const jump=width===1024?dash.locator('[data-a="ibNeedGo"]'):dash.locator('[data-a="mailJump"]').last();
    const id=width===1024?await p.evaluate(()=>String(ibNeedList()[0].id)):await jump.getAttribute('data-v');
    await jump.tap();
    await p.waitForFunction(v=>String(UI.ibSel)===v&&document.querySelector('.ibx-read .ibm'),id);
  }else assert.equal(await p.locator('.ibx-dash').count(),0);
  await p.evaluate(()=>{closeSheets();A.secgo('club|owner|itab|mg_club_owner:rel');});
  await check('.rel-text.ws-own');
  const groups=p.locator('.rel-text>.rt-g');
  assert.equal(await groups.count(),6);
  for(const el of await groups.all()){
    const rows=el.locator('tbody tr');
    assert.equal(await rows.count(),Number(await el.locator('h3 em').innerText()));
    const last=rows.last();
    // A late redraw can replace the table between async scroll and hit test.
    // Scroll and inspect the same attached row in one browser task.
    assert(await last.evaluate(tr=>{
      tr.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
      const r=tr.getBoundingClientRect(),a=tr.closest('.rt-sc'),board=tr.closest('.rel-text');
      const x=r.x+r.width/2,y=r.y+r.height/2;
      return tr.contains(document.elementFromPoint(x,y))&&a.scrollWidth<=a.clientWidth+1&&board.scrollWidth<=board.clientWidth+1;
    }),'last person reachable '+width+' '+await el.locator('h3').innerText());
  }
  await p.evaluate(()=>{
    A.go('home');A.player(playersOf(G.user).find(p=>!p.isP&&!p.prospect).id);A.ptab('abil');
  });
  await check('.pf-overview.pf-board');
  console.log('PASS',width,height,'inbox, six groups, player');
}

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let b;
  try{
    b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    await checkMeter(b);
    console.log('PASS filled and blank columns');
    const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true}),errors=[];
    await p.route('https://**/*',r=>r.abort());
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(server.url,{timeout:120000});
    await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
    await p.evaluate(()=>{
      FO_RNG=seededRand('ui-gaps-1212');DEMO.on=false;newGame(1);fdStart();fdAdvance(false);
      while(G.fd&&!G.fd.done)fdAdvance(true);
      hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;
      G.day=G.cal.open+35;UI.title=false;G.stops=[];
    });
    for(const w of [1366,1024])await checkSummary(p,w);
    for(const [w,h] of [[1024,768],[1099,768],[768,1024],[720,768],[600,768],[554,768],[390,844],[1366,768]])await panels(p,w,h);
    assert.deepEqual(errors,[]);
  }finally{await b?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
