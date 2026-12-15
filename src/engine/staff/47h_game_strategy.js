/* A playbook belongs to this club in this save. Loading is a draft edit.
   No change to club philosophy / cooldowns. Roster snapshots are opt-in. */
const GP_BOOK_MAX=12;
const GP_BOOK_PLAYERS=['lnR','lnL','rot','pen','php','pi','field'];
const GP_BOOK_STYLES=[
  {id:'small',name:'스몰볼',note:'빠른 주자와 하위 타선의 번트로 한 점을 만듭니다.',tac:{st:2,pr:2,bu:2},
    situ:[{k:'st',score:'down3',a:'ban'},{k:'bu',bat:'heart',a:'ban'},{k:'pr',from:8,score:'close',a:'more'}]},
  {id:'power',name:'장타 중심',note:'아웃을 아끼고 후반 득점권에서 대타를 적극 기용합니다.',tac:{st:0,bu:0,ph:2},
    situ:[{k:'bu',a:'ban'},{k:'st',score:'down3',a:'ban'},{k:'ph',from:7,on:'risp',a:'more'}]},
  {id:'pen',name:'불펜 야구',note:'선발은 90구까지, 8회부터 동점·1점 리드에 중심 타선을 만나면 마무리를 앞당깁니다.',tac:{hook:0,cl:2},pc:90,late:1,
    situ:[{k:'hook',from:6,on:'risp',pc:80,score:'tight',a:'now'},{k:'cl',from:8,score:'protect',bat:'heart',a:'early'}]},
  {id:'youth',name:'신인 육성',note:'점수 차가 벌어지면 수비할 수 있는 24세 이하 대타에게 먼저 기회를 줍니다.',tac:{ph:2,hook:1},pc:90,
    situ:[{k:'ph',from:6,score:'large',a:'young'},{k:'ph',from:7,score:'close',a:'less'},{k:'pr',from:6,score:'large',a:'ban'}]}
];
function gpStrategyCore(D){
  return {tac:tacFix(D.tac),pc:GP_PC.includes(D.pc)?D.pc:0,late:D.late?1:0,situ:gpSitFix(D.situ)};
}
/* The quick starter calls expire at the end of the series. A manual
   starter rule can still be saved, carried over and reused indefinitely. */
function gpBookCore(D){
  const plan=gpStrategyCore(D);
  plan.situ=plan.situ.filter(r=>r.via!=='series');
  return plan;
}
function gpBooks(tid=G.user){
  const items=G.gpBooks?.[tid];
  return Array.isArray(items)?items.filter(v=>v?.id&&typeof v.name==='string'&&v.plan?.tac).slice(0,GP_BOOK_MAX):[];
}
function gpBookList(tid=G.user){
  return [...gpBooks(tid),...GP_BOOK_STYLES.map(q=>({id:q.id,name:q.name,note:q.note,builtin:true,plan:gpStrategyCore(q)}))];
}
function gpStrategyName(D,tid=G.user){
  const current=gpBookCore(D);
  const signature=JSON.stringify(current), books=gpBookList(tid);
  const named=books.find(q=>q.id===D._book&&JSON.stringify(q.plan)===signature)||books.find(q=>JSON.stringify(q.plan)===signature);
  if(named)return named.name;
  /* A staff overlay only changes this matchup. Keep the underlying style
     in the season breakdown and show the overlay in the game report. */
  current.situ=current.situ.filter(r=>!r.via);
  const base=JSON.stringify(current), preset=books.find(q=>JSON.stringify(q.plan)===base);
  if(preset)return preset.name;
  return current.pc||current.late||current.situ.length||!gpSame('tac',current,{tac:gpTacNat(tid)})?'직접 설정':'감독 기본';
}
function gpBookName(s){
  return Array.from(String(s??'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ')).slice(0,18).join('');
}
function gpBookSave(D,name,include=false,id=null){
  if(WORLD_BUILD||G.unemp||!D||D._tid!=null&&D._tid!==G.user)return {err:'우리 구단의 초안을 열어 주세요.'};
  const books=gpBooks(), at=books.findIndex(q=>q.id===id);
  name=gpBookName(name);
  if(!name)return {err:'전술 이름을 입력하세요.'};
  if(id!=null&&at<0)return {err:'저장한 전술을 다시 선택해 주세요.'};
  if(['감독 기본','직접 설정'].includes(name)||gpBookList().some(q=>q.id!==id&&q.name===name))return {err:'이미 쓰는 이름입니다. 다른 이름을 입력하세요.'};
  if(at<0&&books.length>=GP_BOOK_MAX)return {err:`전술을 ${GP_BOOK_MAX}개 보관 중입니다. 기존 전술을 선택해 덮어쓸 수 있습니다.`};
  const err=gpCheck(D,G.user,new Set(include?GP_LINES:['tac','situ','pc','late'])).err[0];
  if(err)return {err};
  const item={id:id||'u'+((G.gpBookSeq|0)+1),name,plan:gpBookCore(D)};
  if(include)item.players=JSON.parse(JSON.stringify(Object.fromEntries(GP_BOOK_PLAYERS.map(k=>[k,D[k]]))));
  if(at<0){ G.gpBookSeq=(G.gpBookSeq|0)+1; books.push(item); }
  else books[at]=item;
  (G.gpBooks??={})[G.user]=books;
  return {item};
}
function gpBookRemove(id){
  const books=gpBooks(), keep=books.filter(q=>q.id!==id);
  if(WORLD_BUILD||G.unemp||keep.length===books.length)return false;
  G.gpBooks[G.user]=keep;
  return true;
}
function gpBookFit(item,tid=G.user){
  const x=item.players;
  if(!x)return '';
  const on=new Set(actOf(tid).map(p=>p.id));
  const assigned=[...gpIds(x),...x.pen.mu,x.pen.lr];
  if(assigned.some(id=>id!=null&&!on.has(id))||Object.keys(x.pi||{}).some(id=>G.players[id]?.team!==tid))
    return '명단이 달라져 작전만 불러올 수 있습니다.';
  return gpCheck({...x,...item.plan},tid).err[0]||'';
}
function gpBookLoad(D,item,include=false){
  if(!item?.plan||include&&(!item.players||gpBookFit(item)))return null;
  const players=include?JSON.parse(JSON.stringify(item.players)):{};
  if(include)players.field=gpFieldFix(players.field,G.user);
  return {...D,...players,...gpStrategyCore(item.plan),_book:item.id};
}

/* Compare the battery in the next game, not a generic coach slogan.
   Keep the same signs as stealAdj. No hidden numerical rating is printed.
   Report the projected lineup, never a promise of who will actually play. */
function gpBatteryRead(c,p){
  const arm=c?catArm(c)-CA0:0;
  const delivery=p?holdOf(p)-50+(RT2_ON()?quickV(p)-50:0):0;
  return {arm,delivery,resistance:arm*2+delivery};
}
function gpRivalTalk(D,game,tid=G.user){
  if(!game||game.op===tid||game.op==null||!team(game.op))return [];
  const {op,theirs,d,post}=game, rival=depth(op), catcher=rival.ln?.C;
  const {arm,delivery,resistance}=gpBatteryRead(catcher,theirs);
  const name=tshort(op), boss=gpMgr(tid), runner=gpSeat(['rc','r1'],tid), pen=gpSeat(['pc','bp','ap'],tid);
  const role=x=>(x.person?x.person.name+' ':'')+x.role;
  const manager=boss?boss.name+(boss.interim?' 감독대행':' 감독'):'감독실';
  const line=D['ln'+(game.hand||'R')];
  const swift=line.map(([id])=>G.players[id]).filter(p=>p&&!p.isP&&p.r.spd>=60&&gpBatterReady(p,d)&&D.pi?.[p.id]?.st!==0);
  const wheels=swift.length?swift[0].name+' 등 빠른 주자 '+swift.length+'명':'빠른 선발 주자가 부족합니다';
  const ca=catcher?`예상 포수 ${catcher.name}의 송구${arm<=-4?'가 약합니다':arm>=4?'가 강합니다':'는 평균권입니다'}.`:'상대 포수가 미정입니다.';
  const sp=theirs?`${theirs.name}${delivery>=4?'의 주자 견제와 투구 동작이 까다롭습니다':delivery<=-4?' 상대로는 스타트할 여지가 있습니다':'의 주자 견제는 평균권입니다'}.`:'상대 선발이 미정입니다.';
  const push=!!swift.length&&(arm<4||resistance<=0);
  const wait=!!theirs&&delivery>=4, risk=arm>=4||!swift.length;
  const runM=push?{a:'more',score:'tight'}:{a:'ban',score:'trail'};
  const runC=wait?{a:'ban',arm:'sp'}:risk?{a:'ban',outs:'two'}:{a:'more',arm:theirs?'sp':'rp',outs:'lt2',score:'close'};
  const choices=(k,topic,M,C)=>[M,C].map(([who,text,row],i)=>{
    const via=topic+(i?'C':'M');
    const rule=gpSitClean({k,op,via,...row,...(row.arm==='sp'&&theirs?{vs:theirs.id}:{})}), rules=[rule];
    if(via==='runC'&&wait&&push)rules.push(gpSitClean({k,op,via,arm:'rp',score:'tight',a:'more'}));
    return {who,text,via,rule,rules};
  });
  const R={key:'run',title:name+'전 도루',sub:wheels,
    options:choices('st','run',
      [manager,ca+(push?' 두 점 차 이내라면 적극적으로 뜁시다.':' 뒤질 때는 아웃을 아낍시다.'),runM],
      [role(runner),sp+(wait?push?' 선발 때는 뛰지 말고 두 점 차 이내에서 불펜을 공략하죠.':' 선발이 내려갈 때까지 기다리죠.':risk?' 2아웃에는 무리하지 맙시다.':' 한 점 승부에서 2아웃 전에 먼저 움직이죠.'),runC])};
  const heart=orderList(rival.start,op).slice(2,5);
  const threat=heart.slice().sort((a,b)=>offV(b)-offV(a))[0];
  const closer=G.players[D.pen.cl], rest=closer?gpBullpenStatus(closer,d,post,{v:{}}):'미정';
  const early=rest==='가능'&&heart.length&&threat&&offV(threat)>=50;
  const safe=rest==='가능';
  const setup=D.pen.su.map(id=>G.players[id]).filter(p=>p&&gpBullpenStatus(p,d,post,{v:{}})==='가능').length;
  const armText=closer?`마무리 ${closer.name} · ${rest}`:'마무리 미정';
  const face=threat?`예상 중심 타선에서 ${threat.name}을 주의하세요.`:'상대 중심 타선을 조심합시다.';
  const fire=early?{a:'early',from:8,score:'protect',bat:'heart'}:{a:'less',from:7,score:'tie'};
  const alt=early?{a:'less',from:8,score:'tie'}:safe?{a:'more',from:9,score:'tie'}:{a:'less',from:7,score:'tight'};
  const P={key:'pen',title:name+'전 승부처',sub:armText+' · 연투 없는 필승조 '+setup+'명',
    options:choices('cl','pen',
      [manager,face+(early?' 8회라도 동점이나 한 점 리드면 마무리로 맞섭시다.':' 동점에서는 마무리를 아낍시다.'),fire],
      [role(pen),armText+'. '+(early?'동점은 불펜에 맡기고 세이브 기회를 기다리죠.':safe?'9회 동점이라면 마무리도 후보에 둡시다.':'접전에도 세이브 상황까지 아끼죠. 등판 전 휴식을 확인합니다.'),alt])};
  return [R,P];
}
/* One priority slot per topic. Only the prior staff pick for that topic
   can be replaced. User rules are never silently evicted. */
function gpRivalDraft(D,choice,remove=false){
  const r=choice.rule, list=gpSitFix(D.situ);
  if(!r?.via)return null;
  const keep=list.filter(x=>x.via?.slice(0,-1)!==r.via.slice(0,-1));
  const rules=choice.rules||[r];
  if(!remove&&keep.filter(x=>x.k===r.k).length+rules.length>GP_SIT_MAX)return null;
  /* Retain the relative order of all manual rows. A named starter for
     this opponent already chosen by the user takes precedence. */
  const at=keep.reduce((n,q,i)=>q.k===r.k&&q.op===r.op&&q.vs!=null&&(!q.via||q.via==='series')?i+1:n,0);
  if(!remove)keep.splice(at,0,...rules);
  return {...D,situ:gpSitFix(keep)};
}
