/* ===== 스폰서 계약 =====
   모기업 구단도 유니폼 소매·헬멧·외야 펜스·유니폼 등·공식 용품 자리는 외부 스폰서를 받는다(독립구단은 메인 스폰서까지).
   비시즌(11~1월)에 기업들이 제안을 보내고, 단장은 수락·조건 상향 요청·거절을 고른다.
   제안 금액은 시장 규모·인기·성적·팬 여론·언론 논조·스타 선수로 정한 '스폰서 가치'를 따른다.
   계약에는 연 금액, 기간, 가을야구·우승 보너스가 있고 일부는 이미지 조항(언론 논조가 나쁘면 감액)이 붙는다 */
/* 독립구단 재정(카페 11-11): 메인 스폰서 기준액과 투자사 배당(결산 뒤 현금이 기준을 넘으면 넘는 몫의 일부를 회수) */
var RES_CAP=6000, RES_RATE=.6; /* 모기업 구단 유보금 상한(백만원, 경제 지수 곱)·회수 비율 */
var INDIE_MAIN_B=6800, INDIE_DIV_T=4000, INDIE_DIV_R=.5; /* cafe 12-04 (고양 20th season: "흑자 400억인데 스프링캠프도 못 간다"): investor dividend rework, see indieDivCalc (19_budget). INDIE_DIV_T/R are the pre-12-04 rule, kept only for the world build */
var INDIE_RES_OPS=22000, INDIE_RES_K=.3, INDIE_RES_CAMP=1000, INDIE_DIV_RATE={win:.5,pr:.55,profit:.6}, INDIE_DIV_MAX=.7; /* 11-11: 90억·80억이면 고양 시즌 예산 여유가 10개 구단 중 1위(시작 39.5억)라 독립구단이 오히려 넉넉했다. 68억이면 보통 성적일 때 개막 여유가 모기업 구단 중간 수준, 성적이 좋아 쌓인 흑자는 40억 기준으로 투자사가 절반 회수 */
const SPON_SLOT={main:{l:'메인 스폰서(구단 명칭)',get b(){ return INDIE_MAIN_B; },indie:1},kit:{l:'공식 용품(유니폼 공급)',b:1400},sleeve:{l:'유니폼 소매 패치',b:1100},fence:{l:'외야 펜스 메인 보드',b:1000},helmet:{l:'헬멧',b:650},back:{l:'유니폼 등·바지',b:550}};
const SPON_IND={kit:['스포츠용품'],main:['금융','통신','건설','게임','유통'],sleeve:['금융','통신','자동차','제약','게임','식품'],fence:['주류','식품','편의점','보험','가전'],helmet:['보험','제약','식품','자동차'],back:['편의점','식품','게임','여행']};
const SPON_CO={스포츠용품:['스트라이드','에이스기어','배터박스','루키스포츠'],금융:['한결은행','미래로카드','새벽증권','든든캐피탈'],통신:['하나로텔레콤','오로라모바일'],건설:['대명건설','한빛이앤씨'],게임:['픽셀웍스','넥스타게임즈','라운드원'],유통:['모아마트','하루몰'],
  자동차:['한라모터스','세븐타이어'],제약:['참좋은제약','바른약품'],식품:['고소한식품','새참푸드','한입제과'],주류:['맑은맥주','청춘소주'],편의점:['24스테이','바로마트24'],보험:['든든생명','온누리화재'],가전:['빛가람전자'],여행:['떠나요투어']};
function sponInit(){ if(G.spon&&!G.spon.initPending)return G.spon; const S=G.spon=G.spon||{c:{},off:[],hist:[],nid:1}; delete S.initPending; const t=team(G.user);
  /* 시작 시 일부 자리는 이미 계약이 있다(지난 단장 때 맺은 계약) */
  for(const k of Object.keys(SPON_SLOT)){ const d=sponDef(k); if(d.indie&&!t.indie)continue; if(k==='main'||R()<.6){ const o=sponMake(k,{base:true}); o.yrs=k==='main'?3:ri(1,2); sponSign(o,true); const y=sponFirstTerms().y0; Object.assign(S.c[k],{y0:y,until:y+o.yrs-1,first:1}); delete S.c[k].bf; delete S.c[k].psNo; delete S.c[k].d0; } /* 전임 단장 때 맺은 계약: 부임일이 아니라 그 시즌 처음부터(검수 11-09zza) */ }
  try{ sponV2Inherit(S,G.user); }catch(e){} /* v2: the club's other slots keep the contracts its AI front office signed (no main RNG) */
  return S; }
/* 끝난 시즌의 AI 후원은 부임 뒤 새 계약으로 소급 재산정하지 않는다. 실제 인수 전 가치만 보관한다. */
function sponBeforeJoin(tid){ if(tid===ME()||!G.cal||G.day<G.cal.end||G.last&&G.last.y>=G.year||sponLeft(tid))return; const t=team(tid); if(!t)return; const EI=ecoIdx(G.year),v=sponVal(tid); let ai=0,main=0;
  let bk=null; if(sponV2On(G.year)){ if(t.indie)main+=INDIE_MAIN_B*EI; const B=sponAiBookFor(tid,G.year,false); bk={}; for(const k in (B&&B.c)||{}){ const q=sponAiSlotPay(B,tid,k,G.year,1,false,false,false); if(q){ ai+=q.base; bk[k]=JSON.parse(JSON.stringify(B.c[k])); } } } else for(const k in SPON_SLOT){const d=SPON_SLOT[k];if(d.indie){if(t.indie)main+=INDIE_MAIN_B*EI;}else ai+=d.b*EI*v*.85;}
  (G.sponT=G.sponT||{})[tid]={c:{},off:[],hist:[],nid:1,initPending:1,earned:Object.assign({y:G.year,ai,main},bk?{bk}:{})}; } /* 12-18 QC #1: bk keeps the AI contracts as signed; settlement pays them by their own terms (star clause, attendance bonus, own bonus rates) like an AI club */
function sponSeason(){ return G.last&&G.last.y>=G.year?G.year+1:G.year; } /* 결산이 끝났으면 다음 시즌 계약 */
/* 스폰서 가치: 1.0이 리그 평균 */
/* The original ten-team scale runs from +.135 to -.135. Keep those
   endpoints for an expanded league. A legacy financial summary may
   have no standings, in which case no rank is inferred. */
function sponRankValue(h,tid){
  const order=h?.order, i=Array.isArray(order)?order.findIndex(o=>o?.tid===tid):-1;
  if(i>=0&&h.ps?.seedsL){ const e=seasonEq(h,tid,null); if(e!=null)return (5.5-e)*.03; } /* two leagues: league place on the 10-club scale, same ±0.135 range (plan stage 2) */
  return i<0||order.length<2?0:(4.5-9*i/(order.length-1))*.03;
}
function sponVal(tid){ tid=tid??G.user; const t=team(tid); let v=.45+t.market*.3+clamp(t.pop,0,1.6)*.25;
  const h=G.history&&G.history.length?G.history[G.history.length-1]:null; if(h){ v+=sponRankValue(h,tid); if(h.champ===tid)v+=.12; }
  { const P=prOf(tid); if(P)v+=(P.fan-55)/250+(P.press-50)/400; } /* 떠난 구단도 그 구단 여론으로(검수 11-09zza) */
  try{ v+=Math.min(.25,teamStar(tid).v*.004); }catch(e){}
  return clamp(v,.55,1.9); }
function sponValParts(){ const t=team(G.user); const h=G.history&&G.history.length?G.history[G.history.length-1]:null; const rank=sponRankValue(h,G.user); let st=0; try{ st=Math.min(.25,teamStar(G.user).v*.004); }catch(e){}
  return [['시장 규모',t.market*.3-.3],['구단 인기',clamp(t.pop,0,1.6)*.25-.25],['지난 시즌 성적',rank+(h?.champ===G.user?.12:0)],['팬 여론',G.pr?(G.pr.fan-55)/250:0],['언론 논조',G.pr?(G.pr.press-50)/400:0],['스타 선수',st]]; }
function sponMake(slot,o){ o=o||{}; if(!SPON_SLOT[slot])return null; /* 12-14: retired 12-13 slots get no new offers */ const x=sponMake0(slot,o); const y=o.y??sponFirstTerms().y0;
  if(sponV2On(y)&&SPON2[slot])withRng(rngHash('spon','mk',o.tid??G.user,slot,G.day,x.id),()=>sponV2Fill(x,o.tid??G.user,Object.assign({},o,{S:o.S||G.spon,y}))); /* v2 terms; the main draws above stay as they were */
  return x; }
function sponMake0(slot,o){ o=o||{}; const S=o.S||G.spon; const ind=pick(SPON_IND[slot]); const co=pick(SPON_CO[ind]); const v=sponVal(o.tid);
  const style=o.base?'std':pick(['std','std','bonus','safe','long']); const yrs=style==='long'?3:style==='safe'?ri(1,2):ri(1,3);
  let amt=sponDef(slot).b*ecoIdx(o.y??sponFirstTerms().y0)*v*rnd(.85,1.15)*(style==='bonus'?.82:style==='safe'?1.06:style==='long'?.95:1)*(o.renew?1.05:1);
  const bon=style==='bonus'?[.35,.7]:style==='safe'?[0,.1]:[.12,.3];
  const x={id:S.nid++,slot,co,ind,amt:round5(amt),yrs,ps:round5(amt*rnd(bon[0],bon[0]+.1)),champ:round5(amt*rnd(bon[1]-.05,bon[1]+.15)),img:R()<(o.base?.2:.35),style,day:G.day,exp:G.day+21,cnt:0,renew:!!o.renew};
  return x; }
/* 지금 계약하면 첫해 조건(계약 화면 안내와 실제 계약이 같은 계산을 쓴다, 검수 11-08) */
function sponFirstTerms(){ let y0=sponSeason(); const inSea=y0===G.year&&G.cal&&G.day>G.cal.open; const over=inSea&&G.day>=G.cal.end; if(over)y0++; const first=over?1:inSea?clamp((G.cal.end-G.day)/(G.cal.end-G.cal.open),0,1):1; let psLock=false; try{ psLock=inSea&&!over&&psClinched(G.user); }catch(e){} return {y0,first,lateSign:inSea&&first<1,psLock}; }
function sponSign(o,silent){ const S=G.spon; let y0=sponSeason(); const inSea=y0===G.year&&G.cal&&G.day>G.cal.open; const over=inSea&&G.day>=G.cal.end; /* 정규시즌이 끝난 뒤 결산 전 계약: 올해 몫은 없고 계약 기간은 다음 시즌부터 센다 */
  if(over)y0++; /* 정규시즌 뒤 계약은 다음 시즌부터 시작하는 계약으로 적는다(1년 계약이 2개 연도로 기록되지 않게, 검수 11-06) */ const first=over?1:inSea?clamp((G.cal.end-G.day)/(G.cal.end-G.cal.open),0,1):1; /* 남은 기간 비율 그대로(하한 없음, 검수 11-07) */
  const lateSign=inSea&&first<1; let psLock=false; try{ psLock=inSea&&!over&&psClinched(G.user); }catch(e){} /* 정규시즌 뒤 계약은 다음 시즌부터라 올해 진출과 무관(검수 11-08) */ /* 이미 가을야구를 확정한 뒤 맺은 계약은 진출 보너스 없음(검수 11-07) */ /* 시즌 중 계약: 첫해 성과 보너스도 남은 기간 비율만(이미 확정된 가을야구는 보너스 없음, 검수 11-07) */
  S.c[o.slot]={co:o.co,ind:o.ind,amt:o.amt,ps:o.ps,champ:o.champ,img:o.img,y0,until:y0+o.yrs-1,first,id:o.id,d0:G.day,...(lateSign?{bf:first}:{}),...(psLock?{psNo:1}:{}),...sponV2Keep(o)};
  S.off=S.off.filter(x=>x.slot!==o.slot); for(const x of (S.pitch||[]))if(x.slot===o.slot&&!x.done)sponPitchEnd(S,x,o.co); /* 영업 중이던 자리에 계약하면 영업 종료 메일·환급(검수 11-17 #286) */ if(!silent){ addLog(`${o.co}(${o.ind})와(과) ${sponDef(o.slot).l} 계약: ${o.yrs}년, 연 ${money(o.amt)}.`); chron&&chron('spon',`${o.co} ${sponDef(o.slot).l} 계약 (${o.yrs}년 연 ${money(o.amt)})`);
    if(o.amt>=sponDef(o.slot).b*1.15)news('구단',`${tshort(G.user)}, ${o.co}와(과) ${sponDef(o.slot).l} 계약`,`${o.yrs}년 연 ${money(o.amt)} 규모입니다. 구단 가치가 올랐다는 평가가 나옵니다.`,1); } }
/* 단장이 떠난 구단의 계약서: 이직하면 G.sponT, 무직이면 G.spon이 떠난 구단 것(검수 11-08: 사임 뒤 결산에서 계약이 빠짐) */
function sponLeft(tid){ return (G.sponT&&G.sponT[tid])||(G.unemp&&G.unemp.from===tid&&G.spon)||null; }
/* 올해(진행 중이거나 다음) 시즌에 들어올 기본 금액 */
function sponIncome(y){ const S=G.spon; if(!S)return 0; y=y??sponSeason(); const r=sponPay(G.user,y,{S,est:true}); return r.base+r.ai+r.main; } /* 비율 칸이 없는 옛 계약도 1로(검수 11-08). 하드 모드 감액까지 넣은 실제 지급 예상(sponPay, 검수 11-17 #277) */
/* ===== 구단별 스폰서 지급 계산(검수 11-17 #277~#283) =====
   예산(budget)·마케팅팀 소식·시즌 결산이 모두 이 함수 하나로 금액을 낸다. 사용자 구단과 AI 구단이 같은 입력·같은 규칙을 쓴다.
   - 계약서: 단장이 지금 맡은 구단은 G.spon, 단장이 떠난 구단은 그 구단에 남은 계약서(sponLeft), 그 밖의 AI 구단은 계약서 없음.
   - 계약이 있는 자리는 계약대로(첫해 비율·해지 전 몫·해지 전에 이미 얻은 보너스).
   - 계약이 없는 자리는 AI 구단 기본 후원: 자리 기준액 × 경제 지수 × 구단 가치 × 0.85(독립구단 메인 스폰서는 독립구단 기준액 INDIE_MAIN_B × 경제 지수).
     기본 후원 자리마다 성과 보너스(가을야구 18%·우승 36%)를 다른 자리의 실제 계약과 관계없이 붙인다(#281).
     단장이 지금 맡은 구단의 빈자리는 단장이 직접 제안·영업으로 채우는 자리라 기본 후원이 없다.
   - 하드 모드 감액(지급액 -10%)은 사용자의 난이도라 단장이 지금 맡은 구단(ME())의 지급에만 붙는다. 단장이 떠난 구단에 남은 계약은 AI 구단 계약으로 보고 감액하지 않는다(#279).
   - 가을야구 진출 보너스는 진출이 확정된 뒤에만 센다(순위 결정전이 남은 자리는 아직 아님, #282).
   o: {S: 계약서(생략하면 sponBook), ps: 결산 때 포스트시즌 결과, settle: 결산 여부, champ: 전망용 우승 구단, est: 전망} */
function sponHardF(tid){ return tid===ME()&&HARD()?.9:tid===ME()&&SOFT()?1.05:1; } /* 쉬움: 우리 스폰서 +5% */
function sponBook(tid){ return tid===ME()?(G.spon||null):sponLeft(tid); }
function sponPSIn(tid,y,settle){ const P=settle?G.ps:(G.sea&&G.sea.y===y?G.ps:null); if(P&&P.lg2&&P.order&&P.order.length)return raceLock(tid)==='in'; /* two leagues: league seeds; a league tie game still pending is not in yet (plan stage 2) */ if(P&&P.seeds&&P.seeds.length){ const si=P.seeds.indexOf(tid); if(si<0)return false; const c=P.cur&&P.cur.round==='tb'?[P.tbPos,...(P.tbq||[]).map(q=>q[0])]:[]; return !c.some(k=>(si===k||si===k+1)&&k+1>=4); } /* 5위 결정전(4·5번 자리)이 남았으면 두 팀 모두 아직 진출 전. 1위 결정전 두 팀은 결과와 관계없이 진출(psSeedsNow와 같은 결정전 목록) */
  if(settle||y!==G.year)return false; try{ return psClinched(tid); }catch(e){ return false; } } /* 정규시즌 중에는 수학적 확정만 */
/* 계약 한 건의 실제 정수 지급액. 이력·장부·메일·화면은 같은 반올림 단위를 쓴다. */
function sponX(t){ return t&&Number.isFinite(t.sponX)?clamp(t.sponX,50,200)/100:1; } /* editor club money (owner 12-12); absent field = unchanged */
function sponPayF(tid){ return sponHardF(tid)*sponX(team(tid)); } /* 12-18 QC #4: settlement, mail lines, totals and history use one amount after the editor multiplier */
function sponBasePaid(tid,c,y,cut=false){ if(c.paidYear===y&&Number.isFinite(c.paidY))return c.paidY; const f=cut?(c.cutF||0):c.y0===y?(c.first??1):1; return Math.round(c.amt*clamp(f,0,1)*sponPayF(tid)); }
function sponBonusPaid(tid,c,y,kind){ if(kind==='cut'){if(c.paidBonusYear===y&&Number.isFinite(c.paidBonus))return c.paidBonus;const u=c.cut||{};return Math.round(((u.psE||0)+(u.chE||0)+(u.atE||0))*sponPayF(tid));}const bf=c.y0===y&&c.bf!=null?c.bf:1;return Math.round((c[kind]||0)*bf*sponPayF(tid)); } /* atE: attendance bonus already earned before a cancellation (12-18 QC #2) */
function sponPay(tid,y,o){ o=o||{}; const t=team(tid); const S=o.S!==undefined?o.S:sponBook(tid); const mine=tid===ME(); const EI=ecoIdx(y);
  const inPS=sponPSIn(tid,y,!!o.settle), champ=o.settle?(o.ps?o.ps.champ:null):(o.champ??null), won=champ!=null&&champ===tid;
  let base=0,bonus=0,ai=0,main=0,aiB=0; const L=[], live=new Map(), cut0=[];
  if(S&&S.earned&&S.earned.y===y){ const e=S.earned, sx=sponX(t); let eA=e.ai, eB=(e.ai+e.main)*((inPS?.18:0)+(won?.36:0));
    const bk=e.bk||(sponV2On(y)&&G.sponAI&&G.sponAI[tid]?(sponAiBookFor(tid,y,false)||{}).c:null); /* old saves: the predecessor's AI book is still stored (a club the GM runs is never rolled) */
    if(bk){ eA=0; eB=e.main*((inPS?.18:0)+(won?.36:0)); for(const k in bk){ const q=sponAiSlotPay({c:bk},tid,k,y,1,inPS,won,!!o.settle); if(q){ eA+=q.base; eB+=q.bon; } } }
    if(sx!==1)L.push('에디터 스폰서 수입 '+Math.round(sx*100)+'%');
    const r={base:0,bonus:0,ai:Math.round(eA*sx),main:Math.round(e.main*sx),aiBonus:Math.round(eB*sx),hard:false,inPS,L}; r.tot=r.ai+r.main+r.aiBonus; return r; } /* 12-18 QC #1: same terms as the club's AI contracts, whoever runs the club */
  if(S){ for(const k in (S.c||{})){ const c=S.c[k]; if(!(c.y0<=y&&c.until>=y))continue; const eff=c.y0===y?(c.first??1):1; live.set(k,clamp(eff,0,1)); base+=sponBasePaid(tid,c,y); if(!(eff>0))continue; /* 올해 효력이 없는 계약(시즌 뒤 계약)은 올해 성과 보너스도 없다 */
      const bf=c.y0===y&&c.bf!=null?c.bf:1; if(inPS&&c.ps&&!(c.psNo&&c.y0===y)){ const v=sponBonusPaid(tid,c,y,'ps'); bonus+=v; if(v)L.push(`${c.co} 가을야구 보너스 ${money(v)}${bf<1?' (계약 기간 비율)':''}`); } if(won&&c.champ){ const v=sponBonusPaid(tid,c,y,'champ'); bonus+=v; if(v)L.push(`${c.co} 우승 보너스 ${money(v)}${bf<1?' (계약 기간 비율)':''}`); }
      if(c.attB&&c.att&&(o.settle?sponAttNow(tid):o.earnedAtt)>=c.att){ const v=sponBonusPaid(tid,c,y,'attB'); bonus+=v; if(v)L.push(`${c.co} 관중 보너스 ${money(v)} (시즌 관중 ${sponAttGoal(c.att)} 이상)`); } }
    for(const c of (S.cutL||[]))if(c.until===y){ cut0.push(c); const v=sponBasePaid(tid,c,y,true); base+=v; if(v>0)L.push(`${c.co}: 해지(${dsh(c.cut.d)}) 전까지 몫 ${money(v)}`); const e=sponBonusPaid(tid,c,y,'cut'); if(e>0){ bonus+=e; L.push(`${c.co}: 해지 전에 얻은 성과 보너스 ${money(e)}`); } } } /* 해지 전에 확정된 보너스는 받은 것으로(#283) */
  if(!mine){ const cutF=k=>1-clamp((live.get(k)||0)+sum(cut0.filter(x=>x.slot===k).map(x=>x.cutF||0)),0,1); /* 해지된 자리는 해지 뒤 기간만 기본 후원 */
    const V2=sponV2On(y), B=V2?sponAiBookFor(tid,y,!!o.settle):null; /* v2: each empty slot is the AI front office's own contract (G.sponAI) */
    const KS=Object.keys(SPON_SLOT); if(V2)for(const k in (B&&B.c)||{})if(!KS.includes(k))KS.push(k); /* 12-14: a retired 12-13 slot pays its running AI contract to the end */
    for(const k of KS){ const d=V2?sponD2(k):SPON_SLOT[k]; if(d.indie&&!t.indie)continue; const f=cutF(k); if(!(f>0))continue;
      if(V2&&!d.indie){ const q=sponAiSlotPay(B,tid,k,y,f,inPS,won,!!o.settle); if(q){ ai+=q.base; aiB+=q.bon; } continue; }
      const v=d.indie?INDIE_MAIN_B*EI*f:d.b*EI*sponVal(tid)*.85*f; if(d.indie)main+=v; else ai+=v; aiB+=v*((inPS?.18:0)+(won?.36:0)); } } /* 독립구단 메인 스폰서 기준액(#280), 기본 후원 자리마다 성과 보너스(#281) */
  const hf=sponHardF(tid); if(hf<1&&(base||bonus))L.push('하드 모드: 스폰서 지급액 10% 감액');
  { const sx=sponX(t); if(sx!==1){ ai*=sx; main*=sx; aiB*=sx; L.push(`에디터 스폰서 수입 ${Math.round(sx*100)}%`); } } /* editor club money (owner 12-12); contract base and bonus already include it per contract (sponPayF, 12-18 QC #4) */
  const r={base,bonus,ai:Math.round(ai),main:Math.round(main),aiBonus:Math.round(aiB),hard:hf<1,inPS,L};
  r.tot=r.base+r.bonus+r.ai+r.main+r.aiBonus; return r; }
/* spectators already admitted this season (after the regular season: the settlement count) */
function sponAttSoFar(tid,y){ if(y!==G.year||!G.cal||!G.sea||(G.sea.y??y)!==y)return 0; if(G.day>=G.cal.end)return sponAttNow(tid); const A=G.sea.att&&G.sea.att[tid]; return A&&A.sum>0?A.sum:0; }
/* 중도 해지: 해지 전까지 지난 기간 몫(정규시즌 날짜 비율)은 그해 결산에 남기고, 남은 몫만 취소한다. 해지 날짜·사유는 이력에 남는다 */
function sponCancel(k,why,S0,tid){ const S=S0||G.spon; const c=S&&S.c[k]; if(!c)return null; tid=tid??(S0?null:G.user); const y=sponSeason(); let f=0; /* 결산 뒤 해지는 다음 시즌 기준: 올해 몫은 이미 받았다(검수 11-08) */
  if(y===G.year&&c.y0<=y&&c.until>=y&&G.cal){ const eff=c.y0===y?(c.first??1):1, o=G.cal.open, e=G.cal.end; const s0=c.y0===y&&c.d0!=null?Math.max(o,c.d0):o; f=G.day<=s0?0:G.day>=e?eff:eff*clamp((G.day-s0)/Math.max(1,e-s0),0,1); } /* 계약한 날부터 해지한 날까지 지난 비율만큼(같은 날 해지면 0, 검수 11-06) */
  const effY=c.y0<=y&&c.until>=y?(c.y0===y?(c.first??1):1):0, later=c.until-Math.max(y,c.y0-1); /* 남은 몫: 올해 남은 기간 + 다음 해부터 */
  const lost=Math.round(c.amt*(effY-f+Math.max(0,later)));
  if(c.y0>y||c.y0===y&&G.cal&&G.day<G.cal.open){ const x=Object.assign({slot:k},c,{termUntil:c.until,cutF:0,ns:1,cut:{d:G.day,why,lost}}); (S.hist=S.hist||[]).push(x); delete S.c[k]; return x; } /* 시작 전 해지: 계약 기간은 원래 그대로 두고 '시작 전 해지'로 이력에 바로 남긴다(2027~2026 같은 거꾸로 된 기간 없음, 검수 11-17 #284) */
  const cut={d:G.day,why,lost}; /* 해지 전에 이미 얻은 성과 보너스는 결산 때 그대로 받는다(가을야구 진출 확정·우승 확정 뒤 해지, 검수 11-17 #283) */
  if(effY>0&&y===G.year&&tid!=null){ const bf=c.y0===y&&c.bf!=null?c.bf:1; if(c.ps&&!(c.psNo&&c.y0===y)&&sponPSIn(tid,y))cut.psE=Math.round(c.ps*bf); if(c.champ&&G.ps&&G.sea&&G.sea.y===y&&G.ps.champ===tid)cut.chE=Math.round(c.champ*bf); if(c.attB&&c.att&&sponAttSoFar(tid,y)>=c.att)cut.atE=Math.round(c.attB*bf); } /* 12-18 QC #2: an attendance target already met is kept like the postseason bonuses */
  const x=Object.assign({slot:k},c,{termUntil:c.until,until:y,cutF:Math.round(f*1000)/1000,cut});
  (S.cutL=S.cutL||[]).push(x); delete S.c[k]; return x; }
function sponOpen(k){ const c=G.spon.c[k]; const y=sponSeason(); return !c||c.until<y; }
/* 제안: 11월 10일·12월 1일·1월 10일, 시즌 중에는 매달 1일 빈자리에 가끔 */
function sponDaily(){ try{ sponPitchOld(); }catch(e){} /* 무직 중에도 떠난 구단 영업 결과는 예정일에 낸다(검수 11-07) */ if(G.unemp)return; const S=sponInit(); const o=dobj(G.day); const t=team(G.user); try{ sponAutoAcc(S); }catch(e){} S.off=S.off.filter(x=>x.exp>=G.day); /* 영업 결과보다 먼저: 만료된 제안이 새 제안을 중복으로 막지 않게(검수 11-09i) */ try{ sponPitchDaily(); }catch(e){} try{ sponV2Talks(); }catch(e){}
  const off=(o.m===11&&o.d===10)||(o.m===12&&o.d===1)||(o.m===1&&o.d===10)||(o.m===2&&o.d===1)||(o.m===3&&o.d===1); const sea=o.d===1&&period()==='season'&&R()<.35;
  if(!off&&!sea)return; const made=[];
  for(const k of Object.keys(SPON_SLOT)){ if(sponDef(k).indie&&!t.indie)continue; if(!sponOpen(k))continue; const have=S.off.filter(x=>x.slot===k).length; const n=off?ri(1,2):(R()<.5?1:0);
    for(let i=0;i<n&&have+i<3;i++){ const old=S.c[k]||[...(S.hist||[])].reverse().find(h=>h.slot===k&&!h.cut&&h.until===sponSeason()-1); /* 떠난 사이 결산으로 계약서에서 빠진 만료 계약도 이력으로 재계약 제안(검수 11-08) */ const x=sponMake(k,{renewCo:old&&old.co,renewInd:old&&old.ind,renew:old&&old.until===sponSeason()-1&&i===0 /* 막 끝난 계약 시즌 기준(1월에도 재계약 제안, 검수 11-07) */&&!S.off.some(z=>z.slot===k&&z.renew)}); if(x.renew){ x.co=old.co; x.ind=old.ind; } if(S.off.some(z=>z.slot===k&&z.co===x.co))continue; /* 같은 자리 같은 기업 중복 제안 없음(검수 11-07) */ S.off.push(x); made.push(x); sponPitchRoomStop(S,G.user); } }
  try{ if(typeof sponPartnerBlock==='function'){ S.off=S.off.filter(x=>!sponPartnerBlock(x)); const keep=made.filter(x=>!sponPartnerBlock(x)); made.length=0; made.push(...keep); } }catch(e){} /* cafe 12-14: offers a same-industry partner blocks could never be accepted (greyed 수락); do not send them. RNG-free */
  if(made.length){ const by={}; for(const x of made)(by[x.slot]=by[x.slot]||[]).push(x); /* 12-14: one short line per slot */
    mail('마케팅팀',`스폰서 제안 ${made.length}건`,`${Object.keys(by).map(k=>{ const L=by[k], b=sponOffBest(L); return `${sponDef(k).l} ${L.length}건 · 최고 ${b.co}(${b.ind}) 연 ${money(b.amt)}${L.some(x=>x.renew)?' · 재계약 포함':''}`; }).join('\n')}\n\n${dsh(G.day+21)}까지 답변할 수 있습니다. 빈자리는 각 자리의 마지막 기한에 남은 제안 중 자동 계약하며, 먼저 마감되는 제안은 기한 내 직접 수락해야 합니다.`,{kind:'스폰서',imp:true,acts:[{l:'스폰서 보기',a:'go',v:'club:spon'}]}); } }
/* 12-05b playtest: an offer left unanswered expired and the season's sponsor income for those slots was 0 (AI clubs always have their slots filled by default, sponPay).
   Now: 5 days before the last offer for an empty slot expires the marketing team reminds us; on expiry the best offer still standing for a slot that is still empty
   is signed (highest yearly amount, then the longer term) and a mail says so. Offers we rejected are gone and are not signed. No RNG; off during the world build */
function sponOffBest(L){ return [...L].sort((a,b)=>b.amt-a.amt||b.yrs-a.yrs||a.id-b.id)[0]||null; }
function sponAutoAcc(S){ if(WORLD_BUILD>0||G.unemp||!S||!S.off||!S.off.length)return 0; const t=team(G.user); if(!t)return 0; const done=[], warn=[];
  for(const k of sponKeys()){ if(sponDef(k).indie&&!t.indie||!sponOpen(k))continue; const L=S.off.filter(x=>x.slot===k&&!x.clash&&!sponClashSlot(x)&&!sponPartnerBlock(x)); /* an offer that breaks a partner's exclusivity is never signed automatically */ if(!L.length)continue; const live=L.filter(x=>x.exp>=G.day);
    if(live.length){ const last=Math.max(...live.map(x=>x.exp)), b=sponOffBest(live); if(last-G.day===5)warn.push(`${sponDef(k).l}: 제안 ${live.length}건 · 최고 ${b.co} 연 ${money(b.amt)}`); continue; }
    const o=sponOffBest(L); sponSign(o); done.push(`${sponDef(k).l}: ${o.co}(${o.ind}) ${o.yrs}년 연 ${money(o.amt)}`); }
  if(warn.length)mail('마케팅팀',`스폰서 제안 답변 기한 5일 전(${dsh(G.day+5)}까지)`,`${warn.join('\n')}\n\n기한까지 답하지 않으면 각 자리의 마지막 기한에 남은 제안 중 자동 계약합니다. 먼저 끝나는 제안은 그 전에 직접 수락해야 합니다. 다른 제안을 원하시면 그 전에 수락·상향 요청·거절하세요.`,{kind:'스폰서',imp:true,acts:[{l:'스폰서 보기',a:'go',v:'club:spon'}]});
  if(done.length)mail('마케팅팀',`답이 없던 스폰서 제안 ${done.length}건 자동 계약`,`답변 기한이 지나 빈자리마다 가장 좋은 제안으로 계약했습니다.\n${done.join('\n')}`,{kind:'스폰서',imp:true,acts:[{l:'스폰서 보기',a:'go',v:'club:spon'}]});
  return done.length; }
function sponAcceptWhy(id){ const S=G.spon,o=S&&(S.off||[]).find(x=>x.id===id);if(!o)return '제안이 없습니다.';if(o.exp<G.day)return '기한이 지난 제안입니다.';if(!sponKeys().includes(o.slot))return '지금은 없는 자리입니다.';{const pb=sponPartnerBlock(o);if(pb)return pb;}if(sponDef(o.slot).indie&&!team(G.user).indie)return '모기업이 있는 구단은 메인 스폰서(구단 명칭) 계약을 할 수 없습니다.';const c=S.c&&S.c[o.slot];if(c&&c.until>=sponSeason())return '이미 계약된 자리입니다.';return ''; }
function sponAccept(id){const why=sponAcceptWhy(id),S=G.spon;if(why){if(why==='기한이 지난 제안입니다.')S.off=S.off.filter(x=>x.id!==id);return why;}const o=S.off.find(x=>x.id===id);let cl='';{const ck=sponClashSlot(o);if(ck){const co=S.c[ck].co,x=sponCancel(ck,`독점 조항 충돌(${o.co} 계약)`);if(x)cl=` · ${co} ${sponDef(ck).l} 계약 해지(사라진 몫 ${money(x.cut.lost)})`;}}sponSign(o);return `계약 완료: ${o.co}, ${sponDef(o.slot).l} ${o.yrs}년 연 ${money(o.amt)}${cl}`;}
function sponReject(id){ const S=G.spon; S.off=S.off.filter(x=>x.id!==id); return '제안을 거절했습니다.'; }
/* 조건 상향 요청: 구단 가치가 높을수록, 기업이 적극적일수록 받아들인다 */
function sponCounter(id,pct){ const S=G.spon; const o=S.off&&S.off.find(x=>x.id===id); if(o&&!SPON_SLOT[o.slot])return withRng(rngHash('spon','cnt',G.user,id,o.cnt,G.day),()=>sponCounter0(id,pct)); return sponCounter0(id,pct); }
function sponCounter0(id,pct){ const S=G.spon; const o=S.off.find(x=>x.id===id); if(!o)return '제안이 없습니다.'; if(o.exp<G.day){ S.off=S.off.filter(x=>x.id!==id); return '기한이 지난 제안입니다.'; } /* 검수 11-08 */ if(o.cnt>=1)return `${o.co}: 더 이상은 어렵습니다.`;
  o.cnt++; const v=sponVal(); const comp=new Set(S.off.filter(x=>x.slot===o.slot&&x.exp>=G.day).map(x=>x.co)).size; /* 만료 제안은 경쟁으로 치지 않는다(검수 11-09i) */ /* 같은 기업 제안은 한 곳으로 */ const p=clamp(.62+(v-1)*.6+(comp-1)*.12-(pct-.1)*2.2+(o.renew?.1:0),.08,.92);
  if(R()<p){ o.amt=round5(o.amt*(1+pct)); o.ps=round5(o.ps*(1+pct*.5)); return `${o.co}: 요청하신 조건을 받아들이겠습니다. 연 ${money(o.amt)}.`; }
  if(R()<.45){ S.off=S.off.filter(x=>x.id!==id); return `${o.co}: 그 금액은 어렵습니다. 이번 제안은 철회하겠습니다.`; }
  return `${o.co}: 조건 상향은 어렵습니다. 처음 제안 그대로라면 계약하겠습니다.`; }
/* 시즌 결산: 기본 금액 + 성과 보너스, 이미지 조항, 만료 처리 */
function sponSettle(y,ps,tid,S0){ tid=tid??G.user; const S=S0||G.spon; /* tid·S0: 단장이 떠난 구단의 남은 계약서(G.sponT)로 결산 */ if(!S)return {base:0,bonus:0,ai:0,main:0,aiBonus:0,tot:0,L:[]};
  const r=sponPay(tid,y,{S,ps,settle:true}); const L=r.L; /* 금액은 예산·전망과 같은 sponPay로(하드 모드 감액·AI 기본 후원 포함, 검수 11-17 #277) */
  for(const k in S.c){ const c=S.c[k]; if(!(c.y0<=y&&c.until>=y))continue; const eff=c.y0===y?(c.first??1):1; c.paidY=sponBasePaid(tid,c,y); c.paidYear=y; /* 이력에는 그해 실제 받은 금액(첫해 비율·하드 모드 감액 포함, 검수 11-08) */ if(!(eff>0))continue;
    if(c.base0==null)c.base0=c.amt; c.amt=c.base0; const P=prOf(tid), press=P?P.press:(S.press??50); /* 그 구단의 지금 언론 논조(사임·이직 뒤에도, 검수 11-09zza) */ if(c.img&&press<30&&c.until>y){ c.amt=round5(c.base0*.8); L.push(`${c.co}: 이미지 조항으로 다음 해 금액 20% 감액`); }
    if(c.star&&c.until>y&&!sponStarHere(c.star,tid)){ c.amt=round5(c.amt*.8); L.push(`${c.co}: ${c.star.nm} 선수가 팀을 떠나 다음 해 금액 20% 감액(스타 선수 조항)`); } } /* 감액은 그다음 한 해만(원래 금액 기준으로 해마다 다시 판단). 이직 뒤 남은 계약서도 같은 판단(검수 11-07) */
  for(const k in S.c){ if(S.c[k].until===y){ S.hist.push(Object.assign({slot:k},S.c[k])); } } /* 이력의 amt는 연 계약금, 마지막 해 실제로 받은 금액은 paidY(검수 11-07·11-09i) */
  if(S.cutL&&S.cutL.length){ for(const c of S.cutL)if(c.until<=y){c.paidY=sponBasePaid(tid,c,c.until,true);c.paidYear=c.until;c.paidBonus=sponBonusPaid(tid,c,c.until,'cut');c.paidBonusYear=c.until;S.hist.push(c);} S.cutL=S.cutL.filter(c=>c.until>y); }
  if(S.hist.length>40)S.hist=S.hist.slice(-40); S.paid={y,v:r.base+r.ai+r.main}; /* 비시즌 준비표의 지난 시즌 수입은 실제 결산액(해지 전 몫 포함, 검수 11-09i) */
  if(tid===G.user&&!S0){ const exp=Object.keys(S.c).filter(k=>S.c[k].until===y),basePaid=r.base+r.ai+r.main,bonusPaid=r.bonus+r.aiBonus; mail('마케팅팀',`${y} 스폰서 결산: ${money(basePaid+bonusPaid)}`,`기본 계약 ${money(basePaid)}${bonusPaid?`, 성과 보너스 ${money(bonusPaid)}`:''}.${L.length?'\n'+L.join('\n'):''}${exp.length?`\n\n이번 시즌으로 끝나는 계약: ${exp.map(k=>`${S.c[k].co}(${sponDef(k).l})`).join(', ')}. 11월 중순부터 재계약·신규 제안이 들어옵니다.`:''}`,{kind:'스폰서',acts:[{l:'스폰서 보기',a:'go',v:'club:spon'}]}); } /* 메일 금액 = 결산 장부 금액(하드 모드 감액 뒤, 검수 11-17 #277) */
  return r; }
/* 팬 여론이 바닥이면 드물게 계약 해지 */
function sponMonthly(){ try{ sponV2Image(); }catch(e){} const L=[[G.user,G.spon]]; for(const k in (G.sponT||{}))L.push([+k,G.sponT[k]]); /* 떠난 구단 계약서도 그 구단 여론으로 검사(검수 11-09zza) */
  for(const [tid,S] of L){ const P=prOf(tid); if(!S||!P||P.fan>=25)continue; for(const k in S.c){ const c=S.c[k]; if(c.until<sponSeason()||sponR(k,'fan',tid,k,G.day)>=.06)continue; /* 결산까지 끝난 계약은 해지 대상 아님 */ const y=sponSeason(); const x=sponCancel(k,'팬 여론 악화',S,tid); if(tid!==ME()){ wire('구단',`${c.co}, ${tshort(tid)} 스폰서 철수`,{tid}); break; } const hf=sponHardF(tid), kept=Math.round(x.amt*x.cutF*hf), done=y>G.year, s0=Math.max(c.y0??y,y), eb=Math.round((((x.cut.psE||0)+(x.cut.chE||0))*hf)); /* 금액은 결산과 같은 지급 기준(하드 모드 감액 포함, 검수 11-17 #277) */ /* 사라진 시즌을 앞세운다(시작 전 계약이면 시작 연도부터, 검수 11-09i) */ mail('마케팅팀',`${c.co} 스폰서 계약 해지`,`팬 여론 악화로 ${c.co}이(가) ${sponDef(k).l} 계약을 해지했습니다. 사라진 계약: ${s0<c.until?`${s0}~${c.until}`:s0}시즌 몫 ${money(Math.round(x.cut.lost*hf))}.${x.ns?' 계약 시작 전 해지라 받은 금액은 없습니다.':''} ${done?`${G.year}시즌 몫은 이미 결산에 들어왔습니다.`:kept>0?`해지 전까지 지난 기간 몫 ${money(kept)}은 올해 결산에 들어옵니다.`:''}${eb>0?` 해지 전에 확정된 성과 보너스 ${money(eb)}도 올해 결산에 들어옵니다.`:''} 이 자리에는 새 스폰서와 계약할 수 있습니다.`,{kind:'스폰서',imp:true}); news('구단',`${c.co}, ${tshort(G.user)} 스폰서 철수`,'성난 팬심이 기업 이미지에도 부담이 된다는 판단입니다.',-2); break; } } }
/* AI 구단 스폰서 수입(결산용) */
/* 영업 활동: 단장이 마케팅팀에 빈자리 영업을 지시한다. 영업비 3천만 원, 1~2주 뒤 결과.
   성공률은 구단 가치 지수와 단장 평판을 따른다. 자리마다 한 달에 한 번 */
function sponPitchWhy(slot){ if(G.unemp)return '지금은 구단 단장이 아닙니다.';const S=G.spon||{c:{},off:[]};if(!sponKeys().includes(slot))return '없는 자리입니다.';if(sponDef(slot).indie&&!team(G.user).indie)return '모기업이 있는 구단은 메인 스폰서 영업을 할 수 없습니다.';const c=S.c&&S.c[slot];if(c&&c.until>=sponSeason())return '이미 계약된 자리입니다.';
  if((S.pitch||[]).some(x=>x.slot===slot&&G.day-x.day<30))return '이 자리는 이미 영업 중이거나 이번 달에 시도했습니다.';
  if((S.off||[]).filter(o=>o.slot===slot&&o.exp>=G.day).length>=3)return `${sponDef(slot).l}에는 이미 유효한 제안이 3건 있어 영업해도 새 제안을 받을 수 없습니다(자리마다 제안은 3건까지). 제안을 거절하거나 기한이 지난 뒤 다시 지시하세요. 영업비는 나가지 않았습니다.`;
  if(b3Of(G.user)?opsFunds(G.user)<30:team(G.user).indie&&spendable(G.user)-Math.max(0,(G.spend.etc||0)-(G.spend.trC||0))<30)return '스폰서 영업비 3천만 원을 낼 구단 현금이 부족합니다.';return ''; }
function sponPitch(slot){if(G.unemp)return '지금은 구단 단장이 아닙니다.';const S=sponInit(),why=sponPitchWhy(slot);if(why)return why;S.pitch=S.pitch||[];
  ledgerMe('etc',30); S.pitch.push({slot,day:G.day,due:G.day+ri(7,14),done:false,fee:30,rep:G.rep??50,fy:fyNow(),ep:G.spEp||0,tid:G.user});
  return `마케팅팀이 ${sponDef(slot).l} 영업을 시작했습니다(영업비 3천만 원). 1~2주 뒤 결과를 보고합니다.`; }
function sponPitchFull(S,slot){return (S.off||[]).filter(o=>o.slot===slot&&o.exp>=G.day).length>=3;}
function sponPitchRoomStop(S,tid){for(const x of S.pitch||[])if(!x.done&&sponPitchFull(S,x.slot))sponPitchEnd(S,x,null,'full',tid);}
function sponPitchDaily(){ const S=G.spon; if(!S||!S.pitch)return; for(const x of S.pitch){ if(x.done)continue; if(!SPON_SLOT[x.slot]){ sponPitchEnd(S,x,null,'gone'); continue; } /* 12-14 retired slot */if(x.due>G.day){if(sponPitchFull(S,x.slot))sponPitchEnd(S,x,null,'full');continue;} if(!sponOpen(x.slot)){ sponPitchEnd(S,x,null); continue; }
    const full=sponPitchFull(S,x.slot),win=sponR(x.slot,'pw',G.user,x.slot,x.day,G.day)<sponPitchP(G.user,x.rep);if(full){if(win)sponPitchMake(S,x.slot,G.user);sponPitchEnd(S,x,null,'full');continue;}x.done=true;
    if(win){ const made=sponPitchMake(S,x.slot,G.user);
      if(made.length)mail('마케팅팀',`영업 성과: ${sponDef(x.slot).l} 제안 ${made.length}건`,`${made.map(o=>`${o.co}(${o.ind}) ${o.yrs}년 연 ${money(o.amt)}`).join('\n')}\n\n먼저 찾아간 영업이라 기업이 먼저 보낸 제안보다 금액이 조금 낮을 수 있습니다.`,{imp:true,kind:'스폰서',acts:[{l:'스폰서 보기',a:'go',v:'club:spon'}]}); else mail('마케팅팀',`영업 결과: ${sponDef(x.slot).l} 새 제안 없음`,'관심을 보인 기업이 모두 이미 제안을 보낸 곳이었습니다. 받은 제안은 그대로 유효합니다.',{kind:'스폰서'}); }
    else mail('마케팅팀',`영업 결과: ${sponDef(x.slot).l} 관심 기업 없음`,`여러 기업을 만났지만 지금 구단 가치(지수 ${Math.round(sponVal()*100)})로는 조건이 맞지 않았습니다. 성적과 팬 여론이 오르면 다시 시도해 보세요.`,{kind:'스폰서'}); }
  S.pitch=S.pitch.filter(x=>!x.done||G.day-x.day<30); }
/* 영업 성공률과 제안 만들기: 재임 중·이직 뒤 같은 판정(지시한 단장 명성 포함, 이미 제안한 기업이 뽑히면 다른 기업을 찾는다, 검수 11-09zza) */
function sponPitchP(tid,rep){ return clamp(.45+(sponVal(tid)-1)*.8+(((rep??G.rep)??50)-50)/200,.15,.9); } /* rep: 영업을 지시한 날 단장 평판(검수 11-17 #287) */
/* 영업 도중 같은 자리에 계약하면 영업을 접는다: 결과 메일과 환급(남은 일정 비율만큼 영업비를 돌려받는다, 검수 11-17 #286) */
function sponPitchRefund(x){ const fee=x.fee??30, span=Math.max(1,x.due-x.day); return Math.round(fee*clamp((x.due-G.day)/span,0,1)); }
function sponPitchBookTid(S){if(S===G.spon)return G.unemp?G.unemp.from:G.user;for(const k in G.sponT||{})if(G.sponT[k]===S)return +k;return null;}
function sponPitchEnd(S,x,co,reason,tid){ if(!x||x.done)return 0;tid=tid??x.tid??sponPitchBookTid(S);if(tid==null)return 0;x.done=true;x.end={d:G.day,co:co||null,reason:reason||'contract'};const back=sponPitchRefund(x);x.end.back=back;
  const same=tid===ME()&&x.fy===fyNow()&&(x.ep||0)===(G.spEp||0)&&!!G.spend;
  if(back>0)ledger(tid,'etc',-back,{me:same,ho:x.fy===fyNow()?[[],[['단장 결정 지출',-back]]]:[[['스폰서 영업비 환급',back]],[]]});
  if(tid===ME())mail('마케팅팀',`영업 종료: ${sponDef(x.slot).l}`,`${reason==='gone'?`스폰서 자리 정리로 ${sponDef(x.slot).l} 자리가 없어져`:reason==='full'?'유효한 제안이 3건으로 차서 새 제안을 받을 자리가 없어':co?`${co}와(과) ${sponDef(x.slot).l} 계약을 맺어`:`${sponDef(x.slot).l} 자리가 계약으로 채워져`} 진행 중이던 영업(${dsh(x.day)} 지시)을 마쳤습니다. 새로 받은 영업 제안은 없습니다.\n\n환급 기준: 영업비 ${money(x.fee??30)} 가운데 남은 일정(${dsh(G.day)}~${dsh(x.due)}) 비율만큼 돌려받습니다. 이번 환급 ${money(back)}${back>0?(same?'은 단장 결정 지출에서 뺍니다':'은 구단 현금으로 돌려받습니다'):''}.`,{kind:'스폰서'});return back; }
function sponPitchMake(S,slot,tid){ if(!SPON_SLOT[slot])return withRng(rngHash('spon','pm',tid,slot,G.day),()=>sponPitchMake0(S,slot,tid)); return sponPitchMake0(S,slot,tid); }
function sponPitchMake0(S,slot,tid){ S.off=(S.off||[]).filter(o=>o.exp>=G.day); const room=Math.max(0,3-S.off.filter(o=>o.slot===slot).length), n=Math.min(room,R()<.35?2:1), made=[]; let tries=0; for(let i=0;i<n&&tries<12;i++){ tries++; const o=sponMake(slot,{tid,S}); o.amt=round5(o.amt*rnd(.92,1.02)); if(S.off.some(z=>z.slot===slot&&z.co===o.co)){ i--; continue; } S.off.push(o); made.push(o); } return made; }
/* 단장이 떠난 구단의 영업(돈은 이미 냈다)도 예정일에 결과를 낸다: 제안은 그 구단 계약서에 남아 돌아오면 볼 수 있다(검수 11-06) */
function sponPitchOld(){ const L=Object.assign({},G.sponT||{}); if(G.unemp&&G.spon&&G.unemp.from!=null)L[G.unemp.from]=G.spon;for(const tid in L){const S=L[tid];if(!S||!S.pitch)continue;for(const x of S.pitch){if(x.done)continue;if(!SPON_SLOT[x.slot]){sponPitchEnd(S,x,null,'gone',+tid);continue;}const c=S.c&&S.c[x.slot],closed=c&&c.until>=sponSeason();if(x.due>G.day){if(closed||sponPitchFull(S,x.slot))sponPitchEnd(S,x,closed?c.co:null,closed?'contract':'full',+tid);continue;}if(closed){sponPitchEnd(S,x,c.co,'contract',+tid);continue;}S.off=(S.off||[]).filter(z=>z.exp>=G.day);const full=sponPitchFull(S,x.slot),win=sponR(x.slot,'pw',+tid,x.slot,x.day,G.day)<sponPitchP(+tid,x.rep??50);if(full){if(win)sponPitchMake(S,x.slot,+tid);sponPitchEnd(S,x,null,'full',+tid);}else{x.done=true;if(win)sponPitchMake(S,x.slot,+tid);}}S.pitch=S.pitch.filter(x=>!x.done||G.day-x.day<30);}}
/* 가을야구 확정(수학적): 남은 경기를 다 져도 우리 승률 이상을 아직 낼 수 있는 구단이 4곳 이하면 5위 안이 확정. 순위는 승률(무승부 제외)이라 승수만 보지 않는다. 동률은 보수적으로 위협으로 센다(검수 11-09zn) */
function psClinched(tid){ const R=G.sea&&G.sea.rec,teams=seaTeams(); if(!R||!R[tid]||!teams.some(t=>t.id===tid))return false; if(lg2Split())return raceLock(tid)==='in'; /* two leagues: clinched inside the league (plan stage 2, 89c raceLock) */ const gp=r=>r.w+r.l+(r.t||0), N=seasonG(); const me=R[tid], lo=me.w/Math.max(1,me.w+me.l+Math.max(0,N-gp(me)));
  return teams.filter(t=>{ const r=R[t.id]; if(t.id===tid||!r)return false; const left=Math.max(0,N-gp(r)); return (r.w+left)/Math.max(1,r.w+r.l+left)>=lo; }).length<=4; }

/* 결산 전 예상: 가을야구·우승 성과 보너스(결산 sponSettle과 같은 기준, 상태는 바꾸지 않는다) */
function sponBonusEst(y,champ){
  const S=G.spon; if(!S)return 0;
  // Only spectators already admitted count. Never turn projected attendance
  // into income or reuse last season's gate in the next budget. A completed
  // schedule can use the same legacy attendance fallback as settlement.
  const current=WORLD_BUILD<=0&&y===G.year&&y===sponSeason()&&(G.sea?.y??y)===y;
  const earnedAtt=!current?0:G.day>=G.cal?.end&&G.ps?.champ!=null?
    sponAttNow(G.user):G.sea?.att?.[G.user]?.sum||0;
  const r=sponPay(G.user,y,{S,champ,est:true,earnedAtt});
  return r.bonus+r.aiBonus;
} /* 결산 sponSettle과 같은 sponPay: 지난 시즌 포스트시즌은 다음 시즌 전망에 넣지 않고(검수 11-09zn), 결정전이 남은 자리는 진출 전(11-17 #282), 정규시즌 중 수학적 확정이면 바로(11-09i), 하드 모드 감액 포함(11-17 #277) */

/* 옛 저장 수리(불러올 때, 여러 번 불러도 같은 결과, 검수 11-17):
   #284 시작 전에 해지돼 '2027~2026'처럼 거꾸로 저장된 계약은 원래 기간(사라진 금액÷연 금액)으로 되돌리고 '시작 전 해지'로 이력에 둔다.
   #287 지시한 날 평판이 없는 영업: 지금 맡은 구단은 지금 평판으로, 떠난 구단에 남은 영업은 중립(50)으로 적는다 */
function sponMigrate(){ if(!G)return 0; let n=0; const books=[]; if(G.spon)books.push([G.spon,!G.unemp]); for(const k in (G.sponT||{}))if(G.sponT[k])books.push([G.sponT[k],false]);
  for(const [S,cur] of books){ const fix=c=>{ if(!c||c.ns||c.y0==null||c.until==null||!(c.until<c.y0)||!c.cut)return false; const yrs=c.amt>0?Math.max(1,Math.round((c.cut.lost||0)/c.amt)):1; c.until=c.y0+yrs-1; c.ns=1; c.cutF=0; return true; };
    for(const c of (S.hist||[]))if(fix(c))n++;
    if(S.cutL&&S.cutL.length){ const mv=S.cutL.filter(fix); if(mv.length){ n+=mv.length; S.cutL=S.cutL.filter(c=>!mv.includes(c)); (S.hist=S.hist||[]).push(...mv); } }
    for(const x of (S.pitch||[]))if(!x.done&&x.rep==null){ x.rep=cur?(G.rep??50):50; n++; } }
  return n; }
