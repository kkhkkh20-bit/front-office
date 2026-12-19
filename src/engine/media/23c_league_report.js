/* OOTP 12-02 league report (리그 > 통계 > 리그 리포트). Our front office's view of the league, all read-only and RNG-free:
   - position ranks: posStrength (our scouts' current-ability read, same as 구단 전력 지도) ranked per slot; ties share a rank, unread clubs (no public 1st-team record, no scout) stay unranked
   - projected standings: wins so far + remaining games at a blend of Pythagorean record (exp 1.83) and the preseason expectation (40-game prior)
   - top prospects: league players 24 or younger whose potential our scouts/coaches can see (scoutReport ofp), ofp > current
   - farm ranking: each club's best 8 players 24 or younger by our estimate (ofp when seen, else current; unread players left out, empty slots count 30); 'seen' counts potentials we can read
   One memo per game state (day, games, trades, moves); ties break by team id / player id so ranks are deterministic. */
const LR_KEYS=['C','1B','2B','3B','SS','LF','CF','RF','SP','RP'], LR_AGE=24, LR_FARM=8;
let _lrC={k:null};
function lrMemo(name,f){ const k=G.year+':'+G.day+':'+(G.games||[]).length+':'+(G.trades||[]).length+':'+(G.lgTrades||[]).length+':'+(G.mvN||0)+':'+G.user;
  if(_lrC.k!==k||_lrC.g!==G)_lrC={k,g:G,m:{}}; if(!(name in _lrC.m))_lrC.m[name]=f(); return _lrC.m[name]; }
function lrTeams(){ return seaTeams().map(t=>t.id).sort((a,b)=>a-b); }
/* rank per key with shared ranks for equal values; a club our scouts cannot read (null) gets no rank (null) */
function lrRank(ids,val){ const R={}; for(const id of ids){ const v=val(id); R[id]=v==null?null:1+ids.filter(j=>{ const w=val(j); return w!=null&&w>v; }).length; } return R; }
function lrPosRanks(){ return lrMemo('pos',()=>{ const ids=lrTeams(), S={}; for(const id of ids)S[id]=posStrength(rosterList(id));
  const rk={}; for(const id of ids)rk[id]={}; for(const k of LR_KEYS){ const R=lrRank(ids,id=>S[id][k]); for(const id of ids)rk[id][k]=R[id]; }
  return {ids,v:S,rk,n:ids.length}; }); }
/* partner's need bar for the trade builder: our scouts' rank per slot plus the club's own stated needs (teamNeeds, same as needText) */
function trNeedBar(tid){ if(tid==null||!G.teams[tid])return []; const R=lrPosRanks(); if(!R.rk[tid])return []; let w=[]; try{ w=(teamNeeds(tid)||{}).weak||[]; }catch(e){ w=[]; }
  return LR_KEYS.map(k=>({k,rank:R.rk[tid][k],n:R.n,want:w.includes(k)})); }
function lrProj(){ return lrMemo('proj',()=>{ const per=period(), ids=lrTeams(), live=(per==='season'||per==='post')&&!!(G.sea&&G.sea.rec&&(G.sea.y??G.year)===G.year);
  const games=seasonG(), A={}; let av=0; if(!live){ for(const id of ids)A[id]=projRating(id,true); av=avg(ids.map(id=>A[id])); }
  const rows=ids.map(id=>{ const t=team(id), r=(live&&G.sea.rec[id])||{w:0,l:0,t:0}, g=r.w+r.l+(r.t||0), L=live?((G.sea.tl||[])[id]||[]):[];
    const rs=sum(L.map(x=>x[1]||0)), ra=sum(L.map(x=>x[2]||0)), p0=live?(t.expW??.5):clamp(.5+(A[id]-av)*.03,.36,.64);
    const py=rs+ra>0?Math.pow(rs,1.83)/(Math.pow(rs,1.83)+Math.pow(ra,1.83)):null, gp=L.length, str=py==null?p0:(gp*py+40*p0)/(gp+40);
    const rem=per==='post'?0:Math.max(0,games-g), pw=r.w+rem*str, pl=r.l+rem*(1-str);
    return {tid:id,w:r.w,l:r.l,t:r.t||0,g,rs,ra,py,p0,str,pw,pl}; });
  rows.sort((a,b)=>b.pw-a.pw||b.str-a.str||a.tid-b.tid); rows.forEach((x,i)=>x.rank=i+1); return {live,rows,games}; }); }
function lrYouth(){ return lrMemo('young',()=>{ const ids=new Set(lrTeams()), L=[]; for(const p of Object.values(G.players)){ if(p.team==null||!ids.has(p.team)||p.foreign||p.age>LR_AGE||p.joinY>G.year)continue;
    const rp=scoutReport(p); if(!rp)continue; L.push({id:p.id,tid:p.team,age:p.age,cur:rp.cur??null,ofp:rp.cur==null?null:rp.ofp??null}); }
  return L.sort((a,b)=>a.id-b.id); }); }
function lrProspects(n){ const Y=lrYouth(); const L=Y.filter(x=>x.ofp!=null&&x.cur!=null&&x.ofp>x.cur).sort((a,b)=>b.ofp-a.ofp||b.cur-a.cur||a.age-b.age||a.id-b.id);
  return {list:L.slice(0,n||20).map((x,i)=>({...x,rank:i+1})),hidden:Y.filter(x=>x.ofp==null).length}; }
function lrFarm(){ return lrMemo('farm',()=>{ const ids=lrTeams(), Y=lrYouth(), rows=ids.map(id=>{ const L=Y.filter(x=>x.tid===id&&(x.ofp??x.cur)!=null).map(x=>({...x,est:x.ofp??x.cur})).sort((a,b)=>b.est-a.est||a.id-b.id).slice(0,LR_FARM);
    const v=L.map(x=>x.est); while(v.length<LR_FARM)v.push(30); return {tid:id,score:L.length?Math.round(avg(v)*10)/10:null,seen:L.filter(x=>x.ofp!=null).length,top:L.length?L[0].id:null,n:L.length}; });
  const R=lrRank(ids,id=>rows.find(r=>r.tid===id).score); rows.forEach(r=>r.rank=R[r.tid]); rows.sort((a,b)=>(a.rank??99)-(b.rank??99)||a.tid-b.tid); return rows; }); }
