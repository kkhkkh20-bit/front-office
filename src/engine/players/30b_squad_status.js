/* ===== Squad status and playing-time discontent (owner 11-26, phase B, FM-style) =====
 Every club follows the same rules (AI parity). On only while the game runs (sqOn = chemV2: not in world build, not before the first processed
 day), so a new game's start world is unchanged. No main RNG: AI choices use hn/u01 hashes.
 Status: key 핵심 / reg 주전 / rot 로테이션 / bak 백업 / pro 유망주. A contract promise fixes it (p.sqFix); otherwise weekly from the player's
   rank in his club (batters and pitchers apart) by ability, plus salary and veteran weight (p.sq). Young high-gap players ranked on the bench are
   prospects (their playing time is in the 2nd team). Each status expects a share of a full-time regular's playing time (SQ_EXP).
 Actual share (p.sqU): games-weighted moving average (x0.85 a week) of 1st-team PA per team game / 4 (batters) or max(outs / 3, appearances / 0.4)
   per team game (pitchers), counted only in weeks the player was available (not injured, away, boycotting, unsigned, serving).
 Weekly deficit (expected - actual) above 0.10 adds the 'pt' grievance (x6 per unit, x1.0-2.0 for players <=25 whose ability rose 4+ in a year)
   and lowers the weekly mood (replaces the older star/age rule). A prospect whose ability rose 6+ expects rotation time.
 Grade: 0 만족, 1 아쉬움, 2 불만, 3 매우 불만 from grvHeat + max(0, 50 - mood) / 4 (thresholds 2.5 / 6 / 12); 4 이적 요구 (trade demand, request
   or boycott) or 공개 불만 (public outburst in the last 42 days).
 At 불만 or 매우 불만 with a playing-time grievance, the player asks for a meeting (35-day cooldown; our club one open request at a time; AI clubs two
   a week). Answers: pt (more playing time within 15 games: p.promise with the sq flag, which the manager honours through promB/promFloor),
   up (1st-team call-up within ~10 days: entry bonus), trade (listed; kept if he moves, softened if still listed at the deadline), no (grade +1 now).
 Kept: grievances x0.4 and mood up. Broken (or refused at 매우 불만): public discontent (p.sqPub, 42 days): press, own mood -4, teammates -1
   (close teammates -3, leaders -2), a team-mood term f.pub in chemCalc (-> chemPerf in games), and the normal escalation (pd.st 1) continues.
 Contract status promise (p.sqFix, 주전 or 핵심): our deals with role 0 (주전 보장); AI deals grant what the player asks (FA ability 58+, extension
   62+ with ambition). FA appeal falls for a player who wants a status when the club's same-group promised/key players already fill the slots.
 Difficulty scales magnitudes only: hard x1.3 build-up and effects, easy x0.8. */
const SQ_L={key:'핵심',reg:'주전',rot:'로테이션',bak:'백업',pro:'유망주'};
const SQ_EXP={key:.85,reg:.55,rot:.3,bak:.1,pro:0}; /* hotfix 11-27 (cafe 471): reg .65→.55, rot .35→.3 */
const SQ_GL=['만족','아쉬움','불만','매우 불만','이적 요구'];
const SQ_GC=['good','','warn','bad','bad'];
const SQ_TH=[2.5,6,12];
const SQ_SLOT={C:1,IF:4,OF:3,DH:1,SP:5,RP:3};
const SQ_PT_N=15, SQ_PT_D=18;
let SQ_LAST=null; /* last meeting answer (line, effect) for the meeting screen; not saved */
function sqOn(){ return typeof chemV2==='function'&&chemV2(); }
const sqDiff=()=>HARD()?1.3:SOFT()?.8:1;
function sqStat(){ const S=G.sqN=G.sqN||{}; for(const y of Object.keys(S))if(+y<G.year-3)delete S[y]; return S[G.year]||(S[G.year]={a:0,m:0,k:0,b:0,s:0,p:0}); }
function sqFixOk(p){ const F=p&&p.sqFix; return !!F&&F.tid===p.team&&F.until>=G.year; }
function sqVal(p){ const s=p.sal||0, o=ovr(p); return o+(s>=1000?3:s>=500?1.5:0)+(p.age>=31&&o>=55?1:0); }
/* rank-based status for one club (pure) */
const _sqMemo=new Map();
function sqAutoCalc(tid){ const key=G.day+':'+(G.mvN||0)+':'+G.year, c=_sqMemo.get(tid); if(c&&c.g===G&&c.key===key)return c.M;
  const M=new Map(), RK=new Map(), L=playersOf(tid).filter(p=>!p.ys&&!(p.joinY>G.year));
  for(const isP of [false,true]){ const S=L.filter(p=>!!p.isP===isP).sort((a,b)=>sqVal(b)-sqVal(a)||a.id-b.id);
    S.forEach((p,r)=>{ const o=ovr(p), s=p.sal||0; let k=isP?(r<2&&o>=60?'key':r<7?'reg':r<11?'rot':'bak'):(r<3&&o>=60?'key':r<9?'reg':r<13?'rot':'bak');
      if(k==='reg'&&o<45)k='rot'; if(s>=1500&&o>=55)k='key'; else if(s>=700&&(k==='rot'||k==='bak'))k='reg';
      if((k==='rot'||k==='bak')&&p.age<=23&&((p.pot||0)-o>=8||p.age<=20))k='pro'; M.set(p.id,k); RK.set(p.id,r); }); }
  if(_sqMemo.size>40)_sqMemo.clear(); _sqMemo.set(tid,{g:G,key,M,RK}); return M; }
function sqRank(p){ if(!p||p.team==null)return null; sqAutoCalc(p.team); const c=_sqMemo.get(p.team); return c&&c.RK?c.RK.get(p.id)??null:null; }
/* Star hoarding (owner 11-27): a player good enough to start at most clubs expects that playing time even at a club stacked at his spot.
   League level (batters and pitchers apart, by ability among all 1st-team-eligible players): top 3 per club -> 'key' level, top 9 batters / 7 pitchers per
   club -> starter level, top 12 / 10 -> rotation level. The floor applies only beyond the club's starters plus one bench place (batter rank 11+, pitcher
   rank 9+ by sqVal), so a single good bench player is fine and hoarding is not. Floor: key level .7, starter .55, rotation .35 (graded). Same for every club. */
const SQ_LGX={key:.4,reg:.2,rot:.12}, SQ_HK=1.15; /* hotfix 11-27 (cafe 471: 1~3 outbursts a month were too many): was {key:.7,reg:.55,rot:.35}, SQ_HK=2 */ /* SQ_HK: a hoarded player's playing-time grievance and weekly mood loss build up this much faster */
let _sqLg=null;
function sqLgTh(){ const key=G.day+':'+G.year+':'+(G.mvN||0); if(_sqLg&&_sqLg.g===G&&_sqLg.key===key)return _sqLg.T;
  const n=G.teams.length, T={}; const all=Object.values(G.players).filter(p=>p&&p.team!=null&&!p.ys&&!p.prospect&&!(p.joinY>G.year));
  for(const isP of [false,true]){ const O=all.filter(p=>!!p.isP===isP).map(ovr).sort((a,b)=>b-a), at=i=>O[Math.min(O.length-1,Math.max(0,i))]??99;
    T[isP?'p':'b']=isP?{key:at(2*n-1),reg:at(7*n-1),rot:at(10*n-1)}:{key:at(3*n-1),reg:at(9*n-1),rot:at(12*n-1)}; }
  _sqLg={g:G,key,T}; return T; }
function sqLgK(p){ if(!p)return null; const T=sqLgTh()[p.isP?'p':'b'], o=ovr(p); return o>=T.key?'key':o>=T.reg?'reg':o>=T.rot?'rot':null; }
/* expected-share floor from league level for a player beyond his club's starters + bench (0 if none) */
function sqLgFloor(p){ if(!p||p.team==null||sqFixOk(p))return 0; const r=sqRank(p); if(r==null||r<(p.isP?8:10))return 0; const k=sqLgK(p); return k?SQ_LGX[k]:0; }
function sqAutoTeam(tid){ const M=sqAutoCalc(tid); for(const p of playersOf(tid)){ const k=M.get(p.id); if(k)p.sq={k,tid}; else delete p.sq; } }
function sqOf(p){ if(!p||p.team==null||p.prospect)return null; if(sqFixOk(p))return p.sqFix.k; if(p.sq&&p.sq.tid===p.team)return p.sq.k; return sqAutoCalc(p.team).get(p.id)||null; }
/* ability a year ago (or at this season's first tracked week) */
function sqORec(p){ const H=p.sqO=p.sqO||[]; if(!H.some(x=>x[0]===G.year)){ H.push([G.year,Math.round(ovr(p)*10)/10]); while(H.length>2)H.shift(); } }
function sqRise(p){ const H=p.sqO||[]; const a=H.find(x=>x[0]===G.year-1)||H.find(x=>x[0]===G.year); return a?ovr(p)-a[1]:0; }
function sqYoungK(p){ const r=sqRise(p); return p.age<=25&&r>=4?1+Math.min(1,(r-3)*.2):1; }
function sqExp0(p,k){ return k==='pro'&&p.age<=25&&sqRise(p)>=6?SQ_EXP.rot:SQ_EXP[k]; }
function sqExp(p,k){ k=k||sqOf(p); if(!k)return 0; return Math.max(sqExp0(p,k),sqLgFloor(p)); }
/* hoarded: the league-level floor lifts this player's expectation above his club status */
function sqHoard(p){ const k=p&&sqOf(p); return !!k&&sqLgFloor(p)>sqExp0(p,k); }
function sqAvail(p){ return healthy(p)&&!isAway(p)&&!(p.boy>G.day)&&!p.hold&&!(p.joinY>G.year)&&!(typeof milServing==='function'&&milServing(p)); }
function sqTrack(p){ const tid=p.team, y=G.year, gp=teamGP(tid), h=seasonTotalT(p,y,'1군',tid)||{}; const T=p.sqU;
  if(!T||T.tid!==tid||T.y!==y){ p.sqU={tid,y,gp,pa:h.pa||0,outs:h.outs||0,g:h.g||0,n:0,s:0}; return; }
  const dg=gp-T.gp; if(dg<=0)return;
  if(sqAvail(p)){ const wk=p.isP?Math.max(((h.outs||0)-T.outs)/(dg*3),((h.g||0)-T.g)/(dg*.4)):((h.pa||0)-T.pa)/(dg*4);
    T.n=Math.round((T.n*.85+dg)*100)/100; T.s=Math.round((T.s*.85+clamp(wk,0,1.2)*dg)*100)/100; }
  T.gp=gp; T.pa=h.pa||0; T.outs=h.outs||0; T.g=h.g||0; }
function sqShare(p){ const T=p&&p.sqU; return T&&T.tid===p.team&&T.y===G.year&&T.n>=8?T.s/T.n:null; }
function sqDef(p){ const s=sqShare(p); return s==null?null:sqExp(p)-s; }
/* grade */
function sqGradeS(p){ const h=p&&p.grv?grvHeat(p):0, m=p.mor??60; return Math.round((h+Math.max(0,50-m)/4)*10)/10; }
function sqPubOn(p){ const P=p&&p.sqPub; return !!P&&P.tid===p.team&&P.until>=G.day; }
function sqDemand(p){ return !!((p.pd&&p.pd.st>=2&&G.day-p.pd.d<60)||(p.treq&&!p.treq.done&&G.day-(p.treq.day??-999)<60)||p.boy>G.day); }
function sqGrade(p){ if(!p||p.team==null)return 0; if(sqDemand(p)||sqPubOn(p)||(p.pd&&p.pd.st===1&&G.day-p.pd.d<42))return 4; const s=sqGradeS(p); return s>=SQ_TH[2]?3:s>=SQ_TH[1]?2:s>=SQ_TH[0]?1:0; }
function sqGradeL(p){ const g=sqGrade(p); return g<4?SQ_GL[g]:sqDemand(p)?'이적 요구':'공개 불만'; }
function sqInfo(p){ if(!p||p.team==null||p.prospect)return null; const k=sqOf(p); if(!k)return null; const g=sqGrade(p), s=sqShare(p);
  return {k,l:SQ_L[k],fix:sqFixOk(p),hoard:sqHoard(p),exp:Math.round(sqExp(p,k)*100),share:s==null?null:Math.round(Math.min(1,s)*100),g,gl:sqGradeL(p),gc:SQ_GC[g]}; }
/* roster mark: short glyph, full grade in the title */
function sqMark(p){ if(!p||p.team==null)return ''; const g=sqGrade(p); if(g<1)return ''; const l=sqGradeL(p); return `<b class="sq-mark sq-grade ${SQ_GC[g]||'muted'}" title="불만 단계: ${l}" aria-label="불만 단계 ${l}">${['','·','!','!!','!!!'][g]}</b>`; }
function sqLine(p){ const I=sqInfo(p); if(!I)return ''; return `${I.l}${I.fix?'(계약 약속)':''}${I.hoard?' · 다른 구단이면 주전급':''} · 출전 기대 ${I.exp}%${I.share!=null?` · 최근 ${I.share}%`:''}`; }
/* weekly mood share (moraleWeek, replaces the old star/age rule while sqOn) */
function sqMoodPt(p){ const d=sqDef(p); if(d==null||!sqAvail(p))return 0; initPers(p);
  if(d>.13)return -Math.round(clamp((d-.1)*5*(sqHoard(p)?SQ_HK:1),0,3.5)*(p.pers.temp>=14?1.3:1)*sqDiff()*10)/10;
  const k=sqOf(p); return (k==='key'||k==='reg'||k==='rot')&&d<=.05?1:0; }
/* weekly, per club, in season (called from pdWeek before escalation) */
function sqTeamWeek(t,L){ sqAutoTeam(t.id); const dk=sqDiff();
  for(const p of L){ if(p.ys||(p.foreign&&p.foreign!=='용병'&&p.foreign!=='아시아'))continue; sqORec(p); sqTrack(p); sqPromWeek(p);
    const g=grvOf(p), d=sqDef(p); if(d==null||!sqAvail(p))continue;
    if(d>.15)grvAdd(p,'pt',Math.round((d-.15)*4*sqYoungK(p)*(sqHoard(p)?SQ_HK:1)*dk*100)/100);
    else if(d<=.08&&g.pt)g.pt=Math.max(0,Math.round((g.pt-2)*10)/10); /* hotfix 11-27 b (owner: fewer outbursts; hoarding only as a check): grievance starts beyond a .15 shortfall (was .1), builds x4 (was x6), fades 2/wk (was 1.5) */ } }
/* meeting requests (after escalation) */
function sqAskStale(p){ const A=p.sqAsk; if(!A)return false; if((G.evs||[]).some(e=>e.id===A.ev&&!e.done))return false; delete p.sqAsk; return true; }
function sqAskOk(p){ if(p.ys||p.prospect||p.team==null||!sqAvail(p)||p.promise||p.listed||p.aiListed||p.sqUp||p.sqTr||(p.pd&&p.pd.st>=2))return false;
  if(p.sqAsk&&!sqAskStale(p))return false; if(p.sqMt&&G.day-p.sqMt.d<35)return false; const g=sqGrade(p); if(g<2||g>3)return false;
  const k=grvTop(p); return ['pt','up','demo','prom'].includes(k)||(sqDef(p)||0)>.1; }
function sqAskWeek(t,L){ const me=t.id===G.user&&!G.unemp; if(me&&!G.mgr[G.user])return;
  const C=L.filter(sqAskOk).sort((a,b)=>sqGradeS(b)-sqGradeS(a)||a.id-b.id);
  if(me){ if(!evOpen().some(e=>e.k==='sqmt')&&C[0])sqAskUser(C[0]); return; }
  for(const p of C.slice(0,2)){ sqStat().a++; sqAnswer(p,sqAiPick(p),'ai'); } }
function sqOpts(p){ const L=[];
  if(sqAvail(p)&&(p.e1||canUp(p)))L.push(['pt',`${SQ_PT_N}경기 안에 출전을 늘려 주겠다`,'감독에게 기용을 늘리게 합니다. 지키면 불만이 크게 줄고, 어기면 공개 불만으로 번집니다.']);
  if(!p.e1)L.push(['up','곧 1군에 올리겠다','열흘 안팎에 1군에 등록합니다. 지키면 불만이 줄고, 어기면 공개 불만으로 번집니다.']);
  if(!p.foreign&&!hasNtc(p)&&!(p.faTrY>G.year))L.push(['trade','다음 이적시장에서 트레이드를 검토하겠다','트레이드 명단에 올립니다. 그 사이 옮기지 못해도 명단에 두면 크게 실망하지 않습니다.']);
  L.push(['no','지금은 약속할 수 없다','불만 단계가 바로 한 단계 오릅니다. 매우 불만이면 공개 불만으로 번집니다.']);
  return L; }
/* AI GM answer (also our staff's default when the GM does not answer): promise when the player matters and there is room, else trade or refuse */
function sqAiPick(p){ const k=sqOf(p)||'bak', core=k==='key'||k==='reg'||pdCore(p), ks=sqOpts(p).map(o=>o[0]), has=x=>ks.includes(x);
  const live=playersOf(p.team).filter(q=>q!==p&&((q.promise&&q.promise.sq&&q.promise.until>=G.day)||q.sqUp)).length;
  const h=u01('sqai'+G.year,p.id);
  if(live<3){ if(has('up')&&k!=='bak'&&(core||p.age<=26||sqYoungK(p)>1))return 'up'; if(has('pt')&&(core||p.age<=26))return 'pt'; }
  if(has('trade')&&!core&&h<.7)return 'trade';
  if(has('pt')&&live<3)return 'pt';
  return has('trade')&&!core?'trade':'no'; }
function sqAskUser(p){ const O=sqOpts(p), ks=O.map(o=>o[0]), def=Math.max(0,ks.indexOf(sqAiPick(p))), I=sqInfo(p)||{gl:sqGradeL(p)}, gk=grvTop(p)||'pt';
  const say=sqYoungK(p)>1?'"실력은 올라왔다고 생각합니다. 그런데 기회가 없습니다. 제가 이 팀에서 어떤 선수인지 듣고 싶습니다."':gk==='prom'?'"지난번 약속이 지켜지지 않았습니다. 이번에는 분명한 답을 듣고 싶습니다."':!p.e1?'"2군에서 기다리는 시간이 길어집니다. 언제 기회가 오는지 알고 싶습니다."':'"지금처럼 뛰어서는 만족하기 어렵습니다. 제가 이 팀에서 어떤 선수인지 듣고 싶습니다."';
  const e=evNew('sqmt',`${p.name} 면담 요청 · ${I.gl}`,`${p.name}(${posLabel(p)}, ${p.age}세, ${squadRole(p)||'선수'})이(가) 단장 면담을 요청했습니다. 선수 면담실에서도 답할 수 있습니다.\n\n${say}\n\n지위 ${sqLine(p)} · 불만 단계 ${I.gl}\n${evLine(p)}`,O.map(o=>({l:o[1],fx:o[2]})),{ref:p.id,face:p.id,from:p.name,data:{pid:p.id,ks},def,exp:4});
  p.sqAsk={d:G.day,ev:e.id}; sqStat().a++; return e; }
EVH.sqmt={ pick(e,i){ const p=evP(e.data.pid); if(!p||p.team!==G.user)return '이미 팀을 떠난 선수입니다.'; return sqAnswer(p,e.data.ks[i],'user'); } };
/* the open meeting request event of a player (our club) */
function sqAskEv(p){ const A=p&&p.sqAsk; return A?(G.evs||[]).find(e=>e.id===A.ev&&!e.done&&e.k==='sqmt')||null:null; }
function sqAnswer(p,k,src){ if(!p||p.team==null)return ''; initPers(p); const me=p.team===G.user&&!G.unemp, dk=sqDiff(), N=sqStat(), g0=sqGrade(p); N.m++; p.sqMt={d:G.day,k}; delete p.sqAsk;
  let line='', fx='';
  if(k==='pt'){ delete p.promise; p.promise=mkPromise(p,SQ_PT_D); p.promise.sq=1; p.mor=clamp((p.mor??60)+4,0,100); line='알겠습니다. 이번에는 믿어 보겠습니다. 기회가 오면 보여 드리겠습니다.'; fx=`약속: ${dmd(p.promise.until)}까지 출전 증가 · 기분 조금 상승`; }
  else if(k==='up'){ p.sqUp={d:G.day,until:Math.max(G.day+10,(p.downDay??-99)+12),tid:p.team}; p.mor=clamp((p.mor??60)+3,0,100); line='1군에서 증명하겠습니다. 기다리고 있겠습니다.'; fx=`약속: ${dmd(p.sqUp.until)}까지 1군 등록 · 기분 조금 상승`; }
  else if(k==='trade'){ if(me)listPlayer(p.id); else { p.aiListed=true; p.aiWhy='mood'; p.aiLd=G.day; p.aiUrg=false; } p.sqTr={d:G.day,until:G.day+(tradeOpen()?60:120),tid:p.team}; grvCut(p,.7); p.mor=clamp((p.mor??60)+2,0,100); line='들어주셔서 감사합니다. 여기 있는 동안은 최선을 다하겠습니다.'; fx='트레이드 명단 등록 · 불만 조금 줄어듦'; }
  else { p.mor=clamp((p.mor??60)-5*dk,0,100); let i=0; while(g0<3&&sqGrade(p)<=g0&&i++<60)grvAdd(p,'pt',.5); line='...알겠습니다. 제 생각도 정리해 보겠습니다.'; fx='기분 하락 · 불만 단계 상승'; if(g0>=3){ sqPublic(p,'no'); fx+=' · 공개 불만'; } }
  SQ_LAST={pid:p.id,line,fx}; if(me&&src==='ai')note('면담',`${p.name}: "${line}" (${fx})`,p.id);
  return `${p.name}: "${line}" ${fx}.`; }
function sqKept(p,k){ const N=sqStat(); N.k++; grvCut(p,.4); if(k!=='pt')p.mor=clamp((p.mor??60)+5,0,100); if(p.team===G.user&&!G.unemp&&k!=='pt')note('면담',`${p.name}: "약속을 지켜 주셔서 감사합니다." 불만이 크게 줄었습니다.`,p.id); }
function sqBroken(p,k){ sqStat().b++; sqPublic(p,k); }
/* close teammates: same school, same draft class of the same club, same nationality (foreigners), or long-time teammates of an age */
function sqClose(p,q){ if(p.school&&p.school===q.school)return true; if(p.foreign&&q.foreign&&p.nat&&p.nat===q.nat)return true;
  const a=p.draft,b=q.draft; if(a&&b&&a.y!=null&&a.y===b.y&&a.tid!=null&&a.tid===b.tid)return true;
  try{ return Math.abs(p.age-q.age)<=3&&Math.min(teamTenure(p,p.team).n,teamTenure(q,q.team).n)>=5; }catch(e){ return false; } }
function sqPublic(p,why){ const tid=p.team; if(tid==null)return; const dk=sqDiff(), me=tid===G.user&&!G.unemp; sqStat().p++;
  p.sqPub={d:G.day,until:G.day+42,tid,why}; const D=p.pd||(p.pd={st:0,d:-999}); if(D.st<1){ D.st=1; D.d=G.day; }
  if(why!=='pt')grvAdd(p,'prom',why==='no'?3:5); const solo=typeof _mtS==='undefined'||!_mtS.length; const m0=p.mor??60; p.mor=clamp(m0-4*dk,0,100); if(solo)try{ morLog(p,'sqself',p.mor-m0); }catch(e){}
  const say=why==='no'?'"구단은 제 이야기를 들을 생각이 없는 것 같습니다."':why==='trade'?'"트레이드를 알아보겠다고 했는데 달라진 게 없습니다."':why==='up'?'"곧 올려 주겠다고 했습니다. 그 말을 믿었습니다."':'"출전을 늘려 주겠다는 약속이 있었습니다. 지켜지지 않았습니다."';
  const title=`${tshort(tid)} ${p.name}, ${why==='no'?'면담 뒤 공개 불만':'"약속이 지켜지지 않았다" 공개 불만'}`;
  if(me)withRng(rngHash('sqpub',p.id,G.day,G.year),()=>{ news('선수',title,`${p.name}(${posLabel(p)}, ${p.age}세)이(가) 취재진 앞에서 불만을 드러냈습니다. ${say} 동료들도 술렁이고 있습니다.`,-2,{ref:p.id,tid}); try{ pdIvAsk(p); }catch(e){} }); /* press and interview draw from their own seed, not the main RNG */
  else { try{ wire('선수',title,{tid,ref:p.id}); }catch(e){} }
  let lead=new Set(); try{ lead=new Set(teamLeaders(tid).map(q=>q.id)); }catch(e){}
  for(const q of playersOf(tid)){ if(q===p||q.ys||q.mor==null)continue; const d=-(sqClose(p,q)?3:lead.has(q.id)?2:1)*dk; const m=q.mor; q.mor=clamp(m+d,0,100); if(solo)try{ morLog(q,'sqpub',q.mor-m); }catch(e){} } }
/* team mood term (chemCalc): active public outbursts */
function sqPubChem(tid){ if(!sqOn())return 0; let n=0; for(const p of playersOf(tid))if(sqPubOn(p))n++; return n?-Math.round(Math.min(6,2.5*n)*sqDiff()*10)/10:0; }
/* call-up promise: entry bonus until he is up (promB) */
function sqUpB(tid,p){ const U=p.sqUp; return U&&!p.e1&&U.tid===tid&&U.until>=G.day?14:0; }
/* weekly promise checks (call-up, trade); playing-time promises go through playPromFinish -> pdPromKept/pdPromBroken */
function sqPromWeek(p){ const U=p.sqUp;
  if(U){ if(U.tid!==p.team)delete p.sqUp; else if(p.e1){ delete p.sqUp; sqKept(p,'up'); } else if(G.day>=U.until){ if(!healthy(p)||isAway(p))U.until=G.day+7; else { delete p.sqUp; sqBroken(p,'up'); } } }
  const X=p.sqTr;
  if(X){ if(X.tid!==p.team){ delete p.sqTr; sqStat().k++; } else if(G.day>=X.until){ delete p.sqTr; if(p.listed||p.aiListed){ p.mor=clamp((p.mor??60)-3,0,100); grvAdd(p,'prom',2); sqStat().s++; } else sqBroken(p,'trade'); } } }
/* contract status promise: our deals (role 0) and AI deals (what the player asks) */
function sqWants(p,kind){ if(!p)return false; const o=ovr(p); return kind==='fa'?o>=58:o>=62&&((p.pers&&p.pers.amb)||10)>=11; }
function sqSignFix(p,kind,years,sy,t){ if(!p||p.team==null)return; delete p.sqFix; if(!sqOn())return; const ai=p.team!==ME(); if(!((t&&t.role===0)||(ai&&sqWants(p,kind))))return;
  sy=sy??ctSeason(); p.sqFix={k:ovr(p)>=64?'key':'reg',tid:p.team,until:sy+Math.min(Math.max(1,years||1),3)-1,from:kind}; }
/* FA appeal: same-group players with a status promise or key status at the club, beyond the slots, make a status promise less believable */
function sqCrowd(tid,p){ if(!sqOn()||!p||tid==null)return 0; const g=pmGrp(p), cap=SQ_SLOT[g]||1, o=ovr(p);
  const n=playersOf(tid).filter(q=>q.id!==p.id&&!q.ys&&pmGrp(q)===g&&ovr(q)>=o-3&&(sqFixOk(q)||sqOf(q)==='key')).length; return Math.max(0,n-(cap-1)); }
/* old saves: idempotent, no RNG. Drop promises/status left at another club; an old contract role promise becomes a status promise */
function sqMigrate(){ for(const p of Object.values(G.players||{})){ if(!p)continue;
    if(p.sqFix&&(p.team==null||p.sqFix.tid!==p.team))delete p.sqFix;
    if(!p.sqFix&&p.roleProm&&p.team!=null&&(p.ctT??p.team)===p.team&&p.roleProm.until>=G.year)p.sqFix={k:'reg',tid:p.team,until:p.roleProm.until,from:'old'};
    for(const k of ['sqUp','sqTr'])if(p[k]&&p[k].tid!==p.team)delete p[k];
    if(p.sq&&p.sq.tid!==p.team)delete p.sq; }
  if(G.sqN&&typeof G.sqN!=='object')delete G.sqN; }
if(typeof MOR_EV!=='undefined'){ MOR_EV.sqpub=['동료의 일이 정리됐습니다','동료의 공개 불만으로 더그아웃이 어수선합니다']; MOR_EV.sqself=['구단과의 갈등이 풀렸습니다','약속이 지켜지지 않아 공개적으로 불만을 터뜨렸습니다']; }
