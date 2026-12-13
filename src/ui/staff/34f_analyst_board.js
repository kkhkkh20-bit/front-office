/* The board itself lives in 34_staff. Reports share its role order and
   the phone jump controls use the same labelled groups as mouse dragging. */
const ANL_ORD=['opp','trk','vid'];
function anlTraitTip(a){
  const M=staffProfile(a,'analyst').mental;
  return `프로의식 ${staffTraitWord(M.pro)} · 인내심 ${staffTraitWord(M.pat)} · 적응력 ${staffTraitWord(M.adapt)}`;
}
function anlReports(){
  const L=anaList();
  const last=(G.mail||[]).find(m=>m.from==='전력분석팀'), Lg=stInit(), anOf=t=>t===G.user?L:((Lg[t]||{}).an||[]), tids=G.teams.map(t=>t.id), f1=v=>(Math.round(v*10)/10).toString();
  const rep=`<div class="anlb-rep"><div class="anlb-sh">분석 보고${last?` · ${dsh(last.day)}`:''}</div>${last?`<p>${esc(last.body)}</p><button class="btn" data-a="openMail" data-v="${esc(last.id)}">소식함에서 열기</button>`:'<p class="muted">매달 말 보고가 옵니다.</p>'}</div>`;
  const cmp=`<div class="anlb-cmp">${sfChart(`분석 인력 비교 · 리그 ${G.teams.length}개 구단`,[{l:'분석원 수',v:L.length,all:tids.map(t=>anOf(t).length)},...ANL_ORD.map(r=>({l:AROLE[r].l,v:anaPow(r,G.user),all:tids.map(t=>anaPow(r,t))}))],0,Math.max(ANA_MAX,...ANL_ORD.flatMap(r=>tids.map(t=>anaPow(r,t)))),f1)}</div>`;
  return `<div class="anlb-b">${rep}${cmp}</div>`;
}
Object.assign(A,{
  anlReport(){UI.anReport=!UI.anReport;render();},
  anlJump(v){
    if(!ANL_ORD.includes(v))return;
    const group=document.querySelector(`#app .an-group[data-anrole="${v}"]`);
    if(group){group.focus({preventScroll:true});group.scrollIntoView({block:'start',inline:'nearest'});}
  }
});
/* Reassignment uses the same engine path as the role buttons. */
document.addEventListener('dragstart',e=>{ const r=e.target.closest&&e.target.closest('.an-person[data-ana]'); if(!r)return; try{ e.dataTransfer.setData('text/plain','ana:'+r.dataset.ana); e.dataTransfer.effectAllowed='move'; }catch(x){} r.classList.add('drag'); });
document.addEventListener('dragend',e=>{ const r=e.target.closest&&e.target.closest('.an-person'); if(r)r.classList.remove('drag'); document.querySelectorAll('.an-group.drop').forEach(c=>c.classList.remove('drop')); });
document.addEventListener('dragover',e=>{ const c=e.target.closest&&e.target.closest('.an-group[data-anrole]'); if(!c)return; e.preventDefault(); document.querySelectorAll('.an-group.drop').forEach(x=>{ if(x!==c)x.classList.remove('drop'); }); c.classList.add('drop'); });
document.addEventListener('drop',e=>{ const c=e.target.closest&&e.target.closest('.an-group[data-anrole]'); if(!c)return; e.preventDefault(); let d=''; try{ d=e.dataTransfer.getData('text/plain'); }catch(x){} c.classList.remove('drop'); if(!d.startsWith('ana:'))return; const id=d.slice(4), a=anaList().find(x=>x.id===id); if(!a||a.role===c.dataset.anrole)return; A.anaRoleB(id+':'+c.dataset.anrole); });
