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
