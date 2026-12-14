/* ===== KBO willingness and elite scarcity (owner 11-25) =====
   - Willingness (kboWillOf): whether an overseas roster player would consider a KBO move, from his PUBLIC situation only:
     age, current level, recent MLB demotion, AAA tenure, blocked promotion, injuries, slump, contract/release status and fame
     (MLB games, franchise-player status). Hidden tools never enter it, so it leaks nothing through the scouting fog.
     Every club reads the same value (no club argument): inquiry refusal, ask premium/discount and the package floor
     are shared by the user and AI clubs. Pure read: no RNG, no save writes.
   - Elite scarcity (fEliteCap): agency proposals and scout reports rarely carry an elite (display 80+) player in his
     prime; elite talent is mainly reached by browsing overseas rosters and approaching the player directly.
     Hash-only, off during world build and the first preseason (fImportFutureOn), so new worlds stay identical.
   - Elite bidding (foEliteBid): clubs that rate a candidate as elite bid on value (up to the cap), not just the ask,
     and every interested club with a matching need joins. The player compares money x club appeal (role, stature). */
const KW={willTop:59,faHold:58,faAge:31,elite:62.5,no:15,agentKeep:.08,scoutKeep:.09,scoutLv:.015,scoutMax:.15,tail:57.4,tailK:.45,bidAt:61}; /* cafe 11-27 (80+ imports too common, 70-75 should be the usual good import): tail 57.4 = display 72; faHold 50->58 (fewer MLB veterans wait for Korea); keeps were agent .1, scout .15+.03/lv max .3 */
/* MLB-regular calibre (owner 12-03 "저런 용병이 왜 크보에 와": a 2063 save had 35-38y imports rated 87-93 putting up 1.1+ OPS for years, all reached by
   direct overseas-roster inquiries, which no import cap covered). A player whose ability is at the MLB-regular level (internal 68 = display ~78; MLB regular
   average is 73) still has big-league offers, so he does not take a capped Korean deal at all: the soft will penalties above can fade to near zero for a
   low-ambition veteran a few months unemployed. Veterans 34+ get a little room (70, display ~80) so a rare declining ex-regular can still come as a short-lived
   outlier. Applies to every club through ovqRosterContractWhy (inquiry, AI fills, opportunity windows). Off in world build and the first preseason. Pure: no RNG */
KW.mlb=68; KW.mlbOld=70;
function kwMlbCalibre(e){ return !!(e&&Number.isFinite(e.a)&&e.r&&fImportFutureOn()&&wpsOvr(e)>=(e.a>=34?KW.mlbOld:KW.mlb)); }
/* Same rule as ovrPromotionBlocked; affiliate depth is memoized only inside one batch read (kwBatch) where rosters cannot move. */
let KW_M=null;
function kwBatch(fn){ const o=KW_M; KW_M=o||new Map(); try{ return fn(); } finally{ KW_M=o; } }
function kwBlocked(e){ if(e?.lg!=='AAA'||typeof ovrLineupPeople!=='function')return false; const role=ovrRole(e),k=e.c+':'+role; let L=KW_M&&KW_M.get(k);
  if(!L){ L=ovrLineupPeople('MLB',e.c).filter(p=>ovrRole(p)===role).sort((a,b)=>wpsOvr(b)-wpsOvr(a)||a.i-b.i); if(KW_M)KW_M.set(k,L); }
  if(!L.length)return false; const cut=L[Math.min(L.length-1,role==='SP'?4:role==='RP'?7:0)]; return wpsOvr(e)<wpsOvr(cut)+5; }
function kwLines(e){ return (e&&e.L||[]).map(l=>({...l,l:l.l??l.lvl})); }
/* injury window for the Korea-intent rebound (cafe 12-07 여): the most recent finished season counts, so the reading does not flip on Jan 1 in the middle of one offseason. In season and spring: this or last season (as before). World build keeps calendar year-1 (new world unchanged) */
function kwInjY(){ if(WORLD_BUILD)return G.year-1; const off=period()==='off'||period()==='post'; return off?G.year:G.year-1; }
function kboWillOf(e){ if(!e)return null; const W=[],add=(t,d)=>{ if(d)W.push([t,d]); }, a=e.a??0, lg=e.lg, L=kwLines(e), y=G.year, ct=e.ct||null;
  const FW=!WORLD_BUILD, FM=FW?fameOfE(e):0; /* fame engine (35m_fame, owner 12-02); world build keeps the old ad-hoc fame rules so a new world stays identical */
  add(a<=24?'빅리그 꿈을 키우는 나이':a<=27?'아직 빅리그에 도전할 나이':a<=30?'전성기 · 새 무대도 검토':a<=33?'30대 · 안정된 대우를 원함':'선수 생활 말년',a<=24?-18:a<=27?-8:a<=30?4:a<=33?12:18);
  const free=!!e.fa||ct&&ct.y<=0;
  if(lg==='MLB')add(free?'빅리그 FA · 빅리그 잔류를 먼저 노림':'빅리그 로스터 소속',free?-15:-35); else if(lg==='NPB')add('일본 1군 소속',-4); else if(lg==='CPBL'||lg==='LMB')add('더 좋은 대우를 찾는 리그',10); else if(lg==='AAA')add('트리플A 소속',6);
  const mlbRecent=L.some(l=>l.l==='MLB'&&l.y>=y-1), mlbEver=L.some(l=>l.l==='MLB')||(e.m||e.mlbPast||0)>0;
  if(lg==='AAA'&&mlbRecent)add('빅리그에서 내려옴',10); else if(lg==='AAA'&&!mlbEver&&a>=27)add('트리플A 장기 체류',8);
  try{ if(lg==='AAA'&&a>=27&&kwBlocked(e))add('빅리그 승격 길이 막힘',6); }catch(x){} try{ if(lg==='AAA'&&!WORLD_BUILD&&!e.fa){ const st=typeof r40Status==='function'?r40Status(e):null, on40=st&&(st.k==='r40'||st.k==='a26'); if(on40)add('40인 명단 · 빅리그 승격을 기다림',a<=27?-16:-10); else if(a<=25)add('젊은 유망주 · 빅리그 도전 중',a<=23?-14:-9); } }catch(x){} /* owner 12-02: AAA players are chasing the big league; 40-man members and young prospects rarely take a Korean deal, older blocked ones still do */
  /* owner 11-28 step 2b: AAA/NPB rose to internal 62/65, so their upper tail is MLB-fringe. Players above the import line (internal 59, display ~64) chase the majors and mostly decline a capped KBO deal (veterans 32+ half). Off in world build and the first preseason (start world unchanged). */
  const relF=!!(e.rel&&free); /* owner 12-02: a big-league DFA/release reads like a big-league FA below (time without a job), not like an AAA roster player */
  try{ if((lg==='AAA'||lg==='NPB')&&!relF&&fImportFutureOn()){ const g=wpsOvr(e)-KW.willTop; if(g>0)add(g>=3?'빅리그에 도전할 실력':'빅리그 문턱의 실력',-Math.round(Math.min(70,g*12)*(a>=32?.5:1))); } }catch(x){} /* cafe 12-02 고양스톰 20년차: a released MLB free agent of MLB calibre (display 88-92) signed for the capped KBO deal in one click, because this rule covered AAA/NPB only. Free MLB players above the import line chase another MLB contract the same way; only real veterans (34+) soften it. Same value for every club (inquiry refusal, ask, AI fills) */
  /* MLB free agents of MLB calibre (owner 12-02 "메이저급이 왜 KBO에 와 · 명성 · 메이저 도전을 계속하는 선수도 · 야망 낮은 선수나 받아 주는 곳이 없어 리바운드를 노리는 선수만"):
     base reluctance from how far above the import line he is, scaled by (1) a fixed per-player ambition (hash, no RNG: strong ambition keeps chasing the majors, low ambition settles for a sure deal),
     (2) fame (MLB games, franchise star: famous players have MLB offers), (3) rebound: the later in the offseason he is still unsigned, the more Korea looks like a place to rebuild value. Veterans 34+ half. Same for every club */
  try{ const bigInj=!!(e.ij&&e.ij.y>=kwInjY()&&(e.ij.d||0)>=90&&(WORLD_BUILD||wpsInjSeen(e))); /* rebound: after a major injury MLB clubs will not commit, so Korea is a real option (11-25 design) */ if((lg==='MLB'||relF)&&free&&!bigInj&&fImportFutureOn()){ const g=wpsOvr(e)-KW.willTop, fame=FW?1+clamp((FM-45)/150,0,.35):(e.m||0)>=500||e.t==='s'?1.25:(e.m||0)>=150?1.1:1, mo=kwFreeMo(e), late=kwLate(e,mo); /* owner 12-02: 'late' was the calendar month (Jan-Feb .7, Mar-Apr .45); now months without a big-league job (kwFreeMo) */
    if(!FW&&g<=0&&relF&&fame>1&&late>.5)add('방출 직후 · 빅리그 복귀를 먼저 노림',-Math.round((fame-1)*100*late)); /* famous released players below the import line: -25/-10 right after release, fading with 'late' */
    if(g>0){ const amb=clamp(hn('kwAmb',e.i)*.8,-1.6,1.6);
    const f=clamp(1+amb*.5,.15,1.8)*late*fame*(a>=34?.5:1), pen=Math.round(Math.min(80,g*12)*f);
    /* cafe 12-07 (여): one line '야망보다 안정 · 한국행도 고려 -46' read as a penalty for the low ambition. Show the reluctance of an MLB-calibre player first, then the ambition as its own +/- line; the total is unchanged */
    const base=Math.round(Math.min(80,g*12)*late*fame*(a>=34?.5:1));
    if(amb>=.6||amb<=-.6){ add(g>=3?'빅리그 팀들이 노리는 실력':'빅리그 계약을 노릴 실력',-base); add(amb>=.6?'빅리그 재도전 의지가 강함':'야망보다 안정 · 한국행도 고려',base-pen); }
    else add(g>=3?'빅리그 팀들이 노리는 실력':'빅리그 계약을 노릴 실력',-pen);
    if(late<1)add('빅리그 계약이 없어 재기 무대를 찾음',mo>=6?8:4); }
    if(mo>=6&&kwPlay(e)>=.6)add('현역 의지가 강함 · 뛸 곳을 찾음',6); } }catch(x){}
  if(e.ij&&e.ij.y>=kwInjY()&&(WORLD_BUILD||wpsInjSeen(e)))add((e.ij.d||0)>=90?'큰 부상 뒤 재기 무대가 필요':'최근 부상 이력',(e.ij.d||0)>=90?14:6);
  try{ const F=typeof wpsFlags==='function'?wpsFlags({...e,L:e.L||[]}):[]; if(F.some(f=>/부진/.test(f[0])))add('최근 부진',8); }catch(x){}
  if(free)add('FA · 새 팀을 찾는 중',10); else if(ct&&ct.mi)add('마이너 계약',4);
  if(!free&&typeof ovrOpportunityActive==='function'&&ovrOpportunityActive(e))add('원 구단이 해외 이적을 허락',8);
  if(ct&&!ct.mi&&!free&&ct.amt>(typeof fNewCap==='function'?fNewCap():F_NEW_CAP)/USD)add('지금 연봉이 KBO 신규 상한보다 많음',-15);
  const mg=e.m||0; if(!FW){ if(mg>=300&&a<=31)add('빅리그 주전급 명성',-14); else if(mg>=100)add(a>=32?'빅리그 경력 · 마지막 기회를 찾음':'빅리그 경력 · 복귀를 노림',a>=32?4:-6);
  if(e.t==='s'&&a<=31)add('리그 간판 선수',-12); }
  else { /* fame engine (owner 12-02 "명성 높은 선수는 한국에 잘 안 온다 · 노장 빅리그 레전드도"): reluctance grows steeply with fame (famePen); free agents soften with months without a job
       (kwLate) up to fame ~88, legends (90+) do not; a recent major injury (rebound) and age 34+ soften mid fame. Same value for every club */
    const fr=!!e.fa||ct&&ct.y<=0, inj=!!(e.ij&&e.ij.y>=y-1&&(e.ij.d||0)>=90&&wpsInjSeen(e)), late=fr?kwLate(e,kwFreeMo(e)):1;
    const pen=famePen(FM,late,{inj,old:a>=34}); if(pen>0)add(fameWhy(FM,lg)+' '+FM,-pen);
    else if(mlbEver&&a>=32)add('빅리그 경력 · 마지막 기회를 찾음',4); else if(mlbEver&&mg>=100&&lg!=='MLB')add('빅리그 경력 · 복귀를 노림',-6);
    if(FM<20&&a>=26&&lg!=='MLB')add('무명 · 뛸 무대를 찾음',4); }
  const v=clamp(Math.round(40+W.reduce((s,x)=>s+x[1],0)),0,100);
  const lv=v>=70?['매우 적극적','good']:v>=50?['긍정적','acc']:v>=30?['반반','warn']:v>=KW.no?['소극적','warn']:['관심 없음','bad'];
  return {v,l:lv[0],cls:lv[1],why:W.slice().sort((p,q)=>Math.abs(q[1])-Math.abs(p[1]))}; }
/* Ask premium for a reluctant player, small discount for an eager one. */
/* Months without a big-league job (owner 12-02): since his DFA/release day (e.rel.d / e.dfa.d), else since the overseas season close that ended his contract. */
function kwFreeMo(e){ let d=e?.rel?.d??e?.dfa?.d; if(d==null){ const y=e?.faK??(G.day>=dnum(G.year,9,28)?G.year:G.year-1); d=dnum(y,9,28); } return Math.max(0,(G.day-d)/30.4); }
/* Fixed per-player will to keep playing (현역 의지), hash only: high will accepts a lower-league deal sooner; low-will veterans retire after a long wait (r40Retire). */
const kwPlay=e=>clamp(hn('kwPlay',e.i)*.8,-1.6,1.6);
/* Reluctance factor: first 2 months 1.1 (almost no interest), then softens linearly to 1-.6=.4 by 12 months; strong will (kwPlay 1) reaches 1-.85=.15 by 8 months. */
function kwLate(e,mo){ if(mo<2)return 1.1; const p=clamp(kwPlay(e),0,1), soft=clamp((mo-2)/(10-4*p),0,1); return 1-(.6+.25*p)*soft; }
function kboWillAsk(v){ return v==null?1:v>=70?.94:v>=50?1:v>=30?1.08:v>=KW.no?1.15:1.2; }
/* Package floor: share of the ask a player needs in total. Old saves (no stored will) keep #425 ratios. */
function kboWillFloor(v,ratio){ return v==null?ratio:Math.min(1,ratio+(v<30?.05:v<50?.02:v>=70?-.03:0)); }
const kboWillTxt=W=>W?`한국행 의향 ${W.l}(${W.v})${W.why.length?' · '+W.why.slice(0,3).map(x=>x[0]).join(' · '):''}`:'';
/* Elite cap for agency/scout pools and AI direct fills (cafe 11-27 tomseaver: a 95-rated import ace put up 11.5 WAR; real best
   import seasons are about 8 WAR). Above display 72 the excess overall keeps 30%, so most good imports land at 70-75.
   Elite (display 80+) survivors: agency 5%, scout reports 6% (+1.5% per finder scouting level, max 12%); old 10%/15%+3%/30%. Hash-only, no main RNG. */
function fEliteRedo(p,key){ for(const k of ['prev','prev2']){const old=p[k];if(!old)continue;const lv=old.lvl||p.prevLvl,A=lgAdjF(lv);p[k]=withRng(rngHash(key,p.id,k),()=>{const env=N(0,lgEnv(lv)??2),h=p.isP?simPit(p,old.outs,A[1]+env*1.6):simBat(p,old.pa,A[0]+env);return {...h,lvl:lv,g:old.g,...(old.y!=null?{y:old.y}:{}),...(old.c!=null?{c:old.c}:{})};});} }
function fEliteCap(p,src,flv,redo=true){ if(!p||!fImportFutureOn()||p.foreign!=='용병'||!(src==='agent'||src==='scout'||src==null))return 0; const o=ovr(p); if(o<=KW.tail)return 0;
  if(o>=KW.elite){ const keep=src==='scout'?Math.min(KW.scoutMax,KW.scoutKeep+KW.scoutLv*Math.max(0,flv||0)):KW.agentKeep; if(rngHash('f-elite-keep',p.id,src||'direct')/4294967296<keep)return 0; }
  let to=KW.tail+(o-KW.tail)*KW.tailK; if(to>KW.elite-.5)to=Math.min(to,KW.elite-.5-rngHash('f-elite-to',p.id)/4294967296*3); setOvr(p,to); p.pot=Math.max(ovr(p),Math.min(p.pot,ovr(p)+2.5));
  if(redo)fEliteRedo(p,'f-elite-record'); p.ask=fAsk(p); p.sal=p.ask; return o-ovr(p); }
/* Resident overseas pool (G.ovp, 60% of new agency candidates): entries made while the world was built never met the caps above.
   Apply the same import tail (용병) or Asian-quota ceiling (아시아) once per person when he first reaches the market after the
   first preseason; the mark (tc) travels with him back into the pool, so repeated winters never shrink him again. Records stay
   his public overseas lines (they are last year's, not regenerated). Hash-only, no main RNG. */
function fPoolCap(p,e){ if(!p||!e||!fImportFutureOn())return 0;
  /* aqShape already set the role's ability and potential ceilings. Direct market returns can carry aq without tc, including in existing saves. */
  p.ftc=1; if(e.tc||(p.foreign==='아시아'&&Object.hasOwn(AQ_TY,e.aq)))return 0;
  const o=ovr(p);
  if(p.foreign==='용병')fEliteCap(p,'agent',0,false);
  else if(p.foreign==='아시아'&&aqCapOn()){ if(o>AQ_SOFT)setOvr(p,Math.min(AQ_HARD,AQ_SOFT+(o-AQ_SOFT)*AQ_K)); p.pot=Math.max(ovr(p),Math.min(p.pot,Math.max(ovr(p)+1,AQ_POT))); }
  return o-ovr(p); }
/* Value bidding for an elite-rated candidate (new package market only). */
function foEliteOn(q){ return !!(q&&!WORLD_BUILD&&q.fpkg===1&&q.foreign==='용병'&&q.team==null); }
function foEliteBid(tid,q){ if(!foEliteOn(q))return 0; const est=fAiEst(tid,q); return est>=KW.bidAt?Math.round(foCap(q)*clamp(.9+(est-KW.bidAt)*.04,.9,1)):0; }
function foEliteTeams(q,includeUser=false){ if(!foEliteOn(q))return []; const L=[]; for(const t of G.teams){ if((!includeUser&&t.id===G.user)||!fKnows(t.id,q))continue; const nd=fNeed(t.id); if(!nd||nd.kind!==q.foreign||(nd.isP!=null&&nd.isP!==q.isP))continue; if(foEliteBid(t.id,q)>0)L.push(t.id); } return L; }
/* AI signing of an elite-rated candidate is a real contest: every interested club bids (foRivals) and the player picks the
   best money x appeal offer, exactly the rule the user's offers face. Others sign at the ask as before. */
function foAiContest(tid,q){ if(!foEliteOn(q))return aiForeignSign(tid,q); const R0=foRivals(q,tid===ME()?delegatedForeign():delegatedForeignActive()); if(!R0.length)return aiForeignSign(tid,q);
  /* review 12-13 parity: an active delegated user club bids in a contest an AI club opens too (manual-negotiation hold respected); its signing runs on the delegated stream */
  for(const r of R0){ if(r.tid===G.user&&tid!==G.user)withRng(rngHash('delegated-foreign','contest',G.year,G.day,G.user,q.id),()=>aiForeignSign(r.tid,q,'',r)); else aiForeignSign(r.tid,q,'',r); if(q.team===r.tid)return ''; } return '경쟁 구단 모두 계약 조건을 맞추지 못했습니다.'; }
/* Elite via direct scouting: at season end (inside wpsSeasonEnd's own hashed stream) a veteran whose MLB/NPB deal just ended
   and whose public situation makes Korea attractive stays an unsigned FA through the winter market. The deal he would have
   signed is drawn exactly as before (same stream, same draws) and applied in the first season week. Off in world build. */
function wpsKboFaHold(e,next){ if(WORLD_BUILD||!e||!(e.lg==='MLB'||e.lg==='NPB')||(e.a??0)<KW.faAge||!next)return false;
  if(kboWillOf({...e,fa:1,ct:{y:0,amt:next.amt}}).v<KW.faHold)return false; e.ctN=next; e.faK=G.year; e.fa=1; return true; }
function wpsKboFaSign(){ if(WORLD_BUILD||!G?.wps||period()!=='season')return 0; let n=0;
  for(const e of G.wps.L){ if(e.faK==null)continue; if(e.ctN)e.ct=e.ctN; delete e.ctN; delete e.faK; delete e.fa; n++; } return n; }

/* An injury in this year's pre-made overseas season counts only once it has happened (ovlFrac past its point), so the Korea-move will and its reasons do not reveal a future injury (owner 11-26). Off in world build so the start world is unchanged. */
function wpsInjSeen(e){ return !!(e&&e.ij&&Number.isFinite(e.ij.y)&&(e.ij.y<G.year||e.ij.y===G.year&&ovlFrac(G.year)>0&&ovlFrac(G.year)>=(e.ij.f??0))); }
