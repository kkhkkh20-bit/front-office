/* ===== Club posting offer (cafe 12-19): the club asks the player to go abroad =====
   Since 12-17 (61p) a player under a multi-year deal without an open posting clause does not ask to be posted. The club may still want to send him
   (payroll, rebuild, fee). The GM offers posting; the player answers.
   - Who: own domestic player who could file now (postApplyWhy: window Nov 1 - Dec 5, service, age market, military, not abroad before, not filed),
     one offer per player per winter (p.pgo={y,ok}).
   - Answer: chance from overseas will (postWill + postPull + postStar, the same sum as postWant/postAmbLv, no main R()), age, seasons left on
     the deal and morale. A player who already asked (open 'post' request) accepts. One hashed roll withRng(rngHash('postOffer',year,id)).
   - Accept: the usual filing (postStart), same result day and bids as any posting. Refuse: a mail to the user, no morale change.
   - AI clubs use the same functions (pgoTry): on Nov 12 each AI club offers at most one high-paid player with 2+ seasons left on his deal
     when the payroll is near the cap or the club is rebuilding, and overseas clubs are likely to bid (postEst).
   - The 12-17 player-side rule is unchanged. Off during buildWorld; only winter days, so the new-game world matches main. No migration. */
const PGO={day:[11,12],hiCap:.05,payCap:.95,pM:.3};
function pgoWhy(p,tid){ if(!p||p.foreign||p.team==null||p.team!==tid)return '소속 국내 선수만 포스팅을 제안할 수 있습니다.'; if(tid===G.user&&G.unemp)return '구단을 맡고 있지 않습니다.';
  const w=postApplyWhy(p,tid); if(w)return w; if(p.pgo&&p.pgo.y===G.year)return p.pgo.ok?'이미 포스팅을 신청했습니다.':'이번 겨울에 이미 포스팅을 제안했고 선수가 거절했습니다.'; return ''; }
const pgoAsked=p=>(G.evs||[]).some(e=>e.k==='post'&&!e.done&&e.data?.pid===p.id);
/* acceptance chance 0..1, no randomness, nothing written */
function pgoOdds(p){ if(!p)return 0; if(pgoAsked(p))return 1;
  const w=postWill(p)+postPull(p)+postStar(p); let x=clamp(.1+(w-25)*.016,.05,.9);
  if(p.age<=27)x+=.05; else if(p.age>=32)x-=.1;
  if(p.faC&&(p.yrs||0)>1)x-=.04*Math.min(3,(p.yrs||0)-1); /* a long domestic deal is security at home */
  x+=clamp((60-(p.mor??60))/250,-.12,.12); /* an unhappy player is readier to leave */
  return clamp(x,.03,.95); }
const pgoLv=x=>x>=.7?'높음':x>=.45?'보통':x>=.2?'낮음':'매우 낮음';
/* the one function for the user and AI clubs: returns {ok,why,x} */
function pgoTry(p,tid){ if(WORLD_BUILD>0)return {ok:false,why:'세계를 만드는 중입니다.'}; const why=pgoWhy(p,tid); if(why)return {ok:false,why};
  const pr=pgoOdds(p), ok=pr>=1||withRng(rngHash('postOffer',G.year,p.id),()=>R())<pr; p.pgo={y:G.year,ok:ok?1:0};
  if(!ok){ if(tid===G.user)try{ mail('운영팀',`${p.name}, 포스팅 제안 거절`,`${p.name}이(가) 구단의 포스팅 제안을 거절했습니다. 지금은 국내에서 계속 뛰고 싶다는 뜻입니다. 이번 겨울에는 다시 제안할 수 없습니다.`,{ref:p.id}); }catch(e){} return {ok:false,why:'refused'}; }
  const x=withRng(rngHash('postOfferGo',G.year,p.id),()=>postStart(p)); /* no main R(): filing news and wire on a hashed stream */ try{ story(p,`${G.year} 구단 제안으로 포스팅 신청`,'move'); }catch(e){} return {ok:true,x}; }
/* user action */
function pgoAsk(id){ const p=G.players[id], r=pgoTry(p,G.user); if(r.ok)return `${p.name}이(가) 포스팅 제안을 받아들였습니다. 포스팅을 신청했고 ${dmd(r.x.day)}에 MLB·NPB 구단 제안과 결과가 나옵니다.`;
  return r.why==='refused'?`${p.name}이(가) 포스팅 제안을 거절했습니다. 이번 겨울에는 다시 제안할 수 없습니다.`:r.why; }
/* AI clubs: same eligibility and answer; the club side is the AI's reason to offer */
function pgoAiPick(t){ const ci=capInfo(t.id), pl=planOf(t,true)||'next', burden=ci.cap>0&&ci.pay>=ci.cap*PGO.payCap, rebuild=pl==='build'||pl==='tight'; if(!burden&&!rebuild)return null;
  const hi=ci.cap*PGO.hiCap;
  return Object.values(G.players).filter(p=>p.team===t.id&&!p.foreign&&p.faC&&(p.yrs||0)>1&&(p.sal||0)>=hi&&!pgoWhy(p,t.id)&&postEst(p).pM>=PGO.pM).sort((a,b)=>(b.sal||0)-(a.sal||0)||String(a.id).localeCompare(String(b.id)))[0]||null; }
function pgoDaily(day){ if(WORLD_BUILD>0||day!==KD(PGO.day[0],PGO.day[1])||G.rolled!==G.year)return 0; let n=0;
  for(const t of G.teams){ if(t.id===ME())continue; let p=null; try{ p=pgoAiPick(t); }catch(e){} if(!p)continue; if(pgoTry(p,t.id).ok)n++; } return n; }
