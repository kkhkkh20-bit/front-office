/* ===== 12-19 unified ids, stage c2: club periods (cafe 1168, docs/claude/UNIFIED-ID-PLAN.md section 3) =====
   One reader for "what was this club in season y": name, city, parent company, league, home stadium, logo, record id.
   Every source already keeps its own history, so this file stores NOTHING and old saves need no migration:
     name / city   G.tnames[tid] (87_club_identity clubRebrand; only closed entries are past names, as tshort(id,y))
     parent        G.ownership.clubs[tid].history rows whose from/to parent differ (08_season_events ownershipRecord), else G.rescues
     league        G.lg2 (89b): one league before G.lg2.from, then G.lg2.L[tid]
     stadium       t.stad.names [{until,n}] (37_stadium stadNameAt)
     logo / record G.ownership.clubs[tid].successors [{fromYear,oldLogo,clubId}] (19h_club_resolution): the predecessor's archived logo
   A missing source reads as today's value. Readers never write (no stadOf(): it creates t.stad).
   clubEraAt(tid,y)  -> the club in season y.
   clubEras(tid)     -> its periods oldest first: {y0,y1,d0,ev,evs,why,from,...clubEraAt fields}. ev: found, rename, move, sale, succ,
                        league, stad, merge, fold. y0 null = since before the game's records.
   clubLogoAt(tid,y) -> {old:true,logo,src,clubId} for a season of a predecessor club, else {old:false,clubId} (draw today's badge).
   Places for what the game does not do yet (no rule creates them; the readers already understand them):
     t.fold={y,d,why,into}  the club stopped after season y (the club object and its number stay; into = tid it merged into),
     G.tnames[tid][i].from=[tid,...]  the clubs a merged period came from. */
const CERA_EV=['fold','merge','succ','move','rename','sale','league','stad','found'];
const ceraTeam=tid=>(typeof G!=='undefined'&&G&&Array.isArray(G.teams)&&G.teams[tid])||null;
function ceraNames(tid){ const L=G.tnames&&G.tnames[tid]; return Array.isArray(L)?L:[]; }
/* parent changes, oldest first: {y0 (first season under the new parent), d, from, to} */
function ceraParents(tid){
  const s=G.ownership&&G.ownership.clubs&&G.ownership.clubs[tid], out=[];
  for(const h of (s&&Array.isArray(s.history)?s.history:[])){ const a=h&&h.from&&h.from.parent, b=h&&h.to&&h.to.parent; if(a&&b&&a!==b&&Number.isInteger(h.y))out.push({y0:Number.isInteger(h.to.effectiveYear)?Math.max(h.y,h.to.effectiveYear):h.y,d:Number.isFinite(h.d)?h.d:null,from:a,to:b}); }
  if(!out.length)for(const r of G.rescues||[])if(r&&r.tid===tid&&r.parentFrom&&r.parentTo&&r.parentFrom!==r.parentTo&&Number.isInteger(r.y))out.push({y0:r.y,d:Number.isFinite(r.d)?r.d:null,from:r.parentFrom,to:r.parentTo});
  return out.sort((a,b)=>a.y0-b.y0||(a.d??0)-(b.d??0));
}
function ceraParentAt(tid,y){ const s=G.ownership&&G.ownership.clubs&&G.ownership.clubs[tid]; let v=(s&&s.parent&&s.parent.name)||null; const L=ceraParents(tid); for(let i=L.length-1;i>=0;i--)if(L[i].y0>y)v=L[i].from; return v; }
/* league of season y: {L:1, sub: 0|1|null (two-league side), name} */
function ceraLeagueAt(tid,y){ const S=G.lg2; if(!S||!S.on||!S.L||(Number.isInteger(S.from)&&y<S.from))return {L:1,sub:null,name:null}; const v=S.L[tid]; return v===0||v===1?{L:1,sub:v,name:lg2Name(v)}:{L:1,sub:null,name:null}; }
function ceraStadAt(tid,y){ const t=ceraTeam(tid); if(!t)return null; if(!t.stad)return (typeof STAD_NM!=='undefined'&&STAD_NM[tid])||`${ceraNameAt(tid,y).city} 야구장`; return stadNameAt(tid,dnum(y,7,1)); }
/* the name entry of season y: a closed G.tnames period, else the club as it is now */
function ceraNameAt(tid,y){ const t=ceraTeam(tid), L=ceraNames(tid); let x=null; for(const e of L)if(e.y0<=y)x=e; const past=x&&x.y1!=null&&x.y1>=y?x:null, s=past||t||{};
  return {city:s.city||null,nick:s.nick||null,disp:s.disp||null,abbr:s.abbr||null,past:!!past}; }
function clubLogoAt(tid,y){ const S=G.ownership&&G.ownership.clubs&&G.ownership.clubs[tid]&&G.ownership.clubs[tid].successors, clubId=typeof finClubId==='function'?finClubId(tid,y):'club:'+tid;
  if(Array.isArray(S)){ const nx=S.filter(e=>e&&Number.isInteger(e.fromYear)&&e.fromYear>y).sort((a,b)=>a.fromYear-b.fromYear)[0]; if(nx)return {old:true,logo:nx.oldLogo||null,src:nx.oldLogo&&typeof finOldLogoSrc==='function'?finOldLogoSrc(nx):'',clubId}; }
  return {old:false,logo:null,src:'',clubId}; }
function clubEraAt(tid,y){ const t=ceraTeam(tid); if(!t)return null; y=y??G.year; const n=ceraNameAt(tid,y), lg=ceraLeagueAt(tid,y), f=t.fold&&Number.isInteger(t.fold.y)?t.fold:null;
  return {tid,y,name:tshort(tid,y),city:n.city,nick:n.nick,disp:n.disp,abbr:n.abbr,parent:ceraParentAt(tid,y),lg:lg.L,lgSub:lg.sub,lgName:lg.name,stad:ceraStadAt(tid,y),logo:clubLogoAt(tid,y),clubId:typeof finClubId==='function'?finClubId(tid,y):'club:'+tid,
    active:!(f&&y>f.y)&&!(t.born!=null&&y<t.born)}; }
function clubEras(tid){ const t=ceraTeam(tid); if(!t)return [];
  const N=ceraNames(tid), S=(G.ownership&&G.ownership.clubs&&G.ownership.clubs[tid]&&G.ownership.clubs[tid].successors)||[], B=[];
  const y00=Number.isInteger(t.born)?t.born:(N.length&&Number.isFinite(N[0].y0)?N[0].y0:null);
  B.push({y0:y00,d0:null,ev:'found',why:''});
  for(let i=1;i<N.length;i++){ const a=N[i-1], b=N[i]; if(!Number.isFinite(b.y0))continue;
    const ev=Array.isArray(b.from)&&b.from.length?'merge':S.some(e=>e&&e.fromYear===b.y0)?'succ':a.city!==b.city?'move':'rename';
    B.push({y0:b.y0,d0:Number.isFinite(b.d0)?b.d0:null,ev,why:b.why||'',...(Array.isArray(b.from)?{from:b.from.slice()}:{})}); }
  for(const p of ceraParents(tid))B.push({y0:p.y0,d0:p.d,ev:'sale',why:p.from+' → '+p.to});
  const L2=G.lg2; if(L2&&L2.on&&Number.isInteger(L2.from)&&(y00==null||y00<L2.from)&&(L2.L[tid]===0||L2.L[tid]===1))B.push({y0:L2.from,d0:null,ev:'league',why:lg2Name(L2.L[tid])});
  for(const x of (t.stad&&Array.isArray(t.stad.names)?t.stad.names:[]))if(x&&Number.isFinite(x.until)){ const uy=dobj(x.until).y; B.push({y0:x.until<=dnum(uy,7,1)?uy:uy+1,d0:x.until,ev:'stad',why:x.n||''}); } /* the season whose mid-year (ceraStadAt) already has the new name */
  if(t.fold&&Number.isInteger(t.fold.y))B.push({y0:t.fold.y+1,d0:Number.isFinite(t.fold.d)?t.fold.d:null,ev:'fold',why:t.fold.why||'',...(t.fold.into!=null?{into:t.fold.into}:{})});
  const key=b=>b.y0==null?-Infinity:b.y0;
  B.sort((a,b)=>key(a)-key(b)||(a.d0??-1)-(b.d0??-1)||CERA_EV.indexOf(a.ev)-CERA_EV.indexOf(b.ev));
  const out=[]; for(const b of B){ const last=out[out.length-1];
    if(last&&key(last)===key(b)){ if(b.ev!=='found'&&!last.evs.includes(b.ev))last.evs.push(b.ev); if(CERA_EV.indexOf(b.ev)<CERA_EV.indexOf(last.ev)){ last.ev=b.ev; last.why=b.why; } if(b.from)last.from=b.from; if(b.into!=null)last.into=b.into; if(last.d0==null)last.d0=b.d0; continue; }
    out.push({y0:b.y0,y1:null,d0:b.d0,ev:b.ev,evs:[b.ev],why:b.why,...(b.from?{from:b.from}:{}),...(b.into!=null?{into:b.into}:{})}); }
  const cur=typeof sponSeason==='function'?sponSeason():G.year;
  return out.map((p,i)=>{ const nx=out[i+1]; p.y1=nx?nx.y0-1:null; const y=p.y0!=null?p.y0:(nx?nx.y0-1:cur), e=clubEraAt(tid,y);
    return {...p,name:e.name,city:e.city,nick:e.nick,parent:e.parent,lg:e.lg,lgSub:e.lgSub,lgName:e.lgName,stad:e.stad,logo:e.logo,clubId:e.clubId,active:p.ev!=='fold'}; }); }
