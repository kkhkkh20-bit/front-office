/* ===== 은퇴 예고·만류 (fmkorea 11-25 Robos + owner additions 11-25) =====
   Timing: on Feb 1 (camp, after the winter aging and the farewell draw lastSeasonDecl) every domestic player who will retire after this season announces it:
   farewell (lastY, 'fw'), below the age/skill line (retireRule, 'dec') or at the age limit RET_CAP ('cap'). Later notices only when something new and clear happens:
   Jun 2 (after the second half of the winter decline) a player far below the line (RET_LATE_M) ('late'), Sep 1 a veteran who spent the season in 2군 and chose to retire (vetRetAsk, 'farm').
   From the notice to the season-end decision the club can ask him to stay (만류): odds retPersP (ability vs the line, 1군 role, age, archetype, morale, milestone, retention bonus offer).
   One attempt per player and season, drawn from a fixed hash (rngHash('retPers',year,id)), so the user and AI clubs get the same odds and the same draw. AI clubs ask players they still use (regulars or top 14).
   Season end (offseason): with the plan active this season (G.retPlanY), only announced players who were not persuaded retire, plus the age limit; an unannounced player below the line plays one more year (no surprise retirements).
   Old saves that load after Feb 1 keep the old season-end rule until the next Feb 1. Off while the new-game world is built. No main R() calls. */
const RET_LATE_M=4, RET_REG_PA=300, RET_REG_OUTS=150, RET_TOP=14;
const retPlanOn=()=>retNewOn()&&!!G&&G.retPlanY===G.year;
/* owner QC 12-18 #2: a two-way player is a regular when either side was (a 450-PA batter switched to pitcher keeps the bonus). twOtherSeason reads the other side, no RNG */
const retRegSide=(q,a)=>q.isP?((a&&a.outs)||0)>=RET_REG_OUTS:((a&&a.pa)||0)>=RET_REG_PA;
function retReg(p,y){ if(retRegSide(p,seasonTotal(p,y,'1군')))return true; const o=typeof twOtherSeason==='function'?twOtherSeason(p,y):null; return !!(o&&retRegSide(o.p,o.h)); }
const retRegNow=p=>retReg(p,G.year-1)||retReg(p,G.year);
const retNoticed=p=>!!(p&&p.retN&&p.retN.y===G.year);
function retPlanRetire(p){ return p.age>=RET_CAP||lastSeason(p)||(retNoticed(p)&&!p.retN.keep)||(p.foreign&&retForeignAge(p)&&!retDelayOk(p)); }
function retLine(p){ return p.age>=RET_AGE?retOldO(p.age):RET_VET_O; }
function retPersP(p,offer){ const k=(p.retN&&p.retN.k)||'dec', a=retArch(p), v=retO(p);
  const x=.35+clamp((v-retLine(p))*.03,-.2,.25)+(retRegNow(p)?.15:0)-Math.max(0,p.age-37)*.06+(a==='iron'?.2:a==='walk'?-.25:0)+((p.mor??60)-60)/150+(offer?.12:0)+(k==='fw'?-.15:k==='farm'?-.05:0)+(retMileNear(p)?.12:0);
  return clamp(x,.05,.85); }
const retOfferCost=p=>Math.max(30,Math.round((p.sal||0)*.1));
const retCanPers=p=>retNoticed(p)&&!p.retN.keep&&p.retN.tr==null&&p.retN.k!=='cap'&&p.age<RET_CAP;
/* 만류 시도(우리·AI 같은 함수). 성공하면 한 해 더(retDelay, 은퇴 예고 취소), 보전 약속 비용은 성공했을 때만 */
function retPersuade(p,offer){ if(!retCanPers(p))return {ok:false,msg:'지금은 만류할 수 없습니다.'}; const pr=retPersP(p,offer), x=withRng(rngHash('retPers',G.year,p.id),()=>R()), yes=x<pr, tid=p.team;
  p.retN.tr={by:tid,offer:offer?1:0,pr:+pr.toFixed(3),ok:yes?1:0,d:G.day};
  if(!yes){ p.mor=clamp((p.mor??60)-3,0,100); try{ story(p,`${G.year} 구단의 은퇴 만류에도 뜻을 굽히지 않음`,'move'); }catch(e){} return {ok:true,yes:false,pr,msg:`${p.name}: "마음을 굳혔습니다. 마지막 시즌을 잘 마치겠습니다." 은퇴 뜻을 굽히지 않았습니다.`}; }
  const c=offer?retOfferCost(p):0; if(c){ if(tid===ME())ledgerMe('etc',c); else ledger(tid,'etc',c); }
  p.retN.keep=1; p.retDelay=G.year; if(p.lastY===G.year)delete p.lastY; p.mor=clamp((p.mor??60)+3,0,100);
  try{ story(p,`${G.year} 구단의 만류로 은퇴를 미루고 한 해 더`,'move'); }catch(e){}
  try{ withRng(rngHash('retPersMsg',G.year,p.id),()=>news(tid===G.user?'구단':'리그',`${tshort(tid)} ${p.name}(${p.age}세), 은퇴 미루고 한 시즌 더`,`구단의 만류에 ${p.name}이(가) 은퇴 뜻을 거두고 다음 시즌에도 뛰기로 했습니다.${c?` 구단은 ${money(c)}의 보전을 약속했습니다.`:''}`,tid===G.user?1:0,{tid,ref:p.id})); }catch(e){}
  return {ok:true,yes:true,pr,cost:c,msg:`${p.name}이(가) 은퇴를 미루고 한 시즌 더 뛰기로 했습니다.${c?` 보전 약속 ${money(c)}.`:''}`}; }
function retAiWants(p){ if(!retCanPers(p))return false; if(retRegNow(p))return true; const L=(p.foreign?[...domestic(p.team),p]:domestic(p.team).slice()).sort((a,b)=>ovr(b)-ovr(a)); return L.indexOf(p)>=0&&L.indexOf(p)<RET_TOP; }
const RET_K_L={fw:'"올해가 마지막 시즌"',dec:'기량 저하로 은퇴 고민',cap:'나이 한계(45세)',late:'시즌 중 기량 급락으로 은퇴 고민',farm:'2군 생활 끝에 은퇴 결심'};
function retNotice(p,k){ p.retN={y:G.year,k,d:G.day}; const tid=p.team, mine=tid===G.user&&!G.unemp, can=retCanPers(p); /* owner QC 12-18 #5: one flag for the league article and the staff mail (45: no talk-down) */
  withRng(rngHash('retPlanMsg',G.year,p.id),()=>{
    if(k!=='fw')try{ story(p,`${G.year} 은퇴 예고: ${RET_K_L[k]}`,'move'); }catch(e){}
    if(k!=='fw'&&(ovr(p)>=45||retRegNow(p)||teamTenure(p,tid).n>=8))try{ news('리그',`${tshort(tid)} ${p.name}(${p.age}세), 올 시즌 뒤 은퇴 예고`,`${p.name}이(가) 구단에 ${RET_K_L[k]} 뜻을 전했습니다. ${can?'구단은 시즌이 끝나기 전까지 만류할 수 있습니다.':'만류할 수 없는 은퇴입니다.'}`,mine?1:0,{tid,ref:p.id}); }catch(e){} });
  if(mine)retNoticeUser(p,can); else if(tid!=null&&retAiWants(p))retPersuade(p,retRegNow(p)); }
function retNoticeUser(p,can=retCanPers(p)){ const k=p.retN.k, M=retMileNear(p), d=dv(ovr(p)), core=retRegNow(p)||ovr(p)>=45||retTalkTen(p)>=3;
  const why=k==='fw'?'이번 시즌이 마지막이라고 구단에 알렸습니다.':k==='cap'?`${RET_CAP}세가 되어 이번 시즌을 끝으로 은퇴합니다.`:k==='farm'?'올해 거의 한 시즌을 2군에서 보내 시즌 뒤 은퇴하겠다고 합니다.':k==='late'?'시즌 중 기량이 크게 떨어져 시즌 뒤 은퇴를 고민하고 있습니다.':'나이와 기량으로 보아 시즌 뒤 은퇴하겠다고 합니다.';
  const info=`${p.name}(${posLabel(p)}, ${p.age}세, 능력 ${d}${M?`, ${M.t}까지 ${M.left}`:''})${retRegNow(p)?' · 1군 주전':''}`;
  if(!can||!core){ mail('운영팀',`은퇴 예고: ${p.name}`,`${info}이(가) ${why}\n\n시즌은 평소처럼 뛰고 시즌이 끝나면 은퇴합니다.${can?'':' 만류할 수 없는 은퇴입니다.'}`,{kind:'선수',cat:'retire',imp:true,ref:p.id,face:p.id,acts:[{l:'선수 보기',a:'player',v:p.id}]}); return; }
  const p0=retPersP(p,false), p1=retPersP(p,true), c=retOfferCost(p), exp=Math.max(G.day+14,KD(9,30))-G.day;
  evNew('retPlan',`${p.name}: 은퇴 예고 · 만류할까요?`,`${info}이(가) ${why} 시즌이 끝나기 전까지 만류해 볼 수 있습니다(한 번). 정하지 않으면 뜻을 존중합니다.`,
    [{l:'한 해 더 뛰자고 만류',fx:`성공 가능성 약 ${Math.round(p0*100)}% · 실패하면 기분 조금 하락`},{l:`연봉 보전을 약속하며 만류 (${money(c)})`,fx:`성공 가능성 약 ${Math.round(p1*100)}% · 성공했을 때만 비용`},{l:'뜻을 존중한다',fx:'시즌 뒤 은퇴합니다. 은퇴 투어·은퇴식은 그때 정합니다'}],
    {def:2,exp,cat:'retire',data:{pid:p.id,y:G.year},from:p.name,ref:p.id,face:p.id}); }
/* Feb 1: all clubs. Jun 2 / Sep 1: late notices. Day hook in 07_daily */
function retPlanStart(){ if(!retNewOn())return; G.retPlanY=G.year; for(const p of Object.values(G.players)){ if((p.foreign&&!retForeignOK(p))||p.team==null||p.prospect||(p.joinY>G.year)||retNoticed(p))continue;
    const k=p.age>=RET_CAP?'cap':lastSeason(p)?'fw':((p.foreign&&retForeignAge(p))||retireRule(p))?'dec':null; if(k)retNotice(p,k); } }
function retPlanLate(sep){ for(const p of Object.values(G.players)){ if((p.foreign&&!retForeignOK(p))||p.team==null||p.prospect||(p.joinY>G.year)||retNoticed(p)||retDelayOk(p))continue;
    if(lastSeason(p)){ if(p.retSugY===G.year)p.retN={y:G.year,k:'fw',d:G.day,tr:{sug:1}}; else retNotice(p,'fw'); continue; } /* 우리가 은퇴를 권해 받아들인 선수는 만류 대상이 아니다 */
    if(p.foreign&&retForeignAge(p)){ retNotice(p,'dec'); continue; }
    if(retireRule(p)&&p.age>=RET_VET_AGE&&retO(p)<retLine(p)-RET_LATE_M){ retNotice(p,'late'); continue; }
    if(sep&&vetRetAsk(p))retNotice(p,'farm'); } }
function retConsiderDaily(day){ if(!retNewOn())return; const o=dobj(day); if(o.m===2&&o.d===1)retPlanStart(); else if(retPlanOn()&&((o.m===6&&o.d===2)||(o.m===9&&o.d===1)))retPlanLate(o.m===9); }
/* AI 은퇴식(우리 구단 은퇴식 EVH.ret의 기본안과 같은 기준·비용): 그 구단에서 5시즌 이상 또는 레전드 급(8시즌 또는 WAR 12)이면 은퇴식, 결번이 지정되면 결번 행사(비용 1억·5천만·2천만). 소식·구단 연대기에 남긴다. 난수 없음 */
function aiRetCeremony(p,rec){ if(!retNewOn()||!p||(p.foreign&&!retForeignOK(p)))return; const tid=p.team; if(tid==null||tid===ME()||!team(tid))return; const T=teamTenure(p,tid), leg=T.war>=12||T.n>=8, rn=((rec&&rec.retNos)||[]).find(r=>r.tid===tid); if(!(rn||leg||T.n>=5||p.foreign))return;
  const cost=rn?100:leg?50:20; ledger(tid,'etc',cost); p.cerT=tid; const t=`${tshort(tid)} ${p.name} ${leg?'레전드 ':''}은퇴식${rn?` · ${rn.no}번 영구결번`:''}`;
  try{ wire('은퇴식',t,{tid,ref:p.id}); }catch(e){} if(leg||rn)try{ chron('honor',`${p.name} ${leg?'레전드 ':''}은퇴식${rn?` · ${rn.no}번 영구결번`:''}`,p.id,tid,{source:'aicer:'+p.id+':'+G.year}); }catch(e){} }
