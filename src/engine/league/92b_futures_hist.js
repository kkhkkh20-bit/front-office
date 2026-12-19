/* ===== Futures league history (owner 12-18: "2군리그 성적이랑 정보도 보게").
   G.fl holds one season only and is replaced when the next season's first futures day opens.
   G.flHist[y] keeps a compact summary of a finished season, built only from real results:
   {v:1,y,me,n,div:{N:[[t,w,l,d,rs,ra],...],S:[...]},champ:{N,S},lead:{avg:[[id,name,t,value,split?],...],...},tm:{t:{b,p}}}.
   G.fl.nm {id:name} keeps the game-list names at settlement (QC2 12-18 #3).
   Saved once at settlement (08_season_events) and, for a season that is still in G.fl when the next one opens, in flInit.
   No RNG. Never during world building (the new-game world stays identical). */
const FL_LEAD=[
  {k:'avg',l:'타율',p:0,q:1,v:h=>h.ab?h.h/h.ab:null,f:v=>fmt3(v),r:3},
  {k:'hr',l:'홈런',p:0,v:h=>h.hr||0},
  {k:'rbi',l:'타점',p:0,v:h=>h.rbi||0},
  {k:'sb',l:'도루',p:0,v:h=>h.sb||0},
  {k:'ops',l:'OPS',p:0,q:1,v:h=>h.ab?bRate(h).ops:null,f:v=>fmt3(v),r:3},
  {k:'era',l:'평균자책점',p:1,q:1,asc:1,v:h=>h.outs?h.er*27/h.outs:null,f:v=>v.toFixed(2),r:2},
  {k:'w',l:'승리',p:1,v:h=>h.w||0},
  {k:'sv',l:'세이브',p:1,v:h=>h.sv||0},
  {k:'hld',l:'홀드',p:1,v:h=>h.hld||0},
  {k:'so',l:'탈삼진',p:1,v:h=>h.so||0}];
function flHistOff(){ return (typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)||(typeof WORLD_WINTER!=='undefined'&&WORLD_WINTER>0); }
/* A futures line from real games (same rule as the league stats tables, 16i stxRecorded). */
function flLineOk(h,y){ return h&&h.y===y&&h.lvl==='퓨처스'&&!h.pre&&!h.y2&&h.src!=='import'&&!(h.qe>0); }
/* A season whose futures lines come from real games (16i stxFarmRecorded, plus the stored summary). */
function flYearReal(y){ return !!G.bxLg?.[y]?.퓨처스||!!G.flHist?.[y]||G.fl?.y===y&&Object.values(G.fl.rec||{}).some(r=>(r.w||0)+(r.l||0)+(r.d||0)>0); }
/* Club games played in a season: live record, else the stored summary. 0 = unknown. */
function flClubGames(t,y){ const F=G.fl; if(F&&F.y===y){ const r=F.rec?.[t]; return r?(r.w||0)+(r.l||0)+(r.d||0):0; }
  const H=G.flHist?.[y]; if(!H)return 0; for(const k of ['N','S'])for(const r of H.div?.[k]||[])if(r[0]===t)return r[1]+r[2]+r[3]; return 0; }
/* Season totals per player from futures lines: [{p,h,t,games}] (t = club with the most PA / outs, as stxQualified). */
function flLineClub(p,h){ const s=histSvc(p,h); return s?.sv==='상무'&&!s.mix?FL_SM:h.t; }
function flPlayerSeason(y){ if(!flYearReal(y))return [];
  const live=Object.values(G.players||{}), arch=typeof archP==='function'?Object.entries(G.arch||{}).filter(([id,a])=>!G.players[id]&&(archFuturesRows(a).some(r=>r?.y===y)||archFuturesRows(a?.tw).some(r=>r?.y===y))).map(([,a])=>Object.assign(archP(a),{hist:archFuturesRows(a).map(r=>Object.assign({lvl:'퓨처스'},archFull(r)))})):[];
  const out=[]; for(const p of live.concat(arch)){ if(!p||p.flTemp)continue; for(const q of [p,typeof twOther==='function'?twOther(p,true):null]){ if(!q)continue;
    const L=(q.hist||[]).filter(h=>flLineOk(h,y)); if(!L.length)continue; const h=Object.assign({},q.isP?ZP:ZB); const wt={};
    for(const x of L){ addTo(h,x); const t=flLineClub(q,x); if(t!=null)wt[t]=(wt[t]||0)+(q.isP?x.outs||0:x.pa||0); }
    const k=Object.keys(wt).sort((a,b)=>wt[b]-wt[a]||(a===FL_SM)-(b===FL_SM)||a-b)[0], t=k===FL_SM?FL_SM:Number(k); out.push({p:q,h,t:t===FL_SM||Number.isFinite(t)?t:null,lines:L,ts:flLineClubs(L,q)}); } }
  return out; }
/* Clubs of a season's lines in the order they first appear (hist order = when the club line was opened). QC2 12-18 #4. */
function flLineClubs(L,p){ const ts=[]; for(const x of L){ const t=flLineClub(p,x); if(t!=null&&!ts.includes(t))ts.push(t); } return ts; }
/* One category value per club for a player who played for 2+ clubs: [[t,value],...] (value null = no rate). */
function flLeadSplit(c,x){ return (x.ts||[]).map(t=>{ const h=Object.assign({},x.p.isP?ZP:ZB); for(const l of x.lines)if(flLineClub(x.p,l)===t)addTo(h,l); const v=c.v(h); return [t,v==null||!Number.isFinite(v)?null:c.r?+v.toFixed(c.r+1):v]; }); }
/* Season age (QC2 12-18 #5): annual age rises with the year (04b bdYear), so age in season y = age now - (year now - y). Archived players keep a.age as of a.y. */
function flAgeAt(p,y){ if(!p)return null; const a=p.arch; const age=a?a.age:p.age, at=a?(a.y??G.year):G.year; if(age==null||!Number.isFinite(+age)||!Number.isFinite(+y))return null; return +age-(at-y); }
/* A player name for a futures game line (QC2 12-18 #3): the name kept at settlement (F.nm), else the roster, else the retired archive. '' = unknown (a fill-in 육성 선수). */
function flGameNm(id,F){ if(id==null)return ''; const k=String(id), s=F&&F.nm&&F.nm[k]; if(s)return s; const p=G.players?.[id]; if(p&&!p.flTemp&&p.name)return p.name; const a=G.arch?.[id]; return a&&a.name?a.name:''; }
/* Keep the names of the season's decision pitchers and home-run hitters before winter retirements remove them. Fills missing keys only, RNG-free. */
function flKeepNames(F){ if(!F||!Array.isArray(F.games))return 0; let n=0; const N=F.nm&&typeof F.nm==='object'?F.nm:null, put=id=>{ if(id==null)return; const k=String(id); if(N&&N[k])return; const p=G.players?.[id]; if(!p||p.flTemp||!p.name)return; (F.nm=F.nm||{})[k]=p.name; n++; };
  for(const x of F.games){ put(x.w); put(x.l); put(x.sv); for(const r of x.hr||[])put(r[0]); } return n; }
/* Club totals from the season's lines, stored at settlement (QC2 12-18 #2): {t:{b:{...ZB},p:{...ZP}}}, keys with 0 left out. */
function flClubTotals(y,rows=flPlayerSeason(y)){ const T={};
  for(const x of rows)for(const h of x.lines){ const t=flLineClub(x.p,h); if(t==null)continue; const o=T[t]=T[t]||{}; const k=x.p.isP?'p':'b', Z=x.p.isP?ZP:ZB, s=o[k]=o[k]||{};
    for(const f in Z)if(typeof h[f]==='number'&&h[f])s[f]=(s[f]||0)+h[f]; }
  return T; }
function flQual(x,y){ const g=flClubGames(x.t,y); return g>0&&(x.p.isP?(x.h.outs||0)>=3*g:(x.h.pa||0)>=Math.round(3.1*g)); }
/* Leaders: {key:[[id,name,t,value],...]} top n; rate categories need the qualifying line, counting ones need a value above 0. */
/* QC2 12-18 #4: a 5th item [[t,value],...] lists each club when the player played for 2+ clubs (one club: no 5th item). */
function flLeaders(y,n=5,rows=flPlayerSeason(y)){ const out={};
  for(const c of FL_LEAD){ const L=[]; for(const x of rows){ if(!!x.p.isP!==!!c.p)continue; if(c.q&&!flQual(x,y))continue; const v=c.v(x.h); if(v==null||!Number.isFinite(v)||!c.q&&!(v>0))continue; const e=[x.p.id,x.p.name,x.t,c.r?+v.toFixed(c.r+1):v]; if((x.ts||[]).length>1)e.push(flLeadSplit(c,x)); L.push(e); }
    L.sort((a,b)=>(c.asc?a[3]-b[3]:b[3]-a[3])||String(a[1]).localeCompare(String(b[1]),'ko')||a[0]-b[0]); out[c.k]=L.slice(0,n); }
  return out; }
function flStandRows(F,div){ return (F.div[div]||[]).map(t=>{ const r=F.rec[t]||{}; return [t,r.w||0,r.l||0,r.d||0,r.rs||0,r.ra||0]; })
  .sort((a,b)=>{ const pa=a[1]+a[2]?a[1]/(a[1]+a[2]):0, pb=b[1]+b[2]?b[1]/(b[1]+b[2]):0; return pb-pa||(b[4]-b[5])-(a[4]-a[5]); }); }
/* The club the user ran in season y (futures QC 12-18 #2: past seasons keep that club after a job move). Order: the season's
   settled career line (G.gmLine/G.myC seas, pushed at settlement), the stored summary's me, the settlement club (G.last),
   the current club while season y is still open (a mid-season move counts for the new club), then a part-season career line. null = no club. Read-only, no RNG. */
function flSeasonClub(y){ y=+y; const seas=[...(G.gmLine||[]).flatMap(x=>x.seasL||[]),...(G.myC?.seas||[])].filter(s=>s&&s.y===y&&s.tid!=null);
  const full=seas.filter(s=>!s.part); if(full.length)return full[full.length-1].tid;
  const H=G.flHist?.[y]; if(H&&typeof H==='object'&&'me' in H)return H.me??null;
  if(G.last&&G.last.y===y&&G.last.tid!=null)return G.last.tid;
  if(y===G.year&&!(G.last&&G.last.y>=y)&&!G.unemp&&G.user!=null)return G.user;
  return seas.length?seas[seas.length-1].tid:null; }
/* Store the finished season once. Returns 1 when written. */
function flHistSave(y){ if(flHistOff())return 0; const F=G.fl; if(!F||F.y!==y||!Array.isArray(F.games)||!F.games.length||!F.div)return 0;
  try{ flKeepNames(F); }catch(e){} /* QC2 12-18 #3: names for the game list, also for a season already stored (missing keys only) */
  if(G.flHist&&G.flHist[y])return 0;
  const div={N:flStandRows(F,'N'),S:flStandRows(F,'S')};
  const H={v:1,y,me:flSeasonClub(y),n:F.games.length,div,champ:{N:div.N[0]?.[0]??null,S:div.S[0]?.[0]??null},lead:{}};
  (G.flHist=G.flHist||{})[y]=H; /* standings first: flClubGames reads them only when G.fl is gone, here it reads G.fl */
  let rows=[]; try{ rows=flPlayerSeason(y); }catch(e){ rows=[]; }
  try{ H.lead=flLeaders(y,5,rows); }catch(e){ H.lead={}; }
  try{ H.tm=flClubTotals(y,rows); }catch(e){} /* QC2 12-18 #2: club batting/pitching totals, so a finished season does not shrink when lines are dropped */
  return 1; }
