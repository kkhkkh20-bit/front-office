/* Repeated saved-world play using real Continue, decisions, result, roster and meeting controls. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,devices}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const out=process.env.PLAY_OUT||'/tmp/front-office-season-review',turns=+(process.env.PLAY_TURNS||180),wanted=(process.env.PLAY_CASES||'phone,tablet,pc').split(',');
(async()=>{fs.mkdirSync(out,{recursive:true});buildSite();const server=await startSiteServer(path.resolve(__dirname,'../site'));let browser;const failures=[],reports=[];
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const [label,device,seed,tid]of [['phone',devices['iPhone 13'],7,6],['tablet',devices['iPad Mini'],21,2],['pc',{viewport:{width:1366,height:768}},3,9]]){if(!wanted.includes(label))continue;const context=await browser.newContext(device),p=await context.newPage(),errors=[],log=[],report={label,seed,tid,advances:0,reads:0,batches:0,decisions:0,administration:[],log};p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.addInitScript(seed=>{let a=seed;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};},seed);
try{
 // The packaged site starts on the lightweight title and loads the game on demand.
 await openSiteGame(p,server.url);
 await p.evaluate(tid=>{DEMO.on=false;newGame(tid);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;for(const id of [...(G.fmarket||[])]){const p=G.players[id];if(p&&!foreignCheck(G.user,p))signForeign(G.user,id);}UI.title=false;A.smkGo('sc');},tid);
async function reveal(selector){await p.evaluate(selector=>workspaceReveal(selector),selector);const summaries=p.locator('details:not([open]):has('+selector+')>summary');while(await summaries.count())await summaries.first().click();}
const tried=new Set();for(let n=0;n<25&&await p.evaluate(()=>G.scouts.length<SCOUT_MAX);n++){const offers=p.locator('[data-a="hireScout"][data-v$=":0.2"]:visible');let next=null;for(let j=0;j<await offers.count();j++){const v=await offers.nth(j).getAttribute('data-v');if(!tried.has(v)){tried.add(v);next=offers.nth(j);break;}}if(!next)break;await next.click();if(await p.locator('#cfm [data-a="cfmOk"]').count())await p.locator('#cfm [data-a="cfmOk"]').click();}
await p.evaluate(()=>A.go('cfg:auth'));await reveal('[data-a="handOff"][data-v="scout"]');if(!await p.evaluate(()=>G.scoutAuto))await p.locator('[data-a="handOff"][data-v="scout"]:visible').click();assert.equal(await p.evaluate(()=>G.scoutAuto),true,'scout delegation enabled by real control');report.scouts=await p.evaluate(()=>({n:G.scouts.length,delegated:G.scoutAuto,status:scoutWorkStatus()}));await p.evaluate(()=>A.stopCfg());await reveal('#stopCard');if(label!=='tablet'){const checks=p.locator('#stopCard input[data-a="stopTg"]');const keys=await checks.evaluateAll(es=>es.map(e=>e.dataset.v));for(const key of keys){const input=p.locator('#stopCard input[data-v="'+key+'"]');if(await input.isChecked())await input.uncheck();}}await p.evaluate(()=>A.go('home'));const initial=await p.evaluate(()=>({day:G.day,year:G.year}));report.start=initial;
async function clearOverlays(){for(let n=0;n<8;n++){if(await p.locator('#cfm [data-a="cfmOk"]:visible').count()){log.push({confirm:await p.locator('#cfm h3').innerText()});await p.locator('#cfm [data-a="cfmOk"]').click();report.decisions++;await p.waitForFunction(()=>!UI.advRun,null,{timeout:120000});continue;}if(await p.locator('.wk-acts [data-a="wkClose"]:visible').count()){const state=await p.evaluate(()=>({games:G.dig?.games?.length||0,from:UI.wkres.from,to:UI.wkres.to}));assert.ok(state.games<=3,'기본 계속은 3경기 이내');log.push({result:state});await p.locator('.wk-acts [data-a="wkClose"]').click();report.batches++;continue;}if(await p.locator('[data-a="annClose"]:visible').count()){await p.locator('[data-a="annClose"]:visible').first().click();continue;}break;}}
async function administrative(){const list=await p.evaluate(()=>{const acts=[];if(G.draft&&!G.draft.done){advanceDraft(false);acts.push('신인 드래프트 자동 지명');}for(const c of G.comp||[])if(c.stage!=='done'){compAuto(c);acts.push('보상 명단 기본안');}if(G.offers?.length&&G.unemp){answerOffer(G.offers[0].id,false);acts.push('야인 제안 거절');}if(G.contract&&!G.contract.done&&G.day>=KD(12,10)){const C=G.contract,reason=confirmContracts();
 if(C.done)acts.push('연봉 계약 완료');
 else if(typeof reason==='string'&&reason.trim())acts.push('연봉 계약 보류 · '+reason);
 else throw Error('계약 확정 뒤 완료 표시와 보류 사유가 모두 없습니다.');
}if(rosterN(G.user)>ROSTER_MAX){trimRoster(G.user,ROSTER_MAX);acts.push('선수단 정원 정리');}if(!G.unemp&&!G.mgr[G.user]){if(!G.mmarket.length)refreshMgrMarket();hireMgr(G.mmarket[0].id,2);acts.push('감독 후임 선임');}if(G.mgr?.[G.user]?.yrs===0){renewMgr(2);acts.push('감독 재계약');}if(acts.length){save();render();}return acts;});report.administration.push(...list);}
async function visitReports(i){
 await p.evaluate(()=>{closeSheets();A.go('roster');});
 const table=p.locator('.roster-list > :is(.tw,.ws-scroll):visible').filter({has:p.locator('tr[data-a="player"] .rtc-name')}).first();
 await table.waitFor();
 await table.hover();await p.mouse.wheel(0,450);await p.waitForTimeout(100);
 // The middle of a tablet row is the potential-star tooltip. Open an actual name
 // below the sticky header and check both the player and the restored scroll position.
 const chosen=await table.evaluate(el=>{
  const body=el.getBoundingClientRect(),header=el.querySelector('thead')?.getBoundingClientRect();
  const top=Math.max(0,body.top,header?.bottom||0),bottom=Math.min(innerHeight,body.bottom);
  for(const cell of el.querySelectorAll('tr[data-a="player"] .rtc-name')){
   const r=cell.getBoundingClientRect();
   if(r.width>0&&r.height>0&&r.top>top+2&&r.bottom<bottom)
    return {id:cell.closest('tr').dataset.v,before:el.scrollTop};
  }
 });
 assert.ok(chosen?.id,label+' 선수 명단에 보이는 이름 없음');
 const name=table.locator('tr[data-a="player"][data-v="'+chosen.id+'"] .rtc-name:visible').first();
 if(device.hasTouch)await name.tap();else await name.click();
 assert.equal(await p.evaluate(()=>UI.sheet),+chosen.id,label+' 선수 이름에서 상세 열기');
 if(await p.locator('[data-a="cardFlip"]').count()){
  await p.locator('[data-a="cardFlip"]').click();assert.ok(await p.locator('.ball-card.back').isVisible());
  await p.locator('[data-a="cardNext"]').click();assert.ok(await p.locator('.collection-data').isVisible());
 }
 await p.keyboard.press('Escape');
 assert.equal(await p.evaluate(()=>UI.sheet),null,'명단으로 복귀');
 const after=await table.evaluate(el=>el.scrollTop);
 assert.ok(Math.abs(after-chosen.before)<3,'실제 명단에서 선수 상세 복귀 위치 '+chosen.before+' → '+after);
 (report.rosterVisits||=[]).push({i,...chosen,after});
for(const route of ['staff:train','club:fin','league:stand','club:inv']){
 await p.evaluate(route=>A.go(route),route);
 const choices=p.locator('#app .ws-pages [data-ws-page]');
 if(await choices.count()>1){
  const select=p.locator('#app select.ws-sel:visible');
  const target=await choices.nth(1).getAttribute('aria-current')==='true'?'0':'1';
  const button=p.locator('#app .ws-pages [data-ws-page="'+target+'"]');
  if(await select.count()){
   await select.selectOption(target);
   assert.equal(await select.inputValue(),target,route+' 표·보고 묶음');
  }else if(device.hasTouch)await button.tap();else await button.click();
  assert.equal(await button.getAttribute('aria-current'),'true',route+' 보고 묶음 변경');
  (report.groupVisits||=[]).push({i,route,target});
 }
 assert.ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2&&document.documentElement.scrollWidth<=innerWidth+2),label+' '+route+' 외부 넘침');
}
await p.evaluate(()=>{A.go('staff:mgr');A.meetOpen('mgr');});const topic=p.locator('[data-a="meetDo"][data-v="plan"]');if(await topic.isVisible()){await topic.click();assert.ok((await p.locator('.mt-log').innerText()).length>20);}await p.keyboard.press('Escape');await p.screenshot({path:path.join(out,label+'-reports-'+i+'.png'),scale:'css'});await p.evaluate(()=>A.go('home'));}
let stalled=0,latest=initial.day;for(let i=0;i<turns;i++){await clearOverlays();await administrative();if(i&&i%35===0)await visitReports(i);const state=await p.evaluate(()=>({day:G.day,year:G.year,period:period(),block:blocker(),over:G.gameOver,need:ibNeedList().length,stops:G.stops.map(m=>[m.kind,m.subj])}));if(state.over){log.push({end:state});break;}if(state.year>initial.year){report.yearReached=state.year;break;}const button=p.locator('button[data-a="adv"][data-v="event"]:visible').first();if(!await button.count()||await button.isDisabled()){throw Error('진행 버튼 비활성: '+JSON.stringify(state));}
await button.click();await p.waitForFunction(()=>!UI.advRun,null,{timeout:120000});await clearOverlays();const after=await p.evaluate(()=>({day:G.day,date:dstr(G.day),year:G.year,need:ibNeedList().length,selected:UI.ibSel,block:blocker()}));if(after.day>state.day){report.advances++;stalled=0;latest=after.day;log.push({turn:i,from:state.day,to:after.day,date:after.date});}else{report.reads++;const action=await p.evaluate(()=>{const m=G.mail.find(m=>m.id===UI.ibSel);if(!m)return null;const active=(m.acts||[]).map((a,index)=>({a,index})).filter(x=>!mailButtonStatus(m,x.a));const event=active.find(x=>x.a.a==='evPick'),iv=active.find(x=>x.a.a==='ivSkip'),no=active.find(x=>x.a.a==='offerNo'),choice=event||iv||no;return {id:m.id,subject:m.subj,oid:m.oid,choice:choice?m.id+':'+choice.index:null,actions:active.map(x=>[x.a.a,x.a.v])};});log.push({turn:i,read:action,date:after.date});if(action?.choice){const a=p.locator('.ibm [data-a="mailAct"][data-v="'+action.choice+'"]');if(await a.isVisible())await a.click();}else if(action?.oid){const no=p.locator('[data-a="offerNo"][data-v="'+action.oid+'"]');if(await no.isVisible())await no.click();}if(++stalled>12)throw Error('같은 날짜 반복: '+JSON.stringify({state,after,action}));}
await p.waitForTimeout(520);if(i%25===0)console.log(label,'반복 플레이',i,after.date,'진행',report.advances,'소식',report.reads);}
await clearOverlays();await visitReports(turns);report.end=await p.evaluate(()=>({day:G.day,date:dstr(G.day),year:G.year,record:G.sea.rec[G.user],lastYear:G.last?.y,lastRank:G.last?.order?.findIndex(t=>t.tid===G.user)+1,lastRecord:G.last?.order?.find(t=>t.tid===G.user),cash:team(G.user).cash,wallet:personalState().cash,scouts:scoutWorkStatus(),messages:ibNeedList().map(m=>m.subj)}));assert.ok(report.advances>=Math.min(10,turns/4));assert.deepEqual(errors,[]);
// Short diagnostic runs may stop before settlement. Full-season jobs can
// require the year boundary explicitly to catch an early end or a stalled save.
if(process.env.PLAY_REQUIRE_YEAR==='1'){
 assert.equal(report.end.year,initial.year+1,'다음 시즌 진입');
 assert.equal(report.end.lastYear,initial.year,'직전 결산 연도');
 assert.equal(report.end.lastRecord?.tid,tid,'결산 구단');
 assert.equal(report.end.lastRecord.w+report.end.lastRecord.l+report.end.lastRecord.t,144,'정규시즌 경기 수');
}
function resumeDetails(){
 const club=G.user, order=G.last?.order, rank=order?.findIndex(r=>r.tid===club);
 const record=r=>r==null?null:[r.w,r.l,r.t];
 return {slot:curSlot(),club,day:G.day,year:G.year,record:record(G.sea.rec[club]),
   lastYear:G.last?.y??null,lastRank:rank>=0?rank+1:null,lastRecord:record(order?.[rank]),
   cash:team(club).cash,wallet:personalState().cash};
}
const beforeContinue=await p.evaluate(resumeDetails);
const saved=await p.evaluate(async()=>{
 const slot=curSlot(),club=G.user,day=G.day;
 if(!await saveCurrentConfirmed())throw Error('playthrough save was not committed');
 return {slot,club,day};
});
assert.equal(saved.day,report.end.day);
await p.reload();
const resume=p.locator('#site-title [data-a="tsCont"]');
await resume.waitFor();
assert.equal(await resume.getAttribute('data-v'),String(saved.slot),'continued slot');
await resume.click();
await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&(!UI.title||UI.slotMsg),null,{timeout:120000});
assert.deepEqual(await p.evaluate(()=>({slot:curSlot(),club:G?.user,day:G?.day})),saved,'플레이 뒤 재접속 저장');
const resumed=await p.evaluate(resumeDetails);
assert.deepEqual(resumed,beforeContinue,'이어하기 후 당해·직전 성적, 구단 현금과 개인 자금');
report.resumed=resumed;
assert.deepEqual(errors,[],'page errors after resuming');
console.log(label,'플레이 완료',JSON.stringify(report.end));}
catch(e){report.failure=e.stack;report.errors=errors;failures.push(label+': '+e.message);await p.screenshot({path:path.join(out,label+'-failure.png'),scale:'css'}).catch(()=>{});const state=await p.evaluate(()=>JSON.stringify(G)).catch(()=>null);if(state)fs.writeFileSync(path.join(out,label+'-failure-save.json'),state);console.log(label,'플레이 실패',e.message);}finally{fs.writeFileSync(path.join(out,label+'-report.json'),JSON.stringify(report,null,2));reports.push(report);await context.close();}}
}finally{await browser?.close();await server.close();}console.log('반복 플레이 보고',JSON.stringify(reports.map(({label,advances,reads,batches,end,failure})=>({label,advances,reads,batches,end,failure:failure?.split('\n')[0]}))));assert.deepEqual(failures,[]);
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
