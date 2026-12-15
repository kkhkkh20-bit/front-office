
/* Run on disposable offline leagues. Reuse the real season played in the
   report test and exercise the actual controls, including touch.
   For a split build use SITE=1 node tools/check-savant-staff-talk-1214.cjs site */
const assert=require('node:assert/strict'),path=require('node:path');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const {moreGames}=require('./check-savant-report-1214.cjs');

function prepareRoom(){
  const mgr=G.mgr[G.user],d=depth(G.user);
  // Guarantee staffed and unstaffed cases without changing any performance data.
  const staff=(id,role,skill=5)=>({id,role,skill,age:41,name:'긴 이름 <담당자> & "분석"',since:G.day-120});
  G.analysts=[staff('talk-ana','trk')];
  G.scouts=[staff('talk-scout','pro')];
  for(const role of ['pc','bc','dc']){
    G.coach[G.user][role]={...staff('talk-'+role,role),name:'테스트 코치',sk:65,ab:{pitch:67,def:62,con:60}};
  }
  mgr.rel=90;mgr.ego=30;mgr.sty='data';
  const ps=playersOf(G.user).filter(p=>!hideOvr(p)&&!p.promise&&!rpLive(p)&&!useUnavailable(p));
  const spare=ps.filter(p=>!p.isP&&!isRegular(p)).find(p=>useScore(mgr,useComp(p,useKind(p)).gap)+5>=0);
  if(!spare)throw Error('no eligible reserve for a real playing-time proposal');
  const hitter=ps.find(p=>!p.isP&&pctQual(false,seasonTotal(p,G.year,'1군')));
  const pit=d.sp.find(p=>!useUnavailable(p)&&pctQual(true,seasonTotal(p,G.year,'1군')));
  if(!pit||!hitter)throw Error('no qualified home players');
  // The fixture replaced the scouts. Let the shell expire any old assignments
  // before measuring the report, just as a staff change does in the game.
  render();
  return {spare:spare.id,pit:pit.id,hitter:hitter.id,manager:mgr.id};
}
function layout(){
  const doc=document.documentElement;
  if(doc.scrollWidth>innerWidth+1||doc.scrollHeight>innerHeight+1)throw Error('outer scroll '+doc.scrollWidth+' x '+doc.scrollHeight);
  const elements=document.querySelectorAll('.sv-card,.sv-tools,.sv-actions,.sv-advice,.sv-speaker,.sv-voices,.sv-evidence,.sv-proof,.meet-page,.mt-opts,.mt-players,.mt-brief,.mt-agenda,.mt-lead,.mt-log,.mt-o,.mt-l p');
  for(const e of elements){
    if(!e.getClientRects().length)continue;
    if(e.scrollWidth>e.clientWidth+1)throw Error('wide '+e.className+' '+e.scrollWidth+'/'+e.clientWidth);
    if(e.matches('.sv-advice,.sv-speaker,.sv-proof,.mt-o')&&e.scrollHeight>e.clientHeight+2)throw Error('clipped '+e.className);
  }
  const panel=document.querySelector('.sv-advice');
  if(panel){
    const bottom=panel.getBoundingClientRect().bottom;
    const next=document.querySelector('.sv-guide').getBoundingClientRect().top;
    if(bottom>next+1||[...panel.querySelectorAll('p,button')].some(e=>e.getBoundingClientRect().bottom>bottom+1))throw Error('staff overlays chart');
    if(panel.querySelector('담당자,선수'))throw Error('unescaped name');
  }
  const log=document.querySelector('.mt-log');
  if(log&&log.scrollHeight-log.scrollTop>log.clientHeight+5)throw Error('newest reply not visible');
  if([...document.querySelectorAll('.sv-advice,.meet-page')].some(e=>/NaN|undefined|Infinity/.test(e.textContent)))throw Error('invalid text');
}

function boundaries(id){
  const p=G.players[id],y=G.year,t=G.user,old=G.coach[t],mgr=G.mgr[t],rng=FO_RNG;
  const saved=[G.analysts,G.scouts,G.live,p.prospect],before=JSON.stringify(G);
  const brief=()=>savantReport.forReview(p,y);
  const roles=()=>savantStaff.views([brief()]).map(v=>v.k);
  const expect=(ok,msg)=>{if(!ok)throw Error(msg);};
  try{
    FO_RNG=()=>{throw Error('reading consumed the main RNG');};
    const x=brief();
    expect(roles().includes('coach')&&roles().includes('data')&&roles().includes('mgr'),'occupied jobs');
    for(const k of roles())savantStaff.panel([x],k);
    const standard=savantStaff.pitches({...x,pitch:null},true);
    expect(!standard?.rows.some(m=>m.name),'a missing pitch log cannot generate a pitch name');
    const small={...x,pitch:{...x.pitch,types:{'직구':{swings:2,whiffs:2,n:3}}}};
    expect(!savantStaff.pitches(small,true)?.rows.some(m=>m.name==='직구'),'underpowered pitch type');
    const empty={...x,m:Object.fromEntries(Object.entries(x.m).map(([k,m])=>[k,{...m,pc:null}])),pitch:null};
    expect(!savantStaff.views([empty]).length,'no ranks, no opinion');
    expect(!savantStaff.views([x,empty]).length,'no comparable pair');
    expect(!savantStaff.panel([{...x,p:{...x.p,arch:true}}],'mgr').includes('data-a="svDiscuss"'),'inactive player link');
    expect(!savantReport.forReview(p,simY0()-1),'synthetic season');
    G.live={i:0,upto:0};
    expect(spoilG()&&!brief(),'live spoiler');
    G.live=null;p.prospect=true;
    expect(!brief(),'protected player');
    if(saved[3]===undefined)delete p.prospect;else p.prospect=saved[3];
    G.analysts=[];G.scouts=[{...saved[1][0],role:'am'}];
    G.coach[t]={pc:{...old.pc,jy:y+1},bp:{...old.pc,sisAway:G.day+10}};
    G.mgr[t]={...mgr,interim:true};
    expect(!roles().length,'cannot substitute interim, future, absent, or amateur staff');
    expect(!savantStaff.panel([x],'coach').includes('data-a="svDiscuss"'),'no manager link');
  }finally{
    [G.analysts,G.scouts,G.live]=saved;G.mgr[t]=mgr;G.coach[t]=old;
    if(saved[3]===undefined)delete p.prospect;else p.prospect=saved[3];
    FO_RNG=rng;
  }
  expect(before===JSON.stringify(G),'view changed the save');
}

// Destructive edge cases run last, on the test page that will be discarded.
function refusal(){
  const m=G.mgr[G.user];
  const expect=(ok,msg)=>{if(!ok)throw Error(msg);};
  Object.assign(m,{rel:18,ego:98,disc:82});
  const ps=playersOf(G.user).filter(p=>!hideOvr(p)&&!p.arch&&!p.promise&&!rpLive(p)&&!isRegular(p)&&!useUnavailable(p));
  const p=ps.find(p=>useScore(m,useComp(p,useKind(p)).gap)+5<0);
  expect(p,'no eligible reserve for rejection');
  const fresh=()=>({k:'mgr',mid:m.id,log:[]});
  const pick=M=>managerRoom.act(M,'room:pick:'+p.id);
  const offer=M=>managerRoom.choices(M).some(row=>row[0]==='room:offer');
  const M=fresh();
  const other=ps.find(q=>q!==p);
  expect(other,'no second player');
  const names=[p.name,other.name];
  p.name=other.name='테스트동명이인';
  managerRoom.mentioned(M,'scene',p.name+' 이야기를 하죠.');
  expect(!M.roomNext,'ambiguous name in a daily scene');
  other.name='구분한선수';
  managerRoom.mentioned(M,'scene',p.name+' 이야기를 하죠.');
  expect(M.roomNext===p.id,'lost a named follow-up after a daily scene');
  [p.name,other.name]=names;
  pick(M);
  expect(offer(M),'no discussion before rejection');
  managerRoom.act(M,'room:offer');
  expect(managerRoom.canSend(M,p.id),'proposal unavailable');
  const rel=m.rel,result=mgrUseAsk(p.id,'alt');
  M.use=null;
  expect(!p.promise&&m.rel===rel-1&&result.sys.includes('거절'),'real refusal did not run');
  expect(!offer(M)&&!managerRoom.canSend(M,p.id),'cooldown bypass');
  managerRoom.act(M,'room:follow');
  expect(M.log.at(-1).t.includes(dmd(G.day+7)),'incorrect date after refusal');
  G.useNo[p.id].u=G.day;
  expect(offer(M),'deadline should be inclusive');
  G.useNo[p.id].u=G.day+5;
  G.mgr[G.user]={...m,id:'replacement-manager'};
  expect(!offer(M)&&!managerRoom.canSend(M,p.id),'previous manager still accepts proposals');
  const replacement={k:'mgr',mid:G.mgr[G.user].id,log:[]};
  pick(replacement);
  expect(offer(replacement),'old refusal followed a new manager');
  p.injOut=7;
  expect(!offer(replacement)&&!managerRoom.canSend(replacement,p.id),'injury bypass');
  p.injOut=0;
  p.team=null;
  expect(!offer(replacement)&&!managerRoom.canSend(replacement,p.id),'former player bypass');
}

async function check(app,width){
  const touch=width<700,{page:p,errors}=await app.prepare(width,touch?844:768);
  const game=await p.evaluate(moreGames),team=await p.evaluate(prepareRoom);
  p.setDefaultTimeout(15000);
  const el=(a,v)=>p.locator(`[data-a="${a}"]${v==null?'':'[data-v="'+v+'"]'}`).filter({visible:true}).first();
  const hit=async(a,v)=>{
    const b=el(a,v);
    if(touch)await b.tap();else await b.click();
    // The shell ignores a second click on the next question that shifts
    // into the same spot for 400 ms (also protects the offer button).
    await p.waitForTimeout(a==='meetDo'?450:180);
  };
  const room=k=>hit('meetDo','room:'+k),voice=k=>hit('svVoice',k);
  const last=()=>p.locator('.mt-l.them').last().innerText();
  const box=()=>p.locator('.sv-advice').innerText();
  await hit('ptab','analysis');await hit('svView','report');
  assert.equal(await p.locator('.sv-advice').count(),0);
  await p.evaluate(boundaries,game.id);
  await p.evaluate(()=>{window.roomBefore=JSON.stringify(G);window.roomRng=FO_RNG;FO_RNG=()=>{throw Error('main RNG during a read-only review');};});
  await voice('toggle');await p.evaluate(layout);
  assert.match(await box(),/트래킹 데이터/);
  for(const k of ['scout','mgr','coach']){
    await voice(k);await p.evaluate(layout);
    assert.equal(await el('svVoice',k).getAttribute('aria-pressed'),'true');
  }
  await hit('svTip');
  assert.match(await p.locator('#tipb.on').innerText(),/백분위/);
  await p.keyboard.press('Escape');
  const proof=await p.locator('.sv-proof b').first().innerText();
  await hit('svDiscuss');await p.evaluate(layout);
  assert.ok((await p.locator('.mt-l.me').last().innerText()).includes(proof));
  assert.equal(await p.evaluate(()=>UI.meet.room.id),game.id);
  await hit('meetDo','desk:mode:all');
  assert.equal(await el('meetDo','desk:mode:all').getAttribute('aria-pressed'),'true','flat view not activated after discussion');
  await room('stats');assert.match(await last(),new RegExp(game.y+'년'));
  await room('staff');assert.match(await last(),/백분위/);
  await room('doubt');await p.evaluate(layout);
  if(await el('meetDo','room:rival').count()){
    await room('rival');assert.match(await last(),new RegExp(game.y+'년'));
  }
  assert.equal(await p.evaluate(()=>{FO_RNG=window.roomRng;return window.roomBefore===JSON.stringify(G);}),true,'discussion changed G');
  await hit('meetClose');
  assert.equal(await el('svVoice','coach').getAttribute('aria-pressed'),'true');
  await hit('svMode','years');
  assert.match(await box(),new RegExp(game.y-1+'년'));
  await hit('svDiscuss');await p.evaluate(layout);
  assert.equal(await p.evaluate(()=>UI.meet.room.y),game.y);
  await hit('meetClose');await hit('svMode','players');
  await p.locator('.sv-find input').fill(game.name);await hit('svPlayer',game.other);
  await voice('data');await p.evaluate(layout);
  assert.ok((await box()).includes(game.name));
  await hit('svDiscuss');await p.evaluate(layout);
  assert.equal(await p.evaluate(()=>UI.meet.room.peer),game.other);
  await room('spot:kpp');assert.match(await last(),/탈삼진율/);await p.evaluate(layout);
  await room('spot:bbpp');assert.match(await last(),/볼넷 허용률/);
  assert.equal(await el('meetDo','room:spot:kpp').count(),0);
  if(await p.evaluate(()=>G.players[UI.meet.room.id].team!==G.user)){
    assert.equal(await el('meetDo','room:offer').count(),0);
  }
  await hit('meetClose');await voice('toggle');
  assert.equal(await p.locator('.sv-advice').count(),0);
  await p.evaluate(id=>{closeSheets();A.player(id);A.ptab('analysis');savantReport.switchView(true);},team.hitter);
  await voice('toggle');await voice('coach');assert.match(await box(),/타격코치/);await p.evaluate(layout);
  await p.evaluate(()=>{closeSheets();A.meetOpen('mgr');});
  await hit('meetDo','pitch');
  assert.ok(await el('meetDo','room:choose').count());
  await room('choose');await p.evaluate(layout);
  const choose=async id=>{await p.locator('.mt-players').selectOption(String(id));await p.waitForTimeout(300);};
  await choose(team.pit);await room('role');await p.evaluate(layout);
  assert.match(await last(),/선발|계투/);
  await room('choose');await choose(team.spare);
  const before=await p.evaluate(()=>[G.mgr[G.user].rel,JSON.stringify(G.mgr[G.user].scn),G.players[UI.meet.room.id].mor]);
  await room('try');await room('keep');
  await el('meetDo','room:offer').evaluate(e=>e.scrollIntoView({block:'center'}));
  await room('offer');await p.evaluate(layout);
  assert.match(await p.locator('.mt-brief').innerText(),/7일/);
  assert.equal(await p.locator('.mt-opts').evaluate(e=>e.scrollTop),0,'previous scroll hid delivery conditions');
  await hit('meetDo','uz:back');
  assert.deepEqual(await p.evaluate(()=>[G.mgr[G.user].rel,JSON.stringify(G.mgr[G.user].scn),G.players[UI.meet.room.id].mor]),before);
  assert.equal(await p.evaluate(()=>!!G.players[UI.meet.room.id].promise),false);
  await room('offer');await hit('meetDo','uz:alt');
  const promise=await p.evaluate(()=>{const q=G.players[UI.meet.room.id];return [q.promise?.until-G.day,q.promise?.tid===G.user,JSON.stringify(G.mgr[G.user].scn)];});
  assert.deepEqual(promise,[30,true,before[1]]);
  await room('follow');assert.match(await last(),/25타석/);
  assert.equal(await el('meetDo','room:offer').count(),0);
  await p.evaluate(()=>{
    const p=G.players[UI.meet.room.id];
    const status=()=>JSON.stringify([p.playPromN,p.promise,p.mor,G.mgr[G.user].rel]);
    const old=status();A.meetDo('uz:alt');
    if(status()!==old)throw Error('duplicate actual request');
  });
  await room('exit');await hit('meetDo','talk');await p.evaluate(layout);
  assert.ok(await p.evaluate(()=>!!UI.meet.sc),'original daily scene not available');
  assert.equal(await el('meetDo','room:choose').count(),0);
  await hit('meetClose');await p.evaluate(id=>{A.player(id);A.ptab('analysis');savantReport.switchView(true);},game.id);
  if(!(await p.locator('.sv-advice').count()))await voice('toggle');
  assert.equal(await el('svDiscuss').count(),0,'unfinished manager scene lost');
  await p.evaluate(()=>{closeSheets();A.meetOpen('mgr');});
  assert.ok(await p.evaluate(()=>!!UI.meet.sc),'cannot resume daily scene');
  for(let i=0;i<8&&await p.evaluate(()=>!!UI.meet.sc);i++)await hit('meetDo');
  assert.equal(await p.evaluate(()=>!!UI.meet.sc),false);
  assert.ok(await el('meetDo','room:choose').count());
  // A reporter or a new hire may have no saved photo yet. A preview
  // must not displace the other coaches or choose another face on hire.
  await p.evaluate(()=>{
    for(const extra of [{persona:'mgr'},{persona:'coach'},{persona:'staff',role:'ana'}]){
      const o={team:G.user,pid:'preview-test-'+extra.persona,age:47,...extra};
      const before=JSON.stringify(G),f=face7Idx({...o,portraitReadOnly:true,previewFace:true});
      if(f?.c==null||JSON.stringify(G)!==before)throw Error('preview booked a portrait');
      const assigned=face7Idx(o);
      if(f.c!==assigned.c||f.k!==assigned.k)throw Error('different face on assignment');
    }
  });
  await p.evaluate(refusal);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,'roles + sample/visibility rules, comparisons, manager branches, no save/RNG mutation, acceptance and refusal, manager change, scene resumption, layout');
  await p.close();
}
module.exports={layout};
if(require.main===module)(async()=>{
  const app=await reviewBrowser(process.argv[2]||path.resolve(__dirname,'../index.html'),{site:!!process.env.SITE});
  try{for(const width of (process.env.WIDTHS||'1366,390').split(',').map(Number))await check(app,width);}
  finally{await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
