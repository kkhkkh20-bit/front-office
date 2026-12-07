/* 운영비 (operating budget) probe (cafe 12-06: "postseason every year, frugal, no camps, no overseas exchange, and 운영 still runs a 20~40억 deficit").
   Seeded multi-season run on dist/engine.js (check-dynasty-1206 runner: user club auto-managed, every other club AI). STRONG=n makes the user club
   a winner (+n to every domestic player, default 6). FRUGAL=1: the user club books no spring camp and no overseas exchange / fall league ('dev').
   Per seed, season and club it records the 운영비 row at settlement (allowance a, used u, left) and its parts:
     user : oMe (running costs projected when the year's record was made) + D + grants + moves, and every 'ops'/'mgr' line of budget() at the
            record's creation and at settlement (so the lines that grew show up), plus actual settlement income/cost totals;
     AI   : R0 + D + grants + moves vs R0 + uO, uO split by ledger key (etc/dev/fan/opsP).
   Usage: node tools/check-opbudget-1206.cjs [--seeds 11,22,33] [--seasons 5] [--out file.json]   (ENGINE=<engine.js>, STRONG, FRUGAL) */
const fs=require('node:fs'),path=require('node:path');
const { parseArgs } = require('node:util');
const { values } = parseArgs({ options:{ seeds:{type:'string',default:'11,22,33'}, seasons:{type:'string',default:'5'}, out:{type:'string',default:''} } });
const ROOT=path.resolve(__dirname,'..'), ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js');
const RUNNER=String.raw`return (()=>{
let value=SEED|0,calls=0;FO_RNG=()=>{calls++;value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const sim0=simGame; simGame=(day,h,a,po,cfg)=>sim0(day,h,a,po,{...(cfg||{}),pitchRecords:false});
DEMO.on=false; newGame(6);
fdStart(); fdAdvance(false); let g=0; while(G.fd&&!G.fd.done&&g++<500)fdAdvance(true); G.tut={done:true,step:99};
hireMgr(G.mmarket[0].id,3); G.medSet=true;
for(const id of [...(G.fmarket||[])]){ const p=G.players[id]; try{ if(p&&!foreignCheck(G.user,p))signForeign(G.user,id); }catch(e){} }
if(STRONG)for(const p of Object.values(G.players))if(p.team===G.user&&!p.foreign){ setOvr(p,ovr(p)+STRONG); p.pot=Math.max(p.pot,ovr(p)); }
G.auto={sal:true,fre:true,mgr:true,tro:true,raid:true}; G.scoutAuto=true; try{ G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1])); }catch(e){}
const U=()=>G.user, errs=[];
if(FRUGAL){ const sc0=sprcCharge; sprcCharge=function(tid,P,lvl,k,c){ if(tid===U())return; return sc0.apply(this,arguments); };
  const l0=ledger; ledger=function(tid,key,amt,o){ if(key==='dev'&&amt>0&&(o&&o.me!=null?!!o.me:tid===ME()))return true; return l0.apply(this,arguments); }; }
const replyFA=()=>{for(let i=0;i<(G.fa?.pool?.length||0)*2+2;i++){const x=faFinalWait();if(x){const turn=x.q.turn||0;faFinalAnswer(x.p.id,'keep');const after=faFinalRecord(x.p.id);if(after&&(after.q.turn||0)===turn)faFinalAnswer(x.p.id,'drop');continue;}const ll=faLastLookWait();if(ll){faLastLookDrop(ll.p.id);continue;}break;}};
const step=()=>{ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){}
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} }); try{ const back=typeof milReturns==='function'?milReturns(2).length:0; if(rosterN(G.user)+back>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX-back); }catch(x){}
  if(!G.mgr[G.user]&&(G.mmarket||[]).length){ try{ hireMgr(G.mmarket[0].id,3); }catch(x){} }
  replyFA(); const d0=G.day; advance('day'); return G.day!==d0; };
const opsLines=()=>{ const b=budget(), o={}; for(const x of b.exp)if(x[2]==='ops'||x[2]==='mgr')o[x[0]]=(o[x[0]]||0)+Math.round(x[1]); return o; };
const start={}, keyUse={};
const mk0=b3Make; b3Make=function(t,fy,src){ const r=mk0.apply(this,arguments); try{ if(t.id===U()&&!G.unemp)start[fy]={day:G.day,lines:opsLines(),oMe:r.oMe,D:r.D,T:r.T}; }catch(e){ errs.push('mk '+e.message); } return r; };
const led0=b3Led; b3Led=function(tid,key,amt,inc){ try{ if(!inc&&amt&&B3_OPS_KEYS[key]&&!_b3NoOps){ const fy=sponSeason(), K=(keyUse[fy]=keyUse[fy]||{}), T=(K[tid]=K[tid]||{}); T[key]=(T[key]||0)+amt; } }catch(e){} return led0.apply(this,arguments); };
const rows=[];
const sn0=b3Snap; b3Snap=function(){ const y=G.year; try{ for(const t of G.teams){ const r=t.b3; if(!r||r.fy!==y)continue; const o=b3Row(t.id,'o'); const me=t.id===U()&&!G.unemp;
    rows.push({y,tid:t.id,u:me?1:0,indie:t.indie?1:0,owner:t.owner,a:o.a,used:o.u,left:o.left,D:r.D,T:r.T,gO:r.gO||0,mo:r.mo||0,cutO:r.cutO||0,base:me?r.oMe:r.R0,uO:r.uO||0,keys:(keyUse[y]||{})[t.id]||{},
      ...(me?{lines:opsLines(),start:start[y]||null}:{}),cash:Math.round(t.cash||0),trust:t.trust}); } }catch(e){ errs.push('snap '+e.message); } return sn0.apply(this,arguments); };
const y0=G.year; let n=0; const fin={};
while(true){ if(n++>(SEASONS+1)*450)throw Error("runaway");
  if(!step()){ const b=typeof blocker==='function'?blocker():null; throw Error('stuck at '+dmd(G.day)+(b?' · '+String(b).slice(0,80):'')); }
  if(G.last&&G.last.y>=y0&&!fin[G.last.y]){ const L=G.last; fin[L.y]={inc:L.inc||null,exp:L.exp||null,keys:Object.keys(L).slice(0,40)}; }
  if(G.year>=y0+SEASONS&&G.last&&G.last.y>=y0+SEASONS-1)break; }
const hist=(G.history||[]).filter(h=>h.y>=y0).map(h=>({y:h.y,champ:h.champ,runner:h.runner,rank:(h.order||[]).findIndex(x=>(x.tid??x)===U())+1}));
return {errs,y0,user:U(),rows,hist,fin,calls};})();`;
function runSeed(seed,seasons){ const src=fs.readFileSync(ENGINE,'utf8'); return new Function('SEED','SEASONS','STRONG','FRUGAL',src+RUNNER)(seed,seasons,+(process.env.STRONG??6),+(process.env.FRUGAL||0)); }
const eok=v=>(v/100).toFixed(1);
const seeds=values.seeds.split(',').map(Number), seasons=+values.seasons, out=[];
for(const seed of seeds){ const t0=Date.now(); const r=runSeed(seed,seasons); r.seed=seed; out.push(r);
  console.log(`== seed ${seed} user ${r.user} (${((Date.now()-t0)/1000)|0}s) errs ${r.errs.length}${r.errs.length?' '+r.errs.slice(0,3).join(' | '):''}`);
  for(const h of r.hist)console.log(`  ${h.y}: user rank ${h.rank}${h.champ===r.user?' 우승':h.runner===r.user?' 준우승':''}`);
  const ys=[...new Set(r.rows.map(x=>x.y))];
  for(const y of ys){ const R=r.rows.filter(x=>x.y===y); const ai=R.filter(x=>!x.u);
    const me=R.find(x=>x.u);
    console.log(`  [${y}] AI 운영 left (억): `+ai.map(x=>`${x.tid}:${eok(x.left)}`).join(' ')+`  | AI mean uO ${eok(ai.reduce((a,x)=>a+x.uO,0)/Math.max(1,ai.length))} D ${eok(ai.reduce((a,x)=>a+x.D,0)/Math.max(1,ai.length))}`);
    if(me){ console.log(`  [${y}] USER a ${eok(me.a)} = base ${eok(me.base)} + D ${eok(me.D)} + gO ${eok(me.gO)} + mo ${eok(me.mo)} - cutO ${eok(me.cutO)} | used ${eok(me.used)} | left ${eok(me.left)} | keys ${JSON.stringify(me.keys)}`);
      if(me.start){ const L=new Set([...Object.keys(me.start.lines),...Object.keys(me.lines)]); const d=[...L].map(k=>[k,(me.lines[k]||0)-(me.start.lines[k]||0),me.start.lines[k]||0,me.lines[k]||0]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
        console.log('     line start->settle (억): '+d.map(x=>`${x[0]} ${eok(x[2])}->${eok(x[3])}`).join(' · ')); } }
  } }
if(values.out)fs.writeFileSync(values.out,JSON.stringify(out));
