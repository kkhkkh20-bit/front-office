/* A single edition supplies the two different conversations on the article and its
   discussion thread. Fans keep their handles and affiliations across follow-ups. */
const GAL_DESK_STAGES={
  blind:'초성 썰',decode:'실명 공개',hit:'썰 적중',debunk:'썰 검증',hold:'미확인',squabble:'갤 논쟁',
  ask:'관심설',sale:'이적설',incoming:'영입설',listed:'매물 소문',fa:'FA 소문',voice:'선수 인터뷰',
  counter:'역제안',pass:'협상 난항',drop:'협상 중단',quiet:'후속 취재',other:'행선지 변경',
  trade:'거래 성사',reunion:'거래 후 첫 대결',sign:'FA 결정',match:'맞대결',winter:'시즌 전망'
};
function galDeskEdition(q,tag,opt){
  const a=opt.blind?null:q.a, b=opt.blind?null:q.b, pid=opt.blind?null:q.pid, d=opt.d??q.d, key=q.id+':'+tag+(opt.suffix||''), id='desk:'+key;
  const clubs=[...new Set([a,b,...(opt.clubs||[])].filter(t=>G.teams[t]))];
  const links=opt.links||[q.id], label=GAL_DESK_STAGES[tag];
  const debate=opt.debate||(tag==='trade'||tag==='sign'?'거래 평가':tag==='match'||tag==='winter'?'구단 대결':'이적설');
  // Keep the prefix in a handle and the club label that appeared at publication.
  const club=tid=>tid==null?'':(tid===a?q.an:tid===b?q.bn:q.cn)||tnick(tid);
  const fan=(tid,k)=>galGonik(tid,k,club(tid));
  const w=opt.author||fan(a,opt.writer||'gmh');
  const cast={away:fan(b,'liv'),front:fan(b,'gmh'),visitor:fan(clubs[2]??b,'old'),...opt.cast};
  const talk=(lines,by)=>galDialog(key+(by?':fans':':article'),a,b,by,lines,true,cast,fan)
    .map(c=>({...c,club:club(c.tid),fight:true}));
  const postId='duel:'+key;
  const article={src:'desk',id,d,tid:a,op:b,clubs,ref:pid,k:opt.k||label,c:opt.c||'mv',o:opt.o||'이적시장 취재팀',
    t:galClean(opt.title),b:galClean(opt.body),v:0,postId,cm:talk(opt.news,null),desk:tag,links};
  const thread=galMk({id:postId,d,tid:a,op:b,clubs,ref:pid,hm:opt.hm??(18*60),w,hot:true,mood:'mix',
    title:opt.post,body:opt.text,cm:talk(opt.chat,w),replies:opt.replies,head:opt.head||'뉴스',articleId:id,desk:tag,debate,links});
  if(opt.tip){
    article.tip=thread.tip=opt.tip;
    article.blind=thread.blind=!!opt.blind;
  }
  return {article,thread};
}
function galDeskProfile(q){
  const a=q.an||tnick(q.a), b=q.bn||tnick(q.b), p=q.nm;
  const bit=q.pitch?(q.pos==='선발'?'로테이션 한 자리':q.pos==='불펜'?'접전에서 던질 한 명':'마운드 한 자리'):
    q.pos==='포수'?'포수 한 자리':q.pos+' 자리';
  return {a,b,p,bit,r:galRng('trade column',q.id)};
}
function galDeskLead(q){
  const {a,b,p,bit,r}=galDeskProfile(q), j=newsJo, k=q.kind, fa=k==='fa', list=k==='listed', sale=k==='sale';
  const pos=q.pos, player=`${b} ${pos} ${p}`;
  const ask=galPick(r,[
    [`${a}, ${player} 영입에 관심… 트레이드 가능성 문의`,`${p} 문의했다는데 벌써 우리 팀 라인업에 넣은 사람`],
    [`“${p} 얘기 좀 합시다” … ${a}, ${b}에 트레이드 타진`,`${p} 얘기 꺼낸 쪽 우리라는데 얼마까지 줄 거임?`],
    [`${a}의 시선은 ${b} ${pos} 쪽으로… ${p} 영입설`,`${b} 팬들아 ${p} 진짜 안 팜?`]
  ]);
  const [title,post]=fa?[`[FA 풍문] ${p}, ${a}행 솔솔… ${b} 잔류냐 새 출발이냐`,`[썰] ${p} 우리 유니폼 합성 벌써 떴더라`]:
    list?[`[이적설] 매물로 나온 ${player}, ${a} 팬들이 먼저 움직였다`,`[썰] ${p} 매물 맞지? 우리랑 엮이던데`]:
    sale?[`${b}, ${p} 카드로 ${a}에 트레이드 타진`,`${b}에서 먼저 ${p} 얘기 꺼냈다며`]:
    k==='incoming'?[`${b} ${p} 향한 러브콜… ${a}에서 먼저 연락`,`[썰] 우리가 ${p} 달라고 먼저 전화했다던데`]:ask;
  const timing=q.per==='season'?'시즌 도중':'새 시즌을 앞두고';
  const body=fa?`FA 시장에 나온 ${pos} ${p}. 원소속팀 ${b} 밖에선 ${a} 이름도 거론된다. 계약 여부와 조건은 확인되지 않았다.`:
    list?`${j(b,'가')} 트레이드 명단에 ${j(p,'를')} 올렸다. ${a} 팬들 사이에선 ${bit}에 딱 맞는다는 얘기가 돈다. 두 구단이 접촉했는지는 확인되지 않았다.`:
    sale?`${timing} ${j(b,'가')} ${j(p,'를')} 내주는 안을 타진했다. ${a} 측의 영입 의사와 구체적인 교환 조건은 알려지지 않았다.`:
    `${timing} ${j(a,'가')} ${b} 쪽에 ${pos} ${p}의 이적 가능성을 타진했다. 두 구단이 어떤 대가를 주고받을지는 알려지지 않았다.`;
  const calls=[
    [`${j(p,'가')} 그렇게 필요하면 너희도 아까운 이름 하나는 꺼내야지`,'우리 쪽 이름 나오면 다 안 된대 ㅋㅋ 그럼 누굴 줌?','그 마음을 왜 우리 선수한테만 적용 못 해'],
    ['니네가 써 놓은 명단 봤는데 빼놓은 선수가 더 많더라','그래서 어디부터 대화 가능인데','니네 댓글에 절대 안 된다고 적힌 줄부터'],
    [`${j(p,'가')} 우리 팀일 땐 별로라더니 급하긴 한가 봄`,'우리 팀 오면 응원가는 바로 외울 자신 있음','지금도 가사 다 알잖아 원정 올 때마다 따라 부르면서'],
    ['한 명 주고 세 명 받으면 이득이라는 글 누구냐','뎁스라는 게 있잖아','그럼 너네가 셋 써. 우린 한 명 쓸게']
  ];
  const [x,y,z]=galPick(r,calls);
  const lead=fa?`${a} 팬들아 아직 우리 응원가도 안 지웠다`:
    list?`명단 올린 건 맞는데 ${a}랑 통화했단 근거는 어딨음?`:
    sale?'먼저 제안했다고 급매 취급은 하지 마라':
    galPick(r,['전화 한 통에 유니폼까지 갈아입혀 놓은 게 제일 웃김',`${j(a,'가')} 물어본 게 어떻게 ${j(b,'가')} 판다는 말이 됨?`,'전화 받으면 선수 줘야 하는 규정 언제 생겼냐']);
  const chat=fa?[
    ['away','합성 지난번에도 봄. 그 선수 지금 우리 팀 주장임? 이러고 싸웠잖아'],
    ['author','올해는 다름. 글꼴이 공식이랑 같음',0],['front','작년 사진에 이름만 바꿨더라',1],
    ['ana',`${p} 계약 연수가 핵심임. 뒤에 두 해 감당할 수 있겠음?`],
    ['away','오래 잡으면 길다 짧게 잡으면 성의 없다 ㅋㅋ',3],['author','딱 우리랑 계약하는 기간만 적당함',4]
  ]:[
    ['away',x],['author',y,0],['away',z,1],
    ['ana',q.per==='season'?'이번 시즌 같이 순위 싸움 하는데 보태 주겠냐':'캠프까지 버티면 급한 쪽이 하나 더 꺼내겠지'],
    ['front',list?'일단 기사에 나온 출처가 여기임 ㅋㅋ':sale?'먼저 전화했으면 먼저 조건도 얘기해야지':'여기서 말하는 급한 쪽은 전화한 쪽이지?',3],
    ['author',list?'내 글을 근거로 내 글에 반박하러 온 거냐':'나 아까부터 통화료 얘기한 거임',4]
  ];
  const news=fa?[
    ['front',lead],['opt',`${a}에서는 ${bit} 비워서라도 잡았으면`,0],
    ['away','그 자리 원래 주인한테도 물어봤냐',1],['ana','계약 연수도 안 떴는데 벌써 서로 비싸대'],
    ['front','남으면 의리고 옮기면 돈이라는 말부터 좀 그만',3]
  ]:[
    ['front',lead],['opt',list?'우리가 전화하라고 올린 글인데 기사부터 났네':sale?'그럼 일단 원하는 거부터 말해 봐':'안 된다고 답 왔다는 얘기도 아직 없는데?',0],
    ['away',list?'우리한텐 영입 문의보다 댓글 알림이 먼저 옴':'시작부터 서로 보낼 선수는 없고 받을 선수만 있네',1],
    ['ana',`${bit} 채우자고 다른 자리 비우면 내일 거기 또 구하러 다닌다`],
    ['front',`그래서 우리도 ${p} 빈자리까지 값에 쳐야 된다는 거임`,3]
  ];
  const code=galInitials(p);
  const hint=k==='ask'&&/^[ㄱ-ㅎ]{2,5}$/.test(code)&&!galTipUnsafe(code)?`${galTipCode(q.a,a)} → ${galTipCode(q.b,b)} / ${code}`:'';
  if(hint){
    const n=chat.length;
    chat.push(['old',`아침에 ‘${hint} 문의’ 딱 한 줄 쓰고 간 사람 어디 감`],
      ['author',`그 밑에서 ${code} 후보 싹 다 적던 게 너였냐`,n],
      ['old','한 명 빼고 다 적었지. 그게 이 선수였음',n+1]);
  }
  const headline=hint&&r()<.55?`[끌올] ${hint} 이거 기사 떴다`:post;
  return galDeskEdition(q,k,{title,body,post:headline,hm:10*60+12,
    text:fa?'댓글에 계약 확정이라 쓴 사람은 일단 지워라. 나도 설레니까.':list?'매물 뜬 거까진 봤고 그 뒤는 팬들 얘기임.':`${j(sale?b:a,'가')} 먼저 연락했다는 데까지. 아직 발표는 없음. 난 ${bit} 때문에 찬성.`,
    chat,news,replies:fa?[
      ['계약 길게 줘도 데려와야지','앞의 두 해에 승부 보는 거지. 나도 그쪽','끝의 두 해 연봉은 누가 내냐고'],
      ['난 원소속팀에 남을 것 같은데','그럼 합성한 사람 일주일 쉬자','원본 사진이 제일 잘 어울리긴 함']
    ]:[
      [`${p} 오면 무조건 이득이지`,'맞지. 근데 너 처음에 누구 내줄 생각했냐','받는 쪽 팬들 다 그 질문에서 갑자기 조용해짐'],
      [list?'문의했다는 기사부터 가져와':'그 값이면 그냥 버티자',list?'나도 전화했다는 말은 안 했음':'버티다 다른 팀이 데려가면 이 댓글 다시 보러 온다',list?'명단 공개까지가 팩트, 나머진 희망 사항':'우리도 버티기로 함. 그럼 누가 다시 전화하냐']
    ]});
}

/* Quotes are in-universe interviews. Only public facts at first contact inform the
   answer. Looking at an old question must never give the player hindsight. */
function galDeskVoice(q){
  const {a,b,p,r}=galDeskProfile(q), fa=q.kind==='fa', season=q.per==='season';
  const quotes=fa?[
    ['저도 아침에 기사 보고 제 행선지를 배웁니다','어머니가 어디로 가느냐고 물으시더라고요. 제가 답을 알면 어머니한테 제일 먼저 전화하죠.','어머니 피셜 뜨기 전까지 다 무효다'],
    ['몇 년인지보다 마지막 해에 뭘 맡길지 물어봤어요','오래 뛰고 싶죠. 그때도 경기 끝날 때까지 저를 쓰겠다는 계획이 있으면 좋겠습니다.','몇 년이든 마지막 해 얘기 꺼낸 건 좀 궁금하네'],
    ['내 이름으로 뜬 속보를 내가 제일 늦게 봤죠','운동 끝나고 보니까 동료들 단체방에 제 기사만 잔뜩 올라와 있더라고요.','단체방에 링크 처음 올린 사람 누구냐']
  ]:season?[
    ['라커에 상자부터 갖다 놓은 동료가 있어요','열어 봤더니 평소에 빌려 간 제 물건들이더라고요. 돌려줄 게 그렇게 많았나 싶었죠.','일단 물건 돌려받은 쪽이 이득이네'],
    ['원정 가방 쌌더니 어디 가느냐고 하더라고요','원정 가잖아요. 원정 간다고 했더니 한참 웃더라고요. 저도 웃었습니다.','원정이면 원정이지 어느 팀 버스냐고 물었어야지'],
    ['오늘은 알림을 꺼 뒀습니다','타석 들어설 때마다 휴대폰을 확인할 수는 없잖아요. 끝나고 부모님께 전화부터 드리려고요.','폰 끈 사람 한 명 때문에 온 갤이 새로고침 중']
  ]:[
    ['이사 안 하냐고요? 일단 겨울옷은 꺼냈죠','집에 들어가니까 상자가 있길래 저도 놀랐어요. 옷 정리할 때가 됐더라고요.','옷 꺼냈다 vs 상자 남겨뒀다 어디에 걸 거냐'],
    ['등번호 남아 있냐고 친구들이 먼저 알아봤대요','저보다 다들 빠릅니다. 저는 아직 제 이름 적힌 장비 그대로 쓰고 있어요.','등번호 조회한 사람들 다 선수 친구였냐'],
    ['운동 끝나고 보니 부재중 전화가 열 통이었어요','같이 훈련하는 친구들 전화였어요. 저녁 어디서 먹느냐고요.','식당 위치로 행선지 추리하는 거 금지']
  ];
  if(!fa&&q.pitch)quotes[2]=['불펜 전화도 아닌데 자꾸 쳐다보게 되네요','전화가 울리면 저도 모르게 고개가 돌아가요. 공을 던질 때만큼은 포수 미트만 보려고 합니다.','지금 불펜 전화까지 취재 나간 사람 있냐'];
  if(!fa&&q.pos==='포수')quotes[1]=['투수들이 사인 바꿔야 하냐고 묻던데요','아직 제가 받는 공입니다. 공 빠지면 뛰어가는 것도 저고요.','벌써 사인 바꾸자던 투수 등판해라'];
  if(!fa&&q.age<=24)quotes.push(['부모님이 제 기사 링크를 저한테 보내셨어요','답장으로 물음표를 보냈는데 어머니도 물음표를 보내셨어요. 저희 집이 더 궁금해합니다.','우리 집 단톡방이랑 취재 수준 똑같네']);
  if(!fa&&q.age>=33)quotes.push(['후배들이 제 사물함 위치가 좋다고 하더라고요','여기 오기까지 저도 오래 기다렸어요. 아직 양보할 생각 없습니다.','사물함 자리 노린 후배가 최초 제보자 아님?']);
  if(fa)quotes.push(
    ['조카가 모자를 잔뜩 꺼내 놨어요','하나 골라 달라길래 제일 위에 있는 걸 집었어요. 대표팀 모자더라고요.','조카 기자회견 생중계 좀'],
    ['친구들한테는 결정되면 밥 산다고 했죠','어디서 살지만 말해 달라던데요. 그거 말하면 다들 아시잖아요.','밥 먹는 도시까지만 알려 주면 안 됨?'],
    ['가장 먼저 받아 본 건 사진이었죠','친형이 보내 줬어요. 유니폼을 합성한 사진인데 등번호는 틀렸더라고요.','틀렸다고 한 건 등번호 하나다. 다들 들었지?'],
    ['아직 짐을 풀어도 되는지는 몰라요','훈련 갈 때는 늘 짐을 챙겨 다녀요. 가방 하나에 이렇게 관심을 받는 게 처음입니다.','가방 사진 올린 사람 이 기사 보고 있냐'],
    ['차를 바꿨는데 그게 소문이 됐어요','먼 길을 다니려는 거냐고 묻더라고요. 전에는 시동이 잘 안 걸렸거든요.','주행거리로 원정 일정 계산하던 사람 자러 가라']
  );
  const [short,answer,punch]=galPick(r,quotes);
  const prompt=fa?`원소속팀 ${b} 외에 ${a}도 거론된다. 어느 쪽에 마음이 기우나.`:
    `${b}에서 ${galRo(a)} 옮길 수 있다는 얘기가 나온다. 주변 반응은 어땠나.`;
  const exchange=galPick(r,[
    [`제목 바꾸기 전에 봤음. 너 ${p} 온다고 썼잖아`,'물음표 붙여 놨었는데?','캡처엔 느낌표 두 개임','자판이 바로 옆이라','내 키보드는 양 끝인데 무슨 자판 씀?'],
    [`우리 ${p} 기사에 제일 먼저 댓글 다는 게 왜 너임`,'우연히 검색했는데 맨 위에 뜨더라고','인터뷰 1편부터 좋아요 다 눌렀던데','관련 기사라 같이 뜨길래','여기서 제일 관련 있는 사람이 너 같아'],
    ['이 말이 온다는 뜻이면 저번 인터뷰는 어떻게 해석함?','그땐 안 온다는 뜻이었지','그래서 저번이랑 달라진 게 뭔데','내 마음','이쯤 되면 너도 인터뷰 한번 해 줘라'],
    ['이제 선수 말에 단어 하나씩 보태는 거 멈춰라','앞에 두 줄은 그대로 인용함','거기까진 기자 질문인데?','질문을 잘하셨더라고','정작 선수가 한 말은 세 글자 가져왔더라']
  ]);
  const [x,y,z,extra,last]=exchange;
  const onAir=galPick(r,[
    ['답에 구단 이름이 하나도 없는 게 포인트','선수가 확답을 어떻게 해. 그 말 얹는 순간 또 기사 뜨는데','방금도 제목만 읽고 우리 단체방에 축하 올라옴'],
    ['영상으로 보면 웃으면서 말했는데 왜 활자로 보니까 불안함','나도 방금까지 그 웃음 몇 초인지 세고 왔다','이제 웃을 때도 계약 기간 생각하고 웃어야 됨?'],
    ['여기 댓글 읽고 다시 보니까 전혀 다른 인터뷰 같음','기분 탓임. 팬들이 듣고 싶은 단어만 골라 놔서 그래','아까 우리 갤에선 잔류 기사로 올라왔거든']
  ]);
  return galDeskEdition(q,'voice',{hm:12*60+5,o:'그라운드 일문일답',k:'인터뷰',
    title:`[인터뷰] ${p} “${short}”`,body:`“${prompt}” ${newsJo(p,'는')} “${answer}”라고 답했다.`,
    post:`${p} 인터뷰 봤냐 ㅋㅋ ${punch}`,text:`“${short}” 여기까지만 읽고 글 썼다가 뒷문장 보고 제목 바꿈.`,
    news:[
      ['away',onAir[0]],['ana',onAir[1],0],['front',onAir[2],1],
      ['opt',punch],['away','제발 본문까지 한 번만 읽고 오자 ㅋㅋ',3]
    ],
    chat:[
      ['away',x],['author',y,0],['away',z,1],['author',extra,2],['front',last,3],
      ['ana','선수가 말 아끼니까 여기서 한 글자씩 채워 주네']
    ],replies:[
      ['그래서 온대 안 온대','그걸 알았으면 제목을 왜 바꿨겠냐','물음표 두 개 남겨 드림 ??'],
      ['바꾼 제목도 캡처했음','다음 인터뷰 때까지 닉네임 바꿔야겠다','늦었어. 우리 쪽에도 올라왔음']
    ]});
}

function galDeskUpdate(q,tag,d,i=0,to=null){
  const {a,b,p,r}=galDeskProfile(q), j=newsJo, pair=`${a}·${b}`, fa=q.kind==='fa';
  const dest=to==null?'':tnick(to), deadline=q.per==='season'&&q.until<d;
  const gap=d-q.d, date=gap?dsh(q.d):'앞서', intro=`${date} ${p}의 이름이 두 구단 사이에 오르내렸다.`;
  let title,report,post,text,x,y,z,v,u,question,answer,retort;
  if(tag==='counter'){
    title=`${pair}, ${p} 놓고 수정안 오갔다… 첫 제안엔 이견`;
    report='처음 나온 조건에서 한 차례 수정안이 오간 것으로 알려졌다. 합의 소식은 아직 없다.';
    post=`[썰] ${p} 역제안까지 왔다는데 이거 되는 거냐`; text='한 번 더 연락한 거면 관심 있는 거지?';
    [x,y,z]=galPick(r,[
      ['거절도 예의상 가격 불러 주는 게 있음','예의 차린다고 두 번씩 전화함?','너희가 한 번에 못 알아들으니까'],
      ['부르는 값에 사면 되는 건데 왜 고민함','아 그럼 중고 거래 때 왜 맨날 깎아 달래','내가 파는 쪽일 때만 하는 얘기임'],
      ['서로 제일 아까운 선수 하나씩 빼 놨겠지','그럼 그 둘을 교환하자','그 둘은 팬들이 안 된다고 이미 백 번 적음']
    ]);
    v='수정안까지 나온 건 한쪽도 전화를 안 끊었다는 거잖아';u='그걸 합의 임박으로 번역하는 순간부터 사고 난다';
    question='여기서 하나 더 얹으면 손해 아님?';answer='얹을 게 뭔지도 모르는데 벌써 아까움';retort='그게 첫 제안에 답이 안 난 이유겠지';
  }else if(tag==='pass'){
    title=`${p} 트레이드 제안 거절… ${pair}, 조건 놓고 평행선`;
    report='이번 제안은 받아들여지지 않았다. 조건을 바꿔 다시 접촉할지는 미지수다.';
    post=`아까 ${p} 옷피셜만 남았다던 사람 잠깐 나와 봐`; text='내가 유니폼 장바구니에만 담으랬지.';
    [x,y,z]=galPick(r,[
      ['트레이드 가능하다고 했지 그 값에 된다고는 안 함','근데 너 아까는 절대 안 보낸다며','그땐 구단주 모드였고 지금은 단장 모드임'],
      ['전화 먼저 건 쪽이 급한 건데 왜 우리가 양보함','전화 누가 먼저 걸었는지 녹취록 있음?','녹취록 찾기 시작한 쪽이 급한 건 알겠음']
    ]);
    v='거절 한 번이면 끝이라는 사람은 연봉 협상 어떻게 함?';u='여긴 다음에도 꼭 같은 상대랑 할 필요가 없잖아';
    question='조건 바꿔서 다시 찔러 볼까?';answer='하루만 참자. 오늘은 내가 봐도 너무 급해 보임';retort='내일 오면 안 급해 보일 거 같냐고 ㅋㅋ';
  }else if(tag==='drop'){
    title=`${pair}, ${p} 협상 일단 중단… 이번엔 접었다`;report='양측이 주고받던 안은 더 이어지지 않았다.';
    post=`${p} 얘기 접혔대. 이 글로 진짜 마지막임`;text='이제 각자 갤로 돌아가자.';
    [x,y,z]=['근데 왜 글 제목에 또 이름을 적음','다른 사람들도 알아야 안 싸울 거 아냐','마지막이란 글 이게 다섯 번째임'];
    v='여기서 멈춰서 다행이다. 뒤에 뭐가 더 붙을 줄 알고';u='한 달 뒤에 똑같은 자리 비면 이 댓글 찾으러 옴';
    question='이제 서로 화해한 거임?';answer='단장들은 몰라도 우린 아님';retort='다음 맞대결까지 임시 휴전만 함';
  }else if(tag==='other'){
    title=`${a}행 소문 무색… ${p}의 선택지는 ${dest}였다`;
    report=`${p}의 ${dest}행이 발표됐다. 먼저 거론됐던 ${a}행은 이뤄지지 않았다.`;
    post=`${j(p,'가')} ${galRo(dest)} 간다고? 우리 둘은 왜 싸움?`;text='정작 데려간 쪽은 말 한마디 없었는데.';
    [x,y,z]=['너 때문에 나까지 다른 구단 명단 외움','여기까지 온 김에 서로 응원이나 할까','그건 좀'];
    v='양쪽 팬들이 교환 명단 짜는 동안 정답은 다른 데 있었네';u='어제 우리 후보 줄 세우던 사람들 다 어디 감';
    question='제일 억울한 사람 누구냐';answer='댓글로 가상 트레이드 표 만든 나';retort='그거 세 번 수정시킨 나도 억울해';
  }else{
    title=deadline?`마감까지 발표 없었다… ${p}의 ${a}행은 불발`:`${p} ${a}행 소문 그 후… ${gap}일째 발표 없는 ${fa?'FA 시장':'두 구단'}`;
    report=deadline?'정규시즌 트레이드 마감일까지 두 구단 사이에 이 거래는 이뤄지지 않았다.':'해당 이적을 알리는 공식 발표는 나오지 않았다. 소문이 협상 진전으로 이어졌는지도 확인되지 않았다.';
    post=`${p} 썰 올린 사람인데 댓글 그만 달아라 알림 계속 옴`;text=deadline?'마감 지났다. 달력 나도 봤어.':'나도 새로고침 말고 할 수 있는 게 없다.';
    [x,y,z]=['새 소식 있냐','제목 읽어 달라고', '읽었음. 지금은 있냐'];
    v='일단 확정이라던 사람은 정정 글부터 써라';u='그 사람이 벌써 다른 선수 글 쓰고 있음';
    question='방금 새로고침 했는데 이제는?';answer='너까지 왜 그래';retort='다음 조회는 제가 하겠습니다';
  }
  return galDeskEdition(q,tag,{d,suffix:':'+d,hm:15*60+i*8,clubs:to==null?[]:[to],k:'이적 소식',
    title,body:intro+' '+report,post,text,
    news:[['ana',v],['front',u,0],['opt',tag==='counter'?'이제 단장들 대화보다 여기 댓글이 더 길어진 듯':'이래서 발표까지 기다리라고 했잖아',1],
      ['away',tag==='counter'?'팬들은 이미 3차 수정안까지 거절함':'기다리자던 사람이 제일 먼저 달려왔네',2]],
    chat:[['away',x],['author',y,0],['away',z,1],['ana',v],['front',u,3]],
    replies:[[question,answer,retort],['이 글도 나중에 다시 보러 온다','미리 말해 두는데 나도 기사 보고 쓴 거다','어제까지는 아는 사람 있다며 ㅋㅋ']]});
}

/* Normalize the two ledgers once. ag and gi are receipts, not outgoing assets.
   Move descriptions are frozen at publication, including archived names and ages. */
function galDeskTrade(t,ai){
  const home=ai?t.a:t.me??G.user, away=ai?t.b:t.with, tri=!ai&&t.tri;
  const ids=tri?[home,away,tri.b]:[home,away];
  if(ids.some(tid=>!G.teams[tid])||new Set(ids).size!==ids.length)return null;
  const side=tid=>({tid,players:[],extra:[]}), sides=ids.map(side);
  const [u,v]=sides;
  const get=(s,id,n,from)=>{
    const name=n||G.players[id]?.name;
    if(id!=null&&name)s.players.push({id,name,from,age:t.snap?.ages?.[id]});
  };
  const cash=(s,n)=>{ if(n>0&&!s.extra.some(x=>x.startsWith('현금 ')))s.extra.push('현금 '+money(n)); };
  if(tri){
    for(const leg of tri.legs||[]){
      const to=sides.find(s=>s.tid===leg.t);
      if(to&&ids.includes(leg.f))get(to,leg.id,leg.n,leg.f);
    }
    for(const s of sides.slice(1)){
      const n=tri.cash?.[s.tid]||0;
      cash(s,n); cash(u,-n);
    }
  }else{
    const load=(s,from,pl=[],names=[],picks=[])=>{
      pl.forEach((id,i)=>get(s,id,names?.[i],from));
      if(ai)s.extra.push(...(names||[]).slice(pl.length).filter(x=>typeof x==='string'&&x));
      else s.extra.push(...picks.map(k=>'지명권 '+k));
    };
    load(u,away,ai?t.ag:t.gi,ai?t.an:t.get,ai?[]:t.pk?.get);
    load(v,home,ai?t.bg:t.go,ai?t.bn:t.give,ai?[]:t.pk?.give);
    cash(v,t.cash);cash(u,-t.cash);
  }
  if(!u.players.length)sides.sort((x,y)=>y.players.length-x.players.length);
  if(!sides[0].players.length)return null;
  const p=sides[0].players[0], a=sides[0].tid, b=p.from;
  if(sides[1].tid!==b)[sides[1],sides[2]]=[sides[2],sides[1]];
  const id=['deal',t.d,...ids,...sides.flatMap(s=>s.players.map(p=>p.id))].join(':');
  return {a,b,pid:p.id,nm:p.name,d:t.d,sides,id,snt:t.snt,ai,
    legacy:ai?'lt'+t.d+t.a+t.b:'tr'+t.d+(t.gi||[]).join('.')};
}
function galDeskReceipt(s){
  return [...s.players.map(p=>p.name),...s.extra].join('·')||'받은 자산 없음';
}
function galDeskDeal(q,leads){
  const [u,v,w]=q.sides, a=tnick(u.tid), b=tnick(v.tid), c=w&&tnick(w.tid), j=newsJo;
  const p=q.nm, back=galDeskReceipt(v), rec=galDeskReceipt(u);
  const r=galRng('deal',q.id), ret=v.players[0], price=ret?.name||v.extra[0]||'교환 조건';
  const assets=s=>s.extra.find(x=>x.includes('지명권'))||s.extra[0];
  const extra=assets(v), bonus=assets(u), first=u.players[0];
  const sep=q.snt?'사인 앤 트레이드':w?'삼각 트레이드':'트레이드';
  const match=leads.find(x=>x.pid===q.pid);
  const link=match?`${dsh(match.d)} ${p} 영입설에 이어 `:'';
  const clubs=q.sides.map(s=>s.tid), line=q.sides.map(s=>`${tnick(s.tid)} 영입분은 ${galDeskReceipt(s)}`).join(', ');
  let title=`${a}·${b} ${sep} 성사… ${j(rec,'와')} ${back} 맞바꿨다`;
  if(!w&&!q.snt&&!extra&&!bonus&&ret&&galRng('official',q.id)()<.5){
    title=`[오피셜] ${a}·${b}, ${u.players.length}대${v.players.length} 트레이드… ${rec} ↔ ${back}`;
  }
  let post,opener,x,y,z,split,heckle,third;
  if(w){
    title=`${a}·${b}·${c}, ${sep} 성사… ${p} ${a}행`;
    post=`삼각 트레이드 정리함. 근데 ${c} 팬들 왜 이렇게 조용함?`;
    opener=`${a} 입장에선 ${p} 데려온 순간 끝이지`;
    x=`${c}까지 끼워서 ${p} 데려가는 게 그렇게 좋아?`;
    y=`${b} 단독으로 해 줄 생각 없었잖아`;
    z=`우리 쪽 실속은 ${back} 보고 판단해야지`;
    split=`둘이 싸우는 동안 ${c} 쪽 챙긴 것 좀 봐. ${galDeskReceipt(w)}`;
    heckle=`가만히 있는데 왜 자꾸 우리 이름이 나오냐`;third=true;
  }else if(extra||bonus){
    const paid=extra?v:u, payer=extra?u:v;
    const extras=extra||bonus, pay=tnick(payer.tid), take=tnick(paid.tid);
    const pick=extras.includes('지명권');
    const point=pick?'지명권':'현금', main=paid.players[0]?.name;
    post=`${pay} 팬들아 ${point}까지 준 거 맞음? 이래도 이득임?`;
    opener=`${main?main+'에 ':''}${extras}${main?'까지':''} 챙긴 ${take} 쪽이 이득 같은데`;
    if(extra){
      x=pick?'선수 소개 영상만 보더니 지명권 줄은 왜 건너뜀?':'연봉은 연봉대로 주고 현금까지 얹었네 ㅋㅋ';
      y=pick?`그 순번에 뽑아서 ${p}만큼 키울 확률도 같이 적어 봐`:`그 돈으로 ${p} 같은 선수 오늘 구할 수 있음?`;
      z=pick?'그 확률 낮다고 매년 넘기면 우리 신인은 누가 뽑음':'그 돈 아껴서 다음 시장에 두고 보자고';
    }else{
      x=pick?`픽 뽑고 키우는 동안 ${b} 쪽은 바로 쓸 건데?`:'현금이 내일 경기에 대신 나올 수는 없잖아';
      y=pick?'뽑기도 전에 이미 망한 픽 취급하긴 이르지':'그러면 너희는 왜 돈 얹어서 데려감?';
      z='우린 지금이 급하고 너희도 지금이 급해 보이니까';
    }
    split=pick?'지명권은 뽑는 날에도 평가 못 함. 그 선수 1군 올라올 때 다시 보자':'이제 저 돈으로 누구 데려오냐에 따라 댓글 싹 바뀔 듯';
    heckle=pick?'그때까지 닉 바꾸기 없기다':'장부만 보지 말고 빠진 자리도 같이 봐야지';
  }else if(u.players.length!==v.players.length&&ret&&Math.min(u.players.length,v.players.length)===1){
    const many=u.players.length>v.players.length, n=many?u.players.length:v.players.length;
    const single=many?price:p, team=many?a:b;
    post=galPick(r,[
      `${single} 보내고 ${n}명 받았다고 ${team} 이득이라는 사람들아`,
      `${single} 값이 ${n}명 맞는지 ${team} 팬들한테 물어보자`,
      `아까 ${single} 절대 안 판다던 ${team} 팬들 어디 감?`,
      `${single} 다시 사 오려면 방금 ${team} 쪽이 받은 ${n}명으로 됨?`
    ]);
    opener='몇 대 몇이 언제부터 점수였냐. 들어갈 자리부터 세 봐야지';
    x=many?`${p} 포함해서 다 붙여야 ${p===price?'우리 쪽 한 명':price} 값이란 얘기지`:`우리 쪽은 ${n}명 중 한 명만 터져도 본전 아닌가`;
    y=many?'한 명 빠지면 두 자리 동시에 못 메꿈. 우리 사정에 맞게 데려온 거지':`그 한 명 터지면 ${p} 되는 거 아님?`;
    z=many?'같은 날 다 쓸 수 있는지부터 봐야지':'그럼 나머지는 우리 쪽에 남잖아';
    split=`내가 ${team} 팬이면 ${j(single,'를')} 다시 살 때 몇 명 줘야 하는지부터 생각함`;
    heckle='보내고 다음 날 다시 사는 단장이 어디 있어';
  }else if(ret&&first.age&&ret.age&&Math.abs(first.age-ret.age)>=4){
    const young=first.age<ret.age, y0=young?first:ret, older=young?ret:first;
    post=`${y0.age}살 ${p===y0.name?p:price} 주고 ${older.age}살 데려간 쪽 진짜 후회 안 함?`;
    opener=`${y0.name} ${y0.age}세, ${older.name} ${older.age}세. 몇 년을 쓸 수 있느냐 차이도 크지`;
    x=young?`우리한텐 그 몇 년보다 ${older.name} 당장 쓰는 게 급함`:'급하다고 나중에 쓸 선수 다 넘기면 내년엔 누가 나옴';
    y=young?'그렇게 급할 때마다 우리한테 연락 좀 줘':'내년에 쓸 수 있다는 보장은 대체 어디서 받음?';
    z=young?'기다리는 동안 이길 팀은 이겨야지':'그럼 지금 데려간 선수는 보장받았고?';
    split='나이 비교는 맞는데 달력만 보면 신인 지명하는 날 전력 제일 세겠다';
    heckle='작년에도 그 말 했던 사람 아직도 같은 자리 구하는 중임';
  }else{
    const L=galPick(r,[
      [`${p} ↔ ${price} 이거 ${a} 손해라는 글 이해가 안 됨`,`${p} 데려왔다고 무조건 승자라는 쪽이 더 신기한데`,
       `${p} 그렇게 좋으면 왜 우리 팀에 있을 때는 안 무섭다 그랬냐`,'그땐 상대 팀 선수라 인정하기 싫었지',`우리도 지금부터 ${price} 그렇게 생각하면 됨?`],
      [`${a} ${b} 틀드에서 딱 한쪽만 고르면 누가 손해냐`,'윈윈이라고 쓰고 자기 팀이 더 이득인 이유 여덟 줄 ㅋㅋ',
       `${price} 받았으니 우리가 이긴 거지. 당장 거꾸로 하자면 함?`,'안 하지. 우린 지금 딱 필요한 자리 채웠는데','우리도 안 함. 그럼 왜 싸우는 거임?'],
      [`${price} 보낼 때 아깝다던 사람들 지금 다 어디 감`,`${p} 영입 기사 아래 ${price} 얘기밖에 없네`,
       `어제는 ${price} 절대 못 준다며. 오늘은 왜 남는 자원이 됨?`,'그때는 우리 선수였으니까','나도 방금 우리 쪽 갤에 반대로 쓰고 왔다']
    ]);
    [post,opener,x,y,z]=L;
    split=`${a} 팬인데 ${j(price,'가')} 첫 맞대결에서 일 내면 여기 못 들어올 듯`;
    heckle=`${b} 팬도 ${p} 때문에 똑같음. 첫 경기부터 여기 다시 열자`;
  }
  const visit=match&&match.kind!=='sale'?`${dsh(match.d)}에 ${p} 얘기 꺼냈을 때 다들 안 온다며. 그 글 아직 있다`:opener;
  const challenge=match?`온다는 말이랑 이 값에 데려와도 된다는 말은 다르지`:
    `${j(a,'가')} 손해라는 말도 결국 ${b} 기준으로 쓴 거 아냐?`;
  const chat=[['away',x],['author',y,0],['away',z,1],['ana',split], [third?'visitor':'front',heckle,3],
    ['author',visit],['front',challenge,5]];
  const news=[['front',opener],['opt',`${j(a,'는')} ${p} 쓰려고 한 거래잖아. 데려온 쪽이 이득이지`,0],
    ['away',`그러면 ${j(b,'는')} ${back} 노렸으니 그것도 이득임?`,1],
    ['ana',split], [third?'visitor':'front',heckle,3]];
  const priceLine=w?'세 구단이 받은 내역':`${a} 쪽 ${rec} / ${b} 쪽 ${back}`;
  const text=w?line+'.':priceLine+'. '+(match?'처음 썰 났을 때 댓글도 다시 보고 옴.':'반대편에서 보면 다르냐?');
  const body=`${link}${clubs.map(t=>tnick(t)).join('·')} ${sep}가 발표됐다. `+
    q.sides.map(s=>`${newsJo(tnick(s.tid),'는')} ${newsJo(galDeskReceipt(s),'를')} 받았다.`).join(' ');
  const ed=galDeskEdition(q,'trade',{hm:20*60+20,links:[q.id,...leads.map(q=>q.id)],clubs,k:'트레이드',
    title,body,post,text,news,chat,
    replies:[
      [`${a} 쪽이 이득이지`,`그치. ${p} 보고 결정한 거지`,`우리 쪽 ${back} 빼고 계산한 거 아님?`],
      [`${j(b,'가')} 더 잘 받은 거 같은데`,`그럼 ${p} 줄 테니 내일 원상 복귀 하자면 할 거임?`,'그건 거절함. 내 말이 맞다는 증거지'],
      ...(w?[[`난 ${c} 쪽이 승자 같음`,'저기까지 보니까 더 헷갈림','이제야 우리 쪽 얘기도 해 주네',w.tid]]:[])
    ]});
  ed.thread.legacy=q.legacy;
  return ed;
}

function galDeskSigning(q,s){
  const {a,b,p}=galDeskProfile(q), stay=s.to===q.b, hit=s.to===q.a, dest=tnick(s.to);
  const n=s.years>0?s.years+'년':'', when=stay?'잔류':'이적';
  const title=stay?`${p}, ${a}행 소문 뒤 ${b} 잔류… ${n} 동행`:
    hit?`풍문이 현실로… FA ${p}, ${galRo(a)} 간다`:`${a}도 ${b}도 아니었다… ${p}, ${dest} 선택`;
  const body=`${dsh(q.d)} ${a}행 소문이 돌던 ${newsJo(p,'는')} ${newsJo(dest,'와')} ${n?n+' ':''}계약을 맺었다.`;
  const first=stay?`${a} 팬이 만든 합성 사진 저장해 놨는데 어떡하지`:
    hit?'다들 헛소문이라더니 제일 먼저 등번호 찾아보고 있더라':'우리가 둘이서 사흘째 싸우는 동안 저기는 일했네';
  const x=stay?'원래 입던 유니폼이 제일 잘 어울리는 걸 이제 알았냐':
    hit?'옮긴 건 옮긴 거고 응원가까지 가져가면 안 된다':'이러려고 둘이 댓글로 계약서까지 써 줬나';
  return galDeskEdition(q,'sign',{d:s.day,hm:20*60+11,clubs:[s.to],k:'FA',title,body,
    post:stay?`${p} 잔류 떴다. 합성한 사람 파일 지워라`:hit?`${p} 온다니까 ㅋㅋ 내 첫 글 날짜 보고 와`:`${p} 어디 갔다고? ${dest} 갤에 물어보고 옴`,
    text:`${p} ${dest} ${when}. ${n?n+' 계약. ':''}첫 글 쓸 때 여기서 이 결말 예상한 사람?`,
    news:[['away',x],['opt',first,0],['front',stay?'한편으로는 몇 년 묶은 게 걱정되긴 함':'자 이제 우리 쪽 빈자리가 문제지'],
      [hit||stay?'ana':'visitor',stay?'다른 팀 갔으면 그 기간이라도 왜 못 맞췄냐 했을 거면서':hit?'그 얘기 하다가 내일 또 영입설 도는 거지':'우리 얘기 하나도 안 나오길래 오히려 기대했음',2]],
    chat:[['away',x],['author',first,0],['front','지난 글 지우지 말고 남겨 놔라',1],
      ['author','남겨 놓을 테니 계약 끝나고도 보러 와',2],[hit||stay?'away':'visitor','그때 먼저 와 있는 쪽이 손해 본 쪽임',3]],
    replies:[['계약 끝날 때 다시 평가하자','첫 맞대결 끝나자마자 여기 다시 열릴걸','일단 시범경기 때 한 번 보자'],['첫 글 아직 있음?','ㅇㅇ 댓글까지 그대로 뒀다','나도 아까 확인하고 옴']]});
}
/* In this read model a transfer only confirms a lead for the right player, from
   the right club, to the right destination. Never rewrite the original headline. */
function galMarketEditions(before=Infinity){
  const visible=d=>Number.isInteger(d)&&d>=G.day-GAL_DESK_DAYS&&d<=G.day&&d<before;
  // An older winter trade may come back for six days when the teams first meet.
  const eligible=t=>t&&Number.isInteger(t.d)&&t.d<=G.day&&t.d<before&&(visible(t.d)||t.d>=G.cal.open-145);
  const deals=[...(G.trades||[]).slice(-32).filter(eligible).map(t=>galDeskTrade(t,false)),
    ...(G.lgTrades||[]).slice(0,32).filter(eligible).map(t=>galDeskTrade(t,true))].filter(Boolean);
  const out=[], linked=new Map();
  // Join the public follow-up to its evidence. Never give a pending clue a
  // link that would identify a player or even a club through a team filter.
  const settled=galTips(before).filter(q=>q.res&&visible(q.rd)&&visible(q.d+1));
  const connect=(ed,match)=>{
    for(const q of settled)if(match(q))ed.thread.links.push('tip:'+q.n);
    out.push(ed);
  };
  for(const q of galDeskLog()){
    if(!visible(q.d))continue;
    connect(galDeskLead(q),t=>['ask','incoming','fa'].includes(q.kind)&&q.pid===t.pid&&q.b===t.b&&
      q.d>=t.d-6&&q.d<=t.rd&&t.picks.some(x=>x.a===q.a));
    if(q.kind!=='listed')out.push(galDeskVoice(q));
    const steps=(q.steps||[]).filter(s=>s&&visible(s.d)&&s.d>=q.d&&['counter','pass','drop'].includes(s.k));
    steps.forEach((s,i)=>out.push(galDeskUpdate(q,s.k,s.d,i)));
    const fa=q.kind==='fa';
    const deal=deals.find(t=>t.d>=q.d&&t.sides.some(s=>s.players.some(p=>p.id===q.pid&&p.from===q.b)));
    if(deal){
      const side=deal.sides.find(s=>s.players.some(p=>p.id===q.pid));
      if(side.tid===q.a){
        if(!linked.has(deal))linked.set(deal,[]);
        linked.get(deal).push(q);
      }else out.push(galDeskUpdate(q,'other',deal.d,0,side.tid));
      continue;
    }
    const signed=fa&&(G.fa?.results||[]).find(s=>s?.id===q.pid&&s.from===q.b&&s.day>=q.d&&visible(s.day)&&G.teams[s.to]);
    if(signed){
      connect(galDeskSigning(q,signed),t=>t.fa&&t.pid===q.pid&&signed.day>=t.d&&signed.day<=t.rd);
      continue;
    }
    const last=steps.at(-1);
    if(last?.k==='drop')continue;
    const due=Math.min(q.until+1,(last?.d??q.d)+(fa?10:8));
    if(q.kind!=='listed'&&visible(due))out.push(galDeskUpdate(q,'quiet',due));
  }
  for(const deal of deals){
    const game=galFirstMeeting(deal,before);
    if(!visible(deal.d)&&!game)continue;
    const origin=galDeskDeal(deal,linked.get(deal)||[]);
    connect(origin,t=>!t.fa&&deal.d>=t.d&&deal.d<=t.rd&&
      deal.sides.some(s=>s.players.some(p=>p.id===t.pid&&p.from===t.b)));
    if(game)out.push(galMeetingEdition(deal,game,origin));
  }
  return out;
}
