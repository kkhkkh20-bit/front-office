/* ===== US active roster and injured list (league parity stage 4a, owner 12-19) =====
   During the US-calendar regular season an MLB club holds only its active roster (26, 28 from September 1;
   ovgmLimits) plus the injured list. Every other organization member lives on the Triple-A affiliate.
   - Injuries: US-organization roster people (G.ovr.L in MLB/AAA, not the spotlight people of G.wps, whose
     injuries come from wpsInjRoll) get a season injury from rngHash once per season (G.ovr.fm.ijy). Every
     injury lasts at least OVUS_IL.min days, so an injured big leaguer is on the injured list. Never back-dated:
     an injury whose start day has already passed when the season is first seen is not created.
   - Daily (ovgmDaily, before the day's games): an injured big leaguer leaves the active pool (ovsPlateGroups
     already skips him); a club below the limit recalls the best healthy Triple-A player of the short side
     (a missing position first; 40-man players first, a minor-league contract only with a free 40-man spot;
     players optioned less than 15/10 days ago only when nobody else fits; 4b: a minor-league contract OVUS_IL.sel
     better than the best 40-man option is selected, designating the weakest optioned 40-man player when the 40-man is
     full); a club above the limit (a player
     back from the injured list, the season's first day) options its least valuable movable player of the
     fuller side. r40Sync charges the option year or designates an out-of-options player (DFA, waivers as before);
     a sixth option move in one season is a DFA (same as ovgmCall).
   - 60-day injured list (ovusIl60): an injury of 60+ days takes the player off the 40-man count while it lasts.
   - Regular season over: the players this rule optioned rejoin the big-league club (ovusSeasonRecall).
   - Same rule for every club, the user's included (its focus picks are kept; a mail for injuries and designations, every move in the desk log).
   - Deterministic and RNG-free (sorting by value then id; rngHash for injuries), so a save that is already
     in season is put in order on its next day and a second pass changes nothing. Off during world build
     (ovgmLive) and outside the US calendar (ovusLive), so a new game's world is unchanged. */
const OVUS_IL={v:1,min:10,base:.8,age:.012,pit:.1,lo:.45,hi:.95,mean:50,cap:170,sel:2,pos:['C','SS','2B','CF','3B','RF','LF','1B']};
const ovusU=(...a)=>rngHash(...a)/4294967296;
function ovusInjP(e){
  return clamp(OVUS_IL.base+clamp(((e.a||28)-29)*OVUS_IL.age,-.08,.12)+(e.P?OVUS_IL.pit:0),OVUS_IL.lo,OVUS_IL.hi);
}
function ovusInjuries(y=G.year){
  const S=G.ovr?.fm;if(!S||S.ijy===y)return 0;
  S.ijy=y;
  const spot=new Set(G.wps?.L||[]);let n=0;
  for(const e of ovrAll()){
    if(spot.has(e)||e.ret||e.out||!(e.lg==='MLB'||e.lg==='AAA')||e.ij?.y===y)continue;
    if(ovusU('ovus-inj',e.i,y)>=ovusInjP(e))continue;
    const [a,b]=ovgmBounds(e.lg,y),f=Math.round((.03+ovusU('ovus-inj-f',e.i,y)*.94)*100)/100;
    if(a+Math.round(f*(b-a))<G.day)continue;
    const d=Math.max(OVUS_IL.min,Math.round(Math.min(OVUS_IL.cap,OVUS_IL.min+Math.floor(-Math.log(1-ovusU('ovus-inj-d',e.i,y)*.999)*OVUS_IL.mean))*ovdInjF(e.lg,e.c))); /* 35zn: hired medical staff */
    e.ij={y,d,f};n++;
  }
  return n;
}
/* On the injured list today (any injury of this season that covers the day; all of them last 10+ days). */
function ovusIlStart(e){ const [a,b]=ovgmBounds(e.lg);return a+Math.round((e.ij.f||0)*(b-a)); }
function ovusOnIl(e,d=G.day){
  if(!e?.ij||e.ij.y!==G.year||e.ret||e.out||e.lg!=='MLB')return false;
  const s=ovusIlStart(e);return d>=s&&d<s+e.ij.d;
}
const ovusIlLeft=(e,d=G.day)=>ovusOnIl(e,d)?ovusIlStart(e)+e.ij.d-d:0;
/* 60-day injured list: an injury of 60+ days frees the player's 40-man spot while it lasts (US calendar only).
   He counts again once healthy, so the weekly or winter 40-man pass designates someone if the club is over. */
const ovusIl60=e=>e?.ij?.d>=60&&ovusLive()&&ovusOnIl(e);
function ovusRosterOn(){
  if(!ovusLive()||!ovgmRosterMode('MLB')||!ovgmSeason('MLB')||!G.ovr?.fm)return false;
  const [a,b]=ovgmBounds('MLB');return G.day>=a&&G.day<=b;
}
function ovusDown(e,c,why){
  const five=e.ogOptions?.y===G.year&&e.ogOptions.n>=5;
  if(!ovrMove(e,'AAA',c,why))return false;
  e.ogMoved=G.day;r40Sync([e]);
  if(!e.dfa){
    if(five)r40Dfa(e,'이번 시즌 옵션 강등 5회 사용');
    else e.ogOptions={y:G.year,n:1+(e.ogOptions?.y===G.year?e.ogOptions.n:0)};
  }
  if(!e.dfa)e.usDown=G.year;
  return true;
}
function ovusUp(e,c,why){
  if(!ovrMove(e,'MLB',c,why))return false;
  e.ogMoved=G.day;r40Sync([e]);return true;
}
function ovusRosterClub(c,pool,farm,lim,P){
  const o=ovgmSlot('MLB',c);if(!o)return [];
  const val=e=>ovgmClubValue(e,o),keep=new Set(Object.values(o.focus||{}).map(String)),log=[];
  let cur=pool.slice();
  const pit=()=>cur.filter(p=>p.p).length,bat=()=>cur.length-pit(),tP=lim.pitch,tB=lim.active-lim.pitch;
  const lone=p=>!p.p&&OVUS_IL.pos.includes(p.pos)&&!cur.some(q=>q!==p&&!q.p&&q.pos===p.pos);
  for(let g=0;cur.length>lim.active&&g<12;g++){
    const arm=pit()>tP?true:bat()>tB?false:pit()>=bat();
    const L=cur.filter(p=>p.k===0&&!!p.p===arm&&!keep.has(String(p.id))&&!lone(p)&&ovgmMovable(p.e)&&ovrCanMove(p.e,'AAA',c))
      .sort((x,z)=>val(x.e)-val(z.e)||x.id-z.id);
    const e=L[0]?.e;if(!e||!ovusDown(e,c,'현역 명단 정리 · 트리플A 강등'))break;
    cur=cur.filter(p=>p.e!==e);
    log.push(e.n+(e.dfa?' 양도 지명(DFA)':' 트리플A 강등'));
  }
  let on=r40Count(c,P);
  const il=P.filter(e=>e.lg==='MLB'&&e.c===c&&ovusOnIl(e));
  const why=il.length?'부상자 명단 대체 콜업':lim.active>R40.act?'확대 명단 콜업':'현역 명단 보충 콜업';
  for(let g=0;cur.length<lim.active&&g<8;g++){
    const arm=pit()<tP&&(bat()>=tB||pit()*tB<bat()*tP);
    const need=arm?null:OVUS_IL.pos.find(pos=>!cur.some(p=>!p.p&&p.pos===pos));
    const ok=(e,stay)=>!!e.P===arm&&!e.dfa&&e.ct?.y>0&&ovgmReady(e)&&ovrCanMove(e,'MLB',c)
      &&(r40On40(e)||on<R40.max)&&(!stay||!e.ogMoved||G.day-e.ogMoved>=(e.P?15:10));
    const rank=L=>L.sort((x,z)=>(need?(z.ps===need)-(x.ps===need):0)||r40On40(z)-r40On40(x)||val(z)-val(x)||x.i-z.i);
    let L=rank(farm.filter(e=>ok(e,true)));
    if(!L.length)L=rank(farm.filter(e=>ok(e,false)));
    /* Selection (4b): a minor-league contract clearly better than the best 40-man option is selected; with a full
       40-man the club designates its weakest optioned 40-man player (not a focus pick, not injured) to make room. */
    const off=farm.filter(e=>!r40On40(e)&&!!e.P===arm&&!e.dfa&&e.ct?.y>0&&ovgmReady(e)&&ovrCanMove(e,'MLB',c)&&(!e.ogMoved||G.day-e.ogMoved>=(e.P?15:10)))
      .sort((x,z)=>val(z)-val(x)||x.i-z.i)[0];
    if(off&&L[0]&&r40On40(L[0])&&val(off)>=val(L[0])+OVUS_IL.sel&&(!need||off.ps===need||L[0].ps!==need)){
      if(on>=R40.max){
        const cut=P.filter(x=>x.c===c&&x.lg==='AAA'&&r40On40(x)&&!x.dfa&&!keep.has(String(x.i))&&!ovusOnIl(x)&&ovgmMovable(x)&&val(x)+OVUS_IL.sel<=val(off))
          .sort((x,z)=>val(x)-val(z)||x.i-z.i)[0];
        if(cut&&r40Dfa(cut,'40인 명단 정리 · 마이너 계약 선수 선발')){on--;log.push(cut.n+' 양도 지명(DFA)');farm=farm.filter(x=>x!==cut);}
      }
      if(on<R40.max)L=[off];
    }
    const e=L[0];if(!e)break;
    const was=r40On40(e);
    if(!ovusUp(e,c,why))break;
    if(!was)on++;
    farm=farm.filter(x=>x!==e);
    cur.push({id:e.i,r:e.r,p:!!e.P,role:e.ro,pos:e.ps,e,k:0});
    log.push(e.n+' '+why);
  }
  for(const e of il)if(G.day===ovusIlStart(e))log.unshift(e.n+' 부상자 명단 등재('+e.ij.d+'일)');
  if(log.length){
    const text=log.join(' · ');
    ovgmLog(o,text);
    if(o.user&&/부상자 명단 등재|DFA/.test(text))ovgmNote('MLB',c,'현역 명단·부상자 명단',text); /* the desk log keeps every move; mail only for injuries and designations */
  }
  return log;
}
/* After the regular season the optioned players rejoin the big-league club (the offseason 40-man is the big-league
   reserve list), so the winter roster work (ovrFill, ovrDepth, r40Winter) sees the same club shape as before this rule.
   Only people this rule optioned this season (e.usDown) come back; once per season (G.ovr.fm.usRec). */
/* Org capacity (ovgmWinterRoom) counts a player this rule optioned this season with the big club he returns to. */
const ovusHomeLg=e=>e.lg==='AAA'&&e.usDown===G.year?'MLB':e.lg;
function ovusSeasonRecall(){
  const S=G.ovr?.fm,y=G.year;
  if(!S||S.usRec===y||!ovusLive()||!ovgmRosterMode('MLB')||!ovgmSeason('MLB')||G.day<=ovgmBounds('MLB')[1])return 0;
  S.usRec=y;let n=0;ovusAALines(y); /* 35zm: Double-A season lines */
  for(const e of r40People()){
    if(e.usDown!==y)continue;
    if(e.lg==='AAA'&&e.r40===1&&!e.dfa&&!r40Free(e)&&ovgmMovable(e)&&ovrMove(e,'MLB',e.c,'정규시즌 종료 · 빅리그 40인 복귀')){e.fl='MLB';n++;}
    delete e.usDown;
  }
  if(n){R40_ACT=null;ovgmInvalidate();}
  return n;
}
function ovusRosterDay(){
  ovusSeasonRecall();
  if(!ovusRosterOn())return 0;
  const y=G.year;ovusInjuries(y);
  const lim=ovgmLimits('MLB'),groups=ovsPlateGroups('MLB',y),P=r40People();
  let n=0;
  for(let c=0;c<OVL_C.MLB.length;c++){
    const farm=P.filter(e=>e.lg==='AAA'&&e.c===c&&ovgmMovable(e));
    n+=ovusRosterClub(c,groups[c]||[],farm,lim,P).length;
  }
  if(n){R40_ACT=null;ovgmInvalidate();}
  n+=ovusAADay(); /* 35zm: Triple-A <-> Double-A */
  return n;
}
