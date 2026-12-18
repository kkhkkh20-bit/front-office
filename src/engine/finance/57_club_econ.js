/* ===== 시설 투자 규칙·재원 경로·구단주 운영: 모든 구단이 같은 규칙(사용자 11-13) =====
   "시설을 너무 쉽게 올린다", "다른 구단도 시설을 올리고 모은 돈을 쓰게", "다른 구단도 구단주가 지원해 줘야 한다"
   1) 높은 단계는 선행 조건: 4단계는 기반 시설(다른 시설 3곳 2단계 이상), 5단계는 그 시설을 쓸 사람(코치진 육성 능력·트래킹 분석원·연계 시설),
      6단계는 5단계를 한 해 넘게 운영해 본 경험과 종합 4단계
   2) 큰 공사(5단계 이상 또는 공사비 50억 이상)는 시 인허가를 거친다. 지역 관계가 좋을수록 빨리 나온다. 큰 공사는 한 번에 한 곳
   3) 공사 중인 시설은 훈련 효율이 잠시 떨어진다(공사 소음·이동). 4단계부터는 공사 기간도 길다
   4) 재원 네 갈래: 구단 현금 · 모기업 투자(신뢰·적자·성향, 120일에 한 번, 한 시즌 한 건) · 명명권 후원(공사비 절반, 대신 성적·관중 조건) ·
      지자체 보조(공사비 40%, 대신 지역 야구 교실·지역 채용 의무)
   5) AI 구단도 같은 비용·규칙으로 짓고, 계획에 맞춰 남는 돈을 쓴다(시설·구장·스태프·팬 행사). 구단주 신뢰가 성적·재정으로 움직이고,
      우승 포상·운영비 절감 지시·단장 경질 압박도 우리 구단과 같은 틀로 받는다 */

/* --- 지역(시) 관계: 0~100, 기본 50. 지자체 보조·인허가 속도에 쓴다 --- */
function cityRel(tid){ const t=team(tid); if(!t)return 50; if(t.cityRel==null)t.cityRel=50; return t.cityRel; }
function cityRelAdd(tid,d){ const t=team(tid); if(!t||!d)return; t.cityRel=clamp(Math.round((cityRel(tid)+d)*10)/10,0,100); }
/* 보조금·신청 대기는 지급 지자체 몫이다. 옛 저장은 계약 시즌·신청일의 이름 이력으로 복구한다(#476·#477). 난수 없음 */
function c476CityAt(t,d,y){ const H=(G.tnames&&G.tnames[t.id])||[], S=t.stad&&t.stad.reloc; let city=H.length?H[0].city:t.city, C=null;
  if(!H.length&&S&&(d!=null?d<S.d:y<S.y))city=S.from;
  for(const h of H){ let start=h.d0; if(d!=null&&start==null&&Number.isFinite(h.y0)){ if(!C){ C=[]; try{ C=clubChron(t.id); }catch(e){} } const c=C.find(c=>c.k==='rebrand'&&c.source==='rebrand:'+t.id+':'+h.y0); if(c&&Number.isFinite(c.d))start=c.d; }
    /* 이름 이력 d0를 채우기 전 호출되어도 실제 이전 연대기를 우선한다. 추정일로 먼저 도시를 확정하지 않는다. */
    if(d!=null?(start??(S&&S.to===h.city?S.d:null)??(Number.isFinite(h.y0)?dnum(h.y0-1,11,1):-Infinity))<=d:h.y0<=y)city=h.city; } return city||t.city; }
function c476GrantCity(t,o){ if(!o.city){ const y=o.y0??o.y1-FAC_CITY.yrs+1, F=t.id===G.user?G.fac:t.fi;
  /* 계약일이 없는 저장은 시설·보조액·시즌이 일치하는 유일한 착공일을 먼저 쓴다. 이력도 없으면 계약 시작 시즌까지로만 추정한다. */
  if(o.d==null){ const H=((F&&F.hist)||[]).filter(h=>h.src==='city'&&h.k===o.k&&Number.isFinite(h.d)&&Math.round(h.c*FAC_CITY.share)===o.help&&(h.y===y||h.y===y-1)); if(H.length===1)o.d=H[0].d; }
  o.city=c476CityAt(t,o.d,y); } return o.city; }
function c476CityAsk(t){ const A=t.facAsk; if(!A||A.city==null)return; const city=t.facAskCity||c476CityAt(t,A.city), M=t.facAskCities=t.facAskCities||{}; M[city]=A.city; t.facAskCity=city;
  if(city!==t.city){ delete A.city; if(M[t.city]!=null)A.city=M[t.city]; t.facAskCity=t.city; } }
function civicMigrate(){ for(const t of G.teams||[]){ for(const o of t.cityOb||[])c476GrantCity(t,o); c476CityAsk(t); } }
function ciCityRelocate(tid,from,city,d,fix){ const t=team(tid); if(!t)return; for(const o of t.cityOb||[])if(!o.city)o.city=fix?c476GrantCity(t,o):from;
  if(fix){ c476CityAsk(t); return; } if(t.facAsk&&t.facAsk.city!=null)t.facAskCity=t.facAskCity||from; c476CityAsk(t);
  const A=t.facAsk=t.facAsk||{}, M=t.facAskCities=t.facAskCities||{}; delete A.city; if(M[city]!=null)A.city=M[city]; t.facAskCity=city; }

/* --- 공사 기간: 4단계부터 1.4배(여러 시즌에 걸친 공사) --- */
const FAC_DAYS_X=1.4;
for(const F of Object.values(FACI))if(!F.max)for(let lv=4;lv<=FAC_MAX;lv++)F.days[lv]=Math.round(F.days[lv]*FAC_DAYS_X/10)*10;

/* --- 선행 조건 --- */
const FAC_PRE={base:3,dv:52,trk:3};
function facCoachDv(tid){ if(staffOff())return STAFF_AVG; const C=coachesOf(tid), L=Object.values(C).filter(c=>c&&Number.isFinite(c.dv)).map(c=>c.dv); return L.length?sum(L)/L.length:40; }
function facPre(tid,k,lv){ const S=facSt(tid); if(!S||!S.it)return ''; const it=S.it;
  if(lv>=4&&FACK.filter(x=>x!==k&&(it[x]||0)>=2).length<FAC_PRE.base)return '기반 시설이 먼저입니다. 다른 시설 세 곳 이상을 2단계로 올려야 합니다.';
  if(lv>=5){ if(k==='lab'){ if(anaPow('trk',tid)<FAC_PRE.trk)return '장비를 다룰 트래킹 분석원이 먼저 필요합니다.'; }
    else if(k==='rehab'){ if((it.weight||0)<4)return '웨이트·컨디셔닝이 4단계는 되어야 재활과 이어집니다.'; }
    else if(k==='weight'){ if((it.rehab||0)<3)return '재활·회복 센터가 3단계는 되어야 합니다.'; }
    else if(facCoachDv(tid)<FAC_PRE.dv)return '시설을 살릴 코치진의 육성 능력이 아직 부족합니다.'; }
  if(lv>=6){ const d=S.dn&&S.dn[k]; if(d==null||G.day-d<365)return '5단계를 한 해 넘게 운영해 본 뒤에 올릴 수 있습니다.'; if((S.lv||0)<4)return '종합 시설이 4단계는 되어야 합니다.'; }
  return ''; }
/* 큰 공사: 인허가가 필요하고 한 번에 한 곳 */
function facBig(k,lv){ return lv>=5||FACI[k].c[lv]>=5000; }
function facPermitDays(tid){ return Math.round(clamp(45+(70-cityRel(tid))*2,30,120)); }
/* 공사를 시작할 수 있는가(재원과 상관없는 조건). 빈 문자열이면 가능 */
function facCanStart(tid,k){ const S=facSt(tid); if(!S||!FACI[k])return '없는 시설입니다.'; const lv=S.it[k]||0; if(lv>=facMax(k))return '이미 최고 단계입니다.'; if(S.bld[k])return '이미 공사 중입니다.';
  const B=Object.entries(S.bld); if(B.length>=2)return '공사는 동시에 2곳까지만 할 수 있습니다.';
  if(facBig(k,lv+1)&&B.some(([x,b])=>facBig(x,b.lv)))return '큰 공사는 한 번에 한 곳만 할 수 있습니다.';
  return facPre(tid,k,lv+1); }
/* 착공 기록을 만든다(우리·AI 공통). 큰 공사는 인허가 기간(pm)이 끝난 뒤 공사가 시작된다 */
function facStartBuild(tid,k,o){ const S=facSt(tid), lv=facLvN(S.it[k],k), F=FACI[k], c=F.c[lv+1]; const b={lv:lv+1,c,...(o||{})}; let st=G.day;
  if(facBig(k,lv+1)){ b.pm=G.day+facPermitDays(tid); st=b.pm; if(!WORLD_BUILD)b.pa=1; /* 12-18 QC #2: history says '건립 발표(인허가)' now and '착공' on the permit end day */ } b.done=st+F.days[lv+1]; S.bld[k]=b; return b; }
/* 공사 중 훈련 효율 저하: 인허가가 끝나 실제 공사가 시작된 시설만(효과 단계에서 뺀다) */
const FAC_DIS=.4;
function facDis(S,k){ const b=S&&S.bld&&S.bld[k]; return b&&!(b.pm>G.day)?FAC_DIS:0; }

/* --- 모기업 투자 승인(우리·AI 같은 식) --- */
const CAPEX_CD=120;
function capexLastFin(tid){ const H=G.history||[], h=H[H.length-1]; return h&&h.fins&&h.fins[tid]; }
function capexOddsT(tid,c){ const t=team(tid); if(!t||t.indie)return 0; const me=tid===G.user&&!G.unemp;
  const bond=(me?G.personal:team(tid).gm?.personal)?.contacts?.['own:'+tid]?.bond??30;
  const f=capexLastFin(tid), deficit=f&&f.net<0?.12:0, debt=(t.cash||0)<0?.1:0;
  let p=.38+((t.trust??55)-50)/55+(bond-30)/120+({win:.12,pr:.05,profit:-.15}[t.owner]||0)-(austOn(t)?.strict?.15:0)-c/30000-deficit-debt+cwRapMod(tid);
  if(t.capexY===sponSeason())p-=.25; /* 한 시즌 두 번째 모기업 투자는 어렵다 */
  return clamp(p,.05,.9); }
function capexWait(tid){ const t=team(tid), d=t&&t.capexD; return d!=null&&G.day-d<CAPEX_CD?d+CAPEX_CD:0; }

/* --- 명명권 후원·지자체 보조 --- */
const FAC_SPON={share:.5,yrs:3,k:['indoor','weight','lab','fut'],rk:4,occ:.8,back:.8}; /* 공략 방지: 4위 안 그리고 관중 80%를 지켜야 하고, 후원금은 세 시즌에 나눠 받으며, 어기면 받은 돈의 80%를 돌려준다(예전 6위 또는 75%, 한 번에, 30%) */
const facOwnPart=(route,c)=>route==='spon'?c-Math.round(c*FAC_SPON.share/FAC_SPON.yrs):Math.round(c*(1-FAC_CITY.share)); /* 착공 때 구단이 먼저 내는 몫 */
const FAC_CITY={share:.4,yrs:4,k:['fut','dorm','indoor'],prog:.03,up:.1};
const facSponCo=()=>{ const L=Object.values(SPON_CO).flat(); return L.length?L:['한빛']; }; /* 명명권 기업 이름은 스폰서 기업 목록에서 */
function facLastRank(tid){ const o=G.last&&G.last.order; if(!o)return 5.5; const i=o.findIndex(x=>(x.tid??x)===tid); return i<0?5.5:lastEq(tid,i+1); } /* two leagues: league place on the 10-club scale (plan stage 2) */
function facSponOdds(tid){ const t=team(tid), fan=prOf(tid)?prOf(tid).fan:55; return clamp(.2+((t.pop||1)-1)*.9+(5.5-facLastRank(tid))*.05+(fan-55)/200,.05,.7); }
function facCityOdds(tid){ const t=team(tid); return clamp(.15+(cityRel(tid)-50)/80+((t.pop||1)-1)*.3,.05,.75); }
function facRouteWait(tid,r){ const t=team(tid); if(t&&r==='city')c476CityAsk(t); const d=t&&t.facAsk&&t.facAsk[r]; return d!=null&&G.day-d<CAPEX_CD?d+CAPEX_CD:0; }
/* 고를 수 있는 길과 막힌 까닭: 화면 버튼과 AI 결정이 함께 쓴다 */
function facRouteInfo(tid,k){ const t=team(tid), S=facSt(tid), lv=(S.it[k]||0), c=FACI[k].c[lv+1]; const R0={};
  R0.cash={ok:spendable(tid)>=c,why:spendable(tid)>=c?'':`시설 공사 가용 자금이 공사비 ${money(c)}보다 적습니다.`};
  R0.cap=t.indie?{ok:false,why:'모기업이 없습니다.'}:capexWait(tid)?{ok:false,why:`${dmd(capexWait(tid))}부터 다시 요청할 수 있습니다.`}:{ok:true,p:capexOddsT(tid,c)};
  R0.spon=!FAC_SPON.k.includes(k)?{ok:false,why:'명명권을 붙일 시설이 아닙니다.'}:t.facSpon?{ok:false,why:'이미 명명권 계약이 있습니다.'}:facRouteWait(tid,'spon')?{ok:false,why:`${dmd(facRouteWait(tid,'spon'))}부터 다시 찾을 수 있습니다.`}:spendable(tid)<facOwnPart('spon',c)?{ok:false,why:'구단 부담분이 부족합니다.'}:{ok:true,p:facSponOdds(tid)};
  R0.city=!FAC_CITY.k.includes(k)?{ok:false,why:'지역과 함께 쓸 시설이 아닙니다.'}:(t.cityOb||[]).length>=2?{ok:false,why:'지자체와 맺은 약속이 이미 많습니다.'}:facRouteWait(tid,'city')?{ok:false,why:`${dmd(facRouteWait(tid,'city'))}부터 다시 협의할 수 있습니다.`}:spendable(tid)<facOwnPart('city',c)?{ok:false,why:'구단 부담분이 부족합니다.'}:{ok:true,p:facCityOdds(tid)};
  return R0; }
/* 확률을 말로만 */
const oddsWord=p=>p>=.65?'높음':p>=.4?'보통':p>=.2?'낮음':'매우 낮음';

/* --- 착공·완공 이야기 --- */
const FAC_STORY={indoor:'비 오는 날과 한겨울에도 공 소리가 끊이지 않게 됩니다.',weight:'선수들의 몸을 숫자로 관리하는 시대가 열립니다.',rehab:'다친 선수가 더 빨리, 더 안전하게 돌아올 길이 생깁니다.',
  lab:'투구와 스윙을 눈이 아니라 데이터로 고치게 됩니다.',fut:'2군 선수들이 더 좋은 그라운드에서 내일을 준비합니다.',dorm:'어린 선수들이 먹고 자는 일부터 프로답게 바뀝니다.'};
Object.assign(FAC_STORY,{ana:'투구 회전과 타구 속도, 선수 움직임까지 숫자로 읽게 됩니다.',locker:'선수들이 쉬고 모이는 자리가 달라집니다.',pen:'비가 와도 구원 투수가 몸을 풀 곳이 생깁니다.'});
function facSrcTxt(src){ return src==='cap'?'모기업 투자':src==='spon'?'명명권 후원':src==='city'?'지자체 보조':'구단 현금'; }
function facStartNews(tid,k,b){ const t=team(tid), F=FACI[k], nm=FAC_NEWS[k][b.lv]||F.lv[b.lv];
  const pm=b.pm>G.day?` 시 인허가를 거쳐 ${dmd(b.pm)}쯤 첫 삽을 뜹니다.`:'';
  if(tid===G.user&&!G.unemp){ news('구단',`${tfull(t)}, ${nm} ${b.pm>G.day?'건립 발표':'착공'}`,`${FAC_STORY[k]||''}${b.sponN?` ${b.sponN}이(가) 이름을 걸고 공사비를 보탭니다.`:''}${b.src==='city'?` ${t.city}시가 공사비 일부를 보태고, 구단은 지역 야구 교실을 열기로 했습니다.`:''}${pm} 공사 기간에는 그 시설 훈련이 조금 불편해집니다.`,b.lv>=4?2:1); }
  else if(b.lv>=4||b.c>=4000)wire('시설',`${tfull(t)}, ${nm} ${b.pm>G.day?'건립 발표':'착공'}(${facSrcTxt(b.src)})`,{tid}); }
function facDoneNews(tid,k,b){ const t=team(tid), nm=FAC_NEWS[k][b.lv]||FACI[k].lv[b.lv]; if(tid===G.user&&!G.unemp){ if(b.lv>=3)news('구단',`${nm} 개관식`,`${tfull(t)}의 ${b.sponN?b.sponN+' ':''}${nm}이(가) 문을 열었습니다. ${FAC_STORY[k]||''}`,b.lv>=5?2:1); } }

/* --- 우리 구단 재원 경로(명명권·지자체) --- */
function facFund(k,route){ if(G.unemp)return '맡은 구단이 없습니다.'; facInit(); const tid=G.user, t=team(tid); const e=facCanStart(tid,k); if(e)return e;
  const I=facRouteInfo(tid,k)[route]; if(!I)return '없는 방법입니다.'; if(!I.ok)return I.why; const lv=G.fac.it[k]||0, c=FACI[k].c[lv+1];
  if(!ownerCapitalOK(tid,facOwnPart(route,c)))return OWNER_CAPITAL_SHORT; (t.facAsk=t.facAsk||{})[route]=G.day;
  if(R()>=I.p)return route==='spon'?'명명권을 살 기업을 찾지 못했습니다. 성적이나 관중이 오르면 관심이 생깁니다.':`${t.city}시가 올해는 예산을 잡기 어렵다고 합니다. 지역 관계가 좋아지면 잘 됩니다.`;
  return facFundGo(tid,k,route,c); }
function facFundGo(tid,k,route,c){ const t=team(tid), me=tid===G.user&&!G.unemp, share=route==='spon'?FAC_SPON.share:FAC_CITY.share, help=Math.round(c*share), own=facOwnPart(route,c), up=c-own; /* 명명권은 첫해 몫(up)만 먼저 받는다 */
  if(!ownerCapitalOK(tid,own,!me))return OWNER_CAPITAL_SHORT;
  ledgerPay(tid,'facB',own,{me});
  const o={src:route,help}; if(route==='spon'){ { const L=facSponCo(); o.sponN=L[Math.floor(facU('spn'+G.year,tid+k)*L.length)]; } t.facSpon={k,n:o.sponN,y0:sponSeason(),y1:sponSeason()+FAC_SPON.yrs-1,help,paid:up,miss:0}; }
  else (t.cityOb=t.cityOb||[]).push({k,city:t.city,y0:sponSeason(),d:G.day,y1:sponSeason()+FAC_CITY.yrs-1,prog:Math.round(c*FAC_CITY.prog),help,miss:0});
  const S=facSt(tid), b=facStartBuild(tid,k,o); S.inv=(S.inv||0)+c; (S.hist=S.hist||[]).push({y:G.year,d:G.day,k,lv:b.lv,c,src:route}); if(S.hist.length>40)S.hist.shift();
  clubFacilityHistory('fac',tid,FACI[k].l,'착공',{...b,src:`${facSrcTxt(route)} ${money(help)} · 구단 ${money(own)}`}); facStartNews(tid,k,b);
  if(me){ addLog(`${FACI[k].l} ${FACI[k].lv[b.lv]} 공사: ${facSrcTxt(route)}로 공사비 일부를 덜었습니다(구단 부담 ${money(own)}).`);
    mail(route==='spon'?'마케팅팀':'운영팀',route==='spon'?`명명권 계약: ${o.sponN}`:`지자체 보조 합의: ${FACI[k].l}`,route==='spon'?`${o.sponN}이(가) ${FACI[k].l}에 이름을 걸고 공사비 절반을 ${FAC_SPON.yrs}시즌에 나눠 냅니다. 대신 그동안 상위권 성적과 꽉 찬 관중을 함께 지켜야 하고, 못 지키면 후원을 거두고 받은 돈 대부분을 돌려받으려 합니다.`:`${t.city}시가 공사비 일부를 냅니다. 대신 ${FAC_CITY.yrs}시즌 동안 해마다 지역 야구 교실을 열고 지역 인력을 써야 합니다. 교실은 매년 결산 때 보유 현금으로 자동으로 열리며(연 ${money(Math.round(c*FAC_CITY.prog))}), 비용을 내고 보유 현금이 -20억 아래로 떨어지는 해에는 열지 못합니다. 두 해 못 열면 시가 보조금 대부분을 돌려받습니다.`,{kind:'시설'}); }
  return ''; }
/* 지자체 약속으로 늘어나는 연 운영비(지역 채용): 결산 증설분 유지비에 더한다 */
function facCityActive(o,y){ const end=Number.isFinite(o.y1)?o.y1:Infinity, start=Number.isFinite(o.y0)?o.y0:Number.isFinite(end)?end-FAC_CITY.yrs+1:-Infinity; return y>=start&&y<=end; }
function facCityEnd(t,o,city){ if(!(t.cityOb||[]).includes(o))return; t.cityOb=t.cityOb.filter(x=>x!==o); if((city||c476GrantCity(t,o))===t.city)cityRelAdd(t.id,3); }
function facCityUp(t,y){ y=y??fyNow(); return sum((t.cityOb||[]).filter(o=>facCityActive(o,y)).map(o=>{ const S=facSt(t.id), lv=S&&S.it?S.it[o.k]||0:0; return Math.round(FACI[o.k].up[lv]*FAC_CITY.up); })); }

/* 기존 후속 결산을 마친 연도만 연간 처리 표식으로 복구한다. 지급 근거가 없는 과거 금액은 추정하지 않는다. */
function facDealsMigrate(){ const y=G.ceco&&G.ceco.yr; if(!Number.isFinite(y))return 0; let n=0;
  for(const t of G.teams||[]){ const D=t.facSpon; if(D&&D.lastY==null&&y>=D.y0&&y<=D.y1){ D.lastY=y; n++; }
    for(const o of [...(t.cityOb||[])]){ if(y>=o.y1&&fyNow()>o.y1){ facCityEnd(t,o); n++; } else if(o.lastY==null&&facCityActive(o,y)){ o.lastY=y; n++; } } } return n; }
/* --- 해마다(결산 직후) 조건 점검: 명명권 성적·관중, 지자체 지역 교실 --- */
/* 12-18 QC #1: one decision path for the yearly check (order, conditions, amounts). Settlement calls facDealsYear(t). The finance outlook
   (19e finOutEvents) calls it in calc mode, sim={y,ok,cash}: it runs on copies of the sponsor deal and the city programmes and on the projected
   cash after the settlement, takes the sponsor condition as given (ok), changes nothing and returns the steps:
   {k:'spon',v} instalment received, {k:'sponBack',v,now} termination refund, {k:'hold',o,v} class held, {k:'miss',o,back} class not held,
   {k:'back',o,v,now} grant refund. now: leaves cash on the spot (independent club, AI); otherwise booked to the next settlement. */
function facDealsYear(t,sim){ const me=t.id===G.user&&!G.unemp, y=sim?sim.y:G.last&&G.last.y; if(y==null)return;
  const steps=[], T=sim?{id:t.id,indie:t.indie,city:t.city,cash:sim.cash,facSpon:t.facSpon?{...t.facSpon}:null,cityOb:(t.cityOb||[]).map(o=>({...o,_src:o}))}:t;
  const D=T.facSpon; if(D&&y>=D.y0&&!(D.lastY>=y)){ D.lastY=y; let ok;
    if(sim)ok=!!sim.ok; else { const A=G.sea&&G.sea.att&&G.sea.att[t.id], occ=A&&A.cap?A.sum/A.cap:.8, rk=facLastRank(t.id); ok=rk<=FAC_SPON.rk&&occ>=FAC_SPON.occ; }
    if(!ok)D.miss++; if(D.miss>=2){ const back=Math.round((D.paid??D.help)*FAC_SPON.back);
      if(sim){ const now=!me||!!t.indie; if(now)T.cash-=back; steps.push({k:'sponBack',v:back,now}); T.facSpon=null; }
      else { if(me&&t.indie)ledgerPay(t.id,'opsP',back,{me:true}); else ledger(t.id,'etc',back,{me}); /* 우리 구단은 결산 장부로(검수 11-14). 독립구단은 현금에서 바로 내고 이미 낸 지출로 남긴다(원장 검수 11-19 #3) */ t.facSpon=null; if(me){ prInit(); G.pr.fan=clamp(G.pr.fan-1,0,100); news('구단',`${D.n}, ${FACI[D.k].l} 명명권 조기 해지`,`성적과 관중이 약속에 못 미쳤다며 ${D.n}이(가) 후원을 거뒀습니다. 구단은 후원금 일부(${money(back)})를 돌려줍니다.`,-1); } else wire('구단',`${tfull(t)}, ${D.n} 명명권 해지`,{tid:t.id}); } }
    else { if(ok&&y>D.y0&&D.paid!=null&&D.paid<D.help){ const a=Math.min(D.help-D.paid,y>=D.y1&&!D.miss?D.help-D.paid:Math.round(D.help/FAC_SPON.yrs)); D.paid+=a; T.cash=(T.cash||0)+a; if(sim)steps.push({k:'spon',v:a}); else if(me)note('시설',`${D.n} 명명권 후원금 ${money(a)}이 들어왔습니다.`); } } /* 해마다 조건을 지켰을 때만 다음 몫 */
    if(!T.facSpon||sim){}
    else if(y>=D.y1){ t.facSpon=null; const lost=Math.max(0,D.help-(D.paid??D.help)), full=ok&&!D.miss&&!lost; /* 조건을 모두 지켜 후원금을 다 받았을 때만 '약속대로'·인기 상승. 못 지킨 해가 있으면 그해 몫은 못 받은 채 끝난다(검수 11-17 #175) */
      if(full)t.pop=clamp((t.pop||1)+.01,.7,1.45);
      if(me){ if(full)news('구단',`${D.n} 명명권 계약 만료`,`${D.n}과 함께한 ${FACI[D.k].l} 후원이 약속대로 끝났습니다. 다른 기업들도 구단을 다시 보고 있습니다.`,1);
        else news('구단',`${D.n} 명명권 계약 종료`,`${D.n}과의 ${FACI[D.k].l} 명명권 계약이 기간을 채우고 끝났습니다. ${ok?'마지막 해에는 조건을 지켰지만, ':'마지막 해에도 성적·관중 조건(${FAC_SPON.rk}위 안, 관중 ${Math.round(FAC_SPON.occ*100)}%)을 지키지 못해 '}조건을 못 지킨 해의 후원금${lost?` ${money(lost)}`:''}은 받지 못했습니다. 후원사와는 아쉽게 헤어졌습니다.`,0); } }
    else if(me&&!ok)mail('마케팅팀',`${D.n}: "이대로면 곤란합니다"`,`명명권 후원사가 올해 성적과 관중에 실망했습니다. 한 번 더 기대에 못 미치면 후원을 거두고 일부를 돌려받으려 합니다.`,{kind:'시설'}); }
  const L=T.cityOb||[]; for(const o of [...L]){ const city=c476GrantCity(t,sim?o._src:o), here=city===t.city; if(y>o.y1){ if(!sim)facCityEnd(t,o,city); continue; } if(!facCityActive(o,y)||o.lastY>=y)continue; o.lastY=y; try{
    if((T.cash||0)-o.prog<-2000){ o.miss++; if(here&&!sim)cityRelAdd(t.id,-8); if(o.miss>=2&&o.help){ const back=Math.round(o.help*FAC_SPON.back);
        if(sim){ const now=!me||!!t.indie; if(now)T.cash-=back; steps.push({k:'back',o:o._src,v:back,now}); continue; }
        if(me&&t.indie)ledgerPay(t.id,'opsP',back,{me:true}); else ledger(t.id,'etc',back,{me}); /* 명명권 회수와 같은 결산 장부로(예전엔 우리 구단도 현금에서 바로 빠져 결산·예산에 안 보였다, AI 규칙 동등 11-19) */ t.cityOb=(t.cityOb||[]).filter(x=>x!==o); if(me)mail('운영팀',`${city}시, 시설 보조금 회수`,`약속한 지역 야구 교실을 두 해 열지 못해 ${city}시가 보조금 대부분(${money(back)})을 돌려받았습니다.`,{kind:'시설',imp:true}); continue; } /* 약속을 두 번 어기면 지급 지자체가 돌려받는다 */
      if(sim){ steps.push({k:'miss',o:o._src,back:o.help?Math.round(o.help*FAC_SPON.back):0}); continue; }
      if(me)mail('운영팀','지역 야구 교실을 열지 못했습니다',`돈이 모자라 ${city}시와 약속한 지역 야구 교실을 올해 열지 못했습니다. 시와의 관계가 나빠졌습니다. 교실은 결산 때 보유 현금으로 자동으로 열립니다(비용 ${money(o.prog)}). 비용을 내고도 보유 현금이 -20억 이상 남아야 열 수 있습니다. 한 번 더 못 열면 시가 보조금 대부분(${money(Math.round(o.help*FAC_SPON.back))})을 돌려받습니다. 약속 기간: ${o.y1}시즌까지.`,{kind:'시설'}); continue; }
    if(sim){ T.cash-=o.prog; steps.push({k:'hold',o:o._src,v:o.prog}); continue; } /* the outlook keeps the old full-fee estimate; a parent club short of cash books the unpaid part to the next settlement (spendPay) */
    ledgerPay(t.id,'opsP',o.prog,{me}); /* 현금에서 낸 몫은 이미 낸 지출: 결산 때 낼 시설 유지비(fac)에 적으면 결산·이직 정산이 또 뺐다(원장 검수 11-19 #4) */ if(here)cityRelAdd(t.id,2); } finally{ if(y>=o.y1&&!sim)facCityEnd(t,o,city); } }
  if(sim)return steps; }

/* ===== AI 구단 구단주(모기업): 신뢰·우승 포상·운영비 절감·단장 경질 압박 =====
   우리 구단의 결산 평가를 줄인 식: 계획에 맞는 기대 순위 대비 성적, 수지, 모기업 지원을 얼마나 썼는지. 신뢰는 지원 한도(supportCap)·모기업 투자 승인에 그대로 쓰인다 */
const AI_OWN_EXP={win:3,next:5,star:5,build:8,tight:8};
function aiOwnerFire(t,y,legacyTrust=null,prior=null){
  const g=gmOf(t.id);
  if(!g||g.interim)return;
  const rankRule=t.ownerPlan?.v===2&&t.ownerPlan.y===y;
  const grace=expYr(t.id,y)&&!expFinDisaster(t.id);
  const legacyEligible=legacyTrust!=null&&legacyTrust<22&&G.year-(g.since??G.year)>=2&&!expYr(t.id);
  if(rankRule?(t.trust>=ownerFireFloor(t,y)||grace):!legacyEligible)return;
  t.trust=45;
  const replace=()=>gmReplace(t,g,{chron:`${g.name} 단장 경질 · 구단주 신뢰 하락`,why:'구단주의 신뢰를 잃었다는 평가입니다'});
  // A dismissal caused solely by this year's cap penalty uses a side stream.
  const newlyEligible=prior&&(prior.legacy>=22||rankRule&&prior.value>=ownerFireFloor(t,y));
  if(rankRule&&!legacyEligible||newlyEligible)withRng(rngHash('owner-rating-fire',y,t.id),replace);
  else replace();
}
function aiOwnerYear(h){ const ord=h.order||[]; const EI=ecoIdx(h.y);
  for(const t of G.teams){ if(t.id===ME()||t.id===G.last?.tid&&t.ownerResult?.y===h.y)continue; if(t.indie){ const rank=G.year===h.y?rankOf(t.id):ord.findIndex(o=>(o.tid??o)===t.id)+1, e=ownerSeasonSettle(t,h.y,rank||null,h.fins?.[t.id],h.fanSeason?.[t.id]); if(e)t.trust=clamp((t.trust??55)+(e.v===2?ownerSeasonDelta(e,e.delta,ownerTitleSeason(e,t.id,h.champ)):e.delta),0,100); if(h.champ===t.id&&aiRecruitOn(t.id))champGiftAi(t,h.y,financeHistoryOwner(t.id,h)); if(e?.v===2)aiOwnerFire(t,h.y); continue; } const f=h.fins&&h.fins[t.id]; const i=ord.findIndex(o=>(o.tid??o)===t.id), rk=i<0?5.5:i+1, rkE=seasonEq(h,t.id,rk); /* two leagues: expectations (AI_OWN_EXP) are on the 10-club scale (plan stage 2) */
    const basis=financeHistoryOwner(t.id,h),owner=basis.owner,exp=AI_OWN_EXP[basis.plan||planOf(t)]||5, w=owner==='win'?1.3:owner==='profit'?.7:1; let d=clamp((exp-rkE)*1.1*w,-6,6);
    if(h.champ===t.id)d+=5; else if(h.runner===t.id)d+=2;
    if(f){ d+=clamp((f.net+(f.back||0)-(f.capital||0))/2500,-3,3)*(owner==='profit'?1.5:1); if(f.supCap)d-=(f.support/f.supCap-.5)*3; }
    if((t.cash||0)<0)d-=3;
    if(f&&f.debt)d+=loanTrustPen(f.debt,f.ownRev||0); /* heavy loan debt, same rule as our settlement (19b) */
    try{ d+=opPromSettle(t.id,h.y,rk,h); }catch(e){} /* 다시 설득하며 한 성적 약속(우리와 같은 +2/-8, 94_owner_push) */
    const evaluation=ownerSeasonSettle(t,h.y,G.year===h.y&&t.ownerPlan?.y===h.y?rankOf(t.id):rk,f,h.fanSeason?.[t.id]); if(evaluation)d+=evaluation.delta;
    const old=t.trust??55;
    const score=delta=>{
      if(!WORLD_BUILD&&delta>0)delta*=trustResDim(old);
      const next=Math.round(old+delta+(55-old)*.1);
      const legacy=clamp(evaluation?old+ownerGoalTrust(next-old):next,5,95);
      return {legacy,value:evaluation?.v===2?clamp(old+ownerSeasonDelta(evaluation,next-old,ownerTitleSeason(evaluation,t.id,h.champ)),0,100):legacy};
    };
    const prior=f?.capPen?score(d):null, result=score(d+(f?.capPen||0));
    t.trust=result.value;
    /* 우승 포상: 우리 구단과 같은 champGiftPlan(owner 12-03). 새 게임 세계 생성 중에는 예전 규칙 그대로 */
    if(h.champ===t.id){ if(WORLD_BUILD){ if(owner==='win'||owner==='pr'){ const g=Math.round(2000*EI); t.cash+=g; wire('구단',`${tfull(t)} 구단주, ${h.y}시즌 우승 포상으로 FA 영입 자금 ${money(g)} 지원`,{tid:t.id}); } } else champGiftAi(t,h.y,basis); }
    /* 적자가 나고 지원을 많이 쓴 구단에 신뢰가 낮으면 운영비 절감 지시(다음 시즌 지원 한도 축소) */
    if(f&&f.net<0&&f.supCap&&f.support>=f.supCap*.8&&t.trust<45){ const amt=Math.round(800*EI/10)*10; t.ownCut={y:sponSeason(),amt}; wire('구단',`${tfull(t)} 모기업, 운영비 절감 지시`,{tid:t.id}); }
    aiOwnerFire(t,h.y,result.legacy,prior);
  }
}

/* ===== AI 구단 지출 정책: 상대 게임이라 돈을 쌓아 두지 않고 계획에 맞게 쓴다 =====
   겨울(11월 20일)과 여름(7월 1일)에 남는 돈(현금 - 완충액)을 계획별 비율로 나눠 시설·구장·스태프·팬 행사에 쓴다. 비용과 규칙은 우리 구단과 같다 */
const AI_SPEND={win:{fac:.45,stad:.15,st:.3,fan:.1},next:{fac:.5,stad:.2,st:.2,fan:.1},build:{fac:.7,stad:.05,st:.25,fan:0},star:{fac:.3,stad:.4,st:.1,fan:.2},tight:{fac:0,stad:0,st:0,fan:0}};
const AI_STAD_PREF={win:['turf','seat','vis'],next:['seat','fnb','turf'],build:['fnb','seat'],star:['seat','vis','fnb','prem'],tight:[]};
function aiBuffer(t){ const EI=ecoIdx(sponSeason()); return Math.round((1500+(t.owner==='profit'?1500:0)+(t.owner==='win'?-500:0))*EI)+(t.indie?2000+newStadDue(t.id):0)+champFundReserve(t.id); }
/* Stadium ROI (owner 11-24: other clubs must invest like a strong GM). Next-season net stadium income (stadProj: tickets+F&B+premium+ads-upkeep) with one item one level up,
   against the same cost table. Upgrades that pay back within 6 seasons come first (cheapest payback first), then the plan's wish list. Read-only forecast, no randomness */
function stadAiRoi(tid,k){ const S=stadOf(tid), lv=S.lv[k]; if(lv>=STAD_MAX||(S.build||[]).some(b=>b.k===k))return null; const net=P=>P.ticket+P.fnb+P.prem+P.ad-P.up, keep=S.lv; let a,b;
  try{ a=net(stadProj(tid,true)); S.lv={...keep,[k]:lv+1}; b=net(stadProj(tid,true)); } finally{ S.lv=keep; } const c=STAD_COST[lv+1], g=b-a; return {k,c,g,pb:g>0?c/g:Infinity}; }
function stadAiOrder(t,pl){ if(pl==='tight')return {L:[],n:0}; const R0=[]; for(const x of STAD_ITEMS){ try{ const r=stadAiRoi(t.id,x.k); if(r&&r.pb<=6)R0.push(r); }catch(e){} }
  R0.sort((a,b)=>a.pb-b.pb||a.c-b.c); const L=R0.map(r=>r.k), n=L.length; for(const k of AI_STAD_PREF[pl]||[])if(!L.includes(k))L.push(k); return {L,n,hi:R0.filter(r=>r.pb<=4).slice(0,2)}; }
/* Upgrades that pay back within 4 seasons are worth dipping into part of the reserve (keeps 60% of it), as a careful GM would. City cost sharing first, same as below */
function aiStadHi(t,pl,buf){ const St=stadOf(t.id), lo=Math.round(buf*.6); let paid=0; for(const r of stadAiOrder(t,pl).hi){ if((St.build||[]).some(b=>b.k===r.k))continue;
    let pay=t.cash-Math.round(r.c/2)>=lo?stadCityAI(t,r.k,r.c):null; if(pay==null){ if(t.cash-r.c<lo)continue; pay=r.c; } if(stadStartAI(t,r.k,r.c,pay))paid+=pay; } return paid; }
function aiSpend(t,winter){ if(t.id===ME())return null; const pl=planOf(t)||'next', W=AI_SPEND[pl]||AI_SPEND.next; const buf=WORLD_BUILD?aiBuffer(t):aiDevReserve(t)+aiDevHold(t); let ex=(t.cash||0)-buf-(WORLD_BUILD?stadXpHold(t.id):0)-loanHold(t.id); /* loan principal due next settlement stays (19b) */ /* 시와 협의 중인 관중석 증설 구단 부담분은 남겨 둔다(37b) */
  let ops=null; if(winter){ try{ ops=aiOpsPlan(t,ex,W); ex-=ops.cash; }catch(e){} } /* 겨울: 사람 단장이 쓰는 운영 수단(부상 방지·병원·육성 방침·아카데미·응원단·버스)부터 같은 값으로 정한다(99_ai_parity) */
  const hiPay=winter&&!(WORLD_BUILD>0)&&pl!=='tight'&&stadWindow()?aiStadHi(t,pl,buf):0; ex-=hiPay;
  if(ex<800||pl==='tight')return null;
  if(!winter)ex*=.5; /* 시즌 중에는 절반만 */ const L={y:G.year,w:winter?1:0,ex:Math.round(ex),fac:0,stad:0,st:0,fan:0,ops:ops?Math.round(ops.cash):0};
  /* 시설: 계획 비중만큼, 많아야 두 건 */ const S=t.id===G.user?facSt(t.id):aiFacInit(t); /* 야인 기간 전 구단 시설은 G.fac에 있다(66_fac_ai): 따로 t.fi를 만들면 공사가 성장에 안 쓰이고 불러올 때 지워졌다(안정화 점검) */ let fb=ex*W.fac; for(let i=0;i<2&&fb>300;i++){ const c0=t.cash; const k=aiFacPlan(t,S,!winter,{force:true,budget:fb,reserve:buf}); if(!k)break; const used=Math.max(0,c0-t.cash); L.fac+=used||(S.bld[k]?S.bld[k].c-(S.bld[k].help||0):0); /* 계획 목록 밖 시설(보수 등)이면 쓴 돈만(숨은 오류 'reading c', 11-15 장기 시뮬) */ fb-=Math.max(used,300); }
  /* 구장: 겨울에만, 계획에 맞는 항목 */ if(winter&&stadWindow()){ const St=stadOf(t.id), O=WORLD_BUILD>0?null:stadAiOrder(t,pl); let sb=ex*Math.max(W.stad,O&&O.n?.4:0); L.stad+=hiPay; for(const k of O?O.L:AI_STAD_PREF[pl]||[]){ const lv=St.lv[k]; if(lv>=STAD_MAX||(St.build||[]).some(b=>b.k===k))continue; const c=STAD_COST[lv+1], half=Math.round(c/2); if(half>sb*2||t.cash-half<buf)continue; /* 몫의 두 배까지는 한 건(먼저 구단 부담분 기준) */ let pay=stadCityAI(t,k,c); /* 우리처럼 지자체 분담부터 협의(55_capex, AI 규칙 동등 11-19) */ if(pay==null){ if(c>sb*2||t.cash-c<buf)continue; pay=c; } if(stadStartAI(t,k,c,pay)){ sb-=pay; L.stad+=pay; } } }
  /* 스태프: 다음 시즌 스카우트·분석원 인건비 여유(stAiPlan이 읽는다). 겨울에 다시 정한다 */ if(winter){ t.stBoost=Math.round(clamp(ex*W.st/2,0,800)); L.st=t.stBoost; }
  /* 팬 행사·지역 공헌: 인기 조금, 지역 관계 조금 */ const fb2=Math.round(Math.min(ex*W.fan-(ops?ops.fanY:0),1500)); /* 응원단 운영비로 쓴 만큼 뺀다 */ if(fb2>=200){ t.cash-=fb2; t.pop=clamp((t.pop||1)+fb2/60000,.7,1.45); cityRelAdd(t.id,fb2/500); L.fan=fb2; }
  (t.spendLog=t.spendLog||[]).push(L); if(t.spendLog.length>12)t.spendLog.shift(); return L; }

/* ===== 12-18 AI cash use before the settlement sweep (owner 12-18) =====
   The reserve sweep rule stays. A user learns from the finance mail to spend cash above the reserve cap before the settlement;
   AI clubs use the same options about 60 and 30 days before it, through the same paths: facility builds (aiFacPlan: same cost table,
   facCanStart conditions, two sites / one big site), next season's marketing in the pre-season (same 500~6000 range in 100 steps)
   and a lighter cash weight in trades while under the cap (teamCtx). Priorities follow the club plan; low-spending clubs let part be swept.
   Off while the world is built; no main R(): facility picks use facU hashes, the rest is deterministic */
const AI_CU={days:[60,30],min:300,refAge:6,share:{win:.75,next:.6,build:.8,star:.6,tight:.25},mkt:{min:500,max:6000,step:100,base:2000}};
/* Projected sweep at the coming settlement from current cash and last season's operating result (same financeCashReturns formula) */
function aiCashOutlook(t){ const z={sweep:0,ex:0,lim:0,net:0}; if(!t||t.indie||aiWB()||t.id===ME())return z;
  const y=G.last&&G.last.y>=G.year?G.year+1:G.year, f=capexLastFin(t.id), ear=champFundEarmark(t.id), cash=(t.cash||0)-loanHold(t.id)-stadXpHold(t.id)-(typeof faCompReserve==='function'?faCompReserve(t.id):0); /* loan principal leaves cash before the sweep; a promised stadium share and FA compensation are spent */
  let net=0; const rec=finRecurringIncome(f); if(rec!=null){ const lp=(f.exp||[]).find(x=>x[0]==='국내 선수 연봉'), once=x=>/^(FA·다년 계약금|계약 옵션 지급)/.test(x[0]), gap=sum((f.exp||[]).filter(x=>!once(x)).map(x=>x[1]))-(f.back||0)-rec+(lp?payYear(t.id,y)-lp[1]:0)+(t.faBDue||0)+(t.optDue||0); /* last season's recurring receipts against its running costs (no postseason, bonus or posting money; last year's FA bonuses and options out), with this season's domestic payroll (as aiTradeParts) and the FA bonuses and options this settlement pays */ if(gap>0){ const self=finSelfCover(gap,cash,ear); net=Math.min(gap-self,supportCap(t))-gap; } else net=Math.round(-gap*.5); } /* a surplus is counted at half: attendance, sales and payroll move during the season */
  const R0=financeCashReturns(t.id,y,cash,net,{ear,owner:financeSeasonOwner(t.id,y).owner}), lim=financeReserveLimit(t.id,y,ear+(R0.postEar||0)).total;
  const after=cash+net-R0.back; return {sweep:R0.sweep,ex:Math.max(0,Math.round(after-lim)),lim,net:Math.round(net)}; }
function aiCashShare(t){ const pl=planOf(t)||'next', tr=gmTrait(t.id); let s=AI_CU.share[pl]??.6; if(tr==='miser')s*=.6; if(t.owner==='profit')s*=.8; else if(t.owner==='win')s*=1.1; if(pl!=='tight'&&typeof aiWinLv==='function'&&aiWinLv(t))s+=.05; return clamp(s,.1,.9); }
function aiCashUse(t,stage){ if(!t||aiWB()||t.id===ME()||t.indie)return null; return withRng(rngHash('aiCashUse',t.id,G.day,stage),()=>aiCashUse0(t,stage)); }
function aiCashUse0(t,stage){ const O=aiCashOutlook(t); if(O.sweep<AI_CU.min||O.ex<=0)return null;
  const share=aiCashShare(t), goal=Math.round(O.ex*Math.min(1,share*1.5)*(stage>=2?1:.6)); if(goal<AI_CU.min)return null; /* a build the club would make anyway is brought forward: up to the whole projected excess for a club that spends, about a third for a tight one */
  const S=facSt(t.id); if(!S||!S.it)return null; const res=aiBuffer(t)+stadXpHold(t.id); /* floor on spendable cash (aiFacPlan's measure: loan principal, FA bonuses and compensation already out); spending stays inside the projected excess, which counts the year's costs */ const L={y:G.year,d:G.day,stage,est:O.sweep,ex:O.ex,goal,share:Math.round(share*100)/100,fac:[],amt:0};
  let fb=goal; for(let i=0;i<2&&fb>=AI_CU.min;i++){ const c0=t.cash; const k=aiFacPlan(t,S,false,{force:true,cashOnly:true,strict:true,resFix:res,budget:fb,tag:'cu'+stage+'_'+i}); if(!k)break;
    const used=Math.max(0,Math.round(c0-t.cash)); if(!used)break; L.fac.push({k,lv:(S.it[k]||0)+1,c:used}); L.amt+=used; fb-=used; }
  /* then the user's refurbishment path for ageing facilities (facRefurbCost/facRefurbCommit: 25% of the level's cost, the age count restarts). Only age records that already exist: creating one here would move the main R() of facAgeYear */
  const box=t.fi, A=box&&box.age; if(fb>=AI_CU.min&&A&&box.it){ const ks=FACK.filter(k=>(box.it[k]||0)>=2&&!(box.bld||{})[k]&&A[k]&&A[k].lv===box.it[k]&&G.year-A[k].y>=AI_CU.refAge).sort((a,b)=>A[a].y-A[b].y||FACK.indexOf(a)-FACK.indexOf(b));
    for(const k of ks.slice(0,2)){ const c=facRefurbCost(k,t.id); if(c>fb||spendable(t.id)-c<res)continue; if(facRefurbCommit(t,{it:box.it,A,bld:box.bld||{}},k,c)){ L.fac.push({k,ref:1,lv:box.it[k],c}); L.amt+=c; fb-=c; } } }
  t.mktW={y:sponSeason(),ex:O.ex,share}; /* next pre-season's marketing plan reads it (aiMktPlan) */
  (t.aiCashUse=t.aiCashUse||[]).push(L); if(t.aiCashUse.length>8)t.aiCashUse.shift(); return L; }
/* Pre-season marketing (the user's window: period 'pre', 500~6000 in 100 steps). A club that faced a sweep spends part of that cash on next season's marketing; others go back toward the league default */
function aiMktPlan(t){ if(!t||aiWB()||t.id===ME()||t.indie||period()!=='pre')return null; const fy=sponSeason(), M=G.mktT||{}, cur=M[t.id]&&M[t.id].fy===fy?M[t.id]:null; if(cur)return cur.v; /* a setting already made for this season stays (an AI plan, or the one a departing GM left) */
  const W=t.mktW&&t.mktW.y>=fy-1?t.mktW:null, pl=planOf(t)||'next', O=aiCashOutlook(t), ex=Math.max(W?W.ex:0,O.ex);
  const k={star:.5,next:.35,win:.3,build:.2,tight:0}[pl]??.3, w=(t.owner==='pr'?1.2:t.owner==='profit'?.7:1)*(gmTrait(t.id)==='miser'?.5:1);
  const C=AI_CU.mkt, v=clamp(Math.round((C.base+Math.min(ex*k*w,C.max-C.base))/C.step)*C.step,C.min,C.max);
  if(v!==C.base)(G.mktT=M)[t.id]={fy,v,ai:1}; return v; } /* the league default needs no entry: settlement reads 2000 without one */
/* Trade cash weight: a club under the cap that faces a sweep values the cash that would be swept less (teamCtx.money) */
function aiSweepPress(t){ if(!t||WORLD_BUILD||t.indie||t.id===ME())return 0; const O=aiCashOutlook(t); return O.sweep>=AI_CU.min?clamp(O.sweep/Math.round(RES_CAP*ecoIdx(sponSeason())),0,1):0; }
/* ===== 매일(aiFacDaily 끝에서): 결산 직후 처리, 지출 시점 ===== */
function clubEconDaily(){ if(!G||!G.teams)return; const E=G.ceco=G.ceco||{}; const H=G.history||[], h=H[H.length-1];
  if(h&&h.y!=null&&E.yr!==h.y&&G.last&&G.last.y===h.y){ E.yr=h.y; try{ aiOwnerYear(h); }catch(e){} for(const t of G.teams)try{ facDealsYear(t); }catch(e){} for(const t of G.teams){ if(t.id!==ME())try{ aiPriceYear(t); }catch(e){} } }
  const o=dobj(G.day); const winter=o.m===11&&o.d===20, summer=o.m===7&&o.d===1;
  if(!WORLD_BUILD)aiDevDaily();
  if(winter||summer){ const k=G.year+(winter?'w':'s'); if(E.sp!==k){ E.sp=k; for(const t of G.teams){ if(t.id===ME())continue; try{ aiSpend(t,winter); }catch(e){} if(summer)try{ aiOwnerAsk(t,'mid'); }catch(e){} } } }
  /* FA 시장이 열린 날: 다른 구단 단장도 구단주에게 영입 자금을 요청한다(우리와 같은 승인 식·간격·신뢰 비용) */
  if(G.fa&&G.fa.open&&!G.fa.closed&&G.day>=G.fa.openDay&&E.oa!==sponSeason()){ E.oa=sponSeason(); for(const t of G.teams){ if(t.id===ME())continue; try{ aiOwnerAsk(t,'fa'); }catch(e){} try{ aiOwnerAsk(t,'keep'); }catch(e){} } } /* 12-18 keep after fa: only when the FA request did not use the gate */
  /* 매달 1일: 우리처럼 언제든 찾아갈 수 있다(같은 달력이 횟수를 막는다). 목적 있는 지원금은 그때 판정 */
  if(o.d===1&&E.om!==G.day){ E.om=G.day; const faOn=G.fa&&G.fa.open&&!G.fa.closed; for(const t of G.teams){ if(t.id===ME())continue; try{ aiGrantCheck(t); }catch(e){} try{ aiOwnerAsk(t,faOn?'fa':'mid'); }catch(e){} if(faOn)try{ aiOwnerAsk(t,'keep'); }catch(e){} } }
  if(!aiWB())for(const t of G.teams){ if(t.id===ME()&&!finDlg(t))continue; try{ aiOwnerBail(t,o.d===1); }catch(e){} }
  /* 12-18: cash use about 60 and 30 days before the settlement; marketing in the pre-season (AI_CU) */
  if(!aiWB()&&!(G.last&&G.last.y>=G.year)){ const left=finYearEnd()-G.day, st=left>0&&left<=AI_CU.days[1]?2:left>0&&left<=AI_CU.days[0]?1:0;
    if(st&&!(E.cuY===G.year&&E.cuS>=st)){ E.cuY=G.year; E.cuS=st; for(const t of G.teams){ if(t.id===ME())continue; try{ aiCashUse(t,st); }catch(e){} } } }
  if(!aiWB()&&period()==='pre'&&(o.d===1||o.d===15))for(const t of G.teams){ if(t.id===ME())continue; try{ aiMktPlan(t); }catch(e){} } }
/* Owner 11-24: parent companies back other clubs a little more generously than the rules a user must ask through ("slightly favourable" by request).
   Negative cash: the parent company clears it at once and adds 30% of the reserve. 1st of each month: tops up half of what is missing below half the reserve.
   In-season debt is cleared up to 6000 a year (bigger debts go to the settlement's debt relief); the cushion and monthly top-ups share a yearly cap of 4000 (economy index). Independent clubs have no parent company. Off during world building; no randomness */
function aiWB(){ return typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0; }
function aiOwnerBail(t,month){ if(!t||t.indie||(t.id===ME()&&!finDlg(t)))return 0; const EI=ecoIdx(sponSeason()), buf=aiBuffer(t), cash=t.cash||0, B=t.bail&&t.bail.y===G.year?t.bail:(t.bail={y:G.year,amt:0}), room=Math.max(0,Math.round(4000*EI)-B.amt), droom=Math.max(0,Math.round(6000*EI)-(B.debt||0));
  let amt=0, dpart=0; if(cash<0){ dpart=Math.min(-cash,droom); amt=dpart+(dpart>=-cash?Math.min(Math.round(buf*.3),room):0); } /* in-season debt is cleared up to its own yearly cap; anything bigger is left to the settlement's debt relief (부채 정리) */ else if(month&&cash<buf*.5)amt=Math.min(Math.round((buf*.5-cash)*.5),room); amt=Math.round(amt); if(amt<=0)return 0;
  ledger(t.id,'sup',amt,{inc:true,ho:'모기업 운영자금 지원',me:false}); /* me:false: a delegated user club gets the cash itself, booked on the settlement statement like an AI club */ B.debt=(B.debt||0)+dpart; B.amt+=amt-dpart; if(cash<0)try{ wire('구단',`${tfull(t)} 모기업, 운영자금 ${money(amt)} 긴급 지원`,{tid:t.id}); }catch(e){} return amt; }
