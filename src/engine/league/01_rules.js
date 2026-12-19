/* ===== 리그 규정 (KBO 실제 규정을 단순화, 2029년 이후 상한액은 가정) ===== */
/* Ruleset stage 0 (12-15): league regulation numbers in one bundle. Only RULESETS.kbo exists; ruleset() always returns it (no G field, no save change).
   The old global names below stay as aliases so call sites keep working; later stages move reads to rule(). Money in 1M KRW unless the key ends in Usd (10k USD). */
const RULESETS={kbo:Object.freeze({id:'kbo',
  capY:{2026:14397,2027:15117,2028:15873}, capFirstY:2026, capLastY:2028, floorBase:6065, floorFromY:2027,
  minSal:30, minSalUp:33, minSalUpY:2027,
  rosterMax:68, rosterMin:45, entryBase:29, entryExp:5, ysMax:15,
  faSvc:8, faSvcCollege:7, arbSvc:3,
  draftRounds:11, draftPool:140, bonus1:[500,500,400,300,300,260,220,220,200,200], bonus:[250,155,115,85,75,65,55,50,40,30,30],
  fNewCapUsd:100, fTotalCapUsd:400, asiaCapUsd:20, fReSignStepUsd:10, asiaReSignStepUsd:10, fExpBonusUsd:100,
  fMaxYB:3, fMaxYBExp:4, fReplMax:2, asiaReplMax:1, fTmpDays:42, fTmpMonUsd:10,
  expGrace:3, expProtectN:20, franY:2026, franYrs:7, milDays:548, sangmuSlots:14, waiverDays:7})};
const RULESET_ID='kbo';
function ruleset(){ return RULESETS[RULESET_ID]; }
function rule(k){ return ruleset()[k]; }
const REG=['수도권','영남','호남·충청'];
/* 경쟁균형세 상한: 2026~2028년은 KBO 이사회 결정(매년 5%). 2029년부터는 게임 안 이사회가 매년 12월 리그 연봉 상황을 보고 정한다(자동 인상 없음, 위원회 표결 0~5%) */
function capOf(y){ const R=ruleset(); if(y<=R.capFirstY)return R.capY[R.capFirstY]; if(typeof y==='number'&&y<=R.capLastY&&R.capY[y]!=null)return R.capY[y]; if(typeof G!=='undefined'&&G&&G.capY){ if(G.capY[y])return G.capY[y]; const ks=Object.keys(G.capY).map(Number).filter(k=>k<y).sort((a,b)=>b-a); if(ks.length)return Math.round(G.capY[ks[0]]*1); } return R.capY[R.capLastY]; } /* 미래 연도 예상은 마지막으로 정해진 상한 그대로(자동 인상 없음) */
/* 리그 경제 지수: 연봉 상한이 오르는 만큼 수입·운영비·지원 한도·스폰서도 같이 오른다(연봉만 오르고 수입이 고정이면 해마다 모든 구단이 적자로 몰린다) */
/* 물가(경제 지수)는 상한과 분리한다(사용자 11-13: 상한은 구단이 쓸 수 있는 여유일 뿐, 몸값·수입이 상한에 묶여 오르면 안 된다).
   KBO가 미리 정한 2026~2028년 인상만 물가에 반영하고, 그 뒤 이사회가 상한을 올려도 물가는 2028년 수준 그대로. 몸값은 FA 시장 수요·공급(경쟁)으로만 오른다 */
function ecoCap(y){ const R=ruleset(); y=y??(G&&G.year); if(!(y>R.capLastY)||typeof G==='undefined'||!G)return capOf(Math.min(y??R.capFirstY,R.capLastY));
  if(G.ecoFix==null)G.ecoFix=capOf(Math.max(R.capLastY,Math.min(G.year,y))); /* 처음 2029년 이후를 계산하는 순간의 수준으로 고정: 새 게임은 2028년, 이미 오래 진행한 세이브는 그 해 수준(갑자기 수입이 줄지 않게) */
  return G.ecoFix; }
function ecoIdx(y){ return Math.max(1,ecoCap(y)/rule('capY')[rule('capFirstY')]); }
function floorForCap(cap){ const R=ruleset(); return Math.round(R.floorBase*cap/capOf(R.floorFromY)); }
function floorOf(y){ return floorForCap(capOf(y)); } /* KBO 하한: 2027년 도입 60억6,538만 원, 이후 상한과 같이 매년 상향 */
let MIN_SAL=rule('minSal');              // 최저 연봉 3,000만원(금액 단위: 백만원). 2027년부터 3,300만원(2026년 1월 KBO 이사회)
function syncMinSal(){ MIN_SAL=minSalOf(typeof G!=='undefined'&&G?G.year:0); }
/* s시즌에 적용되는 최저 연봉(겨울 예상은 다음 시즌 기준, 검수 11-17 #195) */
function minSalOf(s){ const R=ruleset(); return (s>=R.minSalUpY?R.minSalUp:R.minSal)+(typeof kpaMinAdd==='function'?kpaMinAdd(s):0); } /* + players' association deal (68b_kpa, bounded) */
const ROSTER_MAX=rule('rosterMax'), ROSTER_MIN=rule('rosterMin'); // KBO 소속선수 한도: 2025년까지 65명, 2026년 68명으로 확대
/* 1군 엔트리(KBO 2026: 29명, 9월 1일부터 5명 확대(아시안게임 해는 후반기 30명 + 8월 25일부터 4명), 말소 후 10일 뒤 재등록)와 육성선수 */
const ENTRY_BASE=rule('entryBase'), ENTRY_EXP=rule('entryExp'), YS_MAX=rule('ysMax');
const rosterN=(tid,d)=>ownedOf(tid,d).filter(p=>!p.ys&&!(p.frehab&&p.frehab!=='hold')).length; /* 부상 대체 외국인을 둔 재활 선수 명단 원선수는 빼고 센다(대체 선수가 자리를 쓴다, 검수 11-09t) */ /* 국가대표 차출 선수도 구단 선수 수에 들어간다(군 복무는 빠짐) */
const ysList=tid=>apVals().filter(p=>p.team===tid&&p.ys&&!milServing(p)), ysN=tid=>ysList(tid).length; /* KBO처럼 군 복무 중(군보류)은 빼고, 대표팀 차출 중은 센다(사용자 11-09). 내년 합류(9월 뒤 트라이아웃·미지명 육성 계약)도 센다: 육성 한도는 이 한 곳에서만 세고 사람·AI·전환·트라이아웃 모두 이 값을 쓴다(합류하는 날 한도를 넘지 않게) */
const FA_SVC=rule('faSvc'); // 고졸 8시즌, 대졸 7시즌 (2022시즌 종료 후 적용)
const faSvc=p=>(p&&p.college?rule('faSvcCollege'):FA_SVC)-(typeof kpaFaCut==='function'?kpaFaCut():0); /* players' association deal can cut one year once (68b_kpa) */
const POST_SVC=7; /* posting needs 7 seasons of service (league rule) */
function postSvc(){ return POST_SVC-(typeof kpaPostCut==='function'?kpaPostCut():0); } /* the only reader of the posting service line; a players' association deal can cut it one year once (68b_kpa, 12-16) */
const DRAFT_ROUNDS=rule('draftRounds'), DRAFT_POOL=rule('draftPool');
/* 신인 계약금(백만원): 실제 2025~2026 신인 계약 기준.
   1라운드는 순번별(1·2순위 5억, 3순위 4억, 4~5순위 3억, 6순위 2.6억, 7~8순위 2.2억, 9~10순위 2억, 최대어 1순위는 6.5억 안팎),
   2라운드 1.5~1.6억, 3라운드 1.2억, 4라운드 9천만, 이후 1천만 원씩 내려가 10라운드 이후 3천만 원. 신인 연봉은 최저 연봉 */
const BONUS1=rule('bonus1');
const BONUS=rule('bonus');
function bonusOf(rd,no,p){ if(rd===0){ rd=1; no=1; } /* 신생 구단 우선지명(10_draft): 1라운드 1순위 수준(최대어면 1.3배) */ if(rd===1){ let b=BONUS1[(no||10)-1]??200; if(no===1&&p&&p.press&&p.press<=2)b*=1.3; return round5(b); } return round5((BONUS[rd-1]??30)*(rd<=3?1+(5-(no||5))*.008:1)); }
const SCOUT_SAL=[0,60,90,130,180,250];
const SCOUT_SD=[13,9.5,7.5,5.5,4.2,3];
const USD=14;                // 1만 달러 = 약 1,400만원 (100만 달러 = 약 14억)
const F_NEW_CAP=rule('fNewCapUsd')*USD, F_TOTAL_CAP=rule('fTotalCapUsd')*USD, ASIA_CAP=rule('asiaCapUsd')*USD;
/* 외국인 연봉 규정의 물가 반영(커뮤니티 11-12): 리그 샐러리캡이 오른 만큼 협회가 상한을 10% 단위로 올린다(시작 시점 1.0). 실제 KBO 신규 상한 100만 달러는 2019년부터 그대로지만, 수십 년 플레이에서는 국내 연봉만 오르고 외국인 금액이 멈춰 있게 된다 */
function fEcoK(y,index=ecoIdx){ try{ return Math.max(1,Math.round(index(y??sponSeason())*10)/10); }catch(e){ return 1; } } /* 겨울에는 다음 시즌 기준(샐러리캡과 같은 시즌 구분) */
function asiaCap(y){ return Math.round((ASIA_CAP+(typeof kpaAqCapAdd==='function'?kpaAqCapAdd(y):0))*fEcoK(y)); } /* new Asia-quota cap; the players' association talks can move it one step (68b_kpa, 12-16) */
/* Asia-quota places per club in season y (default sponSeason): 1, or 0..2 after players' association talks (68b_kpa, 12-16). The only reader of the count */
function asiaMax(y){ return 1+(typeof kpaAqNAdd==='function'?kpaAqNAdd(y):0); }
/* 아시아쿼터 재계약 상한: 신규는 20만 달러. 재계약은 직전 연봉+10만 달러, 또는 20만+10만×KBO에서 뛴 시즌 수 가운데 큰 쪽(KBO 2026 아시아쿼터 규정, 유저 제보 11-07·11-14) */
function asiaReCap(p){ if(!(p&&p.foreign==='아시아'&&p.team!=null))return asiaCap(); const k=p.kept, b=k&&k.base!=null&&k.y===(G.contract&&!G.contract.done?G.contract.y:G.year)?k.base:(p.sal||0); const n=new Set((p.hist||[]).filter(h=>h&&h.src!=='import'&&!h.y2&&(h.lvl==='1군'||h.lvl==='2군')&&h.y<(G.contract&&!G.contract.done?G.contract.y:G.year)+0).map(h=>h.y)).size; const st=rule('asiaReSignStepUsd'); return Math.max(asiaCap(),b+Math.round(st*USD*fEcoK()),asiaCap()+Math.round(n*st*USD*fEcoK())); } /* 카페 11-14: KBO 문구('매년 10만 달러씩 상향 가능')를 연차 상한으로도 읽는다. 직전 연봉+10만과 20만+10만×KBO 연차 중 큰 쪽(20→30→30→50 허용) */ /* 같은 겨울 해외 제안 잔류로 이미 올린 연봉을 다시 기준으로 쓰지 않는다(검수 11-09a: 한 겨울 두 번 인상) */
/* 외국인 선수 한 명이 총액 한도에 차지하는 금액: 보장 연봉 + 아직 유효한 인센티브(신규·재계약·화면이 모두 이 계산을 쓴다) */
// Registration uses the same face value as foreignCheck at signing.
// Only the payment is prorated. Older contracts have no face amount on
// file, so retain their established charge instead of extrapolating it.
function fActiveOpt(p,sy){
  const o=p.opt;
  return o&&p.ctT===p.team&&!(o.from>sy)&&o.until>=sy?o:null;
}
function fCommit(p,sy){
  sy=sy>999?sy:ctSeason(); // Array.map can supply the element index.
  const o=fActiveOpt(p,sy);
  return (p.sal||0)+(o?.registered??o?.a??0);
}
/* 신생 구단 혜택(89_league_expansion): 1군 첫 EXP_GRACE(3) 시즌은 일반 외국인 4명까지(12-08: 두 시즌→세 시즌), 총액 한도 +100만 달러(KBO 9·10구단 창단 혜택을 본뜸) */
function fNewBonus(tid,y0){ const t=tid!=null&&typeof G!=='undefined'&&G&&G.teams?G.teams[tid]:null; const y=y0??(typeof sponSeason==='function'?sponSeason():G.year); return !!(t&&t.born&&y>=t.born&&y<=t.born+(typeof EXP_GRACE!=='undefined'?EXP_GRACE:rule('expGrace'))-1); } /* 12-08 owner: 4 regular foreigners for the first EXP_GRACE seasons (was 2) */ /* 시즌 기준(결산 뒤면 다음 시즌): 혜택이 끝나는 겨울에는 이미 3명 한도 */
function fMaxYB(tid,y){ return fNewBonus(tid,y)?rule('fMaxYBExp'):rule('fMaxYB'); }
/* 일반 외국인 구성 규정(명단 L 기준): 정원(fMaxYB)을 넘지 않고, 정원을 한 유형(투수·타자)으로 다 채우지 않는다. 3명 구단은 같은 유형 2명까지, 신생 구단(4명)은 3명까지. 일반 영입·부상 대체 복귀·정식 전환이 같은 판정(검수 11-17 #229) */
function fYBMixErr(tid,L,y){ const max=fMaxYB(tid,y); if(L.length>max)return `일반 외국인(아시아쿼터 제외)은 ${max}명까지인데 ${L.length}명이 됩니다`; const nP=L.filter(x=>x.isP).length; for(const [n,k] of [[nP,'투수'],[L.length-nP,'타자']])if(n>=max)return `일반 외국인 ${max}명이 모두 ${k}가 됩니다`+(max>3?`(같은 유형은 ${max-1}명까지)`:''); return ''; }
/* 신규·재계약·AI는 계약 대상 시즌과 확정 조건이 반영된 같은 명단으로 정원·구성·총액을 검사한다. */
function fYBCap(tid,L,y){ y=y??sponSeason(); return (fNewBonus(tid,y)?rule('fExpBonusUsd')*USD:0)+fTotCap(y)+Math.round(rule('fReSignStepUsd')*USD*fEcoK(y))*sum(L.filter(x=>x.foreign==='용병').map(x=>x.rsy||0)); } /* owner 12-08: re-sign bonus per year follows the same economy index as the base cap (index only moves when the league raises the salary cap) */
function fYBInfo(tid,L,y){ y=y??sponSeason(); const yb=L.filter(x=>x.foreign==='용병'),tot=sum(yb.map(x=>fCommit(x,y))),cap=fYBCap(tid,yb,y); return {tot,cap,over:Math.max(0,tot-cap),n:yb.length,max:fMaxYB(tid,y),mix:fYBMixErr(tid,yb,y)}; }
function fCap(tid,ex,y){ return fYBCap(tid,playersOf(tid).filter(x=>x.foreign==='용병'&&x.id!==ex),y); } /* 내보낼 선수의 가산은 빼고, 재활 명단 선수의 재계약 가산은 유지한다. */

const F_REPL_MAX=rule('fReplMax'), ASIA_REPL_MAX=rule('asiaReplMax');
const fReplMax=kind=>kind==='아시아'?ASIA_REPL_MAX:F_REPL_MAX;
function fReplUsed(tid,kind){ const S=G.sea; if(!S||S.y!==G.year)return 0; const by=kind==='아시아'?S.asiaRepl:S.repl; return (by&&by[tid])||0; }
const fReplLeft=(tid,kind)=>period()!=='season'?fReplMax(kind):Math.max(0,fReplMax(kind)-fReplUsed(tid,kind)); /* 일반 외국인과 아시아쿼터는 별도 교체 횟수 */

const TEAM_DEF=[
  {city:'서울',nick:'코메츠',code:'SC',hue:340,market:1.25,region:'수도권'},
  {city:'서울',nick:'하운즈',code:'SH',hue:241,market:1.2,region:'수도권'},
  {city:'인천',nick:'시걸스',code:'IS',hue:350,market:1.0,region:'수도권'},
  {city:'수원',nick:'스파크스',code:'SS',hue:0,market:.95,region:'수도권'},
  {city:'고양',nick:'스톰',code:'GS',hue:345,market:.85,region:'수도권',indie:true},
  {city:'대전',nick:'레드폭스',code:'DR',hue:22,market:.9,region:'호남·충청'},
  {city:'광주',nick:'블레이즈',code:'GB',hue:357,market:1.0,region:'호남·충청'},
  {city:'대구',nick:'썬더스',code:'DT',hue:206,market:1.05,region:'영남'},
  {city:'부산',nick:'웨이브스',code:'BW',hue:215,market:1.15,region:'영남'},
  {city:'창원',nick:'앵커스',code:'CA',hue:217,market:.8,region:'영남'},
];
/* 구단 색: 구단 배지(assets/badges/v1/teams.json)와 같은 지역 실제 프로야구단의 상징색 (주색·보조색·어두운 바탕·밝은 강조)
   서울 코메츠(빨강·검정), 서울 하운즈(네이비·빨강), 인천(카디널 레드), 수원(검정·빨강), 고양(버건디),
   대전(오렌지), 광주(빨강·남색·금색), 대구(파랑), 부산(네이비), 창원(마린 블루·금색). 배지 바탕색을 주색으로 맞춘다(사용자 2026-11-02) */
const TPAL={SC:['#A50034','#111111','#2b000e','#ff3f78'],SH:['#131230','#ED1C24','#09091a','#4b5fd6'],IS:['#CE0E2D','#ffffff','#34040c','#ff4a5c'],SS:['#141414','#ED1C24','#000000','#ff3c3c'],GS:['#570514','#ffffff','#1f0207','#c23a52'],
  DR:['#F37321','#282828','#3f1606','#ff8a45'],GB:['#EA0029','#091330','#3b0507','#ff4048'],DT:['#074CA1','#A1A0A4','#002340','#2e92ec'],BW:['#041E42','#ffffff','#020c1a','#3d72d9'],CA:['#1D467B','#C6A269','#0f1b2f','#5d8ad6']};
/* Display palettes in founding order. The first two retain their approved v23b kits. */
const EXP_KIT=[
  {key:'expansion_a',hue:155,pal:['#0B5D3B','#C9A227','#04261a','#3fae78']},
  {key:'expansion_b',hue:265,pal:['#4B2A7B','#A7A9AC','#1d1033','#9a72d6']},
  {key:'expansion_c',hue:178,pal:['#117C79','#FFC29B','#0D3938','#5CD4CA']},
  {key:'expansion_d',hue:19,pal:['#814A30','#A0ECE9','#422419','#D1916B']},
  {key:'expansion_e',hue:293,pal:['#57485A','#D8F475','#2D2231','#AD92BA']},
  {key:'expansion_f',hue:326,pal:['#9C4475','#FFE39E','#49213A','#E99BC7']},
  {key:'expansion_g',hue:84,pal:['#677D3D','#FFAE8A','#303E1B','#B8CF7D']},
  {key:'expansion_h',hue:201,pal:['#365D72','#F8A7BB','#1E3343','#8CBCD4']},
  {key:'expansion_i',hue:40,pal:['#AD771C','#292E55','#483410','#F5C76C']},
  {key:'expansion_j',hue:355,pal:['#A95E65','#CDF3D0','#522D36','#F0A6A7']},
];
function expKit(t){ const id=t!=null&&typeof t==='object'?t.id:t; if(id==null||id===''||!Number.isInteger(+id))return null; const i=+id-TEAM_DEF.length; return i>=0&&i<EXP_KIT.length?EXP_KIT[i]:null; }
function tpBase(t){ const k=expKit(t); return k?k.pal:(t&&TPAL[t.code])||null; } /* 구단 기본 색: 원년 구단은 TPAL(code), 신생 구단은 키트 색 */
function tpal(t){ if(t==null)return ['#4b5b6c','#e3e9ee','#26313c','#8a99aa']; if(typeof t!=='object')t=(typeof G!=='undefined'&&G&&G.teams&&G.teams[t])||TEAM_DEF[t]; if(!t)return ['#4b5b6c','#e3e9ee','#26313c','#8a99aa']; /* string ids too (lent ladder teams 'ul0'/'ul1', 07_uladder_cast) */ if(t&&t.logo&&(t.logo.c1||t.logo.c2||t.logo.c3)){ /* 12-16: an edit of only the second or background colour counts too */ const b=tpBase(t)||[hslHex(t.hue,58,40),hslHex(t.hue,62,62),hslHex(t.hue,45,18),hslHex(t.hue,62,55)]; const L=t.logo; return [L.c1||b[0],L.c2||b[1],L.c3||b[2],L.c4||L.c1||b[3]]; } return tpBase(t)||[hslHex(t.hue,58,40),hslHex(t.hue,62,62),hslHex(t.hue,45,18),hslHex(t.hue,62,55)]; }
const OWNVOICE={win:'저는 가을야구를 기본으로 봅니다. 성적이 나면 지원은 아끼지 않겠습니다.',profit:'저는 적자를 가장 싫어합니다. 숫자로 보여 주세요.',pr:'관중이 꽉 찬 야구장을 보고 싶습니다. 화제가 되는 구단을 만들어 주세요.'};
const OWNER={
  win:{label:'성적 우선',msg:'구단주는 가을야구를 기본으로 봅니다.',w:[1.4,1.3,.5,.5]},
  profit:{label:'수익 우선',msg:'구단주는 적자를 가장 싫어합니다.',w:[.8,.7,1.8,.5]},
  pr:{label:'그룹 홍보 우선',msg:'구단주는 관중과 인기를 중요하게 봅니다.',w:[.9,.9,.6,1.6]},
};
const SUR='김이박최정강조윤장임한오서신권황안송류홍전고문손양배백허남심노하곽성차주우구민유나진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국'.split('');
/* 성씨 비중(%): 통계청 2015 인구주택총조사 근사. 고르게 뽑으면 희성이 너무 많이 나온다(사용자 피드백 11-06) */
const SUR_W=[21.6,14.8,8.5,4.7,4.4,2.4,2.1,2.1,2.0,1.7,1.5,1.5,1.5,1.5,1.4,1.4,1.4,1.3,0.3,1.1,1.1,0.9,0.9,0.9,0.9,0.8,0.8,0.6,0.5,0.5,0.5,0.5,0.4,0.4,0.4,0.4,0.4,0.4,0.3,1.4,0.3,0.3,0.3,0.3,0.3,0.3,0.2,0.2,0.2,0.2,0.2,0.2,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.06,0.05,0.05,0.05,0.05,0.05,0.05,0.05,0.05,0.03,0.03,0.03,0.03,0.03]; const SUR_C=(()=>{ let a=0; const t=SUR_W.reduce((x,y)=>x+y,0); return SUR_W.map(v=>(a+=v)/t); })();
function surAt(u){ const i=SUR_C.findIndex(c=>u<c); return SUR[i<0?SUR.length-1:i]; }
/* 이름(성 뒤 두 글자): 1990~2000년대생 남자 선수에게 흔한 실제 이름. 음절을 따로 붙이면 어색하고 비슷한 이름이 몰려 목록으로 바꿨다(사용자 11-09) */
const GN='민준 서준 도윤 예준 시우 하준 주원 지호 지후 준우 준서 건우 현우 도현 지훈 우진 선우 서진 민재 현준 연우 유준 정우 승우 승현 시윤 준혁 은우 지환 승민 유찬 윤우 민성 준영 시후 진우 지원 수호 재윤 동현 수현 태윤 민규 민우 재민 은찬 윤호 이준 민찬 시온 성민 준호 승준 성현 재현 하율 지한 우현 태민 은호 태현 민호 성준 지성 동하 준수 정민 상민 태호 준희 동욱 상현 재훈 성훈 진호 영민 현석 상훈 종현 동훈 진혁 민석 재혁 현호 성우 태훈 승훈 영훈 경민 대현 용준 정훈 형준 재성 현진 동민 우석 상우 종민 진영 태영 성진 민수 현수 재영 준형 영준 대호 성호 영호 승호 재호 원준 세진 세훈 세준 건희 동건 인호 재웅 태웅 경훈 광민 범준 병준 창민 철민 한솔 형민 주환 주형 주현 진수 진성 찬호 찬우 찬영 태준 태경 태양 해성 현성 현규 효준 희준 규민 규현 근우 다훈 도경 도훈 동규 동빈 명준 무진 민혁 병훈 상진 상혁 석진 석현 선호 성빈 성재 성환 세윤 수빈 수혁 승윤 승재 승환 시훈 영재 영빈 용현 우성 원석 원희 유성 윤성 윤재 은성 인성 인혁 재경 재우 재준 재희 정현 정환 종훈 주성 주호 준성 지웅 지혁 진욱 진환 찬희 창훈 태성 태환 한빈 현빈 현욱 형석 형우 호준 효민 경수 강민 강현 건호 광현 규호 대희 동주 동혁 두현 명수 문성 상욱 상빈 선재 성욱 승빈 시헌 영우 우빈 원빈 윤석 은혁 의진 재범 정빈 정혁 종우 준표 지석 진석 창현 태율 한결 현태 형진 혜성 희성 건영 건욱 경태 관우 광수 광훈 교현 규성 규태 기훈 기연 기웅 남훈 대성 대영 대훈 대한 덕현 도건 도성 도영 도형 동석 동수 동연 동윤 동준 동철 동환 두호 명진 명훈 무성 문수 문혁 민관 민국 민형 민환 범석 범진 병민 병우 병현 보현 봉준 상규 상수 상윤 상철 상호 서원 석민 석훈 선빈 선웅 성규 성수 성연 성용 성일 성주 성철 성태 성필 세현 세형 수민 수용 수철 승규 승원 승주 승철 승태 시혁 신우 영광 영규 영석 영수 영웅 영진 영찬 영태 영환 예찬 완수 용민 용석 용우 용재 용진 용훈 우람 우영 우준 우혁 원재 원태 유빈 유석 유진 윤수 윤찬 은석 은재 은표 의현 이현 인규 인석 인우 일권 장현 재광 재근 재덕 재학 재홍 재환 정근 정연 정욱 정웅 정태 정한 종건 종석 종수 종진 종혁 종호 주영 주완 주찬 주한 준엽 준용 준철 준태 준하 중현 지민 지범 지상 지수 지완 지용 지운 지찬 지형 진만 진형 찬규 찬민 찬성 찬수 찬혁 창용 창진 창호 철우 철호 충현 태건 태규 태빈 태섭 태수 태우 태원 태일 태하 태한 태형 택근 택현 하성 하진 한수 한울 해민 해준 현도 현민 현섭 현승 현식 현오 현웅 현일 현종 현찬 현철 형규 형근 형래 형철 형태 호석 호연 호영 홍근 홍민 홍준 효상 효섭 효원 효종 효진 희동 희수 희재 희찬'.split(' ');
/* 낱말처럼 읽히는 이름(성 뒤 두 글자): 야구·구단 용어와 헷갈리거나 어색한 것 */
const GBAD=new Set(['시민','주민','도민','주식','지식','인식','한식','정식','시식','종식','수식','하수','호수','승수','인수','기준','기수','기원','기성','기우','수준','정수','정원','인원','동원','경영','경호','주석','재석','성원','재원','세수','정석','시원','용수']);
const nameBad=n=>typeof n==='string'&&n.length===3&&(GBAD.has(n.slice(1))||n[2]==='기');
const BLOCK=new Set(['김현수','박찬호','이승엽','류현진','이대호','양현종','김광현','최정','강백호','이정후','김도영','구자욱','박병호','오지환','손아섭','안우진','문동주','원태인','노시환','김하성','송성문','최원태','박세웅','고영표','김원중','구승민','정수빈','박해민','김태균','이종범','선동열','장성호','양의지','강민호','나성범','최형우','김재환','한유섬','고우석','정우영','김혜성','이용규','카일 하트','에릭 페디','케이시 켈리','라이언 와이스']);
const FN={
  us:{nat:'미국',f:['제이크','라이언','타일러','카일','브랜든','조시','코디','에릭','데릭','맷','닉','크리스','저스틴','오스틴','케빈','트래비스','브렛','코너','헌터','잭'],l:['존슨','밀러','데이비스','윌리엄스','스미스','브라운','우드','켈러','리드','쿡','벨','파커','모리스','헤이스','그레이','스톤','웰스','포터','반스','하퍼']},
  la:{nat:'도미니카공화국',f:['루이스','호세','카를로스','미겔','라파엘','후안','페드로','안드레스','라몬','엔리케'],l:['가르시아','로드리게스','마르티네스','에르난데스','로페스','곤살레스','페레스','산체스','리베라','토레스','라미레스','플로레스','메히아','페냐','디아스']},
  ve:{nat:'베네수엘라',f:['루이스','호세','카를로스','미겔','라파엘','후안','헤수스','알레한드로'],l:['가르시아','로드리게스','마르티네스','에르난데스','로페스','곤살레스','페레스','산체스','리베라','토레스']},
  jp:{nat:'일본',f:['유마','겐타','쇼타','다이키','하루토','료','가이토','소타','렌','고타'],l:['다나카','사토','스즈키','다카하시','와타나베','이토','야마모토','나카무라','고바야시','가토'],rev:true},
  tw:{nat:'대만',f:['쯔웨이','보원','지하오','안러','웨이룬','청한'],l:['린','천','황','장','왕','우','차이'],rev:true},
  au:{nat:'호주',f:['잭','리암','노아','윌','톰','샘','루크'],l:['오닐','캠벨','해리스','월시','톰슨','켈리','머피']},
};
/* Bigger name pools (cafe tomseaver 11-27: 스미스·하퍼·쯔웨이 and Korean names repeated too often). Used only for people made after the first played day (nameNew): the start world keeps the old pools */
const GN_X='경덕 경록 경모 경배 경범 경빈 경식 경완 경운 경율 경일 경준 경찬 경환 관영 관호 관희 광래 광명 광섭 광연 광영 광우 광일 광재 광진 광철 광호 광휘 교빈 교민 규빈 규석 규식 규원 규진 규찬 규환 규혁 근영 근호 근혁 근형 기범 기석 기완 기욱 기태 기현 기혁 기환 남규 남우 남일 남준 남혁 남호 다온 다율 대건 대규 대근 대민 대연 대원 대윤 대일 대준 대철 대환 도겸 도균 도연 도완 도욱 도원 도율 도준 도진 도한 도헌 도혁 도협 도희 동근 동길 동렬 동범 동섭 동엽 동완 동우 동일 동재 동진 동찬 동한 동헌 동협 동호 동희 두리 두민 두성 두영 두원 두진 두환 두희 명관 명규 명근 명석 명섭 명우 명재 명철 명현 명호 명환 무열 무영 무현 문규 문석 문영 문호 문환 민건 민결 민겸 민균 민서 민섭 민승 민영 민욱 민웅 민율 민제 민중 민철 민태 민표 민학 민한 민훈 범근 범모 범수 범식 범영 범호 범희 병건 병관 병구 병규 병길 병만 병선 병수 병욱 병일 병주 병진 병철 병호 병희 보겸 보근 보람 보석 보성 보영 보원 보율 봉규 봉석 봉수 상건 상경 상구 상덕 상래 상록 상모 상문 상범 상엽 상오 상완 상원 상일 상재 상준 상태 상학 상헌 상협 상화 상희 서우 서율 서한 서후 서호 서빈 석규 석빈 석영 석우 석원 석주 석준 석호 석환 선규 선민 선열 선영 선욱 선일 선준 선진 선형 선홍 성곤 성국 성근 성록 성범 성식 성엽 성오 성완 성운 성윤 성제 성찬 성하 성한 성혁 성효 성휘 세광 세민 세범 세빈 세영 세완 세웅 세종 세찬 세창 세혁 세호 세환 수겸 수근 수명 수웅 수종 수찬 수한 수형 수환 승건 승곤 승관 승구 승근 승엽 승욱 승일 승제 승찬 승한 승협 승희 시경 시완 시욱 시찬 시현 시형 시환 신영 신혁 신호 연준 연호 연성 연재 영관 영근 영길 영모 영배 영범 영복 영식 영완 영욱 영일 영택 영표 영필 영학 영한 영현 영효 예성 예건 예승 예환 완규 완석 완식 완희 요한 용규 용근 용대 용범 용빈 용선 용성 용식 용운 용주 용찬 용철 용하 용한 용호 용화 용희 우경 우근 우민 우상 우재 우제 우찬 우형 원규 원식 원우 원일 원중 원진 원창 원표 원형 원호 원혁 유건 유근 유민 유신 유안 유환 윤건 윤구 윤상 윤식 윤오 윤일 윤철 윤태 윤형 윤환 윤후 은규 은상 은수 은오 은율 은종 은준 은철 은환 은후 의건 의성 의수 의재 의찬 의택 이삭 이안 이찬 이환 인범 인선 인영 인재 인준 인철 인태 인표 인환 일규 일영 일웅 일준 일환 재건 재곤 재관 재규 재명 재모 재빈 재상 재섭 재승 재식 재연 재엽 재오 재완 재욱 재익 재진 재찬 재필 재하 재한 재형 정곤 정길 정래 정록 정배 정범 정섭 정용 정운 정일 정재 정준 정진 정철 정택 정필 정호 정효 정후 제민 제윤 제혁 제현 제훈 종관 종규 종대 종덕 종률 종빈 종서 종섭 종성 종완 종욱 종원 종인 종일 종찬 종철 종태 종하 종한 종환 종희 주광 주빈 주승 주안 주연 주용 주일 주진 주혁 주희 준구 준범 준빈 준상 준오 준원 준일 준재 준규 준석 준후 중권 중석 중원 중호 중훈 지광 지섭 지승 지언 지오 지율 지인 지태 지홍 지효 진곤 진규 진명 진범 진서 진섭 진솔 진식 진오 진용 진웅 진원 진재 진태 진표 진하 진헌 진효 찬빈 찬서 찬식 찬열 찬용 찬웅 찬유 찬율 찬일 찬주 찬형 창근 창래 창모 창빈 창석 창섭 창식 창완 창욱 창일 창주 창준 창희 철규 철수 철웅 철진 철환 철희 충근 충식 충희 태곤 태관 태구 태근 태동 태룡 태림 태산 태상 태석 태승 태식 태연 태오 태완 태욱 태인 태주 태진 태철 태청 태희 택민 택수 택진 택희 하늘 하람 하민 하언 하원 한길 한별 한서 한성 한영 한욱 한종 한준 한진 해강 해건 해든 해람 해솔 해원 해찬 해환 현곤 현구 현균 현덕 현동 현명 현모 현범 현상 현서 현송 현재 현제 현주 현중 현창 현택 현표 현필 현학 현효 현후 형구 형곤 형모 형빈 형섭 형수 형식 형욱 형원 형일 형찬 형택 형훈 호근 호동 호민 호범 호성 호열 호용 호윤 호재 호정 호진 호찬 호철 호현 호형 홍구 홍석 홍식 홍열 홍우 홍재 홍주 홍철 홍현 효건 효근 효빈 효석 효선 효성 효영 효재 효찬 효철 효택 훈민 휘성 휘준 휘찬 희건 희범 희상 희섭 희승 희영 희완 희웅 희원 희윤 희철 희태 희택 희훈 강규 강록 강모 강산 강석 강섭 강수 강식 강우 강욱 강원 강유 강윤 강일 강재 강준 강진 강찬 강철 강태 강호 강훈 강희 건률 건모 건빈 건수 건식 건열 건웅 건율 건일 건재 건주 건준 건진 건태 건하 건형 건화 국현 국환 권영 권우 권혁 구현 구민 금성 라온 로운 리안 여준 여훈 오성 오현 오준 장우 장훈 장호 장민 장혁 치훈 치원 필승 필재 필주 필호 필환 혁준 혁진 혁수 혁민'.split(' ');
const FN_X={
  us:{f:'마이클 매튜 앤드루 제이슨 조던 브라이언 애덤 숀 스콧 그레그 제프 마크 폴 스티브 토니 대니 바비 지미 조이 개럿 체이스 콜 케일럽 딜런 에반 이선 개빈 그랜트 헤이든 잭슨 제이든 조너선 로건 루크 메이슨 노아 오언 파커 리스 라일리 세스 셰인 스펜서 트레버 트리스탄 웨스 재커리 브록 브래들리 카터 클레이 콜튼 대럴 드루 에디 프랭키 게이브 그레이슨 행크 이안 제러드 제시 키스 랜스 마커스 미치 네이트 패트릭 피트 랜디 리키 로비 라이더 샘 스카일러 테드 토드 트로이 타이 빈스 웨이드 윌 브레이든 데인 디클런 쿠퍼 콜린 밴스 커티스 앤서니 대니얼 데이비드 제임스 케이시 콜비 제이콥 알렉스 벤 브루스 칼 데미안 엘리엇 프레스턴 그리핀 아이작 조엘 캘빈 레이 트렌트 잰더'.split(' '),l:'앤더슨 토머스 무어 마틴 톰프슨 화이트 클라크 로빈슨 워커 앨런 킹 라이트 힐 그린 애덤스 베이커 넬슨 미첼 로버츠 터너 필립스 에번스 콜린스 에드워즈 스튜어트 모리슨 로저스 피터슨 와그너 하워드 워드 콕스 리처드슨 브룩스 왓슨 샌더스 프라이스 베넷 러셀 그리핀 헤인스 하트 버틀러 시먼스 포스터 브라이언트 알렉산더 해밀턴 그레이엄 월리스 웨스트 오언스 레이놀즈 피셔 엘리스 해리슨 깁슨 맥도널드 마셜 길버트 허드슨 헌트 블랙 게이츠 홀 브래들리 로슨 스틸 벡 놀런 커크 페인 웹 플레처 크레이그 키퍼 로우 버크 헤일 코크런 덩컨 맥기 빈센트 셸턴 쇼 놀스 갤러거 피츠제럴드 오코너 뱅크스 맥케이 허프 카슨 위버 로웰 테이트 로스 홉킨스 밸런타인 엘더 칸 프랭클린 랭퍼드 매덕스 오스본'.split(' ')},
  la:{f:'헤수스 알레한드로 프란시스코 안토니오 마누엘 호르헤 리카르도 에두아르도 페르난도 로베르토 하비에르 세르히오 다니엘 빅토르 오스카르 알베르토 훌리오 마리오 라울 헥토르 아르투로 로헬리오 에밀리오 펠릭스 이스마엘 넬슨 윌리 프랭클린 요안 요엘 예우디 엘비스 프레디 레오넬 오마르 에디손 크리스티안 다리엘 호수에 엔더 지오반니 아리엘 라이넬 알렉시스 아돌리스 레이날도 마르셀 에밀 데니스 구스타보 오를란도 산티아고 마테오 디에고 에스테반 이반 파블로 니콜라스 기예르모 헤르만 아니발 라사로'.split(' '),l:'고메스 모랄레스 크루스 오르티스 구티에레스 차베스 라모스 레예스 알바레스 멘도사 카스티요 히메네스 바스케스 로메로 에레라 메디나 아길라르 바르가스 카스트로 레온 소토 마르케스 누녜스 오르테가 델가도 게레로 세페다 피네다 발렌수엘라 몬테로 산토스 테하다 베탄세스 알칸타라 파레데스 폴랑코 아브레우 피냐 루나 벨레스 로사리오 비스카이노 오수나 메르세데스 프리아스 두란 콘트레라스 알폰소 세구라 페랄타 바예호 칼데론 우레냐 로블레스 소사 몬카다 데헤수스 브리토'.split(' ')},
  ve:{f:'페드로 안드레스 라몬 엔리케 프란시스코 안토니오 마누엘 호르헤 리카르도 에두아르도 페르난도 로베르토 하비에르 세르히오 다니엘 빅토르 오스카르 알베르토 훌리오 마리오 라울 헥토르 아르투로 로헬리오 에밀리오 펠릭스 이스마엘 넬슨 윌리 프랭클린 요안 요엘 예우디 엘비스 프레디 레오넬 오마르 에디손 크리스티안 다리엘 호수에 엔더 지오반니 아리엘 라이넬 알렉시스 아돌리스 레이날도 마르셀 에밀 데니스 구스타보 오를란도 산티아고 마테오 디에고 에스테반 이반 파블로 니콜라스 기예르모 헤르만 아니발 라사로'.split(' '),l:'라미레스 플로레스 메히아 페냐 디아스 고메스 모랄레스 크루스 오르티스 구티에레스 차베스 라모스 레예스 알바레스 멘도사 카스티요 히메네스 바스케스 로메로 에레라 메디나 아길라르 바르가스 카스트로 레온 소토 마르케스 누녜스 오르테가 델가도 게레로 세페다 피네다 발렌수엘라 몬테로 산토스 테하다 베탄세스 알칸타라 파레데스 폴랑코 아브레우 피냐 루나 벨레스 로사리오 비스카이노 오수나 메르세데스 프리아스 두란 콘트레라스 알폰소 세구라 페랄타 바예호 칼데론 우레냐 로블레스 소사 몬카다 데헤수스 브리토'.split(' ')},
  jp:{f:'다쿠미 유토 히로키 다이스케 고스케 신노스케 슌스케 료타 유키 가즈키 다카시 히로시 겐지 사토시 마사토 나오키 다쓰야 가즈야 유야 다쿠야 쇼고 게이타 겐토 하야토 유다이 다이치 소마 리쿠 이쓰키 미나토 하루키 유이치 고헤이 준야 마사히로 노부히로 데쓰야 도모야 아키라 쓰바사 쇼마 리쿠토 세이야 고키 유스케 요스케 다이가 류타 류세이 고다이 하루마 슈토 겐세이'.split(' '),l:'요시다 야마다 사사키 야마구치 마쓰모토 이노우에 기무라 하야시 시미즈 야마자키 모리 이케다 하시모토 야마시타 이시카와 나카지마 마에다 후지타 오가와 고토 오카다 하세가와 무라카미 곤도 이시이 사이토 사카모토 엔도 아오키 후지이 니시무라 후쿠다 미우라 후지와라 오카모토 마쓰다 나카가와 나카노 하라다 오노 다무라 다케우치 가네코 와다 나카야마 이시다 우에다 모리타 하라 시바타 사카이 구도 요코야마 미야자키 미야모토 우치다 다카기 안도 다니구치 마루야마 이마이 고노 후지모토 무라타 다케다 우에노 스기야마 마스다 히라노 오쓰카 지바 구보'.split(' ')},
  tw:{f:'쥔제 자하오 즈하오 관위 위쉬안 청언 보위 쯔하오 웨이팅 전위 쥔훙 즈웨이 자룬 성하오 위천 판위 쭝셴 칭원 진룽 정위 후이원 리위안 젠훙 스언 이천 위안하오 자웨이 쭝한 원보 즈청 융정 진하오 웨이청 관팅 보쉬안 쥔하오 성제 위룬 즈안 융셴 칭위 이쉬안 쯔룽 젠즈 전하오 리청 핀웨이'.split(' '),l:'리 류 양 쉬 정 셰 궈 훙 쩡 추 랴오 라이 저우 쑤 예 좡 뤼 허 샤오 뤄 가오 판 젠 주 중 펑 유 잔 후 스 선 위 자오 루 량 옌 커 쑨 웨이 웡 다이 쑹 팡 덩 두 푸 허우 차오 쉐 딩 줘 롼 마 둥 탕 란'.split(' ')},
  au:{f:'올리버 제임스 이선 해리 찰리 조시 라클런 맥스 벤 대니얼 매슈 미첼 라일리 카일 브래드 스콧 딜런 조엘 휴 오스카 패트릭 루이스 블레이크 캘럼 제이든 트렌트 셰인 대럴 그렉 코리 대니 닉 애런 리 저스틴 제러미 캠 브로디 제이크 타이 키런'.split(' '),l:'존스 윌리엄스 브라운 윌슨 테일러 화이트 마틴 앤더슨 니컬슨 라이언 스튜어트 로버트슨 맥도널드 오브라이언 깁슨 클라크 베일리 리처즈 허드슨 하인스 쿠퍼 페이턴 그레이엄 데이비스 에번스 홀 로스 영 윌리스 매카시 쇼 헌트 엘리엇 터커 키팅 버크 맥켄지 도일 퀸 닐슨 콜린스 패터슨'.split(' ')},
};


let G=null;
/* 해외 스카우트망: 지역별 정보 수준 0~3 */
const IREG={us:{l:'미국',lg:'MLB·트리플A',asia:false},la:{l:'중남미',lg:'멕시코리그·도미니카 윈터리그',asia:false},jp:{l:'일본',lg:'NPB',asia:true},tw:{l:'대만',lg:'CPBL',asia:true},au:{l:'호주',lg:'ABL',asia:true}};
const INET=[{l:'에이전트 자료',c:0,sd:9.5,d:'에이전트가 보낸 영상과 기록만 봅니다. 잠재력과 성향은 알 수 없고 능력치 오차가 큽니다.'},
  {l:'현지 통신원',c:60,sd:6.5,d:'현지 통신원이 경기를 직접 봅니다. 잠재력과 부상 체질을 대략 판단합니다.'},
  {l:'전담 스카우트',c:150,sd:4.5,d:'전담 스카우트가 상주합니다. 오차가 작고 한국 적응력(성격·생활)까지 확인합니다. 좋은 후보를 더 많이 찾습니다.'},
  {l:'현지 사무소',c:320,sd:3,d:'현지 사무소와 구단 네트워크로 거의 정확하게 봅니다. 숨은 후보를 가장 먼저, 가장 많이 확보합니다.'}];
const origOf=p=>p.orig||({'미국':'us','도미니카공화국':'la','베네수엘라':'la','일본':'jp','대만':'tw','호주':'au'}[p.nat]||'us');
const SC_ADAPT_DAYS=28, SC_REASSIGN_DAYS=56, SC_NET_DOM_STEP=6, SC_ADAPT_SD=1.20;
const scRulesOn=()=>!!G&&!(WORLD_BUILD>0);
const scNetWinter=()=>dobj(G.day).m>=11;
const scNetYear=()=>Math.max(sponSeason(),G.year+(scNetWinter()?1:0));
const scNetRecord=(tid,y)=>scRulesOn()?G.scNet?.[tid]?.[y]:null;
const scNetKeys=()=>['dom',...Object.keys(IREG)];
const scNetNum=n=>clamp(Math.round(Number(n)||0),0,3);
const scClubScouts=tid=>tid===ME()?(G.scouts||[]):(G.lgStaff?.[tid]?.sc||[]);
const scAdapting=s=>scRulesOn()&&s?.moveD!=null&&G.day<s.moveD+SC_ADAPT_DAYS;
const scMoveWhy=s=>scRulesOn()&&s?.moveD!=null&&G.day<s.moveD+SC_REASSIGN_DAYS?`다음 배정 변경은 ${dmd(s.moveD+SC_REASSIGN_DAYS)}부터 가능합니다.`:'';
function scNetDefault(tid,r){
  if(r==='dom')return 0;
  if(tid===ME())return scNetNum(G.intl?.[r]);
  const old=G.orgT?.[tid]?.intl?.[r];
  return old==null?Math.min(2,Math.floor(fScoutLv(tid)||0)):scNetNum(old);
}
const intlNet=(r,tid=G.user)=>r==='dom'||scRulesOn()
  ?scNetRecord(tid,scNetYear())?.lv[r]??scNetDefault(tid,r)
  :scNetNum(G.intl?.[r]);
const intlLv=(r,tid=G.user)=>Math.min(3,intlNet(r,tid)+(scClubScouts(tid).some(s=>s.role==='intl'&&s.region===r&&
  (s.moveD==null?G.day-(s.since??-999)>=30:!scAdapting(s)))?1:0)); /* 파견 스카우트는 30일 적응 뒤부터 해외망 단계에 더한다(검수 11-07) */
/* 단장이 정한 투자 단계(0~3, 파견 스카우트 몫 제외). 비용은 이 단계로만 낸다: 스카우트 파견 +1단계는 스카우트 연봉으로 이미 낸다.
   예전에는 비용·선택 버튼이 파견 몫을 더한 단계(intlLv)를 써서, 파견 지역은 0단계를 골라도 1단계로 보이고 1단계 비용이 계속 나갔다(카페 제보 11-19) */
const intlCost=(tid=G.user)=>sum(Object.keys(IREG).map(r=>INET[intlNet(r,tid)].c));
function scNetEnsure(tid,y){
  const book=(G.scNet=G.scNet||{});
  const years=(book[tid]=book[tid]||{});
  if(years[y])return years[y];
  const prev=Object.keys(years).map(Number).filter(n=>n<y).sort((a,b)=>b-a)[0];
  const lv=Object.fromEntries(scNetKeys().map(r=>[r,years[prev]?.lv[r]??scNetDefault(tid,r)]));
  return years[y]={lv,cost:Object.fromEntries(scNetKeys().map(r=>[r,INET[lv[r]].c]))};
}
function scNetWhy(tid,r,lv){
  if(!team(tid)||!scNetKeys().includes(r)||!Number.isInteger(lv)||!(lv>=0&&lv<=3))return '고를 수 없는 단계입니다.';
  if(lv<intlNet(r,tid)){
    if(!scNetWinter())return '정보망을 내리려면 11~12월에 다음 시즌 단계를 정하세요.';
    if(scNetRecord(tid,scNetYear())?.fixed?.[r])return '이미 이 시즌 단계를 확정했습니다. 다음 겨울에 내릴 수 있습니다.';
  }
  return '';
}
function scNetSet(tid,r,lv){
  const why=scNetWhy(tid,r,lv);
  if(why||!scRulesOn())return why;
  scNetEnsure(tid,G.year);
  const y=scNetYear(), obj=scNetEnsure(tid,y), prev=obj.lv[r];
  if(prev===lv)return '';
  const base=INET[lv].c-INET[prev].c;
  const end=finYearEnd(), frac=clamp((end-G.day)/365,0,1);
  obj.cost[r]=scNetWinter()?INET[lv].c:obj.cost[r]+Math.round(base*frac);
  obj.lv[r]=lv;
  if(scNetWinter())(obj.fixed=obj.fixed||{})[r]=1;
  if(tid===ME()){ obj.manual=1; if(r!=='dom')(G.intl=G.intl||{})[r]=lv; }
  return '';
}
// Fill domestic gaps first. School visits (winter camp from December
// through February) are the default. Leave manual and tournament trips intact.
function aiImportDispatch(t,book){
  if(!aiRecruitOn(t.id)||!book||book.manual)return;
  const scouts=scClubScouts(t.id);
  const am=scouts.filter(s=>!s.nat&&(s.role||'am')==='am'&&REG.includes(s.region));
  const spare=()=>am.filter(s=>s.id!=null&&!scMoveWhy(s)&&
    (!tripValid(s,G.day,t.id)||!s.trip.man&&(s.trip.k==='sch'||s.trip.k==='camp'))&&
    am.some(u=>s!==u&&u.region===s.region&&effSkill(u)>=effSkill(s)))
    .sort((a,b)=>b.skill-a.skill)[0];
  for(const r of REG){
    if(am.some(s=>s.region===r))continue;
    const cover=spare();
    if(!cover||assignScout(cover.id,'am',r,t.id))return;
  }
  // Preserve each region's best coverage and the active amateur watch list.
  if(t.cash<0||planOf(t)==='tight'||am.length<=REG.length+1||
     obsFocusIds(t.id).length>obsCap(t.id)-OBS_CAP_K)return;
  const foreign=scouts.filter(s=>s.role==='intl');
  if(foreign.some(s=>s.moveD===G.day))return;
  const region=!foreign.some(s=>s.region==='us')?'us':
    !foreign.some(s=>s.region==='la')&&(book.lv.la>=2||aiWinLv(t)===2||planOf(t)==='win')?'la':null;
  const next=region&&spare();
  if(next?.skill>=2)assignScout(next.id,'intl',region,t.id);
}
function scNetTick(){
  if(!scRulesOn())return;
  scWorldTrim();
  const y=scNetYear();
  for(const t of G.teams){
    scNetEnsure(t.id,G.year);
    const L=scNetEnsure(t.id,y);
    for(const prev of Object.keys(G.scNet[t.id]))if(+prev<G.year-1)delete G.scNet[t.id][prev];
    // A founding club misses the fall assignment. Wait until the February
    // fill is over so relocation does not impair its first winter reports.
    if(G.day===KD(3,1)&&G.startY===G.year&&!L.ai)aiImportDispatch(t,L);
    if(t.id===ME()||!scNetWinter()||L.ai||L.manual)continue;
    const base=Math.min(2,Math.floor(fScoutLv(t.id)||0));
    const available=Math.max(0,t.cash||0);
    for(const r of scNetKeys()){
      const lv=r==='dom'?(available>=4000?1:0):available>=2500?base:Math.min(1,base);
      scNetSet(t.id,r,lv);
    }
    if(aiRecruitOn(t.id)){
      aiImportDispatch(t,L);
      L.ai=1;
      continue;
    }
    const staff=scClubScouts(t.id).filter(s=>!s.nat&&(!s.role||s.role==='am'));
    for(const r of REG){
      if(staff.some(s=>s.region===r))continue;
      const s=staff.find(s=>!scMoveWhy(s)&&staff.filter(x=>x.region===s.region).length>1);
      if(s)assignScout(s.id,'am',r,t.id);
    }
    const foreign=scClubScouts(t.id).filter(s=>s.role==='intl');
    const region=Object.keys(IREG).filter(r=>L.lv[r]>=2&&!foreign.some(s=>s.region===r)).sort((a,b)=>L.lv[b]-L.lv[a])[0];
    const spare=staff.find(s=>!scMoveWhy(s)&&staff.filter(x=>x.region===s.region).length>1);
    if(region&&spare)assignScout(spare.id,'intl',region,t.id);
    L.ai=1;
  }
  // The November plan predates settlement. Check the paid network again at
  // market opening, or in January for a founding club or an older save.
  if(G.day===KD(12,1)||G.day===KD(1,1))
    for(const t of G.teams)aiImportNetwork(t,scNetRecord(t.id,y));
}
function aiImportNetwork(t,book){
  if(!book||book.manual||book.marketReview!=null||!aiRecruitOn(t.id)||planOf(t)==='tight')return 0;
  const funds=(t.cash||0)-loanDebt(t.id);
  if(funds<1500)return 0;
  const race=planOf(t)==='win'||aiWinLv(t)===2;
  // Two open jobs put multiple guaranteed contracts at stake. Once the
  // usual renewals are settled, an office can be cheaper than a failed hire.
  const signed=fStayOf(t.id).filter(p=>p.foreign==='용병'&&foreignCommitSalary(p,scNetYear())>0);
  const rebuild=fMaxYB(t.id)-signed.length>=2;
  const fraction=(race?.06:.04)+(rebuild?.04:0);
  const budget=Math.min(400,Math.floor(funds*fraction));
  let spent=0;
  // Give priority to the two regular import markets. Count a regional
  // assignment towards the target even while the scout is settling in.
  const steps=[['us',1],['us',2],['la',1]];
  if(rebuild)steps.push(['us',3]);
  steps.push(['jp',1]);
  if(race&&!rebuild)steps.push(['us',3]);
  if(race||rebuild)steps.push(['la',2]);
  for(const [r,goal] of steps){
    const lv=goal-(intlScoutFor(r,t.id)?1:0);
    if(lv<=book.lv[r])continue;
    const extra=INET[lv].c-INET[book.lv[r]].c;
    if(spent+extra>budget)continue;
    const cost=book.cost[r];
    if(!scNetSet(t.id,r,lv))spent+=book.cost[r]-cost;
  }
  book.marketReview=spent;
  return spent;
}
function scNetSeasonCost(tid,y,dom=false){
  const L=scNetRecord(tid,y);
  if(!L)return null;
  return dom?L.cost.dom:sum(Object.keys(IREG).map(r=>L.cost[r]));
}
function scNetMigrate(){
  if(!scRulesOn())return;
  for(const t of G.teams)scNetEnsure(t.id,G.year);
}

/* 국내 이름: 현역·은퇴 선수(OB) 이름과 겹치지 않게(하루 단위로 이름 목록을 모아 둔다) */
let _nmSet=null, _nmDay=null;
function nameTaken(n){ if(typeof G==='undefined'||!G||!G.players)return false; if(_nmDay!==G.day||!_nmSet){ _nmSet=new Set(Object.values(G.players).map(p=>p.name)); for(const o of (G.ob||[]))_nmSet.add(o.name); _nmDay=G.day; } return _nmSet.has(n); }
/* 성은 한 번만 뽑고 이름만 다시 뽑는다: 겹칠 때 성까지 다시 뽑으면 흔한 성이 차면서 희성이 점점 늘었다(사용자 11-09) */
function genName(){ const s=surAt(R()); let n=s+'도윤'; for(let i=0;i<60;i++){ const m=s+pick(GN); if(BLOCK.has(m)||nameBad(m))continue; n=m; if(!nameTaken(m))break; }
  if(nameNew())n=nameBig('k',n,()=>s+pick(GN_ALL)); /* same main draws as before; the bigger pool is read with its own seed */
  if(_nmSet)_nmSet.add(n); return n; }
function genFName(k){ const d=FN[k]; let n=null; for(let i=0;i<30;i++){ const m=d.rev?pick(d.l)+' '+pick(d.f):pick(d.f)+' '+pick(d.l); if(!BLOCK.has(m)&&!Object.values(G.players).some(p=>p.name===m)){ n=m; break; } } if(n==null)n=pick(d.f)+' '+pick(d.l);
  if(nameNew()){ const B=fnAll(k); n=nameBig('f'+k,n,()=>d.rev?pick(B.l)+' '+pick(B.f):pick(B.f)+' '+pick(B.l)); } return n; }
/* After the start (first played day) names come from the bigger pools and avoid every current, OB and archived (retired/left) name.
   Main RNG is untouched: the old draws above still run and only seed this pick (withRng). Start world stays identical (WORLD_BUILD, G.aiTruth) */
const GN_ALL=[...new Set(GN.concat(GN_X))].filter(g=>!GBAD.has(g)&&g[1]!=='기');
const _fnAll={}; function fnAll(k){ return _fnAll[k]||(_fnAll[k]={f:[...new Set(FN[k].f.concat((FN_X[k]||{}).f||[]))],l:[...new Set(FN[k].l.concat((FN_X[k]||{}).l||[]))]}); }
function nameNew(){ return typeof G!=='undefined'&&!!G&&!!G.players&&!WORLD_BUILD&&!!G.aiTruth; }
let _nmAll={g:null,d:null,s:null};
function nameUsedAll(){ if(_nmAll.g!==G||_nmAll.d!==G.day||!_nmAll.s){ const s=new Set(); for(const p of Object.values(G.players))if(p&&p.name)s.add(p.name); for(const o of (G.ob||[]))if(o&&o.name)s.add(o.name); for(const a of Object.values(G.arch||{}))if(a&&a.name)s.add(a.name); _nmAll={g:G,d:G.day,s}; } return _nmAll.s; }
function nameBig(kind,old,make){ const U=nameUsedAll(), k=G.nmK=(G.nmK||0)+1;
  const n=withRng(rngHash('name1127',kind,old,G.day,G.nextId,k),()=>{ let last=null; for(let i=0;i<40;i++){ const m=make(); if(BLOCK.has(m)||nameBad(m))continue; last=m; if(!U.has(m))return m; } return last; })||old;
  U.add(n); return n; }
/* 종합 능력: 타자는 컨택·파워·선구·주력·수비가 득점에 기여하는 비중(+10 실험과 일치).
   투수는 선발 275명(8개 세계) WAR 회귀 비중 구위 .47·제구 .46·체력 .07에 맞춰 구위 .44·제구 .44·체력 .12(체력은 선발을 맡을 수 있는지가 더 크다). 리그 평균 종합 능력은 그대로 */
function ovr(p){const r=p.r;return p.isP? r.stf*.44+r.ctl*.44+r.sta*.12 : r.con*.3+r.pow*.25+r.eye*.15+r.spd*.1+r.def*.2;}
const offV=p=>p.r.con*.35+p.r.pow*.3+p.r.eye*.2+p.r.spd*.15;
const spV=p=>p.r.stf*.45+p.r.ctl*.4+p.r.sta*.15;
const penV=p=>p.r.stf*.55+p.r.ctl*.45;
const isSP=p=>p.isP&&p.r.sta>=47;
const POSK={C:'포수','1B':'1루수','2B':'2루수','3B':'3루수',SS:'유격수',LF:'좌익수',CF:'중견수',RF:'우익수',DH:'지명타자'};
const POSS={C:'포수','1B':'1루','2B':'2루','3B':'3루',SS:'유격',LF:'좌익',CF:'중견',RF:'우익',DH:'지명'};
const FIELD=['C','1B','2B','3B','SS','LF','CF','RF'];
/* 투수는 선발·불펜이 정해져 있지 않다. 소속 구단 감독이 체력과 성적을 보고 정하고, 시즌 중에도 바꾼다 */
const isSPr=p=>p.isP&&(p.role?p.role==='SP':isSP(p));
const posLabel=p=>(p.isP?(p.team==null||p.fdPool||p.prospect||!p.role?'투수':(p.role==='SP'?'선발':'불펜')):POSK[p.pos])+(p.tw?twTag(p):''); /* 투타겸업·이도류 꼬리표(47_two_way) */
/* 선발 체력 문턱(커뮤니티 11-12): 표시 체력(100점) 60 이상 선발, 50~59는 5선발·대체 선발, 50 미만은 선발이 모자랄 때만. 단장이 '선발'로 요청한 투수는 요청을 따른다 */
function staGate0(p){ const d=FrontOfficeCore.dvL(p.r.sta); return d>=60?0:d>=50?-6:-40; }
function staGate(tid,p){ return rpPlanOf(tid,p)==='sp'?0:staGate0(p); }
function roleBias(tid,p){ const thr=rpThr(tid); return clamp((p.r.sta-thr)*.9,-14,8)+(p.rAdj||0)+rpBias(tid,p)+staGate(tid,p); } /* 체력 기준은 감독 성향(불펜 의존·스몰볼), 보직 계획(신인 계투 시작·단장 요청)은 77_pitch_role.js */
const team=id=>G.teams[id];
/* 구단 표시 이름(마인2 11-16: 실제 구단명처럼 '삼성 라이온즈'로 쓰고 싶은데 앞에 연고지가 붙음): t.disp(플레이어가 붙인 전체 이름, 14자)이 있으면 '연고지 별칭' 대신 그것.
   약칭은 t.abbr(6자) → 없으면 표시 이름의 마지막 낱말 → 없으면 별칭. 연고지(t.city)는 지역·시장·연고 규칙에 그대로 쓴다. x: 구단 번호 또는 구단(이력 항목·TEAM_DEF도 됨) */
function tfull(x){ const t=x!=null&&typeof x==='object'?x:(x==null?null:G.teams[x]); if(!t)return ''; return t.disp||((t.patchIdentity?.displayCity||t.city)+' '+t.nick); }
function tnick(x){ const t=x!=null&&typeof x==='object'?x:(x==null?null:G.teams[x]); if(!t)return ''; return t.abbr||(t.disp?String(t.disp).trim().split(/\s+/).pop():t.nick); }
/* 좁은 화면에서 앞을 숨기는 자리용: [앞, 약칭]. 전체 이름이 약칭으로 끝나지 않으면 앞은 비우고 전체 이름 */
function tsplit(x){ const f=tfull(x), n=tnick(x); return f===n?['',f]:f.endsWith(' '+n)?[f.slice(0,-n.length-1),n]:['',f]; }
const tname=id=>id==null?'무소속':tshort(id);
const tshort=(id,y)=>{ if(id==null)return '-'; if(y!=null&&typeof G!=='undefined'&&G&&G.tnames&&G.tnames[id]){ const L=G.tnames[id]; let x=null; for(const e of L)if(e.y0<=y)x=e; if(x&&x.y1!=null&&x.y1>=y)return tfull(x); } return tfull(team(id)); }; /* y: 그해 이름(구단 이름 변경·연고 이전 이력, 87_club_identity) */
const isRookie=p=>p.draft&&p.draft.y===G.year-1;
let PROJ_LENS=0; /* 시즌 예상 전력을 볼 때만 1: 개막 전후에 돌아올 선수는 빠진 것으로 보지 않는다(사용자 11-14: 시범경기 중 대표팀 차출로 1위 전력이 7위 목표) */
const projOpen=()=>{ const o=G.cal&&G.cal.open; if(o==null)return G.day; return o<G.day&&period()==='off'?FrontOfficeCore.onOrAfter(G.year+1,3,25,6):o; }; /* 예상 대상 시즌 개막일: 스토브리그에는 다음 해 개막(buildCalendar와 같은 날, 검수 11-14: 11월에 넉 달 재활 선수가 다음 시즌 예상에서 빠짐) */
const projBack=()=>Math.max(0,projOpen()-G.day)+14; /* 개막까지 남은 날 + 2주 */
const healthyAt=(p,day=G.day)=>!(p.injOut>Math.max(0,day-G.day))&&!(p.susp>day)&&!p.frehab&&!p.hold&&!(p.fLeave>day)&&!(p.boy>day);
const healthy=p=>PROJ_LENS?!(p.injOut>projBack())&&!(p.susp>G.day+projBack())&&!p.frehab:healthyAt(p); /* 예상 전력: 짧은 부상·출장정지·귀국 휴가·연봉 미계약은 개막 무렵 돌아오는 것으로 본다. 실제 경기와 내일 사전검사는 훈련 불참까지 같은 자격을 쓴다(검수 11-18 #450). */

function genRatings(isP,base,pos){
  const g=()=>clamp(N(base,7),20,80);
  if(isP) return {stf:g(),ctl:g(),sta:clamp(N(base,11),20,80)};
  const r={con:g(),pow:g(),eye:g(),spd:g(),def:g(),vit:clamp(N(52,9),25,80)};
  const bump=(k,d)=>r[k]=clamp(r[k]+d,20,80);
  if(['SS','CF','2B'].includes(pos)){bump('def',6);bump('spd',5);bump('pow',-4)}
  if(['1B','LF','RF'].includes(pos)){bump('pow',5);bump('def',-5)}
  if(pos==='C'){bump('spd',-8);bump('def',9);bump('con',-3);bump('pow',-2)} /* 포수는 수비 부담이 커 같은 종합이라도 방망이가 약하다 */
  return r;
}
function setOvr(p,target){ for(let k=0;k<3;k++){ const d=target-ovr(p); for(const key in p.r){ if(key==='vit')continue; p.r[key]=clamp(p.r[key]+d,20,80);} } roundR(p); }
function roundR(p){ for(const k in p.r)p.r[k]=Math.round(p.r[k]*10)/10; }
/* 자리별 최상위 재능의 드묾: 포수·유격·2루·중견에서 공격과 수비를 다 갖춘 대형 선수는 드물다. 그런 재능은 대개 3루·코너 외야·1루로 옮겨 간다.
   선수 수(공급)는 그대로 두고 위쪽 끝만 줄인다. 자리를 정하지 않고 만든 선수는 옮기고(재능 유지), 자리가 정해진 선수는 위쪽 끝을 눌러 준다.
   TOPK: 문턱(능력 52, 화면 약 64 · 주전급)을 넘는 만큼 남는 비율. 포수가 가장 드물다 */
const TOPK={C:.45,SS:.55,'2B':.7,CF:.75}, TOP_TH=52, TOP_MV={C:['1B','1B','LF'],SS:['3B','3B','RF'],'2B':['3B','LF','RF'],CF:['LF','RF']};
function newPlayer(o){
  const isP=o.isP??(R()<.47);
  let pos=isP?'P':(o.pos||pick(['C','1B','2B','3B','SS','LF','CF','RF','SS','CF','C']));
  if(!isP&&!o.foreign&&TOPK[pos]){ const t=Math.max(o.base||0,o.pot||0), k=TOPK[pos];
    if(t>TOP_TH){ if(!o.pos&&R()<(1-k)*Math.min(1,(t-TOP_TH)/5)){ pos=pick(TOP_MV[pos]); }
      else { const c=v=>v>TOP_TH?TOP_TH+(v-TOP_TH)*k:v; o=Object.assign({},o,{base:c(o.base),pot:o.pot!=null?c(o.pot):o.pot}); } } }
  const th=isP?(R()<.28?'좌':'우'):(['C','2B','3B','SS'].includes(pos)?'우':R()<.24?'좌':'우'); /* 포수·내야(1루 제외)는 우투만 */
  const bt=isP?th:(th==='좌'?'좌':R()<.3?'좌':R()<.06?'양':'우');
  if(G.nextId>800000&&G.nextId<=900000)G.nextId=uidMainId(G.nextId); /* 12-19 unified ids c1 (96u_uid): main ids skip the band ovsNid owns; about 400 seasons away */
  const p={id:G.nextId++,name:o.name||genName(),age:o.age,isP,pos,r:genRatings(isP,o.base,pos),pot:0,
    inj:injRoll(),injOut:0,team:o.team??null,sal:MIN_SAL,yrs:0,faC:false,ext:false,svc:o.svc||0,lastFA:null,
    hist:[],injHist:[],draft:null,region:o.region||pick(REG),college:!!o.college,dev:!!o.dev,
    foreign:o.foreign||null,nat:o.nat||null,th,bt,velo:N(0,1.3)};
  setOvr(p,o.base); bodyFit(p); /* body type pulls speed/power/range toward it, overall kept (22e_body; off during world build) */
  p.pot=clamp(Math.max(ovr(p),o.pot??ovr(p)),20,80); p.dt=rollDT();
  initPers(p,true); /* 성격은 만들 때 정한다(읽기 경로에서 난수를 쓰지 않게) */
  if(p.isP){ p.delivery=o.delivery||pitchDeliveryNew(p); xpAssign(p); } /* new pitch types for pitchers made after world build (48_sim_traits, hash only) */
  G.players[p.id]=p; apDirty(); if(!isP)dsubBase(p); /* 세부 수비 모양(난수 없음, 03b_def_sub) */ return p;
}
let PROJ_FX=0; /* 1이면 KBO 1군 실적이 없는 외국인을 빼고 본다(예상 전력의 외국인 불확실성, 03_depth projRating) */
const fUnproven=p=>!!p&&!!p.foreign&&(()=>{
  // A roster's domestic seasons predate the simulation. Do not re-count
  // imported career totals, farm games, overseas lines or a current-year edit.
  const L=(p.hist||[]).filter(h=>h.lvl==='1군'&&!h.y2&&!h.agg&&
    (h.src!=='import'||h.y<G?.rosterSet?.y));
  return sum(L.map(h=>h.pa||0))<100&&sum(L.map(h=>h.outs||0))<90;
})(); /* KBO 1군 100타석·30이닝 미만 */
/* 그해 지급 비율: 군 복무 기간은 연봉을 주지 않는다. 입대·전역 날짜를 알면 그 해 복무하지 않는 기간 몫만(전역 예정일 기준으로 미리) */
/* 연봉을 나눠 받는 기간(정규시즌): 복무 비율과 이적 비율이 같은 기준을 써야 한다(검수 11-07: 개막 전 전역 선수가 이적 여부에 따라 83.8%/100%) */
const _payWinC=new Map();
function payWin(y){ let C=G.cal&&dobj(G.cal.open).y===y?G.cal:null; if(!C){ const n=(G.teams||[]).length, k=y+':'+n; C=_payWinC.get(k); if(!C){ C=withRng(y*104729+n*7919,()=>buildCalendar(y)); _payWinC.set(k,C); } } return [C.open,C.end+1]; } /* 일정의 상대 편성만 별도 시드로 계산해 날짜 전망이 본 게임 난수 순서를 바꾸지 않는다. */
function payFrac(p,y){ const m=p&&p.mil; const f=m&&(m.from??m.pf), u=m&&(m.until||m.pu); if(!m||f==null||!u)return 1; const [a,b]=payWin(y); const s=Math.max(a,f), e=Math.min(b,u); return 1-Math.max(0,e-s)/(b-a); }
/* 한 해 국내 선수 연봉 지급액(결산·예산 전망): 복무 중인 선수도 그해 복무하지 않는 기간 몫은 넣는다 */
/* y시즌이 아직 개막 전인가(겨울): 그 시즌 연봉은 합의한 다음 시즌 기준(salNext)으로 본다. 결산 뒤 12월과 해가 바뀐 1월이 같은 값 */
function preSeason(y){ return y>G.year||(y===G.year&&dobj(G.day).m<=3&&!(G.cal&&G.cal.open>=dnum(G.year,1,1)&&G.day>=G.cal.open)); }
/* 그해 그 구단 소속 비율: 구단 사이 이동 기록(tLog)이 있으면 날짜로 나눈다 */
/* s를 주면 비율 대신 금액: 구단을 떠난 구간은 떠날 때 연봉(tLog s), 지금 소속 구간은 s(검수 11-09g: 원구단 복귀 때 첫 재임 기간까지 새 연봉) */
function payTeamFrac(p,tid,y,s){ const L=(p.tLog||[]).filter(x=>x.y===y); if(!L.length)return p.team===tid?1:0; const [a,b]=payWin(y); /* 연봉은 정규시즌 기간에 나눠 받는다 */ const m=p.mil, mf=m&&(m.from??m.pf), mu=m&&(m.until||m.pu), sv=(s,e)=>mf==null||!mu?0:Math.max(0,Math.min(e,mu)-Math.max(s,mf)); /* 그 구단 소속일 때 복무한 날은 뺀다 */ let cur=L[0].f, d0=a, n=0; for(const x of L){ const d=clamp(x.d,a,b); if((cur??x.f)===tid)n+= /* 웨이버 공시 뒤 양수되면 공시 기간은 계약을 가진 공시 구단이 낸다(검수 11-09zzb) */(d-d0-sv(d0,d))*(s==null?1:(x.s??s)/(s||1)); cur=x.t; d0=d; } if(cur===tid)n+=b-d0-sv(d0,b); return n/(b-a); }
function payYear(tid,y){ if(_rosM&&!_rdM)return rosterMemo('py'+tid+':'+y+':'+G.year+':'+G.day,()=>payYear0(tid,y)); return viewMemo('py'+tid+':'+y+':'+G.year,()=>payYear0(tid,y)); } /* perf 12-05f: also once per evaluation region (rosterMemo) */
function payYear0(tid,y,players=apVals(),renewal){
  return Math.round(((G.payGone&&G.payGone[y]&&G.payGone[y][tid])||0)+sum(players.filter(p=>!p.foreign&&!(p.joinY>y)&&(p.team===tid||(p.tLog||[]).some(x=>x.y===y&&(x.f===tid||x.t===tid)))).map(p=>{
    // Only the current stint changes. Earlier clubs keep their recorded rate.
    const S=renewal&&p.team===tid&&p.id===renewal.id?renewal.annual:
      (p.team!==tid&&(()=>{ const x=[...(p.tLog||[])].reverse().find(x=>x.y===y&&x.f===tid&&x.s!=null); return x?x.s:null; })()||(preSeason(y)?salNext(p):p.sal));
    return S /* 개막 전 겨울은 합의한 다음 시즌 연봉. 떠난 구단 몫은 떠날 때 연봉으로(새 구단 연봉이 지난 기간에 쓰이지 않게, 검수 11-08) */*(y>G.year||!(p.tLog||[]).some(x=>x.y===y)?payFrac(p,y)*(p.team===tid?1:0):payTeamFrac(p,tid,y,S))+ysAdj(p,y,tid) /* 시즌 중 육성 전환: 전환 전 기간은 원래 연봉 */ /* 이적한 해는 구단별 소속 기간에서 그 구단 소속 중 복무한 날을 빼서 나눈다(복무 비율을 따로 곱하면 어느 구단에서 복무했는지가 사라졌다, 검수 11-06) */;
  })));
}
/* 다음 시즌 연봉 한 가지 기준: 이미 합의한 다음 시즌 시작 다년계약(extNext) > 재계약 중 합의 연봉(newSal) > 지금 연봉 */
/* s시즌 상한에 들어갈 계약금 연 반영액: 이미 맺은 다음 시즌 시작 다년계약은 계약금을 먼저 줬으므로 그 계약의 반영액(검수 11-08: 후속 협상 예상에서 빠짐) */
function capBAt(p,s){ const x=p.extNext, b=x&&x.terms&&x.terms.bonus; if(b>0&&s>G.year)return Math.round(b/Math.max(1,x.years)); return p.capB&&p.ctT===p.team&&p.capB.until>=s?p.capB.a:0; }
function salNext(p){ if(!p)return 0; if(p.extNext)return p.extNext.annual; { const C=G.contract, n=C&&!C.done&&C.neg&&C.neg[p.id]; if(n&&n.st==='open'&&n.cur!=null)return Math.max(n.cur,salCutFloor(p)); if(n&&n.st==='arb'&&n.arb)return n.arb.club; } /* 조정 중: 판정 전까지 구단안(양측 제시액 중 하나, 검수 11-06) */ /* 협상 중이면 마지막 제시액(확정 미리보기와 같게) */ if(p.arbP)return p.arbP.club; if(p.hold)return p.hold.off; /* 미계약·인계된 조정도 마감 전과 같은 금액으로(검수 11-09zzb) */ return p.newSal??p.sal; }
/* 웨이버로 이어받을 계약의 s시즌 상한 반영액: 양수 뒤 실제 집계(salNext+capBAt)와 같게. 다음 시즌 다년계약은 그 계약금의 연 반영액(검수 11-17 #194), 연봉은 그 시즌 최저 연봉 이상(양수 때 올려 준다, 검수 11-17 #195) */
const wvSalary=(wc,s)=>Math.max(minSalOf(s),wc.sal||0);
function wvCapAmt(wc,s,nx){ const x=nx&&wc.extNext, b=x&&x.terms&&x.terms.bonus; const sal=x?x.annual:wvSalary(wc,s); const cb=x&&b>0&&s>G.year?Math.round(b/Math.max(1,x.years)):wc.capB&&wc.capB.until>=s?wc.capB.a:0; return sal+cb; }
/* QC 12-18 #1: one reading of an inherited waiver contract for the list, the claim message and the budget/cap checks (capPayAs0).
   s: the season the checks judge (sponSeason; winter and Jan-Mar = next season, so a confirmed extNext is the salary used). No RNG */
function wvInhAt(wc){ const y=sponSeason(), nx=y>G.year||preSeason(y), s=nx?y:G.year; return {s,nx,sal:nx&&wc.extNext?wc.extNext.annual:wvSalary(wc,s),amt:wvCapAmt(wc,s,nx)}; }
/* both contracts a claimer inherits: the current one and a confirmed next-season extension */
function wvCtTxt(wc){ const x=wc.extNext, cur=`지금 계약 연 ${money(wvSalary(wc,sponSeason()))} · ${wc.yrs>1?`${wc.yrs}년 남음`:'올해까지'}`; return x?`${cur} + 다음 시즌부터 ${x.years}년 연 ${money(x.annual)}(확정)`:cur; }
/* 트레이드 뒤 상위 40명 연봉 합계(받는 선수는 옛 계약 조건의 상한 반영액이 끝난다) */
function capPayAs(tid,inIds,outIds){ return _rosM?rosterMemo('C'+tid+'|'+(inIds||[]).join(',')+'|'+(outIds||[]).join(','),()=>capPayAs0(tid,inIds,outIds)):capPayAs0(tid,inIds,outIds); } /* 평가 구간에서는 같은 거래 합계를 한 번만(성능 11-18) */
function capPayAs0(tid,inIds,outIds,offers){ const y=sponSeason(), nx=y>G.year||preSeason(y), inS=new Set(inIds||[]); /* 겨울(개막 전 1월 포함)은 다음 시즌 기준(확정한 다음 시즌 연봉 포함, 검수 11-06·11-08) */
  const amt=(p,inn=inS.has(p.id))=>{ if(offers?.has(p.id))return offers.get(p.id); const wc=inn&&p.wv&&p.team==null?p.wv.c:null; /* 웨이버 양수: 승계하는 계약과 계약금 반영액(검수 11-06·11-07·11-08) */ if(wc)return wvInhAt(wc).amt; /* QC 12-18 #1: same amount the waiver list shows */ if(nx)return inn?salNext(p):salNext(p)+capBAt(p,y); return inn?p.newSal??p.sal:p.sal+(p.capB&&p.ctT===p.team&&p.capB.until>=G.year?p.capB.a:0); }; /* 받는 선수는 옛 계약 조건의 상한 반영액이 끝난다. 재계약 합의 연봉은 이적 때 확정(mvLog) */
  const fid=(offers?franId:franIdAs)(tid,outIds,inIds,amt,nx?y:null); /* 예외 대상도 합계와 같은 금액으로 고른다(웨이버 양수 선수가 방출 뒤 연봉으로 뽑혔다, 검수 11-09zzb) */
  // A seller tests many returns for the same outgoing players. Retained
  // salary, dead money and bonuses depend on the franchise exemption, too.
  // The incoming contracts and the top 40 are still calculated per package.
  const kept=()=>tradeRetainedPay(tid,y,nx,outIds,amt,fid);
  const L=_rosM?.get('tvOK')
    ?rosterMemo('kept:'+tid+':'+(nx?y:'now')+'|'+(outIds||[]).join(',')+'|'+(fid??''),kept)
    :kept();
  for(const id of (inIds||[])){ const p=G.players[id]; if(!p||p.foreign||(nx?(p.draft&&p.draft.y===y-1)||milCapOut(p,y):isRookie(p)||milServing(p)))continue; /* 복무 선수는 실제 합계와 같게(검수 11-09g) */ L.push(capAmt(p,tid,amt(p,true),fid)); }
  return sum(L.sort((a,b)=>b-a).slice(0,40)); }
function tradeRetainedPay(tid,y,nx,outIds,amt,fid){
  const year=nx?y:G.year, out=new Set(outIds||[]), L=[];
  for(const p of nx?domPayNext(tid,y):domPayOf(tid)){
    if(out.has(p.id)||(nx?p.draft?.y===y-1:isRookie(p)))continue;
    L.push(capAmt(p,tid,amt(p,false),fid));
  }
  L.push(...capDeadA(tid,year));
  // The outgoing player's prepaid bonus stays with the former club.
  for(const id of out){
    const p=G.players[id];
    if(p&&p.team===tid&&!p.foreign&&p.ctT===tid&&p.capB?.a>0&&p.capB.until>=year)L.push(p.capB.a);
  }
  return L;
}
/* 다음 시즌 기준 상위 40명 연봉: 재계약 중인 선수는 새 연봉(newSal), 계약금 상한 반영도 다음 시즌까지 남는 것만 */
function capPayNext(tid){ const y=sponSeason(), pool=domPayNext(tid,y), fid=franFromPayroll(tid,pool,p=>salNext(p)+capBAt(p,y),y); const s=pool.filter(p=>!(p.draft&&p.draft.y===y-1)).map(p=>capAmt(p,tid,salNext(p)+capBAt(p,y),fid)).concat(capDeadA(tid,y)).sort((a,b)=>b-a).slice(0,40); return sum(s); }
/* 계약 하나를 바꿨을 때의 상한 합계: 실제 샐러리캡과 같은 방식(선수별 금액 정렬 → 상위 40명). s는 계약이 적용되는 시즌.
   지금 시즌(sponSeason)이면 지금 연봉 기준, 그 뒤 시즌이면 다음 시즌 기준(합의한 다음 시즌 계약·재계약 중 금액, 그 시즌까지 남는 계약금 상한 반영) */
function capPayWith(tid,pid,amt,s,skip,bids){
  const y0=sponSeason();s=s??y0;
  const nxt=s>y0||preSeason(s);
  const cb=q=>q.capB&&q.ctT===q.team&&q.capB.until>=G.year?q.capB.a:0;
  const pool=nxt?domPayNext(tid,s):domPayOf(tid);
  // Every bid, including the one being revised, has one cap charge.
  // Select the franchise discount on the combined roster exactly once.
  const other=bids?.length?new Map(bids.filter(x=>x.pid!==pid).map(x=>[x.pid,x.charge])):null;
  const incoming=pid!=null?[pid]:[];
  if(other)incoming.push(...other.keys());
  const value=q=>q.id===pid&&amt!=null?amt:other?.get(q.id)??(nxt?salNext(q)+capBAt(q,s):q.sal+cb(q));
  const fid=franFromPayroll(tid,pool,value,nxt?s:null,skip?.size?skip:null,incoming.length?incoming:null);
  const L=[];
  for(const p of pool){
    if(p.id===pid||other?.has(p.id)||skip?.has(p.id))continue;
    if(nxt?p.draft?.y===s-1:isRookie(p))continue;
    L.push(capAmt(p,tid,value(p),fid));
  }
  L.push(...capDeadA(tid,nxt?s:G.year));
  const append=(id,charge)=>{
    const p=id!=null?G.players[id]:null;
    if(charge==null||p&&(nxt?p.draft?.y===s-1||milCapOut(p,s):isRookie(p)||milServing(p)))return;
    L.push(id!=null&&id===fid?charge*.5:charge);
  };
  if(other)for(const [id,charge] of other)append(id,charge);
  const so=[...L].sort((a,b)=>b-a),base=sum(so.slice(0,40)),k40=so[39]??0;
  append(pid,amt);
  const tot=sum(L.sort((a,b)=>b-a).slice(0,40)),room0=capOf(s)-base+k40;
  return {tot,base,cap:capOf(s),s,room:pid!=null&&pid===fid?room0*2:room0};
}
/* 포스팅 신청이 걸려 있는(결과 발표 전) 선수: FA 영입 결재의 상한 합계에서는 떠날 선수로 본다(구단주 승인, 카페 11-19 천국의다리: 11월 초 FA가 열리는데 포스팅 결과는 12월 중순이라, 그 사이 영입 결재가 모두 막혔다). 사용자·AI 같은 규칙.
   돌아오면(무산) 그 시즌 그만큼의 초과는 경쟁균형세·구단주 제재에서 뺀다(capPostAllow) */
function postPendOn(p){ return !!p&&p.team!=null&&(G.posting||[]).some(x=>x.pid===p.id&&x.y===G.year&&!x.done&&!x.void&&x.tid===p.team); }
function postCapOut(tid,s){ const y0=sponSeason(); s=s??y0; const nxt=s>y0||preSeason(s), cb=q=>q.capB&&q.ctT===q.team&&q.capB.until>=G.year?q.capB.a:0; const L=(G.posting||[]).length?(nxt?domPayNext(tid,s):domPayOf(tid)).filter(postPendOn):[];
  const list=L.map(q=>[q.id,Math.round(nxt?salNext(q)+capBAt(q,s):q.sal+cb(q)),G.year]); /* [선수, 그 시즌 상한 반영액(안내용), 포스팅 신청 해] */ return {s,ids:new Set(list.map(x=>x[0])),list,amt:sum(list.map(x=>x[1])),names:L.map(q=>q.name)}; }
function postCapTxt(X){ return X&&X.amt>0?`포스팅 신청 선수 연봉(${X.names.join('·')} ${money(X.amt)})은 이적 예상으로 한도에서 제외했습니다.`:''; }
/* 12-15 (cafe): the same exclusion for every domestic signing while a posting is pending (FA, overseas returnee, unsigned player, tryout), every club. postCapMark: a deal signed on that approval
   is recorded so a failed posting exempts the returning player's share (postCapBack). Off during the world build. No RNG */
function postCapMark(tid,pid,s){ if(WORLD_BUILD>0)return; const X=postCapOut(tid,s); if(X.amt>0)(G.capPostX=G.capPostX||[]).push({tid,s:X.s,pid,pend:X.list}); }
function postCapNote(cc,X){ if(cc&&X.amt>0){ cc.postOut=X.amt; cc.postTxt=postCapTxt(X); if(cc.msg)cc.msg+=' '+cc.postTxt; } return cc; }
/* 12-17 (cafe 스탱): next-season top 40 for an in-season extension. A confirmed pending FA (faUpcoming with sure: the FA screen's
   "올겨울 FA가 될 우리 선수", the roster's FA 예정 mark) is off next season's books unless already re-signed (extNext); bringing one back
   goes through the FA re-sign approval then. except: the player being extended. Same for every club. No RNG, off in world build */
function faCapOut(tid,s,except){ const L=WORLD_BUILD>0||!(s>G.year)?[]:domPayNext(tid,s).filter(p=>{ if(p.id===except||p.extNext)return false; let u=null; try{ u=faUpcoming(p)[0]; }catch(e){} return !!u&&u.sure!==false; });
  return {s,ids:new Set(L.map(p=>p.id)),n:L.length,amt:sum(L.map(p=>Math.round(salNext(p)+capBAt(p,s))))}; }
/* tot: the extended player at the new charge only. before: the same roster with him at his current next-season amount (a cheaper deal stays a cut, a raise is checked by its increase) */
function extCapPay(tid,pid,amt,s,bids){ const X=faCapOut(tid,s,pid), sk=X.ids.size?X.ids:null;
  return {tot:capPayWith(tid,pid,amt,s,sk,bids).tot,before:capPayWith(tid,null,null,s,sk,bids).tot,X}; }
function faCapNote(cc,X){ if(cc&&X&&X.n>0){ cc.faOut=X.amt; cc.faTxt=`올 시즌 뒤 FA 예정 선수 ${X.n}명(연봉 ${money(X.amt)})은 다음 시즌 산정에서 뺐습니다.`; if(cc.msg)cc.msg+=' '+cc.faTxt; } return cc; }
/* 포스팅이 무산돼 돌아온 선수 몫의 상한 초과 면제: 그 선수를 뺀 결재로 선수를 데려온 구단, 그 시즌만 */
function capPostAllow(tid,y){ return sum((G.capPostA||[]).filter(a=>a.tid===tid&&a.s===y).map(a=>a.amt||0)); }
/* 프랜차이즈 예외(KBO판 '래리 버드 룰', 2025-09 이사회 의결, 2026시즌부터): 구단마다 해마다 1명, 그 구단 소속으로 7시즌 이상 등록한 국내 선수를 예외 선수로 지정하면
   그 선수 보수(연봉+계약금 연 반영액)의 50%를 상한 산정(상위 40명 합계)에서 뺀다.
   지정(카페 11-17 수딧): 구단이 직접 고른다(G.franSel[구단]=[{y 적용 시작 시즌, pid}]). 지정이 없거나 지정 선수가 떠났거나 자격이 없으면 가장 많이 받는 대상자로 본다.
   AI 구단은 늘 가장 많이 받는 대상자를 지정한다(우리 구단의 기본값과 같은 규칙). 지정은 개막 전(결산 뒤 겨울 포함)에만 바꿀 수 있고 한 번 정하면 다음 시즌에도 이어진다 */
const FRAN_Y=rule('franY'), FRAN_YRS=rule('franYrs');
/* 그 구단 소속 1군 등록 시즌: 1군 기록이 있는 시즌 + 올해 그 구단 1군 등록일. 2군(퓨처스) 기록만 있는 시즌은 세지 않는다(검수 11-17 #188) */
function franYrsSet(p,tid){ return _rosM?rosterMemo('fy'+p.id+':'+tid,()=>franYrsSet0(p,tid)):franYrsSet0(p,tid); } /* 평가 구간에서는 선수 기록을 한 번만 훑는다 */
// Roster starts may have individual, split and aggregate lines for one
// player. Only past first-team seasons with appearances establish a club
// history. Never give a second club credit for overwritten generated rows.
function rsClubHistory(rows){
  const start=G.rosterSet?.y;
  if(!start||!rows.some(h=>h?.src==='import'))return null;
  const covered=rows.some(h=>h&&h.src!=='import'&&h.y<start)?impCover(rows):null;
  return rows.filter(h=>h&&(h.src==='import'?
    !h.y2&&!h.agg&&h.lvl==='1군'&&h.g>0&&Number.isInteger(h.y)&&h.y>=1982&&h.y<start:
    !(covered&&h.y<start&&covered(h))));
}
function franYrsSet0(p,tid){
  const S=new Set(), rows=p.hist||[], roster=rsClubHistory(rows);
  for(const h of roster||rows){
    if(!h||h.t!==tid||h.lvl!=='1군'||h.y2||!roster&&h.src==='import')continue;
    S.add(h.y);
  }
  if(p.regD&&p.regD.y===G.year&&!S.has(G.year)&&regNT(p,tid)>0)S.add(G.year);
  return S;
}
// A creator-supplied total is scoped to one club and replaces the years
// before the save began. It does not travel to a new team after a trade.
function franYrs(p,tid,before=Infinity){
  const S=franYrsSet(p,tid), a=p.rsFran;
  if((!a||a.t!==tid)&&before===Infinity)return S.size;
  const manual=a&&a.t===tid&&a.y<=before;
  let count=manual?a.n:0;
  for(const y of S)if(y<before&&(!manual||y>=a.y))count++;
  return count;
}
function franOk(p,tid){
  // Even if each row were a distinct qualifying year, registration can add at most one.
  if(!p||p.foreign||(p.hist?.length||0)+(p.regD?.y===G.year?1:0)+(p.rsFran?.t===tid?p.rsFran.n:0)<FRAN_YRS)return false;
  return franYrs(p,tid)>=FRAN_YRS;
}
/* s시즌에 적용되는 구단 지정(없으면 null) */
/* 사람이 맡은 구단만 직접 지정이 있다: 이직·야인으로 AI가 맡으면 자동(가장 많이 받는 대상자, 검수 11-17 #189). pid가 없는 줄은 '자동으로 되돌림'(그 시즌부터 지난 지정을 잇지 않는다, 검수 11-17 #187) */
function franSelOf(tid,s){ if(tid!==G.user||G.unemp)return null; const L=G.franSel&&G.franSel[tid]; if(!L||!L.length)return null; s=s??G.year; let r=null; for(const x of L)if(x.y<=s&&(!r||x.y>=r.y))r=x; return r&&r.pid!=null?r:null; }
/* 그 시즌 프랜차이즈 예외를 이미 쓴 방출 선수(남은 연봉이 절반으로 상한에 남는다): 한 구단 한 시즌 1명이라 다른 선수는 예외가 아니다(검수 11-17 #190) */
function franDeadOf(tid,s){ const D=G.capDead; if(D&&D.y===s&&D.L)for(const x of D.L)if(x.t===tid&&x.fr)return x.pid; for(const x of G.capDeadF||[])if(x.t===tid&&x.y===s&&x.fr)return x.pid; return null; }
/* Checking the former cache key meant listing every season and salary, even on
   a hit. Select directly from the same payroll used to total the cap. Only
   rosterMemo's fixed evaluation window can reuse a player's qualifying years. */
function franId(tid,outIds,inIds,sf,s){
  if(G.year<FRAN_Y)return null;
  const pool=sf&&s!=null?domPayNext(tid,s):domPayOf(tid);
  return franFromPayroll(tid,pool,sf,s,outIds,inIds);
}
function franFromPayroll(tid,pool,sf,s,outIds,inIds){
  if(G.year<FRAN_Y)return null;
  const next=!!sf&&s!=null, year=next?s:G.year;
  const dead=franDeadOf(tid,year);
  if(dead!=null)return dead;
  if(outIds||inIds){
    const out=new Set(outIds||[]);
    pool=pool.filter(p=>!out.has(p.id));
    for(const id of inIds||[]){
      const p=G.players[id];
      if(p&&!p.foreign&&!pool.includes(p)&&!(next?milCapOut(p,s):milServing(p)))pool.push(p);
    }
  }
  const designated=franSelOf(tid,year);
  if(designated){
    const p=pool.find(q=>q.id===designated.pid);
    if(p&&franOk(p,tid))return p.id;
  }
  let best=null, high=0;
  for(const p of pool){
    if(!franOk(p,tid))continue;
    const value=sf?sf(p):p.sal+(p.capB&&p.ctT===p.team&&p.capB.until>=G.year?p.capB.a:0);
    if(!best||value>high){ best=p; high=value; }
  }
  return best?best.id:null;
}
/* Perf 12-12 (perf-late): inside a frozen-roster evaluation scope (_rosM) the trade search asks for the exception player once per package.
   The club's eligible pool and its amounts are kept per club and season kind; each package only drops the outgoing players and tries the incoming
   ones in the same order as franId (same strict '>' so ties keep the earlier player). Falls back to franId when a designation exists or an incoming
   player already sits in the pool (its amount would use the incoming-player rule). */
function franIdAs(tid,outIds,inIds,sf,s){ if(!_rosM||!sf||G.year<FRAN_Y)return franId(tid,outIds,inIds,sf,s); const nx=s!=null, ss=nx?s:G.year; if(franSelOf(tid,ss))return franId(tid,outIds,inIds,sf,s); const dp=franDeadOf(tid,ss); if(dp!=null)return dp;
  const k='fA'+tid+':'+(nx?s:'c'); let M=_rosM.get(k); if(M===undefined){ const base=nx?domPayNext(tid,s):domPayOf(tid), ids=new Set(), E=[]; for(const p of base){ ids.add(p.id); if(franOk(p,tid))E.push(p); } M={ids,E,V:null}; _rosM.set(k,M); }
  for(const id of inIds||[])if(M.ids.has(id))return franId(tid,outIds,inIds,sf,s);
  if(!M.V)M.V=M.E.map(p=>sf(p)); const out=new Set(outIds||[]); let b=null,bv=0;
  for(let i=0;i<M.E.length;i++){ const p=M.E[i]; if(out.has(p.id))continue; const v=M.V[i]; if(!b||v>bv){ b=p; bv=v; } }
  const seen=new Set(); for(const id of inIds||[]){ const p=G.players[id]; if(!p||p.foreign||seen.has(p)||(nx?milCapOut(p,s):milServing(p)))continue; seen.add(p); if(!franOk(p,tid))continue; const v=sf(p); if(!b||v>bv){ b=p; bv=v; } }
  return b?b.id:null; }
/* 지금 상한 표시(capInfo)와 같은 기준의 예외 선수: 겨울(개막 전)은 다음 시즌 기준 */
function franNow(tid){ const y=sponSeason(); return preSeason(y)?franId(tid,null,null,p=>salNext(p)+capBAt(p,y),y):franId(tid); }
/* 지정할 수 있는 선수(지금 상한 기준 시즌의 소속 국내 선수 중 7시즌 이상) */
function franCands(tid){ const y=sponSeason(), nx=preSeason(y); return (nx?domPayNext(tid,y):domPayOf(tid)).filter(p=>franOk(p,tid)).sort((a,b)=>(nx?salNext(b):b.sal)-(nx?salNext(a):a.sal)); }
/* 지정을 바꿀 수 있는가('' 이면 가능): 개막 전·결산 뒤 겨울만. 시즌 중에는 지정 선수가 떠났거나 자격을 잃었을 때만 */
function franLockWhy(tid){ tid=tid??G.user; const y=sponSeason(); if(Math.max(y,G.year)<FRAN_Y)return `프랜차이즈 예외는 ${FRAN_Y}시즌부터입니다.`; if(franDeadOf(tid,y)!=null)return `${y}시즌 예외 선수를 방출해 남은 연봉 절반이 상한에 남아 있습니다. 예외는 한 시즌 1명이라 다른 선수를 지정할 수 없습니다.`; if(preSeason(y))return ''; const sel=franSelOf(tid,y); if(sel){ const p=G.players[sel.pid]; if(!p||p.team!==tid||!franOk(p,tid))return ''; } return '시즌 중에는 지정을 바꿀 수 없습니다. 결산 뒤 겨울부터 다음 시즌 지정을 정할 수 있습니다.'; }
/* 우리 구단 지정(pid=null이면 자동으로 되돌림). 사람이 바꾸는 것만 여기로 온다: AI는 늘 자동 */
function franSet(pid){ if(G.unemp)return '지금은 구단 업무를 볼 수 없습니다.'; const tid=G.user, y=sponSeason(); const why=franLockWhy(tid); if(why)return why;
  if(pid!=null&&pid!==''){ const p=G.players[+pid]; if(!p||p.team!==tid)return '우리 구단 선수가 아닙니다.'; if(p.foreign)return '외국인 선수는 지정할 수 없습니다.'; if(!franOk(p,tid))return `${p.name}은(는) 우리 구단 소속 ${franYrs(p,tid)}시즌이라 아직 대상이 아닙니다(${FRAN_YRS}시즌 이상).`; }
  const S=G.franSel=G.franSel||{}; const L=(S[tid]||[]).filter(x=>x.y<y); if(pid!=null&&pid!=='')L.push({y,pid:+pid,d:G.day}); else if(L.length)L.push({y,pid:null,d:G.day}); /* 자동으로 되돌리면 그 시즌부터 지난 시즌 지정을 잇지 않는다(검수 11-17 #187) */ if(L.length)S[tid]=L; else delete S[tid];
  if(pid==null||pid==='')return `${y}시즌 프랜차이즈 지정을 자동(가장 많이 받는 대상자)으로 되돌렸습니다.`;
  const p=G.players[+pid]; try{ addLog(`${y}시즌 프랜차이즈 예외 선수로 ${p.name}을(를) 지정했습니다.`); }catch(e){} return `${y}시즌 프랜차이즈 예외 선수로 ${p.name}을(를) 지정했습니다. 보수의 절반만 샐러리캡에 들어갑니다.`; }
/* 사람이 맡지 않는 구단의 직접 지정은 지운다(이직·야인: AI는 늘 자동, 검수 11-17 #189). 불러오기·이직 때 부른다. 난수 없음, 여러 번 불러도 같다 */
function franSelFix(){ const S=G.franSel; if(!S)return 0; let n=0; for(const k of Object.keys(S))if(G.unemp||+k!==G.user){ delete S[k]; n++; } if(!Object.keys(S).length)delete G.franSel; return n; }
/* 규정 안내(한 번): 예외가 시작되는 시즌 첫날, 또는 그 뒤 처음 불러온 저장. 난수를 쓰지 않는다 */
function franIntro(){ if(G.franNews||!G.teams||Math.max(G.year,sponSeason())<FRAN_Y)return; G.franNews=G.year;
  const L=G.teams.map(t=>{ const id=franNow(t.id), p=id!=null&&G.players[id]; return p?`${tshort(t.id)} ${p.name}`:null; }).filter(Boolean);
  news('리그',`${ASSOC.s} 리그 규정 변경: 프랜차이즈 예외(래리 버드 룰) 시행`,`${FRAN_Y}시즌부터 구단마다 한 해 1명, 그 구단에서 ${FRAN_YRS}시즌 이상 뛴 국내 선수의 보수 절반만 샐러리캡(경쟁균형세 상한)에 넣습니다.${L.length?`\n\n현재 지정 예상: ${L.join(', ')}`:''}`,0,{outlet:ASSOC.s});
  if(!G.unemp){ const me=franNow(G.user), p=me!=null&&G.players[me]; mail(ASSOC.s,'리그 규정 변경 안내: 프랜차이즈 예외 선수 지정',`${FRAN_Y}시즌부터 프랜차이즈 예외(KBO판 '래리 버드 룰')를 적용합니다.\n\n· 대상: 우리 구단 소속으로 ${FRAN_YRS}시즌 이상 등록한 국내 선수\n· 구단마다 한 해 1명을 지정하면 그 선수 보수(연봉·계약금 반영액)의 50%만 샐러리캡에 들어갑니다\n· 지정하지 않으면 가장 많이 받는 대상자로 봅니다. 다른 구단도 같은 규칙입니다\n· 개막 전과 결산 뒤 겨울에만 바꿀 수 있습니다\n\n${p?`지금은 ${p.name}이(가) 예외 선수입니다.`:'지금은 대상 선수가 없습니다.'}`,{kind:'리그',acts:[{l:'지정 보기',a:'go',v:'club:cap'}]}); } }
const capAmt=(p,tid,a,fid=franId(tid))=>p.id===fid?a*.5:a; /* 합계 한 번당 예외 대상도 한 번만 조회 */
/* 시즌 중 방출한 선수 연봉은 그해 상한 산정에 남는다(사용자 11-13 "셀캡 깨는 유저": 결산 직전 방출로 경쟁균형세를 피하던 허점, 보류 선수는 정산금도 없었다).
   개막~결산 사이 방출만 남기고, 웨이버로 다른 구단이 계약을 이어받으면 뺀다. 그해 연봉으로 잡으니 다음 시즌 전망(capPayNext)에는 들어가지 않는다 */
/* 개막 전·결산 뒤 겨울 방출도 상한에 남는다(공략 방지): 겨울에는 다음 시즌(sponSeason) 몫으로. 다음 시즌 이후 몫은 G.capDeadF({pid,t,a,y,k}) */
function capDeadA(tid,y){ y=y??G.year; const D=G.capDead, L=D&&D.y===y?D.L.filter(x=>x.t===tid).map(x=>x.a):[]; for(const x of G.capDeadF||[])if(x.t===tid&&x.y===y)L.push(x.a); return L; }
function capDeadF(x){ const F=G.capDeadF=(G.capDeadF||[]).filter(e=>e.y>=G.year); F.push(x); }
/* 지금 방출하면 상한 산정에 남는 금액과 그 시즌(방출 확인 화면 안내에도 같은 값): {a,y,inS} 또는 null */
function capDeadAmt(p,tid){ if(!p||p.foreign||tid==null||!G.cal)return null; if(isRookie(p)||milServing(p))return null; /* 신인·복무 선수는 원래 산정에서 빠진다 */
  const inS=G.day>=G.cal.open&&!(G.last&&G.last.y>=G.year);
  if(inS){ const fr=franId(tid)===p.id, a=Math.round(capAmt(p,tid,p.sal+(p.capB&&p.ctT===tid&&p.capB.until>=G.year?p.capB.a:0))); return a>0?{a,y:G.year,inS,fr}:null; }
  /* 겨울·개막 전: 그 시즌에 줘야 할 보장 연봉(정산금이 있는 계약)과 계약금 반영액만 */
  const y=sponSeason(), c=relCost(p); const sal=y>G.year?(c.next>0&&p.extNext?p.extNext.annual:c.fut>0?salNext(p):0):(c.cur>0?p.sal:0); const b=p.capB&&p.ctT===tid&&p.capB.until>=y?p.capB.a:0;
  const fid=franId(tid,null,null,q=>salNext(q)+capBAt(q,y),y), fr=fid===p.id; /* 겨울은 다음 시즌 예외 대상 기준(그 시즌 합계와 같게) */ const a=Math.round(capAmt(p,tid,sal+b,fid)); return a>0?{a,y,inS,fr}:null; }
function capDeadAdd(p,tid){ const x=capDeadAmt(p,tid); if(!x)return;
  if(x.inS){ if(!G.capDead||G.capDead.y!==G.year)G.capDead={y:G.year,L:[]}; G.capDead.L.push({pid:p.id,t:tid,a:x.a,...(x.fr?{fr:1}:{})}); return; }
  capDeadF({pid:p.id,t:tid,a:x.a,y:x.y,...(x.fr?{fr:1}:{})}); } /* fr: 그 시즌 예외 선수였다(절반만 남고 예외 자리를 쓴다) */
/* 트레이드 상한 상자에서 쓰는 시즌(capPayAs와 같게)의 방출 선수 잔여 연봉 합계(계약금 반영액 'b'는 빼고) */
function capDeadRel(tid){ const y0=sponSeason(), y=y0>G.year||preSeason(y0)?y0:G.year; const D=G.capDead; let n=0; if(D&&D.y===y)for(const x of D.L)if(x.t===tid)n+=x.a; for(const x of G.capDeadF||[])if(x.t===tid&&x.y===y&&x.k!=='b')n+=x.a; return Math.round(n); }
/* 트레이드로 옮기는 FA의 계약금 반영액은 낸 구단에 남는다(계약금 세탁 방지, 공략 방지): 그 시즌부터 반영 끝 시즌까지 */
function capDeadBonus(p){ if(!p||p.team==null||p.foreign||!(p.capB&&p.ctT===p.team&&p.capB.a>0))return; const y0=G.cal&&G.day>=G.cal.open&&!(G.last&&G.last.y>=G.year)?G.year:sponSeason(); for(let y=y0;y<=p.capB.until;y++)capDeadF({pid:p.id,t:p.team,a:p.capB.a,y,k:'b'}); }
/* tid: 그 구단 몫만 지운다(웨이버 양수는 공시 구단 몫만, 그 전에 방출한 구단 몫은 남는다, 검수 11-17 #193) */
function capDeadDrop(pid,tid){ const m=x=>x.pid===pid&&(tid==null||x.t===tid); const D=G.capDead; if(D&&D.L)D.L=D.L.filter(x=>!m(x)); if(G.capDeadF)G.capDeadF=G.capDeadF.filter(x=>!m(x)||x.k==='b'); }
/* FA 하루 입찰 캐시(성능): faDay가 도는 동안만 켠다. 구단별 연봉 합계(capPay)와 뎁스(needScore의 depth)를 한 번씩만 계산한다.
   같은 날·같은 이동 기록(mvN)·같은 트레이드 수일 때만 쓰고, 계약(faSign) 중에는 끄고 끝나면 비운다(계약·보상선수로 연봉 합계가 바뀐다) */
let _faPC=null;
function faPC(){ const C=_faPC; if(!C)return null; const k=G.year+':'+G.day+':'+(G.mvN||0)+':'+(G.trades||[]).length; if(C.k!==k||C.g!==G){ C.k=k; C.g=G; C.pay.clear(); C.dep.clear(); } return C; }
function capPay(tid){ const C=faPC(); if(C&&C.pay.has(tid))return C.pay.get(tid); const pool=domPayOf(tid), fid=franFromPayroll(tid,pool); const s=pool.filter(p=>!isRookie(p)).map(p=>capAmt(p,tid,p.sal+(p.capB&&p.ctT===p.team&&p.capB.until>=G.year?p.capB.a:0),fid)).concat(capDeadA(tid)).sort((a,b)=>b-a).slice(0,40); const v=sum(s); if(C)C.pay.set(tid,v); return v; }
const foreignOf=tid=>playersOf(tid).filter(p=>p.foreign&&!p.frehab); /* 재활 선수 명단에 오른 외국인은 등록 인원·총액에서 빠진다(대체 선수가 그 자리) */
/* 시장가(연 환산, 백만원): 능력 60까지는 제곱으로 오르고, 그 위는 완만하게(최상위 FA 연평균 20~25억: 2026 최상위 계약 4년 80억~100억) */
function marketSal(o){ const x=Math.max(0,o-37); const v=o<=60?30+x*x*1.8:982+(o-60)*138; return Math.round(Math.min(3000,v)*ecoCap(G.year)/15117); }
const round5=v=>Math.max(MIN_SAL,Math.round(v/5)*5);
/* 직구 평균 구속(km): 리그 평균 146 안팎(KBO 2025~26년 146.0·146.3), 구위 90(원래 능력 약 69.5)이면 155 안팎·최고 160 가까이.
   VELO_K: 구위 1당 구속. 화면과 경기 계산(직구 구종 점수)이 같은 구속을 사용한다 */
const VELO_K=.324;
const veloOf=p=>Math.min(161,Math.round(146+(p.r.stf-41.5)*VELO_K+(p.velo||0)));
const veloSim=veloOf;
const runOf=p=>(4.62-(p.r.spd-20)/60*.6+p.velo*.02).toFixed(2);


/* 부상 체질: 대부분 보통이고, 7%는 해마다 다치는 '부상 병동', 12%는 거의 안 다치는 '강철 체력'이다 */
function injRoll(){ const x=R(); return x<.07?rnd(.28,.42):x<.19?rnd(.03,.07):clamp(N(.14,.055),.05,.28); }
