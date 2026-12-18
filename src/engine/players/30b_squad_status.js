/* ===== Squad status (위상) and playing-time discontent (owner 11-26 phase B; rebuilt 11-27 FM-style: "a system, not a babysitter") =====
 Every club follows the same rules (AI parity). On only while the game runs (sqOn = chemV2: not in world build, not before the first processed
 day), so a new game's start world is unchanged. No main RNG: chances use rngHash/u01 hashes.
 Status: key 핵심 / reg 주전 / rot 로테이션 / bak 백업 / pro 유망주.
 - AGREED status (p.sqA {k,tid,y,d,src}): what the club and the player agreed. Set when he joins (FA/extension terms, AI by depth, trade = his rank),
   re-agreed once a season from his rank in the club (first in-season week; a lowered status costs a little mood), and by the GM any time
   (sqChange: raising pleases him and raises what he expects, lowering upsets him a little). A contract status promise (p.sqFix) is a floor.
   Expectation (SQ_EXP share of a full-time regular's playing time) follows the agreed status (plus the mild league-level hoarding floor, sqLgFloor).
 - ACTUAL status (sqActK): from the games-weighted moving average of 1st-team usage (p.sqU, x0.85 a week), on the same share scale.
 - TARGET (sqTgt): the manager's plan for the next 5 games, read from his depth chart (lineup/bench/2nd team, rotation/late innings/bullpen)
   and any usage change he agreed to (p.sqMg).
 - FUTURE status (sqFutK): for players 25 and under, the rank his estimated potential would give in this squad.
 Discontent (p.sqD, 0-10) builds only while actual < agreed persistently (weekly shortfall above .15; personality and a young riser speed it up)
   and fades when he plays enough. Grade (sqGrade) = grvHeat + max(0, 50 - mood) / 4 + 1.5 x sqD (thresholds 2.5 / 6 / 12).
 Ladder: sqD 4 -> the MANAGER talks first (sqMgrTalk, his man-management sqMM decides: accepts role / manager changes usage for 3 weeks / stays
   unhappy; 28-day gap; our inbox hears only of usage changes and unsettled talks). Only if discontent reaches 6 after a manager talk does it reach the GM (meeting request mail with options; AI GMs answer
   by the same rule). Public discontent and the transfer-request escalation follow only a GM refusal at 매우 불만 or a broken GM promise.
 Low status also works through the market: players want the status their level earns (sqWantK); FA appeal compares the status a club offers
   (our terms' role, AI clubs by depth), extension demands rise when the agreed status is below that, and a no-trade player agrees more readily
   to a move that raises his status.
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
function sqStat(){ const S=G.sqN=G.sqN||{}; for(const y of Object.keys(S))if(+y<G.year-3)delete S[y]; const N=S[G.year]||(S[G.year]={a:0,m:0,k:0,b:0,s:0,p:0,t:0,o:0}); if(N.t==null){ N.t=0; N.o=0; } return N; } /* a GM requests, m answers, k kept, b broken, s soft, p public, t manager talks, o resolved by the manager */
function sqFixOk(p){ const F=p&&p.sqFix; return !!F&&F.tid===p.team&&F.until>=G.year; }
function sqVal(p){ const s=p.sal||0, o=ovr(p); return o+(s>=1000?3:s>=500?1.5:0)+(p.age>=31&&o>=55?1:0); }
/* rank-based status for one club (pure) */
const _sqMemo=new Map();
/* rank rule (pure): the status a player of this rank, ability, salary and age gets in a club */
function sqRuleK(p,r,isP){ const o=ovr(p), s=p.sal||0; let k=isP?(r<2&&o>=60?'key':r<7?'reg':r<11?'rot':'bak'):(r<3&&o>=60?'key':r<9?'reg':r<13?'rot':'bak');
  if(k==='reg'&&o<45)k='rot'; if(s>=1500&&o>=55)k='key'; else if(s>=700&&(k==='rot'||k==='bak'))k='reg';
  if((k==='rot'||k==='bak')&&p.age<=23&&((p.pot||0)-o>=8||p.age<=20))k='pro'; return k; }
function sqAutoCalc(tid){ const key=G.day+':'+(G.mvN||0)+':'+G.year, c=_sqMemo.get(tid); if(c&&c.g===G&&c.key===key)return c.M;
  const M=new Map(), RK=new Map(), L=playersOf(tid).filter(p=>!p.ys&&!(p.joinY>G.year));
  for(const isP of [false,true]){ const S=L.filter(p=>!!p.isP===isP).sort((a,b)=>sqVal(b)-sqVal(a)||a.id-b.id);
    S.forEach((p,r)=>{ M.set(p.id,sqRuleK(p,r,isP)); RK.set(p.id,r); }); }
  if(_sqMemo.size>40)_sqMemo.clear(); _sqMemo.set(tid,{g:G,key,M,RK}); return M; }
function sqRank(p){ if(!p||p.team==null)return null; sqAutoCalc(p.team); const c=_sqMemo.get(p.team); return c&&c.RK?c.RK.get(p.id)??null:null; }
/* Star hoarding (owner 11-27): a player good enough to start at most clubs expects that playing time even at a club stacked at his spot.
   League level (batters and pitchers apart, by ability among all 1st-team-eligible players): top 3 per club -> 'key' level, top 9 batters / 7 pitchers per
   club -> starter level, top 12 / 10 -> rotation level. The floor applies only beyond the club's starters plus one bench place (batter rank 11+, pitcher
   rank 9+ by sqVal), so a single good bench player is fine and hoarding is not. Floor (SQ_LGX, graded, same for every club): key level .4, starter .2, rotation .12. Rebuild 11-27: it only raises the expectation (discontent still builds slowly through the manager-first ladder) and a player kept 2+ levels below what he earns loses a little mood weekly. */
const SQ_LGX={key:.4,reg:.2,rot:.12}, SQ_HK=1; /* hotfix 11-27 (cafe 471: 1~3 outbursts a month were too many): was {key:.7,reg:.55,rot:.35}, SQ_HK=2 */ /* rebuild 11-27: SQ_HK 1.15→1 (hoarding works through expectations only, no faster build-up) */ /* SQ_HK: a hoarded player's playing-time grievance and weekly mood loss build up this much faster */
let _sqLg=null;
function sqLgTh(){ const key=G.day+':'+G.year+':'+(G.mvN||0); if(_sqLg&&_sqLg.g===G&&_sqLg.key===key)return _sqLg.T;
  const n=G.teams.length, T={}; const all=Object.values(G.players).filter(p=>p&&p.team!=null&&!p.ys&&!p.prospect&&!(p.joinY>G.year));
  for(const isP of [false,true]){ const O=all.filter(p=>!!p.isP===isP).map(ovr).sort((a,b)=>b-a), at=i=>O[Math.min(O.length-1,Math.max(0,i))]??99;
    T[isP?'p':'b']=isP?{key:at(2*n-1),reg:at(7*n-1),rot:at(10*n-1)}:{key:at(3*n-1),reg:at(9*n-1),rot:at(12*n-1)}; }
  _sqLg={g:G,key,T}; return T; }
function sqLgK(p){ if(!p)return null; const T=sqLgTh()[p.isP?'p':'b'], o=ovr(p); return o>=T.key?'key':o>=T.reg?'reg':o>=T.rot?'rot':null; }
/* expected-share floor from league level for a player beyond his club's starters + bench (0 if none) */
function sqLgFloor(p){ if(!p||p.team==null||sqFixOk(p))return 0; const r=sqRank(p); if(r==null||r<(p.isP?8:10))return 0; const k=sqLgK(p); return k?SQ_LGX[k]:0; }
function sqAutoTeam(tid){ for(const p of playersOf(tid))sqEnsure(p); }
const SQ_LV={key:4,reg:3,rot:2,bak:1,pro:0,none:0};
const sqLv=k=>SQ_LV[k]??0, sqMaxK=(...K)=>K.filter(Boolean).reduce((a,b)=>!a||sqLv(b)>sqLv(a)?b:a,null);
function sqAgOk(p){ const A=p&&p.sqA; return !!A&&A.tid===p.team&&!!SQ_L[A.k]; }
function sqAutoK(p){ return p&&p.team!=null?sqAutoCalc(p.team).get(p.id)||null:null; }
/* agreed status (pure read): the stored agreement, else the club rank; a contract status promise is a floor */
function sqOf(p){ if(!p||p.team==null||p.prospect)return null; const f=sqFixOk(p)?p.sqFix.k:null; if(sqAgOk(p))return sqMaxK(p.sqA.k,f); const a=sqAutoK(p); return a||f?sqMaxK(a,f):null; }
/* ability a year ago (or at this season's first tracked week) */
function sqORec(p){ const H=p.sqO=p.sqO||[]; if(!H.some(x=>x[0]===G.year)){ H.push([G.year,Math.round(ovr(p)*10)/10]); while(H.length>2)H.shift(); } }
function sqRise(p){ const H=p.sqO||[]; const a=H.find(x=>x[0]===G.year-1)||H.find(x=>x[0]===G.year); return a?ovr(p)-a[1]:0; }
function sqYoungK(p){ const r=sqRise(p); return p.age<=25&&r>=4?1+Math.min(1,(r-3)*.2):1; }
function sqExp0(p,k){ return k==='pro'&&p.age<=25&&sqRise(p)>=6&&sqRiseLv(p)?SQ_EXP.rot:SQ_EXP[k]; }
/* cafe 11-29 프로제니막: a fast-rising young farmhand expects rotation time only when he is near the league rotation level (4 below it). Before, any +6 rise did it, so a far-off 20-year-old (display 14) demanded playing time. Same for every club */
function sqRiseLv(p){ const T=sqLgTh()[p.isP?'p':'b']; return ovr(p)>=T.rot-4; }
function sqExp(p,k){ k=k||sqOf(p); if(!k)return 0; const e0=Math.max(sqExp0(p,k),sqLgFloor(p)); if(!sqOn()||p.team==null)return e0;
  if(sqAgOk(p)&&p.sqA.src==='gm')return e0; /* 12-06p: a status the GM set himself is an explicit agreement: kept as is */
  const X=sqReal(p); let e=Math.max(sqExp0(p,k)*X.f,sqLgFloor(p),X.floor); if(sqFixOk(p))e=Math.max(e,SQ_EXP[p.sqFix.k]||0); /* a contract status promise still binds */
  return Math.round(e*1000)/1000; }
/* ===== 12-06p realistic playing-time expectation (cafe: "a mid-40s player behind several 65~70 players at his position asks for playing time") =====
 The club-rank status (sqOf) ignores positions. While the game runs (sqOn) the expectation from it is scaled by how he compares at his positions:
 - gap: (manager's starter at his most realistic position) - (him there), by posScore - posFitPen over the positions he can play (DH included);
   pitchers: the weakest of the rotation / top 7 of the pen (ovr). ahead: other non-starters better than him there.
   gap <= 1 -> full expectation; else x(1 - (gap-1)/12) (0 at 13 behind), x.75 with 2-3 more ahead of him, x.5 with 4+.
 - team: winning (pct .55+, or a contender at .5+) -> x.6 for 27 and under (x.8 older) when he is behind; losing (pct < .45) with an open spot
   (gap <= 1) -> expects at least SQ_RL_OPEN even as a prospect/backup.
 - age: 23 and under behind someone -> x.6 (patient), but they want regular 2nd-team play (SQ_DEV of 1st+2nd team games, p.sqV) instead.
   27+ who was a regular last season keeps at least .4 (30+: .6) of his status expectation.
 - personality: ambition and temperament raise, professionalism lowers a reduced factor.
 - a contract status promise (sqFix) floors the result; a status the GM set (sqA src gm) keeps the old rule.
 Same for every club. Pure reads (memo per club per day), no RNG. Development (2nd-team) discontent stays with the manager and the 2nd-team
 manager: it is capped below the GM meeting level (SQ_GM) and a manager talk that settles it gives him a 2nd-team regular request (futReq). */
const SQ_RL_OPEN=.25, SQ_DEV=.35, SQ_DEVA=23;
const _sqRl=new Map();
function sqTeamCx(tid){ const r=G.sea&&G.sea.rec&&G.sea.rec[tid], gp=r?r.w+r.l:0, pct=gp>=20?r.w/gp:null; let c=false; try{ c=!!teamCtx(team(tid)).contend; }catch(e){}
  if(pct!=null)return pct>=.55||(c&&pct>=.5)?'win':pct<.45?'lose':''; const t=team(tid); return c?'win':t&&t.mode==='rebuild'?'lose':''; }
function sqRlMap(tid){ const key=G.day+':'+(G.mvN||0)+':'+G.year, c=_sqRl.get(tid); if(c&&c.g===G&&c.key===key)return c.M; const M=new Map(); let d=null; try{ d=depth(tid); }catch(e){}
  if(d){ const L=playersOf(tid).filter(q=>!q.ys&&!q.prospect&&!(q.joinY>G.year)), st=new Set(d.start.map(q=>q.id)), sp=new Set(d.sp.map(q=>q.id)), pen7=d.pen.slice(0,7), pn=new Set(pen7.map(q=>q.id));
    const sc=(q,pos)=>posScore(q,pos)-posFitPen(q,pos), B=L.filter(q=>!q.isP&&!st.has(q.id)&&healthy(q));
    for(const p of L.filter(q=>!q.isP)){ if(st.has(p.id)){ M.set(p.id,{gap:-9,ahead:0,pos:Object.keys(d.ln).find(k=>d.ln[k]===p)||p.pos}); continue; }
      let b=null; for(const pos of ORDER){ if(posFitPen(p,pos)>4)continue; const s=d.ln[pos], my=sc(p,pos), g=s?sc(s,pos)-my:-9; if(!b||g<b.gap)b={gap:g,pos,my}; }
      if(!b){ M.set(p.id,{gap:20,ahead:0,pos:p.pos}); continue; } const ahead=B.filter(q=>q!==p&&sc(q,b.pos)>b.my+1).length; M.set(p.id,{gap:Math.round(b.gap*10)/10,ahead,pos:b.pos}); }
    const P=L.filter(q=>q.isP), ws=d.sp.length?Math.min(...d.sp.map(ovr)):0, wr=pen7.length>=7?Math.min(...pen7.map(ovr)):0;
    for(const p of P){ if(sp.has(p.id)||pn.has(p.id)){ M.set(p.id,{gap:-9,ahead:0,pos:sp.has(p.id)?'SP':'RP'}); continue; } const o=ovr(p), sP=isSPr(p), gS=ws-o, gR=wr-o+(sP?1:0), pos=sP&&gS<=gR?'SP':'RP';
      const ahead=P.filter(q=>q!==p&&!sp.has(q.id)&&!pn.has(q.id)&&healthy(q)&&(pos==='SP')===!!isSPr(q)&&ovr(q)>o+1).length; M.set(p.id,{gap:Math.round(Math.min(gS,gR)*10)/10,ahead,pos}); } }
  if(_sqRl.size>40)_sqRl.clear(); _sqRl.set(tid,{g:G,key,M}); return M; }
/* was a regular for his club or elsewhere last season */
function sqWasReg(p){ const a=typeof seasonTotal==='function'?seasonTotal(p,G.year-1,'1군'):null; return !!a&&(p.isP?(a.outs||0)>=240||(a.g||0)>=45:(a.pa||0)>=300); }
function sqReal(p){ const C=sqRlMap(p.team).get(p.id); if(!C)return {f:1,floor:0,gap:null,ahead:0,cx:''}; const g=C.gap, cx=sqTeamCx(p.team); let f=g<=1?1:clamp(1-(g-1)/12,0,1);
  if(g>1){ if(C.ahead>=2)f*=C.ahead>=4?.5:.75; if(cx==='win')f*=p.age<=27?.6:.8; if(p.age<=SQ_DEVA)f*=.6; }
  if(p.age>=27&&sqWasReg(p))f=Math.max(f,p.age>=30?.6:.4);
  if(f<1){ initPers(p); const s=p.pers; f=clamp(f*(1+(s.amb-10)*.05+(s.temp-10)*.02-(s.pro-10)*.03),0,1); }
  return {f:Math.round(f*1000)/1000,floor:cx==='lose'&&g<=1?SQ_RL_OPEN:0,gap:g,ahead:C.ahead,pos:C.pos,cx}; }
/* development play (23 and under): 1st + 2nd team usage on the 1st-team game scale (moving average like sqU) */
function sqVTrack(p){ if(p.age>SQ_DEVA||p.foreign){ if(p.sqV)delete p.sqV; return; } const tid=p.team, y=G.year, gp=teamGP(tid), a=seasonTotalT(p,y,'1군',tid)||{}, b=seasonTotalT(p,y,'퓨처스',tid)||{};
  const pa=(a.pa||0)+(b.pa||0), outs=(a.outs||0)+(b.outs||0), g=(a.g||0)+(b.g||0), V=p.sqV;
  if(!V||V.tid!==tid||V.y!==y){ p.sqV={tid,y,gp,pa,outs,g,n:0,s:0}; return; } const dg=gp-V.gp; if(dg<=0)return;
  if(sqAvail(p)){ const wk=p.isP?Math.max((outs-V.outs)/(dg*2.4),(g-V.g)/(dg*.35)):(pa-V.pa)/(dg*3.4); V.n=Math.round((V.n*.85+dg)*100)/100; V.s=Math.round((V.s*.85+clamp(wk,0,1.2)*dg)*100)/100; }
  V.gp=gp; V.pa=pa; V.outs=outs; V.g=g; }
function sqDevShare(p){ const V=p&&p.sqV; return V&&V.tid===p.team&&V.y===G.year&&V.n>=8?V.s/V.n:null; }
function sqDevExp(p){ if(!p||!sqOn()||p.age>SQ_DEVA||p.foreign||p.team==null||p.prospect)return 0; initPers(p); const s=p.pers; return Math.round(SQ_DEV*clamp(1+(s.amb-10)*.03-(s.pro-10)*.02,.7,1.3)*1000)/1000; }
function sqDevDef(p){ const e=sqDevExp(p); if(!e)return null; const v=sqDevShare(p); return v==null?null:e-v; }
/* which shortfall drives his discontent: '1' (1st-team status) or 'dev' (wants regular 2nd-team play) */
function sqDefK(p){ const s=sqShare(p), a=s==null?null:sqExp(p)-s, b=sqDevDef(p); return a!=null&&b!=null&&b>a&&b>SQ_D0?'dev':'1'; }
/* the player's reason, in words (status board, mood line) */
function sqWhy(p){ const d=sqDef(p), k=sqOf(p); if(!k)return ''; if(d!=null&&d>SQ_D0)return sqDefK(p)==='dev'?'주전 경쟁에서 밀려 있다는 건 압니다. 2군에서라도 꾸준히 뛰고 싶습니다.':`${SQ_L[k]} 위상만큼 뛰지 못하고 있습니다.`;
  if(sqOn()&&!sqFixOk(p)&&!(sqAgOk(p)&&p.sqA.src==='gm')){ const X=sqReal(p); if(X.gap!=null&&X.gap>1&&X.f<.5)return X.cx==='win'?'팀이 이기고 있고 같은 자리에 더 나은 선수가 있어 기다리는 것을 받아들입니다.':'같은 자리에 더 나은 선수가 있어 지금은 기다리는 것을 받아들입니다.';
    if(X.floor&&X.gap!=null&&X.gap<=1)return '팀 성적이 좋지 않고 같은 자리에 확실한 주전이 없어 기회를 기대합니다.'; }
  return ''; }
/* hoarded: the league-level floor lifts this player's expectation above his club status */
function sqHoard(p){ const k=p&&sqOf(p); return !!k&&sqLgFloor(p)>sqExp0(p,k); }
function sqAvail(p){ return healthy(p)&&!grvInjWin(p)&&!isAway(p)&&!(p.boy>G.day)&&!p.hold&&!(p.joinY>G.year)&&!(typeof milServing==='function'&&milServing(p)); }
function sqTrack(p){ const tid=p.team, y=G.year, gp=teamGP(tid), h=seasonTotalT(p,y,'1군',tid)||{}; const T=p.sqU;
  if(!T||T.tid!==tid||T.y!==y){ p.sqU={tid,y,gp,pa:h.pa||0,outs:h.outs||0,g:h.g||0,n:0,s:0}; return; }
  const dg=gp-T.gp; if(dg<=0)return;
  if(sqAvail(p)){ const wk=p.isP?Math.max(((h.outs||0)-T.outs)/(dg*3),((h.g||0)-T.g)/(dg*.4)):((h.pa||0)-T.pa)/(dg*4);
    T.n=Math.round((T.n*.85+dg)*100)/100; T.s=Math.round((T.s*.85+clamp(wk,0,1.2)*dg)*100)/100; }
  T.gp=gp; T.pa=h.pa||0; T.outs=h.outs||0; T.g=h.g||0; }
function sqShare(p){ const T=p&&p.sqU; return T&&T.tid===p.team&&T.y===G.year&&T.n>=8?T.s/T.n:null; }
function sqDef(p){ const s=sqShare(p); if(s==null)return null; const a=sqExp(p)-s, b=sqDevDef(p); return b!=null&&b>a?b:a; } /* 12-06p: the larger of the 1st-team status shortfall and (23 and under) the development-play shortfall */
/* grade */
function sqGradeS(p){ const h=p&&p.grv?grvHeat(p):0, m=p.mor??60; return Math.round((h+Math.max(0,50-m)/4+1.5*(p.sqD||0))*10)/10; }
function sqPubOn(p){ const P=p&&p.sqPub; return !!P&&P.tid===p.team&&P.until>=G.day; }
function sqDemand(p){ return !!((p.pd&&p.pd.st>=2&&G.day-p.pd.d<60)||(p.treq&&!p.treq.done&&G.day-(p.treq.day??-999)<60)||p.boy>G.day); }
function sqGrade(p){ if(!p||p.team==null)return 0; if(sqDemand(p)||sqPubOn(p)||(p.pd&&p.pd.st===1&&G.day-p.pd.d<42))return 4; const s=sqGradeS(p); return s>=SQ_TH[2]?3:s>=SQ_TH[1]?2:s>=SQ_TH[0]?1:0; }
function sqGradeL(p){ const g=sqGrade(p); return g<4?SQ_GL[g]:sqDemand(p)?(sqDemandTrade(p)?'이적 요구':'거취 설명 요구'):'공개 불만'; }
/* 12-18 QC: a foreign player's formal demand (pdDemand) and his boycott ask for a playing plan and his future, not a trade; a real trade request (treq) still reads as one */
function sqDemandTrade(p){ if(p.treq&&!p.treq.done&&G.day-(p.treq.day??-999)<60)return true; return !p.foreign; }
function sqInfo(p){ if(!p||p.team==null||p.prospect)return null; const k=sqOf(p); if(!k)return null; const g=sqGrade(p), s=sqShare(p);
  const a=sqActK(p), t=sqTgt(p), f=sqFutK(p), w=sqWantK(p), S=sqSat(p);
  return {k,l:SQ_L[k],fix:sqFixOk(p),hoard:sqHoard(p),exp:Math.round(sqExp(p,k)*100),share:s==null?null:Math.round(Math.min(1,s)*100),g,gl:sqGradeL(p),gc:SQ_GC[g],src:sqAgOk(p)?p.sqA.src:'auto',act:a,al:a?SQ_AL[a]:null,tgt:t,fut:f,fl:f?SQ_L[f]:null,want:w,sat:S,d:Math.round((p.sqD||0)*10)/10,why:sqWhy(p),dev:sqDevExp(p)&&sqDevShare(p)!=null?Math.round(Math.min(1,sqDevShare(p))*100):null}; }
/* roster mark: short glyph, full grade in the title */
function sqMark(p){ if(!p||p.team==null)return ''; const g=sqGrade(p); if(g<1)return ''; const l=sqGradeL(p); return `<b class="sq-mark sq-grade ${SQ_GC[g]||'muted'}" title="불만 단계: ${l}" aria-label="불만 단계 ${l}">${['','·','!','!!','!!!'][g]}</b>`; }
function sqLine(p){ const I=sqInfo(p); if(!I)return ''; return `동의한 위상 ${I.l}${I.fix?'(계약 약속)':''}${I.al?` · 실제 ${I.al}`:''}${I.hoard?' · 다른 구단이면 주전급':''} · 출전 기대 ${I.exp}%${I.share!=null?` · 최근 ${I.share}%`:''}${I.dev!=null?` · 1·2군 출전 ${I.dev}%`:''}`; }
/* weekly mood share (moraleWeek, replaces the old star/age rule while sqOn) */
function sqMoodPt(p){ const d=sqDef(p); if(d==null||!sqAvail(p))return 0; initPers(p); const k=sqOf(p);
  const gap=!sqFixOk(p)&&sqLv(sqWantK(p))-sqLv(k)>=2?-.5:0; /* a player kept well below his level is a little unhappy even when he plays his role (mild hoarding check) */
  if(d>SQ_D0)return ptGrace(p)?0:Math.round((-Math.min(2,.3+.25*(p.sqD||0))*(p.pers.temp>=14?1.3:1)*sqDiff()+gap)*10)/10; /* rebuild 11-27: was -(d-.1)*5 up to 3.5 (x1.15 hoarded) */
  return (k==='key'||k==='reg'||k==='rot')&&d<=.05?1+gap:gap; }
/* weekly, per club, in season (called from pdWeek before escalation) */
function sqTeamWeek(t,L){ sqAutoTeam(t.id); const dk=sqDiff();
  for(const p of L){ if(p.ys||(p.foreign&&p.foreign!=='용병'&&p.foreign!=='아시아'))continue; sqORec(p); sqTrack(p); sqVTrack(p); sqPromWeek(p); sqMgWeek(p);
    const d=sqDef(p); if(d==null||!sqAvail(p)||ptGrace(p))continue; const D0=p.sqD||0; /* 12-18: the first days back (discharge, injury, new club) are not waiting */
    if(d>SQ_D0)p.sqD=Math.min(10,Math.round((D0+Math.min(1.5,(d-.1)*2.5)*sqYoungK(p)*sqPersK(p)*dk*(p.sqOk>=G.day?.5:1))*100)/100); /* rebuild 11-27: discontent builds only while the shortfall lasts (was: grievance 'pt' x4 beyond .15, x1.15 hoarded) */
    else if(D0)p.sqD=Math.max(0,Math.round((D0-(d<=.05?1:.3))*100)/100);
    if(p.sqD>D0&&sqDefK(p)==='dev')p.sqD=Math.max(D0,Math.min(p.sqD,SQ_GM-.5)); /* 12-06p: development-play discontent stays below the GM meeting level */
    if(!p.sqD)delete p.sqD; sqMgrStep(p); } }
/* meeting requests (after escalation) */
function sqAskStale(p){ const A=p.sqAsk; if(!A)return false; if((G.evs||[]).some(e=>e.id===A.ev&&!e.done))return false; delete p.sqAsk; return true; }
function sqAskOk(p){ if(p.ys||p.prospect||p.team==null||!sqAvail(p)||ptGrace(p)||p.promise||p.listed||p.aiListed||p.sqUp||p.sqTr||(p.pd&&p.pd.st>=2)||sqMgOn(p))return false;
  if(p.sqAsk&&!sqAskStale(p))return false; if(p.sqMt&&G.day-p.sqMt.d<35)return false; const g=sqGrade(p); if(g<2||g>3)return false;
  const M=p.sqMt0; return (p.sqD||0)>=SQ_GM&&!!M&&G.day-M.d>=7&&G.day-M.d<=70; } /* rebuild 11-27: only after the manager talked to him and it did not settle it */
function sqAskWeek(t,L){ const me=t.id===G.user&&!G.unemp; if(me&&!G.mgr[G.user])return;
  const C=L.filter(sqAskOk).sort((a,b)=>sqGradeS(b)-sqGradeS(a)||a.id-b.id);
  if(me){ if(!evOpen().some(e=>e.k==='sqmt')&&C[0])sqAskUser(C[0]); return; }
  for(const p of C.slice(0,2)){ sqStat().a++; sqAnswer(p,sqAiPick(p),'ai'); } }
function sqOpts(p){ const L=[];
  if(sqAvail(p)&&(p.e1||canUp(p)))L.push(['pt',`${SQ_PT_N}경기 안에 출전을 늘려 주겠다`,'감독에게 기용을 늘리게 합니다. 지키면 불만이 크게 줄고, 어기면 공개 불만으로 번집니다.']);
  if(!p.e1)L.push(['up','곧 1군에 올리겠다','열흘 안팎에 1군에 등록합니다.'+(p.isP&&rpPlanOf(p.team,p)==='sp2'?' 2군 선발 수업은 여기서 마칩니다.':'')+' 지키면 불만이 줄고, 어기면 공개 불만으로 번집니다.']);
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
  const e=evNew('sqmt',`${p.name} 면담 요청 · ${I.gl}`,`${p.name}(${posLabel(p)}, ${p.age}세, ${squadRole(p)||'선수'})이(가) 감독 면담으로 풀리지 않아 단장 면담을 요청했습니다. 선수 면담실에서도 답할 수 있습니다.\n\n${say}\n\n${sqLine(p)} · 불만 단계 ${I.gl}\n${evLine(p)}`,O.map(o=>({l:o[1],fx:o[2]})),{ref:p.id,face:p.id,from:p.name,data:{pid:p.id,ks},def,exp:4});
  p.sqAsk={d:G.day,ev:e.id}; sqStat().a++; return e; }
EVH.sqmt={ pick(e,i){ const p=evP(e.data.pid); if(!p||p.team!==G.user)return '이미 팀을 떠난 선수입니다.'; return sqAnswer(p,e.data.ks[i],'user'); } };
/* the open meeting request event of a player (our club) */
function sqAskEv(p){ const A=p&&p.sqAsk; return A?(G.evs||[]).find(e=>e.id===A.ev&&!e.done&&e.k==='sqmt')||null:null; }
function sqAnswer(p,k,src){ if(!p||p.team==null)return ''; initPers(p); const me=p.team===G.user&&!G.unemp, dk=sqDiff(), N=sqStat(), g0=sqGrade(p); N.m++; p.sqMt={d:G.day,k}; delete p.sqAsk;
  let line='', fx='';
  if(k==='pt'){ delete p.promise; p.promise=mkPromise(p,SQ_PT_D); p.promise.sq=1; p.mor=clamp((p.mor??60)+4,0,100); line='알겠습니다. 이번에는 믿어 보겠습니다. 기회가 오면 보여 드리겠습니다.'; fx=`약속: ${dmd(p.promise.until)}까지 출전 증가 · 기분 조금 상승`; }
  else if(k==='up'){ const sp2=rpSp2End(p); /* cafe 12-18: the lesson would block the promised call-up */ p.sqUp={d:G.day,until:Math.max(G.day+10,(p.downDay??-99)+12),tid:p.team}; p.mor=clamp((p.mor??60)+3,0,100); line='1군에서 증명하겠습니다. 기다리고 있겠습니다.'; fx=`약속: ${dmd(p.sqUp.until)}까지 1군 등록${sp2?' · 2군 선발 수업을 마쳐 1군에 올릴 수 있습니다':''} · 기분 조금 상승`; }
  else if(k==='trade'){ if(me)listPlayer(p.id); else if(!tradeClubProtected(p)){ /* a club legend or franchise player is never listed by his AI club (29f, 16b) */ p.aiListed=true; p.aiWhy='mood'; p.aiLd=G.day; p.aiUrg=false; } p.sqTr={d:G.day,until:G.day+(tradeOpen()?60:120),tid:p.team}; grvCut(p,.7); p.mor=clamp((p.mor??60)+2,0,100); line='들어주셔서 감사합니다. 여기 있는 동안은 최선을 다하겠습니다.'; fx='트레이드 명단 등록 · 불만 조금 줄어듦'; }
  else { p.mor=clamp((p.mor??60)-5*dk,0,100); let i=0; while(g0<3&&sqGrade(p)<=g0&&i++<60)p.sqD=Math.min(10,Math.round(((p.sqD||0)+.25)*100)/100); line='...알겠습니다. 제 생각도 정리해 보겠습니다.'; fx='기분 하락 · 불만 단계 상승'; if(g0>=3){ sqPublic(p,'no'); fx+=' · 공개 불만'; } }
  SQ_LAST={pid:p.id,line,fx}; if(me&&src==='ai')note('면담',`${p.name}: "${line}" (${fx})`,p.id);
  return `${p.name}: "${line}" ${fx}.`; }
function sqKept(p,k){ const N=sqStat(); N.k++; if(k!=='pt')try{ relPlGm(p,p.team,'kpt',6); }catch(e){} /* 12-03 (84c); 'pt' is counted in playPromFinish */ grvCut(p,.4); p.sqD=0; if(k!=='pt')p.mor=clamp((p.mor??60)+5,0,100); if(p.team===G.user&&!G.unemp&&k!=='pt')note('면담',`${p.name}: "약속을 지켜 주셔서 감사합니다." 불만이 크게 줄었습니다.`,p.id); }
function sqBroken(p,k){ sqStat().b++; if(k!=='pt')try{ relPlGm(p,p.team,'brp',-8); }catch(e){} sqPublic(p,k); }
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
  if(U){ { const r=ptRet(p,U.d); if(r!=null&&U.until<r+10)U.until=r+10; } /* 12-18: a call-up promise restarts from the day he was back */ if(U.tid!==p.team)delete p.sqUp; else if(p.e1){ delete p.sqUp; sqKept(p,'up'); } else if(G.day>=U.until){ if(!healthy(p)||isAway(p)||grvInjWin(p))U.until=G.day+7; else { delete p.sqUp; sqBroken(p,'up'); } } }
  const X=p.sqTr;
  if(X){ if(X.tid!==p.team){ delete p.sqTr; sqStat().k++; } else if(G.day>=X.until){ delete p.sqTr; if(p.listed||p.aiListed){ p.mor=clamp((p.mor??60)-3,0,100); grvAdd(p,'prom',2); sqStat().s++; } else sqBroken(p,'trade'); } } }
/* contract status promise: our deals (role 0) and AI deals (what the player asks) */
function sqWants(p,kind){ if(!p)return false; const o=ovr(p); return kind==='fa'?o>=58:o>=62&&((p.pers&&p.pers.amb)||10)>=11; }
function sqSignFix(p,kind,years,sy,t){ if(!p||p.team==null)return; delete p.sqFix; if(!sqOn())return; sy=sy??ctSeason(); const ai=p.team!==ME(), proj=sqProjK(p.team,p);
  if((t&&t.role===0)||(ai&&sqWants(p,kind)&&sqLv(proj)>=SQ_LV.rot))p.sqFix={k:ovr(p)>=64?'key':'reg',tid:p.team,until:sy+Math.min(Math.max(1,years||1),3)-1,from:kind}; /* AI clubs promise a status only where their depth has room (rotation level or better) */
  const rk=t&&t.role!=null?sqRoleK(p,t.role):null, keep=kind!=='fa'&&sqAgOk(p)?p.sqA.k:null;
  sqAgree(p,sqMaxK(proj,rk,keep,p.sqFix&&p.sqFix.k)||'bak',kind,sy); }
/* FA appeal: same-group players with a status promise or key status at the club, beyond the slots, make a status promise less believable */
function sqCrowd(tid,p){ if(!sqOn()||!p||tid==null)return 0; const g=pmGrp(p), cap=SQ_SLOT[g]||1, o=ovr(p);
  const n=playersOf(tid).filter(q=>q.id!==p.id&&!q.ys&&pmGrp(q)===g&&ovr(q)>=o-3&&(sqFixOk(q)||sqOf(q)==='key')).length; return Math.max(0,n-(cap-1)); }
/* old saves: idempotent, no RNG. Drop promises/status left at another club; an old contract role promise becomes a status promise */
function sqMigrate(){ for(const p of Object.values(G.players||{})){ if(!p)continue;
    if(p.sqFix&&(p.team==null||p.sqFix.tid!==p.team))delete p.sqFix;
    if(!p.sqFix&&p.roleProm&&p.team!=null&&(p.ctT??p.team)===p.team&&p.roleProm.until>=G.year)p.sqFix={k:'reg',tid:p.team,until:p.roleProm.until,from:'old'};
    for(const k of ['sqUp','sqTr'])if(p[k]&&p[k].tid!==p.team)delete p[k];
    if(p.sq&&p.sq.tid!==p.team)delete p.sq;
    if(p.sqA&&(p.team==null||p.sqA.tid!==p.team||!SQ_L[p.sqA.k]))delete p.sqA;
    if(!p.sqA&&p.team!=null&&!p.prospect&&(p.sq&&p.sq.tid===p.team&&SQ_L[p.sq.k]||sqFixOk(p))){ const k=sqMaxK(p.sq&&p.sq.tid===p.team?p.sq.k:null,sqFixOk(p)?p.sqFix.k:null); p.sqA={k,tid:p.team,y:G.year,d:G.day,src:'old'}; } /* rebuild 11-27: the old weekly status (p.sq) and contract promise become the agreed status */
    delete p.sq; }
  if(G.sqN&&typeof G.sqN!=='object')delete G.sqN; }
if(typeof MOR_EV!=='undefined'){ MOR_EV.sqpub=['동료의 일이 정리됐습니다','동료의 공개 불만으로 더그아웃이 어수선합니다']; MOR_EV.sqself=['구단과의 갈등이 풀렸습니다','약속이 지켜지지 않아 공개적으로 불만을 터뜨렸습니다']; }
/* ===== rebuild 11-27: agreed / actual / target / future status, manager first, GM second ===== */
const SQ_D0=.15, SQ_MT=4, SQ_GM=6; /* weekly shortfall above which discontent builds ((d-.1) x 2.5 a week, at most 1.5); manager talk at sqD 4; GM escalation at sqD 6 (after a manager talk) */
const SQ_AL={key:'핵심',reg:'주전',rot:'로테이션',bak:'백업',none:'출전 거의 없음'};
const SQ_ACT=[['key',.9],['reg',.5],['rot',.22],['bak',.05]]; /* actual status from the usage share (same scale as SQ_EXP: a full-time starter ~ .95, a rotation starter or late-inning reliever ~ 1) */
const sqU01=(...a)=>(rngHash(...a)%10000)/10000;
function sqPersK(p){ initPers(p); const s=p.pers; return clamp(1+(s.amb-10)*.03+(s.temp-10)*.03-(s.pro-10)*.02,.7,1.4); }
/* status a contract role term means: 0 guaranteed (key for 64+, else regular), 1 competition (rotation), 2 backup */
function sqRoleK(p,role){ return role===0?(ovr(p)>=64?'key':'reg'):role===1?'rot':role===2?'bak':null; }
/* projected status if he played for club tid (his rank there by the same rule; pure) */
function sqProjK(tid,p){ if(tid==null||!p)return null; const v=sqVal(p), isP=!!p.isP; let r=0; for(const q of playersOf(tid))if(q!==p&&!q.ys&&!(q.joinY>G.year)&&!!q.isP===isP&&(sqVal(q)>v||sqVal(q)===v&&q.id<p.id))r++; return sqRuleK(p,r,isP); }
function sqAgree(p,k,src,y){ if(!p||p.team==null||!SQ_L[k])return; p.sqA={k,tid:p.team,y:y??G.year,d:G.day,src}; }
/* weekly: every player of a club has an agreement; once a season it is re-agreed from his rank (raised or lowered; lowering costs a little mood) */
function sqEnsure(p){ if(!p||p.team==null||p.prospect||p.ys||p.joinY>G.year)return; const a=sqAutoK(p); if(!a)return; const f=sqFixOk(p)?p.sqFix.k:null, A=p.sqA;
  if(!A||A.tid!==p.team||!SQ_L[A.k]){ sqAgree(p,sqMaxK(a,f),A&&A.tid!==p.team?'join':'auto'); return; }
  if(A.y<G.year&&period()==='season'){ const nk=sqMaxK(a,f), dl=sqLv(A.k)-sqLv(nk); if(dl>0&&p.mor!=null){ const m0=p.mor; p.mor=clamp(m0-Math.min(4,2*dl)*sqDiff(),0,100); try{ morLog(p,'sqdown',p.mor-m0); }catch(e){} }
    p.sqA={k:nk,tid:p.team,y:G.year,d:G.day,src:'season',prev:A.k}; } }
function sqActOf(s){ if(s==null)return null; for(const [k,v] of SQ_ACT)if(s>=v)return k; return 'none'; }
function sqActK(p){ return sqActOf(sqShare(p)); }
/* the manager's plan for the next 5 games, from his depth chart (memo per day) */
const _sqTg=new Map();
function sqTgMap(tid){ const key=G.day+':'+(G.mvN||0)+':'+G.year, c=_sqTg.get(tid); if(c&&c.g===G&&c.key===key)return c.M; const M=new Map(); let d=null; try{ d=depth(tid); }catch(e){}
  if(d){ const set=(L,s,why)=>(L||[]).forEach(q=>{ if(!M.has(q.id))M.set(q.id,{s,why}); });
    set(d.start,.95,'선발 라인업에 들어 거의 매 경기 나섭니다'); set((d.bench||[]).slice(0,2),.3,'벤치 앞순위: 대타·대수비와 몇 경기 선발'); set((d.bench||[]).slice(2),.12,'벤치 대기: 대타·대수비 위주');
    set(d.sp,1.05,'선발 로테이션: 닷새에 한 번 선발'); set((d.pen||[]).slice(0,4),.95,'필승조: 접전 후반에 자주 나섭니다'); set((d.pen||[]).slice(4,7),.6,'불펜: 중간 계투로 나섭니다'); set((d.pen||[]).slice(7),.3,'불펜 뒷순위: 점수 차가 클 때'); }
  if(_sqTg.size>40)_sqTg.clear(); _sqTg.set(tid,{g:G,key,M}); return M; }
function sqTgt(p){ if(!p||p.team==null||p.prospect)return null; if(!healthy(p))return {k:'none',l:'부상',why:'부상에서 돌아올 때까지 출전하지 않습니다'};
  if(typeof milServing==='function'&&milServing(p))return {k:'none',l:'군 복무',why:'군 복무 중입니다'};
  const x=sqTgMap(p.team).get(p.id)||{s:0,why:p.e1?'1군 엔트리에 있지만 쓰임이 적습니다':'2군에서 경기를 뜁니다'}; let k=sqActOf(x.s), why=x.why; const M=sqMgOn(p)?p.sqMg:null;
  if(M&&M.k==='up'){ const ag=sqOf(p); if(ag!=='pro'&&sqLv(ag)>sqLv(k))k=ag; why+=M.src==='gm'?' · 단장 제안으로 출전을 늘립니다':' · 감독이 출전을 늘리기로 했습니다'; }
  else if(M&&M.k==='down'){ const L=['none','bak','rot','reg','key']; k=L[Math.max(0,L.indexOf(k)-1)]; why+=' · 단장 제안으로 쉬어 갑니다'; }
  if(p.promise&&p.promise.sq&&p.promise.until>=G.day)why+=' · 단장의 출전 약속이 있습니다';
  return {k,l:SQ_AL[k],why}; }
/* future status: what his estimated potential would earn in this squad (25 and under; only when above the agreed status) */
function sqFutK(p){ if(!p||p.team==null||p.prospect||p.age>25)return null; let g=0; try{ g=potGapEst(p); }catch(e){} if(g<2)return null; const est=ovr(p)+g*.7, isP=!!p.isP;
  let r=0; for(const q of playersOf(p.team))if(q!==p&&!q.ys&&!(q.joinY>G.year)&&!!q.isP===isP&&ovr(q)>est)r++;
  const k=isP?(r<2&&est>=60?'key':r<7?'reg':r<11?'rot':'bak'):(r<3&&est>=60?'key':r<9?'reg':r<13?'rot':'bak'); return sqLv(k)>sqLv(sqOf(p))?k:null; }
/* status his level earns: league level (key/reg/rot) or his rank here, whichever is higher */
function sqWantK(p){ if(!p)return null; const lg=sqLgK(p)||'bak'; return p.team!=null?sqMaxK(lg,sqAutoK(p)):lg; }
/* playing-time satisfaction */
function sqSat(p){ const d=sqDef(p), D=p.sqD||0; if(d==null)return {l:'판단 전',c:'',v:0}; if(D>=7)return {l:'매우 불만',c:'bad',v:-3}; if(D>=SQ_MT)return {l:'불만',c:'bad',v:-2};
  if(D>=2)return {l:'아쉬움',c:'warn',v:-1}; if(d>SQ_D0)return {l:'보통',c:'',v:0}; return d<=-.15?{l:'매우 만족',c:'good',v:2}:{l:'만족',c:'good',v:1}; }
/* manager man-management (0..1): style, ego and a fixed per-manager hash (no RNG, nothing stored) */
function sqMM(m){ if(!m)return .35; if(m.interim)return .4; let sty='calm'; try{ sty=mgrTalkSty(m); }catch(e){}
  const v=.35+.3*sqU01('sqmm',m.id||m.name)+({warm:.12,fun:.08,calm:.04,data:0,old:-.06,fire:-.1}[sty]||0)-((m.ego??50)-50)/300-((m.disc??50)>=70?.03:0); return Math.round(clamp(v,.15,.9)*100)/100; }
function sqMML(v){ return v>=.7?'뛰어남':v>=.55?'좋음':v>=.4?'보통':'서투름'; }
const sqMgOn=p=>!!(p&&p.sqMg&&p.sqMg.tid===p.team&&p.sqMg.until>=G.day);
/* usage change the manager agreed to (talk) or accepted from the GM (suggestion): selection weight in promB, same for every club */
function sqMgB(tid,p){ const M=p.sqMg; if(!M||M.tid!==tid||M.until<G.day)return 0; return M.k==='down'?-6:6; }
function sqMgWeek(p){ const M=p.sqMg; if(!M)return; if(M.tid!==p.team){ delete p.sqMg; return; } if(M.until>=G.day)return; delete p.sqMg;
  if(M.src==='mgr'){ const d=sqDef(p); if(d!=null&&d<=.1&&p.sqD)p.sqD=Math.max(0,Math.round((p.sqD-2)*100)/100); } }
function sqMgrStep(p){ if((p.sqD||0)<SQ_MT||p.promise||sqMgOn(p)||p.sqAsk||p.sqUp||p.sqTr||p.listed||p.aiListed||(p.pd&&p.pd.st>=2))return null;
  if(p.sqMt0&&G.day-p.sqMt0.d<28)return null; if(!G.mgr||!G.mgr[p.team])return null; return sqMgrTalk(p); }
/* the manager talks to an unhappy player first: accepts his role / manager changes usage (3 weeks) / stays unhappy */
function sqMgrTalk(p){ const tid=p.team, m=G.mgr[tid], mm=sqMM(m), N=sqStat(); N.t++; initPers(p); const me=tid===G.user&&!G.unemp;
  const hard=(p.pers.amb>=15?.08:0)+(p.pers.temp>=15?.05:0)-(p.pers.pro>=15?.06:0), pa=clamp(.2+.4*mm-hard,.05,.7), pc=.15+.25*mm, h=sqU01('sqmgr',p.id,G.year,G.day);
  const dev=sqDefK(p)==='dev', fut=dev&&!p.e1; /* 12-06p: a 2nd-team youngster who wants regular 2nd-team play: the manager can only ask the 2nd-team manager (futReq) */
  const can=fut?typeof futReqAvailable==='function'&&futReqAvailable(p)&&futReqList(tid).filter(q=>q.id!==p.id).length<FUTREQ_MAX:sqAvail(p)&&(p.e1||canUp(p)); const r=h<pa?'ok':h<pa+pc&&can?'chg':'stay';
  if(r==='ok'){ p.sqD=Math.max(0,Math.round(((p.sqD||0)-3)*100)/100); p.sqOk=G.day+42; p.mor=clamp((p.mor??60)+1,0,100); N.o++; }
  else if(r==='chg'&&fut){ const seq=Math.max(0,...playersOf(tid).filter(q=>q.id!==p.id).map(q=>q.futReq&&q.futReq.seq||0))+1; p.futReq={until:G.day+42,d:G.day,tid,up:p.upDay??null,seq}; if(G.futLn)delete G.futLn[tid]; p.sqD=Math.max(0,Math.round(((p.sqD||0)-1)*100)/100); p.mor=clamp((p.mor??60)+1,0,100); N.o++; }
  else if(r==='chg'){ p.sqMg={d:G.day,until:G.day+21,tid,k:'up',src:'mgr'}; p.sqD=Math.max(0,Math.round(((p.sqD||0)-1)*100)/100); p.mor=clamp((p.mor??60)+1,0,100); N.o++; }
  else p.mor=clamp((p.mor??60)-1,0,100);
  p.sqMt0={d:G.day,r,mid:m&&m.id};
  if(me&&r!=='ok'){ const nm=m?m.name:'감독'; const t=r==='ok'?`${p.name}이(가) 지금 역할을 받아들이기로 했습니다.`:r==='chg'?`앞으로 3주 동안 ${p.name}의 출전을 늘리기로 했습니다.`:`${p.name}은(는) 여전히 불만입니다. 계속되면 단장 면담을 요청할 수 있습니다.`;
    if(dev){ const t2=r==='chg'?(fut?'2군 감독과 상의해 앞으로 6주 동안 2군 경기에 꾸준히 내보내기로 했습니다.':`앞으로 3주 동안 ${p.name}에게 기회를 더 주기로 했습니다.`):`${p.name}은(는) 여전히 꾸준히 뛸 자리를 원합니다.`;
      note('감독',`${nm} 감독이 출전 문제로 ${p.name}와(과) 면담했습니다. "주전 경쟁에서 밀려 있다는 건 압니다. 2군에서라도 꾸준히 뛰고 싶습니다." ${t2}`,p.id); }
    else note('감독',`${nm} 감독이 출전 시간 문제로 ${p.name}와(과) 면담했습니다. ${t}`,p.id); }
  return r; }
/* GM: change the agreed status (our club). Raising pleases him and raises what he expects; lowering upsets him a little.
   A contract status promise is a floor. One change per player every 14 days */
function sqChangeWhy(p,k){ if(!p||p.team!==G.user||G.unemp)return '우리 구단 선수가 아닙니다.'; if(!sqOn())return '시즌을 시작한 뒤에 정할 수 있습니다.'; if(p.prospect||p.ys||p.joinY>G.year)return '정식 선수가 아닙니다.';
  if(!SQ_L[k])return '없는 위상입니다.'; if(k==='pro'&&p.age>23)return '유망주 위상은 23세 이하만 정할 수 있습니다.'; const cur=sqOf(p); if(k===cur)return '지금 위상과 같습니다.';
  if(sqFixOk(p)&&sqLv(k)<sqLv(p.sqFix.k))return `계약 때 ${SQ_L[p.sqFix.k]} 위상을 약속했습니다. ${p.sqFix.until}시즌까지는 낮출 수 없습니다.`;
  if(p.sqA&&p.sqA.src==='gm'&&p.sqA.tid===p.team&&G.day-(p.sqA.d??-99)<14)return `${dmd((p.sqA.d??0)+14)}부터 다시 바꿀 수 있습니다.`; return ''; }
function sqChange(p,k){ const why=sqChangeWhy(p,k); if(why)return {ok:false,msg:why}; initPers(p); const cur=sqOf(p), dl=sqLv(k)-sqLv(cur), m0=p.mor??60;
  let line, fx;
  if(dl>0){ p.mor=clamp(m0+Math.min(5,2*dl),0,100); if(p.sqD)p.sqD=Math.max(0,Math.round((p.sqD-1)*100)/100); line=dl>=2?'믿어 주신 만큼 해내겠습니다.':'인정해 주셔서 감사합니다. 경기장에서 보여 드리겠습니다.'; fx=`기분 상승 · 이제 ${SQ_L[k]}만큼(출전 기대 ${Math.round(SQ_EXP[k]*100)}%) 뛰기를 기대합니다`; }
  else { const a=sqActK(p), fits=!!a&&sqLv(a)<=sqLv(k); const v=-Math.min(6,3*-dl)*(p.pers.temp>=14?1.3:1)*(fits?.5:1)*sqDiff(); p.mor=clamp(m0+v,0,100); p.sqD=Math.min(10,Math.round(((p.sqD||0)+(fits?.3:.8)*-dl)*100)/100); line=fits?'...지금 뛰는 걸 보면 할 말이 없습니다.':'납득하기 어렵습니다. 그래도 받아들이겠습니다.'; fx=`기분 하락${fits?'(지금 출전과 비슷해 덜 서운해함)':''} · 출전 기대가 ${Math.round(SQ_EXP[k]*100)}%로 내려갑니다`; }
  try{ morLog(p,dl>0?'squp':'sqdown',p.mor-m0); }catch(e){}
  p.sqA={k,tid:p.team,y:G.year,d:G.day,src:'gm',prev:cur}; return {ok:true,msg:`${p.name}: "${line}" (${fx})`,line,fx}; }
/* GM suggests a playing-time target for the next 5 games; the manager accepts by his ego, his man-management and how the player compares */
function sqSuggestWhy(p,k){ if(!p||p.team!==G.user||G.unemp)return '우리 구단 선수가 아닙니다.'; if(!sqOn()||period()!=='season')return '시즌 중에만 제안할 수 있습니다.'; if(!G.mgr[G.user])return '감독이 없습니다.';
  if(k!=='up'&&k!=='down')return '없는 제안입니다.'; if(!healthy(p))return '부상 중입니다.'; if(p.sqSg&&G.day-p.sqSg<7)return '이 선수에 대한 제안은 이번 주에 이미 했습니다.'; return ''; }
function sqSuggest(p,k){ const why=sqSuggestWhy(p,k); if(why)return {ok:false,msg:why}; const m=G.mgr[G.user]; p.sqSg=G.day; let gap=0;
  try{ const sl=slotRanks(p.team)[pSlot(p)]; const w=sl&&sl.ps&&sl.ps.length?Math.min(...sl.ps.map(q=>ovr(q))):ovr(p); gap=ovr(p)-w; }catch(e){}
  const acc=clamp(.55+sqMM(m)*.3-((m.ego??50)-50)/120+(k==='up'?clamp(gap,-8,4)*.04:.1),.08,.95), yes=sqU01('sqsg',p.id,G.day,k)<acc;
  if(!yes){ m.rel=clamp((m.rel??60)-1,0,100); return {ok:true,yes:false,msg:`${m.name} 감독: "${k==='up'?`지금은 ${p.name}보다 나은 선수가 있습니다. 제 판단대로 가겠습니다.`:`${p.name}은(는) 지금 빠질 때가 아닙니다.`}" (제안 거절 · 감독 관계 조금 하락)`}; }
  p.sqMg={d:G.day,until:G.day+6,tid:p.team,k,src:'gm'}; return {ok:true,yes:true,msg:`${m.name} 감독: "${k==='up'?`알겠습니다. 다음 다섯 경기는 ${p.name}에게 기회를 더 주겠습니다.`:`좋습니다. 다음 다섯 경기는 ${p.name}을(를) 아껴 쓰겠습니다.`}"`}; }
/* the player's view of his agreed status (one line) */
function sqOpinion(p){ const k=sqOf(p); if(!k)return ''; const w=sqWantK(p), D=p.sqD||0, d=sqDef(p);
  if(D>=2&&d!=null&&d>SQ_D0&&sqDefK(p)==='dev')return '"주전 경쟁에서 밀려 있다는 건 압니다. 2군에서라도 꾸준히 뛰고 싶습니다."'; /* 12-06p */
  if(D>=SQ_MT)return `"${SQ_L[k]} 위상이라고 했는데 그만큼 뛰지 못하고 있습니다."`;
  if(sqOn()&&!sqFixOk(p)&&!(sqAgOk(p)&&p.sqA.src==='gm')){ const X=sqReal(p); if(X.gap!=null&&X.gap>1&&X.f<.35)return X.cx==='win'?'"팀이 잘나가고 있고 앞에 더 나은 선수들이 있습니다. 기회가 올 때까지 준비하겠습니다."':'"지금은 같은 자리에 저보다 나은 선수가 있습니다. 기회가 올 때까지 준비하겠습니다."'; }
  if(sqLv(w)>sqLv(k)+1&&!sqFixOk(p))return '"제 실력이면 더 큰 역할을 맡을 수 있다고 생각합니다."';
  if(sqLv(w)>sqLv(k))return '"지금 역할도 괜찮지만 기회가 오면 잡고 싶습니다."';
  if(p.sqA&&p.sqA.src==='gm'&&p.sqA.prev&&sqLv(k)>sqLv(p.sqA.prev))return '"믿어 주신 만큼 보답하겠습니다."';
  if(d!=null&&d<=-.15)return '"기대보다 많이 뛰고 있어 즐겁습니다."'; return '"지금 위상에 만족합니다."'; }
/* the player's own goals (for the status board) */
function sqGoals(p){ const L=[], k=sqOf(p), w=sqWantK(p); if(!k)return L;
  if(sqLv(w)>sqLv(k))L.push(`${SQ_L[w]} 위상 얻기`); else if(k==='key'||k==='reg')L.push(`${SQ_L[k]} 자리 지키기`);
  if(!p.e1&&k!=='pro')L.push('1군 등록'); if(k==='pro')L.push('1군 데뷔·출전 경험 쌓기');
  try{ const left=faSvc(p)-(p.svc||0); if(!p.foreign&&left>0&&left<=2)L.push(`FA 자격 얻기(${left}시즌 남음)`); }catch(e){}
  if(p.age>=33)L.push('오래 뛰기'); try{ if(teamCtx(team(p.team)).contend)L.push('우승'); }catch(e){} return [...new Set(L)].slice(0,5); }
/* FA: the status a club offers (our terms' role, AI clubs by depth) against the status he wants -> appeal part. Same for every club */
function sqOfferK(tid,p,o){ const proj=sqProjK(tid,p); const rk=o&&o.terms&&o.terms.role!=null?sqRoleK(p,o.terms.role):null; return sqMaxK(proj,rk); }
function sqFaPart(p,tid,o){ if(!sqOn()||!p||tid==null)return null; const off=sqOfferK(tid,p,o), want=sqWantK(p); if(!off||!want)return null; const v=sqLv(off)-sqLv(want);
  return [`제안 위상 ${SQ_L[off]}`,Math.round((v>=0?.01:-Math.min(.06,.025*-v))*(p.age<=29?1.2:1)*1000)/1000]; }
/* re-signing: agreed status below what his level earns -> asks a little more (2% a level, at most 4%) */
function sqExtAdj(p){ if(!sqOn()||!p||p.team==null||p.foreign)return 0; const k=sqOf(p); if(!k)return 0; const g=sqLv(sqWantK(p))-sqLv(k); return g>0?Math.min(.04,.02*g):0; }
/* trades: a no-trade player agrees more readily to a club where his status would be higher */
function sqNtcAdj(p,tid){ if(!sqOn()||!p||tid==null)return 0; const k=sqOf(p), there=sqProjK(tid,p); if(!k||!there)return 0; const g=sqLv(there)-sqLv(k); return g>0?Math.min(.14,.07*g):g<0?Math.max(-.1,.05*g):0; }
/* squad groups: close teammates (same school, nationality, draft class, long-time mates of an age) */
function sqGroupOf(p){ if(!p||p.team==null)return []; return playersOf(p.team).filter(q=>q!==p&&!q.ys&&!q.prospect&&!(q.joinY>G.year)&&sqClose(p,q)).sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id).slice(0,6); }
if(typeof MOR_EV!=='undefined'){ MOR_EV.squp=['단장이 위상을 올려 줬습니다','위상이 바뀌었습니다']; MOR_EV.sqdown=['위상 조정을 받아들였습니다','위상이 내려가 서운합니다']; }
