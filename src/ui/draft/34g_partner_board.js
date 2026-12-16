/* Partner schools board (cafe 12-16): every school whose home partner club is
   ours, one line each, with the existing actions open this month. Read-only.
   Each button opens or runs an action that already exists elsewhere:
   amPledge (학교와 후원 confirmation), schGift / schClinic / schPrac / schFarm
   (school page and scout map), amDesk refs (추천 선수). No new rules. */
const AMP_KEYS=['refs','grant','mentor','clinic','prac','gift','farm'];
const AMP_NAME={refs:'추천서 회신',grant:'운영비 지원',mentor:'선수 방문',clinic:'코칭 클리닉',prac:'2군 연습경기',gift:'장비 후원',farm:'팜 지원'};
// Open months as written in AM_SUPPORT.from and SCH_TIE.mon. Gift, farm and replies have no window.
function ampMonths(k){
  const all=[1,2,3,4,5,6,7,8,9,10,11,12];
  if(k==='grant'||k==='mentor')return all.filter(m=>m>=AM_SUPPORT[k].from);
  if(k==='clinic')return SCH_TIE.c.mon;
  if(k==='prac')return SCH_TIE.p.mon;
  return all;
}
function ampLeft(k,tid){
  if(k==='grant'||k==='mentor')return AM_SUPPORT[k].limit-amLocalCount(tid,k);
  if(k==='clinic')return SCH_TIE.c.max-schTieCnt(tid,'c');
  if(k==='prac')return SCH_TIE.p.max-schTieCnt(tid,'p');
  if(k==='farm')return SCH_FARM_MAX-schFarmCnt(tid);
  return null;
}
function amPartnerBoard(tid=ME()){
  if(tid==null||tid<0||G.unemp)return null;
  const m=dobj(G.day).m, pros={};
  for(const id of G.draftClass||[]){
    const p=G.players?.[id];
    if(p?.prospect&&p.school)pros[p.school]=(pros[p.school]||0)+1;
  }
  const refs=hsrOffice()?hsrInbox(tid).filter(r=>r.state==='sent'):[];
  const rows=amLocalPrograms().filter(s=>amLocalReach(s,tid)).map(s=>{
    const hs=!!G.schools?.[s.n], x=amSupportOf(s), acts=[];
    const add=(k,a,v,done,why)=>acts.push({k,n:AMP_NAME[k],a,v,done:!!done,why:done?'올해 함':why||''});
    const mine=refs.filter(r=>r.sch===s.n).length;
    if(mine)add('refs','amDesk','refs',false,'');
    for(const k of ['grant','mentor'])add(k,'amMinePledge',k,x?.[k]?.tid===tid,amSupportWhy(s.n,k,tid));
    if(hs){
      add('clinic','schClinic',s.n,schTieDone(s,tid,'c'),schTieWhy(s,tid,'c'));
      add('prac','schPrac',s.n,schTieDone(s,tid,'p'),schTieWhy(s,tid,'p'));
      add('gift','schGift',s.n,schGave(s,tid),'');
      add('farm','schFarm',s.n,schFarmOn(s,tid),schFarmWhy(s,tid));
    }
    const rel=hs?schRelPeek(s,tid):null;
    return {n:s.n,hs,area:s.area,rel,relLbl:rel==null?'':schRelLbl(rel),pros:pros[s.n]||0,refs:mine,acts};
  }).sort((a,b)=>b.hs-a.hs||b.pros-a.pros||a.n.localeCompare(b.n,'ko'));
  const todo=[], soon=[];
  for(const k of AMP_KEYS){
    const open=rows.filter(r=>r.acts.some(a=>a.k===k&&!a.why));
    const months=ampMonths(k), left=ampLeft(k,tid);
    if(open.length)todo.push({k,n:AMP_NAME[k],schools:open.map(r=>r.n),left,refs:k==='refs'?refs.filter(r=>open.some(o=>o.n===r.sch)).length:0});
    else if(months.length<12&&!months.includes(m)&&rows.some(r=>r.acts.some(a=>a.k===k))&&left!==0){
      const next=[1,2,3,4,5,6,7,8,9,10,11].map(d=>(m-1+d)%12+1).find(v=>months.includes(v));
      soon.push({k,n:AMP_NAME[k],m:next});
    }
  }
  return {m,rows,todo:todo.slice(0,4),more:Math.max(0,todo.length-4),soon};
}
const AMP_HELP='협력 학교는 학교와 후원에서 연고 협력 구단이 우리인 고교와 대학입니다. 운영비 지원은 3~12월, 선수 방문은 9~12월에 구단당 한 해 2곳입니다. 코칭 클리닉은 11~2월, 2군 연습경기는 4~9월(같은 지역 고교)에 한 해 4곳씩입니다. 장비 후원은 학교마다 한 해 한 번, 팜 지원은 연고 권역 고교 한 해 3곳까지 언제든 할 수 있습니다. 추천서는 고교가 보낸 선수 소개에 회신합니다.';
const AMP_ROW_HELP='관계는 고교 감독과의 친분입니다. 후보는 올해 드래프트 후보 중 이 학교 소속 인원입니다. 지금 할 수 있는 일만 버튼으로 나옵니다.';
function ampButton(r,a){
  const label=a.k==='refs'?'추천서 '+r.refs+'건':a.k==='gift'?a.n+' '+money(SCH_GIFT_COST):a.k==='farm'?a.n+' '+money(SCH_FARM_COST):a.k==='clinic'?a.n+' '+money(SCH_TIE.c.cost):a.k==='prac'?a.n+' '+money(SCH_TIE.p.cost):a.n+' ›';
  const data=a.a==='amMinePledge'?` data-n="${esc(r.n)}" data-tid="${ME()}"`:'';
  return `<button type="button" class="btn small" data-a="${a.a}" data-v="${esc(a.v)}"${data} data-amp="${a.k}">${esc(label)}</button>`;
}
function amPartnerView(){
  const B=amPartnerBoard();
  if(!B)return emptyState('프로 구단을 맡고 있을 때 협력 학교를 볼 수 있습니다.');
  const todo=B.todo.map(t=>`<li class="amp-todo" data-amp-todo="${t.k}"><b>${esc(t.n)}</b><span>${t.k==='refs'?'회신 대기 '+t.refs+'건':'가능 '+t.schools.length+'곳'}${t.left!=null?' · 올해 '+t.left+'회 남음':''}</span></li>`).join('');
  const soon=B.soon.length?`<p class="aml-hint">다음: ${B.soon.map(x=>esc(x.n)+' '+x.m+'월').join(' · ')}</p>`:'';
  const more=B.more?`<p class="aml-hint">그 밖에 ${B.more}가지는 아래 학교 줄에서 할 수 있습니다.</p>`:'';
  const head=csec(`${B.m}월 할 일 ${hiI(AMP_HELP)}`,(todo?`<ul class="amp-todos">${todo}</ul>`:'<p class="aml-hint">이번 달에 새로 할 일이 없습니다.</p>')+more+soon);
  const rows=B.rows.map(r=>{
    const now=r.acts.filter(a=>!a.why), done=r.acts.filter(a=>a.done).map(a=>a.n);
    return `<div class="amp-row" data-amp-school="${esc(r.n)}">
      <div class="amp-name">${amLnkS(r.n)}<span class="amp-kind">${r.hs?'고교':'대학'}</span></div>
      <div class="amp-meta"><span>관계 <b>${r.hs?esc(r.relLbl)+' '+r.rel:'—'}</b></span><span>후보 <b>${r.pros}</b>명</span><button type="button" class="lnk" data-a="amPartner" data-v="${esc(r.n)}">후원 내역 ›</button></div>
      <div class="amp-acts">${now.map(a=>ampButton(r,a)).join('')||'<span class="aml-hint">이번 달 할 일 없음</span>'}</div>
      ${done.length?`<small class="amp-done">올해 ${esc(done.join(' · '))}</small>`:''}</div>`;
  }).join('');
  const list=csec(`연고 협력 학교 ${B.rows.length}곳 ${hiI(AMP_ROW_HELP)}`,rows?`<div class="amp-list">${rows}</div>`:emptyState('연고 지역에 협력 학교가 없습니다.'));
  return `<div class="amp">${head}${list}</div>`;
}
Object.assign(A,{
  // Opens the existing confirmation in 학교와 후원 for this school. No money moves here.
  amMinePledge(k,el){
    const s=amLocalSchool(el?.dataset.n);
    if(!s)return toast('등록된 학교가 없습니다.');
    Object.assign(UI,{amArea:s.area,amKind:'all',amPick:s.n});
    A.amDesk('region');
    A.amPledge(k,el);
  }
});
