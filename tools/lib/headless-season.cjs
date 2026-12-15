'use strict';

// Shared seeded game setup and automatic day advancement for engine checks.
module.exports = {
  rng: String.raw`
let value=SEED|0,calls=0;FO_RNG=()=>{calls++;value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
`,
  play: String.raw`
DEMO.on=false; newGame(6); mark('newGame');
if(NEW_GAME_ONLY)return finish();
fdStart(); fdAdvance(false); let g=0; while(G.fd&&!G.fd.done&&g++<500)fdAdvance(true); G.tut={done:true,step:99}; mark('foundingDraft');
hireMgr(G.mmarket[0].id,3); G.medSet=true;
for(const id of [...(G.fmarket||[])]){ const p=G.players[id]; try{ if(p&&!foreignCheck(G.user,p))signForeign(G.user,id); }catch(e){} }
G.auto={sal:true,fre:true,mgr:true,tro:true,raid:true}; G.scoutAuto=true; try{ G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1])); }catch(e){}
mark('setup');
const replyFA=()=>{for(let i=0;i<(G.fa?.pool?.length||0)*2+2;i++){const x=faFinalWait();if(x){const turn=x.q.turn||0;faFinalAnswer(x.p.id,'keep');const after=faFinalRecord(x.p.id);if(after&&(after.q.turn||0)===turn)faFinalAnswer(x.p.id,'drop');continue;}const ll=faLastLookWait();if(ll){faLastLookDrop(ll.p.id);continue;}break;}};
const step=()=>{ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){}
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} }); try{ if(rosterN(G.user)>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX); }catch(x){} try{ if(/^내일 .*전역해 로스터가/.test(blocker()||''))trimRoster(G.user,ROSTER_MAX-Math.max(0,rosterN(G.user,G.day+1)-rosterN(G.user))); }catch(x){} /* the GM's own room for a soldier returning tomorrow (a blocker otherwise; seed 11 stalled on 2028-07-20) */
  if(!G.mgr[G.user]&&(G.mmarket||[]).length){ try{ hireMgr(G.mmarket[0].id,3); }catch(x){} } /* the GM's own decision when the manager slot is empty (a blocker otherwise) */
  replyFA(); const d0=G.day; advance('day'); return G.day!==d0; };
`,
};

// Full seeded setup for measurements that need the normal daily step without
// snapshots. Keep consumers independent of the source text of check-same-output.
module.exports.measure = String.raw`
${module.exports.rng}
const mark=()=>{}, finish=()=>null, NEW_GAME_ONLY=false;
${module.exports.play}
`;
