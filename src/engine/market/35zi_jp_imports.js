/* The organization, first team and game bench are three different lists.
   Registration days belong to the player, even after a trade. Historical
   lines lack transactions, so only the opening balance is estimated. */
const OVJP_YEAR=145,OVJP_DOMESTIC=8*OVJP_YEAR,OVJP_ORG=70;
const ovjpLive=()=>!!G?.ovgm&&G.ovgm.jpYear===G.year&&ovgmLive();
function ovjpPrior(e,y){
  const years=new Map();
  let first=y;
  for(const row of e.L||e.lines||[]){
    if(!Number.isInteger(row.y)||row.y>=y)continue;
    first=Math.min(first,row.y);
    for(const h of ovsParts(row)){
      if(ovsPlateKey(h.lvl||h.l)!=='NPB'||!(h.pa||h.outs||h.g))continue;
      const n=h.g||(h.outs?Math.ceil(h.outs/(e.ro==='SP'?15:3)):Math.ceil(h.pa/4));
      years.set(row.y,(years.get(row.y)||0)+n);
    }
  }
  const days=sum([...years.values()].map(n=>Math.min(OVJP_YEAR,Math.ceil(n*(e.P?(e.ro==='SP'?6:3):1.2)))));
  // Compact histories only keep a handful of lines. Extrapolate established
  // domestic veterans from actual playing time, never a new foreign signing.
  if(e.na!=='일본'||e.ogDraft||!years.has(first)||!Number.isFinite(e.a))return days;
  const missing=clamp(e.a-23-(y-first),0,9);
  return days+Math.round(days/years.size*missing);
}
function ovjpBegin(){
  if(G.ovl.NPB.cur?.gm?.jpCal&&!ovjpLive()){
    G.ovgm.jpYear=G.year;
    for(const e of ovgmCompact())if(e.lg==='NPB')e.jp??={days:ovjpPrior(e,G.year)};
  }
  ovjfTick(); /* 35zo: prepare the year before replaying games; close after replay */
}
function ovjpLocal(e){
  return e?.ogDraft?.lg==='NPB'||e?.jp?.days>=OVJP_DOMESTIC;
}
// A domestic draftee's route matters only on the first filing. After a
// declaration the four-year clock is independent of lifetime import status.
function ovjpRight(e){
  if(e.na!=='일본'&&!ovjpLocal(e))return '외국인 계약';
  const days=e.jp?.days??ovjpPrior(e,G.year);
  if(e.jp?.filed!=null)return days-e.jp.filed>=4*OVJP_YEAR?'해외 FA':'구단 보유';
  const first=e.ogDraft?.jpAdult?7:8;
  return days>=9*OVJP_YEAR?'해외 FA':days>=first*OVJP_YEAR?'국내 FA':'구단 보유';
}
function ovjpLabel(e){
  const d=e.jp?.days??ovjpPrior(e,G.year);
  return '등록 '+Math.floor(d/OVJP_YEAR)+'년 '+d%OVJP_YEAR+'일 · '+ovjpRight(e);
}
function ovjpOpenDate(last){
  // Filing opens the next day for seven business days. Publication is
  // the following day and talks with other clubs begin one day later.
  let d=last,n=0;
  while(n<7){
    const {m,d:date,w}=dobj(++d);
    if(w===0||w===6||m===11&&(date===3||date===4&&w===1))continue;
    n++;
  }
  return d+2;
}
function ovjpCredit(p,y){
  const e=p.e;
  if(!e)return;
  const s=e.jp??={days:ovjpPrior(e,y)};
  if(s.y!==y){s.y=y;s.d=0;}
  if(s.d<OVJP_YEAR){s.d++;s.days++;}
}
function ovjpUntil(p,y=G.year){
  const cur=G?.ovl?.NPB?.cur;
  return cur?.y===y?cur.gm?.jpOff?.[p.id]||0:0;
}
function ovjpRegister(gm,y,d){
  if(!gm.jpCal||!ovjpLive()||gm.jpDay>=d)return;
  ovjfBefore(y,d); /* 35zo: injury and form swaps with the farm before the day's registration */
  const groups=ovsPlateGroups('NPB',y),off=gm.jpOff??={};
  const prev=gm.jpRoster||[],next=[],nextClub={};
  for(const id in off)if(off[id]<=d)delete off[id];
  for(const [c,group] of groups.entries()){
    const {registered}=ovgmSelect('NPB',c,group,d,y);
    for(const p of registered){
      next.push(p.id);nextClub[p.id]=c;ovjpCredit(p,y);
    }
  }
  const seen=new Set(next);
  for(const id of prev)if(!seen.has(id))off[id]=d+10;
  ovjfRegCount(prev,next,gm.jpRosterClub,nextClub); /* 35zo: attribute removals to the previous club */
  gm.jpRoster=next;gm.jpRosterClub=nextClub;gm.jpDay=d;
  ovjfPlay(y,d,groups); /* 35zo: the farm games of the day */
}
/* Organization places held outside the upper squad: our league's players on loan abroad and the 지배하 farm people (35zo). */
function ovjpAbroad(c){
  return (G.abroad||[]).filter(a=>!a.back&&a.end==null&&ovlKey(a.lg)==='NPB'&&
    (a.ci??ovlIdx(a.lg,a.club))===c).length+ovjfHeld(c);
}

/* The former club must already have released the player. Do not recruit
   from the waiver wire, the 40-man roster, or an active domestic process. */
function ovjpFree(e){
  return r40Big(e)&&!!e.rel&&e.fa&&e.ct?.y===0&&!e.dfa&&!r40On40(e)&&e.faK==null&&
    !G.players?.[e.i]&&!ovgmDomesticHold(e)&&!ovrOpportunityActive(e)&&!ovgmListed(e)&&
    ovgmImport({e,id:e.i},ovgmLimits('NPB'));
}
function ovjpCandidates(){
  return ovjpLive()&&ovgmWindow('NPB')?r40People().filter(ovjpFree):[];
}
function ovjpQuote(c,e,space){
  if(!ovjpLive()||!ovgmWindow('NPB')||!ovgmValid('NPB',c)||!ovjpFree(e))return null;
  const {room,fin}=space||ovgmWinterRoom('NPB',c);
  const amt=Math.round(clamp((wpsOvr(e)-48)*25,45,600)),years=e.a<30?2:1;
  const why=room<1?'지배하 선수 정원 마감':!fin.fits(amt)?'연봉 예산 부족':'';
  return {e,amt,years,why,token:[e.i,e.rel.d,amt,years].join('.')};
}
function ovjpSign(c,token,ai=false){
  const lg='NPB';
  if(!ovgmAllowed(lg,c,ai))return '담당 구단에서만 영입할 수 있습니다.';
  const e=wpsGet(+String(token).split('.')[0]),q=ovjpQuote(c,e);
  if(!q||q.token!==token)return '선수의 소속이나 계약 조건이 달라졌습니다.';
  if(q.why)return q.why;
  const active=G.ovr.y<G.year,why='자유계약 · 일본 구단 입단';
  if(active)ovrCommitMove(e,lg,c,why);
  else ovrSeasonMove(e,lg,c,why);
  e.ct={amt:q.amt,y:q.years};e.ogLock=G.year;e.ogEnd=G.year+q.years-(active?1:0);
  delete e.fa;delete e.rel;delete e.r40;delete e.mlbContract;delete e.mlbRelease;delete e.outr;
  ovgmLog(ovgmSlot(lg,c),e.n+' 외국인 영입 · '+q.years+'년, 연 '+q.amt+'만 달러');
  ovgmInvalidate();
  return '';
}
function ovjpRecruitAI(c,o,players,candidates){
  if(o.user||!candidates.length)return false;
  const roster=players.filter(e=>e.c===c&&e.lg==='NPB'&&!e.fa&&!e.dfa);
  const imports=roster.filter(e=>ovgmImport({e,id:e.i},ovgmLimits('NPB')));
  if(imports.length>=5||r40H('jp-offer',G.year,Math.floor(G.day/7),c)>.3)return false;
  const value=e=>ovgmClubValue(e,o)-2*imports.filter(p=>p.P===e.P).length;
  const space=ovgmWinterRoom('NPB',c,players);
  const q=candidates.filter(e=>G.day-e.rel?.d>=7&&value(e)>=wpsSt('NPB')-3)
    .sort((a,b)=>value(b)-value(a)||a.i-b.i).map(e=>ovjpQuote(c,e,space)).find(q=>q&&!q.why);
  return !!q&&!ovjpSign(c,q.token,true);
}
