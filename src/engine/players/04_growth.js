/* ===== 성장과 노화 ===== */
/* ===== 성장과 노화 =====
 성장 유형(숨김): norm 정상형, early 조기 완성형, late 대기만성형, stall 정체형, vet 기술형(신체는 늙어도 기술이 는다)
 성장 속도 = 남은 잠재력 × 유형별 나이 곡선 × 출전 시간 × 훈련 시설 × 감독 육성 성향 */
/* 노화 곡선 조정(구단주 결정 11-20, 측정 main 9bbea5d2: 정상형 하락이 29세 무렵 시작·은퇴 중앙값 35세·40세 도달 없음).
   1) 프로의식에 따른 하락 시작 보정을 한 단계 줄임(dtSpan) 2) 성장 구간 뒤(전성기·노화) 퇴보 확률 3분의 1(AGE_SLUMP_F, 처음 절반이었으나 구단주 추가 요구 "전성기가 오래 유지되어야 한다"로 더 낮춤), 전성기 기대값 +0.15→+0.3(PEAK_MU), 잠재력 정리 여유 +1→+2(POT_TIDY_PEAK)
   3) 노화 하락 기울기 .6→.4(AGE_DECL_K), 신체 노화 .24→.16(AGE_PHYS_K), 베테랑 은퇴·AI 베테랑 방출 기준 44→40(09_stoveleague). 모든 구단·모든 선수 같은 식, 난수 호출 수는 그대로 */
/* 11-20 노장 비율(구단주 결정 "다시 맞춰 줘": 40세 이상 현역 3~5명·38세 이상 주전급 3~6명): 기술형 베테랑은 전성기·하락 시작을 한 해·두 해 늦추고(33·35) 기술 능력이 느는 나이를 36→38세(VET_SKILL_AGE)로.
   능력 높은 노장(34세 이상·종합 AGE_ELITE_O 이상)은 노화 하락 폭을 AGE_ELITE_F배로(엘리트 완만 하락). 모든 구단·모든 선수 같은 식, 배수만 바꿔 난수 호출 수는 그대로 */
const VET_SKILL_AGE=38, AGE_ELITE_O=50, AGE_ELITE_F=.6;
/* Review 11-25 (item A, measured main bd0e25a, 5 seeds x 3-5 seasons: only ~1 regular aged 38+ per season vs KBO 5-10; retirements were all weak players (ovr 33-40), the cause was skill decline).
   Skill aging only: pure body abilities (stamina, speed, vitality: AGE_PW 1) keep the old rates and agePhys/age caps are unchanged; decline slope .4->.3 (AGE_DECL_KV), extra 37+ step .8->.4 (AGE_37_V), gentle elite decline from ovr 48 (AGE_ELITE_OV) at .4x (AGE_ELITE_FV).
   Probe (4 start worlds, 8 winters, players 31-34 at start): ovr>=47 share at 38 15%->21%, 39 7%->14%, 40 2%->7%. All clubs and players, same RNG calls. Old values while the new-game world is built (start world unchanged). */
const AGE_DECL_KV=.3, AGE_37_V=.4, AGE_ELITE_OV=48, AGE_ELITE_FV=.4;
/* Owner 12-03 (cafe: imports aged 35-38 still rated 87-93; community: contenders end up all veterans): the gentle elite decline fades from 35
   (age in the season just finished): 35 one third, 36 two thirds, 37+ gone (skill .4x -> .6/.8/1x, body share .6x -> .73/.87/1x); 34 keeps it.
   Measured (tools/check-foreign-aging-1203*.cjs): imports and domestic players already aged alike, the slow fall of good veterans was this rule.
   All clubs and players, no RNG; old rule while the world is built. */
const AGE_ELITE_FADE=1/3, AGE_ELITE_FADE0=34; function ageEliteF(f,age){ return ageNew()&&age>AGE_ELITE_FADE0?f+(1-f)*Math.min(1,(age-AGE_ELITE_FADE0)*AGE_ELITE_FADE):f; }
const AGE_DECL_K=.4, AGE_PHYS_K=.16, AGE_SLUMP_F=1/3, PEAK_MU=.3, POT_TIDY_PEAK=2;
const DT={norm:{l:'정상 성장형',grow:28,peak:31,fall:33},early:{l:'조기 완성형',grow:25,peak:29,fall:31},late:{l:'대기만성형',grow:30,peak:33,fall:35},stall:{l:'정체형',grow:26,peak:30,fall:32},vet:{l:'기술형 베테랑',grow:28,peak:33,fall:35}}; /* KBO 전성기는 29세 전후부터: 모든 유형을 2년 늦췄다(사용자 11-07) */
const PHYS={vit:.9,con:.1,pow:.5,eye:-.3,spd:.9,def:.5,stf:.6,ctl:-.2,sta:.7}; // 나이 들 때 신체 의존도(높을수록 먼저 떨어짐)
/* 카페 11-21 노장 체력 노화(FC서울: "37세 투수가 체력 90대는 말이 안 된다", 구단주: 피지컬 쪽 감소가 좀 심해야 하고 정신적인 것은 덜하고, 전성기 27~33·신체 하락은 33세부터 완만히, 35~36세부터 가파르게).
   능력을 신체 몫(AGE_PW, 1=순수 신체)으로 나눈다. 투수 체력(sta)·주력(spd)·타자 체력(vit) 1, 구위(stf, 구속) .7, 장타력(pow) .5, 수비(def, 범위·송구) .4, 컨택(con) .2, 선구안(eye)·제구(ctl) 0.
   1) 신체 노화: 유형과 무관하게 몸 나이(그해 뛸 나이 a1)로 정한다. agePhys(a1)×신체 몫만큼 깎는다(33~35세 완만, 36세부터 가파르게). 구속 보정(velo)도 같은 곡선으로 줄어든다.
   2) 정신·기술 노화: 하락 구간의 공통 하락(base)을 신체 몫이 작을수록 덜 받는다(제구·선구안 0.5배·컨택 0.6배). 예전 PHYS 식(제구·선구안 소폭 가산)은 이 식으로 바꿨다.
   3) 나이 천장: 순수 신체 능력(몫 1)은 agePhysCap(a1)을 넘으면 넘친 몫을 더 깎는다(한 해 최대 AGE_CAP_STEP, 예전 저장의 노장이 한 번에 무너지지 않게). 37세 천장 68(화면 약 88).
   엘리트 완만 하락(AGE_ELITE_F)은 기술 몫에만 준다(기술은 엘리트로 남고 몸은 똑같이 늙는다). 모든 구단·모든 선수 같은 식이고 난수를 더 쓰지 않는다.
   새 게임 세계를 만드는 동안(WORLD_BUILD)은 예전 식 그대로라 시작 세계가 main과 같다. 예전 저장은 지금 능력을 건드리지 않고 다음 해 넘김(develop)부터 새 식을 탄다 */
const AGE_PW={sta:1,spd:1,vit:1,stf:.7,pow:.5,def:.4,con:.2,eye:0,ctl:0}, AGE_PH0=33, AGE_MENT_F=.5, AGE_CAP_PULL=1, AGE_CAP_STEP=4, AGE_VELO_K=.25;
/* 카페 11-21 후속(구단주: 노장을 좀 더 늘려도 된다. 멘탈·체력 좋고 기술로 사는 선수가 살아남는다): 멘탈 점수 ageMent(프로의식, 예민도 13 초과는 감점, -1~1)가
   신체 노화를 ±40%(AGE_MENT_PH) 조절하고, 좋은 멘탈은 36세 이후 기울기를 최대 30%(AGE_MENT_SLOPE) 낮추며, 기술 몫의 공통 하락 완화도 최대 +0.2(AGE_MENT_SK) 키운다. 나이 천장은 그대로(37세 체력 90대는 여전히 드물다) */
const AGE_MENT_PH=.4, AGE_MENT_SLOPE=.3, AGE_MENT_SK=.2, AGE_SLOPE36=.6;
function ageMent(p){ if(!p)return 0; initPers(p); const pr=p.pers.pro??10, tp=p.pers.temp??10; return clamp((pr-10)/8-Math.max(0,tp-13)*.05,-1,1); }
const agePhys=(a,m=0)=>a<AGE_PH0?0:a<=35?.45*(a-AGE_PH0+1):1.35+AGE_SLOPE36*(1-AGE_MENT_SLOPE*Math.max(0,m))*(a-35); /* 보통 멘탈: 33세 .45 · 34 .9 · 35 1.35 · 36 1.95 · 37 2.55 · 38 3.15 · 40 4.35(원래 능력 단위, 한 해). 후속(노장을 더 남긴다): 36세 이후 기울기 1.0→0.6(37세 체력 90대는 나이 천장이 막는다), 장타 신체 몫 .6→.5·수비 .5→.4 */
const agePhysCap=a=>a<=34?80:80-4*(a-34); /* 35세 76 · 36 72 · 37 68 · 38 64 · 39 60 · 40 56 */
const ageNew=()=>!(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0);
function rollDT(){ const x=R(); return x<.52?'norm':x<.64?'early':x<.76?'late':x<.89?'stall':'vet'; }
function playShare(p){ // 지난 시즌 출전 비중: 1군은 그대로, 2군는 60%만 인정
  const y=G.year; const a=seasonTotal(p,y,'1군'), f=seasonTotal(p,y,'퓨처스'); const fw=.6+facAiFut(p.team); /* 모든 구단 같은 식(우리만 +0.1이던 비대칭, 사용자 11-13) */ /* 2군 구장이 좋을수록 2군 출전을 더 인정 */
  if(p.isP){ const o=(a?a.outs:0)+(f?f.outs:0)*fw; return o>=420?1.15:o>=300?1.08:o>=180?1:o>=90?.92:.8; }
  const pa=(a?a.pa:0)+(f?f.pa:0)*fw; return pa>=450?1.15:pa>=320?1.08:pa>=200?1:pa>=100?.92:.8; }
/* 성격이 성장을 가른다: 시설·출전·코치는 바탕이고, 프로의식(자기 관리)과 야망(더 올라가려는 마음)이 같은 환경에서도 성장을 크게 벌린다.
   프로의식이 낮으면 덜 크고, 슬럼프가 잦고, 일찍 꺾인다. 그해 사고(늦은 귀가·지각 등)를 칠 때마다 더 깎인다 */
function persGrowF(p){ initPers(p); const pr=effPro(p), am=p.pers.amb; /* 리더들이 만든 선수단 문화가 반영된 프로의식 */ const bad=p.badY&&p.badY.y===G.year?p.badY.n:0; return clamp(.5+(pr-4)/16*.7+(am-4)/16*.25,.5,1.45)*(1-.08*Math.min(3,bad)); }
/* 성장 구간: 대기만성형 일부는 30대 초반에 터진다. 프로의식이 낮으면 일찍 꺾이고(초반 반짝 뒤 하락), 높으면 오래 버틴다 */
function dtSpan(p){ const T=DT[p.dt]||DT.norm; initPers(p); const pr=p.pers.pro; const vl=p.dt==='late'&&u01('vlate',p.id)<.35; const g=vl?32:T.grow, pk=vl?35:T.peak, fa=vl?36:T.fall;
  const adj=pr<=6?-2:pr<=9?-1:pr<=12?0:pr>=17?1:0; /* 11-20 노화 곡선(구단주 결정): 한 단계 줄였다(예전 -3/-2/-1/0/+1). 프로의식 평균(9.5)에서 하락 시작이 설계값보다 1.5년 일찍 오던 것 */ return {grow:Math.min(g,fa+adj-1),peak:Math.min(pk,fa+adj-1),fall:fa+adj,vl}; }
/* 숨은 재능이 1군 기록으로 드러난다: 스카우트 평가가 바로잡히고, 우리 선수면 소식함에 알린다 */
function hidReveal(p){ if(!p.hidT||p.hidR||p.prospect)return; const L=(p.hist||[]).filter(h=>h.lvl==='1군'); const pa=sum(L.map(h=>h.pa||0)), outs=sum(L.map(h=>h.outs||0)); if(pa<150&&outs<180)return; p.hidR=G.year;
  const d=p.draft; story(p,`${G.year} 스카우트가 놓친 재능이 1군에서 드러남${d?`(${d.y} ${d.rd}라운드 지명)`:''}`);
  if(p.team===G.user)mail('스카우트팀',`스카우트가 놓친 선수: ${p.name}`,`${p.name}(${posLabel(p)}, ${p.age}세)${d?`은(는) ${d.y}년 ${dpkTxt(d)}로 뽑힌 선수입니다.`:'은(는)'} 1군 기록이 쌓이면서 처음 평가보다 잠재력이 크다는 것이 드러났습니다. 스카우트 평가를 고쳤습니다.`,{kind:'선수',ref:p.id}); }
function declApply(){ for(const p of Object.values(G.players)){ const D=p.declP; if(!D)continue; for(const k in D)if(p.r[k]!=null)p.r[k]=clamp(p.r[k]+D[k],20,80); delete p.declP; roundR(p); } } /* 6월 1일: 미뤄 둔 노화 하락 나머지 */
/* 투수 체력 성장 몫(플레이어 제보 11-15: 모든 능력이 같은 몫으로 커서 계투 투수 체력도 선발만큼 올라, 결국 누구나 선발 체력이 됐다).
   그해 1·2군 등판 중 선발 비중으로 정한다: 주로 선발 1.1배, 계투만 0.35배. 등판이 적으면(10경기 미만) 그대로. 모든 구단 같은 식 */
function staUseF(p){ try{ const a=seasonTotal(p,G.year,'1군'), f=seasonTotal(p,G.year,'퓨처스'); const g=(a?a.g||0:0)+(f?f.g||0:0), gs=(a?a.gs||0:0)+(f?f.gs||0:0); if(g<10)return 1; const s=gs/g; return clamp(.35+s*1.25,.35,1.1); }catch(e){ return 1; } }
/* 실현율 불발 몫(11-17 드래프트 보정): 30%·0.3~0.6 → 38%·0.25~0.6. 지명 순번과 무관하게 모든 신인에게 같다.
   KCI 논문(신인 드래프트 이후 프로야구선수의 1군 지위 성취가능성과 프로 지위 유지가능성 분석, 2010~2013 지명 320명 8년 추적): 8년째 프로에 남은 선수 약 50% */
const REALK_LO=.38, BLUE_FLOOR_P=.35, BLOOM_P=.035;
/* Owner 12-05 (prospects reach their potential): a young player with ordinary or better work ethic (pro 7+) now busts only 35% as often (13% instead of 38%),
   the middle band is .75-.95 (was .6-.9) and the top band (.9-1) covers 45% (was 20%). Low work ethic (pro <= 6) keeps the old bands entirely; the mental
   adjustment below still applies. Same rule for every club, ours included; the same R() calls in the same order (only the mapping changes); off while the
   world is built, so the start world is unchanged. Players whose rate was already set keep it */
const REALK_LO_PRO=.35, REALK_MID=.55;
function realKNew(p){ if(WORLD_BUILD)return false; const pr=p&&p.pers&&p.pers.pro!=null?p.pers.pro:10; return pr>6; }
/* 상무 복무 중 한 해(겨울 develop) 종합 성장 상한(원래 능력 단위, 카페 11-19 꺼끼꺼: 상무 25세 선발 62→78).
   점검(시드 7, 22~25세 유망주): 상무 복무와 구단 소속이 같은 성장 함수를 한 번씩만 탄다(겨울 develop → 분기 devQ, 상무는 캠프·기본 훈련 제외). 중복 적용은 없었다.
   다만 복무 중에는 구단 성장 잡음(평균 -0.25)·출전 비중이 빠져 develop 평균이 0.4 높고 꼬리(p99 5.4, 최대 7.6)도 구단(p99 5.1)보다 길어, 구단 p99 수준인 5에서 자른다. 우리·AI 같은 식 */
const MIL_GROW_CAP=5; /* 한 해 상한(YEAR_GROW_CAP)과 같은 값 */
/* 겨울 한 해 성장 상한(11-19 성장 점검, 모든 구단·모든 선수 같은 식. 상무 상한과 같은 방식으로 능력별 변화를 같은 비율로 줄이고 난수는 쓰지 않는다).
   제보: 27세 안팎 선수가 한 겨울에 원래 능력 45→75(표시 58→98). 성장 구간 마지막 1~2년에 성장률이 0.4~0.65까지 올라 남은 잠재력을 한 번에 채웠고, 환경 배수(출전×시설×감독×코치×감독 지목×성격×훈련 강도)가 상한 없이 곱해졌다.
   - WIN_GROW_CAP: 처음에는 6(구단 소속 겨울 성장 p99 5.1)이었고, 구단주 결정(11-19)으로 한 해 상한 YEAR_GROW_CAP 5와 같게 했다(아래). 능력 하나는 WIN_SUB_CAP 7.5(종합 상한의 1.5배)까지.
   - 잘린 몫은 버리지 않고 p.gcar(원래 능력 단위, 최대 GROW_CARRY_MAX=상한 두 해 몫)로 남겨 다음 겨울들에 상한 안에서 이어 큰다: 늦깎이는 +4~6이 두세 해 이어지는 모양. 잠재력 정리(성장 구간 끝)도 그만큼은 남긴다.
   - GROW_RATE_HI .40: 성장 구간 마지막 두 해의 성장률 천장(예전 .65). 처음 잡은 .30은 24~26세 연간 성장이 예전보다 +0.11에 그치고 27~29세가 0.14 더 떨어져(시드 7·11, 5시즌) .40으로 올렸다: 24~26세 +0.20, 27~29세 -0.07, 겨울 한 해 최대는 그대로 +6. 바닥 GROW_RATE_LO .10(정체형·30대 늦깎이 대기 구간은 예전 .04)은 10대 후반~20세의 몫을 조금 올려 성장을 여러 해에 편다.
   - GROW_ENV_CAP 2: 곱해진 환경 배수 상한. 측정(시드 7, 10구단 모두 AI, 첫 겨울 성장 구간 국내 선수 504명): 중앙값 0.81·p90 1.09·p99 1.44·최대 1.99.
     어느 구단에서든 실제로 나오는 범위(최대 약 2)는 그대로 두고, 한 구단이 모든 요소를 최고로 쌓았을 때만 나오는 그 너머(이론상 약 5배)를 막는다. 예전 저장: 새 값이 없으면 예전과 같고 지금 능력은 그대로다 */
/* 한 해 육성 상한(구단주 결정 11-19: "80 스케일 기준 육성 오버롤 한 시즌 최대 +5. 5를 넘을 수 없다").
   한 해 = 겨울 성장(develop, 분기로 나눠 반영되는 몫 포함) + 스프링캠프 + 시즌 중 기본 훈련 + 마무리캠프·교육리그·해외 연수·자매 구단 파견·자비 훈련. 이 모두를 합친 종합 능력(ovr, 내부 20~80) 상승이 +5(YEAR_GROW_CAP)를 넘지 않는다.
   - 기준점 p.gy={y:해, o:그해 시작 종합 능력}. develop이 해가 바뀌기 직전에 다음 해 기준점을 남기고(그해 첫 성장), 기준점이 없는 선수(예전 저장·그해 새로 온 선수)는 그해 첫 성장 직전 값으로 잡는다.
   - 겨울 성장은 종전처럼 능력별 변화를 같은 비율로 줄이고(상무 포함 +5), 그 뒤 성장 경로는 growYearCap이 이번에 오른 몫만 줄인다. 아직 반영 안 된 분기 몫(p.devQ)도 올해 몫으로 센다.
   - 능력 하나는 겨울에 +7.5(WIN_SUB_CAP, 종합 상한의 1.5배)까지. 잘린 겨울 몫은 종전처럼 p.gcar로 넘겨 다음 해 +5 안에서 이어 큰다. 캠프·훈련에서 잘린 몫은 넘기지 않는다.
   - 난수를 쓰지 않는다(각 성장 경로의 난수 호출은 그대로). 모든 구단·모든 선수 같은 식. 부상 후유증 회복(45_injuries injRecover)도 같은 상한 안에서만 되찾고(구단주 11-19: 예외 없음), 상한에 걸려 못 되찾은 몫은 버리지 않고 남겨 두었다가 다음 해에 이어 되찾는다 */
const YEAR_GROW_CAP=5, GROW_OVR_K={P:['stf','ctl','sta'],B:['con','pow','eye','spd','def']}; /* 종합 능력(ovr)에 들어가는 능력 */
function growYearBase(p){ if(!p.gy||p.gy.y!==G.year)p.gy={y:G.year,o:Math.floor(growProj(p)*100+1e-6)/100}; return p.gy.o; } /* 기준점은 내림: 반올림으로 +5를 0.01이라도 넘지 않게 */
function growProj(p){ const Q=p.devQ; if(!Q||!Q.D||!Q.w)return ovr(p); let rem=0; for(let j=Q.i;j<3;j++)rem+=Q.w[j]||0; if(!rem)return ovr(p); const r={...p.r}; for(const k in Q.D)if(r[k]!=null)r[k]=clamp(r[k]+Q.D[k]*rem,20,80); return ovr({...p,r}); } /* 남은 분기 몫까지 반영한 올해 끝 예상 종합 능력 */
function growTrim(p,r0,lim){ for(let i=0;i<400&&growProj(p)>lim+1e-9;i++){ let bk=null,bd=1e-6; for(const k of (p.isP?GROW_OVR_K.P:GROW_OVR_K.B)){ if(p.r[k]==null)continue; const d=p.r[k]-(r0[k]??p.r[k]); if(d>bd){ bd=d; bk=k; } } if(!bk)break; p.r[bk]=Math.round((p.r[bk]-.1)*10)/10; } } /* 반올림으로 남은 초과분: 이번에 가장 많이 오른 능력부터 0.1씩 */
function growYearCap(p,r0){ if(!p||!p.r||!r0||!p.gy||p.gy.y!==G.year)return 0; const lim=p.gy.o+YEAR_GROW_CAP; const now=growProj(p); if(now<=lim+1e-9)return 0;
  const r1={...p.r}; for(const k in p.r)if(r0[k]!=null&&r1[k]>r0[k])p.r[k]=r0[k]; const low=growProj(p); /* 이번에 오른 몫을 뺀 값 */ const f=now>low?clamp((lim-low)/(now-low),0,1):0;
  for(const k in p.r)if(r0[k]!=null&&r1[k]>r0[k])p.r[k]=Math.floor((r0[k]+(r1[k]-r0[k])*f)*10+1e-6)/10; growTrim(p,r0,lim); (p.gy.c=(p.gy.c||0)+1); return now-growProj(p); }
const WIN_GROW_CAP=YEAR_GROW_CAP, WIN_SUB_CAP=7.5, GROW_CARRY_MAX=10, GROW_RATE_HI=.40, GROW_RATE_LO=.10, GROW_ENV_CAP=2;
/* 11-24: 시설·코치·출전·집중 지원·강도의 자원 배수를 먼저 2로 제한하고 기존 개인 성장분(persGrowF)을 적용한다. 최종 배수도 2를 넘지 않는다. 자원 배수 2 이하에서는 종전 식과 같다. 최고 지원이 낮은 프로의식의 영향을 지우던 경우만 보정하며 새 성격/실패 확률은 추가하지 않는다. */
/* 젊은 선수 성장 잡음(11-19: 성장이 너무 더디다는 제보). 26세 이하는 해마다 깎이던 평균 -0.25를 0으로, 퇴보 폭 1.5~4.5를 1.2~3.8로(퇴보 확률은 그대로). 27세부터와 전성기·노화는 예전 그대로 */
const YOUNG_NOISE_AGE=26, YOUNG_NOISE_MU=0, YOUNG_SLUMP=[1.2,3.8];
/* cafe 12-03 young growth (measured, tools/measure-draft-growth-1203.cjs): winter growth closed only about half of each year's planned share (WINTER_F x env about .5)
   and young slumps ate the rest, so a first-round 18-year-old with ceiling 63 was still about 43 (display 40) at 26. Up to YOUNG_GROW_AGE the gap growth gets
   1+YOUNG_GROW_X*(playing time above the bench floor): reps make prospects grow (1.0 play share = farm regular, 1.15 = first-team regular); a player who sits gets nothing extra,
   active-duty soldiers nothing. The yearly +5 cap is unchanged. Off in world build; same for every club; no RNG */
const RK_SPAN=14, YOUNG_GROW_AGE=24, YOUNG_GROW_X=1.2, YOUNG_RATE_LO=.2;
/* cafe 12-03 late-round surprises (pjunon: below the top of round 1 nobody grows). A pick from round LB_RD on gets, once at his first pro winter,
   an LB_P chance (hash-seeded, not main RNG) to find his game 1-3 winters later: ceiling raised to a regular's (LB_POT internal, never above the
   potential shape) with realisation .85+, and LB_BURST of the remaining gap at once. On top of the existing bloom/hidden-talent paths, which do not
   care about the round. Off in world build; same for every club */
const LB_RD=4, LB_P=.05, LB_POT=[56,64], LB_BURST=.3;
function lateBloomRoll(p,age){ if(!ageNew()||p.foreign||!p.draft||!(p.draft.rd>=LB_RD)||age>23||p.lbY!=null)return; const u=withRng(rngHash('lateB',p.id,p.draft.y),()=>[R(),R()]); p.lbY=u[0]<LB_P?G.year+1+Math.floor(u[1]*3):0; }
function lateBloomHit(p,age){ if(!p.lbY||G.year<p.lbY||!ageNew())return false; p.lbY=0; if(age>26)return false;
  const u=withRng(rngHash('lateB2',p.id,G.year),()=>[R(),R()]); p.pot=potRaise(p,Math.max(p.pot,LB_POT[0]+u[0]*(LB_POT[1]-LB_POT[0]))); p.realK=Math.max(p.realK??0,Math.round((.85+u[1]*.15)*100)/100);
  story(p,`${G.year} 하위 지명의 반란: 늦게 감을 잡았다`); return true; }
function potEffOf(p){ if(p.realK==null)return p.pot; const b=p.potB!=null&&ageNew()?Math.max(p.potB,p.pot-RK_SPAN):p.potB; return b+Math.max(0,p.pot-b)*p.realK; }
/* cafe 12-13 pot-est (29-30-year-olds: scout 36~41 but coach/manager 67~77, tryout list 5 stars): ONE center for every potential read (scout, coaches, manager,
   tryout list, manager picks) and the same age rule in AI valuation. Past 28 a player barely grows (04_growth), so from 29 the read stays near current ability:
   29 cur+4, 30 cur+2, 31+ cur (the scout's old rule). Base is the ceiling p.pot, not potEffOf: realK is the hidden boom/bust roll that neither our evaluators
   nor AI clubs see; after 28 the age cap already closes the gap a low realK leaves. hp = hidden-talent share this viewer cannot see (hidPen). Read-only, no RNG */
function potAgeCap(p,cur){ return p&&!p.prospect&&p.age>=29?cur+Math.max(0,31-p.age)*2:Infinity; }
function potFix(p,v,cur){ return Math.min(Math.max(v,cur),potAgeCap(p,cur)); }
function potCtr(p,hp,cur){ if(cur==null)cur=Math.round(ovr(p)); return potFix(p,(p.pot||0)-(hp||0),cur); }
/* AI valuation: true ceiling (AI clubs know it) under the same age rule. Off while the world is built (start world unchanged) */
function potAI(p){ return ageNew()?Math.min(p.pot||0,Math.max(potAgeCap(p,ovr(p)),ovr(p))):p.pot; }
function youngGrowF(p,age,play,svc){ if(!ageNew()||p.foreign||age>YOUNG_GROW_AGE||svc==='현역')return 1; return 1+YOUNG_GROW_X*clamp((play-.8)/.35,0,1); }
function develop(p){
  try{ proDrift(p); }catch(e){} try{ hidReveal(p); }catch(e){} potShape(p); /* ceiling shape (10_draft, owner 11-29): once per player, before this winter reads the potential */
  if(!p.dt)p.dt=rollDT(); const T=dtSpan(p); const o=ovr(p),potBefore=p.pot; const age=p.age; initPers(p); const pg=persGrowF(p); /* 외국인도 국내 선수와 같은 성장 규칙(사용자 11-11) */ const potCap=()=>Math.max(p.pot,o); /* 잠재력은 넘을 수 없다(원래 능력이 더 높으면 그대로) */
  const svc=p.mil&&p.mil.until&&p.mil.from<=G.day&&p.mil.until>G.day?p.mil.unit:null;
  const r0={...p.r}; /* 겨울 한 해 성장 상한(WIN_GROW_CAP, 상무는 MIL_GROW_CAP)용 시작 능력 */ { const pre=p.gy&&p.gy.pre&&p.gy.y===G.year+1?p.gy.o:null, fo=Math.floor(o*100+1e-6)/100; p.gy={y:G.year+1,o:pre!=null?Math.min(pre,fo):fo}; } /* pre: 해 넘김(09_stoveleague)이 지난 시즌 남은 분기 몫을 반영하기 전에 잡아 둔 값. 그 몫도 새해 첫날 한 번에 오르므로 새해 +5 안에 센다 */ /* 다음 해(겨울 성장이 속한 해)의 기준점: 캠프·훈련도 이 값 +5 안에서만(YEAR_GROW_CAP) */
  /* 군 복무 중에는 우리 구단 시설·코치·감독이 아니라 상무 야구단(또는 군) 환경에서 지낸다. 현역은 야구 훈련을 하지 못한다 */
  const play=svc==='현역'?.55:svc==='상무'?1:svc===MIL_SOC?.7 /* 사회복무요원: 근무 뒤 개인 훈련 */:p.team!=null?playShare(p):.85, fac=svc?MIL_FAC[svc]||MIL_FAC['현역']:p.team!=null?facEff(p):FAC[2];
  const club=p.team!=null&&!svc; const ti=club&&p.trI&&p.trI.n&&(p.trI.y===G.year||p.trI.y===G.year-1)?p.trI.s/p.trI.n:1; delete p.trI; /* 그 시즌 평균 훈련 강도(76_dev_plan) */ const devMgr=club&&G.mgr?mgrFx(p.team):null,yf=devMgr?1+(devMgr.youth-50)/150:1;
  p.devLog={y:G.year,tid:p.team,play,fac:fac.l,manager:devMgr&&devMgr.name?{id:devMgr.id??null,name:devMgr.name,youth:devMgr.youth}:null,reasons:[]};
  /* 잠재력 실현율(숨김, 사용자 11-12: 잠재력만 믿고 모으면 망할 수도 있어야 한다. 잠재력만큼 크는 선수는 드물다).
     처음 성장할 때 정한다: 약 30%는 불발(잠재력까지 남은 몫의 30~60%), 50%는 부분(60~90%), 20%만 거의 다(90~100%). 프로의식이 좋을수록 높다.
     스카우트가 보는 잠재력(p.pot)은 그대로라 별 다섯 유망주도 안 터질 수 있다. 실현 상한 = 기준 능력 + (잠재력-기준)×실현율 */
  if(p.realK==null&&!p.foreign&&age<=25){ const u=R(); const nw=realKNew(p); let k=nw?(u<REALK_LO*REALK_LO_PRO?rnd(.25,.6):u<REALK_MID?rnd(.75,.95):rnd(.9,1)):u<REALK_LO?rnd(.25,.6):u<.8?rnd(.6,.9):rnd(.9,1); k+=((p.pers&&p.pers.pro!=null?p.pers.pro:10)-10)*.035-Math.max(0,((p.pers&&p.pers.temp)||10)-13)*.02+(((p.pers&&p.pers.amb)||10)-10)*.012; /* 좋은 선수: 프로의식·야망 높고 예민도 낮음 */ /* 멘탈이 실현율을 크게 가른다(사용자 11-12): 성실성 4면 -0.21, 16이면 +0.21, 예민하면 더 낮게 */ if(p.blue&&p.pot<66&&R()<BLUE_FLOOR_P)k=Math.max(k,rnd(.5,.7)); /* 대어(그해 신인 잠재력 상위 셋): 아마추어 시절부터 검증돼 불발이 드물다(10_draft). 국가대표감 이상은 그대로 둬서 S급은 여전히 드물게 */ /* 드래프트 보정(11-17): 하한 0.62~0.8을 늘 주던 것을 35%만, 0.5~0.7로. 1~3순위도 실패할 수 있다(구단주: 모든 1라운더가 성공하는 것도 아니고) */ if(p.starT)k=Math.max(k,STAR_REALK); /* 세대 재능(10_draft starTail): 실현율 하한 */ p.realK=Math.round(clamp(k,.2,1)*100)/100; p.potB=Math.round(o*10)/10; if(R()<BLOOM_P)p.bloomY=G.year+ri(1,4); } lateBloomRoll(p,age);
  /* 늦게 터지는 재능(11-17 드래프트 보정): 처음 성장 때 BLOOM_P 확률로 1~4년 뒤 잠재력이 60~68(원래 척도, 이미 높으면 +4~8)·실현율 0.85 이상이 되고, 그해 겨울에 남은 여지의 25~40%가 한꺼번에 큰다(30대 늦깎이와 같은 방식). 지명 순번·출신과 무관하다.
     KBO 골든글러브 국내 수상자 2011–2025(51명, 위키백과 'KBO 골든글러브'와 선수별 드래프트 순위)는 단일 드래프트로 환산해 1라운드 27.5%·2라운드 29.4%·3라운드 5.9%·4~6라운드 21.6%·7라운드 이하 7.8%·미지명 7.8%에서 나왔다.
     게임은 지명 때 잠재력이 결과를 거의 정해 특급의 80% 넘게 1라운드였다. 26세가 지나면 없어진다 */
  let bl=false; if(p.bloomY!=null){ if(age>26)delete p.bloomY; else if(G.year>=p.bloomY){ bl=true; p.pot=potRaise(p,Math.min(78,Math.max(p.pot+ri(4,8),rnd(60,68)))); p.realK=Math.max(p.realK??0,Math.round(rnd(.85,1)*100)/100); delete p.bloomY; p.devLog.reasons.push('bloom'); story(p,`${G.year} 늦게 터진 재능: 잠재력이 크게 올랐다`); } }
  const lb=lateBloomHit(p,age); if(lb)p.devLog.reasons.push('late-bloom');
  /* cafe 12-03 (다찌리찌·pjunon: rookies barely grow, HS picks lose to college picks). Realisation base: the shortfall (1-realK) counts only the last RK_SPAN of the gap.
     The first part of an 18-year-old's gap is physical maturing that happens anyway (a college senior did it at school), so an HS pick no longer loses about twice the
     college pick's share for the same ceiling. Off in world build (start world unchanged); same rule for every club; no RNG */
  const potEff=potEffOf(p);
  const gap=Math.max(0,potEff-o); let base=0, dB=0;
  if(age<=T.grow){
    const tf=p.dt==='early'?1.25:p.dt==='late'?(T.vl&&age<=28?.35:.85):p.dt==='stall'?.35:1; const rate=clamp(tf/(T.grow-age+1.5),tf>=.85?(ageNew()&&age<=YOUNG_GROW_AGE&&!p.foreign?YOUNG_RATE_LO:GROW_RATE_LO):.04,GROW_RATE_HI); /* 남은 성장 연수에 맞춰 조금씩: 18세 1순위도 20대 중반에 정점(예전엔 남은 잠재력의 20~34%를 해마다 채워 20~21세에 리그 정상급이 됐다) */
    const env0=play*fac.g*yf*(club&&G.coach?coachDevMult(p):1)*(club?mpickMult(p):1)*(club?teamMeetingDevMult(p):1)*(club?frtDevGrowM(p):1)*ti, env=Math.min(Math.min(env0,GROW_ENV_CAP)*pg,GROW_ENV_CAP); p.devLog.env=+(env0*pg).toFixed(3); if(club&&teamMeetingDevMult(p)>1)p.devLog.reasons.push('meeting-focus'); if(env0>GROW_ENV_CAP||env0*pg>GROW_ENV_CAP)p.devLog.reasons.push('env-cap'); base=gap*rate*(p.ovsEnv?1:WINTER_F)*rnd(.65,1.35)*(p.dt==='stall'?Math.pow(env,.3):env)*youngGrowF(p,age,play,svc)+N(0,1); /* 겨울(1월 1일) 성장. 일부는 스프링·마무리캠프로 옮겼다(WINTER_F). 해외파(ovsEnv)는 우리 캠프에 가지 않으니 한 해 몫을 겨울에 다 받는다(11-17: 캠프 몫 30%를 통째로 잃어 해외 유망주·젊은 빅리거가 국내 또래보다 덜 컸다) */ /* 정체형: 환경을 아무리 갖춰 줘도 효과가 작다 */
    // 잠재력 변화: 정체형은 해마다 깎이고, 많이 뛰고 좋은 시설이면 가끔 터진다
    if(p.dt==='stall')p.pot-=rnd(.5,2.5);
    if(R()<.05*play*fac.g)p.pot=potRaise(p,p.pot+ri(3,7));
    if(!p.foreign&&age<=24&&p.pot-(p.potRe||0)<54&&p.draft&&p.draft.rd>=3&&R()<.07*play*pg){ /* review10 12-12: gate on the potential without the 12-12 season reviews (potRe), so they add or remove no main R() call */ const up=ri(4,9); p.pot=potRaise(p,p.pot+up); if(p.team===G.user)story(p,`${G.year} 하위 지명의 반란: 잠재력이 눈에 띄게 올랐다`); } /* 하위 지명 선수도 기대 이상으로 크는 사례(커뮤니티 피드백 11-07) */
    if(R()<(p.dt==='stall'?.12:.05))p.pot-=ri(3,8);
    if(p.dt==='late'&&age>=27)p.pot=potRaise(p,p.pot+rnd(0,1.5));
    if(T.vl&&svc!=='현역'&&age>=30&&gap>=3&&R()<.22*pg){ base+=gap*rnd(.35,.7); p.boomY=G.year+1; story(p,`${G.year} ${age}세에 늦깎이로 터짐`); } /* 30대 초반에 터지는 대기만성형 */
  } else if(age<=T.peak){ base=N(PEAK_MU,1.1)+(p.dt==='late'?gap*.25*play*fac.g*pg:0); }
  else { const AV=ageNew(), cf=club&&G.coach?1.15-.15*coachDevMult(p):1, nz=N(0,1.1), bf=(K,st)=>Math.max(-(age-T.fall+1)*K*fac.d*cf-.2+nz,age<=36?-2.4:-3.6)-(age>=37?st:0); base=bf(AV?AGE_DECL_KV:AGE_DECL_K,AV?AGE_37_V:.8); if(AV)dB=bf(AGE_DECL_K,.8)-base; if(age<T.fall){ base=N(-.2,1); dB=0; } } /* dB: pure body abilities (AGE_PW 1) keep the old skill-decline share, so body aging is unchanged (review2 11-25) */
  if(bl)base+=gap*rnd(.25,.4)*eliteGrowF(o+gap*.4); if(lb)base+=gap*LB_BURST; /* late-round bloom: deterministic share, no main RNG */ /* 늦게 터진 재능: 그해 한꺼번에(정상급 수 억제는 같은 식) */
  /* 해마다 같은 방향으로 크지 않는다: 11%는 퇴보(슬럼프·나쁜 습관·폼 붕괴), 6%는 각성. 정체형은 퇴보가 더 잦다.
     퇴보해도 잠재력은 남아 있어서 젊으면 다음 해에 일부 되찾는다 */
  /* owner 12-16: a prime-age slump is lost form, not lost talent. The next two winters may win part of it back (side stream, no main R()); it may also never come back. Good work ethic helps, age hurts. Off in world build. */
  if(p.slR&&ageNew()&&svc!=='현역'&&p.slR.y<G.year){ const S=p.slR, ch=clamp(.45+(((p.pers&&p.pers.pro)??10)-10)*.03-Math.max(0,age-30)*.06-(S.n||0)*.15,.1,.75), [hit,f]=withRng(rngHash('formBack',p.id,G.year),()=>[R()<ch,rnd(.4,.9)]); if(hit){ base+=S.v*f; p.devLog.reasons.push('form-back'); story(p,`${G.year} 흐트러졌던 폼을 되찾았다`); delete p.slR; } else if((S.n=(S.n||0)+1)>=2)delete p.slR; }
  if(age<=33){ const x=R(), st=p.dt==='stall'; const pr=p.pers.pro; const dn=((st?.28:.2)+Math.max(0,10-pr)*.02+Math.max(0,(p.pers.temp||10)-13)*.012)*(age>T.grow?AGE_SLUMP_F:1), /* 성장 구간 뒤(전성기·노화)는 퇴보 확률 3분의 1(11-20) */ up=(st?.02:.06)*(pr>=14?1.3:pr<=7?.6:1); /* 실제 KBO는 한 해에 오른 선수보다 떨어진 선수가 많은 해도 흔하다(사용자 11-12): 퇴보 11%→20%(프로의식 낮으면 더) */ /* 프로의식이 낮으면 퇴보가 잦고 각성은 드물다 */
    if(x<dn){ const s=age<=YOUNG_NOISE_AGE?-rnd(YOUNG_SLUMP[0],YOUNG_SLUMP[1]):-rnd(1.5,4.5); base+=s; p.slumpY=G.year+1; p.devLog.reasons.push('slump'); if(ageNew()&&age>T.grow)p.slR={y:G.year,v:-s}; } else if(x<dn+up){ base+=rnd(1.5,4); p.boomY=G.year+1; } }
  if(age<=29&&!svc)base+=N(age<=YOUNG_NOISE_AGE?YOUNG_NOISE_MU:-.25,.9); /* 젊은 선수도 해마다 들쭉날쭉: 성장 구간에서도 정체·후퇴가 섞인다 */
  if(base>0&&!p.prospect){ const lf=growLevelF(); if(lf!==1)base*=lf; } if(base>0&&!p.prospect)base*=eliteGrowF(o,p); /* 정상급 꼬리 억제(10_draft) */ /* 리그 수준 유지(커뮤니티 피드백 11-11: 상향 평준화) */
  let renC=false; if(ageNew()&&club&&!p.prospect){ /* imports too (owner 12-03: 외국인도 하락이 한국인처럼) */ const ra=retRenAdj(p,age); if(ra>0){ base+=ra; p.pot=Math.max(p.pot,o+ra+1); story(p,`${G.year} 늦게 찾아온 전성기: 기량이 다시 올랐다 (${RET_ARCH_L.ren})`); } else if(ra<0){ base+=ra; renC=true; story(p,`${G.year} 급격한 노쇠: 기량이 크게 떨어졌다`); } } /* fmkorea 11-25 retirement archetype 'ren' (09_stoveleague): bump then cliff, no RNG; renC skips the elite soft decline that year */
  /* FA로이드: FA를 한 해 앞둔 첫 FA 후보는 동기부여로 한 번 더 큰다(대어가 시장에 나오게) */
  if(!p.foreign&&p.team!=null&&p.lastFA==null&&p.svc===faSvc(p)-1&&age>=23&&age<=33&&age>T.grow)base+=rnd(.4,1.8)*play;
  const tc=svc?(delete p.trD,null):typeof trnCost==='function'?trnCost(p):null; /* 복무 중 겨울에는 입대 전 집중 훈련 비용을 매기지 않는다(검수 11-09zy) */ /* 훈련 방향 비용: 한 항목에 집중한 만큼 다른 항목의 성장 기회가 준다 */
  const stam0=(p.isP?p.r.sta:p.r.vit)??50; initPers(p); const agK=clamp(1-(stam0-50)*.012-((p.pers.pro??10)-10)*.025,.7,1.4); /* 노화 하락 폭: 체력이 높고 프로의식이 강하면 덜 떨어진다(사용자 11-08). 부상 후유증 하락은 따로(injury) */
  const AN=ageNew(), a1=age+1, pw=k=>AGE_PW[k]??.5, am=ageMent(p), phK=clamp(1-am*AGE_MENT_PH,.6,1.4); /* 카페 11-21: 신체 노화는 멘탈(프로의식·예민도)만 본다(체력이 높다고 체력이 덜 늙지 않는다). 후속: ±25%→±40% */
  for(const k in p.r){
    let dk=base+(pw(k)>=1?dB:0)+N(0,(k==='eye'||k==='ctl'?.6:1)), dP=0;
    if(age>=T.fall-1){ // 노화: 신체 능력이 먼저 떨어진다
      if(AN){ if(base<0)dk-=base*(AGE_MENT_F+AGE_MENT_SK*Math.max(0,am))*(1-pw(k)); } else dk-=PHYS[k]*(age-T.fall+2)*AGE_PHYS_K*fac.d; /* 카페 11-21: 기술 몫은 공통 하락을 덜 받는다 */
      if(p.dt==='vet'&&PHYS[k]<=0&&age<=VET_SKILL_AGE)dk=Math.abs(dk)*.5+rnd(.3,1.3); // 기술형: 컨택·선구안·제구는 오히려 는다
    }
    if(dk>0&&club)dk*=coachToolMult(p,k);
    if(dk>0&&k==='sta'&&p.isP)dk*=staUseF(p); /* 체력은 길게 던져야 붙는다: 계투로만 던진 투수는 체력이 덜 큰다 */
    if(svc==='현역')dk=Math.min(dk,0); /* 현역: 야구를 하지 못해 늘지 않는다(아래에서 조금씩 떨어진다) */
    if(tc&&tc[k]&&dk>0){dk=Math.max(0,dk-tc[k]);if(!p.devLog.reasons.includes('training-opportunity'))p.devLog.reasons.push('training-opportunity');} /* 성장 기회만 줄인다. 이미 퇴보 중인 능력은 더 깎지 않는다. */
    if(dk<0&&age>=T.fall-1&&svc!=='현역'){{ const nv=AN&&pw(k)<1; dk*=agK*(age>=34&&!renC&&o>=(nv?AGE_ELITE_OV:AGE_ELITE_O)?ageEliteF(nv?AGE_ELITE_FV:AGE_ELITE_F,age):1); }if(!p.devLog.reasons.includes('aging'))p.devLog.reasons.push('aging');}
    if(AN&&svc!=='현역'){ dP=-pw(k)*agePhys(a1,am)*fac.d*phK; if(pw(k)>=1){ const cap=agePhysCap(a1), v=p.r[k]+dk+dP; if(v>cap)dP-=Math.min(AGE_CAP_STEP,(v-cap)*AGE_CAP_PULL); } if(dP<0){ dk+=dP; if(!p.devLog.reasons.includes('aging'))p.devLog.reasons.push('aging'); } } /* 카페 11-21 신체 노화·나이 천장(엘리트 완만 하락 없음) */
    if(dk<0&&(age>=T.fall-1||dP<0)&&svc!=='현역'){ const h=dk*.5; dk-=h; (p.declP=p.declP||{})[k]=(p.declP[k]||0)+h; } /* 노화 하락은 절반만 새해에, 나머지는 6월 1일에: 겨울에 영입한 베테랑이 계약 직후 한꺼번에 무너지지 않게(커뮤니티 피드백 11-08) */
    if(p.agCl)dk=agClCapDk(p,k,dk); /* cafe 12-02: a collapsed skill never grows back (04c_age_cliff) */
    p.r[k]=clamp(p.r[k]+dk,20,80);
  }
  if(svc==='현역')p.devLog.reasons.push('military');
  if(svc==='현역')for(const k in p.r)p.r[k]=clamp(p.r[k]-rnd(.5,2.2),20,80);
  roundR(p);
  { const car=p.gcar>0&&svc!=='현역'&&age<T.fall?p.gcar:0; if(car>0){ for(const k in p.r)p.r[k]=clamp(p.r[k]+car,20,80); roundR(p); p.devLog.reasons.push('carry'); } if(svc!=='현역')delete p.gcar; } /* 지난 겨울 상한에 잘린 몫을 이어 받는다(난수 없음). 현역 복무 중에는 그대로 둔다 */
  if(ovr(p)>potCap()+.05)setOvr(p,potCap()); /* 잠재력 돌파는 없다 */
  { const mil=svc==='상무', lim=p.gy.o+(mil?MIL_GROW_CAP:WIN_GROW_CAP), cap=Math.max(0,lim-o); const g=ovr(p)-o; if(g>cap+1e-9){ const f=cap/g; for(const k in p.r)if(r0[k]!=null)p.r[k]=clamp(r0[k]+(p.r[k]-r0[k])*f,20,80); roundR(p); growTrim(p,r0,lim); p.devLog.reasons.push(mil?'military-cap':'winter-cap'); if(!mil){ const c=Math.min(GROW_CARRY_MAX,g-cap); p.gcar=Math.max(.1,Math.round(c*10)/10); } }
    if(!mil){ let cut=false; for(const k in p.r)if(r0[k]!=null&&p.r[k]-r0[k]>WIN_SUB_CAP){ p.r[k]=r0[k]+WIN_SUB_CAP; cut=true; } if(cut){ roundR(p); p.devLog.reasons.push('sub-cap'); } } } /* 모든 선수: 겨울 한 해 종합 +5·능력 하나 +7.5까지(상무도 5, 넘친 몫 이월 없음) */ /* 상무 복무 중 겨울 한 해 성장 꼬리를 자른다(난수 없이 능력별 변화를 같은 비율로 줄임) */
  try{ twDevelop(p,r0,T,age,svc); }catch(e){ console.error(e); } try{ ageCliff(p,age,r0,renC||svc==='현역'); }catch(e){ console.error(e); } /* cafe 12-02 uneven aging: one skill may collapse from 31 (hash-seeded, off in world build) */ /* 이도류: 성장을 양쪽에 나눠 먹는다. 한쪽만 하면 다른 쪽은 녹슨다(47_two_way, 시드 난수) */
  const no=ovr(p);
  // 성장 구간이 끝나면 터지지 않은 잠재력은 사라진다
  if(age>=T.grow)p.pot=Math.min(p.pot,no+Math.max(0,(T.grow+3-age))*1.5+(age>T.grow?POT_TIDY_PEAK:1)+(T.vl?2:0)+(p.gcar||0)+(p.potUp&&p.potUp.y===G.year?p.potUp.v:0)); /* 올해 성적 보상으로 오른 잠재력(65_cur_eval potPerfSeason·potIntlUp)은 이번 정리에서 지켜 준다 */ /* 상한에 잘려 넘겨 둔 몫만큼은 남긴다 */
  p.pot=clamp(Math.max(p.pot,no),20,80);if(p.pot<potBefore)p.devLog.reasons.push('potential-reassessment');
  if(p.isP&&base>0&&svc!=='현역')p.velo+=N(.2,.4); if(ageNew()){ if(svc!=='현역')p.velo-=agePhys(age+1,ageMent(p))*AGE_VELO_K*fac.d+(age>=T.fall&&p.dt==='vet'?.2:0); } else if(age>=T.fall)p.velo-=.4+(p.dt==='vet'?.2:0); if(p.agCl)agClCapVelo(p); /* 카페 11-21: 구속 보정도 몸 나이 곡선(33세 -0.1·36세 -0.6·38세 -1.1km/h, 구위 하락분과 합쳐 35세 약 -1.3·37세 약 -2.3km/h) */
  (p.oh=p.oh||[]).push({y:G.year,o:Math.round(no)}); if(p.oh.length>12)p.oh.shift();
  p.age++;
}
function dtHint(p,sd){ // 스카우트·코치진이 보는 성장 유형 (정확도는 평가 오차에 따름)
  if(!p.dt||sd>6.5)return null;
  const wrong=hn('dt'+p.id,G.year)*sd>5.2; const k=wrong?rollDTfix(p):p.dt;
  return {early:'일찍 완성되는 유형으로 봅니다. 20대 후반부터 하락에 대비해야 합니다.',late:'늦게 꽃피는 대기만성형으로 봅니다. 20대 중반 이후에도 기다릴 가치가 있습니다.',stall:'성장이 정체될 우려가 있습니다. 재능만큼 크지 못할 수 있습니다.',vet:'신체 능력은 떨어져도 기술로 버티는 유형입니다. 30대에도 경쟁력을 유지할 것으로 봅니다.',norm:null}[k]; }
function rollDTfix(p){ return ['norm','early','late','stall','vet'][Math.floor(u01('dtw',p.id)*5)]; }

/* ===== 분기 성장(사용자 11-11: 성장은 분기로 나눠 천천히 크기도, 정체·하락도 한다) =====
   겨울에 한 해 변화량을 정하고(develop), 겨울에는 일부만 반영한다: 크는 능력 35%(비시즌 훈련), 떨어지는 능력 50%.
   나머지는 시즌 중 세 번(5/1·6/20·8/10)에 나눠 반영하는데 분기마다 비중이 다르다. 15% 확률로 한 분기는 일시적으로 거꾸로 갔다가 다음 분기에 되찾는다.
   1년 최종 변화량은 예전과 같고, 중간에 최종값을 넘지 않는다(거꾸로 가는 분기는 마지막 분기가 되지 않는다) */
const DEVQ_D=[[5,1],[6,20],[8,10]];
function devQWeights(){ const a=[0,1,2].map(()=>Math.max(.05,N(1,.6))); if(R()<.15){ const i=R()<.5?0:1; a[i]=-rnd(.15,.45); }
  const S=a.reduce((x,y)=>x+y,0); return S>.3?a.map(x=>+(x/S).toFixed(3)):[.34,.33,.33]; }
function devSplit(p,B){ if(!p||!B)return; const D={}; let any=false; for(const k in p.r){ if(B[k]==null)continue; const d=p.r[k]-B[k]; if(Math.abs(d)<.05)continue; const w0=d>0?.35:.5; p.r[k]=B[k]+d*w0; D[k]=+(d*(1-w0)).toFixed(3); any=true; }
  if(!any){ delete p.devQ; return; } p.devQ={y:G.year+1,D,w:devQWeights(),i:0}; }
function devQApply(p,i){ const Q=p.devQ; if(!Q||Q.i!==i)return 0; const o=ovr(p); const w=Q.w[i]; const active=milServing(p)&&p.mil.unit==='현역'; if(active)for(const k in Q.D)if(Q.D[k]>0)Q.D[k]=0; /* 현역으로 입대한 뒤에는 구단 환경에서 예약한 성장분이 남거나 전역 뒤 되살아나지 않는다. 하락분은 유지한다. */ const gr0={...p.r}; for(const k in Q.D){ if(p.r[k]==null)continue; const d=Q.D[k]*w; p.r[k]=clamp(p.r[k]+(active?Math.min(0,d):d),20,99); } Q.i=i+1; if(Q.i>=3)delete p.devQ; if(p.gy&&p.gy.y===G.year)growYearCap(p,gr0); /* 분기 몫의 반올림·가중치 합 오차도 한 해 +5 안에서(YEAR_GROW_CAP) */ return ovr(p)-o; }
function devQDaily(){ const day=G.day; const i=DEVQ_D.findIndex(([m,d])=>KD(m,d)===day); if(i<0)return; const mine=[];
  for(const p of Object.values(G.players)){ if(!p.devQ)continue; if(p.devQ.y!==G.year){ if(p.devQ.y<G.year){ for(let j=p.devQ.i;j<3;j++)devQApply(p,j); } continue; } /* 지난 해 남은 몫(예전 저장·날짜 건너뜀)은 한꺼번에 */
    const dd=devQApply(p,i); if(p.team===G.user&&!G.unemp&&Math.abs(dd)>=.6)mine.push({p,dd}); }
  if(G.unemp||!mine.length)return; const up=mine.filter(x=>x.dd>0).sort((a,b)=>b.dd-a.dd).slice(0,5), dn=mine.filter(x=>x.dd<0).sort((a,b)=>a.dd-b.dd).slice(0,5);
  const ln=x=>`${x.p.name}(${posLabel(x.p)}, ${x.p.age}세) 종합 ${x.dd>0?'+':''}${(dv(ovr(x.p))-dv(ovr(x.p)-x.dd))}`;
  mail('코치진',`${i+1}분기 성장 보고`,`시즌 중 성장이 반영됐습니다(${['5월','6월 말','8월 중순'][i]}).\n\n오른 선수: ${up.map(ln).join(', ')||'없음'}\n주춤한 선수: ${dn.map(ln).join(', ')||'없음'}\n\n겨울에 정해진 한 해 변화가 분기마다 나뉘어 들어오며, 어떤 분기는 정체되거나 잠시 떨어지기도 합니다.`,{kind:'선수'}); }
function devQText(p){ const Q=p&&p.devQ; if(!Q||Q.y!==G.year)return ''; const left=DEVQ_D.slice(Q.i).map(([m,d])=>`${m}/${d}`).join('·'); const s=Object.values(Q.D).reduce((a,v)=>a+v,0); return left?`시즌 중 ${s>=0?'성장':'변화'} 남음(${left} 반영)`:''; }
