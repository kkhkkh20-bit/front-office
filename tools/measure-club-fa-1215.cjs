'use strict';
// Replay only the domestic market for its first two weeks. Begin both
// sides with the same untouched real opening. This isolates bidding from
// changes in previous contracts, talent development and incoming FA draws.
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib');
const assert=require('node:assert/strict');
// Generate the inputs with CLUB_AI_WINDOWS=1, the club-ai-season-1214
// extension and --checkpoints. This is a controlled pricing comparison,
// separate from the full daily career test. Use trusted local builds only.
// node tools/measure-club-fa-1215.cjs SAVES OLD_ENGINE [NEW_ENGINE] [--details]
const details=process.argv.includes('--details');
const [dir,oldEngine,newEngine=path.join(__dirname,'../dist/engine.js')]=
  process.argv.slice(2).filter(x=>x!=='--details');
assert(dir&&oldEngine,'Expected opening snapshots and an original engine');
assert(!process.env.CLUB_AI_GROUP||process.env.CLUB_AI_GROUP==='all','Use complete leagues');
const text=f=>fs.readFileSync(f,'utf8');
const observer=text(path.join(__dirname,'lib/club-ai-season-1214.js'));
const days=14;
function compile(engine){
  return new Function('raw','seed','nDays',text(engine)+'\n'+observer+String.raw`
  const H={calls:()=>0,checkpoint:()=>{}};
  FO_RNG=()=>{throw Error('Unseeded draw');};
  DEMO.on=false;
  G=JSON.parse(raw);worldReset();syncMinSal();_achMem=achMetaFix(null);_achChamp0={};
  const observe=fn=>fn();
  const F=G.fa,year=F?.y0,start=G.day;
  if(!F?.open||!faRzOn()||SOFT()||G.day<F.openDay||G.year!==year)throw Error('Expected real market opening');
  const entrants=F.pool.map(id=>G.players[id]).filter(p=>p&&p.team==null&&!p.foreign);
  const series=entrants.map(p=>({id:p.id,age:p.age,year,ask:p.ask.annual,term:p.ask.years,grade:p.faGrade,...clubClass(p)}));
  // Check legality *before* the next prune. A bad raise can lose an older
  // funded bid even if the proposed contract is never actually signed.
  const record=clubRaise;
  clubRaise=function(p,tid,planned,before,via){
    const L=clubSample(year).actions,n=L.length;
    record.apply(this,arguments);
    if(L.length!==n){
      const o=F.ai[p.id][tid];
      L.at(-1).unfunded=!faAiCapOk(tid,p,o)||!!faFundsCheck(p,o,tid);
    }
  };
  for(let i=0;i<nDays;i++){
    // Advance the auction clock only. Contract offers use the normal FA
    // workflow. Do not replay unrelated matches, training or transactions.
    G.day=start+i;
    if(G.day>KD(12,31)||F.closed)throw Error('Market too short');
    withRng(rngHash('clubAuction',seed,G.day),()=>{
      for(const c of G.comp||[])if(c.stage!=='done')compAuto(c);
      for(let n=0;n<F.pool.length*2+2;n++){
        const x=faFinalWait();
        if(x){
          const turn=x.q.turn||0;
          faFinalAnswer(x.p.id,'keep');
          const after=faFinalRecord(x.p.id);
          if(after&&(after.q.turn||0)===turn)faFinalAnswer(x.p.id,'drop');
          continue;
        }
        const last=faLastLookWait();
        if(last){faLastLookDrop(last.p.id);continue;}
        break;
      }
      if(faDecisionBlock())throw Error('Blocked auction at '+G.day);
      faDay(G.day);
    });
  }
  const actions=clubSample(year).actions;
  return series.map(q=>{
    const bids=actions.filter(x=>x.kind==='raise'&&x.id===q.id);
    const c=F.results.find(x=>x.id===q.id);
    const again=bids.filter(x=>x.again);
    return {...q,seed,bids,won:!!c&&again.some(x=>!x.unfunded&&x.tid===c.to&&x.day<=c.day),
      contract:c&&{to:c.to,annual:c.annual,years:c.years,day:c.day-start}};
  });
`);
}
function summary(rows){
  let insideTwoDays=0;
  for(const q of rows){
    const prev=new Map();
    for(const x of q.bids){
      if(x.via==='final')continue;
      if(prev.has(x.tid)&&x.day-prev.get(x.tid)<2)insideTwoDays++;
      prev.set(x.tid,x.day);
    }
  }
  const bids=rows.flatMap(q=>q.bids);
  const signed=rows.filter(q=>q.contract);
  const live=bids.filter(x=>!x.unfunded);
  const again=rows.filter(q=>q.bids.some(x=>!x.unfunded&&x.again));
  return {players:rows.length,signed:signed.length,raised:rows.filter(q=>q.bids.some(x=>!x.unfunded)).length,
    repeated:again.length,wonAfterRepeat:again.filter(x=>x.won).length,
    fundedRaises:live.length,unfundedRaises:bids.length-live.length,insideTwoDays,
    daily:live.filter(x=>x.via==='daily').length,
    report:live.filter(x=>x.via==='report').length,longer:live.filter(x=>x.via==='daily'&&x.longer).length,
    repeatBids:live.filter(x=>x.again).length};
}
const control=compile(oldEngine),policy=compile(newEngine),A=[],B=[];
for(const file of fs.readdirSync(dir).sort()){
  const m=/^seed-(\d+)-fa-(\d{4})\.json\.gz$/.exec(file);
  if(!m)continue;
  const raw=zlib.gunzipSync(fs.readFileSync(path.join(dir,file))).toString();
  const a=control(raw,+m[1],days),b=policy(raw,+m[1],days);
  const market=r=>r.map(q=>[q.seed,q.year,q.id,q.ask,q.term,q.grade,q.elite,q.impact]);
  assert.deepEqual(market(a),market(b),file);
  assert(a.every(q=>q.year===+m[2]),'Market year mismatch '+file);
  A.push(...a);B.push(...b);
}
assert(A.length,'No opening-day snapshots');
function compare(filter){
  const a=A.filter(filter),b=B.filter(filter);
  const prices=[];
  let added=0,lost=0;
  const repeated=q=>q.bids.some(x=>x.again&&!x.unfunded);
  for(const [i,x] of a.entries()){
    const y=b[i];
    if(repeated(x)!==repeated(y)){if(repeated(y))added++;else lost++;}
    if(x.contract&&y.contract)prices.push(y.contract.annual-x.contract.annual);
  }
  return {control:summary(a),policy:summary(b),addedRepeat:added,lostRepeat:lost,
    signedInBoth:prices.length,meanChangeInAav:prices.length?
      +(prices.reduce((s,x)=>s+x,0)/prices.length).toFixed(2):null};
}
console.log(JSON.stringify({days,unit:'million KRW',all:compare(()=>true),
  impact:compare(q=>q.impact),elite:compare(q=>q.elite),
  ...(details?{players:{control:A,policy:B}}:{})},null,2));
