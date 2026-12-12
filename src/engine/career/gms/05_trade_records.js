/* 트레이드 기록과 성적표 */
const warSoFar=(p,y)=>{ const h=seasonTotal(p,y,'1군'); return h?warOf(h,p):0; };
/* 우리 구단 기여: 그 구단 소속으로 낸 1군 기록만(시즌 중 이적하면 이전 구단 기록은 빼고) */
function clubWar(p,tid,y0){ const ys=[...new Set(p.hist.filter(h=>h.src!=='import'&&h.lvl==='1군'&&!h.y2&&h.t===tid&&h.y>=(y0||0)).map(h=>h.y))]; let w=0; for(const y of ys){ const h=seasonTotalT(p,y,'1군',tid); if(h)w+=warOf(h,p); } return {ys,w}; }
function tradeSnap(ids){ const o={byTeam:{},ages:{}}; for(const id of ids){ const p=G.players[id]; if(!p)continue; if(Number.isFinite(p.age))o.ages[id]=p.age; o[id]=warSoFar(p,G.year); const T=o.byTeam[id]={}; for(const h of p.hist)if(h.y===G.year&&h.lvl==='1군'&&!h.y2&&h.t!=null){ const r=seasonTotalT(p,G.year,'1군',h.t); T[h.t]=r?warOf(r,p):0; } } return o; }
/* 트레이드 이후 WAR: 은퇴 등으로 목록에서 빠진 선수는 보관 기록(G.arch)으로 계속 센다(은퇴했다고 지난 거래 평가가 바뀌지 않게) */
/* tid가 있으면 그 구단 소속으로 낸 기록만(거래 뒤 제3 구단으로 옮겨 낸 성적은 그 거래 몫이 아니다, 검수 11-09w) */
function warSince(id,y,snap,tid,end){ const yE=end!=null?Math.min(G.year,end):G.year; const p=G.players[id]; if(!p){ const a=G.arch&&G.arch[id]; if(!a)return 0; let w=0; for(const r of a.rows)if(r.y>=y&&r.y<=yE&&(tid==null||r.t===tid))w+=r.war||0; return w-(tid==null?(snap&&snap[id]||0):(snap&&snap.byTeam&&snap.byTeam[id]&&snap.byTeam[id][tid]||0)); } if(tid!=null){ let w=0; for(let yy=y;yy<=yE;yy++){ const h=seasonTotalT(p,yy,'1군',tid); if(h)w+=warOf(h,p); } return w-(snap&&snap.byTeam&&snap.byTeam[id]&&snap.byTeam[id][tid]||0); } let w=0; for(let yy=y;yy<=yE;yy++)w+=warSoFar(p,yy); return w-(snap&&snap[id]||0); }
/* 트레이드 성과는 그 거래로 시작한 소속 기간만 센다(외부 검수 11-17 #197): 거래 뒤 선수가 처음 그 구단을 떠나면(트레이드·방출·FA로 다른 구단·해외) 그해까지만.
   다른 구단을 거쳐 FA 등으로 돌아와 낸 성적은 그 거래 몫이 아니다. tr.end[선수ID]=마지막으로 셀 시즌(1~2월에 떠나면 지난 시즌) */
function trTo(tr,id){ return tr.to&&tr.to[id]!=null?tr.to[id]:tr.with; } /* where our given player went (a three-way deal can send him to the second club) */
function trClub(tr,id){ return (tr.gi||[]).includes(id)?(tr.me??G.user):(tr.go||[]).includes(id)?trTo(tr,id):null; }
const trLeft=(f,t,club)=>f!==t&&(f===club||t!==club); /* 그 구단에서 나가거나, 이미 그 구단 밖에서 다른 곳으로 옮겼다 */
function trEndY(tr,y,d){ let e=y; if(d!=null){ const o=dobj(d); if(o.y===y&&o.m<=2)e=y-1; } return Math.max(tr.y,e); }
function trStintMove(p,from,to){ if(!p||from===to)return; for(const tr of G.trades||[]){ if(!tr.gi||(tr.end&&tr.end[p.id]!=null))continue; const c=trClub(tr,p.id); if(c==null||!trLeft(from??null,to??null,c))continue; if(tr.y>G.year||(tr.y===G.year&&tr.d!=null&&tr.d>G.day))continue; (tr.end=tr.end||{})[p.id]=trEndY(tr,G.year,G.day); } }
/* 예전 저장 수리: 인물 이력부(G.plog)·이동 기록(G.moves)에서 거래 뒤 첫 이탈을 찾고, 없으면 시즌 기록 줄의 소속으로 찾는다. 찾은 것만 적어 두 번 불러도 같다(난수 없음) */
function trStintFix(){ let n=0; for(const tr of G.trades||[]){ if(!tr.gi)continue; for(const id of [...tr.gi,...(tr.go||[])]){ if(tr.end&&tr.end[id]!=null)continue; const c=trClub(tr,id); if(c==null)continue;
    const e=trStintEnd(tr.y,tr.d,id,c); if(e!=null){ (tr.end=tr.end||{})[id]=e; n++; } } } return n; }
/* Last season that counts for player id received by club c in a trade on (y,d): first move away found in G.plog/G.moves, else from his season lines; null while still there.
   mv: optional moves of this player [{y,d,f,t}] (the trade history page passes an index built once). Shared by trStintFix and the history page (09b_trade_archive) */
function trStintEnd(y,d,id,c,mv){ const tr={y}; const aft=e=>e.y>y||(e.y===y&&d!=null&&e.d!=null&&e.d>=d);
    const M=(mv||[...((G.plog&&G.plog.p&&G.plog.p['pl:'+id])||[]).filter(e=>e.k==='move').map(e=>({y:e.y,d:e.d,f:e.f??null,t:e.t??null})),...(G.moves||[]).filter(m=>m.pid===id).map(m=>({y:m.y,d:m.d,f:m.from??null,t:m.to??null}))]).filter(aft).sort((a,b)=>a.y-b.y||(a.d??0)-(b.d??0));
    const mv1=M.find(e=>trLeft(e.f,e.t,c)); let e=mv1?trEndY(tr,mv1.y,mv1.d):null;
    if(e==null){ const p=G.players[id], a=G.arch&&G.arch[id]; const rows=p?(p.hist||[]).filter(h=>!h.y2&&h.t!=null):a?(a.rows||[]).filter(r=>r.t!=null):[]; const Y=[...new Set(rows.map(h=>h.y).filter(yy=>yy>=y))].sort((a,b)=>a-b);
      for(const yy of Y){ const R=rows.filter(h=>h.y===yy); if(yy===y){ const i=R.findIndex(h=>h.t===c); if(i>=0&&R.slice(i+1).some(h=>h.t!==c)){ e=yy; break; } continue; } if(R.some(h=>h.t!==c)){ e=R[0].t===c?yy:Math.max(y,yy-1); break; } } }
    return e; }
/* 지명권 원구단은 당시 명시된 메타만 쓴다. 옛 저장에 원구단이 없으면 추정 연결하지 않는다. */
function pkDrafted(y,k){ const [rd,o,ky]=k.split(':').map(Number); if(Number.isFinite(ky))y=ky; /* 그다음 드래프트 지명권은 열쇠에 연도가 있다 */ const picks=G.draft&&G.draft.y===y?G.draft.picks||[]:[], rows=(G.dlog||{})[y]||[];
  const ids=new Map(); for(const p of Object.values(G.players).concat(Object.values(G.arch||{})))if(p&&p.draft&&p.draft.y===y)ids.set(p.id,{id:p.id,rd:p.draft.rd,from:p.draft.from,tid:p.draft.tid,meta:true});
  for(const r of rows){ const old=ids.get(r.id); ids.set(r.id,{...(old||{}),id:r.id,rd:r.rd,from:r.from??(old&&old.from),tid:r.t,meta:!!(old&&old.meta)}); }
  for(const p of picks)if(p.pid>0){ const old=ids.get(p.pid)||{}; ids.set(p.pid,{...old,id:p.pid,rd:p.rd,from:p.from??old.from,tid:p.tid,meta:true}); }
  /* 원구단이 비면 지명 구단으로 보는 건 선수 draft 메타·진행 중 지명 행이 있을 때만. 원구단 없는 옛 dlog 행만으로는 연결하지 않는다(검수 11-10 회귀 방지) */
  const hit=[...ids.values()].find(d=>d.rd===rd&&(d.from!=null?d.from:d.meta?d.tid:undefined)===o); return hit?hit.id:null; }
function tradeReport(tr){ if(!tr.gi)return null; const me=tr.me??G.user; const K=tr.pkk||{}; const dp=L=>(L||[]).map(k=>pkDrafted(K.y,k)).filter(id=>id!=null);
  const E=id=>tr.end&&tr.end[id]!=null?tr.end[id]:null; const got=sum([...tr.gi,...dp(K.get)].map(id=>warSince(id,tr.y,tr.snap,me,E(id)))), gave=sum([...tr.go,...dp(K.give)].map(id=>warSince(id,tr.y,tr.snap,trTo(tr,id),E(id)))); return {got,gave,net:got-gave}; } /* 받은·준 지명권으로 뽑은 신인도 성과에(검수 11-09w) */
function tradeGrade(tid,give,get,cash,pk){ const U=team(G.user); pk=pkNorm(pk); const d=stackIn(get.map(id=>tval(U,G.players[id],'in')))-sum(give.map(id=>tval(U,G.players[id],'out')))-(cash||0)/250+sum(pk.get.map(k=>pkVal(U,k)))-sum(pk.give.map(k=>pkVal(U,k))); /* 지명권도 등급에(검수 11-06) */ /* cash: 우리가 낸 현금(+) 받은 현금(-). 10억이면 4점 */ return d>=8?'A':d>=3?'B':d>=-3?'C':d>=-8?'D':'F'; }
/* Trade re-evaluation (cafe 11-28 단비동: "trade opinion is mostly negative; re-judge successful trades later").
   The press grade above is a value comparison at signing. One season later (settlement of the season after the trade year)
   the press re-judges with what actually happened: 1st-team WAR the players we got produced for us vs what the players we gave
   produced for the other club, over the trade year (after the deal: team-filtered lines) and the following season.
   Deterministic, no RNG; only the GM's own trades (G.trades), so AI parity is unaffected. Stored as tr.re = {y, g, wi, wo}. */
function tradeWarFor(id,tid,ys){ const p=G.players[id]; let w=0; for(const y of ys){ let h=null; if(p)h=seasonTotalT(p,y,'1군',tid); else { const a=(G.arch||{})[id]; try{ const x=a&&archSeason(a,y); if(x&&(x.t==null||x.t===tid))h=x; }catch(e){} } if(h)w+=warOf(h,p||{id,arch:(G.arch||{})[id],isP:(G.arch||{})[id]?.isP,r:{}})||0; } return w; }
const reGrade=d=>d>=2?'A':d>=.5?'B':d>-.5?'C':d>-2?'D':'F'; /* net WAR over about 1.5 seasons: +2 is a clear win (cafe 12-12 마스터쉐프: +2.8 vs 0.0 was graded B) */
function tradeReeval(tr,y){ if(!tr||tr.re||tr.y!==y-1)return null; const U=tr.me??G.user, ys=[y-1,y];
  const wi=Math.round(sum((tr.gi||[]).map(id=>tradeWarFor(id,U,ys)))*10)/10, wo=Math.round(sum((tr.go||[]).map(id=>tradeWarFor(id,tr.with,ys)))*10)/10;
  tr.re={y,d:G.day,g:reGrade(wi-wo),wi,wo}; return tr.re; }
function tradeReevalNews(tr){ const R0=tr.re; if(!R0||(tr.me??G.user)!==ME())return; const g0=tr.grade||'C', up='AB'.includes(R0.g)&&!'AB'.includes(g0), dn='DF'.includes(R0.g)&&!'DF'.includes(g0);
  const gets=(tr.get||[]).join('·'), gives=(tr.give||[]).join('·');
  news('구단',up?`1년 뒤 다시 본 트레이드: "${gets} 영입은 성공작"`:dn?`1년 뒤 다시 본 트레이드: "${gives}을(를) 너무 쉽게 내줬다"`:`1년 뒤 다시 본 트레이드: ${gets} ↔ ${gives}`,
    `${tr.y}년 ${tname(tr.with)}와(과)의 트레이드를 지난 두 시즌 실제 기록으로 다시 평가했습니다. 데려온 선수 WAR ${R0.wi.toFixed(1)}(우리 팀에서), 내준 선수 WAR ${R0.wo.toFixed(1)}(상대 팀에서). 당시 평점 ${g0} → 재평가 ${R0.g}.`,0,{tid:G.user}); }
