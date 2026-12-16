/* ===== 감독의 목소리 =====
   감독마다 말투가 다르다. 성향(전술·고집·명성·육성·규율·나이)으로 다섯 유형 중 하나가 정해지고,
   지도자 이력(투수코치·타격코치·스타 출신 등)에 따라 꺼내는 경험담이 달라진다.
   대답은 [첫마디] → [지금 상황 정리] → [걸리는 점] → [경험에서 나온 생각] → [단장에게 바라는 것] 순서로 이어진다.
   관계가 나쁘면 짧고 건조하게, 좋으면 속내까지 말한다 */
const MV={
  data:{l:'논리파',d:'숫자로 말하고 감정을 잘 드러내지 않습니다.'},
  fire:{l:'다혈질',d:'자신감이 넘치고 말이 셉니다. 지는 걸 못 참습니다.'},
  warm:{l:'형님 리더십',d:'선수를 감싸고 분위기를 먼저 챙깁니다.'},
  old:{l:'원칙주의',d:'기본과 규율을 강조합니다. 말이 짧고 단호합니다.'},
  calm:{l:'신중파',d:'차분하게 상황을 정리하고 말을 아낍니다.'}};
function mgrVoice(m){ if(!m)return 'calm'; mgrFix(m); if(m.voice&&MV[m.voice])return m.voice;
  m.voice=m.tac>=72?'data':(m.ego>=72&&m.fame>=55)?'fire':(m.youth>=66&&m.disc<55)?'warm':(m.disc>=72||m.age>=59)?'old':'calm'; return m.voice; }
/* 같은 날 같은 질문에는 같은 대답(새로 고침해도 바뀌지 않게) */
function mvPick(m,key,arr){ if(!arr.length)return '';return arr[Math.floor(u01('mv:'+m.id+':'+key,G.day)*arr.length)%arr.length]; }
/* 최근에 쓴 표현은 각 감독의 기억 안에서만 피한다. */
function mvFresh(m,key,arr){if(!arr.length)return '';const S=mvMemory(m).said,f=arr.filter(x=>!S.includes(x));const x=f.length?mvPick(m,key,f):arr.slice().sort((a,b)=>S.lastIndexOf(a)-S.lastIndexOf(b))[0];S.push(x);if(S.length>48)S.shift();return x;}
function mgrBack(m){ const c=m.career||''; return /투수/.test(c)?'pit':/타격|타자/.test(c)?'bat':/배터리|포수/.test(c)?'cat':/수비|주루|작전/.test(c)?'def':/2군/.test(c)?'farm':/스타|레전드|국가대표|우승/.test(c)?'star':'gen'; }
/* 지금 상황을 숫자로 정리 */
function mgrSit(){ const tid=G.user; const per=period(); const r=G.sea&&G.sea.rec?G.sea.rec[tid]:null; const S={per,g:r?r.w+r.l+(r.t||0):0};
  if(r&&S.g>0&&(per==='season'||per==='post')){ const st=standingsNow(); const i=st.findIndex(x=>x.tid===tid); const me=st[i]; const lead=st[0], fifth=st[4], sixth=st[5];
    const gb=(a,b)=>((a.w-a.l)-(b.w-b.l))/2; S.w=r.w; S.l=r.l; S.t=r.t||0; S.rank=i+1; S.gb1=gb(lead,me); S.gb2=i===0&&st[1]?gb(me,st[1]):null; /* cafe 12-02 안토: when we lead, say the gap to 2nd */ S.gb5=i<5?gb(me,sixth):gb(fifth,me); S.inP=i<5; S.lp=''; S.cutT='5위'; S.outT='6위와';
    const ri=raceOn()?raceInfo(tid):null; if(ri&&ri.split){ S.rank=ri.rank; S.gb1=ri.gbTop; const L2=raceLgRows(tid,st); S.gb2=ri.rank===1&&L2[1]?gb(me,L2[1]):null; S.gb5=ri.gbCut??0; S.inP=ri.in; S.lp=(ri.lgN.replace(/\s*리그$/,'')||ri.lgN)+' '; S.cutT='진출권'; S.outT='진출권 밖 팀과'; } /* plan stage 7: the league race when split (league rank, league lead, the postseason line) */
    const L=((G.sea.tl&&G.sea.tl[tid])||[]); const l10=L.slice(-10); S.l10w=l10.filter(x=>x[0]>0).length; S.l10l=l10.filter(x=>x[0]<0).length;
    let k=0; const s0=L.length?L[L.length-1][0]:0; for(let j=L.length-1;j>=0&&L[j][0]===s0&&s0!==0;j--)k++; S.streak=s0>0?k:s0<0?-k:0;
    S.rd=sum(L.map(x=>x[1]-x[2])); S.left=seasonG()-S.g; }
  const d=depth(tid); const R=slotRanks(tid); S.weak=PSLOTS.filter(k=>k!=='DH').sort((x,y)=>R[y].rank-R[x].rank).slice(0,2).map(k=>({k,rank:R[k].rank})); S.strong=PSLOTS.filter(k=>k!=='DH').sort((x,y)=>R[x].rank-R[y].rank)[0]; S.strongRank=R[S.strong].rank;
  S.inj=playersOf(tid).filter(p=>p.injOut>0&&ovr(p)>=48).sort((a,b)=>ovr(b)-ovr(a)).slice(0,3);
  S.tired=per==='season'?playersOf(tid).filter(p=>(p.fat||0)>=60).slice(0,3):[];
  const reg=d.start.map(p=>({p,h:seasonTotal(p,G.year,'1군')})).filter(x=>x.h&&x.h.pa>=60);
  S.cold=reg.filter(x=>bRate(x.h).ops<.64).sort((a,b)=>bRate(a.h).ops-bRate(b.h).ops).slice(0,2); S.hot=reg.filter(x=>bRate(x.h).ops>=.88).sort((a,b)=>bRate(b.h).ops-bRate(a.h).ops)[0]||null;
  S.spBad=d.sp.map(p=>({p,h:seasonTotal(p,G.year,'1군')})).filter(x=>x.h&&x.h.outs>=60&&pRate(x.h).era>=5.8)[0]||null;
  S.down=playersOf(tid).filter(p=>condOf(p)<=-2&&d.start.concat(d.sp).some(q=>q.id===p.id)).slice(0,2);
  return S; }
/* 첫마디: 성적·연승연패·관계에 따라 */
function mvOpen(m,S){ const v=mgrVoice(m); const cold=m.rel<35; const st=S.streak||0;
  if(cold)return mvPick(m,'oc',['짧게 말씀드리겠습니다.','보고는 드리겠습니다.','물어보시니 답은 하겠습니다.']);
  const B={
    data:st<=-3?['연패 중이라 숫자부터 보시죠.','감정 빼고 숫자로 말씀드리겠습니다.']:st>=3?['흐름은 좋지만 숫자는 냉정하게 보겠습니다.']:['정리해서 말씀드리겠습니다.','수치로 보면 이렇습니다.'],
    fire:st<=-3?['솔직히 속이 뒤집힙니다.','이렇게 지는 건 제 야구가 아닙니다.']:st>=3?['보셨죠? 이게 우리 팀입니다.','지금 기세면 누구도 안 무섭습니다.']:['단장님, 우리 할 만합니다.','돌려 말 안 하겠습니다.'],
    warm:st<=-3?['애들이 많이 처져 있습니다.','선수들 표정부터 말씀드려야겠네요.']:st>=3?['덕아웃 분위기가 정말 좋습니다.','요즘 애들 웃는 얼굴 보는 맛에 삽니다.']:['애들 얘기부터 하겠습니다.','선수들은 열심히 하고 있습니다.'],
    old:st<=-3?['지는 데는 이유가 있습니다.','핑계는 대지 않겠습니다.']:st>=3?['이길 때 더 조심해야 합니다.','들뜨면 안 됩니다.']:['간단히 말씀드리죠.','야구는 결국 기본입니다.'],
    calm:st<=-3?['어려운 시기인 건 맞습니다.','차분하게 보고 있습니다.']:st>=3?['좋은 흐름이지만 길게 보겠습니다.']:['지금 상황을 정리해 보겠습니다.','큰 틀에서 말씀드리겠습니다.']};
  return mvFresh(m,'o',B[v]); }
/* 상황 정리: 같은 숫자라도 유형마다 말하는 방식이 다르다 */
function mvSummary(m,S){ const v=mgrVoice(m);
  if(S.rank==null){ const a=`${SLOTK[S.strong]}(리그 ${S.strongRank}위)`, w=S.weak.map(x=>`${SLOTK[x.k]}(${x.rank}위)`).join('·');
    if(S.per==='pre')return {data:`개막 전 전력 순위로 보면 ${a}이(가) 강점이고 ${w}이(가) 약점입니다.`,fire:`우리 ${a} 보셨습니까? 약한 데는 ${w}뿐입니다.`,warm:`${a} 쪽은 든든하고, ${w} 쪽 애들이 부담을 좀 느끼고 있습니다.`,old:`강점 ${a}, 약점 ${w}.`,calm:`개막 전입니다. 강점은 ${a}, 걱정은 ${w}입니다.`}[v];
    return `시즌은 끝났습니다. 지금 전력으로는 ${a}이(가) 가장 좋고 ${w}이(가) 약합니다.`; }
  const inP=S.inP??S.rank<=5, lp=S.lp||'', cutT=S.cutT||'5위', outT=S.outT||'6위와';
  const pos=inP?(S.gb5>=3?`${outT} ${S.gb5}경기 차`:`${outT} ${Math.max(0,S.gb5)}경기 차밖에 안 되는 상황`):`${cutT}${cutT==='5위'?'와':'과'} ${S.gb5}경기 차`;
  const rec=`${S.w}승 ${S.l}패${S.t?` ${S.t}무`:''}`; const l10=`최근 10경기 ${S.l10w}승 ${S.l10l}패`; const sk=S.streak>=3?`${S.streak}연승`:S.streak<=-3?`${-S.streak}연패`:'';
  const rs=S.rd; const px=S.w+S.l>0?(()=>{ const L=(G.sea.tl&&G.sea.tl[G.user])||[]; const r=sum(L.map(x=>x[1])), a=sum(L.map(x=>x[2])); return r+a>0?Math.pow(r,1.83)/(Math.pow(r,1.83)+Math.pow(a,1.83)):.5; })():.5; const act=S.w/Math.max(1,S.w+S.l);
  return {
    data:`${rec}, ${lp}${S.rank}위. ${S.rank===1&&S.gb2!=null?`2위와 ${S.gb2}경기 차`:`선두와 ${S.gb1}경기`}, ${pos}입니다. ${l10}${sk?`(${sk})`:''}, 득실차 ${rs>=0?'+':''}${rs}. 득실로 계산한 기대 승률은 ${px.toFixed(3).replace(/^0/,'')}인데 실제는 ${act.toFixed(3).replace(/^0/,'')}라 ${act-px>.025?'운이 따른 편입니다':act-px<-.025?'운이 없었던 편입니다':'실력대로 가고 있습니다'}.`,
    fire:`${lp}${S.rank}위${S.rank===1?(S.gb2!=null?`, 2위와 ${S.gb2}경기 차 선두입니다`:', 선두입니다'):`, 선두와 ${S.gb1}경기`}. ${inP?(S.gb5>=3?'가을야구는 당연하고 더 위를 봅니다.':'아직 안심 못 합니다. 더 이겨야 합니다.'):`${cutT}까지 ${S.gb5}경기, 충분히 뒤집습니다.`}${sk?` 지금 ${sk}입니다.`:''}`,
    warm:`${rec}로 ${lp}${S.rank}위입니다. ${inP?'애들이 정말 잘 버텨 주고 있습니다.':'성적은 아쉽지만 애들이 포기하지 않고 있습니다.'} ${l10}${sk?`, ${sk} 중`:''}입니다.`,
    old:`${lp}${S.rank}위, ${pos}. ${l10}.`,
    calm:`${rec}, ${lp}${S.rank}위입니다. ${S.rank===1?(S.gb2!=null?`2위와 ${S.gb2}경기 차 선두이고`:'선두이고'):`선두와 ${S.gb1}경기 차이고`} ${pos}입니다. ${l10}${sk?`, ${sk} 중`:''}이고 득실차는 ${rs>=0?'+':''}${rs}입니다.${S.left>0?` 남은 경기는 ${S.left}경기입니다.`:''}`}[v]; }
/* 걸리는 점 */
function mvIssues(m,S){ const v=mgrVoice(m); const out=[];
  if(S.inj.length)out.push(v==='warm'?`${S.inj.map(p=>p.name).join(', ')}이(가) 다쳐서 빠져 있는 게 제일 마음 아픕니다(${S.inj.map(p=>`${p.name} ${p.injOut}일`).join(', ')}).`:`부상자는 ${S.inj.map(p=>`${p.name}(${p.injOut}일)`).join(', ')}입니다.`);
  if(S.cold.length)out.push(v==='data'?`${S.cold.map(x=>`${x.p.name} OPS ${fmt3(bRate(x.h).ops)}`).join(', ')}. 최근 타구 내용도 확인해야 부진 원인을 구분할 수 있습니다.`:v==='fire'?`${S.cold.map(x=>x.p.name).join(', ')}은(는) 기회를 더 줄지, 대안을 준비할지 검토하겠습니다.`:v==='warm'?`${S.cold.map(x=>x.p.name).join(', ')}이(가) 기록상 타격이 풀리지 않고 있습니다. 부담을 덜어 줄 방법도 함께 보겠습니다.`:`타격이 안 풀리는 주전은 ${S.cold.map(x=>`${x.p.name}(OPS ${fmt3(bRate(x.h).ops)})`).join(', ')}입니다.`);
  if(S.spBad)out.push(`선발 ${S.spBad.p.name}의 평균자책점이 ${pRate(S.spBad.h).era.toFixed(2)}입니다. ${v==='old'?'로테이션에서 뺄지 고민 중입니다.':'계속 지켜보고 있습니다.'}`);
  if(S.tired.length)out.push(`${S.tired.map(p=>p.name).join(', ')}은(는) 지쳐 있어서 쉬게 해 줄 생각입니다.`);
  const dn=S.down.filter(p=>!S.tired.includes(p)); if(dn.length&&!S.cold.length)out.push(`${dn.map(p=>p.name).join(', ')}은(는) 컨디션이 바닥입니다.`);
  if(S.hot&&out.length<3)out.push(v==='fire'?`그래도 ${S.hot.p.name}은(는) 지금 우리 타선에서 좋은 흐름을 보이고 있습니다.`:`${S.hot.p.name}은(는) OPS ${fmt3(bRate(S.hot.h).ops)}로 팀을 끌고 가고 있습니다.`);
  if(!out.length&&S.rank!=null)out.push(`가장 약한 자리는 ${S.weak.map(x=>`${SLOTK[x.k]}(리그 ${x.rank}위)`).join(', ')}입니다.`);
  return out.slice(0,3).join(' '); }
/* 경험에서 나온 생각: 이력(투수코치·타격코치·스타 출신 등)·성향·지금 상황을 섞어 후보를 모으고 하나(관계가 좋으면 둘)를 꺼낸다 */
const MV_BACK={
  pit:['투수코치를 오래 해서 압니다. 투수는 한 번 무리하면 그 시즌이 아니라 2~3년이 날아갑니다.','불펜 투수는 3연투가 넘어가면 다음 주에 꼭 탈이 납니다.','좋은 선발 한 명이 연패를 끊고, 좋은 불펜 세 명이 시즌을 지킵니다.'],
  bat:['타격코치 시절 배운 건, 타자는 자신감이 반이라는 겁니다. 한 경기 3안타가 한 달 슬럼프를 끝내기도 합니다.','타순은 생각보다 덜 중요합니다. 출루하는 선수가 몇 명이냐가 중요합니다.','슬럼프 때 폼을 건드리면 더 길어집니다. 저는 기다리는 쪽입니다.','삼진 많은 타자도 볼넷을 고르면 쓸모가 있습니다. 출루율을 같이 봅니다.','좌투수 상대로 약한 타자는 플래툰으로 살릴 수 있습니다.'],
  cat:['포수 출신이라 그런지 투수 리드부터 봅니다. 볼 배합만 바꿔도 실점이 줄어듭니다.','포수가 지치면 실점이 확 늘어납니다. 여름엔 백업 포수를 더 쓰겠습니다.'],
  def:['수비 하나가 경기 흐름을 바꿉니다. 에러 하나에 3점씩 줬던 경기가 몇 번 있었습니다.','주루는 연습한 만큼 늡니다. 한 베이스 더 가는 야구가 결국 순위를 바꿉니다.'],
  farm:['2군 감독을 해서 압니다. 2군에서 올라온 애들은 첫 일주일만 버티면 1군 선수가 됩니다.','2군에는 기회만 기다리는 애들이 많습니다. 그 눈빛을 잊으면 안 됩니다.'],
  star:['선수 시절 큰 경기를 많이 해 봐서 압니다. 가을엔 이름값보다 그날 컨디션입니다.','스타 출신 감독은 선수를 몰아붙이기 쉽다는 말을 듣습니다. 그래서 일부러 한 발 물러서려고 합니다.','제가 뛸 때도 10연패를 해 봤습니다. 그때 감독님은 아무 말 없이 밥만 사 주셨죠.'],
  gen:['지도자 생활을 오래 하면서 느낀 건, 시즌은 결국 부상 관리 싸움이라는 겁니다.','이길 때 조심하고 질 때 담담해야 한다는 걸 배우는 데 10년 걸렸습니다.']};
const MV_VOICE={data:['한 시즌은 길고 표본은 계속 쌓입니다. 3주 단위로 보고 판단하겠습니다.','감으로 하는 야구는 한계가 있습니다. 숫자가 틀린 적은 별로 없었습니다.'],
  fire:['저는 이 팀이 위로 올라갈 거라고 확신합니다.','지는 데 익숙해지는 게 제일 무섭습니다. 매 경기 이기려고 합니다.','덕아웃에서 고개 숙이는 선수는 바로 뺍니다. 기 싸움에서 지면 끝입니다.','작전은 과감하게 걸겠습니다. 실패해도 제가 책임집니다.'],
  warm:['선수들이 감독을 믿어야 이깁니다. 그 믿음은 지키겠습니다.','야구는 사람이 하는 겁니다. 마음이 편해야 몸이 따라옵니다.','2군에서 올라온 애들한테 먼저 말을 걸어 주라고 고참들한테 부탁했습니다.','실수한 선수는 다음 날 꼭 다시 내보냅니다. 그래야 겁을 안 먹습니다.'],
  old:['기본기 훈련은 줄이지 않겠습니다.','요즘 야구가 많이 바뀌었다지만, 공 잡고 던지고 치는 건 그대로입니다.','훈련 시간에 늦는 선수는 이름값과 상관없이 뺍니다.','번트 하나, 주루 하나가 모여서 1승이 됩니다.'],
  calm:['조급해하지 않겠습니다. 계획대로 가겠습니다.','좋을 때도 나쁠 때도 같은 얼굴로 있으려고 합니다.','144경기는 마라톤입니다. 한 주 성적으로 판단하지 않겠습니다.','선수들 몸 상태를 매일 보고받고 있습니다. 무리시키지 않겠습니다.']};
/* 단장에게 바라는 것 */
function mvAsk(m,S){ const v=mgrVoice(m); const k=S.weak[0]; if(!k)return '';
  const B={data:[`${SLOTK[k.k]} 쪽 기대 득점 손실이 가장 큽니다. 보강하면 승수가 바로 보일 겁니다.`],fire:[`${SLOTK[k.k]} 한 명만 구해 주십시오. 나머지는 제가 책임지겠습니다.`],warm:[`${SLOTK[k.k]} 자리가 비어서 애들이 무리하고 있습니다. 한 명만 도와주십시오.`],old:[`${SLOTK[k.k]}이(가) 약합니다. 필요한 건 그것뿐입니다.`],calm:[`여유가 되시면 ${SLOTK[k.k]} 보강을 검토해 주십시오.`]};
  return m.rel<35?'':mvFresh(m,'a',B[v]); }
/* 지난번 이야기 이후 달라진 것: 성적·순위·부상·복귀 */
function mvSince(m,S){ const L=mvMemory(m).sit;if(!L||L.y!==G.year||L.tid!==G.user)return null; const dd=G.day-L.d; if(dd>21)return null; const out=[];
  if(S.rank!=null&&L.rank!=null){ const w=S.w-L.w, l=S.l-L.l; if(w+l>0)out.push(`${w}승 ${l}패`); if(S.rank!==L.rank)out.push(`순위는 ${L.rank}위에서 ${S.rank}위로 ${S.rank<L.rank?'올라왔습니다':'내려갔습니다'}`); else if(w+l>0)out.push(`순위는 ${S.rank}위 그대로입니다`); }
  const now=new Set(S.inj.map(p=>p.id)); const back=(L.inj||[]).map(id=>G.players[id]).filter(p=>p&&p.team===G.user&&!(p.injOut>0)); const fresh=S.inj.filter(p=>!(L.inj||[]).includes(p.id));
  if(back.length)out.push(`${back.map(p=>p.name).join(', ')}이(가) 돌아왔습니다`); if(fresh.length)out.push(`${fresh.map(p=>p.name).join(', ')}이(가) 새로 다쳤습니다`);
  return {dd,L,txt:out.length?`지난번(${dmd(L.d)}) 이후 ${out.join(', ')}.`:''}; }
function mgrNowTalk(m){const mem=mvMemory(m),key=mvDialogueKey(m,'now'),last=mem.last.now;if(last&&last.d===G.day&&last.key===key)return last.a;
  const S=mgrSit(),sc=mvSince(m,S),focus=S.inj.length||S.tired.length?'workload':S.cold.length?'bat':S.spBad?'pitch':m.small>=65?'run':m.dfn>=65?'defense':mvPick(m,'now-focus',['pitch','bat','clubhouse','plan']);
  const parts=[mvOpen(m,S),sc&&sc.dd<=10&&sc.txt?sc.txt:mvSummary(m,S),mvIssues(m,S)];
  if(m.rel>=35){parts.push(mvFresh(m,'now:'+focus,MV_DISCUSS[focus][mgrVoice(m)]));if(m.rel>=70)parts.push(mvAsk(m,S));}
  const a=parts.filter(Boolean).join('\n\n');mem.sit={d:G.day,y:G.year,tid:G.user,rank:S.rank,w:S.w,l:S.l,inj:S.inj.map(p=>p.id)};mem.last.now={d:G.day,key:mvDialogueKey(m,'now'),a};return a;}
/* 다른 질문에도 말투를 입힌다: 첫마디와 끝맺음만 바꾼다 */
function mvWrap(m,topic,a){ const v=mgrVoice(m); if(m.rel<35)return a;
  const pre={data:{foreign:'시장 자료를 봤습니다. ',need:'숫자로 보면 답은 하나입니다. ',young:'트래킹 수치까지 보고 말씀드립니다. '},fire:{foreign:'이기려면 외국인이 터져야 합니다. ',need:'돌려 말 안 하겠습니다. ',young:'저는 실력 있으면 나이 안 봅니다. '},warm:{foreign:'새로 오는 선수도 우리 식구가 되는 거니까요. ',need:'애들이 버티고는 있지만, ',young:'제가 제일 아끼는 얘기네요. '},old:{foreign:'',need:'',young:'어린 선수는 기본부터입니다. '},calm:{foreign:'',need:'',young:''}}[v]||{};
  const post={data:{young:' 다만 2군 기록은 표본이 작아서 조심해서 봐야 합니다.'},fire:{need:' 이번 주 안에 답 주십시오.'},warm:{young:' 기회만 받으면 해낼 녀석들입니다.'},old:{young:' 서두르면 망칩니다.'},calm:{}}[v]||{};
  return (pre[topic]||'')+a+(post[topic]||''); }
