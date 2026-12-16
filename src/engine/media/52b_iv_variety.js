/* ===== 인터뷰 다양화 (owner 12-08, fmkorea 요청) =====
   1) Every question slot has 4-6 wordings (the original included), picked with withRng(rngHash('iv',kind,year,day,slot)); wordings cite real
      context (record, run differential, last 10 games, streak, names). Slots are found by their answer tones, so options and effects stay as they were.
   2) Reporter personality: 비판(cr) aggressive, 우호(fr) friendly, 데이터 분석 field data-driven. Lead-ins change, and an aggressive reporter
      asks once more after an evasive answer (회피·노코멘트; never option 0, so auto answers are unchanged).
   3) Follow-up wording depends on the previous answer (bridge line on the next question).
   4) New situations (IV_NX): trade rumor, prospect call-up, losing streak, falling attendance, foreign swap, posting request, manager friction.
      They run entirely inside withRng (main RNG untouched), never block or delay the regular interviews (52_interviews ivRequest0 keeps the
      last regular interview as .base for its cooldown) and are checked once a day in season (ivSitDaily). Effects use the same ivFx scale. */
const IV_NX=new Set(['rumor','callup','lstreak','attend','forswap','posting','mgr_rift']);
Object.assign(IV_TOPIC,{rumor:'트레이드 루머',callup:'유망주 콜업',lstreak:'연패',attend:'관중 감소',forswap:'외국인 교체',posting:'해외 진출 요청',mgr_rift:'감독과의 갈등'});
const ivNx=(k,d)=>IV_NX.has(k)||!!(d&&d.nx);
function ivR(...k){ return withRng(rngHash('iv',...k),()=>{ const f=FO_RNG; return ()=>f(); }); }
function ivCtx(d){ const me=G.user, r=G.sea&&G.sea.rec&&G.sea.rec[me], L=((G.sea&&G.sea.tl)||[])[me]||[], l10=L.slice(-10), P=d&&d.pid!=null?G.players[d.pid]:null, m=G.mgr&&G.mgr[me];
  let rk=0; try{ rk=period()==='season'?(raceOn()?raceIdx(G.user,standingsNow()):uRank()):0; /* two leagues: league place (plan stage 4) */ }catch(e){} const t=(G.trades||[]).slice(-1)[0], nm=id=>G.players[id]?G.players[id].name:'';
  return {rec:r&&(r.w+r.l)?`${r.w}승 ${r.l}패`:'',g:r?r.w+r.l:0,w10:l10.filter(x=>x[0]>0).length,l10:l10.filter(x=>x[0]<0).length,n10:l10.length,rd:L.reduce((s,x)=>s+(x[1]||0)-(x[2]||0),0),rk,
    st:(()=>{ try{ return galStreak(me); }catch(e){ return 0; } })(),nm:P?P.name:'',mn:m&&!m.interim?m.name+' 감독':'감독',T:tshort(me),
    tin:t?(t.gi||[]).map(nm).filter(Boolean)[0]||'':'',tout:t?(t.go||[]).map(nm).filter(Boolean)[0]||'':'',n:d&&d.n,y:G.year,...ivMood(rk,l10)}; }
/* 12-16: is there anything to be angry about? In season: low place, bad last 10 or a losing run. After the season: a bad season that was this GM's own (never the predecessor's) */
function ivMood(rk,l10){ let bad=false, lastRk=0; try{ const per=period(); if(per==='season'){ const n=(G.teams||[]).length||10, st=galStreak(G.user); bad=rk>n*.6||l10.filter(x=>x[0]<0).length>=7||st<=-4; }
  else { const S=ivSeasonSit(); lastRk=S.rk; bad=!S.late&&S.res==='bad'; } if(!lastRk){ const o=(G.last&&G.last.order)||[]; lastRk=o.findIndex(x=>(x&&x.tid!=null?x.tid:x)===G.user)+1; } }catch(e){} return {bad,lastRk}; }
/* 받침에 맞춰 을(를)·이(가)·과(와)·은(는) 정리 */
const IV_JO={'을(를)':['을','를'],'이(가)':['이','가'],'과(와)':['과','와'],'은(는)':['은','는']};
function ivJo(s){ return String(s).replace(/([가-힣])(을\(를\)|이\(가\)|과\(와\)|은\(는\))/g,(m,ch,j)=>{ const b=(ch.charCodeAt(0)-0xAC00)%28>0; return ch+IV_JO[j][b?0:1]; }); }
const ivSd=n=>(n>0?'+':'')+n;
/* wording variants by answer-tone signature: c => text ('' = skip that variant) */
const IV_QV={
  '우승 공약|자신감|신중|현실':[c=>c.rk?`현재 ${c.rk}위입니다. 시즌 목표를 다시 말씀해 주시죠.`:'',c=>c.rec?`${c.rec}입니다. 이 팀은 어디까지 갈 수 있습니까?`:'',c=>`${c.T} 팬들은 가을야구를 기다립니다. 목표는 어디입니까?`,c=>`올해 이 팀의 성공 기준은 무엇입니까?`,c=>`목표를 숫자로 말씀해 주실 수 있습니까?`],
  '지지|압박|회피':[c=>`${c.mn}의 경기 운영, 몇 점을 주시겠습니까?`,c=>c.n10>=5?`최근 10경기 ${c.w10}승 ${c.l10}패입니다. ${c.mn}에 대한 평가는요?`:'',c=>`현장과 프런트의 호흡, 지금 괜찮습니까?`,c=>`${c.mn} 계약 기간은 보장되는 겁니까?`],
  '자신감|신중|공 넘기기':[c=>`${c.nm} 영입, 어떤 그림을 그리고 데려왔습니까?`,c=>`왜 ${c.nm}였습니까?`,c=>`${c.nm} 선수가 이 팀에서 맡을 역할은 무엇입니까?`,c=>`${c.nm} 영입을 두고 팬 반응이 뜨겁습니다.`],
  '자신감|신중|회피':[c=>`${c.nm} 몸값이 과하다는 말이 있습니다.`,c=>`계약 총액을 두고 오버페이 논란이 있습니다.`,c=>`이 계약, 몇 년 뒤에도 웃을 수 있겠습니까?`],
  '솔직|원칙|비판':[c=>`${c.nm} 선수를 끝내 잡지 못했습니다.`,c=>`${c.nm} 이탈, 협상에서 무엇이 어긋났습니까?`,c=>`팬들은 ${c.nm}을(를) 왜 놓쳤냐고 묻습니다.`,c=>`${c.nm} 선수 측 요구가 그렇게 컸습니까?`],
  '육성|영입|회피':[c=>`그 공백은 누가 메웁니까?`,c=>`대체 자원 계획이 있습니까?`,c=>`내부 자원으로 충분하다고 보십니까?`,c=>`외부 보강 계획을 말씀해 주시죠.`],
  '자신감|설명|미래':[c=>c.tin&&c.tout?`${c.tin} 영입과 ${c.tout} 이적, 팬들 평가가 엇갈립니다.`:'',c=>c.tin?`${newsJo(c.tin,'를')} 데려온 이유가 무엇입니까?`:'',c=>`이번 트레이드로 무엇이 달라집니까?`,c=>`트레이드 손익을 어떻게 보십니까?`,c=>`이번 거래, 누가 먼저 제안했습니까?`,c=>c.rk?`${c.rk}위 팀의 트레이드입니다. 승부수입니까?`:`이번 거래는 승부수입니까, 미래를 본 겁니까?`,c=>c.tout?`${newsJo(c.tout,'를')} 내준 게 아깝지 않습니까?`:''],
  '감사|담담|냉정':[c=>c.tout?`${c.tout} 선수에게 한마디 해 주시죠.`:'',c=>`떠난 선수와 마지막으로 무슨 얘기를 나눴습니까?`,c=>`정든 선수를 보내는 마음은 어떻습니까?`,c=>`떠난 선수 팬들의 서운함은 어떻게 달래시겠습니까?`],
  '육성|영입|담담':[c=>`${c.nm} 선수 없이 버틸 수 있습니까?`,c=>`${c.nm} 공백, 대안은 무엇입니까?`,c=>c.rk?`${c.rk}위 싸움 중에 ${c.nm}이(가) 빠졌습니다.`:'',c=>`주축 부상, 플랜 B가 있습니까?`],
  '보호|기대|의무팀':[c=>`${c.nm} 선수 복귀 시점은 언제로 봅니까?`,c=>`조기 복귀 압박은 없습니까?`,c=>`재활 일정은 누가 정합니까?`,c=>`무리시키지 않겠다고 약속하실 수 있습니까?`],
  '기대|신중|냉정':[c=>`새 외국인 선수, 언제쯤 제 기량이 나올까요?`,c=>`외국인 선수 기대치를 말씀해 주시죠.`,c=>`외국인 선수 적응은 어떻게 돕습니까?`],
  '자신감|아쉬움|다음':[c=>c.rk?`마감이 끝났습니다. ${c.rk}위 팀으로 충분히 보강했습니까?`:'',c=>`마감 직전 움직임에 만족하십니까?`,c=>`트레이드 마감, 아쉬운 건 없습니까?`,c=>`이번 마감 성적표, 스스로 몇 점입니까?`],
  '만족|반성|비판':[c=>c.rec?`${c.rec}로 시즌을 마쳤습니다. 평가해 주시죠.`:'',c=>`올 시즌 점수를 매긴다면요?`,c=>`올해 가장 잘한 결정과 아쉬운 결정은 무엇입니까?`,c=>`시즌을 돌아보면 어떤 생각이 드십니까?`],
  '재신임|검토|노코멘트':[c=>`${c.mn}, 내년에도 함께합니까?`,c=>`감독 거취를 두고 말이 많습니다.`,c=>`${c.mn} 재계약 여부를 말씀해 주시죠.`],
  '큰손|신중|육성':[c=>`이번 겨울 지갑을 열 생각입니까?`,c=>`FA 시장에서 누구를 노립니까?`,c=>`겨울 보강의 우선순위는 무엇입니까?`,c=>`스토브리그 계획을 말씀해 주시죠.`],
  '공 돌리기|자신감|경계':[c=>`${c.n}연승입니다. 팀 분위기 어떻습니까?`,c=>c.rd?`${c.n}연승, 득실차 ${ivSd(c.rd)}입니다. 무엇이 달라졌습니까?`:'',c=>`연승의 숨은 공신을 꼽는다면요?`,c=>`${c.n}연승, 어디까지 갈 것 같습니까?`],
  '방향|실적|육성':[c=>`${c.mn} 선임, 결정적 이유가 무엇이었습니까?`,c=>`왜 ${c.mn}이었습니까?`,c=>`여러 후보 가운데 이분을 고른 이유는요?`],
  '성적|방향|감사':[c=>`감독 경질, 결정적 계기가 무엇이었습니까?`,c=>c.rec?`${c.rec} 상황에서 감독을 바꿨습니다. 이유는요?`:'',c=>`경질은 언제 마음먹으셨습니까?`],
  '신뢰|소통|냉정':[c=>`감독 교체 뒤 선수단 분위기는 어떻습니까?`,c=>`선수들이 흔들리지 않을까 걱정입니다.`,c=>`주장과는 이야기를 나눴습니까?`],
  '신속|신중|대행':[c=>`후임 감독은 언제 발표합니까?`,c=>`새 감독 후보군을 말씀해 주시죠.`,c=>`대행 체제는 얼마나 갑니까?`],
  '존중|선 긋기|책임':[c=>`${c.mn} 발언, 프런트를 겨냥한 겁니까?`,c=>`감독 발언에 서운하지 않습니까?`,c=>`감독 공개 발언에 대한 단장 입장은요?`],
  '부인|인정|경고':[c=>`감독과 단장 사이에 이상 기류가 있다는 말이 나옵니다.`,c=>`감독과 마지막으로 대화한 게 언제입니까?`,c=>`프런트와 현장이 따로 논다는 지적이 있습니다.`],
  '한 몸|다른 생각|단장 색깔':[c=>`${c.mn}과(와) 시즌 구상은 맞췄습니까?`,c=>`감독 구상에 단장 의견이 들어갔습니까?`,c=>`올해 운영 방향, 감독과 같습니까?`],
  '신중|설명|감사':[c=>`한국시리즈까지 남은 시간, 무엇부터 준비합니까?`,c=>`정규시즌 1위 확정 축하드립니다. 남은 준비는요?`,c=>`큰 무대를 앞두고 가장 신경 쓰는 건 무엇입니까?`],
  '감싸기|원칙|신중|직설':[c=>`${c.nm} 선수 문제, 구단 입장을 듣고 싶습니다.`,c=>`${c.nm} 논란, 어떻게 정리하시겠습니까?`,c=>`${c.nm} 선수 사안에 팬들도 지켜보고 있습니다.`],
  '감싸기|원칙|압박':[c=>`${c.nm} 선수와의 갈등, 어디까지 왔습니까?`,c=>`${c.nm} 문제를 어떻게 풀 생각입니까?`,c=>`${c.nm} 선수 측과 대화는 하고 있습니까?`],
  '한목소리|단장 몫|노코멘트':[c=>`이 사안에 대한 ${c.mn}의 생각은요?`,c=>`현장과 프런트 의견은 같습니까?`,c=>`감독도 같은 입장입니까?`]};
/* reporter lead-ins */
const IV_LEAD={cr:['단도직입적으로 묻겠습니다. ','쓴소리 하나 하겠습니다. ',c=>c.bad?'팬들 사이에서 불만이 많습니다. ':'','솔직한 답을 듣고 싶습니다. ','돌려 말하지 않겠습니다. '],
  fr:['요즘 고생 많으십니다. ','편하게 말씀해 주세요. ','팬들이 많이 응원하고 있습니다. ','바쁘신데 시간 내 주셔서 감사합니다. '],
  data:[c=>c.rec?`시즌 ${c.rec}, 득실차 ${ivSd(c.rd)}입니다. `:'',c=>c.n10>=5?`최근 10경기 ${c.w10}승 ${c.l10}패입니다. `:'',c=>c.rk?`현재 ${c.rk}위, `:'',c=>c.g?`${c.g}경기 치렀습니다. `:'']};
function ivRepKind(rep){ if(!rep)return 'ne'; if(rep.field==='데이터 분석')return 'data'; return rep.style==='cr'?'cr':rep.style==='fr'?'fr':'ne'; }
/* 12-16: the relationship colours the reporter too: a reporter on bad terms (under 30) asks like a critic, a close neutral one (70+) like a friend, a critic who is very close (80+) like a neutral */
function ivRepMood(rep){ const k=ivRepKind(rep), r=rep&&rep.rel; if(r==null||k==='data')return k; if(r<30)return 'cr'; if(k==='ne'&&r>=70)return 'fr'; if(k==='cr'&&r>=80)return 'ne'; return k; }
/* inauguration leads (a critic does not open with the fans' anger at the predecessor's season) */
const IV_LEAD_K={gm_hire:{cr:['취임 첫날부터 날카로운 질문 드리겠습니다. ','기대 반, 우려 반이라는 말이 나옵니다. ','허니문은 짧습니다. '],fr:['취임 축하드립니다. ','새 출발을 응원합니다. ','첫 인터뷰에 응해 주셔서 감사합니다. '],data:[c=>c.lastRk?`지난 시즌 ${c.lastRk}위 팀입니다. `:'']}};
const ivSig=q=>(q&&q.opts||[]).map(o=>o.tone).join('|');
function ivBuild(k,d,rep){ d=d||{}; let qs=IV_NX.has(k)?ivSitQs(k,d):ivBuild0(k,d); if(!qs||!qs.length)return qs||[]; const c=ivCtx(d), rk=ivRepMood(rep);
  /* 12-16 order by reporter: a critic opens with the pointed question (hard), a friendly one ends with it. Stable; only question sets whose every question is rated (season_end, gm_hire, stove) */
  if(qs.every(q=>q.hard!=null)&&(rk==='cr'||rk==='fr')){ const H=q=>q.hard??1; qs=qs.map((q,i)=>[q,i]).sort((a,b)=>(rk==='cr'?H(b[0])-H(a[0]):H(a[0])-H(b[0]))||a[1]-b[1]).map(x=>x[0]); }
  qs=qs.map((q,i)=>{ const V=q.qv||IV_QV[ivSig(q)]; let t=ivJo(q.q); const r=ivR(k,G.year,G.day,i,ivSig(q));
    if(V){ const L=[t,...V.map(f=>{ try{ return (typeof f==='function'?f(c):f)||''; }catch(e){ return ''; } }).filter(s=>s&&!/undefined|NaN|null/.test(s)).map(ivJo)]; t=L[Math.floor(r()*L.length)%L.length]; }
    if(i===0||r()<.3){ const P=(IV_LEAD_K[k]&&IV_LEAD_K[k][rk])||IV_LEAD[rk]; if(P&&r()<(rk==='ne'?0:.75)){ const lead=galPick(r,P); const s=typeof lead==='function'?lead(c):lead; if(s&&!t.startsWith(s))t=s+t; } }
    const {qv,hard,...rest}=q; void qv; void hard; return {...rest,q:t}; });
  return qs; }
/* answer-dependent follow-up: bridge line on the next question; aggressive reporters ask again after an evasive answer (once) */
const IV_EVADE=new Set(['회피','노코멘트']);
function ivBridge(v,o){ if(!v||!o)return; const nx=v.qs[v.i]; const rep=repById(v.repId), rk=ivRepMood(rep), r=ivR('br',v.id,v.i,o.tone);
  if(IV_EVADE.has(o.tone)&&rk==='cr'&&!v.rq&&v.i<=v.qs.length){ v.rq=1; v.qs.splice(v.i,0,{q:galPick(r,['대답을 피하시는군요. 그럼 다시 묻겠습니다. 팬들이 납득할 설명이 있습니까?','방금 답은 답이 아닌 것 같습니다. 한 번만 더 여쭙겠습니다.','그렇게 넘어가시면 기사에는 침묵으로 나갑니다. 정말 하실 말씀 없습니까?']),rq:1,
      opts:[['해명','"오해가 없도록 다시 말씀드리면, 구단은 분명한 계획을 갖고 있습니다."',ivFx(0,1)],['고수','"드릴 말씀은 이미 다 드렸습니다."',ivFx(-1,-1)],['사과','"답이 부족했습니다. 정리되는 대로 직접 설명드리겠습니다."',ivFx(1,0)]].map(([tone,t,fx])=>({tone,t:mySayTail(t,tone),fx}))}); return; }
  if(!nx||nx.rq||nx.br)return; const T=o.tone; let L=null;
  if(['자신감','큰손','우승 공약','고수'].includes(T))L=rk==='cr'?['자신감이 대단하시네요. 그 말 기억하겠습니다. ','큰소리 치셨는데요, ']:['자신감이 느껴지네요. ','믿음이 크시군요. '];
  else if(IV_EVADE.has(T))L=rk==='fr'?['말씀하기 어려우시면 다른 걸 여쭙겠습니다. ','알겠습니다. 그럼 ']:['답을 아끼시는군요. 그렇다면 ','그 얘기는 넘어가고, '];
  else if(['비판','냉정','압박','경고','직설','선 긋기','외부 탓','반대'].includes(T))L=['꽤 날 선 말씀인데요, ','방금 발언이 기사 제목이 되겠네요. ','선수단이 들으면 어떨지 모르겠습니다. '];
  else if(['신중','현실','담담','원칙','경계','검토'].includes(T))L=['신중하시네요. ','차분하게 보고 계시군요. '];
  else if(['감사','반성','사과','책임','소통','화해','응원'].includes(T))L=['진심이 느껴집니다. ','팬들이 반길 말씀이네요. '];
  if(L&&r()<.7){ nx.q=galPick(r,L)+nx.q; nx.br=1; } }
/* ---- new situations ---- */
const ivO=(L)=>L.map(([tone,t,fx])=>({tone,t:mySayTail(ivJo(t),tone),fx}));
function ivSitQs(k,d){ const c=ivCtx(d), pid=d.pid, nm=c.nm, mn=c.mn, r=ivR('sit',k,G.year,G.day), pk=L=>ivJo(galPick(r,L.filter(Boolean)));
  if(k==='rumor'&&nm)return [{q:pk([`${nm} 선수가 트레이드 대상으로 거론된다는 소문이 있습니다. 사실입니까?`,`${nm} 트레이드설이 돌고 있습니다. 구단 입장은요?`,`다른 구단이 ${nm} 선수를 원한다는 얘기가 들립니다.`,`${nm}${newsJo(nm,'를').slice(nm.length)} 시장에 내놓았다는 말이 있습니다.`]),opts:ivO([['부인',`"사실이 아닙니다. ${nm}${newsJo(nm,'는').slice(nm.length)} 우리 핵심 선수입니다."`,ivFx(1,0,{mor:[pid,4]})],['여지','"좋은 제안이 오면 무엇이든 검토하는 게 프런트의 일입니다."',ivFx(-1,1,{mor:[pid,-4]})],['노코멘트','"소문에는 답하지 않겠습니다."',ivFx(0,-1)]])},
    {q:pk([`${nm} 선수와는 직접 이야기했습니까?`,`소문 때문에 선수가 흔들리지 않겠습니까?`,`${nm} 선수 본인은 뭐라고 합니까?`,`라커룸 분위기는 괜찮습니까?`]),opts:ivO([['소통','"직접 만나서 안심시켰습니다."',ivFx(0,1,{mor:[pid,3]})],['원칙','"선수도 프로입니다. 흔들리지 않을 겁니다."',ivFx(0,0)],['회피','"내부 얘기는 하지 않겠습니다."',ivFx(-1,-1)]])}];
  if(k==='callup'&&nm){ const P=G.players[pid], h=P&&seasonTotal(P,G.year,'퓨처스'); const line=h?statLine(h,P):'';
    return [{q:pk([`${nm} 선수를 1군에 올렸습니다. 어떤 기회를 줄 생각입니까?`,`${nm} 콜업, 계획된 겁니까?`,`${nm} 선수에게 몇 경기나 기회를 줄 겁니까?`,`팬들이 기다리던 ${nm} 콜업입니다.`]),opts:ivO([['기회','"꾸준히 기회를 주겠습니다. 실패해도 괜찮습니다."',ivFx(1,0,{young:2,mor:[pid,4]})],['경쟁','"1군은 증명하는 곳입니다. 결과로 자리를 잡아야 합니다."',ivFx(0,1,{mor:[pid,-1]})],['공 넘기기',`"기용은 ${mn}이 판단합니다."`,ivFx(0,0,{mgr:2})]])},
      {q:pk([line?`2군 기록(${line})이 좋았습니다. 콜업이 늦었다는 지적도 있습니다.`:'',`콜업이 늦었다는 지적이 있습니다.`,`육성 계획에서 이번 콜업은 어떤 의미입니까?`,`다른 유망주들도 곧 올라옵니까?`]),opts:ivO([['육성','"서두르지 않고 준비시킨 결과입니다."',ivFx(0,1)],['인정','"조금 더 빨리 올렸어도 됐습니다. 제 판단이 늦었습니다."',ivFx(1,0)],['비판','"기록만 보고 올릴 수는 없습니다."',ivFx(-1,0)]])}]; }
  if(k==='lstreak'){ const n=d.n||5; return [{q:pk([`${n}연패입니다. 원인이 무엇이라고 보십니까?`,c.n10>=5?`최근 10경기 ${c.w10}승 ${c.l10}패, ${n}연패입니다.`:'',`${n}연패, 팬들의 인내가 한계에 왔습니다.`,c.rk?`${n}연패로 ${c.rk}위까지 내려왔습니다.`:'',`연패를 끊을 해법이 있습니까?`]),opts:ivO([['책임','"프런트 책임이 큽니다. 할 수 있는 건 다 하겠습니다."',ivFx(1,1)],['신뢰','"선수들을 믿습니다. 곧 끊을 겁니다."',ivFx(0,0,{team:2})],['압박',`"${mn}과 선수단 모두 결과로 보여 줘야 합니다."`,ivFx(-1,0,{mgr:-4,team:-1})]])},
      {q:pk([`${mn}에게 힘을 실어 주시겠습니까?`,`연패 중 감독 교체설도 나옵니다.`,`현장에 따로 주문한 게 있습니까?`,`${mn}과(와) 연패 얘기를 나눴습니까?`].filter(s=>!/과\(와\)/.test(s))),opts:ivO([['지지','"감독을 믿습니다. 흔들지 않겠습니다."',ivFx(0,1,{mgr:4})],['주문','"분위기를 바꿀 변화가 필요하다고 전했습니다."',ivFx(0,0,{mgr:-2})],['노코멘트','"감독 얘기는 하지 않겠습니다."',ivFx(0,-1,{mgr:-1})]])}]; }
  if(k==='attend'){ const A=d.avg||0, pc=d.pct||0; let px='보통'; try{ px=PRICE[stadOf(G.user).price].l; }catch(e){}
    return [{q:pk([`홈 관중이 줄고 있습니다. 평균 ${A.toLocaleString('ko-KR')}명, 좌석 점유율 ${pc}%입니다.`,`빈자리가 눈에 띕니다. 점유율 ${pc}%, 원인이 뭐라고 보십니까?`,`관중 감소, 성적 탓입니까 구단 탓입니까?`,`팬들이 야구장을 떠나고 있다는 말이 나옵니다.`]),opts:ivO([['팬 서비스','"팬들이 다시 찾을 이유를 만들겠습니다. 행사와 서비스부터 바꾸겠습니다."',ivFx(2,0)],['성적','"결국 이기면 팬들은 옵니다. 성적으로 답하겠습니다."',ivFx(0,1)],['외부 탓','"날씨와 일정 탓도 있습니다."',ivFx(-2,-1)]])},
      {q:pk([`표값이 '${px}'인데 조정할 생각은 없습니까?`,`표값이 비싸다는 불만도 있습니다.`,`관중을 늘릴 구체적인 계획이 있습니까?`,`프로모션을 늘릴 계획은요?`]),opts:ivO([['검토','"가격과 행사를 다시 보겠습니다."',ivFx(1,0)],['유지','"지금 가격이 합리적이라고 봅니다."',ivFx(-1,1)],['노코멘트','"가격 얘기는 따로 하겠습니다."',ivFx(0,-1)]])}]; }
  if(k==='forswap'){ const t=d.t||''; return [{q:pk([t?`${t} 교체 배경을 설명해 주시죠.`:'',`외국인 선수를 바꿨습니다. 결정 배경은요?`,`시즌 중 외국인 교체, 늦은 건 아닙니까?`,`외국인 교체 카드를 썼습니다. 이유가 무엇입니까?`]),opts:ivO([['결단','"기다릴 시간이 없었습니다. 지금이 바꿀 때였습니다."',ivFx(1,0)],['반성','"처음 선택이 틀렸습니다. 제 책임입니다."',ivFx(1,1)],['공 넘기기','"현장 요청을 따랐습니다."',ivFx(0,-1,{mgr:2})]])},
      {q:pk([nm?`${nm} 선수에게 기대하는 건 무엇입니까?`:'',`새 외국인 선수, 언제부터 볼 수 있습니까?`,`새 외국인 선수는 어떤 역할입니까?`,`이번엔 성공할 거라고 보십니까?`]),opts:ivO([['기대','"첫 경기부터 보여 줄 선수입니다."',ivFx(1,0,pid!=null?{mor:[pid,3]}:{})],['신중','"적응 시간을 주겠습니다."',ivFx(0,1)],['냉정','"안 되면 또 바꿉니다."',ivFx(-1,0,{team:-1})]])}]; }
  if(k==='posting'&&nm)return [{q:pk([`${nm} 선수가 해외 진출을 원합니다. 포스팅을 허락하시겠습니까?`,`${nm} 포스팅 신청, 구단 입장은 무엇입니까?`,`${nm} 선수의 꿈과 팀 사정, 어느 쪽을 보십니까?`,`${nm} 선수를 보내 줄 생각입니까?`]),opts:ivO([['응원','"선수의 꿈을 막지 않겠습니다. 좋은 조건이면 보내겠습니다."',ivFx(2,0,{mor:[pid,6]})],['조건','"팀 사정과 조건을 함께 보겠습니다."',ivFx(0,1,{mor:[pid,-1]})],['반대','"아직 우리 팀에서 할 일이 남았습니다."',ivFx(-1,0,{mor:[pid,-6]})]])},
    {q:pk([`${nm} 선수가 떠나면 빈자리는 어떻게 메웁니까?`,`포스팅 금액이 어느 정도면 보내겠습니까?`,`${nm} 선수 없는 내년, 준비돼 있습니까?`]),opts:ivO([['육성','"안에서 키운 선수에게 기회를 주겠습니다."',ivFx(0,1,{young:2})],['영입','"시장에서 대안을 찾겠습니다."',ivFx(1,0)],['회피','"아직 결정된 건 없습니다."',ivFx(-1,-1)]])}];
  if(k==='mgr_rift')return [{q:pk([`${mn}과 사이가 좋지 않다는 얘기가 계속 나옵니다.`,`감독과의 갈등설, 사실입니까?`,`현장과 프런트가 엇박자라는 지적이 있습니다.`,`감독이 프런트에 불만이 많다는 말이 들립니다.`]),opts:ivO([['화해','"직접 만나 풀겠습니다. 같은 목표를 보는 사람입니다."',ivFx(1,1,{mgr:5})],['인정','"생각이 다른 건 사실입니다. 그래도 일은 함께 합니다."',ivFx(0,1,{mgr:1})],['경고','"현장도 구단 방향을 따라야 합니다."',ivFx(-1,0,{mgr:-5})]])},
    {q:pk([`시즌 중 감독 교체 가능성은 없습니까?`,`감독 거취를 두고 말이 많습니다.`,`감독에게 남은 시간은 얼마입니까?`]),opts:ivO([['부인','"지금은 그런 생각 없습니다."',ivFx(0,1,{mgr:3})],['여지','"모든 가능성은 열려 있습니다."',ivFx(-1,0,{mgr:-4})],['노코멘트','"감독 거취는 말씀드리지 않겠습니다."',ivFx(0,-1)]])}];
  return []; }
/* 매일(정규시즌): 상황 인터뷰 후보. 정규 인터뷰가 열려 있거나 8일 안이면 묻지 않는다. 종류마다 쿨다운 */
const IV_SIT_CD={lstreak:20,rumor:30,callup:30,attend:60,forswap:30,posting:60,mgr_rift:60};
function ivSitCand(){ const me=G.user, day=G.day, Y=G.year, recent=(L,f)=>(L||[]).filter(x=>x&&x.d>=day-2&&x.d<=day&&f(x));
  const st=(()=>{ try{ return galStreak(me); }catch(e){ return 0; } })(); if(st<=-5)return ['lstreak',{n:-st}];
  const ru=recent(G.wire,w=>w.k==='루머'&&w.ref!=null&&G.players[w.ref]&&G.players[w.ref].team===me)[0]; if(ru)return ['rumor',{pid:ru.ref}];
  const po=recent(G.wire,w=>w.k==='해외'&&/포스팅 신청/.test(w.t)&&w.ref!=null&&G.players[w.ref]&&G.players[w.ref].team===me)[0]; if(po)return ['posting',{pid:po.ref}];
  const fs=recent([...(G.wire||[]),...(G.news||[]).map(n=>({d:n.d,k:n.k,t:n.t,tid:n.tid,ref:n.ref}))],w=>w.k==='외국인'&&w.tid===me&&/교체|대신|대체/.test(String(w.t)))[0]; if(fs)return ['forswap',{pid:fs.ref!=null&&G.players[fs.ref]&&G.players[fs.ref].team===me?fs.ref:null,t:''}];
  const cu=playersOf(me).find(p=>p.age<=23&&p.draft&&p.draft.y>=Y-3&&(()=>{ const h=seasonTotal(p,Y,'1군'), f=seasonTotal(p,Y,'퓨처스'); return h&&h.g===1&&f&&(f.g||0)>=10; })()); if(cu)return ['callup',{pid:cu.id}];
  const m=G.mgr&&G.mgr[me]; if(m&&!m.interim&&m.rel<25)return ['mgr_rift',{}];
  try{ const A=cwHomeAtt(); if(A.n>=10&&A.ratio<.55)return ['attend',{avg:A.avg,pct:Math.round(A.ratio*100)}]; }catch(e){}
  return null; }
function ivSitDaily(){ if(G.unemp||period()!=='season'||WORLD_BUILD>0)return; const cur=G.iv&&G.iv.nx?G.iv:null, base=cur?cur.base:G.iv;
  if(cur&&!cur.done)return; if(G.iv&&G.day-G.iv.day<8)return; if(base&&!base.done&&base.exp>=G.day)return;
  const c=ivSitCand(); if(!c)return; const [k,d]=c, S=G.ivSit=G.ivSit&&G.ivSit.y===G.year?G.ivSit:{y:G.year}; if(S[k]!=null&&G.day-S[k]<(IV_SIT_CD[k]||30))return; S[k]=G.day;
  ivRequest(k,d); }
