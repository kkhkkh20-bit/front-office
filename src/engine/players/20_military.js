/* ===== 병역: 상무·현역 입대, 올림픽 특례 =====
 KBO 실제: 상무(국군체육부대) 복무 1년 6개월, 복무 중 퓨처스리그 출전 가능. 올림픽 동메달 이상은 체육요원 편입.
 게임 규칙: 만 28세가 되는 해까지 입대하지 않으면 현역으로 입대한다. 상무 지원은 9~10월(12월 입대)과 3~4월(6월 입대) 두 번. 올림픽은 2028 LA 이후 4년마다 열린다고 가정. */
const MIL_DAYS=rule('milDays'), SANGMU_SLOTS=rule('sangmuSlots');
function milPeriod(p){const m=p&&p.mil;if(!m)return null;const from=m.from??m.pf,until=m.until??m.pu;return Number.isFinite(from)&&Number.isFinite(until)&&until>from?{from,until,unit:m.unit}:null;}
const milOn=(p,d)=>{const m=milPeriod(p);return !!(m&&m.from<=d&&d<m.until);}, milServing=p=>milOn(p,G.day); /* 실제 입대일부터 전역일 전까지만 복무 중(milOn: 그날 병역 처리 뒤 기준, 검수 11-09zk) */
const isAway=p=>!!((PROJ_LENS?milOn(p,G.day+projBack()):milServing(p))||(!PROJ_LENS&&((p.ntAway&&p.ntAway>G.day&&p.ntFrom<=G.day)||(typeof sisFlAwayOn==='function'&&sisFlAwayOn(p))))); /* 예상 전력(PROJ_LENS)에서는 대표팀 차출·자매 구단 연수처럼 곧 돌아오는 자리는 있는 것으로 본다. 군 복무는 개막+2주 날 기준(그 전에 전역하면 넣고, 그 전에 입대하면 뺀다) */
/* 복무 중 훈련 환경: 상무는 상무 야구단 시설·코치진 아래 퓨처스리그에서 뛰고(구단 시설·코치·감독 영향 없음), 현역은 야구 훈련을 하지 못해 늘지 않고 조금씩 떨어진다 */
/* AI 구단의 입대 시기 판단(사용자 11-16): 대표팀에 뽑힐 만한 선수는 아시안게임·올림픽 특례를 노리고 상무 지원을 미루고,
   1군 주전은 전력 공백 때문에 미룬다. 둘 다 26세부터는 상무에 지원한다(27세 입대가 상무 마지막). 대표 후보 = 국내 선수 종합 상위 60명 안 */
function milNtThr(){ const k=G.year+':'+G.day; if(G._mnt&&G._mnt.k===k)return G._mnt.v; const L=Object.values(G.players).filter(p=>p.team!=null&&!p.foreign&&!p.ys).map(ovr).sort((a,b)=>b-a); const v=L[Math.min(59,L.length-1)]||99; G._mnt={k,v}; return v; }
/* 12-18 QC: a tournament this year whose result is out (result day passed, or the squad has a result/finished bracket) is no longer worth waiting for. Date/state only, no RNG */
function milEvDone(k,y){ if(y<G.year)return true; if(y>G.year)return false; const e=NT_EV[k]; if(!e)return true; if(G.day>KD(e.res[0],e.res[1]))return true; const N=G.nt; return !!(N&&N.k===k&&N.y===y&&(N.res||N.tour&&N.tour.done)); }
function milEventAhead(p){ const last=G.year+Math.max(0,26-p.age); for(let y=G.year;y<=last;y++){ const age=p.age+(y-G.year); if(typeof NT_EV==='undefined')return false; if(NT_EV.oly.yr(y)&&!milEvDone('oly',y))return true; if(NT_EV.ag.yr(y)&&!milEvDone('ag',y)&&NT_EV.ag.ex&&(age<=25||ovr(p)>=milNtThr()+6))return true; } return false; }
function milWait(p){ if(p.age>=26)return false; if(ovr(p)>=milNtThr()&&milEventAhead(p))return true; try{ if(p.age<=25&&typeof isRegular==='function'&&isRegular(p))return true; }catch(e){} return false; }
const MIL_KEEP_POT=44; /* AI 구단: 이 잠재력 이상 20대 초반은 현역으로 일찍 보내지 않는다(국내 20~24세 저능력 선수 중 상위 약 40%) */
const MIL_FAC={'상무':{l:'상무 야구단 시설',g:1,d:1},'현역':{l:'군 복무(야구 훈련 없음)',g:1,d:1},'사회복무요원':{l:'사회복무요원(근무 뒤 개인 훈련·재활)',g:1,d:1}};
function milTrainTxt(p){ if(!p||!milServing(p))return ''; const no='우리 구단 시설·코치진·훈련 지시·포지션 전환·해외 연수는 적용되지 않습니다.';
  if(p.mil.unit===MIL_SOC)return `사회복무요원 복무 중: 수술 재활과 복무가 함께 갑니다. 근무 뒤 개인 훈련·재활만 할 수 있어 경기에 나서지 못하고, 소집 해제와 재활이 모두 끝나야 돌아옵니다. ${no}`;
  return p.mil.unit==='상무'?`상무(국군체육부대) 복무 중: 상무 야구단 시설·코치진 아래 퓨처스리그에서 뛰며 훈련합니다. ${no}`:`현역 복무 중: 야구 훈련을 하지 못해 능력이 늘지 않고 체력·기술이 조금씩 떨어집니다. ${no}`; }
const milFree=p=>!p.foreign&&!(p.mil&&(p.mil.done||p.mil.exempt||p.mil.until));
function milInit(p){ if(p.mil!==undefined||p.foreign)return; const a=p.age; const u=u01('mil',p.id);
  p.mil=a>=28?(u<.9?{done:true}:u<.95?{exempt:true}:null):a>=25?(u<.55?{done:true}:u<.6?{exempt:true}:null):a>=22?(u<.2?{done:true}:null):null; }
function milText(p){ if(p.foreign)return '해당 없음'; const m=p.mil; if(!m)return `미필 · ${G.year+Math.max(0,27-p.age)}년까지 입대`; if(m.exempt)return '면제(체육요원)'; if(m.done)return '군필';
  if(m.until&&m.until<=G.day&&m.from<=m.until)return '군필'; if(m.until&&m.from<=G.day&&m.until>G.day)return `${m.unit} 복무 중 · ${dmdY(m.until)} ${milEnd(m.unit)}`; if(m.until&&m.from>G.day)return `${m.unit} 입대 예정 · ${dmdY(m.from)}`; if(m.app)return `상무 지원 중(${m.app==='dec'?'12월':'6월'} 입대)`; return '미필'; }
function enlist(p,unit,from,days=MIL_DAYS){ p.mil={unit,from,until:from+days}; /* days: 복무 일수(사회복무요원은 MIL_SOC_DAYS) */ try{ ovsEnlCheck(p); }catch(e){} const cn=G.contract&&G.contract.neg&&G.contract.neg[p.id]; if(cn&&cn.st!=='ok'){ p.mil.neg={st:cn.st,ns:p.newSal,has:'newSal' in p,v:cn.cur??cn.off,ask:cn.ask}; /* 예약 전 협상은 선수에게 남긴다: 단장이 떠났다 돌아와도 같은 결과(검수 11-09zx) */ cn.st='ok'; cn.mil=true; p.newSal=p.sal; } /* 복무 선수는 연봉 협상 없이 지금 연봉으로(복무 중 지급 없음). 예약을 취소하면 아래에서 협상 상태를 되돌린다 */ story(p,`${unit} ${from>G.day?'입대 예정':'입대'} (${dmd(from)})`,'mil'); if(from<=G.day){ p.e1=false; milChron(p,'입대',unit,from,from+days); } /* 엔트리는 입대일에 뺀다(합격 발표 때 빼지 않는다) */ if(p.team===G.user)addLog(`${p.name} ${unit} 입대 확정 (${dmd(from)} 입대, ${dmd(from+days)} 전역 예정).`); }
function sangmuApply(id){ if(G.unemp)return '맡은 구단이 없습니다.'; const p=G.players[id]; if(!p||p.team!==G.user||!milFree(p))return '대상이 아닙니다.'; if(p.mil&&p.mil.app)return '이미 지원했습니다.'; const W=sangmuPeriod(),w=W.open?W.wave:null; if(!w)return '상무 지원 기간이 아닙니다. 3월 1일~4월 14일, 9월 1일~10월 14일에 지원할 수 있습니다.'; if(sangmuEntryAge(p,W)>27)return '상무는 입대 연도에 27세까지만 지원할 수 있습니다.';
  p.mil={app:w}; addLog(`${p.name}이(가) 상무에 지원했습니다.`); return ''; }
/* 상무 지원 취소(카페 11-20 FC서울 '잘못 눌렀는데 취소가 안 됨'): 접수 기간 안이면 지원을 거둔다. 발표(4월·10월 15일) 뒤에는 합격·불합격이 정해져 취소할 수 없다. 난수 없음 */
function sangmuCancel(id){ if(G.unemp)return '맡은 구단이 없습니다.'; const p=G.players[id]; const m=p&&p.mil; if(!p||p.team!==G.user||!m||!m.app||m.until)return '취소할 상무 지원이 없습니다.'; if(sangmuWave()!==m.app)return '상무 지원 기간이 끝나 취소할 수 없습니다.'; delete m.app; if(!Object.keys(m).length)p.mil=null; addLog(`${p.name}의 상무 지원을 취소했습니다.`); return ''; }
function sangmuFrom(wave,y=G.year){return dnum(y,wave==='dec'?12:6,10);}
function sangmuPeriod(d=G.day){const y=dobj(d).y;let year=y,wave;if(d<dnum(y,4,15))wave='jun';else if(d<dnum(y,10,15))wave='dec';else {year++;wave='jun';}const start=dnum(year,wave==='dec'?9:3,1),end=dnum(year,wave==='dec'?10:4,14);return {wave,year,start,end,from:sangmuFrom(wave,year),open:d>=start&&d<=end};}
function sangmuEntryAge(p,W=sangmuPeriod()){return p.age+dobj(W.from).y-G.year;}
function sangmuCanApply(p){const W=sangmuPeriod();return !G.unemp&&!!p&&p.team===G.user&&milFree(p)&&!p.mil?.app&&W.open&&sangmuEntryAge(p,W)<=27;}
function sangmuWave(){const W=sangmuPeriod();return W.open?W.wave:null;}
/* 단장이 예약한 현역 입대는 입대일 전까지 취소할 수 있다(28세 강제 입대·상무 합격은 제외) */
function enlistCancel(id){ if(G.unemp)return '맡은 구단이 없습니다.'; const p=G.players[id]; const m=p&&p.mil; if(!p||p.team!==G.user||!m||!m.until||!m.byGM||m.from<=G.day)return '취소할 수 있는 입대 예약이 없습니다.'; p.mil=m.app0&&sangmuWave()===m.app0?{app:m.app0}:null; /* 지원 기간 안이면 상무 지원을 되살린다(검수 11-07) */ milNegBack(p,m); try{ ovsEnlBack(p,m); }catch(e){} story(p,'현역 입대 예약 취소','mil'); if(p.age>=28&&milFree(p)){ const from=Math.max(G.day+1,dnum(G.year,1,20)); enlist(p,'현역',from); if(p.team===G.user)mail('운영팀',`${p.name} 강제 입대 일정 유지`,`${p.name}은(는) 28세 입대 연기 한도를 넘겨 ${dmdY(from)}에 현역으로 입대합니다. 단장이 잡은 예약을 취소해도 강제 입대 일정은 유지됩니다.`,{kind:'병역',ref:p.id}); } return ''; }
/* 입대 확정으로 '합의'가 된 연봉 협상을 예약 전 상태로(예약 취소·병역 특례) */
function milNegBack(p,m){ if(p&&(p.ext||p.extNext)){ if(m)delete m.neg; return; } /* 입대 예약 뒤 다년계약을 맺었으면 예약 전 연봉 협상으로 되돌리지 않는다(제보 11-16: 메달 특례로 옛 연봉이 돌아왔다) */ { const cn=G.contract&&G.contract.neg&&G.contract.neg[p.id], q=m&&m.neg||cn&&cn.milPrev; /* milPrev: 옛 저장 */ if(q&&!(cn&&cn.mil)){ if(p.newSal==null&&(q.st==='open'||q.st==='arb')){ if(salHoldGap(q.ask,q.v))holdStart(p,q.v,q.ask); else p.sal=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),q.v); } return; } /* 협상 기록이 이미 인계로 닫혔으면 확정 때 결과(구단안 계약 또는 미계약)로. shortcut: 조정 신청 상태도 구단안 기준, 사례가 생기면 조정 판정 */ if(cn&&cn.mil&&q){ cn.st=q.st; delete cn.mil; delete cn.milPrev; if(q.has)p.newSal=q.ns; else delete p.newSal;
    if(G.contract.done&&cn.st==='arb'){ try{ salArbDecide(); }catch(e){} if(p.newSal!=null){ p.sal=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),p.newSal); delete p.newSal; } } /* 확정이 끝난 뒤 취소하면 조정을 바로 판정(미결로 남지 않게, 검수 11-06) */
    if(G.contract.done&&cn.st==='open'){ const v=cn.cur??cn.off; delete p.newSal; if(salHoldGap(cn.ask,v)){ holdStart(p,v,cn.ask); cn.st='hold'; } else { p.sal=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),v); cn.st='ok'; } } } } /* 계약을 이미 확정한 뒤 취소하면 그때 확정했을 결과(구단안 계약 또는 미계약)로 */ /* 입대 예약이 연봉 합의가 되지 않게: 예약 전 협상 상태(구단안·선수안·진행 중)로 */ }
function enlistNow(id){ if(G.unemp)return '맡은 구단이 없습니다.'; const p=G.players[id]; if(!p||p.team!==G.user||!milFree(p))return '대상이 아닙니다.'; const app0=p.mil&&p.mil.app; enlist(p,'현역',G.day+14); p.mil.byGM=true; if(app0)p.mil.app0=app0; return ''; }
/* 상무 추천: 스카우트팀장·감독이 선수별로 의견을 낸다.
   last(마지막 기회): 27세 이상 미필 → 올해 상무에 못 가면 현역. hold(보류): 지금 1군 주전(라인업·로테이션·필승조)이고 26세 이하 → 빠지면 전력 공백, 내년 이후.
   go(지원 권장): 1군 자리가 없는 23~26세 → 2군에 머무는 것보다 상무에서 경기를 뛰는 편이 낫다. wait: 그 밖(22세 이하 등). 합격은 지원자 중 기량 순 14명 */
function milAdvice(p){ if(!p||!milFree(p))return {k:'none',who:'',why:''};
  if(p.mil?.app)return {k:'applied',who:'운영팀',why:`상무 ${p.mil.app==='dec'?'12월':'6월'} 입대 기수에 이미 지원했습니다. 합격자 발표를 기다립니다.`};
  const W=sangmuPeriod(),entryAge=sangmuEntryAge(p,W);
  if(entryAge>27)return {k:'last',who:'운영팀',why:`${!W.open?'현재 상무 접수는 끝났거나 아직 열리지 않았습니다. ':''}다음 입대일 ${dobj(W.from).y}년 ${dmd(W.from)}에는 ${entryAge}세로 상무 지원 나이(입대 연도 27세)를 넘깁니다. 현역 입대 시기를 정해 대체 선수를 준비하세요.`};
  if(!W.open)return {k:'next',who:'운영팀',why:`지금은 상무 지원 기간이 아닙니다. 다음 접수는 ${dobj(W.start).y}년 ${dmd(W.start)}~${dmd(W.end)}, ${dmd(W.from)} 입대 기수(${entryAge}세)입니다. 접수가 열리면 기용 상황을 보고 판단하세요.`};
  const d=depth(p.team); const reg=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].filter(Boolean).map(x=>x.id)); const o=ovr(p);
  if(p.age>27)return {k:'last',who:'운영팀',why:`${p.age}세: 상무 지원 나이(27세)를 넘겨 현역 입대만 남았습니다. 입대 시기를 정해 대체 선수를 준비하세요.`}; /* 검수 11-07 */
  if(p.age>=27)return {k:'last',who:'운영팀',why:`${p.age}세: 올해 안에 입대하지 않으면 현역으로 갑니다. 상무 지원을 권합니다${o<44?'(다만 기량이 낮아 합격은 장담하기 어렵습니다)':''}.`};
  if(reg.has(p.id))return {k:'hold',who:'감독',why:`지금 1군 ${p.isP?(isSPr(p)?'선발':'필승조'):'주전'}입니다. 빠지면 1년 6개월 공백이 생기니 ${27-p.age>=2?'1~2년 뒤':'내년'}에 보내는 게 좋겠습니다.`};
  if(p.age>=23){ const room=potGapEst(p); const h1=seasonTotalT(p,G.year,'1군',p.team); /* 성장 여지는 스카우트 추정만 사용한다. 숨은 잠재력 차이를 숫자로 노출하지 않는다. */ const g1=h1?(h1.g||0):0; const tr=G.sea&&G.sea.rec&&G.sea.rec[p.team]; const tg=tr&&period()==='season'?tr.w+tr.l+(tr.t||0):0;
    /* 시즌 초 몇 경기로는 출전 비중을 말하지 않는다: 20경기 전에는 보직(기용 순서·주전), 그 뒤에는 팀 경기 수 대비 실제 출전 */
    const roleW=()=>{ if(p.isP){ const i=d.pen.findIndex(x=>x&&x.id===p.id); return i>=0?`불펜 기용 순서 ${i+1}번째로 앞에 ${i}명이 있어`:'선발·필승조 보직이 아니어서'; } const st=(d.start||[]).find(x=>x&&x.pos===p.pos); return st?`${POSS[p.pos]} 주전 ${st.name} 뒤의 백업 보직이어서`:'주전 보직이 아니어서'; };
    if(tg>=20&&g1/tg>=(p.isP?.35:.5))return {k:'hold',who:'감독',why:`팀 ${tg}경기 중 ${g1}경기 ${p.isP?'등판':'출전'}으로 1군에서 꾸준히 뛰고 있습니다. 빠지면 1년 6개월 공백이 생기니 ${27-p.age>=2?'1~2년 뒤':'내년'}에 보내는 게 좋겠습니다.`}; /* 보직이 백업이어도 실제 출전 비중으로(검수 11-09zk) */
    const now=p.e1?(tg>=20?`지금 1군${p.isP?' 불펜(추격조)':' 백업'}이고 팀 ${tg}경기 중 ${g1}경기 ${p.isP?'등판':'출전'}으로 비중이 낮아 빠져도 대체할 선수가 있습니다. 상무에서 꾸준히 뛰는 편이 낫습니다.`:`지금 1군${p.isP?' 불펜':' 백업'}이지만 ${roleW()} 빠져도 대체할 선수가 있습니다(시즌 초라 출전 기록 대신 보직으로 판단). 상무에서 꾸준히 뛰는 편이 낫습니다.`):'1군 자리가 없어 2군에 머무는 것보다 상무에서 꾸준히 뛰는 편이 낫습니다.'; return {k:'go',who:'스카우트팀장',why:`${now}${room>=4?` 스카우트가 아직 클 여지가 있다고 보므로 경기 경험이 중요합니다.`:''} 전역하면 ${milRetAge(p)}세입니다.`}; }
  return {k:'wait',who:'스카우트팀장',why:`${p.age}세로 아직 여유가 있습니다. 1~2년 더 키워 본 뒤 보내도 됩니다.`}; }
/* cafe 12-15b (디오): '코치 의견대로 모두' = every player the staff advise to apply (go/last) who can apply now. Same milAdvice + sangmuApply rules, no RNG */
function sangmuRecIds(){ if(G.unemp||G.user==null||!sangmuWave())return []; return domPayOf(G.user).filter(p=>sangmuCanApply(p)&&['go','last'].includes(milAdvice(p).k)).map(p=>p.id); }
function sangmuApplyRec(){ const ok=[]; for(const id of sangmuRecIds()){ if(!sangmuApply(id))ok.push(id); } return ok; }
/* 이번 지원 기간에 합격하면 전역할 때 나이: 다음 입대일(6월·12월 10일)+복무, 나이는 새해마다 한 살(검수 11-09g: 봄 지원도 두 살로 안내) */
function milRetAge(p){ const f=p.mil?.app?sangmuFrom(p.mil.app):sangmuPeriod().from; /* 지금 지원할 수 있는(또는 다음에 열리는) 기수의 입대일: 봄 마감 뒤에는 12월 입대(검수 11-09zk) */ return p.age+dobj(f+MIL_DAYS).y-G.year; }
/* 상무 지원 안내(카페 11-17 "상무 지원 안내가 이제 안 와요"): 예전에는 3월 1일·9월 1일 그날에만, 27세 이하 미필 선수가 있을 때만 보냈다.
   그날 야인이었다가 접수 기간 중 취임했거나, 그날 처리 중 예외가 나면 그 기수 안내가 통째로 빠졌고, 대상 선수가 없으면 아무 말 없이 건너뛰었다.
   지금: 접수 기간(3/1~4/14, 9/1~10/14) 안에서 구단·기수마다 한 번, 아직 안 보냈으면 그날 보낸다. 대상이 없어도 '지원할 선수가 없다'고 알린다. 난수를 쓰지 않는다 */
function sangmuNotice(d=G.day){ if(G.unemp||G.user==null)return null; const W=sangmuPeriod(d); if(!W.open)return null; const key=W.year+':'+W.wave+':'+G.user; const legacy=G.smMail==null; smMailFix(); if((G.smMail||[]).includes(key))return null; /* 구단·기수마다 한 번: A→B→A로 돌아와도 다시 보내지 않는다(검수 11-17 #243) */
  const w=W.wave, subj=`상무 지원 기간입니다 (${w==='dec'?'12월':'6월'} 입대)`;
  if(legacy&&(G.mail||[]).some(m=>m&&m.subj&&m.subj.startsWith(subj)&&!(m.ctx&&m.ctx.tid!=null&&m.ctx.tid!==G.user)&&(m.day0??m.day)>=W.start&&(m.day0??m.day)<=W.end)){ smMailAdd(key); return null; } /* 옛 저장: 이번 기수 안내를 이미 받았다 */
  const mine=domPayOf(G.user).filter(p=>milFree(p)&&sangmuEntryAge(p,W)<=27); /* 지원 승인 조건(sangmuApply)과 같게: 입대 연도 27세 이하 전부, 대표팀 차출 중인 선수도(검수 11-09zk) */
  const late=d>W.start?`(접수는 ${dmd(W.start)}부터 열려 있었습니다) `:'';
  let m;
  if(!mine.length)m=mail('운영팀',`${subj} · 지원할 선수 없음`,`${late}상무(국군체육부대) 야구단 ${w==='dec'?'12월':'6월'} 입대 기수 지원을 ${dmd(W.end)}까지 받습니다.\n\n지금 우리 구단에는 지원할 수 있는 미필 선수(입대 연도 27세 이하)가 없습니다. 트레이드·영입으로 미필 선수를 데려오면 마감 전까지 병역 관리에서 지원할 수 있습니다.`,{kind:'병역',acts:[{l:'병역 관리',a:'go',v:'staff:mil'}]});
  else { let adv=''; try{ adv=milAdviceTxt(mine); }catch(e){ console.error(e); adv=''; } /* 추천 문구가 실패해도 안내는 보낸다 */
    m=mail('운영팀',subj,`${late}상무(국군체육부대) 야구단 지원을 받습니다. 복무는 1년 6개월이고, 복무 중에도 퓨처스리그에서 뛰며 기량을 유지할 수 있습니다. 현역으로 가면 1년 6개월 동안 야구를 거의 못 해 기량이 떨어집니다.\n\n${adv?adv+'\n\n':''}우리 구단 미필 선수: ${mine.map(p=>`${p.name}(${p.age}세)`).join(', ')}\n\n${p28(mine)}지원은 ${dmd(W.end)}까지입니다(다음 날 합격자 발표).`,{imp:true,kind:'병역',acts:[{l:'병역 관리',a:'go',v:'staff:mil'}]}); }
  smMailAdd(key); return m; }
/* 상무 안내 표시: 예전에는 마지막 한 건(문자열)만 남겨 다른 구단을 거쳐 돌아오면 같은 기수 안내가 또 갔다. 구단·기수별 목록으로 바꾸고 이직해도 지우지 않는다.
   옛 저장의 문자열은 목록으로 옮긴다(두 번 불러도 같다). 지난 기수 표시는 최근 몇 해만 남긴다 */
function smMailFix(){ if(!G||G.smMail==null)return; if(typeof G.smMail==='string')G.smMail=[G.smMail]; else if(!Array.isArray(G.smMail))G.smMail=[]; } /* 표시가 없는 옛 저장은 그대로(받은 안내 메일로 판단) */
function smMailAdd(key){ smMailFix(); if(!G.smMail)G.smMail=[]; if(!G.smMail.includes(key))G.smMail.push(key); const y0=G.year-2; G.smMail=G.smMail.filter(k=>+String(k).split(':')[0]>=y0); }
/* 12-18 QC: a rejected player whose entry age at the next round is over 27 cannot re-apply; tell him so instead of re-apply advice. Read only, no RNG */
function smNoTxt(mn,d=G.day){ const W=sangmuPeriod(d), re=mn.filter(p=>sangmuEntryAge(p,W)<=27), last=mn.filter(p=>sangmuEntryAge(p,W)>27), L=[];
  if(re.length)L.push(`불합격: ${re.map(p=>p.name).join(', ')}. 다음 지원 기간(${dobj(W.start).y}년 ${dmd(W.start)}~${dmd(W.end)})에 다시 지원하거나 현역으로 입대해야 합니다.`);
  if(last.length)L.push(`불합격(마지막 기회): ${last.map(p=>p.name).join(', ')}. 다음 지원 기간(${dobj(W.from).y}년 ${dmd(W.from)} 입대 기수)에는 입대 연도 나이가 28세 이상이라 상무에 지원할 수 없습니다. 병역 관리에서 현역 입대 시기를 정하세요. 정하지 않으면 ${dobj(W.from).y}년 ${dmd(dnum(dobj(W.from).y,1,20))}에 현역으로 입대합니다.`);
  return L.join('\n'); }
function milDaily(){ const d=G.day;
  if(d===KD(9,1)||d===KD(3,1)){ const w=d===KD(9,1)?'dec':'jun';
    try{ for(const p of Object.values(G.players)){ if(p.team==null||p.team===ME()||!milFree(p)||p.mil&&p.mil.app)continue; /* 야인 기간에는 전 구단도 AI(검수 11-09g) */ if(milWait(p))continue; /* 대표 후보(특례 대회 노림)·주전은 미룬다 */ if(p.age>=24&&p.age<=27&&R()<(p.age>=26?.7:.25))p.mil={app:w}; else if(p.age>=22&&p.age<=23&&(p.pot||0)>=MIL_KEEP_POT&&ovr(p)>=38&&R()<.2)p.mil={app:w}; /* 유망주는 이르게 상무 지원(합격선은 같은 규칙) */ } }catch(e){ console.error(e); } /* AI 지원 판단이 실패해도 우리 구단 안내·합격 처리는 계속한다 */
  }
  try{ sangmuNotice(d); }catch(e){ console.error(e); } /* 우리 구단 안내: 접수 첫날에 못 받았으면(야인·취임·예외) 접수 기간 안 첫날에 보낸다(카페 11-17) */
  if(d===KD(10,15)||d===KD(4,15)){ const w=d===KD(10,15)?'dec':'jun'; const apps=Object.values(G.players).filter(p=>p.mil&&p.mil.app===w&&!(p.team==null&&(p.mil=null,true))); /* 방출돼 소속이 없는 지원자는 지원 무효(검수 11-07) */
    const ranked=apps.map(p=>({p,s:ovr(p)+hn('sm'+G.year,p.id)*4+(p.injOut>30?-10:0)+smExp(p)})).sort((a,b)=>b.s-a.s); /* 퓨처스 실적을 본다(카페 11-11: 기록 없는 신인이 능력치만으로 합격) */ const from=sangmuFrom(w);
    const ok=[],no=[]; ranked.forEach((x,i)=>{ if(i<SANGMU_SLOTS){ enlist(x.p,'상무',from); ok.push(x.p);} else { x.p.mil=null; no.push(x.p);} });
    const mo=ok.filter(p=>p.team===G.user), mn=no.filter(p=>p.team===G.user);
    if(mo.length||mn.length)mail('운영팀','상무 합격자 발표',`${mo.length?`합격: ${mo.map(p=>p.name).join(', ')} (${dmd(from)} 입대)`:'합격자 없음'}${mn.length?'\n'+smNoTxt(mn,d):''}`,{imp:true,kind:'병역'});
    if(mo.some(p=>ovr(p)>=52))news('선수',`${tshort(G.user)} 주축 ${mo.find(p=>ovr(p)>=52).name} 상무 합격`,`전력 공백은 불가피하지만 1년 6개월 뒤 돌아올 자원입니다.`,-1); }
  try{ milRetWarn(d); }catch(e){}
  for(const p of Object.values(G.players)){ const m=p.mil; if(m&&m.until&&m.from===d){ p.e1=false; try{ ovsEnlCheck(p); }catch(e){} story(p,`${m.unit} 입대 (${dmd(m.from)})`,'mil'); milChron(p,'입대',m.unit,m.from,m.until); if(p.team===G.user)addLog(`${p.name} ${m.unit} 입대. 전역 예정 ${dmdY(m.until)}.`); } }
  const back={}; for(const p of Object.values(G.players)){ const m=p.mil; if(m&&m.until&&m.until<=d&&!m.done&&!m.exempt){ milChron(p,'전역',m.unit,m.from,m.until); if(p.team!=null)(back[p.team]=back[p.team]||[]).push(p); p.mil={done:true,unit:m.unit,pf:m.from,pu:m.until}; /* 지난 복무 기간: 그해 연봉 계산(payFrac)에 남긴다(검수 11-06). 날짜를 건너뛴 저장도 동일한 기간으로 한 번 정리한다. */ story(p,`${m.unit} ${milEnd(m.unit)}`,'mil'); if(p.team===G.user)mail('운영팀',`${p.name} ${milEnd(m.unit)}`,`${p.name}이(가) ${m.unit} 복무를 마치고 돌아왔습니다.${p.injOut>0?` 다만 아직 재활 중이라 ${injRetTxt(p)}까지는 뛸 수 없습니다.`:''} ${p.ys?'육성 명단':'정식 로스터'} 인원을 확인해 주세요.`,{kind:'병역',ref:p.id}); } }
  try{ ntDaily(d); }catch(e){ console.error(e); } /* 국가대표(아시안게임·올림픽·WBC·프리미어12): 84_national.js. 정원 정리보다 먼저: 입상 병역 특례로 복무 중 선수가 바로 전역해도 AI가 같은 날 68명에 맞춘다(2028 SEED 7 인천 69명) */
  for(const t of G.teams){ if(t.id===ME())continue; if(rosterN(t.id)>ROSTER_MAX)try{ trimRoster(t.id,ROSTER_MAX); }catch(e){} while(ysN(t.id)>YS_MAX){ const p=ysList(t.id).sort((a,b)=>relKeep(a)-relKeep(b))[0]; if(!p)break; toFree(p,'전역 후 육성 정원 초과',0,true); } }
  for(const tid in back)try{ entryUpgrade(+tid,back[tid],'전역'); }catch(e){} /* 전역한 주축은 당일 엔트리 교체를 검토한다(검수 11-09zx) */ try{captainReconcileAll();}catch(e){} }
/* 날짜별 합류·군 복무를 반영한 정원. 육성은 기존 ysN처럼 입단 예정 계약도 예약한다. */
function milRosterAt(tid,d,ys=false){ const y=dobj(d).y; return Object.values(G.players).filter(p=>p.team===tid&&!!p.ys===ys&&(ys||!(p.joinY>y))&&!milOn(p,d)&&(ys||!(p.frehab&&p.frehab!=='hold'))).length; }
/* 곧 군에서 돌아오는 우리 선수: 정식·육성 명단 각각 복귀한다. */
function milReturns(days,all=false){ return Object.values(G.players).filter(p=>p.team===G.user&&(all||!p.ys)&&milServing(p)&&p.mil.until>G.day&&p.mil.until<=G.day+days).sort((a,b)=>a.mil.until-b.mil.until); }
function milRetTxt(L){ return L.map(p=>`${p.name}(${posLabel(p)}, ${p.ys?'육성 · ':''}${dmdY(p.mil.until)})`).join(', '); }
/* 7일 안 전역 예정자는 매일 다시 확인한다. 같은 구단·같은 초과 전망은 한 번만 알린다. */
function milRetWarn(d){ if(G.unemp)return; const L=milReturns(7,true); if(!L.length)return;
  const n=rosterN(G.user); let pk=n, yp=ysN(G.user), pd=d, yd=d;
  for(let k=1;k<=7;k++){ const v=milRosterAt(G.user,d+k), yn=milRosterAt(G.user,d+k,true); if(v>pk){pk=v;pd=d+k;} if(yn>yp){yp=yn;yd=d+k;} }
  const need=Math.max(0,pk-ROSTER_MAX), yneed=Math.max(0,yp-YS_MAX); if(!need&&!yneed)return;
  const sig=JSON.stringify([G.user,L.map(p=>[p.id,p.mil.until,p.ys]),pk,yp,need?pd:null,yneed?yd:null]); if(G.milRetSeen===sig)return; G.milRetSeen=sig;
  mail('운영팀',`군 복귀 예정 ${L.length}명 · ${need?'로스터 '+need+'자리 부족':''}${need&&yneed?' · ':''}${yneed?'육성 '+yneed+'자리 부족':''}`,`앞으로 7일 안에 ${milRetTxt(L)}이(가) 전역해 소속 명단으로 돌아옵니다.\n\n${need?`지금 정식 ${n}명이고, 입단·입대·전역을 날짜별로 반영하면 ${dmd(pd)}에 ${pk}명(한도 ${ROSTER_MAX}명)이 됩니다. ${need}자리를 비워야 합니다.`:''}${yneed?` 육성선수는 ${dmd(yd)}에 ${yp}명(한도 ${YS_MAX}명)이 되어 ${yneed}자리를 비워야 합니다.`:''} 전역 뒤 한도를 넘으면 정리해야 날짜를 진행할 수 있습니다.`,{imp:true,kind:'병역',acts:[{l:'로스터 정리',a:'tab',v:'roster'}]}); }
function milAdviceTxt(ms){ const A=ms.map(p=>({p,a:milAdvice(p)})); const sec=(k,t)=>{ const L=A.filter(x=>x.a.k===k); return L.length?`[${t}]\n${L.map(x=>`${x.p.name}(${posLabel(x.p)}, ${x.p.age}세) - ${x.a.who}: ${x.a.why}`).join('\n')}`:''; };
  return ['코치진·스카우트 추천', sec('last','마지막 기회'), sec('go','지원 추천'), sec('hold','보류 의견')].filter(Boolean).join('\n\n'); }
function p28(ms){ const u=ms.filter(p=>p.age>=27); return u.length?`올해 안에 입대해야 하는 선수(27세 이상): ${u.map(p=>p.name).join(', ')}. 해를 넘기면 현역으로 입대합니다.\n\n`:''; }
function milNewYear(){ // 해가 바뀌면 28세 이상 미필은 현역 입대
  for(const p of Object.values(G.players)){ milInit(p); milProofFix(p); if(ovsWaitMil(p))continue; if(p.team==null||!milFree(p)||p.mil&&p.mil.app)continue; if(p.team!==ME()&&p.age>=20&&p.age<=24&&ovr(p)<40&&(p.pot||0)<MIL_KEEP_POT&&R()<.22){ enlist(p,'현역',dnum(G.year,1,20)); continue; } /* 일찍 현역으로 보내는 건 기대가 낮은 선수만. 잠재력 높은 유망주는 상무를 노린다(고양스톰 20년차 11-16) */ if(p.age>=28){ enlist(p,'현역',dnum(G.year,1,20)); if(p.team===G.user)mail('운영팀',`${p.name} 현역 입대 예정 · ${dmd(dnum(G.year,1,20))}`,`${p.name}이(가) 28세가 되어 입대 연기 한도를 넘겼습니다. ${dmd(dnum(G.year,1,20))}에 현역으로 입대합니다. 1년 6개월 뒤 돌아오지만 기량이 떨어질 수 있습니다.`,{imp:true,kind:'병역',ref:p.id}); } } }
/* 해외 복귀 2년 유예 중 병역(카페 11-21 FC서울 제안): 국내 구단을 거치지 않고 해외로 갔다 돌아온 선수(ovsWait, KBO 규약 107조)는 유예 기간에 드래프트를 기다리며 입대하는 게 보통이다.
   돌아온 뒤 첫 새해에 미필이면 1월 20일 현역으로 입대한다(소속 구단이 없어 상무는 지원할 수 없다: 상무 합격은 구단 소속 선수만, milDaily). 1년 6개월 복무는 유예 기간 안(드래프트 9월 중순 전 7월)에 끝나고,
   전역하면 군필로 그해 신인 드래프트에 나온다(10_draft). 복무하는 동안 해외 복귀 트라이아웃 명단에서는 빠진다. 소속 없는 선수라 우리·AI 구별이 없고 난수를 쓰지 않는다.
   유예가 끝나는 해(ovsWait<=올해)에 아직 미필이면(예전 저장·늦게 돌아온 경우) 예전처럼 드래프트 명단에 오를 때 '유예 기간 병역 이행'으로 처리한다 */
function ovsWaitMil(p){ if(!p||p.team!=null||p.foreign||p.retired||p.prospect||!p.ovsWait||p.ovsWait<=G.year||!milFree(p)||(p.mil&&p.mil.app))return false;
  const from=Math.max(G.day+1,dnum(G.year,1,20)); if(from+MIL_DAYS>=dnum(p.ovsWait,9,1))return false; /* 드래프트(9월 중순) 전에 전역하지 못하면 입대시키지 않는다 */
  enlist(p,'현역',from); p.mil.ovsW=p.ovsWait; story(p,`해외 복귀 유예 기간(${p.ovsWait}년 신인 드래프트까지)에 병역 이행`,'mil'); return true; }
/* 2군 월간 리포트: 5~9월 1일 육성팀 보고 */
function futuresReport(){ if(G.unemp)return; const y=G.year; const all=Object.values(G.players).filter(p=>p.team===G.user&&!(p.joinY>y)&&!p.foreign), ps=playersOf(G.user).filter(p=>!p.foreign&&!p.e1); /* 성적에는 상무·대표팀 차출·콜업 선수를 포함한다. 구단 훈련·콜업 후보는 현재 구단에 있는 선수만. */
  const B=all.filter(p=>!p.isP).map(p=>({p,h:seasonTotalT(p,y,'퓨처스',G.user)})).filter(x=>x.h&&x.h.pa>=40).map(x=>({...x,v:bRate(x.h).ops})).sort((a,b)=>b.v-a.v).slice(0,3);
  const P=all.filter(p=>p.isP).map(p=>({p,h:seasonTotalT(p,y,'퓨처스',G.user)})).filter(x=>x.h&&x.h.outs>=45).map(x=>({...x,v:pRate(x.h).era})).sort((a,b)=>a.v-b.v).slice(0,3);
  const base=G.fut0&&G.fut0.y===y?G.fut0.m:{}; const up=ps.filter(p=>base[p.id]!=null).map(p=>({p,d:ovr(p)-base[p.id]})).filter(x=>x.d>=1).sort((a,b)=>b.d-a.d).slice(0,3);
  const rk=slotRanks(G.user); const call=ps.filter(canUp).map(p=>{ const k=pSlot(p); const sl=rk[k]; const worst=sl&&sl.ps&&sl.ps.length?Math.min(...sl.ps.map(q=>ovr(q))):0; return {p,k,gap:ovr(p)-worst}; }).filter(x=>x.gap>=-1).sort((a,b)=>b.gap-a.gap).slice(0,2);
  const L=[]; if(B.length)L.push('2군 타격: '+B.map(x=>`${x.p.name}(${posLabel(x.p)}, OPS ${fmt3(x.v)}, ${x.h.pa}타석${x.p.e1?', 1군 콜업':''})`).join(', '));
  if(P.length)L.push('2군 투구: '+P.map(x=>`${x.p.name}(${posLabel(x.p)}, ERA ${x.v.toFixed(2)}, ${ipStr(x.h.outs)}이닝${x.p.e1?', 1군 콜업':''})`).join(', '));
  if(up.length)L.push('올해 눈에 띄게 성장: '+up.map(x=>`${x.p.name}(+${x.d.toFixed(1)})`).join(', '));
  { const cv=ps.filter(p=>p.pconv).map(p=>`${p.name}(${POSK[p.pconv.pos]} 숙련 ${Math.round(posExp(p,p.pconv.pos))}/90${p.fuse&&p.fuse.y===y&&p.fuse.pos[p.pconv.pos]?`, 2군에서 그 자리 ${p.fuse.pos[p.pconv.pos]}경기`:''})`); if(cv.length)L.push('포지션 전환 훈련: '+cv.join(', ')); }
  { const s2=ps.filter(p=>p.isP&&rpPlanOf(G.user,p)==='sp2').map(p=>{ const h=seasonTotalT(p,y,'퓨처스',G.user); return `${p.name}(${h?`${h.gs||0}선발 ${ipStr(h.outs)}이닝 ERA ${pRate(h).era.toFixed(2)}`:'등판 전'})`; }); if(s2.length)L.push('2군 선발 수업: '+s2.join(', ')); }
  if(call.length)L.push('1군 콜업 후보: ' /* 실제 콜업과 같은 조건(재등록 대기·선발 수업·출장 정지 제외, 검수 11-09zi) */+call.map(x=>`${x.p.name}(${posLabel(x.p)}) — 1군 같은 자리 선수와 비슷하거나 낫습니다`).join(', '));
  if(!L.length)return; /* 콜업 후보만 있는 달도 보낸다(검수 11-09zx) */
  mail('육성팀',`${dobj(G.day).m}월 2군 리포트`,`육성팀입니다. 이번 달 2군 현황을 보고드립니다.\n\n${L.join('\n\n')}\n\n1군 기용은 감독 권한입니다. 콜업 후보는 감독에게 건의하거나 출전 기회를 약속하는 면담으로 밀어줄 수 있습니다.`,{kind:'육성',acts:[{l:'선수 육성',a:'goWork',v:'2군연수'}]}); }
/* 올해 시작 시점 능력(성장 표시용)과 매달 팀 성장 기록 */
function ovrSnap(){ if(G.unemp)return; G.ovr0={y:G.year,m:Object.fromEntries(playersOf(G.user).concat(Object.values(G.players).filter(p=>p.team===G.user&&p.joinY>G.year)).map(p=>[p.id,ovr(p)]))}; }
function growSnap(){ if(G.unemp)return; const tid=G.user; const pr=playersOf(tid).filter(p=>p.age<=24&&!p.foreign).map(p=>{ try{ const r=scoutReport(p); return r.ofp??r.cur??ovr(p); }catch(e){ return ovr(p); } }).sort((a,b)=>b-a).slice(0,10); const o=dobj(G.day);
  (G.tgrow=G.tgrow||[]).push({y:o.y,m:o.m,r1:+teamRating(tid).toFixed(2),pot:pr.length?+(pr.reduce((a,b)=>a+b,0)/pr.length).toFixed(2):0,tid}); G.tgrow=G.tgrow.filter(x=>x.tid===tid).slice(-60); }
function milWarn(){ const L=domestic(G.user).filter(p=>{ milInit(p); return milFree(p)&&!(p.mil&&(p.mil.app||p.mil.until))&&p.age>=27; }); if(!L.length)return;
  stop('병역',`해가 바뀌면 현역으로 입대하는 선수(27세 미필): ${L.map(p=>`${p.name}(${posLabel(p)}, 능력 ${dvo(p)})`).join(', ')}. 1월 20일 입대해 1년 6개월 동안 빠집니다. 대체 선수를 미리 구하세요.`,L[0].id); }
/* 올림픽 */
const olyYear=y=>y>=2028&&(y-2028)%4===0;
/* 올림픽 명단·결과는 국가대표(84_national.js)로 옮겼다 */

/* 병역 상태 한 줄(사용자 피드백 11-05: 상무 복무 중인 선수가 검색표에서 군필·면제로 보였다). k: free 미필 · svc 복무 중·입대 예정 · done 군필·면제 */
function milState(p){ if(p.foreign)return {k:'done',l:'-'}; const m=p.mil; if(m&&m.until&&!m.done){ if(m.from<=G.day&&m.until>G.day)return {k:'svc',l:`${m.unit||'복무'} 중 · ${dmdY(m.until)} ${milEnd(m.unit)}`}; if(m.from>G.day)return {k:'svc',l:`입대 예정 · ${dmdY(m.from)}`}; } return milFree(p)?{k:'free',l:'미필'}:{k:'done',l:'군필·면제'}; }

/* 실제 입대·복귀만 구단 연대기에 남긴다. 예약·취소는 소속 이력이 아니다. */
function milChron(p,kind,unit,from,until){ if(!p||p.team==null)return; chron('mil',`${p.name} ${unit} ${kind} · 복무 ${dmd(from)}~${dmdY(until)}${kind==='입대'?' · 전역 예정':''}`,p.id,p.team,{source:'mil:'+p.id+':'+from+':'+kind}); }

/* 사회복무요원(카페 11-20 요청): 군 미필 국내 선수가 팔꿈치 인대 재건(토미존)처럼 재활이 300일(MIL_SOC_INJ) 넘게 걸리는 큰 수술을 받으면
   현역·상무 대신 사회복무요원으로 복무한다(실제: 수술 뒤 병역판정 신체검사 4급 → 보충역 사회복무요원, 복무 21개월).
   복무는 다친 날 시작해 재활과 겹친다. 복무 중에는 상무·현역처럼 로스터에서 빠지고(milServing), 소집 해제와 재활이 모두 끝나야 경기에 나선다.
   대상: 소속 구단이 있는 국내 미필 선수, 27세 이하(28세면 이미 현역 입대 대상). 상무 지원 중이면 지원을 거두고, 아직 입대 전인 예약(상무 합격·현역 예약)은 사회복무로 바꾼다.
   이미 복무 중·군필·면제는 그대로. 우리 구단·AI 구단 같은 규칙, 난수 없음 */
const MIL_SOC='사회복무요원', MIL_SOC_DAYS=639, MIL_SOC_INJ=300; let MIL_SOC_OFF=0; /* 새 게임 시작 세계를 만드는 동안(buildWorld)은 0보다 크다: 사전 시즌 부상은 사회복무로 바꾸지 않는다 */ /* 639일 = 상무·현역 548일(18개월)과 같은 비율의 21개월 */
const milEnd=u=>u===MIL_SOC?'소집 해제':'전역';
function milSocOk(p,k,days){ const I=k&&INJ[k]; if(MIL_SOC_OFF>0||!p||p.foreign||p.team==null||!I||!I.surg||!(days>=MIL_SOC_INJ)||p.age>27)return false;
  const m=p.mil; if(!m)return true; if(m.done||m.exempt)return false; if(m.until)return m.from>G.day; /* 입대 전 예약만 바꾼다 */ return true; }
function milSocial(p,k,days){ if(!milSocOk(p,k,days))return false; const m=p.mil, I=INJ[k];
  if(m&&m.until){ try{ milNegBack(p,m); }catch(e){} try{ ovsEnlBack(p,m); }catch(e){} } /* 잡혀 있던 입대 예약을 거둔다(연봉 협상 상태도 예약 전으로) */
  const was=m&&m.until?`${m.unit} 입대 예정(${dmdY(m.from)})이었지만 `:m&&m.app?'상무 지원을 거두고 ':'';
  p.mil=null; enlist(p,MIL_SOC,G.day+1,MIL_SOC_DAYS); p.mil.soc=k; /* soc: 사회복무로 바뀐 수술. 복무는 다음 날 시작(입대일 처리 milDaily가 한 번만 엔트리·연대기를 처리) */
  if(p.team===G.user)mail('운영팀',`${p.name} 사회복무요원 복무 · ${dmdY(p.mil.until)} 소집 해제`,`${p.name}(${posLabel(p)}, ${p.age}세)이(가) ${I.n}을(를) 받아 병역판정 신체검사에서 보충역 판정을 받았습니다. ${was}현역·상무 대신 사회복무요원으로 복무합니다.\n\n복무 1년 9개월은 내일부터 시작해 재활과 함께 갑니다. 복무 중에는 로스터에서 빠지고, ${dmdY(p.mil.until)} 소집 해제와 재활(${injRetTxt(p)} 예상)이 모두 끝나야 경기에 나섭니다. 복무를 마치면 군필이 됩니다.`,{imp:true,kind:'병역',ref:p.id,acts:[{l:'병역 관리',a:'go',v:'staff:mil'}]});
  return true; }
/* 상무 합격 심사의 실적: 상무는 퓨처스리그 팀이라 2군 기록을 주로 본다(사용자 11-11). 올해·지난해 퓨처스 합계(게임 기준값)
   타자 100타석↑: (OPS-.700)×20, 투수 20이닝↑: (4.50-ERA)×1.5 (각 -4~+6) · 기록이 거의 없으면 -4 · 2군 출장 30경기마다 +1(최대 +3) · 1군 경험 30경기마다 +1(최대 +2) */
function smExp(p){ const y=G.year, F={}; for(const yy of [y,y-1]){ const h=seasonTotal(p,yy,'퓨처스'); if(h)for(const k in h)if(typeof h[k]==='number')F[k]=(F[k]||0)+h[k]; }
  let s=0; if(p.isP){ const o=F.outs||0; if(o>=60){ const era=(F.er||0)*27/o; s+=clamp((4.5-era)*1.5,-4,6); } else if(o<30)s-=4; }
  else { const pa=F.pa||0; if(pa>=100){ try{ s+=clamp((bRate(F).ops-.7)*20,-4,6); }catch(e){} } else if(pa<30)s-=4; }
  s+=Math.min(3,(F.g||0)/30); const g1=sum((p.hist||[]).filter(h=>h.lvl==='1군'&&!h.y2).map(h=>h.g||0)); s+=Math.min(2,g1/30); return s; }
/* 병역 특례·군필 근거 되찾기(카페 11-27: 아시안게임 금메달 특례를 받은 선수가 해외에 6년 다녀온 뒤 31세에 현역 입대 예정). 난수 없음, 몇 번 불러도 같다.
   근거: 이야기 기록의 '병역 특례(체육요원)'·전역·소집 해제·유예 기간 병역 이행, 또는 수상 기록의 올림픽 메달(3위 이내 특례)·아시안게임 금메달(그해 특례가 인정됐을 때만, 여론 기록으로 판단 못 하면 쓰지 않는다).
   근거가 있는데 미필(상무 지원·입대 예약 포함)로 남은 선수만 고친다. 이미 복무 중인 선수는 특례 조기 전역(ntResult와 같은 모양) */
function agExOnYear(y){ const S=G&&G.agEx, L=(S&&Array.isArray(S.log)?S.log:[]).filter(e=>e&&Number.isFinite(e.y)&&(e.k==='on'||e.k==='off')).sort((a,b)=>a.y-b.y);
  if(L.length>=12&&y<=L[0].y)return null; /* 오래된 기록이 잘려 그해 상태를 알 수 없다 */
  if(G.agExOff&&!L.some(e=>e.k==='off'&&e.y===G.agExOff))return y<=G.agExOff; /* 옛 저장(여론 기록 전): 멈춘 해 대회까지는 인정 */
  let on=true; for(const e of L)if(e.y<y)on=e.k==='on'; return on; } /* off는 그해 대회 뒤(다음 대회부터), on은 그해 12월(다음 해 대회부터) */
function milProofOf(p){ if(!p||p.foreign)return null; const S=Array.isArray(p.story)?p.story:[];
  for(const s of S)if(s&&s.k==='mil'&&typeof s.t==='string'&&s.t.includes('병역 특례(체육요원)'))return {k:'exempt',t:s.t};
  for(const l of Array.isArray(p.aw)?p.aw:[]){ const m=typeof l==='string'&&/^(\d{4}) (올림픽 (금|은|동)메달|아시안게임 금메달)$/.exec(l); if(m&&(m[3]||agExOnYear(+m[1])===true&&!S.some(s=>s&&typeof s.t==='string'&&s.t.startsWith(l+' · 병역 특례 불인정'))))return {k:'exempt',t:l}; }
  for(const s of S)if(s&&s.k==='mil'&&typeof s.t==='string'&&(/^(상무|현역|사회복무요원) (전역|소집 해제)$/.test(s.t)||s.t.startsWith('유예 기간 2년 동안 병역 이행')))return {k:'done',t:s.t};
  return null; }
/* A salary preview needs the corrected paid dates, without reversing
   an enlistment, touching a negotiation or sending the cancellation mail. */
function milProofPlan(p,day){
  const m=p&&p.mil;
  if(!p||p.foreign||m&&(m.done||m.exempt))return null;
  const pr=milProofOf(p); if(!pr)return null;
  const mil=pr.k==='exempt'?{exempt:true}:{done:true};
  if(m&&m.until&&m.from!=null&&m.from<=day&&m.until<=day)
    return {pr,past:true,mil:{...mil,unit:m.unit,pf:m.from,pu:m.until}}; /* keep actual service dates for payroll */
  if(m&&m.until&&m.from<=day&&m.until>day)
    return pr.k==='exempt'?{pr,early:true,mil:{...mil,unit:m.unit,pf:m.from,pu:day}}:null;
  return {pr,mil};
}
function milProofFix(p){
  const plan=milProofPlan(p,G?.day); if(!plan)return false;
  const m=p.mil,{pr}=plan;
  if(plan.past){ p.mil=plan.mil; return true; }
  if(plan.early)milChron(p,'조기 전역',m.unit,m.from,G.day);
  else if(m&&m.until){ try{ withRng(rngHash('milProofFix',p.id,m.from),()=>{ milNegBack(p,m); ovsEnlBack(p,m); }); }catch(e){} }
  p.mil=plan.mil;
  if(p.team===G.user&&!G.unemp&&m&&m.until){ const who=`${p.name}은(는) ${pr.t} 기록이 있어 ${pr.k==='exempt'?'병역 특례(체육요원) 대상':'군필'}입니다.`; /* 12-18 QC: service already started -> early discharge with the real dates; cancel text only when service never started */
    if(plan.early)mail('운영팀',`${p.name} 병역 기록 정정 · 조기 전역`,`${who} ${m.unit} 복무(${dmdY(m.from)} 입대)를 ${dmdY(G.day)}에 조기 전역으로 마쳤습니다. 원래 전역 예정일은 ${dmdY(m.until)}였습니다.`,{kind:'병역',ref:p.id});
    else mail('운영팀',`${p.name} 병역 기록 정정 · 입대 취소`,`${who} 잘못 잡혀 있던 ${m.unit} 입대 예정(${dmdY(m.from)})을 취소했습니다.`,{kind:'병역',ref:p.id}); }
  return true; }
function milProofSweep(){ let n=0; if(!G||!G.players)return 0; for(const p of Object.values(G.players))if(milProofFix(p))n++;
  for(const a of G.abroad||[]){ if(!a||a.back||a.foreign||a.cand||!a.pj)continue; let q=null; try{ q=JSON.parse(a.pj); }catch(e){} if(q&&!q.foreign){ const plan=milProofPlan(q,G.day); if(plan){ q.mil=plan.mil; a.pj=ovsPj(q); n++; } } } return n; } /* 12-18 QC: overseas copies with a wrong reservation get the same correction. Copy only: no domestic negotiation, overseas-program or mail side effects; RNG-free and idempotent (the corrected mil is done/exempt) */
const _captainEnlist=enlist;enlist=function(...args){const r=_captainEnlist(...args);try{captainReconcile(args[0]?.team);}catch(e){}return r;};
/* ===== cafe 12-18: 2군 lines played for the service team (상무) =====
 New lines: applyFarm/futBat/futPit write a serving 상무 player's games to his own line h.milT='상무' (h.sv is saves) (parent club id kept in h.t, so club totals and
 seasonRows by club are unchanged). The pre-start world (WORLD_BUILD) keeps the old merged line. Older lines (old saves, pre-start world) are read
 from the service period: p.mil from/until (pf/pu after discharge), else the story lines '상무 입대 (..)' and '상무 전역' (day d).
 A season's futures window is 3/1~10/31 (this year: up to today). Wholly inside the service -> the service team; partly -> mix (one old line holds
 both service and parent-club games and cannot be split: shown as both clubs). Read only, no RNG. Archive rows keep milT / milM (mix). */
const MIL_TEAM_U=new Set(['상무']);
function futSv(p){ if(WORLD_BUILD>0||!p||!milServing(p))return undefined; const u=milPeriod(p).unit; return MIL_TEAM_U.has(u)?u:undefined; }
function milSpan(p){ const m=milPeriod(p); if(m)return m; const S=(p&&p.story)||[]; let from=null,until=null,unit=null;
  for(const s of S){ if(!s||s.k!=='mil'||typeof s.t!=='string'||!Number.isFinite(s.d))continue; let r=/^(\S+) 입대 \(/.exec(s.t); if(r&&MIL_TEAM_U.has(r[1])){ from=s.d; unit=r[1]; until=null; continue; } r=/^(\S+) 전역$/.exec(s.t); if(r&&r[1]===unit&&from!=null)until=s.d; }
  return from!=null&&until!=null&&until>from?{from,until,unit}:null; }
function histSvc(p,h){ if(!h||h.lvl!=='퓨처스')return null; if(h.milT)return {sv:h.milT}; if(h.milM)return {sv:h.milM,mix:1}; if(h.y2||h.src==='import'||!p)return null;
  if((p.hist||[]).some(x=>x&&x!==h&&x.lvl==='퓨처스'&&x.y===h.y&&x.milT))return null; /* the season already has a service line: this one is the parent club's */ const m=milSpan(p); if(!m||!MIL_TEAM_U.has(m.unit))return null; const y=+h.y; if(!Number.isInteger(y))return null;
  const w0=dnum(y,3,1), w1=y===G.year?Math.min(G.day,dnum(y,10,31)):dnum(y,10,31); if(w1<w0||m.until<=w0||m.from>w1)return null;
  if(m.from<=w0&&m.until>w1)return {sv:m.unit};
  const U=p.flSmUse; if(U&&U.y===y&&U.from===m.from&&(h.g||0)>0&&(U.g||0)>=(h.g||0))return {sv:m.unit}; /* every game of the line was a 상무 game (counted since 12-04) */
  return {sv:m.unit,mix:1}; }
/* old saves: a serving 상무 player's current-season 2군 line wholly inside the service becomes the service line, so new games join it. Idempotent, no RNG */
function milSvRowMigrate(){ if(!G||!G.players)return; for(const p of Object.values(G.players)){ if(!p||!p.hist||p.team==null||!milServing(p)||!MIL_TEAM_U.has(milPeriod(p).unit))continue;
  for(const h of p.hist){ if(!h||h.lvl!=='퓨처스'||h.milT||h.milM||h.y2||h.src==='import'||h.y!==G.year)continue; if(p.hist.some(x=>x!==h&&x.lvl==='퓨처스'&&x.y===h.y&&x.t===h.t&&x.milT))continue; const S=histSvc(p,h); if(S&&!S.mix)h.milT=S.sv; } } }
