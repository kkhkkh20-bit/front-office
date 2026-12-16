/* Overseas fixtures are derived from the league and season. Save the results
   only. The calendar never depends on the viewer, the current roster or R(). */
const OVGM_LEAGUES=['MLB','AAA','NPB','CPBL'];
const ovgmLeague=lg=>OVGM_LEAGUES.includes(lg);
const ovgmLive=()=>!!G&&!WORLD_BUILD&&!WORLD_WINTER&&!ovsPlateHold&&!(typeof HSD_REPLAY!=='undefined'&&HSD_REPLAY);
const ovgmSeason=(lg,y=G.year)=>G?.ovl?.[lg]?.cur?.y===y&&G.ovl[lg].cur.gm?.rules===1;
// The winter projection and the first game share the manager's decisions.
const ovgmRosterMode=lg=>ovgmLive()&&ovgmLeague(lg)&&(ovgmSeason(lg)||!!G.ovgm&&!G.ovl?.[lg]?.cur);
const ovgmSeq=n=>Array.from({length:n},(_,i)=>i);
function ovgmCircle(ids,r){
  const n=ids.length,m=n%2?n:n-1;
  const pairs=n%2?[]:[[ids[n-1],ids[r%m]]];
  for(let i=1;i<=Math.floor(m/2);i++)pairs.push([ids[(r+i)%m],ids[(r+m-i)%m]]);
  return pairs;
}
/* Orient the odd meetings along Euler circuits, with a dummy venue for odd
   degrees. Each pair and each club finish within one game of home/away parity.
   Consecutive meetings are played at one park up to its share. */
function ovgmVenues(rounds,n,y,major=false){
  const edges=new Map(),adj=Array.from({length:n+1},()=>[]);
  for(const [d,day] of rounds.entries())for(const pair of day){
    const key=Math.min(...pair)*n+Math.max(...pair);
    if(!edges.has(key))edges.set(key,[]);
    edges.get(key).push({pair,d});
  }
  const link=(a,b,list)=>{
    const edge={a,b,list};
    adj[a].push(edge);adj[b].push(edge);
  };
  const orient=(list,h,v)=>{
    const first=y%2?h:v,second=y%2?v:h;
    let at=rngHash('series-site',y,h,v)%2,prev=-1;
    const left=[Math.ceil(list.length/2),Math.floor(list.length/2)];
    for(const {pair,d} of list){
      if(prev>=0&&d!==prev+1)at=1-at;
      if(!left[at])at=1-at;
      pair[0]=at?second:first;pair[1]=at?first:second;
      left[at]--;prev=d;
    }
  };
  for(const [key,list] of edges){
    const a=Math.floor(key/n),b=key%n;
    // The fourteen non-rival interleague matchups are single-park series.
    // Each club hosts seven of the fourteen, reversing sites the next year.
    if(major&&a<15&&b>=15&&list.length===3){
      const home=((b-a)%15<=7)===(y%2===0);
      for(const {pair} of list){pair[0]=home?a:b;pair[1]=home?b:a;}
    }else if(list.length%2)link(a,b,list);else orient(list,a,b);
  }
  for(let c=0;c<n;c++)if(adj[c].length%2)link(c,n,null);
  for(let start=0;start<=n;start++){
    let at=start;
    while(adj[at].length){
      const e=adj[at].pop();if(e.used)continue;
      e.used=true;const next=e.a===at?e.b:e.a;
      if(e.list)orient(e.list,at,next);
      at=next;
    }
  }
  return rounds;
}
/* 52 in the division, 62 in the same league outside it, 48 interleague.
   A bye in each 15-club round becomes a rivalry game. Three-club division
   cycles add two rotating opponents with a seventh game. */
function ovgmMajorRounds(y){
  const blocks=[],all=ovgmSeq(15),move=(d,i)=>5*d+(i+d*y)%5;
  const add=(day,k)=>blocks.push(Array.from({length:k},()=>day.map(p=>p.slice())));
  for(let r=0;r<15;r++){
    const pairs=ovgmCircle(all,r);
    const day=[...pairs,...pairs.map(([a,b])=>[a+15,b+15]),[r,r+15]];
    add(day,3);add(day,3);
  }
  const div=(d,side)=>ovgmSeq(5).map(i=>move(d,i)+side*15);
  for(let r=0;r<5;r++)for(const [offset,k] of [[1,3],[2,3],[3,1]]){
    const day=[];
    for(let d=0;d<3;d++){
      const A=div(d,0),B=div(d,1),j=(r+offset)%5;
      day.push(...ovgmCircle(A,r),...ovgmCircle(B,j),[A[r],B[j]]);
    }
    add(day,k);
  }
  for(let d=0;d<3;d++){
    const day=[];
    for(let i=0;i<5;i++){
      for(const side of [0,1])day.push([div(d,side)[i],div((d+1)%3,side)[i]]);
      day.push([div((d+2)%3,0)[i],div((d+2)%3,1)[(i+4)%5]]);
    }
    add(day,1);
  }
  for(const offset of [3,4])add(all.map(i=>[i,15+5*Math.floor(i/5)+(i+offset)%5]),2);
  for(const offset of [1,2])for(let r=0;r<5;r++)add(all.map(i=>[i,15+5*((Math.floor(i/5)+offset)%3)+(i+r)%5]),3);
  return ovgmOrderBlocks(blocks,'MLB',y);
}
function ovgmOrderBlocks(blocks,lg,y){
  return blocks.map((b,i)=>({b,i,key:rngHash('overseas-series',lg,y,i)}))
    .sort((a,b)=>a.key-b.key||a.i-b.i).flatMap(o=>o.b);
}
const OVGM_CALENDAR=new Map();
function ovgmSchedule(lg,y=G.year,S){
  if(!ovgmLeague(lg))return [];
  const dated=lg==='MLB'&&ovusDates(y,S)||lg==='NPB'&&ovjpDates(y,S),key=dated?lg+'26':lg;
  const old=OVGM_CALENDAR.get(key);
  if(old?.y===y)return old.days;
  if(dated){
    const days=lg==='MLB'?ovusGrid(y):ovjpGrid(y);OVGM_CALENDAR.set(key,{y,days});return days;
  }
  const n=OVL_C[lg].length;
  const rounds=lg==='MLB'?ovgmMajorRounds(y):lg==='AAA'?ovgmMinorRounds(y):lg==='NPB'?ovgmJapanRounds(y):ovgmTaiwanRounds(y);
  const days=lg==='NPB'||lg==='CPBL'?rounds:ovgmVenues(rounds,n,y,lg==='MLB');
  OVGM_CALENDAR.set(lg,{y,days});
  return days;
}
function ovgmDayIndex(lg,y,d,S){
  if(lg==='MLB'&&ovusDates(y,S))return d-ovusStart(y);
  if(lg==='NPB'&&ovjpDates(y,S))return d-ovjpStart(y);
  const [a,b]=ovgWin(y);
  return Math.floor((d-a+1)*OVL_G[lg]/(b-a+1))-1;
}
function ovgmNextGames(lg,c,count=5){
  if(!ovgmSeason(lg))return [];
  const gm=G.ovl[lg].cur.gm,[a,b]=ovgmBounds(lg,G.year,gm),schedule=ovgmSchedule(lg),list=[];
  for(let d=Math.max(a,gm.d+1,G.day);d<=b&&list.length<count;d++){
    if(!ovgIsGameDay(lg,d))continue;
    const pair=schedule[ovgmDayIndex(lg,G.year,d)].find(p=>p.includes(c));
    if(!pair)continue;
    list.push({d,home:pair[0]===c,op:pair[0]===c?pair[1]:pair[0]});
  }
  return list;
}

/* The two Triple-A circuits never meet in the regular season. In each half
   the 20-team league plays 18 four-game series and one three-game series.
   The 10-team league plays two full rounds of four plus a three-game set. */
function ovgmMinorRounds(y){
  const all=ovgmSeq(OVL_C.AAA.length);
  const circuit=(group,half)=>{
    const ids=ovgmRegional('AAA',group,all),blocks=[];
    const add=(r,n)=>blocks.push(Array.from({length:n},()=>ovgmCircle(ids,r)));
    const extra=(y+half)%(ids.length-1);
    for(let r=0;r<ids.length-1;r++){
      add(r,group===0&&r===extra?3:4);
      if(group===1)add(r,4);
    }
    if(group===1)add(extra,3);
    return ovgmOrderBlocks(blocks,'AAA'+group+half,y);
  };
  return [0,1].flatMap(half=>{
    const east=circuit(0,half),west=circuit(1,half);
    return east.map((day,i)=>day.concat(west[i]));
  });
}

/* Five opponents 25 times each and a single three-game set against each
   member of the other league. The interleague visitor rotates each year. */
function ovgmJapanRounds(y){
  const ids=ovgmSeq(12),east=ovgmRegional('NPB',0,ids),west=ovgmRegional('NPB',1,ids);
  const blocks=[];
  for(let r=0;r<5;r++)for(const count of [3,3,3,3,3,3,3,2,2]){
    blocks.push(Array.from({length:count},()=>[...ovgmCircle(east,r),...ovgmCircle(west,(r+y)%5)]));
  }
  const days=ovgmVenues(ovgmOrderBlocks(blocks,'NPB',y),ids.length,y),inter=[];
  for(let r=0;r<6;r++)for(let g=0;g<3;g++){
    inter.push(east.map((a,i)=>{
      const b=west[(i+r+y)%6];
      return (a+b+y)%2?[a,b]:[b,a];
    }));
  }
  days.splice(50,0,...inter);
  return days;
}

/* Two independent 60-game halves, exactly 12 meetings per opponent per half. */
function ovgmTaiwanRounds(y){
  const ids=ovgmSeq(6);
  return [0,1].flatMap(half=>{
    const blocks=[];
    for(let k=0;k<4;k++)for(let r=0;r<5;r++)
      blocks.push(Array.from({length:3},()=>ovgmCircle(ids,r)));
    return ovgmVenues(ovgmOrderBlocks(blocks,'CPBL'+half,y),ids.length,y+half);
  });
}

function ovgmRoundRow(lg,c,y,d,season,schedule=ovgmSchedule(lg,y,season)){
  const round=ovgmDayIndex(lg,y,d,season),games=schedule[round],k=games?.findIndex(p=>p.includes(c))??-1;
  if(k<0)return null;
  const [h,v]=games[k],home=h===c,score=season?.scores?.[round];
  const x=score?.[k*3],z=score?.[k*3+1],inn=score?.[k*3+2];
  return {d,home,op:home?v:h,site:lg==='MLB'&&ovusDates(y,season)?ovusVenue(y,d,h):lg==='NPB'&&ovjpDates(y,season)?ovjpSite(y,round,k):'',for:home?x:z,against:home?z:x,inn,
    half:ovgmSplit(lg)?(round<OVL_G[lg]/2?1:2):null};
}
function ovgmCalendarRows(lg,c,y,season){
  if(!ovgmValid(lg,c))return [];
  const [a,b]=ovgmBounds(lg,y,season),schedule=ovgmSchedule(lg,y,season),rows=[];
  for(let d=a;d<=b;d++){
    if(!ovgIsGameDay(lg,d,y,season))continue;
    const row=ovgmRoundRow(lg,c,y,d,season,schedule);
    if(row)rows.push(row);
  }
  const post=season?.ps?.series.map(s=>s.games)||season?.post||[];
  for(const [d,h,v,x,z,,,inn] of post.flat().sort((a,b)=>a[0]-b[0])){
    if(c!==h&&c!==v)continue;
    const home=c===h;
    rows.push({d,home,op:home?v:h,for:home?x:z,against:home?z:x,inn,post:true});
  }
  for(const s of season?.ps?.series||[]){
    if(s.winner!=null||s.a<0||s.b<0||s.a!==c&&s.b!==c)continue;
    rows.push({d:ovgmPostDate(y,s),home:ovgmPostHost(s)===c,op:s.a===c?s.b:s.a,post:true});
  }
  return rows;
}

function ovgmNextDay(){
  const j=ovgmJob();
  if(!j)return G.day;
  const {lg,c}=j,ps=G.ovl[lg]?.cur?.gm?.ps;
  const first=ovgmNextGames(lg,c,1)[0]?.d;
  if(first>G.day)return first;
  if(ps&&ps.ch==null){
    // Advance to the next round's first game while its opponent is pending.
    const next=ps.series.find(s=>s.winner==null&&(s.a===c||s.b===c));
    if(next)return Math.max(G.day+1,ovgmPostDate(ps.y,next));
  }
  const y=G.day>=ovgmBounds(lg)[1]?G.year+1:G.year;
  const [a,b]=ovgmBounds(lg,y);
  for(let d=Math.max(G.day+1,a);d<=b;d++)if(ovgIsGameDay(lg,d,y,undefined,c))return d;
  return G.day+1;
}

/* Date advance runs in the main thread and in the optional worker. Feed them
   the same completed scores and divisional ranks, without domestic team IDs. */
function ovgmRunTable(j){
  const {lg,c}=j,cur=G.ovl[lg].cur;
  if(cur?.y!==G.year||G.day<ovgmBounds(lg)[0])return [];
  const t=ovlTable(lg,G.year);
  return !t?.gp?[]:t.div[OVL_C[lg][c][2]].L.map(r=>({tid:r.i,w:r.w,l:r.l,t:r.t}));
}
function ovgmRunGame(j,d){
  const {lg,c}=j,y=dobj(d).y,L=G.ovl[lg];
  const S=L.cur?.y===y?L.cur.gm:L.h.find(h=>h.y===y);
  if(!S?.rules){
    const game=S?.last?.find(row=>row.d===d)?.g.find(([h,a])=>h===c||a===c);
    if(!game)return null;
    const [h,a,x,z]=game,home=h===c;
    return {op:home?a:h,home,for:home?x:z,against:home?z:x};
  }
  const [a,b]=ovgmBounds(lg,y,S);
  if(d>=a&&d<=b){
    if(!ovgIsGameDay(lg,d,y,S))return null;
    return ovgmRoundRow(lg,c,y,d,S);
  }
  if(d>b&&(S.ps||S.post))return ovgmCalendarRows(lg,c,y,S).find(g=>g.d===d&&g.post)||null;
  return null;
}
