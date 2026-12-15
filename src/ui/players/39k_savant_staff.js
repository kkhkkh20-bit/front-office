
/* Staff only interpret the public rows in the open report. Never generate a
   missing employee, infer a tracking number or roll an evaluation on view. */
const savantStaff=(()=>{
  const valid=Number.isFinite;
  const rank=(x,k)=>x.m[k]?.pc;
  const has=(x,k)=>valid(rank(x,k));
  const top=(x,keys)=>keys.filter(k=>has(x,k)).sort((a,b)=>rank(x,b)-rank(x,a));
  const metrics=(x,keys)=>keys.map(k=>x.m[k]).filter(m=>valid(m?.pc));
  const val=m=>m.value+m.unit;
  const fact=m=>`${m.label} ${val(m)}(${m.pc}백분위)`;
  const keysFor=x=>x.pit?['kpp','bbpp','whiff','hh','chase','csw','brl','whip','era']:['obp','iso','kp','bbp','zc','whiffR','chaseR','hh','brl','ops'];
  const subject=s=>s+(josaPick(s.replace(/%$/,''),'은(는)')||'');
  const note=(text,rows,more='')=>({text,rows,more});
  function readable(x){
    return Object.values(x.m).some(m=>valid(m.pc));
  }
  // Rank and raw changes can disagree across seasons. Report each year's
  // numbers and use the percentiles explicitly for relative comparisons.
  function compare(a,b,keys,job,deep){
    const years=a.y!==b.y;
    const side=x=>years?x.y+'년':a.p.name===b.p.name?(a===x?'왼쪽 선수':'오른쪽 선수'):x.p.name;
    if(job==='coach'&&a.pit&&deep){
      const typePairs=Object.keys(a.pitch?.types||{}).filter(t=>b.pitch?.types?.[t])
        .map(t=>[pitchRow(a,t),pitchRow(b,t)]).filter(pair=>pair.every(Boolean));
      const gap=([u,v])=>Math.abs(u.raw-v.raw);
      const pair=typePairs.sort((u,v)=>gap(v)-gap(u))[0];
      if(pair&&gap(pair)>=.03){
        const name=pair[0].name;
        const reply=years?`${name}에 헛스윙이 나온 비율이 ${pair[0].value}에서 ${pair[1].value}로 ${pair[0].raw<pair[1].raw?'올랐네요':'떨어졌네요'}. 같은 구종이라도 어느 카운트에 썼는지 더 보고 싶습니다.`:
          `같은 ${name}라도 ${side(pair[0].raw>pair[1].raw?a:b)} 쪽에서 헛스윙이 더 자주 나왔습니다. 삼진이 필요할 때 이 차이를 생각하겠습니다.`;
        return note(reply,pair.map((m,i)=>({...m,label:side(i?b:a)+' '+m.label})));
      }
    }
    const list=keys.filter(k=>has(a,k)&&has(b,k));
    const delta=k=>rank(b,k)-rank(a,k);
    list.sort((i,j)=>Math.abs(delta(j))-Math.abs(delta(i)));
    const k=list[0];
    if(!k)return null;
    const high=delta(k)>0?b:a,low=high===b?a:b;
    const pair=k=>[a,b].map(x=>({...x.m[k],label:side(x)+' '+x.m[k].label}));
    const gap=Math.abs(delta(k)),l=a.m[k].label;
    const next=list.find(i=>delta(i)*delta(k)<0&&Math.abs(delta(i))>=10);
    let text=gap<5?`${l}에서 두 ${years?'시즌':'선수'}의 리그 내 위치는 엇비슷합니다. 이 차이로 우열을 가리기는 어렵습니다.`:
      years?`${l} 기준으로 ${a.y}년 ${rank(a,k)}백분위에서 ${b.y}년 ${rank(b,k)}백분위로 ${delta(k)>0?'올랐습니다':'내려갔습니다'}.`:
      `${l} 쪽은 ${side(high)} 선수에게 무게가 실립니다. ${rank(high,k)}백분위와 ${rank(low,k)}백분위 차이입니다.`;
    const view={
      field:'수비 기회와 맡은 자리도 같이 보겠습니다.',
      scout:years?'다음 시즌에도 이어질지 영입 전에 확인하겠습니다.':'두 선수의 계약 기간과 영입 비용도 함께 보겠습니다.',
      coach:a.pit?'다음 등판에서 두 스트라이크 뒤 승부를 좀 더 보죠.':'불리한 카운트에서 스윙이 어떻게 달라지는지도 보겠습니다.',
      data:years?'그해 리그 안에서의 순위라 실제 수치도 함께 보시죠.':`각각 ${a.sample}, ${b.sample}을 기준으로 봤습니다.`,
      mgr:'어떤 역할을 맡길지에 따라 선택이 달라지겠네요.'
    };
    const more=next?`${a.m[next].label} 쪽은 ${side(low)} 기록이 더 좋습니다(${val(a.m[next])} ${years?'→':'·'} ${val(b.m[next])}).`:view[job];
    return note(text,pair(k),deep&&gap>=5?more:'');
  }

  function analyst(x,deep){
    const {pit,m}=x;
    const pairs=pit?[
      ['era','whip','실점과 주자를 내보낸 정도가 다릅니다. 안타와 볼넷으로 얼마나 자주 위기를 맞았는지도 보시죠.'],
      ['whiff','kpp','헛스윙은 스윙 수, 탈삼진은 상대한 타자 수가 기준입니다. 두 스트라이크 뒤 승부를 더 살펴볼 만합니다.'],
      ['kpp','bbpp','삼진을 잡는 힘과 볼넷을 피하는 능력에 차이가 있습니다. 둘을 같이 봐야 맡길 이닝을 정할 수 있겠어요.'],
      ['hh','era','강한 타구를 막아낸 정도와 실점 성적이 다릅니다. 볼넷과 주자 상황도 같이 보시죠.']
    ]:[
      ['obp','iso','출루와 장타 중 어느 쪽을 기대할지 정해 두면 타순을 짜기 쉽겠습니다.'],
      ['hh','iso','강한 타구와 실제 장타 성적에 차이가 납니다. 타구가 주로 어떤 각도로 날아갔는지 더 보시죠.'],
      ['bbp','chaseR','볼을 골라내는 것과 실제로 걸어 나간 결과가 다릅니다. 불리한 카운트의 대응을 더 볼 만합니다.'],
      ['zc','kp','존 안에서 맞히는 능력과 삼진을 피한 결과가 다릅니다. 존 밖 승부까지 함께 봐야겠습니다.']
    ];
    const gap=([a,b])=>Math.abs(rank(x,a)-rank(x,b));
    const pair=pairs.filter(t=>t.slice(0,2).every(k=>has(x,k))).sort((a,b)=>gap(b)-gap(a))[0];
    if(pair&&gap(pair)>=18){
      const [a,b]=top(x,pair.slice(0,2));
      return note(`${subject(m[a].label)} ${rank(x,a)}백분위인데 ${subject(m[b].label)} ${rank(x,b)}백분위입니다.`,metrics(x,[a,b]),deep?pair[2]:'');
    }
    const best=top(x,keysFor(x));
    if(!best.length)return null;
    const a=best[0],b=best.at(-1);
    if(best.length>1&&rank(x,a)-rank(x,b)>=15)
      return note(`${m[a].label} 쪽이 돋보이네요. ${subject(m[b].label)} 리그에서 이만큼 앞서지는 않습니다.`,metrics(x,[a,b]));
    return note(`${x.sample} 기록입니다. ${m[a].label}부터 보시죠. ${best.length===1?'아직 나란히 볼 만한 다른 지표가 적습니다.':'지표 간 백분위 차이가 크지 않습니다.'}`,metrics(x,best.slice(0,2)));
  }
  function pitchRow(x,name,k='whiff'){
    const v=pitchTypeValue(x.pitch,name,k);
    if(!valid(v))return null;
    const peers=Object.values(G.pitchY?.[x.y]||{}).filter(r=>r?.types);
    const pc=pitchTypePercentile(peers,name,k,v);
    if(!valid(pc))return null;
    const n=PITCH_TYPE_METRICS[k][1](x.pitch.types[name],x.pitch);
    const value=(100*v).toFixed(1)+'%',label=name+(k==='whiff'?' 헛스윙':' 체이스');
    return {label,value,unit:'',pc,raw:v,name,tip:`${x.y}년 ${x.p.name} · ${label} ${value}\n${k==='whiff'?'스윙 '+n+'회':'존 밖 '+n+'구'} · 같은 구종을 던진 투수 중 ${pc}백분위`};
  }
  function pitches(x,deep){
    const types=Object.keys(x.pitch?.types||{}).map(k=>pitchRow(x,k)).filter(Boolean).sort((a,b)=>b.raw-a.raw);
    const fast=types.find(t=>t.name==='직구'),best=types[0],last=types.at(-1);
    if(best){
      const other=fast&&best!==fast&&best.raw-fast.raw>=.04?fast:last;
      if(best.raw-other.raw>=.04){
        const line=`${best.name}에 스윙했을 때 ${best.value}, ${other.name}에는 ${other.value}가 헛스윙이었습니다. 삼진이 필요할 땐 ${best.name} 쪽을 먼저 보겠습니다.`;
        const chase=pitchRow(x,best.name,'chase');
        const more=chase?.pc>=65?`${subject(best.name)} 존 밖에서도 스윙을 많이 끌어냈네요(${chase.value}).`:
          other===fast&&rank(x,'velo')>=75?'빠른 직구를 보여준 뒤 어느 공에 타자가 늦는지 영상으로 확인하죠.':'상대가 이 공을 기다릴 때도 통할지 보겠습니다.';
        return note(line,[best,other],deep?more:'');
      }
      return note(`${subject(best.name)} 상대가 휘두른 공의 ${best.value}에서 헛스윙을 끌어냈습니다. ${best.pc>=70?'두 스트라이크 뒤에 써 볼 만합니다.':'이 공 하나로 승부를 끝내기보다는 앞선 공과의 조합을 보겠습니다.'}`,[best]);
    }
    const ks=top(x,['whiff','csw','chase','bbpp','kpp']);
    if(!ks.length)return null;
    const k=ks[0],strong=rank(x,k)>=65;
    return note(strong?`${x.m[k].label}에 먼저 눈이 갑니다. 어느 구종에서 이 장점이 나오는지 더 보겠습니다.`:'아직 한 구종을 승부구로 꼽긴 어렵습니다. 우선 유리한 카운트를 잡는 과정부터 살펴보죠.',metrics(x,ks.slice(0,deep?2:1)));
  }

  function hitting(x,deep){
    const rows=(...keys)=>metrics(x,keys).slice(0,deep?2:1);
    const high=k=>has(x,k)&&rank(x,k)>=65,low=k=>has(x,k)&&rank(x,k)<=35;
    if(low('chaseR'))return note('존 밖으로 유인할 때 배트가 자주 따라갑니다. 타격 훈련 때 버릴 공부터 정해 두고 싶습니다.',rows('chaseR','zc'),
      deep&&high('zc')?'존 안에서는 잘 맞히니 스윙을 줄일 필요까지는 없어 보입니다.':'');
    if(low('zc'))return note('존 안의 공에 방망이를 냈을 때 놓치는 공이 많아요. 타이밍이 늦는 구종부터 영상으로 짚어 보죠.',rows('zc','whiffR'));
    // If there is only room for one observation, show the metric that
    // actually triggered it even when the related one points the other way.
    if(low('whiffR')||low('kp'))return note('두 스트라이크 뒤에 어떻게 버티는지 보고 싶습니다. 그때도 큰 스윙을 가져갈지 같이 얘기해 보겠습니다.',rows(...top(x,['whiffR','kp']).reverse()));
    if(high('hh')||high('brl'))return note('맞혔을 때 타구에 힘이 실립니다. 유리한 카운트에서는 노리는 공을 세게 치도록 두겠습니다.',rows(...top(x,['hh','brl']),'iso'));
    if(high('zc')||high('whiffR'))return note('방망이에 맞히는 솜씨가 좋습니다. 주자가 있을 때 인플레이 타구가 필요하면 생각날 선수네요.',rows(...top(x,['zc','whiffR']),'kp'));
    if(high('chaseR')||high('bbp'))return note('볼을 골라 출루하는 쪽에 기대가 갑니다. 첫 공부터 치도록 주문하기엔 아깝네요.',rows(...top(x,['chaseR','bbp']),'obp'));
    const r=rows('zc','chaseR','whiffR','kp','bbp','iso');
    return r.length?note('스윙을 크게 바꾸기 앞서 불리한 카운트에서 어떤 공을 골라 치는지 더 보겠습니다.',r):null;
  }
  function fielding(x,deep){
    const r=metrics(x,['drs','oaa']);
    if(!r.length)return null;
    const v=r[0].raw,more=r.length===2&&deep?Math.sign(v)!==Math.sign(r[1].raw)?
      '두 수치의 방향이 다르니 송구와 병살 같은 플레이를 따로 살펴보죠.':'같은 자리의 수비 기회를 기준으로 본 기록입니다.':'';
    const first=r[0].label==='DRS'?'실점 억제':'아웃 처리';
    return note(v>0?`${first}에 보탬이 됐습니다. 한 점 차 후반에 이 선수를 빼면 수비에서 잃을 게 있어요.`:
      v<0?`${first}에서 손해를 봤습니다. 한 점을 지켜야 할 땐 대수비도 함께 준비하고 싶습니다.`:
      `${first} 기록이 같은 자리의 평균과 비슷합니다. 상대가 주로 보내는 타구 방향까지 보고 결정하죠.`,r,more);
  }
  function scouting(x,deep){
    const {pit,m}=x;
    const list=top(x,pit?['hh','brl','whiff','bbpp','kpp','chase']:['hh','brl','obp','iso','chaseR','kp','drs']);
    if(!list.length)return null;
    const hi=list[0],lo=list.at(-1);
    const need={hh:pit?'강한 타구를 피하는 능력':'강한 타구를 만드는 능력',brl:pit?'위험한 타구를 줄이는 능력':'정타를 만드는 능력',whiff:'헛스윙을 끌어내는 구위',bbpp:'볼넷을 억제하는 제구',kpp:'삼진을 잡는 능력',chase:'존 밖으로 유인하는 능력',obp:'출루 기여도',iso:'장타력',chaseR:'볼을 고르는 눈',kp:'삼진을 피하는 능력',drs:'수비 기여도'};
    const risks={hh:pit?'허용한 강한 타구가 얼마나 자주 장타로 이어졌는지':'강한 타구를 꾸준히 만들 수 있는지',brl:pit?'위험한 타구를 내주는 상황이 언제인지':'장타를 기대할 만큼 정타가 나오는지',whiff:'두 스트라이크 뒤에 믿을 구종이 있는지',bbpp:'볼넷으로 위기를 자주 만드는지',kpp:'수비 도움 없이 아웃을 잡아야 할 때 어떤지',chase:'존을 벗어나는 변화구에 타자가 반응하는지',obp:'안타가 안 나올 때도 출루할 수 있는지',iso:'장타를 기대할 만한지',chaseR:'유인구를 참아낼 수 있는지',kp:'삼진이 어느 구종에 몰리는지',drs:'어느 수비 위치가 알맞은지'};
    const watch=rank(x,lo)<=35;
    if(watch&&rank(x,hi)<60)return note(`${m[lo].label} 쪽이 마음에 걸립니다. ${risks[lo]} 한 번 더 보고 평가하겠습니다.`,metrics(x,[lo]));
    const lead=rank(x,hi)>=65?`${need[hi]}에 가치를 두겠습니다.`:`${need[hi]}부터 현장에서 확인해 보겠습니다.`;
    const more=watch&&deep?`다만 ${risks[lo]} 꼭 짚고 넘어가야겠어요.`:'';
    return note(lead,metrics(x,more?[hi,lo]:[hi]),more);
  }
  // The manager applies the club's priorities. The stats refer to the chosen
  // year. Current usage, health and commitments belong in the meeting only.
  function usage(x,m){
    const preferences=x.pit?
      [['bbpp','볼넷을 줄여야 하는 상황에 믿고 올릴 만합니다.','주자가 나간 상태에서 곧바로 맡기긴 주저됩니다.'],
       ['kpp','주자를 묶어 두고 삼진을 노릴 때 생각나는 투수네요.','주자가 3루에 있다면 삼진을 기대하기보다 수비 위치부터 챙기겠습니다.'],
       ['hh','강한 타구를 잘 막아냈습니다. 수비를 믿고 맞혀 잡아도 되겠어요.','강한 타구를 자주 허용해 한 점 차에서는 신중하게 쓰겠습니다.']]:
      [['obp','상위 타순에서 중심 타선에 길을 열어 줄 만하네요.','출루를 맡길 첫 타순에는 조금 더 지켜보겠습니다.'],
       ['iso','장타 한 방이 필요한 타순에 넣고 싶습니다.','주자를 불러들일 장타보다 다른 역할을 찾겠습니다.'],
       ['drs','리드를 지킬 때 수비까지 맡길 만합니다.','리드를 지킬 땐 대수비를 염두에 두겠습니다.'],
       ['kp','주자 3루에서 공을 맞혀 줄 선수가 필요할 때 떠오르네요.','주자 3루에서 타구를 만들어야 할 땐 망설여집니다.']];
    const priority=x.pit?(m.pen>=65?'kpp':'bbpp'):m.dfn>=65?'drs':m.small>=60?'obp':'iso';
    const weight=k=>Math.abs(rank(x,k)-50)+(k===priority?12:0);
    const item=preferences.filter(([k])=>has(x,k)).sort(([a],[b])=>weight(b)-weight(a))[0];
    if(!item)return null;
    const k=item[0],v=rank(x,k);
    return note(v>=65?item[1]:v<=35?item[2]:`${x.m[k].label}만으로 역할을 바꿀 정도는 아니네요. 같은 자리에서 뛸 다른 선수와 비교해 보죠.`,metrics(x,[k]));
  }

  const working=s=>s?.id!=null&&s.name&&!staffPending(s)&&!(s.sisAway>G.day);
  const manager=()=>!G.unemp&&working(G.mgr?.[G.user])&&!G.mgr[G.user].interim?G.mgr[G.user]:null;
  function views(list){
    if(G.unemp)return [];
    const [x,y]=list,{pit}=x,all=keysFor(x),result=[];
    const coaches=coachesOf(G.user),coach=keys=>keys.map(k=>coaches[k]).find(working);
    const trk=(G.analysts||[]).filter(s=>working(s)&&AROLE[s.role]);
    const value=a=>staffOfficeV(a,'analyst',a.role)*(a.role==='trk'?1.3:1);
    const analystPick=trk.sort((a,b)=>value(b)-value(a))[0];
    const scoutV=s=>staffOfficeV(s,'scout',pit?'pitch':'bat');
    const sc=(G.scouts||[]).filter(s=>working(s)&&s.role==='pro'&&!(s.trip?.to>G.day)).sort((a,b)=>scoutV(b)-scoutV(a))[0];
    const c=pit?coach(['pc','bp','ap']):coach(['bc','ab']);
    const field=!pit&&coach([x.p.pos==='C'?'cc':['LF','CF','RF'].includes(x.p.pos)?'oc':'ic','dc']);
    const m=manager();
    function add(k,title,s,role,deep,keys,one){
      if(!s)return;
      const reading=y?compare(x,y,keys,k,deep):one(x,deep);
      if(reading)result.push({k,title,s,role,reading});
    }
    if(analystPick)add('data','분석',analystPick,AROLE[analystPick.role].l+' 분석원',
      staffOfficeV(analystPick,'analyst',analystPick.role)>=55,[...all,'ev','xba','xwoba'],analyst);
    if(c)add('coach',pit?'투구':'타격',c,CROLE[c.role]?.l||(pit?'투수코치':'타격코치'),
      (c.ab?.[pit?'pitch':'con']??c.sk)>=50,pit?['whiff','chase','csw','kpp','bbpp']:['zc','chaseR','whiffR','hh','kp','bbp'],pit?pitches:hitting);
    if(field)add('field','수비',field,CROLE[field.role]?.l||'수비코치',(field.ab?.def??field.sk)>=50,['drs','oaa'],fielding);
    if(sc)add('scout','스카우트',sc,'프로 스카우트',scoutV(sc)>=50,pit?['whiff','hh','brl','bbpp','kpp']:['hh','obp','iso','kp','drs'],scouting);
    if(m)add('mgr','감독',m,'감독',m.tac>=60,pit?['era','whip','bbpp','kpp']:['obp','ops','iso','drs'],a=>usage(a,m));
    return result;
  }

  function portrait(v){
    const {s,k}=v,person={pid:s.id,name:s.name,age:s.age,female:!!(s.female||s.f===true),portraitReadOnly:true,previewFace:true};
    return avImg(k==='mgr'?{...person,persona:'mgr',team:G.user}:
      k==='coach'||k==='field'?{...person,persona:'coach',team:G.user}:
      {...person,persona:'staff',role:k==='data'?'ana':'sc'});
  }
  function panel(list,voice){
    const choices=views(list),v=choices.find(x=>x.k===voice)||choices[0];
    if(!v){
      const message=list.some(x=>!readable(x))?'백분위를 매길 만큼 기록이 쌓이면 의견을 들을 수 있습니다.':
        list.length===2?'두 기록에서 같은 지표를 비교할 수 있는 담당자 의견이 없습니다.':'지금 이 기록에 의견을 낼 수 있는 담당자가 없습니다.';
      return `<div class="sv-advice" role="status">${message}</div>`;
    }
    const {s,reading:r}=v;
    const buttons=choices.map(c=>`<button type="button" data-a="svVoice" data-v="${c.k}" aria-pressed="${v===c}" class="${v===c?'on':''}">${c.title}</button>`).join('');
    const detail=r.rows.map(m=>`<button type="button" class="btn small sv-proof" data-a="svTip" data-tip="${esc(m.tip)}" aria-label="${esc(fact(m)+' · 표본 보기')}">${esc(m.label)} <b>${esc(val(m))}</b> <span>${m.pc}백분위</span></button>`).join('');
    const target=list.map(x=>x.p.id+':'+x.y).join(':');
    const discuss=!manager()||spoilG()||list.some(x=>x.p.arch)?'':UI.meet?.sc||UI.meet?.use!=null||managerRoom.held()?'<span class="sv-wait">진행 중인 대화를 마치면 감독에게 물어볼 수 있습니다.</span>':
      UI.meet&&UI.meet.k!=='mgr'?'':`<button type="button" class="btn small sv-discuss" data-a="svDiscuss" data-v="room:report:${v.k}:${target}">감독과 논의</button>`;
    return `<section class="sv-advice" aria-label="스태프 의견">
      <div class="sv-advice-head"><div class="seg sv-voices" role="group" aria-label="담당자 선택">${buttons}</div>${discuss}</div>
      <div class="sv-speaker" aria-live="polite">${portrait(v)}<div><div class="sv-who"><strong>${esc(s.name)}</strong><span>${esc(v.role)}</span></div>
        <p>${esc(r.text)}${r.more?' '+esc(r.more):''}</p><div class="sv-evidence">${detail}</div></div></div>
    </section>`;
  }
  return {panel,views,manager,analyst,usage,pitches,fact,compare};
})();
