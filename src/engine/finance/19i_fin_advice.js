/* 12-18 finance-head advice mail (cafe 여: posting money could not go to salaries under the cap, 340억 was then swept at settlement, and the zero
   parent-support estimate was read as a penalty). Owner 12-18: the rules stay; the finance head reports the projected sweep with this club's real options.
   User club only (AI clubs get no mail, so their play is unchanged). No RNG: wording variants are picked by rngHash of club, day and stage.
   Stages per club and fiscal year (G.finAdv), each at most once: first (a sweep is first projected), d30 (about 30 days before settlement),
   d7 (about 7 days before), and one note right after each posting fee. Stage mails stop while the projection is at most half of the largest one sent.
   Options are only what can be done today: training/stadium construction the club can fund now, a marketing raise (pre-season only), cap room with
   an open trade window. Old saves need no migration: a missing G.finAdv starts empty. */
const FADV_D30=30, FADV_D7=7, FADV_MIN=100;
function fadvFrom(tid){ return '재무팀장 '+nameH('fin:'+tid); }
function fadvPick(L,...k){ return L[rngHash('fadv',...k)%L.length]; }
function fadvOn(){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)return false; if(!G||G.unemp||G._away||G.user==null)return false; const t=team(G.user); return !!t&&!t.indie; }
/* projected sweep as the finance screen shows it (hidden in the off-season after the settlement, as 38_finance_tab does) */
function fadvSweep(){ const b=budget(); const amt=b.sweepEst>0&&(period()!=='off'||!(G.last&&G.last.y>=G.year))?Math.round(b.sweepEst):0; return {b,amt}; }
function fadvLimit(t,y){ const ear=G.faFund&&!G.faFund.done&&!G.faFund.used&&G.faFund.tid===t.id?(G.faFund.amt||0):0; return Math.round(RES_CAP*ecoIdx(y))+ear+postFundEar(t,y); }
function fadvState(t,y){ let S=G.finAdv; if(!S||S.y!==y||S.tid!==t.id)S=G.finAdv={y,tid:t.id,sent:{},peak:0,post:0}; return S; }
/* construction the club could start today with its own money (same checks as the start buttons: facCanStart / stadStart window, level, funds) */
function fadvBuilds(tid){ const room=finBuildRoom(tid).available, L=[];
  if(G.fac&&G.fac.it)for(const k of FACK){ if(facCanStart(tid,k))continue; const lv=facLvN(G.fac.it[k],k), c=FACI[k].c[lv+1]; if(c>0&&c<=room){ const n=FACI[k].lv[lv+1], l=FACI[k].l; L.push({l:n.includes(l)?n:`${l}(${n})`,c}); } }
  if(stadWindow()&&team(tid).stad){ const S=stadOf(tid); for(const it of STAD_ITEMS){ const lv=S.lv[it.k]||0; if(lv>=STAD_MAX||(S.build||[]).some(b=>b.k===it.k))continue; const c=STAD_COST[lv+1]; if(c>0&&c<=room)L.push({l:`구장 ${it.l} ${lv+1}단계`,c}); } }
  return L.sort((a,b)=>b.c-a.c).slice(0,2); }
/* the highest marketing budget the operating budget allows now (the slider rule, marketingPlan); only before opening */
function fadvMarketing(){ if(period()!=='pre'||typeof marketingPlan!=='function')return null; const cur=G.marketing||0; if(cur>=6000)return null;
  let lo=cur, hi=6000; if(marketingPlan(hi).ok)lo=hi; else while(hi-lo>100){ const mid=Math.round((lo+hi)/200)*100; if(mid<=lo||mid>=hi)break; if(marketingPlan(mid).ok)lo=mid; else hi=mid; }
  return lo>cur?{cur,max:lo}:null; }
function fadvOptions(tid,b){ const O=[], acts=[];
  const B=fadvBuilds(tid); if(B.length){ O.push(`· 시설 공사: ${B.map(x=>`${x.l} ${money(x.c)}`).join(', ')}. 지금 착공할 수 있고 공사비는 보유 현금에서 바로 나갑니다.`); acts.push({l:'시설 투자',a:'go',v:'club:inv'}); }
  const M=fadvMarketing(); if(M){ O.push(`· 마케팅 예산: 지금 ${money(M.cur)}에서 ${money(M.max)}까지 올릴 수 있습니다(개막 전까지).`); }
  const ci=b&&b.ci, cr=ci&&!ci.over?Math.floor(ci.cap-ci.pay):0; if(cr>=500&&tradeOpen()){ O.push(`· 샐러리캡 여유 ${money(cr)}: 현금을 얹은 트레이드로 연봉이 있는 선수를 데려올 수 있습니다.`); acts.push({l:'트레이드',a:'go',v:'trade:market'}); }
  acts.push({l:'재정 보기',a:'go',v:'club:fin'});
  return {O,acts}; }
/* 모기업 지원 예상 0원 while the club is in surplus: support only covers a deficit (cafe 여 read it as a penalty) */
function finSupZeroTip(b){ if(!b||b.indie||Math.round(b.support||0)!==0||b.I<b.E)return ''; return '모기업 지원은 적자를 메우는 돈이라 흑자면 0원입니다. 징계가 아닙니다.'; }
function fadvBody(stage,t,S,b,amt,x){ x=x||{fee:0}; const tid=t.id, d=G.day, fe=finYearEnd(), left=Math.max(0,fe-G.day), D=dmd(fe), A=money(amt), T=money(fadvLimit(t,sponSeason())), k=[tid,d,stage];
  const head={
    first:[`지금 추세면 ${D} 결산 때 모기업이 ${A}을 회수할 예정입니다. 보유 현금이 유보금 상한 ${T}을 넘기 때문입니다.`,
      `${D} 결산에서 회수될 현금이 ${A}으로 잡혔습니다. 유보금 상한은 ${T}입니다.`,
      `보고드립니다. 이대로 ${D} 결산을 맞으면 유보금 상한 ${T}을 넘는 현금 중 ${A}이 모기업으로 회수됩니다.`],
    d30:[`결산(${D})까지 ${left}일 남았습니다. 지금 회수 예정액은 ${A}입니다.`,
      `${D} 결산이 한 달 안으로 다가왔고, 회수 예정액은 ${A}입니다.`,
      `회수 예정액 ${A}, 결산일은 ${D}입니다. 쓸 시간이 ${left}일 남았습니다.`],
    d7:[`결산(${D})이 ${left}일 남았습니다. 이대로면 ${A}이 회수됩니다.`,
      `결산 전 마지막 보고입니다. ${D} 결산 때 회수 예정액은 ${A}입니다.`,
      `${left}일 뒤 결산에서 ${A}이 회수될 예정입니다.`],
    post:[`포스팅 수입 ${money(x.fee)}이 이번 결산 장부에 잡혔습니다. 이 돈은 이번 결산 유보금 상한에 그대로 더해져 회수되지 않고, 다음 결산에는 절반인 ${money(Math.round(x.fee/2))}만 보호됩니다.`,
      `이번 포스팅 수입 ${money(x.fee)}은 이번 결산 유보금 상한에 더해져 보호됩니다. 다음 결산에서는 절반(${money(Math.round(x.fee/2))})만 보호됩니다.`,
      `포스팅 수입 ${money(x.fee)}이 들어옵니다. 이번 결산에는 전액, 다음 결산에는 절반(${money(Math.round(x.fee/2))})이 유보금 상한에 더해져 회수에서 빠집니다.`]}[stage];
  const L=[fadvPick(head,...k)];
  if(stage==='post')L.push(amt>0?`그래도 나머지 쌓인 현금이 상한 ${T}을 넘어, 지금 예상으로는 ${D} 결산 때 ${A}이 회수됩니다.`:`상한은 이제 ${T}입니다. 결산 때 이보다 많은 현금은 결산 전에 쓰지 않으면 넘은 몫의 ${Math.round(RES_RATE*100)}% 이상이 회수됩니다.`);
  const {O,acts}=fadvOptions(tid,b);
  if(O.length){ L.push(fadvPick(['지금 할 수 있는 일은 이렇습니다.','쓸 곳으로는 다음을 검토해 보시죠.','지금 가능한 방법을 정리했습니다.'],...k,'i')+'\n'+O.join('\n'));
    L.push(fadvPick(['결산 전에 쓴 만큼 회수 대상 현금이 줄어듭니다.','쓴 돈은 회수되지 않습니다.','어느 쪽이든 결산 전에 집행해야 회수를 피할 수 있습니다.'],...k,'c')); }
  else if(amt>0)L.push('지금 바로 착공하거나 늘릴 수 있는 항목은 없습니다. 영입 기회가 생기면 다시 말씀드리겠습니다.');
  const sz=!S.sup0&&finSupZeroTip(b); if(sz){ S.sup0=1; L.push('참고로 올해는 흑자라 모기업 지원 예상이 0원입니다. 지원은 적자를 메우는 돈이라 징계가 아닙니다.'); }
  return {body:L.join('\n\n'),acts}; }
const FADV_SUBJ={first:['결산 회수 예정 현금 보고','쌓인 현금, 결산 전에 쓸 곳 보고','유보금 상한 초과 보고'],d30:['결산 한 달 전: 회수 예정 현금','결산 D-30 현금 보고','결산 전 현금 사용 점검'],
  d7:['결산 일주일 전: 회수 예정 현금','결산 D-7 현금 보고','결산 직전 현금 보고'],post:['포스팅 수입과 유보금 상한','포스팅 수입 보호분 안내','포스팅 수입, 결산 회수 점검']};
function fadvSend(stage,t,S,b,amt,x){ const {body,acts}=fadvBody(stage,t,S,b,amt,x);
  return mail(fadvFrom(t.id),fadvPick(FADV_SUBJ[stage],t.id,G.day,stage,'s'),body,{kind:'재정',imp:stage==='first'||stage==='d7',acts}); }
/* daily (07_daily); evaluates the budget only on Mondays, on D-30 / D-7 and when a new posting fee is booked */
function finAdviceDaily(o){ if(!fadvOn())return; const t=team(G.user), y=sponSeason();
  const S0=G.finAdv&&G.finAdv.y===y&&G.finAdv.tid===t.id?G.finAdv:null, post=Math.round(G.spend&&G.spend.postIn||0), fee=post-(S0?S0.post||0:0);
  const left=finYearEnd()-G.day; if(left<1&&fee<FADV_MIN)return;
  if(!(fee>=FADV_MIN||(o&&o.w===1)||left===FADV_D30||left===FADV_D7))return;
  if(fee<FADV_MIN&&!S0&&period()==='off'&&G.last&&G.last.y>=G.year)return; /* nothing is projected then (fadvSweep) */
  const {b,amt}=fadvSweep();
  if(fee>=FADV_MIN){ const S=fadvState(t,y); S.post=post; const m=fadvSend('post',t,S,b,amt,{fee}); if(amt>0){ S.sent.first=1; S.peak=Math.max(S.peak,amt); } return m; }
  if(amt<FADV_MIN||left<1)return;
  const S=S0||{sent:{},peak:0};
  if(S.peak&&amt*2<=S.peak)return; /* the projection fell to half or less: no more reminders */
  const stage=left<=FADV_D7?'d7':left<=FADV_D30?'d30':'first'; if(S.sent[stage])return;
  const W=fadvState(t,y); W.sent[stage]=1; if(stage!=='first')W.sent.first=1; if(stage==='d7')W.sent.d30=1; W.peak=Math.max(W.peak||0,amt);
  return fadvSend(stage,t,W,b,amt); }
