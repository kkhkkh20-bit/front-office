/* ===== Franchise protection by league style abroad (owner 12-16) =====
 Domestic legends (29f) are unchanged. Overseas compact players:
 - Japan (NPB), strongest: a star the club raised himself (Japanese or drafted there, never joined from another club,
   OVLEG.jpYs+ seasons there, regular-starter level) is practically never traded. A hash roll per player and season opens a
   trade in only OVLEG.jpTrade of seasons. He leaves by FA or posting (existing paths: NPB contracts have no release window).
 - US majors (MLB), weakest: no club protection. The player may refuse a trade instead:
   10-and-5 rights (OVLEG.usYs+ service years, OVLEG.usClub+ seasons at his club) or the no-trade clause of a big guaranteed
   contract (OVLEG.ntc+ a year, in units of 10,000 dollars). Consent per player, season and destination by hash: OVLEG.yesUp %
   toward a club with a better record than his own, else OVLEG.yesDown %.
 - Triple-A, Taiwan and Mexico: unchanged.
 Same rule for the user's office and AI clubs on every trade path: ovgmTradeQuote (custom offers, AI invites, acceptance),
 ovgmTradeOptions (quick suggestions, weekly AI) and the legacy deadline trade (35g). Pure: no main RNG, nothing stored,
 off while the new-game world is built. */
const OVLEG={jpYs:5,jpTrade:.03,usYs:10,usClub:5,ntc:2000,yesUp:50,yesDown:15};
let OVLEG_OFF=0; /* test switch: 1 restores the old behaviour */
const ovlegStyle=lg=>lg==='NPB'?'jp':lg==='MLB'?'us':'';
const ovlegOrg=lg=>lg==='AAA'?'MLB':lg; /* a US organization owns its major and Triple-A club under one index */
let _ovlegC=null;
function ovlegCache(){ const k=G.year+':'+G.day; if(!_ovlegC||_ovlegC.g!==G||_ovlegC.k!==k)_ovlegC={g:G,k,m:new Map(),wp:new Map()}; return _ovlegC; }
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
/* {star, veto:'105'|'ntc'|'', ly, cy} for one compact player today */
function ovlegInfo(e){
  const none={star:false,veto:'',ly:0,cy:0};
  if(OVLEG_OFF||WORLD_BUILD||!e||!G.ovr)return none;
  const s=ovlegStyle(e.lg); if(!s||e.ret||e.out)return none;
  const C=ovlegCache(), sig=[e.lg,e.c,e.ct?.y,e.ct?.amt,e.ct?.mi?1:0,(e.moves||[]).length,e.fa?1:0,e.dfa?1:0,e.us?.s,e.jp?.days].join(':'), c=C.m.get(e.i);
  if(c&&c.sig===sig)return c.v;
  const ly=ovlegLgYears(e), j=ovlegJoin(e), cy=j==null?(e.ogDraft?G.year-e.ogDraft.y:ly):G.year-j;
  const v={star:false,veto:'',ly,cy};
  if(s==='jp')v.star=(e.na==='일본'||e.ogDraft?.lg==='NPB')&&j==null&&cy>=OVLEG.jpYs&&wpsOvr(e)>=wpsSt('NPB');
  else if(e.ct?.y>0&&!e.ct.mi&&!e.fa&&!e.dfa)v.veto=ly>=OVLEG.usYs&&cy>=OVLEG.usClub?'105':(e.ct.amt||0)>=OVLEG.ntc?'ntc':'';
  C.m.set(e.i,{sig,v}); return v;
}
const ovlegJpOpen=e=>rngHash('ovleg-jp',G.year,e.i)%1000<OVLEG.jpTrade*1000;
function ovlegWp(lg,c){
  const C=ovlegCache(), k=lg+':'+c; if(C.wp.has(k))return C.wp.get(k);
  let v=.5; try{ const r=ovlTeamRec(lg,c,G.year); if(r&&r.w+r.l>0)v=r.w/(r.w+r.l); }catch(x){}
  C.wp.set(k,v); return v;
}
/* does a veto player agree to go to club `to` this season */
function ovlegYes(e,to){
  if(to==null)return false;
  const pct=ovlegWp(e.lg,to)>ovlegWp(e.lg,e.c)?OVLEG.yesUp:OVLEG.yesDown;
  return rngHash('ovleg-us',G.year,e.i,to)%100<pct;
}
/* '' when player e may be traded to club `to` of his league, else the short reason */
function ovlegTradeWhy(e,to){
  const v=ovlegInfo(e);
  if(v.star)return ovlegJpOpen(e)?'':'구단이 키운 스타라 트레이드하지 않습니다';
  if(v.veto&&!ovlegYes(e,to))return v.veto==='105'?'선수가 트레이드 거부권(10년·5년)을 행사했습니다':'선수가 계약서의 트레이드 거부 조항을 행사했습니다';
  return '';
}
/* screen label {l, t} for a protected player, or null */
function ovlegTag(e){
  const v=ovlegInfo(e);
  if(v.star)return {l:'구단 육성 스타',t:`이 리그 구단은 직접 키운 간판선수를 거의 트레이드하지 않습니다. ${v.cy}시즌을 이 구단에서 뛴 주전급 선수로, FA나 포스팅으로만 팀을 떠납니다.${ovlegJpOpen(e)?' 올해는 구단이 이례적으로 트레이드를 검토합니다.':''}`};
  if(v.veto==='105')return {l:'트레이드 거부권',t:`리그 ${OVLEG.usYs}년차 이상이면서 한 구단에서 ${OVLEG.usClub}년 이상 뛴 선수는 어떤 트레이드든 거부할 수 있습니다(리그 ${v.ly}년차 · 이 구단 ${v.cy}년). 현재 팀보다 성적이 좋은 구단으로 가는 거래에 더 자주 동의합니다.`};
  if(v.veto==='ntc')return {l:'트레이드 거부 조항',t:`연 ${OVLEG.ntc.toLocaleString('ko-KR')}만 달러 이상 보장 계약에는 트레이드 거부 조항이 들어 있어 선수가 동의해야 이적합니다. 현재 팀보다 성적이 좋은 구단으로 가는 거래에 더 자주 동의합니다.`};
  return null;
}
