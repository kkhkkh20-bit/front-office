/* First regular-season meeting after a trade. Team logs cover every club.
   Individual lines are only reported for players found on the correct side
   of a matching, unambiguous box score. The old post is the quote source. */
function galFirstMeeting(q,before){
  const rows=galTl(q.a);
  // A game on the transfer date could have been played before or after it.
  // Without reliable ordering we cannot identify the first meeting.
  const row=rows.find(g=>g[4]===q.b&&g[5]>=q.d&&g[5]>=G.cal.open);
  if(!row)return null;
  const [sign,h,s,home,,d]=row;
  if(d===q.d||d>=before||d>G.day||d<G.day-5||d>G.cal.end||
    ![d,h,s].every(n=>Number.isInteger(n)&&n>=0)||Math.sign(h-s)!==sign)return null;
  const dh=rows.filter(g=>g[4]===q.b&&g[5]===d).length>1;
  return {sign,h,s,d,home:!!home,dh};
}
function galMeetingPlayer(q,g){
  const home=g.home?q.a:q.b, road=g.home?q.b:q.a;
  const boxes=(G.games||[]).filter(b=>b.day===g.d&&b.home===home&&b.away===road&&
    b.hs===(g.home?g.h:g.s)&&b.as===(g.home?g.s:g.h)&&(!g.dh||b.dh===1));
  if(boxes.length!==1||!boxes[0].box)return null;
  const box=boxes[0].box, options=[];
  for(const s of q.sides.slice(0,2)){
    const club=box[s.tid===home?'h':'a'];
    for(const p of s.players){
      const from=s.tid===q.a?q.b:q.a;
      if(p.from!==from)continue;
      const bat=club?.bat?.find(x=>x.id===p.id), pit=club?.pit?.find(x=>x.id===p.id);
      if(bat&&[bat.ab,bat.h,bat.hr].every(n=>Number.isInteger(n)&&n>=0)&&bat.ab>=bat.h&&bat.h>=bat.hr&&bat.ab>0){
        const stat=`${bat.ab}타수 ${bat.h}안타`+(bat.hr?' '+bat.hr+'홈런':'');
        options.push({...p,stat,tid:s.tid,score:bat.h+bat.hr*5});
      }else if(pit&&Number.isInteger(pit.outs)&&pit.outs>0&&Number.isInteger(pit.r)&&pit.r>=0){
        const stat=`아웃 ${pit.outs}개, ${pit.r?pit.r+'실점':'무실점'}`;
        options.push({...p,stat,tid:s.tid,score:pit.r===0?Math.min(pit.outs,5):1});
      }
    }
  }
  return options.sort((a,b)=>b.score-a.score)[0]||null;
}
function galMeetingEdition(q,g,original){
  const a=tnick(q.a), b=tnick(q.b), p=galMeetingPlayer(q,g);
  const score=`${a} ${g.h}:${g.s} ${b}`, win=g.sign>0?a:g.sign<0?b:null;
  const thread=original.thread, old=thread.cm[0], who=old.nick, r=galRng('reunion',q.id);
  const time=`${dsh(q.d)} 트레이드 이후 첫 정규시즌 맞대결${g.dh?'(더블헤더 1차전)':''}`;
  const subject=p?`${tnick(p.tid)} 소속으로 친정팀을 만난 ${newsJo(p.name,'는')} ${newsJo(p.stat,'를')} 기록했다.`:'';
  const title=p?`친정팀 만난 ${p.name}, ${p.stat}… ${score}`:
    win?`${q.nm} 트레이드 후 첫 맞대결… ${a}·${b}, ${win}의 ${Math.max(g.h,g.s)}:${Math.min(g.h,g.s)} 승리`:
    `${q.nm} 트레이드 후 처음 만난 ${a}·${b}… ${g.h}:${g.s} 무승부`;
  const body=`${time}. ${score}. ${subject} 두 구단 팬들은 거래 당일 주고받은 댓글을 다시 꺼냈다.`.replace(/  +/g,' ');
  const post=galPick(r,[
    `[끌올] ${q.nm} 틀드 날 첫 맞대결 때 보자던 사람 나와 봐`,
    `${who} 아직 여기 있지? ${q.nm} 트레이드 날 쓴 댓글 찾음`,
    `${a} ${b} 틀드 재평가한다던 날이 오늘이네`
  ]);
  const text=`“${old.t}” 이거 네가 쓴 거 맞지? ${score}. ${p?p.name+' 기록도 봤냐. ':''}오늘도 같은 생각임?`;
  const [x,y,z]=!win?['둘 다 못 이겼으니까 둘 다 손해지','저번엔 양쪽 다 이득이라며','둘 다 마음에 안 들면 되돌리든가. 우린 싫음']:
    g.sign>0?galPick(r,[
      ['그걸 여태 들고 있었냐','검색하면 한 번에 나옴. 네가 매일 써서','검색어 좀 알려 줘. 먼저 지울 게 있어'],
      ['딱 한 경기로 어떻게 판단함?','처음 붙는 날 여기 모이자며','모이자고만 했지 결론 내자고는 안 함'],
      ['난 시즌 끝나고 보자고 한 쪽인데','저기 네 닉네임으로 적혀 있잖아','그때 내 의견하고 지금 내 의견은 다름']
    ]):galPick(r,[
      ['맞아. 근데 너희가 지고도 이걸 올려 줘?','이겼을 때만 온다고 하길래','이렇게 성실하면 우리도 당황스럽지'],
      ['오늘은 내가 옛날 글 올릴 차례였는데','우리 글이니까 내가 올림','그럼 아래 내가 쓴 댓글도 베스트로 보내 줘'],
      ['덕분에 내 댓글 또 추천 받네','왜 하필 오늘 찾아왔나 후회 중임','내일도 추천하러 옴']
    ]);
  const note=p?`${p.name} ${p.stat}. 이것만 가지고 거래 전체를 평가한다고?`:
    '근데 팀이 이긴 거랑 트레이드 이긴 거랑 오늘부터 같은 거임?';
  const back=win?`${win} 쪽에선 일단 오늘까지 같다고 하기로 함`:'오늘은 비겼으니까 다음에 결정하자고 할 게 뻔함';
  return galDeskEdition({...q,pid:p?.id??null},'reunion',{d:g.d,hm:22*60+4,k:'경기',c:'game',o:'라이벌 노트',
    debate:'거래 평가',author:thread.w,head:'잡담',title,body,post,text,
    chat:[['away',x],['author',y,0],['away',z,1],['ana',note],['front',back,3],['author','다음에 또 꺼내게 이 글도 남겨 둠',4]],
    news:[['front',note],['opt',back,0],['away','양쪽이 예전 글 주소를 외워서 오는 게 제일 웃김'],
      ['ana','검색어 추천에 선수 이름보다 상대 팀 팬 닉네임이 먼저 보임',2]],
    replies:[['그때 쓴 댓글 또 있냐','선수는 팀이 바뀌었는데 저 사람은 아직 여기 있음','너도 그대로 있잖아'],
      ['틀드 평가는 시즌 끝나고 하자','그때도 이 글 다시 올릴 거임','알았어 시즌 끝나고 이 두 댓글까지 같이 올려']]});
}
