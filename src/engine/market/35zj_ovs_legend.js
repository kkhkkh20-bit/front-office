/* ===== Franchise protection by league style abroad (owner 12-16, extended 12-18) =====
 Domestic legends (29f) are unchanged. Overseas compact players:
 - Japan (NPB), strongest: a star the club raised himself (Japanese or drafted there, never joined from another club,
   OVLEG.jpYs+ seasons there, regular-starter level: ovlegStarLine) is the club's symbol and practically never traded. A hash roll per player
   and season opens a trade in only OVLEG.jpTrade of seasons. He leaves by FA or posting (existing paths). 12-18: the club also
   never trims him in the season-end depth cut (35g ovrDepth) and extends his deal first (35t ovgmWeek).
 - US majors (MLB), weakest: no club protection; trades, trims and extensions stay market-driven, and at the deadline each
   bottom-third club sells a veteran to a contender in OVLEG.usSell of weeks (35g, 12-18). The player may refuse a trade:
   10-and-5 rights (OVLEG.usYs+ service years, OVLEG.usClub+ seasons at his club) or the no-trade clause of a big guaranteed
   contract (12-18: the top OVLEG.ntcTop band of the league's guaranteed salaries this season, at least OVLEG.ntcMin, in units of
   10,000 dollars). Consent per player, season and destination (withRng on a hash, no main RNG) from existing factors:
   the destination's record against his club's (contender), a ring chance for a veteran, playing time (a player in the lower half of his
   league by rating is less content where he is) and a return to a club he played for before.
 - Triple-A, Taiwan and Mexico: unchanged.
 Same rule for the user's office and AI clubs on every trade path: ovgmTradeQuote (custom offers, AI invites, acceptance),
 ovgmTradeOptions (quick suggestions, weekly AI) and the legacy deadline trade (35g). Pure: no main RNG, nothing stored,
 off while the new-game world is built. */
const OVLEG={jpYs:5,jpTop:.25,jpTrade:.03,usYs:10,usClub:5,usSell:.5,ntcTop:.05,ntcMin:1000,
  yes:{base:15,up:30,down:6,ring:15,ringAge:32,ringWp:.55,bench:15,benchTop:.5,back:15,max:85}};
/* one line on the difference between leagues, shown with every protection label */
const OVLEG_HELP='리그마다 다릅니다: 일본 리그는 구단이 키운 스타를 거의 트레이드하지 않고 FA·포스팅으로만 보내며, 국내 리그는 구단 레전드·프랜차이즈 선수를 지키고, 미국 리그는 트레이드가 흔한 대신 10-5 거부권과 상위 연봉 계약의 트레이드 거부 조항이 있습니다.';
let OVLEG_OFF=0; /* test switch: 1 restores the old behaviour */
const ovlegStyle=lg=>lg==='NPB'||lg==='JF'?'jp':lg==='MLB'?'us':''; /* 12-19: a raised star sent to his club's farm (35zo 'JF') keeps the Japan-style protection */
const ovlegOrg=lg=>lg==='AAA'?'MLB':lg==='JF'?'NPB':lg; /* one organization: US majors + Triple-A, Japan first team + farm (same club index) */
let _ovlegC=null;
function ovlegCache(){ const k=G.year+':'+G.day; if(!_ovlegC||_ovlegC.g!==G||_ovlegC.k!==k)_ovlegC={g:G,k,m:new Map(),wp:new Map(),yes:new Map(),ntc:null,st:new Map()}; return _ovlegC; }
/* the latest season he joined his current organization from another club or league; null when he came up there */
function ovlegJoin(e){
  const org=ovlegOrg(e.lg); let y=null;
  const up=v=>{ if(Number.isInteger(v))y=y==null?v:Math.max(y,v); };
  for(const m of e.moves||[])if(ovlegOrg(m.to)===org&&m.tc===e.c&&(ovlegOrg(m.from)!==org||m.fc!==e.c))up(m.y);
  for(const row of e.L||[])for(const h of ovsParts(row)){
    const k=ovlKey(h.lvl||h.l); if(!k)continue;
    if(ovlegOrg(k)!==org||h.c!=null&&h.c!==e.c)up(row.y);
  }
  if(e.ogDraft&&(ovlegOrg(e.ogDraft.lg)!==org||e.ogDraft.c!==e.c))up(e.ogDraft.y);
  return y;
}
/* service years in his league (NPB registration years, MLB service years) */
function ovlegLgYears(e){
  const s=ovlegStyle(e.lg);
  if(s==='jp')return Math.floor((e.jp?.days??ovjpPrior(e,G.year))/OVJP_YEAR);
  if(s==='us')return Math.floor((e.us?.s??ovusPrior(e,G.year))/OVUS_YEAR);
  return 0;
}
/* the big-contract line of the US majors today: the top OVLEG.ntcTop band of guaranteed major-league salaries */
function ovlegNtcLine(){
  const C=ovlegCache(); if(C.ntc!=null)return C.ntc;
  const a=[...(G.wps?.L||[]),...(G.ovr?ovrAll():[])].filter(e=>e&&e.lg==='MLB'&&!e.ret&&!e.out&&e.ct?.y>0&&!e.ct.mi&&Number.isFinite(e.ct.amt)).map(e=>e.ct.amt).sort((x,y)=>y-x);
  const k=Math.max(1,Math.floor(a.length*OVLEG.ntcTop));
  return C.ntc=Math.max(OVLEG.ntcMin,a.length?a[Math.min(a.length,k)-1]:0);
}
/* does a new guaranteed deal of `amt` in league lg carry the no-trade clause (US style, top-salary line) */
const ovlegNtcFor=(lg,amt)=>!OVLEG_OFF&&!WORLD_BUILD&&!!G.ovr&&ovlegStyle(lg)==='us'&&(amt||0)>=ovlegNtcLine();
/* regular-starter level of a league today: the top OVLEG.jpTop of its active organization players by rating.
   12-18: the fixed league line (wpsSt) moves from the start-world scale to the raised scale after the first preseason,
   which left 2 of 47 raised stars in Japan; a share of the league stays steady across seasons. */
function ovlegStarLine(lg,q=OVLEG.jpTop){
  const C=ovlegCache(),k=lg+':'+q; if(C.st.has(k))return C.st.get(k);
  const a=[...(G.wps?.L||[]),...(G.ovr?ovrAll():[])].filter(e=>e&&e.lg===lg&&!e.ret&&!e.out).map(wpsOvr).sort((x,y)=>y-x);
  const v=a.length?a[Math.max(0,Math.floor(a.length*q)-1)]:Infinity; C.st.set(k,v); return v;
}
/* {star, veto:'105'|'ntc'|'', ly, cy} for one compact player today */
function ovlegInfo(e){
  const none={star:false,veto:'',ly:0,cy:0};
  if(OVLEG_OFF||WORLD_BUILD||!e||!G.ovr)return none;
  const s=ovlegStyle(e.lg); if(!s||e.ret||e.out)return none;
  const C=ovlegCache(), sig=[e.lg,e.c,e.ct?.y,e.ct?.amt,e.ct?.mi?1:0,(e.moves||[]).length,e.fa?1:0,e.dfa?1:0,e.us?.s,e.jp?.days].join(':'), c=C.m.get(e.i);
  if(c&&c.sig===sig)return c.v;
  const ly=ovlegLgYears(e), j=ovlegJoin(e), cy=j==null?(e.ogDraft?G.year-e.ogDraft.y:ly):G.year-j;
  const v={star:false,veto:'',ly,cy};
  if(s==='jp')v.star=(e.na==='일본'||e.ogDraft?.lg==='NPB')&&j==null&&cy>=OVLEG.jpYs&&wpsOvr(e)>=ovlegStarLine('NPB');
  else if(e.ct?.y>0&&!e.ct.mi&&!e.fa&&!e.dfa)v.veto=ly>=OVLEG.usYs&&cy>=OVLEG.usClub?'105':(e.ct.amt||0)>=ovlegNtcLine()?'ntc':'';
  C.m.set(e.i,{sig,v}); return v;
}
const ovlegJpOpen=e=>rngHash('ovleg-jp',G.year,e.i)%1000<OVLEG.jpTrade*1000;
function ovlegWp(lg,c){
  const C=ovlegCache(), k=lg+':'+c; if(C.wp.has(k))return C.wp.get(k);
  let v=.5; try{ const r=ovlTeamRec(lg,c,G.year); if(r&&r.w+r.l>0)v=r.w/(r.w+r.l); }catch(x){}
  C.wp.set(k,v); return v;
}
/* did he play for club `to` of his organization before (a return to an old club) */
function ovlegBeen(e,to){
  const org=ovlegOrg(e.lg);
  if((e.moves||[]).some(m=>ovlegOrg(m.from)===org&&m.fc===to))return true;
  for(const row of e.L||[])for(const h of ovsParts(row)){ const k=ovlKey(h.lvl||h.l); if(k&&ovlegOrg(k)===org&&h.c===to)return true; }
  return !!(e.ogDraft&&ovlegOrg(e.ogDraft.lg)===org&&e.ogDraft.c===to);
}
/* consent of a veto player for a move to club `to`: {p (percent), up:[reasons for], down:[reasons against]} */
function ovlegMood(e,to){
  const Y=OVLEG.yes,w0=ovlegWp(e.lg,e.c),w1=ovlegWp(e.lg,to),up=[],down=[];
  let p=Y.base;
  if(w1>w0+.02){ p+=Y.up; up.push('성적이 더 좋은 팀'); }
  if(e.a>=Y.ringAge&&w1>=Y.ringWp&&w1>w0){ p+=Y.ring; up.push('은퇴 전 우승 기회'); }
  if(wpsOvr(e)<ovlegStarLine(e.lg,Y.benchTop)){ p+=Y.bench; up.push('출전 기회'); } else down.push('지금 팀의 주전 자리에 만족');
  if(ovlegBeen(e,to)){ p+=Y.back; up.push('옛 구단 복귀'); }
  if(w1<w0-.02){ p=Math.min(p,Y.down); down.unshift('지금 팀보다 성적이 낮은 팀'); }
  return {p:Math.max(1,Math.min(Y.max,p)),up,down};
}
/* does a veto player agree to go to club `to` this season */
function ovlegYes(e,to){
  if(to==null)return false;
  const C=ovlegCache(),k=[e.i,to,e.c,e.a,(e.moves||[]).length,(e.L||[]).length,e.ogDraft?.c].join(':'); if(C.yes.has(k))return C.yes.get(k);
  const p=ovlegMood(e,to).p,v=withRng(rngHash('ovleg-us',G.year,e.i,to),()=>R()*100<p);
  C.yes.set(k,v); return v;
}
/* '' when player e may be traded to club `to` of his league, else the short reason */
function ovlegTradeWhy(e,to){
  const v=ovlegInfo(e);
  if(v.star)return ovlegJpOpen(e)?'':'구단이 키운 스타라 트레이드하지 않습니다';
  if(v.veto&&!ovlegYes(e,to)){
    const m=ovlegMood(e,to),why=m.down[0]||'지금 팀에 남기를 원함';
    return (v.veto==='105'?'선수가 10-5 거부권(리그 10년·한 구단 5년)을 행사했습니다':'선수가 계약서의 트레이드 거부 조항을 행사했습니다')+'(이유: '+why+')';
  }
  return '';
}
/* the club keeps him out of automatic depth trims and extends him first: Japan-style raised stars only */
const ovlegKeep=e=>ovlegInfo(e).star;
/* screen label {l, t} for a protected player, or null; t ends with the one-line league difference */
function ovlegTag(e){
  const v=ovlegInfo(e),add=t=>t+' '+OVLEG_HELP;
  if(v.star)return {l:'구단 상징',t:add(`이 구단이 직접 키운 간판선수(${v.cy}시즌째, 주전급)라 구단이 트레이드하지 않고 방출 정리에서도 빼며 재계약을 먼저 챙깁니다. FA나 포스팅으로만 팀을 떠납니다.${ovlegJpOpen(e)?' 올해는 구단이 이례적으로 트레이드를 검토합니다.':''}`)};
  if(v.veto==='105')return {l:'10-5 거부권',t:add(`리그 ${OVLEG.usYs}년차 이상이면서 한 구단에서 ${OVLEG.usClub}년 이상 뛴 선수는 어떤 트레이드든 거부할 수 있습니다(리그 ${v.ly}년차 · 이 구단 ${v.cy}년). 성적이 더 좋은 팀, 출전 기회, 옛 구단 복귀, 베테랑의 우승 기회가 있으면 더 자주 동의합니다.`)};
  if(v.veto==='ntc')return {l:'트레이드 거부 조항',t:add(`리그 상위 ${Math.round(OVLEG.ntcTop*100)}% 연봉(올해 연 ${ovlegNtcLine().toLocaleString('ko-KR')}만 달러 이상) 보장 계약에는 트레이드 거부 조항이 붙어 선수가 동의해야 이적합니다. 성적이 더 좋은 팀, 출전 기회, 옛 구단 복귀가 있으면 더 자주 동의합니다.`)};
  return null;
}
