/* Trade builder per-player hints (cafe 11-23 FC서울). Coarse tiers only, never numbers (owner: exact values would let users reverse-engineer AI valuation).
   - partner's players: stance from how much the club values keeping him (keep / open / sell)
   - our players: how much the partner wants him (hot / some / none)
   - direction: partner's evalTrade margin (gain-need) with vs without the player, wide dead zone (up / flat / down)
   Display only: same evalTrade/tval the AI uses; run under withRng so main RNG state and call count never move (evalTrade/tval use hn hash noise, the wrap is a guard).
   Setting: G.cfg.trHintOff (missing = ON, no migration). */
const TRH_DZ=1.5; /* direction dead zone in trade value units (tradeMood scale: ok at margin>=3) */
const TRH_HOT=6, TRH_SOME=TRADE_ADD_MIN; /* our player 'in' value: >=6 or on the partner's interest list (when known) = hot; below TRADE_ADD_MIN = none */
const TRH_KEEP=4, TRH_KEEP_HI=10; /* partner player 'out' value: core, starter >=4 or anyone >=10 = keep; listed or below TRADE_ADD_MIN = sell */
const TRH_L={keep:'내주기 아까워함',open:'협상 가능',sell:'정리하고 싶어함',hot:'크게 원함',some:'관심',none:'무관심',up:'▲ 성사 쪽',flat:'— 거의 그대로',down:'▼ 멀어짐'};
function trHintOn(){ return !(G&&G.cfg&&G.cfg.trHintOff); }
/* tier from values (pure, exported for tests) */
function trHintTier(kind,v,o){ o=o||{};
  if(kind==='want')return o.hit||v>=TRH_HOT?'hot':v>=TRH_SOME?'some':'none';
  if(kind==='stance')return o.listed||v<TRH_SOME?'sell':o.core||v>=TRH_KEEP_HI||(o.starter&&v>=TRH_KEEP)?'keep':'open';
  return v>=TRH_DZ?'up':v<=-TRH_DZ?'down':'flat'; }
function trHintSafe(tid,fn){ return withRng(rngHash('trhint',tid,G.year,G.day),()=>slotsHold(fn)); }
function trHintMargin(tid,give,get,cash,pk){ const e=evalTrade(tid,give,get,cash,pk); return e.gain-e.need; }
/* Reaction bar read (tradeMood): margin + one read error per club per year, scaled by relation.
   The error used to be keyed by the package (give|get), so adding a player re-rolled it (sd 1.2~8.7) and the bar could move against
   the hint (cafe 11-25 마스터쉐프: 6.9% of shown up/down hints disagreed with the bar on seeded worlds). Now bar delta == margin delta. */
function trMoodRead(tid,e){ const t=team(tid), sd=1.2+Math.max(0,75-((t&&t.rel)??50))/10; return {x:e.gain-e.need+hn('tm'+tid,G.year)*sd,sd}; }
function trMoodW(x){ return Math.round(clamp((x+14)/20,0.03,1)*100); }
/* tier reader for one AI club: 'want' = how much it would value receiving p, 'stance' = how it feels about giving its own p. Shared by the two-club and three-way screens */
function trHintTierFn(tid,kind){ const t=team(tid);
  if(kind==='want'){ const I=interestKnown(tid)?aiInterest(tid):[]; return p=>trHintTier('want',tval(t,p,'in'),{hit:I.includes(p.id)}); }
  const S=startersOf(tid), core=new Set(domestic(tid).filter(q=>!q.ys&&!q.aiListed).sort((a,b)=>ovr(b)-ovr(a)).slice(0,3).map(q=>q.id));
  return p=>trHintTier('stance',tval(t,p,'out'),{listed:!!p.aiListed,core:core.has(p.id),starter:S.has(p.id)}); }
/* three-way screen (16c/44b, cafe 11-27 랄프111112): tiers per AI club, no direction arrow (a player's destination can be either club).
   our player: want tier from both AI clubs; an AI club's player: its own club's stance + the other AI club's want. Returns {id:[{tid,t}]} */
function triHintsFor(a,b,ids){ return triPreview(()=>triHintsCore(a,b,ids)); }
function triHintsCore(a,b,ids){ if(!trHintOn()||a==null||b==null||!ids.length)return {}; const U=G.user, out={};
  const F={}; const fn=(tid,k)=>F[tid+k]||(F[tid+k]=trHintTierFn(tid,k));
  for(const tid of [a,b])trHintSafe(tid,()=>{ for(const id of ids){ const p=G.players[id]; if(!p)continue; const own=p.team===tid; if(p.team!==U&&p.team!==a&&p.team!==b)continue;
    (out[id]=out[id]||[]).push({tid,t:own?fn(tid,'stance')(p):fn(tid,'want')(p),own}); } });
  for(const id in out)out[id].sort((x,y)=>y.own-x.own); /* the selling club first */
  return out; }
/* hints for the given players (one side), current proposal {give,get,cash,pk}. Returns {id:{t,d}} */
function trHintsFor(tid,side,ids,tr){ if(!trHintOn()||tid==null||tid===G.user||!ids.length)return {};
  const give=(tr&&tr.give)||[], get=(tr&&tr.get)||[], cash=(tr&&tr.cash)||0, pk=tr&&tr.pk; const t=team(tid);
  return trHintSafe(tid,()=>{ const out={}; const sel=side==='give'?give:get; const m0=trHintMargin(tid,give,get,cash,pk);
    const tierOf=trHintTierFn(tid,side==='give'?'want':'stance');
    for(const id of ids){ const p=G.players[id]; if(!p)continue; const tier=tierOf(p);
      const inn=sel.includes(id); const g2=side==='give'?(inn?give.filter(x=>x!==id):give.concat(id)):give, t2=side==='get'?(inn?get.filter(x=>x!==id):get.concat(id)):get;
      const m2=trHintMargin(tid,g2,t2,cash,pk); const d=inn?m0-m2:m2-m0;
      out[id]={t:tier,d:trHintTier('dir',d)}; }
    return out; }); }
/* row html: labels only (no numbers, no data attributes with values) */
function trHintHtml(h){ if(!h||!trHintOn())return ''; const c={keep:'bad',open:'',sell:'good',hot:'good',some:'acc',none:''}[h.t]||'';
  const d=TRH_L[h.d]; return `<span class="trh"><span class="trh-d trh-${h.d}">${d.slice(0,1)}<em>${d.slice(1)}</em></span><span class="pill ${c} trh-t">${TRH_L[h.t]}</span></span>`; } /* arrow first so 390px keeps it; its words hide on narrow screens */
