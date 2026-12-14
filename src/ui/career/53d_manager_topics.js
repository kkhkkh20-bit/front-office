/* Topic navigation is separate from the dialogue engine. The old list
   remains selectable and external links can still address a question by ID. */
const managerMenu=(()=>{
  const key='fronttime-manager-topics';
  let all=false;
  try{all=localStorage.getItem(key)==='all';}catch{}
  const role=p=>p.name+' · '+posLabel(p)+' · '+p.age+'세';
  const current=M=>M?.k==='mgr'&&M.tid===G.user&&M.day===G.day&&M.mid!=null&&M.mid===mgrOffice.manager(G.user)?.id&&!G.unemp&&!M.sc&&M.use==null&&!spoilG()&&!(G.fd&&!G.fd.done);
  const go=(k,title,sub)=>['desk:go:'+k,title,sub];
  const back=(k='home',title='감독실로')=>go(k,'‹ '+title);
  const say=(M,w,t)=>M.log.push({w,t});
  const date=d=>dmd(d);
  const eligible=p=>p&&!hideOvr(p)&&!p.arch&&p.team===G.user;
  const named=id=>G.players[id]?.name||'지난 선수';
  const label=h=>h.k==='fa'?'FA '+named(h.pid)+' 영입':'시설 투자';
  const own=()=>playersOf(G.user).filter(eligible);
  const waiting=()=>mgrOffice.watches(G.user);
  const progress=()=>mgrOffice.progress(G.user);
  const opinion=(r,p,observed=false)=>{
    const v=potRangeI(r.fut,potSdShow(r.sd,r.age,observed),r.cur);
    return v?potEstText(potRangeShow(v))+' · '+potRoleRange(v,p):'추정 보류';
  };
  const heard=p=>mgrOffice.report(p,G.user);
  const list=(items,k,empty)=>items.length?`<select class="ui-ctl mt-players" data-a="deskPlayer" aria-label="${esc(empty)}" data-v="${k}"><option value="">${esc(empty)}</option>${items.map(([p,s])=>`<option value="${p.id}">${esc(p.name+' · '+s)}</option>`).join('')}</select>`:'';
  const brief=(name,hint)=>`<div class="mt-brief"><b>${esc(name)}</b>${hint?`<span>${esc(hint)}</span>`:''}</div>`;
  const menu=(title,items,header='',mode=false)=>({title,items,header,mode});
  function switcher(){
    return `<span class="seg mt-view" role="group" aria-label="감독실 질문 보기">${[['tree','주제별'],['all','모두 보기']].map(([k,l])=>`<button data-a="meetDo" data-v="desk:mode:${k}" aria-pressed="${all===(k==='all')}" class="${all===(k==='all')?'on':''}">${l}</button>`).join('')}</span>`;
  }
  function together(){
    const h=progress(),terms=[];
    if(h.slots===1){
      if(h.rel<65)terms.push('친한 편');
      if(h.n<2)terms.push('앞으로 '+(2-h.n)+'건');
    }else{
      if(h.rel<80)terms.push('막역한 사이');
      if(h.n<4)terms.push('앞으로 '+(4-h.n)+'건');
    }
    const next=h.slots===1?'두 명 동시 관찰':h.days===7?'관찰 기간 5일':'두 명 동시 관찰 · 한 명당 5일';
    return brief('함께 마친 일 '+h.n+'건',terms.length?terms.join(' · ')+' → '+next:next);
  }
  function receipt(r){
    if(r.k==='watch')return named(r.id)+' 선수의 관찰을 마쳤습니다.';
    if(r.k==='fund')return (r.why==='fa'?'FA '+named(r.id):'시설 투자')+' 자금 요청을 구단주가 '+(r.ok?'승인했습니다.':'반려했습니다.');
    if(r.n)return `${r.k==='low'?'힘들어하던 선수':'선수단'} ${r.n}명과 이야기했습니다. 기분 +${r.amount}${r.amount!==r.high?'~'+r.high:''}.`;
    const mood=r.morale?' 기분 +'+r.morale+'.':'';
    return `${named(r.id)} · ${r.why}. ${r.eased?'불만이 조금 누그러졌습니다.':r.ok?'이야기를 잘 마쳤습니다.':'걱정이 남아 있습니다.'}${mood}`;
  }
  function recap(){
    const rows=mgrOffice.desk(G.user)?.recent||[];
    return rows.slice(0,3).map(r=>date(r.d)+' · '+receipt(r)).join('\n');
  }
  function take(M,T){
    const t=G.user,h=mgrOffice.desk(t),topics=keys=>T.filter(x=>keys.includes(x[0]));
    const prompt=topics(['room:pick:'+M.roomNext]);
    const watch=waiting(),ripe=watch.filter(x=>mgrOffice.canFinish(G.players[x.id],t,x));
    const live=mgrOffice.active(t),past=h?.recent?.[0];
    const folders=[
      go('watch','유망주 집중 관찰',ripe.length?'보고 준비 '+ripe.length+'명':watch.length?date(watch[0].due)+' 다시 보기':'감독의 눈으로 잠재력 살피기'),
      go('care','선수단 사기·불만',mgrOffice.limit(t)>G.day?date(mgrOffice.limit(t))+'부터 부탁 가능':'선수 중재 · 팀 격려'),
      ...(!team(t).indie?[go('fund','구단주 설득',live?label(live)+' 의견 준비':'시설 투자 · FA 영입 자금')]:[])
    ];
    const history=past?[['desk:recent','지난 부탁은 어떻게 됐습니까?',date(past.d)+' · '+receipt(past)]]:[];
    if(all)return menu('모든 질문',[...folders,...T,...history],together(),true);
    if(M.folder==='game')return menu('경기 운영',[back(),...prompt,...topics(['now','pitch','bat','defense','run','workload'])]);
    if(M.folder==='market')return menu('영입·육성',[back(),...prompt,...topics(['foreign','cand','need','young','plan'])]);
    if(M.folder==='tips'){
      const offers=T.filter(x=>x[0].startsWith('use:'));
      return menu('출전 기회·약속',[back(),...topics(['room:choose']),...offers]);
    }
    const short=T.filter(x=>x[0].startsWith('use:'));
    const use=short.length?go('tips','선수 기용 논의','선수 선택 · 기용 건의 '+short.length+'명'):topics(['room:choose'])[0];
    return menu('꺼낼 이야기',[
      ...prompt,...topics(['talk']),...folders.slice(0,1),use,...folders.slice(1),
      go('game','경기 운영','팀 상황 · 투타 · 수비 · 휴식'),
      go('market','영입·육성','보강할 자리 · 외국인 · 유망주'),...history
    ].filter(Boolean),together(),true);
  }
  function room(M,T){
    const r=M.room,p=G.players[r.id];
    if(r.choose||!p||hideOvr(p)||p.arch)return menu('선수 기용 논의',T,managerRoom.header(M));
    const head=managerRoom.header(M);
    const perks=[];
    if(eligible(p)){
      if(mgrOffice.canWatch(p,G.user)||heard(p)||waiting().some(a=>a.id===p.id))
        perks.push(['desk:watch:'+p.id,'잠재력도 살펴보죠']);
      if(mgrOffice.complaint(p,G.user))perks.push(['desk:help:'+p.id,'이 선수와 이야기해 주시겠어요?']);
    }
    if(all)return menu('선수 기용 논의',[...perks,...T],head,true);
    const group=(...ks)=>T.filter(x=>ks.some(k=>x[0]==='room:'+k||x[0].startsWith('room:'+k+':')));
    const use=group('role','rival','other','pick','try','keep');
    const stats=group('stats','staff','doubt');
    const extras=[...group('follow','offer'),...perks];
    const groups={use:['기용과 경쟁자',use],stats:['기록과 코치 의견',stats],extras:['건의·관찰·중재',extras]};
    const selected=groups[M.drill];
    if(selected&&selected[1].length)return menu(selected[0],[['desk:drill:back','‹ '+p.name+' 이야기'],...selected[1]],head);
    const rows=[...group('spot')];
    for(const [k,[l,opts]] of Object.entries(groups)){
      if(opts.length<=1)rows.push(...opts);
      else rows.push(['desk:drill:'+k,l,opts.slice(0,2).map(x=>x[1]).join(' · ')]);
    }
    return menu('선수 기용 논의',[...rows,...group('choose','exit')],head,true);
  }

  function watched(M){
    const t=G.user,prog=progress(),rows=waiting();
    const done=mgrOffice.desk(t)?.reports?.filter(a=>a.y===G.year&&eligible(G.players[a.id])&&heard(G.players[a.id]))||[];
    const subjects=own().filter(p=>!mgrOffice.watchWhy(p,t)).sort((a,b)=>a.age-b.age||a.name.localeCompare(b.name,'ko'));
    const picks=rows.map(a=>['desk:watch:'+a.id,named(a.id),mgrOffice.canFinish(G.players[a.id],t,a)?'보고 듣기':a.due<=G.day?'관찰 보류':date(a.due)+'에 보고']);
    const last=done.slice(0,2).map(a=>['desk:watch:'+a.id,named(a.id)+' 관찰 기록',date(a.d)+' 보고']);
    const intro=prog.rel<30?'먼저 감독과 관계를 회복해야 속내를 들을 수 있습니다.':
      rows.length>=prog.slots?'먼저 맡긴 선수의 보고를 확인해 주세요.':subjects.length?
      '함께 훈련할 수 있는 26세 이하 국내 선수 · 한 시즌에 한 번씩':'지금 새로 관찰할 선수가 없습니다.';
    const selector=list(subjects.map(p=>[p,posLabel(p)+' · '+p.age+'세']),'watch','관찰할 선수 선택');
    return menu('유망주 집중 관찰',[back(),...picks,...last,...subjects.slice(0,2).map(p=>['desk:watch:'+p.id,p.name,posLabel(p)+' · '+p.age+'세'])],
      brief(`관찰 ${rows.length}/${prog.slots}명 · ${prog.days}일`,intro)+selector);
  }
  function watchMenu(M,p){
    const t=G.user,a=waiting().find(a=>a.id===p.id),last=heard(p),why=mgrOffice.watchWhy(p,t);
    const prev=M.room?go('player','‹ 선수 이야기'):back('watch','집중 관찰');
    let hint=why||'감독이 직접 살펴본 뒤 첫 예상과 달라진 점을 알려 줍니다. 실제 성장과는 차이가 있을 수 있습니다.';
    const picks=[];
    if(last){
      hint=opinion(last.read,p,true);
      picks.push(['desk:result:'+p.id,'첫 예상과 다시 비교해 보죠']);
    }else if(a){
      const due=a.due<=G.day;
      const ready=mgrOffice.canFinish(p,t,a);
      hint=ready?'관찰을 마쳤습니다. '+(a.summary&&a.summary.y!==G.year?'지난 시즌 보고입니다.':'보고를 들으면 선수 화면에서도 확인할 수 있습니다.'):
        due?'함께 훈련하고 감독의 평가를 들을 수 있을 때 보고를 받습니다.':date(a.due)+'에 다시 오세요. '+(a.due-G.day)+'일 남았습니다.';
      if(ready)picks.push(['desk:finish:'+p.id,'어떻게 보셨습니까?','관찰 결과 듣기']);
      else picks.push(['desk:cancel:'+p.id,'관찰을 여기서 그만하죠','다시 맡기면 처음부터 관찰합니다']);
    }else if(!why)picks.push(['desk:start:'+p.id,'직접 지켜봐 주세요',date(G.day+progress().days)+'부터 보고 듣기']);
    return menu('유망주 집중 관찰',[...picks,prev],brief(role(p),hint));
  }
  const complaints=()=>own().map(p=>[p,mgrOffice.complaint(p,G.user)]).filter(a=>a[1])
    .sort(([p,c],[q,b])=>Number(!!c.block)-Number(!!b.block)||(p.mor??60)-(q.mor??60));
  function careMenu(M,T){
    const t=G.user,next=mgrOffice.limit(t),l=complaints();
    const n=mgrOffice.group(t,false).length,low=mgrOffice.group(t,true).length;
    const advice=next>G.day?date(next)+'부터 다시 부탁할 수 있습니다.': '개인 중재와 팀 격려 중 7일에 한 번 부탁합니다.';
    return menu('선수단 사기·불만',[
      back(),go('help','선수와 따로 이야기해 주세요',l.length?'확인이 필요한 선수 '+l.length+'명':'현재 불만이 없습니다'),
      go('pep','선수들에게 힘을 주세요',`기분 70 미만 ${n}명 · 55 미만 ${low}명`),
      ...T.filter(x=>x[0]==='clubhouse'||x[0]==='workload'||x[0]==='room:pick:'+M.roomNext)
    ],brief('선수 관리 '+sqMML(sqMM(managerRoom.preview())),advice));
  }
  function helpMenu(M,p){
    const t=G.user,next=mgrOffice.limit(t);
    if(!p){
      const l=complaints();
      const title=l.length?'불만이나 낮은 기분을 확인할 선수를 고르세요.':'따로 이야기를 나눌 선수가 없습니다.';
      return menu('선수 중재',[back('care','선수단 사기·불만'),...l.slice(0,4).map(([q,c])=>['desk:help:'+q.id,q.name,c.why+' · '+moodLabel(q.mor??60)])],
        list(l.map(([q,c])=>[q,c.why+' · '+posLabel(q)]),'help',title)||brief(title));
    }
    const c=mgrOffice.complaint(p,t);
    const why=!c?'현재는 중재할 문제가 없습니다.':c.block||(next>G.day?date(next)+'부터 부탁할 수 있습니다.':'');
    const picks=why?[]:[['desk:give:listen:'+p.id,'먼저 사정을 들어 주세요','감정이 상했을 때'],['desk:give:role:'+p.id,'맡길 역할을 설명해 주세요','출전이 부족할 때']];
    return menu('개인 면담 요청',[...picks,M.room?go('player','‹ 선수 이야기'):back('help','선수 목록')],
      brief(p.name+' · '+(c?.why||moodLabel(p.mor??60)),why||'고르면 감독이 바로 면담합니다. 7일 동안 다른 중재·격려를 부탁할 수 없습니다.'));
  }
  function pep(){
    const tid=G.user,next=mgrOffice.limit(tid),n=mgrOffice.group(tid,false).length,low=mgrOffice.group(tid,true).length;
    const msg=next>G.day?date(next)+'부터 다시 부탁할 수 있습니다.':!n?'지금은 선수단 기분이 안정적입니다.':
      '고르면 바로 격려합니다. 앞으로 7일간 중재·격려를 다시 부탁할 수 없습니다.';
    const picks=[];
    if(next<=G.day&&n)picks.push(['desk:give:team','선수단을 모아 자신감을 북돋워 주세요','기분 70 미만 '+n+'명 · 폭넓게 격려']);
    if(next<=G.day&&low)picks.push(['desk:give:low','기운이 없는 선수부터 챙겨 주세요','기분 55 미만 '+low+'명 · 더 큰 회복']);
    return menu('선수단 격려',[...picks,back('care','선수단 사기·불만')],brief('격려 방식',msg));
  }
  function facilityCase(){
    const m=managerRoom.preview(),injured=own().filter(p=>p.injOut>0||p.frehab).length;
    const prefer=injured>=3?'rehab':m.youth>=65?'fut':mgrTalkSty(m)==='data'?'lab':'indoor';
    const level=k=>facLvN(facOf(k),k);
    const score=k=>level(k)-(k===prefer?1:0);
    const k=FACK.filter(k=>!G.fac?.bld?.[k]&&level(k)<facMax(k))
      .sort((a,b)=>score(a)-score(b)||Number(b===prefer)-Number(a===prefer))[0];
    if(!k)return '훈련 시설은 당장 올릴 만한 곳이 없어요. 구장 공사 계획이 있는지 먼저 확인해 보시죠.';
    const lv=level(k)+1,f=FACI[k];
    const reason={
      rehab:injured>=3?'몸이 좋지 않은 선수가 '+injured+'명입니다. 돌아온 뒤 회복까지 챙겨야 합니다.':'연전 때 회복할 곳이 있어야 합니다.',
      fut:'어린 선수들은 2군에서 뛰는 시간이 더 깁니다. 거기부터 바꿔 주시죠.',
      indoor:'비가 와도 타격 훈련을 거르지 않게 해 주고 싶어요.',
      weight:'시즌 막판에도 버틸 힘은 매일 몸을 만들면서 나옵니다.',
      lab:'공이 왜 좋아졌는지 영상과 수치로 선수에게 보여 주고 싶습니다.',
      dorm:'특히 어린 선수들은 잘 자고 잘 먹어야 훈련을 따라옵니다.'
    }[k];
    return '저라면 '+f.l+'부터 손보겠습니다. '+reason+'\n'+lv+'단계 공사비는 '+money(f.c[lv])+', 공사 기간은 '+f.days[lv]+'일입니다.';
  }
  function faCase(p){
    // Do not infer an unassigned pitcher's role from his hidden live stamina.
    const report=p.isP&&!p.role?scoutReport(p):null;
    const slot=p.isP?(p.role||report?scoutPitchSlot(p,report):null):p.pos;
    const rank=slot&&slotRanks(G.user)[slot]?.rank;
    const asOf=scoutSaved(report)?'우리 팀을 떠날 때 받은 평가로 보겠습니다. ':'';
    const line=rank?'우리 팀 '+(SLOTK[slot]||posLabel(p))+' 전력은 리그 '+rank+'위입니다. ':'';
    const reason=p.faFrom===G.user?'다른 팀에 보냈을 때 누구로 그 자리를 메울지부터 짚어 보죠.':
      rank&&rank<=3?'이미 강한 자리입니다. 단순히 선수가 모자란다는 말로는 설득하기 어려워요.':
      p.isP?'지금 투수들이 나눠 맡는 이닝을 얼마나 덜어 줄지 제가 말씀드리죠.':'타순에 넣으면 누구와 어느 자리를 나눌지 제가 설명하겠습니다.';
    return asOf+line+reason;
  }
  function funding(M){
    const t=G.user,a=mgrOffice.active(t),items=[];
    if(a){
      items.push(['desk:owner','구단주에게 요청하러 가기',label(a)+' · 금액과 조건 확인']);
      return menu('구단주 설득',[...items,back()],brief(label(a)+' · 감독 동의',supportText(a)));
    }
    const why=mgrOffice.supportWhy(t,'fac');
    const market=G.fa?.open&&!G.fa.closed;
    const pool=market&&!why?G.fa.pool.map(id=>G.players[id]).filter(p=>p?.ask&&p.team==null):[];
    const ok=pool.filter(p=>!mgrOffice.supportWhy(t,'fa',p.id));
    // Use the same shortlist the owner already shows. Keep other eligible
    // players accessible by name even when a suggestion is cap-blocked.
    const top=ok.length?ownWhyFA().filter(p=>ok.includes(p)):[];
    const players=top.concat(ok.filter(p=>!top.includes(p))).slice(0,3);
    const extra=ok.filter(p=>!players.includes(p)).sort((a,b)=>a.name.localeCompare(b.name,'ko'));
    const noTarget=!market?'FA는 시장이 열리면 고를 수 있습니다.':
      pool.length?mgrOffice.supportWhy(t,'fa',pool[0].id):'지금은 지원 가능한 FA가 없습니다.';
    if(!why&&M.deskId==='fac')return menu('시설 투자',[
      ['desk:fund:fac','시설 확충을 같이 건의하시죠','감독 동의 받기 · 자금 요청은 직접 진행'],
      back('fund','다른 안건')],brief('시설 투자 자금','승인 후 '+FAC_GRANT_DAYS+'일 안에 지원액의 '+Math.round(BOOST_SAL*100)+'% 이상을 시설·구장 공사에 써야 합니다.'));
    const target=ok.find(p=>p.id===M.deskId);
    if(target)return menu('FA 영입 자금',[
      ['desk:fund:fa:'+target.id,'영입을 함께 건의하시죠','감독 동의 받기 · 자금 요청은 직접 진행'],
      back('fund','다른 안건')],brief(role(target),'요구 연봉 '+money(target.ask.annual)+' · 구단주께 요청할 금액 '+money(faGrantAmt(target,target.ask.annual))));
    const picker=list(extra.map(p=>[p,posLabel(p)+' · 연봉 '+money(p.ask.annual)]),'fund','다른 FA 선수 선택');
    if(!why){
      items.push(['desk:case:fac','어떤 시설이 가장 급합니까?','시설 투자 · 감독 의견 듣기']);
      for(const p of players)items.push(['desk:case:'+p.id,'FA '+p.name+' 영입은 어떻습니까?',posLabel(p)+' · 연봉 '+money(p.ask.annual)]);
    }
    return menu('구단주 설득',[...items,back()],brief('감독의 지원 의견',why||
      '한 안건에만 동의를 받습니다. 실제 자금 요청은 구단주에게 따로 합니다.'+(players.length?'':' '+noTarget))+picker);
  }
  function supportText(a){
    return `${date(a.until)}까지 승인 가능성 최대 +${a.points}%p · 승인 또는 반려 시 한 번 사용`;
  }
  function render(M,T){
    if(!current(M))return null;
    const p=G.players[M.deskId],valid=eligible(p);
    if(M.panel==='watch')return valid?watchMenu(M,p):watched(M);
    if(M.panel==='care')return careMenu(M,T);
    if(M.panel==='help')return helpMenu(M,valid?p:null);
    if(M.panel==='pep')return pep();
    if(M.panel==='fund')return funding(M);
    if(M.room)return room(M,T);
    return take(M,T);
  }

  // Keep observations grounded in the player's position and time on the field.
  function review(p,r){
    const unit=n=>p.isP?ipStr(n)+'이닝':n+'타석';
    const seen=[r.n&&'1군 '+unit(r.n),r.f&&'2군 '+unit(r.f)].filter(Boolean);
    const played=seen.length?'그동안 쌓은 기록은 '+seen.join(', ')+'입니다.':'공식 경기 기록이 없어 훈련을 중심으로 살폈습니다.';
    const style=mgrTalkSty(managerRoom.preview());
    const warm=style==='warm'||style==='fun',bold=style==='fire'||style==='old';
    const name=p.name+' 선수';
    const point=p.isP?p.r.sta>=50?'세 번째 타순을 맞을 때까지 제구를 지키는지':'주자를 내보낸 뒤에도 자기 공을 던지는지':
      p.pos==='C'?'주자가 나갔을 때 송구와 볼 배합이 흔들리는지':p.pos==='SS'||p.pos==='2B'?'병살을 서두를 때도 첫 송구가 정확한지':
      '불리한 볼카운트에서 유인구를 참는지';
    const next=r.read.fut-r.read.cur>=6?
      (warm?'한 번 삐끗해도 또 불러 줍시다.':'한 번 더 기회를 줄 만합니다.'):'지금 맡은 일부터 확실히 해내는지 보죠.';
    return [
      date(r.start)+'부터 본 '+name+' 얘기군요. '+played,
      '처음 예상한 잠재력은 '+opinion(r.first,p)+'\n다시 본 잠재력은 '+opinion(r.read,p,true),
      (bold?'제가 다음에 볼 건 한 가지예요. ':'')+point+' 보겠습니다. '+next
    ].join('\n');
  }
  function response(r){
    const style=mgrTalkSty(managerRoom.preview()),warm=style==='warm'||style==='fun';
    if(r.k==='team'||r.k==='low'){
      if(r.k==='low')return warm?'표정이 어두운 친구들부터 따로 불렀어요. 요즘 힘든 얘기, 오늘은 좀 털어놓더군요.':
        '고개 숙인 친구들한테 하나씩 짚어 줬습니다. 오늘 잘한 플레이가 꼭 기록지에 남는 건 아니라고요.';
      return ({old:'내일도 공 한 개, 베이스 하나부터 챙기자고 했습니다. 기본이 잡히면 자신감은 따라옵니다.',
        data:'오늘은 점수판부터 껐어요. 진루타, 중계 플레이, 백업. 우리가 해낸 작은 일부터 짚어 줬습니다.',
        fire:'다들 모아 놓고 한마디 했습니다. 실수하면 내가 책임질 테니까 고개들 들고 뛰라고요.',
        fun:'감독 잔소리가 제일 짧은 날이라고 했더니 다들 웃네요. 잘한 거 하나씩만 얘기하고 끝냈습니다.',
        media:'기자들 앞에는 제가 나가겠다고 했습니다. 선수들은 야구에만 집중하라고요.'})[style]||
        '오늘은 동료 덕에 살았던 장면부터 하나씩 얘기하게 했어요. 덕아웃에서 말이 좀 오가네요.';
    }
    const name=named(r.id)+' 선수';
    if(!r.ok)return name+'가 아직은 마음을 못 풀었어요. 더 몰아붙이지 않고 여기서 멈췄습니다.';
    if(r.k==='role')return name+'하고 지금 어떤 상황에서 부를 수 있을지 짚었습니다. 출전을 약속하진 않았어요. 다음에 기회가 왔을 때가 중요합니다.';
    return name+' 얘기를 끝까지 들었습니다. '+(warm?'하고 싶었던 말이 꽤 많더군요. 제가 먼저 찾아가길 잘했어요.':'제가 놓친 부분도 있더군요. 오늘 이야기는 둘 사이에 남겨 두겠습니다.');
  }
  function testimony(a){
    if(a.k==='fa'){
      const p=G.players[a.pid];
      const job=p.isP?'투수진에서 맡길 이닝':posLabel(p)+' 자리에서 나눠 맡길 역할';
      return p.name+' 선수가 오면 '+job+'은 제가 직접 설명하겠습니다. 단장님은 계약에 얼마가 필요한지 말씀해 주세요.';
    }
    return '구단주께 시설이 훈련이나 경기 준비에 어떤 도움이 될지 제가 말씀드리죠. 단장님은 공사비와 착공 일정을 챙겨 주십시오.';
  }
  function owner(M){
    const a=mgrOffice.active(G.user);
    if(!a||!current(M))return;
    UI.ow={k:a.k,pid:a.pid,amt:a.k==='fac'?OWN_AMT.fac[0]:null};
    UI.ownView='main';
    meetKeep();UI.meet=null;
    A.go('club:owner');
    requestAnimationFrame(()=>{
      const e=document.querySelector('.ow-fund');
      if(e)e.scrollIntoView({block:'nearest'});
    });
  }
  function changeMode(k){
    all=k==='all';
    try{localStorage.setItem(key,all?'all':'tree');}catch{}
  }
  function act(M,value){
    if(!current(M))return;
    const [,k,arg,more]=value.split(':'),t=G.user;
    const nav=render(M,meetTopics(M));
    M.optsY=0;
    if(k==='mode'){
      if(!nav.mode||!['tree','all'].includes(arg))return;
      M.drill=M.folder=null;changeMode(arg);return;
    }
    const choice=nav.items.find(row=>row[0]===value&&!row[3]);
    if(k==='lead'){
      const lead=leads(M).find(a=>a.k===arg&&a.p.id===+more);
      if(!lead)return;
      M.panel=arg;M.deskId=lead.p.id;
      say(M,'me',lead.p.name+' 선수는 어떤 점이 눈에 띄었습니까?');
      say(M,'them',lead.answer);return;
    }
    if(k==='inbox'){
      const p=G.players[+arg];
      if(eligible(p)&&(waiting().some(a=>a.id===p.id)||heard(p))){
        M.panel='watch';M.deskId=p.id;
      }else say(M,'sys','이 선수의 관찰 보고를 지금 확인할 수 없습니다.');
      return;
    }
    if(k==='case'&&choice&&arg==='fac'){
      M.deskId='fac';say(M,'me',choice[1]);say(M,'them',facilityCase());return;
    }
    if((k==='fund'||k==='case')&&M.panel==='fund'&&M.deskId==null&&more==null&&/^\d+$/.test(arg)){
      // Selecting a player just opens the confirmation. Re-evaluate the
      // eligibility list even for a stale native picker event.
      const p=G.players[+arg];
      if(!p||mgrOffice.supportWhy(t,'fa',p.id))return;
      M.deskId=p.id;
      say(M,'me','FA '+p.name+' 영입은 어떻습니까?');
      say(M,'them',faCase(p));
      return;
    }
    if(k==='watch'||k==='help'){
      const p=G.players[+arg];
      if(!eligible(p))return;
      if(!choice&&(M.panel!==k||M.deskId!=null||
         (k==='watch'?!!mgrOffice.watchWhy(p,t):!mgrOffice.complaint(p,t))))return;
      M.panel=k;M.deskId=p.id;return;
    }
    if(!choice)return;
    if(k==='go'){
      M.panel=M.deskId=M.folder=null;
      if(arg==='home'){M.room=null;M.drill=null;}
      else if(arg==='game'||arg==='market'||arg==='tips')M.folder=arg;
      else if(arg!=='player')M.panel=arg;
      return;
    }
    if(k==='drill'){M.drill=arg==='back'?null:arg;return;}
    if(k==='owner'){owner(M);return;}
    if(k==='recent'){say(M,'me',choice[1]);say(M,'them',recap());return;}
    const id=+arg,mid=M.mid,p=G.players[id],prev=progress();
    if(k==='result'){
      const row=heard(p);
      if(row){say(M,'me',choice[1]);say(M,'them',review(p,row));}
      return;
    }
    if(['start','cancel','finish'].includes(k)){
      if(!eligible(p)||id!==M.deskId)return;
      const row=mgrOffice.watch(t,mid,id,k);
      if(!row)return;
      say(M,'me',p.name+' 선수, '+choice[1]);
      if(k==='start')say(M,'them','지금 보이는 잠재력은 '+opinion(row.first,p)+' 정도입니다. 제가 직접 더 살피고 '+date(row.due)+'부터 다시 말씀드릴게요.');
      if(k==='finish')say(M,'them',review(p,row));
      if(k==='cancel'){say(M,'them','여기까지만 보겠습니다.');M.deskId=null;}
    }else if(k==='give'){
      if(more!=null&&+more!==M.deskId)return;
      const r=mgrOffice.care(t,mid,arg,+more);
      if(!r)return;
      say(M,'me',(r.id!=null?named(r.id)+' 선수 건은 ':'')+choice[1]);
      say(M,'them',response(r));say(M,'sys',receipt(r)+' 다음 부탁은 '+date(mgrOffice.limit(t))+'부터 가능합니다.');
      M.panel=M.room?null:'care';M.deskId=null;
    }else if(k==='fund'){
      const r=mgrOffice.support(t,mid,arg,more==null?null:+more);
      if(!r)return;
      say(M,'me',choice[1]);say(M,'them',testimony(r));
      say(M,'sys',supportText(r)+'\n아직 자금을 요청하지 않았습니다.');
    }else return;
    const now=progress();
    if(now.slots>prev.slots)say(M,'them','이제 서로 뭘 보는지 알겠어요. 앞으로는 두 명씩 맡겨 주세요.');
    if(now.days<prev.days)say(M,'them','단장님이 궁금해하실 곳부터 짚어 보죠. 다음 관찰은 닷새면 됩니다.');
    save();
  }
  // Before the first exchange, surface one concrete decision per player.
  // Suggestions only open a conversation. Confirmation stays in its own panel.
  function leads(M){
    if(all||!current(M)||M.room||M.folder||M.panel||M.fromReport||M.visit||
       M.log.some(l=>l.w==='me'))return [];
    const t=G.user,m=mgrOffice.manager(t),h=progress(),rows=[];
    const add=(p,k,topic,detail,answer)=>rows.push({p,k,topic,detail,answer});
    const problem=mgrOffice.limit(t)<=G.day&&complaints().find(([p,c])=>!c.block&&(c.sq||c.key||p.mor<45));
    if(problem){
      const [p,c]=problem;
      const use=c.sq||c.key==='pt'||c.key==='up';
      const how=use?'맡길 역할부터 설명할까요?':'먼저 얘기를 들어 볼까요?';
      const txt=use?'출전 문제는 그냥 두면 더 커집니다. 무조건 내보내겠다고 약속하기는 어렵지만, 언제 어떤 역할이 필요한지 설명해 줄 수는 있어요.':
        '감독 앞에선 괜찮다고 하는 선수들도 있습니다. 훈련 끝나고 따로 불러서 얘기를 들어 보죠.';
      add(p,'help',c.why,how,txt);
    }
    const pending=waiting(),ready=pending.find(a=>mgrOffice.canFinish(G.players[a.id],t,a));
    if(ready){
      const p=G.players[ready.id];
      rows.unshift({p,k:'watch',topic:'관찰 보고 준비',detail:'첫 예상과 비교해 볼까요?',answer:'처음 적어 둔 평가와 새로 본 내용을 같이 준비했습니다.'});
    }else if(h.rel>=30&&pending.length<h.slots){
      const c=G.mpick?.mid===m.id&&G.mpick.y===G.year?G.mpick.ids||[]:[];
      const pool=own().filter(p=>p!==problem?.[0]&&!mgrOffice.watchWhy(p,t));
      const p=pool.sort((a,b)=>Number(c.includes(b.id))-Number(c.includes(a.id))||
        Number(!!b.e1)-Number(!!a.e1)||a.age-b.age||a.id-b.id)[0];
      if(p){
        const focus=c.includes(p.id)?'제가 기대하는 선수':p.e1?'1군에서 뛰는 '+p.age+'세':'2군에서 뛰는 '+p.age+'세';
        const idea=p.isP?'한 번 주자를 내보낸 다음에도 자기 공을 던지는지':'상대 배터리가 두 번째로 승부를 걸어올 때 어떻게 대처하는지';
        add(p,'watch','집중 관찰 제안',focus+' · '+h.days+'일',
          '지금 성적만 보고 결론 내리기는 이릅니다. '+idea+' 더 보고 싶어요. 맡겨 주시면 '+h.days+'일 뒤에 다시 말씀드리죠.');
      }
    }
    if(m.youth>=65&&!ready)rows.reverse();
    return rows;
  }
  function agenda(M){
    const rows=leads(M);
    if(!rows.length)return '';
    return `<section class="mt-agenda" aria-label="감독이 먼저 꺼낸 이야기">
      <b class="small muted">감독이 먼저 꺼낸 이야기</b>
      <div>${rows.map(({p,k,topic,detail})=>`<button class="mt-lead" data-a="meetDo" data-v="desk:lead:${k}:${p.id}">
        <span class="small">${esc(topic)}</span><strong>${esc(p.name)} <small>${esc(posLabel(p))}</small></strong>
        <span class="small muted">${esc(detail)}</span>
      </button>`).join('')}</div>
    </section>`;
  }
  function welcome(M){
    if(!current(M)||M.visit)return '';
    const t=G.user,d=mgrOffice.desk(t);
    const ready=waiting().find(a=>mgrOffice.canFinish(G.players[a.id],t,a));
    if(ready)return named(ready.id)+' 선수 얘기부터 하실까요? 처음 봤을 때 적어 둔 것하고 비교해 봤습니다.';
    const deal=mgrOffice.active(t);
    if(deal)return label(deal)+' 건, '+date(deal.until)+'까지 제가 힘을 보태겠습니다. 구단주께 말씀드릴 때 불러 주세요.';
    const last=d?.recent?.[0];
    if(last&&G.day-last.d<8){
      if(last.k==='fund')return last.ok?'지난번에 같이 말씀드린 건, 허락이 났더군요. 약속한 데 제대로 쓰는 게 남았습니다.':
        '같이 찾아갔는데도 이번에는 어렵네요. 다음엔 구단주가 걱정하는 부분부터 준비하죠.';
      const p=G.players[last.id];
      if(eligible(p)&&(last.k==='listen'||last.k==='role'))return p.name+' 선수 기억하시죠? '+(mgrOffice.complaint(p,t)?
        '그때 얘기한 뒤로도 좀 더 챙겨 봐야겠어요. 단장님 생각은 어떠세요?':'지난번 면담 뒤로 당장은 걱정을 덜어도 되겠습니다.');
    }
    return '';
  }
  return {render,switcher,act,supportText,welcome,agenda};
})();
