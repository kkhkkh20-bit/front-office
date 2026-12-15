/* ===== City population & baseball market (long-run plan phase 1, owner 12-04) =====
   G.pop = {v, y: last drifted season, w: market blend weight now applied, c: {city: {r, pop (만 명), fan (baseball fan share), st (stadium readiness 0..1), tr (pop trend/yr), f0, h: [[y,pop,fan]...last 11]}}, dec: {year: {city: pop}} every 10 seasons}.
   - Starting figures are fixed data (rough 2020s levels). G.pop is created on load (migrateDraft) or at the first year turn, never in newGame (initial world stays identical).
   - Yearly drift at the year turn (popYear, after G.year++): national ageing decline that steepens over decades, capital-area / new-town growth (new towns mature), regional decline,
     fan share nudged by local club rank, a championship and a newly opened ballpark, mean-reverting to the city's starting share. Randomness only via withRng(rngHash('pop',y,city)).
     Per-year caps: population ±2.5%, fan share ±0.8%p.
   - Market link: t.market = (1-w)*t.mkt0 + w*model, w = 10% at the first year turn, +1%p a season, 100% after 90 seasons. t.mkt0 = the old constant (TEAM_DEF / CI_CITY / expansion).
     model = clamp(.47 + .14*ln(city fans / clubs_in_city^.6), .7, 1.35) (calibrated so today's league averages ~1.05 vs the constants' 1.035). Same for AI and user.
     Everything that reads t.market (attendance, merch/ads, sponsors, prestige, stadium odds, salaries) picks it up.
   - Expansion (89_league_expansion): candidate score = city fans × stadium readiness × regional room, regional room = clamp(region fans / (region clubs+1) / 60, .3, 1.5). */
const POP_REG=['수도권','강원','충청','호남','영남','제주'];
/* [city, region, pop 만 명, fan share, stadium readiness, base trend/yr] */
const POP_CITY=[['서울','수도권',940,.30,1,-.004],['인천','수도권',300,.28,1,.002],['수원','수도권',120,.27,1,.001],['고양','수도권',108,.22,.7,.002],['성남','수도권',92,.22,.5,-.002],['용인','수도권',108,.20,.4,.006],
  ['화성','수도권',95,.18,.35,.015],['부천','수도권',78,.20,.45,-.005],['안산','수도권',62,.20,.4,-.005],['평택','수도권',60,.18,.35,.01],
  ['원주','강원',36,.20,.4,.003],['춘천','강원',29,.20,.5,0],['강릉','강원',21,.20,.35,-.006],
  ['대전','충청',144,.30,1,-.004],['청주','충청',85,.25,.6,.002],['천안','충청',66,.24,.5,.004],['세종','충청',39,.22,.35,.025],
  ['광주','호남',141,.33,1,-.004],['전주','호남',64,.26,.55,-.004],['순천','호남',28,.22,.35,-.005],['목포','호남',21,.22,.3,-.01],
  ['부산','영남',330,.32,1,-.008],['대구','영남',237,.32,1,-.007],['울산','영남',110,.27,.6,-.007],['창원','영남',101,.28,1,-.007],['포항','영남',50,.25,.55,-.008],['김해','영남',53,.23,.45,-.002],
  ['제주','제주',67,.18,.35,.003],
  /* 12-11: more regional candidate cities (cafe). Small markets with little stadium readiness: they rise only late in long saves */
  ['의정부','수도권',46,.19,.3,-.002],['남양주','수도권',73,.18,.3,.008],['김포','수도권',49,.18,.3,.012],['파주','수도권',50,.18,.3,.01],['시흥','수도권',52,.18,.3,.008],['안양','수도권',55,.2,.35,-.004],
  ['아산','충청',34,.22,.35,.012],['충주','충청',21,.22,.3,-.004],['서산','충청',18,.2,.25,.002],['익산','호남',27,.24,.3,-.008],['여수','호남',27,.23,.35,-.008],['군산','호남',26,.25,.35,-.007],
  ['구미','영남',41,.24,.35,-.004],['경주','영남',25,.24,.3,-.008],['진주','영남',34,.25,.35,-.004],['양산','영남',35,.23,.3,.005],['거제','영남',23,.22,.25,-.008],['안동','영남',15,.24,.25,-.009],
  ['서귀포','제주',18,.17,.25,.002]];
const POP_X=new Set(['의정부','남양주','김포','파주','시흥','안양','아산','충주','서산','익산','여수','군산','구미','경주','진주','양산','거제','안동','서귀포']); /* added 12-11 */
const POP_MAX_G=.025, POP_MAX_F=.008, POP_TH=10;
let POP_NAT0=.003, POP_NAT1=.001; /* national growth +0.3%/yr rising to +0.4%/yr over 60 seasons (let: measurement scripts override) */
const POP_MKT_REF=1.05, POP_MKT_ROOM=.03; /* league-average market from the model may rise at most this much above today's ~1.05 (owner: minimal inflation) */ /* per-year caps; expansion score threshold */
const POP_REG_OF={'호남·충청':'충청'}; /* team.region labels that are not model regions */
function popDefault(){ const c={}; for(const [n,r,pop,fan,st,tr] of POP_CITY)c[n]={r,pop,fan,st,tr,f0:fan,b:tr,h:[]}; return {v:1,y:null,w:0,c,dec:{}}; }
let _popDef=null;
/* pure read: never writes G (renders call this) */
function popGet(){ if(typeof G!=='undefined'&&G&&G.pop&&G.pop.c)return G.pop; if(!_popDef||_popDef.g!==G)_popDef={g:typeof G!=='undefined'?G:null,p:popDefault()}; popAddLeague(_popDef.p); return _popDef.p; }
/* league cities missing from the list (defensive: future relocation targets) get fixed defaults from their market constant */
function popAddLeague(P){ if(typeof G==='undefined'||!G||!G.teams)return; for(const t of G.teams){ if(!t||!t.city||P.c[t.city])continue; const m=t.mkt0??t.market??.9; const r=POP_REG.includes(t.region)?t.region:POP_REG_OF[t.region]||'수도권'; P.c[t.city]={r,pop:Math.round(30+Math.max(0,m-.7)*300),fan:.25,st:1,tr:0,f0:.25,b:0,h:[]}; } }
/* old saves and the first year turn: idempotent, RNG-free (fixed data) */
function popInit(){ if(typeof G==='undefined'||!G)return null; if(!G.pop||!G.pop.c)G.pop=popDefault(); const P=G.pop; for(const [n] of POP_CITY)if(!P.c[n]){ const d=popDefault().c[n]; P.c[n]=d; } popAddLeague(P); P.dec=P.dec||{}; if(P.w==null)P.w=0; return P; }
function popCity(city){ return city?popGet().c[city]||null:null; }
function popReg(city,t){ const c=popCity(city); if(c)return c.r; const r=t&&t.region; return POP_REG.includes(r)?r:POP_REG_OF[r]||null; }
function popClubs(city){ return (typeof G!=='undefined'&&G&&G.teams?G.teams:[]).filter(t=>t.city===city); }
const popFans=c=>c?c.pop*c.fan:0;
/* market model for one club: city fans shared by the clubs in that city */
function popMktModel(tid){ const t=team(tid), c=t&&popCity(t.city); if(!c)return t?(t.mkt0??t.market??1):1; if(t.wide)return clamp(.47+.14*Math.log(Math.max(1,popWideFans(t.wide,t.id))),.7,1.35); const n=Math.max(1,popClubs(t.city).length); return clamp(.47+.14*Math.log(Math.max(1,popFans(c)/Math.pow(n,.6))),.7,1.35); }
function popMktOf(city){ const c=popCity(city); return c?popMktOfFans(popFans(c)):.88; }
function popMktOfFans(f){ const ms=(typeof G!=='undefined'&&G&&G.pop&&G.pop.ms)||0; return Math.round(clamp(.47+.14*Math.log(Math.max(1,f))-ms,.7,1.35)*100)/100; }
function popBlendW(y){ const s=(typeof G!=='undefined'&&G&&G.startY)||2026; return clamp(.1+.01*(y-s-1),.1,1); }
/* t.market from the stored blend weight; RNG-free so load repairs (ciMigrate) can call it */
/* 12-16 regional fan map (88d): fmMktApply x the club's fan ratio (1 = unchanged) */
function popMkt(t){ const P=typeof G!=='undefined'&&G&&G.pop; const b=t.mkt0??t.market, f=popDirMk(t); if(!P||!(P.w>0)){ if(fmMk(t)!==1)return Math.round(fmMktApply(t,b*f)*1000)/1000; return f<1?Math.round(b*f*1000)/1000:b; } return Math.round(fmMktApply(t,((1-P.w)*b+P.w*clamp(popMktModel(t.id)-(P.ms||0),.7,1.35))*f)*1000)/1000; }
/* 12-14 a club founded by a direct (under-the-bar) proposal starts small: market x0.88 in its first 1군 season, back to x1 over five seasons (t.dir.y = first season). Every other club 1 */
function popDirMk(t,y){ if(!t||!t.dir)return 1; y=y??(typeof G!=='undefined'&&G?G.year:t.dir.y); return 1-.12*clamp((t.dir.y+5-y)/5,0,1); }
/* growth anchor: if population growth lifts the league-average model above REF+ROOM, every club's model drops by the excess (relative markets kept, money level kept) */
function popMktShift(){ const L=(G.teams||[]).map(t=>popMktModel(t.id)); if(!L.length)return 0; const a=L.reduce((s,x)=>s+x,0)/L.length; return Math.round(Math.max(0,a-POP_MKT_REF-POP_MKT_ROOM)*1000)/1000; }
function popMarketAll(){ const P=popInit(); if(!P)return; P.w=popBlendW(G.year); const ms=popMktShift(); if(ms)P.ms=ms; else delete P.ms; for(const t of G.teams){ if(t.mkt0==null)t.mkt0=t.market; t.market=popMkt(t); } }
/* national trend per season (owner 12-08: population trends up slowly over a long save; regions still differ through each city's own trend) */
/* 12-11 population trend, a new-game setting (G.cfg.popTr): 'dec' realistic decline (ageing: -0.3%/yr steepening to -0.7%/yr over 60 seasons), 'flat' stable (0); missing = growth (the 12-08 behaviour, default). Only the national term changes; each city keeps its own trend */
const POP_TR={dec:{l:'현실적 감소',d:'저출산·고령화로 인구가 해마다 조금씩 줄고, 갈수록 빨라집니다'},flat:{l:'안정',d:'전국 인구는 그대로이고, 도시마다 오르내림만 있습니다'},grow:{l:'성장',d:'전국 인구가 아주 천천히 늘어납니다(기본)'},boom:{l:'야구 붐',d:'인구와 야구 팬이 함께 늘고, 작은 도시도 창단 후보로 자랍니다'}};
/* 12-14 'boom' (cafe: small regions never reach the expansion bar): national +0.6%/yr rising to +0.8%, fan share drifts toward f0 + up to 6%p over 30 seasons,
   ballpark readiness grows 1.5x, new clubs open 25% more school programs (amGrowPlan), and the baseball base (popBase) counts in every candidate score. New-game only, same for AI and user */
function popTrMode(){ const v=typeof G!=='undefined'&&G&&G.cfg&&G.cfg.popTr; return v==='dec'||v==='flat'||v==='boom'?v:'grow'; }
/* 12-14 (cafe: change the trend in an existing save): the choice waits in G.cfg.popTrNext and takes effect at the next yearly drift (popYear); seasons already drifted stay.
   One change a season (G.cfg.popTrY = the season it was chosen). Choosing the current trend cancels a pending one (still counts). Same world setting for AI and user. RNG-free */
function popTrSet(v){ if(typeof G==='undefined'||!G)return ''; if(!POP_TR[v])return '알 수 없는 설정입니다.'; G.cfg=G.cfg||{}; if(G.cfg.popTrY===G.year)return `인구 추세는 한 해에 한 번만 바꿀 수 있습니다. ${G.year+1}년부터 다시 바꿀 수 있습니다.`;
  G.cfg.popTrY=G.year; if(v===popTrMode()){ delete G.cfg.popTrNext; return `인구 추세를 ${POP_TR[v].l}(으)로 유지합니다.`; } G.cfg.popTrNext=v; return `인구 추세를 ${POP_TR[v].l}(으)로 바꿨습니다. 올해 겨울 인구 갱신부터 적용됩니다.`; }
function popTrApply(){ const c=G.cfg, v=c&&c.popTrNext; if(!v)return; if(v==='grow')delete c.popTr; else if(POP_TR[v])c.popTr=v; delete c.popTrNext; }
function popNat(yrs){ const m=popTrMode(), k=Math.min(yrs,60)/60; return m==='flat'?0:m==='dec'?-(.003+.004*k):m==='boom'?.006+.002*k:POP_NAT0+POP_NAT1*k; }
/* yearly drift: y = the season that just ended (called right after G.year++) */
function popYear(y){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return; const P=popInit(); if(!P||(P.y!=null&&P.y>=y))return; const s=G.startY||2026, yrs=Math.max(0,y-s);
  const priorFans=fmPrevious(y); /* earlier winter saves have no settlement snapshot */
  if(!Object.keys(P.dec).length){ const D={}; for(const n in P.c)D[n]=P.c[n].pop; P.dec[y-1]=D; } /* starting snapshot (before the first drift) */
  popTrApply(); /* 12-14 a trend chosen in the save applies from this drift on */
  const nat=popNat(yrs), boom=popTrMode()==='boom', fT=boom?.06*Math.min(yrs,30)/30:0; /* 12-08 owner: mild national growth (was an ageing decline steepening to -0.7%/yr) */ const H=(G.history||[]).find(h=>h.y===y), ord=H&&H.order?H.order.map(x=>x.tid):[], N=G.teams.length;
  for(const name of Object.keys(P.c).sort()){ const c=P.c[name]; withRng(rngHash('pop',y,name),()=>{ const e1=R()-.5, e2=R()-.5, e3=R();
    const base=c.b>0?c.b*Math.pow(.5,yrs/40):c.b; c.tr=c.tr*.85+base*.15+e1*.004; const g=clamp(c.tr+nat,-POP_MAX_G,POP_MAX_G); c.pop=Math.max(3,Math.round(c.pop*(1+g)*10)/10);
    const C=popClubs(name); let d=(c.f0+fT-c.fan)*.03+e2*.002;
    for(const t of C){ const i=ord.indexOf(t.id); if(i>=0&&N>1)d+=.004*(N-1-2*i)/(N-1); if(H&&H.champ===t.id)d+=.004; const S=t.stad; if(S&&S.opened!=null&&dobj(S.opened).y===y)d+=.003; }
    c.fan=Math.round(clamp(c.fan+clamp(d,-POP_MAX_F,POP_MAX_F),.08,.45)*1000)/1000;
    c.st=C.length?1:Math.round(Math.min(.9,c.st+(.002+.006*e3)*(c.pop>=50?1:.5)*(boom?1.5:1))*1000)/1000;
    c.h=(c.h||[]).concat([[y,c.pop,c.fan]]).slice(-11); }); }
  if(y%10===0){ const D={}; for(const n in P.c)D[n]=P.c[n].pop; P.dec[y]=D; }
  try{ fmYear(y,priorFans); }catch(e){ console.error(e); } /* 12-16 regional fan map (88d): fan shares move once a season, before markets are set */
  P.y=y; popMarketAll(); }
/* 10-season (or shorter) trend for a city: {pop,fan,dp (pop % change), df (fan %p change), yrs} */
function popTrend(city){ const c=popCity(city); if(!c)return null; const h=c.h||[], o=h[0]; return {pop:c.pop,fan:c.fan,st:c.st,r:c.r,dp:o?(c.pop/o[1]-1)*100:0,df:o?(c.fan-o[2])*100:0,yrs:o?h[h.length-1][0]-o[0]:0}; }
/* 12-14 baseball base (cafe: a city needs 'something' to be a home): school programs carrying the city's name (high school + college, incl. programs the
   youth-participation growth opens after expansions; amNewSync adds them to AREA). 0.5 a program, at most 2 points. Pure read. It counts in the candidate score
   only in 'boom' saves; the direct proposal (89_league_expansion expDirCands) always adds it (x.sd), so automatic expansion in existing saves is unchanged */
function popBase(city){ if(typeof AREA==='undefined'||!city)return 0; let n=0; for(const a of AREA)for(const x of a.hs.concat(a.un))if(x.startsWith(city))n++; return Math.min(2,n*.5); }
const popBaseWord=b=>b>=2?'크게':b>=1.5?'꽤':b>=1?'조금':b>0?'약간':'없음';
/* expansion candidates: cities without a club (and not a pending relocation target), best first */
function popExpScores(){ const boom=popTrMode()==='boom', P=popGet(), used=new Set((typeof G!=='undefined'&&G&&G.teams?G.teams:[]).map(t=>t.city)); for(const t of G.teams||[])if(t.ciPend&&t.ciPend.city)used.add(t.ciPend.city);
  const regF={}, regN={}; for(const n in P.c){ const c=P.c[n]; if(POP_X.has(n)&&!used.has(n))continue; regF[c.r]=(regF[c.r]||0)+popFans(c); } /* 12-11: the added cities count toward regional room only once they host a club (expansion pace unchanged) */ for(const t of G.teams||[]){ const r=popReg(t.city,t); if(r)regN[r]=(regN[r]||0)+1; }
  const one=(city,r,fans,st,bb,x)=>{ const room=clamp((regF[r]||0)/((regN[r]||0)+1)/60,.3,1.5), s0=fans*st*room; return {city,region:r,fans,st,room,bb,score:Math.round((s0+(boom?bb:0))*10)/10,sd:Math.round((s0+bb)*10)/10,...x}; };
  const L=Object.keys(P.c).filter(n=>!used.has(n)).map(n=>{ const c=P.c[n]; return one(n,c.r,popFans(c),c.st,popBase(n)); });
  for(const r of POP_REG){ const W=popWideCities(P,r,used); if(!W)continue; const rep=W[0]; L.push(one(popWideLabel(r,W),r,popWideFans0(P,W),P.c[rep].st,Math.min(2,sum(W.map(popBase))),{wide:r,rep,cities:W})); }
  return L.sort((a,b)=>b.score-a.score||(a.city<b.city?-1:1)); }
/* 12-15 province-wide candidate (cafe: 강원 could never found a club, each city alone is too small). A region with no club (and no pending relocation into it) and 2+ cities
   gets one combined candidate: every city's fans x POP_WIDE_K (fans spread over distant cities), stadium readiness of the largest city (rep, the club's home ballpark),
   regional room as for its cities, baseball base summed (cap 2). Key/label '강원(원주·춘천·강릉)'; the club's home city is rep and t.wide=region (market from the summed fans).
   Pure read. Same list for the association's automatic pick and the user's manual/direct choice. */
const POP_WIDE_K=.75;
function popWideCities(P,r,used){ if((typeof G!=='undefined'&&G&&G.teams?G.teams:[]).some(t=>popReg(t.city,t)===r))return null; const L=Object.keys(P.c).filter(n=>P.c[n].r===r);
  if(L.length<2||L.some(n=>used.has(n)))return null; return L.sort((a,b)=>P.c[b].pop-P.c[a].pop||(a<b?-1:1)); }
const popWideLabel=(r,W)=>`${r}(${W.join('·')})`;
function popWideFans0(P,W){ return Math.round(sum(W.map(n=>popFans(P.c[n])))*POP_WIDE_K*100)/100; }
/* a province-wide club's fans: its region's cities that host no other club */
function popWideFans(r,tid){ const P=popGet(); return popWideFans0(P,Object.keys(P.c).filter(n=>P.c[n].r===r&&!popClubs(n).some(t=>t.id!==tid))); }
/* the association's pick: best candidate at or above the threshold; within 10% of the best, a hash-weighted pick (deterministic). force: best even under the threshold (tests, old callers) */
function popExpPick(force,th){ th=th??POP_TH; const L=popExpScores(); if(!L.length)return null; const best=L[0]; if(best.score<th&&!force)return null;
  const close=L.filter(x=>x.score>=best.score*.9&&(force||x.score>=th)); if(close.length<2)return best;
  return withRng(rngHash('expCity',G.year,close.map(x=>x.city).join(',')),()=>{ const tot=sum(close.map(x=>x.score)); let v=R()*tot; for(const x of close){ v-=x.score; if(v<0)return x; } return close[close.length-1]; }); }
/* a city gets a club (expansion or relocation): ballpark ready */
function popClubJoined(city){ const P=typeof G!=='undefined'&&G&&G.pop; if(P&&P.c&&P.c[city])P.c[city].st=1; }
