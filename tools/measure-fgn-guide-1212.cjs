/* Measurement for fgn-guide-1212 (foreign signing calendar, agent-offer timing).
   Starts the real winter-start world (worldForPick -> W.win -> claimTeam, as startGo does in take mode), auto-manages days like
   check-same-output, and records every foreign-market candidate that newly appears from Nov 1 to Mar 1: week (from Nov 1), source
   (agent / scout), top-up flag (fpt), kind, ovr. Also the main RNG call count at Mar 1.
   Usage: SEED=11 ENGINE=dist/engine.js OUT=out.json node tools/measure-fgn-guide-1212.cjs */
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js');
const SEED=+(process.env.SEED||11),OUT=process.env.OUT||`fgn-${SEED}.json`,TID=+(process.env.TID||3);
const RUNNER=String.raw`
let value=SEED|0,calls=0;FO_RNG=()=>{calls++;value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
DEMO.on=false; const W=worldForPick(); G=W.win; const rs=G.realSw; delete G.realSw; delete G.previewTake; delete G.scnPick; if(rs)realSwApply(rs); claimTeam(TID,0); try{ lgTopBase(lgTopDom()); }catch(e){} try{ ovsWorldStart(); }catch(e){}
G.tut={done:true,step:99}; G.medSet=true;
G.auto={sal:true,fre:true,mgr:true,tro:true,raid:true}; G.scoutAuto=true; try{ G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1])); }catch(e){}
const replyFA=()=>{for(let i=0;i<(G.fa?.pool?.length||0)*2+2;i++){const x=faFinalWait();if(x){const turn=x.q.turn||0;faFinalAnswer(x.p.id,'keep');const after=faFinalRecord(x.p.id);if(after&&(after.q.turn||0)===turn)faFinalAnswer(x.p.id,'drop');continue;}const ll=faLastLookWait();if(ll){faLastLookDrop(ll.p.id);continue;}break;}};
const step=()=>{ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){}
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} }); try{ if(rosterN(G.user)>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX); }catch(x){}
  if(!G.mgr[G.user]&&(G.mmarket||[]).length){ try{ hireMgr(G.mmarket[0].id,3); }catch(x){} }
  replyFA(); const d0=G.day; advance('day'); return G.day!==d0; };
const y0=G.year, N1=dnum(y0,11,1), END=dnum(y0+1,3,1), start=dmd(G.day);
const seen=new Set((G.fmarket||[]).map(String)), rows=[], mails=[], cks={}, CK=[[11,14],[11,30],[12,1],[12,2],[12,8]];
const scan=()=>{ for(const id of G.fmarket||[]){ if(seen.has(String(id)))continue; seen.add(String(id)); const p=G.players[id]; if(!p)continue;
  rows.push({d:G.day,wk:Math.floor((G.day-N1)/7),src:p.fsrc==='scout'?'scout':'agent',fpt:p.fpt?1:0,k:p.foreign==='아시아'?'A':'Y',o:Math.round(ovr(p)*10)/10}); } };
let n=0; while(G.day<END&&n++<200){ if(!step())throw new Error('stuck '+dmd(G.day)); scan(); for(const [m,d] of CK)if(G.day===dnum(y0,m,d))cks[m+'/'+d]={calls,mk:(G.fmarket||[]).length}; }
for(const m of G.mail||[])if(m.fgA)mails.push({d:m.day,subj:m.subj});
return {seed:SEED,start,y0,rows,calls,cks,mails,fgAl:G.fgAl?{...G.fgAl,seen:undefined}:null};`;
const res=new Function('SEED','TID',fs.readFileSync(ENGINE,'utf8')+RUNNER)(SEED,TID);
fs.writeFileSync(OUT,JSON.stringify(res)); console.log(`seed ${SEED}: start ${res.start}, ${res.rows.length} new candidates, calls ${res.calls} ${JSON.stringify(res.cks)}`);
