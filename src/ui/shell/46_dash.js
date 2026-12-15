/* ---------- 홈 상태 타일: FM 대시보드처럼 구단 상태를 한눈에 ----------
   순위·다음 일정·팀 분위기·부상자·구단주 신뢰·예산·여론을 숫자 하나와 짧은 설명으로 보여 주고, 누르면 해당 화면으로 간다 */
function dashTiles(){ if(G.unemp||G.gameOver)return ''; const T=[]; const t=team(G.user); const per=period();
  const tile=(lab,val,sub,go,cls,meter,urg)=>`<button class="dtl ${cls||''}${urg?' urg':''}"${urg?` data-urg="${urg}"`:''} data-a="go" data-v="${go}"><span class="dtl-l">${lab}</span><b class="dtl-v num">${val}</b>${meter!=null?`<span class="dtl-m"><i style="width:${clamp(meter,0,100)}%"></i></span>`:''}<span class="dtl-s">${sub}</span></button>`;
  { const {order,live}=standOrder(); const i=order.findIndex(o=>o.tid===G.user); const o=order[i];
    if(o&&!preSeasonY()&&(live||G.startY!==G.year||(G.history.length&&G.history[G.history.length-1].y>=G.year))){ const RI=live?uiRace(G.user,order,true):null; /* two-league plan stage 1: league place, league leader, the league's line */ if(RI)T.push(tile(esc(RI.lgN)+' 순위',RI.dv?esc(RI.divN.replace(/\s*지구$/,''))+' '+RI.divRank+'위':RI.rank+'위',`${o.w}승 ${o.l}패${o.t?` ${o.t}무`:''}${RI.idx===1?' · 선두':` · 1위와 ${RI.gbTop.toFixed(1)}`}${!RI.in&&RI.gbCut!=null?` · 진출권과 ${RI.gbCut.toFixed(1)}`:''}`,'league:stand',RI.in?'good':RI.r10>=8?'bad':'')); else { const gb=i>0?gbOf(order[0],o):0, g5=order[4]?gbOf(order[4],o):0; T.push(tile(live?'순위':'지난 시즌',`${i+1}위`,`${o.w}승 ${o.l}패${o.t?` ${o.t}무`:''}${live?(i===0?(tieOf(o,order[1])?' · 동률 선두':' · 선두'):` · 1위와 ${gb.toFixed(1)}`)+(i>=5?` · 5위와 ${g5.toFixed(1)}`:''):''}`,'league:stand',i<5?'good':i>=8?'bad':'')); } }
    else { const pr=projNow().findIndex(x=>x.tid===G.user); T.push(tile('전력 예상',pr>=0?`예상 ${pr+1}위`:'-','현재 전력 기준','league:stand')); } }
  { let nx=null; try{ const L=nextGames(1); if(L&&L[0])nx=L[0]; }catch(e){}
    if(nx&&(per==='season'||per==='post'||per==='pre')){ const op=nx.op, home=nx.home; if(!wide())T.push(tile("다음 경기",`${home?"vs":"@"} ${esc(tnick(op))}`,`${dsh(nx.d)} ${WD[dobj(nx.d).w]} · ${home?'홈':'원정'}`,'cal')); }
    else { let ev=null; try{ ev=calUpcomingList(1)[0]||null; }catch(e){} T.push(tile('다음 일정',ev?dsh(ev.d):'-',ev?esc(ev.t):'예정된 일정 없음','cal')); } }
  { const ps=playersOf(G.user).filter(p=>p.e1||!entryOn()); const mor=ps.length?sum(ps.map(p=>p.mor??60))/ps.length:60; const fat=ps.length?sum(ps.map(p=>p.fat||0))/ps.length:0;
    T.push(tile('팀 분위기',Math.round(mor),`${mor>=65?'좋음':mor>=50?'보통':mor>=38?'가라앉음':'나쁨'} · 평균 피로 ${Math.round(fat)}`,'roster',mor>=65?'good':mor<45?'bad':'',mor,mor<42?'분위기 나쁨':'')); }
  { const inj=playersOf(G.user).filter(p=>p.injOut>0).sort((a,b)=>ovr(b)-ovr(a)); { const core=new Set(coreIds()); const ci=inj.filter(p=>core.has(p.id)&&p.injOut>=14); T.push(tile('부상자',`${inj.length}명`,inj.length?`${esc(inj[0].name)}${inj[0].injK?` · ${esc(INJ[inj[0].injK].part)}`:''} ${inj[0].injOut}일${inj.length>1?` 외 ${inj.length-1}명`:''}`:'전원 정상','staff:med',inj.length>=4||ci.length?'bad':inj.length?'warn':'good',null,ci.length?`주전 ${ci.length}명 장기 이탈`:'')); } }
  T.push(tile('구단주 신뢰',Math.round(t.trust),(t.trust>=60?'안정':t.trust>=35?'보통':t.trust>=20?'불안':'위험')+(trustWhy()?' · '+trustWhy():''),'club:owner',t.trust>=60?'good':t.trust<30?'bad':'',t.trust,t.trust<35?'신뢰 위험':''));
  { let b=null; try{ b=budget(); }catch(e){} if(b)T.push(tile('예산 여유',(b.roomGoal<0?'-':'')+money(Math.abs(Math.round(b.roomGoal))),`${b.roomGoal>=0?'구단주 목표 안':'구단주 목표 초과'} · 연봉 상한까지 ${money(Math.max(0,capOf(sponSeason())-capPay(G.user)))} · 현금 ${money(team(G.user).cash)}`,'club:fin',b.roomGoal<0?'bad':'',null,b.roomGoal<0?'예산 초과':'')); }
  if(G.pr)T.push(tile('팬 여론',Math.round(G.pr.fan),`언론 논조 ${Math.round(G.pr.press)}${prSpark()}`,'club:media',G.pr.fan>=60?'good':G.pr.fan<40?'bad':'',G.pr.fan,G.pr.fan<30?'여론 악화':''));
  { const v=clubPrestige(G.user); const L=G.teams.map(x=>clubPrestige(x.id)).sort((a,b)=>b-a); T.push(tile('구단 명성',`<span class="stars-t">${starTxt(prestigeStars(v))}</span>`,`${v}점 · 리그 ${L.indexOf(v)+1}위`,'club:owner','',v)); }
  /* 드래프트 시즌(3월 ~ 그해 신인 드래프트 전): 남은 날과 우리 1라운드 순위 */
  { const c=G.cal; if(c&&c.draft&&G.day>=KD(3,1)&&G.day<c.draft&&!(G.draft&&G.draft.y===G.year)){ const n=draftNo(G.user); if(n)T.push(tile('신인 드래프트',`D-${c.draft-G.day}`,`${dsh(c.draft)} · 첫 지명 ${draftFirstTxt(n)}`,'transfer:draft','dtl-dr')); } }
  /* 급한 항목은 앞으로, 두 칸 크기로 */ const U=T.filter(x=>/ urg"/.test(x)), N=T.filter(x=>!/ urg"/.test(x));
  return `<div class="dtiles">${U.join('')}${N.join('')}</div>`; }
/* 핵심 선수: 능력 상위 13명(부상자도 포함해서 본다) */
function coreIds(){ return playersOf(G.user).filter(p=>!p.ys).sort((a,b)=>ovr(b)-ovr(a)).slice(0,13).map(p=>p.id); }

/* 홈 순위 띠: 10개 구단 순위를 한 줄(좁으면 두 줄)로. 점선 앞 5개 팀이 가을야구 */
function stBand(){ const {order:order0,live}=standOrder(); if(!live||!order0||!order0.length)return '';
  const RI=uiRace(G.user,order0,true); /* two-league plan stage 1 (shown on the home screen while a live game is open): the user's league only, its own places and line */
  if(RI){ const L=order0.filter(o=>lg2Of(o.tid)===RI.lg), top=L[0], gap=RI.cutTid!=null&&RI.gbCut!=null?(RI.in?`${esc(tshort(RI.cutTid))}에 ${RI.gbCut.toFixed(1)}경기 앞`:`진출권 ${esc(tshort(RI.cutTid))}와(과) ${RI.gbCut.toFixed(1)}경기`):'';
    const cells=L.map((o,i)=>`<button class="stb-c${o.tid===G.user?' me':''}${!RI.dv&&i===RI.cut-1?' cut':''}" data-a="lteamGo" data-v="${o.tid}"><span class="stb-r">${i+1}</span>${badge(o.tid,20)}<b>${esc(tnick(o.tid))}</b><span class="stb-wl num">${o.w}-${o.l}${o.t?`-${o.t}`:''}</span><span class="stb-gb num">${i?gbStr(gbOf(top,o)):'선두'}</span></button>`).join('');
    return `<section class="card stb"><div class="stb-h"><h2 class="sec">${esc(RI.lgN)} 순위</h2><span class="small muted">우리 ${esc(RI.label)}${gap?' · '+gap:''}</span><button class="btn small" data-a="go" data-v="league:stand">순위표</button></div><div class="stb-g">${cells}</div></section>`; }
  const order=order0, top=order[0]; const me=order.findIndex(o=>o.tid===G.user);
  const c5=order[4]; const my=order[me]; const gap=me>=5&&c5?`5위와 ${gbOf(c5,my).toFixed(1)}경기`:me>=0&&order[5]?`6위와 ${(-gbOf(order[5],my)).toFixed(1)}경기 앞`:'';
  const cells=order.map((o,i)=>`<button class="stb-c${o.tid===G.user?' me':''}${i===4?' cut':''}" data-a="lteamGo" data-v="${o.tid}"><span class="stb-r">${i+1}</span>${badge(o.tid,20)}<b>${esc(tnick(o.tid))}</b><span class="stb-wl num">${o.w}-${o.l}${o.t?`-${o.t}`:''}</span><span class="stb-gb num">${i?gbStr(gbOf(top,o)):'선두'}</span></button>`).join('');
  return `<section class="card stb"><div class="stb-h"><h2 class="sec">현재 순위</h2><span class="small muted">${me>=0?`우리 ${me+1}위${gap?' · '+gap:''}`:''}</span><button class="btn small" data-a="go" data-v="league:stand">순위표</button></div><div class="stb-g">${cells}</div></section>`; }

/* 팬 여론 추이(월말 기록 + 지금): 홈 타일 안의 작은 선 */
function prSpark(){ const H=((G.pr&&G.pr.hist)||[]).slice(-7).map(x=>x.fan).concat([Math.round(G.pr.fan)]); if(H.length<3)return '';
  const w=64,h=16, mn=Math.min(...H)-2, mx=Math.max(...H)+2; const pt=H.map((v,i)=>`${(i/(H.length-1)*w).toFixed(1)},${(h-(v-mn)/(mx-mn)*h).toFixed(1)}`).join(' '); const up=H[H.length-1]-H[0];
  return ` <svg class="prsp" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-label="팬 여론 추이"><polyline points="${pt}" fill="none" stroke="${up>=0?'#3fd07f':'#ff6b6b'}" stroke-width="1.6"/></svg>`; }
