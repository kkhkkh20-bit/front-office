/* ===== 야구 갤러리 뻘글층 (owner 12-08b): "그냥 야구갤러리처럼 의미 없는 뻘글부터, 하나의 게시판을 가상으로 그대로 돌려" =====
   One living league-wide board: dozens of posts per day from every club's fans, ~60% filler (점심·퇴근·날씨·ㅋㅋ 1줄·무지성 질문·기만·
   가벼운 놀리기·고닉 저격) and ~40% light baseball talk (today's matchup, results from G.sea.tl, players from real rosters).
   Volume follows the calendar: game days and event days are busy, the off-season is quiet and more filler.
   Read-only: every pick comes from withRng(rngHash('gal','nz',...)) via galRng (zero main-RNG draws), nothing is stored in G;
   galPosts caches the result per day/state. Fictional writers only (ㅇㅇ+IP 유동 or the per-club 고닉 from galNick); no real people,
   brands, politics or slurs; swearing stays at a rare ㅅㅂ. */
const GALN_FILL=[
  ['잡담',['점심 뭐 먹지','점심 메뉴 골라줘','국밥 vs 돈까스'],['ㅈㄱㄴ','고민하다 점심시간 끝나겠다',''],['국밥이지','돈까스 ㄱ','그냥 굶어','편의점 도시락','김밥 ㄱ'],'day'],
  ['잡담',['아 퇴근하고 싶다','퇴근까지 {N}시간','집 가고 싶다'],['','{H}시인데 벌써 집 가고 싶음'],['나도','ㄹㅇ','출근한 지 얼마나 됐다고','칼퇴 기원'],'work'],
  ['잡담',['오늘 날씨 뭐냐','날씨 미쳤네'],['{W}'],['ㄹㅇ','밖에 나가기 싫다','우산 챙겨라'],''],
  ['잡담',['잠 안 옴','왜 잠이 안 오냐','불면증 갤러 있냐'],['야구 생각하다 새벽 됨','내일 출근인데 큰일'],['자라','나도 못 잠','ㅋㅋ 동지','폰 내려놔'],'night'],
  ['잡담',['야구 없는 날 너무 심심하다','오늘 경기 없냐','내일까지 어떻게 기다리냐'],['ㅈㄱㄴ','하이라이트나 돌려봐야지'],['ㄹㅇ','재방송 보는 중','내일까지 버텨'],'nogame'],
  ['짤',['짤 하나 투척','이 짤 뭐냐 ㅋㅋ','오늘의 짤'],['(대충 {T} 마스코트가 춤추는 짤)','(대충 덕아웃에서 해바라기씨 뿌리는 짤)','(대충 관중석에서 졸고 있는 사람 짤)'],['ㅋㅋㅋㅋㅋ','이거 어디서 구함','저장','개추'],''],
  ['잡담',['ㅋㅋㅋㅋㅋㅋ','ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ','ㅎㅎ','아','ㅇㅇ'],[''],['?','뭐임','ㅋㅋ','왜 웃음'],''],
  ['잡담',['갤 왜 이렇게 조용함','갤 망했냐','아무도 없냐'],['','심심한 사람 댓글 ㄱ'],['ㅇㅇ 있음','여기','눈팅 중','다들 일하는 중'],''],
  ['잡담',['치킨 시킴','야식 시켰다','반반 시켰다'],['야구 보면서 먹을 거','다이어트는 내일부터'],['부럽다','나도 시킨다','살 찐다','반반이 근본'],'eve'],
  ['잡담',['개념글 가고 싶다','추천 좀 눌러주라','개념글 한 번만 가보자'],['ㅈㄱㄴ','소원임'],['비추','ㅋㅋ 구걸 ㄴ','일단 추천','어림도 없지'],''],
  ['잡담',['응원가 하루 종일 흥얼거림','{P} 응원가 중독됨'],['회사에서 흥얼거리다 걸림','머릿속에서 안 나감'],['ㅋㅋㅋㅋ','그거 ㄹㅇ 중독성 있음','나도 그럼'],''],
  ['질문',['{T} 유니폼 사이즈 질문','유니폼 사이즈 어떻게 고름?'],['평소 L 입는데 유니폼도 L이면 됨?','한 치수 크게 사야 함?'],['한 치수 크게','정사이즈 ㄱ','입어보고 사라'],''],
  ['질문',['직관 처음 가는데 뭐 챙김?','직관 가는 법 알려줘','{T} 홈구장 자리 추천 좀'],['혼자 가도 괜찮음?','외야 자리 괜찮냐'],['응원석 ㄱ','방석 챙겨','혼자 가도 됨','외야 ㄱㅊ'],''],
  ['잡담',['방금 {O}팬 친구한테 놀림받음','{O}팬들 요즘 뭐하냐 ㅋㅋ','{O} 갤러들 오늘 왜 조용함 ㅋㅋ'],['','다음에 갚아준다'],['ㅋㅋㅋ','참아라','그쪽도 할 말 많을걸'],'mock'],
  ['잡담',['기만) 오늘 연차 씀','기만) 오늘 칼퇴함','기만) 시즌권 샀다'],[''],['부럽다','신고함','ㅂㄷㅂㄷ','기만 ㄴ'],''],
  ['질문',['무지성 질문) 야구공 몇 g임?','무지성 질문) 투수는 왜 안 침?','무지성 질문) 파울은 왜 스트라이크임?'],['ㅈㄱㄴ'],['검색 좀 해라','그거 ㄹㅇ 궁금했음','ㅋㅋ 무지성 인정'],''],
  ['잡담',['{T} 팬 출석 ㄱㄱ','{H}시 출석','출첵'],[''],['출','ㅊ','출첵','ㅇㅇ'],''],
  ['잡담',['{G} 요즘 왜 안 보임','{G} 또 분석글 쓰냐 ㅋㅋ','{G} 글 또 개념글 감'],['','고닉 저격 아님 ㅋㅋ'],['저격 ㄴ','ㅋㅋㅋ','본인 등판 기다림'],'snipe'],
  ['잡담',['야구 보다가 라면 불었다','라면 끓이다 홈런 놓침'],[''],['ㅋㅋㅋㅋ','국룰','다시 끓여'],''],
  ['잡담',['회사에서 몰래 문자중계 보는 중','팀장 옆에서 중계 봄'],[''],['걸린다','ㅋㅋ 용자','나도'],'day'],
  ['잡담',['주말에 뭐 하냐 다들','이번 주말 직관 감?'],[''],['집','직관 감','일함 ㅠ'],'wkend'],
  ['잡담',['헬스 가기 싫다','운동 가야 되는데'],[''],['가라','오늘은 쉬어','ㄹㅇ'],'eve'],
  ['잡담',['오늘 꿈에 {P} 나옴','꿈에서 {T} 우승함'],['','깨고 나서 허무함'],['ㅋㅋㅋ','예지몽','정신 차려'],'morn'],
  ['잡담',['ㅅㅂ 버스 놓침','아 ㅅㅂ 지갑 두고 옴'],[''],['ㅋㅋ','저런','힘내라'],'rare'],
  ['잡담',['편의점 신상 먹어봤는데 별로','새로 생긴 분식집 맛있더라'],[''],['ㅇㅋ','어디임','안 궁금함'],''],
  ['잡담',['내일 월요일인 거 실화냐','주말 순삭'],[''],['ㅠㅠ','ㄹㅇ','시간 빠르다'],'sun'],
  ['잡담',['벌써 금요일이네','불금이다'],[''],['ㄹㅇ','시간 빠르다','난 주말 출근 ㅠ'],'fri'],
  ['질문',['이 갤 평균 연령 몇 살임?','갤러들 다 직장인임?'],[''],['30대','학생 있음','비밀','늙었다'],''],
  ['잡담',['비 온다','우산 안 챙겼는데'],[''],['ㅠ','뛰어','우취 각?'],'rain'],
  ['잡담',['야구 언제 하냐','개막까지 D-{D}','개막 기다리는 중'],['','스토브리그 너무 길다'],['ㄹㅇ','버텨','하이라이트 돌려봐'],'off'],
  ['잡담',['겨울엔 뭐 하고 사냐','작년 하이라이트 돌려보는 중','야구 금단증상 옴'],[''],['나도','농구 봐','ㅋㅋ 똑같네'],'off']];
const GALN_BALL=[
  ['질문',['{P} 요즘 폼 어떰?','{P} 요즘 어떰'],['','못 봐서 궁금함'],['괜찮음','별로','그럭저럭','기록 봐라'],''],
  ['질문',['오늘 {T} 선발 누구냐','오늘 라인업 나왔냐'],['ㅈㄱㄴ'],['검색 좀','아직','곧 나옴'],'game'],
  ['잡담',['오늘 {T} vs {X} 누가 이김?','오늘 {X}전 몇 점 날 듯?'],['','예상 ㄱㄱ'],['{T} 승','{X} 승','우취','5:3'],'game'],
  ['잡담',['{T} 불펜 진짜 답 없다','{T} 수비 왜 이럼','{T} 타선 너무 조용하다'],['','한숨만 나온다'],['ㄹㅇ','아직 시즌 초반임','그래도 작년보단 나음'],'season'],
  ['분석',['{P} 타순 올려야 한다 봄','{P} 기용 이상하지 않냐'],['','감독 생각이 궁금함'],['ㅇㅈ','반박시 니말맞','3줄요약 좀','기록 보고 얘기해라'],'season'],
  ['잡담',['{Q} 우리 팀 오면 좋겠다','{Q} 저 선수 누구냐 처음 봄'],[''],['꿈 깨','그 팀이 안 줌','ㅋㅋ'],''],
  ['질문',['타율 3할이면 잘하는 거임?','방어율 3점대면 괜찮은 거냐'],[''],['잘하는 거임','리그 평균 봐야 함','ㅇㅇ'],''],
  ['잡담',['{T} 응원 분위기 좋더라','{T} 홈구장 먹거리 추천'],[''],['ㄹㅇ','순대 ㄱ','응원석 최고'],''],
  ['잡담',['{T} 이번 주 일정 빡세네','다음 주 {X} 3연전이네'],[''],['위닝 가자','스윕 각','ㄷㄷ'],'season'],
  ['잡담',['스토브리그 누구 잡을 것 같음?','{T} 이번 겨울 보강 어디부터 해야 함'],[''],['투수','포수','돈 없음 ㅋㅋ'],'off'],
  ['잡담',['올해 {T} 몇 위 할 듯?','{T} 가을야구 가냐'],[''],['간다','못 감','중위권','희망회로 ㄴ'],'']];
const GALN_WIN=[['이겼다 ㅋㅋㅋㅋ','오늘 {X} 상대로 {RS}점 ㅋㅋ','이 맛에 야구 본다','{T} 승리 기념 출석'],['ㅋㅋㅋㅋ','개좋다','내일도 이기자','{X}팬들 조용하네 ㅋㅋ']];
const GALN_LOSS=[['졌네','아 ㅅㅂ 또 짐','{RA}점 준 거 실화냐','내일은 이기겠지','오늘 경기 3줄요약 좀'],['ㅠㅠ','그럴 수 있지','보다가 껐다','반박시 니말맞']];
const GALN_SHORT=['ㅇㅇ','ㄹㅇ','ㅋㅋㅋ','ㅋㅋㅋㅋㅋㅋ','반박시 니말맞','3줄요약 좀','개추','ㄴㄴ','ㅇㅈ','?','??','ㄱㅊ','ㅠㅠ','이게 맞냐','갤 수준 ㅋㅋ','어그로 ㄴ','출첵','ㄷㄷ','아님','일단 추천','뭐래','팝콘 각'];
const GALN_FIGHT=[
  ['{A}팬 또 왔네 ㅋㅋ','니네 순위나 보고 와라','순위 얘기 나오면 할 말 없지? ㅋㅋ','작년 얘기는 왜 안 함 ㅋㅋ'],
  ['분석 또 틀렸네 ㅋㅋ','시즌 끝나고 얘기하자','저번에도 그 말 했잖아','ㅇㅇ 니 말 다 맞음 됐냐'],
  ['니 팀 불펜이나 걱정해라','우리 불펜 요즘 괜찮거든?','어제 경기 보고도 그 말 나옴? ㅋㅋ','그건 수비 탓이지'],
  ['{A} 갤러들 오늘 발작하겠네','발작은 니가 하는 중인데','ㅋㅋ 긁혔네','긁힌 건 너고'],
  ['{A}는 올해도 안 됨','니네보단 위일걸','내기할래?','ㅇㅋ 시즌 끝나고 보자']];
const GALN_STOP=['둘 다 그만 좀 해라','싸우지 마라 ㅋㅋ','팝콘 각','또 시작이네','고닉끼리 싸움 났다 ㅋㅋ'];
const galnFill=(s,v)=>String(s).replace(/\{(\w+)\}/g,(m,k)=>v[k]??'');
/* 하루 글 수: 경기일·이벤트일은 북적, 비시즌은 한산(뻘글 비율도 높다) */
function galnVol(d){ const c=G.cal; if(!c)return {n:10,fill:.75,game:false};
  const game=d>=c.open&&d<=c.end&&((c.sched&&c.sched[d])||[]).length>0, seas=d>=c.open&&d<=c.end, post=d>c.end&&!!G.ps&&d<=c.end+30, pre=d<c.open&&d>=(c.camp??c.open-60);
  let n=game?40:seas?24:post?38:pre?18:12; const ev=(G.wire||[]).slice(0,80).filter(w=>w.d===d).length+3*(G.lgTrades||[]).filter(x=>x.d===d).length; n+=Math.min(12,ev*2);
  return {n,fill:seas||post?.7:.78,game,seas,off:!seas&&!post}; }
/* 시간대: 경기일은 저녁, 평소는 점심·퇴근·새벽 */
function galnHour(r,tag,game){ if(tag==='day')return 11+Math.floor(r()*3); if(tag==='work')return 15+Math.floor(r()*3); if(tag==='eve')return 19+Math.floor(r()*4); if(tag==='night')return [0,1,2,3][Math.floor(r()*4)]; if(tag==='morn')return 7+Math.floor(r()*3);
  const W=game?[1,1,1,0,0,0,0,1,2,3,3,4,5,4,3,3,4,5,8,10,10,9,6,3]:[2,1,1,0,0,0,0,1,2,3,4,5,6,5,4,4,5,5,5,5,5,4,4,3]; let s=W.reduce((a,b)=>a+b,0)*r(); for(let h=0;h<24;h++){ s-=W[h]; if(s<0)return h; } return 21; }
function galnCond(tag,V,d){ if(!tag)return true; const o=dobj(d), m=o.m, wd=o.w;
  if(tag==='sun')return wd===0; if(tag==='fri')return wd===5; if(tag==='wkend')return wd===4||wd===5;
  return tag==='game'?V.game:tag==='nogame'?!V.game:tag==='season'?!!V.seas:tag==='off'?!!V.off:tag==='rain'?m>=6&&m<=8:tag==='rare'?true:true; }
/* 댓글: 짧은 체인 + 가끔 고닉 싸움 */
function galnCm(r,key,bank,v,n,hot,wtid){ const C=[], T=G.teams||[], pickT=()=>T.length?T[Math.floor(r()*T.length)].id:null;
  const anon=()=>{ const a=galAnon(r); a.tid=pickT(); return a; };
  for(let i=0;i<n;i++){ const own=bank.length&&r()<.45, t=galnFill(own?galPick(r,bank):galPick(r,GALN_SHORT),v), gk=r()<.18?GAL_P[Math.floor(r()*GAL_P.length)][0]:null, ttid=pickT(), w=gk?{nick:galNick(ttid,gk),tid:ttid}:anon(), like=Math.floor(r()*r()*(hot?90:30));
    C.push({nick:w.nick,tid:w.tid,t,like,dis:Math.floor(r()*like*.3),cat:'mix',ago:Math.floor(r()*240),gonik:gk||undefined}); }
  if(T.length>1&&r()<(hot?.5:.16)){ const F=galPick(r,GALN_FIGHT), a=pickT(); let b=pickT(); if(b===a)b=T[(T.findIndex(x=>x.id===a)+1)%T.length].id;
    const ka=GAL_P[Math.floor(r()*GAL_P.length)][0], kb=GAL_P[Math.floor(r()*GAL_P.length)][0], A={nick:galNick(a,ka),tid:a,k:ka}, B={nick:galNick(b,kb),tid:b,k:kb};
    const at=Math.min(C.length,Math.floor(r()*3)); F.forEach((s,i)=>{ const w=i%2?B:A; C.splice(at+i,0,{nick:w.nick,tid:w.tid,t:galnFill(s,{A:tnick(i%2?a:b)}),like:Math.floor(r()*25),dis:Math.floor(r()*20),cat:'mix',ago:Math.floor(r()*60),gonik:w.k,re:i>0,fight:1}); });
    C.splice(at+F.length,0,{...anon(),t:galPick(r,GALN_STOP),like:Math.floor(10+r()*40),dis:0,cat:'mix',ago:Math.floor(r()*50),re:true}); }
  const top=[...C].sort((x,y)=>y.like-x.like)[0]; if(top&&top.like>=25&&!top.re)top.best=true; return C; }
/* 하루치 뻘글·잡담: 시드(날짜·순번)로 같은 날은 같은 글 */
function galnDay(d){ const V=galnVol(d), T=G.teams||[]; if(!T.length)return []; const out=[];
  for(let i=0;i<V.n;i++){ const r=galRng('nz',d,i), wt=T[Math.floor(r()*T.length)].id, R=galRivalTid(wt), ot=R!=null&&r()<.5?R:T[Math.floor(r()*T.length)].id;
    const mu=V.game?((G.cal.sched[d]||[]).find(x=>x.includes(wt))):null, xt=mu?(mu[0]===wt?mu[1]:mu[0]):ot;
    const ps=playersOf(wt).filter(p=>!p.retired), qs=playersOf(ot).filter(p=>!p.retired), P=ps.length?ps[Math.floor(r()*ps.length)].name:'', Q=qs.length?qs[Math.floor(r()*qs.length)].name:'';
    const gk=r()<.22?GAL_P[Math.floor(r()*GAL_P.length)][0]:null, gt=T[Math.floor(r()*T.length)].id;
    const v={T:tnick(wt),O:tnick(ot===wt?(R??wt):ot),X:tnick(xt),P,Q,N:2+Math.floor(r()*7),H:0,W:galWeather(d),D:Math.max(1,(G.cal?G.cal.open:d)-d),G:galNick(gt,galPick(r,GAL_P)[0])};
    /* 지난 경기 결과가 있는 팀 팬은 결과 글부터 */
    const tl=((G.sea&&G.sea.tl)||[])[wt]||[], res=V.seas?tl.find(x=>x[5]===d):null; let head,title,body,bank,tag='',kind;
    if(res&&r()<.25){ const W=res[0]>0, S=W?GALN_WIN:GALN_LOSS; Object.assign(v,{RS:res[1],RA:res[2],X:tnick(res[4])}); head='잡담'; title=galPick(r,S[0]); body=''; bank=S[1]; tag='eve'; kind='ball'; }
    else { const fill=r()<V.fill; let L=(fill?GALN_FILL:GALN_BALL).filter(x=>galnCond(x[4],V,d)&&(x[4]!=='off'||V.off)&&(x[4]!=='rare'||r()<.3)&&(x[4]!=='nogame'||!V.game)); if(!L.length)L=GALN_FILL;
      const x=galPick(r,L); head=x[0]; title=galPick(r,x[1]); body=galPick(r,x[2]); bank=x[3]; tag=x[4]; kind=fill?'fill':'ball'; }
    const h=galnHour(r,['day','work','eve','night','morn'].includes(tag)?tag:'',V.game), mn=Math.floor(r()*60); v.H=h;
    const hot=r()<.035, id='nz'+d+':'+i, nc=hot?8+Math.floor(r()*8):Math.floor(r()*r()*9);
    const w=gk?{nick:galNick(wt,gk),gonik:gk,tid:wt}:{...galAnon(r),tid:wt};
    const views=Math.floor((hot?900:20)+r()*(hot?2400:480)), rec=hot?Math.floor(40+r()*90):Math.floor(r()*r()*14);
    out.push(galMk({id,d,hm:h*60+mn,head,tid:wt,op:tag==='mock'?ot:undefined,w,hot,views,rec,mood:'mix',title:galnFill(title,v),body:galnFill(body,v),nz:kind,cm:galnCm(r,id,bank,v,nc,hot,wt)})); }
  return out; }
/* 오늘 포함 사흘치 (오래된 날은 위에서 잘린다) */
function galNoise(days){ const out=[]; for(let d=G.day;d>=Math.max(0,G.day-(days??2));d--)out.push(...galnDay(d)); return out; }
