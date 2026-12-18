/* 다른 구단의 예비 FA 대우: 팀 연봉 상위 핵심이고 붙잡을 생각이 있으면 프리미엄을 얹는다(돈 사정이 나쁘면 못 한다) */
/* 연봉 여유가 있는 AI 구단은 잘한 선수 연봉을 후하게 올려 준다(연봉 목표에서 모자란 만큼, 최대 +35%). 보류 선수 연차별 상한(preCap)은 넘지 않는다 */
function aiPayGen(p){ if(p.newSal==null||p.foreign||p.faC||p.ext)return; const t=team(p.team); if(!t)return; const k=faRoomPush(t); if(k<=1)return; let w=0; try{ const h=seasonTotal(p,G.year,'1군'); w=h?warOf(h,p):0; }catch(e){} if(w<.8)return;
  const cap=p.svc<faSvc(p)?Math.max(p.sal,preCap(p)):Math.max(p.sal,700); p.newSal=vetRenewLimit(p,round5(Math.min(cap,p.newSal*(1+(k-1)*.9*clamp(w/2,.4,1))))); }
function aiPreFA(p){ if(!preFA(p)||p.newSal==null)return; const t=team(p.team); if(!t||t.cash<-3000||p.age>=33)return;
  const ps=domestic(p.team).filter(q=>!q.ys); const rk=ps.filter(q=>ovr(q)>ovr(p)).length+1; if(rk>8||ovr(p)<52)return;
  if(p.newSal<preCap(p)){ R(); /* 예전 무작위 판정 자리: 난수 순서만 지킨다 */ if(!aiPreFAWant(t,p,rk))return; p.newSal=preFAPremium(p,p.newSal); p.mor=clamp((p.mor??60)+3,0,100); p.prem=G.year; } }
/* 예비 FA 웃돈을 줄까(AI 판단 점검 #6): 사용자가 웃돈 버튼을 누를 때 따지는 것과 같다. 다시 잡을 뜻이 있는 선수(계획에 맞는 나이·팀 내 순위)에게만 준다.
   긴축은 주지 않는다. 유망주 수집은 28세 이하 상위 5위만. 우승 도전·흥행은 상위 8위, 그 밖은 상위 5위 */
function aiPreFAWant(t,p,rk){ const pl=planOf(t); if(pl==='tight')return false; if(pl==='build')return p.age<=28&&rk<=5; return rk<=(pl==='win'||pl==='star'||t.mode==='contend'?8:5); }
/* AI도 같은 다음 시즌 규정으로 재계약 명단을 정리한다. 새로 발견한 위반은 주 난수를 쓰지 않는다. */
/* 외국인 계약 종료는 구단의 운영 주체와 무관하게 같은 이동·권리·국내 시장 처리를 따른다. */
function fForeignEnd(p,tid,free){ if(!p||p.team!==tid)return null;free=!!(free||p.fRel);const mkt=free&&ovr(p)>=50&&p.age<=34;if(tid===ME())addLog(`외국인 선수 ${p.name}와(과) 재계약하지 않았습니다(${!free?'보류권 유지: 5년간 국내 다른 구단 입단 불가':mkt?'보류권 해제: 다른 구단과 계약 가능':'보류권은 풀었지만 국내에서 찾는 구단이 없어 해외로 떠났습니다'}).`);
  mvLog('외국인 계약 종료',p,tid,null,!free?'재계약 결렬 · 보류권 유지(5년)':mkt?'재계약 결렬 · 보류권 해제 · 다른 구단과 계약 가능':'재계약 결렬 · 보류권 해제 · 국내 활동 종료');delete p.ovsOffer;if(free)foResRelease(p,tid);
  if(mkt){delete p.newSal;delete p.fInc;delete p.fRel;delete p.fleft;delete p.fCtY;delete p.fMulti;delete p.kept;termsClear(p);p.team=null;p.e1=false;p.fsrc='agent';p.fday=G.day;p.fpub=G.day;p.fExitD=G.day;p.ask=round5(fAsk(p));p.ask0=p.ask;G.fmarket=Array.from(new Set((G.fmarket||[]).concat(p.id)));wire('외국인',`${tshort(tid)}, ${p.name} 보류권 해제. 다른 구단과 계약 가능`,{tid,ref:p.id});}else{if(!free)foResAdd(p,tid);dropP(p.id);}return {free,mkt}; }
function fAiReOut(w,free){return fForeignEnd(w,w.team,free);}

function fAiReCut(tid,sy,over){ if(typeof affForeignCutK!=='function')return false; const q=foreignOf(tid).filter(x=>x.foreign==='용병'&&x.fCtY===sy&&x.affCutY!==sy&&affForeignCutK(x,tid)>0).sort((a,b)=>affClub(b,tid)-affClub(a,tid)||a.id-b.id)[0]; if(!q)return false;
  const k=affForeignCutK(q,tid), s0=q.sal, s1=round5(Math.max(s0*(1-k),s0-over)); q.affCutY=sy; if(!(s1<s0))return false; q.sal=s1; q.newSal=s1; try{ affCutNews(q,tid,s0,s1); }catch(e){} return true; }
function fAiRePrune(tid,sy){ const before=foreignOf(tid).filter(x=>x.foreign==='용병'),weak=[...before].sort((a,b)=>ovr(a)-ovr(b))[0];
  /* 기존 보장 연봉 초과 분기의 난수 한 자리는 그대로 소비한다. 새 인센티브·정원 위반은 고정 해시로 판단한다. */
  const oldCap=(fNewBonus(tid)?100*USD:0)+Math.round(F_TOTAL_CAP*(lgRuleNow().fcap||1)*fEcoK())+Math.round(10*USD*fEcoK())*sum(playersOf(tid).filter(x=>x.foreign==='용병').map(x=>x.rsy||0));
  const oldOver=sum(before.map(x=>x.sal))>oldCap,draw=oldOver&&weak&&ovr(weak)>=55&&weak.age<=33?R():null;
  for(let n=0;n<before.length;n++){ const L=fReRoster(tid,sy),f=fYBInfo(tid,L,sy); if(!f.over&&!f.mix)break; if(f.over&&!f.mix&&fAiReCut(tid,sy,f.over)){ n--; continue; } /* 12-12 (84e): a loyal favourite takes a cut first, like ours (foReFloor) */ const yb=L.filter(x=>x.foreign==='용병'),np=yb.filter(x=>x.isP).length,kind=np>=f.max?true:yb.length-np>=f.max?false:null;
    const w=yb.filter(x=>kind==null||x.isP===kind).sort((a,b)=>ovr(a)-ovr(b))[0]; if(!w)break; const q=G.players[w.id],v=n===0&&weak&&w.id===weak.id&&draw!=null?draw:hn('fReRule'+sy+':'+tid,w.id); fAiReOut(q,ovr(q)>=55&&q.age<=33&&v<.5); } }
/* Why a club foreigner is not up for renewal this winter (null = renewal target). Shared by contractStart and the opening-prep screen (12-17).
   new: signed for next season (검수 11-09zl) · ct: next season already fixed · multi: inside a 2-year deal */
function fRenewSkip(p){ if(p.fy>G.year)return 'new'; if(p.fCtY>G.year)return 'ct'; if(p.fMulti>G.year)return 'multi'; return null; }
function fRenewDue(p){ return !!p&&!!p.foreign&&p.team!=null&&!(p.joinY>G.year)&&!fRenewSkip(p); }
function contractStart(){
  const ended=[], foreignEnd=[], aiSal=[];
  for(const p of Object.values(G.players)){
    if(p.team==null||p.joinY>G.year)continue;
    if(p.foreign){ const sk=fRenewSkip(p); if(sk&&sk!=='multi')continue; } /* fRenewSkip: also the opening-prep screen's renewal list (12-17) */
    if(p.foreign&&p.fMulti>G.year){ p.rsy=(p.rsy||0)+1; continue; } /* 2년 계약 중인 외국인은 이번 겨울 재계약 없이 같은 연봉(커뮤니티 요청 11-07) */
    if(p.foreign){ p.newSal=newSalary(p); if(p.team===ME())foreignEnd.push(p.id); else { const pf=perfOf(seasonTotal(p,G.year,'1군'),p.isP); if(p.age>=35||pf==null||pf<52||ovr(p)<(p.foreign==='아시아'?48:54)){ fForeignEnd(p,p.team,!!p.fRel); } /* 재계약하지 않으면 우리와 같이 보류권을 남긴다(검수 11-09zzb) */ /* 성적이 평범하거나 국내 주전급보다 약한 외국인은 놓고 시장에서 더 나은 선수를 찾는다 */ else { p.sal=p.newSal; p.rsy=(p.rsy||0)+1; p.fCtY=G.year+1; if(p.foreign==='용병')fAiRePrune(p.team,G.year+1); } } continue; }
    if(p.faC)continue;
    if(p.ctEnd==null&&p.lastFA!=null)p.ctEnd=G.year; /* 예전 저장본: 끝난 FA 계약 연봉이 그대로 남아 있으면 한 번 시장가로 */
    p.newSal=newSalary(p); if(p.team===ME())ended.push(p.id); else /* 야인이면 전 구단도 AI가 처리(검수 11-09zx) */ { aiPreFA(p); aiPayGen(p); aiSal.push(p); } /* AI 연봉 협상은 올해 협상 기준(G.contract.y)이 선 뒤에(계약 2단계) */
  }
  G.contract={y:G.year,tid:G.user,ended,foreignEnd,foreignDrop:[],released:[],done:false}; for(const id of foreignEnd)initPers(G.players[id]); salTalkInit();
  /* Perf 12-05f: every AI ask prices the market, which re-added each club's cap payroll (all players, franchise tag) for every player (~10 clubs x 600 players).
     Club payrolls are kept for the loop; only the negotiating player's club is recomputed after his salary is set (same values as before). Depth is not kept (dep: no cache). */
  const C0=_faPC; _faPC={k:null,g:null,pay:new Map(),dep:{get(){},set(){},clear(){}}};
  try{ pofHold(()=>{ for(const p of aiSal){ const tid=p.team; let r=null; try{ r=aiSalNeg(p); }catch(e){} if(r&&r.st==='hold'&&(p.team!==G.user||G.unemp))holdStart(p,r.sal,r.ask,true); else { applyRenewalPay(p,r?r.sal:p.newSal,G.year); delete p.newSal; } if(_faPC){ _faPC.pay.delete(tid); _faPC.pay.delete(p.team); } } }); } /* club lists are fixed here: a salary or hold never moves a player (pofHold) */
  finally{ _faPC=C0; } /* AI도 같은 요구·판정으로 협상하고, 차이가 크면 미계약(계약 2단계) */
  /* AI 구단: 기량이 크게 떨어진 고액 연봉 베테랑은 정리한다 */
  for(const t of G.teams){ if(t.id===ME())continue; /* 야인 기간에는 AI가 맡은 전 소속 구단도 정리한다 */ for(const p of domestic(t.id)){ if(p.age>=32&&retO(p)<VET_REL_O&&p.sal>=800&&!p.ys){ wire('방출',`${tname(t.id)}, 베테랑 ${p.name} 방출`,{tid:t.id,ref:p.id}); const c=relCost(p).tot; payOut(t.id,c,'rel'); /* 일반 방출과 같은 보장계약 정산(검수 11-09g) */ if(relGoFree(p))toFree(p,`${tname(t.id)}에서 방출`,c); else retireOut(p,`${tname(t.id)}에서 방출된 뒤 은퇴`); } } }
  for(const t of G.teams) if(t.id!==ME()) trimRoster(t.id,60);
  for(const t of G.teams)fAiReYB(t.id,G.year+1); /* 카페 11-21: AI 아시아쿼터 재계약 → 일반 외국인 */
  for(const t of G.teams)fAqTrim(t.id,G.year+1);
  refreshFMarket(12,99);
  if(!G.unemp){ stop('연봉',`연봉 협상이 시작되었습니다. 국내 선수 ${ended.length}명의 구단 산정안(직전 시즌 성적 기준)과 외국인 선수 ${foreignEnd.length}명의 재계약안이 올라왔습니다. 1월 31일까지 계약하세요.`); if(G.mail[0])G.mail[0].auto=foreignEnd.length?['sal','fre']:['sal']; }
}
/* 외국인 재계약: 잘한 선수는 더 달라고 한다. 3명 총액 한도(400만 달러 + 재계약 연차당 10만 달러)를 넘으면 확정할 수 없다 */
/* 계약 대상 시즌의 실제 잔류 명단. 합의·제시 조건은 복사본에 반영해 조회가 저장을 바꾸지 않는다. */
function fReRoster(tid,sy,C=G.contract){ const active=C&&!C.done&&(C.tid??G.user)===tid&&C.y+1===sy,FE=new Set(active?C.foreignEnd||[]:[]),FD=new Set(active?C.foreignDrop||[]:[]); return foreignOf(tid).filter(p=>!FD.has(p.id)&&!(p.joinY>sy)).map(p=>{ if(!FE.has(p.id)||p.fCtY>=sy)return p; const agreed=!!(C.fre&&C.fre[p.id]&&C.fre[p.id].ok),inc=p.fInc||0,opt=inc>0?{a:inc,from:sy,until:sy,c:optCrit(p)}:agreed?null:p.opt; return {...p,sal:p.newSal??p.sal,rsy:(p.rsy||0)+1,opt,ctT:opt?tid:p.ctT}; }); }
function fReCapInfo(){ const C=G.contract; return C?fYBInfo(G.user,fReRoster(G.user,C.y+1,C),C.y+1):null; }
function fReMixBad(){ const f=fReCapInfo(); return !!(f&&f.mix); }
/* 우리 아시아쿼터 선수를 재계약 때 일반 외국인으로(카페 11-21 전자포·구단주 보충): KBO 일반 외국인 슬롯은 국적 제한이 없다. 일반 외국인 재계약이 되면 아시아쿼터 상한 대신 일반 규정(3명 정원·구성·총액 한도)을 따르고, 아시아쿼터 자리는 비어 다른 선수를 데려올 수 있다.
   요구액은 일반 외국인 재계약 산정(newSalary)과 일반 외국인 몸값(fAsk) 가운데 큰 쪽: 아시아쿼터 상한이 없어지니 일반 외국인 수준으로 다시 부른다. 다음 시즌 일반 외국인 자리가 비어야만 한다. 난수 없음 */
function fYBReAsk(p){ const v=Object.assign({},p,{foreign:'용병',kept:null}); return round5(Math.max(newSalary(v),fAsk(v,perfOvr(p,2)??ovr(p)))); }
function fReYBErr(tid,p,sy,L0){ if(!p||p.foreign!=='아시아'||p.team!==tid)return '아시아쿼터 선수가 아닙니다.'; const ns=fYBReAsk(p), L=(L0||foreignOf(tid)).filter(x=>x.id!==p.id).concat([Object.assign({},L0?(L0.find(x=>x.id===p.id)||p):p,{foreign:'용병',sal:ns,opt:null})]), f=fYBInfo(tid,L,sy);
  if(f.n>f.max)return `다음 시즌 일반 외국인이 이미 ${f.max}명이라 외국인 슬롯으로 재계약할 수 없습니다. 먼저 한 명과 결별하세요.`; if(f.mix)return f.mix+'.'; if(f.over)return `일반 외국인 연봉 총액 한도를 ${money(f.over)} 넘어 외국인 슬롯으로 재계약할 수 없습니다(요구 ${money(ns)}).`; return ''; }
/* 우리: 재계약 기간에 바꾼다(합의는 처음부터). 아직 확정 전이면 되돌릴 수 있다 */
function fReToYB(id){ const C=G.contract, p=G.players[id]; if(!C||C.done||!p||p.team!==G.user||!C.foreignEnd.includes(id))return '재계약 기간이 아닙니다.'; if(C.foreignDrop.includes(id))return '이미 결별하기로 한 선수입니다.';
  if(p.foreign==='용병'&&p.fAsiaRe===C.y){ const L=fReRoster(G.user,C.y+1,C).filter(x=>x.id!==id); if(L.filter(x=>x.foreign==='아시아').length>=asiaMax(C.y+1))return '다음 시즌 아시아쿼터 자리가 이미 찼습니다. 아시아쿼터로 되돌릴 수 없습니다.'; p.foreign='아시아'; p.newSal=p.fAsiaNs??p.newSal; delete p.fAsia; delete p.fAsiaRe; delete p.fAsiaNs; if(C.fre)delete C.fre[id]; delete p.fInc; if(p.fMulti>C.y)delete p.fMulti; /* 12-17 QC #2: the term goes with the agreement */ return `${p.name}을(를) 다시 아시아쿼터로 재계약합니다. 요구액 ${money(p.newSal)}.`; }
  const e=fReYBErr(G.user,p,C.y+1,fReRoster(G.user,C.y+1,C)); if(e)return e; const ns=fYBReAsk(p); { const N=C.fre&&C.fre[id]; p.fAsiaNs=N&&N.ok&&N.base!=null?N.base:p.newSal; } /* 12-17 QC #2: back to the pre-talk Asia ask, not the agreed (2-year +5%) figure */ p.foreign='용병'; p.fAsia=1; p.fAsiaRe=C.y; p.newSal=ns; if(C.fre)delete C.fre[id]; delete p.fInc; delete p.fout; if(p.fMulti>C.y)delete p.fMulti; /* 12-17 QC #2: a 2-year Asia deal does not carry over to the new ask */ /* 아시아쿼터 조건의 합의·해외 제안은 새 조건으로 다시 */
  story(p,`${C.y+1}시즌 재계약을 일반 외국인 슬롯으로 진행(아시아쿼터 자리 비움)`,'move'); return `${p.name}을(를) 외국인 슬롯으로 재계약합니다. 일반 외국인 규정이 적용되고 요구액은 ${money(ns)}입니다. 아시아쿼터 자리가 비었습니다.`; }
/* AI(같은 규정): 재계약한 아시아쿼터 선수가 일반 외국인 재계약 기준(능력 54)을 넘고 다음 시즌 일반 외국인 자리·구성·총액이 맞으면 일반 외국인으로 바꾼다. 새 게임 세계 생성 중에는 하지 않는다 */
function fAiReYB(tid,sy){ if(WORLD_BUILD>0||tid===ME())return null; const p=foreignOf(tid).find(x=>x.foreign==='아시아'&&x.fCtY===sy); if(!p||ovr(p)<54||p.age>=35||fReYBErr(tid,p,sy))return null; p.sal=p.newSal=fYBReAsk(p); p.foreign='용병'; p.fAsia=1; story(p,`${sy}시즌 재계약을 일반 외국인 슬롯으로(아시아쿼터 자리 비움)`,'move'); return p; }
/* 마감·이직 인계도 같은 정원·구성·총액에 맞춘다. 과다한 유형에서 비싼 재계약부터 포기한다. */
/* 12-16 (players' association talks): when the Asia quota shrinks (asiaMax), only this winter's re-signs give way; a contract that already covers
   season sy (two-year deal, new signing) stays. The weakest re-sign goes first, rights released (a league rule change, not the club's choice).
   AI clubs: at contractStart. Our club: the re-sign button checks asiaMax, and the deadline/hand-off (fReAutoDrop) drops the rest. Same rule, no RNG */
/* 12-17 QC #1: the plan only reads (confirm checks and the confirm prompt use it before anything is applied) */
function fAqTrimPlan(tid,sy,C){ if(tid===ME()&&!C||!(kpaOn()&&G.kpa.aqLv))return []; /* no deal: the old rule, untouched */ const max=asiaMax(sy);
  const L=C?fReRoster(tid,sy,C):foreignOf(tid).filter(p=>!(p.joinY>sy)), A=L.filter(p=>p.foreign==='아시아');
  if(A.length<=max)return []; const FE=new Set(C?C.foreignEnd||[]:[]);
  const re=A.map(x=>G.players[x.id]).filter(p=>p&&(C?FE.has(p.id)&&!(p.fCtY>=sy):p.fCtY===sy&&!(p.fMulti>=sy))).sort((a,b)=>ovr(a)-ovr(b)||a.id-b.id);
  return re.slice(0,Math.max(0,A.length-max)); }
function fAqTrim(tid,sy,C){ const re=fAqTrimPlan(tid,sy,C), max=re.length?asiaMax(sy):0; let n=0;
  for(const p of re){ n++;
    if(C){ (C.foreignDrop=C.foreignDrop||[]).push(p.id); (C.fFree=C.fFree||[]).includes(p.id)||C.fFree.push(p.id); if(tid===G.user)addLog(`${sy}시즌 아시아쿼터가 ${max}명으로 줄어 ${p.name}와(과)는 재계약하지 않습니다(보류권 해제).`); }
    else fForeignEnd(p,tid,true); }
  return n; }
/* 12-17 QC #1: foreigners the confirm will let go, named in the confirm prompt before anything is applied (read only) */
function fConfirmDropLines(C){ if(!C||C.done)return []; const sy=C.y+1, aq=fAqTrimPlan(G.user,sy,C), nm=p=>p.name;
  const was=(C.foreignDrop||[]).map(id=>G.players[id]).filter(p=>p&&p.team===G.user&&!(p.kept&&p.kept.y===C.y&&p.fCtY>=sy));
  return [...(was.length?[`외국인 결별 ${was.length}명: ${was.map(nm).join(', ')}`]:[]),...(aq.length?[`아시아쿼터 ${asiaMax(sy)}명으로 축소, 결별·보류권 해제 ${aq.length}명: ${aq.map(nm).join(', ')}`]:[])]; }
function fReAutoDrop(C,tid){ fAqTrim(tid,C.y+1,C); const sy=C.y+1; for(let n=0;n<(C.foreignEnd||[]).length;n++){ const L=fReRoster(tid,sy,C),f=fYBInfo(tid,L,sy); if(!f.over&&!f.mix)return f; const yb=L.filter(x=>x.foreign==='용병'),np=yb.filter(x=>x.isP).length,kind=np>=f.max?true:yb.length-np>=f.max?false:null;
    const k=(C.foreignEnd||[]).map(id=>G.players[id]).filter(p=>p&&p.team===tid&&p.foreign==='용병'&&!(C.foreignDrop||[]).includes(p.id)&&(kind==null||p.isP===kind)).sort((a,b)=>(b.newSal??b.sal)-(a.newSal??a.sal))[0]; if(!k)break; (C.foreignDrop=C.foreignDrop||[]).push(k.id); if(tid===G.user)addLog(`다음 시즌 외국인 규정에 따라 ${k.name}와(과)는 재계약하지 않습니다.`); }
  return fYBInfo(tid,fReRoster(tid,sy,C),sy); }
/* 15% 깎아 협상의 합의 확률: 구단 충성심·적응력이 높을수록 받아들이고, 지난 시즌 WAR 3 이상 스타는 잘 받아들이지 않는다.
   성적은 계약 협상이 열린 시즌(C.y) 기준. 1월 1일이 지나도 지난 시즌 성적으로 본다 */
function fReNegChance(p){ const C=G.contract; initPers(p); const y=(C&&C.y)??(period()==='pre'?G.year-1:G.year); const h=seasonTotal(p,y,'1군'); const star=!!(h&&warOf(h,p)>=3);
  return {ch:clamp(.62+(p.pers.loy-10)*.03+((p.adapt||50)-50)/150-(star?.2:0),.1,.9),star}; }
function fReNeg(id){ const C=G.contract; const p=G.players[id]; if(!C||!p||C.done)return ''; if(C.fre&&C.fre[id]&&C.fre[id].ok)return '이미 재계약에 합의한 선수입니다.'; if((C.foreignDrop||[]).includes(id))return '이미 결별하기로 한 선수입니다.'; /* 새 협상 합의와 겹치지 않게(검수 11-06) */ C.fneg=C.fneg||{}; if(C.fneg[id])return '이미 한 번 협상했습니다.'; C.fneg[id]=true;
  const ask=p.newSal; const off=round5(ask*.85); const {ch,star}=fReNegChance(p);
  if(R()<ch){ p.newSal=off; return `${p.name} 측이 ${money(off)}에 동의했습니다. (요구액 ${money(ask)})`; }
  C.foreignDrop.includes(id)||C.foreignDrop.push(id); p.fleft=true; return `${p.name} 측이 거절했습니다. ${star?'일본 구단에서 더 좋은 조건을 받았다고 합니다.':'다른 리그를 알아보겠다고 합니다.'} 결별로 처리됩니다. 보류권은 우리에게 있어 국내 다른 구단에는 갈 수 없습니다.`; }
/* 외국인 재계약 마무리(한 구단): 결별은 보류권 처리, 합의한 인센티브는 계약 옵션으로. 계약 확정과 이직 인계가 같은 처리를 쓴다 */
/* 협상하지 않고 둔 외국인: 해외 제안이 요구액보다 확실히 좋으면 그쪽으로 떠난다(협상하면 그 이상을 줘야 하므로, 방치가 더 싸지 않게) */
function fReIdleOut(p){ const O=foReOut(p); return O&&!O.none&&O.v*.97>p.newSal?O:null; }
function fReFinish(C,tid){ const me=tid===G.user;
  for(const id of C.foreignEnd){ const p=G.players[id]; if(!p||p.team!==tid)continue; if(p.kept&&p.kept.y===C.y&&p.fCtY>=C.y+1)continue; if(p.ovsOffer&&!C.foreignDrop.includes(id)&&!(C.fre&&C.fre[id]&&C.fre[id].ok))continue; /* 미결 해외 제안은 잔류 결정 또는 후임 인계에서 정한다. */
    if(!C.foreignDrop.includes(id)&&!(C.fre&&C.fre[id]&&C.fre[id].ok)){ const O=fReIdleOut(p); if(O){ const rel=(C.fFree||[]).includes(id)||p.fRel; /* 계약에 보류권 해제 조항이 있으면 그대로 지킨다(검수 11-06) */ if(me)addLog(`외국인 선수 ${p.name}이(가) 재계약 협상 없이 ${O.k} 구단 제안(${usdT(O.v)})을 받아들여 떠났습니다(${rel?'계약 조항대로 보류권 해제':'보류권 유지: 5년간 국내 다른 구단 입단 불가'}).`); if(rel)foResRelease(p,tid);else try{ foResAdd(p,tid); }catch(e){} { const lg=O.k==='미국'?'MLB':O.k==='일본'?'NPB':'CPBL'; ovsLeave(p,lg,lg==='MLB'?pick(MLBT):lg==='NPB'?pick(NPBT):'타이베이',1,Math.round(O.v/USD),'외국인'); } /* 해외파 이력에도 남긴다(검수 11-09b) */ continue; } }
    if(C.foreignDrop.includes(id)){fForeignEnd(p,tid,(C.fFree||[]).includes(id)||p.fRel);}
    else { if(p.newSal!=null)p.sal=p.newSal; delete p.newSal; p.rsy=(p.rsy||0)+1; p.fCtY=C.y+1; delete p.fleft; if(p.fInc){ optLedKeep(p); p.ctT=p.team; p.opt={a:p.fInc,from:C.y+1,until:C.y+1,c:optCrit(p)}; delete p.fInc; } else if(C.fre&&C.fre[id]&&C.fre[id].ok){ optLedKeep(p); delete p.opt; } } } }
/* 이직할 때: 떠나는 구단의 남은 연봉 협상은 그 구단(이제 AI)이 정리하고, 새 구단은 이미 연봉을 마친 상태로 시작한다 */
function contractHandOff(oldTid){ const C=G.contract; if(!C||C.done)return; for(const [id,n] of Object.entries(C.neg||{})){ const p=G.players[id]; if(n.st==='arb'&&p&&p.team===oldTid){ p.arbP={club:n.arb.club,player:n.arb.player,tid:oldTid,y:C.y}; n.st='arbOut'; } } /* 조정 신청은 1월 20일 위원회 결정까지 그대로(검수 11-09zzb) */ try{ salTalkClose(true); }catch(e){} /* 사인 거부 선수는 전 구단에서도 미계약으로 남아 holdDaily 일정대로 정리된다(검수 11-09zzb) */
  fReAutoDrop(C,oldTid);
  for(const id of C.ended){ const p=G.players[id]; if(p&&p.team===oldTid&&p.newSal!=null){ applyRenewalPay(p,p.newSal,C.y); delete p.newSal; } }
  fReFinish(C,oldTid); /* 단장이 내린 결별·합의(인센티브 포함)를 그대로 마무리한다 */
  G.contract={y:C.y,tid:null,ended:[],foreignEnd:[],foreignDrop:[],released:[],done:true}; }
function confirmContracts(force){ /* force: 1월 31일 마감·이직 정리(조정도 바로 판정) */
  const C=G.contract; if(!C||C.done)return; if(C.tid!=null&&C.tid!==G.user){ C.done=true; return; } /* 이직 전 구단의 계약은 확정하지 않는다 */
  const own=id=>{ const p=G.players[id]; return p&&p.team===G.user; }, sy=C.y+1;
  if(!force){ /* 12-17 QC #1: every check runs on a copy first; a blocked confirm changes nothing (it used to mark the Asia-quota drop before the arbitration check) */
    const aq=fAqTrimPlan(G.user,sy,C), D=Object.assign({},C,{foreignDrop:(C.foreignDrop||[]).concat(aq.map(p=>p.id))}), f=fYBInfo(G.user,fReRoster(G.user,sy,D),sy);
    if(f&&f.over>0)return `외국인 ${f.max}명 총액이 한도를 ${money(f.over)} 넘습니다. 한 명과 재계약하지 않거나 금액을 낮춰 협상하세요.`; if(f&&f.mix)return `재계약 선수까지 합치면 ${f.mix}. 한 명과 결별하세요.`;
    if(C.neg&&G.day<dnum((C.y??G.year)+1,1,20)&&Object.entries(C.neg).some(([id,n])=>n.st==='arb'&&G.players[id]&&G.players[id].team===G.user))return '연봉조정 중인 선수가 있어 1월 20일 결정이 나온 뒤에 확정됩니다. 그 전에 선수안을 받아들이면 바로 확정할 수 있습니다.'; /* 일괄 확정으로 조정이 앞당겨 끝나지 않게(검수 11-06) */
    C.ended=C.ended.filter(own); C.foreignEnd=C.foreignEnd.filter(own); fAqTrim(G.user,sy,C); /* 12-16: a shrunken Asia quota applies at every confirm */ }
  else { C.ended=C.ended.filter(own); C.foreignEnd=C.foreignEnd.filter(own); const f=fReAutoDrop(C,G.user); if(f&&f.over>0)return `외국인 ${f.max}명 총액이 한도를 ${money(f.over)} 넘습니다. 한 명과 재계약하지 않거나 금액을 낮춰 협상하세요.`; if(f&&f.mix)return `재계약 선수까지 합치면 ${f.mix}. 한 명과 결별하세요.`; }
  salTalkClose();
  for(const id of C.ended){ const p=G.players[id]; if(p&&p.newSal!=null){applyRenewalPay(p,p.newSal,C.y); delete p.newSal;} }
  fReFinish(C,G.user);
  C.done=true; addLog('연봉 계약을 마쳤습니다.');
}
