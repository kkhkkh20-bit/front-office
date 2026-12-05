/* 지도자 자질 (player card, domestic 33+, any club) and 은퇴 후 스태프 제안 dialog (our 36+). Engine: 01c_staff_offer.
   Ranges come from stfRange around the deterministic profile, so the real value as staff is always inside. */
function stfRg(p,key,v,w){ const [lo,hi]=stfRange(p,key,v,w); return {lo,hi,t:`${lo}~${hi}`,g:stfGradeR(lo,hi)}; }
function stfScTxt(p,sc,w){ const [a,b]=stfScR(p,sc,w); return a===b?`${'★'.repeat(a)}`:`${'★'.repeat(a)}~${'★'.repeat(b)}`; }
function stfOptAbTxt(p,o,w){ if(o.k==='coach'){ const s=stfRg(p,'sk'+o.role,o.sk,w), d=stfRg(p,'dv'+o.role,o.dv,w); return `지도력 ${s.t}(${s.g}) · 육성력 ${d.t}(${d.g})`; }
  if(o.k==='scout')return `안목 ${stfScTxt(p,o.sc,w)}`; const f=stfRg(p,'fa',o.fa,w); return `프런트 적성 ${f.t}(${f.g})`; }
function stfAptBox(p){ if(!p||p.foreign||p.prospect||p.fdPool||p.team==null||p.age<STF_APT_AGE||!p.r)return ''; let P; try{ P=stfCardProf(p); }catch(e){ return ''; } /* agreed: the frozen profile he will have (01c stfAccept) */
  const w=stfW(p), mine=!G.unemp&&p.team===G.user, ten=mine?stfTen(p,G.user):0;
  const rows=[...P.coach.map(c=>({l:CROLE[c.role].l,v:stfOptAbTxt(p,c,w)})),{l:'스카우트',v:stfOptAbTxt(p,P.scout,w)},{l:'프런트',v:stfOptAbTxt(p,P.front,w)}];
  const TR=[['lead','리더십'],['teach','지도력'],['com','소통'],['ana','데이터'],['pro','성실성'],['amb','야망'],['loy','충성심']];
  return `<section class="card stf-apt"><div class="eyebrow">지도자 자질 · 추정</div>
    <p class="small muted">${mine?`우리 구단 1군 ${ten}시즌을 함께해 ${w<=3?'꽤 정확히':w<=5?'어느 정도':'대략'} 압니다(오차 ±${w}).`:'다른 구단 선수라 대략만 압니다(오차 ±10).'} 은퇴 뒤 스태프가 되면 이 범위 안의 능력을 갖습니다. 등급 A~E.${p.stfOf?` <b>은퇴 후 ${esc(p.stfOf.l)}(으)로 남기로 합의했습니다(합의 때 능력 그대로).</b>`:''}</p>
    <div class="stf-rows">${rows.map(r=>`<div class="stf-row"><b>${esc(r.l)}</b><span>${r.v}</span></div>`).join('')}</div>
    <div class="stf-tr">${TR.map(([k,l])=>{ const x=stfRg(p,'t'+k,P.tr[k],w); return `<span class="pill" title="${x.t}">${l} ${x.g}</span>`; }).join('')}</div></section>`; }
function stfOfferBox(p){ if(UI.stfOf!==p.id||stfOfWhy(p))return ''; const O=stfOptions(p), w=stfW(p), pk=UI.stfPick, C=coachesOf(G.user);
  const now=retSugNow(), fr=stfFranchise(p);
  const row=o=>{ const key=o.k+':'+(o.role||''), sel=pk===key, pr=Math.round(stfOfP(p,o.k)*100); const cur=o.k==='coach'&&C[o.role]?` · 지금 ${esc(C[o.role].name)} 코치와 교체(잔여 연봉 정산)`:o.k==='scout'&&scCount()>=scoutMax()?` · 스카우트 자리가 꽉 차(${scCount()}/${scoutMax()}) 합류 때 자리가 없으면 후보 맨 앞에서 기다림`:'';
    return `<div class="stf-opt${sel?' on':''}"><div><b>${esc(o.l)}</b> <span class="small">연 ${money(o.sal)}${o.k==='coach'?' · 2년':''}</span><div class="small muted">예상 능력: ${stfOptAbTxt(p,o,w)}${cur}</div></div>
      ${sel?`<button class="btn primary" data-a="stfGo" data-v="${p.id}">제안하기 (받아들일 가능성 약 ${pr}%)</button>`:`<button class="btn" data-a="stfPick" data-v="${key}">고르기 · 약 ${pr}%</button>`}</div>`; };
  return `<section class="card stf-offer" style="flex-basis:100%"><div class="eyebrow">은퇴 후 스태프 제안 · ${esc(p.name)}</div>
    <p class="small">받아들이면 ${now?'바로':'이번 시즌을 마치고'} 은퇴하고 고른 자리로 구단에 남습니다(남은 선수 계약 연봉은 없습니다). 팬과 선수단이 반깁니다${fr?'(프랜차이즈 선수라 더 크게)':''}. 거절하면 기분과 관계가 조금 나빠지고 올해는 다시 묻지 못합니다.</p>
    ${O.map(row).join('')}<div class="row" style="justify-content:flex-end"><button class="btn" data-a="stfCancel">취소</button></div></section>`; }
