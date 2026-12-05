/* ===== Reputation engine (명성, owner 12-02) =====
   "Every club has prestige, every high-school team has prestige, every player has personal fame. A very famous player (an aging
   big-league legend) rarely comes to our league; such players are very hard to sign as imports."
   - League prestige (FAME.lgp, 0-100): big league 100 > Japan 74 > our league 60 > AAA 42 > Taiwan 34 > Mexico 30 > ... (internal keys only;
     the screen uses lgName). Club prestige of our league stays clubPrestige (51_staff_league); overseas clubs get ovClubFame (league tier + success).
   - Player fame (fameOf, 0-100) from PUBLIC career only: each season line adds (league prestige)^1.6 x (playing time + performance),
     older seasons fade (FAME.dec per year), plus big-league games beyond the kept lines (e.m / mlbG), franchise-star flag, awards, legend status.
     Compact overseas people keep only ~4 seasons, so seasons before the first kept line are estimated from age and that line (FAME.pre).
     raw -> 100*(1-exp(-raw/K)). Same formula for every person and club; pure (no RNG, no save writes), memoized per object and day.
   - Cross-league will (famePen, used by kboWillOf): reluctance to take a lower-league deal grows steeply with fame; up to fame ~88 it softens
     with months without a job (kwLate), from 90 (legend) it does not.
   - School prestige (schFame): school strength, national titles in G.amH and pro alumni. Exposed for recruiting; not wired here. */
const FAME={K:3.3,dec:.96,pw:1.3,pre:.75,preMax:12,mlbSeasonG:110,
  lgp:{MLB:100,NPB:74,KBO:60,AAA:42,CPBL:34,LMB:30,'NPB 2군':26,'도미니카 윈터리그':24,'베네수엘라 윈터리그':24,'더블A':22,ABL:20,'독립리그':12,'일본 독립리그':10},
  norm:{KBO:[.76,4.6]},aw:[[/MVP/,1.2],[/골든글러브/,.45],[/신인왕/,.3]],awEtc:.15};
/* League key of a season line level ('1군' = our league). */
function fameLgKey(l){ if(l==null)return null; const s=String(l); if(s==='1군'||s==='KBO')return 'KBO'; if(s==='2군'||s==='3군')return null; if(s==='NPB 1군')return 'NPB'; const k=typeof ovlKey==='function'?ovlKey(s):s; return k; }
const lgFame=l=>{ const k=fameLgKey(l); return k==null?0:FAME.lgp[k]??15; };
/* Tier list for tooltips (display names). */
function lgFameTxt(){ return [['MLB'],['NPB'],['KBO'],['AAA'],['CPBL'],['LMB'],['ABL']].map(([k])=>`${k==='KBO'?'우리 리그':lgName(k,true)} ${FAME.lgp[k]}`).join(' > '); }
const fameLbl=F=>F>=90?'전설':F>=75?'스타':F>=60?'유명':F>=40?'알려짐':F>=20?'보통':'무명';
const fameCls=F=>F>=90?'warn':F>=60?'acc':'';
const FAME_HELP='명성: 어느 리그에서 얼마나 오래·잘 뛰었는지(리그 수준이 높을수록 크게), 간판 선수 여부·수상으로 정해지는 공개 평판입니다. 오래된 시즌일수록 조금씩 옅어집니다. 명성이 높을수록 낮은 리그로 오지 않으려 합니다(전설급은 거의 오지 않음).';
/* Value of one season (WAR-like, public stats): same shape as ovsVal, our league uses its own norm. */
const FAME_F=['g','pa','ab','h','d','tr','hr','bb','hbp','sf','outs','er','gs'];
function fameSeasonVal(l0,isP,k){ const l={...l0}; for(const f of FAME_F)l[f]=Number(l[f])||0; const nm=FAME.norm[k]||(typeof OVS_NORM!=='undefined'&&OVS_NORM[l.lvl||l.l])||[.78,4.3];
  if(isP){ const outs=l.outs; if(!outs)return 0; const ip=outs/3, rp=l.rp!=null?!!l.rp:(l0.gs!=null?l.gs<l.g/2:ip<90); return (nm[1]-l.er*27/outs)*ip/90+ip/(rp?150:90); }
  if(!l.pa||!l.ab)return 0; return (2+(bRate(l).ops-nm[0])*30)*l.pa/600; }
function fameSeasonPts(l,isP){ const k=fameLgKey(l.lvl??l.l); if(k==null)return 0; const w=Math.pow((FAME.lgp[k]??15)/100,FAME.pw);
  const share=isP?Math.min(1,Math.max((l.outs||0)/480,(l.g||0)/60)):Math.min(1,(l.pa||0)/520);
  let v=0; try{ v=fameSeasonVal(l,isP,k); }catch(x){ v=0; } if(!Number.isFinite(v))v=0; return w*(.25*share+.11*clamp(v,0,8)); }
/* Core: lines [{lvl|l, y, g, pa, ab, h, ..., outs, er}], age now, isP, opts {star, lg, m (big-league games), aw[], legend, ret, pre}. */
function fameCalc(lines,age,isP,o={}){ const Y=G.year; let raw=0, first=null, mlbG=0, best=0;
  for(const l of lines||[]){ if(!l||l.y==null)continue; const p=fameSeasonPts(l,isP); const ago=Math.max(0,Y-1-l.y); raw+=p*Math.pow(FAME.dec,ago); if(p>best)best=p;
    if(fameLgKey(l.lvl??l.l)==='MLB')mlbG+=l.g||0; if(!first||l.y<first.y)first=l; }
  if(o.svc>0&&lines&&lines.length){ const ys=new Set(lines.filter(l=>fameLgKey(l.lvl??l.l)==='KBO').map(l=>l.y)), n=Math.min(FAME.preMax,o.svc-ys.size), y0=Math.min(...ys), avg=ys.size?lines.filter(l=>fameLgKey(l.lvl??l.l)==='KBO').reduce((s,l)=>s+fameSeasonPts(l,isP),0)/ys.size:0;
    for(let i=1;i<=n;i++)raw+=avg*FAME.pre*Math.pow(FAME.dec,Math.max(0,Y-1-(y0-i))); }
  if(o.pre&&first&&Number.isFinite(age)){ const a0=age-(Y-first.y), p0=fameSeasonPts(first,isP), dbt=best>=.8?23:best>=.45?24:26;
    const n=clamp(a0-dbt,0,FAME.preMax)*(p0>=.2*Math.pow((FAME.lgp[fameLgKey(first.lvl??first.l)]??15)/100,FAME.pw)?1:.3);
    for(let i=1;i<=Math.floor(n);i++)raw+=p0*FAME.pre*Math.pow(FAME.dec,Math.max(0,Y-1-(first.y-i))); }
  const xm=Math.max(0,(o.m||0)-mlbG); if(xm>0){ const s=xm/FAME.mlbSeasonG; raw+=s*.34*Math.pow(FAME.dec,3); }
  if(o.star){ const k=fameLgKey(o.lg)||'KBO'; raw+=1.5*Math.pow((FAME.lgp[k]??15)/100,FAME.pw); }
  for(const a of o.aw||[]){ const t=String(a); const hit=FAME.aw.find(([re])=>re.test(t)); raw+=hit?hit[1]:FAME.awEtc; }
  if(o.legend)raw+=1.5;
  if(o.ret&&Number.isFinite(o.ret))raw*=Math.pow(FAME.dec,Math.max(0,Y-o.ret));
  return Math.round(clamp(100*(1-Math.exp(-raw/FAME.K)),0,100)); }
/* Memo per object: same day and same public signature -> same value (tests and the market may edit a copy). */
let FAME_M=null;
function fameMemo(o,sig,fn){ if(!o||typeof o!=='object')return fn(); const k=G.year+':'+G.day; if(!FAME_M||FAME_M.k!==k)FAME_M={k,m:new WeakMap()}; const h=FAME_M.m.get(o); if(h&&h.s===sig)return h.v; const v=fn(); FAME_M.m.set(o,{s:sig,v}); return v; }
/* Compact overseas person (G.wps / G.ovr / G.ovp entry). */
function fameOfE(e){ if(!e)return 0; const L=e.L||[]; const last=L[L.length-1];
  return fameMemo(e,[e.a,e.t,e.m,e.lg,e.l,L.length,last&&last.y,last&&(last.pa||last.outs),e.ret].join('|'),()=>fameCalc(L.map(l=>({...l,lvl:l.l??l.lvl})),e.a,!!e.P,{star:e.t==='s',lg:e.lg||e.l,m:e.m||e.mlbG||0,pre:true,ret:e.ret||null})); }
/* Domestic (G.players) person: first-team seasons of our league, foreign players' overseas lines (prev/prev2) and big-league games, awards, legend list. */
function fameOfP(p){ if(!p)return 0; const H=p.hist||[];
  return fameMemo(p,[p.age,H.length,(p.aw||[]).length,p.mlbG,p.team,p.svc].join('|'),()=>{
    const L=H.filter(h=>h&&h.lvl==='1군'&&!h.y2).map(h=>({...h,lvl:'1군'}));
    for(const h of [p.prev2,p.prev])if(h&&h.lvl&&h.lvl!=='1군'&&Number.isFinite(h.y))L.push(h);
    const leg=(G.legends||[]).some(r=>String(r.pid??r.id)===String(p.id));
    return fameCalc(L,p.age,!!p.isP,{m:p.mlbG||0,aw:p.aw||[],legend:leg,pre:false,svc:p.foreign?0:Math.round(Number(p.svc)||0)}); }); }
/* Korean / former-league player abroad (G.abroad row): his domestic career (pj) plus the overseas lines. */
function fameOfAbr(a){ if(!a)return 0; return fameMemo(a,[(a.lines||[]).length,a.back,a.end,(a.aw||[]).length].join('|'),()=>{ let p=G.players[a.id]||a.fr||null; if(!p&&a.pj)try{ p=JSON.parse(a.pj); }catch(x){ p=null; }
    const L=(p&&p.hist||[]).filter(h=>h&&h.lvl==='1군'&&!h.y2).map(h=>({...h})); for(const l of a.lines||[])L.push({...l,lvl:l.lvl||l.l});
    const age=p&&Number.isFinite(p.age)?p.age:a.age; const aw=[...new Set([...(p&&p.aw||[]),...(a.aw||[])])];
    return fameCalc(L,age,!!a.isP,{m:p&&p.mlbG||0,aw,pre:false,ret:a.end!=null?a.end:null}); }); }
/* Any person the UI hands over: domestic player object, abroad row or compact entry. */
function fameOf(x){ if(!x)return 0; if(x.hist&&x.id!=null&&!x.L)return fameOfP(x); if(x.lines&&x.id!=null&&x.name!=null)return fameOfAbr(x); return fameOfE(x); }
/* Reluctance to move to our league from fame (kboWillOf). 0 below 50, steep above; legends 55+ and not softened by time unemployed.
   late: kwLate softening for free agents (1.1 right after, ~.15-.4 after a year), 1 for players under contract. */
function famePen(F,late=1,o={}){ if(F<50)return 0; let p=F<90?Math.pow((F-50)/40,2)*55:55+(F-90)*4;
  const keep=clamp((F-78)/12,0,1), k=Math.min(1.1,late+(1-late)*keep); p*=F<90?k:Math.max(1,k);
  if(o.inj)p*=F<90?.35:.6; if(o.old&&F<90)p*=.75; return Math.round(Math.min(95,p)); }
function fameWhy(F,lg){ const big=lg==='MLB'||lg==='AAA'; return F>=90?(big?'빅리그 레전드 · 한국행 거의 없음':'리그 레전드 · 한국행 거의 없음'):F>=75?(big?'빅리그 스타 · 명성이 높음':'리그 스타 · 명성이 높음'):F>=60?'이름난 선수 · 명성':'알려진 선수 · 명성'; }
/* Overseas club prestige: league tier + last two seasons' record + titles in the last ten years. Same rule for every club. */
let OVCF=null;
function ovClubFame(lg,c){ const k=G.year+':'+G.day; if(!OVCF||OVCF.k!==k)OVCF={k,m:{}}; const id=lg+':'+c; if(OVCF.m[id]!=null)return OVCF.m[id];
  let v=lgFame(lg)*.75; for(const [y,w] of [[G.year,ovlFrac(G.year)>=.3?1:0],[G.year-1,1],[G.year-2,.6]]){ if(!w)continue; let r=null; try{ r=ovlTeamRec(lg,c,y); }catch(x){} if(!r||!(r.w+r.l))continue; v+=w*((r.w/(r.w+r.l))-.5)*40+(r.ch?w*4:0); }
  const H=(G.ovl&&G.ovl[lg]&&G.ovl[lg].h)||[]; const t=H.filter(h=>h&&h.ch===c&&h.y>=G.year-10).length; v+=Math.min(9,t*3);
  return OVCF.m[id]=Math.round(clamp(v,10,99)); }
/* School prestige (명성) for recruiting: strength (S.lv), titles in G.amH (national champion 6 / runner-up 3 / weekend league 2, fading 10%/yr),
   pro alumni (count and their fame) and retired alumni. 5-99. Pure read (never builds G.schools: schInit uses RNG). */
let SCHF=null;
function schAlumni(){ const k=G.year+':'+G.day+':'+Object.keys(G.players||{}).length; if(SCHF&&SCHF.k===k)return SCHF.m; const m={};
  for(const p of Object.values(G.players||{})){ if(!p||!p.school||p.team==null||p.foreign)continue; const r=m[p.school]=m[p.school]||{n:0,f:0,top:0}; r.n++; const F=fameOfP(p); r.f+=F; if(F>=60)r.top++; }
  for(const o of G.ob||[]){ if(!o||!o.school)continue; const r=m[o.school]=m[o.school]||{n:0,f:0,top:0}; r.ob=(r.ob||0)+1; if((o.fame||0)>=60)r.obTop=(r.obTop||0)+1; }
  SCHF={k,m}; return m; }
function schFameParts(name){ const S=(G.schools||{})[name]||(G.amHsLv||{})[name]||null, P=[]; const lv=S&&Number.isFinite(S.lv)?S.lv:55; P.push(['전력',(lv-30)/55*35]);
  let t=0; for(const h of G.amH||[]){ if(!h||!Number.isFinite(h.y))continue; const f=Math.pow(.9,Math.max(0,G.year-1-h.y)); for(const k in h.ch||{}){ const x=h.ch[k]; if(!x)continue; if(x[0]===name)t+=6*f; else if(x[1]===name)t+=3*f; } for(const g in h.lg||{})if(h.lg[g]===name)t+=2*f; }
  if(t)P.push(['대회 성적',Math.min(30,t)]);
  const A=schAlumni()[name]; if(A){ const pro=Math.min(15,A.n*1.2)+Math.min(12,A.top*3); if(pro)P.push(['프로 졸업생',pro]); const ob=Math.min(6,(A.ob||0)*.3+(A.obTop||0)*1.5); if(ob)P.push(['은퇴한 졸업생',ob]); }
  return P; }
function schFame(name){ if(typeof hsPrestige==='function'&&G.schools&&G.schools[name]){ try{ const v=hsPrestige(name); if(Number.isFinite(v))return Math.round(v); }catch(e){} } /* one school prestige (owner 12-02): the high-school program value (91b_school_rules hsPrestige) wins; schFameParts stays as the fallback */ return Math.round(clamp(10+sum(schFameParts(name).map(x=>x[1])),5,99)); }
