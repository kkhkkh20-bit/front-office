/* ===== US Double-A (league parity stage 4b, owner 12-19) =====
   Every MLB organization c gets a Double-A club of OVUS_AA.n people (G.ovr.AA, lg 'AA', club index c, lines at level
   '더블A'). They live outside G.ovr.L, so the world passes that draw main R() per person (ovrNewYear, ovrFill, ovrDepth,
   season close) never see them; everything here runs in withRng(rngHash(...)).
   - Built lazily on the first US-calendar day (ovusLive) of a save that has none: a new game's world is unchanged.
   - Regular season, daily (after the MLB active-roster pass): a Triple-A club below OVUS_AA.lo healthy people promotes
     the best Double-A player of the short side (missing position first); above OVUS_AA.hi it sends its least valuable
     players aged OVUS_AA.young or under who are off the 40-man down to Double-A. Same rule for every club, the user's
     included (AAA focus picks are kept).
   - Season lines: after the regular season each Double-A player who spent the whole season there gets a projected
     line (ovrLine at level 더블A) for call-up decisions and the MLE view; a stint at Triple-A keeps its own line.
   - New season (first US day of a year): age, development, contracts; released players leave the world (not archived);
     each club is refilled to OVUS_AA.n with young players.
   Off during world build and outside the US calendar. Old saves: built on their next US day, deterministic. */
const OVUS_AA={v:1,n:28,lo:28,hi:30,young:27,keep:6,lv:'더블A',gap:3}; /* gap: one level below Triple-A (LEAGUE_LV st values of the two levels are not on one scale) */
const ovusAASt=()=>wpsSt('AAA')-OVUS_AA.gap;
const ovusAA=()=>Array.isArray(G?.ovr?.AA)?G.ovr.AA:[];
const ovusAAClub=c=>ovusAA().filter(e=>e.c===c);
function ovusAAMake(c,role,used,ids,y){
  const e=ovrMake('AAA',c,role,used,ids);
  e.lg='AA';for(const k in e.r)e.r[k]=Math.round(clamp(e.r[k]-OVUS_AA.gap,20,80)*10)/10;
  e.a=ri(19,25);delete e.bd;bdSetW(e);
  e.t='p';e.dp=e.a<=22?2:1;
  e.pt=Math.round(clamp(wpsOvr(e)+rnd(2,10),20,80)*10)/10;
  e.ct={y:ri(1,4),amt:ri(3,12),mi:1};e.aaYr=y;
  return e;
}
function ovusAABuild(){
  const S=G.ovr;if(!S||Array.isArray(S.AA))return 0;
  S.AA=[];S.aaY=G.year;
  const used=ovrNames(),ids=ovrIds(),y=G.year;
  for(let c=0;c<OVL_C.MLB.length;c++)withRng(rngHash('ovus-aa-build',y,c),()=>{
    for(const [role,n] of OVR_SLOTS)for(let k=0;k<n;k++)S.AA.push(ovusAAMake(c,role,used,ids,y));
  });
  return S.AA.length;
}
/* New season: age, growth, contracts, releases, refill. Once a year (G.ovr.aaY). */
function ovusAAYear(){
  const S=G.ovr,y=G.year;if(!S||!Array.isArray(S.AA)||S.aaY>=y)return 0;
  S.aaY=y;let n=0;
  withRng(rngHash('ovus-aa-year',y,S.AA.length,S.nid||0),()=>{
    const keep=[];
    for(const e of S.AA){
      delete e.aaF;
      if(e.aaYr!==y){
        e.aaYr=y;e.a++;
        const o=wpsOvr(e),grow=e.a<=22?1.4:e.a<=25?.8:e.a<=28?0:-.8,up=e.a<=26?Math.min(Math.max(0,(e.pt||o)-o),rnd(0,1.6)):0,z=N(0,.5);
        for(const k in e.r)e.r[k]=Math.round(clamp(e.r[k]+grow+up+z,20,80)*10)/10;
        e.pt=Math.max(e.pt||0,wpsOvr(e));e.dp=e.a<=22?2:1;
        if(e.ct)e.ct.y--;
      }
      const o=wpsOvr(e),weak=o<ovusAASt()-wpsSd('AAA')*1.2;
      if(e.a>=30||e.ct?.y<=0&&(e.a>=27||weak)){n++;continue;}
      if(e.ct?.y<=0)e.ct={y:ri(1,3),amt:ri(3,12),mi:1};
      keep.push(e);
    }
    S.AA=keep;
    const used=ovrNames(),ids=ovrIds();
    for(let c=0;c<OVL_C.MLB.length;c++){
      const club=S.AA.filter(e=>e.c===c);
      if(club.length>OVUS_AA.n){
        const out=new Set(club.slice().sort((a,b)=>wpsOvr(a)-wpsOvr(b)+(b.a-a.a)*.3||a.i-b.i).slice(0,club.length-OVUS_AA.n));
        S.AA=S.AA.filter(e=>!out.has(e));n+=out.size;
      }
      const have={};let m=0;for(const e of S.AA)if(e.c===c){const k=ovrRole(e);have[k]=(have[k]||0)+1;m++;}
      for(const [role,k0] of OVR_SLOTS)for(let k=have[role]||0;k<k0&&m<OVUS_AA.n;k++,m++)S.AA.push(ovusAAMake(c,role,used,ids,y));
      for(let k=0;m<OVUS_AA.n;k++,m++)S.AA.push(ovusAAMake(c,OVR_SLOTS[k%OVR_SLOTS.length][0],used,ids,y));
    }
  });
  return n;
}
/* After the regular season: a projected Double-A line for each player who spent the whole season there. Once a season. */
function ovusAALines(y=G.year){
  const S=G.ovr;if(!S||!Array.isArray(S.AA)||S.aaL>=y)return 0;
  S.aaL=y;let n=0;
  for(const e of S.AA){
    if(e.aaF!=null||e.aaYr!==y||(e.L||[]).some(l=>l.y===y&&l.lvl===OVUS_AA.lv))continue;
    const l=withRng(rngHash('ovus-aa-line',e.i,y),()=>ovrLine(e,y,1));l.c=e.c;l.lvl=OVUS_AA.lv;
    (e.L=e.L||[]).push(l);if(e.L.length>OVUS_AA.keep)e.L.splice(0,e.L.length-OVUS_AA.keep);n++;
  }
  return n;
}
function ovusAAUp(e,c,why){
  const S=G.ovr,y=G.year,i=S.AA.indexOf(e);if(i<0||!OVL_C.AAA[c])return false;
  S.AA.splice(i,1);
  e.lg='AAA';e.c=c;e.fl='AAA';e.osf=ovlFrac(y);e.osn=(e.osn||0)+1;delete e.ose;delete e.kop;delete e.aaF;
  e.cu=withRng(rngHash('ovus-aa-up',e.i,y,G.day),()=>ovrLine(e,y,1));e.cu.stint=e.osn;
  (e.moves=e.moves||[]).push({y,d:G.day,from:'AA',fc:c,to:'AAA',tc:c,why});if(e.moves.length>12)e.moves.splice(0,e.moves.length-12);
  e.ogMoved=G.day;S.L.push(e);delete S.lineups;
  return true;
}
function ovusAADown(e,c,why){
  const S=G.ovr,y=G.year,i=S.L.indexOf(e);if(i<0||e.lg!=='AAA'||r40On40(e))return false;
  const f=ovlFrac(y);if(e.cu)ovrSaveObserved(e,f);
  if(G.ovgm)ovgmUnassign('AAA',e.c,[e.i]);
  S.L.splice(i,1);
  delete e.cu;delete e.osf;delete e.ose;delete e.r40;
  e.lg='AA';e.c=c;e.fl='AA';e.aaF=f;e.aaYr=y;e.ogMoved=G.day;
  (e.moves=e.moves||[]).push({y,d:G.day,from:'AAA',fc:c,to:'AA',tc:c,why});if(e.moves.length>12)e.moves.splice(0,e.moves.length-12);
  S.AA.push(e);delete S.lineups;
  return true;
}
function ovusAAClubDay(c,pool,lim){
  const o=ovgmSlot('AAA',c);if(!o)return [];
  const val=e=>ovgmClubValue(e,o),keep=new Set(Object.values(o.focus||{}).map(String)),log=[];
  let cur=pool.slice();
  const pit=()=>cur.filter(p=>p.p).length,bat=()=>cur.length-pit(),tP=lim.pitch,tB=lim.active-lim.pitch;
  for(let g=0;cur.length<OVUS_AA.lo&&g<6;g++){
    const arm=pit()<tP&&(bat()>=tB||pit()*tB<bat()*tP),need=arm?null:OVUS_IL.pos.find(pos=>!cur.some(p=>!p.p&&p.pos===pos));
    const L=ovusAAClub(c).filter(e=>!!e.P===arm).sort((x,z)=>(need?(z.ps===need)-(x.ps===need):0)||val(z)-val(x)||x.i-z.i);
    const e=L[0];if(!e||!ovusAAUp(e,c,'더블A에서 트리플A 승격'))break;
    cur.push({id:e.i,r:e.r,p:!!e.P,role:e.ro,pos:e.ps,e,k:0});log.push(e.n+' 트리플A 승격');
  }
  for(let g=0;cur.length>OVUS_AA.hi&&g<12;g++){
    const arm=pit()>tP?true:bat()>tB?false:pit()>=bat();
    const lone=p=>!p.p&&OVUS_IL.pos.includes(p.pos)&&!cur.some(q=>q!==p&&!q.p&&q.pos===p.pos);
    const L=cur.filter(p=>p.k===0&&p.e.a<=OVUS_AA.young&&!p.e.usDown&&!keep.has(String(p.id))&&!lone(p)&&!r40On40(p.e)&&ovgmMovable(p.e))
      .sort((x,z)=>(!!z.p===arm)-(!!x.p===arm)||val(x.e)-val(z.e)||x.id-z.id); /* the fuller side first, else the other */
    const e=L[0]?.e;if(!e||!ovusAADown(e,c,'트리플A 정원 · 더블A 강등'))break;
    cur=cur.filter(p=>p.e!==e);log.push(e.n+' 더블A 강등');
  }
  if(log.length)ovgmLog(o,log.join(' · '));
  return log;
}
function ovusAADay(){
  if(!ovusRosterOn())return 0;
  ovusAABuild();ovusAAYear();
  const y=G.year,lim=ovgmLimits('AAA'),groups=ovsPlateGroups('AAA',y);let n=0;
  for(let c=0;c<OVL_C.AAA.length;c++)n+=ovusAAClubDay(c,groups[c]||[],lim).length;
  if(n)ovgmInvalidate();
  return n;
}
