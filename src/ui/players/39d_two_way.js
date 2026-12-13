/* ===== Two-way player view (owner 11-27): 투수 능력 / 타자 능력 toggle on the player sheet, both stat lines, choice/switch buttons ===== */
const twMainSide=p=>p.isP?'P':'B';
/* shown for amateurs/pending/이도류, and for one-way players whose other skill still means something (our players, or ~40+ on the 100 scale) */
function twShowable(p){ const T=p&&p.tw; if(!T||!T.r)return false; if(T.m!=='one')return true; if(p.team===G.user&&!G.unemp)return true;
  const view=twScout(p); return !!view&&dvL(view.S.cur.v)>=45; }
function twSecOn(p){ return twShowable(p)&&UI.twSide&&UI.twSide.id===p.id&&UI.twSide.s!==twMainSide(p); }
function twBar(p){ if(!twShowable(p))return ''; const sec=twSecOn(p), side=sec?(p.isP?'B':'P'):twMainSide(p), T=p.tw;
  const st=T.m==='two'?'이도류(선발 등판 + 다른 날 지명타자)':T.m==='pend'?'진로 결정 대기':T.m==='am'?'아마추어 투타겸업':`${p.isP?'투수':'타자'} 전념 · ${p.isP?'타격':'투구'}은 녹스는 중`;
  return `<div class="tw-bar row between"><div class="seg tw-seg" role="group" aria-label="능력 보기">${['P','B'].map(k=>`<button data-a="twSide" data-v="${p.id}:${k}" class="${side===k?'on':''}">${k==='P'?'투수 능력':'타자 능력'}</button>`).join('')}</div><span class="small muted tw-st">${esc(st)}</span></div>`; }
const twCell=(v,ex)=>ex?String(dv(v)):'~'+5*Math.round(dv(v)/5);
function twLine(h,isP,p){ if(!h)return '<span class="muted">기록 없음</span>'; return isP?`${h.g||0}경기 ${ipStr(h.outs||0)}이닝 ERA ${h.outs?pRate(h).era.toFixed(2):'-'} 탈삼진 ${h.so||0} · WAR ${wOf(h,p).toFixed(1)}`:`${h.g||0}경기 ${h.pa||0}타석 타율 ${fmt3(bRate(h).avg)} 홈런 ${h.hr||0} OPS ${h.pa?fmt3(bRate(h).ops):'-'} · WAR ${wOf(h,p).toFixed(1)}`; }
function twActs(p){ const T=p.tw, own=p.team===G.user&&!G.unemp; if(!own)return '';
  if(T.m==='pend')return `<div class="row tw-acts"><span class="small">진로를 정해 주세요(추천 ${esc(TW_CL[T.ask&&T.ask.rec]||'')}${T.ask?` · ${dmd(T.ask.exp)}까지`:''}):</span>${['P','B','two'].map(c=>`<button class="btn small${T.ask&&T.ask.rec===c?' primary':''}" data-a="twPick" data-v="${p.id}:${c}">${TW_CL[c]}</button>`).join('')}</div>`;
  if(twCanSwitch(p)){ const tip='투수나 타자로 언제든 한 번 바꿀 수 있습니다. 바꾼 뒤에는 되돌릴 수 없고, 쓰지 않는 쪽 능력은 해마다 녹습니다.'; /* owner 12-13: once, any day, irreversible */
    return `<div class="row tw-acts"><span class="small" title="${esc(tip)}">진로 전환(한 번만):</span>${twSwTo(p).map(c=>`<button class="btn small" data-a="twSw" data-v="${p.id}:${c}">${TW_CL[c]}로</button>`).join('')}</div>`; }
  if(T.ch&&(T.m==='two'||T.m==='one')&&T.sw!=null)return `<div class="row tw-acts"><span class="small muted">진로 전환: ${T.sw}년에 이미 바꿔 더는 바꿀 수 없습니다.</span></div>`;
  return ''; }
function twAbilCard(p){ const T=p.tw, view=twScout(p), f=view?view.f:twFlat(p);
  const tools=view?.tools||[], ex=!!view?.S.exact;
  const cur=view&&(ovrMine(f)?dvSeen(f):view.S.cur.mid);
  const summary=view?`종합${ex?'':'(추정)'} ${cur} · 잠재력 ${twPotLabel(f,view.rp)}`:'평가 없음';
  let d=null;
  if(view){
    // Derived measures such as velocity and exit velocity read r directly.
    const seen={...f,r:Object.fromEntries(tools.map(t=>[t.k,t.v]))};
    d=detailOf(seen,{...view.rp,tools:tools.map(t=>({...t,cur:t.v}))});
  }
  const core=tools.map(t=>`<div class="pr-tool pf-core-cell"><span>${TOOLK[t.k]}</span><strong style="color:${rcol(t.v)}">${t.mid}</strong><small>${ex?'현재':'추정'}</small></div>`).join('');
  const groups=d?d.groups.filter(g=>g[0]!=='성격').map(g=>`<section class="pf-attribute-group"><h3>${esc(g[0])}</h3>${g[1].map(([l,v,ty])=>`<div class="pf-attribute-row${ty?' text':''}"><span>${esc(l)}</span><b class="pf-score"${ty?'':` style="color:${rcol(v)}"`}>${esc(ty?String(v):twCell(v,ex))}</b></div>`).join('')}</section>`).join(''):'';
  const h1=seasonTotal(p,G.year,'1군'), h2=twSeason(p,G.year,'1군');
  const note=T.m==='two'?`성장은 양쪽에 나눠 ${Math.round(TW_SPLIT*100)}%씩 · 선발 다음 날과 피로 ${TW_DH_FAT} 넘는 날은 타석에 서지 않음 · 부상 위험 ${Math.round((TW_INJ-1)*100)}% 높음`:T.m==='one'?'쓰지 않는 쪽 능력은 해마다 조금씩 떨어집니다.':'프로 입단 때 투수·타자·이도류 중 하나를 고릅니다.';
  return `<section class="card tw-card"><div class="row between"><h3>${f.isP?'투수':'타자'} 능력 <span class="small muted">${f.isP?'':esc(POSK[f.pos]||f.pos||'')+' · '}${esc(summary)}</span></h3></div>
   ${core?`<div class="pf-core-grid${f.isP?' pitcher':''} tw-core">${core}</div>`:'<p class="small muted">이 포지션의 스카우트 평가가 없어 기록만 볼 수 있습니다.</p>'}${groups?`<div class="tw-groups">${groups}</div>`:''}
   <div class="tw-lines"><div><span class="eyebrow">${G.year} ${p.isP?'투구':'타격'}(주 포지션)</span><p class="small">${twLine(h1,p.isP,p)}</p></div><div><span class="eyebrow">${G.year} ${f.isP?'투구':'타격'}(이도류)</span><p class="small">${twLine(h2,f.isP,f)}</p></div></div>
   <p class="small muted keep">${esc(note)}</p>${twActs(p)}</section>`; }
/* 기록 tab: the other side's yearly 1군 lines */
function twRecCard(p){ const T=p&&p.tw; if(!T||!(T.hist||[]).length)return ''; const f=twFlat(p), ys=[...new Set(T.hist.filter(h=>h.lvl==='1군').map(h=>h.y))].sort((a,b)=>b-a); if(!ys.length)return '';
  return `<section class="card tw-rec"><span class="eyebrow">${f.isP?'투구':'타격'} 기록(이도류)</span>${ys.map(y=>`<p class="small"><b>${y}</b> ${twLine(twSeason(p,y,'1군'),f.isP,f)}</p>`).join('')}</section>`; }
Object.assign(A,{ twSide(v){ const [id,s]=String(v).split(':'); UI.twSide={id:+id,s}; renderSheet(); },
  twPick(v){ const [id,c]=String(v).split(':'); const r=twPick(+id,c); UI.actRes=r; if(r)toast(r); save(); render(); },
  twSw(v){ const [id,c]=String(v).split(':'); const p=G.players[+id]; if(p&&typeof confirm==='function'&&!confirm(`${p.name}을(를) ${TW_CL[c]||''}로 바꿉니다. 한 번뿐이고 되돌릴 수 없습니다.`))return; const r=twSwitch(+id,c); UI.actRes=r; if(r)toast(r); save(); render(); } });
