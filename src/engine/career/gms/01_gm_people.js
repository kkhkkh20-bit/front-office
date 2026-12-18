/* ===== 다른 구단 단장: 인물·성격·친분 ===== */
const GMT={hard:{l:'강경 협상가',d:'쉽게 양보하지 않고 조건을 높게 부릅니다.'},prospect:{l:'유망주 수집가',d:'젊은 선수를 아끼고, 받을 때도 유망주를 원합니다.'},data:{l:'데이터 신봉자',d:'요즘 컨디션보다 계약과 기록을 봅니다. 싼 계약을 좋아합니다.'},
  loyal:{l:'의리파',d:'친한 단장에게는 조건을 너그럽게 봐줍니다.'},gambler:{l:'승부사',d:'스타라면 비싸도 데려가려 합니다.'},miser:{l:'짠돌이',d:'연봉 부담을 가장 싫어합니다.'}};
const GMCAR=['스카우트 출신','전력분석원 출신','구단 프런트 공채','선수 출신','모기업 기획실 출신','에이전트 출신'];
const GMTALK=['요즘 어떻게 지내십니까. 시즌 길게 보고 갑시다.','좋은 선수 있으면 저희 먼저 생각해 주십시오.','다음에 식사 한번 하시죠.','우리 감독이 요즘 불펜 걱정이 많습니다.','시장 분위기가 조용하네요. 큰 거래 하나 나올 때가 됐는데.','작년 트레이드 얘기는 이제 그만합시다. 하하.'];
function gmAppoint(tid,g){ if(!g)return g; g.tid=tid; g.since=G.year; g.sinceD=G.day; g.recordY=G.year+((G.ps?.done&&G.ps.finDay!=null&&dobj(G.ps.finDay).y>=G.year&&(G.sea?.y??G.year)===G.year||G.last?.y===G.year||(G.history||[]).some(h=>h.y===G.year))?1:0); if(g.recordY===G.year&&gmInSeason()){ const k=gmPayLeft(G.day,dnum(G.year,1,1)-1); if(k<12)g.pk={y:G.year,k}; } /* owner 12-18: in season, pay the months left (AI paydays run January to settlement) */ return g; }
function mkGM(tid){ return gmAppoint(tid,{id:'m'+Math.floor(R()*1e9),name:genName(),age:ri(38,60),trait:pick(Object.keys(GMT)),car:pick(GMCAR),since:G.year,tid,f:R()<.12}); }
/* 다른 구단 단장 계약: 연봉·계약 기간. 능력·재임·구단 규모로 정하고 예전 저장은 단장 id로 같은 값을 만든다(난수 흐름을 건드리지 않는다).
   재계약은 시즌 뒤 단장 교체 판정(gmTurnover)에서 성적에 따라 인상한다. 결산에서는 구단 운영비 안의 '단장 연봉'으로 따로 적는다 */
function gmCon(g,tid){ if(!g||g.interim)return null; if(!g.c){ const id=tid??g.tid, t=id!=null?team(id):null; const A=gmAbil(g)||{eye:50,neg:50,plan:50,money:50}; const ab=(A.eye+A.neg+A.plan+A.money)/4;
    let s=(180+(ab-55)*3+Math.min(10,Math.max(0,G.year-g.since))*8)*clamp(t&&t.market||1,.8,1.25); if(t&&t.indie)s*=.75; const yrs=2+Math.floor(u01('gmcy',g.id)*2); let y1=g.since+yrs-1; while(y1<G.year)y1+=yrs;
    g.c={sal:Math.round(clamp(s,150,450)/10)*10,y1}; } return g.c; }
function gmConRenew(g,rk,champ,rkT){ const c=gmCon(g); if(!c||c.y1>G.year)return; const up=(champ?.15:0)+(rk<=1?.12:rk<=3?.08:rk<=5?.04:0); c.sal=Math.round(clamp(c.sal*(1+up),150,500)/10)*10; c.y1=G.year+(champ||rk<=3?3:2); if(g.tid!=null)chron('gm',`${g.name} 단장 재계약 · 연봉 ${money(c.sal)} · ${c.y1}년까지 (${G.year}시즌 ${rkT||rk+'위'}${champ?' · 한국시리즈 우승':''})`,null,g.tid); }
