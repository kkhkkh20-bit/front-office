/* ===== 웨이버 공시 (KBO 규약 제10장 선수계약의 양도) =====
   출처: KBO 규약 웨이버 조항(공시 기간 7일, 7월 24일 공시 마감·7월 31일 이후 양도 불가: 스포츠경향 2013.7.24), 2017년 규약 개정(정규시즌 성적 역순, 동률이면 전년도 역순: 경북매일 2017.1.18).
   - 등록 선수를 방출하면 7일 동안 웨이버 공시된다. 그동안 다른 구단이 양수를 신청할 수 있고, 여럿이면 지금 성적의 역순(하위 구단 우선)으로 데려간다.
   - 데려간 구단은 남은 계약(연봉·기간)을 그대로 이어받고, 방출한 구단은 낸 방출 정산금을 돌려받는다.
   - 아무도 신청하지 않으면 자유계약(무적) 선수가 된다.
   - 양도 가능 기간 밖(7월 25일 이후 공시~포스트시즌)이면 7일 동안 양수 신청을 받지 않는다.
   - 시즌 뒤 11월 보류선수 명단 정리(재계약 포기)는 웨이버 없이 바로 자유계약이다. 육성선수는 등록 선수가 아니라 대상이 아니다 */
const WV_DAYS=rule('waiverDays');
function wvNeed(p){ return !!p&&p.team!=null&&!p.foreign&&!p.ys&&!p.prospect&&!(period()==='off'&&G.day<=KD(11,30)); }
function wvClaimable(){ const per=period(); if(per==='post'||preSettle())return false; return per==='season'?G.day+WV_DAYS<=tradeDL():true; }
/* toFree가 계약을 지우기 전에 부른다: 양수 구단이 이어받을 계약을 남겨 둔다 */
function wvStart(p,paid,postC){ if(!wvNeed(p))return; const from=p.team;
  p.wv={from,d:G.day,end:G.day+WV_DAYS,ok:wvClaimable(),paid:paid||0,ep:from===ME()?(G.spEp||0):-1 /* 정산금을 낸 장부 회차(-1: 현금으로 냄, 검수 11-09g) */,cl:[],c:{role:p.role,sal:p.sal,yrs:p.yrs,faC:!!p.faC,ext:!!p.ext,cyrs:p.cyrs,extNext:p.extNext?JSON.parse(JSON.stringify(p.extNext)):undefined, /* 방출 기록이 원본을 바꾸기 전에 복사(검수 11-07) */...(p.ctT===p.team?{opt:p.opt,cOpt:p.cOpt,pOut:p.pOut,cOptAdd:p.cOptAdd,ntc:p.ntc,capB:p.capB,ctB:p.ctB,...(postC!=null?{postC}:{})}:{})}}; /* postC: 포스팅 허용 조항 연도(방출 기록 mvLog가 지우기 전에 toFree가 넘긴다, 조항 감사 11-25) */ /* 남은 계약 승계: 성과 옵션·구단 옵션·옵트아웃도 함께 */
  if(ovr(p)>=40)wire('웨이버',`${tname(from)}, ${p.name}(${posLabel(p)}) 웨이버 공시`,{tid:from,ref:p.id});
  if(from!==G.user&&p.wv.ok&&!G.unemp&&ovr(p)>=wvBar(G.user))mail('운영팀',`웨이버 공시: ${tshort(from)} ${p.name}`,`${tname(from)}이(가) ${p.name}(${posLabel(p)}, ${p.age}세, 연 ${money(p.sal)})을(를) 웨이버 공시했습니다. ${dmd(p.wv.end-1)}까지 양수를 신청하면 ${dmd(p.wv.end)}에 정하며, 신청한 구단 중 성적이 낮은 구단이 남은 계약을 이어받아 데려갑니다.`,{kind:'트레이드',ref:p.id,acts:[{l:'웨이버 보기',a:'go',v:'transfer:kbo'}]}); }
/* 우선순위: 지금 순위의 역순(standingsNow가 동률을 전년도 순위로 가른다). 새해 뒤 경기가 없으면 지난 시즌 순위 역순 */
/* 우선권: 지금 성적 역순, 승률이 같으면(개막 직후·겨울 포함) 직전 시즌 순위 역순(검수 11-06) */
function wvOrder(){ const ord=(G.last&&G.last.order)||[]; const prv=id=>{ const i=ord.findIndex(o=>(o.tid??o)===id); return i<0?G.teams.findIndex(t=>t.id===id):i; }; const rec=(G.sea&&G.sea.rec)||{}; const pct=id=>{ const r=rec[id]; const n=r?r.w+r.l:0; return n?r.w/n:0; };
  return G.teams.map(t=>t.id).sort((a,b)=>pct(a)-pct(b)||prv(b)-prv(a)); }
function wvBar(tid){ const own=domestic(tid).filter(q=>!q.ys).map(ovr).sort((a,b)=>b-a); return (own[Math.min(own.length-1,30)]||35)+2; }
/* 군보류 양수는 현재·개막 정원에 실제로 더해지는 자리만 심사한다. */
/* QC 12-18 #2·#3: registered count on day d (the decision day when filing): enlistments, discharges and next-year joins already scheduled for d count as they will that day. d=today is rosterN exactly */
function wvRosterAt(tid,d){ if(d==null||d===G.day)return rosterN(tid); const y=G.year+(dobj(d).y-dobj(G.day).y); return apVals().filter(q=>q.team===tid&&!(q.joinY>y)&&!q.ys&&!(q.frehab&&q.frehab!=='hold')&&!milOn(q,d)).length; }
/* d: the day the claim is judged (filing uses the decision day w.end; the decision itself runs on that day). 'now' = full on day d */
function wvRosterFull(tid,p,d=G.day){ const counts=d=>!p.ys&&!(p.joinY>dobj(d).y)&&!milOn(p,d)&&!(p.frehab&&p.frehab!=='hold'); return wvRosterAt(tid,d)+(counts(d)?1:0)>ROSTER_MAX?'now':rosterProj(tid)+(counts(rosterOpenDay())?1:0)>ROSTER_MAX?'open':''; }
function wvRosterFits(tid,p){ return !wvRosterFull(tid,p); }
function wvWants(tid,p,w){ if(tid===w.from||!wvRosterFits(tid,p))return false; /* 한 자리만 있어도 신청(우리와 같은 기준, 검수 11-07) */ const ready=ovr(p)>=wvBar(tid)&&p.age<=34;
  if(!ready&&!(aiReleasedValue(team(tid),p,w)>0))return false;
  const ks=Object.keys(w.c||{}), sv=ks.map(k=>[k,p[k]]); try{ for(const k of ks)if(w.c[k]!==undefined)p[k]=w.c[k]; if(aiVal(team(tid),p)<1)return false; /* 가치도 이어받을 다년계약으로(검수 11-09g: 방출로 지워진 계약 표지로 평가) */ return wvCapAi(tid,p); } finally{ for(const [k,v] of sv)p[k]=v; } } /* 상한은 이어받을 계약으로 계산(검수 11-07: 방출로 지워진 싼 연봉으로 계산해 상한을 넘겨 영입) */ /* 상위 40명 기준(안 들어가면 합계 그대로) */
/* AI 구단 상한 판단(이어받을 계약 기준): 처음 신청할 때와 우선권을 정하는 날 모두. 사람이 신청하고 이직해 AI가 된 구단의 신청도 이 기준으로 다시 본다(검수 11-17 #192) */
function wvCapAi(tid,p){ return capPayAs(tid,[p.id],[])<=capOf(sponSeason())*aiCapMul(team(tid)); }
function wvList(){ return Object.values(G.players).filter(p=>p.wv&&p.team==null); }
/* 웨이버 양수의 상한 결재: 이어받을 계약으로 계산(wvWants와 같은 capPayAs) */
function wvCapCheck(p){ const s=sponSeason(); return capOwnerCheck(capPayAs(G.user,[p.id],[]),capInfo(G.user).pay,s,'wv'+p.id); }
/* review 12-05 #70: a waiver claim inherits a contract, so it needs the 연봉 예산 like an FA deal (faFundsCheck): the inherited payroll (capPayAs, same as the cap check)
   may not exceed the club's 연봉 예산 when it would raise the payroll. Checked when filing and again on the award day, for every club. Budgets off (world build): no check. No RNG */
function wvPayWhy(tid,p){ const r3=b3Of(tid); if(!r3||!p)return ''; const after=capPayAs(tid,[p.id],[]), before=capInfo(tid).pay, A=b3Allow(tid,r3).p; return after>A&&after>before?`연봉 예산 초과 · 받으면 연봉 총액이 ${money(after)}로 올해 연봉 예산 ${money(A)}을 ${money(after-A)} 넘습니다. 재정 화면에서 영입 예산을 연봉 예산으로 옮기거나 다른 선수를 정리하세요.`:''; }
// Only a waiver carries the contract on the award date. Other callers of
// wvPayWhy (second draft and FA compensation) have their own settlements.
function wvClaimWhy(tid,p){
  const pay=wvPayWhy(tid,p);
  if(pay||!b3Of(tid))return pay;
  const w=p.wv, day=Math.max(G.day,w.end);
  const need=freeWageChange(p,tid,Math.max(MIN_SAL,w.c.sal),day,w.from);
  return need>0&&signFunds(tid)<need?`이적자금 부족 · 양수일부터 남은 연봉으로 ${money(need)}이 필요합니다.`:'';
}
function wvClaim(id){ const p=G.players[id]; const w=p&&p.wv; if(!w||p.team!=null)return '웨이버 공시 중인 선수가 아닙니다.'; if(w.from===G.user)return '우리 구단이 공시한 선수는 신청할 수 없습니다.';
  if(G.day>=w.end)return `신청 기한(${dmd(w.end-1)})이 지났습니다. 오늘 우선권을 정합니다.`; /* 마감일(공시+7일)에는 결정만(검수 11-07) */
  if(!w.ok)return '양도 가능 기간 밖(7월 25일 이후~포스트시즌)에 공시된 선수라 양수 신청을 받지 않습니다.';
  const i=w.cl.indexOf(G.user); if(i>=0){ w.cl.splice(i,1); wvPriSet(wvPri().filter(x=>x!==id)); return `${p.name} 양수 신청을 취소했습니다.`; }
  { const why=wvRosterWhy(G.user,p); if(why)return why+' 먼저 한 명을 정리하세요.'; } /* QC 12-17: name the full count. QC 12-18 #2: judged on the decision day (the claim is decided then), not today */
  { const pw=wvClaimWhy(G.user,p); if(pw)return pw; }
  { const cc=wvCapCheck(p); if(cc&&!cc.ok)return cc.msg; } /* 상한 결재(13_roster capOwnerCheck): 우선권을 정하는 날 다시 본다 */
  w.cl.push(G.user); wvPriSet(wvPri()); /* 새 신청은 맨 뒤 */ const ov=capPayAs(G.user,[p.id],[])-capOf(sponSeason()), I=wvInhAt(w.c); return `${p.name} 양수를 신청했습니다. 이어받을 계약: ${wvCtTxt(w.c)}. 연봉 예산·상한은 ${I.s}시즌 연 ${money(I.sal)} 기준으로 심사합니다. ${dmd(w.end)}에 성적 역순으로 우선권을 정합니다.${ov>0?` 받으면 상위 40명 연봉이 상한을 ${money(ov)} 넘습니다(다른 구단은 상한을 넘기면 신청하지 않습니다. 다만 우승에 도전하는 구단은 상한의 112%까지 신청합니다. 시즌 끝까지 넘으면 경쟁균형세).`:''}`; }
/* 우리 신청 순위(같은 날 마감되고 자리가 하나면 앞 순위부터, 기본은 신청한 순서, 검수 11-09g) */
/* QC 12-18 #2·#3: why our claim would not fit on the decision day ('' = fits). The list warns with it and filing refuses with it */
function wvRosterWhy(tid,p,short){ const w=p.wv, d=w?w.end:G.day, f=wvRosterFull(tid,p,d); if(!f)return ''; const n=wvRosterAt(tid,d), m=rosterN(tid); if(short)return f==='now'?`결정일(${dmd(d)}) 정식 선수 ${n}명${n!==m?`(지금 ${m}명)`:''} · 정원 ${ROSTER_MAX}명`:`다음 개막 예상 ${rosterProj(tid)}명 · 정원 ${ROSTER_MAX}명`; /* list cell */ return f==='now'?(n===m?`지금 정식 선수가 ${m}명으로 결정일(${dmd(d)})에도 정원 ${ROSTER_MAX}명이 찹니다.`:`결정일(${dmd(d)})에는 정식 선수가 ${n}명(지금 ${m}명, 그날까지 정해진 입대·전역·합류 반영)으로 정원 ${ROSTER_MAX}명이 찹니다.`):`다음 개막 예상 인원이 ${rosterProj(tid)}명이라 받으면 정원 ${ROSTER_MAX}명을 넘습니다.`; }
/* QC 12-18 #4: claim order is kept per club (G.wvPriT[tid]) so a GM who moves and comes back finds the old club's order */
function wvPriGet(){ return ((G.wvPriT||{})[G.user])||[]; }
function wvPriSet(L){ (G.wvPriT=G.wvPriT||{})[G.user]=L; }
/* old saves: the single list belonged to the current club. Idempotent, no RNG */
function wvPriMigrate(){ if(!G||!Array.isArray(G.wvPri))return; const T=G.wvPriT=G.wvPriT||{}; if(G.user!=null&&!Array.isArray(T[G.user]))T[G.user]=G.wvPri; delete G.wvPri; }
function wvPri(){ const L=wvList().filter(p=>p.wv.cl.includes(G.user)).map(p=>p.id), P=[...new Set(wvPriGet().filter(id=>L.includes(id)))]; return P.concat(L.filter(id=>!P.includes(id))); }
function wvPriMove(id,d){ const L=wvPri(), i=L.indexOf(id), j=i+d; if(i<0||j<0||j>=L.length)return; [L[i],L[j]]=[L[j],L[i]]; wvPriSet(L); }
function wvDaily(){ const pr=wvPri(), rk=p=>{ const i=pr.indexOf(p.id); return i<0?1e9:i; }; for(const p of wvList().sort((a,b)=>rk(a)-rk(b))){ const w=p.wv; if(G.day<w.end)continue; let to=null, wcc=null, denied=false;
    if(w.ok&&tradeOpen()){ const want=new Set(w.cl.filter(t=>t!==w.from&&wvRosterFits(t,p)&&(t===G.user&&!G.unemp||wvCapAi(t,p)))); /* 신청한 구단 기준(단장이 이직해도 전 구단 신청은 유효). 지금 AI가 맡은 구단의 신청은 마감 날 AI 상한 기준으로 다시 본다(이직 전 사람 신청이 상한 심사 없이 성사됐다, 검수 11-17 #192) */ for(const t of G.teams)if(t.id!==ME()&&wvWants(t.id,p,w))want.add(t.id); for(const t of [...want]){ const pw=wvClaimWhy(t,p); if(pw){ want.delete(t); if(t===G.user&&!G.unemp){ denied=true; note('트레이드',`${p.name} 양수 신청은 예산이 모자라 빠졌습니다. ${pw}`,p.id); } } } /* review 12-05 #70: the budget is checked again on the award day (a claim filed with room can no longer land after the room is gone) */ if(want.has(G.user)&&!G.unemp){ wcc=wvCapCheck(p); if(wcc&&!wcc.ok){ want.delete(G.user); denied=true; note('트레이드',`${p.name} 양수 신청은 구단주 결재가 나지 않아 빠졌습니다. ${wcc.msg}`,p.id); wcc=null; } } to=wvOrder().find(t=>want.has(t)); if(to===undefined)to=null; } delete p.wv; /* 심사가 끝난 뒤 지운다: 승계할 계약금 반영액까지 캡 심사에(검수 11-08b) */
    const row={d:G.day,pid:p.id,n:p.name,from:w.from,to}; (G.wvLog=G.wvLog||[]).unshift(row); if(G.wvLog.length>30)G.wvLog.length=30;
    if(to!=null){ capDeadDrop(p.id,w.from); /* 계약을 넘겼으니 공시 구단의 상한 산정에서만 빠진다(앞서 방출한 구단 몫은 그대로, 검수 11-17 #193) */ p.team=to; if(w.c.role)p.role=w.c.role; /* 보직도 승계(양수만으로 선발·불펜이 바뀌지 않게, 검수 11-06) */ p.sal=WORLD_BUILD?Math.max(MIN_SAL,w.c.sal):wvSalary(w.c,wvInhAt(w.c).s); /* Inherit the current contract at the applicable season's floor, not the separate extNext annual amount. */ p.yrs=w.c.yrs; p.faC=w.c.faC; p.ext=w.c.ext; if(w.c.cyrs)p.cyrs=w.c.cyrs; if(w.c.extNext)p.extNext=w.c.extNext; for(const k of ['opt','cOpt','pOut','cOptAdd','ntc','capB','ctB'])if(w.c[k]!=null) /* 계약 총액의 계약금 기록도(검수 11-09zzb) */{ p[k]=JSON.parse(JSON.stringify(w.c[k])); p.ctT=to; } if(w.c.postC!=null){ const c=w.c.postC; p.postC=typeof c==='object'?{...c,tid:to}:postClauseFromY(p,c,to); p.ctT=to; } /* 12-17: clause object (61p); an old pending waiver kept the year only */ /* 포스팅 허용 조항도 승계 */ delete p.freeSince; delete p.freeDay; milLate(p,to); /* 해를 넘겨 공시돼 새해 입대 검사를 피한 28세 미필(검수 11-09g) */
      if(w.paid){ if(w.from===ME()&&(w.ep==null||w.ep===(G.spEp||0))){ /* 같은 장부에 남은 정산금만 장부에서 뺀다(검수 11-09g: 현금 정산 뒤 새 비용을 지움) */ const r=Math.min(w.paid,Math.max(0,G.spend.rel||0)); ledgerMe('rel',-r); ledger(w.from,'rel',-(w.paid-r),{me:false}); } /* 이직·결산으로 장부를 넘긴 몫은 현금으로(검수 11-08b) */ else ledger(w.from,'rel',-w.paid,{me:false}); } /* 계약을 넘겼으니 방출 정산금은 돌려받는다 */
      mvLog('웨이버 양수',p,w.from,to,`계약 승계 연 ${money(p.sal)}`,p.sal); story(p,`웨이버로 ${tname(to)} 이적(계약 승계)`,'move'); acqStamp(p,'웨이버',to); wire('웨이버',`${tname(to)}, 웨이버 공시된 ${p.name} 영입(전 소속 ${tshort(w.from)})`,{tid:to,ref:p.id});
      if(to===G.user&&wcc&&wcc.ok)capOwnerOk(wcc,`웨이버 양수 ${p.name}`);
      if(to===G.user)note('트레이드',`웨이버로 ${p.name}을(를) 데려왔습니다. 남은 계약(연 ${money(p.sal)})을 이어받습니다.`,p.id);
      else if(w.from===G.user)note('트레이드',`${tname(to)}이(가) 웨이버로 ${p.name}을(를) 데려갔습니다. 계약을 넘겨 방출 정산금${w.paid?` ${money(w.paid)}`:''}을(를) 돌려받습니다.`,p.id);
      else if(w.cl.includes(G.user)&&!denied)note('트레이드',!wvRosterFits(G.user,p)?`${p.name} 양수 신청은 정식 선수 정원(${ROSTER_MAX}명)이 차서 빠졌습니다. ${tname(to)}이(가) 데려갔습니다.`:`${p.name} 양수 신청은 우선순위에서 밀렸습니다. 성적이 더 낮은 ${tname(to)}이(가) 데려갔습니다.`,p.id); } /* 실제 빠진 이유대로(검수 11-06) */
    else { if(w.from===G.user)note('트레이드',`웨이버 공시 7일 동안 ${p.name}을(를) 데려간 구단이 없어 자유계약 선수가 됐습니다.`,p.id); else if(w.cl.includes(G.user)&&!denied)note('트레이드',`${p.name} 양수가 성사되지 않았습니다(정식 선수 자리 부족 또는 양도 기간 종료). 자유계약 선수가 됐습니다.`,p.id); } } }
