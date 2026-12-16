/* Program office in the shared director view. Only the final confirmation
   passes a command to the engine. The outer amateur page owns the scroll. */
const HSO_TABS=[['man','학생 매니저'],['coach','코치·연수'],['games','연습리그'],['lesson','원포인트 레슨'],['aid','학부모·후원'],['ref','선수 추천'],['press','현장 소식']];
const HSO_ART={visit:1,press:2,mentor:0,kit:3,league:1,study:0,star:0,us:1};
const hsoLink=(tab,text)=>`<button class="btn small" data-a="hsoGo" data-v="${tab}">${esc(text)} ›</button>`;
const hsoNote=txt=>`<p class="hso-note">${txt}</p>`;
const hsoRow=(a,b)=>`<div class="hso-line"><div>${a}</div><div>${b}</div></div>`;
const hsoCol=(a,b)=>`<div class="hso-cols"><div>${a}</div><div>${b}</div></div>`;
const hsoTab=()=>HSO_TABS.some(([v])=>v===UI.hsoTab)?UI.hsoTab:'man';
function hsoImage(sheet,i,label,cls=''){
  if(typeof document!=='undefined'&&!document.getElementById('hso-sheets')){
    const css=document.createElement('style');css.id='hso-sheets';
    css.textContent=HS_OFFICE_SHEETS.map((src,k)=>'.hso-s'+k+'{background-image:url("'+src+'")}').join('');
    document.head.appendChild(css);
  }
  const n=sheet===2?2:4, size=n*1.025, pos=x=>((size*(x+.5)/n-.5)/(size-1)*100).toFixed(3)+'%';
  return `<span class="hso-photo hso-s${sheet} ${cls}" role="img" aria-label="${esc(label)}" style="background-size:${size*100}%;background-position:${pos(i%n)} ${pos(Math.floor(i/n))}"></span>`;
}
const hsoPortrait=(m,c='')=>hsoImage(Math.floor(m.pic/16),m.pic%16,m.nm+' 학생 매니저 프로필','hso-face '+c);
const hsoArt=k=>hsoImage(2,HSO_ART[k]??1,hsoNewsKinds[k]+' 자료 사진','hso-news-photo');
function hsoButton(k,id,label,confirm,reason='',v='',w=''){
  const a=UI.hsoAsk, x=String(id);
  if(!reason&&a&&a.n===hsDir()?.n&&a.d===G.day&&a.tab===hsoTab()&&a.k===k&&a.id===x&&a.v===String(v)&&a.w===String(w)){
    return `<div class="hso-confirm" role="group" aria-label="운영 결정 확인"><span>${esc(confirm)}</span><div class="ui-tools">
      <button class="btn small" data-a="hsoCancel">취소</button><button class="btn small primary" data-a="hsoConfirm">확정</button></div></div>`;
  }
  return `<button class="btn small${reason?'':' primary'}" data-a="hsoAsk" data-v="${k}" data-id="${esc(x)}" data-x="${esc(String(v))}" data-y="${esc(String(w))}"${reason?' disabled title="'+esc(reason)+'"':''}>${esc(label)}</button>`;
}
function hsoOffice(J,s){
  const tab=hsoTab(), p=s.hso?.press, open=p?.state==='open'&&G.day<=p.due;
  const pending=hsrDue(s);
  const options=HSO_TABS.map(([k,n])=>[k,n+(k==='press'&&open?' 1':k==='ref'&&pending?' '+pending:'')]);
  let body;
  if(tab==='man')body=hsoStudentView(s);
  if(tab==='coach')body=hsoCoachView(s);
  if(tab==='games')body=hsoGamesView(s);
  if(tab==='lesson')body=hsoLessonView(s);
  if(tab==='aid')body=hsoAidView(s);
  if(tab==='ref')body=hsrSchoolView(s);
  if(tab==='press')body=hsoPressView(s);
  return `<div class="hso" data-office="${tab}"><div class="ui-bar hso-bar"><h2 class="sec">야구부 운영실</h2>${amDeskSeg('hsoGo',options,tab)}</div>${body}</div>`;
}
function hsoManagerEffects(m){
  if(m.r==='kit')return '공용 장비비 월 '+(8+Math.min(10,m.xp))+'만 원 절약';
  if(m.r==='road')return '친선·연습 경기 피로 −'+(1+Math.min(2,Math.floor(m.xp/5)));
  return '연습리그 출전 1·2학년 성장 +'+(m.xp>=5?'0.02':'0.01')+'/경기';
}
const HSO_INTEREST={
  stat:['전력분석','스포츠 기록원','데이터 분석'],
  kit:['스포츠용품 기획','장비 연구','구단 운영'],
  road:['스포츠 행정','대회 운영','선수단 매니저']
};
function hsoManagerInfo(m){
  const aim=HSO_INTEREST[m.r][rngHash('career',m.id)%3];
  return `<div class="hso-name"><b>${esc(m.nm)}</b> <span class="small muted">${hsoGrade(m)}학년</span></div>
    <span class="hso-job">${HSO_MGR[m.r]}</span><span class="small muted">경험 ${m.xp} · 희망 진로 ${aim}</span>`;
}
function hsoStudentView(s){
  const active=hsoManagers(s), list=hsoApplicants(s), old=s.hso?.past||[];
  const joined=active.map(m=>`<div class="hso-profile">${hsoPortrait(m,'hso-large')}<div>${hsoManagerInfo(m)}
    <span class="hso-effect">${esc(hsoManagerEffects(m))}</span><span class="small muted">${m.gy}년까지 활동</span></div></div>`).join('');
  const room=HSO_CAP-active.length;
  const blanks=room?`<div class="hso-blank"><b>${room}명 선발 가능</b>${hsoNote('장비 관리로 매달 비용을 아끼거나, 기록 분석과 원정 운영으로 연습경기를 도울 수 있습니다.')}</div>`:'';
  const roles=csec('활동 중인 학생',joined+blanks+hsoNote('학생이 자원하는 교내 활동입니다. 선발할 때 학교가 활동복과 기록 도구에 '+hsqWon(HSO_FEE)+'을 한 번 지출합니다. 같은 역할은 한 명이 맡습니다.'),`<b>${active.length} / ${HSO_CAP}명</b>`);
  const pool=list.map(m=>{
    const reason=hsoAdmitWhy(s,m), label=hsoManager(s,m.r)?'담당 있음':room?'선발':'정원 마감';
    return `<article class="hso-person">${hsoPortrait(m)}<div>${hsoManagerInfo(m)}
      <span class="hso-effect">${esc(hsoManagerEffects(m))}</span>
      ${hsoButton('admit',m.id,label,m.nm+' 학생에게 '+HSO_MGR[m.r]+'을 맡기고 학교 계좌에서 '+hsqWon(HSO_FEE)+'을 씁니다.',reason)}</div></article>`;
  }).join('');
  const candidates=csec('학생 매니저 지원서',`<div class="hso-board">${pool}</div>`+
    hsoNote('활동할 때마다 경험이 쌓입니다. 3학년을 마치면 졸업하고 새해에 지원자를 다시 모집합니다. 프로필은 가상 인물입니다.'),`<span class="small muted">${G.year}년 · 선발 시 ${hsqWon(HSO_FEE)}</span>`);
  const past=old.length?csec('졸업한 매니저',old.map(m=>hsoRow(`<span class="hso-inline">${hsoPortrait(m,'hso-mini')}<b>${esc(m.nm)}</b> ${HSO_MGR[m.r]}</span>`,`${m.gy}학년도`)).join('')):'';
  return `<div class="hso-students"><div>${candidates}</div><div>${roles}${past}${hsoLink('games','연습리그 일정')}</div></div>`;
}
function hsoCountPrompt(s){
  const p=UI.hsoCount;
  if(!p||p.n!==s.n||p.d!==G.day)return '';
  const v=hsoCountPlan(s,p.count);
  if(v.why||v.key!==p.key||!v.list.length)return '';
  const roster=v.list.map(c=>esc(c.nm)+'('+HSO_ROLES[c.r]+')').join(' · ');
  return `<div class="hso"><div class="hso-confirm" role="group" aria-label="코치 인원 확인">
    <span>${roster} · ${v.add?'선임':'계약 종료'}. 다음 달 코치 ${p.count}명 · 월 급여 합계 ${hsqWon(hsoRound(hsoSalary(s)*p.count/12))}</span>
    <div class="ui-tools"><button class="btn small" data-a="hsdAstCancel">취소</button>
    <button class="btn small primary" data-a="hsdAstConfirm">확정</button></div></div></div>`;
}
function hsoCoachView(s){
  const list=hsoCrew(s), applicants=hsoCandidates(s), o=s.hso, salary=hsoSalary(s), t=o?.training;
  const staff=list.map(c=>hsoRow(`<b>${esc(c.nm)}</b> · ${HSO_ROLES[c.r]} <span class="muted">${c.a}세</span>
    <small>${c.y0}년 부임 · ${esc(c.cp?cpCar(c.cp.ch)||'지도자 과정 수료':'지역 지도자')}</small>`,
    `<b>지도력 ${c.dv}</b><small>월 +${hsoCoachMonth(c)}</small>
    ${hsoButton('release',c.id,'계약 종료',c.nm+' 코치와 계약을 마칩니다. 다음 달부터 급여를 지급하지 않습니다.'+(o?.hired?.[c.r]===G.year?' 올해 이 보직에 새 코치를 선임할 수 없습니다.':''),hsoReleaseWhy(s,c))}`)).join('');
  const ext=s.cpAssist;
  const main=csec('전담 코치',staff+(ext?hsoRow('<b>'+esc(ext.nm)+'</b> · 현장 실습',HSO_ROLES[hsoPoolRole(ext)]+' 보조'):'')+
    hsoNote('코치 1인당 연 '+hsqWon(salary)+' · 현재 월 급여 합계 '+hsqWon(hsoRound(salary*list.length/12))+'. 담당 훈련은 투수의 제구·구위, 타자의 타격·선구, 야수의 수비·주루 성장에 반영합니다.'),`<b>${list.length} / 3명</b>`);
  const projected=hsoForecast(s,1)?.at(-1)?.cash;
  const pool=csec('이번 달 코치 후보',applicants.map(c=>{
    const current=list.find(x=>x.r===c.r), w=hsoHireWhy(s,c);
    const from=c.cp?((c.tie===3?'동문 · ':c.tie===1?'연고 · ':'')+(cpCar(c.cp.ch)||'지도자 과정 수료')):'지역 지도자';
    const msg=(current?current.nm+' 코치 후임으로 ':'')+c.nm+' 코치를 선임합니다. 연 '+hsqWon(salary)+', 다음 달부터 지급합니다.'+(!current&&projected!=null?' 석 달 뒤 예상 잔액 '+hsoBalance(projected)+'.':'');
    return hsoRow(`<b>${esc(c.nm)}</b> <span class="muted">${c.a}세</span> · ${HSO_ROLES[c.r]} <b class="hso-job">${c.dv}</b>
      <small>${esc(from)}${w?' · '+esc(w):current?' · 현 '+esc(current.nm)+' '+current.dv:''}</small>`,
      hsoButton('hire',c.id,current?'교체':'영입',msg,w));
  }).join('')+hsoNote('보직마다 1년에 한 번 선임합니다. 석 달 급여 '+hsqWon(salary/4)+'이 필요합니다. 퇴임한 프로·대학 출신 코치는 다시 다른 팀과 협상할 수 있습니다.'));
  let training='';
  if(t?.y===G.year){
    training=hsoRow(`<b>${esc(t.staff)}</b> · ${esc(t.n)}<small>${dmd(t.d)} ~ ${dmd(t.end)} · ${esc(t.topic)}</small>`,t.left?'중단':t.done?'수료 · 지도력 +'+t.gain:'연수 중');
  }else if(list.length){
    const c=list.find(x=>String(x.id)===UI.hsoCoach)||list[0];
    training=amDeskSelect('hsoCoach','연수 대상 코치',list.map(x=>[x.id,x.nm+' · '+HSO_ROLES[x.r]]),c.id);
    for(const key of ['college','farm']){
      const h=hsoHost(s,key,c.r); if(!h)continue;
      const w=hsoStudyWhy(s,c,h);
      training+=hsoRow(`<b>${esc(h.n)}</b> · ${esc(h.tutor)}<small>${esc(h.topic)} · ${h.days}일 · 지도력 +${Math.min(h.gain,80-c.dv)}${w?' · '+esc(w):''}</small>`,
        hsoButton('study',c.id,hsqWon(h.cost),c.nm+' 코치를 '+h.n+'에 보냅니다. 경비 '+hsqWon(h.cost)+'을 지급합니다.',w,key));
    }
  }else training=hsoNote('코치를 먼저 선임하세요.');
  return hsoCol(main+csec('국내 지도자 연수',training,`<span class="small muted">연 1명</span>`),pool);
}

function hsoFixture(s,l,readOnly=false){
  const table=hsoTable(l);
  const rank=`<div class="tw"><table class="tbl hso-table"><thead><tr><th>학교</th><th>승</th><th>무</th><th>패</th><th>득실차</th><th>승점</th></tr></thead><tbody>${table.map((r,i)=>{
    const diff=r.rs-r.ra;
    return `<tr class="${r.n===s.n?'hso-me':''}"><td>${amLnkS(r.n)}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${diff>0?'+':''}${diff}</td><td><b>${2*r.w+r.d}</b></td></tr>`;
  }).join('')}</tbody></table></div>`;
  const matches=l.days.map((d,i)=>{
    const pairs=HSO_PAIRS[i].map(([a,b])=>{
      const h=l.teams[a], away=l.teams[b], g=l.games.find(x=>x.h===h&&x.d===d);
      const score=g?g.off?'취소':g.as+' – '+g.hs:'대';
      const line=`<span class="hso-match"><span>${esc(away)}</span><b>${score}</b><span>${esc(h)}</span></span>`;
      if(!g||g.off)return line;
      const stars=g.stars.filter(Boolean).map(x=>`<small>${esc(x.n)} · ${esc(x.b)}</small>`).join('');
      return `<details class="hso-game"><summary>${line}</summary>${stars}${g.scout?`<small>${esc(tshort(g.tid))} ${esc(g.scout)} 스카우트 관전</small>`:'<small>스카우트 관전 기록 없음</small>'}</details>`;
    });
    return `<div class="hso-round"><b>${i+1}차전 · ${dmd(d)}</b>${pairs.join('')}</div>`;
  }).join('');
  const about=hsoNote('승리 2점, 무승부 1점입니다. 승점이 같으면 득실차와 득점을 차례로 비교합니다. 경기 결과를 누르면 활약한 선수와 관전 기록이 나옵니다.');
  const head=csec(HSO_SERIES[l.k].n,rank+about,`<span class="pill">${l.done?'종료':l.games.length+' / 6경기'}</span>`);
  const fixtures=csec('경기 일정과 결과',matches);
  if(readOnly)return head+fixtures;
  const stats=hsqPx(s.n,G.year), road=hsoManager(s,'road'), stat=hsoManager(s,'stat');
  const support=csec('경기 준비',hsoRow('우리 학교 참가비',hsqWon(l.fee)+' 납부')+hsoRow('경기당 피로','+'+hsoFat(s,HSO_SERIES[l.k].load))+hsoRow('올해 노출',stats+'점')+
    hsoNote([road&&esc(road.nm)+' 원정 운영',stat&&esc(stat.nm)+' 기록 분석'].filter(Boolean).join(' · ')||'매니저가 있으면 경기 피로와 훈련 효과에 도움을 줍니다.')+hsoLink('man','매니저 보기'));
  return hsoCol(head+support,fixtures);
}
function hsoGamesView(s){
  const l=hsoLeague(s.n);
  if(l)return hsoFixture(s,l);
  const cards=Object.entries(HSO_SERIES).map(([k,r])=>{
    const p=hsoOfferLeague(s,k);
    const desc=k==='area'?'가까운 학교와 비슷한 전력의 팀을 우선 초청합니다.':'다른 지역의 전력 높은 팀을 우선 초청합니다.';
    let content=hsoNote(desc);
    if(p.why)return csec(r.n,content+hsoNote(esc(p.why)),hsqWon(r.fee));
    const id=rngHash(k,...p.teams,...p.days);
    content+=p.teams.slice(1).map((n,i)=>hsoRow(`<span class="hso-inline">${schBadge(n,24)} <b>${esc(n)}</b> <span class="muted">전력 ${G.schools[n].lv}</span></span>`,dmd(p.days[i]))).join('');
    content+=hsoRow('경기당 피로 +'+hsoFat(s,r.load)+' · 노출 +'+(k==='area'?1:2),hsoButton('league',k,'참가 신청',r.n+' 세 경기 참가비 '+hsqWon(r.fee)+'을 지출합니다. 확정 후 학교가 일정을 이어갑니다.','',id));
    return csec(r.n,content,`<b>${hsqWon(r.fee)}</b>`);
  });
  return hsoCol(...cards)+hsoNote('매년 한 리그에 참가합니다. 네 학교가 3~11월 평일에 한 번씩 맞붙습니다. 관심 학교를 찾는 스카우트가 출장 일정에 맞춰 관전합니다. 공식 성적과 별도로 기록하며 출전한 1·2학년은 경기마다 성장 +0.03, 출전 선수는 학업 −1입니다. 투구 수에 따른 휴식은 공식전에도 이어집니다. 출전 인원이 모자라면 해당 경기 참가비를 돌려받습니다.');
}
const hsoMentorLabel=m=>m.nm+' · '+(m.isP?'투수':'타자')+(m.alum?' · 동문':'')+(m.star?' · 수상 선수':'');
function hsoProCard(tid,m){
  const p=G.players?.[m.id], same=p?.name===m.nm;
  return `<div class="hso-pro">${same?avImg(p,true):''}<div><b>${esc(tshort(tid))} · ${amDeskPlayers(m.id,m.nm)}</b>
    <small>${m.isP?'투수 · 릴리스와 제구':'타자 · 스윙과 타이밍'}${m.alum?' · 모교 방문':''}${m.star?' · 최근 수상 선수':''}</small></div></div>`;
}
function hsoLessonView(s){
  const v=amSupportOf(s)?.mentor, t=amHomeClub(s), list=t?amMentors(s,t.id):[];
  const m=list.find(p=>String(p.id)===UI.hsoPro)||list[0];
  const intro=`<div class="hso-lead">${hsoArt('mentor')}<div><b>연고 구단의 하루 수업</b>
    ${hsoNote('9~12월에 연고 협력 구단 한 곳에 신청합니다. 구단이 파견비 '+hsqWon(AM_SUPPORT.mentor.cost)+'을 부담하고, 동문 또는 27세 이상 국내 선수가 방문합니다.')}
    ${hsoNote('선수단 전체의 겨울 훈련과 함께 1·2학년 한 명에게 맞춤 지도를 합니다. 한 해에 한 번만 요청할 수 있습니다.')}</div></div>`;
  const info=csec('프로 선수 초청',intro+amLocalLink(s.n));
  if(v){
    const u=v.lesson;
    const lesson=u?hsoRow(`<b>${amDeskPlayers(u.id,u.n)}</b> · ${u.gr}학년`,HSO_LESSON[u.k]+' +'+u.gain):hsoNote('맞는 포지션의 참가자가 없어 단체 지도만 진행했습니다.');
    return hsoCol(csec('올해 방문 기록',hsoProCard(v.tid,v)+lesson+hsoNote('지도 효과는 다음 겨울 성장에 반영합니다.'),dmd(v.d)),info);
  }
  if(!t)return hsoCol(csec('방문 신청',hsoNote('연고 협력 구단이 없습니다. 동문 후원은 학부모·후원에서 요청할 수 있습니다.')+hsoLink('aid','학부모·후원')),info);
  const tid=t.id, pct=amAskPct(s,'mentor',tid,m?.id);
  if(amSupportOf(s)?.asks?.mentor?.length)return hsoCol(csec('올해 신청 결과',hsoNote('올해 초청 요청은 거절됐습니다. 내년에 다시 신청할 수 있습니다.')),info);
  const targets=m?hsoTrainees(s,m):[], u=targets.find(u=>String(u.id)===UI.hsoStudent)||targets[0];
  const w=amAskWhy(s.n,'mentor',tid,m?.id);
  const select=`<div data-am-home="${tid}">${hsoRow('연고 협력 구단',esc(tshort(tid))+' · 친분 '+schRelPeek(s,tid))}</div><div class="hso-fields">
    ${m?`<label>방문 선수 ${amDeskSelect('hsoPro','방문 선수',list.map(m=>[m.id,hsoMentorLabel(m)]),m.id)}</label>`:''}
    ${u?`<label>지도받을 부원 ${amDeskSelect('hsoStudent','지도받을 부원',targets.map(u=>[u.id,u.gr+'학년 '+u.src.n+' · '+(m.isP?'투수':POSK[u.src.pos]||u.src.pos||'야수')]),u.id)}</label>`:''}</div>`;
  const ask=m?hsoProCard(tid,m)+(u?hsoRow(esc(u.src.n)+' · 겨울 성장',HSO_LESSON[m.isP?'ctl':'con']+' +'+(m.alum?'0.8':'0.6')):hsoNote('참가 가능한 1·2학년이 없어 선수단 지도만 합니다.')):'';
  const network=pct-amAskPct(s,'mentor',tid,m?.id,true);
  const submit=w?hsoNote(esc(w)):hsoRow('승인 가능성 '+pct+'%'+(network?' · 단장 인맥 +'+network+'%p 포함':''),hsoButton('lesson',tid,'초청 신청',m.nm+' 선수의 방문을 신청합니다. 거절되면 내년에 다시 신청할 수 있습니다.','',m.id,u?.id??''));
  return hsoCol(csec('원포인트 레슨 신청',select+ask+submit,'연 1회'),info);
}
function hsoAidView(s){
  const v=hsoFamilyView(s), f=v.done, o=s.hso;
  const title=`<b>${dobj(G.day).m<=6?'1':'2'}학기 · ${f?f.count:v.count}가정</b>`;
  const family=Object.entries(HSO_FAMILY).map(([k,n])=>{
    const amt=f&&k===f.k?f.amt:v[k], help=k==='study'?'부원 학업 +'+amt+' · 불만 −5':hsqWon(amt)+' 상당 · 불만 −3';
    if(f&&f.k!==k)return '';
    return hsoRow(`<b>${n}</b><small>${help}</small>`,f?'참여 확정':hsoButton('family',k,'모집',v.count+'가정의 자원봉사를 모집합니다. 학기마다 한 가지 활동을 정합니다.'));
  }).join('');
  const policy=hsoNote('추가 회비 없이 자원하는 가정만 참여합니다. 회비와 불만이 낮고 총회에서 회계를 공개할수록 참여가 늘어납니다. 장비와 도시락은 해당 비용에서만 차감합니다.');
  const ac=csec('학부모 지원',family+policy+hsoRow('회비 월 '+v.fee+'만 원',v.full?'총회 회계 공개':'학부모 불만 '+v.dis),title);
  const left=csec('다음 달에 쓸 현물',hsoRow('장비 지원 잔액',hsqWon(s.eqc||0))+hsoRow('도시락 지원 잔액',hsqWon(o?.meals||0)));
  const gift=Object.entries(HSO_GIFTS).map(([k,label])=>{
    const v=hsoGiftPreview(s,k), x=v.done, kind=k==='supplier'?'현물':'후원금';
    const name=x?.who||v.who, personal=k==='alumni'&&(x?x.pid!=null:!!v.alum);
    const outcome=x?x.amt?kind+' '+hsqWon(x.amt)+' 수령':'올해는 보류':v.why||kind+' '+hsqWon(v.amt)+' · 승인 '+v.pct+'%';
    return hsoRow(`<b>${label}</b><small>${esc(name)} · ${personal?'개인 ':''}${outcome}</small>`,x?dmd(x.d):hsoButton('gift',k,'신청',v.who+(personal?'에게 개인 후원을 요청합니다. 소속 구단은 비용을 부담하지 않습니다.':'에 '+kind+' 지원을 신청합니다.')+' 올해 한 번만 가능합니다.',v.why));
  }).join('');
  const support=csec('야구용품과 모교 후원',`<div class="hso-lead">${hsoArt('kit')}<div><b>지역 상점과 선배들의 지원</b>${hsoNote('3월부터 한 해 한 번씩 신청합니다. 방송에 소개된 야구부는 용품 지원을, 프로 동문이 많은 팀은 모교 후원을 받기 쉽습니다.')}</div></div>`+gift+amLocalLink(s.n));
  return hsoCol(ac+left,support+hsoGiftList(s));
}
function hsoGiftList(s){
  const rows=(s.don||[]).map(x=>hsoRow(`<b>${esc(x.who)}</b> · ${x.y}년<small>${esc(x.why)}</small>`,hsqWon(x.amt))).join('');
  const lost=schLsBan(s), pick=s.ls?.y===G.year?s.ls:null;
  const credit=hsoRow('리그 지명 장비비',lost?s.lsb.until-1+'년까지 지원 중단':hsqWon(pick?.amt||0))+
    hsoNote('국내 프로 지명으로 받는 장비비는 고졸 지명 계약금의 7%로 계산합니다. 선수 개인 기부와 별도로 장비에만 씁니다.');
  const help=hsoNote('포스팅비는 해외 구단이 국내 원소속 구단에 지급합니다. 모교에 주는 돈은 선수가 따로 결정하는 개인 기부입니다. 고교 직행에는 포스팅비가 없습니다.');
  return `<div data-hso-gifts>${csec('동문 기부 내역',help+(rows||hsoNote('아직 기록된 기부가 없습니다.'))+credit,'최근 6건')}</div>`;
}

function hsoNewsList(rows,empty){
  if(!rows.length)return hsoNote(empty);
  return `<div class="hso-feed">${rows.map((x,i)=>{
    const p=x.pid!=null&&G.players[x.pid];
    const link=p&&x.title.includes(p.name)?amDeskPlayers(p.id,p.name):'';
    return `<article class="hso-news">${hsoArt(x.k)}
      <div><small>${dobj(x.d).y===G.year?'':dobj(x.d).y+'년 '}${dmd(x.d)} · ${esc(hsoNewsKinds[x.k]||'야구부')} ${link}</small>
      <b>${esc(x.title)}</b><span>${esc(x.body)}</span></div></article>`;
  }).join('')}</div>`+hsoNote('현장 사진은 상황을 설명하는 가상 자료 사진입니다.');
}
function hsoPressView(s){
  const p=s.hso?.press;
  let status='';
  if(p?.state==='open'&&G.day<=p.due){
    const day=hsoShootDay(s,G.day);
    status=`<div class="hso-lead">${hsoArt('press')}<div><b>${esc(p.game)}</b>${hsoNote(esc(p.name)+' · '+esc(p.box))}<b class="warn">${dmd(p.due)}까지 답변</b></div></div>`;
    status+=hsoNote((day?dmd(day)+' 방과 후 촬영 가능. 학교가 일정을 확인했습니다. ':'시험·대회로 촬영일을 정하지 못했습니다. ')+(p.agree?'선수와 보호자가 인터뷰에 동의했습니다.':'인터뷰 동의가 모두 모이지 않아 개인 촬영은 할 수 없습니다.'));
    const topic=Object.hasOwn(HSR_TOPICS,UI.hsrPressTopic)?UI.hsrPressTopic:'review';
    const options=[['team','야구부 소개','이름과 얼굴 없이 장비와 구장 촬영 · 노출 +1'],['interview','선수 인터뷰','동의한 선수의 경기 이야기 · 노출 +2'],['no','촬영 사양','선수와 학교에 불이익이 없습니다.']];
    for(const [k,title,body] of options){
      const w=hsoPressWhy(s,k);
      const choice=k==='interview'&&p.agree?topic:'';
      if(choice)status+='<div class="hsr-media"><small>방송 인터뷰 주제</small>'+amDeskSeg('hsrPressTopic',Object.entries(HSR_TOPICS),choice)+'</div>';
      status+=hsoRow(`<b>${title}</b><small>${body}</small>`,hsoButton('press',k,'선택',k==='no'?'이번 제안을 사양합니다.':dmd(day||G.day)+'에 '+title+(choice?' · '+HSR_TOPICS[choice]:'')+' 촬영을 허가합니다.',w,choice));
    }
  }else{
    const text=p?.state==='booked'?dmd(p.shoot)+' 방과 후 '+(p.mode==='team'?'구장·용품 촬영':'선수 인터뷰')+' 예정':p?.state==='aired'?dmd(p.shoot)+' 지역 방송에 소개됐습니다.':p?.state==='closed'?'이번 촬영은 사양했습니다.':p?'촬영 요청 기간이 끝났습니다.':'접수한 촬영 요청이 없습니다.';
    status=`<div class="hso-lead">${hsoArt('press')}<div><b>${esc(text)}</b>${hsoNote('공식전에서 활약하면 한 학기에 한 번까지 촬영 제안이 옵니다. 기한 안에 답하지 않으면 촬영하지 않습니다.')}</div></div>`;
  }
  if(p?.state==='aired'&&p.mode==='interview'&&p.interview)status+=`<div class="hsr-interview"><small>방송 인터뷰 · ${esc(p.name)}</small><b>${esc(p.interview.q)}</b><span>“${esc(p.interview.a)}”</span></div>`;
  const alumni=hsoAlumni(s).slice(0,5);
  const people=csec('프로에서 뛰는 선배들',alumni.length?alumni.map(a=>hsoRow(amDeskPlayers(a.id,a.n)+' · '+esc(tshort(a.tid)),a.star?'최근 3년 수상':'현역')).join(''):hsoNote('동문이 프로 구단에 입단하면 여기에 이름이 올라옵니다.'),hsoLink('lesson','선수 초청'));
  const list=hsoNewsList(hsDir().desk||[],'스카우트가 학교를 방문하거나 출장 중인 대회에서 우리 선수를 관찰하면 소식이 도착합니다.');
  return hsoUsPanel(s.n)+hsoCol(csec('지역 방송 촬영 요청',status,hsoLink('ref','선수 추천'))+people,csec('야구부 현장 소식',list,amDeskButton('desk','전국 소식')));
}
function hsoBoard(){
  const series=hsoLeagues(), l=series.find(x=>x.id===UI.hsoSeries)||series.find(x=>x.teams.includes(hsDir()?.n))||series.at(-1);
  const select=series.length>1?amDeskSelect('hsoSeries','연습리그 선택',series.map(x=>[x.id,x.teams[0]+' · '+HSO_SERIES[x.k].n]),l.id):'';
  const right=l?select+hsoFixture(G.schools[l.teams[0]],l,true):csec('연습리그',hsoNote('네 학교가 모여 실전 감각을 익힙니다. 참가 신청 후 일정과 순위를 볼 수 있습니다.'),hsDir()?hsoLink('games','참가 신청'):'');
  const list=hsoNewsList((G.amDesk||[]).slice(0,14),'촬영 소식과 모교 후원, 프로 선수 방문, 지역 연습리그 결과가 올라옵니다.');
  return `<div class="hso">${hsoCol(csec('야구부 현장 소식',list,hsDir()?hsoLink('press','우리 학교'):''),right)}</div>`;
}
function hsoMini(s){
  if(!G.schools?.[s.n])return '';
  const staff=hsoCrew(s), managers=hsoManagers(s), m=amSupportOf(s)?.mentor?.lesson;
  const people=managers.map(x=>`<span class="hso-inline">${hsoPortrait(x,'hso-mini')}${esc(x.nm)} · ${HSO_MGR[x.r]}</span>`).join('');
  const link=hsoUs(s)?hsoLink('man','야구부 운영실'):amDeskButton('desk','현장 소식');
  return `<div class="hso hso-mini-info">${hsoRow(`<b>코치 ${staff.length}명 · 학생 매니저 ${managers.length}명</b>`,link)}
    ${staff.length?`<span class="muted">${staff.map(x=>esc(x.nm)+' '+HSO_ROLES[x.r]).join(' · ')}</span>`:''}
    ${people?`<div class="ui-tools">${people}</div>`:''}
    ${hsoSummary(s)}${m?hsoRow('원포인트 레슨',esc(m.n)+' · '+HSO_LESSON[m.k]+' +'+m.gain):''}</div>`;
}
function hsoSelectMentor(s,tid){
  const list=amMentors(s,tid), m=list.find(p=>String(p.id)===String(UI.amPledge?.pid))||list[0];
  if(!m)return '';
  return `<div class="hso hso-pick">${amDeskSelect('hsoPledgePro','방문할 프로 선수',list.map(x=>[x.id,hsoMentorLabel(x)]),m.id)}
    ${hsoProCard(tid,m)}${UI.amPledge.ask?hsoNote('선택한 선수의 방문 승인 가능성 '+amAskPct(s,'mentor',tid,m.id)+'%'):''}</div>`;
}
function hsoChange(patch){
  Object.assign(UI,{hsoAsk:null,hsoCount:null},patch); render();
}
Object.assign(A,{
  hsoGo(v){
    if(!hsDir())return;
    UI.it=UI.it||{}; UI.it.amhub='dir';UI.it.hsd='office';UI.amSch=null;UI.amP=null;UI.amPledge=null;
    if(UI.tab!=='league'||UI.lseg!=='am'||UI.modal)A.go('league:am');
    UI.it.amhub='dir';UI.it.hsd='office';
    hsoChange({hsoTab:v});
  },
  hsoCoach(v){ hsoChange({hsoCoach:v}); },
  hsoPro(v){ hsoChange({hsoPro:v,hsoStudent:null}); },
  hsoStudent(v){ hsoChange({hsoStudent:v}); },
  hsoSeries(v){ hsoChange({hsoSeries:+v}); },
  hsoPledgePro(v){ if(UI.amPledge?.k==='mentor'){ UI.amPledge.pid=v; render(); } },
  hsoAsk(k,el){
    const s=hsDirSchool(), data=el?.dataset;
    if(!s||!data||UI.it?.hsd!=='office'||UI.it?.amhub!=='dir')return;
    UI.hsoAsk={n:s.n,d:G.day,k,id:data.id,v:data.x,w:data.y,tab:hsoTab()};
    render();
  },
  hsoCancel(){hsoChange({});},
  hsoConfirm(){
    const p=UI.hsoAsk; UI.hsoAsk=null;
    if(!p||p.tab!==hsoTab()||UI.it?.hsd!=='office'||UI.it?.amhub!=='dir'||UI.tab!=='league'||UI.lseg!=='am'){
      toast('학교와 신청 내용을 다시 확인하세요.'); render();return;
    }
    const w=hsoAct(p.n,p.d,p.k,p.id,p.v,p.w);
    if(w)toast(w);
    else{
      const x=amSupportOf(hsDirSchool());
      const done={refer:'구단에 선수의 공식 기록을 보냈습니다.',meet:p.v==='no'?'이번 면담을 사양했습니다.':'면담 일정을 정했습니다.',hire:'코치를 선임했습니다.',release:'코치와 계약을 마쳤습니다.',admit:'학생 매니저를 선발했습니다.',family:'학부모 참여가 확정됐습니다.',study:'국내 연수를 시작합니다.',league:'연습리그 일정이 확정됐습니다.',press:p.id==='no'?'촬영을 사양했습니다.':'촬영 일정을 정했습니다.',
        lesson:x?.mentor?'방문 지도를 마쳤습니다.':'구단에서 올해 초청을 거절했습니다.',gift:x?.[p.id]?.amt?'후원을 받았습니다.':'올해는 후원이 어렵다는 답변입니다.'};
      toast(done[p.k]); save();
    }
    render();
  }
});

/* Keep the player's decision visible after the short news feed rolls off. */
function hsoUsPanel(n){
  const all=hsoUsList(n);
  if(!all.length)return '';
  const line=x=>{
    const overseas=x.state==='signed'&&!G.players[x.id]&&G.abroad?.some(a=>a.id===x.id&&!a.back);
    const name=overseas?`<button class="lnk" data-a="ovlPlayer" data-v="${esc(x.id)}">${esc(x.n)}</button>`:amDeskPlayers(x.id,x.n);
    const result=x.state==='offer'?'8월 20일까지 검토':x.state==='signed'?'미국 직행':x.tid!=null?tshort(x.tid,x.y)+' 설득 · 국내 잔류':'국내 드래프트 참가';
    return hsoRow(`<b>${x.y}년 ${esc(x.sch)} · ${name}</b> <span>${esc(x.pos)}</span><small>${esc(x.club)} · 제안액 ${esc(usdKw(x.bonus))}</small>`,
      `<b class="${x.state==='offer'?'warn':'good'}">${esc(result)}</b>${x.end?`<small>${dmd(x.end)} 결정</small>`:''}`);
  };
  const show=all.filter(x=>x.y===G.year).length||Math.min(2,all.length);
  const older=all.length>show?`<details><summary>이전 제안 ${all.length-show}건</summary>${all.slice(show).map(line).join('')}</details>`:'';
  return `<div class="hso" data-hso-us>${csec('고교 유망주 · 미국 구단 제안',all.slice(0,show).map(line).join('')+older+hsoNote('7월 10일 제안부터 8월 20일 결정까지의 기록입니다. 고교 직행에는 포스팅비가 없습니다. 빅리그 출전도 보장되지 않습니다.'))}</div>`;
}

/* Team-level decisions only. Do not reveal individual grades, scouting
   information or potential on the comparison screen. */
function hsoPublicPlan(s){
  const p=s?.hso?.routine;
  if(p?.y!==G.year||!HSF_TP[p.f])return null;
  if(hsoUs(s)&&p.m===dobj(G.day).m)return {...p,...hsfPlan(),tk:HSQ_TALK-hsqTalkLeft()};
  return p;
}
function hsoPlanText(p){
  return HSF_TP[p.f].n+(p.h?' · 고강도':'');
}
function hsoSummary(s){
  const p=hsoPublicPlan(s);
  if(!p)return '';
  const label=p.m+'월 '+hsoPlanText(p);
  return hsoRow(`<b>${esc(label)}</b><small>개인 강화 ${p.int}명 · 휴식 ${p.rest}명 · 학업 병행 ${p.study}명</small>`,
    amDeskButton('plans','육성 현황'));
}
function hsoPlans(){
  const J=hsDir(), schools=Object.values(G.schools||{}), plans=schools.map(hsoPublicPlan).filter(Boolean);
  const focus=G.schools?.[J?.n]?.area||(ME()>=0?amLocalArea(ME())?.k:null);
  const area=areaDef(UI.amArea)?.k||focus||AREA[0].k;
  const pick=amDeskSelect('amArea','육성 현황 지역',AREA.map(a=>[a.k,a.k]),area);
  const list=schools.filter(s=>s.area===area).sort((a,b)=>+(b.n===J?.n)-+(a.n===J?.n)||a.n.localeCompare(b.n,'ko'));
  const totals=k=>sum(plans.map(p=>p[k]||0));
  const counts=Object.entries(HSF_TP).map(([k,v])=>{
    const count=plans.filter(p=>p.f===k).length;
    return `<div><span>${v.n}</span><b>${count}개교</b></div>`;
  }).join('');
  const detail=plans.length?`<div class="aml-facts">${counts}</div>${hsoNote('개인 강화 '+totals('int')+'명 · 휴식 '+totals('rest')+'명 · 학업 병행 '+totals('study')+'명 · 면담 '+totals('tk')+'회')}`:hsoNote('시즌을 시작하면 매월 1일에 각 학교의 훈련 계획을 집계합니다.');
  const summary=csec(`전국 훈련 계획 · ${plans.length}개교`,detail+ hsoNote('코치진은 상대 일정, 학업과 피로, 부상 상태, 출전 기회를 보고 훈련을 조정합니다. 인원은 월초 기준입니다. 공통 훈련만 받는 부원도 있습니다.'));
  const rows=list.map(s=>{
    const p=hsoPublicPlan(s), head=s.coach?.name||'감독 공석', staff=hsoCrew(s).length, mgr=hsoManagers(s).length;
    const cash=hsoCash(s), fee=hsoUs(s)?J.fee:schFeeOf(s), watch=cash<0?'적자':cash<15?'잔액 주의':'';
    const plan=p?`<b>${p.m}월 · ${esc(hsoPlanText(p))}</b><small>${esc(p.why)} · 면담 ${p.tk}/${HSQ_TALK}회</small>`:'월초 집계 전';
    const winter=s.hso?.wc?.y===G.year?HSD_CAMPS[s.hso.wc.k]?.n+' 전지훈련':'';
    const badge=watch?`<span class="pill warn">${watch}</span>`:'';
    const stat=p?`<div class="hso-counts"><span>강화 <b>${p.int}</b></span><span>휴식 <b>${p.rest}</b></span><span>학업 <b>${p.study}</b></span></div>`:'';
    return `<div class="hso-school${s.n===J?.n?' hso-me':''}">
      <div><b class="hso-inline">${amLnkS(s.n)} ${badge}</b><small>${esc(head)} · 코치 ${staff}명 · 매니저 ${mgr}명</small></div>
      <div>${plan}</div><div>${stat}<small>월 회비 ${fee}만 원${winter?' · '+esc(winter):''}</small></div>
      <button class="btn small" data-a="amPartner" data-v="${esc(s.n)}" aria-label="${esc(s.n)} 후원 내역">후원 내역 ›</button></div>`;
  }).join('');
  return `<div class="hso" data-hso-plans>${summary}${csec(esc(area)+' 고교 · '+list.length+'개교',
      rows||hsoNote('현재 참가 중인 고교 야구부가 없습니다.'),pick)}</div>`;
}

const hsoBalance=v=>(v<0?'−':v>0?'+':'')+hsqWon(Math.abs(v));
function hsoOutlook(s){
  const rows=hsoForecast(s), min=Math.min(...rows.map(r=>r.cash));
  const warning=min<0?'예상 부족액 '+hsqWon(-min):'세 달 뒤 '+hsqWon(rows[2].cash);
  const lines=rows.map(r=>hsoRow(`<b>${r.m}월</b><small>수입 ${hsqWon(r.income)} · 지출 ${hsqWon(r.expenses)}</small>`,
    `<b class="${r.cash<0?'bad':''}">잔액 ${hsoBalance(r.cash)}</b><small>월 수지 ${hsoBalance(r.net)}</small>`)).join('');
  return `<div class="hso hso-outlook">${csec('앞으로 석 달',lines+hsoNote('현재 부원 수, 회비와 급여를 기준으로 계산합니다. 회비 감면, 약정 후원과 남은 장비·식비 지원을 포함합니다. 추가 기부와 선택 지출은 제외합니다.'),
    `<b class="${min<0?'bad':'muted'}">${warning}</b>`)}</div>`;
}
