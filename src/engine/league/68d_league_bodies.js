/* ===== 12-19 league parity: league bodies abroad and school baseball bodies (plan: docs/claude/LEAGUE-PARITY-PLAN.md) =====
   Overseas leagues get the domestic shape of 68_assoc (league head and owners' board) and 68b_kpa (players' association head, secretary,
   club representatives):
   - US: the owners elect a commissioner (5-year terms). A strong union and a 5-year labour agreement settle the minimum salary, the
     competitive-balance tax line and the Super Two share. An expiry can bring a December lockout (hash, rare).
   - Japan: the owners' meeting appoints a commissioner (2-year terms). The players' union negotiates FA years and the foreign limit
     each winter. A strike call is very rare and ends at the table.
   - Taiwan: elected commissioner, weak union, no rule bargaining.
   - Schools: one amateur body per country (president, tournaments, pro-contact rules). Contact rules that already exist in the game
     (overseas direct signings and the 2-year return wait in 35_abroad, draft months in leagueRules) are read from those rules.
   Agreement terms feed the rule values the engine already reads, for every club of the league alike (user and AI). A term counts only
   once its reader reads lgbTerm (LGB_APPLY): the NPB foreign limit (35s ovgmLimits) and the lockout trade freeze (35zb) now. The other
   readers sit in files other sessions own (35ze ovusMin/OVUS_MIN/Super Two .22, 35t ovgmTax 24400 and ovgmExtend, 35v winter bids,
   35zi ovjpRight 7/8/9, 96 leagueRules): each needs a one-line lgbTerm read there plus its LGB_APPLY flag. Until then the agreement
   leaves those values unchanged, and screens and news show only applied terms (no number that the game does not use).
   Everything is a pure function of league/term/year hashes. Nothing is stored except G.lgbN (the last day that had body news), written
   only on such a day. Terms equal the old constants until the first agreement takes effect (2027 season), so a new world equals main.
   No main R(); old saves need no migration. Names are invented (wpsName / Korean name parts under withRng). */
const LGB_V=1;
const LGB_APPLY={min:false,tax:false,super2:false,fa:false,faAdult:false,faIntl:false,foreign:true};
const lgbU=(...a)=>rngHash('lgb1219',...a)/4294967296;
const LGB={
  MLB:{office:'사무국',head:'커미셔너',pick:'구단주 회의에서 4분의 3 찬성으로 선출합니다',term:5,since:2015,until:2028,renew:.6,el:[11,20],
    union:'선수연맹',uHead:'사무총장',uRep:'선수 대표',uTerm:5,uSince:2013,uKeep:.55,power:'강함',
    cba:{first:2026,cycle:5,m:12,d:1,lock:[.12,.3],len:[8,23]},
    base:{min:78,tax:24400,super2:.22},nat:'us'},
  NPB:{office:'사무국',head:'커미셔너',pick:'구단주 회의에서 임명합니다',term:2,since:2024,until:2027,renew:.55,el:[12,15],
    union:'선수연합',uHead:'선수회장',uRep:'구단 대표',uTerm:2,uSince:2025,uKeep:.4,power:'보통',
    talks:{m:12,d:5,p:.14,strike:.012},
    base:{fa:8,faAdult:7,faIntl:9,foreign:4},nat:'jp'},
  CPBL:{office:'사무국',head:'커미셔너',pick:'구단주 회의에서 선출합니다',term:4,since:2025,until:2028,renew:.5,el:[12,10],
    union:'선수협의회',uHead:'회장',uRep:'구단 대표',uTerm:3,uSince:2024,uKeep:.4,power:'약함',
    base:{},nat:'tw'}
};
const LGB_STANCE={owner:{l:'구단 중심',d:'구단 재정을 앞세워 비용이 드는 규정 변경을 늦춥니다.'},mid:{l:'중재형',d:'구단과 선수 사이에서 절충안을 찾습니다.'},
  hard:{l:'강경',d:'최저 연봉·FA 같은 선수 권리를 앞세우고 양보를 잘 하지 않습니다.'},soft:{l:'온건',d:'협상을 길게 끌지 않고 작은 개선을 받아들입니다.'}};
/* AAA belongs to the US office; everything else has its own body or none (LMB) */
const lgbOf=lg=>lg==='AAA'?'MLB':LGB[lg]?lg:null;
const lgbFirstY=()=>2026;
/* terms of one seat: [{i,p,n,since,until}] where p = person index (a re-elected head keeps p, n counts terms) */
const LGB_SEATS=new Map();
function lgbSeats(lg,role,upY){
  const B=LGB[lg],head=role==='head',len=head?B.term:B.uTerm,keepP=head?B.renew:B.uKeep;
  const key=lg+':'+role,hit=LGB_SEATS.get(key);
  if(hit&&hit.at(-1).until>=upY)return hit;
  const out=[];let s=head?B.since:B.uSince,u=head?B.until:s+len-1,p=0,n=1;
  for(let i=0;s<=upY+len&&i<200;i++){
    out.push({i,p,n,since:s,until:u});
    if(lgbU(lg,role,'keep',i)<keepP&&n<3)n++;else{p++;n=1;}
    s=u+1;u=s+len-1;
  }
  LGB_SEATS.set(key,out);
  return out;
}
const LGB_PEOPLE=new Map();
function lgbPerson(lg,role,p){
  const key=lg+':'+role+':'+p;
  if(LGB_PEOPLE.has(key))return LGB_PEOPLE.get(key);
  const B=LGB[lg],head=role==='head',used=new Set(p>0?[lgbPerson(lg,role,p-1).name]:[]); /* a successor never shares the predecessor's name */
  const o=withRng(rngHash('lgb1219-person',lg,role,p),()=>{
    const name=wpsName(B.nat,used);
    const age=head?ri(55,66):ri(40,54);
    const stance=head?(R()<(lg==='MLB'?.55:.45)?'owner':'mid'):(R()<(B.power==='강함'?.55:B.power==='보통'?.3:.15)?'hard':'soft');
    const car=head?pick(['구단 사장 출신','리그 사무국 법무 책임자 출신','방송사 임원 출신','변호사 출신']):pick(['선수 출신','노동법 변호사 출신','선수 대리인 출신']);
    return {name,age,stance,car};
  });
  LGB_PEOPLE.set(key,o);
  return o;
}
/* the seat holder in year y: person + term + age in that year */
function lgbSeatAt(lg,role,y){
  const S=lgbSeats(lg,role,y),t=S.find(x=>x.since<=y&&y<=x.until)||S[0],first=S.find(x=>x.p===t.p);
  const P=lgbPerson(lg,role,t.p);
  return {...P,age:P.age+(y-first.since),since:first.since,until:t.until,n:t.n,p:t.p,i:t.i};
}
/* keys whose reader is not wired keep the previous value */
const lgbOnly=(t,prev)=>Object.fromEntries(Object.entries(t).map(([k,v])=>[k,LGB_APPLY[k]?v:prev[k]]));
/* ---- US labour agreement: k-th negotiation at the end of first+cycle*k, terms for the following cycle seasons ---- */
const LGB_CBA=new Map();
function lgbCba(k){
  if(LGB_CBA.has(k))return LGB_CBA.get(k);
  const B=LGB.MLB,C=B.cba,Y=C.first+C.cycle*k,prev=k>0?lgbCba(k-1).terms:B.base;
  const head=lgbSeatAt('MLB','head',Y),un=lgbSeatAt('MLB','union',Y);
  const owner=head.stance==='owner',hard=un.stance==='hard',u=lgbU('MLB','cba',k),v=lgbU('MLB','cba-len',k);
  const lock=lgbU('MLB','lockout',k)<C.lock[owner&&hard?1:0];
  const power=(hard?1:0)-(owner?1:0);
  const start=dnum(Y,C.m,C.d)+1,days=lock?C.len[0]+Math.floor(v*(C.len[1]-C.len[0]+1)):0;
  const terms=lgbOnly({
    min:Math.round(prev.min*(1.1+.03*power+.04*u)),
    tax:Math.round(prev.tax*(1.06+.02*power+.03*u)/100)*100,
    super2:hard&&u<.4?Math.min(.28,Math.round((prev.super2+.03)*100)/100):prev.super2
  },prev);
  const o={k,Y,from:Y+1,to:Y+C.cycle,head:head.name,union:un.name,owner,hard,lock,lockFrom:lock?start:null,lockTo:lock?start+days:null,
    signed:lock?start+days:dnum(Y,C.m,C.d),prev,terms};
  LGB_CBA.set(k,o);
  return o;
}
const lgbCbaK=y=>Math.floor((y-1-LGB.MLB.cba.first)/LGB.MLB.cba.cycle);
/* ---- Japan: winter talks every year; terms for season y come from the talks at the end of y-1 ---- */
const LGB_JP=new Map();
function lgbJpTalk(y){
  if(LGB_JP.has(y))return LGB_JP.get(y);
  const B=LGB.NPB,T=B.talks,prev=y>lgbFirstY()?lgbJpTalk(y-1).terms:B.base;
  const un=lgbSeatAt('NPB','union',y),head=lgbSeatAt('NPB','head',y),hard=un.stance==='hard',owner=head.stance==='owner';
  const terms={...prev},u=lgbU('NPB','talk',y),w=lgbU('NPB','talk-item',y);
  let item=null;
  if(u<T.p*(hard?1.3:1)){
    if(w<.5&&terms.fa>7&&LGB_APPLY.fa){terms.fa--;terms.faAdult=Math.max(6,terms.faAdult-1);item='fa';}
    else if(w<.75&&terms.faIntl>8&&LGB_APPLY.faIntl){terms.faIntl--;item='faIntl';}
    else if(w>=.75&&!hard&&terms.foreign<5&&LGB_APPLY.foreign){terms.foreign++;item='foreign';}
  }
  const strike=lgbU('NPB','strike',y)<T.strike*(hard?2:1)*(owner?1.5:1);
  const o={y,d:dnum(y,T.m,T.d),item,strike,union:un.name,head:head.name,prev,terms};
  LGB_JP.set(y,o);
  return o;
}
/* the term value a rule reads for season y (base before the first agreement or for years before the game) */
function lgbTerm(lg,key,y){
  y=y??(typeof G!=='undefined'&&G?G.year:lgbFirstY());
  const B=LGB[lgbOf(lg)];
  if(!B||!(key in B.base))return null;
  if(lgbOf(lg)==='MLB'){
    const k=lgbCbaK(y);
    return k<0?B.base[key]:lgbCba(k).terms[key];
  }
  if(lgbOf(lg)==='NPB')return y<=lgbFirstY()?B.base[key]:lgbJpTalk(y-1).terms[key];
  return B.base[key];
}
/* a US lockout blocks major-league trades for every club (user and AI); extensions (35t) and winter offers (35v) would need their owners' hook */
function lgbFrozen(lg,day){
  if(lg!=='MLB'||typeof G==='undefined'||!G)return '';
  day=day??G.day;
  const C=LGB.MLB.cba,y=G.year;
  if(y<C.first||(y-C.first)%C.cycle)return '';
  const c=lgbCba((y-C.first)/C.cycle);
  return c.lock&&day>=c.lockFrom&&day<c.lockTo?'직장폐쇄 기간('+dmd(c.lockFrom)+'~'+dmd(c.lockTo-1)+')에는 빅리그 구단 간 트레이드를 할 수 없습니다.':'';
}
/* ---- decisions as one dated list (newest first), only those on or before day ---- */
function lgbEvents(lg,day,y1){
  lg=lgbOf(lg);
  if(!lg)return [];
  const B=LGB[lg],out=[],last=y1??(typeof G!=='undefined'&&G?G.year:lgbFirstY());
  const nm=lgName(lg)+' '+B.office,un=lgName(lg)+' '+B.union;
  for(const t of lgbSeats(lg,'head',last)){
    const y=t.until;
    if(y<lgbFirstY()||y>last)continue;
    const next=lgbSeats(lg,'head',y+1).find(x=>x.since===y+1),P=lgbPerson(lg,'head',next.p),cur=lgbPerson(lg,'head',t.p);
    out.push({d:dnum(y,B.el[0],B.el[1]),k:'head',t:next.p===t.p?`${nm}, ${cur.name} ${B.head} ${next.n}선 · ${y+1}~${next.until}년`:`${nm} 새 ${B.head}에 ${P.name} · ${y+1}년 1월 취임(${LGB_STANCE[P.stance].l})`});
  }
  for(const t of lgbSeats(lg,'union',last)){
    const y=t.until;
    if(y<lgbFirstY()||y>last)continue;
    const next=lgbSeats(lg,'union',y+1).find(x=>x.since===y+1);
    if(next.p===t.p)continue;
    const P=lgbPerson(lg,'union',next.p);
    out.push({d:dnum(y,11,30),k:'union',t:`${un} 새 ${B.uHead}에 ${P.name}(${LGB_STANCE[P.stance].l}) · ${y+1}년부터`});
  }
  if(lg==='MLB'){
    const C=B.cba;
    for(let k=0;C.first+C.cycle*k<=last;k++){
      const c=lgbCba(k),T=c.terms,P=c.prev;
      const what=[T.min!==P.min?`최저 연봉 ${P.min}→${T.min}만 달러`:'',T.tax!==P.tax?`경쟁균형세 기준 ${P.tax}→${T.tax}만 달러`:'',
        T.super2!==P.super2?`슈퍼 2 ${Math.round(P.super2*100)}→${Math.round(T.super2*100)}%`:''].filter(Boolean).join(' · ')||'기존 규정 유지';
      if(c.lock){
        out.push({d:c.lockFrom,k:'lock',t:`${nm} 노사협약 만료 · 구단들이 직장폐쇄 결정(빅리그 구단 간 트레이드 중단)`});
        out.push({d:c.lockTo,k:'cba',t:`직장폐쇄 ${c.lockTo-c.lockFrom}일 만에 새 노사협약 타결(${c.from}~${c.to}년) · ${what}`});
      }else out.push({d:c.signed,k:'cba',t:`${nm}·${un} 새 노사협약 합의(${c.from}~${c.to}년) · ${what}`});
    }
  }
  if(lg==='NPB'){
    for(let y=lgbFirstY();y<=last;y++){
      const j=lgbJpTalk(y),T=j.terms,P=j.prev;
      const what=j.item==='fa'?`국내 FA 자격 ${P.fa}→${T.fa}년(사회인·대학 출신 ${P.faAdult}→${T.faAdult}년)`:j.item==='faIntl'?`해외 FA 자격 ${P.faIntl}→${T.faIntl}년`:j.item==='foreign'?`외국인 1군 등록 ${P.foreign}→${T.foreign}명`:'';
      if(j.strike)out.push({d:j.d-2,k:'strike',t:`${un} 파업 결의 · 구단주 회의와 막판 협상`});
      out.push({d:j.d,k:'talk',t:what?`${nm}·${un} 협상 타결 · ${y+1}년부터 ${what}`:`${nm}·${un} 협상 · ${y+1}년 규정 현행 유지`});
    }
  }
  const D=day??Infinity;
  return out.filter(e=>e.d<=D).sort((a,b)=>b.d-a.d);
}
/* ---- one snapshot per league for screens and tests ---- */
function lgbBody(lg,y){
  const k=lgbOf(lg);
  if(!k)return null;
  y=y??(typeof G!=='undefined'&&G?G.year:lgbFirstY());
  const B=LGB[k],head=lgbSeatAt(k,'head',y),union=lgbSeatAt(k,'union',y);
  const usd=v=>v>=10000?(v/10000).toFixed(2).replace(/0$/,'')+'억 달러':v+'만 달러';
  const rules=k==='MLB'?[['최저 연봉',usd(lgbTerm(k,'min',y))],['경쟁균형세 기준',usd(lgbTerm(k,'tax',y))],['슈퍼 2 비율',Math.round(lgbTerm(k,'super2',y)*100)+'%'],['연봉조정·FA','3년·6년']]
    :k==='NPB'?[['국내 FA',lgbTerm(k,'fa',y)+'년'],['사회인·대학 출신 FA',lgbTerm(k,'faAdult',y)+'년'],['해외 FA',lgbTerm(k,'faIntl',y)+'년'],['외국인 1군 등록',lgbTerm(k,'foreign',y)+'명']]
    :[['규정 협상','없음(선수협의회 권한 약함)']];
  const cba=k==='MLB'?lgbCba(Math.max(0,lgbCbaK(y))):null;
  const day=typeof G!=='undefined'&&G?G.day:dnum(y,1,1),C=LGB.MLB.cba;
  const nextCba=k==='MLB'?(()=>{for(let j=0;j<50;j++){const c=lgbCba(j);if(c.signed>=day)return c;}return null;})():null;
  const talk=k==='NPB'?[y,y+1].map(lgbJpTalk).find(j=>j.d>=day):null;
  const upcoming=[[`${B.head} 선출`,dnum(head.until,B.el[0],B.el[1])],[`${B.uHead} 임기 끝`,dnum(union.until,11,30)],
    nextCba?['노사협약 만료',dnum(nextCba.Y,C.m,C.d)]:null,talk?['겨울 노사 협상',talk.d]:null].filter(Boolean).sort((a,b)=>a[1]-b[1]);
  return {lg:k,v:LGB_V,office:lgName(k)+' '+B.office,headT:B.head,pick:B.pick,term:B.term,head,union:{...union,title:B.uHead},
    unionName:lgName(k)+' '+B.union,uRep:B.uRep,power:B.power,rules,cba:cba&&lgbCbaK(y)>=0?{from:cba.from,to:cba.to}:k==='MLB'?{from:2022,to:2026}:null,
    frozen:lgbFrozen(k),next:head.until,upcoming,events:lgbEvents(k,typeof G!=='undefined'&&G?G.day:null,y)};
}
/* ---- school baseball bodies (no players' union: students) ---- */
const LGB_HS={
  kr:{name:'전국 학생야구 운영위원회',head:'회장',pick:'시도 협회 대의원 총회에서 선출합니다',term:4,since:2025,until:2028,renew:.4,nat:'kr',
    runs:()=>typeof GM_TOURN!=='undefined'?GM_TOURN.map(t=>t[4]):[],
    pro:'프로 구단은 지원금과 신인 드래프트로만 관여합니다'},
  jp:{name:'일본 고교야구 운영위원회',head:'회장',pick:'이사회에서 선임합니다',term:3,since:2024,until:2026,renew:.5,nat:'jp',
    runs:()=>['봄 선발 대회','여름 선수권(고시엔)','가을 지역 대회'],
    pro:'프로 구단은 학생과 직접 접촉하지 못하고, 프로 지원서를 낸 3학년만 지명 회의에서 뽑습니다'},
  us:{name:'주별 고교체육협회',head:'협회장(주마다 따로)',pick:'주마다 이사회에서 선임합니다',term:4,since:2023,until:2026,renew:.5,nat:'us',
    runs:()=>['주 선수권 대회','지역 예선'],
    pro:'프로 스카우트는 경기를 보고 면담할 수 있고, 졸업반을 드래프트에서 뽑습니다'}
};
function lgbHsRules(k){
  const R0=(lg,f)=>{ try{ return f(leagueRules(lg)); }catch(e){ return null; } };
  if(k==='kr')return [['신인 드래프트',(R0('kr',r=>r.draft.date)||'9월')+' · 고교·대학 졸업반'],['해외 구단 직행','귀국 뒤 2년 지나야 신인 드래프트'], /* the wait itself is 35_abroad ovsWait=G.year+2 (another session's file) */
    ['미국 구단 직행 제안','해마다 많아야 '+US_HS.max+'명']];
  if(k==='jp')return [['지명 회의',(R0('NPB',r=>r.draft.date)||'10월')+' · 프로 지원서 낸 학생만'],['지명 전 접촉','금지(지명 뒤 교섭)'],['사회인·대학 출신 FA',lgbTerm('NPB','faAdult')+'년']];
  return [['드래프트',(R0('MLB',r=>r.draft.date)||'7월')+' · 졸업반'],['대학 진학 뒤','3학년을 마치거나 21세가 되면 다시 지명'],['드래프트 순서','성적 역순 · 상위 '+(R0('MLB',r=>r.draft.lottery)||6)+'순위 추첨']];
}
function lgbHsSeat(k,y){
  const B=LGB_HS[k],len=B.term,S=[];let s=B.since,u=B.until,p=0,n=1;
  for(let i=0;s<=y+len&&i<200;i++){S.push({i,p,n,since:s,until:u});if(lgbU('hs',k,'keep',i)<B.renew&&n<2)n++;else{p++;n=1;}s=u+1;u=s+len-1;}
  return S;
}
const LGB_HSP=new Map();
function lgbHsPerson(k,p){
  const key=k+':'+p;
  if(LGB_HSP.has(key))return LGB_HSP.get(key);
  const prev=p>0?lgbHsPerson(k,p-1).name:'';
  const o=withRng(rngHash('lgb1219-hs',k,p),()=>{
    let name='';
    for(let i=0;i<8&&(!name||name===prev);i++)name=k==='kr'?surAt(R())+pick(GN):wpsName(LGB_HS[k].nat,new Set([prev]));
    return {name,age:ri(58,70),car:pick(['고교 감독 출신','교장 출신','지역 체육회 임원 출신','대학 감독 출신'])};
  });
  LGB_HSP.set(key,o);
  return o;
}
function lgbSchool(k,y){
  const B=LGB_HS[k];
  if(!B)return null;
  y=y??(typeof G!=='undefined'&&G?G.year:lgbFirstY());
  const S=lgbHsSeat(k,y),t=S.find(x=>x.since<=y&&y<=x.until)||S[0],first=S.find(x=>x.p===t.p),P=lgbHsPerson(k,t.p);
  const day=typeof G!=='undefined'&&G?G.day:Infinity,events=[];
  for(const x of S){
    if(x.until<lgbFirstY()||x.until>y)continue;
    const next=S.find(z=>z.since===x.until+1),N=lgbHsPerson(k,next.p),d=dnum(x.until,12,20);
    if(d<=day)events.push({d,t:next.p===x.p?`${B.name} ${N.name} 회장 연임 · ${next.until}년까지`:`${B.name} 새 회장에 ${N.name} · ${x.until+1}년 취임`});
  }
  return {k,v:LGB_V,name:B.name,headT:B.head,pick:B.pick,term:B.term,head:{...P,age:P.age+(y-first.since),since:first.since,until:t.until,n:t.n},
    runs:B.runs(),pro:B.pro,rules:lgbHsRules(k),union:null,events:events.sort((a,b)=>b.d-a.d)};
}
/* ---- news: overseas decisions go to the world wire, school body changes to the amateur wire ---- */
function lgbDaily(){
  if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0||!G||!G.ovl||G.year<lgbFirstY())return;
  const from=G.lgbN??G.day-1,to=G.day;
  if(from>=to)return;
  let any=false;
  for(const lg of Object.keys(LGB))for(const e of lgbEvents(lg,to,G.year).reverse())if(e.d>from&&e.d<=to){wire('해외',e.t);any=true;}
  for(const k of Object.keys(LGB_HS))for(const e of lgbSchool(k,G.year).events.slice().reverse())if(e.d>from&&e.d<=to){wire('아마',e.t);any=true;}
  if(any)G.lgbN=to;
}
