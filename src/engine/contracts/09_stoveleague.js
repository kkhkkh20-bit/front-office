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
function retArch(p){ if(!p||p.foreign||p.id==null)return ''; const x=seededRand('retArch:'+p.id)(); let a=0; for(const [k,w] of RET_ARCH){ a+=w; if(x<a)return k; } return ''; }
function retPlayedY(p){ if(!p.hist)return false; const f=y=>{ const a=seasonTotal(p,y,'1군')||{}; return p.isP?(a.outs||0)>=90:(a.pa||0)>=100; }; return f(G.year)||f(G.year-1); } /* this season, or last season before this one has games (Feb 1 notice, new-year free agents) */
function retMileNear(p){ if(!p||p.foreign||!p.hist)return null; let c; try{ c=careerOf(p); }catch(e){ return null; }
  for(const [k,l,goals,near,isP] of MILE_W){ if(!!p.isP!==isP)continue; const v=c[k]||0, g=goals.find(x=>x>v); if(v>0&&g!=null&&g-v<=near)return {k,t:`통산 ${g}${l}`,left:g-v}; }
  if(p.team!=null){ try{ const rule=retNoRule(), s=retNoStats(p,p.team); if(s.war<rule.war&&s.war>=rule.war-RET_NO_NEAR&&s.ys>=rule.seasons-2)return {k:'retNo',t:`${tshort(p.team)} 영구결번 기준(WAR ${rule.war})`,left:+(rule.war-s.war).toFixed(1)}; }catch(e){} }
  return null; }
function retKeepB(p,v,thr){ if(!retNewOn()||p.age>=RET_CAP)return 0; let b=retArch(p)==='iron'?RET_IRON_B:0; if(v+b>=thr)return b; if(p.age<RET_MILE_AGE&&v+b+RET_MILE_B>=thr&&retPlayedY(p)&&retMileNear(p))b+=RET_MILE_B; return b; }
const REN_UP=3.5, REN_DN=3.5; /* 'ren': winter at age a0 (33-35 by id hash) base +REN_UP (pot raised to fit), winters a0+2 and a0+3 base -REN_DN */
function retRenAge(p){ return 33+Math.floor(seededRand('retRen:'+p.id)()*3); }
function retRenAdj(p,age){ if(retArch(p)!=='ren')return 0; const a0=retRenAge(p); return age===a0?REN_UP:(age===a0+2||age===a0+3)?-REN_DN:0; }
function retireVetRule(p,o){ o=o??ovr(p); if(p.age>=RET_CAP)return true; if(p.age<RET_VET_AGE)return false; const v=retO(p,o), thr=p.age>=RET_AGE?retOldO(p.age):RET_VET_O; if(v>=thr)return false; return v+retKeepB(p,v,thr)<thr; } /* same line as before (40+: retOldO > RET_VET_O), plus retKeepB */ /* 나이·기량 은퇴(계약과 무관): FA 자격의 은퇴 예상도 같은 함수 */
/* KBO 비율 기준(11-20 구단주 결정, 2026 최고령 최형우 42세·40대 현역이 시즌마다 몇 명): 35~36세(RET_FREE_AGE~RET_VET_AGE-1)는 능력으로 강제 은퇴하지 않는다. 이 나이는 FA 미계약·무적 기간만으로 은퇴한다.
   베테랑 기준 40(RET_VET_O)은 37세부터(예전 35세부터), 계약 없는 약체 기준 34(RET_MID_O)는 32~34세에만. 우리·AI 같음 */
function retireRule(p,o){ o=o??ovr(p); return retireVetRule(p,o)||(p.age>=RET_MID_AGE&&p.age<RET_FREE_AGE&&o<RET_MID_O&&!p.faC); }
const retDelayOk=p=>p.retDelay===G.year&&p.age<RET_CAP; /* 은퇴 면담으로 한 해 더 뛰기로 한 선수(45세 전까지) */
/* 노장 2군 장기 체류(11-20 사용자): 35세 이상 국내 선수가 한 시즌을 거의 2군에서만 보내면(1군 100타석·30이닝 미만, 2군 100타석·30이닝 이상) 비시즌에 스스로 은퇴하거나 트레이드를 요청한다.
   은퇴 확률 35세 20%·36세 25%·37세 이상 35%(능력 45 이상은 은퇴하지 않고 트레이드 요청)(선수·해마다 고정 난수, 주 난수 R() 호출 수 불변). 은퇴하지 않으면 트레이드 요청: 우리 구단은 소식함 요청(트레이드 명단에 올리기), AI 구단은 트레이드 블록에 올린다(출전 불만과 같은 표시). 우리·AI 같은 규칙. 은퇴 면담으로 미룬 해는 빼고 */
const VET_FARM_AGE=35, VET_FARM_RET=[.2,.25,.35], VET_FARM_KEEP=45; /* 측정(시드 7, 8시즌): 35/45/55%면 35세 은퇴가 몰려(32세 이상 은퇴의 27%) 낮췄다. 능력 45 이상은 은퇴 대신 트레이드 요청(아직 1군에서 뛸 수 있다) */
function vetFarmLong(p,y){ if(!p||p.foreign||p.team==null||p.age<VET_FARM_AGE||!p.hist)return false; const a=seasonTotal(p,y,'1군')||{}, f=seasonTotal(p,y,'퓨처스')||{}, hurt=(p.injOut||0)>=60; /* 오래 다쳐 재활 중인 노장도 같다(박병호·오승환 사례) */ return p.isP?(a.outs||0)<90&&((f.outs||0)>=90||hurt):(a.pa||0)<100&&((f.pa||0)>=100||hurt); }
function vetFarmPick(p){ const k=Math.min(VET_FARM_RET.length-1,p.age-VET_FARM_AGE), x=withRng(rngHash('vetFarm',G.year,p.id),()=>R()); return x<VET_FARM_RET[k]&&!(p.r&&retO(p)>=VET_FARM_KEEP)?'ret':'treq'; }
function vetFarmTreq(p){ return withRng(rngHash('vetFarmMsg',G.year,p.id),()=>vetFarmTreq0(p)); } /* 알림·소식도 따로 된 난수(주 난수 흐름 불변) */
function vetFarmTreq0(p){ if(p.team===G.user&&!G.unemp){ if(p.listed||(p.treq&&!p.treq.done))return; p.treq={day:G.day}; mail(p.name,'트레이드 요청',`올해 거의 한 시즌을 2군에서 보냈습니다. 제 나이에 남은 시간이 많지 않습니다. 1군에서 뛸 수 있는 팀이 있으면 보내 주십시오. 내년에도 이대로라면 은퇴를 생각하겠습니다.`,{imp:true,ref:p.id,face:p.id,kind:'선수',acts:[{l:'트레이드 명단에 올리기',a:'listP',v:p.id},{l:'방출해 준다',a:'release',v:p.id},{l:'남아 달라고 설득',a:'keepP',v:p.id},{l:'선수 보기',a:'player',v:p.id}]}); return; } /* 방출하면 무적 선수로 다른 구단을 찾고, 아무도 데려가지 않으면 은퇴한다(freeYear) */
  if(hasNtc(p)||p.aiListed)return; p.aiListed=true; p.aiWhy='mood'; p.aiLd=G.day; try{ wire('구단 사정',`${tshort(p.team)} ${p.name}(${posLabel(p)}, ${p.age}세), 2군 생활 끝에 트레이드 요청`,{tid:p.team,ref:p.id}); }catch(e){} }
/* 은퇴 예고 시즌(11-20 사용자, 알림·소식도 따로 된 난수로 만들어 주 난수 흐름을 바꾸지 않는다, 실제 사례: 박용택 2020·이대호 2022·추신수 2024는 시즌 전에 "올해가 마지막"이라고 밝히고 시즌 뒤 은퇴했다).
   2월 1일, 37세 이상·1군 10시즌 이상 국내 선수 중 아직 은퇴 기준에 걸리지 않은 선수가 나이에 따라(37세 15%·38세 25%·39세 35%·40세 이상 50%) 이번 시즌이 마지막이라고 구단에 알린다.
   그 시즌은 평소처럼 뛰고 시즌 뒤 은퇴한다(은퇴 투어·은퇴식은 기존 장치). 선수·해마다 고정 난수(주 난수 R() 호출 수 불변). 우리·AI 같은 규칙 */
const LAST_AGE=37, LAST_TEN=10, LAST_P=[.15,.25,.35,.5]; /* Review 11-25 (D2): with 10+ 1군 seasons (every veteran of a long save; start-world careers reach it from 2031) these rates retired about a third of healthy 37-40 veterans a year, far above KBO (one or two farewell seasons a year, 박용택 41·이대호 40·추신수 42).
   In-season rates now LAST_PV (37 5%, 38 10%, 39 15%, 40+ 25%), same hashed draw per player and year. Old rates while the new-game world is built. */ const LAST_PV=[.05,.1,.15,.25];
const lastSeason=p=>!!p&&p.lastY===G.year;
function lastTen(p){ return new Set((p.hist||[]).filter(h=>h.lvl==='1군'&&!h.y2).map(h=>h.y)).size; }
/* fmkorea 11-25: farewell notice weighs ability through retO (mental/skill bonus): from retO LAST_O0 the rate falls to 1-LAST_OK at LAST_O0+LAST_OW (display ~70 keeps ~10% of the rate; old: 1-.75 from ovr 55 to 65),
   near a milestone x LAST_MILE_F, iron x LAST_IRON_F, walk from age 35 at LAST_WALK_F x the rate with ability barely counted. Same hashed draw per player and year. */
const LAST_O0=46, LAST_OW=8, LAST_OK=.9, LAST_MILE_F=.3, LAST_REG_F=.5, LAST_IRON_F=.3, LAST_WALK_F=2, LAST_WALK_AGE=35;
function lastSeasonF(p){ const a=retArch(p), vk=clamp((retO(p)-LAST_O0)/LAST_OW,0,1), ok=clamp(LAST_OK-.1*(p.age-38),.5,LAST_OK); let f=a==='walk'?LAST_WALK_F*(1-.25*vk):1-ok*vk; /* the ability discount shrinks after 38 (40: .7, 42+: .5) so good 40-somethings still say goodbye now and then */ if(a==='iron')f*=LAST_IRON_F; if(retMileNear(p))f*=LAST_MILE_F; if(retReg(p,G.year-1))f*=LAST_REG_F; return f; } /* 지난 시즌 1군 주전(retReg, 09r)은 드물게만 은퇴를 예고한다 */
/* Archetype hints in the player's story (once, from 34): iron and walk speak about how they want to finish. No RNG */
function retArchHint(p){ if(p.archH||p.age<34)return; const a=retArch(p); if(a==='iron'&&p.age>=36){ p.archH=1; story(p,`${G.year} "몸이 허락하는 한 끝까지 뛰겠다" (${RET_ARCH_L.iron})`,'move'); } else if(a==='walk'){ p.archH=1; story(p,`${G.year} "박수 칠 때 떠나고 싶다" (${RET_ARCH_L.walk})`,'move'); } }
function lastSeasonDecl(){ const NW=!WORLD_BUILD; for(const p of Object.values(G.players)){ if(p.foreign||p.team==null||p.prospect||p.lastY!=null||(p.joinY>G.year))continue; if(NW)try{ retArchHint(p); }catch(e){}
    if(p.age<(NW&&retArch(p)==='walk'?LAST_WALK_AGE:LAST_AGE)||retireRule(p)||lastTen(p)<LAST_TEN)continue;
    const k=clamp(p.age-LAST_AGE,0,LAST_P.length-1),value=WORLD_BUILD?1:lastSeasonF(p); if(withRng(rngHash('lastY',G.year,p.id),()=>R())>=(WORLD_BUILD?LAST_P:LAST_PV)[k]*value)continue; p.lastY=G.year; withRng(rngHash('lastYMsg',G.year,p.id),()=>{
    try{ story(p,`${G.year} "올해가 마지막 시즌" 은퇴 예고`,'move'); }catch(e){}
    try{ news('리그',`${tshort(p.team)} ${p.name}(${p.age}세), "올해가 마지막 시즌"`,`${p.name}이(가) 구단에 이번 시즌을 끝으로 은퇴하겠다고 알렸습니다. 올해는 평소처럼 뛰고 시즌이 끝나면 유니폼을 벗습니다.`,p.team===G.user?1:0,{tid:p.team,ref:p.id}); }catch(e){}
    if(p.team===G.user&&!G.unemp&&!NW)try{ mail(p.name,'올해가 마지막 시즌입니다',`${p.name}(${posLabel(p)}, ${p.age}세)이(가) 단장실을 찾아와 이번 시즌을 끝으로 은퇴하겠다고 말했습니다.\n\n"마지막 해도 똑같이 준비하겠습니다. 끝까지 팀에 보탬이 되고 싶습니다."\n\n시즌은 평소처럼 뛰고, 시즌이 끝나면 은퇴합니다. 9월에 은퇴 투어를 열지 묻습니다.`,{kind:'선수',ref:p.id,face:p.id}); }catch(e){} }); } }
/* 노장의 은퇴 요청(11-20 사용자, 실제 사례: 김강민·박병호·오승환은 출전 감소·부상·기량 저하로 시즌 중·뒤 구단에 은퇴 의사를 전했다): 2군 장기 체류 노장이 은퇴를 고르는 경우(vetFarmPick)도 은퇴 유력으로 보고,
   우리 구단이면 9월 은퇴 면담(retTalk)으로 받아들일지·한 해 더 설득할지 고른다. AI는 같은 규칙으로 비시즌에 은퇴한다 */
const vetRetAsk=p=>vetFarmLong(p,G.year)&&vetFarmPick(p)==='ret';
function retireLikely(p){ if(!p||p.foreign||p.team==null)return false; if(retPlanOn())return retPlanRetire(p); if(lastSeason(p))return true; if(retDelayOk(p))return false; return retireRule(p)||vetRetAsk(p); }
/* 선수단 표시 태그(커뮤니티 건의 11-11): 원클럽맨·FA 예정·은퇴 유력·포스팅 후보 */
function lifeTags(p){ const T=[]; if(!p||p.foreign)return T; try{ const R=(p.hist||[]).filter(h=>h.lvl==='1군'&&!h.y2); const ys=new Set(R.map(h=>h.y)); if(p.team!=null&&ys.size>=10&&R.every(h=>h.t===p.team))T.push({l:'원클럽맨',c:'good',d:`한 구단에서만 1군 ${ys.size}시즌`}); }catch(e){}
  try{ if(p.team!=null&&!p.prospect&&faUpcoming(p).length)T.push({l:'FA 예정',c:'warn',d:'이번 시즌이 끝나면 FA 자격'}); }catch(e){}
  if(retireLikely(p))T.push(retPlanOn()?{l:'은퇴 예고',c:'bad',d:retCanPers(p)&&p.team===G.user?'이번 시즌 뒤 은퇴 예정 · 소식함 결정에서 한 번 만류할 수 있습니다':'이번 시즌 뒤 은퇴 예정'}:{l:'은퇴 유력',c:'bad',d:'나이·능력으로 보아 이번 시즌 뒤 은퇴할 가능성이 큽니다'});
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
function retSugWhy(p){ if(!p||G.unemp||p.team!==G.user)return '우리 구단 선수에게만 권할 수 있습니다.'; if(p.foreign)return '외국인 선수는 재계약하지 않는 방식으로 정리합니다.'; if(p.prospect||p.joinY>G.year)return '아직 입단하지 않은 선수입니다.'; if(p.age<RET_SUG_AGE)return `${RET_SUG_AGE}세 이상 선수에게만 은퇴를 권할 수 있습니다.`; if(lastSeason(p))return `${p.name}은(는) 이미 이번 시즌을 끝으로 은퇴하기로 했습니다.`; if(p.retSugY===G.year)return `올해는 이미 ${p.name}에게 은퇴를 권했습니다. 내년에 다시 이야기할 수 있습니다.`; return ''; }
const retSugNow=()=>G.rolled===G.year||!!(G.cal&&G.day<G.cal.open); /* 결산 뒤 비시즌·개막 전: 바로 은퇴 */
function retireNowUser(p){ return withRng(rngHash('retSugDo',G.year,p.id),()=>{ const tid=p.team; try{ legendRetire(p); }catch(e){} let rec=null; try{ rec=retireRecord(p); }catch(e){} let ob=null; try{ ob=obFromPlayer(p,rec); }catch(e){} for(const k in G.lineup)if(G.lineup[k]===p.id)delete G.lineup[k]; (G.retired=G.retired||[]).push({name:p.name,team:tid,age:p.age}); dropP(p.id); try{ if(ob)obRetireEvents([ob]); }catch(e){} return ob; }); }
function retSuggest(id){ const p=G.players[id], why=retSugWhy(p); if(why)return {ok:false,msg:why}; p.retSugY=G.year; const pr=retSugP(p), yes=withRng(rngHash('retSug',G.year,p.id),()=>R())<pr;
  if(!yes){ p.mor=clamp((p.mor??60)-8,0,100); try{ story(p,`${G.year} 구단의 은퇴 권유를 거절`,'move'); }catch(e){} return {ok:true,acc:false,msg:`${p.name}: "아직 더 뛸 수 있습니다." 은퇴 권유를 거절했습니다. 기분이 상했습니다.`}; }
  p.mor=clamp((p.mor??60)+3,0,100); const nm=p.name;
  if(retSugNow()){ try{ story(p,`${G.year} 구단과 면담 끝에 은퇴`,'move'); }catch(e){} try{ news('구단',`${tshort(G.user)} ${nm}, 현역 은퇴`,`${nm}(${p.age}세)이(가) 구단과 면담한 뒤 유니폼을 벗기로 했습니다. 남은 계약은 은퇴와 함께 끝납니다.`,1,{tid:G.user}); }catch(e){} retireNowUser(p); return {ok:true,acc:true,now:true,msg:`${nm}이(가) 은퇴 권유를 받아들여 은퇴했습니다. 남은 계약 연봉은 없습니다.`}; }
  p.lastY=G.year; try{ story(p,`${G.year} 구단과 면담 끝에 이번 시즌을 끝으로 은퇴 결정`,'move'); }catch(e){} try{ news('구단',`${tshort(G.user)} ${nm}, 올 시즌 끝으로 은퇴`,`${nm}(${p.age}세)이(가) 구단과 면담한 뒤 이번 시즌을 마지막으로 뛰기로 했습니다.`,1,{tid:G.user,ref:p.id}); }catch(e){}
  return {ok:true,acc:true,now:false,msg:`${nm}이(가) 은퇴 권유를 받아들였습니다. 이번 시즌을 마치고 은퇴합니다(남은 계약 연봉은 없습니다).`}; }
const retTalkTen=p=>new Set((p.hist||[]).filter(h=>h.lvl==='1군'&&h.t===G.user).map(h=>h.y)).size;
function retTalkNew(q){ const ten=retTalkTen, pr=retTalkP(q);
      evNew('retTalk',`${q.name}: "이번 시즌을 끝으로 은퇴하고 싶습니다"`,`${q.name}(${posLabel(q)}, ${q.age}세, 우리 구단 ${(()=>{ let n=ten(q); try{ const c=careerOf(q); if(!G.fd&&c.teams.size<=1)n=Math.max(n,q.svc||0); }catch(e){} return n; })()}시즌)이(가) 면담을 청해 이번 시즌을 끝으로 유니폼을 벗고 싶다고 말했습니다. 말려 볼 수도 있고, 뜻을 존중할 수도 있습니다. (말리면 마음을 바꿀 가능성 약 ${Math.round(pr*100)}% · 기분·능력·나이에 따라 다름)`,[{l:'한 해 더 뛰자고 말린다',fx:'마음을 바꾸면 이번 겨울 은퇴하지 않습니다. 실패하면 기분 하락'},{l:'뜻을 존중한다',fx:'선수 기분 상승. 시즌 뒤 은퇴하고, 은퇴식은 그때 다시 묻습니다'}],{def:1,exp:14,data:{pid:q.id},from:q.name,ref:q.id}); }
function retireNotice(){ if(G.unemp)return; const L=playersOf(G.user).filter(retireLikely); if(!L.length)return; mail('운영팀',`시즌 뒤 은퇴가 유력한 선수 ${L.length}명`,L.map(p=>`· ${p.name}(${posLabel(p)}, ${p.age}세, 연봉 ${money(p.sal)})`).join('\n')+'\n\n나이와 능력으로 보아 이번 시즌이 끝나면 유니폼을 벗을 가능성이 큽니다.',{kind:'선수'});
  const star=L.filter(p=>{ const ys=new Set((p.hist||[]).filter(h=>h.lvl==='1군'&&h.t===G.user).map(h=>h.y)); return ys.size>=8||p.fr; }).sort((a,b)=>(b.svc||0)-(a.svc||0))[0];
  { const ten=p=>new Set((p.hist||[]).filter(h=>h.lvl==='1군'&&h.t===G.user).map(h=>h.y)).size; /* 선수가 먼저 은퇴 의사를 밝힌다(사용자 11-11): 우리 구단 1군 3시즌 이상 뛴 선수, 많아야 3명 */
    for(const q of L.filter(p=>!retPlanOn()&&p.age<RET_CAP&&p.retDelay!==G.year&&!lastSeason(p)&&ten(p)>=3).sort((a,b)=>ten(b)-ten(a)).slice(0,3)){ if(q.retTalkY===G.year||(G.evs||[]).some(x=>x.k==='retTalk'&&!x.done&&x.data&&x.data.pid===q.id))continue; retTalkNew(q); } } /* 은퇴 면담 */
  if(star&&!(G.evlog||[]).some(x=>x.k==='retTour'&&x.y===G.year)){ const c=Math.round(150*ecoIdx()); evNew('retTour',`${star.name} 은퇴 투어를 열까요?`,`${star.name}(${star.age}세)이(가) 이번 시즌을 끝으로 은퇴를 고민하고 있습니다. 구단에서 오래 뛴 선수라 마지막 원정 경기마다 상대 구단과 함께 작별 행사를 여는 은퇴 투어를 제안합니다.`,[{l:'은퇴 투어',fx:`행사비 ${money(c)} · 팬 여론 호전 · 선수 기분 크게 상승`},{l:'시즌 뒤 은퇴식만',fx:'따로 행사를 열지 않습니다'}],{def:1,exp:10,data:{pid:star.id,c},from:'홍보팀'}); } }
function offseason(){ try{ if(G.startY&&G.year>=G.startY+2&&!G.fdRev&&!G.unemp)fdReview(); }catch(e){} for(const t of G.teams){ if(t.id!==ME()&&t.cash<-5000)try{ aiPlanSet(t,'tight','빚 누적'); }catch(e){ t.mode='rebuild'; } }
  const retired=[], declared=[], obs=[];
  for(const p of Object.values(G.players)){
    /* 외국인 선수도 나이가 들면 은퇴한다(40세, 또는 37세 이상에 기량이 떨어지면) */
    if(p.foreign&&p.team!=null&&(p.age>=40||(p.age>=37&&ovr(p)<52))){ retired.push({name:p.name,team:p.team,age:p.age}); try{ story(p,`${p.age}세로 은퇴`,'move'); }catch(e){} try{ retireRecord(p); }catch(e){} /* 국내 선수와 같이 은퇴 기록·명예의 전당 심사(검수 11-09zp) */ for(const k in G.lineup)if(G.lineup[k]===p.id)delete G.lineup[k]; p.team=null; p.fleft=true; p.retY=G.year; continue; }
    if(p.team==null||p.foreign||p.joinY>G.year)continue;
    const o=ovr(p);
    const vf=lastSeason(p)?'ret':!retDelayOk(p)&&!retireRule(p,o)&&vetFarmLong(p,G.year)?vetFarmPick(p):null; /* 은퇴 예고 선수는 시즌 뒤 은퇴 */
    const PN=retPlanOn(), out=PN?retPlanRetire(p):((retireRule(p,o)&&!retDelayOk(p))||vf==='ret'); /* 은퇴 예고 제도(09r): 예고하고 만류되지 않은 선수와 나이 한계만 은퇴. 예고 없는 2군 장기 체류 노장은 은퇴하지 않고 트레이드를 요청한다 */
    const vfa=PN?(out?(retNoticed(p)&&p.retN.k==='farm'?'ret':null):(vf==='treq'||vf==='ret')?'treq':null):vf;
    if(vfa==='treq')vetFarmTreq(p); /* 노장 2군 장기 체류 */
    if(out){ /* 은퇴 면담으로 한 해 더 뛰기로 한 선수는 올해 은퇴하지 않는다(45세 전까지) */ if(vfa==='ret'&&!lastSeason(p)&&!retireRule(p,o))withRng(rngHash('vetFarmMsg',G.year,p.id),()=>{ try{ story(p,`${G.year} 출전 기회가 줄어 스스로 은퇴`,'move'); }catch(e){} }); try{ legendRetire(p); }catch(e){} retired.push({name:p.name,team:p.team,age:p.age}); const rec=retireRecord(p); try{ obs.push(obFromPlayer(p,rec)); }catch(e){} for(const k in G.lineup)if(G.lineup[k]===p.id)delete G.lineup[k]; dropP(p.id); }
  }
  const all=Object.values(G.players).filter(p=>p.team!=null&&!(p.joinY>G.year));
  /* FA 등록일수(실제는 시즌 145일 이상 1군 등록): 게임에서는 1군에서 시즌 대부분을 보낸 해를 인정(야수 85경기·260타석, 투수 40경기·90이닝·선발 16경기 중 하나). 팀당 한 해 16명 안팎이 채운다 */
  all.forEach(p=>{ svcCredit(p); delete p.extTried; delete p.extOk; delete p.extNg;});
  for(const p of Object.values(G.players))if(isFree(p)&&regN(p)>0)svcCredit(p); /* 시즌 중 방출돼 무적으로 넘어가도 그해 등록일수는 FA 연차에 든다(KBO 등록일수 기준, 검수 11-09zz) */
  for(const p of all){ if(p.foreign)continue; p.salH=(p.salH||[]).filter(x=>x.y!==G.year); p.salH.push({y:G.year,s:p.sal}); if(p.salH.length>4)p.salH.shift(); }
  try{ aiExtensions(all); }catch(e){}
  /* FA 등급은 선언 전 소속과 계약 상태로 고정한다. 다년계약의 마지막 해 여부는 연차를 줄이기 전 gradeYrs로 보아 시즌 중 예상과 맞춘다. */
  const gSnap=new Map(all.map(q=>{ if(q.extNext)return [q.id,{team:q.team,faC:true,ext:true,yrs:q.extNext.years,gradeYrs:q.extNext.years}]; if(milOn(q,faAssessDay()))return [q.id,{team:q.team,faC:q.faC,ext:q.ext,yrs:q.yrs,gradeYrs:q.yrs}]; const ox=ctOn(q)&&q.cOpt&&!q.cOpt.used&&(q.yrs||0)===1&&(q.cOpt.dec??cOptAI(q)), oo=ctOn(q)&&q.pOut&&!q.pOut.used&&q.pOut.y<=G.year&&(q.yrs||0)>1&&pOutDecide(q); /* 구단 옵션 실행·옵트아웃 결과를 순위에 먼저 반영(검수 11-09zzb) */ const end=q.faC&&(((q.yrs||0)<=1&&!ox)||oo); return [q.id,{team:q.team,faC:q.faC&&!end,ext:q.ext&&!end,gradeYrs:q.yrs,yrs:q.faC?Math.max(0,(q.yrs||0)-1+(ox?q.cOpt.y:0)):q.yrs}]; }));
  const declCtx=faDeclPrep(all); const pool=[];
  for(const p of all){
    if(p.foreign)continue;
    if(p.extNext){ extNextApply(p,G.year+1); continue; } /* 군 복무 중이어도 합의한 다음 시즌 다년계약은 이때 시작한다(제보 11-16: 상무 복무로 건너뛰어 옛 계약 마지막 해·옛 연봉이 남고 FA 예정으로 보였다). 계약 연차는 그다음 해부터 복무 동안 멈춘다 */
    if(milOn(p,faAssessDay())){ if(p.faC&&(p.yrs||0)>0)ctMilPause(p); continue; } /* 군 복무 중(군보류)은 계약 기간·FA 자격이 멈춘다: 복무 중 FA 신청·이적 불가(플레이 테스트 11-13: 상무 복무 중 FA 이적) */
    let ctEnd0=false; /* FA 계약이 그냥 끝난 선수(옵트아웃·구단 옵션 포기 아님) */
    if(p.faC){
      if(ctOn(p)&&p.pOut&&!p.pOut.used&&p.pOut.y<=G.year&&(p.yrs||0)>1){ p.pOut.used=true; if(pOutDecide(p)){ p.yrs=1; p.ctFree=G.year; story(p,'옵트아웃: 남은 계약을 포기하고 FA 시장으로','move'); if(p.team===ME())mail('운영팀',`${p.name} 옵트아웃`,`${p.name}이(가) 계약의 옵트아웃 조항을 써서 남은 계약을 포기하고 FA 시장에 나갑니다. 우리 구단도 FA 협상으로 다시 잡을 수 있습니다.`,{kind:'연봉',ref:p.id}); } else story(p,'옵트아웃 하지 않고 계약 유지','move'); }
      if((p.yrs||0)===1&&ctOn(p)&&p.cOpt&&!p.cOpt.used&&p.ctFree!==G.year){ p.cOpt.used=true; const ex=p.cOpt.dec??cOptAI(p); /* 단장이 확정한 결정은 이직·사임 뒤 후임도 따른다(검수 11-09zzb) */ if(ex){ p.yrs+=p.cOpt.y; p.cyrs=(p.cyrs||0)+p.cOpt.y; p.sal=p.cOpt.a; p.cOptAdd={y:p.cOpt.y,a:p.cOpt.a}; story(p,`구단 연장 옵션 실행(${p.cOpt.y}년 연 ${money(p.cOpt.a)})`,'move'); } else { p.ctFree=G.year; story(p,(p.svc||0)>=faSvc(p)?'구단 연장 옵션 포기 → FA':'구단 연장 옵션 포기 → 보류 선수(연봉 협상)','move'); } }
      p.yrs--; if(p.yrs>0)continue; if(!p.ext){ ctEnd0=p.ctFree!==G.year; p.ctFree=G.year; } /* FA 계약 만료는 재계약 협상으로: 짧은 FA 계약도 재자격 대기·신청 포기로 연봉조정에 묶이지 않는다. 비FA 다년계약은 기존 자격 기준. */ p.faC=false; p.ext=false; p.ctEnd=G.year; /* 첫 연봉은 시장가로 다시(salReset) */ delete p.cyrs; delete p.ntc; /* 보장 계약이 끝나면 거부권도 끝(검수 11-09s) */ }
    const elig=p.svc>=faSvc(p)&&(p.lastFA==null||G.year-p.lastFA>=4||p.ctFree===G.year||p.faHold!=null); /* faHold: FA 계약이 끝났지만 신청하지 않은 선수는 자격이 다음 해로 이어진다(구단주 11-27) */ /* KBO는 FA 나이 제한이 없다(신청 여부는 아래 선수 판단). 옵트아웃·구단 옵션 포기로 나온 선수는 재자격 기간과 상관없이 FA */
    /* 자격이 있어도 신청은 선수 몫: 시장 가치가 낮거나 나이가 많으면 신청하지 않고 남는다 */
    const dp=faDeclP(p,declCtx);
    /* 구단주 11-27 신청 포기: 계약이 끝난 1군 언저리 선수·지난해 신청하지 않고 자격을 이어 온 선수는 씨앗 난수로 정한다(본게임 R() 수는 그대로) */
    const hs=elig&&!WORLD_BUILD&&(p.faHold!=null||ctEnd0&&p.ctFree===G.year);
    if(hs?withRng(rngHash('faFringe',G.year,p.id),()=>R())>=(p.faHold!=null?dp:faCtEndP(p)):elig&&p.ctFree!==G.year&&p.faHold==null&&R()>=dp){ p.faSkip=G.year; if(hs)p.faHold=G.year; if(p.team===ME()){ const w=faSkipWhy(p,declCtx); (G._faSkip=G._faSkip||[]).push(p.name+(w.length?`(${w.join(', ')})`:'')); } continue; }
    if(elig){ delete p.faSkip; delete p.faHold; const grade=faGradeOf(p,all,gSnap);
      p.faFrom=p.team; p.faGrade=grade; p.faPrevSal=faCompBase(p); delete p.salCompCap; /* 보상 기준 연봉: 요구액을 넘긴 인상분은 빼고 */ faMktFix(G.year); termsClear(p); /* 끝난 계약의 계약금 상한 반영·옵션은 FA가 되면 정리(AI FA도 계약금이 생겼다) */ p.team=null; pool.push(p.id); try{ scoutDeparture(p,p.faFrom,null); }catch(e){} /* FA가 된 우리 선수: 방출·트레이드처럼 떠날 때 구단 평가를 보관(카페 11-21 뚜땅: 2군 출신 FA가 '-'·'?') */
      for(const k in G.lineup)if(G.lineup[k]===p.id)delete G.lineup[k];
      if(p.faFrom===ME())declared.push(p.id); }
  }
  try{ ovsFA(pool); }catch(e){}
  G.fa={pool,offers:{},ai:{},open:false,openDay:KD(11,6),closed:false,results:[],cap:pool.length<=20?2:3,outN:{},y0:G.year}; try{ faRzInit(); }catch(e){} /* owner 11-26 raise market (42c), off in buildWorld */ try{ agSeasonTick(); }catch(e){ console.error(e); } /* 에이전트: 은퇴·새 대리인·고객 얻고 잃기·정원(42_agents) */ try{ aiPlanOff(); }catch(e){} /* 시즌 결과를 보고 운영 전략을 다시 정한 뒤 FA 시장을 연다 */ try{ allInPick(); }catch(e){}
  if(G._faSkip&&G._faSkip.length){ note('FA',`FA 자격을 얻었지만 신청하지 않은 우리 선수: ${G._faSkip.join(', ')}. 구단 보류 선수로 남아 연봉 협상을 하고(방출도 가능), 내년에도 자격은 유지됩니다.`); if(!WORLD_BUILD)G.fa.skipMine=G._faSkip.map(x=>x.replace(/\(.*$/,'')); } G._faSkip=null;
  if(!WORLD_BUILD)G.fa.skipN=all.filter(q=>q.faSkip===G.year&&q.team!=null).length; /* 자격을 얻고도 신청하지 않은 선수 수(공시 때 알림) */
  G.retired=retired; G.rolled=G.year; try{ obRetireEvents(obs); }catch(e){} try{ ovlSeasonEnd(); }catch(e){} /* 해외 리그 시즌 마감(35a_ovs_league) */ try{ abroadYear(); }catch(e){} try{ wpsSeasonEnd(); }catch(e){} /* 세계 주목 선수 시즌 마감(세계척도 P2, 씨앗 난수) */ try{ ovlChampWire(); }catch(e){} try{ fOverseas(); }catch(e){} try{ postingSeason(); }catch(e){}
  try{ leaveSweep(); }catch(e){} /* 은퇴·FA·해외 진출로 떠난 선수에게 남은 출전 약속·매물 표시를 바로 정리(다음 날 처리 첫머리를 기다리지 않게) */
  /* 요구액은 FA 명단·해외 진출이 다 정리된 뒤에 한 번에 매긴다: 하나씩 매기면 먼저 나온 FA가 아직 원소속 구단 주전으로 남아 뒤 FA의 수요·시장가가 처리 순서에 따라 달라진다 */
  _mkD.k=null; _mkP.k=null; for(const id of G.fa.pool){ const p=G.players[id]; if(p&&p.team==null){ p.ask=faAsk(p); p.ask0=p.ask.annual; } } G.fa.askV=2;
  const mine=retired.filter(r=>r.team===ME()), un=!!G.unemp; /* 야인에게는 '우리' 숫자를 말하지 않는다 */
  stop('스토브리그',`스토브리그가 시작되었습니다. 은퇴 ${retired.length}명${un?'':`(우리 ${mine.length}명)`}, FA 자격 ${pool.length}명${un?'':`(우리 ${declared.length}명)`}. 11월 2일 FA 공시, 6일부터 협상, 12월 1일 연봉 협상이 시작됩니다.`);
}
function faAnnounce(){ if(!G.fa)return; G.fa.open=true; G.fa.annDay=G.day; if(G.day>=G.fa.openDay)G.fa.openDay=G.day+1; /* 결산이 늦어 공시가 협상 시작일을 넘기면 다음 날부터: 우선 제안 기한·개장일 보고가 사라지지 않게(검수 11-08) */ try{ agYear(); agPitch(); }catch(e){} const mine=G.fa.pool.filter(id=>G.players[id]&&G.players[id].faFrom===ME()).length;
  const sk=G.fa.skipN?` 자격을 얻고도 신청하지 않은 선수 ${G.fa.skipN}명은 원소속 구단에 남습니다.`:'', skm=!G.unemp&&(G.fa.skipMine||[]).length?` 우리 구단 ${G.fa.skipMine.join(', ')}은(는) FA 자격을 얻었지만 신청하지 않았습니다.`:'';
  stop('FA',`FA 승인 선수 ${G.fa.pool.length}명이 공시되었습니다.${G.unemp?'':` 우리 구단 ${mine}명.`}${sk}${skm} 다른 구단 FA는 구단마다 ${faCapN()}명까지 영입할 수 있습니다(${ASSOC.s} 규약 제173조). ${dmd(G.fa.openDay)}부터 모든 구단과 협상합니다. 영입·계약 → FA 시장에서 조건을 제시하세요.`); }
/* FA 등록일수(실제는 시즌 145일 이상 1군 등록): 게임에서는 1군에서 시즌 대부분을 보낸 해를 인정(야수 85경기·260타석, 투수 40경기·90이닝·선발 16경기 중 하나). 팀당 한 해 16명 안팎이 채운다 */
/* KBO 1군 등록일수: 정규시즌 동안 매일 센다. 1군 등록 중이면 1일, 등록 중 다쳐 빠졌으면 부상자 명단으로 시즌 30일까지, 국가대표 차출 기간도 등록으로 인정.
   고액 연봉(3억 원 이상) 선수가 다치지 않았는데 1군에 없으면 하루 연봉의 1/600을 감액한다(타자는 개막부터, 투수는 개막 7경기 뒤부터). */
/* 등록일 하루: 구단별 기록이 없던 옛 저장은 그때까지의 합계를 n0으로 남긴다(검수 11-09ze: 이적 한 번에 51일→0일) */
function regAdd(R,tid){ if(!R.tm){ if(R.n)R.n0=R.n; R.tm={}; } R.n++; R.tm[tid]=(R.tm[tid]||0)+1; }
function regDaily(){ const c=G.cal; if(!c||G.day<c.open||G.day>c.end)return; if(G.day===c.open)G.regTrk=G.year; if(G.regTrk!==G.year||!entryOn())return; G.sea.cut=G.sea.cut||{};
  for(const p of Object.values(G.players)){ if(p.team==null||p.prospect||p.joinY>G.year)continue; const R=p.regD&&p.regD.y===G.year?p.regD:(p.regD={y:G.year,n:0,il:0});
    const nt=p.ntAway>G.day&&p.ntFrom<=G.day; if(milServing(p))continue; /* 복무 중이면 1군 표시가 남아 있어도 등록일 없음(검수 11-07) */ if(p.e1){ regAdd(R,p.team); p.e1L=G.day; p.e1T=p.team; continue; } if(p.ys)continue; /* 육성선수(정식 등록 전)·입대한 선수는 대표 차출·재활 인정 없음 */ if(nt){ regAdd(R,p.team); continue; }
    if(p.injOut>0){ const active=injEpisode(p), credited=(p.injHist||[]).some(h=>!h.farm&&(h.t??p.team)===p.team&&(h.bk==null||h.bk>G.day)&&(h.ret!=null?h.ret>G.day:h===active||h.d+(h.days||0)>G.day)&&p.e1L!=null&&p.e1L>=h.d-1&&(p.e1T??p.team)===p.team); if(credited&&R.il<30){ /* 실제 1군 부상의 열린 재활 기간만 인정한다. 더 짧은 2군 겹진단이 기존 인정을 지우거나 연장하지 않는다(검수 11-18 #453). */ regAdd(R,p.team); R.il++; } continue; }
    if(!p.foreign&&p.sal>=300&&!milServing(p)&&!p.ys&&(!p.isP||G.day>=c.open+8)){ G.sea.cut[p.team]=(G.sea.cut[p.team]||0)+p.sal/600; R.cut=(R.cut||0)+1; } } }
/* 그 구단 소속으로 쌓은 등록일수(2차 드래프트 의무 등록) */
function regNT(p,tid){ const R=p.regD&&p.regD.y===G.year?p.regD:null; return R?(R.tm?(R.tm[tid]||0):(p.team===tid&&!(p.tLog||[]).some(x=>x.y===G.year&&G.cal&&x.d>=G.cal.open&&x.d<=G.cal.end)?R.n:0)):0; } /* 구단별 기록이 없는 옛 저장: 그 정규시즌 중 이적이 없을 때만 전부 그 구단 몫(검수 11-07) */
function regN(p){ return p.regD&&p.regD.y===G.year?p.regD.n:0; }
/* 1시즌 인정: 등록 145일 이상. 모자란 해의 등록일수는 쌓아 두었다가 합쳐서 145일이 되면 1시즌(KBO). 등록일수를 세지 못한 해(예전 저장)는 예전 기준(출전량)으로 본다 */
function svcCredit(p){ if(p.foreign){ p.svc++; return; } if(G.regTrk===G.year){ const n=regN(p); if(n>=145){ p.svc++; return; } p.svcD=(p.svcD||0)+n; if(p.svcD>=145){ p.svcD-=145; p.svc++; } return; } if(faSvcOk(p))p.svc++; }
function faSvcOk(p){ if(G.regTrk===G.year){ const n=regN(p); return n>=145||((p.svcD||0)+n>=145); } const h=seasonTotal(p,G.year,'1군'); if(!h)return false; return p.isP?((h.g||0)>=40||(h.outs||0)>=270||(h.gs||0)>=16):((h.g||0)>=85||(h.pa||0)>=260); }
/* 자격이 있어도 신청은 선수 몫: 시장 가치가 낮거나 나이가 많으면 신청하지 않고 남는다(애매한 선수는 시장에 나가 봐야 헐값 1년이라 대부분 신청하지 않는다) */
/* 불러오기 수리(구단주 11-19 수요·공급 시장가): 열린 FA 시장의 요구액을 새 시장가로 한 번 다시 매긴다(난수 없음, 두 번 불러도 같다). 그 겨울 분위기는 이미 정해져 있다 */
function faAskMigrate(){ const F=G.fa; if(!F||F.closed||F.askV===2||!Array.isArray(F.pool))return 0; G.faMkt=G.faMkt||{}; if(F.y0!=null&&G.faMkt[F.y0]==null){ F.askV=2; return 0; } /* 분위기가 아직 없으면(공시 전) 공시 때 새 식으로 매긴다 */
  _mkD.k=null; _mkP.k=null; _mkS.k=null; let n=0; for(const id of F.pool){ const p=G.players[id]; if(!p||p.team!=null||!p.ask)continue; const a=faAsk(p).annual; p.ask={...p.ask,annual:a}; p.ask0=a; n++; } F.askV=2; return n; }
/* 신청 확률(구단주 11-19 정정): 주전급(종합 52 이상)은 성적이 보통·좋으면 반드시 신청한다(확률 1: 호출부의 R() 한 번은 그대로 두고 문턱만 확정). 미루는 것은 본인 성적이 떨어진 해뿐(faDeclWhy).
   주전급 아래(종합 52 미만)는 미루기가 아니라 '잔류 선택'이다: 시장에 나가도 계약을 얻기 어려워 FA를 신청하지 않고 원소속 구단 보류 선수로 남는다(faStayP: 종합 48+ 34%, 44+ 10%, 그 아래 3% 신청, 35세 이상은 절반, 작년에도 남았으면 +10%p). 예전에는 이 표가 주전급에도 걸려(52~58은 80%, 35세 이상 절반) 멀쩡한 주전이 FA를 건너뛰었다 */
const FA_REG_O=52;
/* 신청 포기(구단주 11-27 "이런 애가 FA 신청은 왜 하냐"): 본인 기량이 1군 언저리인 선수(종합 44 미만, 또는 주전급 아래이면서 최근 2시즌 1군 WAR 합이 0 이하·1군 출전이 거의 없음)는 대부분 신청하지 않는다(신청 6%).
   자기 기량과 기록만 본다(시장·경쟁자 정보 없음, 구단주 11-19). 신청하지 않으면 원소속 구단 보류 선수로 남아 연봉 협상·방출은 구단이 평소대로 정한다. 사용자·AI 같은 식. 시작 세계(buildWorld)에는 쓰지 않는다 */
const FA_FR_O=44, FA_FR_P=.06;
function faFrWar(p){ let w=0; for(const y of [G.year,G.year-1]){ const h=seasonTotal(p,y,'1군'); if(h)w+=warOf(h,p); } return Math.round(w*10)/10; }
function faFringe(p){ if(WORLD_BUILD||!p)return false; const o2=ovr(p)+pvShift(p); if(o2>=FA_REG_O)return false; if(o2<FA_FR_O)return true; let w=0; try{ w=faFrWar(p); }catch(e){ return false; } return w<=0; }
function faStayP(p){ const o2=ovr(p)+pvShift(p); if(o2>=FA_REG_O)return 1; let dp=o2>=48?.34:o2>=44?.1:.03; if(p.age>=35)dp*=.5; if(p.faSkip)dp+=.1; if(faFringe(p))dp=Math.min(dp,FA_FR_P); return dp; }
/* FA 계약이 그냥 끝난 선수: 예전처럼 시장에 나가되(확률 1), 1군 언저리 선수만 대부분 신청하지 않고 자격을 다음 해로 넘긴다(faHold) */
function faCtEndP(p){ return faFringe(p)?FA_FR_P:1; }
function faDeclP(p,ctx){ const dp=faStayP(p); if(!ctx)return dp; return faDeclWhy(p,ctx).k*dp; }
/* 우리 선수가 신청하지 않았을 때 알릴 까닭: 성적 하락으로 미룸 / 주전급 아래의 잔류 선택 */
function faSkipWhy(p,ctx){ const L=[...faDeclWhy(p,ctx).L]; if(faFringe(p)){ let w=0; try{ w=faFrWar(p); }catch(e){} L.push(`본인 기량이 1군 경쟁에 못 미친다고 보고 FA 신청 대신 잔류를 택함(최근 2시즌 1군 WAR ${w.toFixed(1)})`); } else if(faStayP(p)<1)L.push('시장에서 계약을 얻기 어렵다고 보고 잔류를 택함'); return L; }
/* FA 신청 미루기(구단주 11-19 정정: "본인 성적이 나쁘지 않으면 미루지 않는다. 나이만 먹기 때문이다. 경쟁 상황은 선수가 미리 알 수 없다"):
   본인 성적만 본다. 올해 성적이 3년 수준보다 뚜렷이 낮은(-2 이상) 선수만 한 해 미루기도 하고, 나이가 많을수록 덜 미룬다(29세 이하 신청 55%, 32세 이하 68%, 34세 이하 85%, 35세부터는 미루지 않음).
   공개된 지난겨울 시장 분위기가 차가웠으면 이 경우에만 조금 더 미룬다(최대 -6%p 안팎). 보통·좋은 성적의 선수는 시장·경쟁자 수와 상관없이 그대로 신청한다.
   자리 경쟁자 수·예상 청산값은 쓰지 않는다. 사용자·AI 같은 식. 난수는 호출부의 R() 한 번 그대로 */
function faDeclWhy(p,ctx){ const c=ctx&&ctx.m&&ctx.m[p.id]; if(!c||!c.down||p.age>=35)return {k:1,L:[]}; const L=['올해 성적이 떨어져 한 해 더 보고 나가려 함']; let k=p.age<=29?.55:p.age<=32?.68:.85;
  if(ctx.mood<.99){ k*=1-Math.min(.1,(.99-ctx.mood)*1.5); if(ctx.mood<=.95)L.push('지난겨울 FA 시장이 차가움'); } return {k:clamp(k,.45,1),L}; }
/* 자격자의 올해 성적 하락 여부만 한 번에 매긴다(본게임 난수 없음). 분위기는 지난겨울 값(공개된 값)만 읽는다: 올해 분위기는 FA 공시 때 정해진다 */
function faDeclPrep(all){ const y=G.year, mood=G.faMkt&&G.faMkt[y-1]!=null?G.faMkt[y-1]:1.08, m={};
  for(const p of all){ if(p.foreign||p.extNext||p.team==null||(p.svc||0)<faSvc(p))continue; let down=false; try{ const a=perfOvr(p,1),c3=perfOvr(p,3); down=a!=null&&c3!=null&&a<=c3-2; }catch(e){} m[p.id]={down}; } return {mood,m}; }
/* 올 시즌 뒤 FA 예정자(시즌 중 미리 보기): FA 계약 마지막 해, 자격을 채우고도 남았던 선수, 올해 1군 등록일수를 채우면 자격을 얻는 선수.
   why: end(계약 만료) · re(자격 보유) · svc(등록일수 필요, sure=지금 이미 채웠나) */
function faAssessDay(y=G.year){ if(y!==G.year)return dnum(y,11,1); const fin=G.ps&&G.ps.finDay, last=G.last&&G.last.y===y&&G.last.d; return Math.max(dnum(y,11,1),fin!=null&&dobj(fin).y===y?fin:0,last||0,G.day>=dnum(y,11,1)?G.day:0); }
function faUpcoming(p0){ if(G.rolled===G.year||(G.fa&&G.fa.y0===G.year))return []; const L=[];
  for(const p of p0?[p0]:Object.values(G.players)){ if(p.team==null||p.foreign||p.extNext||(p.joinY>G.year))continue; if(milOn(p,faAssessDay()))continue; /* 11월에도 복무 중이면 FA 신청 불가 */ /* KBO FA는 나이 제한이 없다: 38세 이상도 은퇴 예상만 빼고 올린다(검수 11-06) */ if(retireVetRule(p))continue; /* 은퇴 예상(은퇴 기준과 같은 함수) */
    let why=null, sure=true; const svcEnd=(p.svc||0)+(faSvcOk(p)?1:0);
    let free=false; /* 옵트아웃·구단 옵션 포기로 나오는 선수: 실제 공시(offseason)와 같은 규칙으로 재자격 기간을 면제하고 신청도 확정(검수 11-09r) */
    if(p.faC){ const out=ctOn(p)&&p.pOut&&!p.pOut.used&&p.pOut.y<=G.year&&(p.yrs||0)>1&&pOutDecide(p,faSvcOk(p)?1:0); /* 스토브리그처럼 올해 등록일수까지 센다(검수 11-09zzb) */ if((p.yrs||0)>1&&!out)continue;
      if(!out&&p.cOpt&&!p.cOpt.used&&ctOn(p)){ if(p.cOpt.dec??cOptAI(p))continue; /* 실행할 구단 옵션: FA가 아니라 계약 연장 */ free=true; }
      if(out||!p.ext&&(p.yrs||0)<=1)free=true; why=out?'out':'end'; }
    else if((p.svc||0)>=faSvc(p))why='re';
    else if((p.svc||0)===faSvc(p)-1){ why='svc'; sure=faSvcOk(p); if(!sure&&G.regTrk===G.year&&(p.svcD||0)+regN(p)+Math.max(0,(G.cal&&G.cal.end||G.day)-Math.max(G.day,(G.cal&&G.cal.open||G.day)-1))<145)continue; }
    else continue;
    if(why!=='svc'&&svcEnd<faSvc(p))continue; if(p.lastFA!=null&&G.year-p.lastFA<4&&!free&&p.faHold==null)continue;
    L.push({p,why,sure,dp:free?(why==='out'||p.cOpt&&!p.cOpt.used&&ctOn(p)?1:faCtEndP(p)):faDeclP(p)}); }
  return L; }
function faCapLimit(F=G.fa){ if(!F)return 2; if(F.cap===2||F.cap===3)return F.cap; return new Set([...(F.pool||[]),...(F.results||[]).map(r=>r.id)]).size>20?3:2; }
function faCapN(){ const n=faCapLimit(); if(G.fa)G.fa.cap=n; return n; } /* 구버전 한도는 최초 시장 인원을 한 번 복구해 고정한다 */
/* 합의한 다음 시즌 다년계약(extNext)을 지금 계약으로 바꾼다(결산·불러오기 수리 공통). sy: 계약 첫 시즌 */
/* 계약 연차가 멈추면 같은 계약의 기한부 조항도 한 시즌씩 미룬다. */
function ctMilShift(p,y){ if(!ctOn(p))return; if(p.ntc!=null&&p.ntc>=y)p.ntc++; for(const x of [p.capB,p.opt,p.roleProm])if(x&&x.until!=null&&x.until>=y)x.until++; if(p.cOpt&&!p.cOpt.used&&p.cOpt.at!=null&&p.cOpt.at>=y)p.cOpt.at++; if(p.pOut&&!p.pOut.used&&p.pOut.y!=null&&p.pOut.y>=y)p.pOut.y++; }
function ctMilClauseFix(p0){ let n=0; for(const p of p0?[p0]:Object.values(G.players||{})){ if(!p.faC||!ctOn(p)||!(p.milPause>0))continue; const sy=p.ctB&&p.ctB.sy!=null?p.ctB.sy:!p.ext&&p.lastFA!=null?p.lastFA+1:null, m=milPeriod(p); if(sy==null||!m||m.until<=dnum(sy,1,1))continue; const ys=[]; for(let y=Math.max(sy,dobj(m.from).y);y<=Math.min(G.year,dobj(m.until).y);y++)if(milOn(p,dnum(y,11,1)))ys.push(y); const count=Math.min(p.milPause,ys.length), done=p.milClausePause||0; for(let i=done;i<count;i++){ctMilShift(p,ys[i]);n++;} if(count>done)p.milClausePause=count; } return n; } /* 현재 계약 시작일과 실제 복무 기간으로 확인되는 옛 휴지 연차만 복원한다. */
function ctMilPause(p){ if(p.milPauseY===G.year)return; ctMilClauseFix(p); p.milPauseY=G.year; p.milPause=(p.milPause||0)+1; ctMilShift(p,G.year); p.milClausePause=(p.milClausePause||0)+1; }
function extNextApply(p,sy){ const x=p.extNext; if(!x)return; termsClear(p); if(x.terms)termsApply(p,x.terms,'ext',sy,true); else try{ sqSignFix(p,'ext',x.years,sy); }catch(e){} p.sal=x.annual; p.yrs=x.years; p.cyrs=x.years; p.faC=true; p.ext=true; delete p.extNext; }
/* 불러오기 수리(제보 11-16): 결산을 이미 지났는데 시작하지 않은 다년계약(상무 복무 중이라 건너뛴 예전 저장)은 지금 계약으로 되살린다. 우리·다른 구단 선수 같게.
   합의 시점은 선수 이력의 '비FA 다년계약' 기록으로 본다: 시즌 중(10월 전) 합의는 그해 결산에서, 결산 때 합의(AI)는 다음 해 결산에서 시작한다 */
function extStaleFix(){ let n=0; for(const p of Object.values(G.players||{})){ if(!p||!p.extNext||p.foreign||p.team==null)continue; const e=[...(p.story||[])].reverse().find(s=>s&&/^비FA 다년계약/.test(s.t||'')); if(!e||e.y==null)continue;
    const ins=e.d!=null&&e.d<dnum(e.y,10,1); /* 시즌 중 합의 */ const due=G.year-e.y>=2||(G.year-e.y===1&&(G.rolled===G.year||ins))||(G.year===e.y&&G.rolled===G.year&&ins); if(!due)continue; extNextApply(p,ctSeason()); n++; } return n; }
function faOutN(tid){ const F=G.fa; return F&&F.outN?(F.outN[tid]||0):0; }
function faOutBlocked(tid,p){ return tid!==p.faFrom&&faOutN(tid)>=faCapN(); }
/* 우리 제안이 살아 있는지: 선수가 거절한 조건(rej)이나 외부 FA 한도에 걸린 제안은 없는 것과 같다 */
function faOfferLive(id){ const F=G.fa; const o=F&&F.offers&&F.offers[id]; const p=G.players[id]; return !!(o&&!o.rej&&p&&!faOutBlocked(G.user,p)); }
/* AI 구단이 매기는 FA의 값: 요구액이 아니라 능력·나이로 정한다(인플레이션 억제) */
/* AI 구단의 비FA 다년계약: 상한 여유가 있으면 FA를 앞둔(또는 막 자격을 얻은) 핵심 선수를 미리 묶는다(실제 KBO의 비FA 다년계약 흐름).
   선수풀이 작아 시장에 내보내면 잡기 어렵다는 계산이다. 새 계약은 다음 시즌부터(extNext) */
/* AI 비FA 다년계약 협상(계약 2단계 AI 동등성): 사용자와 같은 판정(extJudge)·라운드 한도(ctRoundsMax)·요구(extDemandAll, 그 구단과의 친분·기억).
   요구의 94%에서 시작해 거절되면 요구의 98%까지 올리고, 역제안은 낼 수 있는 한도(wtp) 안이면 받는다. 한도를 넘으면 반쯤 맞춰 다시 낸다.
   wtp: 예전 AI 지급액(요구 그대로) × 운영 방향(우승 도전 1.05·그 밖 1.02) × 간판(능력 62+ 1.03) × 시장 평가 웃돈(1.08, 그 선수만). 리그 최고 연봉·남은 상한 여유 안.
   라운드를 다 쓰면 접고(친분 -1, 기억 '접음'), 시장 평가를 원하는 대어는 한도가 모자라면 FA로 나간다 */
function aiExtNeg(p,t,years,room){ const ag=hasAgent(p)?agentOf(p):null; const RM=ctRoundsMax(ag); const base=round5(Math.min(salCeil(),extDemand(p,years)*(ag?agExtMul(p,t.id):1))); /* 에이전트 웃돈을 얹어도 한 선수 연평균 상한(리그 상한의 25%)을 넘지 않는다: 우리 구단 요구(extDemandAll)와 같은 안전선(구단주 검수 11-19) */
  const wtp=Math.min(faTop(),round5(base*(t.mode==='contend'?1.05:1.02)*(ovr(p)>=62?1.03:1)*(agExtTestMarket(p,t.id)?1.08:1)),p.sal+room); /* 시장 평가를 원하는 선수는 사용자처럼 그 웃돈까지 내야 묶인다(측정: 웃돈 없이 다년계약 수가 절반으로 줄었다) */
  let a=round5(Math.min(wtp,extDemandAll(p,years,t.id)*.94));
  for(let i=0;i<RM;i++){ const j=extJudge(p,a,years,t.id,false);
    if(j.st==='ok')return {a};
    if(j.st==='counter'){ if(j.c<=wtp)return {a:j.c,ctr:true}; const na=Math.min(wtp,round5((a+j.c)/2)); if(na<=a)break; a=na; continue; }
    if(j.st==='min')break;
    const na=Math.min(wtp,Math.max(round5(a*1.04),round5(j.d*.98))); if(na<=a)break; a=na; }
  if(ag){ agRelAdd(ag,-1,`${p.name} 다년계약 협상 지연`,t.id); agMemSet(ag,t.id,'fold',p.id); } return null; }
/* AI 비FA 다년계약 판단(AI 판단 점검 #5): 무작위가 아니라 사용자가 볼 수 있는 같은 정보로 정한다.
   핵심(국내 종합 상위 5위 안 또는 종합 60 이상)이고, 연장 요구액이 FA 시장 예상 연봉(extParts.expFA)보다 비싸지 않을 때 묶는다.
   FA 1년 전(ytf 0): 핵심이면 묶는다. 우승 도전이거나 연봉 여유가 큰 구단은 상위 8위까지 본다.
   FA 2년 전(ytf 1): 30세 이하 종합 60 이상 프랜차이즈 스타만 일찍 묶는다(우승 도전 구단은 핵심도, 예상 몸값보다 3% 넘게 쌀 때) */
function aiExtWant(t,p,ytf,d0,years){ const ps=domestic(t.id).filter(q=>!q.ys), o=ovr(p), rk=ps.filter(q=>ovr(q)>o).length+1; let fa=Infinity; try{ fa=extParts(p,years).expFA; }catch(e){}
  if(d0>fa)return false; const core=rk<=5||o>=60, wide=t.mode==='contend'||faRoomPush(t)>=1.15;
  if(ytf===0)return core||(wide&&rk<=8); return o>=60&&p.age<=30||(t.mode==='contend'&&core&&d0<=fa*.97); }
/* AI 비FA 다년계약 조항(조항 점검 11-21, 사용자와 같은 값): 거부권을 요구한 선수에게는 거부권을 주고(AI 제안은 요구 조항을 들어준 값으로 비교), 해외 진출 의지가 큰 선수(포스팅 허용 가치 5%)는
   리빌딩·긴축 구단이 첫 포스팅 가능 해에 포스팅 허용을 넣고 선수가 쳐 주는 만큼(pmVal과 같은 식) 연봉을 낮춘다. 감액 한도(extFloor) 아래로는 내리지 않는다. 난수를 쓰지 않는다 */
function aiExtTerms(p,t,d,years){ const ntc=ntcWant(p,'ext'); let po=0, a=d; try{ const pl=planOf(t), V=pmVals(p,'ext'); if(V.po>=.05&&(pl==='build'||pl==='tight')&&!postDone(p)){ const n=[2,3,4].find(n=>n<=years&&(p.svc||0)+n>=7&&p.age+n<=33); if(n){ po=n; a=Math.max(extFloor(p)||MIN_SAL,round5(d/(1+V.po*(n<=2?1:n===3?.75:.5)))); } } }catch(e){}
  if(!ntc&&!po)return null; return {years,annual:a,bonus:0,opt:0,...(ntc?{ntc:true}:{}),...(po?{pm:{po}}:{})}; }
function aiExtensions(all){ const done=[];
  for(const t of G.teams){ if(t.id===ME()||t.cash<-3000)continue; let room=capOf(G.year+1)*(t.mode==='contend'?1.0:.96)*aiCapMul(t)-capPay(t.id); let n=0;
    const C=all.filter(p=>p.team===t.id&&!p.foreign&&!p.ys&&!p.extNext&&!p.faC&&!p.ext&&p.age<=33&&ovr(p)>=56&&faSvc(p)-(p.svc||0)<=1&&faSvc(p)-(p.svc||0)>=0).sort((a,b)=>ovr(b)-ovr(a));
    const pl=planOf(t); for(const p of C){ if(n>=2)break; if(pl==='build'&&p.age>=29)continue; /* 유망주 수집 구단은 젊은 핵심만 묶는다 */ const ytf=faSvc(p)-(p.svc||0); const years=Math.max(extMinY(p),ovr(p)>=64&&p.age<=30?(R()<.5?6:5):ovr(p)>=60&&p.age<=30?5:p.age<=29?4:p.age<=32?3:2); /* 프랜차이즈 스타는 비FA 장기계약(5~6년, 카페 11-13 dddddd). 에이전트 최소 기간은 지킨다 */ const d0=round5(Math.min(faTop(),Math.max(extFloor(p,years),extDemand(p,years)*(hasAgent(p)?agExtMul(p,t.id):1)))); /* 감액 한도는 AI 구단도 같다(제보 11-17) */
      if(d0-p.sal>room||(pl==='tight'&&d0>=500))continue; R(); /* 예전 무작위 판정 자리: 난수 순서만 지킨다 */ if(!aiExtWant(t,p,ytf,d0,years))continue; /* AI 판단 2차(#5): 사람 단장처럼 핵심인지·FA 예상 몸값보다 싼지·계획으로 정한다 */
      const ng=aiExtNeg(p,t,years,room); if(!ng)continue; const d=ng.a; /* 사용자와 같은 판정·라운드로 협상(계약 2단계). 못 맞추면 묶지 않는다 */
      const AT=aiExtTerms(p,t,d,years); p.extNext={annual:AT?AT.annual:d,years,...(AT?{terms:AT}:{})}; room-=p.extNext.annual-p.sal; n++; if(hasAgent(p)){ agRelAdd(agentOf(p),3,`${p.name} 다년계약`,t.id); agDealAdd(p,t.id); agMemSet(agentOf(p),t.id,'ok',p.id); } /* 사용자 다년계약과 같은 친분·실적·기억 */ story(p,`비FA 다년계약 ${years}년 연 ${money(d)} (${tshort(t.id)})`,'move'); done.push({p,t,d,years}); } }
  if(!WORLD_BUILD)try{ aiExtEarly(all,done); }catch(e){}
  if(!WORLD_BUILD&&!SOFT())try{ aiExtYoung(all,done); }catch(e){}
  for(const x of done.filter(x=>x.d>=800).slice(0,4))wire('계약',`${tname(x.t.id)}, ${x.p.name}와(과) 비FA 다년계약 ${x.years}년 총 ${money(x.d*x.years)}`,{tid:x.t.id,ref:x.p.id});
  return done.length; }
/* owner 11-26: AI clubs lock up good players early with long multi-year deals (2nd pass, after the unchanged pass above so its R() order stays).
   Who: domestic, 29 or younger, ovr>=62 or club top-5 with ovr>=58, 1..3 seasons before FA, no deal yet. Up to 2 per club a year, room up to 102% of next year's cap
   (owner support; easy mode keeps the old 96-100% line). Years: ovr>=66 6, ovr>=62 5, else 4 (agent minimum kept). Same negotiation as everyone (aiExtNeg); no RNG */
function aiExtEarly(all,done){ const got=new Set(done.map(x=>x.p.id));
  for(const t of G.teams){ if(t.id===ME()||(SOFT()&&t.cash<-3000))continue; let room=capOf(G.year+1)*(SOFT()?(t.mode==='contend'?1.0:.96)*aiCapMul(t):1.02)-capPay(t.id); let n=0;
    const ps=domestic(t.id).filter(q=>!q.ys), top5=new Set(ps.slice().sort((a,b)=>ovr(b)-ovr(a)).slice(0,5).map(q=>q.id));
    const C=all.filter(p=>p.team===t.id&&!got.has(p.id)&&!p.foreign&&!p.ys&&!p.extNext&&!p.faC&&!p.ext&&p.age<=29&&(ovr(p)>=62||(top5.has(p.id)&&ovr(p)>=58))).filter(p=>{ const y=faSvc(p)-(p.svc||0); return y>=1&&y<=(SOFT()?3:5); }) /* owner 11-26: normal/hard lock regulars up to 5 seasons before FA (easy keeps 1-3) */.sort((a,b)=>ovr(b)-ovr(a));
    for(const p of C){ if(n>=2)break; const years=Math.max(extMinY(p),ovr(p)>=66?6:ovr(p)>=62?5:4);
      const d0=round5(Math.min(faTop(),Math.max(extFloor(p,years),extDemand(p,years)*(hasAgent(p)?agExtMul(p,t.id):1)))); if(d0-p.sal>room)continue;
      const ng=aiExtNeg(p,t,years,room); if(!ng)continue; const d=ng.a; const AT=aiExtTerms(p,t,d,years);
      p.extNext={annual:AT?AT.annual:d,years,...(AT?{terms:AT}:{})}; room-=p.extNext.annual-p.sal; n++; got.add(p.id);
      if(hasAgent(p)){ agRelAdd(agentOf(p),3,`${p.name} 다년계약`,t.id); agDealAdd(p,t.id); agMemSet(agentOf(p),t.id,'ok',p.id); }
      story(p,`비FA 장기계약 ${years}년 연 ${money(d)} (${tshort(t.id)})`,'move'); done.push({p,t,d,years}); } } }
/* Owner 11-26: with no good unsigned FAs left, AI cap use stalled at ~75%. Normal/hard clubs now buy out the future of their own young
   high-potential players (real pre-FA multi-year deals): age <=26, true potential (AI knows it, G.aiTruth) among the club's best, 5-7 years,
   priced by the same extDemand/aiExtNeg as user extensions (young players are valued at ovr+(pot-ovr)*.4). The lower the club's cap use,
   the more deals (<80%: 3, <90%: 2, <97%: 1). Room up to the cap. Seeded randomness only; off in world build and on easy. */
/* Owner 11-26: a club that has just ended a rebuild (plan build -> win/next this or last offseason) spends its saved cap room in FA at once. */
function aiTurnFA(t){ if(WORLD_BUILD||SOFT()||!t||t.id===ME()||!t.plan||t.plan.prev!=='build')return false; const k=t.plan.k; return (k==='win'||k==='next')&&sponSeason()-(t.plan.y??-9)<=1; }
/* How a club reads its OWN young player's potential (owner 11-26): hard knows it (G.aiTruth); normal/easy read it through their own coaches and
   scouts, so a club can lock up a player who only looks like a future star. Error ~ club scouting x .6 (own player, seen every day), fixed per
   club/player/year (hn, no RNG); it narrows with pro experience (svc). */
function aiOwnPot(t,p){ if(HARD()&&G.aiTruth)return p.pot; const sd=Math.max(1.5,(t.scoutSd||6)*.6*(p.svc>=4?.6:p.svc>=2?.8:1)); return p.pot+hn('ownPot'+t.id+':'+G.year,p.id)*sd; }
function aiExtYoung(all,done){ const got=new Set(done.map(x=>x.p.id));
  for(const t of G.teams)withRng(rngHash('aiExtYoung',G.year,t.id),()=>{ if(t.id===ME()||t.cash<-3000)return; const cap=capOf(G.year+1), use=capPay(t.id)/cap; let lim=use<.8?3:use<.9?2:use<.97?1:0; if(!lim)return; let room=cap-capPay(t.id);
    const ps=domestic(t.id).filter(q=>!q.ys&&!q.foreign), seen=q=>aiOwnPot(t,q), potTop=ps.slice().sort((a,b)=>seen(b)-seen(a)).slice(0,6).map(q=>q.id), top=new Set(potTop);
    const C=all.filter(p=>p.team===t.id&&!got.has(p.id)&&!p.foreign&&!p.ys&&!p.extNext&&!p.faC&&!p.ext&&p.age<=26&&ovr(p)>=50&&(seen(p)>=70||(top.has(p.id)&&seen(p)>=64))).filter(p=>faSvc(p)-(p.svc||0)>=2).sort((a,b)=>seen(b)-seen(a)||ovr(b)-ovr(a));
    for(const p of C){ if(lim<=0)break; const years=Math.max(extMinY(p),seen(p)>=72?7:seen(p)>=68?6:5);
      const d0=round5(Math.min(faTop(),Math.max(extFloor(p,years),extDemand(p,years)*(hasAgent(p)?agExtMul(p,t.id):1)))); if(d0<=p.sal||d0-p.sal>room)continue;
      const ng=aiExtNeg(p,t,years,room); if(!ng)continue; const d=ng.a; const AT=aiExtTerms(p,t,d,years);
      p.extNext={annual:AT?AT.annual:d,years,...(AT?{terms:AT}:{})}; room-=p.extNext.annual-p.sal; lim--; got.add(p.id);
      if(hasAgent(p)){ agRelAdd(agentOf(p),3,`${p.name} 다년계약`,t.id); agDealAdd(p,t.id); agMemSet(agentOf(p),t.id,'ok',p.id); }
      story(p,`유망주 장기계약 ${years}년 연 ${money(d)} (${tshort(t.id)})`,'move'); done.push({p,t,d,years,young:1}); } }); } /* helpers (initPers, agent terms) may draw randomness: seeded per club/year, never the main R() */
/* FA 기대 WAR(11-12, 커뮤니티 beeseo: AI가 능력치만 보고 1~2 WAR 선수에게 15억 넘게 썼다).
   최근 3시즌 1군 WAR을 최근 해에 더 무게(5·4·3)로 평균내고 리그 평균 쪽으로 25% 당긴 뒤, 31세부터 해마다 7%씩 깎는다(계약 기간 평균 하락).
   1군 기록이 거의 없으면(합계 1시즌 미만) null: 능력치 기준을 그대로 쓴다 */
function faExpWar(p){ const y0=G.year; const by={}; let pa=0; for(const h of (p.hist||[])){ if(h.lvl!=='1군'||h.y<y0-3||h.y>y0)continue; by[h.y]=(by[h.y]||0)+(warOf(h,p)||0); pa+=p.isP?(h.outs||0)/3*4.3:(h.pa||0); }
  if(pa<350)return null; const ys=Object.keys(by).map(Number).sort((a,b)=>b-a).slice(0,3); const W=[6,3,1]; let s=0,w=0; ys.forEach((y,i)=>{ s+=by[y]*W[i]; w+=W[i]; }); let e=w?s/w:0; e=e*.85+1*.15; /* FA 시즌·최근 해에 무게(카페 11-13: 최근 2년 스텝업한 선수가 3년 평균으로 헐값이 됐다) */ if(p.age>=31)e*=Math.max(.5,1-(p.age-30)*.07); return Math.max(0,e); }
/* AI가 내는 연봉 상한: 기대 WAR × WAR당 시장가(5.5억, 실제 KBO FA 연평균은 대략 WAR당 5~6억: 안치홍 4년 72억·채은성 6년 90억) × 물가, 우승 경쟁 구단은 15% 더 */
function faWarCap(t,p){ const e=faExpWar(p); if(e==null)return null; return Math.max(MIN_SAL*2,round5(e*550*ecoIdx(sponSeason())*(t.mode==='contend'?1.15:1))); }
function faWorth(t,p){ if(t.id!==ME()&&!p.foreign)return round5(Math.min(salCeil(),mktWTP(t,p)*(typeof planFaMul==='function'?planFaMul(t,p):1))); /* AI 구단 평가는 시장 엔진(08_market_engine): 추가 승수 × 1승의 값 */ const pf=perfOvr(p,3); const base=(pf==null?ovr(p):pf*.6+ovr(p)*.4)+pvShift(p); const ab=gmAbOf(t.id); const af=(p.age<30?1.12:p.age<=32?1:p.age<=34?.75:.55)*(ab&&p.age>=30?1+(55-ab.money)/400:1); /* 재정 운영이 서툰 단장은 노장에게 더 쓴다 */ const w0=round5(Math.max(MIN_SAL,marketSal(base)*af*(t.id===p.faFrom?1.05:1)*(t.mode==='contend'?1.04:.94)*faMktNow()*(ovr(p)>=60?1.12:ovr(p)>=54?1.06:1))); const wc=t.id===ME()?null:faWarCap(t,p); if(wc==null)return round5(Math.min(faTop(),w0*(faTgt(t,p)?faOverpay(t):1)*(t.id===ME()?1:faRoomPush(t,p)))); const pr=Math.min(1.5,faPoolPrem(p)*faPosPrem(t,p)); /* 시장 순위·희소성·구단 수요 웃돈은 합쳐서 +50%까지 */ return round5(Math.min(faTop(),Math.min(w0*pr,Math.max(w0*.7,wc*pr))*(faTgt(t,p)?faOverpay(t):1)*faRoomPush(t,p))); }
/* FA 시장 경쟁(카페 11-13): 이번 시장 상위 매물은 성적이 조금 모자라도 몸값이 오른다(1~3위 +35%, 4~8위 +15%). 성적(WAR) 상한은 능력 기준 몸값의 70% 아래로는 깎지 않는다 */
let _fpr={k:null,m:null};
function faPoolPrem(p){ const F=G.fa; if(!F||!F.pool)return 1; const k=G.year+':'+G.day+':'+F.pool.length; if(_fpr.k!==k||_fpr.g!==G){ const L=F.pool.map(i=>G.players[i]).filter(q=>q&&q.team==null).sort((a,b)=>ovr(b)-ovr(a)); _fpr={k,g:G,m:new Map(L.map((q,i)=>[q.id,i]))}; } const r=_fpr.m.get(p.id); return r==null?1:r<3?1.35:r<8?1.15:1; }
/* FA 시장 수요·공급(카페 11-13 beeseo·운영자): 같은 자리 비슷한 급(종합 -3 이내) 매물 수가 공급, 데려오면 주전이 바뀌고(그 자리 리그 4위 아래) 돈이 되는 AI 구단 수가 수요다.
   찾는 구단이 많고 매물이 적으면 오르고(최대 +20%), 매물이 넘치면 내려간다(최대 -10%). 그 구단 자리가 리그 7위 이하면 +8%, 9위 이하면 +12% */
let _fps={k:null,r:{}};
function faRanks(tid){ const k=G.year+':'+G.day; if(_fps.k!==k||_fps.g!==G)_fps={k,g:G,r:{}}; /* 다른 저장을 불러오면(같은 날짜여도) 새로 */ if(!_fps.r[tid]){ try{ _fps.r[tid]=slotRanks(tid); }catch(e){ _fps.r[tid]={}; } } return _fps.r[tid]; }
function faSupply(p){ const F=G.fa; if(!F||!F.pool)return 0; const sl=pSlot(p), o=ovr(p); return F.pool.map(i=>G.players[i]).filter(q=>q&&q.id!==p.id&&q.team==null&&pSlot(q)===sl&&ovr(q)>=o-3).length; }
function faDemand(p){ const sl=pSlot(p), cap=capOf(sponSeason()), a=(p.ask&&p.ask.annual)||0; return G.teams.filter(t=>t.id!==ME()&&t.id!==p.faFrom&&!t.indie&&t.cash>-3000&&needScore(t.id,p)>0&&((faRanks(t.id)[sl]||{}).rank||0)>=4&&cap-capPay(t.id)>=a*.7).length; } /* 데려오면 주전이 바뀌는 구단만 센다 */
function faSD(p){ const d=faDemand(p), s=faSupply(p); return {d,s,m:clamp(1+.06*(d-(s+1)),.9,1.2)}; }
function faPosPrem(t,p){ const F=G.fa; if(!F||!F.pool||t.id===ME())return 1; const rk=(faRanks(t.id)[pSlot(p)]||{}).rank||0; return faSD(p).m*(rk>=9?1.12:rk>=7?1.08:1); }
/* 구단주가 찍은 FA(꼭 필요한 자리 + 구단주 의지): 시장이 열릴 때 AI 구단마다 많아야 한 명. 우승형 구단주·올인·우승 도전일수록 잘 찍는다.
   찍힌 선수에게는 성적 상한을 넘겨 웃돈(올인 1.35배·우승형 1.25배·그 밖 1.15배)을 주고, 경쟁이 붙으면 끝까지 따라간다(오버페이) */
/* Review 11-25 (item C): a fully delegated GM never signs FAs (FA is not delegable, 72_delegate), so the club drifts far under the cap/floor while losing.
   On FA opening day, if we finished in the bottom three and next season's payroll is under the floor or half the cap, the front office says so once a year and points to the FA market and the delegation screen.
   Mail only (no automatic signing), no RNG; the same club data the cap screen shows (capInfo0). */
function faRoomHint(){ if(G.unemp||G.faHintY===G.year)return; const F=G.fa; if(!F||Object.keys(F.offers||{}).length)return; const nT=G.teams.length; let rk=0; try{ rk=rankOf(G.user); }catch(e){} if(!(rk>=nT-2))return;
  const c=capInfo0(G.user), fl=c.floor||0, low=fl>0&&c.pay<fl, half=c.pay<c.cap*.5; if(!low&&!half)return; G.faHintY=G.year;
  const pct=Math.round(c.pay/Math.max(1,c.cap)*100), ys=sponSeason();
  mail('운영팀',`연봉 여력 안내: FA 영입은 단장이 직접 합니다`,`올해 ${rk}위로 시즌을 마쳤습니다. ${ys}시즌 상위 40명 연봉은 ${money(c.pay)}, 상한 ${money(c.cap)}의 ${pct}%입니다.${low?` 하한 ${money(fl)}에 ${money(fl-c.pay)} 모자랍니다. 이대로 시즌을 마치면 미달분의 30% 이상을 발전기금으로 냅니다.`:''}\n\nFA 영입은 비서에게 맡길 수 없는 업무입니다. 업무를 모두 맡겨 두어도 FA 시장에서는 누구에게도 제안하지 않습니다. 영입·계약 → FA 시장에서 조건을 제시하거나, 주축 선수와 다년계약을 검토해 보세요. 맡긴 업무는 설정 › 업무 권한에서 확인할 수 있습니다.`,{kind:'FA',imp:true,acts:[{l:'FA 시장',a:'goWork',v:'FA시장'},{l:'권한 설정',a:'go',v:'cfg:auth'}]}); }
function faTgtPick(){ const F=G.fa; if(!F||!F.pool||F.tgt)return; F.tgt={}; const pool=F.pool.map(i=>G.players[i]).filter(p=>p&&p.team==null&&p.age<=33).sort((a,b)=>ovr(b)-ovr(a)).slice(0,10);
  for(const t of G.teams){ if(t.id===ME()||t.indie||t.cash<0)continue; const allIn=t.allIn===sponSeason();
    const ch=(allIn?.9:0)+(t.owner==='win'?.35:t.owner==='profit'?.05:.18)+(t.mode==='contend'?.15:0)+despOf(t)*.3; if(R()>=ch)continue; /* 자리가 위태로운 단장도 대어를 찍는다(86b_dynasty) */
    const rk=faRanks(t.id), free=q=>((rk[pSlot(q)]||{}).rank||0)>=6&&!Object.values(F.tgt).includes(q.id); const p=WORLD_BUILD>0?pool.find(free):faTgtBest(t,pool.filter(free)); if(p)F.tgt[t.id]=p.id; } }
/* Owner 11-24 (AI must sign FAs like a strong GM): the owner's target is the top-10 FA that adds the most wins at that club (market engine mktWins: gain over its current starter), a little more for players who will not decline during the deal,
   and only one the club can fit under its payroll limit (same check as faInterest). Old rule (first top-10 FA at a weak slot) stays for buildWorld. No randomness */
function faTgtBest(t,L){ const cap=capOf(sponSeason())*1.08*aiCapMul(t), pay=capPay(t.id); let best=null, bv=0; for(const q of L){ if(!q.ask||pay+q.ask.annual*.9>cap||faOutBlocked(t.id,q))continue; const v=mktWins(t,q)*(q.age<=29?1.1:q.age>=32?.85:1); if(v>bv){ bv=v; best=q; } } return best; }
/* 시장 개장 스카우트 보고: 자리별 수요·공급과 구단주가 찍은 선수 소문(스카우트 귀가 닿는 만큼만, 숫자 없이) */
function faMoodTxt(top){ try{ const L=[]; for(const p of top.slice(0,5)){ const x=faSD(p), pos=posLabel(p); if(x.d>=3&&x.s===0)L.push(`${p.name}: ${pos} 매물이 귀하고 찾는 구단이 많아 몸값이 뛸 것 같습니다.`); else if(x.s>=2||x.d===0)L.push(`${p.name}: 비슷한 ${pos} 매물이 많아 시간이 갈수록 값이 내려갈 수 있습니다.`); }
  const T=G.fa.tgt||{}; for(const [tid,pid] of Object.entries(T)){ if(R()<.55&&G.players[pid])L.push(`${tshort(+tid)} 구단주가 ${G.players[pid].name} 영입을 직접 챙긴다는 얘기가 돕니다. 붙으면 값이 크게 오를 수 있습니다.`); }
  return L.length?'\n\n[시장 분위기]\n'+L.slice(0,6).join('\n'):''; }catch(e){ return ''; } }
/* 쓸 돈이 남는 구단은 더 쓴다(사용자 11-13: 가격은 선수 요구가 아니라 시장이 만든다. 구단은 연봉 여유를 채워 쓰고, 우승을 노리면 상한까지·가끔은 넘겨서도 쓴다).
   구단별 연봉 목표(상한 대비): 우승 도전+성적 우선 구단주 100%, 우승 도전 92%, 보통 82%, 수익 우선 70%, 리빌딩은 -8%p. 목표에서 모자란 만큼 FA 평가액을 올린다(최대 +40%). 빚이 있으면 올리지 않는다 */
/* 한 선수 연평균 상한: 웃돈이 겹쳐도 리그 상한의 20%를 넘지 않는다(실제 KBO 최고 연평균도 상한의 20% 안팎. 카페 11-13: 희귀 포지션 웃돈이 겹쳐 값이 치솟았다) */
const faTop=()=>Math.round(capOf(sponSeason())*.2);
function payTarget(t){ const pl=planOf(t); if(pl)return ({win:.94,star:.88,next:.84,build:.7,tight:.6}[pl])+(t.owner==='win'?.06:t.owner==='profit'?-.08:0)+(t.allIn===sponSeason()?.08:0); /* 운영 전략별 연봉 목표 */ const b=t.mode==='contend'?(t.owner==='win'?1:.92):t.owner==='profit'?.7:.82; return b-(t.mode==='rebuild'?.08:0)+(t.allIn===sponSeason()?.08:0); }
/* 남는 돈은 급이 높은 선수에게 몰린다(사용자 11-13: S급은 모두가 원하고, 어중간한 급은 값 차이가 벌어지는 게 시장). 특급(종합 60+)은 여유를 그대로, 주전급(56+)은 60%, 그 아래는 25%만 얹는다.
   돈이 없는 구단(현금 마이너스)·리빌딩 구단은 얹지 않는다: 그런 구단은 FA 대신 유망주를 모은다 */
function faRoomPush(t,p){ if(!t||t.id===ME()||(t.cash||0)<0)return 1; const r=capPay(t.id)/capOf(sponSeason()); const k=clamp(1+(payTarget(t)-r)*1.1,1,1.4); if(!p)return k; if(t.mode==='rebuild'&&p.age>=29)return 1; const o=ovr(p), st=o>=60?1:o>=56?.6:.25; return 1+(k-1)*st; }
function faTgt(t,p){ const F=G.fa; return !!(t&&p&&F&&!F.closed&&F.tgt&&F.tgt[t.id]===p.id); } /* 시장이 닫히면 찍은 선수도 끝(다음 해 다년계약 요구액에 옛 웃돈이 붙지 않게) */
function faOverpay(t){ return t.allIn===sponSeason()?1.35:t.owner==='win'||despOf(t)>=.5?1.25:1.15; } /* 자리가 위태로운 단장도 웃돈을 쓴다 */
/* 값이 내려와 그 구단 평가액 아래가 되면 관심이 커진다(싸면 구단이 붙는다): 평가액이 요구액의 2배면 +0.25까지 */
/* owner 11-26: last 1군 WAR per 10억 of asked salary, scaled by age (<=29 full, 30-31 .7, 32-33 .4, 34+ 0). 0..0.35, needs WAR>=1. Pure: no RNG */
function faValueBuy(p){ if(!p||!p.ask||p.foreign)return 0; const w=Math.max(seasonWar(p,G.year),seasonWar(p,G.year-1)); if(!(w>=1))return 0; const af=p.age<=29?1:p.age<=31?.7:p.age<=33?.4:0; if(!af)return 0; const v=w/Math.max(.5,p.ask.annual/1000); return clamp((v-.8)*.2,0,.35)*af; }
function faBargain(t,p){ if(t.id===ME()||p.foreign||!p.ask)return 0; return clamp((faWorth(t,p)/Math.max(MIN_SAL,p.ask.annual)-1)*.25,0,WORLD_BUILD?.25:.4); } /* owner 11-26: a falling ask should clear the market (cap .25 -> .4 outside world build) */
function faInterest(t,p,nc){ /* nc: sign-and-trade view (cafe 11-23): the buyer owes no FA compensation, so the compensation factor, its cash check and the A-grade penalty are left out */
  const room=capOf(sponSeason())-capPay(t.id); const po=ovr(p)+hn('o'+t.id,p.id)*3; const vb=!WORLD_BUILD&&t.id!==ME()&&t.id!==p.faFrom?faValueBuy(p):0; const hd=!WORLD_BUILD&&!SOFT()&&t.id!==ME(); /* owner 11-26 (normal and hard; easy unchanged): AI clubs fill 80-100% of the cap, may go over it, and their owners cover the cash */ /* owner 11-26: value buys (cheap WAR, good age) are chased even over the usual cap/room lines */
  if(faOutBlocked(t.id,p))return 0;
  const pl=planOf(t); /* 운영 전략: 긴축 구단은 외부 FA를 잡지 않고, 유망주 수집 구단은 서른 넘은 외부 FA를 보지 않는다(자기 선수도 서른셋부터는 놓아준다) */
  const shortVeteran=!WORLD_BUILD&&p.age>=31&&ovr(p)>=60&&!retireVetRule(p)&&p.ask.years===1&&p.ask.annual<=marketSal(ovr(p)+pvShift(p))*1.15;
  if(pl==='tight'&&(t.id!==p.faFrom||p.ask.annual>=600))return 0; if(pl==='build'&&p.age>=(t.id===p.faFrom||planYears(t)>=3?33:31)&&!shortVeteran)return 0; /* owner 11-26 (later): rebuilding clubs keep their cap room and use it for salary-dump trades that bring draft picks (27_other_gms aiSalaryDump), then spend big in FA when the rebuild ends (aiTurnFA) */
  const tg=faTgt(t,p); if(t.id!==ME()&&capPay(t.id)+p.ask.annual*.9>capOf(sponSeason())*((t.id===p.faFrom?1.02:1)+(t.mode==='contend'&&t.cash>3000?.04:0)+(tg?.08:0)+(vb>=.15?.06:0)+(hd?.08:0))*(hd?Math.max(1,aiCapMul(t)):aiCapMul(t)))return 0; /* 지난해 초과 구단은 더 아끼고, 올인 구단은 넘겨도 산다 */
  if(t.id!==p.faFrom&&t.cash<-3000&&!hd)return 0;
  if(t.id!==p.faFrom&&ovr(p)<47)return 0;
  /* 보상 비용(보상금)을 계약 총액과 견준다: 몸값보다 보상금이 크면 외부 구단은 거의 손대지 않는다 */
  let compF=1; if(t.id!==p.faFrom&&!nc){ const ps=p.faPrevSal||p.sal||0; const cc=p.faGrade==='A'?ps*2:p.faGrade==='B'?ps:ps*1.5; { const T=Math.max(1,p.ask.annual*p.ask.years); compF=p.faGrade==='C'?clamp(1.4*T/(T+cc)-.4,.08,1):clamp(1-cc/Math.max(1,T*.8),.08,1); } /* C등급(35세 이상 등, 보상선수 없이 연봉 150%)은 보상금을 계약 총액에 얹는 비용으로 본다: 노장 FA에게 외부 제안이 거의 없던 문제(카페 11-11) */
    if(t.id!==ME()&&t.cash-cc<-2500&&!hd)return 0; } /* 보상금을 내면 현금이 크게 마이너스가 되는 AI 구단은 외부 FA를 포기한다 */
  const debt=t.id===p.faFrom&&t.id!==ME()&&(t.cash<-5000||capPay(t.id)>capOf(sponSeason())*1.1)?.35:1;
  if(t.cash<-8000&&t.id!==p.faFrom&&!hd)return 0;
  if(p.ask.annual>room*1.15&&t.owner==='profit'&&!tg&&!hd)return 0;
  if(p.ask.annual>room*(tg||vb>=.15||hd?1.8:1.5)&&!(hd&&capPay(t.id)+p.ask.annual<=capOf(sponSeason())*1.08))return 0;
  /* 연봉 총액이 낮은 구단(하한 근처)은 돈을 쓸 이유가 있다 */
  const capR=capPay(t.id)/Math.max(1,capOf(sponSeason())); const turn=aiTurnFA(t); const low=(turn?.3:0)+(WORLD_BUILD?(capR<.5?.22:capR<.65?.1:0):hd?(capR<.65?.45:capR<.8?.35:capR<.9?.2:capR<1?.1:0):(capR<.5?.35:capR<.65?.25:capR<.8?.15:0))+(t.cash>6000||hd?.08:0); /* owner 11-26: AI fills its cap room (was .22/.10 under 50%/65%; outside world build now .35/.25/.15 under 50/65/80%) */
  /* 운영 방향: 우승 도전은 상한 92%까지 채우려 적극적, 내년 도전은 25~30세를, 리빌딩은 서른 넘은 외부 FA를 거의 보지 않는다 */
  const st=t.id===ME()||t.id===p.faFrom?null:stanceOf(t); const stB=st==='win'?(capPay(t.id)<capOf(sponSeason())*.92?.15:0):st==='next'?(p.age>=25&&p.age<=30?.08:p.age>=32?-.1:0):st==='rebuild'?(p.age<=27?.1:p.age>=28?-.2:0):0; const plB=pl==='star'&&t.id!==p.faFrom&&planStar(t,p)?.25:0; /* 흥행 구단은 이름값·연고 스타에 달려든다 */
  const dB=t.id!==ME()&&t.id!==p.faFrom&&domFaMul(t,p)>1?.15:0; /* 독주 구단 FA·노리는 FA에 경쟁 구단이 달려든다 */
  const wl=hd&&typeof aiWinLv==='function'?aiWinLv(t):0, wB=wl===2&&ovr(p)>=54&&p.age<=33?(HARD()?.15:.12):wl===1&&ovr(p)>=54&&p.age<=30?.06:0; /* owner 11-26: a club whose title window is now (or next season) chases proven regulars; same cap/cash lines as above */
  return (WORLD_BUILD?(x=>x):(x=>Math.min(1,x)))(compF*clamp(.12+low+stB+plB+dB+wB+agDealBonus(agentOf(p),t.id)+(po-50)*.03+(t.mode==='contend'?.12:0)+needScore(t.id,p)*.18+faBargain(t,p)+(t.id===p.faFrom?.45:0)-(t.id!==p.faFrom&&p.faGrade==='A'&&!nc?.12:0)-(rosterN(t.id)>=ROSTER_MAX-1?.25:0)+(tg?.35:0)+vb,0,WORLD_BUILD?1:1.6)*debt);
}
/* 요구액이 내려와 예전에 거절한 우리 제안이 이제 요구를 채우면, 선수가 그 제안을 다시 받아들인다(제보 11-19: 다른 구단 제안이 끝내 없었는데 걸어 둔 제안을 끝까지 거절하고 마감 때 원소속 구단과 그 절반도 안 되는 조건에 계약).
   요구를 채운 제안은 협상실에서 바로 낸 제안과 같게 본다(faNegotiate r>=1: hot) */
/* Home club's cheap re-sign at the 1-25 close (faClose): terms and whether that club would really make it */
function faHomeCheap(p){ const from=p.faFrom, t=team(from), low=round5(Math.max(MIN_SAL,Math.min((p.faPrevSal||p.sal)*.5,marketSal(ovr(p))*.45))); return {from,low,years:p.age<=28?2:1,ok:from!==ME()&&!!t&&(p.age<=35||!WORLD_BUILD&&!retireVetRule(p))&&aiVal(t,p)>=1&&capPay(from)+low<=capOf(sponSeason())&&rosterN(from)<ROSTER_MAX}; }
/* Our offer's score as if the broken-off talk were reopened (faReopenOk sets mood to at least 45) */
function faScoreOpen(p,o){ const N=G.fa&&G.fa.neg, n=N&&N[p.id]; if(!n||!n.closed)return faScore(p,{tid:G.user,...o}); N[p.id]={...n,closed:false,mood:Math.max(n.mood,45)}; try{ return faScore(p,{tid:G.user,...o}); }finally{ N[p.id]=n; } }
/* cafe 11-22 follow-up (고양스톰): a player still unsigned 45 days after the open (the same mark as faReopenOk) takes our standing offer once it beats what he can really still get:
   the best valid AI bid, or with no AI bid both the home club's cheap re-sign and the free-agent ask (freeAsk). Before, a rejected offer stayed dead and a broken-off talk (n.closed / grace) deleted ours, so he drifted on and signed cheaper at home or as a free agent.
   AI bids already stand below the ask; this is the same rule for ours. No randomness */
function faLateFloorOk(p,o,sU){ if(o.annual<freeAsk(p))return false; const H=faHomeCheap(p); return !H.ok||sU>=faScore(p,{tid:H.from,annual:H.low,years:H.years}); }
function faRejRevive(p){ const F=G.fa; if(!F||G.unemp||p.team!=null)return false; const n=F.neg&&F.neg[p.id]; let o=F.offers&&F.offers[p.id]; const cut=!o&&!!(n&&n.cutO); if(cut)o=n.cutO; if(!o||!cut&&(!o.rej||n&&n.closed))return false;
  const late=!WORLD_BUILD&&G.day-F.openDay>=45&&!faOutBlocked(G.user,p); if(cut&&!late)return false;
  const meets=!cut&&offScore(o)>=faWantFor(p,G.user)*.97; let beats=false, last=false; if(!meets){ const L=Object.entries((F.ai&&F.ai[p.id])||{}).filter(([k,x])=>x&&faAiOk(+k,p,x)).map(([k,x])=>({tid:+k,annual:x.annual,years:x.years})), rv=faBestOf(p,L), sU=faScoreOpen(p,o), up=!rv||sU>=faScore(p,rv); beats=!!rv&&up; if(!rv&&late&&faLateFloorOk(p,o,sU))last=true; } /* 요구에 못 미쳐도 다른 구단이 낸 조건보다 나으면 더 나쁜 조건으로 가지 않는다: AI 제안은 요구 미달이어도 유효하므로 같은 규칙 */
  if(!meets&&!beats&&!last)return false; if(cut){ n.closed=false; ctReset(n); delete n.fold; n.counter=null; n.mood=Math.max(n.mood,45); o=F.offers[p.id]={...o}; delete n.cutO; } else delete o.rej; const W=agNeg(p).self?'선수':'에이전트', why=meets?'요구 조건을 낮췄습니다.':beats?'다른 구단 제안보다 단장님 제안이 낫습니다.':`시장이 닫혀 가는데 단장님 제안보다 나은 조건이 없습니다(무적 시장 요구 연 ${money(freeAsk(p))}).`;
  if(n){ n.hot=true; n.counter=null; (n.log=n.log||[]).push({d:G.day,w:W,t:`${why} ${cut?'접었던 협상을 다시 열고 ':''}걸어 두신 제안을 다시 보겠습니다.`}); }
  mail(agNeg(p).self?p.name:`${(agentOf(p)||{}).name||''} 에이전트`,`${p.name} 건: 걸어 두신 제안을 다시 봅니다`,`${p.name} 측: ${why} ${cut?'협상을 접으며 받지 않았던':'지난번에 거절했던'} 단장님 제안(${o.terms?termsTxt(o.terms):`${o.years}년 연 ${money(o.annual)}`})을 다시 비교 대상에 넣었습니다. 다른 구단보다 나으면 그 조건으로 사인합니다. 원하지 않으시면 협상실에서 제안을 거둬들이세요.`,{kind:'FA',ref:p.id,acts:[{l:'협상실 열기',a:'faOpen',v:p.id}]}); return true; }
/* 입찰 경쟁(구단주 11-19 정정: "값이 낮으면 경쟁이 붙어 값이 오른다"): 매주 한 번, 제안이 둘 이상이면 밀린 구단이 자기 평가액(faWorth: 그 구단 빈자리·뎁스 가치 × 1승 값 × 상한·현금 여유) 안에서
   지금 최고 제안보다 2% 위까지 올린다. 끝나면 1위 구단은 2위 구단 평가액 근처를 낸다(오름 경매). 우리 구단 제안도 최고 제안으로 세므로, 우리 제안을 이기려면 AI 구단도 같은 규칙으로 더 내야 하고
   평가액이 모자라면 우리 제안이 이긴다. 난수 없음 */
function faBidUp(p,rounds=4,byScore=false){ const F=G.fa,ai=F&&F.ai&&F.ai[p.id];if(!ai||p.foreign)return 0;const K=Object.keys(ai).filter(k=>ai[k]&&faAiOk(+k,p,ai[k])),uo=faOfferLive(p.id)?F.offers[p.id]:null;if(K.length+(uo?1:0)<2)return 0;
  const W={};for(const k of K)W[k]=faWorth(team(+k),p);let n=0;
  for(let r=0;r<rounds;r++)for(const k of K){let best,behind;if(byScore){const rivals=K.filter(j=>j!==k).map(j=>({tid:+j,...ai[j]}));if(uo)rivals.push({tid:G.user,...uo});const score=Math.max(0,...rivals.map(o=>faScore(p,o))),unit=faScore(p,{tid:+k,annual:1,years:ai[k].years});if(unit<=0)continue;best=score/unit;behind=faScore(p,{tid:+k,...ai[k]})<=score;}else{best=Math.max(uo?uo.annual:0,...K.filter(j=>j!==k).map(j=>ai[j].annual));behind=ai[k].annual<=best;}
    if(behind){const raw=Math.min(W[k],best*1.02),na=byScore?Math.min(Math.floor(W[k]/5)*5,round5(raw)):round5(raw);if(na>ai[k].annual){if(!(WORLD_BUILD>0)){const o2={...ai[k],annual:na};if(!faAiCapOk(+k,p,o2)||faFundsCheck(p,o2,+k))continue;}ai[k].annual=na;n++;}}}return n;}
/* Shared existing signing-roll slot, including a confirmed final round. */
function faTrySign(p,offers,pr){if(R()<pr)faSign(p,offers);}
function faDay(day){ _faPC={k:null,g:null,pay:new Map(),dep:new Map()}; try{ faDayRun(day); }finally{ _faPC=null; } } /* 입찰 캐시는 하루 입찰 동안만(01_rules faPC) */
function faDayRun(day){if(faDecisionBlock())return;
  const F=G.fa; const since=day-F.openDay;
  /* 우리 구단 이름의 AI 제안은 없어야 한다: 이직해 온 구단의 전임 단장이 낸 제안이 남아 있으면, 단장 모르게 그 조건으로 계약돼 버린다 */
  if(!G.unemp&&F.ai)for(const id in F.ai){ if(F.ai[id]&&F.ai[id][G.user])delete F.ai[id][G.user]; }
  /* 협상 시작일: 미리 낸 제안에 에이전트가 답한다 */
  if(day===F.openDay&&!G.unemp){ const pre=Object.keys(F.offers||{}).filter(id=>!(F.neg&&F.neg[id])); const L=[]; for(const id of pre){ const p=G.players[id]; if(!p||p.team!=null)continue; const o=F.offers[id]; try{ const r=faNegotiate(+id,{annual:o.annual,years:o.years,...(o.terms?{terms:o.terms}:{}),...(o.lock?{lock:o.lock}:{})}); L.push(`${p.name}: ${r.msg}`); }catch(e){} }
    if(L.length)mail('운영팀',`미리 낸 FA 제안 ${L.length}건에 답이 왔습니다`,L.join('\n\n'),{kind:'FA',imp:true,acts:[{l:'FA 시장',a:'go',v:'transfer:fa'}]}); }
  if(day===F.openDay){ const mine=F.pool.filter(id=>G.players[id]&&G.players[id].faFrom===ME()&&G.players[id].team==null); stop('FA',`오늘부터 모든 구단과 FA 협상이 열립니다.${mine.length?` 우리 FA ${mine.length}명(${mine.slice(0,4).map(id=>G.players[id].name).join(', ')}${mine.length>4?' 등':''})에게 다른 구단도 제안할 수 있습니다.`:''} 영입·계약 → FA 시장에서 조건을 제시하세요.`); }
  F.warned=F.warned||{};
  if(day>=F.openDay)faTgtPick();
  if(day===F.openDay)try{ faRoomHint(); }catch(e){}
  if(day===F.openDay&&!G.unemp){ const top=F.pool.map(id=>G.players[id]).filter(p=>p&&p.team==null&&p.faFrom!==G.user).sort((a,b)=>ovr(b)-ovr(a)).slice(0,5);
    if(top.length)mail('스카우트팀장',`FA 시장 개장: 주요 선수 ${top.length}명`,top.map((p,i)=>`${i+1}. ${p.name} (${posLabel(p)}, ${p.age}세, ${p.faGrade}등급, 원소속 ${tshort(p.faFrom)}) · 요구 연 ${money(p.ask.annual)} ${p.ask.years}년`).join('\n')+faMoodTxt(top)+'\n\n관심 선수로 별표를 해 두면 다른 구단이 제안할 때 바로 알려 드립니다.',{kind:'FA',acts:[{l:'FA 시장',a:'goWork',v:'FA시장'}]}); }
  /* 찾는 구단이 없으면 요구액이 매주 내려간다(최초 요구의 40%까지) */
  /* cafe 11-23 market engine (owner: competition only pushes the price up; with no demand the player keeps lowering to find any club). live = an AI offer that still passes faAiOk (faPruneAi) or our live offer.
     live: the weekly move toward the market price may only raise the ask; no live bidder: it may only lower it, and after 3 dry weeks the floor drops from the old 40-75% of the first ask to the real fallback, max(MIN_SAL, faResv) (veteran pride floor kept).
     F.dry[id] = consecutive weeks with no live bidder. All of it is gated off in buildWorld (old rule there) */
  if(since>0&&since%7===0)faWeek(since);
  for(const id of [...F.pool]){
    const p=G.players[id]; if(!p||p.team!=null)continue;if(faFinalSettle(p,day))continue;
    faPruneAi(id); const ai=F.ai[id]||(F.ai[id]={}); const nA0=Object.keys(ai).length; const rz=faRzOn()&&!p.foreign, rzI=rz?(faRzS().it[id]||{}):null;
    const po=ovr(p);
    for(const t of G.teams){ if((t.id===G.user&&!G.unemp)||ai[t.id]||rz&&rzI[t.id])continue; const own=t.id===p.faFrom;
      /* 애매한 선수는 원소속 구단도 서두르지 않는다: 시장 반응을 본 뒤(협상 50일 이후) 낮춰 부른다 */
      if(own&&po<50&&since<50)continue;
      let it=faInterest(t,p); if(!own)it*=po<52?.35:.7; const tg=faTgt(t,p); if(it>0&&R()<it*(tg?.3:.1)*(rz?1.6:1)){ /* raise market: interest is only a first step, so clubs register it a bit more often (same single draw) */ const w=faWorth(t,p)*(own&&po<50?.65:1); const bid=w*(tg?rnd(.92,1):rnd(.8,.95)); /* 구단은 자기 평가액으로 부른다. 요구액은 하한일 뿐(평가가 요구보다 높으면 더 낸다) */ const B0={annual:round5(Math.max(bid,Math.min(p.ask.annual*(tg?rnd(1.02,1.2):rnd(.92,1.15)),w))),years:own&&po<50?(p.age<=30?2:1):clamp(p.ask.years+ri(-1,0)+(p.age<=28&&po>=62&&R()<.3?1:0)+(p.age<=29&&po>=64&&(tg||own)&&R()<.5?1:0),p.age<=31?2:1,p.age<=29&&po>=64?6:p.age<=28&&po>=62?5:4)}; if(rz){ faRzInterest(p,t,B0,day); } else { ai[t.id]=B0; { const B=ai[t.id], ag=agentOf(p), r=offScore(B)/(faWantFor(p,t.id)*.97); agOfferRel(ag,r,t.id,p.name,p.id); if(r<1){ B.rounds=1; B.d0=day; } } } /* AI 입찰도 사용자 제안과 같은 표로 친분이 오르내리고, 요구에 못 미치면 1라운드로 센다(계약 1단계) */ } } /* 서른 안팎까지는 보통 2년 이상 보장한다(1+1 포함) */
    if(rz)faRzDaily(p,day); else if(!(WORLD_BUILD>0)&&Object.keys(ai).length>nA0)faBidUp(p); /* raise market: interest first, openings and raises spread over days (42c) */ /* cafe 11-23: a new bid starts the bidding war the same day (AI vs AI too), not only on the weekly step */
    if(!G.unemp&&(F.offers[id]?F.offers[id].rej:F.neg&&F.neg[id]&&F.neg[id].cutO))faRejRevive(p); /* 거절했던 우리 제안이 지금 요구를 채우거나 다른 구단 조건보다 나으면 다시 비교한다(제보 11-19) */
    const live=faOfferLive(id);
    if(p.faFrom!==G.user&&!G.unemp&&!live&&!F.warned[id]&&((G.shortlist||[]).includes(id)||mreqOpen('fa').some(r=>r.data&&r.data.pid===id))&&Object.keys(ai).some(k=>+k!==G.user)){ F.warned[id]=1; const k0=Object.keys(ai).find(k=>+k!==G.user); stop('FA',`관심 FA ${p.name}에게 ${tname(+k0)}이(가) 제안했습니다(연 ${money(ai[k0].annual)} · ${ai[k0].years}년). 잡으려면 서둘러 조건을 제시하세요.`,id); }
    if(p.faFrom===ME()&&!live&&!F.warned[id]&&Object.keys(ai).some(k=>+k!==G.user)){ F.warned[id]=1; const k0=Object.keys(ai).find(k=>+k!==G.user); stop('FA',`우리 FA ${p.name}에게 ${tname(+k0)}이(가) 먼저 제안했습니다. 잡으려면 FA 시장에서 조건을 제시하세요.`,id); }
    const uo=F.offers[id]; const offersNow=()=>{ const L=Object.entries(ai).map(([tid,o])=>({tid:+tid,annual:o.annual,years:o.years})); if(live)L.push({tid:G.user,annual:uo.annual,years:uo.years,...(uo.terms?{terms:uo.terms}:{})}); return L; };
    let offers=offersNow(); if(live)faAgentPing(id);
    if(!offers.length)continue;
    /* 대어: 시장 확인 라운드를 다 돌기 전에는 사인하지 않는다. 마지막 라운드에 다른 구단이 올린 조건(시장 보고에 쓴 값)으로 다시 모아 결정한다(검수 11-09r) */
    const mk=agMk(p); if(mk&&!mk.done){ agShopTick(p,mk,ai,day); if(!mk.done){ if(rz&&faRzDlDue(id,day)&&!faFinalRecord(id))withRng(rngHash('faRzDl',id,day),()=>faSign(p,offersNow())); continue; } offers=offersNow(); } /* raise market: the agent's deadline ends the report rounds too (own stream, main R() calls unchanged) */
    const ng=F.neg&&F.neg[id];
    const pr=mk&&mk.done?1:(.04+since*.006+(offers.length>=2?.04:0)+(p.ask.annual<500?.03:0))*(ovr(p)>=52||offers.length>=2?1:.45)+(ng&&ng.deal?.35:ng&&ng.hot?.08:0);
    faTrySign(p,offers,rz?faRzPr(p,day,pr):pr); /* raise market: no decision while raises are still coming in (same single R() draw) */
  }
}
function faWeek(since){ const F=G.fa; const nw=!(WORLD_BUILD>0); if(nw)F.dry=F.dry||{}; for(const id of F.pool){ const p=G.players[id]; if(!p||p.team!=null)continue; faPruneAi(id); if(!faRzOn())faBidUp(p); const live=Object.keys(F.ai[id]||{}).length>0||faOfferLive(id); if(nw){ if(live)delete F.dry[id]; else F.dry[id]=(F.dry[id]||0)+1; }  if(!p.foreign){ const tg=faAsk(p).annual, mid=round5((p.ask.annual+tg)/2); p.ask.annual=!nw?mid:live?Math.max(p.ask.annual,mid):Math.min(p.ask.annual,mid); } /* 매주 지금 시장가(남은 비슷한 FA 수·구단들의 빈자리)로 절반쯤 다가간다: 비슷한 선수가 계약해 빠지면 오르고, 원하던 구단이 채우면 내린다 */ const ai=F.ai[id]||{}; const nb=Object.keys(ai).filter(k=>+k!==p.faFrom).length+(faOfferLive(id)&&p.faFrom!==G.user?1:0); if(nb>=2){ const a0=p.ask0||p.ask.annual; const na=round5(Math.min(a0*1.2,p.ask.annual*1.05,Math.max(a0,faTop()))); if(na>p.ask.annual)p.ask.annual=na; continue; } /* 외부 구단이 둘 이상 붙으면 요구액이 오른다(최초 요구의 120%까지): 인기 있는 선수만 몸값이 뛴다 */ if(Object.keys(ai).length||faOfferLive(id))continue; /* 선수가 거절한 우리 제안은 남은 제안으로 보지 않는다 */ const a0=p.ask0||p.ask.annual; const fl=p.age<=33?clamp(.4+(ovr(p)-52)*.04,.4,.75):.4; /* 주전급은 요구액이 덜 떨어진다(커뮤니티 피드백 11-11: 보상금 부풀리기 뒤 헐값 재계약) */ const dry=nw&&!p.foreign&&(F.dry[id]||0)>=3, lo=dry?Math.max(MIN_SAL,faResv(p)):Math.max(a0*fl,MIN_SAL); const na=round5(dry?lo+(p.ask.annual-lo)*.65:Math.max(lo,p.ask.annual*faRzCut(id))); /* 3+ dry weeks: a third of the gap to the floor each week, so a player nobody wants reaches his real fallback by the close */ if(na<p.ask.annual){ p.ask.annual=na; if(since>=35)p.ask.years=Math.min(p.ask.years,since>=50&&p.age>=33?1:2); } } if(nw&&since>=SNT_MAIL)sntMail(); if(nw)try{ faRzPitch(); }catch(e){} }
/* 선수가 제안을 비교하는 점수: 연봉·기간, 원소속 구단 정(애착·기분), 우리 구단과의 협상 분위기·에이전트 친분, 에이전트 거래 실적.
   에이전트 시장 보고도 이 점수로 '누가 앞서는지'를 말한다(보고와 결과가 어긋나지 않게) */
function faScore(p,o){ const ag=agNeg(p); const lk=ag.self?2:1; const home=1.08+(ag.self?.04:0)+((p.pers?p.pers.loy:10)-10)/100*lk+((p.mor??60)-60)/300; const ng=G.fa&&G.fa.neg&&G.fa.neg[p.id]; /* 본인 협상: 원소속 구단 정과 애착을 두 배로 본다(에이전트가 없으면 시장보다 마음이 앞선다) */
  const relK=agRel(ag,o.tid)-50; const relF=1+relK/1000*(ag.size==='big'?2:1)*(ag.style==='rel'?2:1); const U=ME(); /* 친분은 구단마다(계약 1단계): 모든 구단 제안에 같은 식으로 곱한다 */ /* 야인 때 전 구단(이제 AI) 제안에 단장 친분·하드 모드 벌점을 얹지 않는다 */
  if(o.tid===U&&ng&&ng.closed)return -1;
  return o.annual*(1+.06*(o.years-1))*(o.tid===p.faFrom?home:1)*(o.tid===U&&ng?(ng.deal?1.06:ng.hot?1.02:1)*(.9+ng.mood/500):1)*relF*(1+agDealBonus(ag,o.tid)*.25)*faAppeal(p,o.tid,o).f*domFaPull(p,o.tid)*(o.tid===U&&HARD()?.85:o.tid===U&&SOFT()?1.05:1); /* 구단 매력: 명성·우승 가능성·출전 기회·연고. 하드 모드: 우리 제안은 8% 덜 끌린다 */ }
/* 고향 팀으로 온 FA: 팬과 구단주에게 명분이 선다. 우리 구단은 기사(팬 여론)·구단주 신뢰 +1(33세 이상 귀향은 +2), 다른 구단은 인기 조금 */
function homeReturn(p,tid,h){ h=h||homeTie(p,tid); /* h: 소속을 바꾸기 전에 구한 판정(바꾼 뒤엔 친정 여부가 사라진다, 검수 11-09s) */ if(!h)return null; const n=h.vet?2:1;
  if(tid===G.user&&!G.unemp){ const t=team(G.user); news('FA',`고향 팀으로 돌아온 ${p.name}`,`${h.sch} 출신 ${p.name}이(가) ${h.vet?'선수 생활의 마지막을 ':''}고향 ${t.city} 팀 ${tname(G.user)} 유니폼을 입습니다.${h.first?' 처음 지명받은 친정이기도 합니다.':''} 지역 팬들이 반기고 있습니다.`,n,{ref:p.id});
    t.trust=clamp(t.trust+n,0,100); note('구단주',`고향 선수 ${p.name} 영입을 구단주가 반깁니다. 구단주 신뢰 상승.`); }
  else { const t=team(tid); if(t)t.pop=clamp(t.pop+.003*n,.7,1.5); if(h.vet||ovr(p)>=58)wire('FA',`${p.name}, 고향 팀 ${tshort(tid)}로 (${h.sch} 출신)`,{ref:p.id,tid}); }
  story(p,`고향 팀 ${tname(tid)}로 (${h.sch} 출신)`); return h; }
function faBestOf(p,offers){ let b=null,bs=-1; for(const o of offers){ const s=faScore(p,o); if(s>bs){bs=s;b=o;} } return b; }
/* faScore를 항목별로 푼 값(곱하면 faScore와 같다): 계약에서 밀린 까닭을 사용자에게 그대로 알려 주는 데 쓴다. 식을 바꾸면 faScore와 함께 바꾼다(규칙 점검이 둘을 맞춰 본다) */
function faScoreParts(p,o){ const ag=agNeg(p); const lk=ag.self?2:1; const home=1.08+(ag.self?.04:0)+((p.pers?p.pers.loy:10)-10)/100*lk+((p.mor??60)-60)/300; const ng=G.fa&&G.fa.neg&&G.fa.neg[p.id]; const U=ME(); const A=faAppeal(p,o.tid,o);
  return {money:o.annual*(1+.06*(o.years-1)),home:o.tid===p.faFrom?home:1,neg:o.tid===U&&ng?(ng.deal?1.06:ng.hot?1.02:1)*(.9+ng.mood/500):1,rel:1+(agRel(ag,o.tid)-50)/1000*(ag.size==='big'?2:1)*(ag.style==='rel'?2:1),deal:1+agDealBonus(ag,o.tid)*.25,appeal:A.f,ap:A.parts,dom:domFaPull(p,o.tid),hard:o.tid===U&&HARD()?.85:o.tid===U&&SOFT()?1.05:1}; }
/* 같은 돈이어도 선수가 그 구단(B)을 우리(M)보다 더 쳐 주는 까닭들(faScoreParts 두 개): [비율 차이, 이름]. 실패 안내(faLostWhy)와 협상실의 다른 구단 조건 안내가 같은 표를 쓴다 */
function faWhyW(M,B){ const W=[]; if(B.home/M.home>1.005)W.push([B.home/M.home-1,'원소속 구단에 남고 싶은 마음']);
  { const d=B.appeal/M.appeal-1; if(d>.005){ const lab=l=>l.startsWith('명성')?'명성':l.startsWith('연고')||l.startsWith('고향')?'연고':l, mv={}, bv={}; for(const [l,v] of M.ap)mv[lab(l)]=(mv[lab(l)]||0)+v; for(const [l,v] of B.ap)bv[lab(l)]=(bv[lab(l)]||0)+v; const ks=[...new Set([...Object.keys(mv),...Object.keys(bv)])].filter(k=>(bv[k]||0)-(mv[k]||0)>=.01).sort((x,y)=>((bv[y]||0)-(mv[y]||0))-((bv[x]||0)-(mv[x]||0))); W.push([d,`그 구단의 매력${ks.length?`(${ks.slice(0,3).join('·')})`:''}`]); } }
  if(B.rel/M.rel>1.005)W.push([B.rel/M.rel-1,'에이전트와 그 구단의 친분']); if(B.deal/M.deal>1.005)W.push([B.deal/M.deal-1,'에이전트의 그 구단 계약 실적']); if(M.neg<.995)W.push([1/M.neg-1,'우리와의 협상 분위기']); if(B.dom/M.dom>1.005)W.push([B.dom/M.dom-1,'독주하는 구단을 꺼리는 마음']); if(M.hard<1)W.push([1/M.hard-1,'하드 모드 불이익']); return W; }
/* 우리 제안이 비교 끝에 밀린 까닭(제보 11-19: 금액은 우리가 가장 높았는데 다른 구단과 더 낮은 금액에 계약하고, 안내는 '밀렸습니다'뿐).
   돈이 모자랐으면 그렇게, 돈은 앞섰는데 졌으면 무엇이 얼마나 더 컸는지와 같은 기간에 앞서려면 필요했던 연봉을 적는다. 계약 직전(소속을 바꾸기 전)에 부른다.
   now: 시장 보고에 쓰는 현재형(금액은 우리가 높은데 뒤질 때만) */
function faLostWhy(p,mine,best,now){ try{ if(!p||!mine||!best||mine.tid===best.tid)return ''; const sm=faScore(p,mine), sb=faScore(p,best); if(!(sm>0)||!(sb>0))return ''; const M=faScoreParts(p,mine), B=faScoreParts(p,best);
  const my=mine.terms?termsTxt(mine.terms,true):`${mine.years}년 연 ${money(mine.annual)}`, pc=x=>Math.max(1,Math.round(Math.abs(x)*100));
  if(now&&sm>=sb)return '';
  if(sm>=sb)return ` 우리 제안(${my})과 선수 평가가 거의 같았고(차이 4% 안), 선수가 마지막에 그쪽을 골랐습니다.`; /* 시장 확인 없는 선수는 마지막 선택에 ±4% 흔들림이 있다(모든 구단 같은 규칙) */
  const need=Math.ceil(mine.annual*sb/sm/5)*5, needTxt=mine.terms?'':` ${mine.years}년 계약이면 연 ${money(need)} 이상이어야 앞섰습니다.`;
  if(now&&M.money<B.money)return ''; /* 시장 보고(now): 돈이 모자란 경우는 에이전트가 이미 상대 조건을 말한다 */
  if(M.money<B.money*.995&&M.money*sb/sm<=B.money*1.005)return ` 우리 제안(${my})은 금액·기간에서 밀렸습니다.${needTxt}`; /* 돈 차이가 전부일 때 */
  const W=faWhyW(M,B);
  W.sort((x,y)=>y[0]-x[0]); const why=W.slice(0,3).map(w=>`${w[1]}(${pc(w[0])}%)`).join(', ');
  if(now)return ` 금액은 단장님 제안이 더 높지만${why?`, 선수는 ${why}을(를) 더 크게 봅니다`:' 선수 평가에서는 밀립니다'}.${mine.terms?'':` ${mine.years}년 계약이면 연 ${money(need)} 이상이어야 앞섭니다.`}`;
  if(M.money>=B.money)return ` 우리 제안(${my})이 금액으로는 더 좋았지만${why?`, 선수는 ${why}을(를) 더 크게 봤습니다`:' 선수 평가에서 밀렸습니다'}.${needTxt}`;
  return ` 우리 제안(${my})은 금액·기간에서 밀렸고${why?`, ${why}도 그쪽이 앞섰습니다`:''}.${needTxt}`; }catch(e){ return ''; } }
/* AI 구단 FA 계약도 KBO 관행대로 계약금 + 연봉으로 나눈다(카페 11-13 dddddd: 연봉 40억 노장 FA는 보상금이 60억이라 아무도 못 데려간다).
   보상금은 직전 '연봉'(계약금 제외) 기준이라, 계약금 비중이 클수록 다음 FA 때 보상금이 줄어든다. 총액은 같다(계약금은 계약할 때 구단 현금에서 바로 나가고, 상한에는 연평균으로 들어간다) */
function aiFaSplit(p,best){ const y=Math.max(1,best.years||1), annual=Math.max(MIN_SAL,best.annual), tot=annual*y, o=ovr(p); if(tot<600)return {annual,bonus:0};
  const bs=(o>=60?.45:o>=55?.38:.28)*(y===1?.7:1), target=round5(tot*bs), an=round5(Math.max(MIN_SAL,(tot-target)/y)); return an>=annual?{annual,bonus:0}:{annual:an,bonus:tot-an*y}; } /* 연봉을 반올림한 나머지를 계약금으로 잡아 보장 총액을 보존 */
function aiFaBonus(p,best){ const y=Math.max(1,best.years||1), B=aiFaSplit(p,best); if(!B.bonus)return;
  const sy=ctSeason(); p.sal=B.annual; p.ctT=p.team; p.capB={a:Math.round(B.bonus/y),until:sy+y-1,b:B.bonus,pd:-1}; p.ctB={b:B.bonus,sy}; const t=team(p.team); if(t)t.faBDue=(t.faBDue||0)+B.bonus; } /* AI 계약금은 다음 결산 지출로 잡는다 */
/* 지급할 수 있는 최대 현금보상액을 정산될 때까지 묶는다. 구버전 prev 누락은 선수에서 읽되 상태를 바꾸지 않는다. */
function faCompReserve(tid){ return sum((G.comp||[]).filter(c=>c.to===tid&&c.stage!=='done').map(c=>{ const p=G.players[c.pid], prev=Number.isFinite(c.prev)?c.prev:p?(p.faPrevSal??p.sal??0):0; return Math.round(prev*((COMP[c.grade]||{}).cash||0)); })); }
function faRosterFull(tid){ return rosterN(tid)>=ROSTER_MAX||rosterProj(tid)>=ROSTER_MAX; }
/* 구단주 FA 자금은 지금 실제로 계약할 수 있는 선수에게만 요청한다. 후보·직접 보고·재설득이 같은 자격을 쓴다. */
function faSupportTargetWhy(p,tid=G.user){ if(tid===G.user&&G.unemp)return '단장으로 재임 중일 때 요청할 수 있습니다.'; if(!(G.fa&&G.fa.open&&!G.fa.closed)||G.day>grantFaEnd())return 'FA 시장이 열려 있을 때만 요청할 수 있습니다.'; if(!p||p.team!=null||!p.ask||!(G.fa.pool||[]).includes(p.id))return '지금 계약할 수 있는 FA 선수가 아닙니다.'; if(tid!==p.faFrom&&faOutN(tid)>=faCapLimit())return '이번 겨울 외부 FA 영입 한도를 모두 썼습니다.'; if(faRosterFull(tid))return rosterFullMsg(tid); return ''; }
function faSupportCap(p,annual=p.ask.annual,tid=G.user){ const s=sponSeason(),X=postCapOut(tid,s),c=capPayWith(tid,p.id,annual,s,X.ids.size?X.ids:null); return {s,cap:c.cap,pay:c.tot,room:c.room,ok:c.tot<=c.cap,postOut:X.amt}; }
function faFundsCheck(p,o,tid=G.user){ const t=team(tid); if(!t||!p||!o||tid!==ME()&&!t.indie)return null; const bonus=o.terms?(o.terms.bonus||0):tid!==ME()?aiFaSplit(p,o).bonus:0; const comp=tid!==p.faFrom?Math.round((p.faPrevSal??p.sal??0)*((COMP[p.faGrade]||{}).cash||0)):0; const need=bonus+comp; const ear=tid===ME()&&!t.indie?faGrantGap(p.id):0, cash=spendable(tid)+ear+(p.faFrom!==tid&&typeof champFundReserve==='function'?champFundReserve(tid):0); if(need<=0||cash>=need)return null; /* 구단주가 이 선수 몫으로 낸 영입 자금은 전액 이 선수에게 쓸 수 있다: 예산 여유가 마이너스면 지원 한도에 더한 돈이 그 구멍에 먼저 묻혀 가용자금이 반만 늘었다(피드백 11-18) */
  const gr=tid===ME()?faGrantOpen(p.id):0; return {ok:false,funds:true,need,cash,msg:`FA 계약 자금 부족 · 계약금 ${money(bonus)}과 보상금 ${money(comp)}(최대 현금 보상)에 ${money(need)}이 필요하지만 가용자금은 ${money(cash)}입니다${gr?`(구단주 영입 자금 ${money(gr)} 포함)`:''}. 계약금을 줄이고 연봉으로 돌리면 당장 필요한 돈이 줄어듭니다. 미결 보상금은 정산될 때까지 유보합니다.`}; }
/* 이 선수 몫으로 받은 구단주 FA 영입 자금(주문·요청 승인, 아직 목적 미달성) */
function faGrantOpen(pid,tid=G.user){ if(G.unemp)return 0; const sy=sponSeason(); return sum((G.grants||[]).filter(g=>g&&g.ok&&g.st==='open'&&g.pur&&g.pur.k==='fa'&&g.pur.pid===pid&&(g.tid??G.user)===tid&&faGrantSeason(g)===sy&&(g.until==null||G.day<=g.until)&&!(G.fa&&G.fa.closed)).map(g=>g.amt||0)); }
/* 영입 자금 가운데 가용자금에 아직 안 잡힌 몫: 지원금은 지원 한도·목표에 더해지는데, 예산 여유가 마이너스면 그 구멍을 먼저 메워 spendable()이 덜 늘어난다 */
function faGrantGap(pid){ const e=faGrantOpen(pid); if(!(e>0))return 0; const b=budget(), rg=b.roomGoal, rc=b.roomCap; const got=(Math.max(0,rg)-Math.max(0,rg-e))+(Math.min(0,rc)-Math.min(0,rc-e)); return Math.max(0,Math.round(e-got)); }
/* 구단주 FA 영입 자금 액수: 연봉 기준(base)에 더해, 요구 조건(계약금 + 최대 현금 보상금)을 지금 가용자금으로 못 내는 만큼까지(연봉 기준의 두 배까지). 주문해 놓고 계약금을 못 내 결재가 막히던 문제(피드백 11-18) */
function faGrantComp(p){ try{ return p&&p.faFrom!==G.user?Math.round((p.faPrevSal??p.sal??0)*((COMP[p.faGrade]||{}).cash||0)):0; }catch(e){ return 0; } }
function faGrantAmt(p,base){ let short=0, comp=0; try{ comp=faGrantComp(p); short=faBonusDemand(p,p.ask.annual,p.ask.years)+comp-spendable(G.user); }catch(e){} return round5(clamp(Math.max(base,short),base,Math.max(base*2,base+comp))); } /* cafe 452 (11-26): the request may cover the FA compensation too (was capped at 2x the salary, so a C-grade veteran with a 32억 compensation could never be afforded even after approval). A bigger request still has lower approval odds (ownOdds) */
function faAiCapOk(tid,p,o){ if(!o)return true; const B=o.terms?{annual:o.terms.annual,bonus:o.terms.bonus||0}:aiFaSplit(p,o), a=B.annual+Math.round(B.bonus/Math.max(1,o.years||1)), s=sponSeason(), X=postCapOut(tid,s), sk=X.ids.size?X.ids:null; const c=aiCapTake(tid,capPayWith(tid,p.id,a,s,sk).tot,capPayWith(tid,null,null,s,sk).tot); return !c||!c.hard; } /* 포스팅 신청 선수는 떠날 선수로 본다: 사용자 faCapCheck와 같은 규칙(구단주 승인 11-19) */
/* FA 보상 기준 연봉: 직전 연봉 협상에서 요구액을 넘겨 올려 준 몫은 빼고(41_salary_talks salCompCap) */
function faCompBase(p){ return p.salCompCap&&p.salCompCap.y===G.year?Math.min(p.sal,p.salCompCap.a):p.sal; }
const FA_SIGN_RETRY=new WeakMap();
function faSign(p,offers){if(!p||!G.fa||!(G.fa.pool||[]).includes(p.id))return;const C=_faPC,game=G,source=FO_RNG,signature=JSON.stringify([G.day,offers]),book=FA_SIGN_RETRY.get(game)||new Map(),prior=book.get(p.id),values=prior&&prior.market===G.fa&&prior.source===source&&prior.signature===signature?prior.values.slice():[],undo=settlementUndo();let i=0;_faPC=null;
  FO_RNG=()=>{if(i<values.length)return values[i++];const v=(source||FO_RNG0)();values.push(v);i++;return v;};
  try{const r=faSignRun(p,offers),rec=(G.fa.results||[]).find(x=>x.id===p.id&&x.to===p.team);if(rec&&!(G.fa.pool||[]).includes(p.id)&&typeof champFundUse==='function')champFundUse(rec.to);book.delete(p.id);if(!book.size)FA_SIGN_RETRY.delete(game);return r;}
  catch(e){undo();worldReset();_chronGame=null;_chronIds=null;_chronSources=null;book.set(p.id,{market:G.fa,source,signature,values});FA_SIGN_RETRY.set(game,book);throw e;}
  finally{FO_RNG=source;if(C){C.k=null;_faPC=C;}}}  /* 계약 중에는 입찰 캐시를 끄고, 끝나면 비운다 */
/* 우리 제안이 지금 실제로 계약까지 갈 수 있는지: 사인 관문(faSignRun)과 같은 검사(외부 FA 한도·정원·계약 자금). 막히면 그 이유, 아니면 ''.
   시장 보고·우선 제안·라스트 룩·사인 관문이 같은 판정을 쓴다(제보 11-19: 보고는 '가장 좋다'인데 관문에서 말없이 빠져 계약도 안내도 없었다) */
function faUserBlock(p,o){ if(!p||!o||G.unemp)return ''; if(faOutBlocked(G.user,p))return `외부 FA 영입 한도(${faCapN()}명)를 채웠습니다.`; if(faRosterFull(G.user))return rosterFullMsg(G.user); const f=faFundsCheck(p,o,G.user); if(f)return f.msg; const cc=faCapCheck(p,o); return cc&&!cc.ok?cc.msg:''; } /* 상한 결재까지 같은 판정(사인 관문의 faCapCheck): 제안 뒤 연봉 합계가 늘면 보고에서도 막힌 제안으로 본다 */
function faSignRun(p,offers){
  { const uo=G.unemp?null:offers.find(o=>o.tid===G.user), why=uo?faUserBlock(p,uo):''; if(why){ offers=offers.filter(o=>o!==uo); if(G.fa.offers[p.id]){ delete G.fa.offers[p.id]; stop('FA',`${p.name} 측이 계약을 결정하는 날 우리 제안은 계약할 수 없는 상태여서 비교에서 빠졌고, 제안을 거둬들였습니다. ${why} 사정이 풀리면 협상실에서 다시 제안할 수 있습니다.`,p.id); } } } /* 막힌 우리 제안을 말없이 빼면 선수가 '제시함'으로 남아 기다리다 계약 실패로 끝났다(제보 11-19). AI 제안은 faPruneAi가 같은 검사로 정리한다 */
  offers=offers.filter(o=>!faOutBlocked(o.tid,p)&&!faRosterFull(o.tid)&&!faFundsCheck(p,o,o.tid)&&(o.tid===ME()||faAiCapOk(o.tid,p,o))); if(!offers.length)return; /* 정식 선수가 꽉 찬 구단은 계약할 수 없다(검수 11-09r) */
  let capC=null; { const uo=G.unemp?null:offers.find(o=>o.tid===G.user); if(uo){ capC=faCapCheck(p,uo); if(capC&&!capC.ok){ offers=offers.filter(o=>o!==uo); delete G.fa.offers[p.id]; stop('FA',`${p.name} 측이 우리 조건에 사인하려 했지만 구단주 결재가 나지 않아 제안을 거둬들였습니다. ${capC.msg}`,p.id); capC=null; if(!offers.length)return; } } } /* 사인 직전에 구단주가 그때 연봉 합계로 다시 본다: 여러 FA에게 동시에 낸 제안이 하나씩은 통과해도 합치면 한도를 넘는다(사용자 11-13) */
  let best=null,bs=-1; const shop=agShopN(p)>0; const ng=G.fa&&G.fa.neg&&G.fa.neg[p.id]; const U=ME(); /* 야인이면 G.user는 전 구단(이제 AI) 번호: 사용자 몫 처리·소식은 ME() 기준(검수 11-14) */
  for(const o of offers){ if(o.tid===U&&ng&&ng.closed)continue; const sc=faScore(p,o)*(shop?1:rnd(.96,1.04)); if(sc>bs){bs=sc;best=o;} } /* 대어는 시장 보고 결과대로 결정한다 */
  if(!best)best=offers.find(o=>o.tid!==U); if(!best)return; /* 우리와 협상을 접은 선수는 우리 제안만 남아 있어도 사인하지 않는다 */
  if(!(WORLD_BUILD>0)&&best.tid!==U&&best.tid!==p.faFrom&&!best.snt){ const ru=Math.max(0,...offers.filter(o=>o.tid!==best.tid).map(o=>o.terms?o.terms.annual+Math.round((o.terms.bonus||0)/Math.max(1,o.years||1)):o.annual)); if(ru>best.annual){ const na=Math.min(Math.ceil(ru/5)*5,Math.max(best.annual,faWorth(team(best.tid),p))), o2={...best,annual:na}; if(na>best.annual&&faAiCapOk(best.tid,p,o2)&&!faFundsCheck(p,o2,best.tid))best=o2; } } /* cafe 11-23: an outside AI club that wins on fit (agent, appeal) still matches the runner-up's money up to its own worth, so the price reflects the competition. The home club keeps its home discount (the player chose to stay for less: faScore home factor, 11-09r). No RNG */
  const lostWhy=(()=>{ const mine=G.unemp?null:offers.find(o=>o.tid===G.user); return mine&&best.tid!==G.user&&!(ng&&ng.closed)?faLostWhy(p,mine,best):''; })(); /* 소속을 바꾸기 전에(구단 매력은 그때 선수단으로 본다) */
  try{ agDealAdd(p,best.tid,best.annual); if(p.ask0&&best.annual<p.ask0*.8)p.agBad=G.year; const ag=agentOf(p); agRelAdd(ag,5,`${p.name} 계약`,best.tid); agMemSet(ag,best.tid,'ok',p.id); for(const o of offers)if(o.tid!==best.tid)agRelAdd(ag,1,`${p.name} 끝까지 경쟁`,o.tid); }catch(e){} /* 계약한 구단 +5, 끝까지 제안한 구단 +1: 사용자·AI 같은 규칙 */
  try{ const L=domLead(); if(L&&best.tid!==L.tid&&(p.faFrom===L.tid||offers.some(o=>o.tid===L.tid))&&domFaMul(team(best.tid),p)>1)domLog('outbid',p.id); }catch(e){} /* 독주 구단의 FA·노린 FA를 경쟁 구단이 가져감 */
  { const X=postCapOut(best.tid,sponSeason()); if(X.amt>0)(G.capPostX=G.capPostX||[]).push({tid:best.tid,s:X.s,pid:p.id,pend:X.list}); } /* 포스팅 신청 선수를 뺀 결재로 데려온 FA: 무산되면 그 시즌 초과 면제(capPostAllow) */
  let ht=null; try{ ht=homeTie(p,best.tid); }catch(e){} const from=p.faFrom; p.team=best.tid; p.sal=Math.max(MIN_SAL,best.annual); p.yrs=best.years; p.cyrs=best.years; p.faC=true; p.ext=false; p.faN=faPriorN(p)+1; p.lastFA=stoveY(); /* 같은 겨울 계약은 1월에 해도 그 시즌 회차 */ p.faPrevGrade=p.faGrade;
  termsClear(p); { const per=period(); p.faTrY=per==='season'||per==='post'?G.year+1:sponSeason(); } /* 다음 시즌 개막까지 트레이드 금지(faSignLock) */ const BT=best.tid===U&&best.terms?best.terms:null; if(BT){ p.sal=Math.max(MIN_SAL,BT.annual); termsApply(p,BT,'fa',ctSeason()); } else if(best.tid!==U){ aiFaBonus(p,best); aiNtcGive(p,best.years); try{ sqSignFix(p,'fa',best.years); }catch(e){} } /* AI grants the status promise the player asks (30b_squad_status) */ /* 야인 때 전 구단 계약도 AI처럼 계약금으로 나눈다 */
  const rec={id:p.id,name:p.name,from,to:best.tid,annual:BT?BT.annual+Math.round((BT.bonus||0)/best.years):best.annual,years:best.years,grade:p.faGrade,kind:p.ask0&&best.annual<p.ask0*.6?'cheap':'sign',day:G.day,ask0:p.ask0||null,...(BT?{terms:BT}:{})};
  { const bn=p.ctB&&p.ctB.sy===ctSeason()?(p.ctB.b||0):0, tx=bn>0?`${best.years}년 총액 ${money(p.sal*best.years+bn)}(계약금 ${money(bn)} · 연봉 ${money(p.sal)})`:`${best.years}년 연 ${money(p.sal)}`; story(p,`${best.tid===from?'FA 잔류':'FA 이적'} · ${tname(best.tid)} ${tx}`,'move'); } /* 계약금으로 나눈 계약은 총액도 적는다: 연봉만 적으면 우리 제안보다 훨씬 싸게 간 것처럼 보였다(제보 11-19) */
  if(best.tid!==from){ try{ gmInc(best.tid,'fa'); if(rec.annual*best.years>=6000)gmInc(best.tid,'faBig'); }catch(e){} /* 단장 프로필: 외부 FA, 총액 60억 이상은 대형 */ if(G.fa){ G.fa.outN=G.fa.outN||{}; G.fa.outN[best.tid]=(G.fa.outN[best.tid]||0)+1; }
    if(best.tid===G.user&&!G.unemp&&faOutN(G.user)>=faCapN()){ const gone=Object.keys(G.fa.offers).map(Number).filter(x=>x!==p.id&&G.players[x]&&G.players[x].faFrom!==G.user); gone.forEach(x=>delete G.fa.offers[x]); /* 외부 FA 한도를 채웠다: 남은 외부 FA 제안은 효력이 없다 */
      if(gone.length)stop('FA',`외부 FA 영입 한도(${faCapN()}명)를 채웠습니다. 다른 구단 FA에게 낸 제안 ${gone.length}건(${gone.map(x=>G.players[x].name).join(', ')})은 효력이 없어 거둬들였습니다. 우리 FA 잔류 협상은 계속할 수 있습니다.`); }
    if(best.snt)sntAfter(p,from,best,rec); /* sign-and-trade (09c): no FA compensation, small cash to the home club, trade record and lock */
    else try{ compStart(p,from,best.tid,rec); }catch(e){ console.error('FA 보상 시작 실패',e); } /* 목록에 들어간 건은 compDaily가 마무리한다 */
  }
  if(best.tid!==from)try{ homeReturn(p,best.tid,ht); }catch(e){} /* 고향 팀 귀향(11-09d) */
  if(capC&&best.tid===U)capOwnerOk(capC,`FA ${p.name} 계약`);
  const uo0=G.fa.offers[p.id]; const userOffered=!!uo0; const whyLost=!uo0?'':uo0.rej?' 우리 제안은 선수가 이미 거절한 조건이었습니다.':faOutBlocked(G.user,p)?` 우리 구단은 외부 FA 영입 한도(${faCapN()}명)를 채워 계약할 수 없었습니다.`:lostWhy||' 우리 제안은 밀렸습니다.';
  delete G.fa.offers[p.id]; G.fa.pool=G.fa.pool.filter(x=>x!==p.id); G.fa.results.unshift(rec); prFA(rec); try{ faRzAfterSign(rec,p); }catch(e){} try{ if(rec.to===U&&from!==U&&rec.annual>=700)ivRequest('fa_sign',{pid:p.id}); else if(from===U&&rec.to!==U&&rec.annual>=500)ivRequest('fa_lost',{pid:p.id}); }catch(e){} if(rec.snt)mvLog('트레이드',p,from,rec.to,`사인 앤 트레이드 · ${ctRecShort(rec)} · ${mvTradeNote(rec.to,from,rec.snt.ret)}`,rec.annual*rec.years,mvTr()); else mvLog('FA',p,from,rec.to,`${from===rec.to?'잔류 ':''}${ctRecShort(rec)}`,rec.terms?ctRecMoney(rec).tot:rec.annual*rec.years);
  const tx=rec.terms?`${termsTxt(rec.terms,true)} · ${ctRecMoney(rec).txt}`:`${rec.years}년 연 ${money(rec.annual)}`;
  const prevU=!G.unemp&&G.fa&&G.fa.prevU!=null&&from===G.fa.prevU&&from!==U&&rec.to!==from; /* 이직·경질 전 맡았던 구단의 FA: 보상은 그 구단 몫이라 '우리 제안이 밀렸다'로만 알리지 않는다(사용자 제보 11-14) */
  const t=rec.snt?sntTxt(p,rec):rec.to===U?(from===U?`${p.name}와(과) 잔류 계약했습니다. ${tx}.`:`FA ${p.name}을(를) 영입했습니다. ${tx}.${rec.compPlayer?` 보상선수로 ${rec.compPlayer}이(가) 떠났습니다.`:''}${rec.compCash?` 보상금 ${money(rec.compCash)}.`:''}`)
    :prevU?`전 소속 구단 FA ${p.name}(${rec.grade}등급)이(가) ${tname(rec.to)}와(과) 계약했습니다(${rec.years}년 연 ${money(rec.annual)}). 보상(${rec.compPlayer?`보상선수 ${rec.compPlayer}, `:''}${rec.compCash?`보상금 ${money(rec.compCash)}`:'보상선수 또는 보상금'})은 원소속 ${tname(from)}이(가) 받습니다.${userOffered?whyLost:''}`
    :from===U?`${p.name}이(가) ${tname(rec.to)}와(과) 계약했습니다(${rec.years}년 연 ${money(rec.annual)}).${rec.compPlayer?` 보상선수로 ${rec.compPlayer}을(를) 받았습니다.`:''}${rec.compCash?` ${rec.grade}등급 보상금 ${money(rec.compCash)}을(를) 받았습니다(결산에 반영).`:''}`
    :`${tname(rec.to)}이(가) FA ${p.name}(${p.faGrade}등급)을 ${rec.years}년 연 ${money(rec.annual)}에 잡았습니다.${whyLost}`;
  if(rec.to===U)addLog(t);
  if(rec.to===U||from===U||userOffered||prevU)stop('FA',t,p.id); else if(rec.snt)wire('트레이드',t,{ref:p.id,tid:rec.to}); else if(rec.grade!=='C'||rec.annual>=500)wire('FA',t,{ref:p.id,tid:rec.to});
  delete p.faFrom; delete p.ask; milLate(p,p.team);
}
/* AI 제안이 지금도 유효한가: 영입 한도·정원·샐러리캡·관심(faInterest가 0이면 새로 입찰하지 않을 구단)을 다시 본다(검수 11-08: 계약할 수 없는 구단의 제안이 몸값을 올리고 마감 때 계약까지 됨) */
function faAiOk(tid,p,o){ if(tid===G.user&&!G.unemp)return false; /* 전임 단장의 AI 제안은 우리 구단 이름으로 남지 않는다 */ return !faOutBlocked(tid,p)&&!faRosterFull(tid)&&faInterest(team(tid),p)>0&&faAiCapOk(tid,p,o)&&(!o||!faFundsCheck(p,o,tid)); }
function faPruneAi(id){ const ai=G.fa&&G.fa.ai&&G.fa.ai[id]; const p=G.players[id]; if(!ai||!p)return; for(const k of Object.keys(ai))if(!faAiOk(+k,p,ai[k]))delete ai[k]; }
/* 이미 닫힌 옛 FA 시장에 고립된 미계약 선수 복구: 은퇴 추첨 없이 무적 시장에 한 번만 편입한다. */
function faClosedFix(){ const F=G.fa; if(!F||!F.closed||!Array.isArray(F.pool))return 0; let n=0; const keep=[];
  for(const id of F.pool){ const p=G.players[id]; if(!p||p.team!=null)continue; if(p.foreign||p.prospect||p.ovsWait){ keep.push(id); continue; }
    toFree(p,'FA 미계약 · 무적 시장 복구'); if(F.offers)delete F.offers[id]; if(F.ai)delete F.ai[id]; n++; }
  F.pool=keep; return n; }
/* 1-25 close: a rejected offer of ours still signs when it beats what the player would really get instead (cafe 11-22 follow-up).
   With AI bids on the table faSign simply compares ours with them; otherwise the fallback in faClose order: the home cheap re-sign, the payroll-floor club's deal, else the free-agent ask. No randomness */
function faCloseFloorOk(p,uo,aiN,cheapOk,low,floorDeal){ if(aiN)return true; const sU=faScore(p,{tid:G.user,...uo}); if(cheapOk)return sU>=faScore(p,{tid:p.faFrom,annual:low,years:p.age<=28?2:1}); const fd=floorDeal(); return fd?sU>=faScore(p,fd):uo.annual>=freeAsk(p); }
function faClose(){ if(faDecisionBlock())return;
  const F=G.fa; if(!F)return; if(F.closed){ faClosedFix(); return; } let cheap=0, gone=0, floorN=0;
  for(const id of F.pool)faPruneAi(id);
  for(const id of [...F.pool]){ const p=G.players[id]; if(!p||p.team!=null)continue;if(faFinalSettle(p,G.day,true)&&p.team!=null)continue;
    faPruneAi(id); /* 앞선 계약으로 정원이 찬 구단의 제안은 선수마다 다시 정리(검수 11-09r) */ const ai=F.ai[id]||{}; const offers=Object.entries(ai).map(([tid,o])=>({tid:+tid,annual:o.annual,years:o.years})).filter(o=>!faOutBlocked(o.tid,p));
    const from=p.faFrom, H=faHomeCheap(p), low=H.low;
    const mk=agMk(p); const ready=!mk||mk.done||mk.round>=mk.need&&(!mk.ll||G.day>mk.ll.until); if(mk&&ready)mk.done=true;
    { const n=G.unemp||F.offers[id]?null:F.neg&&F.neg[id]; if(n&&n.cutO&&!faOutBlocked(G.user,p)){ n.closed=false; ctReset(n); delete n.fold; n.counter=null; n.mood=Math.max(n.mood,45); F.offers[id]={...n.cutO,rej:true}; delete n.cutO; } } /* a broken-off talk's last offer gets the same close look as a rejected one (cafe 11-22 follow-up) */
    const cheapOk=ready&&H.ok;
    const floorDeal=()=>{ const fl=floorOf(G.year); const lt=G.teams.filter(x=>x.id!==ME()&&x.id!==from&&capPay(x.id)<fl&&rosterN(x.id)<ROSTER_MAX&&!faOutBlocked(x.id,p)).sort((a,b)=>capPay(a.id)-capPay(b.id))[0]; return ready&&lt&&(p.age<=35||!WORLD_BUILD&&!retireVetRule(p))&&ovr(p)>=42?{tid:lt.id,annual:round5(Math.max(low,Math.min(p.ask.annual,(fl-capPay(lt.id))*.6))),years:p.age<=31?2:1}:null; }; /* 연봉 하한을 채워야 하는 구단의 마감 계약(아래) */
    { const uo=G.unemp?null:F.offers[id]; if(uo&&!faOutBlocked(G.user,p)&&(!uo.rej||(WORLD_BUILD?faScore(p,{tid:G.user,...uo})>=faScore(p,{tid:from,annual:low,years:p.age<=28?2:1}):faCloseFloorOk(p,uo,offers.length,cheapOk,low,floorDeal))))offers.push(Object.assign({tid:G.user},uo)); } /* rejected user terms still sign at close if they beat the real fallback: the home cheap deal when it exists, else the free-agent ask (cafe 11-22) */ /* 선수가 거절한 조건은 마감 때도 계약되지 않는다. 다만 원소속 구단 헐값 계약(아래)보다 나은 제안을 두고 더 나쁜 조건으로 가지는 않는다(제보 11-19) */
    if(ready&&offers.length){ faSign(p,offers); if(p.team!=null)continue; } /* 정원·결재 등으로 계약하지 못하면 미계약 후속 처리까지 진행한다. */
    /* 원소속 AI 구단이 쓸모를 인정하면 헐값 계약으로 붙잡는다(실제 2025년 하주석 1년 1억1천만원 등). 20대는 1+1처럼 2년으로 묶는 경우가 많다 */
    if(cheapOk){ faSign(p,[{tid:from,annual:low,years:p.age<=28?2:1}]); if(p.team===from){ const r=F.results[0]; if(r&&r.id===p.id){ r.kind='cheap'; } cheap++; wire('FA',`${p.name}, 원소속 ${tname(from)}와(과) ${p.yrs}년 연 ${money(low)} 헐값 계약`,{tid:from,ref:p.id}); continue; } }
    /* 연봉 하한에 못 미치는 구단은 남은 FA로 채운다 */
    { const fd=floorDeal(); if(fd){ faSign(p,[fd]); if(p.team===fd.tid){ floorN++; continue; } } }
    if(!(WORLD_BUILD>0)&&from!==ME()&&sntClose(p))continue; /* cafe 11-23: sign-and-trade before the player goes unsigned (09c). AI home club only; our FA needs our answer (sntYes). The agent's market check (ready) is about comparing offers, and this player has none */
    /* 카페 11-23 마인2라: 우리 제안이 있었는데 계약 없이 은퇴·무적이 되면 까닭을 알린다(난수 없음) */
    { const uo=G.unemp?null:F.offers[id]; if(uo){ const fa=freeAsk(p), why=faOutBlocked(G.user,p)?`이번 겨울 외부 FA 영입 한도(${faCapN()}명)를 채웠습니다.`:!ready?'선수가 시장 확인을 끝내지 못한 채 시장이 닫혔습니다.':uo.rej&&uo.annual<fa?`선수가 이미 거절한 조건(${uo.years}년 연 ${money(uo.annual)})이었고, 마감 때 받아들일 최소 조건(연 ${money(fa)})에도 못 미쳤습니다.`:(faUserBlock(p,{tid:G.user,...uo})||'계약 조건을 맞추지 못했습니다.');
      stop('FA',`${p.name}에게 제안해 두었지만 FA 시장이 닫힐 때까지 계약하지 못했습니다. ${why} ${p.name}은(는) ${(p.age<=35||!retireVetRule(p))&&ovr(p)>=33?(WORLD_BUILD?'무적 선수로 남습니다(선수 시장에서 다시 영입할 수 있습니다).':'미계약 FA로 남습니다. 시장에서 다시 영입할 수 있고, 다른 구단 출신이면 보상금 규정이 그대로 적용됩니다.'):'은퇴합니다.'}`,id); } }
    /* 아무도 찾지 않은 선수: 유니폼을 벗는다 */
    F.pool=F.pool.filter(x=>x!==id);
    p.agBad=G.year; /* 미계약은 나쁜 협상: 다음 겨울에 에이전트를 바꾸기도 한다 */ if((p.age<=35||!retireVetRule(p))&&ovr(p)>=33){ const fl=WORLD_BUILD?null:{from,g:p.faGrade||'C',prev:p.faPrevSal??p.sal??0,d0:G.day,ask0:(p.ask&&p.ask.annual)||0,fr:faFringe(p)?1:0}; /* fr: 1군 언저리 미계약 FA(30세 이상은 한 시즌 넘게 못 구하면 은퇴, freeYear) */ mvLog('FA 미계약',p,from,null,fl?'FA 시장 종료 · 미계약 FA':'FA 시장 종료 · 무적 선수'); /* 저니맨(11-20 사용자): 36세 이상도 은퇴 기준에 안 걸리면 무적 선수로 다른 구단을 기다리고, 아무도 데려가지 않으면 새해에 은퇴한다(freeYear) */ toFree(p,fl?'FA 미계약':'FA 미계약 · 무적 선수'); if(fl){ fl.ask0=Math.max(fl.ask0,freeAsk(p)); p.faLeft=fl; wire('FA',`${p.name}(${p.age}세)은(는) 계약하지 못한 채 미계약 FA로 남습니다. 데려가는 구단은 ${tshort(from)}에 ${fl.g}등급 보상금을 냅니다.`,{tid:from,ref:p.id}); } /* owner 11-26 (real KBO): an unsigned FA stays an FA, grade compensation still applies; the ask falls over time (faLeft, 44_free_agents) */ gone++; continue; } /* 2년 동안 다른 구단을 기다린다 */
    wire('FA',`${p.name}(${p.age}세)이(가) 새 팀을 찾지 못하고 은퇴했습니다.`,{ref:p.id}); if(from===ME())note('FA',`우리 구단 출신 FA ${p.name}이(가) 계약하지 못하고 은퇴했습니다.`);
    { let rec=null; try{ rec=retireRecord(p); }catch(e){} try{ p.team=from; obFromPlayer(p,rec); p.team=null; }catch(e){} } dropP(id); gone++; } /* 정상 은퇴와 같이 통산 기록·명예의 전당 심사 */
  F.closed=true; F.cheapN=cheap; F.retN=gone;
  note('FA',`FA 시장이 사실상 끝났습니다. 스프링캠프 전까지 계약하지 못한 선수 중 ${cheap}명은 원소속 구단과 헐값 계약했고, ${floorN?`${floorN}명은 연봉 하한을 채워야 하는 구단과 계약했고, `:''}${gone}명은 무적 선수로 남거나 은퇴했습니다. 무적 선수는 풀린 해 다음 해까지(두 번째 새해를 맞기 전) 계약하지 못하면 은퇴합니다.`); }
/* 1월 10일: 우리 구단 출신 미계약 FA가 있으면 알린다 */
function faUnsignedNote(){ const F=G.fa; if(!F||F.closed)return; const L=F.pool.map(id=>G.players[id]).filter(p=>p&&p.team==null&&p.faFrom===ME()); if(!L.length)return;
  stop('FA',`우리 구단 출신 미계약 FA ${L.length}명: ${L.map(p=>`${p.name}(요구 ${p.ask.years}년 연 ${money(p.ask.annual)})`).join(', ')}. 스프링캠프 전날(1월 24일)까지 계약하지 못하면 원소속 구단이 헐값에 다시 잡거나 연봉 하한을 채워야 하는 구단이 데려갈 수 있습니다. 그마저 없으면 35세 이하로 기량이 남은 선수는 무적 선수로 남고(2년 안에 계약하지 못하면 은퇴), 나머지는 은퇴합니다. 잡으려면 FA 시장에서 제안하세요.`); }
/* 다른 구단의 예비 FA 대우: 팀 연봉 상위 핵심이고 붙잡을 생각이 있으면 프리미엄을 얹는다(돈 사정이 나쁘면 못 한다) */
/* 연봉 여유가 있는 AI 구단은 잘한 선수 연봉을 후하게 올려 준다(연봉 목표에서 모자란 만큼, 최대 +35%). 보류 선수 연차별 상한(preCap)은 넘지 않는다 */
function aiPayGen(p){ if(p.newSal==null||p.foreign||p.faC||p.ext)return; const t=team(p.team); if(!t)return; const k=faRoomPush(t); if(k<=1)return; let w=0; try{ const h=seasonTotal(p,G.year,'1군'); w=h?warOf(h,p):0; }catch(e){} if(w<.8)return;
  const cap=p.svc<faSvc(p)?Math.max(p.sal,preCap(p)):Math.max(p.sal,700); p.newSal=round5(Math.min(cap,p.newSal*(1+(k-1)*.9*clamp(w/2,.4,1)))); }
function aiPreFA(p){ if(!preFA(p)||p.newSal==null)return; const t=team(p.team); if(!t||t.cash<-3000||p.age>=33)return;
  const ps=domestic(p.team).filter(q=>!q.ys); const rk=ps.filter(q=>ovr(q)>ovr(p)).length+1; if(rk>8||ovr(p)<52)return;
  if(p.newSal<preCap(p)){ R(); /* 예전 무작위 판정 자리: 난수 순서만 지킨다 */ if(!aiPreFAWant(t,p,rk))return; p.newSal=preFAPremium(p,p.newSal); p.mor=clamp((p.mor??60)+3,0,100); p.prem=G.year; } }
/* 예비 FA 웃돈을 줄까(AI 판단 점검 #6): 사용자가 웃돈 버튼을 누를 때 따지는 것과 같다. 다시 잡을 뜻이 있는 선수(계획에 맞는 나이·팀 내 순위)에게만 준다.
   긴축은 주지 않는다. 유망주 수집은 28세 이하 상위 5위만. 우승 도전·흥행은 상위 8위, 그 밖은 상위 5위 */
function aiPreFAWant(t,p,rk){ const pl=planOf(t); if(pl==='tight')return false; if(pl==='build')return p.age<=28&&rk<=5; return rk<=(pl==='win'||pl==='star'||t.mode==='contend'?8:5); }
/* AI도 같은 다음 시즌 규정으로 재계약 명단을 정리한다. 새로 발견한 위반은 주 난수를 쓰지 않는다. */
/* 외국인 계약 종료는 구단의 운영 주체와 무관하게 같은 이동·권리·국내 시장 처리를 따른다. */
function fForeignEnd(p,tid,free){ if(!p||p.team!==tid)return null;free=!!(free||p.fRel);const mkt=free&&ovr(p)>=50&&p.age<=34;if(tid===ME())addLog(`외국인 선수 ${p.name}와(과) 재계약하지 않았습니다(${!free?'보류권 유지: 5년간 국내 다른 구단 입단 불가':mkt?'보류권 해제: 다른 구단과 계약 가능':'보류권은 풀었지만 국내에서 찾는 구단이 없어 해외로 떠났습니다'}).`);
  mvLog('외국인 계약 종료',p,tid,null,!free?'재계약 결렬 · 보류권 유지(5년)':mkt?'재계약 결렬 · 보류권 해제 · 다른 구단과 계약 가능':'재계약 결렬 · 보류권 해제 · 국내 활동 종료');delete p.ovsOffer;if(free)foResRelease(p,tid);
  if(mkt){delete p.newSal;delete p.fInc;delete p.fRel;delete p.fleft;delete p.fCtY;delete p.fMulti;delete p.kept;termsClear(p);p.team=null;p.e1=false;p.fsrc='agent';p.fday=G.day;p.fpub=G.day;p.fExitD=G.day;p.ask=round5(fAsk(p));p.ask0=p.ask;G.fmarket=Array.from(new Set((G.fmarket||[]).concat(p.id)));wire('외국인',`${tshort(tid)}, ${p.name} 보류권 해제. 다른 구단과 계약 가능`,{tid,ref:p.id});}else{if(!free)foResAdd(p,tid);dropP(p.id);}return {free,mkt}; }
function fAiReOut(w,free){return fForeignEnd(w,w.team,free);}

function fAiRePrune(tid,sy){ const before=foreignOf(tid).filter(x=>x.foreign==='용병'),weak=[...before].sort((a,b)=>ovr(a)-ovr(b))[0];
  /* 기존 보장 연봉 초과 분기의 난수 한 자리는 그대로 소비한다. 새 인센티브·정원 위반은 고정 해시로 판단한다. */
  const oldCap=(fNewBonus(tid)?100*USD:0)+Math.round(F_TOTAL_CAP*(lgRuleNow().fcap||1)*fEcoK())+10*USD*sum(playersOf(tid).filter(x=>x.foreign==='용병').map(x=>x.rsy||0));
  const oldOver=sum(before.map(x=>x.sal))>oldCap,draw=oldOver&&weak&&ovr(weak)>=55&&weak.age<=33?R():null;
  for(let n=0;n<before.length;n++){ const L=fReRoster(tid,sy),f=fYBInfo(tid,L,sy); if(!f.over&&!f.mix)break; const yb=L.filter(x=>x.foreign==='용병'),np=yb.filter(x=>x.isP).length,kind=np>=f.max?true:yb.length-np>=f.max?false:null;
    const w=yb.filter(x=>kind==null||x.isP===kind).sort((a,b)=>ovr(a)-ovr(b))[0]; if(!w)break; const q=G.players[w.id],v=n===0&&weak&&w.id===weak.id&&draw!=null?draw:hn('fReRule'+sy+':'+tid,w.id); fAiReOut(q,ovr(q)>=55&&q.age<=33&&v<.5); } }
function contractStart(){
  const ended=[], foreignEnd=[], aiSal=[];
  for(const p of Object.values(G.players)){
    if(p.team==null||p.joinY>G.year)continue;
    if(p.foreign&&p.fy>G.year)continue; /* 12월 1일 계약해 다음 시즌부터 뛰는 외국인은 재계약 심사 대상이 아니다(검수 11-09zl) */
    if(p.foreign&&p.fCtY>G.year)continue; /* 같은 겨울 해외 제안을 막고 이미 확정한 다음 시즌 계약 */
    if(p.foreign&&p.fMulti>G.year){ p.rsy=(p.rsy||0)+1; continue; } /* 2년 계약 중인 외국인은 이번 겨울 재계약 없이 같은 연봉(커뮤니티 요청 11-07) */
    if(p.foreign){ p.newSal=newSalary(p); if(p.team===ME())foreignEnd.push(p.id); else { const pf=perfOf(seasonTotal(p,G.year,'1군'),p.isP); if(p.age>=35||pf==null||pf<52||ovr(p)<(p.foreign==='아시아'?48:54)){ fForeignEnd(p,p.team,!!p.fRel); } /* 재계약하지 않으면 우리와 같이 보류권을 남긴다(검수 11-09zzb) */ /* 성적이 평범하거나 국내 주전급보다 약한 외국인은 놓고 시장에서 더 나은 선수를 찾는다 */ else { p.sal=p.newSal; p.rsy=(p.rsy||0)+1; p.fCtY=G.year+1; if(p.foreign==='용병')fAiRePrune(p.team,G.year+1); } } continue; }
    if(p.faC)continue;
    if(p.ctEnd==null&&p.lastFA!=null)p.ctEnd=G.year; /* 예전 저장본: 끝난 FA 계약 연봉이 그대로 남아 있으면 한 번 시장가로 */
    p.newSal=newSalary(p); if(p.team===ME())ended.push(p.id); else /* 야인이면 전 구단도 AI가 처리(검수 11-09zx) */ { aiPreFA(p); aiPayGen(p); aiSal.push(p); } /* AI 연봉 협상은 올해 협상 기준(G.contract.y)이 선 뒤에(계약 2단계) */
  }
  G.contract={y:G.year,tid:G.user,ended,foreignEnd,foreignDrop:[],released:[],done:false}; for(const id of foreignEnd)initPers(G.players[id]); salTalkInit();
  for(const p of aiSal){ let r=null; try{ r=aiSalNeg(p); }catch(e){} if(r&&r.st==='hold'&&p.team!==G.user)holdStart(p,r.sal,r.ask,true); else { p.sal=Math.max(MIN_SAL,r?r.sal:p.newSal); delete p.newSal; } } /* AI도 같은 요구·판정으로 협상하고, 차이가 크면 미계약(계약 2단계) */
  /* AI 구단: 기량이 크게 떨어진 고액 연봉 베테랑은 정리한다 */
  for(const t of G.teams){ if(t.id===ME())continue; /* 야인 기간에는 AI가 맡은 전 소속 구단도 정리한다 */ for(const p of domestic(t.id)){ if(p.age>=32&&retO(p)<VET_REL_O&&p.sal>=800&&!p.ys){ wire('방출',`${tname(t.id)}, 베테랑 ${p.name} 방출`,{tid:t.id,ref:p.id}); const c=relCost(p).tot; payOut(t.id,c,'rel'); /* 일반 방출과 같은 보장계약 정산(검수 11-09g) */ if(relGoFree(p))toFree(p,`${tname(t.id)}에서 방출`,c); else retireOut(p,`${tname(t.id)}에서 방출된 뒤 은퇴`); } } }
  for(const t of G.teams) if(t.id!==ME()) trimRoster(t.id,60);
  for(const t of G.teams)fAiReYB(t.id,G.year+1); /* 카페 11-21: AI 아시아쿼터 재계약 → 일반 외국인 */
  refreshFMarket(12,99);
  if(!G.unemp){ stop('연봉',`연봉 협상이 시작되었습니다. 국내 선수 ${ended.length}명의 구단 산정안(직전 시즌 성적 기준)과 외국인 선수 ${foreignEnd.length}명의 재계약안이 올라왔습니다. 1월 31일까지 계약하세요.`); if(G.mail[0])G.mail[0].auto=foreignEnd.length?['sal','fre']:['sal']; }
}
/* 외국인 재계약: 잘한 선수는 더 달라고 한다. 3명 총액 한도(400만 달러 + 재계약 연차당 10만 달러)를 넘으면 확정할 수 없다 */
/* 계약 대상 시즌의 실제 잔류 명단. 합의·제시 조건은 복사본에 반영해 조회가 저장을 바꾸지 않는다. */
function fReRoster(tid,sy,C=G.contract){ const active=C&&!C.done&&(C.tid??G.user)===tid&&C.y+1===sy,FE=new Set(active?C.foreignEnd||[]:[]),FD=new Set(active?C.foreignDrop||[]:[]); return foreignOf(tid).filter(p=>!FD.has(p.id)&&!(p.joinY>sy)).map(p=>{ if(!FE.has(p.id)||p.fCtY>=sy)return p; const agreed=!!(C.fre&&C.fre[p.id]&&C.fre[p.id].ok),inc=p.fInc||0,opt=inc>0?{a:inc,from:sy,until:sy,c:optCrit(p)}:agreed?null:p.opt; return {...p,sal:p.newSal??p.sal,rsy:(p.rsy||0)+1,opt,ctT:opt?tid:p.ctT}; }); }
function fReCapInfo(){ const C=G.contract; return C?fYBInfo(G.user,fReRoster(G.user,C.y+1,C),C.y+1):null; }
function fReMixBad(){ const f=fReCapInfo(); return !!(f&&f.mix); }
/* 우리 아시아쿼터 선수를 재계약 때 일반 외국인으로(카페 11-21 전자포·구단주 보충): KBO 일반 외국인 슬롯은 국적 제한이 없다. 일반 외국인 재계약이 되면 아시아쿼터 상한 대신 일반 규정(3명 정원·구성·총액 한도)을 따르고, 아시아쿼터 자리는 비어 다른 선수를 데려올 수 있다.
   요구액은 일반 외국인 재계약 산정(newSalary)과 일반 외국인 몸값(fAsk) 가운데 큰 쪽: 아시아쿼터 상한이 없어지니 일반 외국인 수준으로 다시 부른다. 다음 시즌 일반 외국인 자리가 비어야만 한다. 난수 없음 */
function fYBReAsk(p){ const v=Object.assign({},p,{foreign:'용병',kept:null}); return round5(Math.max(newSalary(v),fAsk(v,perfOvr(p,2)??ovr(p)))); }
function fReYBErr(tid,p,sy,L0){ if(!p||p.foreign!=='아시아'||p.team!==tid)return '아시아쿼터 선수가 아닙니다.'; const ns=fYBReAsk(p), L=(L0||foreignOf(tid)).filter(x=>x.id!==p.id).concat([Object.assign({},L0?(L0.find(x=>x.id===p.id)||p):p,{foreign:'용병',sal:ns,opt:null})]), f=fYBInfo(tid,L,sy);
  if(f.n>f.max)return `다음 시즌 일반 외국인이 이미 ${f.max}명이라 외국인 슬롯으로 재계약할 수 없습니다. 먼저 한 명과 결별하세요.`; if(f.mix)return f.mix+'.'; if(f.over)return `일반 외국인 연봉 총액 한도를 ${money(f.over)} 넘어 외국인 슬롯으로 재계약할 수 없습니다(요구 ${money(ns)}).`; return ''; }
/* 우리: 재계약 기간에 바꾼다(합의는 처음부터). 아직 확정 전이면 되돌릴 수 있다 */
function fReToYB(id){ const C=G.contract, p=G.players[id]; if(!C||C.done||!p||p.team!==G.user||!C.foreignEnd.includes(id))return '재계약 기간이 아닙니다.'; if(C.foreignDrop.includes(id))return '이미 결별하기로 한 선수입니다.';
  if(p.foreign==='용병'&&p.fAsiaRe===C.y){ const L=fReRoster(G.user,C.y+1,C).filter(x=>x.id!==id); if(L.some(x=>x.foreign==='아시아'))return '다음 시즌 아시아쿼터 자리가 이미 찼습니다. 아시아쿼터로 되돌릴 수 없습니다.'; p.foreign='아시아'; p.newSal=p.fAsiaNs??p.newSal; delete p.fAsia; delete p.fAsiaRe; delete p.fAsiaNs; if(C.fre)delete C.fre[id]; delete p.fInc; return `${p.name}을(를) 다시 아시아쿼터로 재계약합니다. 요구액 ${money(p.newSal)}.`; }
  const e=fReYBErr(G.user,p,C.y+1,fReRoster(G.user,C.y+1,C)); if(e)return e; const ns=fYBReAsk(p); p.fAsiaNs=p.newSal; p.foreign='용병'; p.fAsia=1; p.fAsiaRe=C.y; p.newSal=ns; if(C.fre)delete C.fre[id]; delete p.fInc; delete p.fout; /* 아시아쿼터 조건의 합의·해외 제안은 새 조건으로 다시 */
  story(p,`${C.y+1}시즌 재계약을 일반 외국인 슬롯으로 진행(아시아쿼터 자리 비움)`,'move'); return `${p.name}을(를) 외국인 슬롯으로 재계약합니다. 일반 외국인 규정이 적용되고 요구액은 ${money(ns)}입니다. 아시아쿼터 자리가 비었습니다.`; }
/* AI(같은 규정): 재계약한 아시아쿼터 선수가 일반 외국인 재계약 기준(능력 54)을 넘고 다음 시즌 일반 외국인 자리·구성·총액이 맞으면 일반 외국인으로 바꾼다. 새 게임 세계 생성 중에는 하지 않는다 */
function fAiReYB(tid,sy){ if(WORLD_BUILD>0||tid===ME())return null; const p=foreignOf(tid).find(x=>x.foreign==='아시아'&&x.fCtY===sy); if(!p||ovr(p)<54||p.age>=35||fReYBErr(tid,p,sy))return null; p.sal=p.newSal=fYBReAsk(p); p.foreign='용병'; p.fAsia=1; story(p,`${sy}시즌 재계약을 일반 외국인 슬롯으로(아시아쿼터 자리 비움)`,'move'); return p; }
/* 마감·이직 인계도 같은 정원·구성·총액에 맞춘다. 과다한 유형에서 비싼 재계약부터 포기한다. */
function fReAutoDrop(C,tid){ const sy=C.y+1; for(let n=0;n<(C.foreignEnd||[]).length;n++){ const L=fReRoster(tid,sy,C),f=fYBInfo(tid,L,sy); if(!f.over&&!f.mix)return f; const yb=L.filter(x=>x.foreign==='용병'),np=yb.filter(x=>x.isP).length,kind=np>=f.max?true:yb.length-np>=f.max?false:null;
    const k=(C.foreignEnd||[]).map(id=>G.players[id]).filter(p=>p&&p.team===tid&&p.foreign==='용병'&&!(C.foreignDrop||[]).includes(p.id)&&(kind==null||p.isP===kind)).sort((a,b)=>(b.newSal??b.sal)-(a.newSal??a.sal))[0]; if(!k)break; (C.foreignDrop=C.foreignDrop||[]).push(k.id); if(tid===G.user)addLog(`다음 시즌 외국인 규정에 따라 ${k.name}와(과)는 재계약하지 않습니다.`); }
  return fYBInfo(tid,fReRoster(tid,sy,C),sy); }
/* 15% 깎아 협상의 합의 확률: 구단 충성심·적응력이 높을수록 받아들이고, 지난 시즌 WAR 3 이상 스타는 잘 받아들이지 않는다.
   성적은 계약 협상이 열린 시즌(C.y) 기준. 1월 1일이 지나도 지난 시즌 성적으로 본다 */
function fReNegChance(p){ const C=G.contract; initPers(p); const y=(C&&C.y)??(period()==='pre'?G.year-1:G.year); const h=seasonTotal(p,y,'1군'); const star=!!(h&&warOf(h,p)>=3);
  return {ch:clamp(.62+(p.pers.loy-10)*.03+((p.adapt||50)-50)/150-(star?.2:0),.1,.9),star}; }
function fReNeg(id){ const C=G.contract; const p=G.players[id]; if(!C||!p||C.done)return ''; if(C.fre&&C.fre[id]&&C.fre[id].ok)return '이미 재계약에 합의한 선수입니다.'; if((C.foreignDrop||[]).includes(id))return '이미 결별하기로 한 선수입니다.'; /* 새 협상 합의와 겹치지 않게(검수 11-06) */ C.fneg=C.fneg||{}; if(C.fneg[id])return '이미 한 번 협상했습니다.'; C.fneg[id]=true;
  const ask=p.newSal; const off=round5(ask*.85); const {ch,star}=fReNegChance(p);
  if(R()<ch){ p.newSal=off; return `${p.name} 측이 ${money(off)}에 동의했습니다. (요구액 ${money(ask)})`; }
  C.foreignDrop.includes(id)||C.foreignDrop.push(id); p.fleft=true; return `${p.name} 측이 거절했습니다. ${star?'일본 구단에서 더 좋은 조건을 받았다고 합니다.':'다른 리그를 알아보겠다고 합니다.'} 결별로 처리됩니다. 보류권은 우리에게 있어 국내 다른 구단에는 갈 수 없습니다.`; }
/* 외국인 재계약 마무리(한 구단): 결별은 보류권 처리, 합의한 인센티브는 계약 옵션으로. 계약 확정과 이직 인계가 같은 처리를 쓴다 */
/* 협상하지 않고 둔 외국인: 해외 제안이 요구액보다 확실히 좋으면 그쪽으로 떠난다(협상하면 그 이상을 줘야 하므로, 방치가 더 싸지 않게) */
function fReIdleOut(p){ const O=foReOut(p); return O&&!O.none&&O.v*.97>p.newSal?O:null; }
function fReFinish(C,tid){ const me=tid===G.user;
  for(const id of C.foreignEnd){ const p=G.players[id]; if(!p||p.team!==tid)continue; if(p.kept&&p.kept.y===C.y&&p.fCtY>=C.y+1)continue; if(p.ovsOffer&&!C.foreignDrop.includes(id)&&!(C.fre&&C.fre[id]&&C.fre[id].ok))continue; /* 미결 해외 제안은 잔류 결정 또는 후임 인계에서 정한다. */
    if(!C.foreignDrop.includes(id)&&!(C.fre&&C.fre[id]&&C.fre[id].ok)){ const O=fReIdleOut(p); if(O){ const rel=(C.fFree||[]).includes(id)||p.fRel; /* 계약에 보류권 해제 조항이 있으면 그대로 지킨다(검수 11-06) */ if(me)addLog(`외국인 선수 ${p.name}이(가) 재계약 협상 없이 ${O.k} 구단 제안(${usdT(O.v)})을 받아들여 떠났습니다(${rel?'계약 조항대로 보류권 해제':'보류권 유지: 5년간 국내 다른 구단 입단 불가'}).`); if(rel)foResRelease(p,tid);else try{ foResAdd(p,tid); }catch(e){} { const lg=O.k==='미국'?'MLB':O.k==='일본'?'NPB':'CPBL'; ovsLeave(p,lg,lg==='MLB'?pick(MLBT):lg==='NPB'?pick(NPBT):'타이베이',1,Math.round(O.v/USD),'외국인'); } /* 해외파 이력에도 남긴다(검수 11-09b) */ continue; } }
    if(C.foreignDrop.includes(id)){fForeignEnd(p,tid,(C.fFree||[]).includes(id)||p.fRel);}
    else { if(p.newSal!=null)p.sal=p.newSal; delete p.newSal; p.rsy=(p.rsy||0)+1; p.fCtY=C.y+1; delete p.fleft; if(p.fInc){ optLedKeep(p); p.ctT=p.team; p.opt={a:p.fInc,from:C.y+1,until:C.y+1,c:optCrit(p)}; delete p.fInc; } else if(C.fre&&C.fre[id]&&C.fre[id].ok){ optLedKeep(p); delete p.opt; } } } }
/* 이직할 때: 떠나는 구단의 남은 연봉 협상은 그 구단(이제 AI)이 정리하고, 새 구단은 이미 연봉을 마친 상태로 시작한다 */
function contractHandOff(oldTid){ const C=G.contract; if(!C||C.done)return; for(const [id,n] of Object.entries(C.neg||{})){ const p=G.players[id]; if(n.st==='arb'&&p&&p.team===oldTid){ p.arbP={club:n.arb.club,player:n.arb.player,tid:oldTid}; n.st='arbOut'; } } /* 조정 신청은 1월 20일 위원회 결정까지 그대로(검수 11-09zzb) */ try{ salTalkClose(true); }catch(e){} /* 사인 거부 선수는 전 구단에서도 미계약으로 남아 holdDaily 일정대로 정리된다(검수 11-09zzb) */
  fReAutoDrop(C,oldTid);
  for(const id of C.ended){ const p=G.players[id]; if(p&&p.team===oldTid&&p.newSal!=null){ p.sal=Math.max(MIN_SAL,p.newSal); delete p.newSal; } }
  fReFinish(C,oldTid); /* 단장이 내린 결별·합의(인센티브 포함)를 그대로 마무리한다 */
  G.contract={y:C.y,tid:null,ended:[],foreignEnd:[],foreignDrop:[],released:[],done:true}; }
function confirmContracts(force){ /* force: 1월 31일 마감·이직 정리(조정도 바로 판정) */
  const C=G.contract; if(!C||C.done)return; if(C.tid!=null&&C.tid!==G.user){ C.done=true; return; } /* 이직 전 구단의 계약은 확정하지 않는다 */
  { const own=id=>{ const p=G.players[id]; return p&&p.team===G.user; }; C.ended=C.ended.filter(own); C.foreignEnd=C.foreignEnd.filter(own); }
  { const f=force?fReAutoDrop(C,G.user):fReCapInfo(); if(f&&f.over>0)return `외국인 ${f.max}명 총액이 한도를 ${money(f.over)} 넘습니다. 한 명과 재계약하지 않거나 금액을 낮춰 협상하세요.`; if(f&&f.mix)return `재계약 선수까지 합치면 ${f.mix}. 한 명과 결별하세요.`; }
  if(!force&&C.neg&&G.day<dnum((C.y??G.year)+1,1,20)&&Object.entries(C.neg).some(([id,n])=>n.st==='arb'&&G.players[id]&&G.players[id].team===G.user))return '연봉조정 중인 선수가 있어 1월 20일 결정이 나온 뒤에 확정됩니다. 그 전에 선수안을 받아들이면 바로 확정할 수 있습니다.'; /* 일괄 확정으로 조정이 앞당겨 끝나지 않게(검수 11-06) */
  salTalkClose();
  for(const id of C.ended){ const p=G.players[id]; if(p&&p.newSal!=null){p.sal=Math.max(MIN_SAL,p.newSal); delete p.newSal;} }
  fReFinish(C,G.user);
  C.done=true; addLog('연봉 계약을 마쳤습니다.');
}
/* 저장 용량: 3시즌 전 2군 기록은 구단별 한 줄로 합치고, 프로 3년차 이상의 아마추어 연도별 기록은 지운다(1군 기록·이야기는 그대로) */
function compactPlayers(){ const y=G.year; let n=0; try{ futAggFix(); }catch(e){}
  for(const p of Object.values(G.players)){
    if(p.hist&&p.hist.length>3){ const old=p.hist.filter(h=>h.lvl==='퓨처스'&&!h.y2&&h.y<y-2); if(old.length>=2){ const by={};
        for(const h of old){ const k=h.t; const m=by[k]=by[k]||Object.assign({},p.isP?ZP:ZB,{y:h.y,y2:h.y,t:h.t,lvl:'퓨처스',obsY:[]}); for(const f in (p.isP?ZP:ZB))m[f]=(m[f]||0)+(h[f]||0); m.obsY=[...new Set(m.obsY.concat(histObsYears(h)))].sort((a,b)=>a-b); m.y=Math.min(m.y,h.y); m.y2=Math.max(m.y2,h.y); m.agg=futAggAdd(m.agg||{},futAggRow(p,h)); }
        const prevAgg=p.hist.filter(h=>h.lvl==='퓨처스'&&h.y2); for(const a of prevAgg){ const m=by[a.t]; if(m){ for(const f in (p.isP?ZP:ZB))m[f]+=(a[f]||0); m.obsY=[...new Set(m.obsY.concat(histObsYears(a)))].sort((a,b)=>a-b); m.y=Math.min(m.y,a.y); m.y2=Math.max(m.y2,a.y2); m.agg=futAggAdd(m.agg,futAggRow(p,a)); if(a.agg&&a.agg.est)m.agg.est=1; } }
        /* 연도별 WAR·wRC+×타석을 그해 기준으로 더해 둔다(합친 줄을 한 해 기준으로 다시 재면 통산이 바뀌었다, 검수 11-17 #209·#210) */
        futLeagueCarry(p,old); /* 원본 연도 행을 없애기 전에 리그 평균의 분자·분모를 보존한다. */
        p.hist=p.hist.filter(h=>!(h.lvl==='퓨처스'&&(old.includes(h)||(h.y2&&by[h.t])))).concat(Object.values(by)); n++; } }
    if(!p.prospect&&(p.amR||p.amObs)){ delete p.amR; delete p.amObs; } /* 아마 경기용 능력·관찰 횟수는 지명 뒤 필요 없다 */ if(p.amY&&!p.prospect&&p.draft&&p.draft.y<y-2){ delete p.amY; n++; }
    if(p.story&&p.story.length>45)p.story.splice(1,p.story.length-45);
  }
  return n; }
/* 결산이 달력 새해로 밀렸으면 이전 시즌의 선수·회계·가을야구를 먼저 닫는다. */
function seasonYearPending(){ return !!(G.ps&&G.sea&&G.sea.y===G.year&&!(G.last&&G.last.y>=G.year)); }
function yearTurn(){ if(seasonYearPending())return false; newYear(); planSup(); ovrSnap(); try{ rhSnap(); rmSnap(); }catch(e){} try{ gmTenYear(); }catch(e){} try{ facAgeYear(); }catch(e){} try{ projSet(); G.projJan={y:G.year,L:G.proj.slice()}; }catch(e){} try{ myCNewYear(); }catch(e){} try{ freeYear(); }catch(e){} try{ stYear(); }catch(e){} try{ gmAgeYear(); }catch(e){} try{ awardsCompact(); }catch(e){} return true; }
function lateYearTurn(){ if(dobj(G.day).y<=G.year||seasonYearPending())return;
  if(G.last&&G.last.y===G.year){if(G.rolled!==G.year){offseason();offseasonMgr();try{stadAI();}catch(e){}}
    if(G.fa&&!G.fa.open&&!G.fa.closed){G.faAnnY=G.year;faAnnounce();}
    if(!G.contract||G.contract.y<G.year){contractStart();aiCapAll();try{aiDebtDump();}catch(e){}capWarnUser();}
  }
  yearTurn();try{personalMonthlyPay();}catch(e){} /* 미뤄진 1월 급여도 새 회계연도에서 한 번 지급한다. */
}
function newYear(){
  if(seasonYearPending())return false;
  try{ potPerfSeason(); }catch(e){} /* 시즌 결산: 성적 보상 잠재력(65_cur_eval, 난수 없음). 시상 확정 뒤·겨울 성장 전 */
  try{ compactPlayers(); }catch(e){}
  try{ gmRelYear(); }catch(e){} try{ relsYear(); }catch(e){} /* 인물 관계도 같은 비율로 되돌림(84b_person_rels) */
  for(const p of Object.values(G.players))p.fat=0; /* 겨울을 지나면 피로는 모두 풀린다 */
  if(G.mgr[G.user]&&G.mgr[G.user].yrs<=0&&!G.mgr[G.user].interim){ const m=G.mgr[G.user]; let gone=[]; try{ if(G.coach)gone=clanLeave(m,G.user,(m.age||0)>=STAFF_RET_AGE?'retire':'expire'); }catch(e){} if(gone.length)addLog(`${m.name} 감독 사단이 함께 떠났습니다: ${gone.join(', ')}`); try{ exMgrAdd(m,G.user); }catch(e){} staffHistory('mgr',m,'계약 만료',G.user); G.mgr[G.user]=null; try{ mreqCloseOld(); }catch(e){} mail('운영팀','감독 계약 종료',`${m.name} 감독과의 계약이 끝났습니다. 개막 전까지 새 감독을 선임해야 합니다.`,{imp:true,kind:'감독',acts:[{l:'감독 후보 보기',a:'goWork',v:'감독'}]}); }
  if(G.mgr[G.user]&&G.mgr[G.user].interim){ G.mgr[G.user]=null; mail('운영팀','감독대행 체제 종료','감독대행 체제가 끝났습니다. 개막 전까지 새 감독을 선임해야 합니다.',{imp:true,kind:'감독',acts:[{l:'감독 후보 보기',a:'goWork',v:'감독'}]}); }
  if(G.tut&&!G.tut.done)G.tut.done=true; /* 비서 업무 안내는 창단 첫해에만 */
  try{ warFreeze(G.year); }catch(e){} /* 능력치가 바뀌기 전에 올해 WAR을 고정 */
  const before={}; for(const p of domestic(G.user))before[p.id]=ovr(p);
  try{ trnYearNote(G.year); }catch(e){} /* 집중훈련 회고는 겨울 성장·노화 전 능력으로 */
  for(const p of Object.values(G.players)){ if(p.devY===G.year){ delete p.devY; continue; } if(p.team!=null||(!p.prospect&&!p.foreign&&!p.fdPool)){ if(p.devQ){ p.gy={y:G.year+1,o:Math.floor(ovr(p)*100+1e-6)/100,pre:1}; /* 남은 분기 몫도 새해 +5 안에 센다(04_growth develop이 이어받는다) */ for(let j=p.devQ.i;j<3;j++)devQApply(p,j); } /* 지난 시즌 남은 분기 몫 정리 */ const B={...p.r}; develop(p); try{ devSplit(p,B); }catch(e){} } } /* 분기 성장: 겨울엔 일부, 나머지는 시즌 중 세 번(04_growth) */ /* 소속 없는 FA·무적 선수도 나이를 먹는다 */ try{ abroadDev(); }catch(e){}
  if(G.draftClass)for(const id of G.draftClass){ const p=G.players[id]; if(p&&p.prospect)dropP(id); }
  draftRefsPrune();
  G.year++; try{ ovlNewYear(); }catch(e){} /* 해외 리그 새 시즌·해외파 올해 기록 미리 만들기 */ try{ trnNewYear(); }catch(e){} try{ posYear(); }catch(e){} syncMinSal(); for(const p of Object.values(G.players))if(!p.foreign&&p.sal>0&&p.sal<MIN_SAL)p.sal=MIN_SAL; /* 군 복무·해외 등 소속이 잠시 비어 있는 선수도 함께 올린다 */
  milNewYear(); delete G.futLn; /* 지난 시즌 2군 라인업을 새 시즌에 보여 주지 않는다(검수 11-09zi) */
  for(const p of Object.values(G.players)){ if(!(p.injOut>0))delete p.injK; delete p.lastStart; delete p.lastApp; delete p.prevApp; } /* 남은 재활 기간은 새해로 그대로 넘긴다(매일 줄어 0이 되면 평소처럼 복귀·재발 위험 처리). 예전에는 45일 이하를 1월 1일에 한꺼번에 지웠다 */
  for(const t of G.teams){ if(t.id!==ME()){ try{ aiYsPrune(t.id); }catch(e){} let up=0; try{ up=Math.max(0,rosterN(t.id,dnum(G.year,9,30))-rosterN(t.id)); }catch(e){} trimRoster(t.id,ROSTER_MAX-up); fillRoster(t.id,56);} /* 우리와 같은 정원(68명): 시즌 중 전역해 돌아올 몫만 비워 둔다(예전 61명, 공략 방지·AI 동등) */ t.rot=0; }
  const added=fillRoster(G.user,ROSTER_MIN); if(added.length)addLog(`정식 선수 최소 인원(${ROSTER_MIN}명)을 맞추려고 선수 ${added.length}명을 등록했습니다.`);
  for(const k in G.lineup){ const p=G.players[G.lineup[k]]; if(!p||p.team!==G.user)delete G.lineup[k]; }
  G.cal=buildCalendar(G.year); G.ps=null; G.camp=null; G.form=null; /* 캠프 부상 효과(G.campInj)는 다른 구단처럼 다음 캠프 시작까지 */ G.draft=null;
  G.sea={y:G.year,rec:G.teams.map(()=>({w:0,l:0,t:0})),months:[],fspend:{},repl:{},asiaRepl:{},mark:null};
  refreshScoutMarket(); if(!G.fmarket||G.fmarket.length<4)refreshFMarket(8); updateModes();
  makeDraftClass();
  if(G.fa&&G.fa.closed)G.fa=null;
  const ch=domestic(G.user).filter(p=>before[p.id]!=null).map(p=>({p,d:ovr(p)-before[p.id]})).sort((a,b)=>b.d-a.d);
  const up=ch.filter(x=>x.d>=2.5).slice(0,3), dn=ch.filter(x=>x.d<=-2.5).slice(-3);
  { const n=rosterN(G.user); if(n>ROSTER_MAX)mail('운영팀','로스터 정원 초과',`신인 합류로 로스터가 ${n}명입니다. 개막 전까지 ${ROSTER_MAX}명 이하로 줄여야 합니다. 선수단 화면의 로스터 정리에서 방출 후보를 볼 수 있습니다.`,{imp:false,kind:'일반',acts:[{l:'로스터 정리',a:'tab',v:'roster'}]}); }
  stop('새해',`${G.year}년이 밝았습니다. 모든 선수가 한 살 먹었습니다.${up.length?` 코치진이 성장을 확인한 선수: ${up.map(x=>x.p.name).join(', ')}.`:''}${dn.length?` 기량이 떨어진 선수: ${dn.map(x=>x.p.name).join(', ')}.`:''} 신인 ${domestic(G.user).filter(isRookie).length}명이 합류했습니다.`);
}
function aiWeekly(){
  const per=period();
  if(per==='season'&&G.day<=foreignDL()) for(const t of G.teams) if(t.id!==ME()) aiForeignReview(t.id);
  blockDaily(); aiBlockWeekly(); try{ marketWeek(); }catch(e){} try{ fBidWeek(); }catch(e){} try{ mlbHype(); }catch(e){} try{ fwatchWeek(); }catch(e){} try{ ovsFeedWeek(); }catch(e){} /* 해외파 소식(사용자 11-17): 해시만 써서 난수 순서 그대로 */ try{ ovqWeek(); }catch(e){} /* 해외 활성화 5: 해외 관찰 정리·AI 영입 문의(해시·씨앗 난수만) */ try{ facWeek(); }catch(e){} try{ climateWeek(); }catch(e){} try{ mreqWeek(); }catch(e){} try{ mcfWeek(); }catch(e){} try{ mgrRelWeek(); if(period()==='season'&&G.day>=G.cal.open+7)mpickPlan(); }catch(e){} try{ grantCheck(); ownerPush(); }catch(e){}
  const dl=per==='season'&&G.day>=KD(7,1)&&G.day<=tradeDL(); if(tradeOpen()&&per!=='post'&&!G.unemp){ const pr=domestic(G.user).some(p=>p.listed)?.65:dl?.7:per==='season'?.45:.25; for(let i=0;i<(dl?2:1);i++)if(R()<pr&&(G.offers||[]).length<3)aiOffer(); }
}
/* 단장의 압박: 예상보다 성적이 나쁘거나 승부사 기질이면 트레이드로 살길을 찾는다 (0~1) */
function gmHeat(tid){ const t=team(tid); let h=gmTrait(tid)==='gambler'?.25:0; const per=period();
  if(per==='season'&&G.cal&&G.day>G.cal.open+20&&G.proj){ const st=standingsNow(); const rk=st.findIndex(x=>x.tid===tid)+1; const pr=G.proj.indexOf(tid)+1; if(pr>0)h+=clamp((rk-pr)/5,0,.6); if(rk>=8)h+=.15; }
  const g=t.gm; if(g&&G.year-g.since>=3)h+=.1; return clamp(h,0,1); }
function incomingOfferFair(receive,give){const U=team(G.user),a=receive.map(id=>G.players[id]).filter(Boolean),b=give.map(id=>G.players[id]).filter(Boolean);if(!a.length||!b.length)return false;const incoming=a.map(p=>tval(U,p,'in')),outgoing=b.map(p=>tval(U,p,'out')),total=sum(outgoing),value=stackIn(incoming),top=Math.max(...outgoing),core=startersOf(G.user);if(value<Math.max(0,total)*.97)return false;if(a.length>b.length&&Math.max(...incoming)<top*(b.some(p=>core.has(p.id))?.9:.8))return false;return true;}
function offerContactOk(tid,pid){const c=G.offerContact||{},pending=G.offers||[];if(pending.length>=2||pending.some(o=>o.from===tid))return false;const last=Object.values(c).filter(Number.isFinite);if(last.length&&G.day-Math.max(...last)<10)return false;if(c[tid+':*']!=null&&G.day-c[tid+':*']<21)return false;if(pid!=null&&c['p:'+pid]!=null&&G.day-c['p:'+pid]<45)return false;return true;}
/* 현금을 얹을 만큼 넉넉한 구단: 우승 도전·스타 영입 구단이 현금 여유가 크면(AI끼리·우리에게 같은 기준) */
const AI_CASH_BUF=5000;
const aiCashRich=t=>!!t&&!t.indie&&(t.cash||0)>=AI_CASH_BUF+500&&['win','star','next'].includes(planOf(t));
function aiOffer(){ return slotsHold(aiOfferRun); } /* 리그 자리표 열쇠는 한 번만(26_trade_ai slotsHold) */
function aiOfferRun(){ const ts=G.teams.filter(x=>x.id!==G.user&&!tradeCool(x.id)) /* 막 거래한 구단은 30일 동안 새 제안을 하지 않는다 */.map(t=>({t,w:gmHeat(t.id)+R()*.8})).sort((a,b)=>b.w-a.w).slice(0,3);
  for(const x of ts){ if(aiOfferFrom(x.t))return true; } return false; }
function aiOfferFrom(t){if(!offerContactOk(t.id))return false; const U=team(G.user);
  const mine=domestic(G.user).filter(p=>tradeEligible(p,{foreign:false,ys:false,recent:false})&&!p.noTrade&&offerContactOk(t.id,p.id)) /* 단장이 '트레이드 불가'로 정한 선수는 다른 구단이 묻지 않는다(커뮤니티 11-12) */.map(p=>({p,v:tval(t,p,'in')})).filter(x=>x.v>(x.p.listed?1.5:3)).sort((a,b)=>b.v-a.v).slice(0,8);
  if(!mine.length)return false; const listed=mine.filter(x=>x.p.listed); const tg=listed.length&&R()<.7?pick(listed):pick(mine);
  const tgU=tval(U,tg.p,'out'); // 우리가 그 선수를 내줄 때 느끼는 가치
  const core=new Set(domestic(t.id).map(p=>({p,v:tval(t,p,'out')})).sort((a,b)=>b.v-a.v).slice(0,3).map(x=>x.p.id));
  let pool=domestic(t.id).filter(p=>!core.has(p.id)&&tradeEligible(p,{foreign:false,joinY:false,faLock:false,recent:false})).map(p=>({p,v:tval(t,p,'out'),u:tval(U,p,'in')})).filter(x=>x.v>0&&x.u>.3).sort((a,b)=>a.v-b.v);
  /* 운영 전략: 유망주 수집·긴축 구단은 스물일곱 넘은 선수를 내놓고(어린 선수는 지킨다), 우승 도전 구단은 주전 대신 어린 선수를 내놓는다 */
  const pl=planOf(t); { const f=pl==='build'||pl==='tight'?pool.filter(x=>x.p.age>=27):pl==='win'?pool.filter(x=>x.p.age<=26||!startersOf(t.id).has(x.p.id)):pool; if(f.length)pool=f; }
  { const D=domTradeTax(t,G.user,true); if(D.refuse)pool=pool.filter(x=>!startersOf(t.id).has(x.p.id)); } /* 독주 견제: 우리가 독주하면 우승 경쟁 구단은 주전을 제안하지 않는다(86b_dynasty) */
  const need=tradeNeed(t,0); const cap=tg.v-need,topRatio=startersOf(G.user).has(tg.p.id)?.9:.8; let best=null,bu=Infinity;
  /* 실제 단장처럼 상대(우리)가 받아들일 만한 가장 아까운 쪽 조합을 내민다: 우리 평가로 내주는 가치의 .97배 이상 중 가장 작은 것. 예전에는 조건 안에서 우리에게 가장 이득인 조합을 골라 받은 제안이 늘 후했다.
     성적 압박이 큰 단장(gmHeat)만 조금 더 얹을 수 있다. 우리 쪽 이득이 그 한도를 넘는 조합은 만들지 않는다 */
  const hi=tgU*(1.08+Math.min(.12,Math.max(0,gmHeat(t.id))*.2))+.3;
  for(let i=0;i<pool.length;i++){ const a=pool[i]; if(a.v<=cap&&a.u>=tgU*.97&&a.u<=hi&&a.u<bu&&!offerBlockMsg({from:t.id,give:[a.p.id],get:[tg.p.id]},true)){ best=[a]; bu=a.u; }
    for(let j=i+1;j<pool.length;j++){ const b=pool[j]; const tv=a.v+b.v; const uv=stackIn([a.u,b.u]); if(tv<=cap&&uv>=tgU*.97&&uv<=hi&&Math.max(a.u,b.u)>=tgU*topRatio&&uv<bu&&!offerBlockMsg({from:t.id,give:[a.p.id,b.p.id],get:[tg.p.id]},true)){ best=[a,b]; bu=uv; } } }
  let oc=0; /* 돈 많은 구단은 모자란 만큼 현금을 얹는다(공략 방지: AI도 현금을 쓴다). 우리 쪽 평가로 모자란 몫만, 한 거래 10억까지 */
  if(!best&&aiCashRich(t)){ const U0=team(G.user); for(const a of pool){ if(a.v>cap||a.u>=tgU*.97||a.u<tgU*.75)continue; const c=Math.min(CASH_FULL,cashFor(U0,tgU*.97-a.u)); if(!c||cashVal(U0,c)<tgU*.97-a.u-1e-9||c>(t.cash||0)-AI_CASH_BUF)continue; if(offerBlockMsg({from:t.id,give:[a.p.id],get:[tg.p.id],cash:-c},true))continue; if(!best||a.u+cashVal(U0,c)<bu){ best=[a]; bu=a.u+cashVal(U0,c); oc=c; } } if(best)best.cashOk=true; }
  if(!best||!(best.cashOk||incomingOfferFair(best.map(x=>x.p.id),[tg.p.id])))return false;
  const off={id:'o'+Math.floor(R()*1e9),from:t.id,give:best.map(x=>x.p.id),get:[tg.p.id],...(oc?{cash:-oc}:{}),exp:period()==='season'?Math.min(G.day+3,tradeDL()):G.day+3,day:G.day};
  { const key=off.from+':'+[...off.give].sort().join(',')+':'+off.get.join(','); G.offSeen=G.offSeen||{}; if(G.offSeen[key]!=null&&G.day-G.offSeen[key]<40||offRejSeen(off))return false; G.offSeen[key]=G.day; } /* 같은 제안을 한 달 안에 되풀이하지 않는다 */
  G.offerContact=G.offerContact||{};G.offerContact[t.id+':*']=G.day;G.offerContact['p:'+tg.p.id]=G.day;
  try{ off.pot=offScoutNote(off); }catch(e){} try{ off.why=mgrFitWhy(t.id,tg.p); }catch(e){}
  G.offers=(G.offers||[]).concat(offerStamp(off));
  if(autoTradeOffer(off))return true; /* 업무 맡기기: 부단장이 거절. 맡기지 않았으면 진행을 멈추지 않는 소식으로 보낸다(할 일 목록·만료 임박 알림에 뜬다) */
  const offerMsg=mail(FROM['트레이드']||'프런트',`${tshort(t.id)} 트레이드 제안: ${best.map(x=>x.p.name).join('·')} ↔ ${tg.p.name}`,`${off.asst?off.asst+'\n':''}${off.why?`${off.why}을(를) 찾는다는 감독 요청을 받고 움직인 제안입니다.\n`:''}${tname(t.id)} 단장이 ${best.map(x=>x.p.name).join(', ')}을(를) 주고 ${tg.p.name}을(를) 원한다는 트레이드를 제안했습니다.${oc?` 현금 ${money(oc)}도 함께 보냅니다.`:''} ${off.exp<G.day+3?'트레이드 마감일까지':'3일 안에'} 답해야 합니다.${gmHeat(t.id)>=.4?' 성적 압박을 받는 단장이라 적극적입니다.':''}${pl==='build'&&tg.p.age<=25?' 몇 년 뒤를 보고 어린 선수를 모으는 구단입니다.':pl==='tight'?' 연봉을 줄이려는 구단입니다.':pl==='win'&&tg.p.age>=27?' 올해 우승을 노려 당장 뛸 선수를 찾는 구단입니다.':''}${(()=>{ const x=aiSay(t.id,'pitch'); return x?`\n${gmOf(t.id).name} 단장: "${x}"`:''; })()}${off.pot?`\n\n[잠재력 추정 보고]\n${off.pot}`:''}`,{kind:'트레이드',acts:kindActs('트레이드')}); /* 제목은 거래 요약(플레이 테스트 11-13: 설명 문장이 제목) */ if(offerMsg){ offerMsg.oid=off.id; offerMsg.auto=['tro']; offerMsg.pids=[...off.give,...off.get]; } return true;
}
/* 받은 제안이 지금 성사될 수 있는지(거부권·소속·상대 정원·샐러리캡). 막히면 사유, 되면 null.
   수락할 때와 AI가 제안을 만들 때 같은 판정을 쓴다: 예전에는 만들 때 이 검사를 안 해 수락하면 샐러리캡으로 취소되는 제안이 잦았다 */
/* 카페 11-20(리아네트): AI가 보낸 제안을 다음 날 '다시 따져 보니'로 거둬 갔다. 매일 다시 매기는 값에는 그날 기분(hn)과 주전·백업·빈자리 판정처럼 하루 새 바뀌는 몫이 있어,
   제안 때 겨우 넘은 값이 이튿날 15% 여유 밖으로 밀렸다(시뮬 3시드: 철회 3건 모두 선수 능력·부상 변화 없음). 보낼 때 오가는 선수의 능력·부상을 남겨 두고(난수 없음),
   그게 실제로 바뀐 때만 값으로 다시 따진다. 정원·샐러리캡·거부권·소속 같은 성사 조건은 그대로 매일 본다. 옛 저장의 제안(기록 없음)은 예전처럼 */
function offerStamp(o){ const v={}; for(const id of [...(o.give||[]),...(o.get||[])]){ const p=G.players[id]; if(p)v[id]=[+ovr(p).toFixed(1),p.injOut||0]; } o.v0=v; return o; }
/* 우리가 보낼 선수의 능력이 1 넘게 떨어졌거나 새로 다쳤을 때, 상대가 줄 선수의 능력이 1.5 넘게 올랐을 때 */
function offerMoved(o){ const v=o.v0||{}; for(const id of o.get||[]){ const p=G.players[id], a=v[id]; if(!p||!a)return true; if(ovr(p)<a[0]-1||(p.injOut||0)>a[1]+3)return true; } for(const id of o.give||[]){ const p=G.players[id], a=v[id]; if(!p||!a)return true; if(ovr(p)>a[0]+1.5)return true; } return false; }
function offerBlockMsg(o,strict){ const r=tradeLegal({from:G.user,to:o.from,give:o.get,get:o.give,cash:o.cash,pk:o.pk},{path:'offer',strict,keep:!strict&&!!o.v0&&!offerMoved(o)}); return r.ok?null:r.msg; } /* 우리는 o.get을 보내고 o.give를 받는다. 검사 목록·문구는 16b_trade_rules(TRADE_RULES.offer). strict: 제안을 만들 때는 evalTrade가 받아들이는 조건만, 수락할 때는 역제안과 같은 여유(.15) */
function answerOffer(id,yes){
  const o=(G.offers||[]).find(x=>x.id===id); if(!o)return {ok:false,msg:'제안이 없습니다.'};
  G.offers=G.offers.filter(x=>x.id!==id); offerMailDone(o.id);
  if(!yes){ try{ offRejNote(o); if(o.blk)blkRejNote(o); }catch(e){} addLog(`${tname(o.from)}의 트레이드 제안을 거절했습니다.`); return {ok:true,msg:'거절했습니다.'}; }
  if(!tradeOpen())return {ok:false,msg:'트레이드 기간이 아닙니다.'};
  if(o.exp<G.day){ offerMailDone(o.id); return {ok:false,msg:'기한이 지난 제안입니다.'}; } /* 일일 정리 전이라도 만료 제안은 받지 않는다(검수 11-06) */
  /* 성사 여부(거부권·소속)를 먼저 보고, 구단주 승인(신뢰 비용)은 실제로 성사될 때만 반영한다 */
  { const why=offerBlockMsg(o); if(why)return {ok:false,msg:why}; }
  { const cd=tradeCool(o.from,o.give,o.cash||0,o.pk); if(cd){ offerMailDone(o.id); /* 거래 한도·간격에 걸린 제안은 다시 받을 수 없으니 목록에 되돌리지 않는다(카페 11-09) */ return {ok:false,msg:cd.cap?`올해 ${tshort(o.from)}와(과)는 이미 ${cd.n}번 거래해 더 거래할 수 없습니다.`:`${tshort(o.from)}와(과)는 ${dmd(cd.until)}까지 다시 거래할 수 없습니다(거래 뒤 ${TRADE_COOL}일).`}; } } /* 받아 둔 제안도 수락할 때 거래 간격을 다시 본다 */
  const cc=tradeCapCheck(o.get,o.give); if(cc&&!cc.ok){ G.offers.unshift(o); return {ok:false,owner:true,msg:cc.msg}; } /* 상한 결재(13_roster capOwnerCheck) */
  { const oc=tradeOwnerCheck(o.get,o.give,+(o.cash||0)); if(oc&&!oc.ok){ G.offers.unshift(o); return {ok:false,owner:true,msg:oc.msg}; } if(oc&&oc.ok)tradeOwnerOk(oc); }
  if(cc&&cc.ok)capOwnerOk(cc,`${tname(o.from)} 트레이드 제안 수락`); /* AI 제안은 우리가 o.get을 보내고 o.give를 받는다 */
  const t=team(o.from); const mv=mgrTradeView(o.from,o.get,o.give); const snap=tradeSnap([...o.give,...o.get]); const cash=+(o.cash||0),pk=pkNorm(o.pk); const grade=tradeGrade(o.from,o.get,o.give,cash,pk);
  { const yr=ysRoomPlan(o.from,o.give,o.get); if(yr.need&&yr.ok){ addLog(ysRoomTxt(yr)); ysRoomApply(yr); } } /* 받는 AI 구단의 육성선수 자리(카페 11-25, 16b ysRoomPlan): 우리 제안과 같게 받아들이면서 정리 */
  o.give.forEach(id=>{ tradeTerms(G.players[id],G.user); G.players[id].team=G.user; story(G.players[id],`트레이드로 ${tname(G.user)} 이적`,'move'); }); o.get.forEach(id=>{tradeTerms(G.players[id],o.from); G.players[id].team=o.from; delete G.players[id].listed; /* 트레이드는 계약 양도: 계약 조항은 새 구단이 잇고 구두 약속만 끝난다(tradeTerms) */ story(G.players[id],`트레이드로 ${tname(o.from)} 이적`,'move');});
  for(const k in G.lineup) if(o.get.includes(G.lineup[k]))delete G.lineup[k];
  const diff=sum(o.give.map(id=>trueVal(G.players[id])))-sum(o.get.map(id=>trueVal(G.players[id])))-cashVal(t,cash)+cashCost(t,cash);
  try{ frBacklash(o.get); }catch(e){}
  G.trades.push({me:G.user,y:G.year,d:G.day,with:o.from,gw:(team(o.from).gm||{}).id,give:o.get.map(id=>G.players[id].name),get:o.give.map(id=>G.players[id].name),diff,revealed:false,gi:[...o.give],go:[...o.get],snap,grade,...(cash?{cash}:{})});
  if(cash>0)tradeCashPay(G.user,o.from,cash);else if(cash<0)tradeCashPay(o.from,G.user,-cash);
  if(pk.give.length||pk.get.length){pkMove(pk,o.from);const T=G.trades[G.trades.length-1];T.pk={give:pk.give.map(pkName),get:pk.get.map(pkName)};T.pkk={y:pk.y,give:[...pk.give],get:[...pk.get]};}
  t.rel=clamp(t.rel+3,0,100); prTrade(o.get,o.give,o.from); const tr=mvTr(),trNote=mvTradeNote(G.user,o.from,cash,pk); o.give.forEach(id=>mvLog('트레이드',G.players[id],o.from,G.user,trNote,0,tr)); try{ if(o.get.some(id=>ovr(G.players[id])>=55))ivRequest('trade',{}); }catch(e){} o.get.forEach(id=>mvLog('트레이드',G.players[id],G.user,o.from,trNote,0,tr)); offerDropMoved([...o.get,...o.give]);
  mgrTradeApply(mv); churnCheck(); mpickTraded(o.get); addLog(`${tname(o.from)}의 제안을 받아들였습니다: ${o.get.map(id=>G.players[id].name).join(', ')} ↔ ${o.give.map(id=>G.players[id].name).join(', ')}`);
  offerDropCool(); return {ok:true,grade,msg:'트레이드가 성사되었습니다.'};
}

