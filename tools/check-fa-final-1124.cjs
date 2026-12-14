/* Real final-market reports, calendar guards and contractual choices. */
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');const built=build({write:false});
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const results=new Function('assert',built.engine+String.raw`
DEMO.on=false;withRng(407396,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;G.day=KD(11,20);G.rolled=G.year;G.last={y:G.year,order:[]};for(const t of G.teams)t.cash=100000;legTrack();const saved=JSON.stringify(G),tests=[],fixtures={};
const reset=()=>{G=JSON.parse(saved);worldReset();};const pure=f=>{const old=FO_RNG;FO_RNG=()=>{throw Error('read consumed shared RNG');};try{return f();}finally{FO_RNG=old;}};
const prepare=()=>{const p=newPlayer({age:28,isP:true,base:68,pot:72});p.team=null;p.foreign=null;p.faFrom=G.teams.find(t=>t.id!==G.user).id;p.faGrade='C';p.faPrevSal=100;p.ask={annual:600,years:4};p.ask0=600;p.mil={done:true};p.svc=9;p.agId=agInit().find(a=>a.act!==false).id;const ag=agentOf(p);agRels(ag)[G.user]=30;G.fa={pool:[p.id],offers:{[p.id]:{annual:600,years:4}},ai:{[p.id]:{[p.faFrom]:{annual:1100,years:4}}},results:[],outN:{},cap:3,y0:G.year,open:true,closed:false,openDay:G.day-14,neg:{[p.id]:{mood:50,log:[],closed:false}},mk:{[p.id]:{round:0,need:1,next:G.day,done:false}}};return p;};
const test=(name,f)=>{reset();withRng(rngHash('fa-final-test',name),f);tests.push({name,pass:true});console.log('PASS '+name);};
test('last report holds the actual market before either club signs, with explicit replies',()=>{const p=prepare(),m=G.fa.mk[p.id];fixtures.before={game:JSON.stringify(G),id:p.id};withRng(396,()=>agShopTick(p,m,G.fa.ai[p.id],G.day));assert.equal(m.round,1);assert.equal(m.done,false);assert.ok(faFinalRecord(p.id));assert.equal(p.team,null);assert.ok(G.mail.some(x=>JSON.stringify(x).includes('faFinalKeep')));fixtures.pending={game:JSON.stringify(G),id:p.id};});
test('raw processDay and close cannot cross an unanswered final report; blocker is pure',()=>{const p=prepare(),m=G.fa.mk[p.id];pure(()=>faFinalArm(p,m,G.day));const state=JSON.stringify(G),d=G.day;assert.match(pure(()=>blocker()),/최종 입찰/);for(let i=0;i<3;i++)pure(()=>processDay());pure(()=>faClose());pure(()=>faDay(G.day+1));assert.equal(G.day,d);assert.ok(JSON.stringify(G)===state,'blocked progression changed state');});
test('keeping an offer releases the guard but does not falsely promise a win',()=>{const p=prepare(),m=G.fa.mk[p.id];faFinalArm(p,m,G.day);const msg=pure(()=>faFinalAnswer(p.id,'keep'));assert.match(msg,/비교해 결정/);assert.equal(faDecisionBlock(),'');assert.equal(m.final.state,'keep');assert.equal(m.done,true);assert.ok(G.fa.offers[p.id]);assert.equal(p.team,null);assert.match(pure(()=>faFinalAnswer(p.id,'drop')),/이미 답/);});
test('withdrawal removes only this bid and releases a closed last round',()=>{const p=prepare(),m=G.fa.mk[p.id];faFinalArm(p,m,G.day);const before=team(G.user).cash;m.ll={tid:G.user,annual:1500,years:4,until:G.day+2};G.fa.neg[p.id].closed=true;assert.match(faFinalAnswer(p.id,'keep'),/결렬/);assert.equal(m.final.state,'pending');assert.match(pure(()=>faFinalAnswer(p.id,'drop')),/포기/);assert.equal(G.fa.offers[p.id],undefined);assert.equal(m.ll,undefined);assert.equal(faDecisionBlock(),'');assert.equal(team(G.user).cash,before);});
test('keeping a rejected bid is an explicit informed choice and never a promise to sign',()=>{const p=prepare(),m=G.fa.mk[p.id];faFinalArm(p,m,G.day);G.fa.offers[p.id].rej=true;const r=faFinalAnswer(p.id,'keep');assert.match(r,/거절한 조건/);assert.match(r,/보장하지/);assert.equal(m.final.state,'keep');assert.ok(G.fa.offers[p.id].rej);assert.equal(p.team,null);});
test('a confirmed bid settles against the latest reported prices without an unseen later increase',()=>{const p=prepare(),m=G.fa.mk[p.id];faFinalArm(p,m,G.day);G.fa.offers[p.id]={annual:2500,years:4};const worth=faWorth;try{faWorth=()=>1100;assert.match(pure(()=>faFinalAnswer(p.id,'keep')),/최종 입찰/);}finally{faWorth=worth;}G.fa.ai[p.id][p.faFrom].annual=5800;withRng(1124396,()=>faFinalSettle(p,G.day+1));assert.equal(p.team,G.user);assert.equal(p.sal,2500);assert.equal(m.final.state,'settled');});
test('a valid last-look invitation cannot be skipped and can still sign immediately',()=>{const p=prepare(),m=G.fa.mk[p.id];m.ll={tid:G.user,annual:1100,years:4,until:G.day+2};fixtures.ll={game:JSON.stringify(G),id:p.id};const d=G.day;assert.match(pure(()=>faDecisionBlock()),/마지막 계약/);pure(()=>processDay());assert.equal(G.day,d);const msg=withRng(407,()=>agLastLook(p.id));assert.match(msg,/계약했습니다/);assert.equal(p.team,G.user);assert.equal(faDecisionBlock(),'');});
test('closed/expired/previous-club invitations retain specific failure reasons and never get force-signed',()=>{const p=prepare(),m=G.fa.mk[p.id];m.ll={tid:G.user,annual:1100,years:4,until:G.day+2};G.fa.neg[p.id].closed=true;assert.match(pure(()=>agLastLook(p.id)),/이미 결렬/);assert.equal(faDecisionBlock(),'');assert.equal(p.team,null);G.fa.neg[p.id].closed=false;m.ll.until=G.day-1;assert.match(pure(()=>agLastLook(p.id)),/기한/);m.ll.until=G.day+1;m.ll.tid=p.faFrom;assert.match(pure(()=>agLastLook(p.id)),/이전 구단/);});
test('pending reply survives real save migration, and does not bind a new employer or an unemployed GM',()=>{const p=prepare();faFinalArm(p,G.fa.mk[p.id],G.day);const id=p.id;G=JSON.parse(JSON.stringify(G));worldReset();migrateDraft();assert.ok(faFinalRecord(id));const snap=JSON.stringify(G);pure(()=>faFinalBlock());assert.equal(JSON.stringify(G),snap);G.unemp=true;assert.equal(faDecisionBlock(),'');G.unemp=false;G.user=p.faFrom;assert.equal(faDecisionBlock(),'');});
test('no automatic decision is created for unrelated AI bids or while building the historical world',()=>{const p=prepare(),m=G.fa.mk[p.id];delete G.fa.offers[p.id];assert.equal(pure(()=>faFinalArm(p,m,G.day)),false);G.fa.offers[p.id]={annual:600,years:4};const w=WORLD_BUILD;try{WORLD_BUILD=1;assert.equal(pure(()=>faFinalArm(p,m,G.day)),false);assert.equal(faDecisionBlock(),'');}finally{WORLD_BUILD=w;}assert.equal(m.final,undefined);});
test('a real user raise earns a budgeted rival counter-report and another reply before either club signs',()=>{const p=prepare(),m=G.fa.mk[p.id];G.fa.ai[p.id][p.faFrom].annual=800;faFinalArm(p,m,G.day);const raise=()=>{const rv=faBestOf(p,Object.entries(G.fa.ai[p.id]).map(([tid,o])=>({tid:+tid,...o}))),unit=faScore(p,{tid:G.user,annual:1,years:4});return {annual:Math.ceil(Math.max(G.fa.offers[p.id].annual*1.10,faScore(p,rv)/unit*1.08)/5)*5,years:4};};const worth=faWorth;try{faWorth=()=>1500;faNegotiate(p.id,raise());assert.equal(p.team,null);assert.match(pure(()=>faFinalAnswer(p.id,'keep')),/추가 입찰/);assert.equal(m.final.turn,1);assert.equal(m.final.state,'pending');const stale=JSON.stringify(G);assert.match(pure(()=>faFinalAnswer(p.id,'keep',0)),/최신 추가 입찰 보고/);assert.equal(JSON.stringify(G),stale);assert.equal(m.done,false);assert.ok(faScore(p,{tid:p.faFrom,...G.fa.ai[p.id][p.faFrom]})>faScore(p,{tid:G.user,...G.fa.offers[p.id]}));assert.ok(G.fa.ai[p.id][p.faFrom].annual<=1500);assert.ok(G.mail.some(x=>/경쟁 구단 추가 입찰 1/.test(x.subj)));const day=G.day;pure(()=>processDay());pure(()=>faClose());assert.equal(G.day,day);assert.equal(p.team,null);fixtures.counter={game:JSON.stringify(G),id:p.id};faNegotiate(p.id,raise());assert.equal(p.team,null);assert.match(pure(()=>faFinalAnswer(p.id,'keep')),/추가 입찰/);assert.equal(m.final.turn,2);assert.ok(faScore(p,{tid:p.faFrom,...G.fa.ai[p.id][p.faFrom]})>faScore(p,{tid:G.user,...G.fa.offers[p.id]}));assert.equal(p.team,null);const price=G.fa.ai[p.id][p.faFrom].annual;assert.match(pure(()=>faFinalAnswer(p.id,'keep')),/최종 입찰/);assert.equal(m.final.turn,2);assert.equal(m.final.state,'keep');assert.equal(G.fa.ai[p.id][p.faFrom].annual,price);}finally{faWorth=worth;}});
test('a rival cannot exceed its valuation or cap, and unchanged bids never create duplicate counter rounds',()=>{const p=prepare(),m=G.fa.mk[p.id];G.fa.ai[p.id][p.faFrom].annual=800;faFinalArm(p,m,G.day);const worth=faWorth;try{faWorth=()=>903;G.fa.offers[p.id]={annual:2500,years:4};assert.match(pure(()=>faFinalAnswer(p.id,'keep')),/최종 입찰/);assert.equal(m.final.turn,0);assert.ok(G.fa.ai[p.id][p.faFrom].annual<=903);assert.equal(m.final.state,'keep');}finally{faWorth=worth;}faFinalReopen(p.id);assert.match(pure(()=>faFinalAnswer(p.id,'keep')),/최종 입찰/);assert.equal(m.final.turn,0);});
test('counter-report prices and the right to raise or withdraw survive saving and deadline-day closure',()=>{G=JSON.parse(fixtures.counter.game);worldReset();const id=fixtures.counter.id,p=G.players[id];G.day=faDL();assert.equal(faFinalRecord(id).q.turn,1);const raw=JSON.stringify(G);pure(()=>faClose());assert.equal(JSON.stringify(G),raw);assert.match(pure(()=>faFinalAnswer(id,'drop')),/포기/);assert.equal(faDecisionBlock(),'');assert.equal(G.fa.offers[id],undefined);assert.equal(p.team,null);});
test('a rival scores the entire offered contract and cannot raise past its cap even after a valid user bid',()=>{const p=prepare(),m=G.fa.mk[p.id];G.fa.ai[p.id][p.faFrom]={annual:800,years:2};faFinalArm(p,m,G.day);const worth=faWorth,cap=faAiCapOk;try{faWorth=()=>5000;const rv={tid:p.faFrom,...G.fa.ai[p.id][p.faFrom]},unit=faScore(p,{tid:G.user,annual:1,years:6});G.fa.offers[p.id]={annual:Math.ceil(Math.max(650,faScore(p,rv)/unit*1.10)/5)*5,years:6};assert.match(pure(()=>faFinalAnswer(p.id,'keep')),/추가 입찰/);assert.ok(faScore(p,{tid:p.faFrom,...G.fa.ai[p.id][p.faFrom]})>faScore(p,{tid:G.user,...G.fa.offers[p.id]}));}finally{faWorth=worth;faAiCapOk=cap;}reset();const p2=prepare(),m2=G.fa.mk[p2.id];G.fa.ai[p2.id][p2.faFrom].annual=800;faFinalArm(p2,m2,G.day);try{faWorth=()=>5000;faAiCapOk=(tid,p,o)=>tid===p2.faFrom?o.annual<=800:cap(tid,p,o);G.fa.offers[p2.id]={annual:1200,years:4};assert.match(pure(()=>faFinalAnswer(p2.id,'keep')),/최종 입찰/);assert.equal(G.fa.ai[p2.id][p2.faFrom].annual,800);assert.equal(m2.final.turn,0);}finally{faWorth=worth;faAiCapOk=cap;}});
test('old saves whose final report is already complete still wait purely for a real user reply',()=>{const p=prepare(),m=G.fa.mk[p.id];m.round=m.need;m.done=true;const raw=JSON.stringify(G),d=G.day;assert.ok(pure(()=>faFinalRecord(p.id)).legacy);assert.match(pure(()=>faDecisionBlock()),/최종 입찰/);pure(()=>processDay());pure(()=>faClose());assert.equal(G.day,d);assert.equal(JSON.stringify(G),raw);assert.match(pure(()=>faFinalAnswer(p.id,'keep',0)),/최종 입찰/);assert.equal(m.final.state,'keep');assert.equal(faDecisionBlock(),'');});
test('a new proposal after an old final report also records the prior bid before asking for rival replies',()=>{const p=prepare(),m=G.fa.mk[p.id];m.round=m.need;m.done=true;faNegotiate(p.id,{annual:1400,years:4});assert.ok(m.final);assert.equal(m.final.bid.annual,600);assert.equal(m.final.state,'pending');assert.equal(p.team,null);assert.match(pure(()=>faDecisionBlock()),/최종 입찰/);});
test('ordinary withdrawal and accepting revised agent terms cannot leave or skip an old final decision',()=>{G=JSON.parse(fixtures.counter.game);worldReset();const id=fixtures.counter.id,p=G.players[id],m=G.fa.mk[id];assert.match(pure(()=>faFinalWithdraw(id)),/포기/);assert.equal(m.final.state,'drop');assert.equal(faDecisionBlock(),'');G.fa.neg[id].counter={annual:1400,years:4};faAcceptCounter(id);assert.equal(p.team,null);assert.equal(m.final.state,'pending');assert.equal(G.fa.offers[id].annual,1400);assert.match(pure(()=>faDecisionBlock()),/최종 입찰/);});
return {tests,fixtures};`)(assert);
async function finalPanel(page,id){
  const panel=page.locator('.fa-final-decision');
  assert.equal(await panel.count(),1,'one final decision per FA room');
  assert.equal(await page.locator('.faroom>.fa-final-decision').count(),1,'the decision stays above the terms');
  for(const action of ['faFinalKeep','faFinalDrop']){
    const control=panel.locator('[data-a="'+action+'"]');
    assert.equal(await control.count(),1);
    assert.equal((await control.getAttribute('data-v')).split(':')[0],String(id));
  }
  const standalone=await page.evaluate(id=>{
    const el=document.createElement('div');
    el.innerHTML=negBody('fa',G.players[id]);
    return el.querySelectorAll('.fa-final-decision').length;
  },id);
  assert.equal(standalone,1,'standalone negotiation still has the final reply');
  return panel;
}
async function openRoom(page,f){
  await page.evaluate(f=>{
    G=JSON.parse(f.game);worldReset();uiSaveSync();DEMO.on=false;
    UI.title=false;UI.trimHidden=true;UI.workspacePages={};UI.ngt=null;
    closeSheets();A.faOpen(String(f.id));
  },f);
}
async function visibleReply(panel){
  // Check the actual hit target after scrolling the negotiation room. Playwright
  // would otherwise scroll the button back into view before clicking it.
  const ok=await panel.evaluate(async box=>{
    const scroller=box.closest('.tf-scroll, .ws-stack');
    if(!scroller||scroller.scrollHeight<=scroller.clientHeight)return false;
    const r=scroller.getBoundingClientRect();
    const top=box.getBoundingClientRect().top-r.top;
    scroller.scrollTop+=top+160;
    await new Promise(requestAnimationFrame);
    const b=box.getBoundingClientRect();
    return Math.abs(b.top-r.top)<=2&&b.bottom<r.bottom&&
      [...box.querySelectorAll('button')].every(button=>{
        const t=button.getBoundingClientRect();
        return button.contains(document.elementFromPoint(t.left+t.width/2,t.top+t.height/2));
      });
  });
  assert.ok(ok,'final actions remain reachable while the terms scroll');
}
async function browser(){
  const split=process.env.FA_FINAL_SITE;
  const dir=split?null:fs.mkdtempSync(path.join(os.tmpdir(),'fa-final-'));
  let server,browser;
  try{
    if(split)server=await startSiteServer(path.resolve(split));
    else{
      const file=path.join(dir,'index.html');
      fs.writeFileSync(file,built.html);
      server=await startHtmlServer(file);
    }
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    for(const [width,height] of [[1366,900],[390,844],[320,568],[568,320]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700}),page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      // The standalone build loads all assets in one document. Give startup its own budget.
      page.setDefaultTimeout(90000);
      if(split)await openSiteGame(page,server.url);
      else{
        await page.goto(server.url);
        await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
      }
      page.setDefaultTimeout(10000);
      const {pending,counter,ll}=results.fixtures;
      await openRoom(page,pending);
      const panel=await finalPanel(page,pending.id);
      assert.ok(await panel.isVisible());assert.match(await panel.innerText(),/답하기 전/);
      assert.equal(await page.evaluate(()=>G.players[+UI.faSel].team),null);
      await panel.locator('[data-a=faFinalKeep]').click();
      assert.equal(await page.evaluate(()=>faDecisionBlock()),'');
      assert.equal(await page.locator('.fa-final-decision').count(),0);
      await openRoom(page,counter);
      const raised=await finalPanel(page,counter.id),text=await raised.innerText();
      assert.match(text,/추가 입찰 1/);assert.match(text,/경쟁 구단도 다시 제안/);
      const prices=await page.evaluate(id=>G.fa.mk[id].final.bids.map(b=>tshort(b.tid)+' '+b.years+'년 연 '+money(b.annual)),counter.id);
      assert.ok(prices.length&&prices.every(price=>text.includes(price)),'visible club, term and annual salary from the counter-report');
      if(height>700)await visibleReply(raised);
      assert.equal(await page.evaluate(()=>G.players[+UI.faSel].team),null);
      await raised.locator('[data-a=faFinalDrop]').click();assert.equal(await page.evaluate(()=>faDecisionBlock()),'');
      assert.equal(await page.evaluate(()=>G.players[+UI.faSel].team),null);
      await openRoom(page,ll);
      const last=page.locator('.faroom>.fa-final-decision');
      assert.equal(await page.locator('[data-a=faLL]').count(),1);
      assert.equal(await last.locator('[data-a=faLL]').isEnabled(),true);
      assert.equal(await last.locator('[data-a=faFinalKeep]').count(),0);
      assert.match(await last.innerText(),/라스트 룩 맞추기.*4년 연 11억/);
      assert.doesNotMatch(await last.innerText(),/다시 제안/);
      assert.match(await page.evaluate(()=>faDecisionBlock()),/마지막 계약/);
      const variants=await page.evaluate(id=>{
        const p=G.players[id],panel=document.createElement('div'),market=G.fa.mk[id],original=market.ll;
        const controls=()=>{
          panel.innerHTML=faFinalControls(p);
          return [...panel.querySelectorAll('button')].map(b=>b.dataset.a).sort();
        };
        try{
          market.ll={...original,tid:null};const legacy=controls();
          market.ll={...original,tid:p.faFrom};const other=controls();
          market.ll={...original,until:G.day-1};const expired=controls();
          market.ll=original;faFinalArm(p,market,G.day);const combined=controls();
          return {legacy,other,expired,combined};
        }finally{market.ll=original;delete market.final;}
      },ll.id);
      assert.deepEqual(variants,{legacy:['faLL'],other:[],expired:[],combined:['faFinalDrop','faFinalKeep','faLL']});
      await last.locator('[data-a=faLLDrop]').click();
      assert.equal(await page.evaluate(()=>faDecisionBlock()),'');
      assert.equal(await page.evaluate(id=>G.players[id].team,ll.id),null);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
      assert.deepEqual(errors,[]);results.tests.push({name:'native final reply '+width,pass:true});
      console.log('PASS browser '+width);await context.close();
    }
  }finally{await browser?.close();await server?.close();if(dir)fs.rmSync(dir,{recursive:true,force:true});}
}
(async()=>{if(process.argv.includes('--world')){const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex'),run=source=>new Function('hash',source+String.raw`;DEMO.on=false;let calls=0;const random=FrontOfficeCore.createSeededRandom(4071124);FO_RNG=()=>{calls++;return random();};buildWorld();claimTeam(6);hireMgr(G.mmarket[0].id,3);const s=JSON.parse(JSON.stringify(G));delete s.amBootMs;return {calls,hash:hash(s)};`)(hash);const old=run(fs.readFileSync(process.env.FA_BASELINE||'/dev/shm/front-feedback-1124-evidence/baseline-e477-engine.js','utf8')),now=run(built.engine);assert.deepEqual(now,old);console.log('PASS normal initial world and shared RNG identical '+JSON.stringify(now));}if(!process.argv.includes('--rules-only'))await browser();console.log(JSON.stringify({passed:results.tests.length,total:results.tests.length}));})().catch(e=>{console.error(e.stack);process.exitCode=1;});
