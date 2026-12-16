/* Drafted players have four development seasons after selection. They join
   the compact roster through the same contract, payroll and place checks
   as other additions. A filled vacancy reuses its allocated roster ID. */
function ovgmProspects(lg,c){
  const dest=ovgmAcademy(lg),o=ovgmOffice(dest,c);
  const goal=o?.policy==='win'?.3:o?.policy==='youth'?.65:.5;
  const rows=[];
  for(const d of ovgmDrafts(lg)){
    if(G.year>d.y+4||!d.done)continue;
    const people=ovgmClass(d);
    let progress=0;
    // A new hire can influence the next offseason, never previous years.
    for(let year=d.y;year<G.year;year++){
      const coach=ovgmCoach(dest,c,'dev',year);
      progress+=clamp(1.6+(coach.grow-50)*.035,.9,2.5);
    }
    for(const pick of d.picks){
      if(pick.c!==c||pick.id)continue;
      const player=people[pick.x];
      const amount={AAA:8,NPB:12,CPBL:4}[dest]+Math.max(0,4-pick.r);
      const skill=Math.min(player.ceiling,Math.round(player.skill+progress));
      const score=skill*(1-goal)+player.ceiling*goal;
      rows.push({d,pick,player,amount,skill,score,progress,lg:dest,c});
    }
  }
  return rows.sort((a,b)=>(b.pick.first||0)-(a.pick.first||0)||b.score-a.score||a.pick.r-b.pick.r||a.d.y-b.d.y);
}
function ovgmRookiePriority(lg,c,y,x){
  if(!ovgmAllowed(lg,c,false))return '담당 구단 소속 신인만 선택할 수 있습니다.';
  const rows=ovgmProspects(lg,c),q=rows.find(r=>r.d.y===y&&r.pick.x===x);
  if(!q)return '이미 등록했거나 육성 기간이 끝났습니다.';
  const on=!q.pick.first;
  for(const row of rows)delete row.pick.first;
  if(on)q.pick.first=1;
  ovgmLog(ovgmSlot(lg,c),q.player.n+' · 우선 등록 '+(on?'지정':'해제'));return '';
}
function ovgmRookiePlayer(q,id,winter){
  const {d,pick,player:p,lg,c,skill,amount}=q;
  return withRng(rngHash('rookie',d.seed,p.x),()=>{
    const e={
      i:id,n:p.n,na:FN[p.nat].nat,o:WPS_REG[p.nat],lg,c,t:'p',P:+p.P,a:p.a+G.year-d.y,
      r:wpsRat(p.P,p.P?null:p.pos,p.P?p.pos:null,skill),L:[],rr:1,dp:2,pt:p.ceiling,
      th:p.hand,bt:p.bat,ct:{y:3,amt:amount},ogLock:G.year,ogEnd:G.year+(winter?3:2),
      ogDraft:{y:d.y,lg:d.lg,c,r:pick.r,x:p.x,...(lg==='NPB'&&p.a>18?{jpAdult:1}:{})}
    };
    if(p.P)e.ro=p.pos;else e.ps=p.pos;
    if(lg==='AAA')e.ct.mi=1;
    bdSetW(e);
    pick.id=id;pick.join=G.year+(winter?1:0);delete pick.first;
    const event=p.n+' · '+d.y+'년 '+pick.r+'순위 신인 등록';
    ovgmLog(ovgmSlot(lg,c),event);
    if(lg==='AAA')ovgmLog(ovgmSlot('MLB',c),event+' (산하 구단)');
    return e;
  });
}
function ovgmRookieQuote(lg,c,y,x,space=ovgmWinterRoom(ovgmAcademy(lg),c)){
  const q=ovgmProspects(lg,c).find(row=>row.d.y===y&&row.pick.x===x);
  if(!q)return null;
  q.why=!ovgmWindow(q.lg)?'등록 기한 종료':space.room<1?'선수단 정원 마감':!space.fin.fits(q.amount)?'연봉 예산 부족':'';
  return q;
}
function ovgmRookieSign(lg,c,y,x,ai=false){
  if(!ovgmAllowed(lg,c,ai))return '담당 구단 신인만 등록할 수 있습니다.';
  const q=ovgmRookieQuote(lg,c,y,x);
  if(!q||q.why)return q?.why||'이미 등록했거나 육성 기간이 끝났습니다.';
  const ids=ovrIds(),S=G.ovr;
  let id=Math.max(OVR.nid0,S.nid||0);
  while(ids.has(String(id)))id++;
  const e=ovgmRookiePlayer(q,id,S.y>=G.year);
  S.nid=id+1;S.L.push(e);ovgmInvalidate();return '';
}
function ovgmRookieCount(lg,c,start){
  return ovgmDrafts(lg).reduce((n,d)=>n+d.picks.filter(p=>p.c===c&&p.join>=start).length,0);
}
// Before generating anonymous depth, give the club's own unsigned class
// first refusal on an actual vacancy. This cannot add another roster place.
function ovgmRookieFill(base,y,role){
  const {lg,c}=base;
  if(!ovgmLive()||y!==G.year||G.ovr.y!==y||!['AAA','NPB','CPBL'].includes(lg)
    ||!G.ovgm?.drafts||ovgmRookieCount(lg,c,y+1)>=2)return base;
  const all=ovgmProspects(lg,c);
  if(role&&all[0]?.pick.first&&all[0].player.pos!==role&&ovgmRookieCount(lg,c,y+1))return base;
  const rows=all.filter(q=>!role||role===q.player.pos);
  if(!rows.length)return base;
  const fin=ovgmFinance(lg,c),q=rows.find(row=>fin.fits(row.amount));
  return q?ovgmRookiePlayer(q,base.i,true):base;
}
function ovgmRookieSpring(){
  if(!G.ovgm?.drafts||G.ovgm.spring===G.year||G.day>ovgWin()[0])return;
  G.ovgm.spring=G.year;
  for(const lg of ['AAA','NPB','CPBL'])for(let c=0;c<OVL_C[lg].length;c++){
    const enrolled=ovgmRookieCount(lg,c,G.year),q=ovgmProspects(lg,c)[0];
    if(!q||enrolled>=2||enrolled&&!q.pick.first)continue;
    // The parent's priority also applies if a new GM took over the affiliate.
    const j=ovgmJob(),via=j&&ovgmDraftTeam(q.d,j)===c?j.lg:lg;
    if(!ovgmRookieSign(via,c,q.d.y,q.pick.x,!ovgmOwn(via,c))&&ovgmOwn(via,c))
      ovgmNote(via,c,'신인 선수단 등록',ovlNm(lg,c)+'에 '+q.player.n+' 선수를 등록했습니다. 드래프트에서 육성 명단을 확인하세요.');
  }
}
