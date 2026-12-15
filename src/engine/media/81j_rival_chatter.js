/* The matchups can be between any two clubs. Read only completed team logs, in
   order, stopping at this game (important for game one of a doubleheader). */
function galDerbyGame(game){
  const {home,row,idx,no}=game, [sign,h,s,,road,d,hh,ha]=row;
  const a=sign<0?road:home, b=sign<0?home:road, A=tnick(a), B=tnick(b);
  const history=galTl(home).slice(0,idx+1).filter(g=>g[4]===road&&g[5]<=d);
  const factor=a===home?1:-1, win=history.filter(g=>g[0]*factor>0).length;
  const loss=history.filter(g=>g[0]*factor<0).length, tie=history.length-win-loss;
  const head=`${win}승 ${loss}패${tie?' '+tie+'무':''}`, one=Math.abs(h-s)===1;
  const prev=history.at(-2), back=prev&&d-prev[5]<=1&&prev[0]*factor<0;
  const high=Math.max(h,s), low=Math.min(h,s), sc=`${high}:${low}`;
  const by=score=>score+(/[036]$/.test(score)?'으로':'로');
  let streak=0;
  for(let i=history.length-1;i>=0&&history[i][0]*factor>0;i--)streak++;
  const close=history.filter(g=>Math.abs(g[1]-g[2])===1);
  const edge=close.filter(g=>g[0]*factor>0).length;
  const totals=history.every(g=>Number.isInteger(g[1])&&Number.isInteger(g[2]));
  const forA=totals?history.reduce((n,g)=>n+g[factor>0?1:2],0):0;
  const forB=totals?history.reduce((n,g)=>n+g[factor>0?2:1],0):0;
  const count=history.length;
  // Team log fields 6 and 7 count home runs, never hits.
  const hr=factor===1?[hh,ha]:[ha,hh], more=hr[0]<hr[1]&&hr[0]<=high&&hr[1]<=low;
  const id=['match',d,home,road,no].join(':'), r=galRng('derby',id);
  const links=['series:'+Math.min(a,b)+':'+Math.max(a,b)+':'+G.year];
  const q={a,b,d,id}, j=newsJo;
  const twice=galTl(home).filter(x=>x[5]===d&&x[4]===road).length>1;
  const prefix=no>1||twice?`더블헤더 ${no}차전 `:'';
  let title,post,text,x,y,z,m,n,taunt,answer;
  if(!sign){
    const total=h+s;
    title=total?`${total}점 내고도 승자는 없었다… ${A}·${B} ${sc}`:`끝내 못 가린 한 점… ${A}·${B} ${sc}`;
    post=total?galPick(r,[
      `${B} 팬들아 이럴 거면 처음부터 무승부 할 걸`,
      `${A} ${B} 합쳐서 ${total}점이면 1승은 줘야 되는 거 아님?`,
      `${sc}인데 왜 ${A} 팬이랑 ${B} 팬이 둘 다 졌다고 하냐`
    ]):`${A} ${B} 타선 서로 먼저 한 점 내라고 미루다가 끝남`;
    text=total?`${total}점 구경했는데 승수는 그대로네. 올해 둘이 ${tie}번 비김.`:'우리 투수 잘했다고 하니까 상대가 자기네 타선 못 봤냐는데';
    [x,y,z]=total?['양보 좀 하지 그걸 또 따라오냐','어느 쪽이 양보해야 하는지 정하는 게 야구잖아','오늘 그걸 못 정했잖아']:
      ['니네 투수 얘기하는데 왜 우리 타자 기록이 자꾸 나옴','저쪽 갤 가 봐 우리 타자들로 똑같이 싸움','그럼 우리 둘 다 투수 칭찬만 하고 끝내자'];
    m='이러면 우리 두 팀 말고 다른 팀들이 제일 좋아하겠네';n='우리 투수 칭찬하려고 여기까지 왔는데 자꾸 순위표 보냄';
    taunt='그래서 어느 쪽이 더 억울함?';answer='지금까지 안 자고 이걸로 싸우고 있는 나';
  }else if(back){
    const when=prev[5]===d?'1차전':'어제', score=factor>0?prev[1]+':'+prev[2]:prev[2]+':'+prev[1];
    const then=when==='어제'?'어제':when+'에';
    title=galPick(r,[
      `${when==='어제'?'어제는':'1차전은'} ${B}, 이번엔 ${A}… ${by(sc)} 설욕`,
      `${A}, ${when} 패배 설욕… ${B}에 ${sc} 승리로 맞대결 ${head}`,
      `${when==='어제'?'어제와':'1차전과'} 달랐던 승자… ${A}, ${B}에 ${sc} 승리`
    ]);
    post=galPick(r,[
      `${then} ${A} 무섭지도 않다던 ${B} 팬 있지`,
      `${when} 댓글 들고 옴. ${A} ${sc} 승 보니까 말이 좀 달라지네`,
      `${B} 팬들아 ${score}하고 오늘 ${sc} 합산하자는 글 누구냐`,
      `${A} ${B} 이틀도 안 돼서 입장 바뀐 사람들 명단`,
      `${when} ${by(score)} 끝났을 때 축하해 줬잖아. ${B} 팬들 안 옴?`
    ]);
    text=`${A} 기준 ${when} ${score}, 이번엔 ${sc} 승. 약속대로 다시 옴.`;
    [x,y,z]=galPick(r,[
      ['나 맞음. 근데 왜 한 경기만 가져옴?',`${when} 한 경기로 결론 낸 쪽이 누군데`,'그때는 표본 충분했음. 지금 부족해짐'],
      ['일단 둘이 1승씩 한 거지','지난번엔 기세가 중요하다며','지금은 합계가 중요함'],
      [`${when} 글까지 캡처 참 부지런히 한다`,'다음엔 네 차례니까 잘 찍어 놔','이미 찍어 놨지. 제목 고치지 마라'],
      [`${when} ${B} 이긴 글에는 아무 말 없더니`,'그땐 댓글로 달지 말고 새 글로 쓰라며','그걸 왜 하루도 안 기다리냐'],
      [`나 ${when} ${A} 칭찬한 댓글은 왜 잘랐어`,'뭐라고 썼는데?','일정 참 잘 짰다고. 헤어지기 전에 한 번 더 보자고'],
      [`근데 ${when} 점수도 제목에 넣어야 정직한 거 아님?`,'본문에 아예 같이 적어 놨는데','우리 이긴 건 꼭 눌러야 보이는구나'],
      [`${when} 한 경기로는 판단하면 안 된다던 분 맞죠?`,'그래서 오늘 경기까지 소중하게 두 개 가져왔음','주장이 날마다 강해졌다 약해졌다 하네'],
      [`그래도 ${when} ${score} 그 경기 재밌었지?`,`나는 오늘 ${sc} 쪽이 더 좋았는데`,'각자 한 편씩만 소장하자']
    ]);
    m=`올해 둘이 붙으면 ${A} 기준 ${head}. 달력부터 맞추자`;n='진 쪽만 오늘부터 전체 전적 보는 거 너무 티 나는 거 아님?';
    taunt='앞에 경기 댓글 어디 감?';answer='못 찾을까 봐 내가 날짜까지 써 놓음';
  }else if(more&&hr.every(n=>Number.isInteger(n)&&n>=0)){
    title=hr[0]===0?`홈런 ${hr[1]}방 친 ${B}, 담장을 못 넘긴 ${A}에 ${low}:${high} 패`:
      `홈런 수는 ${hr[1]}:${hr[0]}, 승부는 반대로… ${A} ${sc} 승`;
    post=galPick(r,[`${B} 팬들아 홈런 ${hr[1]}개로 이기려면 경기 전에 말했어야지`,
      `${B} 홈런 영상만 보고 ${sc} 나올 줄 알았던 사람?`,`홈런 ${hr[0]}:${hr[1]}인데 ${j(A,'가')} 이김 ㅋㅋ`,
      `${A} 팬인데 ${B} 홈런 알림만 ${hr[1]}번 받고 이겨 봄`,
      `${B} 팬들 산책 갔다 와라. 점수는 ${A} ${sc} 그대로임`]);
    text=`홈런 ${hr.join(':')}, 점수 ${sc}. 담장 넘기는 건 우리가 졌다.`;
    [x,y,z]=galPick(r,[
      [`${hr[1]}개씩 맞고 다음에도 이길 수 있을 거 같냐`,'다음 경긴 다음에 하고 오늘 승리부터 적어 줘','오늘 홈런 모음만 올려도 됨?'],
      ['중계 안 보고 홈런 알림만 기다리다 기분 좋았는데','최종 점수 알림은 꺼 놨냐','그걸 켜 놨으면 여기 왔겠냐'],
      [`그래도 ${B} 타구 넘어갈 때 함성 들었지`,'경기 끝나고 우리 쪽 함성이 더 크던데','이제 소음 측정까지 해 와야 됨?'],
      [`홈런 ${hr[1]}개는 기분 좋았어. 그 부분까지는 나도 웃었음`,'그때마다 필승조 찾던 내 글은 좀 잊어 줘','이미 다 읽어서 못 잊지'],
      [`오늘 ${B} 홈런 때문에 직관 값은 했다`,'나도 결과 보고 기분 좋아서 다시 봄','그 영상만큼은 우리끼리 좀 보자'],
      [`너희는 ${high}점만 자꾸 보여 주고 우리는 담장 넘어간 것만 보네`,'우리 서로 영상 추천 목록 교환해 볼까','결과 뻔해 보여서 사양하겠음']
    ]);
    m='홈런 칠 때 앞에 누가 있냐도 중요하잖아';n='그 얘기 하면서 우리 타순 또 바꾸자는 사람 방금 다섯 명 나옴';
    taunt='홈런 모음만 봤는데 누가 이겼냐';answer=`${A} ${sc} 승. 영상 맨 마지막에 전광판 봐`;
  }else if(win===1&&loss>=2){
    title=`${B}에 ${loss}번 지고서야 뚫었다… ${A}, ${by(sc)} 상대 시즌 첫 승`;
    post=`${B} 팬들아 올해 우리한테 몇 승째였는지 말고 오늘 점수`;
    text=`${sc}. 올해 처음으로 너희 경기 다시 보기 누름. ${loss}번 진 건 나도 안다.`;
    [x,y,z]=galPick(r,[
      ['이긴 영상 하나는 안 헷갈리겠네','그래서 즐겨찾기 맨 위에 뒀음','우린 원래 위에 있던 게 밀리지도 않았어'],
      ['설마 오늘 영상을 끝까지 돌려 보려고?','지금 선수 소개부터 한 명씩 다시 보는 중','그러다 내일 경기 시작하면 어쩌려고']
    ]);
    m=`${count}번 만에 이겼으니 하루는 마음껏 좋아하게 좀 둬라`;n='그러려고 왔는데 우리 글까지 가져와서 놀리잖아';
    taunt='다음에 지면 다시 보기 어디 감?';answer='시즌 끝날 때까지 오늘 거 볼 건데';
  }else if(streak>=3){
    title=`${A}, ${B}만 만나면 웃는다… ${by(sc)} 맞대결 ${streak}연승`;
    post=galPick(r,[
      `${B} 팬들아 ${streak}번 연속 다음엔 이긴다고 했잖아. 어느 다음?`,
      `${A}랑 ${B} 경기 글 하나로 ${streak}번 돌려 써도 됨`,
      `${B} 갤에서 오늘 ${A} 이름 검색하면 ${streak}연승 얘기만 나옴`,
      `${A} ${sc} 승 소식에 ${B} 팬들 또 다음 선발 표 꺼냈네`,
      `${B} 상대로 ${streak}연승. 이쯤 되면 내가 먼저 무서운데`
    ]);
    text=`오늘은 ${sc}. 시즌 전체로는 ${A} 기준 ${head}. 너희 팬들 또 다음 경기 선발 얘기하고 있네.`;
    [x,y,z]=galPick(r,[
      ['계속 이길 수는 없지. 이제 질 때 됐어','그거 두 경기 전에도 들었는데','맞히는 날까지 쓸 거임'],
      [`다음에 ${A} 만나면 진짜 다르다`,'그럼 일단 오늘 글은 저장할게','계속 저장해서 이제 용량 부족할걸'],
      [`니네 구장만 가면 왜 이럴까 얘기하다가 기록 보고 옴`,'다른 구장도 같이 보고 왔겠네','구장 얘기는 이제 그만하기로 했음'],
      [`연승도 끝날 때가 됐음. ${streak}연승이면 충분히 많이 줬다`,'주는 게 아니라 우리가 따 온 거거든','매번 같은 곳에서 받아 가길래'],
      [`오늘도 ${sc}까지 다 보고 온 내가 제일 대단함`,'나도 원래 너희 경기 볼 때가 제일 떨려','그런 댓글이 제일 약 오름'],
      [`너희 갤은 ${streak}연승 축하 글보다 우리 선발 얘기가 많더라`,'내일도 축하받고 싶어서','그런 노력까지는 안 해 줘도 되는데'],
      [`${A} 원래 이렇게 잘하는 팀이냐`,'너희 만나는 날만 찾아와서 그래','우리가 안 보는 날 좀 잘해 봐']
    ]);
    m=`요즘 ${j(B,'는')} 일정표에서 ${A} 글자부터 찾을 듯`;n='검색했더니 우리보다 너희 쪽에서 먼저 날짜 올렸는데';
    taunt='다음 경기도 미리 축하해 둬?';answer='그건 하지 마라. 질까 봐 갑자기 걱정됨';
  }else if((forA-forB)*(win-loss)<0){
    const lead=forA>forB?a:b, behind=lead===a?b:a;
    title=`${A}·${B} 맞대결, 점수 합계는 ${forA}:${forB}… 승수는 ${tnick(behind)} 우위`;
    post=`${A} ${B} 점수 다 더하자는 사람들 일단 더해 봄`;
    text=`오늘 ${sc}. 지금까지 ${A} ${forA}점, ${B} ${forB}점. 근데 ${A} 기준 ${head}. 둘 중 어떤 표를 올려 드릴까?`;
    x=forB>forA?'이렇게 보니까 이기는 게 이상한 일이 아니지?':'몰아서 낸 게 벼슬이냐';
    y=forB>forA?'더 많이 냈는데 왜 승리가 더 적은 건데':'우리 타자들도 니네 투수들도 기복이 없어야 계산이 편한데';
    z=forB>forA?'그래서 오늘부터 합쳐서 보자고 하는 거야':'그래서 오늘도 전적 얘기만 하자니까';
    m=`득점은 ${tnick(lead)}, 승수는 ${tnick(behind)}. 각자 앞에 나온 것만 캡처 중`;n='한 줄로 써 놔도 양 끝을 잘라서 가져가더라';
    taunt='득실이랑 승수 둘 다 올리면 안 돼?';answer='그럼 두 팀 팬들이 번갈아 가면서 표 내려 달라고 함';
  }else if(!low){
    title=`${A}, ${B} 타선 묶고 ${sc} 영봉승… 맞대결 ${head}`;
    post=galPick(r,[
      `${B} 팬들 오늘 ${A} 투수 칭찬하는 글마다 왜 달려옴`,
      `${A} 팬인데 ${by(sc)} 이겨도 우리 투수 잘한 게 아님?`,
      `${B} 오늘 0점인 거 누구 덕인지 양쪽 갤 들어가 봄`
    ]);
    text=`${sc}. 우리는 투수가 잘 던진 거고 너희는 타자가 못 친 거라고 하는 중.`;
    [x,y,z]=galPick(r,[
      ['상대 타선이 우리였잖아','그럼 다른 구단도 너희한테 다 무실점함?','그건 지금 안 찾아봐도 돼'],
      ['너희 투수 기록 올리기 전에 우리 타순부터 보셈','경기 다 봤다니까','그래도 그거 보고 우리 편 좀 들어 줘']
    ]);
    m=`${A} 투수 칭찬하려고 들어왔는데 왜 ${B} 타순표만 계속 올라옴?`;n='그거 올리던 사람들 지금 여기서도 타순 바꾸는 중임';
    taunt='투수 잘 던졌다는 말만 좀 해 주라';answer='너희 타자도 잘 쳤다고 내가 먼저 할게';
  }else if(loss>win){
    title=`${B}에 한 방 돌려준 ${A}… ${sc} 승리에도 상대 전적 ${head}`;
    post=galPick(r,[
      `${j(B,'는')} 오늘 ${by(sc)} 지니까 바로 상대 전적표 들고 오네`,
      `${A} ${head} 나도 앎. 방금 ${B} 이긴 건 맞잖아`,
      `${B} 팬들아 ${sc}는 왜 빼고 표 가져옴?`,
      `${A} ${B} 상대로 ${win}승 한 날 꼭 ${loss}패도 같이 말해야 되냐`
    ]);
    text=`${A} ${sc} 승. 오늘 날짜 써 있는 전광판으로 얘기하자.`;
    [x,y,z]=galPick(r,[
      [`${head}면 누가 누구 걱정을 하냐`,'또 가져왔네. 지는 날엔 미리 인쇄해 두고 다님?','자료 요청 자주 하길래 즐겨찾기 해 놓음'],
      ['그동안 이긴 날이 더 많은데 오늘만 보자고?','그날은 니가 글을 쓰고 오늘은 내가 쓰는 거임','그럼 댓글은 오늘도 내 마음대로 달게'],
      [`올해 ${loss}번이나 이겨 놓으니까 오늘은 마음이 좀 편하네`,'편한 사람이 왜 댓글은 제일 먼저 쓰는 거야','나라도 안 오면 또 왜 안 오냐고 글 쓰잖아']
    ]);
    m='이긴 날에도 상대 팀 기록 찾아보는 사이가 진짜 라이벌이지';n='전적표랑 오늘 점수 둘 다 올려라. 왜 하나씩 가리는데';
    taunt='상대 전적 지운 거 실수지?';answer='오늘 점수 크게 넣다 보니까 공간이 부족했음';
  }else if(one){
    title=close.length>=3?`또 한 점 차… ${A}·${B}의 ${close.length}번째 접전, ${by(sc)} ${A} 승`:
      `한 점이 가른 ${A}·${B}… ${by(sc)} 웃은 ${A}, 상대 전적 ${head}`;
    post=galPick(r,[
      `${B} 팬들한테 ${by(sc)} 이겨도 똑같이 1승이라고 전해 줘라`,
      `${A} ${sc} 승. 쉽게 이겼다고 쓰고 싶은데 손이 아직 떨림`,
      `${A} ${B} 한 점 차만 ${close.length}경기. 나만 소리 끄고 봄?`,
      `${A} 팬 중에 ${sc} 보고도 여유 있었다는 사람 나와 봐`,
      `${B} 팬들아 한 점 차 사실상 동급이라는 글 누가 썼냐`
    ]);
    text=`${A} ${sc} ${B}. 여유롭게 이겼다. 중간에 소리만 좀 끄고 봄.`;
    [x,y,z]=galPick(r,[
      ['편하게 이긴 사람 치고 경기 끝나자마자 글 너무 빨리 씀','예약 글임','그럼 졌을 때 올리려고 쓴 것도 보여 줘'],
      ['편했으면 왜 볼 하나마다 글이 올라오냐','조용하면 너희 심심할까 봐','다음엔 제발 심심하게 해 줘'],
      ['한 점이면 사실상 동급이지','그럼 동급 1승 적립하고 감','이 말 기억해 놓는다 진짜']
    ]);
    m=close.length>1?`한 점 차 승부만 ${A} ${edge}승 ${close.length-edge}패. 둘이 제일 끝나기 힘들어`:
      `한 점 차든 열 점 차든 ${A} 쪽에 1승 쌓임`;
    n='한 점 차로 진 사람 앞에서 그렇게 즐겁냐고';
    taunt='졌을 때 올릴 글도 준비했냐';answer='임시 저장함에 감독님 앞으로 편지 하나 있음';
  }else{
    title=`${A}, ${B}에 ${sc} 승리… 올 시즌 맞대결 ${head}`;
    post=galPick(r,[
      `${B} 팬들 어디 갔냐 아까 ${A} 갤에 다 있었는데`,
      `${A} ${by(sc)} 이기니까 조용한 사람들 명단 정리 중`,
      `${B} 팬인데 와 봤다는 글 오늘은 왜 안 옴? ${sc} 봄?`,
      `${A} ${B} ${count}번째 경기 만에 내가 먼저 불러 봄`,
      `${A} ${sc} 이겼는데 ${B} 쪽이 글이 더 빨리 올라오네`,
      `${B} 팬들 ${A} 상대로 ${win}패 한 소감 안 남김?`
    ]);
    text=`${sc}. 축하받으려고 댓글 열어 뒀는데 다 자기 팀 갤에서만 놀고 있음.`;
    [x,y,z]=galPick(r,[
      ['왔어. 꼭 이긴 날만 부르더라?','지는 날은 알아서 오잖아','그건 그렇긴 함'],
      ['이기자마자 우리 갤 검색부터 한 거냐','너도 지자마자 여기 왔잖아','검색 기록은 서로 공개하지 말자'],
      ['방금까지 우리 갤에서 착한 척 위로하던 닉이네','너도 거기선 수고했다며','그건 거기 예의고 여긴 원정임']
    ]);
    m=`상대 전적 ${A} 기준 ${head}. ${count===1?'첫날부터 서로 닉네임 외우고 있네':'이제 누가 먼저 찾아오는지까지 기록하냐'}`;
    n='야구 끝나면 이거 보려고 남아 있는 사람도 있다';
    taunt='다음에 지면 글 닫을 거지?';answer='그땐 원정 가서 거기 글 읽을 거임';
  }
  const foot=`${A} 기준 시즌 맞대결 ${head}.`;
  const last=galPick(r,[
    '둘 다 다음 경기 끝나고 여기서 보자','다음에는 안 찾아가도 먼저 오겠네',
    '이러려고 날짜 맞춰서 글에 팀 이름 둘 다 적어 놨음','다음에 져도 여기 올게. 못 찾으면 글 올려 줘',
    `${B} 팬들 오늘도 약속 잘 지켰다. 다음번엔 내가 감`
  ]);
  const chat=[['away',x],['author',y,0],['away',z,1],['ana',m],['front',n,3],['author',last,4]];
  return galDeskEdition(q,'match',{hm:21*60+30+no,links,c:'game',k:'경기',o:'라이벌 노트',writer:'liv',head:'잡담',
    title:prefix+title,body:`${tnick(home)} ${h}:${s} ${tnick(road)}. ${sign?A+' 승리':'무승부'}. ${foot}`,
    post:prefix+post,text,chat,
    news:[['ana',m],['front',n,0],['away',x],['liv',y,2],['away',z,3]],
    replies:[[taunt,answer,'이 답변도 저장해 둔다'],['다음 맞대결에 여기서 또 보자','그날 이기는 쪽이 먼저 글 쓰기다','약속했다. 닉 바꾸지 마라']]});
}

function galWinterDebate(){
  const teams=G.teams.filter(t=>t.id!==G.user);
  if(teams.length<2)return null;
  const year=period()==='off'?G.year+1:G.year, week=Math.floor(G.day/7);
  const r=galRng('winter',year,week), a=galPick(r,teams).id;
  const rest=teams.filter(t=>t.id!==a), b=galPick(r,rest).id;
  const A=tnick(a), B=tnick(b), ar=galPred(a,'opt',year), br=galPred(b,'opt',year);
  const same=ar===br;
  const q={a,b,d:Math.max(week*7,period()==='off'?G.cal.end+1:dnum(G.year,1,1)),id:'forecast:'+week+':'+year};
  const phrase='순위표로 장외 신경전';
  const [post,x,y,z]=galPick(r,[
    [`${B} 팬들 왜 우리 예상 순위 글에만 출석함?`,'그 표에 우리 순위도 있잖아','니네 표엔 우리 아예 없더라?','상위권만 올렸음'],
    [`${A} 순위 예상 좀 고쳤다고 ${B} 갤에 박제됐네`,'한 팀 올리려면 한 팀은 내려야 되는데 왜 매번 우리를 내림','가장 신경 쓰이는 팀이라서 그랬다','칭찬인 거 같기도 하고 일단 캡처는 해 둘게'],
    [`${B} 팬들아 순위 예상 글 쓰는 거 봤는데`,'아직 한 경기 안 했는데 벌써 무서움?','우리 전력 분석이 우리 갤보다 길더라고','잠깐 보다 보니까 너희 2군 명단까지 외워 버림']
  ]);
  const v=`${A} ${ar}위, ${B} ${br}위. 각자 자기 팀 낙관론자 한 명씩 고른 결과임`;
  const u=same?'같은 자리에 두 구단 넣은 표 가져오지 마 ㅋㅋ':'저 두 사람이면 순위표 위쪽에 자리 더 만들어야 됨';
  return galDeskEdition(q,'winter',{hm:19*60,c:'club',k:'전망',o:'라이벌 노트',writer:'opt',head:'분석',
    title:`[팬 전망] ${A}·${B}, ${year}시즌 앞두고 ${phrase}`,
    body:`각 구단 갤러리의 예상 순위를 들여다봤다. ${A} 팬은 자팀 ${ar}위, ${B} 팬은 자팀 ${br}위를 점쳤다.`,
    post,text:v,chat:[['away',x],['author',y,0],['away',z,1],['ana',v],['front',u,3]],
    news:[['away',u],['ana','각자 다른 사람이 쓴 거니까 자기 팀만 올리지',0],
      ['front','원정 와서 상대 팀 순위 수정하라고 하는 사람도 있음'],['opt','그게 나임. 수정할 때까지 있을 거임',2]],
    replies:[['시즌 끝나고 이 글 다시 보자','그때는 시즌 중 변수가 많았다고 할 예정임','벌써 변명 준비하냐 ㅋㅋ'],['서로 왜 이렇게 의식하냐','다른 구단 글은 잘 안 보는데 저기는 봄','여기 알림 켜 둔 입장에서 인정함']]});
}
function galDerbyEditions(before=Infinity){
  const day=Math.min(G.day,before-1), high=new Map(), out=[];
  for(const t of G.teams){
    const home=t.id, L=galTl(home), counts=new Map();
    for(let idx=Math.max(0,L.length-14);idx<L.length;idx++){
      const row=L[idx], [sign,h,s,isHome,road,d]=row;
      if(!isHome||home===road||!G.teams[road]||!Number.isInteger(d)||d>day||d<G.day-5||
        ![h,s].every(n=>Number.isInteger(n)&&n>=0)||Math.sign(h-s)!==sign)continue;
      const no=(counts.get(d)||0)+1;
      counts.set(d,no);
      const mine=home===G.user||road===G.user;
      const slot=mine?'ours:'+d:d;
      const weight=(Math.abs(h-s)===1?5:!sign?4:Math.min(3,Math.abs(h-s)/4))+
        (row[6]>row[7]&&sign<0||row[7]>row[6]&&sign>0?4:0)+galRng('derby choice',d,home,road,no)();
      if(!high.has(slot)||weight>high.get(slot).weight)
        high.set(slot,{home,row,d,idx,no,weight});
    }
  }
  for(const g of high.values())out.push(galDerbyGame(g));
  if(before===Infinity&&['off','pre'].includes(period())){
    const winter=galWinterDebate();if(winter)out.push(winter);
  }
  return out;
}

/* Key on the dated public records, not the number of records: the league ledger
   and the daily leads both roll over. One cache serves all boards and news views. */
let _galDeskMemo=null;
function galDeskFeed(before=Infinity){
  if(WORLD_BUILD>0||!G?.cal||!G.teams?.length)return [];
  const key=JSON.stringify([G.year,G.day,G.user,period(),before,galDeskLog(),galTips(before),
    G.teams.map(t=>[tnick(t),galTl(t.id).slice(-14)]),
    (G.games||[]).slice(0,14).map(g=>g&&[g.gid,g.day,g.home,g.away,g.hs,g.as,!!g.box]),
    (G.trades||[]).slice(-32).map(t=>t&&[t.d,t.me,t.with,t.gi,t.go,t.get,t.give,t.pk,t.cash,t.tri,t.snt]),
    (G.lgTrades||[]).slice(0,32).map(t=>t&&[t.d,t.a,t.b,t.ag,t.bg,t.an,t.bn,t.cash,t.snt]),
    (G.fa?.results||[]).map(s=>s&&[s.id,s.from,s.to,s.day,s.years])]);
  if(_galDeskMemo?.g===G&&_galDeskMemo.key===key)return _galDeskMemo.list;
  const market=galMarketEditions(before), reunions=market.filter(x=>x.article.desk==='reunion');
  const derby=galDerbyEditions(before).filter(({article:n})=>n.desk!=='match'||!reunions.some(({article:m})=>
    m.d===n.d&&m.clubs.includes(n.tid)&&m.clubs.includes(n.op)));
  const list=[...galTipEditions(before),...market,...derby].sort((x,y)=>
    y.article.d-x.article.d||y.thread.hm-x.thread.hm);
  const groups=new Map();
  for(const {thread} of list){
    for(const k of thread.links){
      if(!groups.has(k))groups.set(k,[]);
      groups.get(k).push(thread);
    }
  }
  for(const {thread,article} of list){
    const others=[...new Set(thread.links.flatMap(k=>groups.get(k)))].filter(p=>p!==thread);
    const earlier=thread.tip?.previous&&groups.get('tip:'+thread.tip.previous)?.find(t=>
      t.tip?.n===thread.tip.previous&&['hit','debunk','hold'].includes(t.desk));
    if(earlier&&!others.includes(earlier))others.push(earlier);
    const links=others.map(p=>({id:p.id,articleId:p.articleId,d:p.d,tag:p.desk,
      label:p===earlier?'이 선수의 지난 썰':GAL_DESK_STAGES[p.desk],title:p.title}));
    thread.related=links; article.related=links;
  }
  _galDeskMemo={g:G,key,list};
  return list;
}
