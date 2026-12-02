/* OOTP 12-02 roster symbols (engine rosterSyms, 04e_roster_syms): tiny glyph chips after a player's name, detail in the chip's tooltip.
   skip: keys the host row already shows as a longer pill (injury, foreign, trade block...). Legend lists only the symbols on screen. */
function rsymHtml(p,skip){ let S=[]; try{ S=rosterSyms(p); }catch(e){ S=[]; } if(skip)S=S.filter(x=>!skip.includes(x.k)); if(!S.length)return '';
  return `<span class="rsyms">${S.map(x=>`<span class="pill rsym ${x.c} rs-${x.k}" data-tip="${esc(x.tip)}" aria-label="${esc(x.tip)}">${esc(x.g)}</span>`).join('')}</span>`; }
function rsymLegend(players,skip){ const on=new Set(); for(const p of players||[]){ let S=[]; try{ S=rosterSyms(p); }catch(e){ S=[]; } for(const x of S)if(!(skip&&skip.includes(x.k)))on.add(x.k); }
  const ks=RSYM_ORDER.filter(k=>on.has(k)); if(!ks.length)return '';
  const all=RSYM_ORDER.filter(k=>!(skip&&skip.includes(k))).map(k=>`${RSYM[k][0]} ${RSYM[k][2]}`).join(' · ');
  return `<div class="rsym-leg"><span class="rsym-lt">기호</span>${ks.map(k=>`<span class="rsym-li"><span class="pill rsym ${RSYM[k][1]} rs-${k}">${esc(RSYM[k][0])}</span>${esc(RSYM[k][2])}</span>`).join('')}${hiI('이름 옆 기호: '+all+'. 기호에 손을 올리면(휴대폰은 누르면) 자세한 내용이 보입니다. 연장 협상은 계약 마지막 해 우리 선수, FA 연차 근접은 올해 1군 등록일수를 채워야 FA가 되는 선수입니다.')}</div>`; }
