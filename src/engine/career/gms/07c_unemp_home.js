/* ===== 12-19 야인 홈(구직 데스크) · 무직으로 시작 (owner 12-19) =====
   Read-only views for the unemployed GM home (resume, crisis list, industry wire) plus two small writes:
   - job preferences (G.jobPref): only mark offers outside them ('조건 밖'); the application/offer formulas never read them.
   - one activity a week (G.unemp.act): 해설·방송 (fame kept up, small pay), 해외 연수 (next appointment reuses the 'data'
     background effect, gmBgFx), 인맥 쌓기 (relation with the chosen club +1~3, hashed).
   New randomness only through withRng(rngHash(...)); no main R() calls. The new-game 'free' start is opt-in (15_newgame). */
const UNEMP_ACT={tv:{l:'해설·방송',fx:'명성 유지 · 수입 조금'},study:{l:'해외 연수',fx:'다음 부임 때 작은 보너스'},net:{l:'인맥 쌓기',fx:'고른 구단과 관계 조금 오름'}};
const UNEMP_LV=['낮음','주의','높음','매우 높음'];
const unempWeek=(d=G.day)=>Math.floor(d/7);
/* ---------- 이력서 ---------- */
function unempHistNet(y,tid){ const h=(G.history||[]).find(x=>x&&x.y===y); const f=h&&h.fins&&h.fins[tid]; return f&&Number.isFinite(f.net)?f.net:null; }
function unempResume(){ const C=G.myC||{}, S=(C.seas||[]).filter(s=>s&&s.y!=null&&s.tid!=null), out={fame:gmFame(),seas:S.length,w:0,l:0,t:0,ch:0,ru:0,stints:[],tags:[]};
  for(const s of S){ out.w+=s.w||0; out.l+=s.l||0; out.t+=s.t||0; if(s.ch===1)out.ch++; else if(s.ch===2)out.ru++; }
  /* stints: finished contracts (newest first) plus their seasons */
  for(const x of (C.stints||[])){ if(!x||x.tid==null)continue; const L=S.filter(s=>s.tid===x.tid&&s.y>=x.y0&&s.y<=x.y1); const rk=L.map(s=>s.rank).filter(Number.isFinite);
    out.stints.push({tid:x.tid,y0:x.y0,y1:x.y1,how:x.how||'',w:L.reduce((a,s)=>a+(s.w||0),0),l:L.reduce((a,s)=>a+(s.l||0),0),ch:L.filter(s=>s.ch===1).length,best:rk.length?Math.min(...rk):null}); }
  /* strength tags from the real record only */
  const T=out.tags, rk=S.map(s=>s.rank).filter(Number.isFinite);
  if(out.ch>0||(rk.length>=2&&rk.filter(r=>r<=4).length*2>=rk.length))T.push({k:'win',l:'성적형',why:out.ch?`우승 ${out.ch}회`:`${rk.length}시즌 중 ${rk.filter(r=>r<=4).length}번 4위 안`});
  const by=new Map(); for(const s of S){ if(!Number.isFinite(s.rank))continue; const k=s.tid; if(!by.has(k))by.set(k,[]); by.get(k).push(s); }
  for(const L of by.values()){ L.sort((a,b)=>a.y-b.y); const first=L[0].rank, best=Math.min(...L.map(s=>s.rank)); if(L.length>=2&&first-best>=3){ T.push({k:'re',l:'재건형',why:`${tshort(L[0].tid)} ${first}위 → ${best}위`}); break; } }
  const nets=S.map(s=>unempHistNet(s.y,s.tid)).filter(v=>v!=null), plus=nets.filter(v=>v>0).length;
  if(nets.length>=2&&plus*5>=nets.length*3)T.push({k:'fin',l:'재정형',why:`${nets.length}시즌 중 ${plus}번 흑자`});
  let grown=0; try{ for(const p of Object.values(G.players)){ const d=p&&p.draft; if(!d||d.y==null||d.tid==null||p.team==null)continue; if(draftMine(d.y)===d.tid&&ovr(p)>=55)grown++; } }catch(e){ grown=0; }
  if(grown>=2)T.push({k:'dev',l:'육성형',why:`내가 뽑은 선수 ${grown}명이 1군 주축급`});
  if(!S.length)T.push({k:'new',l:'경력 없음',why:'단장으로 치른 시즌이 아직 없습니다'});
  return out; }
/* ---------- 희망 조건(표시만) ---------- */
function jobPref(){ const P=G.jobPref; return P&&typeof P==='object'?P:{tids:[],min:0,re:true}; }
function jobPrefSet(o){ const P={...jobPref()}; if(o&&Array.isArray(o.tids))P.tids=[...new Set(o.tids.map(Number).filter(t=>team(t)))].sort((a,b)=>a-b);
  if(o&&o.min!=null)P.min=Math.max(0,Math.round(+o.min||0)); if(o&&o.re!=null)P.re=!!o.re; G.jobPref={tids:P.tids||[],min:P.min||0,re:P.re!==false}; return G.jobPref; }
function jobPrefTog(tid){ tid=+tid; const P=jobPref(), L=P.tids.includes(tid)?P.tids.filter(x=>x!==tid):[...P.tids,tid]; return jobPrefSet({tids:L}); }
/* why an offer (or a club) falls outside the preferences; '' when it fits */
function jobPrefMiss(tid,sal){ const P=G.jobPref; if(!P)return ''; const t=team(tid); if(!t)return '';
  if(P.tids&&P.tids.length&&!P.tids.includes(t.id))return '희망 구단 아님';
  if(P.min>0&&sal!=null&&sal<P.min)return '연봉 낮음';
  if(P.re===false&&planOf(t,true)==='build')return '리빌딩 구단';
  return ''; }
/* old saves: keep a valid shape only (idempotent, no RNG) */
function unempMigrate(){ let n=0; const P=G.jobPref; if(P!=null){ if(typeof P!=='object'||Array.isArray(P)){ delete G.jobPref; n++; } else { const s=JSON.stringify(P); jobPrefSet(P); if(JSON.stringify(G.jobPref)!==s)n++; } }
  const U=G.unemp, a=U&&U.act; if(a&&(typeof a!=='object'||!UNEMP_ACT[a.k]||!Number.isFinite(a.wk))){ delete U.act; n++; } return n; }
/* ---------- 위기의 단장들(읽기 전용) ---------- */
function gmCrisisOf(t){ const g=t&&t.gm; if(!g||g.interim||t.gmVac)return null; const me=G.unemp?null:G.user; if(t.id===me)return null;
  let s=0; const why=[]; let hot=0; try{ hot=gmHot(t); }catch(e){ hot=0; } if(hot>=1){ s+=2; why.push('인내심 바닥'); } else if(hot>0){ s+=1; why.push('부진 누적'); }
  const tr=t.trust??55; if(tr<35){ s+=1; why.push('구단주 신뢰 낮음'); } else if(tr<45){ s+=.5; why.push('구단주 신뢰 흔들림'); }
  const per=typeof period==='function'?period():'off'; if(per==='season'){ try{ const o=standingsNow().map(x=>x.tid), i=o.indexOf(t.id); if(i>=0&&i+1>gmExpRank(t)+2){ s+=1; why.push('목표보다 낮은 순위'); } }catch(e){} }
  const c=g.c; if(c&&Number.isFinite(c.y1)&&c.y1<=G.year){ s+=.5; why.push('계약 마지막 해'); }
  if(G.year-(g.since??G.year)<1)s-=1; /* first-year GMs are rarely let go */
  const lv=s>=3?3:s>=2?2:s>=1?1:0; return {tid:t.id,name:g.name,s,lv,l:UNEMP_LV[lv],why,ten:G.year-(g.since??G.year),c:c&&Number.isFinite(c.y1)?c.y1:null}; }
function gmCrisisList(n=6){ const L=[]; for(const t of G.teams){ const x=gmCrisisOf(t); if(x)L.push(x); } return L.sort((a,b)=>b.s-a.s||a.tid-b.tid).slice(0,n); }
/* ---------- 업계 소식: 단장 경질·선임·해외 프런트 이동 ---------- */
function unempWire(n=6){ return (G.wire||[]).filter(w=>w&&(w.k==='단장'||(w.k==='해외'||w.k==='해외단장')&&/단장|프런트|사장/.test(String(w.t||'')))).slice(0,n); }
/* ---------- 야인 활동(한 주에 하나) ---------- */
function unempActNow(){ const a=G.unemp&&G.unemp.act; return a&&a.wk===unempWeek()?a:null; }
function unempActWhy(k,tid){ if(!G.unemp||G.gameOver)return '야인일 때만 고를 수 있습니다.'; if(G.unemp.k==='hs'&&G.hsDir)return '운영 이사로 일하는 동안에는 고를 수 없습니다.'; if(!UNEMP_ACT[k])return '활동을 다시 골라 주세요.';
  if(unempActNow())return '이번 주 활동을 이미 골랐습니다.'; if(k==='net'&&!(team(+tid)&&+tid!==G.unemp.from))return '구단을 골라 주세요.'; return ''; }
function unempAct(k,tid){ const why=unempActWhy(k,tid); if(why)return why; const U=G.unemp, wk=unempWeek(), a={wk,k,d:G.day}; const cnt=U.actN||(U.actN={}); cnt[k]=(cnt[k]||0)+1;
  if(k==='tv'){ const f=gmFame(); if(f<700)gmFameAdd(3); let pay=1; try{ const S=personalState(); pay=Math.max(1,Math.round(LIVE_UNEMP[S.life||0]*.5)); personalSalary(pay,'해설·방송 출연료'); }catch(e){} a.pay=pay; }
  else if(k==='study'){ if(G.gmP)G.gmP.studyOnJoin=true; }
  else if(k==='net'){ const t=team(+tid), up=withRng(rngHash('unempNet',G.year,wk,t.id),()=>ri(1,3)); t.rel=clamp((t.rel??50)+up,0,100); a.tid=t.id; a.up=up; }
  U.act=a; return ''; }
/* 해외 연수: 다음 부임 때 한 번(배경 '데이터 분석가' 효과를 그대로 쓴다) */
function unempStudyApply(){ const P=G.gmP; if(!P||!P.studyOnJoin||G.unemp)return 0; delete P.studyOnJoin; try{ gmBgFx(GM_BGX.data); }catch(e){ return 0; } return 1; }
/* ---------- 무직으로 시작(새 게임 옵션) ---------- */
const FREE_START={rookie:{l:'신인',fame:250,msg:'단장 경력이 없는 신인입니다. 공모에 지원하고 제의를 기다리세요.'},vet:{l:'전직 단장',fame:500,msg:'예전에 단장을 지낸 적이 있어 이름이 조금 알려져 있습니다. 공모에 지원하고 제의를 기다리세요.'}};
function freeStartBegin(lv){ const F=FREE_START[lv]; if(!F||!G.unemp||G.unemp.k!=='free')return '시작 조건을 다시 확인해 주세요.';
  gmFameSet(F.fame); G.unemp.lv=lv; G.unemp.msg=F.msg; if(G.gmP){ G.gmP.bgOnJoin=true; G.gmP.bgDone=false; } return ''; } /* idempotent: the start screen calls it again once G.gmP exists */
