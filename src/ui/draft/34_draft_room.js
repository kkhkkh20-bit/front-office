/* ===== Draft room (live broadcast board), mock drafts & rumors, showcase (owner 12-02; engine 69_draft_live) ===== */
const DCLK=[[0,'끔'],[30,'30초'],[60,'60초']];
const dclkOf=()=>{ const v=+(UI.dclk??G.dclk??0); return DCLK.some(x=>x[0]===v)?v:0; };
function dmSign(cur,prev){ if(prev==null)return '<i class="dm-ar new">NEW</i>'; const g=prev-cur; return g>0?`<i class="dm-ar up">▲${g}</i>`:g<0?`<i class="dm-ar dn">▼${-g}</i>`:'<i class="dm-ar eq">-</i>'; }
function dmRankChip(id){ const r=dmConsRank(id); return r?`<span class="dm-rk" title="언론 모의 순위">모의 ${r}</span>`:''; }
function dmBoardChip(id){ const i=(G.shortlist||[]).indexOf(id); return i>=0?`<span class="dm-me">보드 ${i+1}</span>`:''; }
/* ---------- draft room ---------- */
function droomAuto(){ const d=G.draft; if(dlSame('am')||UI.dlAuto||UI.rev||!d||d.done)return; const pk=d.picks[d.cur]; if(!pk||(pk.tid===G.user&&!draftRestOf())||d.offer)return; UI.dlAuto=1; const g0=G; setTimeout(()=>{ if(G!==g0)return; UI.dlAuto=0; const now=G.draft, next=now&&!now.done&&now.picks[now.cur]; if(!droomOn()||UI.rev||!next||now.offer||(next.tid===G.user&&!draftRestOf())||dlSame('am'))return; dliveStart('am'); },900); }
function droomOn(){ return !!(G&&G.draft&&!G.draft.done&&UI.tab==='transfer'&&curSub('transfer')==='draft'&&UI.df&&UI.df.seg==='room'); }
function droomClockPause(){ const c=UI.dl?.clk; if(droomOn()||!c||c.end==null)return;
  c.left=Math.max(0,c.end-Date.now()); c.end=null; clearTimeout(UI._dclkT); clearInterval(UI._dclkI);
}
function droomClockArm(){ const d=G.draft, s=dclkOf(); clearTimeout(UI._dclkT); clearInterval(UI._dclkI); if(!droomOn()){droomClockPause();return;} if(!s||!d||d.done)return; const pk=d.picks[d.cur]; if(!pk||pk.tid!==G.user||G.unemp||d.offer)return;
  const L=UI.dl||(UI.dl={on:false,kind:'am',y:G.year,feed:[]}); if(UI._dclkG!==G||!L.clk||L.clk.i!==d.cur){ UI._dclkG=G; L.clk={i:d.cur,left:s*1000}; } const c=L.clk; if(c.end==null)c.end=Date.now()+c.left; const end=c.end,left=Math.max(0,end-Date.now()),i0=d.cur,g0=G;
  UI._dclkI=setInterval(()=>{ const el=document.getElementById('dclk-n'); if(el)el.textContent=Math.max(0,Math.ceil((L.clk.end-Date.now())/1000)); },500);
  UI._dclkT=setTimeout(()=>{ if(G!==g0||L.clk!==c||c.end!==end)return; if(!droomOn()){droomClockPause();return;} clearInterval(UI._dclkI); if(G.unemp||G.draft.offer||G.draft.cur!==i0||G.draft.done)return; const board=draftBoardTop(),id=board??userAutoPick(); if(id){ toast(board!=null?'시간 종료: 보드에서 지명 가능한 첫 후보를 지명했습니다.':'시간 종료: 스카우트 추천 후보를 지명했습니다.'); A.pick(id); } else { passPick(); save(); render(); setTimeout(()=>dliveStart('am'),350); } },left); }
function droomPick(p,mine){ if(!mine)return ''; const no=droomNo(p); return no?`<button class="btn small" disabled title="${esc(no[1])}">${no[0]}</button>`:`<button class="btn small primary" data-a="pick" data-v="${p.id}">지명</button>`; }
/* cafe 12-16: the same pick limits the engine enforces (1st-round territorial pick, college quota on the last pick), shown before the click. [label, reason] or null */
function droomNo(p){ if(!draftTerrOk(p,draftTerrNow()))return ['연고 외','1차 지명: 연고 권역 출신 후보만 지명할 수 있습니다.']; if(draftColMust(G.user)&&!draftIsCol(p))return ['대졸만 가능',DRAFT_COL_MSG]; return null; }
function draftRoom(){ const d=G.draft; if(!d||d.done)return '<p class="small muted">드래프트가 끝났습니다.</p>';
  droomAuto(); setTimeout(droomClockArm,0);
  const pk=d.picks[d.cur], mine=!!(pk&&pk.tid===G.user&&!G.unemp), L=dlSame('am')?UI.dl:null, on=!!(L&&L.on), sp=UI.dspeed||'live';
  const nx=d.picks.findIndex((k,j)=>j>=d.cur&&k.tid===G.user), until=nx<0?null:nx-d.cur, P=tpal(pk.tid);
  const clk=dclkOf(), ms=on?dlPace():mine&&clk?Math.max(0,((L&&L.clk&&L.clk.i===d.cur?(L.clk.end??Date.now()+L.clk.left):Date.now()+clk*1000)-Date.now())):0;
  const banner=`<div class="dr-clock${mine?' me':''}" style="--tc:${P[0]}">${badge(pk.tid,44)}<div class="dr-ct"><i>${esc(dpkTxt(pk))} · 전체 ${d.cur+1}번</i><b>${esc(tshort(pk.tid))}</b><span>${mine?'우리 차례':on?'지명 중…':'대기'}</span></div>
    <div class="dr-next">${until===0?'<b>지금 우리 차례</b>':until!=null?`우리 차례까지 <b>${until}</b>픽`:'남은 지명 없음'}</div>
    ${ms?`<div class="dr-bar"><span style="animation-duration:${ms}ms"></span></div>`:'<div class="dr-bar idle"></div>'}${mine&&clk?`<em class="dr-sec"><b id="dclk-n">${Math.ceil(ms/1000)}</b>초</em>`:''}</div>`;
  /* latest pick card */
  const last=[...d.picks.slice(0,d.cur)].reverse().find(x=>x.pid>0), lp=last&&G.players[last.pid];
  const card=lp?`<div class="dr-card${L&&L.just===lp.id?' flip':''}${last.tid===G.user?' me':''}" style="--tc:${tpal(last.tid)[0]}">${avImg(lp,true)}<div class="dr-cb"><i>${badge(last.tid,16)} ${esc(dpkS(last))} · ${esc(tshort(last.tid))}</i><button class="lnk" data-a="player" data-v="${lp.id}"><b>${esc(lp.name)}</b></button><span>${esc(posLabel(lp))} · ${esc(schNm(lp.school)||lp.region||'')} · ${lp.age}세</span><div class="dr-tags">${dmRankChip(lp.id)}${draftRxTxt(lp.id).map(t=>`<em>${esc(t)}</em>`).join('')}${last.tid===G.user&&typeof dlMyChip==='function'?dlMyChip(lp.id):''}</div></div></div>`:'<div class="dr-card empty"><span class="small muted">첫 지명을 기다리는 중</span></div>';
  /* reaction ticker */
  const tk=d.picks.slice(Math.max(0,d.cur-10),d.cur).reverse().map(x=>{ const q=G.players[x.pid]; if(!q)return x.pass?`<li class="pass">${badge(x.tid,14)}<i>${esc(dpkS(x))}</i><span class="muted">건너뜀</span></li>`:''; const R=draftRxTxt(q.id); return `<li class="${x.tid===G.user?'me':''}">${badge(x.tid,14)}<i>${esc(dpkS(x))}</i><button class="lnk" data-a="player" data-v="${q.id}">${esc(q.name)}</button><em>${esc(posLabel(q))}</em>${R.length?`<span class="dr-rx">${esc(R[0])}</span>`:''}</li>`; }).join('');
  /* best available */
  const pool=draftPool(), rk=id=>dmConsRank(id)??999; const best=[...pool].sort((a,b)=>rk(a.id)-rk(b.id)||(a.press||999)-(b.press||999)).slice(0,mine?5:7);
  const ba=`<div class="dr-best"><div class="dr-h">남은 최대어 ${hiI('언론 모의 순위(공개 평가) 순서입니다. 보드 = 우리 관심 순위.')}</div><ol>${best.map(p=>`<li>${avImg(p)}<span class="dr-bn"><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button><i>${esc(posLabel(p))} · ${p.college?'대졸':'고졸'}</i></span>${dmRankChip(p.id)}${dmBoardChip(p.id)}${droomPick(p,mine)}</li>`).join('')}</ol></div>`;
  /* our turn */
  /* cafe 12-16: college-quota status right under '우리 차례' from the first round (it was only on the board) */
  const colS=draftColState(G.user), colMust=mine&&draftColMust(G.user), colRow=colS?`<div class="dr-col">${draftColChip(colS)}</div>`:'';
  let turn=''; if(mine){ const av=new Set(pool.map(p=>p.id)); const B=draftBoardOrder().filter(id=>av.has(id)).slice(0,3).map(id=>G.players[id]).filter(Boolean); const rec=userAutoPick(); const rp=rec&&G.players[rec];
    turn=`<div class="dr-turn"><div class="dr-h">우리 차례 · ${esc(dpkTxt(pk))}</div>${colRow}${B.length?B.map((p,i)=>`<div class="dr-tr"><b>${i+1}</b><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button><i>${esc(posLabel(p))}</i>${dmRankChip(p.id)}${droomPick(p,true)}</div>`).join(''):'<p class="small muted">보드에 남은 후보 없음</p>'}
      <div class="row">${rp&&!B.includes(rp)?`<button class="btn small" data-a="pick" data-v="${rp.id}">추천 ${esc(rp.name)}</button>`:''}${colMust?`<b class="dr-colmust">이번에는 대졸만 지명 가능</b><button class="btn small" disabled title="${esc(DRAFT_COL_MSG)}">건너뛰기 불가 · 대졸 지명 필요</button>`:'<button class="btn small" data-a="passPick">건너뛰기</button>'}</div></div>`; }
  else if(colRow)turn=`<div class="dr-turn dr-turn-wait">${colRow}</div>`;
  /* offer */
  const of=d.offer; const ofTxt=L2=>L2.map(j=>esc(dpkS(d.picks[j]))).join(' + '); const vv=L2=>L2.reduce((a,j)=>a+ddtVal(G.user,d.picks[j]),0);
  const offer=of?`<div class="dr-offer" role="alert">${badge(of.tid,28)}<div><b>${esc(tshort(of.tid))} 제안</b><span>우리 <b>${ofTxt(of.give)}</b> ↔ <b>${ofTxt(of.get)}</b> ${hiI(`${of.k==='down'?'그 구단이 우리 자리로 올라오려 합니다.':'그 구단이 내려가려 합니다.'} 지명권 가치(순번 곡선): 주는 쪽 ${vv(of.give).toFixed(1)} · 받는 쪽 ${vv(of.get).toFixed(1)}`)}</span></div><div class="dr-ob"><button class="btn small primary" data-a="ddtYes">수락</button><button class="btn small" data-a="ddtNo">거절</button></div></div>`:'';
  const ctl=`<div class="dr-ctl"><span class="chips">${[['live','중계'],['norm','보통'],['fast','빠르게']].map(([k,l])=>`<button data-a="dlSpd" data-v="${k}" class="${sp===k?'on':''}">${l}</button>`).join('')}</span>${on?'<button class="btn small" data-a="dlStop">멈춤</button>':!mine&&!of?'<button class="btn small primary" data-a="advDraft">진행</button>':''}${!mine?'<button class="btn small" data-a="dlSkip">우리 차례로</button>':''}<span class="chips" title="드래프트룸 안에서만 우리 차례 시간이 흐릅니다. 끝나면 지명 가능한 보드 후보를 지명합니다">${DCLK.map(([v,l])=>`<button data-a="dclk" data-v="${v}" class="${clk===v?'on':''}">⏱${l}</button>`).join('')}</span></div>`;
  return `<section class="droom">${ctl}${offer}<div class="dr-grid"><div class="dr-l">${banner}${card}<ul class="dr-tick">${tk}</ul></div><div class="dr-r">${turn}${ba}</div></div></section>`; }
/* ---------- mock drafts & rumors ---------- */
const DM_CR=['추측','소문','관계자'];
function draftMockView(){ const M=dmOf(), live=G.draft&&!G.draft.done; const pool=draftPool();
  const sp=dmScoutSplits(pool);
  if(!M||!M.V.length)return `<section class="card dmv"><p class="small muted">첫 모의 드래프트는 ${dmd(KD(DM_DAYS[0][0],DM_DAYS[0][1]))}에 나옵니다.</p>${sp}</section>`;
  const vi=clamp(UI.dmv??M.V.length-1,0,M.V.length-1), V=M.V[vi], P=vi>0?M.V[vi-1]:null, pr=id=>{ if(!P)return null; const i=P.rk.indexOf(id); return i<0?null:i+1; };
  const tabs=`<span class="chips">${M.V.map((x,i)=>`<button data-a="dmv" data-v="${i}" class="${i===vi?'on':''}">${x.v+1}차 ${dmd(x.d)}</button>`).join('')}</span>`;
  const grid=`<div class="dm-grid">${V.mk.map(([tid,id,rd,no,tr])=>{ const p=G.players[id]; if(!p)return ''; const c=V.rk.indexOf(id)+1; const gone=p.team!=null; return `<div class="dm-cell${tid===G.user?' me':''}${gone?' gone':''}">${badge(tid,22)}<i>${tr?'1차':`${rd===0?'우선':''}${no}`}</i><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button><em>${esc(posLabel(p))}</em>${dmSign(c,pr(id))}</div>`; }).join('')}</div>`;
  const top=`<ol class="dm-top">${V.rk.slice(0,20).map((id,i)=>{ const p=G.players[id]; if(!p)return ''; return `<li class="${p.team!=null?'gone':''}"><b>${i+1}</b>${dmSign(i+1,pr(id))}<button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button><i>${esc(posLabel(p))} · ${esc(schNm(p.school)||p.region||'')}</i>${dmBoardChip(p.id)}</li>`; }).join('')}</ol>`;
  const done=G.draft&&G.draft.done&&G.draft.y===G.year;
  const rum=(M.R||[]).slice().reverse().slice(0,6).map(r=>{ const p=G.players[r.id]; if(!p)return ''; const hit=done?(G.draft.picks.some(k=>k.tid===r.tid&&k.pid===r.id)?'<b class="good">적중</b>':'<b class="muted">빗나감</b>'):''; return `<li>${badge(r.tid,16)}<span>${esc(tshort(r.tid))}, <button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button> 노린다</span><i class="dm-cr c${r.cr}" title="출처: ${DM_CR[r.cr]}. 관계자발이 더 믿을 만하지만 소문은 일부러 흘린 것도 있습니다">${DM_CR[r.cr]}</i>${hit}</li>`; }).join('');
  return `<section class="card dmv"><div class="row between"><h2 class="sec">모의 드래프트 ${hiI('언론이 공개 기록과 현장 평판으로 만든 1라운드 예상입니다. 1차 지명이 시행 중이면 연고 구단이 데려갈 만한 선수를 1차 지명 칸에 넣고 정규 1라운드에서는 뺍니다. 화살표는 지난 차수 대비 순위 변화. 실제 구단 평가와 다릅니다.')}</h2>${tabs}</div>${grid}
    <div class="dm-cols"><div><div class="dr-h">유망주 순위 TOP 20</div>${top}</div><div><div class="dr-h">소문 ${hiI('구단 실제 선호에서 나온 소문과 일부러 흘린 소문이 섞여 있습니다. 출처 표시는 힌트일 뿐입니다.')}</div>${rum?`<ul class="dm-rum">${rum}</ul>`:'<p class="small muted">아직 소문 없음</p>'}${sp}</div></div></section>`; }
/* two of our scouts disagree (engine scoutSplit) */
function dmScoutSplits(pool){ let L=[]; try{ L=(pool||draftPool()).map(p=>({p,s:scoutSplit(p)})).filter(x=>x.s).sort((a,b)=>Math.min(a.s.a.rd,a.s.b.rd)-Math.min(b.s.a.rd,b.s.b.rd)).slice(0,6); }catch(e){ return ''; }
  if(!L.length)return '';
  return `<div class="dr-h">스카우트 이견 ${hiI('우리 아마추어 스카우트 두 명의 평가가 2라운드 이상 갈리는 후보입니다. 담당 지역 밖이면 오차가 큽니다.')}</div><ul class="dm-split">${L.map(({p,s})=>`<li><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button><span><i>${esc(s.a.nm)}</i> <b>${sc2RdTxt(s.a.rd)}</b></span><span><i>${esc(s.b.nm)}</i> <b>${sc2RdTxt(s.b.rd)}</b></span></li>`).join('')}</ul>`; }
/* ---------- showcase ---------- */
const SCW_BAR={v:['구속',130,160,'km'],sp:['회전수',1950,2600,'rpm'],st:['스트라이크',45,72,'%'],ev:['타구 속도',120,170,'km'],run:['30m',4.8,3.9,'초'],arm:['송구',105,145,'km']};
function scwBar(k,v){ const [l,a,b,u]=SCW_BAR[k]; const f=clamp((v-a)/(b-a),0,1); return `<div class="sw-b"><i>${l}</i><span><s style="width:${Math.round(f*100)}%"></s></span><b>${v}${u}</b></div>`; }
function draftShowView(){ const S=scwOf(); const inv=dmd(KD(SCW_INV[0],SCW_INV[1])), ev=dmd(KD(SCW_DAY[0],SCW_DAY[1]));
  if(!S)return `<section class="card sw"><h2 class="sec">쇼케이스</h2><p class="small muted">${inv} 초청 발표 · ${ev} 측정</p></section>`;
  const P=S.ids.map(id=>G.players[id]).filter(Boolean), who=scwWho(S);
  if(!S.m&&G.day>S.d)return `<section class="card sw"><h2 class="sec">쇼케이스 · ${dmd(S.d)}</h2><p class="small">참가 신청 마감 · 보관된 측정 결과가 없습니다.</p></section>`;
  if(!S.m){ const sc=clubAmScouts(G.user); const opt=[['gm','단장'],...sc.map(s=>[String(s.id),s.name])];
    return `<section class="card sw"><div class="row between"><h2 class="sec">쇼케이스 · ${dmd(S.d)}</h2>${who?`<span class="sw-att">${esc(who)} 참석</span>`:''}</div>
      <div class="sw-pick"><span class="small">참석 ${money(SCW_COST)} ${hiI(`현장에 가면 초청 선수 평가 오차 x${SCW_M_ATT}, 안 가면 공개 숫자만 x${SCW_M_PUB}. 다른 구단도 아마추어 스카우트를 보냅니다. 행사 날 보낸 스카우트가 팀을 떠났으면 다른 아마추어 스카우트가 대신 가고, 없으면 불참(비용 없음)입니다.`)}</span><span class="chips">${opt.map(([v,l])=>`<button data-a="scwAtt" data-v="${esc(v)}" class="${S.att===v?'on':''}">${esc(l)}</button>`).join('')}<button data-a="scwAtt" data-v="" class="${S.att?'':'on'}">안 감</button></span></div>
      <div class="sw-inv">${P.map(p=>`<span>${avImg(p)}<button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button><i>${esc(posLabel(p))}</i></span>`).join('')}</div></section>`; }
  if(S.cx)return `<section class="card sw"><h2 class="sec">쇼케이스 · ${dmd(S.d)}</h2><p class="small">행사 취소 · 측정할 초청 선수가 남지 않았습니다. 참가비와 평가 보정은 없습니다.</p></section>`; /* QC 12-18 */
  const f=UI.swf||'P', L=S.ids.flatMap(id=>{
    const m=S.m[id]; if(!m)return []; const p=G.players[id], a=S.info?.[id], old=G.arch?.[id], isP=Number.isFinite(m.v);
    if(isP!==(f==='P'))return [];
    return [{id,m,p,old,isP,nm:a?.name||p?.name||old?.name||'이름 미보관',pos:a?.pos||(p?posLabel(p):old?.pos)||'',school:a?.school||p?.school||old?.school||''}]; });
  const cardH=x=>{ const {m,p,old,isP}=x, name=`<b>${esc(x.nm)}</b>`, link=p||old?`<button class="lnk" data-a="player" data-v="${x.id}">${name}</button>`:name; const bars=isP?scwBar('v',m.v)+scwBar('sp',m.sp)+scwBar('st',m.st):scwBar('ev',m.ev)+scwBar('run',m.sp)+scwBar('arm',m.arm); return `<div class="sw-card">${p?avImg(p):''}<div>${link}<i>${esc(x.pos)}${x.school?` · ${esc(schNm(x.school)||'')}`:''}</i></div>${bars}</div>`; };
  return `<section class="card sw"><div class="row between"><h2 class="sec">쇼케이스 결과</h2>${who?`<span class="sw-att">우리 ${esc(who)} 참석</span>`:`<span class="sw-att off">불참 · 공개 숫자</span>`}<span class="chips"><button data-a="swf" data-v="P" class="${f==='P'?'on':''}">투수</button><button data-a="swf" data-v="B" class="${f==='B'?'on':''}">야수</button></span></div><div class="sw-grid">${L.map(cardH).join('')}</div></section>`; }
/* actions: merged into A by 40c_actions_calendar_staff_draft.js (A is declared later) */
const DROOM_A={
  ddtYes(){ const e=ddtAnswer(true); if(e)toast(e); save(); render(); setTimeout(()=>dliveStart('am'),400); },
  ddtNo(){ ddtAnswer(false); save(); render(); setTimeout(()=>dliveStart('am'),300); },
  dclk(v){ UI.dclk=+v||0; G.dclk=UI.dclk; if(UI.dl)UI.dl.clk=null; save(); render(); },
  dmv(v){ UI.dmv=+v; render(); }, swf(v){ UI.swf=v; render(); },
  scwAtt(v){ const e=scwAttend(v===''?null:v); if(e)toast(e); save(); render(); },
  dview(v){ A.go('transfer:draft'); A.dpick(v); },
};
