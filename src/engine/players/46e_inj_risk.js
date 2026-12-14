/* ===== 12-11 injury stage 2: medical risk assessment and the weekly 의무팀 report (owner 12-11: injuries come from accumulated,
   manageable fatigue, not luck; the club must be able to see it coming and act).
   Read-only view over the factors the real game checks multiply (06_game applyGame + 45b injHitLive):
     constitution p.inj (vs league median), prevention/staff/pain injMult (vs INJ_RATE), stamina staI and arm load (pitchers),
     the 12-11 fatigue curve fatigueGameRisk (vs a player at fatigue 30), age injAgeF and same-part history injHistMult.
   No RNG, no stored state, same formula for every club. The only write is the 7-day rest request (p.fatRest, the
   field the game-plan toggle already uses; user by request, AI clubs weekly by staff default), and the weekly mail (user club, regular season, never during buildWorld).
   Injury frequency is unchanged: nothing here enters the injury check. */
const INJR_FAT_REF=30, INJR_TL=['낮음','보통','높음','매우 높음'], INJR_CUT=[.85,1.5,2.2], INJR_REPORT_N=5;
const INJR_LABEL='경기 전 상대 부상 위험';
const INJR_SCOPE='경기 전 상대 지표입니다. 경기 중 피로 증가, 구장 잔디, 선발·구원별 투구 수와 100구 초과 영향은 반영하지 않습니다.';
let INJR_REF=null;
/* league median constitution among first-team players, cached per day (not saved) */
function injRiskRefInj(){ const k=G.day+':'+G.year; if(INJR_REF&&INJR_REF.g===G&&INJR_REF.k===k)return INJR_REF.v;
  const L=[]; for(const t of G.teams)for(const p of actOf(t.id))if(p&&p.inj>0)L.push(p.inj);
  L.sort((a,b)=>a-b); const v=L.length?L[Math.floor(L.length/2)]:.15; INJR_REF={g:G,k,v}; return v; }
function injRiskFatF(p){ const ref=fatigueGameRisk(p,60,INJR_FAT_REF); return ref>0?fatigueGameRisk(p,60)/ref:1; }
/* Pregame relative index. The game check also uses in-game fatigue, turf, and role-specific pitch counts. */
function injRiskOf(p,day){ day=day??G.day; const sp=!!p.isP, cd=sp?consecDays(p,day+1):0, lm=sp?loadMult(p,cd,day+1):1;
  const ref=Math.max(.01,injRiskRefInj());
  const f={inj:(p.inj??ref)/ref*injGameDurF(p.inj)/injGameDurF(ref), mult:injMult(p)/INJ_RATE, sta:sp?staI(p):1, fat:injRiskFatF(p), load:lm, age:injAgeF(p), hist:injHistMult(p,day), club:injClubF(p.team)};
  const v=f.inj*f.mult*f.sta*f.fat*f.load*f.age*f.hist*f.club;
  return {p,f,cd,arm:sp?armRatio(p):null,v,t:injRiskTier(v)}; }
function injRiskTier(v){ return v>=INJR_CUT[2]?3:v>=INJR_CUT[1]?2:v>=INJR_CUT[0]?1:0; }
function injRiskWordOf(p){ return INJR_TL[injRiskOf(p).t]; }
function injProfileRisk(p){ return INJR_TL[Math.min(2,injRiskOf(p).t)]; }
/* why, largest controllable factor first (fatigue and workload are the ones the club can change) */
function injRiskWhy(x){ const p=x.p, L=[];
  if(x.f.fat>=1.5)L.push(`피로 ${Math.round(p.fat||0)}`);
  if(p.isP&&(x.cd>=2||(x.arm||0)>=.9||x.f.load>1.6))L.push(x.cd>=2?`${x.cd}연투`:(x.arm||0)>=.9?'누적 팔 부하':'최근 7일 투구 많음');
  if(p.rush&&G.day<=p.rush)L.push('조기 복귀 후');
  if(p.reInj&&p.reInj.left>0)L.push('재발 주의 기간');
  if(x.f.hist>=1.15){ let top=null, rk=1; try{ for(const h of p.injHist||[]){ if(!h||h.d==null||h.k==='contus'||injPartInferred(h))continue; const k=injPartOf(h,p), r=injPartRisk(p,k); if(r>rk){ rk=r; top=k; } } }catch(e){} L.push(top?`${top} 부상 이력`:'부상 이력'); }
  if(x.f.inj>=1.6)L.push('부상이 잦은 체질');
  if(x.f.age>=1.15)L.push('나이');
  if(x.f.sta>1.08)L.push('체력 낮음');
  return L; }
/* The user's 7-day rest request. It is made between days, after G.day's games were played (07_daily playDay runs before the
   report), so the 7 rest days are G.day+1..G.day+7. Only for our own first-team players who are not injured. */
const INJR_REST_DAYS=7;
function injRiskRestUntil(){ return G.day+INJR_REST_DAYS; }
/* 12-11 post-review parity: one rest handler for every club (tid). The user requests it from the report; AI clubs apply it weekly
   by their staff default (fatiguePolicy, the manager's rest disposition) in injRiskAiRest. */
function injRiskRestBlockFor(tid,p){ if(!p||tid==null||p.team!==tid||(tid===G.user&&G.unemp))return '대상 선수가 우리 구단을 떠났거나 더 이상 처리할 수 없습니다.';
  if(p.injOut>0)return '이미 부상으로 빠진 선수입니다.'; if(!actOf(tid).includes(p))return '1군 엔트리에 없는 선수입니다.'; return null; }
function injRiskRestBlock(p){ return injRiskRestBlockFor(G.user,p); }
function injRiskRestFor(tid,p){ if(injRiskRestBlockFor(tid,p))return false; if(fatigueWeekRest(p,G.day+1))return true; /* already resting tomorrow: keep the running block */
  p.fatRest={tid,until:injRiskRestUntil()}; return true; }
function injRiskRest(p){ return injRiskRestFor(G.user,p); }
/* AI staff default: 적극 rests 높음+ (up to 3), 보통 매우 높음 (up to 2), 최소 매우 높음 (1). Same list and handler as the user's report. No RNG. */
const INJR_AI_RULE={active:[2,3],normal:[3,2],minimal:[3,1]};
function injRiskAiRest(){ if(!fatigueOn()||period()!=='season'||G.flHist)return 0; let n=0;
  for(const t of G.teams){ if(!t||(!G.unemp&&t.id===G.user))continue; const r=INJR_AI_RULE[fatiguePolicy(t.id)]||INJR_AI_RULE.normal;
    for(const x of injRiskList(t.id,r[0]).slice(0,r[1]))if(injRiskRestFor(t.id,x.p))n++; }
  return n; }
/* Older reports lack reportDay. Use their original inbox date. */
function injRiskMailRestOpen(m,a){ const d=a.reportDay??m.day0??m.day; return Number.isInteger(d)&&G.day>=d&&G.day<d+7; }
/* first-team players worth a rest this week, highest risk first */
function injRiskList(tid,minTier){ return actOf(tid).filter(p=>p&&!(p.injOut>0)&&!fatigueWeekRest(p,G.day+1)).map(p=>injRiskOf(p)).filter(x=>x.t>=(minTier??2)).sort((a,b)=>b.v-a.v); }
/* weekly 의무팀 report: regular season, user club, only when someone is at 높음 or above */
function injRiskWeekly(){ if(!fatigueOn()||G.unemp||period()!=='season'||G.flHist)return null; const me=G.user; if(me==null||!G.teams[me])return null;
  const L=injRiskList(me,2).slice(0,INJR_REPORT_N); if(!L.length)return null;
  const line=x=>`· ${x.p.name}(${posLabel(x.p)}) 부상 위험 ${INJR_TL[x.t]}${(()=>{ const w=injRiskWhy(x); return w.length?' · '+w.slice(0,3).join(' · '):''; })()}`;
  const body=`이번 주 ${INJR_LABEL}이 높은 1군 선수입니다. ${INJR_SCOPE}\n\n${L.map(line).join('\n')}\n\n보고일을 포함해 7일 동안 휴식을 요청할 수 있습니다. 요청하면 다음 날부터 7일 동안 선발·등판에서 빠집니다(대체 선수가 있을 때). 경기 운영 화면에서도 바꿀 수 있습니다.`;
  return mail('팀 닥터 · 의무팀',`부상 위험 보고 · 휴식 권고 ${L.length}명`,body,{kind:'선수',acts:[...L.slice(0,3).map(x=>({l:`${x.p.name} 휴식`,a:'medRest',v:x.p.id,reportDay:G.day})),{l:'의료 화면',a:'go',v:'staff:med'}]}); }
