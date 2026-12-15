const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),file='src/engine/market/16_trade.js',revision='a83db607',baseline=process.argv.includes('--baseline');
const r=cp.spawnSync('git',['show',revision+':'+file],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});assert.ok(r.stdout&&r.stdout.startsWith('/*'),'baseline source unavailable');const old=r.stdout,current=fs.readFileSync(path.join(root,file),'utf8');
let engine=require('./build.cjs').build({root,write:false}).engine;if(baseline){assert.equal(engine.split(current).length,2);engine=engine.replace(current,()=>old);}
/* 비교 기준(oldEvalTrade): 급매 예외(tradeUrgent)만 끈 지금 evalTrade. a83db607 원본을 그대로 쓰면 그 뒤 의도한 트레이드 규칙 변경(공략 방지·독주 견제·상한 세금·하드 모드 등 11-11~11-17)까지 '회귀'로 잡혀 급매 기능 자체를 가려낼 수 없다. --baseline(재현)은 원본 그대로 */
const evalOnly=(src,name)=>{const n=require('acorn').parse(src,{ecmaVersion:2022}).body.find(n=>n.type==='FunctionDeclaration'&&n.id.name===name);assert.ok(n,'reference function '+name);return src.slice(n.start,n.end);};
const oldEval=baseline?old.slice(old.indexOf('function evalTrade('),old.indexOf('function proposeTrade(')).replace('function evalTrade(','function oldEvalTrade('):evalOnly(current,'evalTrade0').replace(/tradeUrgent\(/g,'(()=>false)(').replace(/\bevalTrade0\b/g,'oldEvalTrade0')+'\n'+evalOnly(current,'evalTrade').replace(/\bevalTrade0\b/g,'oldEvalTrade0').replace('function evalTrade(','function oldEvalTrade(');

let seed=7;const orig=Math.random;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
try{new Function('assert','mode','hash',engine+'\n'+oldEval+String.raw`
DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.day=dnum(G.year,6,15);G.trades=[];G.gmc={};G.ps=null;G.makeup=[];G.cal.sched[G.day]=[[G.user,1]];G.cal.sched[G.day+1]=[[G.user,1]];worldReset();
const base=JSON.stringify(G),results=[],measurements={};const reset=()=>{G=JSON.parse(base);worldReset();};
const test=(name,fn)=>{reset();try{fn();results.push({name,pass:true});console.log('PASS '+name);}catch(e){results.push({name,pass:false,error:e.message});console.log('FAIL '+name+': '+e.message);}};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b),target=()=>{ const L=domestic(0).filter(p=>!p.ys&&healthy(p)).sort((a,b)=>ovr(b)-ovr(a)); /* 현금만으로 살 수 있는(급매 기준 25억 이하) 가장 좋은 선수: 세계 생성이 바뀌어 최고 선수 값이 현금 한도 30억을 넘는 일이 생겼다(11-11) */
  for(const p of L){ const k={l:p.aiListed,u:p.aiUrg,d:p.aiLd}; list(p); let c=Infinity; try{ const e=evalTrade(0,[],[p.id],0); c=cashFor(team(0),e.outV+e.need); }catch(x){} p.aiListed=k.l; p.aiUrg=k.u; p.aiLd=k.d; if(k.l===undefined)delete p.aiListed; if(k.u===undefined)delete p.aiUrg; if(k.d===undefined)delete p.aiLd; if(c>0&&c<=2500)return p; } return L[0]; };
/* 현금은 내주는 값의 22%까지만 메운다(CASH_SHARE, 공략 방지 11-14): 현금만으로는 선수를 못 사니, 우리 선수 한 명에 현금을 얹어 맞춘다 */
const pay=p=>{for(const q of domestic(G.user).filter(x=>!x.ys&&healthy(x)&&!faLock(x)).sort((a,b)=>ovr(a)-ovr(b))){const e=evalTrade(0,[q.id],[p.id],0),gap=e.need-e.gain;if(!(gap>0))continue;const cash=cashFor(team(0),gap)+20;if(cash<=3000&&evalTrade(0,[q.id],[p.id],cash).ok)return {give:[q.id],cash};}assert.fail('준비 실패: 선수+현금 조합 없음');};
const list=(p,urgent=true)=>{p.aiListed=true;p.aiUrg=urgent;p.aiLd=G.day;return p;};
const hist=()=>{G.trades=[{y:G.year,d:G.day-2,with:0,me:G.user},{y:G.year,d:G.day-1,with:0,me:G.user}];};
const quote=(p,fn=evalTrade,pk,cash=0)=>{const e=fn(0,[],[p.id],cash,pk);return {outV:e.outV,need:e.need,required:e.outV+e.need,ok:e.ok};};
test('same-player normal/listed/urgent paired values and real existing counteracted discount',()=>{const p=target(),rows={id:p.id,name:p.name,age:p.age,sal:p.sal,ovr:ovr(p),unlisted:quote(p,oldEvalTrade)};list(p,false);rows.listed=quote(p,oldEvalTrade);p.aiUrg=true;rows.urgent=quote(p,oldEvalTrade);hist();rows.repeatedOld=quote(p,oldEvalTrade);negTurn(0).ask={[p.id]:{m:.25,until:G.day+7}};rows.anchoredOld=quote(p,oldEvalTrade);rows.fixed=quote(p);measurements.paired=rows;assert.ok(rows.urgent.required<rows.listed.required&&rows.listed.required<rows.unlisted.required);/* 일반 매물도 반복 할증을 면제하는 11-18 규칙 뒤에는 예전 '급매가 일반 매물보다 비쌈'이 항상 성립하지 않는다. 거절 앵커 자체의 25% 가산을 정확히 검사한다. */close(rows.anchoredOld.required-rows.repeatedOld.required,rows.repeatedOld.outV*.25);assert.ok(rows.fixed.required<rows.anchoredOld.required);});
test('active urgent price remains the same after two prior same-club trades and rejection anchor',()=>{const p=list(target()),a=quote(p);hist();negTurn(0).ask={[p.id]:{m:.25,until:G.day+7}};close(quote(p).required,a.required);});
test('ordinary listing and nonlisted outputs exactly preserve previous evaluation',()=>{const p=target();hist();negTurn(0).ask={[p.id]:{m:.25,until:G.day+7}};for(const listed of [false,true]){p.aiListed=listed;p.aiUrg=false;assert.deepEqual(quote(p),quote(p,oldEvalTrade));}});
test('general low-value and cash-only valuation retains original minimum cumulative premium',()=>{hist();for(const cash of [0,-100,100])assert.deepEqual(evalTrade(0,[],[],cash),oldEvalTrade(0,[],[],cash));});
test('expired/future/missing-date/wrong-team/copied/withdrawn listings never get active urgent exemption',()=>{const p=list(target());if(typeof tradeUrgent!=='function')throw Error('missing active urgent predicate');assert.ok(tradeUrgent(0,p));for(const age of [43,-1]){p.aiLd=G.day-age;assert.equal(tradeUrgent(0,p),false);hist();assert.deepEqual(quote(p),quote(p,oldEvalTrade));}delete p.aiLd;assert.equal(tradeUrgent(0,p),false);p.aiLd=G.day;assert.equal(tradeUrgent(1,p),false);assert.equal(tradeUrgent(0,{...p}),false);p.aiListed=false;assert.equal(tradeUrgent(0,p),false);});
test('42-day listing is active and 43-day stale flag receives no new exemption',()=>{const p=list(target());p.aiLd=G.day-42;const a=quote(p);hist();close(quote(p).required,a.required);p.aiLd=G.day-43;assert.deepEqual(quote(p),quote(p,oldEvalTrade));});
test('normal-to-urgent hides existing anchor without deleting it and downgrade restores it',()=>{const p=list(target(),false),nt=negTurn(0);nt.ask={[p.id]:{m:.2,until:G.day+7}};hist();const before=quote(p);p.aiUrg=true;const u=quote(p);close(u.required,quote(p,()=>{const save=G.trades,ask=nt.ask;G.trades=[];nt.ask={};try{return evalTrade(0,[],[p.id],0);}finally{G.trades=save;nt.ask=ask;}}).required);assert.equal(nt.ask[p.id].m,.2);p.aiUrg=false;assert.deepEqual(quote(p),before);});
// A listed player's discount can place the initial counteroffer below
// the 3% minimum for the other assets. Check the gross surcharge here,
// then check the exact change in the quote above the minimum as well.
const repeatPremium=(fresh,repeated,regular,hard)=>{
  assert.equal(repeated.parts.bench,false);
  const expected=Math.max(1.5,regular)*.62;
  close(fresh.parts.repV,0);
  close(repeated.parts.rep,.62);
  close(repeated.parts.repV,expected);
  const change=repeated.need-fresh.need;
  if(hard||regular<=0||fresh.need>regular*.03+1e-8)close(change,expected);
  else {
    close(fresh.need,regular*.03);
    assert.ok(change>0&&change<=expected+1e-8,'surcharge above the minimum');
  }
};
for(const hard of [false,true]){
  const suffix=hard?' (hard)':'';
  test('mixed ordinary player keeps its own cumulative and anchor premium'+suffix,()=>{
    const p=list(target()),q=domestic(0).find(q=>q.id!==p.id&&!q.ys);
    q.aiListed=false;q.aiUrg=false;G.cfg={...G.cfg,hard};
    const get=[p.id,q.id],fresh=evalTrade(0,[],get,0);
    hist();
    const e=evalTrade(0,[],get,0),residual=e.outV-quote(p).outV;
    repeatPremium(fresh,e,residual,hard);
    negTurn(0).ask={[p.id]:{m:.25,until:G.day+7},[q.id]:{m:.04,until:G.day+7}};
    close(evalTrade(0,[],get,0).need-e.need,residual*.04);
  });
  test('incoming draft pick value keeps its cumulative premium beside urgent player'+suffix,()=>{
    const p=list(target()),pk={get:[pkHeld(0).find(k=>k.startsWith('2:'))],give:[],y:pkYear()};
    G.cfg={...G.cfg,hard};
    const a=evalTrade(0,[],[p.id],0,pk);
    hist();
    const b=evalTrade(0,[],[p.id],0,pk);
    repeatPremium(a,b,pkVal(team(0),pk.get[0])*pkKeep(team(0))*pkHoard(ME(),pk.get[0],pk.give,pk.get),hard);
  });
  test('cash received keeps its cumulative premium beside urgent player'+suffix,()=>{
    const p=list(target());G.cfg={...G.cfg,hard};
    const a=evalTrade(0,[],[p.id],-100);
    hist();
    repeatPremium(a,evalTrade(0,[],[p.id],-100),cashCost(team(0),-100),hard);
  });
}
test('core protection and prospect multi-player stacking remain original rules',()=>{const p=target(),give=domestic(G.user).sort((a,b)=>ovr(a)-ovr(b)).slice(0,3).map(p=>p.id);assert.deepEqual(evalTrade(0,give,[p.id],0),oldEvalTrade(0,give,[p.id],0));list(p);assert.deepEqual(evalTrade(0,give,[p.id],0),oldEvalTrade(0,give,[p.id],0));});
test('two completed same-club deals block ordinary player but all-urgent remains existing exception',()=>{const p=target();hist();assert.equal(tradeCool(0,[p.id]).cap,true);list(p);assert.equal(tradeCool(0,[p.id]),null);const q=domestic(0).find(q=>q.id!==p.id);assert.ok(tradeCool(0,[p.id,q.id]));});
test('monthly negotiation cap is 3/4/5 by relationship, not two',()=>{for(const [rel,cap]of [[20,3],[50,4],[75,5]]){team(0).rel=rel;assert.equal(negInfo(0).cap,cap);}assert.equal(NEG_MONTH,4);assert.equal(TRADE_MAX_SAME,2);});
test('actual proposals permit third/fourth failed monthly offers; fifth closes and duplicates do not consume',()=>{const p=target();team(G.user).indie=true;team(G.user).cash=100000;team(0).rel=50;const out=[];for(const cash of [0,10,20,30]){const r=proposeTrade(0,[],[p.id],cash);out.push(r);assert.equal(r.ok,false);assert.ok(!r.closed&&!r.cool&&!r.owner,r.msg);}assert.equal(negTurn(0).neg,4);assert.equal(proposeTrade(0,[],[p.id],40).closed,true);assert.equal(proposeTrade(0,[],[p.id],0).dup,true);assert.equal(negTurn(0).neg,4);measurements.monthly={used:negTurn(0).neg,closed:true};});
test('urgent offers still need monthly capacity; valid counter bypasses capacity and has actual cash settlement',()=>{const p=list(target());team(G.user).indie=true;team(G.user).cash=100000;team(0).rel=50;hist();negTurn(0).neg=negInfo(0).cap;const d=pay(p),cash=d.cash;assert.ok(cash<=3000&&cash>0);assert.equal(proposeTrade(0,d.give,[p.id],cash).closed,true);const nt=negTurn(0);nt.ctr={[tsig(d.give,[p.id],cash)+pkSig()]:G.day};const before={n:G.trades.length,spent:G.spend.etc||0,cash:team(0).cash,tr:G.spend.trC||0,neg:nt.neg};const r=proposeTrade(0,d.give,[p.id],cash);assert.equal(r.ok,true,r.msg);assert.equal(p.team,G.user);assert.equal(G.trades.length,before.n+1);assert.equal(G.spend.etc-before.spent,cash);assert.equal(team(0).cash-before.cash,cash);assert.equal(G.spend.trC-before.tr,cash);assert.equal(negTurn(0).neg,before.neg);measurements.actualAccepted={cash,neg:nt.neg,completed:G.trades.length};});
test('actual identical fresh-urgent consideration is accepted after two trades and old anchor',()=>{const p=list(target());team(G.user).indie=true;team(G.user).cash=100000;const d=pay(p),cash=d.cash;hist();negTurn(0).ask={[p.id]:{m:.25,until:G.day+7}};const r=proposeTrade(0,d.give,[p.id],cash);assert.equal(r.ok,true,r.msg);assert.equal(p.team,G.user);assert.equal(negTurn(0).neg,0);measurements.sameFreshConsideration={cash,accepted:true};});
test('successful ordinary proposal records transfer and does not spend failed-negotiation count',()=>{const p=list(target(),false);team(G.user).indie=true;team(G.user).cash=100000;const d=pay(p),cash=d.cash,nt=negTurn(0);assert.ok(cash<=3000);const r=proposeTrade(0,d.give,[p.id],cash);assert.equal(r.ok,true,r.msg);assert.equal(p.team,G.user);assert.equal(nt.neg,0);assert.equal(G.trades.length,1);});
test('actual rejected urgent offer spends monthly negotiation but does not add or overwrite its old anchor',()=>{const p=list(target());team(G.user).indie=true;team(G.user).cash=100000;const nt=negTurn(0);nt.ask={[p.id]:{m:.12,until:G.day+7}};const before=JSON.stringify(nt.ask[p.id]);const r=proposeTrade(0,[],[p.id],0);assert.equal(r.ok,false);assert.equal(nt.neg,1);assert.equal(JSON.stringify(nt.ask[p.id]),before);assert.equal(p.team,0);});
test('actual rejected ordinary offer continues adding 4 percent seven-day anchor',()=>{const p=target();team(G.user).indie=true;team(G.user).cash=100000;const r=proposeTrade(0,[],[p.id],0);assert.equal(r.ok,false);assert.equal(negTurn(0).ask[p.id].m,.04);assert.equal(negTurn(0).ask[p.id].until,G.day+7);});
test('head-to-head still provides extra monthly negotiation (+NEG_H2H, no longer unlimited) and third annual deal only',()=>{G.cal.sched[G.day]=[[G.user,0]];hist();negTurn(0).neg=negCap(0);assert.equal(negInfo(0).free,true);assert.equal(negInfo(0).left,NEG_H2H,'맞대결 기간은 평소 한도를 다 써도 두 번 더(예전 무제한, 공략 방지)');negTurn(0).neg=99;assert.equal(negInfo(0).left,0,'맞대결 기간도 무제한은 아님');assert.equal(tradeCool(0,[target().id]),null);G.trades.push({y:G.year,d:G.day,with:0,me:G.user});assert.equal(tradeCool(0,[target().id]).cap,true);});
test('low-value urgent zero-consideration behavior is measured, not rebalanced',()=>{let min=null;for(const p of domestic(0).filter(p=>!p.ys&&!hasNtc(p))){list(p);const e=quote(p);if(!min||e.required<min.required)min={id:p.id,name:p.name,age:p.age,ovr:ovr(p),sal:p.sal,oldOk:quote(p,oldEvalTrade).ok,...e};}measurements.lowestUrgent=min;assert.ok(Number.isFinite(min.required));});
test('JSON save restore preserves quote and active listing classification',()=>{const p=list(target());hist();negTurn(0).ask={[p.id]:{m:.25,until:G.day+7}};const before=quote(p);G=JSON.parse(JSON.stringify(G));worldReset();assert.deepEqual(quote(G.players[p.id]),before);});
const failed=results.filter(x=>!x.pass).length;console.log(JSON.stringify({mode,engineHash:hash,fixture:'seed7 founding-draft initialization; controlled listing/ledger/proposal fixtures, no natural league play',checked:results.length,failed,measurements,results},null,2));if(failed&&mode!=='baseline')throw Error(failed+' trade listing checks failed');
`)(assert,baseline?'baseline':'current',crypto.createHash('sha256').update(engine).digest('hex'));}finally{Math.random=orig;}
