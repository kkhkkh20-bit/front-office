'use strict';
// Run real seasons to settlement with the ordinary day advance and AI automation.
const fs=require('node:fs');
const path=require('node:path');
const engine=fs.readFileSync(process.env.ENGINE||path.resolve(__dirname,'../dist/engine.js'),'utf8');
const run=new Function('seed','console',engine+String.raw`
let main=FrontOfficeCore.createSeededRandom(seed),calls=0;
FO_RNG=()=>{calls++;return main();};
DEMO.on=false;
newGame(6);
const year=G.year;
fdStart(); fdAdvance(false);
for(let n=0;G.fd&&!G.fd.done&&n<500;n++)fdAdvance(true);
if(G.fd&&!G.fd.done)throw Error('Founding draft blocked');
G.tut={done:true,step:99}; G.medSet=true;
autoAll(true);
let games=0, postseason=0;
const apply0=applyGame;
applyGame=function(day,h,a,g,ps){
  const result=apply0(day,h,a,g,ps);
  if(ps)postseason++;else games++;
  return result;
};
function defaults(){
  if(G.gameOver)throw Error('Career ended');
  if(G.autoMode!=='easy')autoAll(true);
  if(G.live)throw Error('Unexpected live match');
  G.res=null;
  if(G.iv&&!G.iv.done)for(let n=0;G.iv&&!G.iv.done&&n<12;n++)ivAnswer(0);
  for(const e of [...(G.evs||[])])if(!e.done)evPick(e.id,evAutoIdx(e),true);
  for(const o of [...(G.offers||[])])answerOffer(o.id,false);
  if(G.draft&&!G.draft.done)advanceDraft(false);
  for(const c of G.comp||[])if(c.stage!=='done')compAuto(c);
  if(G.contract&&!G.contract.done&&G.day>=KD(12,10))confirmContracts();
  if(!G.unemp){
    const n=rosterN(G.user), up=Math.max(0,rosterN(G.user,G.day+1)-n);
    if(n+up>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX-up);
    const list=ysList(G.user).filter(p=>!(p.joinY>G.year)).sort((a,b)=>ovr(a)-ovr(b)||a.id-b.id);
    for(let i=0;i<list.length-YS_MAX;i++)releasePlayer(list[i].id);
    if(!G.mgr[G.user]){
      if(!G.mmarket?.length)refreshMgrMarket();
      if(G.mmarket[0])hireMgr(G.mmarket[0].id,2);
    }
  }
  for(let i=0;i<(G.fa?.pool?.length||0)*2+2;i++){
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
  for(const j of (G.jobs||[]).filter(j=>!j.done&&!j.hid&&(j.who==null||j.who===legMeK())).sort((a,b)=>(b.terms?.sal||0)-(a.terms?.sal||0)))jobAnswer(jobRef(j),!!G.unemp,!G.unemp);
}
const winter0=traitWinter;
let events=[];
traitWinter=function(y){
  const before=calls;
  const result=winter0(y);
  if(calls!==before)throw Error('Trait change used the main RNG');
  events=Object.values(G.players).flatMap(p=>(p.styHistory||[]).filter(r=>r.y===y));
  return result;
};
for(let attempts=0,stalled=0;G.styWinter!==year;attempts++){
  if(attempts>550||G.year!==year)throw Error('Season did not settle');
  defaults();
  const before=G.day;
  advance('day');
  stalled=G.day===before?stalled+1:0;
  if(stalled>=4)throw Error('Blocked: '+dmd(G.day)+' '+JSON.stringify(blocker()));
}
const confirmed=G.sea.rec.reduce((n,r)=>n+r.w+r.l+(r.t||0),0)/2;
if(games!==confirmed||!postseason)throw Error('Incomplete game data');
const sources=Object.fromEntries(Object.keys(TRAIT_STORIES).map(k=>[k,events.filter(r=>r.c===k).length]));
return {seed,year,games,postseason,gained:events.filter(r=>r.g).length,lost:events.filter(r=>!r.g).length,sources,mainCalls:calls};
`);
const seeds=process.argv.length>2?process.argv.slice(2).map(Number):[11,22,33];
for(const seed of seeds){
  const result=run(seed,console);
  console.log(JSON.stringify(result));
}
