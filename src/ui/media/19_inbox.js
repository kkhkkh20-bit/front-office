/* ---------- 소식함 페이지: 왼쪽 목록, 오른쪽 본문이 이어지는 피드 ---------- */
/* ---------- 소식함(FM 수신함 구조): 분류 탭 · 왼쪽 목록(보낸 사람/제목/날짜) · 오른쪽 본문 ----------
   목록은 한 줄 요약만, 본문은 한 통만 펼친다. 모바일은 목록 → 눌러서 본문 → '목록' 버튼으로 돌아온다 */
const IB_KIND={squad:'부상 복귀 회복 부하 선수 감독 엔트리 결정 육성 캠프 병역 의무 코치 연수 면담 경기 bat boost',move:'트레이드 FA fa 외국인 용병 아시아 연봉 드래프트 스카우트 스토브리그',club:'구단주 재정 시설 구장 스폰서 스태프 전력분석 분석 운영 결재 일정 월간 업무 결산 새해 취임 체험판 일반',media:'언론 기록 OB 경력 포스트시즌'};
const IB_CAT=[['all','전체'],['task','확인할 소식'],['squad','선수단'],['tactics','전술'],['move','이적·계약'],['club','구단 운영'],['media','언론·기록'],['minutes','회의록']];
const IB_CATS={all:'전체',task:'확인',squad:'선수단',tactics:'전술',move:'이적',club:'운영',media:'언론',minutes:'회의록',hs:'고교'}; /* 휴대폰 탭 이름(한 줄에 다 들어가게) */
/* cafe 12-06h: while running a high-school program, a 고교 야구부 tab (mail sent by any high school). Empty -> stays on the tab with links to the school pages */
const ibHsOn=()=>typeof hsDir==='function'&&!!hsDir();
const ibCatL=()=>ibHsOn()?[IB_CAT[0],['hs','고교 야구부'],...IB_CAT.slice(1)]:IB_CAT; /* second, so it shows on phones without scrolling the tab row */
const ibFs=()=>ibCatL().map(c=>c[0]);
const ibHsMail=m=>!!(G.schools&&m&&G.schools[m.from]);
function ibCat(m){ if(m.gpBrief)return 'tactics'; if(m.kind==='회의록')return 'minutes'; for(const k in IB_KIND)if(IB_KIND[k].split(' ').includes(m.kind))return k; return 'club'; }
const IB_CATN={squad:'선수단',tactics:'전술',move:'이적·계약',club:'구단 운영',media:'언론·기록',minutes:'회의록'};
/* 경기 ID로 연결한 결과 통지와, 옛 저장의 해당 KS 우승 통지만 중계 뒤로 미룬다. */
function ibSpoiled(m){const g=spoilG();if(!g||!m)return false;if(gpBriefHeld(m,g))return true;if(m.sgid!=null)return m.sgid===g.gid;
  return m.kind==='포스트시즌'&&m.day===g.day&&/한국시리즈.*차전/.test(g.kind||'')&&!!G.ps?.done&&[g.home,g.away].includes(G.ps.champ)&&/한국시리즈 우승을 차지했습니다/.test(m.body||'');}
/* 이미 처리된 일인가: 결정(이벤트)이 끝났거나, 소식이 알린 상황이 해결됐으면 '처리됨'. 안 읽음 표시는 그대로 두고 '확인할 소식'에서만 뺀다 */
const mailDoneShow=m=>(m.imp||m.kind==='업무'||m.kind==='결정'||(m.acts&&m.acts.length>0)||!!m.oid)&&mailDone(m);
/* 완료는 구단/시즌의 새 업무와 분리해 보존한다. 읽음 처리는 기존 인터뷰 규칙만 따른다. */
function ibAutoRead(){ for(const m of (G.mail||[])){const st=mailStatus(m);if(st&&!m.closed&&st.text!==MAIL_CLUB_TXT)m.closed=st;if(!m.read&&/^\[인터뷰 요청\]/.test(m.subj)&&st)m.read=true;} }
function mailDone(m){return !!mailStatus(m);}
/* Visibly unread (cafe 11-28 마스터쉐프: a finished January agent report reappeared in the unread group in May). A finished mail with buttons
   (the matter was handled elsewhere, e.g. in the FA room) is drawn as read by mailRow (fin); pinning, counts, the unread filter and space/unread-go
   use the same rule so a handled old mail never resurfaces as unread. The read flag itself is untouched (UI only). */
const ibFin=m=>mailDone(m)&&((m.acts||[]).length>0||!!m.oid||/^\[인터뷰 요청\]/.test(m.subj));
const ibUnr=m=>!m.read&&!ibFin(m);
/* 결정할 일: 읽었어도 수락·거절·선택하기 전까지 남는 일(트레이드 제안·결정 이벤트·인터뷰). 마감일 */
const ibSpon=m=>/^스폰서 제안/.test(m.subj||'')?((G.spon&&G.spon.off)||[]).filter(x=>(m.ctx&&m.ctx.spon?m.ctx.spon.includes(x.id):x.day===(m.day0??m.day))&&x.exp>=G.day):null; /* 마감일 당일까지 수락할 수 있다(sponAccept와 같은 기준, 검수 11-09za) */ /* 기한 있는 기회(사용자 피드백 11-05): 3주 안에 답하지 않으면 사라지는 스폰서 제안 */
function ibDecide(m){ if(mailDone(m))return false; { const sp=ibSpon(m); if(sp)return sp.length>0; } if(m.oid)return (G.offers||[]).some(o=>o.id===m.oid); if(/^\[인터뷰 요청\]/.test(m.subj))return !!(G.iv&&!G.iv.done&&m.day>=G.iv.day); return (m.acts||[]).some(a=>a.a==='evPick'||(IB_ANS.has(a.a)&&!mailActionStatus(m,a))); }
/* 읽어도 답할 때까지 남는 기한 있는 제안: 직원·코치 영입 제안, 단장직 제의(검수 11-09za) */
const IB_ANS=new Set(['stKeep','stLet','cmKeep','cmLet','jobYes','jobNo','sntYes','sntNo']);
function ibAnsDue(m){ const a=(m.acts||[]).find(x=>IB_ANS.has(x.a)); if(!a)return null; const id=String(a.v).split(':')[0], c=m.ctx||{};
  if(a.a.startsWith('snt'))return KD(1,24)>=G.day?KD(1,24):dnum(G.year+1,1,24); /* sign-and-trade ask: answer before the FA market closes */
  if(a.a[0]==='s'){ const r=(G.stRaid||[]).find(x=>x.id===id&&(c.raid==null||x.exp===c.raid)); return r?r.exp:null; }
  if(a.a[0]==='c')return +String(a.v).split(':')[2]||null;
  const j=jobMailOffer(m,a); return j&&!j.done?j.exp-1:null; } /* 단장직 제의는 기한 전날까지 답할 수 있다 */
function ibDue(m){ { const sp=ibSpon(m); if(sp&&sp.length)return Math.min(...sp.map(x=>x.exp)); } if(m.oid){ const o=(G.offers||[]).find(x=>x.id===m.oid); return o&&o.exp!=null?o.exp:null; } if(/^\[인터뷰 요청\]/.test(m.subj))return G.iv?G.iv.exp:null; const a=(m.acts||[]).find(x=>x.a==='evPick'); if(a){ const e=(G.evs||[]).find(x=>x.id===String(a.v).split(':')[0]); return e&&!evCanLate(e)?e.exp:null; } return ibAnsDue(m); }
function ibDecideList(){ return G.mail.filter(m=>!ibSpoiled(m)&&ibDecide(m)).sort((a,b)=>(ibDue(a)??1e9)-(ibDue(b)??1e9)); } /* 마감 빠른 순 */
function mailEvPick(m){ const a=(m.acts||[]).find(x=>x.a==='evPick'),e=(G.evs||[]).find(x=>x.mid===m.id)||(a&&(G.evs||[]).find(x=>x.id===String(a.v).split(':')[0])); return e&&e.pick!=null&&e.opts[e.pick]?` · "${evChoiceLabel(e,e.pick)}"${e.auto?'(기본안)':''}`:''; }
/* 처리할 일: 결재·제안처럼 답이 필요한 소식(이미 끝난 일은 뺀다) */
function ibTask(m){ if(mailDone(m))return false; if(m.oid)return (G.offers||[]).some(o=>o.id===m.oid); /* 살아 있는 트레이드 제안 */
  if(/^\[인터뷰 요청\]/.test(m.subj))return !!(G.iv&&!G.iv.done&&m.day>=G.iv.day); /* 아직 응하지 않은 인터뷰 */
  return m.imp&&!m.read&&stopOn(m)&&!(m.kind==='트레이드'&&/원한다/.test(m.subj)); } /* 현재 중단 설정에 해당하는 결재·중요 소식 */
function ibDailyRows(archive=false){
  const events=new Map((G.evlog||[]).map(e=>[e.id,e.d]));
  const dates=new Map((G.evs||[]).filter(e=>e.done&&(e.deleg||e.medDeleg)&&events.has(e.id)).map(e=>[e.mid,events.get(e.id)]));
  const mails=archive?mailAllList():G.mail;
  return mailDailyRows(mails.filter(m=>!ibSpoiled(m)),dates);
}
function ibEntry(id){
  const original=mailById(id);
  if(original&&(!mailWasDelegated(original)||mailImportance(original)==='important'))return original;
  return ibDailyRows(true).find(m=>m.id===id||m.items?.some(x=>x.id===id))||original;
}
function ibMarkRead(m){
  if(m.items)for(const x of m.items)x.read=true;
  else m.read=true;
  ibReadDup(m.id);
}
// Opening a row marks it read before the list is rebuilt. A filter on
// unread items would immediately hide the article, even the last one.
function ibRevealMail(m){
  ibMarkRead(m);
  if(!mailFilter(ibFilterKey()).some(x=>x.id===m.id)){
    UI.mf='all'; UI.mfPriority='all';
  }
  if(UI.mfFrom&&UI.mfFrom!==m.from)UI.mfFrom=null;
  UI.mfUnread=false;
}
function ibPriorityKey(){ return Object.hasOwn(MAIL_IMPORTANCE,UI.mfPriority)?UI.mfPriority:'all'; }
function mailFilter(f){
  const priority=ibPriorityKey();
  return ibDailyRows(f==='all'||f==='minutes').filter(m=>
    (priority==='all'||mailImportance(m)===priority)&&
    (f==='all'||((!m.injArchived||mailImportance(m)==='important')&&
      (f==='default'||(f==='task'?(ibTask(m)||ibMust(m)):f==='unread'?ibUnr(m):f==='player'?typeof m.face==='number':f==='hs'?ibHsMail(m):ibCat(m)===f)))));
}
function ibImportantUnread(){
  return G.mail.filter(m=>!ibSpoiled(m)&&ibUnr(m)&&mailImportance(m)==='important').length;
}
function ibPriorityRow(){
  const current=ibPriorityKey(), options=[['all','전체'],...Object.entries(MAIL_IMPORTANCE)];
  return `<div class="ibx-priority ui-tools"><span class="ibx-pl">중요도</span><div class="seg" role="group" aria-label="소식 중요도">${options.map(([key,label])=>`<button type="button" data-a="mfPriority" data-v="${key}" class="${current===key?'on':''}" aria-pressed="${current===key}">${label}</button>`).join('')}</div><button type="button" class="btn small" data-a="readReference">참고 모두 읽음</button></div>`;
}
function ibPriorityPill(m){
  const level=mailImportance(m);
  return `<span class="pill${level==='important'?' warn':''} ib-priority-label">${MAIL_IMPORTANCE[level]}</span>`;
}
function ibSummaryCard(m,nav){
  return `<article class="ibm mfc" id="m-${m.id}" data-mid="${m.id}">
    <header class="ibm-h"><div class="ibm-t"><div class="ibm-from"><b>운영팀</b>${ibPriorityPill(m)}</div><h2 class="ibm-s">${esc(m.subj)}</h2><div class="ibm-d">${dsh(m.day)}</div></div>${nav||''}</header>
    <ul class="ibx-summary-items">${m.items.map(item=>{
      const detail=(item.body||'').split('\n').filter(Boolean);
      const decision=detail.findIndex(line=>line.startsWith('[결정]'));
      const first=(decision>=0?detail[decision]:detail[0])||item.subj;
      const links=(item.acts||[]).map((a,i)=>({a,i})).filter(({a})=>['go','goWork','player','teamMeetingOpen'].includes(a.a)&&!a.done);
      const primary=links.map(({a,i})=>mailActionHTML(item,a,i,true)).join('')||
        `<button type="button" class="btn small" data-a="ibDigestLink" data-v="${esc(item.id)}">${G.players[item.ref??item.face]?'선수 보기':'업무 권한'}</button>`;
      return `<li><b>${esc(item.from)} · ${esc(item.subj)}</b>${first!==item.subj?`<p>${esc(first)}</p>`:''}
        ${detail.length>1?`<details><summary>처리 내용</summary>${detail.map(line=>`<p>${esc(line)}</p>`).join('')}</details>`:''}
        <div class="ibm-acts">${primary}</div>${delegUndoHTML(item)}</li>`;
    }).join('')}</ul></article>`;
}
function ibDay(d){ const k=G.day-d; if(k===0)return '오늘'; if(k===1)return '어제'; return `${dmd(d)} (${WD[dobj(d).w]})`; }
/* 제목이 본문 첫 문장을 그대로 잘라 만든 경우(stop·note) 본문에서 겹치는 부분을 덜어 낸다 */
function ibSplit(m){ let subj=m.subj, L=m.body.split('\n').filter(Boolean); const s0=subj.replace(/…$/,''); if(L.length&&L[0].startsWith(s0)){
    if(subj.endsWith('…')){ const i=L[0].search(/[.!?](\s|$)/); subj=i>0&&i<90?L[0].slice(0,i):L[0].length<=90?L[0].replace(/[.]$/,''):subj; }
    const rest=L[0].slice(subj.replace(/…$/,'').length).replace(/^[.!?]\s*/,'').trim(); if(!subj.endsWith('…')&&L[0].startsWith(subj)){ if(rest)L[0]=rest; else L.shift(); } } /* 제목을 펼치지 못해 잘린 채(…)면 본문은 그대로 둔다: 잘린 앞부분만 덜어 내면 단어가 반토막 났다(겨울 리뷰 12-02) */
  return {subj,L}; }
const warnLive=m=>!!m.warn&&!mailDone(m)&&G.day<=m.day+1; /* '내일까지' 경고는 그날·다음 날만. 이미 처리됐으면 지운다 */
/* 경고를 띄운 뒤 날이 바뀌어도 실제 마감까지 남은 날로 표시(검수 11-09z) */
function warnToday(m){ const e=(G.evs||[]).find(x=>!x.done&&(x.mid===m.id||(m.acts||[]).some(a=>a.a==='evPick'&&String(a.v).split(':')[0]===String(x.id)))); return (e&&e.exp!=null?e.exp:m.day+(/^내일/.test(m.warn)?1:0))<=G.day; }
const warnTxt=m=>warnToday(m)?m.warn.replace(/^내일까지/,'오늘까지'):m.warn;
function mailRow(m,cur){ const fin=mailDone(m)&&((m.acts||[]).length>0||!!m.oid||/^\[인터뷰 요청\]/.test(m.subj)); /* 끝난 인터뷰·결정: 참여한 일이라 강조하지 않는다 */ const need=!fin&&ibTask(m)&&!m.read; return `<button class="ibr${m.read||fin?'':' unread'}${need?' need':''}${fin?' fin':''}${cur?' cur':''}" data-a="mailJump" data-v="${m.id}" data-mid="${m.id}">${senderAv(m)}<span class="ibr-m"><span class="ibr-top"><b class="ibr-from">${esc(m.from)}</b>${ibPriorityPill(m)}${warnLive(m)?`<span class="ibr-tag">기한 ${warnToday(m)?'오늘':'내일'}</span>`:ibDecide(m)&&m.read?`<span class="ibr-tag">검토 중${ibDue(m)!=null?' · D-'+Math.max(0,ibDue(m)-G.day):''}</span>`:ibTask(m)?'<span class="ibr-tag">확인</span>':mailDoneShow(m)?`<span class="ibr-tag done">${mailStatus(m).label}</span>`:''}<span class="ibr-d">${dsh(m.day)}</span></span><span class="ibr-s">${esc(m.subj)}</span></span></button>`; }
function mailCard(m,nav){
  if(m.items)return ibSummaryCard(m,nav);
  if(ibSpoiled(m))return '<p class="small muted">이 경기의 중계를 마친 뒤 확인할 수 있습니다.</p>';
  if(/스페이스바|1경기 진행/.test(m.body||''))m={...m,body:devTxt(m.body)}; /* 비서 안내: 터치 기기엔 키보드 안내 대신 버튼 이름, 옛 '1경기 진행'은 실제 버튼 이름으로(플레이테스트 4 #9) */
  /* 이전 저장의 방문 소식도 장소 이동을 요구하지 않는 안내로 표시한다. 원본·행동 인덱스는 유지한다. */
  if(m.subj.includes('감독이 단장실에 들렀습니다'))m={...m,body:m.body.replace('더 이야기하려면 감독실로 가세요.','더 이야기를 나누려면 감독과 면담하세요.'),acts:(m.acts||[]).map(a=>a.a==='meetOpen'&&a.l==='감독실 들어가기'?{...a,l:'감독과 면담하기'}:a)};
  const o=m.oid&&(G.offers||[]).find(x=>x.id===m.oid); const dup=(UI._ibDup||{})[m.id]; const {subj,L:L0}=ibSplit(m);
  const fth=fanMailThread(m);
  /* 팬 게시판 소식: 댓글은 아래 게시판 블록에만 보여 준다(본문에 같은 댓글을 글로 한 번 더 쓰지 않는다) */
  const link=ibStarMail(m)?.link||fanMailLink(m,fth);
  const L=fth?L0.filter(t=>!/^댓글 분위기:/.test(t)&&!/\(추천 [\d,]+\)$/.test(t)):L0;
  const mOpenAct=(m.acts||[]).some(a=>!a.done)&&!mailDone(m); /* 고를 일이 남은 소식은 선택지 효과 설명까지 접지 않고 다 보여 준다(플레이테스트 4 #10) */ const status=mailStatus(m); const doneA=(m.acts||[]).filter(a=>a.done&&a.res); const mFull=doneA.length>0||/\n\[(결정|종료)\] /.test(m.body||''); /* 결정 직후 결과(설득 실패·이적 등)가 '자세히' 안에 숨지 않게 전부 펼친다(사용자 피드백 11-05) */ const acts=(m.acts||[]).filter(a=>!(o&&!status&&a.a==='goWork')&&!(m.injR&&a.a==='evPick')&&!(a.a==='teamMeetingOpen'&&!G.teamMeetings?.[a.v])); /* 12-06i: injury mail buttons live on the treatment cards */
  const finM=mailDone(m)&&((m.acts||[]).length>0||!!m.oid||/^\[인터뷰 요청\]/.test(m.subj)); return `<article class="ibm mfc${m.read||finM?' rdm':' unread'}" id="m-${m.id}" data-mid="${m.id}">
    <header class="ibm-h">${phWrap(senderAv(m),senderPhotoKey(m))}<div class="ibm-t"><div class="ibm-from"><b>${esc(m.from)}</b>${ibPriorityPill(m)}${ibTask(m)?'<span class="pill warn">확인할 소식</span>':mailDoneShow(m)?`<span class="pill">${esc(status.label)}</span>`:''}</div><h2 class="ibm-s">${link(subj)}</h2><div class="ibm-d">${G.year===dobj(m.day).y?'':dobj(m.day).y+'년 '}${dmd(m.day)} ${WD[dobj(m.day).w]}요일${m.day0!=null&&m.day0!==m.day?` · 처음 받은 날 ${dmd(m.day0)}`:''}${dup?` · 같은 소식 ${dup.length+1}건을 묶었습니다`:''}</div></div>${nav||''}</header>${mailScene(m)}
    ${status?`<div class="note ibm-status" role="status"><b>${esc(status.label)}</b><span>${esc(status.text)}${mailEvPick(m)} 아래는 받았던 당시 내용입니다.</span></div>`:warnLive(m)?`<div class="note warn ibm-warn">기한 임박: ${esc(warnTxt(m))}</div>`:''}
    ${m.gpBrief?.rows?gpBriefHTML(m.gpBrief,m):m.injR&&typeof injMailHTML==='function'?injMailHTML(m):L.length?`<div class="mailbody">${(L.length>4&&!mFull&&!mOpenAct?L.slice(0,2):L).map(t=>`<p>${link(t)}</p>`).join('')}${L.length>4&&!mFull&&!mOpenAct?`<details class="mfold" data-k="mf:${m.id}" ${UI.open['mf:'+m.id]?'open':''}><summary>자세히 (${L.length-2}줄 더)</summary>${L.slice(2).map(t=>`<p>${link(t)}</p>`).join('')}</details>`:''}</div>`:''}
    ${fth?`<div class="ibm-fth"><div class="small muted">댓글 ${fth.cm.length}개${(()=>{ try{ return ` · 분위기: ${fpMood(fth.cm)}`; }catch(e){ return ''; } })()}</div><div class="fcms">${fanCommentsHTML(fth.cm,link,fth.d)}</div></div>`:''}
    ${m.rv?rvActsH(m):''}
    ${doneA.length?`<div class="ibm-res">${doneA.map(a=>`<p class="note good small">${esc(a.res)}</p>`).join('')}</div>`:''}${delegUndoHTML(m)}${(()=>{ const H=handOffActs(m); return acts.length||H.b?`<div class="ibm-acts">${acts.map(a=>mailActionHTML(m,a,m.acts.indexOf(a),false,fth)).join('')}${H.b}${H.d}</div>`:''; })()}
    ${o&&!status?offerOne(o):m.oid?'<p class="small muted"><span class="pill">끝난 제안</span> 이미 답했거나 기한이 지났습니다.</p>':''}</article>`; }
/* Progress controls still use pending actions, independently of the inbox badge. */
const mailNeeds=m=>ibMust(m);
/* ===== 소식함 =====
 - 맨 위 '안 읽은 소식' 묶음: 안 읽은 소식을 확인할 소식부터, 같은 종류 안에서는 최신부터. 읽어도 그날(또는 소식함을 다시 열 때)까지는 그 자리에 둔다(읽는 중에 목록이 움직이지 않게).
 - 그 아래는 최신 날짜부터 날짜별로 묶는다. 날짜 머리를 누르면 그 날짜를 접고 편다.
 - 접기는 단장만 한다. 시간이 지났다고 저절로 접거나 읽음 처리하지 않는다. 접힌 날짜에 안 읽은 소식이 있으면 머리에 표시된다.
 - 저절로 소식을 골라 열지 않는다(고른 것만 읽음). 날짜가 바뀌어도 보던 위치를 지킨다.
 - 스페이스바(와 '계속' 버튼): 화면 위에서부터 안 읽은 소식을 연다(확인할 소식 먼저). 다 읽었으면 진행한다. */
/* 보낸이·읽지 않음 필터(카페 11-19): 분류 탭 아래 칩. 화면 상태(UI)로만 두고 저장하지 않는다. 보낸이 칩은 지금 분류에 있는 보낸이를 많은 순으로 */
function ibFromList(f){ const n={}; for(const m of mailFilter(f))n[m.from]=(n[m.from]||0)+1; return Object.keys(n).sort((a,b)=>n[b]-n[a]||a.localeCompare(b,'ko')).map(k=>[k,n[k]]); }
function ibSub(f,list){ const F=UI.mfFrom; if(F&&list.length&&!list.some(m=>m.from===F))UI.mfFrom=null; /* 분류를 바꿔 그 보낸이가 없으면 필터를 푼다 */
  return list.filter(m=>(!UI.mfFrom||m.from===UI.mfFrom)&&(!UI.mfUnread||ibUnr(m))); }
function ibFromChips(f){ const L=ibFromList(f); if(!L.length)return ''; const top=L.slice(0,10), cur=UI.mfFrom;
  if(fmOn()&&ibWide())return `<span class="ibx-fsel"><select data-a="mfFrom" aria-label="보낸이 필터"><option value=""${cur?'':' selected'}>모든 보낸이</option>${top.map(([k,n])=>`<option value="${esc(k)}"${cur===k?' selected':''}>${esc(k)} ${n}</option>`).join('')}${cur&&!top.some(x=>x[0]===cur)?`<option value="${esc(cur)}" selected>${esc(cur)}</option>`:''}</select><button data-a="mfUnread" class="lnk ibx-unread-only ${UI.mfUnread?'on':''}" aria-pressed="${!!UI.mfUnread}">${UI.mfUnread?'읽지 않음만 ✓':'읽지 않음만'}</button></span>`; /* owner 12-03 (보낸이 필터가 한 줄을 차지): PC = a select on the shell tab row (01b fmHoistTabs moves .ibx-bar there) */
  /* 카페 11-20: 보낸이 칩이 화면을 많이 차지해 지저분했다. 기본은 한 줄로 접고, 펼치면 칩(펼침 상태는 화면 상태 UI.mfOpen) */
  const sum=`<summary class="ibx-fsum small">보낸이 필터 · <b>${esc(cur||'전체')}</b>${UI.mfUnread?' · 안 읽음만':''}</summary>`;
  return `<details class="ibx-fwrap"${UI.mfOpen?' open':''} ontoggle="UI.mfOpen=this.open">${sum}<div class="chips ibx-from" role="group" aria-label="보낸이·읽음 필터"><button data-a="mfFrom" data-v="" class="${cur?'':'on'}">모든 보낸이</button>${top.map(([k,n])=>`<button data-a="mfFrom" data-v="${esc(k)}" class="${cur===k?'on':''}">${esc(k)}<i>${n}</i></button>`).join('')}${cur&&!top.some(x=>x[0]===cur)?`<button data-a="mfFrom" data-v="${esc(cur)}" class="on">${esc(cur)}</button>`:''}<span class="ibx-fsep"></span><button data-a="mfUnread" class="ibx-unread-only ${UI.mfUnread?'on':''}" aria-pressed="${!!UI.mfUnread}">읽지 않음만</button></div></details>`; }
function ibList(f){ let list=ibSub(f,mailFilter(f)); const seen={}; UI._ibDup={}; const keep=UI.mailFocus||UI.ibSel||UI.ibOpen;
  list=list.filter(m=>{ if(m.oid||(m.acts&&m.acts.length&&!m.read)||m.id===keep||ibDecide(m)||(m.acts&&m.acts.length&&!mailDone(m)))return true; /* 진행 중인 일은 같은 제목이어도 따로(검수 11-07) */ const k=m.from+'|'+m.subj+'|'+m.body; if(seen[k]!=null){ (UI._ibDup[seen[k]]=UI._ibDup[seen[k]]||[]).push(m.id); return false; } seen[k]=m.id; return true; });
  return list; } /* G.mail은 새 소식이 앞: 화면도 최신부터 */
function contSub(def){ const n=ibNeedList().length; return n?`확인할 소식 ${n}건`:def; }
/* 반드시 확인할 소식: 살아 있는 결정·제안·인터뷰와 중단 설정에 해당하는 중요 소식. 안내 버튼만 있는 소식은 넣지 않는다. */
const ibMust=m=>!ibSpoiled(m)&&!mailDone(m)&&stopOn(m)&&((!m.read&&ibTask(m))||ibDecide(m)); /* 결정할 일은 읽기만 해서는 빠지지 않는다(검수 11-07) */
function ibNeedList(){ return G.mail.filter(ibMust); } /* 최신부터(화면 순서) */
/* 스페이스바·'안 읽음'이 여는 순서: 확인할 소식 먼저, 그다음 나머지 안 읽은 소식(각각 최신부터) = 화면 맨 위 묶음 순서 */
function ibUnreadOrder(){ const u=ibDailyRows().filter(ibUnr).reverse(); return u.filter(ibMust).concat(Object.keys(MAIL_IMPORTANCE).flatMap(k=>u.filter(m=>!ibMust(m)&&mailImportance(m)===k))); } /* 묶음마다 오래된 것부터, 확인할 소식이 먼저(검수 11-07: 전체를 뒤집어 일반 소식부터 열림) */ /* 화면 맨 위 묶음의 맨 아래(가장 오래된)부터 위로 올라가며 연다 */
/* 맨 위 묶음에 고정할 소식: 지금 안 읽은 소식 + 이번에 소식함을 연 뒤(같은 날) 읽은 소식 */
function ibPinned(list){ let S=UI._ibStk; if(!S||S.day!==G.day||UI._ibFirst)S=UI._ibStk={day:G.day,g:{}};
  const levels={important:1,normal:2,reference:3};
  for(const m of list)if(ibUnr(m)&&S.g[m.id]==null)S.g[m.id]=ibMust(m)?0:levels[mailImportance(m)];
  return list.filter(m=>S.g[m.id]!=null).sort((a,b)=>S.g[a.id]-S.g[b.id]); }
function ibFolds(){ return G.ibFold=G.ibFold||{}; }
/* 가을야구 사다리(사용자 11-08: 포스트시즌이 메인 이벤트라 소식함에서도 계속 보인다). 라운드마다 두 팀·시리즈 전적·차전별 결과(1차전 7:3)·다음 경기 */
function ibPsLadder(){ if(!G.ps||G.ps.done||typeof bkData!=='function')return ''; try{ { const X=typeof psLg2Pub==='function'?psLg2Pub(psYearOf(G.ps)):null; if(X)return ibPsLadderLg2(X); } /* plan stage 5: two-league series */ const D=bkData(psYearOf(G.ps)); const nm={wc:'WC',spo:'준PO',po:'PO',ks:'KS'};
  const t=x=>x!=null?`${badge(x,16)}<b class="${x===G.user?'me':''}">${esc(tnick(x))}</b>`:'<b class="muted">미정</b>';
  const cols=BK_R.map(r=>{ const S=bkSeries(D,r), L=bkGames(D,r)||[], cur=!!S.c, st=S.win!=null?'종료':cur?'진행 중':'대기';
    const gs=L.map(g=>g.p?`<span class="ipl-g${g.w===G.user?' w':[g.h,g.a].includes(G.user)&&g.w!=null?' l':''}"><i>${g.i+1}차전</i>${g.w!=null?`${esc(tnick(g.w))} ${Math.max(g.p.hs,g.p.as)}:${Math.min(g.p.hs,g.p.as)}`:`무 ${g.p.hs}:${g.p.as}`}</span>`:g.st==='now'?`<span class="ipl-g nx"><i>${g.i+1}차전</i>${dobj(g.d).m}/${dobj(g.d).d} ${esc(tnick(g.h))} 홈</span>`:'').join('');
    return `<div class="ipl-c${cur?' on':''}${[S.hi,S.lo].includes(G.user)?' my':''}"><div class="ipl-h"><b>${nm[r[0]]}</b><i>${st}</i></div><div class="ipl-t">${t(S.lo)}<em>${S.wl??0}</em></div><div class="ipl-t">${t(S.hi)}<em>${S.wh??0}</em></div>${gs?`<div class="ipl-gs">${gs}</div>`:''}</div>`; }).join('<span class="ipl-ar">›</span>');
  const c=BK_R.map(r=>bkSeries(D,r).c).find(Boolean)||D.cur; const head=c&&c.round==='tb'?'순위 결정전 진행 중':c?`${ROUNDK[c.round]} ${c.gi+1}차전 예정`:'';
  return `<section class="ipl"><header><span class="eyebrow">${psYearOf(G.ps)} 가을야구</span><b>${esc(head)}</b><button class="lnk" data-a="psOpen">대진표 ›</button></header><div class="ipl-r">${cols}</div></section>`; }catch(e){ return ''; } }
/* two leagues (plan stage 5): same columns from psLg2Pub (held broadcast hidden like the bracket). Wins are real wins; the 1st's head start is the +1 mark */
function ibPsLadderLg2(X){ const {D,rows}=X, t=x=>x!=null?`${badge(x,16)}<b class="${x===G.user?'me':''}">${esc(tnick(x))}</b>`:'<b class="muted">미정</b>';
  const cols=rows.map(r=>{ const sh=r.win!=null||r.live, st=r.win!=null?'종료':r.live?'진행 중':'대기', w=(x,v)=>`<em>${sh?v??0:'-'}${sh&&x!=null&&x===r.adv?'<sup title="1위는 1승을 안고 시작합니다">+1</sup>':''}</em>`;
    const gs=r.games.map(g=>g.p?`<span class="ipl-g${g.w===G.user?' w':[g.h,g.a].includes(G.user)&&g.w!=null?' l':''}"><i>${g.i+1}차전</i>${g.w!=null?`${esc(tnick(g.w))} ${Math.max(g.p.hs,g.p.as)}:${Math.min(g.p.hs,g.p.as)}`:`무 ${g.p.hs}:${g.p.as}`}</span>`:g.st==='now'&&!g.hidden?`<span class="ipl-g nx"><i>${g.i+1}차전</i>${dobj(g.d).m}/${dobj(g.d).d}${g.h!=null?` ${esc(tnick(g.h))} 홈`:''}</span>`:'').join('');
    return `<div class="ipl-c${r.live?' on':''}${[r.a,r.b].includes(G.user)?' my':''}"><div class="ipl-h"><b>${esc(r.short)}</b><i>${st}</i></div><div class="ipl-t">${t(r.b)}${w(r.b,r.wb)}</div><div class="ipl-t">${t(r.a)}${w(r.a,r.wa)}</div>${gs?`<div class="ipl-gs">${gs}</div>`:''}</div>`; }).join('<span class="ipl-ar">›</span>');
  const c=X.cur, g=c&&(c.games.find(x=>x.hidden)||c.games.find(x=>x.st==='now')), head=D.pend?'리그 순위 결정전 진행 중':c?`${c.name}${g?` ${g.i+1}차전${g.hidden?'':' 예정'}`:' 진행 중'}`:'';
  return `<section class="ipl"><header><span class="eyebrow">${D.y} 가을야구</span><b>${esc(head)}</b><button class="lnk" data-a="psOpen">대진표 ›</button></header><div class="ipl-r">${cols}</div></section>`; }
/* 분류 탭 버튼(본문·맨 위 줄 공용) */
function ibTabBtns(f,cnt){ return ibCatL().map(([k,l])=>{ const n=k==='all'?0:cnt(k); return `<button role="tab" data-a="mf" data-v="${k}" class="${f===k?'on':''}${k==='task'&&n?' hot':''}"><span class="ibl">${l}</span><span class="ibs">${IB_CATS[k]}</span>${n?`<i>${n}</i>`:''}</button>`; }).join(''); }
function ibFilterKey(){ return ibFs().includes(UI.mf)?UI.mf:injDelegOn()||G.mail.some(m=>m.injArchived)?'default':'all'; }
function inboxSubRow(){ if(!G||!G.mail)return ''; const f=ibFilterKey(); const cnt=k=>k==='task'?ibNeedList().length:mailFilter(k).filter(ibUnr).length; return `<nav class="subtabs ib-subtabs" role="tablist" aria-label="소식 분류">${ibTabBtns(f,cnt)}</nav>`; }
/* 생일(구단주 11-19 생년월일): 우리 구단 선수의 생일을 소식함 위 줄에 짧게. 저장·난수 없이 화면에서만 계산한다(소식 목록·진행 멈춤에 넣지 않는다).
   진행은 시리즈(보통 사흘) 단위라 하루씩 보면 놓치므로 오늘 포함 최근 사흘. 설정 › 표시 '선수 생일 알림'으로 끈다 */
function ibBday(){ if(!G||G.unemp||(G.cfg&&G.cfg.bdayOff)||typeof bdIsDay!=='function')return ''; const L=[];
  for(const p of playersOf(G.user))for(let k=0;k<3;k++)if(bdIsDay(p,G.day-k)){ L.push([k,p]); break; }
  if(!L.length)return ''; L.sort((a,b)=>a[0]-b[0]||a[1].id-b[1].id);
  const one=([k,p])=>`<button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button><span class="muted">(${k?dmd(G.day-k)+' · ':''}만 ${manAge(p,G.day-k)}세)</span>`;
  return `<span class="ibx-bd" title="${esc(L.map(([k,p])=>`${p.name} ${k?dmd(G.day-k):'오늘'} 생일 · 만 ${manAge(p,G.day-k)}세`).join('\n'))}">${L[0][0]?'생일':'오늘 생일'} · ${L.slice(0,2).map(one).join(', ')}${L.length>2?` 외 ${L.length-2}명`:''}</span>`; }
/* 소식함 두 칸(목록 | 본문): PC(980px+)와 함께 폴더블을 펼친 화면·태블릿처럼 폭 720px·높이 560px 이상이면 나눈다(카페 11-23 리아네트). 가로로 눕힌 휴대폰(높이 400px 안팎)은 한 칸 그대로 */
function ibWide(){ return wide()||(typeof matchMedia!=='undefined'&&matchMedia('(min-width:720px) and (min-height:560px)').matches); }
/* cafe 12-16: before spring camp the year's draftees were easy to miss under the pending mail. One read-only card, three weeks before camp
   to the end of camp: each rookie with where the manager has him (2군 선발 수업 / 1군·2군 + position) and links to the player and his 육성 tab.
   Pure read; nothing is stored. */
function ibRookieList(){ if(G.unemp||!G.cal||G.cal.camp==null||G.rkHide===G.year)return []; /* cafe 12-17: the user can close it for this year */ if(G.day<G.cal.camp-21||G.day>(G.cal.campEnd??G.cal.camp))return [];
  return playersOf(G.user).filter(p=>p.draft&&p.draft.tid===G.user&&p.draft.y===G.year-1&&!p.ys).sort((a,b)=>(a.draft.rd||0)-(b.draft.rd||0)||(a.draft.no||0)-(b.draft.no||0)); }
function ibRookieCard(){ const L=ibRookieList(); if(!L.length)return ''; let d=null; try{ d=depth(G.user); }catch(e){}
  const one=new Set(d?[...(d.start||[]),...(d.sp||[]),...(d.pen||[]),...(d.bench||[])].map(p=>p.id):[]);
  const where=p=>{ if(p.isP&&rpPlanOf(G.user,p)==='sp2')return '2군 선발 수업'; return `${one.has(p.id)?'1군':'2군'} ${posLabel(p)}`; };
  const used=cpIds(G.user).length;
  return `<section class="card ibx-rk"><div class="ui-bar"><h3>올해 지명한 신인 ${L.length}명 합류</h3>${hiI('지난 드래프트에서 뽑은 선수들이 캠프를 앞두고 있습니다. 감독이 정한 자리와 육성 계획을 확인해 보세요. 캠프가 끝나면 이 카드는 사라집니다.')}<button type="button" class="btn small" style="margin-left:auto" data-a="rkHide" aria-label="신인 합류 카드 닫기">닫기</button></div>
    <ul class="ibx-rk-l">${L.map(p=>`<li><button class="lnk" data-a="player" data-v="${p.id}"><b>${esc(p.name)}</b></button><span class="small muted">${p.draft.rd?p.draft.rd+'라운드':'1차'} · ${esc(where(p))}${p.tw&&p.tw.m==='two'?' · 이도류':''}</span><button class="btn small" data-a="rkDev" data-v="${p.id}">육성 보기</button></li>`).join('')}</ul>
    <p class="small muted">핵심 유망주 지정 ${used}/${CP_N}자리 사용</p></section>`; }
function inboxView(){
  const f=ibFilterKey();
  const list=ibList(f); const unread=ibDailyRows().filter(ibUnr).length; const need=ibNeedList().length;
  const cnt=k=>k==='task'?ibNeedList().length:mailFilter(k).filter(ibUnr).length; const F=G.ibFold||{};
  const days=[...new Set(list.map(m=>m.day))]; const foldN=days.filter(d=>F[d]).length;
  const W0=ibWide(); /* '확인할 소식 N건'은 탭 숫자와 같아 뺐고, PC는 '안 읽음 N'도 목록 맨 위 '안 읽은 소식' 머리와 같아 뺐다(UI 검수 2026-11-15 1-5) */
  /* PC: 분류 탭은 맨 위 줄(inboxSubRow, 사용자 11-17 "한단계위로") */
  /* owner 12-04 ("탭에 들어갈 내용이 아니야. 소식함 옵션에"): no tool line above the list and nothing in the shell row. 지난 날짜 접기 · 보낸이 · 읽지 않음만 · 모두 읽음 sit in one
     옵션 ▾ menu at the top-right of the mail list; 결정할 일 is the right-pane card on PC and the first menu item on phones */
  let bar=fmOn()?'':`<div class="ibx-bar"><div class="ibx-tabs" role="tablist">${ibTabBtns(f,cnt)}</div></div>`; bar+=ibPriorityRow()+ibRookieCard(); UI._ibOptDays=days.length; UI._ibOptFold=foldN; UI._ibOptUnread=unread;
  const DL=ibDecideList(); /* 12-06 (cafe): 결정할 일 and 모두 읽음 are two visible buttons next to 옵션 (phone and PC); the rest stays in the menu */
  const quick=`${DL.length?`<button type="button" class="ibx-q ibx-q-dec" data-a="ibDecideGo" title="결정이 필요한 소식으로">결정할 일 ${DL.length}건${ibDue(DL[0])!=null?` · D-${Math.max(0,ibDue(DL[0])-G.day)}`:''}</button>`:''}${(UI._ibOptDays||0)>1?`<button type="button" class="ibx-q ibx-q-fold" data-a="ibFoldOld" title="${UI._ibOptFold?'현재 목록의 날짜를 모두 펼칩니다':'최신 날짜만 펴 두고 지난 날짜를 접습니다'}">${UI._ibOptFold?'날짜 펼치기':'날짜 접기'}</button>`:''}${unread>0?`<button type="button" class="ibx-q ibx-q-all" data-a="readAll" title="안 읽은 소식을 모두 읽음으로">모두 읽음</button>`:''}`; /* owner 12-14: date folding visible next to 모두 읽음 */
  const active=[UI.mfFrom,UI.mfUnread?'안 읽음':''].filter(Boolean).join(' · ');
  const opt=`<header class="ibx-og ui-bar"><h3>소식 목록</h3><div class="ui-tools">${quick}<button type="button" class="ibx-opt${active?' on':''}" data-a="ibOpts" aria-haspopup="menu" title="보낸이·읽음·날짜 접기${active?' · '+esc(active):''}">옵션${active?`<span> · ${esc(active)}</span>`:''}<i class="sec-dd"></i></button></div></header>`;
  const hero=psMainCard(); const lad=hero?'':ibPsLadder(); if(lad)bar+=lad; const front=!W0?hero:'';
  if(!list.length&&f==='tactics'&&!UI.mfFrom&&!UI.mfUnread&&ibPriorityKey()==='all'&&!G.unemp)
    return bar+hero+`<section class="card ibx-empty">${opt}<p><b>경기 전후에 전술 소식이 도착합니다.</b></p><p class="muted">시리즈 전에 상대 타선과 예상 선발을 분석합니다. 종료 후 한 통으로 작전 결과를 복기하고 경기별 장면을 열어 보세요.</p>${gpDeliveryControls()}<button type="button" class="btn" data-a="gpPrepOpen">경기 준비 열기</button></section>`;
  if(!list.length&&f==='hs'&&!UI.mfFrom&&!UI.mfUnread){ const J=hsDir(); return bar+hero+`<section class="card ibx-empty ibx-hs0">${opt}<p><b>새 소식 없음</b></p><p class="small muted">${esc(J.n)} 야구부에서 온 새 소식이 없습니다.</p><div class="row gap wrap">${[['fin','재정'],['staff','지도자'],['fac','시설'],['rec','영입'],['tr','훈련·행사'],['game','경기']].map(([k,l])=>`<button class="btn small" data-a="hsdGo" data-v="${k}">${l}</button>`).join('')}</div></section>`; }
  if(!list.length)return bar+hero+`<section class="card ibx-empty">${opt}<p class="muted">${UI.mfFrom||UI.mfUnread?'조건에 맞는 소식이 없습니다. 보낸이·읽지 않음 필터를 풀어 보세요.':f==='task'?'확인할 소식이 없습니다.':'소식이 없습니다.'}</p></section>`;
  const pin=ibPinned(list); const pinS=new Set(pin.map(m=>m.id)); const rest=list.filter(m=>!pinS.has(m.id));
  const all0=pin.concat(rest).map(m=>m.id); const W=ibWide();
  let sel=[UI.mailFocus,UI.ibSel].find(v=>v&&all0.includes(v));
  if(UI.mailFocus&&!sel&&(m=>m&&!ibSpoiled(m))(ibEntry(UI.mailFocus))){ UI.mf='all'; UI.mfPriority='all'; UI.mfFrom=null; UI.mfUnread=false; return inboxView(); }
  if(UI.mailFocus&&sel&&!W)UI.ibOpen=sel; UI.ibSel=sel||null;
  /* 지난 소식은 최근 lim건까지(고른 소식이 그보다 뒤면 거기까지), 나머지는 맨 아래 '더 보기' */
  const lim=UI.ibN||80; const ri=sel?rest.findIndex(m=>m.id===sel):-1; const cut=Math.max(lim,ri+1); const shown=rest.slice(0,cut);
  const more=rest.length>cut?`<button class="btn small block ibx-more" data-a="ibMore">이전 소식 더 보기 (${rest.length-cut}건)</button>`:'';
  const order=pin.concat(shown); const ids=order.map(m=>m.id); UI._ibOrder=ids; const si=sel?ids.indexOf(sel):-1;
  const nav=sel?`<div class="ibm-nav"><button class="btn small" data-a="mailJump" data-v="${ids[si-1]||''}" ${si>0?'':'disabled'} aria-label="이전 소식">◀</button><span>${si+1}/${ids.length}</span><button class="btn small" data-a="mailJump" data-v="${ids[si+1]||''}" ${si<ids.length-1?'':'disabled'} aria-label="다음 소식">▶</button></div>`:'';
  const groups=[]; for(const m of shown){ const g=groups[groups.length-1]; if(g&&g.d===m.day)g.L.push(m); else groups.push({d:m.day,L:[m]}); }
  const pu=pin.filter(ibUnr).length, pn=pin.filter(ibMust).length;
  const pinH=pin.length?`<div class="ibx-g ibx-new"><div class="ibx-day ibx-pinh">안 읽은 소식<span class="ibx-dn">${pu?`<b class="${pn?'warn':''}">${pu}건</b>${pn?` · 확인할 소식 ${pn}`:''}`:'모두 읽음'}${pin.some(m=>ibMust(m)&&m.kind==='결정'&&(G.evs||[]).some(e=>e.mid===m.id&&!e.done&&!EV_GM.has(e.k)&&!evOwn(e)))&&!G.unemp?' <button class="lnk small ibx-handall" data-a="evHandAll" title="넘길 수 있는 결정을 이번 건만 비서가 기본안으로 처리합니다">결정 모두 비서에게</button>':''}</span></div>${pin.map(m=>mailRow(m,m.id===sel).replace('<button ',`<button ${tkAt(m.day)} `)).join('')}</div>`:'';
  const rows=pinH+groups.map(g=>{ const fold=!!F[g.d]&&!(sel&&g.L.some(m=>m.id===sel)); const u=g.L.filter(ibUnr).length, nd=g.L.filter(ibMust).length;
    return `<div class="ibx-g${fold?' fold':''}"${sel&&g.L.some(m=>m.id===sel)?'':tkAt(g.d)}><button class="ibx-day" data-a="ibFold" data-v="${g.d}" aria-expanded="${!fold}"><span class="ibx-car">${fold?'▸':'▾'}</span>${ibDay(g.d)}<span class="ibx-dn">${g.L.length}건${u?` · <b class="${nd?'warn':''}">안 읽음 ${u}</b>`:''}</span></button>${fold?'':g.L.map(m=>mailRow(m,m.id===sel)).join('')}</div>`; }).join('')+more;
  if(!W){ if(UI.ibOpen&&ids.includes(UI.ibOpen)){ const m=order[ids.indexOf(UI.ibOpen)];
      return `<div class="ibx-mback"><button class="btn small" data-a="ibBack">◀ 목록</button><span class="small muted">${(ibCatL().find(c=>c[0]===f)||IB_CAT[0])[1]}</span></div>${mailCard(m,nav).replace(/<\/article>\s*$/,ibAtt(m)+'</article>')}`; }
    UI.ibOpen=null; return bar+front+`<div class="ibx-lw">${opt}<nav class="ibx-list m" aria-label="소식 목록">${rows}</nav></div>`; }
  const pane=si>=0?(fmOn()?`<div class="ibx-fm">${mailCard(order[si],nav).replace(/<\/article>\s*$/,ibAtt(order[si])+'</article>')}</div>`:mailCard(order[si],nav)):(hero||ibDash(need,list,DL));
  return bar+`<div class="ibx"><div class="ibx-lw">${opt}<nav class="ibx-list" aria-label="소식 목록">${rows}</nav><button class="ibx-up" data-a="ibTop" hidden>맨 위로 ↑</button></div><div class="ibx-read">${pane}</div></div>`;
}
/* PC(FM식): 목록 칸 위에 보낸 사람 큰 얼굴, 소식 본문 아래에 첨부 자료 상자들(관련 선수·능력·기록·같은 사람의 소식) */
function ibPid(m){ return typeof m.face==='number'&&G.players[m.face]?m.face:m.ref!=null&&G.players[m.ref]?m.ref:null; }
function ibFrom(m){ return `<div class="ibs-from"><div class="ibs-face">${senderAv(m,true)}${cimgBtns(senderPhotoKey(m))}</div><b>${esc(m.from)}</b><span>${IB_CATN[ibCat(m)]||'소식'} · ${dmd(m.day)} ${WD[dobj(m.day).w]}요일</span></div>`; }
/* 소식 안에 들어가는 자료(FM처럼 본문 아래 같은 문서 안에): 내용 종류에 따라 다른 구성 */
function ibAtt(m){ if(m.items||m.gpBrief)return ''; const pid=ibPid(m), p=pid!=null?G.players[pid]:null, row=(l,v)=>`<div class="pf-fact"><span>${l}</span><b>${v}</b></div>`, S=[];
  const sec=(t,body,cls='')=>`<section class="ibd-sec ${cls}"><h3>${t}</h3>${body}</section>`;
  if(p){ const rp=scoutReport(p), h=seasonTotal(p,G.year,'1군'), pot=rp.ofp==null?'미확인':potTierP(rp,p).s;
    /* 선수 정보와 같은 숫자(scoutShow): 남의 선수·외국인 후보는 스카우트 추정 중앙값과 범위. 예전에는 스카우트 평가만 범위 없이 보여 선수 정보(스카우트+기록 종합)와 달랐다(리아네트 11-16) */
    const SS=scoutShow(p,rp), C=SS.cur, keys=p.isP?['stf','ctl','sta']:['con','pow','eye','spd','def','vit'], tl=keys.map(k=>SS.tools.find(t=>t.k===k)).filter(Boolean), rs=SS.fc?fResid(p):null;
    const curB=C==null?'?':`${C.mid}${C.lo!=null?`<small class="ibd-rg">${C.lo}~${C.hi}</small>`:''}`;
    S.push(sec('선수',`<div class="ibd-pl">${avImg(p,true)}<div><b>${esc(p.name)}</b><span>${esc(posLabel(p))} · ${p.age}세 · ${esc(hand(p))}${p.team!=null?' · '+esc(tshort(p.team)):''}</span><div class="ibd-key"><span>${SS.fc?'종합 추정':SS.exact?'현재 종합':'현재 종합(추정)'} <b data-ibcur style="color:${C?rcol(C.v):'var(--muted)'}">${curB}</b></span><span>잠재력 <b title="${esc(pot)}">${rp.ofp!=null?potStars(potTierP(rp,p).st):esc(pot)}</b></span></div></div></div>${tl.length?`<div class="ibd-core">${tl.map(t=>`<div><span>${TOOLK[t.k]}</span><b data-ibt="${t.k}"${t.lo!=null?' class="rg"':''} style="color:${rcol(t.v)}">${showRg(t)}</b></div>`).join('')}</div>`:''}${SS.fc&&rs!=null?`<div class="small muted ibd-resid">${esc(fResidTxt(rs))}</div>`:''}`,'ibd-wide'));
    if(m.kind==='부상'||p.injOut>0||(p.injHist||[]).length){ const H=(p.injHist||[]).slice(-4).reverse();
      S.push(sec('의무팀 기록',`${p.injOut>0?row('현재',esc(injNow(p))+' · 약 '+p.injOut+'일')+row('복귀 예정',esc(injRetTxt(p))||'-'):row('현재','출전 가능')}${H.length?H.map(x=>row(x.y+'년',(x.k?esc(injName(x.k))+' · ':'')+x.days+'일')).join(''):row('이력','없음')}`)); }
    if(p.isP&&(p.ld||[]).length){ const L=(p.ld||[]).slice(-7).reverse(); const mx=Math.max(...L.map(x=>x[1]),1);
      S.push(sec('최근 등판',`<div class="ibd-bars">${L.map(x=>`<div><span>${dmd(x[0])}</span><i style="width:${Math.round(x[1]/mx*100)}%"></i><b>${x[1]}구</b></div>`).join('')}</div>${row('연속 등판',consecDays(p,G.day)+'일')}`)); }
    S.push(sec('기록·계약',`${row('올해 1군',esc(statLine(h,p)))}${l10Text(p)?row('최근 폼',l10Text(p)):''}${row('연봉',money(p.sal||0))}${row('계약',esc(ctText(p)))}${row('병역',esc(milText(p)))}<button class="btn small" data-a="player" data-v="${p.id}">선수 정보 보기 ›</button>`)); }
  else if(m.ref!=null&&pAttr(m.ref))S.push(sec('선수',`<p class="small muted">${esc((abrOf(m.ref)||{}).name||'')} 리그를 떠난 선수입니다.</p><button class="btn small"${pAttr(m.ref)}>선수 정보 보기 ›</button>`)); /* 포스팅 등으로 떠난 선수도 연다(카페 11-09c) */
  try{ S.push(...ibKindAtt(m,pid)); }catch(e){ console.warn('소식 자료',e); }
  /* '○○의 다른 소식'·'같은 분류 최근 소식' 목록은 칸만 길게 만들어 뺐다(사용자 11-16). 다른 소식은 왼쪽 목록에서 본다 */
  return S.length?`<div class="ibd-att" data-n="${S.length}">${S.join('')}</div>`:''; }
// Keep action queues global. Recent subjects follow the visible, spoiler-safe list.
function ibDash(need,list,decisions){
  const N=ibNeedList().slice(0,6);
  const guide=fmOn()?'':`<div class="small muted ibs-guide">소식을 고르세요 ${hiI('스페이스바를 누르면 확인할 소식부터 안 읽은 소식을 차례로 열고, 다 읽으면 진행합니다.')}</div>`;
  const li=(x,decision=false)=>{
    const due=decision?ibDue(x):null;
    return `<button class="ibs-li" data-a="mailJump" data-v="${x.id}"><span class="ibs-date">${dmd(x.day)}</span><span class="ibs-from">${esc(x.from)}</span><b>${esc(x.subj)}${due!=null?` <span class="warn">D-${Math.max(0,due-G.day)}</span>`:''}</b></button>`;
  };
  const block=(title,n,L,empty,act='',decision=false)=>`<section class="card ibs-box"><header class="ui-bar"><h3>${title}${n!=null?` <em>${n}건</em>`:''}</h3>${act}</header>${L.length?L.map(x=>li(x,decision)).join(''):`<p class="small muted">${empty}</p>`}</section>`;
  const next=need?'<div class="ui-tools"><button class="btn primary small" data-a="ibNeedGo">확인할 소식 차례로 열기</button></div>':'';
  return `<div class="ibx-dash ui-scroll ws-own">${guide}${block('확인할 소식',need,N,'새로 확인할 소식이 없습니다.',next)}
    ${block('결정할 일',decisions.length,decisions.slice(0,6),'답을 기다리는 일이 없습니다.','',true)}
    ${block('최근 소식',null,list.slice(0,8),'최근 소식이 없습니다.')}</div>`; }
/* 묶인 같은 소식도 함께 읽음으로(검수 11-09za: 줄을 열어도 숨은 소식이 안 읽음으로 남음) */
function ibReadDup(id){ for(const d of ((UI._ibDup||{})[id]||[])){ const q=G.mail.find(x=>x.id===d); if(q)q.read=true; } }
/* 고른 소식을 목록에서 보이게: 칸 밖이면 가운데 쯤으로 옮기고 잠깐 빛낸다 */
function ibShowCur(L,c,flash){ const lr=L.getBoundingClientRect(), cr=c.getBoundingClientRect(); const a=cr.top-lr.top+L.scrollTop, b=a+cr.height, h=cr.height, pad=Math.min(48,h), top=L.scrollTop, bot=top+L.clientHeight;
  if(a<top+4||b>bot-4){ const near=a>=top-2*h&&b<=bot+2*h; L.scrollTop=near?(a<top+4?Math.max(0,a-pad):b-L.clientHeight+pad):Math.max(0,a-L.clientHeight/3); } /* 바로 옆 소식(방향키·이전/다음)은 한 줄만큼만 따라가고, 멀리 건너뛸 때만 1/3 지점으로(사용자 제보 11-11: 넘길 때마다 목록이 크게 튐) */ if(flash){ c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); } }
function ibTop(){ const t=document.querySelector('.top'); return t?t.offsetHeight:60; }
/* 넓은 화면: 소식함이 창 아래 끝까지 딱 맞게(목록·본문이 각자 스크롤). 목록이 창 밖으로 잘려 보이지 않게 실제 위치로 높이를 잰다 */
function ibFit(){ const main=document.querySelector('#app main.content');if(UI.tab!=='inbox'||!main)return;main.classList.add('inbox-workspace');const X=main.querySelector('.ibx');if(X)X.style.height=''; }
if(!window._ibFitOn){ window._ibFitOn=1; window.addEventListener('resize',()=>{ if(UI&&UI.tab==="inbox"&&ibWide())ibFit(); }); }
function inboxWire(){ ibFit();cssVarSet(document.documentElement,'--ibtop',(ibTop()+8)+'px'); const f=UI.mailFocus; UI.mailFocus=null;
  const L=document.querySelector('.ibx-list'); if(!L)return; const n=G.mail.length;
  { /* 목록 칸 스크롤: 휴대폰도 페이지 대신 목록 안에서 이동하고 돌아오면 그 위치를 지킨다. */
    const atTop=UI._ibAtTop!==false; if(UI._ibFirst||(atTop&&UI._ibCnt!==n)){ L.scrollTop=0; } else if(UI._ibLS!=null)L.scrollTop=UI._ibLS;
    const c=L.querySelector('.ibr.cur'); if(c&&(f||UI._ibToCur)){ UI._ibToCur=false; ibShowCur(L,c,true); }
    const up=document.querySelector('.ibx-up'); const upd=()=>{ UI._ibLS=L.scrollTop; UI._ibAtTop=L.scrollTop<=24; if(up){ up.style.top=(L.offsetTop+8)+'px'; /* PC: 위의 보낸 사람 얼굴을 가리지 않게 목록 칸 위쪽에 */ const lt=L.scrollTop>4?L.getBoundingClientRect().top:0; const k=L.scrollTop>4?[...L.querySelectorAll('.ibr.unread')].filter(r=>r.getBoundingClientRect().bottom<lt+4).length:0; /* 맨 위면 위로 지나간 줄이 없다: 줄마다 위치를 재지 않는다(성능 11-18) */ up.hidden=L.scrollTop<200&&!k; up.textContent=k?`안 읽은 소식 ${k}건 ↑`:'맨 위로 ↑'; } }; L.onscroll=upd; upd();
  }
  UI._ibFirst=false; UI._ibCnt=n; }
function ibStep(d){ const rows=[...document.querySelectorAll('.ibx-list .ibr')],visible=new Set(rows.map(el=>el.dataset.mid)); const ids=(UI._ibOrder||ibList(ibFilterKey()).map(m=>m.id)).filter(id=>!rows.length||visible.has(String(id))||id===UI.ibSel); const cur=ibWide()?UI.ibSel:UI.ibOpen; const i=ids.indexOf(cur); const n=ids[i<0?(d>0?0:ids.length-1):i+d]; if(n)A.mailJump(n); }
/* 스페이스바: 안 읽은 소식 → 하나씩 열기, 없으면 계속 버튼 */
function ibSpace(){ if(UI._spT&&Date.now()-UI._spT<500)return; UI._spT=Date.now(); /* 스페이스바: 안 읽은 소식이 있으면 차례로 연다(확인할 소식 먼저, 그다음 나머지, 오래된 것부터). 다 읽었으면 진행 */
  const u=ibUnreadOrder(); if(u.length){ let m=u[0]; if(UI.tab==='inbox'){ const L=document.querySelector('.ibx-list'); const R=L?[...L.querySelectorAll('.ibr.unread[data-mid]')].map(e=>ibEntry(e.dataset.mid)).filter(x=>x&&ibUnr(x)):[]; const M=R.filter(ibMust); if(R.length){ const I=R.filter(x=>mailImportance(x)==='important'), pick=M.length?M:I.length?I:R; m=pick.at(-1); } } /* 화면에 보이는 목록에서 아래부터 위로: 확인할 소식이 있으면 그중 맨 아래, 없으면 안 읽은 소식 맨 아래(사용자 제보 11-14: 소식이 많으면 위아래로 오감). 접힌 날짜·숨은 중복은 목록 순서로 */ UI.mf='default'; UI.mfFrom=null; UI.mfUnread=false; if(UI.tab!=='inbox')A.openMail(m.id); else A.mailJump(m.id); return; }
  if(G.live){ toast('경기를 먼저 끝까지 보세요.'); return; } const bl=blocker(); if(bl&&!G.res){ toast(bl); UI.tab='home'; render(); return; }
  const b=document.querySelector('button.continue:not([disabled])')||document.querySelector('button.continue'); const v=b?b.dataset.v:'next';
  /* 특별한 소식(남은 결정·제안·중요 소식)이 없으면 묻지 않고 바로 진행한다. 설정에서 '진행 전에 묻기'를 켜면 매번 묻는다 */
  let P=[]; try{ P=pendItems(); }catch(e){} if(G.advAsk||(P.length&&P.map(x=>x.id).join('|')!==UI._pendAck)){ advAsk(v); return; } A.adv(v); } /* 이미 확인한 목록은 다시 묻지 않는다(버튼 진행과 같게, 검수 11-09z) */
/* 경기 정리를 소식으로(진행한 기간): 진행이 끝나면 소식함 맨 아래에 경기 결과와 잘한·부진한 선수를 남긴다(홈의 주간 정리와 같은 내용) */
/* 분석팀 해석: 선발·불펜 자책, 실점이 몰린 투수, 득점력. 판단 강도(관찰·점검·보강 검토)는 경기 후 보고와 같은 기준 */
function digAnalysis(gs){ let so=0,se=0,ro=0,re=0,rs=0; const by={}; for(const g of gs){ const k=g.home===G.user?'h':'a'; const P=(g.box&&g.box[k]&&g.box[k].pit)||[]; P.forEach((q,i)=>{ if(i===0){ so+=q.outs; se+=q.er; } else { ro+=q.outs; re+=q.er; const b=by[q.id]=by[q.id]||{n:q.n,er:0,o:0}; b.er+=q.er; b.o+=q.outs; } }); rs+=k==='h'?g.hs:g.as; }
  const era=(e,o)=>o?e*27/o:0; const sE=era(se,so), rE=era(re,ro); const top=Object.values(by).sort((a,b)=>b.er-a.er)[0]; const share=top&&re?top.er/re:0; const rpg=gs.length?rs/gs.length:0;
  let core, act='', base=`선발 ${ipStr(so)}이닝 ERA ${sE.toFixed(2)} · 불펜 ${ipStr(ro)}이닝 ERA ${rE.toFixed(2)} · 경기당 ${rpg.toFixed(1)}득점`;
  let rk=null; try{ rk=slotRanks(G.user).RP.rank; }catch(e){} const n=(G.games||[]).filter(g=>g.box&&(g.home===G.user||g.away===G.user)&&dobj(g.day).y===G.year).length;
  if(rE>=5.5&&rE>sE+1.5){ core='선발은 버텼는데 불펜에서 실점이 많았습니다.'; const st=typeof gmStage==='function'?gmStage(Math.min(n,10),rk):{s:'점검'};
    act=share>=.4&&top?`${st.s} · 불펜 전체 교체보다 ${top.n} 점검을 먼저 권합니다(이 기간 불펜 자책의 ${Math.round(share*100)}%).`:`${st.s} · 실점이 여러 투수에 퍼져 있습니다. 특정 투수보다 불펜 운용을 지켜보겠습니다.`; }
  else if(sE>=5.5){ core='선발이 일찍 무너진 경기가 많았습니다.'; act='선발 로테이션의 최근 투구를 점검하겠습니다(표본이 적으면 관찰).'; }
  else if(rpg<3){ core='마운드는 버텼지만 점수를 내지 못했습니다.'; act='타선 부진이 일시적인지 지켜보겠습니다(관찰).'; }
  else core=digWin(gs)?'투타가 고르게 제 몫을 했습니다.':'뚜렷하게 한쪽이 무너지지는 않았습니다.';
  return {core,act,base}; }
const digWin=gs=>gs.filter(g=>g.res==='승').length>gs.length/2;
function digestMail(){ const D=G.dig; if(!D||!D.games||!D.games.length)return;
  const gs=[...new Set(D.games)].flatMap(d=>G.games.filter(g=>g.day===d&&(g.home===G.user||g.away===G.user)).reverse()); /* 더블헤더는 두 경기 모두(검수 11-09k) */
  if(!gs.length||!gs.some(g=>g.res))return; /* 우천 취소 등으로 치른 경기가 없으면 '0승 0패' 정리를 보내지 않는다(플레이테스트 3) */
  const w=gs.filter(g=>g.res==='승').length, l=gs.filter(g=>g.res==='패').length; const rk=userRank(), rkT=typeof uiRaceTxt==='function'?uiRaceTxt(G.user,rk+'위'):rk+'위'; const gd=gs.map(g=>g.day), d0=Math.min(...gd), d1=Math.max(...gd), span=d0===d1?dsh(d0):`${dsh(d0)}~${dsh(d1)}`; /* 하루짜리는 '6/12~6/12' 대신 '6/12' */
  const L=gs.map(g=>{ const home=g.home===G.user; const ms=home?g.hs:g.as, os=home?g.as:g.hs; let k=null; try{ k=gmKey(g); }catch(e){} return `${dsh(g.day)} ${home?'vs':'@'} ${tshort(home?g.away:g.home)} ${g.res} ${ms}:${os}${k&&k.gw?` · 결승 ${k.gw}`:''}${k&&k.dec?` · ${k.dec}`:''}`; });
  const rows=[]; for(const d of wkPlayerTotals(gs.map(g=>({g})))){ const p=G.players[d.id]; if(!p||!!p.isP!==d.isP)continue;
    if(p.isP){ if(d.outs<3)continue; const era=d.er*27/d.outs; rows.push({p,sc:(d.outs/3)*(4.5-era)/9+d.w*.3+d.sv*.3,t:`${ipStr(d.outs)}이닝 ${d.er}자책`}); }
    else { if(d.pa<5)continue; const ops=d.ab?obpOf(d)+(d.h+d.d+2*d.tr+3*d.hr)/d.ab:0; rows.push({p,sc:(ops-.72)*d.pa/10+d.hr*.2,t:`${d.pa}타석 ${d.h}안타${d.hr?` ${d.hr}홈런`:''} OPS ${fmt3(ops)}`}); } }
  rows.sort((a,b)=>b.sc-a.sc); const hot=rows.filter(x=>x.sc>0).slice(0,3), cold=rows.filter(x=>x.sc<0).slice(-2).reverse();
  const A=digAnalysis(gs);
  const body=[`[진행 결과] ${gs.length}경기 ${w}승 ${l}패 · 지금 ${rkT}. ${A.core}`, A.act?`[검토할 행동] ${A.act}`:'', `[판단 근거] ${A.base}`, hot.length?`잘한 선수: ${hot.map(x=>`${x.p.name}(${x.t})`).join(', ')}`:'', cold.length?`부진한 선수: ${cold.map(x=>`${x.p.name}(${x.t})`).join(', ')}`:'', '[경기별 상세]',...L].filter(Boolean).join('\n');
  const m=mail('전력분석팀',`${span} 경기 정리: ${w}승 ${l}패 · 지금 ${rkT}`,body,{kind:'경기',acts:[{l:'경기 결과 보기',a:'wkOpen',v:`${D.from}:${D.to}:${gs.length}`},{l:'순위 보기',a:'go',v:'league:stand'}]});
  return m; }

/* 옵션 ▾ menu items (one level, the current choices marked) */
function ibOptItems(){ const f=ibFilterKey(), L=ibFromList(f).slice(0,12), cur=UI.mfFrom, D=ibDecideList(), it=[];
  if(f==='tactics'&&!G.unemp)it.push({sep:1,l:'정규시즌 전술 소식'},{a:'gpDelivery',v:'series',l:'시리즈별',on:gpMailMode()==='series'},{a:'gpDelivery',v:'game',l:'매 경기',on:gpMailMode()==='game'});
  if(f==='all'&&G.mail.some(m=>m.injArchived))it.push({a:'mf',v:'default',l:'기본 목록으로 돌아가기'});
  if((UI._ibOptDays||0)>1)it.push({a:'ibFoldOld',v:'',l:(UI._ibOptFold?'날짜 모두 펼치기':'지난 날짜 접기')});
  it.push({sep:1,l:'읽음'},{a:'mfUnread',v:'',l:'읽지 않음만',on:!!UI.mfUnread});it.push({a:'ibDelRead',v:'',l:'읽은 소식 지우기'});
  it.push({sep:1,l:'보낸이'},{a:'mfFrom',v:'',l:'모든 보낸이',on:!cur},...L.map(([k,n])=>({a:'mfFrom',v:k,l:`${k} ${n}`,on:cur===k})));
  if(cur&&!L.some(x=>x[0]===cur))it.push({a:'mfFrom',v:cur,l:cur,on:true});
  return it; }

