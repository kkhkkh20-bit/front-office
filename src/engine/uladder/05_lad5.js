/* ===== Ladder v5 (owner 12-19 "공개 중인 래더를 컴프매 래더처럼"): a deck = the whole 1군 + manager + the agreed game plan; one game per challenge =====
   Rules and score: src/core/lad5.mjs. Server: worker/v1/lad5.js. Screen: src/ui/uladder/08_lad5_ui.js.
   - l5Plan(tid): the plan lines the user club agreed (G.gplan, 47d), tactics merged over the manager's defaults (gpTacNat). Read-only, no RNG.
   - l5Entry(o): cupEntryNow with the plan (rotation and bullpen follow it through gpShowRun), plus the plan, 이도류 batting data (tw) and his DH pick
     (twDH, review #54), and a one-line intro. The career world is not changed.
   - l5SidePlan(sd,H,W): cupMatch hook. A side whose deck carries a plan gets the side fields the career club gets from gpSideApply (lineup by the
     other starter's hand, pitch cap, late relief, 대타 1순위, 패전조, per-player orders, situations, field board, tactics levels). The other side gets
     the plain levels (1 = its manager's way) so both clubs play by the same board (parity). Decks without a plan or 이도류 are untouched.
   - l5Play(A,B,o): one game, regular-season rules (a tie only after extra innings), everyone healthy and rested (no injury, no fatigue), inside its
     own seeded RNG (never the career's main R()). Same decks + same seed = same game. */
function l5Plan(tid){ tid=tid??G.user; const g=typeof gpCur==='function'?gpCur(tid):null, L=g&&g.L||{}, P={};
  const t=gpTacNat(tid); if(L.tac&&typeof L.tac==='object')for(const k in GP_TAC)if(L.tac[k]===0||L.tac[k]===1||L.tac[k]===2)t[k]=L.tac[k]; P.tac=t;
  for(const k of ['lnR','lnL'])if(Array.isArray(L[k])&&L[k].length===9)P[k]=L[k].map(x=>[+x[0],String(x[1])]);
  if(Array.isArray(L.rot))P.rot=L.rot.map(Number);
  if(L.pen&&typeof L.pen==='object')P.pen=JSON.parse(JSON.stringify(L.pen));
  if(L.pc)P.pc=+L.pc; if(L.late)P.late=1;
  if(L.php){ const k=gpPhK(L.php); if(k.R!=null||k.L!=null)P.php=k; }
  if(L.pi&&typeof L.pi==='object')P.pi=gpPiFix(L.pi,tid);
  if(L.field&&typeof L.field==='object')P.field=JSON.parse(JSON.stringify(L.field));
  if(Array.isArray(L.situ)&&L.situ.length)P.situ=JSON.parse(JSON.stringify(gpSitFix(L.situ)));
  return P; }
function l5Entry(o){ o=o||{}; if(!G||G.unemp||G.user==null||!team(G.user))return null; const C=FrontOfficeCore, tid=G.user;
  const e=cupEntryNow({name:o.name,plan:1}); if(!e)return null;
  const plan=C.l5PlanClean(l5Plan(tid),e), byId=new Map(e.P.map(p=>[p.id,p]));
  if(plan.lnR&&plan.lnR.every(([id])=>byId.get(id)&&!byId.get(id).isP)){ e.ln=plan.lnR.map(x=>[x[0],x[1]]); const inLn=new Set(e.ln.map(x=>x[0])); e.bn=e.P.filter(p=>!p.isP&&!inLn.has(p.id)).map(p=>p.id); }
  /* 이도류 (review #54): keep the batting side of a two-way pitcher and who bats as DH on days he does not start */
  let tw=null; try{ tw=typeof twDHCands==='function'?gpShowRun(()=>twDHCands(tid,depth(tid,5))):null; }catch(x){ tw=null; }
  for(const q of e.P){ const p=G.players[q.id]; if(!p||typeof twIs!=='function'||!twIs(p))continue;
    q.tw={m:'two',r:Object.fromEntries(Object.entries(p.tw.r||{}).map(([k,v])=>[k,Math.round(v*10)/10])),pos:p.tw.pos||'DH'}; }
  const dh=(tw||[]).find(p=>byId.has(p.id)&&byId.get(p.id).tw); if(dh)e.twDH=dh.id;
  e.plan=plan; e.desc=C.l5Desc(o.desc); e.l5=C.L5_V; e.diff=HARD()?'hard':SOFT()?'easy':'norm'; /* 덱 출처: the save's difficulty */
  e.h=C.cupEntryHash(e); e.ovr=cupOvr(e); return e; }
/* lineup [[player,pos]x9] for an installed deck side; pitchers never bat here (이도류 goes through l5TwDH). false = keep the deck's lineup */
function l5Lineup(s,L){ if(!Array.isArray(L)||L.length!==9||L.some(x=>!x[0]||x[0].isP)||new Set(L.map(x=>x[0].id)).size!==9||new Set(L.map(x=>x[1])).size!==9)return false;
  const pool=[...s.order,...s.bench]; if(L.some(([p])=>!pool.includes(p)))return false; if(L.some(([p,pos])=>pos==='C'&&p.pos!=='C'))return false;
  const ln={}, order=[]; for(const [p,pos] of L){ ln[pos]=p; order.push(p); }
  const ids=new Set(order.map(p=>p.id)), posOf={}; for(const k in ln)posOf[ln[k].id]=k;
  s.order=order; s.posOf=posOf; s.bench=pool.filter(p=>!ids.has(p.id)); s.defv=teamDefV(ln); l5Restart(s); return true; }
function l5Restart(s){ s.start=s.order.map((p,o)=>({id:p.id,n:p.name,o,pos:s.posOf[p.id]})); const box=new Map(); if(s.sp)box.set(s.sp.id,s.box.get(s.sp.id)||pz()); s.order.forEach(p=>box.set(p.id,bz())); s.box=box; sideTraits(s); }
/* 이도류 bats as DH when he is not today's starter (same rule as the career: not on his start day) */
function l5TwDH(s,p){ if(!p||typeof twIs!=='function'||!twIs(p)||p===s.sp||(s.sp&&s.sp.id===p.id))return; const i=s.order.findIndex(q=>s.posOf[q.id]==='DH'); if(i<0)return;
  const out=s.order[i], v=twView(p); s.order[i]=v; delete s.posOf[out.id]; s.posOf[p.id]='DH'; s.bench=[...s.bench,out]; s.pen=s.pen.filter(q=>q.id!==p.id); s.twB=v; l5Restart(s); }
/* situations (47g): only rows for any opponent and any starter carry over to a deck (a career opponent or pitcher id means nothing here) */
function l5SitStart(s,rows){ let act=[]; try{ act=gpSitFix(rows).filter(r=>!r.off&&r.op==null&&r.vs==null); }catch(e){ act=[]; } if(!act.length)return; s.gpSitu={}; s.gpNow={}; for(const r of act)(s.gpSitu[r.k]??=[]).push({r,n:0,used:0}); }
function l5SidePlan(sd,H,W){ const pl=[H,W].map(C=>C&&C.e&&C.e.plan&&typeof C.e.plan==='object'?C.e.plan:null), tw=[H,W].map(C=>C&&C.e&&C.e.twDH!=null);
  if(!pl[0]&&!pl[1]&&!tw[0]&&!tw[1])return; const any=!!(pl[0]||pl[1]);
  [['h',H,'a',pl[0]],['a',W,'h',pl[1]]].forEach(([k,C,ok,P])=>{ const s=sd[k], o=sd[ok], off=C.off, get=id=>id==null?null:G.players[+id+off]||null, m=id=>id==null||!get(id)?null:+id+off;
    if(P){ const key=o.sp&&o.sp.th==='좌'&&P.lnL?'lnL':'lnR'; if(P[key])l5Lineup(s,P[key].map(([id,pos])=>[get(id),pos])); }
    if(C.e.twDH!=null)l5TwDH(s,get(C.e.twDH));
    if(!any)return; s.dtac=tacFix(P&&P.tac); if(!P)return;
    if(P.pc)s.gpPc=P.pc;
    if(P.php)s.php={R:m(P.php.R),L:m(P.php.L)};
    if(P.pen){ if(m(P.pen.lr)!=null)s.gpLr=m(P.pen.lr); if(Array.isArray(P.pen.su))s.gpSu=P.pen.su.map(m).filter(x=>x!=null); if(Array.isArray(P.pen.mu))s.gpMu=P.pen.mu.map(m).filter(x=>x!=null); }
    if(P.pi){ const x={}; for(const id in P.pi)if(m(+id)!=null)x[m(+id)]=P.pi[id]; const y=gpPiFix(x,s.tid); if(Object.keys(y).length)s.gpPI=y; }
    if(P.late){ const su=(s.gpSu||[]).map(id=>s.pen.find(p=>p.id===id)).filter(p=>p&&p!==s.pen[0]), L=su.length?su:s.pen.slice(1,3); s.gpL={a:L[0]||null,b:L[1]||null}; }
    if(P.field){ try{ s.dfield=gpFieldFix(P.field,s.tid); }catch(e){} }
    if(Array.isArray(P.situ))l5SitStart(s,P.situ); }); }
/* a deck copy for one game: everyone healthy and rested (owner 12-19: 부상 없음, 매 경기 전원 정상) */
function l5Fresh(e){ const x=JSON.parse(JSON.stringify(e)); for(const p of x.P||[]){ p.injOut=0; p.fat=0; delete p.injFx; delete p.frehab; } return x; }
/* A = challenger, B = defender (home). o: {seed, onGame}. {ok, sa, sb, inn, res(1/0.5/0 for A), game, key} */
function l5Play(EA,EB,o){ o=o||{}; const C=FrontOfficeCore, seed=String(o.seed||'0');
  const r=withRng(rngHash('l5play',C.cupHashStr(seed)),()=>cupMatch(l5Fresh(EA),l5Fresh(EB),{cup:'l5',round:seed,best:1,all:true,tie:true,home:[false],onGame:o.onGame}));
  if(!r||!r.ok)return r; const g=r.games[0]; return {ok:true,key:r.key,sa:g.sa,sb:g.sb,inn:g.inn,res:C.l5Res(g.sa,g.sb),game:g,a:r.a,b:r.b}; }
