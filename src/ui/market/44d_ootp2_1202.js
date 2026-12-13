/* ---------- OOTP2 12-02 screens: 휴식 규칙 (선수단 > 전력 구성, 세 번째 보기), 매물 조건 (트레이드 매물), 작전 프리셋 (감독 > 지시·요청) ----------
   Inline panels only (no popups). Engine: 47b_rest_rules, 21b_block_want, 47c_tac_preset. */
/* rest rules: one compact row per lineup slot = 자리 · 오늘 주전(체력) · 백업 칩/선택 · 규칙 선택 · 다음 경기 표시 */
const RR_OPTS=[['','감독에게 맡김'],...RR_FAT.map(v=>['fat:'+v,`체력 ${v}%↓ 휴식`]),...RR_N.map(v=>['n:'+v,`${v}연속 출장 뒤 휴식`]),['never','휴식 없음']];
function rrPanel(tid){ if(tid!==G.user||G.unemp)return '';
  let d=null; try{ d=gpShowDepth(tid); }catch(e){ return ''; } /* cafe 12-12: the same starters as 포지션 배치도 and the game (agreed game-plan lineup when there is one) */ const bench=d.bench.filter(p=>!p.isP);
  const sel=(cls,act,pos,cur,opts,lab)=>`<select class="${cls}" data-list-action="${act}" data-pos="${pos}" aria-label="${esc(lab)}"${UI.advRun?' disabled':''}>${opts.map(([v,l])=>`<option value="${esc(String(v))}"${String(cur)===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const rows=ORDER.filter(pos=>d.ln[pos]).map(pos=>{ const p=d.ln[pos], r=rrOf(pos)||{}, cur=r.k?(r.k==='never'?'never':r.k+':'+r.v):'';
    const bq=r.b!=null?G.players[r.b]:null; const bOpts=[['','백업: 감독 선택'],...bench.filter(q=>q.id!==p.id&&(pos!=='C'||q.pos==='C')).map(q=>[q.id,`${q.name} · ${POSS[q.pos]||q.pos}`])];
    if(bq&&!bOpts.some(o=>o[0]===bq.id))bOpts.push([bq.id,`${bq.name} · ${bq.id===p.id?'지금 주전 · 다시 고르세요':bq.team!==G.user?'이적':!healthy(bq)?'부상':!bq.e1&&entryOn()?'2군':'벤치 아님'}`]);
    const st=rrSta(p), t=rrToday(pos,p), stc=st<50?'bad':st<65?'warn':'good';
    const flag=t==='rest'?'<span class="rr-f rest" data-tip="규칙대로면 다음 경기는 백업이 나갑니다">휴식</span>':t==='keep'?'<span class="rr-f keep" data-tip="체력이 바닥나지 않으면 계속 나갑니다">고정</span>':t==='ok'?`<span class="rr-f ok" data-tip="${r.k==='n'?'연속 선발 '+rrStreak(p,G.day)+'경기째':'체력 기준 위'}">출전</span>`:'';
    return `<div class="rr-r"><span class="rr-pos">${esc(POSS[pos]||pos)}</span><button class="rr-p lnk" data-a="player" data-v="${p.id}"><b>${esc(p.name)}</b><i class="${stc}" title="체력 ${st}%">${st}%</i></button>${sel('rr-b','rrBack',pos,bq?bq.id:'',bOpts,POSS[pos]+' 백업')}${sel('rr-k','rrRule',pos,cur,RR_OPTS,POSS[pos]+' 휴식 규칙')}${flag}</div>`; }).join('');
  const m=G.mgr[tid], ch=Math.round(rrOverCh(m)*100);
  return `<div class="rr"><div class="rr-h"><b>주전 휴식 규칙</b>${hiI(`자리마다 백업과 휴식 규칙을 정합니다. 주전이 쉬는 날은 정한 백업이 나갑니다(1군 벤치에 있고 건강할 때). 감독이 지시를 따르지만 고집에 따라 가끔(지금 감독 약 ${ch}%) 자기 판단대로 합니다. 정규시즌 경기만 적용됩니다.`)}${rrAll()?`<button class="btn small" data-a="rrClear">모두 감독에게</button>`:''}</div>${rows||emptyState('1군 라인업이 없습니다.')}${restLogView()}</div>`; }
/* 12-04: the manager's recent rest days for the user club (47b restLog), information only */
function restLogView(){ rrSync(); const L=(G.restLog||[]).slice(0,4).map(x=>{ const p=G.players[x.p], b=x.b!=null?G.players[x.b]:null, dh=x.dh!=null?G.players[x.dh]:null; if(!p)return ''; return `<li>${esc(dmd(x.d))} ${esc(p.name)}(${esc(POSS[x.pos]||x.pos)}, 체력 ${x.st}%) 휴식 → ${dh?`${esc(dh.name)} ${esc(POSS[x.pos]||x.pos)}로 이동, ${b?esc(b.name):'-'} 지명`:b?esc(b.name):'-'}</li>`; }).join(''); return L?`<div class="small muted rr-log"><b>감독의 최근 휴식</b><ul>${L}</ul></div>`:''; }
/* lineup card toggle gains a third view for the user club */
function rrToggleBtn(){ const tid=UI.rosterTeam??G.user; if(tid!==G.user||G.unemp)return ''; const on=UI.lufView==='rest'; return `<button type="button" data-a="lufRest" class="${on?'on':''}" aria-pressed="${on}">휴식 규칙</button>`; }
/* trade block: return kind + position need per listed player */
function blkWantCtl(p){ const W=blkWantOf(p), dis=UI.advRun?' disabled':'';
  const s=(act,cur,opts,lab)=>`<select class="bkw-s" data-list-action="${act}" data-pid="${p.id}" aria-label="${esc(lab)}"${dis}>${opts.map(([v,l])=>`<option value="${esc(v)}"${cur===v?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const noPos=W.k==='pick'||W.k==='cash';
  return `<span class="bkw" title="받고 싶은 대가">${s('blkWantK',W.k,BLK_KIND,'원하는 대가')}${noPos?'':s('blkWantP',W.pos,BLK_POS,'필요한 포지션')}</span>`; }
function blkMatchChip(o){ const m=blkMatch(o); return m==null?'':`<span class="bkw-m ${m?'ok':'no'}" title="${m?'내놓을 때 정한 조건에 맞는 제안':'정한 조건과 다른 제안'}">${m?'✓ 조건 맞음':'조건 다름'}</span>`; }
/* tactics presets: segmented control + effect chips */
function tacPresetCard(){ const m=G.mgr[G.user]; if(G.unemp||!m||m.interim)return ''; const cur=tacPresetCur(), K=tacKnobs(); const pk=UI.tacPk&&TACP.some(x=>x.k===UI.tacPk)?UI.tacPk:cur||'bal'; const P=TACP.find(x=>x.k===pk);
  mgrAttr(m); const sm=m.small??50, style=sm>=62?'스몰볼':sm<=38?'빅볼':'균형 공격';
  const chips=tacChips(P).map((c,i)=>{ const same=[K.pol===P.pol,K.rest===P.rest,K.arm===P.arm,K.sp===P.sp][i]; return `<span class="tacp-c${same?'':' chg'}"${same?'':' title="적용하면 바뀝니다"'}>${esc(c)}</span>`; }).join('');
  return `<section class="card tacp"><div class="row between"><h2 class="sec">작전 프리셋 ${hiI('운영 기조·주전 휴식 보장·투수 관리·선발 인원을 한 번에 지시합니다. 각각은 아래 개별 지시와 같아서 감독이 거절하거나(고집·관계), 기조는 2주에 한 번만 바뀝니다. 도루·번트·작전 성향은 감독 고유 스타일입니다.')}</h2><span class="small muted">${cur?'지금 '+esc(TACP.find(x=>x.k===cur).l):'지금 사용자 지정'}</span></div>
    <div class="seg tacp-seg" role="group" aria-label="작전 프리셋">${TACP.map(x=>`<button type="button" data-a="tacPk" data-v="${x.k}" class="${x.k===pk?'on':''}${x.k===cur?' cur':''}" aria-pressed="${x.k===pk}" title="${esc(x.d)}">${esc(x.l)}</button>`).join('')}</div>
    <div class="tacp-row">${chips}<span class="tacp-c ro" title="감독 고유 성향(지시로 바뀌지 않음)">작전 ${style}</span></div>
    <div class="row tacp-go"><span class="small muted">${esc(P.d)}</span><button class="btn small primary" data-a="tacApply" data-v="${P.k}"${P.k===cur||UI.advRun?' disabled':''}>${P.k===cur?'적용 중':'적용'}</button></div>
    ${UI.tacMsg?`<div class="note small">${UI.tacMsg.map(esc).join('<br>')}</div>`:''}</section>`; }
Object.assign(A,{
  lufRest(){ UI.lufView=UI.lufView==='rest'?'list':'rest'; render(); },
  rrRule(v,el){ if(UI.advRun)return; const pos=el&&el.dataset.pos; const [k,n]=String(v||'').split(':'); const msg=setRestRule(pos,k||'',n); if(msg&&msg!=='휴식 규칙을 저장했습니다.')toast(msg); save(); render(); },
  rrBack(v,el){ if(UI.advRun)return; const pos=el&&el.dataset.pos; const msg=setRestRule(pos,undefined,undefined,v); if(msg&&msg!=='휴식 규칙을 저장했습니다.')toast(msg); save(); render(); },
  rrClear(){ if(UI.advRun)return; delete G.restRules; delete G.rrSt; save(); render(); },
  blkWantK(v,el){ const m=setBlkWant(+el.dataset.pid,v,null); if(m)toast(m); save(); render(); },
  blkWantP(v,el){ const m=setBlkWant(+el.dataset.pid,null,v); if(m)toast(m); save(); render(); },
  tacPk(v){ UI.tacPk=v; UI.tacMsg=null; render(); },
  tacApply(v){ if(UI.advRun){ toast('진행을 먼저 멈춰 주세요.'); return; } const out=applyTacPreset(v); UI.tacMsg=out; note('감독',`작전 프리셋 ${(TACP.find(x=>x.k===v)||{}).l||''}: ${out.join(' ')}`); save(); render(); }
});
