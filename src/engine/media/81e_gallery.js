/* ===== 야구 갤러리 (owner 12-08): 리그 갤러리 + 구단별 갤러리 =====
   Read-only view over real state (games with play-by-play, team logs, wire, injuries, stats, prices, rivalries, history, interviews).
   Posts are rebuilt from state, including the short-lived market records, and cached. Every random choice goes through
   withRng(rngHash('gal',...)), never the main RNG. Fan sentiment is only read (fanAdj); no gameplay effect.
   Board ids: 'lg' (league) or a club id. 말머리: GAL_HEADS. 고닉 personas: GAL_P (7 per club, nick fixed per club). */
const GAL_HEADS=['잡담','정보','뉴스','분석','질문','짤','불판'];
const GAL_P=[['ana','분석러'],['pes','염세 팬'],['opt','낙관론자'],['gmh','프런트 평론가'],['riv','타팀 팬'],['old','올드팬'],['liv','직관러']];
const GAL_NK={ana:[['스탯','세이버','기록지','숫자','타구속도'],['박사','계산기','덕후','장인','분석실']],pes:[['보살','한숨','체념','현타','탈갤예정'],['러','중독','봇','장인','맨']],
  opt:[['행복회로','긍정','희망','우승각','가을'],['요정','전도사','봇','러','맨']],gmh:[['프런트감시','단장저격','회의론','결과론'],['러','봇','단','장인']],
  riv:[['원정석','건너편','이웃집'],['팬','러','손님']],old:[['원년','올드','삐삐','테이프','노장'],['팬','아재','형님','고인물']],liv:[['직관','외야석','1루석','응원석','시즌권'],['러','요정','지킴이','개근러']]};
/* seeded stream: randomness comes from withRng(rngHash(...)); the returned stream keeps its own state after withRng restores the main one */
function galRng(...k){ return withRng(rngHash('gal',...k),()=>{ const f=FO_RNG; return ()=>f(); }); }
const galPick=(r,a)=>a[Math.floor(r()*a.length)%a.length];
const galRo=w=>{ w=String(w); const c=w.charCodeAt(w.length-1); const j=c>=0xAC00&&c<=0xD7A3?(c-0xAC00)%28:0; return w+(j&&j!==8?'으로':'로'); }; /* 받침(ㄹ 제외) 뒤 '으로' */
const galClean=s=>String(s??'').replace(/KBO/g,'리그');
function galRival(tid){ const S=G.rivalries&&G.rivalries.pairs; if(!S||tid==null)return null; let best=null;
  for(const [k,v] of Object.entries(S)){ if(!v||!v.label)continue; const ids=k.split(':').map(Number); if(!ids.includes(tid))continue; const o=ids[0]===tid?ids[1]:ids[0]; if(!team(o))continue; if(!best||(v.heat||0)>(best.heat||0))best={tid:o,label:v.label,heat:v.heat||0}; }
  return best; }
function galRivalTid(tid){ const r=galRival(tid); if(r)return r.tid; const L=(G.teams||[]).filter(t=>t.id!==tid); return L.length?L[(Math.abs(tid|0)*3+1)%L.length].id:null; }
/* 고닉: 구단마다 일곱 명, 같은 구단이면 언제나 같은 닉 */
function galNick(tid,k,club){ const r=galRng('nick',tid??'lg',k), P=GAL_NK[k]||GAL_NK.ana;
  if(k==='riv'){ const o=galRivalTid(tid); return (o!=null?tnick(o):'옆동네')+galPick(r,P[1])+(1+Math.floor(r()*98)); }
  const T=(club??(tid!=null&&team(tid)?tnick(tid):'')).slice(0,1); return (r()<.3&&T?T:'')+galPick(r,P[0])+galPick(r,P[1])+(r()<.5?Math.floor(r()*99):''); }
const GAL_IP=[1,14,27,39,58,59,61,106,110,112,115,117,118,121,175,211,220,222,223];
function galAnon(r){ return {nick:'ㅇㅇ',ip:galPick(r,GAL_IP)+'.'+Math.floor(r()*256)}; }
function galGonik(tid,k,club){ return {nick:galNick(tid,k,club),gonik:k,tid}; }
/* 고닉 말투: 상황별. {p}{q}{n}{o}{T}{O}{pred}{act}{a}{y} */
const GAL_V={
  ana:{win:['{p} 오늘 타석 질이 제일 좋았다. 결과도 따라왔고','이긴 건 선발이 버틴 덕. 불펜 소모 적은 게 더 크다','득점권에서 한 방 나온 게 승부 갈랐다'],loss:['잔루가 너무 많았다. 득점권에서 못 친 게 전부','실점 대부분이 중반 이후. 교체 타이밍이 늦었다','타구 질은 나쁘지 않았는데 결과가 안 따라옴'],
    hot:['{p} 최근 10경기 OPS {o}. 운이 아니라 타구가 달라졌다','{p} 볼넷이 늘어난 게 진짜 변화다'],cold:['{p} 최근 10경기 OPS {o}. 삼진이 너무 많다','{p} 표본 작아도 이 정도면 조정이 필요하다'],
    trade:['평점 {g}. 숫자로는 납득 가능','나이까지 보면 이 거래는 길게 봐야 한다'],pred:['작년 득실 기준이면 {n}위 언저리가 맞다','감정 빼고 숫자만 보면 {n}위'],gen:['숫자는 거짓말 안 한다','표본 더 쌓이고 얘기하자','시즌 길다. 평균으로 돌아온다'],
    memR:['작년에 {pred}위 예상했고 실제 {act}위. 숫자는 대체로 맞는다'],memW:['작년 예상 {pred}위, 결과 {act}위. 오차 {n}칸, 올해는 보정했다']},
  pes:{win:['이겨도 불안하다. 내일 또 지겠지','한 경기 이긴 걸로 설레발 ㄴㄴ'],loss:['그럴 줄 알았다','내가 뭐랬냐 질 거라 했지','올해도 글렀다'],hot:['{p} 반짝이다 곧 식는다'],cold:['{p} 원래 이 정도 선수였다'],
    trade:['이 트레이드도 결국 손해일 거다'],pred:['올해도 {n}위. 기대 안 하면 상처도 없다'],gen:['기대하면 진다','n년째 이러고 있다','희망고문 그만'],
    memR:['작년에 내가 {pred}위 한댔지? {act}위 했다. 내 말이 맞았잖아'],memW:['작년에 {pred}위 예상했는데 {act}위... 이번엔 내가 틀렸다']},
  opt:{win:['봤냐 이게 우리 팀이다','이대로면 가을야구 간다 ㄹㅇ'],loss:['오늘은 쉬어 가는 날. 내일 이긴다','지는 날도 있어야 이기는 날이 좋지'],hot:['{p} 올해 커리어하이 간다','{p} 국대 가자'],cold:['{p} 곧 살아난다 믿는다'],
    trade:['이 트레이드 무조건 성공이다'],pred:['올해 {n}위 간다. 아니 더 위도 가능','우승 후보까진 아니어도 {n}위는 한다'],gen:['행복회로 풀가동','올해는 진짜 다르다'],
    memR:['작년에 내가 {pred}위 한댔지? {act}위 했다. 올해도 내 말 믿어라'],memW:['작년엔 {act}위였지만 내 예상 {pred}위가 틀린 게 아니라 운이 없었던 거다']},
  gmh:{win:['이긴 건 선수들 덕. 단장은 한 게 없다'],loss:['단장이 짠 로스터가 이거다','단장 책임론 나와야 한다'],trade:['단장 또 일 벌였네. 결과 보자','이 거래 단장 이름 걸고 한 거다'],
    gm:['단장 인터뷰 "{a}" 이게 무슨 말이냐','말은 잘한다 단장. 결과로 보여 줘라','"{a}" 이 말 박제한다'],pred:['로스터 보면 {n}위가 한계다'],gen:['프런트가 문제다','단장 계획이 뭔지 모르겠다'],
    memR:['작년에 {pred}위라 했지. 그대로 {act}위 했다. 로스터가 그 수준이다'],memW:['작년 예상 {pred}위, 결과 {act}위. 프런트가 운 좋았던 거다']},
  riv:{win:['{O}갤에서 왔다. 오늘은 인정한다','오늘은 운 좋았네 ㅋㅋ'],loss:['{O}갤에서 왔다 ㅋㅋ 오늘 고마웠다','우리 {O}는 오늘도 이김 ㅋㅋ'],trade:['{O}팬인데 이 거래 그쪽이 손해 같다 ㅋㅋ'],
    pred:['남의 갤이지만 {n}위 정도 보인다'],gen:['{O}갤에서 구경 왔다','놀러 왔다 ㅋㅋ'],memR:['작년에 {pred}위랬는데 진짜 {act}위 했네 ㅋㅋ'],memW:['작년에 {pred}위랬는데 {act}위 했네 ㅋㅋ']},
  old:{win:['옛날 생각난다. 이런 경기가 야구지','요즘 애들도 근성 있네'],loss:['옛날 {T}는 이렇게 안 졌다','기본기부터 다시 해야 한다'],trade:['정든 선수 보내는 건 언제나 아프다'],
    pred:['오래 봤지만 올해는 {n}위 느낌이다'],gen:['{y}년 생각난다','야구는 결국 기본이다','옛날 구장이 그립다'],memR:['작년에 {pred}위라 했고 {act}위 했다. 오래 보면 감이 온다'],memW:['작년엔 {pred}위라 했는데 {act}위. 야구는 모른다']},
  liv:{win:['직관 승리 ㅋㅋ 집 가는 길 행복','오늘 직관 간 사람 승리자'],loss:['직관 갔는데 졌다. 교통비 아깝다','오늘 외야석 분위기 초상집'],hot:['{p} 타석 때 관중석 함성에 귀가 울림'],cold:['{p} 타석 때 한숨 소리 들림'],
    trade:['유니폼 마킹 또 바꿔야 하냐'],pred:['직관 열심히 다니면 {n}위 간다'],gen:['이번 주말 직관 간다','응원가 아직 귀에 맴돈다'],memR:['작년에 {pred}위랬는데 {act}위. 직관 기운 통했다'],memW:['작년에 {pred}위랬는데 {act}위. 그래도 직관은 계속 간다']}};
function galVoice(r,k,sit,v){ const V=GAL_V[k]||GAL_V.ana; for(let i=0;i<5;i++){ const L=V[sit]||V.gen; const t=fFill(galPick(r,L),v||{}); if(t)return t; if(sit!=='gen')sit='gen'; } return null; }
/* 예측(기억): 고닉마다 해마다 같은 예상 순위. 지난해 실제 순위 + 성향 + 해시 흔들림 */
const GAL_BIAS={ana:0,pes:2,opt:-2,gmh:1,riv:3,old:0,liv:-1};
function galFinalRank(tid,y){ const h=(G.history||[]).find(x=>x&&x.y===y); if(!h)return 0; try{ return kboFinalRank(h,tid)||0; }catch(e){ return 0; } }
function galPred(tid,k,y){ const N=(G.teams||[]).length||10, base=galFinalRank(tid,y-1)||Math.ceil(N/2), r=galRng('pred',tid,k,y); return clamp(Math.round(base+(GAL_BIAS[k]||0)+(r()*3-1.5)),1,N); }
/* 글 하나: id·말머리·제목·글쓴이·날짜·조회·추천·댓글 */
function galMk(o){ o.d=Math.min(o.d??G.day,G.day); const r=galRng('post',o.id); const w=o.w||galAnon(r);
  const mood=o.mood||'mix', heat=(o.hot?2.2:1)*(o.head==='불판'?1.6:1)*(w.gonik?1.25:1);
  const views=o.views||Math.floor((180+r()*2400)*heat); const rec=o.rec??Math.floor(views/40*(mood==='mix'?.8:1.1)*(.6+r()*.8));
  return {...o,title:galClean(o.title),body:galClean(o.body||''),w,views,rec,best:rec>=60||!!o.hot&&rec>=40}; }
/* 댓글: 커뮤니티 공용 생성기(fComments) + 고닉 한마디. 베스트는 fComments가 표시한다 */
function galCm(key,bank,mood,vars,n,tid,extra){ let L=[]; try{ L=fComments('gal:'+key,bank,mood,vars,n,tid,tid===G.user?fanAdj():0); }catch(e){ L=[]; }
  if(extra&&extra.length){ const r=galRng('cmx',key); for(const x of extra){ if(!x||!x.t)continue; const like=Math.floor(20+r()*160); let slot=Math.min(L.length,1+Math.floor(r()*3)); while(L[slot]?.re)slot++; L.splice(slot,0,{nick:x.nick,tid:x.tid,t:x.t,like,dis:Math.floor(r()*like*.3),cat:x.cat||'mix',ago:Math.floor(r()*120),gonik:x.k}); } }
  return fGroupReplies(L); }
function galSay(tid,k,sit,vars,key){ const r=galRng('say',key,k); const t=galVoice(r,k,sit,vars); return t?{nick:galNick(tid,k),tid:k==='riv'?galRivalTid(tid):tid,t,k}:null; }
/* ---- routes ---- */
const GAL_W=['요즘 4월 밤 공기 차다','5월 바람 딱 좋다','6월 습하다','장마철 우비 필수','8월 찜통','9월 바람 선선','가을 밤 춥다'];
function galWeather(d){ const m=dobj(d).m; return m<=4?'밤바람 아직 차다, 담요 챙겨라':m===5?'5월 날씨 직관하기 딱 좋다':m===6?'습해서 땀 범벅':m===7?'장마철이라 우비 필수':m===8?'찜통 더위, 물 두 병 비움':m===9?'바람 선선해서 좋았다':'밤 되니까 꽤 춥다'; }
function galBulId(g,tid){ return 'bul'+(g.gid??(g.day+(g.dh>1?':'+g.dh:'')))+':'+tid; }
function galInnLabel(half){ return `${Math.floor(half/2)+1}회${half%2?'말':'초'}`; }
/* 불판: 실제 경기(이닝별 득점 · 홈런 · 결승타 · 역전 · 끝내기)로 짧은 댓글을 이닝마다 */
function galBul(tid,g){ if(!g||!Array.isArray(g.line?.a)||!Array.isArray(g.line?.h))return null; const me=g.home===tid?'h':g.away===tid?'a':null; if(!me)return null; const op=me==='h'?'a':'h', opT=me==='h'?g.away:g.home;
  const r=galRng('bul',g.gid??g.day,tid), L=[], H=(g.pg&&g.pg.hr)||[], n=Math.max(g.line.h.length,g.line.a.length); let m=0,o=0,led=false,trailed=false,blown=false,comeback=false;
  const nameAt=(side,id)=>g.box?.[side]?.bat?.find(b=>b.id===id)?.n||G.players[id]?.name;
  const push=(half,t,cat)=>{ const a=galAnon(r); L.push({nick:a.nick+'('+a.ip+')',tid,t,like:Math.floor(Math.pow(r(),2.4)*90),dis:Math.floor(r()*6),cat:cat||'mix',ago:0,inn:half>=n*2?'경기 끝':galInnLabel(half),half}); };
  for(let i=0;i<n;i++){ for(const sd of ['a','h']){ const half=i*2+(sd==='h'?1:0); const runs=g.line[sd][i]; if(!Number.isInteger(runs))continue; const ours=sd===me;
      const start=L.length, hrs=H.filter(x=>x[0]===half); for(const x of hrs){ const name=nameAt(sd,x[1]); if(!name)continue; push(half,ours?galPick(r,[`${name} 홈런!!!!!`,`${name} 넘겼다 ㅋㅋㅋㅋ`,`갓${name} ${x[3]?x[3]+'호 ':''}홈런`,`${name} 담장 밖으로!!`]):galPick(r,[`${name}한테 홈런 맞음 하...`,`${name} 홈런 실화냐`,`투수 교체 안 하냐 ${name}한테 맞았다`]),ours?'pos':'neg'); }
      if(ours)m+=runs; else o+=runs;
      if(runs>0&&L.length===start)push(half,ours?galPick(r,[`${runs}점 ㅋㅋㅋ 가자`,`점수 났다!!`,`${runs}득점 이게 야구지`,`점수판 바뀐다 ㄷㄷ`]):galPick(r,[`${runs}점 줬네`,`흐름 끊어 줘`,`${runs}실점 실화냐`,`수비 왜 저럼`]),ours?'pos':'neg');
      else if(runs===0&&r()<(ours?.55:.45))push(half,ours?galPick(r,['한 점만 더 ㅠ','다음 공격까지 또 기다린다','점수 그대로네','한숨 돌리러 감']):galPick(r,['잘 막았다','투수 오늘 좋다','수비 ㄱㅅ','휴 이제 공격 ㅋㅋ']),ours?'neg':'pos');
      if(r()<.3)push(half,galPick(r,i>=6&&Math.abs(m-o)<=2?['심장 터질 것 같다','숨 참고 보는 중',m===o?'동점이라 더 떨림':Math.abs(m-o)+'점 차 떨린다','지금 몇 시냐']:['투구 수 벌써 많네','중계 화질 왜 이럼','치킨 도착 ㅋㅋ','응원가 좋다','오늘 관중 많네','이 타자 무섭다','물 마시고 옴','오늘 심판 존 넓다']),'fun');
      if(m>o)led=true; if(m<o){ trailed=true; if(led&&i>=6)blown=true; } if(m>o&&trailed&&i>=5)comeback=true; } }
  const won=me==='h'?g.hs>g.as:g.as>g.hs, gw=g.pg?.gw, last=n*2-1;
  const walkName=n>=9&&gw?.[0]===last&&g.hs>g.as?nameAt('h',gw[1]):null;
  if(walkName&&won&&me==='h')push(last,galPick(r,[`끝내기!!!!!! ${walkName} 오늘의 주인공`,`${walkName} 끝내기 ㅋㅋㅋㅋㅋㅋ`,`끝내기 실화냐 소리 질러`]),'pos');
  else if(walkName&&me==='a')push(last,galPick(r,['끝내기 맞았다... 잔다','끝내기 실화냐 하','오늘 경기 삭제']),'neg');
  push(n*2,won?galPick(r,['이겼다 ㅋㅋㅋ 불판 닫는다','승리!! 오늘 치킨 먹는다',`${m}:${o} 승 수고했다`]):g.hs===g.as?'무승부... 다들 수고했다':galPick(r,['졌다 불판 닫자',`${m}:${o} 패... 내일 보자`,'오늘 경기 없었던 걸로']),won?'pos':g.hs===g.as?'mix':'neg');
  if(blown&&!won&&g.hs!==g.as)push(n*2,'다 이긴 경기 날렸다 불펜 진짜...','neg'); if(comeback&&won)push(n*2,'역전승 끝까지 본 사람만 승리자','pos');
  L.forEach((c,i)=>{ c.ago=Math.max(0,(L.length-i)*4); }); const best=[...L].sort((a,b)=>b.like-a.like).slice(0,2); for(const b of best)if(b.like>=35)b.best=true;
  const kind=g.dh?`더블헤더 ${g.dh}차전 `:g.kind&&/차전/.test(g.kind)?g.kind+' ':'', sc=`${me==='h'?g.hs:g.as}:${me==='h'?g.as:g.hs}`;
  return galMk({id:galBulId(g,tid),d:g.day,head:'불판',bul:true,hot:true,tid,op:opT,mood:won?'pos':g.hs===g.as?'mix':'neg',title:`${kind}${tshort(tid)} vs ${tshort(opT)} 불판 (${won?'승':g.hs===g.as?'무':'패'} ${sc})`,
    body:`${dsh(g.day)} ${tname(g.away)} - ${tname(g.home)}. 이닝별 득점은 아래 표.`,tbl:[['',...Array.from({length:n},(_,i)=>String(i+1)),'R'],[tshort(g.away),...g.line.a.map(x=>String(x??'')),String(g.as)],[tshort(g.home),...Array.from({length:n},(_,i)=>String(g.line.h[i]??(i===n-1&&g.hs>g.as?'X':''))),String(g.hs)]],cm:L}); }
/* 팀 기록(tl): [승패부호, 득, 실, 홈, 상대, 날짜] */
function galDrawTalk(key,tid,op,sc){
  return galDialog(key,tid,op,null,[['ana',sc+' 무승부. 양쪽 다 한 점이 아쉬웠네'],['away','우리도 끝까지 본 사람끼리 출석 중',0],['one','결국 이긴 건 시계인가']]);
}
function galTl(tid){ return ((G.sea&&G.sea.tl)||[])[tid]||[]; }
function galStreak(tid){ const L=galTl(tid); if(!L.length)return 0; const s=Math.sign(L[L.length-1][0]); if(!s)return 0; let n=0; for(let i=L.length-1;i>=0&&Math.sign(L[i][0])===s;i--)n++; return s*n; }
function galHotCold(tid){ const out=[]; for(const p of playersOf(tid)){ if(p.isP||!p.l10||p.l10.length<6)continue; const a=p.l10; const S=i=>a.reduce((s,x)=>s+(+x[i]||0),0); const ab=S(0),h=S(1),bb=S(3),xb=S(5),sf=S(6),hp=S(7); if(!ab)continue; out.push({p,ops:obpOf({ab,h,bb,sf,hbp:hp})+(h+xb)/ab}); }
  out.sort((a,b)=>b.ops-a.ops); return {hot:out[0]&&out[0].ops>=.95?out[0]:null,cold:out.length>1&&out[out.length-1].ops<.55?out[out.length-1]:null}; }
function galClubPosts(tid,P){ const me=G.user, mine=tid===me, wk=Math.floor(G.day/7), T=tnick(tid), O=tnick(galRivalTid(tid)??tid), yr=G.year, seas=period()==='season';
  const say=(k,sit,v,key)=>galSay(tid,k,sit,{T,O,y:yr,...v},key);
  /* 1) 불판 + 경기 후기: 우리 구단 경기(박스·이닝 기록이 남은 경기) */
  for(const g of (G.games||[]).slice(0,6)){ if(g.home!==tid&&g.away!==tid)continue; const b=galBul(tid,g); if(b)P.push(b); }
  /* 다른 구단 경기: 팀 기록만 남는다 → 후기 글 */
  if(!mine||!(G.games||[]).length)for(const x of galTl(tid).slice(-3)){ const won=x[0]>0, sc=`${x[1]}:${x[2]}`, op=x[4]; if(!team(op))continue; const key='tl'+tid+':'+x[5]+':'+op+(x[9]>1?':'+x[9]:'');
    if(!x[0]){ P.push(galMk({id:key,d:x[5],res:1,head:'잡담',tid,op,mood:'mix',title:`${tnick(op)}전 ${sc} 무승부 본 사람`,body:'끝까지 봤는데 승수는 그대로네',cm:galDrawTalk(key,tid,op,sc)}));continue; }
    P.push(galMk({id:key,d:x[5],res:1,head:'잡담',tid,op,mood:won?'pos':'neg',title:galPick(galRng('tlt',key),won?[`${tshort(op)}전 ${sc} 승 후기`,`오늘 이겼다 (${sc})`,'오늘 경기 요약.txt']:[`${tshort(op)}전 ${sc} 패... 막글`,'오늘 경기 요약.txt',`${sc} 패 할 말 없다`]),body:`${tname(op)}전 ${sc} ${won?'승리':x[0]<0?'패배':'무승부'}.`,
      cm:galCm(key,won?'win':'loss',won?'pos':'neg',{O:tnick(op),T,p:'',q:'',r:''},5,tid,[say(won?'opt':'pes',won?'win':'loss',{},key)])})); }
  /* 2) 연승·연패 */
  if(seas){ const s=galStreak(tid); if(Math.abs(s)>=3){ const last=galTl(tid).slice(-1)[0], key='st'+tid+':'+last[5]; const w=s>0, n=Math.abs(s);
    P.push(galMk({id:key,d:last[5],res:1,head:'잡담',tid,mood:w?'pos':'neg',hot:n>=5,title:w?`${n}연승 실화냐 ㅋㅋㅋ`:`${n}연패... 프런트 뭐 하냐`,body:`${T} ${n}연${w?'승':'패'} 중.`,w:w?galGonik(tid,'opt'):galGonik(tid,'pes'),
      cm:galCm(key,w?'wstreak':'lstreak',w?'pos':'neg',{n,T},7,tid,[say(w?'ana':'gmh',w?'gen':'loss',{},key),say('riv',w?'win':'loss',{},key)])})); } }
  /* 3) 요즘 폼: 최근 10경기 실제 기록(타자 OPS) */
  if(seas){ const hc=galHotCold(tid); for(const [x,hot] of [[hc.hot,true],[hc.cold,false]]){ if(!x)continue; const key=(hot?'hot':'cold')+tid+':'+wk+':'+x.p.id, o=fmt3(x.ops);
    P.push(galMk({id:key,d:wk*7+1,head:'분석',tid,ref:x.p.id,mood:hot?'pos':'neg',title:hot?`${x.p.name} 최근 10경기 OPS ${o}.txt`:`${x.p.name} 최근 10경기 OPS ${o}... 2군 가야 함?`,body:`${x.p.name}(${posLabel(x.p)}) 최근 10경기 OPS ${o}. 시즌 ${statLine(seasonTotal(x.p,yr,'1군'),x.p)}.`,w:galGonik(tid,'ana'),
      cm:galCm(key,hot?'hot':'cold',hot?'pos':'neg',{p:x.p.name},6,tid,[say(hot?'opt':'pes',hot?'hot':'cold',{p:x.p.name,o},key),say('liv',hot?'hot':'cold',{p:x.p.name},key)])})); } }
  /* 4) 부상·복귀(부상 기록) */
  for(const p of playersOf(tid)){ const H=p.injHist||[]; for(const h of H.slice(-2)){ if(h.d==null||h.days<10)continue;
      if(h.d>G.day-12&&h.d<=G.day){ const key='inj'+p.id+':'+h.d; P.push(galMk({id:key,d:h.d,head:'뉴스',tid,ref:p.id,mood:'neg',title:`[속보] ${p.name} ${galRo(injName(h.k))} ${h.days>=60?Math.round(h.days/30)+'개월':h.days+'일'} 이탈`,body:`${p.name} ${injName(h.k)}. 예상 복귀 ${dsh(h.ret)}.`,cm:galCm(key,'injury','neg',{p:p.name},6,tid,[say('pes','gen',{},key)])})); }
      else if(h.ret!=null&&h.ret<=G.day&&h.ret>G.day-7&&h.days>=14&&!(p.injOut>0)){ const key='ret'+p.id+':'+h.ret; P.push(galMk({id:key,d:h.ret,head:'정보',tid,ref:p.id,mood:'pos',title:`${p.name} 복귀 떴다`,body:`${p.name} ${injName(h.k)} 재활 마치고 복귀(${h.days}일 만).`,cm:galCm(key,'hot','pos',{p:p.name},5,tid,[say('opt','gen',{},key)])})); } } }
  /* 5) 신인 데뷔 · 2군 유망주(퓨처스 실제 기록) */
  for(const p of playersOf(tid)){ if(!p.draft||p.draft.y<yr-1||p.age>24)continue; const h=seasonTotal(p,yr,'1군'); if(!h||!(h.g>=1)||h.g>3)continue; const key='deb'+p.id+':'+yr;
    P.push(galMk({id:key,d:Math.max(G.cal?G.cal.open:0,G.day-h.g),head:'정보',tid,ref:p.id,mood:'pos',title:`${p.name} 데뷔전 본 사람?`,body:`${p.draft.y} 신인 ${p.name}(${posLabel(p)}) 1군 ${h.g}경기. ${statLine(h,p)}.`,cm:galCm(key,'drOk','mix',{p:p.name,pos:posLabel(p)},5,tid,[say('old','gen',{},key)])})); }
  if(seas||period()==='post'){ const F=playersOf(tid).filter(p=>p.age<=23).map(p=>({p,h:seasonTotal(p,yr,'퓨처스')})).filter(x=>x.h&&(x.p.isP?x.h.outs>=45&&pRate(x.h).era<=3.2:x.h.pa>=50&&bRate(x.h).ops>=.85)).sort((a,b)=>(b.p.pot||0)-(a.p.pot||0)).slice(0,2);
    for(const x of F){ const key='fut'+x.p.id+':'+wk; P.push(galMk({id:key,d:wk*7+3,head:'정보',tid,ref:x.p.id,mood:'pos',title:`2군 ${x.p.name} 요즘 잘한다던데`,body:`${x.p.name}(${x.p.age}세 · ${posLabel(x.p)}) 퓨처스 ${statLine(x.h,x.p)}.`,w:galGonik(tid,r0(key)?'old':'ana'),cm:galCm(key,'drOk','pos',{p:x.p.name,pos:posLabel(x.p)},5,tid,[say('opt','hot',{p:x.p.name},key)])})); } }
  /* 6) 표값(구장 가격 단계) · 프로모션 · 직관 후기(관중 · 날씨 · 행사) */
  try{ const S=stadOf(tid), pr=PRICE[S.price]; if(pr&&pr.l!=='보통'){ const key='px'+tid+':'+yr+':'+S.price, up=pr.m>1; P.push(galMk({id:key,d:G.cal?G.cal.open-12:G.day,head:'잡담',tid,mood:up?'neg':'pos',title:up?`올해 표값 ${pr.l} 실화냐`:`올해 표값 ${pr.l} 혜자 ㅋㅋ`,body:`${stadName(tid)} 올해 표값 '${pr.l}'(평소의 ${Math.round(pr.m*100)}%).`,
    cm:galCm(key,up?'newsNeg':'newsPos',up?'neg':'pos',{T},5,tid,[say(up?'gmh':'liv','gen',{},key)])})); } }catch(e){}
  for(const g of (G.games||[]).slice(0,5)){ if(g.home!==tid||g.att==null)continue; const won=g.hs>g.as, tied=g.hs===g.as, key='liv'+(g.gid??g.day), pm=G.sea&&G.sea.promo&&G.sea.promo[tid]&&G.sea.promo[tid].bk&&G.sea.promo[tid].bk[g.day], ev=pm&&PROMO_EV[pm.k]?PROMO_EV[pm.k].l:'';
    const full=g.cap&&g.att>=g.cap; P.push(galMk({id:key,d:g.day,res:1,head:'잡담',tid,op:g.away,mood:tied?'mix':won?'pos':'neg',title:`직관 후기 (${tshort(g.away)}전 ${tied?'무':won?'승':'패'}${full?', 매진':''})`,w:galGonik(tid,'liv'),
      body:`${stadName(tid)} ${g.att.toLocaleString('ko-KR')}명${g.cap?` (${Math.round(g.att/g.cap*100)}%)`:''}${full?' 매진':''}. ${galWeather(g.day)}.${ev?` 오늘 ${ev} 있었음.`:''} ${tied?'비기고 집 가는 길, 목소리만 두고 옴':won?'이겨서 집 가는 길 행복':'졌지만 응원은 재밌었다'}.`,
      cm:tied?galDrawTalk(key,tid,g.away,g.hs+':'+g.as):galCm(key,won?'win':'loss',won?'pos':'neg',{O:tnick(g.away),T,p:'',q:'',r:''},5,tid,[say('liv',won?'win':'loss',{},key)])})); }
  /* 7) 라이벌전 */
  const rv=galRival(tid); if(rv&&seas){ const last=[...galTl(tid)].reverse().find(x=>x[4]===rv.tid); if(last&&last[5]>G.day-4){ const tied=!last[0], L=galTl(tid).filter(x=>x[4]===rv.tid), w=L.filter(x=>x[0]>0).length, l=L.filter(x=>x[0]<0).length, key='rv'+tid+':'+last[5];
    P.push(galMk({id:key,d:last[5],res:1,head:'잡담',tid,op:rv.tid,hot:true,mood:tied?'mix':last[0]>0?'pos':'neg',title:`[${rv.label}] ${tshort(rv.tid)}전 ${tied?'무승부':last[0]>0?'잡았다 ㅋㅋㅋ':'졌다...'} 올해 ${w}승 ${l}패`,body:`${rv.label}: ${T} vs ${tnick(rv.tid)} 올해 상대 전적 ${w}승 ${l}패.`,
      cm:tied?galDrawTalk(key,tid,rv.tid,last[1]+':'+last[2]):galCm(key,'rival',last[0]>0?'pos':'neg',{O:tnick(rv.tid),p:'',q:''},6,tid,[say('riv',last[0]>0?'win':'loss',{O:tnick(rv.tid)},key)])})); } }
  /* 8) 예측(개막 전후 2주) · 기억: 작년 예상과 실제 순위 */
  if(G.cal&&G.day>=G.cal.open-30&&G.day<=G.cal.open+14){ const key='pred'+tid+':'+yr, N=(G.teams||[]).length; const lines=GAL_P.map(([k,l])=>{ const n=galPred(tid,k,yr), pv=galPred(tid,k,yr-1), act=galFinalRank(tid,yr-1);
      const mem=act?galVoice(galRng('mem',tid,k,yr),k,Math.abs(pv-act)<=1?'memR':'memW',{pred:pv,act,n:Math.abs(pv-act)}):null; return {k,l,n,mem,t:galVoice(galRng('pv',tid,k,yr),k,'pred',{n,T,O})}; });
    P.push(galMk({id:key,d:G.cal.open-3,head:'분석',tid,hot:true,mood:'mix',title:`${yr} 시즌 ${T} 순위 예상 모음 (고닉 ${lines.length}명)`,w:galGonik(tid,'ana'),body:lines.map(x=>`${x.l} ${galNick(tid,x.k)}: ${x.n}위`).join(' · ')+`. ${N}개 구단 기준.`,
      tbl:[['고닉','예상','작년 예상','작년 실제'],...lines.map(x=>[galNick(tid,x.k),x.n+'위',galPred(tid,x.k,yr-1)+'위',(galFinalRank(tid,yr-1)||'-')+(galFinalRank(tid,yr-1)?'위':'')])],
      cm:lines.flatMap(x=>[x.t?{nick:galNick(tid,x.k),tid:x.k==='riv'?galRivalTid(tid):tid,t:x.t,like:40+((x.n*37+x.k.length*11)%120),dis:3,cat:'mix',ago:30,gonik:x.k}:null,x.mem?{nick:galNick(tid,x.k),tid:x.k==='riv'?galRivalTid(tid):tid,t:x.mem,like:60+((x.n*53)%150),dis:5,cat:'fun',ago:20,gonik:x.k,re:true}:null]).filter(Boolean)})); }
  /* 9) 시즌 결산(정규시즌 끝 뒤) */
  if(G.last&&G.last.y===yr&&period()!=='season'){ const rk=galFinalRank(tid,yr)||((G.last.order||[]).findIndex(x=>(x.tid??x)===tid)+1); const rc=G.sea&&G.sea.rec&&G.sea.rec[tid]; if(rk&&rc){ const key='rev'+tid+':'+yr, good=rk<=5;
      const top=playersOf(tid).map(p=>({p,h:seasonTotal(p,yr,'1군')})).filter(x=>x.h).map(x=>({...x,w:warOf(x.h,x.p)})).sort((a,b)=>b.w-a.w).slice(0,3);
      P.push(galMk({id:key,d:G.last.d??G.day,head:'분석',tid,hot:true,mood:good?'pos':'neg',title:`[결산] ${yr} ${T} ${rk}위 시즌 리뷰.txt`,w:galGonik(tid,'ana'),body:`${rc.w}승 ${rc.l}패${rc.t?` ${rc.t}무`:''}, 최종 ${rk}위. WAR 상위: ${top.map(x=>`${x.p.name} ${x.w.toFixed(1)}`).join(', ')||'-'}.`,
        cm:galCm(key,good?'rankTop':'rankLow',good?'pos':'neg',{n:rk,T,t:T.slice(0,1),pos:''},7,tid,[say('pes',good?'win':'loss',{},key),say('old','gen',{},key),say('gmh',good?'win':'loss',{},key)])})); } }
  /* 10) 단장 인터뷰 반응(우리 구단): 실제 답변 */
  if(mine){ const v=G.iv; if(v&&v.done&&!v.skip&&!v.void&&v.ans&&v.ans.length&&v.day>G.day-10){ const big=[...v.ans].sort((a,b)=>Math.abs(b.fx.fan)+Math.abs(b.fx.press)-Math.abs(a.fx.fan)-Math.abs(a.fx.press))[0], f=v.ans.reduce((s,a)=>s+(a.fx.fan||0),0), key='iv'+v.id;
      const a=String(big.a||'').replace(/^"|"$/g,'').slice(0,40); P.push(galMk({id:key,d:v.day+1,head:'뉴스',tid,hot:Math.abs(f)>=3,mood:f>0?'pos':f<0?'neg':'mix',title:`단장 인터뷰 "${a}${String(big.a||'').length>42?'…':''}" 어떻게 봄?`,body:`${v.outlet} ${v.rep} 기자 인터뷰(${IV_TOPIC[v.k]||'현안'}). ${v.ans.map(x=>x.a).join(' ')}`,w:galGonik(tid,'gmh'),
        cm:galCm(key,f>0?'gm':'newsNeg',f>0?'pos':f<0?'neg':'mix',{T},6,tid,[say('gmh','gm',{a},key),say('opt','gen',{},key)])})); } }
  /* 11) 순위표 짤(주 1회) */
  if(seas){ const key='tbl'+tid+':'+wk; const tb=galStandTbl(tid); if(tb){ const rk=tb.ord.findIndex(x=>x.tid===tid)+1, ri=raceOn()?raceInfo(tid):null; P.push(galMk({id:key,d:Math.min(G.day,wk*7+6),head:'짤',tid,mood:(ri&&ri.split?ri.in:rk<=5)?'pos':'neg',title:`이번 주 순위표 짤 (${T} ${ri&&ri.split?raceTxt(tid,rk):rk+'위'})`,tbl:tb.tbl,body:'',cm:galCm(key,rk<=3?'rankTop':rk<=6?'rankMid':'rankLow',rk<=5?'pos':'neg',{n:rk,T,t:T.slice(0,1),pos:''},5,tid)})); } }
  /* 12) 잡담 · 질문 · 막글: 고닉 일상 글(하루 하나, 실제 다음 경기·순위만 인용) */
  if(seas){ const r=galRng('daily',tid,G.day), k=GAL_P[Math.floor(r()*GAL_P.length)][0], key='dly'+tid+':'+G.day, s=galStreak(tid);
    const title=galPick(r,s<=-2?['오늘 막글 (내일은 이긴다)','질문) 연패 끊는 법 아는 사람','탈갤 선언 (내일 또 옴)']:s>=2?['오늘 막글 ㅋㅋ 행복하다','질문) 연승 중엔 뭐 하고 놀아요','이 기세 언제까지 갈까']:['오늘 막글','질문) 다음 주 직관 어디 앉아야 함?','심심한데 레전드 경기 추천 좀','야구 없는 날 뭐 하냐']);
    P.push(galMk({id:key,d:G.day,head:/^질문/.test(title)?'질문':'잡담',tid,mood:s<0?'neg':s>0?'pos':'mix',title,body:'',w:galGonik(tid,k),cm:galDialog(key,tid,null,galGonik(tid,k),title.includes('어디 앉')?[['one','처음이면 응원석 가까이가 좋더라'],['author','고마워 예매하러 감',0]]:title.includes('레전드')?[['one','난 일단 예전 끝내기 모음부터 틀었음'],['author','오늘 잠은 다 잤다',0]]:title.includes('없는 날')?[['one','그동안 밀린 집안일'],['author','나도 빨래 돌리러 간다',0]]:[['one','이거 막글 맞지?'],['author','일단 로그아웃까진 했다',0],['two','근데 답글은 어떻게 달았냐',1]])})); }
  return P; }
function r0(key){ return galRng('r0',key)()<.5; }
/* 순위표(짤): 표 한 장 */
function galStandTbl(tid){ let ord=[]; try{ ord=standingsNow(); }catch(e){ return null; } if(!ord.length)return null; const t0=ord[0];
  if(raceOn()){ /* plan stage 7: league tables (one club: its league; whole league: both, with a league column), rank and games behind inside the league */ const lgs=[0,1].filter(i=>tid==null||lg2Of(tid)===i), two=lgs.length>1, rows=[];
    for(const i of lgs){ const L=ord.filter(o=>lg2Of(o.tid)===i), a=L[0], ln=lg2Name(i).replace(/\s*리그$/,'')||lg2Name(i); L.forEach((x,j)=>rows.push([...(two?[ln]:[]),String(j+1),tshort(x.tid),String(x.w),String(x.l),String(x.t||0),j?String(((a.w-x.w)+(x.l-a.l))/2):'-'])); }
    return {ord:two?ord:ord.filter(o=>lg2Of(o.tid)===lgs[0]),tbl:[[...(two?['리그']:[]),'순위','구단','승','패','무','차'],...rows]}; }
  return {ord,tbl:[['순위','구단','승','패','무','차'],...ord.map((x,i)=>[String(i+1),tshort(x.tid),String(x.w),String(x.l),String(x.t||0),i?String(((t0.w-x.w)+(x.l-t0.l))/2):'-'])]}; }
/* 와이어(리그 소식) → 뉴스·정보 글. 리그 갤러리는 전 구단, 구단 갤러리는 그 구단만 */
const GAL_WIRE={외국인:['뉴스','forChg'],FA:['뉴스','faSign'],트레이드:['뉴스','tradeE'],부상:['뉴스','injury'],기록:['정보','feat'],해외:['뉴스','newsNeu'],루머:['잡담','newsNeu'],감독:['뉴스','mgrHire'],드래프트:['정보','drOk'],방출:['뉴스','newsNeu'],웨이버:['뉴스','newsNeu'],은퇴:['뉴스','retire'],포스트시즌:['뉴스','newsNeu'],선수:['뉴스','newsNeu'],영구결번:['뉴스','retire']};
function galFaGrade(name,tid){ const R=((G.fa&&G.fa.results)||[]).find(x=>x.name===name&&x.to===tid); const p=R&&G.players[R.id]; if(!R||!p||!R.annual)return null; const v=ovr(p)-(p.age>=33?4:p.age>=30?2:0), need=Math.max(60,(v-45)*45); const x=need/R.annual; return x>=1.3?'A':x>=1?'B':x>=.75?'C':x>=.55?'D':'F'; }
function galWire(P,tid,skipMine){ for(const w of (G.wire||[]).slice(0,80)){ const M=GAL_WIRE[w.k]; if(!M)continue; if(tid!=null&&w.tid!==tid&&!(w.ref!=null&&G.players[w.ref]&&G.players[w.ref].team===tid))continue; if(skipMine&&['감독','기록','외국인'].includes(w.k))continue; if(w.k==='트레이드')continue; /* trades come from lgTrades / our trade threads */ if(w.d<G.day-45)continue;
    const p=w.ref!=null?G.players[w.ref]:null, ot=w.tid, key='w'+w.d+':'+w.k+':'+String(w.t).length+':'+(w.tid??'')+':'+(w.ref??''); let head=M[0], bank=M[1], mood='mix', title=w.t;
    if(w.k==='루머'){ title='[썰] '+w.t; } else if(w.k==='FA'&&p&&ot!=null){ const g=galFaGrade(p.name,ot); if(g){ title=`${w.t} (갤 평점 ${g})`; mood=/[AB]/.test(g)?'pos':/[DF]/.test(g)?'neg':'mix'; } }
    else if(w.k==='감독'&&w.x&&w.x.fire)bank='mgrFire'; else if(w.k==='해외')title=`해외 진출 얘기 나왔네: ${w.t}`;
    P.push(galMk({id:key,d:w.d,head,tid:ot,ref:w.ref,mood,title,debate:w.k==='루머'?'기타 썰':null,body:w.t,cm:galCm(key,bank,mood,{p:p?p.name:'',q:'',T:ot!=null&&team(ot)?tnick(ot):'',O:'',n:'',pos:p?posLabel(p):''},4,ot,[ot!=null&&w.k!=='기록'?galSay(ot,w.k==='루머'?'gmh':'ana','gen',{T:tnick(ot)},key):null])})); } }
/* 리그 갤러리 전용: 개인 타이틀 레이스(실제 기록), 순위표 짤, 우리 경기 불판 */
function galLeaguePosts(P,mine){ const wk=Math.floor(G.day/7), seas=period()==='season';
  if(!mine)for(const g of (G.games||[]).slice(0,3)){ const b=galBul(G.user,g); if(b)P.push({...b,id:b.id+':lg'}); }
  if(seas){ const tb=galStandTbl(); if(tb)P.push(galMk({id:'lgtbl'+wk,d:Math.min(G.day,wk*7+6),head:'짤',tid:tb.ord[0].tid,mood:'mix',title:`${G.year} 순위표 ${dsh(Math.min(G.day,wk*7+6))} 기준.jpg`,tbl:tb.tbl,body:'',cm:galCm('lgtbl'+wk,'rankMid','mix',{n:'',T:'',pos:''},6,null)}));
    const o=dobj(G.day); if(o.m>=6&&o.m<=9){ try{ const lg=typeof lg2DivOn==='function'&&lg2DivOn(G.year)?lg2Of(G.user):null, top=awRaceTop(G.year,'mvp',3,lg); if(top&&top.length){ const key='mvp'+wk, c=top[0]; P.push(galMk({id:key,d:wk*7+4,head:'분석',tid:c.t,ref:c.id,hot:true,mood:'mix',title:`${lg==null?'':lg2Name(lg)+' '}MVP 레이스 정리.txt (1위 ${c.name})`,w:galGonik(c.t,'ana'),body:top.map((x,i)=>awRaceLine(x,i)).join(' / '),
      tbl:[['순위','선수','구단','기록'],...top.map((x,i)=>[String(i+1),x.name,tshort(x.t),x.line])],cm:galCm(key,'awardB','pos',{p:c.name},6,c.t,top.slice(1).map(x=>galSay(x.t,'opt','hot',{p:x.name},key)))})); } }catch(e){} } }
  /* 시즌 예측: 리그 전체 분석러가 지난 순위로 */
  if(G.cal&&G.day>=G.cal.open-30&&G.day<=G.cal.open+14){ const ord=(G.teams||[]).map(t=>({tid:t.id,n:galPred(t.id,'ana',G.year)})).sort((a,b)=>a.n-b.n||a.tid-b.tid), key='lgpred'+G.year;
    P.push(galMk({id:key,d:G.cal.open-2,head:'분석',tid:null,hot:true,mood:'mix',title:`${G.year} 시즌 순위 예측.txt (작년 순위 기준)`,tbl:[['예상','구단','작년'],...ord.map((x,i)=>[String(i+1),tshort(x.tid),(galFinalRank(x.tid,G.year-1)||'-')+''])],body:'작년 최종 순위에 전력 변화를 더해 본 예상. 반박 시 니 말이 맞음.',cm:galCm(key,'newsNeu','mix',{},6,null)})); } }
/* 보드 하나: 캐시(하루·보드·상태 지문) → 최대 GAL_MAX글, 번호는 날짜·시각순 */
let _galC=null; const GAL_MAX=400;
function galKey(board){ return [G.year,G.day,G.user,G.unemp,board,((G.sea&&G.sea.tl&&G.sea.tl[0])||[]).length,(G.games||[]).length&&G.games[0].gid,(G.wire||[]).length&&G.wire[0].d+':'+G.wire[0].t,(G.lgTrades||[]).length,G.iv?G.iv.id+':'+!!G.iv.done:0,(G.trades||[]).length,(G.news||[]).length&&G.news[0].id,Math.round(G.pr?G.pr.fan:50)].join('|'); }
function galBaseKey(base){ return base?base.length+':'+base.map(t=>[t.id,t.title,t.body,t.cm?.length].join(':')).join(','):'-'; }
const GAL_CAT={경기:'잡담',트레이드:'뉴스',오피셜:'뉴스',감독:'뉴스',선수:'분석',기록:'정보',외국인:'뉴스',잡담:'잡담',기사:'뉴스',여론:'잡담',썰:'잡담'};
/* playersOf is memoized for the whole build (pure read; owner 12-17 issue posts read every roster) */
function galPosts(board,base,before=Infinity){ return pofHold(()=>galPosts0(board,base,before)); }
function galPosts0(board,base,before=Infinity){ if(board==null)return []; const desk=galDeskFeed(before), key=galKey(board)+'|'+before+'|'+galBaseKey(base); if(_galC&&_galC.G===G&&_galC.k.get(board)&&_galC.k.get(board).key===key&&_galC.k.get(board).desk===desk)return _galC.k.get(board).L;
  /* 리그 갤러리 = 전 구단 팬이 함께 쓰는 메인 보드(우리 구단 글 포함), 구단 갤러리 = 그 구단 글 + 그 구단 팬 뻘글 필터 (owner 12-08b) */
  const mine=G.user!=null&&!G.unemp&&!!team(G.user), P=[]; try{ if(board==='lg'){ galLeaguePosts(P,mine); if(mine)galClubPosts(G.user,P); galWire(P,null,false); } else { const tid=+board; if(!team(tid))return []; galClubPosts(tid,P); galWire(P,tid,tid===G.user); P.push(...galClubIssuePosts(tid,before)); }
    for(const q of galNoise())if(board==='lg'||q.tid===board)P.push(q); }catch(e){ console.error(e); }
  /* 우리 구단·리그 갤러리: 기존 팬 게시판 글(fanThreads, 화면 쪽에서 넘긴다)을 말머리로 옮겨 합친다 */
  // The same thread reaches both fan bases. Only its rank and board number are board-local.
  const editions=desk.filter(e=>board==='lg'||e.thread.clubs.includes(board));
  const replaced=new Set(editions.map(e=>e.thread.legacy).filter(Boolean));
  for(const {thread} of editions)P.push({...thread});
  for(const p of galDisputePosts(before))if(board==='lg'||p.clubs.includes(board))P.push(p);
  if((board===G.user||board==='lg')&&base)for(const t of base){ if(replaced.has(t.id))continue; const head=GAL_CAT[t.cat]||'잡담', mood=t.cm&&t.cm.length?(t.cm.filter(c=>c.cat==='pos').length>=t.cm.filter(c=>c.cat==='neg').length?'pos':'neg'):'mix';
    P.push(galMk({id:'fb:'+t.id,d:t.d,head,tid:t.tid,ref:t.ref,title:(t.cat==='썰'?'[썰] ':'')+t.title,body:t.body||'',cm:t.cm||[],hot:t.hot,views:t.views,rec:Math.floor((t.views||0)/40),mood,poll:t.poll,leak:t.leak,debate:t.leak?'기타 썰':null,fb:t.id,op:t.op,w:t.w,hm:t.hm,articleId:t.articleId,bulId:t.bulId,replies:t.replies})); }
  /* 작성 시각(분): 뻘글은 자기 시각, 나머지는 글 키로 정한다(불판은 경기 전 18시대) */
  for(const p of P)if(p&&p.hm==null){ const r=galRng('hm',p.id); p.hm=p.bul?18*60+Math.floor(r()*30):p.res?galAfterGame(r):9*60+Math.floor(r()*14*60); }
  // Keep long-running stories reachable even on days with a full board of chat.
  /* owner 12-17: a generated chat/issue title shows once on a board (they all fall inside the last three days) */
  const seen=new Set(), said=new Set(), sorted=P.filter(p=>p&&p.d<before&&p.title&&!seen.has(p.id)&&seen.add(p.id)).sort((a,b)=>b.d-a.d||b.hm-a.hm||(a.id<b.id?-1:1))
    .filter(p=>!(p.iss||p.nz)||!said.has(p.title)&&said.add(p.title));
  let room=Math.max(0,GAL_MAX-editions.length);
  const L=sorted.filter(p=>p.desk||room-- > 0).slice(0,GAL_MAX);
  const asc=[...L].reverse(), per={}; asc.forEach(p=>{ const d=Math.max(0,p.d); per[d]=(per[d]||0)+1; p.no=d*400+per[d]; }); for(const p of L)p.cmN=(p.cm||[]).length;
  if(!_galC||_galC.G!==G)_galC={G,k:new Map()}; _galC.k.set(board,{key,L,desk}); if(_galC.k.size>6)_galC.k.delete(_galC.k.keys().next().value); return L; }
/* 탭 필터: 전체글 · 개념글 · 불판 · 우리 구단 */
function galFilter(L,tab,head){
  if(tab==='duel')return L.filter(p=>p.debate&&(!head||head==='all'||p.debate===head));
  return L.filter(p=>(tab==='best'?p.best:tab==='bul'?p.bul:tab==='chat'?p.nz==='fill':tab==='ours'?(p.tid===G.user||p.op===G.user||p.clubs?.includes(G.user)):true)&&(!head||head==='all'||p.head===head)); }
/* 글 보기 댓글: 베스트 댓글 위, 나머지는 답글 줄을 따라 */
function galView(p){ const cm=p.cm||[]; const best=cm.filter(c=>c.best&&!c.re).slice(0,3); return {best,all:cm}; }
