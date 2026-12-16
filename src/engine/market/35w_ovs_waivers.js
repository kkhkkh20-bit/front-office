/* Roster decisions in a major league organization belong to the parent.
   Minor players already on the 40-man keep their contract and option history.
   Staff-led protection, a user request and a waiver all share the same places. */
function ovgmFortyReady(e,c){
  return r40Big(e)&&e.c===c&&ovgmMovable(e);
}
function ovgmFortyAction(c,id,add){
  if(!ovgmAllowed('MLB',c,false))return '상위 구단의 단장만 40인 명단을 정할 수 있습니다.';
  const e=wpsGet(id);
  if(!ovgmFortyReady(e,c)||add===r40On40(e))return '현재 소속과 계약, 40인 등록 여부를 확인해 주세요.';
  if(!G.ovr?.fm)return '첫 주의 명단을 확정한 뒤 변경할 수 있습니다.';
  if(add){
    if(e.lg!=='AAA'||r40Count(c)+ovgmHeld('MLB',c).spots>=R40.max)return '40인 명단에 빈자리가 없습니다.';
    if((e.opy||[]).length>=R40.opt&&!e.opy.includes(r40OptY()))return '옵션을 모두 사용한 선수입니다.';
    e.r40=1;e.fl='AAA';
    ovgmLog(ovgmSlot('MLB',c),e.n+' · 40인 명단 등록');
    r40News(e,e.n+', '+ovlNm('MLB',c)+' 40인 보호 명단 추가',4);
  }else{
    if(e.lg==='MLB'&&r40Active(c).has(String(e.i)))return '기용 명단에서 먼저 제외해 주세요.';
    if(!r40Dfa(e,'단장 결정'))return '이미 신분이 달라졌습니다.';
  }
  ovgmInvalidate();return '';
}
function ovgmClaimWhy(c,e,P){
  if(!e?.dfa||e.dfa.c===c||!r40Big(e)||r40Free(e)||e.faK!=null||ovgmDomesticHold(e))return '영입 신청 대상이 아닙니다.';
  if(r40Count(c,P)+ovgmHeld('MLB',c).spots>=R40.max)return '40인 명단에 빈자리가 없습니다.';
  if(!ovgmFinance(ovgmEmployer(e),c).fits(e.ct?.amt||0))return '계약을 승계할 연봉 예산이 부족합니다.';
  return '';
}
function ovgmClaim(c,id,want){
  if(!ovgmAllowed('MLB',c,false))return '상위 구단의 단장만 영입을 신청할 수 있습니다.';
  const e=wpsGet(id);
  if(!e?.dfa||e.dfa.c===c||G.day>=e.dfa.d+R40.dfaD)return '웨이버 영입 신청 기간을 확인해 주세요.';
  const claims=e.dfa.claims||[];
  if(claims.includes(c)===want)return '이미 처리된 신청입니다.';
  if(want){
    const why=ovgmClaimWhy(c,e);if(why)return why;
    e.dfa.claims=claims.concat(c);
  }else e.dfa.claims=claims.filter(k=>k!==c);
  ovgmLog(ovgmSlot('MLB',c),e.n+' 웨이버 영입 '+(want?'신청':'철회'));
  return '';
}
function ovgmWaiverResult(e,dfa,outcome){
  const o=ovgmSlot('MLB',dfa.c);
  if(!o||!ovgmLive())return;
  const text=e.n+' · '+(outcome==='claim'?ovlNm('MLB',e.c)+' 웨이버 영입':outcome==='rel'?'웨이버 통과 후 방출':'웨이버 통과 후 산하 구단 이관');
  ovgmLog(o,text);
  if(outcome==='claim')ovgmLog(ovgmSlot('MLB',e.c),text);
  const j=ovgmJob();
  if(j?.lg==='MLB'&&(j.c===dfa.c||dfa.claims?.includes(j.c)))ovgmNote('MLB',j.c,'웨이버 결과',text);
  ovgmInvalidate();
}
function ovgmWaiversDue(){
  if(!G.ovr?.fm)return;
  const P=r40People();
  for(const e of P)if(e.dfa&&G.day-e.dfa.d>=R40.dfaD)r40Resolve(e,P);
}
