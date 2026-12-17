/* ===== 데이터: 구단 득실점·피타고리안, 선수 리그 백분위, 전력분석팀 월간 데이터 보고 =====
 정규시즌 경기 기록(G.sea.tl: [승패 부호, 득점, 실점, 홈, 상대, 날짜])과 선수 시즌 기록·공개 트래킹만 쓴다(숨은 능력은 쓰지 않음) */
function teamRuns(tid){ const L=((G.sea&&G.sea.tl)||[])[tid]||[]; const rs=sum(L.map(x=>x[1])), ra=sum(L.map(x=>x[2])); const w=L.filter(x=>x[0]>0).length, l=L.filter(x=>x[0]<0).length, t=L.length-w-l;
  const py=rs+ra?Math.pow(rs,1.83)/(Math.pow(rs,1.83)+Math.pow(ra,1.83)):.5; return {L,g:L.length,rs,ra,w,l,t,py,exW:py*(w+l)}; }
const PCT_B=[['ops','OPS',1],['obp','출루율',1],['iso','순수 장타(ISO)',1],['bbp','볼넷%',1],['kp','삼진%',-1],['ev','평균 타구속도',1,0,1],['hh','강한 타구%',1,0,1],['whiffR','헛스윙%',-1,0,2],['chaseR','볼 스윙%',-1,0,2],['zc','존 안 컨택%',1,0,2],['oaa','OAA',1,0,3],['drs','DRS',1,0,3],['whiff','헛스윙%',-1,1],['chase','볼 스윙%',-1,1],['run','1루 도달(초)',-1,1]];
/* DRS 12-12: index 4 = 3 marks the tracked-defense rows (46d dzSeason of the same season line). Null below 40 chances (catchers: 10 steal attempts), so a DH stays out of the pool */
/* stat-qc 12-17 #3: OAA is outs on tracked balls only, so it needs the 40 chances itself; a catcher in on steal attempts alone keeps DRS but no OAA */
function pctDef(h){ const d=h&&!h.pre?dzSeason(h):null; if(!d||!(d.ch>=40||d.sb+d.cs>=10))return {oaa:null,drs:null}; return {oaa:d.ch>=40?d.oaa:null,drs:d.drs}; }
const PCT_P=[['era','ERA',-1],['whip','WHIP',-1],['kpp','K%',1],['bbpp','BB%',-1],['k9','K/9',1],['bb9','BB/9',-1],['hr9','HR/9',-1]];
/* stat-source 12-12: EV and hard-hit% come from the season's tracked balls in play (46d qb: [n, sum EV, max EV, LA, hard hits per bxHardMin, ...]), not from ratings.
   Index 4 of a PCT row marks these recorded-tracking rows; whiff/chase/run (index 3) stay rating-based estimates. Seasons without tracking give null. */
const PCT_QB_MIN=25;
function pctQb(h,i){ const q=h&&h.qb; if(!q||!(q[0]>=PCT_QB_MIN))return null; return i===1?q[1]/q[0]:q[4]/q[0]*100; }
/* pitch metrics 12-12: batter whiff%, chase% and zone contact% from the season's real pitches (46f G.batPY, pitch-engine plate appearances).
   Index 4 = 2 marks these rows. Below the sample minimum they are null, and the card falls back to the rating-based estimate (whiff/chase). */
function pctPt(p,h){ const id=p.id??p.arch?.id, row=h&&h.y!=null&&id!=null&&(!h.lvl||h.lvl==='1군')?batPitchRow(id,h.y):null, v=k=>{ const x=batPitchValue(row,k); return x==null?null:x*100; }; return {whiffR:v('whiff'),chaseR:v('chase'),zc:v('zc'),zsw:v('zsw'),fpsw:v('fpsw')}; } /* 12-15 zsw/fpsw: Savant card and analysis only, not PCT_B rows */
function pctVals(p,h){ const T=(p.arch?null:trackOf(p))||{}; if(p.isP){ const r=h&&h.outs?pRate(h):null; return {era:r&&r.era,whip:r&&r.whip,kpp:h&&h.bf?h.so/h.bf*100:null,bbpp:h&&h.bf?h.bb/h.bf*100:null,k9:r&&r.k9,bb9:r&&r.bb9,hr9:h&&h.outs?(h.hr||0)*27/h.outs:null,velo:T.velo,rpm:T.rpm,whiff:T.whiff,csw:T.csw,gb:T.gb}; }
  const r=h&&h.pa?bRate(h):null; return {ops:r&&r.ops,obp:r&&r.obp,iso:r&&r.slg-r.avg,bbp:h&&h.pa?h.bb/h.pa*100:null,kp:h&&h.pa?h.so/h.pa*100:null,ev:pctQb(h,1),hh:pctQb(h,4),...pctPt(p,h),...pctDef(h),whiff:T.whiff,chase:T.chase,run:T.run}; }
let _pctC={k:null}, _bxPool={k:null};
const pctQual=(isP,h)=>!!h&&(isP?(h.outs||0)>=60:(h.pa||0)>=50);
/* 비교 집단: 그 시즌 1군 기준을 채운 선수(지금 소속·현역 여부와 상관없이). 리그를 떠난 선수는 보관 기록과 기존 투구 장부로 넣는다(현재 능력 추정 제외) */
/* review 7 (12-12): the first season played out in simulated games (buildWorld plays it before the game opens). Seasons before it are the pre-start
   seasons drawn from ratings (56_past_seasons, h.pre===1): estimates, never real-game percentile or run-value samples. No RNG */
function simY0(){ let m=Infinity; for(const h of (G&&G.history)||[])if(h&&Number.isFinite(+h.y)&&+h.y<m)m=+h.y; return m<Infinity?m:G&&G.startY!=null?G.startY-1:-Infinity; }
const estSeasonY=y=>+y<simY0();
/* One eligible row per player and role, independent of today's primary
   position. Both the season card and player analysis use this peer set. */
function pctPeers(isP,y,qualifies=pctQual){
  const rows=[];
  if(estSeasonY(y))return rows;
  for(const base of Object.values(G.players)){
    if(base.fdPool)continue;
    const p=!!base.isP===isP?base:base.tw&&twOther(base);
    if(!p||!!p.isP!==isP)continue;
    const h=seasonTotal(p,y,'1군');
    if(qualifies(isP,h))rows.push([p,h]);
  }
  for(const [id,a] of Object.entries(G.arch||{})){
    if(G.players[id]||!a)continue;
    const side=!!a.isP===isP?a:a.tw;
    if(!side||!!side.isP!==isP)continue;
    // Restore just this season. Use the same stint merge as a current
    // player so fielding chances, catcher throws and contact maxima survive.
    const hist=(side.rows||[]).filter(h=>h.y===y).map(h=>({...archFull(h),lvl:'1군'}));
    // Some older saves kept full native lines here. seasonTotal excludes
    // imports and multi-year summaries just as it does for active players.
    for(const h of side.preStats||[])if(h?.y===y&&!h.pre)hist.push(h);
    if(!hist.length)continue;
    const h=seasonTotal({hist},y,'1군');
    if(qualifies(isP,h))rows.push([{isP,arch:side,id:a.id??id},h]);
  }
  return rows;
}
// Tracking uses 40 batted balls or fielding chances, independent of the
// plate appearance and innings cutoffs on the season percentile card.
function bxPool(y){
  const k=[y,G.day,G.games?.length||0,Object.keys(G.players).length,Object.keys(G.arch||{}).length].join(':');
  if(_bxPool.g===G&&_bxPool.k===k)return _bxPool.v;
  const B=[],P=[],D=[];
  const tracked=(isP,h)=>!!h&&(h[isP?'qp':'qb']?.[0]>=40||!isP&&!!h.dz);
  for(const isP of [false,true])for(const [,h] of pctPeers(isP,y,tracked)){
    const s=bxStats(h,isP);
    if(s&&s.n>=40)(isP?P:B).push(s);
    if(!isP){
      const d=dzSeason(h);
      if(d&&d.ch>=40)D.push(d);
    }
  }
  const v={B,P,D};
  _bxPool={k,g:G,v};
  return v;
}
function pctPool(isP,y){
  if(estSeasonY(y))return [];
  const k=G.day+':'+y+':'+isP+':'+(G.games||[]).length+':'+Object.keys(G.players).length+':'+Object.keys(G.arch||{}).length;
  if(_pctC.k===k&&_pctC.g===G)return _pctC.v;
  const L=pctPeers(isP,y).map(([p,h])=>pctVals(p,h));
  _pctC={k,v:L,g:G}; return L; }
function leaguePercentile(values,value,dir){
  if(values.length<15)return null;
  const below=values.filter(x=>dir>0?x<value:x>value).length, eq=values.filter(x=>x===value).length;
  return Math.round((below+eq/2)/values.length*100);
}
function pctOf(p,k,v,y){ const M=(p.isP?PCT_P:PCT_B).find(x=>x[0]===k); if(!M||v==null||!isFinite(v))return null; const all=pctPool(!!p.isP,y).map(x=>x[k]).filter(x=>x!=null&&isFinite(x)); return leaguePercentile(all,v,M[2]); }
/* 월간 팀 성적 보고서(19c teamReport) 첨부 수치: 보낼 때 구단·작성자·수치를 고정한다. 이직·분석원 채용·새 시즌 뒤에도 보낸 날 보고서 그대로(검수 11-09zg)
   T: [구단, 승, 패, 경기, 득점, 실점](기준일까지), L: 그 구단 경기 [승패 부호, 득점, 실점, 날짜], S: 분석원이 있을 때만 [구단, OPS, ERA, 도루, 도루 실패, 실책] */
function trpSnap(d,tid){ if(tid==null)tid=G.user; const tl=(G.sea&&G.sea.tl)||[], cut=L=>L.filter(x=>x[5]==null||x[5]<=d);
  const T=G.teams.map(t=>{ const L=cut(tl[t.id]||[]); return [t.id,L.filter(x=>x[0]>0).length,L.filter(x=>x[0]<0).length,L.length,sum(L.map(x=>x[1])),sum(L.map(x=>x[2]))]; });
  const top=tid===G.user&&!G.unemp?[...anaList()].sort((a,b)=>b.skill-a.skill)[0]:null;
  let S=null; if(top){ const B=G.teams.map(()=>Object.assign({},ZB)), P=G.teams.map(()=>Object.assign({},ZP)); for(const z of y1Rows(G.year)){ const X=(z.isP?P:B)[z.h.t]; if(X)for(const k in X)X[k]+=z.h[k]||0; } /* 시즌 중 teamStats와 같은 합계(화면 함수에 기대지 않게 엔진에서) */
    S=G.teams.map(t=>{ const b=B[t.id], q=P[t.id]; return [t.id,b.pa?bRate(b).ops:null,q.outs?pRate(q).era:null,b.sb,b.cs,b.e]; }); }
  return {tid,by:top?top.name:null,T,L:cut(tl[tid]||[]).map(x=>[x[0],x[1],x[2],x[5]]),S}; }
/* 월간 전력 분석 보고(40_analysts dataReport)에 붙는 데이터 줄: 득실·피타고리안·최근 흐름·백분위 상하위 */
function dataLines(){ const me=teamRuns(G.user); if(me.g<10)return [];
  const T=G.teams.map(t=>({t:t.id,s:teamRuns(t.id)})); const rk=(f,desc)=>[...T].sort((a,b)=>desc?f(b.s)-f(a.s):f(a.s)-f(b.s)).findIndex(x=>x.t===G.user)+1;
  const rs=me.rs/me.g, ra=me.ra/me.g, d=me.w-me.exW; const L10=me.L.slice(-10); const w10=L10.filter(x=>x[0]>0).length, l10=L10.filter(x=>x[0]<0).length, t10=L10.length-w10-l10;
  const cg=me.L.filter(x=>Math.abs(x[1]-x[2])===1), cw=cg.filter(x=>x[0]>0).length, cL=cg.filter(x=>x[0]<0).length; /* 접전 원인은 1점 차 경기 승패로 본다(득실 대비 승률 차이를 설명하는 통상 기준, 검수 11-09zg) */
  const cl=`1점 차 접전 ${cw}승 ${cL}패.`+((d>0?cw>cL:cL>cw)?` 접전 승패가 ${d>0?'우리 쪽':'상대 쪽'}으로 쏠렸습니다. 불펜·작전 영향과 함께 봐야 합니다.`:` 접전 성적만으로는 설명되지 않습니다. 점수 차가 큰 경기에서 ${d>0?'크게 진 경기가 득실차를 끌어내렸을':'크게 이긴 경기가 득실차를 끌어올렸을'} 수 있습니다.`)+(d>0?' 시즌이 길어지면 득실차 쪽으로 돌아오는 경우가 많지만 확정할 수는 없습니다.':'');
  const y=G.year; const hits=[], lows=[];
  for(const base of playersOf(G.user))for(const p of base.tw?[base,twOther(base)]:[base]){
    if(!p||p.fdPool)continue;
    const h=seasonTotal(p,y,'1군');
    if(!pctQual(!!p.isP,h))continue;
    const V=pctVals(p,h);
    for(const [k,l,,trk,qb] of (p.isP?PCT_P:PCT_B)){
      if(trk||qb)continue; /* The monthly report keeps box scores only. */
      const pc=pctOf(p,k,V[k],y);
      if(pc==null)continue;
      if(pc>=90)hits.push({p,l,pc});
      if(pc<=10)lows.push({p,l,pc});
    }
  }
  hits.sort((a,b)=>b.pc-a.pc); lows.sort((a,b)=>a.pc-b.pc);
  return [`득실(정규시즌 ${me.g}경기): 경기당 득점 ${rs.toFixed(2)}(리그 ${rk(s=>s.rs/s.g,true)}위) · 실점 ${ra.toFixed(2)}(${rk(s=>s.ra/s.g,false)}위) · 득실차 ${me.rs-me.ra>0?'+':''}${me.rs-me.ra}`,
    `피타고리안 기대 승수 ${me.exW.toFixed(1)}승, 실제 ${me.w}승(${d>=0?'+':''}${d.toFixed(1)}). ${Math.abs(d)<1.5?'득실점만큼 이기고 있습니다.':`득실점보다 ${d>0?'더':'덜'} 이기고 있습니다. ${cl}`}`,
    `최근 10경기 ${w10}승 ${l10}패${t10?` ${t10}무`:''}`,
    `리그 백분위 상위 10%: ${hits.length?hits.slice(0,5).map(x=>`${x.p.name} ${x.l} ${x.pc}`).join(', '):'없음'}`,
    `리그 백분위 하위 10%: ${lows.length?lows.slice(0,5).map(x=>`${x.p.name} ${x.l} ${x.pc}`).join(', '):'없음'}`]; }
