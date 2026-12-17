const FRT_HELP='능력은 프런트 적성, 프런트 경력(1년에 +1.2, 최대 +12), 이 부서와 맞는 출신(+5)으로 정합니다. 팀원은 능력 45를 넘는 몫의 1/4을 부서 능력에 더합니다. 효과는 부서 능력 40부터 생겨 50 미만은 약간, 60 미만은 조금, 72 미만은 꽤, 그 이상은 크게이고, 빈 부서는 효과가 없습니다. AI 구단도 같은 기준으로 부서장을 두고 같은 효과를 받습니다. 전력분석팀과 스카우트팀은 기존 화면에서 관리합니다.';
const FRT_FX_HELP={ops:'연봉 협상에서 선수 요구액이 낮아지고, 요구액보다 적게 제시해도 합의하는 폭이 넓어집니다. AI 구단의 연봉 협상도 같습니다.',
  dev:'이번 시즌 1군보다 퓨처스에서 더 뛴 27세 이하 선수의 겨울 성장 환경이 좋아지고, 퓨처스 선수의 부상 회복 기간이 줄어듭니다.',
  pr:'구단에 나쁜 기사가 났을 때 팬 여론과 언론 논조가 떨어지는 폭이 줄어듭니다. 좋은 기사에는 영향이 없습니다.',
  mkt:'홈 관중 수요와 유니폼·상품 판매가 늡니다.',
  intl:'외국인·아시아쿼터 선수의 매달 적응도 변화가 좋아집니다. 적응이 빠를수록 한국 무대 궁합이 빨리 나아집니다.'};
/* Front office workspace. All amounts, ratings, eligibility and effects come
   from 95_front_office. Only the chosen seat and term belong to the view. */
const frtJob=r=>r==='h'?'팀장':'팀원';
const frtSign=d=>navIco(({ops:'brief',dev:'users',pr:'mail',mkt:'trophy',intl:'globe'})[d]);
function frtSelected(){
  const [d,r]=String(UI.foSel||'').split(':');
  if(FRT_K.includes(d)&&(r==='h'||(r==='s'&&frtSeat(G.user,d,'h'))))return [d,r];
  return [FRT_K.find(k=>!frtSeat(G.user,k,'h'))||FRT_K[0],'h'];
}
function frtFace(c){
  const ob=frtObOf(c);
  return avImg({persona:'staff',role:'front',pid:c.id,name:c.name,age:c.age,female:c.female,fid:ob?.fid,team:ob?frtWhere(c.id)?.tid:null});
}
function frtSeatTile(d,r,person,selected){
  const role=frtJob(r),dept=FRT_D[d].l,locked=r==='s'&&!frtSeat(G.user,d,'h');
  const caption=person?`${person.name} · ${person.age}세 · 계약 ${person.yrs}년 남음 · 연 ${money(person.sal)}`:
    locked?'팀장 선임 후 채용 가능':'채용 후보 보기';
  return `<button type="button" class="fdp-seat nolink${selected?' on':''}" data-a="foSel" data-v="${d}:${r}"
    aria-pressed="${selected}" aria-label="${esc(dept+' '+role+' · '+caption)}" title="${esc(caption)}"${locked?' disabled':''}>
    ${person?frtFace(person):`<span class="fdp-empty" aria-hidden="true">${locked?'–':'+'}</span>`}
    <span class="fdp-who"><small>${role}${person?' · '+person.yrs+'년':''}</small>
    <b>${person?esc(person.name):locked?'팀장 필요':'채용'}</b></span>
    ${person?rchip(frtAb(person,d)):''}</button>`;
}
function frtDeptList(focus){
  const X=frtSeats(G.user);
  return FRT_K.map(d=>{
    const z=X?.[d]||{},lv=frtLv(G.user,d),sal=(z.h?.sal||0)+(z.s?.sal||0),on=d===focus[0];
    return `<section class="fdp-dept${on?' is-focus':''}" aria-label="${esc(FRT_D[d].l)}">
      <div class="fdp-caption">${frtSign(d)}<h3>${esc(FRT_D[d].l)}</h3>${lv?rchip(Math.round(lv)):'<span class="fdp-vacant">팀장 공석</span>'}
      <span class="fdp-cost">${sal?'연 '+money(sal):''}</span></div>
      <div class="fdp-pair">${['h','s'].map(r=>frtSeatTile(d,r,z[r],on&&r===focus[1])).join('')}</div>
      <p title="${esc(FRT_FX_HELP[d])}">${esc(lv?frtFxTxt(d,lv):FRT_D[d].d)}</p>
    </section>`;
  }).join('');
}
function frtDirectoryLinks(){
  return `<div class="fdp-links">
    <button class="btn small" type="button" data-a="go" data-v="staff:anl">${navIco('clip')} 전력분석팀 <span aria-hidden="true">›</span></button>
    <button class="btn small" type="button" data-a="go" data-v="staff:scouts">${navIco('search')} 스카우트팀 <span aria-hidden="true">›</span></button>
  </div>`;
}
function frtPreviewOffice(){
  return `<div class="fdp ws-own fdp-preview">
    <section class="card"><header class="ui-bar"><h2>${badge(G.user,20)}프런트 부서</h2>${hiI(FRT_HELP)}</header>
      <div class="fdp-opening"><strong>첫 시즌 11월 1일에 열립니다</strong>
      <p>부서마다 팀장을 선임하고, 필요하면 팀원 한 명을 추가할 수 있습니다.</p></div>
      <div class="fdp-intro">${FRT_K.map(d=>`<div><h3>${frtSign(d)}${esc(FRT_D[d].l)}</h3>
        <b>${esc(FRT_D[d].d)}</b><p>${esc(FRT_FX_HELP[d])}</p></div>`).join('')}</div>
      ${frtDirectoryLinks()}
    </section></div>`;
}
/* cafe 12-16: contract extension next to the current person; the reason shows when it is not possible */
function frtExtBtns(d,r){ const E=[1,2].map(a=>frtExtTerms(d,r,a)).filter(T=>T&&!T.why); if(E.length)return E.map(T=>`<button type="button" class="btn small" data-a="frtExt" data-v="${d}:${r}:${T.add}">${T.add}년 연장 · 연 ${money(T.sal)}</button>`).join('');
  const T=frtExtTerms(d,r,1); return T&&T.why?`<span class="small muted">${esc(T.why)}</span>`:''; }
function frtCandidatePanel([d,r]){
  const yrs=UI.foYrs||2,cur=frtSeat(G.user,d,r),role=frtJob(r),head=r==='s'?frtSeat(G.user,d,'h'):null;
  // The candidate list scrolls. Keep every eligible OB available in either order.
  const L=frtCands(G.user,d,r,true).sort((a,b)=>UI.foOrder==='cost'?a.sal-b.sal||b.ab-a.ab:b.ab-a.ab||a.sal-b.sal);
  const choices=L.map(x=>{
    const c=x.c,delta=cur?dv(x.ab)-dv(frtAb(cur,d)):null,why=frtHireWhy(G.user,d,r,c,yrs),over=frtAgeOver(head,c);
    return `<li class="fdp-candidate nolink">
      ${frtFace(c)}
      <span class="fdp-who"><b>${esc(c.name)}${c.ob!=null?' <small class="fdp-ob">OB</small>':''}</b> <small>${c.age}세${frtExp(c)?' · 경력 '+frtExp(c)+'년':''}${over>=FRT_AGE_HINT?` <span class="pill warn fdp-age">팀장보다 ${over}살 위</span>`:''}</small>
        <span>${esc(c.car||'')}</span></span>
      <span class="fdp-skill">${rchip(x.ab)}${cur?ratingDelta(delta):''}</span>
      <span class="fdp-sal">${money(x.sal)}</span>
      <button class="btn small" type="button" data-a="frtHire" data-v="${esc(c.id)}" aria-label="${esc(c.name+' '+yrs+'년 계약 조건 확인')}"${why?' disabled title="'+esc(why)+'"':''}>${yrs}년 계약</button>
    </li>`;
  }).join('');
  const title=FRT_D[d].l+' '+role;
  return `<section class="card fdp-candidates" aria-label="${esc(title)} 후보">
    <header class="ui-bar"><button type="button" class="btn small fdp-back" data-a="foBack">‹ 부서</button>
      <h2>${esc(title)} 후보 <small>${L.length}명</small></h2>
      ${hiI('은퇴한 선수(OB)와 경력직 후보입니다. 매달 초 후보가 일부 바뀝니다. 차이는 현재 같은 보직의 직원과 비교한 수치입니다.'+(head?` \'팀장보다 N살 위\'는 팀장(${head.age}세)보다 ${FRT_AGE_HINT}살 이상 많은 후보입니다. 팀장보다 훨씬 나이 많은 팀원은 드물어 자동 보강과 AI 구단은 비슷한 능력이면 피하지만, 직접 채용은 막지 않고 능력이나 효과에도 영향이 없습니다.`:''))}
      <span class="seg" role="group" aria-label="계약 기간">${[1,2,3].map(y=>`<button type="button" data-a="foYrs" data-v="${y}" aria-pressed="${yrs===y}" class="${yrs===y?'on':''}">${y}년</button>`).join('')}</span></header>
    <div class="fdp-current nolink">${cur?`${frtFace(cur)}
        <div class="fdp-who"><small>현재 ${role}</small><b>${esc(cur.name)}</b> ${rchip(frtAb(cur,d))} <small>${cur.age}세 · ${cur.yrs}년 남음</small>
        <span>연 ${money(cur.sal)} · 교체 정산금 ${money(frtSev(cur))}</span></div>
        ${frtExtBtns(d,r)}<button type="button" class="btn small danger" data-a="foFireAsk" data-v="${d}:${r}">해임</button>`:
       `<span class="fdp-empty" aria-hidden="true">${frtSign(d)}</span><div class="fdp-who"><b>${role} 공석</b><span>${esc(FRT_D[d].d)}</span></div>`}</div>
    <div class="fdp-table-head"><span>이름 · 출신</span>
        ${[['ability','능력'],['cost','연봉']].map(([k,label])=>{const on=k===(UI.foOrder||'ability');return `<button type="button" data-a="foOrder" data-v="${k}" aria-pressed="${on}">${label}${on?(k==='cost'?' ↑':' ↓'):''}</button>`;}).join('')}<span>계약</span></div>
    ${choices?`<ul class="fdp-options" aria-label="${esc(title)} 채용 후보">${choices}</ul>`:'<p class="fdp-opening">지금 후보가 없습니다. 매달 초 새 후보가 들어옵니다.</p>'}
  </section>`;
}

function frtView(){
  if(G.unemp)return csec('프런트','<p class="muted">구단을 맡고 있지 않습니다.</p>');
  if(!frtOn())return frtPreviewOffice();
  const focus=frtSelected(),on=autoOn('fvac');
  const count=r=>FRT_K.filter(d=>frtSeat(G.user,d,r)).length;
  return `<div class="fdp ws-own${UI.foSel?' fdp-detail':''}">
    <section class="card fdp-roster">
      <header class="ui-bar"><h2>${badge(G.user,20)}프런트 부서</h2>${hiI(FRT_HELP)}
        <button type="button" class="btn small${on?' on':''}" data-a="foAuto" aria-pressed="${on}"
          title="다음 달 초에 팀장 빈자리를 채우고 능력 48 이상 팀장은 계약이 끝나면 2년 재계약합니다.">빈자리 자동 보강 ${on?'켜짐':'꺼짐'}</button></header>
      <div class="fdp-summary">
        <span>팀장 <b>${count('h')}/${FRT_K.length}</b></span><span>팀원 <b>${count('s')}/${FRT_K.length}</b></span>
        <span>연봉 합계 <b>${money(frtSal(G.user))}</b></span>
      </div>
      <div class="fdp-directory">${frtDeptList(focus)}${frtDirectoryLinks()}</div>
    </section>
    ${frtCandidatePanel(focus)}
  </div>`;
}
/* Use the same accessible confirmation as contract offers. Nothing is paid,
   fired or hired until the named seat and the displayed price still match. */
function frtDecision(d,r,next){
  const state=G,club=G.user,old=frtSeat(club,d,r),yrs=UI.foYrs||2,fee=frtSev(old);
  const title=FRT_D[d].l+' '+frtJob(r),promotion=!next&&r==='h'&&frtSeat(club,d,'s');
  if(!old&&!next)return;
  const doc=next?{head:'프런트 계약',subj:`${next.c.name} · ${title} 계약`,
    lines:[`계약 ${yrs}년 · 연봉 ${money(next.sal)}`,old?`현 ${frtJob(r)} ${old.name} 해임 · 정산금 ${money(fee)}`:'',`${yrs}년간 연봉 합계 ${money(next.sal*yrs)}`],
    ok:old?'교체 계약':'계약하기',no:'취소'}:{
    head:'프런트 인사',subj:`${old.name} · ${title} 해임`,lines:[`잔여 계약 ${old.yrs}년 · 정산금 ${money(fee)}`,
      promotion?`팀원 ${promotion.name}이 팀장으로 승진합니다.`:r==='h'?'팀장을 다시 채용할 때까지 부서 효과가 사라집니다.':'팀원의 보탬이 사라집니다.'],
    primaryNo:true,ok:'해임하기',no:'취소'};
  UI.cfm={doc,run:()=>{
    if(state!==G||G.user!==club||G.unemp||!frtOn()||frtSeat(club,d,r)!==old||frtSev(old)!==fee||
       (next&&(UI.foYrs||2)!==yrs)||(!next&&r==='h'&&frtSeat(club,d,'s')!==promotion)){
      toast('부서 정보가 바뀌었습니다. 다시 확인해 주세요.');render();return;
    }
    if(next&&!frtCands(club,d,r,true).some(x=>x.c.id===next.c.id&&x.sal===next.sal)){
      toast('후보 정보가 바뀌었습니다. 다시 확인해 주세요.');render();return;
    }
    const err=next?frtHire(d,r,next.c.id,yrs):frtFire(d,r);
    if(!err){UI.foSel=null;save();}
    toast(err||(next?next.c.name+' 계약 완료':old.name+' 해임 완료'));render();
  }};
  cfmRender();
}
function frtScrollTop(){
  const e=document.querySelector('#app .fdp-options');if(e)e.scrollTop=0;
}
Object.assign(A,{
  foSel(v){
    const [d,r]=String(v).split(':');
    if(!frtOn()||!FRT_K.includes(d)||!['h','s'].includes(r)||r==='s'&&!frtSeat(G.user,d,'h'))return;
    UI.foSel=v;render();frtScrollTop();
  },
  foBack(){UI.foSel=null;render();},
  foOrder(v){UI.foOrder=v==='cost'?'cost':'ability';render();frtScrollTop();},
  foYrs(v){if([1,2,3].includes(+v)){UI.foYrs=+v;render();}},
  frtHire(v){
    if(!frtOn()||G.unemp)return;
    const [d,r]=frtSelected(),x=frtCands(G.user,d,r,true).find(c=>c.c.id===v);
    if(!x){toast('후보 명단이 바뀌었습니다.');render();return;}
    const why=frtHireWhy(G.user,d,r,x.c,UI.foYrs||2);
    if(why){toast(why);return;}
    frtDecision(d,r,x);
  },
  frtExt(v){
    if(!frtOn()||G.unemp)return;
    const [d,r,a]=String(v).split(':'), m=frtExtend(d,r,+a);
    toast(m||'연장 계약을 맺었습니다.'); if(!m)save(); render();
  },
  foFireAsk(v){
    if(!frtOn()||G.unemp)return;
    const [d,r]=frtSelected();
    if(v===d+':'+r&&frtSeat(G.user,d,r))frtDecision(d,r,null);
  },
  foAuto(){
    if(!frtOn()||G.unemp)return;
    autoSet('fvac',!autoOn('fvac'));save();render();
    toast(autoOn('fvac')?'빈 팀장 자리는 다음 달 초부터 운영팀이 채웁니다.':'이제 팀장은 직접 뽑습니다.');
  }
});
