/* Annual amateur drafts are independent from the domestic rookie pool.
   AAA recommends to its parent organization. There is only one US class.
   Store seeds, selections, lottery results and shortlists, never scouting
   caches or hundreds of unselected players. */
const OVGM_DRAFT_ROUNDS={MLB:20,NPB:6,CPBL:6};
const OVGM_DRAFT_LEAGUES=Object.keys(OVGM_DRAFT_ROUNDS);
const ovgmDraftLeague=lg=>lg==='AAA'?'MLB':lg;
const ovgmAcademy=lg=>lg==='MLB'?'AAA':lg;
const ovgmDrafts=lg=>G?.ovgm?.drafts?.[ovgmDraftLeague(lg)]||[];
const ovgmDraft=(lg,y=G.year)=>ovgmDrafts(lg).find(d=>d.y===y);
const ovgmDraftTeam=(d,j=ovgmJob())=>!!j&&d?.lg===ovgmDraftLeague(j.lg)?j.c:-1;
function ovgmDraftDate(lg,y=G.year){
  if(lg==='CPBL')return dnum(y,6,30);
  if(lg==='NPB'){
    const first=dnum(y,10,1);
    return first+(4-dobj(first).w+7)%7+21;
  }
  return ovusDates(y)?ovusDraftDate(y):dnum(y,7,12);
}
function ovgmDraftCreate(lg,y=G.year,existingSeed=null){
  lg=ovgmDraftLeague(lg);
  if(!Object.hasOwn(OVGM_DRAFT_ROUNDS,lg))return null;
  const seed=existingSeed??rngHash('ovgm-draft',lg,y,G.startY,G.teams?.[0]?.scoutSd);
  const history=G.ovl?.[lg]?.h?.find(row=>row.y===y-1);
  const n=OVL_C[lg].length,order=ovgmSeq(n),pct=c=>(history?.w?.[c]||0)/Math.max(1,OVL_G[lg]-(history?.t?.[c]||0));
  const tie=c=>rngHash(seed,'order',c),post=c=>c===history?.ch?3:c===history?.ru?2:history?.po?.includes(c)?1:0;
  order.sort((a,b)=>(lg==='MLB'?post(a)-post(b):0)||pct(a)-pct(b)||tie(a)-tie(b));
  const first=order.slice();
  if(lg==='MLB'){
    const weights=[165,165,165,132,100,75,55,39,27,18,14,11,9,8,6,5,4,2];
    const rnd=seededRand(seed+':lottery');
    const eligible=order.filter(c=>!post(c)).slice(0,weights.length);
    const lots=eligible.map((c,i)=>({c,w:weights[i]})),win=[];
    while(lots.length&&win.length<6){
      let x=rnd()*lots.reduce((s,row)=>s+row.w,0);
      const index=lots.findIndex(row=>(x-=row.w)<0);
      win.push(lots.splice(index,1)[0].c);
    }
    first.splice(0,n,...win,...order.filter(c=>!win.includes(c)));
  }
  return {lg,y,seed,day:ovgmDraftDate(lg,y),...(lg==='MLB'&&ovusDates(y)?{twoDays:1}:{}),rounds:OVGM_DRAFT_ROUNDS[lg],order,first,picks:[],...(!history?{provisional:1}:{})};
}
function ovgmDraftView(lg){
  const d=ovgmDraft(lg);
  if(d)return d;
  // An old save with games in the books keeps its original rookie cycle.
  const now=(ovgmSeason(ovgmDraftLeague(lg))||G.day<=ovgWin()[0])&&G.day<=ovgmDraftDate(lg);
  const y=now?G.year:G.year+1;
  return ovgmDraft(lg,y)||ovgmDraftCreate(lg,y);
}
/* The October draft can predate the Japan Series archive. A complete live standings table is sufficient. */
function ovgmNpbDraftOrder(y){
  const L=G.ovl?.NPB,gm=L?.cur?.y===y?L.cur.gm:null;
  const rank=gm?.rules===1&&gm.W.every((_,c)=>ovgmGP(gm,c)===OVL_G.NPB)
    ?ovgmRanks('NPB',gm):L?.h?.find(row=>row.y===y)?.order;
  if(!rank||rank.length!==OVL_C.NPB.length)return null;
  // 2026 Pacific, 2025 Central; the leagues alternate priority.
  const last=side=>rank.filter(c=>OVL_C.NPB[c][2]===side).reverse();
  const priority=1-y%2,one=last(priority),two=last(1-priority);
  return one.flatMap((c,i)=>[c,two[i]]);
}
function ovgmDraftOrder(d,r){
  if(r===1)return d.first;
  if(d.lg!=='NPB')return d.order;
  const order=d.roundOrder||(!d.done&&d.picks.length<=d.order.length?ovgmNpbDraftOrder(d.y):null)||d.order;
  return r%2===1?order.slice().reverse():order;
}
const ovgmDraftToken=d=>[d.y,d.picks.length,d.wave||0].join('-');
const ovgmDraftRound=d=>Math.min(d.rounds,1+Math.floor(d.picks.length/d.order.length));
function ovgmDraftDue(){
  if(!G?.ovgm?.job||!ovgmLive())return null;
  const j=ovgmJob(),d=j&&ovgmDraft(j.lg);
  return d&&!d.done&&d.wait===j.c&&G.day>=d.day?d:null;
}
const OVGM_DRAFT_POOL=new Map();
function ovgmClass(d){
  const key=d.lg+':'+d.seed;
  if(OVGM_DRAFT_POOL.has(key))return OVGM_DRAFT_POOL.get(key);
  const size=d.rounds*d.order.length+Math.max(30,d.order.length*3);
  const lg=ovgmAcademy(d.lg),st=wpsSt(lg),sd=wpsSd(lg),used=new Set();
  const nat={AAA:'us',NPB:'jp',CPBL:'tw'}[lg];
  const pool=withRng(rngHash(d.seed,'class'),()=>ovgmSeq(size).map(x=>{
    const a=pick([18,18,19,20,21,21,22,22]),P=R()<.5;
    const pos=P?(R()<.57?'SP':'RP'):pick(['C','1B','2B','SS','SS','3B','LF','CF','RF']);
    const n=wpsName(nat,used);
    const level=(a-20)*.27+N(-1.25,.8);
    const skill=Math.round(clamp(st+sd*level,24,73));
    const ceiling=Math.round(clamp(skill+(23-a)*1.65+N(6,4),skill+1,80));
    const hand=R()<.26?'좌':'우',bat=R()<.05?'양':R()<.34?'좌':'우';
    return {x,n,nat,P,pos,a,skill,ceiling,hand,bat};
  }));
  if(OVGM_DRAFT_POOL.size>=12)OVGM_DRAFT_POOL.delete(OVGM_DRAFT_POOL.keys().next().value);
  OVGM_DRAFT_POOL.set(key,pool);return pool;
}
// The club's scout supplies estimates. AI teams use exactly the same reports.
function ovgmBoard(d,lg,c){
  const scout=ovgmCoach(lg,c,'sc'),o=ovgmOffice(lg,c);
  const noise=clamp((80-scout.skill)/4,1.5,12),rnd=seededRand([d.seed,lg,c,scout.id].join(':'));
  const w=o.policy==='youth'?.68:o.policy==='win'?.31:.5;
  const estimate=(v,width)=>clamp(Math.round(v+(rnd()+rnd()-1)*width),20,80);
  return ovgmClass(d).map(p=>{
    const now=estimate(p.skill,noise),future=Math.max(now,estimate(p.ceiling,noise*1.35));
    return {x:p.x,n:p.n,a:p.a,P:p.P,pos:p.pos,hand:p.hand,bat:p.bat,now,future,score:now*(1-w)+future*w};
  }).sort((a,b)=>b.score-a.score||b.future-a.future||a.x-b.x);
}
function ovgmScoutMark(lg,c,y,x){
  if(!ovgmAllowed(lg,c,false))return '담당 구단에서만 지정할 수 있습니다.';
  const d=ovgmDraftView(lg);
  if(d.y!==y||d.done||!Number.isInteger(x)||!ovgmClass(d)[x]||d.picks.some(p=>p.x===x))return '이 후보는 지금 관심 명단에 넣을 수 없습니다.';
  if(!ovgmDraft(lg,y)){
    const drafts=(G.ovgm.drafts??={})[d.lg]??=[];
    drafts.unshift(d);if(drafts.length>5)drafts.length=5;
  }
  const list=(d.watch??={})[c]??=[];
  for(let i=list.length-1;i>=0;i--)if(d.picks.some(p=>p.x===list[i]))list.splice(i,1);
  const index=list.indexOf(x);
  if(index>=0)list.splice(index,1);
  else if(list.length>=30)return '관심 명단은 최대 30명입니다.';
  else list.push(x);
  return '';
}
function ovgmDraftRun(d,manual=null,auto=false){
  if(d.done||G.day<d.day)return;
  if(d.lg==='NPB'&&!d.roundOrder&&d.picks.length<=d.order.length){ const final=ovgmNpbDraftOrder(d.y); if(final)d.roundOrder=final; }
  if(d.twoDays&&auto)d.delegate=1;
  const j=ovgmJob(),user=ovgmDraftTeam(d,j),n=d.order.length;
  const boards=[],taken=new Set(d.picks.map(p=>p.x)),pool=ovgmClass(d);
  const b=c=>boards[c]??=ovgmBoard(d,c===user?j.lg:d.lg,c);
  const choose=c=>{
    if(c===user&&manual!=null&&manual>=0)return manual;
    const watched=d.watch?.[c]?.find(x=>!taken.has(x));
    if(watched!=null)return watched;
    return b(c).find(p=>!taken.has(p.x)).x;
  };
  const pickOne=(c,r,x)=>{
    const pick={c,r,x};
    if(c===user&&manual===x)pick.manual=1;
    d.picks.push(pick);taken.add(x);
  };
  const pause=c=>c===user&&!auto&&manual==null;
  const wave=d.lg==='NPB'&&d.picks.length<n;
  delete d.wait;
  if(wave){
    // All bids in a wave are simultaneous. The losing clubs try again
    // with the awarded players removed, even after a save and reload.
    let clubs=d.order.filter(c=>!d.picks.some(p=>p.c===c));
    while(clubs.length){
      if(clubs.some(pause)){d.wait=user;return;}
      const bids=new Map();
      for(const c of clubs){
        const x=choose(c);
        if(!bids.has(x))bids.set(x,[]);
        bids.get(x).push(c);
      }
      d.wave=(d.wave||0)+1;clubs=[];
      for(const [x,group] of bids){
        const winner=group[rngHash('lot',d.seed,d.wave,x)%group.length];
        if(group.length>1){
          (d.lots??=[]).push({x,wave:d.wave,clubs:group,win:winner});
          for(const c of group)if(c!==winner)clubs.push(c);
        }
        pickOne(winner,1,x);
      }
      manual=null;
    }
  }
  while(d.picks.length<n*d.rounds){
    if(d.twoDays&&G.day===d.day&&d.picks.length===4*n){
      ovgmCloseNote(d.mid,'첫날 지명 완료','5라운드는 내일 시작합니다.');delete d.mid;
      return;
    }
    const r=ovgmDraftRound(d),c=ovgmDraftOrder(d,r)[d.picks.length%n];
    if(pause(c)){d.wait=user;return;}
    pickOne(c,r,choose(c));
    if(c===user)manual=null;
  }
  d.done=1;delete d.watch;delete d.delegate;
  ovgmCloseNote(d.mid,'지명 완료','신인 지명이 끝났습니다.');delete d.mid;
  for(const c of d.order){
    const first=d.picks.find(p=>p.c===c);
    const title='신인 '+d.rounds+'명 지명 · 1순위 '+pool[first.x].n;
    ovgmLog(ovgmSlot(d.lg,c),title);
    if(d.lg==='MLB')ovgmLog(ovgmSlot('AAA',c),'상위 구단 '+title);
    if(c===user)ovgmNote(j.lg,c,'신인 지명 완료',title+'. 단장실의 드래프트에서 육성 명단과 우선 등록 선수를 확인하세요.');
  }
}
function ovgmDraftPick(lg,c,token,x){
  const d=ovgmDraftDue();
  if(!ovgmAllowed(lg,c,false)||!d||d.wait!==c||ovgmDraftToken(d)!==token)return '이미 진행된 지명입니다. 현재 순번을 다시 확인해 주세요.';
  if(!Number.isInteger(x)||x< -2||x>=ovgmClass(d).length||d.picks.some(p=>p.x===x))return '지명할 수 없는 후보입니다.';
  ovgmDraftRun(d,x,x===-2);return '';
}
function ovgmDraftTick(){
  if(!G.ovgm||!ovgmLive())return;
  for(const lg of OVGM_DRAFT_LEAGUES){
    // A shortlist created during the previous season must not freeze the
    // lottery before the previous champion and final standings are known.
    for(const pending of ovgmDrafts(lg)){
      if(!pending.provisional||pending.done||pending.picks.length||pending.wait!=null)continue;
      if(!G.ovl[lg].h.some(h=>h.y===pending.y-1))continue;
      const final=ovgmDraftCreate(lg,pending.y,pending.seed);
      pending.order=final.order;pending.first=final.first;delete pending.provisional;
    }
    let d=ovgmDraft(lg);
    if(!d){
      if(!ovgmSeason(lg))continue;
      const list=(G.ovgm.drafts??={})[lg]??=[];
      list.unshift(d=ovgmDraftCreate(lg));
      if(list.length>5)list.length=5;
    }
    if(d.done)continue;
    const j=ovgmJob(),user=ovgmDraftTeam(d,j);
    if(user>=0&&G.day===d.day-7)
      ovgmNote(j.lg,user,'신인 드래프트 7일 전',dmd(d.day)+'에 지명합니다. 드래프트에서 후보를 살펴보고 관심 명단을 정하세요.');
    if(G.day<d.day||d.wait===user)continue;
    ovgmDraftRun(d,null,!!d.delegate||G.day>d.day+(d.twoDays?1:0));
    if(d.wait!=null&&j)d.mid=ovgmNote(j.lg,user,'신인 드래프트 지명 차례입니다',
      '단장실에서 선수를 '+(j.lg==='AAA'?'추천':'지명')+'하거나 스카우트에게 남은 지명을 맡기세요.',true)?.id;
  }
}
