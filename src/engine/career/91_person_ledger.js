/* ===== 인물 이력부 (장기 기획 11-11) =====
   선수→코치→감독→단장으로 이어지는 한 사람의 경력을 한곳에 남긴다. 기존 기록(선수 시즌 기록·은퇴 보관·OB·역대 단장)은 그대로 쓰고,
   빠져 있던 것만 G.plog에 영구히 쌓는다: 이적(이적 기록 p.tLog는 2년만 남는다), 감독·코치·단장 부임/퇴임, 은퇴 뒤 진로.
   - 사람 키: 선수 출신은 'pl:선수ID'(코치가 OB면 OB의 fid), 감독 'mgr:ID', 코치 'staff:ID', AI 단장 'gm:ID', 내 단장 'me:계보'.
   - 부임/퇴임은 날마다 각 구단 자리 주인을 비교해 바뀐 것만 적는다(채용·경질 경로가 많아 함수마다 걸지 않는다) */
const PL_MAX=60; /* 한 사람당 줄 상한 */
function plogInit(){ return G.plog=G.plog||{p:{},n:{},seat:null}; }
function plogAdd(key,e){ if(!key)return; const L=plogInit(); const A=L.p[key]=L.p[key]||[]; A.push({y:G.year,d:G.day,...e}); if(A.length>PL_MAX)A.splice(0,A.length-PL_MAX); }
function plogName(key,n){ if(key&&n)plogInit().n[key]=n; }
function plKeyCoach(c){ if(!c)return null; const ob=c.ob!=null?(G.ob||[]).find(o=>o.id===c.ob):null; return ob&&typeof ob.fid==='number'?'pl:'+ob.fid:'staff:'+c.id; }
function plKeyMgr(m){ if(!m)return null; return m.fid!=null?'pl:'+m.fid:'mgr:'+m.id; }
/* 지금 자리 주인: {구단:자리 → {key,name}} */
function plSeats(){ const S={}; for(const t of G.teams){ const m=G.mgr&&G.mgr[t.id]; if(m&&!m.interim)S[t.id+':mgr']={key:plKeyMgr(m),name:m.name};
    const C=G.coach&&G.coach[t.id]; if(C)for(const r in C){ const c=C[r]; if(c&&typeof c==='object'&&c.id!=null)S[t.id+':c:'+r]={key:plKeyCoach(c),name:c.name}; }
    if(t.id===G.user&&!G.unemp){ try{ S[t.id+':gm']={key:'me:'+legMeK(),name:legMeName()}; }catch(e){} } else if(t.gm&&!t.gm.interim)S[t.id+':gm']={key:'gm:'+t.gm.id,name:t.gm.name}; }
  return S; }
function plRoleL(seat){ const r=seat.split(':').slice(1); return r[0]==='mgr'?'감독':r[0]==='gm'?'단장':(CROLE[r[1]]||{}).l||'코치'; }
function plogDaily(){ const L=plogInit(); const now=plSeats(); if(!L.seat){ L.seat={}; for(const s in now){ L.seat[s]=now[s]; plogName(now[s].key,now[s].name); } return; } /* 처음: 지금 상태만 기억(이전 이력은 모른다) */
  const seen=new Set([...Object.keys(L.seat),...Object.keys(now)]);
  for(const s of seen){ const a=L.seat[s], b=now[s]; if(a&&b&&a.key===b.key)continue; const tid=+s.split(':')[0], role=plRoleL(s);
    if(a)plogAdd(a.key,{k:'end',role,tid}); if(b){ plogAdd(b.key,{k:'start',role,tid}); plogName(b.key,b.name); } if(b)L.seat[s]=b; else delete L.seat[s]; } }
/* 선수 이동·은퇴 진로(영구) */
function plogMove(p,from,to,type){ if(!p||p.foreign||from===to)return; plogName('pl:'+p.id,p.name); plogAdd('pl:'+p.id,{k:'move',f:from??null,t:to??null,why:type||''}); }
function plogRetire(p,path){ if(!p)return; plogName('pl:'+p.id,p.name); plogAdd('pl:'+p.id,{k:'retire',tid:p.team??p.relT??null,path:path||null}); }
/* 한 사람의 이력 줄(오래된 순): 선수 시즌(구단별로 묶음)·이적·은퇴·지도자/프런트 */
function personTimeline(key){ const out=[]; const L=plogInit(); const A=L.p[key]||[];
  if(key&&key.startsWith('pl:')){ const id=+key.slice(3), p=G.players[id]||(G.arch&&G.arch[id]?archP(G.arch[id]):null);
    if(p){ const rows=(p.hist||[]).filter(h=>h.src!=='import'&&h.lvl==='1군'&&!h.y2).sort((a,b)=>a.y-b.y); let cur=null; for(const h of rows){ if(cur&&cur.tid===h.t&&h.y<=cur.y1+1){ cur.y1=h.y; cur.war+=warOf(h,p)||0; continue; } cur={y0:h.y,y1:h.y,tid:h.t,war:warOf(h,p)||0}; out.push({y:h.y,k:'play',ref:cur}); }
      for(const x of out)if(x.k==='play'){ const c=x.ref; x.t=`선수 · ${tshort(c.tid,c.y0)} ${c.y0===c.y1?c.y0:c.y0+'~'+c.y1} (1군 WAR ${c.war.toFixed(1)})`; }
      for(const a of (p.aw||[]).slice(-12))out.push({y:+String(a).slice(0,4)||null,k:'award',t:`수상 · ${a}`}); } }
  for(const e of A){ if(e.k==='move')out.push({y:e.y,k:'move',t:`${e.why||'이동'} · ${e.f!=null?tshort(e.f,e.y):'무소속'} → ${e.t!=null?tshort(e.t,e.y):'무소속'}`});
    else if(e.k==='retire')out.push({y:e.y,k:'retire',t:`현역 은퇴${e.tid!=null?' · '+tshort(e.tid,e.y):''}${e.path?' · 진로: '+({coach:'지도자',scout:'스카우트',media:'해설위원',front:'프런트'}[e.path]||e.path):''}`});
    else if(e.k==='start')out.push({y:e.y,k:'start',t:`${tshort(e.tid,e.y)} ${e.role} 부임`});
    else if(e.k==='end')out.push({y:e.y,k:'end',t:`${tshort(e.tid,e.y)} ${e.role} 퇴임`}); }
  return out.filter(x=>x.y!=null).sort((a,b)=>a.y-b.y||(a.k==='play'?-1:0)); }
/* 은퇴 진로: OB가 만들어질 때(obFromPlayer) 이력부에 남긴다 */
(function(){ try{ const f=obFromPlayer; obFromPlayer=function(p,rec){ const r=f.apply(this,arguments); try{ const ob=(G.ob||[]).find(o=>o.fid===p.id); plogRetire(p,ob&&ob.path); }catch(e){} return r; }; }catch(e){} })();

/* 은퇴 투어 결정(09_stoveleague retireNotice) */
EVH.retTour={ pick(e,i){ const p=G.players[e.data.pid]; if(!p||p.team!==G.user)return '이제 우리 선수가 아닙니다.'; (G.evlog=G.evlog||[]).push({k:'retTour',y:G.year}); if(i!==0)return '시즌 뒤 은퇴식만 준비합니다.';
  ledgerMe('etc',e.data.c); if(G.pr)G.pr.fan=clamp(G.pr.fan+3,0,100); p.mor=clamp((p.mor??60)+10,0,100); p.retTour=G.year; story(p,`${G.year} 은퇴 투어`,'award'); news('구단',`${tshort(G.user)} ${p.name}, 은퇴 투어 시작`,`마지막 시즌 원정 경기마다 상대 구단 팬들과 작별 인사를 나눕니다.`,1,{tid:G.user,ref:p.id}); return '은퇴 투어를 시작했습니다.'; } };

/* 관심 선수 소식(커뮤니티 건의 11-11): 날마다 관심 명단 선수의 상태를 비교해, FA 시장·포스팅·트레이드 매물·이적·은퇴로 바뀌면 알린다 */
/* 포스팅 신청이 지금도 유효한가: 무효 처리됐거나 신청한 구단을 떠났으면 아니다(검수 11-17 #200) */
function pwPostOn(p){ return !!p&&(G.posting||[]).some(x=>x.pid===p.id&&x.y===G.year&&!x.void&&x.tid===p.team); }
function pwatchDaily(){ if(G.unemp||!G.pwatch||!G.pwatch.length)return; const S=G.pwSt=G.pwSt||{}; const msgs=[];
  for(const id of G.pwatch){ const p=G.players[id]; const prev=S[id]||{};
    /* 은퇴(검수 11-17 #198): 은퇴 기록(retireRecord)이 남긴 표시나 외국인 은퇴(retY)로 알고, 한 번만 알린다 */
    const ret=prev.ret!=null||(p&&p.retY!=null&&p.team==null);
    if(!p||ret){ if(ret&&!prev.retN&&(prev.t!==undefined||prev.ret!=null))msgs.push(`${prev.n||(p&&p.name)||'관심 선수'}: 현역에서 은퇴했습니다.`); S[id]={gone:1,...(ret?{ret:prev.ret??G.year,retN:1}:{}),...(prev.n?{n:prev.n}:{})}; continue; }
    const cur={t:p.team,n:p.name,fa:!!(p.team==null&&G.fa&&!G.fa.closed&&(G.fa.pool||[]).includes(id)),post:pwPostOn(p),blk:!!p.aiListed};
    if(S[id]&&!prev.gone){ if(cur.fa&&!prev.fa)msgs.push(`${p.name}: FA 시장에 나왔습니다.`); if(cur.post&&!prev.post)msgs.push(`${p.name}: 해외 포스팅을 신청했습니다.`); if(cur.blk&&!prev.blk)msgs.push(`${p.name}: ${tshort(p.team)}이(가) ${p.aiUrg?'급매':'트레이드 매물'}로 내놓았습니다.`);
      if(cur.t!=null&&prev.t!=null&&cur.t!==prev.t&&cur.t!==G.user)msgs.push(`${p.name}: ${tshort(prev.t)}에서 ${tshort(cur.t)}(으)로 옮겼습니다.`);
      else if(cur.t!=null&&prev.t==null&&'t' in prev&&cur.t!==G.user)msgs.push(`${p.name}: ${tshort(cur.t)}와(과) 계약했습니다.`); } /* FA·무적 → 구단(검수 11-17 #199) */
    S[id]=cur; }
  if(msgs.length)mail('스카우트팀',`관심 선수 소식 ${msgs.length}건`,msgs.join('\n'),{kind:'선수',imp:true}); }
/* 12-06y 관찰명단: drop duplicates, players now on our club, and players gone from the league after pwatchDaily already reported it (pwSt gone).
   They held slots of the 30-player list and the scouts' auto picks while the 관찰 명단 tab hid them. RNG-free, idempotent. */
function pwatchPrune(){ if(!G||!Array.isArray(G.pwatch)||!G.pwatch.length)return 0; const S=G.pwSt||{}, seen=new Set();
  const L=G.pwatch.filter(id=>{ if(id==null||seen.has(id))return false; seen.add(id); const p=G.players&&G.players[id]; if(!p)return !(S[id]&&S[id].gone); return !(G.user!=null&&p.team===G.user); });
  const n=G.pwatch.length-L.length; if(n){ G.pwatch=L; if(G.pwAuto)G.pwAuto=G.pwAuto.filter(id=>L.includes(id)); if(G.scgdFocus!=null&&!L.includes(G.scgdFocus))G.scgdFocus=null; } return n; }
/* cafe 12-16 (우구팔오): G.shortlist (FA 관심 등록, trade-desk 관찰 명단 star, followed amateurs on the draft board) kept players after they joined
   our club by FA, trade or our own draft pick, so they stayed marked 관심 with no way to clear it. Same rule as pwatch/fwatch: our own players leave
   the list. Runs with watchListPrune (daily and on load). RNG-free, idempotent. */
function shortlistPrune(){ if(!G||G.unemp||G.user==null||!Array.isArray(G.shortlist)||!G.shortlist.length)return 0;
  const L=G.shortlist.filter(id=>{ const p=G.players&&G.players[id]; return !(p&&p.team===G.user); }); const n=G.shortlist.length-L.length; if(n)G.shortlist=L; return n; }
/* 관심 선수가 은퇴하면 표시해 둔다(국내 선수는 은퇴와 함께 명단에서 빠져 다음 날 비교로는 은퇴인지 알 수 없다) */
(function(){ try{ const f=retireRecord; retireRecord=function(p){ try{ if(p&&!G.unemp&&(G.pwatch||[]).includes(p.id)){ const S=G.pwSt=G.pwSt||{}; if(S[p.id]&&S[p.id].ret==null)S[p.id]=Object.assign({},S[p.id],{ret:G.year,n:p.name}); } }catch(e){} return f.apply(this,arguments); }; }catch(e){} })();

/* 은퇴 예고 만류 결정(09r_retire_plan) */
EVH.retPlan={ pick(e,i){ const p=G.players[e.data.pid]; if(!p||p.team!==G.user)return '이제 우리 선수가 아닙니다.'; if(e.data.y!==G.year||!retNoticed(p))return '지난 시즌의 은퇴 예고입니다.';
  if(i===2){ p.mor=clamp((p.mor??60)+3,0,100); try{ story(p,`${G.year} 은퇴 뜻을 구단이 존중`,'move'); }catch(x){} return `${p.name}의 뜻을 존중했습니다. 시즌 뒤 은퇴합니다.`; }
  const r=retPersuade(p,i===1); return r.msg; } };
/* 은퇴 면담 결정 */
EVH.retTalk={ pick(e,i){ const p=G.players[e.data.pid]; if(!p||p.team!==G.user)return '이제 우리 선수가 아닙니다.'; (G.evlog=G.evlog||[]).push({k:'retTalk',y:G.year});
  if(i!==0){ p.mor=clamp((p.mor??60)+5,0,100); story(p,`${G.year} 은퇴 의사를 밝혀 구단이 뜻을 존중`,'move'); return `${p.name}의 뜻을 존중하기로 했습니다. 시즌 뒤 은퇴식 여부를 다시 여쭙겠습니다.`; }
  if(R()<retTalkP(p)){ p.retDelay=G.year; p.mor=clamp((p.mor??60)+3,0,100); story(p,`${G.year} 은퇴 면담: 한 해 더 뛰기로`,'move'); news('구단',`${tshort(G.user)} ${p.name}, 은퇴 미루고 한 시즌 더`,`단장과 면담한 뒤 다음 시즌에도 뛰기로 했습니다.`,1,{tid:G.user,ref:p.id}); return `${p.name}이(가) 한 시즌 더 뛰기로 했습니다.`; }
  p.mor=clamp((p.mor??60)-5,0,100); return `${p.name}은(는) 마음을 바꾸지 않았습니다. 시즌 뒤 은퇴합니다.`; } };

/* ===== 단장 명예의 전당·협회 공로상 (장기 기획 11-11) =====
   명예의 전당: 해마다 12월 20일, 물러난 지 1년 넘은 단장(AI·내 계보 모두) 가운데 기준을 넘은 사람을 많아야 2명 헌액한다.
   기준(게임 기준): 우승 3회 이상, 또는 15시즌 이상 + 우승 1회, 또는 10시즌 이상 + 승률 .560 이상.
   협회 공로상: 현역인 우리 단장이 우승 3회 또는 15시즌을 넘기면 한 번 준다 */
function gmHofQ(p){ const pct=p.w+p.l?p.w/(p.w+p.l):0; return p.c>=3||(p.s>=15&&p.c>=1)||(p.s>=10&&pct>=.56); }
function gmHofYear(){ const H=G.gmHof=G.gmHof||[]; let L=[]; try{ L=legPeople(); }catch(e){ return; } const y=G.year;
  const cand=L.filter(p=>!p.cur&&p.y1<=y-1&&!H.some(h=>h.k===p.k)&&gmHofQ(p)).slice(0,2);
  for(const p of cand){ const h={k:p.k,n:p.n,y,ts:p.ts.slice(),s:p.s,w:p.w,l:p.l,c:p.c,y0:p.y0,y1:p.y1,u:p.u?1:0}; H.push(h);
    news('리그',`${p.n} 전 단장, ${ASSOC.s} 단장 명예의 전당 헌액`,`${p.y0}~${p.y1} · ${p.ts.map(t=>tshort(t,p.y1)).join('·')} · ${p.s}시즌 ${p.w}승 ${p.l}패 · 우승 ${p.c}회`,p.u?3:1,{});
    for(const t of p.ts)try{ chron('honor',`${p.n} 전 단장 명예의 전당 헌액`,null,t,{source:'gmhof:'+p.k+':'+t}); }catch(e){}
    if(p.u&&!G.unemp)mail(ASSOC.s,`${p.n} 단장 명예의 전당 헌액`,`우리 계보의 ${p.n} 단장이 ${ASSOC.name} 단장 명예의 전당에 올랐습니다. 우승 ${p.c}회 · ${p.s}시즌.`,{kind:'리그',imp:true}); } }
function gmMeritCheck(){ if(G.unemp||G.user==null)return; G.gmMerit=G.gmMerit||{}; const k=legMeK(); if(G.gmMerit[k])return; let a=null; try{ a=legPeople().find(p=>p.k===k); }catch(e){} if(!a||!(a.c>=3||a.s>=15))return;
  G.gmMerit[k]={y:G.year,c:a.c,s:a.s}; const nm=legMeName(); news('리그',`${ASSOC.s}, ${nm} 단장에게 공로상`,`${a.s}시즌 동안 우승 ${a.c}회를 이끈 공로를 기려 ${ASSOC.name}이(가) 공로상을 수여했습니다.`,2,{tid:G.user}); try{ chron('honor',`${nm} 단장 ${ASSOC.s} 공로상`,null,G.user,{source:'merit:'+k}); }catch(e){}
  gmFameAdd(30); mail(ASSOC.s,`공로상 수여`,`${a.s}시즌 · 우승 ${a.c}회의 공로를 기려 공로상을 드립니다. 단장 명성 상승.`,{kind:'리그',imp:true}); }
function gmHofDaily(day){ const o=dobj(day); if(o.m===12&&o.d===20){ try{ gmHofYear(); }catch(e){} try{ gmMeritCheck(); }catch(e){} } }

// Retain the season's staff seats independently of the bounded person event log.
function staffCareerSeats(){
  const seats=plSeats();
  for(const t of G.teams){
    const m=G.mgr?.[t.id];
    if(m?.interim)seats[t.id+':acting']={key:plKeyMgr(m),role:'감독대행'};
    for(const c of axOf(t.id))seats[t.id+':ax:'+c.id]={key:plKeyCoach(c),role:'보조 '+(CROLE[c.role]?.l||'코치')};
  }
  return Object.entries(seats).filter(([seat])=>!seat.endsWith(':gm')).map(([seat,s])=>({key:s.key,tid:+seat.split(':')[0],role:s.role||plRoleL(seat)}));
}
/* cafe 12-18 (냐옹지마): a seat taken after season y's regular season counts from season y+1, for the user's club and AI clubs alike.
   Last regular-season day of y: G.cal while it is y's calendar, else the day before y's first stored postseason game, else y's settlement day. RNG-free */
function staffSeasonEnd(y){
  if(G.cal&&(G.cal.y??G.year)===y&&Number.isFinite(G.cal.end))return G.cal.end;
  const h=(G.history||[]).find(h=>h.y===y); if(!h)return null;
  let first=null;
  for(const s of Object.values(h.ps?.days||{}))for(const d of Array.isArray(s?.d)?s.d:[])if(Number.isFinite(d)&&(first==null||d<first))first=d;
  return first!=null?first-1:Number.isFinite(h.d)?h.d:null;
}
/* the season a seat taken on day d (recorded in year y) first counts for */
function staffSeasonOf(d,y){
  if(!Number.isFinite(d))return y;
  const c=dobj(d).y, e=staffSeasonEnd(c);
  return e!=null&&d>e?c+1:c;
}
/* the person (key) holding tid's seat (role) took it after season y's regular season: the latest person-log start, else the acting manager's appointment day */
function staffSeatLate(key,tid,role,y){
  const st=(G.plog?.p?.[key]||[]).filter(e=>e.k==='start'&&e.tid===tid&&e.role===role).at(-1);
  if(st)return staffSeasonOf(st.d,st.y)>y;
  if(role==='감독대행'&&String(key).startsWith('mgr:interim:')){ const d=+String(key).split(':').pop(); return Number.isFinite(d)&&staffSeasonOf(d,y)>y; }
  return false;
}
function staffCareerSave(y){
  if(WORLD_BUILD)return;
  const years=G.staffCareer=G.staffCareer||{};
  if(years[y])return;
  years[y]=staffCareerSeats().filter(x=>!staffSeatLate(x.key,x.tid,x.role,y));
}
/* old saves: season snapshots kept seats taken after that regular season (hired between the last regular-season game and settlement). Idempotent, RNG-free */
function staffCareerLateFix(){
  const Y=G&&G.staffCareer; if(!Y||typeof Y!=='object')return 0; let n=0;
  for(const [y,L] of Object.entries(Y)){ if(!Array.isArray(L))continue; const K=L.filter(x=>!(x&&staffSeatLate(x.key,x.tid,x.role,+y))); if(K.length!==L.length){ n+=L.length-K.length; Y[y]=K; } }
  return n;
}
function staffCareerRows(s,kind){
  const key=kind==='mgr'?plKeyMgr(s):plKeyCoach(s), rows=new Map();
  const add=(y,tid,role)=>{
    if(!Number.isInteger(y)||!team(tid)||!role||role==='단장')return;
    rows.set(y+':'+tid+':'+role,{y,tid,role});
  };
  for(const [y,seats] of Object.entries(G.staffCareer||{}))
    for(const x of seats)if(x.key===key)add(+y,x.tid,x.role);
  const held=new Set();
  for(const x of staffCareerSeats())if(x.key===key){ held.add(x.tid+':'+x.role); if(!staffSeatLate(key,x.tid,x.role,G.year))add(G.year,x.tid,x.role); }
  const active=new Map();
  for(const e of G.plog?.p?.[key]||[]){
    if(e.k!=='start'&&e.k!=='end')continue;
    const k=e.tid+':'+e.role;
    if(e.k==='start'){active.set(k,e);continue;}
    const start=active.get(k);
    for(let y=start?staffSeasonOf(start.d,start.y):e.y;y<=e.y;y++)add(y,e.tid,e.role);
    active.delete(k);
  }
  for(const e of active.values()){
    const y0=staffSeasonOf(e.d,e.y);
    for(let y=y0;y<=Math.min(G.year,held.has(e.tid+':'+e.role)?G.year:y0);y++)add(y,e.tid,e.role);
  }
  if(kind==='mgr')for(const e of G.relMgrTen||[]){
    if(e.k!==relKeyOf(s,'mgr'))continue;
    for(let y=staffSeasonOf(e.a,dobj(e.a).y);y<=(e.b==null?G.year:dobj(e.b).y);y++)add(y,e.t,'감독');
  }
  return [...rows.values()].sort((a,b)=>b.y-a.y||a.tid-b.tid||a.role.localeCompare(b.role)).map(r=>{
    const h=(G.history||[]).find(h=>h.y===r.y);
    const order=h?.order||(r.y===G.year&&G.sea?.y===r.y?standingsNow():[]);
    const i=order.findIndex(o=>o.tid===r.tid);
    return {...r,record:order[i]||null,rank:i<0?null:i+1,title:h?.champ===r.tid?'우승':h?.runner===r.tid?'준우승':''};
  });
}
