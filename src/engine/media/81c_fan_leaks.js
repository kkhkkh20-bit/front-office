/* ===== 팬 게시판 '썰' 글: 공식 발표 전에 도는 카더라 (cafe 12-05k) =====
 Every FL_BLK days the fan board may get one insider rumour about our club or the league. A rumour is either drawn from real hidden state
 (an AI club asking for our player, an AI club shopping a player, FA interest from us or from an AI club, friction between our manager and
 the front office, an injury longer than it looks, contract talks) or made up. Never shows hidden numbers (potential, ratings, amounts).
  - leak rate: bigger market and a better scouting staff (best scout skill) -> more rumours reach the fans
  - accuracy: the same two raise the chance that a rumour is drawn from real state; the rest are made-up subjects
 Each rumour is checked later against what really happened inside its window (dated team moves p.tLog, signings, manager change, the same
 injury episode, re-signing) and the thread shows whether it came true. The save keeps only what the thread shows plus public facts needed to
 settle it (subject, team at the time, contract length/salary, injury episode id): never whether it was drawn from real state (Codex 12-06 #1).
 Stored in G.fanLeak: unsettled rumours stay until settled, settled ones are kept to FL_KEEP; empty blocks are only a counter (#3).
 Settled daily by fanLeakDaily (engine, no RNG) so window checks use the day things happened (#2). Made only when the fan board is read (UI),
 never during world build.
 Randomness: withRng(rngHash(...)) for the decisions, fRng hashes for wording. No main R() stream. */
const FL_BLK=6, FL_KEEP=8;
const flBlock=d=>Math.floor(d/FL_BLK);
/* insider network 0..1: best scout skill (1..5) and market size */
function flNet(){ let sk=0; try{ for(const s of G.scouts||[])sk=Math.max(sk,effSkill(s)); }catch(e){} const mk=(team(G.user)||{}).market||1;
  return {sq:clamp((sk-1)/4,0,1),mk:clamp((mk-.85)/.4,0,1)}; }
function flRate(N){ return clamp(.3+.25*N.sq+.3*N.mk,.2,.8); }
function flAcc(N){ return clamp(.45+.25*N.sq+.15*N.mk,.35,.85); }
const flMine=()=>Object.values(G.players).filter(p=>p.team===G.user&&!p.prospect&&!p.retired);
const flVal=p=>{ try{ return ovr(p); }catch(e){ return 50; } };
/* rumours drawn from real hidden state right now */
function flTrue(){ const me=G.user, L=[], P=G.players;
  for(const o of G.offers||[]){ if(!o||o.from==null||o.from===me||!team(o.from))continue; for(const id of [...(o.give||[]),...(o.get||[])]){ const p=P[id]; if(p&&p.team===me)L.push({k:'trdIn',pid:p.id,tid:o.from,w:3}); } }
  for(const p of Object.values(P))if(p.aiListed&&p.team!=null&&p.team!==me&&!p.prospect&&flVal(p)>=55)L.push({k:'trdBlk',pid:p.id,tid:p.team,w:1});
  const F=G.fa; if(F&&F.open&&!F.closed){ for(const id in F.offers||{}){ const p=P[id]; if(p&&p.team==null)L.push({k:'faUs',pid:p.id,tid:me,w:3}); }
    for(const tid in F.tgt||{}){ const p=P[F.tgt[tid]]; if(p&&p.team==null&&+tid!==me)L.push({k:'faAi',pid:p.id,tid:+tid,w:2}); }
    for(const id in F.neg||{}){ const p=P[id], n=F.neg[id]; if(p&&n&&!n.closed&&(n.rounds||0)>0&&(p.team===me||p.team==null&&p.faFrom===me))L.push({k:'ext',pid:p.id,tid:me,w:2}); } } /* a live negotiation with our own player only (Codex #4) */
  const m=G.mgr&&G.mgr[me]; if(m&&!m.interim&&Number.isFinite(m.rel)&&m.rel<40)L.push({k:'mgr',mid:m.id,tid:me,w:2});
  for(const p of flMine())if(p.injOut>=21&&flVal(p)>=50)L.push({k:'inj',pid:p.id,tid:me,w:1});
  return L; }
/* a made-up rumour: a real name, an invented story */
function flFake(){ const me=G.user, mine=flMine().filter(p=>flVal(p)>=55), ai=G.teams.filter(t=>t.id!==me), R1=()=>R(), pk=a=>a[Math.floor(R1()*a.length)];
  const k=pk(['trdIn','trdIn','trdBlk','mgr','inj','ext',...(G.fa&&G.fa.open&&!G.fa.closed?['faUs','faAi']:[])]);
  if(k==='trdIn'&&mine.length&&ai.length)return {k,pid:pk(mine).id,tid:pk(ai).id};
  if(k==='trdBlk'){ const L=Object.values(G.players).filter(p=>p.team!=null&&p.team!==me&&!p.prospect&&flVal(p)>=60); if(L.length){ const p=pk(L); return {k,pid:p.id,tid:p.team}; } }
  if((k==='faUs'||k==='faAi')&&G.fa){ const L=(G.fa.pool||[]).map(id=>G.players[id]).filter(p=>p&&p.team==null&&flVal(p)>=55); if(L.length){ const p=pk(L); return {k,pid:p.id,tid:k==='faUs'?me:pk(ai).id}; } }
  if(k==='mgr'){ const m=G.mgr&&G.mgr[me]; if(m&&!m.interim)return {k,mid:m.id,tid:me}; }
  if(k==='inj'){ const L=flMine().filter(p=>flVal(p)>=50&&p.injOut>0&&p.injOut<21); if(L.length)return {k,pid:pk(L).id,tid:me}; }
  if(k==='ext'){ const L=mine.filter(p=>{ try{ return ctrlYears(p)<=1; }catch(e){ return false; } }); if(L.length)return {k,pid:pk(L).id,tid:me}; }
  return null; }
/* how long until we can tell whether it came true */
const FL_H={trdIn:40,trdBlk:50,faUs:40,faAi:40,ext:60,mgr:90,inj:14};
/* dbg (tests only): receives {real} — never stored */
function flMake(b,dbg){ const me=G.user; return withRng(rngHash('fanLeak',G.year,b,me),()=>{ const N=flNet(); if(R()>=flRate(N))return {b,k:null};
    const T=flTrue(); let x=null, real=false;
    if(T.length&&R()<flAcc(N)){ const W=T.reduce((s,y)=>s+y.w,0); let v=R()*W; for(const y of T){ if((v-=y.w)<=0){ x=y; break; } } x=x||T[0]; real=true; }
    else x=flFake();
    if(dbg)dbg.real=real; if(!x)return {b,k:null}; const o={b,d:G.day,k:x.k,tid:x.tid};
    if(x.pid!=null){ const p=G.players[x.pid]; o.pid=x.pid; o.t0=p?p.team:null; o.nm=p?p.name:''; if(p&&x.k==='ext')o.c0=[p.yrs||1,p.sal||0]; if(p&&x.k==='inj')o.i0=p.injId||null; }
    if(x.mid!=null)o.mid=x.mid; return o; }); }
/* came true? 'hit' / 'miss' / null (not yet). Only what happened between the post day and its deadline counts (Codex #2). */
const flDue=x=>x.d+(FL_H[x.k]||40);
function flMoves(x){ const p=G.players[x.pid]; return p?(p.tLog||[]).filter(m=>m.d>=x.d&&m.d<=flDue(x)):[]; }
function flCheck(x){ if(!x||!x.k||x.res)return x&&x.res||null; const me=G.user, p=x.pid!=null?G.players[x.pid]:null, late=G.day>flDue(x);
  if(x.k==='trdIn'||x.k==='faUs'||x.k==='faAi'){ const M=flMoves(x); if(M.some(m=>m.t===x.tid))return 'hit'; if(x.k!=='trdIn'&&M.some(m=>m.t!=null&&m.t!==x.tid))return 'miss'; return late||!p?'miss':null; }
  if(x.k==='trdBlk'){ if(flMoves(x).some(m=>m.f===x.t0&&m.t!=null&&m.t!==x.t0))return 'hit'; return late||!p?'miss':null; }
  if(late)return 'miss'; /* the kinds below have no dated log: fanLeakDaily looks every day inside the window */
  if(x.k==='ext'){ if(!p)return 'miss'; if(flMoves(x).some(m=>m.t!=null&&m.t!==me))return 'miss'; const c=x.c0||[1,0]; if(p.team===me&&(p.yrs||1)>c[0])return 'hit'; return null; }
  if(x.k==='mgr'){ const m=G.mgr&&G.mgr[me]; return !m||m.id!==x.mid?'hit':null; }
  if(x.k==='inj'){ if(!p)return 'miss'; if(x.i0==null||p.injId!==x.i0||!(p.injOut>0))return 'miss'; return G.day>=flDue(x)?'hit':null; }
  return null; }
/* engine daily: settle open rumours on the day (no RNG, nothing new is made) */
function fanLeakDaily(){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return; const S=G.fanLeak; if(!S||S.v!==1)return; flSettle(S); }
function flSettle(S){ for(const x of S.L){ if(!x.k||x.res)continue; const r=flCheck(x); if(r){ x.res=r; x.rd=Math.min(G.day,flDue(x)); } }
  S.L=S.L.filter(x=>x&&x.k); const open=S.L.filter(x=>!x.res).slice(0,16), done=S.L.filter(x=>x.res).slice(0,Math.max(0,FL_KEEP-open.length)); S.L=S.L.filter(x=>open.includes(x)||done.includes(x)); }
/* Settle on copies when reading the board. flSettle changes both the list and individual rumours. */
function fanLeaks(record=true){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return []; if(G.user==null||G.unemp||!G.cal)return [];
  const S=G.fanLeak?.v===1?{...G.fanLeak,L:G.fanLeak.L.map(x=>({...x}))}:{v:1,L:[]}, b=flBlock(G.day);
  if(S.b!==b&&!S.L.some(x=>x.b===b)){ S.b=b; let x=null; try{ x=flMake(b); }catch(e){ console.error(e); } if(x&&x.k)S.L.unshift(x); }
  flSettle(S); if(record)G.fanLeak=S;
  return S.L.map(flThread).filter(Boolean); }
const FL_T={
  trdIn:['구단 관계자 말로는 {O}랑 {p} 트레이드 얘기 오간다던데','{O}에서 {p} 달라고 했다는 썰 있음','{p} 트레이드 카드로 거론된다는 얘기 들음','지인 피셜) {O}가 {p} 꽤 탐낸다더라'],
  trdBlk:['{O}가 {p} 트레이드 시장에 내놨다는 썰','{O} 쪽에서 {p} 정리하려 한다던데','{p} 곧 {O} 떠난다는 얘기 돈다','{O} 프런트가 {p} 카드 맞추는 중이라는 썰'],
  faUs:['FA {p} 우리 쪽에서 관심 있다는 썰','{p} 영입전에 우리도 뛰어들었다던데','구단 관계자 말로는 {p} 측이랑 연락했다더라','FA {p} 우리 팀 유니폼 입는다는 썰 돌던데'],
  faAi:['FA {p} {O}가 찍었다는 얘기 있음','{p} 행선지 {O}라는 썰','{O}가 {p} 잡으려고 돈 푼다더라','{p} 이미 {O}랑 얘기 끝났다는 카더라'],
  ext:['{p} 구단이랑 다년계약 얘기 오간다더라','{p} 재계약 협상 시작했다는 썰','{p} 잡는다는 쪽으로 분위기 기운다던데','{p} 측이랑 계약 조건 맞추는 중이라는 얘기'],
  mgr:['감독이랑 프런트 사이 삐걱댄다는 얘기 돈다','{M} 감독 요즘 프런트랑 말이 안 통한다던데','덕아웃이랑 사무실 분위기 안 좋다는 썰','{M} 감독 거취 얘기 슬슬 나온다는 카더라'],
  inj:['{p} 부상 생각보다 길다는 썰','{p} 복귀 일정 밀린다던데','{p} 몸 상태 발표보다 안 좋다는 얘기 있음','트레이닝 파트 쪽 얘기로는 {p} 시간 좀 걸린다더라']};
const FL_B={trdIn:'아직 공식 발표는 없음. 지인이 구단 쪽 사람인데 {p} 얘기가 나왔다고 함. 믿거나 말거나.',trdBlk:'{O} 쪽 사정 아는 사람한테 들은 얘기. 카더라니까 걸러 들어라.',faUs:'협상 중이라는 얘기만 들었다. 금액 같은 건 모름.',faAi:'다른 팀 커뮤에서 퍼온 썰. 확실한 건 없음.',ext:'구단 근처에서 들은 얘기. 조건은 모름.',mgr:'선수단 쪽 지인 썰. 과장일 수도 있음.',inj:'병원 쪽에서 들었다는 사람 얘기. 공식 발표 기다려 보자.'};
const FL_C={
  bel:['이거 진짜면 대박인데','!소식통 형 이번엔 믿어 본다','어쩐지 요즘 분위기가 이상하더라','이 형 썰 지난번에도 맞았음','기사 나기 전에 캡처해 둔다','작년에도 이런 썰 돌고 진짜 됐잖아'],
  sk:['~출처 없는 썰은 거른다','카더라 ㄴㄴ 공식 발표 보고 말하자','지인 피셜은 믿는 거 아니다','~이런 썰 매주 나옴','이 형 저번 썰은 틀렸잖아','뇌피셜에 지인 붙이면 썰 되는 거임?'],
  wor:['이거 사실이면 큰일인데','진짜면 프런트 설명 좀 해 줬으면','하 제발 아니길','이런 썰 돌 때마다 심장 떨어진다'],
  fun:['출처: 내 꿈 ㅋㅋ','썰 푸는 형 정체가 궁금하다 ㅋㅋ','ㅋㅋㅋ 오늘도 카더라 통신','팝콘 들고 기다린다'],
  hit:['썰 맞았네 ㄷㄷ 소식통 인정','!이 형 진짜 구단 사람임?','그때 거른다던 사람들 어디 갔냐 ㅋㅋ','캡처해 둔 거 꺼낸다 썰 적중'],
  miss:['역시 카더라였네','썰 푼 형 해명 좀 ㅋㅋ','거르길 잘했다','이래서 공식 발표만 믿는 거다']};
function flThread(x){ if(!x||!x.k)return null; const me=G.user, p=x.pid!=null?G.players[x.pid]:null, m=x.mid!=null?((G.mgr&&G.mgr[me]&&G.mgr[me].id===x.mid)?G.mgr[me]:(G.exMgr||[]).find(z=>z.id===x.mid)):null;
  const nm=p?p.name:x.nm||''; if(x.pid!=null&&!nm)return null; const O=x.tid!=null&&x.tid!==me&&team(x.tid)?tnick(x.tid):'', id='leak'+x.b+':'+x.k, r=fRng(id);
  const vv={p:nm,O,M:m&&m.name||'',T:tnick(me)}; const L=FL_T[x.k].map(t=>fFill(t,vv)).filter(Boolean); if(!L.length)return null; const title=fPick(r,L);
  const worry=['trdIn','mgr','inj'].includes(x.k)&&x.tid===me||x.k==='trdIn', mix=worry?{bel:3,sk:3,wor:3,fun:1}:{bel:4,sk:3,fun:2};
  const cm=[]; for(const [k,n] of Object.entries(mix))cm.push(...fpoCm(id+':'+k,FL_C[k],vv,me,n));
  if(x.res)cm.push(...fpoCm(id+':'+x.res,FL_C[x.res],vv,me,2).map(c=>Object.assign(c,{ago:Math.floor(fRng(id+c.t)()*120),like:c.like+40})));
  cm.sort((a,b)=>b.like-a.like); if(cm[0])cm[0].best=true;
  const body=(fFill(FL_B[x.k],vv)||'')+(x.res==='hit'?` → ${dsh(x.rd)}, 썰이 사실로 드러났다.`:x.res==='miss'?` → ${dsh(x.rd)}까지 아무 일도 없었다. 빗나간 썰.`:'');
  return {id,d:x.d,cat:'썰',title,body,tid:x.tid!=null&&team(x.tid)?x.tid:me,ref:p&&!p.prospect?p.id:null,hot:x.res==='hit',cm,leak:{res:x.res||null}}; }
