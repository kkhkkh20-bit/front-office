/* ===== Coach market cycle (owner 12-14): unhired coaches carry over and retire, experienced coaches become manager candidates =====
   1. Winter: coach-market people nobody hired stay listed into the next year (age +1, cmIdle +1) instead of being regenerated.
      They take the slot of a freshly generated candidate of the same role, so the market size and the main R() draws stay as before.
      After CM_IDLE unhired winters, or at CM_RET_AGE, they retire quietly (not caught into the coach pool). Ex-player coach
      candidates (G.ob, listed every winter) follow the same rule: CM_IDLE winters free without a coaching job and they stop coaching.
   2. Nov 1 manager market: club coaches (수석·투수·타격·2군 감독) and veteran market coaches with enough leadership become manager
      candidates (m.cm). They replace the weakest freshly generated outside candidates (slot for slot, so aiMgrPick keeps its draws).
      Whoever hires one (AI or user, same rule) takes him from his club: the seat empties and is refilled by the normal coach rules;
      the user gets a short mail when his coach leaves to manage another club.
   Off in world build / HS replay (cpOn). No main R() draws: everything new is hashed (withRng / cpU). */
const CM_IDLE=3, CM_RET_AGE=64, CM_MGR_ROLES=['hc','pc','bc','fm'], CM_MGR_AGE=[45,63], CM_MGR_SK=62;
const cmFree=c=>c&&!c.ob&&!c.px&&!c.cpx&&c.res==null&&!coachAiObRes(c)&&!loyWait(c);
/* before the winter regeneration: who is carried, who retires. kept/held: lists coachYear already keeps */
function cmCarryPrep(kept,held){ if(!cpOn()||!G.coach)return null;
  const keep=new Set([...(kept||[]),...(held||[])]); for(const c of kept||[])delete c.cmIdle; /* just left a club: the unhired count starts again */
  const carry=[], gone=[];
  for(const c of G.cmarket||[]){ if(keep.has(c)||!cmFree(c))continue; c.cmIdle=(c.cmIdle||0)+1; c.age=(c.age||50)+1; cAgeFall(c); /* 24_coaches: same age fall as club coaches */
    if(c.cmIdle>=CM_IDLE||c.age>=CM_RET_AGE){ c.cmRet=G.year; gone.push(c); } else carry.push(c); }
  let obGone=0; try{ if(G.ob){ const free=new Set(obCands('coach').map(o=>o.id));
    for(const o of G.ob){ if(o.cRet)continue; if(!free.has(o.id)){ if(o.cmIdle)delete o.cmIdle; continue; }
      o.cmIdle=(o.cmIdle||0)+1; if(o.cmIdle>=CM_IDLE){ o.cRet=G.year; delete o.cmIdle; (o.log=o.log||[]).push({y:G.year,t:'지도자의 길을 접음'}); obGone++; } } } }catch(e){ console.error(e); }
  for(const c of gone)if(c.age>=CM_RET_AGE)try{ almaAdvisor(c); }catch(e){} /* 91g: part-time school advisor */
  G.cmCyc={y:G.year,carry:carry.length,gone:gone.length,obGone};
  return {before:new Set(G.cmarket||[]),carry}; }
/* after the regeneration: each carried person takes the slot of a fresh, non-star candidate of the same role (best people first) */
function cmCarryApply(P){ if(!P||!P.carry.length)return 0; const M=G.cmarket, v=c=>(c.sk||45)+(c.dv||45); let n=0;
  for(const c of [...P.carry].sort((a,b)=>v(b)-v(a)||String(a.id).localeCompare(String(b.id)))){
    if(M.includes(c))continue;
    let i=-1; for(let j=M.length-1;j>=0;j--){ const x=M[j]; if(!P.before.has(x)&&x.role===c.role&&cmFree(x)&&!x.star&&!x.cmIdle){ i=j; break; } }
    if(i<0){ c.cmRet=G.year; continue; } /* no slot left for this role: he leaves coaching */
    M[i]=c; n++; }
  if(G.cmCyc&&G.cmCyc.y===G.year){ G.cmCyc.kept=n; G.cmCyc.gone+=P.carry.length-n; }
  return n; }
/* ---------- manager candidates from coaches ---------- */
/* One coach may be available to other clubs while his own club sees an internal promotion.
   Match the source coach ID, never a display name, role, club (including zero), or the two different candidate IDs. */
function cmMgrInstalled(cid){ return cid!=null&&Object.values(G.mgr||{}).some(m=>m&&(m.inner?.coach===cid||m.cmT?.cid===cid)); }
function cmMgrPromised(cid){ return cid!=null&&(G.mmarket||[]).some(m=>m.preT!=null&&m.cm?.cid===cid); }
function cmMgrSkip(m,candidates){
  if(m._ipFrom)return cmMgrPromised(m._ipFrom.id)||cmMgrInstalled(m._ipFrom.id);
  if(m.cm?.cid==null)return false;
  const id=m.cm.cid;
  return cmMgrInstalled(id)||candidates.some(x=>x._ipFrom?.id===id);
}
function cmMgrUnlist(cid){
  if(cid==null)return;
  if((G.mmarket||[]).some(m=>m.cm?.cid===cid))G.mmarket=G.mmarket.filter(m=>m.cm?.cid!==cid);
  if(G.ipMy)delete G.ipMy[cid];
}
function cmMgrWhy(c,market){ if(!c||c.ob||c.interim||c.cmRet)return 'x'; const a=c.age||0; if(a<CM_MGR_AGE[0]||a>CM_MGR_AGE[1])return 'age';
  if(!CM_MGR_ROLES.includes(c.role))return 'role'; if((c.sk||0)<CM_MGR_SK)return 'sk'; if(market?c.res!=null:!coachActiveNow(c))return 'busy'; return ''; }
function cmMgrPool(){ const L=[], seen=new Set((G.mmarket||[]).filter(m=>m.cm).map(m=>m.cm.cid)); /* includes the signed successor awaiting Nov 1 */
  for(const t of G.teams){ const C=G.coach&&G.coach[t.id]; if(!C)continue; for(const r of CM_MGR_ROLES){ const c=C[r]; if(!c||seen.has(c.id)||cmMgrWhy(c))continue; seen.add(c.id); L.push({c,tid:t.id}); } }
  for(const c of G.cmarket||[]){ if(seen.has(c.id)||cmMgrWhy(c,true))continue; seen.add(c.id); L.push({c,tid:null}); }
  const s=x=>(x.c.sk||50)+((x.c.dv||50)-50)*.2+(x.c.role==='hc'?4:x.c.role==='fm'?2:0)+cpU('cmMgr',x.c.id+':'+G.year)*6;
  return L.map(x=>({...x,s:s(x)})).sort((a,b)=>b.s-a.s||String(a.c.id).localeCompare(String(b.c.id))); }
/* the throwaway mkMgr name is replaced by the coach's: isolate every name reservation (_nmSet/_nmDay/_nmAll/G.nmK) like refreshMgrMarket's side candidates */
function cmMgrOf(x){ const c=x.c, k=rngHash('cmMgr',G.year,c.id,c.role), ns=_nmSet, nd=_nmDay, na=_nmAll, nk=G.nmK; let m;
  _nmSet=ns&&new Set(ns); _nmAll={...na,s:na&&na.s&&new Set(na.s)};
  try{ m=withRng(k,()=>coachToMgr(c,x.tid??c.from??G.user)); }finally{ _nmSet=ns; _nmDay=nd; _nmAll=na; if(nk===undefined)delete G.nmK; else G.nmK=nk; }
  const l=CROLE[c.role]?CROLE[c.role].l:'코치', from=x.tid!=null?`현 ${tshort(x.tid)} ${l}`:c.from!=null&&team(c.from)?`전 ${tshort(c.from)} ${l}`:`${l} 출신`;
  m.career=`${from}${c.car?` · ${c.car}`:''}`; delete m.inner; m.id='cm'+String(c.id).replace(/\W/g,''); m.cm={tid:x.tid,cid:c.id,r:c.role}; return m; }
/* refreshMgrMarket (Nov 1, carry): swap the weakest fresh outside candidates for coach candidates; one in five fresh ones always stays */
function cmMgrSwap(fresh){ if(!cpOn()||!G.coach||!fresh||!fresh.length)return 0; const keep=Math.ceil(fresh.length/5), k=Math.min(fresh.length-keep,Math.round(3*stPoolK())); if(k<=0)return 0;
  const L=[]; for(const x of cmMgrPool()){ if(L.length>=k)break; const m=cmMgrOf(x); if(!mgrWeak(m))L.push(m); } /* same floor as outside candidates (mgrWeak) */
  const sc=m=>(m.fame||50)*.05+((m.tac||50)-50)*.08; const out=[...fresh].sort((a,b)=>sc(a)-sc(b)).slice(0,L.length);
  for(let i=0;i<L.length;i++){ const j=G.mmarket.indexOf(out[i]); if(j>=0)G.mmarket[j]=L[i]; }
  return L.length; }
/* a coach candidate became a manager (aiMgrHire / hireMgr): take him from his club or the coach market */
function cmMgrTaken(m,tid){ const x=m&&m.cm; if(!x)return; cmMgrUnlist(x.cid); delete m.cm; m.cmT=x; let src=null, role=null, c=null;
  for(const t of G.teams){ const C=G.coach&&G.coach[t.id]; if(!C)continue; for(const r in C)if(C[r]&&C[r].id===x.cid){ src=t.id; role=r; c=C[r]; } }
  const l=CROLE[x.r]?CROLE[x.r].l:'코치';
  if(c){ G.coach[src][role]=null; c.cmRet=G.year; try{ staffHistory('coach',c,'이적',src,`${tshort(tid)} 감독 선임`); }catch(e){}
    if(src!==tid)try{ wire('감독',`${tshort(src)} ${l} ${c.name}, ${tshort(tid)} 감독으로`,{tid}); }catch(e){}
    if(src===G.user&&!G.unemp){ try{ interimLeft(c); }catch(e){} if(tid!==src)cvacMail(mail('운영팀',`${c.name} 코치, ${tshort(tid)} 감독으로`,`${l} ${c.name} 코치가 ${tname(tid)} 감독으로 선임돼 팀을 떠났습니다. 빈 자리는 코치 시장에서 채워 주세요.`,{kind:'코치',acts:[{l:'코치 시장',a:'goWork',v:'코치진'}]})); }
    if(src!==ME())try{ withRng(rngHash('cmMgrFill',G.year,G.day,src,role),()=>aiCoachFill(src,`${c.name} 코치 감독 선임`,[role])); }catch(e){ console.error(e); }
    return; }
  const i=(G.cmarket||[]).findIndex(y=>y.id===x.cid); if(i>=0){ G.cmarket[i].cmRet=G.year; G.cmarket.splice(i,1); } }
/* sim reports / tests: where the manager candidates come from */
function cmMgrOrigins(){ const o={coach:0,ob:0,ex:0,carry:0,fresh:0}; for(const m of G.mmarket||[]){ if(m.cm)o.coach++; else if(m.ob)o.ob++; else if(m.exT!=null)o.ex++; else if(m.mmC!=null)o.carry++; else o.fresh++; } return o; }
