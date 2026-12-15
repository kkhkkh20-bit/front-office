/* The game records decisions by the position of the next play in pbp.
   Keep this scratch log on the side so it survives a rain suspension. It is
   never an input to an outcome and never copied into the saved box score. */
function gpTraceStart(S){
  if(!gpOn()||G.unemp||G._away)return;
  const me=S.h.tid===G.user?'h':S.a.tid===G.user?'a':null;
  if(!me)return;
  const s=S[me], opp=S[me==='h'?'a':'h'], L=gpCur(s.tid)?.L;
  const hand=opp.sp?.th==='좌'?'L':'R', line=L?.['ln'+hand];
  const planned=line?.map(([id,pos])=>[id,pos,G.players[id]?.name||'빈자리']);
  const rules=s.gpField?.rules?.slice(0,-1).map((r,i)=>[`${i+1}순위 ${GP_FIELD_CONDITIONS[r.condition]}`,0])||[];
  const name=L?gpStrategyName({...L,tac:s.tac,_book:G.gplan?.book},s.tid):'감독 기본';
  s.gpTrace={hand,planned,name,cap:gpCapOf(s),tac:{...s.tac},events:[],scored:[],field:{},rules,
    agreed:L?Object.keys(L).filter(k=>k!==(hand==='L'?'lnR':'lnL')):[]};
}
/* Count the resolved formation, not just announcements: the same formation
   can stay in place for several batters. No replay of the physics or RNG. */
function gpTraceField(s,row,index){
  const F=s.gpPosition;
  if(!F||s.alU)return;
  const rule=s.gpTrace.rules?.[F.index];
  if(rule)rule[1]++;
  const shape=Object.entries(F.axes).filter(([,v])=>!['normal','none','auto'].includes(v))
    .map(([k,v])=>(k==='id'?'내야 ':k==='od'||k==='oa'?'외야 ':'')+GP_FIELD_AXES[k][1][v]).join(' · ');
  const label=shape||(row[23]?'개인 위치':rule?'기본 대형':'');
  if(!label)return;
  const counts=s.gpTrace.field[label]??={pa:0,inPlay:0,hits:0,dp:0};
  counts.pa++;
  if(['1B','2B','3B','OUT','DP','SAC'].includes(row[3])){
    counts.inPlay++;
    if(counts.scene==null||row[3]==='DP')counts.scene=index;
    if(['1B','2B','3B'].includes(row[3]))counts.hits++;
    if(row[3]==='DP')counts.dp++;
  }
}
const gpInning=h=>`${Math.floor(h/2)+1}회${h%2?'말':'초'}`;
/* Restrict scoring credit to the same trip around the bases. A runner
   thrown out can hit again and score in the very same half-inning. */
function gpHomePlay(T,plays,[,h,start],id){
  const score=T.scored?.find(([half,i,pid])=>half===h&&i>=start&&pid===id);
  if(!score||!plays?.[score[1]])return null;
  for(let i=start;i<=score[1];i++)if(plays[i]?.[1]===id)return null;
  return score[1];
}
function gpReviewMake(rec,s){
  const T=s.gpTrace;
  if(!T)return null;
  const home=rec.home===s.tid, box=rec.box[home?'h':'a'], opp=rec.box[home?'a':'h'];
  const N=s.tacN||{}, events=k=>T.events.filter(e=>e[0]===k);
  const play=e=>rec.pbp?.[e[2]], bat=id=>box.bat.find(b=>b.id===id);
  const level=k=>GP_TAC[k][1][T.tac[k]??1], rows=[], add=(title,text)=>rows.push([title,text]);
  const hits=x=>(x?.h||0)+(x?.bb||0)+(x?.hbp||0);
  const lineup=box.lineup, leadoff=lineup.slice(0,2).map(q=>bat(q.id)).filter(Boolean);
  const totals=k=>leadoff.reduce((n,x)=>n+(x[k]||0),0);
  const top=`선발 1·2번 ${totals('pa')}타석 ${leadoff.reduce((n,x)=>n+hits(x),0)}출루 · ${totals('r')}득점`;
  const mismatches=[];
  T.planned?.forEach(([id,pos,name],i)=>{
    const q=lineup[i];
    if(q?.id!==id||q?.pos!==pos)mismatches.push(`${i+1}번 ${name}(${pos}) → ${q?.n||'대체'}(${q?.pos||'-'})`);
  });
  const order=T.planned?`합의한 타순·위치 ${9-mismatches.length}/9명 일치`:'감독이 정한 타순';
  add(`${gpHandText(T.hand)} 상대 · ${order}`,[top,...mismatches].join(' / '));
  const arrived=new Set(), homePlay=(e,id)=>{
    const i=gpHomePlay(T,rec.pbp,e,id);
    if(i!=null)arrived.add(i);
    return i!=null;
  };
  /* A wild pitch, passed ball or throwing error is also encoded as an 'SB'
     row with an extra tag. Only the steal calls identify the real attempts. */
  const steals=events('st').filter(e=>{const r=play(e);return r&&(r[1]==='SB'||r[1]==='CS')&&!r[5];});
  const sb=steals.filter(e=>play(e)[1]==='SB').length, cs=steals.length-sb;
  const sti=steals.map(e=>{
    const r=play(e), out=r[1]==='CS';
    const base=out?'실패':(r[4]?.[2]===r[2]?'3루':'2루')+' 도루 성공';
    return `${gpInning(r[0])} ${bat(r[2])?.n||'주자'} ${base}${!out&&homePlay(e,r[2])?' 후 홈인':''}`;
  });
  add(`도루 ${level('st')}`,steals.length?`${steals.length}번 시도 · ${sb}성공 ${cs}실패 / `+sti.join(', '):'시도 없음');
  const bunts=events('bu').filter(e=>play(e)), sacs=bunts.filter(e=>play(e)[3]==='SAC');
  const buntHits=bunts.filter(e=>play(e)[3]==='1B').length;
  const bunted=sacs.map(e=>{
    const r=play(e), scored=r[5].filter(id=>id&&homePlay(e,id)).map(id=>bat(id)?.n||'주자');
    return `${gpInning(r[0])} ${bat(r[1])?.n||'타자'} 희생 후 ${scored.length?scored.join('·')+' 홈인':'진루 주자 득점 없음'}`;
  });
  add(`희생번트 ${level('bu')}`,!N.bu?'시도 없음':[`${N.bu}번 시도 · 희생 성공 ${sacs.length}번 · 번트 안타 ${buntHits}개`,...bunted].join(' / '));
  const pinch=events('ph').map(play).filter(r=>r&&bat(r[1]));
  const outcome={K:'삼진',OUT:'아웃',DP:'병살',BB:'볼넷',HBP:'몸에 맞는 공',SAC:'희생번트','1B':'안타','2B':'2루타','3B':'3루타',HR:'홈런'};
  const phText=pinch.map(r=>`${gpInning(r[0])} ${bat(r[1]).n} ${gamePA(r).error?'실책 출루':outcome[r[3]]||r[3]}${r[6]?' ('+r[6]+'득점)':''}`);
  add(`대타 ${level('ph')}`,N.ph?`${N.ph}명 기용${s.php?' · 1순위 '+(N.php||0)+'회':''}`+(phText.length?' / '+phText.join(', '):''):'기용 없음');
  const runners=events('pr').map(e=>{
    const [,h,i]=e, id=box.changes.find(q=>q.at===i&&q.half===h&&q.runner)?.runner?.[2];
    return id?`${gpInning(h)} ${bat(id)?.n||'대주자'} 투입 · ${homePlay(e,id)?'홈인':'득점 없음'}`:'';
  }).filter(Boolean);
  if(N.pr||T.tac.pr!==1)add(`대주자 ${level('pr')}`,runners.join(' / ')||'기용 없음');
  const sp=box.pit[0], relievers=box.pit.slice(1);
  if(sp){
    const cap=T.cap?` · 한도 ${T.cap}구`:'', why=N.pc?' · 한도에 이른 타석을 마치고 교체':relievers.length?' · 불펜 교체':' · 교체 없음';
    add(`선발 교체 · ${level('hook')}${cap}`,`${sp.n} ${ipStr(sp.outs)}이닝 ${sp.pc}구 ${sp.r}실점${why}`);
  }
  const margin=id=>{
    const n=s.entry?.[id];
    return n==null?'':n===0?'동점':`${Math.abs(n)}점 ${n>0?'리드':'열세'}`;
  };
  const bullpen=k=>events(k).map(e=>{
    const r=play(e), q=r?.[1]==='PC'&&relievers.find(p=>p.id===r[2]);
    return q?`${gpInning(e[1])} ${margin(q.id)} · ${q.n} ${ipStr(q.outs)}이닝 ${q.r}실점${q.d?' ('+q.d+')':''}`:'';
  }).filter(Boolean).join(' / ');
  const relay=relievers.length?`불펜 ${relievers.length}명 ${relievers.reduce((n,p)=>n+p.r,0)}실점`:'불펜 등판 없음';
  const save=relievers.find(q=>q.d==='세');
  add('불펜 운용',relay+(save?` · ${save.n} 세이브`:''));
  if(s.gpL)add('1~3점 리드 계투',bullpen('late')||'지정 계투 미사용');
  if(N.cl||T.tac.cl!==1)add(`마무리 기용 · ${level('cl')}`,bullpen('cl')||'동점 기용 지시 미사용');
  if(N.ibb||T.tac.ibb!==1){
    const ibb=events('ibb').map(([,h,i])=>{
      const next=rec.pbp?.slice(i+1).find(r=>r[0]===h&&typeof r[1]==='number');
      return `${gpInning(h)} ${next?'다음 타석 '+(outcome[next[3]]||next[3]):'다음 타석 없음'}`;
    });
    add(`고의4구 ${level('ibb')}`,ibb.length?ibb.join(' / '):'사용 없음');
  }
  const field=Object.entries(T.field).sort((a,b)=>b[1].pa-a[1].pa);
  const text=field.map(([k,v])=>`${k} ${v.pa}타석 · 인플레이 ${v.inPlay}개 중 안타 ${v.hits}개${v.dp?' · 병살 '+v.dp+'개':''}`);
  add(`수비 위치 ${level('al')}`,text.join(' / ')||'별도 수비 대형 기록 없음');
  if(T.rules?.length)add('상황별 수비 규칙',T.rules.map(([name,n])=>name+' · '+(n?n+'타석':'적용 없음')).join(' / '));
  const pi=Object.entries(s.gpPI||{}).flatMap(([id,x])=>{
    if(x.pc&&sp?.id===+id)return [`${sp.n} 개인 한도 ${x.pc}구 · 실제 ${sp.pc}구`];
    if(x.cd){
      const q=relievers.find(r=>r.id===+id);
      if(q)return [`${q.n} 접전만 · ${margin(q.id)}에 등판해 ${ipStr(q.outs)}이닝 ${q.r}실점`];
      const unused=s.pen?.find(p=>p.id===+id);
      return unused?[unused.name+' 접전만 · 등판 없음']:[];
    }
    const p=bat(+id);
    if(!p)return [];
    const log=[];
    if(x.ap!=null)log.push(`${GP_PI.ap[1][x.ap]} 타격 ${p.ab}타수 ${p.h}안타 ${p.bb}볼넷`);
    if(x.st!=null)log.push(`도루 ${GP_PI.st[1][x.st]} · ${p.sb}성공 ${p.cs}실패`);
    if(x.bu===0)log.push(`번트 금지 · 희생번트 ${p.sh}개`);
    return log.length?[p.n+' '+log.join(', ')]:[];
  });
  if(pi.length)add('선수별 지시',pi.join(' / '));
  const calls=gpSitReview(s,rec);
  for(const x of calls)add('상황 · '+x.label,x.text);
  const facts=gpGameFacts(rec,s,{steals,sb,bunts,sacs,buntHits,pinch,sp,relievers,field,calls});
  const plan=T.agreed.length?'합의 적용 · '+T.agreed.map(k=>GP_LBL[k]).join(', '):'감독 기본 운영';
  const hand=opp.pit[0]?.n?`상대 선발 ${opp.pit[0].n} · ${gpHandText(T.hand)}`:'';
  const follow=mismatches.length?'예정과 달랐던 자리는 출전 상태와 휴식 규칙부터 확인합시다.'
    :cs&&cs>=sb?'도루 실패가 많았습니다. 다음 상대에게는 빠른 주자만 골라 내보냅시다.'
    :relievers.length>=5?'불펜 소모가 컸습니다. 다음 경기에는 연투 가능 여부를 먼저 보겠습니다.'
    :pinch.some(r=>r[6])?'대타 타석에서 점수가 났습니다. 다음 상대 선발에 맞춰 벤치도 준비합시다.'
    :'다음 상대 선발과 오늘 뛴 선수들의 체력을 보고 다시 맞춥시다.';
  /* Keep only play indexes for a short replay. Prefer plate appearances
     following a substitution, and let each kind of decision get a turn. */
  const plays=rec.pbp||[], reel=new Set(), cues={};
  const addPlay=(i,label)=>{
    if(!Number.isInteger(i)||!plays[i]||reel.size>=7||reel.has(i))return;
    reel.add(i); cues[i]=label;
  };
  for(const x of calls.filter(q=>q.scene>=0).slice(0,3))addPlay(x.scene,x.cue);
  const markers={ph:'대타 기용',st:'도루 시도',bu:'번트 시도',pr:'대주자',pc:'투구 한도',late:'필승조',cl:'마무리',hook:'선발 교체',ibb:'고의4구 뒤'};
  for(const [key,label] of Object.entries(markers)){
    const e=events(key)[0];
    if(!e)continue;
    const [,h,i]=e;
    if(['pc','late','cl','hook','ibb'].includes(key)){
      addPlay(plays.findIndex((r,j)=>j>i&&r[0]===h&&typeof r[1]==='number'),label);
    }else addPlay(i,label);
  }
  for(const i of arrived)addPlay(i,'주루 작전');
  for(const [,v] of field)addPlay(v.scene,'수비 대형');
  if(!reel.size&&T.planned)addPlay(plays.findIndex(r=>r[1]===lineup[0]?.id),'선두 타자');
  const keyStats=[
    T.planned?['선발 일치',`${9-mismatches.length}/9명`]:['1·2번 출루',`${leadoff.reduce((n,x)=>n+hits(x),0)}회`],
    steals.length?['도루 성공',`${sb}/${steals.length}회`]:bunts.length?['희생 성공',`${sacs.length}/${bunts.length}회`]:['1·2번 득점',`${totals('r')}점`],
    T.cap&&sp?[`선발 한도 ${T.cap}구`,`${sp.pc}구`]:['불펜 실점',`${relievers.reduce((n,p)=>n+p.r,0)}점`]
  ];
  const decisions=calls.map(x=>[x.n,x.used,reel.has(x.scene)?x.scene:null]);
  return {type:'post',rows,keyStats,facts,...(decisions.length?{decisions}:{}),head:[T.name!=='감독 기본'?T.name:'',plan,hand].filter(Boolean).join(' / '),follow,reel:[...reel].sort((a,b)=>a-b),cues};
}

/* Non-blocking reports. Stable IDs outside mailSeq keep existing decision
   links intact. No saved queue or load migration. */
function gpBriefMail(id,from,subject,report,actions,sgid){
  const prev=G.mail.find(m=>m.id===id);
  if(prev&&!(prev.gpBrief?.playoff&&report.playoff&&report.type==='pre'&&prev.gpBrief.d!==report.d))return;
  const {head,rows,follow}=report;
  const ps=report.playoff, total=report.roundup;
  const fall=ps?[ps.label+' · '+ps.standing+' · '+ps.focus,...(ps.starter?[ps.starter]:[])]:[];
  const end=total?['시리즈 총평 · '+total.head,...total.rows.map(r=>r.join(' · '))]:[];
  const body=[...fall,head,...gpSeriesBody(report.series),...(report.series?.games||[]).map(g=>[g.title,g.starter,g.change].filter(Boolean).join(' / ')),...rows.map(([name,text])=>name+' · '+text),...(report.matchups||[]).map(x=>x.title+' · '+x.lines.join(' / ')),follow,...end].join('\n');
  /* A delay changes the forecast. Refresh this game's original message,
     retaining references to it, without a second unread item or stop. */
  if(prev){
    Object.assign(prev,{day:G.day,subj:subject,body,read:false,acts:actions,gpBrief:report});
    G.mail.splice(G.mail.indexOf(prev),1);
    G.mail.unshift(prev);
    return prev;
  }
  const m=mail(from,subject,body,{id,kind:'경기',cat:'info',importance:ps?'important':'reference',acts:actions});
  if(m.id!==id)return;
  m.gpBrief=report;
  if(sgid!=null)m.sgid=sgid;
  return m;
}
function gpPrepMail(){
  if(WORLD_BUILD||G.unemp||G._away||!G.cal)return;
  gpSeriesOpenDay();
  if(!gpMgr(G.user))return;
  const d=G.day+1;
  if(d<G.cal.open||d<=G.cal.end&&!G.cal.sched[d]&&!G.makeup?.length)return;
  if(d>G.cal.end&&G.ps?.done)return;
  const game=gpNextMatch();
  if(game?.d!==d)return;
  const {op,theirs,ours,home,double,hand}=game, tid=G.user, m=gpMgr(tid);
  const round=gpSeriesRound(game);
  const id=gpFallRound({round})?`gp-pre-${tid}-${G.year}-${op}-${round}-${G.ps.cur.gi+1}`:`gp-pre-${tid}-${d}-${op}`;
  const prior=G.mail.find(q=>q.id===id);
  if(prior&&(!prior.gpBrief?.playoff||prior.gpBrief.d===d))return;
  const {x,send}=gpSeriesPrepare(game);
  if(!send)return;
  const D=gplDefault(), prep=gpPrepMeeting(D,hand,game);
  const series=x.mode!=='game'?gpSeriesPreview(game,D):null;
  const playoff=x.mode==='playoff'?gpFallPrepared(x,series,game,D):null;
  const shift=prior?`일정 변경 · ${dmd(prior.gpBrief.d)} → ${dmd(d)} / `:'';
  const head=shift+`${home?'홈':'원정'}${game.ps?' · '+game.ps:''}${double?' · 두 경기 중 첫 경기 기준':''} / 예상 선발 ${ours?.name||'미정'} vs ${theirs?theirs.name+'('+gpHandText(hand)+')':'미정'}`;
  const rows=[[m.name+(m.interim?' 감독대행':' 감독'),prep.manager],
    ...prep.items.map(x=>[(x.person?x.person.name+' ':'')+x.role,x.title+' / '+x.why])];
  const matchups=prep.talk.map(t=>({title:t.title+' · '+t.sub,lines:t.options.map(x=>x.who+' “'+x.text+'” '+x.rules.map(gpSitLabel).join(' / '))}));
  const subject=playoff?`${playoff.label} 준비${prior?' (일정 변경)':''} · ${tshort(op)}전 · ${playoff.focus}`:series&&series.starts.length>1?`시리즈 준비 · ${tshort(op)} ${gpSeriesTitle(series)} · ${dmd(d)}부터`:`경기 준비 · ${dmd(d)} ${tshort(op)}전`;
  const mail=gpBriefMail(id,'감독실',subject,
    {type:'pre',d,op,head,rows,matchups,...(series?{series}:{}),...(playoff?{playoff}:{}),follow:'경기 준비에서 최신 명단으로 제안을 검토하세요. 감독과 합의하면 다음 경기부터 적용합니다.'},
    [{l:'경기 준비 열기',a:'gpPrepOpen',v:id}]);
  if(mail&&series){
    x.pre=d;
    const expected=x.expected??=[];
    for(const {id,d,dh,name,no} of series.starts)if(!gpSeriesExpected(x,d,dh))expected.push({id,d,dh,name,...(playoff?{no}:{})});
  }
  return mail;
}
function gpReviewMail(rec){
  if(WORLD_BUILD||G.unemp||G._away||!rec.gpReview||rec.gid==null||![rec.home,rec.away].includes(G.user))return;
  if(gpLedgerGames().some(g=>g.id===rec.gid))return;
  gpRecordFacts(rec);
  return gpSeriesUpdate(rec);
}
function gpReviewSingle(rec,change,extra={}){
  const {facts,...report}=rec.gpReview;
  const home=rec.home===G.user, op=home?rec.away:rec.home;
  const score=home?rec.hs+'–'+rec.as:rec.as+'–'+rec.hs;
  const id=`gp-post-${G.user}-${rec.gid}`, game=rec.dh?' '+rec.dh+'차전':'';
  const subject=extra.playoff?`${extra.playoff.label} 복기 · ${tshort(op)}전 ${score} ${rec.res}${extra.roundup?' · 시리즈 총평':''}`:`전술 복기 · ${tshort(op)}전${game} ${score} ${rec.res}`;
  const actions=[{l:'박스스코어',a:'gpReviewBox',v:id}];
  if(extra.playoff?.finished)report.follow='올해 가을야구를 마쳤습니다. 시리즈 총평에서 상대 선발 공략과 불펜 소모를 확인하세요.';
  else actions.push({l:'다음 경기 준비',a:'gpPrepOpen',v:id});
  return gpBriefMail(id,'전력분석팀',subject,
    {...report,...extra,d:rec.day,op,...(change?{head:report.head+' / '+change}:{})},actions,rec.gid);
}

/* A second game of a doubleheader and a new playoff matchup can also
   reveal what happened in the game still being watched. */
function gpBriefHeld(m,g){
  if(!m?.gpBrief||!g||m.day<g.day)return false;
  return m.gpBrief.type==='pre'||g.gid==null||m.sgid>=g.gid;
}
