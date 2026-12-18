/* ===== 은퇴 후 스태프 제안 (cafe 12-05 뉴비곰: "면담으로 은퇴와 지도자 전향을 권하고 싶다. 40세 가까운 프랜차이즈 선수를 다른 구단에 보낼 수 없다") =====
   Next to 은퇴 권유 (same eligibility: our domestic players 36+, one ask per player per year, shared with 은퇴 권유 via p.retSugY).
   The GM offers a staff job after retirement: a coach role chosen from his playing profile, scout, or front office, with a salary.
   Staff aptitude (지도자 자질) is a deterministic profile (stfProf): personality (p.pers), playing ratings (p.r) and career WAR, hashed noise keyed on the player id (hn, no RNG).
   The card shows it as a range that always contains the real value; the range narrows with his 1군 seasons at our club, other clubs' players stay wide.
   On acceptance the profile is frozen into p.stfOf, and that frozen value is exactly what he has as staff (stfJoin, called from obFromPlayer).
   Accept: retires now in the offseason (retSugNow) or at season end (p.lastY); fans and the clubhouse react, more for a franchise player.
   Refuse: mood -6, GM relation -6; no new ask (offer or 은퇴 권유) this year.
   AI parity (stfAiPick, offseason loop): AI clubs rarely offer the same to their own franchise veterans 36+ (same probability formula, same refusal cost, same coach replacement and hiring rules). Hashed draws (withRng(rngHash)), main R() count unchanged.
   Review 12-05 (codex): the card reads the frozen profile once agreed; ordinary retirements use the same profile (obFromPlayer), so the card's promise holds for every retiree;
   an agreed job wins over the playing-coach path; an agreed retirement cannot be talked out of, and the player cannot be traded (tradeEligible) or released into free agency (releasePlayer retires him now);
   front office keeps its aptitude and a 2-year salary; a full scout room leaves him first in line (kept across market refreshes). Reading the profile never writes the player.
   Off while the new-game world is built. */
const STF_APT_AGE=33, STF_AI_P=.06, STF_AI_TEN=8;
const STF_K={coach:'코치',scout:'스카우트',front:'프런트'};
const stfOn=()=>!(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0);
/* 1군 seasons with the club (same 100 PA / 120 outs line as teamTenure); service before records began counts for a one-club player (as obCareer) */
function stfTen(p,tid){ tid=tid??p.team; const H=(p.hist||[]).filter(h=>h&&h.src!=='import'&&h.lvl==='1군'&&!h.y2); let n=new Set(H.filter(h=>h.t===tid&&((h.pa||0)>=100||(h.outs||0)>=120)).map(h=>h.y)).size;
  if(p.team===tid&&!G.fd&&H.every(h=>h.t===tid))n+=Math.max(0,(p.svc||0)-new Set(H.map(h=>h.y)).size); return n; }
function stfFranchise(p,tid){ tid=tid??p.team; return !!(p.fr&&p.fr.tid===tid)||stfTen(p,tid)>=STF_AI_TEN; }
/* coach roles by playing profile: pitchers (선발 → 투수코치 first, 불펜 → 불펜코치 first), catchers, other fielders (타격·수비·주루) */
function stfCoachRoles(p){ if(p.isP)return p.role&&p.role!=='SP'?['bp','pc','fp']:['pc','bp','fp']; if(p.pos==='C')return ['cc','bc','fc']; return ['bc','dc','rc']; }
const stfH=(p,k)=>hn('stf'+k,String(p.id));
/* read-only view with personality and mood filled the way initPers would (old saves): never writes the stored player */
function stfView(p){ if(p.pers&&p.mor!=null)return p; const q={id:p.id,pers:p.pers,mor:p.mor}; initPers(q); return {...p,pers:q.pers,mor:q.mor}; }
function stfProf(p){ p=stfView(p); const P=p.pers; let war=0; try{ war=obCareer(p).war; }catch(e){} war=Number.isFinite(+war)?+war:0;
  const cat=!p.isP&&p.pos==='C', aw=(p.aw||[]).length;
  const {sk,dv}=obSkDv(war,cat,P,(sd,k)=>stfH(p,k)*sd);
  const fame=Math.round(clamp((war>=24||aw>=2?72:30)+war*.6,25,95));
  const ob={id:'sf'+p.id,abKey:'sf'+p.id,isP:!!p.isP,pos:posLabel(p),cat,pr:{...(p.r||{})},pers:{...P},sk,dv};
  const coach=stfCoachRoles(p).map(role=>{ const c={role,ab:obAb(ob,role)}; coachSync(c); return {k:'coach',role,ab:c.ab,sk:c.sk,dv:c.dv,sal:round5(clamp(55+(Math.max(c.sk,c.dv)-50)*4.5+(fame>=70?40:0),45,340))}; });
  const sc=clamp(Math.round(1.5+P.pro/8+clamp(.5+stfH(p,'sc')*.29,0,.99)),1,5);
  const fa=Math.round(clamp(40+P.amb*1.1+P.pro*.9+(P.loy-10)*.4+stfH(p,'fr')*3-20,25,85));
  const a0=coach[0].ab, t20=v=>Math.round(clamp(v*3.5+10,20,80));
  const tr={lead:Math.round(clamp(28+P.loy*1.1+(20-P.temp)*.8+P.pro*.6+(fame>=70?6:0),20,80)),teach:Math.round(avg(coach.map(c=>c.sk))),com:a0.com,ana:a0.ana,pro:t20(P.pro),amb:t20(P.amb),loy:t20(P.loy)};
  return {war,fame,sk,dv,coach,scout:{k:'scout',sc,sal:SCOUT_SAL[sc]||SCOUT_SAL[1]},front:{k:'front',fa,sal:round5(clamp(50+(fa-50)*2+(fame>=70?20:0),40,160))},tr}; }
/* uncertainty half-width: our player, 1군 seasons with us narrow it (8 → 2); anyone else 10 */
function stfW(p){ if(!G.unemp&&p.team===G.user)return clamp(Math.round(8-stfTen(p,G.user)*.6),2,8); return 10; }
function stfRange(p,key,v,w){ w=w??stfW(p); const o=clamp(hn('stfR'+key,p.id+':'+w)*w*.5,-(w-1),w-1); return [Math.round(v-w+o),Math.round(v+w+o)]; } /* |o|<w: the range always holds v */
const stfGrade=x=>x>=68?'A':x>=60?'B':x>=52?'C':x>=44?'D':'E';
const stfGradeR=(lo,hi)=>{ const a=stfGrade(hi), b=stfGrade(lo); return a===b?a:a+'~'+b; };
function stfScR(p,sc,w){ w=w??stfW(p); if(w<=3)return [sc,sc]; const o=hn('stfRsc',p.id+':'+w)>0?1:0; return [clamp(sc-1+o,1,5),clamp(sc+o,1,5)]; }
/* what the 지도자 자질 card shows: the frozen profile once he agreed (stfAccept), else the live one */
function stfCardProf(p){ return p.stfOf&&p.stfOf.P||stfProf(p); }
/* offer options (frozen copy on accept) */
function stfOptions(p){ const P=stfProf(p); return [...P.coach.map(c=>({...c,l:CROLE[c.role].l})),{...P.scout,l:'스카우트'},{...P.front,l:'프런트 직원'}]; }
/* acceptance: same shape as retSugP (age, ability, mood, ambition), plus: a job offer is welcome, long tenure with the club, good relation with the GM, little playing time; a star still producing says no */
function stfRel(p){ try{ const k=relGmKey(p.team); return k?relVal(k,'pl:'+p.id):0; }catch(e){ return 0; } }
function stfOfP(p,k){ p=stfView(p); const P=p.pers, ten=stfTen(p), played=retPlayedY(p), o=ovr(p);
  const fit=k==='coach'?(P.pro-10)*.01+(!p.isP&&p.pos==='C'?.03:0):k==='scout'?(10-P.amb)*.008:(P.amb-11)*.01;
  return clamp(retSugP(p)+.1+Math.min(.15,ten*.015)+stfRel(p)/400+(played?0:.08)-(played&&o>=58?.12:0)+fit,.05,.92); }
function stfOfWhy(p){ if(p&&p.foreign)return '국내 선수에게 스태프 자리를 제안할 수 있습니다.'; const w=retSugWhy(p); if(w)return w.replace('은퇴를 권할','스태프 자리를 제안할').replace('은퇴를 권했습니다','은퇴나 스태프 자리를 이야기했습니다'); return ''; }
/* our offer */
function stfOffer(id,k,role){ if(staffOff()&&k!=='scout')return {ok:false,msg:STAFF_OFF_MSG}; const p=G.players[id], why=stfOfWhy(p); if(why)return {ok:false,msg:why};
  const O=stfOptions(p).find(o=>o.k===k&&(k!=='coach'||o.role===role)); if(!O)return {ok:false,msg:'제안할 수 없는 자리입니다.'};
  p.retSugY=G.year; const pr=stfOfP(p,k), yes=withRng(rngHash('stfOf',G.year,p.id),()=>R())<pr;
  if(!yes){ stfRefuse(p,O,G.user);
    return {ok:true,acc:false,msg:`${p.name}: "아직은 선수로 더 뛰고 싶습니다." ${O.l} 제안을 거절했습니다. 기분과 단장과의 관계가 조금 나빠졌고, 올해는 다시 제안할 수 없습니다.`}; }
  return stfAccept(p,O,G.user); }
function stfRefuse(p,O,tid){ p.retSugY=G.year; p.mor=clamp((p.mor??60)-6,0,100); try{ const g=relGmKey(tid); if(g)relAdd(g,'pl:'+p.id,-6,'sfr',g); }catch(e){} try{ story(p,`${G.year} ${tid===G.user?'구단':tshort(tid)}의 은퇴 후 ${O.l} 제안을 거절`,'move'); }catch(e){} }
/* frozen profile for the card once agreed (the ranges keep holding what he gets) */
const stfSnap=P=>({coach:P.coach.map(c=>({k:'coach',role:c.role,sk:c.sk,dv:c.dv,sal:c.sal})),scout:{...P.scout},front:{...P.front},tr:{...P.tr}});
let STF_MSG=''; /* what stfJoin did, for the acceptance message (not saved) */
function stfAccept(p,O,tid){ const fr=stfFranchise(p,tid), nm=p.name, mine=tid===G.user&&!G.unemp;
  p.stfOf={tid,k:O.k,role:O.role||null,l:O.l,sal:O.sal,sk:O.sk??null,dv:O.dv??null,ab:O.ab?{...O.ab}:null,sc:O.sc??null,fa:O.fa??null,y:G.year,fr:fr?1:0,P:stfSnap(stfProf(p))};
  if(p.retN&&p.retN.y===G.year){ p.retN.tr=p.retN.tr||{sug:1}; delete p.retN.keep; } /* agreed retirement: no dissuasion (09r retCanPers) */
  p.retSugY=G.year; p.mor=clamp((p.mor??60)+4,0,100);
  try{ const g=relGmKey(tid); if(g)relAdd(g,'pl:'+p.id,fr?8:5,'sfo',g); }catch(e){}
  for(const q of playersOf(tid))if(q!==p)q.mor=clamp((q.mor??60)+(fr?2:1),0,100); /* clubhouse */
  if(mine){ prInit(); G.pr.fan=clamp(G.pr.fan+(fr?3:1),0,100); }
  const when=!mine?'ai':retSugNow()?'now':'end';
  try{ story(p,`${G.year} 은퇴 후 ${tshort(tid)} ${O.l} 제안 수락`,'move'); }catch(e){}
  try{ news('구단',`${tshort(tid)} ${nm}, ${when==='end'?'올 시즌 끝으로 은퇴 후':'은퇴 후'} ${O.l}로`,`${nm}(${p.age}세)이(가) 구단과 면담한 뒤 ${when==='end'?'이번 시즌을 마지막으로 뛰고':'유니폼을 벗고'} ${O.l}로 구단에 남기로 했습니다.${fr?' 팬들은 프랜차이즈 스타가 끝까지 구단과 함께한다며 반기고 있습니다.':''}`,mine?2:1,{tid,ref:p.id,fanW:mine?1:0}); }catch(e){}
  if(when==='now'){ STF_MSG=''; retireNowUser(p); const j=STF_MSG; STF_MSG=''; return {ok:true,acc:true,now:true,msg:`${nm}이(가) 제안을 받아들여 은퇴했습니다. ${j||`${O.l}(으)로 합류했습니다.`}${fr?' 팬 여론과 선수단 분위기가 크게 좋아졌습니다.':' 팬 여론과 선수단 분위기가 좋아졌습니다.'}`}; }
  if(when==='ai')return {ok:true,acc:true,ai:true};
  p.lastY=G.year; return {ok:true,acc:true,now:false,msg:`${nm}이(가) 제안을 받아들였습니다. 이번 시즌을 마치고 은퇴해 ${O.l}(으)로 합류합니다(남은 계약 연봉은 없습니다).`}; }
/* called from obFromPlayer with the new OB: put him in the agreed job with the frozen ratings. Our club and AI clubs follow the same steps:
   coach → common hiring rules (coachHireWhy); the agreed seat's incumbent is replaced with severance; if the rules block it he waits first in the club's coach candidates (res).
   scout → our scout room if there is space, else first in our candidates (kept across refreshes); AI clubs record him as their scout.
   front → front-office job with his aptitude (ob.fa) and a 2-year salary (obYear charges the second year). */
function stfJoin(ob,p){ const s=p.stfOf; if(!s||!ob)return; delete p.stfOf; if(G.pcoach)delete G.pcoach[p.id]; if(ob.team!==s.tid||!team(s.tid))return; if(staffOff()&&s.k!=='scout')return; /* 12-16 staff off: an offer accepted before it was turned off lapses (the OB keeps his own path) */
  return withRng(rngHash('stfJoin',G.year,p.id),()=>{ ob.stfOf=1; ob.path=s.k; ob.readyY=G.year; ob.bond=(ob.bond||0)+15; ob.abKey='sf'+p.id; if(s.sk!=null){ ob.sk=s.sk; ob.dv=s.dv; } if(s.sc!=null)ob.sc=s.sc; if(s.fa!=null)ob.fa=s.fa;
    const mine=s.tid===G.user&&!G.unemp, t=team(s.tid), say=(m,mt,mb,kind)=>{ STF_MSG=m; if(mine)mail('운영팀',mt,mb,{kind}); };
    if(s.k==='coach'){ const c=obCoach(ob), rl=CROLE[s.role].l; c.role=s.role; c.ab={...s.ab}; coachSync(c); c.sal=s.sal; c.car=`${tshort(s.tid)} ${ob.pos} 출신 · 은퇴 후 구단 제안으로 지도자 전향`; c.stfOf=1;
      G.cmarket=(G.cmarket||[]).filter(x=>x.ob!==ob.id&&x.id!==c.id);
      const wait=err=>{ c.res=s.tid; G.cmarket.unshift(c); say(`${rl} 계약은 바로 맺지 못해(${err}) 코치 후보 맨 앞 우선 협상 대상으로 올렸습니다.`,`${ob.name} ${rl} 합류 보류`,`${ob.name}이(가) 은퇴했지만 ${rl} 계약을 바로 맺지 못했습니다: ${err}\n코치 후보 맨 앞에 우선 협상 대상으로 올려 두었습니다.`,'코치'); };
      if(mine){ c.res=G.user; G.cmarket.unshift(c); let err=''; try{ err=hireCoach(c.id,2,{role:s.role,vac:true})||''; }catch(e){ err='계약 처리 오류'; }
        if(err){ G.cmarket=G.cmarket.filter(x=>x!==c); wait(err); return; }
        say(`${rl}(으)로 합류했습니다.`,`${ob.name}, ${rl} 합류`,`${ob.name}이(가) 약속대로 ${rl}(으)로 합류했습니다(2년, 연 ${money(s.sal)}).`,'코치'); return; }
      const C=G.coach&&G.coach[s.tid]; if(!C){ wait('코치진 정보 없음'); return; }
      let err=''; try{ err=coachHireWhy(s.tid,c,{years:2,to:s.role})||''; }catch(e){ err='계약 처리 오류'; } if(err){ wait(err); return; }
      const old=C[s.role]; if(old){ coachPaySev(s.tid,old); try{ staffHistory('coach',old,'계약 종료',s.tid,'은퇴 선수 코치 전향에 따른 교체'); }catch(e){} old.yrs=0; if(!coachStayHold(s.tid,s.role,old,true)){ old.clan=null; G.cmarket.push(old); try{ interimLeft(old,s.tid); }catch(e){} } } /* 12-18 QC #1 */
      staffCt(c,2); C[s.role]=c; try{ obTaken(ob.id,c); }catch(e){} try{ staffHistory('coach',c,'영입',s.tid,`은퇴 후 전향 · 연 ${money(c.sal)}`); }catch(e){} try{ wire('코치',`${tshort(s.tid)} 프랜차이즈 ${ob.name}, 은퇴 후 ${rl}로`,{tid:s.tid}); }catch(e){}
      STF_MSG=`${rl}(으)로 합류했습니다.`; return; }
    if(s.k==='scout'){ const sc=obScout(ob); sc.skill=s.sc; sc.sal=s.sal;
      if(mine){ if(scCount()<scoutMax()){ sc.since=G.day; G.scouts.push(sc); STF_MSG='스카우트로 합류했습니다.'; return; }
        sc.res=G.user; G.scoutMarket=(G.scoutMarket||[]).filter(x=>x.ob!==ob.id); G.scoutMarket.unshift(sc);
        say(`스카우트 자리가 꽉 차(${scCount()}/${scoutMax()}) 스카우트 후보 맨 앞에 올렸습니다. 자리를 비우면 바로 계약할 수 있습니다.`,`${ob.name} 스카우트 합류 대기`,`${ob.name}이(가) 은퇴했지만 스카우트 자리가 꽉 차 있습니다. 스카우트 후보 맨 앞(안목 ${s.sc}, 연 ${money(s.sal)})에 올려 두었습니다. 자리가 나면 바로 계약할 수 있습니다.`,'스카우트'); return; }
      ob.alt={k:'front',tid:s.tid,t:`${tshort(s.tid)} 스카우트`}; STF_MSG='스카우트로 합류했습니다.'; return; }
    ob.alt={k:'front',tid:s.tid,t:`${tfull(t)} 프런트`,fa:s.fa,sal:s.sal,ce:G.year+1,paidY:G.year}; try{ mine?ledgerMe('etc',s.sal):ledger(s.tid,'etc',s.sal); }catch(e){} STF_MSG='프런트 직원으로 합류했습니다.'; }); }
/* front salary (stfJoin): 2 seasons, the first paid at joining, the second in the next winter's OB year */
function stfFrontPay(ob){ const a=ob&&ob.alt; if(!a||a.sal==null||a.ce==null||a.paidY===G.year||G.year>a.ce||ob.retY===G.year)return; a.paidY=G.year; try{ a.tid===G.user&&!G.unemp?ledgerMe('etc',a.sal):ledger(a.tid,'etc',a.sal); }catch(e){} }
/* AI parity: offseason, AI club's own franchise veteran (36+ like ours, 8+ 1군 seasons there or franchise star) not already persuaded to play on; the club asks rarely, he answers with the same formula.
   The club offers the coach seat that fits (an empty one first); refusal costs the same mood and relation as ours */
function stfAiPick(p){ if(!stfOn()||!p||p.foreign||p.team==null||p.team===ME()||p.prospect||p.age<RET_SUG_AGE||p.stfOf||lastSeason(p)||p.retSugY===G.year)return false; if(!stfFranchise(p))return false;
  if((p.retN&&p.retN.y===G.year&&p.retN.keep)||retDelayOk(p))return false;
  return withRng(rngHash('stfAI',G.year,p.id),()=>{ if(R()>=STF_AI_P)return false; const C=G.coach&&G.coach[p.team]||{}, L=stfOptions(p).filter(o=>o.k==='coach'), O=L.find(o=>!C[o.role])||L[0];
    if(R()>=stfOfP(p,'coach')){ stfRefuse(p,O,p.team); return false; } stfAccept(p,O,p.team); return true; }); }
/* releasing a player who agreed to stay as staff: he is not set free (the season-end retirement skips free agents); he retires now and takes the agreed job */
function stfRelease(p){ const l=p.stfOf.l, nm=p.name; STF_MSG=''; try{ story(p,`${G.year} 방출 대신 은퇴해 ${l}(으)로`,'move'); }catch(e){} retireNowUser(p); const j=STF_MSG; STF_MSG='';
  addLog(`${nm}은(는) 은퇴 후 ${l}(으)로 남기로 합의한 선수라 방출 대신 지금 은퇴했습니다. ${j||`${l}(으)로 합류했습니다.`} 남은 선수 계약 연봉은 없습니다.`); }
