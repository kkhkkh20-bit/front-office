/* 12-09 의무·트레이닝 파트 (24m_med_staff): the medical page's department block and the candidate list (also in the staff market under 보직 '의무·트레이닝').
   Read-only views plus hire/fire/extend actions. Numbers are the engine's own formulas (medFxTxt, cnFxTxt). */
function medAbChips(c,o){ const F={}; if(!o&&typeof staffRtRows==='function')try{ for(const r of staffRtRows(c,'med'))F[r.k]=r; }catch(e){}
  return MEDDOM[c.role].concat('com').map(k=>{ const v=dv(c.ab[k]), d=o&&o.ab?v-dv(o.ab[k]):0, f=F[k]; return `<span class="mdp-ab"><i>${esc(MEDAB[k])}</i><b class="${c.ab[k]>=65?'good':c.ab[k]<45?'warn':''}">${v}</b>${f&&f.w?`<em class="srt-fx ${f.x>0?'up':'dn'}" title="${esc(f.help)}">${f.w}${f.x>0?'↑':'↓'}</em>`:''}${o&&o.ab?`<em class="mdp-d ${d>0?'up':d<0?'dn':''}">${d>0?'+':''}${d}</em>`:''}</span>`; }).join(''); } /* cafe 12-12: o = current staff in that seat, shows the per-rating gap. Ratings S2 (12-15): 100-point scale like coaches; step word of the effect on our own seats */
function medRowHtml(k){ const c=medSeat(G.user,k), R0=MEDROLE[k];
  if(!c)return `<div class="mdp-r vac"><div class="mdp-h"><b>${esc(R0.l)}</b><span class="pill warn">빈자리</span></div><p class="small muted">${esc(R0.d)} · 빈자리면 능력 45로 계산합니다.</p><button class="btn small primary" data-a="medMkt" data-v="${k}">후보 보기</button></div>`;
  const T=medExtTerms(k), fire=UI.medFire===k;
  return `<div class="mdp-r"><div class="mdp-h">${avImg({persona:'staff',pid:c.face||c.id,team:G.user,age:c.age,name:c.name})}<div><b>${esc(c.name)}</b> <span class="small muted">${c.age}세</span><span class="small">${esc(R0.l)} · ${esc(c.car)}</span><span class="small muted">계약 ${c.yrs}년 남음 · 연 ${money(c.sal)}</span></div></div>
    <div class="mdp-abs">${medAbChips(c)}</div><ul class="mdp-fx">${medFxTxt(c,G.user).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    <div class="mdp-act">${T&&!T.why?`<button class="btn small" data-a="medExt" data-v="${k}">${T.add}년 연장 · 연 ${money(T.sal)}</button>`:''}<button class="btn small" data-a="medMkt" data-v="${k}">교체 후보</button>${fire?`<button class="btn small danger" data-a="medFire" data-v="${k}">정말 내보내기 · 정산 ${money(medSev(c))}</button>`:`<button class="btn small" data-a="medFireAsk" data-v="${k}">해임</button>`}</div></div>`; }
function medCoachRowHtml(k,farm){ const c=coachesOf(G.user)[k], l=CROLE[k].l;
  if(!c)return `<div class="mdp-r vac"><div class="mdp-h"><b>${esc(l)}</b><span class="pill warn">빈자리</span></div><button class="btn small" data-a="go" data-v="staff:coach">코치진에서 채우기</button></div>`;
  const a=coachUiAb(c), fx=k==='rh'?[`재활 지도 ${a.rehab}: 재활 평가의 가장 큰 몫(재활군 코치)을 맡습니다.`]:cnFxTxt(c,G.user,farm);
  return `<div class="mdp-r" data-coach-med="${k}"><div class="mdp-h">${avImg({persona:'coach',pid:c.id,name:c.name,age:c.age,team:G.user})}<div><b>${esc(c.name)}</b> <span class="small muted">${c.age}세</span><span class="small">${esc(l)}</span><span class="small muted">계약 ${c.yrs}년 남음 · 연 ${money(c.sal)}</span></div></div>
    <div class="mdp-abs">${COACH_MED_KEYS.map(key=>[coachAbLabel(key),coachAbValue(key,a[key])]).map(([n,v])=>`<span class="mdp-ab"><i>${n}</i><b class="${v>=65?'good':v<45?'warn':''}">${v}</b></span>`).join('')}</div><ul class="mdp-fx">${fx.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    <div class="mdp-act"><button class="btn small" data-a="go" data-v="staff:coach">코치진에서 관리</button></div></div>`; }
function medDeptHtml(){ if(!medOn())return ''; if(staffOff())return `<p class="keep">의무·트레이닝 파트 · ${esc(STAFF_OFF_MSG.replace(/\.$/,''))} · <button class="lnk" data-a="staffOffCfg">설정에서 켜기</button></p>`;
  const msg=UI.medMsg?`<div class="note">${esc(UI.medMsg)}</div>`:'';
  return `<section class="mdp"><h3>의무·트레이닝 파트 <em>${MEDKEYS.filter(k=>medSeat(G.user,k)).length+['cn','fn','rh'].filter(k=>coachesOf(G.user)[k]).length}/5명</em> <span class="small muted">연봉 ${money(medSal(G.user))}(팀닥터·트레이너)</span></h3>${msg}
    ${MEDKEYS.map(medRowHtml).join('')}${medCoachRowHtml('cn')}${medCoachRowHtml('fn',true)}${medCoachRowHtml('rh')}
    ${UI.medMkt?medMktHtml(UI.medMkt):''}</section>`; }
/* candidate list: role filter k ('md'|'at'|'all') */
function medMktHtml(k){ if(!medOn()||staffOff())return ''; const L=(G.medSt.mkt||[]).filter(c=>k==='all'||c.role===k).sort((a,b)=>a.role.localeCompare(b.role)||medDom(b)-medDom(a)||a.sal-b.sal);
  const yrs=UI.medYrs||2, cur=r=>medSeat(G.user,r);
  return `<div class="mdp-mkt"><div class="row between"><b>${k==='all'?'의무·트레이닝 후보':esc(MEDROLE[k].l)+' 후보'} ${L.length}명</b><span class="seg">${[1,2,3].map(y=>`<button data-a="medYrs" data-v="${y}" class="${yrs===y?'on':''}">${y}년</button>`).join('')}</span></div>
    <div class="mdp-pin">${(k==='all'?MEDKEYS:[k]).map(r=>{ const o=cur(r); return o?`<div class="mdp-c mdp-cur">${avImg({persona:'staff',pid:o.id,age:o.age,name:o.name})}<div><span class="small muted">현재 ${esc(MEDROLE[r].l)}</span><b>${esc(o.name)}</b><span class="mdp-abs">${medAbChips(o)}</span></div><span class="small muted">연 ${money(o.sal||0)}</span></div>`:`<div class="mdp-c mdp-cur"><span></span><div><span class="small muted">현재 ${esc(MEDROLE[r].l)}</span><b class="bad">빈자리</b></div><span></span></div>`; }).join('')}</div>
    <p class="small muted">매달 초 새 후보가 들어오고 일부는 떠납니다. 은퇴한 선수 출신 트레이너도 나옵니다. 계약 만료·해임된 사람도 이 명단에 돌아옵니다.</p>
    ${L.length?L.map(c=>{ const o=cur(c.role), d=o?dv(medDom(c))-dv(medDom(o)):null;
      return `<div class="mdp-c">${avImg({persona:'staff',pid:c.id,age:c.age,name:c.name})}<div><b>${esc(c.name)}</b>${c.star?' <span class="pill">스타</span>':''} <span class="small muted">${c.age}세 · ${esc(MEDROLE[c.role].l)}</span><span class="small">${esc(c.car)}</span><span class="mdp-abs">${medAbChips(c,o)}</span><span class="small muted">연 ${money(c.sal)}${d!=null?` · 현 ${esc(o.name)} 대비 종합 ${d>0?'+':''}${d}`:''}</span></div><button class="btn small primary" data-a="medHire" data-v="${c.id}">${yrs}년 계약</button></div>`; }).join(''):'<p class="small muted">지금 후보가 없습니다.</p>'}</div>`; }
Object.assign(A,{
  medMkt(v){ UI.medMkt=UI.medMkt===v?null:v; render(); },
  medYrs(v){ UI.medYrs=+v||2; render(); },
  medHire(v){ const m=medHire(v,UI.medYrs||2); UI.medMsg=m||'영입했습니다.'; if(!m)UI.medMkt=null; toast(UI.medMsg); save(); render(); },
  medFireAsk(v){ UI.medFire=UI.medFire===v?null:v; render(); },
  medFire(v){ const m=medFire(v); UI.medFire=null; UI.medMsg=m||`${MEDROLE[v].l} 자리를 비웠습니다.`; save(); render(); },
  medExt(v){ const m=medExtend(v); UI.medMsg=m||'연장했습니다.'; save(); render(); }
});
