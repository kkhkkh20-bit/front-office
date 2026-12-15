/* Read-only postgame edition. A box score supplies both the report and the fans' conversation.
   These are views, never news() calls. No new PR effects, inbox stops or save payload. */

/* A line is [speaker, text, optional earlier line to answer, sentiment]. Speakers keep their
   identity for the entire thread. An opponent is the actual other club, not a guessed rival. */
function galDialog(key,tid,op,writer,lines,hot=false,cast={},fan=galGonik){
  const r=galRng('talk',key), people=new Map(Object.entries(cast)), cm=[];
  if(writer)people.set('author',writer);
  for(const [role,t,parent,cat] of lines){
    if(!people.has(role)){
      const side=role==='away'&&op!=null?op:tid;
      const w=role==='away'?fan(side,'liv'):GAL_P.some(([k])=>k===role)?fan(side,role):{...galAnon(r),tid:side};
      people.set(role,w);
    }
    const w=people.get(role), to=cm[parent], i=cm.length;
    const like=Math.floor((i===0&&hot?65:0)+r()*(to?24:hot?64:22));
    cm.push({nick:w.nick+(w.ip?'('+w.ip+')':''),tid:w.tid,gonik:w.gonik,t:galClean(t),like,dis:Math.floor(r()*like*.16),
      cat:cat||'mix',ago:1+3*(lines.length-i),...(w===writer?{author:true}:{}),
      ...(to?{re:true,parent,to:to.nick}:i===0&&hot?{best:true}:{})});
  }
  return cm;
}
function galGameKey(g){
  // Preserve legacy mail ids for the first game. Separate the nightcap, including older boxes without dh.
  const second=g.dh>1||(!g.dh&&g.gid!=null&&(G.games||[]).some(x=>x.day===g.day&&x.gid!=null&&x.gid<g.gid));
  return 'g'+g.day+(second?':'+(g.gid??g.dh):'');
}
function galScoreFacts(g){
  if(!g||g.home==null||g.away==null||g.home===g.away||!team(g.home)||!team(g.away)||![g.day,g.hs,g.as].every(x=>Number.isInteger(x)&&x>=0))return null;
  const a=g.line?.a,h=g.line?.h;
  if(!Array.isArray(a)||!a.length||!Array.isArray(h)||h.length<a.length-1||h.length>a.length)return null;
  const n=a.length, run={a:0,h:0}, swings=[], frames=[];
  let lastLead=null;
  for(let i=0;i<n;i++)for(const side of ['a','h']){
    const x=g.line[side][i], other=side==='h'?'a':'h', half=i*2+(side==='h'?1:0);
    if(side==='h'&&i===n-1&&(x==='X'||x==null)&&run.h>run.a)continue;
    if(!Number.isInteger(x)||x<0)return null;
    const f={half,side,inn:galInnLabel(half),runs:x,before:run[side],against:run[other]};
    run[side]+=x;
    if(x>0)frames.push(f);
    if(x>0&&run[side]>run[other]&&lastLead!==side){
      if(lastLead)swings.push(f);
      lastLead=side;
    }
  }
  if(run.h!==g.hs||run.a!==g.as)return null;
  const draw=g.hs===g.as, win=draw?null:g.hs>g.as?'h':'a', loss=draw?null:win==='h'?'a':'h';
  const walk=win==='h'&&n>=9&&h[n-1]>0&&g.hs-h[n-1]<=g.as;
  const tid=side=>side==='h'?g.home:g.away;
  const hits=side=>{
    const bat=g.box?.[side]?.bat, per=g.hits?.[side];
    if(Array.isArray(bat)&&bat.length&&bat.every(b=>Number.isInteger(b?.h)&&b.h>=0))return bat.reduce((v,b)=>v+b.h,0);
    if(Array.isArray(per)&&per.length===g.line[side].length&&per.every((h,i)=>Number.isInteger(h)&&h>=0||h==='X'&&g.line[side][i]==='X'))return per.reduce((v,h)=>v+(h==='X'?0:h),0);
    return null;
  };
  const big=frames.filter(f=>f.side===win).sort((x,y)=>y.runs-x.runs)[0];
  const peak=frames.filter(f=>f.side===loss).reduce((m,f)=>Math.max(m,f.before+f.runs-f.against),0);
  const box=win&&g.box?.[win], bat=box?.bat;
  const players=Array.isArray(bat)?bat.filter(b=>b?.n):[];
  const gw=g.pg?.gw, gwBat=Number.isInteger(gw?.[0])&&gw[0]>=0&&gw[0]<2*n&&gw[0]%2===(win==='h'?1:0)&&gw[1]!=null?players.find(b=>b.id===gw[1]):null;
  const walkBat=walk&&gw?.[0]===n*2-1?gwBat:null;
  const bestBat=[...players].sort((a,b)=>b.hr-a.hr||b.h-a.h)[0];
  const ace=box?.pit?.[0], lineup=box?.lineup;
  const every=Array.isArray(lineup)&&lineup.length===9&&new Set(lineup.map(b=>b?.id)).size===9&&lineup.every(b=>b?.id!=null&&players.some(p=>b.id===p.id&&p.h>0));
  const steals=players.reduce((s,b)=>s+(b.sb||0),0);
  const cycle=players.find(b=>b.hr>0&&b.d>0&&b.tr>0&&b.h>b.hr+b.d+b.tr);
  const complete=box?.pit?.length===1&&ace?.n&&ace.outs===3*n;
  const rbi=players.find(b=>b.rbi>=4&&b.rbi<=run[win]&&b.pa>0&&b.ab>=0);
  const runs=players.find(b=>b.rbi===run[win]&&b.rbi>=3);
  const four=players.find(b=>b.h>=4&&b.ab>=b.h);
  const homers=(Array.isArray(g.pg?.hr)?g.pg.hr:[]).filter(x=>Number.isInteger(x?.[0])&&x[0]>=0&&x[0]<2*n&&x[0]%2===(win==='h'?1:0)&&players.some(b=>b.id===x[1]&&b.hr>0));
  const slam=homers.find(x=>x[2]===4&&g.line[win][Math.floor(x[0]/2)]>=4);
  const pair=homers.find(x=>homers.filter(y=>x[0]===y[0]).length>=2);
  const reversal=swings.at(-1);
  return {n,draw,win,walk,peak,big,frames,swings,walkBat,gwBat,cycle,complete,steals,every,rbi,bestBat,ace,gw,reversal,runs,four,homers,slam,pair,players,
    w:win?tid(win):g.home,l:loss?tid(loss):g.away,hi:Math.max(g.hs,g.as),lo:Math.min(g.hs,g.as),
    wh:win?hits(win):null,lh:loss?hits(loss):null};
}

/* Headlines and conversations share the exact same scoring facts. Some boxes lack play
   descriptions. A walk-off is detectable from the lines even without an RBI or a hit. */
function galGameStory(g,tid=G.user){
  if(tid==null||(tid!==g?.home&&tid!==g?.away))return null;
  const f=galScoreFacts(g); if(!f)return null;
  const {n,draw,walk,peak,big,swings,walkBat,gwBat,cycle,complete,steals,every,rbi,bestBat,ace,gw,reversal,runs,four,homers,slam,pair,players,w,l,hi,lo,wh,lh}=f;
  const op=g.home===tid?g.away:g.home, won=!draw&&w===tid, result=draw?'무':won?'승':'패';
  const key=galGameKey(g), seed=[g.day,g.gid??g.dh??0,g.home,g.away].join(':'), r=galRng('column',seed);
  const W=tnick(w), L=tnick(l), sc=`${hi}:${lo}`, mine=won||draw?sc:`${lo}:${hi}`;
  const last=`${n}회말`, extra=n>9?`연장 ${n}회`:'', one=hi-lo===1;
  const half=big?.inn, name=walkBat?.n, pre=walk?`${g.hs-g.line.h[n-1]}:${g.as}`:'';
  const inning=walk?last:reversal?.inn;
  const choose=(...s)=>galPick(r,s);
  const winPitch=g.box?.[f.win]?.pit||[], min=Number.isInteger(g.min)&&g.min>0?g.min:null;
  const time=min?`${Math.floor(min/60)}시간${min%60?' '+min%60+'분':''}`:'';
  const late=gwBat&&galInnLabel(gw[0]);
  const count=big?.runs;
  const crowd=Number.isInteger(g.att)&&g.att>0?g.att.toLocaleString('ko-KR'):null;
  let type,title,lead,post,joke,answer,detail,angleLine,ref=null,hot=true;
  const badgeName=id=>players.find(b=>b.id===id)?.n;
  if(draw){
    type='draw';
    title=hi===0?`${n}이닝, 전광판엔 0만 남았다… ${W}·${L} 무승부`:
      choose(`${W}도 ${L}도 ${hi}점, ${n}회까지 못 가린 승부`,`승자 없는 ${hi+lo}득점… ${newsJo(W,'와')} ${L}, ${sc} 무승부`);
    lead=hi===0?`두 팀이 ${n*2}번 공격했지만 홈을 밟은 주자는 없었다.`:`${n}회가 끝났을 때 두 팀 모두 ${hi}점이었다.`;
    post=hi===0?'이 정도면 전광판 고장 아니냐':'오늘 점수 내기 했는데 밥값 누가 냄?';
    joke=hi===0?'0을 몇 개 그린 거임':'서로 상대방 거 사 주면 됨';
    answer=hi===0?`${n*2}개. 나 지금 세고 왔음`:'그거 그냥 각자 내는 거잖아';
  }else if(walk){
    const hr=name&&gw[2]==='HR', bb=name&&gw[2]==='BB', sf=name&&gw[2]==='SF';
    const hrPlay=hr&&homers.find(x=>x[0]===gw[0]&&x[1]===walkBat.id);
    const end=hr?'끝내기 홈런':bb?'끝내기 밀어내기 볼넷':sf?'끝내기 희생플라이':name&&['1B','2B','3B'].includes(gw[2])?'끝내기 안타':'끝내기';
    type=hr?'walkHR':bb?'walkBB':'walk'; ref=walkBat?.id??null;
    const actor=name?name+' ':W+' ', down=g.hs-g.line.h[n-1]<g.as;
    const flipped=down&&(!hr||hrPlay&&g.hs-hrPlay[2]<g.as);
    title=down?`${last} ${pre}에서 ${sc}… ${actor}${flipped?'역전 ':''}${end}`:
      choose(`${last}, ${actor}${end}… ${W} ${sc} 승`,`${last}까지 갔다… ${actor}${end}, ${sc} 승리`);
    lead=`${last} 시작 때 점수는 ${pre}. ${newsJo(W,'가')} ${g.line.h[n-1]}점을 내고 경기를 끝냈다.`;
    post=won?choose('주차장까지 함성 들리더라','막차 탄다고 먼저 나간 사람 있냐',`${last}에 현관문 열었던 사람 들어와`):choose('오늘의 교훈 끝날 때까지 새로고침 금지','마지막 알림만 안 왔으면 좋았을 텐데');
    joke=won?'나 지금 역에서 다시 들어가는 중':'나 경기 끝나기 전에 후기 다 써놨는데';
    answer=won?'다시 들어가도 경기 끝났어 ㅋㅋ':'임시저장 눌러놔 다음에 쓰자';
    if(!bb&&!sf&&!hr&&name){
      [post,joke,answer]=won?choose(
        [post,joke,answer],
        [`${name} 타석만 골라서 보는 중`,`${last} 말하는 거지?`,'응 그 앞은 볼 때마다 또 긴장됨'],
        [`${name} 덕에 오늘 집에 간다`,`${last} 뒤에도 야구 더 할 준비 하고 있었냐`,'이미 간식 하나 더 사서 뜯었는데'],
        [`${last}에 옆자리랑 처음 인사함`,'처음 본 사이 맞음?','눈 마주치자마자 양손 하이파이브']
      ):choose(
        [post,joke,answer],
        [`${name} 이름이 오늘 꿈에 나오겠네`,`${last} 장면 말이지`,'이왕이면 꿈에서는 내가 공 잡을래'],
        [`${L} 팬들 ${last} 끝나자마자 다 어디 갔냐`,'다들 여기로 왔겠지','접속자 수 보니까 그렇네']
      );
    }
    if(bb){
      post='걸어서 집에 간다는 게 이런 뜻이었냐';
      joke='타자도 걷고 3루 주자도 걷고';
      answer='관중도 이제 집에 걸어감 ㅋㅋ';
      detail=`${last} ${name} 볼넷으로 밀어내기`;
      angleLine='마지막 공은 배트에 닿지도 않았는데 경기 끝';
    }else if(sf){
      post=`${name} 뜬공 잡혔는데 왜 다들 일어나냐고 동생이 물어봄`;
      joke='홈 쪽 보라고 해 줘';
      answer='설명하는 동안 중계 끝났다';
      angleLine='공은 잡혔는데 경기는 끝나는 야구의 묘미';
    }else if(hr){
      post=won?`${name} 타구 아직도 날아가는 것 같다`:`${last}에 휴대폰 뒤집어 둔 사람`;
      joke=won?'밖에서 함성 듣고 다시 화면 켰는데 이미 홈이더라':'내 건 엎어 놨는데 시계가 알려줌';
      answer=won?'담장 넘어가는 순간부터 돌려 봐':'다음부턴 시계도 풀자';
      detail=`${name} ${last} ${end}`;
      angleLine=`${last} 시작할 때 ${pre}였는데 ${name} 홈런으로 경기 끝`;
    }
    const prev=name&&(G.games||[]).find(x=>x.day===g.day-1&&x.home===g.home&&x.pg?.gw?.[1]===walkBat.id);
    const pf=prev&&galScoreFacts(prev);
    if(pf?.walk&&pf.walkBat?.id===walkBat.id){
      type='again';
      const same=n===pf.n&&pf.gw[2]===gw[2];
      title=`어제도 오늘도 ${name}… 이틀 연속 ${same?last+' '+end:'끝내기'}`;
      lead=`전날 ${tnick(prev.away)}전(${prev.hs}:${prev.as})에 이어 이번엔 ${L}전. ${newsJo(name,'가')} 또 경기를 끝냈다.`;
      post='어제 기사 또 올라온 줄 알고 날짜 확인함';
      joke=`${name} 이름까지 똑같길래 뒤로 가기 눌렀다`;
      answer=`어제는 ${prev.hs}:${prev.as} 오늘은 ${sc} ㅋㅋ`;
      detail=`어제 ${pf.n}회말 오늘 ${last}. 둘 다 ${name}`;
      angleLine=same?`선수도 이닝도 같은 거 실화냐. ${end}까지 똑같네`:'끝내기 재방송을 다음 날 직접 해주네';
    }
  }else if(cycle){
    type='cycle'; ref=cycle.id;
    title=`안타의 네 가지 맛… ${W} ${cycle.n}, 사이클링 히트`;
    lead=`${newsJo(cycle.n,'가')} 한 경기에서 단타와 2루타, 3루타, 홈런을 모두 쳤다.`;
    post=`${cycle.n} 오늘 안타 메뉴판 다 시켰네`;
    joke='단품으로 네 개 맞죠?';
    answer='세트로 묶으면 사이클링임';
    detail=`${cycle.n} 단타 2루타 3루타 홈런 전부`;
    angleLine='기록지에 3루타 칸까지 찍힌 거 보고 소름';
  }else if(swings.length>=3){
    type='swings';
    title=`앞선 팀이 ${swings.length}번 바뀌었다… ${W}, ${inning} 마지막 뒤집기`;
    lead=`${newsJo(W,'가')} ${inning}에 다시 앞서며 ${swings.length}번째 역전을 완성했다.`;
    [post,joke,answer]=choose(
      [`역전 ${swings.length}번 센 사람 나밖에 없냐`,'세다가 놓쳐서 전광판 다시 봄',`마지막은 ${inning}이었음`],
      ['다들 오늘 몇 번 이기고 몇 번 졌냐','문자 중계 보던 친구가 나보고 한 경기 맞냐고 함','나도 중간에 어제 거 켜진 줄'],
      [`${L} ${W} 팬들 오늘 자리 바꿔 앉았냐`,'함성이 이쪽 갔다가 저쪽 갔다가','고개 돌리다가 목 아픔']);
  }else if(peak>=4||(reversal&&reversal.half>=14)){
    type='comeback';
    title=choose(`${peak}점 차 뒤집은 ${W}… ${inning} 역전으로 ${L}에 ${sc} 승`,`${inning}에 바뀐 승자, ${W} ${peak}점 차 역전승`);
    lead=`한때 ${peak}점 뒤졌던 ${newsJo(W,'가')} ${inning}에 앞선 뒤 리드를 지켰다.`;
    post=won?`아까 ${peak}점 차에 끈 사람들 일단 모여봐`:`${peak}점 앞설 때 쓴 글 지우고 옴`;
    joke=won?'나 불렀냐 하이라이트 어디부터 보냐':'이미 읽었는데 추천도 눌렀는데';
    answer=won?`${inning} 시작부터. 소리 켜고 봐`:'그 추천 취소 좀 ㅠㅠ';
    if(peak<4){
      [post,joke,answer]=won?choose(
        [post,joke,answer],
        [`${inning}에 단톡방 알림 왜 이렇게 많이 왔나 했더니`,`${W} 역전 소식을 제일 늦게 알았네`,'맨 위부터 읽다가 내가 먼저 소리 지름'],
        [`${inning}부터 야구 보기 시작한 사람 있냐`,'나 보자마자 뒤집길래 원래 이러는 줄','다음엔 처음부터 봐 줘라'],
        [`${L}전 예약 녹화 ${inning}부터 걸어 둔 나`,'그게 어떻게 딱 맞았냐','앞부분은 용량이 모자랐음']
      ):choose(
        [post,joke,answer],
        [`${inning}에 바뀐 거 점수판만이 아님`,'또 뭐가 바뀌었는데','우리 집 저녁 메뉴. 치킨에서 남은 반찬으로'],
        [`${inning} 전까지 쓴 직관 후기 어떻게 하냐`,`${L} 팬들 보는 데 올려`,'그냥 일기에 써 놓을래']
      );
    }
  }else if(n>9){
    type='extra';
    title=`9회로는 모자랐다… ${W}, ${extra} ${sc} 승리`;
    lead=`9회까지 동점이던 승부가 ${extra}에야 갈렸다.`;
    [post,joke,answer]=choose(
      [`오늘 ${n}회까지 다 본 사람 출석`,'분명 야구 시작할 때 밥 먹었는데 또 배고픔','연장 수당을 야식으로 받자'],
      [`${extra}에 옆자리 아저씨랑 말 놓음`,'야구 한 경기 보는 동안 그렇게 친해져?','9회까지 존댓말 썼으니까 참을 만큼 참았지'],
      [`부모님한테 9회 끝나면 집 간다고 했는데`,'9회 끝난 건 맞지','다음부턴 경기 끝나면이라고 해야겠음'],
      [`${n}회 보는 동안 배달 두 번 옴`,'두 번째 기사님도 같은 분이야?','어 아직도 야구 하냐고 하시더라']);
  }else if(wh===0||lh===0){
    type='hitless';
    const club=wh===0?W:L;
    title=wh===0?`안타 없이도 이겼다… ${W}, ${sc} 승`:`${W} 마운드, ${L}에 안타 한 개도 내주지 않았다`;
    lead=`${club} 타선은 이날 안타를 한 개도 기록하지 못했다.`;
    post=`${club} 안타 칸 0 맞음?`;
    joke='기록지 아직 업데이트 안 된 줄 알았음';
    answer='다시 들어가도 0이더라';
  }else if(complete){
    type='complete'; ref=ace.id;
    title=`불펜 문이 열리지 않았다… ${ace.n} ${n}이닝 ${lo?'완투':'완봉'}승`;
    lead=`${W} 선발 ${newsJo(ace.n,'가')} 아웃 카운트 ${ace.outs}개를 모두 잡았다.`;
    post='불펜 단체로 직관 간 거냐';
    joke='야구장에서 야구 보는 게 직업인 날';
    answer='오늘은 관전평 하나씩 올려 줘야 함';
    detail=`${ace.n} 혼자 ${n}이닝`;
    angleLine='투수 기록 보려는데 스크롤이 안 돼서 당황함. 한 줄이네';
  }else if(slam){
    type='slam'; ref=slam[1];
    const p=badgeName(ref), when=galInnLabel(slam[0]);
    title=`${when}, 한 번에 네 명이 홈으로… ${W} ${p} 만루 홈런`;
    lead=`${newsJo(p,'가')} ${when} 만루에서 담장을 넘겼다.`;
    post=`${p} 타석 전후로 야구장 넓이가 달라짐`;
    joke='베이스에 사람 꽉 찼다가 갑자기 텅 빔';
    answer='단체로 집에 가셨대';
    detail=`${when} ${p} 만루포`;
    angleLine=`${when} 점수판이 한 번에 4 올라가는 거 다시 보는 중`;
  }else if(bestBat?.hr>=2){
    type='multiHR'; ref=bestBat.id;
    const p=bestBat.n;
    const lastHr=homers.filter(x=>x[1]===bestBat.id).at(-1)?.[3];
    title=choose(`또 ${p}였다… 홈런 ${bestBat.hr}방으로 ${W} 승리`,
      Number.isInteger(lastHr)&&lastHr>=bestBat.hr?`하루에 ${bestBat.hr}방… ${W} ${p}, 시즌 ${lastHr}호까지`:`담장 밖으로 ${bestBat.hr}번, ${p}의 ${L}전은 특별했다`);
    lead=`${p}의 홈런 ${bestBat.hr}개가 ${W} 타선에 힘을 실었다.`;
    [post,joke,answer]=choose(
      [`${p} 홈런 영상 잘못 올라온 줄`,'같은 거 또 올린 줄 알고 뒤로 감',`${bestBat.hr}개 다 다른 거야 ㅋㅋ`],
      [`${newsJo(p,'는')} 오늘 대체 외야에 뭐 맡겨 놨냐`,'공 맡겨 놓으러 간 거지',`${bestBat.hr}개나?`],
      [`${p} 홈런 보고 물 뜨러 갔다 왔는데`,'또 홈런 치더라 그 말이지?','아니 컵을 안 가져와서 다시 감'],
      [`${p} 오늘 외야석에 단체 선물 돌리네`,`한 명당 하나씩 ${bestBat.hr}명 가능`,'나 내일은 외야로 옮길까 봐']);
  }else if(hi===1){
    type='oneRun';
    title=choose(`${half}의 한 점이 전부였다… ${W}, ${L}에 1:0 승리`,`딱 한 번 밟은 홈, ${W}에는 그걸로 충분했다`);
    lead=`이날 유일한 득점은 ${W}의 ${half}에 나왔다.`;
    post=`${half} 못 봤는데 오늘 득점 장면 어디감`;
    joke='하이라이트 10초 넘기기 눌렀다가 끝남';
    answer='다시 10초 뒤로 가면 됨 ㅋㅋ';
  }else if(ace?.n&&ace.r===0&&ace.outs>=21&&ace.so>=8){
    type='ace'; ref=ace.id;
    title=`${ace.n}, 삼진 ${ace.so}개에 무실점… ${W} 마운드의 주인공`;
    lead=`선발 ${newsJo(ace.n,'가')} 아웃 카운트 ${ace.outs}개를 책임지며 삼진 ${ace.so}개를 잡았다.`;
    post=`${ace.n} 삼진 나올 때마다 K 그린 사람`;
    joke='일단 내 종이는 모자랐음';
    answer='다음엔 뒷면도 써야겠네';
  }else if(pair){
    type='fireworks';
    const hrs=homers.filter(x=>x[0]===pair[0]), when=galInnLabel(pair[0]);
    const who=hrs.map(x=>badgeName(x[1])).join('·');
    title=`${when}에만 홈런 ${hrs.length}개… ${W} 타선에 외야석이 바빴다`;
    lead=`${who} 순으로 ${when}에 담장을 넘겼다.`;
    post=`${when}에 홈런 몇 개였냐 손가락 접다가 놓침`;
    joke=`${who} 순서로 ${hrs.length}개`;
    answer='한 경기 말고 한 이닝 물어본 건데';
    detail=`${when}에만 ${hrs.length}개 맞음 ㅋㅋ`;
    angleLine=choose('홈런 치면 일어나는 사람들 다시 앉을 틈은 있었냐',
      `${when}에만 ${hrs.length}번 일어났더니 앞사람이랑 눈 마주침`,`${who} 이 순서로 응원가 연달아 듣는 중`);
  }else if(every){
    type='every';
    title=`오늘은 빈칸이 없다… ${W} 선발 아홉 명 전원 안타`;
    lead=`${newsJo(W,'는')} 1번부터 9번까지 선발 타자가 한 명도 빠짐없이 안타를 쳤다.`;
    post=`${W} 오늘 선발 라인업 출석 체크함`;
    joke='결석 누구?';
    answer='없음. 안타 칸으로 출석 부름';
    detail=`${W} 선발 타자 9명 전원 안타`;
    angleLine='기록지 안타 칸 세로로 쭉 내려봤는데 0이 하나도 없네';
  }else if(runs||four){
    const b=runs||four; ref=b.id;
    type=runs?'allRbi':'four';
    title=runs?`${W}의 ${hi}점, 타점은 전부 ${b.n}의 몫`:`${b.n}, ${b.ab}타수 ${b.h}안타… ${W} ${sc} 승리`;
    lead=runs?`${newsJo(b.n,'가')} 팀의 모든 득점을 타점으로 올렸다.`:`${newsJo(b.n,'는')} 안타로만 ${b.h}번 출루했다.`;
    post=runs?`${b.n} 오늘 혼자 바쁜 이유.txt`:`${b.n} 오늘 타격 연습 언제 끝남`;
    joke=runs?'결재 서류가 한 사람한테만 몰림':'타격 연습이 아니라 본 경기임';
    answer=runs?'반려 하나도 없이 전부 승인 났다':'그러니까 ㅋㅋ';
    detail=runs?`팀 ${hi}점에 ${b.n} ${hi}타점`:`${b.n} ${b.ab}타수 ${b.h}안타`;
    angleLine=runs?'타점 칸 세로로 읽다가 한 줄에서 끝남':`${b.n} 타석은 매번 다른 각도로 다시 보는 맛이 있네`;
  }else if(steals>=3){
    type='steals';
    title=`베이스 사이가 바빴다… ${W}, 도루 ${steals}개로 흔든 승부`;
    lead=`${newsJo(W,'가')} 이날 성공한 도루는 ${steals}개였다.`;
    post=`오늘 ${W} 주자들 만보기 좀 보여 줘`;
    joke='베이스마다 교통카드 찍었으면 환승 됐을 텐데';
    answer='한 정거장씩 내리는 게 포인트임';
    detail=`${W} 도루만 ${steals}개`;
    angleLine='타자만 보고 있다가 주자가 왜 거기 있나 했네';
  }else if(wh!=null&&lh!=null&&lh>=wh+2){
    type='hits';
    title=`안타는 ${wh}:${lh}, 점수는 ${sc}… ${W}의 거꾸로 승부`;
    lead=`${newsJo(W,'는')} ${L}보다 안타를 ${lh-wh}개 덜 치고도 ${hi-lo}점 앞섰다.`;
    [post,joke,answer]=choose(
      ['나만 전광판 R이랑 H 반대로 읽었냐',`${wh}:${lh} 보고 반대쪽이 이긴 줄`,'나도 지금 점수 칸에 동그라미 쳐놓음'],
      [`${L} 안타 ${lh}개 보고 단톡방에 축하한다고 보냈는데`,'답장 왔냐','읽은 사람 수만 올라가고 있음'],
      [`야구 규칙 질문. ${lh}가 ${wh}보다 큰 거 맞지`,'오늘은 안타 말고 점수 내기였대',`아 그래서 ${sc}구나`],
      [`${W} 오늘 안타 ${wh}개로 잔돈까지 챙겨 갔네`,'가성비 야구','우리도 영수증 붙여서 분석하자'],
      [`${L} 안타 ${lh}개 맞냐 진짜`,`맞음. ${W}보다 ${lh-wh}개 더 쳤어`,`점수는 왜 ${lo}점에서 멈췄냐고 ㅠ`]);
  }else if(rbi){
    type='rbi';ref=rbi.id;
    title=`팀이 낸 ${hi}점 중 ${rbi.rbi}점 책임진 ${W} ${rbi.n}`;
    lead=`${newsJo(rbi.n,'는')} ${rbi.pa}번 타석에 서서 ${rbi.rbi}타점을 올렸다.`;
    post=`${rbi.n} 오늘 타점 칸에 타수 잘못 적은 거 아님?`;
    joke=`${rbi.ab}타수 ${rbi.rbi}타점 맞대`;
    answer='기록원님 의심해서 죄송합니다';
    detail=`${rbi.n} ${rbi.rbi}타점`;
    angleLine=`${hi}점 중에 ${rbi.rbi}점을 한 사람이 불러들였네`;
  }else if(big.runs>=5||big.runs===hi&&hi>=3){
    type='big';
    title=big.runs===hi?`${W}의 ${hi}점, 전부 ${half}에 나왔다`:`한 이닝에 ${big.runs}점… ${half} 몰아친 ${W}`;
    lead=`${newsJo(W,'는')} ${half}에만 ${big.runs}점을 냈다.`;
    post=`${half}에 매점 간 사람 손`;
    joke='줄 서서 함성만 듣고 왔는데';
    answer=`다음부터는 줄 서기 전에 문자 중계 켜라 ㅋㅋ`;
    if(count>=4)[post,joke,answer]=choose(
      [post,joke,answer],
      [`${half}에 야구장 도착한 후기`,`${W} ${count}점 다 봤냐`,'입장 줄에서 앞사람 휴대폰으로 다 봄'],
      [`${half}만 따로 떼서 저장할 사람`,'경기 전체 요약본인 줄 알았어','편집자가 이닝 자막을 안 바꾼 줄']);
  }else if(lo===0){
    type='shutout';
    title=choose(`${W}, ${L}에 홈 한 번 안 내줬다… ${sc} 무실점 승리`,`${L} 득점란엔 0만… ${W} ${sc} 승리`);
    lead=`${newsJo(L,'는')} ${n}회까지 한 점도 올리지 못했다.`;
    [post,joke,answer]=choose(
      [won?'오늘 점수판 한 줄 복붙한 줄':'홈 베이스 위치 공유 좀','점수판에 0만 쭉 있는 거 봐',won?'배경화면으로 쓴다':'내일은 1부터 적어보자'],
      [`${L} 득점 장면만 모아서 보내 달라는데`,'빈 파일로 보내','용량 0이라 전송이 안 된대'],
      [`${W} 투수들 오늘 약속 있었음?`,'무슨 약속',`${L}한테 한 점도 안 주기로`]);
    if(winPitch.length>=2)detail=`${W} 투수 ${winPitch.length}명이 무실점`;
  }else if(hi+lo>=17){
    type='slug';
    title=`두 팀 합쳐 ${hi+lo}득점… 마지막에 웃은 건 ${W}`;
    lead=`${newsJo(W,'와')} ${newsJo(L,'가')} 합계 ${hi+lo}점을 주고받았다.`;
    post='오늘 스코어 맞힌 사람 있냐';
    joke='합계도 못 맞힘';
    answer='그 정도면 종목부터 맞힌 걸로 치자';
  }else if(gwBat?.o===8&&['1B','2B','3B','HR'].includes(gw[2])){
    type='nine';ref=gwBat.id;
    title=`아홉 번째에 숨은 한 방… ${W} 9번 타자 ${gwBat.n}, ${late} 결승타`;
    lead=`9번 타순의 ${newsJo(gwBat.n,'가')} ${late}에 결승타를 쳤다.`;
    post='타순 끝났다고 잠깐 딴짓한 사람 누구냐';
    joke='나 1번 올 때 보려고 물 뜨러 감';
    answer=`다음엔 ${gwBat.n} 타석부터 봐`;
    detail=`${late} 9번 타자 ${gwBat.n} 결승타`;
    angleLine='9번 다음이 1번이라더니 오늘은 9번이 주인공이네';
  }else if(one){
    type='close'; hot=false;
    title=choose(`${W}, 한 점을 끝까지 지켰다… ${L}에 ${sc} 승`,`${hi+lo}점 주고받고 딱 한 점 차… ${W} 승리`);
    lead=`${newsJo(W,'와')} ${L}의 승부를 가른 건 단 한 점이었다.`;
    [post,joke,answer]=choose(
      ['오늘 야구 보면서 운동한 사람','가만히 앉아 있는데 시계가 운동 중이냐고 물어봄','운동 맞음 심장 단련'],
      [`${mine}에서 더는 안 움직이냐`,'경기 끝난 지가 언젠데','알아 그래도 다시 새로고침 중'],
      [`딱 한 점이라니 ${tnick(tid)} 팬들 손톱 무사함?`,'손톱은 괜찮고 리모컨 배터리 뚜껑이 안 닫힘','그건 또 뭘 한 거야 ㅋㅋ'],
      ['야구 볼 때 숨 쉬는 타이밍 좀 알려 줘','이닝 사이 광고 나올 때','그럼 지금부터 몰아서 쉬어야겠다']);
  }else{
    type='inning'; hot=false;
    title=count===1?`한 점씩 ${hi}번 쌓아 올린 ${W}, ${L}에 ${sc} 승리`:
      choose(`${W}, ${half} ${count}점… ${L}에 ${sc} 승`,`${half}에만 ${count}점, ${W}의 가장 뜨거운 이닝`,`${W} ${sc} 승리, 가장 바빴던 건 ${half} 전광판`);
    lead=count===1?`${newsJo(W,'는')} 점수를 낸 ${hi}개 이닝마다 한 점씩 보탰다.`:
      `${newsJo(W,'는')} ${half}에 이날 팀 한 이닝 최다인 ${count}점을 올렸다.`;
    const lines=[
      [`${half}에 나만 중계 늦게 왔냐`,`우리 집은 ${W} ${count}점 내는 동안 옆집에서 먼저 소리침`,'벽에서 먼저 속보 뜨는 집이네'],
      [`${half}에 중계 보면서 엄마한테 잔소리 들음`,'소리 너무 크게 지름?','아니 엄마 앞에서 화면 가렸음'],
      [`오늘 ${half} 요약 좀`,`${W} ${count}득점`,'고맙다 방금 밥 먹다가 놓쳤어'],
      [`${half}에 택배 온 사람 있음?`,'왜 하필 그 이닝에','우리 집은 초인종이 득점 알림임'],
      [`${tnick(op)}전 오늘 혼자 중계 본 후기`,'조용하니 좋았냐','내 목소리가 제일 큰 걸 알게 됨'],
      [`오늘 ${half} 하이라이트 어디 올라옴`,`${W} ${count}점 낸 거 벌써 찾는 중이냐`,'그동안 내가 머릿속으로 편집 중']
    ];
    if(late&&['1B','2B','3B','HR'].includes(gw[2]))lines.push(
      [`${gwBat.n} 언제 나왔냐 나 잠깐 졸았는데`,`${late}부터 돌려 봐. 결승타임`,'그것만 딱 놓치네'],
      [`오늘 결승타 ${gwBat.n} 맞냐`,`ㅇㅇ ${late}`,'그때부터 봤으면 됐네']);
    if(time)lines.push([`${time} 동안 오늘 한 일`,'야구 봄?','야구 보고 틈틈이 야구 얘기함']);
    if(crowd)lines.push([`오늘 관중 ${crowd}명 중에`,'응','내 옆자리 분 보시면 응원봉 두고 가셨어요']);
    if(wh!=null&&lh!=null)lines.push([`${W} 안타 ${wh}개 중에 내가 본 건`,'몇 갠데','하이라이트로 다 봤지']);
    if(homers.length){
      const hr=galPick(r,homers), player=badgeName(hr[1]);
      lines.push([`${player} 홈런 칠 때 화면 밖에서`,'뭐가 나왔는데','아빠가 조용히 엄지 하나 올리심']);
    }
    [post,joke,answer]=galPick(r,lines);
  }
  const note=draw?`${newsJo(W,'와')} ${L}, ${sc} 무승부.`:`${W} ${sc} ${L}.`;
  const other=tnick(op), side=won?'pos':draw?'mix':'neg';
  const focus=detail||(draw?`${n}회 다 보고 ${sc}`:walk?`${last} 시작할 땐 ${pre}`:
    type==='hits'?`안타 ${wh}:${lh}에 점수 ${sc}`:
    type==='multiHR'?`${W} ${bestBat.n} 혼자 홈런 ${bestBat.hr}개`:
    type==='ace'?`${ace.n} 삼진 ${ace.so}개`:
    type==='comeback'||type==='swings'?`${W} ${inning} 역전`:
    type==='extra'?`연장 ${n}회에 승부 났음`:
    type==='oneRun'?`${half} 딱 한 점`:`${W} ${half} ${count}점`);
  const editor=draw?['이걸 다 보고도 두 팀 승수가 그대로네',n>9?'오늘 제일 바빴던 건 이닝 칸 늘린 기록원일 듯':`양쪽 점수 똑같이 ${hi}에서 멈춘 거 보니 기분 묘하네`]:
    walk?[name?`${name} 마지막 타석 다시 보고 옴`:`${last}만 벌써 세 번 돌려봤다`,
      `${pre}에서 ${sc} 되는 사이에 방에서 소리 지른 사람 나뿐이냐`]:
    type==='hits'?[`${W} 승리라서 기록지 두 번 읽음`,`${L} 안타 ${lh}개 보고 문자로 결과 잘못 보낼 뻔`,`안타 ${lh-wh}개 더 쳐도 점수는 따로구나`]:
    type==='multiHR'?[`${bestBat.n} 오늘 홈런 모음이 한 경기짜리라니`,'외야에 앉았으면 고개 꽤 바빴겠다']:
    type==='oneRun'?[`${half} 그 한 점이 끝일 줄 누가 알았냐`,'1점이 이렇게 무거운 거였구나']:
    type==='ace'?[`${ace.n} 오늘 삼진만 모아도 영상 나오겠다`,'기록지에 K 쓸 때마다 괜히 신났음']:
    type==='comeback'||type==='swings'?[`${inning} 전까지만 본 친구가 아직도 결과를 못 믿음`,`${inning}부터 댓글 분위기가 양쪽 다 뒤집힘`]:
    type==='slug'?[`${hi+lo}점이면 내일 쓸 점수까지 나온 거 아님?`,'득점 장면만 모아도 꽤 길겠다']:
    type==='extra'?[`${n}회까지 야구 보느라 저녁 약속을 야식으로 바꿈`,'9회에 하이라이트 보러 들어왔다가 생중계 봄']:
    type==='shutout'||type==='hitless'?[`${W} 마운드 기록부터 다시 봐야겠다`,`오늘 ${sc} 적어 놓고 안타 칸 한 번 더 확인함`]:
    one?[`${sc}면 마지막까지 리모컨 내려놓을 수가 없지`,'한 점 차 경기 볼 때만 시계가 느려짐']:
    [`${half}부터 다시 보는 중. ${big.runs}점이 저렇게 나는구나`,`오늘 요약은 ${half} ${big.runs}점이면 되겠네`];
  const angle=angleLine||choose(...editor);
  const under=draw?choose('우리도 똑같음 ㅋㅋ','그래도 끝까지 본 사람끼리 출석하자'):
    won?choose(`${other} 팬인데 오늘은 여기까지만 읽을게요`,'우리 쪽 중계는 여기서 끄겠습니다','원정 와서 댓글까지 정독한 내가 제일 신기함'):
    choose(`${other} 팬인데 이 경기 녹화해 둔 나를 칭찬함`,'오늘 우리 집은 이거 재방송까지 봅니다','다시보기 조회수 한 번은 제 겁니다');
  const by=galGonik(tid,won?choose('opt','liv','old'):draw?'old':choose('pes','gmh','old'));
  // The gallery follows the original poster. Article readers discuss a second detail in the box.
  const sideNote=[`${newsJo(W,'와')} ${L} 합쳐서 ${hi+lo}점`];
  if(time)sideNote.push(`경기 시간 ${time}. 시계 보고 한 번 더 놀랐음`);
  if(crowd)sideNote.push(`오늘 직관한 ${crowd}명 후기 기다리는 중`);
  if(wh!=null&&lh!=null&&type!=='hits')sideNote.push(`오늘 안타는 ${W} ${wh}개 ${L} ${lh}개`);
  if(winPitch.length>1)sideNote.push(`${W} 오늘 투수 ${winPitch.length}명 썼더라`);
  if(bestBat?.hr>0&&type!=='multiHR')sideNote.push(`${bestBat.n} 홈런 장면 다시 보고 옴`);
  if(ace?.so>2&&type!=='ace')sideNote.push(`${ace.n} 삼진도 ${ace.so}개네`);
  const stat=galPick(r,sideNote);
  const banter=draw?[
    [`${sc}인데 이닝 수부터 눈에 들어오네`,'끝난 줄 모르고 다음 타자 기다린 사람 여기 있음'],
    ['내기한 친구랑 무승부면 어떻게 하는지 안 정했거든','다음 경기까지 이월 ㄱㄱ']
  ]:won?[
    [`${mine} 저장 완료. 월요일마다 꺼내 봐야지`,'아침 알람을 오늘 중계로 바꿔 봐'],
    [`오늘 ${tnick(tid)} 팬들은 제목만 봐도 웃을 듯`,'웃고 있는 거 어떻게 알았냐'],
    ['하이라이트 너무 많이 보면 닳냐','내가 먼저 닳을 듯'],
    [`${other}전 영상 올라오면 깨워 줘`,'그냥 자지 말고 같이 기다리자'],
    ['우리 아버지 기사 링크 벌써 세 번 보내심','나도 세 번 다 읽어 드림']
  ]:[
    [`${mine} 이 숫자 오늘만 벌써 몇 번째 보냐`,'일단 여기서 한 번 추가'],
    [`${tnick(tid)} 팬은 기사 제목만 보고 일단 나갑니다`,'나간다면서 댓글까지 달았네 ㅋㅋ'],
    ['결과 알고 봐도 여기까지 읽게 되네','나도. 심지어 중계도 끝까지 봤어'],
    ['오늘은 야구 기사 안 읽기로 했는데','일단 댓글로 한 명 더 적발'],
    [`${other}전 이야기 아닌 줄 알고 눌렀다`,'경기 기사에서 피하기엔 쉽지 않지']
  ];
  const [voice,reply]=galPick(r,banter);
  const across=draw?choose('이쪽도 약속한 듯 같은 표정임','두 팀 팬들 다 수고했다','우리도 딱 한 점만 더 외치다 끝남'):
    won?choose(`${other} 팬인데 오늘 잘 봤습니다. 다음엔 우리가 웃자`,'여기서 양쪽 팬 다 만나네. 다음 경기 때 봅시다','우리 팀 기사 보러 왔다가 이쪽 댓글까지 읽고 감'):
    choose(`${other} 팬 출석. 오늘 기사 스크랩해 둔다`,`${newsJo(W,'는')} 이런 날 영상 빨리 올려 줘야지`,'댓글 읽으면서 경기 한 번 더 보는 기분');
  const heat=draw?'mix':won?'neg':'pos';
  const chat=[
    ['one',joke,null,'fun'],['author',answer,0,side],
    ['ana',stat,null,'mix'],['away',under,2,'mix']
  ];
  if(hot||r()<.45)chat.push(['two',choose('ㅋㅋㅋㅋ','나도 봤다','나만 그런 게 아니네','여기 댓글이 더 웃기네'),0,'fun']);
  const cm=galDialog(seed+':post',tid,op,by,chat,hot);
  const shots=type==='multiHR'?homers.filter(x=>x[1]===bestBat.id&&g.line[f.win][Math.floor(x[0]/2)]>0):[];
  const where=[...new Set(shots.map(x=>galInnLabel(x[0])))];
  const recap=shots.length&&shots.length===bestBat.hr?`${bestBat.n} 홈런 찾는 사람은 ${where.join(', ')} 보면 됨`:focus;
  const talk=[['liv',angle,null,side],['ana',recap,0,'mix'],['one',voice,null,side],['old',reply,2,'fun']];
  if(hot||r()<.5)talk.push(['away',across,null,heat]);
  if(hot&&r()<.45)talk.push(['one',choose('여기서 또 만나네','내 얘기인 줄 ㅋㅋ','끝까지 본 사람들 많구나'),3,'fun']);
  const reactions=galDialog(seed+':news',tid,op,null,talk,hot);
  const id='recap:'+seed, bul=galBulId(g,tid);
  // Use the referenced scoring frames as bookmarks. Never point to yesterday's inning,
  // a skipped home half or an invented video time. Show each link only once per story.
  const linked=new Set();
  for(const c of reactions){
    const refs=c.t.match(/[0-9]+회[초말]/g);
    if(!refs)continue;
    const halves=f.frames.filter(x=>refs.includes(x.inn)&&!linked.has(x.half)&&
      (type!=='again'||x.half===n*2-1)).map(x=>x.half);
    if(halves.length){c.jump={bul,halves};for(const h of halves)linked.add(h);}
  }
  const kind=g.dh?`더블헤더 ${g.dh}차전`:g.kind&&/차전|개막전/.test(g.kind)?g.kind:'';
  const prefix=kind?`[${kind}] `:'';
  const article={src:'recap',id,d:g.day,k:'경기',c:'game',o:'경기포커스',tid,op,t:galClean(prefix+title),b:galClean(lead+' '+note),v:0,ref,scene:type,cm:reactions,postId:'fb:'+key,bul};
  const rewind=draw?`${n}회까지 쭉 봐야 내 기분을 알 수 있음`:
    walk?`${last} 시작부터. ${pre}에서 어떻게 되는지 봐`:
    reversal?`${inning} 시작 전에 일단 자리에 앉아`:`${half}부터 봐. ${W} ${count}점 나오는 이닝`;
  const quick=draw?['그래서 오늘 누가 제일 고생함?',time?`${time} 내내 안 일어나고 버틴 나`:'다음 이닝 기다리던 우리들']:
    type==='again'?['어제랑 같은 영상 아니었어?',`오늘 상대는 ${L}. 점수는 ${sc}였어`]:
    type==='walkBB'?['그럼 마지막 타구 어디 갔는데?','타구가 없지 ㅋㅋ 볼넷이잖아']:
    type==='hits'?[`안타 몇 개 차이냐`,`${newsJo(L,'가')} ${lh-wh}개 더 쳤는데 승자는 ${W}`]:
    type==='complete'?['불펜은 진짜 한 명도 안 나왔냐',`ㅇㅇ ${ace.n} 한 줄로 투수 기록 끝`]:
    type==='multiHR'?['그래서 오늘 홈런 몇 개 쳤냐',`${bestBat.n} 혼자 ${bestBat.hr}개. 같은 영상 아님`]:
    won?['지금 하이라이트 몇 바퀴째냐','이젠 해설보다 내가 한 박자 먼저 말함']:
      ['내일도 여기 올 거냐','안 온다고 쓰고 싶은데 이미 알림 켜 뒀다'];
  const replies=[['이 경기 어디부터 돌려 보면 됨?',rewind],quick];
  const thread={id:key,d:g.day,sgid:g.gid,cat:'경기',title:galClean(prefix+post),body:galClean(`${other}전 ${mine} ${result}. ${focus}.`),tid,op,w:by,ref,cm,hot,replies,articleId:id,bulId:bul,hm:21*60+Math.floor(r()*55)};
  return {article,thread};
}
function galGameEditions(before=Infinity){
  if(G.unemp||G.user==null)return [];
  return (G.games||[]).slice(0,6).filter(g=>g&&g.day<=G.day&&g.day<before&&!g.asg).map(g=>galGameStory(g)).filter(Boolean);
}
