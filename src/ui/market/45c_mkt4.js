/* screens-1213 (owner): the four FA·자유계약 sub-screens (FA 시장 · 무적 선수 · 트라이아웃 · 웨이버·2차) share one frame:
   summary line -> filter line -> one table with the same column order
   [#] [상태] [이름] [나이] [포지션] [현재] [잠재력] [기록] [연봉] [계약/조건] [행동].
   Age and position are their own columns (not under the name). Row actions are secondary buttons; a screen has at most one filled button.
   Phone: the table scrolls sideways inside its panel with #·상태·이름 pinned (no column pager). View only: no state, no RNG. */
const MKT4_H=['#','상태','이름','나이','포지션','현재','잠재력','기록','연봉','계약/조건','행동'];
/* status mark: a shape plus its word in the tooltip/label, so it never relies on colour alone */
function mkt4St(k,t){ const I={ok:'●',on:'◆',warn:'▲',bad:'✕',new:'○'}; return k&&I[k]?`<span class="m4-st m4-${k}" title="${esc(t||'')}" aria-label="${esc(t||'')}" role="img">${I[k]}</span>`:'<span class="m4-st m4-none" aria-hidden="true">·</span>'; }
function mkt4Sum(parts,extra){ return `<div class="m4-sum"><p class="small">${parts.filter(Boolean).join(' · ')}</p>${extra||''}</div>`; }
function mkt4Name(p,tag){ return `<button class="pm-n m4-pn" data-a="player" data-v="${p.id}">${avImg(p)}<b>${esc(p.name)}</b></button>${tag||''}`; }
function mkt4Table(R,o={}){ const H=o.head||MKT4_H, start=o.start||0, cc=o.cc||{}; /* cc: extra cell classes kept for older checks (e.g. free-player) */
  const body=R.map((r,i)=>{ const p=r.p; return `<tr${r.cls?` class="${r.cls}"`:''}${r.tap||''}${r.attrs||''}><td class="m4-n num">${start+i+1}</td><td class="m4-s">${r.st||mkt4St()}</td><td class="m4-nm${cc.nm?' '+cc.nm:''}">${r.tap?rowQuiet(mkt4Name(p)):mkt4Name(p)}${r.tag||''}</td><td class="num">${p.age}</td><td class="m4-pos">${esc(posLabel(p))}</td><td class="m4-cur${cc.cur?' '+cc.cur:''}">${r.cur??'-'}</td><td class="m4-pot${cc.pot?' '+cc.pot:''}">${r.pot??'-'}</td><td class="small m4-rec">${r.rec??'-'}</td><td class="num m4-sal">${r.sal??'-'}</td><td class="small m4-cond${cc.cond?' '+cc.cond:''}">${r.cond??'-'}</td><td class="m4-act${cc.act?' '+cc.act:''}">${r.act||''}</td></tr>`; }).join('');
  return `<div class="m4-w${o.cls?' '+o.cls:''}" data-tw-scroll${o.attrs||''}><table class="mkt4${o.tcls?' '+o.tcls:''}"><thead><tr>${H.map((h,i)=>`<th class="m4-h${i}">${i===1&&h==='상태'?'<span class="m4-sr">상태</span>':h}</th>`).join('')}</tr></thead><tbody>${body||`<tr><td colspan="${H.length}" class="m4-empty">${esc(o.empty||'선수 없음')}</td></tr>`}</tbody></table></div>`; }
/* FA 시장 rows (PC FM layout and phone use the same rows) */
function mkt4FaRows(list,sel){ const F=G.fa; return list.map(p=>{ const rp=scoutReport(p), o=F.offers[p.id], ai=Object.keys(F.ai[p.id]||{}).length, it=F.rz&&F.rz.it&&F.rz.it[p.id]&&F.rz.it[p.id][G.user];
  const st=o?(o.rej?mkt4St('bad','거절됨'):faOutBlocked(G.user,p)?mkt4St('warn','한도 초과'):mkt4St('ok','제시함')):it?mkt4St('new','관심'):mkt4St();
  return {p,cls:sel===p?'sel':'',tap:rowTap('faSel',p.id,`${p.name} 협상실 ${sel===p?'닫기':'열기'}`),tag:glassPill(p),st,cur:rchipG(rp.cur,rp.exact),pot:tfPot(rp,p),rec:tfRec(p),sal:p.faPrevSal!=null?money(p.faPrevSal):money(p.sal),
    cond:`${faGradeChip(p)} ${p.ask.years}년 연 ${money(p.ask.annual)}${p.faFrom!=null?` · 전 ${esc(tshort(p.faFrom))}`:''}${ai?` · 경쟁 ${ai}곳`:''}`,
    act:`<button class="btn small" data-a="faSel" data-v="${p.id}">${sel===p?'닫기':'협상'}</button>`}; }); }
