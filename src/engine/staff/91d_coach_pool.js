/* ===== Living staff world, stage 1 (owner 12-07 "그 세계에 살게해"): one coach pool for pro clubs and HS schools =====
   People stay in baseball after their job ends instead of vanishing:
   - a pro coach who drops out of the coach market unhired (monthly churn, winter market refresh, 62~63 expiry) joins G.cpool;
   - an HS head coach who steps down before 64 joins G.cpool;
   - some undrafted players and short-career retirees train for 1–2 years, then start at a school.
   G.cpool feeds HS vacancies (schNewCoach: same rule for every school, the user's director school included through hsDirCands),
   and each winter a few of its better people go back to the pro coach market (G.cmarket, shared by AI clubs and the user).
   HS head coaches with a good name already go to the pro market (91_schools schToMarket); they now carry their history and ability.
   History: ch = [[y0,y1,kind,place,role]] (kind p=pro club tid+CROLE key, h=HS head coach, a=HS assistant, t=coach training).
   Nothing runs in world build or HS replay; no main R() draws (seeded selection / coachDepthMake only). */
const CP_MAX=40, CP_TR_MAX=40, CP_TR_P=.06, CP_IDLE=5, CP_AGE=64, CP_CH=6, CP_PRO_N=4, CP_SCH_N=16, CP_SCH_BACK=4, CP_DEV_PREF=24;
/* uniform hashed draw (u01 is normal-shaped): never touches the main RNG */
const cpU=(k,id)=>withRng(rngHash('cpool',k,String(id)),()=>R());
function cpOn(){ return !(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)&&!(typeof HSD_REPLAY!=='undefined'&&HSD_REPLAY>0)&&!!(typeof G!=='undefined'&&G&&G.teams); }
function cpList(){ return Array.isArray(G.cpool)?G.cpool:(G.cpool=[]); }
function cpTrList(){ return Array.isArray(G.cptr)?G.cptr:(G.cptr=[]); }
/* add a stint; the same place/role right after the last one extends it */
function cpChAdd(ch,e){ const L=Array.isArray(ch)?ch.map(x=>x.slice()):[]; const last=L[L.length-1];
  if(last&&last[2]===e[2]&&last[3]===e[3]&&(last[4]||null)===(e[4]||null)&&e[0]<=last[1]+1){ last[1]=Math.max(last[1],e[1]); if(e[5]!=null)last[5]=last[5]!=null?Math.min(last[5],e[5]):e[5]; } else L.push(e.slice());
  while(L.length>CP_CH)L.shift(); return L; }
function cpStintTxt(e){ const [y0,y1,k,pl,r]=e, yy=y0===y1?`${y0}`:`${y0}~${y1}`;
  if(k==='p')return `${typeof tshort==='function'&&team(pl)?tshort(pl):'프로'} ${CROLE[r]?(CROLE[r].g===1?'1군 ':'')+CROLE[r].l:'코치'} (${yy})`;
  if(k==='m')return `${typeof tshort==='function'&&team(pl)?tshort(pl):'프로'} 감독 (${yy})`; if(k==='u')return `${colStint(e)} (${yy})`; /* college head (91h) */ if(k==='v')return `${pl} 야구부 자문 (${yy})`;
  if(k==='h'||k==='a')return `${pl} ${k==='h'?'감독':'코치'}${k==='h'&&e[5]?` · 전국 최고 ${e[5]}위`:''} (${yy})`; /* e[5]: best national rank (91f) */
  return `${pl||'아마'} 출신 · 지도자 연수 (${yy})`; }
/* most recent first; cur: the job held now, if any */
function cpHistTxt(ch,cur){ const L=(Array.isArray(ch)?ch:[]).slice().reverse().map(cpStintTxt); if(cur)L.unshift(cur); return L; }
function cpCar(ch){ const L=(Array.isArray(ch)?ch:[]).slice().reverse().slice(0,2).map(e=>e[2]==='p'?`전 ${team(e[3])?tshort(e[3]):'프로'} ${CROLE[e[4]]?CROLE[e[4]].l:'코치'}`:e[2]==='m'?`전 ${team(e[3])?tshort(e[3]):'프로'} 감독`:e[2]==='v'?`${e[3]} 자문`:e[2]==='h'||e[2]==='u'?`전 ${e[3]} 감독`:e[2]==='a'?`전 ${e[3]} 코치`:`${e[3]||'아마'} 출신 지도자 연수`); return L.join(' · ')||'지도자'; }
const cpYrs=(ch,k)=>sum((Array.isArray(ch)?ch:[]).filter(e=>e[2]===k).map(e=>e[1]-e[0]+1));
/* HS coach development skill (35~85). Older coaches carry no dv: derive it from reputation and style, hashed (no RNG, no save change) */
function cpHsDv(c){ if(!c)return 50; if(Number.isFinite(c.dv))return c.dv; return Math.round(clamp(40+(c.rep||50)*.3+(c.sty==='육성형'?5:0)+(cpU('dv',c.id)-.5)*8,35,80)); }
/* ---------- into the pool ---------- */
function cpAllCoaches(){ return Object.values(G.coach||{}).flatMap(C=>Object.values(C||{})).concat(G.cmarket||[],G.coachX||[],Object.values(G.orgT||{}).flatMap(o=>o?.coachX||[]),Object.values(G.mgr||{}).flatMap(m=>m?.clan||[]),(G.mmarket||[]).flatMap(m=>m?.clan||[])).filter(Boolean); }
function cpSnap(){ return cpOn()&&G.coach?cpAllCoaches():null; }
/* coaches that were somewhere before and are nowhere now: keep the real ones in the pool */
function cpCatchGone(before){ if(!before||!cpOn())return 0; const now=new Set(cpAllCoaches().map(c=>c.id)), mg=new Set(Object.values(G.mgr||{}).concat(G.mmarket||[],G.exMgr||[]).filter(Boolean).flatMap(m=>[m.id,m.cid,m.inner&&m.inner.coach])); /* promoted to manager: not a lost coach */ let n=0;
  for(const c of before)if(!now.has(c.id)&&!mg.has(c.id)){ if(cpCatch(c))n++; else try{ almaAdvisor(c); }catch(e){} } return n; } /* 64+: part-time school advisor (91g) */
function cpCatch(c){ if(!c||c.ob||c.cmRet||!c.name||(c.age||0)>=CP_AGE||(!c.cpTrack&&(c.age||0)<28))return false; if(c.hs&&!c.schPro)return false; /* still the head coach of his school */
  if(!(c.from!=null||c.ch||c.cp||c.sgD!=null))return false; /* generated market filler never worked anywhere */
  const id=c.cp||c.id, P=cpList(); if(P.some(x=>x.id===id))return false;
  let ch=c.ch; if(c.from!=null&&team(c.from))ch=cpChAdd(ch,[Math.min(c.cs??c.fromY??G.year,c.fromY??G.year),c.fromY??G.year,'p',c.from,c.role]);
  P.push({id,nm:c.name,a:c.age,sk:c.sk||45,dv:c.dv||45,r:c.role,y:G.year,ch:ch||[],src:c.cpTrack&&!cpYrs(ch,'p')?'h':'p',...(c.cpTrack?{track:c.cpTrack,s:c.cpSchool,ar:c.cpArea,P:c.cpPitch}: {})}); cpTrim(); return true; }
/* HS head coach who stepped down (not retired, not a pro ex-player: those stay in G.ob) */
function cpFromHs(S,c){ if(!cpOn()||!S||!c||c.ob||c.user||(c.age||0)>=CP_AGE||(c.age||0)<28)return false; const id=c.cp||String(c.id).replace(/^h/,''), P=cpList(); if(P.some(x=>x.id===id))return false;
  P.push({id,nm:c.name,a:c.age,sk:Number.isFinite(c.sk)?c.sk:Math.round(clamp(38+(c.rep||50)*.3,35,75)),dv:cpHsDv(c),r:null,y:G.year,ch:cpChAdd(c.ch,[c.y0||G.year,G.year,'h',S.n,null,...(hwBest(S)!=null?[hwBest(S)]:[])]),src:'h',s:c.s||null,ar:c.ar||null,...(c.cpTrack?{track:c.cpTrack,P:c.cpPitch}: {})}); cpTrim(); return true; }
/* over the cap: keep the better people; a year of waiting counts like 3 points of ability */
function cpTrim(){ const P=cpList(); if(P.length<=CP_MAX)return; const v=x=>Math.max(x.sk,x.dv)-(G.year-x.y)*3; P.sort((a,b)=>v(b)-v(a)||(b.y-a.y)||(a.id<b.id?-1:1)); P.length=CP_MAX; }
/* Only players exiting the playing system enter here. Ordinary retired OBs keep their existing careers. */
function cpTrainee(p,retired=false,o=null){ /* o.force: the caller already decided (college senior split, 91h); o.s: home school */
  if(!cpOn()||!p||p.id==null||p.foreign||p.ovsRet||p.stfOf||p.fdPool||(G.fd&&!G.fd.done))return false;
  const id='t'+p.id, T=Array.isArray(G.cptr)?G.cptr:[];
  if(T.length>=CP_TR_MAX||T.some(x=>x.id===id))return false;
  const q={id:p.id,pers:p.pers}; initPers(q);
  const {pro,temp,amb}=q.pers, overall=p.r?ovr(p):NaN;
  const level=Number.isFinite(overall)?overall:45;
  const alma=retired&&hs5Live()&&G.schools?.[p.hs4School||p.school];
  const chance=retired ? .22+(alma?.n?hsLineTier(alma,hsPrestige(alma.n))*.025:0) : CP_TR_P;
  if(!o?.force&&cpU(retired?'cptrRet':'cptr',p.id)>=chance*clamp(1+(pro-10)*.06,.55,1.55))return false;
  const sk=Math.round(clamp(36+level*.28+(pro-10)*.65+(amb-10)*.3,35,75));
  const dv=Math.round(clamp(42+level*.26+(pro-10)*.8+(10-temp)*.6,35,78));
  const tid=p.team??p.relT??p.faFrom;
  G.cptr=T;
  T.push({id,nm:p.name,s:o?.s||alma?.n||p.school||null,ar:p.area||null,a:p.age||18,y:G.year,
    t:1+Math.floor(cpU('cptrT',id)*2),P:p.isP?1:0,sk,dv,
    track:{src:retired?'ret':'draft',from:retired&&team(tid)?tid:null}});
  return true;
}
const cpHasSchool=x=>cpYrs(x.ch,'a')+cpYrs(x.ch,'h')>0;
const cpMarketExtra=c=>!!(c?.cpx&&(c.cpTrack||c.hsWin)); /* hsWin: winning HS head coach listing (91f) */
const cpFarmRole=k=>CROLE[k]?.g===2&&CROLE[k].l.startsWith('2군');
const cpFarmDone=x=>x?.farm!=null&&(G.year>x.farm||(G.year===x.farm&&dobj(G.day).m>=11));
function cpFirstWhy(c,k){
  return cpOn()&&c?.cpTrack&&CROLE[k]?.g===1&&!cpFarmDone(c.cpTrack)?'2군에서 한 시즌을 마친 뒤 1군 보직을 맡을 수 있습니다.':'';
}
function cpProHistory(c,action,tid){
  if(!cpOn()||!c?.cpTrack||!CROLE[c.role])return;
  const joined=action==='영입'||action==='보조 코치 영입'||action==='보직 이동'||action==='보직 승격';
  const left=['계약 종료','계약 만료','이적','은퇴','보조 코치 계약 종료'].includes(action);
  const start=c.cs??G.year;
  if(joined){
    const move=action.startsWith('보직');
    const y=move?G.year:start;
    const last=c.ch?.[c.ch.length-1];
    if(move&&last?.[2]==='p'&&last[3]===tid)c.ch=cpChAdd(c.ch,[last[0],y,'p',tid,last[4]]);
    if(move&&!cpFarmRole(c.role)&&!cpFarmDone(c.cpTrack))c.cpTrack={...c.cpTrack,farm:null};
    if(cpFarmRole(c.role)&&!c.ax&&c.cpTrack.farm==null)c.cpTrack={...c.cpTrack,farm:y};
    c.ch=cpChAdd(c.ch,[y,y,'p',tid,c.role]);
  }else if(left){
    const last=c.ch?.[c.ch.length-1];
    if(last?.[2]==='p'&&last[3]===tid&&last[4]===c.role)c.ch=cpChAdd(c.ch,[last[0],G.year,'p',tid,c.role]);
    if(!cpFarmDone(c.cpTrack))c.cpTrack={...c.cpTrack,farm:null};
  }
}
/* ---------- out of the pool: HS ---------- */
function cpTie(x,S){ const alma=x.s===S.n||(x.ch||[]).some(e=>e[2]!=='p'&&e[3]===S.n); const area=x.ar===S.area||(x.ch||[]).some(e=>e[2]==='h'&&G.schools&&G.schools[e[3]]&&G.schools[e[3]].area===S.area); return alma?3:area?1:0; }
/* Count appointments, never candidate-list previews; head and assistant posts share the annual return budget. */
function cpSchoolBackN(){ const ids=new Set();
  for(const S of Object.values(G.schools||{})){
    const c=S.coach, a=S.cpAssist;
    if(c?.cp&&c.y0===G.year&&c.ch?.at(-1)?.[2]==='p')ids.add(c.cp);
    if(a?.src==='p'&&a.y===G.year+1)ids.add(a.id);
    for(const [id,y] of Object.entries(S.hso?.comeback||{}))if(y===G.year)ids.add(id);
  }
  return ids.size;
}
function cpCands(S,need){ const back=cpSchoolBackN(), busy=new Set(Object.values(G.schools||{}).map(s=>s.coach&&s.coach.cp).filter(Boolean));
  return cpList().filter(x=>x.a>=30&&x.a<CP_AGE&&(x.src!=='p'||back<CP_SCH_BACK)&&(!x.track||cpFarmDone(x.track))&&!busy.has(x.id)&&cpTie(x,S)>=(need||0)).map(x=>({x,v:cpTie(x,S)+x.dv/25+cpU('cppick',x.id+':'+S.n+':'+G.year)*1.5})).sort((a,b)=>b.v-a.v||(a.x.id<b.x.id?-1:1)).map(o=>o.x); }
function cpHsCoach(x,S){ const pro=cpYrs(x.ch,'p')+cpYrs(x.ch,'m'), hs=cpYrs(x.ch,'h'), last=(x.ch||[]).filter(e=>e[2]==='p'||e[2]==='m').pop();
  const rep=Math.round(clamp(34+x.dv*.3+x.sk*.1+Math.min(12,pro*1.5)+Math.min(8,hs)+(cpU('cprep',x.id)-.5)*6,28,88));
  return {id:'h'+x.id,name:x.nm,age:x.a,sty:HS_STY[Math.floor(cpU('cpsty',x.id)*4)],rep,dv:x.dv,sk:x.sk,ob:null,from:last?last[3]:null,car:cpCar(x.ch),alma:cpTie(x,S)===3,y0:G.year,cp:x.id,ch:x.ch||[],s:x.s||null,ar:x.ar||null,...(x.track?{cpTrack:x.track,cpPitch:x.P}: {})}; }
function cpTake(id){ const P=cpList(), i=P.findIndex(x=>x.id===id); if(i<0)return null; return P.splice(i,1)[0]; }
/* one eligibility + priority rule for AI schools (schNewCoach -> cpHsSwap) and the user's HS director (hsDirCands), per candidate c:
   a tied ex-player (alma mater or same area) keeps the slot; an untied ex-player gives way only to a pool person with a school tie;
   generated filler gives way to any pool person. Priority: cpCands order. used: pool ids already placed in the same list */
function cpAltFor(S,c,used){ if(!S||!c)return null; let need=0;
  if(c.ob){ const ob=(G.ob||[]).find(o=>o.id===c.ob); if(c.alma||(ob&&ob.area===S.area))return null; need=1; }
  return cpCands(S,need).find(x=>!used||!used.has(x.id))||null; }
/* schNewCoach result -> pool person (cpAltFor). The original pick stays as the school's shadow (c.sh: age, rep, ex-player id):
   schYear makes the old main draws on the shadow, so later winters draw exactly as before (91_schools). A swapped-out ex-player
   stays unavailable (alt hsx) while the shadow lasts, as he would be coaching there in the old world. */
function cpHsSwap(S,c){ if(!cpOn()||!S||!c)return c; const x=cpAltFor(S,c); if(!x)return c;
  const ob=c.ob?(G.ob||[]).find(o=>o.id===c.ob):null;
  if(ob){ ob.alt={k:'hsx',t:'휴식 중'}; const l=ob.log||[]; if(l.length&&l[l.length-1].y===G.year&&l[l.length-1].t===`${S.n} 감독 부임`)l.pop(); }
  cpTake(x.id); const n=cpHsCoach(x,S); n.sh={age:c.age,rep:c.rep,ob:c.ob||null}; if((x.src==='p'||x.src==='m')&&n.from!=null&&team(n.from))try{ wire('아마',`전 ${tshort(n.from)} ${x.src==='m'?'감독':'코치'} ${n.name}, ${n.alma?'모교 ':''}${S.n} 감독 부임`,{tid:n.from}); }catch(e){} return n; }
/* HS director (13c hsDirCands): the same per-candidate rule as AI schools (cpAltFor) */
function cpDirSwap(S,L){ if(!cpOn()||!S)return L; const used=new Set(); return L.map(c=>{ const x=cpAltFor(S,c,used); if(!x)return c; used.add(x.id); return cpHsCoach(x,S); }); }
/* pool-origin head coach (c.sh) past 65: steps down on his own, without main draws (caller wraps a hashed seed). The successor is a pool
   person or generated filler (never an ex-player, whose availability the old world's draws read) and keeps the shadow. */
function cpHsRetire(S,c){ const sh=c.sh, x=cpCands(S,0).find(y=>y.id!==c.cp); let n; if(x){ cpTake(x.id); n=cpHsCoach(x,S); } else n=schGenCoach(S);
  n.sh=sh; schSetCoach(S,n); try{ cpFromHs(S,c); }catch(e){} try{ wire('아마',`${S.n} ${c.name} 감독 물러남 · 후임 ${n.name}`); }catch(e){} return n; }
/* ---------- out of the pool: pro ---------- */
function cpToMarket(x){ const used=coachDepthIds();
  const k=x.track?(cpFarmDone(x.track)&&Math.max(x.sk,x.dv)>=66
    ?(x.P?'pc':'bc'):(x.P?['fp','fp','fc','fn'][Math.floor(cpU('cprole',x.id)*4)]:['fb','fd','fc','fr','fn'][Math.floor(cpU('cprole',x.id)*5)])):x.r&&CROLE[x.r]?(CROLE[x.r].g===2?x.r:['fm','fp','fb','fd','rs','rb'][Math.floor(cpU('cprole',x.id)*6)]):(x.P?'fp':['fb','fd','rb'][Math.floor(cpU('cprole',x.id)*3)]);
  const c=coachDepthMake(k,'cpool:'+x.id,used,false); if(/^c/.test(x.id)&&!used.has(x.id))c.id=x.id; c.name=x.nm; c.age=x.a;
  for(const d of CDOM[k])c.ab[d]=clamp(Math.round(x.sk+(cpU('cpab'+d,x.id)-.5)*6),25,85); c.ab.ana=clamp(x.sk,25,85); c.ab.yng=clamp(2*x.dv-avg(CDOM[k].map(d=>c.ab[d])),25,88); coachSync(c);
  c.sal=round5(clamp(50+(Math.max(c.sk,c.dv)-50)*4,40,200)); c.yrs=0; c.clan=null; c.cp=x.id; c.ch=x.ch||[]; c.cpx=1; c.car=`${cpCar(x.ch)} · 프로 ${x.src==='p'?'복귀':'진출'} 도전`;
  if(x.track){ c.cpTrack=x.track; c.cpSchool=x.s; c.cpArea=x.ar; c.cpPitch=x.P; c.cpListed=G.year; }
  delete c.star; (G.cmarket=G.cmarket||[]).push(c); return c; }
/* One school appointment at a time. Official season results travel with the completed appointment. */
function cpSchoolFinish(P){
  const schools=Object.values(G.schools||{}).filter(s=>s.coach);
  for(const S of schools){
    const x=S.cpAssist;
    if(!x||x.y>G.year)continue;
    delete S.cpAssist;
    x.y=G.year; x.src='h'; x.ch=cpChAdd(x.ch,[G.year,G.year,'a',S.n,null]);
    const rank=G.hs5?.years[G.year]?.rank||[];
    const i=rank.findIndex(row=>row[0]===S.n);
    /* A completed school year develops teaching skills, not player ability. */
    if(x.track){
      x.sk=Math.max(x.sk,Math.min(76,x.sk+8)); x.dv=Math.max(x.dv,Math.min(78,x.dv+6));
      x.track={...x.track,qual:i>=0&&i<Math.ceil(rank.length/3)?G.year:null};
    }
    P.push(x);
  }
}
function cpSchoolYear(P){
  const schools=Object.values(G.schools||{}).filter(s=>s.coach);
  const placed=cpSchoolBackN();
  const returning=P.filter(x=>x.src==='p'&&x.a<CP_AGE).sort((a,b)=>b.dv-a.dv||a.id.localeCompare(b.id)).slice(0,Math.max(0,CP_SCH_BACK-placed));
  const C=returning.concat(P.filter(x=>x.track&&x.src!=='p'&&x.a<CP_AGE&&x.track.qual==null));
  C.sort((a,b)=>Number(b.src==='p')-Number(a.src==='p')||Number(cpHasSchool(a))-Number(cpHasSchool(b))||b.dv-a.dv||a.id.localeCompare(b.id));
  for(const x of C.slice(0,Math.max(0,CP_SCH_N-schools.filter(s=>s.cpAssist).length))){
    const S=schools.filter(s=>!s.cpAssist).sort((a,b)=>cpTie(x,b)-cpTie(x,a)||
      cpU('cpSchool',x.id+':'+b.n+':'+G.year)-cpU('cpSchool',x.id+':'+a.n+':'+G.year))[0];
    if(!S)break;
    cpTake(x.id); S.cpAssist={...x,y:G.year+1};
  }
}
/* These listings have their own recruiting pass so the legacy pass keeps its main draws. */
function cpRecruit(off){
  if(!cpOn())return [];
  const moved=[], month=G.year*100+dobj(G.day).m;
  for(const c of (G.cmarket||[]).filter(cpMarketExtra)){
    const top=G.cmTaken?.m===month?G.cmTaken.top:0;
    if(top>=2&&cmVal(c)>=128)continue;
    const eligible=G.teams.filter(t=>t.id!==ME()).map(t=>cmChallenge(t.id,c,off)).filter(Boolean);
    if(!eligible.length)continue;
    const race=cmBidRace(c,eligible.map(r=>r.tid),cmChallengeRoles(eligible)),tid=race.win;
    if(tid==null)continue;
    const msg=withRng(rngHash('cp-recruit',c.id,month,tid),()=>cmTakeWinner(c,race.winner));
    moved.push(msg);
  }
  return moved;
}
/* Publish completed school seasons before clubs refill their winter vacancies. */
function cpPrepareYear(){
  if(!cpOn()||!G.coach)return 0;
  const P=cpList();
  /* One completed futures season grows the same coach for every club. Idempotent even if winter is retried. */
  for(const C of Object.values(G.coach))for(const c of Object.values(C||{})){
    if(!c?.cpTrack||!cpFarmRole(c.role)||!cpFarmDone(c.cpTrack)||c.cpGrowY===G.year)continue;
    c.cpGrowY=G.year;
    c.ab={...cAb(c)};
    for(const d of CDOM[c.role])c.ab[d]=Math.max(c.ab[d],Math.min(76,c.ab[d]+6));
    c.ab.yng=Math.max(c.ab.yng,Math.min(78,c.ab.yng+4)); coachSync(c);
  }
  cpSchoolFinish(P);
  const qualified=P.filter(x=>x.track?.qual!=null&&x.a<=58&&(x.src!=='p'||x.y<G.year))
    .sort((a,b)=>b.track.qual-a.track.qual||b.dv-a.dv||a.id.localeCompare(b.id)).slice(0,CP_PRO_N);
  for(const x of qualified){ cpToMarket(x); cpTake(x.id); }
  return qualified.length;
}
/* ---------- winter ---------- */
function cpYear(prepared){
  if(!cpOn()||!G.coach)return null;
  const out={pro:prepared??cpPrepareYear(),tr:0,gone:0}, P=cpList(), T=cpTrList();
  for(const x of P)x.a++;
  try{ out.alma=almaYear(); }catch(e){ console.error(e); } /* fired managers -> pool/advisor, new players' home school (91g) */
  /* Legacy trainees finish under the rules saved at entry. */
  for(const x of [...T]){ if(G.year-x.y<x.t)continue; T.splice(T.indexOf(x),1); x.a+=G.year-x.y; if(!x.track&&cpU('cptrOk',x.id)>=.7)continue;
    const sk=x.track?Math.max(58,x.sk||0):x.sk??Math.round(36+cpU('cptrSk',x.id)*20), dv=x.track?Math.max(64,x.dv||0):x.dv??Math.round(40+cpU('cptrDv',x.id)*22);
    const from=x.s||(x.track?.from!=null&&team(x.track.from)?tshort(x.track.from):null);
    P.push({id:x.id,nm:x.nm,a:x.a,sk,dv,r:null,y:G.year,ch:[[x.y+1,G.year,'t',from,null]],src:'t',s:x.s,ar:x.ar,P:x.P,...(x.track?{track:x.track}: {})}); out.tr++; }
  try{ out.col=colYear(); }catch(e){ console.error(e); } /* college programs: results, coach changes into/out of the pool (91h) */
  cpSchoolYear(P);
  /* idle a while: the better ones try the pro market again (same market every club hires from) */
  const back=P.filter(x=>!x.track&&x.src!=='m'&&x.y<G.year&&x.a<=58&&Math.max(x.sk,x.dv)>=54&&cpU('cpback',x.id+':'+G.year)<.35).sort((a,b)=>(b.sk+b.dv)-(a.sk+a.dv)||(a.id<b.id?-1:1)).slice(0,2);
  for(const x of back){ cpTake(x.id); try{ cpToMarket(x); out.pro++; }catch(e){ console.error(e); } }
  const keep=x=>x.a<CP_AGE&&G.year-x.y<=CP_IDLE; out.gone=P.filter(x=>!keep(x)).length; G.cpool=P.filter(keep); cpTrim();
  try{ out.hw=hwYear(); }catch(e){ console.error(e); } /* winning HS head coaches to the pro market (91f) */
  return out; }
/* old saves: pool lists hold valid, unique, unemployed people (idempotent, RNG-free; absent lists stay absent) */
function cpMigrate(){ if(!G)return 0; let n=0; const seen=new Set();
  if(Array.isArray(G.cpool)){ const busy=new Set(Object.values(G.schools||{}).flatMap(s=>[s.coach?.cp,s.cpAssist?.id,...(s.hso?.a||[]).map(c=>c.cp?.id)]).filter(Boolean)); const ids=new Set(cpAllCoaches().map(c=>c.cp||c.id));
    const L=G.cpool.filter(x=>x&&x.id&&x.nm&&Number.isFinite(x.a)&&!seen.has(x.id)&&(seen.add(x.id),true)&&!busy.has(x.id)&&!ids.has(x.id)); n+=G.cpool.length-L.length; G.cpool=L;
    for(const x of L){ if(!Array.isArray(x.ch)){ x.ch=[]; n++; } if(!Number.isFinite(x.sk)){ x.sk=45; n++; } if(!Number.isFinite(x.dv)){ x.dv=45; n++; } } }
  else if(G.cpool!=null){ delete G.cpool; n++; }
  if(G.cptr!=null&&!Array.isArray(G.cptr)){ delete G.cptr; n++; }
  return n; }
/* pool summary (tests, sim reports) */
function cpStats(){ const S=Object.values(G.schools||{}); return {pool:cpList().length,tr:cpTrList().length,hsPool:S.filter(s=>s.coach&&s.coach.cp).length,hsOb:S.filter(s=>s.coach&&s.coach.ob).length,proBack:cpAllCoaches().filter(c=>c.cp).length}; }
/* HS head coach listed on the pro market (91_schools schToMarket): carry history; a pool person keeps his own ability (no RNG) */
function cpHsToPro(x,c,S){ if(!cpOn()||!x||!c)return; x.ch=cpChAdd(c.ch,[c.y0||G.year,G.year,'h',S.n,null,...(hwBest(S)!=null?[hwBest(S)]:[])]); if(c.cp)x.cp=c.cp;
  if(c.cpTrack){ x.cpTrack=c.cpTrack; x.cpSchool=c.s; x.cpArea=c.ar; x.cpPitch=c.cpPitch; }
  if(Number.isFinite(c.sk)&&Number.isFinite(c.dv)){ for(const d of CDOM[x.role])x.ab[d]=clamp(Math.round(c.sk+(cpU('cpab'+d,x.id)-.5)*6),25,85); x.ab.yng=clamp(c.dv,25,88); coachSync(x); x.sal=round5(clamp(60+(Math.max(x.sk,x.dv)-50)*4,45,200)); }
  if(c.ch&&c.ch.length)x.car=`${S.n} 감독 ${G.year-(c.y0||G.year)+1}년 · ${cpCar(c.ch)}`; }
