/* ===== Big-league 40-man roster rules (owner 12-02) =====
   Applies to every big-league organization (MLB club c + its AAA affiliate c) of the compact overseas world
   (G.wps.L spotlight people + G.ovr.L roster people). Same rules for all 30 clubs.
   - 26-man active: derived from the club's weekly lineup (9 lineup + 4 bench batters, 5 rotation + 8 relievers).
   - 40-man: every big-league club person (not FA) + AAA people flagged e.r40. Others in AAA are minor leaguers.
   - Options: a 40-man player sent from the big club to AAA (or spending a season on the 40-man in AAA) uses one option year
     (e.opy, R40.opt=3). Out of options -> designated for assignment instead of a plain option.
   - DFA (e.dfa) -> after R40.dfaD days waivers: worse-record clubs first may claim (keeps contract, joins their 40-man);
     unclaimed -> outright to AAA (off the 40-man, e.outr) or, with 3+ big-league seasons / an earlier outright / age 32+,
     he refuses and is released (e.fa=1, ct.y=0, e.rel): a free agent the foreign market can approach (ovqRosterWhy).
     Unsigned released players sign a minor deal with some organization after R40.faD days (hash chance per week).
   - Winter (r40Winter, after the overseas season close): option years charged, out-of-options AAA 40-man people are DFA'd,
     then each club protects its best unprotected minor leaguers up to R40.fill (rule-5-style protection).
   State lives only on overseas people + G.ovr.fm; every decision is hash-based (rngHash) or seeded (withRng), never main R().
   Nothing runs during world build (r40On); a new world stays identical. Old saves: r40Migrate (RNG-free, idempotent). */
const R40={v:1,max:40,act:26,fill:39,opt:3,dfaD:7,faD:21,claimP:.55,signP:.35,signFameP:.12,relAge:32,relMlbY:3,retMo:4,retAge:33,retPlay:-.4,retP:.3};
const r40On=()=>!WORLD_BUILD&&!!G?.ovr&&Array.isArray(G.ovr.L);
const r40Big=e=>!!e&&!e.ret&&!e.out&&(e.lg==='MLB'||e.lg==='AAA');
const r40Free=e=>!!(e&&(e.fa||e.ct&&e.ct.y<=0));
const r40People=()=>[...(G.wps?.L||[]),...ovrAll()].filter(r40Big);
const r40H=(...a)=>rngHash(...a)/4294967296;
const r40Spot=e=>(G.wps?.L||[]).includes(e)||(G.ovw||[]).some(w=>String(w.id)===String(e.i));
/* Protection value: the club's own view of present ability, young upside kept. Clubs know their own players. */
const r40Score=e=>{const o=wpsOvr(e);return e.a<=25?Math.max(o,(e.pt||o)-(e.a<=22?3:5)):o-(e.a>=33?(e.a-32)*.8:0);};
const r40MlbYears=e=>new Set((e.L||[]).filter(l=>ovlKey(l.l||l.lvl)==='MLB'&&((l.pa||0)+(l.outs||0))>0).map(l=>l.y)).size+((e.m||0)>=300?1:0);
/* Option year charged now: after the overseas season closes a demotion counts for the next season. */
const r40OptY=()=>ovlFrac(G.year)>=1?G.year+1:G.year;
function r40On40(e){ if(!r40Big(e)||r40Free(e)||e.dfa)return false; if(e.lg==='MLB')return true; if(G.ovr?.fm)return e.r40===1; return r40Plan(e.c).has(e.i); }
/* Before the first initialization (a brand-new game before its first week) the would-be 40-man is derived, not stored. */
let R40_PLAN=null;
function r40Plan(c){ const k=G.year+':'+G.day+':'+ovrAll().length; if(!R40_PLAN||R40_PLAN.k!==k||R40_PLAN.g!==G)R40_PLAN={k,g:G,m:new Map()}; /* review 12-05 #81: bound to this world (a save loaded on the same day reused the previous world's plan) */ if(R40_PLAN.m.has(c))return R40_PLAN.m.get(c);
  const org=r40People().filter(e=>e.c===c&&!r40Free(e)), big=org.filter(e=>e.lg==='MLB'), aaa=org.filter(e=>e.lg==='AAA');
  const must=e=>!!(e.mlbContract&&e.ct&&!e.ct.mi||e.ct&&!e.ct.mi&&e.ct.y>0&&e.ct.amt>=74);
  const L=aaa.sort((a,b)=>must(b)-must(a)||r40Score(b)-r40Score(a)||a.i-b.i), S=new Set(), room=Math.max(0,R40.fill-big.length);
  for(const e of L){ if(S.size>=room&&!must(e))break; if(S.size>=R40.max-big.length)break; S.add(e.i); }
  R40_PLAN.m.set(c,S); return S; }
/* Korean / former-league players abroad on the club's 40-man (r40AbrStatus 26인/40인) take a slot too. */
function r40AbrN(c){
  if(ovgmRosterMode('MLB')){
    // During a departure the same person may still be in the market.
    const ids=new Set();
    for(const a of G.abroad||[])if(!a.back&&a.end==null&&ovlKey(a.lg)==='MLB'&&a.ci===c&&!(a.mi&&!r40Active(c).has(String(a.id))))ids.add(String(a.id)); /* QC 12-17: a minor-league deal is off the 40-man until he reaches the active roster */
    for(const e of G.ovp?.L||[])if(ovsPlateKey(e.l)==='MLB'&&ovsPlatePoolClub(e,'MLB')===c)ids.add(String(e.i));
    for(const id of G.fmarket||[]){
      const p=G.players[id];if(!p||p.team!=null||p.ovRecruit||p.inq)continue;
      const src=ovsPlateMarketClub(p);
      if(ovsPlateKey(src.l)==='MLB'&&src.c===c)ids.add(String(id));
    }
    return ids.size;
  }
  let n=0; for(const a of G.abroad||[]){ if(a.back||a.end!=null||ovlKey(a.lg)!=='MLB'||a.ci!==c)continue; const h=a.cur&&a.cur.y===G.year?a.cur:(a.lines||[]).slice(-1)[0]; const s=r40AbrStatus(a,h); if(s&&s.k!=='mi')n++; } return n; }
function r40Count(c,P=r40People()){ return P.filter(e=>e.c===c&&r40On40(e)).length+r40AbrN(c); }
/* 26-man active roster from the club's real weekly lineup; abroad Korean players on the club count too. */
let R40_ACT=null;
function r40Active(c){ if(ovgmRosterMode('MLB'))return new Set(ovgmLineup('MLB',c).pool.split(',').filter(Boolean)); const L=ovrClubLineup('MLB',c), k=G.year+':'+G.day+':'+L.pool; if(!R40_ACT)R40_ACT=new Map(); const hit=R40_ACT.get(c); if(hit&&hit.k===k)return hit.s;
  const people=ovrLineupPeople('MLB',c).filter(e=>!r40Free(e)&&!e.dfa), by=new Map(people.map(e=>[e.i,e])), S=new Set();
  const bat=e=>(e.r.con||0)*.4+(e.r.pow||0)*.4+(e.r.eye||0)*.2, pit=e=>(e.r.stf||0)*.45+(e.r.ctl||0)*.35+(e.r.sta||0)*.2;
  for(const r of [...L.batting,...L.rotation,...L.bullpen.slice(0,8)])if(by.has(r.id))S.add(r.id);
  const rest=f=>people.filter(e=>!S.has(e.i)&&f(e));
  for(const e of rest(e=>!e.P).sort((a,b)=>bat(b)-bat(a)||a.i-b.i).slice(0,Math.max(0,13-[...S].filter(i=>!by.get(i).P).length)))S.add(e.i);
  for(const e of rest(e=>!!e.P).sort((a,b)=>pit(b)-pit(a)||a.i-b.i).slice(0,Math.max(0,13-[...S].filter(i=>by.get(i).P).length)))S.add(e.i);
  for(const e of rest(()=>true).sort((a,b)=>wpsOvr(b)-wpsOvr(a)||a.i-b.i)){ if(S.size>=R40.act)break; S.add(e.i); }
  const out=new Set([...S].map(String)); R40_ACT.set(c,{k,s:out}); return out; }
/* Public status of one overseas person: {k,l,cls,t}. Pure read. */
function r40Status(e){ if(!r40Big(e))return null;
  const opt=(e.opy||[]).length, optT=opt>=R40.opt?'옵션 모두 사용 · 마이너로 내리려면 웨이버를 거쳐야 함':`마이너 옵션 ${opt}/${R40.opt}년 사용`;
  if(e.dfa)return {k:'dfa',l:'DFA',cls:'bad',t:`${dmd(e.dfa.d)} 양도 지명 · 40인 명단에서 빠져 웨이버 공시 중(${R40.dfaD}일). 다른 구단이 데려가지 않으면 마이너 이관 또는 방출`};
  if(e.rel&&r40Free(e))return {k:'rel',l:'방출',cls:'warn',t:`${dmd(e.rel.d)} ${ovlNm(e.rel.lg||'AAA',e.rel.c)}에서 방출 · 자유계약 선수(영입 문의 가능)`};
  if(r40Free(e))return {k:'fa',l:'FA',cls:'acc',t:'계약이 끝난 자유계약 선수'};
  if(e.lg==='MLB'){ let on=false; try{ on=r40Active(e.c).has(String(e.i)); }catch(x){} const count=ovgmSeason('MLB')?ovgmLimits('MLB').active:26; return on?{k:'a26',l:count+'인',cls:'good',t:'빅리그 '+count+'인 현역 명단 · '+optT}:{k:'r40',l:'40인',cls:'acc',t:'40인 명단('+count+'인 현역 밖 대기) · '+optT}; }
  if(r40On40(e)){ const mv=(e.moves||[]).slice(-1)[0]; /* QC 12-17: a waiver claim joined this club's 40-man in AAA; it was no option */
    if(mv&&mv.to==='AAA'&&mv.tc===e.c&&/웨이버 클레임/.test(mv.why||''))return {k:'r40',l:'40인',cls:'acc',t:'40인 명단 · 웨이버 클레임으로 이적해 트리플A 배정 · '+optT};
    return {k:'r40',l:'40인',cls:'acc',t:'40인 명단 · 트리플A로 옵션 강등 · '+optT}; }
  return {k:'mi',l:'마이너',cls:'',t:e.outr?`${e.outr}년 40인 명단에서 빠져 마이너 이관(아웃라이트)`:'40인 명단 밖 마이너 계약 선수 · 빅리그에 오르려면 40인 명단에 들어가야 함'}; }
/* Korean / former-league players abroad (G.abroad): status from their club and this season's level. */
function r40AbrStatus(a,h){ if(!a||a.back||a.end!=null||ovlKey(a.lg)!=='MLB')return null; if(ovgmRosterMode('MLB')&&a.ci!=null){
    const count=ovgmLimits('MLB').active;
    if(a.mi&&!r40Active(a.ci).has(String(a.id)))return {k:'mi',l:'마이너',cls:'',t:'마이너 계약 · 40인 명단 밖에서 성장 중'};
    return r40Active(a.ci).has(String(a.id))?{k:'a26',l:count+'인',cls:'good',t:'빅리그 '+count+'인 현역 명단'}:{k:'r40',l:'40인',cls:'acc',t:'40인 명단 · 현역 밖 대기'};
  }
  const lv=ovlKey(h?.lvl||'');
  if(lv==='MLB')return {k:'a26',l:'26인',cls:'good',t:'빅리그 26인 현역 명단'};
  if(lv==='AAA')return !a.mi&&(a.from!=null||a.foreign)?{k:'r40',l:'40인',cls:'acc',t:'보장 계약 · 40인 명단에 남아 트리플A로 옵션 강등'}:{k:'mi',l:'마이너',cls:'',t:'마이너 계약 · 40인 명단 밖에서 성장 중'};
  return a.from!=null?{k:'r40',l:'40인',cls:'acc',t:'보장 계약 · 40인 명단'}:{k:'mi',l:'마이너',cls:'',t:'마이너 계약 선수'}; }
function r40News(e,t,pr){ try{ if(r40Spot(e))wpsEv(t,e.i); }catch(x){} try{ if((G.ovw||[]).some(w=>String(w.id)===String(e.i)))ovfPush({id:e.i,from:null},t,pr); }catch(x){} }
/* Move between organizations/levels. In season through ovrMove (keeps observed lines); otherwise a direct transfer,
   regenerating a preseason projection only before the season starts (a finished season's line is never rewritten). */
function r40Relocate(e,lg,c,why){ const f=ovlFrac(G.year);
  if(f>0&&f<1){ if(ovrCanMove(e,lg,c))return ovrMove(e,lg,c,why); if(!(e.lg===lg&&e.c===c))return false; return true; }
  if(e.lg===lg&&e.c===c)return true; const from=e.lg,fc=e.c; e.lg=lg; e.c=c; delete e.kop;
  if(f<=0&&e.cu&&e.cu.y===G.year){ delete e.osf; delete e.osn; e.cu=withRng(rngHash('fm-move-line',e.i,G.year,G.day,lg,c),()=>ovrLine(e,G.year,1)); }
  (e.moves=e.moves||[]).push({y:G.year,d:G.day,from,fc,to:lg,tc:c,why}); if(e.moves.length>12)e.moves.splice(0,e.moves.length-12);
  if(G.ovr)delete G.ovr.lineups; R40_ACT=null; return true; }
function r40Dfa(e,why){ if(e.dfa||r40Free(e))return false;
  if(G.ovgm&&ovgmLive())ovgmUnassign(e.lg,e.c,[e.i]);
  e.dfa={y:G.year,d:G.day,c:e.c,lg:e.lg,why}; delete e.r40;
  if(e.lg==='MLB'){
    // Designation itself is the waiver transaction. Once flagged, the player
    // cannot be moved by the general swap path.
    OVR_WAIVER_MOVE++;
    try{r40Relocate(e,'AAA',e.c,'양도 지명(DFA) · 웨이버 공시');}finally{OVR_WAIVER_MOVE--;}
  }
  e.fl=e.lg; ovrStintStop(e); /* QC 12-17: nothing accrues while he is on waivers (35g ovrObserved); a claim starts the new club's stint, an outright resumes here */
  if(ovgmSlot('MLB',e.c)&&ovgmLive())ovgmLog(ovgmSlot('MLB',e.c),e.n+' 양도 지명 · '+why);
  r40News(e,`${e.n}, ${ovlNm('MLB',e.dfa.c)} 양도 지명(DFA) · ${why}`,6); return true; }
/* Waivers: worse-record clubs claim first. A club claims a player better than its weakest same-role 40-man member. */
function r40Waiver(e,P){ const c0=e.dfa.c, n=OVL_C.MLB.length, recM=new Map(), rec=c=>{ if(recM.has(c))return recM.get(c); let v=0; try{ const r=ovlTeamRec('MLB',c,G.year); v=r?r.w-r.l:0; }catch(x){ v=0; } recM.set(c,v); return v; }; /* perf 12-08: each club's record once per waiver (the sort compared by rebuilding the whole MLB table, ~300 times); the table is pure and nothing changes during the sort */
  const order=[...Array(n).keys()].filter(c=>c!==c0).sort((a,b)=>rec(a)-rec(b)||rngHash('fm-wo',e.dfa.d,a)-rngHash('fm-wo',e.dfa.d,b));
  if(e.a>33&&!e.dfa.claims?.length)return null; const role=ovrRole(e), s=r40Score(e);
  for(const c of order){
    if(G.ovgm&&e.dfa.claims?.includes(c)&&!ovgmClaimWhy(c,e,P))return c;
    if(e.a>33||G.ovgm&&ovgmOwn('MLB',c))continue;
    const mine=P.filter(p=>p.c===c&&p!==e&&r40On40(p)&&ovrRole(p)===role); if(!mine.length)continue;
    if(G.ovgm&&ovgmClaimWhy(c,e,P))continue;
    const weak=Math.min(...mine.map(r40Score)); if(s>=weak+1&&r40H('fm-claim',e.i,e.dfa.d,c)<R40.claimP)return c; }
  return null; }
function r40Release(e,why){ const c=e.c,lg=e.lg; { const f=ovlFrac(G.year); ovrStintStop(e,f); } /* 12-05 review #83: the stint ends here (35g ovrObserved) */ delete e.dfa; delete e.r40; delete e.ogEnd; delete e.ogLock; e.ct={...(e.ct||{amt:0}),y:0}; e.fa=1; delete e.kop; e.rel={y:G.year,d:G.day,c,lg,why};
  r40News(e,`${e.n}, ${ovlNm(lg,c)}에서 방출 · 자유계약 선수(${why})`,7); } /* QC 12-17: the releasing level's club (an AAA release named the MLB club) */
function r40Resolve(e,P){
  const dfa=e.dfa;if(!dfa)return null;
  const outcome=r40ResolveNow(e,P);
  if(G.ovgm)ovgmWaiverResult(e,dfa,outcome);
  return outcome;
}
function r40ResolveNow(e,P){ const c0=e.dfa.c, c=r40Waiver(e,P);
  if(c!=null){ let mv=false; OVR_WAIVER_MOVE++; try{ mv=r40Relocate(e,'AAA',c,'웨이버 클레임 · 기존 계약 승계'); }finally{ OVR_WAIVER_MOVE--; } if(mv){ delete e.dfa; e.r40=1; e.fl=e.lg; r40News(e,`${e.n}, 웨이버 클레임으로 ${ovlNm('MLB',c0)}에서 ${ovlNm('MLB',c)} 이적 · 40인 명단`,6); return 'claim'; } }
  if(e.outr||r40MlbYears(e)>=R40.relMlbY||e.a>=R40.relAge){ r40Release(e,e.outr?'두 번째 마이너 이관 거부':'마이너 이관 거부'); return 'rel'; }
  delete e.dfa; delete e.r40; e.outr=G.year; e.fl=e.lg; ovrStintResume(e); r40News(e,`${e.n}, 웨이버 통과 · ${ovlNm('AAA',c0)} 마이너 이관(40인 명단 제외)`,5); return 'out'; }
/* QC 12-17: a past season used an option only if he went big league -> AAA that year (moves log, else stint order); a call-up alone is not one. Pure read. */
function r40PastDemoted(e,y){ if((e.moves||[]).some(m=>m.y===y&&m.from==='MLB'&&m.to==='AAA'&&!/양도 지명|웨이버/.test(m.why||'')))return true;
  const ls=(e.L||[]).map((l,i)=>({l,i})).filter(q=>q.l.y===y).sort((a,b)=>(a.l.stint??0)-(b.l.stint??0)||a.i-b.i).map(q=>ovlKey(q.l.l||q.l.lvl)), m=ls.indexOf('MLB'); return m>=0&&ls.indexOf('AAA',m+1)>m; }
/* First 40-man state for a save that has none (old save or a new game's first week). Deterministic, no RNG. */
function r40Init(){ const S=G?.ovr; if(!S||S.fm)return false; const P=r40People(), byC=new Map();
  for(const e of P){ e.fl=e.lg; const past=[...new Set((e.L||[]).filter(l=>l.y<G.year).map(l=>l.y))].filter(y=>r40PastDemoted(e,y)).sort((a,b)=>a-b).slice(-R40.opt); if(past.length)e.opy=past; }
  for(let c=0;c<OVL_C.MLB.length;c++){ const plan=r40Plan(c); for(const e of P)if(e.c===c&&e.lg==='AAA'&&plan.has(e.i))e.r40=1; }
  S.fm={v:R40.v,y:G.year,wy:Number(S.y)>=G.year?G.year:G.year-1}; /* a season already closed this year needs no winter pass */ R40_PLAN=null; return true; }
/* Not called on load (a load must not touch G.wps: [세계척도 P2 11-19] rebuild identity); old saves initialize on their first weekly pass (r40Week -> r40Init), RNG-free. */
function r40Migrate(){ if(!G?.ovr||!Array.isArray(G.ovr.L)||WORLD_BUILD)return false; return r40Init(); }
/* Level/club changes since the last pass: big-league call-up = 40-man add, big-league -> AAA = option or DFA. */
function r40Sync(P=r40People()){ let n=0;
  for(const e of [...(G.wps?.L||[]),...ovrAll()]){ if(e.r40&&!r40Big(e)){ delete e.r40; delete e.dfa; } if(e.dfa&&!r40Big(e))delete e.dfa; }
  for(const e of P){ const was=e.fl; e.fl=e.lg; if(r40Free(e)||e.dfa)continue;
    if(e.lg==='MLB'){ if(was==='AAA'&&e.r40!==1){ r40News(e,`${e.n}, ${ovlNm('MLB',e.c)} 40인 명단 추가 · 빅리그 승격`,5); n++; } e.r40=1; continue; }
    if(was==='MLB'&&e.lg==='AAA'){ const y=r40OptY(), O=e.opy=e.opy||[]; if(O.includes(y)){ e.r40=1; continue; }
      if(O.length<R40.opt){ O.push(y); e.r40=1; r40News(e,`${e.n}, ${ovlNm('AAA',e.c)} 옵션 강등(${O.length}/${R40.opt})`,3); }
      else { r40Dfa(e,'옵션 소진'); n++; } } }
  return n; }
/* Over the 40-man limit: the club designates its least valuable AAA 40-man people (then big-league bench) for assignment. */
function r40Trim(P=r40People(),why='40인 명단 정원 초과',only=null){ let n=0;
  const byClub=OVL_C.MLB.map(()=>[]);
  for(const e of P)if((only==null||e.c===only)&&r40On40(e)&&byClub[e.c])byClub[e.c].push(e);
  for(let c=0;c<OVL_C.MLB.length;c++){ if(only!=null&&c!==only)continue; const on=byClub[c]; let over=on.length+r40AbrN(c)-R40.max; if(over<=0)continue; let act=null; try{ act=r40Active(c); }catch(x){ act=new Set(); }
    const L=on.filter(e=>e.lg==='AAA'||!act.has(String(e.i))).sort((a,b)=>(a.lg==='MLB')-(b.lg==='MLB')||r40Score(a)-r40Score(b)||b.a-a.a||a.i-b.i);
    for(const e of L){ if(over<=0)break; if(r40Dfa(e,why)){ over--; n++; } } }
  return n; }
// A domestic decision can complete a signing after the daily pass, including
// while the game is paused. Resolve only the signing club before the next save.
function r40Arrival(a){
  if(!G.ovgm||!G.ovr?.fm||ovlKey(a.lg)!=='MLB'||!ovgmValid('MLB',a.ci)||!ovgmRosterMode('MLB'))return;
  r40Trim(r40People(),'신규 계약 · 40인 명단 정리',a.ci);
}
/* Released free agents who stay unsigned take a minor deal with some organization (hash per week). */
function r40SignFree(P){ let n=0; const wk=Math.floor(G.day/7), nC=OVL_C.MLB.length;
  for(const e of P){ const q=G.players?.[e.i]; if(!e.rel||!r40Free(e)||e.faK!=null||q&&!(q.ovRecruit&&!q.ovRecruit.joined&&q.team==null)||G.day-e.rel.d<R40.faD)continue; /* QC 12-17: an unsigned inquiry copy in our foreign market is not a deal; it goes stale (ovqRecruitStale) if he signs here */
    const mo=kwFreeMo(e); /* owner 12-02 현역 의지: low-will veterans retire after R40.retMo months unsigned (hash R40.retP per week) */
    const F=fameOfE(e); /* fame engine (12-02): a legend (fame 900+) 35+ will not take a minor deal or a lower league; after half a year unsigned he may retire */
    if((e.a>=R40.retAge&&kwPlay(e)<=R40.retPlay||e.a>=37||F>=900&&e.a>=35&&mo>=6)&&mo>=R40.retMo){ if(r40H('fm-retire',e.i,wk)<R40.retP){ r40Retire(e); n++; } continue; }
    if(e.a>=37)continue; const fame=F>=550; /* was big-league games 150+ or star flag; now the fame engine */ /* famous players hold out for a big-league job: fewer minor deals, so Korea interest can grow with time unsigned */
    if(r40H('fm-sign',e.i,wk)>=(fame?R40.signFameP:R40.signP))continue;
    const c=rngHash('fm-sign-club',e.i,wk)%nC;
    if(G.ovgm&&ovgmOwn('AAA',c))continue;
    if(!r40Relocate(e,'AAA',c,'방출 뒤 마이너 계약'))continue;
    ovrStintResume(e); /* QC 12-17: re-signing with the releasing club moves nothing, so its paused stint restarts here (another club: ovrCommitMove) */
    e.ct=withRng(rngHash('fm-sign-ct',e.i,G.day),()=>({y:1,amt:ri(15,60),mi:1})); delete e.fa; delete e.rel; delete e.r40; e.fl=e.lg; n++;
    r40News(e,`${e.n}, ${ovlNm('AAA',c)}과 마이너 계약`,4); }
  return n; }
function r40Retire(e){ r40News(e,`${e.n}(${e.a}세), 방출 뒤 새 팀을 찾지 못하고 은퇴`,6); const W=G.wps; if(W&&W.L.includes(e)){ W.L=W.L.filter(x=>x!==e); ovrRetireSpotlight(e); } else if(G.ovr){ G.ovr.L=G.ovr.L.filter(x=>x!==e); e.ret=G.year; G.ovr.A.push(e); }
  e.ret=G.year; delete e.dfa; delete e.r40; R40_ACT=null; }
/* Weekly (ovqWeek): init, sync moves, waivers after R40.dfaD days, limit, free-agent signings. Cheap: one pass over ~1,800 people. */
function r40Week(){ if(!r40On())return 0; r40Init(); const S=G.ovr.fm, wk=G.year+':'+Math.floor(G.day/7); if(S.wk===wk)return 0; S.wk=wk; R40_ACT=null;
  let P=r40People(), n=r40Sync(P);
  for(const e of P)if(e.dfa&&G.day-e.dfa.d>=R40.dfaD){ r40Resolve(e,P); n++; }
  P=r40People(); n+=r40Sync(P); n+=r40Trim(P); n+=r40SignFree(r40People()); return n; }
/* Winter (after the overseas season close): renewed contracts end release status, option years for the season, out-of-options
   AAA 40-man people are designated, then each club protects its best minor leaguers up to R40.fill (rule-5-style protection). */
function r40Winter(){ if(!r40On())return 0; r40Init(); const S=G.ovr.fm; if(S.wy>=G.year)return 0; S.wy=G.year; R40_ACT=null; let n=0;
  for(const e of r40People()){ if(e.rel&&e.ct&&e.ct.y>0){ delete e.rel; delete e.fa; } if(e.outr&&e.outr<G.year-3)delete e.outr; }
  let P=r40People(); n+=r40Sync(P);
  for(const e of P){ if(e.lg!=='AAA'||e.r40!==1||e.dfa||r40Free(e))continue; const played=(e.L||[]).some(l=>l.y===G.year&&ovlKey(l.l||l.lvl)==='AAA'), O=e.opy=e.opy||[];
    if(!played||O.includes(G.year)||ovusLive()&&e.us?.y===G.year&&e.us.minors<20)continue; if(O.length<R40.opt)O.push(G.year); else { r40Dfa(e,'옵션 소진'); n++; } }
  for(const e of P)if(e.dfa&&G.day-e.dfa.d>=R40.dfaD){ r40Resolve(e,P); n++; }
  P=r40People(); n+=r40Trim(P);
  for(let c=0;c<OVL_C.MLB.length;c++){ let cnt=r40Count(c,P); if(cnt>=R40.fill)continue;
    const L=P.filter(e=>e.c===c&&e.lg==='AAA'&&!r40Free(e)&&!e.dfa&&e.r40!==1).sort((a,b)=>r40Score(b)-r40Score(a)||a.i-b.i);
    for(const e of L){ if(cnt>=R40.fill)break; e.r40=1; cnt++; n++; r40News(e,`${e.n}, ${ovlNm('MLB',c)} 40인 보호 명단 추가`,4); } }
  return n; }
