/* ===== 포지션 배치와 뎁스 ===== */
/* 서브 포지션: 주 포지션별로 함께 연습해 온 자리 (선수마다 고정) */
const SUBMAP={C:[['1B',.2]],'1B':[['LF',.35],['3B',.3],['RF',.25]],'2B':[['SS',.6],['3B',.45],['1B',.25]],'3B':[['1B',.6],['SS',.3],['2B',.35]],SS:[['2B',.85],['3B',.65]],LF:[['RF',.7],['1B',.35],['CF',.2]],CF:[['LF',.85],['RF',.8]],RF:[['LF',.7],['1B',.3],['CF',.3]]};
const _subC=new Map();
/* 할 수 있는 다른 자리: 숙련도 50 이상(78_positions.js) */
function subsOf(p){ if(p.isP)return []; const E=pexpOf(p); return Object.keys(E).filter(k=>k!==p.pos&&E[k]>=50).sort((a,b)=>E[b]-E[a]); }
function defAt(p,pos,profile){ return pos==='DH'?0:defBase(p,pos,profile)+dsubFit(p,pos,profile?.sub); } /* 포지션 적합: 그 자리에서 중요한 세부 수비 능력(03b_def_sub)까지 본 수비력 */
function defBase(p,pos,profile){
  if(pos==='DH')return 0; if(p.pos===pos)return p.r.def;
  const e=((profile?.exp||pexpOf(p))[pos]||0)/100; return p.r.def-posRaw(p.pos,pos)*(profile?.vers??versF(p))*(1-e*.85);
}
/* 포지션 감안 가치(타자). 종합 능력(ovr)은 수비를 어느 자리든 같은 무게(0.2)로 센다. 그런데 경기에서는 유격·3루·2루·중견 수비가 실점에 훨씬 크게 작용하고,
   자리마다 그만한 선수가 드문 정도도 다르다. 그래서 값을 매길 때(트레이드·FA·연봉·WAR)는 이 둘을 종합 능력 단위로 바꿔 더한다.
   DWR: 그 자리 수비 1점이 시즌 실점을 몇 점 바꾸는가(엔진 식에서 계산: 인플레이 타구 안타 확률 + 자리별 실책). POS_ADJ: 자리 희소성(600타석당 득점).
   공격 종합 1점은 600타석당 약 1.56점. 자리는 그 선수가 가장 가치 있는 곳(1루·지명은 누구나 갈 수 있다) */
const DWR={SS:1.4,'2B':1.25,C:1.25, /* 포수: 리드(투수 결과) 0.7 + 도루 저지 0.5 */CF:1.05,'3B':.8,LF:.8,RF:.75,'1B':.55}, RUN_PER_OVR=1.56;
/* 11-15 수비 감사(세계 16개 × 2025시즌, 타구마다 '그 야수 대신 그 자리 보통 수비였다면' 안타·실책 기대를 빼서 잰 실점 ÷ 수비 1점, 144경기 기준.
   수비 범위·포구·자리별 타구 몫·실책 배수(06_game EPOS) 조정 뒤): 유격 1.41 · 2루 1.26 · 포수 약 1.25(리드 .7 + 도루 저지 .5) · 중견 1.08 · 3루 .81 · 우익 .77 · 좌익 .76 · 1루 .52.
   예전 값(유격 1.1·3루 .84·2루 .82·중견 .7·포수 .92·우익 .47·좌익 .43·1루 .39)은 엔진이 바뀐 뒤 다시 재지 않은 값이었다.
   WAR(02_records warRaw)만 새 값을 쓰고, 주전 고르기(makeLineup·posScore)·선수 가치(posValAt·posValLearn: 연봉·트레이드·FA)는 예전 무게(DWR0)를 그대로 쓴다(안정화 릴리스: AI 판단을 바꾸지 않는다) */
const DWR0={SS:1.1,'3B':.84,'2B':.82,CF:.7,C:.92,RF:.47,LF:.43,'1B':.39};
/* DAVG: 리그 주전의 자리별 평균 수비력(새 게임 5개에서 잰 값). 그 자리 평균보다 잘하면 플러스 */
const DAVG={SS:57.5,'2B':57.4,CF:56.7,C:54.5,'3B':53.8,'1B':48.2,RF:46.3,LF:46.3};
/* 수비 난이도: 같거나 쉬운 자리로는 옮길 수 있다고 본다(유격→3루·1루 쉬움, 1루→유격 안 됨). 포수는 포수만 */
const DSPEC={SS:6,C:6,CF:5,'2B':5,'3B':4,RF:3,LF:2,'1B':1,DH:0};
function posValAt(p,pos){ const d=pos==='DH'?0:(defAt(p,pos)-DAVG[pos])*DWR0[pos]; return ovr(p)-(p.r.def-50)*.2+((POS_ADJ[pos]||0)+d)/RUN_PER_OVR; }
const _pvC=new Map();
function posBest(p){ if(!p||p.isP)return {pos:'P',v:p?ovr(p):0}; const k=G.day+':'+p.pos+':'+p.r.def+':'+ovr(p).toFixed(2)+':'+JSON.stringify(p.pexp||'')+':'+(p.trt||''); const c=_pvC.get(p.id); if(c&&c.k===k)return c.b;
  let b={pos:'DH',v:posValAt(p,'DH')}; const lim=DSPEC[p.pos]??1; const sub=new Set(subsOf(p)); for(const q of ['C','SS','2B','CF','3B','RF','LF','1B']){ if(q===p.pos||sub.has(q)||(q!=='C'&&DSPEC[q]<=lim)){ /* 실제로 익힌 부 포지션(숙련 50 이상)도 후보: 유격수를 1루로 바꿔도 익힌 유격 가치는 그대로 */ const v=posValAt(p,q); if(v>b.v)b={pos:q,v}; } } if(_pvC.size>4000)_pvC.clear(); _pvC.set(p.id,{k,b}); return b; }
const pvShift=p=>p&&!p.isP?posBest(p).v-ovr(p):0; /* 종합 능력에 더할 포지션 보정(투수 0) */
const posScore=(p,pos)=>{ if(pos==='DH')return offV(p); const w=DWR0[pos]!=null?.2+DWR0[pos]*.3:.38; return offV(p)*(1-w)+defAt(p,pos)*w; }; /* 수비가 중요한 자리일수록 수비를 더 본다: 유격 .53 · 3루·2루 .45 · 중견 .41 · 포수 .4 · 코너 외야 .33 · 1루 .32 */
const ORDER=['C','SS','CF','2B','3B','RF','LF','1B','DH'];
/* Position familiarity (cafe 11-22, 12-04). An untrained position is a big penalty: cafe 12-04 had a LF with 0 experience at 2B (a good glove at LF scored
   over the 16-point IF<->OF penalty) while the real backup 2B sat, and a replacement-level bat then played left. Outside the world build an untrained
   IF<->OF move costs 32, an untrained move inside the infield 8 (SS 12) and into CF 10 (corner OF 2), falling to 1 at 50 experience. Old values outside the regular season and postseason
   (world build, pre-season) so new worlds and spring games match. Shared by makeLineup and the rest-day replacement in gameSide. */
/* cafe 1165 (12-19): an untrained move across the infield/outfield line (an outfielder at 1B under 50 experience too, or a non-catcher behind the plate) - rest days and plan fill-ins keep the regular instead (in season only) */
const restOutGrp=(q,pos)=>!!q&&lnNewOn()&&pos!=='DH'&&(posFitPen(q,pos)>=16||pos==='1B'&&['LF','CF','RF'].includes(q.pos)&&posFitPen(q,pos)>1);
function posFitPen(p,pos,profile){ if(pos==='DH')return p.pos==='C'?1:0; if(p.pos===pos)return 0; if(p.pos==='C')return 400; /* 포수는 포수·지명만(다른 자리는 대안이 아예 없을 때뿐). 40이면 방망이가 아주 좋은 포수가 코너 외야로 나갔다 */
  const e=((profile?.exp||pexpOf(p))[pos]||0)/100; const IF=['2B','SS','3B'], OF=['LF','CF','RF']; const cross=(IF.includes(p.pos)&&OF.includes(pos))||(OF.includes(p.pos)&&IF.includes(pos))||(p.pos==='1B'&&pos!=='DH');
  const nw=profile?.gate??lnMgrOn(), b=pos==='C'?40:pos==='1B'?(OF.includes(p.pos)&&!WORLD_BUILD?12:3):cross?(nw?32:16):nw?(pos==='SS'?12:pos==='CF'?10:OF.includes(pos)?2:8):(OF.includes(pos)?2:4);
  return e>=.5?Math.min(1,b):b-(b-1)*e/.5; } /* cafe 11-22: outfielders need some 1B practice first (12 -> 1 at 50 experience); infielders keep 3. 같은 무리(내야끼리·외야끼리) 이동은 쉽고, 내야↔외야는 경험 없이는 꺼린다 */
function entryLimit(){ const per=period(); if(per==='post')return ENTRY_BASE+1; if(per!=='season')return ENTRY_BASE; const agY=typeof NT_EV!=='undefined'&&NT_EV.ag.yr(G.year), ag=agY&&G.cal&&G.cal.asg&&G.day>G.cal.asg?1:0; return ENTRY_BASE+ag+(G.day>=(agY?KD(8,25):KD(9,1))?ENTRY_EXP-ag:0); } /* 확대 엔트리: 평년 9월 1일 5명, 아시안게임 해는 8월 25일 4명(최대 34명, KBO 2026 제3차 실행위원회) */ /* 포스트시즌 30명(KBO 2026), AG 해 후반기 30명이면 확대 뒤 34명 */ /* KBO 2026: 아시안게임 해에는 올스타 휴식기 뒤 30명(대표 차출 대비), 8월 25일부터 4명 확대 */
function entryOn(){ if(!G.cal||G.entryY!==G.year)return false; const per=period(); return per==='season'||per==='post'||(per==='pre'&&G.day>=G.cal.open-1); }
function actOf(tid,pool=playersOf(tid)){ const ps=pool.filter(p=>psOk(p)); return entryOn()?ps.filter(p=>p.e1):ps.filter(p=>!p.ys&&!(p.isP&&rpPlanOf(tid,p)==='sp2')); } /* 포스트시즌 자격 없는 선수는 라인업·마운드에 오르지 않는다(검수 11-07) */
/* 포스트시즌 출전 자격: 등록 마감(8월 15일) 뒤 데려온 선수는 그해 포스트시즌에 뛸 수 없다 */
const psOk=p=>!(period()==='post'&&p.acq&&p.acq.tid===p.team&&p.acq.y===G.year&&p.acq.k!=='fd'&&p.acq.k!=='draft'&&p.acq.d>foreignDL());
/* 포스트시즌 엔트리(cafe 464 뤼롱: "상위 5팀이 와카 전에 엔트리를 확정하고 바꿀 수 없다"). KBO 포스트시즌 엔트리는 시리즈마다 새로 제출한다(시리즈 사이에는 등록 자격 안에서 자유롭게,
   10일 재등록 제한 없음). 시리즈가 시작되면(1차전을 치른 뒤) 시리즈가 끝날 때까지 바꿀 수 없다. 게임 가정: 경기를 치를 수 없게 되는 부상(1군 부상자)의 교체만 허용(8인 타순 방지).
   AI·우리 감독 모두 시리즈 직전에 엔트리를 다시 짠다(psSeriesEntry, 08_season_events). 우리·AI 같은 규칙, 난수 없음, 세계 생성 중에는 예전대로 */
let PS_ENTRY_FORCE=0; /* cafe 12-09: psFallbackGame lifts the mid-series entry lock for one rebuild */
function psEntryOpen(tid){ if(PS_ENTRY_FORCE>0)return true; if(WORLD_BUILD>0||period()!=='post'||!G.ps||G.ps.done)return null; const s=G.ps.cur; return !(s&&(s.hi===tid||s.lo===tid)&&s.gi>0); }
function psEntryLockWhy(tid,p,up){ if(psEntryOpen(tid)!==false)return ''; /* KBO 리그 규정: 포스트시즌 엔트리에 등록된 선수는 해당 결정전이 끝날 때까지 말소할 수 없다(부상 예외 없음, owner 11-27) */
  return `${ROUNDK[G.ps.cur.round]} 도중에는 엔트리를 바꿀 수 없습니다(KBO 규정: 부상 선수도 시리즈가 끝날 때까지 말소 불가). 시리즈가 끝나면 다음 시리즈 시작 전까지 다시 바꿀 수 있습니다.`; }
/* 12-18 QC: the 10-day re-registration rule (between postseason series: at once). entryEligible and every send-down result text read it */
const reupOpen=(p,day=G.day)=>p.e1||p.downDay==null||day-p.downDay>=10||psEntryOpen(p.team)===true;
function reupTxt(p){ if(p.downDay==null)return ''; if(reupOpen(p))return psEntryOpen(p.team)===true?'포스트시즌 시리즈 사이라 바로 다시 올릴 수 있음':'바로 재등록 가능'; return `${dmd(p.downDay+10)}부터 재등록 가능`; }
const entryEligible=(p,day=G.day)=>psOk(p)&&!p.ys&&!(p.cv&&p.cv.ad>day)&&!(p.isP&&rpPlanOf(p.team,p)==='sp2')&&healthyAt(p,day)&&!(p.joinY>G.year)&&reupOpen(p,day);
const canUp=p=>!p.e1&&!isAway(p)&&entryEligible(p);
/* 성적 보기(11-12, AI도 유저처럼 1·2군을 성적으로 돌린다): 감독은 능력치만이 아니라 올해 기록도 본다.
   11-12 첫 판(2군 호성적 +2.5·1군 부진 -2 고정)은 작은 표본에 크게 흔들려 껐다. 안정화(11-14): 표본만큼만 믿는 보조 기준으로 다시 켠다.
   기록이 리그 평균에서 벗어난 정도 × 표본 비중(타석/(타석+150), 아웃/(아웃+120))이라 60타석 호성적은 1점 안팎, 시즌 내내 압도해도 +1.5까지.
   1군 부진은 -1까지만. 주간 교체 문턱(2.5)을 기록만으로는 넘기 어려워 능력 차가 작을 때 결정을 가른다. 모든 구단 같은 식 */
const EP_LG={'퓨처스':{ops:.765,era:4.8},'1군':{ops:.76,era:4.65}};
function entryPerfOf(p,h,lv){ if(!h)return 0; const L=EP_LG[lv];
  if(p.isP){ const n=h.outs||0; if(n<(lv==='1군'?45:24))return 0; return (L.era-pRate(h).era)/1.7*n/(n+120); }
  const n=h.pa||0; if(n<(lv==='1군'?60:30))return 0; return (bRate(h).ops-posOpsBar(p,L.ops))/.12*n/(n+150); } /* owner 11-29: key-position defenders are measured against a lower bar (12_foreign posOpsBar) */
function entryPerf(tid,p){ if(period()!=='season')return 0; try{ if(!p.e1)return clamp(entryPerfOf(p,seasonCounts(p,G.year,'퓨처스',tid),'퓨처스')*1.5,-.75,1.5);
  return clamp(entryPerfOf(p,seasonCounts(p,G.year,'1군',tid),'1군')*1.2,-1,0); }catch(e){ return 0; } }
/* Manager form (12-05 playtest: a 2군 hitter with OPS 1.05 never came up while a 1군 regular with OPS ~.5 played all season; a 12억 import sat
   on the bench). The manager blends the ratings with this season's results for lineups, call-ups and send-downs. Results are read against what the
   ratings predict (one season of all clubs, 2 seeds: 1군 OPS .757+.0156*(offV-50.7), 퓨처스 .825+.011*(offV-36.6); ERA 1군 4.28-.108*(spV-55.1),
   퓨처스 5.83-.136*(spV-35.7)) and turned back into rating points, trusted by sample size (PA/(PA+250), outs/(outs+300); 퓨처스 at half weight).
   A player who hits as his ratings say gets 0; a slumping regular drops up to 6 points, a hot 2군 bat gains up to 5. An import gets the benefit of the
   doubt until his 1군 sample speaks (real clubs play the player they paid for): up to +3 points by salary, fading with PA/(PA+120).
   Units: batters offV points, pitchers spV/penV points. Same rule for every club (the user's manager too), no RNG, regular season and postseason only,
   off while the world is built so new worlds match. The 11-14 entryPerf (absolute OPS vs league, +-1.5) is replaced by this in entryVal. */
const MF={b1:[.757,.0156,50.7],bF:[.825,.011,36.6],p1:[4.28,.108,55.1],pF:[5.83,.136,35.7]};
const mgrFormOn=()=>!(WORLD_BUILD>0)&&(period()==='season'||period()==='post');
let _mfG=null,_mfC=null;
/* this season's 1군/퓨처스 rate and sample for this club, cached by the rows' sample sizes (so a new game line or an edited row is seen at once) */
function mgrFormRows(tid,p){ let sig=''; for(const h of p.hist||[])if(h.y===G.year&&h.t===tid&&!h.y2&&(h.lvl==='1군'||h.lvl==='퓨처스'))sig+=(h.lvl==='1군'?'A':'F')+(p.isP?(h.outs||0)+':'+(h.er||0):['pa','ab','h','d','tr','hr','bb','hbp','sf'].map(k=>h[k]||0).join(':'))+','; /* 12-05 review: every OPS input is in the key (a corrected row with the same PA and hits is seen) */
  if(_mfG!==G||_mfC.size>20000){ _mfC=new Map(); _mfG=G; } const ck=G.year+':'+tid+':'+p.id+':'+sig; let r=_mfC.get(ck); if(r)return r;
  const st=lv=>{ const h=sig.includes(lv==='1군'?'A':'F')?seasonCounts(p,G.year,lv,tid):null; return !h?{n:0,x:0}:p.isP?{n:h.outs||0,x:h.outs?pRate(h).era:0}:{n:h.pa||0,x:h.pa?bRate(h).ops:0}; };
  r={a:st('1군'),f:st('퓨처스')}; _mfC.set(ck,r); return r; }
function mgrForm(tid,p){ if(!p||!p.r||tid==null||!mgrFormOn())return 0; let v=0; try{ v=mgrForm0(tid,p); }catch(e){ v=0; } return Number.isFinite(v)?v:0; }
function mgrForm0(tid,p){ const R=mgrFormRows(tid,p), n1=R.a.n, nF=R.f.n; let v=0, w1=0;
  if(!p.isP){ const o=offV(p), gap=(x,[a,s,m])=>(x-a)/s-(o-m); if(n1>=40){ w1=n1/(n1+250); v+=w1*gap(R.a.x,MF.b1); }
    if(nF>=30)v+=(1-w1)*nF/(nF+250)*.5*gap(R.f.x,MF.bF); v=clamp(v,-6,5); }
  else{ const o=isSPr(p)?spV(p):penV(p), gap=(x,[a,s,m])=>(a-x)/s-(o-m); if(n1>=45){ w1=n1/(n1+300); v+=w1*gap(R.a.x,MF.p1); }
    if(nF>=24)v+=(1-w1)*nF/(nF+300)*.5*gap(R.f.x,MF.pF); v=clamp(v,-5,4); }
  if(p.foreign&&p.team===tid)v+=clamp((p.sal||0)/1000,0,1.5)*2*(1-n1/(n1+(p.isP?150:120)));
  return v; }
/* 9월 확대 엔트리(owner 12-05, replaces the 11-17 forced "첫 1군 기회" that filled every extra spot with rookies who rotated out after one game).
   Nobody is obliged to register rookies; the expanded roster is for the pennant push.
   - Clubs in the race fill the extra spots by value and need (bullpen arms first, a 3rd catcher, then the best bat: entryVal already counts a pinch
     runner, prRoleV). At most one first call-up (debutDue) at a time; a first-look player who has not played within 10 days goes back down.
     Real KBO: 2025 한화 2 pitchers + a catcher; 2023 LG 2 infielders, a catcher, 2 pitchers; 2024 한화 4 incl. one first call-up.
   - Clubs out of the race (mathematically, or 8+ games behind 5th with under 20% of the season left), AI clubs in rebuild mode and a user club whose
     manager pledged youth (mplOn('youth')) give prospects real experience once the standings are settled ("하위권팀은 순위 결정되면 아예 유망주들
     경험치 먹이기도 해"): up to DEBUT_N young players (24 or younger, or debutDue) are called up and stay up, and they get starts (YOUTH_LB in the
     lineup, YOUTH_SB in the rotation pick).
   debutDue (1군 경험 없는 지명·입단 6년 안, 26세 이하) is unchanged. Same rule for every club, no RNG, off while the world is built. */
const DEBUT_N=ENTRY_EXP; /* 확대 엔트리 인원만큼(KBO 9월 확대 5명) */
const debutOn=()=>!(WORLD_BUILD>0)&&period()==='season'&&entryLimit()>=ENTRY_BASE+ENTRY_EXP;
function debutDue(p){ if(p.d1g||p.foreign||p.age>26||p.ys)return false; const y0=p.draft?p.draft.y:p.tryS?p.tryS.y:p.joinY; if(y0==null||G.year-y0>6)return false;
  if((p.hist||[]).some(h=>h.lvl==='1군'&&(h.g||0)>0)){ p.d1g=1; return false; } return true; }
/* out of the postseason race: no way into the top 5 even winning out (win%, ties excluded, as psClinched), or 8+ games behind 5th with <20% left */
function raceOut(tid){ const R=G.sea&&G.sea.rec; if(!R||!R[tid])return false; const teams=seaTeams(); if(teams.length<=5)return false; const N=seasonG(), gp=r=>r.w+r.l+(r.t||0), me=R[tid], left=Math.max(0,N-gp(me));
  if(raceOn()){ const lk=raceLock(tid); if(lk)return lk==='out'; const ri=raceInfo(tid); return !!(ri&&!ri.in&&left<N*.2&&ri.gbCut>=8); } /* two leagues (plan stage 4): eliminated from the league's seeds (raceLock), or late and 8+ games behind the league's last seed */
  const hi=(me.w+left)/Math.max(1,me.w+me.l+left); const above=teams.filter(t=>{ const r=R[t.id]; if(t.id===tid||!r)return false; return r.w/Math.max(1,r.w+r.l+Math.max(0,N-gp(r)))>hi; }).length; if(above>=5)return true;
  const pct=r=>r.w/Math.max(1,r.w+r.l), others=teams.filter(t=>t.id!==tid&&R[t.id]).map(t=>R[t.id]).sort((a,b)=>pct(b)-pct(a)), fifth=others[4]; if(!fifth)return false;
  const gb=((fifth.w-me.w)+(me.l-fifth.l))/2; return left<N*.2&&gb>=8; }
/* contender: one first call-up per season (p.fcuY marks him, set in entryManage); no RNG */
function fcuBlock(tid,p){ return debutOn()&&!youthOn(tid)&&debutDue(p)&&playersOf(tid).some(q=>q!==p&&q.fcuY===G.year); }
function youthOn(tid){ if(!debutOn())return false; const t=team(tid); return raceOut(tid)||!!(t&&t.mode==='rebuild')||(tid===G.user&&mplOn('youth')); } /* 12-06x review (parity): a rebuilding club gets the September youth look whoever runs it; the user's manager pledge only adds to it */
const youthCand=p=>!p.isP?(p.age<=24||debutDue(p)):(p.age<=24||debutDue(p)); /* who counts as a prospect to look at */
const YOUTH_LB=5, YOUTH_SB=4;
function youthB(tid,p,k){ if(!p||p.foreign||p.age>24||!(p.pot>=ovr(p)+4)||!youthOn(tid))return 0; return k==='SP'?YOUTH_SB:YOUTH_LB; }
function entryVal(tid,p,lean,relief=false){ const f=p.sf&&p.sf.y===G.year?(p.sf.v+(p.sf.m||0))*.6:0; const yb=tid===G.user&&p.age<=24&&mplOn('youth')&&!p.e1&&(()=>{ const h=seasonTotalT(p,G.year,'퓨처스',tid); /* 이 구단 퓨처스 기록만(검수 11-09zx) */ return h&&(p.isP?h.outs>=30&&pRate(h).era<=3.8:h.pa>=40&&bRate(h).ops>=.76); })()?3:0; return yb+mgrForm(tid,p)*(p.isP?1:1-mgrDefW(tid)*.74)+(p.isP?(!relief&&isSPr(p)?spV(p)+2:penV(p)):offV(p)*(1-mgrDefW(tid)*.74)+p.r.def*mgrDefW(tid)*.74)+polBonus(tid,p,lean)+(p.roleProm&&rpromK(tid,p)?30:0)+f-(p.fat||0)/25+prRoleV(tid,p)+(G.gplan?gpEntB(tid,p):0) }
/* 대주자 요원(카페 11-24·구단주: 대주자로 뽑는 게 아니라 발 빠르고 어리고 기본기 있는 선수를 1군 벤치에 둔다). 27세 이하·주력 58 이상·수비 42 이상 야수에게
   1군 등록 점수를 더 준다(최대 약 6, 작전 성향 높은 감독일수록). 세계 만들기 중 없음, 난수 없음, 모든 구단 같은 규칙 */
function prRoleV(tid,p){ if(p.isP||!p.r||WORLD_BUILD>0||p.age>27||(p.r.spd??0)<58||(p.r.def??0)<42)return 0; const m=staffOff()?mgrFx(tid):G.mgr&&G.mgr[tid]; const sm=!m||m.interim?50:(mgrAttr(m),m.small??50); return clamp((p.r.spd-55)*.5,0,6)*clamp(.6+(sm-50)/80,.3,1.1); }
function setEntry(tid){ for(const p of playersOf(tid))p.e1=false; const lean=teamLean(tid);
  const ps=playersOf(tid).filter(p=>!p.ys&&healthy(p)&&psOk(p)&&!(p.joinY>G.year)&&!(p.isP&&rpPlanOf(tid,p)==='sp2')&&!cvAdapt(p)); /* 12-17 QC: a player still adapting to a conversion is not put on the opening roster (entryManage would demote him at once and start a fresh 10-day lock) */ const v=p=>entryVal(tid,p,lean); /* 개막 엔트리도 등록 가능 선수만(검수 11-07) */
  const bats=ps.filter(p=>!p.isP).sort((a,b)=>v(b)-v(a)), pits=ps.filter(p=>p.isP);
  const sp=[...pits].sort((a,b)=>(spV(b)+roleBias(tid,b)+roleKeepSP(b))-(spV(a)+roleBias(tid,a)+roleKeepSP(a))).slice(0,spRotationSize(tid));
  const pool=pits.filter(p=>!sp.includes(p)), pick=rsOpeningPen(tid,lean,pool,v);
  const rp=pool.sort((a,b)=>pick(b)-pick(a)).slice(0,spRotationSize(tid)===6?9:10);
  const ln=makeLineupFrom(tid,bats); const st=new Set(Object.values(ln).map(p=>p.id));
  const bench=bats.filter(p=>!st.has(p.id)); const c=bench.find(p=>p.pos==='C');
  const bsel=(c?[c]:[]).concat(bench.filter(p=>p!==c)).slice(0,5);
  [...Object.values(ln),...bsel,...sp,...rp].forEach(p=>{p.e1=true;p.upDay=G.day;});
  entryManage(tid,false,true); }
/* 엔트리 사유에 붙일 2군 기록 한 줄 */
function futLn(p){ const h=seasonTotal(p,G.year,'퓨처스'); if(!h)return ''; return p.isP?(h.outs>=9?` · 2군 ERA ${pRate(h).era.toFixed(2)}`:''):(h.pa>=15?` · 2군 ${h.pa}타석 OPS ${fmt3(bRate(h).ops)}`:''); }
const isC=p=>!p.isP&&p.pos==='C', cN=L=>L.filter(p=>isC(p)&&healthy(p)).length; /* 포수 보호는 뛸 수 있는 포수만 센다(검수 11-09zh) */
/* 포수가 아닌 선수를 올리려고 1군 포수를 2명 아래로 내리지 않는다(자동 등록·단장 콜업 공통, 검수 11-09) */
/* 12-18 QC: only a healthy catcher is protected (sending an injured one down leaves the healthy count as it is) */
const cHoldC=(x,L)=>isC(x)&&healthy(x)&&cN(L)<=2, cProt=(x,c,L)=>!isC(c)&&cHoldC(x,L);
/* 12-17 QC: the send-down attached to a call-up never leaves the 1군 short of 9 healthy position players (direct demotion: entryDownWhy).
   x goes down, inn comes up. Every club (user GM requests, manager, AI), no RNG */
const posN=L=>L.filter(p=>!p.isP&&healthy(p)).length;
const pos9Ok=(ent,x,inn)=>{ if(!x||x.isP||!healthy(x))return true; const n=posN(ent), a=n-1+(inn&&!inn.isP&&healthy(inn)&&!ent.includes(inn)?1:0); return a>=9||a>=n; };
/* 12-17 QC: directly demoting one of the last two healthy 1군 catchers is allowed, but warned when no 2군 catcher can come up */
const C_WARN='교체 가능한 포수가 1명만 남습니다';
function entryDownWarn(p,tid=G.user){ if(!p||!isC(p)||!p.e1||!healthy(p))return ''; const PS=playersOf(tid); return cN(PS.filter(x=>x.e1))<=2&&!PS.some(x=>isC(x)&&canUp(x))?C_WARN:''; }
/* 12-17 QC: entry buttons (call-up / send-down) in the entry screen. Mid-series (psEntryOpen false) both are off with a short note */
const PS_LOCK_NOTE='다음 시리즈 전 변경 가능';
function entryBtnState(p,up){ if(psEntryOpen(p.team)===false)return {on:false,why:PS_LOCK_NOTE}; if(up&&!canUp(p))return {on:false,why:upWhy(p)}; if(!up){ const w=entryDownWhy(p,p.team); if(w)return {on:false,why:w}; } return {on:true,why:''}; } /* 12-18 QC: send-down off by the same check as the request */
/* 12-05 playtest: an AI 1군 carried 5 catchers and 2 outfielders for months (bench picks and swaps went by value alone; a catcher's glove lifts his value
   though he plays nowhere else). The manager keeps a playable bench: at most 3 catchers, at least 4 outfielders and 5 infielders (1B included) when 2군
   has them. A player counts for a group by his position or a trained one (subsOf, experience 50+). Every club (the user's manager too), no RNG, off while
   the world is built so new worlds match. */
const SHAPE_G={IF:['1B','2B','3B','SS'],OF:['LF','CF','RF']}, SHAPE_MIN={IF:5,OF:4}, C_MAX=3;
const shapeCan=(p,g)=>!p.isP&&p.pos!=='C'&&(SHAPE_G[g].includes(p.pos)||subsOf(p).some(k=>SHAPE_G[g].includes(k)));
const shapeN=(L,g)=>L.filter(p=>healthy(p)&&shapeCan(p,g)).length;
/* moving inn up (and out down) keeps the bench shape: no 4th catcher, and a group at or under its minimum does not lose a man */
function shapeOk(ent,inn,out){ if(WORLD_BUILD>0)return true; if(inn&&isC(inn)&&!(out&&isC(out))&&ent.filter(isC).length>=C_MAX)return false;
  if(out&&!out.isP&&healthy(out))for(const g in SHAPE_G)if(shapeCan(out,g)&&!(inn&&shapeCan(inn,g))&&shapeN(ent,g)<=SHAPE_MIN[g])return false; return true; }
function entryShapeFix(tid,PS,v,moves){ if(WORLD_BUILD>0)return 0; let n=0;
  for(let it=0;it<6;it++){ const ent=PS.filter(p=>p.e1), d=depth(tid), core=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].map(p=>p.id)), up=PS.filter(p=>canUp(p)&&!p.isP&&!fcuBlock(tid,p)&&!(debutOn()&&!youthOn(tid)&&debutDue(p)&&ent.some(debutDue))); /* 12-05 review: the contender's one-first-call-up limit holds here too */
    let out=null, inn=null, why='';
    if(ent.filter(isC).length>C_MAX){ out=ent.filter(p=>isC(p)&&!core.has(p.id)).sort((a,b)=>Number(healthy(a))-Number(healthy(b))||v(a)-v(b))[0]; const short=Object.keys(SHAPE_G).filter(g=>shapeN(ent,g)<SHAPE_MIN[g]);
      inn=up.filter(p=>!isC(p)).sort((a,b)=>short.filter(g=>shapeCan(b,g)).length-short.filter(g=>shapeCan(a,g)).length||v(b)-v(a))[0]; why='포수 과다'; }
    else for(const g of ['OF','IF']){ if(shapeN(ent,g)>=SHAPE_MIN[g])continue; inn=up.filter(p=>shapeCan(p,g)).sort((a,b)=>v(b)-v(a))[0]; if(!inn)continue;
      out=ent.filter(p=>!p.isP&&!core.has(p.id)&&!shapeCan(p,g)&&(isC(p)?cN(ent)>2:true)&&shapeOk(ent,inn,p)).sort((a,b)=>Number(healthy(a))-Number(healthy(b))||v(a)-v(b))[0]; why=g==='OF'?'외야 자원 부족':'내야 자원 부족'; if(out)break; }
    if(!out||!inn)break; out.e1=false; out.downDay=G.day; inn.e1=true; inn.upDay=G.day; n++; moves.push(`${out.name} 말소 · ${inn.name} 콜업(${why}${futLn(inn)})`); }
  return n; }
/* cafe 1165 (12-19): a slot the GM's send-down opened is filled like for like (pitcher for pitcher; catcher, infielder or outfielder for the same group),
   best entryVal first (this year's 2군/1군 form, fatigue, the manager's style), then the old rule. The one filled that way is marked (p.autoUp) so a
   call-up the GM asks for the same day takes that slot back (reqEntry). No RNG, off while the world is built */
const entGrp=p=>p.isP?'P':isC(p)?'C':SHAPE_G.OF.includes(p.pos)?'OF':'IF';
function entryManage(tid,weekly,quiet,vac){ if(!entryOn())return; if(psEntryOpen(tid)===false)return; /* KBO: no entry change mid-series, AI and user alike (owner 11-27) */ const lim=entryLimit(); const lean=teamLean(tid); const VM=[new Map(),new Map()]; const v=p=>{ const M=VM[p.e1?1:0]; let x=M.get(p.id); if(x===undefined){ x=entryVal(tid,p,lean); M.set(p.id,x); } return x; }; /* 성능: 기용 점수는 한 번 호출 안에서 선수·1군 여부마다 한 번만(entryVal이 1군 여부를 본다) */ const PS=playersOf(tid); /* 이 안에서는 소속이 바뀌지 않는다: 명단은 한 번만 */ const moves=[];
  for(const p of PS)if(p.autoUp&&!(p.autoUp.y===G.year&&p.autoUp.d===G.day))delete p.autoUp;
  for(const p of PS)if(p.e1&&(p.injOut>3||p.ys||cvAdapt(p)||p.hold||p.susp>G.day||p.boy>G.day||(p.isP&&rpPlanOf(tid,p)==='sp2')||!psOk(p))){ p.e1=false; p.downDay=G.day; moves.push(`${p.name} 말소(${p.injOut>3?'부상':p.ys?'육성':cvAdapt(p)?'전향 적응':p.boy>G.day?'훈련 불참':p.hold?'연봉 미계약':p.susp>G.day?'출장 정지':!psOk(p)?'포스트시즌 등록 마감 뒤 영입':'2군 선발 수업'})`); } /* 미계약·출장 정지 선수가 1군 자리를 차지하지 않게(검수 11-07) */
  let ent=PS.filter(p=>p.e1);
  if(ent.length>lim){ const d=depth(tid); const core=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].map(p=>p.id)); ent.filter(p=>!core.has(p.id)&&!cHoldC(p,ent)).sort((a,b)=>v(a)-v(b)).slice(0,ent.length-lim).forEach(p=>{p.e1=false;p.downDay=G.day;moves.push(`${p.name} 말소(엔트리 인원 초과 · 기용 순위 낮음)`);}); ent=PS.filter(p=>p.e1); }
  /* 건강한 야수가 9명이 안 되면 다친 야수를 2군의 건강한 야수로 바꾼다: 8인 타순 경기 방지(검수 11-09zh) */
  for(let g=0;g<9&&ent.filter(p=>!p.isP&&healthy(p)).length<9;g++){ const c=PS.filter(p=>canUp(p)&&!p.isP).sort((a,b)=>v(b)-v(a))[0]; if(!c)break;
    if(ent.length>=lim){ const d=depth(tid); const out=ent.filter(p=>!p.isP&&!healthy(p)).sort((a,b)=>v(a)-v(b))[0]||ent.filter(p=>p.isP&&!d.sp.includes(p)&&!d.pen.slice(0,4).includes(p)).sort((a,b)=>v(a)-v(b))[0]; if(!out)break; out.e1=false; out.downDay=G.day; ent=ent.filter(p=>p!==out); moves.push(`${out.name} 말소(${healthy(out)?'야수 자리 확보':'부상'})`); }
    c.e1=true; c.upDay=G.day; ent.push(c); moves.push(`${c.name} 콜업(건강한 야수 9명 채우기${futLn(c)})`); }
  const vq=Array.isArray(vac)&&!(WORLD_BUILD>0)?vac.filter(Boolean):[];
  while(ent.length<lim){ const np=ent.filter(p=>p.isP).length; const xp=debutOn()&&!youthOn(tid); /* 12-05 expanded roster, in the race: by need (arms to 16, a 3rd catcher), at most one first call-up */
    const needP=xp?np<16:np<Math.round(lim*.5), needC=xp&&!needP&&ent.filter(isC).length<3; const pool=PS.filter(p=>canUp(p)&&!(xp&&debutDue(p)&&ent.some(debutDue))&&!fcuBlock(tid,p));
    const pool2=pool.filter(p=>shapeOk(ent,p,null)&&(!needC||isC(p))); const w=vq.shift(), byV=(a,b)=>v(b)-v(a); const c=(w?pool2.filter(p=>entGrp(p)===entGrp(w)).sort(byV)[0]||pool2.filter(p=>p.isP===w.isP).sort(byV)[0]:null)||pool2.filter(p=>p.isP===needP).sort(byV)[0]||pool2.sort(byV)[0]||pool.sort(byV)[0]; if(!c)break; if(w)c.autoUp={y:G.year,d:G.day,pd:c.downDay??null,pu:c.upDay??null,o:w.id}; c.e1=true; c.upDay=G.day; ent.push(c); moves.push(`${c.name} 콜업(${w?`${w.name} 자리`:c.isP?'투수 빈자리':'야수 빈자리'} 보충${futLn(c)})`); }
  if(debutOn()&&!WORLD_BUILD){ const yo=youthOn(tid), d=depth(tid), core=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].map(p=>p.id)); /* 9월 확대 엔트리(위 DEBUT_N 설명) */
    if(yo){ const isY=p=>p.e1&&!core.has(p.id)&&!p.foreign&&!p.ys&&youthCand(p); const due=PS.filter(isY).length; /* out of the race / rebuild: prospects up and staying */
      const C=PS.filter(p=>canUp(p)&&!p.foreign&&youthCand(p)).sort((a,b)=>(b.pot-a.pot)||v(b)-v(a)).slice(0,Math.max(0,DEBUT_N-due));
      for(const c of C){ ent=PS.filter(p=>p.e1); const out=ent.filter(p=>!core.has(p.id)&&!youthCand(p)&&!cProt(p,c,ent)&&shapeOk(ent,c,p)&&G.day-(p.upDay||0)>=3).sort((a,b)=>v(a)-v(b))[0]; if(!out)break;
        out.e1=false; out.downDay=G.day; c.e1=true; c.upDay=G.day; moves.push(`${out.name} 말소 · ${c.name} 콜업(순위가 정해져 유망주 기회${futLn(c)})`); } }
    else for(const p of PS.filter(q=>q.e1&&debutDue(q)&&!core.has(q.id)&&G.day-(q.upDay||0)>=10)){ /* contender: a first look who has not played in 10 days goes back down */
      const c=PS.filter(q=>canUp(q)&&q.isP===p.isP&&!debutDue(q)&&shapeOk(PS.filter(z=>z.e1),q,p)).sort((a,b)=>v(b)-v(a))[0]; p.e1=false; p.downDay=G.day; moves.push(`${p.name} 말소(첫 1군 기회, 10일 동안 출전 없음)`); if(c){ c.e1=true; c.upDay=G.day; moves.push(`${c.name} 콜업(확대 엔트리${futLn(c)})`); } }
    if(!yo)for(const p of PS)if(p.e1&&debutDue(p)&&p.fcuY!==G.year)p.fcuY=G.year; ent=PS.filter(p=>p.e1); }
  if(weekly){ const d=depth(tid); const core=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].map(p=>p.id));
    for(const isP of [false,true]){ const out=ent.filter(p=>p.isP===isP&&!core.has(p.id)&&G.day-(p.upDay||0)>=7&&!cHoldC(p,ent)&&!(youthOn(tid)&&youthCand(p))).sort((a,b)=>v(a)-v(b))[0]; const inn=PS.filter(p=>canUp(p)&&p.isP===isP&&(!out||shapeOk(ent,p,out))&&!fcuBlock(tid,p)).sort((a,b)=>v(b)-v(a))[0];
      if(out&&inn&&v(inn)>v(out)+2.5){ out.e1=false; out.downDay=G.day; inn.e1=true; inn.upDay=G.day; moves.push(`${out.name} 말소(주전·필승조 밖, 최근 1주 넘게 쓰임 적음) · ${inn.name} 콜업(2군에서 더 나은 선수${futLn(inn)})`); } } }
  entryRecall(tid,PS,v,moves); entryShapeFix(tid,PS,v,moves);
  /* 포수는 1군에 2명 이상: 주전이 지치면 쉬게 할 백업이 있어야 한다(카페 피드백 11-08: 백업 포수를 2군으로 내려 지친 주전이 계속 나옴) */
  for(let g=0;g<3&&(ent=PS.filter(p=>p.e1)).filter(p=>isC(p)&&healthy(p)).length<2;g++){ /* 다친 포수는 세지 않는다(검수 11-09t) */ const c=PS.filter(p=>canUp(p)&&isC(p)).sort((a,b)=>v(b)-v(a))[0]; if(!c)break;
    if(ent.length>=lim){ const d=depth(tid); const core=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].map(p=>p.id)); const out=ent.filter(p=>isC(p)&&!healthy(p)).sort((a,b)=>v(a)-v(b))[0]||ent.filter(p=>!p.isP&&!isC(p)&&!core.has(p.id)).sort((a,b)=>v(a)-v(b))[0]||ent.filter(p=>!core.has(p.id)&&!isC(p)).sort((a,b)=>v(a)-v(b))[0]; if(!out)break; out.e1=false; out.downDay=G.day; moves.push(`${out.name} 말소(백업 포수 자리)`); }
    c.e1=true; c.upDay=G.day; moves.push(`${c.name} 콜업(1군 포수 2명 유지${futLn(c)})`); }
  /* AI 구단은 건강한 1군 야수 9명 유지: 단기 부상 야수가 자리를 차지해 8명 타순으로 치르지 않게 2군에서 올린다(검수 11-09zn) */
  if(tid!==G.user)for(let g=0;g<9&&(ent=PS.filter(p=>p.e1)).filter(p=>!p.isP&&healthy(p)).length<9;g++){ const c=PS.filter(p=>canUp(p)&&!p.isP).sort((a,b)=>v(b)-v(a))[0]; if(!c)break;
    if(ent.length>=lim){ const d=depth(tid); const core=new Set([...d.sp,...d.pen.slice(0,4)].map(p=>p.id)); const out=ent.filter(p=>!p.isP&&!healthy(p)).sort((a,b)=>v(a)-v(b))[0]||ent.filter(p=>p.isP&&!core.has(p.id)).sort((a,b)=>v(a)-v(b))[0]; if(!out)break; out.e1=false; out.downDay=G.day; }
    c.e1=true; c.upDay=G.day; }
  /* 사전검사가 센 콜업 가능 투수를 실제 엔트리에도 채운다. 가득 찬 엔트리의 단기 부상·야수 여분 때문에 7명으로 치르지 않게 한다(검수 11-18 #450~451). */
  for(let g=0;g<8&&(ent=PS.filter(p=>p.e1)).filter(p=>p.isP&&healthy(p)).length<8;g++){ const c=PS.filter(p=>canUp(p)&&p.isP).sort((a,b)=>v(b)-v(a))[0]; if(!c)break;
    if(ent.length>=lim){ const d=depth(tid), core=new Set(d.start.map(p=>p.id)); const out=ent.filter(p=>!healthy(p)).sort((a,b)=>v(a)-v(b))[0]||ent.filter(p=>!p.isP&&!core.has(p.id)&&!cProt(p,c,ent)&&pos9Ok(ent,p,c)).sort((a,b)=>v(a)-v(b))[0]; if(!out)break; out.e1=false; out.downDay=G.day; moves.push(`${out.name} 말소(건강한 투수 자리)`); }
    c.e1=true; c.upDay=G.day; moves.push(`${c.name} 콜업(건강한 투수 8명 채우기${futLn(c)})`); }
  if(tid===G.user&&moves.length&&!quiet)note('엔트리',`감독이 1군 엔트리를 조정했습니다: ${moves.join(', ')}.`); }
/* Cafe 11-25 (리아네트): a regular sent down for injury/suspension/discipline came back eligible but stayed in 2군 for months.
   His slot was refilled at once and the only way back was the Monday swap (one per type per week, behind every other 2군 candidate).
   Daily, every club (user's manager too): the best re-registrable 2군 player who is better than the weakest regular of his type
   (lineup / rotation / top-4 pen) and clearly better (+2.5) than the weakest non-core 1군 player of that type replaces him.
   One per type per day. canUp keeps the 10-day rule and every active reason (injury, suspension, boycott, hold, sp2, NT).
   No RNG; off while the world is built. */
const RECALL_GAP=2.5;
function entryRecall(tid,PS,v,moves){ if(WORLD_BUILD>0||period()!=='season')return 0; let n=0;
  for(const isP of [false,true]){ const C=PS.filter(p=>p.isP===isP&&canUp(p)&&!fcuBlock(tid,p)); if(!C.length)continue; const c=C.sort((a,b)=>v(b)-v(a))[0];
    const ent=PS.filter(p=>p.e1), d=depth(tid), coreL=isP?[...d.sp,...d.pen.slice(0,4)]:d.start, core=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].map(p=>p.id));
    const reg=coreL.filter(p=>p.e1&&healthy(p)); if(!reg.length||v(c)<=Math.min(...reg.map(v)))continue; /* not regular-calibre: leave it to the weekly swap */
    const out=ent.filter(p=>p.isP===isP&&!core.has(p.id)&&!cProt(p,c,ent)&&shapeOk(ent,c,p)&&!(youthOn(tid)&&youthCand(p))).sort((a,b)=>v(a)-v(b))[0];
    if(!out||!(v(c)>v(out)+RECALL_GAP))continue;
    out.e1=false; out.downDay=G.day; c.e1=true; c.upDay=G.day; n++; moves.push(`${out.name} 말소 · ${c.name} 콜업(주축 복귀${futLn(c)})`); }
  return n; }
/* Old saves (11-25): drop expired boycott marks and impossible future send-down days that would keep canUp false. Idempotent, no RNG. */
function entryStaleFix(){ if(!G||!G.players)return 0; let n=0; for(const p of Object.values(G.players)){
    if(p.boy!=null&&!(p.boy>=G.day)){ delete p.boy; n++; }
    if(p.downDay!=null&&p.downDay>G.day){ p.downDay=G.day; n++; }
    if(p.team==null&&p.e1){ p.e1=false; n++; } }
  return n; }
/* 돌아온 주축을 다시 1군에(사용자 피드백 11-05: 대표팀에서 돌아온 핵심 3명이 한국시리즈 1차전까지 2군에 남음).
 후보마다 같은 투수·야수 중 기용 순위가 가장 낮은 1군 선수보다 확실히 나으면 바꾼다. 자리가 비면 그냥 올린다 */
function entryUpgrade(tid,cands,why){ if(!entryOn())return []; if(psEntryOpen(tid)===false)return []; const lean=teamLean(tid), v=p=>entryVal(tid,p,lean), lim=entryLimit(), moves=[];
  for(const c of cands.filter(p=>p&&p.team===tid&&canUp(p)&&!fcuBlock(tid,p)) /* 12-06x review: a military/NT return is no second September first call-up for a contender */ /* 10일 재등록 규칙·입단 예정·차출 중도 같은 기준(검수 11-07) */ /* 2군 선발 수업 투수는 올리지 않는다(바로 말소됨) */.sort((a,b)=>v(b)-v(a))){ const ent=playersOf(tid).filter(p=>p.e1);
    if(ent.length<lim){ c.e1=true; c.upDay=G.day; moves.push(`${c.name} 등록`); continue; }
    const out=ent.filter(p=>p.isP===c.isP&&!cands.includes(p)&&!cProt(p,c,ent)&&shapeOk(ent,c,p)).sort((a,b)=>(isC(c)?Number(isC(b)&&!healthy(b))-Number(isC(a)&&!healthy(a)):0)||v(a)-v(b))[0]; if(out&&(!healthy(out)||v(c)>v(out)+1)){ out.e1=false; out.downDay=G.day; c.e1=true; c.upDay=G.day; moves.push(`${c.name} 등록 · ${out.name} 말소`); } }
  if(tid===G.user&&moves.length)note('엔트리',`감독이 1군 엔트리를 조정했습니다${why?`(${why})`:''}: ${moves.join(', ')}.`); return moves; }
/* 1군에 올릴 수 없는 사유(canUp이 거짓일 때). 엔트리 관리 화면이 버튼 옆에 같은 문구를 보여 준다(카페 피드백 11-09v) */
function upWhy(p){ return p.isP&&rpPlanOf(p.team,p)==='sp2'?'2군 선발 수업 중입니다. \'보직 바꾸고 1군 등록\'을 누르면 수업을 마치고 등록을 요청합니다.':p.ys?'육성선수는 정식 선수로 등록해야 1군에 올릴 수 있습니다.':p.cv&&p.cv.ad>G.day?`전향 적응 중입니다(${dmd(p.cv.ad)}부터 1군 등록 가능).`:p.susp>G.day?`출장 정지 중입니다(${dmd(p.susp)}부터 출장 가능).`:p.hold?'연봉 미계약 상태입니다. 계약을 먼저 마쳐야 합니다.':p.boy>G.day?`훈련 불참 중입니다(${dmd(p.boy)}부터 복귀 가능).`:p.fLeave>G.day?`귀국 휴가·결장 요청 중입니다(${dmd(p.fLeave)}부터 복귀 가능).`:p.injOut>0?'부상 중입니다.':p.frehab?'부상 대체 외국인을 둔 재활 명단에 있습니다.':p.e1?'이미 1군에 있습니다.':!psOk(p)?'8월 15일 이후 영입한 선수는 포스트시즌 엔트리에 넣을 수 없습니다.':isAway(p)?'대표팀 차출·군 복무 중입니다.':p.joinY>G.year?'다음 시즌 입단 선수입니다.':p.downDay!=null&&G.day-p.downDay<10?`말소 후 10일이 지나야 다시 등록할 수 있습니다(${dmd(p.downDay+10)}부터).`:'지금은 등록할 수 없습니다.'; }
/* 직접 건의·감독 메일·회의가 실행 직전 같은 인원 보호를 사용한다. */
/* 12-18 QC: every way out of the 1군 (send-down, 육성 conversion, feud separation) runs this one check. User and AI alike, no RNG */
function e1OutWhy(p,tid=p&&p.team){ if(!p||!p.e1)return ''; { const lw=psEntryLockWhy(tid,p,false); if(lw)return lw; }
  if(!p.isP&&healthy(p)&&playersOf(tid).filter(x=>x.e1&&!x.isP&&healthy(x)).length<=9&&!playersOf(tid).some(x=>!x.isP&&canUp(x)))return '1군의 건강한 야수가 9명뿐이고 2군에서 바로 올릴 야수가 없어(재등록 대기·부상) 말소하면 타순을 채울 수 없습니다.';return ''; }
function entryDownWhy(p,tid=G.user){ if(!p||p.team!==tid)return '대상이 아닙니다.'; if(!p.e1)return '이미 1군에 없습니다.'; return e1OutWhy(p,tid); }
function entryUpPlan(p,tid=G.user,cross=false){ if(!p||p.team!==tid)return {why:'선수가 우리 구단에 없습니다.'};{ const lw=psEntryLockWhy(tid,p,true); if(lw)return {why:lw}; }if(!canUp(p))return {why:upWhy(p)};const ent=playersOf(tid).filter(x=>x.e1);if(ent.length<entryLimit())return {out:null};
  const d=depth(tid),core=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].map(x=>x.id)),lean=teamLean(tid);
  const out=ent.find(x=>isC(p)&&isC(x)&&!healthy(x))||ent.filter(x=>x.isP===p.isP&&!core.has(x.id)&&!cProt(x,p,ent)&&pos9Ok(ent,x,p)).sort((a,b)=>ovr(a)-ovr(b))[0]||(cross?ent.find(x=>!core.has(x.id)&&!cProt(x,p,ent)&&pos9Ok(ent,x,p)):null);
  return out?{out}:{why:`1군 엔트리에 자리가 없어 ${p.name}을(를) 올리지 못했습니다(내릴 비핵심 선수가 없음).`}; }
/* cafe 1165 (12-19): the GM's send-down. The manager fills the slot like for like (entryManage vac) and the reply names who came up. */
function entryDownFill(p,tid=G.user){ const was=new Set(playersOf(tid).filter(x=>x.e1).map(x=>x.id)); p.e1=false; p.downDay=G.day; entryManage(tid,false,true,[p]);
  const nw=playersOf(tid).filter(x=>x.e1&&!was.has(x.id)); return nw.length?` 빈자리는 ${nw.map(x=>`${x.name}(${posLabel(x)})`).join(', ')}이(가) 채웁니다. 오늘 다른 2군 선수를 콜업 건의하면 그 선수가 이 자리에 대신 올라갑니다.`:''; }
/* The player the manager put in today for a GM send-down, who has not played yet: a same-day call-up request takes his slot and he goes back
   as if never registered (his old re-registration date), not a new 10-day wait. Same type first. Never one whose leaving breaks the catcher pair or nine bats */
function entAutoBack(ent,p){ const played=x=>{ const L=x.gl&&x.gl.y===G.year?x.gl.g||[]:[]; return L.some(r=>r[0]===G.day); };
  const C=ent.filter(x=>x!==p&&x.autoUp&&x.autoUp.y===G.year&&x.autoUp.d===G.day&&x.reqUp!==G.day&&!played(x)&&!cProt(x,p,ent)&&pos9Ok(ent,x,p));
  return C.find(x=>x.isP===p.isP&&entGrp(x)===entGrp(p))||C.find(x=>x.isP===p.isP)||C[0]||null; }
function entAutoUndo(x){ const a=x.autoUp||{}; x.e1=false; for(const [k,v] of [['downDay',a.pd],['upDay',a.pu]]){ if(v!=null)x[k]=v; else delete x[k]; } delete x.autoUp; }
function reqEntry(id,up){ const p=G.players[id]; const m=G.mgr[G.user]; if(!p||p.team!==G.user)return '대상이 아닙니다.'; if(!entryOn())return '시즌 중에만 엔트리를 바꿀 수 있습니다.'; if(!m)return '감독이 없습니다.';
  if(up){ const lw=psEntryLockWhy(G.user,p,true); if(lw)return lw; }
  if(up&&!canUp(p))return upWhy(p);
  if(!up){const why=entryDownWhy(p);if(why)return why;} /* 검수 11-09zx */
  const cw=up?'':entryDownWarn(p), cwT=cw?` 주의: ${cw}.`:''; /* 12-17 QC: warn, do not block */
  if(!up&&mgrOutReq(p)){ mgrOutGrant(p,'down'); const fl=entryDownFill(p); addLog(`${p.name}이(가) 단장 요청으로 1군에서 말소되었습니다.`); return `${m.name} 감독이 정리를 요청했던 선수라 바로 받아들였습니다. ${p.name} 말소(${reupTxt(p)}). 감독 관계 조금 개선.${fl}${cwT}`; } /* 감독 스스로 정리해 달라던 선수를 '필요한 선수'라며 거절하지 않게(카페 11-08) */
  { const br=mplBreakListen(`${p.name} ${up?'콜업':'말소'}`); if(br){ m.rel=clamp(m.rel,0,100); return br; } }
  mgrFix(m); const a=clamp(.78-(m.ego-50)/70+(m.rel-60)/120+(mplOn('listen')?.3:0),.15,mplOn('listen')?.98:.95); /* 영입 면담에서 '단장 건의 존중'을 약속받았으면 거의 받아들인다 */ const ok=hn('req'+G.day,id)>-1.2&&R()<a;
  if(!ok){ m.rel=clamp(m.rel-2,0,100); mail('감독실',`${p.name} ${up?'콜업':'말소'} 요청 거절`,`${m.name} 감독: ${up?`${p.name}은(는) 아직 1군에 올릴 때가 아니라고 봅니다.`:`${p.name}은(는) 지금 팀에 필요한 선수입니다.`} 엔트리는 제가 판단하겠습니다.`,{kind:'감독'}); return `${m.name} 감독이 요청을 받아들이지 않았습니다.`; }
  if(up){ const ent=playersOf(G.user).filter(x=>x.e1); if(ent.length>=entryLimit()){ const d=depth(G.user); const core=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].map(x=>x.id)); const lean=teamLean(G.user), ev=x=>entryVal(G.user,x,lean), low=L=>L.sort((a,b)=>ev(a)-ev(b))[0];
      /* cafe 12-06 (ksh4089): two call-up requests on one day both stay. A player the GM had called up today is never the one sent down; a same-position non-core player goes first, then the same type, then any non-core (never a core regular or the 2nd catcher). No room: the request fails and says why */
      const free=x=>!core.has(x.id)&&!cProt(x,p,ent)&&x.reqUp!==G.day&&pos9Ok(ent,x,p); const au=entAutoBack(ent,p); if(au){ entAutoUndo(au); addLog(`${au.name}이(가) ${p.name} 등록 자리로 2군에 돌아갔습니다.`); } const out=au?null:ent.filter(x=>isC(p)&&isC(x)&&!healthy(x)&&x.reqUp!==G.day)[0]||low(ent.filter(x=>x.isP===p.isP&&x.pos===p.pos&&free(x)))||low(ent.filter(x=>x.isP===p.isP&&free(x)))||low(ent.filter(free));
      if(!out&&!au){ const t=`${p.name}을(를) 올릴 자리가 없습니다: 1군에서 내릴 수 있는 선수가 없습니다(주전·선발진·필승조, 두 번째 포수, 건강한 야수 9명, 오늘 건의로 올린 선수는 내리지 않음).`; mail('감독실',`${p.name} 콜업 건의 보류`,`${m.name} 감독: ${t}`,{kind:'감독'}); return `${m.name} 감독이 건의는 받아들였지만 ${t}`; }
      if(out){ out.e1=false; out.downDay=G.day; addLog(`${out.name}이(가) ${p.name} 등록 자리로 1군에서 말소되었습니다.`); } }
    p.e1=true; p.upDay=G.day; p.reqUp=G.day; addLog(`${p.name}이(가) 단장 요청으로 1군에 등록되었습니다.`); return `${m.name} 감독이 받아들였습니다. ${p.name} 1군 등록.`; }
  const fl=entryDownFill(p); addLog(`${p.name}이(가) 단장 요청으로 1군에서 말소되었습니다.`); return `${m.name} 감독이 받아들였습니다. ${p.name} 말소(${reupTxt(p)}).${fl}${cwT}`; }
/* 육성선수 전환: 연봉 1억 이하·FA·다년계약(다음 시즌 계약 포함) 아님. 깎인 연봉은 전환일부터만(그 전 기간은 원래 연봉, payYear의 ysAdj) */
const ysOk=p=>!p.foreign&&!p.ys&&!p.faC&&!p.ext&&!p.extNext&&p.sal<=100;
function ysSet(p){ { const C=G.contract; if(C&&!C.done&&(C.ended||[]).includes(p.id)){ C.ended=C.ended.filter(x=>x!==p.id); if(C.neg)delete C.neg[p.id]; delete p.newSal; } } /* 연봉 협상 중 육성 전환: 협상은 끝나고 육성 연봉으로(확정이 합의 연봉으로 덮어쓰지 않게, 검수 11-09x) */ delete p.hold; /* 미계약 협상도 육성 연봉으로 끝난다(검수 11-09zx) */ if(p.e1)p.downDay=G.day; p.ys=true; p.e1=false; const s0=p.sal; p.ysSal0=s0; p.sal=Math.min(s0,MIN_SAL); if(s0>p.sal)p.ysCut={y:G.year,d:G.day,s0,t:p.team,low:p.sal}; }
/* 연봉 산정 기간(정규시즌, payWin) 중 [a,b) 비율: 이적·복무 일할과 같은 기준(검수 11-08: 달력 1년으로 나눔) */
function ysWinF(y,a,b,p){ const [w0,w1]=payWin(y); const s=Math.max(a,w0), e=Math.min(b,w1); if(e<=s)return 0; const m=p&&p.mil, mf=m&&(m.from??m.pf), mu=m&&(m.until||m.pu), sv=mf==null||!mu?0:Math.max(0,Math.min(e,mu)-Math.max(s,mf)); return clamp((e-s-sv)/(w1-w0),0,1); } /* 군 복무한 날은 원래 연봉도 0이라 보정에서 뺀다(payFrac와 같은 기준, 검수 11-09x) */
function ysAdj(p,y,tid){ tid=tid??p.team; let v=0; const c=p.ysCut; if(c&&c.y===y&&(c.t??p.team)===tid&&(p.ys||p.team!==tid))v+=(c.s0-(c.low??p.sal))*ysWinF(y,-1e9,c.d,p); /* 방출돼도 전환 전 기간은 원래 연봉(검수 11-08) */
  for(const g of (p.ysGap||[]))if(g.y===y&&(g.t??tid)===tid)v-=(g.s0-g.s)*ysWinF(y,g.d0,g.d1,p); /* 육성으로 있던 기간은 깎인 연봉(정식 복귀 뒤에도, 검수 11-08) */ return v; }
/* one move each way, shared by the single moves (toYS/fromYS) and the swap (ysSwap, cafe 12-17). sw: skip the 육성 count check, the swap checks the count after both moves */
function ysDownWhy(p,tid,sw){ if(!p||p.team!==tid||p.foreign||p.ys)return '대상이 아닙니다.'; if(!ysOk(p))return '연봉 1억 원 이하이고 FA·다년계약이 아닌 선수만 육성선수로 돌릴 수 있습니다.'; if(!sw&&ysN(tid)>=YS_MAX)return `육성선수는 ${YS_MAX}명까지입니다.`; if(p.e1&&entryOn()){ const w=e1OutWhy(p,tid); if(w)return `1군 선수라 육성으로 돌리면 1군에서 빠집니다. ${w}`; } return ''; }
function toYS(id){ const p=G.players[id]; if(G.unemp)return '대상이 아닙니다.'; { const w=ysDownWhy(p,G.user); if(w)return w; }
  ysSet(p); /* 1군에서 빠지는 모든 길은 같은 말소 규칙(10일 뒤 재등록) */ addLog(`${p.name}을(를) 육성선수로 돌렸습니다. 정식 로스터에서 빠집니다.`); return ''; }
function ysUnset(p){ p.ys=false; if(!(WORLD_BUILD>0))p.regD=G.day; /* 12-18: registration day, a fresh call-up is protected from roster trims (13_roster newArrival) */ if(p.ysCut&&(p.ysCut.t??p.team)!==p.team){ delete p.ysSal0; return; } /* cut by a former club: the new contract stands, the old salary is not restored here and the gap stays with that club's books (cafe review 11-22: 3,300만 → 6,500만 on registration) */ if(p.ysCut){ const c=p.ysCut; p.ysGap=(p.ysGap||[]).filter(g=>g.y>=G.year-1); p.ysGap.push({y:G.year,d0:c.y===G.year?c.d:dnum(G.year,1,1),d1:G.day,s0:p.ysSal0??c.s0,s:p.sal,t:p.team}); } delete p.ysCut; if(p.ysSal0!=null){ p.sal=Math.max(p.sal,p.ysSal0); delete p.ysSal0; } /* 육성으로 돌릴 때 깎인 연봉을 되돌린다 */ }
/* fromYS와 같은 조건(5월 1일부터, 포스트시즌·결산 전 아님, 정원)으로 AI도 육성선수를 정식으로 올린다(11-17 드래프트 보정).
   예전에는 AI 구단에 이 길이 없어 미지명·트라이아웃 육성선수가 AI 구단에서는 1군을 밟을 수 없었다(사람 단장만 fromYS).
   주 1회, 가장 나은 육성선수가 정식 2군 하위(정식 국내 선수 keepScore 하위 10명 평균)보다 3 이상 나으면 올린다. 정원이 차 있으면 그중 가장 낮은 선수를 육성으로 돌릴 수 있을 때만(toYS와 같은 조건) 맞바꾼다 */
function aiYsUp(tid){ if(tid===ME()||period()!=='season'||G.day<KD(5,1)||preSettle())return 0;
  const c=ysList(tid).filter(p=>!p.foreign&&healthy(p)&&!(p.joinY>G.year)).sort((a,b)=>keepScore(b)-keepScore(a))[0]; if(!c)return 0;
  const reg=domestic(tid).filter(p=>!p.ys&&!p.e1&&!(p.joinY>G.year)&&!milServing(p)).sort((a,b)=>keepScore(a)-keepScore(b)); if(reg.length<10)return 0;
  const bar=reg.slice(0,10).reduce((a,p)=>a+keepScore(p),0)/10; if(keepScore(c)<bar+3)return 0;
  if(rosterN(tid)>=ROSTER_MAX||ysRoomFull(tid,c)){ const w=reg.find(p=>ysOk(p)); if(!w||keepScore(c)<keepScore(w)+3)return 0; return ysSwap(tid,c.id,w.id)?0:1; } /* the same swap as the user's 맞바꾸기 (cafe 12-17) */ /* 정원 판정은 사용자 fromYS와 같다: 다음 개막 합류·전역 예정까지 센다(로스터 리뷰 12-02: AI만 68명을 넘겨 올렸다). 맞바꿀 선수는 내리기 전에 그 선수를 뺀 인원으로 미리 본다 */
  if(rosterN(tid)>=ROSTER_MAX)return 0; ysUnset(c); return 1; }
/* 육성선수 p를 정식으로 올릴 자리가 없는가(사용자·AI 같은 기준): 복무 중이면 전역일 인원, 아니면 지금 인원, 그리고 다음 개막 인원(합류·전역 예정 포함). ex: 맞바꿔 육성으로 내릴 선수(아직 안 내림) */
function ysRoomFull(tid,p,ex){ const d=milServing(p)?p.mil.until:G.day, od=rosterOpenDay(); const reg=(q,dd)=>!!q&&q.team===tid&&!q.ys&&!(q.joinY>dobj(dd).y)&&!milOn(q,dd)&&!(q.frehab&&q.frehab!=='hold');
  return milRosterAt(tid,d)-(reg(ex,d)?1:0)>=ROSTER_MAX||(!milOn(p,od)&&rosterProj(tid)-(reg(ex,od)?1:0)>=ROSTER_MAX); }
const ysOver=(tid=G.user)=>ysList(tid).filter(p=>!(p.joinY>G.year)).length>YS_MAX;
/* ex: the formal player a swap sends down (the roster count is read without him) */
function ysUpWhy(p,tid,ex){ if(!p||!p.ys||p.team!==tid)return '대상이 아닙니다.'; if(period()==='season'&&G.day<KD(5,1)&&!ysOver(tid))return '육성선수는 5월 1일부터 정식 선수로 등록할 수 있습니다.'; /* over the limit (old trade bug, cafe 11-22): early registration is the way out besides release */ if(period()==='post'||preSettle())return '포스트시즌과 결산 전에는 정식 선수로 새로 등록할 수 없습니다.'; if(ysRoomFull(tid,p,ex))return YS_FULL_WHY(); return ''; }
const YS_FULL_WHY=()=>`정식 로스터가 전역·합류 예정 인원을 포함해 ${ROSTER_MAX}명으로 꽉 찼습니다.`;
function fromYS(id){ const p=G.players[id]; if(G.unemp)return '대상이 아닙니다.'; { const w=ysUpWhy(p,G.user); if(w)return w; }
  ysUnset(p); addLog(`${p.name}을(를) 정식 선수로 등록했습니다.`); return ''; }
/* 정식↔육성 맞바꾸기(카페 12-17 휴민): 육성선수 up을 올리고 정식 선수 down을 육성으로 한 번에. 두 이동 각각의 규칙(ysUpWhy·ysDownWhy)을 그대로 쓰고,
   인원은 바꾼 뒤 결과로 본다: 정식은 down을 뺀 인원(ysRoomFull ex, 지금 인원도), 육성은 down이 들어오고 up이 나간 수가 한도(이미 넘었으면 지금 수)를 넘지 않게. 사용자·AI(aiYsUp) 같은 함수, 난수 없음 */
function ysSwapWhy(tid,upId,downId){ const c=G.players[upId], w=G.players[downId]; if(!c||!w||c===w)return '대상이 아닙니다.';
  { const r=ysDownWhy(w,tid,true); if(r)return `${w.name} 육성 전환 불가: ${r}`; }
  { const r=ysUpWhy(c,tid,w); if(r)return `${c.name} 정식 등록 불가: ${r}`; }
  const n0=ysN(tid), n1=n0-(milServing(c)?0:1)+(milServing(w)?0:1); if(n1>Math.max(YS_MAX,n0))return `육성선수는 ${YS_MAX}명까지입니다.`;
  /* 12-18 QC: the roster count is ysRoomFull alone (inside ysUpWhy above, w excluded): the day he joins (discharge day if serving) and next opening, as a single registration */
  return ''; }
function ysSwap(tid,upId,downId){ const r=ysSwapWhy(tid,upId,downId); if(r)return r; const c=G.players[upId], w=G.players[downId]; ysSet(w); ysUnset(c); return ''; }
function ysSwapUser(upId,downId){ if(G.unemp)return '대상이 아닙니다.'; const r=ysSwap(G.user,upId,downId); if(r)return r; const c=G.players[upId], w=G.players[downId];
  addLog(`${c.name}을(를) 정식 선수로 등록하고 ${w.name}을(를) 육성선수로 돌렸습니다.`); return ''; }
/* formal players the user can send down for up, weakest first (keepScore, then id) */
function ysSwapCands(up,tid=G.user){ const c=G.players[up]; if(!c)return []; return apVals().filter(p=>p.team===tid&&!p.ys&&!p.foreign&&!(p.joinY>G.year)&&ysOk(p)&&!ysSwapWhy(tid,up,p.id)).sort((a,b)=>keepScore(a)-keepScore(b)||a.id-b.id); }
function makeLineupFrom(tid,bats){ const save=G.entryY; G.entryY=-1; const ln=makeLineup(tid,bats); G.entryY=save; return ln; }
/* cafe 12-07: outside the season nobody is on the 1군 entry (national-team call-ups and moves clear e1 and nothing restores it before opening day),
   so winter training groups use the depth chart: starters, rotation, top relievers and the first bench bats train with the 1군 coaches. Every club, read-only, no RNG */
/* Winter training reads the lineup in player-id order, interleaving clubs. Keep the
   last lookup's existing semantics. Only a single training pass can also reuse a
   different club's chart, up to the next change of a rating on that club. */
const TRN1C={k:null,s:null};
// trainCoachView passes this predicate directly to Array.filter. Its second
// argument there is a row index, never a training-session depth chart.
function trnFirst(p){ return trnFirstInWeek(p); }
function trnFirstInWeek(p,week){
  if(!p||p.e1)return !!p;
  if(p.team==null||WORLD_BUILD)return false;
  const per=period();
  if(per==='season'||per==='post')return false;
  const tid=p.team, k=G.year+':'+G.day+':'+tid+':'+playersOf(tid).length;
  if(TRN1C.k!==k){
    TRN1C.k=k;
    let ids=week?.get(tid);
    if(!ids)try{
      const d=depth(tid);
      ids=new Set([...Object.values(d.ln||{}),...(d.sp||[]),...(d.pen||[]).slice(0,7),...(d.bench||[]).slice(0,4)].filter(Boolean).map(q=>q.id));
      week?.set(tid,ids);
    }catch(e){ ids=new Set(); }
    TRN1C.s=ids;
  }
  return TRN1C.s.has(p.id);
}
function depthOrder(pool,score){
  return pool.map(p=>[score(p),p]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
}
function depthPitchers(tid,pit,rotation,pb){
  const inc=spIncumbents(tid), regular=[], relief=[];
  for(const p of pit)(rpPlanOf(tid,p)==='rp'?relief:regular).push(p);
  const base=p=>spV(p)+roleBias(tid,p)+roleKeepSP(p)+pb(p)+rpB(tid,p,'SP')-rpB(tid,p,'RP')+youthB(tid,p,'SP');
  const rank=inc?p=>base(p)+spHold(tid,p,inc)-spDrop(tid,p):base;
  // Keep the two stable sorts. Requests affect the selected group, not the order
  // of natural starters. Only a shortage puts a requested reliever in the rotation.
  const n=rotation===6?6:5;
  let first=depthOrder(regular,rank).slice(0,n);
  let fill=depthOrder(relief,rank).slice(0,n-first.length);
  /* cafe 12-18: a rotation hole (a starter of yesterday's rotation or one out hurt is not available) is filled by a spare starter or long man first; the closer and setup men only when nobody else can start. Without a hole the usual ability contest stands (11-15 role keeping). Regular season, every club, no RNG */
  if(inc&&[...first,...fill].some(p=>!inc.has(p.id))&&spHole(tid,pit)){ const late=spLate(tid,pit,inc,pb), bad=p=>late.has(p.id)&&!inc.has(p.id);
    if([...first,...fill].some(bad)){ const pool=[...depthOrder(regular,rank),...depthOrder(relief,rank)], pick=pool.filter(p=>!bad(p)).slice(0,n); for(const p of pool)if(pick.length<n&&bad(p))pick.push(p);
      first=pool.filter(p=>pick.includes(p)&&regular.includes(p)); fill=pool.filter(p=>pick.includes(p)&&relief.includes(p)); } }
  const sp=spOrder(tid,first,p=>base(p)-spAskB(tid,p)).concat(fill);
  const rest=penDrop(tid,penArrange(tid,depthOrder(pit.filter(p=>!sp.includes(p)),p=>penV(p)+roleKeepPen(p)+pb(p)*.6+rpB(tid,p,'RP'))));
  const gp=G.gplan&&gpDepth(tid,sp,rest,pit);
  return gp?{sp:gp.sp,pen:gp.pen}:{sp,pen:rest};
}
function depthPools(tid){
  const ps=playersOf(tid), act=actOf(tid,ps), active=new Set(act.map(p=>p.id));
  const bats=[], pit=[], farmB=[], farmP=[], inj=[];
  // Preserve roster order for tie-breaking, and test availability once per player.
  for(const p of ps){
    if(!healthy(p)){ inj.push(p); continue; }
    if(active.has(p.id))(p.isP?pit:bats).push(p);
    else (p.isP?farmP:farmB).push(p);
  }
  return {bats,pit,farmB,farmP,inj};
}
function farmOrder({farmB,farmP}){
  return {futB:depthOrder(farmB,ovr),futP:depthOrder(farmP,ovr)};
}
// Before entry registration the last bench and relief spots depend on the
// major-league lineup. Once registered, the two pools are disjoint.
function farmDepth(tid){
  return entryOn()?farmOrder(depthPools(tid)):depth(tid);
}
function depth(tid,rotation=spRotationSize(tid)){
  const pools=depthPools(tid), {bats,pit,inj}=pools;
  const ln=lineupBats(tid,bats), startIds=new Set(Object.values(ln).map(p=>p.id));
  const lean=teamLean(tid), bonuses=new Map();
  const pb=p=>{
    let v=bonuses.get(p.id);
    if(v==null){ v=polBonus(tid,p,lean); bonuses.set(p.id,v); }
    return v;
  };
  const bat=depthOrder(bats.filter(p=>!startIds.has(p.id)),p=>ovr(p)+pb(p));
  const {futB,futP}=farmOrder(pools);
  const {sp,pen}=depthPitchers(tid,pit,rotation,pb);
  const start=ORDER.filter(k=>ln[k]).map(k=>ln[k]), on=entryOn();
  return {ln,start,bench:on?bat:bat.slice(0,5),futB:on?futB:bat.slice(5).concat(futB),
    sp,pen:on?pen:pen.slice(0,7),futP:on?futP:pen.slice(7).concat(futP),inj};
}
function roleSync(tid){ const d=depth(tid); for(const p of actOf(tid))if(p.isP&&healthy(p))p.role=d.sp.includes(p)?'SP':'RP'; const t=team(tid); if(t){ const dn=G.gplan&&typeof gpCur==='function'&&gpCur(tid)?gpNatRun(()=>depth(tid)):d, ids=dn.sp.map(p=>p.id), /* review 12-07 #4: spO keeps the manager's own order, not the agreed plan order */ aw=spAwayNext(tid,t.spO,ids), j=spJoinNext(t.spO,ids), dr=spDropNext(tid,t.spO,ids); t.spO={y:G.year,ids}; if(aw)t.spO.away=aw; if(j)t.spO.j=j; if(dr)t.spO.dr=dr; } /* 선발 순번 기억(spOrder) */ return d; }
/* 전력 예상용 전력(사용자 11-11): 시즌 준비 기간에는 AI 구단이 외국인을 아직 다 채우지 않아 우리 예상 순위가 높게 나왔다.
   정규시즌·포스트시즌이 아니면 일반 외국인(fMaxYB)·아시아쿼터(1명) 빈자리를 채운다고 보고 한 자리마다 FSLOT_V를 더한다.
   FSLOT_V: 개막일 구단별 '외국인 4명 있을 때 - 뺐을 때' 전력 차이 평균 약 1.8(0.8~2.9, 시드 3개 30구단) ÷ 4 */
const FSLOT_V=.45;
const FNEW_W=.5; /* KBO 실적 없는 외국인은 평균 외국인 한 자리(FSLOT_V)와의 차이를 절반만 센다(커뮤니티 11-14: 10위 전력이 고오버롤 용병만으로 예상 4위가 되어 경질 압박). 실적 있는 외국인은 그대로 */
function projRating(tid,open){ const per=period(); if(!open&&(per==='season'||per==='post'))return teamRating(tid); /* open: 개막일 예상·기대 승률(08_season_events). 렌즈 없이 지금 명단, 외국인 보정만 */
  let mx=3, am=1; try{ const sy=per==='off'&&G.last&&G.last.y>=G.year?G.year+1:G.year; mx=fMaxYB(tid,sy); am=asiaMax(sy); }catch(e){}
  const rate=fx=>{ let r,F; PROJ_LENS=open?0:1; PROJ_FX=fx; try{ r=teamRating(tid); F=foreignOf(tid); } finally { PROJ_LENS=0; PROJ_FX=0; } /* 개막 전 예상은 대표팀 차출·짧은 부상으로 잠시 빠진 선수까지 넣는다. 외국인 빈자리도 같은 기준으로 센다(내년 합류 외국인을 전력에 넣고 빈자리로도 채우면 두 번 셈) */
    const yb=F.filter(x=>x.foreign==='용병').length, as=F.filter(x=>x.foreign==='아시아').length; return r+(Math.max(0,mx-yb)+Math.max(0,am-as))*FSLOT_V; };
  const full=rate(0); let any=false; PROJ_LENS=open?0:1; try{ any=foreignOf(tid).some(fUnproven); } finally { PROJ_LENS=0; } if(!any)return full;
  const empty=rate(1); return empty+(full-empty)*FNEW_W; } /* empty: 새 외국인 자리를 평균(FSLOT_V)으로 본 전력 */
function teamRating(tid,parts){
  const d=depth(tid);
  const off=avg(d.start.map(offV))*(Math.min(9,d.start.length)/9);
  const def=avg(FIELD.filter(k=>d.ln[k]).map(k=>defAt(d.ln[k],k)));
  const sp=avg(d.sp.map(spV))*(Math.min(5,d.sp.length)/5), pen=avg(d.pen.map(penV));
  if(parts&&typeof parts==='object')Object.assign(parts,{off,def,sp,pen});
  return off*.4+(sp*.65+pen*.35)*.45+def*.15;
}
/* Team ability polygon (owner 12-06, read-only UI data): six axes from the same 1군 depth teamRating uses (lineup, rotation, bullpen).
   Raw axis = mean of the depth group (hitters scaled by lineup fill like teamRating); each axis is z-scored across league clubs and mapped
   to 50+10z clamped 20-80, so the league average sits at 50. No RNG, no state writes; memoized once per screen draw (viewMemo). */
const TRAD_AX=['타격','장타','주루','수비','선발','불펜'];
function teamRadarRaw(tid){ const d=depth(tid), H=d.start, hf=Math.min(9,H.length)/9, m=f=>avg(H.map(f))*hf;
  return [m(p=>p.r.con*.6+p.r.eye*.4),m(p=>p.r.pow),m(p=>p.r.spd),avg(FIELD.filter(k=>d.ln[k]).map(k=>defAt(d.ln[k],k))),avg(d.sp.map(spV))*(Math.min(5,d.sp.length)/5),avg(d.pen.map(penV))]; }
function teamRadar0(){ const T=(G.teams||[]).map(t=>[t.id,teamRadarRaw(t.id)]), by={}, lg=[];
  for(const [tid] of T)by[tid]=[];
  TRAD_AX.forEach((_,i)=>{ const xs=T.map(x=>x[1][i]), mu=avg(xs), sd=Math.sqrt(avg(xs.map(x=>(x-mu)*(x-mu))))||1;
    for(const [tid,r] of T)by[tid][i]=Math.round(clamp(50+10*(r[i]-mu)/sd,20,80));
    lg[i]=Math.round(avg(T.map(([tid])=>by[tid][i]))*10)/10; });
  return {ax:TRAD_AX.slice(),by,lg}; }
function teamRadar(){ return viewMemo('trad:'+G.day+':'+G.year,teamRadar0); }


function diagnosisDepth(tid,futures){
  if(!futures)return gpShowDepth(tid); /* same lineup as the agreed game plan (cafe 12-12) */
  const {B,P}=flPool(tid,G.day);
  const plan=G.futLn?.[tid], listed=(plan?.rot||[]).map(id=>P.find(p=>p.id===id)).filter(Boolean);
  const sp=listed.concat(P.filter(p=>!listed.includes(p)&&isSP(p)).sort((a,b)=>spV(b)-spV(a))).slice(0,5);
  return {ln:withRng(rngHash('diagnosis',G.day,tid),()=>futLineupE(tid,B)),sp,pen:P.filter(p=>!sp.includes(p)).sort((a,b)=>penV(b)-penV(a)),futP:P,players:B.concat(P)};
}
function diagnosisPitch(d){
  const {sp,pen}=d, roles=gpPenOf(pen);
  const byIds=ids=>ids.map(id=>pen.find(p=>p.id===id)).filter(Boolean);
  const arms=sp.concat(pen);
  return {sp,pen,closer:byIds([roles.cl]),setup:byIds(roles.su),long:byIds([roles.lr]),left:arms.filter(p=>p.th==='좌').length,right:arms.filter(p=>p.th==='우').length};
}
