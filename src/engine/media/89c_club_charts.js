/* ===== Club analytics data (owner 12-06 "구단별 통계 등 다양한 차트" → "실제 구단이 쓸만하게"): read-only builders for the 기록·차트 tab =====
 Sources only, nothing invented: season game log G.sea.tl ([sign, rs, ra, home, opp, day, hrFor, hrAgainst]), daily rank snapshots G.sea.rh
 ([day, rank[], (w-l)[]]), 1군 season rows (y1Rows / seasonTotalT / G.arch; batted-ball arrays qb/qp, fielding fd, roe), player game logs p.gl
 (starter flag per appearance), player platoon/home-away splits p.spl, archived team totals G.tsArch, finished seasons G.history.
 No RNG, no G writes: lazy WAR memos (p.pw) are put back. Same data for every club. wOBA/wRC+ reuse wobaOf/wrcPlus (02_records). */
const CCH_PY=1.83; /* Pythagorean exponent (same as teamRuns, 89_data_report) */
const cchSum=(a,b)=>{ if(!Array.isArray(b))return a; for(let i=0;i<b.length;i++)a[i]=(a[i]||0)+(+b[i]||0); return a; };
const cchPy=(rs,ra)=>rs+ra>0?Math.pow(rs,CCH_PY)/(Math.pow(rs,CCH_PY)+Math.pow(ra,CCH_PY)):.5;
/* season year whose game log is on hand (current season), else 0 */
function cchSeasonY(){ const S=G.sea; return S&&S.y!=null&&(S.tl||[]).some(L=>L&&L.length)?S.y:0; }
/* raw team totals for every club in year y: live season from 1군 rows (+ batted ball, fielding, ROE) and the game log; finished season from G.tsArch */
function cchRaw(y){ const cur=!!(G.sea&&G.sea.y===y&&(G.sea.tl||[]).some(L=>L&&L.length)), A=G.tsArch&&G.tsArch[y];
  if(!cur&&A)return {live:false,T:A.map((x,i)=>({tid:i,b:Object.assign({},ZB,x.b),p:Object.assign({},ZP,x.p),g:x.g||0,rs:x.rs!=null?x.rs:x.b.r,ra:x.ra!=null?x.ra:null,qb:null,qp:null,fd:null,roe:null})).filter(t=>G.teams[t.tid])};
  const T=G.teams.map(t=>({tid:t.id,b:Object.assign({},ZB),p:Object.assign({},ZP),qb:[],qp:[],fd:{},roe:0,pe:0}));
  for(const z of y1Rows(y)){ const h=z.h; if(h.t==null||!T[h.t])continue; const t=T[h.t], X=z.isP?t.p:t.b; for(const k in X)X[k]+=h[k]||0;
    if(z.isP){ cchSum(t.qp,h.qp); t.roe+=h.roe||0; t.pe+=h.e||0; } else cchSum(t.qb,h.qb);
    if(h.fd)for(const pos in h.fd){ const r=t.fd[pos]||(t.fd[pos]={g:0,o:0,po:0,a:0,e:0}); for(const k of ['po','a','e','o'])r[k]+=h.fd[pos][k]||0; } }
  const tl=(G.sea&&G.sea.tl)||[]; for(const t of T){ const L=cur?tl[t.tid]||[]:[]; t.g=L.length; t.rs=cur?sum(L.map(x=>x[1])):t.b.r; t.ra=cur?sum(L.map(x=>x[2])):null; }
  return {live:cur,T}; }
/* metric definitions. dir: 1 higher is better, -1 lower is better. f: format kind (r3 .262, f2 4.30, f1, i, p1 percent, kmh) */
const CCH_M={
  woba:['wOBA','r3',1,'가중 출루율. 볼넷·사구·단타·2루타·3루타·홈런에 득점 가치만큼 가중치(0.69·0.72·0.89·1.27·1.62·2.10)를 주어 (타수+볼넷+사구+희생플라이)로 나눈 값. 선수 기록 화면과 같은 식입니다.'],
  wrc:['wRC+','i',1,'조정 득점 창출력. 100이 리그 평균이고 120이면 평균보다 20% 더 많은 득점을 만든다는 뜻. (wOBA−리그 wOBA)/wOBA 스케일 + 리그 타석당 득점을 리그 타석당 득점으로 나눈 값. 구장 보정은 없습니다.'],
  opsp:['OPS+','i',1,'100 × (출루율/리그 출루율 + 장타율/리그 장타율 − 1). 100이 리그 평균. 구장 보정은 없습니다.'],
  avg:['타율','r3',1,'안타/타수'], obp:['출루율','r3',1,'(안타+볼넷+사구)/(타수+볼넷+사구+희생플라이)'], slg:['장타율','r3',1,'루타/타수'],
  iso:['ISO','r3',1,'순수 장타력 = 장타율 − 타율. 단타를 뺀 장타만의 힘.'],
  babip:['BABIP','r3',1,'인플레이 타구 타율 = (안타−홈런)/(타수−삼진−홈런+희생플라이). 리그 평균에서 크게 벗어나면 운이 섞였을 가능성이 큽니다.'],
  kp:['K%','p1',-1,'삼진/타석'], bbp:['BB%','p1',1,'볼넷/타석'],
  hr:['홈런','i',1,''], sb:['도루','i',1,''], rs:['득점','i',1,''],
  ev:['평균 타구 속도','kmh',1,'인플레이·홈런 타구의 평균 속도(km/h).'], hh:['강한 타구%','p1',1,'타구 속도 153km/h 이상인 비율. 업데이트 전 집계를 시작한 시즌은 152km/h 기준.'], brl:['배럴%','p1',1,'홈런·장타가 가장 잘 나오는 속도와 발사각 조합(배럴) 타구 비율.'],
  era:['평균자책점','f2',-1,'9이닝당 자책점'],
  fip:['FIP','f2',-1,'수비 무관 평균자책점 = (13×피홈런 + 3×(볼넷+사구) − 2×탈삼진)/이닝 + 상수. 상수는 그 시즌 리그 평균자책점과 리그 FIP가 같아지게 맞춥니다. 수비·운의 영향을 덜 받는 투수력.'],
  xfip:['xFIP','f2',-1,'FIP에서 피홈런을 "뜬공 × 리그 평균 뜬공당 홈런"으로 바꾼 값. 홈런 운까지 걸러 냅니다(뜬공은 내야 뜬공 포함).'],
  eram:['ERA−','i',-1,'100 × 평균자책점/리그 평균자책점. 100이 리그 평균, 낮을수록 좋음. 구장 보정은 없습니다.'],
  fipm:['FIP−','i',-1,'100 × FIP/리그 FIP. 100이 리그 평균, 낮을수록 좋음.'],
  kpp:['K%','p1',1,'탈삼진/상대 타자'], bbpp:['BB%','p1',-1,'볼넷/상대 타자'], kbb:['K−BB%','p1',1,'탈삼진% − 볼넷%. 투수력을 가장 간단히 보여 주는 지표 가운데 하나.'],
  hr9:['HR/9','f2',-1,'9이닝당 피홈런'], whip:['WHIP','f2',-1,'이닝당 (피안타+볼넷)'],
  lob:['LOB%','p1',1,'잔루율 = (피안타+볼넷+사구−실점)/(피안타+볼넷+사구−1.4×피홈런). 내보낸 주자를 홈에 들이지 않은 비율. 실점은 전체 실점(비자책 포함).'],
  eva:['피타구 속도','kmh',-1,'맞은 타구의 평균 속도(km/h). 낮을수록 좋음.'], hha:['피강한 타구%','p1',-1,'153km/h 이상 맞은 타구 비율. 업데이트 전 집계를 시작한 시즌은 152km/h 기준. 낮을수록 좋음.'], gbp:['땅볼%','p1',1,'맞은 타구 가운데 땅볼 비율.'],
  der:['DER','r3',1,'수비 효율 = 인플레이 타구 가운데 아웃으로 만든 비율. 1 − (피안타−피홈런+실책 출루)/(상대 타자−삼진−볼넷−사구−피홈런).'],
  e:['실책','i',-1,'야수·투수 실책 합계'], fpct:['수비율','r3',1,'(자살+보살)/(자살+보살+실책), 모든 포지션 합계']};
const CCH_GROUPS=[['bat','타격',['wrc','woba','opsp','obp','slg','iso','babip','kp','bbp']],['bq','타구 질',['ev','hh','brl']],['pit','투구',['era','fip','xfip','kbb','kpp','bbpp','hr9','whip','lob']],['pq','맞은 타구',['eva','hha','gbp']],['def','수비',['der','fpct','e']]];
/* every metric for every club in year y, plus league constants */
function cchLeague(y){ const R=cchRaw(y), T=R.T.filter(t=>(t.b.pa||0)>0||(t.p.outs||0)>0); if(T.length<2)return null;
  const LB=Object.assign({},ZB), LP=Object.assign({},ZP); for(const t of T){ for(const k in LB)LB[k]+=t.b[k]||0; for(const k in LP)LP[k]+=t.p[k]||0; }
  const lr=bRate(LB), lp=pRate(LP), lip=LP.outs/3;
  const C=lip?lp.era-(13*LP.hr+3*(LP.bb+LP.hbp)-2*LP.so)/lip:0, C0=lip?lp.era-(13*LP.hr+3*LP.bb-2*LP.so)/lip:0; /* C0: no HBP (game logs carry no HBP) */
  const qOK=R.live&&T.every(t=>t.qb&&t.qb[0]>0&&t.qp&&t.qp[0]>0), lFB=qOK?sum(T.map(t=>(t.qp[9]||0)+(t.qp[10]||0))):0, hrFB=lFB?LP.hr/lFB:null;
  const rows=T.map(t=>{ const b=t.b,p=t.p, r=bRate(b), ip=p.outs/3, v={tid:t.tid,g:t.g};
    v.woba=wobaOf(b); v.wrc=b.pa?wrcPlus(Object.assign({},b,{y}),y):null; v.opsp=lr.obp&&lr.slg?100*(r.obp/lr.obp+r.slg/lr.slg-1):null;
    v.avg=r.avg; v.obp=r.obp; v.slg=r.slg; v.iso=r.slg-r.avg; { const d=b.ab-b.so-b.hr+b.sf; v.babip=d>0?(b.h-b.hr)/d:null; }
    v.kp=b.pa?b.so/b.pa*100:null; v.bbp=b.pa?b.bb/b.pa*100:null; v.hr=b.hr; v.sb=b.sb; v.rs=t.rs||0;
    if(qOK){ const q=t.qb; v.ev=q[1]/q[0]; v.hh=q[4]/q[0]*100; v.brl=q[5]/q[0]*100; const a=t.qp; v.eva=a[1]/a[0]; v.hha=a[4]/a[0]*100; v.gbp=a[7]/a[0]*100;
      v.mixB=[q[7],q[8],q[9],q[10]]; v.mixP=[a[7],a[8],a[9],a[10]]; }
    if(ip){ const pr=pRate(p); v.era=pr.era; v.whip=pr.whip; v.fip=(13*p.hr+3*(p.bb+p.hbp)-2*p.so)/ip+C; v.hr9=p.hr*9/ip; v.ip=ip;
      if(hrFB!=null){ const fb=(t.qp[9]||0)+(t.qp[10]||0); v.xfip=(13*fb*hrFB+3*(p.bb+p.hbp)-2*p.so)/ip+C; }
      if(p.bf){ v.kpp=p.so/p.bf*100; v.bbpp=p.bb/p.bf*100; v.kbb=v.kpp-v.bbpp; }
      if(t.ra!=null){ const d=p.h+p.bb+p.hbp-1.4*p.hr; if(d>0)v.lob=(p.h+p.bb+p.hbp-t.ra)/d*100; }
      { const bip=p.bf-p.so-p.bb-p.hbp-p.hr; if(bip>0)v.der=1-(p.h-p.hr+(t.roe||0))/bip; } }
    v.e=(b.e||0)+(t.pe||0);
    if(t.fd&&Object.keys(t.fd).length){ let po=0,a=0,e=0; for(const k in t.fd){ po+=t.fd[k].po; a+=t.fd[k].a; e+=t.fd[k].e; } v.fpct=po+a+e?(po+a)/(po+a+e):null; v.fd=t.fd; }
    return v; });
  const lv={}; for(const k in CCH_M){ const xs=rows.map(r=>r[k]).filter(Number.isFinite); if(xs.length===rows.length)lv[k]=avg(xs); }
  for(const r of rows){ if(Number.isFinite(r.era)&&Number.isFinite(lv.era)&&lv.era>0)r.eram=100*r.era/lv.era; if(Number.isFinite(r.fip)&&Number.isFinite(lv.fip)&&lv.fip>0)r.fipm=100*r.fip/lv.fip; }
  for(const k of ['eram','fipm']){ const xs=rows.map(r=>r[k]).filter(Number.isFinite); if(xs.length===rows.length)lv[k]=avg(xs); }
  return {y,live:R.live,rows,lv,C,C0,hrFB,lg:{woba:wobaOf(LB),obp:lr.obp,slg:lr.slg,era:lp.era,ip:lip}}; }
/* one club's metric cards: value, rank, percentile 0-100 (100 = best), league average */
function cchMetrics(L,tid){ const me=L&&L.rows.find(r=>r.tid===tid); if(!me)return null; const n=L.rows.length, out={};
  for(const k in CCH_M){ const v=me[k]; if(!Number.isFinite(v)||!Number.isFinite(L.lv[k]))continue; const d=CCH_M[k][2], xs=L.rows.map(r=>r[k]);
    const better=xs.filter(x=>d>0?x>v+1e-9:x<v-1e-9).length, worse=xs.filter(x=>d>0?x<v-1e-9:x>v+1e-9).length;
    out[k]={k,l:CCH_M[k][0],f:CCH_M[k][1],dir:d,tip:CCH_M[k][3],v,rank:better+1,n,pct:n>1?Math.round(100*(worse+(n-1-better-worse)/2)/(n-1)):50,lg:L.lv[k],lo:Math.min(...xs),hi:Math.max(...xs)}; }
  return out; }
/* Pitching stints belong to the club on the season line. A resumed game can
   give one opponent two different clubs on the same day. Only use the game
   log to split a mixed stint, never to decide whether the stint exists. */
const CCH_ROLE_KEYS=['g','outs','so','bb','h','hr','er','r','bf','sv','hld','w','l'];
function cchRoleLine(){ return {g:0,outs:0,so:0,bb:0,h:0,hr:0,er:0,r:0,bf:0,sv:0,hld:0,w:0,l:0}; }
function cchPitchRows(p,y){
  const H=p.isP?p.hist:p.tw?.hist;
  return (H||[]).filter(h=>h.y===y&&h.lvl==='1군'&&!h.y2&&h.src!=='import'&&h.g>0);
}
function cchRoleRest(h,line){
  const rest=cchRoleLine();
  for(const k of CCH_ROLE_KEYS){
    const n=(k==='r'?(h.r??h.er):h[k])||0;
    const v=line[k]??0;
    if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(v)||v<0)return null;
    if(v>n&&!(k==='r'&&(h.r==null||h.rx)))return null;
    // Older rows can lack total runs allowed. Never infer extra earned runs.
    rest[k]=Math.max(0,n-v);
  }
  return rest;
}
function cchStarts(p,h,H){
  const gl=p.isP?p.gl:p.tw?.v?.gl;
  if(!gl||gl.y!==h.y)return null;
  const sp=cchRoleLine(),rp=cchRoleLine();
  const multi=H.some(r=>r.t!==h.t);
  const faced=(tid,r)=>G.sea.tl?.[tid]?.some(x=>x[5]===r[0]&&x[4]===r[9]);
  for(const r of gl.g||[]){
    if(r[11]!==0&&r[11]!==1)continue;
    if(multi&&(!faced(h.t,r)||H.some(x=>x.t!==h.t&&faced(x.t,r))))continue;
    const o=r[11]?sp:rp;
    o.g++;o.bf+=r[1]||0;o.outs+=r[2]||0;o.so+=r[3]||0;o.bb+=r[4]||0;
    o.h+=r[5]||0;o.hr+=r[6]||0;o.er+=r[7]||0;o.r+=r[8]??r[7]??0;
    const d=r[10];
    if(d===1)o.w++;else if(d===2)o.l++;else if(d===3)o.sv++;else if(d===4)o.hld++;
  }
  // One complete side suffices only if the other side agrees with it.
  // Old rows have no total runs allowed, so use earned runs for that check.
  const starts=sp.g===h.gs;
  if(!starts&&rp.g!==h.g-h.gs)return null;
  const other=starts?rp:sp,rest=cchRoleRest(h,starts?sp:rp);
  if(!rest)return null;
  for(const k of CCH_ROLE_KEYS){
    if(k==='r'&&(h.r==null||h.rx))continue;
    if(other[k]>rest[k]||(other.g===rest.g&&other[k]!==rest[k]))return null;
  }
  return starts?sp:rest;
}
/* Before dropping a game log, save just the starts of a mixed stint.
   The season object is replaced at the year boundary. No permanent log. */
function cchKeepStarts(p){
  if(WORLD_BUILD||G.sea?.y!==G.year)return;
  const gl=p.isP?p.gl:p.tw?.v?.gl;
  if(!gl||gl.y!==G.year)return;
  const H=cchPitchRows(p,G.year);
  for(const h of H){
    if(!(h.gs>0&&h.gs<h.g))continue;
    const sp=cchStarts(p,h,H);
    const key=p.id+':'+h.t;
    if(sp)(G.sea.roleStarts??={})[key]=sp;
    else if(G.sea.roleStarts)delete G.sea.roleStarts[key];
  }
}
function cchRoles(tid,L){
  const y=cchSeasonY();if(!y||!L||L.y!==y)return null;
  const S={sp:cchRoleLine(),rp:cchRoleLine(),unknown:cchRoleLine()};
  const add=(o,h)=>{for(const k of CCH_ROLE_KEYS)o[k]+=(k==='r'?(h.r??h.er):h[k])||0;};
  const tally=(h,id,p,H)=>{
    if(h.y!==y||h.t!==tid||!(h.g>0))return;
    if(!h.gs)return add(S.rp,h);
    if(h.gs===h.g)return add(S.sp,h);
    const start=(p&&cchStarts(p,h,H))||(id!=null&&G.sea.roleStarts?.[id+':'+tid]);
    const rest=start&&start.g===h.gs&&cchRoleRest(h,start);
    if(!rest)return add(S.unknown,h);
    add(S.sp,start);add(S.rp,rest);
  };
  for(const p of Object.values(G.players)){
    const H=cchPitchRows(p,y);
    for(const h of H)tally(h,p.id,p,H);
  }
  for(const [id,a]of Object.entries(G.arch||{})){
    if(G.players[id])continue;
    if(a?.isP)for(const h of a.rows||[])tally(h,id);
    if(a?.tw?.isP)for(const h of a.tw.rows||[])tally(h,id);
  }
  for(const h of Object.values(G.archRest||{}))if(h.isP)tally(h);
  const tot=S.sp.outs+S.rp.outs+S.unknown.outs;
  if(!tot&&!S.unknown.g)return null;
  for(const k of ['sp','rp']){ const o=S[k], ip=o.outs/3; o.ip=ip; o.share=tot?o.outs/tot*100:0; o.era=ip?o.er*9/ip:null; o.fip=ip?(13*o.hr+3*o.bb-2*o.so)/ip+L.C0:null; o.kbb=o.bf?(o.so-o.bb)/o.bf*100:null; o.whip=ip?(o.h+o.bb)/ip:null; }
  return S;
}
/* platoon and home/away splits from p.spl (this season): only batters whose every 1군 row this season was for this club, so no other club's PA leaks in.
   spl cell = [PA, AB, H, TB, BB, SO, HR, HBP, SAC]. League line = every batter. */
function cchSplits(tid){ const y=cchSeasonY(); if(!y)return null; const K=['L','R','H','A'], me={}, lg={}; for(const k of K){ me[k]=[]; lg[k]=[]; } let n=0;
  for(const p of Object.values(G.players)){ if(!p||p.isP||!p.spl||p.spl.y!==y)continue; for(const k of K)cchSum(lg[k],p.spl[k]);
    const rows=(p.hist||[]).filter(h=>h.y===y&&h.lvl==='1군'&&!h.y2); if(!rows.length||rows.some(h=>h.t!==tid))continue; n++; for(const k of K)cchSum(me[k],p.spl[k]); }
  const st=a=>{ const pa=a[0]||0, ab=a[1]||0; if(!pa)return null; const obd=pa-(a[8]||0), obp=obd>0?((a[2]||0)+(a[4]||0)+(a[7]||0))/obd:0, slg=ab?(a[3]||0)/ab:0; return {pa,avg:ab?(a[2]||0)/ab:0,obp,slg,ops:obp+slg,kp:(a[5]||0)/pa*100,bbp:(a[4]||0)/pa*100,hr:a[6]||0}; };
  const out={y,n,rows:K.map(k=>({k,me:st(me[k]),lg:st(lg[k])})).filter(r=>r.me&&r.lg)}; return out.rows.length?out:null; }
/* fielding % by position (this season, fielding lines), with the league line per position */
function cchField(L,tid){ const me=L&&L.rows.find(r=>r.tid===tid); if(!me||!me.fd)return null; const P=['P','C','1B','2B','3B','SS','LF','CF','RF'];
  const pct=r=>r&&r.po+r.a+r.e?(r.po+r.a)/(r.po+r.a+r.e):null;
  return P.map(pos=>{ const r=me.fd[pos]; const lgR={po:0,a:0,e:0}; for(const x of L.rows)if(x.fd&&x.fd[pos]){ lgR.po+=x.fd[pos].po; lgR.a+=x.fd[pos].a; lgR.e+=x.fd[pos].e; }
    return {pos,l:pos==='P'?'투수':POSK[pos]||pos,v:pct(r),lg:pct(lgR),e:r?r.e:0,ch:r?r.po+r.a+r.e:0}; }).filter(x=>x.v!=null&&x.lg!=null); }
/* season flow, KPIs, splits from the game log; rank by date from the daily snapshots */
const cchWL=L=>{ const w=L.filter(x=>x[0]>0).length, l=L.filter(x=>x[0]<0).length; return {g:L.length,w,l,t:L.length-w-l,rs:sum(L.map(x=>x[1])),ra:sum(L.map(x=>x[2]))}; };
function cchFlow(tid){ const y=cchSeasonY(); if(!y)return null; const L=((G.sea.tl||[])[tid]||[]).slice().sort((a,b)=>a[5]-b[5]); if(!L.length)return null;
  let gap=0, rd=0, w=0, l=0, rs=0, ra=0; const games=L.map((x,i)=>{ if(x[0]>0)w++; else if(x[0]<0)l++; gap=w-l; rs+=x[1]; ra+=x[2]; rd=rs-ra;
    const win=L.slice(Math.max(0,i-9),i+1), ww=win.filter(z=>z[0]>0).length, wl=win.filter(z=>z[0]<0).length;
    return {i:i+1,d:x[5],gap,rd,w,l,pct:w+l?w/(w+l):null,xw:Math.round(cchPy(rs,ra)*(w+l)*10)/10,roll:i>=9&&ww+wl?ww/(ww+wl):null,rs:x[1],ra:x[2],r:x[0],op:x[4],h:x[3]}; });
  const strk=s=>{ let best={n:0}, n=0, st=0; L.forEach((x,i)=>{ if(Math.sign(x[0])===s){ if(!n)st=i; n++; if(n>best.n)best={n,a:st,b:i}; } else n=0; }); return best.n>=3?best:null; };
  const rank=((G.sea.rh)||[]).filter(s=>s&&Array.isArray(s[1])&&s[1][tid]>0).map(s=>({d:s[0],rk:s[1][tid]}));
  let peak=null, low=null; for(const x of rank){ if(!peak||x.rk<peak.rk)peak=x; if(!low||x.rk>=low.rk)low=x; }
  const mo={}; for(const x of L){ const m=dobj(x[5]).m; (mo[m]=mo[m]||[]).push(x); }
  const months=Object.keys(mo).map(Number).sort((a,b)=>a-b).map(m=>Object.assign({m},cchWL(mo[m])));
  const opp=G.teams.filter(t=>t.id!==tid).map(t=>Object.assign({tid:t.id},cchWL(L.filter(x=>x[4]===t.id)))).filter(o=>o.g>0);
  const split={home:cchWL(L.filter(x=>x[3]===1)),away:cchWL(L.filter(x=>x[3]!==1)),one:cchWL(L.filter(x=>Math.abs(x[1]-x[2])===1)),blow:cchWL(L.filter(x=>Math.abs(x[1]-x[2])>=5)),
    hr:cchWL(L.filter(x=>Number.isFinite(x[6])&&x[6]>0)),nohr:cchWL(L.filter(x=>x[6]===0))};
  const T=cchWL(L), py=cchPy(T.rs,T.ra), pyW=py*(T.w+T.l), last=L[L.length-1]; let sn=0; for(let i=L.length-1;i>=0&&Math.sign(L[i][0])===Math.sign(last[0]);i--)sn++;
  const kpi={w:T.w,l:T.l,t:T.t,pct:T.w+T.l?T.w/(T.w+T.l):null,rs:T.rs,ra:T.ra,rd:T.rs-T.ra,py,pyW:Math.round(pyW*10)/10,pyL:Math.round(((T.w+T.l)-pyW)*10)/10,luck:Math.round((T.w-pyW)*10)/10,
    streak:{s:Math.sign(last[0]),n:sn},l10:cchWL(L.slice(-10))};
  return {y,n:G.teams.length,games,rank,months,opp,split,tot:T,kpi,ev:{win:strk(1),lose:strk(-1),peak,low}}; }
/* WAR, age and salary of every player for every club in year y (only rows played for that club). One pass over all players. */
function cchWarAll(y){ const keep=[]; const war=(h,p)=>{ if(!p.arch)keep.push([p,p.pw===undefined?undefined:JSON.stringify(p.pw)]); return warOf(h,p); };
  try{ const by={}; for(const t of G.teams)by[t.id]=[];
    const add=(p,h,tid,age,sal)=>{ if(!h||!(p.isP?(h.outs||0)>0:(h.pa||0)>0))return; const w=Math.round(war(h,p)*100)/100; if(!Number.isFinite(w))return;
      const pos=p.isP?((h.gs||0)*2>=(h.g||0)&&(h.gs||0)>0?'선발 투수':'구원 투수'):(POSK[h.pos]||POSK[p.pos]||'야수');
      by[tid].push({id:p.id,name:p.name,isP:!!p.isP,pos,war:w,pa:h.pa||0,outs:h.outs||0,age:Number.isFinite(age)?age:null,sal:Number.isFinite(sal)&&sal>0?sal:null}); };
    for(const p of Object.values(G.players)){ if(!p||!p.hist)continue; const ts=new Set(p.hist.filter(h=>h.y===y&&h.lvl==='1군'&&!h.y2&&by[h.t]).map(h=>h.t));
      for(const tid of ts)add(p,seasonTotalT(p,y,'1군',tid),tid,p.age!=null?p.age-(G.year-y):null,salOfY(p,y)); }
    for(const id in (G.arch||{})){ if(G.players[id])continue; const a=G.arch[id]; if(!a)continue; const ts=new Set((a.rows||[]).filter(r=>r.y===y&&by[r.t]).map(r=>r.t)); if(!ts.size)continue; const q=archP(a);
      for(const tid of ts)add(q,seasonTotalT(q,y,'1군',tid),tid,a.age!=null?a.age-(G.year-y):null,null); }
    return by; }
  finally{ for(const [p,s] of keep){ if(s===undefined){ if(p.pw!==undefined)delete p.pw; } else if(JSON.stringify(p.pw)!==s)p.pw=JSON.parse(s); } } }
function cchWar(y,tid){ const A=cchWarAll(y), L=A[tid]||[], sortW=(a,b)=>b.war-a.war||String(a.id).localeCompare(String(b.id));
  const posOf=list=>{ const o={}; for(const x of list)o[x.pos]=(o[x.pos]||0)+x.war; return o; };
  const T=Object.keys(A).filter(k=>A[k].length).map(k=>({tid:+k,pos:posOf(A[k]),war:sum(A[k].map(x=>x.war)),pay:sum(A[k].map(x=>x.sal||0))}));
  const keys=[...new Set(T.flatMap(t=>Object.keys(t.pos)))], mine=posOf(L);
  const pos=keys.map(k=>({pos:k,war:Math.round((mine[k]||0)*10)/10,lg:Math.round(avg(T.map(t=>t.pos[k]||0))*10)/10})).sort((a,b)=>(b.war-b.lg)-(a.war-a.lg)||a.pos.localeCompare(b.pos));
  const me=T.find(t=>t.tid===tid), ppw=t=>t&&t.war>0.5&&t.pay>0?t.pay/t.war:null, P=T.map(ppw).filter(v=>v!=null);
  return {y,bat:L.filter(x=>!x.isP).sort(sortW),pit:L.filter(x=>x.isP).sort(sortW),all:L.slice().sort(sortW),pos,tot:Math.round(sum(L.map(x=>x.war))*10)/10,
    lgTot:Math.round(avg(T.map(t=>t.war))*10)/10,pay:me?me.pay:0,ppw:ppw(me),lgPpw:P.length?avg(P):null,ppwRank:ppw(me)!=null?1+P.filter(v=>v<ppw(me)).length:null,ppwN:P.length}; }
/* finished seasons for every club: regular-season rank, final rank, W-L, payroll (domestic + foreign salary lines of the settled books), season attendance */
function cchHistAll(){ const out=[]; for(const h0 of G.history||[]){ if(!h0||!Array.isArray(h0.order))continue; const h=histDisp(h0);
    h.order.forEach((o,i)=>{ const tid=o.tid, f=h.fins&&h.fins[tid]; const pay=f&&Array.isArray(f.exp)?f.exp.filter(e=>e[0]==='국내 선수 연봉'||e[0]==='외국인 선수 연봉').reduce((s,e)=>s+(+e[1]||0),0):null;
      let fr=0; try{ fr=kboFinalRank(h,tid); }catch(e){}
      out.push({tid,y:h.y,reg:i+1,fin:fr||i+1,n:h.order.length,w:o.w||0,l:o.l||0,t:o.t||0,champ:h.champ===tid,pay:f&&pay>0?pay:null,att:f&&Number.isFinite(f.att)&&f.att>0?Math.round(f.att):null}); }); }
  return out.sort((a,b)=>a.y-b.y||a.reg-b.reg); }
function cchHist(tid){ return cchHistAll().filter(r=>r.tid===tid); }
function clubChart0(tid){ const sy=cchSeasonY(), arch=Object.keys(G.tsArch||{}).map(Number).filter(Number.isFinite).sort((a,b)=>b-a)[0], ry=sy||arch||0;
  const L=ry?cchLeague(ry):null, all=cchHistAll();
  return {tid,sy,ry,flow:cchFlow(tid),lg:L?{y:L.y,live:L.live,n:L.rows.length,lg:L.lg,C:L.C,hrFB:L.hrFB,mix:L.rows.find(r=>r.tid===tid)?.mixB?{me:L.rows.find(r=>r.tid===tid).mixB,meP:L.rows.find(r=>r.tid===tid).mixP,lg:L.rows.reduce((a,r)=>cchSum(a,r.mixB),[]),lgP:L.rows.reduce((a,r)=>cchSum(a,r.mixP),[])}:null}:null,
    m:L?cchMetrics(L,tid):null,roles:L?cchRoles(tid,L):null,spl:cchSplits(tid),field:L?cchField(L,tid):null,war:ry?cchWar(ry,tid):null,hist:all.filter(r=>r.tid===tid),histAll:all}; }
function clubChartData(tid){ return viewMemo('cch:'+tid+':'+G.day+':'+G.year,()=>clubChart0(tid)); }
