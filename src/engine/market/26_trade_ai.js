/* ===== 전력 슬롯 비교와 추천 트레이드 ===== */
const PSLOTS=['C','1B','2B','3B','SS','LF','CF','RF','DH','SP','RP'];
const SLOTK={C:'포수','1B':'1루수','2B':'2루수','3B':'3루수',SS:'유격수',LF:'좌익수',CF:'중견수',RF:'우익수',DH:'지명타자',SP:'선발진',RP:'불펜',P:'투수'};
function slotOf(tid){ const d=depth(tid); const o={}; for(const k of PSLOTS.slice(0,9)){ const p=d.ln[k]; o[k]={ps:p?[p]:[],v:p?posScore(p,k):30}; }
  const sp=d.sp.slice(0,5), rp=d.pen.slice(0,4); o.SP={ps:sp,v:sp.length?avg(sp.map(spV))*(Math.min(5,sp.length)/5):30}; o.RP={ps:rp,v:rp.length?avg(rp.map(penV)):30}; return o; }
let _slC={k:null};
/* 리그 주전 평균 능력(커뮤니티 건의 11-11: 어느 정도면 주전감인지 기준): 10개 구단 지금 뎁스의 주전(야수 9자리·선발 5명·불펜 상위 4명) 종합 평균 */
let _lsaC={v:null,k:null};
function lgStartAvg(){ const L=leagueSlots(); if(_lsaC.k===L)return _lsaC.v; const out={}; for(const k of PSLOTS){ const v=L.flatMap(s=>s[k].ps).map(ovr); out[k]=v.length?avg(v):null; }
  const grp=ks=>{ const v=L.flatMap(s=>ks.flatMap(k=>s[k].ps)).map(ovr); return v.length?avg(v):null; }; out.BAT=grp(PSLOTS.slice(0,9)); out.ALL=grp(PSLOTS); _lsaC={k:L,v:out}; return out; }
function teamStartAvg(tid,k){ const s=leagueSlots()[tid]; if(!s)return null; const ks=k==='BAT'?PSLOTS.slice(0,9):[k]; const v=ks.flatMap(x=>s[x].ps).map(ovr); return v.length?avg(v):null; }
function slotStartAvgOf(p){ if(!p)return null; const k=p.isP?(isSPr(p)?'SP':'RP'):p.pos; return PSLOTS.includes(k)?k:null; }
/* 성능: AI 작업 하나(aiTradeTry·aiOffer) 동안은 리그 자리표 열쇠(모든 선수)를 한 번만 만든다. 그 사이 날짜·트레이드 수·이동 기록(mvN)이 바뀌면(거래 성사) 다시 만든다 */
let _slHold=null;
function slotsHold(fn){ if(_slHold)return fn(); _slHold={g:null}; try{ return fn(); }finally{ _slHold=null; } }
function leagueSlots(){ const k0=G.year+':'+G.day+':'+(G.trades||[]).length+':'+(G.mvN||0); const H=_slHold; if(H&&H.g===G&&H.k0===k0)return H.v; const v0=leagueSlotsKeyed(k0); if(H){ H.g=G; H.k0=k0; H.v=v0; } return v0; }
function slotsRosterKey(){ return viewMemo('srk',slotsRosterKey0); }
function slotsRosterKey0(){ let a=2166136261>>>0, b=5381, n=0; const mx=v=>{ a=Math.imul(a^v,16777619)>>>0; b=(Math.imul(b,33)+v)>>>0; }; const PL=apList()||Object.values(G.players); for(let q=0;q<PL.length;q++){ const p=PL[q]; const tm=p.team; if(!(tm!=null&&tm>=0))continue; const pid=p.id; if(typeof pid==='number')mx(pid|0); else { const s=String(pid); for(let i=0;i<s.length;i++)mx(s.charCodeAt(i)); } mx(58); mx(tm|0); const r=p.role; if(r){ for(let i=0;i<r.length;i++)mx(r.charCodeAt(i)); } mx((p.e1?1:0)|(p.injOut>0?2:0)|64); n++; } return n+'#'+a.toString(36)+'.'+b.toString(36); } /* 성능: 예전 열쇠는 모든 선수를 이어 붙인 긴 문자열(수만 자)을 부를 때마다 만들었다. 같은 내용을 두 개의 32비트 해시로 줄인다(안정화 점검: 후반 시즌 트레이드 평가가 느려짐) */
function leagueSlotsKeyed(k0){ const k=k0+':'+slotsRosterKey()+':'+JSON.stringify(G.lineup||{})+':'+JSON.stringify(G.prole||{})+':'+JSON.stringify(G.rotOrd||G.rot||null); /* 보직·엔트리·라인업·투수 기용 계획이 바뀌면 다시 계산 */ if(_slC.k===k&&_slC.g===G)return _slC.v; /* 모든 구단 선수·세이브가 바뀌면 다시(상대 에이스 부상 반영, 검수 11-09zh) */ const v=G.teams.map(t=>slotOf(t.id)); _slC={k,v,g:G}; return v; }
/* 트레이드 마감 주간: 사는 구단(상위권의 약한 자리)과 파는 구단(하위권의 베테랑) 루머 */
function deadlineRumors(quiet){ const st=standingsNow(), sp=raceOn(), RI=t=>sp&&raceInfo(t)||null; /* two leagues (plan stage 4): buyers hold a playoff seed of their league, sellers are out of it at 7+ on the 10-club scale; one league: top 5 / 7th and below */ const buyers=(sp?st.filter(x=>{ const r=RI(x.tid); return r?r.in:false; }):st.slice(0,5)).map(x=>x.tid).filter(t=>t!==G.user); const sellers=(sp?st.filter(x=>{ const r=RI(x.tid); return r?!r.in&&r.r10>=7:false; }):st.slice(6)).map(x=>x.tid).filter(t=>t!==G.user);
  const L=[]; for(const t of buyers.slice(0,3)){ const rk=slotRanks(t); const weak=PSLOTS.filter(k=>k!=='DH').sort((a,b)=>rk[b].rank-rk[a].rank)[0]; if(weak&&slotQ(rk[weak].rank)>=6)L.push(`${tshort(t)}(${raceTxt(t,st.findIndex(x=>x.tid===t)+1)})은(는) ${SLOTK[weak]} 보강을 노립니다`); }
  for(const t of sellers.slice(0,3)){ const v=domestic(t).filter(p=>p.age>=29&&ovr(p)>=54&&!aiKeepingMid(team(t),p)&&tradeEligible(p,{foreign:false,joinY:false,healthy:false,recent:'mv'})).sort((a,b)=>ovr(b)-ovr(a))[0]; if(v){ if(!v.aiListed){v.aiLd=G.day;v.aiWhy='deadline';} else if(!Number.isFinite(v.aiLd))v.aiLd=G.day; v.aiListed=true; L.push(`${tshort(t)}은(는) ${v.name}(${posLabel(v)}, ${v.age}세)을(를) 시장에 내놓을 수 있습니다`); } }
  if(!L.length)return; news('트레이드',`트레이드 마감 앞두고 시장 꿈틀`,L.join('. ')+'.',0); if(!quiet)note('트레이드',`마감 주간 시장 소식: ${L.join('. ')}. 트레이드 → 추천·선수 찾기에서 그 구단을 살펴보세요.`); }
/* 마감 2주 전: 단장이 올해 방향(보강·유지·정리)을 정한다. 순위와 남은 경기로 부단장이 상황을 정리해 준다 */
function deadlineDecision(){ if(G.dline&&G.dline.y===G.year)return; const st=standingsNow(); const rk=st.findIndex(x=>x.tid===G.user)+1; const r=G.sea.rec[G.user]; const gb5=(()=>{ const f=st[4]; return ((f.w-f.l)-(r.w-r.l))/2; })(), ri=raceOn()?raceInfo(G.user):null, rkT=raceTxt(G.user,rk); /* two leagues (plan stage 4): league place and the gap to the league's playoff line */
  const vets=domestic(G.user).filter(p=>p.age>=30&&ctrlYears(p)<=1&&ovr(p)>=52&&!p.ys).sort((a,b)=>ovr(b)-ovr(a)).slice(0,3);
  const sit=`${r.w}승 ${r.l}패로 ${rkT}입니다. ${ri?(ri.in?`가을야구 안쪽입니다(가장 가까운 추격 구단과 ${(ri.gbCut||0).toFixed(1)}경기 차).`:`가을야구 마지막 자리와 ${(ri.gbCut||0).toFixed(1)}경기 차입니다.`):rk<=5?`가을야구 안쪽입니다(6위와 ${(((r.w-r.l)-(st[5].w-st[5].l))/2).toFixed(1)}경기 차).`:`5위와 ${gb5.toFixed(1)}경기 차입니다.`} 7월 31일 트레이드 마감 전에 올해 방향을 정해 주세요. ${vets.length?`계약이 올해로 끝나는 베테랑: ${vets.map(p=>`${p.name}(${posLabel(p)}, ${p.age}세)`).join(', ')}.`:''}`;
  evNew('dline',`트레이드 마감 방향: ${rkT}`,sit,[
    {l:'보강한다',fx:'부단장이 약한 자리 보강안을 바로 올립니다. 팬 여론 조금 호전. 성적 우선 구단주는 반기지만, 유망주를 내줄 각오가 필요합니다.'},
    {l:'지금 전력으로 간다',fx:'변화 없이 시즌을 이어갑니다.'},
    {l:'정리한다',fx:`올해 계약이 끝나는 베테랑을 급매물로 내놓습니다. 팬 여론 악화. 수익 우선 구단주는 반깁니다.`}],{from:'부단장',data:{rk,vets:vets.map(p=>p.id)},def:1,exp:7}); }
EVH.lead=EVH_LEAD;
EVH.dline={ pick(e,i){ const t=team(G.user); G.dline={y:G.year,mode:['buy','hold','sell'][i]};
  if(i===0){ G.pr.fan=clamp(G.pr.fan+2,0,100); if(t.owner==='win')trustUp(t,1,'ev'); /* owner 12-03: was +2 */ let L=[]; try{ L=tradeSuggest(true).slice(0,3); }catch(err){}
    if(L.length)mail('부단장','마감 보강안',`보강 방향으로 정리했습니다. 상대가 받아들일 만한 조건입니다.\n\n${L.map(x=>{ const q=G.players[x.id]; return q?`${SLOTK[x.k]||''} 보강: ${q.name}(${tshort(x.tid)}, ${posLabel(q)}) 영입 · 내줄 선수 ${x.give.map(id=>G.players[id]?G.players[id].name:'').join(', ')}`:''; }).filter(Boolean).join('\n')}\n\n홈의 전력 요약이나 트레이드 센터에서 바로 제안할 수 있습니다.`,{kind:'트레이드',imp:true,acts:[{l:'트레이드 센터',a:'go',v:'trade:market'}]});
    return `팬 여론 조금 호전.${t.owner==='win'?' 구단주 신뢰 조금 상승.':''} ${L.length?`부단장이 보강안 ${L.length}건을 올렸습니다(소식함 '마감 보강안').`:'지금은 상대가 받아들일 만한 보강안이 없습니다. 트레이드 센터에서 직접 찾아보세요.'}`; }
  if(i===1)return '현재 전력으로 시즌을 이어갑니다.';
  const ids=(e.data.vets||[]).filter(id=>G.players[id]&&G.players[id].team===G.user); for(const id of ids){ const p=G.players[id]; p.listed=true; p.urgent=true; }
  G.pr.fan=clamp(G.pr.fan-3,0,100); if(t.owner==='profit')trustUp(t,1,'ev'); /* owner 12-03: was +2 */
  return `${ids.length?ids.map(id=>G.players[id].name).join(', ')+'을(를) 급매물로 내놓았습니다. ':''}팬 여론 악화.${t.owner==='profit'?' 구단주 신뢰 조금 상승.':''}`; } };
/* plan stage 8: slot-rank thresholds (>=6, >=8 ...) were tuned for 10 clubs. In a split league (16-20 clubs) slotQ puts a rank on the 10-club scale
   for those decisions; displays keep the plain rank. Single league: slotQ(r)===r. */
function slotQ(r){ if(r==null||!(typeof lg2Split==='function'&&lg2Split()))return r; const n=G.teams.length; return n>10?Math.max(1,Math.ceil(r*10/n-1e-9)):r; }
function slotRanks(tid){ const L=leagueSlots(); const out={}; for(const k of PSLOTS){ const vs=L.map((s,i)=>({i,v:s[k].v})).sort((a,b)=>b.v-a.v); out[k]={rank:vs.findIndex(x=>x.i===tid)+1,v:L[tid][k].v,ps:L[tid][k].ps}; } return out; }
function rankWith(k,v){ return leagueSlots().filter((s,i)=>i!==G.user&&s[k].v>v).length+1; }
function myCoreIds(){ const d=depth(G.user); return new Set([...d.start,...d.sp.slice(0,3),...d.pen.slice(0,1)].map(p=>p.id)); }
function buildPackage(t,p,core){ if(hasNtc(p))return null; /* 최종 제출 자격과 값은 tradeCtrOk가 공통으로 판정한다. */
  const pool=domestic(G.user).filter(q=>!core.has(q.id)&&postOpenToTrade(q)&&tradeEligible(q,{foreign:false})).map(q=>({q,v:tval(t,q,'in')})).filter(x=>x.v>.2).sort((a,b)=>a.v-b.v);
  /* 옛 기본 요구치를 문턱으로 쓰면 비주전·보강 할인으로 성사되는 안을 버린다. 값은 후보 순서에만 쓰고 각 안은 실제 제출 검사로 확인한다. */
  const C=[]; for(let i=0;i<pool.length;i++){ C.push({give:[pool[i].q.id],v:pool[i].v}); for(let j=i+1;j<pool.length;j++)C.push({give:[pool[i].q.id,pool[j].q.id],v:stackIn([pool[i].v,pool[j].v])+.6}); }
  C.sort((a,b)=>a.v-b.v||a.give.length-b.give.length);
  for(const c of C){ if(!tradeRosterFits(G.user,c.give.length,1))continue; if(tradeCtrOk(t.id,{give:c.give,get:[p.id],cash:0}))return c.give; } return null; }
function tsugValid(s){ const p=G.players[s.id]; return !!(p&&p.team===s.tid&&Array.isArray(s.give)&&tradeCtrOk(s.tid,{give:s.give,get:[s.id],cash:0})); }
/* 조건부 영입 요청: 자리·유형·나이·연봉 조건으로 스카우트가 후보를 추린다. 능력 순이 아니라 조건과 팀 사정으로 설명한다 */
const RTYPE={now:'즉시 전력',cheap:'저비용',grow:'성장형'};
function recruitReport(c){ const k=c.k; const rk=slotRanks(G.user)[k]; const d=depth(G.user); const core=myCoreIds();
  const base=k==='SP'?(d.sp.slice(0,5).length<5?30:Math.min(...d.sp.slice(0,5).map(spV))):k==='RP'?(d.pen.slice(0,4).length<4?30:Math.min(...d.pen.slice(0,4).map(penV))):rk.v;
  const fits=p=>k==='SP'?p.isP&&isSPr(p):k==='RP'?p.isP:!p.isP&&(p.pos===k||subsOf(p).includes(k));
  const scan=(base,ref)=>{ const C=[]; for(const t of G.teams){ if(t.id===G.user)continue; for(const p of domestic(t.id)){ if(!tradeEligible(p,{foreign:false,healthy:c.type!=='grow',ntc:false,faLock:false,recent:false})||!fits(p))continue; /* 다친 선수는 즉시 전력·저비용 후보가 아니다(검수 11-09w) */ if(c.age&&p.age>c.age)continue; if(c.sal&&p.sal>c.sal)continue;
      const now=slotGain(k,p)-base; const rp=scoutReport(p); const fut=(rp.ofp??rp.cur)-ref;
      let sc=c.type==='now'?now:c.type==='cheap'?now-p.sal/150:(p.age<=25?fut*1.2+(25-p.age)*.6:-99);
      if(c.type!=='grow'&&now<1)continue; if(c.type==='grow'&&(p.age>25||fut<2))continue; C.push({p,t,now,fut,rp,sc}); } } return C; };
  let C=scan(base,rk.v||40), bkUp=false;
  if(!C.length){ /* 이미 리그 최상위 자리여도 백업·미래 자원은 추천한다(커뮤니티 피드백 11-07): 주전 대신 우리 두 번째 선수, 성장형은 리그 평균 주전(50) 기준 */
    const mine=domestic(G.user).filter(q=>!q.ys&&fits(q)).map(q=>slotGain(k,q)).sort((a,b)=>b-a); const n0=k==='SP'?5:k==='RP'?4:1; C=scan(mine[n0]??30,50); bkUp=C.length>0; }
  C.sort((a,b)=>b.sc-a.sc); const out=[]; const open=tradeOpen();
  const fl=[]; for(const x of C.slice(0,30)){ if(out.length>=3)break; const give=open?buildPackage(x.t,x.p,core):null; if(open&&!give){ fl.push(x); continue; }
    const why=[]; const r1=k==='SP'||k==='RP'?null:rankWith(k,slotGain(k,x.p));
    if(bkUp&&c.type!=='grow')why.push(`우리 ${SLOTK[k]}는 이미 리그 ${rk.rank}위라 주전을 바꿀 후보는 없습니다. 주전 뒤를 받칠 백업으로 지금 2번째 선수보다 ${Math.round(x.now)}만큼 낫습니다.`); else if(c.type==='now')why.push(`지금 우리 ${SLOTK[k]}보다 ${Math.round(x.now)}만큼 낫습니다${r1?`(리그 ${rk.rank}위 → ${r1}위)`:''}.`);
    if(c.type==='cheap'&&!bkUp)why.push(`연봉 ${money(x.p.sal)}으로 우리 ${SLOTK[k]}보다 ${Math.round(x.now)}만큼 낫습니다.`);
    if(c.type==='grow')why.push(`${x.p.age}세, ${x.rp.ofp!=null?`${potTier(potVal(x.rp),x.rp.cur).l}(${x.rp.who||'스카우트'} 전망)`:'잠재력은 아직 관찰이 부족합니다'}. 지금 능력 ${dvG(x.rp.cur,x.rp.exact)}.`);
    const h=curLine(x.p); if(h)why.push(x.p.isP?(h.outs?`${yrTag(h)} ${ipStr(h.outs)}이닝 ERA ${pRate(h).era.toFixed(2)}`:''):(h.pa?`${yrTag(h)} ${h.pa}타석 OPS ${fmt3(bRate(h).ops)}`:''));
    if(x.p.listed||x.p.aiListed)why.push(`${tshort(x.t.id)}이(가) 트레이드 매물로 내놓은 선수입니다.`);
    const cost=`연봉 ${money(x.p.sal)} · ${ctText(x.p)}`;
    const cur=k==='SP'?d.sp[4]:k==='RP'?d.pen[3]:d.ln?d.ln[k]:null; const push=cur&&cur.id!==x.p.id?cur:null;
    const blk=playersOf(G.user).filter(q=>!q.foreign&&q.age<=24&&fits(q)&&(scoutReport(q).ofp||0)>=52).sort((a,b)=>(scoutReport(b).ofp||0)-(scoutReport(a).ofp||0))[0]||null;
    out.push({id:x.p.id,tid:x.t.id,give:give||[],why:why.filter(Boolean),cost,push:push?push.id:null,blk:blk?blk.id:null,k}); }
  let hint=''; if(!out.length){ const TN=RTYPE[c.type]||'요청'; const lim=[c.age?`${c.age}세 이하`:'',c.sal?`연봉 ${money(c.sal)} 이하`:''].filter(Boolean).join('·');
    if(!C.length){ hint=c.type==='grow'?`25세 이하이면서 우리 ${SLOTK[k]}보다 크게 자랄 것으로 보이는 선수가 다른 구단에 없습니다${lim?`(${lim} 조건 포함)`:''}. 관찰을 이어가며 겨울에 다시 보겠습니다.`
        :`지금 우리 ${SLOTK[k]}(리그 ${rk.rank}위)보다 나은 선수가 다른 구단에 없습니다${lim?`(${lim} 조건 포함)`:''}.${slotQ(rk.rank)<=3?' 이미 리그 상위권 자리라 보강 여지가 작습니다.':lim?' 조건을 하나 풀면 후보가 생길 수 있습니다.':''}`; }
    else if(!open){ hint=`${TN} 후보 ${C.length}명은 있지만 지금은 트레이드 기간이 아닙니다.`; }
    else { const x=fl[0]; const nmx=`${x.p.name}(${tshort(x.t.id)})`; const g2=buildPackage(x.t,x.p,new Set()); const coreIn=g2?g2.filter(id=>core.has(id)).map(id=>G.players[id]&&G.players[id].name).filter(Boolean):[];
      hint=`${TN} 후보 ${C.length}명은 있습니다(예: ${nmx}). 하지만 우리 핵심 선수를 빼고는 상대 요구를 맞출 수 없습니다.${coreIn.length?` ${coreIn.join(', ')}을(를) 넣으면 ${tshort(x.t.id)}이(가) 검토합니다.`:' 핵심 선수를 넣어도 맞추기 어렵습니다.'}${C.length>1?` 다른 후보 ${Math.min(C.length,30)-1}명도 같은 이유로 묶음이 맞지 않았습니다.`:''}`; } }
  return {list:out,hint,open,rank:rk.rank}; }
function slotGain(k,p){ return k==='SP'?spV(p):k==='RP'?penV(p):posScore(p,k); }
/* 렉 제보(카페 11-20 야구왕 "추천받기를 누르면 화면이 멈춘다"): 후보 거래마다 evalTrade가 리그 자리표 열쇠(slotsRosterKey: 모든 소속 선수 해시)를 새로 만들어
   후반 시즌(2032년 저장)에 첫 추천이 24초 걸렸다. findPackages처럼 한 번의 추천 동안 자리표·선수단 계산을 한 번만 한다(결과·난수 동일) */
function tradeSuggest(force,only){ if(_rosM)return tradeSuggest0(force,only); rosterMemoOn(); try{ return slotsHold(()=>tradeSuggest0(force,only)); } finally{ rosterMemoOff(); } }
function tradeSuggest0(force,only){ if(!tradeOpen())return [];
  const key='v5:'+(G.trades||[]).length+':'+(only||'')+':'+playersOf(G.user).map(p=>p.id).reduce((a,b)=>(a*31+b)%1000003,7);
  if(!force&&G.tsug&&G.tsug.key===key&&G.tsug.day>G.day-7){ const L=G.tsug.list.filter(tsugValid); if(L.length||G.tsug.day===G.day)return L; }
  const rk=slotRanks(G.user); const d=depth(G.user); const core=myCoreIds(); const seed=(G.tsugN=(G.tsugN||0)+(force?1:0));
  const needs=(only?[only]:PSLOTS.filter(k=>k!=='DH')).map(k=>({k,...rk[k]})).filter(x=>only||slotQ(x.rank)>=5).sort((a,b)=>b.rank-a.rank).slice(0,3);
  let out=[];
  for(const nd of needs){ const k=nd.k; const cands=[];
    const base=k==='SP'?(d.sp.slice(0,5).length<5?30:Math.min(...d.sp.slice(0,5).map(spV))):k==='RP'?(d.pen.slice(0,4).length<4?30:Math.min(...d.pen.slice(0,4).map(penV))):nd.v;
    for(const t of G.teams){ if(t.id===G.user)continue; for(const p of domestic(t.id)){ if(!tradeEligible(p,{foreign:false,joinY:false,ntc:false,faLock:false}))continue;
      if(k==='SP'){ if(!p.isP||!isSPr(p))continue; } else if(k==='RP'){ if(!p.isP)continue; } else { if(p.isP||(p.pos!==k&&!subsOf(p).includes(k)))continue; }
      const up=slotGain(k,p)-base; if(up<3)continue; cands.push({p,t,up:up+hn('ts'+seed,p.id)*1.5}); } }
    cands.sort((a,b)=>b.up-a.up); let n=0;
    for(const c of cands.slice(0,24)){ if(n>=(only?3:1))break; if(out.some(x=>x.id===c.p.id))continue; const pk=buildPackage(c.t,c.p,core); if(!pk)continue;
      const U=team(G.user); const ud=stackIn([tval(U,c.p,'in')])-sum(pk.map(id=>tval(U,G.players[id],'out'))); if(ud<-4)continue;
      const nv=k==='SP'||k==='RP'?null:slotGain(k,c.p); out.push({k,id:c.p.id,tid:c.t.id,give:pk,rank0:nd.rank,rank1:nv!=null?rankWith(k,nv):null}); n++; } }
  /* 최근 1군 성적이 바닥인 선수는 추천하지 않는다(표본 100타석·30이닝 이상) */
  const badRecent=q=>{ const y=G.year; const h=seasonTotal(q,y,'1군'); const h0=seasonTotal(q,y-1,'1군'); const x=h&&(q.isP?h.outs>=90:h.pa>=100)?h:h0&&(q.isP?h0.outs>=90:h0.pa>=100)?h0:null; if(!x)return false; return q.isP?pRate(x).era>=6.5:bRate(x).ops<.6; };
  out=out.filter(s=>{ const q=G.players[s.id]; return q&&!badRecent(q); });
  G.tsug={day:G.day,key,list:out}; return out; }
/* 잦은 트레이드는 선수단을 흔든다 */
function churnCheck(){ const n=(G.trades||[]).filter(t=>t.d!=null&&t.d>G.day-30&&!t.ed&&(t.me==null||t.me===G.user)) /* ed: editor trade (22v) */ /* 지금 구단이 한 거래만(검수 11-08c) */.length; if(n<3)return;
  G.form={until:G.day+14,b:-.5}; const m=G.mgr[G.user]; if(m)m.rel=clamp(m.rel-3,0,100); for(const p of playersOf(G.user))p.mor=clamp((p.mor??60)-2,0,100);
  news('선수',`${tshort(G.user)}, 한 달 새 트레이드 ${n}건… 선수단 어수선`,`잇단 트레이드로 선수들 사이에 "다음은 누구냐"는 말이 나옵니다.`,-1);
  stop('감독',`한 달 사이 트레이드가 ${n}건입니다. 선수단이 어수선해 2주간 팀 분위기가 떨어지고, 감독과 선수들도 불편해합니다.`); }
function findPackages(pid){ if(_rosM)return findPackages0(pid); rosterMemoOn(); try{ return slotsHold(()=>findPackages0(pid)); } finally{ rosterMemoOff(); } } /* 묶음 찾기는 평가만 한다: 명단·리그 자리표를 한 번만 계산(성능 11-18) */
function findPackages0(pid){ const p=G.players[pid]; if(!p||p.team==null||p.team===G.user)return []; const t=team(p.team); const out=[]; const used=new Set(); let core=myCoreIds();
  for(let i=0;i<4&&out.length<3;i++){ const ex=new Set([...core,...used]); const pk=buildPackage(t,p,ex); if(!pk){ if(core.size){ core=new Set(); continue; } break; } out.push(pk); pk.forEach(id=>used.add(id)); }
  return out; }
function marketFor(pid){ const p=G.players[pid]; if(!p||hasNtc(p))return []; /* 거부권 선수는 보낼 수 없다(검수 11-09w) */ const out=[]; const U=team(G.user);
  for(const T of G.teams){ if(T.id===G.user)continue; const v=tval(T,p,'in'); const budget=v-tradeNeed(T,v*.6); if(budget<1)continue; const give=pickPackage(T.id,budget,'any'); if(!give||tradeCool(T.id,give))continue; if(!evalTrade(T.id,[pid],give).ok)continue;
    out.push({tid:T.id,give,u:stackIn(give.map(id=>tval(U,G.players[id],'in')))}); }
  return out.sort((a,b)=>b.u-a.u).slice(0,4); }
function sellSuggest(){ const core=myCoreIds(); const cont=G.teams.filter(t=>t.id!==G.user);
  return domestic(G.user).filter(p=>!p.listed&&postOpenToTrade(p)&&!core.has(p.id)&&p.age>=26&&tradeEligible(p,{foreign:false,ntc:false,faLock:false})).map(p=>{ let best=null; for(const t of cont){ const tv=tval(t,p,'in'); const v=tv-tradeNeed(t,0); if(!best||v>best.v)best={t,v}; } return {p,v:best?best.v:0,t:best&&best.t}; })
    .filter(x=>x.v>=1.5).sort((a,b)=>b.v-a.v).slice(0,3); }

