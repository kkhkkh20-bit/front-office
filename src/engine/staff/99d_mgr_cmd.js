/* ===== 단장 지시: 기용 원칙을 감독과 합의한다 =====
   유망주 기회 합의(G.pact)를 일반 선수까지 넓힌 것. 단장이 "이 선수를 더 쓰라"고 지시하면
   감독은 성향·관계·자리 격차를 보고 전면 수용·부분 수용·거절로 답한다.
   수용한 만큼만 기용 가산(cmdB)이 붙고, 그 가산은 polBonus를 거쳐 라인업·엔트리·불펜 선택에 반영된다.
   난수는 지시하는 순간 한 번만 쓰고(합의 제안과 같은 방식), 경기 시뮬레이션 난수에는 손대지 않는다. */
const CMD_LV={full:{l:'수용',b:4},part:{l:'부분 수용',b:1.6},no:{l:'거절',b:0}};
/* 지시 대상: 1군 주전이 아닌 선수 가운데 나이가 아직 남은 야수·투수. 자리 격차(gap)가 작을수록 잘 받아들인다 */
function cmdState(){ const M=G.mgr&&G.mgr[G.user];
  if(!G.cmd||G.cmd.y!==G.year||G.cmd.tid!==G.user||G.cmd.mid!==(M&&M.id))G.cmd={y:G.year,tid:G.user,mid:M&&M.id,t:[],log:[]};
  return G.cmd; }
function cmdGap(p,d){ const k=pSlot(p); const st=k==='SP'?(d.sp||[])[4]:k==='RP'?(d.pen||[])[3]:(d.ln||{})[k]; return st&&st.id!==p.id?Math.max(0,ovr(st)-ovr(p)):0; }
function cmdCand(){ if(G.unemp)return []; const M=G.mgr&&G.mgr[G.user]; if(!M||M.interim)return [];
  const d=depth(G.user); const reg=new Set([...Object.values(d.ln||{}).filter(Boolean),...(d.sp||[]),...(d.pen||[]).slice(0,4)].map(p=>p.id));
  const S=cmdState();
  return playersOf(G.user).filter(p=>p&&!p.prospect&&!reg.has(p.id)&&healthy(p)&&p.age<=32&&!S.t.some(x=>x.id===p.id))
    .map(p=>({p,gap:cmdGap(p,d)})).sort((a,b)=>a.gap-b.gap||(scoutReport(b.p).cur||0)-(scoutReport(a.p).cur||0)).slice(0,10).map(x=>x.p); }
function cmdIssue(id){ if(G.unemp)return '구단을 맡고 있지 않습니다.'; const M=G.mgr&&G.mgr[G.user]; const p=G.players[id];
  if(!M||M.interim)return '감독이 없어 지시할 수 없습니다.'; if(!p||p.team!==G.user)return '우리 구단 선수가 아닙니다.';
  const S=cmdState(); if(S.t.some(x=>x.id===id))return `${p.name}은(는) 이미 지시한 선수입니다.`;
  if(S.t.length>=3)return '지시는 3건까지입니다. 하나를 거두고 다시 지시하세요.';
  const d=depth(G.user), gap=cmdGap(p,d);
  /* 수용 확률: 관계·기강(disc)이 좋을수록, 자존심(ego)이 강할수록 낮다. 자리 격차가 크면 확률이 더 떨어진다 */
  /* 친해져야 받아 준다: 즉시 관계(rel) 40% + 누적 친밀도(bond) 60%가 수용 확률을 정한다.
     친밀도 20 이하면 사실상 거절, 80 이상이면 대체로 받아 준다. 자존심이 강하면 더 낮고 자리 격차가 크면 더 낮다 */
  const aff=(M.rel*.4+(typeof bondNow==='function'?bondNow(M):M.rel)*.6);
  const ch=clamp(.02+Math.max(0,aff-20)/80*.9-(M.ego-50)/220-Math.max(0,gap)*.03+(M.disc-50)/300+(typeof mplOn==='function'&&mplOn('youth')?.1:0),.02,.95);
  const r=R(), lv=r<ch?'full':r<ch+.28?'part':'no', why=
    lv==='full'?`"${p.name}에게 기회를 더 주겠습니다. 준비된 선수는 써야 합니다."`:
    lv==='part'?`"${p.name}은 승부가 기운 경기와 대수비·대타 위주로 쓰겠습니다. 지금 주전과 차이가 있습니다."`:
    (M.rel<30?`"단장님, 요즘 우리가 이야기를 많이 못 했습니다. 이런 이야기는 서로 믿음이 있어야 하는데, 지금은 ${p.name}보다 앞선 선수가 있습니다."`:`"지금은 ${p.name}보다 앞선 선수가 있습니다. 성적이 바뀌면 다시 보겠습니다."`);
  const h=seasonTotalT(p,G.year,'1군',G.user);
  S.t.push({id,lv,b:CMD_LV[lv].b,why,day:G.day,s0:{pa:h?h.pa:0,outs:h?h.outs:0}});
  /* 받아 주면 신뢰가 조금 쌓이고, 거절당하면 서운함이 남는다. 밀어붙이는 데도 값이 있다 */
  M.rel=clamp(M.rel+(lv==='no'?-2:1),0,100);
  if(typeof bondAdd==='function')bondAdd(M,lv==='full'?2:lv==='part'?1:0,lv==='no'?'기용 지시 거절':'기용 지시 수용');
  if(typeof interfAdd==='function')interfAdd(M,lv==='no'?12:8,`${p.name} 기용 지시`); /* 요구 자체가 권한 경계를 넘는 일: 거절당하면 더 크게 남는다 */
  return `${p.name}: ${CMD_LV[lv].l} · ${why}`; }
function cmdDrop(id){ const S=G.cmd; if(!S||!S.t)return ''; const i=S.t.findIndex(x=>String(x.id)===String(id)); if(i<0)return '지시가 없습니다.';
  const nm=(G.players[id]||{}).name||'선수'; S.t.splice(i,1); return `${nm} 지시를 거뒀습니다.`; }
/* 기용 가산: polBonus에 더해져 라인업·엔트리·불펜 선택에 반영된다 */
function cmdB(tid,p){ if(!p||tid!==G.user)return 0; const S=G.cmd; if(!S||S.y!==G.year)return 0;
  const M=G.mgr&&G.mgr[G.user]; if(!M||S.mid!==M.id)return 0; /* 감독이 바뀌면 지시는 끝난다 */
  let b=0; for(const x of S.t)if(String(x.id)===String(p.id))b+=x.b||0; return b; }
/* 지시 뒤 성적: 화면에서 "지시한 뒤 1군 기록"을 보여 주기 위한 값 */
function cmdDelta(x){ const p=G.players[x.id]; if(!p||!x.s0)return null; const h=seasonTotalT(p,G.year,'1군',G.user);
  const pa=Math.max(0,(h?h.pa:0)-x.s0.pa), outs=Math.max(0,(h?h.outs:0)-x.s0.outs);
  return {pa,outs,ok:p.isP?outs>=27:pa>=40}; }
/* 지시 유효성: 시즌이 끝나거나 감독이 바뀌면 새 지시로 본다 */
function cmdActive(){ const S=G.cmd; if(!S||G.unemp)return []; const M=G.mgr&&G.mgr[G.user];
  return S.y===G.year&&M&&S.mid===M.id?S.t.filter(x=>{ const p=G.players[x.id]; return p&&p.team===G.user; }):[]; }

/* ===== 감독 친밀도: 천천히 쌓이고, 안 만나면 줄고, 밀어붙이면 상한다 =====
   rel(단장 관계)은 대화 한 번에 오르내리는 즉시 값이고, bond는 한 달에 6까지만 오르는 누적 값이다.
   지시·부탁의 수용 여부는 둘을 섞은 친밀도로 정한다(관계 40% + 누적 친밀도 60%). */
const BOND_ST=[[80,'한몸','무엇을 부탁해도 먼저 움직입니다'],[62,'호흡','말하지 않아도 뜻이 통합니다'],[44,'신뢰','부탁을 대체로 받아들입니다'],[26,'업무적','업무 이야기만 오갑니다'],[0,'낯섦','아직 서로를 모릅니다']];
function bondOf(m){ if(!m)return 0; if(m.bond==null)m.bond=clamp(Math.round((m.rel??60)*.45),0,100); return m.bond; }
function bondStage(m){ const b=bondOf(m); const t=BOND_ST.find(x=>b>=x[0])||BOND_ST[BOND_ST.length-1]; return {b,n:t[1],d:t[2]}; }
/* 한 달 상한: 같은 달에 아무리 자주 만나도 6까지만 오른다. 하루 상한 2 */
function bondAdd(m,n,why){ if(!m||!n)return 0; const B=m.bondLog=Object.assign({mk:null,g:0,d:null,g2:0},m.bondLog||{});
  const md=typeof dobj==='function'?dobj(G.day):{y:0,m:0}, mk=md.y*12+md.m; /* 한 달 상한은 달이 바뀔 때만 초기화한다(날마다 초기화하면 상한이 사라진다) */
  if(B.mk!==mk){ B.mk=mk; B.g=0; }
  let add=Math.max(0,Math.round(n)); if(B.d!==G.day){ B.d=G.day; B.g2=0; }
  add=Math.min(add,Math.max(0,6-B.g),Math.max(0,2-B.g2));
  if(!add)return 0; m.bond=clamp(bondOf(m)+add,0,100); B.g+=add; B.g2+=add; (m.bondSay=m.bondSay||[]).unshift({d:G.day,n:add,why:why||''}); if(m.bondSay.length>12)m.bondSay.length=12;
  return add; }

/* 한 달(30일) 넘게 만나지 않으면 조금씩 잊힌다: 마지막 접촉 뒤 30일마다 -3(최근 계산만, 누적 저장은 하지 않는다) */
function bondSeen(m){ if(!m||!m.bondSay||!m.bondSay.length)return 0; return Math.max(0,Math.floor((G.day-m.bondSay[0].d)/30)); }
function bondNow(m){ return clamp(bondOf(m)-bondSeen(m)*3,0,100); }
function bondTxt(m){ const s=bondStage(m), lost=bondSeen(m); return `${s.n}(${Math.round(bondNow(m))})${lost?` · ${lost*30}일 넘게 못 봐 ${lost*3} 줄었습니다`:''}`; }
/* 친밀도가 문턱에 못 미치면 큰 부탁은 아예 꺼내지 못한다 */
function bondGate(m,need){ return bondNow(m)>=need; }

/* ===== 주간 보고: 감독은 자기 판단을 골라 보고하고, 단장은 모르는 것을 캐묻는다 =====
   보고의 정확도는 친밀도·기강·관계로 정해진다. 낮으면 근거가 흐려지고, 중요한 한 줄이 빠진다.
   "왜?"를 물으면 근거가 드러나지만, 반복하면 감독이 보고를 줄인다(자율성 하락). */
function mgrReport() { const M=G.mgr&&G.mgr[G.user]; return M&&M.rpt&&M.rpt.v===1?M.rpt:null; }
function mgrReportDays(){ const R=mgrReport(); return R?Math.max(0,7-(G.day-R.d)):0; }
/* 지난 경기에서 감독이 설명할 판단 한 건: 우리 구단이 나온 가장 최근 경기 기록의 교체·작전 */
function mgrLastCall(){ const L=(G.games||[]).filter(g=>g&&(g.home===G.user||g.away===G.user)); const g=L[L.length-1]; if(!g||!g.ev)return null;
  const mine=g.home===G.user?'h':g.away===G.user?'a':null, B=(g.box||{})[mine]||{}; const has=nm=>[...(B.pit||[]),...(B.bat||[])].some(x=>x.n&&nm.includes(x.n));
  for(const e of g.ev){ if(!e||typeof e.t!=='string'||!/투수 교체|대타:|수비 강화|주전 휴식 교체|총력전|강판|필승조 투입/.test(e.t))continue; if(!has(e.t))continue;
    const inn=e.h==null?null:Math.floor(e.h/2)+1, half=e.h==null?'':e.h%2?'말':'초'; return {t:e.t,inn,half}; }
  return null; }
function mgrReportWeek() { if(G.unemp)return '구단을 맡고 있지 않습니다.'; const M=G.mgr&&G.mgr[G.user]; if(!M||M.interim)return '감독이 없어 보고를 받을 수 없습니다.';
  if(mgrReportDays()>0)return `이번 주 보고는 이미 받았습니다. 다음 보고는 ${mgrReportDays()}일 뒤입니다.`;
  const acc=Math.round(clamp(55+(bondNow(M)-50)*.5+(M.disc-50)*.3+(M.rel-60)*.2,38,92));
  const items=[];
  const call=mgrLastCall();
  items.push(call?{k:'판단',t:`${call.inn?`${call.inn}회${call.half} `:''}${call.t}`,
      real: M.pen>=62?'불펜을 아끼려면 그 타이밍이었습니다.':M.small>=62?'점수를 짜내려는 작전이었습니다.':'선수 상태를 보고 바꿨습니다.'}
    :{k:'판단',t:'지난 경기에서 크게 손댈 장면은 없었습니다.',real:'기록상 교체·작전이 없었습니다.'});
  const P=playersOf(G.user), tired=P.filter(p=>(p.fat||0)>=60).length, low=P.filter(p=>(p.mor??60)<48).length, inj=P.filter(p=>p.injOut>0).length;
  items.push({k:'상태',t:acc>=60?`체력이 떨어진 선수 ${tired}명, 기분이 가라앉은 선수 ${low}명, 부상 ${inj}명입니다.`:'선수단은 대체로 괜찮습니다.',real:`체력 ${tired}명 · 불만 ${low}명 · 부상 ${inj}명`});
  const need=acc>=55?(()=>{try{ const r=slotRanks(G.user), w=Object.entries(r).filter(([k])=>k!=='SP'&&k!=='RP').sort((a,b)=>b[1].rank-a[1].rank)[0]; return w?`${SLOTK[w[0]]||w[0]} 자리가 리그 ${w[1].rank}위입니다. 보강이나 기용 변화가 필요합니다.`:'지금은 큰 요청이 없습니다.'; }catch(e){ return '보강 요청은 다음 주에 정리하겠습니다.'; }})():'요청은 다음 주에 정리하겠습니다.';
  items.push({k:'요청',t:need,real:need});
  M.rpt={v:1,d:G.day,acc,asked:0,items}; save();
  return `주간 보고를 받았습니다(정확도 ${acc}%). ${items.map(x=>`${x.k}: ${x.t}`).join(' / ')}`; }
/* "왜?" 한 번: 근거를 드러낸다. 두 번까지, 세 번째는 감독이 보고를 줄인다 */
function mgrAskWhy(i){ const M=G.mgr&&G.mgr[G.user], R=mgrReport(); if(!M||!R)return '받은 보고가 없습니다.';
  const it=R.items[i]; if(!it)return '그 항목이 없습니다.';
  if(R.asked>=2){ M.rel=clamp(M.rel-1,0,100); R.asked++; return `${M.name} 감독: "오늘은 여기까지 하시죠. 다음 보고는 핵심만 간추려 올리겠습니다."`; }
  R.asked++; const add=Math.round(6+ (M.disc-50)/20); R.acc=clamp(R.acc+add,0,99);
  if(it.k==='판단')M.rel=clamp(M.rel+1,0,100); /* 근거를 인정해 주면 조금 풀린다 */
  save(); return `${M.name} 감독: "${it.real}" (정확도 ${R.acc}%)`; }

/* ===== 권한 침범: 기용·엔트리에 손대는 데는 값이 붙는다 ===== */
const INTF_ST=[[85,'파국','구단주가 직접 나섭니다'],[65,'경질 요구','감독이 공개적으로 선을 긋습니다'],[40,'공개 발언','기자 앞에서 불편함을 말합니다'],[18,'이견','속으로 삭입니다'],[0,'정상','현장을 존중합니다']];
function interfOf(m){ if(!m)return 0; if(m.interf==null)m.interf=0; return m.interf; }
function interfStage(m){ const v=interfOf(m); const t=INTF_ST.find(x=>v>=x[0])||INTF_ST[INTF_ST.length-1]; return {v,n:t[1],d:t[2]}; }
function interfAdd(m,n,why){ if(!m||!n)return ''; const before=interfStage(m).n;
  m.interf=clamp(interfOf(m)+n,0,100); const after=interfStage(m);
  if(before!==after.n&&after.v>=18){ try{
    const subj=after.n==='이견'?'감독이 불편을 비쳤습니다':after.n==='공개 발언'?'감독이 기자 앞에서 말했습니다':after.n==='경질 요구'?'감독이 경질을 요구했습니다':'구단주가 개입했습니다';
    const body=(m.name||'감독')+' 감독과의 사이에서 권한 문제가 커졌습니다.\n'+(why?'사유: '+why+'\n':'')+'지금 상태: '+after.n+' — '+after.d+'.\n기용·엔트리는 감독 고유 권한입니다. 지시를 거두거나, 면담으로 합의 범위를 다시 정하는 것이 좋습니다.';
    mail('감독실',subj,body,{kind:'감독'});
  }catch(e){} }
  try{ (m.interfSay=m.interfSay||[]).unshift({d:G.day,n:n,why:why||'',st:after.n}); if(m.interfSay.length>12)m.interfSay.length=12; }catch(e){}
  return after.n; }
/* 감독 탭 '최근 기록': 친밀도·권한·약속이 한 줄씩 섞여 시간순으로 보인다 */
function mgrTimeline(m){ if(!m)return []; const L=[];
  for(const x of (m.bondSay||[]))L.push({d:x.d,k:'친밀도',t:`+${x.n} ${x.why||''}`});
  for(const x of (m.interfSay||[]))L.push({d:x.d,k:'권한',t:`+${x.n} ${x.why||''} · ${x.st||''}`});
  try{ for(const x of cmdActive()){ const p=G.players[x.id]||{}; L.push({d:x.day||0,k:'약속',t:`${p.name||''} 기용 ${x.lv==='full'?'수용':x.lv==='part'?'부분 수용':'거절'}`}); } }catch(e){}
  try{ const P=G.pact; if(P&&P.y===G.year&&P.mid===m.id)for(const x of (P.t||[])){ const p=G.players[x.id]||{}; L.push({d:P.day||0,k:'합의',t:`${p.name||''} 유망주 기회 ${x.lv==='full'?'합의':x.lv==='part'?'부분 합의':'거절'}`}); } }catch(e){}
  return L.sort((a,b)=>b.d-a.d).slice(0,6); }
/* 시간이 지나면 서운함도 줄어든다(한 달에 6) */
function interfCool(){ const M=G.mgr&&G.mgr[G.user]; if(!M||!M.interf)return 0; const last=M.interfD??G.day; const d=Math.floor((G.day-last)/30); if(!d)return 0;
  M.interf=clamp(M.interf-d*6,0,100); M.interfD=G.day; return d*6; }
