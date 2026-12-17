/* fgn-guide 12-12: one-line foreign signing calendar on top of the foreign screen (both layouts). Dates and rules come from fgnCal (73b_fgn_guide.js).
   Tapping a segment shows what can be done in that stretch; below: slots, remaining total cap, and the count-limited actions (in-season replacements,
   overseas inquiries) with their reset. Display only. */
function fgnCountsTxt(){ const S=fgnSlots(), per=period(), L=[`외국인 ${S.yb}/${S.ybMax}`,`아시아쿼터 ${S.as}/${S.asMax}`,(S.tot>S.cap?`일반 총액 한도 ${usdT(S.tot-S.cap)} 초과`:`일반 총액 여유 ${usdT(S.room)}(${money(S.room)})`)+(S.renewing?' · 재계약 반영':'')];
  if(foreignOpen()){
    const asia=UI.ff?.t==='asia',kind=asia?'아시아':'용병';
    const full=asia?S.as>=S.asMax:S.yb>=S.ybMax; /* 12-17 QC #4: the quota fgnSlots reads (asiaMax, same as foreignCheck) */
    if(!full&&(per!=='season'||fReplLeft(G.user,kind)>0)){
      const limit=asia?asiaCap():Math.min(S.room,fNewCap());
      L.push(`${asia?'아시아쿼터':'일반'} 신규 1명 최대 ${money(limit)}`);
    }
  }
  if(per==='season'&&G.day<=foreignDL())L.push(`남은 교체 일반 ${fReplLeft(G.user,'용병')}/${fReplMax('용병')} · 아시아 ${fReplLeft(G.user,'아시아')}/${fReplMax('아시아')} · 다음 시즌 초기화`);
  if(foreignOpen()){ const q=ovqLimitInfo(); L.push(`남은 해외 문의 ${q.left}/${q.max} · 초기화 ${q.reset}`); }
  return L; }
function fgnCalBar(){ if(G.unemp||!G.cal)return ''; let Ls; try{ Ls=fgnCal(); }catch(e){ return ''; } const N=fgnNow(Ls), cur=Math.max(0,N.i), sel=UI.fgSeg!=null&&Ls[UI.fgSeg]?UI.fgSeg:cur, s=Ls[sel];
  const md=d=>{ const o=dobj(d); return `${o.m}/${o.d}`; };
  const segs=Ls.map((x,i)=>{ const st=i<N.i?'past':i===N.i?'cur':'next'; const mk=i===cur?`<i class="fgc-now" style="left:${N.i<0?0:Math.round(N.frac*100)}%" aria-hidden="true"></i>`:'';
    return `<button type="button" class="fgc-s ${st}${i===sel?' on':''}" data-a="fgSeg" data-v="${i}" aria-pressed="${i===sel}" title="${esc(x.l+' '+dmd(x.d))}"><b>${md(x.d)}</b><span>${esc(x.s)}</span>${mk}</button>`; }).join('');
  const when=sel===N.i?(s.tag||'지금'):sel>N.i?`${dmd(s.d)} · D-${s.d-G.day}`:`${dmd(s.d)} 지남`;
  const line=N.i<0&&sel===0?`${dmd(s.d)}부터 에이전트 제안이 매주 옵니다. 그 전에는 보류 명단과 FA 시장을 먼저 정리하세요.`:sel>N.i?(s.fut||s.now):s.now;
  return `<div class="fgc" role="group" aria-label="외국인 영입 일정 · 오늘 ${esc(dmd(G.day))}"><div class="fgc-bar">${segs}</div>
    <p class="fgc-line"><b class="fgc-when${sel===N.i?' cur':''}">${esc(s.l)} · ${esc(when)}</b> ${esc(line)}</p>
    <p class="fgc-st">${fgnCountsTxt().map(t=>`<span>${esc(t)}</span>`).join('')}</p></div>`; }
Object.assign(A,{ fgSeg(v){ const i=+v; UI.fgSeg=Number.isInteger(i)&&i>=0&&i<5?i:null; render(); } });
