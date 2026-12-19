/* The quick board and all three detail tabs edit one draft. Store the
   presentation on this device, never a draft or a lineup in localStorage. */
const GP_BOARD_TABS=[['prep','경기 준비'],['def','수비'],['off','공격'],['pit','투수']];
const GP_BOARD_PREF='fronttime-game-plan-view';
function gpActiveTab(){
  if(!UI.gpTab)try{ UI.gpTab=localStorage.getItem(GP_BOARD_PREF); }catch(e){}
  if(GP_BOARD_TABS.some(([k])=>k===UI.gpTab))return UI.gpTab;
  /* Surface tomorrow's meeting on first use. Keep an explicit choice on
     this device, including the original field view, ahead of this default. */
  return G.mail?.some(m=>m.gpBrief?.type==='pre'&&m.ctx?.tid===G.user&&gpSeriesContains(m.gpBrief)&&!ibSpoiled(m))?'prep':'def';
}
function gpChooseTab(v){
  UI.gpTab=GP_BOARD_TABS.some(([k])=>v===k)?v:'def';
  UI.gpSel=null; UI.gpMenu=null; UI.gpTacOpen=false;
  if(v==='prep')UI.gpPanel='staff';
  try{ localStorage.setItem(GP_BOARD_PREF,UI.gpTab); }catch(e){}
}
function gpTabButtons(marks={}){
  const tab=gpActiveTab();
  return GP_BOARD_TABS.map(([v,l])=>`<button type="button" data-a="gpTab" data-v="${v}" class="${tab===v?'on':''}" aria-pressed="${tab===v}">${l}${marks[v]||''}</button>`).join('');
}
function gpPrepNav(){
  return fmOn()?'':`<div class="gp-phtabs no-hoist"><div class="seg gp-tabs" role="group" aria-label="경기 운영 계획">${gpTabButtons()}</div></div>`;
}
function gpPrepHeld(){
  return `<div class="gp-wrap gp-v5 ws-own">${gpPrepNav()}<div class="empty-state" role="status">중계를 마치면 오늘의 전술 복기와 다음 경기 준비를 확인할 수 있습니다.</div></div>`;
}
function gpRelCost(odds,m){
  const edits=odds.filter(o=>!o.back);
  if(m.interim||!edits.length)return 0;
  return -Math.min(gpRel(m),Math.min(2,edits.filter(o=>o.p<GP_DIS).length)+(gpRecent(7)?1:0));
}
const gpPrepDiff=(D,x)=>{ const next=gpPrepPatch(D,[x]); return GP_LINES.some(k=>!gpSame(k,D,next)); };
function gpPrepHero(game){
  const latest=G.mail.find(m=>m.gpBrief?.type==='post'&&m.ctx?.tid===G.user&&!ibSpoiled(m));
  const links=`<div class="gpb-links">${latest?`<button type="button" class="btn small" data-a="gpBriefInbox" data-v="${esc(latest.id)}">직전 복기</button>`:''}<button type="button" class="btn small" data-a="gpBriefInbox">전술 소식</button></div>`;
  if(!game)return `<header class="gpb-hero gpb-no-game">${badge(G.user,36)}<div><b>다음 경기 미정</b><div class="muted">현재 명단으로 미리 준비할 수 있습니다.</div></div>${links}</header>`;
  const {d,home,op,ours,theirs,double,ps}=game;
  const changed=gpSeriesChange(gpSeriesLive(),op,d,double?1:0,theirs?.id,theirs?.name);
  const starter=(id,p)=>`<div class="gpb-sp">${badge(id,36)}<div><b>${esc(tshort(id))}</b><span>${p?esc(p.name)+' · '+gpHandText(p.th==='좌'?'L':'R'):'선발 미정'}</span></div></div>`;
  return `<header class="gpb-hero">
    <div class="gpb-when"><b>${dmd(d)} ${WD[dobj(d).w]} · ${home?'홈':'원정'}</b><span>${ps?esc(ps)+' · ':''}${double?'첫 경기 ':''}${changed?`<strong class="warn" title="${esc(changed)}">예상 선발 변경</strong>`:'예상 선발'}</span></div>
    <div class="gpb-pair">${starter(G.user,ours)}<strong>VS</strong>${starter(op,theirs)}</div>${links}
  </header>`;
}
/* Use the existing drag, keyboard and tap handlers for all actual moves. */
function gpPrepLineup(D,base,h,game,warnings){
  const key='ln'+h, line=D[key], orig=base[key], day=game?.d??G.day+1;
  const bench=actOf(G.user).filter(p=>!p.isP&&!line.some(([id])=>id===p.id));
  const attrs=(t,lab)=>`type="button" data-a="gpTap" data-v="${t}" data-gpd="${t}" data-gpt="${t}" aria-label="${esc(lab)}" aria-pressed="${UI.gpSel===t}"${UI.gpSel===t?' data-gst="sel"':UI.gpSel&&gpFits(UI.gpSel,t)?' data-gst="tgt"':''}${UI.advRun?' disabled':''}`;
  const notes=warnings.filter(w=>w.k===key);
  const batters=line.map(([id,pos],i)=>{
    const p=gpP(id), name=p?.name||'빈자리', w=notes.find(x=>x.id===id);
    const prev=orig.findIndex(x=>x[0]===id);
    const change=prev<0?'신규':prev===i?orig[i][1]!==pos?'수비':'':prev>i?'↑'+(prev-i):'↓'+(i-prev);
    const f=Math.round(clamp(100-(p?.fat||0),0,100)), ready=gpBatterReady(p,day);
    const posClass=pos==='C'?'c':pos==='DH'?'dh':['LF','RF','CF'].includes(pos)?'of':'if';
    const fit=w||!ready;
    const label=`${i+1}번 ${name} ${pos} ${p?gpBt(p):''} 체력 ${f}%${fit?' '+(w?.t||'출전 주의'):''}`;
    return `<button class="gpb-slot${change?' changed':''}" ${attrs('s:'+i,label)} title="${esc(label)}">
      <b class="gpb-no">${i+1}</b><span class="gpb-face">${p?avImg(p):''}</span>
      <b class="gpb-name">${esc(name)}</b><small class="gpb-shift">${change}</small>
      <span class="gt-b g-${posClass}">${esc(pos)}</span>
      <span class="${p&&gpBatEdge(p,h)?'good':'muted'}">${p?gpBt(p):'–'}</span>${p?condChip(p):'<span>–</span>'}
      <span class="gpb-stamina${f<45?' warn':''}"><i style="--gp-energy:${f}%"></i>${f}%</span>
      <span class="gpb-role${fit?' warn':''}">${!ready?'출전 주의':w?'수비 주의':i<2?'출루':i<=4?'중심':'하위'}</span>
    </button>`;
  }).join('');
  const change=UI.gpSel?.split(':'), selected=change&&gpP(change[0]==='s'?line[+change[1]]?.[0]:+change[1]);
  const desc=selected?`${selected.name} 선택 · 바꿀 선수를 누르세요.`:matchMedia('(pointer:coarse)').matches?'두 명을 차례로 누르거나 길게 눌러 끄세요.':'선수 둘을 차례로 누르거나 끌어서 바꾸세요.';
  const list=bench.map(p=>`<button class="gpb-sub" ${attrs('b:'+p.id,p.name+' '+p.pos+' 후보')}><span class="gpb-face">${avImg(p)}</span><span><b>${esc(p.name)}</b><small class="${gpBatterReady(p,day)?'':'warn'}">${esc(p.pos)} · ${gpBatterReady(p,day)?gpBt(p):'주의'}</small></span></button>`).join('');
  return `<section class="gpb-board" aria-label="선발 타순">
    <div class="gpb-h ui-bar"><h2 class="sec">선발 타순</h2>
      <div class="seg gpb-hand" role="group" aria-label="상대 선발 유형">${['R','L'].map(v=>`<button type="button" data-a="gpH" data-v="${v}" aria-pressed="${h===v}" class="${h===v?'on':''}">${gpHandText(v)}${game?.hand===v?' 예상':' 상대'}</button>`).join('')}</div>
      <button class="btn small" type="button" data-a="gpPrepUse" data-v="manager"${UI.advRun?' disabled':''} title="이쪽 타순만 감독이 정한 대로 되돌립니다">감독안</button>
    </div>
    <div class="gpb-guide" role="status">${esc(desc)}<small>${line.filter(([id])=>gpP(id)&&gpBatEdge(gpP(id),h)).length}명 타석 우위</small></div>
    ${gpPrepSelection(selected)}<div class="gpb-order">${batters}</div>
    <div class="gpb-bench-h"><b>벤치 · ${bench.length}명</b><button class="lnk" type="button" data-a="gpTab" data-v="off">타순·대타 상세 ›</button></div>
    <div class="gpb-bench">${list||'등록된 후보 야수가 없습니다.'}</div>
    ${notes.length?`<div class="gpb-warn">${notes.map(n=>esc(n.t)).join(' · ')}</div>`:''}
  </section>`;
}

function gpPrepStaff(D,base,meeting,m){
  const {items,manager,hand}=meeting, suggestions=items.filter(x=>gpPrepDiff(D,x));
  const mgr=staffIdentity(m,{meta:m.interim?'감독대행':'감독',face:{persona:'mgr',pid:m.id,team:G.user,age:m.age,name:m.name}});
  const rows=items.map(x=>{
    const active=!suggestions.includes(x), state=active?(gpPrepDiff(base,x)?'반영됨':'현재안'):'반영';
    const who=x.person?staffIdentity(x.person,{meta:esc(x.role)}):'<b class="muted">전력분석팀</b>';
    const title=x.k==='bat'?gpHandText(hand)+' · '+x.title:x.title;
    return `<div class="gpb-advice${active?' matched':''}" data-advice="${x.k}">
      <div class="gpb-who">${who}</div>
      <div class="gpb-reason"><b>${esc(title)}</b><span>${esc(x.why)}</span></div>
      <button type="button" class="btn small" data-a="gpPrepUse" data-v="${x.k}" aria-label="${esc(title)} ${active?state:'초안에 반영'}"${active||UI.advRun?' disabled':''}>${state}</button></div>`;
  }).join('');
  return `<div class="gpb-meeting">
    <div class="gpb-manager"><div class="gpb-who">${mgr}</div><strong>${esc(manager)}</strong></div>
    <div class="gpb-summary"><b>코치 제안</b><span>${suggestions.length?'선택하면 초안에 담깁니다.':'모든 제안이 타순과 작전에 들어 있습니다.'}</span>
      <button type="button" class="btn small" data-a="gpPrepUse" data-v="all"${!suggestions.length||UI.advRun?' disabled':''}>전체 반영</button></div>
    <div class="gpb-recs">${rows}</div>
  </div>`;
}
function gpPrepTactics(D,base,sp){
  const labels={st:'빠른 주자를 득점권에 보냅니다. 실패하면 아웃이 늘어납니다.',bu:'접전에서 아웃 하나를 내주고 주자를 보냅니다.',ph:'승부처에서 선발 대신 벤치 타자를 씁니다.',pr:'접전에서 주자를 발 빠른 선수로 바꿉니다.',
    hook:'빨리 바꾸면 불펜 부담이 커집니다.',ibb:'위험한 타자를 거르고 다음 타자와 승부합니다.',al:'직접 정한 수비 규칙을 우선합니다.',cl:'동점에 마무리를 쓰면 세이브 기회에 쉬어야 할 수 있습니다.'};
  const dis=UI.advRun?' disabled':'';
  const control=k=>{
    const [name,options]=GP_TAC[k], v=D.tac[k], orig=base.tac[k];
    return `<div class="gpb-control"><b><span>${name}${v!==orig?`<small>기존 ${options[orig]}</small>`:''}</span>${gpRowButton(D,k)}</b><div class="seg" role="group" aria-label="${name}">${options.map((l,i)=>`<button type="button" class="${v===i?'on':''}" aria-pressed="${v===i}" data-a="gpTac" data-v="${k}:${i}"${dis}>${l}</button>`).join('')}</div><small>${gpRuleSummary(D,k,labels[k])}</small></div>`;
  };
  const late=[D.pen.su[0],D.pen.su[1],D.pen.cl].map(id=>gpP(id)?.name||'미정').join(' → ');
  const personal=sp&&D.pi?.[sp.id]?.pc;
  return `<div class="gpb-tactics">
    ${[...GP_TAC_OFF,...GP_TAC_DEF].map(control).join('')}
    <div class="gpb-control"><b>선발 투구 수</b>
      <select class="ui-ctl" aria-label="선발 투구 수 한도" data-list-action="gpPc"${dis}>${[0,...GP_PC].map(n=>`<option value="${n}"${+D.pc===n?' selected':''}>${n?n+'구':'감독 판단'}</option>`).join('')}</select>
      <small>${personal?esc(sp.name)+' 개인 한도 '+personal+'구를 우선합니다.':'한도에 이르면 타석이 끝난 뒤 교체를 검토합니다.'}</small></div>
    <div class="gpb-control"><b>후반 1~3점 리드</b>
      <button type="button" class="btn small${D.late?' on':''}" aria-pressed="${!!D.late}" data-a="gpLate"${dis}>${D.late?'7회부터 순서 지정':'상황에 맞춰 기용'}</button>
      <small>${D.late?esc(late):'필승조와 마무리는 투수 탭에서 바꿀 수 있습니다.'}</small></div>
  </div>`;
}
/* The review uses the same odds and validation as the agreement itself.
   Group related tactic sliders under their single persisted plan line. */
function gpPrepChanges(D,base,odds,chk){
  const accepted=!odds.length&&!chk.err.length, responses=accepted?UI.gpRes?.lines||[]:odds;
  const names=(ids,empty='미정')=>[ids].flat().filter(id=>id!=null).map(id=>gpP(id)?.name||empty).join(', ')||empty;
  const roleChange=(title,a,b,empty)=>JSON.stringify(a)===JSON.stringify(b)?[]:[title+' '+names(a,empty)+' → '+names(b,empty)];
  const changes=k=>{
    if(k==='situ')return gpSituDiff(D,base);
    if(k==='tac')return Object.keys(GP_TAC).filter(q=>D.tac[q]!==base.tac[q]).map(q=>{
      const [l,a]=GP_TAC[q]; return l+' '+a[base.tac[q]]+' → '+a[D.tac[q]];
    });
    if(k==='lnR'||k==='lnL')return D[k].flatMap(([id,pos],i)=>{
      const [old,from]=base[k][i]||[];
      return old===id&&from===pos?[]:[`${i+1}번 ${gpP(old)?.name||'빈자리'}(${from||'–'}) → ${gpP(id)?.name||'빈자리'}(${pos})`];
    });
    if(k==='pc')return [[base.pc,D.pc].map(n=>n?n+'구':'감독 판단').join(' → ')];
    if(k==='tw'){ const a=twPlanFix(base.tw), b=twPlanFix(D.tw); return [a.sd!==b.sd?'등판일 타석 '+(a.sd?'함':'안 함')+' → '+(b.sd?'함':'안 함'):null,a.nd!==b.nd?'다음 날 지명타자 '+(a.nd?'출장':'쉼')+' → '+(b.nd?'출장':'쉼'):null].filter(Boolean); }
    if(k==='late')return [D.late?'7회부터 1~3점 앞설 때 필승조 순서 지정':'점수와 주자에 따라 감독이 결정'];
    if(k==='field'){
      /* An inserted rule shifts the default row down without changing it.
         Match unchanged rules first so the review only lists actual edits. */
      const prev=base.field.rules.map((r,i)=>({r,i,key:JSON.stringify(r)})), order=[], add=[];
      const format=(r,i)=>{
        const detail=Object.entries(GP_FIELD_AXES).flatMap(([a,[l,values]])=>!['none','auto'].includes(r[a])?[l+' '+values[r[a]]]:[]);
        const ids=Object.keys(r.bands||{});
        if(ids.length)detail.push('개인 위치 '+names(ids));
        return (r.condition==='base'?'':(i+1)+'순위 ')+gpBoardCondition(r)+' · '+(detail.join(', ')||'감독 판단');
      };
      D.field.rules.forEach((r,i)=>{
        const key=JSON.stringify(r), at=prev.findIndex(x=>x.key===key);
        if(at>=0)order.push(prev.splice(at,1)[0].i);
        else add.push('적용 · '+format(r,i));
      });
      const list=[...prev.map(({r,i})=>'해제 · '+format(r,i)),...add];
      if(order.some((q,i)=>i&&q<order[i-1]))list.push('우선순위 · '+D.field.rules.slice(0,-1).map(gpBoardCondition).join(' → '));
      return list;
    }
    if(k==='rot')return Array.from({length:Math.max(D.rot.length,base.rot.length)},(_,i)=>i)
      .flatMap(i=>roleChange((i+1)+'선발',base.rot[i],D.rot[i]));
    if(k==='pen')return Object.entries({cl:'마무리',su:'필승조',mr:'중간계투',mu:'추격조',lr:'롱릴리프'})
      .flatMap(([role,l])=>roleChange(l,base.pen[role],D.pen[role]));
    if(k==='php')return ['R','L'].flatMap(h=>roleChange(gpHandText(h)+' 상대',base.php?.[h],D.php?.[h],'감독 판단'));
    if(k==='pi')return [...new Set([...Object.keys(D.pi),...Object.keys(base.pi)])].filter(id=>JSON.stringify(D.pi[id])!==JSON.stringify(base.pi[id])).map(id=>{
      const list=Object.entries(D.pi[id]||{}).map(([a,n])=>a==='pc'?n+'구':GP_PI[a][0]+' '+GP_PI[a][1][n]);
      return (gpP(id)?.name||'선수')+' · '+(list.join(', ')||'지시 해제');
    });
    return [];
  };
  const rows=responses.map(o=>{
    const no=accepted?o.dis:!o.back&&o.p<GP_DIS, adjust=o.fix?.length;
    const verdict=adjust?'당일 조정':no?'이견':o.back?'감독안':'동의';
    const detail=accepted?[]:changes(o.k);
    const opinion=accepted?o.msg:adjust?o.fix.join(', ')+' 자리는 경기 당일 재검토합니다.'
      :no?(o.defense?'기존 수비 배치가 더 낫다고 봅니다':gpNoWhy[o.k])+(o.why.length?' ('+o.why.slice(0,2).join(', ')+')':'')+'.'
      :o.back?'이 부분은 감독에게 맡깁니다.':'좋습니다. 이렇게 준비합시다.';
    const cancel=accepted?'':`<button type="button" class="btn small" data-a="gpUndoLine" data-v="${o.k}" aria-label="${esc(o.l)} 변경 취소"${UI.advRun?' disabled':''}>취소</button>`;
    return `<div class="gpb-change"><div><b>${esc(o.l)}</b><span class="${adjust||no?'warn':'good'}">${verdict}</span>${cancel}</div>${detail.length?`<div>${detail.map(esc).join(' · ')}</div>`:''}<div class="muted">${esc(opinion)}</div></div>`;
  }).join('');
  const issues=[...chk.err,...chk.warn.filter(w=>responses.some(o=>o.k===w.k)).map(w=>w.t)];
  return `<div class="gpb-review">
    <div class="gpb-explain">${accepted?'감독이 전한 합의 결과입니다.':'합의하면 다음 경기부터 적용됩니다. 의견이 갈려도 감독은 따르지만 관계가 나빠질 수 있습니다.'}</div>
    ${issues.map(x=>`<div class="gpb-explain warn">${esc(x)}</div>`).join('')}${rows}
  </div>`;
}
function gpPrepSelection(p){
  if(!p||p.isP)return '';
  const report=scoutReport(p);
  const tools=[['con','정확'],['pow','파워'],['eye','선구'],['spd','주력']];
  return `<div class="gpb-compare">${tools.map(([k,l])=>`<span>${l} ${rchipG(rTool(report,k,p),report.exact)}</span>`).join('')}<button class="lnk" type="button" data-a="player" data-v="${p.id}">상세 ›</button></div>`;
}

function gpPrepFoot(D,chk,odds,g,m,game){
  const cost=gpRelCost(odds,m), res=UI.gpRes, err=chk.err[0]||res?.err?.[0];
  const edits=odds.length, problems=odds.filter(o=>!o.back&&o.p<GP_DIS);
  const mod=odds.find(o=>o.fix?.length), done=res?.lines?.find(x=>x.dis||x.fix?.length);
  const reaction=problems.length?`${problems[0].l}${problems.length>1?' 외 '+(problems.length-1)+'건':''}에 이견이 있습니다. ${UI.gpPanel==='summary'?'합의하시면 따르겠습니다.':'초안 검토에서 확인하세요.'}`
    :mod?`${mod.fix.slice(0,2).join(', ')} 자리는 경기 당일 다시 보겠습니다.`
    :cost?'최근 7일 안에 다시 바꾸면 감독과의 관계에 영향이 있습니다.'
    :'좋습니다. 합의하면 다음 경기부터 이대로 가겠습니다.';
  const state=err?'수정 필요':edits?'초안 '+edits+'건':res?.lines?.length?'합의 완료':g?'합의안 적용 중':'감독 기본안';
  const say=err|| (edits?reaction:done?'감독이 남긴 의견을 합의 결과에서 확인하세요.':(g?'바꿀 때까지 유지합니다. 부상이나 피로에 따라 실제 선발은 달라질 수 있습니다.':'코치 의견을 반영하거나 직접 바꾼 뒤 감독과 합의하세요.'));
  const dis=UI.advRun?' disabled':'';
  const actions=edits||err?`<button type="button" class="btn small" data-a="gpReset"${dis}>초안 취소</button><button type="button" class="btn primary" data-a="gpSend"${err?' disabled':dis}>합의하기</button>`
    :`${g?`<button type="button" class="btn small" data-a="gpPrepDelegate"${dis}>감독에게 맡기기</button>`:''}${game?`<button type="button" class="btn primary" data-a="matchOpen"${dis}>경기 전 브리핑</button>`:''}`;
  return `<footer class="gpb-footer"><div class="gpb-state" role="status">
    <b class="${err?'bad':edits?'warn':g?'good':''}">${state}</b>
    <span>${esc(m.name)} · 관계 ${Math.round(gpRel(m))}${cost?` <b class="bad">${cost} 예정</b>`:''}</span>
    <div class="${err||problems.length?'warn':''}">${esc(say)}</div>
  </div><div class="gpb-actions">${actions}</div></footer>`;
}
function gpPrepView(D,chk,odds,g,m){
  const game=gpNextMatch(), base=gplDefault();
  if(D._prepDay!==G.day){
    D._prepDay=G.day;
    if(!odds.length&&!UI.gpRes)UI.gpH=game?.hand||'R';
    UI.gpSel=null;
  }
  const hand=UI.gpH==='L'?'L':'R', compact=matchMedia('(max-width:900px)').matches;
  const view=[['staff','작전 회의'],...(compact?[['line','타순']]:[]),['tac','팀 작전']];
  if(odds.length||chk.err.length||UI.gpRes?.lines?.length)view.push(['summary',odds.length||chk.err.length?'초안 검토':'합의 결과']);
  const panel=view.some(([k])=>k===UI.gpPanel)?UI.gpPanel:'staff';
  if(UI.gpPanel==='summary'&&panel!=='summary')UI.gpPanel=panel;
  const tabs=`<div class="seg gpb-switch no-hoist" role="group" aria-label="경기 준비 보기">${view.map(([k,label])=>`<button type="button" data-a="gpPanel" data-v="${k}" class="${panel===k?'on':''}" aria-pressed="${panel===k}">${label}</button>`).join('')}</div>`;
  const support=panel==='summary'?gpPrepChanges(D,base,odds,chk):
    panel==='tac'?gpPrepTactics(D,base,game?.ours):panel==='line'?'':gpPrepStaff(D,base,gpPrepMeeting(base,hand,game),m);
  return `<div class="gp-wrap gp-v5 ws-own gpb-root" data-panel="${panel}">
    ${gpPrepNav()}${gpPrepHero(game)}
    <div class="gpb-main">
      ${gpPrepLineup(D,base,hand,game,chk.warn)}
      <section class="gpb-staff" aria-label="작전 회의와 팀 작전">${tabs}<div class="gpb-detail gpb-${panel}-scroll">${['staff','tac'].includes(panel)?gpToolBar(D,game):''}${support}</div></section>
    </div>
    ${gpPrepFoot(D,chk,odds,g,m,game)}
  </div>`;
}

/* Both reports render a snapshot. No lookup of today's ratings or names. */
function gpReelGame(m){
  if(!m?.gpBrief?.reel?.length||m.sgid==null||G.unemp||m.ctx?.tid!==G.user||ibSpoiled(m))return -1;
  return G.games.findIndex(g=>g.gid===m.sgid&&g.gpReview&&g.pbp?.length&&m.gpBrief.reel.every(i=>g.pbp[i]));
}
function gpReelLinks(m){
  const g=G.games[gpReelGame(m)];
  if(!g)return '';
  const {reel,cues}=m.gpBrief;
  const chapters=reel.map(k=>`<button type="button" class="btn small" data-a="gpReplay" data-v="${esc(m.id)}|${k}">${gpInning(g.pbp[k][0])} · ${esc(cues?.[k]||'작전 장면')}</button>`);
  return `<button type="button" class="btn small gpb-replay" data-a="gpReplay" data-v="${esc(m.id)}">작전 하이라이트 보기</button>
    <details class="gpb-chapters" data-k="gp-clips:${esc(m.id)}"><summary>장면 선택 · ${chapters.length}개</summary><div>${chapters.join('')}</div></details>`;
}
function gpBriefHTML(report,m){
  const stats=report.keyStats?`<div class="gpb-score">${report.keyStats.map(([label,value])=>`<div><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('')}</div>`:'';
  const replay=m&&report.type==='post'?gpReelLinks(m):'';
  const extra=m&&!m.part&&m.ctx?.tid===G.user&&!G.unemp&&!ibSpoiled(m)&&!spoilG();
  const series=extra&&report.series?.starts?gpSeriesPanel(report.series,null,m):'';
  const details=extra?gpSeriesDetails(m):'';
  const mode=extra?gpDeliveryControls():'';
  const rows=report.decisions?.length?report.rows.slice(0,-report.decisions.length):report.rows;
  return `<div class="gpb-report">${gpFallHeader(report)}${stats}<p>${esc(report.head)}</p>${gpFallTotals(report,m,extra)}${series}${details}${replay}${gpDecisionRows(report,m)}${report.type==='post'&&extra?gpBriefExtra(report,m):''}<dl>${rows.map(([title,value])=>`<div><dt>${esc(title)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>${report.type==='pre'?gpBriefExtra(report,m):''}<p>${esc(report.follow)}</p>${mode}</div>`;
}
Object.assign(A,{
  gpPrepOpen(v){
    if(UI.advRun||spoilG())return toast('진행이나 중계를 마친 뒤 경기 준비를 열어 주세요.');
    if(v){
      const m=mailById(v);
      if(!m?.gpBrief||ibSpoiled(m)||G.unemp||m.ctx?.tid!==G.user)return;
    }
    gpChooseTab('prep'); UI.gpH=gpNextMatch()?.hand||'R';
    A.go('roster:gplan');
  },
  gpPanel(v){
    if(!['staff','line','tac','summary'].includes(v))return;
    UI.gpPanel=v; UI.gpSel=null; render();
  },
  gpUndoLine(k){
    if(UI.advRun||!GP_LINES.includes(k)||G.unemp||spoilG())return;
    const D=gpDraft(), base=gplDefault();
    D[k]=base[k]; UI.gpRes=null; UI.gpSel=null; UI.gpFieldRow=null;
    if(!gpChanged(D).size)UI.gpPanel='staff';
    render();
  },
  gpPrepDelegate(){
    const g=gpCur(G.user);
    if(UI.advRun||!g||spoilG())return;
    saveConfirm({head:'경기 운영',subj:'모든 합의안을 지우고 감독에게 맡길까요?',
      lines:[Object.keys(g.L).map(k=>GP_LBL[k]).join(' · '),'다음 경기부터 감독의 기본 운영을 따릅니다.'],
      ok:'감독에게 맡기기',no:'취소'},()=>{if(g===gpCur(G.user))A.gpClearAll();});
  },
  gpPrepUse(v){
    if(UI.advRun||G.unemp||!gpMgr(G.user)||spoilG())return;
    const D=gpNorm(gpDraft()), hand=UI.gpH==='L'?'L':'R';
    const list=v==='manager'?[{hand,line:gpNat()['ln'+hand]}]:
      gpPrepMeeting(gplDefault(),hand).items.filter(x=>v==='all'||x.k===v);
    if(!list.length)return;
    const next=gpPrepPatch(D,list);
    if(!GP_LINES.some(k=>!gpSame(k,next,D)))return toast('현재 초안과 같습니다.');
    UI.gpD=next; UI.gpRes=null; UI.gpSel=null; UI.gpFieldRow=null;
    render();
  },
  gpBriefInbox(v){
    UI.mf='tactics'; UI.mfPriority='all'; UI.mfFrom=null; UI.mfUnread=false;
    UI.ibSel=null; UI.ibOpen=null; UI.mailFocus=null; UI._ibFirst=true;
    const m=v&&mailById(String(v).split('~')[0]);
    UI.gpPart=v&&String(v).includes('~')?v:null;
    if(m?.gpBrief&&!ibSpoiled(m))return A.openMail(m.id);
    A.go('inbox');
  },
  gpReplay(v){
    if(UI.cast||UI.castRet||G.castHold||G.live||UI.advRun||spoilG())return toast('진행 중인 경기를 마친 뒤 다시 볼 수 있습니다.');
    const [id,chapter]=String(v).split('|'), m=gpSeriesMail(id), i=gpReelGame(m);
    if(i<0)return toast('이 경기의 중계 기록이 남아 있지 않습니다.');
    /* The broadcast's edited recap ends on the final play. Keep the mail
       selected beneath it, with no live-game cursor or change to the save. */
    const g=G.games[i], picks=new Set([...m.gpBrief.reel,g.pbp.length-1]);
    const edit=castSceneIndex(g,[...picks].map(k=>({kind:'play',why:'recap',s:k,j:k+1,half:g.pbp[k][0],cue:m.gpBrief.cues?.[k]||(k===g.pbp.length-1?'마지막 장면':'작전 장면')})),true);
    const jump=chapter!=null&&m.gpBrief.reel.includes(+chapter)?+chapter:null;
    const recap={games:[i],index:0,tactics:true,edit,jump};
    UI.cast={g:i,recap,k:jump??edit.scenes[0].s,hlOpen:jump!=null,play:true,pre:0,spd:UI.castSpd||1,mode:'key'};
    render();
  },
  gpReviewBox(v){
    const m=gpSeriesMail(v);
    if(!m?.gpBrief||m.sgid==null||ibSpoiled(m)||G.unemp||m.ctx?.tid!==G.user)return;
    const i=G.games.findIndex(g=>g.gid===m.sgid);
    if(i<0)return toast('이 경기의 박스스코어는 보관 기간이 지났습니다.');
    A.openGame(String(i));
  }
});
