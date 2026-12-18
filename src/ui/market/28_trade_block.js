/* ---------- 트레이드 매물 ---------- */
/* 트레이드 매물 센터: 받은 제안 → 우리 매물 → 다른 구단 매물. 매물끼리 맞교환 후보를 바로 보여 준다 */
/* 받은 제안 한 줄 요약: 받는/보내는 선수 정보와 거래 뒤 변화 */
function offerSum(o){ const P=id=>G.players[id]; const inP=o.give.map(P).filter(Boolean), outP=o.get.map(P).filter(Boolean); let d=null; try{ d=depth(G.user); }catch(e){}
  const role=p=>!d?'':d.start.some(x=>x.id===p.id)?`${posLabel(p)} 주전`:d.sp.some(x=>x.id===p.id)?'선발 로테이션':d.pen.slice(0,4).some(x=>x.id===p.id)?'필승조':p.e1?'1군 백업':'2군';
  const mil=p=>p.foreign?'':milState(p).k==='svc'?milState(p).l:p.mil&&p.mil.exempt?'면제':p.mil&&p.mil.done?'군필':milFree(p)?'미필':'';
  const row=(p,out)=>{
    const service=mil(p),job=out?role(p):'';
    const afterAge=(service?' · '+esc(service):'')+(job?` · <span class="${/주전|선발|필승조/.test(job)?'warn':''}">${esc(job)}</span>`:'');
    return tradePlayerRow(p,{afterAge});
  };
  const dS=sum(inP.map(p=>p.sal))-sum(outP.map(p=>p.sal)), dN=inP.filter(p=>tradeCntN(p.id)).length-outP.filter(p=>tradeCntN(p.id)).length; /* 결재 문서와 같은 정식 인원 기준(복무·입단 예정 제외, 검수 11-09w) */ const gone=outP.map(p=>role(p)).filter(r=>/주전|선발|필승조/.test(r)); const mf=inP.filter(p=>mil(p)==='미필').length;
  const chip=(t,c)=>`<span class="of-c ${c||''}">${t}</span>`;
  const picks=pkNorm(o.pk), cash=o.cash||0;
  const side=(out,players,rights,amount)=>{
    const assets=[];
    if(rights.length)assets.push('지명권 '+esc(rights.map(pkName).join(', ')));
    if(amount>0)assets.push('현금 '+money(amount));
    const label=players.length?`${out?'보내는':'받는'} 선수 ${players.length}명`:(out?'보냄':'받음');
    const onlyAssets=!players.length&&assets.length>0;
    const symbol=onlyAssets?navIco(rights.length?'file':'coin'):'';
    return `<div class="of-side ${out?'out':'in'}${onlyAssets?' of-assets':''}">
      <div class="of-lab">${label}${assets.length?`<span>${symbol}${assets.join(' · ')}</span>`:players.length?'':'<span>없음</span>'}</div>
      ${players.map(p=>row(p,out)).join('')}</div>`;
  };
  return `<div class="of-sides">${side(false,inP,picks.get,-cash)}${side(true,outP,picks.give,cash)}</div>
    <div class="of-chips">${chip(`연봉 ${dS>=0?'+':''}${money(dS)}/년`,dS>0?'bad':'good')}${chip(`정식 선수 ${dN>=0?'+':''}${dN}명`)}${gone.map(r=>chip(`${r} 빠짐`,'bad')).join('')}${mf?chip(`미필 ${mf}명`):''}</div>`;
}
function blockCenter(view){ const open=tradeOpen(); const OS=(G.offers||[]).filter(o=>!offerChangeWhy(o));
  const mine=domestic(G.user).filter(p=>p.listed); const f=UI.blkF||'all';
  const ai=Object.values(G.players).filter(p=>p.aiListed&&p.team!=null&&p.team!==G.user).filter(p=>f==='all'||(f==='urg'&&p.aiUrg)||(f==='p'&&p.isP)||(f==='b'&&!p.isP)).sort((a,b)=>(b.aiUrg?1:0)-(a.aiUrg?1:0)||ovr(b)-ovr(a));
  const sw={}; if(open)for(const q of ai)for(const m of mine){ try{ const e=evalTrade(q.team,[m.id],[q.id]); if(e.ok&&tradeCtrOk(q.team,{give:[m.id],get:[q.id]})){ (sw[q.id]=sw[q.id]||[]).push(m); } }catch(err){} }
  const pRow=(p,controls,note)=>`<div class="bk-r trade-listing">${tradePlayerRow(p,{note})}${controls}</div>`;
  /* 받은 제안은 양쪽 선수와 지명권, 현금을 나누어 한 번씩 표시한다. */
  const offs=[...OS].sort((a,b)=>(blkMatch(b)===true)-(blkMatch(a)===true)).map(o=>`<div class="of-card"><div class="of-h">${badge(o.from,22)}<b>${esc(tshort(o.from))}${o.blk?' · 매물':''}</b>${blkMatchChip(o)}<i>${dmd(o.exp)}까지${gmHeat(o.from)>=.4?' · 단장이 급합니다':''}</i></div>${offerSum(o)}
    <div class="of-btns">${(why=>why?`<span class="small bad">${esc(why)}</span>`:`<button class="btn primary" data-a="offerYes" data-v="${o.id}">수락</button>`)(offerBlockMsg(o))}${o.blk?`<button class="btn" data-a="offerMore" data-v="${o.id}" ${o.more?'disabled':''}>더 올려 달라</button>${o.prev?`<button class="btn" data-a="offerRevert" data-v="${o.id}" title="상대가 선수를 얹기 전 처음 제안으로 돌아갑니다">이전 조건으로</button>`:''}`:''}<button class="btn" data-a="offerNo" data-v="${o.id}">거절</button></div>${UI.blkMsg&&UI.blkMsg.id===o.id?`<div class="note">${esc(UI.blkMsg.t)}</div>`:''}</div>`).join(''); /* 받은 제안은 많지 않으니 늘 펼쳐서, 받는/보내는 선수를 나눠 보여 준다(사용자 11-06) */
  const mineRows=mine.map(p=>{ const n=OS.filter(o=>o.get.includes(p.id)).length; return pRow(p,`<div class="bk-act">${blkWantCtl(p)}<button class="bk-u${p.urgent?' on':''}" data-a="blkUrg" data-v="${p.id}">${p.urgent?'급매 중':'급매'}</button><button class="tc-i" data-a="blkOff" data-v="${p.id}">내리기</button></div>`,n?`<span class="pill acc">제안 ${n}건</span>`:''); }).join('');
  const aiRowsA=ai.map(p=>{
    const days=G.day-(p.aiLd||G.day), s2=sw[p.id]||[];
    return `<div class="bk-r trade-listing">${tradePlayerRow(p)}
      <div class="bk-act"><span class="small muted">${esc(BLKWHY[p.aiWhy]||'매물')} · ${days}일째</span><button class="btn small" data-a="toTrade" data-v="${p.id}">제안하기</button></div>
      ${s2.length?`<div class="bk-act"><span class="small good">우리 매물 ${esc(s2.map(m=>m.name).join(', '))}와(과) 맞교환 가능</span><button class="btn small" data-a="blkSwap" data-v="${p.id}:${s2[0].id}">${esc(s2[0].name)}과(와) 맞교환</button></div>`:''}</div>`;
  });
  const PGb=pager('blk'+f,aiRowsA,fmOn()?16:8);
  const secOff=`<section class="card bk-sec">${fmOn()&&view!=='off'?`<div class="row between"><h2 class="sec">받은 제안 ${OS.length}건</h2></div>`:''}${offs||emptyState('받은 제안이 없습니다. 선수를 매물로 내놓으면 제안이 들어옵니다.',['매물로 내놓기','itab','blkv:mine'])}</section>`;
  const secMine=`<section class="card bk-sec"><div class="row between"><h2 class="sec">우리 매물 ${mine.length}명<button type="button" class="hi-i" data-tip="급매로 표시하면 제안이 더 자주 오지만, 상대도 우리가 급한 걸 알고 조금 덜 줍니다.">i</button></h2></div>
    ${mineRows||emptyState('내놓은 선수가 없습니다.',['선수단에서 고르기','tab','roster'])}</section>`;
  const secLg=`<section class="card bk-sec"><div class="row between bk-head"><h2 class="sec"><span class="bk-long">다른 구단 </span>매물 ${ai.length}명<button type="button" class="hi-i" data-tip="매물로 나온 선수는 그 구단이 정리하고 싶은 선수라 시세보다 싸게 거래됩니다. 급매는 더 쌉니다. 매물 등록은 최대 6주 동안 유지됩니다.">i</button></h2><div class="chips">${[['all','전체'],['urg','급매'],['p','투수'],['b','야수']].map(([k,l])=>`<button data-a="blkF" data-v="${k}" class="${f===k?'on':''}">${l}</button>`).join('')}</div></div>
    ${PGb.items.join('')||'<p class="small muted">매물 없음</p>'}${PGb.bar}</section>`;
  const top=!open?'<div class="note">트레이드 기간 아님 · 매물 정리는 미리 가능</div>':deadlineBanner(1);
  if(view==='off')return top+secOff; if(view==='mine')return top+secMine; if(view==='lg')return top+secLg;
  if(fmOn())return top+`<div class="fmcols bk-pc">${secLg}<div class="bk-side">${secOff}${secMine}</div></div>`; /* PC: 세 칸을 탭 없이 나란히 */
  const bt=inTabs('blkv',[['off',`받은 제안 ${OS.length}`],['mine',`우리 매물 ${mine.length}`],['lg',`다른 구단 매물 ${ai.length}`]],OS.length?'off':'lg');
  return top+bt.bar+(bt.cur==='off'?secOff:bt.cur==='mine'?secMine:secLg); }
// The FA room already puts these actions at the top. Keep them in the standalone panel.
function negPanel(p,includeFinal=true){ const F=G.fa; if(!F||!F.neg)return ''; const n=F.neg[p.id]; const ag=agNeg(p);
  const log=n?n.log.slice(-8).map(x=>x.w==='구단'?`<div class="chat me"><span>우리 제안</span><b>${x.tm?esc(termsTxt(x.tm,true)):`${x.y}년 연 ${money(x.a)}`}${x.acc?' (역제안 수락)':''}</b></div>`:`<div class="chat ag"><span>${esc(ag.name)}</span><p>${esc(x.t)}</p></div>`).join(''):'';
  return `${includeFinal&&typeof faFinalControls==='function'?faFinalControls(p):''}<section class="card"><div class="row between"><span class="eyebrow">${ag.self?`본인 협상 · ${esc(p.name)}`:`에이전트 협상 · ${esc(ag.name)} (${esc(ag.firm)})`}</span><span class="small muted">${(AG_STYLE[ag.style]||AG_STYLE.rel).l} · 친분 ${relLabel(agRel(ag))}</span></div>
    ${n?(()=>{ const RM=agRoundsMax(p), cool=n.fold!=null&&n.fold>G.day, left=Math.max(0,RM-Math.min(n.rounds||0,RM)), mc=n.mood>=60?'good':n.mood>=35?'warn':'bad'; /* 남은 제안 횟수·분위기를 크게(운영 결정 11-17) */
      return `<div class="ng-kpi"><div class="ng-kp ${cool||n.closed?'bad':left<=1?'warn':''}"><i>남은 제안 횟수</i><b class="num">${n.closed?'결렬':cool?'중단':`${left}회`}</b><em>${cool?`${n.grace===n.fold?'원소속 구단 유예 · ':'협상 접음 · '}${dsh(n.fold)}부터 다시(${CT_COOL_DAYS}일)`:`${RM}회 중 ${Math.min(n.rounds||0,RM)}회 사용`}</em></div><div class="ng-kp ${mc}"><i>협상 분위기</i><b class="num">${n.mood} · ${ngtMoodLab(n.mood)}</b><em>${FA_CLOSE_MOOD} 아래로 내려가면 결렬</em><span class="gauge"><i style="width:${n.mood}%;background:var(--${mc})"></i></span></div></div>`; })():''}
    ${log?`<div class="chats">${log}</div>`:'<p class="small muted">제안 전 · 너무 낮은 조건을 반복하면 협상이 깨집니다.</p>'}
    ${n&&n.counter?`<div class="row"><button class="btn primary" data-a="faAccept" data-v="${p.id}">역제안 수락 (${n.counter.terms?esc(termsTxt(n.counter.terms,true)):`${n.counter.years}년 연 ${money(n.counter.annual)}`})</button></div>`:''}
    ${n&&n.closed?(faReopenOk(p.id)?'<div class="note good">시간이 지나 에이전트가 다시 협상할 뜻을 보입니다. 협상 테이블에서 제안하세요.</div>':`<div class="note bad">에이전트가 우리와의 협상을 끝냈습니다.${G.fa.closed?'':` ${dmd(faReopenDay(p.id))}부터 다시 제안할 수 있습니다(결렬 규칙: 시장 개장 45일 뒤 · 마지막 협상 14일 뒤).`}</div>`):''}</section>`; }

