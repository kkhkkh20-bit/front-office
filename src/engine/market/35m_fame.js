/* All public prestige and player / GM scores are integer points. Keep the
   existing save unit for G.rep (one tenth per point). This round-trips
   949 as 94.9 and leaves old saves and probability inputs unchanged. */
const FAME_MAX=1000;
const fameScore=value=>clamp(Math.round(value*10),0,FAME_MAX);
const gmHomeFame=(initial=500)=>fameScore(G.rep??initial/10);
function gmFame(initial=500){
  const j=ovgmJob(),s=G.ovgm?.service;
  return (j&&s?.who===j.who?s.local?.[j.lg]:null)??gmHomeFame(initial);
}
function gmFameSet(points){
  const next=clamp(Math.round(points),0,FAME_MAX);
  const j=ovgmJob();
  if(j){
    const s=ovcExperience(j.who);
    s.local[j.lg]=next;G.ovgm.service=s;
  }else G.rep=next/10;
  return next;
}
const gmFameAdd=(points,initial)=>gmFameSet(gmFame(initial)+points);

/* ===== Reputation engine (명성, owner 12-02) =====
   "Every club has prestige, every high-school team has prestige, every player has personal fame. A very famous player (an aging
   big-league legend) rarely comes to our league; such players are very hard to sign as imports."
   - League prestige (FAME.lgp, 0-1000): big league 1000 > Japan 740 > our league 600 > AAA 420 > Taiwan 340 > Mexico 300 > ... (internal keys only;
     the screen uses lgName). Club prestige of our league stays clubPrestige (51_staff_league); overseas clubs get ovClubFame (league tier + success).
   - Player fame (fameOf, 0-1000) from PUBLIC career only: each season line adds (league prestige)^1.3 x (playing time + performance),
     older seasons fade (FAME.dec per year), plus big-league games beyond the kept lines (e.m / mlbG), franchise-star flag, awards, legend status.
     A compact tally preserves scores when detail expires. Only the initial unrecorded years are estimated (FAME.pre).
     raw -> 1000*(1-exp(-raw/K)). Same formula for every person and club; pure (no RNG, no save writes), memoized per object and day.
   - Cross-league will (famePen, used by kboWillOf): reluctance to take a lower-league deal grows steeply with fame; up to fame ~880 it softens
     with months without a job (kwLate), from 900 (legend) it does not.
   - School prestige (schFame): school strength, national titles in G.amH and pro alumni. Exposed for recruiting; not wired here. */
const FAME={K:3.3,dec:.96,pw:1.3,pre:.75,preMax:12,mlbSeasonG:110,
  lgp:{MLB:FAME_MAX,NPB:740,KBO:600,AAA:420,CPBL:340,LMB:300,'NPB 2군':260,'도미니카 윈터리그':240,'베네수엘라 윈터리그':240,'더블A':220,ABL:200,'독립리그':120,'일본 독립리그':100},
  norm:{KBO:[.76,4.6]},aw:[[/MVP/,1.2],[/골든글러브|골드글러브|^GG$/,.45],[/신인왕|^ROY$/,.3]],awEtc:.15};
/* League key of a season line level ('1군' = our league). */
function fameLgKey(l){ if(l==null)return null; const s=String(l); if(s==='1군'||s==='KBO')return 'KBO'; if(s==='2군'||s==='3군')return null; if(s==='NPB 1군')return 'NPB'; if(s==='NPB 2군')return s; const k=typeof ovlKey==='function'?ovlKey(s):s; return k; }
const fameLevel=k=>k==='KBO'?ovcLeagueScore():FAME.lgp[k]??150;
const lgFame=l=>{ const k=fameLgKey(l); return k==null?0:fameLevel(k); };
/* Tier list for tooltips (display names). */
function lgFameTxt(){ return [['MLB'],['NPB'],['KBO'],['AAA'],['CPBL'],['LMB'],['ABL']].map(([k])=>`${k==='KBO'?'우리 리그':lgName(k,true)} ${fameLevel(k)}`).join(' > '); }
const fameLbl=F=>F>=900?'전설':F>=750?'스타':F>=600?'유명':F>=400?'알려짐':F>=200?'보통':'무명';
const fameCls=F=>F>=900?'warn':F>=600?'acc':'';
/* Value of one season (WAR-like, public stats): same shape as ovsVal, our league uses its own norm. */
const FAME_F=['g','pa','ab','h','d','tr','hr','bb','hbp','sf','outs','er','gs'];
function fameSeasonVal(l0,isP,k){ const l={...l0}; for(const f of FAME_F)l[f]=Number(l[f])||0; const nm=FAME.norm[k]||(typeof OVS_NORM!=='undefined'&&(OVS_NORM[l.lvl||l.l]||OVS_NORM[k]||k==='AAA'&&OVS_NORM['트리플A']))||[.78,4.3];
  if(isP){ const outs=l.outs; if(!outs)return 0; const ip=outs/3, rp=l.rp!=null?!!l.rp:(l0.gs!=null?l.gs<l.g/2:ip<90); return (nm[1]-l.er*27/outs)*ip/90+ip/(rp?150:90); }
  if(!l.pa||!l.ab)return 0; return (2+(bRate(l).ops-nm[0])*30)*l.pa/600; }
function fameSeasonPts(l,isP){ const k=fameLgKey(l.lvl??l.l); if(k==null)return 0;
  const share=isP?Math.min(1,Math.max((l.outs||0)/480,(l.g||0)/60)):Math.min(1,(l.pa||0)/520);
  let v=0; try{ v=fameSeasonVal(l,isP,k); }catch(x){ v=0; } if(!Number.isFinite(v))v=0; return .25*share+.11*clamp(v,0,8); }
// Expand split seasons once. A split row has its own competition and club,
// but usually only the primary row has the year and stint number.
function fameRows(rows,defaultLg){
  const out=[];
  for(const h of rows||[]){
    if(!Number.isInteger(h?.y))continue;
    for(const l of ovsParts(h)){
      const lvl=l.lvl||(typeof l.l==='string'?l.l:defaultLg);
      if(!lvl||!fameLgKey(lvl))continue;
      out.push({...l,y:h.y,lvl,stint:l.stint??h.stint});
    }
  }
  return out;
}
const fameAward=a=>FAME.aw.find(([re])=>re.test(String(a)))?.[1]??FAME.awEtc;
const fameDecay=(y,base=G.year-1)=>Math.pow(FAME.dec,Math.max(0,base-y));
function fameFirst(lines){
  let first=null;
  for(const l of lines)if(!first||l.y<first.y)first=l;
  return first;
}
// A single small tally per player holds contributions that fall out of
// the detailed log. Never infer extra seasons in a newly joined league.
function fameTally(lines,age,isP,pre,past){
  const y=G.year-1,r={},aw={...past?.aw};
  let m=past?.m||0;
  if(past)for(const [lg,v] of Object.entries(past.r))r[lg]=v*fameDecay(past.y,y);
  for(const l of lines){
    const lg=fameLgKey(l.lvl);
    if(!lg)continue;
    r[lg]=(r[lg]||0)+fameSeasonPts(l,isP)*fameDecay(l.y,y);
    if(lg==='MLB')m+=l.g||0;
    if(lg!=='KBO'&&Array.isArray(l.aw))for(const a of l.aw)aw[lg]=(aw[lg]||0)+fameAward(a);
  }
  if(!past&&pre&&lines.length&&Number.isFinite(age)){
    const first=fameFirst(lines),lg=fameLgKey(first.lvl),p=fameSeasonPts(first,isP);
    const debut=p>=.8?23:p>=.45?24:26;
    const n=clamp(age-(G.year-first.y)-debut,0,FAME.preMax)*(p>=.2?1:.3);
    for(let i=1;i<=n;i++)r[lg]+=p*FAME.pre*fameDecay(first.y-i,y);
  }
  const data={y,r};
  if(m)data.m=m;
  if(Object.keys(aw).length)data.aw=aw;
  return data;
}
function fameStarLeague(e,lines){
  if(e.fameStar)return e.fameStar;
  if(e.t!=='s')return null;
  // A star's known big-league career can predate the oldest visible
  // Triple-A line. Count only games not already represented by either log.
  const logged=lines.reduce((n,l)=>n+(fameLgKey(l.lvl)==='MLB'?l.g||0:0),e.famePast?.m||0);
  if((e.m||e.mlbG||0)-logged>=3*FAME.mlbSeasonG)return 'MLB';
  return fameLgKey(fameFirst(lines)?.lvl||e.lg||e.l);
}
// Called only at a log cutoff, before the rows are discarded. The same
// cutoff on an already trimmed log does nothing. Existing saves need no scan.
function fameArchive(e,all,keep,pre=!e.ogDraft&&!e.fameDraft){
  if(WORLD_BUILD||!all||all.length===keep.length)return keep;
  const left=new Set(keep),lost=fameRows(all.filter(l=>!left.has(l)),e.lg);
  if(!lost.length)return keep;
  const t=fameTally(lost,e.a??e.age,!!(e.P??e.isP),pre,e.famePast);
  for(const lg in t.r)t.r[lg]=+t.r[lg].toFixed(7);
  if(!e.fameStar&&e.t==='s')e.fameStar=fameStarLeague(e,fameRows(all,e.lg));
  e.famePast=t;
  return keep;
}
function fameImport(p,e){
  if(WORLD_BUILD)return;
  if(e.famePast)p.famePast=e.famePast;
  const star=fameStarLeague(e,fameRows(e.L));
  if(star)p.fameStar=star;
  if(e.ogDraft||e.fameDraft)p.fameDraft=e.ogDraft?.y||e.fameDraft||1;
}
// Local points use the original value of play. Global points apply each
// league's strength once. All five local ratings share this calculation.
function fameScores(lines,age,isP,o={}){
  const t=fameTally(lines,age,isP,o.pre,o.past),r=t.r,aw=t.aw||{};
  if(o.svc>0&&r.KBO){
    const home=lines.filter(l=>fameLgKey(l.lvl)==='KBO'),ys=new Set(home.map(l=>l.y));
    if(ys.size){
      const year=Math.min(...ys),n=Math.min(FAME.preMax,o.svc-ys.size);
      const avg=sum(home.map(l=>fameSeasonPts(l,isP)))/ys.size;
      for(let i=1;i<=n;i++)r.KBO+=avg*FAME.pre*fameDecay(year-i);
    }
  }
  const extra=Math.max(0,(o.m||0)-(t.m||0));
  if(extra)r.MLB=(r.MLB||0)+extra/FAME.mlbSeasonG*.34*Math.pow(FAME.dec,3);
  if(o.star)r[o.star]=(r[o.star]||0)+1.5;
  for(const a of o.aw||[])aw.KBO=(aw.KBO||0)+fameAward(a);
  if(o.legend)aw.KBO=(aw.KBO||0)+1.5;
  const factor=Number.isFinite(o.ret)?fameDecay(o.ret,G.year):1;
  const points=v=>Math.round(FAME_MAX*(1-Math.exp(-v*factor/FAME.K)));
  let world=0;
  const local={};
  for(const lg of new Set([...Object.keys(r),...Object.keys(aw)])){
    const v=r[lg]||0,award=aw[lg]||0;
    local[lg]=points(v+award);
    world+=v*Math.pow(fameLevel(lg)/FAME_MAX,FAME.pw)+award;
  }
  return {world:points(world),local};
}
// Cache one calculation per object and public record state. Viewing a
// different league must never create or modify a saved player.
let FAME_M=null;
function fameMemo(o,scope,sig,fn){
  if(!o)return 0;
  const k=G.year+':'+G.day;
  if(FAME_M?.world!==G||FAME_M.k!==k)FAME_M={world:G,k,m:new WeakMap()};
  let z=FAME_M.m.get(o);
  if(!z||z.s!==sig){z={s:sig,v:fn()};FAME_M.m.set(o,z);}
  return scope?z.v.local[scope]||0:z.v.world;
}
function fameTrips(id){
  const rows=G.abroad||[];
  if(FAME_M.tripCount!==rows.length||FAME_M.rows!==G.abroad){
    const byPlayer=new Map();
    for(const a of rows)if(a.back&&(a.lines?.length||a.famePast)){
      const key=String(a.id);
      if(!byPlayer.has(key))byPlayer.set(key,[]);
      byPlayer.get(key).push(a);
    }
    FAME_M.tripCount=rows.length;FAME_M.rows=G.abroad;FAME_M.trips=byPlayer;
  }
  return FAME_M.trips.get(String(id))||[];
}
// prev/prev2 may be abridged copies of ovpL, not extra seasons. Prefer
// actual stints and retain both levels if a player was called up midyear.
function fameForeignRows(p,trips){
  const out=new Map(),seasons=new Set(),credited=new Set();
  function add(l,backup=false){
    const group=l.y+':'+fameLgKey(l.lvl);
    if(backup&&seasons.has(group))return;
    const key=[group,l.c??'',l.stint??0].join(':');
    const old=out.get(key),size=h=>(h.pa||0)+(h.outs||0);
    if(!old||size(l)>size(old))out.set(key,l);
    seasons.add(group);
  }
  for(const a of trips){
    for(const l of fameRows(a.lines,a.lg)){
      add(l);
      // Only amateurs who went overseas directly earned domestic service.
      if(a.back&&a.from==null&&!a.nsv&&l.y>=(a.y1??a.y)&&(l.pa||l.outs))credited.add(l.y);
    }
  }
  for(const l of fameRows(p?.ovpL))add(l);
  for(const l of fameRows([p?.ovpSigned,p?.prev2,p?.prev]))if(l.lvl!=='1군')add(l,true);
  return {lines:[...out.values()],prior:credited.size};
}
// A foreign player's old US / Japanese seasons must follow him when he
// leaves Korea. Later returns reuse the same trip ledger and its prior tally.
function fameDeparture(a,p,old){
  if(WORLD_BUILD)return;
  const base=old||p;
  if(base.famePast)a.famePast=base.famePast;
  if(base.fameStar)a.fameStar=base.fameStar;
  if(!old){
    const {lines}=fameForeignRows(p,[]);
    if(lines.length)a.famePast=fameTally(lines,p.age,p.isP,!!p.ovpL?.length&&!p.fameDraft,p.famePast);
  }
}
function fameEntry(e,local){
  if(!e)return 0;
  const L=e.L||[],last=L.at(-1);
  return fameMemo(e,local,[e.a,e.t,e.m,e.lg,e.l,L.length,last?.y,last?.pa||last?.outs,last?.aw?.length,e.famePast?.y,e.ret].join('|'),()=>{
    const lines=fameRows(L);
    return fameScores(lines,e.a,!!e.P,{star:fameStarLeague(e,lines),m:e.m||e.mlbG||0,
      pre:!e.ogDraft&&!e.fameDraft,past:e.famePast,ret:e.ret||null});
  });
}
function famePlayerScores(p,a){
  const id=a?.id??p.id,trips=fameTrips(id).filter(q=>q!==a);
  if(a)trips.push(a);
  const {lines,prior}=fameForeignRows(p,trips);
  const hist=p?.hist||(a?.foreign&&G.arch?.[id]?.rows?archP(G.arch[id]).hist:[]);
  const h=hist.filter(l=>l&&l.lvl==='1군'&&!l.y2);
  const archive=trips.find(q=>q.famePast||q.fameStar);
  const leg=(G.legends||[]).some(r=>String(r.pid??r.id)===String(id));
  const aw=a?[...new Set([...(p?.aw||[]),...(a.aw||[])])]:p.aw;
  const age=p?.age??a?.age;
  return fameScores([...h,...lines],age,!!(a?.isP??p?.isP),{
    m:p?.mlbG||a?.mlb0||0,aw,legend:leg,ret:a?.end??null,
    pre:!!(p?.ovpL?.length&&!p.fameDraft&&(!h.length||fameFirst(lines)?.y<fameFirst(h)?.y)),
    past:archive?.famePast||p?.famePast,star:archive?.fameStar||p?.fameStar,
    svc:p?.foreign?0:Math.max(0,Math.round(Number(p?.svc)||0)-prior)
  });
}
function fameDomestic(p,local){
  if(!p)return 0;
  return fameMemo(p,local,[G.abroad?.length,p.age,p.hist?.length,p.aw?.length,p.mlbG,p.team,p.svc,p.ovpL?.length,p.famePast?.y].join('|'),()=>famePlayerScores(p));
}
function fameExpat(a,local){
  if(!a)return 0;
  return fameMemo(a,local,[a.lg,a.lines?.length,a.lines?.at(-1)?.aw?.length,a.back,a.end,a.aw?.length,a.famePast?.y].join('|'),()=>{
    let p=G.players[a.id]||a.fr||null;
    if(!p&&a.pj)try{p=JSON.parse(a.pj);}catch(x){}
    return famePlayerScores(p,a);
  });
}
// Global scores retain the league strength of every public season. Local
// scores only credit play in the selected league, without discounting its
// level. A newcomer starts with 35% of the global score in a new league.
const fameOfE=e=>fameEntry(e,null),fameOfP=p=>fameDomestic(p,null),fameOfAbr=a=>fameExpat(a,null);
function fameSource(x){
  if(x?.lines&&x.id!=null&&x.name!=null)return fameExpat;
  if(x?.id!=null&&!x.L&&(x.hist||x.team!=null||x.prev||x.svc!=null))return fameDomestic;
  return fameEntry;
}
function fameOf(x){return fameSource(x)(x,null);}
function fameLeagueOf(x){
  return fameSource(x)===fameDomestic?'KBO':fameLgKey(x?.lg||x?.l)||'KBO';
}
function fameIn(x,lg=fameLeagueOf(x),world=fameOf(x)){
  const local=fameLgKey(lg);
  return local?Math.max(fameSource(x)(x,local),Math.round(world*.35)):0;
}
function fameProfile(x,lg=fameLeagueOf(x)){
  const world=fameOf(x);
  return {lg,local:fameIn(x,lg,world),world};
}
/* Reluctance to move to our league from fame (kboWillOf). 0 below 500, steep above; legends 55+ and not softened by time unemployed.
   late: kwLate softening for free agents (1.1 right after, ~.15-.4 after a year), 1 for players under contract. */
function famePen(points,late=1,o={}){ const F=points/10; if(F<50)return 0; let p=F<90?Math.pow((F-50)/40,2)*55:55+(F-90)*4;
  const keep=clamp((F-78)/12,0,1), k=Math.min(1.1,late+(1-late)*keep); p*=F<90?k:Math.max(1,k);
  if(o.inj)p*=F<90?.35:.6; if(o.old&&F<90)p*=.75; return Math.round(Math.min(95,p)); }
function fameWhy(F,lg){ const big=lg==='MLB'||lg==='AAA'; return F>=900?(big?'빅리그 레전드 · 한국행 거의 없음':'리그 레전드 · 한국행 거의 없음'):F>=750?(big?'빅리그 스타 · 명성이 높음':'리그 스타 · 명성이 높음'):F>=600?'이름난 선수 · 명성':'알려진 선수 · 명성'; }
/* Overseas club prestige: league tier + last two seasons' record + titles in the last ten years. Same rule for every club. */
let OVCF=null;
// A championship may be known to the board before the season is archived.
// Count it once, using precisely the same scoring in the UI and the review.
function ovClubFame(lg,c,review){
  const L=G.ovl?.[lg],y=review?.y||G.year,history=L?.h||[];
  const k=G.year+':'+G.day;
  if(!OVCF||OVCF.k!==k||OVCF.world!==G)OVCF={k,world:G,m:{}};
  const id=[lg,c,L?.cur?.gm?.ps?.ch,history[0]?.y].join(':');
  if(!review&&OVCF.m[id]!=null)return OVCF.m[id];
  let score=lgFame(lg)*.75;
  let titles=history.filter(h=>h&&h.ch===c&&h.y>y-10&&h.y<y).length;
  for(const [yr,w] of [[y,review||ovlFrac(y)>=.3?1:0],[y-1,1],[y-2,.6]]){
    if(!w)continue;
    let r=null;
    if(yr===y&&review){
      const wins=review.w[c];
      r={w:wins,l:OVL_G[lg]-wins-(review.t?.[c]||0),ch:review.ch===c};
    }else try{r=ovlTeamRec(lg,c,yr);}catch(e){}
    if(!r||!(r.w+r.l))continue;
    if(r.ch&&yr===y)titles++;
    score+=w*((r.w/(r.w+r.l))-.5)*400+(r.ch?w*40:0);
  }
  score+=Math.min(180,titles*30);
  const value=Math.round(clamp(score,100,FAME_MAX));
  if(!review)OVCF.m[id]=value;
  return value;
}
function clubWorldFame(lg,local){
  return Math.round(local*Math.pow(lgFame(lg)/FAME_MAX,.6));
}
/* School prestige (명성) for recruiting: strength (S.lv), titles in G.amH (national champion 6 / runner-up 3 / weekend league 2, fading 10%/yr),
   pro alumni (count and their fame) and retired alumni. 5-99. Pure read (never builds G.schools: schInit uses RNG). */
let SCHF=null;
function schAlumni(){ const k=G.year+':'+G.day+':'+Object.keys(G.players||{}).length; if(SCHF&&SCHF.k===k)return SCHF.m; const m={};
  for(const p of Object.values(G.players||{})){ if(!p||!p.school||p.team==null||p.foreign)continue; const r=m[p.school]=m[p.school]||{n:0,f:0,top:0}; r.n++; const F=fameOfP(p); r.f+=F; if(F>=600)r.top++; }
  for(const o of G.ob||[]){ if(!o||!o.school)continue; const r=m[o.school]=m[o.school]||{n:0,f:0,top:0}; r.ob=(r.ob||0)+1; if((o.fame||0)>=60)r.obTop=(r.obTop||0)+1; }
  SCHF={k,m}; return m; }
function schFameParts(name){ const S=(G.schools||{})[name]||(G.amHsLv||{})[name]||null, P=[]; const lv=S&&Number.isFinite(S.lv)?S.lv:55; P.push(['전력',(lv-30)/55*35]);
  let t=0; for(const h of G.amH||[]){ if(!h||!Number.isFinite(h.y))continue; const f=Math.pow(.9,Math.max(0,G.year-1-h.y)); for(const k in h.ch||{}){ const x=h.ch[k]; if(!x)continue; if(x[0]===name)t+=6*f; else if(x[1]===name)t+=3*f; } for(const g in h.lg||{})if(h.lg[g]===name)t+=2*f; }
  if(t)P.push(['대회 성적',Math.min(30,t)]);
  const A=schAlumni()[name]; if(A){ const pro=Math.min(15,A.n*1.2)+Math.min(12,A.top*3); if(pro)P.push(['프로 졸업생',pro]); const ob=Math.min(6,(A.ob||0)*.3+(A.obTop||0)*1.5); if(ob)P.push(['은퇴한 졸업생',ob]); }
  return P; }
function schFame(name){ if(typeof hsPrestige==='function'&&G.schools&&G.schools[name]){ try{ const v=hsPrestige(name); if(Number.isFinite(v))return Math.round(v); }catch(e){} } /* one school prestige (owner 12-02): the high-school program value (91b_school_rules hsPrestige) wins; schFameParts stays as the fallback */ return Math.round(clamp(10+sum(schFameParts(name).map(x=>x[1])),5,99)); }
