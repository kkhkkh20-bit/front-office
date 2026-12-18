/* ===== Weekly team training plan + coaches' special-training requests (owner 11-27: "훈련도 FM처럼") =====
 Builds on 76_dev_plan (per-player focus/intensity) — this is the TEAM week layer on top.
 - Every Monday in the regular season each club's manager + coaches draft a plan: intensity (가볍게/보통/강하게) and focus
   (타격/투구/수비·주루/균형/컨디션 회복) from manager style (disc/rest/dfn), conditioning coach, 육성 방침, games this week,
   1st-team fatigue, injuries and the last 15 games' runs for/against vs league. Same function for every club (parity).
 - User GM only reviews: 승인 / 강도 조정 / 반려(keep last week). Ignored = proposal stands (never blocks play). AI plans auto-apply.
 - Effects (modest): hard = small game boost for the focus group (+.12 rating units; bal half), slower fatigue recovery, slightly
   higher injury risk (scaled by durability like trnIF), faster weekly focus growth. Light = faster recovery, lower risk, slower growth.
 - Special requests (특타/불펜 피칭/수비 특훈): coaches flag at most one slumping regular per club per week (recent 10 games).
   Approved = short form boost (p.xtr) or a tiny defense gain, plus fatigue. User default if unanswered in 3 days = approve
   (AI clubs approve right away). Seeded RNG only (withRng), no main R() calls.
 - Gated off during WORLD_BUILD and before the first processed day (G.aiTruth): the new-game world is unchanged. */
const TPI=[{l:'가볍게',inj:.94,fat:1.08,b:0,g:.95},{l:'보통',inj:1,fat:1,b:0,g:1},{l:'강하게',inj:1.07,fat:.92,b:.12,g:1.06}];
const TPF={bat:{l:'타격',d:'타자들의 타격 훈련 비중을 늘립니다.'},pit:{l:'투구',d:'투수들의 불펜·제구 훈련 비중을 늘립니다.'},def:{l:'수비·주루',d:'수비 펑고와 주루 훈련 비중을 늘립니다.'},bal:{l:'균형',d:'파트별로 고르게 훈련합니다.'},rec:{l:'컨디션 회복',d:'훈련량을 줄이고 회복·치료에 시간을 씁니다.'}};
const TP_KEYS={bat:['con','pow','eye'],pit:['stf','ctl','sta'],def:['def','spd']};
const TPX={bat:{l:'특타',c:'타격코치',d:'경기 전후 추가 타격 훈련'},pen:{l:'불펜 피칭 추가',c:'투수코치',d:'불펜에서 밸런스를 다시 잡는 추가 피칭'},def:{l:'수비 특훈',c:'수비코치',d:'펑고·송구 추가 훈련'}};
const tpOn=()=>!WORLD_BUILD&&!!G.aiTruth&&period()==='season';
const tpWk=()=>Math.floor(G.day/7);
/* Plan in force for a club today (null outside the week it was drafted for). */
function tpPlan(tid){ const P=G.tplan&&G.tplan[tid]; return P&&G.day>=P.d&&G.day<P.d+7?P:null; }
/* The weekly draft is written after that day's games. The prior plan still covers those games, not stale mail actions. */
function tpGamePlan(tid){ const P=G.tplan?.[tid]; return tpPlan(tid)||(!WORLD_BUILD&&P&&G.day===P.d+7&&dobj(G.day).w===0?P:null); }
let _tpC={g:null,d:-1,on:false};
function tpLive(){ if(_tpC.g!==G||_tpC.d!==G.day)_tpC={g:G,d:G.day,on:!!G.tplan&&period()==='season'}; return _tpC.on; }
const tpGrp=(p,f)=>f==='bal'||f==='rec'?1:f==='pit'?(p.isP?1:0):p.isP?0:1;
/* Game boost (rating units, same scale as coachBoost). Only bat/pit focus get the full amount; def/rec none; bal half. */
const TP_BM=.6, TP_PM=1.4; /* batter vs pitcher share of the same boost: measured so league runs/game stay flat (a batter boost moved runs more than the same pitcher boost) */
function tpBoost(p){ if(!tpLive())return 0; const P=tpGamePlan(p.team); if(!P)return 0; const T=TPI[P.i]||TPI[1]; if(!T.b)return 0; const f=P.f, m=p.isP?TP_PM:TP_BM; return (f==='bat'&&!p.isP||f==='pit'&&p.isP?T.b:f==='bal'?T.b/2:0)*m; }
function tpInjF(p){ if(!p||p.team==null||!tpLive())return 1; const P=tpPlan(p.team); if(!P||!trnActive(p))return 1; const T=TPI[P.i]||TPI[1]; let m=T.inj<=1?T.inj:1+(T.inj-1)*clamp(trnIF(p,2),.5,1.3); if(P.f==='rec')m*=.97; return m; }
function tpFatF(p){ if(!p||p.team==null||!tpLive())return 1; const P=tpPlan(p.team); if(!P||!trnActive(p))return 1; const T=TPI[P.i]||TPI[1]; return T.fat*(P.f==='rec'?1.06:1); }
/* Weekly focus growth (76_dev_plan trnWeek): intensity scales it; a focus matching the player's trained item adds a little. */
function tpGrowF(p,k){ if(!p||p.team==null||!G.tplan)return 1; const P=tpPlan(p.team); if(!P)return 1; const T=TPI[P.i]||TPI[1]; const K=TP_KEYS[P.f]; return T.g*(K?(K.includes(k)?1.05:.98):1); }
/* Team inputs used by the proposal (also shown to the GM as reasons). */
function tpCtx(tid,gw){ const A=actOf(tid), fat=A.length?A.reduce((s,p)=>s+(p.fat||0),0)/A.length:0, tired=A.filter(p=>(p.fat||0)>=40).length;
  const inj=playersOf(tid).filter(p=>p.injOut>0).length; const L=((G.sea&&G.sea.tl)||[])[tid]||[]; const l15=L.slice(-15);
  const lg=G.teams.map(t=>((G.sea&&G.sea.tl)||[])[t.id]||[]).map(x=>x.slice(-15)).filter(x=>x.length); const per=(xs,i)=>xs.length?xs.reduce((s,x)=>s+(x[i]||0),0)/xs.length:0;
  const lgR=lg.length?lg.reduce((s,x)=>s+per(x,1),0)/lg.length:0; const rs=l15.length>=5?per(l15,1)-lgR:0, ra=l15.length>=5?per(l15,2)-lgR:0;
  return {g:gw??tpGames(tid),fat,tired,inj,rs,ra,n:l15.length}; }
function tpGames(tid){ let n=0; for(let d=G.day;d<G.day+7;d++)for(const m of dayGames(d))if(m[0]===tid||m[1]===tid)n++; return n; } /* this week's games incl. makeups (no RNG) */
function tpGamesAll(){ const o={}; for(let d=G.day;d<G.day+7;d++)for(const m of dayGames(d)){ o[m[0]]=(o[m[0]]||0)+1; o[m[1]]=(o[m[1]]||0)+1; } return o; }
/* Manager + coaches' draft. Deterministic: same inputs give the same plan for every club. */
function tpPropose(tid,cx){ const m=staffOff()?mgrFx(tid):mgrAttr(G.mgr&&G.mgr[tid])||mgrOf(tid); const c=cx||tpCtx(tid); const disc=m.disc??45, rest=m.rest??50, dfn=m.dfn??50; const pol=trnPolOf(tid), cn=trnCn(tid);
  const W=[[(disc-50)/30,disc>=62?'감독이 훈련량을 중시합니다':''],[-(rest-50)/30,rest>=65?'감독이 휴식 관리를 중시합니다':''],[-(c.g-5.5)*.4,c.g>=6?`이번 주 ${c.g}경기로 일정이 빡빡합니다`:c.g<=4?`이번 주 ${c.g}경기로 일정에 여유가 있습니다`:''],
    [-(c.fat-12)/6,c.fat>=17?'1군 피로가 쌓였습니다':c.fat<=6?'1군 몸 상태가 가볍습니다':''],[-Math.max(0,c.tired-3)*.25,c.tired>=5?`지친 선수가 ${c.tired}명입니다`:''],[-Math.max(0,c.inj-4)*.15,c.inj>=6?`부상자가 ${c.inj}명입니다`:''],
    [pol==='grow'?.35:pol==='rec'?-.35:0,pol==='grow'?'육성 방침이 성장 우선입니다':pol==='rec'?'육성 방침이 회복 우선입니다':''],[(cn-55)/40,cn>=68?'컨디셔닝코치가 부하 관리를 잘합니다':'']];
  const s=W.reduce((a,x)=>a+x[0],0); const i=s>=.9?2:s<=-.9?0:1;
  let f='bal', fw='공수 모두 리그 평균 수준이라 고르게 갑니다';
  if(i===0&&(c.fat>=15||c.tired>=4))f='rec',fw='피로가 쌓여 회복에 집중합니다';
  else if(c.n>=5&&-c.rs>=.5&&-c.rs>=c.ra)f='bat',fw=`최근 ${c.n}경기 득점이 리그 평균보다 경기당 ${(-c.rs).toFixed(1)}점 적습니다`;
  else if(c.n>=5&&c.ra>=.5)f='pit',fw=`최근 ${c.n}경기 실점이 리그 평균보다 경기당 ${c.ra.toFixed(1)}점 많습니다`;
  else if(dfn>=65)f='def',fw='감독이 수비 안정을 중시합니다';
  const why=W.filter(x=>x[1]&&Math.abs(x[0])>=.15).sort((a,b)=>Math.abs(b[0])-Math.abs(a[0])).slice(0,3).map(x=>x[1]); return {i,f,why,fw}; }
const tpName=P=>`${TPI[P.i].l} · ${TPF[P.f].l}${P.f==='rec'||P.f==='bal'?'':' 중점'}`;
function tpFx(i,f){ const T=TPI[i]; const g=f==='bat'?'타자':f==='pit'?'투수':f==='bal'?'선수단':null; return i===2?`${g&&T.b?`${g} 경기력 소폭 상승, `:''}피로 회복이 느리고 부상 위험이 조금 늘어납니다. 집중 훈련 성장이 조금 빨라집니다.`:i===0?'피로가 더 빨리 풀리고 부상 위험이 조금 줄어듭니다. 집중 훈련 성장은 조금 느려집니다.':'평소대로 진행합니다.'; }
/* Monday: every club drafts a plan; the user club gets a review mail; coaches file special requests. */
function tpWeek(){ if(!tpOn())return; G.tplan=G.tplan||{}; const me=G.unemp?null:G.user;
  const GW=tpGamesAll(), planned=[]; for(const t of G.teams){ const prev=G.tplan[t.id]; if(prev?.d===G.day)continue; const P=tpPropose(t.id,tpCtx(t.id,GW[t.id]||0)); planned.push(t.id); const o={d:G.day,i:P.i,f:P.f,pi:P.i,pf:P.f,why:P.why,fw:P.fw,st:t.id===me?'prop':'ai'}; if(t.id===me&&prev)o.last={i:prev.i,f:prev.f};
    if(t.id===me&&prev&&prev.mid)tpMailClose(prev.mid,'다음 주 계획이 나와 이 계획은 끝났습니다.'); G.tplan[t.id]=o; if(t.id===me&&G.tpMail!==0)tpMail(o); }
  for(const tid of planned){ try{ tpReqWeek(tid); }catch(e){} } }
function tpMail(o){ const m0=G.mgr[G.user]; const who=m0&&!m0.interim?`${m0.name} 감독과 코치진`:'코치진';
  const acts=[{l:'승인',a:'tpAct',v:'ok:'+o.d+':'+G.user}]; for(const i of [0,1,2])if(i!==o.i)acts.push({l:`${TPI[i].l}로 조정`,a:'tpAct',v:'i'+i+':'+o.d+':'+G.user}); if(o.last&&(o.last.i!==o.i||o.last.f!==o.f))acts.push({l:'반려(지난주대로)',a:'tpAct',v:'rej:'+o.d+':'+G.user});
  const body=`${who}이 이번 주(${dmd(o.d)}~${dmd(o.d+6)}) 훈련 계획을 짜 왔습니다. 경기력 보정은 ${dmd(o.d+1)}~${dmd(o.d+7)} 경기에 적용됩니다.\n\n· 강도: ${TPI[o.i].l}\n· 중점: ${TPF[o.f].l} (${TPF[o.f].d})\n· 이유: ${[o.fw,...(o.why||[])].join(' / ')}\n· 효과: ${tpFx(o.i,o.f)}${o.last?`\n· 지난주: ${tpName(o.last)}`:''}\n\n답하지 않으면 이 계획대로 진행합니다. 스태프·육성 > 훈련·육성에서도 바꿀 수 있습니다.`;
  const m=mail('코칭스태프',`이번 주 훈련 계획: ${tpName(o)}`,body,{kind:'육성',acts}); if(m&&m.id)o.mid=m.id; }
function tpMailClose(mid,t){ const m=(G.mail||[]).find(x=>x.id===mid); if(!m||!(m.acts||[]).length)return; m.acts=[]; m.read=true; m.body+=`\n\n[종료] ${t}`; }
/* GM review: 'ok' | 'i0'/'i1'/'i2' (intensity) | 'rej' (keep last week). d: plan day (stale buttons refuse). */
function tpReview(cmd,d,tid){ if(G.unemp)return '구단을 맡고 있지 않습니다.'; if(tid!=null&&+tid!==G.user)return '이전 구단의 훈련 계획은 바꿀 수 없습니다.'; const P=tpPlan(G.user); if(!P||(d!=null&&+d!==P.d))return '지난 주 훈련 계획입니다. 이번 주 계획을 확인하세요.';
  const m0=G.mgr[G.user]; const nm=m0&&!m0.interim?`${m0.name} 감독`:'코치진'; let r='';
  if(cmd==='ok'){ P.i=P.pi; P.f=P.pf; P.st='ok'; r=`이번 주 훈련 계획(${tpName(P)})을 승인했습니다.`; }
  else if(/^i[012]$/.test(cmd)){ const i=+cmd[1]; P.i=i; P.f=P.pf; if(i===P.pi){ P.st='ok'; r=`이번 주 훈련 계획(${tpName(P)})을 승인했습니다.`; } else { P.st='adj'; mgrAttr(m0); const up=i>P.pi;
      const say=!m0||m0.interim?'코치진이 그렇게 진행합니다.':up&&(m0.rest??50)>=65?`${nm}은(는) 피로를 걱정하지만 그렇게 진행합니다.`:!up&&(m0.disc??45)>=62?`${nm}은(는) 감이 떨어질까 아쉬워하지만 그렇게 진행합니다.`:`${nm}이(가) 그렇게 진행합니다.`;
      r=`훈련 강도를 ${TPI[i].l}(으)로 조정했습니다(중점 ${TPF[P.f].l}). ${say}`; } }
  else if(cmd==='rej'){ const L=P.last||{i:1,f:'bal'}; P.i=L.i; P.f=L.f; P.st='rej'; r=`코치진 안을 반려하고 지난주 계획(${tpName(P)})대로 갑니다.`; }
  else return ''; if(P.mid)tpMailClose(P.mid,r); P.mid=null; return r; }
/* ===== Special requests ===== */
function tpOps(L){ let ab=0,h=0,bb=0,xb=0,sf=0,hp=0; for(const x of L){ ab+=x[0]||0; h+=x[1]||0; bb+=x[3]||0; xb+=x[5]||0; sf+=x[6]||0; hp+=x[7]||0; } return ab<20?null:{ops:(h+bb+hp)/Math.max(1,ab+bb+hp+sf)+(h+xb)/ab,avg:h/ab,ab}; }
function tpEra(L){ let o=0,er=0,bb=0; for(const x of L){ o+=x[0]||0; er+=x[1]||0; bb+=x[3]||0; } return o<15?null:{era:er*27/o,bb9:bb*27/o,ip:Math.floor(o/3)}; }
/* devplan QC 12-17: no club special training while the player is away (national team, military, 연수, overseas study) or unsigned. Same gate at request, approval and AI auto-approval */
function tpReqAwayWhy(p){ if(!p)return '선수가 없어'; if(milServing(p))return '군 복무 중이라'; if(p.ntAway&&p.ntAway>G.day&&p.ntFrom<=G.day)return '대표팀 차출 중이라'; if(ovsAbroad(p)||isAway(p))return '연수 중이라'; if(p.hold)return '연봉 미계약 상태라'; return ''; }
function tpCands(tid){ const d=depth(tid), out=[], ok=p=>p&&!(p.injOut>0)&&!tpReqAwayWhy(p)&&(p.fat||0)<60&&!(p.xtrD!=null&&G.day-p.xtrD<21)&&!(G.tpReq||[]).some(q=>q.pid===p.id&&q.st==='open');
  for(const p of d.start){ if(!ok(p)||p.isP)continue; const L=(p.l10||[]).slice(-10); const s=L.length>=7?tpOps(L):null; if(s&&s.ops<.5)out.push({p,k:'bat',s:.5-s.ops,t:`최근 ${L.length}경기 타율 ${fmt3(s.avg)}, OPS ${fmt3(s.ops)}`});
    else { const h=seasonTotal(p,G.year,'1군'); if(h&&(h.g||0)>=20&&(h.e||0)/h.g>=.12&&p.r.def<55&&trnRoom(p,'def')>0)out.push({p,k:'def',s:(h.e/h.g-.12)*2,t:`올 시즌 ${h.g}경기 실책 ${h.e}개`}); } }
  for(const p of [...d.sp,...d.pen.slice(0,4)]){ if(!ok(p))continue; const L=(p.l10||[]).slice(-6); const s=tpEra(L); if(s&&(s.era>=7.5||s.bb9>=6.5))out.push({p,k:'pen',s:Math.max((s.era-7.5)/6,(s.bb9-6.5)/4,0)+.01,t:`최근 ${L.length}경기 ${s.ip}이닝 평균자책 ${s.era.toFixed(2)}, 9이닝당 볼넷 ${s.bb9.toFixed(1)}`}); }
  return out.sort((a,b)=>b.s-a.s); }
function tpReqWeek(tid){ const RD=G.tpReqD=G.tpReqD||{}; if(RD[tid]!=null&&G.day-RD[tid]<14)return; /* one request per club per two weeks */ const c=tpCands(tid)[0]; if(!c)return; RD[tid]=G.day; const p=c.p, me=!G.unemp&&tid===G.user;
  if(!me){ tpReqApply(p,c.k); return; }
  const id='x'+(G.tpSeq=(G.tpSeq||0)+1), q={id,tid,pid:p.id,k:c.k,d:G.day,exp:G.day+3,st:'open',t:c.t}; (G.tpReq=G.tpReq||[]).push(q); if(G.tpReq.length>30)G.tpReq.splice(0,G.tpReq.length-30);
  const X=TPX[c.k]; const m=mail('코칭스태프',`${X.l} 요청: ${p.name}`,`${X.c}가 ${p.name}(${posLabel(p)})에게 ${X.l}(${X.d})을 시키고 싶다고 요청합니다.\n· 근거: ${c.t}\n· 승인하면: ${tpXFx(c.k)}\n· 반려하면: 변화가 없습니다.\n\n${dmd(q.exp)}까지 답하지 않으면 코치진 판단대로 진행합니다(승인).`,{kind:'육성',ref:p.id,face:p.id,acts:[{l:'승인',a:'tpReqAct',v:id+':1'},{l:'반려',a:'tpReqAct',v:id+':0'}]}); if(m&&m.id)q.mid=m.id; }
const tpXFx=k=>k==='def'?'수비가 아주 조금 오르고 피로가 쌓입니다.':'열흘 동안 컨디션이 조금 오르고, 피로가 쌓입니다.';
function tpReqTrainWhy(p,k){ const away=tpReqAwayWhy(p); if(away)return away; if((k==='pen')!==!!p.isP)return '현재 보직에 맞지 않아'; if((p.fat||0)>=60)return '피로가 많이 쌓여'; return ''; }
function tpReqApply(p,k){ if(tpReqTrainWhy(p,k))return; p.xtrD=G.day; if(k==='def'){ growYearBase(p); const g0={...p.r}; const add=.06*trnLearn(p)*clamp(trnRoom(p,'def')/8,.2,1); withRng(rngHash('tpx',G.day,p.id),()=>addR(p,'def',add)); growYearCap(p,g0); p.fat=clamp((p.fat||0)+5,0,100); return; }
  p.xtr={until:G.day+10,b:.3,k}; p.fat=clamp((p.fat||0)+(k==='pen'?8:6),0,100); if(p.sf&&p.sf.y===G.year)p.sf.m=clamp((p.sf.m||0)+.2,-2.5,2.5); }
function tpReqPick(id,yes,auto){ const q=(G.tpReq||[]).find(x=>x.id===id); if(!q||q.st!=='open')return '이미 처리한 요청입니다.'; const p=G.players[q.pid];
  if(!auto&&(G.unemp||q.tid!==G.user))return '이전 구단의 훈련 요청은 직접 처리할 수 없습니다.';
  if(!auto&&q.exp!=null&&Number.isFinite(+q.exp)&&G.day>+q.exp)return tpReqPick(id,true,true);
  if(!p||p.team!==q.tid){ q.st='void'; if(q.mid)tpMailClose(q.mid,'선수가 구단을 떠나 요청이 끝났습니다.'); return '선수가 구단을 떠나 요청이 끝났습니다.'; }
  if(yes&&p.injOut>0){ q.st='void'; const r=`${p.name}이(가) 부상 중이라 ${TPX[q.k].l}을(를) 하지 않습니다.`; if(q.mid)tpMailClose(q.mid,r); return r; }
  { const aw=yes&&tpReqTrainWhy(p,q.k); if(aw){ q.st='void'; const r=`${p.name}이(가) ${aw} ${TPX[q.k].l}을(를) 하지 않습니다.`; if(q.mid)tpMailClose(q.mid,r); return r; } }
  q.st=yes?(auto?'auto':'ok'):'no'; if(yes)tpReqApply(p,q.k); const r=yes?`${p.name} ${TPX[q.k].l}을(를) ${auto?'코치진 판단대로 진행했습니다':'승인했습니다'}. ${tpXFx(q.k)}`:`${p.name} ${TPX[q.k].l} 요청을 반려했습니다.`;
  if(q.mid)tpMailClose(q.mid,r); return r; }
function tpDaily(){ for(const q of (G.tpReq||[]))if(q.st==='open'&&G.day>q.exp)tpReqPick(q.id,true,true); }
const tpXtr=p=>p&&p.xtr&&G.day<=p.xtr.until?p.xtr.b:0;
