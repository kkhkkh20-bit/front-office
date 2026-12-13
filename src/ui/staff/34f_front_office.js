/* 12-13 프런트 부서 (95_front_office): 스태프 > 프런트. One department table (head, ability, staff, salary, effect line) and a candidate list
   for the selected seat. Effects show as stage words (frtFxShort); abilities and salaries come from frtLv, frtAb and frtSalOf. Help sits in the panel's i button. */
const FRT_HELP='부서 능력은 팀장 능력에 팀원 보탬을 더한 값입니다. 팀원 능력이 45를 넘으면 넘은 만큼의 1/4이 더해지고, 45 이하면 더해지지 않습니다. 개인 능력은 프런트 적성, 프런트 경력, 그 부서와 맞는 출신으로 정합니다. 효과 단계는 부서 능력에 따라 정해집니다. 40 미만은 효과가 없고, 50 미만은 약간, 60 미만은 조금, 72 미만은 꽤, 그 이상은 크게입니다. 빈 부서는 효과가 없습니다. AI 구단도 같은 기준으로 같은 효과를 받습니다. 전력분석팀과 스카우트팀은 기존 화면에서 관리합니다.';
const FRT_FX_HELP={ops:'연봉 협상에서 선수 요구액이 낮아지고 합의 폭이 넓어집니다. AI 구단의 협상도 같은 기준입니다.',
  dev:'1군보다 퓨처스에서 더 뛴 젊은 선수의 겨울 성장이 빨라지고, 퓨처스 선수의 부상 회복 기간이 짧아집니다.',
  pr:'구단에 나쁜 기사가 나도 팬 여론과 언론 논조가 덜 떨어집니다. 좋은 기사에는 영향이 없습니다.',
  mkt:'홈 관중과 유니폼·상품 판매가 늡니다.',
  intl:'외국인·아시아쿼터 선수가 한국 무대에 더 빨리 적응합니다.'};
/* Effect as a stage word only (owner 12-13: no exact numbers on screen). Stage = engine share frtShareOfLv: <.25 약간, <.5 조금, <.8 꽤, else 크게. */
function frtFxWord(lv){ const s=frtShareOfLv(lv); return s<=0?'':s<.25?'약간':s<.5?'조금':s<.8?'꽤':'크게'; }
function frtFxShort(d,lv){ if(!lv)return '효과 없음'; const w=frtFxWord(lv); if(!w)return '능력이 낮아 효과 없음';
  return {ops:`연봉 협상이 ${w} 유리`,dev:`퓨처스 성장 ${w} 빠름 · 재활 ${w} 짧음`,pr:`나쁜 기사 타격 ${w} 줄임`,mkt:`관중·상품 판매 ${w} 늚`,intl:`외국인 적응 ${w} 빠름`}[d]||''; }
function frtAbCell(v){ return v?`<b class="rc" style="--c:${rcol(v)}">${v}</b>`:'<span class="muted">-</span>'; }
function frtPersonCell(c,r){ return c?`<span class="nolink" title="${esc(c.car)} · ${c.age}세 · 계약 ${c.yrs}년 남음">${esc(c.name)}</span>`:`<span class="muted">${r==='s'?'-':'빈자리'}</span>`; }
function frtDeptTable(){ const X=frtSeats(G.user)||{}, sel=UI.foSel||'', fire=UI.frtFire||'';
  const btn=(a,v,l,on)=>`<button type="button" class="btn small${on?' on':''}" data-a="${a}" data-v="${v}"${on?' aria-pressed="true"':''}>${l}</button>`;
  const rows=FRT_K.map(d=>{ const z=X[d]||{}, h=z.h, s=z.s, lv=frtLv(G.user,d), sal=(h?h.sal:0)+(s?s.sal:0);
    const acts=[btn('foSel',d+':h',h?'팀장 교체':'팀장 뽑기',sel===d+':h'),h?btn('foSel',d+':s',s?'팀원 교체':'팀원 뽑기',sel===d+':s'):'',h?(fire===d+':h'?btn('frtFire',d+':h',`해임 확인 · ${money(frtSev(h))}`):btn('foFireAsk',d+':h','해임')):''].join('');
    return `<tr><td class="fdp-d"><b title="${esc(FRT_D[d].d)}">${esc(FRT_D[d].l)}</b><span class="fdp-fx" title="${esc(FRT_FX_HELP[d])}">${esc(frtFxShort(d,lv))}</span></td><td class="fdp-p">${frtPersonCell(h,'h')}${h?` ${frtAbCell(frtAb(h,d))}<span class="fdp-s">팀원 ${s?`${frtPersonCell(s,'s')} ${frtAbCell(frtAb(s,d))}`:'없음'}</span>`:''}</td><td>${frtAbCell(lv?Math.round(lv):0)}</td><td>${sal?money(sal):'-'}</td><td><span class="fdp-act">${acts}</span></td></tr>`; }).join('');
  const link=(l,v,t)=>`<tr class="fdp-link"><td class="fdp-d"><b>${l}</b><span class="fdp-fx">${t}</span></td><td colspan="3"></td><td><span class="fdp-act"><button type="button" class="btn small" data-a="go" data-v="${v}">열기</button></span></td></tr>`;
  return `<div class="sf-tw"><table class="sf-t fdp-t"><thead><tr><th>부서 · 효과</th><th title="팀장(이 부서 능력)과 팀원(선택)">팀장 · 팀원</th><th title="팀장 능력 + 팀원 보탬">부서 능력</th><th>연봉</th><th></th></tr></thead><tbody>${rows}${link('전력분석팀','staff:anl','분석원이 맡음')}${link('스카우트팀','staff:scouts','스카우트가 맡음')}</tbody></table></div>`; }
function frtCandPanel(){ const [d,r]=String(UI.foSel||'').split(':'); if(!FRT_D[d]||!['h','s'].includes(r))return '';
  const yrs=UI.foYrs||2, cur=frtSeat(G.user,d,r), L=frtCands(G.user,d,r,true).sort((a,b)=>b.ab-a.ab||a.sal-b.sal).slice(0,24);
  const body=L.length?`<div class="sf-tw"><table class="sf-t fdp-t"><thead><tr><th>이름</th><th>나이</th><th>출신</th><th title="${esc(FRT_D[d].l)}에서 낼 능력">능력</th><th>연봉</th><th></th></tr></thead><tbody>${L.map(x=>{ const c=x.c, dd=cur?x.ab-frtAb(cur,d):null;
      return `<tr><td><span class="nolink">${esc(c.name)}</span>${c.ob!=null?' <span class="pill">OB</span>':''}</td><td>${c.age}</td><td class="wrap">${esc(c.car)}${frtExp(c)?` · 프런트 ${frtExp(c)}년`:''}</td><td>${frtAbCell(x.ab)}${dd!=null?` <span class="small ${dd>0?'good':dd<0?'bad':'muted'}">${dd>0?'+':''}${dd}</span>`:''}</td><td>${money(x.sal)}</td><td><button type="button" class="btn small primary" data-a="frtHire" data-v="${esc(c.id)}">${yrs}년 계약</button></td></tr>`; }).join('')}</tbody></table></div>`:'<p class="muted">지금 후보가 없습니다. 매달 초 새 후보가 들어옵니다.</p>';
  const seg=`<span class="seg">${[1,2,3].map(y=>`<button type="button" data-a="foYrs" data-v="${y}" class="${yrs===y?'on':''}">${y}년</button>`).join('')}</span>`;
  return csec(`${esc(FRT_D[d].l)} ${r==='h'?'팀장':'팀원'} 후보 <em>${L.length}명</em> ${hiI('은퇴한 선수(OB)는 우리 프런트에서 일하는 사람과 프런트의 길을 택한 무소속 은퇴 선수가 나옵니다. 매달 초 경력직 후보가 일부 바뀝니다. 해임·계약 만료된 사람도 이 명단에 돌아옵니다.')}`,body,seg); }
function frtView(){ if(G.unemp)return csec('프런트','<p class="muted">구단을 맡고 있지 않습니다.</p>');
  const msg=UI.foMsg?`<div class="note">${esc(UI.foMsg)}</div>`:'';
  if(!frtOn())return `<div class="fdp ws-own">${csec(`프런트 부서 ${hiI(FRT_HELP)}`,`<p>프런트 부서는 첫 시즌 겨울(11월 1일)부터 꾸립니다. 그때부터 운영·육성·홍보·마케팅·국제업무 다섯 부서에 팀장을 둘 수 있습니다.</p><div class="sf-tw"><table class="sf-t fdp-t"><tbody>${FRT_K.map(d=>`<tr><td><b>${esc(FRT_D[d].l)}</b></td><td class="wrap">${esc(FRT_FX_HELP[d])}</td></tr>`).join('')}</tbody></table></div>`)}</div>`;
  const on=autoOn('fvac'), tot=frtSal(G.user), n=FRT_K.filter(d=>frtSeat(G.user,d,'h')).length;
  const extra=`<span class="fdp-bar"><span class="small muted">팀장 ${n}/${FRT_K.length} · 연 ${money(tot)}</span><button type="button" class="btn small${on?' on':''}" data-a="foAuto" aria-pressed="${on}" title="켜면 운영팀이 빈 팀장 자리를 AI 구단과 같은 기준으로 채우고, 능력 48 이상 팀장은 계약이 끝나면 2년 재계약합니다.">빈자리 자동 보강 ${on?'켜짐':'꺼짐'}</button></span>`;
  return `<div class="fdp ws-own">${csec(`프런트 부서 ${hiI(FRT_HELP)}`,msg+frtDeptTable(),extra)}${frtCandPanel()}</div>`; }
Object.assign(A,{
  foSel(v){ UI.foSel=UI.foSel===v?null:v; UI.frtFire=null; UI.foMsg=null; render(); },
  foYrs(v){ UI.foYrs=+v||2; render(); },
  frtHire(v){ const [d,r]=String(UI.foSel||'').split(':'); const m=frtHire(d,r,v,UI.foYrs||2); UI.foMsg=m||'영입했습니다.'; if(!m)UI.foSel=null; toast(UI.foMsg); save(); render(); },
  foFireAsk(v){ UI.frtFire=UI.frtFire===v?null:v; render(); },
  frtFire(v){ const [d,r]=String(v).split(':'); const m=frtFire(d,r); UI.frtFire=null; UI.foMsg=m||`${FRT_D[d].l} ${r==='h'?'팀장':'팀원'} 자리를 비웠습니다.`; save(); render(); },
  foAuto(){ autoSet('fvac',!autoOn('fvac')); UI.foMsg=autoOn('fvac')?'빈 팀장 자리는 다음 달 초부터 운영팀이 채웁니다.':'이제 프런트 부서장은 직접 뽑습니다.'; save(); render(); }
});
