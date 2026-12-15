/* Confidential communication between the school and one scouting department.
   Neither this panel nor its news links read another club's scouting grades. */
const hsrDue=s=>hsrRows(s).filter(r=>r.state==='ask'&&G.day<=r.due).length;
const hsrDate=d=>dobj(d).y===G.year?dmd(d):dobj(d).y+'년 '+dmd(d);
const hsrFlag=r=>`<span class="hsr-state ${r.state==='ask'||r.state==='sent'?'warn':r.state==='met'?'good':''}">${HSR_STATES[r.state]}</span>`;
const hsrSelected=(list,k,id)=>list.find(x=>hsrSame(x[k],id))||list[0];
const hsrField=(a,n,opts,v)=>`<label class="hsr-field"><b>${n}</b>${amDeskSelect(a,n,opts,v)}</label>`;
// Only count the current domestic roster. Schools can compare public
// positions, never an internal depth chart or a scout's draft preferences.
const hsrPosition=p=>p.isP?'투수':Object.hasOwn(POSK,p.pos)?POSK[p.pos]:'';
function hsrPositionCounts(p,club){
  const label=hsrPosition(p);
  if(!label)return null;
  const row={label,regular:0,development:0,service:0};
  for(const x of club){
    if(x.foreign||x.prospect||x.retired||x.joinY>G.year)continue;
    if(p.isP?!x.isP:x.isP||x.pos!==p.pos)continue;
    if(milServing(x))row.service++;
    else if(x.ys)row.development++;
    else row.regular++;
  }
  return row;
}
function hsrPositionLine(row){
  if(!row)return '';
  const tip='오늘 이 구단에 소속된 국내 선수를 주 포지션으로 셉니다. 투수는 선발과 불펜을 합칩니다. 군 복무자는 별도로 표시하고, 부상자는 소속 인원에 포함합니다. 구단의 지명 계획과는 다를 수 있습니다.';
  return `<small class="hsr-count">국내 ${row.label} · 정식 ${row.regular}명 · 육성 ${row.development}명 · 군 복무 ${row.service}명 ${hiI(tip)}</small>`;
}
function hsrDraftView(s,rows){
  if(rows.length>=HSR_LIMIT)return hsoNote('올해 두 명의 선수를 소개했습니다. 각 구단의 답변과 관찰 결과를 확인하세요.');
  const candidates=hsrPeople(s), clubs=hsrClubs(s);
  const p=hsrSelected(candidates,'id',UI.hsrPlayer), c=hsrSelected(clubs,'tid',UI.hsrClub);
  const note=hsoNote('공식전에 출전하고 선수·보호자가 동의한 부원을 한 해 두 명까지 소개합니다. 선수당 한 번입니다.');
  if(!p)return note+hsoNote('올해 등록한 부원이 없습니다.');
  let body=note+hsrField('hsrPlayer','소개할 부원',candidates.map(x=>[x.id,x.gr+'학년 · '+x.n+' · '+(hsrPosition(x)||x.pos)+(x.why?' · 보류':'')]),p.id);
  body+=hsoRow(`<b>${esc(p.n)}</b> <small>${esc(p.line||'올해 공식전 기록 없음')}</small>`,p.why?'':`<span class="good">자료 공유 동의</span>`);
  if(p.why)body+=hsoNote(esc(p.why));
  const a=hsrSelected(p.strengths,'k',UI.hsrSkill);
  if(a){
    body+=`<div class="hsr-evidence">${amDeskSeg('hsrSkill',p.strengths.map(x=>[x.k,HSR_ATTR[x.k]]),a.k)}
      <b>${esc(a.txt)}</b><small>올해 공식 기록 · 연습경기 제외</small></div>`;
  }
  if(!c)return body+hsoNote('지금은 연락할 담당자가 없습니다. 스카우트가 학교를 방문하거나 동문이 입단하면 이곳에서 구단을 확인하세요.');
  const counts=new Map(clubs.map(x=>[x.tid,hsrPositionCounts(p,rosterFilter(x.tid,()=>true))]));
  const choices=clubs.map(x=>{
    const d=counts.get(x.tid);
    return [x.tid,tshort(x.tid)+' · '+(d?'정식 '+d.label+' '+d.regular+'명':x.reasons[0])];
  });
  body+=hsrField('hsrClub','연락할 구단',choices,c.tid);
  body+=`<div class="hso-lead">${hsoArt('visit')}<div><b>${esc(tshort(c.tid))} · ${esc(c.who)} 스카우트</b>
    <small>${esc(c.reasons.join(' · '))}</small></div></div>${hsrPositionLine(counts.get(c.tid))}`;
  const field=c.direct?dmd(c.d)+'에 우리 학교를 직접 본 스카우트에게 전달 · 2일 내 회신':'최근 28일 이내에 직접 본 담당자에게만 가능합니다.';
  for(const [mode,label,help] of [['field','현장 어필',field],['letter','추천서 보내기','구단 스카우트팀에 공식 기록 전달 · 5일 내 회신']]){
    const why=hsrCan(s,p,c,mode,a?.k), send=mode==='field'?c.who+' 스카우트에게':tshort(c.tid)+' 구단에';
    const text=send+' '+p.n+' 선수를 소개합니다. '+(a?.txt||'')+' 기록을 공유하고 올해 소개 한 자리를 씁니다.';
    body+=hsoRow(`<small>${esc(help)}</small>`,hsoButton('refer',p.id,label,text,why,a?.k||'',[c.tid,mode,c.sid].join('|')));
  }
  const why=hsrCan(s,p,c,'letter',a?.k);
  if(why&&why!==p.why)body+=`<p class="warn hso-note">${esc(why)}</p>`;
  return body+hsoNote('연고나 동문, 근무·교류·관찰 이력이 있는 구단에만 추천할 수 있습니다. 운영비나 레슨을 신청할 협력 구단은 바뀌지 않습니다.');
}
function hsrInterviewPrompt(s,r){
  if(r.state!=='ask'||G.day>r.due||!r.consent)return '';
  const d=hsrSlot(s,r);
  const why=!hsrClear(hsrMember(s,r))?'선수의 참여가 어렵습니다.':!d?'지금은 면담 가능한 날이 없습니다.':'';
  const topic=Object.hasOwn(HSR_TOPICS,UI.hsrTopic)?UI.hsrTopic:'review', [q]=hsrTalk({...r,topic});
  return `<div class="hsr-interview"><b class="warn">${dmd(r.due)}까지 면담 회신</b>
    <small>선수와 보호자가 동의했습니다. 지도자가 동석하는 방과 후 영상 면담입니다.</small>
    ${amDeskSeg('hsrTopic',Object.entries(HSR_TOPICS),topic)}
    <b>“${esc(q)}”</b>
    <small>${esc(why||dmd(d)+'에 참여 가능합니다.')}</small>
    <div class="ui-tools">${hsoButton('meet',r.key,'면담 사양',r.n+' 선수의 면담을 사양합니다. 관찰 기록은 유지합니다.','','no')}
      ${hsoButton('meet',r.key,'면담 확정',dmd(d||G.day)+' · '+r.n+' 선수와 '+r.ob.n+' 스카우트가 '+HSR_TOPICS[topic]+'에 관해 이야기합니다.',why,topic,d||'')}</div></div>`;
}
function hsrLetter(s,r,club=false,roster){
  const old=r.y!==G.year;
  const name=r.outcome?amDeskPlayers(r.outcome.id,r.n):old?esc(r.n):amDeskPlayers(r.id,r.n);
  const details=[hsrDate(r.d)+' · '+hsrLabel(r)+' · '+r.via+' · '+r.sc+' 스카우트'];
  if(r.state==='sent')details.push(dmd(r.reply)+'까지 검토합니다.');
  if(r.state==='pass')details.push('구단이 올해는 추가 관찰을 보류했습니다.');
  if(r.state==='miss')details.push('일정 안에 선수를 직접 만나지 못했습니다.');
  if(r.state==='watch')details.push(dmd(r.until)+'까지 학교 방문과 경기 출장을 검토합니다.');
  if(r.ob)details.push(dmd(r.ob.d)+' · '+r.ob.n+' 스카우트 · '+r.ob.via+(r.ob.box?' · '+r.ob.box:''));
  if(r.state==='seen')details.push('관찰을 마쳤습니다. 추가 면담은 없습니다.');
  if(r.state==='ask'&&club)details.push('학교에 면담을 요청했습니다. '+dmd(r.due)+'까지 회신을 기다립니다.');
  if(['book','met'].includes(r.state))details.push(dmd(r.at)+' · '+HSR_TOPICS[r.topic]+' 영상 면담'+(r.state==='book'?' 예정':''));
  if(r.second)details.push(dmd(r.second.d)+' · '+r.second.n+' 스카우트가 '+r.second.via+'에서 재관찰했습니다.');
  if(r.outcome)details.push(r.outcome.y+'년 졸업반 · '+r.outcome.name+(r.outcome.tid===r.tid?' · 추천을 받은 구단이 지명':''));
  let dialogue='';
  if(r.state==='met'){
    const [q,a]=hsrTalk(r);
    dialogue=`<div class="hsr-interview"><small>비공개 면담 기록</small><b>${esc(r.ob.n)}　${esc(q)}</b>
      <span>${esc(r.n)}　“${esc(a)}”</span></div>`;
  }
  const actions=old?'':club?hsrReplyView(r):hsrInterviewPrompt(s,r);
  const where=club?r.sch:tshort(r.tid);
  return `<article class="hsr-letter" data-letter="${esc(r.key)}">
    <div class="hsr-top"><b>${esc(where)} · ${name} <small>${r.g}학년 · ${esc(hsrPosition(r)||r.pos)}</small></b>${hsrFlag(r)}</div>
    ${club&&r.state==='sent'&&roster?hsrPositionLine(hsrPositionCounts(r,roster)):''}
    <div class="hsr-line"><span class="hso-job">${HSR_ATTR[r.k]}</span> ${esc(r.txt)}</div>
    <small>${esc(r.line)}</small>
    <ol class="hsr-track">${details.map(t=>'<li>'+esc(t)+'</li>').join('')}</ol>${dialogue}${actions}
  </article>`;
}
function hsrSchoolView(s){
  const now=hsrRows(s), rows=now.slice().sort((a,b)=>+(b.state==='ask')-+(a.state==='ask'));
  const last=hsrRows(s,G.year-1).concat(hsrRows(s,G.year-2));
  let list=rows.map(r=>hsrLetter(s,r)).join('')||hsoNote('추천서를 보내면 여기에 구단의 답변과 담당 스카우트의 방문 기록이 남습니다.');
  if(last.length)list+=`<details><summary>지난 두 해에 소개한 선수 ${last.length}명</summary>${last.map(r=>hsrLetter(s,r)).join('')}</details>`;
  const left=csec('우리 선수 소개',hsrDraftView(s,now),'3~7월 · '+now.length+'/'+HSR_LIMIT+'명');
  const right=csec('관찰과 면담',list+hsoNote('소개한 선수의 경기를 먼저 검토합니다. 관찰이나 지명이 보장되지는 않습니다. 면담 내용은 학교와 해당 구단에서만 봅니다.'),hsoLink('press','현장 소식'));
  return hsrDue(s)?hsoCol(right,left):hsoCol(left,right);
}
function hsrReplyView(r){
  if(r.state!=='sent'||r.tid!==ME()||G.day>r.reply)return '';
  const ask=UI.hsrReply;
  if(ask?.tid===ME()&&ask.key===r.key&&ask.d===G.day){
    const yes=ask.decision==='watch';
    return `<div class="hso-confirm"><span>${esc(r.n)} · ${yes?'기존 출장 범위에서 우선 검토합니다.':'이번 관찰을 보류합니다.'}</span>
      <div class="ui-tools"><button class="btn small" data-a="hsrCancel">취소</button>
      <button class="btn small primary" data-a="hsrConfirm">확정</button></div></div>`;
  }
  return `<div class="ui-tools"><button class="btn small" data-a="hsrReply" data-id="${esc(r.key)}" data-v="pass">관찰 보류</button>
    <button class="btn small primary" data-a="hsrReply" data-id="${esc(r.key)}" data-v="watch">우선 관찰</button></div>`;
}
function hsrClubView(){
  if(!hsrOffice())return '';
  const all=hsrInbox(), n=all.filter(x=>x.state==='sent').length;
  const legend=hsoNote('학교에서 동의를 받아 보낸 공식전 기록입니다. 우선 관찰은 기존 출장과 학교 방문 일정에 반영합니다. 회신 기한에 담당 스카우트가 미결 건을 판단합니다.');
  const roster=n?rosterFilter(ME(),()=>true):null;
  const rows=all.length?`<div class="hsr-inbox">${all.map(r=>hsrLetter(G.schools[r.sch],r,true,roster)).join('')}</div>`:
    hsoNote('아직 우리 구단에 들어온 추천서가 없습니다. 연고, 동문, 지도자 근무, 교류나 관찰 이력이 있는 고교에서 선수를 소개할 수 있습니다.');
  return `<div class="hso">${csec('우리 구단에 온 추천서',legend+rows,'검토 중 '+n+' · 올해 '+all.length+'명')}</div>`;
}
function hsrInClub(){
  return hsrOffice()&&UI.tab==='league'&&UI.lseg==='am'&&UI.it?.amhub==='local'&&UI.amDesk==='refs';
}
Object.assign(A,{
  hsrPlayer(v){hsoChange({hsrPlayer:v,hsrSkill:null});},
  hsrSkill(v){hsoChange({hsrSkill:v});},
  hsrClub(v){hsoChange({hsrClub:v});},
  hsrTopic(v){hsoChange({hsrTopic:v});},
  hsrPressTopic(v){hsoChange({hsrPressTopic:v});},
  hsrReply(v,el){
    if(!hsrInClub())return;
    amDeskUpdate({hsrReply:{key:el.dataset.id,tid:ME(),d:G.day,decision:v}});
  },
  hsrCancel(){amDeskUpdate({hsrReply:null});},
  hsrConfirm(){
    const a=UI.hsrReply;UI.hsrReply=null;
    if(!hsrInClub()||!a){toast('받은 추천서를 다시 확인하세요.');render();return;}
    const w=hsrRespond(a.tid,a.key,a.d,a.decision);
    if(w)toast(w);
    else{save();toast(a.decision==='watch'?'스카우트가 일정을 검토합니다.':'이번 관찰을 보류했습니다.');}
    render();
  }
});
