/* ===== 기자 인터뷰·인터뷰 기사 =====
   단장 인터뷰: FA 영입·이탈, 트레이드, 감독 선임·경질, 주축 부상, 트레이드 마감, 시즌 결산, 연승 때 기자가 인터뷰를 요청한다.
   소식함에서 '인터뷰 참여하기'를 누르면 질문 3개에 답한다. 답변은 팬 여론·언론 논조·선수 기분·감독 관계를 움직이고,
   공약(가을야구·우승·FA 큰손)을 하면 시즌 뒤 지켰는지에 따라 다시 평가받는다. 거절하면 '단장 침묵' 기사가 난다.
   감독·선수 인터뷰 기사: 경기·부상 복귀·불만·수상 등으로 감독과 선수가 한 말을 기사로 낸다(감독 말투 유형을 따른다) */
const REPORTERS=['김도윤','박서진','이하람','정우성','최가은','한지후','윤세라','오태민'];
function ivFx(fan,press,o){ return Object.assign({fan,press},o||{}); }
/* 질문 묶음: 상황별 3문항. tone은 화면 표시용 */
function ivBuild0(k,d){ if(k==='ps_prepare'){ const P=G.ps, i=P&&P.lg2&&P.seedsL?P.seedsL.findIndex(x=>x&&x[0]===d.tid):-1, L=i>=0?(P.lgN&&P.lgN[i])||lg2Name(i):'', nx=L?'가을야구':'한국시리즈'; /* plan stage 7: a league's first when split */ return [{q:`${d.y??G.year} ${L?L+' 1위':'정규시즌 1위'}를 확정했습니다. ${nx}까지 무엇을 가장 먼저 준비하시겠습니까?`,opts:[['신중',`"회복과 건강부터 챙기겠습니다. 좋은 몸 상태로 ${nx}를 맞는 것이 우선입니다."`],['설명','"상대 전력과 매치업을 점검하겠습니다. 준비한 내용을 현장과 차분히 공유하겠습니다."'],['감사','"긴 시즌을 이겨 낸 선수단을 믿습니다. 평소의 야구를 할 수 있도록 뒷받침하겠습니다."']].map(([tone,t])=>({tone,t:mySayTail(t,tone),fx:ivFx(0,0)}))}]; } if(k==='pdrama')return pdIvQs(d); /* 선수 갈등 질문(29b_player_drama) */ const P=d.pid!=null?G.players[d.pid]:null; const nm=P?P.name:''; const m=G.mgr[G.user]; const mn=m&&!m.interim?m.name+' 감독':'감독';
  /* 질문 문장은 상황(지난 시즌 순위)과 인터뷰마다 바뀐다(플레이테스트 4 #16) */
  const sd=(G.ivSeq||0)+1, pk=L=>L[Math.abs(Math.round(hn('ivq'+k,sd)*1000))%L.length]; let lastRk=0; if(period()==='off'||period()==='pre'){ const ord=(G.last&&G.last.order)||[]; lastRk=ord.findIndex(x=>(x.tid??x)===G.user)+1; }
  const tiQ=lastRk?clubTitleInfo(G.user):null; /* cafe 11-28: ask a champion as a champion */ const goalQ=tiQ&&tiQ.def?pk(tiQ.streak>=2?[`${tiQ.streak}년 연속 우승입니다. ${tiQ.streak+1}연패도 가능하다고 보십니까?`,`왕조라는 말이 나옵니다. 올해 목표는 어디입니까?`]:[`디펜딩 챔피언입니다. 2연패 부담은 없습니까?`,`우승 다음 시즌은 어렵다고들 합니다. 어떻게 준비하셨습니까?`]):lastRk>=7?pk([`지난 시즌 ${lastRk}위였습니다. 올해는 달라질 수 있습니까?`,`하위권 평가를 받습니다. 올해 목표는 어디까지입니까?`]):lastRk&&lastRk<=3?pk([`지난 시즌 ${lastRk}위였습니다. 올해는 더 위를 봅니까?`,`우승 후보라는 평가가 많습니다. 목표를 말씀해 주시죠.`]):pk([`올 시즌 목표를 말씀해 주시죠.`,`팬들이 가장 궁금해하는 건 목표입니다. 어디까지 보십니까?`,`올해 이 팀의 목표 순위는 어디입니까?`]);
  const goal=[goalQ,[
    ['우승 공약','"우승에 도전합니다. 그만한 전력을 만들었습니다."',ivFx(3,1,{prom:'champ'})],
    ['자신감','"가을야구는 반드시 갑니다."',ivFx(2,1,{prom:'ps'})],
    ['신중','"한 경기씩 이기다 보면 결과가 따라올 겁니다."',ivFx(0,1)],
    ['현실','"아직 만들어 가는 팀입니다. 성장하는 과정을 봐 주십시오."',ivFx(-1,1)]]];
  const mgrQ0=[pk([`${mn}에 대한 신뢰는 변함없습니까?`,`${mn}과(와) 호흡은 어떻습니까?`,`${mn} 운영에 만족하십니까?`]),[
    ['지지','"전적으로 믿습니다. 현장은 감독이 맡는 겁니다."',ivFx(0,1,{mgr:5})],
    ['압박','"결과로 보여 줘야 합니다. 모든 건 성적이 말해 줄 겁니다."',ivFx(0,1,{mgr:-6})],
    ['회피','"그 얘기는 시즌 끝나고 하겠습니다."',ivFx(0,-1,{mgr:-2})]],{hard:2}];
  /* 12-16: the manager question fits the bench as it is now: an empty seat (interim) or a manager who just arrived is not asked about trust or his future */
  const MS=ivMgrSit();
  const mgrVacQ=[pk([`감독 자리가 비어 있습니다. 정식 감독은 언제 선임합니까?`,`감독대행 체제가 이어지고 있습니다. 새 감독 계획은요?`]),[
    ['신속','"빠르게 결정하겠습니다. 후보는 이미 보고 있습니다."',ivFx(1,0)],
    ['신중','"서두르지 않겠습니다. 맞는 분을 찾겠습니다."',ivFx(0,1)],
    ['대행','"당분간 지금 체제로 갑니다. 대행도 잘해 주고 있습니다."',ivFx(-1,0)]],{hard:1}];
  const mgrNewQ=[pk([`${mn} 부임 뒤 첫인상은 어떻습니까?`,`새로 온 ${mn}에게 무엇을 기대합니까?`]),[
    ['신뢰','"기대한 그대로입니다. 현장은 믿고 맡깁니다."',ivFx(0,1,{mgr:4})],
    ['주문','"빨리 팀에 색깔을 입혀 주길 바랍니다."',ivFx(1,0,{mgr:-2})],
    ['지켜봄','"이제 시작입니다. 결과는 조금 더 보고 말하겠습니다."',ivFx(0,0)]],{hard:0,qv:[c=>`${c.mn}과(와) 손발은 맞춰 가고 있습니까?`,c=>`${c.mn} 체제에서 무엇이 달라졌습니까?`,c=>`감독 교체, 지금까지는 성공적입니까?`]}];
  const mgrQ=MS.k==='set'?mgrQ0:MS.k==='new'?mgrNewQ:mgrVacQ;
  const faQ=[`겨울 FA 시장, 움직일 계획입니까?`,[
        ['큰손','"필요하면 과감하게 쓰겠습니다. 기대하셔도 좋습니다."',ivFx(3,0,{prom:'fa'})],
        ['신중','"꼭 필요한 자리만 보겠습니다."',ivFx(0,1)],
        ['육성','"외부 영입보다 내부 육성에 집중합니다."',ivFx(-2,1,{young:3})]],{hard:0}];
  const Q={
    fdrama:fdramaQ(nm,d), /* 외국인 선수 사건(73_foreign_drama) */
    fa_sign:[[`${nm} 선수를 영입한 배경이 궁금합니다.`,[
        ['자신감','"우리 팀에 가장 필요한 선수였습니다. 전력의 마지막 조각입니다."',ivFx(2,0,{mor:[d.pid,4]})],
        ['신중','"오래 지켜본 선수입니다. 데이터로 충분히 검증했습니다."',ivFx(1,2)],
        ['공 넘기기',`"${mn}이 강하게 원했습니다."`,ivFx(0,-1,{mgr:3})]]],
      [`계약 규모가 크다는 지적이 있습니다.`,[
        ['자신감','"몸값은 실력으로 증명할 겁니다."',ivFx(1,-1,{mor:[d.pid,2]})],
        ['신중','"시장 가격을 반영한 합리적인 계약입니다."',ivFx(0,1)],
        ['회피','"금액 얘기는 하지 않겠습니다."',ivFx(-1,-2)]]], goal],
    fa_lost:[[`${nm} 선수를 놓쳤습니다. 이유가 무엇입니까?`,[
        ['솔직','"끝까지 최선을 다했지만 조건 차이가 컸습니다."',ivFx(0,1)],
        ['원칙','"정해 둔 기준을 넘는 계약은 하지 않습니다."',ivFx(-1,2)],
        ['비판','"선수가 돈을 택한 겁니다."',ivFx(-2,-3,{team:-2})]]],
      [`빈자리는 어떻게 메웁니까?`,[
        ['육성','"내부에 준비된 선수가 있습니다. 기회를 주겠습니다."',ivFx(0,1,{young:3})],
        ['영입','"시장에서 대안을 찾고 있습니다. 곧 소식을 드리겠습니다."',ivFx(2,0,{prom:'fa'})],
        ['회피','"지켜봐 주십시오."',ivFx(-1,-1)]]], goal],
    trade:[[`이번 트레이드, 팬들 사이에서 의견이 갈립니다.`,[
        ['자신감','"지금 우리에게 필요한 거래였습니다. 결과로 말하겠습니다."',ivFx(1,0)],
        ['설명','"양 팀 모두 필요한 걸 얻은 거래라고 봅니다."',ivFx(0,2)],
        ['미래','"당장보다 2~3년 뒤를 본 결정입니다."',ivFx(-1,1,{young:2})]]],
      [`떠난 선수에게 한마디 해 주시죠.`,[
        ['감사','"팀을 위해 헌신해 준 선수입니다. 진심으로 고맙습니다."',ivFx(2,1,{team:1})],
        ['담담','"프로의 세계입니다. 새 팀에서 잘하길 바랍니다."',ivFx(0,0)],
        ['냉정','"우리 계획에 맞지 않았을 뿐입니다."',ivFx(-2,-1,{team:-2})]]], mgrQ],
    injury:[[`${nm} 선수의 부상 공백이 큽니다.`,[
        ['육성','"그 자리는 젊은 선수들에게 기회입니다."',ivFx(0,1,{young:3})],
        ['영입','"외부 보강도 검토하고 있습니다."',ivFx(2,0,{prom:'fa'})],
        ['담담','"부상도 시즌의 일부입니다. 있는 선수로 버팁니다."',ivFx(-1,1)]]],
      [`복귀를 서두를 계획입니까?`,[
        ['보호','"절대 서두르지 않습니다. 선수 몸이 먼저입니다."',ivFx(0,2,{mor:[d.pid,4]})],
        ['기대','"빨리 돌아와 주길 바랍니다. 팀에 꼭 필요한 선수입니다."',ivFx(1,0,{mor:[d.pid,-2]})],
        ['의무팀','"의무팀 판단에 맡기겠습니다."',ivFx(0,1)]]], mgrQ],
    preseason:[goal,...(()=>{ const F=(foreignOf(G.user)||[]).filter(p=>p.foreign==='용병'&&p.fy===G.year); if(!F.length)return []; const f=F[0]; return [[pk([`새 외국인 ${f.name} 선수에 대한 기대가 큽니다.`,`외국인 선수 구성이 끝났습니다. ${f.name} 선수는 어떤 역할입니까?`]),[
        ['기대','"우리 팀에 꼭 맞는 선수입니다. 첫 달부터 보여 줄 겁니다."',ivFx(1,0,{mor:[f.id,4]})],
        ['신중','"리그 적응이 먼저입니다. 시간을 주겠습니다."',ivFx(0,1,{mor:[f.id,2]})],
        ['냉정','"외국인 선수는 성적으로 말합니다. 안 되면 바꿉니다."',ivFx(-1,0,{mor:[f.id,-4]})]]]]; })(),[`올 시즌 가장 기대하는 선수는 누구입니까?`,(d.cand||[]).slice(0,3).map(id=>{ const q=G.players[id]; return ['칭찬',`"${q?q.name:''} 선수입니다. 올해 일을 낼 겁니다."`,ivFx(1,0,{mor:[id,6]})]; }).concat([['단합','"한 명을 꼽을 수 없습니다. 모두가 주인공입니다."',ivFx(0,1,{team:1})]])], mgrQ],
    deadline:[[`트레이드 마감이 지났습니다. 만족하십니까?`,[
        ['자신감','"필요한 건 다 했습니다. 이제 선수들이 보여 줄 차례입니다."',ivFx(1,0)],
        ['아쉬움','"아쉬움이 남습니다. 원하던 조건이 나오지 않았습니다."',ivFx(-1,2)],
        ['다음','"무리한 거래보다 시즌 뒤를 준비하는 게 맞다고 봤습니다."',ivFx(-1,1,{young:1})]]], goal.map((x,i)=>i===0?'남은 시즌 목표는 무엇입니까?':x), mgrQ],
    season_end:k==='season_end'?ivSeasonEndQs(MS,mn,faQ,mgrNewQ,mgrVacQ):null,
    streak_win:[[`${d.n}연승입니다. 비결이 뭡니까?`,[
        ['공 돌리기','"선수들과 코칭스태프 덕분입니다."',ivFx(1,1,{team:2,mgr:2})],
        ['자신감','"겨울에 준비한 대로 되고 있습니다."',ivFx(1,0)],
        ['경계','"아직 시즌은 깁니다. 들뜨지 않겠습니다."',ivFx(0,2)]]], goal.map((x,i)=>i===0?'이 기세라면 목표를 높여도 되겠습니까?':x), mgrQ]};
  /* 12-16 (cafe 냐옹지마): a GM who took the club after the season (new-game winter start, hired in the stove league) or during it gets an
     inauguration interview (goal, predecessor, manager, first winter), never last season's review. 'stove' is the Nov 3 slot of a GM who already had his inauguration interview. */
  if(k==='gm_hire'||k==='stove'){ const A=G.ivApp&&G.ivApp.tid===G.user&&G.gmSinceD!=null&&G.ivApp.d>=G.gmSinceD?G.ivApp:null, W=G.winS&&G.winS.pred&&G.winS.pred.d===G.gmSinceD?G.winS.pred:null;
    const pred=(A&&A.pred)||(W&&W.name)||'', from=A&&A.from!=null&&A.from!==G.user?A.from:null, per=period(), mid=per==='season';
    const lo=(G.last&&G.last.order)||[], lastRk=lo.findIndex(x=>(x&&x.tid!=null?x.tid:x)===G.user)+1, lastY=G.last&&G.last.y, champPrev=lastY!=null&&!!(G.history||[]).find(h=>h.y===lastY&&h.champ===G.user), nT=(G.teams||[]).length||10;
    const goodPrev=champPrev||(lastRk>0&&lastRk<=Math.round(nT*.3)); let rec=''; try{ const r=G.sea&&G.sea.rec&&G.sea.rec[G.user]; if(r&&r.w+r.l)rec=`${r.w}승 ${r.l}패`; }catch(e){}
    const moveQ=from!=null?[`${tshort(from)}을(를) 떠나 ${tshort(G.user)}에 왔습니다. 왜 이 팀입니까?`,[
        ['도전','"새 도전이 필요했습니다. 이 팀이라면 해 볼 만합니다."',ivFx(1,1)],
        ['비전','"구단이 보여 준 비전과 지원 약속이 컸습니다."',ivFx(1,0,{own:1})],
        ['감사','"전 구단 팬들께 감사드립니다. 이제는 이 팀만 보겠습니다."',ivFx(1,1)]],{hard:1,qv:[c=>`이직을 결심한 이유가 궁금합니다.`,c=>`${tshort(from)} 팬들은 서운해합니다. 한마디 해 주시죠.`,c=>`왜 지금, 왜 ${c.T}입니까?`]}]:null;
    const aimQ=mid?[rec?`시즌 도중 ${rec} 팀을 맡았습니다. 남은 시즌 목표는 무엇입니까?`:`시즌 도중 지휘봉을 잡았습니다. 남은 시즌 목표는 무엇입니까?`,[
        ['반등','"남은 경기에서 반드시 반등하겠습니다."',ivFx(2,0)],
        ['재정비','"올해는 팀을 다시 짜는 시간으로 쓰겠습니다."',ivFx(-1,1,{young:2})],
        ['신중','"먼저 팀 사정을 파악하겠습니다. 판단은 그다음입니다."',ivFx(0,1)]],{hard:0,qv:[c=>`시즌 중 취임입니다. 가장 먼저 손볼 곳은 어디입니까?`,c=>c.rk?`현재 ${c.rk}위입니다. 올해 무엇을 기대할 수 있습니까?`:'',c=>`남은 시즌, 팬들은 무엇을 기대하면 됩니까?`,c=>`급하게 맡은 자리입니다. 각오를 듣고 싶습니다.`]}]
      :[`취임을 축하드립니다. 어떤 팀을 만들고 싶으십니까?`,[
        champPrev?['정상 수성','"우승 전력을 지키는 게 먼저입니다. 정상을 지키겠습니다."',ivFx(2,1,{prom:'champ'})]:['가을야구','"첫 시즌부터 가을야구에 도전합니다."',ivFx(2,1,{prom:'ps'})],
        ['재건','"기초부터 다시 다지겠습니다. 시간이 걸려도 단단한 팀을 만들겠습니다."',ivFx(-1,2,{young:2})],
        ['신중','"먼저 팀을 제대로 파악하겠습니다. 말보다 결과로 보여 드리겠습니다."',ivFx(0,1)]],{hard:0,qv:[c=>`${c.T} 단장으로서 첫 목표를 말씀해 주시죠.`,c=>`새 단장으로서 가장 먼저 바꾸고 싶은 것은 무엇입니까?`,c=>`팬들이 새 단장에게 기대하는 게 많습니다. 어떤 야구를 보여 주시겠습니까?`,c=>A&&A.wasU?`공백 끝에 다시 현장으로 돌아오셨습니다. 각오는요?`:`취임 일성을 듣고 싶습니다.`]}];
    const prevQ=[pred?(mid&&rec?`${pred} 전임 단장에게서 ${rec} 팀을 이어받았습니다. 전임 체제를 어떻게 보십니까?`:lastRk&&!mid?`${pred} 전임 단장 체제에서 지난 시즌 ${lastRk}위였습니다. 어떻게 평가하십니까?`:`${pred} 전임 단장 체제를 어떻게 평가하십니까?`)
        :(lastRk&&!mid?`지난 시즌 ${lastRk}위 팀을 맡으셨습니다. 전임 체제를 어떻게 보십니까?`:`전임 체제를 어떻게 보십니까?`),[
        ['존중','"좋은 토대를 남겨 주셨습니다. 이어 갈 건 잇겠습니다."',ivFx(0,2,{team:1})],
        goodPrev?['변화','"좋은 팀이지만 바꿀 건 바꾸겠습니다."',ivFx(-1,1,{team:-1})]:['변화','"바꿔야 할 게 많습니다. 제 방식으로 새로 짜겠습니다."',ivFx(2,0,{team:-1,own:1})],
        ['말 아낌','"지난 일보다 앞으로가 중요합니다."',ivFx(0,0)]],{hard:1,qv:[c=>champPrev?`우승팀을 물려받았습니다. 부담은 없습니까?`:'',c=>`전임 단장이 남긴 숙제는 무엇이라고 보십니까?`,c=>`전임 체제에서 이어 갈 것과 버릴 것은 무엇입니까?`,c=>pred?`${pred} 전임 단장과는 인수인계를 하셨습니까?`:'']}];
    const mgrH=MS.k==='set'?[`${mn}과(와) 함께 갑니까?`,[
        ['신뢰',`"현장은 ${mn}께 맡깁니다. 함께 갑니다."`,ivFx(0,1,{mgr:5})],
        ['지켜봄','"직접 보고 판단하겠습니다. 시간이 조금 필요합니다."',ivFx(0,1,{mgr:-2})],
        ['교체 시사','"제 야구와 맞는 감독이 필요할 수도 있습니다."',ivFx(0,0,{mgr:-6})]],{hard:2,qv:[c=>`${c.mn} 체제를 유지합니까?`,c=>`감독 교체 가능성도 열어 두셨습니까?`,c=>`${c.mn}과(와)는 이미 만나셨습니까?`]}]
      :MS.k==='new'&&MS.mine?[`취임하자마자 ${mn}을(를) 선임했습니다. 이유는요?`,[
        ['방향','"우리가 가려는 야구와 가장 잘 맞는 분입니다."',ivFx(1,1,{mgr:3})],
        ['실적','"검증된 지도자입니다. 결과로 보여 주실 겁니다."',ivFx(1,0,{mgr:2})],
        ['육성','"젊은 선수들을 키울 수 있는 분이 필요했습니다."',ivFx(0,1,{young:3,mgr:2})]],{hard:0}]:MS.k==='new'?mgrNewQ:mgrVacQ;
    const fa1=[`첫 겨울입니다. FA 시장에서 움직이겠습니까?`,faQ[1],faQ[2]];
    const nextGoal=[pk([`다음 시즌 목표는 어디까지입니까?`,`새 시즌, 이 팀의 목표 순위는 어디입니까?`]),goal[1],{hard:0}];
    if(k==='stove')Q.stove=[faQ,MS.k==='set'?mgrH:mgrQ,nextGoal];
    else Q.gm_hire=[moveQ||aimQ,moveQ?aimQ:prevQ,mgrH,...(per==='off'?[fa1]:[])]; }
  /* 감독 선임·경질 직후 */
  if(k==='mgr_hire'){ const M=G.mgr[G.user]; const nm2=M?M.name:''; const pl=M&&M.pl?Object.keys(M.pl).map(x=>MPL[x].l):[];
    Q.mgr_hire=[[`${nm2} 감독을 선임한 이유는 무엇입니까?`,[
        ['방향','"우리가 가려는 야구와 가장 잘 맞는 분입니다."',ivFx(1,1,{mgr:3})],
        ['실적','"검증된 지도자입니다. 결과로 보여 주실 겁니다."',ivFx(1,0,{mgr:2})],
        ['육성','"젊은 선수들을 키울 수 있는 분이 필요했습니다."',ivFx(0,1,{young:3,mgr:2})]]],
      [pl.length?`영입 면담에서 '${pl[0]}' 약속을 받았다는 얘기가 있습니다.`:`단장과 감독의 역할은 어떻게 나눕니까?`,pl.length?[
        ['인정','"서로 생각을 맞추고 시작했습니다. 그 정도는 당연한 일입니다."',ivFx(0,1,{mgr:-1})],
        ['부인','"현장은 전적으로 감독이 맡습니다. 조건을 단 건 없습니다."',ivFx(0,-1,{mgr:2})],
        ['노코멘트','"내부 얘기는 하지 않겠습니다."',ivFx(0,-1)]]:[
        ['분명','"선수 구성은 프런트, 기용은 감독입니다. 그 선은 지킵니다."',ivFx(0,2,{mgr:2})],
        ['협업','"늘 상의하겠습니다. 생각이 다를 때는 대화로 풉니다."',ivFx(0,1,{mgr:1})],
        ['개입','"방향이 다르면 프런트가 말할 겁니다."',ivFx(0,0,{mgr:-3})]]], goal]; }
  if(k==='mgr_fire'){ const nmF=d.nm||'전임';
    Q.mgr_fire=[[`${nmF} 감독을 경질한 이유가 무엇입니까?`,[
        ['성적','"결과가 나오지 않았습니다. 변화가 필요했습니다."',ivFx(0,1)],
        ['방향','"팀이 가려는 방향과 맞지 않았습니다."',ivFx(-1,1)],
        ['감사','"그동안 애써 주신 데 감사드립니다. 제 결정에 대한 책임도 지겠습니다."',ivFx(1,2,{team:1})]]],
      [`시즌 중 감독 교체, 선수단이 흔들리지 않겠습니까?`,[
        ['신뢰','"선수들은 프로입니다. 금방 추스를 겁니다."',ivFx(0,0,{team:1})],
        ['소통','"제가 직접 선수들과 얘기하겠습니다."',ivFx(1,1,{team:2})],
        ['냉정','"흔들릴 선수라면 거기까지입니다."',ivFx(-1,-1,{team:-2})]]],
      [`새 감독은 언제 선임합니까?`,[
        ['신속','"빠르게 결정하겠습니다. 후보는 이미 보고 있습니다."',ivFx(1,0)],
        ['신중','"서두르지 않겠습니다. 맞는 분을 찾겠습니다."',ivFx(0,1)],
        ['대행','"당분간 감독대행 체제로 갑니다."',ivFx(-1,0)]]]]; }
  /* 후속 질문: 앞선 인터뷰에서 크게 화제가 된 말의 진의를 다시 묻는다 */
  if(k==='follow'){ const pv=d.prev||{}; const A=pv.ans||[]; const L=[];
    const promA=A.find(a=>a.fx&&a.fx.prom); if(promA)L.push([`앞선 인터뷰에서 ${({champ:'우승',ps:'가을야구',fa:'FA 큰손'})[promA.fx.prom]} 이야기를 하셨습니다. 부담되지 않습니까?`,[
      ['고수','"한 말은 지킵니다. 부담보다 책임감입니다."',ivFx(1,0)],['한발 물러섬','"목표가 그렇다는 뜻이었습니다. 숫자로 약속한 건 아닙니다."',ivFx(-2,1)],['노코멘트','"이미 말씀드렸습니다."',ivFx(0,-1)]]]);
    const mgrA=A.find(a=>a.fx&&a.fx.mgr<0); if(mgrA)L.push([`감독 거취를 두고 말이 많습니다. 경질을 염두에 두신 겁니까?`,[
      ['진화','"감독에 대한 신뢰는 그대로입니다. 오해입니다."',ivFx(0,1,{mgr:4})],['압박 유지','"성적이 나오면 아무 문제 없습니다."',ivFx(0,0,{mgr:-3})],['노코멘트','"감독 얘기는 여기까지 하겠습니다."',ivFx(0,-1)]]]);
    const negA=A.find(a=>a.fx&&(a.fx.team<0||['비판','냉정'].includes(a.tone))); if(negA)L.push([`그 발언에 선수단 반응이 좋지 않다는 얘기가 있습니다.`,[
      ['사과','"제 말이 지나쳤습니다. 선수들에게 직접 얘기하겠습니다."',ivFx(1,1,{team:3})],['해명','"선수들을 탓하려던 건 아니었습니다. 전달이 잘못됐습니다."',ivFx(0,1,{team:1})],['정면','"프로라면 듣고 이겨 내야 합니다."',ivFx(-1,-1,{team:-2})]]]);
    if(!L.length)L.push([`${pv.outlet||'앞선'} 인터뷰 발언이 화제입니다. 진의가 무엇입니까?`,[
      ['해명','"말씀드린 그대로입니다. 다른 뜻은 없습니다."',ivFx(0,1)],['덧붙임','"조금 더 설명드리면, 팀이 가는 방향을 말한 겁니다."',ivFx(1,1)],['노코멘트','"더 드릴 말씀은 없습니다."',ivFx(0,-1)]]]);
    Q.follow=L.slice(0,2); }
  /* 감독 언론 발언·시즌 구상 관련 질문(11-12) */
  if(k==='mgr_media'){ Q.mgr_media=[[`${mn}이(가) ${d.say||'프런트에 불만을 드러냈습니다'} 단장의 생각은 어떻습니까?`,[
        ['존중','"감독님 말씀도 일리가 있습니다. 내부에서 충분히 이야기하겠습니다."',ivFx(1,1,{mgr:2})],
        ['선 긋기','"구단의 방향은 프런트가 정합니다. 현장은 현장의 일을 하면 됩니다."',ivFx(-1,0,{mgr:-4})],
        ['책임','"보강이 부족했다면 제 책임입니다. 방법을 찾겠습니다."',ivFx(2,1,{mgr:3})]]],
      [`감독과 단장 사이가 틀어졌다는 이야기가 나옵니다.`,[
        ['부인','"사이가 틀어졌다면 이렇게 매일 통화하겠습니까."',ivFx(0,0,{mgr:1})],
        ['인정','"생각이 다른 부분은 있습니다. 그게 건강한 겁니다."',ivFx(0,1)],
        ['경고','"공개적으로 할 말은 아니었다고 봅니다."',ivFx(-1,1,{mgr:-3})]]]]; }
  if((k==='preseason'||k==='mediaday')&&Q[k]&&G.mcf&&G.mcf.plan&&G.mcf.plan.y===G.year&&m&&!m.interim){ const P=G.mcf.plan, yp=P.yng!=null?G.players[P.yng]:null;
    Q[k]=Q[k].concat([[`${mn}의 시즌 구상${yp?`에 ${yp.name}의 1군 기회가 ${P.youthT?'들어 있는데':'빠져 있는데'}`:'을 들으셨을 텐데'}, 단장도 같은 생각입니까?`,[
        ['한 몸','"감독님 구상이 곧 구단 구상입니다."',ivFx(0,1,{mgr:2})],
        ['다른 생각','"큰 방향은 같고, 세부는 계속 맞춰 가겠습니다."',ivFx(0,0)],
        ['단장 색깔','"젊은 선수에게 기회를 주는 건 구단의 원칙입니다. 감독님도 아십니다."',ivFx(2,0,{mgr:-2})]]]]); }
  return (Q[k]||Q.preseason).map(([q,opts,meta])=>({q,opts:opts.map(([tone,t,fx])=>({tone,t:mySayTail(t,tone),fx})),...(meta||{})})); } /* 답변 끝에 단장 말투 한마디. meta: qv (extra wordings, 52b ivBuild), hard (how pointed the question is: order by reporter) */
/* 12-16: where the GM stands in the season just played. late: took the club after the postseason (the season is the predecessor's);
   part: took it during the season (record since the appointment); res: champ | good | mid | bad, by final place, postseason and the preseason projection (G.proj) */
function ivSeasonSit(){ const me=G.user, y=G.year, L=G.last&&G.last.y===y?G.last:null, ord=(L&&L.order)||[], rk=ord.findIndex(x=>(x&&x.tid!=null?x.tid:x)===me)+1, n=(G.teams||[]).length||10;
  const pr=Array.isArray(G.proj)?G.proj.indexOf(me)+1:0, champ=!!(L&&G.ps&&G.ps.champ===me), ps=!!(L&&G.ps&&Array.isArray(G.ps.seeds)&&G.ps.seeds.includes(me));
  const J=G.gmJoin&&G.gmJoin.y===y&&G.gmJoin.tid===me?G.gmJoin:null, r=(G.sea&&G.sea.rec&&G.sea.rec[me])||{};
  const pw=J?Math.max(0,(r.w||0)-(J.w||0)):0, pl=J?Math.max(0,(r.l||0)-(J.l||0)):0, late=!!(J&&(J.psDone||pw+pl===0)), part=J&&!late?{w:pw,l:pl}:null, dv=pr&&rk?pr-rk:0; /* joined after the last regular-season game (during the postseason): not his season either */
  const res=!rk?'mid':champ?'champ':(ps&&dv>=-1)||dv>=2?'good':(!ps&&(dv<=-2||rk>n*.7))?'bad':'mid';
  return {rk,pr,dv,champ,ps,res,late,part,n}; }
/* the bench now: vac (interim or none), new (hired in the last 40 days; mine = hired by this GM), set */
function ivMgrSit(){ const m=G.mgr&&G.mgr[G.user]; if(!m||m.interim)return {k:'vac',m:m||null}; const nw=m.hD!=null&&G.day-m.hD<=40; return {k:nw?'new':'set',m,mine:nw&&G.gmSinceD!=null&&m.hD>=G.gmSinceD}; }
/* Nov 3 slot: the season review only for a GM who ran (part of) the season; a GM who came after it gets his inauguration interview instead */
function ivNov3Kind(){ if(!ivSeasonSit().late)return 'season_end'; const M=G.ivGmHire; return M&&M.tid===G.user&&M.since===G.gmSinceD?'stove':'gm_hire'; }
/* season review: the first answers fit the result (a champion is not asked to apologise, a last place is not asked to celebrate); a GM who came mid-season is asked about his part only */
function ivSeasonEndQs(MS,mn,faQ,mgrNewQ,mgrVacQ){ const S=ivSeasonSit(); let ev;
  if(S.part){ const {w,l}=S.part; ev=[`시즌 도중 부임해 ${w}승 ${l}패를 거뒀습니다. 부임 뒤를 평가해 주시죠.`,[
      ['만족','"부임 뒤 선수들이 잘 따라와 줬습니다. 고맙다는 말을 하고 싶습니다."',ivFx(2,0,{team:2})],
      ['진단','"팀 사정을 파악한 시간이었습니다. 이제부터 제 계획대로 갑니다."',ivFx(0,2)],
      ['책임','"맡은 뒤의 성적은 제 몫입니다. 핑계 대지 않겠습니다."',ivFx(1,1,{own:1})]],{hard:1,qv:[()=>`부임 뒤 ${w}승 ${l}패입니다. 스스로 몇 점을 주시겠습니까?`,()=>`시즌 중간에 오셔서 짧은 시간이었습니다. 무엇을 확인했습니까?`,c=>`${c.T}을(를) 맡은 뒤 무엇이 달라졌습니까?`,()=>`부임 첫 시즌이 끝났습니다. 소감을 듣고 싶습니다.`]}]; }
  else if(S.res==='champ')ev=[`우승을 축하드립니다. 올 시즌을 돌아본다면요?`,[
      ['공 돌리기','"선수들과 코칭스태프가 만든 우승입니다. 저는 뒤에서 도왔을 뿐입니다."',ivFx(2,1,{team:3,mgr:2})],
      ['다음 목표','"벌써 내년을 봅니다. 정상을 지키겠습니다."',ivFx(2,0,{prom:'champ'})],
      ['겸손','"운도 따랐습니다. 부족했던 점부터 채우겠습니다."',ivFx(0,2)]],{hard:0,qv:[()=>`정상에 섰습니다. 우승의 원동력은 무엇이었습니까?`,()=>`우승 단장이 됐습니다. 소감을 듣고 싶습니다.`,c=>c.rec?`${c.rec}에 우승까지, 가장 기억에 남는 순간은요?`:'',()=>`우승 뒤 가장 먼저 떠오른 얼굴은 누구였습니까?`]}];
  else if(S.res==='good')ev=[S.rk?`${S.rk}위로 시즌을 마쳤습니다. 평가해 주시죠.`:`올 시즌을 평가해 주시죠.`,[
      ['만족','"선수들이 정말 잘해 줬습니다. 고맙다는 말밖에 없습니다."',ivFx(2,0,{team:3})],
      S.ps?['아쉬움','"가을에 한 걸음이 모자랐습니다. 그 한 걸음을 채우겠습니다."',ivFx(1,1)]:['자평','"준비한 방향이 맞았다는 걸 확인했습니다."',ivFx(0,1)],
      ['경계','"좋았던 시즌일수록 빈틈을 먼저 보겠습니다."',ivFx(0,2)]],{hard:0,qv:[()=>S.dv>=2&&S.pr?`예상 ${S.pr}위 팀이 ${S.rk}위까지 올라왔습니다. 비결은요?`:'',()=>S.ps?`가을야구에 나갔습니다. 만족하십니까?`:'',()=>`올 시즌 점수를 매긴다면요?`,()=>`올해 가장 잘한 결정은 무엇이었습니까?`,c=>c.rec?`${c.rec}로 시즌을 마쳤습니다. 무엇이 잘 됐습니까?`:'']}];
  else if(S.res==='bad')ev=[S.rk?`${S.rk}위로 시즌을 마쳤습니다. 책임을 어떻게 지시겠습니까?`:`실패한 시즌이라는 평가가 나옵니다.`,[
      ['반성','"제 책임입니다. 겨울에 바로잡겠습니다."',ivFx(1,2)],
      ['재건','"계획한 재건의 과정입니다. 내년을 봐 주십시오."',ivFx(-2,0,{young:2})],
      ['비판','"선수들이 기대에 못 미쳤습니다."',ivFx(-1,-1,{team:-3})],
      ['외부 탓','"부상과 불운이 겹쳤습니다."',ivFx(-1,-1,{own:-1})]],{hard:2,qv:[()=>`팬들의 실망이 큽니다. 올 시즌을 평가해 주시죠.`,()=>S.pr&&S.rk?`예상 ${S.pr}위 팀이 ${S.rk}위에 그쳤습니다. 무엇이 문제였습니까?`:'',()=>`실패한 시즌이라는 평가에 동의하십니까?`,()=>`올해 가장 아쉬운 결정은 무엇입니까?`]}];
  else ev=[S.rk?`${S.rk}위로 시즌을 마쳤습니다. 평가해 주시죠.`:`올 시즌을 평가해 주시죠.`,[
      ['반성','"기대만큼은 못 했습니다. 제 몫부터 돌아보겠습니다."',ivFx(1,2)],
      ['과정','"결과보다 과정에서 얻은 게 많습니다. 젊은 선수들이 컸습니다."',ivFx(-1,1,{young:2})],
      ['비판','"기대에 못 미친 선수들이 있었습니다."',ivFx(-1,-1,{team:-3})]],{hard:1,qv:[()=>`올 시즌 점수를 매긴다면요?`,()=>`올해 가장 아쉬운 결정은 무엇입니까?`,()=>`시즌을 돌아보면 어떤 생각이 드십니까?`,c=>c.rec?`${c.rec}로 시즌을 마쳤습니다. 만족하십니까?`:'']}];
  const mq=MS.k==='set'?[`${mn}의 거취는요?`,[
      ['재신임','"내년에도 함께 갑니다."',ivFx(0,1,{mgr:6})],
      ['검토','"모든 걸 원점에서 검토하겠습니다."',ivFx(0,1,{mgr:-6})],
      ['노코멘트','"지금 드릴 말씀은 없습니다."',ivFx(0,-1,{mgr:-2})]],{hard:2}]:MS.k==='new'?mgrNewQ:mgrVacQ;
  return [ev,mq,faQ]; }
const IV_TOPIC={ps_prepare:'가을야구 준비',mediaday:'개막 미디어데이',ps_md:'포스트시즌 미디어데이',mgr_hire:'감독 선임',mgr_fire:'감독 경질',mgr_media:'감독 발언',follow:'후속 질문',gm_hire:'단장 취임',stove:'스토브리그 구상',fa_sign:'FA 영입',fa_lost:'FA 이탈',trade:'트레이드',injury:'주축 부상',preseason:'미디어데이',deadline:'트레이드 마감',season_end:'시즌 결산',streak_win:'연승'};
/* New preparation work always owns its RNG, including callers already inside a seeded game transaction. */
function psPrepareRun(key,run){return withRng(rngHash('ps-prepare',key),()=>{const undo=settlementUndo();try{return run();}catch(e){undo();throw e;}});}
const IV_FOLLOW_DAYS=3;
function ivRequest(k,d){if(k==='ps_prepare')return psPrepareRun('request:'+(d?.y??G.year)+':'+G.user,()=>ivRequest0(k,d));if(ivNx(k,d))return withRng(rngHash('iv-nx','request',k,G.year,G.day),()=>ivRequest0(k,d)); /* 12-08 situation interviews never touch the main RNG */return ivRequest0(k,d);}
function ivRequest0(k,d){ if(G.unemp)return; d=d||{}; if(k==='ps_prepare'&&d.tid!==G.user)return; const nxI=G.iv&&G.iv.nx?G.iv:null, cur=nxI?nxI.base||null:G.iv, sit=ivNx(k,d); /* 12-08: an open/recent situation interview (nx) never blocks or delays a regular one; the regular cooldown keeps reading the last regular interview */
  if(sit&&(nxI&&!nxI.done||G.iv&&G.day-G.iv.day<8&&k!=='follow'))return; if(cur&&!cur.done&&cur.exp>=G.day)return; if(cur&&G.day-cur.day<8&&!['preseason','season_end','gm_hire','stove','deadline','mgr_hire','mgr_fire','follow','ps_prepare'].includes(k))return;
  const R0=repPick(); const outlet=R0.outlet, rep=R0.name; const qs=ivBuild(k,d,R0); if(!qs.length||qs.some(q=>!q.opts.length))return; if(k!=='follow'&&k!=='ps_prepare'){ const pq=ivPPQ(); if(pq)qs.push(pq); } /* 마지막 질문: 언론 플레이 기회 */
  if(!sit&&nxI&&!nxI.done){ nxI.done=true; nxI.void=true; } G.iv={id:(G.ivSeq=(G.ivSeq||0)+1),k,d,outlet,rep,repId:R0.id,qs,i:0,ans:[],exp:G.day+(k==='follow'?IV_FOLLOW_DAYS:5),done:false,day:G.day}; if(sit){ G.iv.nx=1; G.iv.base=cur||null; }
  if(ivDelegNow(k,d)){ ivDelegRun(); return; } /* cafe 12-14: delegated interviews (generation above is unchanged) */
  if(k==='follow'&&G.cfg&&G.cfg.ivFolDel){ /* 후속 질문은 홍보팀이 대신 답한다(사용자 11-12): 문항마다 팬·언론 손해가 가장 작은 무난한 답 */ ivAuto();
    mail('홍보팀',`[후속 질문] ${outlet}: 홍보팀이 대신 답했습니다`,`${outlet} ${rep} 기자의 후속 질문에 홍보팀이 단장님 대신 무난하게 답했습니다. 직접 답하려면 설정 > 게임 설정의 '후속 질문 홍보팀에 맡기기'를 끄세요.`,{kind:'언론'}); return; }
  mail('홍보팀',`[인터뷰 요청] ${outlet}: ${IV_TOPIC[k]||'현안'}`,`${outlet} ${rep} 기자가 ${IV_TOPIC[k]||'현안'} 관련 단장 인터뷰를 요청했습니다. 질문은 ${qs.length}개입니다.\n\n${k==='ps_prepare'?'감독·선수 미디어데이와 별도로 준비 방향을 듣는 단장 인터뷰입니다. 5일 안에 응할 수 있습니다.':"답변에 따라 팬 여론·언론 논조·선수 기분·감독과의 관계가 달라집니다. 5일 안에 응하지 않으면 '단장 침묵' 기사가 나갑니다."}`,{imp:true,kind:'언론',acts:[{l:'인터뷰 참여하기',a:'ivOpen',v:G.iv.id},{l:'정중히 거절',a:'ivSkip',v:G.iv.id}]}); }
/* 홍보팀 대리 답변: 문항마다 팬·언론 손해가 가장 작은 무난한 답 */
function ivAuto(){ let n=0; while(G.iv&&!G.iv.done&&n++<8){ const q=G.iv.qs[G.iv.i]; if(!q)break; let bj=0,bv=-1e9; q.opts.forEach((o,j)=>{ const f=o.fx||{}; const v=(f.fan||0)+(f.press||0)+(f.own||0)-Math.abs(f.team||0)*.3-Math.abs(f.mgr||0)*.3-(o.tone==='노코멘트'?.5:0); if(v>bv){ bv=v; bj=j; } }); if(ivAnswer(bj)==null)break; } return !!(G.iv&&G.iv.done); }
/* cafe 12-14 (특마리베라): interview delegation. G.auto.iv: 'self' (absent = old saves) | 'imp' (new games: only important ones come to the GM) | 'all'.
   Generation and its main R() draws are untouched; only the answer step branches. Auto answers use ivAuto's neutral pick, and they, their article
   and the follow-up check run on a hashed stream, so the main RNG sees exactly what an unanswered direct interview sees. No popup, no stop. */
const IV_MODES=[['self','직접'],['imp','중요한 것만 직접'],['all','모두 맡김']];
const IV_IMP=new Set(['ps_prepare','ps_md','mediaday','mgr_hire','mgr_fire','fa_sign','fa_lost','trade','deadline','season_end','gm_hire','stove','streak_win','follow']);
function ivMode(){ const v=G&&G.auto&&G.auto.iv; return v==='imp'||v==='all'?v:'self'; }
function ivImportant(k,d){ if(IV_IMP.has(k))return true; if(k==='lstreak'&&((d&&d.n)||0)>=7)return true;
  try{ if(period()==='season'&&dobj(G.day).m>=9&&raceEq(G.user,rankOf(G.user))<=7)return true; /* plan stage 7: league race when split */ }catch(e){} return false; } /* September race: any interview while the club is within reach of the postseason */
function ivDelegNow(k,d){ if(k==='ps_prepare'||WORLD_BUILD||G.unemp)return false; const m=ivMode(); return m==='all'||(m==='imp'&&!ivImportant(k,d)); }
function ivDelegRun(){ const v=G.iv; if(!v||v.done)return false; v.auto=1; withRng(rngHash('iv-auto',v.id,v.k,G.year,G.day),()=>ivAuto()); if(!v.done)return false;
  const sf=v.ans.reduce((s,a)=>s+(a.fx.fan||0)+(a.fx.press||0),0); autoLogAdd('기자 인터뷰(홍보팀)',`${v.outlet} · ${IV_TOPIC[v.k]||'현안'}`,`무난한 답 ${v.ans.length}개 · 여론 ${sf>0?'조금 좋아짐':sf<0?'조금 나빠짐':'그대로'}`,[{k:'iv'}]); return true; }
function ivModeSet(m){ if(!IV_MODES.some(o=>o[0]===m))return ''; G.auto=G.auto||{}; G.auto.iv=m; const v=G.iv; let r='';
  if(v&&!v.done&&v.exp>=G.day&&!(v.ans&&v.ans.length)&&ivDelegNow(v.k,v.d)&&ivDelegRun()){ r=' 걸려 있던 인터뷰도 홍보팀이 답했습니다.'; for(const x of G.mail||[])if(/^\[인터뷰 요청\]/.test(x.subj||'')&&x.day>=v.day){ x.imp=false; x.read=true; } G.stops=(G.stops||[]).filter(x=>!/^\[인터뷰 요청\]/.test(x&&x.subj||'')); }
  return `기자 인터뷰: ${IV_MODES.find(o=>o[0]===m)[1]}${m==='self'?'. 모든 요청이 소식함에 옵니다.':m==='imp'?'. 나머지는 홍보팀이 무난하게 답합니다.':'. 홍보팀이 모두 무난하게 답합니다.'}${r}`; }
function ivAnswer(j){const v=G.iv;if(v&&v.nx&&!v.done)return withRng(rngHash('iv-nx','answer',v.id,v.i,j),()=>ivAnswer0(j));return v?.k==='ps_prepare'?psPrepareRun('answer:'+v.d?.y+':'+v.d?.tid+':'+v.id+':'+v.i+':'+j,()=>ivAnswer0(j)):ivAnswer0(j);}
function ivAnswer0(j){ const v=G.iv; if(v?.k==='ps_prepare'&&(G.unemp||v.d?.tid!==G.user)){v.done=true;v.void=true;return null;} if(!v||v.done)return null; const q=v.qs[v.i]; const o=q&&q.opts[j]; if(!o)return null; const R0=repById(v.repId); const fx=Object.assign({},o.fx,{fan:repMul(R0,o.fx.fan),press:repMul(R0,o.fx.press)}); prInit(); ivRepeatApply(fx,o);
  repRel(R0,['회피','비판','압박','냉정','노코멘트'].includes(o.tone)?-2:['솔직','설명','신중','감사','반성'].includes(o.tone)?2:1,`인터뷰 답변(${o.tone})`);
  G.pr.fan=clamp(G.pr.fan+fx.fan,0,100); G.pr.press=clamp(G.pr.press+fx.press,0,100);
  if(fx.mor){ const p=G.players[fx.mor[0]]; if(p)p.mor=clamp((p.mor??60)+fx.mor[1],0,100); }
  if(fx.mgr){ const m=G.mgr[G.user]; if(m&&!m.interim)m.rel=clamp(m.rel+fx.mgr,0,100); else fx.noMgr=1; }
  if(fx.own){ const t=team(G.user); fx.own=t&&!t.indie?trustUp(t,fx.own,'iv'):0; } /* 12-16 owner trust: same capped event channel as other owner moments */
  if(fx.team)for(const p of playersOf(G.user))p.mor=clamp((p.mor??60)+fx.team,0,100);
  if(fx.young)for(const p of playersOf(G.user).filter(p=>p.age<=24))p.mor=clamp((p.mor??60)+fx.young,0,100);
  if(fx.prom){ const Y=sponSeason(); (G.ivProm=G.ivProm||[]).push({k:fx.prom,y:Y,d:G.day}); }
  if(o.fx.pp){ try{ const msg=pressPlay(v.repId,o.fx.pp,o.fx.pid,'iv'); if(msg)mail('홍보팀','인터뷰에서 한 말이 기사로 나갑니다',msg,{kind:'언론'}); }catch(e){} }
  v.ans.push({q:q.q,a:o.t,tone:o.tone,fx,outlet:q.outlet||v.outlet,rep:q.rep||v.rep}); v.i++; try{ if(v.k!=='ps_prepare')ivBridge(v,o); }catch(e){} /* 12-08: answer-dependent follow-up wording */
  if(v.i>=v.qs.length){ v.done=true; try{ meInc('iv'); }catch(e){} if(v.k==='gm_hire')G.ivGmHire={tid:G.user,since:G.gmSinceD}; const big=v.ans.slice().sort((a,b)=>Math.abs(b.fx.fan)+Math.abs(b.fx.press)-Math.abs(a.fx.fan)-Math.abs(a.fx.press))[0];
    (G.ivNewsQ=G.ivNewsQ||[]).push({tid:v.k==='ps_prepare'?v.d.tid:G.user,day:G.day+1,k:v.k,outlet:v.outlet,rep:v.rep,repId:v.repId,ans:v.ans.map(a=>({...a})),md:v.k==='mediaday'||v.k==='ps_md',d:v.d,...(v.nx?{nx:1}:{}),...(v.auto?{auto:1}:{})}); } /* 기사는 다음 날 아침에 나간다 */
  return o; }
function ivSkip(){const v=G.iv;if(v&&v.nx&&!v.done)return withRng(rngHash('iv-nx','skip',v.id),()=>ivSkip0());return v?.k==='ps_prepare'?psPrepareRun('skip:'+v.d?.y+':'+v.d?.tid+':'+v.id,()=>ivSkip0()):ivSkip0();}
function ivSkip0(){ const v=G.iv; if(v?.k==='ps_prepare'&&(G.unemp||v.d?.tid!==G.user)){v.done=true;v.void=true;return;} if(!v||v.done)return; v.done=true; v.skip=true; if(v.k==='gm_hire')G.ivGmHire={tid:G.user,since:G.gmSinceD}; try{ meInc('ivSkip'); }catch(e){} repRel(repById(v.repId),-4,'인터뷰 거절'); news('언론',v.k==='ps_prepare'?`${tshort(G.user)} 단장, 가을야구 준비 인터뷰 불참`:`${tshort(G.user)} 단장, ${IV_TOPIC[v.k]} 질문에 침묵`,v.k==='ps_prepare'?'구단은 가을야구 준비에 관한 별도 답변을 내놓지 않았습니다.':'구단은 공식 입장을 내지 않았습니다. 팬들 사이에서 답답하다는 반응이 나옵니다.',v.k==='ps_prepare'?0:-1,{outlet:v.outlet}); }
/* 공약 점검: 결산 때(가을야구·우승), 2월 1일(FA 큰손) */
function ivPromCheck(when){ if(when==='season')try{ mdPromCheck(); }catch(e){} const L=G.ivProm||[]; if(!L.length)return; const y=when==='season'?G.year:G.year-1; const keep=[];
  for(const p of L){ if(when==='season'&&(p.k==='ps'||p.k==='champ')&&p.y===y){ const ok=p.k==='ps'?!!(G.ps&&G.ps.seeds&&G.ps.seeds.includes(G.user)):!!(G.ps&&G.ps.champ===G.user);
      news('언론',ok?`${tshort(G.user)} 단장, '${p.k==='ps'?'가을야구':'우승'}' 약속 지켰다`:`${tshort(G.user)} 단장의 '${p.k==='ps'?'가을야구':'우승'}' 공언, 공수표로`,ok?'시즌 전 공언한 목표를 이뤄 냈습니다. 말에 무게가 실린다는 평가입니다.':'시즌 전 큰소리와 달리 목표에 닿지 못했습니다. 단장의 말을 믿기 어렵다는 반응입니다.',ok?3:-3,{fanW:ok?1:1.5}); continue; }
    if(when==='feb'&&p.k==='fa'&&G.year-p.y<=1){ const got=((G.fa&&G.fa.results)||[]).some(r=>r.to===G.user&&r.from!==G.user&&r.annual>=500&&r.day>=p.d); news('언론',got?`${tshort(G.user)}, 예고대로 FA 시장 큰손`:`${tshort(G.user)} 단장의 'FA 큰손' 예고, 말뿐이었다`,got?'겨울 전 예고한 대로 외부 영입에 나섰습니다.':'과감하게 쓰겠다던 겨울, 이렇다 할 외부 영입이 없었습니다.',got?2:-2); continue; }
    keep.push(p); }
  G.ivProm=keep.filter(p=>G.year-p.y<=1); }
/* ===== 감독·선수 인터뷰 기사 ===== */
const MQ={data:{w:['"숫자대로 갔고, 숫자대로 나왔습니다."','"상대 타자별 수비 위치가 잘 맞았습니다."'],l:['"내용은 나쁘지 않았습니다. 표본이 쌓이면 결과도 따라옵니다."','"타구 질은 우리가 더 좋았습니다. 운이 없었습니다."']},
  fire:{w:['"이게 우리 야구입니다! 끝까지 물고 늘어졌습니다."','"선수들이 미쳤습니다. 오늘 같은 날이 계속돼야 합니다."'],l:['"이런 경기는 용납 못 합니다. 내일 다시 정신 차리겠습니다."','"변명하지 않겠습니다. 다 제 책임입니다."']},
  warm:{w:['"애들이 너무 고생했습니다. 오늘은 칭찬만 하고 싶습니다."','"서로 믿고 했더니 결과가 나왔습니다."'],l:['"선수들 탓하지 마십시오. 제가 더 잘했어야 합니다."','"오늘 힘들었을 텐데 끝까지 잘 버텨 줬습니다."']},
  old:{w:['"야구는 기본입니다. 기본을 지키니 이겼습니다."','"오래 하다 보면 이런 날도 옵니다. 들뜨지 않겠습니다."'],l:['"기본이 안 됐습니다. 수비, 주루부터 다시 하겠습니다."','"한두 경기로 시즌이 끝나지 않습니다."']},
  calm:{w:['"계획한 대로 됐습니다. 다음 경기 준비하겠습니다."','"선수들이 각자 할 일을 했습니다."'],l:['"이런 날도 있습니다. 차분하게 다시 하겠습니다."','"잘못된 부분은 정리하고 넘어가겠습니다."']}};
/* 경기 뒤 감독 한마디: 말투(감독 성향)별 첫마디 + 그 경기에서 실제로 있었던 일(역전·연장·선발 호투·붕괴·영웅 타자·불펜·빈타·연승·연패) + 맺음말.
   최근 한 말(14개)은 피한다. 예전에는 말투·승패마다 두 문장뿐이라 기사가 복붙처럼 보였다 */
const MQ2={data:{w:['결과는 따라왔습니다.','예상한 흐름대로 갔습니다.','기록대로 흘러간 경기였습니다.','준비한 대로 확률 싸움을 이겼습니다.'],l:['과정은 나쁘지 않았습니다.','확률 싸움에서 이번엔 졌습니다.','한 경기 표본으로 판단하지 않겠습니다.','타구 질은 나쁘지 않았는데 결과가 안 따라왔습니다.'],e:['데이터로 다시 보고 오겠습니다.','다음 상대 분석은 이미 끝났습니다.','매치업만 맞추면 됩니다.']},
  fire:{w:['이게 우리 야구입니다!','선수들이 미쳤습니다!','오늘 같은 날이 계속돼야 합니다!','끝까지 물고 늘어졌습니다!'],l:['이런 경기는 용납 못 합니다.','변명하지 않겠습니다.','정신 차려야 합니다.','오늘은 할 말이 없습니다.'],e:['내일은 다를 겁니다.','팬들께 이런 야구 보여 드리겠습니다!','이 기세 그대로 갑니다!']},
  warm:{w:['애들이 정말 고생했습니다.','오늘은 칭찬만 하고 싶습니다.','서로 믿고 했더니 결과가 나왔습니다.','다들 끝까지 집중해 줬습니다.'],l:['선수들 탓하지 마십시오.','끝까지 잘 버텨 줬습니다.','오늘은 제가 부족했습니다.','다들 힘들었을 텐데 고생했습니다.'],e:['오늘은 푹 쉬게 하겠습니다.','선수들 믿고 갑니다.','고개 숙일 필요 없습니다.']},
  old:{w:['기본을 지키니 이겼습니다.','들뜨지 않겠습니다.','야구는 기본입니다.','오래 하다 보면 이런 날도 옵니다.'],l:['기본이 안 됐습니다.','한두 경기로 시즌 안 끝납니다.','수비, 주루부터 다시 하겠습니다.','기본기에서 졌습니다.'],e:['내일도 기본부터 하겠습니다.','시즌은 깁니다.','한 경기 한 경기 하겠습니다.']},
  calm:{w:['계획한 대로 됐습니다.','각자 할 일을 했습니다.','차분하게 잘 풀어 갔습니다.','준비한 게 잘 맞았습니다.'],l:['이런 날도 있습니다.','잘못된 부분은 정리하겠습니다.','차분하게 다시 하겠습니다.','오늘 경기는 오늘로 끝내겠습니다.'],e:['다음 경기 준비하겠습니다.','흔들리지 않겠습니다.','하던 대로 하겠습니다.']}};
function mgrGameQuote(rec,m){ const v=mgrVoice(m); const V=MQ2[v]||MQ2.calm; const me=rec.home===G.user?'h':'a', op=me==='h'?'a':'h'; const my=rec.box&&rec.box[me]; const ms=rec.home===G.user?rec.hs-rec.as:rec.as-rec.hs; const w=ms>0, dr=ms===0;
  const myR=rec.home===G.user?rec.hs:rec.as; const C=[]; /* [우선순위, 문장] */
  try{ const L=rec.line||{}; const cum=k=>{ let s=0; return (L[k]||[]).slice(0,6).reduce((a,x)=>a+(+x||0),0); }; const d6=cum(me)-cum(op); if(w&&d6<0)C.push([9,'뒤지고 있어도 뒤집을 수 있다는 걸 보여 줬습니다.']); if(!w&&!dr&&d6>0)C.push([9,'앞서다가 내준 게 너무 아쉽습니다.']); }catch(e){}
  if((rec.inn||9)>9)C.push([8,w?`연장 ${rec.inn}회까지 간 경기를 잡아서 더 값집니다.`:`연장까지 가서 진 게 아쉽습니다.`]);
  const sp=my&&my.pit&&my.pit[0]; if(sp){ const ip=Math.floor(sp.outs/3)+(sp.outs%3?`.${sp.outs%3}`:''); if(sp.outs>=21||(sp.outs>=18&&sp.er<=1))C.push([10,w?`${sp.n} 선수가 ${ip}이닝을 ${sp.er?`${sp.er}실점으로`:'무실점으로'} 막아 준 게 결정적이었습니다.`:`${sp.n} 선수가 ${ip}이닝을 잘 던졌는데 승리를 못 챙겨 줘서 미안합니다.`]);
    else if(sp.er>=5&&sp.outs<=15)C.push([7,w?`선발이 일찍 무너졌는데도 뒤에서 잘 막아 줬습니다.`:`선발이 초반에 무너지면서 어려운 경기가 됐습니다.`]); }
  const hero=my&&my.bat?my.bat.slice().sort((a,c)=>(c.hr*3+c.h+c.rbi)-(a.hr*3+a.h+a.rbi))[0]:null; if(hero&&(hero.hr>=2||hero.rbi>=4||hero.h>=4))C.push([w?9:5,w?`${hero.n} 선수가 ${hero.hr?`${hero.hr}홈런 `:''}${hero.rbi}타점으로 경기를 가져왔습니다.`:`${hero.n} 선수 혼자 분전했는데 받쳐 주지 못했습니다.`]);
  if(my&&my.pit&&my.pit.length>=3&&w&&Math.abs(ms)<=2&&my.pit.slice(1).every(x=>!x.er))C.push([6,'불펜이 끝까지 한 점도 안 줬습니다.']);
  if(!w&&!dr&&myR<=1)C.push([6,'방망이가 전혀 터지지 않았습니다.']); if(w&&ms>=7)C.push([5,'타선이 골고루 터졌습니다.']); if(!w&&!dr&&ms<=-7)C.push([5,'완패입니다. 인정하겠습니다.']);
  const regular=period()==='season',st=regular?((G.sea&&G.sea.streak)||0):0; const ns=regular?(w?(st>0?st+1:1):(!dr?(st<0?st-1:-1):0)):0; if(ns>=3)C.push([7,`${ns}연승이지만 들뜨지 않겠습니다.`]); if(ns<=-3)C.push([7,`${-ns}연패, 빨리 끊어야 합니다.`]); if(w&&st<=-3)C.push([8,`${-st}연패를 끊어서 다행입니다.`]);
  try{ const rk=raceOn()?raceIdx(G.user,standingsNow()):uRank(); /* two leagues: league leader (plan stage 4) */ if(period()==='season'&&rk===1&&w)C.push([3,'1위 자리, 쉽게 내주지 않겠습니다.']); }catch(e){}
  C.sort((a,b)=>b[0]-a[0]); const H=G.mqHist=G.mqHist||[]; let q='';
  for(let t=0;t<8;t++){ const a=dr?pick(['끝까지 따라붙은 건 좋았습니다.','이길 수 있던 경기라 아쉽습니다.','비긴 것도 결과입니다.']):pick(V[w?'w':'l']);
    const mid=C.length?(C.length>1&&R()<.35?[C[0][1],C[1][1]]:[(R()<.8?C[0]:C[Math.floor(R()*C.length)])[1]]):[]; const e=R()<.5?pick(V.e):'';
    q='"'+[a,...mid,e].filter(Boolean).join(' ')+'"'; if(!H.includes(q))break; }
  H.unshift(q); if(H.length>14)H.length=14; return q; }
function ivNewsAfterGame(rec){ if(G.unemp||period()==='off')return; const m=G.mgr[G.user]; if(!m||m.interim)return; const ms=rec.home===G.user?rec.hs-rec.as:rec.as-rec.hs;
  const big=Math.abs(ms)>=6, close=Math.abs(ms)<=1; if(!(big||(close&&R()<.25)||R()<.06))return; const v=mgrVoice(m); const w=ms>0, dr=ms===0;
  const q=mgrGameQuote(rec,m); void v; const op=rec.home===G.user?rec.away:rec.home;
  const prev=G.sea?.streak||0,run=period()==='season'?(w?(prev>0?prev+1:1):dr?0:(prev<0?prev-1:-1)):0;
  const streak=Math.abs(run)>=2?`${Math.abs(run)}연${run>0?'승':'패'} · `:'';
  news('경기',`${streak}${m.name} 감독 "${q.replace(/^"|"$/g,'').slice(0,26)}${q.length>28?'…':''}"`,`${tshort(op)}전 ${w?'승리':dr?'무승부':'패배'}(${rec.home===G.user?rec.hs:rec.as}:${rec.home===G.user?rec.as:rec.hs}) 뒤 ${m.name} 감독: ${q}`,0,{tid:G.user});
  /* 오늘의 선수 인터뷰 */
  try{ if(w&&rec.box){ const me=rec.home===G.user?'h':'a'; const b=rec.box[me].bat.slice().sort((a,c)=>(c.hr*3+c.h+c.rbi)-(a.hr*3+a.h+a.rbi))[0]; const p=b&&G.players[b.id]; if(p&&(b.hr>=1||b.h>=3)&&R()<.5){ initPers(p);
      const L=p.pers.amb>=13?[`"더 큰 무대에서도 통한다는 걸 보여 주고 싶습니다."`,`"오늘이 끝이 아닙니다. 더 칠 겁니다."`]:p.pers.loy>=13?[`"${tshort(G.user)} 팬들 응원 덕분입니다. 이 팀에서 오래 뛰고 싶습니다."`]:[`"앞 타자들이 잘 만들어 줘서 편하게 쳤습니다."`,`"감독님이 믿어 주셔서 부담 없이 쳤습니다."`];
      news('선수',`${p.name} "${pick(L).replace(/^"|"$/g,'').slice(0,26)}…"`,`${b.h}안타${b.hr?` ${b.hr}홈런`:''} ${b.rbi}타점 활약 뒤 ${p.name}: ${pick(L)}`,1,{ref:p.id}); } } }catch(e){} }
/* 매주: 불만 선수 인터뷰, 다른 구단 감독 발언 */
function ivNewsWeekly(){ if(G.unemp)return; const sad=playersOf(G.user).filter(p=>(p.mor??60)<30&&ovr(p)>=50).sort((a,b)=>(a.mor??60)-(b.mor??60))[0];
  if(sad&&R()<.5&&!grvInjWin(sad)&&!(grvSalDeal(sad)&&grvTop(sad)==='sal')){ /* 12-15: same draw, no outburst inside the injury window or over a salary he just agreed */ initPers(sad); const t=sad.pers.amb>=12?'"뛸 수 있는 팀에서 뛰고 싶습니다."':'"요즘 마음이 편하지 않습니다. 구단과 얘기해 보겠습니다."'; news('선수',`${sad.name}, 공개 불만 "${t.replace(/^"|"$/g,'').slice(0,20)}…"`,`${sad.name}이(가) 인터뷰에서 ${t}라고 말했습니다. 구단 내부 분위기에 물음표가 붙습니다.`,-1,{ref:sad.id}); }
  if(period()==='season'&&R()<.35){ const t=pick(G.teams.filter(x=>x.id!==G.user)); const m=mgrOf(t.id); if(m&&!m.interim){ const ty=mgrType(m); news('경기',`${tshort(t.id)} ${m.name} 감독 "${pick(ty.k==='small'||ty.k==='combo_d'?['한 점씩 짜내는 우리 야구를 하겠다','번트 하나, 도루 하나가 순위를 바꾼다','작은 야구가 강한 야구다']:ty.k==='big'||ty.k==='combo_o'?['시원하게 치는 야구로 간다','점수는 방망이로 낸다','홈런 군단 소리 듣게 하겠다']:['우리 페이스를 지키겠다','순위표는 9월에 보겠다','부상만 없으면 충분히 올라간다','불펜 운용이 남은 시즌의 열쇠다'])}"`,`${tname(t.id)}의 ${m.name} 감독(${ty.n})이 취재진에게 남은 시즌 운영 방향을 밝혔습니다.`,0); } } }
/* 정기 인터뷰 요청 일정 */
function ivDaily(){ const o=dobj(G.day); if(G.iv?.k==='ps_prepare'&&!G.iv.done&&(G.unemp||G.iv.d?.tid!==G.user)){G.iv.done=true;G.iv.void=true;} if(G.unemp){ try{ regularTitleDaily(); }catch(e){ console.error(e); } try{ mdDaily(); }catch(e){} return; }
  if(G.iv&&!G.iv.done&&G.iv.exp<G.day){ ivSkip(); G.iv.lapse=true; } /* 기한 안에 응하지 않으면 거절과 같게 처리(단장 침묵 기사) */
  try{ ivNewsPub(); }catch(e){} try{ ivFollowDaily(); }catch(e){}
  try{ regularTitleDaily(); }catch(e){ console.error(e); }
  try{ mdDaily(); }catch(e){} /* 미디어데이(감독·선수 참석): 80_media_day.js */
  if(o.m===8&&o.d===1)ivRequest('deadline',{});
  if(o.m===11&&o.d===3&&G.last&&G.last.y===G.year)ivRequest(ivNov3Kind(),{}); /* 12-16: same slot and draws; a GM who came after the season gets his inauguration interview */
  try{ ivAppDaily(); }catch(e){ console.error(e); }
  if(o.m===2&&o.d===1)try{ ivPromCheck('feb'); }catch(e){}
  if(o.w===3)try{ ivNewsWeekly(); }catch(e){}
  if(o.w===5&&o.d%2===0)try{ pressTips(); }catch(e){}
  try{ ivSitDaily(); }catch(e){ console.error(e); } } /* 12-08 situation interviews (52b_iv_variety), main RNG untouched */

/* 인터뷰 기사: 다음 날 매체별로 나가고, 소식함에 기사와 반응을 알린다. 화제가 된 말은 다른 매체가 후속 질문을 요청한다 */
function ivNewsPub(){ const Q=G.ivNewsQ||[]; if(!Q.length)return; const due=Q.filter(x=>x.day<=G.day&&(x.k!=='ps_prepare'||!regularTitleHidden())); if(!due.length)return; G.ivNewsQ=Q.filter(x=>x.k==='ps_prepare'||x.day>G.day);
  for(const x of due.filter(x=>x.k!=='ps_prepare').concat(due.filter(x=>x.k==='ps_prepare'))){ if(x.tid!=null&&x.tid!==G.user){if(x.k==='ps_prepare')G.ivNewsQ=G.ivNewsQ.filter(q=>q!==x);continue;} /* 다른 구단 시절 인터뷰는 새 구단 기사로 내지 않는다 */ const publish=()=>{ const by={}; for(const a of x.ans){ const o=a.outlet||x.outlet; (by[o]=by[o]||[]).push(a); }
    const heads=[]; for(const o in by){ const L=by[o]; const big=L.slice().sort((a,b)=>Math.abs(b.fx.fan)+Math.abs(b.fx.press)-Math.abs(a.fx.fan)-Math.abs(a.fx.press))[0]; const q=big.a.replace(/^"|"$/g,''); const h=`${tshort(G.user)} ${meName()?meName()+' ':''}단장 "${q.slice(0,30)}${q.length>32?'…':''}"`;
      const ni=news('언론',h,`${o} ${L[0].rep||x.rep} 기자${x.md?` · ${IV_TOPIC[x.k]}`:''}: ${L.map(a=>`${a.q} ${a.a}`).join(' ')}`,big.fx.fan>=2?1:big.fx.fan<=-2?-1:0,{outlet:o,by:L[0].rep||x.rep}); /* 기사 바이라인은 인터뷰한 기자(플레이테스트 4 #17) */ if(ni&&!x.n0)x.n0=ni; heads.push(`${o}: ${h}`); }
    const sumFx=x.ans.reduce((s,a)=>({fan:s.fan+(a.fx.fan||0),press:s.press+(a.fx.press||0)}),{fan:0,press:0});
    const hot=x.ans.filter(a=>Math.abs(a.fx.fan)+Math.abs(a.fx.press)>=4||a.fx.prom||(a.fx.mgr||0)<0||['비판','도발'].includes(a.tone)); /* 11-12: 후속 질문은 크게 화제가 된 말에만(예전엔 무난한 답에도 자주 따라옴) */
    mail('홍보팀',`[기사] ${IV_TOPIC[x.k]||'인터뷰'} 기사가 나왔습니다${x.auto?'(홍보팀 대리 답변)':''}`,`${heads.join('\n')}\n\n반응: 팬 여론 ${sumFx.fan>0?'호전':sumFx.fan<0?'악화':'그대로'} · 언론 논조 ${sumFx.press>0?'호전':sumFx.press<0?'악화':'그대로'}.${hot.length?` 화제가 된 말: ${hot.slice(0,2).map(a=>a.a).join(' ')}`:''}${fpNewsReact(x.n0)}`,{kind:'언론',acts:[{l:'기사 보기',a:'go',v:'club:news'}]}); delete x.n0;
    if(!x.auto&&x.k!=='follow'&&hot.length&&R()<.4){ (G.ivFollowQ=G.ivFollowQ||[]).push({day:G.day+1+Math.floor(R()*2),prev:{outlet:x.outlet,ans:hot},...(x.nx?{nx:1}:{})}); } }; if(x.k==='ps_prepare')psPrepareRun('publish:'+x.d?.y+':'+x.tid+':'+x.day,()=>{publish();G.ivNewsQ=G.ivNewsQ.filter(q=>q!==x);});else if(x.nx)withRng(rngHash('iv-nx','publish',x.k,x.day),publish);else if(x.auto)withRng(rngHash('iv-auto','publish',x.k,x.day),publish);else publish(); } }
function ivFollowDaily(){ const Q=G.ivFollowQ||[]; if(!Q.length)return; const due=Q.find(x=>x.day<=G.day); if(!due)return; const cur=G.iv&&G.iv.nx&&!due.nx?G.iv.base:G.iv; if(cur&&!cur.done&&cur.exp>=G.day)return; G.ivFollowQ=Q.filter(x=>x!==due); ivRequest('follow',due.nx?{prev:due.prev,nx:1}:{prev:due.prev}); } /* 12-08: follow-ups of situation interviews stay situation (nx) interviews */
/* ===== 12-16 인터뷰 개선: 반복 답·효과 단계 말·취임 인터뷰 =====
   Repeating the same kind of answer (tone) within 30 days wears thin: from the third use in the last five answers its gains are halved, from the fourth they are gone.
   Losses are never reduced. Press-play closing answers (74_press_play) do not count. Same rule for delegated (PR team) answers. No RNG. */
const IV_REP_SKIP=new Set(['없음','영입 의지','투자 선언']);
function ivRepeatDim(o){ if(!o||IV_REP_SKIP.has(o.tone)||(o.fx&&o.fx.pp))return 1; const n=(G.ivTn||[]).filter(x=>G.day-x.d<=30).slice(-5).filter(x=>x.t===o.tone).length; return n>=3?0:n>=2?.5:1; }
function ivRepeatApply(fx,o){ const dm=ivRepeatDim(o); if(dm<1){ for(const k of ['fan','press','own','mgr','team','young'])if(fx[k]>0)fx[k]=Math.floor(fx[k]*dm); if(fx.mor&&fx.mor[1]>0)fx.mor=[fx.mor[0],Math.floor(fx.mor[1]*dm)]; fx.dim=1; }
  if(!IV_REP_SKIP.has(o.tone)&&!(o.fx&&o.fx.pp)){ const L=(G.ivTn||[]).filter(x=>G.day-x.d<=30); L.push({t:o.tone,d:G.day}); G.ivTn=L.slice(-6); } }
/* effects in stage words (약간 < 조금 < 꽤 < 크게), never numbers (owner 12-14). Thresholds per target: [조금, 꽤, 크게] */
const IV_FXK=[['fan','팬 여론',[2,3,5]],['press','언론 논조',[2,3,5]],['own','구단주 신뢰',[1,2,3]],['team','선수단 분위기',[2,3,5]],['young','젊은 선수들',[2,3,5]],['mgr','감독 관계',[3,5,8]]];
function ivStage(v,T){ const a=Math.abs(v); return a>=T[2]?'크게':a>=T[1]?'꽤':a>=T[0]?'조금':'약간'; }
function ivFxText(fx){ if(!fx)return ''; const L=[]; for(const [k,l,T] of IV_FXK){ const v=fx[k]; if(!v||(k==='mgr'&&fx.noMgr))continue; L.push(`${l} ${ivStage(v,T)} ${v>0?'좋아짐':'나빠짐'}`); }
  if(fx.mor&&fx.mor[1]){ const p=G.players[fx.mor[0]]; if(p)L.push(`${p.name} 기분 ${ivStage(fx.mor[1],[3,5,8])} ${fx.mor[1]>0?'좋아짐':'나빠짐'}`); }
  if(fx.prom)L.push(`공약: ${({ps:'가을야구',champ:'우승',fa:'FA 영입'})[fx.prom]||fx.prom}(시즌 뒤 평가)`);
  if(fx.pp)L.push(fx.pp==='invest'?'투자 선언 기사 · 개막까지 연봉 규모를 늘려야 함':fx.pp==='sign'?'영입 공언 기사 · 기한 안에 데려와야 함':'언론 플레이 기사');
  if(fx.dim)L.push('같은 답을 되풀이해 효과가 줄었습니다');
  return L.join(' · ')||'큰 반응 없음'; }
/* who an answer touches, shown before answering (direction and size stay hidden until it is said) */
function ivFxWho(o){ const f=(o&&o.fx)||{}, L=[]; if(f.fan)L.push('팬'); if(f.press)L.push('언론'); if(f.own)L.push('구단주'); if(f.team)L.push('선수단'); if(f.young)L.push('젊은 선수'); if(f.mgr){ const m=G.mgr&&G.mgr[G.user]; if(m&&!m.interim)L.push('감독'); }
  if(f.mor&&f.mor[1]){ const p=G.players[f.mor[0]]; if(p)L.push(p.name); } if(f.prom)L.push('공약'); return L.join('·'); }
const IV_HELP='답에 따라 팬 여론·언론 논조·구단주 신뢰·선수단·감독과의 관계가 움직입니다. 크기는 약간 < 조금 < 꽤 < 크게로 알려 드립니다. 비판적인 기자는 나쁜 말을 크게, 우호적인 기자는 좋은 말을 크게 씁니다. 한 달 안에 같은 답을 되풀이하면 좋은 효과가 줄어듭니다. 막 부임한 단장에게는 지난 시즌 결산 대신 취임 인터뷰를 묻습니다.';
/* appointment (switchTeam): inauguration interview the next day, off the main RNG like the situation interviews (d.nx). If the Nov 3 slot of
   this off-season is still ahead, that slot asks it (ivNov3Kind) and nothing is asked twice. Never during world building. */
function ivAppoint(o){ if(WORLD_BUILD||G.unemp||G.user==null)return; G.ivApp={tid:G.user,d:G.day,from:o&&o.from!=null?o.from:null,pred:(o&&o.pred)||'',...(o&&o.wasU?{wasU:1}:{})}; }
function ivAppDaily(){ const A=G.ivApp; if(!A||A.ok||A.tid!==G.user||G.unemp||G.day<A.d+1)return; const M=G.ivGmHire;
  if(G.day>A.d+7||M&&M.tid===G.user&&M.since===G.gmSinceD||G.iv&&G.iv.k==='gm_hire'&&G.iv.day>=A.d){ A.ok=1; return; }
  const o=dobj(G.day), per=period(); if(per==='post'||per==='off'&&(o.m<11||o.m===11&&o.d<3)&&G.last&&G.last.y===G.year){ A.ok=1; return; } /* the Nov 3 slot will ask it */
  ivRequest('gm_hire',{nx:1,app:1}); if(G.iv&&G.iv.k==='gm_hire'&&G.iv.day===G.day)A.ok=1; }
