/* ===== Player bonds 인연 on the player sheet (story tab) and the rival line in pre-game mail (84d) ===== */
const BOND_SHOW=8;
function bondWhere(b){ if(b.pid==null)return ''; const q=G.players[b.pid]; if(!q)return ''; return q.retired?'은퇴':q.team!=null?tshort(q.team):'무적'; }
function bondBox(p){ if(!p||p.foreign||p.prospect||p.fdPool||typeof bonds!=='function')return ''; let B; try{ B=bonds(p); }catch(e){ return ''; } if(!B.length)return '';
  const same=b=>b.pid!=null&&G.players[b.pid]&&p.team!=null&&G.players[b.pid].team===p.team;
  const L=B.slice().sort((a,b)=>(same(b)?1:0)-(same(a)?1:0)).slice(0,BOND_SHOW); /* teammates first, then by kind */
  const row=b=>{ const w=bondWhere(b); return `<li>${b.link?`<button class="lnk" data-a="${esc(b.link.a)}" data-v="${esc(b.link.v)}">${esc(b.n)}</button>`:`<b>${esc(b.n)}</b>`} <span class="small muted">${b.ks.length>1?esc(b.label)+' · ':''}${esc(b.why)}${w?' · '+esc(w):''}${same(b)?' · 한 팀':''}</span></li>`; };
  return `<div class="ps-s bond-box"><div class="eyebrow">인연</div><ul class="ps-l">${L.map(row).join('')}</ul>${B.length>L.length?`<p class="small muted">외 ${bondRest(B.slice(L.length))}</p>`:''}</div>`; }
/* the rest as counts per kind: '선배 12명 · 후배 9명' */
function bondRest(R){ const C={}; for(const b of R)C[b.k]=(C[b.k]||0)+1; return Object.keys(C).sort((a,b)=>BOND_ORD.indexOf(a)-BOND_ORD.indexOf(b)).map(k=>`${BOND_L[k]||k} ${C[k]}명`).join(' · '); }
/* pre-game mail: our regulars whose rival starts for the opponent */
function bondRivRow(op){ if(G.unemp||typeof bondRivMeet!=='function')return ''; const per=period(); if(per!=='season'&&per!=='post')return ''; let L=[]; try{ L=bondRivMeet(G.user,op); }catch(e){ return ''; } if(!L.length)return '';
  return ibdRow('라이벌 맞대결',L.map(x=>`${esc(x.p.name)}(${esc(posLabel(x.p))}) ↔ ${esc(x.q.name)}(${esc(posLabel(x.q))})`).join(', ')); }
