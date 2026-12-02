/* Club legends block (22d_club_legends): who they are, their stance, recent words, and invitations for our club.
   Render is pure: reading never creates G.legend. Invitations go through legendInvite (engine). */
function legendsBlock(tid,mine){ let L=[]; try{ L=clubLegends(tid); }catch(e){} const S=G.legend||{}, T=tshort(tid);
  if(!L.length)return `<p class="fx-none">아직 구단 레전드가 없습니다. 한 구단에서 오래 뛰며 큰 기록을 남긴 선수가 은퇴하면 이곳에 오릅니다.</p>`;
  const row=x=>{ const rel=legRel(tid,x), open=x.src==='ob'?`data-a="person" data-v="ob:${esc(x.id)}"`:`data-a="clubLore" data-v="${esc(x.id)}"`;
    const facts=[esc(x.pos||''),x.ys?`${T} ${x.ys}시즌`:'',x.war!=null?`WAR ${x.war}`:'',x.retNo?'영구결번':'',x.hof?'명예의 전당':''].filter(Boolean).join(' · ');
    const st=[LEG_PERS[x.pers].l,`관계 ${legRelWord(rel)}`,x.busy?`현직 ${esc(x.busy)}`:x.now?esc(x.now):''].filter(Boolean).join(' · ');
    const btn=(k,l)=>{ let why=''; try{ why=legInvWhy(tid,x,k); }catch(e){} return `<button class="btn small${why?' leg-dim':''}" data-a="legInv" data-v="${k}:${esc(x.id)}"${why?` title="${esc(why)}"`:''}>${l}</button>`; };
    return `<div class="leg-row"><span class="leg-no" aria-hidden="true">${x.no!=null?esc(x.no):esc(String(x.name).slice(0,1))}</span><div class="leg-main"><button class="lnk" ${open}><b>${esc(x.name)}</b></button><small>${facts}</small><small class="muted">${st}</small></div>${mine&&!x.busy?`<div class="leg-acts">${btn('cer','시구 초청')}${btn('camp','캠프 코치')}</div>`:''}</div>`; };
  const Q=(S.log||[]).filter(r=>r.tid===tid&&r.k!=='camp').slice(0,mine?3:2);
  const qs=Q.length?`<div class="leg-qs"><h4>최근 발언</h4>${Q.map(r=>`<p class="leg-q"><b>${esc(r.n)}</b> <span>"${esc(r.q)}"</span> <i>${dmdA(r.d)}</i></p>`).join('')}</div>`:'';
  const msg=mine&&UI.legMsg?`<p class="leg-msg small">${esc(UI.legMsg)}</p>`:'';
  return `<div class="leg-box nolink">${msg}${L.map(row).join('')}${qs}<p class="small muted leg-note">레전드 발언은 팬 여론을 시즌마다 최대 ±${LEG_CAP}까지 움직입니다.${mine?` 시구·기념 행사 ${money(LEG_CER_C)}(시즌 ${LEG_CER_MAX}번), 캠프 초청 코치 ${money(LEG_CAMP_C)}.`:''}</p></div>`; }
Object.assign(A,{ legInv(v){ v=String(v||''); const i=v.indexOf(':'); if(i<0)return; UI.legMsg=legendInvite(v.slice(i+1),v.slice(0,i)); save(); render(); } });
