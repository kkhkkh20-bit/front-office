/* ===== Club legends, "NFS" (owner 12-16: an old legend is a club symbol, practically never traded) =====
 One step above tradeClubProtected (16b). A player is a legend of club tid when
 - a roster file or the editor named him (p.legT===tid), unless the editor switched him off there (p.legX===tid), or
 - automatically, from his record at that club only: first-team seasons there (franYrs, roster-file totals included) and a club score
   in the weights of a retired club legend (22e figObTier): positive WAR of each completed season there, 1.5 a season, 5 a title won
   there (ring member), MVP 8 / Golden Glove 2 in his seasons there, 6 a postseason series MVP there (KS 2).
   LEG_YS+ seasons and score LEG_S+, or LEG_YS2+ seasons and score LEG_S2+.
 Every input only grows (seasons, positive WAR, titles, awards), so a legend stays one through slumps, age, rebuilds and payroll squeezes,
 for as long as he is at that club. Pure: no RNG, nothing stored by the judgement. Off while the new-game world is built (WORLD_BUILD),
 so the start world and its pre-season sims are unchanged.
 Effects, same rules for the user's club and AI clubs:
 - trades: tradeClubProtected (16b) is true for a legend at his club (AI never offers him, never asks the user for him unless the user
   listed him; the user may still offer his own legend);
 - releases, waivers, cap clearing, debt and salary dumps, roster trims, FA-room trims: the club never picks him (legKeep);
 - compensation and 2nd-draft protection lists: legends go first;
 - FA: fewer legends file (LEG_STAY); filed legends prefer the home club (faScore home part, faWantFor) and the AI home club opens with
   a real offer even when tight, rebuilding or short of interest (cap, roster and FA rules kept: faLegOffer); a legend now at another
   club prefers his old club (친정) when he is a free agent, and that AI club offers;
 - retirement: a legend retiring at his club gets the '친정에서 은퇴' story (legRetireNews). */
const LEG_YS=8, LEG_S=80, LEG_YS2=12, LEG_S2=60;
const LEG_STAY=.6;            /* share of eligible legends who still file for FA (the rest stay as reserve players of the club) */
const LEG_HOME=1.25, LEG_BACK=1.12; /* faScore home part: own legend club / old legend club (친정) */
const LEG_WANT=.9, LEG_WANT_BACK=.93; /* faWantFor: the ask he needs from that club */
let _clubLegC=null;
function legCache(){ if(!_clubLegC||_clubLegC.g!==G)_clubLegC={g:G,m:new Map()}; return _clubLegC.m; }
/* the record behind the automatic judgement for one club: {ys, war, s} */
function legRecord(p,tid){
  const ys=franYrs(p,tid);
  const rows=p.hist||[], R=rsClubHistory(rows), y0=G.fd&&G.startY?G.startY:-Infinity, W={}, seasons=new Set();
  for(const h of R||rows){
    if(!h||h.t!==tid||h.lvl!=='1군'||h.y2||h.agg||h.y<y0)continue;
    if(!R&&h.src==='import')continue;
    seasons.add(h.y);
    if(h.y>=G.year)continue; /* completed seasons only: a season in progress can still go down */
    let w=0; try{ w=h.src==='import'?(+h.war||0):warOf(h,p); }catch(e){}
    W[h.y]=(W[h.y]||0)+(Number.isFinite(w)?w:0);
  }
  let war=0; for(const y in W)war+=Math.max(0,W[y]);
  const aw=(p.aw||[]).filter(a=>{ const m=/^(\d{4}) /.exec(String(a)); return m&&seasons.has(+m[1]); });
  const ac=hofAwardCounts(aw);
  let ti=0, big=0; try{ ti=figTitles(p.id,tid); big=figMoments(p.id,tid); }catch(e){}
  const s=war+ys*1.5+ti*5+ac.mvp*8+ac.gg*2+big*6;
  return {ys,war:+war.toFixed(1),s:+s.toFixed(1),ti,mvp:ac.mvp,gg:ac.gg};
}
function legAuto(p,tid){
  if(!p||p.foreign||tid==null)return false;
  const C=legCache(), key=p.id+':'+tid, sig=[G.year,G.day,(p.hist||[]).length,(p.aw||[]).length,p.rsFran?.t,p.rsFran?.n,G.chronN||0].join(':'), c=C.get(key);
  if(c&&c.sig===sig)return c.v;
  let v=false;
  if(franYrs(p,tid)>=LEG_YS){ const r=legRecord(p,tid); v=r.ys>=LEG_YS&&r.s>=LEG_S||r.ys>=LEG_YS2&&r.s>=LEG_S2; }
  C.set(key,{sig,v}); return v;
}
/* is p a legend of club tid (default: his club now) */
function clubLegend(p,tid){
  if(!p||WORLD_BUILD)return false;
  if(tid===undefined)tid=p.team;
  if(tid==null)return false;
  if(p.legT===tid)return true;
  if(p.legX===tid)return false;
  return legAuto(p,tid);
}
/* the club he is a legend of (his own first, then the one with the longest spell); null if none */
function legHome(p){
  if(!p||WORLD_BUILD)return null;
  if(p.legT!=null&&team(p.legT))return p.legT;
  if(p.team!=null&&clubLegend(p,p.team))return p.team;
  const T=[...new Set((p.hist||[]).filter(h=>h&&h.lvl==='1군'&&h.t!=null&&team(h.t)).map(h=>h.t))].sort((a,b)=>franYrs(p,b)-franYrs(p,a)||a-b);
  return T.find(t=>clubLegend(p,t))??null;
}
/* the club itself never lets him go (automatic releases, trims, cap and debt clearing, dumps) */
const legKeep=p=>!!p&&p.team!=null&&clubLegend(p,p.team);
/* FA weights (faScore home part, faWantFor): the legend's home club, or his old club when he left it */
function legFaK(p,tid){ if(!p||tid==null||p.foreign||WORLD_BUILD)return 1; if(tid===p.faFrom)return clubLegend(p,tid)?LEG_HOME:1; return legHome(p)===tid?LEG_BACK:1; }
function legWantK(p,tid){ const k=legFaK(p,tid); return k===LEG_HOME?LEG_WANT:k===LEG_BACK?LEG_WANT_BACK:1; }
/* the AI home club (or old club) makes a real offer to its legend even when its plan or interest would pass: inside the cap,
   the roster limit, the external-FA limit and the veteran price line. Marked leg so the daily prune keeps it */
function faLegOffer(p,tid){
  if(WORLD_BUILD||!p||p.foreign||tid==null||tid===ME()||!p.ask)return null;
  const t=team(tid); if(!t||woActive(p,tid)||relNoTalk(p,tid))return null;
  if(tid===p.faFrom?!clubLegend(p,tid):legHome(p)!==tid)return null;
  const years=Math.max(1,Math.min(p.ask.years,p.age<=31?4:2));
  let worth=0; try{ worth=faWorth(t,p); }catch(e){}
  const annual=round5(Math.min(p.ask.annual,Math.max(worth,p.ask.annual*.9)));
  const o={tid,annual,years,leg:1};
  if(annual<Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),faResv(p))||annual>vetValue(p,years)||faOutBlocked(tid,p)||faRosterFull(tid)||!faAiCapOk(tid,p,o))return null;
  return o;
}
/* retirement at his legend club: '친정에서 은퇴' (news for our club, wire for others). Once per player */
function legRetireNews(p){
  if(WORLD_BUILD||!p||p.foreign||p.legRetN)return;
  const tid=p.team, home=legHome(p); if(home==null)return;
  p.legRetN=1;
  const ys=franYrs(p,home);
  if(tid===home){
    const back=(p.hist||[]).some(h=>h&&h.lvl==='1군'&&h.t!=null&&h.t!==home&&h.src!=='import');
    wire('은퇴',`${tshort(home)} 레전드 ${p.name}, 친정에서 은퇴`,{tid:home,ref:p.id});
    if(home===G.user&&!G.unemp)news('선수',`${p.name}, 친정 ${tshort(home)}에서 은퇴`,`${ys}시즌을 ${tshort(home)}에서 보낸 구단 레전드 ${p.name}이(가) ${back?'다른 팀을 거쳐 돌아온 친정에서':'처음 입은 유니폼 그대로'} 선수 생활을 마칩니다.`,2,{ref:p.id});
  }else wire('은퇴',`${tshort(home)} 레전드 ${p.name}, ${tid!=null?tshort(tid)+'에서 ':''}은퇴`,{tid:home,ref:p.id});
}
/* editor and roster file: Y names him a legend of his club now, N takes the club's legend status away (designation and automatic) */
function legSet(p,on){
  if(!p||p.team==null||p.foreign)return false;
  if(on){ p.legT=p.team; if(p.legX===p.team)delete p.legX; }
  else { if(p.legT===p.team)delete p.legT; p.legX=p.team; }
  return true;
}
const legCell=p=>p&&p.team!=null&&!p.foreign?(clubLegend(p)?'Y':'N'):'';
/* FA filing: a legend at his club files less often (faDeclP, faCtEndP) */
const legStayK=p=>p&&p.team!=null&&clubLegend(p,p.team)?LEG_STAY:1;
/* put a home or homecoming offer on the market (raise market or plain bids); leg marks it for faAiOk */
function faLegPlace(p,o,day,rz){
  const F=G.fa, ai=F.ai[p.id]||(F.ai[p.id]={});
  if(rz){ if(faRzOfferSet(p,team(o.tid),o.annual,o.years,day,'open',[])&&o.leg&&ai[o.tid])ai[o.tid].leg=1; }
  else ai[o.tid]=o;
}
/* Fan backlash (owner 12-16): a club that trades or releases its own legend (big) or a protected franchise player
   (tradeClubProtected, small) loses fan mood, press tone, popularity (attendance) and owner trust. Same rule for every
   club (AI clubs normally never do it). Deterministic, no RNG, off during world build. Called from mvLog (50_moves). */
/* 12-17: also level 1 for a club's "face" player (16b tradeFaceLv: a big FA signing of the last two winters, or a fan favourite), lighter (LEG_BL.f:
   fan mood, press, owner trust, no attendance). evalTrade prices the same cost before any club agrees (16_trade parts.face). */
const LEG_BL={2:{fan:6,press:4,pop:.02,tr:3},1:{fan:2,press:1,pop:.005,tr:1},f:{fan:2,press:1,pop:0,tr:1}};
/* level and kind as seen by club tid ('leg' | 'prot' | 'face') */
function legBlOf(p,tid){
  if(!p||tid==null||p.foreign||WORLD_BUILD)return {lv:0};
  if(clubLegend(p,tid))return {lv:2,k:'leg'};
  const t0=p.team, had='listed' in p, l0=p.listed;
  try{ p.team=tid; p.listed=false; return tradeClubProtected0(p)?{lv:1,k:'prot'}:tradeFaceLv(p,tid)?{lv:1,k:'face'}:{lv:0}; }
  finally{ p.team=t0; if(had)p.listed=l0; else delete p.listed; }
}
function legBlLv(p,tid){ return legBlOf(p,tid).lv; }
function legBlWord(lv){ return lv>=2?'크게':lv===1?'조금':''; }
/* the confirm-window line for players we would send away */
function legBlLine(ids,tid=G.user){ let lv=0; for(const id of ids||[])lv=Math.max(lv,legBlLv(G.players[id],tid)); return lv?`팬 반발 예상: ${legBlWord(lv)}`:''; }
function legBacklash(p,tid,kind){
  const B=legBlOf(p,tid), lv=B.lv; if(!lv)return 0; const face=B.k==='face', E=face?LEG_BL.f:LEG_BL[lv], t=team(tid); if(!t)return 0;
  const pr=fanAwayPr(tid,(G.clubT||{})[tid]); pr.fan=clamp((pr.fan??55)-E.fan,0,100); pr.press=clamp((pr.press??50)-E.press,0,100);
  if(Number.isFinite(t.pop))t.pop=Math.min(t.pop,Math.max(.4,t.pop-E.pop));
  trustUp(t,-E.tr,'leg');
  const who=lv>=2?'레전드':face?'간판 선수':'프랜차이즈 선수', act=/^방출/.test(kind)?'방출':'트레이드';
  const title=`${tshort(tid)}, ${who} ${p.name} ${act}에 팬들 반발`;
  if(tid===G.user)news('팬',title,`${tname(tid)}이(가) ${who} ${p.name}을(를) ${act === '방출'?'방출했습니다':'트레이드로 보냈습니다'}. ${face?'큰돈을 들여 데려왔거나 팬들이 아끼던 선수를 내줬다는 아쉬움이 나오고, 구단주도 불편한 기색입니다. 팬 여론·언론 논조·구단주 신뢰가 조금 떨어집니다.':`팬 커뮤니티에는 구단의 상징을 내줬다는 성토가 쏟아지고, 구단주도 불편한 기색입니다. 팬 여론·관중·언론 논조·구단주 신뢰가 ${legBlWord(lv)} 떨어집니다.`}`,lv>=2?-3:-1,{ref:p.id,tid});
  else wire('팬',title,{ref:p.id,tid});
  return lv;
}
/* Rare forced exit (owner 12-16): an AI club may let a protected player / legend go only when it is in deep debt
   (the aiDebtDump mark) or the player himself asked out (29e). One hash roll per player, club and season, no main RNG.
   Legends: 3% (10% when both apply). Other protected players: 12% (30%). The user's club never uses it (his own choice). */
function legOutOk(p,tid){
  if(!p||tid==null||WORLD_BUILD||tid===G.user)return false; const t=team(tid); if(!t)return false;
  const deep=(t.cash||0)-(typeof loanDebt==='function'?loanDebt(tid):0)*.5<-4000, want=woActive(p,tid); if(!deep&&!want)return false;
  const pct=clubLegend(p,tid)?(deep&&want?10:3):(deep&&want?30:12);
  return rngHash('legOut',G.year,tid,p.id)%100<pct;
}
/* release / waiver / dump guard for AI roster paths: legend or protected player stays unless the rare exit applies */
function legHold(p){
  if(!p||p.team==null||WORLD_BUILD)return false;
  if(!(legKeep(p)||tradeClubProtected0(p)))return false;
  return !legOutOk(p,p.team);
}
