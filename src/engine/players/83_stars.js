/* ===== 스타 만들기: 능력치 변화 표시 · 개인 타이틀 · 타이틀 경쟁 기사 =====
   애지중지 키운 유망주가 구단 레전드가 되는 과정을 눈에 보이게 한다.
   - 능력치 변화(FM의 화살표): 우리 선수는 매달 1일 능력치를 남겨 두고, 약 6개월 전과 비교해 오른 항목·떨어진 항목을 보여 준다
   - 개인 타이틀: 정규시즌이 끝나면 홈런왕·타격왕 등 8개 부문 1위를 정해 수상 경력에 남긴다(스타성에도 반영)
   - 타이틀 경쟁: 6~9월 매달 1일, 부문별 선두 다툼 기사. 우리 선수가 선두권이면 홍보팀이 따로 알린다 */
const RS_KEEP=8; /* 매달 하나씩, 8개월 치 */
function rSnapAll(){ if(G.user==null)return; for(const p of playersOf(G.user)){ if(!p.r)continue; const s=p.rS=p.rS||[]; if(s.length&&s[s.length-1].d===G.day)continue; s.push({d:G.day,r:{...p.r}}); while(s.length>RS_KEEP)s.shift(); } }
/* 비교 기준: 150일 이상 지난 기록 중 가장 최근 것(없으면 가장 오래된 것) */
function rRef(p){ const s=p&&p.rS; if(!s||!s.length)return null; const old=s.filter(x=>G.day-x.d>=150); return old.length?old[old.length-1]:s[0]; }
function rDelta(p){ const ref=rRef(p); if(!ref||ref.d===G.day)return null; const d={}; for(const k in p.r){ if(ref.r[k]==null)continue; d[k]=p.r[k]-ref.r[k]; } return {d,from:ref.d}; }

/* 개인 타이틀 8개: [이름, 기록, 투수 여부, 낮을수록 좋은가] */
const TITLES=[['홈런왕','hr',0],['타점왕','rbi',0],['도루왕','sb',0],['타격왕','avg',0],['득점왕','r',0],['최다안타','h',0],['출루율왕','obp',0],['장타율왕','slg',0],['다승왕','w',1],['탈삼진왕','so',1],['세이브왕','sv',1],['평균자책점왕','era',1,1],['승률왕','wpct',1],['홀드왕','hld',1]]; /* KBO 개인 타이틀 14개 부문 */
function tgp(tid,y){const yy=y??G.year;if(yy===G.year&&(G.sea?.y==null||G.sea.y===yy)){const r=G.sea?.rec?.[tid],g=r?(r.w||0)+(r.l||0)+(r.t||0):0;if(g>0)return g;}const a=G.tsArch?.[yy]?.[tid];if(a?.g>0)return a.g;const H=[...(G.last?.y===yy?[G.last]:[]),...(G.history||[]).filter(h=>h.y===yy)];for(const h of H){const r=h.order?.find(r=>r.tid===tid);if(r)return (r.w||0)+(r.l||0)+(r.t||0);}return 0;} /* 현재 성적, 보관 경기 수, 그해 결산 승패 순서로 경기 수를 복원한다. */
/* KBO 9.22(a): 팀 경기 수×3.1에서 소수점 이하는 버린다. 생성 중인 새 게임 세계의 예년 규칙은 그대로. */
function titlePAReq(p,h,y){ const g=tgp(awTeamOf(p,h,y),y)||144; return WORLD_BUILD||WORLD_WINTER?Math.round(g*3.1):Math.floor(g*31/10); }
function qualPA(p,h,y){ return (h.pa||0)>=titlePAReq(p,h,y); }
function qualIP(p,h,y){ return (h.outs||0)>=(tgp(awTeamOf(p,h,y),y)||144)*3; }
function ttVal(h,k){ if(k==='avg')return h.ab?h.h/h.ab:0; if(k==='era')return h.outs?h.er*27/h.outs:99; if(k==='obp'){ const d=(h.ab||0)+(h.bb||0)+(h.hbp||0)+(h.sf||0); return d?((h.h||0)+(h.bb||0)+(h.hbp||0))/d:0; } if(k==='slg')return h.ab?((h.h||0)+(h.d||0)+2*(h.tr||0)+3*(h.hr||0))/h.ab:0; if(k==='wpct'){ const n=(h.w||0)+(h.l||0); return n?(h.w||0)/n:0; } return h[k]||0; }
function tfmt(k,v){ return k==='avg'||k==='obp'||k==='slg'||k==='wpct'?fmt3(v):k==='era'?v.toFixed(2):String(v); }
/* 리그를 떠난 선수(방출·은퇴·해외)의 보관 기록도 그해 타이틀 경쟁에 넣는다(이미 낸 성적의 자격은 남는다). 현역 목록에 있는 선수는 보관 기록을 다시 세지 않는다 */
/* 보관 기록을 선수처럼 읽는 얼굴: 모든 보관 시즌을 1군 이력으로 두어 시즌 합계·신인 자격·수비 포지션을 현역과 같은 함수로 판정한다 */
function archP(a){ const pos0=a.isP?'P':a.pos; return {id:a.id,name:a.name,isP:!!a.isP,team:null,pos:pos0,role:a.pos==='선발'?'SP':'RP',foreign:a.foreign||null,age:a.age,...(a.race?{race:a.race}:{}),...(Number.isInteger(+a.joinY)&&+a.joinY>0?{joinY:+a.joinY}:{}),...(a.dy!=null?{draft:{y:a.dy,...(a.dt!=null?{tid:a.dt}:{})}}:{}),svc:a.svc||0,...(a.psY?{psY:a.psY}:{}),...(a.ovsExp?{ovsExp:a.ovsExp}:{}),arch:a,...(a.playStyleStats?.y===G.year?{playStyleStats:a.playStyleStats}:{}),...(()=>{ const u=(a.rows||[]).filter(r=>r.up).pop(); return u?{use:{y:u.y,pos:Object.assign({},u.up),...(u.fp?{fpos:Object.assign({},u.fp),fOf:u.fOf}:{} )}}:{}; })(),hist:(a.fy!=null&&!(a.rows||[]).some(r=>r.y<=a.fy)?[{y:a.fy,lvl:'2군',pa:0}]:[]).concat((a.rows||[]).map(r=>Object.assign({lvl:'1군',pos:pos0},archFull(r))),a.preStats||[]) /* 저장 때 뺀 0인 칸을 되살린다(검수 11-09zf) */,r:new Proxy({},{get:()=>50})}; }
function archSeason(a,y){ const R=(a.rows||[]).filter(r=>r.y===y); if(!R.length)return null; const h={y,lvl:'1군'}; for(const k of ARCH_K)h[k]=sum(R.map(r=>r[k]||0)); h.war=WORLD_BUILD?sum(R.map(r=>r.war||0)):sum(R.map(r=>warRaw({...r,lvl:h.lvl},a))); if(!WORLD_BUILD)Object.defineProperty(h,'parts',{value:R.map(r=>({...r,lvl:h.lvl}))}); h.t=R[R.length-1].t;
  /* Traded players have one row per stint. Only max EV takes the maximum.
     Archived expected sums are in thousandths, as in bxMergeTot. */
  for(const r of R){
    for(const k of ['qb','qp'])if(r[k])h[k]=bxAddQ(h[k]||[],r[k]);
    for(const k of ['qg','qh','qx','qy'])if(r[k])h[k]=bxAdd(h[k]||[],r[k]);
  }
  return h;
}
function titleBoard(y,k,isP,low,award=false){ const L=[], rate=['avg','obp','slg'].includes(k), allowShort=award&&!WORLD_BUILD&&!WORLD_WINTER; const src=Object.values(G.players).map(p=>[p,null]); for(const id in (G.arch||{})){ if(G.players[id])continue; const a=G.arch[id]; if(!a||!!a.isP!==!!isP)continue; const h=archSeason(a,y); if(h)src.push([{id:a.id,name:a.name,isP:a.isP,team:null,arch:a},h]); }
  /* review 13 (12-02, #51): a two-way player's other side competes too (60 HR as DH of a pitcher). The board keeps the real player (awards reach p.aw); q (other-side face) decides qualification */
  for(const id in (G.arch||{})){ if(G.players[id])continue; const a=G.arch[id], w=a&&a.tw; if(!w||!!w.isP!==!!isP||!!a.isP===!!isP)continue; const h=archSeason(w,y); if(h)src.push([{id:a.id,name:a.name,isP:w.isP,team:null,arch:a},h]); }
  for(const p of Object.values(G.players)){ if(!p.tw||!(p.tw.hist||[]).length||!!p.isP===!!isP)continue; const h=twSeason(p,y,'1군'); if(h)src.push([p,h,twFlat(p)]); }
  for(const [p,h0,q] of src){ if(!q&&!!p.isP!==!!isP)continue; const h=h0||seasonTotal(p,y,'1군'); if(!h)continue; /* 소속·규정 기준 팀: MVP·골든글러브와 같은 '가장 많이 뛴 구단'(검수 11-09zq) */
    const short=rate?Math.max(0,titlePAReq(q||p,h,y)-(h.pa||0)):0;
    if(short&&!allowShort)continue; if(k==='era'&&!qualIP(q||p,h,y))continue; if(k==='wpct'&&(h.w||0)<10)continue;
    const v=ttVal(h,k); if(!low&&!(v>0))continue;
    /* 부족 타석은 수상 비교에서만 무안타 타수로 더한다. 실제 시즌과 수상 표시 기록은 원래 비율을 유지한다. */
    L.push({p,v,t:awClub(p,h,y),...(short?{rankV:ttVal({...h,ab:(h.ab||0)+short},k)}:{})}); }
  const val=x=>x.rankV??x.v; return L.sort((a,b)=>low?val(a)-val(b):val(b)-val(a)); }
function titleWinners(B){ if(!B.length)return []; const score=B[0].rankV??B[0].v; return B.filter(x=>Math.abs((x.rankV??x.v)-score)<1e-9); }
function seasonTitles(y){awardListFix();const before=G.titles?.[y],out=[];
  for(const [lab,k,isP,low] of TITLES){ const B=titleBoard(y,k,isP,low,true); if(!B.length)continue; const top=B[0].v, W=titleWinners(B); /* 같으면 공동 수상 */
    out.push({k:lab,stat:k,v:top,ids:W.map(x=>x.p.id),names:W.map(x=>x.p.name),tids:W.map(x=>x.t)});
    for(const x of W){ const lb=`${y} ${lab}`; if(x.p.arch){ if(!awAbroad(x.p.id,lb,x.t)){ const a=x.p.arch; (a.aw=a.aw||[]).includes(lb)||a.aw.push(lb); const r=(G.legends||[]).find(r=>(r.pid??r.id)===x.p.id); if(r&&!(r.aw||[]).includes(lb))(r.aw=r.aw||[]).push(lb);if(x.t!=null)chron('award',`${x.p.name} ${lb}`,x.p.id,x.t,{source:'award:'+lb+':'+x.p.id}); } continue; } /* 떠난 선수: 해외면 복귀 때 되살아나는 정보에, 은퇴면 보관 기록·레전드 이력에(검수 11-09zf) */const added=addAward(x.p,lb,x.t);if(added&&(G.awards?.[y]?.winter||x.p.team===G.user&&!G.unemp))x.p.mor=clamp((x.p.mor??60)+3,0,100); } }
  (G.titles=G.titles||{})[y]=out;
  const mine=out.filter(t=>t.tids.includes(G.user)&&!G.unemp);
  if(JSON.stringify(before)!==JSON.stringify(out))news('기록',`${y} 개인 타이틀${mine.length?`: ${tshort(G.user)} ${mine.length}개 부문`:''}`,out.map(t=>`${t.k} ${t.names.join('·')}(${t.tids.map(tshort).join('·')}) ${tfmt(t.stat,t.v)}`).join(' / '),mine.length?Math.min(3,mine.length):0,mine.length?{ref:mine[0].ids[mine[0].tids.indexOf(G.user)],fanW:Math.min(2,mine.length)}:undefined);
  return out; }
/* 타이틀 경쟁 기사(6~9월 1일): 가장 접전인 부문을 제목으로, 주요 4부문 선두 3명. 우리 선수가 1~2위면 홍보팀 알림 */
function titleRaceNews(){ const y=G.year; const R=[]; const hot=[];
  for(const [lab,k,isP,low] of TITLES.filter(t=>['hr','avg','w','so'].includes(t[1]))){const ranked=titleBoard(y,k,isP,low),B=ranked.slice(0,3); if(B.length<2)continue; const gap=low?B[1].v-B[0].v:B[0].v-B[1].v; const rel=gap/Math.max(1e-6,Math.abs(B[0].v)); R.push({lab,k,B,rel});
    ranked.forEach(x=>{ if(x.t!==G.user||G.unemp)return; const same=z=>Math.abs(z.v-x.v)<1e-9, rk=1+ranked.filter(z=>!same(z)&&(low?z.v<x.v:z.v>x.v)).length, co=ranked.some(z=>z!==x&&same(z));if(rk>2)return;hot.push(`${lab} ${co?'공동 ':''}${rk}위 ${x.p.name}(${tfmt(k,x.v)})${rk>1?`, 1위 ${B[0].p.name}과 ${tfmt(k,Math.abs(B[0].v-x.v))} 차`:''}`); }); } /* 동률 묶음 전체에서 공동 1·2위를 알린다. */
  if(!R.length)return; const head=[...R].sort((a,b)=>a.rel-b.rel)[0];
  news('기록',`${head.lab} 경쟁: ${head.B[0].p.name} ${tfmt(head.k,head.B[0].v)} vs ${head.B[1].p.name} ${tfmt(head.k,head.B[1].v)}`,R.map(r=>`${r.lab}: ${r.B.map(x=>`${x.p.name}(${tshort(x.t)}) ${tfmt(r.k,x.v)}`).join(', ')}`).join(' / '),hot.length?1:0);
  if(hot.length)mail('홍보팀',`우리 선수 타이틀 경쟁: ${hot[0].split(' ')[0]}`,`${hot.join('\n')}\n\n타이틀 경쟁은 선수의 스타성(관중·상품 수입)과 기분을 끌어올립니다. 언론 플레이로 더 띄울 수도 있습니다(구단 → 언론·여론 → 기자).`,{kind:'기록',acts:[{l:'기록 순위',a:'go',v:'league:rec'}]}); }

/* ===== 스타 마케팅 캠페인: 스타가 된 선수를 구단이 돈을 들여 밀어 준다 =====
   유니폼·광고 수입(스타 마케팅 수입)은 스타 파워에 비례한다. 진짜 스타에게 쓰면 비용보다 많이 벌고, 이름값이 약한 선수에게 쓰면 손해다.
   결산 연도 남은 기간만큼만 수입이 붙는다(f). 캠페인 동안 매달 기사가 나고, 팬 관심과 선수 기분이 오른다 */
const SMK=[{k:'s',l:'기본',c:100,m:.5,fan:1},{k:'m',l:'집중',c:300,m:1,fan:3},{k:'l',l:'대대적',c:600,m:1.6,fan:5}];
const fyNow=()=>(G.last&&G.last.y>=G.year)?G.year+1:G.year; /* 지금 장부가 잡히는 결산 연도(finYearEnd와 같은 기준) */
function smActive(p){ return !!(p&&p.smk&&p.smk.fy===fyNow()&&p.team===G.user&&!G.unemp); } /* 결산일이 예상보다 늦어져도 그 결산까지는 유효 */
function smEst(p,k){ const T=SMK.find(x=>x.k===k); return T&&p?Math.round(starPower(p)*14*team(G.user).market*T.m):0; } /* 1년 내내 했을 때 추가 수입 */
/* 캠페인 장부: 선수가 우리 구단을 떠나면(방출·트레이드·해외·은퇴) 그날 캠페인을 끝내고 진행한 기간 몫만 정산한다. 이후 예상 수입만 빠진다 */
function smCheck(){ const fy=fyNow(); G.smkL=(G.smkL||[]).filter(e=>e.fy===fy); for(const e of G.smkL){ if(e.end!=null)continue; const p=G.players[e.pid];
    if(p&&p.smk&&p.smk.d===e.d&&smActive(p)&&!milServing(p)&&G.user===e.tid){ e.a=smEst(p,e.k); continue; }
    e.end=G.day; if(p&&p.smk&&p.smk.d===e.d)delete p.smk; /* 입대도 이탈로 정산하고, 끝난 캠페인은 복귀해도 되살아나지 않게 */ const amt=Math.round((e.a||0)*Math.max(0,G.day-e.d)/365); if(e.tid===G.user&&!G.unemp)note('마케팅',`${e.name} 스타 마케팅이 선수 이탈로 끝났습니다. 진행한 ${G.day-e.d}일 몫 수입 ${money(amt)}은 이번 결산에 들어갑니다(이후 예상 수입은 빠짐).`); } }
function smBonus(tid){ if(tid!==G.user||G.unemp)return 0; const fy=fyNow(); const done=sum((G.smkL||[]).filter(e=>e.fy===fy&&e.end!=null&&e.tid===tid).map(e=>Math.round((e.a||0)*Math.max(0,e.end-e.d)/365)));
  return done+sum(playersOf(G.user).filter(smActive).map(p=>Math.round(smEst(p,p.smk.k)*clamp((finYearEnd()-p.smk.d)/365,0,1)))); } /* 진행 중 캠페인은 실제 결산일까지의 일수로(결산이 미뤄지면 늘어난다, 검수 11-09j) */
/* 홍보할 수 없는 선수(검수 11-17 #307): 군 복무 중이면 캠페인이 바로 끝나(smCheck) 비용만 나갔다. 장기 부상(45일 넘게, 외국인 교체와 같은 기준)이면 얼굴로 내세울 수 없다 */
function smWhy(p){ if(!p)return ''; if(typeof milServing==='function'&&milServing(p))return `${p.name}은(는) 군 복무 중이라 스타 마케팅을 할 수 없습니다(전역 뒤 가능).`; if((p.injOut||0)>45)return `${p.name}은(는) 장기 부상(${p.injOut}일)이라 스타 마케팅을 할 수 없습니다. 복귀가 가까워지면 다시 고르세요.`; return ''; }
function smStart(pid,k){ if(G.unemp)return '지금은 구단 단장이 아닙니다.'; const p=G.players[pid]; const T=SMK.find(x=>x.k===k); if(!p||p.team!==G.user||!T)return '우리 선수를 고르세요.';
  if(smActive(p))return `${p.name}은(는) 이미 스타 마케팅 중입니다(${dmd(p.smk.until)}까지).`; { const why=smWhy(p); if(why)return why; }
  const until=finYearEnd(); const f=clamp((until-G.day)/365,0,1); const est=Math.round(smEst(p,k)*f); prInit(); ledgerMe('etc',T.c); p.smk={k,d:G.day,until,f,fy:fyNow()}; (G.smkL=G.smkL||[]).push({pid:p.id,name:p.name,k,d:G.day,fy:fyNow(),a:smEst(p,k),tid:G.user}); G.pr.fan=clamp(G.pr.fan+T.fan,0,100); p.mor=clamp((p.mor??60)+2,0,100);
  news('구단',k==='l'?`${tshort(G.user)}, '${p.name}' 대대적 마케팅…도시 곳곳에 대형 광고`:k==='m'?`${tshort(G.user)}, ${p.name} 앞세운 마케팅 본격화`:`${tshort(G.user)}, ${p.name} 유니폼·굿즈 출시`,`구단이 ${p.name}(${posLabel(p)}, ${p.age}세)을(를) 얼굴로 내세운 마케팅을 시작했습니다.`,1,{ref:p.id,fanW:1});
  return `${p.name} 스타 마케팅(${T.l})을 시작했습니다. 비용 ${money(T.c)}, 이번 결산까지 추가 수입 예상 ${money(est)}${est<T.c?` (비용보다 적습니다. 스타 파워 ${starPower(p)}로는 아직 이름값이 약합니다)`:''}. 팬 관심 +${T.fan}.`; }
/* 캠페인 기간 매달(15일) 기사 */
const SM_NEWS=[p=>[`${p.name} 유니폼, 리그 판매 상위권`,`${p.name}의 이름을 단 유니폼이 구단 매장에서 가장 많이 팔렸습니다.`],p=>[`${p.name}, 스포츠음료 광고 모델 발탁`,`${p.name}이(가) 한 스포츠음료 브랜드의 새 광고 모델이 됐습니다.`],p=>[`'${p.name} 데이' 팬 사인회 매진`,`홈경기 전 열린 ${p.name} 팬 사인회 표가 하루 만에 다 팔렸습니다.`],p=>[`${p.name} 다큐멘터리 공개`,`${p.name}의 한 시즌을 따라간 구단 제작 다큐멘터리가 공개됐습니다.`]];
function smNews(){ if(G.unemp)return; prInit(); for(const p of playersOf(G.user).filter(smActive)){ const n=p.smk.n=(p.smk.n||0); const [t,b]=SM_NEWS[n%SM_NEWS.length](p); p.smk.n++; news('구단',t,b,1,{ref:p.id,fanW:1}); G.pr.fan=clamp(G.pr.fan+1,0,100); } }
/* 스타 탄생: 스타 파워 25 이상이 된 우리 선수를 그해 한 번 알린다 */
function starCheck(){ if(G.unemp||G.user==null)return; for(const p of playersOf(G.user)){ if(p.starY===G.year)continue; const s=starPower(p); if(s<25)continue; p.starY=G.year;
  news('선수',`'대세' ${p.name}…${tshort(G.user)}의 새 얼굴`,`활약과 화제성이 쌓인 ${p.name}(${posLabel(p)}, ${p.age}세)을(를) 찾는 팬과 광고주가 늘고 있습니다.`,1,{ref:p.id,fanW:1});
  if(!smActive(p))mail('마케팅팀',`${p.name}, 스타로 떠올랐습니다`,`${p.name}의 스타 파워가 ${s}입니다. 지금 스타 마케팅을 하면 이번 결산까지 추가 수입이 이 정도로 예상됩니다.\n${SMK.map(T=>`${T.l}(비용 ${money(T.c)}): 약 ${money(Math.round(smEst(p,T.k)*clamp((finYearEnd()-G.day)/365,0,1)))}`).join('\n')}\n\n아래 '스타 마케팅 보기'를 누르면 바로 정할 수 있습니다(PC는 구단 → 재정 → 선수 홍보, 휴대폰은 구단주 화면).`,{kind:'구단',ref:p.id,acts:[{l:'스타 마케팅 보기',a:'goStar',v:''}]}); } }

/* ===== 기념 유니폼(사용자 11-09: "50홈런 유니폼을 만들었더니 품절 대란") =====
   우리 선수가 대기록(시즌 50홈런·200안타·20승·40세이브, 큰 통산 이정표, 사이클링 히트 같은 리그 주요 기록)을 세우면 마케팅팀이 기념 유니폼 제작을 묻는다.
   근거: 실제 리그에서 스타 선수의 대기록 기념 유니폼이 출시 첫날 접속이 몰리고 예약만 수만 벌이 팔렸다는 보도가 있다(2024년 8~9월 언론 보도).
   게임 수치는 그보다 훨씬 보수적으로 잡은 설정값이다(실측 근거 없음): 구단 몫 한 벌 6만 원, 제작비 한 벌 4만 원 + 디자인·라이선스 2천만 원.
   다 팔아도 1만 벌이면 약 1.8억, 3만 벌이면 약 5.8억 남고(시즌 수입의 1~2% 안팎), 덜 팔리면 재고만큼 손해다.
   판매 수요는 선수 스타 파워·팬 여론·시장 규모로 정하고 운이 섞인다. 수입은 결산 '기념 유니폼 판매'(구단 이벤트 수입 G.spend.fanIn 안에서 G.spend.goods로 따로 보임), 제작비는 '팬 마케팅·구단 이벤트' */
const MEMO_Q=[1e4,3e4], MEMO_U=.06, MEMO_C=.04, MEMO_FIX=20;
function memoDemand(p){ return Math.round((2000+starPower(p)*250)*Math.sqrt(team(G.user).market)*(.6+(G.pr.fan??50)/125)/100)*100; } /* 중앙값(벌) */
function memoAsk(f,p){ if(G.unemp||p.team!==G.user||!(f.maj||['w20','sv40'].includes(f.k))||f.k==='tnh')return; const R0=G.evRecent&&G.evRecent['memo:'+p.id]; if(R0!=null&&G.day-R0<120)return; /* 한 선수는 넉 달에 한 번, 서로 다른 선수의 제안은 함께 보존 */
  const D=memoDemand(p), e=ecoIdx(); const nm=`${p.name} ${f.k==='mile'?f.txt:FEATK[f.k]||'대기록'}`;
  evNew('memo',`${nm} 기념 유니폼 만들까요?`,`${p.name}(${posLabel(p)}, ${p.age}세)이(가) ${f.txt} 기록을 세웠습니다. 마케팅팀은 기념 유니폼을 내자고 합니다.\n스타 파워 ${starPower(p)} · 팬 여론 ${Math.round(G.pr.fan)} 기준 예상 판매 약 ${D.toLocaleString('ko-KR')}벌(운에 따라 절반~1.5배). 다 팔리면 구단 몫 한 벌 ${Math.round(MEMO_U*e*100)}만 원, 남은 재고는 손해입니다.`,
    MEMO_Q.map(q=>{ const c=Math.round((MEMO_FIX+q*MEMO_C)*e), s=Math.min(q,D); return {l:`${(q/1e4)}만 벌 제작`,fx:`제작비 ${money(c)}. 예상대로 팔리면 판매 수입 ${money(Math.round(s*MEMO_U*e))}(손익 ${money(Math.round(s*MEMO_U*e)-c)}).`}; }).concat([{l:'만들지 않는다',fx:'비용도 수입도 없습니다.'}]),{ref:p.id,face:p.id,from:'마케팅팀',data:{pid:p.id,nm},def:2,exp:7}); }
/* cafe 11-24 (owner): "수신함에 기록이 너무 안나와 … 사이클링 히트·통산 1000안타 … 구단에서 축하 꽃다발도". Our player's notable record (game, season or career milestone) sends an inbox decision: club bouquet and ceremony, a congratulatory message, or nothing. Same-day records of one player share one mail. No RNG */
const FEAT_MAIL_SKIP=new Set(['hrc','gs','woh','wohr','hs','tnh','r20','ovs','srec']);
const FLOWER=[{l:'구단 축하 꽃다발·기념 시상',c:3,mor:5,fan:1,fx:'홈 경기 전 구단이 꽃다발과 기념패를 전달합니다'},{l:'단장 축하 메시지',c:0,mor:2,fan:0,fx:'단장이 직접 축하 인사를 전합니다'}];
function featMail(f,p){ if(G.unemp||!p||p.team!==G.user||typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0||FEAT_MAIL_SKIP.has(f.k))return;
  const open=(G.evs||[]).find(e=>e.k==='flower'&&!e.done&&e.data&&e.data.pid===p.id&&e.day===G.day); if(open){ if(open.data.recs.includes(f.txt))return; open.data.recs.push(f.txt); if(f.maj)open.data.maj=true; open.title=`${p.name} 기록 달성: ${open.data.recs.join(' · ')}`; const add=`\n같은 날 ${f.txt}${f.vs?` (${f.vs})`:''} 기록도 세웠습니다${f.n&&f.maj?` (리그 통산 ${f.n}번째)`:''}.`, s0=open.sit; open.sit=(s0||'')+add; const m=(G.mail||[]).find(m=>m.id===open.mid); if(m){ m.subj=open.title; if(s0&&typeof m.body==='string'&&m.body.startsWith(s0))m.body=open.sit+m.body.slice(s0.length); } return; } /* review 11-24: the merged record also goes into the mail text (before: only the subject changed, the body named the first record only) */
  const e2=ecoIdx(), opts=FLOWER.map(o=>({l:o.l,fx:`${o.fx}. ${o.c?`비용 ${money(Math.round(o.c*e2))} · `:''}선수 기분 +${o.mor}${o.fan?` · 팬 여론 +${o.fan}`:''}`})).concat([{l:'따로 챙기지 않는다',fx:'비용도 효과도 없습니다'}]);
  evNew('flower',`${p.name} 기록 달성: ${f.txt}`,`${p.name}(${posLabel(p)}, ${p.age}세)이(가) ${f.txt}${f.vs?` (${f.vs})`:''} 기록을 세웠습니다${f.n&&f.maj?` (리그 통산 ${f.n}번째)`:''}. 구단 차원에서 축하할까요?`,opts,{ref:p.id,face:p.id,from:'홍보팀',exp:7,def:opts.length-1,data:{pid:p.id,recs:[f.txt],maj:!!f.maj}}); }
/* Parity (review 11-24, CLAUDE.md: user and AI follow the same rules): an AI club (or our former club while the GM is unemployed) also congratulates its player's
   notable record, deterministically: a bouquet and ceremony for a major record (FEATMAJ), otherwise the GM's congratulatory message. Same effects and cost as the user's options.
   One per player per day like the user's mail. No RNG; off during WORLD_BUILD and before the season like featMail. */
function featAiCheer(f,p,tid){ if(!p||tid==null||p.team!==tid||(tid===G.user&&!G.unemp)||typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0||period()==='pre'||FEAT_MAIL_SKIP.has(f.k))return null;
  if(p.cheerD===G.day)return null; p.cheerD=G.day; const o=FLOWER[f.maj?0:1], cost=Math.round(o.c*ecoIdx());
  if(cost)ledger(tid,'fan',cost,{me:false,ho:'팬 마케팅·구단 이벤트'}); p.mor=clamp((p.mor??60)+o.mor,0,100); if(o.fan){ const pr=prOf(tid); if(pr)pr.fan=clamp(pr.fan+o.fan,0,100); } return o; }
/* cafe 12-16: delegated record congratulations follow G.evPol.flower; 자동 판단 = the AI clubs' rule in featAiCheer (major record → bouquet, else message) */
EVH.flower={ autoPick(e,pol){ return pol==='big'?0:pol==='msg'?1:e.data&&e.data.maj?0:1; }, pick(e,i){ const p=G.players[e.data.pid]; const o=FLOWER[i]; if(!o||!p||p.team!==G.user)return ''; const cost=Math.round(o.c*ecoIdx()); if(cost){ const S=G.spend; S.fan=(S.fan||0)+cost; } p.mor=clamp((p.mor??60)+o.mor,0,100); if(o.fan&&G.pr)G.pr.fan=clamp(G.pr.fan+o.fan,0,100);
  if(o.c){ news('구단',`${p.name}, ${e.data.recs.join(' · ')} 기념 꽃다발`,`${tname(G.user)}이(가) 홈 경기 전 ${p.name}에게 꽃다발과 기념패를 전달했습니다.`,1,{ref:p.id,fanW:1}); }
  return `${o.l}: ${p.name} 기분 +${o.mor}${cost?`, 비용 ${money(cost)}`:''}.`; } };
EVH.memo={ can(e,i){ if(i>=MEMO_Q.length)return ''; const t=team(G.user), cost=Math.round((MEMO_FIX+MEMO_Q[i]*MEMO_C)*ecoIdx()); if(b3Of(G.user)){ const f=opsFunds(G.user); return f<cost?`운영비가 부족합니다. 제작비 ${money(cost)}, 올해 운영비 남은 돈 ${money(f)}.`:''; } if(!t.indie)return ''; const cash=Math.max(0,spendable(G.user)), fan=G.spend.fan||0, etc=Math.max(0,(G.spend.etc||0)-(G.spend.trC||0)), free=cash-fan-etc; return free<cost?`독립구단 제작 자금이 부족합니다. 제작비 ${money(cost)}, 지금 쓸 수 있는 돈 ${money(Math.max(0,free))} = 영입 가능액 ${money(cash)} − 결산 때 낼 팬 마케팅·구단 이벤트 비용 ${money(fan)}${etc?` − 결산 때 낼 기타 지출 ${money(etc)}`:''}.`:''; } /* 이미 쓴 마케팅비가 결산 때 빠지는 몫을 숨기고 보유 현금만 보여 줘 '돈이 있는데 없다'로 읽혔다(제보 11-12) */, pick(e,i){ if(i>=MEMO_Q.length)return '기념 유니폼은 만들지 않았습니다.'; const p=G.players[e.data.pid]; if(!p||p.team!==G.user)return '이제 우리 선수가 아닙니다.';
  const why=this.can(e,i); if(why)return why; const q=MEMO_Q[i], ec=ecoIdx(), cost=Math.round((MEMO_FIX+q*MEMO_C)*ec), D=Math.round(memoDemand(p)*clamp(Math.exp(N(0,.35)),.5,1.5)), sold=Math.min(q,D), inc=Math.round(sold*MEMO_U*ec); const S=G.spend;
  S.fan=(S.fan||0)+cost; S.fanIn=(S.fanIn||0)+inc; S.goods=(S.goods||0)+inc; const L=G.memoL=G.memoL||[]; L.unshift({y:G.year,d:G.day,pid:p.id,name:p.name,nm:e.data.nm,q,sold,inc,cost}); if(L.length>20)L.length=20;
  const boom=D>=q*1.2, flop=sold<q*.6;
  if(boom){ G.pr.fan=clamp(G.pr.fan+3,0,100); team(G.user).pop=clamp(team(G.user).pop+.003,.4,1.6); p.mor=clamp((p.mor??60)+3,0,100); news('구단',`${e.data.nm} 기념 유니폼 품절 대란`,`출시 첫날 구단 온라인몰 접속이 몰렸고 ${q.toLocaleString('ko-KR')}벌이 금세 동났습니다. 추가 제작 요청이 이어집니다.`,2,{ref:p.id,fanW:2}); }
  else if(flop)news('구단',`${e.data.nm} 기념 유니폼, 재고 남아`,`관심에 비해 판매가 더뎌 ${(q-sold).toLocaleString('ko-KR')}벌이 남았습니다.`,0,{ref:p.id});
  else { G.pr.fan=clamp(G.pr.fan+1,0,100); news('구단',`${e.data.nm} 기념 유니폼 출시`,`기념 유니폼 ${sold.toLocaleString('ko-KR')}벌이 팔렸습니다.`,1,{ref:p.id,fanW:1}); }
  return `${q.toLocaleString('ko-KR')}벌을 만들어 ${sold.toLocaleString('ko-KR')}벌 팔았습니다${boom?'(품절 대란, 팬 여론 호전)':''}. 판매 수입 ${money(inc)}, 제작비 ${money(cost)}, 손익 ${money(inc-cost)}.`; } };
