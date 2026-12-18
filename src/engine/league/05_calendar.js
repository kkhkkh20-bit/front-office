/* ===== 날짜 ===== */
const D0=FrontOfficeCore.D0;
const dnum=FrontOfficeCore.dnum;
const dobj=FrontOfficeCore.dobj;
const WD=FrontOfficeCore.WD;
const dstr=FrontOfficeCore.dstr;
const dmd=FrontOfficeCore.dmd;
const dsh=FrontOfficeCore.dsh;
const dmdY=n=>{ const o=dobj(n); return `${o.y}년 ${o.m}월 ${o.d}일`; }; /* 해를 넘기는 날짜(군 복무 전역·입대 등)는 연도까지(안토 11-12) */
const dmdA=n=>G&&dobj(n).y!==dobj(G.day).y?dmdY(n):dmd(n); /* 올해가 아닌 날짜만 연도까지(제보 11-16: 450일 걸리는 전문화 공사가 '5월 1일 완공'으로만 보여 지난 날짜로 읽혔다) */
const onOrAfter=FrontOfficeCore.onOrAfter;
function shuffle(a){ for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
const KD=(m,d)=>dnum(G.year,m,d);
/* 시즌 주요 마감일(KBO 규정): 트레이드 7월 31일, 외국인 선수 등록·교체 8월 15일 */
const tradeDL=()=>KD(7,31), foreignDL=()=>KD(8,15);

/* ===== 시즌 일정: 3연전·2연전, 월요일 휴식, 올스타 휴식기 ===== */
/* 구단당 정규시즌 경기 수(구단 수에 따라) */
/* series lengths per opponent per round, by club count (one table for buildCalendar and seasonG, review C1205-04) */
/* owner 12-10 (cafe: 14 clubs ended before the 9/14 draft): 12 and 14 clubs play 13 and 11 per opponent (143 games, ends mid-September after the draft)
   instead of 12 and 10 (132/130, ended early September). Odd counts cannot reach 144 with equal games per opponent (one club idles every day): 11 and 15 stay at 140
   (150/154 would end mid-October). Calendars built before this carry no lv and keep the old lengths for the rest of that season (calLensOld, seasonG). */
function calLens(n){ return n===12?[3,3,3,2,2]:n===14?[3,3,3,2]:calLensOld(n); }
function calLensOld(n){ return n<=10?[3,3,3,3,2,2]:n===11?[3,3,2,2,2,2]:n<=13?[3,3,2,2,2]:n<=16?[3,3,2,2]:n===17?[3,3,3]:n<=19?[3,3,2]:[3,2,2]; }
/* games per club = per-opponent games x opponents: 144/140/143/144/143/140/150 for 10..16 clubs (12/14 were 132/130 before 12-10), 144/136/144/133 for 17..20 in one league (owner 12-10: the cap is 20; past 16 the leagues are split, 89b_two_leagues, so these single-league rows are a fallback).
   Two leagues: 144 (lg2Games). Clubs that join next season (t.born) are not counted until then (seaTeams) */
function seasonG(){ const n=typeof G!=='undefined'&&G&&G.teams?seaTeams().length:10; const g2=n>=14&&typeof lg2Games==='function'?lg2Games():null; if(g2)return g2;
  const old=(n===12||n===14)&&G.cal&&!G.cal.lv&&!G.cal.lg2&&G.cal.y===((G.sea&&G.sea.y)??G.year); /* an old save's current calendar was built with the old lengths */
  return (old?calLensOld(n):calLens(n)).reduce((a,b)=>a+b,0)*(Math.max(2,n)-1); }
/* 이번 시즌 일정에 든 구단(검수 11-17 #161): 11월 특별지명으로 들어온 신생 구단은 다음 시즌(t.born)부터 순위·경기 수 기준에 넣는다 */
function seaTeams(y){ y=y??(G.sea&&G.sea.y)??G.year; return G.teams.filter(t=>!(t.born>y)); }
/* 일정에 든 구단 수: 새로 만든 일정은 nt로 적어 두고, 예전 일정은 경기에서 센다 */
function calNT(c){ if(!c||!c.sched)return 0; if(c.nt!=null)return c.nt; const s=new Set(); for(const k in c.sched)for(const [a,b] of c.sched[k]){ s.add(a); s.add(b); } return s.size; }
/* 다음 시즌 구단 수가 지금 일정과 다를 때(신생 구단 창단) 다음 시즌 홈경기 예상(검수 11-17 #160): 본 난수를 쓰지 않는 가상 일정으로 [날짜, 상대] 목록. 같으면 null */
let _calNx=null;
function calNextHome(tid,y){ const c=G.cal; if(!c||!c.sched||calNT(c)===G.teams.length)return null; const k=y+':'+G.teams.length;
  if(!_calNx||_calNx.g!==G||_calNx.k!==k)_calNx={g:G,k,c:withRng(rngHash('calNext',y,G.teams.length),()=>buildCalendar(y))}; const L=[], S=_calNx.c.sched;
  for(const d of Object.keys(S).map(Number).sort((a,b)=>a-b))for(const [h,a] of S[d])if(h===tid)L.push([d,a]); return L; }
/* The schedule and rain makeup must agree about physical shared parks. Preserve the original boot schedule. */
function calStadGroups(){ const by=Object.create(null); for(const t of G.teams){ const n=WORLD_BUILD?((t.stad&&t.stad.name)||(typeof STAD_NM!=='undefined'&&STAD_NM[t.id])||t.city+' 야구장'):stadVenueKey(t.id); (by[n]=by[n]||[]).push(t.id); } return Object.values(by).filter(g=>g.length>1); }
/* per-pair home split for buildCalendar (two leagues, 17+ clubs): rounds in order, each series to the club with fewer home games so far (longer series first).
   A club sharing a ballpark takes the opposite side of its partner whenever both play that round, so they are never home on the same day. Pure, no RNG.
   Returns flags[r][j][len] = [flip per series of that length in round r, pair j] */
/* 12-10: one league with an odd number of games per opponent (12 clubs 13, 14 clubs 11). Each pair has a majority host (one more game at home), chosen so every club hosts the majority in floor or ceil of half its pairs (home 71-72 of 143 at 12 clubs). Clubs sharing a stadium host opposite sides in every round (never home on the same day). Deterministic local search, RNG-free. Returns the calHomeFlags shape. */
function calOddFlags(rounds,RL,opponents=G.teams.length-1,reverse=false){ const L=RL[0], tot=L.reduce((a,b)=>a+b,0), want=Math.ceil(tot/2); let S=null; for(let m=0;m<1<<L.length&&!S;m++){ let s=0; for(let i=0;i<L.length;i++)if(m>>i&1)s+=L[i]; if(s===want)S=m; } if(S==null)return null;
  const part={}; try{ for(const g of calStadGroups()){ const ids=G.teams.map(t=>t.id), [s1,s2]=g.map(id=>ids.indexOf(id)); if(s1>=0&&s2>=0){ part[s2]=s1; part[s1]=s2; } } }catch(e){}
  const maj=rounds.map(pr=>pr.map((p,j)=>j%2)); /* 0: first of the pair hosts the majority */ const host=(r,j)=>rounds[r][j][maj[r][j]];
  const groups=[]; rounds.forEach((pr,r)=>{ const seen=new Set(); pr.forEach((p,j)=>{ if(seen.has(j))return; const g=[j]; seen.add(j); for(const x of p){ if(part[x]==null)continue; const sj=pr.findIndex(q=>q.includes(part[x])); if(sj>=0&&!seen.has(sj)){ g.push(sj); seen.add(sj); } } groups.push([r,g]); }); });
  for(const [r,g] of groups)if(g.length===2){ const [j,k]=g, x=rounds[r][j].find(t=>part[t]!=null&&rounds[r][k].includes(part[t])); if(x==null)continue; if((host(r,j)===x)===(host(r,k)===part[x]))maj[r][k]^=1; }
  const n=G.teams.length, deg=()=>{ const d=Array(n).fill(0); rounds.forEach((pr,r)=>pr.forEach((p,j)=>d[host(r,j)]++)); return d; }, lo=Math.floor(opponents/2), hi=Math.ceil(opponents/2), bad=d=>d.reduce((s,x)=>s+Math.max(0,x-hi,lo-x),0);
  const flip=([r,g])=>{ for(const j of g)maj[r][j]^=1; };
  /* Preserve the first improving pair of flips. In a seven-club league, two shared-ground fixtures
     can require a third change before every club has the extra home game against three opponents. */
  const improve=(target,left,start=0)=>{
    for(let k=start;k<=groups.length-left;k++){
      flip(groups[k]);
      if(left===1?bad(deg())<target:improve(target,left-1,k+1))return true;
      flip(groups[k]);
    }
    return false;
  };
  for(let it=0;it<400;it++){ const b0=bad(deg()); if(!b0)break; let best=null, bb=b0;
    for(const g of groups){ flip(g); const v=bad(deg()); if(v<bb){ bb=v; best=g; } flip(g); }
    if(best)flip(best);
    else if(!improve(b0,2)&&!(opponents===6&&improve(b0,3)))break;
  }
  return rounds.map((pr,r)=>pr.map((p,j)=>{ const o={3:[],2:[]}, second=(maj[r][j]===1)!==reverse;
    L.forEach((len,i)=>{ const mh=!!(S>>i&1); o[len].push(mh===second); }); return o; })); }
function calHomeFlags(rounds,RL){ const home={}, H=x=>home[x]||0, part={}; try{ for(const g of calStadGroups()){ const ids=G.teams.map(t=>t.id), [s1,s2]=g.map(id=>ids.indexOf(id)); if(s1>=0&&s2>=0)part[s2]=s1; } }catch(e){}
  return rounds.map((pr,r)=>{ const L=RL[r].slice().sort((a,b)=>b-a), by={}; const out=pr.map(()=>({3:[],2:[]}));
    const order=pr.map((p,j)=>j).sort((i,j)=>(part[pr[i][0]]!=null||part[pr[i][1]]!=null?1:0)-(part[pr[j][0]]!=null||part[pr[j][1]]!=null?1:0));
    for(const j of order){ const [a,b]=pr[j], s=[a,b].find(x=>part[x]!=null), sj=s!=null?pr.findIndex(p=>p.includes(part[s])):-1;
      L.forEach((len,k)=>{ let f; if(sj>=0&&sj!==j){ const q=pr[sj], i=out[sj][len].length>out[j][len].length?out[j][len].length:out[j][len].length, pf=out[sj][len][i], pHome=pf?q[1]:q[0]; f=s===a?pHome===part[s]:pHome!==part[s]; }
        else f=H(b)<H(a)||(H(b)===H(a)&&k%2===1); out[j][len].push(f); const h=f?b:a; home[h]=H(h)+len; }); }
    return out; }); }
/* Try reversing complete series within a round. Only swaps preserving each matchup's
   home totals qualify, and users of a shared ground move together. No changes to
   dates, opponents, series lengths, draws or already scheduled games. */
function calShortenTrips(series,sched,n){
  const park=new Set(calStadGroups().flat()), games=Array.from({length:n},()=>[]), rounds=[];
  for(const [r,days] of series){
    const ms=sched[days[0]], round=rounds[r]||(rounds[r]=ms.map(()=>[]));
    ms.forEach((p,j)=>{ const e={p,days,j}; round[j].push(e); games[p[0]].push(e); games[p[1]].push(e); });
  }
  /* Penalize successive home or away series beyond a normal six-game week.
     The two passes are a bounded improvement, not a hard limit on trip length. */
  const cost=t=>{
    let v=0, last=null, run=0;
    for(const e of games[t]){
      const home=e.p[0]===t; run=(last===home?run:0)+e.days.length; last=home;
      if(run>6)v+=(run-6)**3;
    }
    return v;
  };
  const groups=[];
  for(const round of rounds){
    const linked=[];
    for(const row of round)if(row[0].p.some(t=>park.has(t)))linked.push(row); else groups.push([row]);
    if(linked.length)groups.push(linked);
  }
  const balanced=(row,m)=>{
    let diff=0;
    for(let i=0;i<row.length;i++)if(m>>i&1){
      const e=row[i]; diff+=(e.p[0]===row[0].p[0]?1:-1)*e.days.length;
    }
    return diff===0;
  };
  /* Each matchup has at most six series in a round. A bit selects a whole series. */
  for(let pass=0;pass<2;pass++)for(const rows of groups){
    const clubs=rows.flatMap(row=>row[0].p), score=()=>clubs.reduce((v,t)=>v+cost(t),0);
    let best=score(), choice=0; if(!best)continue;
    const flip=m=>{ for(const row of rows)for(let i=0;i<row.length;i++)if(m>>i&1)row[i].p.reverse(); };
    for(let m=1;m<1<<rows[0].length;m++){
      if(!rows.every(row=>balanced(row,m)))continue;
      flip(m); const v=score(); flip(m);
      if(v<best){ best=v; choice=m; }
    }
    if(choice)flip(choice);
  }
  for(const round of rounds)for(const row of round)for(const {p,days,j} of row)
    for(let i=1;i<days.length;i++)if(sched[days[i]][j][0]!==p[0])sched[days[i]][j]=p.slice();
}
function buildCalendar(y){
  const open=onOrAfter(y,3,25,6);
  const asg=onOrAfter(y,7,8,6);
  /* 시리즈 일정(KBO 방식, 사용자 11-11: 시리즈가 요일과 어긋나 2연전이 아무 때나 끼던 문제): 월요일 휴식, 3연전은 화~목·금~일, 2연전은 화·수/목·금/토·일.
     개막은 토·일 2연전, 2연전 주간은 주로 시즌 후반(올스타 뒤), 올스타 주간(화~일)은 쉰다. 시즌 중 임의 휴식일은 두지 않는다(우천 취소는 따로 재편성).
     구단 수에 따라(리그 확장): 10개 구단 상대별 16경기(144), 11개 구단 14경기(140, 라운드마다 한 구단 휴식), 12개 구단 12경기(132), 13개 구단 12경기(144), 14~16개 구단 10경기 */
  const NT=typeof G!=='undefined'&&G&&G.teams&&G.teams.length?G.teams.length:10, LEN=calLens(NT); /* owner 12-04 (up to 16 clubs): 13 clubs 144 games, 14~16 clubs 10 per opponent (130/140/150) so the season still ends by early October */ /* 12구단도 2연전을 둔다: 3연전만이면 개막 토·일 2연전이 없어 개막일에 경기가 없었다(검수 11-17 #162) */
  const T=NT%2?NT+1:NT; let arr=[...Array(T).keys()]; let rounds=[];
  for(let r=0;r<T-1;r++){ const pr=[]; for(let i=0;i<T/2;i++){ const x=arr[i], z=arr[T-1-i]; if(x<NT&&z<NT)pr.push([x,z]); } rounds.push(pr); arr=[arr[0],arr[T-1],...arr.slice(1,T-1)]; } /* 홀수면 가짜 구단(NT)과 짝지어진 구단이 그 라운드에 쉰다 */
  /* owner 12-10 two leagues (89b_two_leagues): in-league rounds of both leagues side by side, then interleague rounds, each round with its own series lengths. One league: every round uses LEN (unchanged) */
  const L2=NT>=14&&typeof lg2Rounds==='function'?lg2Rounds(y):null; if(L2)rounds=L2.map(x=>x.pr); const RL=L2?L2.map(x=>x.lens):rounds.map(()=>LEN);
  /* 같은 구장을 쓰는 두 구단은 같은 날 함께 홈경기를 하지 않는다(검수 11-17 #163): 라운드마다 두 구단 중 하나만 기본 홈이 되게 뒤집는다. 그날 쓰는 라운드는 모든 짝이 함께 뒤집히므로 어느 날도 겹치지 않는다 */
  try{ const ids=typeof G!=='undefined'&&G&&G.teams?G.teams.map(t=>t.id):[]; for(const grp of (typeof G!=='undefined'&&G&&G.teams?calStadGroups():[])){ const [s1,s2]=grp.map(id=>ids.indexOf(id)); if(s1<0||s2<0)continue;
    for(const pr of rounds){ const i1=pr.findIndex(p=>p.includes(s1)), i2=pr.findIndex(p=>p.includes(s2)); if(i1<0||i2<0||i1===i2)continue; if((pr[i1][0]===s1)===(pr[i2][0]===s2))pr[i2]=[pr[i2][1],pr[i2][0]]; } } }catch(e){}
  let n3=0, n2=0; for(const L of RL){ n3+=L.filter(x=>x===3).length; n2+=L.filter(x=>x===2).length; }
  /* 주 단위 틀: A=3연전 2개, B=2연전 3개. 개막 주말(토·일)은 2연전 하나 */
  const open2=n2>0?1:0; let s3=n3, s2=n2-open2; const nA=Math.floor(s3/2), nB=Math.floor(s2/3); const tail=[...(s3%2?[3]:[]),...Array(s2%3).fill(2)];
  const asgWk=asg-5; /* 올스타 토요일이 든 주의 화요일 */ const firstTue=open+3; /* 개막 토요일 다음 화요일 */
  let wkAfter=0; for(let w=firstTue;w<firstTue+7*60;w+=7){ if(w>asgWk)wkAfter++; if(w>dnum(y,10,10))break; }
  const plan=[]; const N=nA+nB; const bAfter=Math.min(nB,Math.max(0,wkAfter-2)); /* 2연전 주간은 올스타 뒤에 먼저 배치하고, 넘치면 앞쪽에 고르게 */
  for(let k=0;k<N;k++)plan.push('A'); { const pre=nB-bAfter; let placed=0; for(let k=0;k<pre;k++){ const at=Math.round((k+1)*(N-bAfter)/(pre+1)); plan[Math.min(at,N-1)]='B'; placed++; } for(let k=0;k<bAfter;k++)plan[N-1-k*Math.max(1,Math.floor(Math.min(N,wkAfter)/Math.max(1,bAfter)))]='B'; }
  { let cb=plan.filter(x=>x==='B').length; for(let k=N-1;k>=0&&cb<nB;k--)if(plan[k]==='A'){ plan[k]='B'; cb++; } for(let k=0;k<N&&cb>nB;k++)if(plan[k]==='B'){ plan[k]='A'; cb--; } }
  const slots=[]; /* {len, days[]} 시간순 */
  if(open2)slots.push({len:2,days:[open,open+1]});
  let w=firstTue; const take=pat=>{ let d=w; for(const len of pat){ slots.push({len,days:Array.from({length:len},(_,i)=>d+i)}); d+=len; } };
  for(const P of plan){ if(w<=asg&&asg<=w+5)w+=7; take(P==='A'?[3,3]:[2,2,2]); w+=7; }
  if(tail.length){ if(w<=asg&&asg<=w+5)w+=7; take(tail); }
  /* 라운드 배정: 같은 상대 시리즈가 연달아 오지 않게, 3연전·2연전 묶음별로 라운드를 나눠 쓴다. 홈·원정은 같은 라운드·길이가 나올 때마다 번갈아 */
  const pool={3:[],2:[]}; for(let r=0;r<rounds.length;r++)RL[r].forEach(len=>pool[len].push(r)); shuffle(pool[3]); shuffle(pool[2]);
  const cnt={}; const sched={}, series=[]; let l1=-1,l2=-1; const oddR=RL.map(L=>L.some(len=>L.filter(x=>x===len).length%2));
  /* In 7+7 the first seven rounds have 17 meetings per opponent. Rotate the 9:8 edge yearly.
     Interleague pairs and non-division 9+9 / 10+10 split exactly with the usual 2/3-series flips.
     The 10+10 divisions revisit pairs in separate rounds. Balance those series together. */
  let HF=null; const hu={};
  if(L2){
    const m=lg2Fmt(y).m;
    if(m===7)HF=calOddFlags(rounds.slice(0,m),RL,m-1,y%2===1);
    else if(m===8)HF=calHomeFlags(rounds,RL);
    else if(lg2DivOn(y))HF=lg2DivFlags(rounds,RL,y);
  }else if(NT>16)HF=calHomeFlags(rounds,RL);
  else if(NT===12||NT===14)HF=calOddFlags(rounds,RL);
  for(const sl of slots){ const P=pool[sl.len]; let i=P.findIndex(r=>r!==l1&&r!==l2); if(i<0)i=P.findIndex(r=>r!==l1); if(i<0)i=0; const r=P.splice(i,1)[0]; const ck=r+':'+sl.len; const flip=oddR[r]?RL[r].filter(x=>x===sl.len).length%2===1:(cnt[ck]=(cnt[ck]||0)+1)%2===0; /* 라운드마다 같은 길이 시리즈가 홀수 개면(12구단 2연전 3개) 번갈아 두면 한쪽이 홈을 더 갖는다: 3연전 둘은 한 구단, 2연전 셋은 다른 구단이 모두 홈(6경기씩) */
    const hr=HF&&HF[r], hk=r+':'+sl.len, hi=hr?(hu[hk]=(hu[hk]||0)+1)-1:0; if(NT>10)series.push([r,sl.days]);
    for(const d of sl.days)sched[d]=rounds[r].map(([a,b],j)=>(hr?hr[j][sl.len][hi]:flip)?[b,a]:[a,b]); l2=l1; l1=r; }
  if(series.length)calShortenTrips(series,sched,NT);
  const days=Object.keys(sched).map(Number).sort((a,b)=>a-b);
  return {y,nt:NT,...(L2?{lg2:1}:{}),...(!L2&&(NT===12||NT===14)?{lv:2}:{}),open,asg,end:days[days.length-1],sched,flDays:Object.keys(sched).map(Number),draft:onOrAfter(y,9,14,3),camp:dnum(y,1,25),campEnd:dnum(y,3,5),exh:dnum(y,3,12)};
}
function period(){
  const c=G.cal, d=G.day;
  if(d<c.open)return 'pre'; if(d<=c.end)return 'season';
  if(G.ps&&!G.ps.done)return 'post'; return 'off';
}
const PERIOD={pre:'시즌 준비',season:'정규시즌',post:'포스트시즌',off:'스토브리그'};

