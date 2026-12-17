/* 가벼운 라이벌 뉴스와 올스타 선정. 경기 보정·징계·정규시즌 기록에는 손대지 않는다.
   별칭은 사용자 요청의 연고지 대응이다. 새 라이벌의 조건과 선정 가중치는 게임 모형이다. */
const ALL_STAR_DREAM=[1,2,3,7,8];
const allStarSide=tid=>{ const i=typeof lg2Split==='function'&&lg2Split()?lg2Of(+tid):null; return i!=null?(i===0?'드림':'나눔'):ALL_STAR_DREAM.includes(+tid)?'드림':'나눔'; }; /* 12-10 two leagues: league vs league (league 0 plays on the 드림 side, league 1 on 나눔); asgSideName gives the label */
const asgGN=(g,side)=>g&&g.lg?(side==='드림'?g.lg[0]:g.lg[1]):side; /* label of an all-star side in a stored game (two leagues: league names) */
/* plan stage 7: 'A·B 리그 대항' without a doubled '리그' (league names end in 리그) */
function asgVs(L){ return L?`${L.map(n=>String(n).replace(/\s*리그$/,'')).join('·')} 리그 대항`:'나눔·드림'; }
function asgSideName(side,y){ const A=y!=null&&G.allStars&&G.allStars[y]; const L=A&&A.lg; if(L)return side==='드림'?L[0]:L[1]; if(y==null&&typeof lg2Split==='function'&&lg2Split())return side==='드림'?lg2Name(0):lg2Name(1); return side; }
function rivalPair(a,b){const ids=[+a,+b].sort((x,y)=>x-y);return ids.join(':');}
function rivalAfterGame(day,h,a,g,post){
  if(!g||!g.score||h===a)return;
  const S=G.rivalries=G.rivalries||{pairs:{}},key=rivalPair(h,a);
  const named=key==='6:7'?'달빛대전':['0:6','0:8','6:8'].includes(key)?'전국구 맞대결':key==='0:1'?'서울 더비':''; /* 실존 구단 별칭(엘롯기)은 쓰지 않는다(플레이테스트 4 #18) */
  const r=S.pairs[key]=S.pairs[key]||{a:Math.min(h,a),b:Math.max(h,a),label:named,games:0,close:0,post:0,seasons:[],wins:{},seen:[]};
  const eid=day+':'+h+':'+a+':'+(post?'p':'r')+':'+(g.rvN=g.rvN||(G.rvSeq=(G.rvSeq||0)+1));if(r.seen.includes(eid))return; /* 경기마다 번호: 같은 날 두 경기(더블헤더)도 따로 센다(검수 11-09zq) */
  if(r.label==='엘롯기 맞대결')r.label='전국구 맞대결'; /* 예전 세이브 */
  r.seen.push(eid);if(r.seen.length>120)r.seen.shift();r.games++;
  if(!r.seasons.includes(G.year))r.seasons.push(G.year);
  const margin=g.score.h-g.score.a;if(Math.abs(margin)<=2)r.close++;
  if(post)r.post++;
  if(margin){const win=margin>0?h:a;r.wins[win]=(r.wins[win]||0)+1;}
  r.last=day;
  const born=!r.label&&r.seasons.length>=2&&r.games>=12&&((r.close>=8&&r.post>=3)||(r.inc||0)>=2); /* 스타 이적 사건이 쌓여도 라이벌이 된다 */
  if(r.label&&[h,a].includes(G.user)&&!G.unemp&&margin&&G.pr){ const won=(margin>0?h:a)===G.user; G.pr.fan=clamp(G.pr.fan+(won?1:-1)*(post?1.2:.35),0,100); } /* 라이벌전 승패는 팬 여론에 더 크게 남는다 */
  if(born){r.emerged=day;r.label=team(r.a).city+'·'+team(r.b).city+' 라이벌';}
  if(!r.label||(!born&&r.lastNews!=null&&day-r.lastNews<28))return;
  const title=born?`${r.label}, 맞대결이 쌓여 만든 새 이야기`:`${r.label}… ${tshort(h)} ${g.score.h}:${g.score.a} ${tshort(a)}`;
  const intro=born?`${r.seasons.length}시즌 동안 ${r.games}번 만나 ${r.close}번의 두 점 차 이내 승부와 ${r.post}번의 포스트시즌 맞대결을 남겼습니다. 팬들이 두 팀의 다음 대결을 기다립니다.`:key==='6:7'?'광주와 대구가 만나는 달빛대전입니다.':named==='전국구 맞대결'?'서울·광주·부산, 전국에 팬을 둔 인기 구단끼리 만났습니다. 원정 관중석까지 들어찹니다.':team(r.a).city===team(r.b).city?'같은 연고지 두 구단의 맞대결입니다.':`${team(r.a).city}·${team(r.b).city} 두 구단이 이어 온 맞대결입니다.`; /* 연고지가 다르면 '같은 연고지'라고 하지 않는다(검수 11-06) */
  const it=news('경기',title,`${intro}\n이번 경기 ${tname(h)} ${g.score.h}:${g.score.a} ${tname(a)}. 두 구단은 지금까지 ${r.games}번 맞붙었습니다.`,0,{tid:[h,a].includes(G.user)?G.user:h});
  if(it)r.lastNews=day;
}
const ASPOS=Object.freeze(['SP','MR','CP','C','1B','2B','3B','SS','OF','OF','OF','DH']);
function allStarPool(y){
  const L=[];
  for(const p of Object.values(G.players)){
    if(!asgCanPlay(p,null,G.day,y))continue; /* 재활 명단(부상 대체 복귀 대기)도 출전 불가(검수 11-08) */ /* 육성선수는 1군 등록이 안 돼 올스타에 못 나간다(검수 11-09u) */
    const h=seasonTotal(p,y,'1군');if(!h||(p.isP?(h.outs||0)<30:(h.pa||0)<50))continue;
    const w=warOf(h,p),rate=p.isP?pRate(h):bRate(h);
    const stats=p.isP?w*.8+(h.w||0)*.04+(h.sv||0)*.025+clamp(5-rate.era,-2,3)*.15:w*.8+(h.hr||0)*.035+(h.h||0)*.005+(h.sb||0)*.01;
    const fan=stats+clamp(p.pop||0,0,100)*.005+Math.min(4,(p.aw||[]).length)*.04;
    let slot=h.pos||p.pos;
    if(p.isP)slot=(h.gs||0)>=3?'SP':(h.sv||0)>=(h.hld||0)&&h.sv>0?'CP':'MR';
    else if(['LF','CF','RF'].includes(slot))slot='OF';
    L.push({p,h,w,slot,score:.7*fan+.3*stats});
  }
  return L.sort((a,b)=>b.score-a.score||a.p.id-b.p.id);
}
function allStarSnapshot(x,starter,reason,slot,d){return {id:x.p.id,name:x.p.name,t:x.p.team,t0:x.p.team,pos:x.h.pos||x.p.pos,slot:slot||x.slot,isP:!!x.p.isP,starter,reason,line:statLine(x.h,x.p),w:+x.w.toFixed(1),...(d!=null?{d}:{})};} /* d: 대체 선수 기록 기준일(검수 11-09zq) */
/* QC 12-18: one All-Star award label for every path (league names in two-league years) and one entry per player per year. */
function asgAwardLabel(y,side){ return `${y} 올스타(${asgSideName(side,y)})`; }
function asgAwardYear(p,y){ const pre=`${y} 올스타(`; return (p&&p.aw||[]).find(l=>typeof l==='string'&&l.startsWith(pre)&&l.endsWith(')'))||null; }
function asgAwardAdd(p,y,side){ if(!p||asgAwardYear(p,y))return false; return addAward(p,asgAwardLabel(y,side)); }
const ASG_PSLOT=['SP','MR','CP'];
/* QC 12-18: a replacement takes the dropped player's kind of slot: pitcher slots only pitchers, batter slots only batters.
   Same club first when the club would lose its only representative, then the side's next-best by slot, then by kind. */
function asgRepPick(old,F,needRep){ const P=ASG_PSLOT.includes(old.slot)||!!old.isP, kind=x=>!!x.p.isP===P;
  return (needRep&&(F(x=>x.p.team===old.t&&x.slot===old.slot&&kind(x))||F(x=>x.p.team===old.t&&kind(x))))||F(x=>x.slot===old.slot&&kind(x))||F(kind); }
/* QC 12-18: when no same-kind player of the dropped player's club can fill the slot, the club keeps a representative as a reserve (own slot, no Best-12 mark). */
function asgClubRep(A,side,old,F){ const L=A.teams[side]; if(!L||allStarSide(old.t)!==side||L.some(y=>y.t===old.t))return null;
  const x=F(x=>x.p.team===old.t); if(!x)return null; const next=allStarSnapshot(x,false,'구단 대표 추천',null,G.day); L.push(next); (A.clubRep||(A.clubRep=[])).push({id:next.id,side,d:G.day,for:old.id}); asgAwardAdd(x.p,A.y,side); return next; }
function allStarSelect(){
  const y=G.year;G.allStars=G.allStars||{};if(G.allStars[y])return G.allStars[y];
  const pool=allStarPool(y),A={y,day:G.day,event:G.cal.asg,teams:{},withdrawn:[],played:false,...(typeof lg2Split==='function'&&lg2Split()?{lg:[lg2Name(0),lg2Name(1)]}:{})};
  for(const side of ['나눔','드림']){
    const P=pool.filter(x=>allStarSide(x.p.team)===side),L=[],used=new Set();
    const add=(x,starter,reason,slot)=>{if(!x||used.has(x.p.id))return;used.add(x.p.id);L.push(allStarSnapshot(x,starter,reason,slot));};
    const SL=ASPOS;
    SL.forEach((slot,i)=>{ const later=SL.slice(i+1), fp=P.filter(x=>x.p.isP&&!used.has(x.p.id));
      const x=P.find(x=>!used.has(x.p.id)&&x.slot===slot)||(['SP','MR','CP'].includes(slot)?fp.find(x=>!later.includes(x.slot))||fp[0]:slot==='DH'?P.find(x=>!x.p.isP&&!used.has(x.p.id)):null); /* 빈 투수 자리는 뒤 자리(마무리 등)에 쓸 후보를 남기고 채운다(검수 11-09zq) */
      add(x,true,'팬·선수 평가를 합친 베스트12',x&&x.slot!==slot?slot:null); /* 다른 자리로 채우면 맡은 역할로 기록(지명타자 검수 11-08, 투수 검수 11-09zq) */
    });
    for(const t of G.teams.filter(t=>allStarSide(t.id)===side))if(!L.some(x=>x.t===t.id))add(P.find(x=>x.p.team===t.id&&!used.has(x.p.id)),false,'구단 대표 추천');
    /* Reserve a pitcher for each regulation inning inside the normal 26-player roster. */
    let pitchers=L.filter(x=>x.isP).length;
    for(const x of P){
      if(L.length>=26||pitchers>=ASG_REG_PITCHERS)break;
      if(x.p.isP&&!used.has(x.p.id)){add(x,false,'전반기 기록을 바탕으로 추천'); pitchers++;}
    }
    for(const x of P){if(L.length>=26)break;add(x,false,'전반기 기록을 바탕으로 추천');}
    A.teams[side]=L;
  }
  G.allStars[y]=A; try{ asgFanRank(A,pool); }catch(e){} /* 팬 투표 순위(93c, 올스타 화면 명단) */
  for(const side of ['나눔','드림'])for(const x of A.teams[side]){
    asgAwardAdd(G.players[x.id],y,side);
  }
  const mine=Object.values(A.teams).flat().filter(x=>x.t===G.user);
  news('선수',`${y} ${asgVs(A.lg)} 올스타 선정 발표`,`${dmd(A.event-2)}~${dmd(A.event+1)}은 올스타 휴식기입니다. ${mine.length?`${tshort(G.user)}에서는 ${mine.map(x=>x.name+(x.starter?'(베스트12)':'(추천)')).join(', ')} 선수가 뽑혔습니다.`:'우리 구단의 선정 선수는 없습니다.'} 명단은 팬·선수 평가와 추천으로 꾸렸고, 올 시즌 1군 기록을 기준으로 했습니다.`,0,{tid:G.user,act:{l:'올스타 명단',a:'leagueEvents',v:String(y)}});
  const notice=mail('홍보팀',`${y} 올스타 명단 발표`,`${dmd(A.event)} ${asgVs(A.lg)} 올스타 행사.\n우리 구단: ${mine.map(x=>x.name).join(', ')||'선정 선수 없음'}\n올스타 휴식기 ${dmd(A.event-2)}~${dmd(A.event+1)}에는 정규시즌 경기가 없습니다.`,{kind:'기록',acts:[{l:'올스타 명단',a:'leagueEvents',v:y}]});
  notice.pids=mine.map(x=>x.id); /* 발표 순서 그대로. 이후 부상 교체나 이적과 무관하다. */
  return A;
}
function allStarDaily(){
  try{ asgVoteDaily(); }catch(e){ console.error(e); } /* 팬 투표 중간 발표(93b_all_star_game) */
  if(!G.cal||!G.sea||G.sea.y!==G.year||G.day<G.cal.asg-14)return; const prior=(G.allStars||{})[G.year];if(G.day>G.cal.asg+1&&!asgRetryDue(prior))return;
  const A=allStarSelect();A.withdrawn=A.withdrawn||[];if(asgRetryDue(A)){A.evAttempt=A.evAttempt??G.day;if(!A.game){A.played=false;delete A.evDone;}}
  if(!A.game&&!A.played)for(const side of ['나눔','드림'])for(const x of A.teams[side]){ const p=G.players[x.id]; if(p&&p.team!=null&&allStarSide(p.team)===side&&x.t!==p.team)x.t=p.team; } /* 같은 진영 안 이적: 다음 날부터 지금 구단으로(검수 11-06, 11-09zq) */
  if(G.day>=G.cal.asg-1&&!A.game&&!A.played){ /* 행사가 끝나면 명단·수상 이력은 확정 */
    const pool=allStarPool(G.year), left=Math.max(0,G.cal.asg-G.day), ev=Math.max(G.day,G.cal.asg); /* 자격은 행사 당일 기준: 그날 돌아오는 선수는 출전(검수 11-09zq) */
    for(const side of ['나눔','드림'])for(let i=0;i<A.teams[side].length;i++){
      const old=A.teams[side][i],p=G.players[old.id];
      if(asgCanPlay(p,side,ev,A.y))continue;
      const used=new Set([...Object.values(A.teams).flat(),...A.withdrawn].map(x=>x.id)); /* 한 해 올스타 선정은 한 번: 앞서 빠진 선수는 다른 진영 대체로도 뽑지 않는다(검수 11-09zq) */
      const F=f=>pool.find(x=>allStarSide(x.p.team)===side&&!used.has(x.p.id)&&asgCanPlay(x.p,side,ev,A.y)&&f(x)), needRep=allStarSide(old.t)===side&&!A.teams[side].some((y,j)=>j!==i&&y.t===old.t);
      const x=asgRepPick(old,F,needRep); /* 구단 대표가 0명이 되면 같은 구단 후보 먼저(검수 11-09zq); 투수 자리는 투수만(QC 12-18) */
      if(!x){ A.withdrawn.push({...old,replacement:null,day:G.day,pending:true}); A.teams[side].splice(i,1); i--; asgClubRep(A,side,old,F); continue; } /* 대체 후보가 없어도 출전 불가 선수는 확정 명단에서 뺀다(검수 11-06) */
      const next=allStarSnapshot(x,old.starter,'출전 불가 선수의 대체 추천',old.slot,G.day);A.withdrawn.push({...old,replacement:next.id,day:G.day});A.teams[side][i]=next;
      asgAwardAdd(x.p,G.year,side); asgClubRep(A,side,old,F);

    }
    asgFillPending(A,pool,ev); try{ asgFanRank(A,pool); }catch(e){}
  }
  asgReplacementNews(A);if(asgRetryDue(A))try{asgEvent(A);}catch(e){console.error(e);}
}
/* ===== 우승·가을야구 순간 기사 =====
   횟수·연도는 G.history(이 리그에서 치른 시즌, 올해는 아직 들어가기 전)에서만 센다. 우리 구단 우승 기사는 champCelebrate가 쓴다. */
function titleYears(tid,k){ return (G.history||[]).filter(h=>k==='first'?h.order&&seasonFirst(h,tid):k==='ps'?h.order&&psQualified(h,tid):h[k]===tid).map(h=>h.y); } /* stage 6: each league's first / seeds in split seasons */
function titleRun(ys,y){ let n=1; for(let k=y-1;ys.includes(k);k--)n++; return n; } /* 올해를 포함한 연속 횟수 */
function titleSince(){ return (G.history||[]).length?G.history[0].y:G.year; }
function titleDrought(tid){ const ys=titleYears(tid,'champ'), last=ys.length?ys[ys.length-1]:null; return last==null?`${titleSince()}년 기록 이후 아직 우승이 없습니다`:`마지막 우승은 ${last}년, ${G.year-last}시즌째 무관입니다`; }
/* Qualitative regular-season celebrations. Optional state survives a rebuilt postseason object; no grants or gameplay bonuses. */
function regularTitleHidden(){
  if(G.res||G.live)return true;
  const H=G.castHold;if(!H)return false;
  const g=H.gid!=null?(G.games||[]).find(g=>g.gid===H.gid):(G.games||[])[H.g];
  return !!(g&&Number.isInteger(H.k)&&H.k>=0&&H.k<(g.pbp||[]).length);
}
function regularTitleState(article,lgTid){
  const P=G.ps;if(WORLD_BUILD||G._away||!P||!P.seedNews||P.done||P.round==='tb'||P.cur?.round==='tb'||(P.tbq||[]).length||!P.order?.length)return null;
  if(P.lg2){ /* plan stage 7: each league's first (seedsL[i][0]) gets its own celebration, kept in P.regularTitleL */ const lg=P.lg2Pend||!P.seedsL?-1:P.seedsL.findIndex(x=>x&&x[0]===lgTid), y=P.y??G.year; if(lg<0||!team(lgTid)||!Number.isInteger(y))return null;
    const R=P.regularTitleL=P.regularTitleL||{}, r=R[lgTid]&&R[lgTid].y===y?R[lgTid]:(R[lgTid]={v:1,tid:lgTid,y,d:G.day,nick:tnick(lgTid),lg,lgN:(P.lgN&&P.lgN[lg])||lg2Name(lg)}); if(article?.id&&article.tid===lgTid)r.article=article.id; return r; }
  const tid=P.order[0].tid,y=P.y??G.year;if(!team(tid)||P.seeds?.[0]!==tid||!Number.isInteger(y))return null;
  const prev=[G.sea?.regularTitle,P.regularTitle].find(r=>r&&r.v===1&&r.tid===tid&&r.y===y);
  const r=prev||{v:1,tid,y,d:G.day,nick:tnick(tid)};if(article?.id)r.article=article.id;
  if(G.sea)G.sea.regularTitle=r;P.regularTitle=r;return r;
}
function regularTitleOne(r){
  if(!r||regularTitleHidden())return;
  const own=r.tid===G.user&&!G.unemp;if(r.noted&&(!own||r.interview))return;
  { const cur=G.iv&&G.iv.nx?G.iv.base:G.iv; if(r.noted&&cur&&!cur.done&&cur.exp>=G.day)return; } /* 12-08: a situation interview (nx) does not hold this back */
  return psPrepareRun('regular-title:'+r.y+':'+r.tid,()=>{
    const t=team(r.tid),own=r.tid===G.user&&!G.unemp;
    const L=r.lgN||'', nx=L?'가을야구':'한국시리즈', ttl=L?`${L} 1위`:'정규시즌 1위'; /* split: a league's first plays on in its league series, not straight to the Korean Series */
    const quote=t.owner==='profit'?`긴 시즌을 잘 치렀습니다. 선수들 몸 상태부터 챙기고 ${nx}를 준비합시다.`:t.owner==='pr'?`팬들에게 기쁜 가을을 선물했습니다. ${nx}에서도 좋은 야구를 보여 주세요.`:`${ttl}를 축하합니다. ${nx}에서도 끝까지 집중해 주세요.`;
    if(!r.noted){
      if(!r.wire){wire('구단',`${tshort(r.tid)} 구단주, ${ttl} 축하 "${quote}"`,{tid:r.tid});r.wire=true;}
      if(own&&!r.owner){mail(t.indie?'구단 운영진':'구단주실',`${r.y} ${ttl}, 축하합니다`,quote,{kind:'구단주',imp:true,acts:[{l:'가을야구 일정',a:'go',v:'league:score'},{l:'선수단 점검',a:'go',v:'roster:glance'}]});r.owner=true;}
      if(own&&!r.fans){
        const n=[...(G.news||[]),...(G._nh||[])].find(n=>n.id===r.article)||{id:'regular:'+r.y+':'+r.tid,d:r.d,k:'경기',tid:r.tid,t:`${tshort(r.tid)}, ${r.y} ${ttl} 확정`,b:L?'1번 시드로 가을야구를 시작합니다.':'한국시리즈에 직행합니다.'};
        const comments=newsComments(n).slice(0,3).map(fpCm).join('\n');
        mail('홍보팀',`[팬 반응] ${r.y} ${ttl} 확정`,`팬들이 긴 시즌을 치른 선수단과 구단에 축하를 보내고 있습니다. “${nx}도 잘 부탁드립니다.”\n\n${comments}`,{kind:'언론',acts:[{l:'기사 보기',a:'go',v:'club:news'},{l:'팬 게시판',a:'go',v:'club:fans'}]});r.fans=true;
      }
      r.noted=true;
    }
    if(!own||r.interview)return;
    ivRequest('ps_prepare',{y:r.y,tid:r.tid});
    if(G.iv?.k==='ps_prepare'&&G.iv.d?.y===r.y&&G.iv.d?.tid===r.tid)r.interview=G.iv.id;
  });
}
function regularTitleDaily(article){
  const P=G.ps; if(P&&P.lg2){ for(const x of P.seedsL||[])if(x&&x[0]!=null)regularTitleOne(regularTitleState(article,x[0])); return; } /* plan stage 7 */
  return regularTitleOne(regularTitleState(article));
}
/* 정규시즌 순위가 확정돼 와일드카드 결정전 일정이 잡힐 때: 정규시즌 1위, 우리 구단 가을야구 진출·탈락 */
function psSeedNews(){ const P=G.ps; if(P&&P.lg2)return psSeedNewsLg2(P); if(!P||P.round==='tb'||P.cur?.round==='tb'||(P.tbq||[]).length||!P.order?.length)return; if(P.seedNews){regularTitleDaily();return;} P.seedNews=1; const y=P.y??G.year, top=P.order[0], first=top.tid;
  const fy=titleYears(first,'first'), run=titleRun(fy,y);
  const regularArticle=news('경기',`${tshort(first)}, ${y} 정규시즌 1위 확정`,`${tname(first)}이(가) ${top.w}승 ${top.l}패${top.t?` ${top.t}무`:''}로 정규시즌 1위를 차지해 한국시리즈에 직행합니다. ${run>=2?`${run}년 연속 정규시즌 1위입니다.`:fy.length?`이 리그 기록으로 ${fy.length+1}번째 정규시즌 1위(직전 ${fy[fy.length-1]}년)입니다.`:`${titleSince()}년 기록 이후 첫 정규시즌 1위입니다.`}`,first===G.user&&!G.unemp?3:0,{tid:first});
  try{regularTitleDaily(regularArticle);}catch(e){console.error(e);} /* New optional reactions cannot stop existing qualification/elimination articles. */
  if(G.unemp)return; const rk=P.order.findIndex(o=>o.tid===G.user)+1, me=P.order[rk-1], nm=tshort(G.user); if(!rk||first===G.user)return;
  const py=titleYears(G.user,'ps'), pr=titleRun(py,y), lastPs=py.length?py[py.length-1]:null;
  const seeded=P.regularTieOrder?P.seeds.indexOf(G.user):rk<=5?rk-1:-1;
  const size=P.regularTieOrder?P.seeds.length:5;
  if(seeded>=0)news('경기',`${nm}, 정규시즌 ${rk}위로 가을야구 진출 확정`,`${tname(G.user)}이(가) ${me.w}승 ${me.l}패로 ${rk}위에 올라 ${seeded===0||size===2?'한국시리즈':seeded===1?'플레이오프':seeded===2||size===4?'준플레이오프':'와일드카드 결정전'}부터 포스트시즌을 치릅니다. ${pr>=2?`${pr}년 연속 가을야구입니다.`:lastPs!=null?`${y-lastPs}년 만의 가을야구입니다.`:`${titleSince()}년 기록 이후 첫 가을야구입니다.`}`,2,{fanW:2});
  else { const pool=P.regularTieOrder?G.cal.postseasonGroups?.find(g=>g.teams.includes(G.user)):null;
    const place=pool?.places??size;
    const boundary=pool?P.order.filter(o=>pool.teams.includes(o.tid))[place-1]:P.order[place-1];
    if(!boundary)return;
    const gb=((boundary.w-me.w)-(boundary.l-me.l))/2,tb=(P.tbRes||[]).slice().reverse().find(x=>x.pos===place&&x.l===G.user&&x.w===boundary.tid),pts=tb&&[tb.w,tb.l].includes(tb.h)&&Array.isArray(tb.p)&&tb.p.length>=2&&tb.p.every(Number.isFinite)?`${tb.p[tb.h===tb.l?0:1]}–${tb.p[tb.h===tb.w?0:1]}로 `:'',reason=tb?`${tb.group?tb.group+' ':''}${tb.pos}위 결정전에서 ${tshort(boundary.tid)}에 ${pts}패해`:`${place}위 ${tshort(boundary.tid)}에 ${gb}경기 뒤져`; news('경기',`${nm}, ${rk}위로 시즌 마감… 가을야구 탈락 확정`,`${tname(G.user)}이(가) ${me.w}승 ${me.l}패로 ${reason} 포스트시즌에 나가지 못합니다. ${lastPs!=null?`마지막 가을야구는 ${lastPs}년입니다.`:`${titleSince()}년 기록 이후 아직 가을야구가 없습니다.`}`,-2); } }
/* 12-10 two leagues: each league's pennant winner, then our club's place in its league (top 3 = climax series) */
function psSeedNewsLg2(P){ if(P.seedNews)return; P.seedNews=1; const y=P.y??G.year, N=P.lgN||[lg2Name(0),lg2Name(1)]; if(P.dv)return psSeedNewsDv(P,y,N);
  for(const i of [0,1]){ const t=P.seedsL[i][0], r=(P.order||[]).find(o=>o.tid===t)||{w:0,l:0}; news('경기',`${tshort(t)}, ${y} ${N[i]} 우승(정규시즌 1위)`,`${tname(t)}이(가) ${r.w}승 ${r.l}패${r.t?` ${r.t}무`:''}로 ${N[i]} 1위를 차지했습니다. 1승을 안고 클라이맥스 최종 단계에 나갑니다.`,t===G.user&&!G.unemp?3:0,{tid:t}); }
  if(G.unemp)return; const i=lg2Of(G.user); if(i==null)return; const L=(P.order||[]).filter(o=>lg2Of(o.tid)===i), rk=L.findIndex(o=>o.tid===G.user)+1, me=L[rk-1]; if(!rk||rk===1)return; const nm=tshort(G.user);
  if(rk<=3)news('경기',`${nm}, ${N[i]} ${rk}위로 가을야구 진출 확정`,`${tname(G.user)}이(가) ${me.w}승 ${me.l}패로 ${N[i]} ${rk}위에 올라 클라이맥스 1단계(3전 2선승, ${rk===2?'홈':'원정'})부터 포스트시즌을 치릅니다.`,2,{fanW:2});
  else news('경기',`${nm}, ${N[i]} ${rk}위로 시즌 마감… 가을야구 탈락 확정`,`${tname(G.user)}이(가) ${me.w}승 ${me.l}패로 ${N[i]} ${rk}위에 머물러 포스트시즌에 나가지 못합니다.`,-2); }
/* stage 3 (divisions): division winners, then the user's place */
function psSeedNewsDv(P,y,N){ const rec=t=>(P.order||[]).find(o=>o.tid===t)||{w:0,l:0}, wl=r=>`${r.w}승 ${r.l}패${r.t?` ${r.t}무`:''}`;
  for(const i of [0,1])for(const t of P.seedsL[i].slice(0,2)){ const d=lg2Div(t); news('경기',`${tshort(t)}, ${y} ${lg2DivName(i,d)} 우승`,`${tname(t)}이(가) ${wl(rec(t))}로 ${lg2DivName(i,d)} 1위를 차지했습니다. ${N[i]} ${P.seedsL[i].indexOf(t)+1}번 시드로 와일드카드 시리즈를 홈에서 치릅니다.`,t===G.user&&!G.unemp?3:0,{tid:t}); }
  if(G.unemp)return; const i=lg2Of(G.user); if(i==null)return; const k=P.seedsL[i].indexOf(G.user), nm=tshort(G.user), d=lg2Div(G.user), L=(P.order||[]).filter(o=>lg2Of(o.tid)===i&&lg2Div(o.tid)===d), rk=L.findIndex(o=>o.tid===G.user)+1, me=rec(G.user);
  if(k>=2)news('경기',`${nm}, ${N[i]} 와일드카드로 가을야구 진출`,`${tname(G.user)}이(가) ${wl(me)}로 ${N[i]} ${k+1}번 시드를 받아 와일드카드 시리즈(3전 2선승, 원정)부터 포스트시즌을 치릅니다.`,2,{fanW:2});
  else if(k<0)news('경기',`${nm}, ${lg2DivName(i,d)} ${rk}위로 시즌 마감… 가을야구 탈락 확정`,`${tname(G.user)}이(가) ${wl(me)}로 ${lg2DivName(i,d)} ${rk}위에 머물러 포스트시즌에 나가지 못합니다.`,-2); }
/* 우리 구단이 한국시리즈 전 라운드에서 떨어질 때 */
function psOutNews(round,res,s){ if(G.unemp||!res||res[1]!==G.user||round==='ks'||round==='tb')return; const nm=tshort(G.user), why=s&&res[3]>=res[2]&&typeof psEndWhy==='function'&&psEndWhy(round,res,s.gi-s.wh-s.wl,s.hi); /* plan stage 5: a level climax final goes to the 1st, a level best-of-3 to the higher seed */
  news('경기',`${nm}, ${ROUNDK[round]}에서 탈락… 가을야구 마감`,`${tname(G.user)}이(가) ${why?`${tname(res[0])}과(와) ${res[3]}승 ${res[2]}패${s.gi-s.wh-s.wl?` ${s.gi-s.wh-s.wl}무`:''}로 맞섰지만 ${/^cs2/.test(round)?'1승을 안고 시작한 1위 어드밴티지':'상위 시드 어드밴티지'}에 밀려`:round==='wc'&&res[2]<=res[3]?`${tname(res[0])}과(와) ${res[3]||res[2]?`${res[3]}승 ${res[2]}패로 맞섰지만`:'비겼지만'} 1승을 안고 시작한 4위 어드밴티지에 밀려`:`${tname(res[0])}에 시리즈 ${res[3]}승 ${res[2]}패로 밀려`} 시즌을 마쳤습니다. ${titleDrought(G.user)}.`,-1); }
/* 한국시리즈가 끝났을 때: 다른 구단 우승, 우리 구단 준우승, 라이벌 구단 우승 */
function titleNews(ch,ru){ const y=G.year, ks=G.ps&&G.ps.res&&G.ps.res.ks; if(!ks)return; const prev=titleYears(ch,'champ'), n=prev.length+1, last=prev.length?prev[prev.length-1]:null, run=titleRun(prev,y);
  const tag=run>=2?`${run}년 연속 우승`:last==null?`${titleSince()}년 기록 이후 첫 우승`:y-last>=10?`${y-last}년 만의 우승`:`통산 ${n}번째 우승`;
  if(ch!==G.user||G.unemp)news('경기',`${tname(ch)}, ${y} 한국시리즈 우승… ${tag}`,`${tname(ch)}이(가) ${tname(ru)}을(를) ${ks[2]}승 ${ks[3]}패로 꺾었습니다. 이 리그 기록으로 통산 ${n}번째 우승${last!=null?`이며 직전 우승은 ${last}년`:''}입니다.`,0,{tid:ch});
  if(G.unemp||ch===G.user)return; const nm=tshort(G.user);
  if(ru===G.user){ const rn=titleYears(G.user,'runner').length+1; news('경기',`${nm}, 한국시리즈 준우승… 정상 문턱에서 멈췄다`,`${tname(G.user)}이(가) ${tname(ch)}에 ${ks[3]}승 ${ks[2]}패로 졌습니다. 이 리그 기록으로 ${rn}번째 준우승입니다. ${titleDrought(G.user)}.`,-1); return; }
  const r=((G.rivalries||{}).pairs||{})[rivalPair(ch,G.user)];
  if(r&&r.label)news('분석',`라이벌 ${tshort(ch)} 정상에… 지켜본 ${nm} 속앓이`,`${r.label}의 상대 ${tname(ch)}이(가) ${tag}을 차지했습니다. ${tname(G.user)}은(는) 올해 정상에 오르지 못했습니다. ${titleDrought(G.user)}. 두 팀은 그동안 ${r.games}번 맞붙었습니다.`,0,{tid:G.user}); }

/* ===== 라이벌 효과(장기 기획 11-11): 관중·여론·이적 사건 =====
   열기 0~1: 이름 붙은 맞대결(전통 라이벌) 0.5에서, 포스트시즌 맞대결·접전·스타 이적 사건이 더한다. 해마다 사건 열기는 40% 식는다 */
function rivalHeat(a,b){ const S=G.rivalries; const r=S&&S.pairs[rivalPair(a,b)]; if(!r||!r.label)return 0; if(r.hy!==G.year){ r.heat=(r.heat||0)*Math.pow(.6,Math.max(1,G.year-(r.hy??G.year))); r.hy=G.year; }
  return clamp(.3+(r.post||0)*.05+(r.close||0)*.004+(r.heat||0),0,1); }
function rivalAttM(h,a){ try{ return 1+.12*rivalHeat(h,a); }catch(e){ return 1; } } /* 라이벌전은 관중이 최대 12% 더 온다 */
/* 주전급 선수가 두 구단 사이를 직접 옮기면(트레이드·FA) 맞대결 열기가 오른다 */
function rivalMove(p,from,to,type){ if(from==null||to==null||from===to||!team(from)||!team(to)||!p)return; if(dvLegacy(ovr(p))<68)return; const S=G.rivalries=G.rivalries||{pairs:{}}, key=rivalPair(from,to);
  const r=S.pairs[key]=S.pairs[key]||{a:Math.min(from,to),b:Math.max(from,to),label:'',games:0,close:0,post:0,seasons:[],wins:{},seen:[]}; r.inc=(r.inc||0)+1; r.heat=Math.min(.3,(r.heat||0)+.1); r.hy=G.year; try{ rivEv(from,to,'mv'); }catch(e){} /* rivalry score (84e) */
  if(r.label)news('구단',`${r.label} 열기 고조: ${p.name}, ${tshort(from)}에서 ${tshort(to)}(으)로`,`${type||'이적'}으로 ${p.name}(${posLabel(p)})이(가) 라이벌 구단 유니폼을 입습니다. 다음 맞대결 관중이 더 몰릴 전망입니다.`,0,{tid:[from,to].includes(G.user)?G.user:to,ref:p.id}); }
