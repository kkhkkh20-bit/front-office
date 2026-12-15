/* One advance report per series, with opt-in game-by-game delivery.
   Share the league calendar's regular-series boundary (same opponent
   and park, up to five days between fixtures). In October a round may
   change parks. Ignore unplayed games once a team wins the round. */
const gpMailMode=()=>G.gpMailMode==='game'?'game':'series';
function gpSeriesRound(x){
  if(!x.ps)return '';
  const s=G.ps?.cur;
  return s?.regularTie?'tie':s?.round||x.ps;
}
function gpSeriesSame(a,b){
  return !!a&&!!b&&a.op===b.op&&(a.round||'')===(b.round||'')&&
    (a.round&&a.round!=='tie'||a.home===b.home&&b.d-a.d<=5);
}
function gpSeriesDates(game){
  if(!game)return [];
  const dates=[{...game,round:gpSeriesRound(game)}];
  const ahead=teamGames(G.user,game.d,12);
  for(const x of ahead.slice(1)){
    const row={...x,round:gpSeriesRound(x)};
    if(row.round==='tie'||!gpSeriesSame(dates.at(-1),row))break;
    dates.push(row);
  }
  return dates;
}
function gpSeriesRotation(game,dates){
  /* Use the exact single-game preview first, then the same rotation
     and rest forecast as the calendar. Match by date and DH order on
     both schedules, even if the opponent has another intervening game. */
  const forecast=tid=>dates.length>1?gpShowRun(()=>projStarters(tid,dates.length+6)):[];
  const user=forecast(G.user), other=forecast(game.op);
  const last=[new Map(),new Map()];
  return dates.map((x,i)=>{
    const nth=dates.slice(0,i).filter(q=>q.d===x.d).length;
    const choose=(list,tid,home,q,j)=>{
      const p=i?list.filter(z=>z.d===x.d&&z.op===tid&&z.home===home)[nth]?.sp:q;
      if(!p||i&&(x.d-last[j].get(p.id)<(x.ps?3:5)||!healthy(p)||p.susp>x.d||isAway(p)||mcfPitchRest(p,x.d)))return null;
      last[j].set(p.id,x.d);
      return p;
    };
    const ours=choose(user,game.op,x.home,game.ours,0), theirs=choose(other,G.user,!x.home,game.theirs,1);
    return {d:x.d,home:x.home,op:x.op,ps:x.ps,ours,theirs,post:game.post,
      hand:theirs?theirs.th==='좌'?'L':'R':null,dh:nth||dates[i+1]?.d===x.d?nth+1:0};
  });
}
function gpSeriesTeam(op,d,post){
  const games=(G.sea?.tl?.[op]||[]).filter(g=>g[5]<d), recent=games.slice(-5);
  const record=L=>L.length?[1,-1,0].map((v,i)=>L.filter(g=>Math.sign(g[0])===v).length+['승','패','무'][i]).join(' '):'맞대결 없음';
  const sum=i=>recent.reduce((n,g)=>n+g[i],0);
  const rival=depth(op), line=orderList(rival.start,op), catcher=rival.ln?.C;
  const fast=line.filter(p=>!p.isP&&p.r.spd>=60), heart=line.slice(2,5);
  const threat=heart.slice().sort((a,b)=>offV(b)-offV(a))[0];
  const total=threat?seasonTotal(threat,G.year,'1군'):null;
  const arms=rival.pen.filter(p=>p&&healthy(p)), rested=arms.filter(p=>gpBullpenStatus(p,d,post,{v:{}})==='가능');
  const cls=rival.pen[0], arm=gpBatteryRead(catcher,null).arm;
  return [
    ['상대 흐름',recent.length?`최근 ${recent.length}경기 ${record(recent)} · ${sum(1)}득점 ${sum(2)}실점 / 우리 팀 상대 ${record(games.filter(g=>g[4]===G.user))}`:'올해 정규시즌 전적 없음'],
    ['예상 중심 타선',heart.length?heart.map((p,i)=>`${i+3}번 ${p.name}`).join(' · ')+(threat?` / 경계 ${threat.name}`+(total?.pa?` ${total.pa}타석 ${total.hr||0}홈런`:''):''):'타순 미정'],
    ['주루와 포수',`빠른 주자 ${fast.length}명${fast.length?' · '+fast.slice(0,2).map(p=>p.name).join('·'):''} / `+(catcher?`예상 포수 ${catcher.name} · 송구 ${arm<=-4?'약점':arm>=4?'강점':'평균권'}`:'포수 미정')],
    ['상대 불펜',arms.length?`연투 없는 가용 투수 ${rested.length}/${arms.length}명 · 예상 마무리 ${cls.name} ${gpBullpenStatus(cls,d,post,{v:{}})}`:'보직 미정']
  ];
}
function gpStarterReport(x,D,catcher){
  const p=x.theirs;
  const base={d:x.d,dh:x.dh,home:x.home,ours:x.ours?.name||'미정',hand:x.hand,ps:x.ps||''};
  if(!p)return {...base,name:'미정',read:'선발 확정 뒤 좌·우투 타순과 도루 지시를 확인하세요.'};
  const t=seasonTotal(p,G.year,'1군'), prev=t?.outs>=27?null:seasonTotal(p,G.year-1,'1군');
  const sample=t?.outs>=27?t:prev?.outs>=27?prev:null, rate=sample?pRate(sample):null;
  const stats=x=>`${ipStr(x.outs)}이닝 · ERA ${pRate(x).era.toFixed(2)} · ${x.so||0}K ${x.bb||0}볼넷`;
  const line=[t?.outs?'올해 '+stats(t):'올해 1군 투구 기록 없음',prev?.outs?'지난해 '+stats(prev):''].filter(Boolean).join(' / ');
  const recent=rate&&sample===prev?'지난해 기준 ':'';
  const past=gpLedgerGames().filter(g=>g.op===x.op&&g.sp?.id===p.id);
  const sum=k=>past.reduce((n,g)=>n+g.sp[k],0);
  const vs=past.length?`우리 팀 상대 선발 ${past.length}경기 · ${ipStr(sum('outs'))}이닝 ${sum('h')}피안타 ${sum('r')}실점`:'';
  const pitches=pitchProfile(p).pitches.filter(q=>q.active).sort((a,b)=>b.value-a.value).slice(0,2).map(q=>q.name);
  const {delivery,arm}=gpBatteryRead(catcher,p);
  const attack=D['ln'+x.hand].map(([id])=>G.players[id]).filter(Boolean);
  const edge=attack.filter(q=>gpBatEdge(q,x.hand)).length;
  const swift=attack.some(q=>!q.isP&&q.r.spd>=60&&gpBatterReady(q,x.d)&&D.pi?.[q.id]?.st!==0);
  const stay=delivery>=4||!swift||arm>=4, aggressive=!stay&&(delivery<=-4||arm<=-4);
  const run=delivery>=4?'견제가 까다롭습니다. 불펜이 나올 때까지 도루를 아끼죠.':
    !swift?'빠른 주자가 부족합니다. 선발을 상대할 때는 무리하지 맙시다.':
    arm>=4?'포수 송구가 강합니다. 도루보다 타자에게 맡기죠.':
    aggressive?'배터리에 틈이 있습니다. 한 점 승부에서는 먼저 움직입시다.':'2아웃 뒤에는 주자를 지킵시다.';
  const focus=rate?.bb9>=4?'eye':rate?.k9>=9?'con':'';
  const approach=focus==='eye'?recent+`9이닝당 볼넷 ${rate.bb9.toFixed(1)}개입니다. 선구안 좋은 타자를 앞에 둡시다.`:
    focus==='con'?recent+`9이닝당 탈삼진 ${rate.k9.toFixed(1)}개입니다. 상위 타선은 컨택을 우선합시다.`:
    edge<4?gpHandText(x.hand)+' 상대로 반대 타석을 늘려 봅시다.':'상위 타선에 출루와 주력을 갖춘 타자를 둡시다.';
  const rule=gpSitClean({k:'st',via:'series',op:x.op,vs:p.id,arm:'sp',...(stay?{a:'ban'}:aggressive?{a:'more',score:'close',outs:'lt2'}:{a:'ban',outs:'two'})});
  return {...base,id:p.id,name:p.name,mix:pitches.join(' · '),line,vs,read:approach+' '+run,edge,rule,focus};
}
function gpLedgerGames(){
  const l=G.gpLedger;
  return l?.tid===G.user&&l.y===G.year?l.games:[];
}
/* Keep the first starter forecast per fixture. A playoff rainout can
   move game one to game two's original date, so match by game number. */
function gpSeriesExpected(x,d,dh){
  const s=G.ps?.cur;
  const no=gpFallRound(x)&&s?.round===x.round?s.days.indexOf(d)+1:0;
  return x.expected?.find(q=>no&&q.no!=null?q.no===no:q.d===d&&(q.dh||0)===(dh||0));
}
function gpSeriesChange(x,op,d,dh,id,name,final=false){
  if(x?.op!==op)return '';
  const old=gpSeriesExpected(x,d,dh);
  if(!old||old.id===id||old.id==null&&id==null)return '';
  return (final?'예상 ':'최초 예상 ')+(old.name||'미정')+(final?' → 실제 ':' → 현재 예상 ')+(name||'미정');
}
function gpSeriesPreview(game,D){
  if(!game)return null;
  const dates=gpSeriesDates(game), rotation=gpSeriesRotation(game,dates);
  const catcher=depth(game.op).ln?.C;
  const pending=gpSeriesLive();
  const offset=gpFallRound(dates[0])?(G.ps?.cur?.gi||0):gpSeriesSame(pending,dates[0])?pending.ids.length:0;
  const starts=rotation.map((x,i)=>{
    const item=gpStarterReport(x,D,catcher);
    const change=gpSeriesChange(pending,x.op,x.d,x.dh,item.id,item.name);
    return {...item,no:offset+i+1,...(change?{change}:{})};
  });
  return {op:game.op,round:gpSeriesRound(game),team:gpSeriesTeam(game.op,game.d,game.post),starts};
}
function gpSeriesTitle(s){
  return s.round&&s.round!=='tie'?(ROUNDK[s.round]||'포스트시즌'):(s.starts.length>1?s.starts.length+'연전':'단일 경기');
}
function gpSeriesStarterTitle(q,i){
  return [q.ps||(q.no||i+1)+'차전',dmd(q.d),q.home?'홈':'원정',q.dh?'더블헤더 '+q.dh+'경기':'',q.ours+' vs '+q.name,q.hand?gpHandText(q.hand):''].filter(Boolean).join(' · ');
}
function gpSeriesBody(s){
  if(!s?.starts)return [];
  return [...s.team.map(r=>r.join(' · ')),...s.starts.map((q,i)=>[gpSeriesStarterTitle(q,i),q.mix,q.line,q.vs,q.read].filter(Boolean).join(' / '))];
}

/* An unfinished series keeps only committed game ids and a tiny rotation
   forecast. Box scores remain with keepGame, not in a second archive. */
function gpSeriesLive(){
  const x=G.gpSeries;
  return x?.tid===G.user&&x.y===G.year&&Array.isArray(x.ids)?x:null;
}
function gpSeriesStart(x){
  return G.gpSeries={tid:G.user,y:G.year,d:x.d,op:x.op,home:x.home,round:x.round||'',ids:[],mode:gpFallRound(x)?'playoff':gpMailMode()};
}
function gpSeriesContains(report){
  if(!report||report.type!=='pre'||report.playoff&&report.d<=G.day)return false;
  const run=gpSeriesLive();
  return report.series?!!run&&run.pre===report.d&&run.op===report.op:report.d===G.day+1;
}
function gpSeriesBoundary(x){
  if(!x)return true;
  if(x.round){
    const s=G.ps&&!G.ps.done&&G.ps.cur;
    return x.round==='tie'||!s||s.round!==x.round||![s.hi,s.lo].includes(x.op)||![s.hi,s.lo].includes(G.user)||
      !!(s.need&&psSeriesWinner(s));
  }
  for(let d=G.day+1;d<=Math.min(x.d+5,G.cal.end);d++){
    const pair=dayGames(d).find(m=>m.includes(G.user));
    if(pair)return pair[0]!== (x.home?G.user:x.op)||pair[1]!== (x.home?x.op:G.user);
  }
  return true;
}
function gpSeriesOpenDay(){
  /* There may be no incoming mail between games. Age these reference
     reports on schedule without pruning anyone else's inbox or tasks. */
  for(const m of G.mail)if(m.gpBrief&&!m.read&&!m.imp&&!m.oid&&G.day-m.day>14)m.read=true;
  const x=gpSeriesLive();
  if(x&&x.d<=G.day&&gpSeriesBoundary(x))gpSeriesClose(x);
}
function gpSeriesPrepare(game){
  const current=gpSeriesLive(), first={...game,round:gpSeriesRound(game)};
  let x=current;
  if(!gpSeriesSame(current,first)){
    if(current)gpSeriesClose(current);
    x=gpSeriesStart(first);
  }
  if(gpFallRound(x))x.mode='playoff';
  if(x.mode==='game'||x.mode==='playoff')return {x,send:true};
  return {x,send:x.pre==null&&!x.ids.length};
}
function gpSeriesUpdate(rec){
  const home=rec.home===G.user, op=home?rec.away:rec.home, ps=G.ps?.cur;
  const round=rec.season!=null&&ps&&rec.day>G.cal.end?(ps.regularTie?'tie':ps.round):'';
  const fixture={home,op,d:rec.day,round};
  let x=gpSeriesLive();
  if(!gpSeriesSame(x,fixture)){
    if(x)gpSeriesClose(x);
    x=gpSeriesStart(fixture);
  }
  if(x.ids.includes(rec.gid))return;
  x.ids.push(rec.gid);
  x.d=rec.day;
  if(gpFallRound(x)){
    x.mode='playoff';
    return gpSeriesBoundary(x)?gpSeriesClose(x):gpFallReview(rec,x);
  }
  const daily=x.mode==='game'?gpReviewSingle(rec):null;
  /* During a doubleheader let the second game close the series. The daily
     pass also flushes an unfinished series after a washed-out finale. */
  if(rec.dh!==1&&gpSeriesBoundary(x))return gpSeriesClose(x)||daily;
  return daily;
}
function gpOppStarter(rec){
  const p=rec.box?.[rec.home===G.user?'a':'h']?.pit?.[0];
  if(!p)return null;
  const {id,n,th,outs,h,r,bb,so,pc}=p;
  return {id,n,th,outs,h,r,bb,so,pc};
}
function gpSeriesGame(rec,x){
  const home=rec.home===G.user, score=home?rec.hs+'–'+rec.as:rec.as+'–'+rec.hs;
  const p=gpOppStarter(rec), {facts,...detail}=rec.gpReview;
  const starter=p?`${p.n} · ${ipStr(p.outs)}이닝 ${p.h}피안타 ${p.r}실점 ${p.so}K ${p.bb}볼넷`:'선발 기록 없음';
  const change=p?gpSeriesChange(x,home?rec.away:rec.home,rec.day,rec.dh,p.id,p.n,true):'';
  const title=`${dmd(rec.day)}${rec.dh?' DH '+rec.dh+'차전':''} · ${score} ${rec.res}`;
  return {gid:rec.gid,title,starter,change,detail};
}
/* Quick calls from the series sheet have a short lifetime, unlike
   custom rules (including ones edited from a recommendation). Retire
   them only after the last game has recorded its decisions. */
function gpSeriesRetire(x){
  const g=G.gplan, L=g?.L;
  if(x.tid!==G.user||x.y!==G.year||g?.tid!==x.tid||!L?.situ)return;
  const keep=L.situ.filter(r=>r.via!=='series'||r.op!==x.op);
  if(keep.length===L.situ.length)return;
  if(keep.length)L.situ=keep;
  else{
    delete L.situ;
    if(Array.isArray(g.review))g.review=g.review.filter(k=>k!=='situ');
    if(!Object.keys(L).length)delete G.gplan;
  }
}
function gpSeriesClose(x){
  if(G.gpSeries===x){
    gpSeriesRetire(x);
    delete G.gpSeries;
  }
  if(!x.ids.length||x.mode==='game'||x.y!==G.year||x.tid!==G.user)return;
  const records=x.ids.map(id=>G.games.find(g=>g.gid===id)).filter(g=>g?.gpReview);
  if(!records.length)return;
  if(records.length===1&&!gpFallRound(x))return gpReviewSingle(records[0],gpSeriesGame(records[0],x).change);
  const end=records.at(-1), op=x.op, n=records.length, games=records.map(g=>gpSeriesGame(g,x));
  const seriesData=gpLedgerGames().filter(g=>x.ids.includes(g.id));
  const {totals:m,rules}=gpTrendTotals(seriesData,G.gpLedger);
  const w=records.filter(g=>g.res==='승').length,l=records.filter(g=>g.res==='패').length;
  const score=`${w}승 ${l}패 ${n-w-l}무`;
  const sum=mine=>records.reduce((a,g)=>a+(mine===(g.home===G.user)?g.hs:g.as),0);
  const plans=[...new Set(seriesData.map(g=>g.name))].join(' · ');
  const starters=records.map(gpOppStarter).filter(Boolean);
  const vs=k=>starters.reduce((a,p)=>a+(p[k]||0),0);
  const rows=[
    ...(starters.length?[['상대 선발 공략',`${ipStr(vs('outs'))}이닝 · ${vs('h')}안타 ${vs('bb')}볼넷 ${vs('so')}삼진 / 선발 ${vs('r')}실점 · 구원 ${sum(true)-vs('r')}실점`]]:[]),
    ['도루',`${m.sb}/${m.st} 성공 · 도루 뒤 ${m.stR}득점`],
    ['희생번트',`${m.sac}/${m.bu} 성공 · 진루 주자 ${m.buR}득점`],
    ['대타·대주자',`대타 ${m.ph}타석 ${m.phOn}출루 · 대주자 ${m.pr}명 중 ${m.prR}홈인`],
    ['선발·불펜',`선발 ${ipStr(m.spOut)}이닝 · 불펜 ${ipStr(m.penOut)}이닝 ${m.penPc}구 ${m.penR}실점 · 마무리 ${m.cl}경기`],
    ...rules.filter(r=>r.n).map(r=>[r.label,r.ban?`금지 적용 ${r.n}회`:[`조건 ${r.n}회 · 실행 ${r.used}회`,gpSitOutcome(r.metric)].filter(Boolean).join(' / ')])
  ];
  const call=gpTrendAdvice(n,m);
  const follow=call?call.who+' · '+call.text:'다음 상대의 예상 선발을 확인하세요.';
  const title=x.round?(ROUNDK[x.round]||'포스트시즌'):n+'연전';
  const head=`${dmd(records[0].day)}~${dmd(end.day)} · ${sum(true)}득점 ${sum(false)}실점 / ${plans}`;
  const keyStats=[['시리즈 전적',score],['도루 성공',m.st?m.sb+'/'+m.st+'회':'시도 없음'],['불펜 소모',m.penPc+'구']];
  if(gpFallRound(x)){
    const earlier=games.slice(0,-1).map(({gid,title,starter})=>({gid,title,starter}));
    return gpFallReview(end,x,{head,keyStats,rows,earlier});
  }
  const id=`gp-set-${G.user}-${end.gid}`;
  return gpBriefMail(id,'전력분석팀',`시리즈 복기 · ${tshort(op)} ${title} ${score}`,
    {type:'post',op,d:end.day,head,keyStats,rows,series:{games},follow},
    [{l:'다음 경기 준비',a:'gpPrepOpen',v:id}],end.gid);
}

/* The agreed game plan has one lineup per opposing hand. Group the
   forecast by hand, and never replace a different lineup by accident. */
function gpSeriesOrders(series,D){
  const coach=gpSeat(['bc','ab'],G.user);
  const byHand={};
  for(const hand of ['R','L']){
    const group=series.starts.filter(q=>q.hand===hand);
    if(!group.length)continue;
    const votes=k=>group.filter(q=>q.focus===k).length;
    const focus=votes('eye')>votes('con')?'eye':votes('con')>votes('eye')?'con':'';
    const bats=gpBatPlan(D['ln'+hand],hand,group[0].d,coach.person,G.user,focus);
    if(!bats)continue;
    const intent=focus==='con'?'컨택':focus==='eye'?'선구안':'출루·주력';
    const days=group.map(q=>q.no).join('·')+'차전'+(group.length>1?' 공통':'');
    const title=`${days} · ${gpHandText(hand)} 상대 · ${intent} 우선`;
    const swap=bats.sub.map(q=>q.out+' → '+q.in).join(', ');
    const note=[`1번 ${bats.one.name} · 4번 ${bats.four.name}`,swap].filter(Boolean).join(' / ');
    byHand[hand]={hand,title,note,line:bats.order};
  }
  return byHand;
}
