/* ===== League race helpers (two-league plan stage 0, owner 12-15) =====
   One place that answers "where does this club stand in ITS pennant race": league (and division) rank, the postseason line, games behind.
   Pure reads: no RNG, no stored state. Single league: every field equals the old overall values (cut = regularPlayoffPlaces, default 5).
   rankOf() stays the OVERALL rank; callers that mean "the race" use these.
   - raceInfo(tid, order?)   {split,dv,lg,lgN,div,divN,rank,idx,n,divRank,ovr,ovrN,cut,in,seed,gbTop,gbDiv,gbCut,cutTid,above,below,r10,label,short}; order may be rows {tid,w,l,t} or a plain id list (G.proj): then games-behind fields are null
   - raceEq(tid, old, order?) single league: old as given; split: r10 (league place mapped on the 10-club scale: seeds 1..5, the rest 6..10)
   - raceGroups(order, y?)   [{lg,div,name,rows,cut,seeds,lgSeeds}] for tables (1 / 2 / 4 groups)
   - raceLock(tid)           'in' | 'out' | null: clinched / eliminated (sound bounds; null when not certain)
   - psQualified(h,tid), seasonPlace(h,tid), pennantsOf(h): archived seasons (G.history rows); psRoundKeys(P): series order by format
   - stage 2 (end of file): raceTxt, seasonEq, seasonTxt, lastEq, goalLg, goalN, goalList, goalPlace, goalPre, goalTxt, psMade */
const raceId=o=>(o&&typeof o==='object')?o.tid:o;
function raceGb(a,b){ return a&&b&&a.w!=null&&b.w!=null?((a.w-b.w)-(a.l-b.l))/2:null; }
/* default order: after the regular season the official order (tie games applied), in season today's standings */
function raceOrder(){ const P=typeof G!=='undefined'&&G&&G.ps; return P&&P.order&&P.order.length&&!(P.y<G.year)?P.order:standingsNow(); }
/* the order is final: no tie game pending, so list position is the official rank */
function raceFinal(order){ const P=G.ps; return !!(P&&P.order===order&&P.order.length&&!(P.cur&&P.cur.regularTie)&&!(P.tbq&&P.tbq.length)); }
function raceCutN(n){ return typeof regularPlayoffPlaces==='function'?regularPlayoffPlaces(n):Math.min(n,5); }
function raceR10(seed,cut,k,m){ if(seed)return cut>1?1+Math.round((seed-1)*4/(cut-1)):1; return m>1?6+Math.round((k-1)*4/(m-1)):10; }
let _raceC={k:null};
function raceKey(){ const S=G.lg2, r=G.sea&&G.sea.rec||[]; return [G.year,G.day,G.teams.length,r.map(x=>x?x.w+'-'+x.l+'-'+(x.t||0):'').join(),S?[S.on?1:0,S.from,(S.names||[]).join('/'),G.teams.map(t=>(S.L&&S.L[t.id]!=null?S.L[t.id]:'x')+''+(S.D&&S.D[t.id]!=null?S.D[t.id]:'x')).join('')].join(','):''].join('|'); } /* every input of the table: date, each club's record, league and division membership, league names */
/* whole-league table for one order: {split,dv,groups,by:{tid:info}} */
function raceTable(order,y){
  const dflt=!order; if(dflt){ const P=G.ps; if(!(P&&P.order&&P.order.length&&!(P.y<G.year))){ const k=raceKey(); if(_raceC.k===k&&_raceC.g===G)return _raceC.v; const v=raceTable(standingsNow(),y); if(y==null)_raceC={k,v,g:G}; return v; } order=P.order; }
  const split=typeof lg2Split==='function'&&lg2Split(y), dv=split&&lg2DivOn(y), fin=raceFinal(order), rec=order.length>0&&typeof order[0]==='object';
  const rows=order.map(o=>rec?o:{tid:o}), by={}, groups=[], ovrN=rows.length;
  const T=(G.ps&&!(G.ps.y<G.year)&&G.ps.tbRes)||[], rk=(L,tid)=>{ const i=L.findIndex(o=>o.tid===tid); if(i<0||!rec||fin)return i+1; let j=i; while(j>0&&tieOf(L[j-1],L[i])&&!T.some(x=>[x.w,x.l].includes(L[j-1].tid)&&[x.w,x.l].includes(tid)))j--; return j+1; }; /* joint rank on equal win pct, except two clubs a tie game already separated (same as the screens' stRank) */
  const pools=split?[0,1].map(i=>rows.filter(o=>lg2Of(o.tid)===i)):[rows];
  pools.forEach((L,pi)=>{ const lg=split?pi:null, lgN=split?lg2Name(pi):'', lgS=lgN.replace(/\s*리그$/,'')||lgN, n=L.length, cut=split?(dv?4:Math.min(3,n)):raceCutN(n);
    const seeds=dv?psDvSeeds(rows,pi):L.slice(0,cut).map(o=>o.tid), outs=L.filter(o=>!seeds.includes(o.tid)), row=t=>L.find(o=>o.tid===t);
    const lastIn=row(seeds[seeds.length-1]), firstOut=outs[0]||null;
    const D=dv?[0,1].map(d=>L.filter(o=>lg2Div(o.tid)===d)):null;
    if(dv)D.forEach((R,d)=>groups.push({lg,div:d,name:lg2DivName(pi,d),rows:R,cut:1,seeds:seeds.filter(t=>lg2Div(t)===d),lgSeeds:seeds}));
    else groups.push({lg,div:null,name:lgN,rows:L,cut,seeds,lgSeeds:seeds});
    L.forEach((o,i)=>{ const tid=o.tid, sd=seeds.indexOf(tid)+1, isIn=sd>0, div=dv?lg2Div(tid):null, R=dv?D[div]:null, di=R?R.indexOf(o):-1;
      let gbCut=null, cutTid=null;
      if(isIn){ let c=firstOut; if(dv&&di===0&&R[1]){ const a=raceGb(o,R[1]), b=firstOut?raceGb(o,firstOut):null; if(!firstOut||(rec&&a>b))c=R[1]; } cutTid=c?c.tid:null; gbCut=c?raceGb(o,c):null; } /* a division leader holds its place by the division lead or by the wild-card line, whichever is wider */
      else { const c=dv&&R[0]!==o&&lastIn?raceDivisionLine(L,R[0],lastIn):lastIn; cutTid=c?c.tid:null; gbCut=c?raceGb(c,o):null; }
      if(gbCut!=null&&gbCut<0)gbCut=0;
      const rank=rk(L,tid), divRank=R?rk(R,tid):null;
      by[tid]={tid,split,dv,lg,lgN,div,divN:dv?lg2DivName(pi,div,true):'',rank,idx:i+1,n,divRank,ovr:rk(rows,tid),ovrN,cut,in:isIn,seed:sd||null,
        gbTop:raceGb(L[0],o),gbDiv:R?raceGb(R[0],o):null,gbCut,cutTid,above:i>0?L[i-1].tid:null,below:i<n-1?L[i+1].tid:null,
        r10:raceR10(sd,seeds.length,outs.indexOf(o)+1,outs.length),label:!split?`${rank}위`:dv?`${lg2DivName(pi,div)} ${divRank}위`:`${lgN} ${rank}위`,short:!split?`${rank}위`:dv?`${lgS} ${LG2_DIVN[div]} ${divRank}위`:`${lgS} ${rank}위`}; }); });
  return {split,dv,groups,by}; }
function raceInfo(tid,order){ return raceTable(order).by[tid]||null; }
/* rank on the race scale: league rank when split, else the overall rankOf. Rank-movement baselines (G.dig.rk, UI.wkres.rk0) are stored on this scale */
function raceRank(tid){ if(typeof lg2Split==='function'&&lg2Split()){ const r=raceInfo(tid); if(r)return r.rank; } return rankOf(tid); }
function raceRankU(){ try{ return raceRank(G.user); }catch(e){ return 0; } }
function raceEq(tid,old,order){ if(!(typeof lg2Split==='function'&&lg2Split()))return old; const r=raceInfo(tid,order); return r?r.r10:old; }
function raceGroups(order,y){ return raceTable(order||raceOrder(),y).groups; }
/* games still to play this season between participating clubs (postponed and suspended games included), per club */
function raceRemain(){ const y=(G.sea&&G.sea.y)??G.year, ids=new Set(seaTeams(y).map(t=>t.id)), rem=[], add=(h,a)=>{ if(h!==a&&ids.has(h)&&ids.has(a)){ rem[h]=(rem[h]||0)+1; rem[a]=(rem[a]||0)+1; } };
  for(const x of G.makeup||[])if(x.y===y)add(x.h,x.a); for(const x of G.suspG||[])if(x.y===y)add(x.h,x.a); /* QC 12-17: a suspended game still to resume (93b_incidents) */ const S=G.cal&&G.cal.sched||{}; for(const d in S)if(+d>G.day)for(const m of S[d])add(m[0],m[1]); return rem; }
/* clinch / elimination from records and games left only (win pct, draws excluded). A possible tie counts as "can still be caught" and "can still catch":
   ties go to a tie game or head-to-head, so nothing is certain there.
   Divisions (plan note): seeds = two division winners + the two best others.
   in : nobody in my division can catch me, or (clubs that can catch me) - (divisions among them) <= 1
   out: a division rival is surely ahead and (clubs surely ahead) - (divisions among them) >= 2 */
function raceLockOf(tid,rows,rem,split,dv,cut){ const me=rows.find(o=>o.tid===tid); if(!me)return null; const lg=split?lg2Of(tid):null, L=split?rows.filter(o=>lg2Of(o.tid)===lg):rows, r=t=>rem[t]||0;
  const hi=o=>[o.w+r(o.tid),o.w+o.l+r(o.tid)], lo=o=>[o.w,o.w+o.l+r(o.tid)], ge=(a,b)=>a[0]*Math.max(1,b[1])>=b[0]*Math.max(1,a[1]), gt=(a,b)=>a[0]*Math.max(1,b[1])>b[0]*Math.max(1,a[1]);
  if(!L.some(o=>o.w+o.l+r(o.tid)>0))return null;
  const C=L.filter(o=>o!==me&&ge(hi(o),lo(me))), A=L.filter(o=>o!==me&&gt(lo(o),hi(me)));
  if(!dv)return C.length<=cut-1?'in':A.length>=cut?'out':null;
  const d=lg2Div(tid), nd=S=>new Set(S.map(o=>lg2Div(o.tid))).size;
  if(!C.some(o=>lg2Div(o.tid)===d)||C.length-nd(C)<=1)return 'in';
  if(A.some(o=>lg2Div(o.tid)===d)&&A.length-nd(A)>=2)return 'out';
  return null; }
function raceLock(tid){ if(typeof G==='undefined'||!G||!G.sea)return null; const P=G.ps, post=!!(P&&P.order&&P.order.length&&!(P.y<G.year));
  if(post){ if(P.lg2&&P.seedsL)return P.seedsL.some(s=>s.includes(tid))?'in':'out'; if(!P.lg2Pend&&raceFinal(P.order)&&P.seeds&&P.seeds.length)return P.seeds.includes(tid)?'in':'out'; }
  else if(period()!=='season')return null;
  const rows=post?P.order:standingsNow(), split=lg2Split(), dv=split&&lg2DivOn(), n=split?rows.filter(o=>lg2Of(o.tid)===lg2Of(tid)).length:rows.length;
  return raceLockOf(tid,rows,post?[]:raceRemain(),split,dv,split?(dv?4:Math.min(3,n)):raceCutN(n)); }
/* ---------- archived seasons (h = a G.history row). League membership is read from today's G.lg2.L (no code moves a club between leagues) ---------- */
function psQualified(h,tid){ if(!h)return false; const S=h.ps&&h.ps.seedsL; if(S)return S.some(s=>(s||[]).includes(tid)); if(Array.isArray(h.ps?.seeds))return h.ps.seeds.includes(tid); const i=(h.order||[]).findIndex(o=>raceId(o)===tid); return i>=0&&i<5; }
function seasonPlace(h,tid){ if(!h||!h.order)return null; const ids=h.order.map(raceId), ovr=ids.indexOf(tid)+1; if(!ovr)return null; const ps=h.ps, split=!!(ps&&ps.lg2&&ps.seedsL), dv=!!(split&&ps.dv);
  if(!split)return {split:false,dv:false,lg:null,lgN:'',rank:ovr,ovr,n:ids.length,in:psQualified(h,tid),title:ovr===1};
  const of=t=>ps.L&&ps.L[t]!=null?ps.L[t]:lg2Of(t); /* stage 6: membership archived with the season, else today's */
  let lg=ps.seedsL.findIndex(s=>(s||[]).includes(tid)); if(lg<0)lg=of(tid); if(lg==null)return {split,dv,lg:null,lgN:'',rank:ovr,ovr,n:ids.length,in:false,title:false};
  const mine=t=>ps.seedsL[lg].includes(t)||(!ps.seedsL[1-lg].includes(t)&&of(t)===lg), L=ids.filter(mine), rank=L.indexOf(tid)+1;
  const S=ps.seedsL[lg]||[], O=L.filter(t=>!S.includes(t)), sd=S.indexOf(tid)+1;
  return {split,dv,lg,lgN:(ps.lgN&&ps.lgN[lg])||lg2Name(lg),rank,ovr,n:L.length,in:psQualified(h,tid),title:rank===1,r10:raceR10(sd,S.length,O.indexOf(tid)+1,O.length)}; }
function pennantsOf(h){ if(!h||!h.order||!h.order.length)return []; const ps=h.ps; if(!(ps&&ps.lg2&&ps.seedsL))return [{tid:raceId(h.order[0]),lg:null,lgN:''}];
  return [0,1].filter(i=>ps.seedsL[i]&&ps.seedsL[i].length).map(i=>({tid:ps.seedsL[i][0],lg:i,lgN:(ps.lgN&&ps.lgN[i])||lg2Name(i)})); } /* seedsL[i][0] is the league's best record in both formats (with divisions the top division winner) */
function psRoundKeys(P){ const r=P&&(P.res||P)||{}; if(P&&P.dv||r.dw1)return ['dw1','dw2','dw3','dw4','lc0','lc1','ks']; if(P&&P.lg2||r.cs1)return ['cs1','cs1b','cs2','cs2b','ks']; return ['wc','spo','po','ks']; }
/* ---------- stage 2: owner evaluation and money (plan 12-15) ----------
   Thresholds written for one 10-club table (rk<=5, rk>=8 ...) read raceEq / seasonEq; texts read raceTxt / seasonTxt. Single league: all return the old value.
   Rank goals: a goal set while the league is split is a LEAGUE rank and its holder (G.goals, team.ownerPlan) carries lg:1.
   A goal without lg was promised on the overall table and is judged on the overall rank until that season ends (running saves keep their promise). */
function raceTxt(tid,old,order){ if(typeof lg2Split==='function'&&lg2Split()){ const r=raceInfo(tid,order); if(r&&r.split)return r.dv?`${r.lgN.replace(/\s*리그$/,'')||r.lgN} ${r.rank}위`:r.short; } return `${old}위`; }
function seasonEq(h,tid,old){ const s=h&&h.ps&&h.ps.seedsL?seasonPlace(h,tid):null; return s&&s.split&&s.lg!=null&&s.r10!=null?s.r10:old; }
function seasonTxt(h,tid,old){ const s=h&&h.ps&&h.ps.seedsL?seasonPlace(h,tid):null; return s&&s.split&&s.lg!=null?`${s.lgN.replace(/\s*리그$/,'')||s.lgN} ${s.rank}위`:`${old}위`; }
function lastEq(tid,old){ return seasonEq(G.last,tid,old); }
function goalLg(){ return typeof lg2Split==='function'&&lg2Split()?1:0; }
function goalN(tid,lg){ if(arguments.length<2)lg=goalLg(); /* an explicit falsy lg (old goal) means the overall table */ if(lg){ const i=lg2Of(tid); if(i!=null)return G.teams.filter(t=>lg2Of(t.id)===i).length; } return G.teams.length; }
function goalList(tid,L,lg){ if(arguments.length<3)lg=goalLg(); if(lg){ const i=lg2Of(tid); if(i!=null)return (L||[]).filter(x=>lg2Of(raceId(x))===i); } return L||[]; }
/* the place a rank goal is judged on. ovr: the overall rank the caller already has. h: an archived season (G.history row / G.last) when the season is over */
function goalPlace(tid,lg,ovr,h){ if(!lg||ovr==null)return ovr; if(h){ const s=h.ps&&h.ps.seedsL?seasonPlace(h,tid):null; return s&&s.split&&s.lg!=null?s.rank:ovr; } const r=typeof lg2Split==='function'&&lg2Split()?raceInfo(tid):null; return r&&r.split?r.rank:ovr; }
function goalPre(lg,tid){ const i=lg?lg2Of(tid):null; return i!=null?lg2Name(i)+' ':!lg&&goalLg()?'통합 ':''; } /* an old goal still judged on the overall table says so while the league is split */
function goalTxt(lg,tid,rank){ return `${goalPre(lg,tid)}${rank}위`; }
/* did the club really play in the postseason (or hold a seed) of this season: ps = settlement ps object or live G.ps, order = final order. Single league: top 5 as before */
function psMade(ps,order,tid){ const P=typeof G!=='undefined'&&G&&G.ps, S=(ps&&ps.seedsL)||(P&&P.lg2&&P.seedsL&&!(P.y<G.year)&&(P===ps||P.order===order)?P.seedsL:null); const small=ps?.seeds||(P?.seeds?.length>=2&&P.seeds.length<5&&!(P.y<G.year)&&(P===ps||P.order===order)?P.seeds:null); return psQualified({ps:S?{seedsL:S}:small?{seeds:small}:null,order},tid); } /* callers that pass only {champ,runner} with the live order still read the live league seeds */
/* ---------- stage 4: AI season decisions (plan stage 4). With one league every helper gives the old overall answer ---------- */
function raceOn(){ return typeof lg2Split==='function'&&lg2Split(); }
/* rows a club races against: its own league when split (order kept), else the whole order */
function raceLgRows(tid,order){ if(!raceOn())return order; const lg=lg2Of(tid); return lg==null?order:order.filter(o=>lg2Of(raceId(o))===lg); }
/* A club can catch its own division leader or the last wild card. The
   other division's title is unavailable even when its leader trails both.
   Use games behind as in raceTable, and order for a list of IDs alone. */
function raceDivisionLine(rows,leader,wild){
  if(leader==null||wild==null)return leader??wild??null;
  const gap=raceGb(leader,wild);
  return (gap==null?rows.indexOf(leader)>rows.indexOf(wild):gap<0)?leader:wild;
}
function raceCutRow(tid,order){
  if(!raceOn())return order[4];
  const lg=lg2Of(tid); if(lg==null)return order[4];
  const L=raceLgRows(tid,order);
  if(!lg2DivOn())return L[Math.min(3,L.length)-1]||null;
  const div=lg2Div(tid), leader=L.find(o=>lg2Div(raceId(o))===div);
  const seeds=psDvSeeds(typeof L[0]==='object'?L:L.map(id=>({tid:id})),lg);
  return raceDivisionLine(L,leader,L.find(o=>raceId(o)===seeds[3]));
}
/* strict place in the club's race (league when split, else overall), 0 when absent */
function raceIdx(tid,order){ return raceLgRows(tid,order).findIndex(o=>raceId(o)===tid)+1; }
/* raceEq that never throws (callers outside a try) */
function raceEqT(tid,old){ try{ return raceEq(tid,old); }catch(e){ return old; } }
/* ---------- stage 6: records and careers (plan stage 6). Archived seasons answer per their own format; single-league seasons give the old values ----------
   seasonOf(y) the G.history row of season y; seasonFirst(h,tid) regular-season first (each league's first when split); seasonRankTxt(y,tid,ovr) '3위' / '북부 3위'.
   psLgNameSets(y) league-name pairs a game kind may carry (that season's names first, then today's); psLgSide(k,y) 0/1/null.
   psRoundName(k,y,short) series name with the season's league names; PS_RD_ALL every series key in play order.
   lgSnap() today's league/division membership for archives {L:{tid:lg},D:{tid:div}} (no code moves a club between leagues; old archives fall back to today's G.lg2). */
const PS_RD_ALL=['wc','spo','po','cs1','cs1b','cs2','cs2b','dw1','dw2','dw3','dw4','lc0','lc1','ks'];
function seasonOf(y){ for(let i=(G.history||[]).length-1;i>=0;i--)if(G.history[i]&&G.history[i].y===y)return G.history[i]; return null; }
function seasonFirst(h,tid){ return pennantsOf(h).some(x=>x.tid===tid); }
function seasonRankTxt(y,tid,ovr){ return seasonTxt(seasonOf(y),tid,ovr); }
function psLgNameSets(y){ const S=[], add=n=>{ if(Array.isArray(n)&&n[0]&&n[1]&&!S.some(x=>x[0]===n[0]&&x[1]===n[1]))S.push(n); }, P=typeof G!=='undefined'&&G?G.ps:null, H=(typeof G!=='undefined'&&G&&G.history)||[];
  if(y!=null){ if(P&&P.y===y)add(P.lgN); for(const h of H)if(h&&h.y===y)add(h.ps&&h.ps.lgN); }
  if(typeof lg2Name==='function')add([lg2Name(0),lg2Name(1)]);
  if(y==null){ add(P&&P.lgN); for(let i=H.length-1;i>=0;i--)add(H[i]&&H[i].ps&&H[i].ps.lgN); } return S; }
function psLgSide(k,y){ k=String(k||''); for(const [a,b] of psLgNameSets(y)){ const A=k.includes(a), B=k.includes(b); if(B&&!A)return 1; if(A)return 0; } return null; }
function psRoundName(k,y,short){ if(!/^(cs|dw|lc)/.test(k||''))return (typeof ROUNDK!=='undefined'&&ROUNDK[k])||k||''; const N=psLgNameSets(y)[0]||['',''], i=/b$|^dw[34]$|^lc1$/.test(k)?1:0, L=short?String(N[i]).replace(/\s*리그$/,'')||N[i]:N[i];
  const st=/^dw/.test(k)?`와일드카드 ${k==='dw1'||k==='dw3'?1:2}`:/^lc/.test(k)?'챔피언십':/^cs1/.test(k)?(short?'1단계':'클라이맥스 1단계'):(short?'최종':'클라이맥스 최종'); return `${L} ${st}`; }
function lgSnap(){ const S=G.lg2; if(!S||!S.L)return null; const L={}, D={}; let dv=false; for(const t of G.teams){ if(S.L[t.id]!=null)L[t.id]=S.L[t.id]; if(S.D&&S.D[t.id]!=null){ D[t.id]=S.D[t.id]; dv=true; } } return dv?{L,D}:{L}; }
/* ---------- stage 7: texts (plan stage 7) ----------
   raceTextEq(r): a bare "N위" read from an article. Single league: {r, n: club count}. Split: r is a league place, mapped to the 10-club scale like raceR10 ({r: r10, n: 10}). */
function raceTextEq(r){ if(!raceOn())return {r,n:(G.teams||[]).length||10}; const n=Math.max(2,Math.round(G.teams.length/2)), cut=lg2DivOn()?4:Math.min(3,n); return {r:r<=cut?raceR10(r,cut):raceR10(null,cut,r-cut,n-cut),n:10}; }
/* raceWords(s): fan and article stock phrases written for one 10-club table ('5강', '5위 싸움', '5위권', '5위 안') read as the league's postseason line when split. Single league: s unchanged */
function raceWords(s){ if(!s||!raceOn())return s; return String(s).replace(/5강/g,'가을야구').replace(/5위 싸움/g,'진출권 싸움').replace(/5위권/g,'진출권').replace(/5위 안/g,'진출권 안'); }
