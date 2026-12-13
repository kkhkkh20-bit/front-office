/* 분석원 관리 board (player suggestion 12-13: the card grid needed scrolling and hid who works where).
   PC: three role columns 상대 전력분석 | 트래킹 데이터 | 영상 분석, one dense row per analyst, drag a row to another column to change role.
   Phone: the same columns behind three role tabs. Display only: role changes go through anaRoleB -> setAnaRole (same rule as before). */
const ANL_ORD=['opp','trk','vid'], ANL_SH={opp:'상대',trk:'트래킹',vid:'영상'};
function anlHelp(t){ return `<button type="button" class="hi-i" data-tip="${esc(t)}" aria-label="도움말">?</button>`; }
function anlTrait(a){ const P=staffProfile(a,'analyst'), M=P.mental, w=M.pro>=70?'성실':M.pro<40?'준비 기복':M.pat>=70?'끈기':M.pat<40?'성과 급함':M.adapt>=70?'적응 빠름':'무난';
  const pref=P.pref!==a.role?` · 희망 ${ANL_SH[P.pref]||staffRoleLabel('analyst',P.pref)}`:'';
  return `<span class="anlb-t${pref?' off':''}" title="프로의식 ${staffTraitWord(M.pro)} · 인내심 ${staffTraitWord(M.pat)} · 적응력 ${staffTraitWord(M.adapt)}${pref?` · 희망 보직 ${staffRoleLabel('analyst',P.pref)}(희망과 다른 보직은 적응력만큼 손실)`:''}">${w}${pref}</span>`; }
function anlRow(a){ const V=Object.fromEntries(ANL_ORD.map(k=>[k,staffOfficeV(a,'analyst',k)])), ad=G.day-(a.since??-999)<30, open=UI.anlMenu===a.id;
  const chip=k=>{ const on=k===a.role, up=!on&&V[k]>V[a.role]; return `<span class="anlb-c${on?' on':''}" title="${AROLE[k].l} ${V[k]}${up?' · 지금 역할보다 높음':''}">${on?rchip(V[k]):`<b class="rc">${V[k]}</b>`}${up?'<i class="anlb-up">▲</i>':''}</span>`; };
  const others=ANL_ORD.filter(k=>k!==a.role);
  return `<div class="anlb-r${open?' open':''}" draggable="true" data-ana="${esc(a.id)}">${avImg({persona:'staff',role:'ana',pid:a.id,name:a.name,age:a.age})}<span class="anlb-n"><b>${staffNameLink(a,'analyst')}</b><span>${a.age}세 · ${money(a.sal)} · <i class="anlb-s">${'★'.repeat(a.skill)}</i>${ad?` <em class="anlb-ad" title="${dmd(a.since+30)}까지 절반만 일합니다">적응 ~${dsh(a.since+30)}</em>`:''}</span></span>
    <span class="anlb-cs">${ANL_ORD.map(chip).join('')}</span>${anlTrait(a)}<span class="anlb-mw"><button type="button" class="anlb-mb" data-a="anlMenu" data-v="${esc(a.id)}" aria-expanded="${open}" aria-label="${esc(a.name)} 메뉴">⋯</button>${open?`<span class="anlb-m" role="menu"><i>역할 변경</i>${others.map(k=>`<button type="button" role="menuitem" data-a="anaRoleB" data-v="${esc(a.id)}:${k}">${AROLE[k].l}(으)로</button>`).join('')}<button type="button" role="menuitem" data-a="person" data-v="an:${esc(a.id)}">인물 카드 · 멘탈·관계·면담</button><button type="button" role="menuitem" class="bad" data-a="anaFire" data-v="${esc(a.id)}">계약 해지</button></span>`:''}</span></div>`; }
function anlBoard(){ const L=anaList(), E=anaEff(G.user), pw=r=>anaPow(r)*anaRoleQuality(G.user,r);
  const val={opp:'실점 억제',trk:`평가 오차 ${effWord(1-E.sdm,.2,.1)} 줄임`,vid:'타격 공략'};
  const it=inTabs('anlRole',ANL_ORD.map(k=>[k,`${AROLE[k].l} ${L.filter(a=>a.role===k).length}`]));
  const col=k=>{ const M=L.filter(a=>a.role===k).sort((a,b)=>anaNow(b)-anaNow(a)||b.skill-a.skill||staffOfficeV(b,'analyst',k)-staffOfficeV(a,'analyst',k)), top=M.slice(0,ANA_TOP), rest=M.slice(ANA_TOP);
    return `<div class="anlb-col${it.cur===k?' cur':''}" data-anrole="${k}"><div class="anlb-h" title="${esc(AROLE[k].d)}"><b>${AROLE[k].l}</b><span class="anlb-v">${pw(k).toFixed(1)} · ${val[k]}</span><span class="anlb-k">${Math.min(M.length,ANA_TOP)}/${ANA_TOP}</span></div>
      <div class="anlb-list">${top.map(anlRow).join('')||'<p class="anlb-e">배치된 분석원이 없습니다</p>'}${rest.length?`<div class="anlb-x">반영 안 됨 · 상위 ${ANA_TOP}명만 반영</div>${rest.map(anlRow).join('')}`:''}</div></div>`; };
  const free=ANA_MAX-L.length;
  const help=anlHelp(`역할마다 가장 뛰어난 분석원이 100%, 두 번째 60%, 세 번째 30%만 반영됩니다(효과 상한 있음). 새로 오거나 역할을 바꾼 분석원은 30일 동안 절반만 일합니다. ${ANL_ORD.map(k=>`${AROLE[k].l}: ${AROLE[k].d}`).join(' ')} 줄을 다른 칸으로 끌거나 ⋯ › 역할 변경으로 옮깁니다. 칩 3개는 상대·트래킹·영상 능력이고, 맡은 역할 칩만 색으로 보입니다. ▲는 지금 역할보다 높은 능력입니다.`);
  const foot=`<div class="anlb-f"><span>분석원 ${L.length}/${ANA_MAX}명 · 연 ${money(anaSal())} ${help}</span>${free?`<span class="anlb-free">빈자리 ${free}명</span>`:''}<span class="anlb-go">새 분석원은 스태프 시장 · 자유 계약 후보 ${anaMarket().length}명 <button class="btn" data-a="smkGo" data-v="an">스태프 시장 · 분석원 보기</button></span></div>`;
  /* below the board: latest monthly report + league comparison (was on the old page; fills the panel instead of empty space) */
  const last=(G.mail||[]).find(m=>m.from==='전력분석팀'), Lg=stInit(), anOf=t=>t===G.user?L:((Lg[t]||{}).an||[]), tids=G.teams.map(t=>t.id), f1=v=>(Math.round(v*10)/10).toString();
  const rep=`<div class="anlb-rep"><div class="anlb-sh">분석 보고${last?` · ${dsh(last.day)}`:''}</div>${last?`<p>${esc(last.body)}</p><button class="btn" data-a="openMail" data-v="${last.id}">소식함에서 열기</button>`:'<p class="muted">매달 말 보고가 옵니다.</p>'}</div>`;
  const cmp=`<div class="anlb-cmp">${sfChart(`분석 인력 비교 · 리그 ${G.teams.length}개 구단`,[{l:'분석원 수',v:L.length,all:tids.map(t=>anOf(t).length)},...ANL_ORD.map(r=>({l:AROLE[r].l,v:anaPow(r,G.user),all:tids.map(t=>anaPow(r,t))}))],0,6,f1)}</div>`;
  return `<div class="anlb-tabs">${it.bar}</div><div class="anlb-g">${ANL_ORD.map(col).join('')}</div>${foot}<div class="anlb-b">${rep}${cmp}</div>`; }
Object.assign(A,{ anlMenu(v){ UI.anlMenu=UI.anlMenu===v?null:v; render(); } });
/* Drag a row onto another role column (PC). Touch uses ⋯ › 역할 변경. */
document.addEventListener('dragstart',e=>{ const r=e.target.closest&&e.target.closest('.anlb-r[data-ana]'); if(!r)return; try{ e.dataTransfer.setData('text/plain','ana:'+r.dataset.ana); e.dataTransfer.effectAllowed='move'; }catch(x){} r.classList.add('drag'); });
document.addEventListener('dragend',e=>{ const r=e.target.closest&&e.target.closest('.anlb-r'); if(r)r.classList.remove('drag'); document.querySelectorAll('.anlb-col.drop').forEach(c=>c.classList.remove('drop')); });
document.addEventListener('dragover',e=>{ const c=e.target.closest&&e.target.closest('.anlb-col[data-anrole]'); if(!c)return; e.preventDefault(); document.querySelectorAll('.anlb-col.drop').forEach(x=>{ if(x!==c)x.classList.remove('drop'); }); c.classList.add('drop'); });
document.addEventListener('drop',e=>{ const c=e.target.closest&&e.target.closest('.anlb-col[data-anrole]'); if(!c)return; e.preventDefault(); let d=''; try{ d=e.dataTransfer.getData('text/plain'); }catch(x){} c.classList.remove('drop'); if(!d.startsWith('ana:'))return; const id=d.slice(4), a=anaList().find(x=>x.id===id); if(!a||a.role===c.dataset.anrole)return; UI.anlMenu=null; A.anaRoleB(id+':'+c.dataset.anrole); });
document.addEventListener('click',e=>{ if(!UI.anlMenu||!e.target.closest||e.target.closest('.anlb-mw'))return; UI.anlMenu=null; render(); }); /* a click outside closes the ⋯ menu */
