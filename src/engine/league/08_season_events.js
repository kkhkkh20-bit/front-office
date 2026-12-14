/* ===== 시즌 구간 이벤트 ===== */
function openingDay(){
  try{ potBaseAll(true); }catch(e){} /* 시즌 기준 잠재력(65_cur_eval POT_UP): 개막일 값이 그 시즌 구간을 정한다 */
  /* 시범경기 등판 순서를 지우고 개막전은 1선발부터 */
  for(const p of Object.values(G.players))if(p.isP&&p.team!=null){ delete p.lastStart; } for(const t of G.teams)t.rot=0;
  for(const t of G.teams) G.sea.fspend[t.id]=sum(forPayOf(t.id).filter(p=>!p.ftmp).map(p=>p.sal))+fDeadOf(t.id,G.year)+(G.sea.ftmpPreSpend?.[t.id]||0); /* 개막 전에 방출한 선수의 보장 연봉 포함 */
  { const v=G.teams.filter(t=>t.id!==ME()).map(t=>G.sea.fspend[t.id]||0); G.lgFor=G.lgFor||{}; G.lgFor[G.year]=Math.round(sum(v)/Math.max(1,v.length)); }
  const rs=G.teams.map(t=>({id:t.id,r:projRating(t.id,true)})); /* 기대 승률·개막 예상도 시즌 전 예상과 같은 외국인 기준(실적 없는 외국인은 절반, 검수 11-14) */ const a=avg(rs.map(x=>x.r));
  rs.forEach(x=>team(x.id).expW=clamp(.5+(x.r-a)*.03,.36,.64));
  { const A=rs.map(x=>({id:x.id,r:x.r+hn('proj'+G.year,x.id)*.7})).sort((p,q)=>q.r-p.r); G.proj=A.map(x=>x.id); G.projR=Object.fromEntries(A.map(x=>[x.id,x.r])); }
  teamMeetingProjection();
  note('일정',`${G.year} 시즌 개막입니다. 전력분석팀 예상 순위 ${G.proj.indexOf(G.user)+1}위.`);
  if(!(G.goals&&G.goals.y===G.year&&(G.goals.fd||G.goals.pre)))setGoals(); /* 시범경기 전에 정해 상의한 목표는 개막에 그대로 */ news('분석',`${G.year} 시즌 전망: ${tshort(G.user)} ${G.proj.indexOf(G.user)+1}위 예상`,`${tname(G.user)}의 시즌 전 전력은 ${G.proj.indexOf(G.user)+1}위로 꼽힙니다.`,0);
}
function recoverAll(n){ const phase=fatigueOn()&&G.cal?period():null, season=phase==='season'||phase==='post'; const rb=1+facImpact(facOf('rehab'))*.06; for(const p of Object.values(G.players)){ if(!p.fat)continue; const tm=isAway(p)||ovsAbroad(p)?null:p.team; /* 차출·군 복무·연수 중에는 원소속 구단 시설과 부하가 적용되지 않는다. */ p.fat=Math.max(0,p.fat-n*((p.isP?15.4+(p.r.sta-45)*.2:2.5+(p.r.vit||52)*.08)+(season&&tm!=null&&p.e1&&p.fatPlayed?.day!==G.day-1?(p.isP?3:5):0))*(tm!=null&&tm===G.user&&!G.unemp?(WORLD_BUILD?rb:facFatRecovery(tm,p))*trnIFat(p)*tpFatF(p):facAiFat(tm,p)*(tm!=null?trnIFat(p)*tpFatF(p):1))*recF(p)); } } /* recF: recovery rating (48r, 1 while the world is built) */ /* 훈련 강도: 실제 훈련 기간에만 강할수록 피로가 덜 풀린다(모든 구단, 사용자 11-13) */
const FORM_K=.4; /* 시즌 컨디션·타구 운의 크기(능력과 무관한 한 해의 흔들림). 1이면 타구 운(확률상 어쩔 수 없는 흔들림) 위에 한 해 컨디션이 크게 얹혀 능력과 기록이 너무 어긋났다 */
function rollForm(){ G.formY=G.year; for(const p of Object.values(G.players)){ if(p.team==null)continue; const sd=p.foreign?3.0:p.age>=33?2.4:2.0; const x=R(); /* 9%는 한 해 크게 부진하고 6%는 커리어 하이를 찍는다 */ const v0=x<.09?N(-4.2,1.1):x<.15?N(3.4,1):N(0,sd); p.sf={y:G.year,v:clamp(v0*FORM_K,-6.5,6),m:0,lk:clamp(N(0,.012)*FORM_K,-.03,.03)}; p.wear=0; p.fat=0; p.l10=[]; } }
function campSnap(){ const o={}; for(const p of domestic(G.user).concat(foreignOf(G.user)))o[p.id]={o:Math.round(ovr(p)*10)/10,r:Object.assign({},p.r)}; return o; }
function campStart(options){ /* Direct legacy callers keep their RNG contract; the calendar and explicit squad plans opt into separate programs. */ const split=options?.squads||G.scp?.y===sprcYear()&&Object.values(G.scp.t||{}).some(P=>P.squad?.v===1),squads=split&&sprcSquadPrepare(); rollForm(); try{ for(const t of G.teams)electCaptain(t.id,'새 시즌 선수단 투표'); }catch(e){} G.camp={focus:'balance',done:false,snap:campSnap()};if(squads)G.camp.squadV=1;campAttendanceStart('spring'); for(const t of G.teams){ delete t.campInj; delete t.form; } G.campInj=null; /* 지난 캠프 효과는 새 캠프에서 다시 정한다: 우리 구단도 다른 구단과 같은 때(캠프 기간은 균형 값) */ try{ noPrefSeason(); }catch(e){} /* 새 시즌 선호 등번호 맞추기(11-25, 모든 구단 같은 규칙) */ stop('캠프','스프링캠프가 시작되었습니다. 훈련 → 육성 탭에서 훈련 방향을 정하세요. 3월 5일에 결과가 나옵니다.'); }
const CAMP={balance:'균형',skill:'기술 훈련',fitness:'체력·부상 방지',game:'실전 감각'};
function campEnd(){
  if(!G.camp||G.camp.done)return; const f=G.camp.focus; G.campInj=CAMP_INJ[f]||1; G.form=null; const ups=[];
  const before=campSnap(),cev=campGrowAll('spring',f); /* 모든 구단 캠프 성장·구종 추가·폼 수정(79_camps.js) */
  if(f==='game')G.form={until:dnum(G.year,4,30),b:2};
  for(const t of G.teams){ if(t.id===ME())continue; const af=(G.camp.byT&&G.camp.byT[t.id])||campFocusAi(t.id,'spring'); /* 다른 구단도 고른 캠프 방향의 부상·컨디션 효과를 같은 값으로 받는다 */
    t.campInj=CAMP_INJ[af]||1; if(af==='game')t.form={until:dnum(G.year,4,30),b:2}; else delete t.form; }
  sprcSquadSeasonFx(); G.camp.done=true;if(G.campA?.spring)G.campA.spring.done=true;
  { const ps=domestic(G.user).concat(foreignOf(G.user)).filter(p=>p.sf).map(p=>({p,v:p.sf.v+N(0,1.2)})).sort((a,b)=>b.v-a.v); if(ps.length>6)mail('코칭스태프','캠프에서 본 선수들 컨디션',`캠프 기간 코치진 눈에 몸 상태가 특히 좋아 보인 선수: ${ps.slice(0,3).map(x=>x.p.name).join(', ')}.\n\n반대로 컨디션이 올라오지 않은 선수: ${ps.slice(-3).map(x=>x.p.name).join(', ')}.\n\n같은 선수라도 해마다 몸 상태와 감이 달라 성적이 오르내립니다. 외국인 선수는 그 폭이 더 큽니다.`,{kind:'캠프'}); }
  /* 캠프 결산: 캠프 시작 때와 비교해 능력이 오르거나 내린 선수를 정리해 보낸다 */
  const rows=campChangeRows(before);
  const up=rows.filter(x=>x.tot>0).sort((x,y)=>y.tot-x.tot), dn=rows.filter(x=>x.tot<0).sort((x,y)=>x.tot-y.tot);
  const line=x=>`${x.p.name} (${posLabel(x.p)}, ${x.p.age}세) ${x.ch.slice(0,3).map(([k,v])=>`${TOOLK[k]||k} ${v>0?'+':''}${v.toFixed(1)}`).join(', ')}${dv(x.b)!==dv(x.a)?` · 능력 ${dv(x.a)} → ${dv(x.b)}`:''}${campParticipationText(x.p,'spring')}`;
  const eff=f==='skill'?'젊은 선수 기술이 집중적으로 늘었습니다. 투수들은 새 구종을 익힐 기회도 많았습니다.':f==='fitness'?'올 시즌 부상 위험이 크게 줄었습니다.':f==='game'?'4월 말까지 경기 감각이 좋습니다.':'젊은 선수 성장과 부상 방지를 고르게 챙겼습니다.';
  const hd=campHeads(up,dn,cev.ev);
  mail('코칭스태프',`스프링캠프 결산: ${hd.length?hd[0].split(':')[1].trim().split('(')[0]+' 등 주목할 선수 '+hd.length+'명':up.length?`${up.length}명 능력 상승`:'능력 변화 적음'}`,`${hd.length?`주목할 선수\n${hd.join('\n')}\n\n`:''}훈련 방향: ${CAMP[f]}. ${eff}${G.camp.join?`\n(캠프 도중 ${dsh(G.camp.join)}에 합류해, 능력 변화는 합류일부터 비교합니다.)`:''}\n\n${cev.length?`눈에 띈 일\n${cev.slice(0,10).join('\n')}\n\n`:''}${up.length?`능력이 오른 선수 ${up.length}명\n${up.slice(0,12).map(line).join('\n')}${up.length>12?`\n외 ${up.length-12}명`:''}`:'능력이 눈에 띄게 오른 선수는 없습니다.'}${dn.length?`\n\n능력이 내린 선수 ${dn.length}명\n${dn.slice(0,6).map(line).join('\n')}`:''}\n\n실제 캠프 참가 기간에 받은 성장만 비교한 수치입니다.`,{kind:'캠프',imp:true,acts:[{l:'선수단 보기',a:'go',v:'roster:glance'}]});
}
function regularSeasonNeedsClose(day){
  const end=G.cal?.end;
  return Number.isFinite(end)&&day>end&&G.sea?.y===G.year&&!G.ps&&!(G.last?.y>=G.year)
    &&(day===end+1||G.pendingSeasonEnd?.y===G.year||Object.values(G.sea.rec||{}).some(r=>r.w||r.l||r.t));
}
function closeRegularSeason(day){
  if(WORLD_BUILD>0){ if(day===G.cal.end+1)seasonEnd(); return; }
  if(day===G.cal.end&&!G.ps&&G.sea?.y===G.year&&!(G.last?.y>=G.year)){
    const order=standingsNow();
    regularTieNotice(order,regularTiePlan(order),day+1);
  }
  if(!regularSeasonNeedsClose(day))return;
  const year=G.year, pending=G.pendingSeasonEnd?.y===year?G.pendingSeasonEnd:null;
  try{
    postAtomic('season-end:'+year,seasonEnd,pending,(v,native)=>{G.pendingSeasonEnd={y:year,...(native?{v}:{})};});
    delete G.pendingSeasonEnd;
  }catch(e){ console.error('정규시즌 종료 처리 실패, 다음 날 재시도',e); }
}
function seasonEnd(){ try{ bxSeasonEnd(); }catch(e){ console.error(e); } for(const p of Object.values(G.players))if(p.team==null&&p.gl)delete p.gl; /* 소속 없는 선수의 경기별 기록은 지운다(저장 크기, 코드 리뷰 11-13) */
  updateLg(G.year); try{ rainSeasonEnd(); }catch(e){} try{ warFreeze(G.year); }catch(e){} /* 정규시즌 끝: 시상·기록과 같은 WAR로 고정(마무리캠프 능력 변화로 바뀌지 않게, 검수 11-08) */ try{ _pjC={}; projFit(true); projFit(false); }catch(e){} /* 올 시즌 능력→성적 식을 시즌 끝 상태로 남긴다(다음 시즌 초 예측용) */ try{ cOptAsk(); }catch(e){} /* 구단 연장 옵션 결정(스토브리그 전) */
  const st=standingsNow(); if(typeof lg2Split==='function'&&lg2Split()){ const q=WORLD_BUILD?[]:regularTiePlan(st); if(q.length)return psLg2TieStart(st,q); if(!WORLD_BUILD)teamMeetingReview(G.year,st); return psLg2Start(st); } /* 12-10 two leagues: each league's climax series; a tie for a league's 1st or 3rd place is played first (tiebreak-1212), division ties keep the standings order */
  if(!WORLD_BUILD){
    const queue=regularTiePlan(st);
    if(queue.length||G.cal.postseasonPlaces!=null||G.cal.postseasonGroups?.length){
      regularPostseasonStart(st,queue);
      return;
    }
  }
  const s=st.map(x=>x.tid); const two0=pctEq(st[0],st[1])&&!(st[2]&&pctEq(st[1],st[2]));
  stop('일정',`정규시즌이 끝났습니다. 우리 구단 ${tieRank(st,G.user)}위. ${two0?`1위는 ${tname(s[0])}·${tname(s[1])} 결정전으로 정합니다.`:`1위 ${tname(s[0])}.`}`); /* 공동 1위면 결정전 전에 1위를 발표하지 않는다(검수 11-07) */
  { const tie=i=>!!(st[i+1]&&pctEq(st[i],st[i+1])&&!(st[i-1]&&pctEq(st[i-1],st[i]))&&!(st[i+2]&&pctEq(st[i+1],st[i+2]))); if(!WORLD_BUILD&&!(tie(0)||st.length>5&&tie(4)))teamMeetingReview(G.year,st); } /* review9 12-12: with a 1st/5th-place tiebreaker the review waits for the final order (after the last tiebreaker, 08 psAdvance) */
  G.ps={y:G.year,names:psNameSnapshot(G.year),seeds:s.slice(0,5),order:st,res:{},round:'wc',done:false};
  G.ps.upg=[]; for(const x of s.slice(0,st.length>5&&pctEq(st[4],st[5])&&!(st[3]&&pctEq(st[3],st[4]))&&!(st[6]&&pctEq(st[5],st[6]))?6:5)){ /* 5위 결정전에 들어가는 6위도 같은 날 최정예 엔트리(검수 11-07) */ G.ps.upg.push(x.tid??x); try{ entryUpgrade(x.tid??x,playersOf(x.tid??x).filter(canUp),'포스트시즌 최정예'); }catch(e){} } /* 가을야구는 가장 강한 엔트리로 */
  /* KBO: 1위·5위가 승률 같으면 결정전 한 경기(상대 전적 우위 팀 홈). 그 밖의 순위는 상대 전적·다득점으로 정한다 */
  const two=i=>pctEq(st[i],st[i+1])&&!(st[i-1]&&pctEq(st[i-1],st[i]))&&!(st[i+2]&&pctEq(st[i+1],st[i+2])); /* KBO: 결정전은 두 팀 동률일 때만. 세 팀 이상이면 상대 전적·상대 경기 다득점·전년도 순위로 정한다(검수 11-08) */
  const tbq=[]; if(two(0))tbq.push([0,s[0],s[1]]); if(st.length>5&&two(4))tbq.push([4,s[4],s[5]]); G.ps.tbq=tbq;
  if(tbq.length){ const q=tbq.shift(); G.ps.round='tb'; G.ps.tbPos=q[0]; G.ps.cur=mkSeries('tb',q[1],q[2],G.day+1); note('일정',`${q[0]+1}위 결정전: ${tname(q[1])} - ${tname(q[2])} (${tshort(q[1])} 홈)`); }
  else G.ps.cur=mkSeries('wc',s[3],s[4],G.day+2);

  if(G.ps.round==='wc')try{ psSeedNews(); }catch(e){ console.error(e); }
  for(const t of G.teams)try{ entryManage(t.id,false,true); }catch(e){} /* 포스트시즌에 들어가는 날 바로 엔트리를 기본 한도로 */
  histManagerFinish(G.teams.filter(t=>!(G.ps.upg||[]).includes(t.id)).map(t=>t.id),G.day,G.year);
  try{ if(G.ps.round==='wc')psSeriesEntry(G.ps,G.ps.cur,true); }catch(e){ console.error(e); }
}
/* 순위 결정전이 남아 있으면 그 자리 시드는 아직 비운다(잠정 순위 팀을 진출팀처럼 보이지 않게, 검수 11-09l. 스폰서 전망·구단 화면도 같은 기준, 11-09zn) */
function psSeedsNow(P){
  if(P.cur?.regularTie){
    const pending=new Set([P.cur.hi,P.cur.lo,...P.tbq.flatMap(q=>[P.order[q[0]].tid,P.order[q[3].b].tid])]);
    return P.seeds.map(t=>pending.has(t)?null:t);
  }
  const c=P.cur&&P.cur.round==='tb'?[P.tbPos,...(P.tbq||[]).map(q=>q[0])]:[]; return (P.seeds||[]).map((t,i)=>c.some(k=>i===k||i===k+1)?null:t); }
/* 대진 기록은 시즌 연도와 당시 명칭을 보관한다. 1월 순연도 다음 시즌 기록으로 옮기지 않는다. */
function psNameSnapshot(y){const out={};for(const t of G.teams||[]){const L=(G.tnames&&G.tnames[t.id])||[],h=L.filter(x=>x.y0<=y&&(x.y1==null||x.y1>=y)).slice(-1)[0]||t;out[t.id]={city:h.city,nick:h.nick,...(h.disp?{disp:h.disp}:{}),...(h.abbr?{abbr:h.abbr}:{})};}return out;}
function psArchiveSnapshot(P,y){const r=P.res||P;return JSON.parse(JSON.stringify({y:P.y??y,names:P.names||psNameSnapshot(y),wc:r.wc,spo:r.spo,po:r.po,ks:r.ks,...(r.cs1?{lg2:1,cs1:r.cs1,cs1b:r.cs1b,cs2:r.cs2,cs2b:r.cs2b,seedsL:P.seedsL,lgN:P.lgN}:{}),...(r.dw1?{lg2:1,dv:1,dw1:r.dw1,dw2:r.dw2,dw3:r.dw3,dw4:r.dw4,lc0:r.lc0,lc1:r.lc1,seedsL:P.seedsL,lgN:P.lgN}:{}),days:P.days||{},resD:P.resD||{},tbRes:P.tbRes||[],rain:P.rain||[]}));}
function psArchiveMetaMigrate(){let n=0;const fix=(P,y)=>{if(!P)return;if(P.y==null){P.y=y;n++;}if(!P.names){P.names=psNameSnapshot(P.y);n++;}};fix(G.ps,G.sea&&G.sea.y||G.year);for(const h of G.history||[])fix(h.ps,h.y);if(G.last)fix(G.last.ps,G.last.y);return n;}
function mkSeries(round,hi,lo,start){
  const off={dw1:[0,1,2],dw2:[0,1,2],dw3:[0,1,2],dw4:[0,1,2],lc0:[0,1,3,4,6],lc1:[0,1,3,4,6],cs1:[0,1,2],cs1b:[0,1,2],cs2:[0,1,2,3,4,5],cs2b:[0,1,2,3,4,5],tb:[0],wc:[0,1],spo:[0,1,3,4,6],po:[0,1,3,4,6],ks:[0,1,3,4,5,7,8]}[round];
  const homes={dw1:[hi,hi,hi],dw2:[hi,hi,hi],dw3:[hi,hi,hi],dw4:[hi,hi,hi],lc0:[hi,hi,lo,lo,hi],lc1:[hi,hi,lo,lo,hi],cs1:[hi,hi,hi],cs1b:[hi,hi,hi],cs2:Array(6).fill(hi),cs2b:Array(6).fill(hi),tb:[hi],wc:[hi,hi],spo:[hi,hi,lo,lo,hi],po:[hi,hi,lo,lo,hi],ks:[hi,hi,lo,lo,lo,hi,hi]}[round];
  const need={dw1:[2,2],dw2:[2,2],dw3:[2,2],dw4:[2,2],lc0:[3,3],lc1:[3,3],cs1:[2,2],cs1b:[2,2],cs2:[3,4],cs2b:[3,4],tb:[1,1],wc:[1,2],spo:[3,3],po:[3,3],ks:[4,4]}[round];
  return {round,hi,lo,wh:0,wl:0,days:off.map(x=>start+x),homes,need,gi:0};
}
const PS_MAXG=40;
function psOursOn(d){ const P=G.ps,s=P&&!P.done&&P.cur; return !G.unemp&&(!!(s&&s.days[s.gi]===d&&[s.hi,s.lo].includes(G.user))||!!regularTieUpcoming(d)); }
/* 앞으로 열릴 우리 포스트시즌 경기(지금 시리즈의 남은 날짜). 시리즈가 일찍 끝나면 그 뒤 날짜는 빠진다. 반환: {home, op, n(차전)} */
function psOursAt(d){ const P=G.ps; const s=P&&!P.done&&P.cur; if(G.unemp)return null; const match=s&&[s.hi,s.lo].includes(G.user)?s:regularTieUpcoming(d); if(!match?.days)return null; const i=match.days.indexOf(d); if(i<match.gi||i<0)return null; const h=match.homes?match.homes[i]:match.hi; return {home:h===G.user,op:match.hi===G.user?match.lo:match.hi,n:i+1,round:match.round,...(match.regularTie?{label:regularTieName(match.regularTie)}:{})}; }
function psOursTxt(){ const next=psOursAt(G.day+1); if(next?.label)return `${next.label}(${tshort(next.op)}전)`; const s=G.ps&&G.ps.cur; if(!s)return '우리 경기'; const op=s.hi===G.user?s.lo:s.hi; return `${ROUNDK[s.round]} ${s.gi+1}차전(${tshort(op)}전)`; }
/* owner 12-10 two leagues (89b_two_leagues): climax series per league. cs1 = 2nd v 3rd best-of-3 (2nd at home, a level series goes to the 2nd), cs2 = 1st v cs1 winner, six games at the 1st's park,
   the 1st starts one win up (needs 3 more wins, the other club 4; level after six = the 1st). Then the two league champions meet in the Korean Series (the better regular-season record at home first).
   Series run one after another on the existing chain: cs1 (league 0) -> cs1b (league 1) -> cs2 -> cs2b -> ks. */
const PS_CS={cs1:1,cs1b:1,cs2:1,cs2b:1,dw1:1,dw2:1,dw3:1,dw4:1}; /* dw: a level best-of-3 (ties) goes to the higher seed */
/* stage 3 (10+10 with divisions): dw1/dw2 = league 0 seeds 1v4 / 2v3, dw3/dw4 = league 1, lc0/lc1 = best-of-5 league championships, then ks */
const PS_L2LAST={cs2:1,cs2b:1,lc0:1,lc1:1}, PS_L2FIRST={cs1:1,cs1b:1,dw1:1,dw2:1,dw3:1,dw4:1};
function psL2Losers(res){ const L=o=>Object.keys(o).filter(k=>res[k]).map(k=>res[k][1]); return {cs2Lose:L(PS_L2LAST),cs1Lose:L(PS_L2FIRST)}; }
function psDvSeeds(st,i){ const L=st.filter(x=>lg2Of(x.tid)===i), w=[0,1].map(d=>L.find(x=>lg2Div(x.tid)===d)).filter(Boolean), W=w.map(x=>x.tid), wc=L.filter(x=>!W.includes(x.tid)).slice(0,2).map(x=>x.tid);
  return [...L.filter(x=>W.includes(x.tid)).map(x=>x.tid),...wc]; }
function psLg2Next(P,rd,done){ const W=k=>P.res[k]&&P.res[k][0], S=P.seedsL;
  if(P.dv){ const lc=i=>{ const a=W(i?'dw3':'dw1'), b=W(i?'dw4':'dw2'), s=S[i]; return s.indexOf(a)<=s.indexOf(b)?[a,b]:[b,a]; };
    if(rd==='dw1')return ['dw2',S[0][1],S[0][2]]; if(rd==='dw2')return ['dw3',S[1][0],S[1][3]]; if(rd==='dw3')return ['dw4',S[1][1],S[1][2]]; if(rd==='dw4')return ['lc0',...lc(0)]; if(rd==='lc0')return ['lc1',...lc(1)]; if(rd==='lc1'){ const a=W('lc0'), b=done[0], o=(P.order||[]).map(x=>x.tid), ia=o.indexOf(a), ib=o.indexOf(b); return ia<=ib||ib<0?['ks',a,b]:['ks',b,a]; } return null; }
  if(rd==='cs1')return ['cs1b',S[1][1],S[1][2]]; if(rd==='cs1b')return ['cs2',S[0][0],W('cs1')]; if(rd==='cs2')return ['cs2b',S[1][0],W('cs1b')];
  if(rd==='cs2b'){ const a=W('cs2'), b=done[0], o=(P.order||[]).map(x=>x.tid), ia=o.indexOf(a), ib=o.indexOf(b); return ia<=ib||ib<0?['ks',a,b]:['ks',b,a]; } return null; }
/* two leagues: tie games for a league's 1st/3rd place before the climax series (same flow as the single league's regularPostseasonStart) */
function psLg2TieStart(st,q){ const day=Math.max(G.day,G.cal.end+1); regularTieNotice(st,q,day); stop('일정','정규 일정이 끝났습니다. 리그별 순위 결정전을 치른 뒤 클라이맥스 시리즈 대진을 확정합니다.');
  const upg=[...new Set(q.flatMap(x=>[x[1],x[2]]))], P=G.ps={y:G.year,names:psNameSnapshot(G.year),seeds:[],order:st,res:{},done:false,upg,tbq:q.slice(),regularTieOrder:true,lg2Pend:1};
  for(const tid of upg)try{ entryUpgrade(tid,playersOf(tid).filter(canUp),'포스트시즌 최정예'); }catch(e){}
  for(const t of G.teams)try{ entryManage(t.id,false,true); }catch(e){}
  const x=P.tbq.shift(); P.round='tb'; P.tbPos=x[0]; P.cur=regularTieSeries(st,x,day); }
function psLg2Start(st,prev,day0){ const L=[0,1].map(i=>st.filter(x=>lg2Of(x.tid)===i)), dv=typeof lg2DivOn==='function'&&lg2DivOn(), top=dv?[0,1].map(i=>psDvSeeds(st,i)):L.map(x=>x.slice(0,3).map(y=>y.tid)), my=G.unemp?null:lg2Of(G.user);
  stop('일정',`정규시즌이 끝났습니다.${my!=null?` 우리 구단 ${lg2Name(my)} ${tieRank(L[my],G.user)}위.`:''} ${lg2Name(0)} 1위 ${tname(top[0][0])}, ${lg2Name(1)} 1위 ${tname(top[1][0])}.`);
  const P=G.ps={y:G.year,names:psNameSnapshot(G.year),lg2:1,lgN:[lg2Name(0),lg2Name(1)],seedsL:top,seeds:[top[0][0],top[1][0],top[0][1],top[1][1],top[0][2],top[1][2],...(dv?[top[0][3],top[1][3]]:[])],order:st,res:{},round:dv?'dw1':'cs1',done:false,tbq:[],...(dv?{dv:1}:{}),...(prev?{tbRes:prev.tbRes,days:prev.days,regularTiePlayed:prev.regularTiePlayed}:{})};
  P.upg=[]; for(const x of P.seeds){ P.upg.push(x); try{ entryUpgrade(x,playersOf(x).filter(canUp),'포스트시즌 최정예'); }catch(e){} }
  const d0=(day0??G.day)+2; P.cur=dv?mkSeries('dw1',top[0][0],top[0][3],d0):mkSeries('cs1',top[0][1],top[0][2],d0);
  try{ psSeedNews(); }catch(e){ console.error(e); }
  for(const t of G.teams)try{ entryManage(t.id,false,true); }catch(e){}
  histManagerFinish(G.teams.filter(t=>!P.upg.includes(t.id)).map(t=>t.id),G.day,G.year);
  try{ psSeriesEntry(P,P.cur,true); }catch(e){ console.error(e); } }
const ROUNDK={tb:'순위 결정전',wc:'와일드카드 결정전',spo:'준플레이오프',po:'플레이오프',ks:'한국시리즈'};
for(const [k,i,st] of [['cs1',0,'1단계'],['cs1b',1,'1단계'],['cs2',0,'최종'],['cs2b',1,'최종']])Object.defineProperty(ROUNDK,k,{get(){ return `${lg2Name(i)} 클라이맥스 ${st}`; },enumerable:true});
for(const [k,i,st] of [['dw1',0,'와일드카드 1'],['dw2',0,'와일드카드 2'],['dw3',1,'와일드카드 1'],['dw4',1,'와일드카드 2'],['lc0',0,'챔피언십'],['lc1',1,'챔피언십']])Object.defineProperty(ROUNDK,k,{get(){ return `${lg2Name(i)} ${st}`; },enumerable:true}); /* 12-10 two leagues: names follow the (editable) league names */
/* 정규시즌 일정과 분리된 가을 우천 이력. 취소일은 그대로 두고 재편성일만 뒤따라 옮긴다(검수 11-18 #547). */
function psRainEntries(completed=false){const L=[],seen=new Set(),add=(P,y)=>{if(!P)return;for(const r of Array.isArray(P.rain)?P.rain:[]){if(!r||!Number.isFinite(r.d)||!Number.isFinite(r.rd))continue;const pair=r.hi!=null&&r.lo!=null?[r.hi,r.lo]:r.h!=null&&r.a!=null?[r.h,r.a]:[],key=JSON.stringify([y,r.d,r.round,r.n,pair.slice().sort((a,b)=>a-b)]);if(seen.has(key))continue;seen.add(key);L.push({y,r});}};if(G.ps&&(!completed||G.ps.done))add(G.ps,G.ps.y??G.sea?.y??G.year);if(G.last)add(G.last.ps,G.last.y);for(const h of [...(G.history||[])].reverse())add(h.ps,h.y);return L;}
function psRainAt(day){return psRainEntries().filter(x=>x.r.d===day).map(x=>({...x.r}));}
/* 실제 취소 레코드가 남은 동일 시즌 사본만 채운다. 날짜 간격으로 취소를 만들어 내지 않는다. */
function psArchiveRainMigrate(){let n=0;const Y=new Map();for(const {y,r} of psRainEntries(true)){if(!Number.isInteger(y))continue;const L=Y.get(y)||[];L.push(r);Y.set(y,L);}const fix=(P,y)=>{if(!P||!Y.has(y))return;const rain=Y.get(y);if(JSON.stringify(P.rain)!==JSON.stringify(rain)){P.rain=JSON.parse(JSON.stringify(rain));n++;}};for(const h of G.history||[])fix(h.ps,h.y);if(G.last)fix(G.last.ps,G.last.y);return n;}
/* 오류·저장 상태로 지나간 차전은 다음 진행일부터 다시 잡는다(검수 11-09k). 진행 전에 미리 옮겨 두어 경기 전 확인·중계 대기·일정 화면이 그 날짜를 본다(검수 11-09zo) */
/* 시리즈 일정과 그 경기를 고른 예약을 함께 옮긴다. 같은 날짜의 다른 상대/업무 예약은 건드리지 않는다. */
function psShiftDays(s,sh){ if(!s||!sh)return; const old=s.days.slice(s.gi), op=s.hi===G.user?s.lo:s.hi, ours=s.hi===G.user||s.lo===G.user;
  const booked=(d,q)=>{ if(!ours||!q||q.done||q.tid!=null&&q.tid!==G.user)return false; const games=dayGames(d).filter(g=>g.includes(G.user)), chosen=q.op??(games.length?(games[0][0]===G.user?games[0][1]:games[0][0]):op); return chosen===op&&!games.some(g=>g.includes(op)); }; /* 날짜만 있는 관전 예약은 그날 첫 경기. 정규·순연 경기가 먼저면 PS로 바꾸지 않는다. */
  const P=G.gmPlan||{}, mv=[...new Set(old)].filter(d=>P[d]?.k==='attend'&&booked(d,P[d])).map(d=>({from:d,to:d+sh,q:P[d]}));
  const planned=['watchPlanned','simPlanned','matchAwait'].filter(k=>G[k]&&old.includes(G[k].day)&&booked(G[k].day,G[k]));
  for(const r of (G.ps&&G.ps.rain)||[])if(r.round===s.round&&r.hi===s.hi&&r.lo===s.lo&&r.n>s.gi)r.rd+=sh;
  s.days=s.days.map((d,i)=>i>=s.gi?d+sh:d);
  /* 먼저 모두 수집·삭제한 뒤 재배치해야 연속 차전의 예약이 서로 덮이지 않는다. */
  for(const {from} of mv)delete P[from];
  for(const {from,to,q} of mv){ if(q.mid){ G.mail=(G.mail||[]).filter(m=>m.id!==q.mid); G.stops=(G.stops||[]).filter(m=>m.id!==q.mid); } delete q.mid; delete q.warned;
    if(P[to]&&!P[to].done){ q.done=true;q.cancelled='연기 일정 충돌';note('일정',`${dmd(from)} 직관 경기가 ${dmd(to)}로 미뤄졌지만 그날 기존 일정이 있어 직관 예약을 취소했습니다. 기존 일정은 그대로이고, 직관은 다시 예약할 수 있습니다.`); }
    else P[to]=q;
  }
  for(const k of planned)G[k]={...G[k],day:G[k].day+sh};
}
/* 조기 종료된 시리즈의 미래 차전만 취소한다. 같은 날 다른 경기·상대의 예약은 그대로 둔다. */
function psSeriesPlansDone(s,sgid){if(G.unemp||!(s.hi===G.user||s.lo===G.user))return;const dates=new Set(s.days.slice(s.gi)),op=s.hi===G.user?s.lo:s.hi,booked=(d,q)=>{if(!dates.has(+d)||!q||q.done||q.tid!=null&&q.tid!==G.user)return false;const games=dayGames(+d).filter(g=>g.includes(G.user)),chosen=q.op??(games.length?(games[0][0]===G.user?games[0][1]:games[0][0]):op);return chosen===op&&!games.some(g=>g.includes(op));},planned=['watchPlanned','simPlanned','matchAwait'].filter(k=>G[k]&&booked(G[k].day,G[k]));for(const [d,q] of Object.entries(G.gmPlan||{}))if(q.k==='attend'&&booked(d,q)){q.done=true;q.miss=true;q.cancelled='시리즈 종료';if(q.mid){G.mail=(G.mail||[]).filter(m=>m.id!==q.mid);G.stops=(G.stops||[]).filter(m=>m.id!==q.mid);}const m=note('일정',`${dmd(+d)} 직관하려던 경기가 시리즈 종료로 열리지 않아 직관 일정을 취소했습니다.`);if(m&&sgid!=null)m.sgid=sgid;}for(const k of planned)G[k]=null;}
/* 실패가 이미 쓴 난수만 재생한다. 정상 호출은 원래 난수원을 같은 순서로 통과한다. */
const POST_RETRY=new WeakMap(); let PS_AFTER=null;
function postAtomic(key,run,pending,failed){const game=G,source=FO_RNG,all=POST_RETRY.get(game)||new Map(),old=all.get(key),values=old&&old.source===source?old.values.slice():source==null&&Array.isArray(pending?.v)?pending.v.slice():[],undo=settlementUndo();let i=0;
  FO_RNG=()=>{if(i<values.length)return values[i++];const v=(source||FO_RNG0)();values.push(v);i++;return v;};
  try{const r=run();all.delete(key);if(!all.size)POST_RETRY.delete(game);return r;}catch(e){undo();worldReset();_chronGame=null;_chronIds=null;_chronSources=null;all.set(key,{source,values});POST_RETRY.set(game,all);failed(values,source==null);throw e;}finally{FO_RNG=source;}}
function psGameRetry(P=G.ps){const q=P?.pendingGame,s=P?.cur;return q&&!P.done&&s&&q.i===s.gi&&q.hi===s.hi&&q.lo===s.lo&&q.rd===s.round&&q.d===s.days[s.gi]?q:null;}
function psSeriesWinner(s){
  if(s.wh>=s.need[0])return [s.hi,s.lo];
  if(s.wl>=s.need[1])return [s.lo,s.hi];
  if((s.round==='wc'||PS_CS[s.round])&&s.wl+s.days.length-s.gi<s.need[1])return [s.hi,s.lo];
  return null;
}
function psCatchUp(day){if(G.ps?.done){const r=G.champEvents?.[G.ps.champ+':'+(G.ps.y??G.year)];if(r?.pending)champCelebrate();}let s=G.ps&&!G.ps.done&&G.ps.cur; /* 옛 저장: 승수·박스는 이미 반영됐는데 후속 보도에서 멈춘 시리즈를 재경기 없이 확정한다(검수 11-18 #548). */
  if(s&&s.need&&s.gi>0&&(psSeriesWinner(s)||s.gi>=s.days.length)){ const d=s.days[s.gi-1]??day-1; withRng(G.year*1000003+d*31+s.hi*997+s.lo*37,()=>psFinishSeries(d,s)); } /* 저장 수리는 경기 난수를 쓰지 않고 같은 결과로 복구한다. */
  s=G.ps&&!G.ps.done&&G.ps.cur; if(s&&s.days&&s.days[s.gi]<day&&!psGameRetry())psShiftDays(s,day-s.days[s.gi]); }
function psDay(day){psCatchUp(day);const P=G.ps,s=P&&!P.done&&P.cur,q=psGameRetry(P),d=q?q.d:day;if(!s||s.days[s.gi]!==d||d>day)return;const after=[],old=PS_AFTER;PS_AFTER=after;
  try{
    const run=()=>postAtomic('ps:'+G.year+':'+s.round+':'+s.hi+':'+s.lo+':'+s.gi+':'+d,()=>psDayCore(d),q,(v,native)=>{G.ps.pendingGame={d,i:s.gi,hi:s.hi,lo:s.lo,rd:s.round,...(native?{v}:{})};});
    if(s.regularTie)withRng(rngHash('regular-tie',P.y,d,s.hi,s.lo),run);else run();
    delete P.pendingGame;
  }finally{PS_AFTER=old;}
  for(const f of after)f();
  const next=P.cur;
  if(s.regularTie&&next!==s&&next?.regularTie&&next.days[next.gi]===day)psDay(day);
}
/* cafe 12-09 (할거없어요): a postseason game whose sim keeps throwing was postponed every day forever (entries are locked mid-series, so the retry changed nothing).
   After PS_FAIL_MAX postponements both clubs get the default auto entry (setEntry, lock lifted for this call) and the game runs without the agreed game plan.
   If even that fails, psForcedResult decides it: a club that cannot field 9 healthy position players and a pitcher forfeits (9-0); otherwise a keyed coin flip.
   Same rules for every club; all draws on a keyed stream (no main R()). */
const PS_FAIL_MAX=2;
function psFallbackGame(day,h,a,gx,s){ const y=G.ps?.y??G.year; return withRng(rngHash('psFallback',y,s.round,s.hi,s.lo,s.gi,day),()=>{ PS_ENTRY_FORCE++; try{ for(const t of [h,a])try{ setEntry(t); }catch(e){ console.error(e); } }finally{ PS_ENTRY_FORCE--; }
  try{ return gpNatRun(()=>psSimMatch(day,h,a,gx,s)); }catch(e){ console.error('포스트시즌 대체 경기 실패',dmd(day),h,a,e); return null; } }); }
function psCanField(t){ const E=playersOf(t).filter(p=>p.e1&&healthy(p)&&!isAway(p)); return E.filter(p=>!p.isP).length>=9&&E.some(p=>p.isP); }
function psForcedResult(day,h,a,s){ const P=G.ps, y=P.y??G.year, ch=psCanField(h), ca=psCanField(a), ff=ch!==ca, win=ff?(ch?h:a):withRng(rngHash('psForced',y,s.round,s.hi,s.lo,s.gi,day),()=>R()<.5?h:a), los=win===h?a:h, n=s.gi+1;
  const score=win===h?{h:ff?9:1,a:0}:{h:0,a:ff?9:1};
  if(win===s.hi)s.wh++; else s.wl++; if(!s.gi)s.pts=[]; if(s.pts)s.pts.push([score.h,score.a]); s.gi++; PSH=0; PSCY=null; if(!(WORLD_BUILD>0)){ P.ld=P.ld||{}; for(const t of [h,a])(P.ld[t]=P.ld[t]||[]).push(day); }
  (P.forced=P.forced||[]).push({d:day,round:s.round,n,h,a,w:win,ff});
  const t=ff?`${ROUNDK[s.round]} ${n}차전: ${tshort(los)}이(가) 경기에 나설 선수를 채우지 못해 ${tshort(win)}의 몰수승(9-0)`:`${ROUNDK[s.round]} ${n}차전: 경기를 치르지 못해 리그 판정으로 ${tshort(win)} 승리`;
  try{ wire('포스트시즌',t,{}); }catch(e){} if(!G.unemp&&(h===G.user||a===G.user))try{ note('포스트시즌',t+'. 연기가 계속돼 일정을 더 미루지 않고 결과를 확정했습니다.'); }catch(e){}
  if(s.regularTie){
    const r=G.sea.rec, tl=G.sea.tl||(G.sea.tl=G.teams.map(()=>[])), sign=win===h?1:-1;
    r[win].w++; r[los].l++;
    tl[h].push([sign,score.h,score.a,1,a,day,0,0]);
    tl[a].push([-sign,score.a,score.h,0,h,day,0,0]);
  }
  psFinishSeries(day,s,{score},null); }
function psSimMatch(day,h,a,gx,s){
  return s.regularTie?simGame(day,h,a,false,{deciding:true}):simGame(day,h,a,gx);
}
function psGameContext(s){
  const hiL=s.need[0]-s.wh, loL=s.need[1]-s.wl;
  return {elim:hiL===1||loL===1,fin:hiL===1&&loL===1,elimT:[...(hiL===1?[s.lo]:[]),...(loL===1?[s.hi]:[])],noTie:s.round!=='wc'&&s.gi+hiL+loL-1>=PS_MAXG};
}
function psDayCore(day){
  psCatchUp(day); const P=G.ps, s=P&&!P.done&&P.cur; if(!s||s.days[s.gi]!==day)return;
  const h=s.homes[s.gi], a=h===s.hi?s.lo:s.hi;
  const hiL=s.need[0]-s.wh, loL=s.need[1]-s.wl; /* 남은 승수: 한쪽이 1승만 남으면 다른 쪽은 탈락 위기, 둘 다 1승이면 최종전 */
  const gx=psGameContext(s); /* 남은 경기를 모두 승부로 치러도 40경기를 넘을 수 있으면 이 경기부터 무승부 없이: 필요한 승수(한국시리즈 4승)를 채운 팀만 이기고 40경기 안에서 끝난다(검수 11-09zo) */ /* 탈락 위기는 팀마다(검수 11-07) */ { let wet=false; try{ wet=rainPS(day,h,s); }catch(e){} if(wet){ (P.rain=P.rain||[]).push({d:day,rd:day,h,a,round:s.round,n:s.gi+1,hi:s.hi,lo:s.lo}); psShiftDays(s,1); wire('포스트시즌',`${ROUNDK[s.round]} ${s.gi+1}차전 우천 취소 · ${dmd(s.days[s.gi])}로`,{}); if((h===G.user||a===G.user)&&!G.unemp)note('포스트시즌',`${ROUNDK[s.round]} ${s.gi+1}차전이 비로 취소돼 ${dmd(s.days[s.gi])}에 열립니다. 남은 차전도 하루씩 밀립니다.`); return; } } /* 포스트시즌 비(93_rain): 하루씩 민다 */ if(!G.unemp&&(h===G.user||a===G.user))try{ spoilSnapTake(day,[h,a]); }catch(e){} /* 중계 전 선수 화면은 경기 직전 기록으로(정규시즌과 같게, 검수 11-09zo) */ let g; try{ g=psSimMatch(day,h,a,gx,s); }catch(e){ try{ for(const t of [h,a])entryManage(t,false); g=psSimMatch(day,h,a,gx,s); }catch(e2){ console.error('포스트시즌 경기 처리 실패',dmd(day),h,a,e2); const pf=s.pf&&s.pf.i===s.gi?s.pf:(s.pf={i:s.gi,n:0}); if(pf.n>=PS_FAIL_MAX||dobj(day).y>(P.y??G.year)){ g=psFallbackGame(day,h,a,gx,s); if(!g){ psForcedResult(day,h,a,s); return; } } else { pf.n++; psShiftDays(s,1); if(h===G.user||a===G.user)note('포스트시즌',`${ROUNDK[s.round]} ${s.gi+1}차전이 사정으로 하루 미뤄져 ${dmd(s.days[s.gi])}에 열립니다.`); return; } } } delete s.pf; /* cafe 12-09: after PS_FAIL_MAX postponements (or once the series spills into the next year) the game is played with rebuilt entries, never postponed again */ /* 한 경기 오류로 시리즈가 멈추지 않게: 등록을 다시 맞춰 한 번 더, 그래도 안 되면 남은 차전을 하루씩 미룬다(검수 11-09k) */ { const back=boxSnap(g); try{ applyGame(day,h,a,g,!s.regularTie); }catch(e){ back(); psShiftDays(s,1); console.error('포스트시즌 경기 반영 실패, 되돌리고 하루 미룸',dmd(day),h,a,e); return; } } try{ rivalAfterGame(day,h,a,g,!s.regularTie); }catch(e){ console.error(e); } /* 반영 실패: 등판 부하를 되돌린 뒤 다음 날 같은 차전을 다시(검수 11-09zn) */
  try{ cheerGame(day,h); }catch(e){} /* 포스트시즌 홈경기도 응원단 무대(검수 11-09zza) */
  PSH=0; PSCY=null; if(!(WORLD_BUILD>0)){ P.ld=P.ld||{}; for(const t of [h,a])(P.ld[t]=P.ld[t]||[]).push(day); } /* 가을야구 치른 경기 날짜(시리즈 앞 소식 psLoadWire) */
  let win=g.score.h>g.score.a?h:g.score.a>g.score.h?a:null;
  if(win===s.hi)s.wh++; else if(win===s.lo)s.wl++;
  if(!s.gi)s.pts=[]; if(s.pts)s.pts.push([g.score.h,g.score.a]); /* 차전별 점수(홈:원정, 대진표). 1차전부터 센 시리즈만 남겨 옛 저장과 어긋나지 않게 */
  s.gi++;
  if(!s.regularTie)psRec(s.round,g); /* 양 팀 누계도 경기 박스와 함께 확정한다. 실패를 삼켜 일부 선수만 남기지 않는다. */
  if(!WORLD_BUILD&&!s.regularTie&&!G.sea.fanRegular)G.sea.fanRegular=fanAttendanceRows();
  let st=null; try{ st=stadGame(day,h,a); }catch(e){ console.error(e); } /* 실제 열린 가을 홈경기도 같은 구장 장부와 당시 관중·좌석을 남긴다(검수 11-18 #549). */
  let rec=null, ownRec=null; if(h===G.user||a===G.user){ rec=gameRecord(day,h,a,g,s.regularTie?regularTieName(s.regularTie):`${ROUNDK[s.round]} ${s.gi}차전`); rec.season=P.y??G.year; if(!G.unemp)ownRec=rec; if(st){ rec.att=st.att;rec.so=st.so;rec.cap=st.cap; } try{ gmTenTick(); }catch(e){} /* 포스트시즌 경기도 단장 재임 경기(검수 148) */ keepGame(rec); ulog(rec); if(!G.unemp)G.res={i:0}; }
  try{ if(!s.regularTie)psMvpGame(s.round,s.gi,g,day,rec); }catch(e){ console.error(e); } /* 경기 MVP: 모든 구단 경기, 기록만 보고(93_award_race) */
  try{ if(rec){ try{ prAfterGame(rec); }catch(e){ console.error(e); } try{ gmAttendResult(rec); }catch(e){} } }
  finally{ psFinishSeries(day,s,g,ownRec); } /* 정상 경기의 난수 호출 순서는 유지하고, 후속 보도 실패와 무관하게 진출·우승·결산일을 확정한다(검수 11-18 #548). */
}
/* 가을야구 불펜 피로(06_game psArmCarry) 소식: 새 시리즈를 앞두고 한쪽 투수진이 많이 지쳐 있으면 리그 소식에 쉰 날·치른 경기와 함께 알린다(우리 시리즈면 소식함에도). 난수 없음 */
const PS_WIRE_ARM=60, PS_PREP_D=4;
/* 시리즈 준비(구단주 11-27: 기다린 팀은 녹슬지 않고 최상의 컨디션으로): 새 시리즈 첫 경기 전 PS_PREP_D일 이상 경기가 없던 구단은 청백전·연습경기·합숙으로 준비해
   선수단 피로(fat)가 모두 풀리고 슬럼프(주간 컨디션 sf.m < 0)를 털고 나온다. 능력에 따로 더하지 않고 기존 피로·컨디션 값만 바꾼다. 우리·AI 같은 규칙, 난수 없음, 세계 생성 중에는 끔 */
/* 시리즈별 포스트시즌 엔트리(03_depth psEntryOpen): 새 시리즈가 잡히면 두 구단 감독이 엔트리를 다시 짠다(10일 재등록 제한 없이 2군·재활을 마친 선수까지, 다친 선수는 빼고).
   우리 시리즈면 소식함에 '시리즈 시작 전까지 변경 가능'을 알린다. 우리·AI 같은 규칙, 난수 없음, 세계 생성 중에는 끔 */
function psSeriesEntry(P,s,first){ if(WORLD_BUILD>0||!s||!entryOn())return; for(const t of [s.hi,s.lo]){ const quiet=t!==G.user||G.unemp; const mv=entryUpgrade(t,playersOf(t).filter(canUp),quiet?'':`${ROUNDK[s.round]} 엔트리`); void mv; entryManage(t,false,true); }
  if(!G.unemp&&(s.hi===G.user||s.lo===G.user))note('엔트리',`${ROUNDK[s.round]} 엔트리 확정: ${dmd(s.days[0])} 1차전 시작 전까지 변경할 수 있습니다(시리즈 사이에는 10일 재등록 제한 없음). 시리즈가 시작되면 끝날 때까지 엔트리를 바꿀 수 없습니다(부상 선수 포함).`); }
function psRestDays(P,t,d0){ const L=(P.ld&&P.ld[t])||[]; return L.length?d0-L[L.length-1]:null; }
function psPrep(P,s){ if(WORLD_BUILD>0||!s)return []; const d0=s.days[0], out=[]; for(const t of [s.hi,s.lo]){ const r=psRestDays(P,t,d0); if(r!=null&&r<PS_PREP_D)continue;
    for(const p of playersOf(t)){ p.fat=0; if(p.sf&&p.sf.y===G.year&&(p.sf.m||0)<0)p.sf.m=0; } out.push(t); }
  (P.prep=P.prep||{})[s.round]=out; return out; }
function psArmLoad(tid,day){ let v=0; for(const p of playersOf(tid))if(p.isP&&p.e1!==false)v+=psArmCarry(p,day); return v; }
function psLoadWire(P,s){ if(WORLD_BUILD>0||!s)return; const prep=psPrep(P,s), d0=s.days[0], n=t=>((P.ld&&P.ld[t])||[]).length, rest=t=>psRestDays(P,t,d0);
  const ah=psArmLoad(s.hi,d0), al=psArmLoad(s.lo,d0); if(Math.abs(ah-al)<PS_WIRE_ARM)return; const [fr,ti]=ah<al?[s.hi,s.lo]:[s.lo,s.hi];
  const t=`${ROUNDK[s.round]}: ${tshort(fr)} ${n(fr)?`${rest(fr)}일 쉬고`:'충분히 쉬고'}${prep.includes(fr)?' 청백전으로 실전 감각을 조율하며':''} 대기 · ${tshort(ti)} 가을야구 ${n(ti)}경기를 치르며 불펜·선발을 많이 써 투수진 피로`;
  wire('포스트시즌',t,{tid:ti}); if(!G.unemp&&(fr===G.user||ti===G.user))note('포스트시즌',t+(ti===G.user?'. 최근 많이 던진 투수는 공이 덜 나오고, 사흘 동안 많이 던진 불펜은 쉬어야 합니다. 경기를 쉴수록 풀립니다.':'. 상대 투수진은 최근 많이 던져 지쳐 있습니다.')); }
function psFinishSeries(day,s,g,ownRec){ const P=G.ps; if(!s||!s.need||!P||P.done||P.cur!==s)return; const h=s.homes[Math.max(0,s.gi-1)], a=h===s.hi?s.lo:s.hi, win=g?(g.score.h>g.score.a?h:g.score.a>g.score.h?a:null):null;
  const done=psSeriesWinner(s); /* 와일드카드: 5위가 남은 경기를 다 이겨도 2승이 안 되면(무승부 포함) 1승을 안고 시작한 4위가 올라간다 */
  if(!done&&s.gi>=s.days.length){ /* 무승부로 일정이 끝났는데 아무도 필요한 승수에 못 닿으면: 와일드카드는 1승을 안고 시작한 상위 팀이 올라가고, 나머지 시리즈는 다음 날 한 경기 더 한다(무승부는 승수에 넣지 않는다) */
    const first=s.n0==null; if(first)s.n0=s.days.length; const ties=s.gi-s.wh-s.wl; s.days.push(s.days[s.days.length-1]+(first&&ties>=2?2:1)); s.homes.push(s.homes[s.homes.length-1]); /* KBO 포스트시즌 규정: 무승부 재경기는 시리즈 최종전 뒤 같은 구장에서 이동일 없이 연전, 한 시리즈 무승부가 2경기 이상이면 하루 쉬고 연전 */ if(h===G.user||a===G.user)note('포스트시즌',`${ROUNDK[s.round]}: ${win==null?'무승부로 ':'앞선 무승부 때문에 '}${s.wh}승 ${s.wl}패. ${dmd(s.days[s.days.length-1])}에 ${s.gi+1}차전을 더 합니다.`); }
  if(done&&s.regularTie){ regularTieFinish(P,day,s,g,ownRec); return; }
  if(done){if(s.round!=='tb'||P.tbPos===4)histManagerFinish(s.round==='ks'?done:[done[1]],day,P.y??G.year);psSeriesPlansDone(s,ownRec?.gid); P.res[s.round]=[done[0],done[1],done[0]===s.hi?s.wh:s.wl,done[0]===s.hi?s.wl:s.wh]; (P.resD=P.resD||{})[s.round]=day; (P.days=P.days||{})[s.round==='tb'?'tb'+P.tbPos:s.round]={d:s.days.slice(0,s.gi),h:s.homes.slice(0,s.gi),...(s.pts?{p:s.pts.slice(0,s.gi)}:{})}; /* 치른 차전 날짜·홈(대진표) */ /* 시리즈가 끝난 날(팬 게시판 등) */
    const msg=s.round==='wc'&&!P.res.wc[2]&&!P.res.wc[3]?`${ROUNDK.wc}: 무승부로 끝나 1승을 안고 시작한 ${tname(done[0])}이(가) 준플레이오프에 올랐습니다.`:s.round==='wc'&&P.res.wc[2]<=P.res.wc[3]?`${ROUNDK.wc}: ${P.res.wc[2]}승 ${P.res.wc[3]}패${s.gi-s.wh-s.wl?` ${s.gi-s.wh-s.wl}무`:''}로 맞서 1승을 안고 시작한 ${tname(done[0])}이(가) 준플레이오프에 올랐습니다.`:`${ROUNDK[s.round]}: ${tname(done[0])}이(가) ${P.res[s.round][2]}승 ${P.res[s.round][3]}패로 이겼습니다.`; /* 와일드카드 무승부 진출(검수 11-07) */
    let resultMail=null; try{ resultMail=(!G.unemp&&done.includes(G.user)?stop:note)('포스트시즌',s.round==='tb'?`${P.tbPos+1}위 결정전: ${tname(done[0])}이(가) 이겨 ${P.tbPos+1}위, ${tname(done[1])}은(는) ${P.tbPos+2}위입니다.${P.tbPos===4&&done[1]===G.user?' 우리 구단은 가을야구에 나가지 못합니다.':''}`:msg+(done[1]===G.user?' 우리 구단의 포스트시즌은 여기서 끝났습니다.':done[0]===G.user&&s.round!=='ks'?' 우리 구단이 다음 시리즈에 올랐습니다.':'')); }catch(e){ console.error(e); } if(ownRec&&resultMail)resultMail.sgid=ownRec.gid;
    if(s.round==='tb'){ const i=P.tbPos, h0=P.order[i].tid; if(done[0]!==P.order[i].tid){ const a=P.order[i]; P.order[i]=P.order[i+1]; P.order[i+1]=a; } P.seeds=P.order.slice(0,5).map(x=>x.tid); delete P.res.tb; { const dk=P.days&&P.days['tb'+i]; (P.tbRes=P.tbRes||[]).push({pos:i+1,h:h0 /* 결정전 전 순위 앞 팀(중계 전 대진표가 시드를 되돌려 보인다) */,w:done[0],l:done[1],d:dk&&dk.d?dk.d.slice(-1)[0]:G.day,p:dk&&dk.p?dk.p.slice(-1)[0]:null}); } /* 대진표에서 결정전 날짜·점수를 보여 준다(검수 11-07) */ if(i===4&&P.seeds.includes(done[0])){ P.upg=P.upg||[]; if(!P.upg.includes(done[0])){ P.upg.push(done[0]); try{ entryUpgrade(done[0],playersOf(done[0]).filter(canUp),'포스트시즌 최정예'); }catch(e){} } } /* 5위 결정전 승자도 가을야구 엔트리 보강(검수 11-06) */
      if((P.tbq||[]).length){ const q=P.tbq.shift(); const hi=P.order[q[0]].tid, lo=P.order[q[0]+1].tid; P.tbPos=q[0]; P.cur=mkSeries('tb',hi,lo,day+1); } else { P.round='wc'; P.cur=mkSeries('wc',P.seeds[3],P.seeds[4],day+2); if(!WORLD_BUILD)try{ teamMeetingReview(P.y??G.year,P.order); }catch(e){ console.error(e); } /* review9 12-12: season review with the order after the tiebreakers */ try{ psSeriesEntry(P,P.cur); }catch(e){ console.error(e); } try{ psSeedNews(); }catch(e){ console.error(e); } } return; } /* 결정전 승자가 그 순위를 갖는다 */
    const nx=P.lg2?psLg2Next(P,s.round,done):{wc:['spo',P.seeds[2]],spo:['po',P.seeds[1]],po:['ks',P.seeds[0]]}[s.round];
    try{ psOutNews(s.round,P.res[s.round]); }catch(e){ console.error(e); }
    try{ psMvpSeries(s.round,done[0]); }catch(e){ console.error(e); } /* 와일드카드·준플레이오프·플레이오프 시리즈 MVP(한국시리즈는 champCelebrate) */
    if(nx){ P.round=nx[0]; const fresh2=P.lg2&&![nx[1],nx[2]??done[0]].some(t=>done.includes(t)); P.cur=mkSeries(nx[0],nx[1],nx[2]??done[0],day+(fresh2?1:2)); /* two leagues: a series between two other clubs starts the next day (no travel day) */ try{ psLoadWire(P,P.cur); }catch(e){ console.error(e); } try{ psSeriesEntry(P,P.cur); }catch(e){ console.error(e); } }
    else { P.done=true; P.cur=null; P.champ=done[0]; P.runner=done[1]; P.finDay=day+2; legFinishOwners();champRingCapture(champRecord(P.champ,P.y??G.year),!!g); if(done[0]===G.user&&!G.unemp){ G.champScene={y:G.year,day,op:done[1],w:P.res.ks[2],l:P.res.ks[3]}; if(g&&g.walk&&h===G.user)(G.champWo=G.champWo||{})[G.year]=1; } /* 끝내기 우승은 우승 순간 첫 장면을 '끝내기'로(카페 11-11 안토) */ /* 우승 장면을 한 번 띄운다(사용자 11-08) */ const titleMail=stop('포스트시즌',`${tname(done[0])}이(가) 한국시리즈 우승을 차지했습니다.${done[0]===G.user?' 우리 구단이 정상에 올랐습니다.':''}`); if(ownRec&&titleMail)titleMail.sgid=ownRec.gid; const after=()=>{try{ champCelebrate(); }catch(e){ console.error(e); }try{ titleNews(done[0],done[1]); }catch(e){ console.error(e); }};if(PS_AFTER)PS_AFTER.push(after);else after(); }
  }
}
/* 상한 초과(경쟁균형세)는 세금과 별개로 구단주가 부담으로 본다. 초과 폭과 연속 초과 횟수만큼 커진다(사용자 11-13 "셀캡 깨는 유저": 예전에는 신뢰 -10·지원 축소 초과분의 50%에서 멈춰 상한의 60%를 넘겨도 부담이 같았다).
   신뢰: 초과율×60(2회 연속 ×1.25, 3회 ×1.5), -2~-20. 다음 시즌 모기업 지원 한도 축소: 초과분의 50%(초과율 0)~150%(초과율 40% 이상), 2회 연속부터 1.2배. 신뢰 감점 값을 돌려준다(결산이 더한다). AI 구단은 세금(경쟁균형세)만 같은 규칙으로 낸다 */
function capOverOwner(u,y){ const ci={...capInfo(u.id)}; ci.over=Math.max(0,ci.over-capPostAllow(u.id,y)); /* 포스팅 무산 복귀 몫 면제(11-19) */ if(!(ci.over>0)||u.indie||G.unemp)return 0; const r=ci.over/ci.cap, n=Math.max(1,u.capOver||1), nm=1+.25*Math.min(2,n-1);
  const pen=-clamp(Math.round(r*60*nm),2,20);
  const cutR=clamp(.5+r*2.5,.5,1.5)*(n>=2?1.2:1); const cut=Math.round(ci.over*cutR); const prev=u.supCut&&u.supCut.y===y+1?u.supCut.amt:0; u.supCut={y:y+1,amt:prev+cut};
  mail('구단주실',`상한 초과: 다음 시즌 모기업 지원 한도 ${money(cut)} 축소`,`상위 40명 연봉이 상한을 ${money(ci.over)}(${Math.round(r*100)}%) 넘었습니다${n>=2?`(${n}년 연속)`:''}. 경쟁균형세와 별도로, 모기업은 "규정을 넘겨 가며 쓴 돈은 구단이 책임지라"며 ${y+1}시즌 지원 한도를 초과분의 ${Math.round(cutR*100)}%인 ${money(cut)} 줄입니다. 구단주 신뢰 ${pen}.`,{kind:'구단주'}); return pen; }
/* 개막 전에 그 시즌부터 적용한다고 발표한 승계·인수 기록만 금융 정책의 근거로 쓴다.
   옛 저장도 이력에 실제 일자·적용 연도·후임이 남은 경우에만 보정하며, 이미 끝난 결산은 바꾸지 않는다. */
function financePreopenOwner(tid,y){ if(y!==G.year||G.last&&G.last.y>=y)return null; const open=G.cal&&G.cal.open; if(!Number.isFinite(open))return null;
  const H=(((G.ownership||{}).clubs||{})[tid]||{}).history||[]; let hit=null;
  for(const h of H)if(['acquired','succeeded'].includes(h.kind)&&h.y===y&&Number.isFinite(h.d)&&h.d<open&&h.to&&h.to.effectiveYear===y&&OWNER[h.to.policy]&&h.to.ownerId&&(!hit||h.d>=hit.d))hit=h;
  return hit?{owner:hit.to.policy,ownerId:hit.to.ownerId}:null; }
function financeSeasonOwner(tid,y){ const t=team(tid),S=t.finOwner&&t.finOwner.y===y?t.finOwner:null,g=tid===G.user?G.goals:G.clubT&&G.clubT[tid]&&G.clubT[tid].goals,P=financePreopenOwner(tid,y);return {owner:P&&P.owner||S&&S.owner||g&&g.y===y&&g.owner||t.owner,ownerId:P&&P.ownerId||S&&S.ownerId||G.boss&&G.boss[tid]&&G.boss[tid].own.id||'own'+tid,plan:S&&S.plan||planOf(t)}; }
function financeHistoryOwner(tid,h){const f=h.fins&&h.fins[tid];if(f&&f.owner)return f;const next=Number.isFinite(h.d)&&(((G.ownership||{}).clubs||{})[tid]||{}).history?.filter(x=>x.d>h.d&&x.from&&x.from.policy).sort((a,b)=>a.d-b.d)[0],base=financeSeasonOwner(tid,h.y);return next?{...base,owner:next.from.policy,ownerId:next.from.ownerId}:base;}
/* 결산은 한 번에 확정한다. 실패 때 기존 객체 참조까지 되돌려 급여·지갑·메일도 일부만 남지 않는다. */
/* review 4 (speed, same restore): a dense array with no extra keys keeps a plain copy, any other object keeps its keys and values in two arrays
   instead of Object.entries pairs (Object.keys + get = the same list). Sparse arrays and arrays with extra keys keep the old pair form. ~25-55% faster. */
function settlementUndo(){ const game=G,nodes=new Map(); const take=o=>{if(!o||typeof o!=='object'||nodes.has(o))return;
    if(Array.isArray(o)){const n=o.length;let dense=true;for(let i=0;i<n;i++)if(!Object.hasOwn(o,i)){dense=false;break;}if(dense&&Object.keys(o).length===n){const v=o.slice();nodes.set(o,{type:'array',v,len:n});for(let i=0;i<n;i++){const x=v[i];if(x&&typeof x==='object')take(x);}return;}}
    else if(!(o instanceof Map)&&!(o instanceof Set)){const ks=Object.keys(o),n=ks.length,vs=new Array(n);for(let i=0;i<n;i++)vs[i]=o[ks[i]];nodes.set(o,{type:'obj',ks,vs});for(let i=0;i<n;i++){const x=vs[i];if(x&&typeof x==='object')take(x);}return;}
    const type=o instanceof Map?'map':o instanceof Set?'set':'object',v=type==='map'?[...o]:type==='set'?[...o]:Object.entries(o);nodes.set(o,{type,v,len:Array.isArray(o)?o.length:null});for(const x of v)if(type==='map'){take(x[0]);take(x[1]);}else if(type==='set')take(x);else take(x[1]);};
  /* Perf 12-04: archive books grow every season (club chronicle, moves, archived players, yearly awards). Their containers are still
     copied, so records added or removed in a failed step roll back, but records from two or more seasons ago are not deep-copied:
     a settlement never edits them, and copying them on every FA signing made long saves slow. */
  if(game&&Number.isInteger(game.year)){const cut=game.year-1,old=x=>x&&typeof x==='object'&&!Array.isArray(x)&&typeof x.y==='number'&&x.y<cut,yk=/^\d{4}$/;
    const shelf=(o,depth)=>{if(!o||typeof o!=='object'||nodes.has(o)||o instanceof Map||o instanceof Set)return;
      if(Array.isArray(o)){const n=o.length;for(let i=0;i<n;i++)if(!Object.hasOwn(o,i))return;if(Object.keys(o).length!==n)return;const v=o.slice();nodes.set(o,{type:'array',v,len:n});for(let i=0;i<n;i++){const x=v[i];if(!x||typeof x!=='object'||old(x))continue;if(depth>0)shelf(x,depth-1);if(!nodes.has(x))take(x);}return;}
      const ks=Object.keys(o),n=ks.length,vs=new Array(n);for(let i=0;i<n;i++)vs[i]=o[ks[i]];nodes.set(o,{type:'obj',ks,vs});for(let i=0;i<n;i++){const x=vs[i];if(!x||typeof x!=='object'||old(x)||yk.test(ks[i])&&+ks[i]<cut)continue;if(depth>0)shelf(x,depth-1);if(!nodes.has(x))take(x);}};
    for(const k of ['arch','moves','history','awards','psSer','allStars','dlog','cupAlb'])shelf(game[k],0);/* id-keyed maps (players, plog.p): copy every entry key (a 4-digit id is not a year), then shelve inside each entry */
    const byId=(o,depth)=>{if(!o||typeof o!=='object'||Array.isArray(o)||nodes.has(o)||o instanceof Map||o instanceof Set)return;const ks=Object.keys(o),n=ks.length,vs=new Array(n);for(let i=0;i<n;i++)vs[i]=o[ks[i]];nodes.set(o,{type:'obj',ks,vs});for(let i=0;i<n;i++){const x=vs[i];if(!x||typeof x!=='object')continue;shelf(x,depth);if(!nodes.has(x))take(x);}};
    shelf(game.clubHist,1);if(game.plog)byId(game.plog.p,0);
    /* Players are copied whole (JSON copy below): a rollback must restore in-place edits to old career rows too (cross review 12-05 P3). */}
  /* Perf 12-12 (perf-late): players are still restored whole, but as one JSON copy each (like boxSnap) instead of a node per career row:
     long saves carry 15+ seasons of rows per veteran and this copy ran on every FA signing. The player object itself keeps its identity. */
  {const PS=game&&game.players;if(PS&&typeof PS==='object'&&!Array.isArray(PS)&&!(PS instanceof Map)){const ks=Object.keys(PS),n=ks.length,vs=new Array(n);for(let i=0;i<n;i++)vs[i]=PS[ks[i]];nodes.set(PS,{type:'obj',ks,vs});for(let i=0;i<n;i++){const p=vs[i];if(p&&typeof p==='object'&&!Array.isArray(p)&&!nodes.has(p))nodes.set(p,{type:'json',j:JSON.stringify(p),rows:Array.isArray(p.hist)?p.hist.slice():null});}}}
  take(game);
  const clear=o=>{for(const k of Object.keys(o))if(Object.getOwnPropertyDescriptor(o,k)?.configurable)delete o[k];};
  return ()=>{G=game;apDirty();for(const[o,s]of nodes){if(s.type==='map'){o.clear();for(const[k,v]of s.v)o.set(k,v);}else if(s.type==='set'){o.clear();for(const v of s.v)o.add(v);}
    else if(s.type==='array'){clear(o);const v=s.v;for(let i=0;i<v.length;i++)if(o[i]!==v[i]||!Object.hasOwn(o,i))o[i]=v[i];if(o.length!==s.len)o.length=s.len;}
    else if(s.type==='json'){
      const saved=JSON.parse(s.j);
      // Restore references held by callers even if a failed settlement removed or reordered a row.
      if(s.rows)for(let i=0;i<s.rows.length;i++){
        const row=s.rows[i], data=saved.hist[i];
        if(!row||typeof row!=='object'||!data||Array.isArray(row))continue;
        clear(row); Object.assign(row,data); saved.hist[i]=row;
      }
      clear(o); Object.assign(o,saved);
    }
    else if(s.type==='obj'){clear(o);const{ks,vs}=s;for(let i=0;i<ks.length;i++){const k=ks[i],v=vs[i];if(o[k]!==v||!Object.hasOwn(o,k))o[k]=v;}}
    else{clear(o);for(const[k,v]of s.v)if(o[k]!==v||!Object.hasOwn(o,k))o[k]=v;if(s.len!=null)o.length=s.len;}}}; }
const SETTLEMENT_RETRY=new WeakMap();
function settlement(){if(G.last&&G.last.y===G.year)return G.last;const game=G,source=FO_RNG,prior=SETTLEMENT_RETRY.get(game),values=prior&&prior.y===G.year&&prior.ps===G.ps&&prior.source===source?prior.values.slice():[],undo=settlementUndo(),account=achSettleTxn();let i=0;
  /* 정상 때는 원래 난수원을 같은 순서로 쓴다. 실패가 이미 소비한 prefix만 재시도에서 재생하고, 그 뒤는 원래 stream을 잇는다. */
  FO_RNG=()=>{if(i<values.length)return values[i++];const v=(source||FO_RNG0)();values.push(v);i++;return v;};
  try{const r=settlementCore();account(true);SETTLEMENT_RETRY.delete(game);return r;}catch(e){undo();account(false);worldReset();_chronGame=null;_chronIds=null;_chronSources=null;SETTLEMENT_RETRY.set(game,{y:G.year,ps:G.ps,source,values});throw e;}finally{FO_RNG=source;}}
function settlementCore(){
  const b3s=(()=>{ try{ return b3Snap(); }catch(e){ return {}; } })(); /* three budgets (19d): left on each budget before the books move */
  try{ asSnap(); }catch(e){} /* 시즌 연봉 규모 기록: 실행위원회 소집 요건은 시즌을 치른 연봉으로 본다 */
  const y=G.year; const P=G.ps; const prePop=G.teams.map(t=>t.pop);
  const fanSeason=WORLD_BUILD?null:fanSeasonRows();
  const order=P.order.map(x=>({tid:x.tid,w:G.sea.rec[x.tid].w,l:G.sea.rec[x.tid].l,t:G.sea.rec[x.tid].t||0}));
  const ps={...psArchiveSnapshot(P,y),champ:P.champ,runner:P.runner,...(P.lg2?psL2Losers(P.res):{poLose:P.res.po[1],spoLose:P.res.spo[1],wcLose:P.res.wc[1]}),first:order[0].tid}; /* 12-10 two leagues: climax losers (final, first stage) */
  const gate=Math.round(rnd(128,162)*100), pool=Math.round(gate*.6);
  const share={}; G.teams.forEach(t=>share[t.id]=0);
  share[ps.first]+=Math.round(pool*.2); const rest=pool*.8;
  share[ps.champ]+=Math.round(rest*.5); share[ps.runner]+=Math.round(rest*.24); share[ps.poLose]+=Math.round(rest*.14); share[ps.spoLose]+=Math.round(rest*.09); share[ps.wcLose]+=Math.round(rest*.03); delete share.undefined; for(const x of ps.cs2Lose||[])share[x]+=Math.round(rest*.08); for(const x of ps.cs1Lose||[])share[x]+=Math.round(rest*.1/ps.cs1Lose.length); /* first-round losers split .10 (2 climax or 4 wildcard losers) */ /* two leagues: .5/.24 + 2x.08 + 2x.05 */
  const fins={}; const fins_self={};
  for(const t of G.teams){
    const o=order.find(x=>x.tid===t.id); const wp=o.w/Math.max(1,o.w+o.l);
    const P=prOf(t.id), fanM=t.id===G.user&&G.pr?(0.9+G.pr.fan/500):1, adM=(P?(0.85+P.fan/333)*(0.95+P.press/1000):1)*(t.id===ME()&&HARD()?.9:t.id===ME()&&SOFT()?1.05:1); /* 하드 모드: 광고·상품 수입 -10%, 쉬움 +5% */
    const AT=G.sea.att&&G.sea.att[t.id]; const S=stadOf(t.id); const SPj=stadProj(t.id); const att=SPj.att||Math.round(1e6*t.market*(.62+t.pop*.38+(wp-.5)*1.4)*fanM);
    const MK=G.mktT&&G.mktT[t.id], mkt=t.id===ME()?G.marketing:MK&&MK.fy===y?MK.v:2000; /* 야인 기간 전 소속 구단은 AI 구단과 같은 방식(스폰서·마케팅)으로 결산한다. 그해 단장이 정해 두고 떠난 마케팅 예산은 그해 결산까지 유지(검수 11-09h) */
    const HO=G.hoL&&G.hoL[y+':'+t.id]; if(HO)t.cash-=HO.net; /* 이직 때 먼저 넣은 현금은 되돌리고 아래 명세로 다시 넣는다(검수 11-09h) */
    const ci={...capInfo(t.id)}; ci.over=Math.max(0,ci.over-capPostAllow(t.id,y)); /* 포스팅 무산으로 돌아온 선수 몫의 초과는 그 시즌만 면제(구단주 승인 11-19) */
    let tax=0; if(ci.over>0){ const n=(t.capOver||0)+1; tax=Math.round(ci.over*capRate(n)); t.capOver=n; if(n>=3)t.pickPen=G.year+1; /* KBO 규정: 3회 연속 초과면 다음 해 1라운드 지명 순서 9단계 하락 */ } else t.capOver=0;
    const dis=finDistress(t,y); /* owner emergency-support season (19_budget, longrun-fix 12-13): floor fee waived, deficit cover uncapped */
    let flo=0; if(G.year>=2027){ const under=ci.floor-ci.pay; if(under>0&&!dis){ const n=(t.floorUnder||0)+1; flo=Math.round(under*floorRate(n)); t.floorUnder=n; } else if(under<=0)t.floorUnder=0; }
    const ownerBasis=financeSeasonOwner(t.id,y),capital=financeCapitalYear(t.id,y);
    const champBonus=(ps.champ===t.id&&!t.indie)?Math.round(pool*.5*(ownerBasis.owner==='profit'?.6:1)):0;
    const EI=ecoIdx(y); const inc=[['입장 수입',SPj.att?SPj.ticket:Math.round(att*TICKET*EI*PRICE[S.price].m)] /* 경기마다 그때 가격으로 쌓은 수입(stadGame) */ /* 경기별로 그때 시설 단계로 쌓은 값(예산 전망 stadProj와 같은 장부, 검수 11-07). 돔구장 비시즌 대관(예산 전망 stadProj와 같은 값: 6단계 이상은 stadPower로 체감) */,['중계권 배분',broadcastShare(t.id,y)],]; const AM=adMerch(t.id,(2200*EI+mkt*MARKETING_REVENUE_M)*t.market*t.pop*adM,{wp,...merchResOf(t.id,ps)}); inc.push(['광고 수입',AM.ad],['유니폼·상품 판매',AM.merch]); try{ merchSettle(t.id,AM.merch,y); merchFanNudge(t.id); }catch(e){ console.error(e); } /* cafe 11-28: the merch line split by player (19c), every club */ /* owner 11-26: '광고·상품' split, merchandise follows stars, fans and results (19b) */ { const sx=Math.max(0,SPj.att?SPj.fnb:Math.round(att*.0003*(S.lv.fnb-2)))+SPj.prem+SPj.ad; if(sx>0)inc.splice(1,0,['구장 부대 수입',sx]); } /* 기본 시설(매점·프리미엄석·전광판 2단계)은 추가 수입이 없다: 0원 줄을 결산에 남기지 않는다(플레이 테스트 3차) */ { const si=starIncome(t.id); if(si>0)inc.push(['스타 마케팅',si]); } { const ct=G.sea.cut&&G.sea.cut[t.id]; if(ct>0)inc.push(['연봉 감액(고액 연봉 선수 2군 체류)',Math.round(ct)]); } /* KBO: 연봉 3억 이상 선수가 1군에 없으면 하루 1/600 감액 */
    { const me=t.id===ME(), S0=me?(G.spon||null):sponLeft(t.id); /* 스폰서: 사용자 구단·떠난 구단·AI 구단 모두 sponPay 하나로(계약은 계약대로, 빈자리는 AI 기본 후원, 하드 모드 감액은 지금 맡은 구단만, 검수 11-17 #277~#283) */
      const sp=S0?sponSettle(y,ps,t.id,me?undefined:S0):sponPay(t.id,y,{S:null,ps,settle:true});
      if(sp.base)inc.push(['스폰서 계약',sp.base]); if(sp.ai)inc.push(['스폰서',sp.ai]); if(sp.main)inc.push(['메인 스폰서',sp.main]); { const b=(sp.bonus||0)+(sp.aiBonus||0); if(b)inc.push(['스폰서 성과 보너스',b]); }
      if(S0&&!me)for(const k of Object.keys(S0.c||{}))if(S0.c[k].until<=y)delete S0.c[k]; } /* 단장이 떠난 구단: 끝난 계약은 지워 다음 해부터 AI 기본 후원으로(검수 11-06) */ 
    if(share[t.id])inc.push(['포스트시즌 배당금',share[t.id]]);
    if(champBonus)inc.push(['모기업 우승 보너스',champBonus]);
    const scoutCost=t.id===ME()?Math.round(scoutSpent())+600:(G.lgStaff&&G.lgStaff[t.id]?stAiPay(G.lgStaff[t.id])+600:1500); /* AI도 실제 고용한 스태프 연봉만큼. 야인 기간 전 소속 구단은 후임이 이어받은 명단으로(검수 11-09h) */
    const gmS=gmSeasonAIPay(t.id,y); /* 다른 구단 단장 연봉: 운영비 안에서 따로 적는다(총액은 그대로) */
    const exp=[['국내 선수 연봉',ci.all],['외국인 선수 연봉',G.sea.fspend[t.id]||0],['구단 운영비',Math.round((t.indie?19000:24000)*EI)-gmS],...(gmS?[['단장 연봉',gmS]]:[]),['스카우트 운영',scoutCost],['마케팅',mkt]];
    if(tax)exp.push(['경쟁균형세(야구발전기금)',tax]);
    if(t.faBDue>0){ exp.push(['FA·다년 계약금',Math.round(t.faBDue)]); } /* AI 시절에 맺은 계약금은 그 사이 우리 구단이 됐어도 낸다 */ if(t.faBDue)delete t.faBDue; if(t.optDue>0)exp.push(['계약 옵션 지급(수상)',Math.round(t.optDue)]); if(t.optDue)delete t.optDue; /* 지난 결산 뒤 시상식에서 달성한 골든글러브 옵션(61 optAward) */
    { const bn=G.sea.bonus&&G.sea.bonus[t.id]; if(bn)exp.push(['신인 계약금',bn]); }
    { const due=newStadDue(t.id); if(due){ exp.push(['신구장 분담금',due]); if(!t.indie)inc.push(['모기업 신구장 출자(분담금의 70%)',Math.round(due*.7)]); /* 독립구단은 모기업 출자 없음 */ { const N=newStadAcct(t.id); N.paid=(N.paid||0)+due; if(N===stadOf(t.id).debt&&N.paid>=N.cost)delete stadOf(t.id).debt; } } }
    { const up=SPj.up; if(up>0)exp.push(['구장 시설 유지비',up]); } /* 경기별 집계(검수 11-07) */
    if(t.id!==ME()){ const fu=aiFacUpExtra(t); if(fu>0)exp.push(['훈련 시설 유지비(증설분)',fu]); } /* 부상 방지·병원·보조 코치·응원단은 아래에서 AI가 맡은 날수만큼(aiOpsDue) */
    if(flo)exp.push(['하한 미달 발전기금',flo]);
    if(t.id===ME()){ const gs=myCPay(); if(gs>0)exp.push(['단장 연봉',gs]); const gb=myCBonus(ps,order); if(gb>0)exp.push(['단장 성과급',gb]); }
    if(WORLD_BUILD<=0){const gb=aiPersonalSettle(t.id,y,ps,order);if(gb>0){const r=exp.find(x=>x[0]==='단장 성과급');if(r)r[1]+=gb;else exp.push(['단장 성과급',gb]);}} /* review11 12-12: also the AI predecessor of a club the user took after the season */
    if(t.id===G.user&&G.unemp){ G.spEp=(G.spEp||0)+1; G.spend={mgr:0,coach:0,med:0,hosp:0,dev:0,intl:0,fac:0,etc:0,scout:0}; } /* 야인 기간: 전 소속 구단은 AI 구단처럼 운영비 안에서 스태프·감독 비용을 처리한다(따로 더 내지 않는다) */
    if(t.id!==G.user){ const o=optSettle(t.id)+((G.sea.optPd||{})[t.id]||0); if(o>0)exp.push(['계약 옵션 지급',o]); } /* AI도 달성한 옵션을 낸다 */
    if(t.id===G.user){ const S=G.spend; [['감독 연봉',S.mgr],['코치진 연봉',S.coach||0],['부상 방지 프로그램',S.med],['병원 제휴',S.hosp],['해외 연수',S.dev],['해외 스카우트망',scNetSeasonCost(t.id,y)??S.intl??0],['전력분석원 연봉',S.data||0],['프런트 부서 연봉',S.front||0],['훈련 시설 유지비',S.fac||0],['단장 결정 지출',S.etc||0],['팬 마케팅·구단 이벤트',S.fan||0],['FA 보상금·양도금',S.comp||0],['방출 정산금',S.rel||0],['FA·다년 계약금',S.faB||0],['계약 옵션 지급',optSettle(t.id)+((G.sea.optPd||{})[t.id]||0)]].forEach(x=>{ if(x[1]>0||x[0]==='팬 마케팅·구단 이벤트'&&x[1]<0)exp.push([x[0],Math.round(x[1])]); }); if(S.compIn>0)inc.push(['보상금·양도금 수령',Math.round(S.compIn)]); if(S.coachCompIn>0)inc.push(['코치 보상금',Math.round(S.coachCompIn)]); if(S.tradeIn>0)inc.push(['트레이드 현금 수령',Math.round(S.tradeIn)]); { for(const r of fanInRows(S))if(r[1]>0)inc.push(r); } /* 콜라보·레트로 유니폼은 상품 판매(검수 11-17 #294) */ if(S.postIn>0)inc.push(['포스팅 수입',Math.round(S.postIn)]); if(S.devRef>0)inc.push(['연수비 환급',Math.round(S.devRef)]); G.spEp=(G.spEp||0)+1; G.spend={mgr:0,coach:0,med:0,hosp:0,dev:0,intl:0,fac:0,etc:0,scout:0}; }
    const scDom=scNetSeasonCost(t.id,y,true), scIntl=scNetSeasonCost(t.id,y);
    if(scDom>0)exp.push(['국내 스카우트망',scDom]);
    if(t.id!==G.user&&scIntl>0)exp.push(['해외 스카우트망',scIntl]);
    try{ promoSettle(t.id,inc,exp); }catch(e){} /* 프로모션 데이 장부(38_promotions, 모든 구단 같은 식) */
    try{ for(const [l,v] of aiOpsDue(t,y)){ const r=exp.find(x=>x[0]===l); if(r)r[1]+=v; else exp.push([l,v]); } }catch(e){} /* 그해 AI가 맡은 기간의 운영 비용(99_ai_parity): 지금 우리 구단이어도 부임 전 몫은 이 구단이 낸다 */
    if(HO){ const add=(A,o)=>{ for(const [l,v] of Object.entries(o)){ const r=A.find(x=>x[0]===l); if(r)r[1]+=v; else A.push([l,v]); } }; add(inc,HO.inc); add(exp,HO.exp); }
    const LD=loanDue(t.id,y,G.day); if(LD.int>0)exp.push(['대출 이자',LD.int]); /* loans (19b): interest is an expense the parent may cover; principal below */
    const gap=sum(exp.map(x=>x[1]))-sum(inc.map(x=>x[1]))+capital;
    let support=0; const supCap=supportCap(t);
    /* 구단 보유 현금이 30억을 넘으면 적자의 일부(초과분의 절반까지)를 먼저 자체 자금으로 메운다.
       아직 쓰지 않은 우승 포상 FA 특별 자금(champFundEarmark)은 영입용으로 묶인 돈이라 보유 현금에서 뺀다(유보금 회수 기준과 같게, 11-20) */
    const ear=champFundEarmark(t.id), cash0=t.cash;
    const selfC=finSelfCover(gap,t.cash,ear);
    if(!t.indie&&gap-selfC>0){ support=dis?gap-selfC:Math.min(gap-selfC,supCap); inc.push(['모기업 지원(적자 보전)',support]); }
    if(selfC>0)fins_self[t.id]=Math.round(selfC);
    /* Deficit support pays this year's operating loss. Debt recovery also reduces prior negative cash.
       Every club uses the same recovery formula; founding-world eligibility stays unchanged. */
    const relief=financeDebtRelief(t,y,t.cash,sum(inc.map(x=>x[1]))-sum(exp.map(x=>x[1])),support,supCap,capital);
    if(relief>0){inc.push([t.indie?'투자사 증자(부채 정리)':'모기업 지원(부채 정리)',relief]);support+=t.indie?0:relief;}
    // Credit the newly eligible user relief after the existing neglect draw, preserving its legacy call condition.
    const deferredRelief=!(WORLD_BUILD>0)&&t.id===ME()?relief:0;
    /* 흑자 조정(사용자 11-12, 실제 KBO: 구단 자체 수익이 늘면 모기업 광고·지원금을 줄인다. 2024년 9개 모기업 구단 지원금 2,312억→2,215억, 자체 매출 3,835억→4,610억).
       시즌 흑자가 나면 모기업이 그만큼 광고·후원을 덜 집행한다(수익 우선 60%·홍보 50%·성적 우선 40%). 독립구단은 흑자 조정 대신 아래 투자사 배당 하나만(12-04 indieDivCalc).
       예전에는 흑자가 모두 구단 현금으로 쌓여 수십 년 플레이에서 한 해 수백억 흑자·현금이 생겼다 */
    if(LD.rep>0)t.cash-=LD.rep; loanSettle(t,y,G.day,LD); /* principal leaves cash before the surplus return and reserve sweep (budget() endCash does the same) */
    const supB=supBoostCalc(t,y,inc,exp,capital,support); /* 재정 성과 증액: 흑자 반납 전 영업 흑자 기준(19_budget) */
    const returns=financeCashReturns(t.id,y,t.cash,sum(inc.map(x=>x[1]))-sum(exp.map(x=>x[1])),{relief,capital,ear,owner:ownerBasis.owner});
    if(returns.back>0){exp.push([t.indie?`투자사 배당(시즌 흑자의 ${Math.round(returns.rate*100)}%)`:`모기업 광고·후원 조정(흑자의 ${Math.round(returns.rateEff*100)}%)`,returns.back]);t._back=returns.back;}
    const net=sum(inc.map(x=>x[1]))-sum(exp.map(x=>x[1]));
    t.cash+=net-deferredRelief;
    postFundRoll(t,y); if(t.postIn)delete t.postIn; if(supB>0){ t.supBoost={y:y+1,amt:supB}; if(t.id===G.user&&!G.unemp)mail('구단주실',`${y+1}시즌 모기업 지원 한도 ${money(supB)} 증액`,`${y}시즌 구단이 영업 흑자를 냈습니다. 모기업은 "재정을 잘 꾸렸으니 투자하라"며 ${y+1}시즌 지원 한도를 흑자의 30%인 ${money(supB)} 늘립니다(상한 ${money(Math.round(SUPB_CAP*ecoIdx(y+1)))}). 구장·마케팅·선수 투자에 쓸 수 있습니다. 쓰지 않고 현금을 쌓아 두면 지원 축소가 걸립니다.`,{kind:'구단주'}); } else if(t.supBoost&&t.supBoost.y<=y)delete t.supBoost;
    /* 독립구단 투자사 배당(12-04): 결산 뒤 현금에서 다음 시즌 운영 준비금을 남기고 넘는 몫의 일부, 올해 영업 이익 한도(indieDivCalc, 19_budget) */
    const div=returns.div;if(div>0){t.cash-=div;if(t.id!==ME())wire('구단',`${tfull(t)} 투자사, 배당 ${money(div)} 회수`,{tid:t.id});}
    /* 유보금 상한(11-12, 재정 시뮬 11-13에 60억·60%로 조임: 잘 굴러가는 구단은 해마다 60~90억이 남아 100억 넘는 현금을 늘 들고 있었다): 모기업 구단도 현금이 60억(경제 지수 반영)을 넘으면 넘은 돈의 60%를 모기업이 회수한다(실제 구단은 수백억을 쌓아 두지 않는다) */
    const sweep=returns.sweep;if(sweep>0){const T=Math.round(RES_CAP*EI)+ear+(returns.postEar||0)+capital;t.cash-=sweep;if(t.id===ME()&&!G.unemp)mail('구단주실',`모기업, 구단 유보금 ${money(sweep)} 회수`,`구단 보유 현금이 ${money(t.cash+sweep)}으로 유보금 상한 ${money(T)}을(를) 넘었습니다. 모기업이 넘은 돈의 ${Math.round(RES_RATE*100)}%(상한의 두 배를 넘은 몫은 ${Math.round((RES_RATE+RES_HI_R)*100)}%), ${money(sweep)}를 회수했습니다. 남은 현금은 ${money(t.cash)}입니다.\n\n${FIN_RET_NOTE}`,{kind:'구단주'});}
    /* 모기업 지원 조정: 구단에 쓰지 않은 돈이 쌓여 있으면, 다음 시즌 모기업 지원 한도를 그만큼 줄인다(돈을 가져가지는 않는다).
       50억(경제 지수 반영)을 넘는 부분의 35~60%, 수익형 구단주가 가장 많이 줄인다. 쌓인 돈은 구단이 그대로 쓸 수 있다 */
    let cut0=t.supCut&&t.supCut.y===y?t.supCut.amt:0, cutN=null;
    if(!t.indie){ t.supCut=null; const C=finSupCutCalc(t,y,t.cash,ear,fins_self[t.id]||0); if(C.amt>0){ const cut=C.amt; t.supCut={y:y+1,amt:cut}; cutN=C;
      if(t.id===ME())mail('구단주실',`다음 시즌 모기업 지원 한도 ${money(cut)} 축소`,`구단 보유 현금이 ${money(t.cash)}${C.ear>0?`(아직 쓰지 않은 우승 포상 FA 특별 자금 ${money(C.ear)}은 빼고 ${money(t.cash-C.ear)})`:''}으로 ${money(C.th)}을(를) 넘었습니다. 모기업은 "구단에 쓰지 않은 돈이 있으니 그만큼 지원을 줄이겠다"며 ${y+1}시즌 지원 한도를 ${money(cut)} 줄입니다.${C.self>0?` 올해 구단 현금으로 적자 ${money(C.self)}을(를) 메운 만큼은 덜 줄였습니다.`:''} 돈을 가져가지는 않습니다. 쌓인 돈은 시설 투자나 선수 영입에 그대로 쓸 수 있습니다.`,{kind:'구단주'}); } else if(C.raw>0)cutN=C; }
    /* 시설 관리: 빚이 크면 유지·보수를 미뤄 시설 하나가 한 단계 낡는다(30%) */
    if(t.cash<-3000&&R()<.3){ if(t.cash+deferredRelief<-3000)try{ facNeglect(t); }catch(e){} }
    t.cash+=deferredRelief;
    const AL=aiLoanYear(t); /* AI: borrow only to lift deep negative cash, prepay when flush (19b). After the R() above so its condition is unchanged */
    t.pop=clamp(1+(t.pop-1)*.85+(wp-.5)*.5+(mkt-2000)/45000+(ps.champ===t.id?.06:0)+(G.mgr[t.id]&&G.mgr[t.id].fame>=70?.03:0)+localStarPop(t.id),.7,1.45);
    try{ b3Settle(t,y,b3s); }catch(e){} /* 19d: unused 운영비 carries to next year's 영입 예산, overspends are cut from next year and cost trust */
    fins[t.id]={att,inc,exp,net,cash:t.cash,cash0,ear,loanInt:LD.int,loanRep:LD.rep,...(AL.take?{loanNew:AL.take}:{}),...(AL.pre?{loanPre:AL.pre}:{}),debt:loanDebt(t.id),ownRev:Math.round(sum(inc.filter(x=>finCatI(x[0])!=='par').map(x=>x[1]))),stShare:Math.round(finTicketShare(t.id)*1000)/1000,merch:AM.M,...(supB>0?{supB}:{}),tax,support,supCap,supCut:cut0,selfC:fins_self[t.id]||0,div,...(returns.divI?{divI:returns.divI}:{}),sweep,back:t._back||0,capital,...(()=>{ const CF=champFundAll().find(F=>(F.tid??G.user)===t.id&&F.y===y); return CF?{champF:{amt:CF.amt||0,open:!CF.used&&!CF.done,half:CF.assessed??Math.round((CF.amt||0)/2)}}:{}; })(),...(cutN?{cutN:{amt:cutN.amt,raw:cutN.raw,self:cutN.self,th:cutN.th,basis:cutN.basis}}:{}),...ownerBasis}; delete t._back;
  }
  if(G.hoL)for(const k of Object.keys(G.hoL))if(+k.split(':')[0]<=y)delete G.hoL[k];
  const u=team(G.user),lateGM=gmJoinedAfterSeason(G.user,y); const uo=order.find(x=>x.tid===G.user); const wp=uo.w/Math.max(1,uo.w+uo.l);
  const made=[ps.champ,ps.runner,ps.poLose,ps.spoLose,ps.wcLose,...(ps.cs2Lose||[]),...(ps.cs1Lose||[])].includes(G.user);
  const psPart=ps.champ===G.user?10:ps.runner===G.user?6:ps.poLose===G.user||(ps.cs2Lose||[]).includes(G.user)?4:made?2:-1;
  const w=OWNER[(G.goals&&G.goals.y===y&&G.goals.owner)||u.owner].w; const fin=fins[G.user];
  const finScore=clamp((fin.net+(fin.back||0)-(fin.capital||0))/2500,-8,5) /* 출자는 영업 성과가 아니며, 흑자 조정·배당은 평가에서 돌려 더한다. */-(fin.supCap?(fin.support/fin.supCap-.5)*4:0);
  /* 공개된 순위 목표를 달성했으면 기대 승률 대비 평가로 깎지 않는다. 창단 첫해는 폭을 줄인다 */
  const rkNow=rankOf(G.user); /* 목표 화면(goalStatus)과 같은 순위 함수(검수 11-09zzd) */ let perf=(wp-u.expW)*150*w[0]; if(G.goals&&G.goals.y===y&&rkNow<=G.goals.rank)perf=Math.max(perf,0); if(G.startY===y)perf=clamp(perf,-3,6);
  const ex=expYr(G.user,y); if(ex)perf=clamp(perf,-2,6); /* 창단 유예(89_league_expansion): 성적 감점은 작게, 가을야구 못 간 감점은 없다 */
  const why=[['성적(기대 승률 대비)',perf],['포스트시즌',(ex?Math.max(0,psPart):psPart)*w[1]],['수지(순이익·모기업 지원)',finScore*w[2]],['인기 변화',(u.pop-prePop[G.user])*40*w[3]]];
  let delta=sum(why.map(x=>x[1]));
  if(u.cash<0){ delta-=5; why.push(['자금 마이너스',-5]); }
  { const pen=loanTrustPen(fin.debt||0,fin.ownRev||0); if(pen){ delta+=pen; why.push(['부채 부담(대출 잔액)',pen]); } } { const L=b3TrustLine(G.user,y); if(L){ delta+=L[1]; why.push(L); } } /* same rule for AI owners (57_club_econ aiOwnerYear) */
  { const pen=capOverOwner(u,y); if(pen){ delta+=pen; why.push([`샐러리캡 초과(${Math.round(capInfo(G.user).over/capInfo(G.user).cap*100)}%)`,pen]); } }
  const evaluation=ownerSeasonSettle(u,y,rkNow,fin,fanSeason?.[G.user]);
  if(ownerRealOn())for(const t of G.teams){
    if(t!==u)ownerSeasonSettle(t,y,rankOf(t.id),fins[t.id],fanSeason?.[t.id]);
  } // Save every club’s result before the winter contract review can begin.
  const gy=lateGM?{d:0,lines:['시즌 종료 뒤 부임해 당해 평가는 전임 단장에게 귀속됩니다.']}:evaluation?{d:evaluation.delta,lines:[`시즌 목표 4개 중 ${evaluation.met}개 달성`,...(evaluation.bonus?[`다음 시즌 영입 예산 ${money(evaluation.bonus)} 포상`]:[])]}:goalYearEnd(rkNow,fin); delta+=gy.d; why.push(['구단주 시즌 목표',gy.d]); if(!G.unemp&&!lateGM)try{ const op=opPromSettle(G.user,y,rkNow); if(op){ delta+=op; why.push(['다시 설득하며 한 성적 약속',op]); } }catch(e){} /* 94_owner_push */ const pz=(G.pr?(G.pr.press-50)/10:0); delta+=pz; why.push(['언론 논조',pz]);
  if(ex&&delta<-5){ const cap=-5-(u.cash<0?5:0); if(delta<cap){ why.push([`창단 ${ex}년차 유예(감점 한도)`,cap-delta]); delta=cap; } } /* 유예 중 결산 감점은 -5까지(자금 마이너스면 -10까지) */
  if(lateGM){delta=0;why.splice(0,why.length,['시즌 종료 뒤 부임(당해 평가 제외)',0]);}delta=Math.round(HARD()&&delta<0?delta*1.3:SOFT()&&delta<0?delta*.8:delta); if(delta>0){ const adj=Math.round(delta*trustResDim(u.trust))-delta; if(adj){ why.push(['신뢰가 높을수록 더 오르기 어려움',adj]); delta+=adj; } } const legacyDelta=evaluation?ownerGoalTrust(delta):delta;
  if(evaluation&&!lateGM){
    const rated=ownerSeasonDelta(evaluation,delta,ownerTitleSeason(evaluation,G.user,ps.champ));
    if(rated!==delta)why.push(['시즌 목표에 따른 결산 조정',rated-delta]);
    delta=rated;
    if(evaluation.v===2&&ex&&delta<-5){
      const protectedDelta=Math.max(delta,-5-(u.cash<0?5:0));
      if(protectedDelta!==delta)why.push([`창단 ${ex}년차 유예(감점 한도)`,protectedDelta-delta]);
      delta=protectedDelta;
    }
  } const before=u.trust; u.trust=clamp(u.trust+delta,0,100);
  let scnX=null; if(G.scn&&!G.unemp&&!lateGM)try{ scnX=scnSettle(y,rkNow,ps,fin,uo); if(scnX){ if(scnX.d){ u.trust=clamp(u.trust+scnX.d,0,100); why.push(scnX.line); delta=u.trust-before; } if(scnX.patient&&u.trust<15&&before>=15){ why.push(['재건 기간 구단주 인내',15-u.trust]); u.trust=15; delta=u.trust-before; } } }catch(e){ console.error(e); } /* scenarios 12-12 (28c_scenarios): only a scenario game has G.scn */
  const grace=ex&&!expFinDisaster(G.user); { const fl=Math.min(ownerFireFloor(u,y)+3,before); if(grace&&u.trust<fl){ why.push([`창단 ${ex}년차 유예(성적 경질 없음)`,fl-u.trust]); u.trust=fl; delta=u.trust-before; } } /* 유예 중에는 경질선 위에서 멈춘다. 재정 사고(현금 -80억 아래)는 예외 */
  const notes=[];
  for(const tr of G.trades.filter(x=>x.y===y&&!x.revealed)){ tr.revealed=true; if(tr.diff>7&&(tr.me??G.user)===ME()){ /* 전 구단에서 한 거래는 지금 구단 관계·결산에 넣지 않는다(검수 11-09h) */ const t=team(tr.with); t.rel=clamp(t.rel-6,0,100); notes.push(`${tname(tr.with)} 단장이 지난 트레이드에서 손해를 봤다고 판단해 관계가 나빠졌습니다.`);} }
  for(const tr of G.trades.filter(x=>x.y===y-1&&!x.re)){ try{ if(tradeReeval(tr,y))tradeReevalNews(tr); }catch(e){} } /* 1년 뒤 트레이드 재평가(카페 11-28) */
  const lines=[]; for(const p of Object.values(G.players)){ const h=seasonTotal(p,y,'1군'); if(h)lines.push({p,h}); }
  for(const id in (G.arch||{})){ if(G.players[id])continue; const a=G.arch[id]; try{ const h=a&&archSeason(a,y); if(h&&(h.pa||h.outs))lines.push({p:{id:+id,name:a.name,isP:a.isP,pos:a.pos,arch:a,r:a.r||{}},h}); }catch(e){} } /* 시즌 중 리그를 떠난 선수도 결산 1위에(공식 타이틀과 같게, 검수 11-08) */
  if(!WORLD_BUILD)for(const {p,h} of awTwSides(y).values())lines.push({p,h});
  const war=x=>!WORLD_BUILD&&twOther(twReal(x.p))?playerSeasonWar(x.p,y):warOf(x.h,x.p);
  const bats=lines.filter(x=>!x.p.isP), pits=lines.filter(x=>x.p.isP);
  const top=(arr,f,flt,asc)=>arr.filter(flt).sort((a,b)=>asc?f(a)-f(b):f(b)-f(a))[0];
  const leaders=[
    ['타자 WAR',top(bats,war,()=>true),x=>war(x).toFixed(1)],
    ['OPS',top(bats,x=>bRate(x.h).ops,x=>qualPA(x.p,x.h,y)),x=>fmt3(bRate(x.h).ops)],
    ['타율',top(bats,x=>bRate(x.h).avg,x=>qualPA(x.p,x.h,y)),x=>fmt3(bRate(x.h).avg)],
    ['홈런',top(bats,x=>x.h.hr,()=>true),x=>x.h.hr+'개'],
    ['타점',top(bats,x=>x.h.rbi,()=>true),x=>x.h.rbi+'개'],
    ['도루',top(bats,x=>x.h.sb,()=>true),x=>x.h.sb+'개'],
    ['투수 WAR',top(pits,war,()=>true),x=>war(x).toFixed(1)],
    ['평균자책점',top(pits,x=>pRate(x.h).era,x=>qualIP(x.p,x.h,y),true),x=>pRate(x.h).era.toFixed(2)],
    ['다승',top(pits,x=>x.h.w,()=>true),x=>x.h.w+'승'],
    ['탈삼진',top(pits,x=>x.h.so,()=>true),x=>x.h.so+'개'],
    ['세이브',top(pits,x=>x.h.sv,()=>true),x=>x.h.sv+'개'],
    ['홀드',top(pits,x=>x.h.hld,()=>true),x=>x.h.hld+'개'],
  ].filter(l=>l[1]).map(l=>({k:l[0],id:l[1].p.id,v:l[2](l[1]),nm:l[1].p.name,t:l[1].h.t??l[1].p.team}));
  const rank=order.findIndex(o=>o.tid===G.user)+1;
  for(const [i,o] of order.entries()){const tid=o.tid,H=typeof clubChron==='function'?clubChron(tid):(G.chron||[]);if(H.some(x=>x.tid===tid&&x.y===y&&x.k==='season'))continue;const psr=ps.champ===tid?' · 한국시리즈 우승':ps.runner===tid?' · 한국시리즈 준우승':ps.poLose===tid?' · 플레이오프 진출':ps.spoLose===tid?' · 준플레이오프 진출':ps.wcLose===tid?' · 와일드카드 진출':(ps.cs2Lose||[]).includes(tid)?' · 클라이맥스 최종 진출':(ps.cs1Lose||[]).includes(tid)?' · 클라이맥스 진출':'';const fr=kboFinalRank({order,champ:ps.champ,runner:ps.runner},tid); /* KBO 최종 순위: 한국시리즈 우승 1위·준우승 2위(카페 11-21) */ chron('season',`${o.w}승 ${o.l}패${o.t?` ${o.t}무`:''} ${fr&&fr!==i+1?`정규시즌 ${i+1}위${psr} · 최종 ${fr}위`:`${i+1}위${psr}`}`,null,tid);}
  try{ if(!G.unemp&&typeof teleEv==='function')teleEv('season_end',{rank,champ:ps.champ===G.user?1:0,ps:P.seeds&&P.seeds.includes(G.user)?1:0,trust:team(G.user).trust}); }catch(e){}
  try{ franchiseCheck(); }catch(e){}
  try{ if(!G.unemp)seasonReview(y); }catch(e){}
  storySeason(y); const awards=seasonAwards(y,order,ps); try{ seasonTitles(y); }catch(e){} try{ featSeason(y); mgrEyeReport(); }catch(e){} try{ ivPromCheck('season'); }catch(e){}
  staffCareerSave(y);
  G.history.push({y,d:G.day,...(fanSeason?{fanSeason}:{}),fins:JSON.parse(JSON.stringify(fins)),order,champ:ps.champ,runner:ps.runner,ps:psArchiveSnapshot(P,y),user:{w:uo.w,l:uo.l,t:uo.t,rank,net:fin.net,trust:u.trust}});
  try{ histSnapSeason(G.history[G.history.length-1]); }catch(e){} /* 우승팀 명단·감독 시즌 기록(OOTP 참고) */
  try{ cupAlbumAuto(y,rank,ps.champ===G.user,uo); }catch(e){} /* 출전 로스터 앨범(유저 대회, 99_cup) */
  for(const t of G.teams){const f=fins[t.id];if(f)chron('finance',`${y} 결산 · 수입 ${money(sum(f.inc.map(x=>x[1])))} · 지출 ${money(sum(f.exp.map(x=>x[1])))} · 손익 ${money(f.net)} · 기말 현금 ${money(f.cash)}`,null,t.id,{source:'finance:'+y});}
  { const S=G.sea, r=S.rec[G.user], mk=S.mark||{w:0,l:0,t:0}; if(r&&r.w+r.l+(r.t||0)>mk.w+mk.l+(mk.t||0)){ S.months.push({m:dobj(G.cal.end).m+'월',w:r.w-mk.w,l:r.l-mk.l,t:(r.t||0)-(mk.t||0)}); S.mark={w:r.w,l:r.l,t:r.t}; } } /* 마지막 달(9·10월) 잔여 경기도 결산에 넣는다 */
  try{ tsArchive(y); }catch(e){}
  G.last={y,d:G.day,tid:G.user /* 이 결산의 우리 구단: 결산 뒤 이직해도 결산 화면은 이 구단 기준(검수 11-09h) */,order,ps,fins,trust:{before,after:u.trust,delta},notes,leaders,gate,pool,months:G.sea.months,goals:gy.lines,awards,pr:G.pr?{fan:Math.round(G.pr.fan),press:Math.round(G.pr.press)}:null};
  try{ sponV2Season(y); }catch(e){} /* sponsor v2: armed after the first real settlement, AI sponsor books rolled for next season (49b) */
  try{ if(merchOn()&&G.user!=null)G.last.mch=merchRank(G.user,y,10); }catch(e){} /* 유니폼 판매 순위 (19c) */
  if(lateGM)G.last.rep=0;else if(!G.unemp)try{ G.last.rep=repSeason(y,rank,ps.champ===G.user,ps.runner===G.user,delta); }catch(e){}
  if(!G.unemp)try{ myCRecord(y,rank,ps,uo); }catch(e){}
  teamMeetingReview(y,order);
  if(!lateGM)try{ ownerTrustWatch(); }catch(e){}
  if(scnX&&scnX.fail){ why.push(scnX.line); withRng(rngHash('scnFire',y,G.user),()=>firedFlow(y,scnX.msg)); }
  else if(u.trust<ownerFireFloor(u,y)&&!G.unemp&&!grace&&!lateGM){
    const message=`구단주 신뢰가 ${u.trust}까지 떨어져 ${y}시즌을 끝으로 경질되었습니다.`;
    if(evaluation?.v===2&&before+legacyDelta>=12)withRng(rngHash('owner-rating-fire',y,u.id),()=>firedFlow(y,message));
    else firedFlow(y,message);
  }
  else if(!G.unemp&&!lateGM)try{ myCSeasonEnd(y,ps,evaluation); }catch(e){} /* 계약 마지막 해: 재계약 제안 또는 결별, 다른 구단 제의 */
  const sm=stop('결산',`${y}시즌 결산이 나왔습니다. ${uo.w}승 ${uo.l}패 ${rank}위, 구단주 신뢰 ${before}→${u.trust}. 신뢰 변화 내역: ${why.filter(x=>Math.abs(x[1])>=.5).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).map(x=>`${x[0]} ${x[1]>0?'+':''}${Math.round(x[1])}`).join(', ')||'변화 없음'}.${(()=>{ const f=fins&&fins[G.user]; return f&&(f.back>0||f.sweep>0)?` 흑자 조정 ${money(f.back||0)}·유보금 회수 ${money(f.sweep||0)}: ${FIN_RET_NOTE}`:''; })()}`);
  try{ ciPendApply(); }catch(e){ console.error(e); } /* 시즌 중 정한 이름 변경·연고 이전은 결산 뒤에(87_club_identity, 검수 11-17 #202) */
  traitWinter(y);
  clubRescue(y); /* 전임 구단주의 시즌 결산·평가를 마친 뒤 새 사건을 판정한다. */
}


/* 시즌 팀 기록 보관: 은퇴·해외 진출로 선수 기록이 지워지고 경기 기록도 새 시즌에 비워지므로, 시즌이 끝날 때 구단별 합계를 남긴다 */
function tsArchive(y){ const T=G.teams.map(t=>({b:Object.assign({},ZB),p:Object.assign({},ZP)}));
  for(const p of Object.values(G.players)) for(const h of p.hist){ if(h.src==='import'||h.y!==y||h.lvl!=='1군'||h.t==null||!T[h.t])continue; const X=p.isP?T[h.t].p:T[h.t].b; for(const k in X)X[k]+=h[k]||0; }
  { const A=G.arch||{}; for(const id in A){ if(G.players[id])continue; const a=A[id]; for(const r of a.rows||[]){ if(r.y!==y||r.t==null||!T[r.t])continue; const X=a.isP?T[r.t].p:T[r.t].b; for(const k in X)X[k]+=r[k]||0; } } } /* 리그를 떠난 선수의 보관 기록도 그 구단 합계에 넣는다 */
  for(const k in (G.archRest||{})){ const r=G.archRest[k]; if(r.y!==y||!T[r.t])continue; const X=r.isP?T[r.t].p:T[r.t].b; for(const x in X)X[x]+=r[x]||0; } /* 보관 한도로 합쳐 둔 몫도(검수 11-09zz) */
  { const add=(isP,h)=>{ if(h.y!==y||h.lvl!=null&&h.lvl!=='1군'||h.y2||h.t==null||!T[h.t])return; const X=isP?T[h.t].p:T[h.t].b; for(const k in X)X[k]+=h[k]||0; }; for(const p of Object.values(G.players))if(p.tw&&Array.isArray(p.tw.hist))for(const h of p.tw.hist)add(!p.isP,h); const A=G.arch||{}; for(const id in A){ const w=!G.players[id]&&A[id]&&A[id].tw; if(w)for(const r of w.rows||[])add(!!w.isP,r); } } /* review 13 (12-02, #47): two-way other-side rows */
  const tl=(G.sea&&G.sea.tl)||[]; T.forEach((x,i)=>{ const L=tl[i]||[]; x.rs=sum(L.map(z=>z[1])); x.ra=sum(L.map(z=>z[2])); x.g=L.length; });
  G.tsArch=G.tsArch||{}; G.tsArch[y]=T; }
/* ===== 구단 소유권: 매각·인수·승계. 사용자와 AI는 같은 조건 =====
   회사 상태는 게임 내부의 가상 지표다. 현금 부족을 곧바로 부도로 처리하지 않는다.
   판정은 결산 뒤 연 1회, 협상은 날짜를 두고 진행한다. 조회 함수는 상태/RNG를 바꾸지 않는다. */
const OWN_STAGE={stable:'안정 운영',succession:'구단주 승계 준비',acquisition:'구단 인수 협상',watch:'모기업 지원 재검토',restructure:'구단 매각 추진',negotiation:'인수 후보 협상',league:'리그 임시 지원 · 매각 계속'};
/* 독립구단(투자사 운영, 모기업 지원 0%)은 모기업이 없다: 재정 위기 단계 이름·설명을 투자사 기준으로(검수 11-17 #176) */
const OWN_STAGE_INV={watch:'투자사 운영 재검토',restructure:'투자사 지분 매각 추진'};
const OWN_TXT_INV={watch:'투자사가 투자 회수와 구단 운영 방안을 재검토합니다. 계약을 유지하며 보유 지분 매각 가능성을 검토합니다.',restructure:'투자사가 보유 지분 매각(구단 매각)을 공식 추진합니다. 인수 후보 접촉과 재무 실사를 시작하며 기존 계약은 유지합니다.'};
const OWN_TXT_CORP={watch:'모기업이 사업 구조와 구단 지원을 재검토합니다. 계약을 유지하며 매각 가능성을 검토합니다.',restructure:'모기업이 구단 매각을 공식 추진합니다. 인수 후보 접촉과 재무 실사를 시작하며 기존 계약은 유지합니다.'};
const ownInv=t=>!!(t&&t.indie);
function ownStageL(key,t){ return (ownInv(t)&&OWN_STAGE_INV[key])||OWN_STAGE[key]; }
function ownCrisisTxt(stage,t){ return (ownInv(t)?OWN_TXT_INV:OWN_TXT_CORP)[stage]; }
/* 옛 저장 수리(불러오기, 여러 번 해도 같다): 독립구단에 남은 모기업 매각 문구를 투자사 문구로 */
function ownershipIndieFix(){ const O=G.ownership; if(!O||!O.clubs)return 0; let n=0; const swap=(x,k,a,b)=>{ if(x&&typeof x[k]==='string'&&x[k].includes(a)){ x[k]=x[k].split(a).join(b); n++; } };
  for(const t of G.teams||[]){ if(!ownInv(t))continue; const s=O.clubs[t.id]; if(!s)continue; const q=s.pending;
    if(q&&q.kind==='crisis'&&OWN_TXT_INV[q.stage]&&q.detail===OWN_TXT_CORP[q.stage]){ q.detail=OWN_TXT_INV[q.stage]; n++; }
    for(const x of s.history||[]){ for(const k of ['watch','restructure']){ swap(x,'text',OWN_TXT_CORP[k],OWN_TXT_INV[k]); if(x.kind===k||x.kind==='crisis'&&k==='watch')swap(x,'title',OWN_STAGE[k],OWN_STAGE_INV[k]); } swap(x,'title','모기업 지원 재개 · 매각 추진 종료','투자사 추가 출자 · 매각 추진 종료'); }
    for(const x of [...((G.clubHist||{})[t.id]||[]),...(G.chron||[]).filter(e=>e.tid===t.id)]){ if(!x||x.k!=='owner')continue; for(const k of ['watch','restructure']){ swap(x,'t',OWN_TXT_CORP[k],OWN_TXT_INV[k]); swap(x,'t',OWN_STAGE[k]+' · ',OWN_STAGE_INV[k]+' · '); } swap(x,'t','모기업 지원 재개 · 매각 추진 종료','투자사 추가 출자 · 매각 추진 종료'); } }
  return n; }
function ownershipParent(t,g=0){
  const A=['푸른길','은하마루','솔여울','해솔빛','온새미','별누리','늘가람','다온결','노을샘','아침숲'];
  const B=['산업','유통','기술','물류','금융','식품','통신','생활','에너지','건설'];
  const n=t.id+g*13,mode=t.indie?'investor':'corporate';
  return {id:'parent:'+t.id+':'+g,name:A[n%A.length]+(t.indie?' 투자':B[Math.floor(n/10)%B.length]),mode,since:G.year,health:65+Math.floor(u01('parent:'+t.id,'health')*20)};
}
function ownershipPreviewBoss(t){ const k=t.id,s='boss'+k+':'+(t.code||k)+(t.bseed?':'+t.bseed:'');return {own:{name:nameH(s+'o'),id:'own'+k},ceo:{name:nameH(s+'c'),id:'ceo'+k}}; }
function ownershipSupportPct(t,fy){const s=G.ownership&&G.ownership.clubs[t.id];if(t.indie)return 0;let pct=100,best=-Infinity;for(const x of s?s.support:[])if(x.fy<=fy&&x.fy>=best){best=x.fy;pct=x.pct;}return pct;}
function ownershipView(tid){
  const t=G.teams.find(x=>x.id===tid);if(!t)return null;
  const s=G.ownership&&G.ownership.clubs[tid],p=s?s.parent:ownershipParent(t),B=(G.boss&&G.boss[tid])||ownershipPreviewBoss(t),q=s&&s.pending;
  const fy=sponSeason(),future=s&&s.support.filter(x=>x.fy>fy).sort((a,b)=>a.fy-b.fy)[0];
  const history=s?s.history.map(x=>JSON.parse(JSON.stringify(x))):(G.rescues||[]).filter(x=>x.tid===tid).map((x,i)=>({id:'legacy-rescue:'+i,y:x.y,d:Number.isFinite(x.d)?x.d:null,kind:'legacy',title:x.k==='re'?'운영 법인 변경 기록':'구단 매각 기록',text:`${x.old||'전임'} → ${x.nw||'후임'} (과거 기록: 모기업·정확한 일자 정보 없음)`,from:x.old||'',to:x.nw||''}));
  const key=q?q.stage:'stable';return {parent:p.name,parentId:p.id,parentMode:p.mode,owner:B.own.name,ownerId:B.own.id,stageKey:key,stage:ownStageL(key,t),detail:q?q.detail:'유효 계약·구단 기록을 유지하며 운영합니다.',policy:(OWNER[t.owner]||{}).label||({win:'성적 우선',pr:'홍보 우선',profit:'재정 우선'}[t.owner]),supportPct:ownershipSupportPct(t,fy),nextSupportPct:future?future.pct:ownershipSupportPct(t,fy),effectiveYear:future?future.fy:fy,history};
}
function ownershipInit(){
  const O=G.ownership=G.ownership||{v:1,since:G.year,seq:0,clubs:{},capital:[]};
  for(const t of G.teams)if(!O.clubs[t.id]){
    const B=bossOf(t.id),old=ownershipView(t.id).history;
    for(const k of ['own','ceo']){B[k].ageY=G.year;B[k].bornY=G.year-B[k].age;}
    O.clubs[t.id]={parent:ownershipParent(t),generation:0,observedSince:G.year,ownerSince:G.year,debtYears:0,support:[],history:old,pending:null};
  }
  return O;
}
function ownershipSetSupport(tid,pct,fy){const s=G.ownership.clubs[tid],t=team(tid);pct=t.indie?0:pct;if(ownershipSupportPct(t,fy)===pct)return;const x=s.support.find(x=>x.fy===fy);if(x)x.pct=pct;else s.support.push({fy,pct});
  /* 지원 정책이 바뀌는 회계연도의 해당 구단 예산만 다시 확정한다. */
  if(G.bLocks&&G.bLocks[tid]&&G.bLocks[tid].fy===fy)delete G.bLocks[tid];if(G.bLock&&G.bLock.tid===tid&&G.bLock.fy===fy)delete G.bLock;
}
function ownershipFY(q){return Math.max(q.fy||0,sponSeason(),['season','post'].includes(period())?G.year+1:G.year);}
function ownershipSnapshot(tid){const t=team(tid),s=G.ownership.clubs[tid],B=bossOf(tid),fy=sponSeason(),next=s.support.filter(x=>x.fy>fy).sort((a,b)=>a.fy-b.fy)[0];return {parent:s.parent.name,parentId:s.parent.id,owner:B.own.name,ownerId:B.own.id,ceo:B.ceo.name,ceoId:B.ceo.id,policy:t.owner,stageKey:s.pending?s.pending.stage:'stable',supportPct:ownershipSupportPct(t,fy),nextSupportPct:next?next.pct:ownershipSupportPct(t,fy),effectiveYear:next?next.fy:fy,cash:t.cash};}
function ownershipRecord(tid,kind,title,text,from,to,capital){const O=G.ownership,s=O.clubs[tid],x={id:'ownership:'+(++O.seq),y:G.year,d:G.day,kind,title,text,from:JSON.parse(JSON.stringify(from||ownershipSnapshot(tid))),to:JSON.parse(JSON.stringify(to||ownershipSnapshot(tid)))};if(capital)x.capital=JSON.parse(JSON.stringify(capital));if(x.from.nextSupportPct!==x.to.nextSupportPct)x.text+=` ${x.to.effectiveYear} 회계연도 기본 지원 한도: ${x.from.nextSupportPct}% → ${x.to.nextSupportPct}%.`;s.history.push(x);chron('owner',title+' · '+x.text,null,tid,{source:x.id});wire('구단',tname(tid)+' · '+title,{tid});
  if(tid===G.user&&!G.unemp)mail('구단주실',title,x.text,{imp:true,kind:'구단주',acts:[{l:'구단 운영 현황',a:'go',v:'club:owner'}]});return x;
}
function ownershipCapital(tid,id,amount,source){const O=G.ownership;if(O.capital.some(x=>x.id===id))return null;const t=team(tid),before=t.cash,amt=Math.max(0,Math.round(amount));if(!amt)return null;
  t.cash+=amt;hoBook(tid,[[source+'(일회성 출자)',amt]],[]);const x={id,tid,y:G.year,d:G.day,fy:fyNow(),amount:amt,cashBefore:before,cashAfter:t.cash,source};O.capital.push(x);return x;
}
function ownershipReplace(tid,q,buyer){
  const O=G.ownership,s=O.clubs[tid],t=team(tid),from=ownershipSnapshot(tid),old=JSON.parse(JSON.stringify(bossOf(tid))),g=++s.generation,seed=q.seed+':'+g;
  const age=45+Math.floor(u01(seed,'own-age')*16),own={name:nameH(seed+'own'),id:'own'+tid+':'+g,age,ageY:G.year,bornY:G.year-age,rap:30};
  const ca=41+Math.floor(u01(seed,'ceo-age')*17),ceo=buyer&&!G.boss[tid].ceo.self?{name:nameH(seed+'ceo'),id:'ceo'+tid+':'+g,age:ca,ageY:G.year,bornY:G.year-ca,rap:30,car:'신임 운영 법인 대표'}:G.boss[tid].ceo;
  /* 이미 합의한 시즌 목표·평가 가중치는 전임 기준을 유지한다. */
  if(tid===G.user&&G.goals&&G.goals.y===G.year&&!G.goals.owner)G.goals.owner=t.owner;
  const savedGoals=G.clubT&&G.clubT[tid]&&G.clubT[tid].goals;if(savedGoals&&savedGoals.y===G.year&&!savedGoals.owner)savedGoals.owner=t.owner;
  if(!(G.last&&G.last.y>=G.year)&&!(t.finOwner&&t.finOwner.y===G.year))t.finOwner={y:G.year,...financeSeasonOwner(tid,G.year)}; /* 진행 중인 시즌의 약속은 인수 뒤에도 같은 기준으로 결산한다. */
  G.boss[tid]={own,ceo};if(buyer)s.parent={...ownershipParent(t,g),health:75,since:G.year};
  t.owner=['win','pr','profit'][Math.floor(seededRand(seed+':policy')()*3)];t.trust=60;s.ownerSince=G.year;
  if(typeof ownershipPeopleChanged==='function')ownershipPeopleChanged(tid,old,G.boss[tid],{ownerChanged:true,ceoChanged:buyer});
  const fy=ownershipFY(q),pct={win:110,pr:100,profit:90}[t.owner];ownershipSetSupport(tid,pct,fy);
  if(fy===G.year&&G.cal&&G.day<G.cal.open&&!(G.last&&G.last.y>=G.year))t.finOwner={y:G.year,owner:t.owner,ownerId:own.id,plan:planOf(t)};
  const capital=buyer?ownershipCapital(tid,q.id+':buyer',Math.max(1500*ecoIdx(),-t.cash+1500*ecoIdx()),'인수기업 운영자금'):null;
  s.lastEventY=G.year;s.pending=null;s.debtYears=0;t.debtY=0;
  const to=ownershipSnapshot(tid);
  ownershipRecord(tid,buyer?'acquired':'succeeded',buyer?'새 운영 주체의 구단 인수 완료':'신임 구단주 취임',`${buyer?from.parent+' → '+s.parent.name+' · ':''}${from.owner} → ${own.name}. ${fy}시즌부터 ${t.indie?'투자사 운영(모기업 지원 없음)':OWNER[t.owner].label+' · 기본 지원 한도 '+pct+'%'}. 기존 단장·감독·선수 계약, 연고·이름·상징과 모든 기록을 승계합니다.${capital?' 일회성 운영자금 '+money(capital.amount)+' 출자.':''}`,from,to,capital);
  if(buyer)try{ ciOnSale(tid); }catch(e){} /* 새 운영 주체의 이름 변경·연고 이전(87_club_identity) */
  if(buyer)(G.rescues=G.rescues||[]).push({y:G.year,d:G.day,tid,k:'sale',old:from.owner,nw:own.name,parentFrom:from.parent,parentTo:s.parent.name,capital:capital&&capital.amount});
}
function ownershipStart(tid,kind,opts={}){
  const O=ownershipInit(),s=O.clubs[tid],t=G.teams.find(t=>t.id===tid);if(!s||!t||!['succession','acquisition','crisis'].includes(kind)||Object.values(O.clubs).some(x=>x.pending))return false;
  if(G.year-O.since<(kind==='crisis'?8:kind==='acquisition'?5:0)||G.year-(s.lastEventY??-Infinity)<15)return false;
  const B=bossOf(tid),age=G.year-(B.own.bornY??G.year-B.own.age);
  if(kind==='succession'&&(age<72||G.year-s.ownerSince<8||G.year-(O.lastSuccessionY??-Infinity)<2))return false;
  if(kind==='acquisition'&&(s.parent.health<50||t.cash<-2000*ecoIdx()||G.year-s.parent.since<10||G.year-(O.lastAcquisitionY??-Infinity)<10||G.year-(O.lastMajorY??-Infinity)<4))return false;
  if(kind==='crisis'&&(!(s.parent.health<=60||s.debtYears>=2)||G.year-(O.lastCrisisY??-Infinity)<20||G.year-(O.lastMajorY??-Infinity)<4))return false;
  const from=ownershipSnapshot(tid);
  const seed=opts.seed||('ownership:'+tid+':'+G.year+':'+G.day+':'+O.seq),v=seededRand(seed+':resolution')();
  const q={id:'episode:'+(++O.seq),kind,seed,stage:kind==='crisis'?'watch':kind,started:G.day,nextD:G.day+(kind==='succession'?14:kind==='acquisition'?35:21),fy:Math.max(G.year+1,sponSeason()),outcome:opts.outcome|| (v<.65?'sale':v<.9?'recovery':'league')};
  q.detail=kind==='crisis'?ownCrisisTxt('watch',t):kind==='acquisition'?'새 투자 주체와 실사·기존 계약 승계 조건을 협상합니다.':'경영진이 구단주 승계 절차를 진행합니다. 기존 계약과 시즌 목표는 유효합니다.';
  s.pending=q;s.lastEventY=G.year;if(kind==='crisis'){O.lastCrisisY=G.year;O.lastMajorY=G.year;ownershipSetSupport(tid,65,ownershipFY(q));}else if(kind==='acquisition'){O.lastAcquisitionY=G.year;O.lastMajorY=G.year;}else O.lastSuccessionY=G.year;
  ownershipRecord(tid,kind,ownStageL(q.stage,t),q.detail,from,ownershipSnapshot(tid));return true;
}
function ownershipDaily(){const O=G.ownership;if(!O)return;for(const t of G.teams){const s=O.clubs[t.id],q=s&&s.pending;if(!q||G.day<q.nextD)continue;
    if(q.kind!=='crisis'){ownershipReplace(t.id,q,q.kind==='acquisition');continue;}
    const from=ownershipSnapshot(t.id),fy=ownershipFY(q);
    if(q.stage==='watch'){q.stage='restructure';q.detail=ownCrisisTxt('restructure',t);q.nextD=G.day+28;ownershipSetSupport(t.id,50,fy);}
    else if(q.stage==='restructure'){q.stage='negotiation';q.detail='인수 후보와 운영자금·고용·기존 계약 승계를 협상합니다. 구단 이름과 기록은 이어집니다.';q.nextD=G.day+35;}
    else if(q.stage==='league'){ownershipReplace(t.id,q,true);continue;}
    else if(q.outcome==='sale'){ownershipReplace(t.id,q,true);continue;}
    else if(q.outcome==='recovery'){const inv=ownInv(t),capital=ownershipCapital(t.id,q.id+':recovery',Math.max(1000*ecoIdx(),-t.cash+1000*ecoIdx()),inv?'기존 투자사 추가 출자':'기존 모기업 운영자금');s.parent.health=75;s.lastEventY=G.year;s.debtYears=0;t.debtY=0;ownershipSetSupport(t.id,100,fy);s.pending=null;ownershipRecord(t.id,'recovery',inv?'투자사 추가 출자 · 매각 추진 종료':'모기업 지원 재개 · 매각 추진 종료',inv?`${s.parent.name}가 추가 출자로 운영자금을 확보해 지분 매각 추진을 거두었습니다. ${fy}시즌에도 투자사 운영(모기업 지원 없음)이고, 기존 계약·소유주는 유지합니다.`:`${s.parent.name}가 운영자금을 확보해 매각 추진을 거두었습니다. ${fy}시즌 기본 지원 한도 100%, 기존 계약·소유주는 유지합니다.`,from,ownershipSnapshot(t.id),capital);continue;}
    else {q.stage='league';q.detail='인수 협상이 길어져 리그가 임시 운영자금을 지원합니다. 구단을 해체하지 않고 새 인수자와 협상을 계속합니다.';q.nextD=G.day+120;ownershipSetSupport(t.id,60,fy);const capital=ownershipCapital(t.id,q.id+':bridge',Math.max(1200*ecoIdx(),-t.cash+1200*ecoIdx()),'리그 임시 운영 지원');ownershipRecord(t.id,'bridge',OWN_STAGE.league,q.detail,from,ownershipSnapshot(t.id),capital);continue;}
    ownershipRecord(t.id,q.stage,ownStageL(q.stage,t),q.detail,from,ownershipSnapshot(t.id));
  }}
/* 회사 매각과 별개인 통상 사장 정년 교체. 구단주의 개인 관계·지원 방침은 그대로다. */
function ownershipCeoRetire(tid){const s=G.ownership.clubs[tid],B=bossOf(tid);if(s.pending||B.ceo.self||B.ceo.age<70)return false; /* 단장 겸 사장은 단장이 떠날 때 바뀐다(legPresEnd) */
  const from=ownershipSnapshot(tid),old=JSON.parse(JSON.stringify(B)),g=s.ceoGeneration=(s.ceoGeneration||0)+1,seed='ceo-retire:'+tid+':'+G.year+':'+g,age=44+Math.floor(seededRand(seed+':age')()*12);
  B.ceo={id:'ceo'+tid+':retire'+g,name:nameH(seed),age,ageY:G.year,bornY:G.year-age,rap:30,car:'운영 법인 대표'};
  if(typeof ownershipPeopleChanged==='function')ownershipPeopleChanged(tid,old,B,{ceoChanged:true});
  ownershipRecord(tid,'ceo','구단 사장 정년 퇴임·후임 선임',`${old.ceo.name} 사장이 ${old.ceo.age}세로 퇴임하고 ${B.ceo.name} 사장이 취임했습니다. 모기업·구단주·지원 방침과 유효 계약은 유지합니다.`,from,ownershipSnapshot(tid));return true;
}
function clubRescue(y){
  const O=ownershipInit();if(O.lastAnnual!=null&&y<=O.lastAnnual)return;O.lastAnnual=y;
  for(const t of G.teams){const s=O.clubs[t.id],B=bossOf(t.id);for(const k of ['own','ceo'])B[k].age=Math.max(18,G.year-B[k].bornY);s.debtYears=t.cash<-4000*ecoIdx()?s.debtYears+1:0;t.debtY=s.debtYears;
    s.parent.health=clamp(s.parent.health+(R()-.5)*5-(s.debtYears>=2?2:0),20,95);ownershipCeoRetire(t.id);}
  if(Object.values(O.clubs).some(s=>s.pending))return;
  /* 기업 사건은 리그 전체에서 한 번 추첨한다. 재정 조건·구단/리그 간격도 함께 적용한다. */
  if(R()<.015){const eligible=G.teams.filter(t=>{const s=O.clubs[t.id];return (s.parent.health<=60||s.debtYears>=2)&&G.year-(s.lastEventY??-Infinity)>=15;});if(eligible.length&&ownershipStart(eligible[Math.floor(R()*eligible.length)].id,'crisis'))return;}
  if(R()<.02){const eligible=G.teams.filter(t=>{const s=O.clubs[t.id];return s.parent.health>=50&&t.cash>=-2000*ecoIdx()&&G.year-s.parent.since>=10&&G.year-(s.lastEventY??-Infinity)>=15;});if(eligible.length&&ownershipStart(eligible[Math.floor(R()*eligible.length)].id,'acquisition'))return;}
  for(const t of [...G.teams].sort((a,b)=>bossOf(b.id).own.age-bossOf(a.id).own.age)){const s=O.clubs[t.id],age=bossOf(t.id).own.age;if(age<72||G.year-s.ownerSince<8||G.year-(s.lastEventY??-Infinity)<15)continue;const p=age>=84?1:age>=78?.35:.12;if(R()<p&&ownershipStart(t.id,'succession'))break;}
}
