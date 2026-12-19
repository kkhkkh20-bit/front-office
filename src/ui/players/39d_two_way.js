/* ===== Two-way player view (owner 11-27): 투수 능력 / 타자 능력 toggle on the player sheet, both stat lines, choice/switch buttons ===== */
const twMainSide=p=>p.isP?'P':'B';
/* shown for amateurs/pending/이도류, and for one-way players whose other skill still means something (our players, or ~40+ on the 100 scale) */
function twShowable(p){ const T=p&&p.tw; if(!T||!T.r)return false; if(T.m!=='one')return true; if(p.team===G.user&&!G.unemp)return true;
  const view=twScout(p); return !!view&&dvL(view.S.cur.v)>=45; }
function twSecOn(p){ return twShowable(p)&&UI.twSide&&UI.twSide.id===p.id&&UI.twSide.s!==twMainSide(p); }
function twBar(p){ if(!twShowable(p))return ''; const sec=twSecOn(p), side=sec?(p.isP?'B':'P'):twMainSide(p), T=p.tw;
  const st=T.m==='two'?'이도류(선발 등판 + 다른 날 지명타자)':T.m==='pend'?'진로 결정 대기':T.m==='am'?'아마추어 투타겸업':`${p.isP?'투수':'타자'} 전념 · ${p.isP?'타격':'투구'}은 녹스는 중`;
  return `<div class="tw-bar row between"><div class="seg tw-seg" role="group" aria-label="능력 보기">${['P','B'].map(k=>`<button data-a="twSide" data-v="${p.id}:${k}" class="${side===k?'on':''}">${k==='P'?'투수 능력':'타자 능력'}</button>`).join('')}</div><span class="small muted tw-st">${esc(st)}${hiI(twNote(T,p))}</span></div>${twActs(p)}`; } /* cafe 12-18: the note (? help) and the choice buttons sit in the bar, the same on both sides */
const twNote=(T,p)=>T.m==='two'?`성장은 양쪽에 나눠 ${Math.round(TW_SPLIT*100)}%씩 · 선발 다음 날과 피로 ${Math.round(p?twDHFat(p):TW_DH_FAT)} 넘는 날은 타석에 서지 않음 · 부상 위험 ${Math.round((TW_INJ-1)*100)}% 높음`:T.m==='one'?'쓰지 않는 쪽 능력은 해마다 조금씩 떨어집니다.':'프로 입단 때 투수·타자·이도류 중 하나를 고릅니다.';
/* cafe 12-18 (선수 명단 UI): the other side's 능력 tab draws the same profile board as a one-way player of that side (playerProfileOverview on the
   side view: twFlat ratings and records), so 투수 능력 always reads as a pitcher board and 타자 능력 as a batter board. Hidden ratings stay hidden (twScout) */
function twAbilSubject(p){ const v=twScout(p), f=v?v.f:twFlat(p); const rp=v?v.rp:{...leagueCurrentReport(f),tools:[],cur:null,ofp:null,exact:false,reveal:false};
  const h=curLine(f); let w=null; if(h){ try{ w=playerSeasonWar(p,h.y,h.lvl); }catch(e){ w=0; } if(!Number.isFinite(w))w=0; }
  return {p:f,rp,h,tiles:pfSeasonTiles(f,h,w,null)}; }
const twCell=(v,ex)=>ex?String(dv(v)):'~'+5*Math.round(dv(v)/5);
function twLine(h,isP,p,fut){ if(!h)return '<span class="muted">기록 없음</span>'; const war=fut?'':` · WAR ${wOf(h,p).toFixed(1)}`; return isP?`${fut&&h.gs?`선발 ${h.gs}경기${h.g>h.gs?` · 구원 ${h.g-h.gs}경기`:''}`:`${h.g||0}경기`} ${ipStr(h.outs||0)}이닝 ERA ${h.outs?pRate(h).era.toFixed(2):'-'} 탈삼진 ${h.so||0}${war}`:`${h.g||0}경기 ${h.pa||0}타석 타율 ${fmt3(bRate(h).avg)} 홈런 ${h.hr||0} OPS ${h.pa?fmt3(bRate(h).ops):'-'}${war}`; }
/* cafe 12-16: a rookie who only pitched in 2군 read "기록 없음". Show the 1군 line, else "1군 등판 없음 · 2군 …" so the user sees he is being used */
function twYearLine(get,isP,p){ const a=get('1군'), b=get('퓨처스'), has=h=>h&&(h.g||0)>0; if(has(a))return twLine(a,isP,p)+(has(b)?` <span class="muted">· 2군 ${b.g}경기</span>`:'');
  if(has(b))return `<span class="muted">1군 ${isP?'등판':'출전'} 없음</span> · 2군 ${twLine(b,isP,p,1)}`; return '<span class="muted">기록 없음</span>'; }
function twActs(p){ const T=p.tw, own=p.team===G.user&&!G.unemp; if(!own)return '';
  if(T.m==='pend')return `<div class="row tw-acts"><span class="small">진로를 정해 주세요(추천 ${esc(TW_CL[T.ask&&T.ask.rec]||'')}${T.ask&&T.ask.want?` · 선수 희망 ${esc(TW_CL[T.ask.want])}`:''}${T.ask?` · ${dmd(T.ask.exp)}까지`:''}):</span>${['P','B','two'].map(c=>`<button class="btn small${T.ask&&(T.ask.want||T.ask.rec)===c?' primary':''}" data-a="twPick" data-v="${p.id}:${c}">${TW_CL[c]}</button>`).join('')}</div>`;
  if(twCanSwitch(p)&&twSwTo(p).length){ /* old→new owner 12-16: one GM switch → a suggestion the player answers (47c_convert cvWill) */
    return `<div class="row tw-acts"><span class="small">진로 권하기:</span>${twSwTo(p).map(c=>`<button class="btn small" data-a="twSw" data-v="${p.id}:${c}">${TW_CL[c]}로</button>`).join('')}${hiI(CV_HELP)}</div>`; }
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
  const H=d?posHiNone():null, hc=l=>{ const x=H.lv(l); return {focus:!!x,cls:x===1?'role-hi':x===2?'role-hi2':''}; }; /* 12-17 포지션 강조: same rows as the main card */
  const groups=d?d.groups.filter(g=>g[0]!=='성격').map(g=>`<section class="pf-attribute-group"><h3>${esc(g[0])}</h3>${g[1].map(([l,v,ty])=>profileMetric(l,ty?v:twCell(v,ex),{text:!!ty,...hc(l)})).join('')}</section>`).join(''):'';
  return `<section class="card tw-card"><div class="row between"><h3>${f.isP?'투수':'타자'} 능력 <span class="small muted">${f.isP?'':esc(POSK[f.pos]||f.pos||'')+' · '}${esc(summary)}</span></h3>${d?posHiPicker(p):''}</div>
   ${core?`<div class="pf-core-grid${f.isP?' pitcher':''} tw-core">${core}</div>`:'<p class="small muted">이 포지션의 스카우트 평가가 없어 기록만 볼 수 있습니다.</p>'}${groups?`${posHiNote(H,new Set(d.groups.flatMap(g=>g[1].map(r=>r[0]))))}<div class="tw-groups">${groups}</div>`:''}
   <div class="tw-lines"><div><span class="eyebrow">${G.year} ${p.isP?'투구':'타격'}(주 포지션)</span><p class="small">${twYearLine(l=>seasonTotal(p,G.year,l),p.isP,p)}</p></div><div><span class="eyebrow">${G.year} ${f.isP?'투구':'타격'}(${T.m==='two'?'이도류':'다른 쪽'})</span><p class="small">${twYearLine(l=>twSeason(p,G.year,l),f.isP,f)}</p></div></div></section>`; }
/* 기록 tab: the other side's yearly 1군 lines */
function twRecCard(p){ const T=p&&p.tw; if(!T)return ''; const f=twFlat(p), ys=[...new Set((T.hist||[]).filter(h=>h.lvl==='1군'||h.lvl==='퓨처스').map(h=>h.y))].sort((a,b)=>b-a);
  /* cafe 12-16: 2군 seasons count too (a rookie starting in 2군 read as having no record); the other side's amateur totals sit here when p.am belongs to it */
  const am=p.am&&amIsP(p.am,p.isP)!==!!p.isP?`<p class="small"><b>${p.college?'대학':'고교'} 통산</b> ${twLine(p.am,f.isP,f,1)}</p>`:'';
  if(!ys.length&&!am)return '';
  return `<section class="card tw-rec"><span class="eyebrow">${f.isP?'투구':'타격'} 기록(${T.m==='two'?'이도류':p.cv?'전향 전':'다른 쪽'})</span>${ys.map(y=>`<p class="small"><b>${y}</b> ${twYearLine(l=>twSeason(p,y,l),f.isP,f)}</p>`).join('')}${am}</section>`; }
Object.assign(A,{ twSide(v){ const [id,s]=String(v).split(':'); UI.twSide={id:+id,s}; renderSheet(); },
  stSide(v){ const [id,s]=String(v).split(':'); UI.stSide={id:+id,s}; renderSheet(); }, /* cafe 12-17: season table side (39_player_sheet seasonStatsBlock) */
  twPick(v){ const [id,c]=String(v).split(':'); const r=twPick(+id,c); UI.actRes=r; if(r)toast(r); save(); render(); },
  twSw(v){ const [id,c]=String(v).split(':'); const p=G.players[+id]; if(p&&typeof confirm==='function'&&!confirm(`${p.name}에게 ${TW_CL[c]||''}로 바꾸자고 권합니다. 선수가 받아들이면 바로 바뀝니다.`))return; const r=twSwitch(+id,c); UI.actRes=r; if(r)toast(r); save(); render(); } });
