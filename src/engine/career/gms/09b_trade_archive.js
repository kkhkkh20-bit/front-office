/* ===== Trade archive and league trade history (owner 12-09: one page with every past trade, filter by league / our club / any club) =====
   G.lgTrades still keeps only the 60 newest AI trades, unchanged for every reader (GM profile, relations, per-year trade caps).
   An entry that falls off its end moves into G.trArc (oldest first) in a compact shape, so a save keeps every trade for its whole life.
   Compact entry (~100-160 chars): {y,d,a,b,ga,gb,ag,bg,an,bn} as in G.lgTrades, plus only when present: sn {id: WAR the player already had for his
   receiving club that season (tradeSnap byTeam, so post-trade WAR uses the same basis as tradeReport)}, pk/pky (pick a -> b), cash, sw/dump/fd/cs/snt flags,
   rc (rebuilt by trArcMigrate from move logs: players only, no picks or cash). The big snap object is dropped. G.trArc is created only when the first
   entry overflows, so a new game's stored world is unchanged. No RNG anywhere here. */
const TRARC_CAP=60, TRARC_KEEP=['sw','dump','fd','cs','snt','cash','pk','pky','ed']; /* ed: editor trade (22v) */
function trArcPack(x){ const o={y:x.y,d:x.d,a:x.a,b:x.b}; if(x.ga!=null)o.ga=x.ga; if(x.gb!=null)o.gb=x.gb; o.ag=(x.ag||[]).slice(); o.bg=(x.bg||[]).slice(); o.an=(x.an||[]).slice(); o.bn=(x.bn||[]).slice();
  for(const k of TRARC_KEEP)if(x[k]!=null&&x[k]!==0)o[k]=Array.isArray(x[k])?x[k].slice():x[k];
  const S=x.snap&&x.snap.byTeam; if(S){ const sn={}; for(const [L,c] of [[o.ag,o.a],[o.bg,o.b]])for(const id of L){ const v=S[id]&&S[id][c]; if(v)sn[id]=Math.round(v*1000)/1000; } if(Object.keys(sn).length)o.sn=sn; }
  if(x.snap?.twWar)o.twWar=1; if(x.rc)o.rc=1; return o; }
/* Called where G.lgTrades used to be cut to 60: the overflow moves to the archive instead of being lost */
function lgTrCap(){ const L=G.lgTrades; if(!L||L.length<=TRARC_CAP)return; const A=G.trArc=G.trArc||[]; for(const x of L.slice(TRARC_CAP).reverse())A.push(trArcPack(x)); L.length=TRARC_CAP; }
const trhKey=(y,d,a,b)=>y+':'+(d??'')+':'+Math.min(a,b)+':'+Math.max(a,b);
function trhName(id){ const p=G.players[id]; if(p)return p.name; const a=G.arch&&G.arch[id]; if(a&&a.name)return a.name; const n=G.plog&&G.plog.n&&G.plog.n['pl:'+id]; return n||'?'; }
/* Old saves: trades cut from G.lgTrades before this archive existed are rebuilt from the move logs (G.moves '트레이드' lines, G.plog trade moves).
   Only full lists and moves from the user's first year through the oldest kept date are eligible.
   Logged trade IDs distinguish deals within a pair-day. Ledger-only moves lack IDs and use the pair-day fallback. */
function trArcMigrate(){ const L=G.lgTrades||[]; if(L.length<TRARC_CAP||G.startY==null||G.trArcM)return 0; const old=L[L.length-1];
  const eligible=(y,d)=>y!=null&&y>=G.startY&&(y<old.y||(y===old.y&&(d??0)<=(old.d??0)));
  const pair=(y,d,f,t)=>trhKey(y,d??0,f,t);
  const leg=(k,id,t)=>k+':'+id+':'+t;
  const known=new Set(), kept=new Map();
  const remember=(k,legs,tr)=>{ known.add(k); if(!kept.has(k))kept.set(k,[]);
    kept.get(k).push({legs:new Set(legs),tr}); };
  const twoSides=(x,a,b,ag,bg)=>{ const k=pair(x.y,x.d,a,b);
    remember(k,[...(ag||[]).map(id=>leg(k,id,a)),...(bg||[]).map(id=>leg(k,id,b))],x.tr); };
  for(const x of [...L,...(G.trArc||[])])twoSides(x,x.a,x.b,x.ag,x.bg);
  for(const x of G.trades||[]){
    const me=x.me??G.user;
    if(!x.tri){ twoSides(x,me,x.with,x.gi,x.go); continue; }
    for(const [a,b] of trPairs(x)){
      const k=pair(x.y,x.d,a,b);
      const legs=(x.tri.legs||[]).filter(l=>pair(x.y,x.d,l.f,l.t)===k);
      remember(k,legs.map(l=>leg(k,l.id,l.t)),x.tr);
    }
  }
  const grp=new Map(), logged=new Set();
  const add=(y,d,id,f,t,n,tr)=>{ if(f==null||t==null||f===t||id==null||!eligible(y,d))return;
    const k=pair(y,d,f,t), move=leg(k,id,t);
    if(tr!=null)logged.add(move);
    else if(logged.has(move)||known.has(k))return;
    const key=tr==null?k:k+':'+tr;
    let g=grp.get(key); if(!g)grp.set(key,g={y,d,a:Math.min(f,t),b:Math.max(f,t),k,tr,P:new Map()});
    if(!g.P.has(id)||n)g.P.set(id,{t,n:n||(g.P.get(id)||{}).n}); };
  const moves=(G.moves||[]).filter(m=>m&&m.t==='트레이드');
  for(const m of moves)if(m.tr!=null)add(m.y,m.d,m.pid,m.from,m.to,m.n,m.tr);
  for(const m of moves)if(m.tr==null)add(m.y,m.d,m.pid,m.from,m.to,m.n);
  const P=G.plog&&G.plog.p; if(P)for(const key of Object.keys(P)){ if(!key.startsWith('pl:'))continue; const id=+key.slice(3); for(const e of P[key]||[])if(e&&e.k==='move'&&e.why==='트레이드')add(e.y,e.d,id,e.f??null,e.t??null,null); }
  G.trArcM=1; let restored=0;
  for(const g of grp.values()){ const ids=[...g.P.keys()].sort((x,y)=>x-y);
    const matches=kept.get(g.k)||[];
    const match=matches.findIndex(x=>x.tr!=null?x.tr===g.tr:ids.every(id=>x.legs.has(leg(g.k,id,g.P.get(id).t))));
    if(match>=0){ matches.splice(match,1); continue; }
    const ag=ids.filter(id=>g.P.get(id).t===g.a), bg=ids.filter(id=>g.P.get(id).t===g.b);
    const nm=id=>g.P.get(id).n||trhName(id);
    (G.trArc=G.trArc||[]).push({y:g.y,d:g.d,a:g.a,b:g.b,ag,bg,an:ag.map(nm),bn:bg.map(nm),rc:1,...(g.tr!=null?{tr:g.tr}:{})}); restored++;
  }
  if(restored)G.trArc.sort((x,y)=>x.y-y.y||(x.d??0)-(y.d??0)); return restored; }

/* ---- History rows for the page (UI 14_trade_center tcHist) and the rule tests ----
   One row per trade from G.trades (the user's, never cut), G.lgTrades and G.trArc. Each side: club, players received, extras (picks/cash), WAR.
   WAR = tradeReport's basis: post-trade 1st-team WAR produced for the receiving club during the stint the trade started, retired players from G.arch,
   picks counted by the player drafted with them. User trades use tradeReport itself (got / gave). All sides go through trStintWar (05, QC 12-18);
   AI rows find the stint end in the move logs and a same-season departure value in trade snapshots (trStintDep / trDepWar).
   Picks show the same way on every row: the pick text plus the player drafted with it (dr:1, links to his card). */
let _trhMemo=null;
function trhMoves(){ const M=new Map(); for(const m of G.moves||[]){ if(!m||m.pid==null)continue; let a=M.get(m.pid); if(!a)M.set(m.pid,a=[]); a.push({y:m.y,d:m.d,f:m.from??null,t:m.to??null}); } return M; }
function trhPlayerMoves(id,MV){ const P=(G.plog&&G.plog.p&&G.plog.p['pl:'+id])||[]; return [...P.filter(e=>e.k==='move').map(e=>({y:e.y,d:e.d,f:e.f??null,t:e.t??null})),...(MV.get(id)||[])]; }
function trhLgWar(x,ids,club,MV,snap){ let w=0; const ix=trSnapIx(); for(const id of ids){ const dep=trStintDep(x.y,x.d,id,club,trhPlayerMoves(id,MV)); w+=trStintWar(id,club,x.y,snap,dep?dep.e:null,trDepWar(id,club,dep,ix,!!snap?.twWar)); } return w; }
function trhLgRow(x,src,MV){ const ext=(names,ids)=>(names||[]).slice((ids||[]).length);
  const exA=ext(x.an,x.ag), exB=ext(x.bn,x.bg); if(x.cash>0&&!exB.some(v=>String(v).startsWith('현금 ')))exB.push('현금 '+money(x.cash));
  const snap=src==='a'?{twWar:x.twWar,byTeam:Object.fromEntries(Object.entries(x.sn||{}).map(([id,v])=>[id,{[(x.ag||[]).includes(+id)?x.a:x.b]:v}]))}:x.snap;
  const pk=(x.pk||[]).map(k=>{ try{ return pkDrafted(x.pky,k,x.b); }catch(e){ return null; } }).filter(id=>id!=null);
  const pl=(ids,names)=>(ids||[]).map((id,i)=>({id,n:(names&&names[i])||trhName(id)}));
  const S=[{t:x.a,get:pl(x.ag,x.an),ex:exA,war:trhLgWar(x,x.ag||[],x.a,MV,snap)},{t:x.b,get:pl(x.bg,x.bn).concat(pl(pk,null).map(o=>({...o,dr:1}))),ex:exB,war:trhLgWar(x,[...(x.bg||[]),...pk],x.b,MV,snap)}];
  const tags=[x.dump?'연봉 정리':null,x.snt?'사인 앤 트레이드':null,x.cs?'현금 매각':null,x.sw?'맞트레이드':null,x.rc?'기록 복원':null,x.ed?'에디터 트레이드':null].filter(Boolean);
  return {k:src+':'+trhKey(x.y,x.d,x.a,x.b)+':'+(x.tr!=null?'tr:'+x.tr:(x.ag||[]).join('.')),y:x.y,d:x.d,src,sides:S,tags}; }
function trhUserRow(t,i){ const me=t.me??G.user, r=t.gi?tradeReport(t):null, P=t.pk||{}, c=t.cash||0;
  const pl=(ids,names)=>(ids||[]).map((id,j)=>({id,n:(names&&names[j])||trhName(id)}));
  const exU=[...(P.get||[]).map(x=>'지명권 '+x),...(c<0?['현금 '+money(-c)]:[])], exW=[...(P.give||[]).map(x=>'지명권 '+x),...(c>0?['현금 '+money(c)]:[])];
  let S;
  if(t.tri&&t.tri.b!=null){ const legs=t.tri.legs||[]; const to=c2=>legs.filter(l=>l.t===c2);
    /* our players: the record's stint (tr.end/endW); a leg between the two other clubs has no record, so its end comes from the logs like an AI row */
    const lw=(id,c2)=>{ if(t.gi.includes(id)||(t.go||[]).includes(id))return trRecWar(t,id,c2); const dep=trStintDep(t.y,t.d,id,c2); return trStintWar(id,c2,t.y,t.snap,dep?dep.e:null,trDepWar(id,c2,dep,null,!!t.snap?.twWar)); };
    const side=(c2,ex)=>({t:c2,get:to(c2).map(l=>({id:l.id,n:l.n||trhName(l.id)})),ex,war:c2===me&&r?r.got:t.gi?sum(to(c2).map(l=>lw(l.id,c2))):null});
    S=[{t:me,get:pl(t.gi,t.get),ex:exU,war:r?r.got:null},side(t.with,exW),side(t.tri.b,[])]; }
  else S=[{t:me,get:pl(t.gi,t.get),ex:exU,war:r?r.got:null},{t:t.with,get:pl(t.go,t.give),ex:exW,war:r?r.gave:null}];
  if(!t.gi){ S[0].get=(t.get||[]).map(n=>({id:null,n})); if(!t.tri)S[1].get=(t.give||[]).map(n=>({id:null,n})); }
  else for(const x of trPickIds(t)){ const s=S.find(o=>o.t===x.c); if(s&&!s.get.some(o=>o.id===x.id))s.get.push({id:x.id,n:trhName(x.id),dr:1}); } /* QC 12-18: drafted player like AI rows */
  return {k:'u:'+i,y:t.y,d:t.d,src:'u',sides:S,tri:!!(t.tri&&t.tri.b!=null),grade:t.grade||null,tags:[t.snt?'사인 앤 트레이드':null,t.ed?'에디터 트레이드':null].filter(Boolean)}; }
function tradeHistRows(){ const k=[G.year,G.day,(G.trades||[]).length,(G.lgTrades||[]).length,(G.trArc||[]).length,G.mvN||0,G.user].join(':'); if(_trhMemo&&_trhMemo.k===k&&_trhMemo.g===G)return _trhMemo.v;
  const MV=trhMoves(), out=[]; (G.trades||[]).forEach((t,i)=>{ try{ out.push(trhUserRow(t,i)); }catch(e){} });
  for(const x of G.lgTrades||[])try{ out.push(trhLgRow(x,'l',MV)); }catch(e){}
  for(const x of G.trArc||[])try{ out.push(trhLgRow(x,'a',MV)); }catch(e){}
  for(const r of out){ const W=r.sides.map(s=>s.war).filter(v=>v!=null).sort((a,b)=>b-a); r.gap=W.length>=2?W[0]-W[W.length-1]:-1; r.win=W.length>=2&&W[0]-W[1]>=.5?r.sides.find(s=>s.war===W[0]).t:null; }
  _trhMemo={k,g:G,v:out}; return out; }
/* f: {c:'all'|'me'|club id, y:'all'|year, s:'new'|'war'} */
function tradeHistFilter(rows,f){ f=f||{}; const c=f.c==null||f.c==='all'?null:f.c==='me'?G.user:+f.c, y=f.y==null||f.y==='all'?null:+f.y;
  const L=rows.filter(r=>(c==null||r.sides.some(s=>s.t===c))&&(y==null||r.y===y));
  const nw=(a,b)=>b.y-a.y||(b.d??0)-(a.d??0);
  return L.sort(f.s==='war'?(a,b)=>b.gap-a.gap||nw(a,b):nw); }
