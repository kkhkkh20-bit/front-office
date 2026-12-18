/* ===== 다른 구단도 사람 단장과 같은 수단을 쓴다(사용자 11-13: "유저가 하는 기능을 AI도 다 해야 공평하고 재미있다") =====
 같은 규칙·같은 식·같은 비용. 결정은 구단 계획(86_ai_plan)과 형편(남는 돈)으로 하고, 숫자는 화면에 보이지 않는다. 소식은 짧게만 남긴다.
 - 부상 방지 단계·제휴 병원: 구단 것이라 G.orgT[tid].med에 둔다(맡은 구단은 G.med, 이직하면 27_other_gms가 그대로 주고받는다).
   부상·재활 식은 모든 구단이 같다(31_dev_medical injMult·recMult, 45_injuries injApply). 비용은 결산에서 우리와 같은 값
 - 육성 방침: t.trnPol(계획에서). 코치진 강도 배분·성장·부상·피로 대가가 같다(76_dev_plan)
 - 스프링캠프 방향의 부상·컨디션 효과: t.campInj·t.form(08_season_events campEnd)
 - 감독이 미는 선수: t.mpick. 유망주 수집·내년 도전 구단은 받아 주고, 나머지는 가끔
 - 구단주 자금 요청: 같은 승인 식(ownOddsT)·한 달 간격·반려 때 신뢰 -1. 승인되면 t.grant(지원 한도, supportCap)
 - 보조 코치: G.orgT[tid].coachX(axOf가 읽는다), 정원은 그 구단 시설(axSlots(tid)). 멘토: G.clubT[tid].mentor, 수당 같은 값
 - 특수 아카데미: G.orgT[tid].acad(acadLv(tid)), 해외 연수 정원·성과에 반영
 - 티켓 가격(지난 시즌 점유율), 응원단·서포터즈(t.fanOps), 구단 버스(t.bus): 같은 값으로 구단 현금에서
 옛 저장: 새 값이 없으면 리그 기본(기본 프로그램·제휴 없음·균형 방침·효과 없음)으로 본다 */
const MED0={prev:1,hosp:'none'};
function orgOf(tid){ const O=G.orgT=G.orgT||{}; return O[tid]||(O[tid]={}); }
function medOf(tid){ if(tid===G.user)return G.med||MED0; const o=G.orgT&&G.orgT[tid]; return o&&o.med&&PREV[o.med.prev]&&HOSP[o.med.hosp]?o.med:MED0; }
function medSetT(tid,m){ if(tid===G.user)G.med={...m}; else orgOf(tid).med={...m}; }
function acadSetT(tid,a){ if(tid===G.user)G.acad=a; else orgOf(tid).acad=a; }
function busSetT(tid,lv){ if(tid===G.user)G.bus=lv; else team(tid).bus=lv; }
const medCost=m=>PREV[m.prev].c+HOSP[m.hosp].c;

/* --- 부상 방지·병원: 계획이 바라는 수준을, 남는 돈의 일부(계획의 스태프 몫) 안에서 고른다. 빚이 있으면 기본도 끊는다 --- */
const AI_MED_WANT={win:[[3,'a'],[3,'b'],[2,'b'],[2,'c'],[1,'c']],star:[[2,'b'],[2,'c'],[1,'c']],next:[[2,'b'],[2,'c'],[1,'c']],build:[[2,'c'],[1,'c']],tight:[]};
// A cluster of recent injuries warrants prevention. A long queue of
// current patients instead makes a hospital and rehab rooms valuable.
// Count the club's own diagnoses and current patients, never hidden risk.
function aiCareNeed(t){
  if(!t||!aiRecruitOn(t.id)||t.id===G.user&&!G.unemp)return null;
  let patients=0,remaining=0,cases=0,days=0;
  for(const p of ownedOf(t.id)){
    if(p.prospect)continue;
    if(p.injOut>=14){ patients++; remaining+=p.injOut; }
    for(const h of p.injHist||[]){
      if(h.t!==t.id||!(h.d>G.day-120&&h.d<=G.day&&h.days>0))continue;
      cases++; days+=Math.min(60,h.days);
    }
  }
  const rehab=patients>=2||remaining>=60||cases>=3&&days>=120;
  const weight=cases>=6&&days>=60;
  return rehab||weight?{rehab,weight}:null;
}
// Existing daily payroll and settlement charge the full published rates.
// Midseason reviews can only improve care. Reconsider costs in winter.
function aiCareReview(t,base){
  const cur=medOf(t.id), need=aiCareNeed(t);
  let m=base||cur;
  if(need&&planOf(t)!=='tight'){
    const liquid=spendable(t.id)-stadXpHold(t.id)-aiDevEscort(t.id)-(t.indie?2000:1000);
    const extra=Math.min(1100,opsFunds(t.id),liquid*.25);
    const cap=Math.min(medCost(MED0),medCost(m))+extra;
    if(need.rehab&&m.hosp==='none'&&PREV[m.prev].c+HOSP.c.c<=cap)m={...m,hosp:'c'};
    if(need.weight&&m.prev<2&&PREV[2].c+HOSP[m.hosp].c<=cap)m={...m,prev:2};
  }
  if(cur.hosp!==m.hosp&&aiRecruitOn(t.id)&&(t.id!==G.user||G.unemp))hospitalRehab(t.id,m.hosp,cur.hosp);
  if(cur.prev!==m.prev||cur.hosp!==m.hosp)medSetT(t.id,m);
  return m;
}
function aiMedPlan(t,ex,W){ const pl=planOf(t)||'next', cash=t.cash||0; let m={prev:1,hosp:'none'};
  if(cash<0||(pl==='tight'&&cash<1000))m={prev:0,hosp:'none'};
  else if(pl!=='tight'&&ex>0){ const room=Math.min(3200,ex*Math.max(.15,((W&&W.st)||0)*.6)), base=medCost(MED0); const hit=(AI_MED_WANT[pl]||[]).find(([p,h])=>PREV[p].c+HOSP[h].c-base<=room); if(hit)m={prev:hit[0],hosp:hit[1]}; }
  return aiCareReview(t,m); }

/* --- 응원단·서포터즈(가벼운 판): 계획의 팬 몫 안에서. 우리가 운영하던 구단은 남긴 운영 그대로(fanAway) --- */
function aiFanPlan(t,left,W,pay){ if(G.fanYrT&&G.fanYrT[t.id])return 0; const F=t.fanOps=t.fanOps||{cheer:0}; const bud=Math.max(0,left*((W&&W.fan)||0)); let lv=0;
  for(let i=FAN_OPS.cheer.m.length-1;i>=1;i--)if(FAN_OPS.cheer.m[i]*12<=bud*.6){ lv=i; break; }
  F.cheer=lv; const y=FAN_OPS.cheer.m[lv]*12, sy=sponSeason(); if(F.sup!==sy&&!fanSupShut()&&bud-y>=FAN_EV.sup.c*2){ pay(FAN_EV.sup.c); F.sup=sy; } return y; }
function aiFanAttM(day,tid){ const t=G.teams&&G.teams[tid], F=t&&t.fanOps; if(!F)return 1; const nx=typeof _stY!=='undefined'&&_stY!=null; return (1+(FAN_OPS.cheer.att[F.cheer||0]||0))*(F.sup===(nx?_stY:G.year)?1.03:1); }

/* --- 겨울(11월 20일) 운영 결정: aiSpend가 남는 돈(ex)을 나누기 전에 부른다. 돌려주는 값: 바로 쓴 현금, 응원단 연 운영비 --- */
function aiOpsPlan(t,ex,W){ const out={cash:0,fanY:0}; const pl=planOf(t)||'next'; let left=ex; const pay=c=>{ t.cash-=c; out.cash+=c; left-=c; };
  t.trnPol=AI_TRNPOL[pl]||'bal';
  aiMedPlan(t,ex,W);
  const academyNeed=!WORLD_BUILD&&pl!=='tight'&&domestic(t.id).filter(p=>p.age<=25&&ovsElig(p)&&p.pot-ovr(p)>=5).length>=3;
  if((pl==='build'||pl==='next'||academyNeed)&&left>0&&(WORLD_BUILD||!t.devPlan?.actions?.some(a=>a.k==='academy'&&t.devPlan.y===aiDevYear()))){ const lv=acadLv(t.id), n=ACAD[lv+1]; if(n&&left>=(WORLD_BUILD?n.c*3:n.c+n.y*2)&&(WORLD_BUILD||aiDevRoom(t)>=n.c+Math.max(0,n.y-acadFee(t.id))*2)&&ownerCapitalOK(t.id,n.c,true)){ pay(n.c); ownerCapitalUse(t.id,n.c); acadSetT(t.id,{lv:lv+1,d:G.day}); if(!WORLD_BUILD)aiDevRecord(t,'academy',n.c,{lv:lv+1,annual:n.y}); const S=facSt(t.id); if(S){ S.inv=(S.inv||0)+n.c; (S.hist=S.hist||[]).push({y:G.year,d:G.day,k:'acad',lv:lv+1,c:n.c,src:'cash'}); if(S.hist.length>40)S.hist.shift(); } } }
  if((pl==='win'||pl==='star')&&busLv(t.id)<2&&left>=BUS[2].c*4&&ownerCapitalOK(t.id,BUS[2].c,true)){ pay(BUS[2].c); ownerCapitalUse(t.id,BUS[2].c); busSetT(t.id,2); try{ clubFacilityHistory('fac',t.id,`구단 버스 ${BUS[2].l}`,'교체',{lv:2,c:BUS[2].c,costLabel:'구입비'}); }catch(e){} }
  out.fanY=aiFanPlan(t,left,W,pay);
  return out; }
/* 운영 비용 연간 단가(우리 구단과 같은 값): 부상 방지·병원·보조 코치 연봉·응원단. 다음 시즌부터인 코치 계약은 빼고(coachSal now와 같은 기준) */
function aiOpsCost(t){ const M=medOf(t.id), L=[['부상 방지 프로그램',PREV[M.prev].c],['병원 제휴',HOSP[M.hosp].c]];
  { const af=acadFee(t.id); if(af>0)L.push(['특수 아카데미 제휴비',af]); } /* 우리와 같은 연 제휴비 */
  if(staffOff()){ const v=staffPayFix(); if(v>0)L.push(['스태프 운영비(평균)',v]); } /* 12-16 staff off (24n): the same fixed line as ours; the AI 구단 운영비 drops the average manager+coach part it used to stand for (08 settlement, staffPayAiMC) */
  else { const ms=medSal(t.id); if(ms>0)L.push(['의무·트레이닝 스태프 연봉',ms]); } /* 12-09: same salaries as ours */
  if(!staffOff()){ const fs=frtSal(t.id); if(fs>0)L.push(['프런트 부서 연봉',fs]); } /* 12-13: same salaries as ours (95_front_office) */
  if(!staffOff())L.push(['보조 코치 연봉',Math.round(sum(axOf(t.id).filter(c=>c&&!(c.cs!=null&&c.cs>G.year)).map(c=>c.sal||0))+pcSalOf(t.id,true))]); /* 플레잉코치 수당 포함 */
  const F=t.fanOps; if(F&&!(G.fanYrT&&G.fanYrT[t.id]))L.push(['팬 마케팅·구단 이벤트',(FAN_OPS.cheer.m[F.cheer||0]||0)*12]);
  return L; }
/* 매일(dailyCost): 사람 단장이 날마다 1/365씩 내는 것처럼, AI가 맡은 날만 쌓는다(t.opsA, 결산 연도 fy별).
   시즌 중 이직·야인·재부임 때도 맡은 날수만큼만: 떠난 구단은 떠난 날부터, 새로 맡은 구단은 그 전 AI 기간 몫을 결산에서 낸다. 보조 코치도 고용한 날만큼 */
function aiOpsDaily(){ if(!G||!G.teams)return; const fy=fyNow(), me=ME(); for(const t of G.teams){ if(t.id===me)continue; let A=t.opsA; if(!A||A.fy!==fy)A=t.opsA={fy,v:{}};
    for(const [l,v] of aiOpsCost(t))if(v>0)A.v[l]=(A.v[l]||0)+v/365; } }
/* 결산: 그해 AI가 맡은 기간에 쌓인 운영 비용(옛 저장은 기록이 없으면 불러온 날부터만 쌓인다) */
function aiOpsDue(t,y){ const A=t.opsA; return A&&A.fy===y?Object.entries(A.v).map(([l,v])=>[l,Math.round(v)]).filter(x=>x[1]>0):[]; }

/* --- 티켓 가격: 결산 직후 지난 시즌 점유율을 보고 한 단계씩. 수익형 구단주·긴축 구단은 조금 일찍 올리고, 흥행 구단은 비싸게 받지 않는다 --- */
function aiPriceYear(t){ const A=G.sea&&G.sea.att&&G.sea.att[t.id]; if(!A||!A.cap||!A.n)return; const occ=A.sum/A.cap, S=stadOf(t.id), pl=planOf(t); let p=PRICE[S.price]?S.price:1; const p0=p;
  const hi=pl==='tight'||t.owner==='profit'?.88:.93, lo=pl==='star'?.72:.62, top=occ>=.98&&(t.pop||1)>=1.1?3:2;
  if(occ>=hi&&p<top)p++; else if(occ<lo&&p>0)p--; else if(p>=2&&occ<.8)p--;
  if(pl==='star')p=Math.min(p,1); if(p!==p0)S.price=p; return p; }

/* --- 구단주 자금 요청: FA 시장이 열린 날(영입 자금)과 7월 1일(우승 도전 보강·적자) --- */
function aiOwnerAsk(t,kind){ if(!t||t.id===ME()||t.indie)return null; const pl=planOf(t)||'next', sy=sponSeason(); const o=dobj(G.day), mk=o.y*100+o.m;
  const L=t.ownAsk=(t.ownAsk||[]).filter(g=>G.day-g.d<=400); if(ownAskGate(L,sy))return null; /* 우리와 같은 달력: 한 시즌 3번·45일 간격(36_relations ownAskGate) */
  let amt=0, pur=null;
  if(kind==='fa'){ if(!['win','next','star'].includes(pl)||!(G.fa&&G.fa.open&&!G.fa.closed))return null;
    const q=(G.fa.pool||[]).map(id=>G.players[id]).filter(p=>{ if(!p||p.team!=null||!p.ask||ovr(p)<60||p.faFrom===t.id)return false; try{ return !faOutBlocked(t.id,p); }catch(e){ return true; } }).sort((a,b)=>ovr(b)-ovr(a))[0];
    if(!q)return null; amt=q.ask.annual; if(b3Of(t.id)){ try{ const comp=Math.round((q.faPrevSal??q.sal??0)*((COMP[q.faGrade]||{}).cash||0)), short=q.ask.annual+faBonusDemand(q,q.ask.annual,q.ask.years)+comp-signFunds(t.id,q.id); amt=round5(clamp(Math.max(amt,short),amt,Math.max(amt*2,amt+comp))); }catch(e){} } /* owner 12-02 (19d): same sizing as the user's FA grant (faGrantAmt): the bonus and compensation the 영입 예산 cannot cover, up to twice the salary */ pur={k:'fa',pid:q.id}; }
  else if(kind==='keep'){ if(WORLD_BUILD||pl==='tight'||!(G.fa&&G.fa.open&&!G.fa.closed))return null; const q=aiKeepTarget(t); if(!q)return null; amt=keepAmt(q); pur={k:'keep',pid:q.id,mkt:1}; } /* 12-18: own core FA the 영입 예산 cannot cover (same amount and odds as the user's 내부 FA 잔류) */
  else { const rk=raceEqT(t.id,rankNowT(t.id)), cash=t.cash||0; /* two leagues: 10-club scale (plan stage 4) */ if(cash<-1000)amt=cash<-3000?2000:1000; else if((pl==='win'||pl==='next')&&rk<=5&&period()==='season'&&G.day<=tradeDL()){ amt=pl==='win'?2000:1000; pur={k:'push'}; } else return null; }
  const p0=ownOddsT(t.id,amt,pur); if(p0<.25)return null; /* 사람 단장처럼 될 성싶을 때만 찾아간다 */
  const rec=L.filter(g=>G.day-g.d<=120).length; const base=p0*Math.pow(.85,rec)*(amt>=2000?.9:1);
  if(!WORLD_BUILD&&pur?.k==='fa')mgrOffice.support(t.id,G.mgr[t.id]?.id,'fa',pur.pid,true);
  const side=pur&&pur.k==='keep', rr=(k,fn)=>side?withRng(rngHash(k,G.day,t.id),fn):fn(); /* 12-18 keep: its rolls run on a side stream (main R() count unchanged) */
  const p=mgrOffice.bonus(t.id,pur,base); let ok=rr('aiKeepAsk',()=>R())<p; mgrOffice.used(t.id,pur,ok); /* ownerAsk와 같은 감쇠 */
  if(!ok){ t.trust=clamp((t.trust??55)-1,0,100); if(typeof aiPushTry==='function'&&rr('aiKeepPush',()=>aiPushTry(t,{k:'fund',amt,pur})))ok=true; } /* 반려되면 우리처럼 다시 설득해 볼 수 있다(94_owner_push, 같은 식·대가) */
  L.push({d:G.day,mk,y:sy,amt,ok,...(ok&&pur?{k:pur.k,pid:pur.pid,an:G.acqSeq||0,until:pur.k==='fa'||pur.k==='keep'?grantFaEnd():tradeDL(),st:'open',...(pur.k==='keep'?{mkt:1}:{})}:{})}); if(L.length>12)L.shift();
  if(ok){ const c=pur?0:grantDeficitCash(t.id,amt), b=amt-c; if(c>0)L[L.length-1].cash=c; /* owner 12-13: 적자 메우기 pays the cash hole now, like the user's grantPay */ if(b>0){ t.grant={y:sy,amt:(t.grant&&t.grant.y===sy?t.grant.amt:0)+b}; try{ b3Grant(t.id,b,b3GrantKind(pur)); }catch(e){} } /* 19d: like the user's grantApply */ try{ wire('구단',`${tfull(t)} 모기업, 추가 지원`,{tid:t.id}); }catch(e){} }
  return {ok,amt,p}; }

/* 12-18: the AI's own FA worth keeping (ovr 60+) whose ask plus bonus the 영입 예산 cannot pay now. No RNG */
function aiKeepTarget(t){ const F=G.fa; if(!F||!F.open||F.closed)return null; return (F.pool||[]).map(id=>G.players[id]).filter(p=>{ if(!p||p.team!=null||p.faFrom!==t.id||!p.ask||p.foreign||ovr(p)<60)return false; try{ if(faRosterFull(t.id))return false; const need=p.ask.annual+faBonusDemand(p,p.ask.annual,p.ask.years); return signFunds(t.id,p.id)<need; }catch(e){ return false; } }).sort((a,b)=>ovr(b)-ovr(a))[0]||null; }
/* unused keep money goes back like the user's grantReturn: off this season's support and 영입 예산, or from cash after the settlement */
function aiGrantBack(t,g){ if(t.grant&&t.grant.y===g.y&&g.y===sponSeason()){ const x=Math.min(g.amt,t.grant.amt); t.grant.amt-=x; try{ b3Grant(t.id,-x,'s'); }catch(e){} } else t.cash=(t.cash||0)-g.amt; }
/* 목적이 있는 AI 지원금도 우리와 같은 판정(36_relations grantCheck): FA는 그 선수 계약, 보강은 받은 뒤 데려온 선수 연봉 합이 지원금의 절반 이상 */
function aiGrantCheck(t){ for(const g of t.ownAsk||[]){ if(g.st!=='open')continue; let ok=false, fail=false;
    if(g.k==='fa'){ const M=(G.moves||[]).filter(m=>m.t==='FA'&&m.pid===g.pid&&m.d>=g.d); ok=M.some(m=>m.to===t.id&&m.d<=g.until); fail=!ok&&(M.some(m=>m.to!==t.id)||G.fa&&G.fa.closed||G.day>g.until); }
    else if(g.k==='keep'){ const r=keepCheck(g,t.id); ok=r.ok; if(r.fail){ aiGrantBack(t,g); g.st='fail'; t.trust=clamp((t.trust??55)-3,0,100); continue; } } /* 12-18: same keepCheck and penalty as the user's */
    else { const P=Object.values(G.players).filter(q=>q.team===t.id&&q.acq&&q.acq.tid===t.id&&(q.acq.k==='트레이드'||q.acq.k==='외국인')&&!q.ftmp&&q.acq.n>(g.an||0)&&q.acq.d<=g.until); ok=P.length>0&&sum(P.map(q=>q.sal||0))>=g.amt*BOOST_SAL; fail=!ok&&G.day>g.until; }
    if(ok){ g.st='done'; trustUp(t,1,'ev'); } /* owner 12-03: was +2 (ours: owner grant +2, CEO +1) */ else if(fail){ g.st='fail'; t.trust=clamp((t.trust??55)-3,0,100); } } }

/* --- 감독이 미는 선수(시즌 개막 한 주 뒤, 해마다): 그 감독 안목으로 1~2명. 받아 주면 그해 성장 ×1.3, 같은 자리 경쟁자 기분 하락(우리와 같은 값) --- */
// Cross-check the manager's opinion with the team's own scouting. A
// star-grade prospect is worth supporting even during a pennant race.
function aiYouthGrade(t,p){ return clamp(Math.round(aiOwnPot(t,p)),20,80); }
function aiYouthValue(x){ return x.fut-.12*ovr(x.p)-.7*Math.max(0,x.p.age-22); }
function aiYouthBack(t,C){
  const pl=planOf(t);
  if(!C.length)return false;
  if(pl==='build'||pl==='next')return true;
  if(aiRecruitOn(t.id))return C.some(({p,fut})=>{
    const v=(fut+aiYouthGrade(t,p))/2;
    return v>=60&&v-ovr(p)>=5||v>=55&&p.age<=22&&v-ovr(p)>=10;
  });
  return u01('mpkA'+G.year,t.id)<.35;
}
function aiMpickPlan(){ for(const t of G.teams){ if(t.id===ME())continue; const m=G.mgr[t.id], mid=m&&!m.interim?m.id:null, P=t.mpick; if(P&&P.y===G.year&&P.mid===mid)continue;
    if(mid==null){ t.mpick={y:G.year,mid:null,ids:[],back:false}; continue; }
    mgrAttr(m); const last=P&&P.y===G.year-1&&P.mid===mid?new Set(P.ids||[]):new Set(), sd=Math.max(1.5,9.5-m.eye/10);
    const active=aiRecruitOn(t.id);
    const C=domestic(t.id).filter(p=>p.age<=26&&!p.ys&&!(p.joinY>G.year)&&!last.has(p.id)&&
      (!active||cpOk(p,t.id)&&!(p.injOut>90)&&!p.hold)).map(p=>{
        const view=clamp(Math.round(p.pot+hn('meye'+m.id+':'+G.year,p.id)*sd),20,80);
        return {p,fut:active?view*.65+aiYouthGrade(t,p)*.35:view};
      }).filter(x=>x.fut-ovr(x.p)>=5).sort((a,b)=>active?aiYouthValue(b)-aiYouthValue(a)||a.p.id-b.p.id:
        (b.fut-ovr(b.p)*.3)-(a.fut-ovr(a.p)*.3)).slice(0,2);
    const back=aiYouthBack(t,C);
    t.mpick={y:G.year,mid,ids:C.map(x=>x.p.id),back};
    if(back)for(const x of C){ const p=x.p; p.mor=clamp((p.mor??60)+5,0,100); for(const q of playersOf(t.id))if(q!==p&&!C.some(z=>z.p===q)&&q.isP===p.isP&&pSlot(q)===pSlot(p)&&!q.ys)q.mor=clamp((q.mor??60)-3,0,100); } } }
function aiMpickMult(p){ const t=G.teams[p.team], P=t&&t.mpick, m=G.mgr[p.team]; return P&&P.back&&P.y===G.year&&(P.ids||[]).includes(p.id)&&m&&!m.interim&&P.mid===m.id?1.3:1; }

/* --- 멘토: 시즌마다 한 번, 33세 이상 프로의식 높은 베테랑(우리 구단 제안과 같은 조건)을 젊은 선수 멘토로. 수당 5천만 --- */
/* 멘토 지정 판단(우리 구단 비서 '자동 판단'과 AI 구단이 같은 함수, 국사왕 11-18): 긴축 중이 아니고, 수당 5천만을 낼 돈이 있고, 24세 이하 선수가 있으면 맡긴다. 빈 문자열이면 맡긴다.
   쓸 수 있는 돈: 우리 구단은 다른 지출과 같은 spendable(구단주 지원 여유 포함), AI 구단은 구단 현금 */
function mentorStored(tid){ return tid===ME()?G.mentor:((G.clubT||{})[tid]||{}).mentor; }
function activeMentor(tid){ const M=mentorStored(tid),p=M&&G.players[M.id]; return M&&M.y===G.year&&p&&p.team===tid?M:null; }
function mentorWasPaid(tid){ const M=mentorStored(tid); return team(tid)?.mentorDoneY===G.year||!!(M&&M.y===G.year); }
function mentorClubSave(tid,M){ if(!M||tid==null||tid<0)return; const K=G.clubT=G.clubT||{},fy=sponSeason(); if(!K[tid]||K[tid].fy!==fy)K[tid]={fy,ai:1}; K[tid].mentor={...M}; }
function mentorRemember(tid,M){ if(tid===ME())G.mentor=M; else mentorClubSave(tid,M); }
function mentorLeave(tid){ if(G.mentor){ mentorClubSave(tid,G.mentor); if(G.mentor.y===G.year&&team(tid))team(tid).mentorDoneY=G.year; } G.mentor=null; }
function vetProposalYear(tid){ const y=G.vetAskByClub?.[tid]; if(y!=null)return y; const old=G.vetAsk; if(!Number.isInteger(old))return null; return (G.evs||[]).some(e=>e.k==='vet'&&dobj(e.day).y===old&&(e.pt??(G.mail||[]).find(m=>m.id===e.mid)?.ctx?.tid)===tid)?old:null; }
function mentorStateMigrate(){ if(!G)return;
  /* A saved mentor is payment evidence even after that player leaves. A reviewed-year flag alone is not. */
  if(G.unemp&&G.mentor){ const tid=G.unemp.from??G.user; mentorClubSave(tid,G.mentor); G.mentor=null; }
  for(const t of G.teams||[]){ const M=mentorStored(t.id); if(M&&Number.isInteger(M.y))t.mentorDoneY=Math.max(t.mentorDoneY||0,M.y); }
  if(Number.isInteger(G.vetAsk)){ const old=G.vetAsk; let proven=false; for(const e of G.evs||[]){ if(e.k!=='vet'||dobj(e.day).y!==old)continue; const tid=e.pt??(G.mail||[]).find(m=>m.id===e.mid)?.ctx?.tid; if(!(G.teams||[]).some(t=>t.id===tid))continue; const B=G.vetAskByClub=G.vetAskByClub||{}; B[tid]=Math.max(B[tid]||0,old); proven=true; } if(!proven)G.vetAskLegacy=old; delete G.vetAsk; }
}
function mentorWhy(tid){ const t=team(tid); if(!t)return '구단 없음'; if(planOf(t)==='tight')return '긴축 운영 중'; const cash=b3Of(tid)?opsFunds(tid):tid===ME()?spendable(tid):(t.cash||0); if(cash<50)return '수당 5천만을 낼 돈이 부족함'; if(!domestic(tid).some(q=>q.age<=24))return '성장 효과를 볼 24세 이하 선수가 없음'; return ''; }
function aiMentorPick(){ if(period()!=='season')return; for(const t of G.teams){ if(t.id===ME())continue; if(mentorWasPaid(t.id)){t.mentorDoneY=G.year;continue;} if(mentorWhy(t.id))continue;
    const p=playersOf(t.id).filter(q=>{ initPers(q); return q.age>=33&&q.pers.pro>=13&&!q.foreign; }).sort((a,b)=>b.age-a.age)[0]; if(!p)continue;
    ledger(t.id,'etc',50); p.mor=clamp((p.mor??60)+8,0,100); t.mentorY=G.year; t.mentorDoneY=G.year; mentorRemember(t.id,{id:p.id,y:G.year}); } }

/* --- 보조 코치: 매달 1일 코치 시장(cmAiMonthly 끝). 시설이 줄어 정원을 넘으면 정리(잔여 연봉 절반) --- */
function aiAsstMonthly(tid,off){ const t=team(tid); if(!t||tid===ME())return; const O=orgOf(tid); const X=O.coachX=O.coachX||[]; pcTrim(tid); const n=axSlots(tid)-pcN(tid); /* 플레잉코치가 쓰는 자리는 뺀다(99c_playing_coach) */
  if(X.length>n){ for(const c of X.splice(n)){ staffHistory('coach',c,'보조 코치 계약 종료',tid,'시설 축소로 인한 정원 조정'); coachPaySev(tid,c); delete c.ax; c.yrs=0; (G.cmarket=G.cmarket||[]).push(c); } return; }
  if(X.length>=n||R()>(off?.5:.15))return; if(planOf(t)==='tight'||(t.cash||0)<0)return;
  const L=(G.cmarket||[]).filter(c=>c&&AX_ROLES.includes(c.role)&&!(typeof schMarketWhy==='function'&&schMarketWhy(c))&&c.age<66&&!(c.from===tid&&c.fromY===G.year)&&!(c.bid&&c.bid.exp>=G.day)&&(c.dv||0)>=55&&coachCanHire(tid,c,{auto:true,cur:null})).sort((a,b)=>(b.dv||0)-(a.dv||0));
  const regular=L.find(c=>!cpMarketExtra(c)), c=regular||L[0];
  if(!c)return;
  const years=regular?ri(1,3):withRng(rngHash('cp-aux',c.id,G.year,G.day,tid),()=>ri(1,3));
  G.cmarket=G.cmarket.filter(x=>x!==c); staffCt(c,coachContractYears(c,years),ctStartS()); c.ax=true; /* 우리와 같은 합류 시즌 규칙 */ delete c.res; delete c.folM; delete c.gmFol; c.clan=null; X.push(c); stAttr(c); c.loy=20;
  if(typeof schStaffJoined==='function')schStaffJoined(c,tid); try{ if(c.ob)obTaken(c.ob,c); }catch(e){} staffHistory('coach',c,'보조 코치 영입',tid,`${c.yrs}년 · 연 ${money(c.sal)}`); }
