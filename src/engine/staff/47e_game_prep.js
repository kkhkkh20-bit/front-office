/* Pregame staff meeting. Suggestions are edits to ordinary game-plan lines.
   No instruction takes effect until gpSubmit. The inbox and board share this
   read model, and neither one simulates a game to predict an outcome. */
function gpNextMatch(tid=G.user){
  if(WORLD_BUILD||G.unemp||tid!==G.user||!G.cal)return null;
  const games=teamGames(tid,Math.max(G.day+1,G.cal.open),2), x=games[0];
  if(!x||!team(x.op))return null;
  return {...x,...gpPrepStarters(x,tid),double:games[1]?.d===x.d};
}
function gpPrepStarters(x,tid=G.user){
  const series=x.ps&&!G.ps?.done&&G.ps?.cur;
  /* teamGames labels regular tie-breakers too. psSimMatch treats those
     as regular starts, with no postseason short rotation. */
  const ps=series?.need&&!series.regularTie&&[series.hi,series.lo].includes(tid)?psGameContext(series):false;
  const starter=t=>gpShowRun(()=>pickStarter(t,depth(t),x.d,ps,{preview:true}));
  const theirs=starter(x.op), ours=starter(tid);
  return {theirs,ours,hand:theirs?theirs.th==='좌'?'L':'R':null,post:ps};
}
const gpHandText=h=>h==='L'?'좌투':h==='R'?'우투':'미정';
const gpBatEdge=(p,h)=>!!h&&(p.bt==='양'||p.bt===(h==='L'?'우':'좌'));
function gpSeat(roles,tid){
  const staff=coachesWork(tid);
  for(const role of roles){
    const person=staff[role];
    if(coachActiveNow(person))return {person,role:CROLE[role].l};
  }
  return {person:null,role:'전력분석팀'};
}
function gpBatterReady(p,day){
  return !!p&&healthy(p)&&!isAway(p)&&!fatigueWeekRest(p,day)&&(p.fat||0)<RR_HARD;
}
/* Keep the agreed positions, protect the last backup catcher and never move
   a two-way DH onto the field. Only suggest an actual upgrade or a day off.
   Reorder the top two and cleanup hitter, keeping the other batters in order. */
function gpBatPlan(line,h,day,coach,tid,focus=''){
  if(line.length!==9||new Set(line.map(x=>x[0])).size!==9||line.some(([id])=>!G.players[id]))return null;
  const L=line.map(x=>[...x]), bench=actOf(tid).filter(p=>!p.isP&&gpBatterReady(p,day)&&!line.some(([id])=>id===p.id));
  const sub=[], available=new Set(bench), edge=p=>gpBatEdge(p,h)?2:0;
  const score=(p,pos)=>posScore(p,pos)-posFitPen(p,pos)+edge(p)+condOf(p)-Math.max(0,(p.fat||0)-40)*.22;
  for(const row of L){
    const [id,pos]=row, p=G.players[id];
    if(p.isP)continue;
    const away=!gpBatterReady(p,day), tired=(p.fat||0)>=55, cost=score(p,pos);
    const fit=q=>pos==='C'?isC(q):!isC(q)&&(pos==='DH'||canAt(q,pos));
    const best=[...available].filter(fit).sort((a,b)=>score(b,pos)-score(a,pos))[0];
    if(!best||(!away&&score(best,pos)<cost+(tired?-2:3)))continue;
    row[0]=best.id; available.delete(best);
    sub.push({out:p.name,in:best.name,why:away?'출전 주의':tired?'피로 관리':'공수 조합'});
  }
  const skills=cAb(coach), patience=skills?clamp((skills.eye-skills.con)/100,-.1,.1):0;
  const info=L.map(row=>{
    const p=G.players[row[0]], r=p.isP?p.tw?.r:p.r, b=seasonTotal(p,G.year,'1군');
    const form=edge(p)+condOf(p)-Math.max(0,(p.fat||0)-40)*.15-(gpBatterReady(p,day)?0:40);
    const obp=b?.pa>=60?clamp((bRate(b).obp-.33)*45,-5,5):0;
    const eye=(r?.eye??50), con=(r?.con??50), pow=(r?.pow??50), spd=(r?.spd??50);
    const matchup=focus==='eye'?(eye-50)*.18:focus==='con'?(con-50)*.18:0;
    return {row,p,lead:eye*(.4+patience)+con*(.38-patience)+spd*.22+form+obp+matchup,
      second:con*.46+eye*.29+pow*.25+form+obp+matchup,clean:pow*.64+con*.36+form};
  });
  const take=key=>info.splice(info.reduce((best,x,i)=>x[key]>info[best][key]?i:best,0),1)[0];
  const four=take('clean'), one=take('lead'), two=take('second');
  const order=[one,two,info.shift(),four,...info].map(x=>x.row);
  return {order,sub,one:one.p,four:four.p,edge:order.filter(([id])=>gpBatEdge(G.players[id],h)).length};
}
/* Only patch the settings named by an adviser. In particular, a batting
   suggestion cannot change the other handedness, pitch limits or individual
   instructions. A defensive suggestion never replaces custom priority rules. */
function gpPrepPatch(D,advice){
  const next={...D};
  for(const x of advice){
    if(x.line)next['ln'+x.hand]=x.line.map(row=>[...row]);
    if(x.tac)next.tac={...next.tac,...x.tac};
    if(x.late!=null)next.late=x.late;
    if(x.rule){
      const rows=next.field.rules;
      if(rows.length<GP_FIELD_MAX&&!rows.some(r=>r.condition===x.rule.condition))
        next.field={rules:[...rows.slice(0,-1),gpFieldRule(x.rule.condition,x.rule),rows.at(-1)]};
    }
  }
  return next;
}
function gpPrepMeeting(current,h,game=gpNextMatch(),tid=G.user){
  const day=game?.d??G.day+1, m=gpMgr(tid), hand=h||game?.hand||'R';
  const line=current['ln'+hand], items=[];
  const hitting=gpSeat(['bc','ab'],tid), running=gpSeat(['rc','r1'],tid);
  const pitching=gpSeat(['pc','bp','ap'],tid), fielding=gpSeat(['dc','ic','oc'],tid);
  const bats=gpBatPlan(line,hand,day,hitting.person,tid);
  const last=G.games?.find(g=>g.box&&[g.home,g.away].includes(tid)&&g.day<day&&day-g.day<=7);
  const recent=last?.box[last.home===tid?'h':'a'];
  const safe=recent?.bat?.reduce((n,p)=>n+(p.sb||0),0)||0, caught=recent?.bat?.reduce((n,p)=>n+(p.cs||0),0)||0;
  const careful=caught>=2&&caught>=safe;
  if(bats){
    const swap=bats.sub[0], reason=swap?`${swap.why}로 ${swap.out} 대신 ${swap.in} 선발. `:'';
    items.push({...hitting,k:'bat',hand,line:bats.order,
      title:`1번 ${bats.one.name} · 4번 ${bats.four.name}`,
      why:reason+`${gpHandText(hand)}수 상대로 ${hand==='L'?'우타':'좌타'}·양타 ${bats.edge}명입니다. 출루와 주력을 앞에, 장타를 중심에 둡니다.`});
  }
  const starters=(bats?.order||line).map(([id])=>G.players[id]).filter(p=>p&&!p.isP&&gpBatterReady(p,day));
  const fast=starters.filter(p=>p.r.spd>=60&&current.pi?.[p.id]?.st!==0);
  const power=starters.filter(p=>p.r.pow>=60);
  const run=fast.length>=3||fast.length>=2&&(m?.small>=60||running.person&&cAb(running.person).spd>=65);
  const strong=power.length>=3||power.length>=2&&m?.small<=40;
  const bu=strong?0:run?1:2, st=careful?0:run?2:fast.length?1:0;
  items.push({...running,k:'run',tac:{st,bu},
    title:`도루 ${GP_TAC.st[1][st]} · 번트 ${GP_TAC.bu[1][bu]}`,
    why:careful?`직전 경기 도루 ${safe}성공 ${caught}실패. 이번에는 무리한 스타트를 줄이고 타자의 승부를 지켜봅시다.`
      :run?`${fast[0].name} 등 빠른 주자 ${fast.length}명으로 득점권을 노립니다. 실패하면 아웃 하나를 잃습니다.`
      :strong?`추천 타순에 장타자 ${power.length}명. 번트로 아웃 하나를 내주기보다 강공을 택합니다.`
      :`추천 타순에 발 빠른 주자 ${fast.length}명. 접전에서 아웃 하나로 다음 베이스를 노립니다.`});
  const P=current.pen, arms=[P.cl,...P.su,...P.mr,...P.mu,P.lr].filter(id=>id!=null).map(id=>G.players[id]).filter(Boolean);
  const memo={v:{}}, fresh=arms.filter(p=>gpBullpenStatus(p,day,game?.post,memo)==='가능');
  const late=[P.su[0],P.su[1],P.cl].every(id=>fresh.some(p=>p.id===id));
  const short=fresh.length<3, sp=game?.ours, cap=current.pi?.[sp?.id]?.pc||current.pc;
  const hook=short&&!cap?2:!short&&fresh.length>=5&&(m?.pen>=60||sp&&sp.r.sta<50)?0:1;
  items.push({...pitching,k:'pit',late:late?1:0,tac:{hook},
    title:`${hook===0?'선발 빠른 교체':hook===2?'선발 길게':'교체는 감독 판단'} · ${late?'7회부터 필승조':'상황별 계투'}`,
    why:`연투 없이 등판 가능 ${fresh.length}/${arms.length}명. `+(late?'7회 이후 1~3점 리드에 승리조, 셋업, 마무리 순으로 갑니다.'
      :short?cap?`선발 ${cap}구 한도를 지키며 불펜을 아낍니다.`:'불펜을 아끼되 선발의 피로를 살핍니다.':'필승조 순서를 고정하지 않고 쉬어 온 투수를 씁니다.')});
  const rivals=game?depth(game.op).start.filter(p=>!p.isP):[];
  const pull=rivals.filter(p=>{
    const side=bipSide(p,sp||{th:'우'});
    return gpFieldShift(gpFieldSpray(p,side),side,2)!=='base';
  });
  const rule=!pull.length&&current.field.rules.length<GP_FIELD_MAX&&!current.field.rules.some(r=>r.condition==='deep')
    ?gpFieldRule('deep',{od:'deep'}):null;
  items.push({...fielding,k:'field',tac:{al:pull.length?2:1},rule,
    title:pull.length?'당겨 치는 타자에게 시프트':rule?'9회 이후 한 점 리드에 외야 후진':'상황별 수비 위치',
    why:pull.length?`${pull[0].name} 등 예상 선발 ${pull.length}명이 시프트 기준을 넘습니다. 반대편 공간은 넓어집니다.`
      :rule?'장타를 줄이는 대신 짧은 타구에 약해집니다. 기존 상황 규칙을 먼저 적용합니다.'
      :'직접 정한 배치를 우선하고, 나머지는 주자와 점수 차에 맞춥니다.'});
  const approach=m?.small>=62?'한 점이 필요할 땐 주자를 먼저 움직입시다.':m?.small<=38?'아웃을 아끼고 중심 타선의 장타를 기다립시다.':'상대 선발에 맞춰 상위 타선부터 정합시다.';
  const reliefUsed=Math.max(0,(recent?.pit?.length||0)-1);
  const rest=bats?.sub.find(x=>x.why!=='공수 조합');
  const resume=G.suspG?.length&&suspDue(day).find(x=>x.h===tid||x.a===tid);
  const manager=resume?`${tshort(resume.h===tid?resume.a:resume.h)}전은 중단 당시의 타순으로 이어갑니다. 새 합의는 그다음 경기부터 적용합니다.`:gpCur(tid)?.rev?.why?.[0]||(
    short?'불펜에 여유가 없습니다. 선발 교체 시점을 먼저 맞춥시다.'
    :rest?`${rest.out}의 컨디션이 걱정됩니다. ${rest.in} 선발을 검토합시다.`
    :careful?'지난 경기에는 베이스에서 아웃이 많았습니다. 오늘은 주루부터 조정합시다.'
    :reliefUsed>=5&&day-last.day===1?`어제 불펜 ${reliefUsed}명이 던졌습니다. 연투할 선수를 먼저 짚어봅시다.`
    :approach);
  return {game,hand,manager,items,talk:gpRivalTalk(current,game,tid)};
}
