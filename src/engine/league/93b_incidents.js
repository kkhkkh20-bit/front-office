/* ===== 경기 중 사건 · 리그 징계 · 서스펜디드 (owner roadmap 11-29 'flavor', realism rule 12-02) =====
 Every incident reads the simulated game (pbp rows, stored pitch sequences, substitutions); nothing here changes a play.
 - Bench clearing (gameIncidents): a hit-by-pitch right after a home run off the same pitcher, a second hit-by-pitch on the same club,
   a far-inside ball right after a home run, a hard slide on a double-play ball by a 'slide' style runner. The chance grows with the
   hotter player's temperament (pers.temp 3..20). The ruling (ejection / fine / suspension) stays kbnBench (95_kbo_news).
 - Ejections: a batter arguing a called third strike on the edge of the zone (stored pitch location within INC.edge of the border),
   only when he did not bat or run again (6th inning on: the game shows he was replaced or the game ended); or his manager arguing it.
   Hit-by-pitch location is not simulated (stored HBP pitches carry no body location), so there is no head-shot rule.
 - Rain halts: on open-air parks a front can stop a game after the 5th inning or later (incHaltPlan). With a lead it is an official
   called game; tied, it is suspended and resumes from the same state (sides, score, inning, pitch counts, records) on the next
   common off day (suspPlace). Pitches thrown before the stoppage are charged to the pitchers that day (suspPark / applyGame pc0).
 - Doping tests: rare, personality-driven per-player risk, one planned test result per season (dopePlan); suspension in games.
 RNG: hashes and withRng(rngHash('inc',...)) only, no main R() call. Off during WORLD_BUILD and outside the regular season.
 Same rule for every club, the user's included. Storage, created lazily (old saves need no migration):
   G.inc={v:1,L:[...season log, 3 years],dp:{y,L}} · G.suspG=[pending suspended games] · G.suspSeq */
const INC={keep:3,edge:.05,bc:{retal:.13,repeat:.018,brush:.05,slide:.015},arg:.45,argEj:.55,mgr:.035,haltK:.2,
  dope:{base:.00075,games:30,fine:300,club:1000},ejFine:50,mgrFine:50};
function incOff(){ return typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0; }
function incU(...a){ return rngHash('inc',...a)/4294967296; }
function incStore(){ const K=G.inc=G.inc||{v:1,L:[]}; if(!K.L)K.L=[]; return K; }
function incLog(o){ if(incOff())return null; const K=incStore(), it={y:G.year,d:G.day,...o}; K.L.unshift(it); const y0=G.year-INC.keep; while(K.L.length&&K.L[K.L.length-1].y<=y0)K.L.pop(); if(K.L.length>400)K.L.length=400; return it; }
function incSeason(y){ return (incStore().L||[]).filter(x=>x.y===y); }
/* temperament / professionalism without writing p.pers (same formula as initPers) */
function incPers(p){ if(p&&p.pers)return p.pers; const q=(m,sd,k)=>clamp(Math.round(m+hn('pers:'+k,p.id)*sd),3,20); return {pro:q(9.5,3.5,'pro'),amb:q(11,3.8,'amb'),loy:q(10,3.8,'loy'),temp:q(10.5,3.8,'temp')}; }
const incTemp=p=>p?incPers(p).temp:10;
const incMgrTemp=tid=>{ const m=G.mgr&&G.mgr[tid]; return m?clamp(Math.round(10.5+hn('mtemp',String(m.id||m.name||tid))*3.8),3,20):10; };
/* does player id take part in the game after pbp row k (bat, pitch, enter as pitcher, stand on a base)? */
function incLater(g,k,id){ const L=g&&g.pbp||[]; for(let j=k+1;j<L.length;j++){ const r=L[j]; if(r[1]===id||r[2]===id)return true; if(Array.isArray(r[5])&&typeof r[1]==='number'&&r[5].includes(id))return true; if(r[1]==='PC'&&r[2]===id)return true; } return false; }
/* review8 12-12 #4: did player id stay on the field after pbp row k? His side's substitution table (s.changes, lineup after each change, at = pbp index)
   gives the row where he left (end of game if never); he fielded if a plate appearance of a half his side fields lies between k and that row.
   side: 'h'/'a', else found from the lineups. No stored lineups (old results): false, the old rule. */
function incSideOf(g,id){ const S=g&&g.S; if(!S)return null; for(const sd of ['h','a']){ const s=S[sd]; if(!s)continue; const has=L=>(L||[]).some(x=>x&&(x.id===id||x===id));
    if(has(s.order)||has(s.start)||(s.changes||[]).some(c=>has(c.lineup)))return sd; } return null; }
function incFielded(g,k,id,side){ const L=g&&g.pbp||[], S=g&&g.S; side=side||incSideOf(g,id); const s=S&&side&&S[side]; if(!s||!L[k])return false;
  const bat=side==='h'?1:0; let end=L.length; for(const c of (s.changes||[]).slice().sort((x,y)=>x.at-y.at))if(c.at>k&&!(c.lineup||[]).some(x=>x.id===id)){ end=c.at; break; }
  for(let j=k+1;j<end&&j<L.length;j++){ const r=L[j]; if(typeof r[1]==='number'&&r[0]%2!==bat)return true; } return false; }
const incStayed=(g,k,id,side)=>incLater(g,k,id)||incFielded(g,k,id,side);
/* bases before row k (the previous PA row of the same half, else empty) */
function incBasesBefore(L,k){ const h=L[k][0]; for(let j=k-1;j>=0;j--){ const r=L[j]; if(r[0]!==h)break; if(typeof r[1]==='number'&&Array.isArray(r[5]))return r[5]; } return [0,0,0]; }

/* Presentation and rulings both read this list. Deterministic: the same game always gives the same incidents. */
function gameIncidents(day,home,away,g){
  if(!g||!g.pbp||incOff()||period()!=='season')return []; /* regular season only (rulings live there too) */
  if(g._inc&&g._inc.day===day)return g._inc.L;
  const out=[], L=g.pbp, hr={}, hbp={a:0,h:0}; let bench=null, arg=null, mgr=null;
  for(let k=0;k<L.length;k++){ const row=L[k]; if(typeof row[1]!=='number')continue;
    const half=row[0], bk=half%2?'h':'a', fk=bk==='h'?'a':'h', o=row[3], b=G.players[row[1]], p=G.players[row[2]]; if(!b||!p)continue;
    const seq=storedPitchSequence(row)||[], last=seq[seq.length-1], prev=hr[row[2]], afterHR=!!(prev&&prev.half===half&&k-prev.k<=2);
    if(o==='HR'){ hr[row[2]]={k,half}; continue; }
    const tid=g.S&&g.S[bk]?g.S[bk].tid:(bk==='h'?home:away), ftid=g.S&&g.S[fk]?g.S[fk].tid:(bk==='h'?away:home);
    let trig=null, pitch=seq.length?seq.length-1:0;
    if(o==='HBP'){ trig=afterHR?'retal':hbp[bk]>=1?'repeat':null; hbp[bk]++;
    }
    else if(afterHR&&k-prev.k===1&&seq.length){ const left=b.bt==='좌'||b.bt==='양'&&p.th!=='좌', q=seq[0]; if(q.res==='볼'&&(left?q.x>1.25:q.x<-.25)){ trig='brush'; pitch=0; } } /* first pitch to the next batter, far inside */
    else if(o==='DP'){ const r1=G.players[incBasesBefore(L,k)[0]]; if(r1&&typeof playStyleHas==='function'&&playStyleHas(r1,'slide'))trig='slide'; }
    if(trig&&!bench){ const runner=trig==='slide'?G.players[incBasesBefore(L,k)[0]]:null, a1=runner||b, fs=g.S&&g.S[fk], fld=runner&&fs?fs.order.find(x=>x.id!==p.id&&['2B','SS'].includes(fs.posOf[x.id])):null, a2=fld||p, hot=Math.max(incTemp(a1),incTemp(a2));
      if(incU('bc',day,home,away,k)<INC.bc[trig]*clamp(1+(hot-10)*.12,.5,2.2)){
        const occupied=new Set([...(g.S&&g.S.h.start||[]),...(g.S&&g.S.a.start||[])].map(x=>x.id).concat(g.S&&g.S.h.pitchers||[],g.S&&g.S.a.pitchers||[]));
        const participants=[home,away].flatMap(t=>actOf(t).filter(q=>!occupied.has(q.id)&&healthy(q)&&!isAway(q)).slice(0,3).map(q=>({id:q.id,name:q.name,team:t,th:q.th})));
        bench={kind:'bench',k,pitch,trig,reason:INC_WHY[trig],participants,bat:a1.id,pit:a2.id}; } }
    if(o==='K'&&last&&last.res==='루킹 삼진'&&!arg&&!mgr){ const edge=Math.min(last.x,1-last.x,last.y,1-last.y), off=INC.edge-edge; /* a called third strike on the edge of the zone (stored pitch location) */
      if(off>0){ const inn=Math.floor(half/2)+1, gone=!incStayed(g,k,b.id,bk)&&inn>=6, t=incTemp(b), pa=clamp(INC.arg*(1+(t-10)*.15)*(edge<INC.edge/2?1.6:1),.005,.3);
        if(gone&&incU('arg',day,home,away,k)<pa&&incU('argE',day,home,away,k)<INC.argEj)arg={kind:'eject',why:'arg',k,pitch:seq.length-1,id:b.id,name:b.name,tid,opp:ftid};
        else if(!arg){ const m=G.mgr&&G.mgr[tid]; if(m&&!m.interim&&incU('mgr',day,home,away,k)<INC.mgr*clamp(1+(incMgrTemp(tid)-10)*.15,.4,2.2)*(edge<INC.edge/2?1.5:1))mgr={kind:'eject',why:'mgr',k,pitch:seq.length-1,mid:m.id??null,name:m.name,tid,opp:ftid}; } } } }
  for(const x of [bench,arg,mgr])if(x)out.push(x);
  out.sort((x,y)=>x.k-y.k);
  try{ Object.defineProperty(g,'_inc',{value:{day,L:out},configurable:true,writable:true}); }catch(e){}
  return out;
}
const INC_WHY={retal:'홈런 직후 몸에 맞는 공',repeat:'같은 경기 두 번째 몸에 맞는 공',brush:'홈런 직후 몸쪽 깊은 공',slide:'병살 저지 거친 슬라이딩'};
function incEvText(day,h,a,g,x){
  if(x.kind==='bench'){ let ej=''; try{ const P=kbnBenchPlan(day,h,a,g,x); if(P&&P.lv>=1&&!incStayed(g,x.k,P.hot.id))ej=` · ${P.hot.name} 퇴장`; }catch(e){} return `벤치 클리어링: ${x.reason}${ej}`; }
  if(x.why==='arg')return `퇴장: ${x.name} · 루킹 삼진 판정에 항의`;
  if(x.why==='mgr')return `퇴장: ${x.name} 감독 · 스트라이크 판정에 항의`;
  return ''; }
/* playDay, after applyGame: the incidents go into the game's play-by-play (ev) at the half where they happened */
function incGameEv(day,h,a,g){ if(incOff()||!g||period()!=='season')return; const L=gameIncidents(day,h,a,g); if(!L.length)return;
  for(const x of L){ const t=incEvText(day,h,a,g,x); if(!t)continue; const half=g.pbp[x.k][0]; let i=g.ev.findIndex(e=>e.h>half); if(i<0)i=g.ev.length; g.ev.splice(i,0,{h:half,t,inc:x.kind}); } }
/* post-game rulings for ejections (95_kbo_news kbnGame); bench clearing keeps kbnBench */
function incRulings(day,h,a,g,L){ if(incOff())return; const A=ASSOC.s, vs=`${kbnTn(h)}-${kbnTn(a)}전`;
  for(const x of L){ if(x.kind!=='eject')continue; const inn=Math.floor(g.pbp[x.k][0]/2)+1;
    if(x.why==='mgr'){ const f=INC.mgrFine, t=`${kbnTn(x.tid)} ${x.name} 감독 퇴장`, b=`${vs} ${inn}회 스트라이크 판정에 항의하다 퇴장당했습니다. ${A}는 제재금 ${fineWon(f)}을(를) 부과했습니다.`;
      kbnAdd('inc',t,{tid:x.tid,b}); incLog({k:'mej',tid:x.tid,opp:x.opp,t,f}); if(x.tid===G.user)try{ note('징계',`${t}: ${b}`); }catch(e){} continue; }
    const p=G.players[x.id]; if(!p)continue;
    const f=INC.ejFine, t=`${kbnNm(p)}, 판정 항의로 퇴장`, b=`${vs} ${inn}회 루킹 삼진 판정에 항의하다 퇴장당했습니다. ${A}는 제재금 ${fineWon(f)}을(를) 부과했습니다.`;
    p.mor=clamp((p.mor??60)-2,0,100); kbnAdd('inc',t,{tid:x.tid,ref:p.id,b}); incLog({k:'ej',tid:x.tid,opp:x.opp,pid:p.id,t,f}); try{ story(p,`${G.year} 판정 항의 퇴장 · 제재금 ${fineWon(f)}`,''); }catch(e){} if(x.tid===G.user)try{ note('징계',`${p.name} 퇴장: ${b}`,p.id); }catch(e){} } }

/* ---------- rain halts: called games and suspended games ---------- */
function incHaltPlan(day,h,a){ if(incOff()||G.noRain||period()!=='season')return null; let p=0; try{ p=rainP(h,day); }catch(e){} if(!p)return null;
  if(incU('halt',G.year,day,h,a)>=p*INC.haltK)return null; return {inn:5+Math.floor(incU('haltI',G.year,day,h,a)*5)}; }
function suspDue(day){ return (G.suspG||[]).filter(x=>x.y===G.year&&x.to<=day); }
function suspPlace(h,a,day){ const c=G.cal, mine=d=>(G.suspG||[]).some(x=>x.to===d&&[x.h,x.a].some(t=>t===h||t===a));
  const ok=d=>d>day&&!rainBlocked(d)&&!rainHas(h,d)&&!rainHas(a,d)&&rainVenueFree(h,d)&&!mine(d);
  for(let d=day+1;d<=c.end;d++)if(ok(d))return d; let d=Math.max(day+1,c.end+1); while(!ok(d)&&d<c.end+60)d++; if(c.end0==null)c.end0=c.end; if(d>c.end)c.end=d; return d; }
/* charge the pitches thrown so far to that day: rest rules and fatigue see them; applyGame later charges only the rest (box pc0) */
/* review8 12-12 #2: a resume that failed (sim or record step) is tried the next day; like any other retried game (07_daily later) the season end
   moves with it, so the last regular-season day never closes the season with the game pending (it would be dropped at the next year's cleanup) */
/* game-qc 12-17 #3: the retry goes to the first later date where neither club has more than one other game (scheduled games incl. doubleheaders,
   retries queued today for tomorrow, other resumes), so no club plays three games in a day. No RNG. */
function suspDayLoad(t,d,day,SU){ const c=G.cal, has=(h,a)=>h===t||a===t; let n=(c.sched&&c.sched[d]||[]).filter(m=>has(m[0],m[1])).length;
  if(d===day+1)n+=(G.makeup||[]).filter(r=>r.y===G.year&&r.d===day&&has(r.h,r.a)).length;
  return n+(G.suspG||[]).filter(x=>x!==SU&&x.y===G.year&&x.to===d&&has(x.h,x.a)).length; }
function suspRetry(SU,day){ const c=G.cal; let d=day+1; if(c)while(d<day+120&&(rainBlocked(d)||(SU.h!=null&&!rainVenueFree(SU.h,d))||suspDayLoad(SU.h,d,day,SU)>1||suspDayLoad(SU.a,d,day,SU)>1))d++;
  SU.to=d; if(!c)return; if(c.end0==null)c.end0=c.end; if(d>c.end)c.end=d; }
function suspCharge(S,day){ for(const k of ['h','a'])for(const [id,x] of S[k].box){ const p=G.players[id]; if(!p||!p.isP||!S[k].pitchers.includes(id))continue; const add=(x.pc||0)-(x.pc0||0); if(add<=0)continue;
  const st=id===S[k].sp?.id&&!x.pc0; try{ pitchApp(p,day,add,st); p.fat=clamp((p.fat||0)+pitFatGain(p,add,st),0,100); }catch(e){} x.pc0=x.pc; } }
function suspPark(day,h,a,g,sourceDay=day){ const T=suspThaw(g.snap), pc0=new Map(); for(const k of ['h','a'])for(const [id,x] of T.S[k].box)pc0.set(id,x.pc0||0); suspCharge(T.S,day);
  try{ kpaGameLoad(day,{S:T.S},pc0); }catch(x){ console.error(x); } /* review10 12-12: the players' association workload check sees the pitches thrown before the stoppage on that day; the resume day counts only its own (pc0) */ const snap=suspFreeze(T); const to=suspPlace(h,a,day);
  const e={id:(G.suspSeq=(G.suspSeq||0)+1),y:G.year,d0:T.d0??day,day,h,a,to,...(sourceDay===day?{}:{sourceDay}),inn:g.inn,sc:[g.score.a,g.score.h],snap,hardMin:bxHardMin(G.year)}; (G.suspG=G.suspG||[]).push(e);
  const vs=`${tshort(a)}-${tshort(h)}`, t=`${vs} 서스펜디드 경기 선언`, b=`${dmd(day)} ${vs}전이 ${e.inn}회까지 ${e.sc[0]}:${e.sc[1]}로 맞선 채 비로 중단됐습니다. ${dmd(to)}(${WD[dobj(to).w]}) 같은 구장에서 ${e.inn+1}회 초부터 이어 갑니다. 타순·점수·투구 수는 중단 시점 그대로입니다.`;
  try{ wire('리그',t,{}); }catch(x){} kbnAdd('game',t,{tid:h,b}); incLog({k:'sg',tid:h,opp:a,t,to,inn:e.inn});
  if((h===G.user||a===G.user)&&!G.unemp)try{ note('일정',b); }catch(x){}
  return e; }
function incCalled(day,h,a,g){ if(!g||!g.halt||g.halt.k!=='called')return; const vs=`${tshort(a)}-${tshort(h)}`, t=`${vs}전 ${g.halt.inn}회 강우 콜드게임`;
  try{ wire('리그',`${t} (${g.score.a}:${g.score.h})`,{}); }catch(e){} incLog({k:'cg',tid:h,opp:a,t,inn:g.halt.inn,sc:[g.score.a,g.score.h]}); }
/* resumed side: players gone (traded, injured, suspended, released) since the stoppage are replaced from the bench, as a manager would.
   game-qc 12-17 #2: when the bench at the stoppage has nobody fit, the club's current active roster (players who have not appeared in this game)
   is used too; catcher slots first, and a departed player is never kept in the lineup while any position player is available. No RNG. */
function suspFix(s,day,at,half,active){ const here=p=>p&&!p.gone&&p.team===s.tid&&healthy(p)&&!isAway(p)&&(!active||active.has(p.id));
  s.bench=(s.bench||[]).filter(here); s.pen=(s.pen||[]).filter(here); if(s.spAll)s.spAll=s.spAll.filter(here); s.out=(s.out||[]).filter(Boolean);
  let roster=null; const extra=()=>{ if(!roster){ roster=[]; try{ roster=actOf(s.tid).filter(x=>here(x)&&!x.isP&&!s.bench.includes(x)&&!(s.box&&s.box.has(x.id))&&!s.out.includes(x)); }catch(e){} } return roster.filter(x=>!s.order.includes(x)); };
  const free=L=>L.filter(x=>!x.isP&&!s.order.includes(x)), cOK=L=>L.filter(isC).length>1;
  const pick=pos=>{ const B=free(s.bench), X=extra();
    if(pos==='C')return B.find(isC)||X.find(isC)||B[0]||X[0]||null;
    return B.find(x=>!isC(x)||cOK(B))||X.find(x=>!isC(x)||cOK(X))||B[0]||X[0]||null; }; /* the bench rule as before: a lone backup catcher stays on the bench while anyone else can play */
  const slots=[...s.order.keys()].filter(i=>!here(s.order[i])), posAt=i=>s.posOf[s.order[i]&&s.order[i].id]||'DH';
  for(const i of [...slots.filter(i=>posAt(i)==='C'),...slots.filter(i=>posAt(i)!=='C')]){ const p=s.order[i], pos=posAt(i);
    const q=pick(pos); if(!q)continue; const bi=s.bench.indexOf(q);
    if(p){ (s.outI=s.outI||{})[p.id]=i; s.out.push(p); } (s.subIn=s.subIn||{})[q.id]=i; s.order[i]=q; s.posOf[q.id]=pos; if(bi>=0)s.bench.splice(bi,1); s.box.set(q.id,bz());
    s.changes.push({at,half,lineup:s.order.map((x,o)=>({id:x.id,n:x.name,o,pos:s.posOf[x.id]}))}); }
  if(!active)suspDef(s); return s.order.every(here); }
function suspDef(s){ try{ s.defv=sideDefV(s); sideTraits(s); }catch(e){} }
/* snapshot: keeps shared references and cycles; players and clubs by id; Map/Set kept; only the stat-writer functions applyGame runs */
const suspFns=()=>[typeof sprAdd==='function'?sprAdd:null,typeof splAdd==='function'?splAdd:null,typeof playStyleGameStats==='function'?playStyleGameStats:null];
function suspFreeze(root){ const ids=new Map(), F=suspFns(); let n=0;
  const enc=v=>{ if(typeof v==='function'){ const i=F.indexOf(v); return i>=0?{$f:i}:null; } if(typeof v==='number'&&!Number.isFinite(v))return {$n:String(v)}; if(v===undefined)return {$u:1}; if(v==null||typeof v!=='object')return v;
    if(Number.isFinite(v.id)&&(G.players[v.id]===v||v.twV&&G.players[v.id]?.tw))return {$p:v.id}; if(Number.isFinite(v.id)&&G.teams&&G.teams[v.id]===v)return {$t:v.id};
    if(ids.has(v))return {$r:ids.get(v)}; const id=n++; ids.set(v,id);
    if(v instanceof Map)return {$i:id,$m:[...v].map(([k,x])=>[enc(k),enc(x)])}; if(v instanceof Set)return {$i:id,$s:[...v].map(enc)};
    if(Array.isArray(v))return {$i:id,$a:v.map(enc)}; const o={}; for(const k of Object.keys(v))o[k]=enc(v[k]); return {$i:id,$o:o}; };
  return {v:1,x:enc(root)}; }
function suspThaw(snap){ const R0=new Map(), F=suspFns(), GH=new Map();
  const ghost=id=>{ if(GH.has(id))return GH.get(id); const o=snap.gone&&snap.gone[id]; const g=o?JSON.parse(JSON.stringify(o)):null; GH.set(id,g); return g; }; /* review8 12-12 #1: a player removed since the stoppage */
  const dec=v=>{ if(v==null||typeof v!=='object')return v; if(Array.isArray(v))return v.map(dec);
    if('$p' in v)return G.players[v.$p]||ghost(v.$p); if('$t' in v)return G.teams[v.$t]; if('$r' in v)return R0.get(v.$r); if('$f' in v)return F[v.$f]||(()=>{}); if('$n' in v)return Number(v.$n); if('$u' in v)return undefined;
    if('$m' in v){ const m=new Map(); R0.set(v.$i,m); for(const [k,x] of v.$m)m.set(dec(k),dec(x)); return m; }
    if('$s' in v){ const s=new Set(); R0.set(v.$i,s); for(const x of v.$s)s.add(dec(x)); return s; }
    if('$a' in v){ const a=[]; R0.set(v.$i,a); for(const x of v.$a)a.push(dec(x)); return a; }
    if('$o' in v){ const o={}; R0.set(v.$i,o); for(const k of Object.keys(v.$o))o[k]=dec(v.$o[k]); return o; } return v; };
  const T=dec(JSON.parse(JSON.stringify(snap.x)));
  /* A two-way DH is a batting view of the current pitcher. Rebind the lineup and substitutions together.
     Older saves embedded a detached copy of that view, including the old team, fatigue and batting history. */
  for(const s of [T?.S?.h,T?.S?.a])if(s?.twB){
    const id=s.twB.id, p=G.players[id], dh=p?.tw?twView(p):ghost(id)||s.twB;
    s.twB=dh;
    for(const list of [s.order,s.out])if(list)for(let i=0;i<list.length;i++)if(list[i]?.id===id)list[i]=dh;
  }
  return T; }

/* review8 12-12 #1: a player who is removed from G.players (release, retirement, leaving abroad) while a suspended game he played in is pending.
   Before he is archived (dropP), his pre-stoppage line in that game is added to his season record for the club he played for (s.tid), and the
   box entry is marked (cred) so the resumed game does not count it again. A light copy (gone: team null, no history) is kept in the snapshot,
   so the resumed game finds him (suspFix moves him out, the current pitcher is replaced) instead of failing on a missing player. No RNG. */
const SUSP_GHOST_SKIP=new Set(['hist','story','tLog','feats','aw','psY','amY','tw','use','l10','gl','chem','obsBy','obsView','amObs','svc','opt']);
function suspGhostOf(p){ const o={}; for(const k of Object.keys(p)){ const v=p[k]; if(SUSP_GHOST_SKIP.has(k)||typeof v==='function'||Array.isArray(v)&&v.length>12)continue; o[k]=v; }
  const g=JSON.parse(JSON.stringify(o)); g.team=null; g.gone=1; return g; }
function suspCredit(p,s,x,y,T){
  const isP=!!p.isP&&s.pitchers.includes(p.id);
  if(!isP&&!((x.pa||0)>0||(x.r||0)>0))return;
  const h=lineFor(isP?p:twAs(s,p),y,s.tid,'1군');
  if(isP){
    /* game-qc 12-17 #5: the same fields as applyGame's pitcher line (runs allowed included, rx for a line begun before r was counted) */
    if(h.g&&h.r==null)h.rx=1;
    addTo(h,{g:1,gs:p.id===s.sp?.id?1:0,outs:x.outs||0,h:x.h||0,hr:x.hr||0,bb:x.bb||0,hbp:x.hbp||0,so:x.so||0,er:x.er||0,r:x.r||0,w:0,l:0,sv:0,hld:0,bf:x.bf||0,roe:x.roe||0,e:x.e||0});
    fdHist(h,s.fd&&s.fd.get(p.id),new Set(['P']),x.outs||0);
    for(const row of T.pbp||[])if(row[2]===p.id){
      const k=bxSacKey(row); if(k)h[k]=(h[k]||0)+1;
    }
  }else{
    addTo(h,Object.assign({g:1},x));
    const ps0=s.posOf[p.id]||p.pos;
    h.pp=h.pp||{}; h.pp[ps0]=(h.pp[ps0]||0)+(x.pa||0); h.pos=ppTop(h.pp)||ps0;
    let FP=null; try{ FP=gameFieldPositions(s); }catch(e){} fdHist(h,s.fd&&s.fd.get(p.id),FP&&FP.get(p.id)); /* game-qc 12-17 #5: fielding as applyGame */
    playStyleGameStats(T.S,T.pbp||[],p.id);
  }
  /* The player will no longer exist when bxFlush runs. Keep his contact
     data now, but leave the league grid and both pitch ledgers for resume. */
  const contact=s.bx?.get(p.id);
  if(contact)bxLine(h,contact);
}
function suspGone(p){ if(!p||!(G.suspG||[]).length)return 0; let n=0;
  for(const e of G.suspG){ if(e.y!==G.year||!e.snap||(e.snap.gone&&e.snap.gone[p.id]))continue; let T; try{ T=suspThaw(e.snap); }catch(x){ continue; } let hit=false;
    for(const k of ['h','a']){ const s=T.S&&T.S[k]; if(!s)continue; const inSide=(s.order||[]).includes(p)||(s.out||[]).includes(p)||(s.pitchers||[]).includes(p.id)||(s.box&&s.box.has(p.id)); if(!inSide)continue; hit=true;
      const x=s.box&&s.box.get(p.id); if(x&&!x.cred){ try{ suspCredit(p,s,x,e.y,T); }catch(err){ console.error(err); } x.cred=1; } }
    if(!hit)continue; const gone={...(e.snap.gone||{}),[p.id]:suspGhostOf(p)}; e.snap=suspFreeze(T); e.snap.gone=gone; n++; }
  return n; }
/* ---------- doping tests (rare, personality-driven, same rule for every club) ---------- */
function dopeRisk(p){ const s=incPers(p); let r=INC.dope.base*(s.pro<=6?2.6:s.pro<=9?1.3:s.pro>=14?.35:.8)*(s.amb>=14?1.4:1);
  if((p.age||0)>=31)r*=1.3; if(p.injOut>0||p.reInj)r*=1.3; try{ if(ovr(p)<45)r*=1.2; }catch(e){} return r; }
function dopePlan(day){ const K=incStore(); if(K.dp&&K.dp.y===G.year)return K.dp; const c=G.cal, e0=c.end0??c.end, L=[];
  for(const p of Object.values(G.players)){ if(p.team==null||p.ret||(typeof milServing==='function'&&milServing(p)))continue; if(incU('dope',G.year,p.id)>=dopeRisk(p))continue;
    const d=c.open+10+Math.floor(incU('doped',G.year,p.id)*Math.max(1,e0-c.open-20)); if(d>=day)L.push({pid:p.id,d}); }
  L.sort((x,y)=>x.d-y.d); K.dp={y:G.year,L}; return K.dp; }
const DOPE_FAN={tone:-4,w:2,fan:-8,press:-6.8};
function dopeHit(p,day){ const n=INC.dope.games, A=ASSOC.s, tid=p.team; p.susp=Math.max(p.susp||0,day)+gDays(n)+1; p.mor=clamp((p.mor??60)-15,0,100);
  try{ incidentCost(tid,INC.dope.club,{ho:`${A} 도핑 제재금`}); }catch(e){} /* 12-17: outside 운영비 (19_budget incidentCost) */
  const t=`${kbnNm(p)}, 금지약물 양성… ${n}경기 출장정지`, b=`${A} 도핑 검사에서 ${p.name}의 시료가 금지약물 양성으로 나왔습니다. 상벌위원회는 정규시즌 ${n}경기 출장정지와 제재금 ${fineWon(INC.dope.fine)}, ${tname(tid)}에 구단 제재금 ${fineWon(INC.dope.club)}을(를) 부과했습니다.`;
  kbnAdd('inc',t,{tid,ref:p.id,b,x:{dp:1,n}}); try{ wire('징계',t,{tid,ref:p.id}); }catch(e){} incLog({k:'dp',tid,pid:p.id,t,n,f:INC.dope.fine}); try{ story(p,`${G.year} 금지약물 양성 · ${n}경기 출장정지`,'inj'); }catch(e){}
  /* review8 12-12 #5: the owner's trust and fan opinion drop for the club that was caught, the user's or an AI club; only the news/mail go to the user */
  const T=team(tid), dt=T&&T.owner==='pr'?-2:-1; let tr=''; try{ trustUp(T,dt,'ev'); tr=` 구단주 신뢰가 ${dt<=-2?'크게 ':''}떨어졌습니다.`; }catch(e){}
  if(!(tid===G.user&&!G.unemp)){ const P=prOf(tid); if(P){ P.fan=clamp((P.fan??55)+DOPE_FAN.fan,0,100); P.press=clamp((P.press??50)+DOPE_FAN.press,0,100); } } /* the same tone as the user's news (-4, fanW 2), outlet weight 1 */
  if(tid===G.user&&!G.unemp){
    try{ news('선수',`${p.name} 금지약물 양성, ${n}경기 출장정지`,`${b} 팬들의 실망이 큽니다.`,DOPE_FAN.tone,{ref:p.id,fanW:DOPE_FAN.w}); }catch(e){}
    try{ mail('운영팀',`도핑 양성: ${p.name}`,`${b}\n\n${p.name}은(는) ${dmd(p.susp)}부터 다시 뛸 수 있습니다. 엔트리와 라인업에서는 자동으로 빠집니다. 팬 여론이 나빠졌고,${tr||' 구단주도 보고를 받았습니다.'}`,{kind:'징계',cat:'squad',ref:p.id}); }catch(e){} }
  return t; }
function incDaily(day){ if(incOff())return; if((G.suspG||[]).some(x=>x.y<G.year))G.suspG=G.suspG.filter(x=>x.y>=G.year); if(period()!=='season'||!G.cal||day<G.cal.open)return; const P=dopePlan(day);
  for(const x of P.L){ if(x.d!==day||x.done)continue; x.done=1; const p=G.players[x.pid]; if(!p||p.team==null||p.ret)continue; dopeHit(p,day); } }
