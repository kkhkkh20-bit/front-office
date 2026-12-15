/* Annual registration cycle: September review -> funding window -> January
   registration. Change only the side-stream programs (fill and new local
   programs). Original schools and pro-expansion promises keep their draws.
   Sleeping teams keep their accounts, facilities, relations and histories.
   The active school registry and AREA must always describe the same league. */
const AM_LOCAL_HIST=12;
const amLocalRisk=n=>G.amLife?.plan?.risk?.find(r=>r.n===n)||null;
const amSleeping=n=>G.amLife?.sleep?.[n]||null;
function amSchoolPeriods(n){
  return (G.amNew||[]).find(x=>x.n===n)?.gaps||[];
}
function amLastOpening(x,y){
  let start=x.y;
  for(const [,back] of x.gaps||[])if(back&&back<=y)start=back;
  return start;
}
function amYearSchools(a,y){
  if(!G.amLife)return a.hs;
  return a.hs.concat(Object.values(G.amLife.sleep||{}).filter(s=>s.area===a.k).map(s=>s.n)).filter(n=>amOpenIn(n,y));
}
function amCanPause(s,y,region){
  if(!s?.fill||s.n===hsDir()?.n||s.coach?.user||s.coach?.ob||s.coach?.sh?.ob)return false;
  const r=region||amRegions()[s.area];
  if(!r||r.active<=r.floor)return false;
  if((G.hsdPb||[]).some(x=>x.n===s.n))return false;
  // Honour signed offers, including those made before loading an updated save.
  const offers=hsDir()?.ms;
  if(offers?.y===y&&!offers.done&&offers.L?.some(x=>(x.dec||x.nat)===s.n))return false;
  const start=amFillY(s.n,y);
  return start!=null&&y>=start+1&&areaDef(s.area)?.hs.length>1;
}
function amRiskSaved(s,r,y,region,alumni){
  if(region.active<=region.floor)return '권역 최소 팀 수';
  if(!amCanPause(s,y,region))return '운영 유지';
  if(amSupportOf(s,y)?.grant)return '운영비 확보';
  if(Object.values(s.gy||{}).filter(v=>v===y).length>r.gifts)return '장비 후원';
  if(Object.values(s.farm||{}).some(v=>v===y))return '팜 지원';
  if(s.ls?.y===y&&s.ls.amt>0)return '지명 지원금';
  if(!amLocalBudget(s,region,alumni,y).gap&&r.gap>0)return '재원 확보';
  return '';
}
function amOpeningCandidate(r,y,taken){
  const short=r.active<r.floor;
  if(r.active>=r.places)return null;
  const old=Object.values(G.amLife?.sleep||{}).filter(s=>s.area===r.a)
    .sort((a,b)=>a.paused-b.paused||a.n.localeCompare(b.n,'ko'))[0];
  // Leave the first vacancy open during the two-year break. Additional
  // demand can still justify a new program in a growing region.
  const back=old&&y+1>=old.paused+2?old:null;
  if(old&&!back&&r.gap<1.5)return null;
  const demand=short?3+r.floor-r.active:r.gap+clamp(r.dp/18,-.1,.5);
  const pulse=u01('amStart:'+y,r.a);
  if(demand<-.35||demand+pulse<.84)return null;
  const cityScore=c=>Math.log1p(c.p*c.f)*.15+(c.p/c.p0-1)*3+u01('amTown:'+y,c.city);
  const town=r.cities.slice().sort((a,b)=>cityScore(b)-cityScore(a))[0];
  if(!town)return null;
  const score=demand+pulse+(back?.15:0);
  if(back)return {n:back.n,a:r.a,back:1,score};
  const city=town.city;
  let n=amNewName(city,false,'local'+y,0,taken);
  // Long saves may exhaust the short list of city names.
  for(let i=1;taken.has(n)||!n.endsWith('고');i++)n=city+'제'+(i+1)+'고';
  return {n,a:r.a,city,score};
}
/* A real completed season is necessary. A weak season alone cannot shut a team.
   Population pressure, named recruits, operating shortfall and actual results
   determine the at-risk list. Up to three openings and three pauses per winter. */
function amLocalReview(S){
  if(!amLocalOn()||!S?.live||!S.tot?.hs?.g||S.y!==G.year||!G.amFill||S.y<G.amFill||!G.schools)return null;
  const y=S.y;
  if(G.amLife?.plan?.y===y||G.amLife?.last>=y+1)return null;
  const life=G.amLife||(G.amLife={sleep:{},hist:[],moves:[]});
  const regions=amRegions(), al=amAlumCounts(), recruits={}, ranked=amRankCalc(S);
  for(const e of Object.values(G.amU.L))if(!e.c&&e.gy===y+2&&!e.pm)recruits[e.s]=(recruits[e.s]||0)+1;
  const cand=[];
  for(const row of ranked){
    const s=G.schools[row.n];
    if(!amCanPause(s,y,regions[s?.area])||row.gp<5||row.ch||row.tw>=6||amSupportOf(s,y)?.grant||schFarmOnAny(s,y))continue;
    const r=regions[s.area], {gap}=amLocalBudget(s,r,al,y);
    const pressure=-r.gap, intake=recruits[s.n]||0, pct=row.w/Math.max(1,row.w+row.l);
    // Don't close and re-open the same teams as fractional demand moves
    // around a whole number. At balanced capacity a genuine crisis can still
    // trigger review, but a normal .500 season cannot cause a closure.
    const crisis=gap>=12&&intake<=1&&pct<.35&&pressure>=0;
    if(!crisis&&r.active<=r.places||!gap&&pressure<.65||intake>=3&&pressure<1||pct>=.65&&pressure<1)continue;
    const score=pressure*.75+gap*.055+(.50-pct)*1.5-intake*.23+u01('amPause:'+y,s.n)*.62;
    if(score<.98)continue;
    const gifts=Object.values(s.gy||{}).filter(v=>v===y).length;
    cand.push({n:s.n,a:s.area,w:row.w,l:row.l,intake,gap,gifts,score});
  }
  const risk=[], seen=new Set(), taken=amNewTaken(), opening=[];
  const hard=cand.some(c=>regions[c.a].gap<=-1);
  const cap=hard?3:1+Number(u01('amCloseCap',y)<.45);
  for(const c of cand.sort((a,b)=>b.score-a.score||a.n.localeCompare(b.n,'ko'))){
    if(seen.has(c.a)||risk.length>=cap)continue;
    seen.add(c.a); risk.push(c);
  }
  for(const r of Object.values(regions)){
    if(seen.has(r.a))continue;
    const candidate=amOpeningCandidate(r,y,taken);
    if(candidate){ opening.push(candidate); taken.add(candidate.n); }
  }
  const open=opening.sort((a,b)=>b.score-a.score||a.n.localeCompare(b.n,'ko')).slice(0,3);
  life.plan={y,risk,open};
  if(open.length||risk.length){
    const lines=[];
    if(risk.length)lines.push('휴부 심의 '+risk.map(x=>x.n).join('·'));
    if(open.length)lines.push('창단 준비 '+open.map(x=>x.n).join('·'));
    wire('아마',(y+1)+'년 고교 야구부 모집 · '+lines.join(' / '));
    if(risk.length&&ME()>=0){
      mail('스카우트팀','야구부 존속 심의 · '+risk.map(x=>x.n).join('·'),
        '12월까지 운영비나 장비를 지원받으면 내년에도 출전할 수 있습니다. 지역 구단의 운영비 지원은 연 '+AM_SUPPORT.grant.limit+'곳까지입니다.\n'+
        risk.map(x=>x.n+'('+x.a+') · '+x.w+'승 '+x.l+'패 · '+(x.gap?'부족액 '+money(x.gap):'지역 선수 모집난')).join('\n'),
        {kind:'스카우트',acts:[{l:'야구부 현황',a:'amDesk',v:'cycle'}]});
    }
  }
  return life.plan;
}
const schFarmOnAny=(s,y)=>Object.values(s?.farm||{}).some(v=>v===y);

/* Transfers retain their player id. A depth player also keeps his original
   name/skill seed and photo. Only the receiving stat slot changes. Leaving the
   old year's rows where they were keeps school leaderboards reproducible. */
const AM_MOVE_SLOT=16;
let _amMoveIndex=null;
function amMoves(){
  const list=G?.amLife?.moves;
  if(!list?.length)return null;
  if(_amMoveIndex?.list===list&&_amMoveIndex.size===list.length)return _amMoveIndex;
  const incoming=new Map(), byId=new Map();
  for(const m of list){
    if(!incoming.has(m.to))incoming.set(m.to,[]);
    incoming.get(m.to).push(m);
    byId.set(m.id,m);
  }
  return _amMoveIndex={list,size:list.length,incoming,byId};
}
function amIncoming(n,y){
  return (amMoves()?.incoming.get(n)||[]).filter(m=>m.y<=y&&y<=m.ey+2);
}
function amMoveSlot(n,ey,isP,i){
  return i<AM_MOVE_SLOT?null:amMoves()?.incoming.get(n)?.find(m=>m.ey===ey&&!!m.P===!!isP&&m.j===i);
}
function amRelocate(s,y){
  const enrolled=Object.values(G.amU.L).filter(e=>!e.c&&e.s===s.n&&e.gy>=y);
  const depth=amFill(s.n,y-1,'hs',s.lv).filter(f=>f.gr<3);
  const counts={}, moves=G.amLife.moves, a=areaDef(s.area);
  const tin=G.hsq?.tin?.y===y?G.hsq.tin.m:{};
  // Use established regional programs. A second closure cannot displace a
  // transfer again. Nobody is forced into a director's personally chosen squad.
  const hosts=AM_B0.flatMap(b=>b.hs).map(n=>G.schools[n]).filter(x=>x&&x.n!==hsDir()?.n);
  const workloads={};
  // Reserve a full first-year intake before admission. Only capacity in the
  // returning grades is available. All closures share the annual transfer cap.
  for(const h of hosts){
    const returning=amFill(h.n,y,'hs',h.lv).filter(f=>f.gr>1).length;
    workloads[h.n]=returning+HSI_Q;
  }
  for(const e of Object.values(G.amU.L))if(!e.c&&e.gy>=y&&e.gy<y+2&&workloads[e.s]!=null)workloads[e.s]++;
  const order=hosts.map(h=>({n:h.n,dist:h.area===s.area?0:areaDef(h.area)?.reg===a.reg?1:2,
    tie:u01('amHost:'+s.n+':'+y,h.n)}));
  const dest=()=>{
    const score=h=>h.dist*100+(counts[h.n]||0)*4+(workloads[h.n]||0)+h.tie;
    const h=order.filter(({n})=>(tin[n]||0)+(counts[n]||0)<HSQ_IN_MAX&&workloads[n]+(counts[n]||0)<HSQ_SQ_MAX)
      .sort((a,b)=>score(a)-score(b))[0];
    if(!h)return null;
    counts[h.n]=(counts[h.n]||0)+1;
    return h.n;
  };
  const assigned=[...enrolled,...depth].map(dest);
  if(assigned.some(n=>!n))return null;
  for(const [n,v] of Object.entries(counts))tin[n]=(tin[n]||0)+v;
  hsqStore().tin={y,m:tin};
  for(const e of enrolled){
    const to=assigned.shift();
    e.amFrom={n:s.n,y}; e.s=to; e.a=G.schools[to].area;
  }
  for(const f of depth){
    const to=assigned.shift(), P=+f.isP;
    let j=AM_MOVE_SLOT;
    while(moves.some(m=>m.to===to&&m.P===P&&m.ey===f.ey&&m.j===j))j++;
    moves.push({from:s.n,to,id:f.id,ey:f.ey,P,i:f.i,j,y});
  }
  return counts;
}

function amPause(s,y){
  const record=G.amNew?.find(x=>x.n===s.n);
  if(!record?.f)return null;
  const moves=amRelocate(s,y);
  if(!moves)return null;
  if(s.coach){
    hs5CoachChange(s,s.coach);
    schDropMarket(s.coach.id);
    cpFromHs(s,s.coach);
    s.coach=null;
  }
  hsoClose(s);
  if(s.cpAssist){
    if(!cpList().some(x=>x.id===s.cpAssist.id))cpList().push(s.cpAssist);
    delete s.cpAssist;
  }
  (record.gaps||(record.gaps=[])).push([y]);
  s.paused=y;
  G.amLife.sleep[s.n]=s;
  delete G.schools[s.n];
  return moves;
}
function amOpenLocal(x,y){
  let s=amSleeping(x.n);
  if(x.back){
    const gap=G.amNew?.find(a=>a.n===x.n)?.gaps?.at(-1);
    if(!s||!gap||gap.length!==1||y<s.paused+2)return false;
    gap.push(y);
    delete s.paused; delete G.amLife.sleep[x.n];
  }else{
    if(G.schools[x.n]||G.amNew.some(a=>a.n===x.n)||G.amGrow?.P?.some(a=>a.n===x.n))return false;
    G.amNew.push({n:x.n,a:x.a,c:0,y,f:1,local:1});
    s={n:x.n,area:x.a,lv:Math.round(41+u01('amStartLv',x.n)*14),rel:{},gy:0,born:y,fill:1};
  }
  G.schools[s.n]=s;
  s.est=dnum(y,1,1);
  s.coach=amCoachSeed('amStartCoach',x.n,y,()=>schNewCoach(s,true));
  s.coach.y0=y;
  s.hs5CoachSince=y;
  return true;
}
function amLocalWinter(y){
  const life=G.amLife;
  if(!amLocalOn()||!life||life.last>=y||!G.schools)return null;
  life.moves=(life.moves||[]).filter(m=>m.ey>=y-AM_DEP_KEEP);
  const plan=life.plan;
  if(!plan||plan.y!==y-1)return null;
  const row={y,off:[],open:[],safe:[]}, regions=amRegions(), alumni=amAlumCounts();
  for(const r of plan.risk){
    const s=G.schools[r.n];
    if(!s)continue;
    const saved=amRiskSaved(s,r,y-1,regions[s.area],alumni);
    const moves=saved?null:amPause(s,y);
    if(moves){
      row.off.push({n:s.n,a:s.area,moves});
      // Older pending plans can contain more than one school in an area.
      regions[s.area].active--;
    }
    else row.safe.push({n:s.n,a:s.area,why:saved||'전학 유예'});
  }
  for(const x of plan.open)if(amOpenLocal(x,y))row.open.push({n:x.n,a:x.a,back:x.back||0});
  life.last=y;
  delete life.plan;
  if(row.off.length||row.open.length){
    amNewSync();
    G.hsdOpen=null;
    _amRos=null; _amFE=null; _amFYR=null; _hsqMem=null; _hsPrC=null;
    if(G.f29&&typeof schoolBenchPhotos==='function')schoolBenchPhotos(G);
  }
  row.total=AREA.reduce((k,a)=>k+a.hs.length,0);
  life.hist.unshift(row); life.hist.length=Math.min(life.hist.length,AM_LOCAL_HIST);
  const lines=[...row.open.map(x=>x.n+(x.back?' 재창단':' 창단')),
    ...row.off.map(x=>x.n+' 휴부 · '+Object.values(x.moves).reduce((a,b)=>a+b,0)+'명 전학'),
    ...row.safe.map(x=>x.n+' 존속('+x.why+')')];
  if(lines.length)wire('아마','고교 주말리그 '+row.total+'개교 · '+lines.join(' / '));
  return row;
}
