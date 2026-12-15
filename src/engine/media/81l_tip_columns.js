/* A rumor has an author and a fixed claim. Its blind post, clarification and
   verification stay separate, so old quotes cannot change with the outcome. */
const galTipQuoted=(nick,j)=>'‘'+nick+'’'+newsJo(nick,j).slice(nick.length);
// Long runs are often read back to back. Rotate consecutive exchanges, with
// different lengths for the headline, guesses and article comments.
const galTipTurn=(q,rows,offset=0)=>rows[(q.n-1+offset)%rows.length];
const galTipStay=q=>!!(q.fa&&q.move&&q.picks[1]?.a===q.b);
function galTipEdition(q,tag,opt){
  const [x,y]=q.picks, id='tip:'+q.n, author=galTipWriter(x.by);
  const cast={source:author,...(y?{rival:galTipWriter(y.by)}:{})};
  const tip={n:q.n,by:x.by,rival:y?.by,rivalFirst:y?.fresh,first:x.fresh,old:x.old};
  if(x.past&&x.past.name!==q.nm)tip.past=x.past.n;
  if(!opt.blind&&q.previous)tip.previous=q.previous.n;
  return galDeskEdition({a:x.a,b:q.b,an:x.club,bn:q.home,cn:y?.club,pid:q.pid,d:q.d,id},tag,{
    author,cast,tip,debate:'썰쟁이',o:'소문 확인반',k:'이적설',clubs:opt.blind||!y?[]:[y.a],...opt
  });
}
function galTipBlind(q){
  const [x,y]=q.picks, A=galTipCode(x.a,x.club), B=galTipCode(q.b,q.home);
  const secondCode=y&&galTipCode(y.a,y.club), C=secondCode===A?'다른 구단':secondCode;
  const code=q.code, writer=galTipName(x.by), alt=y&&galTipName(y.by);
  const market=q.fa?'FA':'트레이드', r=galRng('tip post',q.n), stay=galTipStay(q);
  const hint=q.look?galPick(r,[
    `${A} 쪽에서 영입 검토했다 함. 직접 물어봤는지는 모름`,
    `${A} 관심 ㅇㅇ 회의에 이름 나온 데까지만 들음`,
    `${A} 쪽에서 후보로 보고 있대. 전화했단 말은 안 했다`
  ]):q.move?`${dsh(q.due)}까지 ${A}행 발표 난다고 들음. 날짜 박는다`:
    galPick(r,[`${A}에서 먼저 물어봤다 함. 딱 전화까지만`,`${A} 쪽에서 연락 한 번 넣었대. 누가 사인했댔냐`,
      `${A} 문의 ㅇㅇ 조건은 나도 모름`,`${A}에서 접촉했다는 말만 들음. 온다는 소리는 아님`]);
  const raw=galPick(r,[`${A} 쪽 ${code} ㅇㅇ`,`${code} / ${A} / 여기까지만 쓴다`,`${A}에서 ${code} 보고 있다는데`,
    `${B} ${code} 얘기 나옴. ${A} 쪽`,`초성만 두고 감 ${code}`,`${A} / ${code} 맞음`,
    `${code} → ${A} 얘기 들은 사람 더 있냐`,`${A} / ${code} / 길게는 못 씀`,`${code}만 적고 자러 감`]);
  const title=stay?`[FA 초성 썰] “${code}, ${A}행”에 “원소속팀 잔류” 맞불… 두 사람이 건 기한은 ${dsh(q.due)}`:q.move?galPick(r,[
    `[미확인] “${code}, ${dsh(q.due)}까지 ${A}행” … 이번엔 날짜도 걸었다`,
    `[초성 썰] ${dsh(q.due)}까지 발표? ${galTipQuoted(writer,'가')} 점찍은 ${code}의 행선지는 ${A}`,
    `[미확인] ‘${code} → ${A}’ 글에 달력까지… ${dsh(q.due)}에 쏠리는 눈`
  ]):y?galPick(r,[
    `[초성 썰] ${code}에 관심 보인 곳은 ${A}? ${C}? 엇갈린 두 제보`,
    `[초성 썰] “${A} 쪽” “내가 들은 건 ${C}”… ${code} 놓고 댓글 공방`,
    `[초성 썰] 같은 ${code}, 다른 구단… ${galTipQuoted(writer,'와')} ‘${alt}’ 맞붙었다`
  ]):galPick(r,[
    `[초성 썰] “${A}에서 ${code}에 관심” … ${market} 게시판 시끌`,
    `[초성 썰] ‘${A} / ${code}’만 남긴 ${writer}… 팬들이 꺼낸 ${market} 후보 명단`,
    `[미확인] ${market} 시장 달군 ${code}, 초성만으로 후보 찾는 팬들`,
    `[초성 썰] ${code}, ${A}의 ${q.look?'영입 후보에 올랐나':'연락 받았나'}… 구단 확인은 아직`
  ]);
  const [first,second]=q.guesses;
  const [guess,back,answer]=first&&second?galTipTurn(q,[
    [`${code}? ${first.pos} ${first.name} 아님?`,`왜 ${first.name} 확정임? ${second.pos} ${newsJo(second.name,'도')} 똑같잖아`,'내가 포지션을 썼어 팀을 다 썼어 ㅋㅋ'],
    [`${first.name}?? 나 오늘 유니폼 와서 택 뗐는데`,`다시 붙이지 마. ${second.name}일 수도 있잖아`,'이제 나 때문에 반품 기한까지 알아야 됨?'],
    [`${first.name} 말고 또 ${code} 있냐`,`${second.name}. 어제까진 니가 우리 팀 오면 좋겠다며`,'본인이 매일 쓰던 이름을 왜 제일 늦게 떠올림'],
    [`검색하니까 ${first.name} 나오는데 맞음?`,`난 ${second.name} 먼저 뜨는데. 너 어느 팀 팬인지 알겠다`,'일단 너희 둘 검색 기록은 알겠음'],
    [`${first.name} 때문에 왔습니다`,`여기 ${second.name} 대기 줄 아니었음?`,'줄을 왜 서냐고 ㅋㅋ'],
    [`${first.pos} ${first.name} 쪽에 한 표`,`${second.pos} ${second.name} 쪽은 내가 건다`,'득표수 많은 쪽으로 가는 거면 나도 투표하지'],
    [`${first.name} 벌써 등번호 뭐 남았나 찾아봄`,`${second.name} 쪽이면 그 번호 찾아본 시간 돌려받냐`,'닉 옆에 다들 상상한 번호 달고 오겠네']
  ],2):galTipTurn(q,[
    [`${code} 검색했는데 내가 생각한 그 사람 맞냐`,'일단 이름 쓰지 마. 좀 있으면 니 댓글이 출처 돼','성까지 다 적을 거였으면 초성을 왜 썼겠음'],
    [`아니 ${code} 이게 누군데`,'나도 몰라서 선수단 페이지 위에서부터 읽는 중','이따 밑에서부터 읽는 사람이랑 만나겠다'],
    [`세 번 읽으니까 ${code} 말고 아무 이름도 생각 안 남`,'넌 오늘 경기 중계에서도 초성으로 부르겠다','해설까지 그러면 나 글 그만 쓴다'],
    [`${code} 처음 보고 우리 팀부터 찾아본 사람`,'일단 안심했는데 누가 옛날 등번호 얘기해서 다시 들어감','등번호까지는 나도 몰라 ㅋㅋ'],
    ['첫 글자만 풀어 봐','야 하나 풀어 주면 다음은 두 번째 알려 달라고 할 거잖아','그렇게 한 글자씩 쓰느니 내일 이름 다 씀'],
    [`선수 이름이 ${code}인 건 맞지?`,'설마 구단 이름을 저렇게 썼겠냐','전엔 감독 초성이라고 우기는 사람도 나왔음']
  ],4);
  const guesses=[['ana',guess],['old',back,0],['author',answer,1]];
  const challenge=y?[
    ['rival',stay?`${code} 나도 들음. 근데 난 잔류로 들었는데?`:galPick(r,[`${A} 아니고 ${C} 쪽으로 들었는데. 같은 ${code} 맞음?`,
      `나도 ${code}까지는 같음. 근데 ${A} 쪽 아니야. ${C}임`,`${C}에서 나온 말이 왜 여기선 ${A} 얘기가 돼 있지`])],
    ['author',galPick(r,['서로 아는 쪽이 다른가 보지. 내 글은 이대로 둠','매번 내 댓글에 먼저 풀지 말고 너도 글을 써 봐','아까 쪽지로 물어볼 땐 처음 듣는 것처럼 굴더니?']),3],
    ['rival',stay?'원소속팀이랑 재계약. 나도 저 날짜까지 걸게':q.move?'나도 같은 날까지 걸게. 누가 맞나 보자':q.look?'양쪽에서 같이 검토했을 수도 있지':'나도 접촉까지만 걸게. 둘 다 물어봤을 수도 있음',4],
    ['pes',`${writer} 대 ${alt} 캡처 완료. 닉 바꾸기 없기`,5]
  ]:galTipTurn(q,[
    [['pes','글삭 대비해서 일단 인용해 둠'],['author','내 글을 왜 지움',3],['pes','그 말까지 인용해 둠',4]],
    [['old',x.fresh?'첫 글부터 출처가 설마 삼촌은 아니지?':'출처가 누구임. 너 지난번엔 삼촌이라며'],['author',x.fresh?'우리 삼촌은 야구도 안 봄':'이번엔 삼촌 아님',3],['ana','설마 이모부냐',4]],
    [['pes','초성만 던지면 댓글이 명단 다 써 줘서 좋겠다'],['author','그 명단에 있는지 없는지 말 안 할 거임',3],['old','이미 다섯 명 지웠다가 다시 적었음',4]],
    [['liv','실명 안 적는 이유가 뭐임?'],['author','이름 적으면 내일부터 계속 소식 물어보잖아',3],['liv','오늘부터 물어보려고 왔는데',4]],
    [['pes','출처는 공개 못 하고 댓글은 계속 보네'],['author','누가 내 얘기 하나 하고',3],['pes','내가 계속할 거니까 가지 마라',4]],
    [['ana',`${code}만 두고 가면 나중에 누구였다고 해도 맞겠네`],['author','내일 이름까지 쓴다니까',3],['old','다들 들었지? 내일 여기 다시 오는 거다',4]],
    [['old','쪽지 좀 봐 줘'],['author','이름 알려 달라는 쪽지만 몇 개인데',3],['old','아니 너 원정 버스 같이 탈 거냐고',4]],
    [['pes','선수 본인도 이 글 보고 궁금하겠다'],['author','선수는 아는 거 아니야?',3],['liv','우리 말대로면 선수는 한 달에 다섯 번 이사해야 돼',4]],
    [['liv','친구한테 보여 줬더니 출처 물어봄'],['author','그래서 뭐랬음?',3],['liv','너랑 친하다고 했음',4]]
  ]);
  if(!y&&r()<.45)challenge.push(galPick(r,[
    ['anon','그래서 방금 올라온 같은 내용 글도 너냐. 출처가 왜 서로임?'],
    ['anon','한 줄 쓰고 간다더니 답글 쓰느라 야근하네'],
    ['anon','혹시 관계자면 내일 구내식당 메뉴부터 맞혀 봐'],
    ['anon','초성 검색 한번 했더니 추천 검색어가 다 바뀜']
  ]));
  const old=x.past;
  if(old){
    const year=dobj(old.d).y;
    const which=`${year===dobj(q.d).y?'':year+'년 '}${dsh(old.d)}${old.name===q.nm?'':' '+old.name} 건`, idx=guesses.length+challenge.length;
    const [line,back]=x.old!=null?[`${which} 틀렸던 ${galTipName(old.by)} 아니냐. 닉만 바꿔서 왔지`,'다른 사람임. 그분은 나도 정정 글 기다렸어']:
      old.k==='hit'?[`${which} 맞힌 사람이잖아. 알림 켜고 왔다`,'그때 그렇게 못 믿겠다더니 이제는 기다리냐 ㅋㅋ']:
      old.k==='miss'?[`${which} 틀려서 썰자이라고 불린 거 기억 안 남?`,'기억함. 그래서 닉 그대로 와서 쓰잖아']:
        [`${which} 아직 확인 안 끝난 거 아님?`,'그때도 확인 안 된 건 안 됐다고 적어 놨어'];
    challenge.push(['liv',line],['author',back,idx]);
  }
  const intro=x.old!=null?`${galTipName(x.old)} 두 번 틀리고 안 보이길래 내가 씀. `:x.fresh?'눈팅하다 첫 글 씀. ':'';
  const tag=x.fresh?'[첫 썰]':q.fa?'[FA 썰]':galPick(r,['[썰]','[틀드썰]','[트레이드 썰]','[썰]']);
  // Some originals are just the initials. The report spells out what the
  // writer claimed in the body even when the headline is only three letters.
  const brief=galRng('short title',q.n)();
  const post=x.fresh||brief>.45?`${tag} ${raw}`:brief<.15?code:
    q.move?`${code} ${A}행 ${dsh(q.due)}까지`:q.look?`${A} 관심 명단에 ${code}`:`${A} → ${code} 문의`;
  const counter=y?'댓글에선 '+galTipQuoted(alt,'가')+(stay?' 잔류를 점쳤다. ':' 다른 구단을 지목했다. '):'';
  const body=`갤러리에서 ‘${writer}’ 닉네임을 쓰는 팬이 올린 글이다. ${counter}${q.move?'발표 시점까지 내건 주장이다.':'관심설일 뿐 이적이 결정됐다는 얘기는 없다.'} 아직 구단 확인은 없었다.`;
  const [u,v,w]=galTipTurn(q,[
    ['이거 출처 따라가 보면 결국 갤 글 하나 나오던데','그리고 저 글 댓글에 이 기사 떴다고 믿을 만하대','서로가 서로의 단독이네 ㅋㅋ'],
    [`누가 ${code} 옆에 선수 이름 넣어서 퍼 갔더라`,'거기 댓글 보니까 원글엔 이름도 있었다는데?','캡처한 사람이 댓글까지 긁어 갔음'],
    ['갤에선 기사 기다리고 있던데','기사는 갤 얘기 받아 적는 중이고','다 같이 여기서 오후까지 있겠네'],
    [`${writer} 이 사람 기자야?`,'갤러리에 글 올리는 사람임','어쩐지 댓글이 본문보다 길더라'],
    ['아침부터 여러 군데서 비슷한 얘기 도는 중','그 여러 군데를 같은 사람이 돌고 있는 거 아님?','아까 간 곳에도 네 댓글 있더라'],
    [`검색창에 ${code} 쳤더니 벌써 기사가 나오네`,'야 그거 지금 니가 댓글 쓰는 이 기사임','내가 첫 조회였나'],
    ['이 기사 보고 친구한테 들은 얘기라고 전해 줬는데','친구는 그럼 자기 지인피셜로 올리겠네','그래서 일단 여기 링크도 보내 줌'],
    ['기자님도 저 글에 댓글 하나 쓰셨을 듯','초성 하나만 더 달라고 하던 그분?','그건 나였는데'],
    [`왜 ${A} 팬들이 저 초성만 보면 이적이라고 하는지 알겠음`,'어느 팀 팬이든 자기한테 유리한 대로 읽음','방금 내가 그렇게 읽고 옴']
  ]);
  return galTipEdition(q,'blind',{blind:true,hm:8*60+38,title,body,post,head:'잡담',text:intro+hint,
    news:[['old',u],['ana',v,0],['pes',w,1],['source',q.move?'날짜까지 적었다. 그날 보자':q.look?'관심이라고 썼다. 합의란 단어 쓴 적 없음':'내가 쓴 건 문의까지임. 어디서 합의로 바뀐 거냐'],
      [y?'rival':'old',stay?'잔류에 건 거 나임. 내 댓글도 꼭 남겨 둬':y?`나는 ${C}라고 썼는데 내 쪽도 남겨 둬`:'그럼 제목 바꾸지 말고 두고 보자',3]],
    chat:[...guesses,...challenge],replies:first&&second?q.guesses.map(g=>[
      `${g.name} 얘기지?`,'초성 풀이는 내일 올릴게. 지금은 여기까지','다른 후보도 있잖아. 벌써 유니폼 주문하지 마']
    ):[['힌트 하나만 더 줘',q.pos?`${q.pos}. 여기까지. 내일 이름 적을게`:'내일 실명 적을 테니 딱 하루만 기다려','선수단 명단 가져와 봐. 지워 가면서 보면 금방임'],['일단 캡처해 둔다','그래 나도 해 놨음','다들 사진첩에 가족보다 이 글이 더 많겠다']]});
}
function galTipDecode(q){
  const [x,y]=q.picks, A=x.club||tnick(x.a), B=q.home||tnick(q.b), C=y&&(y.club||tnick(y.a));
  const p=q.nm, claim=q.move?`${dsh(q.due)}까지 ${A} 이적 발표`:q.look?`${A}의 영입 검토`:`${A}의 영입 문의`;
  const stay=galTipStay(q), clubs=A+(y?'·'+C:'');
  const prev=q.previous, same=prev?.a===x.a;
  const title=prev?`[썰 풀이] 다시 뜬 ‘${q.code}’, 또 ${p}… ${same?dsh(prev.d)+'에도 지목됐던 '+A:dsh(prev.d)+'엔 '+prev.club+', 이번엔 '+A}`:
    galPick(galRng('tip names',q.n),[
    `[썰 풀이] “${q.code}, ${p} 맞다” … ${clubs} 이름 나왔다`,
    `[썰 풀이] 어제의 초성 ‘${q.code}’, ${p} 이야기… 글쓴이가 지목한 ${A}`,
    `[썰 풀이] ${galTipQuoted(galTipName(x.by),'가')} 하루 만에 꺼낸 실명… ${p} ${A}행 소문`,
    `[썰 풀이] “${q.code} 말한 건 ${p}” … ${q.move?'발표 기한까지 내걸었다':q.look?'검토까지만 들었다는 게시자':'접촉설과 이적설 사이'}`
  ]);
  const body=`게시자 ${galTipQuoted(galTipName(x.by),'가')} ${q.fa?'원소속팀이 '+B+'인 FA':B} ${q.pos} ${newsJo(p,'를')} 지목했다. 주장은 ‘${claim}’이다. ${y?galTipName(y.by)+' 쪽은 '+(stay?C+' 잔류를 점쳤다. ':newsJo(C,'를')+' 지목했다. '):''}실명을 밝힌 쪽은 글쓴이다. 구단 발표로 받아들여선 안 된다.`;
  const t=q.move?'내가 날짜까지 쓴 건 맞음. 그때까지 기다려 봐.':q.look?'검토했다는 말임. 전화했는지 계약했는지 나한테 묻지 마.':'전화했다는 얘기임. 오피셜 임박으로 퍼간 사람은 제목 좀 바꿔라.';
  const msg=prev?[
    `${dsh(prev.d)}에 ${galTipName(prev.by)} 닉으로 올라온 글도 ${prev.club} 쪽 ${p} 얘기잖아. ${same?'그 글 날짜만 바꿔 온 거 아님?':'이번엔 왜 '+A+'임?'}`,
    same?'그 얘기만 들었으면 내가 어제 또 올렸겠냐. 이번 건 따로 들은 거임':`거긴 그때고. 이번에 들은 쪽은 ${A} 쪽임. 한 팀만 알아보냐`,
    prev.k==='miss'?'그때는 틀렸잖아. 이번엔 두 글 다 캡처해 둔다':prev.k==='hit'?'그때 맞은 걸로 이번 것까지 맞았다고 하진 마라':'그때도 확인 안 됐던 얘기잖아. 이번엔 끝까지 남아라'
  ]:galTipTurn(q,[
    ['어제 댓글에 이름 쓴 사람한테 왜 아무 말 안 했냐','맞힌 사람한테만 답글 안 달면 그게 답이잖아','어제 그래서 전부 답 안 했냐 ㅋㅋ'],
    ['일단 실명 깐 건 인정함','어제 원글 아직 있다. 나중에 거기서 보자','지우면 내가 손으로 다시 써 드림'],
    ['그럼 아까 퍼진 다른 이름은 대체 누가 쓴 거야','내가 쓴 건 초성뿐임','여기서 제일 신난 사람이 블로그로 옮긴 듯'],
    [`어제 다른 글에 ${p} 적었다가 추천 하나 받음`,'그걸 아직도 기억하네','내가 직접 눌렀거든'],
    ['어제 퇴근길에 혼자 정답까지 알아냈다','글 올렸으면 인정인데','단체방에 올리긴 했는데 다들 읽고 넘어감'],
    ['내가 제일 먼저 맞혔다고 생각했는데','어제 쪽지 보낸 사람이 더 빠르던데','그게 나였음'],
    [`어제 ${q.code} 물어본다고 내 동생한테까지 연락함`,'동생도 야구 봄?','아니 검색 잘함']
  ]);
  return galTipEdition(q,'decode',{d:q.d+1,hm:11*60+27,title,body,
    post:galTipTurn(q,[
      `${p} 맞다. 왜 다른 선수까지 짐 싸게 하냐`,`어제 ${q.code} 쓴 사람인데 ${p} 맞음`,`어제 초성 풀어 달라던 사람들아 ${p} 말한 거임`,
      `${q.code} 정답지 놓고 감. ${B} ${p}`,`${A} 얘기랑 같이 쓴 ${q.code} 있지? ${p} 맞음`,
      `딱 하루 지났다. ${q.code} = ${p}`,`내가 이름까지 적는다 ${p}`,`${p} 맞힌 사람들 어제 몇 시까지 여기 있었냐`]),text:`${claim}. ${t}`,
    chat:[['ana',msg[0]],['author',msg[1],0],['ana',msg[2],1],
      [y?'rival':'away',stay?`선수는 나랑 같네. ${B} 잔류라고 쓴 내 댓글도 남겨 줘`:y?`선수는 나랑 같네. 구단은 ${C} 맞다니까`:`우리 팀 ${p} 이름을 왜 너희가 먼저 풀어 줌?`],
      ['author',y?'그럼 먼저 틀린 사람이 글 하나 따로 쓰는 걸로':'너희가 적어 달라며',3]],
    news:[['away',`왜 ${p} 얘기를 맨날 타 팀 갤에서 먼저 보게 되는 건데`],
      ['ana','아직 구단이 풀어 준 게 아니라 쓴 사람이 해석해 준 거임',0],
      ['front','그걸 인용한 기사를 또 갤에서 퍼 가고',1],['opt',q.move?'발표일도 적었으면 일단 그날까지 보자':'어제부터 이적 확정인 줄 알았네'],
      ['away','믿고 싶은 줄만 읽지 마라 ㅋㅋ',3]],
    replies:[['이름 바꿔 적은 건 아니지?','초성 글 그대로 놨어. 같이 보자','어제 캡처랑 대조하러 간다'],['그래서 어디까지 확실함?',t,'단장 인터뷰 나올 때까지 난 기다림']]});
}

function galTipVerdict(q){
  const [x,y]=q.picks, [res,other]=q.res;
  const A=x.club||tnick(x.a), C=y&&(y.club||tnick(y.a)), p=q.nm, source=galTipName(x.by), r=galRng('reckoning',q.n);
  const hit=res.k==='hit', unsure=res.k==='unproven', contact=['contact','look'].includes(res.why);
  const tag=hit?'hit':unsure?'hold':'debunk';
  const claim=(a)=>q.move?`${dsh(q.due)}까지 ${a}행 발표`:q.look?`${a}의 영입 검토`:`${a}의 영입 문의`;
  const stay=galTipStay(q), home=q.home||tnick(q.b), stayed=q.fa&&res.to===q.b;
  const dest=q.toClub||tnick(res.to);
  const why=(s,a)=>s.why==='moved'?`${p}의 ${a}행이 발표됐다.`:
    s.why==='elsewhere'?(s.to===q.b?`${newsJo(p,'는')} 원소속팀 ${home}에 남았다.`:`실제 행선지는 ${dest}였다.`):
    s.why==='look'?`${newsJo(a,'가')} ${p} 영입을 검토한 사실이 확인됐다. 협상이 시작됐다는 뜻은 아니다.`:
    s.why==='contact'?`${a}에서 ${p} 영입을 타진한 사실이 확인됐다. 이적 성사와는 별개다.`:
    s.why==='late'?`게시자가 예고한 날까지 ${a}행 발표는 없었다.`:s.why==='unknown'?`${a}의 ${q.look?'검토':'접촉'} 여부를 확인할 근거는 나오지 않았다.`:
      `${a} 구단은 “${p} 영입을 ${q.look?'검토한':'문의한'} 사실이 없다”고 밝혔다.`;
  const result=contact&&res.to===x.a?`${p}의 ${A}행이 발표됐다. 원글은 ${q.look?'검토':'문의'}까지만 전했다.`:why(res,A);
  const quote=res.why==='denied'?galPick(r,[
    ` ${newsJo(p,'는')} “아침에 저보다 친구들이 먼저 새 팀을 알려 주더라고요”라며 웃었다.`,
    ` ${newsJo(p,'는')} “저랑 초성이 같은 동료부터 찾아봤어요”라고 말했다.`,
    ` ${newsJo(p,'는')} “제가 모르는 제 소식을 매일 읽고 있습니다”라고 했다.`,
    ` ${newsJo(p,'는')} “저희 집 단체방에도 누가 그 글을 올려 놨더라고요”라고 말했다.`
  ]):'';
  const both=stay?` 댓글에서 ${home} 잔류를 점친 ‘${galTipName(y.by)}’의 예측은 ${other.k==='hit'?'맞았다.':'빗나갔다.'}`:
    y?` ${galTipName(y.by)} 쪽은 ${newsJo(C,'를')} 지목했다. ${other.why==='elsewhere'&&res.to===other.to&&res.why==='elsewhere'?'이쪽의 행선지 예측도 빗나갔다.':why(other,C)}`:'';
  const actual=contact&&res.to!=null&&res.to!==x.a&&res.to!==y?.a?
    (res.to===q.b?` 실제로는 ${home}에 남았다.`:` 실제 행선지는 ${dest}였다.`):'';
  const prev=q.previous, step=q.look?'검토':'문의';
  const title=contact&&res.to===x.a?`[검증] ${p} ${A}행… ${galTipQuoted(source,'가')} 앞서 전한 건 영입 ${q.look?'검토':'문의'}`:
    contact&&prev?`[검증] ${dsh(prev.d)}에도 거론된 ${p}, 이번엔 ${A}의 영입 ${step} 확인`:
    contact?galTipTurn(q,[
      `[검증] ${p} 영입을 ${step}한 ${A}… ${dsh(q.d)}에 먼저 나온 초성 ‘${q.code}’`,
      `[검증] ${A}, ${p} 영입 ${step}는 맞았다… ‘이적 확정’은 어디서?`,
      `[검증] ${p} 관련 글 다시 보니… ${galTipQuoted(source,'가')} 전한 ${A}의 영입 ${step} 확인`,
      `[검증] ${A}·${p}, 어디까지 사실일까… 확인된 건 영입 ${step}`,
      `[검증] 게시판 달군 ‘${q.code}’, ${A}의 ${p} 영입 ${step} 사실로`
    ]):
    hit?`초성부터 맞힌 ‘${source}’… ${p}, ${galRo(A)} 간다`:
    unsure?`[확인 중] ${A}·${p} 관심설, 아직 근거 부족`:
    res.why==='denied'?galTipTurn(q,[
      `${A}, ${p} 영입설 부인 “${q.look?'검토한':'문의한'} 적 없다”`,
      `“${step}한 사실 없다” … ${p} 관련 소문에 선 그은 ${A}`,
      `‘${q.code}’로 시작된 ${p} 소문… ${newsJo(A,'는')} 영입 ${step} 부인`,
      `${newsJo(p,'를')} ${A}에서? ${step} 단계부터 사실과 달랐다`,
      `${A}, ‘${source}’의 ${p} 영입 ${step} 주장 부인`
    ]):
    stayed?`${p}, 원소속팀 ${home} 잔류… ${stay?'이적설에 반박한 ‘'+galTipName(y.by)+'’ 적중':A+'행 예측 빗나가'}`:
    res.why==='elsewhere'?`${p} 행선지 빗나간 ‘${source}’… ${dest}행 발표`:
      `‘${dsh(q.due)}까지 발표’라던 ${p}의 ${A}행, 예고일 지나`;
  let post,text,chat,news,replies;
  if(hit){
    post=contact?galPick(r,[
      `내가 ${p} 관심이라 했지 이적 확정이라 했냐`,
      `아까 ${q.code} 썰자이라고 한 사람 기사 보고 와라`,
      `${p} 건 원글 찾았다. ${A} 이름 누가 먼저 썼냐`,
      `${q.code} 못 믿겠다고 했던 사람들 지금은 어디 감`
    ]):`${q.code} 원글 성지순례 열었다. 어제 안 온다던 사람들 줄 서`;
    text=contact&&prev?`${dsh(prev.d)} 글하고 ${dsh(q.d)} 글을 붙여서 봐. 이번에 맞힌 건 ${A} 쪽 영입 ${step}임.`:
      contact?galTipTurn(q,[
        `${step}까지만 썼다. 계약 기간이랑 등번호 적어 놓은 댓글은 나도 처음 봄.`,
        '이적 확정이라고 퍼간 사람은 따로 있는데 나한테 왜 그래. 원글부터 보고 와.',
        `아까 내 글 저장했다던 사람, 오늘 기사까지 붙여서 올려 줘. 나도 ${p} 어디 갈지는 모름.`,
        `${dsh(q.d)}에 ${A} 얘기 했을 때 왜 웃었냐. 기사 뜨니까 다들 알고 있었다네.`,
        `오피셜이라는 네 글 출처가 나더라. 내 출처가 네 글 보고 협상 끝났냐고 물어봄.`,
        `나는 ${step} 한마디 썼는데 왜 남의 팀 라인업 짠 책임까지 내가 져야 됨?`
      ]):'초성 올린 날짜부터 봐라. 오늘도 찍은 거라고 할 거임?';
    const L=galPick(r,[
      ['이건 인정. 그럼 다음 소식은 누구냐','아까까진 다시는 내 글 안 본다며','그건 검증을 위한 압박이었음'],
      ['성지순례 왔습니다. 이번 주말에 비 옵니까?','나 야구 쪽만 안다고','야구장에 비 오냐고'],
      ['글 보고 왔다. 혹시 우리 선발 한 명 소식은 없냐','내가 지금 단장이냐','내가 봐선 단장보다 여기 자주 옴']
    ]);
    chat=[['away',L[0]],['author',L[1],0],['away',L[2],1],
      ['ana',contact?'원글엔 영입 관심만 적혀 있네':'사진첩 확인했는데 처음부터 초성은 그대로였음'],
      [y?'rival':'front',y?other.k==='hit'?'우리 둘 다 맞았잖아. 관심이 한 팀만 있나':other.k==='miss'?'이번에는 내가 틀렸다. 원글 안 지울게':'내 쪽은 아직 확인 중임':'한 번 맞았다고 다음부터 무조건 믿지는 말자',3]];
    news=[['ana',contact?'관심설 적중이랑 이적 적중은 칸을 나눠야지':'처음에 저 초성만 보고 이름 맞힌 사람도 대단하다'],
      ['away','그럼 어제 안 믿는다고 쓴 내 댓글은 누구한테 지워 달라 함?',0],['source','늦었음. 이미 읽었어',1],
      ['opt','다음 글 알림은 어디서 켬?'],['front','다음에는 또 틀릴 수 있으니까 알아서 걸러 들어라',3]];
    replies=[['이제부터 무조건 믿는다','다음에 틀리면 이 댓글이 제일 무서움','그걸 이제 알았냐 ㅋㅋ'],['이번 건 인정. 다음 소식은?','있었으면 이 글 쓰기 전에 풀었지','맞히자마자 출근시키는 거 봐']];
  }else if(unsure){
    post=`${p} 얘기는 아직 모르는 거지 왜 벌써 틀렸대`;text='기사도 확인 안 됐다고만 썼어. 나도 더 알아보고 올게.';
    chat=[['away','확인 안 된 걸 왜 먼저 적음?'],['author','확인되면 뉴스에 나오지 그게 썰이냐',0],['ana','둘 다 맞아서 더 답답함',1],
      ['front','며칠 더 지나면 또 원글 끌어올릴 거다'],['author','그땐 나도 알았으면 좋겠네',3]];
    news=[['front','확인이 안 되는 걸로 기사 쓰는 게 맞냐'],['opt','적어도 확정이라고 퍼뜨린 글은 정리되겠지',0],['away','방금 또 다른 데서 퍼 왔던데',1]];
    replies=[['근거 더 나오면 알려 줘','나도 다음 기사 기다리는 중','서로 기사 기다리면 기사는 누가 쓰냐'],['확인될 때까지 보류하자','일단 그래 줘','내가 제일 궁금해져 버렸네']];
  }else{
    post=galPick(r,[`${p} 썰 쓴 사람임. 썰자이라고 부르는 건 좀 억울한데`,`${q.code} 내 글 끌어올린 사람 봐라. 이번 건 틀렸음`,`닉 그대로 왔다. ${p} 건은 내가 잘못 들음`]);
    const correction=res.why==='denied'?`${A} 쪽에서 ${q.look?'검토한':'물어본'} 적도 없다더라.`:
      stayed?`방금 ${home} 잔류로 떴네.`:res.why==='elsewhere'?`방금 ${dest} 쪽으로 떴네.`:'날짜까지 적었는데 발표 안 났네.';
    text=`내가 적은 건 ${claim(A)}. ${correction} 정정함. 원글은 안 지울게.`;
    const L=galPick(r,[
      [`${source} 이제 썰쟁이 아니고 썰자이네 ㅋㅋ`,'어떻게 틀릴 때만 닉을 정확히 기억하냐','맞힌 날은 내가 먼저 사과 글 쓰겠음'],
      ['썰자이님 이번엔 어느 쪽에서 잘못 들었나요','말투 정중한 게 더 아프다 ㅋㅋ','원글 베스트 댓글도 같이 보시죠'],
      [`이거 하나 믿고 우리 팀 ${q.fa?'보호':'교환'} 명단까지 적었는데 썰자이였네`,'그건 나도 말렸잖아','열심히 쓴 거 아까우니까 너라도 읽어라']
    ]);
    const fact=res.why==='denied'?'구단이 직접 부인했잖아. 이건 틀린 게 맞지':'문의했다고 썼으면 몰라. 날짜까지 박았잖아';
    chat=[['away',L[0]],['author',L[1],0],['away',L[2],1],['ana',fact],
      [y?'rival':'old',y?other.k==='hit'?(stay?'내가 잔류라니까. 다들 내 댓글 추천은 왜 지금 누름?':`내가 ${C} 쪽이라 그랬지. 원글 댓글 다시 봐`):other.k==='miss'?'나도 틀렸어. 둘이 나란히 박제됐더라':'내 쪽은 아직 확인 중임. 한꺼번에 묶지 마라':'틀린 건 맞아도 일부러 지어냈다는 증거는 없잖아',3],
      ['author','변명 안 함. 대신 다른 사람이 퍼가면서 붙인 말까지 내 말로 쓰진 마',4]];
    news=[['front',`${source} 예전 글까지 지금 끌어올리는 중이던데`],
      ['opt','잘못 들은 거랑 거짓말한 건 다르잖아',0],['away',fact,1],
      ['source','그래서 정정 글도 올렸다. 그것도 같이 퍼가 줘'],['ana','이상하게 정정 글만 조회 수가 낮더라',3]];
    replies=[['원글 캡처랑 대조해 봄. 이번엔 틀렸네','ㅇㅇ 이건 인정. 정정 글도 캡처 좀 해 줘','그 두 개 붙여서 올리러 간다'],['다음에도 닉 그대로 올 거지?','약속함. 맞히는 날엔 네가 와라','둘 다 여기서 기다린다']];
  }
  return galTipEdition(q,tag,{d:q.rd,hm:19*60+5,title,body:`${dsh(q.d)} ‘${source}’의 제보는 ${claim(A)}였다. ${result}${both}${actual}${quote}`,post,text,chat,news,replies});
}
function galTipEditions(before=Infinity){
  const out=[];
  for(const q of galTips(before)){
    out.push(galTipBlind(q));
    if(q.d+1<=G.day&&q.d+1<before)out.push(galTipDecode(q));
    if(q.res&&q.rd<=G.day&&q.rd<before)out.push(galTipVerdict(q));
  }
  return out;
}
