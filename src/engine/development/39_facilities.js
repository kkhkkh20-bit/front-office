/* ===== 훈련 시설·구단 버스: 단계, 공사, 유지비, 성장·부상 효과 ===== */
const FAC=[null,{l:'낡은 시설',g:.88,d:1.1},{l:'기본 시설',g:.94,d:1.05},{l:'중급 시설',g:1,d:1},{l:'최신 시설',g:1.06,d:.95},{l:'최고 수준 시설',g:1.12,d:.9}];
const FAC_UPKEEP=[0,80,160,280,450,700];
const facLv=tid=>tid===G.user?((G.fac&&G.fac.lv)||2):(G.teams[tid].fac||3);
/* 세부 시설: 실제 구단 2군 훈련 단지·재활센터·트래킹 장비 투자를 항목별로 나눈다. 단계 0~3 */
const FACI={
  indoor:{l:'실내 연습장',lv:['없음','간이 실내 연습장','실내 연습장','실내 훈련동'],c:[0,1500,4000,8000],days:[0,120,180,240],up:[0,40,90,160],d:'실내에서 반복 훈련할 환경을 갖춥니다. 훈련의 질을 조금 돕지만 재능이나 성장을 보장하지는 않습니다.'},
  weight:{l:'웨이트·컨디셔닝',lv:['없음','기본 웨이트장','컨디셔닝 센터','퍼포먼스 센터'],c:[0,600,1500,3000],days:[0,60,90,120],up:[0,30,60,110],d:'근력·유연성과 몸상태를 관리합니다. 피로 회복과 부상 예방을 돕고 신체 쇠퇴를 조금 완화합니다.'},
  rehab:{l:'재활·회복 센터',lv:['없음','물리치료실','재활센터(수중 치료)','회복 센터(냉각·수면 관리)'],c:[0,800,2000,4000],days:[0,60,90,150],up:[0,30,70,120],d:'부상 복귀가 빨라지고 시즌 중 피로가 더 빨리 풀립니다.'},
  lab:{l:'피칭·타격 랩',lv:['없음','랩소도·영상 장비','트래킹 랩(고속 카메라)','바이오메카닉스 랩'],c:[0,500,1500,3500],days:[0,30,60,90],up:[0,40,90,180],d:'투구·스윙을 측정해 훈련을 보조합니다. 트래킹 분석원의 해석이 도움이 되며 모든 선수의 능력이 자동으로 오르지는 않습니다.'},
  fut:{l:'2군 구장',lv:['낡은 공용 구장','천연잔디 교체','조명·불펜·라커룸 개선','2군 전용 구장'],c:[0,2000,5000,10000],days:[0,150,210,300],up:[0,50,100,180],d:'2군에서 뛰는 25세 미만 선수의 훈련을 돕고 2군 경기의 부상 위험을 줄입니다.'},
  dorm:{l:'선수 숙소·식당',lv:['없음','기숙사','기숙사·영양 식당','선수촌'],c:[0,1000,2500,5000],days:[0,120,180,240],up:[0,30,60,100],d:'수면·영양과 생활을 관리합니다. 피로 회복을 돕고, 어린 선수는 적응과 기분 관리에도 도움을 받습니다.'}};
const FAC_MAX=6;
const facImpact=lv=>{ lv=Number(lv)||0; return lv<=3?lv:3+(lv-3)*.2; }; /* 4~6단계는 한 단계 .2(사용자 피드백 11-12: 시설만 올려도 몇 년 안에 우승권이 되던 것. 예전 .35) */
for(const F of Object.values(FACI)){const c=F.c[3],days=F.days[3],up=F.up[3];F.lv.push(F.l+' 전문화',F.l+' 통합 캠퍼스',F.l+' 선도 연구센터');for(let lv=4;lv<=FAC_MAX;lv++){F.c.push(Math.round(c*Math.pow(1.7,lv-3)/100)*100);F.days.push(days+(lv-3)*90);F.up.push(Math.round(up*Math.pow(1.45,lv-3)));}}
const FACK=Object.keys(FACI);
/* 구장·선수단 지원 시설(구단주 11-27, 카페 카르텔: 트랙맨·호크아이 같은 장비, 라커룸, 실내 불펜장). 0~3단계, 모든 구단 같은 공사·유지비·선행 규칙(57_club_econ).
   훈련 시설(FACK)과 따로 둔다: 종합 등급·성장 배수·시설 연식에는 들어가지 않는다(새 게임 세계와 기존 시설 효과가 그대로).
   - 데이터 분석 장비: 구장에 다는 측정 장비. 선수 능력을 '읽는' 정확도만 돕는다(평가 오차 단계마다 -4%, 우리 스카우트·분석팀과 AI 드래프트 평가 같은 식).
     피칭·타격 랩은 '훈련'(성장 보조)이라 효과가 겹치지 않는다. 랩의 성장 몫은 트래킹 분석원(anaPow)만 키운다.
   - 라커룸·클럽하우스: 팀 분위기가 나아질 때 회복이 빨라지고(30_chemistry), FA·외국인 선수가 조금 더 반긴다.
   - 실내 불펜장: 구원 투수 피로가 조금 더 빨리 풀린다(facFatRecovery). */
FACI.ana={l:'데이터 분석 장비',lv:['없음','트랙맨 레이더(투구·타구 추적)','호크아이 광학 추적','통합 데이터 센터'],c:[0,800,2000,4000],days:[0,30,60,120],up:[0,50,100,180],max:3,d:'구장에 투구·타구·선수 움직임 추적 장비를 답니다. 우리 선수와 다른 구단 선수의 능력을 읽는 정확도가 조금 좋아집니다. 훈련 효과(피칭·타격 랩)와는 따로입니다.'};
FACI.locker={l:'라커룸·클럽하우스',lv:['없음','라커룸 리모델링','클럽하우스(휴게·가족실)','최신 클럽하우스'],c:[0,700,1800,3600],days:[0,60,120,180],up:[0,25,50,90],max:3,d:'선수들이 쉬고 모이는 공간을 갖춥니다. 팀 분위기 회복을 돕고 선수 영입 때 구단에 대한 인상을 조금 개선합니다.'};
FACI.pen={l:'실내 불펜장',lv:['없음','간이 실내 불펜','실내 불펜장(트래킹 마운드)','투수 전용 실내 훈련동'],c:[0,600,1500,3000],days:[0,60,90,150],up:[0,20,45,80],max:3,d:'날씨와 상관없이 몸을 풀고 투구를 점검할 실내 불펜입니다. 구원 투수의 피로가 조금 더 빨리 풀립니다.'};
FACI.hq={l:'스카우트 본부',lv:['없음','영상 검토실','국내·해외 보고실','통합 스카우트 본부'],c:[0,700,1800,3800],days:[0,60,120,180],up:[0,45,105,200],max:3,d:'아마추어 평가 오차를 줄이고 해외 리그 영상 관찰 범위를 넓힙니다. 해외 파견과 현장 관찰은 여전히 필요합니다.'};
const FACX=['ana','locker','pen','hq'], FACKA=[...FACK,...FACX];
const facMax=k=>(FACI[k]&&FACI[k].max)||FAC_MAX;
/* cafe 12-11: a facility level is always a whole step 0..facMax. Any other value (NaN, 1.5, junk) is read as its floor, or 0 when it is not a number. */
function facLvN(v,k){ v=Number(v); return Number.isFinite(v)?clamp(Math.floor(v),0,facMax(k)):0; }
/* 지원 시설 단계(효과용). 세계 생성 중에는 0(시작 세계가 그대로). 다른 구단 기본값도 0(훈련 시설의 리그 기본 2단계와 다르다) */
function facXLv(tid,k){ if(WORLD_BUILD||tid==null)return 0; const S=tid===G.user?G.fac:(G.teams&&G.teams[tid]&&G.teams[tid].fi); return S&&S.it?clamp(S.it[k]||0,0,3):0; }
const FACX_FX={ana:.04,lockChem:.04,lockFa:.002,lockFo:.002,pen:.03};
const facHqCoverage=tid=>[0,4,7,9][facXLv(tid,'hq')];
const facHqAccuracy=tid=>1-[0,.04,.07,.09][facXLv(tid,'hq')];
function facAnaSdm(tid){ return 1-FACX_FX.ana*facXLv(tid,'ana'); }
/* 구단 버스: 원정 경기 피로. 다른 구단은 우등 버스 기준 */
const BUS=[{l:'일반 버스',f:.10,c:0,up:0},{l:'우등 버스',f:.02,c:250,up:40},{l:'리무진 버스',f:-.06,c:600,up:100}];
function busLv(tid){ if(tid!=null&&tid!==G.user){ const t=G.teams[tid]; return t&&t.bus!=null?t.bus:1; } return G.bus!=null?G.bus:1; } /* 우리가 떠난 구단은 우리가 산 버스를 그대로 쓴다(team.bus) */
/* 공사·운영 변경이 실제 확정된 구단에 단계·비용·예정일의 스냅숏을 남긴다. */
function clubFacilityHistory(kind,tid,label,stage,b){ b=b||{}; const info=[]; if(b.c!=null)info.push(`${b.costLabel||'공사비'} ${money(b.c)}`); if(b.src)info.push(b.src); if(kind==='fac'&&stage==='착공'&&b.pa&&b.pm>G.day){ stage='건립 발표(인허가)'; info.push(`착공 예정 ${dstr(b.pm)}`); } /* 12-18 QC #2: the real '착공' line comes on the permit end day (facPermitLog) */ if(b.done!=null)info.push(`${stage==='착공'||stage==='건립 발표(인허가)'?'완공 예정':'당초 완공 예정'} ${dstr(b.done)}`); if(typeof b.cap==='number')info.push(`${b.cap.toLocaleString('ko-KR')}석`); if(stage==='완공'||stage==='개장')info.push(`실제 ${dstr(G.day)}`); chron(kind,`${label}${b.lv!=null?` ${b.lv}단계`:''} ${stage}${info.length?` (${info.join(' · ')})`:''}`,null,tid,{source:b.source||`facility:${kind}:${stage}:${label}:${b.lv??''}:${b.done??G.day}`}); }
function buyBus(lv){ lv=+lv; if(!BUS[lv]||lv<=busLv())return '지금보다 좋은 버스만 살 수 있습니다.'; const t=team(G.user); const c=BUS[lv].c; if(spendable(G.user)<c)return `쓸 수 있는 돈이 부족합니다(${money(c)} 필요). ${spendWhy()}.`; if(!ownerCapitalOK(G.user,c))return OWNER_CAPITAL_SHORT; ledgerPay(G.user,'facB',c,{me:true}); /* 현금 몫은 시설 투자(이미 낸 돈) 줄에(원장 검수 11-19 #6) */ G.bus=lv; clubFacilityHistory('fac',G.user,`구단 버스 ${BUS[lv].l}`,'교체',{lv,c,costLabel:'구입비'}); addLog(`구단 버스를 ${BUS[lv].l}(으)로 바꿨습니다(${money(c)}).`); return ''; }
function facInit(){ G.fac=G.fac||{lv:2,build:null}; if(!G.fac.it){ const b=clamp(Math.round(((G.fac.lv||2)-1)*.75),0,3); G.fac.it={}; for(const k of FACK)G.fac.it[k]=k==='lab'?Math.max(0,b-1):b; if(G.fac.build){ for(const k of FACK)G.fac.it[k]=Math.min(3,G.fac.it[k]+1); G.fac.build=null; } G.fac.bld={}; G.fac.up0=facUpOf(G.fac.it); /* 처음 맡을 때 유지비: 이직하면 이보다 늘어난 만큼이 AI 결산의 증설분 */ } G.fac.bld=G.fac.bld||{}; G.fac.dn=G.fac.dn||{}; facRecalc(); }
function facRecalc(){ const it=G.fac.it; const avg=sum(FACK.map(k=>facLvN(it[k],k)))/FACK.length; G.fac.lv=clamp(Math.round(1+avg*4/3),1,5); const u=G.teams&&G.teams[G.user]; if(u)u.fac=G.fac.lv; } /* team.fac(스태프 영입 매력 등)도 실제 시설과 맞춘다 */
function facUpkeep(){ const bu=BUS[busLv()].up; if(!G.fac||!G.fac.it)return FAC_UPKEEP[facLv(G.user)]+bu; return sum(FACKA.map(k=>FACI[k].up[facLvN(G.fac.it[k],k)]))+bu+(typeof facCityUp==='function'?facCityUp(team(G.user)):0); } /* 지자체 약속(지역 채용) 몫 포함 */ /* 버스 운영비 포함 */
function facOf(k){ return G.fac&&G.fac.it?G.fac.it[k]||0:1; }
/* 성장·노화 배수: 모든 구단이 세부 시설을 쓴다(다른 구단 시설은 team.fi, 66_fac_ai.js) */
/* 시설은 훈련 환경을 소폭 보조하고 몸상태 관리에 무게를 둔다. 수치는 게임 보정값이며 현실의 인과 효과 추정치가 아니다. 과거 세계 생성은 기존 규칙을 유지한다. */
function facBaseEff(lv){ const v=FAC[lv]||FAC[2]; if(WORLD_BUILD)return v; return {l:v.l,g:([0,.97,.985,1,1.02,1.04][lv]||.985),d:([0,1.02,1.01,1,.99,.98][lv]||1.01)}; }
function facFatRecovery(tid,p){ if(tid==null)return 1; const lv=k=>facImpact(facLvK(tid,k)); if(WORLD_BUILD)return 1+lv('rehab')*.06; const young=p&&p.age<=23; return clamp(1+lv('rehab')*.04+lv('weight')*.01+lv('dorm')*(young?.01:.005),1,1.216)*(p&&p.isP&&!isSPr(p)?1+FACX_FX.pen*facXLv(tid,'pen'):1); } /* 실내 불펜장: 구원 투수만(0단계면 1) */
function facEff(p){ if(p.team==null)return FAC[2]; let S=null; try{ S=p.team===G.user?G.fac:facSt(p.team); }catch(e){ S=null; } /* 어느 구단 시설 상태를 읽을지만 다르다(우리 구단은 G.fac, 다른 구단은 team.fi). 계산식은 아래 하나 */ if(!S||!S.it)return facBaseEff(facLv(p.team));
  const fo=k=>Math.max(0,facImpact(S.it[k]||0)-facDis(S,k)); /* 공사 중인 시설은 훈련 효율이 잠시 떨어진다(57_club_econ) */
  const young=p.age<25; const futP=SPRC_GROW_CTX?.id===p.id?SPRC_GROW_CTX.group==='futures':(()=>{ const a=seasonTotal(p,G.year,'1군'), f=seasonTotal(p,G.year,'퓨처스'); return f&&(!a||(p.isP?(f.outs||0)>(a.outs||0):(f.pa||0)>(a.pa||0))); })();
  /* 모든 구단 같은 식(11-19 성장 점검, 구단주 원칙: 사용자 = AI). 예전에는 다른 구단만 세부 시설 평균으로 계산해(.94+평균×.03, 숙소·2군 구장은 평균과의 차이만) 같은 단계에서 젊은 2군 선수가 우리 구단에서 4~6% 더 컸다.
     시설마다 맡은 몫이 있는 공통 식을 쓴다. 현재 규칙은 실내·랩·2군 경기 환경이 훈련을 소폭 보조하고, 숙소·웨이트·재활은 피로·회복 관리가 중심이다. 분석팀도 그 구단의 anaPow를 쓴다. 과거 세계 생성에는 원래 효과를 보존한다 */
  let trk=0; try{ trk=anaPow('trk',p.team); }catch(e){ trk=0; }
  const g=WORLD_BUILD?.94+fo('indoor')*.01+fo('lab')*.012*(1+trk*.08)+(p.age<=23?fo('dorm')*.012:0)+(futP?fo('fut')*.016:0):.98+fo('indoor')*.006+fo('lab')*.006*(1+clamp(trk,0,1)*.08)+(young&&futP?fo('fut')*.008:0); /* 현재 최고 환경의 성장 보조는 약 1.05 이내. 숙소·재활은 피로·회복이 주역할이다. */
  const d=WORLD_BUILD?1.05-fo('weight')*.025-fo('rehab')*.012:1.02-fo('weight')*.012;
  return {l:`세부 시설(종합 ${S.lv}단계)`,g:Math.round(g*1000)/1000,d:Math.round(d*1000)/1000}; }
function buildFacItem(k){ facInit(); const F=FACI[k]; if(!F)return '없는 시설입니다.'; const lv=G.fac.it[k]||0; { const e=facCanStart(G.user,k); if(e)return e; } /* 선행 조건·큰 공사 한 곳(57_club_econ) */
  const c=F.c[lv+1]; const t=team(G.user); const free=spendable(G.user); /* 트레이드로 약정한 현금은 이미 쓴 돈(검수 11-09v), 모기업 구단은 구단주 지원 여유까지(피드백 11-09j) */ if(free<c)return `쓸 수 있는 돈이 부족합니다. 공사비 ${money(c)}이 필요합니다. ${spendWhy()}.`;
  if(!ownerCapitalOK(G.user,c))return OWNER_CAPITAL_SHORT; const k0=ledgerPay(G.user,'facB',c,{me:true}); G.fac.inv=(G.fac.inv||0)+c; (G.fac.hist=G.fac.hist||[]).push({d:G.day,k,lv:lv+1,c,src:'cash',...(k0<c?{sup:c-k0}:{})}); /* 구단주 지원 예산으로 낸 몫은 따로(검수 11-09zza) */ const b=facStartBuild(G.user,k,{src:'cash'}); clubFacilityHistory('fac',G.user,F.l,'착공',{...b,src:'구단 현금·예산'}); /* 현금 투자 내역(결산 비용 아님)과 구단 시설 투자 이력(검수 11-08) */ facStartNews(G.user,k,b); addLog(`${F.l} ${F.lv[lv+1]} 공사를 ${b.pm>G.day?`발표했습니다. 시 인허가 뒤 착공합니다`:'시작했습니다'}(공사비 ${money(c)}, ${dmdA(b.done)} 완공 예정).`); return ''; } /* 구단 돈으로 짓는다고 구단주 신뢰가 오르지는 않는다(11-13) */
/* 시설 투자 이력 한 줄 이름: 이력에는 특수 아카데미 제휴(k:'acad')도 섞여 있다. 이직 뒤 옛 구단 이력에서 FACI에 없는 키로 시설 화면 전체가 멈췄다(피드백 11-09j) */
function facHistLbl(h){ const F=FACI[h.k]; if(F)return F.lv[h.lv]||F.l; return h.k==='acad'&&typeof ACAD!=='undefined'&&ACAD[h.lv]?'특수 아카데미 · '+ACAD[h.lv].l:'시설 투자'; }
/* 완공일이 지났거나 완공일 기록이 깨진 공사(숫자가 아님)는 완공 처리한다. 예전에는 done이 문자열·빈 값이면 G.day>=b.done이 끝내 거짓이라 공사가 영원히 남았다(제보 11-16) */
function facDue(b){ const d=b?Number(b.done):NaN; return !Number.isFinite(d)||G.day>=d; }
function facDaily(){ if(!G.fac||!G.fac.bld)return; for(const k of Object.keys(G.fac.bld)){ const b=G.fac.bld[k]; if(!FACI[k]){ delete G.fac.bld[k]; continue; } facPermitLog(G.user,k,b); if(facDue(b)){ const old=facLvN(G.fac.it[k],k); if(!(b.lv>0))b.lv=old+1; b.lv=facLvN(Math.min(facMax(k),b.lv),k); if(b.lv<=old){ delete G.fac.bld[k]; continue; } /* 12-18 QC #3: an old build for a level already reached completes nothing (no mail, completion day kept) */ G.fac.it[k]=b.lv; (G.fac.dn=G.fac.dn||{})[k]=G.day; facLvLog(G.fac,k,old,b.lv); facAgeComplete(G.user,k,G.fac.it[k]); delete G.fac.bld[k]; facRecalc(); addLog(`${FACI[k].l} ${FACI[k].lv[b.lv]} 완공.`); clubFacilityHistory('fac',G.user,FACI[k].l,'완공',b); try{ facDoneNews(G.user,k,b); }catch(e){} mail('육성팀',`${FACI[k].l} 완공: ${FACI[k].lv[b.lv]}`,`${FACI[k].l}이(가) ${b.lv}단계(${FACI[k].lv[b.lv]})로 완공됐습니다. ${FACI[k].d} 연 유지비는 ${money(FACI[k].up[b.lv])}입니다.`,{kind:'시설',acts:[{l:'시설 보기',a:'go',v:'staff:fac'}]}); } } }
/* 시설 한 단계 효과를 말로만(사용자 11-05: 시뮬 게임이라 수치는 보여 주지 않고 '영향을 준다' 정도로. 실제 배수는 facEff) */
function facGainTxt(k,lv){ if(lv>=facMax(k))return ''; const who={indoor:'안정적인 훈련 환경',lab:'측정·분석을 활용한 훈련(트래킹 분석원이 있으면 더)',dorm:'피로 회복과 어린 선수의 생활·기분',fut:'실제로 뛰는 2군 선수의 경기·훈련 환경',weight:'피로 회복·부상 예방과 신체 관리',rehab:'부상 복귀와 피로 회복',ana:'선수 능력을 읽는 정확도',locker:'팀 분위기 회복과 FA·외국인 선수의 구단 인상',pen:'구원 투수의 피로 회복'}[k]; if(!who)return '';
  return `다음 단계로 올리면 ${who}에 영향을 줍니다${lv>=3&&facMax(k)>3?'. 이제부터는 효과가 완만해집니다':''}.`; }
