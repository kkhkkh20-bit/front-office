/* ---------- B: 중계 ---------- */
const OUTK={'1B':'안타','2B':'2루타','3B':'3루타',HR:'홈런',HBP:'사구',BB:'볼넷',K:'삼진',OUT:'범타',DP:'병살타',SAC:'희생번트'};
const PBPOS={C:[50,93],'1B':[71,63],'2B':[61,47],SS:[39,47],'3B':[29,63],LF:[17,27],CF:[50,13],RF:[83,27],P:[50,67]};
function pbpRunnerChanges(g,k,half,bases){
  for(const change of g.box?.[half%2?'h':'a']?.changes||[]){
    if(change.at!==k||change.half!==half||!change.runner)continue;
    const [base,from,to]=change.runner;
    if(bases[base]===from){ bases=bases.slice(); bases[base]=to; }
  }
  return bases;
}
function replayNextInning(rows,k){
  const inning=Math.floor(rows[k][0]/2);
  return rows.findIndex((row,i)=>i>k&&Math.floor(row[0]/2)>inning);
}
function replayFinalState(g,state){
  let half=state.half;
  for(const [side,offset] of [['a',0],['h',1]]){
    const innings=g.line?.[side]||[];
    for(let i=innings.length-1;i>=0;i--)if(Number.isFinite(innings[i])){
      half=Math.max(half,i*2+offset);break;
    }
  }
  return {...state,sa:g.as,sh:g.hs,half,outs:half===state.half?state.outs:0,bases:[0,0,0]};
}
// On a scoring passed ball or wild pitch r[6] is the new score. r[7]
// and r[8] are the responsible pitcher and the earned-run correction.
function pbpRunnerScore(x){
  if(x?.[1]!=='SB'||!['WP','PB'].includes(x[5])||!Array.isArray(x[6]))return null;
  const [sa,sh]=x[6];
  return Number.isInteger(sa)&&Number.isInteger(sh)?{sa,sh}:null;
}
function pbpState(g,k){ // k번째 기록까지 반영한 상태
  const L=g.pbp; let sa=0,sh=0,outs=0,bases=[0,0,0],cur={h:null,a:null}; let half=0;
  for(let i=0;i<=k&&i<L.length;i++){ const x=L[i]; if(x[0]!==half){ half=x[0]; outs=0; bases=[0,0,0]; }
    if(x[1]==='PC'){ bases=pbpRunnerChanges(g,i,half,bases); cur[x[0]%2?'a':'h']=x[2]; continue; }
    if(x[1]==='SB'||x[1]==='CS'){ outs=x[3]; bases=x[4]; const run=pbpRunnerScore(x);if(run){sa=run.sa;sh=run.sh;} continue; }
    outs=x[4]; bases=x[5]; sa=x[7]; sh=x[8]; cur[x[0]%2?'a':'h']=x[2]; }
  if(outs>=3)bases=[0,0,0];
  return {sa,sh,outs,bases,half,cur}; }
/* 지난 경기 기록 속 이름: 지금 선수 목록에 없으면 보관 기록·그 경기 박스스코어에서 찾는다(검수 11-06) */
function pNmAny(id,g){ const B=g&&g.box; if(B)for(const s of ['h','a'])for(const k of ['bat','pit']){ const x=((B[s]||{})[k]||[]).find(r=>r.id===id); if(x&&x.n)return x.n; } /* 경기를 주면 그 경기 당시 이름 먼저: 개명해도 옛 경기 해설이 필드 카드와 같게(검수 11-09zu) */ const p=G.players[id]; if(p)return p.name; const a=G.arch&&G.arch[id]; if(a&&a.name)return a.name; return '?'; }
function pbpText(x,g){ const nm=id=>pNmAny(id,g);
  if(x[1]==='PC')return `투수 교체: ${nm(x[2])}`;
  if(x[1]==='SB'&&x[24]?.trap&&x[24].error==='rundown')return nm(x[2])+' 협살 중 송구 실책 · '+x[24].base+'루 진루';
  if(x[1]==='CS'&&x[24]?.trap)return nm(x[2])+(x[5]==='PK'?' 견제 후':' 도루 시도 후')+' 협살 아웃';
  if(pbpRunnerScore(x))return nm(x[2])+' '+RUNK[x[5]]+' · 홈인';
  if(runTag(x))return `${nm(x[2])} ${RUNK[x[5]]}${(x[5]==='PK'?' · 아웃':' · 한 베이스 진루')}`; if(x[1]==='SB')return `${nm(x[2])} 도루 성공`; if(x[1]==='CS')return `${nm(x[2])} 도루 실패`;
  return `${nm(x[1])} ${x[3]==='OUT'?paK(x)[0]:OUTK[x[3]]||x[3]}${x[6]?` · ${x[6]}점`:''}${(x[14]||[]).map(m=>` · ${nm(m.id)} ${x[24]?.relay?.trap&&x[24].relay.id===m.id?'2·3루 사이 협살 아웃':(m.to===4?'홈':m.to+'루')+' '+(m.result==='out'?'아웃':'진루')}`).join('')}`; }
function pbpView(gi){
  const g=G.games[gi]; if(!g||!g.pbp||!g.pbp.length)return '<p class="small muted">이 경기는 중계 기록이 없습니다(최근 8경기만 보관).</p>';
  const L=g.pbp; let k=UI.pbp&&UI.pbp.g===gi?UI.pbp.k:0; k=clamp(k,0,L.length-1);
  const x=L[k]; const s=pbpState(g,k); const half=x[0]; const inn=Math.floor(half/2)+1, top=half%2===0;
  const defK=top?'h':'a', atK=top?'a':'h'; const def=g.box[defK];
  const pid=x[1]==='PC'?x[2]:(typeof x[1]==='number'?x[2]:s.cur[defK]);
  const fielders=castLineup(g,defK,k).filter(b=>PBPOS[b.pos]).map(b=>({pos:b.pos,n:b.n||pNmAny(b.id,g)})); /* 그 시점 수비 배치(경기 끝 배치가 아니라, 검수 11-09zu) */
  const pn=G.players[pid]; if(pid)fielders.push({pos:'P',n:pNmAny(pid,g)});
  const runner=i=>{ const id=s.bases[i]; return id?pNmAny(id,g):''; };
  const bpos=[[64,71],[50,57],[36,71]];
  const svg=`<svg class="pbpf" viewBox="0 0 100 100" role="img" aria-label="수비 위치와 주자">
    <path d="M50 96 L4 50 Q50 -4 96 50 Z" class="grass"/><path d="M50 88 L68 70 L50 52 L32 70 Z" class="dirt"/>
    ${bpos.map((b,i)=>`<rect x="${b[0]-3}" y="${b[1]-3}" width="6" height="6" transform="rotate(45 ${b[0]} ${b[1]})" class="base${s.bases[i]?' on':''}"/>`).join('')}<rect x="47.5" y="85.5" width="5" height="5" class="base home"/>
    ${fielders.map(f=>{ const c=PBPOS[f.pos]; return `<text x="${c[0]}" y="${c[1]}" class="fn">${esc(f.n)}</text><text x="${c[0]}" y="${c[1]+4}" class="fp">${POSS[f.pos]||'투'}</text>`; }).join('')}
    ${[0,1,2].map(i=>s.bases[i]?`<text x="${bpos[i][0]}" y="${bpos[i][1]+(i===1?-5:8)}" class="rn">${esc(runner(i))}</text>`:'').join('')}
  </svg>`;
  const bat=typeof x[1]==='number'?G.players[x[1]]:null;
  const nxtInn=replayNextInning(L,k);
  const recent=L.slice(Math.max(0,k-5),k+1).reverse();
  return `<div class="pbp">
    <div class="pbp-top"><span class="pill ${top?'':'acc'}">${inn}회${top?'초':'말'}</span><span class="num pbp-sc">${tshort(g.away)} ${s.sa} : ${s.sh} ${tshort(g.home)}</span><span class="outs">${[0,1,2].map(i=>`<i class="${i<s.outs?'on':''}"></i>`).join('')} ${s.outs}아웃</span></div>
    <div class="pbp-main">${svg}<div class="pbp-side">
      ${(()=>{ const cl=pbpCall(g,k); return `<div class="pbp-now ${x[6]?'run':''}"><span class="pc-who">캐스터</span><b>${esc(cl.c)}</b></div>${pbpInjHtml(g,k)}`; })()}
      ${bat?`<div class="pbp-vs"><button data-a="player" data-v="${bat.id}">${avImg(bat)}<span><i>타자 · ${tshort(g[atK==='h'?'home':'away'])}</i><b>${esc(pNmAny(bat.id,g))}</b><em>${avgOpsAt(g,k,bat.id)}</em></span></button>${pn?`<button data-a="player" data-v="${pn.id}">${avImg(pn)}<span><i>투수 · ${tshort(g[defK==='h'?'home':'away'])}</i><b>${esc(pNmAny(pn.id,g))}</b><em>시즌 ERA ${eraAt(g,k,pn.id)}</em></span></button>`:''}</div>`:''}
      <div class="log">${recent.map((y,i)=>`<p class="${i===0?'cur':''}"><span class="ticker">${Math.floor(y[0]/2)+1}${y[0]%2?'말':'초'}</span> ${esc(pbpCall(g,k-i).c)}</p>`).join('')}</div>
    </div></div>
    ${k>=L.length-1&&typeof pgBoard==='function'?`<div class="pbp-end">${pgBoard(g)}</div>`:(()=>{ const sc=top?s.sa:s.sh; const prev=L.slice(0,k+1).reverse().find(y=>y[0]<half&&typeof y[7]==='number'); const before=prev?(top?prev[7]:prev[8]):0; const hh=L.slice(0,k+1).filter(y=>y[0]===half&&['1B','2B','3B','HR'].includes(y[3])).length; return lineScore(g,half,{half,r:sc-before,h:hh}); })()}
    <div class="pbp-ctl"><button class="btn" data-a="pbpGo" data-v="${gi}:0">처음</button><button class="btn" data-a="pbpGo" data-v="${gi}:${k-1}" ${k<=0?'disabled':''}>◀ 이전</button><button class="btn primary" data-a="pbpGo" data-v="${gi}:${k+1}" ${k>=L.length-1?'disabled':''}>다음 타석 ▶</button><button class="btn" data-a="pbpGo" data-v="${gi}:${nxtInn<0?L.length-1:nxtInn}" ${k>=L.length-1?'disabled':''}>다음 이닝</button><button class="btn" data-a="pbpGo" data-v="${gi}:${L.length-1}">끝</button></div>
    <p class="small muted">${k+1} / ${L.length} · 수비 위치는 그 시점 라인업 기준입니다.</p>
  </div>`;
}
function gameSheet(i){
  const g=G.games[i]; if(!g)return '';
  const tab=UI.gtab||'box'; const has=!!(g.pbp&&g.pbp.length);
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut" data-stop="1" role="dialog" aria-label="경기 기록">
    <div class="sheet-head"><div><div class="eyebrow">${dstr(g.day)}${g.kind?' · '+esc(g.kind):''}${rainTag(g)?' · '+esc(rainTag(g)):''}</div><h2 class="sec">${tname(g.away)} ${g.as} : ${g.hs} ${tname(g.home)}</h2></div><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
    ${has?`<div class="row"><div class="seg" style="flex:1"><button data-a="gtab" data-v="pbp" class="${tab==='pbp'?'on':''}">문자 중계</button><button data-a="gtab" data-v="box" class="${tab!=='pbp'?'on':''}">박스스코어</button></div><button class="btn primary" data-a="cast" data-v="${i}">그래픽 중계</button></div>`:''}
    ${has&&tab==='pbp'?pbpView(i):fullBox(g,true)}
  </div></div>`;
}

/* 순위 변동 그래프 */
function rankChart(compact){
  const R=(G.sea&&G.sea.rh)||[]; if(R.length<3)return '';
  /* 실제 크기(1:1) 기준으로 그린다: 작은 그림을 화면 폭만큼 늘리면 글자·선이 부풀고 이름이 잘린다(사용자 11-11) */
  const W=compact?(typeof innerWidth!=='undefined'&&innerWidth<=600?Math.max(300,innerWidth-44):600):960, H=compact?90:360, pl=compact?6:40, pr=compact?6:132, pt=compact?8:16, pb=compact?6:30; const n=R.length;
  /* two-league plan stage 1: the user's league only. League rank is read from the stored overall snapshots (clubs of the same league ranked above), so nothing new is stored */
  const RI=typeof lg2Split==='function'&&lg2Split()&&!G.unemp?raceInfo(G.user):null, LT=RI?G.teams.filter(t=>lg2Of(t.id)===RI.lg).map(t=>t.id):G.teams.map(t=>t.id);
  const rkv=RI?(s,tid)=>1+LT.filter(t=>s[1][t]>0&&s[1][t]<s[1][tid]).length:(s,tid)=>s[1][tid], N=RI?LT.length:G.teams.length||10, cutN=RI?(RI.dv?0:RI.cut):5;
  const x=i=>pl+(W-pl-pr)*i/(n-1), y=r=>pt+(H-pt-pb)*(r-1)/Math.max(1,N-1);
  const me=G.user, tids=compact?[me]:LT.slice().sort((a,b)=>(a===me)-(b===me));
  const path=tid=>{ const P=R.map((s,i)=>[x(i),y(rkv(s,tid))]); let d=`M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`; for(let i=1;i<P.length;i++){ const [x0,y0]=P[i-1],[x1,y1]=P[i], m=(x0+x1)/2; d+=` C${m.toFixed(1)} ${y0.toFixed(1)} ${m.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`; } return d; }; /* 점 사이를 수평 접선 곡선으로: 순위가 바뀐 날이 꺾은선보다 읽기 쉽다 */
  const lines=tids.map(tid=>{ const t=team(tid), mine=tid===me, col=mine?'var(--team-hi)':tpal(t)[3];
    return `<path d="${path(tid)}" fill="none" stroke="${col}" stroke-width="${mine?3.5:1.5}" stroke-opacity="${mine?1:.45}" stroke-linecap="round" stroke-linejoin="round"/>`+(mine&&!compact?`<circle cx="${x(n-1)}" cy="${y(rkv(R[n-1],tid))}" r="5" fill="${col}"/>`:''); }).join('');
  if(compact)return `<div class="rcw"><svg class="rchart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="날짜별 순위 변화">${cutN?`<line x1="${pl}" x2="${W-pr}" y1="${(y(cutN)+y(cutN+1))/2}" y2="${(y(cutN)+y(cutN+1))/2}" class="rc-cut"/>`:''}${lines}</svg></div>`;
  /* 오른쪽 구단 이름: 마지막 순위대로 세우고, 같은 순위(동률)는 겹치지 않게 아래로 민다. 이름과 선 끝은 가는 선으로 잇는다 */
  const gap=15, L=LT.map(tid=>{ const r=rkv(R[n-1],tid); return {tid,r,y0:y(r)}; }).sort((a,b)=>a.y0-b.y0||(a.tid===me)-(b.tid===me)); let prev=-1e9; for(const o of L){ o.y=Math.max(o.y0,prev+gap); prev=o.y; } const over=prev-(H-pb+4); if(over>0)for(const o of L)o.y-=over;
  const labels=L.map(o=>{ const mine=o.tid===me, tx=W-pr+18; return `<path d="M${x(n-1)+6} ${o.y0} L${tx-4} ${o.y}" class="rc-k"/><text x="${tx}" y="${o.y+4}" class="rc-l${mine?' me':''}"><tspan class="rc-r">${o.r}</tspan> ${esc(tshort(o.tid))}</text>`; }).join('');
  const months=[]; let lm=null; R.forEach((s,i)=>{ const m=dobj(s[0]).m; if(m!==lm){ lm=m; months.push([i,m]); } });
  const cut=(y(cutN)+y(cutN+1))/2;
  return `<div class="rcw"><svg class="rchart rchart-big" viewBox="0 0 ${W} ${H}" role="img" aria-label="날짜별 순위 변화">
    ${Array.from({length:N},(_,i)=>i+1).map(r=>`<line x1="${pl}" x2="${W-pr}" y1="${y(r)}" y2="${y(r)}" class="rc-h"/><text x="${pl-10}" y="${y(r)+4}" class="rc-a" text-anchor="end">${r}</text>`).join('')}
    ${cutN?`<rect x="${pl}" y="${pt-6}" width="${W-pr-pl}" height="${cut-pt+6}" class="rc-ps"/>
    <line x1="${pl}" x2="${W-pr}" y1="${cut}" y2="${cut}" class="rc-cut"/><text x="${W-pr-4}" y="${cut-5}" class="rc-a" text-anchor="end">${RI?esc(RI.lgN)+' 클라이맥스권':'가을야구권'}</text>`:''}
    ${months.map(([i,m])=>`<line x1="${x(i)}" x2="${x(i)}" y1="${pt-6}" y2="${H-pb}" class="rc-g"/><text x="${x(i)+4}" y="${H-10}" class="rc-a">${m}월</text>`).join('')}
    ${lines}${labels}</svg></div>`;
}

/* 뉴스: 얼굴과 종류 */
const NKC={이적:'good',선수:'acc',경기:'',분석:'warn',트레이드:'good',FA:'good',팬:'',구단:'bad'};
/* 트럭 시위 기사 그림: LED 전광판 트럭(문구가 흐른다) */
function truckArt(x){ const t=team(x.tid)||{}; const col=t.c1||t.color||'#c0392b';
  { const T=typeof TRUCK6!=='undefined'&&TRUCK6.img[String(x.tid)]; if(T){ /* 코덱스 가상 보도 사진 위에 전광판 문구를 얹는다. 본사 앞이면 본사 사진, 홈구장은 문구로 낮·밤을 고정해 같은 기사는 늘 같은 사진 */
    const sc=/본사/.test(x.where||'')?'headquarters_day':((String(x.line).length+(x.tid||0))%2?'stadium_night':'stadium_day'); const r=TRUCK6.rect[sc];
    return `<figure class="trk2"><img src="${T[sc]}" alt="${esc(x.where||'')} 팬 트럭 시위" loading="lazy"><div class="trk2-led" style="left:${r[0]*100}%;top:${r[1]*100}%;width:${r[2]*100}%;height:${r[3]*100}%"><div class="trk2-run">${esc(x.line)}</div></div><figcaption>${esc(x.where||'')} · 팬 모금 LED 전광판 트럭${x.sev===3?' · 나흘째':''}</figcaption></figure>`; } }
  return `<figure class="trk"><div class="trk-sky"></div><div class="trk-bld"><span>${esc(x.where||'')}</span></div><div class="trk-body" style="--tc:${col}"><div class="trk-led"><div class="trk-run">${esc(x.line)}&nbsp;&nbsp;&nbsp;&nbsp;${esc(x.line)}&nbsp;&nbsp;&nbsp;&nbsp;</div></div><div class="trk-cab"><i></i></div><b class="trk-w w1"></b><b class="trk-w w2"></b><b class="trk-w w3"></b></div><figcaption>팬 모금 LED 전광판 트럭${x.sev===3?' · 나흘째':''}</figcaption></figure>`; }
function newsItem(n,full){ const link=n.desk?fanThreadLink(n):lk, nw=!n.desk&&n.src!=='recap'&&(n.id||0)>newsSeen(); const p=n.ref!=null?G.players[n.ref]:null;
  return `<div class="news ${n.v>=2?'pos':n.v<=-2?'neg':''}${full?'':' sm'}${p?' wf':''}"${p?pAttr(p.id):pAttr(n.ref)}>${p?avImg(p):''}<div><span class="small muted">${nw?'<i class="nwdot"></i>':''}${n.k?`<span class="pill tag ${NKC[n.k]||''}" data-a="nk" data-v="${esc(n.k)}">${esc(n.k)}</span> `:''}${esc(n.o)}${n.by?` ${esc(n.by)} 기자`:''} · ${dsh(n.d)}</span><b>${ovNewsBadges(n)}${link(n.t)}</b>${n.img&&n.img.k==='truck'?truckArt(n.img):''}${n.b?`<p class="small">${link(n.b)}</p>`:''}${n.act&&full?`<button class="btn small news-act" data-a="${esc(n.act.a)}" data-v="${esc(n.act.v)}">${esc(n.act.l)}</button>`:''}${full?fanNewsControls(n):''}</div></div>`; }

/* 연도별 시즌 요약 */
const lyPreTag=()=>'<span class="pill ly-pre-tag">시작 전</span>';
const lyName=c=>c?esc(c.club||(c.tid!=null?tshort(c.tid):'')):'-';
/* a year before the start that the world never played: whatever the lore or the roster file gives */
function ssumPre(e,who){ const A=lyAwards(e.y), aw=k=>{ const x=A.find(a=>a.k===k); return x?`${esc(x.name)}${x.club?` <span class="muted">${esc(x.club)}</span>`:''}`:'-'; }, top=e.order.find(o=>o.rk===1), mine=e.order.find(o=>o.tid!=null&&o.tid===G.user);
  return `<tr class="ly-pre"><td>${e.y} ${lyPreTag()}</td><td>${e.champ?`${e.champ.tid!=null?badge(e.champ.tid,16)+' ':''}${lyName(e.champ)}${e.kind==='league'?' <span class="small muted">전·후기 통합</span>':''}`:'-'}</td><td>${lyName(e.runner)}</td><td>${top?lyName(top):'-'}</td><td>${aw('mvp')}</td><td>${aw('roy')}</td><td>${mine?`${mine.fin||mine.rk||'-'}${mine.fin||mine.rk?'위':''}${mine.w!=null?` · ${mine.w}-${mine.l}`:''}`:'<span class="muted">-</span>'}</td><td><span class="muted">-</span></td></tr>`; }
function seasonSummary(raw){ /* raw: 표만(PC 역사 칸) */
  const H=leagueYears().reverse(); if(!H.length)return ''; /* 12-04: 2025 derived postseason; cafe 12-17: years before the start (lore, roster file) from the shared league-year source, tagged 시작 전 */
  const who=x=>x?`${esc(x.name)} <span class="muted">${tshort(x.t)}</span>`:'-';
  const T=`<table class="ssum"><thead><tr><th>연도</th><th>우승</th><th>준우승</th><th>정규 1위</th><th>MVP</th><th>신인왕</th><th>${esc(tshort(G.user))}</th><th>내 재임 구단</th></tr></thead><tbody>${H.map(e=>{ if(!e.h)return ssumPre(e,who); const h=e.h, A=(G.awards||{})[h.y]; const ui=h.order.findIndex(o=>o.tid===G.user); const uo=h.order[ui];
    return `<tr class="${h.champ===G.user?'me':''}"><td>${h.y}${e.pre?' '+lyPreTag():''}</td><td>${h.champ!=null?`${badge(h.champ,16)} ${tshort(h.champ)}`:'-'}</td><td>${h.runner!=null?tshort(h.runner):'-'}</td><td>${pennantsOf(h).map(f=>tshort(f.tid)).join(' · ')}</td><td>${A&&awShown(A,'mvp')?who(A.mvp):A?'발표 전':'-'}</td><td>${A&&awShown(A,'mvp')?who(A.roy):A?'발표 전':'-'}</td><td>${G.startY!=null&&h.y<G.startY?'<span class="muted">창단 전</span>':`${kboFinalRank(h,G.user)||ui+1}위${uo?` · ${uo.w}-${uo.l}`:''}${h.champ===G.user?' · 우승':h.runner===G.user?' · 준우승':''}`}</td><td>${(()=>{ const s=((G.myC&&G.myC.seas)||[]).find(x=>x.y===h.y); return s?`${badge(s.tid,14)} ${esc(tshort(s.tid))} ${esc(myCLgTxt(s))} · ${s.w}-${s.l}`:'<span class="muted">-</span>'; })()}</td></tr>`; }).join('')}</tbody></table>`; return raw?T:csec('연도별 시즌 요약',`<div class="tw">${T}</div>`); }

