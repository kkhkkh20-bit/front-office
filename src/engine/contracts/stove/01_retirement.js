/* ===== 스토브리그 ===== */
/* 은퇴 기준(결산 뒤 비시즌): 국내 선수. 화면의 '은퇴 유력'과 9월 1일 은퇴 예상 소식이 같은 기준을 쓴다(커뮤니티 건의 11-11) */
const RET_AGE=40, RET_VET_AGE=37, RET_FREE_AGE=35, RET_VET_O=40, RET_MID_AGE=32, RET_MID_O=34; /* 한 기준(점검 11-17: 표시는 45·35 미만, 실제 은퇴는 44·34 미만으로 어긋나 있었다) */ /* 베테랑 기준 44→40(11-20 노화 곡선, 구단주 결정): 35세 이상도 40 이상이면 더 뛴다. AI 베테랑 방출(VET_REL_O)도 같은 값 */ const VET_REL_O=RET_VET_O;
/* 40세 정년 완화(11-20, 구단주 결정): 40세부터 바로 은퇴하던 것을 기량으로 가른다. 40세 이상은 나이마다 베테랑 기준(RET_VET_O 40)보다 2씩 높은 기준(40세 42·41세 44·42세 46·43세 48·44세 50) 미만이면 은퇴하고, 45세(RET_CAP)에는 누구나 은퇴한다.
   우리·AI 구단 같은 식, 난수 없음. 은퇴 면담으로 한 해 미루는 것도 45세 전까지만(retDelayOk) */
const RET_CAP=45, RET_OLD_STEP=2; const retOldO=a=>RET_VET_O+(a-RET_AGE+1)*RET_OLD_STEP;
/* 카페 11-21 후속(구단주: 멘탈·체력 좋고 기술로 사는 노장이 살아남는다): 베테랑 은퇴·AI 베테랑 방출은 종합 능력에 멘탈 가산(좋은 멘탈만, 최대 RET_MENT_B)과 기술 가산(제구 또는 컨택·선구안이 종합보다 높은 몫의 0.4배, 최대 RET_SKILL_B)을 더한 값(retO)으로 본다. 노장 2군 체류 뒤 은퇴 대신 트레이드 요청(VET_FARM_KEEP)도 같은 값.
   체력·구위가 떨어져도 제구·멘탈이 좋은 노장은 더 뛴다. 우리·AI 같은 식, 난수 없음. 새 게임 세계를 만드는 동안은 예전 값(종합 능력) 그대로 */
const RET_MENT_B=4, RET_SKILL_B=3;
function retO(p,o){ o=o??ovr(p); if((typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)||!p||!p.r)return o; const r=p.r, sk=p.isP?r.ctl:((r.con??o)+(r.eye??o))/2; return o+RET_MENT_B*Math.max(0,ageMent(p))+Math.min(RET_SKILL_B,Math.max(0,(sk??o)-o)*.4); }
/* fmkorea 11-25 (Robos: a beloved veteran just under the permanent-number line retired while still good; more varied careers).
   Retirement archetype per player from a fixed hash of the id (seededRand, no main R()): 'iron' 12% (plays to the age limit while useful: +RET_IRON_B on the age/skill line, farewell notice x LAST_IRON_F),
   'ren' 12% (late-career bump at 33-35 then a sharp drop over the next two winters, 04_growth retRenAdj), 'walk' 8% (may leave on top: farewell notice from 35, ability barely lowers it), default 68%.
   Milestone chasers: a veteran who played this season in 1군 and is within reach of a MILE_W goal (next goal inside its 'near' window) or of the permanent-number line for his club (WAR within RET_NO_NEAR, seasons within 2)
   gets +RET_MILE_B on the line (bounded: only within 3 points, before RET_MILE_AGE) and a lower farewell rate. All clubs and players, no RNG. Off while the new-game world is built (start world unchanged). */
const RET_ARCH=[['iron',.12],['ren',.12],['walk',.08]], RET_ARCH_L={iron:'철인형',ren:'회춘형',walk:'박수 칠 때 떠나는 형'};
const RET_IRON_B=3, RET_MILE_B=3, RET_MILE_AGE=43, RET_NO_NEAR=10;
const retNewOn=()=>!(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0);
const RET_FOREIGN_AGE=33, RET_FOREIGN_YEARS=5;
const retForeignAge=p=>p.age>=40||(p.age>=37&&ovr(p)<52);
function retForeignOK(p){ return !!(p&&p.foreign&&p.team!=null&&p.age>=RET_FOREIGN_AGE&&retNewOn()&&retNoStats(p,p.team).ys>=RET_FOREIGN_YEARS); }
function retArchAny(p){ if(!p||p.id==null)return ''; const x=seededRand('retArch:'+p.id)(); let a=0; for(const [k,w] of RET_ARCH){ a+=w; if(x<a)return k; } return ''; } /* owner 12-03: the career-shape draw ignores nationality; retirement archetypes require eligibility */
function retArch(p){ if(!p||(p.foreign&&!retForeignOK(p))||p.id==null)return ''; return retArchAny(p); }
function retPlayedY(p){ if(!p.hist)return false; const f=y=>{ const a=seasonTotal(p,y,'1군')||{}; return p.isP?(a.outs||0)>=90:(a.pa||0)>=100; }; return f(G.year)||f(G.year-1); } /* this season, or last season before this one has games (Feb 1 notice, new-year free agents) */
function retMileNear(p){ if(!p||(p.foreign&&!retForeignOK(p))||!p.hist)return null; let S; try{ S=mileSides(p,false); }catch(e){ return null; } /* both two-way sides (owner QC 12-18 #2) */
  for(const [k,l,goals,near,isP] of MILE_W){ const c=S[isP?'P':'B']; if(!c)continue; const v=c[k]||0, g=goals.find(x=>x>v); if(v>0&&g!=null&&g-v<=near)return {k,t:`통산 ${g}${l}`,left:g-v}; }
  if(p.team!=null){ try{ const rule=retNoRule(), s=retNoStats(p,p.team); if(s.war<rule.war&&s.war>=rule.war-RET_NO_NEAR&&s.ys>=rule.seasons-2)return {k:'retNo',t:`${tshort(p.team)} 영구결번 기준(WAR ${rule.war})`,left:+(rule.war-s.war).toFixed(1)}; }catch(e){} }
  return null; }
function retKeepB(p,v,thr){ if(!retNewOn()||p.age>=RET_CAP)return 0; let b=retArch(p)==='iron'?RET_IRON_B:0; if(v+b>=thr)return b; if(p.age<RET_MILE_AGE&&v+b+RET_MILE_B>=thr&&retPlayedY(p)&&retMileNear(p))b+=RET_MILE_B; return b; }
const REN_UP=3.5, REN_DN=3.5; /* 'ren': winter at age a0 (33-35 by id hash) base +REN_UP (pot raised to fit), winters a0+2 and a0+3 base -REN_DN */
function retRenAge(p){ return 33+Math.floor(seededRand('retRen:'+p.id)()*3); }
function retRenAdj(p,age){ if(retArchAny(p)!=='ren')return 0; const a0=retRenAge(p); return age===a0?REN_UP:(age===a0+2||age===a0+3)?-REN_DN:0; }
function retireVetRule(p,o){ o=o??ovr(p); if(p.age>=RET_CAP)return true; if(p.age<RET_VET_AGE)return false; const v=retO(p,o), thr=p.age>=RET_AGE?retOldO(p.age):RET_VET_O; if(v>=thr)return false; return v+retKeepB(p,v,thr)<thr; } /* same line as before (40+: retOldO > RET_VET_O), plus retKeepB */ /* 나이·기량 은퇴(계약과 무관): FA 자격의 은퇴 예상도 같은 함수 */
/* KBO 비율 기준(11-20 구단주 결정, 2026 최고령 최형우 42세·40대 현역이 시즌마다 몇 명): 35~36세(RET_FREE_AGE~RET_VET_AGE-1)는 능력으로 강제 은퇴하지 않는다. 이 나이는 FA 미계약·무적 기간만으로 은퇴한다.
   베테랑 기준 40(RET_VET_O)은 37세부터(예전 35세부터), 계약 없는 약체 기준 34(RET_MID_O)는 32~34세에만. 우리·AI 같음 */
function retireRule1(p,o){ return retireVetRule(p,o)||(p.age>=RET_MID_AGE&&p.age<RET_FREE_AGE&&o<RET_MID_O&&!p.faC); }
function retireRule(p,o){ o=o??ovr(p); const r=retireRule1(p,o); if(!r||WORLD_BUILD>0||!twIs(p))return r; const q=twFlat(p); return retireRule1(q,ovr(q)); } /* review 12-05h: a two-way player is judged by his better side (both sides must fall below the line); age cap still applies */
const retDelayOk=p=>p.retDelay===G.year&&p.age<RET_CAP; /* 은퇴 면담으로 한 해 더 뛰기로 한 선수(45세 전까지) */
/* 노장 2군 장기 체류(11-20 사용자): 35세 이상 국내 선수가 한 시즌을 거의 2군에서만 보내면(1군 100타석·30이닝 미만, 2군 100타석·30이닝 이상) 비시즌에 스스로 은퇴하거나 트레이드를 요청한다.
   은퇴 확률 35세 20%·36세 25%·37세 이상 35%(능력 45 이상은 은퇴하지 않고 트레이드 요청)(선수·해마다 고정 난수, 주 난수 R() 호출 수 불변). 은퇴하지 않으면 트레이드 요청: 우리 구단은 소식함 요청(트레이드 명단에 올리기), AI 구단은 트레이드 블록에 올린다(출전 불만과 같은 표시). 우리·AI 같은 규칙. 은퇴 면담으로 미룬 해는 빼고 */
const VET_FARM_AGE=35, VET_FARM_RET=[.2,.25,.35], VET_FARM_KEEP=45; /* 측정(시드 7, 8시즌): 35/45/55%면 35세 은퇴가 몰려(32세 이상 은퇴의 27%) 낮췄다. 능력 45 이상은 은퇴 대신 트레이드 요청(아직 1군에서 뛸 수 있다) */
function vetFarmLong(p,y){ if(!p||p.foreign||p.team==null||p.age<VET_FARM_AGE||!p.hist)return false; const a=seasonTotal(p,y,'1군')||{}, f=seasonTotal(p,y,'퓨처스')||{}, hurt=(p.injOut||0)>=60; /* 오래 다쳐 재활 중인 노장도 같다(박병호·오승환 사례) */ return p.isP?(a.outs||0)<90&&((f.outs||0)>=90||hurt):(a.pa||0)<100&&((f.pa||0)>=100||hurt); }
function vetFarmPick(p){ const k=Math.min(VET_FARM_RET.length-1,p.age-VET_FARM_AGE), x=withRng(rngHash('vetFarm',G.year,p.id),()=>R()); return x<VET_FARM_RET[k]&&!(p.r&&retO(p)>=VET_FARM_KEEP)?'ret':'treq'; }
function vetFarmTreq(p){ return withRng(rngHash('vetFarmMsg',G.year,p.id),()=>vetFarmTreq0(p)); } /* 알림·소식도 따로 된 난수(주 난수 흐름 불변) */
function vetFarmTreq0(p){ if(p.team===G.user&&!G.unemp){ if(p.listed||(p.treq&&!p.treq.done))return; p.treq={day:G.day}; mail(p.name,'트레이드 요청',`올해 거의 한 시즌을 2군에서 보냈습니다. 제 나이에 남은 시간이 많지 않습니다. 1군에서 뛸 수 있는 팀이 있으면 보내 주십시오. 내년에도 이대로라면 은퇴를 생각하겠습니다.`,{imp:true,ref:p.id,face:p.id,kind:'선수',acts:[{l:'트레이드 명단에 올리기',a:'listP',v:p.id},{l:'방출해 준다',a:'release',v:p.id},{l:'남아 달라고 설득',a:'keepP',v:p.id},{l:'선수 보기',a:'player',v:p.id}]}); return; } /* 방출하면 무적 선수로 다른 구단을 찾고, 아무도 데려가지 않으면 은퇴한다(freeYear) */
  if(hasNtc(p)||p.aiListed||tradeClubProtected(p))return; p.aiListed=true; p.aiWhy='mood'; p.aiLd=G.day; try{ wire('구단 사정',`${tshort(p.team)} ${p.name}(${posLabel(p)}, ${p.age}세), 2군 생활 끝에 트레이드 요청`,{tid:p.team,ref:p.id}); }catch(e){} }
/* 은퇴 예고 시즌(11-20 사용자, 알림·소식도 따로 된 난수로 만들어 주 난수 흐름을 바꾸지 않는다, 실제 사례: 박용택 2020·이대호 2022·추신수 2024는 시즌 전에 "올해가 마지막"이라고 밝히고 시즌 뒤 은퇴했다).
   2월 1일, 37세 이상·1군 10시즌 이상 국내 선수 중 아직 은퇴 기준에 걸리지 않은 선수가 나이에 따라(37세 15%·38세 25%·39세 35%·40세 이상 50%) 이번 시즌이 마지막이라고 구단에 알린다.
   그 시즌은 평소처럼 뛰고 시즌 뒤 은퇴한다(은퇴 투어·은퇴식은 기존 장치). 선수·해마다 고정 난수(주 난수 R() 호출 수 불변). 우리·AI 같은 규칙 */
const LAST_AGE=37, LAST_TEN=10, LAST_P=[.15,.25,.35,.5]; /* Review 11-25 (D2): with 10+ 1군 seasons (every veteran of a long save; start-world careers reach it from 2031) these rates retired about a third of healthy 37-40 veterans a year, far above KBO (one or two farewell seasons a year, 박용택 41·이대호 40·추신수 42).
   In-season rates now LAST_PV (37 5%, 38 10%, 39 15%, 40+ 25%), same hashed draw per player and year. Old rates while the new-game world is built. */ const LAST_PV=[.05,.1,.15,.25];
const lastSeason=p=>!!p&&p.lastY===G.year;
function lastTen(p){ return new Set((p.hist||[]).filter(h=>h.src!=='import'&&h.lvl==='1군'&&!h.y2).map(h=>h.y)).size; }
/* fmkorea 11-25: farewell notice weighs ability through retO (mental/skill bonus): from retO LAST_O0 the rate falls to 1-LAST_OK at LAST_O0+LAST_OW (display ~70 keeps ~10% of the rate; old: 1-.75 from ovr 55 to 65),
   near a milestone x LAST_MILE_F, iron x LAST_IRON_F, walk from age 35 at LAST_WALK_F x the rate with ability barely counted. Same hashed draw per player and year. */
const LAST_O0=46, LAST_OW=8, LAST_OK=.9, LAST_MILE_F=.3, LAST_REG_F=.5, LAST_IRON_F=.3, LAST_WALK_F=2, LAST_WALK_AGE=35;
function lastSeasonF(p){ const a=retArch(p), vk=clamp((retO(p)-LAST_O0)/LAST_OW,0,1), ok=clamp(LAST_OK-.1*(p.age-38),.5,LAST_OK); let f=a==='walk'?LAST_WALK_F*(1-.25*vk):1-ok*vk; /* the ability discount shrinks after 38 (40: .7, 42+: .5) so good 40-somethings still say goodbye now and then */ if(a==='iron')f*=LAST_IRON_F; if(retMileNear(p))f*=LAST_MILE_F; if(retReg(p,G.year-1))f*=LAST_REG_F; return f; } /* 지난 시즌 1군 주전(retReg, 09r)은 드물게만 은퇴를 예고한다 */
/* Archetype hints in the player's story (once, from 34): iron and walk speak about how they want to finish. No RNG */
function retArchHint(p){ if(p.archH||p.age<34)return; const a=retArch(p); if(a==='iron'&&p.age>=36){ p.archH=1; story(p,`${G.year} "몸이 허락하는 한 끝까지 뛰겠다" (${RET_ARCH_L.iron})`,'move'); } else if(a==='walk'){ p.archH=1; story(p,`${G.year} "박수 칠 때 떠나고 싶다" (${RET_ARCH_L.walk})`,'move'); } }
function lastSeasonDecl(){ const NW=!WORLD_BUILD; for(const p of Object.values(G.players)){ if((p.foreign&&!retForeignOK(p))||p.team==null||p.prospect||p.lastY!=null||(p.joinY>G.year))continue; if(NW)try{ retArchHint(p); }catch(e){}
    if(p.age<(NW&&retArch(p)==='walk'?LAST_WALK_AGE:LAST_AGE)||retireRule(p)||lastTen(p)<LAST_TEN)continue;
    const k=clamp(p.age-LAST_AGE,0,LAST_P.length-1),value=WORLD_BUILD?1:lastSeasonF(p); if(withRng(rngHash('lastY',G.year,p.id),()=>R())>=(WORLD_BUILD?LAST_P:LAST_PV)[k]*value)continue; p.lastY=G.year; withRng(rngHash('lastYMsg',G.year,p.id),()=>{
    try{ story(p,`${G.year} "올해가 마지막 시즌" 은퇴 예고`,'move'); }catch(e){}
    try{ news('리그',`${tshort(p.team)} ${p.name}(${p.age}세), "올해가 마지막 시즌"`,`${p.name}이(가) 구단에 이번 시즌을 끝으로 은퇴하겠다고 알렸습니다. 올해는 평소처럼 뛰고 시즌이 끝나면 유니폼을 벗습니다.`,p.team===G.user?1:0,{tid:p.team,ref:p.id}); }catch(e){}
    if(p.team===G.user&&!G.unemp&&!NW)try{ mail(p.name,'올해가 마지막 시즌입니다',`${p.name}(${posLabel(p)}, ${p.age}세)이(가) 단장실을 찾아와 이번 시즌을 끝으로 은퇴하겠다고 말했습니다.\n\n"마지막 해도 똑같이 준비하겠습니다. 끝까지 팀에 보탬이 되고 싶습니다."\n\n시즌은 평소처럼 뛰고, 시즌이 끝나면 은퇴합니다. 9월에 은퇴 투어를 열지 묻습니다.`,{kind:'선수',ref:p.id,face:p.id}); }catch(e){} }); } }
/* 노장의 은퇴 요청(11-20 사용자, 실제 사례: 김강민·박병호·오승환은 출전 감소·부상·기량 저하로 시즌 중·뒤 구단에 은퇴 의사를 전했다): 2군 장기 체류 노장이 은퇴를 고르는 경우(vetFarmPick)도 은퇴 유력으로 보고,
   우리 구단이면 9월 은퇴 면담(retTalk)으로 받아들일지·한 해 더 설득할지 고른다. AI는 같은 규칙으로 비시즌에 은퇴한다 */
const vetRetAsk=p=>vetFarmLong(p,G.year)&&vetFarmPick(p)==='ret';
function retireLikely(p){ if(!p||(p.foreign&&!retForeignOK(p))||p.team==null)return false; if(retPlanOn())return retPlanRetire(p); if(lastSeason(p))return true; if(retDelayOk(p))return false; return (p.foreign&&retForeignAge(p))||retireRule(p)||vetRetAsk(p); }
/* 선수단 표시 태그(커뮤니티 건의 11-11): 원클럽맨·FA 예정·은퇴 유력·포스팅 후보 */
function lifeTags(p){ const T=[]; if(!p||(p.foreign&&!retForeignOK(p)))return T; try{ const R=(p.hist||[]).filter(h=>h.src!=='import'&&h.lvl==='1군'&&!h.y2); const ys=new Set(R.map(h=>h.y)); if(p.team!=null&&ys.size>=10&&R.every(h=>h.t===p.team))T.push({l:'원클럽맨',c:'good',d:`한 구단에서만 1군 ${ys.size}시즌`}); }catch(e){}
  try{ if(!p.foreign&&p.team!=null&&!p.prospect&&faUpcoming(p).length)T.push({l:'FA 예정',c:'warn',d:'이번 시즌이 끝나면 FA 자격'}); }catch(e){}
  if(retireLikely(p))T.push((lastSeason(p)||retPlanOn())?{l:'은퇴 예고',c:'bad',d:retCanPers(p)&&p.team===G.user?'이번 시즌 뒤 은퇴 예정 · 소식함 결정에서 한 번 만류할 수 있습니다':'이번 시즌 뒤 은퇴 예정'}:{l:'은퇴 유력',c:'bad',d:'나이·능력으로 보아 이번 시즌 뒤 은퇴할 가능성이 큽니다'});
  else if(retPlanOn()&&retNoticed(p)&&p.retN.keep)T.push({l:'은퇴 보류',c:'warn',d:'은퇴를 예고했다가 구단의 만류로 한 해 더 뜁니다'});
  if(p.team!=null&&p.lastFA==null&&!p.ovsY&&(p.svc||0)>=6&&p.age<=32&&ovr(p)>=58)T.push({l:'포스팅 후보',c:'acc',d:'7년차·종합 상위권이면 해외 포스팅을 요청할 수 있습니다'});
  return T; }
/* 9월 1일: 이번 시즌 뒤 은퇴가 유력한 우리 선수 미리 알림. 오래 뛴 선수에게는 은퇴 투어를 제안한다 */
/* 은퇴 면담 설득 확률: 기분이 좋고 아직 쓸 만할수록, 나이가 적을수록 */
function retTalkP(p){ return clamp(.3+((p.mor??60)-60)/150+(ovr(p)>=48?.15:0)-(p.age>=39?.2:p.age>=37?.1:0),.08,.75); }
/* 은퇴 권유(카페 11-21 FC서울): 단장이 우리 구단 36세 이상 국내 선수에게 먼저 은퇴를 권한다. 받아들일지는 나이·능력·기분·야망으로 정한다(선수·해마다 고정 씨앗 난수, 주 난수 R() 호출 수 불변). 선수마다 한 해 한 번.
   받아들이면 기존 은퇴 경로를 탄다: 시즌 중이면 은퇴 예고(lastY: 시즌을 마치고 결산 때 은퇴, 은퇴 투어·은퇴식 질문 그대로), 결산 뒤~개막 전이면 바로 은퇴(통산 기록·명예의 전당 심사·OB 진로·은퇴식/코치 제안).
   KBO 관행: 은퇴하면 선수 계약이 끝나 남은 기간 연봉은 주지 않는다(선수단에서 빠짐). 우리 구단만의 선택이고 AI는 원래 은퇴 규칙을 따른다 */
const RET_SUG_AGE=36;
function retSugP(p){ initPers(p); return clamp(.25+(p.age-RET_SUG_AGE)*.07+(52-ovr(p))*.025-((p.mor??60)-60)/200-((p.pers.amb??12)-12)*.02,.05,.9); }
function retSugWhy(p){ if(!p||G.unemp||p.team!==G.user)return '우리 구단 선수에게만 권할 수 있습니다.'; if(p.foreign&&!retForeignOK(p))return '같은 구단에서 5시즌 이상 뛴 33세 이상 외국인 선수에게 은퇴를 권할 수 있습니다.'; if(p.prospect||p.joinY>G.year)return '아직 입단하지 않은 선수입니다.'; if(!p.foreign&&p.age<RET_SUG_AGE)return `${RET_SUG_AGE}세 이상 선수에게만 은퇴를 권할 수 있습니다.`; if(lastSeason(p))return `${p.name}은(는) 이미 이번 시즌을 끝으로 은퇴하기로 했습니다.`; if(p.retSugY===G.year)return `올해는 이미 ${p.name}에게 은퇴를 권했습니다. 내년에 다시 이야기할 수 있습니다.`; return ''; }
const retSugNow=()=>G.rolled===G.year||!!(G.cal&&G.day<G.cal.open); /* 결산 뒤 비시즌·개막 전: 바로 은퇴 */
function retireNowUser(p){ return withRng(rngHash('retSugDo',G.year,p.id),()=>{ const tid=p.team; try{ legendRetire(p); }catch(e){} let rec=null; try{ rec=retireRecord(p); }catch(e){} let ob=null; try{ ob=obFromPlayer(p,rec); }catch(e){} if(p.foreign)p.retY=G.year; for(const k in G.lineup)if(G.lineup[k]===p.id)delete G.lineup[k]; (G.retired=G.retired||[]).push({name:p.name,team:tid,age:p.age}); dropP(p.id); try{ if(ob)obRetireEvents([ob]); }catch(e){} return ob; }); }
function retSuggest(id){ const p=G.players[id], why=retSugWhy(p); if(why)return {ok:false,msg:why}; p.retSugY=G.year; const pr=retSugP(p), yes=withRng(rngHash('retSug',G.year,p.id),()=>R())<pr;
  if(!yes){ p.mor=clamp((p.mor??60)-8,0,100); try{ story(p,`${G.year} 구단의 은퇴 권유를 거절`,'move'); }catch(e){} return {ok:true,acc:false,msg:`${p.name}: "아직 더 뛸 수 있습니다." 은퇴 권유를 거절했습니다. 기분이 상했습니다.`}; }
  p.mor=clamp((p.mor??60)+3,0,100); const nm=p.name;
  if(retSugNow()){ try{ story(p,`${G.year} 구단과 면담 끝에 은퇴`,'move'); }catch(e){} try{ news('구단',`${tshort(G.user)} ${nm}, 현역 은퇴`,`${nm}(${p.age}세)이(가) 구단과 면담한 뒤 유니폼을 벗기로 했습니다. 남은 계약은 은퇴와 함께 끝납니다.`,1,{tid:G.user}); }catch(e){} retireNowUser(p); return {ok:true,acc:true,now:true,msg:`${nm}이(가) 은퇴 권유를 받아들여 은퇴했습니다. 남은 계약 연봉은 없습니다.`}; }
  p.lastY=G.year; try{ story(p,`${G.year} 구단과 면담 끝에 이번 시즌을 끝으로 은퇴 결정`,'move'); }catch(e){} try{ news('구단',`${tshort(G.user)} ${nm}, 올 시즌 끝으로 은퇴`,`${nm}(${p.age}세)이(가) 구단과 면담한 뒤 이번 시즌을 마지막으로 뛰기로 했습니다.`,1,{tid:G.user,ref:p.id}); }catch(e){}
  return {ok:true,acc:true,now:false,msg:`${nm}이(가) 은퇴 권유를 받아들였습니다. 이번 시즌을 마치고 은퇴합니다(남은 계약 연봉은 없습니다).`}; }
const retTalkTen=p=>new Set(twRowsBoth(p).map(x=>x[0]).filter(h=>h.src!=='import'&&h.lvl==='1군'&&h.t===G.user).map(h=>h.y)).size; /* both two-way sides (owner QC 12-18 #2) */
function retTalkNew(q){ const ten=retTalkTen, pr=retTalkP(q);
      evNew('retTalk',`${q.name}: "이번 시즌을 끝으로 은퇴하고 싶습니다"`,`${q.name}(${posLabel(q)}, ${q.age}세, 우리 구단 ${(()=>{ let n=ten(q); try{ const c=careerOf(q); if(!G.fd&&c.teams.size<=1)n=Math.max(n,q.svc||0); }catch(e){} return n; })()}시즌)이(가) 면담을 청해 이번 시즌을 끝으로 유니폼을 벗고 싶다고 말했습니다. 말려 볼 수도 있고, 뜻을 존중할 수도 있습니다. (말리면 마음을 바꿀 가능성 약 ${Math.round(pr*100)}% · 기분·능력·나이에 따라 다름)`,[{l:'한 해 더 뛰자고 말린다',fx:'마음을 바꾸면 이번 겨울 은퇴하지 않습니다. 실패하면 기분 하락'},{l:'뜻을 존중한다',fx:'선수 기분 상승. 시즌 뒤 은퇴하고, 은퇴식은 그때 다시 묻습니다'}],{def:1,exp:14,data:{pid:q.id},from:q.name,ref:q.id}); }
function retireNotice(){ if(G.unemp)return; const L=playersOf(G.user).filter(retireLikely); if(!L.length)return; mail('운영팀',`시즌 뒤 은퇴가 유력한 선수 ${L.length}명`,L.map(p=>`· ${p.name}(${posLabel(p)}, ${p.age}세, 연봉 ${money(p.sal)})`).join('\n')+'\n\n나이와 능력으로 보아 이번 시즌이 끝나면 유니폼을 벗을 가능성이 큽니다.',{kind:'선수'});
  const star=L.filter(p=>{ const ys=new Set((p.hist||[]).filter(h=>h.src!=='import'&&h.lvl==='1군'&&h.t===G.user).map(h=>h.y)); return ys.size>=8||p.fr; }).sort((a,b)=>(b.svc||0)-(a.svc||0))[0];
  { const ten=p=>new Set((p.hist||[]).filter(h=>h.src!=='import'&&h.lvl==='1군'&&h.t===G.user).map(h=>h.y)).size; /* 선수가 먼저 은퇴 의사를 밝힌다(사용자 11-11): 우리 구단 1군 3시즌 이상 뛴 선수, 많아야 3명 */
    for(const q of L.filter(p=>!retPlanOn()&&p.age<RET_CAP&&p.retDelay!==G.year&&!lastSeason(p)&&ten(p)>=3).sort((a,b)=>ten(b)-ten(a)).slice(0,3)){ if(q.retTalkY===G.year||(G.evs||[]).some(x=>x.k==='retTalk'&&!x.done&&x.data&&x.data.pid===q.id))continue; retTalkNew(q); } } /* 은퇴 면담 */
  if(star&&!(G.evlog||[]).some(x=>x.k==='retTour'&&x.y===G.year)){ const c=Math.round(150*ecoIdx()); evNew('retTour',`${star.name} 은퇴 투어를 열까요?`,`${star.name}(${star.age}세)이(가) 이번 시즌을 끝으로 은퇴를 고민하고 있습니다. 구단에서 오래 뛴 선수라 마지막 원정 경기마다 상대 구단과 함께 작별 행사를 여는 은퇴 투어를 제안합니다.`,[{l:'은퇴 투어',fx:`행사비 ${money(c)} · 팬 여론 호전 · 선수 기분 크게 상승`},{l:'시즌 뒤 은퇴식만',fx:'따로 행사를 열지 않습니다'}],{def:1,exp:10,data:{pid:star.id,c},from:'홍보팀'}); } }
