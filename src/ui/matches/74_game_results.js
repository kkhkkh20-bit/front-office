/* ---------- 경기 결과 정리 창 ----------
   스페이스바(다음 일까지)로 며칠을 넘기면 경기가 소식 한 통으로만 지나가서 와닿지 않았다.
   진행이 끝나면 그동안의 우리 경기를 한 장에 정리해 띄운다: 경기마다 점수·결승 장면·승패 투수·우리 팀 수훈 선수,
   그리고 그 기간 성적·순위 변화·잘한/부진한 선수·부상. 경기를 누르면 박스스코어, 확인(스페이스바)으로 닫는다.
   소식함의 경기 정리 소식에서 다시 열 수 있다(최근 경기 기록이 남아 있는 동안). */
/* 한 경기의 핵심: 결승 장면(이긴 팀이 마지막으로 앞서 나간 득점), 승·패·세이브 투수, 우리 팀 수훈 타자·선발 */
function gmKey(g){ const W=g.hs>g.as?'h':g.as>g.hs?'a':null; const all=[...(g.box?.h?.pit||[]),...(g.box?.a?.pit||[])]; const f=d=>all.find(q=>q.d===d);
  const w=f('승'), l=f('패'), s=f('세'); const dec=[w&&`승 ${w.n}`,l&&`패 ${l.n}`,s&&`세 ${s.n}`].filter(Boolean).join(' · ');
  let gw=null; if(W){ let prev=0; for(const e of (g.ev||[])){ if(!e.run)continue; const m=/(\d+):(\d+)\s*$/.exec(e.t); if(!m)continue; const ld=W==='h'?(+m[2])-(+m[1]):(+m[1])-(+m[2]); if(prev<=0&&ld>0)gw=e; prev=ld; } }
  const me=g.home===G.user?'h':g.away===G.user?'a':null; const ms=me?g.box?.[me]:null;
  const bt=[...(ms?.bat||[])].sort((a,b)=>(b.h*2+b.hr*3+b.rbi*1.5)-(a.h*2+a.hr*3+a.rbi*1.5))[0]; const sp=ms?.pit?.[0];
  return {dec,
    gw:gw?`${Math.floor(gw.h/2)+1}회${gw.h%2?'말':'초'} ${gw.t.replace(/\s*·\s*\d+:\d+\s*$/,'')}`:null,
    bat:bt&&bt.h?{id:bt.id,t:`${bt.n} ${bt.ab}타수 ${bt.h}안타${bt.hr?` ${bt.hr}홈런`:''}${bt.rbi?` ${bt.rbi}타점`:''}`}:null,
    sp:sp?{id:sp.id,t:`선발 ${sp.n} ${ipStr(sp.outs)}이닝 ${sp.er}자책${sp.so?` ${sp.so}삼진`:''}`}:null}; }
/* 기간 안의 우리 경기(최근 기록에 남은 것) */
function wkGames(from,to){ const L=[]; G.games.forEach((g,i)=>{ if(g&&g.day>=from&&g.day<=to&&(g.home===G.user||g.away===G.user))L.push({g,i}); }); return L.sort((a,b)=>a.g.day-b.g.day); }
/* 잘한·부진한 선수: 그 기간 우리 경기 박스스코어만 합친다(다시 열어도 뒤 경기가 섞이지 않게, 검수 11-09l) */
function wkPlayerTotals(gs,tid=G.user){ const S={};
  for(const {g} of gs){ if(g.home!==tid&&g.away!==tid)continue; const ms=g.box&&g.box[g.home===tid?'h':'a']; if(!ms)continue; for(const [L,isP] of [[ms.bat,false],[ms.pit,true]])for(const x of L||[]){ const d=S[x.id+(isP?'p':'b')]=S[x.id+(isP?'p':'b')]||{id:x.id,isP}; for(const k of ['pa','ab','h','d','tr','hr','rbi','bb','hbp','sf','outs','er'])d[k]=(d[k]||0)+(x[k]||0); if(isP){ d.w=(d.w||0)+(x.d==='승'); d.l=(d.l||0)+(x.d==='패'); d.sv=(d.sv||0)+(x.d==='세'); d.hld=(d.hld||0)+(x.d==='홀'); } } }
  return Object.values(S); }
function wkPlayers(gs){ const rows=[];
  for(const d of wkPlayerTotals(gs)){ const p=G.players[d.id]||G.arch?.[d.id]; if(!p||!!p.isP!==d.isP)continue;
    if(p.isP){ if(d.outs<3)continue; const era=d.er*27/d.outs; rows.push({p,isP:true,sc:(d.outs/3)*(4.5-era)/9+d.w*.3+d.sv*.3+d.hld*.15,t:`${ipStr(d.outs)}이닝 ${d.er}자책${d.w?` ${d.w}승`:''}${d.l?` ${d.l}패`:''}${d.sv?` ${d.sv}세이브`:''}${d.hld?` ${d.hld}홀드`:''}`}); }
    else { if(d.pa<4)continue; const ops=obpOf(d)+(d.ab?(d.h+d.d+2*d.tr+3*d.hr)/d.ab:0); /* 타수 0(볼넷만)이어도 출루율은 OPS에 들어간다 */ rows.push({p,isP:false,sc:(ops-.72)*d.pa/10+d.hr*.2,t:`${d.pa}타석 ${d.h}안타${d.hr?` ${d.hr}홈런`:''} ${d.rbi}타점 · OPS ${fmt3(ops)}`}); } }
  rows.sort((a,b)=>b.sc-a.sc); const B=rows.filter(x=>!x.isP), P=rows.filter(x=>x.isP);
  const hot=[...B.slice(0,2),...P.slice(0,1)].filter(x=>x.sc>0).sort((a,b)=>b.sc-a.sc); const cold=[B[B.length-1],P[P.length-1]].filter(x=>x&&x.sc<0&&!hot.includes(x));
  return {hot,cold}; }
/* 한 상대와의 시리즈 결과 문구(커뮤니티 11-12 무우야호): 3승 스윕 승·2승 위닝·1승 루징·0승 스윕 패. 2연전은 2승 위닝·1승 1패 반타작·2패 루징 */
function wkResult(g){
  if((g.home===G.user||g.away===G.user)&&Number.isFinite(g.hs)&&Number.isFinite(g.as)){
    const d=(g.home===G.user?1:-1)*(g.hs-g.as);
    return d>0?'승':d<0?'패':'무';
  }
  return ['승','패','무'].includes(g.res)?g.res:'기록 없음';
}
function seriesTag(G0){ if(!G0||G0.length<2)return ''; const op=g=>g.home===G.user?g.away:g.home; const o=op(G0[0]); if(!G0.every(g=>op(g)===o))return ''; const w=G0.filter(g=>wkResult(g)==='승').length, l=G0.filter(g=>wkResult(g)==='패').length, n=G0.length;
  if(w===n&&n>=3)return '스윕 승, 위닝 시리즈!'; if(l===n&&n>=3)return '스윕 패, 루징 시리즈…'; if(w>l)return '위닝 시리즈!'; if(l>w)return '루징 시리즈…'; return '시리즈 균형'; }
function wkResSheet(){ const R=UI.wkres; const gs=wkGames(R.from,R.to); if(!gs.length){ UI.wkres=null; return ''; }
  const w=gs.filter(x=>wkResult(x.g)==='승').length, l=gs.filter(x=>wkResult(x.g)==='패').length, t=gs.filter(x=>wkResult(x.g)==='무').length, unk=gs.length-w-l-t;
  const st0=(()=>{ try{ return standingsNow(); }catch(e){ return []; } })(), RI=typeof lg2Split==='function'&&lg2Split()?raceInfo(G.user,st0):null, st=RI?st0.filter(x=>lg2Of(x.tid)===RI.lg):st0; /* two-league plan stage 1: rank, leader and gap inside the user's league */ const ri=st.findIndex(x=>x.tid===G.user), rk=tieRank(st,G.user); const me=st[ri], top=st[0];
  const gb=me&&top&&rk>1?Math.max(0,((top.w-me.w)+(me.l-top.l))/2):0; /* 경기 수 차이로 순위와 경기 차가 엇갈려도 음수로 쓰지 않는다(검수 11-09l) */ const o2=st[ri?0:1]; const post=gs.some(x=>/차전/.test(x.g.kind||''));
  const {hot,cold}=wkPlayers(gs);
  const rkLine=post?'':R.rk0&&rk?(rk<R.rk0?`${R.rk0}위 → <b class="good">${rk}위</b>`:rk>R.rk0?`${R.rk0}위 → <b class="bad">${rk}위</b>`:`${rk}위 유지`):rk?`${rk}위`:'';
  const ser=post?'':seriesTag(gs.map(x=>x.g)); const title=ser||(gs.length===1?(w?'승리':l?'패배':t?'무승부':'결과 기록 없음'):w>l?'좋은 흐름':w<l?'아쉬운 결과':'반타작');
  const row=({g,i})=>{ const home=g.home===G.user; const op=home?g.away:g.home; const ms=home?g.hs:g.as, os=home?g.as:g.hs; const k=gmKey(g),res=wkResult(g),hasBox=['h','a'].every(k=>Array.isArray(g.box?.[k]?.pit)&&Array.isArray(g.box?.[k]?.bat));
    return `<div class="wk-g ${res==='승'?'w':res==='패'?'l':''}">
      <div class="wk-top"><span class="wk-d">${dsh(g.day)} ${WD[dobj(g.day).w]}${g.kind?` · ${esc(g.kind)}`:''}${rainTag(g)?` · ${esc(rainTag(g))}`:''}</span><span class="pill ${res==='승'?'good':res==='패'?'bad':''}">${res}</span>${badge(op,22)}<b class="wk-op">${home?'vs':'@'} ${esc(tnameOn(op,g.day))}</b><span class="num wk-sc">${ms} : ${os}</span>${hasBox?`<button class="btn small" data-a="openGame" data-v="${i}">박스스코어</button>`:'<span class="small muted">박스스코어 미보관</span>'}</div>
      ${hasBox&&typeof pgBoard==='function'?pgBoard(g,{slim:true,cls:'wk-pgb'}):`${k.gw?`<p class="wk-gw"><span class="eyebrow">결승</span> ${esc(k.gw)}</p>`:''}
      <p class="small muted">${esc(k.dec)}${(()=>{ const m=gameMvpOf(g); return m?` · 경기 MVP ${esc(m.n)}(${esc(tshort(m.t))})`:''; })()}</p>`}
      <p class="small wk-us">${k.bat?`<button class="lnk" data-a="player" data-v="${k.bat.id}">${esc(k.bat.t)}</button>`:''}${k.bat&&k.sp?' · ':''}${k.sp?`<button class="lnk" data-a="player" data-v="${k.sp.id}">${esc(k.sp.t)}</button>`:''}</p></div>`; };
  const li=x=>`<button class="dg-p" data-a="player" data-v="${x.p.id}">${avImg(x.p)}<span><b>${esc(x.p.name)}</b><i>${posLabel(x.p)} · ${esc(x.t)}</i></span></button>`;
  const inj=playersOf(G.user).filter(p=>p.injOut>=5).slice(0,4);
  const sr=G.sea&&G.sea.rec&&G.sea.rec[G.user]; const stale=gs[gs.length-1].g.day<G.day-1; /* 다시 연 지난 요약: 순위·부상은 오늘 기준임을 밝힌다(검수 11-07) */
  return `<div class="scrim" data-a="wkClose"><div class="sheet gut wkres" data-stop="1" role="dialog" aria-label="경기 결과">
    <div class="sheet-head"><div><div class="eyebrow">경기 결과 · ${dmd(gs[0].g.day)}${gs.length>1?` ~ ${dmd(gs[gs.length-1].g.day)}`:''} · ${gs.length}경기</div><h2 class="sec">${title} · ${w}승 ${l}패${t?` ${t}무`:''}${unk?` · 결과 미상 ${unk}경기`:''}</h2></div><button class="x" data-a="wkClose" aria-label="닫기">×</button></div>
    ${!post&&sr?`<div class="wk-sum">${stale?`<span class="muted">${dmd(G.day)} 현재 기준</span>`:''}<span>시즌 <b>${sr.w}승 ${sr.l}패${sr.t?` ${sr.t}무`:''}</b></span>${rkLine?`<span>${RI?esc(RI.lgN)+' ':''}순위 ${rkLine}</span>`:''}${rk>1?`<span>1위와 <b>${gb}</b>경기 차</span>`:rk===1&&o2?(tieOf(me,o2)?'<span><b>공동 1위</b></span>':`<span>2위와 <b>${Math.max(0,((me.w-o2.w)+(o2.l-me.l))/2)}</b>경기 차</span>`):''}</div>`:''}
    ${R.n>gs.length?`<p class="small muted">보관 기간(최근 경기)이 지나 ${R.n}경기 중 ${gs.length}경기만 남아 있습니다. 전체 결과는 리그 → 일정·결과에서 볼 수 있습니다.</p>`:''}
    ${post?'':castWeekCard(gs)}
    <div class="wk-list">${gs.map(row).join('')}</div>
    ${hot.length?`<div class="eyebrow">이 기간 잘한 선수</div><div class="dg-ps">${hot.map(li).join('')}</div>`:''}
    ${cold.length?`<div class="eyebrow">이 기간 부진한 선수</div><div class="dg-ps">${cold.map(li).join('')}</div>`:''}
    ${inj.length?`<p class="small">부상${stale?`(${dmd(G.day)} 현재)`:''}: ${inj.map(p=>`<button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button>(${esc(injNow(p))}, ${p.injOut}일)`).join(', ')}</p>`:''}
    <div class="wk-acts"><button class="btn primary" data-a="wkClose">확인${kbdHint('Space')}</button><button class="btn" data-a="wkStand">순위 보기</button></div>
  </div></div>`; }
Object.assign(A,{
  wkClose(){ UI.wkres=null; save(); renderSheet(); }, /* 닫은 요약은 다시 열리지 않게 저장(검수 11-09zzc #20) */
  wkStand(){ UI.wkres=null; A.go('league:stand'); },
  /* 소식함의 경기 정리 소식에서 다시 열기: v = "시작일:끝일" */
  wkOpen(v){ const [f,t,n]=String(v).split(':').map(Number); if(!wkGames(f,t).length){ toast('그 기간 경기 기록이 더는 남아 있지 않습니다. 리그 → 일정·결과에서 볼 수 있습니다.'); return; } closeSheets(); UI.wkres={from:f,to:t,rk0:null,n:n||0}; renderSheet(); }
});
