/* ===== 12-18 major surgeries: record, failed rehab / re-surgery, injury-driven early retirement (owner approval 12-18) =====
   Surgery record p.injSurg: every injury of INJ_SURG_D+ days (Tommy John, labrum, rotator cuff, ACL, Achilles...) with
   {hid (injHist id), k, part, d (start day), days, re (an earlier surgery on the same part), o (ability before it), fat (fatigue then),
   t (club), fail (a re-surgery after failed rehab), m (filled from old history)}. Old saves fill it from injHist (injSurgMigrate:
   idempotent, no RNG; the part of an unknown injury comes from the existing hash in injPartOf).
   Failed rehab: INJ_RF_LEAD days before the return from a live surgery record, one hashed check (no main R(), same for all clubs).
   Odds rise with age, the fatigue the player carried into the injury, a minimal rest policy, a weak rehab staff, an early return
   and a same-part re-surgery. A failure adds INJ_RF_DAYS more days (6-12 months) and a small permanent loss.
   Early retirement: every Oct INJ_RET_DAY a player with 2+ surgeries or a same-part re-surgery, or with INJ_RET_MISS+ days out in
   the last three years and a big drop from his best, may start to think about retiring (hashed draw on age, ability, contract,
   standing in the club and personality). Our club hears it from the rehab staff with the numbers and can ask him to try again
   (one talk, result not guaranteed) or respect his choice (default, the same as an AI club). He decides at the season-end
   retirement step (02_offseason) and leaves through the normal retirement path. Off while the new-game world is built. */
const INJ_SURG_D=240, INJ_RF_LEAD=10, INJ_RF_DAYS=[180,365], INJ_RF_BASE=.1;
const INJ_RET_DAY=10, INJ_RET_MISS=540, INJ_RET_DROP=5, INJ_RET_K=1;
const injCU=(...a)=>rngHash('injCar1218',...a)/4294967296;
const injCarOn=()=>typeof injNewOn==='function'&&injNewOn();
/* ---- surgery record ---- */
function injSurgRec(p,h,o){ const part=injPartOf(h,p); return {hid:h.id,k:h.k??null,part,d:h.d??null,y:h.y??(h.d!=null?dobj(h.d).y:null),days:h.days||0,...o}; }
/* pure: stored records plus surgery-length injuries in injHist that are not recorded yet (old saves, world-built careers) */
function injSurgList(p){ if(!p)return []; const S=(p.injSurg||[]).slice(), seen=new Set(S.map(s=>s.hid)), H=p.injHist||[];
  H.forEach((h,i)=>{ if(!h||!((h.days||0)>=INJ_SURG_D))return; const id=injHistoryKey(p,h,i); if(seen.has(id))return; seen.add(id); S.push(injSurgRec(p,{...h,id},{m:1})); });
  const key=s=>s.d??(s.y!=null?dnum(s.y,1,1):0); S.sort((a,b)=>key(a)-key(b)); const parts=new Set();
  return S.map(s=>{ const r=s.re!=null||s.fail?s:{...s,re:parts.has(s.part)?1:0}; parts.add(s.part); return r; }); }
/* store the filled list (idempotent: a second call adds nothing) */
function injSurgFill(p){ const L=injSurgList(p); if(L.length!==(p.injSurg||[]).length||L.some((s,i)=>s!==p.injSurg[i])){ p.injSurg=L; return 1; } return 0; }
function injSurgMigrate(){ if(!G||!G.players)return 0; let n=0; for(const p of Object.values(G.players))if((p.injHist||[]).some(h=>h&&(h.days||0)>=INJ_SURG_D))n+=injSurgFill(p); return n; }
/* injStart hook (live injuries only) */
function injSurgAdd(p,h){ if(!injCarOn()||!h||!((h.days||0)>=INJ_SURG_D))return; injSurgFill(p); p.injSurg=p.injSurg||[]; if(p.injSurg.some(s=>s.hid===h.id))return;
  const re=p.injSurg.some(s=>s.part===injPartOf(h,p))?1:0; p.injSurg.push(injSurgRec(p,h,{re,o:Math.round(ovr(p)*10)/10,fat:Math.round(p.fat||0),t:p.team??null})); }
/* ---- failed rehab ---- */
function injRfStaffF(tid){ let v=55; try{ v=medRehabV(tid); }catch(e){} return clamp(1-(v-55)/120,.75,1.25); }
function injRfPolicyF(tid){ let k='normal'; try{ if(tid!=null)k=fatiguePolicy(tid); }catch(e){} return k==='active'?.85:k==='minimal'?1.2:1; }
/* all factors, for the odds and for the staff wording (largest manageable cause first) */
function injRfFactors(p,s){ const tid=typeof milServing==='function'&&milServing(p)?null:p.team;
  return {age:clamp(1+((p.age||27)-28)*.05,.8,1.5), fat:clamp(.85+(s&&s.fat||0)/200,.85,1.35), pol:tid==null?1:injRfPolicyF(tid), staff:tid==null?1:injRfStaffF(tid), rush:p.rushRet?1.4:1, re:s&&s.re?1.8:1}; }
function injRfP(p,s){ const f=injRfFactors(p,s); return clamp(INJ_RF_BASE*f.age*f.fat*f.pol*f.staff*f.rush*f.re,.02,.3); }
function injRfWhy(p,s){ const f=injRfFactors(p,s), L=[]; if(f.re>1)L.push('같은 부위를 다시 수술한 몸'); if(f.fat>=1.1)L.push(`다칠 때 쌓여 있던 피로(${s.fat})`); if(f.rush>1)L.push('앞당긴 복귀 일정');
  if(f.pol>1)L.push('최소 휴식 운영'); if(f.staff>1.05)L.push('재활 지도 인력 부족'); if(f.age>=1.15)L.push(`${p.age}세의 나이`); return L; }
/* called by injRecoveryTick once the active surgery is INJ_RF_LEAD days or less from its return */
function injRehabCheck(p){ if(!injCarOn()||!(p.injOut>0)||p.injOut>INJ_RF_LEAD)return false; const h=injEpisode(p); if(!h||h.rf||!((h.days||0)>=INJ_SURG_D))return false;
  const s=(p.injSurg||[]).find(x=>x.hid===h.id&&!x.m); if(!s)return false; h.rf=1;
  const pf=injRfP(p,s); if(injCU('rf',p.id,h.id)>=pf)return false;
  const why=injRfWhy(p,s); /* Preserve the factors used by the roll before clearing the failed return plan. */
  const extra=INJ_RF_DAYS[0]+Math.floor(injCU('rfD',p.id,h.id)*(INJ_RF_DAYS[1]-INJ_RF_DAYS[0]+1)); h.rs={d:G.day,n:extra};
  injSetRemaining(p,p.injOut+extra); delete p.rushRet; delete p.rushId;
  const I=INJ[h.k]||{}, part=s.part; let loss=0; for(const st of Object.keys(I.fx||(I.tj?{stf:1,ctl:1}:{}))){ if(p.r[st]==null||p.isP!==(st==='stf'||st==='ctl'||st==='sta'))continue; const a=1+injCU('rfL',p.id,h.id,st)*1.5, b=p.r[st]; p.r[st]=clamp(b-a,20,80); loss+=b-p.r[st]; }
  if(loss>0){ roundR(p); p.pot=Math.max(ovr(p),p.pot-loss*.5); }
  p.injSurg.push({hid:h.id+':rf',k:h.k??null,part,d:G.day,y:G.year,days:extra,re:1,fail:1,o:s.o,fat:s.fat,t:p.team??null});
  if(p.team!=null)p.mor=clamp((p.mor??60)-6,0,100);
  try{ injSync(p); }catch(e){}
  withRng(rngHash('injRfMsg',p.id,h.id),()=>{ const nm=injName(h.k), mon=Math.round(extra/30);
    try{ story(p,`${G.year} ${nm} 재활 중 통증 재발, 재수술(약 ${mon}개월 추가)`,'inj'); }catch(e){}
    if(p.team===G.user&&!G.unemp){ const who=injStaffName(G.user);
      try{ mail(who,`${p.name} 재활 실패 · 재수술`,`단장님, ${p.name}(${posLabel(p)}, ${p.age}세) 재활 건입니다.\n\n복귀를 ${INJ_RF_LEAD}일 남기고 실전 투구·주루 단계에서 ${part} 통증이 다시 올라왔습니다. 정밀 검진 결과 수술 부위가 버티지 못해 재수술이 필요합니다.\n\n· 첫 수술: ${s.d!=null?dmdA(s.d):(s.y||'')+'년'} ${nm}, 재활 ${s.days}일\n· 재수술 뒤 추가 재활: 약 ${mon}개월(${extra}일) · 예상 복귀 ${injRetTxt(p)}\n${why.length?`· 위험을 키운 요인: ${why.join(', ')}\n`:''}\n재수술은 복귀 뒤 기량 회복이 더 더딥니다. 다음 재활 때는 무리하지 않게 일정을 잡겠습니다.`,{imp:true,kind:'부상',ref:p.id,face:p.id,acts:[{l:'선수 보기',a:'player',v:p.id}]}); }catch(e){}
      try{ news('선수',`${tshort(G.user)} ${p.name}, 재활 막바지에 재수술`,`복귀를 앞두고 있던 ${p.name}이(가) ${nm} 부위 통증 재발로 다시 수술대에 오릅니다. 약 ${mon}개월이 더 걸립니다.`,-1,{ref:p.id}); }catch(e){} }
    else if(p.team!=null)try{ wire('부상',`${tshort(p.team)} ${p.name}, 재활 중 통증 재발로 재수술(약 ${mon}개월)`,{tid:p.team,ref:p.id}); }catch(e){} });
  return true; }
function injStaffName(tid){ let c=null; try{ c=medSeat(tid,'at'); }catch(e){} if(c&&c.name)return `${c.name} 트레이너`; let r=null; try{ r=coachesOf(tid).rh; }catch(e){} return r&&r.name?`${r.name} 재활군 코치`:'재활 파트'; }
/* ---- early retirement ---- */
/* days out in [day-3y, day], union of the episodes */
function injMiss3(p,day=G.day){ const lo=day-3*365, I=[]; for(const h of p.injHist||[]){ if(!h||h.d==null)continue; const a=Math.max(lo,h.d), b=Math.min(day,injEnd(h)); if(b>a)I.push([a,b]); }
  I.sort((x,y)=>x[0]-y[0]); let n=0, e=-Infinity; for(const [a,b] of I){ if(b<=e)continue; n+=b-Math.max(a,e); e=b; } return n; }
function injPeak(p,S){ let best=ovr(p); for(const y in p.rh||{}){ try{ best=Math.max(best,ovr({isP:p.isP,pos:p.pos,r:p.rh[y]})); }catch(e){} } for(const s of S||[])if(Number.isFinite(s.o))best=Math.max(best,s.o); return best; }
/* who may think about it (pure, no RNG) */
function injRetCand(p){ if(!p||p.foreign||p.team==null||p.prospect||(p.joinY>G.year)||p.age>=RET_CAP)return null; if(typeof milServing==='function'&&milServing(p))return null;
  const S=injSurgList(p), n=S.length, re=S.some(s=>s.re||s.fail), miss=injMiss3(p), now=ovr(p), peak=injPeak(p,S), drop=Math.max(0,peak-now);
  const a=n>=2||re, b=miss>=INJ_RET_MISS&&drop>=INJ_RET_DROP; if(!a&&!b)return null;
  return {n,re:re?1:0,miss,drop:Math.round(drop*10)/10,peak:Math.round(peak*10)/10,now:Math.round(now*10)/10,S}; }
function injRetYrs(p){ return (p.faC||p.ext)?Math.max(0,(p.yrs||0)-1):0; }
/* chance he starts to think about it, then how strongly he leans (left alone) and how far a talk can move him */
function injRetOdds(p,c){ initPers(p); const P=p.pers||{}, reg=(()=>{ try{ return retRegNow(p); }catch(e){ return false; } })(), yrs=injRetYrs(p), mor=p.mor??60;
  let x=.08+(c.n>=3?.1:c.n>=2?.05:0)+(c.re?.06:0)+(c.miss>=INJ_RET_MISS?.06:0)+clamp((c.drop-3)*.025,0,.2)+clamp(((p.age||27)-29)*.02,-.08,.14)-clamp((c.now-45)*.015,-.08,.15)-(reg?.08:0)-(yrs>=2?.06:yrs===1?.02:0)-((P.pro??10)-10)*.012-((P.amb??11)-11)*.012;
  const pc=clamp(x,0,.6)*INJ_RET_K;
  const pGo=clamp(.55+(x-.2)*.5+(60-mor)/200-((P.amb??11)-11)*.01,.35,.8);
  const pp=clamp(.35+((P.loy??10)-10)*.02+(mor-60)/200+(reg?.1:0)+((p.age||27)<30?.1:0),.15,.65);
  return {pc,pGo:Math.round(pGo*1000)/1000,pp:Math.round(pp*1000)/1000}; }
const injLeanW=x=>x>=.65?'크게':x>=.5?'꽤':'조금';
const injPersW=x=>x>=.55?'크게':x>=.4?'꽤':x>=.25?'조금':'약간';
function injRetDaily(day){ if(!injCarOn())return; const o=dobj(day); if(o.m===10&&o.d===INJ_RET_DAY)injRetConsider(); }
function injRetConsider(){ if(!injCarOn())return []; const out=[];
  for(const p of Object.values(G.players)){ if(p.injRet&&p.injRet.y===G.year)continue; const c=injRetCand(p); if(!c)continue;
    let gone=false; try{ gone=lastSeason(p)||(retPlanOn()?retPlanRetire(p):retireLikely(p)); }catch(e){} if(gone)continue;
    const O=injRetOdds(p,c); if(injCU('retC',G.year,p.id)>=O.pc)continue;
    injSurgFill(p); p.injRet={y:G.year,d:G.day,pGo:O.pGo,pp:O.pp,ch:null,n:c.n,re:c.re,miss:c.miss,drop:c.drop};
    out.push(p); if(p.team===G.user&&!G.unemp)try{ withRng(rngHash('injRetMail',G.year,p.id),()=>injRetMail(p,c)); }catch(e){ console.error(e); } }
  return out; }
function injRetMail(p,c){ const who=injStaffName(G.user), yrs=injRetYrs(p), surg=c.S.map(s=>`${s.d!=null?dobj(s.d).y:s.y}년 ${s.k?injName(s.k):'큰 부상'}${s.fail?'(재활 실패 뒤 재수술)':s.re?'(같은 부위 재수술)':''} · ${s.days}일`);
  const r=p.injRet, exp=Math.max(7,KD(10,31)-G.day);
  const sit=`단장님, ${who}입니다. ${p.name}(${posLabel(p)}, ${p.age}세) 선수 건으로 말씀드립니다.\n\n요즘 재활실에서 이야기를 나누다 보면 "몸이 예전 같지 않다"는 말을 자주 합니다. 은퇴를 진지하게 고민하고 있습니다.\n\n· 큰 수술 ${c.n}회${surg.length?`: ${surg.join(' / ')}`:''}\n· 최근 3년 결장 ${c.miss}일\n· 능력 ${dv(c.now)} (가장 좋았을 때 ${dv(c.peak)})\n· 남은 계약 ${yrs?`${yrs}년 · 연봉 ${money(p.sal||0)}`:'올해로 끝'}\n\n본인은 은퇴 쪽으로 ${injLeanW(r.pGo)} 기울어 있습니다. 스토브리그가 시작되면 스스로 결정합니다. 단장님이 직접 만나 한 번 더 도전해 보자고 하면 마음이 바뀔 수도 있습니다.`;
  evNew('injRet',`${p.name}, 부상으로 은퇴 고민`,sit,[{l:'면담으로 한 번 더 도전 권유',fx:`마음을 돌릴 가능성 ${injPersW(r.pp)} 있음 · 남으면 의욕이 오릅니다 · 결과는 보장되지 않습니다`},{l:'뜻 존중',fx:'스토브리그가 시작되면 선수가 스스로 결정합니다'}],{def:1,exp,cat:'retire',data:{pid:p.id,y:G.year},from:who,ref:p.id,face:p.id}); }
EVH.injRet={ canBtn:true, can(e){ return G.unemp?'맡은 구단이 없습니다.':''; }, pick(e,i){ const p=G.players[e.data.pid]; if(!p||p.team!==G.user)return '이제 우리 선수가 아닙니다.'; const r=p.injRet; if(!r||r.y!==e.data.y||e.data.y!==G.year||r.done)return '지난 시즌의 일입니다.';
  if(i===0){ r.ch='ask'; try{ story(p,`${G.year} 부상 은퇴 고민 중 단장 면담`,'move'); }catch(x){} return `${p.name}을(를) 만났습니다. "단장님 말씀은 잘 알겠습니다. 조금 더 생각해 보겠습니다." 결정은 스토브리그가 시작될 때 나옵니다.`; }
  r.ch='resp'; return `${p.name}의 뜻을 존중하기로 했습니다. 스토브리그가 시작되면 스스로 결정합니다.`; } };
/* season-end retirement step (02_offseason): true = retires now through the normal path. Same function for every club */
function injRetGo(p){ const r=p&&p.injRet; if(!injCarOn()||!r||r.y!==G.year||r.done||p.team==null)return false; r.done=1;
  const pr=r.ch==='ask'?r.pGo*(1-r.pp):r.pGo, go=injCU('retD',G.year,p.id)<pr, tid=p.team, mine=tid===G.user&&!G.unemp; r.go=go?1:0;
  withRng(rngHash('injRetMsg',G.year,p.id),()=>{
    if(!go){ p.mor=clamp((p.mor??60)+(r.ch==='ask'?6:2),0,100); if(r.ch==='ask')p.injRet.keep=1;
      try{ story(p,`${G.year} ${r.ch==='ask'?'단장의 권유로 ':''}은퇴 대신 재기 도전`,'move'); }catch(e){}
      if(mine)try{ note('선수',`${p.name}이(가) 은퇴 고민 끝에 한 번 더 도전하기로 했습니다.${r.ch==='ask'?' 면담이 힘이 됐다고 합니다. 의욕이 올랐습니다.':''}`,p.id); }catch(e){}
      return; }
    p.retInj=G.year;
    try{ story(p,`${G.year} 부상으로 이른 은퇴 (${p.age}세 · 큰 수술 ${r.n}회)`,'move'); }catch(e){}
    try{ news(mine?'구단':'리그',`${tshort(tid)} ${p.name}(${p.age}세), 부상 끝에 이른 은퇴`,`거듭된 수술과 재활에 지친 ${p.name}이(가) ${p.age}세에 유니폼을 벗습니다. 큰 수술 ${r.n}회, 최근 3년 결장 ${r.miss}일.${r.ch==='ask'?' 구단의 만류에도 뜻을 굽히지 않았습니다.':''} 남은 계약은 은퇴와 함께 끝납니다.`,mine?-1:0,{tid,ref:p.id}); }catch(e){}
    try{ wire('은퇴',`${tshort(tid)} ${p.name}(${p.age}세), 부상으로 이른 은퇴`,{tid,ref:p.id}); }catch(e){} });
  return go; }
/* profile: short list for the injury tab help */
function injSurgTxt(p){ return injSurgList(p).map(s=>`${s.d!=null?dobj(s.d).y:s.y??''}년 ${s.k?injName(s.k):'큰 부상'} ${s.days}일${s.fail?' (재활 실패 뒤 재수술)':s.re?' (같은 부위 재수술)':''}`); }
