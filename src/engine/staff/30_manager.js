/* ===== 감독 ===== */
const MCAR=['투수코치','타격코치','수비코치','작전·주루코치','배터리코치','수석코치','2군 감독'];
function mkMgr(){ const tac=ri(35,82); const fame=R()<.16?ri(70,92):ri(18,62); const ego=clamp(ri(20,85)+(fame>=70?12:0),20,95);
  return {id:'g'+Math.floor(R()*1e9),name:genName(),age:ri(44,63),small:ri(15,88),pen:ri(15,88),youth:ri(15,88),disc:ri(20,88),tac,ego,fame,rel:60,
  sal:round5(clamp(220+(tac-50)*9+Math.max(0,fame-55)*9+N(0,40),180,1200)),yrs:0,career:fame>=70?`${pick(['국가대표 출신 스타','레전드 투수 출신','레전드 타자 출신','우승 감독 출신'])} · 지도자 경력 ${ri(6,22)}년`:`${pick(MCAR)} 출신 · 지도자 경력 ${ri(6,22)}년`}; }
/* A candidate nobody would interview: not a big name and average 장악력·운영·안목·휴식 관리 under 42 */
function mgrWeak(m){ if(!m||m.fame>=70)return false; mgrAttr(m); return ((m.disc||0)+(m.tac||0)+(m.eye||0)+(m.rest||0))/4<42; }
function mgrFix(m){ if(!m)return m; if(m.ego==null)m.ego=ri(20,85); if(m.fame==null)m.fame=ri(18,62); if(m.rel==null)m.rel=60; mgrAttr(m); return m; }
/* 운영 기조: 단장이 지시하고, 감독이 성향대로 받아들인다 */
const POL={win:{l:'성적 우선',lean:-1,d:'지금 이기는 데 집중합니다. 검증된 선수가 우선 출전합니다.'},bal:{l:'균형',lean:0,d:'성적과 육성을 함께 봅니다.'},youth:{l:'육성 우선',lean:1,d:'젊은 유망주에게 출전 기회를 줍니다. 당장 성적은 떨어질 수 있습니다.'}};
/* 감독이 지시를 따르는 정도는 숫자 대신 말로 */
function followWord(f){ return f>=.8?'지시를 잘 따릅니다':f>=.55?'대체로 따릅니다':f>=.35?'반쯤만 따릅니다':'잘 따르지 않습니다'; }
function mgrLean(m){ return clamp((m.youth-50)/40,-1,1); }
function teamLean(tid){ const m=mgrFx(tid);
  if(tid!==G.user){ const T=team(tid); const pl=T?planOf(T):null; const want=pl?({build:.7,tight:.5,next:-.15,star:-.3,win:-.6}[pl]):T&&T.mode==='rebuild'?.6:-.5; /* 운영 전략: 유망주 수집 구단은 어린 선수를 쓴다 */ /* 상무(퓨처스리그)처럼 구단이 아닌 팀은 기본 성향 */ return clamp(want*.5+mgrLean(m)*.5,-1,1); }
  if(!G.policy)return mgrLean(m); const f=G.policy.follow??1; return clamp(POL[G.policy.k].lean*f+mgrLean(m)*(1-f),-1,1); }
function polBonus(tid,p,lean){ return polBonus0(tid,p,lean)+mgrFitB(tid,p)+promB(tid,p)+(typeof cpIds==='function'&&cpIds(tid).includes(p.id)?1.2:0)+ /* 핵심 유망주(카페 11-28): 감독 맞춤 선수(mgrFitB)만큼 기용 쪽으로 */ (typeof mcfB==='function'?mcfB(tid,p):0); } /* mcfB: 단장과 합의한 기용·감독의 검증된 선수 선호(93_mgr_conflict) */
/* 출전 기회 약속(선수 면담·감독 상의): 약속 기간에는 1군 등록·라인업·불펜 기용에 가산. 기강을 중시하는 감독은 덜 따른다(사용자 제보 11-07: 약속해도 한 번도 안 뜀) */
function promB(tid,p){ const u=typeof sqUpB==='function'?sqUpB(tid,p)+sqMgB(tid,p):0; if(!p.promise||!(p.promise.until>=G.day)||(p.promise.tid??G.user)!==tid)return u; /* 약속한 구단의 감독만(모든 구단 같은 몫) */ const m=G.mgr[tid]; return u+(m&&!m.interim&&m.disc>=62?4:7)+(p.promise.sq?4:0); } /* sqUpB / promise.sq: squad-status meeting promises; sqMgB: usage change the manager agreed to in a talk or a GM target suggestion (30b_squad_status), same for every club */ /* 감독이 원하는 역할에 맞는 선수를 기용에서 조금 더 쳐준다(85_mgr_fit) */
function polBonus0(tid,p,lean){ if(lean==null)lean=teamLean(tid); const pa=tid===G.user&&!G.unemp?pactB(p):aiPactB(tid,p); if(Math.abs(lean)<.05)return pa;
  if(lean>0){ const gap=Math.max(0,p.pot-ovr(p)); return pa+lean*(p.age<=24?3+gap*.18:p.age<=26?1.5:p.age>=31?-1:0); }
  return pa-lean*(p.age>=28?1.5:p.age<=23?-1.5:0); }
/* 감독과의 유망주 기회 합의: 단장이 대상을 정하고 감독이 받아들인 만큼 기용에 반영된다. 매달 감독이 근거와 함께 보고한다 */
function pactB(p){ const P=G.pact; if(!P||P.y!==G.year||!P.on||p.team!==G.user||(P.tid!=null&&P.tid!==G.user))return 0; const m=G.mgr[G.user]; if(!m||P.mid!==m.id)return 0; /* 합의는 그 감독과 한 것: 감독이 바뀌면 끝난다 */ const x=P.t.find(t=>t.id===p.id); return x?x.b:0; }
// Both GMs can ask for up to two opportunities. The manager can decline.
function pactChance(m,gap,pledge){
  return clamp(.7+((m.rel??60)-60)/100+((m.youth??50)-50)/90-((m.ego??50)-50)/120-Math.max(0,gap)*.035+(pledge?.25:0),.08,.97);
}
function pactResult(ch,r){
  const lv=r<ch?'full':r<ch+.25?'part':'no';
  return {lv,b:lv==='full'?4:lv==='part'?1.6:0};
}
function pactPeriodOpen(){ return !G.unemp&&period()!=='off'; }
/* 현재 1군 기회를 줄 수 있는 25세 이하 비주전만 합의한다. 후보 목록과 실행이 같은 기준이다. */
function pactCandidate(p,regular){ if(!p||p.team!==G.user||p.foreign||p.age>25||!mgrReinforceReady(p))return false; if(p.isP&&rpPlanOf(G.user,p)==='sp2')return false; if(entryOn()&&!p.e1&&!canUp(p))return false; if(!regular){ const d=depth(G.user); regular=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].map(x=>x.id)); } return !regular.has(p.id); }
function pactPropose(ids){ if(!pactPeriodOpen())return '시즌이 끝났거나 구단을 맡고 있지 않아 지금은 출전 기회를 합의할 수 없습니다.'; const m=G.mgr[G.user]; if(!m||m.interim)return '감독이 없습니다.'; if(G.pact&&G.pact.y===G.year&&G.pact.mid===m.id&&G.day-G.pact.day<30)return `${m.name} 감독: "얼마 전에 이야기했습니다. 한 달쯤 지켜본 뒤 다시 이야기합시다." (${dmd(G.pact.day+30)}부터 다시 제안 가능)`; mgrAttr(m); const dd=depth(G.user), regular=new Set([...dd.start,...dd.sp,...dd.pen.slice(0,4)].map(p=>p.id)); ids=[...new Set(ids)].filter(id=>pactCandidate(G.players[id],regular)).slice(0,2); if(!ids.length)return '대상 선수를 고르세요.';
  const d=depth(G.user); const t=ids.map(id=>{ const p=G.players[id]; const k=pSlot(p); const st=k==='SP'?d.sp[4]:k==='RP'?d.pen[3]:d.ln[k]; const gap=st&&st.id!==p.id?ovr(st)-ovr(p):0;
    const ch=pactChance(m,gap,mplOn('youth')); /* 영입 때 '유망주 기회 보장'을 약속받았으면 특정 선수 합의도 잘 받아들인다 */ const r=R();
    const {lv,b}=pactResult(ch,r);
    const why=lv==='full'?`"${p.name}에게 꾸준히 기회를 주겠습니다."`:lv==='part'?`"${st?`${st.name}(${dvo(st)})와 차이가 있어서`:'아직은'} 대타·대수비나 승부가 기운 경기 위주로 쓰겠습니다."`:`"지금 ${p.name}(${dvo(p)})로는 ${st?`${st.name}(${dvo(st)}) 자리를`:'1군 자리를'} 맡기기 어렵습니다. 2군에서 더 보겠습니다."`;
    const h=seasonTotalT(p,G.year,'1군',G.user); return {id,lv,b,why,s0:{pa:h?h.pa:0,outs:h?h.outs:0}}; });
  G.pact={y:G.year,tid:G.user,on:true,day:G.day,mid:m.id,t,log:[]};
  return t.map(x=>`${G.players[x.id].name}: ${x.lv==='full'?'합의':x.lv==='part'?'부분 합의':'거절'} · ${x.why}`).join('\n'); }
function pactMonth(mo){ const P=G.pact; const m=G.mgr[G.user]; if(!P||P.y!==G.year||!P.on||!m||P.mid!==m.id||G.unemp||(P.tid!=null&&P.tid!==G.user))return; const L=[];
  for(const x of P.t){ const p=G.players[x.id]; if(!p||p.team!==G.user){ L.push('대상 선수가 팀을 떠났습니다.'); continue; } const h=P.tid==null?seasonTotal(p,G.year,'1군'):seasonTotalT(p,G.year,'1군',G.user); const pa=Math.max(0,(h?h.pa:0)-x.s0.pa), outs=Math.max(0,(h?h.outs:0)-x.s0.outs); x.s0={pa:h?h.pa:0,outs:h?h.outs:0};
    const enough=p.isP?outs>=27:pa>=35; const amt=p.isP?`${ipStr(outs)}이닝`:`${pa}타석`; let r='';
    if(enough)r=x.lv==='no'?'합의는 거절했지만 경기 상황에 따라 1군 기회를 받았습니다.':'약속대로 기회를 줬습니다.'; /* 거절한 합의를 지켰다고 하지 않는다(검수 11-09zi) */ else if(p.injOut>0||(p.injHist||[]).some(z=>z.y===G.year&&z.d>=G.day-31))r='부상으로 쓰지 못했습니다.'; else if(isAway(p)||p.ys||p.hold||p.susp>G.day||p.joinY>G.year||!psOk(p))r=`현재 출전할 수 없습니다: ${upWhy({...p,e1:false})}`; else if(!p.e1)r=x.lv==='no'?'합의 때 말씀드린 대로 2군에서 보고 있습니다.':'1군 엔트리 경쟁에서 밀렸습니다. 지금 능력으로는 다른 선수가 먼저입니다.'; else { const hh=h&&(p.isP?h.outs>=30:h.pa>=40)?h:null; const bad=hh&&(p.isP?pRate(hh).era>=5:bRate(hh).ops<.7); /* 실제 성적이 나쁠 때만 부진이라고 한다(검수 11-09zi) */ r=bad?(p.isP?`부진(ERA ${pRate(hh).era.toFixed(2)})해서 비중을 줄였습니다.`:`부진(OPS ${fmt3(bRate(hh).ops)})해서 비중을 줄였습니다.`):hh?`성적(${p.isP?`ERA ${pRate(hh).era.toFixed(2)}`:`OPS ${fmt3(bRate(hh).ops)}`})은 좋지만 경기 상황상 기회가 적었습니다.`:'경기 상황상 기회가 적었습니다.'; }
    L.push(`${p.name}(${x.lv==='full'?'합의':x.lv==='part'?'부분 합의':'합의 거절 · 2군 육성'}): ${mo}월 1군 ${amt} · ${r}`); }
  if(!L.length)return; P.log.push({m:mo,L});
  mail('감독실',`${mo}월 유망주 기회 점검`,`${m.name} 감독의 보고입니다.\n\n${L.join('\n')}\n\n합의는 그대로 두거나, 대상을 바꾸거나, 끝낼 수 있습니다.`,{kind:'감독',acts:[{l:'합의 유지',a:'pactKeep',v:''},{l:'대상 바꾸기',a:'go',v:'staff:pact'},{l:'합의 끝내기',a:'pactEnd',v:''}]}); }
function setPolicy(k){
  const m=G.mgr[G.user]; if(!m)return {msg:'감독이 없습니다.'};
  if(G.policy&&G.policy.k===k)return {msg:'이미 그 기조입니다.'};
  if(G.policy&&G.day-G.policy.day<14)return {msg:`운영 기조는 2주에 한 번만 바꿀 수 있습니다. (${dmd(G.policy.day+14)}부터)`};
  mgrFix(m); const diff=Math.abs(POL[k].lean-mgrLean(m));
  let s=1-diff*.32-(m.ego-50)/55-(m.fame-50)/110+(m.rel-60)/90+(G.policy?-.05:0);
  const follow=clamp(s,.12,1); G.policy={k,day:G.day,follow}; G._push=null; /* 그날 캐시된 투수 운용 값도 새 기조로(검수 11-09zh) */
  let msg;
  if(follow>=.8){ msg=`${m.name} 감독: 알겠습니다. ${POL[k].l} 기조로 운영하겠습니다.`; m.rel=clamp(m.rel+2,0,100); }
  else if(follow>=.5){ msg=`${m.name} 감독: 취지는 이해합니다. 다만 현장 상황을 보면서 일부만 반영하겠습니다.`; }
  else { msg=`${m.name} 감독: 선수 기용은 감독의 권한입니다. 제 방식대로 하겠습니다.`; m.rel=clamp(m.rel-6,0,100); if(m.fame>=70||m.ego>=75)prLeak('mgr',null,`${m.name} 감독 "기용은 감독 권한"… 프런트와 엇박자`); }
  mail('감독실',`운영 기조 지시: ${POL[k].l}`,`${msg}\n\n감독이 ${followWord(follow)}. 실제 운영은 지시와 감독 본래 성향(${mgrLean(m)>.2?'육성 쪽':mgrLean(m)<-.2?'성적 쪽':'균형'})이 섞여 정해집니다.`,{kind:'감독'});
  addLog(`운영 기조를 ${POL[k].l}(으)로 지시했습니다. 감독이 ${followWord(follow)}.`);
  return {msg,follow};
}
function mgrStyle(m){ const t=[]; mgrAttr(m); t.push(mgrType(m).n); t.push(m.small>=62?'스몰볼':m.small<=38?'빅볼':'균형 공격'); if(m.dfn>=62)t.push('수비 중시'); else if(m.dfn<=38)t.push('타격 중시'); t.push(m.pen>=62?'불펜 적극 운용':m.pen<=38?'선발에 긴 이닝':'보통 투수 운용'); mgrAttr(m); if(m.arm>=65)t.push('투수 혹사형(연투·멀티이닝)'); else if(m.arm<=35)t.push('투수 보호형'); if(m.youth>=62)t.push('육성형'); if(m.disc>=65)t.push('강한 장악력'); else if(m.disc<=35)t.push('자율형'); return t.join(' · '); }
function refreshMgrMarket(carry,initial=false){
  const building=typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD;
  const old=carry&&!building?(G.mmarket||[]):[];
  const legacy=G.mmarket=[1,2,3,4,5].map(mkMgr);
  if(!legacy.some(m=>m.fame>=70)){
    for(let i=0;i<60;i++){ const m=mkMgr(); if(m.fame>=70){ legacy[0]=m; break; } }
  }
  /* Keep the original clan draws and name reservations on the main stream. */
  legacy.forEach(m=>m.clan=mkClan(m));
  const withMarketRng=(seed,make)=>{
    const names=_nmSet, nameDay=_nmDay, allNames=_nmAll, nameCount=G.nmK;
    _nmSet=names&&new Set(names);
    _nmAll={...allNames,s:allNames.s&&new Set(allNames.s)};
    try{ return withRng(seed,make); }
    finally{
      _nmSet=names; _nmDay=nameDay; _nmAll=allNames;
      if(nameCount===undefined)delete G.nmK; else G.nmK=nameCount;
    }
  };
  if(!building&&!initial)G.mmarket=withMarketRng(rngHash('mmFloor',G.year,G.day),()=>legacy.map(m=>{
    if(!mgrWeak({...m}))return m;
    for(let i=0;i<40;i++){
      const candidate=mkMgr();
      if(mgrWeak(candidate))continue;
      candidate.clan=withRng(rngHash('mmFloorClan',G.year,G.day,candidate.id),()=>mkClan(candidate));
      return candidate;
    }
    return m;
  }));
  if(stPoolK()>1)withMarketRng(rngHash('mmPx',G.year,G.day,G.teams.length),()=>{ for(let i=stPoolX(5);i>0;i--){ let m=mkMgr(); for(let j=0;j<40&&mgrWeak(m);j++)m=mkMgr(); m.px=1; m.clan=mkClan(m); G.mmarket.push(m); } }); /* 12-10: 5 fresh candidates per 10 clubs */
  for(const m of mmCarry(old))G.mmarket.push(m); /* cafe 12-09: the Nov 1 refresh no longer wipes candidates the user was looking at */
  try{ exMgrMarket(); }catch(e){} /* 쉬던 전 감독이 다시 후보로 */
  try{ if(G.ob)for(const ob of obMgrCands().sort((a,b)=>(b.team===G.user)-(a.team===G.user)||b.fame-a.fame).slice(0,3))G.mmarket.push(obMgr(ob)); /* 우리 구단 레전드 출신 지도자를 먼저 */ }catch(e){}
}
/* Candidates kept over the Nov 1 refresh (cafe 12-09 리아네트): an unhired outside candidate stays one more winter (aged a year), a pre-signed successor (preT) always stays. OB candidates are rebuilt from G.ob each year, so only a pre-signed one is kept. RNG-free */
function mmCarry(old){ const out=[]; for(const m of old||[]){ if(!m||m._ipFrom)continue; if(m.preT==null){ if(m.ob||m.mmC!=null)continue; if(m.age)m.age++; if((m.age||0)>=STAFF_RET_AGE)continue; m.mmC=G.year; } out.push(m); } return out; }
/* 감독 잔여 연봉 정산: 약속 위반 2회 이상이면 계약 위반 조항으로 절반(경질 후 선임·바로 선임 모두 같은 계산) */
function mgrSevPay(cur){ const n=new Set((cur.plv||[]).map((x,i)=>x.d==null?i:x.y+'|'+x.d+'|'+x.k+'|'+(x.k==='listen'?'':x.t))).size; /* cafe 12-06: refused requests of one day are one breach (old saves too) */ /* 같은 날 같은 위반 중복은 한 번(검수 11-09m) */ const brk=n>=2; return {pay:Math.round(cur.sal*staffLeft(cur,MGR_YRS_DUE===G.year)*(brk?.5:1)),brk,n}; } /* 시즌 넘긴 직후 감독 연차를 빼기 전 AI 경질(mgrFireOff·gmReformStaff)도 연차를 뺀 뒤 경질하는 우리 구단과 같은 남은 지급분(원장 검수 11-19 #1) */ /* 남은 지급분 기준(시즌 뒤 경질이면 끝난 시즌 몫은 빼고, 다음 시즌부터인 계약은 전액, 검수 11-07) */
/* 감독 경질 정산: 우리 구단·AI 구단 모두 이 함수 하나로(남은 지급분 staffLeft × 약속 위반 2회 이상이면 절반). 우리 구단은 결산 장부(감독 연봉·경질 정산금), AI는 그 구단 현금·장부. 예전 AI는 남은 연수-0.5(시즌 중)·-1(시즌 뒤)로 따로 셌다(AI 규칙 동등 11-19) */
function mgrSevSettle(tid,m){ const r=mgrSevPay(m); if(r.pay>0){ if(ledger(tid,'mgr',r.pay,{ho:'감독 경질 정산금'}))ledgerMe('sev',r.pay); } return r; }
/* 감독대행: 수석코치(없으면 다른 코치)가 맡고 코치 연봉 그대로. 코치가 아무도 없으면 외부 대행(연 1.5억). 경질된 감독의 기조 수용도는 넘기지 않는다 */
/* 대행마다 id가 달라 직원 관계(staffRel 'mgr:'+id)가 새로 시작한다(검수 11-09zw #29) */
function mkInterim(tid){ tid=tid??G.user; const C=G.coach?coachesWork(tid):{}; /* 12-18 QC #1: an incumbent working out the season can act */ const c=[C.hc,C.fm,...Object.values(C)].find(coachActiveNow); if(G.policy&&tid===G.user)G.policy={k:G.policy.k,day:-99,follow:.9}; /* 운영 방침은 우리 구단 것: AI 구단 대행(coachInterimLeft)은 건드리지 않는다 */ return {id:`interim:${c?c.id:'-'}:${G.day}`,cid:c?c.id:null,name:c?`${c.name}(감독대행)`:'감독대행',age:c?c.age:50,small:50,pen:50,youth:50,disc:42,tac:45,sal:c?0:150,yrs:1,career:'감독대행',interim:true}; }
function hireMgr(id,years,withClan,pl){ if(staffOff())return STAFF_OFF_MSG; if(G.unemp)return '구단을 맡고 있지 않습니다.'; years=Math.round(+years); if(!(years>=1&&years<=5))return '계약 기간은 1~5년입니다.';
  const m=mgrCandOf(id); if(!m)return '후보가 없습니다.'; if(mgrPreOf())return mgrHireBlk(m); if(mgrPreAble(m))return mgrPreSign(m,years,withClan,pl); /* last contract year after the regular season: sign the successor for Nov 1 instead of firing (cafe 12-09) */ /* 외부 시장 + 우리 수석코치·2군 감독 내부 승격(74_internal_promo) */
  if(pl&&pl.length){ if(pl.some(k=>mplStance(m,k)==='no'))return mplApply(m,pl); }
  const ip=m._ipFrom?{role:m.ipMine,pref:m.ipPref}:null; if(ip){ ipMgrTaken(team(G.user),m); for(const k in G.ipMy||{})if(G.ipMy[k].m===m)delete G.ipMy[k]; delete m.ipMine; delete m.ipPref; } if(m.cm)try{ cmMgrTaken(m,G.user); }catch(e){ console.error(e); } /* 91e: a coach candidate leaves his club */ /* 내부 승격: 코치 자리를 먼저 비운다(현 감독 사단으로 함께 떠나는 일이 없게) */
  const cur=G.mgr[G.user], done=mgrDone(cur), ret=done&&(cur.age||0)>=STAFF_RET_AGE; if(G.coach&&cur&&!cur.interim){ const gone=clanLeave(cur,G.user,done?(ret?'retire':'expire'):'fire'); if(gone.length)addLog(`${cur.name} 감독 사단이 함께 떠났습니다: ${gone.join(', ')}`); }
  if(done){ try{ exMgrAdd(cur,G.user); }catch(e){} staffHistory('mgr',cur,ret?'은퇴':'계약 만료',G.user,'후임 감독 선임'); addLog(`${cur.name} 감독이 ${ret?'은퇴합니다':'계약을 마치고 떠납니다'}. 후임으로 ${m.name} 감독을 선임했습니다.`); } /* 계약이 끝난 감독의 후임: 경질이 아니어서 정산금·경질 기록이 없다(카페 11-23) */
  else if(cur&&!cur.interim)mgrFireDo(cur); /* 새 감독을 바로 앉혀도 경질로 센다(검수 11-07). 12-18 QC #5: the same firing as the fire button (records, settlement, news, squad reaction once) */
  if(cur&&cur.interim)staffHistory('mgr',cur,'감독대행 임무 종료',G.user,'정식 감독 선임'); delete m.pl; if(pl&&pl.length)mplApply(m,pl);
  staffCt(m,years); m.hD=G.day; /* 부임일: 선수를 얼마나 봤는지 */ G.mgr[G.user]=m; try{ plogDaily(); }catch(e){} /* 인물 이력: 부임은 선임한 날짜로 바로 적는다(검수 11-17 #201: 12월 31일 선임이 다음 날 확인돼 이듬해 부임으로 남음) */ G.mmarket=G.mmarket.filter(x=>x.id!==id); try{ obTaken(m.ob,m); }catch(e){} try{ mreqCloseOld(); }catch(e){}
  if(G.coach&&!withClan)for(const c of clanFol(m))delete c.folM; /* 사단 없이 선임하면 기다리던 코치는 시장에 그대로 남는다 */ if(G.coach&&withClan&&(m.clan=clanNow(m)).length){ const got=hireClan(m,years); if(got.length)note('감독',`${m.name} 감독 사단 코치 ${got.join(', ')}이(가) 함께 왔습니다. 같은 사단 코치는 감독과 손발이 맞아 지도 능력이 조금 더 나옵니다.`); }
  addLog(`${m.name} 감독과 ${years}년 연 ${money(m.sal)}에 계약했습니다.`); staffHistory('mgr',m,'선임',G.user,`${years}년 · 연 ${money(m.sal)}`);
  mail('운영팀',`${m.name} 감독 선임`,`${m.name} 감독과 ${years}년 연 ${money(m.sal)}에 계약했습니다. ${mgrStyle(m)} 성향입니다.${m.pl?`\n영입 면담에서 받은 약속: ${Object.keys(m.pl).map(k=>MPL[k].l).join(', ')}.`:''}`,{kind:'감독'});
  wire('감독',`${tname(G.user)}, ${m.name} 감독 선임`,{tid:G.user,x:{mid:m.id,hire:1}});
  try{ ivRequest('mgr_hire',{mid:m.id}); }catch(e){}
  mgrFix(m); m.rel=60+(typeof gmBgMgr==='function'?gmBgMgr():0); /* 선수 출신 단장(스타·1군 +5, 백업 +8): 감독과 말이 통한다(기본 60을 정한 뒤) */ applyPersonRelation(m,'mgr'); G.policy=null; try{ obHireBonus(m.ob,'감독'); }catch(e){} if(m.fame>=70){ const t=team(G.user); t.pop=clamp(t.pop+(m.fame-60)/400,0,1.5); note('감독',`스타 감독 ${m.name} 선임 소식에 팬들의 관심이 커졌습니다. 구단 인기가 올랐습니다.`); }
  for(const p of playersOf(G.user)){ initPers(p); p.mor=clamp(p.mor+(m.disc-50)/10+(m.fame>=70?3:0)+(ip&&ip.pref?1:0),0,100); }
  try{ ovmHired(m,G.user,withClan); }catch(e){} /* 12-19: overseas manager (89f) */
  if(ip&&ip.pref){ m.rel=clamp(m.rel+6,0,100); note('감독',`${m.name} 감독은 오래 바라던 1군 감독을 맡게 되어 의욕이 큽니다. 단장과의 관계가 조금 좋아졌고, 선수단 분위기도 조금 밝아졌습니다.`); } /* 희망 보직이 1군 감독이던 코치(내부 승격): 관계 +6·선수단 기분 +1 */
  return '';
}
/* 12-18 코치 계약 QC #5: the one firing of our manager, used by the fire button and by appointing a successor directly (hireMgr).
   Records (GM count, ex-manager list, history), settlement, news and the squad reaction (-4 morale unless the breach clause applies) happen once.
   pre: work that must run between the records and the settlement (fireMgr's clan departure, in its old order). RNG-free */
function mgrFireDo(cur,pre){ try{ meInc('mgrFire'); }catch(e){} try{ exMgrAdd(cur,G.user); }catch(e){} if(pre)pre(); const r=mgrSevSettle(G.user,cur), {pay,brk,n}=r;
  addLog(`${cur.name} 감독을 경질했습니다. 잔여 연봉 ${money(pay)}${brk?`(약속 위반 ${n}회로 계약 위반 조항 적용, 절반)`:''}.`); staffHistory('mgr',cur,'경질',G.user,'단장 결정');
  if(!brk)for(const p of playersOf(G.user))p.mor=clamp(p.mor-4,0,100);
  wire('감독',`${tname(G.user)}, ${cur.name} 감독 경질`,{tid:G.user,x:{fire:1,nm:cur.name}}); return r; }
function fireMgr(){ if(staffOff())return; if(G.unemp)return; const cur=G.mgr[G.user]; if(!cur||cur.interim)return;
  mgrFireDo(cur,()=>{ if(G.coach){ const gone=clanLeave(cur,G.user,'fire'); if(gone.length)addLog(`${cur.name} 감독 사단이 함께 떠났습니다: ${gone.join(', ')}`); } });
  G.mgr[G.user]=mkInterim(); staffHistory('mgr',G.mgr[G.user],'감독대행 선임',G.user,`${cur.name} 감독 퇴임 후 잔여 시즌 지휘`); try{ mreqCloseOld(); }catch(e){}
  try{ ivRequest('mgr_fire',{nm:cur.name}); }catch(e){}
  stop('감독',`${cur.name} 감독을 경질했습니다. 남은 기간은 ${interimWho(G.mgr[G.user])}이(가) 감독대행을 맡습니다. 새 감독은 스태프·육성 → 감독에서 선임하세요.`); }
/* 실제 대행이 누구인지(검수 11-17 #252: 수석코치 자리가 비면 2군 감독 등 다른 코치가 맡는다) */
function interimWho(I){ const C=G.coach?coachesWork(G.user):{}; const k=I&&I.cid!=null?Object.keys(C).find(x=>C[x]&&C[x].id===I.cid):null; return k?`${(CROLE[k]||{l:'코치'}).l} ${C[k].name}`:'외부에서 데려온 감독대행'; }
/* 감독 자진 사퇴: 잔여 연봉·경질 기사·선수 기분 하락 없이 감독대행 체제로 */
function resignMgr(){ if(G.unemp)return; const cur=G.mgr[G.user]; if(!cur||cur.interim)return; if(G.coach){ const gone=clanLeave(cur,G.user,'resign'); if(gone.length)addLog(`${cur.name} 감독 사단이 함께 떠났습니다: ${gone.join(', ')}`); }
  addLog(`${cur.name} 감독이 자진 사퇴했습니다. 잔여 연봉은 없습니다.`); staffHistory('mgr',cur,'자진 사퇴',G.user);
  G.mgr[G.user]=mkInterim(); staffHistory('mgr',G.mgr[G.user],'감독대행 선임',G.user,`${cur.name} 감독 퇴임 후 잔여 시즌 지휘`); try{ mreqCloseOld(); }catch(e){}
  wire('감독',`${tname(G.user)}, ${cur.name} 감독 자진 사퇴`,{tid:G.user,x:{fire:1,nm:cur.name}}); }
const mgrOf=tid=>G.mgr[tid]||{small:50,pen:50,youth:50,disc:45,tac:45};

