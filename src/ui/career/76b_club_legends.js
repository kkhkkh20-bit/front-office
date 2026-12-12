/* Club figures and legends (22e clubFigures, 22d clubLegends).
   - figColsBlock: FM club-profile style three columns (전설적인 선수 · 상징적인 인물 · 좋아하는 인물), name + role per row.
   - legendsBlock: the 레전드 tab: the full tiered list (role, years, summary, retired number, current job); the speaking
     legends (top two tiers) also show stance, recent words and, for our club, invitations.
   Render is pure: reading never creates G.legend. Invitations go through legendInvite (engine). */
const figOpen=x=>x.src==='pl'&&x.pid!=null?'data-a="player" data-v="'+esc(x.pid)+'"':x.src==='ob'?`data-a="person" data-v="ob:${esc(x.ob||x.id)}"`:x.src==='lore'?`data-a="clubLore" data-v="${esc(x.id)}"`:'';
function figColsBlock(tid){ let G3=[]; try{ G3=clubFigGroups(tid); }catch(e){} if(!G3.some(g=>g[2].length))return `<p class="fx-none">아직 구단 인물이 없습니다. 오래 뛰며 큰 기록을 남긴 선수와 우승 감독이 은퇴하면 이곳에 오릅니다.</p>`;
  const row=x=>{ const o=figOpen(x), nm=`<b>${esc(x.name)}</b>`; return `<li${x.tier==='dis'&&x.sum?` title="${esc(x.sum)}"`:''}><div>${o?`<button class="lnk" ${o}>${nm}</button>`:nm}<span>${esc(x.role)}</span></div>${x.tier==='dis'&&x.sum?`<small>${esc(x.sum)}</small>`:''}</li>`; };
  return `<div class="fig-cols nolink">${G3.map(([k,l,L])=>`<section class="fig-col" data-tier="${k}"><h4>${l}</h4>${L.length?`<ul>${L.map(row).join('')}</ul>`:'<p class="fx-none">없음</p>'}</section>`).join('')}</div>`; }
function legendsBlock(tid,mine){ let F=[], L=[]; try{ F=clubFigures(tid); L=clubLegends(tid); }catch(e){} const S=G.legend||{}, T=tshort(tid);
  if(!F.length)return `<p class="fx-none">아직 구단 인물이 없습니다. 한 구단에서 오래 뛰며 큰 기록을 남긴 선수나 우승 감독이 은퇴하면 이곳에 오릅니다.</p>`;
  const speak=new Map(L.map(x=>[x.id,x]));
  const row=f=>{ const x=speak.get(f.id), o=figOpen(f);
    const facts=[f.role==='선수'?esc(f.pos||'선수'):esc(f.role)+(f.role.startsWith('선수')&&f.pos?' · '+esc(f.pos):''),esc(f.years||''),f.war!=null&&f.src==='ob'?`WAR ${f.war}`:'',f.retNo?`영구결번${f.no!=null?' '+esc(f.no)+'번':''}`:'',f.hof?'명예의 전당':''].filter(Boolean).join(' · ');
    const job=f.busy?`현직 ${esc(f.busy)}`:f.now?esc(f.now):'';
    let st=''; if(x){ const rel=legRel(tid,x); st=[LEG_PERS[x.pers].l,`관계 ${legRelWord(rel)}`].join(' · '); }
    const btn=(k,l)=>{ let why=''; try{ why=legInvWhy(tid,x,k); }catch(e){} return `<button class="btn small${why?' leg-dim':''}" data-a="legInv" data-v="${k}:${esc(x.id)}"${why?` title="${esc(why)}"`:''}${k==='cer'&&LIM_CNT.legCer().out?' disabled aria-disabled="true"':''}>${l}</button>`; }; /* limits-ui-1212: used-up season count locks the button; the reason line sits at the top of the box */
    const nm=`<b>${esc(f.name)}</b>`;
    return `<div class="leg-row${x?' leg-speak':''}"><span class="leg-no" aria-hidden="true">${f.no!=null?esc(f.no):esc(String(f.name).slice(0,1))}</span><div class="leg-main">${o?`<button class="lnk" ${o}>${nm}</button>`:nm}<small>${facts}</small>${f.sum?`<small class="leg-sum">${esc(f.sum)}</small>`:''}${job||st?`<small class="muted">${[job,st].filter(Boolean).join(' · ')}</small>`:''}</div>${mine&&x&&!x.busy?`<div class="leg-acts">${btn('cer','시구 초청')}${btn('camp','캠프 코치')}</div>`:''}</div>`; };
  const groups=FIG_TIERS.map(([k,l])=>{ const R=F.filter(f=>f.tier===k); return R.length?`<section class="leg-tier" data-tier="${k}"><h4>${l} <i>${R.length}명</i></h4>${R.map(row).join('')}</section>`:''; }).join('');
  const Q=(S.log||[]).filter(r=>r.tid===tid&&r.k!=='camp').slice(0,mine?3:2);
  const qs=Q.length?`<div class="leg-qs"><h4>최근 발언</h4>${Q.map(r=>`<p class="leg-q"><b>${esc(r.n)}</b> <span>"${esc(r.q)}"</span> <i>${dmdA(r.d)}</i></p>`).join('')}</div>`:'';
  const msg=mine&&UI.legMsg?`<p class="leg-msg small">${esc(UI.legMsg)}</p>`:'';
  return `<div class="leg-box nolink">${msg}${mine?`<p class="lim-line">시구·기념 행사 ${limChip(LIM_CNT.legCer())}${limWhy(LIM_CNT.legCer())}</p>`:''}${qs}${groups}<p class="small muted leg-note">${L.length?`언론에 자주 나오는 레전드: ${L.map(x=>esc(x.name)).join(', ')}. `:''}레전드 발언은 팬 여론을 시즌마다 최대 ±${LEG_CAP}까지 움직입니다.${mine?` 시구·기념 행사 ${money(LEG_CER_C)}(시즌 ${LEG_CER_MAX}번), 캠프 초청 코치 ${money(LEG_CAMP_C)}.`:''}</p></div>`; }
Object.assign(A,{ legInv(v){ v=String(v||''); const i=v.indexOf(':'); if(i<0)return; UI.legMsg=legendInvite(v.slice(i+1),v.slice(0,i)); save(); render(); } });
