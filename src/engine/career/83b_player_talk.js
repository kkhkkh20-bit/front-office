/* ===== Player meeting scene (owner 12-15: "만나기 반응이 이게 다인가, 감독 대화창 같은 것도 안 떠?") =====
   Flavor only: personalActivity (83_personal_life) still decides cost, cooldown, weekly cap and effects; nothing here changes state.
   plTalkScene(kind,p) reads the player's state BEFORE the act (voice from pers/age, mood, form, fatigue, injury, military,
   grievance, family tie, hometown tie, GM bond stage) and returns place + 2-4 lines + 3 answer choices.
   plTalkEnd(sc,i) gives the GM answer and the player's reply; every choice has the same effect (none beyond the act).
   Line choice is a pure hash (rngHash) of player, kind, topic, voice, bond stage and day: same state -> same lines, no R(). */
const PLTK_PLACE={
  chat:{season:['경기 전 덕아웃 뒤 복도','훈련 끝난 실내 연습장 벤치','클럽하우스 휴게실 자판기 앞'],off:['구단 사무실 휴게실','비 오는 오후, 실내 훈련장 한쪽','웨이트장 앞 벤치']},
  meal:{season:['원정 숙소 근처 국밥집','야구장 뒷길 단골 고깃집','경기 없는 월요일, 조용한 한식당'],off:['구단 근처 단골 고깃집','겨울 저녁, 조용한 한식당','선수 숙소 근처 칼국숫집']},
  rehab:{all:['재활군 훈련장','병원 재활실','2군 구장 재활 센터']},
  mil:{all:['부대 면회실','면회실 앞 매점 테이블','주말 면회 대기실'],sangmu:['상무 야구단 숙소 면회실','상무 구장 관중석 한쪽']}};
/* GM opener (반말, like PV_GM) */
const PLTK_OPEN={
  chat:['요즘 어때? 커피 한잔하자.','지나가다 들렀어. 별일 없지?','잠깐 앉아. 얼굴 좀 보려고 왔다.'],
  meal:['오늘은 내가 살게. 편하게 먹자.','밥은 제대로 챙겨 먹고 다니냐? 오늘은 든든하게 먹어.','고생하는데 밥 한 끼는 사야지. 많이 먹어.'],
  rehab:['몸은 좀 어때? 지나가는 길에 들렀어.','재활 힘들지. 얼굴 보러 왔다.','트레이너한테 얘기는 들었어. 직접 보고 싶어서.'],
  mil:['잘 지내지? 구단 식구들 안부 전하러 왔다.','얼굴 좋아졌네. 밥은 잘 나오냐?','생활할 만하냐? 다들 너 기다린다.']};
/* meal: first word at the table (by voice) */
const PLTK_MEAL={all:['잘 먹겠습니다! 여기 맛있다고 소문 들었어요.','이렇게 사 주시면 다음 경기 더 잘해야겠네요.','단장님이랑 밥 먹는 건 처음이라 좀 떨리네요.'],quiet:['...잘 먹겠습니다.','감사합니다. 잘 먹겠습니다.'],rookie:['와, 감사합니다! 진짜 잘 먹겠습니다!'],vet:['단장님이 사 주시는 밥은 오랜만이네요. 잘 먹겠습니다.'],leader:['후배들 몰래 저만 얻어먹는 거라 좀 미안하네요. 잘 먹겠습니다.']};
/* player's answer by topic; inner keys are voices (pvVoice) and all. Functions get the context c */
const PLTK_SAY={
  inj:{all:['아직 뛰면 좀 당깁니다. 그래도 매일 조금씩 나아지고 있어요.','재활은 지루한데, 단장님이 와 주시니까 힘이 나네요.','트레이너 선생님이 서두르지 말라고 하셔서 꾹 참는 중입니다.'],touchy:['또 다칠까 봐 겁나요. 솔직히 밤에 잠이 잘 안 옵니다.'],bold:['일정보다 빨리 돌아갈 겁니다. 두고 보세요.'],rookie:['다쳐서 죄송합니다... 빨리 나아서 돌아가겠습니다.'],vet:['이 나이 되니까 재활이 길게 가네요. 그래도 아직 끝낼 생각은 없습니다.'],leader:['제가 빠져서 애들한테 미안합니다. 덕아웃 분위기는 괜찮나요?']},
  mil:{all:['처음엔 힘들었는데 이제 적응했습니다. 일과 끝나면 캐치볼이라도 하고 있어요.','중계는 꼬박꼬박 챙겨 봅니다. 팀이 이기면 혼자 좋아해요.','돌아가면 바로 뛸 수 있게 몸은 만들고 있습니다.',c=>c.sangmu?'여기서도 매일 경기 뛰니까 감은 안 잃었습니다. 걱정 마세요.':''],rookie:['여기 와서 오히려 생각이 정리됐습니다. 돌아가면 달라진 모습 보여 드릴게요.'],vet:['늦게 와서 동기들이 다 어립니다. 그래도 다들 잘해 줘요.'],quiet:['...잘 지내고 있습니다. 오셔서 감사합니다.']},
  grv_pt:{all:['솔직히 요즘 많이 답답합니다. 준비는 늘 돼 있는데 기회가 안 와서요.','경기에 나가고 싶습니다. 벤치에서 보는 시간이 너무 길어요.','2군 기록도 챙겨 봐 주시는지 궁금했어요. 저 많이 기다렸습니다.'],bold:['기회만 주시면 결과로 보여 드릴 자신 있습니다.','제가 벤치에 있을 선수는 아니라고 생각합니다. 이건 꼭 말씀드리고 싶었어요.'],touchy:['제가 뭘 잘못했는지 모르겠어요. 계속 빠지니까 자꾸 그런 생각만 듭니다.'],quiet:['...뛰고 싶습니다. 그게 다예요.'],vet:['이 나이에 기다리기만 하는 건 쉽지 않네요. 남은 시간이 많지 않거든요.']},
  grv_sal:{all:['연봉 얘기는 여기서 하기 좀 그렇지만... 아직 마음이 다 풀리진 않았습니다.','계약 때 서운했던 건 사실입니다. 그래도 경기는 경기니까요.'],bold:['제 가치만큼은 받아야 한다고 생각합니다. 그건 변함없어요.'],quiet:['...돈 얘기는 다음에 하시죠.'],vet:['이 나이에 연봉으로 얼굴 붉히고 싶진 않은데, 서운한 건 서운하네요.']},
  grv_crit:{all:['기사에 나온 얘기 때문에 마음이 좀 상했습니다.','밖에서 그런 말이 나오니까 동료들 보기가 좀 그렇더라고요.'],touchy:['그 기사 나온 날은 휴대폰을 아예 껐어요.'],bold:['말로 하는 것보다 성적으로 갚겠습니다.']},
  grv_dir:{all:['팀이 어디로 가는지 솔직히 잘 모르겠어요.','리빌딩이면 리빌딩이라고 말해 주셨으면 해요. 저도 마음의 준비를 하게요.'],vet:['저 같은 고참은 팀 방향이 바뀌면 제일 먼저 느낍니다.'],leader:['후배들도 팀 방향을 많이 물어봐요. 저도 대답을 못 하겠더라고요.']},
  cold:{all:['요즘 잘 안 풀려서 밥맛이 없습니다. 영상 보면서 고치고 있어요.',c=>c.isP?'공이 손에서 자꾸 빠집니다. 감만 잡으면 금방일 거예요.':'타이밍이 계속 늦어요. 감만 잡으면 금방일 거예요.',c=>c.form?c.form+'... 숫자 보면 저도 답답합니다.':''],bold:['슬럼프는 잠깐입니다. 곧 올라갑니다.'],touchy:['요즘 기사 댓글은 안 봅니다. 보면 더 꼬여서요.'],quiet:['...좀 안 맞습니다. 고치고 있어요.'],rookie:['1군 공이 확실히 다르네요. 매일 배우고 있습니다.']},
  tired:{all:['몸이 좀 무겁습니다. 하루 푹 자면 괜찮아질 거예요.','요즘 회복이 더디네요. 그래도 빠질 정도는 아닙니다.'],bold:['피곤하긴 한데 아직 버틸 만합니다. ...아마도요.'],vet:['예전 같지 않네요. 이젠 자는 것도 훈련입니다.']},
  low:{all:['요즘 좀 지쳤어요. 이유를 딱 말하긴 어렵네요.','...그냥 마음이 좀 무겁습니다.','괜찮다고 하고 싶은데, 요즘은 잘 모르겠어요.'],touchy:['괜찮다고 하고 싶은데, 솔직히 안 괜찮아요.'],quiet:['...별일 없습니다.'],rookie:['제가 여기 있어도 되는 건지 자꾸 생각하게 돼요.']},
  hot:{all:['요즘은 야구장 오는 게 즐겁습니다.',c=>c.isP?'요즘 공이 원하는 데로 들어가요. 이럴 때 바짝 해야죠.':'요즘 공이 잘 보입니다. 이럴 때 바짝 해야죠.',c=>c.form?c.form+'이에요. 저도 좀 놀랐습니다.':''],bold:['이 감 그대로 시즌 끝까지 갑니다.'],rookie:['얼떨떨해요. 이게 계속됐으면 좋겠습니다.'],quiet:['요즘 괜찮습니다. ...감사합니다.'],vet:['오랜만에 몸이 말을 듣네요. 기분 좋습니다.']},
  fam:{all:[c=>c.fam==='father'?'아버지가 경기 끝나면 꼭 전화하세요. 잔소리가 반이지만요.':c.fam==='uncle'?'삼촌이 야구장에 자주 오세요. 오시는 날은 더 긴장됩니다.':'형이랑은 요즘도 서로 기록을 확인합니다. 지기 싫어서요.',c=>c.fam==='father'?'아버지 이름 때문에 기대가 큰 건 알아요. 그래도 제 야구를 하고 싶습니다.':c.fam==='uncle'?'삼촌이 해 주신 얘기가 요즘 많이 생각납니다.':'형이 잘하니까 저도 덩달아 힘이 나요.']},
  home:{all:[c=>'고향 팀에서 뛰니까 부모님이 제일 좋아하세요.'+(c.home?' '+c.home+' 후배들도 경기 보러 온대요.':''),c=>(c.home?c.home+' 시절 감독님이':'학교 때 감독님이')+' 요즘도 연락 주세요. 여기서 잘해야죠.','동네 식당 가면 아직도 알아보시는 분이 많아요. 고향이 좋긴 합니다.']},
  good:{all:['요즘 팀 분위기가 좋아서 저도 즐겁습니다.','특별한 건 없어요. 그냥 요즘 야구가 재미있습니다.'],leader:['후배들이 요즘 잘 따라와 줘서 고맙더라고요.'],rookie:['아직도 1군 덕아웃이 신기해요.'],quiet:['요즘 괜찮습니다.'],vet:['이 나이에 이렇게 즐겁게 야구할 줄은 몰랐습니다.']},
  none:{all:['별일 없습니다. 하던 대로 하고 있어요.','저야 늘 똑같죠. 단장님은 요즘 바쁘시죠?','특별한 건 없어요. 그래도 이렇게 찾아 주셔서 감사합니다.'],quiet:['...네, 괜찮습니다.'],rookie:['아, 저는 그냥 정신없이 지내고 있습니다!']}};
/* bond stage narration (0 거리를 두는 사이 ... 4 각별한 사이) */
const PLTK_BOND=[['아직은 어색한 듯 말을 아낍니다.','눈을 잘 마주치지 않습니다.'],['조심스럽게 말을 고릅니다.','예의 바르게 웃지만 조금 긴장한 얼굴입니다.'],['편하게 웃으며 맞이합니다.','먼저 인사를 건넵니다.'],['편한 얼굴로 먼저 이야기를 꺼냅니다.','반갑게 자리를 내줍니다.'],['오랜 친구를 만난 듯 반깁니다.','농담부터 건네며 자리에 앉습니다.']];
const PLTK_PROB=new Set(['inj','mil','grv_pt','grv_sal','grv_crit','grv_dir','cold','tired','low']);
const PLTK_CH=[{k:'listen',l:'고민 들어주기',l2:'이야기 더 듣기'},{k:'cheer',l:'격려하기'},{k:'light',l:'가볍게 마무리'}];
const PLTK_ME={
  listen:{prob:['천천히 얘기해 봐. 다 들을게.','무슨 마음인지 알 것 같다. 더 말해도 돼.','혼자 끙끙대지 말고 털어놔 봐.'],ok:['요즘 어떤 게 제일 재미있어?','그래? 그 얘기 좀 더 해 봐.']},
  cheer:{prob:['너 같은 선수가 이대로 끝날 리 없다. 믿는다.','지금이 제일 힘들 때야. 지나가면 별것 아니다.'],inj:['서두르지 마. 자리는 네가 돌아올 때까지 있다.','몸이 먼저다. 급하게 돌아오는 거 아무도 안 바란다.'],mil:['돌아오면 바로 쓸 거다. 몸만 잘 만들어 와.','다들 너 기다린다. 건강하게만 와.'],ok:['이 기세 그대로 가자. 다들 너 보고 있다.','계속 이렇게만 해 줘. 고맙다.']},
  light:{all:['오늘은 이만 들어가. 푹 쉬고.','다음에 또 보자. 몸 챙기고.'],meal:['남은 거 다 먹고 가. 계산은 내가 했다.','배부르게 먹었지? 오늘은 일찍 들어가.'],mil:['또 올게. 그때까지 건강하게 지내.']}};
const PLTK_RE={
  listen:{prob:{all:['들어 주셔서 좀 후련합니다. 혼자 삭이고 있었거든요.','이런 얘기 할 데가 없었는데... 감사합니다.','말씀드리니까 조금 낫네요. 바로 풀리진 않겠지만요.'],quiet:['...들어 주셔서 감사합니다.'],bold:['제 얘기를 이렇게 들어 주시는 분은 처음입니다.']},
    ok:{all:['얘기하다 보니 시간 가는 줄 몰랐네요.','단장님이 이렇게 들어 주시니까 신나서 말이 많아졌네요.'],quiet:['...얘기하니까 좋네요.']}},
  cheer:{all:['그 말씀 잊지 않겠습니다.','네, 꼭 보여 드릴게요.','힘이 납니다. 감사합니다.'],bold:['말씀 안 하셔도 그럴 생각이었습니다. 그래도 감사합니다.'],quiet:['...네. 감사합니다.'],rookie:['네! 실망시키지 않겠습니다!'],touchy:['...그렇게 말씀해 주시니까 좀 마음이 놓여요.']},
  light:{all:['네, 들어가세요. 오늘 감사했습니다.','다음엔 제가 커피 한잔 살게요.'],rookie:['감사합니다! 조심히 들어가십시오!'],quiet:['네. 들어가세요.'],vet:['다음엔 제가 한잔 살게요. 들어가세요.']}};
function plTalkStage(n){ return n>=75?4:n>=55?3:n>=40?2:n>=25?1:0; }
/* state snapshot (read-only) */
function plTalkCtx(kind,p){ const c={isP:!!p.isP,voice:'plain',mor:p.mor??60,form:'',formK:null,fat:p.fat||0,inj:p.injOut>0,mil:false,sangmu:false,grv:null,fam:null,home:'',homeOn:false,bond:30,season:false};
  try{ c.voice=pvVoice(p); }catch(e){} try{ const f=pvForm(p); c.formK=f.k; c.form=f.t||''; }catch(e){}
  try{ c.mil=typeof milServing==='function'&&!!milServing(p); c.sangmu=c.mil&&/상무/.test(String(p.mil&&p.mil.type||'')); }catch(e){}
  try{ const k=grvTop(p); if(k&&(p.grv[k]||0)>=4)c.grv=k; }catch(e){}
  try{ const f=typeof famOf==='function'?famOf(p):null; if(f)c.fam=f.rel; }catch(e){}
  try{ const h=homeTie(p,G.user); if(h){ c.homeOn=true; c.home=h.sch||''; } }catch(e){}
  try{ c.bond=friendshipScore(p); }catch(e){} try{ const per=period(); c.season=per==='season'||per==='post'; }catch(e){}
  return c; }
function plTalkTopic(kind,c){ if(kind==='rehab')return 'inj'; if(kind==='mil')return 'mil';
  if(c.inj)return 'inj'; if(c.mil)return 'mil';
  if(c.grv)return ['pt','up','prom','demo'].includes(c.grv)?'grv_pt':c.grv==='sal'?'grv_sal':c.grv==='crit'?'grv_crit':'grv_dir';
  if(c.formK==='cold')return 'cold'; if(c.season&&c.fat>=60)return 'tired'; if(c.mor<45)return 'low'; if(c.formK==='hot')return 'hot';
  if(c.bond>=40&&c.fam)return 'fam'; if(c.bond>=40&&c.homeOn)return 'home'; if(c.mor>=65)return 'good'; return 'none'; }
/* candidate lines from a voice bank: voice lines first (both pools are drawn together) */
function plTalkPool(B,v,c){ const L=[]; for(const g of [v,'all'])for(const x of (B&&B[g])||[]){ const t=typeof x==='function'?x(c):x; if(t)L.push(t); } return L; }
function plTalkPick(L,salt){ return L.length?L[rngHash('pltk',salt)%L.length]:''; }
function plTalkScene(kind,p){ if(!p||!['chat','meal','rehab','mil'].includes(kind))return null; const c=plTalkCtx(kind,p), topic=plTalkTopic(kind,c), st=plTalkStage(c.bond), v=c.voice;
  const salt=[p.id,kind,topic,v,st,G.day].join(':');
  const PL=PLTK_PLACE[kind], places=kind==='mil'&&c.sangmu?PL.sangmu:PL.all||(c.season?PL.season:PL.off);
  const lines=[{w:'nar',t:plTalkPick(PLTK_BOND[st],'b:'+salt)},{w:'me',t:plTalkPick(PLTK_OPEN[kind],'o:'+salt)}];
  if(kind==='meal'){ const m=plTalkPick(plTalkPool(PLTK_MEAL,v,c),'m:'+salt); if(m)lines.push({w:'them',t:m}); }
  lines.push({w:'them',t:plTalkPick(plTalkPool(PLTK_SAY[topic],v,c),'s:'+salt)});
  const prob=PLTK_PROB.has(topic);
  return {k:kind,pid:p.id,day:G.day,place:plTalkPick(places,'p:'+salt),topic,prob,voice:v,stage:st,salt,lines,choices:PLTK_CH.map(x=>prob||!x.l2?x.l:x.l2)}; }
/* answer i (0 listen, 1 cheer, 2 light): words only, same effect for every choice */
function plTalkEnd(sc,i){ const ch=PLTK_CH[i]; if(!sc||!ch)return []; const k=ch.k, salt=sc.salt+':'+k;
  const M=PLTK_ME[k], me=k==='listen'?(sc.prob?M.prob:M.ok):k==='cheer'?(sc.topic==='inj'?M.inj:sc.topic==='mil'?M.mil:sc.prob?M.prob:M.ok):(M[sc.k]||M.all);
  const RB=k==='listen'?PLTK_RE.listen[sc.prob?'prob':'ok']:PLTK_RE[k];
  return [{w:'me',t:plTalkPick(me,'e:'+salt)},{w:'them',t:plTalkPick(plTalkPool(RB,sc.voice,{}),'r:'+salt)}]; }
/* result in stage words (never numbers): bond and mood change of one act */
const plTalkWord=(d,a,b,c)=>d<=.01?'그대로':d<a?'약간 올라감':d<b?'조금 올라감':d<c?'꽤 올라감':'크게 올라감';
function plTalkResult(b0,b1,m0,m1,l0,l1){ const L=['친밀도 '+plTalkWord(b1-b0,1.5,3,4.5),'선수 기분 '+plTalkWord(m1-m0,.75,1.5,3)]; if(l0&&l1&&l0!==l1)L.push(l0+' → '+l1); return L; }
