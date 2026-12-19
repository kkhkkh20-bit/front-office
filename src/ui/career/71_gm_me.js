/* ---------- 단장 프로필: 새 게임에서 이름·나이·출신·얼굴을 정하고, 사이드바 '단장 프로필'에서 본다 ---------- */
// Discardable name and portrait suggestions must not affect a season.
// As with the roster shuffle, use the world's first name when available.
// A counter makes repeated clicks distinct without sampling the system clock.
let gpPreviewIndex=0;
function gpPreviewSeed(){
  const w=UI.title?UI.world:G;
  return rngHash('gm-profile-preview',w?.players?.[1]?.name,w?.year,w?.day,UI.title?UI.pickT:w?.user,++gpPreviewIndex);
}
function gpPreviewFace(){ return 'gm'+gpPreviewSeed()%1000000; }
function gpDefault(){
  // genName reserves both today's names and the archive pool. Give it
  // temporary copies and keep the live world's name counter exactly as it was.
  const names=_nmSet, day=_nmDay, all=_nmAll;
  const game=typeof G==='undefined'?null:G, had=game&&Object.hasOwn(game,'nmK'), count=game?.nmK;
  let n='김단장';
  try{
    _nmSet=names&&new Set(names);
    _nmAll={...all,s:all.s&&new Set(all.s)};
    n=withRng(gpPreviewSeed(),genName);
  }catch(e){}
  finally{
    _nmSet=names; _nmDay=day; _nmAll=all;
    if(had)game.nmK=count; else if(game)delete game.nmK;
  }
  return {name:n,age:38,bg:'corp',voice:null,female:false,face:gpPreviewFace()};
}
function meAv(){ const P=(G&&G.gmP)||UI.gp||{}; return {persona:'staff',pid:P.face||'gm0',age:(G&&G.gmP===P?meAge():null)||P.age||42,female:!!P.female,name:P.name||'단장',mod:P.mod||null,img:P.img||null}; }
/* 얼굴 꾸미기: 후보 12개 중에서 고르고, 부위(머리·머리색·수염·안경·표정)를 하나씩 바꾼다 */
const GP_PART={hair:{l:'머리',m:['short','short2','short3','crop','crop-fade','crop-fade2','short-fade','short-fade-2','middle-part','parted','messy','messy-short','spike','spike2','juice','high','tall-fade','faux-hawk','shortBangs','short-bald','curly','curly2','afro'],f:['female1','female2','female3','female4','female5','female6','female7','female8','female9','female10','female11','female12','longHair','shortBangs','middle-part','parted']},
  hc:{l:'머리색',m:['#1a1a1a','#2b1d14','#4a3121','#6b4a2b','#8a6a43','#6e6e6e','#a7a7a7','#d0d0d0']},
  fh:{l:'수염',m:['mustache-thin','mustache1','soul','goatee-thin','goatee1','fullgoatee','chin-strap','beard1','beard2','beard3','none'],f:['none']},
  gl:{l:'안경',m:['glasses2-black','glasses1-secondary','glasses2-secondary','none']},
  mouth:{l:'표정',m:['smile-closed','smile','smile2','closed','straight','side']}};
function gpPartList(k,g){ const P=GP_PART[k]; return (g.female&&P.f)?P.f:P.m; }
function gpSync(){ const g=UI.gp=UI.gp||gpDefault(); const n=document.getElementById('gp-name'), a=null; if(n)g.name=n.value.trim().slice(0,10); return g; }
/* Keep the edit draft current when scrolling or background work redraws the form. */
if(typeof document!=='undefined')document.addEventListener('input',e=>{if(e.target.id==='gp-name'&&UI.gp){UI.gp.name=e.target.value.trim().slice(0,10);const n=document.getElementById('gp-name');if(n&&n!==e.target)n.value=UI.gp.name;}});
function gpFocusKeep(){const n=document.activeElement;if(!n||n.id!=='gp-name'||!UI.gp)return null;UI.gp.name=n.value.trim().slice(0,10);return {g:G,gp:UI.gp,title:!!UI.title,tab:UI.tab,sheet:UI.sheet,meet:!!UI.meet,value:n.value,start:n.selectionStart,end:n.selectionEnd,dir:n.selectionDirection};}
function gpFocusRestore(m){if(!m||G!==m.g||UI.gp!==m.gp||!!UI.title!==m.title||UI.tab!==m.tab||UI.sheet!==m.sheet||!!UI.meet!==m.meet)return;const n=document.getElementById('gp-name'),active=document.activeElement;if(!n||!n.getClientRects().length||active&&active!==document.body&&active!==n&&active.isConnected)return;n.value=m.value;n.focus({preventScroll:true});if(m.start!=null&&m.end!=null)n.setSelectionRange(m.start,m.end,m.dir||'none');}
function gpForm(go,goL){ const g=UI.gp=UI.gp||gpDefault(); const av={persona:'staff',pid:g.face,age:g.age,female:g.female,name:g.name,mod:g.mod||null,img:g.img||null}; const M=g.mod||{};
  void M; const ph=gp7Seeds(g); if(!g.img&&!/^p[78]:/.test(g.face||'')&&ph.length){ g.face=ph[0]; av.pid=g.face; } /* 얼굴은 내 사진 또는 사진 얼굴만(그림 얼굴·부위 꾸미기 없음, 사용자 결정 11-07) */
  return `<div class="gpf"><div class="gpf-face">${avImg(av,true)}<div class="row gp-up"><label class="btn small">내 사진 넣기<input type="file" accept="image/*" data-gpimg hidden></label>${g.img?'<button class="btn small" data-a="gpImgDel">사진 지우기</button>':''}</div></div><div class="gpf-in">
    <label class="small">이름<input id="gp-name" type="text" maxlength="10" value="${esc(g.name||'')}" placeholder="단장 이름" autocomplete="off"></label>
    ${go==='gpSave'&&G&&G.gmP?`<div class="small gp-age">나이 <b>${g.age}세</b> <span class="muted">취임 뒤에는 고칠 수 없습니다</span></div>`:`<div class="small gp-age">나이 <button class="btn small" data-a="gpAge" data-v="-5">−5</button><button class="btn small" data-a="gpAge" data-v="-1">−1</button><b>${g.age}세</b><button class="btn small" data-a="gpAge" data-v="1">+1</button><button class="btn small" data-a="gpAge" data-v="5">+5</button></div>`}
    <div class="small">성별</div><div class="chips"><button data-a="gpSex" data-v="m" class="${g.female?'':'on'}">남</button><button data-a="gpSex" data-v="f" class="${g.female?'on':''}">여</button></div>
    <div class="small">출신</div><div class="chips">${Object.entries(GM_BG).map(([k,l])=>`<button data-a="gpBg" data-v="${k}" class="${g.bg===k?'on':''}">${l}</button>`).join('')}</div>
    <p class="small">${esc(GM_BG[g.bg]||'')}: ${esc(GM_BGD[g.bg]||'')}.</p>${go==='gpStart'?gpBgPrev(g.bg):''}
    ${go==='gpStart'?'':`<div class="small">말투</div><div class="chips gp-voice">${Object.entries(GMV).map(([k,V])=>`<button data-a="gpVoice" data-v="${k}" class="${g.voice===k?'on':''}">${V.l}</button>`).join('')}</div>
    <p class="small">${GMV[g.voice]?`예: "${esc(GMVL[g.voice].yes[0])}" ${hiI(GMV[g.voice].d+' 효과 차이는 없습니다.')}`:'말투 '+hiI('인터뷰·구단주 요청·재계약 때 단장 대사의 말투가 바뀝니다. 효과 차이는 없습니다.')}</p>`}<p class="small muted">출신 효과는 처음 취임할 때 한 번 들어갑니다(나중에 출신을 고쳐도 다시 들어가지 않습니다). 이름과 출신은 기사와 경력에도 쓰입니다. 나이는 해마다 한 살씩 듭니다.</p>
    ${UI.gpMsg?`<div class="note">${esc(UI.gpMsg)}</div>`:''}<button class="btn primary block" data-a="${go}">${goL}</button></div></div>
  ${typeof FACE7!=='undefined'?`<div class="gpg-h"><span class="small">얼굴: 마음에 드는 사진을 누르거나 위에서 내 사진을 넣으세요</span><button class="btn small" data-a="gpFace7">다른 사진</button></div><div class="gpg">${ph.map(c=>`<button class="gpg-c${g.face===c?' on':''}" data-a="gpPick" data-v="${c}">${avImg({persona:'staff',pid:c,age:g.age,female:g.female,name:g.name})}</button>`).join('')}</div>`:''}
`; }
/* owner 12-08 단장 생성: what the chosen background does to this club's starting values, before confirming. Base = the picked club's
   trust in the built world, fan mood 55 (45 when starting as the last-place club), press 50 (prInit). Same numbers gmBgApply adds after the start. */
function gpBgPrev(bg){ if(hsStartSchool())return '<p class="small">고교 운영 이사로 시작합니다. 출신 효과는 프로 구단 관계에 들어가는 것이라 적용되지 않습니다.</p>'; if(ovgmStartPick())return `<p class="small">해외 구단주 신뢰 · ${55+(GM_BGX[bg]?.trust||0)}/100으로 시작합니다. 국내 구단 관계는 적용되지 않습니다.</p>`; const w=UI.world, t=w&&w.teams&&w.teams[UI.pickT]; const P=gmBgPreview(bg,{trust:t&&t.trust!=null?t.trust:55,fan:UI.smode==='take'&&UI.weakS?45:55,press:50});
  const r=x=>{ const d=x.b-x.a; return `<span><i>${x.l}</i><b>${Math.round(x.a)}${d?` → ${Math.round(x.b)}`:''}</b>${d?`<em class="${d>0?'ok':'bad'}">${d>0?'+':''}${d}</em>`:''}</span>`; };
  return `<div class="gp-bgp" aria-label="출신에 따른 시작 값"><p class="gp-bgp-s">${esc(P.stance)}</p><div class="gp-bgp-r">${P.rows.map(r).join('')}</div>${P.extra.length?`<p class="small muted">${esc(P.extra.join(' · '))}</p>`:''}</div>`; }
/* 새 게임: 구단을 고르면 단장 정보부터 */
function gpFirstDraft(v){
  const founding=UI.smode!=='take', w=UI.world;
  const rows=!founding&&UI.rsStart?w?.previewTake:null;
  const pv=(rows||w?.preview)?.find(x=>x.tid===v);
  const k=founding?dr1Of(UI.fdPk||0):pv?rsDraftRank(pv):0;
  if(!k)return '';
  const k2=rows&&pv?.rsPick2||k, rounds=k===k2?'1·2라운드':`1라운드 · 2라운드 ${k2}순위`;
  const how=founding?`창단 ${UI.fdPk}순위의 반대`:rsDraftHint(pv);
  return `<p class="small muted gp-dr1">1년차 신인 드래프트 <b>${k}순위</b>(${rounds}) · ${how}</p>`;
}
function gpStartView(){ const v=UI.pickT; const d=pickTeam(v), park=rsPickPark(v);
  return `<div class="gut${park?' tp-gm-park':''}"${park?` style="--rs-park:url('${park.image}')"`:''}><div class="wrap" style="max-width:640px">${UI.scn&&UI.smode==='take'?'<button class="lnk tsback" data-a="tsGo" data-v="scn">← 시나리오 다시 고르기</button>':'<button class="lnk tsback" data-a="tsGo" data-v="team">← 구단 다시 고르기</button>'}
    ${UI.smode!=='take'?`<ol class="fdset" aria-label="창단 준비 순서"><li class="done"><b>① 구단</b><span>${esc(d?tfull(d):'')}</span></li><li class="done"><b>② 지명 순번</b><span>${UI.fdPk?UI.fdPk+'순위':'-'}</span></li><li class="on"><b>③ 단장 소개</b><span>이름 정하고 시작</span></li></ol>`:`<ol class="fdset" aria-label="취임 순서"><li class="done"><b>① 구단</b><span>${esc(d?tfull(d):'')}${UI.weakS?' · 꼴찌팀으로 시작':''}${UI.scn&&SCN[UI.scn]?' · 시나리오 '+esc(SCN[UI.scn].t):''}</span></li><li class="on"><b>② 단장 소개</b><span>이름 정하고 시작</span></li></ol>`}
    <h2 class="ts-h">${d?`${badge(v,28,pickWorld()||(pickNew(v)?{teams:{[v]:pickNew(v)}}:null))} ${esc(tfull(d))}${park?'':' · '}`:''}${park?'':'단장 소개'}${park?`<small>${esc(park.name)}</small>`:''}</h2>${gpFirstDraft(v)}${!UI.world&&UI.worldBusy?`<div class="worldload wl-run gp-wait" role="status"><span class="spin"></span><div><p>리그를 만드는 중입니다 <b data-wpct="txt">${Math.max(1,Math.min(99,Math.round((UI.worldPct||0)*100)))}%</b>. ${UI.gpWait?'<b>다 만들면 바로 시작합니다.</b> 그동안 단장 정보를 더 고쳐도 됩니다.':'시작을 먼저 눌러 두면 다 만드는 대로 바로 시작합니다.'}</p><i class="wl-bar"><b data-wpct="bar" style="width:${Math.max(1,Math.min(99,Math.round((UI.worldPct||0)*100)))}%"></b></i></div></div>`:''}${UI.world&&typeof clubCmpCard==='function'&&!(UI.scn&&SCN[UI.scn]&&SCN[UI.scn].soft)?clubCmpCard(v):''}<section class="card">${gpForm('gpStart',UI.gpWait&&!UI.world?'준비되면 바로 시작(대기 중)':'이 단장으로 시작')}</section></div></div>`; }
/* 사이드바 '단장 프로필' */
/* 야인이어도 돌아보는 경력: 시즌별 재임 구단·순위·성적, 퇴임 시점 마지막 시즌 결산 */
function meCareerSeasons(C){ const S=(C&&C.seas||[]).slice().reverse(); if(!S.length)return ''; return csec('시즌별 경력',`<div class="tw"><table><thead><tr><th>시즌</th><th>구단</th><th>순위</th><th>성적</th><th></th></tr></thead><tbody>${S.map((x,i)=>`<tr><td>${x.y}</td><td>${gmHistoryClub(x.tid,x.y,i<SEAS_BADGE_N?14:0)}</td><td>${x.rank!=null?`${x.rank}위`:'-'}${x.part?` <span class="muted">(시즌 중 ${esc(x.how||'이직')})</span>`:''}</td><td>${x.w}승 ${x.l}패${x.t?` ${x.t}무`:''}</td><td>${x.ch===1?'<span class="pill good">우승</span>':x.ch===2?'<span class="pill">준우승</span>':''}</td></tr>`).join('')}</tbody></table></div>`); }
function meLastFin(C){ const st=(C&&C.stints||[]).find(x=>x.fin); if(!st)return ''; const F=st.fin; return csec(`${F.y} ${tshort(st.tid,F.y)} 결산(물러나기 전 마지막 시즌)`,`<p class="small muted">${F.rank?`${F.rank}위`:''}${F.w!=null?` · ${F.w}승 ${F.l}패${F.t?` ${F.t}무`:''}`:''} · ${esc(st.how)}</p>${finTable(F.f)}`); }
function meView(){ const P=G.gmP; let C=G.myC; try{ if(!G.unemp)C=myCInit(); }catch(e){} const nick=meNick(); const age=meAge();
  const head=UI.gpEdit||!P?`<section class="card"><h2 class="sec">${P?'단장 정보 고치기':'단장 정보를 정해 주세요'}</h2>${gpForm('gpSave',P?'저장':'정하기')}${P?'<button class="btn block" data-a="gpEdit" style="margin-top:6px">취소</button>':''}</section>`
    :`<section class="card me-pc"><div class="row between"><h2 class="sec">단장 정보</h2></div>${meProfileView()}</section>`; void nick; void age; /* 다른 인물과 같은 틀: 큰 사진(사진 넣기·고치기)·실적 차트·세부 정보(53_person_card) */
  const card=G.unemp?gmProfileView():gmCardView();
  const stints=G.unemp&&C&&C.stints&&C.stints.length?csec('지난 경력',C.stints.map(x=>`<div class="row between small"><span>${gmHistoryClub(x.tid,x.y1,16)} · ${x.y0}~${x.y1}</span><span class="muted">${esc(x.how)}</span></div>`).join(''))+meCareerSeasons(C)+meLastFin(C):'';
  const left=C&&C.tid!=null?Math.max(0,C.y1-G.year):0; const mid=period()==='season'||period()==='post'; const pen=(left>0?2:0)+(mid?3:0);
  const quit=G.unemp||G.gameOver||!C||C.tid==null?'':csec('사임',`<p class="small">스스로 물러나면 야인이 되어 제의를 기다립니다. ${hiI('시간은 계속 흐르고, 다른 구단이 단장을 바꿀 때 명성을 보고 제의가 옵니다.')/* restored as a tooltip (text tidy dropped it) */}</p>
    <ul class="small muted"><li>남은 계약 ${left}년 치 연봉은 받지 않습니다. 경질과 다른 점입니다.</li><li>${pen?`단장 명성이 ${pen>=4?'크게 ':''}떨어집니다${mid?'. 시즌 도중 사임이라 타격이 더 큽니다':''}`:'단장 명성은 그대로입니다'}.</li><li>구단은 새 단장이 맡습니다. 진행 중인 협상·약속은 넘어가지 않습니다.</li></ul>
    ${UI.rsAsk?`<div class="note bad">${esc(tname(G.user))} 단장직에서 물러납니다. 되돌릴 수 없습니다.</div><div class="row"><button class="btn danger" data-a="resignGo">사임합니다</button><button class="btn" data-a="resignAsk">취소</button></div>`:'<button class="btn" data-a="resignAsk">단장직 사임</button>'}`);
  const expC=expGmCanCancel()?csec('창단 단장 내정',`<p class="small">${esc(tfull(G.exp))} 창단 단장으로 가기로 했습니다. 한국시리즈가 끝난 다음 날 부임${G.unemp?'합니다':`하고, ${esc(tname(G.user))}을(를) 떠납니다`}.</p><p class="small muted">부임한 뒤에는 되돌릴 수 없습니다.</p><button class="btn" data-a="expGmCancel">창단 단장 수락 취소</button>`):''; /* 카페 11-17: 잘못 누른 수락을 부임 전에 되돌린다 */
  const tb=G.unemp?'':`<section class="card me-tb"><div class="row between"><div><h2 class="sec">내가 꾸린 팀</h2><p class="small muted">순위 변화, 지금 선수단이 어디서 왔는지, 내가 데려온 핵심 선수</p></div><button class="btn small" data-a="go" data-v="club:build">크게 보기</button></div><div class="me-tb-b">${(()=>{ try{ return teamBuildView(); }catch(e){ return ""; } })()}</div></section>`; /* owner 12-01 디자인 점검: 버튼만 있는 카드가 빈 칸으로 늘어나 있었다. 내용을 바로 보여 준다 */
  const jobs=gmJobsCard(); /* 12-16: out of a job the board comes right after the profile */
  return head+(G.unemp?jobs:'')+ovgmCareerCard()+ovcReputationCard()+expC+tb+personalLifeView()+card+(G.unemp?'':jobs)+(()=>{ try{ return relMeCard(); }catch(e){ return ''; } })()+stints+lgMeCard()+gmSuccView()+quit; }
/* 단장 세대 교체와 단장 계보(100년 플레이) */
/* 전임 단장 상세: 시즌별 성적과 거친 구단(계보에 남긴 기록). 예전 저장의 계보는 요약만 있다 */
function gmLineDetail(x){ const S=(x.seasL||[]).slice().sort((a,b)=>a.y-b.y), T=(x.stintL||[]);
  if(!S.length&&!T.length)return x.w!=null?`<div class="small muted">${x.w}승 ${x.l}패${x.n?` · ${x.n}시즌`:''}</div>`:'';
  const w=x.w??S.reduce((a,r)=>a+(r.w||0),0), l=x.l??S.reduce((a,r)=>a+(r.l||0),0), ties=x.t??S.reduce((a,r)=>a+(r.t||0),0);
  return `<details class="gml-d"><summary class="small">통산 ${w}승 ${l}패${ties?` ${ties}무`:''}${w+l?` (승률 ${(w/(w+l)).toFixed(3).replace(/^0/,'')})`:''} · 시즌별 기록</summary>${S.length?`<div class="tw"><table class="sqt"><thead><tr><th>시즌</th><th>구단</th><th>승-패</th><th>순위</th><th>가을</th></tr></thead><tbody>${S.map(r=>`<tr><td class="num">${r.y}</td><td>${team(r.tid)?gmHistoryClub(r.tid,r.y,12):'-'}</td><td class="num">${r.w||0}-${r.l||0}${r.t?`-${r.t}`:''}</td><td class="num">${r.rank??'-'}</td><td>${r.ch===1?'<b>우승</b>':r.ch===2?'준우승':''}</td></tr>`).join('')}</tbody></table></div>`:''}${T.length?`<p class="small muted">거친 구단: ${T.map(t=>`${team(t.tid)?esc(tshort(t.tid,t.y1??t.y0)):'-'} ${t.y0}~${t.y1}${t.how?` (${esc(t.how)})`:''}`).join(' · ')}</p>`:''}${x.earn?`<p class="small muted">단장 보수 누적 ${money(x.earn)}</p>`:''}</details>`; }
function gmSuccView(){ const L=(G.gmLine||[]).slice().reverse(); const a=meAge(); const can=!G.gameOver&&G.gmP&&G.user!=null;
  const line=L.length?`<div class="tw"><table><thead><tr><th>대</th><th>단장</th><th>구단</th><th>재임</th><th>우승</th></tr></thead><tbody>${L.map((x,i)=>`<tr><td>${L.length-i}대</td><td>${esc(x.name)}${x.age?` <span class="muted">(퇴임 ${x.age}세)</span>`:''}${gmLineDetail(x)}</td><td>${x.tid!=null?gmHistoryClub(x.tid,x.to,14):'-'}</td><td>${x.from}~${x.to}</td><td>${x.champ?`<b>${x.champ}회</b>`:'-'}</td></tr>`).join('')}<tr class="me"><td>${L.length+1}대</td><td><b>${esc(G.gmP?.name||'')}</b> <span class="muted">(지금)</span></td><td>${!G.unemp&&G.user!=null?badge(G.user,14)+' '+esc(tshort(G.user)):'소속 없음'}</td><td>${G.gmSince??''}~</td><td></td></tr></tbody></table></div>`:'';
  if(!can)return line?csec('단장 계보',line):'';
  const off=G.unemp||period()!=='season'&&period()!=='post';
  const body=UI.gsucc?`<p class="small">후임 단장을 정합니다. ${G.unemp?'후임도 소속 구단 없이 새 제의를 기다립니다.':'선수단·시설·재정·코치진은 그대로 이어집니다.'} 명성은 새로 쌓습니다.</p>${gpForm('gmSuccGo','이 사람에게 넘기기')}<button class="btn block" data-a="gmSuccAsk" style="margin-top:6px">취소</button>`
    :`<div class="row between"><p class="small muted">${a!=null?`지금 ${a}세${G.gmP.ageFix!=null?'(나이 고정)':''}. `:''}정년 없음 · 원할 때 후임을 정해 물러납니다.${G.unemp?' 후임도 소속 없이 시작.':off?'':' 시즌이 끝난 뒤 가능.'}</p><button class="btn small${a>=GM_SUCC_ASK?' primary':''}" data-a="gmSuccAsk"${off?'':' disabled'}>후임에게 넘기기</button></div><div class="row between"><p class="small muted">${G.gmP.ageFix!=null?'나이가 멈춰 있습니다. 끄면 이 나이부터 다시 한 살씩 먹습니다.':'켜면 지금 나이에서 더 먹지 않습니다.'}</p><button class="btn small" data-a="gmAgeFix">${G.gmP.ageFix!=null?'나이 고정 끄기':'나이 고정 켜기'}</button></div>`;
  return csec('세대 교체 · 단장 계보',body+line); }
Object.assign(A,{
  gmAgeFix(){ gmAgeFixToggle(); save(); render(); },
  fdPk(v){ UI.fdPk=+v; UI.fdNeed=false; render(); if(UI.fdTid!=null)document.querySelector('.fdgo')?.scrollIntoView({block:'nearest'}); }, /* 구단을 먼저 골랐으면 '다음' 단추가 보이게 */
  fdGo(){ const why=fdGoWhy(); if(why){ if(UI.fdTid==null){ toast(why); document.querySelector('.tpg')?.scrollIntoView({block:'start'}); } else { UI.fdNeed=true; render(); document.querySelector('.fdpk')?.scrollIntoView({block:'start'}); } return; } A.start(UI.fdTid); },
  fdStr(v){ UI.fdStr=+v?1:0; render(); },
  scHomeAuto(){ toast(scHomeAuto()); save(); render(); },
  facRefurb(v){ const e=facRefurb(v); toast(e||'보수 공사를 마쳤습니다. 연식을 새로 셉니다.'); if(!e)save(); render(); },
  fenceD(v){ const [k,x]=String(v).split(':'); UI.fenceD=UI.fenceD||{}; UI.fenceD[k]=+x; UI.fenceMsg=''; render(); },
  fenceReset(){ UI.fenceD={}; UI.fenceMsg=''; render(); },
  fenceGo(){ const e=fenceSet(fenceTarget(G.user)); UI.fenceMsg=e||'담장 공사를 마쳤습니다. 다음 경기부터 반영됩니다.'; UI.fenceOk=!e; if(!e){ UI.fenceD={}; save(); } render(); },
  start(v){ UI.ovgmPick=null;UI.freePick=null;if(UI.smode!=='take'){ UI.fdTid=+v; if(typeof FD_SLOT!=='undefined'&&!UI.fdPk&&!UI.worldErr){ UI.fdNeed=true; render(); document.querySelector('.fdpk')?.scrollIntoView({block:'start'}); return; } } /* 창단: 순번보다 구단을 먼저 눌러도 고른 것으로 남기고 순번을 묻는다(구단주 11-21: 눌러도 아무 일이 없어 보였다) */ UI.pickT=+v; UI.gp=UI.gp||gpDefault(); UI.gpMsg=''; UI.sstep='prof'; render(); window.scrollTo(0,0); },
  gpFace(){ const g=gpSync(); UI.gpSeeds=null; render(); },
  gpPick(v){ const g=gpSync(); g.face=v; delete g.mod; delete g.img; render(); },
  gpSex(v){ const g=gpSync(); g.female=v==='f'; g.face=gpPreviewFace(); delete g.mod; UI.gpSeeds=null; render(); },
  gpAge(v){ const g=gpSync(); g.age=clamp((g.age||40)+(+v),30,65); render(); },
  gpBg(v){ const g=gpSync(); g.bg=v; render(); },
  gpVoice(v){ const g=gpSync(); g.voice=g.voice===v?null:v; render(); },
  gpStart(){ const g=gpSync(); if(!g.name||g.name.length<2){ UI.gpMsg='이름을 두 글자 이상 적어 주세요.'; render(); return; } UI.gpMsg=''; if(!UI.world&&UI.worldBusy){ UI.gpWait=true; render(); return; } /* 리그를 아직 만드는 중(Worker): 눌러 둔 채로 기다렸다가 다 만들면 바로 시작(01_layout.js worldDone) */ const P={...g}; if(!UI.newSlot&&!SLOT_IDS.some(n=>!meta().slots[n])){ UI.gpMsg=`저장 슬롯 ${SLOTS}개가 모두 찼습니다. 처음 화면 → 불러오기에서 슬롯 하나를 '덮어쓰고 새 게임'으로 쓰거나 지운 뒤 다시 시작하세요. 정한 단장 정보는 남겨 둡니다.`; render(); return; } /* 슬롯이 없으면 얼굴·이름을 지우지 않고 알린다(전에는 조용히 멈추고 얼굴만 새로 뽑혔다) */
    const abroad=ovgmStartPick(), hsN=hsStartSchool(), freeLv=freeStartLv();UI.gp=null; const how={mode:UI.smode==='take'?'take':'fd',diff:UI.diff==='hard'||UI.diff==='soft'?UI.diff:'norm',easy:!!UI.easy,guide:!UI.guideNo,weak:UI.smode==='take'&&!!UI.weakS}; /* startGo가 UI.smode를 지우므로 먼저 잡아 둔다 */ UI._sgQuick=true; let ok=false; try{ ok=A.startGo(UI.pickT); }finally{ UI._sgQuick=false; } if(ok&&G){ G.gmP={...P,y0:G.year};
      if(abroad){
        const err=ovgmBegin(abroad.lg,abroad.c);
        UI.ovgmPick=null;UI.ovgmLeague='';UI.ovgmTab='main';UI.ovgmOut=0;UI.ovgmClub=null;UI.ovgmPos='all';
        UI.ovgmWinterFilter='all';UI.ovgmFortyFilter='on';UI.ovgmWhen=null;UI.ovgmSeasonPick=null;UI.ovgmUp=0;
        UI.tab='home';UI.clubExt=null;UI.clubInspect=null;UI._ibFirst=false;
        if(err)toast(err,{error:true});
      }else if(hsN){ const err=hsStartBegin(hsN); UI.it=UI.it||{}; UI.it.amhub='dir'; UI.it.hsd='fin'; UI.clubExt=null; UI.clubInspect=null; if(err)toast(err,{error:true}); } /* 12-16 HS start: 13c hsStartBegin */
      else if(freeLv){ const err=freeStartBegin(freeLv); UI.freePick=null; UI.tab='home'; UI.clubExt=null; UI.clubInspect=null; UI._ibFirst=false; if(err)toast(err,{error:true}); } /* 12-19 무직으로 시작: background applies at the first appointment (bgOnJoin) */
      else{try{ winterNameFix(); }catch(e){} gmBgApply();}
      save(); render(); try{ teleEv('gm_created',{bg:P.bg,start_team:abroad?abroad.lg+'-'+abroad.c:hsN?'hs':freeLv?'free':G.user,female:!!P.female,age:P.age,...how}); }catch(e){} } },
  gpEdit(){ UI.gpEdit=!UI.gpEdit; if(UI.gpEdit)UI.gp=G.gmP?{...G.gmP,age:meAge()||G.gmP.age}:gpDefault(); UI.gpMsg=''; render(); },
  gpSave(){ const g=gpSync(); if(!g.name||g.name.length<2){ UI.gpMsg='이름을 두 글자 이상 적어 주세요.'; render(); return; } const y0=G.gmP&&G.gmP.y0!=null?G.gmP.y0:G.year; const age=G.gmP?G.gmP.age:g.age; /* 취임한 단장은 나이를 못 고친다: 고치면 정년을 피할 수 있었다(검수 11-09zc) */ const done=!!(G.gmP&&G.gmP.bgDone); G.gmP={...(G.gmP||{}),name:g.name,age:Math.max(25,age),bg:g.bg,voice:GMV[g.voice]?g.voice:null,female:g.female,face:g.face,mod:g.mod||null,img:g.img||null,y0,bgDone:done}; if(!done&&!ovgmJob())gmBgApply(); if(ovgmJob()){const j=ovgmJob();ovgmSlot(j.lg,j.c).n=meName();} UI.gp=null; UI.gpEdit=false; UI.gpMsg=''; save(); render(); toast('단장 정보를 저장했습니다.'); },
  gmSuccAsk(){ UI.gsucc=!UI.gsucc; UI.gp=UI.gsucc?gpDefault():null; UI.gpMsg=''; render(); },
  gmSuccGo(){ const g=gpSync(); const r=gmSucceed({...g}); if(r){ UI.gpMsg=r; render(); return; } UI.gsucc=false; UI.gp=null; save(); render(); toast(G.unemp?`${G.gmP.name} 단장으로 경력을 이어갑니다.`:`${G.gmP.name} 단장이 취임했습니다.`); },
  resignAsk(){ UI.rsAsk=!UI.rsAsk; render(); },
  resignGo(){ UI.rsAsk=false; const r=resignGM(); if(r){ toast(r); return; } save(); UI.tab='inbox'; UI.mf='all'; UI._ibFirst=true; render(); }
});

/* 설정 > 진행 방식 (A는 40_actions에서 만들어지므로 그 뒤 파일에서 붙인다) */
Object.assign(A,{ advAskTog(){ G.advAsk=!G.advAsk; save(); render(); } });

/* 드래프트 상황판(휴대폰): 맡기기 메뉴 열기·상황판 접기 */
Object.assign(A,{ tkDel(){ UI.tkDel=!(UI.tkDel??true); /* 휴대폰도 처음엔 맡기기 펼침: 지명 이탈이 휴대폰에서 더 컸다(GA 11-08) */ render(); }, tkMin(){ UI.tkMin=!(UI.tkMin??false); render(); }, tkMenu(){ UI.tkMenu=!UI.tkMenu; render(); } });

/* 사진 축소: 한 번에 줄이면 PC 큰 사진에서 계단·깨짐이 생긴다(카페 11-15). 절반씩 여러 번 줄이고 384px로 저장 */
const IMG_OUT=384;
function imgDown(im,sx,sy,sw,sh,out){ let cw=sw, ch=sh, src=im, ox=sx, oy=sy; while(cw/2>=out*1.2&&ch/2>=out*1.2){ const t=document.createElement('canvas'); t.width=Math.round(cw/2); t.height=Math.round(ch/2); const g=t.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(src,ox,oy,cw,ch,0,0,t.width,t.height); src=t; ox=0; oy=0; cw=t.width; ch=t.height; } return {src,x:ox,y:oy,w:cw,h:ch}; }
function imgEnc(c){ let u=''; try{ u=c.toDataURL('image/webp',.9); }catch(e){} return /^data:image\/webp/.test(u)?u:c.toDataURL('image/jpeg',.9); }
/* 단장 사진을 갤러리에서(사용자 요청 11-05). 파일을 고르면 자르기 단계(71b_photo_edit.js)를 거쳐 384px로 저장한다. 서버로 보내지 않는다 */
Object.assign(A,{ gpImgDel(){ const g=gpSync(); delete g.img; render(); }, meImgDel(){ if(G&&G.gmP){ delete G.gmP.img; save(); render(); } } });

/* 모든 선수·인물 사진을 갤러리 사진으로(사용자 요청 11-06). 이 기기의 저장에만 넣는다(256px JPEG 약 15KB) */
function cimgBtns(k){ return typeof phPen==='function'?phPen(k):''; } /* 사진 옆 연필 버튼 하나로 바꿨다(사용자 11-16). 갤러리·자르기·원래대로·비서 템플릿은 그 버튼이 여는 창에서(71b_photo_edit.js) */
Object.assign(A,{ cimgDel(v){ if(G&&(G.cimg||patchImage(v))){ patchImageSet(v,null); if(G.cimg)delete G.cimg[v]; if(G.cimgO)delete G.cimgO[v]; save(); render(); try{ renderSheet(); }catch(e){} if(typeof phRefresh==='function')phRefresh(); } } });
/* 파일 선택 대리(카페 11-14 PC 사진 무반응): 파일 창이 열린 동안 화면이 다시 그려지면 원래 입력칸이 문서에서 빠져 change가 document까지 오지 않는다.
   앱 화면 밖(body 끝)에 복제한 입력칸으로 파일을 받아 같은 처리로 넘긴다 */
if(typeof document!=='undefined'&&!window._fileProxy){ window._fileProxy=1; document.addEventListener('click',e=>{ const el=e.target; if(!el||!el.matches||!el.matches('input[type=file]')||el.dataset.proxy||!el.closest('#app,#sheet'))return;
  e.preventDefault(); let box=document.getElementById('file-proxy'); if(!box){ box=document.createElement('div'); box.id='file-proxy'; box.hidden=true; document.body.appendChild(box); } box.textContent='';
  const c=el.cloneNode(false); c.dataset.proxy='1'; c.value=''; box.appendChild(c); c.click(); },true); }
