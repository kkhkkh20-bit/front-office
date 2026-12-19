/* ===== Squad status UI (owner 11-27, FM information structure, our own visual design) =====
 - 선수단 > 출전 시간: every player of our club with 동의한 위상 · 실제 위상 · 경기 · 출전 시간 만족도 · 목표(다음 5경기) · 미래 위상, sortable.
 - Player 상황판 tab: 만족도 (mood + positive/negative reasons), 출전 시간 계획 (actual/agreed with 변경 and the player's opinion,
   target for the next 5 games, future status, short/long-term plan tabs, player goals, target suggestion to the manager),
   관계 (with the GM, his view of the GM, liked people) and 선수단 세력 구도 (hierarchy tier, stability, player group).
 Values come from 30b_squad_status (sqInfo / sqTgt / sqSat / sqOpinion / sqGoals ...), the same ones the 만족도 screen uses (pfSat).
 GM actions: sqChange (agreed status) and sqSuggest (5-game target). No main RNG; the screen only reads otherwise. */
const SQP_COLS=[['nm','선수'],['ag','동의한 위상'],['act','실제 위상'],['g','경기'],['sat','출전 시간 만족도'],['tgt','목표(다음 5경기)'],['fut','미래 위상']];
const sqpCls=k=>k==='key'?'good':k==='reg'?'good':k==='rot'?'mid':k==='none'?'bad':'';
function sqpGames(p){ const h=seasonTotalT(p,G.year,'1군',p.team)||{}; return p.isP?{n:h.g||0,t:`${h.g||0}경기${h.gs?` · 선발 ${h.gs}`:''}`,sub:h.outs?`${ipStr(h.outs)}이닝`:''}:{n:h.g||0,t:`${h.g||0}경기`,sub:h.pa?`${h.pa}타석`:''}; }
function sqpForm(p){ const h=seasonTotalT(p,G.year,'1군',p.team); if(!h)return '1군 기록 없음'; if(p.isP)return h.outs?`ERA ${pRate(h).era.toFixed(2)}`:'1군 기록 없음'; return h.pa?`OPS ${fmt3(bRate(h).ops)}`:'1군 기록 없음'; }
const sqpBelow=({I})=>!!I.al&&I.k!=='pro'&&sqLv(I.act)<sqLv(I.k);
function sqpRow(p){ const I=sqInfo(p); if(!I)return null; const G1=sqpGames(p), T=I.tgt;
  return {p,I,G1,T,v:{nm:p.name,ag:sqLv(I.k)*100+ovr(p)/100,act:I.share==null?-1:I.share,g:G1.n,sat:I.sat.v,tgt:T?sqLv(T.k):-1,fut:I.fut?sqLv(I.fut):-1}}; }
function ptView(){ if(G.unemp)return ''; const tid=G.user, seg=UI.ptSeg||'all', S=UI.ptSort||{k:'ag',d:-1};
  const R=pfSquad(tid).filter(q=>!q.ys&&(seg==='all'||(seg==='pit')===!!q.isP)).map(sqpRow).filter(Boolean);
  R.sort((a,b)=>{ const x=a.v[S.k], y=b.v[S.k]; const c=typeof x==='string'?x.localeCompare(y,'ko'):x-y; return c*S.d||ovr(b.p)-ovr(a.p)||a.p.id-b.p.id; });
  const cell=(t,c,sub)=>`<td><span class="sat-c ${c||'mid'}">${esc(t)}</span>${sub?`<span class="sqp-sub">${esc(sub)}</span>`:''}</td>`;
  const th=([k,l])=>`<th aria-sort="${S.k===k?(S.d>0?'ascending':'descending'):'none'}"><button class="sqp-sort${S.k===k?(S.d>0?' on up':' on'):''}" data-a="sqSort" data-v="${k}">${l}</button></th>`;
  const row=({p,I,G1,T})=>`<tr class="sat-r${sqpBelow({I})?' sqp-below':''}" data-a="player" data-v="${p.id}" tabindex="0"><td class="sat-nm"><div class="fr-line">${avImg(p)}<span class="fr-nm"><button class="sqp-more" type="button" data-a="sqRowMenu" data-v="${p.id}" aria-label="${esc(p.name)} 출전 시간 조정" aria-haspopup="dialog">⋯</button><b>${esc(p.name)}</b><span class="small muted">${esc(posLabel(p))} · ${p.age}세</span></span></div></td>
   ${cell(I.l+(I.fix?' · 약속':''),sqpCls(I.k),I.src==='gm'?'단장이 정함':'')}${I.al?cell(I.al,sqpCls(I.act),(sqpBelow({I})?'▼ ':'')+(I.share!=null?`최근 ${I.share}%`:'')):cell('판단 전','')}<td class="sqp-g">${esc(G1.t)}${G1.sub?`<span class="sqp-sub">${esc(G1.sub)}</span>`:''}</td>
   ${cell(I.sat.l,I.sat.c)}${T?cell(T.l,sqpCls(T.k)):cell('-','')}${I.fl?cell(I.fl,'good'):'<td><span class="muted">-</span></td>'}</tr>`;
  const bad=R.filter(r=>r.I.sat.v<=-2).length, talks=R.filter(r=>r.p.sqMt0&&dobj(r.p.sqMt0.d).y===G.year).length;
  /* owner 12-12: summary of promise vs actual (UI only; same sqInfo values as the rows) */
  const below=R.filter(sqpBelow).length, wait=R.filter(r=>!r.I.al).length, met=R.length-below-wait;
  const segB=[['all','전체'],['bat','야수'],['pit','투수']].map(([k,l])=>`<button data-a="ptSeg" data-v="${k}" class="${seg===k?'on':''}">${l}</button>`).join('');
  const st=(n,l,c,t)=>`<div class="sqs-st ${c}" title="${esc(t)}"><b class="num">${n}</b><span>${esc(l)}</span></div>`;
  return `<section class="card sat sqp"><div class="row between sat-h"><h2 class="sec">약속 대비 실제 출전</h2><div class="row sqp-tools"><div class="seg">${segB}</div></div></div>
   <p class="sqs-why tipme">약속한 위상만큼 실제로 뛰고 있는지 보는 화면입니다. 약속보다 덜 뛰는 선수는 ⋯ 버튼으로 위상을 조정하거나 다음 5경기 출전을 늘리세요.</p>
   <div class="sqs-sum">${st(below,'▼ 약속보다 적게 뜀',below?'bad':'','실제 위상이 동의한 위상보다 낮은 선수')}${st(met,'약속대로 뜀','good','실제 위상이 동의한 위상 이상인 선수')}${st(wait,'판단 전','','최근 1군 출전이 적어 아직 실제 위상을 판단하지 않은 선수')}${st(bad,'출전 불만',bad?'warn':'','출전 시간 만족도가 불만 이하인 선수')}${st(talks,'올해 감독 면담','','올해 감독이 출전 문제로 면담한 선수')}</div>
   <div class="sat-tw"><table class="sat-t sqp-t"><thead><tr>${SQP_COLS.map(th).join('')}</tr></thead><tbody>${R.map(row).join('')}</tbody></table></div>
   <div id="sqp-actions" popover role="dialog" aria-label="출전 시간 조정" style="position:fixed;inset:auto;margin:0;max-width:calc(100vw - 16px);max-height:calc(100dvh - 16px);overflow:auto"></div>${UI.sqMsg?.row&&R.some(r=>r.p.id===UI.sqMsg.id)?`<div role="status" class="small ${UI.sqMsg.ok?'good':'warn'}">${esc(UI.sqMsg.msg)}</div>`:''}<p class="small muted keep tipme">동의한 위상만큼 뛰지 못하는 일이 몇 주 이어지면 불만이 쌓입니다. 먼저 감독이 면담하고, 풀리지 않으면 단장에게 면담을 요청합니다. 실제 위상은 최근 1군 출전(타석·이닝·등판)으로, 목표는 감독의 다음 5경기 구상(라인업·로테이션·불펜 순서)으로 정합니다. 줄을 누르면 선수 상황판이 열립니다.</p></section>`; }
/* ---------- player 상황판 ---------- */
function sqbKv(L){ return `<dl class="pfr-kv sqb-kv">${L.filter(Boolean).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`; }
function sqbReasons(p,I){ let L=[]; try{ L=moraleList(p); }catch(e){} const pos=L.filter(x=>x.v>0).map(x=>x.t), neg=L.filter(x=>x.v<0).map(x=>x.t);
  if(I){ if(I.sat.v>=1)pos.unshift(`${I.l} 위상에 맞게 뛰고 있습니다`); if(I.sat.v<=-1)neg.unshift(`약속한 ${I.l} 위상만큼 뛰지 못하고 있습니다`); if(I.fix)pos.push(`계약 때 ${I.l} 위상을 약속받았습니다`); if(sqLv(I.want)>sqLv(I.k)+1&&!I.fix)neg.push(`실력보다 낮은 위상(${I.l})이라고 생각합니다`); }
  if(sqPubOn(p))neg.unshift('공개적으로 불만을 드러냈습니다');
  const li=(A,c)=>A.length?`<ul class="pfr-pc ${c}">${[...new Set(A)].slice(0,5).map(t=>`<li><i aria-hidden="true">${c==='pro'?'+':'−'}</i><span>${esc(t)}</span></li>`).join('')}</ul>`:'<p class="small muted keep">눈에 띄는 것이 없습니다.</p>';
  return `<div class="sqb-two"><div><h4>긍정적</h4>${li(pos,'pro')}</div><div><h4>부정적</h4>${li(neg,'con')}</div></div>`; }
function sqbChgItems(p,I){ const it=k=>{ const why=sqChangeWhy(p,k); return why?`<li class="off"><button disabled aria-disabled="true">${SQ_L[k]}</button><span class="small muted">${esc(why)}</span></li>`:`<li><button data-a="sqSet" data-v="${p.id}:${k}">${SQ_L[k]}${sqLv(k)<sqLv(I.k)?' (낮추기)':' (올리기)'}</button></li>`; };
  return ['key','reg','rot','bak','pro'].filter(k=>k!==I.k).map(it).join(''); }
function sqbChgMenu(p,I){ return `<details class="pfc-menu sqb-menu" data-k="sqChg"${UI.open&&UI.open.sqChg?' open':''}><summary>변경</summary><ul>${sqbChgItems(p,I)}</ul></details>`; }
function sqbSugItems(p){ const it=(k,l)=>{ const why=sqSuggestWhy(p,k); return why?`<li class="off"><button disabled aria-disabled="true">${l}</button><span class="small muted">${esc(why)}</span></li>`:`<li><button data-a="sqSug" data-v="${p.id}:${k}">${l}</button></li>`; };
  return it('up','다음 5경기 출전 늘리기')+it('down','다음 5경기 쉬어 가기'); }
function sqbSugMenu(p){ return `<details class="pfc-menu sqb-menu" data-k="sqSugM"${UI.open&&UI.open.sqSugM?' open':''}><summary>출전 계획 목표 제안</summary><ul>${sqbSugItems(p)}</ul></details>`; }
function sqbPlan(p,I){ const tab=UI.sqPlan==='long'?'long':'short', m=G.mgr[p.team]; const M=p.sqMt0;
  const mt=M?`${dmd(M.d)} · ${M.r==='ok'?'역할을 받아들임':M.r==='chg'?'감독이 출전을 늘리기로 함':'불만이 남음'}`:'없음';
  const ends=p.foreign?ctSeason():p.faC?ctLastSeason(p):ctSeason(); const nx=sqAutoK(p);
  const body=tab==='short'?sqbKv([['출전 기대 · 최근',`${I.exp}% · ${I.share==null?'-':I.share+'%'}`],['출전 시간 만족도',`<span class="${I.sat.c}">${esc(I.sat.l)}</span>`],['감독 면담',esc(mt)],p.promise&&p.promise.until>=G.day?['단장 약속',`출전 늘리기 · ${dmd(p.promise.until)}까지`]:null,sqMgOn(p)?['감독 구상',`${p.sqMg.k==='up'?'출전 늘리기':'쉬어 가기'} · ${dmd(p.sqMg.until)}까지`]:null,m?['감독 선수 관리',`${esc(m.name)} · ${sqMML(sqMM(m))}`]:null])
    :sqbKv([['계약 만료',`${ends}시즌`],['지금 순위로 본 위상',nx?SQ_L[nx]:'-'],['미래 위상',I.fl?esc(I.fl):'지금 위상 유지 예상'],['다음 시즌',`개막 첫 주에 위상 재산정${I.fix?` · 계약 약속(${SQ_L[p.sqFix.k]})은 ${p.sqFix.until}시즌까지`:''}`]]);
  return `<div class="seg sqb-pt"><button data-a="sqPlan" data-v="short" class="${tab==='short'?'on':''}">단기 계획</button><button data-a="sqPlan" data-v="long" class="${tab==='long'?'on':''}">장기 계획</button></div>${body}`; }
function sqbGmView(p){ let v=0; try{ v=relVal('me','pl:'+p.id); }catch(e){} const pr=(p.grv&&p.grv.prom)||0;
  if(sqPubOn(p)||pr>=4)return '"구단이 한 말을 믿기 어렵습니다."'; if(p.sqA&&p.sqA.src==='gm'&&p.sqA.prev&&sqLv(p.sqA.k)>sqLv(p.sqA.prev))return '"단장님이 저를 인정해 주신다고 느낍니다."';
  if(p.sqA&&p.sqA.src==='gm'&&p.sqA.prev&&sqLv(p.sqA.k)<sqLv(p.sqA.prev))return '"위상을 낮춘 건 아직 서운합니다."'; if(v>=25)return '"믿고 따를 수 있는 단장입니다."'; if(v<=-25)return '"단장님과는 생각이 많이 다릅니다."'; return '"특별히 가깝지도 멀지도 않습니다."'; }
function sqbPower(p){ const tid=p.team; let tier=3; try{ tier=pfHier(tid).get(p.id)??3; }catch(e){} const L=pfSquad(tid);
  let lead=[]; try{ lead=teamLeaders(tid); }catch(e){} const shaky=lead.filter(q=>sqGrade(q)>=2).length, pub=L.filter(sqPubOn).length, stable=!shaky&&!pub;
  const grp=sqGroupOf(p); const why=q=>q.school&&q.school===p.school?'같은 학교':q.foreign&&p.foreign&&q.nat===p.nat?'같은 나라':p.draft&&q.draft&&p.draft.y===q.draft.y&&p.draft.tid===q.draft.tid?'입단 동기':'오래 함께한 동료';
  return `${sqbKv([['계층',esc(PF_HIER_L[tier])],['선수단 구도',`<span class="${stable?'good':'warn'}">${stable?'안정적':'불안정'}</span>${stable?'':` <span class="small muted">${shaky?`불만인 리더 ${shaky}명`:''}${shaky&&pub?' · ':''}${pub?`공개 불만 ${pub}명`:''}</span>`}`]])}
   <h4>선수 그룹</h4>${grp.length?`<ul class="ps-l sqb-grp">${grp.map(q=>`<li><button class="lnk" data-a="player" data-v="${q.id}">${esc(q.name)}</button> <span class="small muted">${esc(why(q))} · ${esc(posLabel(q))}</span></li>`).join('')}</ul>`:'<p class="small muted keep">가깝게 어울리는 동료 무리가 없습니다.</p>'}`; }
function sitTab(p,extra=()=>''){ if(!p||p.team!==G.user||G.unemp)return extra(); const I=sqInfo(p), m=p.mor??60;
  if(!I)return `<div class="sqb panel-flow"><section class="card"><p class="small muted keep">${sqOn()?'1군·2군 정식 선수만 위상이 있습니다.':'시즌을 시작하면 위상과 출전 계획이 정해집니다.'}</p></section>${extra()}</div>`;
  const G1=sqpGames(p), T=I.tgt;
  const sat=`<section class="card sqb-sat"><div class="row between"><h3>만족도</h3><span class="row" style="gap:6px"><span class="pill ${moodClass(m)}">사기 ${moodLabel(m)}</span><span class="pill ${I.gc} sq-grade">${esc(I.gl)}</span></span></div>${sqbReasons(p,I)}</section>`;
  const plan=`<section class="card sqb-plan"><h3>출전 시간 계획</h3>
   ${sqbKv([['실제 위상',`<span class="${sqpCls(I.act)}">${I.al?esc(I.al):'판단 전'}</span> <span class="small muted">${esc(G1.t)}${G1.sub?' · '+esc(G1.sub):''} · ${esc(sqpForm(p))}</span>`]])}
   <div class="sqb-ag"><div><span class="pfr-k">동의한 위상</span><b>${esc(I.l)}</b>${I.fix?' <span class="pill">계약 약속</span>':''}<span class="small muted"> 출전 기대 ${I.exp}%</span></div>${sqbChgMenu(p,I)}</div>
   <p class="small sqb-op">${esc(sqOpinion(p))}</p>
   ${sqbKv([['목표(다음 5경기)',T?`<b class="${sqpCls(T.k)}">${esc(T.l)}</b> <span class="small muted">${esc(T.why)}</span>`:'-'],['미래 위상',I.fl?`<b class="good">${esc(I.fl)}</b> ${hiI('잠재력이 자라면 맡을 위상(스카우트 추정)')}`:'<span class="muted">-</span>']])}
   ${sqbPlan(p,I)}
   <h4>선수 목표</h4>${(L=>L.length?`<ul class="ps-l">${L.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'<p class="small muted keep">-</p>')(sqGoals(p))}
   <div class="row sqb-act">${sqbSugMenu(p)}</div>${UI.sqMsg&&UI.sqMsg.id===p.id?`<div class="note ${UI.sqMsg.ok?'good':''}">${esc(UI.sqMsg.msg)}</div>`:''}</section>`;
  const rel=`<section class="card sqb-rel"><h3>관계</h3>${sqbKv([['단장과의 관계',esc(friendshipLabel(p))],['단장에 대한 생각',esc(sqbGmView(p))]])}${(()=>{ try{ return relLikesBox('pl:'+p.id)||'<p class="small muted keep">좋아하는 인물이 아직 없습니다.</p>'; }catch(e){ return ''; } })()}</section>`;
  const pow=`<section class="card sqb-pow"><h3>선수단 세력 구도</h3>${sqbPower(p)}</section>`;
  return `<div class="sqb panel-flow">${sat}${plan}${rel}${pow}${extra()}</div>`; }
Object.assign(A,{
  sqSort(v){ const S=UI.ptSort||{k:'ag',d:-1}; UI.ptSort=S.k===v?{k:v,d:-S.d}:{k:v,d:v==='nm'?1:-1}; render(); },
  ptSeg(v){ UI.ptSeg=v; render(); },
  sqPlan(v){ UI.sqPlan=v; renderSheet(); },
  sqRowMenu(v){
    const p=G.players[+v], I=p&&sqInfo(p), menu=document.getElementById('sqp-actions'), btn=menu&&document.querySelector('[data-a="sqRowMenu"][data-v="'+Number(v)+'"]');
    if(!I||!btn)return;
    if(menu.matches(':popover-open'))menu.hidePopover();
    menu.innerHTML='<strong>'+esc(p.name)+'</strong><div>동의한 위상 변경</div><ul>'+sqbChgItems(p,I)+'</ul><div>다음 5경기</div><ul>'+sqbSugItems(p)+'</ul>';
    menu.showPopover({source:btn});
    const r=btn.getBoundingClientRect(), w=menu.offsetWidth, h=menu.offsetHeight;
    menu.style.left=Math.max(8,Math.min(r.right-w,innerWidth-w-8))+'px';
    menu.style.top=Math.max(8,Math.min(r.bottom,innerHeight-h-8))+'px';
    menu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
  },
  sqSet(v){ const [id,k]=String(v).split(':'), p=G.players[+id]; if(!p)return; const row=!!document.getElementById('sqp-actions')?.matches(':popover-open'); const r=sqChange(p,k); UI.sqMsg={id:p.id,ok:r.ok,msg:r.msg,row}; if(UI.open)UI.open.sqChg=false; if(r.ok)save(); if(row)render(); else renderSheet(); },
  sqSug(v){ const [id,k]=String(v).split(':'), p=G.players[+id]; if(!p)return; const row=!!document.getElementById('sqp-actions')?.matches(':popover-open'); const r=sqSuggest(p,k); UI.sqMsg={id:p.id,ok:!!r.yes,msg:r.msg,row}; if(UI.open)UI.open.sqSugM=false; if(r.ok)save(); if(row)render(); else renderSheet(); } });
