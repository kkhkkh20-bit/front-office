/* Public leads only. A lead remembers the subject, clubs and the dates of on-record
   developments. Bids, counter packages, club valuations and player secrets stay out.
   Nothing here calls news(), mail(), stop() or the main random stream. */
const GAL_DESK_LIMIT=24, GAL_DESK_DAYS=45;
function galDeskLog(){
  return Array.isArray(G.galDesk)?G.galDesk.filter(q=>q&&typeof q.id==='string'&&Number.isInteger(q.d)&&
    q.d<=G.day&&q.d>=G.day-GAL_DESK_DAYS&&q.a!==q.b&&G.teams[q.a]&&G.teams[q.b]&&q.pid!=null&&q.nm):[];
}
function galDeskLive(a,b,pid){
  return galDeskLog().find(q=>q.a===a&&q.b===b&&q.pid===pid&&q.kind!=='fa'&&
    G.day-(q.steps?.at(-1)?.d??q.d)<=7&&G.day<=q.until);
}
function galDeskAdd(kind,a,b,p){
  if(WORLD_BUILD>0||!p?.name||p.retired||p.prospect||a===b||!G.teams[a]||!G.teams[b])return null;
  const d=G.day, pid=p.id, id=[kind,d,a,b,pid].join(':'), log=galDeskLog();
  const same=log.find(q=>q.id===id);
  if(same)return same;
  const per=period(), deadline=kind!=='fa'&&per==='season'?tradeDL():null;
  const q={id,kind,d,a,b,an:tnick(a),bn:tnick(b),pid,nm:p.name,pos:posLabel(p)||(p.isP?'투수':'야수'),pitch:!!p.isP,
    age:p.age,per,until:deadline??d+21,steps:[]};
  G.galDesk=[q,...log].slice(0,GAL_DESK_LIMIT);
  return q;
}
/* An inquiry is an explicit narrative action. Browsing, estimating terms, opening
   a confirmation sheet and cancelling it must all remain read-only. */
function galDeskCanAsk(tid,pid){
  const p=G.players[pid];
  return !WORLD_BUILD&&!G.unemp&&G.user!=null&&!!G.teams[G.user]&&!!G.teams[tid]&&tid!==G.user&&
    !!p&&!p.retired&&!p.prospect&&tradeOpen()&&tradeEligible(p,{tid,ntc:false});
}
function galDeskAsk(tid,pid){
  if(!galDeskCanAsk(tid,pid))return null;
  galTipNote(G.user,tid,[pid]);
  return galDeskLive(G.user,tid,pid)||galDeskAdd('ask',G.user,tid,G.players[pid]);
}
function galDeskAttempt(tid,give,get){
  if(WORLD_BUILD>0||G.unemp)return null;
  const buy=get.length>0, pid=buy?get[0]:give[0], a=buy?G.user:tid, b=buy?tid:G.user;
  const p=G.players[pid];
  if(!p||p.team!==b)return null;
  if(buy)galTipNote(a,b,get);
  return galDeskLive(a,b,pid)||galDeskAdd(buy?'ask':'sale',a,b,p);
}
function galDeskReply(q,k){
  if(!q||WORLD_BUILD>0||!galDeskLog().includes(q))return false;
  const rows=Array.isArray(q.steps)?q.steps:[], d=G.day, last=rows.at(-1);
  if(last?.k===k&&last.d===d)return false;
  // Repeated rounds can alternate in a day. Keep only the newest occurrence of each stage.
  q.steps=[...rows.filter(x=>x.d!==d||x.k!==k),{k,d}].slice(-5);
  return true;
}
function galDeskDecline(tr){
  const buy=tr.get.length>0, pid=buy?tr.get[0]:tr.give[0];
  const q=galDeskLive(buy?G.user:tr.tid,buy?tr.tid:G.user,pid);
  return !!(tr.counters?.length&&q?.steps?.at(-1)?.k==='counter'&&galDeskReply(q,'drop'));
}
/* League desk. A public listing can invite a fan theory, not a report of an actual
   bid. FA leads draw from live interest and plausible outside destinations so an
   unnamed-source story is never a reliable way to read the opponents' offer book. */
function galDeskDaily(){
  if(WORLD_BUILD>0||!G.cal||!G.teams?.length)return;
  const day=G.day, log=galDeskLog(), r=galRng('market desk',day);
  const used=(kind,n)=>log.some(q=>q.kind===kind&&day-q.d<n);
  const recent=id=>log.some(q=>q.pid===id&&day-q.d<=14);
  const pick=L=>L.length?galPick(r,L):null;
  const others=b=>G.teams.map(t=>t.id).filter(t=>t!==b&&t!==G.user);
  const F=G.fa;
  if(F?.open&&!F.closed&&!used('fa',5)){
    const pool=(F.pool||[]).map(id=>G.players[id]).filter(p=>p&&!p.foreign&&!p.retired&&!p.prospect&&
      p.team==null&&G.teams[p.faFrom]&&!recent(p.id));
    const active=p=>Object.keys(F.ai?.[p.id]||{}).map(Number).filter(t=>t!==p.faFrom&&t!==G.user&&G.teams[t]);
    const own=p=>!G.unemp&&p.faFrom!==G.user&&faOfferLive(p.id);
    const p=pick(pool.filter(own))||pick(pool.filter(p=>active(p).length))||pick(pool);
    if(p){
      const dest=own(p)?G.user:((r()<.67?pick(active(p)):null)??pick(others(p.faFrom)));
      if(dest!=null)galDeskAdd('fa',dest,p.faFrom,p);
    }
  }
  if(!tradeOpen())return;
  if(!G.unemp&&!used('incoming',5)){
    const offers=(G.offers||[]).filter(o=>o&&o.from!==G.user&&G.teams[o.from]&&o.exp>=day&&o.day<=day&&
      o.get?.length&&G.players[o.get[0]]?.team===G.user&&!recent(o.get[0]));
    const o=pick(offers);
    if(o)galDeskAdd('incoming',o.from,G.user,G.players[o.get[0]]);
  }
  if(day%10!==0||used('listed',10))return;
  const list=Object.values(G.players).filter(p=>p?.aiListed&&p.team!==G.user&&G.teams[p.team]&&
    !p.retired&&!p.prospect&&!recent(p.id)&&tradeEligible(p,{tid:p.team}));
  const p=pick(list.filter(p=>p.aiUrg))||pick(list);
  if(!p)return;
  const a=pick(others(p.team));
  if(a!=null)galDeskAdd('listed',a,p.team,p);
}
