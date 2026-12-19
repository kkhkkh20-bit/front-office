/* ===== 수비 포지션: 뛰면서 배운다 =====
 - 선수마다 포지션별 숙련도(0~100)가 있다. 주 포지션은 100. 처음에는 아마추어 때 함께 연습한 자리(예전 서브 포지션)만 50쯤 익숙하다.
 - 그 자리에서 경기를 뛰거나(1군 출전), 전환 훈련을 하면(2군에서는 그 자리로 경기도 나간다) 숙련도가 오른다.
 - 다재다능(vers, 20~80): 높을수록 낯선 자리에서 덜 흔들리고 빨리 배운다. 낮으면 다른 자리는 어렵다.
   어려운 자리일수록 다재다능이 받쳐 줘야 전환을 시킬 수 있다(포수 50, 유격수·중견수·2루수 45, 3루·좌익·우익 35 이상, 1루는 누구나).
 - 그 자리 수비 평가 = 수비 능력 - (자리 난이도 × 다재다능 보정 × (1 - 숙련도 × 0.85)).
 - 전환 훈련으로 숙련도 90을 넘기면 감독이 그 자리를 주 포지션으로 바꾼다. 원래 자리는 숙련 100으로 남는다.
 - 수비 집중 훈련(수비 능력 자체)과는 별개다. */
const POS_F=['C','1B','2B','3B','SS','LF','CF','RF'];
const POS_NEED={C:50,SS:45,CF:45,'2B':45,'3B':35,LF:35,RF:35,'1B':0};
function versOf(p){ return p.vers??Math.round(clamp(50+hn('vers',p.id)*13+(((p.r&&p.r.spd)||50)-50)*.25+(['SS','2B','CF'].includes(p.pos)?6:p.pos==='1B'||p.pos==='DH'?-7:p.pos==='C'?-3:0),20,80)); }
function pexpOf(p){ if(p.pexp)return p.pexp; const E={}; if(SUBMAP[p.pos]){ let n=0; for(const [k,pr] of SUBMAP[p.pos])if(n<2&&u01('sub'+k,p.id)<pr){ E[k]=50; n++; } } return E; }
/* 파생 기본값은 화면·거래 조회에서 저장하지 않는다. 실제 숙련 변화 때만 장부를 만든다. */
function pexpEnsure(p){ if(p.vers==null)p.vers=versOf(p); return p.pexp||(p.pexp=pexpOf(p)); }
function posRaw(from,pos){ const IF=['2B','SS','3B'], OF=['LF','CF','RF'];
  if(pos==='C')return 25; if(pos==='1B')return 4; if(IF.includes(pos)&&IF.includes(from))return pos==='SS'?7:5; if(OF.includes(pos)&&OF.includes(from))return pos==='CF'?8:4;
  if(OF.includes(pos))return pos==='CF'?13:(from==='3B'||from==='1B'?8:10); return 14; } /* 3루·1루 → 코너 외야는 조금 덜 어렵다 */
const versF=p=>clamp(2-versOf(p)/50,.55,1.4);
function posExp(p,pos){ return p.pos===pos?100:(pexpOf(p)[pos]||0); }
function posLearnRate(p){ return Math.pow(versOf(p)/50,1.5)*(p.age<=22?1.3:p.age<=25?1.1:p.age<=29?.9:.6); }
function posGain(p,pos,x){ if(pos===p.pos||!POS_F.includes(pos))return; const E=pexpEnsure(p); const e=E[pos]||0; E[pos]=Math.min(100,+(e+x*(1-e/120)).toFixed(1)); }
/* 매주: 1군에서 다른 자리로 뛴 경기만큼 배우고, 전환 훈련 중이면 훈련(2군이면 그 자리로 경기도)으로 배운다 */
function posWeek(){ const per=period(); const y=G.year; const done=[];
  for(const p of Object.values(G.players)){ if(p.isP||p.team==null)continue; const u=p.use;
    if(u&&u.y===y&&u.pos){ const seen=p.useSeen&&p.useSeen.y===y?p.useSeen.pos:{}; for(const k in u.pos){ const n=u.pos[k]-(seen[k]||0); if(n>0&&k!==p.pos)posGain(p,k,n*.9*posLearnRate(p)); } p.useSeen={y,pos:Object.assign({},u.pos)}; }
    const f=p.fuse; if(f&&f.y===y&&f.pos){ const prev=p.fuseSeen&&p.fuseSeen.y===y?p.fuseSeen:{},seen=prev.pos||{},milSeen=prev.milPos||{}; for(const k in f.pos){ const n=f.pos[k]-(seen[k]||0),mn=f.milPos?Math.min(n,Math.max(0,(f.milPos[k]||0)-(milSeen[k]||0))):(milServing(p)?n:0); if(n>0&&k!==p.pos){const weighted=mn+(n-mn)*(p.team!=null?posCoachF(p.team):1);posGain(p,k,weighted*.9*.75*posLearnRate(p));} } p.fuseSeen={y,pos:Object.assign({},f.pos),milPos:Object.assign({},f.milPos||{})}; }
    const C=p.pconv; if(!C)continue; if(p.joinY>G.year){ delete p.pconv; continue; } /* 합류 전 신인은 구단 훈련으로 포지션이 바뀌지 않는다(검수 11-06) */
    if((per==='pre'||per==='season')&&!(p.injOut>0||milServing(p)||isAway(p)||p.hold||ovsAbroad(p)||p.boy>G.day)) /* devplan QC 12-17: a week the player refuses training (p.boy, same gate as 76_dev_plan trnWeek) gives no conversion training; game use above still counts */ /* 해외 연수 중에도 구단 전환 훈련은 없다(검수 11-09o) */ /* 군 복무·대표팀·미계약 중에는 구단 훈련을 받지 못한다 */
    posGain(p,C.pos,1.5*posLearnRate(p)*(p.e1?1:posCoachF(p.team))); /* 전환 완료 검사는 비시즌에도 한다: 마무리캠프에서 기준을 넘길 수 있다(검수 11-06) */ /* 훈련(2군에서는 2군 코치진 육성력만큼 빠르거나 느리다). 2군에 있으면 2군 라인업에서 그 자리로 경기에도 나가 따로 쌓인다 */
    if(posExp(p,C.pos)>=90){ const old=p.pos; pexpEnsure(p)[old]=100; delete p.pexp[C.pos]; p.pos=C.pos; delete p.pconv; story(p,`${y} ${POSK[old]}에서 ${POSK[C.pos]}로 포지션 전환`); if(p.team===G.user&&!G.unemp)done.push(`${p.name}: ${POSK[old]} → ${POSK[C.pos]}`); } }
  if(done.length){ const m=G.mgr[G.user]; mail('감독실',`포지션 전환 완료 (${done.length}명)`,`${m?m.name+' 감독':'코치진'}: 전환 훈련을 마쳐 주 포지션을 바꿉니다.\n\n${done.join('\n')}\n\n원래 자리도 그대로 맡을 수 있습니다.`,{kind:'감독'}); } }
/* 단장 요청: 전환 훈련 시작·중단 */
function posConv(pid,pos){ const p=G.players[pid]; if(!p||p.team!==G.user||p.isP)return '우리 야수만 정할 수 있습니다.'; if(p.joinY>G.year)return `${p.name}은(는) ${p.joinY}년에 합류하는 신인이라 아직 구단 훈련을 지시할 수 없습니다.`; const m=G.mgr[G.user]; const who=m&&!m.interim?`${m.name} 감독`:'코치진';
  if(!pos){ if(!p.pconv)return ''; const k=p.pconv.pos; delete p.pconv; return `${p.name}의 ${POSK[k]} 전환 훈련을 멈춥니다. 지금까지 익힌 숙련도는 남습니다.`; }
  if(milServing(p))return `${p.name}은(는) 군 복무 중이라 포지션 전환 훈련을 시작할 수 없습니다.`;
  if(!POS_F.includes(pos)||pos===p.pos)return ''; if(p.pconv&&p.pconv.pos===pos)return `${p.name}은(는) 이미 ${POSK[pos]} 전환 훈련 중입니다.`; /* 같은 전환을 다시 눌러도 바뀌는 것이 없다(감독 반응도 다시 없음) */ const v=versOf(p), need=POS_NEED[pos];
  if(v<need)return `${who}: "${p.name}은(는) ${POSK[pos]}를 맡을 만큼 몸놀림이 다양하지 않습니다. 무리입니다." (다재다능 ${dvGrade(v)}, ${POSK[pos]}는 ${dvGrade(need)} 이상 필요)`;
  if(p.age>=33)return `${who}: "이 나이에 새 자리를 익히기는 어렵습니다."`;
  p.pconv={pos,d:G.day}; let tail='';
  if(m&&!m.interim&&m.ego>=70&&!mplOn('listen')&&isRegular(p)){ m.rel=clamp(m.rel-1,0,100); tail=` ${who}이 주전을 흔드는 게 썩 내키지 않아 합니다. 관계 조금 악화.`; }
  return `${p.name}: ${POSK[pos]} 전환 훈련을 계획했습니다. ${posConvStatus(p,pos)}${tail}`; }
/* ETA는 실제로 훈련할 수 있는 주 수다. 부상·차출·비시즌 대기는 따로 알린다. */
function posConvStatus(p,pos=p.pconv?.pos){if(!pos)return '';const reasons=[];if(p.injOut>0)reasons.push(`부상 재활 ${p.injOut}일 남음(현재 예상 회복일 ${dmd(G.day+p.injOut)})`);if(milServing(p))reasons.push('군 복무');else if(isAway(p))reasons.push('대표팀·파견');if(p.hold)reasons.push('연봉 미계약');if(ovsAbroad(p))reasons.push('해외 연수');if(p.boy>G.day)reasons.push('훈련 불참');if(!['pre','season'].includes(period()))reasons.push('비시즌');
  const wk=posEtaW(p,pos,p.e1,p.team),eta=wk?`훈련 가능한 기간 기준 약 ${wk}주가 필요합니다`:'현재 훈련량으로는 숙련 90 도달이 어렵습니다';
  if(reasons.length)return `현재 ${reasons.join(' · ')} 때문에 구단 전환 훈련은 대기합니다. 부상·복무·차출로 뛸 수 없는 동안에는 2군 실전도 없습니다. 다시 훈련할 수 있을 때부터 ${eta}. 대기 기간은 예상 훈련 주 수에 포함하지 않았고, 회복·출전·시즌 일정에 따라 완료일은 달라집니다.`;
  return `${p.e1?'1군에 있는 동안은 훈련 위주이고, 2군에 내려가 출전하면 그 자리 실전에서도 배웁니다.':'2군 출전이 가능할 때 그 자리 실전에서도 배웁니다.'} 지금부터 ${eta}. 부상·차출·비시즌 대기 기간은 별도입니다.`;
}
function dvGrade(v){ return v>=70?'A':v>=60?'B':v>=50?'C':v>=40?'D':'E'; }
/* 자리 정착: 지난 시즌 1군 선발의 6할 이상을 다른 자리에서 뛰었고(50경기 이상) 그 자리 숙련이 75를 넘으면, 감독이 그 자리를 주 포지션으로 바꾼다.
   유격↔2루, 3루→1루, 코너 외야 거포→1루, 우익→중견처럼 성적을 내려고 옮긴 자리가 그대로 굳는다. 포수는 바뀌지 않는다 */
function posSettle(y){ const out=[]; for(const p of Object.values(G.players)){ if(p.isP||p.team==null||p.pos==='C'||p.pconv)continue; const u=p.use; if(!u||u.y!==y||!u.pos)continue;
    const tot=Object.values(u.pos).reduce((a,b)=>a+b,0); let k=null,n=0; for(const q in u.pos)if(q!=='DH'&&q!==p.pos&&u.pos[q]>n){ n=u.pos[q]; k=q; }
    if(!k||n<50||n<tot*.6||posExp(p,k)<75)continue; const old=p.pos; pexpEnsure(p)[old]=100; delete p.pexp[k]; p.pos=k; story(p,`${y} ${POSK[old]}에서 ${POSK[k]}로 자리를 옮겨 정착`); if(p.team===G.user&&!G.unemp)out.push(`${p.name}: ${POSK[old]} → ${POSK[k]} (지난 시즌 ${k==='1B'?'1루':POSK[k]} 선발 ${n}경기)`); }
  if(out.length){ const m=G.mgr[G.user]; mail('감독실',`주 포지션 정착 (${out.length}명)`,`${m&&!m.interim?m.name+' 감독':'코치진'}: 지난 시즌 주로 뛴 자리를 주 포지션으로 굳힙니다.\n\n${out.join('\n')}\n\n원래 자리도 그대로 맡을 수 있습니다.`,{kind:'감독'}); } }
/* 감독의 자리 돌리기: 캠프 시작(2월 1일)과 6월 1일에 감독이 이기는 라인업을 짜 보고, 다른 자리에 넣은 주전은 그 자리 전환 훈련을 시킨다.
   수비가 약한 유격수라도 방망이가 좋으면 3루·2루로, 거기서도 밀리면 1루·코너 외야로 옮겨 다니다 수비 부담이 적은 자리에 자리 잡는다.
   다른 사람이 없어 원래 자리를 지키는 선수는 그대로 둔다. 포수는 돌리지 않는다. 우리 구단은 감독이 제안하고 단장이 정한다 */
/* 한 단계 쉬운 자리: 유격→3루·2루, 2루→3루·1루, 3루→1루·코너 외야, 중견→코너 외야, 코너 외야→1루 */
const POS_STEP={SS:['3B','2B'],'2B':['3B','1B'],'3B':['1B','LF','RF'],CF:['LF','RF'],LF:['1B'],RF:['1B']};
function posValLearn(p,q){ const dl=p.r.def-posRaw(p.pos,q)*versF(p)*(1-.9*.85); return ovr(p)-(p.r.def-50)*.2+((POS_ADJ[q]||0)+(dl-DAVG[q])*DWR0[q])/RUN_PER_OVR; } /* 그 자리를 익혔다고(숙련 90) 칠 때의 가치 */
function posPlan(tid){ const ln=makeLineup(tid); const out=[];
  for(const k in ln){ const p=ln[k]; if(!p||p.pos==='C'||p.pos==='DH'||p.age>=33||p.pconv)continue; let to=null;
    if(k==='DH'){ /* 방망이로 주전인데 수비 자리가 없다: 한 단계 쉬운 자리 중 익히면 가장 나은 곳 */ const c=(POS_STEP[p.pos]||[]).filter(q=>versOf(p)>=POS_NEED[q]&&posExp(p,q)<90).sort((a,b)=>posValLearn(p,b)-posValLearn(p,a))[0]; if(c&&posValLearn(p,c)>posValAt(p,p.pos))to=c; }
    else if(k!=='C'&&k!==p.pos&&posExp(p,k)<90&&versOf(p)>=POS_NEED[k])to=k;
    if(to)out.push({p,k:to}); } return out; }
function posPlanAll(){ for(const t of G.teams){ const L=posPlan(t.id); if(t.id===ME()){ if(!L.length)continue; const m=G.mgr[G.user]; if(!m)continue; const who=m.interim?'감독대행':`${m.name} 감독`;
      mail(who,`자리 돌리기 제안 (${L.length}명)`,`${who}: 이기는 라인업을 짜 보니 이 선수들은 다른 자리에서 쓰는 편이 낫습니다. 그 자리 전환 훈련을 시키겠습니다.\n\n${L.map(x=>`${x.p.name}: ${POSK[x.p.pos]} → ${POSK[x.k]} (지금 숙련 ${Math.round(posExp(x.p,x.k))})`).join('\n')}\n\n단장님이 정하시면 시작합니다. 육성 탭에서도 정할 수 있습니다.`,{kind:'감독',acts:L.slice(0,3).map(x=>({l:`${x.p.name} ${POSK[x.k]} 훈련`,a:'posConv',v:`${x.p.id}:${x.k}`}))}); continue; }
    for(const x of L){ x.p.pconv={pos:x.k,d:G.day}; story(x.p,`${G.year} ${POSK[x.p.pos]}에서 ${POSK[x.k]}로 전환 훈련 시작`); } } }
/* ===== 자리 도전: 선수는 1군에서 뛰고 싶고, 감독은 성적을 내야 하고, 2군 감독은 키워야 하고, 단장은 성적과 성장을 함께 챙긴다 =====
 - 선수: 지금 자리에서 주전에 밀린 젊은 타자는 다른 자리에서 살길을 찾는다(매달 1일, 3~8월). 그 자리를 익히면 지금 그 자리 주전보다 나을 때만, 야망이 클수록 잘 나선다.
 - 2군 감독: 몸놀림(다재다능)과 나이로 될지 판단하고 몇 주 걸릴지 본다. 2군 감독·2군 타격코치의 육성력이 전환 속도를 바꾼다.
 - 1군 감독: 익히면 쓸지(성적) 말한다. 주전으로 쓸 만하면 반기고, 당장은 자리가 없다고도 한다.
 - 단장(우리 구단): 허락하면 전환 훈련(2군에서 경기도 그 자리로), 기다리라고 하면 선수 기분이 내려간다. AI 구단은 2군 감독이 된다고 하면 대개 허락한다 */
function posCoachF(tid){ const C=coachesWork(tid); const v=(effC(C.fm,tid,'dv')+effC(C.fb,tid,'dv'))/2; return clamp(.8+(v-50)/80,.75,1.3); } /* 2군 코치진 육성력 → 전환 속도 */
function posChallenge(p,ln){ if(!p||p.isP||p.foreign||p.pos==='C'||p.pconv||p.age>=32||!healthy(p))return null; if(Object.values(ln).includes(p))return null;
  let best=null; for(const q of POS_F){ if(q===p.pos||q==='C'||posExp(p,q)>=90||versOf(p)<POS_NEED[q])continue; const s=ln[q]; const v=posValLearn(p,q), sv=s?posValAt(s,q):-99; const g=v-sv; if(g>=1&&(!best||g>best.g))best={q,g,s}; }
  return best; }
/* 전환 예상 주: posGain처럼 숙련도가 높을수록 한 주 효과가 줄고, 2군에서는 코치진 육성력이 붙는다. 요청 단계와 승인 직후가 같은 식(검수 11-06) */
function posEtaW(p,q,e1,tid){ let e=posExp(p,q), wk=0; const g=(1.5+(e1?0:2))*posLearnRate(p)*(e1||tid==null?1:posCoachF(tid)); while(e<90&&wk<200){ e=Math.min(100,+(e+g*(1-e/120)).toFixed(1)); wk++; } return e<90?null:Math.max(1,wk); } /* 200주 안에 못 닿으면 null: '현재 훈련량으로는 도달 어려움'(검수 11-09o) */
function posReqWeeks(p,q,tid){ return posEtaW(p,q,false,tid); }
function posReqMonth(){ const m=dobj(G.day).m; if(m<3||m>8)return; let mine=0;
  for(const t of G.teams){ const ln=makeLineup(t.id);
    for(const p of domestic(t.id)){ if(p.posReq&&G.day-p.posReq.d<150)continue; const c=posChallenge(p,ln); if(!c)continue; const amb=(p.pers&&p.pers.amb)||10; if(R()>clamp(amb/20,.15,1)*.45)continue; { const cur=ln[p.pos]; if(!cur||cur===p||posValAt(cur,p.pos)<=posValAt(p,p.pos))continue; } /* cafe 11-28 리아네트: only when the regular at his own spot is really better (a player back from injury in the 2군 is not 'blocked' by a weaker stand-in). Checked after the draw so the main RNG order is unchanged */
      const wk=posReqWeeks(p,c.q,t.id); const ok2=p.age<=29&&versOf(p)>=POS_NEED[c.q]+5; /* 2군 감독: 될까 */
      const me=t.id===ME()&&!G.unemp; if(me&&mine>=2)continue; /* 우리 구단은 한 달에 두 명까지만 찾아온다 */
      p.posReq={q:c.q,d:G.day,open:true,wk,ok2};
      if(me){ mine++; const C=coachesOf(t.id), fm=C.fm, mg=G.mgr[t.id]; const s=c.s;
        const mOp=mg?(c.g>=3?`${mg.name} 감독: "${POSK[c.q]}를 익히면 ${s?s.name+' 대신 ':''}주전으로 쓰겠습니다."`:`${mg.name} 감독: "익히면 ${s?s.name+'와(과) ':''}경쟁은 해 볼 만합니다. 지금 당장 쓸 자리는 아닙니다."`):'';
        const fOp=`${fm?fm.name+' 2군 감독':'2군 코치진'}: ${ok2?`"해 볼 만합니다. 2군에서 그 자리로 뛰면 ${wk?`약 ${wk}주면 맡길 수 있습니다.`:'다만 현재 훈련량으로는 도달 어렵습니다.'}"`:`"몸놀림을 보면 쉽지 않습니다. ${wk?`해 보더라도 ${wk}주 넘게 걸리고`:'현재 훈련량으로는 도달 어려워'} 결과는 장담 못 합니다."`}`;
        mail(p.name,`자리 도전 요청: ${POSK[p.pos]} → ${POSK[c.q]}`,`"${POSK[p.pos]}에서는 ${(ln[p.pos]&&ln[p.pos].name)||'주전'}에게 밀려 1군에서 뛸 기회가 없습니다. ${POSK[c.q]}를 익혀서 기회를 잡고 싶습니다."\n\n${fOp}\n${mOp}\n\n허락하면 전환 훈련을 시작합니다(2군에 있으면 그 자리로 경기도 나갑니다). 기다리라고 하면 선수가 실망합니다.`,{imp:true,ref:p.id,face:p.id,kind:'선수',acts:[{l:'허락: 전환 훈련',a:'posReqOk',v:String(p.id)},{l:'지금 자리에서 기다려 달라',a:'posReqNo',v:String(p.id)}]}); continue; }
      if(ok2||R()<.3){ p.pconv={pos:c.q,d:G.day}; p.posReq.open=false; story(p,`${G.year} 1군 기회를 찾아 ${POSK[p.pos]}에서 ${POSK[c.q]} 전환 도전`); } else p.posReq.open=false; } } }
/* 단장의 답 */
function posReqAnswer(id,yes){ const p=G.players[id]; if(!p||p.team!==G.user||G.unemp)return '우리 선수가 아닙니다.'; const r=p.posReq; if(!r||!r.open)return `${p.name}: "이미 말씀 나눴습니다."`; r.open=false;
  if(yes){ const msg=posConv(p.id,r.q); if(p.pconv&&p.pconv.pos===r.q){ p.mor=clamp((p.mor??60)+5,0,100); story(p,`${G.year} 1군 기회를 찾아 ${POSK[p.pos]}에서 ${POSK[r.q]} 전환 도전`); return msg+` ${p.name}의 기분이 좋아졌습니다.`; } r.open=true; return msg; } /* 전환을 시작하지 못하면(군 복무 등) 요청을 열어 둔다(검수 11-07) */
  const amb=(p.pers&&p.pers.amb)||10; const d=Math.round(2+amb/4); p.mor=clamp((p.mor??60)-d,0,100); return `${p.name}: "알겠습니다. 기다려 보겠습니다." 기분 하락.`; }
function posYear(){ const y=G.year-1; try{ posSettle(y); }catch(e){} for(const p of Object.values(G.players)){ if(p.isP||!p.pexp)continue; const used=k=>(p.use&&p.use.y===y&&p.use.pos&&p.use.pos[k])||(p.fuse&&p.fuse.y===y&&p.fuse.pos&&p.fuse.pos[k]);
  for(const k in p.pexp){ const e=p.pexp[k]; if(e<50&&!used(k)&&!(p.pconv&&p.pconv.pos===k))p.pexp[k]=+(e*.9).toFixed(1); if(p.pexp[k]<3)delete p.pexp[k]; } } } /* 반쯤 익히다 만 자리(숙련 50 미만)는 그해 안 뛰었으면 감각이 떨어진다. 한 번 맡을 만해진 자리는 남는다 */
/* ===== 2군 경기: 누가 어느 자리로 뛰는지 =====
 2군 감독이 매주 라인업을 짠다. 전환 훈련 중인 선수를 그 자리에 먼저 넣고, 나머지는 자리별로 가장 나은 선수를 넣되 24세 이하에게 기회를 더 준다(조금씩 돌려 쓴다).
 선발 9명은 한 주 3경기, 나머지는 1경기 정도 나간다. 2군에서 그 자리로 뛴 경기도 숙련으로 쌓인다(1군 경기의 75%). */
const FGPOS=['C','SS','2B','CF','3B','RF','LF','1B','DH'];
/* Owner 12-05 (AI prospects reach their potential): the 2군 staff gives young players with growth room the reps (batters in the lineup, pitchers in the
   rotation and bullpen): up to +4 on top of the old +3 youth lean for batters. Winter growth counts playing time (04_growth playShare), and idle 20-23-year-old
   prospects stuck behind 2군 veterans lost growth. Same for every club (the 2군 manager is not the GM); no RNG; off while the world is built. */
function futYB(p){ if(WORLD_BUILD||!p||p.age>24||p.foreign)return 0; return Math.min(4,Math.max(0,(p.pot||0)-ovr(p))*.2); }
function futYBP(p){ return !p||WORLD_BUILD||p.age>24?0:2+futYB(p); } /* pitchers had no youth lean at all in the 2군 rotation/bullpen */
function futLineupE(tid,list,priority=futReqOn){ const used=new Set(), ln={};
  const realC=list.some(q=>q.pos==='C'&&!q.pconv);
  const tr={}; for(const p of list){ const c=p.pconv; if(c&&POS_F.includes(c.pos))(tr[c.pos]=tr[c.pos]||[]).push(p); } const wi=Math.floor(G.day/7);
  for(const q in tr){ const L=tr[q].sort((a,b)=>a.id-b.id); const p=L[wi%L.length], c=p.pconv; if(!ln[c.pos]){ /* 같은 자리 전환생이 여럿이면 주마다 돌아가며 그 자리에 선다(검수 11-09o) */ if(c.pos==='C'&&realC&&posExp(p,'C')<40&&(G.day+p.id)%3)continue; /* 포수는 숙련이 필요하다: 전문 포수가 있으면 전환 훈련생은 사흘에 한 번만 마스크를 쓴다 */ ln[c.pos]=p; used.add(p.id); } }
  if(tid===G.user||!WORLD_BUILD)for(const p of list.filter(q=>!q.isP&&priority(q)&&!used.has(q.id))){ /* owner 12-05: every club's standing 2군 requests (an AI club's core prospects, 36_relations aiCpPlan) start too, not only ours */ const k=[p.pos,...FGPOS].find(x=>!ln[x]&&(x==='DH'||x===p.pos||posExp(p,x)>=50)); if(k){ ln[k]=p; used.add(p.id); } } /* 단장의 2군 주전 기용 요청이 먼저(카페 11-11) */
  const nz=new Map(list.map(p=>[p.id,N(0,2.5)]));
  for(const k of FGPOS){ if(ln[k])continue; const free=list.filter(p=>!used.has(p.id)&&!(k==='C'&&realC&&p.pconv&&p.pconv.pos==='C'&&posExp(p,'C')<40)); /* 쉬는 순번의 포수 전환생은 빈자리 채우기에서도 포수로 고르지 않는다(검수 11-09zi) */ if(!free.length)continue;
    const sc=p=>(k==='DH'?offV(p):posScore(p,k))+(p.age<=24?3:0)+futYB(p)+fmAskB(tid,p,'B')-(k!=='DH'&&k!==p.pos&&posExp(p,k)<50?6:0)-(k==='C'&&p.pos!=='C'&&posExp(p,'C')<40?30:0)+nz.get(p.id); /* 포수 경험이 거의 없는 선수는 전문 포수를 제치지 못한다 */
    // Stable highest score, evaluating each position just once per player.
    let c=free[0], high=sc(c);
    for(let i=1;i<free.length;i++){
      const score=sc(free[i]);
      if(score>high){ high=score; c=free[i]; }
    }
    ln[k]=c; used.add(c.id); }
  return ln; }
function futUse(p,pos,g,opts={}){ const y=G.year; if(!p.fuse||p.fuse.y!==y)p.fuse={y,g:0,pos:{}}; p.fuse.g+=g; if(pos){p.fuse.pos[pos]=(p.fuse.pos[pos]||0)+g;const mil=opts.mil??(milServing(p)&&milPeriod(p).unit==='상무');if(mil){const M=p.fuse.milPos=p.fuse.milPos||{};M[pos]=(M[pos]||0)+g;}} }
function futText(p){ const u=p.fuse&&p.fuse.y===G.year?p.fuse:null; if(!u||!u.g)return ''; const L=Object.entries(u.pos).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`${POSK[k]||k} ${n}`); return `2군 ${u.g}경기${L.length?' · '+L.join(' · '):''}`; }
/* 해마다 1월 1일(겨울 성장 뒤) 능력치를 남겨 둔다: 선수 화면에서 지난 시즌과 비교 */
/* 우리 선수 능력치 기록(FM '최근 능력치 변화'·능력치 기록 그래프처럼, 사용자 11-08): 매달 1일과 창단·이직 때 남긴다. 최근 14개만 */
function rmSnap(force){ for(const p of playersOf(G.user)){ if(p.prospect)continue; const L=p.rm=p.rm||[]; const last=L[L.length-1]; if(last&&last.d===G.day)continue; if(!force&&last&&G.day-last.d<20)continue; L.push({d:G.day,r:Object.assign({},p.r)}); if(L.length>14)L.shift(); } }
/* 비교 기준 능력치: m='1m'(약 한 달 전), 'sea'(올해 첫 기록), '1y'(1년 전). 기록이 모자라면 가장 오래된 것 */
function rmBase(p,m){ const L=p.rm||[]; if(!L.length)return null; const tgt=m==='1y'?G.day-365:m==='sea'?dnum(G.year,1,1):G.day-28; let b=null; for(const x of L){ if(x.d<=tgt)b=x; } if(!b&&m!=='1m')b=L[0]; if(!b)b=L[0].d<G.day?L[0]:null; return b; }
function rmDelta(p,m){ const b=rmBase(p,m); if(!b)return null; const d={}; for(const k of Object.keys(p.r))if(b.r[k]!=null)d[k]=p.r[k]-b.r[k]; return {d,from:b.d,r:b.r}; }
/* 종합 능력 변화(100점 척도): 표의 '변화' 열과 현재 칸 화살표 */
function ovrDelta(p,m){ const b=rmBase(p,m||'1m'); if(!b)return null; return dv(ovr(p))-dv(ovr({isP:p.isP,r:b.r})); }
function rhSnap(){ const y=G.year; for(const p of Object.values(G.players)){ if(p.team==null||p.prospect)continue; p.rh=p.rh||{}; p.rh[y]=Object.assign({},p.r); for(const k of Object.keys(p.rh))if(+k<y-2)delete p.rh[k]; } }
