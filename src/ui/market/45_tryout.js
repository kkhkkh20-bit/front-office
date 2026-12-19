/* ===== 영입·계약 → 트라이아웃: 미지명 신인 육성 계약 · KBO 공개 트라이아웃(94_tryout) =====
   평가는 스카우트 추정(말·색 꼬리표·별)과 확신, 공개 측정치만 보여 준다. 숨은 능력 숫자는 보이지 않는다. 자세한 규칙은 ⓘ에 */
/* 추정을 다른 계약 전 화면처럼 5점 눈금 꼬리표와 잠재력 별로(카페 11-19). 값은 말(지금·성장)을 만든 바로 그 추정(tryEst)이고 실제 능력·잠재력은 읽지 않는다 */
function tryRep(p,e){ const cur=clamp(r5(e.cur),20,80); return {cur,ofp:clamp(Math.max(cur,r5(e.pot)),20,80),sd:e.sd,conf:e.conf,who:'우리 스카우트 추정',exact:false}; }
function tryRows(T){ const F=UI.tryF||'all';
  return T.ids.map(id=>G.players[id]).filter(p=>p&&p.team==null).map(p=>({p,k:tryKindOf(p),e:tryEst(p,G.user)})).filter(x=>F==='all'||(F==='P'?x.p.isP:F==='H'?!x.p.isP:x.k===F)).sort((a,b)=>tryVal(b.e,b.p)-tryVal(a.e,a.p)); }
/* 계약 칸을 한 줄로(구단주 11-19: 칸이 두꺼워 몇 명 안 보임). 버튼은 한 줄 글자, 막힌 이유는 버튼마다 반복하지 않고 줄 아래 한 번만 */
function tryBtn(p,ys){ const why=tryWhy(p,G.user,ys), c=tryCost(p,ys,G.user); return `<button class="btn small" data-a="trySign" data-v="${p.id}:${ys?1:0}:${c.sal}:${c.comp}" ${why?`disabled title="${esc(why)}"`:c.comp>0?`title="${esc(tryCostTxt(c))}"`:''}>${ys?'육성':'정식'} 1년${c.comp>0&&!why?` · 보상금 ${money(c.comp)}`:''}</button>`; } /* screens-1213: row actions are secondary buttons; the salary sits in the 연봉 column */
/* QC 12-18 #1: an unsigned FA from another club also costs a one-time compensation: the 연봉 column shows both amounts, the button names the compensation and the confirm (GUARD.trySign) repeats both */
function tryCostTxt(c){ return c.comp>0?`연봉 ${money(c.sal)} / 일시 보상금 ${money(c.comp)}`:money(c.sal); }
function tryCell(p,k){ if(k==='ovs')return `<span class="small muted">${tryDraftY(p)}년 드래프트로만</span>`; const ys=[true].concat(k==='ud'?[]:[false]); const whys=[...new Set(ys.map(y=>tryWhy(p,G.user,y)).filter(Boolean))];
  return `<div class="try-ct">${ys.map(y=>tryBtn(p,y)).join('')}</div>${whys.length?`<div class="small muted try-why">${whys.map(esc).join(' · ')}</div>`:''}`; }
function tryView(){ const T=tryCur(), y=T?T.y:G.year, d0=tryAnnD(y), d1=tryDayD(y), d2=tryCloseD(y);
  const tip=`KPBA 공개 트라이아웃: ${dmd(d0)} 명단 공개, ${dmd(d1)} 테스트, ${dmd(d2)}까지 계약. 방출 선수·독립리그 선수·드래프트 미지명 신인·해외 복귀 선수가 나옵니다. 미지명 신인은 드래프트 직후부터 육성선수로만 계약할 수 있고, 제안을 거절할 수도 있습니다(한 해에 구단마다 한 번). 출신 고교와 가까운 구단의 제안은 더 잘 받아들입니다. 해외 복귀 선수는 2년 유예 중이라 테스트만 보고, 유예가 끝나는 해 신인 드래프트로 나옵니다. 육성선수는 ${YS_MAX}명까지, 정식 선수는 ${ROSTER_MAX}명까지이고 연봉은 최저연봉(방출 선수는 무적 시장 요구액)입니다. 평가는 우리 스카우트 추정이라 틀릴 수 있고, 테스트 날 단장이 직접 가면(달력 단장 일정) 더 정확해집니다. 다른 구단도 같은 규칙으로 데려갑니다.`;
  const head0=`${T&&T.ann!=null?`테스트 ${dmd(T.day)}${T.ran?' · 끝남':''} · ${limChip(limDl(T.close,{l:'계약 마감'}))}`:T?`미지명 신인 육성 계약 중 · 공개 트라이아웃 명단은 ${dmd(d0)}`:`다음 공개 트라이아웃: ${dmd(d0)} 명단 공개 · ${dmd(d1)} 테스트`} · 육성 ${G.unemp?'-':ysN(G.user)}/${YS_MAX}`; /* cafe 12-13 마스터쉐프: the 정식 count was printed twice (rosterSumLine says 다음 개막 n/68) */
  const head=mkt4Sum([head0],rosterSumLine()); /* screens-1213: one summary line; the rules tip sits by the panel title */
  const last=(G.tryLog||[]).filter(x=>x.y===(T?T.y:G.year)||x.y===(T?T.y:G.year)-1).slice(-12).reverse();
  const lastBox=last.length?csec('최근 계약',`<div class="sf-tw"><table class="sf-t tf-t"><thead><tr><th>연도</th><th>선수</th><th>구단</th><th>계약</th></tr></thead><tbody>${last.map(x=>{ const p=G.players[x.id]; return `<tr><td>${x.y}</td><td>${p?tfP(p,`${esc(posLabel(p))} · ${TRY_K[x.k]||''}`):'-'}</td><td>${badge(x.tid,14)} ${esc(tshort(x.tid))}</td><td>${x.ys?'육성':'정식'}</td></tr>`; }).join('')}</tbody></table></div>`):'';
  if(!T||!T.ids.length&&!Object.keys(T.gone||{}).length)return `<div class="try-wrap">${csec(`트라이아웃 ${hiI(tip)}`,head+emptyState('지금은 참가 선수가 없습니다.'))}${lastBox}</div>`;
  /* QC 12-18 #5: participants who retired while the tryout was open stay listed as '은퇴로 계약 불가' (94_tryout tryGone) */
  const gone=Object.entries(T.gone||{}).map(([id,g])=>({id:+id,g})).filter(x=>!G.players[x.id]||G.players[x.id].team==null);
  const goneIn=gone.length?`<div class="sf-tw"><table class="sf-t tf-t"><thead><tr><th>선수</th><th>나이</th><th>포지션</th><th>구분</th><th>상태</th></tr></thead><tbody>${gone.map(({g})=>`<tr><td>${esc(g.n)}</td><td class="num">${g.age}</td><td>${esc(g.pos)}</td><td>${esc(TRY_K[g.k]||'')}</td><td>${esc(g.why||'은퇴')}로 계약 불가 · ${esc(dmd(g.d))}</td></tr>`).join('')}</tbody></table></div>`:'', goneH=`은퇴로 계약 불가 · ${gone.length}명`, goneTbl=gone.length?csec(goneH,goneIn):'';
  /* QC 12-18 #6: once every participant has signed (or left), say so instead of the filters and an empty table */
  if(!T.ids.some(id=>{ const p=G.players[id]; return p&&p.team==null; }))return `<div class="try-wrap">${csec(`트라이아웃 ${hiI(tip)}`,head+emptyState('모든 참가자가 계약했거나 명단에서 제외됐습니다.')+(gone.length?`<h3 class="sec">${goneH}</h3>${goneIn}`:''))}${lastBox}</div>`;
  const R=tryRows(T), F=UI.tryF||'all';
  const chips=`<div class="chips">${[['all','전체'],['P','투수'],['H','야수'],['ud','미지명'],['indie','독립리그'],['vet','방출'],['ovs','해외 복귀']].map(([k,l])=>`<button class="${F===k?'on':''}" data-a="tryF" data-v="${k}">${l}</button>`).join('')}</div>`;
  const rows=R.map(({p,k,e})=>{ const ys=[true].concat(k==='ud'?[]:[false]), whys=k==='ovs'?[]:[...new Set(ys.map(y=>tryWhy(p,G.user,y)).filter(Boolean))], open=k!=='ovs'&&whys.length<ys.length, rp=tryRep(p,e);
    return {p,st:k==='ovs'?mkt4St('new','드래프트로만'):open?mkt4St('ok','계약 가능'):mkt4St('warn',whys.join(' · ')),cur:`<span title="${esc(e.cw)}">${abilSlots(rchipG(rp.cur,false),'','',true)}</span>`,pot:`<span title="${esc(e.pw)}">${potChip(rp,p)}</span>`,rec:esc(T.res[p.id]||'-'),sal:k==='ovs'?'-':(()=>{ const C=ys.map(y=>tryCost(p,y,G.user)), sl=[...new Set(C.map(c=>money(c.sal)))].join(' / '), fc=C[0].comp; return fc>0?`연봉 ${sl} /<br>일시 보상금 ${money(fc)}`:sl; })(),
      cond:`${esc(TRY_K[k]||'')}${k==='indie'&&p.indieT?' · '+esc(p.indieT):p.school?' · '+esc(schNm(p.school)):p.relT!=null?' · 전 '+esc(tshort(p.relT)):''} · 확신 ${esc(e.conf)}${k==='ud'&&!G.unemp&&schUdTilt(p,G.user)?`<div class="try-why">${esc(schUdTilt(p,G.user))}</div>`:''}${p.tryRetY!=null?` · <span class="warn">${esc(dmd(T.close))}까지 계약하지 않으면 은퇴</span>`:''}${whys.length?`<div class="muted try-why">${whys.map(esc).join(' · ')}</div>`:''}`,
      act:k==='ovs'?`<span class="small muted">${tryDraftY(p)}년 드래프트</span>`:`<div class="try-ct">${ys.map(y=>tryBtn(p,y)).join('')}</div>`}; });
  return `<div class="try-wrap">${csec(`트라이아웃 · ${R.length}명 ${hiI(tip)}`,head+chips+mkt4Table(rows,{cls:'try-t',tcls:'tf-t',cc:{cur:'try-est',pot:'try-est'},head:['#','상태','이름','나이','포지션','현재','잠재력','측정','연봉','계약/조건','행동']}))}${goneTbl}${lastBox}</div>`; }
/* cafe 12-02 리아네트: a tryout candidate showed one potential in the tryout list (tryout estimate) and another on his player page (general scout report).
   While he is in this year's open tryout pool, every screen reads the same tryout estimate for current/potential; the rest of the report is unchanged. Pure view (hash noise, no RNG) */
{ const SR0=scoutReport; scoutReport=function(p,...a){ const r=SR0.call(this,p,...a); try{ const T=tryCur() /* QC 12-18 #4: the tryout that is open now (contracts run to 1월 20일), not this calendar year's */; if(!r||!p||p.team!=null||!T||!T.ids||!T.ids.includes(p.id)||r.exact)return r; const e=tryEst(p,G.user), t=tryRep(p,e), o={cur:t.cur,ofp:t.ofp,sd:t.sd,conf:t.conf};
    /* cafe 12-05 (다다고 "트라이아웃으로 주운 독립구단 선수 정보가 바로 안뜹니다"): without a skill-3 pro scout the general report had no tools for an
       independent/released candidate, so his card read '평가 자료가 없습니다' while the tryout list showed an estimate. Fill the card from the same tryout
       estimate (its error width, hash noise per tool; no RNG, no state). */
    if(r.unseen||!(r.tools||[]).length){ const y=T.y, sd=t.sd||6, gap=Math.max(0,t.ofp-t.cur);
      const tools=Object.keys(p.r||{}).map(k=>{ const c=clamp(r5(p.r[k]+hn('tryt'+k+G.user+':'+y,p.id)*sd*.8),20,80); return {k,cur:c,fut:p.age<=26?clamp(c+gap,c,80):c}; });
      const tv={}; tools.forEach(x=>tv[x.k]=x.cur); let arch=r.arch, role=r.role; try{ arch=archetype(tv,p); }catch(_){} try{ role=roleOf(t.ofp,p); }catch(_){}
      Object.assign(o,{tools,arch,role,unseen:false,who:'우리 스카우트 추정(트라이아웃)',notes:[e.cw,e.pw].filter(Boolean).map(x=>'트라이아웃 평가: '+x),risk:t.ofp-t.cur>14&&p.age<=24?'높음':t.ofp-t.cur>8?'보통':'낮음'}); }
    return Object.assign({},r,o); }catch(_){ return r; } }; }
