/* A pro club that helped both levels can host one opening exhibition in March.
   Schools must still be playing. Prefer pairs from the same area, then the first
   completed partnership. A school cannot play twice or sell a draft right. */
function amInvitePairs(y){
  const supported=new Map(), choices=[];
  for(const s of amLocalPrograms()){
    const x=amSupportOf(s,y);
    if(!x)continue;
    const seen=new Set();
    for(const v of [x.grant,x.mentor].filter(Boolean).sort((a,b)=>a.d-b.d)){
      if(seen.has(v.tid)||!amLocalReach(s,v.tid))continue;
      seen.add(v.tid);
      if(!supported.has(v.tid))supported.set(v.tid,{hs:[],un:[]});
      supported.get(v.tid)[G.schools?.[s.n]?'hs':'un'].push({s,d:v.d});
    }
  }
  for(const [tid,{hs,un}] of supported)for(const a of hs)for(const b of un){
    choices.push({tid,hs:a.s.n,un:b.s.n,local:a.s.area===b.s.area,d:Math.max(a.d,b.d),
      rank:u01('amInvite:'+y+':'+tid,a.s.n+'|'+b.s.n)});
  }
  const hosts=new Set(), used=new Set();
  return choices.sort((a,b)=>b.local-a.local||a.d-b.d||a.rank-b.rank).filter(x=>{
    if(hosts.has(x.tid)||used.has(x.hs)||used.has(x.un))return false;
    hosts.add(x.tid);used.add(x.hs);used.add(x.un);return true;
  });
}
/* A single observation of actual participants. The appearance is not an official
   at-bat. The same IDs are used for ordinary players, transfer students and seniors. */
function amInviteObserve(u,tid){
  if(u.kind==='f'){
    const ob=amFS().ob, v=ob[u.id]||(ob[u.id]={});
    v[tid]=Math.min(OBS_MAX,(v[tid]||0)+1);
  }else if(u.kind!=='x')obsAdd(u.src,tid,1);
}
function amInviteDay(S,d){
  if(!amCrownOn(S)||!amLocalOn()||d!==G.day||d!==dnum(S.y,3,1)||S.last>=d||S.recaps?.invite)return 0;
  const pairs=amInvitePairs(S.y-1);
  if(!pairs.length)return 0;
  const teams=amRosters(S.y), recaps=S.recaps||(S.recaps={hs:[],col:[],cup:[]}), games=recaps.invite=[];
  // Keep normal pitcher rest, but don't enter the result in either standings,
  // the official pitching rotation, record books, awards or draft statistics.
  const scratch={y:S.y,env:S.env,rest:S.rest,hsLoad:S.hsLoad,live:false};
  for(const {tid,hs,un} of pairs){
    if(!teams[hs]||!teams[un])continue;
    const g=amGame(scratch,{h:un,a:hs,lvl:'col'},d,teams);
    if(!g)continue;
    const senior=[];
    for(const {u} of g.M.values()){
      if(u.kind==='x')continue;
      amInviteObserve(u,tid);
      if(u.sch===hs&&u.gr===3)senior.push(u.id);
    }
    const stage=tshort(tid)+' 초청전';
    const game={d,lvl:'invite',tid,h:un,a:hs,hs:g.hs,as:g.as,w:g.w,line:g.line,stage,
      tags:amGameStory(g).tags,stars:amRecapStars(g),senior};
    games.push(game);
    if(tid===ME()||hsDir()?.n===hs||[hs,un].some(n=>G.amFw?.[ME()]?.includes('s:'+n))){
      wire('아마',stage+' · '+hs+' '+g.as+'–'+g.hs+' '+un+' · 출전 선수 관찰을 마쳤습니다.',{tid});
    }
  }
  _amFE=null;_dcc=null;
  return games.length;
}
/* The invitation can influence a senior's choice among available varsity places.
   No seat is reserved and the admission order still comes from the regular season. */
function amInviteFor(e){
  if(!e||G.amL?.y!==G.year)return null;
  return G.amL.recaps?.invite?.find(g=>g.a===e.s&&g.senior.includes(e.id))||null;
}
function amInviteAdmission(e,entry){
  const g=amInviteFor(e);
  if(!g||g.h!==entry.s)return;
  (g.admitted||(g.admitted=[])).push({id:entry.id,n:entry.n});
  if(g.tid===ME()||hsDir()?.n===g.a)wire('아마',g.stage+'에서 맞붙은 '+g.a+' '+e.n+', '+g.h+' 야구부로 진학',{tid:g.tid});
}
