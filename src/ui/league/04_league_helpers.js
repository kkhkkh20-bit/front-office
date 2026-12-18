/* ---------- 리그 집계 도우미 ---------- */
const tlOf=tid=>((G.sea&&G.sea.tl)||[])[tid]||[];
function wlOf(L){ return {w:L.filter(x=>x[0]>0).length,l:L.filter(x=>x[0]<0).length,t:L.filter(x=>x[0]===0).length}; }
function l10Of(tid){ const L=tlOf(tid).slice(-10); return Object.assign(wlOf(L),{n:L.length}); }
function streakOf(tid){ const L=tlOf(tid); if(!L.length)return ''; const s=L[L.length-1][0]; let n=0; for(let i=L.length-1;i>=0&&L[i][0]===s;i--)n++; return s>0?`${n}연승`:s<0?`${n}연패`:`${n}무`; }
function splitOf(tid){ const L=tlOf(tid); const f=h=>{ const r=wlOf(L.filter(x=>x[3]===h)); return `${r.w}-${r.l}${r.t?'-'+r.t:''}`; }; return {home:f(1),away:f(0),rs:sum(L.map(x=>x[1])),ra:sum(L.map(x=>x[2])),n:L.length}; }
function h2hOf(tid,opp){ return wlOf(tlOf(tid).filter(x=>x[4]===opp)); }
const wlStr=r=>`${r.w}-${r.l}${r.t?'-'+r.t:''}`;
const pctStr=(o,L)=>{ if(!(o.w+o.l))return '-'; const p=o.w/(o.w+o.l), t=fmt3(p); if(L&&L.some(x=>x!==o&&x.w+x.l&&fmt3(x.w/(x.w+x.l))===t&&Math.abs(x.w/(x.w+x.l)-p)>1e-9))return p.toFixed(4).replace(/^0/,''); return t; }; /* 셋째 자리까지 같은데 실제 승률이 다르면 넷째 자리까지(카페 11-14: 순위가 뒤바뀐 것처럼 보임) */
// The preseason table also lists new clubs. Only clubs in the archived
// order have a previous finish, even when the table includes 0-0 placeholders.
function priorStandRank(tid){
  const h=G.history?.[G.history.length-1];
  const i=h?.order?.findIndex(o=>(o.tid??o)===tid)??-1;
  return i<0?null:i+1;
}
function standOrder(){ const per=period(); const played=!!(G.sea&&G.sea.y===G.year&&(G.sea.rec||[]).some(r=>r&&r.w+r.l+(r.t||0)>0)); /* opening day already played (Codex review 12-02: table showed last season's order while the header showed today's rank) */ if(per==='season'||per==='post'||preSettle()||played&&per==='pre')return {live:true,y:G.year,order:per!=='season'&&G.ps&&G.ps.order&&G.ps.order.length?regularTieStandOrder(G.ps):standingsNow()}; /* 정규시즌이 끝나면 순위 결정전 결과가 반영된 순서(시드와 같게, 검수 11-06) */ const lh=G.history[G.history.length-1]; return {live:false,y:lh?lh.y:G.year-1,order:lh?lh.order.concat(G.teams.filter(t=>!(t.born>G.year)&&!lh.order.some(o=>o.tid===t.id)).map(t=>({tid:t.id,w:0,l:0,t:0}))):standingsNow()}; } /* 지난 시즌 뒤 들어온 신생 구단도 목록에(89_league_expansion). 단 11월 특별지명으로 들어와 아직 첫 시즌(t.born)이 오지 않은 구단은 끝난 시즌 순위에 넣지 않는다(검수 11-17 #161: 0승 0패 구단) */
/* KBO 최종 순위로 볼 시즌(카페 11-21): 올해 한국시리즈가 끝났으면 올해(결산 전, 보던 중계가 없을 때), 아니면 가장 최근에 끝난 시즌. 한국시리즈 우승팀이 없으면 null(정규시즌 순서가 곧 최종) */
function finalStandSrc(){ const P=G.ps; if(P&&P.done&&P.champ!=null&&(P.order||[]).length&&!(G.last&&G.last.y>=G.year)&&!(typeof spoilG==='function'&&spoilG()))return {y:G.year,order:P.order,champ:P.champ,runner:P.runner,ps:{...(P.res||{}),...(P.lg2?{lg2:1,seedsL:P.seedsL,lgN:P.lgN,...(P.dv?{dv:1}:{}),...lgSnap()}:{})},cur:true}; /* QC 12-17: the two-league format and seeds, so clubs out in the first climax stage read '... 진출' like the archived season */
  const H=histList().reverse().find(h=>h.order&&h.order.length); return H&&H.champ!=null?H:null; }
function finalStandRows(h){ return kboFinalOrder(h).map((o,i)=>{ const tid=o.tid??o, reg=h.order.findIndex(x=>(x.tid??x)===tid)+1; return {o,tid,rank:i+1,reg,regT:seasonTxt(h,tid,reg),ps:psQualified(h,tid),res:h.champ===tid?'한국시리즈 우승':h.runner===tid?'한국시리즈 준우승':(typeof clubSeasonResult==='function'?clubSeasonResult(h,tid):'').replace(/^(정규시즌 종료|포스트시즌 기록 없음)$/,'')}; }); }
/* 결산이 끝난 뒤(다음 시즌)와 개막 전에는 지난 시즌 대신 새 시즌 0승 0패와 예상 순위를 보인다(사용자 11-09). 그 시즌 연도, 아니면 0 */
function preSeasonY(){ const per=period(); if(per==='pre')return G.year; if(per==='off'&&!preSettle()&&G.last&&G.last.y>=G.year)return G.year+1; return 0; }
/* 화면 순위: 승률이 같으면 공동이지만, 순위 결정전으로 갈린 두 팀은 결정전 결과 순서(검수 11-09l) */
function hiddenRegularTie(P,g=typeof spoilG==='function'?spoilG():null){
  return g&&(P?.tbRes||[]).find(x=>x.regular&&x.d===g.day&&[x.w,x.l].includes(g.home)&&[x.w,x.l].includes(g.away));
}
function regularTieStandOrder(P,restoreStats=true){
  const x=hiddenRegularTie(P);
  if(!x)return P.order;
  const order=P.order.slice(), [i,j]=x.rows;
  if(x.swapped)[order[i],order[j]]=[order[j],order[i]];
  if(restoreStats)for(const k of [i,j])order[k]={...order[k],...G.sea.rec[order[k].tid]};
  return order;
}
function stRank(order,tid){ const T=(G.ps&&G.ps.tbRes)||[], id=o=>o.tid??o, i=order.findIndex(o=>id(o)===tid); if(i<0)return 0; if(G.ps?.order?.length&&G.ps.cur?.round!=='tb'&&!G.ps.tbq?.length&&!hiddenRegularTie(G.ps))return i+1; let j=i; while(j>0&&tieOf(order[j-1],order[i])&&!T.some(x=>[x.w,x.l].includes(id(order[j-1]))&&[x.w,x.l].includes(tid)))j--; return j+1; }
/* two-league plan stage 1: a club's place in its own race for screen text. null in a single league or when the table shown is last season's,
   so callers keep their old single-league output untouched. order: the rows the screen already shows (spoiler-safe); default standOrder() */
function uiRace(tid,order,live){ if(!(typeof lg2Split==='function'&&lg2Split()))return null; if(order==null){ const S=standOrder(); order=S.order; live=S.live; } if(live===false||!order||!order.length)return null; return raceInfo(tid,order); }
function uiRaceTxt(tid,old,order,live,short){ const r=uiRace(tid,order,live); return r?(short?r.short:r.label):old; } /* short: '북부 3위' for narrow rows */
const gbOf=(top,o)=>((top.w-o.w)-(top.l-o.l))/2;
const gbStr=v=>v<=0?'-':v.toFixed(1);
function strkPill(tid){ const s=streakOf(tid); if(!s)return ''; return `<span class="strk ${s.includes('승')?'w':s.includes('패')?'l':''}" data-a="go" data-v="league:stand">${s}</span>`; }
function blockNow(){ const r=G.res; G.res=null; const b=blocker(); G.res=r; return b; }

let _tsC=null;
function teamStats(y){ const key=y+':'+G.day+':'+G.games.length; if(_tsC&&_tsC.k===key&&_tsC.g===G)return _tsC.v; /* 다른 세이브면 날짜·경기 수가 같아도 다시 센다(검수 11-06) */
  { const A=G.tsArch&&G.tsArch[y]; if(A&&!(G.sea&&G.sea.y===y&&period()==='season')){ const T=A.map((x,i)=>{ const br=bRate(x.b), pr=pRate(x.p); return {tid:i,b:x.b,p:x.p,g:x.g,rs:x.rs,ra:x.ra,avg:br.avg,obp:br.obp,slg:br.slg,ops:br.ops,era:pr.era,whip:pr.whip,hr:x.b.hr,sb:x.b.sb,so:x.p.so,hra:x.p.hr}; }); _tsC={k:key,v:T,g:G}; return T; } }
  const T=G.teams.map(t=>({tid:t.id,b:Object.assign({},ZB),p:Object.assign({},ZP,{roe:0})}));
  for(const z of y1Rows(y)){ const h=z.h; if(h.t==null||!T[h.t])continue; const X=z.isP?T[h.t].p:T[h.t].b; for(const k in X)X[k]+=h[k]||0; } /* 시즌 중 떠난 선수(보관 기록)도 그 구단 합계에 넣는다(검수 11-06) */
  for(const t of T){ const L=tlOf(t.tid); const cur=G.sea&&G.sea.y===y; t.g=cur?L.length:null; /* 지난 시즌에 올해 경기 수를 붙이지 않는다 */ t.rs=cur?sum(L.map(x=>x[1])):t.b.r; t.ra=cur?sum(L.map(x=>x[2])):null; const br=bRate(t.b), pr=pRate(t.p); Object.assign(t,{avg:br.avg,obp:br.obp,slg:br.slg,ops:br.ops,era:pr.era,whip:pr.whip,hr:t.b.hr,sb:t.b.sb,so:t.p.so,hra:t.p.hr}); }
  _tsC={k:key,v:T,g:G}; return T; }
function rankIn(T,tid,k,asc){ const s=[...T].sort((a,b)=>asc?a[k]-b[k]:b[k]-a[k]); return s.findIndex(x=>x.tid===tid)+1; }
const rkPill=(r)=>`<span class="rk ${r<=3?'hi':r>=8?'lo':''}">${r}위</span>`;

/* The two sides have independent roster overrides. An imported line carries no WAR. */
function recordSideWar(p,h){
  if(!h||h.src==='import')return 0;
  return p.arch?(h.war||0):wOf(h,p);
}
function recordTwoWayWar(p,y,tid=null){
  const base=twReal(p), other=twOther(base);
  const total=q=>tid==null?seasonTotal(q,y,'1군',true):seasonTotalT(q,y,'1군',tid,true);
  return recordSideWar(base,total(base))+(other?recordSideWar(other,total(other)):0);
}

/* 시즌 개인 기록(리그 전체) */
let _prC=null;
/* all: 기록표용. 아웃 없이 실점한 투수·타석 없이 득점·도루한 타자도 넣는다(검수 11-07). 비율 기록은 '-'(null) */
function playerRows(y,all){ const key=y+':'+G.day+':'+G.games.length+(all?':a':''); if(_prC&&_prC.k===key&&_prC.g===G)return _prC.v;
  const has=(p,h)=>p.isP?(h.outs||(all&&((h.bf||0)+(h.er||0)+(h.g||0))>0)):(h.pa||(all&&((h.r||0)+(h.sb||0)+(h.cs||0)+(h.g||0))>0));
  const rr=(p,h)=>p.isP?(h.outs?pRate(h):{ip:0,era:null,whip:null,k9:null,bb9:null}):bRate(h);
  const rows=[]; for(const p of Object.values(G.players)){ const h=seasonTotal(p,y,'1군',true); if(!h||!has(p,h))continue; rows.push({p,h,w:twOther(p)?recordTwoWayWar(p,y):wOf(h,p),r:rr(p,h)}); } for(const p of Object.values(G.players)){ if(!p.tw||!(p.tw.hist||[]).some(r=>r.y===y))continue; const q=twFlat(p); const h=seasonTotal(q,y,'1군',true); if(!h||!has(q,h))continue; rows.push({p:q,h,w:recordTwoWayWar(p,y),r:rr(q,h),tw:1}); } /* Robos 12-05: a two-way player's other side (p.tw.hist) joins records and team leaders */
  for(const id in (G.arch||{})){ if(G.players[id])continue; const q=archP(G.arch[id]), other=twOther(q); for(const p of other?[q,other]:[q]){ const h=seasonTotal(p,y,'1군',true); /* archived imported seasons too (review 12-11) */ if(!h||!has(p,h))continue; rows.push({p,h,w:other?recordTwoWayWar(q,y):wOf(h,p),r:rr(p,h)}); } } /* 시즌 중 리그를 떠난 선수도 그해 기록에 남는다(시상 집계와 같은 대상, 검수 11-06) */
  _prC={k:key,v:rows,g:G}; return rows; }
/* 한 구단 기록만(이적 전 성적을 새 구단에 넘기지 않는다, 검수 11-08): 그해 그 구단에서 뛴 줄만 합친다 */
/* WAR comes only from the rows shown: an imported season (roster file) has none, even when the game's own row of that year is kept (review 12-11) */
function playerRowsT(y,tid,all){ const out=[]; for(const x of playerRows(y,all)){ const p=x.p; let h=null; if(p.hist&&p.hist.some(r=>r.y===y))h=seasonTotalT(p,y,'1군',tid,true); else if(p.arch&&p.arch.rows){ const R=p.arch.rows.filter(r=>r.y===y&&r.t===tid); if(R.length){ h={y,lvl:'1군',t:tid}; for(const k of ARCH_K)h[k]=sum(R.map(r=>r[k]||0)); } } if(!h)continue; if(!(p.isP?(h.outs||(all&&(h.bf||h.er||h.g))):(h.pa||(all&&(h.r||h.sb||h.cs||h.g)))))continue; out.push({p,h,w:twOther(twReal(p))?recordTwoWayWar(p,y,tid):recordSideWar(p,h),r:p.isP?(h.outs?pRate(h):{ip:0,era:null,whip:null,k9:null,bb9:null}):bRate(h)}); } return out; }
function qualOf(tid){ const r=G.sea.rec[tid]; const g=r?r.w+r.l+(r.t||0):0; return g; }
function isQual(x,y){ return x.p.isP?(x.h.outs||0)>=3&&qualIP(x.p,x.h,y):(x.h.pa||0)>=3&&qualPA(x.p,x.h,y); } /* 시상·타이틀과 같은 도우미: 가장 많이 뛴 구단, 그 시즌 실제 팀 경기 수(검수 11-09zz) */

