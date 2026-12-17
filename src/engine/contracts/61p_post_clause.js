/* ===== Posting clause (owner 12-17, cafe: players under multi-year deals kept demanding posting) =====
   Owner decision: a player still under a multi-year contract does not demand posting. If he wants to go abroad he should not sign a multi-year deal,
   or the GM writes a posting clause (포스팅 특약) into the contract.
   - Protected: at the posting window (winter, after the stove decrement) the contract still has 2+ seasons left (p.faC && p.yrs>1) and no open clause.
     One season left (the final contract year) or annual/reserve players: the usual rules (35_abroad postingSeason).
   - Clause p.postC={n,y,tid,sy}: '계약 n년차 이후 요청 가능' = from the winter after contract season n (year y) the player may ask under the usual rules.
     Refusing such a request breaks the clause (strongest refusal penalty, clause removed). It moves with the contract (trade, 2nd draft, waiver).
   - Overseas will: p.mlb, else the scouted p.rsMlb, else the personality estimate (amb-4)*3 (the mean of mlbOf, no RNG, no state written).
     want = will + postPull + postStar (same sum as postWant). lv 0 does not care, lv1 asks a little more per blocked winter, lv2 more,
     lv3 (will 50+ and want 62+) refuses a deal that blocks an open posting winter without any clause.
   - Same functions for the user and AI clubs (extJudge, aiExtNeg, aiExtTerms). Off during WORLD_BUILD so the new-game world matches main. */
const POSTC_RATE=[0,.02,.05,.05], POSTC_CAP=[0,.06,.15,.15];
function postClause(p){ const C=p&&p.postC; return !!C&&C.tid===p.team&&!!p.faC&&(p.yrs||0)>0; }
function postClauseOpen(p){ return postClause(p)&&G.year>=p.postC.y; }
/* under a multi-year deal without an open clause: no posting demand */
function postProt(p){ return !WORLD_BUILD&&!!p&&!p.foreign&&!!p.faC&&(p.yrs||0)>1&&!postClauseOpen(p); }
const postClauseTxt=p=>postClause(p)?`포스팅 특약 (${p.postC.n}년차~)`:'';
function postWill(p){ if(p.mlb!=null)return p.mlb; if(p.rsMlb!=null)return p.rsMlb; const a=p.pers?p.pers.amb:clamp(Math.round(11+hn('pers:amb',p.id)*3.8),3,20); return clamp(Math.round((a-4)*3),0,70); }
function postAmbLv(p){ if(!p||p.foreign)return 0; const m=postWill(p), w=m+postPull(p)+postStar(p); return w>=52?(m>=50&&w>=62?3:2):w>=44?1:0; }
const postAmbTxt=lv=>['낮음','보통','강함','매우 강함'][lv]||'낮음';
/* first season of a multi-year deal agreed now (same rule as offerExtension0 and ngtSeasons) */
function postSy(){ return (G.rolled===G.year&&G.day>=KD(11,1))||period()==='pre'?ctSeason():G.year+1; }
/* contract winters k (1..years) at which he would meet the posting service/age rules (35_abroad postApplyWhy) */
function postWinters(p,years,sy){ const L=[]; if(!p||p.foreign||WORLD_BUILD)return L; try{ if(postDone(p)||ovsBeen(p))return L; }catch(e){ return L; }
  sy=sy??postSy(); const last=G.rolled===G.year?G.year:G.year-1, svc=p.svc||0;
  for(let k=1;k<=(years||1);k++){ const wy=sy+k-1; if(svc+(wy-last)>=postSvc()&&p.age+(wy-G.year)<=32)L.push(k); } return L; }
/* clause years that change something: open winters that the deal would otherwise protect (2+ seasons still left after them) */
function postClauseNs(p,years,sy){ return postWinters(p,years,sy).filter(k=>k<=(years||1)-2); }
const postClauseOk=(p,years,n,sy)=>n>0&&postClauseNs(p,years,sy).includes(n);
/* longest deal that protects no open winter (no clause needed) */
function postFreeYears(p,sy){ const W=postWinters(p,EXT_YMAX,sy); return W.length?W[0]+1:EXT_YMAX; }
/* what the player asks for the winters the deal blocks: c = demand premium, no = refuses without a clause */
function postCost(p,years,n,sy){ const Z={c:0,no:false,lv:0,b:0}; if(!p||WORLD_BUILD||(years||1)<3)return Z; const lv=postAmbLv(p); if(!lv)return Z;
  const ns=postClauseNs(p,years,sy); if(!ns.length)return {...Z,lv}; const ok=n>0&&ns.includes(n); const b=ok?ns.filter(k=>k<n).length:ns.length; if(!b)return {...Z,lv};
  return {c:Math.min(POSTC_CAP[lv],POSTC_RATE[lv]*b),no:lv>=3&&!ok,lv,b}; }
/* AI clause choice (same values as ours): a club that wants to keep him locked (win/next/star) pays the premium and grants only the latest clause
   when he refuses otherwise; other clubs grant the earliest clause and pay no premium */
function aiPostClauseN(p,t,years){ if(WORLD_BUILD||!p||!t)return 0; const c0=postCost(p,years,0); if(!c0.c&&!c0.no)return 0; const ns=postClauseNs(p,years); if(!ns.length)return 0;
  let pl='next'; try{ pl=planOf(t)||'next'; }catch(e){} const keep=pl==='win'||pl==='next'||pl==='star'; return keep?(c0.no?ns[ns.length-1]:0):ns[0]; }
/* an old one-winter clause (year y) as the new clause: contract season of y from the contract's length and seasons left */
function postClauseFromY(p,y,tid){ const sy=ctSeason()-Math.max(0,(p.cyrs||p.yrs||1)-(p.yrs||1)); return {n:Math.max(1,y-sy+1),y,tid,sy}; }
function postClauseSet(p,n,sy,years){ delete p.postC; if(!(n>0)||n>(years||1)-2||p.team==null)return; p.postC={n,y:sy+n-1,tid:p.team,sy}; }
/* Load repair (12-17): old contract clauses (postPromiseC = one fixed winter) become the new clause from that winter on; posting requests
   still open from players who are now protected are withdrawn quietly (no mood or press change). Existing multi-year deals get no clause.
   No RNG, idempotent. */
function postClauseMigrate(){ if(!G||!G.players)return 0; let n=0;
  for(const p of Object.values(G.players)){ if(!p||p.postPromiseC==null)continue;
    if(p.postPromiseC===p.postPromise&&p.postPromiseT===p.team&&p.faC&&(p.yrs||0)>0&&!p.postC){ p.postC=postClauseFromY(p,p.postPromiseC,p.team); delete p.postPromise; delete p.postPromiseT; }
    delete p.postPromiseC; n++; }
  for(const e of G.evs||[]){ if(e.k!=='post'||e.done)continue; const p=G.players[e.data?.pid]; if(!p||p.postPromise===G.year||!postProt(p))continue;
    e.void=true; postCloseRequest(e,'다년 계약 기간이라 선수가 포스팅 요청을 거둬들였습니다.'); n++; }
  return n; }
