/* ===== Contract window promises (12-12, owner 11-29 FM-style contract window) =====
   Adds two promise kinds to the existing promise tab (61_contract_terms pm*, cpromSeason):
   - t.pm.st 'open'|'may': start timing. Player is on the first-team entry (p.e1) on opening day, or by May 1.
     Recorded daily right after entry moves (cpromStDay); judged at season end with the other promises.
   - t.pm.pos 'SS' etc. (hitters): preferred position. At season end at least half of his first-team starts (p.use.pos)
     must be there. Under PM_POS_MIN starts (injury, demotion) it is not judged.
   Value to the player (pmVals st/pos) sits under the same 8% promise cap. Kept/broken goes through cpromSeason:
   mood, grievance, agent relation and agent memory for the next negotiation.
   ctwRole: role outlook at a club (same-position competitors, projected playing time). AI FA signings promise
   exactly what this outlook says they will keep (ctwAiProm), so every club plays by the same promise rules.
   Foreign and rookie deals have no promise value in acceptance; promises chosen in the window wait in G.ctwPend
   until the contract exists (ctwPendDaily). No main RNG anywhere; no migration needed (all fields optional). */
const PM_ST={open:'개막 엔트리',may:'5월 1일까지 1군'};
const PM_POS_MIN=30;
const PM_POSL={C:'포수','1B':'1루수','2B':'2루수','3B':'3루수',SS:'유격수',LF:'좌익수',CF:'중견수',RF:'우익수',DH:'지명타자'};
/* value of the new promises (same shape as pmVals). A regular already expects the entry; a bench player values it */
function pmValsMore(p,reg,a){ const r3=v=>Math.round(v*1000)/1000; const k=(reg?.4:1.1)*(a>=13?1.2:1);
  return {st:[r3(.012*k),r3(.006*k)],pos:p.isP||p.pos==='DH'?0:r3(clamp(.006+(a-10)*.001,.004,.012)),posK:p.isP?'':p.pos}; }
function pmValMore(P,V){ let v=0; if(!P||!V)return 0; if(P.st&&V.st&&PM_ST[P.st])v+=V.st[P.st==='open'?0:1]||0; if(P.pos&&V.pos&&P.pos===V.posK)v+=V.pos; return v; }
/* positions a hitter can be promised: his own first, then where he can field near his own level */
function pmPosOpts(p){ if(!p||p.isP)return []; const own=p.pos; const L=[own]; try{ const b=defAt(p,own); for(const k of ['C','1B','2B','3B','SS','LF','CF','RF']){ if(k!==own&&defAt(p,k)>=b-8)L.push(k); } }catch(e){} return L.filter(k=>PM_POSL[k]).slice(0,4); }
/* QC 12-18 #3: a start deadline already behind us cannot be promised (window buttons, pending deals, AI signings all go through here) */
function pmStDue(k,sy){ if(sy!==G.year||!G.cal||!G.cal.open)return null; return k==='open'?G.cal.open:KD(5,1); }
function pmStPast(k,sy){ const d=pmStDue(k,sy); return d!=null&&G.day>=d; }
/* start season of the contract a window promise belongs to (rookie: joining season; extension agreed in season: next season) */
function pmStartY(k,p){ if(k==='roo')return p&&p.joinY||ctSeason(); if(k==='ext')return (G.rolled===G.year&&G.day>=KD(11,1))||period()==='pre'?ctSeason():G.year+1;
  return G.cal&&G.cal.end&&G.day>G.cal.end?Math.max(ctSeason(),G.year+1):ctSeason(); } /* a foreign deal agreed after the season (before the rollover) is for next season; it used to start in the finished season and was never judged */
function pmApplyMore(p,P,sy,y,L){ if(P.st&&PM_ST[P.st]&&!pmStPast(P.st,sy))L.push({k:'st',st:P.st,y0:sy,y1:sy}); if(P.pos&&PM_POSL[P.pos]&&!p.isP)L.push({k:'pos',pos:P.pos,y0:sy,y1:sy+Math.min(y,2)-1,...(!WORLD_BUILD&&p.use?.y===sy?{bPos:{...(p.use.pos||{})}}:{})}); }
function cpromStRes(x){ return x.r===1?true:x.r===0?false:null; }
function cpromPos(p,x,y){ const u=p.use&&p.use.y===y?p.use.pos:null; if(!u)return null; const b=y===x.y0?x.bPos:null, n=k=>Math.max(0,(u[k]||0)-(b?.[k]||0)); let tot=0; for(const k in u)tot+=n(k); if(tot<PM_POS_MIN)return null; return n(x.pos)>=tot*.5; }
function cpromRes(p,C,x,y){ return x.k==='pt'?cpromPt(p,x,y,C):x.k==='st'?cpromStRes(x):x.k==='pos'?cpromPos(p,x,y):cpromSg(p,C,x,y); }
function cpromLabMore(x){ return x.k==='st'?`${PM_ST[x.st]||'1군'} 시작`:x.k==='pos'?`${PM_POSL[x.pos]||x.pos} 기용`:''; }
/* daily, after entry moves: did the promised start happen? Injury, military or suspension at the deadline excuses it (-1) */
function cpromStDay(){ if(period()!=='season'||!G.cal||!G.cal.open)return; const may=KD(5,1);
  for(const p of Object.values(G.players)){ const C=p.cprom; if(!C||!C.L||p.team!==C.tid)continue;
    for(const x of C.L){ if(x.k!=='st'||x.y0!==G.year||x.r!=null)continue; const due=x.st==='open'?G.cal.open:may;
      /* QC 12-18 #3: only a registration on or before the deadline keeps it. A promise first seen after its deadline (old saves,
         July signings) is judged by the registration record of the deadline day, not by today's entry */
      if(G.day>due){ x.r=cpromRegAt(p,C.tid,due)?1:0; continue; }
      if(p.e1){ x.r=1; continue; } if(G.day<due)continue; let ex=p.injOut>0; try{ ex=ex||milServing(p)||isAway(p); }catch(e){} x.r=ex?-1:0; } } }
/* was he on the club's first-team entry on day d? upDay/downDay are the last registration/removal days; mvD the day he joined the club */
function cpromRegAt(p,tid,d){ if(!p||p.team!==tid||p.mvD>d||!Number.isFinite(p.upDay)||p.upDay>d)return false; return p.e1?true:Number.isFinite(p.downDay)&&p.downDay>d&&p.downDay>p.upDay; }
/* ---------- role outlook at a club ---------- vf: value getter (engine: ovr; UI passes what our scouts show) */
function ctwRole(p,tid,vf){ if(!p||tid==null)return null; const sy=ctSeason(); const kind=p.isP?(isSPr(p)?'SP':'RP'):'B';
  const v=vf||(q=>kind==='SP'?spV(q):kind==='RP'?penV(q):ovr(q));
  let pool=[]; try{ pool=playersOf(tid).filter(q=>q.id!==p.id&&!(q.joinY>sy)&&!q.ys&&healthy(q)&&!(typeof milServing==='function'&&milServing(q))); }catch(e){ return null; }
  pool=pool.filter(q=>kind==='B'?!q.isP&&q.pos===p.pos:kind==='SP'?q.isP&&isSPr(q):q.isP&&!isSPr(q));
  const me=v(p); const all=[...pool.map(q=>({q,v:v(q)})),{q:p,v:me,me:1}].sort((a,b)=>b.v-a.v||(a.me?-1:b.me?1:a.q.id-b.q.id)); const r=all.findIndex(e=>e.me);
  let role, pt, lv; if(kind==='B'){ [role,pt,lv]=r===0?['주전','450~550타석',2]:r===1?['백업·플래툰','150~250타석',1]:['1군 대기·2군','0~100타석',0]; }
  else if(kind==='SP'){ [role,pt,lv]=r<5?[`선발 ${r+1}번째`,r<3?'150~180이닝':'110~150이닝',r<3?2:1]:['롱릴리프·2군','20~60이닝',0]; }
  else { [role,pt,lv]=r<4?['필승조','55~70이닝',2]:r<8?['불펜','40~55이닝',1]:['추격조·2군','0~30이닝',0]; }
  return {kind,rank:r,n:all.length,role,pt,lv,pos:kind==='B'?p.pos:kind,list:all.filter(e=>!e.me).slice(0,4).map(e=>({id:e.q.id,v:e.v}))}; }
/* AI FA signing: promise only what the club's own outlook says it will keep (starter -> opening entry; regular hitter -> his position) */
function ctwAiProm(p,tid,years){ if(WORLD_BUILD>0||!p||p.team!==tid||tid===G.user)return; const o=ctwRole(p,tid); if(!o||o.lv<2)return;
  const sy=ctSeason(), L=[]; pmApplyMore(p,{st:'open',pos:o.kind==='B'&&p.pos!=='DH'?p.pos:''},sy,Math.max(1,years||1),L); if(!L.length)return;
  let ag=null; try{ ag=hasAgent(p)?agentOf(p):null; }catch(e){} const C=p.cprom&&p.cprom.tid===tid?p.cprom:{tid,ag:ag?ag.id:null,L:[]}; C.L=C.L.filter(x=>x.k!=='st'&&x.k!=='pos').concat(L); p.cprom=C; p.ctT=tid; } /* ctT: the promise belongs to the signing club (same as aiNtcGive) */
/* ---------- promises chosen for foreign / rookie deals: wait until the contract exists ---------- */
function ctwPendSet(pid,k,P){ G.ctwPend=G.ctwPend||{}; const n=(P.pt>0?1:0)+(P.st?1:0)+(P.pos?1:0); if(!n){ delete G.ctwPend[pid]; return; } G.ctwPend[pid]={k,tid:G.user,d:G.day,pm:{...P}}; }
function ctwPendApply(p,X){ const P=X.pm||{}, sy=pmStartY(X.k,p), y=Math.max(1,p.yrs||1), L=[];
  if(P.pt>0){ const c=pmPtC(p,P.ptc); L.push({k:'pt',c,n:pmPtN(p,c,P.pt),y0:sy,y1:sy+Math.min(y,2)-1,b:pmPtBase(p,X.tid,c,sy)}); } pmApplyMore(p,P,sy,y,L); if(!L.length)return false;
  let ag=null; try{ ag=hasAgent(p)?agentOf(p):null; }catch(e){} p.cprom={tid:X.tid,ag:ag?ag.id:null,L:cpromKeepOld(p.cprom&&p.cprom.tid===X.tid?p.cprom.L:[],L).concat(L)}; p.ctT=X.tid; return true; }
/* QC 12-18 #1: an edited promise replaces the one of the same kind and season under the same contract (350 -> 480 PA left both) */
function cpromKeepOld(old,L){ return old.filter(x=>!L.some(n=>n.k===x.k&&n.y0===x.y0)); }
/* old saves: keep only the latest of duplicated window promises (same kind, same season). Idempotent, no RNG */
function cpromDedupe(){ for(const p of Object.values(G.players||{})){ const C=p.cprom; if(!C||!Array.isArray(C.L)||C.L.length<2)continue; const seen=new Set(), keep=[];
    for(let i=C.L.length-1;i>=0;i--){ const x=C.L[i], key=['pt','st','pos'].includes(x&&x.k)?x.k+'|'+x.y0:null; if(key&&seen.has(key))continue; if(key)seen.add(key); keep.unshift(x); }
    if(keep.length!==C.L.length)C.L=keep; } }
function ctwPendDaily(){ const M=G.ctwPend; if(!M)return; for(const id of Object.keys(M)){ const X=M[id], p=G.players[id];
    if(!p||G.day-X.d>120||X.tid!==G.user||G.unemp){ delete M[id]; continue; } /* stale or GM left */
    if(p.team===X.tid&&(X.k!=='fre'||!(G.contract&&!G.contract.done))){ /* re-signing: once the contract window closes with him still ours */ try{ if(ctwPendApply(p,X)&&X.tid===G.user)note('운영팀',`${p.name} 계약 약속을 시작합니다: ${ctwPmTxt(X.pm,p)}`); }catch(e){} delete M[id]; }
    else if(p.team!=null&&p.team!==X.tid)delete M[id]; }
  if(!Object.keys(M).length)delete G.ctwPend; }
function ctwPmTxt(P,p){ const L=[]; if(!P)return ''; if(P.pt>0)L.push(`출전 ${pmPtTxt(pmPtC(p,P.ptc),pmPtN(p,pmPtC(p,P.ptc),P.pt))}`); if(P.st&&PM_ST[P.st])L.push(PM_ST[P.st]); if(P.pos&&PM_POSL[P.pos])L.push(`${PM_POSL[P.pos]} 기용`); return L.join(', '); }
