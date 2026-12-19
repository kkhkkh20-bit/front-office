/* ===== 12-19 야인 홈(구직 데스크, owner 12-19): engine 07c_unemp_home =====
   Card dashboard while unemployed: status + offers, resume (record, strength tags, job preferences), postings (gmJobsCard),
   GMs on the hot seat (word levels only), industry wire, one activity a week. Renderers are read only; writes go through actions. */
const UNEMP_HELP='시간은 그대로 흐릅니다. 다른 구단이 단장을 바꿀 때(주로 시즌이 끝난 뒤, 가끔 7월) 명성을 보고 제의가 옵니다. 쉬는 지 한 달이 지나면 매달 중순 하위권 구단이 쇄신을 이유로 연락해 오기도 합니다. 오른쪽 위 진행을 누르며 기다리세요.';
function unempHomeView(){
  const st=unempStatusCard(), cv=unempResumeCard(), act=unempActCard(), jobs=gmJobsCard({only:true}), cr=gmCrisisCard(), wr=unempWireCard();
  const o=!!(UI.open&&UI.open.unempMore), more=`<details class="moreg" data-k="unempMore" ${o?'open':''}><summary><span>리그 현황</span><i>순위 · 구단별 감독·단장 · 리그 소식</i></summary><div class="moreb">${[miniStand(),unempLeagueLinks(),unempStaffCard(),unempNewsCard()].filter(Boolean).join('')}</div></details>`;
  if(wide())return `${psMainCard()}<div class="homeg uh"><div class="col">${st}${cv}${act}</div><div class="col">${jobs}${cr}${wr}${more}</div></div>`;
  return `${psMainCard()}<div class="uh uh-m">${st}${jobs}${cv}${act}${cr}${wr}${more}</div>`; }
function unempStatusCard(){ const U=G.unemp, J=(G.jobs||[]).filter(j=>!j.done&&!j.hid), days=Math.max(0,G.day-(U.since??G.day)), mo=Math.floor(days/30);
  const rep=gmFame(), odds=rep>=700?'자주':rep>=500?'가끔':rep>=300?'드물게':'거의 없음';
  let S={cash:0,life:0}; try{ S=personalState(); }catch(e){} const c=LIVE_UNEMP[S.life||0]||0, broke=(()=>{ try{ return personalBroke(); }catch(e){ return false; } })();
  const from=U.k==='free'?`${(FREE_START[U.lv]||{}).l||'신인'} · 구직 중`:U.k==='overseas'?'해외 단장직을 마침':`${tshort(U.from??G.user)} 단장에서 물러남`;
  return `<section class="card uh-st"><div class="row between"><h2 class="sec">야인 · ${mo?`${mo}개월째`:`${days}일째`}${hq(UNEMP_HELP,'야인')}</h2><span class="small muted">${esc(from)}</span></div>
    <dl class="tsum"><div><dt>명성</dt><dd class="num">${rep}</dd></div><div><dt>평판</dt><dd>${esc(repLabel(rep))}</dd></div><div><dt>제의</dt><dd>${odds}</dd></div><div><dt>잔액</dt><dd class="num${broke?' bad':''}">${money(S.cash)}</dd></div><div><dt>월 생활비</dt><dd class="num">${money(c)}</dd></div></dl>
    ${broke?'<p class="small bad">생활비 바닥 · 제의 연봉 10% 낮음</p>':''}${unempJobs(J)}
    <div class="row wrap uh-act">${!G.hsDir&&ABROAD_START_ON?ovgmLink('ovgmOpen','MLB','해외 단장 취임','btn small'):''}<button class="btn small" data-a="tab" data-v="me">내 경력</button><button class="btn small" data-a="retireGM">단장 경력 마치기</button></div></section>`; }
function unempResumeCard(){ const R=unempResume(), P=jobPref();
  const rec=R.seas?`${R.seas}시즌 · ${R.w}승 ${R.l}패${R.t?` ${R.t}무`:''} · 우승 ${R.ch}회${R.ru?` · 준우승 ${R.ru}회`:''}`:'단장으로 치른 시즌 없음';
  const tags=R.tags.length?R.tags.map(x=>`<span class="pill uh-tag">${esc(x.l)}${hq(x.why,x.l)}</span>`).join(''):'';
  const st=R.stints.length?`<ul class="small uh-l">${R.stints.slice(0,4).map(x=>`<li>${flhBadge(x.tid,x.y1,12)} ${esc(tshort(x.tid,x.y1))} · ${x.y0}~${x.y1} · ${x.w}승 ${x.l}패${x.best?` · 최고 ${x.best}위`:''}${x.ch?` · 우승 ${x.ch}회`:''}</li>`).join('')}</ul>`:'';
  const mins=[0,150,200,300,400], chip=(on,a,v,l)=>`<button type="button" class="${on?'on':''}" aria-pressed="${on}" data-a="${a}" data-v="${v}">${l}</button>`;
  const pref=`<div class="uh-pref"><div class="uh-pr"><span class="uh-pl">희망 구단${hq('고르지 않으면 모든 구단을 봅니다. 고른 구단 밖의 제의에는 조건 밖 표시가 붙습니다.','희망 구단')}</span><div class="chips optrow uh-chips">${G.teams.map(t=>chip(P.tids.includes(t.id),'jobPrefTog',t.id,esc(tshort(t.id)))).join('')}</div></div>
    <div class="uh-pr"><span class="uh-pl">최소 연봉</span><div class="sopt-seg">${mins.map(m=>chip((P.min||0)===m,'jobPrefMin',m,m?money(m):'없음')).join('')}</div></div>
    <div class="uh-pr"><span class="uh-pl">리빌딩 구단${hq('사양하면 리빌딩 중인 구단의 제의에 조건 밖 표시가 붙습니다. 서류·면접 결과는 바뀌지 않습니다.','리빌딩 구단')}</span><div class="sopt-seg">${chip(P.re!==false,'jobPrefRe',1,'수락')}${chip(P.re===false,'jobPrefRe',0,'사양')}</div></div></div>`;
  return `<section class="card uh-cv"><div class="row between"><h2 class="sec">내 이력서</h2><span class="small muted">명성 ${R.fame}</span></div><p class="small"><b>${esc(rec)}</b></p>${tags?`<div class="row wrap uh-tags">${tags}</div>`:''}${st}<h3 class="sec">희망 조건</h3>${pref}</section>`; }
function unempActCard(){ const U=G.unemp; if(!U)return ''; const a=unempActNow(), n=U.actN||{}, nxt=(unempWeek()+1)*7;
  const done=a?`<p class="small">이번 주: <b>${esc(UNEMP_ACT[a.k].l)}</b>${a.k==='net'&&a.tid!=null?` · ${esc(tshort(a.tid))} 관계 ${a.up>=3?'꽤':'조금'} 오름`:''} · 다음 선택 ${dmd(nxt)}</p>`:'';
  const why=G.hsDir?'운영 이사로 일하는 동안에는 고를 수 없습니다.':'';
  const row=k=>{ const X=UNEMP_ACT[k], dis=!!a||!!why; const btn=k==='net'?`<button class="btn small" data-a="unempNetOpen"${dis?' disabled':''}>${UI.unempNet?'접기':'구단 고르기'}</button>`:`<button class="btn small" data-a="unempAct" data-v="${k}"${dis?' disabled':''}>고르기</button>`;
    return `<div class="uh-ar${a&&a.k===k?' on':''}"><div><b>${esc(X.l)}</b><span class="small muted">${esc(X.fx)}${n[k]?` · ${n[k]}주`:''}</span></div>${btn}</div>`; };
  const pick=UI.unempNet&&!a&&!why?`<div class="chips optrow uh-chips">${G.teams.filter(t=>t.id!==U.from).map(t=>`<button type="button" data-a="unempAct" data-v="net:${t.id}">${esc(tshort(t.id))}</button>`).join('')}</div>`:'';
  const study=G.gmP&&G.gmP.studyOnJoin?'<p class="small">해외 연수 보너스: 다음 부임 때 적용</p>':'';
  return `<section class="card uh-ac"><div class="row between"><h2 class="sec">야인 활동${hq('한 주에 하나를 고릅니다. 해설·방송은 명성을 지키고 출연료를 조금 받습니다. 해외 연수는 다음 부임 때 언론 관계와 전력분석원 충성도가 조금 오릅니다. 인맥 쌓기는 고른 구단과의 관계가 1~3 오릅니다.','야인 활동')}</h2></div>${why?`<p class="small muted">${why}</p>`:''}${done}${['tv','study','net'].map(row).join('')}${pick}${study}</section>`; }
function gmCrisisCard(){ const L=gmCrisisList(6); const cls=['','warn','bad','bad'];
  const body=L.length?`<div class="tw"><table class="tbl uh-cr"><thead><tr><th>구단</th><th>단장</th><th>위기</th></tr></thead><tbody>${L.map(x=>`<tr><td><button class="lnk" data-a="teamInspect" data-v="${x.tid}">${badge(x.tid,14)} ${esc(tshort(x.tid))}</button></td><td>${esc(x.name)}<div class="small muted">재임 ${x.ten+1}년차${x.c!=null?` · 계약 ${x.c}년까지`:''}</div></td><td><span class="${cls[x.lv]}">${x.l}</span>${x.why.length?hq(x.why.join(' · '),'위기 이유'):''}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">단장이 있는 구단이 없습니다.</p>';
  return `<section class="card uh-crc"><div class="row between"><h2 class="sec">위기의 단장들${hq('구단주 신뢰, 목표 대비 성적, 남은 계약으로 본 경질 위기입니다. 실제 경질 여부와 다를 수 있습니다.','위기의 단장들')}</h2></div>${body}</section>`; }
function unempWireCard(){ const L=unempWire(6);
  return `<section class="card uh-wr"><h2 class="sec">업계 소식</h2>${L.length?`<ul class="small uh-l">${L.map(w=>`<li><span class="muted">${dmd(w.d)}</span> ${esc(w.t)}</li>`).join('')}</ul>`:'<p class="small muted">최근 단장 소식이 없습니다.</p>'}</section>`; }
A.jobPrefTog=function(v){ jobPrefTog(+v); save(); render(); };
A.jobPrefMin=function(v){ jobPrefSet({min:+v}); save(); render(); };
A.jobPrefRe=function(v){ jobPrefSet({re:String(v)==='1'}); save(); render(); };
A.unempNetOpen=function(){ UI.unempNet=!UI.unempNet; render(); };
A.unempAct=function(v){ const s=String(v), [k,t]=s.split(':'); const e=unempAct(k,t); if(e)toast(e); else { UI.unempNet=false; toast(`이번 주 활동: ${UNEMP_ACT[k].l}`); save(); } render(); };
/* ---------- 새 게임: 무직으로 시작 (15_newgame claimTeam 'free', 07c freeStartBegin) ---------- */
const freeStartLv=()=>UI.smode==='take'&&!UI.scn&&!UI.patchStart&&!UI.rsStart&&!UI.ovgmPick&&!UI.hsPick&&UI.freePick&&FREE_START[UI.freePick.lv]?UI.freePick.lv:null;
function freePickRow(){ return `<div class="wkpick uh-free" role="group" aria-label="무직으로 시작"><div class="row wrap" style="gap:6px;align-items:center"><span class="sdiff-l">무직으로 시작${hiI('구단을 맡지 않고 야인으로 시작합니다. 빈 자리 공모에 지원하고 제의를 기다립니다. 신인은 명성이 낮고, 전직 단장은 명성이 중간입니다. 지난 경력은 따로 만들지 않습니다. 서류·면접은 다른 후보와 같은 규칙입니다.')}</span>${Object.entries(FREE_START).map(([k,x])=>`<button type="button" class="btn small" data-a="freeStart" data-v="${k}">${esc(x.l)}</button>`).join('')}</div></div>`; }
function freeProfileStart(lv){ const F=FREE_START[lv]||{};
  return `<div class="gut"><div class="wrap ovgm-prof">
    <button class="lnk tsback" data-a="tsGo" data-v="team">← 시작 방식 다시 고르기</button>
    <ol class="fdset" aria-label="무직으로 시작 순서"><li class="done"><b>① 무직으로 시작</b><span>${esc(F.l||'')}</span></li><li class="on"><b>② 단장 소개</b><span>이름 정하고 시작</span></li></ol>
    <h2 class="ts-h">야인 단장 <small class="muted">${esc(F.l||'')} · 명성 ${F.fame||0}</small></h2>
    ${!UI.world&&UI.worldBusy?'<p class="small" role="status">리그를 준비하고 있습니다. 시작을 누르면 준비가 끝난 뒤 바로 시작합니다.</p>':''}
    <section class="card">${gpForm('gpStart',UI.gpWait&&!UI.world?'준비되면 바로 시작(대기 중)':'이 단장으로 시작')}</section>
  </div></div>`; }
A.freeStart=function(v){ if(!FREE_START[v])return; UI.smode='take'; UI.freePick={lv:v}; UI.ovgmPick=null; UI.ovgmLeague=''; UI.hsPick=null; UI.scn=null; UI.weakS=false; UI.shuffleS=false; UI.shufflePreview=null;
  UI.pickT=0; UI.gp=UI.gp||gpDefault(); UI.gpMsg=''; UI.sstep='prof'; render(); window.scrollTo(0,0); };
