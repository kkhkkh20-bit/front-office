/* Expansion draft protection decision. The event owns the deadline and the saved result. */
/* cafe 12-10 (스탱): detailed ratings in each row, so players can be compared without leaving the dialog */
function expProtectRat(p){ const r=p&&p.r||{}, K=p.isP?[['stf','구위'],['ctl','제구'],['sta','체력']]:[['con','컨택'],['pow','파워'],['eye','선구'],['spd','주력'],['def','수비']];
  return K.filter(([k])=>r[k]!=null).map(([k,l])=>`${l} <b class="num">${dv(r[k])}</b>`).join(' · '); }
function expProtectOpen(id){
  const e=(G.evs||[]).find(x=>x.id===id), pool=expProtectState(e);
  if(!pool)return toast('지금은 보호 명단을 정할 수 없습니다.');
  const dialog=document.createElement('dialog');
  dialog.className='exp-protect';
  dialog.setAttribute('aria-labelledby','exp-protect-title');
  dialog.innerHTML=`<form class="exp-protect-form">
    <header><h2 id="exp-protect-title">특별지명 보호선수 20명 정하기</h2>
    <p>${esc(tname(G.user))} · ${dmd(e.exp)} 마감</p>
    <p>국내 선수 20명을 골라 주세요. 보호 명단 밖에서 신생 구단이 1명을 지명할 수 있습니다.</p></header>
    <div class="exp-protect-count" aria-live="polite"></div>
    <div class="exp-protect-list" aria-label="지명 대상 선수">
      ${pool.map((p,i)=>`<label class="exp-protect-player">
        <input type="checkbox" value="${i}" ${i<EXP_PROTECT_N?'checked':''}>
        <span><b>${esc(p.name)}</b><small>${esc(posLabel(p))} · ${p.age}세 · 능력 ${dv(ovr(p))}${p.ntAway>G.day&&p.ntFrom<=G.day?' · 대표팀 차출':''}</small><small class="exp-protect-rat">${expProtectRat(p)}</small></span>
        <span class="exp-protect-status"></span>
      </label>`).join('')}
    </div>
    <footer><button class="btn" type="button" data-close>닫기</button><button class="btn primary" type="submit">20명 확정</button></footer>
  </form>`;
  const boxes=[...dialog.querySelectorAll('input')], count=dialog.querySelector('.exp-protect-count'), submit=dialog.querySelector('[type=submit]');
  const selected=()=>boxes.filter(box=>box.checked);
  function update(){
    const n=selected().length;
    count.textContent=`보호 ${n} / ${EXP_PROTECT_N}명 · 지명 대상 ${pool.length-n}명`;
    submit.disabled=n!==EXP_PROTECT_N;
    for(const box of boxes){
      const row=box.closest('label');
      row.classList.toggle('protected',box.checked);
      row.querySelector('.exp-protect-status').textContent=box.checked?'보호':'지명 대상';
    }
  }
  dialog.addEventListener('change',update);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
  dialog.querySelector('form').addEventListener('submit',event=>{
    event.preventDefault();
    const result=expProtectSubmit(id,selected().map(box=>pool[+box.value].id));
    toast(result);
    if(e.done){ dialog.close(); save(); render(); }
  });
  update();
  document.body.append(dialog);
  dialog.showModal();
}
