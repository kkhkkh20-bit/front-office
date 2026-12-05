/* OOTP 12-02 trade "맞춰 보기": packages of our players / picks / cash the partner club would accept for the players (and picks) we ask for.
   Suggestions only: every package passes the same check a submitted proposal faces (tradeCtrOk = preflight + evalTrade + owner/cap), and the
   user still proposes it normally (negotiation count, NTC consent, cool-down all apply). No special treatment, no new AI rule.
   Search bounds (worst case ~90 value checks + cash fill on the 8 closest misses, ~8 checks each):
   - our players: up to 10 non-core (myCoreIds) tradable players the partner values above TRADE_ADD_MIN, chosen by partner want and by want minus our own cost
   - picks: up to 5 of our tradable picks (3 the partner values most + 2 it values least)
   - shapes: 1 player, 2 players (top 8), 1-2 picks, player + pick (top 8 x top 3 picks), 3 players (top 6); supersets of an accepted package are skipped
   - cash: 10M-won steps by binary search up to min(3000, spendable), only when we ask for a player (same as counterOffer)
   Display only and RNG-free: runs under withRng like the trade hints so the main R() stream never moves. */
const TRF_P=10, TRF_PAIR=8, TRF_TRI=6, TRF_PK=5, TRF_CASH=8, TRF_SHOW=3;
function trFitPackages(tid,get,pkGet){ const T=tid!=null?team(tid):null; get=(get||[]).filter(id=>G.players[id]&&G.players[id].team===tid);
  if(!T||tid===G.user||!tradeOpen())return {list:[],n:0,tried:0,why:'closed'};
  return withRng(rngHash('trfit',tid,G.year,G.day),()=>{ const own=!_rosM; if(own)rosterMemoOn(); try{ return slotsHold(()=>trFit0(tid,get,pkGet)); } finally{ if(own)rosterMemoOff(); } }); }
function trFitCost(c){ const U=team(G.user), P=id=>G.players[id]; return sum(c.give.map(id=>Math.max(0,tval(U,P(id),'out'))))+sum((c.pk?c.pk.give:[]).map(k=>Math.max(0,pkVal(U,k))))+cashVal(U,c.cash||0); }
function trFitKind(c){ return (c.cash||0)>0?'cash':c.pk&&c.pk.give.length?'pick':'players'; }
function trFit0(tid,get,pkGet){ const T=team(tid), U=team(G.user), P=id=>G.players[id]; let n=0;
  const pkOn=!(G.draft&&!G.draft.done), y=pkYear(); const pkG=pkOn?[...(pkGet||[])]:[];
  if(!get.length&&!pkG.length)return {list:[],n:0,tried:0,why:'empty'};
  const core=myCoreIds();
  const pool=domestic(G.user).filter(p=>!core.has(p.id)&&!(p.joinY>G.year)&&tradeAddable(tid,[],p)).map(p=>({id:p.id,w:tval(T,p,'in'),c:Math.max(0,tval(U,p,'out'))})).filter(x=>x.w>TRADE_ADD_MIN);
  const byW=[...pool].sort((a,b)=>b.w-a.w||a.id-b.id), byE=[...pool].sort((a,b)=>(b.w-b.c)-(a.w-a.c)||a.id-b.id);
  const C=[]; for(const x of [...byW.slice(0,6),...byE.slice(0,6),...byW.slice(6)]){ if(C.length>=TRF_P)break; if(!C.includes(x))C.push(x); }
  C.sort((a,b)=>b.w-a.w||a.id-b.id); const ids=C.map(x=>x.id);
  let K=[]; if(pkOn&&get.length){ try{ const H=pkHeldF(G.user).map(k=>({k,v:pkVal(T,k)})).sort((a,b)=>b.v-a.v||(a.k<b.k?-1:a.k>b.k?1:0)); for(const x of [...H.slice(0,3),...H.slice(-2)])if(!K.includes(x.k)&&K.length<TRF_PK)K.push(x.k); }catch(e){ K=[]; } }
  const combos=[], add=(g,k)=>combos.push({give:g,k});
  for(const a of ids)add([a],[]);
  const i8=ids.slice(0,TRF_PAIR); for(let i=0;i<i8.length;i++)for(let j=i+1;j<i8.length;j++)add([i8[i],i8[j]],[]);
  for(const k of K)add([],[k]);
  const k3=K.slice(0,3); for(let i=0;i<k3.length;i++)for(let j=i+1;j<k3.length;j++)add([],[k3[i],k3[j]]);
  for(const a of i8)for(const k of k3)add([a],[k]);
  const i6=ids.slice(0,TRF_TRI); for(let i=0;i<i6.length;i++)for(let j=i+1;j<i6.length;j++)for(let l=j+1;l<i6.length;l++)add([i6[i],i6[j],i6[l]],[]);
  const pkOf=k=>({give:k,get:pkG,y}), hits=[], near=[]; let gate='';
  const ev=(c,cash)=>{ n++; return evalTrade(tid,c.give,get,cash||0,pkOf(c.k)); };
  const sub=(a,b)=>a.every(x=>b.includes(x)); const dom=c=>hits.some(h=>sub(h.give,c.give)&&sub(h.k,c.k));
  for(const c of combos){ if(dom(c))continue; if(c.k.length&&pkCheck(tid,c.give,get,pkOf(c.k)))continue; const e=ev(c,0);
    if(e.pkGate){ gate=e.pkGate; break; } if(!tradeSizeOk(e)||(e.capT&&e.capT.hard)||(e.dom&&e.dom.refuse))continue;
    if(e.ok)hits.push({...c,cash:0}); else near.push({c,gap:e.need-e.gain}); }
  /* cash fill: the closest misses only, and only when the cash cap can still cover the gap */
  const hi0=get.length?Math.min(3000,Math.max(0,Math.floor(signFunds(G.user)))):0, top=Math.floor(hi0/10);
  if(!gate&&top>0){ near.sort((a,b)=>a.gap-b.gap||a.c.give.length-b.c.give.length); let tries=0;
    for(const x of near){ if(tries>=TRF_CASH)break; if(!(x.gap>0&&x.gap<=9)||dom(x.c))continue; tries++;
      if(!ev(x.c,top*10).ok)continue; let lo=1, hi=top; while(lo<hi){ const m=Math.floor((lo+hi)/2); if(ev(x.c,m*10).ok)hi=m; else lo=m+1; } hits.push({...x.c,cash:lo*10}); } }
  /* final gate: the full proposal check, cheapest first */
  const L=hits.map(c=>{ const o={give:[...c.give],get:[...get],cash:c.cash||0,pk:pkOf([...c.k])}; o.cost=trFitCost(o); o.kind=trFitKind(o); return o; })
    .sort((a,b)=>a.cost-b.cost||a.give.length+a.pk.give.length-b.give.length-b.pk.give.length||a.cash-b.cash||tsig(a.give,a.get,a.cash).localeCompare(tsig(b.give,b.get,b.cash))||pkSig(a.pk).localeCompare(pkSig(b.pk)));
  const okL=[]; for(const c of L){ if(okL.length>=8)break; n++; if(tradeCtrOk(tid,c))okL.push(c); }
  const pick=[]; if(okL.length)pick.push(okL[0]); for(const kd of ['players','pick','cash']){ if(pick.length>=TRF_SHOW)break; const x=okL.find(c=>c.kind===kd&&!pick.includes(c)); if(x)pick.push(x); }
  for(const c of okL){ if(pick.length>=TRF_SHOW)break; if(!pick.includes(c))pick.push(c); }
  pick.sort((a,b)=>a.cost-b.cost);
  const U0=stackIn(get.map(id=>tval(U,P(id),'in')))+sum(pkG.map(k=>Math.max(0,pkVal(U,k))));
  for(const c of pick)c.tier=c.cost<=U0*.6?'low':c.cost<=U0*1.05?'fair':'high';
  return {list:pick,n,tried:combos.length,why:gate?'gate':pick.length?'':'none',gate}; }
