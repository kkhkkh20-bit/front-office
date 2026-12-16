/* ===== 리그 확장: 11~16구단 (장기 기획 11-11; city model 12-04) =====
   흐름(게임 기준, 실제 KBO 9·10구단 창단 과정을 단순화):
   1) 추진: 게임을 시작한 지 10년째(2026년 시작이면 2036년)부터 해마다 12월 20일, 도시·시장 모형(88c_city_pop)에서 창단 후보 점수가 기준(POP_TH)을 넘는 도시가 있으면 협회가 추진한다(마지막 확장 뒤 6년은 쉼, 최대 EXP_MAX구단).
      owner 12-04: the old 10% roll is replaced by the model; its R() call is still made (only while < 12 clubs, as before) so the main RNG stream is unchanged. Proposal randomness (nick) uses withRng.
   2) 표결: 다음 해 6월 30일 구단 표결. 리그가 건강할수록(구단 평균 현금) 통과가 쉽다. 부결되면 3년 뒤 다시.
      12-07 (cafe: waited 30 years for club 12 without a say): 6월 16일 사용자 구단에 찬성·반대·기권을 묻는다(expAsk, 상한 표결 cmtAsk와 같은 틀). 답하면 그 표를 쓰고, 답이 없으면 기권. 무직이거나 묻지 못한 해는 예전처럼 추첨.
   3) 창단 단장: 승인 직후 명성이 높은(60 이상) 단장이거나 야인이면 창단 단장 제안이 온다.
   4) 특별지명(11월 20일): 기존 구단은 국내 선수 20명을 보호하고, 신생 구단은 구단마다 보호 밖 1명을 지명한다(구단마다 보상금 10억). 나머지는 신인·독립리그 선수로 채운다.
   5) 다음 시즌 1군 진입. 일정은 구단 수에 맞게(11구단 140경기, 12구단 132경기). 첫 신인 드래프트는 1라운드 첫 순번 */
const EXP_MAX=20; /* club cap (owner 12-10: 20. Past 16 only after the two-league vote (89b_two_leagues); after the split clubs join in pairs, one per league).  Old note, owner 12-04: up to 16, then a council vote may split into two leagues by region, phases 2-3. Kit coverage is independent of the current league size limit */
const EXP_NICK=['맘모스','볼츠','토치스','하이커스','크레인스','카이츠','타이즈','스위프츠','오비츠','페넌츠'];
const EXP_NICK_FALLBACK='뉴오비츠';
/* 창단 유예(카페 11-13: 창단 첫해 구단주 목표 7위·3주 5할 지시로 1년 만에 경질). 실제 KBO도 NC(2013)·KT(2015)에 몇 해 시간을 줬다.
   1군 첫 시즌부터 3시즌(창단 겨울 포함)은 구단주 목표를 낮추고(1년차 순위 부담 없음 → 2년차 탈꼴찌 → 3년차 뒤에서 셋째), 단기 승률 지시를 내리지 않으며,
   성적 때문에 신뢰가 크게 깎이거나 단장(사용자·AI)·AI 감독이 성적으로 경질되지 않는다. 자금이 바닥나는 재정 사고는 유예와 상관없이 책임을 묻는다 */
const EXP_GRACE=rule('expGrace');
function expYr(tid,y){ const t=tid!=null&&typeof G!=='undefined'&&G&&G.teams?G.teams[tid]:null; if(!t||!t.born)return 0; const n=(y??G.year)-t.born+1; return n>=0&&n<=EXP_GRACE?Math.max(1,n):0; } /* 창단 n년차(유예 중일 때만, 아니면 0) */
function expGraceRank(tid,y){ const n=expYr(tid,y); if(!n)return null; const N=goalN(tid); /* two leagues: the league's club count (plan stage 2) */ return n===1?N:n===2?N-1:N-2; } /* 1년차는 순위 목표 없음(N위), 2년차 탈꼴찌, 3년차 뒤에서 셋째 */
function expGraceTxt(tid,y){ const n=expYr(tid,y); return n?`창단 ${n}년차 유예(${EXP_GRACE}년차까지): 구단주가 성적보다 기반을 봅니다. 성적으로는 경질되지 않습니다.`:''; }
/* longrun 12-12 (expansion clubs finished 11/11/10th at .320 and .373 using 21-42% of the cap): the founding parent backs the club for its grace seasons on top of the normal
   support limit (NC/KT parents put in founding capital, not only yearly cover). Fiscal season n (1 = the founding winter and first 1군 season): EXP_FUND[n] × economy index.
   It raises the support cap (settlement cover, the owner's normal FA backing b3FaBack, AI trade room) for that club only, user or AI GM alike. No RNG; zero for every other club */
const EXP_FUND=[0,6000,5000,4000];
function expFundOf(t,y){ if(!t||!t.born||t.indie)return 0; y=y??(typeof sponSeason==='function'?sponSeason():G.year); const n=y-t.born+1; return n>=1&&n<EXP_FUND.length?Math.round(EXP_FUND[n]*(typeof ecoIdx==='function'?ecoIdx(y):1)):0; }
function expFinDisaster(tid){ const t=team(tid); return (t.cash||0)<-8000*(typeof ecoIdx==='function'?ecoIdx():1); } /* 유예 중에도 책임을 묻는 재정 사고: 현금 -80억 아래 */
function expInit(){ return G.exp=G.exp||{stage:'idle',last:null,cool:null,hist:[]}; }
/* 12-07 창단 속도 (owner: let leagues really reach 16; per-save choice). G.cfg.expPace: 'none' | 'fast' | 'manual'; missing = 'base' (new games and old saves).
   first: first review = startY+first (Dec 20). rest: seasons after a club is founded before the next review (restOdd while the club count is odd: one club sits out every day).
   cool: seasons after a failed vote. rev: yearly chance (withRng, not main R()) that the association takes up a qualifying city in an eligible year.
   City bar falls as the league grows (expBar): later clubs come from smaller markets, as NC/KT did. Manual: the user schedules a city at or over EXP_MIN and a join season (cap EXP_MAX). */
const EXP_PACE={base:{l:'기본',first:8,rest:9,restOdd:7,cool:3,rev:.4},fast:{l:'빠른',first:5,rest:3,restOdd:2,cool:2,rev:.8},none:{l:'없음'},manual:{l:'수동'}};
const EXP_PACE_D={base:'게임 시작 8년째부터 협회가 해마다 12월 20일 검토. 창단 뒤 9년(구단 수가 홀수면 7년), 부결 뒤 3년 쉼',fast:'게임 시작 5년째부터. 창단 뒤 3년(홀수면 2년), 부결 뒤 2년 쉼',none:'신생 구단을 만들지 않습니다',manual:'도시·시장 화면에서 도시와 1군 진입 시즌을 직접 정합니다(최대 20구단, 16구단부터는 양대 리그 전환 뒤 두 구단씩, 후보 점수 5점 이상)'};
const EXP_MIN=5;
/* 12-14 direct proposal (cafe: let the user found a club in a small city under the manual bar). Manual pace only: a city with direct score x.sd (candidate score + baseball base,
   88c popBase) at or over EXP_DIR_MIN but under EXP_MIN goes to the clubs' vote instead of being fixed. The lower the score, the harder: the yes share needed rises from 2/3
   by 4%p a point under EXP_MIN and every AI club's yes chance falls 4%p a point. The vote runs on a keyed side stream (the manual pace never voted on the main stream).
   A club that passes starts small (t.dir: market x0.88 fading over five seasons in popMkt, popularity .8 instead of .9). A failed vote blocks direct proposals for 3 seasons.
   Automatic expansion (base/fast) keeps the old bar; the user's proposal follows the same vote rules as any club's (expVoteP) */
const EXP_DIR_MIN=2;
/* 12-15 stadium pledge on a direct proposal (cafe: 강원). The founding parent and the host city sign a ballpark deal: the candidate's stadium readiness st rises
   by EXP_INV[lv].st for the score (so the vote is easier and a city just under EXP_DIR_MIN can be proposed), capped under EXP_MIN (a pledge never turns a vote into a manual
   confirmation). Paid only if the club is founded: expAddTeam takes the cost from the new club's opening cash (x ecoIdx) and opens a newer park. A failed vote costs nothing.
   Not the user's club money and not the owner's: the new club's parent carries it, so the user's club and the AI clubs face the same rule. */
const EXP_INV=[null,{l:'약간',st:.1,c:1500,age:8},{l:'조금',st:.2,c:3000,age:4},{l:'꽤',st:.3,c:5000,age:0}];
function expInvSd(x,lv){ const I=EXP_INV[lv|0]; if(!I||x.sd>=EXP_MIN)return x.sd; const s=Math.round((x.fans*Math.min(1,x.st+I.st)*x.room+x.bb)*10)/10; return Math.max(x.sd,Math.min(EXP_MIN-.1,s)); }
function expInvCost(lv){ const I=EXP_INV[lv|0]; return I?Math.round(I.c*(typeof ecoIdx==='function'?ecoIdx():1)):0; }
function expNeed(E,N){ const q=E&&E.dir?2/3+.04*Math.max(0,EXP_MIN-(E.score||0)):2/3; return Math.ceil(N*q-1e-9); }
function expDirCands(lv){ lv=EXP_INV[lv|0]?lv|0:0; if(expPace()!=='manual')return []; const ok=new Set(expManCands().map(x=>x.city)); return G.teams.length>=EXP_MAX||(typeof lg2ExpBlock==='function'&&lg2ExpBlock())?[]:popExpScores().filter(x=>!ok.has(x.city)).map(x=>lv?{...x,sd0:x.sd,sd:expInvSd(x,lv)}:x).filter(x=>x.sd>=EXP_DIR_MIN).sort((a,b)=>b.sd-a.sd||(a.city<b.city?-1:1)); }
/* 12-15b two leagues (owner: two clubs at a time): the user names one city, the game picks its partner so both leagues stay equal, both on one vote.
   Partner = expPairOf's rule (best candidate at the association's bar); under the bar, the best direct score (sd) at or over EXP_DIR_MIN. A partner never shares a
   province-wide candidate's region. null: single league (no partner needed); false: no partner or over EXP_MAX. Pure read. */
function expDirPair(x){ if(!(typeof lg2PairExp==='function'&&lg2PairExp()))return null; if(!x||G.teams.length+2>EXP_MAX)return false; const clash=q=>q.city===x.city||((q.wide||x.wide)&&q.region===x.region);
  const L=popExpScores().filter(q=>!clash(q)), bar=expBar(), b=L.find(q=>q.score>=bar); if(b)return b; return L.filter(q=>q.sd>=EXP_DIR_MIN).sort((a,b)=>b.sd-a.sd||(a.city<b.city?-1:1))[0]||false; }
const expDirPairScore=q=>q.score>=expBar()?q.score:q.sd;
function expDirVd(){ return G.day<dnum(G.year,6,1)?dnum(G.year,6,30):dnum(G.year+1,6,30); }
function expDirWhy(city,lv){ const E=expInit(); if(expPace()!=='manual')return '창단 속도가 수동일 때만 제안할 수 있습니다.'; if(G.gameOver)return '게임이 끝났습니다.'; if(G.teams.length>=EXP_MAX)return `최대 ${EXP_MAX}구단입니다.`;
  if(E.stage!=='idle')return '이미 창단이 진행 중입니다.'; if(typeof lg2PairExp==='function'&&lg2PairExp()&&G.teams.length+2>EXP_MAX)return `최대 ${EXP_MAX}구단입니다(양대 리그는 두 구단씩).`; if(E.cool&&E.cool>G.year)return `직접 제안이 부결돼 ${E.cool}년부터 다시 제안할 수 있습니다.`;
  if(city!=null&&!expDirCands(lv).some(x=>x.city===city))return `직접 제안은 후보 점수와 야구 기반(구장 투자 포함)을 더해 ${EXP_DIR_MIN}점 이상인 도시만 할 수 있습니다.`;
  if(city!=null&&expDirPair(expDirCands(lv).find(x=>x.city===city))===false)return `양대 리그는 두 구단씩 창단합니다. 함께 들어올 짝 도시(직접 제안 ${EXP_DIR_MIN}점 이상)가 없습니다.`; return ''; }
function expDirGo(city,lv){ lv=EXP_INV[lv|0]?lv|0:0; const w=expDirWhy(city,lv); if(w)return w; const x=expDirCands(lv).find(q=>q.city===city), vd=expDirVd(); const pr=expDirPair(x)||null; expPropose({...x,score:x.sd},{man:true,vd,pair:pr?{...pr,score:expDirPairScore(pr)}:null}); const E=G.exp; E.dir=1; if(lv)E.inv={lv,c:expInvCost(lv)}; if(E.pair)E.score=Math.min(E.score,E.pair.score); /* the weaker city sets the vote bar */ expPairFix('dir'); /* 12-16 shared check (no-op: expDirWhy refuses a split without a partner) */
  const invT=E.inv?` 창단 기업과 ${E.city}시가 구장 투자 협약(${EXP_INV[lv].l}, ${Math.round(E.inv.c/100)}억, 승인되면 창단 구단이 부담)을 맺었습니다.`:'', prT=E.pair?` 양대 리그라 ${E.pair.parent}의 ${E.pair.wl||E.pair.city} 구단이 함께 한 안건으로 표결에 오릅니다(리그마다 한 구단).`:''; const N=G.teams.length, need=expNeed(E,N);
  news('리그',`${expCities(E)} 신생 구단 창단 직접 제안`,`${E.parent}이(가) ${E.wl||E.city}를 연고로 하는 신생 구단 창단을 신청했습니다.${invT}${prT} 협회 기준에 못 미치는 작은 시장이라 ${dobj(vd).y}년 ${dmd(vd)} 구단 표결에서 ${N}개 구단 중 ${need}곳 이상이 찬성해야 합니다. 승인되면 첫 몇 시즌은 팬과 시장이 작게 시작합니다.`,1,{});
  return `${E.wl||E.city}${E.pair?`·${E.pair.wl||E.pair.city}(짝 자동 선정)`:''} 창단안을 ${dobj(vd).y}년 ${dmd(vd)} 구단 표결에 올렸습니다(찬성 ${need}/${N} 필요).`; }
function expPace(){ const v=typeof G!=='undefined'&&G&&G.cfg&&G.cfg.expPace; return EXP_PACE[v]&&v!=='base'?v:'base'; }
function expAuto(){ const v=expPace(); return v==='base'||v==='fast'; }
function expBar(n){ n=n??G.teams.length; return Math.max(n>=16?4:6,POP_TH-Math.max(0,n-11)); } /* 11·12구단 10점, 13구단 9, 14구단 8, 15구단 7, 16구단 6, 17·18구단(16구단에서 두 구단) 5, 19·20구단 4 (owner 12-10: long saves reach 16-20) */
/* owner 12-10: after the split, two clubs join together (one per league). The partner is the best other city at or over the bar; null = one club, false = pair needed but no partner */
function expPairOf(c,bar){ if(!(typeof lg2PairExp==='function'&&lg2PairExp()))return null; if(G.teams.length+2>EXP_MAX)return false; return popExpScores().find(x=>x.city!==c.city&&x.score>=bar)||false; }
const expCities=E=>E.pair?`${E.city}·${E.pair.city}`:E.city, expNth=(E,N)=>E.pair?`${N+1}·${N+2}번째 구단`:`${N+1}번째 구단`, expFull=E=>E.pair?`${tfull(E)}·${tfull(E.pair)}`:tfull(E);
function expRest(){ const P=EXP_PACE[expPace()]; return G.teams.length%2?P.restOdd:P.rest; }
/* in-game change: only after a season has ended, until opening day */
function expPaceCan(){ if(typeof G==='undefined'||!G||G.gameOver)return '게임이 끝났습니다.'; const p=period(); if(p==='off'||(p==='pre'&&G.year>(G.startY??G.year)))return ''; return '창단 속도는 시즌이 끝난 뒤(포스트시즌 종료)부터 다음 개막 전까지 바꿀 수 있습니다.'; }
function expPaceSet(v,force){ if(!EXP_PACE[v])return '알 수 없는 설정입니다.'; if(!force){ const w=expPaceCan(); if(w){ G.cfg=G.cfg||{}; if(v===expPace()){ delete G.cfg.expPaceNext; return '창단 속도 예약을 취소했습니다.'; } G.cfg.expPaceNext=v; return `창단 속도를 ${EXP_PACE[v].l}(으)로 예약했습니다. 이번 시즌이 끝난 뒤(포스트시즌 종료)부터 적용됩니다.`; } } /* owner 12-09: changeable any time; in-season choices wait for the season's end */ if(G.cfg)delete G.cfg.expPaceNext; G.cfg=G.cfg||{}; if(v==='base')delete G.cfg.expPace; else G.cfg.expPace=v;
  const E=G.exp; if(E&&E.stage==='talk'&&(v==='none'||v==='manual')){ const c=E.city; E.stage='idle'; for(const k of ['uv','uvT','ask','vd','re'])delete E[k]; for(const e of G.evs||[])if(e.k==='expV'&&!e.done){ e.done=true; e.void=true; e.res='표결이 열리지 않았습니다.'; const m=(G.mail||[]).find(x=>x.id===e.mid); if(m){ m.acts=[]; m.imp=false; } }
    if(!force)news('리그',`${c} 신생 구단 창단안 표결 보류`,`${ASSOC.s}가 ${c} 창단안 표결을 열지 않기로 했습니다.`,0,{}); }
  return `창단 속도: ${EXP_PACE[v].l}`; }
/* 12-06c (cafe "12번째 구단 검토가 계속 미뤄지고 표결은 안 열린다"): what the next 12-20 review will do and why, for the 도시·시장 line. Pure read: no G writes, no RNG.
   {stage, y (next review year), wait: [reasons that block the review itself], score: best candidate or null, below: no city at/over the bar (the review runs but proposes nothing)} */
function expStatus(){ const E=(typeof G!=='undefined'&&G&&G.exp)||{}, pace=expPace(), P=EXP_PACE[pace];
  if(E.stage==='talk'||E.stage==='approved')return {stage:E.stage,E,hold:E.hold&&!E.pair&&E.pre==null?E.hold.why:null}; /* 12-16 two leagues: waiting for a partner city (expPairFix) */
  if(G.teams.length>=EXP_MAX)return {stage:'max'};
  if(typeof lg2ExpBlock==='function'&&lg2ExpBlock())return {stage:'lg2'}; /* 12-10: past 16 only with two leagues */
  if(!expAuto())return {stage:pace};
  const s0=(G.startY||2026)+P.first, rest=expRest(), past=G.day>dnum(G.year,12,20), wait=[];
  if(s0>G.year)wait.push(`게임 시작 ${P.first}년째(${s0}년)부터 검토`);
  if(E.cool&&E.cool>G.year)wait.push(`부결 뒤 ${P.cool}년 쉼(${E.cool}년부터)`);
  if(E.last!=null&&E.last+rest>G.year)wait.push(`창단 뒤 ${rest}년 쉼(${E.last+rest}년부터)`);
  const y=Math.max(s0,E.cool||0,E.last!=null?E.last+rest:0,G.year+(past?1:0)), best=popExpScores()[0]||null, bar=expBar();
  const lastVote=[...(E.hist||[])].reverse().find(h=>h&&h.ok===false&&h.y>=G.year-P.cool)||null;
  return {stage:'idle',y,wait,best,bar,below:!best||best.score<bar,lastVote,rev:P.rev}; }
function expCanReview(){ const E=expInit(); if(!expAuto()||E.stage!=='idle')return false; const P=EXP_PACE[expPace()];
  return G.year>=(G.startY||2026)+P.first&&!(E.cool&&G.year<E.cool)&&!(E.last!=null&&G.year-E.last<expRest())&&!(typeof lg2ExpBlock==='function'&&lg2ExpBlock()); }
const expVd=E=>E.vd??(E.y0!=null?dnum(E.y0+1,6,30):null); /* vote day (old saves: June 30 of the year after the proposal) */
function expDaily(day){ const E=expInit(); const o=dobj(day); { const nx=G.cfg&&G.cfg.expPaceNext; if(nx&&!expPaceCan()){ const m=expPaceSet(nx,true); delete G.cfg.expPaceNext; if(!G.unemp)mail(ASSOC.s,'창단 속도 변경 적용',`예약해 둔 창단 속도가 적용됐습니다. ${m}.`,{kind:'구단'}); } } /* apply a reserved pace once the season is over (no RNG) */
  if(o.m===12&&o.d===31)try{ expFBonusEnd(); }catch(e){}
  if(o.m===12&&o.d===20&&expCanReview()){ if(G.teams.length<12)R(); /* legacy 10% roll: value unused, call kept for main-RNG parity */
    if(G.teams.length<EXP_MAX&&withRng(rngHash('expRev',G.year,G.teams.length,((G.history||[]).find(h=>h&&h.y===G.year)||{}).champ),()=>R())<EXP_PACE[expPace()].rev){ const c=popExpPick(false,expBar()), c2=c?expPairOf(c,expBar()):null; if(c&&c2!==false)expPropose(c,{pair:c2}); } } /* 사용자 11-11·owner 12-04·12-07: 도시 모형 점수 + 창단 속도 */
  const vd=E.stage==='talk'?expVd(E):null;
  if(vd!=null&&day>=vd-14&&day<vd)try{ expAsk(); }catch(e){} /* 12-07: ballot asked two weeks ahead; a GM hired before the vote still gets it (like cmtAsk) */
  if(vd!=null&&day>=vd){ try{ expPairFix('vote'); }catch(e){ console.error(e); } /* 12-16: a split passed since the proposal -> partner city */ if(E.dir)withRng(rngHash('expDirV',G.year,E.city),()=>expVote()); else expVote(); } /* 12-14 direct proposal: keyed stream (no main R() change) */
  expProtectAsk();
  try{ expFound(); }catch(e){ console.error(e); } /* 12-12: the new club and its GM start the day after the Korean Series */
  if(o.m===11&&o.d===20&&E.stage==='approved'&&E.ay===G.year)expDraft();
  if(o.m===12&&o.d===1&&E.sd&&!E.sd.fin)expSdFin(); } /* 12-08: the new club's open picks/posts fall to its front office */
/* the partner club's record for G.exp.pair (q: a popExpScores candidate, nick: the first club's). Keyed RNG only */
function expPairMk(q,nick,used){ used=used||new Set(G.teams.map(t=>t.nick)); const ci2=CI_CITY.find(x=>x.city===q.city); return withRng(rngHash('expPairProp',G.year,q.city),()=>{ const nick2=pick(EXP_NICK.filter(n=>!used.has(n)&&n!==nick))||'뉴웨이브', par2=typeof ownershipParent==='function'?ownershipParent({id:G.teams.length+1,indie:false},7).name:'새 기업';
  return q.wide?{city:q.rep,region:q.wide,market:popMktOfFans(q.fans),nick:nick2,parent:par2,score:q.score,wide:q.wide,wl:q.city}:{city:q.city,region:q.region||(ci2&&ci2.region)||popReg(q.city),market:ci2?ci2.market:popMktOf(q.city),nick:nick2,parent:par2,score:q.score}; }); }
/* 12-16 two leagues stage 3 (TWO-LEAGUE-PLAN 3단계): a one-club founding set while the league was single must not join after the split passes
   (14 -> 15 clubs turns lg2Split() off and the season goes back to one table). Shared check right after the split passes (lg2Council) and before
   the vote, the manual plan / direct proposal, the founding day (expFound) and the special draft (expDraft):
   - nothing to do: no pending founding, it already has a pair, its club already joined (E.pre: never undone), no split, or an odd club count (one club evens the leagues;
     an old save already at 15 clubs gets back to equal leagues when its next single club joins the smaller league).
   - a partner city: attach E.pair (built like expPropose's, keyed RNG). Partner rule: manual pace -> the best candidate at EXP_MIN (expManGo's rule), then expDirPair
     (best at the association bar, else the best direct score at EXP_DIR_MIN).
   - none: E.hold={y,why} (expStatus, news once a year). A pending vote still runs (expVote's per-club main R() unchanged); on the founding day or the draft an approved
     club's season moves a year (E.ay+1) and this year's protection lists close. No main R(). Returns ''|'pair'|'hold'. */
function expPairNeed(E){ return !!(E&&(E.stage==='talk'||E.stage==='approved')&&!E.pair&&E.pre==null&&typeof lg2PairExp==='function'&&lg2PairExp()&&G.teams.length+2<=EXP_MAX); }
function expPairCand(E){ const me={city:E.wl||E.city,wide:E.wide,region:E.region}; if(E.man){ const q=expManCands().find(x=>!(x.city===me.city||((x.wide||me.wide)&&x.region===me.region))); if(q)return q; } return expDirPair(me)||null; }
function expPairFix(at){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0||typeof G==='undefined'||!G||!G.exp||!G.teams||G.gameOver)return ''; const E=G.exp;
  if(!expPairNeed(E)){ if(E.hold)delete E.hold; return ''; }
  const q=expPairCand(E), nm=E.wl||E.city;
  if(q){ E.pair=expPairMk(q,E.nick); if(E.dir&&!E.man){ E.pair.score=expDirPairScore(q); if(E.stage==='talk')E.score=Math.min(E.score??E.pair.score,E.pair.score); } delete E.hold; /* direct proposal: the weaker city sets the vote bar (as expDirGo) */
    const vd=E.stage==='talk'?expVd(E):null, when=vd!=null?`${dobj(vd).y}년 ${dmd(vd)} 구단 표결에 한 안건으로 함께 오릅니다`:`${E.ay+1}시즌 1군에 함께 들어옵니다`;
    news('리그',`${expCities(E)}, 두 구단 함께 창단`,`양대 리그는 리그마다 한 구단씩 들어와 두 리그의 구단 수를 같게 맞춥니다. 그래서 ${E.pair.parent}의 ${E.pair.wl||E.pair.city} 구단이 ${nm} 구단과 짝을 이룹니다. 두 구단은 ${when}.`,1,{});
    return 'pair'; }
  const why=`양대 리그는 리그마다 한 구단씩 들어오는데 함께 들어올 짝 도시(후보 점수와 야구 기반을 더해 ${EXP_DIR_MIN}점 이상)가 없습니다`;
  const moved=E.stage==='approved'&&(at==='found'||at==='draft')&&E.ay===G.year;
  if(moved){ E.ay=G.year+1; try{ expProtectClose('신생 구단의 1군 진입이 미뤄져 올해 특별지명은 열리지 않습니다.'); }catch(e){} for(const k of ['protection','protectAsked','protSnap'])delete E[k]; }
  const first=!E.hold||E.hold.y!==G.year; E.hold={y:G.year,why};
  if(first||moved){ news('리그',`${nm} 신생 구단, 짝 도시를 기다린다`,`${why}. ${moved?`${nm} 구단의 1군 진입을 ${E.ay+1}시즌으로 미룹니다. 해마다 다시 찾고, 짝 도시가 생기면 두 구단이 함께 들어옵니다.`:E.stage==='talk'?'표결은 예정대로 열고, 통과하면 짝 도시가 생길 때 두 구단이 함께 들어옵니다.':'한국시리즈가 끝날 때까지 짝 도시가 없으면 1군 진입을 1년 미룹니다.'}`,1,{});
    if(moved&&E.userGm)try{ mail(E.parent,'창단 단장 부임 1년 연기',`${tfull(E)}의 1군 진입이 ${E.ay+1}시즌으로 미뤄져 창단 단장 부임도 ${E.ay}년 한국시리즈 다음 날로 미뤄집니다. 그때까지는 지금 자리에서 일하고, 부임 전에는 수락을 취소할 수 있습니다.`,{kind:'경력'}); }catch(e){} }
  return 'hold'; }
function expPropose(cand,opt){ opt=opt||{}; const E=expInit(); const P=cand||popExpPick(true); if(!P)return; const W=P.wide?P:null, pc=W?W.rep:P.city; const ci=CI_CITY.find(x=>x.city===pc); const c={city:pc,region:W?W.wide:P.region||(ci&&ci.region)||popReg(pc),market:W?popMktOfFans(W.fans):ci?ci.market:popMktOf(pc)}, cn=W?W.city:pc; /* 12-15 province-wide candidate: home ballpark in the largest city, market from the summed fans */ /* market constant: CI_CITY's, else the model value for a one-club city */
  const used=new Set(G.teams.map(t=>t.nick)); const nick=withRng(rngHash('expNick',G.year,c.city),()=>pick(EXP_NICK.filter(n=>!used.has(n))))||EXP_NICK_FALLBACK; const par=(typeof ownershipParent==='function'?ownershipParent({id:G.teams.length,indie:false},7).name:'새 기업');
  for(const k of ['protection','protectAsked','protSnap','userGm','gmAsk','gmBack','votes','comp','ay','uv','uvT','ask','vd','re','man','pre','preM','gmD','pre2','pair','dir','wide','wl','inv','hold'])delete E[k]; /* 지난 창단의 단장 수락·표결이 다음 창단으로 넘어가지 않게(검수 11-17 #158) */
  const vd=opt.vd??dnum(G.year+1,6,30);
  Object.assign(E,{stage:'talk',y0:G.year,city:c.city,region:c.region,market:c.market,nick,parent:par,score:P.score,vd,...(W?{wide:W.wide,wl:W.city}:{})});
  if(opt.pair)E.pair=expPairMk(opt.pair,nick,used); /* owner 12-10: one club per league after the split; RNG on a keyed stream */
  if(opt.man)return;
  const when=dobj(vd).y===G.year?`올해 ${dmd(vd)}`:`내년 ${dmd(vd)}`;
  news('리그',`${ASSOC.s}, ${expNth(E,G.teams.length)} 창단 추진${opt.alt?`(차점 도시 ${c.city})`:''}`,`${par}이(가) ${cn}를 연고로 하는 신생 구단 창단을 신청했습니다.${E.pair?` 양대 리그가 같은 수를 유지하도록 ${E.pair.parent}의 ${E.pair.city} 구단과 함께 표결합니다.`:''}${(()=>{ if(W)return ` ${W.wide} 여러 도시를 묶은 광역 연고로, 홈구장은 ${W.rep}에 둡니다(협회 창단 후보 점수 ${opt.alt?'차점':'상위'}).`; const q=popCity(c.city); return q?` ${c.city}는 인구 약 ${Math.round(q.pop)}만 명, 야구 팬 ${Math.round(q.fan*100)}%(협회 창단 후보 점수 ${opt.alt?'차점':'상위'} 도시).`:''; })()} ${when} 구단 표결로 승인 여부를 정합니다.`,2,{});
  if(!G.unemp)mail(ASSOC.s,`${expNth(E,G.teams.length)} 창단 추진 안내`,`${cn} 연고, ${par} 운영 예정.${E.pair?` ${E.pair.city} 연고, ${E.pair.parent} 운영 예정(두 구단을 한 안건으로 표결, 리그마다 한 구단).`:''} ${when} 구단 표결(3분의 2 찬성). 승인되면 그해 11월 특별지명(구단마다 보호 20명 밖 1명, 보상금 10억)을 거쳐 다음 시즌 1군에 들어옵니다.`,{kind:'리그'}); }
/* 12-07 user ballot. State on G.exp: ask (user tid asked), uv ('y'|'n'|null abstain), uvT (user tid that answered). RNG-free. */
const EXP_UV={y:'찬성',n:'반대'}; const expUvTxt=v=>EXP_UV[v]||'기권';
function expAsk(){ const E=expInit(), vd=expVd(E); if(E.stage!=='talk'||vd==null||!asEmp()||E.uvT===G.user||E.ask===G.user||G.day>=vd||G.day<vd-14)return; E.ask=G.user;
  const N=G.teams.length, need=expNeed(E,N), cashOk=avg(G.teams.map(t=>t.cash||0))>-500;
  const sit=`${E.parent}이(가) 신청한 ${E.city} 연고${E.pair?`, ${E.pair.parent}이(가) 신청한 ${E.pair.city} 연고`:''} ${expNth(E,N)} 창단안을 ${dmd(vd)} 구단 표결에 올립니다. 구단마다 한 표이고, ${N}개 구단 중 ${need}곳(${E.dir?'기준에 못 미치는 직접 제안이라 3분의 2보다 많이':'3분의 2'}) 이상이 찬성해야 승인됩니다. 기권은 찬성으로 세지 않습니다.
승인되면 11월 20일 특별지명에서 보호선수 20명 밖 1명을 내주고 보상금 10억을 받으며, 다음 시즌부터 구단 수에 맞춰 일정이 바뀝니다. 한 표 차로 부결되면 이듬해 다시 표결하고, 그보다 크게 부결되면 ${EXP_PACE[expPace()].cool||3}년 뒤에 다시 논의합니다.
리그 구단 평균 현금은 ${cashOk?'여유가 있어 찬성 분위기입니다':'빠듯해 반대 목소리가 큽니다'}.${typeof kpaAskLine==='function'?kpaAskLine('exp'):''}`;
  evNew('expV',`${expCities(E)} 신생 구단 창단안 표결`,sit,[{l:'찬성',fx:`${E.city} 구단 창단에 찬성표를 던집니다.`},{l:'반대',fx:'창단에 반대표를 던집니다.'},{l:'기권',fx:'표를 던지지 않습니다(찬성으로 세지 않음).'}],    {from:ASSOC.s,exp:Math.max(1,vd-1-G.day),def:2}); }
EVH.expV={ pick(e,i){ const E=expInit(); if(E.stage!=='talk')return ''; E.uv=i===0?'y':i===1?'n':null; E.uvT=G.user; return E.uv?`${dmd(expVd(E))} 창단 표결에서 ${E.city} 구단 창단에 ${expUvTxt(E.uv)}표를 던집니다.`:'이번 창단 표결은 기권합니다.'; } };
EV_KEY.add('expV'); EV_GM.add('expV'); /* 구단 표결: 비서에게 넘기지 않고 진행을 멈춘다(상한 표결과 같이) */
/* AI club's yes chance and its main reason to vote no (12-07: news names the no votes). Pure: no RNG. Same rule for every AI club. */
function expVoteP(t,E,cashOk,N){ const f=[]; let p=.66;
  if(cashOk)p+=.08; else { p-=.12; f.push([.12,'리그 재정이 아직 어렵다']); }
  if((t.cash||0)<-3000){ p-=.1; f.push([.1,'구단 살림이 빠듯하다']); }
  if(E.region&&popReg(t.city,t)===E.region){ p-=.1; f.push([.1,'같은 권역이라 팬과 시장을 나눠야 한다']); }
  if(t.market<1)p+=.05; else { p-=.04; f.push([.04,'중계권·공동 수입 몫이 줄어든다']); }
  if(E.dir){ const k=.04*Math.max(0,EXP_MIN-(E.score||0)); p-=k; f.push([k,'시장이 작아 리그 수입이 줄어든다']); } /* 12-14 direct proposal under the bar */
  if(N%2)p+=.05; /* odd league: one club idles every day; an even count fixes the schedule */
  try{ if(typeof kpaExpNudge==='function')p+=kpaExpNudge(); }catch(e){} /* players' association backs expansion (68b_kpa, 12-11) */
  f.sort((a,b)=>b[0]-a[0]); return {p,why:f.length?f[0][1]:'시기상조'}; }
function expVote(){ const E=expInit(); const N=G.teams.length, cashOk=avg(G.teams.map(t=>t.cash||0))>-500;
  if(asEmp()&&E.ask===G.user&&E.uvT!==G.user)for(const e of G.evs||[])if(e.k==='expV'&&!e.done)try{ evPick(e.id,e.def,true); }catch(err){} /* unanswered by vote day = abstain (event default) */
  const me=asEmp()&&E.uvT===G.user?G.user:null; let yes=0,no=0,abs=0; const noL=[], kv=[];
  for(const t of G.teams){ const r=R(); /* one main draw per club as before; the user's is discarded when they voted */
    let v; if(t.id===me)v=E.uv; else { const q=expVoteP(t,E,cashOk,N); v=r<q.p?'y':'n'; if(v==='n')noL.push([t.id,q.why]); }
    if(v)kv.push([t.id,v==='y'?1:0]);
    if(v==='y')yes++; else if(v==='n')no++; else abs++; }
  const need=expNeed(E,N);
  E.votes={yes,no,abs,need,noL:noL.map(x=>x[0]),...(me!=null?{u:E.uv||'a',ut:me}:{})};
  const tally=`찬성 ${yes} · 반대 ${no}${abs?` · 기권 ${abs}`:''}`, mine=me!=null?` 우리 구단(${tshort(me)})은 ${expUvTxt(E.uv)}${E.uv?'표를 던졌습니다':'했습니다'}.`:'';
  const why={}; for(const [tid,w] of noL)(why[w]=why[w]||[]).push(tshort(tid)); const noTxt=noL.length?` 반대: ${Object.entries(why).map(([w,L])=>`${L.join('·')}(${w})`).join(', ')}.`:'';
  try{ if(typeof kpaAfterVote==='function')kpaAfterVote('exp',kv,null,`${E.city} 신생 구단 창단안`); }catch(e){}
  for(const k of ['uv','uvT','ask'])delete E[k];
  if(yes<need){ const short=need-yes, bar=expBar(N), city=E.city; E.hist.push({y:G.year,city,ok:false,yes,need});
    const still=(popExpScores().find(x=>x.city===(E.wl||city))||{}).score>=bar;
    if(short===1&&!E.re&&still&&expAuto()){ E.re=1; E.y0=G.year; E.vd=dnum(G.year+1,6,30); news('리그',`${city} 신생 구단 창단안 한 표 차 부결`,`${tally}(필요 ${need}).${mine}${noTxt} 한 표 차라 ${G.year+1}년 ${dmd(E.vd)} 다시 표결합니다.`,1,{}); return; }
    const alt=expAuto()&&!E.pair&&E.xv!==G.year&&G.day<dnum(G.year,8,1)?popExpScores().find(x=>x.city!==city&&x.score>=bar):null;
    if(alt){ news('리그',`${city} 신생 구단 창단안 부결`,`${tally}(필요 ${need}).${mine}${noTxt} 협회는 차점 도시 ${alt.city} 창단안을 8월 31일 표결에 올립니다.`,1,{}); expPropose(alt,{vd:dnum(G.year,8,31),alt:true}); E.xv=G.year; return; }
    E.stage='idle'; delete E.re; E.cool=G.year+(EXP_PACE[expPace()].cool||3); news('리그',`${city} 신생 구단 창단안 부결`,`${tally}(필요 ${need}).${mine}${noTxt} ${E.cool}년 이후 다시 논의할 수 있습니다.`,1,{}); return; }
  E.stage='approved'; E.ay=G.year; delete E.re; news('리그',`${expFull(E)}, ${expNth(E,N)} 창단 승인`,`${tally}(필요 ${need}).${mine}${noTxt} 한국시리즈가 끝난 다음 날 단장이 부임해 FA 시장에 참여하고, 11월 20일 특별지명을 거쳐 ${G.year+1}시즌 1군에 들어옵니다.${E.hold&&!E.pair?' 다만 양대 리그는 리그마다 한 구단씩 들어오므로, 그때까지 짝 도시가 없으면 1군 진입이 1년 미뤄집니다.':''}`,2,{});
  expGmOffer(); expProtectAsk(); }
/* 12-07 manual pace: the user schedules the next club from the 도시·시장 screen. Same draft/join path as a voted club. */
function expManCands(){ return G.teams.length>=EXP_MAX||(typeof lg2ExpBlock==='function'&&lg2ExpBlock())?[]:popExpScores().filter(x=>x.score>=EXP_MIN); }
function expManYears(){ const y1=G.day<dnum(G.year,11,20)?G.year+1:G.year+2; return [y1,y1+1,y1+2]; } /* join season: the draft is on Nov 20 of the year before */
function expManWhy(city,y){ const E=expInit(); if(expPace()!=='manual')return '창단 속도가 수동일 때만 정할 수 있습니다.'; if(G.gameOver)return '게임이 끝났습니다.'; if(G.teams.length>=EXP_MAX)return `최대 ${EXP_MAX}구단입니다.`; if(typeof lg2ExpBlock==='function'&&lg2ExpBlock())return `${LG2_MUST}구단부터는 양대 리그로 나눈 뒤에 창단할 수 있습니다.`;
  if(E.stage!=='idle')return '이미 창단이 진행 중입니다.'; if(city!=null&&!expManCands().some(x=>x.city===city))return `후보 점수 ${EXP_MIN}점 이상인 도시만 고를 수 있습니다.`; if(y!=null&&!expManYears().includes(+y))return '1군 진입 시즌을 다시 고르세요.'; return ''; }
function expManGo(city,y){ const w=expManWhy(city,y); if(w)return w; y=+y; const c=expManCands().find(x=>x.city===city); let c2=null; if(typeof lg2PairExp==='function'&&lg2PairExp()){ if(G.teams.length+2>EXP_MAX)return `최대 ${EXP_MAX}구단입니다.`; c2=expManCands().find(x=>x.city!==city); if(!c2)return '양대 리그는 두 구단씩 창단합니다. 후보 점수 5점 이상인 도시가 하나 더 있어야 합니다.'; } expPropose(c,{man:true,pair:c2}); const E=G.exp; delete E.vd; E.stage='approved'; E.ay=y-1; E.man=1; expPairFix('man'); /* 12-16 shared check (no-op: the partner was picked above) */
  news('리그',`${expFull(E)}, ${expNth(E,G.teams.length)} 창단 확정`,`${E.parent}이(가) ${E.city}를 연고로 창단합니다.${E.pair?` ${E.pair.parent}의 ${E.pair.city} 구단도 함께 들어옵니다(리그마다 한 구단).`:''} ${y-1}년 한국시리즈가 끝난 다음 날 단장이 부임해 FA 시장에 참여하고, 11월 20일 특별지명을 거쳐 ${y}시즌 1군에 들어옵니다.`,2,{});
  expGmOffer(); expProtectAsk(); return `${expCities(E)} 창단을 정했습니다. ${y}시즌 1군 진입.`; }
function expManCancel(){ const E=expInit(); if(!(E.stage==='approved'&&E.man)||E.pre!=null||(E.ay===G.year&&G.day>=dnum(G.year,11,20)))return '취소할 수 있는 창단 계획이 없습니다.'; const c=E.city; expProtectClose('창단이 취소되어 특별지명이 열리지 않습니다.'); E.stage='idle'; for(const k of ['protection','protectAsked','protSnap','ay','man','userGm','gmAsk'])delete E[k];
  news('리그',`${c} 신생 구단 창단 계획 취소`,`${ASSOC.s}가 ${c} 창단 계획을 거둬들였습니다.`,0,{}); return `${c} 창단 계획을 취소했습니다.`; }
function expGmOffer(){ const E=expInit(); if(G.gameOver||!(G.unemp||(G.rep??50)>=60))return; E.gmAsk=G.year; if(hsNoPro()||jobMuted()){ E.userGm=false; return; } /* 12-06h: 'no pro offers' = the default decline, without the event */
  evNew('expGm',`신생 구단 ${tfull(E)}의 창단 단장 제안`,`${E.parent}: "새 구단의 첫 단장을 맡아 주십시오. 특별지명부터 코칭스태프 구성까지 처음부터 함께 만들고 싶습니다."
수락하면 다른 구단 단장처럼 한국시리즈가 끝난 다음 날 부임합니다. 그날부터 FA 협상과 감독·코치진 선임(12월 1일까지)을 하고, 11월 20일 특별지명에서 기존 구단마다 보호선수 20명 밖 1명을 직접 지명합니다(11월 30일까지). 기한까지 정하지 않은 것은 구단이 대신 정합니다.`,[{l:'창단 단장 수락',fx:`한국시리즈가 끝난 다음 날 ${tfull(E)} 단장으로 부임해 FA 협상, 감독·코치진 선임, 11월 20일 특별지명을 직접 합니다. 지금 구단은 그때 떠납니다. 부임 전에는 수락을 취소할 수 있고, 부임한 뒤에는 되돌릴 수 없습니다.`},{l:'정중히 거절',fx:'지금 자리에 남습니다.'}],{def:1,exp:30,data:{},from:E.parent}); }
EVH.expGm={ pick(e,i){ const E=expInit(); if(i===0){ E.userGm=true; expProtectClose('창단 단장을 맡기로 해 기존 구단의 보호 명단 결정이 끝났습니다.'); return `${tfull(E)} 창단 단장으로 가기로 했습니다. 한국시리즈가 끝난 다음 날 부임합니다.`; } E.userGm=false; return '제안을 거절했습니다.'; },
  acts(e,i){ return i===0&&expGmCanCancel()?[{l:'창단 단장 수락 취소',a:'expGmCancel',v:e.id}]:[]; } }; /* 수락 뒤 소식함 결과에 취소 버튼(카페 11-17: 잘못 눌러 수락) */
/* 창단 단장 수락 취소(카페 11-17): 부임(12-12부터 한국시리즈 다음 날) 전까지만. 거절했을 때와 같이 신생 구단은 AI 단장이 맡고(gmOf), 모기업과의 관계만 조금 상한다(소식·명성 -1). 지금 구단주에게는 불이익이 없다 */
function expGmCanCancel(){ const E=G.exp; return !!(E&&E.userGm&&E.stage==='approved'&&E.pre==null&&!G.gameOver); }
function expGmCancel(){ if(!expGmCanCancel())return '부임한 뒤에는 되돌릴 수 없습니다.'; const E=G.exp; E.userGm=false; E.gmBack=G.year; G.rep=clamp((G.rep??50)-1,0,100);
  news('리그',`${tfull(E)}, 창단 단장 다시 찾는다`,`창단 단장으로 내정됐던 ${G.unemp?'야인 단장':tshort(G.user)+' 단장'}이(가) 수락을 거둬들였습니다. ${E.parent}은(는) "아쉽지만 존중한다"며 다른 후보를 찾습니다.`,1,{});
  mail(E.parent,'창단 단장 수락 취소 확인',`${tfull(E)} 창단 단장 수락을 취소했습니다. ${G.unemp?'야인으로 남아 다른 제의를 기다립니다.':`${tname(G.user)} 단장으로 그대로 남고, 지금 계약도 그대로입니다.`}\n\n${E.parent}: "아쉽지만 결정을 존중합니다. 창단 단장은 다른 분께 맡기겠습니다."`,{kind:'경력'});
  expProtectAsk(); return `${tfull(E)} 창단 단장 수락을 취소했습니다. ${G.unemp?'야인으로 남습니다.':`${tshort(G.user)}에 그대로 남습니다.`}`; }
/* 신생 구단 실사 얼굴(카페 11-19 댄싱고구마: 11구단 선수·코치가 전부 그림 얼굴). 얼굴 사진 시트는 구단 홈 유니폼으로 미리 합성돼 있어 원년 10구단(TEAM_DEF 0~9)만 있다.
   v23부터 11·12구단은 전용 유니폼 시트(FACE23, 키트 EXP_KIT)로 그린다. 이 함수는 얼굴 배정 범위(같은 사람 유지)와, 전용 시트가 없거나 못 받을 때의 대체 시트를 정한다(77_assets_ui.js f6A·f23Fb).
   신생 구단은 원년 구단 중 색(hue)이 가장 가까운 구단의 사진 시트를 빌려 쓴다. 다른 신생 구단이 이미 빌린 시트는 피한다. 난수 없이 정해 G.faceT[구단]=시트 구단으로 남긴다(한 번 정하면 그대로) */
function faceTeamOf(tid){ if(tid==null||!Number.isInteger(+tid))return null; tid=+tid; const n=TEAM_DEF.length; if(tid>=0&&tid<n)return tid;
  if(typeof G==='undefined'||!G||!G.teams||!G.teams[tid])return null; const M=G.faceT=G.faceT||{}; if(Number.isInteger(M[tid])&&M[tid]>=0&&M[tid]<n)return M[tid];
  const used=new Set(Object.keys(M).filter(k=>+k!==tid).map(k=>M[k])), hu=x=>((+x||0)%360+360)%360, h=hu(tid>=n+2&&expKit(tid)?expLegacyHue(tid):G.teams[tid].hue), d=b=>{ const x=Math.abs(h-hu(TEAM_DEF[b].hue)); return Math.min(x,360-x); };
  let C=TEAM_DEF.map((x,i)=>i).filter(i=>!used.has(i)); if(!C.length)C=TEAM_DEF.map((x,i)=>i); C.sort((a,b)=>d(a)-d(b)||a-b); return M[tid]=C[0]; }
/* 예전 저장 수리(불러올 때, 여러 번 해도 같음·난수 없음): 시트 구단이 없는 신생 구단에 정해 준다 */
function faceTMigrate(){ if(typeof G==='undefined'||!G||!G.teams)return 0; let n=0; for(let i=TEAM_DEF.length;i<G.teams.length;i++){ const had=G.faceT&&G.faceT[i]!=null; if(faceTeamOf(i)!=null&&!had)n++; } return n; }
/* 신생 구단 색을 키트(EXP_KIT, 01_rules.js)에 맞춘다(카페 11-19, v23 유니폼). 예전 저장은 창단 때 hue를 해시로 정해 유니폼 사진과 색이 달랐다.
   불러올 때 실행: 난수 없음·여러 번 해도 같음. 구단 색(tpal)은 번호로 키트 색을 쓰므로 hue만 고친다. 사진 시트를 빌린 기록(G.faceT)은 그대로 둔다(전용 시트가 없을 때만 쓰는 대체 경로) */
function expKitMigrate(){ if(typeof G==='undefined'||!G||!G.teams)return 0; let n=0; for(let i=TEAM_DEF.length;i<G.teams.length;i++){ const t=G.teams[i], k=expKit(i); if(t&&k&&t.hue!==k.hue){ t.hue=k.hue; n++; } } return n; }
/* 새 구단 만들기 */
function expLegacyHue(id){ return Math.round(u01('expHue',id)*360); }
function expAddTeam(){ const E=expInit(), id=G.teams.length; const t={id,city:E.city,nick:E.nick,code:E.city.slice(0,2),hue:expKit(id)?expKit(id).hue:expLegacyHue(id),market:E.market||.88,mkt0:E.market||.88,region:E.region||'충청',cash:4000,pop:E.dir?.8:.9,...(E.dir?{dir:{y:G.year+1,s:E.score}}:{}),trust:60,rel:50,owner:'pr',mode:'rebuild',scoutSd:rnd(4,9),capOver:0,expW:.5,rot:0,fac:2,born:G.year+1,...(E.wide?{wide:E.wide}:{})};
  if(E.inv&&E.inv.c&&E.stage==='approved')t.cash-=E.inv.c; /* 12-15 stadium pledge paid by the founding club */
  G.teams.push(t); try{ if(!(WORLD_BUILD>0))aiPlanSet(t,'next','',true); }catch(e){} /* longrun 12-12: an AI-run new club starts on the 'next' plan (regulars aged 25-30, short veterans) instead of rebuild mode: since AI_BUILD_MAX=0 no club keeps rebuilding after its first plan review anyway, but the founding winter's FA market was shut to it */ try{ popClubJoined(E.city); if(G.pop&&G.pop.w>0||t.dir)t.market=popMkt(t); }catch(e){} const S=stadOf(id); S.name=`${E.city} 야구장`; S.cap=17000; S.built=G.year-ri(5,25); if(E.inv&&EXP_INV[E.inv.lv])S.built=Math.max(S.built,G.year-EXP_INV[E.inv.lv].age); S.dim={lf:98,cf:121,rf:98,wl:3,wc:3,wr:3};
  G.mgr[id]=mkMgr(); G.mgr[id].yrs=3; try{ coachInit(); }catch(e){} if(G.sea&&G.sea.rec&&!G.sea.rec[id])G.sea.rec[id]={w:0,l:0,t:0}; try{ ownershipInit(); }catch(e){} try{ if(G.lgStaff&&!G.lgStaff[id]){ G.lgStaff[id]=stMakeTeam(t); stSync(id); } }catch(e){} /* 스카우트·분석원 */
  try{ if(G.lg2&&G.lg2.on)lg2Join(id); }catch(e){} /* 12-10 two leagues: the new club's league */ try{ faceTeamOf(id); }catch(e){} try{ amGrowPlan(id,G.year); }catch(e){} /* 12-08 virtuous cycle: new school programs open over the next seasons (13_amateur_league) */ try{ chron('found',`${tfull(E)} 창단 · ${G.year+1}시즌 1군 진입`,null,id,{source:'found:'+id}); }catch(e){} return id; }
/* 모기업은 창단 추진 기사에 나온 이름 하나로(검수 11-17 #159: 기사는 E.parent, 운영 화면은 ownershipParent(g=0)라 이름이 달랐다) */
function expParentSync(){ const E=G.exp, O=G.ownership; if(!E||!O||!O.clubs)return; for(const h of E.hist||[]){ if(!h.ok||h.tid==null)continue; const nm=h.parent||(h.tid===E.tid?E.parent:null), s=O.clubs[h.tid], t=G.teams[h.tid];
    if(!nm||!s||!s.parent||!t||(s.generation||0)>0||s.parent.ed||s.parent.name===nm||s.parent.id!=='parent:'+h.tid+':0')continue; /* 인수로 바뀐 모기업, 에디터로 고친 이름(par.ed, cafe 12-14)은 그대로 */ s.parent={...s.parent,name:nm}; } }
/* 예전 저장 수리(불러올 때, 여러 번 해도 같음): 창단을 마친 'done' → 'idle'(#158), 모기업 이름(#159), 창단 단장 부임 전에 온 다른 구단 제의(#164) */
function expMigrate(){ const E=G&&G.exp; if(!E)return; if(E.stage==='done')E.stage='idle'; expProtectAsk();
  if(E.tid!=null&&E.parent)for(const h of E.hist||[])if(h.ok&&h.tid===E.tid&&!h.parent)h.parent=E.parent;
  try{ expParentSync(); }catch(e){}
  if(E.tid!=null&&E.last!=null&&G.user===E.tid&&!G.unemp&&G.gmSinceD===(E.gmD??dnum(E.last,11,20)))for(const o of [...(G.jobs||[])])if(!o.done&&o.tid!==E.tid&&o.exp<G.gmSinceD+12)try{ jobAnswer(o.tid,false,true); }catch(e){} } /* 제의 기한은 12일 이상: 부임일+12 전에 끝나는 제의는 부임 전에 온 것 */
/* 12-08 (cafe sere라온: accepted the new-club GM post and arrived to picks and staff already made). Same rule for every new club: its GM picks one player
   outside each club's 20 protected by Nov 30 and hires the manager/coaches by Dec 1; what is left open then falls to the club's front office
   (pick = best by aiVal as before, manager = the one drawn at founding, coaches from the vacancy market). An AI GM decides at once on Nov 20, as before.
   A user GM arrives the day after the Korean Series (expFound, 12-12; old saves on Nov 20). RNG: protection/picks are aiVal sorts (no RNG); the filler and the founding manager are drawn on Nov 20 as before. */
const EXP_PROTECT_N=rule('expProtectN');
/* cafe 12-14 (same rule as the 2nd-year draft, 94 protLate): this winter's FA contracts (re-signed or new) are exempt, and a player who joined after the club submitted its 20 is not draftable;
   neither takes a protection slot. AI clubs' lists are made on the draft day, so only the FA rule reaches them. No RNG */
// A national call-up changes availability through Nov 19. The contract stays
// with this club, including in the immutable list captured at submission.
function expProtectPool(tid,day=G.day){
  const E=G.exp, snap=E?.stage==='approved'&&E.ay===G.year?E.protSnap?.[tid]:null;
  return domPayOf(tid).filter(p=>!p.prospect&&!(p.mil&&p.mil.until>day)&&
    !sisFlAwayOn(p)&&!(p.lastFA!=null&&p.lastFA>=G.year)&&!protLate(snap,p));
}
function expProtectRank(tid,pool){ const t=team(tid), V=new Map(pool.map(p=>[p,protVal(t,p)])); return pool.slice().sort((a,b)=>V.get(b)-V.get(a)||a.id-b.id); } /* cafe 12-14 (히프라시스): ranked by aiVal (salary surplus) it left 30-something stars unprotected while protecting 35-41 OVR kids; use the same on-field protection value as FA compensation (protVal). Deterministic, no RNG */
function expProtectEnd(E){ return dnum(E.ay,11,19); }
function expProtectAsk(){ const E=G.exp;
  if(WORLD_BUILD||G.gameOver||G.unemp||!team(G.user)||E.userGm||E.stage!=='approved'||E.ay!==G.year||G.day<dnum(E.ay,11,6)||G.day>expProtectEnd(E))return;
  const tid=G.user; if(E.protectAsked?.[tid])return;
  const e=evNew('expProtect','특별지명 보호선수 20명 정하기','신생 구단은 보호 명단 밖에서 우리 선수 1명을 지명할 수 있습니다. 국내 선수 20명을 직접 고르거나 구단 추천에 맡길 수 있습니다.',
    [{l:'보호선수 고르기',fx:'구단 추천 20명을 바탕으로 명단을 정합니다.'},{l:'구단 추천에 맡기기',fx:'지명일에 구단이 보호 명단을 정합니다.'}],
    {def:1,key:true,exp:expProtectEnd(E)-G.day,data:{tid,y:E.ay},from:ASSOC.s});
  (E.protectAsked=E.protectAsked||{})[tid]=e.id;
}
function expProtectState(e){ const E=G.exp;
  if(!e||e.k!=='expProtect'||e.done||evExpired(e)||G.unemp||G.gameOver||E?.stage!=='approved'||E.userGm||e.data.tid!==G.user||e.data.y!==E.ay||E.protectAsked?.[G.user]!==e.id)return null;
  return expProtectRank(G.user,expProtectPool(G.user,dnum(E.ay,11,20)));
}
function expProtectValid(e,ids){ const pool=expProtectState(e);
  return !!pool&&Array.isArray(ids)&&ids.length===EXP_PROTECT_N&&new Set(ids).size===EXP_PROTECT_N&&ids.every(id=>pool.some(p=>p.id===id));
}
function expProtectSubmit(id,ids){ const e=(G.evs||[]).find(x=>x.id===id);
  if(!expProtectValid(e,ids))return '현재 지명 대상인 국내 선수 20명을 골라 주세요.';
  e.data.ids=ids.slice(); return evPick(id,0);
}
EV_KEY.add('expProtect');
EVH.expProtect={can(e,i){ return i===0&&!expProtectValid(e,e.data.ids)?'국내 선수 20명을 골라 주세요.':''; },
  pick(e,i){ if(i!==0)return '지명일에 구단 추천 명단을 사용합니다.';
    const E=G.exp; if(!(E.protSnap&&E.protSnap[e.data.tid]))(E.protSnap=E.protSnap||{})[e.data.tid]=expProtectPool(e.data.tid,dnum(E.ay,11,20)).map(p=>p.id); (E.protection=E.protection||{})[e.data.tid]=e.data.ids.slice(); delete e.data.ids; return '특별지명 보호선수 20명을 확정했습니다.';
  }
};
function expProtectClose(reason){ const E=G.exp;
  for(const [tid,id] of Object.entries(E.protectAsked||{})){
    const e=(G.evs||[]).find(x=>x.id===id); if(!e||e.done)continue;
    if(!reason){ evPick(id,e.def,true); continue; }
    e.done=true; e.void=true; e.res=reason; delete E.protectAsked[tid];
    const m=(G.mail||[]).find(x=>x.id===e.mid); if(m){ m.acts=[]; m.imp=false; m.body+='\n\n'+reason; }
    G.stops=(G.stops||[]).filter(x=>x.id!==e.mid);
  }
}
/* longrun 12-12: the new club ranked special-draft candidates by aiVal (surplus value net of salary), so it took cheap prospects (31-49) while 57-71 veterans were left unprotected,
   and founded clubs finished .320-.373. It has the whole cap free and its founding parent pays (NC/KT took established regulars), so it ranks by playing value now: current ability
   (same position/scouting read as aiVal) plus half the upside for 26 and under, 2 points less per year from 31; salary is not a cost here. Pre-expansion saves (3 worlds): picks average
   +2..4 display points over the aiVal picks (full current-ability ranking was +6 and made the first probes finish .48-.58). Order of the AI pick and of the user's recommended list. No RNG */
function expSdVal(t,p){ const ps=pvShift(p), o=ovr(p)+ps+hn('o'+t.id,p.id)*3+seenDelta(t,p), pt=p.pot+ps+potSeenIn(t,p); const eff=o+(p.age<=26?Math.max(0,pt-o)*.5:0)-(p.age>=31?(p.age-30)*2:0); return Math.pow(Math.max(0,eff-36),1.7)/10*(milFree(p)&&p.age>=26?.82:1); }
function expSdPool(tid,pin){ const t=team(tid), E=G.exp, out=[]; for(const o of G.teams){ if(o.id===tid||o.born>G.year)continue; /* 12-10 pair founding: the other new club is not a source */ const pool=expProtectPool(o.id);
    const eligible=new Set(pool.map(p=>p.id)), saved=pin?pin[o.id]:E?.stage==='approved'&&E.ay===G.year&&!E.userGm?E.protection?.[o.id]:null;
    const ranked=expProtectRank(o.id,pool).map(p=>p.id); const prot=new Set([...new Set([...(saved||[]).filter(id=>eligible.has(id)),...ranked])].slice(0,EXP_PROTECT_N)); const c=pool.filter(p=>!prot.has(p.id)).sort((a,b)=>expSdVal(t,b)-expSdVal(t,a)||a.id-b.id); if(c.length)out.push({o:o.id,c:c.map(p=>p.id)}); } return out; }
function expSdTake(tid,oid,pid){ const p=G.players[pid], o=team(oid), E=expInit(); if(!p||!o||p.team!==oid)return ''; mvLog('특별지명',p,oid,tid); p.team=tid; delete p.listed; delete p.aiListed; { const nt=team(tid); if(nt&&nt.born!=null)p.expSd={t:tid,y:nt.born}; } /* trade lock through the first season (94 expSdLock) */ o.cash+=1000; E.comp=(E.comp||0)+1000;
  const s=`${tshort(oid)} ${p.name}(${posLabel(p)}, ${dvSeen(p)})`; (E.sdL=E.sdL||[]).push(s); return s; }
/* 나머지: 독립리그·신인급으로 국내 선수 n명까지 */
/* review10 12-12: off = (pitchers the pre-12-12 aiVal picks would have taken) - (pitchers actually taken). newPlayer draws main R() differently for pitchers and
   batters, so the main-stream loop decides pitcher/batter as it did before the expSdVal ranking; afterwards the |off| players of the wrong kind are replaced by
   players drawn on a club-seeded stream, so the roster still ends at 26 pitchers. off=0 (user path, old saves) is the old function exactly. */
function expFillMk(tid,i,isP){ const bpos=['C','C','C','1B','2B','2B','3B','SS','SS','LF','CF','CF','RF']; const age=ri(20,31), b=clamp(N(41,5),28,56);
  const p=newPlayer({age,isP,pos:isP?undefined:bpos[i%bpos.length],base:b,pot:b+ri(0,age<=25?12:4),team:tid,svc:clamp(age-20,0,8)}); p.sal=round5(Math.max(MIN_SAL,marketSal(ovr(p))*.5)); return p; }
function expFill(tid,n,off){ off=off||0; let i=0; const made=[]; while(domestic(tid).length<n&&i<80){ const isP=domestic(tid).filter(p=>p.isP).length+off<26; made.push(expFillMk(tid,i,isP)); i++; }
  if(!off)return; const wrongP=off<0, k=Math.abs(off), drop=made.filter(p=>!!p.isP===wrongP).slice(-k);
  for(const p of drop){ delete G.players[p.id]; } if(drop.length)apDirty();
  withRng(rngHash('expfill1212',tid,G.year),()=>{ for(let j=0;j<drop.length;j++)expFillMk(tid,i+j,!wrongP); }); }
function expSdNews(tid){ const E=expInit(); news('리그',`${tshort(tid)} 특별지명 결과`,`구단마다 보호선수 20명 밖에서 1명씩 지명했습니다(보상금 구단당 10억, ${E.parent} 창단 출자금으로 지급).\n`+(E.sdL||[]).join('\n'),2,{tid}); }
/* owner 12-10 pair founding: the second club is created on a keyed stream (the main RNG sees one founding, as before) and drafts as an AI club */
function expAddPair(E){ const q=E.pair; if(!q)return null; const keep={city:E.city,nick:E.nick,market:E.market,region:E.region,parent:E.parent,wide:E.wide,inv:E.inv};
  Object.assign(E,{city:q.city,nick:q.nick,market:q.market,region:q.region,parent:q.parent,wide:q.wide,inv:undefined}); /* the stadium pledge is the named city's, not the partner's */ try{ return withRng(rngHash('expPair',G.year,q.city),()=>expAddTeam()); } finally{ Object.assign(E,keep); } }
function expPairDraft(E,tid2,prot){ return withRng(rngHash('expPairDraft',G.year,tid2),()=>expPairDraft0(E,tid2,prot)); }
function expPairDraft0(E,tid2,prot){ const keep=E.sdL||[]; E.sdL=[]; const pool2=expSdPool(tid2,prot||{}), t2=team(tid2); let off=0; for(const x of pool2){ const old=x.c.map(id=>G.players[id]).filter(Boolean).sort((a,b)=>aiVal(t2,b)-aiVal(t2,a))[0], now=G.players[x.c[0]]; off+=(old&&old.isP?1:0)-(now&&now.isP?1:0); } /* same pitcher off-count as the AI special pick (review 10) */ for(const x of pool2)expSdTake(tid2,x.o,x.c[0]); withRng(rngHash('expPairFill',G.year,tid2),()=>expFill(tid2,50,off));
  news('리그',`${tshort(tid2)} 특별지명 결과`,`구단마다 보호선수 20명 밖에서 1명씩 지명했습니다(보상금 구단당 10억, ${E.pair.parent} 창단 출자금으로 지급).\n`+E.sdL.join('\n'),2,{tid:tid2}); E.sdL=keep; }
/* 특별지명 */
function expDraft(){ const E=expInit(); if(expPairFix('draft')==='hold')return null; /* 12-16 two leagues: partner or a year's wait (old saves founding on draft day) */ const pre=E.pre!=null&&team(E.pre)?E.pre:null, pre2=E.pre2!=null&&team(E.pre2)?E.pre2:null; const user=!!(E.userGm&&!G.gameOver), tid=pre??expAddTeam(); let tid2=E.pair?(pre2??(user?expAddPair(E):null)):null; const late2=!!(E.pair&&tid2==null); /* AI pair: the partner club is made after the first club is filled, so the first club's name draws (genName rerolls on taken names) see the same world as a one-club founding */ E.comp=0; E.sdL=[]; delete E.sd; /* 보상금은 모기업이 창단 출자금으로 따로 낸다(실제 KBO 신생 구단처럼). 구단 운영 자금에서 빼면 첫 시즌 전부터 -60억으로 시작해 빚이 불어났다(창단 테스트 11-13) */ /* pre/pre2: clubs founded the day after the Korean Series (expFound) */
  expProtectClose();
  const prot=E.protection; if(tid2!=null&&user)expPairDraft(E,tid2,prot); /* pair founding: with a user GM the partner (AI front office) picks first; otherwise the first club picks first, so its main-RNG draws match a one-club founding */
  const pool=expSdPool(tid);
  const snap=E.protSnap; delete E.protection; delete E.protectAsked; delete E.protSnap; const arrived=pre!=null&&E.gmD!=null; delete E.pre; delete E.pre2; if(E.gmD==null)E.gmD=G.day;
  E.stage='idle'; E.last=G.year; E.tid=tid; E.hist.push({y:G.year,city:E.city,ok:true,tid,parent:E.parent}); const pairHist=t2=>{ E.hist.push({y:G.year,city:E.pair.city,ok:true,tid:t2,parent:E.pair.parent}); E.tid2=t2; }; if(tid2!=null)pairHist(tid2); else delete E.tid2; try{ expParentSync(); }catch(e){} /* 창단을 마치면 다시 '검토' 단계로: 예전에는 'done'에 머물러 12구단 추진이 영영 시작되지 않았다(검수 11-17 #158). 쉼은 E.last로 */
  if(!user){ const t0=team(tid); let off=0; for(const x of pool){ const old=x.c.map(id=>G.players[id]).filter(Boolean).sort((a,b)=>aiVal(t0,b)-aiVal(t0,a))[0], now=G.players[x.c[0]]; off+=(old&&old.isP?1:0)-(now&&now.isP?1:0); }
    for(const x of pool)expSdTake(tid,x.o,x.c[0]); expFill(tid,50,off); expSdNews(tid); if(late2){ tid2=expAddPair(E); if(tid2!=null){ pairHist(tid2); try{ expParentSync(); }catch(e){} } } if(tid2!=null){ const st=E.stage; E.stage='approved'; E.protSnap=snap; try{ expPairDraft(E,tid2,prot); }finally{ E.stage=st; delete E.protSnap; } } /* pair club protects from the same Nov 20 snapshot (protLate) */ return tid; }
  if(pre==null)expFill(tid,50-pool.length); /* one place kept for each club's pick (a club founded after the Korean Series was filled then) */
  try{ const m=arrived&&G.user===tid?(E.preM||null):expGmArrive(tid); delete E.preM; /* old saves / late Korean Series: the GM arrives on draft day as before */
    E.sd={tid,end:dnum(G.year,11,30),left:Object.fromEntries(pool.map(x=>[x.o,x.c])),mgr:m?m.id:null,mgrO:m||null};
    for(const x of pool){ const top=x.c.slice(0,8).map(id=>G.players[id]).filter(Boolean); if(!top.length)continue;
      evNew('expPick',`특별지명: ${tshort(x.o)} 보호선수 밖에서 1명`,`${tshort(x.o)}이(가) 보호선수 20명을 정했습니다. 그 밖의 선수 가운데 1명을 지명합니다(보상금 10억은 ${E.parent} 창단 출자금). 구단 추천 순서로 8명까지 보여 줍니다. ${dmd(E.sd.end)}까지 고르지 않으면 구단 추천 1순위를 지명합니다.`,
        top.map(p=>({l:`${p.name} ${posLabel(p)} ${p.age}세 ${dvSeen(p)}`,fx:`${p.name}을(를) 지명합니다.`})).concat([{l:'구단 추천대로',fx:`${top[0].name}을(를) 지명합니다.`}]),{def:top.length,exp:Math.max(1,E.sd.end-G.day),data:{oid:x.o,ids:top.map(p=>p.id)},from:E.parent}); }
    if(arrived&&G.user===tid)mail(E.parent,`${tshort(tid)} 특별지명 시작`,`오늘 특별지명이 열렸습니다. 기존 ${pool.length}개 구단이 오늘 로스터로 보호선수 20명을 정했고, 구단마다 결정 메일이 왔습니다. ${dmd(E.sd.end)}까지 고르지 않은 구단은 구단 추천 1순위를 지명합니다. 그동안 FA로 데려온 선수는 이미 우리 선수라 지명과 상관없습니다.${G.mgr[tid]?'':` 감독·코치진은 12월 1일까지 정하지 않으면 구단이 감독(${m?m.name:'후보'})과 코치를 대신 선임합니다.`}`,{kind:'구단',imp:true}); else
    mail(E.parent,`${tshort(tid)} 창단 단장 부임`,`${tfull(E)} 창단 단장으로 부임했습니다. 첫 일은 두 가지입니다.\n\n1. 특별지명: 기존 ${pool.length}개 구단에서 보호선수 20명 밖 1명씩. 구단마다 결정 메일이 왔습니다. ${dmd(E.sd.end)}까지 고르지 않은 구단은 구단 추천 1순위를 지명합니다.\n2. 감독·코치진 선임: 지금 비어 있습니다. 12월 1일까지 정하지 않으면 구단이 감독(${m?m.name:'후보'})과 코치를 대신 선임합니다.\n\n당장 성적을 바라지는 않습니다. ${G.year+1}~${G.year+EXP_GRACE}시즌(창단 ${EXP_GRACE}년차까지)은 순위보다 선수 육성과 팬 기반을 보겠습니다. 첫해 순위 목표는 두지 않고, 2년차 탈꼴찌, 3년차부터 조금씩 올려 가겠습니다.`,{kind:'구단',imp:true}); }catch(e){ console.error(e); }
  return tid; }
/* 12-12 (cafe report, owner OK): the new club's GM takes office the day after the Korean Series like every other GM move, so it can
   negotiate with FAs and hire staff before the Nov 20 special draft. The club enters the league that day (same expAddTeam / expFill as on draft day,
   so a user-run and an AI-run new club are built the same way and the AI one bids in FA through the normal AI FA loops). The draft stays on Nov 20:
   protection lists use the Nov 20 rosters, and players the new club signed before it are its own, never in the pool.
   A save already past the founding day without a founded club (old saves, a Korean Series ending after Nov 20) founds on draft day as before. */
function expFoundDay(){ const P=G.ps; return P&&P.done&&P.finDay!=null&&dobj(P.finDay).y===G.year?P.finDay+1:null; }
function expFound(){ const E=expInit(); if(WORLD_BUILD>0||G.gameOver||E.stage!=='approved'||E.ay!==G.year||E.pre!=null)return null; const d=expFoundDay(); if(d==null||G.day<d||G.day>=dnum(G.year,11,20))return null;
  if(expPairFix('found')==='hold')return null; /* 12-16 two leagues: no partner -> the founding waits a year */
  const n0=G.teams.length, tid=expAddTeam(); E.pre=tid; E.gmD=G.day; expFill(tid,50-n0); /* one place kept for each club's pick */ if(E.pair){ const t2=expAddPair(E); if(t2!=null){ E.pre2=t2; withRng(rngHash('expPairFill',G.year,t2),()=>expFill(t2,50-n0)); } } /* two leagues: the partner club (AI front office) joins the same day; its picks stay on Nov 20 */
  const user=!!(E.userGm&&!G.gameOver);
  if(user){ try{ E.preM=expGmArrive(tid)||null; }catch(e){ console.error(e); }
    mail(E.parent,`${tshort(tid)} 창단 단장 부임`,`${tfull(E)} 창단 단장으로 부임했습니다. 한국시리즈가 끝났으니 다른 구단 단장과 같은 날 일을 시작합니다.\n\n1. FA·스태프: 지금부터 FA 협상과 감독·코치 영입을 할 수 있습니다. 감독·코치진은 12월 1일까지 정하지 않으면 구단이 감독(${E.preM?E.preM.name:'후보'})과 코치를 대신 선임합니다.\n2. 특별지명: ${dmd(dnum(G.year,11,20))}에 기존 구단마다 보호선수 20명 밖에서 1명씩 지명합니다. 보호 명단은 그날 로스터로 정하고, 그 전에 우리가 FA로 데려온 선수는 지명과 상관없이 우리 선수입니다.\n\n당장 성적을 바라지는 않습니다. ${G.year+1}~${G.year+EXP_GRACE}시즌(창단 ${EXP_GRACE}년차까지)은 순위보다 선수 육성과 팬 기반을 보겠습니다.`,{kind:'구단',imp:true}); }
  else { let g=null; try{ g=gmOf(tid); }catch(e){} try{ news('리그',`${tfull(E)} 창단 단장 선임`,`${E.parent}이(가) ${tfull(E)} 첫 단장${g&&g.name?`으로 ${g.name}을(를)`:'을'} 선임했습니다. 한국시리즈가 끝난 다음 날부터 FA 협상과 코칭스태프 구성을 시작하고, ${dmd(dnum(G.year,11,20))} 특별지명에서 기존 구단의 보호선수 20명 밖 1명씩을 데려옵니다.`,0,{tid}); }catch(e){} }
  return tid; }
/* the user GM moves to the new club: same steps as any job change (loyal coaches, contract, other offers closed); the founding manager waits on the market as the fallback */
function expGmArrive(tid){ const E=expInit(); const wasU=!!G.unemp, old=G.user; let loyL=[]; if(!wasU)try{ loyL=meLoyalLeave(old,'move'); }catch(e){} if(!wasU&&G.myC&&G.myC.tid!=null){ myCEnd('이직'); myCRenewClose(); } G.gmSince=G.year; G.gmSinceD=G.day; switchTeam(tid); if(loyL.length)try{ aiCoachFill(old,'단장을 따라 떠난 코치 후임',loyRoles(loyL)); }catch(e){}
  const m=G.mgr[tid]; delete G.mgr[tid]; if(m){ G.mmarket=G.mmarket||[]; if(!G.mmarket.some(x=>x.id===m.id))G.mmarket.unshift(m); } const C=G.coach&&G.coach[tid]; if(C)for(const k in C)C[k]=null; /* the GM hires the staff: the founding manager waits on the market (he is the fallback), coach posts open */
  try{ meLoyalOffer(tid); }catch(e){}
  for(const o of [...(G.jobs||[])])if(!o.done&&o.tid!==tid)try{ jobAnswer(o.tid,false,true); }catch(e){} /* 다른 구단 단장 제의는 끝낸다(검수 11-17 #164: 보통 이직처럼. 남아 있으면 누르자마자 또 이직) */
  try{ myCStart(tid,{sal:Math.max(myCBase(tid),wasU?0:(G.myC&&G.myC.sal)||0),yrs:EXP_GRACE+1},'창단 단장'); }catch(e){} /* 단장 계약도 새 구단으로(창단 테스트 11-13: 옛 구단 계약이 남아 유예 중 계약 만료 판정) */
  E.gmD=G.day; return m; }
EVH.expPick={ pick(e,i){ const E=expInit(), S=E.sd; if(!S||S.fin)return '특별지명이 이미 끝났습니다.'; const oid=e.data.oid, L=S.left[oid]; if(!L)return '이미 지명했습니다.'; const ok=id=>G.players[id]&&G.players[id].team===oid;
  let pid=i<(e.data.ids||[]).length?e.data.ids[i]:null; if(pid==null||!L.includes(pid)||!ok(pid))pid=L.find(ok); delete S.left[oid]; const s=pid!=null?expSdTake(S.tid,oid,pid):''; return s?`특별지명: ${s}`:`${tshort(oid)}에서 지명할 선수가 없습니다.`; } };
EV_KEY.add('expPick'); EV_GM.add('expPick'); /* 특별지명은 단장이 직접: 비서에게 넘기지 않고 진행을 멈춘다 */
/* Dec 1: what the GM left open falls to the club's front office (same for an AI club, which has nothing left) */
function expSdFin(){ const E=expInit(), S=E.sd; if(!S||S.fin)return 0; for(const e of G.evs||[])if(e.k==='expPick'&&!e.done)try{ evPick(e.id,e.def,true); }catch(err){}
  let n=0; for(const oid of Object.keys(S.left)){ const L=S.left[oid]; delete S.left[oid]; const pid=L.find(id=>G.players[id]&&G.players[id].team===+oid); if(pid!=null&&expSdTake(S.tid,+oid,pid))n++; }
  S.fin=true; expFill(S.tid,50); expSdNews(S.tid); const me=!G.unemp&&G.user===S.tid, got=[];
  if(!G.mgr[S.tid]&&S.mgrO){ const m=S.mgrO; G.mmarket=(G.mmarket||[]).filter(x=>x.id!==m.id); m.yrs=m.yrs||3; G.mgr[S.tid]=m; got.push(`감독 ${m.name}`); }
  if(G.coach&&G.coach[S.tid])try{ for(const h of coachVacFill(S.tid,'창단 코치진',CBASE)||[])got.push(typeof h==='string'?h:'코치'); }catch(e){ console.error(e); }
  delete S.mgrO; if(me&&(n||got.length))mail(E.parent,`${tshort(S.tid)} 특별지명·선임 마감`,`12월 1일까지 정하지 않은 일을 구단이 대신 처리했습니다.${n?`\n특별지명 ${n}명: 구단 추천 1순위.`:''}${got.length?`\n선임: ${got.join(', ')}.`:''}`,{kind:'구단'}); return n; }

/* 신생 구단 외국인 혜택이 끝나는 겨울(12월 31일): 일반 외국인이 3명을 넘으면 가장 낮은 선수를 내보낸다(우리 구단이면 소식으로 알린다) */
function expFBonusEnd(){ for(const t of G.teams){ if(!t.born||!fNewBonus(t.id,G.year)||fNewBonus(t.id,G.year+1))continue; /* 혜택이 올해로 끝나는 신생 구단만(플레이 테스트 11-13: 일반 구단에 '신생 구단 혜택 종료' 방출) */ const yb=fStayOf(t.id).filter(p=>p.foreign==='용병'); /* 재계약 기간에 결별하기로 한 선수는 이미 빈자리(영입 검사와 같은 기준) */ const max=fMaxYB(t.id,G.year+1); if(yb.length<=max)continue;
  for(const p of yb.sort((a,b)=>ovr(a)-ovr(b)).slice(0,yb.length-max)){ const nm=p.name; try{ toFree(p,'신생 구단 외국인 혜택 종료'); }catch(e){ p.team=null; } if(t.id===G.user&&!G.unemp)mail(ASSOC.s,`신생 구단 외국인 혜택 종료: ${nm} 방출`,`신생 구단 혜택(일반 외국인 4명)이 끝나 3명 한도를 넘는 ${nm}을(를) 방출했습니다.`,{kind:'구단',imp:true}); } } }
