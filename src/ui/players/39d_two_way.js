/* ===== Two-way player view (owner 11-27): 투수 능력 / 타자 능력 toggle on the player sheet, both stat lines, choice/switch buttons ===== */
const twMainSide=p=>p.isP?'P':'B';
/* shown for amateurs/pending/이도류, and for one-way players whose other skill still means something (our players, or ~40+ on the 100 scale) */
function twShowable(p){ const T=p&&p.tw; if(!T||!T.r)return false; if(T.m!=='one')return true; return (p.team===G.user&&!G.unemp)||dvL(twOvr2(p))>=45; }
function twSecOn(p){ return twShowable(p)&&UI.twSide&&UI.twSide.id===p.id&&UI.twSide.s!==twMainSide(p); }
function twBar(p){ if(!twShowable(p))return ''; const sec=twSecOn(p), side=sec?(p.isP?'B':'P'):twMainSide(p), T=p.tw;
  const st=T.m==='two'?'이도류(선발 등판 + 다른 날 지명타자)':T.m==='pend'?'진로 결정 대기':T.m==='am'?'아마추어 투타겸업':`${p.isP?'투수':'타자'} 전념 · ${p.isP?'타격':'투구'}은 녹스는 중`;
  return `<div class="tw-bar row between"><div class="seg tw-seg" role="group" aria-label="능력 보기">${['P','B'].map(k=>`<button data-a="twSide" data-v="${p.id}:${k}" class="${side===k?'on':''}">${k==='P'?'투수 능력':'타자 능력'}</button>`).join('')}</div><span class="small muted tw-st">${esc(st)}</span></div>`; }
const twCell=(v,ex)=>ex?String(dv(v)):'~'+5*Math.round(dv(v)/5);
function twLine(h,isP,p){ if(!h)return '<span class="muted">기록 없음</span>'; return isP?`${h.g||0}경기 ${ipStr(h.outs||0)}이닝 ERA ${h.outs?pRate(h).era.toFixed(2):'-'} 탈삼진 ${h.so||0} · WAR ${wOf(h,p).toFixed(1)}`:`${h.g||0}경기 ${h.pa||0}타석 타율 ${fmt3(bRate(h).avg)} 홈런 ${h.hr||0} OPS ${h.pa?fmt3(bRate(h).ops):'-'} · WAR ${wOf(h,p).toFixed(1)}`; }
function twActs(p){ const T=p.tw, own=p.team===G.user&&!G.unemp; if(!own)return '';
  if(T.m==='pend')return `<div class="row tw-acts"><span class="small">진로를 정해 주세요(추천 ${esc(TW_CL[T.ask&&T.ask.rec]||'')}${T.ask?` · ${dmd(T.ask.exp)}까지`:''}):</span>${['P','B','two'].map(c=>`<button class="btn small${T.ask&&T.ask.rec===c?' primary':''}" data-a="twPick" data-v="${p.id}:${c}">${TW_CL[c]}</button>`).join('')}</div>`;
  if(twCanSwitch(p)){ const cur=T.m==='two'?'two':p.isP?'P':'B'; return `<div class="row tw-acts"><span class="small">진로 바꾸기(비시즌·한 해 한 번):</span>${['P','B','two'].filter(c=>c!==cur).map(c=>`<button class="btn small" data-a="twSw" data-v="${p.id}:${c}">${TW_CL[c]}</button>`).join('')}</div>`; }
  if(T.ch&&(T.m==='two'||T.m==='one')){ const why=p.age>TW_SW_AGE?TW_SW_AGE+'세가 넘어 더는 바꿀 수 없습니다':G.year-T.ch.y>TW_SW_YRS?'첫 선택 뒤 '+TW_SW_YRS+'시즌이 지나 더는 바꿀 수 없습니다':T.sw===G.year?'올해는 이미 바꿨습니다(한 해 한 번)':'시즌 중에는 바꿀 수 없습니다. 시즌이 끝난 뒤 스프링캠프 전까지 이 자리에서 바꿀 수 있습니다'; return `<div class="row tw-acts"><span class="small muted">진로 바꾸기: ${why}.</span></div>`; } /* cafe 12-07: say when the switch opens instead of showing nothing */
  return ''; }
function twAbilCard(p){ const f=twFlat(p), T=p.tw, ex=(p.team===G.user&&!G.unemp)||!p.prospect, keys=f.isP?['stf','ctl','sta']:['con','pow','eye','spd','def','vit'];
  const o2=ovr(f), gap=Math.max(0,T.pot-o2), tools=keys.map(k=>({k,cur:f.r[k],fut:f.r[k]+(k==='vit'?0:gap)})); let d=null; try{ d=detailOf(f,{tools,exact:ex}); }catch(e){ d=null; }
  const core=tools.map(t=>`<div class="pr-tool pf-core-cell"><span>${TOOLK[t.k]}</span><strong style="color:${rcol(t.cur)}">${twCell(t.cur,ex)}</strong><small>현재</small></div>`).join('');
  const groups=d?d.groups.filter(g=>g[0]!=='성격').map(g=>`<section class="pf-attribute-group"><h3>${esc(g[0])}</h3>${g[1].map(([l,v,ty])=>`<div class="pf-attribute-row${ty?' text':''}"><span>${esc(l)}</span><b class="pf-score"${ty?'':` style="color:${rcol(v)}"`}>${esc(ty?String(v):twCell(v,ex))}</b></div>`).join('')}</section>`).join(''):'';
  const h1=seasonTotal(p,G.year,'1군'), h2=twSeason(p,G.year,'1군');
  const note=T.m==='two'?`성장은 양쪽에 나눠 ${Math.round(TW_SPLIT*100)}%씩 · 선발 다음 날과 피로 ${TW_DH_FAT} 넘는 날은 타석에 서지 않음 · 부상 위험 ${Math.round((TW_INJ-1)*100)}% 높음`:T.m==='one'?'쓰지 않는 쪽 능력은 해마다 조금씩 떨어집니다.':'프로 입단 때 투수·타자·이도류 중 하나를 고릅니다.';
  return `<section class="card tw-card"><div class="row between"><h3>${f.isP?'투수':'타자'} 능력 <span class="small muted">${f.isP?'':esc(POSK[f.pos]||f.pos||'')} · 종합 ${twCell(o2,ex)} · 잠재력 ${twCell(T.pot,ex)}</span></h3></div>
   <div class="pf-core-grid${f.isP?' pitcher':''} tw-core">${core}</div>${groups?`<div class="tw-groups">${groups}</div>`:''}
   <div class="tw-lines"><div><span class="eyebrow">${G.year} ${p.isP?'투구':'타격'}(주 포지션)</span><p class="small">${twLine(h1,p.isP,p)}</p></div><div><span class="eyebrow">${G.year} ${f.isP?'투구':'타격'}(이도류)</span><p class="small">${twLine(h2,f.isP,f)}</p></div></div>
   <p class="small muted keep">${esc(note)}</p>${twActs(p)}</section>`; }
/* 기록 tab: the other side's yearly 1군 lines */
function twRecCard(p){ const T=p&&p.tw; if(!T||!(T.hist||[]).length)return ''; const f=twFlat(p), ys=[...new Set(T.hist.filter(h=>h.lvl==='1군').map(h=>h.y))].sort((a,b)=>b-a); if(!ys.length)return '';
  return `<section class="card tw-rec"><span class="eyebrow">${f.isP?'투구':'타격'} 기록(이도류)</span>${ys.map(y=>`<p class="small"><b>${y}</b> ${twLine(twSeason(p,y,'1군'),f.isP,f)}</p>`).join('')}</section>`; }
Object.assign(A,{ twSide(v){ const [id,s]=String(v).split(':'); UI.twSide={id:+id,s}; renderSheet(); },
  twPick(v){ const [id,c]=String(v).split(':'); const r=twPick(+id,c); UI.actRes=r; if(r)toast(r); save(); render(); },
  twSw(v){ const [id,c]=String(v).split(':'); const r=twSwitch(+id,c); UI.actRes=r; if(r)toast(r); save(); render(); } });
