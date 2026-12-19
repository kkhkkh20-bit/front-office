/* ===== US Rule 5 draft (owner 12-19, "다른 리그 디테일") =====
   Every December (R5.m/R5.d) the big-league clubs draft minor leaguers that other organizations left off the 40-man roster.
   - Eligible: a Triple-A person of a big-league organization, off the 40-man (r40On40 false), not on waivers, not a free agent,
     past his protection period: signed at 18 or younger -> 5 seasons, 19 or older -> 4 seasons (r5Seasons, from the draft
     record, else the earlier of the first season line and a signing at age 20).
   - Order: worst big-league record first, one pick a club. AI: the best eligible player aged R5.age or younger who would
     rank inside his group's active places on the club's 40-man (R5.k: 13 pitchers, 2 catchers, 6 infielders, 5 outfielders);
     he still has to hold an active place all season. A full 40-man makes room the usual way (r40Trim designates its weakest), for every club. The user's club picks only the player its general manager named (r5Want); the same eligibility applies.
   - The pick joins the big club's 40-man on a one-year big-league minimum contract; the drafting club pays R5.fee to the
     old club (budget move). He must stay on the active roster all next season: whenever a weekly pass finds him off it
     (optioned to Triple-A, designated or out of the 26 outside the injured list), he goes back to his old club's Triple-A
     off the 40-man and half the fee is returned. After that season (r40Winter) he belongs to the new club for good.
   Hash-based only (r40H), never the main R(). Off in world build (ovgmLive). Log: G.ovr.r5 (last R5.keep entries). */
const R5={m:12,d:10,fee:10,back:5,age:29,k:{P:13,C:2,IF:6,OF:5},keep:80,y18:5,y19:4};
function r5Seasons(e){
  const lines=(e.L||[]).filter(l=>Number.isInteger(l.y)&&l.y<=G.year).map(l=>l.y);
  /* no draft record: the world's season lines start late, so the earlier of the first line and a signing at 20 */
  const first=e.ogDraft?.lg!=null&&e.ogDraft.lg!=='NPB'?e.ogDraft.y+1:Math.min(lines.length?Math.min(...lines):G.year,G.year-Math.max(0,(e.a||20)-20));
  const signAge=(e.a||25)-(G.year-first);
  return {seasons:G.year-first+1,need:signAge<=18?R5.y18:R5.y19};
}
function r5Eligible(e){
  if(!r40Big(e)||e.lg!=='AAA'||r40Free(e)||e.dfa||e.r40===1||r40On40(e)||e.rel||e.ret||e.out)return false;
  if(G.players?.[e.i]||ovgmDomesticHold(e)||ovrOpportunityActive(e)||ovgmListed(e))return false;
  const s=r5Seasons(e);return s.seasons>=s.need;
}
/* Per role on the club's 40-man: its weakest member and the scores in order (for the 26-man bar). */
const r5Group=e=>{const r=ovrRole(e);return r==='SP'||r==='RP'?'P':r==='C'?'C':['LF','CF','RF'].includes(r)?'OF':'IF';};
function r5Room(c,P){
  const bar={};
  for(const e of P)if(e.c===c&&r40On40(e))(bar[r5Group(e)]??={top:[]}).top.push(r40Score(e));
  for(const b of Object.values(bar)){b.top.sort((a,b)=>b-a);b.weak=b.top[b.top.length-1];}
  return {count:r40Count(c,P),bar};
}
function r5AIPick(c,P,pool){
  const {bar}=r5Room(c,P);
  if(r40H('r5-club',G.year,c)>=.8)return null;
  for(const e of pool){
    if(e.a>R5.age)continue;
    const g=r5Group(e),t=bar[g]?.top||[],k=R5.k[g];
    if(t.length<k||r40Score(e)>=t[k-1])return e;
  }
  return null;
}
function r5Budget(c,amt){
  const o=ovgmSlot('MLB',c);
  if(o&&Number.isFinite(o.budget))o.budget+=amt;
}
function r5Log(row){
  const L=G.ovr.r5??=[];L.push(row);if(L.length>R5.keep)L.splice(0,L.length-R5.keep);
}
function r5Want(c,id){
  if(!ovgmAllowed('MLB',c,false))return '담당 구단에서만 지명할 수 있습니다.';
  if(G.ovr?.r5y===G.year||G.day>dnum(G.year,R5.m,R5.d))return '올해 룰 5 드래프트가 이미 끝났습니다.';
  if(id==null){delete G.ovr.r5want;return '';}
  const e=wpsGet(id);
  if(!r5Eligible(e)||e.c===c)return '지명할 수 없는 선수입니다.';
  G.ovr.r5want={y:G.year,c,id:e.i};
  return '';
}
function r5Draft(){
  const S=G.ovr;
  if(!r40On()||!ovgmLive()||!S?.fm||S.r5y===G.year||G.day<dnum(G.year,R5.m,R5.d))return 0;
  S.r5y=G.year;R40_ACT=null;
  const P=r40People(),n=OVL_C.MLB.length;
  const pct=c=>{try{const r=ovlTeamRec('MLB',c,G.year),g=r?r.w+r.l:0;return g?r.w/g:.5;}catch(x){return .5;}};
  const order=[...Array(n).keys()].sort((a,b)=>pct(a)-pct(b)||rngHash('r5-order',G.year,a)-rngHash('r5-order',G.year,b));
  let pool=P.filter(r5Eligible).sort((a,b)=>r40Score(b)-r40Score(a)||a.i-b.i),picks=0;
  for(const c of order){
    let e=null;
    if(ovgmOwn('MLB',c)){
      const w=S.r5want;
      if(w?.y===G.year&&w.c===c)e=pool.find(x=>x.i===w.id)||null;
    }else e=r5AIPick(c,P,pool.filter(x=>x.c!==c));
    if(!e)continue;
    const from=e.c;
    if(G.ovgm)ovgmUnassign(e.lg,from,[e.i]);
    if(!r40Relocate(e,'MLB',c,'룰 5 드래프트 지명'))continue;
    e.ct={y:1,amt:ovusMin()};e.r40=1;e.fl='MLB';delete e.outr;
    e.r5={y:G.year,from,c};
    r5Budget(c,-R5.fee);r5Budget(from,R5.fee);
    r40Trim(r40People(),'룰 5 지명 · 40인 명단 정리',c);
    r5Log({y:G.year,id:e.i,n:e.n,from,c});
    r40News(e,`${e.n}, 룰 5 드래프트로 ${ovlNm('AAA',from)}에서 ${ovlNm('MLB',c)} 지명 · 다음 시즌 내내 현역 명단에 있어야 함`,6);
    if(ovgmSlot('MLB',c)?.user)ovgmLog(ovgmSlot('MLB',c),e.n+' 룰 5 지명 · 지명료 '+R5.fee+'만 달러');
    if(ovgmSlot('MLB',from)?.user)ovgmLog(ovgmSlot('MLB',from),e.n+' 룰 5 드래프트로 이적 · 지명료 '+R5.fee+'만 달러 수령');
    pool=pool.filter(x=>x!==e);picks++;
  }
  delete S.r5want;
  if(picks)ovgmInvalidate();
  return picks;
}
/* Weekly in the big-league season (r40Week, before the option pass): a pick off the active roster goes back. */
function r5Return(e,why){
  const {from,c}=e.r5;
  if(G.ovgm)ovgmUnassign(e.lg,e.c,[e.i]);
  OVR_WAIVER_MOVE++;
  try{if(!r40Relocate(e,'AAA',from,'룰 5 반환 · '+why))return false;}finally{OVR_WAIVER_MOVE--;}
  e.ct={y:1,amt:Math.max(15,Math.min(60,e.ct?.amt||30)),mi:1};delete e.r40;delete e.dfa;e.fl='AAA';
  r5Budget(c,R5.back);r5Budget(from,-R5.back);
  const row=(G.ovr.r5||[]).find(x=>x.id===e.i&&x.y===e.r5.y);if(row)row.back=G.day;
  delete e.r5;
  r40News(e,`${e.n}, 룰 5 지명 선수 ${ovlNm('AAA',from)} 반환(${why}) · 지명료 절반 환급`,5);
  return true;
}
function r5Week(P){
  if(!ovgmSeason('MLB')||ovlFrac(G.year)<=0||ovlFrac(G.year)>=1)return 0;
  let n=0;
  for(const e of P){
    if(!e.r5||e.r5.y!==G.year-1)continue;
    if(e.c!==e.r5.c||r40Free(e)){delete e.r5;continue;} /* traded or released: the rule follows the club that drafted him */
    if(ovusOnIl(e))continue;
    let on=false;try{on=e.lg==='MLB'&&!e.dfa&&r40Active(e.c).has(String(e.i));}catch(x){}
    if(!on&&r5Return(e,e.dfa?'양도 지명':e.lg==='AAA'?'마이너 강등':'현역 명단 제외'))n++;
  }
  return n;
}
/* After the season the pick belongs to the club that kept him (r40Winter). */
function r5Settle(P){
  for(const e of P)if(e.r5&&e.r5.y<G.year)delete e.r5;
}
function r5Summary(y){
  const L=(G.ovr?.r5||[]).filter(x=>x.y===y);
  return {picks:L.length,back:L.filter(x=>x.back).length};
}
