/* Roster reads have different lifetimes. A processDay can reuse player objects,
   but only a fixed-roster evaluation may group them by team. Always hand out
   copies of result arrays so callers can safely sort and splice. */
let _rosM=null;
function rosterMemoOn(){ _rosM=new Map(); }
function rosterMemoOff(){ _rosM=null; }
function rosterMemo(k,f,scope=_rosM){
  if(!scope)return f();
  let v=scope.get(k);
  if(v===undefined){ v=f(); scope.set(k,v); }
  return Array.isArray(v)?v.slice():v;
}
/* Perf (review3 11-25): playersOf-only memo for engine regions where roster membership (team, joinY, away) is fixed but other player fields
   (e1, role) change, so the wider rosterMemo (leaders, pay) could go stale. Same scan, same order; off whenever players are moved temporarily. */
let _pofM=null; function pofHold(fn){ if(_pofM||_rosM)return fn(); _pofM=new Map(); try{ return fn(); } finally{ _pofM=null; } }
/* Perf (11-21): read memo for ONE screen draw (UI render only; never on during day processing/AI, so engine results are unchanged).
   Pure reads (budget, capInfo, payYear, slotsRosterKey, roster lists) are computed once per draw. It is bypassed whenever the roster memo
   is suspended (roomAfter/mgrPlanPos/roomWith move players temporarily and set _rosM=null), when G is swapped, and inside masks (viewMemoHold).
   Object results are cloned so callers can still mutate what they get. */
let _rdM=null;
function viewMemoOn(){ if(_rosM||_rdM)return false; rosterMemoOn(); _rdM={ros:_rosM,g:G,m:new Map()}; return true; }
function viewMemoOff(){ _rdM=null; rosterMemoOff(); }
function viewMemoReset(){ if(_rdM&&_rosM===_rdM.ros){ rosterMemoOn(); _rdM.ros=_rosM; _rdM.m=new Map(); } }
function viewMemoHold(fn){ const m=_rdM, r=_rosM; if(!m)return fn(); _rdM=null; _rosM=null; try{ return fn(); } finally{ _rdM=m; _rosM=r; } }
const _vmC=v=>v&&typeof v==='object'?structuredClone(v):v;
function viewMemo(k,f){ const M=_rdM; if(!M||_rosM!==M.ros||G!==M.g)return f(); if(M.m.has(k))return _vmC(M.m.get(k)); const v=f(); try{ M.m.set(k,_vmC(v)); }catch(e){} return v; }
/* perf 12-08 (long saves): G.players is a dictionary-mode object (ids up to 9,000,000), so every for-in walk re-lists and sorts all keys (~0.5 us per player).
   During one processDay the list of player objects is cached (apList) and each team filter runs over that array; the filters themselves are unchanged and re-read
   every field, so only membership (adding/removing/replacing G.players entries) can make the cache stale. Every write to G.players calls apDirty() (check-static
   enforces it) and so do the undo closures that restore G.players in place. Outside processDay (UI, user actions, tests) apList() returns null and the old walk runs.
   FO_AP_VERIFY=true (globalThis) compares the cache with a fresh walk on every use and records mismatches in FO_AP_BAD. */
let _apOn=0, _apC=null, _apRevision=0;
function apDirty(){
  _apRevision++;
  _apC=null;
  // Both the grouping and the answers derived from it expire together.
  _pofM?.clear();
  if(_rosM){
    _rosM.clear();
    if(_rdM?.ros===_rosM)_rdM.m.clear();
  }
}
// A suspended day can reuse its ordered player array until a dictionary
// write. Nothing else can read the held array between tasks. Team, injury
// and other eligibility fields are always read from the live player.
function apHold(fn,day){
  _apOn++;
  _apC=day?.rev===_apRevision?day.list:null;
  try{ return fn(); }
  finally{
    if(day){ day.rev=_apRevision; day.list=_apC; }
    if(--_apOn<=0){ _apOn=0; _apC=null; }
  }
}
function apWalk(P){ const a=[]; for(const k in P)a.push(P[k]); return a; }
function apList(){ if(!_apOn)return null; const P=G&&G.players; if(!P)return null; if(_apC&&_apC.P===P){ if(globalThis.FO_AP_VERIFY){ const f=apWalk(P), a=_apC.a; if(f.length!==a.length||f.some((p,i)=>p!==a[i])){ (globalThis.FO_AP_BAD=globalThis.FO_AP_BAD||[]).push((typeof dstr==='function'?dstr(G.day):G.day)+' '+String(new Error().stack).split(String.fromCharCode(10)).slice(2,6).join(' < ')); _apC={P,a:f}; return f; } } return _apC.a; } const a=apWalk(P); _apC={P,a}; return a; }
const apVals=()=>{ const A=apList(); return A?A.slice():Object.values(G.players); }; /* same order and content as Object.values(G.players) */
// Group by raw membership, in dictionary order, without caching the eligibility
// rules (projection, military service, international duty). A temporary trade
// suspends both scopes and falls back to the current player.team values.
function rosterFilter(tid,eligible,scope=_rosM){
  if(scope){
    let index=scope.get(rosterFilter);
    if(!index||index.players!==G.players){
      const groups=new Map();
      for(const p of apList()||apWalk(G.players)){
        let list=groups.get(p.team);
        if(!list){ list=[]; groups.set(p.team,list); }
        list.push(p);
      }
      index={players:G.players,groups};
      scope.set(rosterFilter,index);
    }
    const team=index.groups.get(tid);
    return team?team.filter(eligible):[];
  }
  const list=[], all=apList();
  if(all){
    for(let i=0;i<all.length;i++){
      const p=all[i];
      if(p.team===tid&&eligible(p))list.push(p);
    }
  }else{
    const P=G.players;
    for(const k in P){
      const p=P[k];
      if(p.team===tid&&eligible(p))list.push(p);
    }
  }
  return list;
}
function playersOf0(tid){
  const year=G.year+(PROJ_LENS&&period()==='off'?1:0);
  return rosterFilter(tid,p=>!(p.joinY>year)&&!isAway(p)&&!(PROJ_FX&&fUnproven(p)),_rosM||_pofM);
}
function playersOf(tid){
  const scope=_rosM||_pofM;
  if(!scope)return playersOf0(tid);
  const key='p'+tid+':'+(PROJ_LENS?1:0)+(PROJ_FX?1:0);
  return rosterMemo(key,()=>playersOf0(tid),scope);
}
const awayOf=tid=>rosterFilter(tid,p=>!(p.joinY>G.year)&&isAway(p));
const domestic=tid=>playersOf(tid).filter(p=>!p.foreign);
/* 구단이 돈을 주는 선수(계약 기준): 국가대표 차출로 잠시 빠진 선수도 소속 선수로 연봉·샐러리캡·선수 수에 넣는다. 군 복무 중인 선수만 지급에서 뺀다.
   playersOf·domestic은 '지금 경기에 뛸 수 있는 선수'라 계약·돈 계산에는 쓰지 않는다 */
function ownedOf(tid,d=G.day){
  return rosterMemo('o'+tid+':'+d,()=>rosterFilter(tid,p=>!(p.joinY>G.year)&&!milOn(p,d)));
}
const domPayOf=tid=>ownedOf(tid).filter(p=>!p.foreign);
/* 다음 시즌(s) 상한 전망: 그 시즌 정규시즌에 연봉을 받는 선수만(시즌 전체 복무·시즌 뒤 전역은 빼고, 개막 전 전역은 넣는다, 검수 11-09zk) */
const milCapOut=(p,s)=>payFrac(p,s)<=0;
/* cafe 12-17 (78원): military service suspends the contract. The club pays nothing (payYear prorates by payFrac) and the salary is out of the cap
   (ownedOf/domPayOf/capPay skip him in season; winter projections skip a season he serves in full). Screens read these so the player sheet,
   salary table and team share say what the cap total does. Same for every club. Read only, no RNG */
const milPayOff=p=>!!p&&!p.foreign&&p.team!=null&&milServing(p);
function milCapOutNow(p){ if(!p||p.foreign||p.team==null)return false; const s=sponSeason(); return preSeason(s)?milCapOut(p,s):milServing(p); } /* the same pool capInfo uses */
function milCapTxt(p){ const out=milCapOutNow(p), off=milPayOff(p); if(!out&&!off)return ''; const m=milPeriod(p), end=m?dmdY(m.until):'';
  if(!off)return `${sponSeason()}시즌 군 복무로 제외`;
  return out?`군 복무 중 제외 · 연봉 지급 정지${end?`(${end} 전역 뒤 다시 포함)`:''}`:`군 복무 중 연봉 지급 정지 · ${sponSeason()}시즌 상한 전망에는 포함(${end} 전역)`; }
function domPayNext0(tid,s){
  const year=Math.max(s??G.year,G.year);
  return rosterFilter(tid,p=>!p.foreign&&!(p.joinY>year)&&!milCapOut(p,s));
}
const domPayNext=(tid,s)=>rosterMemo('dpn'+tid+':'+s,()=>domPayNext0(tid,s));
const forPayOf=tid=>ownedOf(tid).filter(p=>p.foreign);
const payroll=tid=>sum(domPayOf(tid).map(p=>p.sal));
