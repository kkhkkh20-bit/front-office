/* ===== Two leagues (owner 12-10, expansion-20 plan stage 2) =====
   Dormant below 14 clubs: G.lg2 is created only when the council first takes up the split, so new games and old saves are unchanged.
   - Council (Dec 3 agenda, Dec 12 vote, majority of votes cast): from 14 clubs the split may be tabled (the user from the 협회 screen until Dec 2,
     or the association with a keyed chance once LG2_GAP seasons have passed since the last vote); at 16+ clubs it is on the agenda every year until it passes.
   - Split by region: clubs sorted north -> south (city latitude), the northern half is league 0. Clubs that join later go to the smaller league
     (equal: the league whose average latitude is nearer). After the split, expansion adds a pair (one club per league) so the leagues stay equal.
   - A passed split takes effect the next season if the club count is even; with an odd count it waits for the season the leagues are equal.
   - Formats by league size m (both leagues): in-league series lengths per opponent + interleague series per opponent, 144 games:
     7: 6x17 + 7x6 · 8: 7x16 + 8x4 (Japanese format) · 9: 8x14 + 8 of 9 x4 · 10: 9x12 + 9 of 10 x4 (opponents left out rotate yearly).
   - Postseason (08_season_events): per league 2nd v 3rd best-of-3, then 1st (one win in hand) best-of-6; the two champions meet in the Korean Series.
   - All-star game: league vs league (91_league_events allStarSide). Draft, FA, trades and the cap stay one market.
   RNG: no main R(); AI votes use hn, the association's own proposal a keyed withRng. */
const LG2_PROP=14, LG2_MUST=16, LG2_GAP=2;
const LG2_NAMES=['북부 리그','남부 리그'];
const LG2_LAT={의정부:37.74,남양주:37.64,김포:37.62,파주:37.76,시흥:37.38,안양:37.39,아산:36.79,충주:36.99,서산:36.78,익산:35.95,여수:34.76,군산:35.97,구미:36.12,경주:35.86,진주:35.18,양산:35.34,거제:34.88,안동:36.57,서귀포:33.25,서울:37.57,인천:37.46,수원:37.26,고양:37.66,성남:37.42,용인:37.24,화성:37.2,부천:37.5,안산:37.32,평택:36.99,원주:37.34,춘천:37.88,강릉:37.75,
  대전:36.35,청주:36.64,천안:36.81,세종:36.48,광주:35.16,전주:35.82,순천:34.95,목포:34.81,부산:35.18,대구:35.87,울산:35.54,창원:35.23,포항:36.02,김해:35.23,제주:33.5};
const LG2_REG_LAT={수도권:37.4,강원:37.6,충청:36.6,호남:35.2,영남:35.5,제주:33.5};
function lg2Lat(t){ if(!t)return 36; const v=LG2_LAT[t.city]; if(v!=null)return v; const r=typeof popReg==='function'?popReg(t.city,t):null; return LG2_REG_LAT[r]??36; }
function lg2St(){ return G.lg2||(G.lg2={on:false,from:null,last:null,prop:null,hist:[],L:{},names:LG2_NAMES.slice()}); }
/* pure reads (renders call these) */
function lg2Name(i){ const S=typeof G!=='undefined'&&G&&G.lg2; const n=S&&S.names&&S.names[i]; return n||LG2_NAMES[i]||''; }
function lg2Of(tid){ const S=typeof G!=='undefined'&&G&&G.lg2; if(!S||!S.on||!S.L)return null; const v=S.L[tid]; return v===0||v===1?v:null; }
/* split in force for season y (default: the season on the calendar) */
function lg2Split(y){ if(typeof G==='undefined'||!G||!G.lg2||!G.teams)return false; const S=G.lg2; if(!S.on||S.from==null)return false;
  y=y??((G.sea&&G.sea.y)??G.year); if(S.from>y)return false; const T=seaTeams(y); if(T.length<LG2_PROP||T.length%2)return false;
  let n0=0; for(const t of T){ const v=S.L[t.id]; if(v===0)n0++; else if(v!==1)return false; } return n0*2===T.length; }
/* tiebreak-1212 pools for the two leagues: a tie for a league's 1st or 3rd (last climax) place is played off; with divisions none (standings order) */
function lg2TieGroups(){ if(!lg2Split())return null; if(lg2DivOn())return []; return [0,1].map(i=>({name:lg2Name(i),teams:lg2Teams(i).map(t=>t.id),places:3})); }
function lg2Teams(i,y){ return seaTeams(y).filter(t=>lg2Of(t.id)===i); }
/* region split: northern half = league 0 (ties: lower id first) */
function lg2Assign(){ const S=lg2St(), T=G.teams.slice().sort((a,b)=>lg2Lat(b)-lg2Lat(a)||a.id-b.id), h=Math.ceil(T.length/2); S.L={}; T.forEach((t,i)=>{ S.L[t.id]=i<h?0:1; }); return S.L; }
/* a club joining after the split: the smaller league, else the league whose average latitude is nearer */
function lg2Join(tid){ const S=G.lg2; if(!S||!S.on)return null; const t=team(tid); const n=[0,1].map(i=>G.teams.filter(x=>x.id!==tid&&S.L[x.id]===i));
  let i; if(n[0].length!==n[1].length)i=n[0].length<n[1].length?0:1; else { const m=n.map(L=>L.length?avg(L.map(lg2Lat)):36), la=lg2Lat(t); i=Math.abs(la-m[0])<=Math.abs(la-m[1])?0:1; }
  S.L[tid]=i; lg2DivCheck(); return i; }
/* expansion after the split adds two clubs at once while the leagues are equal (16 -> 18 -> 20) */
function lg2PairExp(){ const S=typeof G!=='undefined'&&G&&G.lg2; return !!(S&&S.on&&G.teams.length%2===0); }
/* past 16 clubs only with two leagues */
function lg2ExpBlock(){ return G.teams.length>=LG2_MUST&&!(G.lg2&&G.lg2.on); }
/* ---------- divisions (stage 3, 10+10 clubs) ----------
   When both leagues reach 10 clubs each league splits east/west (city longitude; ties: lower id first) into two divisions of 5.
   Schedule: 4 division rivals x13, 5 other-division clubs x12, 8 of 10 interleague clubs x4 (two left out, rotating yearly) = 144.
   Postseason per league: the two division winners (seeded 1-2 by record) and the two best other clubs (3-4): 1v4 and 2v3 best-of-3 at the higher seed,
   best-of-5 league championship, then the Korean Series between the champions. */
const LG2_LON={의정부:127.05,남양주:127.22,김포:126.72,파주:126.78,시흥:126.8,안양:126.92,아산:127.0,충주:127.93,서산:126.45,익산:126.96,여수:127.66,군산:126.74,구미:128.34,경주:129.22,진주:128.11,양산:129.04,거제:128.62,안동:128.73,서귀포:126.56,서울:126.98,인천:126.7,수원:127.03,고양:126.83,성남:127.13,용인:127.18,화성:126.83,부천:126.78,안산:126.83,평택:127.11,원주:127.95,춘천:127.73,강릉:128.9,
  대전:127.38,청주:127.49,천안:127.15,세종:127.29,광주:126.85,전주:127.15,순천:127.49,목포:126.39,부산:129.08,대구:128.6,울산:129.31,창원:128.68,포항:129.37,김해:128.89,제주:126.53};
const LG2_REG_LON={수도권:127,강원:128.2,충청:127.3,호남:126.9,영남:128.9,제주:126.5};
const LG2_DIVN=['동부','서부'];
function lg2Lon(t){ if(!t)return 127.5; const v=LG2_LON[t.city]; if(v!=null)return v; const r=typeof popReg==='function'?popReg(t.city,t):null; return LG2_REG_LON[r]??127.5; }
function lg2Div(tid){ const S=typeof G!=='undefined'&&G&&G.lg2; if(!S||!S.D)return null; const v=S.D[tid]; return v===0||v===1?v:null; }
function lg2DivName(i,d,short){ return short?LG2_DIVN[d]+' 지구':`${lg2Name(i)} ${LG2_DIVN[d]} 지구`; }
/* both leagues at 10: assign divisions once (idempotent, RNG-free) */
function lg2DivCheck(){ const S=G.lg2; if(!S||!S.on)return false; const L=[0,1].map(i=>G.teams.filter(t=>S.L[t.id]===i)); if(L.some(x=>x.length!==10))return false;
  if(S.D&&G.teams.every(t=>lg2Div(t.id)!=null))return false; S.D={}; for(const T of L){ T.slice().sort((a,b)=>lg2Lon(b)-lg2Lon(a)||a.id-b.id).forEach((t,k)=>{ S.D[t.id]=k<5?0:1; }); } return true; }
/* divisions in force for season y */
function lg2DivOn(y){ if(!lg2Split(y))return false; for(const i of [0,1]){ const T=lg2Teams(i,y); if(T.length!==10)return false; const n0=T.filter(t=>lg2Div(t.id)===0).length; if(n0!==5||T.some(t=>lg2Div(t.id)==null))return false; } return true; }
function lg2DivTeams(i,d,y){ return lg2Teams(i,y).filter(t=>lg2Div(t.id)===d); }
/* ---------- schedule ---------- */
const LG2_FMT={7:{lin:[3,3,3,3,3,2],lout:[3,3],k:7},8:{lin:[3,3,3,3,2,2],lout:[2,2],k:8},9:{lin:[3,3,2,2,2,2],lout:[2,2],k:8},10:{lin:[3,3,2,2,2],lout:[2,2],k:9}};
function lg2Fmt(y){ if(!lg2Split(y))return null; const m=lg2Teams(0,y).length; return LG2_FMT[m]?{m,...LG2_FMT[m]}:null; }
function lg2Games(y){ if(lg2DivOn(y))return 144; const F=lg2Fmt(y); return F?sum(F.lin)*(F.m-1)+sum(F.lout)*F.k:null; }
function lg2RR(ids){ const a=ids.slice(); if(a.length%2)a.push(null); const T=a.length, out=[]; let arr=a.slice();
  for(let r=0;r<T-1;r++){ const pr=[]; for(let i=0;i<T/2;i++){ const x=arr[i], z=arr[T-1-i]; if(x!=null&&z!=null)pr.push([x,z]); } out.push(pr); arr=[arr[0],arr[T-1],...arr.slice(1,T-1)]; } return out; }
/* rounds for buildCalendar: [{pr, lens}] — in-league rounds of both leagues side by side, then interleague rounds (k of m, rotating by year) */
function lg2Rounds(y){ if(lg2DivOn(y))return lg2DivRounds(y); const F=lg2Fmt(y); if(!F)return null; const A=lg2Teams(0,y).map(t=>t.id).sort((a,b)=>a-b), B=lg2Teams(1,y).map(t=>t.id).sort((a,b)=>a-b);
  const ra=lg2RR(A), rb=lg2RR(B), out=[]; for(let r=0;r<ra.length;r++)out.push({pr:[...ra[r],...(rb[r]||[])],lens:F.lin});
  for(let r=0;r<F.m;r++){ if((r+y)%F.m>=F.k)continue; out.push({pr:A.map((a,i)=>[a,B[(i+r)%F.m]]),lens:F.lout}); } return out; }
/* 10+10 with divisions. Rounds (every round pairs all 20 clubs, one series length per round):
   in-league round robin 9 rounds x [3,3,3] (9 v everyone) · other-division 5 rounds x [3] (+3 = 12) · division round robin 5 rounds x [2,2] (+4 = 13),
   where each round's two idle clubs per league meet their idle counterpart in the other league (the first interleague opponent, 4 games) ·
   interleague 7 of 9 further rounds x [2,2] (A[i] v Bo[(i+r)%10], Bo ordered so r=0 is the idle-club pairing; which two are left out rotates yearly). */
function lg2DivRounds(y){ const D=[0,1].map(i=>[0,1].map(d=>lg2DivTeams(i,d,y).map(t=>t.id).sort((a,b)=>a-b))), A=[...D[0][0],...D[0][1]], B=[...D[1][0],...D[1][1]], out=[];
  const ra=lg2RR(A), rb=lg2RR(B); for(let r=0;r<ra.length;r++)out.push({pr:[...ra[r],...rb[r]],lens:[3,3,3]});
  for(let r=0;r<5;r++){ const pr=[]; for(const i of [0,1])for(let k=0;k<5;k++)pr.push([D[i][0][k],D[i][1][(k+r)%5]]); out.push({pr,lens:[3]}); }
  const part={}; const dr=D.map(L=>L.map(x=>lg2RR(x)));
  for(let r=0;r<5;r++){ const pr=[]; for(const i of [0,1])for(const d of [0,1])pr.push(...dr[i][d][r]);
    for(const d of [0,1]){ const idle=i=>D[i][d].find(t=>!dr[i][d][r].some(p=>p.includes(t))); const a=idle(0), b=idle(1); pr.push([a,b]); part[a]=b; } out.push({pr,lens:[2,2]}); }
  const Bo=A.map(a=>part[a]); for(let r=1;r<10;r++){ if((r-1+y)%9>=7)continue; out.push({pr:A.map((a,i)=>[a,Bo[(i+r)%10]]),lens:[2,2]}); } return out; }
/* The first nine rounds give every league pair three 3-game series. Give each club
   two of those series at home against two of its four division rivals. The fourth
   series against the other division goes to the minority host. No draws. */
function lg2DivFlags(rounds,RL,y){
  const shared=new Set(calStadGroups().flat()), same=(a,b)=>lg2Of(a)===lg2Of(b)&&lg2Div(a)===lg2Div(b);
  const park=rounds.map(pr=>pr.filter(([a,b])=>shared.has(a)||shared.has(b)));
  const major=G.teams.map(()=>[]), set=(a,b,f)=>{ major[a][b]=f; major[b][a]=!f; };
  /* buildCalendar already put the two park users on opposite sides. Try the 2^9
     possible hosting orders for that ground, also requiring opposite return trips. */
  let found=false;
  for(let mask=0;mask<512&&!found;mask++){
    const n=G.teams.map(()=>0);
    for(let r=0;r<9;r++)for(const p of park[r]){
      const f=(mask>>r)&1, a=p[f], b=p[1-f]; set(a,b,true); if(same(a,b))n[a]++;
    }
    found=[...shared].every(a=>n[a]===2)&&park.slice(9,14).every(pr=>pr.every(([a,b])=>major[a][b]===major[pr[0][0]][pr[0][1]]));
  }
  if(!found)return calHomeFlags(rounds,RL);
  /* Finish the five-team groups independently. Each unassigned pair awards one
     extra home series. At most ten remaining pairs to consider in a division. */
  const split=new Set();
  for(const league of [0,1])for(const div of [0,1]){
    const ids=lg2DivTeams(league,div,y).map(t=>t.id), rest=[], need=[];
    for(const a of ids){
      need[a]=2-ids.filter(b=>major[a][b]).length;
      for(const b of ids)if(b<a&&major[a][b]==null)rest.push([a,b]);
    }
    const fill=i=>{
      if(i===rest.length)return ids.every(a=>!need[a]);
      const [a,b]=rest[i];
      for(const h of [a,b])if(need[h]>0){ need[h]--; set(a,b,h===a); if(fill(i+1))return true; need[h]++; }
      return false;
    };
    if(!fill(0))return calHomeFlags(rounds,RL);
    if(ids.some(a=>shared.has(a)))ids.forEach(a=>split.add(a));
  }
  /* Rotate the edge next season. Two 2-game series usually go to the minority
     (6:7). Divisions sharing a ground split the doubles (5:8) so they can always
     alternate with the interleague series in a club's bye round. */
  const reverse=y%2===1;
  return rounds.map((pr,r)=>pr.map(([a,b])=>{
    if(major[a][b]==null)set(a,b,(a+b)%2===1?a<b:a>b);
    const f=major[b][a]!==reverse;
    if(r<9)return {3:[f,!f,f]};
    if(r<14)return {3:[!f]};
    return {2:same(a,b)&&!split.has(a)?[!f,!f]:[reverse,!reverse]};
  }));
}
/* ---------- council vote ---------- */
function lg2Lean(t,y,N){ return .25*(N-15)+((t.market??1)<1?.05:-.05)+hn('lg2'+y,t.id)*.35; } /* small markets like the regional league (rivals nearby), big ones the national gate */
function lg2Vote(t,P){ let v=lg2Lean(t,P.y,P.n); if(P.by===G.user&&t.id!==G.user&&!G.unemp){ const r=t.rel??50; v+=r>=70?.2:r>=60?.1:r<35?-.1:0; } return v>0; }
function lg2CanPropose(){ if(!asEmp())return '구단을 맡고 있을 때만 안건을 올릴 수 있습니다.'; const N=G.teams.length; if(G.lg2&&G.lg2.on)return '이미 양대 리그로 나누기로 했습니다.';
  if(N<LG2_PROP)return `${LG2_PROP}구단부터 올릴 수 있습니다.`; if(G.lg2&&G.lg2.hold!=null&&G.year<G.lg2.hold)return `신생 구단이 첫 시즌을 치른 뒤 ${G.lg2.hold}년 12월에 협회가 표결합니다.`; if(N>=LG2_MUST)return `${LG2_MUST}구단부터는 해마다 협회가 안건을 올립니다.`; if(G.day>=KD(12,3))return '올해 안건 접수는 12월 2일에 끝났습니다.';
  const S=G.lg2; if(S&&S.prop&&S.prop.y===G.year)return '올해는 이미 안건이 올라가 있습니다.'; if(S&&S.last!=null&&G.year-S.last<LG2_GAP)return `표결한 지 ${LG2_GAP}년이 지나야 다시 올릴 수 있습니다(${S.last+LG2_GAP}년부터).`; return ''; }
function lg2Propose(){ const w=lg2CanPropose(); if(w)return w; const S=lg2St(); S.prop={y:G.year,by:G.user,n:G.teams.length};
  wire('리그',`${tshort(G.user)} ${meName()||'단장'} 단장, 양대 리그 전환 안건 상정`,{tid:G.user}); return ''; }
function lg2Call(){ const N=G.teams.length; if(N<LG2_PROP)return; const S=lg2St(); if(S.on)return; if(S.hold!=null&&G.year<S.hold)return; /* 16구단 리그 scenario (28c scnL16Apply): the first vote waits until the six new clubs have played a season */
  if(!(S.prop&&S.prop.y===G.year)){ if(N>=LG2_MUST)S.prop={y:G.year,by:null,n:N,must:true};
    else if((S.last==null||G.year-S.last>=LG2_GAP)&&withRng(rngHash('lg2Prop',G.year,N),()=>R())<.35)S.prop={y:G.year,by:null,n:N}; }
  const P=S.prop; if(!P||P.y!==G.year)return; P.n=N;
  wire('리그',`${ASSOC.s} 실행위원회 안건: 양대 리그 전환${P.must?` (${LG2_MUST}구단 의무 표결)`:P.by!=null?` · ${tshort(P.by)} 상정`:''}`); lg2Ask(); }
function lg2SplitTxt(){ const T=G.teams.slice().sort((a,b)=>lg2Lat(b)-lg2Lat(a)||a.id-b.id), h=Math.ceil(T.length/2); return [T.slice(0,h),T.slice(h)].map((L,i)=>`${lg2Name(i)}: ${L.map(t=>tshort(t.id)).join('·')}`).join('\n'); }
function lg2Ask(){ const S=lg2St(), P=S.prop; if(!P||P.y!==G.year||P.done||!asEmp()||P.uvT!=null||P.ask===G.user||G.day>=KD(12,12))return; P.ask=G.user;
  const N=G.teams.length, m=Math.floor(N/2), even=N%2===0;
  const sit=`${P.must?`${N}구단이 되어 협회가 양대 리그 전환을 표결에 부칩니다(부결되면 이듬해 다시 표결).`:`${P.by!=null?`${tshort(P.by)}${P.by===G.user?'(우리)':''}이(가)`:'협회가'} 양대 리그 전환 안건을 올렸습니다.`} 12월 12일 실행위원회에서 기권을 뺀 표의 과반이면 ${even?`${G.year+1}시즌부터`:'구단 수가 짝수가 되는 시즌부터'} 두 리그로 나눕니다.
지역(북쪽·남쪽)으로 반씩 나눕니다:
${lg2SplitTxt()}
리그마다 ${even?m:`${m}~${m+1}`}개 구단. 정규시즌은 144경기로 같은 리그 상대와 더 많이 붙고, 다른 리그와는 인터리그로 만납니다. 포스트시즌은 리그별 클라이맥스(2위-3위 3전 2선승, 승자-1위 6전 4선승·1위 1승 안고 시작) 뒤 두 리그 우승팀이 한국시리즈를 치릅니다. 올스타전은 리그 대항전입니다.
드래프트(전 구단 통합 역순), FA·트레이드·연봉 상한은 그대로 하나입니다. 나눈 뒤에는 신생 구단이 리그마다 하나씩, 두 구단씩 들어옵니다(최대 20구단).`;
  evNew('lg2',`실행위원회: 양대 리그 전환 표결`,sit,[{l:'찬성',fx:'두 리그로 나누는 데 찬성표를 던집니다.'},{l:'반대',fx:'단일 리그를 지키는 쪽에 표를 던집니다.'},{l:'기권',fx:'표를 던지지 않습니다.'}],{from:ASSOC.s,exp:Math.max(1,KD(12,11)-G.day),def:2}); }
EVH.lg2={ pick(e,i){ const P=G.lg2&&G.lg2.prop; if(!P||P.done||P.y!==G.year)return '표결이 이미 끝났습니다.'; P.uv=i===0?1:i===1?0:null; P.uvT=G.user; return P.uv==null?'이번 표결은 기권합니다.':`12월 12일 회의에서 양대 리그 전환에 ${P.uv?'찬성':'반대'}표를 던집니다.`; } };
EV_KEY.add('lg2'); EV_GM.add('lg2');
function lg2Council(){ const S=G.lg2, P=S&&S.prop; if(!P||P.y!==G.year||P.done||S.on)return; let yes=0,no=0; const rows=[]; P.n=G.teams.length;
  for(const t of G.teams){ let v; if(t.id===G.user&&!G.unemp&&(P.uvT===G.user||P.ask===G.user)){ if(P.uvT!==G.user||P.uv==null)continue; v=!!P.uv; } else v=lg2Vote(t,P); v?yes++:no++; rows.push([t.id,v?1:0]); }
  const pass=yes>no; P.done=true; S.last=G.year; for(const e of G.evs||[])if(e.k==='lg2'&&!e.done)try{ evPick(e.id,e.def,true); }catch(err){}
  if(pass){ S.on=true; S.from=G.year+1; lg2Assign(); }
  S.hist.push({y:G.year,by:P.by,must:!!P.must,n:P.n,yes,no,pass,v:rows}); if(S.hist.length>12)S.hist.shift();
  const N=G.teams.length, when=N%2?'구단 수가 짝수가 되는 시즌부터':`${G.year+1}시즌부터`;
  wire('리그',`${ASSOC.s} 실행위원회, 양대 리그 전환 ${pass?'가결':'부결'}(찬성 ${yes} · 반대 ${no})`);
  try{ news('리그',`양대 리그 전환 ${pass?'가결':'부결'}`,`${ASSOC.name} 실행위원회가 양대 리그 전환 안건을 찬성 ${yes}표, 반대 ${no}표로 ${pass?'통과시켰습니다':'부결했습니다'}. ${pass?`${when} ${lg2Name(0)}와 ${lg2Name(1)}로 나눕니다.\n${[0,1].map(i=>`${lg2Name(i)}: ${G.teams.filter(t=>S.L[t.id]===i).map(t=>tshort(t.id)).join('·')}`).join('\n')}`:N>=LG2_MUST?'내년 12월에 다시 표결합니다. 그때까지 신생 구단은 더 들어오지 않습니다.':'단일 리그가 이어집니다.'}`,0); }catch(e){}
  if(asEmp())try{ mail(ASSOC.s,`양대 리그 전환 ${pass?'가결':'부결'}`,`찬성 ${yes} · 반대 ${no}.\n찬성: ${rows.filter(r=>r[1]).map(r=>tshort(r[0])).join(', ')||'-'}\n반대: ${rows.filter(r=>!r[1]).map(r=>tshort(r[0])).join(', ')||'-'}\n${pass?`${when} 두 리그로 나뉩니다. 리그 이름은 협회 화면에서 바꿀 수 있습니다.`:''}`,{kind:'리그'}); }catch(e){}
  if(pass&&typeof expPairFix==='function')try{ expPairFix('lg2'); }catch(e){ console.error(e); } } /* 12-16 plan stage 3: a one-club founding still pending gets a partner city (or waits), so the leagues stay equal */
function lg2Daily(day){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0||!G.teams||G.teams.length<LG2_PROP&&!G.lg2)return;
  if(G.lg2&&G.lg2.on&&!G.lg2.D&&day===KD(11,1))lg2DivCheck(); /* safety: divisions for a 10+10 save that missed the join hook */
  if(day===KD(12,3))lg2Call(); else if(day>KD(12,3)&&day<KD(12,12))lg2Ask(); if(day===KD(12,12))lg2Council(); }
/* league names: user-editable once the split has passed (1-8 characters) */
function lg2Rename(i,name){ const S=G.lg2; if(!S||!S.on)return '양대 리그로 나눈 뒤에 이름을 정할 수 있습니다.'; i=+i; if(i!==0&&i!==1)return '리그를 고르세요.';
  const v=String(name??'').replace(/\s+/g,' ').trim(); if(!v)return '이름을 입력하세요.'; if(v.length>8)return '8자까지 쓸 수 있습니다.'; if(/kbo/i.test(v))return '쓸 수 없는 이름입니다.';
  const other=lg2Name(1-i); if(v===other)return '두 리그 이름이 같을 수 없습니다.'; S.names=[lg2Name(0),lg2Name(1)]; S.names[i]=v; return ''; }
