/* ===== Club affinity + club rivalry score (owner 12-12, FM-style favoured/disliked clubs). Design: docs/claude/affinity-1212.md =====
 Club affinity: every person's feeling toward clubs, -100..100, sparse. Computed only from recorded history (p.hist seasons, p.draft, G.history titles,
 G.plog moves and seat rows, hometown), so it needs no randomness and an old save just computes it (affMigrate: idempotent, RNG-free).
 Decay is part of the formula (older events weigh less each year). Stored snapshot G.caf={v,y,m:{key:{tid:v}}} on load, at season end and on moves;
 reads use the snapshot of this year or compute (memo, not stored). Nothing is written while the world is built (new-game world unchanged).
 People favoured/disliked stay in the person graph (84b/84c G.rels); this file adds the 'dev' source and agent<->GM relations.
 Rivalry score: club pair 0..100 from geography, the existing labels (91_league_events) and decayed events kept in G.rivalries.pairs[k].ev.
 Every rule takes the club id: user and AI clubs use the same functions. */
const AFF={yr:10,yrCap:60,yrK:.88,drf:12,drfK:.95,ttl:15,ttlCap:30,ttlK:.9,reg:3,regCap:15,bur:-4,burCap:-12,cut:-35,tro:-15,tro0:-4,fa:-4,leftK:.85,home:10,seat:6,seatCap:36,seatEnd:-6,seatK:.88,min:3};
const AFF_LIKE=30, AFF_DIS=10, AFF_CUT_AFF=75, AFF_CUT_LOY=13, AFF_CUT_PRO=12; /* measured 12-12 (3 seeds x 5 seasons): 80/15/14 left 0-1 eligible players a league and no cut in 5 years */
function affOn(){ return !(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)&&!!(G&&G.teams); }
let _affM=null;
function affReset(){ _affM=null; } /* tests / editor: history edited in place */
function affMemo(){ if(!_affM||_affM.g!==G||_affM.y!==G.year||_affM.d!==G.day||_affM.n!==(G.history||[]).length)_affM={g:G,y:G.year,d:G.day,n:(G.history||[]).length,m:new Map(),ch:null}; return _affM; }
function affChamps(){
  const M=affMemo();
  if(!M.ch){
    M.ch=new Map();
    // Creator-supplied title years before the game's archived seasons.
    for(const [tid,years] of Object.entries(G.rosterSet?.titles||{})){
      if(Array.isArray(years))for(const y of years)if(y<G.rosterSet.y)M.ch.set(y,+tid);
    }
    for(const h of G.history||[])if(h&&h.champ!=null)M.ch.set(h.y,h.champ);
  }
  return M.ch;
}
const affK=(k,gap)=>Math.pow(k,Math.max(0,gap));
/* seat tenure rows in the person ledger (managers, coaches, GMs; ex-players share the pl: key) */
function affSeatParts(key,pos,neg){ const A=(G.plog&&G.plog.p&&G.plog.p[key])||[]; if(!A.length)return; const open=new Map();
  const put=(tid,y0,y1,ended)=>{ const n=Math.max(1,y1-y0), gap=G.year-y1; pos[tid]=(pos[tid]||0)+Math.min(AFF.seatCap,AFF.seat*n)*affK(AFF.seatK,gap); if(ended)neg[tid]=(neg[tid]||0)+AFF.seatEnd*affK(AFF.leftK,gap); };
  for(const e of A){ if(e.k==='start'&&e.tid!=null)open.set(e.tid,e.y); else if(e.k==='end'&&e.tid!=null&&open.has(e.tid)){ put(e.tid,open.get(e.tid),e.y,true); open.delete(e.tid); } }
  for(const [tid,y0] of open)put(tid,y0,G.year,false); }
/* player parts: pos (scaled by loyalty), neg, home (hometown, kept apart so FA appeal does not count homeTie twice) */
function affPlayerParts(p,pos,neg,home){ const Y=G.year, by=new Map(); let firstReg=null;
  const history=p.hist||[], roster=rsClubHistory(history);
  for(const h of roster||history){ if(!h||h.t==null||!roster&&h.src==='import'||h.y2)continue; let o=by.get(h.t); if(!o){ o={ys:new Set(),w1:new Map(),first:h.y,last:h.y}; by.set(h.t,o); }
    o.ys.add(h.y); if(h.y<o.first)o.first=h.y; if(h.y>o.last)o.last=h.y; if(h.lvl==='1군')o.w1.set(h.y,(o.w1.get(h.y)||0)+(p.isP?(h.outs||0):(h.pa||0))); }
  const regAt=w=>w>=(p.isP?180:300); for(const o of by.values())for(const [y,w] of o.w1)if(regAt(w)&&(firstReg==null||y<firstReg))firstReg=y;
  let firstT=null, fy=1e9; if(p.draft&&p.draft.tid!=null)firstT=p.draft.tid; else if(!p.foreign)for(const [t,o] of by)if(o.first<fy){ fy=o.first; firstT=t; }
  const CH=affChamps();
  for(const [t,o] of by){ const gap=p.team===t?0:Y-o.last; let v=Math.min(AFF.yrCap,AFF.yr*o.ys.size)*affK(AFF.yrK,gap);
    if(t===firstT)v+=AFF.drf*affK(AFF.drfK,gap);
    let tt=0; for(const y of o.ys)if(CH.get(y)===t&&(o.w1.get(y)||0)>0)tt+=AFF.ttl*affK(AFF.ttlK,Y-y); v+=Math.min(AFF.ttlCap,tt);
    let rg=0, bu=0; for(const y of o.ys){ const w=o.w1.get(y)||0; if(regAt(w))rg+=AFF.reg; else if(w<30&&firstReg!=null&&firstReg<y){ const a=(p.age||0)-(Y-y); if(a>=25&&a<=32)bu+=AFF.bur; } }
    v+=Math.min(AFF.regCap,rg)*affK(AFF.yrK,gap); pos[t]=(pos[t]||0)+v; if(bu)neg[t]=(neg[t]||0)+Math.max(AFF.burCap,bu)*affK(AFF.leftK,gap); }
  for(const e of (G.plog&&G.plog.p&&G.plog.p['pl:'+p.id])||[]){ if(e.k!=='move'||e.f==null||e.f===e.t)continue; const o=by.get(e.f), ten=o?o.ys.size:0, why=e.why||'';
    const d=why==='방출'?AFF.cut:why==='트레이드'?(ten>=3?AFF.tro:AFF.tro0):/FA/.test(why)&&ten>=5?AFF.fa:0; if(d)neg[e.f]=(neg[e.f]||0)+d*affK(AFF.leftK,Y-e.y); }
  if(!p.foreign&&typeof homeTie==='function')for(const t of G.teams){ let h=null; try{ h=homeTie(p,t.id); }catch(e){} if(h){ home[t.id]=AFF.home; break; } } }
/* the whole map for one person key: {m:{tid:v}, hv:{tid:hometown part}} */
function affCompute(key){ const pos={}, neg={}, home={}; let loy=10;
  if(key==='me'){ if(!G.unemp&&G.user!=null){ const y0=G.gmSince??G.startY??G.year, n=Math.max(1,G.year-y0); let tt=0; for(const [y,t] of affChamps())if(t===G.user&&y>=y0)tt+=AFF.ttl*affK(AFF.ttlK,G.year-y); pos[G.user]=Math.min(AFF.seatCap,AFF.seat*n)+Math.min(AFF.ttlCap,tt); } }
  else if(/^ag:/.test(key)){ const a=typeof agById==='function'?agById(+key.slice(3)):null; if(a&&a.rels)for(const k in a.rels){ const v=Math.round(((+a.rels[k])-50)*2); if(v>0)pos[k]=v; else if(v<0)neg[k]=v; } loy=15; }
  else { if(/^pl:/.test(key)){ const p=G.players&&G.players[+key.slice(3)]; if(p&&!p.prospect){ loy=(p.pers&&p.pers.loy)||10; affPlayerParts(p,pos,neg,home); } } affSeatParts(key,pos,neg); }
  const lf=.8+loy/50, m={}, hv={}; const T=new Set([...Object.keys(pos),...Object.keys(neg),...Object.keys(home)]);
  for(const k of T){ const h=home[k]||0, v=Math.round(clamp((pos[k]||0)*lf+(neg[k]||0)+h,-100,100)); if(Math.abs(v)>=AFF.min){ m[k]=v; if(h)hv[k]=h; } }
  return {m,hv}; }
function affOf(key){ if(!key||!G||!G.teams)return {m:{},hv:{}}; const M=affMemo(); let r=M.m.get(key); if(r)return r;
  const S=affFresh()&&G.caf.m&&G.caf.m[key]; r=S?{m:S.m||{},hv:S.h||{}}:affCompute(key); M.m.set(key,r); return r; }
// Invalidate only the roster saves whose old cache ignored imported seasons.
function affVersion(){ return G.rosterSet?.y?2:1; }
function affFresh(){ return !!(G.caf&&G.caf.v===affVersion()&&G.caf.y===G.year&&G.caf.n===(G.history||[]).length); }
function affClub(p,tid){ if(!p||tid==null)return 0; return affOf('pl:'+p.id).m[tid]||0; }
/* history part only (hometown excluded): FA appeal already has homeTie */
function affClubHist(p,tid){ if(!p||tid==null)return 0; const r=affOf('pl:'+p.id); return (r.m[tid]||0)-(r.hv[tid]||0); }
/* favoured / disliked clubs for display: [{tid,v}] strongest first */
function affLikes(key,n){ n=n||2; const m=affOf(key).m, L=Object.keys(m).map(k=>({tid:+k,v:m[k]})).filter(x=>team(x.tid));
  return {like:L.filter(x=>x.v>=AFF_LIKE).sort((a,b)=>b.v-a.v||a.tid-b.tid).slice(0,n),dis:L.filter(x=>x.v<=-AFF_DIS).sort((a,b)=>a.v-b.v||a.tid-b.tid).slice(0,n)}; }
/* owners: own club 100, rival clubs by rivalry score (derived) */
function affOwner(tid){ const m={[tid]:100}; for(const t of G.teams){ if(t.id===tid)continue; const s=rivScore(tid,t.id); if(s>=RIV_MIN)m[t.id]=-s; } return m; }
/* ----- storage / migration ----- */
function affKeys(){ const K=new Set(); for(const p of Object.values(G.players||{})){ if(!p||p.prospect||p.retired||p.fdPool)continue; if(p.team!=null||(G.fa&&!G.fa.closed&&(G.fa.pool||[]).includes(p.id)))K.add('pl:'+p.id); }
  for(const t of G.teams||[]){ const m=G.mgr&&G.mgr[t.id]; if(m&&!m.interim&&typeof plKeyMgr==='function')K.add(plKeyMgr(m)); const C=G.coach&&G.coach[t.id]; if(C&&typeof plKeyCoach==='function')for(const r in C){ const c=C[r]; if(c&&typeof c==='object'&&c.id!=null)K.add(plKeyCoach(c)); } if(t.gm&&!t.gm.interim&&t.id!==G.user)K.add('gm:'+t.gm.id); }
  if(!G.unemp)K.add('me'); return [...K].filter(Boolean).sort(); }
function affStore(keys){ if(!affOn())return; const C=affFresh()?G.caf:(G.caf={v:affVersion(),y:G.year,n:(G.history||[]).length,m:{}}); const M=affMemo();
  for(const k of keys){ M.m.delete(k); const r=affCompute(k); if(Object.keys(r.m).length){ C.m[k]={m:r.m}; if(Object.keys(r.hv).length)C.m[k].h=r.hv; } else delete C.m[k]; M.m.set(k,r); } }
function affStoreAll(){ if(!affOn())return; G.caf={v:affVersion(),y:G.year,n:(G.history||[]).length,m:{}}; affStore(affKeys()); }
/* old saves (and saves of an earlier year): compute from history. Idempotent: the same history gives the same map; no randomness */
function affMigrate(){ if(!G||!G.teams||!G.players)return; if(affFresh())return; affStoreAll(); }
/* a move refreshes that player's entry (released/traded rows land in G.plog first: mvLog order) */
function affMove(p){ if(!affOn()||!p||p.prospect||!affFresh())return; affStore(['pl:'+p.id]); }

/* ----- negotiation effects (FA faWantFor, extensions extDemandAll, foreign re-sign; every club the same) ----- */
/* market-savvy: ambitious, not loyal, and pushed by an auction/hard agent or himself ambitious enough */
function affSavvy(p){ const P=p&&p.pers; if(!P||(P.amb||0)<15||(P.loy||10)>=12)return false; const ag=typeof agentOf==='function'?agentOf(p):null; return !ag||ag.style==='auction'||ag.style==='hard'||(P.amb||0)>=17; }
function affPriceMul(p,tid){ if(!p||tid==null)return 1; const v=affClubHist(p,tid); let m=1;
  if(v>=60)m-=Math.min(.04,(v-60)/1000); else if(v<=-30)m+=Math.min(.06,(-v-30)/700+.02);
  if(v<=10&&affSavvy(p))m+=Math.min(.05,.02+((p.pers.amb||15)-15)*.01);
  return clamp(m,.9,1.1); }
/* pay cut when a cap binds: loyal + professional + affinity 80+. Returns the fraction (0 = none), 15..25% */
function affPayCutK(p,tid){ if(!p||tid==null||p.team!==tid&&p.faFrom!==tid)return 0; const P=p.pers; if(!P||(P.loy||0)<AFF_CUT_LOY||(P.pro||0)<AFF_CUT_PRO)return 0; const v=affClub(p,tid); if(v<AFF_CUT_AFF)return 0; return Math.min(.25,.15+.1*(v-AFF_CUT_AFF)/25); }
/* the club's balance-tax line binds if he signs at this amount (domestic) */
function affCapBinds(p,tid,amt){ try{ const t=team(tid); if(t&&t.cash<0)return true; /* the club is short of money */ const cap=capOf(sponSeason()); return capPay(tid)<=cap&&capPayWith(tid,p.id,amt)>cap*.95; /* full pay would leave no room under the cap */ }catch(e){ return false; } }
/* asking-price multiplier from club affinity (+ pay cut if the cap binds). Bounded [0.75, 1.10] */
function affWantMul(p,tid,amt){ if(!affOn()||!p||tid==null)return 1; let m=affPriceMul(p,tid); if(!p.foreign){ const k=affPayCutK(p,tid); if(k&&amt>0&&affCapBinds(p,tid,amt))m*=1-k; } return clamp(m,.75,1.1); }
/* foreign re-sign: the 3-player total cap binds -> loyal favourite takes up to 25% less (user: foReFloor, AI: fAiRePrune) */
function affForeignCutK(p,tid){ if(!affOn()||!p||p.foreign!=='용병')return 0; return affPayCutK(p,tid??p.team); }
function affCutNews(p,tid,before,after){ if(!p||!(before>after))return; G.affCut=G.affCut||[]; const y=G.year; if(G.affCut.some(x=>x.pid===p.id&&x.y===y))return; G.affCut.push({pid:p.id,tid,y,a:Math.round(before),b:Math.round(after)}); if(G.affCut.length>60)G.affCut.shift();
  withRng(rngHash('affCutNews',y,G.day,tid,p.id),()=>news('구단',`${p.name}, 구단 사랑으로 연봉 깎고 남는다`,`${p.name}이(가) 구단 사랑으로 연봉을 깎고 ${tshort(tid)}에 남았습니다. ${money(Math.round(before))}에서 ${money(Math.round(after))}(으)로 줄인 조건입니다. 연봉 한도에 걸린 구단 사정을 받아들였습니다.`,0,{tid:tid===G.user?G.user:tid,ref:p.id})); } /* review 12-13: keyed stream, so a first article that sets up the reporters (pressInit) draws no main R() */
/* domestic signing (FA re-sign or extension, user and AI): the deal went through with the cut active -> news */
function affSignCheck(p,tid,annual){ if(!affOn()||!p||p.foreign||!(annual>0))return; const k=affPayCutK(p,tid); if(!k)return; const before=round5(annual/(1-k)); if(affCapBinds(p,tid,before))affCutNews(p,tid,before,annual); }
/* FA appeal part (faAppeal, every club the same) */
function affFaPart(p,tid){ const v=affClubHist(p,tid); if(Math.abs(v)<AFF_LIKE)return null; const f=clamp(v/1000,-.06,.05); return [v>0?'좋아하는 구단':'싫어하는 구단',Math.round(f*1000)/1000]; }

/* ----- people: a drafted player who became a regular at his draft club likes the GM and manager there (once) ----- */
function affDevYear(y){ if(!affOn()||typeof relPlGm!=='function')return; for(const p of Object.values(G.players)){ if(!p||p.team==null||p.foreign||p.prospect||p.affDev||!p.draft||p.draft.tid!==p.team)continue;
    const w=sum((p.hist||[]).filter(h=>h.y===y&&h.t===p.team&&h.lvl==='1군').map(h=>p.isP?(h.outs||0):(h.pa||0))); if(w<(p.isP?180:300))continue; p.affDev=y; relPlGm(p,p.team,'dev'); const mk=typeof relMgrKeyC==='function'?relMgrKeyC(p.team):null; if(mk)relAdd('pl:'+p.id,mk,6,'dev',mk); } }
if(typeof REL_WHY!=='undefined')Object.assign(REL_WHY,{dev:['키워 낸 선수','키워 준 사람',1],agd:['거래가 잘 끝난 에이전트','거래가 잘 끝난 단장',1],agb:['협상이 틀어진 에이전트','협상이 틀어진 단장',-1]});
if(typeof RELP_D!=='undefined')RELP_D.dev=8;
/* agents: agent <-> GM person relation from deal memory (agMemSet), pushes how hard the agent asks (agWantMul) */
const AFF_AG={ok:4,kept:6,fold:-3,low:-5,close:-8,broke:-10};
function affAgentDeal(ag,tid,c){ if(!affOn()||!ag||ag.self||tid==null||!AFF_AG[c]||typeof relGmKeyC!=='function')return; const gk=relGmKeyC(tid); if(!gk)return; relAdd('ag:'+ag.id,gk,AFF_AG[c],AFF_AG[c]>0?'agd':'agb','ag:'+ag.id); }
function affAgentMul(ag,tid){ if(!ag||ag.self||tid==null||!G.rels||typeof relGmKeyC!=='function')return 1; const gk=relGmKeyC(tid); const e=gk&&G.rels[relPK('ag:'+ag.id,gk)]; const v=e?e.v:0; return Math.abs(v)<REL_LIKE?1:1-clamp(v,-60,60)/2000; }

/* ===== club rivalry score ===== */
const RIV_MIN=45, RIV_LITE=30, RIV_HOT=70, RIV_K=.8; /* measured 12-12: 40 gave some clubs 4-5 rivals; LITE = a club with none still names its closest one */
const RIV_EV={race:8,ps:12,bc:5,mv:8,lop:6};
const RIV_L={race:'순위 경쟁',ps:'가을야구 맞대결',bc:'벤치 클리어링',mv:'스타 이적',lop:'일방적인 트레이드'};
function rivPairObj(a,b){ const S=G.rivalries=G.rivalries||{pairs:{}}, k=rivalPair(a,b); return S.pairs[k]=S.pairs[k]||{a:Math.min(a,b),b:Math.max(a,b),label:'',games:0,close:0,post:0,seasons:[],wins:{},seen:[]}; }
function rivEv(a,b,code,pts){ if(!affOn()||a==null||b==null||a===b||!team(a)||!team(b))return; const r=rivPairObj(+a,+b); const E=r.ev=r.ev||[]; E.push([G.year,code,pts??RIV_EV[code]??0]); if(E.length>30)E.shift(); }
function rivGeo(a,b){ const ta=team(a), tb=team(b); if(!ta||!tb)return 0; return ta.city&&ta.city===tb.city?25:ta.region&&ta.region===tb.region?8:0; }
function rivScore(a,b){ if(a==null||b==null||a===b||!G||!G.teams)return 0; let s=rivGeo(a,b); const r=G.rivalries&&G.rivalries.pairs&&G.rivalries.pairs[rivalPair(a,b)];
  if(r){ if(r.label)s+=20; for(const e of r.ev||[])s+=e[2]*Math.pow(RIV_K,Math.max(0,G.year-e[0])); } return Math.round(clamp(s,0,100)); }
/* a club's rivals: score >= RIV_MIN, top two; a club with none shows its top club when >= RIV_LITE (display only, no trade effect) */
function rivalsOf(tid,n){ if(tid==null||!G||!G.teams)return []; const A=G.teams.filter(t=>t.id!==tid).map(t=>({tid:t.id,sc:rivScore(tid,t.id)})).sort((a,b)=>b.sc-a.sc||a.tid-b.tid);
  const L=A.filter(x=>x.sc>=RIV_MIN).slice(0,n||2); return L.length?L:A.filter(x=>x.sc>=RIV_LITE).slice(0,1); }
function rivWhy(a,b){ const r=G.rivalries&&G.rivalries.pairs&&G.rivalries.pairs[rivalPair(a,b)], W=[]; const ta=team(a), tb=team(b);
  if(ta&&tb&&ta.city===tb.city)W.push('같은 연고 도시'); else if(ta&&tb&&ta.region===tb.region)W.push('같은 권역'); if(r&&r.label)W.push(r.label);
  const c={}; for(const e of (r&&r.ev)||[])if(G.year-e[0]<=4)c[e[1]]=(c[e[1]]||0)+1; for(const k of Object.keys(RIV_L))if(c[k])W.push(RIV_L[k]+(c[k]>1?` ${c[k]}번`:'')); return W; }
/* trade premium between rivals (evalTrade0, every proposing club the same). Strong rivals refuse minor deals */
function rivTradeAdj(tid,actor,outV,bench){ if(!affOn()||tid==null||actor==null||tid===actor)return null; const sc=rivScore(tid,actor); if(sc<RIV_MIN)return null;
  const v=Math.max(.3,outV)*Math.min(.25,(sc-35)/200); return {sc,v,refuse:sc>=RIV_HOT&&(!!bench||outV<1.5)}; }
/* season end: close pennant races (title race and the last postseason spot) and postseason series */
function rivSeason(y){ if(!affOn())return; const H=(G.history||[]).find(h=>h&&h.y===y), O=H&&H.order||[]; const gb=(a,b)=>((a.w-b.w)+(b.l-a.l))/2;
  const ps=H&&H.ps; if(ps&&ps.lg2&&ps.seedsL){ for(const i of [0,1]){ const S=ps.seedsL[i]||[], L=O.filter(o=>{ const s=seasonPlace(H,o.tid); return s&&s.lg===i; }), I=L.filter(o=>S.includes(o.tid)), X=L.filter(o=>!S.includes(o.tid)); /* two leagues (plan stage 4): the league's first-place race and its playoff line */
    for(const [a,b] of [[L[0],L[1]],[I[I.length-1],X[0]]])if(a&&b&&gb(a,b)<=3)rivEv(a.tid,b.tid,'race'); } }
  else for(const i of [0,4]){ const a=O[i], b=O[i+1]; if(a&&b&&gb(a,b)<=3)rivEv(a.tid,b.tid,'race'); }
  const R0=G.ps&&G.ps.res; if(R0)for(const k of Object.keys(R0)){ const x=R0[k]; if(Array.isArray(x)&&x[0]!=null&&x[1]!=null)rivEv(x[0],x[1],'ps'); } }
/* season-end hook (relsSeason, once a year) */
function affSeason(y){ if(!affOn())return; try{ rivSeason(y); }catch(e){} try{ affDevYear(y); }catch(e){} try{ affStoreAll(); }catch(e){} }
