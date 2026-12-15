/* A small newsroom notebook, independent of player values and trade decisions.
   Tips start blind. On the next date the writer names the subject. The published
   claim ("contact" or "move by a date") determines how the follow-up is judged. */
const GAL_TIP_NAMES=['외야매점','문서파쇄기','구단버스뒷자리','라커룸슬리퍼','복사기옆자리','원정호텔조식','3루쪽택배','구겨진영수증',
  '불펜문지기','출입증두고옴','통로쪽좌석','구장앞세탁소','기자석멀티탭','주차권두장','내야복도끝','우천대기중',
  '빙수파는날','삼거리세차장','3루경비실','예약발권중','매표소옆줄','캠프통역친구','야식배달부','타격망뒤쪽',
  '당일특송','원정팀세탁기','도장뚜껑','단장실화분','주차장고양이','통로에선사람','라디오막내','출장비정산'];
const galTipName=i=>GAL_TIP_NAMES[i%GAL_TIP_NAMES.length]+(i<GAL_TIP_NAMES.length?'':String(Math.floor(i/GAL_TIP_NAMES.length)+1));
const galTipWriter=i=>({nick:galTipName(i),gonik:'tip',tid:null});
function galInitials(s){
  return [...String(s||'').normalize('NFC')].map(c=>{
    const i=c.charCodeAt(0)-0xac00;
    return i>=0&&i<11172?'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor(i/588)]:/[a-z0-9]/i.test(c)?c.toUpperCase():'';
  }).join('');
}
const galTipUnsafe=s=>/ㅅㅂ|ㅂㅅ|ㅅㄲ|ㅈㄹ|ㅈㄴ|ㅆㅂ|ㄲㅈ|ㅁㅊ/.test(s);
function galTipCode(tid,club=tnick(tid)){
  const abbr=galInitials(club).slice(0,2);
  return abbr&&/[ㄱ-ㅎ]/.test(abbr)&&!galTipUnsafe(abbr)?abbr:'모 구단';
}
function galTips(before=Infinity){
  const L=G.galTips?.v===1&&Array.isArray(G.galTips.L)?G.galTips.L:[];
  return L.filter(q=>q&&q.n>0&&q.nm&&q.d<=G.day&&q.d<before&&q.d>=G.day-GAL_DESK_DAYS&&
    Array.isArray(q.picks)&&q.picks.length&&q.picks.every(x=>x&&G.teams[x.a]&&Number.isInteger(x.by))&&G.teams[q.b]);
}
function galTipTable(before=Infinity){
  const sheet=new Map();
  for(const q of galTips(before))for(const [i,x] of q.picks.entries()){
    if(!sheet.has(x.by))sheet.set(x.by,{i:x.by,nick:galTipName(x.by),hit:0,miss:0,wait:0,unproven:0,streak:[]});
    const result=q.rd<before&&q.rd<=G.day?q.res?.[i]?.k:null;
    const row=sheet.get(x.by);
    row[result||'wait']++;
    if(result&&row.streak.length<2)row.streak.push(result);
  }
  return [...sheet.values()];
}
function galTipCodeBook(p,pool,r){
  const code=galInitials(p.name), others=pool.filter(o=>o.name!==p.name&&galInitials(o.name)===code);
  const candidates=others.filter(o=>o.team!==p.team);
  const twin=galPick(r,candidates.length?candidates:others);
  return {code,guesses:twin?(r()<.5?[p,twin]:[twin,p]).map(o=>({name:o.name,pos:posLabel(o)})):[]};
}
/* A public claim can concern a real inquiry or an entirely different team's
   supposed phone call. There is no "fake" flag in a pending claim. */
function galTipEvidence(q,day){
  const id=q.pid, F=G.fa, p=G.players[id], since=q.d;
  const bound=d=>Number.isInteger(d)&&d>=since&&d<=day;
  if(q.fa){
    const s=(F?.results||[]).find(x=>x.id===id&&bound(x.day)&&G.teams[x.to]);
    if(s)return {to:s.to};
  }
  const moved=(p?.tLog||[]).find(m=>bound(m.d)&&G.teams[m.t]&&(q.fa||m.f===q.b&&m.t!==q.b));
  if(moved)return {to:moved.t};
  for(const t of (G.trades||[]).slice(-20)){
    if(!bound(t.d))continue;
    if(t.tri){
      const l=t.tri.legs?.find(l=>l.id===id&&l.f===q.b);
      if(l)return {to:l.t};
    }else{
      if(t.with===q.b&&t.gi?.includes(id))return {to:t.me??G.user};
      if((t.me??G.user)===q.b&&t.go?.includes(id))return {to:t.with};
    }
  }
  for(const t of (G.lgTrades||[]).slice(0,30)){
    if(!bound(t.d))continue;
    if(t.b===q.b&&t.ag?.includes(id))return {to:t.a};
    if(t.a===q.b&&t.bg?.includes(id))return {to:t.b};
  }
  return {};
}
// A pending claim can concern a second player in a package, or the tenth name
// evaluated on a busy day. One sampled lead must not be our only evidence.
function galTipNote(a,b,ids,lookOnly=false){
  if(WORLD_BUILD>0||!G.galTips)return;
  for(const q of galTips()){
    if(q.res||q.fa||q.move||q.due<G.day||q.b!==b||!ids.includes(q.pid)||lookOnly&&!q.look)continue;
    const i=q.picks.findIndex(x=>x.a===a);
    if(i>=0&&q.seen?.[i]==null)(q.seen??={})[i]=G.day;
  }
}
// One name per shopping club on days when it actually priced player packages.
// A look is weaker than a phone call. It must never confirm a call or a transfer.
function galTipWatch(a,b,pid,ids=[pid]){
  if(WORLD_BUILD>0||a===G.user||b===G.user)return;
  galTipNote(a,b,ids,true);
  const W=G.galWatch||[];
  if(W.some(x=>x.a===a&&x.d===G.day))return;
  G.galWatch=[{d:G.day,a,b,pid},...W.filter(x=>G.day-x.d<=12)].slice(0,20);
}
function galTipContact(q,a,day){
  if(q.look&&(G.galWatch||[]).some(x=>x.a===a&&x.b===q.b&&x.pid===q.pid&&x.d>=q.d-8&&x.d<=day))return true;
  if(q.fa&&G.fa?.open&&!G.fa.closed&&G.players[q.pid]?.team==null){
    if(G.fa.ai?.[q.pid]?.[a]||a===G.user&&!G.unemp&&faOfferLive(q.pid))return true;
  }
  if(q.b===G.user&&(G.offers||[]).some(o=>o.from===a&&o.get?.includes(q.pid)&&o.day<=day&&o.exp>=q.d))return true;
  return galDeskLog().some(x=>x.a===a&&x.b===q.b&&x.pid===q.pid&&['ask','incoming'].includes(x.kind)&&x.d<=day&&x.d>=q.d-6);
}
// Remember the day corroborating evidence was present. An expiring FA bid or
// a rotated watch list cannot turn a true report into a retroactive denial.
function galTipRemember(q){
  if(q.res||q.move||q.d>G.day||q.due<G.day)return;
  q.picks.forEach(({a},i)=>{
    if(q.seen?.[i]==null&&galTipContact(q,a,G.day))(q.seen??={})[i]=G.day;
  });
}
function galTipSettle(q){
  galTipRemember(q);
  if(q.res||q.d>=G.day)return;
  const at=Math.min(q.due,G.day), {to}=galTipEvidence(q,at);
  // The desk runs before the day's AI trades, FA processing and user actions.
  // An actual transfer is conclusive. A missing one isn't until tomorrow.
  if(to==null&&G.day<=q.due)return;
  q.rd=G.day;
  if(to!=null)q.toClub=tnick(to);
  q.res=q.picks.map(({a},i)=>{
    if(q.move)return to===a?{k:'hit',why:'moved',to}:to!=null?{k:'miss',why:'elsewhere',to}:{k:'miss',why:'late'};
    if(to===a||q.seen?.[i]<=at||galTipContact(q,a,at))return {k:'hit',why:q.look?'look':'contact',to};
    // Absence of a deal alone says nothing about a phone call. Some columns
    // carry a fictional press denial. The rest stay uncorroborated.
    if((q.n+i)%4===0)return {k:'unproven',why:'unknown'};
    return {k:'miss',why:'denied'};
  });
}
// The gap from the deadline to free agency can outlast the public archive.
// Only the active writers keep their last two verdicts across this gap.
function galTipMemory(book){
  const form={};
  for(const by of book.cast){
    const notes=new Map((book.form?.[by]||[]).map(x=>[x.n,x]));
    for(const q of book.L||[]){
      if(!q?.res||q.rd>G.day||!Array.isArray(q.picks))continue;
      const i=q.picks.findIndex(x=>x?.by===by);
      if(i>=0&&q.res[i]?.k)notes.set(q.n,{n:q.n,d:q.d,k:q.res[i].k,name:q.nm,by});
    }
    if(notes.size)form[by]=[...notes.values()].sort((a,b)=>b.n-a.n).slice(0,2);
  }
  return form;
}
function galTipLineup(book,slot){
  const by=book.cast[slot], recent=book.form[by]||[];
  if(recent.length===2&&recent.every(x=>x.k==='miss')){
    book.cast[slot]=book.next++;
    return {by:book.cast[slot],fresh:true,old:by};
  }
  return {by,fresh:!recent.length&&!book.L.some(q=>q.picks.some(x=>x.by===by))};
}
// The prior story is about this player, not necessarily the same author.
// Its date and verdict stay quotable when that article leaves the archive.
function galTipPrevious(L,pid){
  const q=L.find(q=>q.pid===pid&&q.res?.[0]&&q.rd<=G.day);
  if(!q)return null;
  const x=q.picks[0];
  return {n:q.n,d:q.d,a:x.a,club:x.club||tnick(x.a),by:x.by,k:q.res[0].k};
}
function galTipDaily(){
  if(WORLD_BUILD>0||!G.cal||G.teams.length<3)return;
  const L=galTips();
  for(const q of L)galTipSettle(q);
  const F=G.fa, day=G.day, winter=!!(F?.open&&!F.closed&&F.pool?.length);
  if(!winter&&(!tradeOpen()||period()==='season'&&tradeDL()<=day))return;
  if(L.some(q=>day-q.d<(winter?3:4)))return;
  const book=G.galTips?.v===1&&Array.isArray(G.galTips.cast)?G.galTips:{v:1,n:0,next:3,cast:[0,1,2]};
  const n=book.n+1, r=galRng('tip desk',day,n), pick=arr=>arr.length?galPick(r,arr):null;
  const recent=galDeskLog(), usable=p=>p?.name&&!p.retired&&!p.prospect&&!p.foreign&&!p.ys&&!(p.joinY>G.year)&&
    /^[가-힣]{2,5}$/.test(p.name)&&!galTipUnsafe(galInitials(p.name));
  const free=winter?F.pool.map(id=>G.players[id]).filter(p=>usable(p)&&p.team==null&&G.teams[p.faFrom]):[];
  const fa=free.length>0&&(n%4!==0||!tradeOpen());
  if(!fa&&!tradeOpen())return;
  const pool=fa?free:Object.values(G.players).filter(p=>usable(p)&&G.teams[p.team]&&tradeEligible(p,{tid:p.team,ntc:false}));
  const choices=pool.filter(p=>!L.some(q=>q.pid===p.id&&day-q.d<18)&&!recent.some(q=>q.pid===p.id&&day-q.d<=2&&q.kind!=='incoming'));
  const kind=r(), move=kind<(fa ? .38 : .14), look=!move&&kind<(fa ? .68 : .82);
  const watched=p=>look?(G.galWatch||[]).filter(x=>day-x.d<=8&&x.pid===p.id&&x.b===p.team).map(x=>x.a):[];
  const live=p=>fa?[...Object.keys(F.ai?.[p.id]||{}).map(Number).filter(t=>G.teams[t]&&t!==p.faFrom),
      ...(!G.unemp&&p.faFrom!==G.user&&faOfferLive(p.id)?[G.user]:[])]:
    [...watched(p),...(G.offers||[]).filter(o=>o.exp>=day&&o.get?.includes(p.id)&&G.teams[o.from]).map(o=>o.from)];
  const leads=choices.filter(p=>live(p).length);
  const listed=choices.filter(p=>p.aiListed||p.listed);
  const p=((!move||fa)&&pick(leads))||(r()<.5&&pick(listed))||pick(choices);
  if(!p)return;
  const b=fa?p.faFrom:p.team, candidates=G.teams.map(t=>t.id).filter(t=>t!==b);
  const warm=live(p), cold=candidates.filter(t=>!warm.includes(t));
  // A rival can stake their name on the pending free agent re-signing.
  const stay=fa&&move&&galRng('tip stay',day,n)()<.45;
  const conflict=r()<.36||stay;
  const a=(conflict&&r()<.64?pick(cold):pick(warm))??pick(candidates);
  if(a==null)return;
  const slot=[0,1,0,2,1,0,2,1][(n-1)%8];
  book.form=galTipMemory(book);
  book.L=L;
  // A club can be sold or renamed before the verification date. Keep the original clue.
  const picks=[{a,club:tnick(a),...galTipLineup(book,slot)}];
  if(conflict){
    const alt=stay?b:pick(warm.filter(t=>t!==a))??pick(candidates.filter(t=>t!==a));
    if(alt!=null)picks.push({a:alt,club:tnick(alt),...galTipLineup(book,(slot+1)%3)});
  }
  // Freeze the receipt quoted by this thread. Later corrections cannot travel back in time.
  const past=book.form[picks[0].old??picks[0].by]?.[0];
  if(past)picks[0].past=past;
  for(const x of picks)if(x.old!=null)delete book.form[x.old];
  const due=Math.min(day+(move?5:3),!fa&&period()==='season'?tradeDL():Infinity);
  const item={n,d:day,due,fa,move,look,b,home:tnick(b),pid:p.id,nm:p.name,pos:posLabel(p),picks,...galTipCodeBook(p,pool,r)};
  const previous=galTipPrevious(L,p.id);
  if(previous)item.previous=previous;
  galTipRemember(item);
  book.n=n;book.L=[item,...L].slice(0,18);G.galTips=book;
}
