/* ===== 래더 감독 모드(구단주 11-24 "레더는 감독모드로 할 거임, OOTP처럼"): 우리 연전의 경기마다 직접(감독)·자동을 고른다 =====
   설계: docs/plans/2026-11-25-ladder-manager-mode.md. 엔진 쪽은 06m_mgr_mode(결정 묻기·적용)와 cupMatch(o.mgr).
   L.mgp[key] = [1,0,0] 경기별 계획(1 직접), L.mgl[key] = {경기 번호: 결정 기록 {d, at, r}, fin}. key = 'L'+연전 id | 'P'+포스트시즌 시리즈 id.
   진행은 재실행: 리그 씨앗·연전 키로 정한 같은 난수에서 그 연전을 처음부터 다시 돌리고, 기록된 결정을 그대로 넣어 다음 묻는 곳에서 멈춘다.
   자동 경기와 직접 경기의 '맡김'(결정 없음)은 예전 경기 그대로라 자동만 고른 연전은 예전과 한 글자도 다르지 않다.
   연전이 끝나면(마지막 직접 경기까지) 평소처럼 ulRunSeries/ulRunPost가 같은 기록으로 한 번 더 돌려 결과를 남긴다(그 실행이 곧 검증). */
const UL_MG_V=1;
/* 다음에 치를 단위(정규 연전 또는 포스트시즌 시리즈)가 우리 경기면 그 정보. L을 바꾸지 않는다(카운터 칸이 없는 옛·손으로 만든 리그도 화면이 깨지지 않게) */
function ulMgUnit(L){ if(!L)return null; const C=FrontOfficeCore;
  if(L.next<L.sched.length){ const s=L.sched[L.next]; if(s.a!==0&&s.b!==0)return null; return {key:'L'+s.id,kind:'L',s,a:s.a,b:s.b,side:s.a===0?'A':'B',best:3,rk:s.id,opts:{cup:'ul',round:'L'+s.r,match:s.id,best:3,all:1,tie:1,home:s.home,ri:[(L.cnt||[])[s.a]|0,(L.cnt||[])[s.b]|0]}}; }
  const P=L.post; if(!P||P.next>=P.S.length)return null; const s=P.S[P.next]; let a=s.a, b=s.b; if(s.k==='f'&&a==null){ const f=C.ulPsFinal(P.seeds,P.S[0].w,P.S[1].w); if(!f)return null; a=f[0]; b=f[1]; }
  if(a!==0&&b!==0)return null; return {key:'P'+s.id,kind:'P',s,a,b,side:a===0?'A':'B',best:s.best,rk:'P'+s.id,opts:{cup:'ul',round:'PS',match:s.id,best:s.best,ri:[(L.cnt||[])[a]|0,(L.cnt||[])[b]|0]}}; }
/* 계획을 고를 우리 다음 단위: 정규면 남은 일정에서 우리 첫 연전, 포스트시즌이면 지금 시리즈(우리 경기일 때) */
function ulMgNext(L){ if(!L)return null; if(L.next<L.sched.length){ const s=L.sched.slice(L.next).find(x=>x.a===0||x.b===0); return s?{key:'L'+s.id,best:3,r:s.r,opp:s.a===0?s.b:s.a}:null; } const u=ulMgUnit(L); return u?{key:u.key,best:u.best,ps:1,opp:u.a===0?u.b:u.a}:null; }
const ulMgPlan=(L,key)=>(L&&L.mgp&&L.mgp[key])||[];
const ulMgDirect=(L,key)=>ulMgPlan(L,key).some(Boolean);
const ulMgLogs=(L,key)=>(L.mgl=L.mgl||{})[key]||(L.mgl[key]={});
const ulMgStarted=(L,key,gi)=>{ const g=L&&L.mgl&&L.mgl[key]; return !!(g&&g[gi]&&(g[gi].at|0)>0); };
/* 경기 하나를 직접/자동으로. 이미 시작한 직접 경기는 자동으로 돌릴 수 없다(나머지를 맡기려면 '자동으로 마치기') */
function ulMgSetPlan(L,key,gi,on){ const n=ulMgNext(L); if(!n||n.key!==key)return '지금 고를 수 있는 연전이 아닙니다.'; gi|=0; if(gi<0||gi>=n.best)return '경기 번호가 맞지 않습니다.';
  const g=L.mgl&&L.mgl[key]; if(g&&g.fin)return '이미 끝난 연전입니다.'; if(ulMgStarted(L,key,gi)&&!on)return '이미 시작한 경기입니다.'; if(g&&Object.keys(g).some(k=>/^\d+$/.test(k)&&+k>gi&&(g[k].at|0)>0))return '뒤 경기를 이미 시작했습니다.';
  const P=(L.mgp=L.mgp||{})[key]||(L.mgp[key]=Array.from({length:n.best},()=>0)); P[gi]=on?1:0; if(!P.some(Boolean)){ delete L.mgp[key]; if(L.mgl&&L.mgl[key]&&!Object.keys(L.mgl[key]).some(k=>/^\d+$/.test(k)&&(L.mgl[key][k].at|0)>0))delete L.mgl[key]; } return ''; }
/* 기준 세계는 경기 씨앗 밖에서 미리(고정 씨앗) 만든다: 재실행마다 같은 세계 */
function ulMgWarm(){ ladderWorldJson({season:'cup'}); }
/* cupMatch o.mgr: 직접으로 고른 경기마다 결정 기록 */
function ulMgOpt(L,key,stop){ if(!L||!ulMgDirect(L,key))return null; const P=ulMgPlan(L,key), g=ulMgLogs(L,key), u=ulMgUnit(L); if(!u||u.key!==key)return null; const G0={};
  P.forEach((on,i)=>{ if(on){ const x=g[i]||(g[i]={d:{},at:0}); if(!x.d)x.d={}; G0[i]=x; } }); if(!stop&&!Object.values(G0).some(x=>Object.keys(x.d).length))return null; /* 결정 없이 본 연전(3D 중계로 보기만): 자동과 같은 실행·같은 기록(꾸러미 없음) */ ulMgWarm(); const inj=k=>L.teams[k].e.P.filter(p=>p.injOut>0).map(p=>[p.id,p.injOut]);
  return {side:u.side,g:G0,stop:stop||null,ri:u.opts.ri.slice(),inj:[inj(u.a),inj(u.b)]}; } /* ri·inj: 검증 때 그 연전 직전 덱(부상 남은 날)·선발 순번을 다시 만든다 */
/* 감독 화면이 기다리는 연전인가(계획에 직접 경기가 있고 아직 다 치르지 않음) */
function ulMgNeed(L){ const u=ulMgUnit(L); if(!u||!ulMgDirect(L,u.key))return null; const g=L.mgl&&L.mgl[u.key]; return g&&g.fin?null:u; }
/* 다음 멈출 곳까지 재실행. stop(i, info) → true면 멈춘다. 반환 {pause:snap, gi, i, games} | {done:1, games} */
function ulMgPeek(L,stop){ const u=ulMgUnit(L); if(!u||!ulMgDirect(L,u.key))return null; const A=L.teams[u.a], B=L.teams[u.b], mo=ulMgOpt(L,u.key,stop);
  try{ const res=ulRng(L,u.rk,()=>cupMatch(A.e,B.e,Object.assign({},u.opts,{mgr:mo}))); if(!res.ok)throw new Error('경기 실패'); ulMgLogs(L,u.key).fin=1; return {done:1,key:u.key,side:u.side,names:[A.name,B.name],games:res.games.map(g=>[g.sa,g.sb,g.inn||9,g.walk?1:0])}; }
  catch(e){ if(!e||!e.mgPause)throw e; mgReset(); return {pause:e.snap,key:u.key,side:u.side,gi:e.gi,i:e.i,games:e.games||[],best:u.best,plan:ulMgPlan(L,u.key).slice(),names:[A.name,B.name]}; } }
/* 멈춘 곳(gi, i)에 결정을 넣는다(null = 감독에게 맡김) */
function ulMgAct(L,key,gi,i,d){ const g=L&&L.mgl&&L.mgl[key]; if(!g||!g[gi])return false; delete g.actual; mgLogPut(g[gi],i,d); return true; }
/* 연전을 마친 뒤 남길 기록(재실행 꾸러미): 덱 해시·선발 순번·결정 기록·점수. 기록은 경기마다 수십 칸 */
function ulMgPack(L,key,mo,res){ const u0=key[0]==='P'?'P':'L', g={}; for(const i in mo.g){ const x=mo.g[i]; g[i]={d:x.d,at:x.at|0,r:x.r||null}; }
  return {v:UL_MG_V,k:key,kind:u0,side:mo.side,h:[res.a.h,res.b.h],ri:mo.ri,inj:mo.inj,g,sc:res.games.map(x=>[x.sa,x.sb])}; }
function ulMgClear(L,key){ if(L.mgp)delete L.mgp[key]; if(L.mgl)delete L.mgl[key]; }
/* 직접 운영 중(결정을 하나라도 넣은 연전이 남음): 덱 고치기를 막는다(덱이 바뀌면 재실행이 다른 경기가 된다) */
function ulMgBusy(L){ if(!L||!L.mgl)return false; return Object.values(L.mgl).some(g=>g&&Object.keys(g).some(k=>/^\d+$/.test(k)&&((g[k].at|0)>0||g[k].w))); } /* w: 3D 중계로 본 경기(결정이 없어도 본 그 경기가 바뀌지 않게) */
/* 검증: 꾸러미(그 연전 직전 부상 남은 날·선발 순번·결정 기록)로 덱을 되살려 다시 돌리고 점수를 비교한다. 그 뒤 덱을 고쳐 해시가 다르면 'skip' */
function ulMgVerify(L,pack){ if(!L||!pack||!pack.g)return 'skip'; const P=pack.kind==='P', s=P?((L.post&&L.post.S)||[]).find(z=>'P'+z.id===pack.k):L.sched.find(z=>'L'+z.id===pack.k); if(!s||s.a==null)return 'skip';
  const C=FrontOfficeCore, ent=(k,inj)=>{ const e=JSON.parse(JSON.stringify(L.teams[k].e)), M=new Map(inj||[]); for(const p of e.P)p.injOut=M.get(p.id)||0; return e; }, A=ent(s.a,pack.inj&&pack.inj[0]), B=ent(s.b,pack.inj&&pack.inj[1]);
  if(C.cupEntryHash(A)!==pack.h[0]||C.cupEntryHash(B)!==pack.h[1])return 'skip'; /* 그 뒤 덱을 고쳤으면 그 덱이 남아 있지 않다 */
  const g={}; for(const i in pack.g)g[i]={d:JSON.parse(JSON.stringify(pack.g[i].d||{})),at:pack.g[i].at|0}; ulMgWarm();
  const opts=P?{cup:'ul',round:'PS',match:s.id,best:s.best,ri:pack.ri}:{cup:'ul',round:'L'+s.r,match:s.id,best:3,all:1,tie:1,home:s.home,ri:pack.ri};
  const res=ulRng(L,P?'P'+s.id:s.id,()=>cupMatch(A,B,Object.assign(opts,{mgr:{side:pack.side,g,stop:null}}))); return JSON.stringify(res.games.map(x=>[x.sa,x.sb]))===JSON.stringify(pack.sc)?'ok':'bad'; }
/* 리그 결과에 붙이는 요약(서버로는 개수·해시만): 직접 경기 수 · 결정 수 · 꾸러미 해시 */
function ulMgSum(L){ const P=[]; for(const x of L.series||[])if(x.mg)P.push(x.mg); for(const x of (L.post&&L.post.S)||[])if(x.mg)P.push(x.mg); if(!P.length)return null;
  let n=0, d=0; for(const p of P)for(const i in p.g){ n++; d+=Object.keys(p.g[i].d||{}).length; } return {n,d,s:P.length,h:rngHash('ulmg',JSON.stringify(P)).toString(16)}; }
/* ===== 3D 중계 지휘(구단주 12-02 "레더 직접 운용기능 빼고. 3d그래픽안에서 할수있는것으로 해") =====
   감독 창 대신 우리 연전 경기를 3D 중계로 보고, 멈춘 곳에서 같은 결정(ulMgAct)을 넣는다. 보는 실행은 기록 사본으로 돌려 저장된 기록(at)을 움직이지 않는다.
   ulMgCast: 그 경기 기록(gameRecord)·두 덱 선수·묻는 곳 [i, pbp 줄, 공격, 득점권, 이닝, 점수 차, 아웃]. ulMgSnapAt: 묻는 곳 i의 상황(벤치·불펜). 경기 기록은 cupMatch o.onGame이 자기 난수에서 받는다 */
function ulMgRun(L,stop,onGame){ const u=ulMgUnit(L); if(!u||!ulMgDirect(L,u.key))return null; const mo=ulMgOpt(L,u.key,stop); if(!mo)return null; const g0={}; for(const i in mo.g)g0[i]=JSON.parse(JSON.stringify(mo.g[i])); mo.g=g0;
  const A=L.teams[u.a], B=L.teams[u.b], res=ulRng(L,u.rk,()=>cupMatch(A.e,B.e,Object.assign({},u.opts,{mgr:mo},onGame?{onGame}:{}))); return {u,res,names:[A.name,B.name]}; }
function ulMgCap(g,c){ const s0=G.gSeq; let rec=null; try{ rec=gameRecord(c.day,c.H.tid,c.W.tid,g,'래더 '+(c.i+1)+'차전'); }finally{ G.gSeq=s0; }
  const P=[]; for(const C of [c.H,c.W])for(const s of C.e.P){ const p=G.players[s.id+C.off]; if(p)P.push(p); }
  return JSON.parse(JSON.stringify({rec,P,T:[G.teams[c.H.tid],G.teams[c.W.tid]],M:[G.mgr[c.H.tid]||null,G.mgr[c.W.tid]||null]})); }
function ulMgCast(L,gi){ const asks=[]; let cap=null;
  const r=ulMgRun(L,(i,x)=>{ if(x.gi===gi&&x.pt==='pa')asks.push([i,x.k|0,x.off?1:0,x.risp?1:0,x.inn|0,x.lead|0,x.outs|0]); return false; },(i,g,c)=>{ if(i===gi)cap=ulMgCap(g,c); });
  if(!r||!r.res.ok||!cap)return null; const x=ulMgLogs(L,r.u.key)[gi]||{}; return {key:r.u.key,gi,side:r.u.side,best:r.u.best,names:r.names,asks,cap,at:x.at|0,games:r.res.games.map(g=>[g.sa,g.sb])}; }
function ulMgSnapAt(L,gi,i){ try{ ulMgRun(L,(j,x)=>x.gi===gi&&j===i); }catch(e){ if(!e||!e.mgPause)throw e; mgReset(); return e.gi===gi&&e.i===i?e.snap:null; } return null; }
/* 지금 볼 경기: 계획에 든 경기 가운데 아직 끝까지 보지 않은 첫 경기(-1: 없음) */
function ulMgCur(L){ const u=ulMgNeed(L); if(!u)return -1; const P=ulMgPlan(L,u.key), g=ulMgLogs(L,u.key), n=Number.isInteger(g.actual)&&g.actual>0?Math.min(P.length,g.actual):P.length; for(let i=0;i<n;i++)if(P[i]&&!(g[i]&&g[i].w))return i; return -1; }
function ulMgSeen(L,key,gi,actual){ const g=ulMgLogs(L,key), x=g[gi]||(g[gi]={d:{},at:0}); x.w=1; if(Number.isInteger(actual)&&gi+1===actual)g.actual=actual; }
/* 다음 연전 전체를 중계로 보기(켬)·끄기. 이미 시작한 경기는 그대로 */
function ulMgWatch(L,on){ const n=ulMgNext(L); if(!n)return '지금 고를 수 있는 연전이 없습니다.'; let m=''; for(let i=0;i<n.best;i++){ if(!on&&(ulMgStarted(L,n.key,i)||(L.mgl&&L.mgl[n.key]&&L.mgl[n.key][i]&&L.mgl[n.key][i].w)))continue; const e=ulMgSetPlan(L,n.key,i,on); if(e&&!m)m=e; } return ulMgDirect(L,n.key)===!!on?'':m; }
