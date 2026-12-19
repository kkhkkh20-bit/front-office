/* ---------- 선수단 탭: 야구장 배치도 ---------- */
/* UI audit 12-10 #6: cards are 118 wide; SS/2B, 3B/P/1B and DH/C touched and the +N / order badges sat on the neighbour. Spread so every pair keeps 8px+ */
const FPOS={CF:[180,40],LF:[48,92],RF:[310,92],SS:[108,152],'2B':[252,152],'3B':[50,212],'1B':[310,212],P:[180,240],C:[180,298],DH:[48,298]};
const fname=p=>{ let n=p.name.includes(' ')?p.name.split(' ').pop():p.name; return n.length>4?n.slice(0,4):n; };
/* One toolbar for the first team and the complete list. Surface projected
   changes before opening the breakdown, using the contract eligibility counts. */
function rosterCountPanel(tid){ const r=rosterParts(tid,true), M=ROSTER_MAX, top=Math.max(r.now,r.next), need=top-M+1;
  const names=ids=>ids.map(id=>G.players[id]).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(p=>`<button class="lnk rcnt-n" data-a="player" data-v="${p.id}">${esc(p.name)}<i>${esc(posLabel(p))}${p.mil&&p.mil.until?` · ${dsh(p.mil.until)} 전역`:''}</i></button>`).join('');
  const item=(k,l,n,sign,cls)=>n?`<details class="rcnt-i${cls?' '+cls:''}" data-k="${k}"><summary>${l}&nbsp;<b data-n="${k}">${sign}${n}</b>명&nbsp;<span class="rcnt-c" aria-hidden="true">▾</span></summary><div class="rcnt-pop" role="list">${names(r.L[k])}</div></details>`:`<span class="rcnt-i zero" data-k="${k}">${l}&nbsp;<b data-n="${k}">0</b>명</span>`;
  const tone=top>=M?'bad':top>=M-2?'warn':'', changed=r.now!==r.next;
  const entry=entryOn()?playersOf(tid).filter(p=>p.e1).length:null,limit=entryLimit(),dev=ysN(tid);
  const label=[entry!=null?`1군 ${entry}/${limit}`:'',`정식 ${r.now}명`,`다음 개막 ${r.next}명`,`한도 ${M}명`,`육성 ${dev}/${YS_MAX}`].filter(Boolean).join(' · ');
  const summary=`<button type="button" class="btn small rcnt-tog roster-limit ${tone}" data-a="rcntMore" title="${esc(label)}" aria-label="정원 내역 · ${esc(label)}" aria-expanded="${!!UI.rcntMore}" aria-controls="roster-counts">
      <span class="rc-short">${top>M?'초과':top===M?'마감':'정원'}</span>
      <span class="rc-wide">${entry!=null?`<span>1군 <b>${entry}</b>/${limit}</span>`:''}<span>정식 <b>${r.now}</b>${changed?`<i aria-hidden="true">→</i><b class="${tone}">${r.next}</b>`:''}/${M}</span></span>
      ${MM_CHEV}</button>`;
  const detail=`<section class="rcnt more roster-counts" id="roster-counts" aria-label="정원 내역"${UI.rcntMore?'':' hidden'} tabindex="0">
    <div class="rcnt-top"><span>지금 정식 <b data-n="now">${r.now}</b></span>
      <span>다음 개막 <b class="${tone}" data-n="next">${r.next}</b> / 한도 <b data-n="max">${M}</b></span>
      <span>1군 <b>${entry??'–'}</b>/${limit}</span><span>육성 <b>${dev}</b>/${YS_MAX}</span></div>`
    +(r.rk+r.nx+r.mb+r.out+r.mx?'':`<div class="rcnt-parts rcnt-none"><span class="muted">다음 개막 전 합류·입대 예정 없음 (신인 <b data-n="rk">0</b> · 내년 입단 계약 <b data-n="nx">0</b> · 전역 <b data-n="mb">0</b> · 입대 <b data-n="out">0</b>)</span></div>`)+(r.rk+r.nx+r.mb+r.out+r.mx?`<div class="rcnt-parts">${item('rk','신인(올해 지명)',r.rk,'+')}${item('nx','내년 입단 계약',r.nx,'+')}${item('mb','개막 전 전역',r.mb,'+')}${item('out','개막 전 입대',r.out,'−')}${r.mx?item('mx','군 복무 중(개막 뒤 복귀, 세지 않음)',r.mx,'','ex'):''}</div>`:'')
    +(top>=M?`<p class="rcnt-warn" data-rcnt-warn>${r.next>=r.now?`다음 개막 ${r.next}명`:`지금 ${r.now}명`}으로 한도 ${M}명이 찼습니다. ${need}명을 정리(방출·트레이드·육성 전환)하기 전에는 FA·무적·트라이아웃 계약이 막힙니다.</p>`:'')+`</section>`;
  return {summary,detail};
}
function rosterPairControls(s){
  const names=s.ids.map(id=>G.players[id]?.name).filter(Boolean);
  const picked=names.map((name,i)=>`<button class="rpair-item" data-a="rPairPick" data-v="${s.ids[i]}" title="${esc(name)}" aria-label="${esc(name)} 선택 해제"><span>${esc(name)}</span> ×</button>`).join('');
  return `<span class="rpair-names" aria-live="polite">${picked||'선수 두 명 선택'}</span><button class="btn small primary" data-a="rPairCompare"${names.length!==2?' disabled':''}>비교 ${names.length}/2</button><button class="btn small" data-a="rPairExit">닫기</button>`;
}
function rosterManage(pairAvailable){
  const edit=typeof edrWhy==='function'&&!edrWhy();
  return moreMenu([
    pairAvailable&&{a:'rPairStart',l:'두 선수 비교'},
    {a:'noEditOpen',l:'등번호 정리'},
    {a:UI.trimOn?'trimClose':'trimOn',l:UI.trimOn?'정리 종료':trimNeed()?'로스터 정리':'정리 모드'},
    edit&&{a:'edrOpen',v:'tbl',l:'일괄 편집'}
  ],{label:'명단 관리',cls:'roster-manage',ico:'<span>관리</span>'+MM_DOTS});
}
/* FA·무적·트라이아웃 화면 한 줄 요약(같은 숫자) */
function rosterSumLine(tid=G.user){ if(G.unemp)return ''; const r=rosterParts(tid), full=Math.max(r.now,r.next)>=ROSTER_MAX; return `<p class="ros-sum${full?' bad':r.next>=ROSTER_MAX-2?' warn':''}" data-ros-sum>${esc(rosterSumTxt(tid))}${r.mx?` <span class="muted">· 개막 뒤 복귀 군 복무 ${r.mx}명은 세지 않음</span>`:''}${full?` <span class="ros-x">· 정리 전에는 계약 불가</span>`:''}</p>`; }
/* 배치도에서 고른 자리에 쓸 수 있는 선수들: 능력과 연봉을 먼저 */
/* cafe 12-15 (전력 구성에 이도류를 넣을 수 없다): the DH spot also lists our two-way pitchers (twDHCands, same rule for every club); '지명타자로' puts
   him at DH in both plan lineups and opens 경기 운영 계획, where the plan is agreed with the manager as usual. The 투수 spot already lists him. */
function fposTw(tid,d,pos,row){ if(pos!=='DH'||tid!==G.user||G.unemp)return ''; const L=twDHCands(tid,d)||[]; if(!L.length)return '';
  return `<div class="fpl-twh small muted">이도류 ${hiI('선발 등판이 없는 날, 등판 다음 날이 아니고 지치지 않았을 때 지명타자로 나갑니다. 모든 구단 같은 규칙입니다.')}</div>${L.map(p=>`<div class="fpl-tw">${row(p,'<span class="pill">이도류</span>')}<button type="button" class="btn small" data-a="depthTwDh" data-v="${p.id}">지명타자로</button></div>`).join('')}`; }
function fposList(tid,pos){ if(!pos)return '';
  const d=gpShowDepth(tid); const own=tid===G.user; const ps=playersOf(tid).filter(p=>own||!scoutReport(p).unseen||publicP(p)); const startIds=new Set(Object.values(d.ln).map(p=>p.id)); const y=G.year;
  const where=p=>!healthy(p)?`<span class="pill bad">${outTxt(p)}</span>`:isAway(p)?'<span class="pill">군 복무</span>':startIds.has(p.id)?`<span class="pill good">${d.ln[pos]&&d.ln[pos].id===p.id?'이 자리 주전':'다른 자리 주전'}</span>`:d.sp.includes(p)?`<span class="pill good">${d.sp.indexOf(p)+1}선발</span>`:d.pen.includes(p)?`<span class="pill">${d.pen.indexOf(p)===0?'마무리':'불펜'}</span>`:(entryOn()&&!p.e1)||d.futB.includes(p)||d.futP.includes(p)?'<span class="pill">2군</span>':'<span class="pill">벤치</span>';
  const st=p=>{ const h0=seasonTotal(p,y,'1군'); const h=(p.isP?h0&&h0.outs:h0&&h0.pa)?h0:seasonTotal(p,y,'퓨처스'); if(!h)return '기록 없음'; const f=h===h0?'':'2군 '; return p.isP?(h.outs?`${f}ERA ${pRate(h).era.toFixed(2)} · ${ipStr(h.outs)}이닝`:'-'):(h.pa?`${f}${h.pa}타석 · OPS ${fmt3(bRate(h).ops)} · ${h.hr}홈런`:'-'); }; /* 표본(타석)이 보여야 OPS를 믿을지 판단한다 */
  const row=(p,extra)=>`<button class="fpl-r" data-a="player" data-v="${p.id}">${avImg(p)}<span class="fpl-m"><b>${esc(p.name)}</b><i>${p.isP?`${p.th}투 · 체력 ${dv(p.r.sta)}`:`${POSS[p.pos]}${subsOf(p).length?' · '+subsOf(p).map(k=>POSS[k]).join('·'):''}`} · ${p.age}세 · ${st(p)}</i></span><span class="fpl-r2">${where(p)}${extra||''}</span><span class="fpl-o">${rchipRep(scoutReport(p))}<em>${money(p.sal)}</em></span></button>`;
  let L, title;
  if(pos==='P'){ const pit=ps.filter(p=>p.isP); const ord=p=>d.sp.includes(p)?d.sp.indexOf(p):d.pen.includes(p)?10+d.pen.indexOf(p):100-ovr(p); L=pit.sort((a,b)=>ord(a)-ord(b)); title=`투수 ${L.length}명`; }
  else { L=ps.filter(p=>!p.isP&&(pos==='DH'||p.pos===pos||(subsOf(p)||[]).includes(pos))).sort((a,b)=>posScore(b,pos)-posScore(a,pos)); title=`${POSK[pos]} 가능 ${L.length}명`; }
  const [fx,fy]=FPOS[pos]||[180,160]; const up=fy>=290; /* 1루·3루·투수는 아래로 편다: 위로 펴면 패널 위쪽에서 잘렸다(카페 11-08) */ const pos2=up?`bottom:${((330-(fy-26))/330*100).toFixed(1)}%`:`top:${((fy+26)/330*100).toFixed(1)}%`;
  return `<div class="fdd ${up?'up':''}" style="${pos2};--cx:${(fx/360*100).toFixed(1)}%"><div class="fdd-h"><b>${title}</b><button class="x" data-a="fpos" data-v="" aria-label="닫기">×</button></div><div class="fdd-l">${fposTw(tid,d,pos,row)}${L.map(p=>row(p,!p.isP&&pos!=='DH'?`<span class="small muted">수비 ${dv(defAt(p,pos))}</span>`:'')).join('')||'<p class="small muted">선수가 없습니다.</p>'}</div></div>`; }
function fieldSVG(tid,interactive,inline){
  const d=gpShowDepth(tid); const ps=playersOf(tid); const order=d.order||orderList(d.start,tid); const t=team(tid);
  const next=(projStarters(tid,1)[0]||{}).sp||null; /* 실제 선발 선택과 같은 예상(어제 던진 투수는 넘긴다, 검수 11-09zh) */
  const node=(pos)=>{ const [x,y]=FPOS[pos];
    let name='빈자리',stat='',cnt=0,face='',no=0,off=false,ov=null;
    if(pos==='P'){ const p=next; name=p?fname(p):'선발 미정'; face=p?faceSVG(p):''; ov=p?scoutReport(p).cur:null; const h0=p?seasonTotal(p,G.year,'1군'):null; const h=h0&&h0.outs?h0:p?seasonTotal(p,G.year-1,'1군'):null; stat=h&&h.outs?`${h===h0?'':String(G.year-1).slice(2)+'년 '}ERA ${pRate(h).era.toFixed(2)}`:'기록 없음'; }
    else { const p=d.ln[pos]; if(p){ name=fname(p); face=faceSVG(p); ov=scoutReport(p).cur; no=order.indexOf(p)+1; off=pos!=='DH'&&p.pos!==pos; const h0=seasonTotal(p,G.year,'1군'); const h=h0&&h0.pa?h0:seasonTotal(p,G.year-1,'1군'); stat=h&&h.pa?`${h===h0?'':String(G.year-1).slice(2)+'년 '}${fmt3(bRate(h).avg)} ${h.hr}홈런`:'기록 없음'; }
      cnt=pos==='DH'?0:ps.filter(q=>!q.isP&&q.pos===pos&&(!p||q.id!==p.id)).length; }
    const da=inline?`data-a="fpos" data-v="${pos}"`:interactive?`data-a="posSheet" data-v="${pos}"`:`data-a="tposSheet" data-v="${tid}:${pos}"`;
    const bx=x-59, by=y-24;
    const salP=pos==='P'?next:d.ln[pos]; const form=salP&&ov!=null?condLv(salP):null; if(salP)stat=`연봉 ${money(salP.sal)}`;
    return `<g class="pos${off?' ov':''}${inline&&UI.fpos===pos?' sel':''}" ${da} tabindex="0" role="button" aria-label="${POSK[pos]||'투수'} ${esc(name)}">
      <rect class="box" x="${bx}" y="${by}" width="118" height="48" rx="8"></rect>
      ${face?`<rect x="${bx+4}" y="${by+5}" width="38" height="38" rx="4" fill="#0a0f13"></rect><image href="${face}" x="${bx+4}" y="${by+5}" width="38" height="38"></image>`:''}
      <text class="pl" x="${bx+46}" y="${by+13}">${pos==='P'?'다음 선발':POSS[pos]}${off?' *':''}</text>
      <text class="pn" x="${bx+46}" y="${by+28}">${esc(name)}</text>
      <text class="ps" x="${bx+46}" y="${by+40}">${stat}</text>
      ${ov!=null?`<text class="ovt" style="fill:${rcol(ov)}" x="${bx+104}" y="${by+27}" text-anchor="middle">${dv(ov)}</text>`:''}
      ${form?`<g transform="translate(${bx+97} ${by+31}) scale(.875)" role="img" aria-label="컨디션 ${form.l} (${form.text})"><title>컨디션 ${form.l} (${form.text})</title>${conditionArt(form)}</g>`:''}
      ${no?`<circle class="ord" cx="${bx+4}" cy="${by+5}" r="8"></circle><text class="ordt" x="${bx+4}" y="${by+8.5}" text-anchor="middle">${no}</text>`:''}
      ${cnt?`<circle class="bd" cx="${bx+114}" cy="${by+4}" r="8"></circle><text class="bdt" x="${bx+114}" y="${by+7.5}" text-anchor="middle">+${cnt}</text>`:''}
    </g>`; };
  return `<svg class="field" viewBox="-14 -10 388 350" role="group" aria-label="포지션 배치도">
    <path d="M180 322 L14 156 A234 234 0 0 1 346 156 Z" fill="var(--grass)"></path>
    <path d="M180 312 L272 220 L180 128 L88 220 Z" fill="var(--dirt)"></path>
    <path d="M180 290 L250 220 L180 150 L110 220 Z" fill="var(--grass2)"></path>
    <circle cx="180" cy="220" r="11" fill="var(--dirt)"></circle>
    ${[[180,302],[262,220],[180,138],[98,220]].map(([x,y])=>`<rect x="${x-5}" y="${y-5}" width="10" height="10" transform="rotate(45 ${x} ${y})" fill="var(--chalk)"></rect>`).join('')}
    ${inline&&UI.fpos?'<rect x="0" y="0" width="360" height="330" fill="transparent" data-a="fpos" data-v=""></rect>':''}${Object.keys(FPOS).map(node).join('')}
  </svg>`;
}
/* 선수단 하위 탭(사용자 11-17: 엔트리 관리가 너무 아래). PC는 위 두 번째 줄(fm-sub)에 걸고, 수·버튼·야수/투수는 본문 첫 줄 하나로 */
/* 3군(잔류군) 태그(03c_third_squad sq3Tag): 1군 밖에서 2군 출전이 거의 없는 선수(육성)와 장기 부상 선수(재활). long: 선수 창에서 이유까지 */
function sq3Pill(p,long){ let t=null; try{ t=sq3Tag(p); }catch(e){} if(!t)return ''; const C=coachesOf(p.team), who=t.k==='rehab'?'재활군 코치':p.isP?'잔류군 투수코치':'잔류군 타격·수비코치', has=t.k==='rehab'?coachActiveNow(C.rh):coachActiveNow(C[p.isP?'rs':'rb']);
  const tip=`3군(잔류군) · ${SQ3_TAG[t.k]}: ${t.why}. ${has?who+'가 맡습니다':t.k==='rehab'?'재활군 코치가 없어 1군·2군 컨디셔닝코치가 회복을 돕습니다':'잔류군 코치가 없어 2군 코치진이 그대로 맡습니다'}.`;
  return `<span class="pill sq3 ${t.k}" title="${esc(tip)}">3군·${SQ3_TAG[t.k]}</span>${long?`<span class="small muted sq3-why"> ${esc(t.why)} · ${has?who+' 담당':'2군 코치진 담당'}</span>`:''}`; }
function depthCards(value){
  const key='fronttime-depth-cards';
  if(value!==undefined){
    UI.depthCards=value==='cards';
    try{localStorage.setItem(key,UI.depthCards?'1':'0');}catch(e){}
  }else if(UI.depthCards==null){
    try{UI.depthCards=localStorage.getItem(key)==='1';}catch(e){UI.depthCards=false;}
  }
  return UI.depthCards;
}
function rosterTabs(){ const tid=UI.rosterTeam??G.user; const own=tid===G.user;
  /* 포지션별 리그 전력 진단은 전력 구성 아래에서 독립 탭으로 분리한다. */
  { UI.it=UI.it||{}; if(own&&UI.rlayout==='entry'){ UI.it.roster='ent'; UI.rlayout='table'; } const r=UI.it.roster; if(r==='bat'||r==='pit'){ UI.seg=r; UI.it.roster='list'; } else if(r==='field'||r==='glance'||r==='fut'){ UI.it.roster='depth'; } else if(r==='st'||r==='sal'){ UI.it.roster='list'; UI.rlayout=r==='st'?'growth':'table'; if(r==='sal'){ const k=UI.seg==='pit'?'pit':'bat'; UI.rview={...(UI.rview||{}),[k]:'pay'}; UI.rcols={...rcolLoad(),[k]:RVIEW.pay[1][k].slice()}; } } else if(r==='cmp')UI.it.roster='list'; }
  const RT=[...(own?[]:[['home','개요']]),['list','선수 명단'],['dc','뎁스 차트'],...(own?[['ent','엔트리 관리'],['diag','포지션 진단']]:[]),['depth','전력 구성'],...(own?[['gplan','경기 운영 계획']]:[]),...(own?[]:[['staff','스태프']]),...(own?[['plan','선수단 계획'],['ptime','출전 시간'],['sat','만족도'],['mil','병역']]:[])]; /* owner 11-27: 선수단 만족도 (39e_profile_tabs satView) */ /* 카페 11-20: 포지션 진단을 앞쪽으로 */
  const it=inTabs('roster',RT,'list'); /* owner 12-19 (second round): 뎁스 차트 is its own tab right after 선수 명단; the roster opens on 선수 명단 again */ it.bar=it.bar.replace('class="seg itabs','class="seg itabs rt-tabs'); if(fmOn())it.bar=it.bar.replace(new RegExp('<button[^>]*data-v="roster:(gplan|traits)"[^>]*>[^<]*</button>','g'),''); /* owner 12-13: 특성 도감 opens from the player 특성 box / 데이터 분석, not a roster tab */ /* owner 12-09: 경기 운영 계획 lives in its own sidebar entry (경기 운영); hidden from the roster top tabs */ /* 구단주 11-26: 빨간 구단색 밑줄이 진단 경고처럼 보여 선수단 탭 선택 표시는 중립색 */
  return {RT,it}; }
function rosterSubRow(){ const tid=UI.rosterTeam??G.user; if(G.unemp||tid===G.user&&(UI.trimOn||trimNeed()&&!UI.trimHidden))return ''; /* 정리 모드는 단일 패널: 탭 대신 제목 */
  const {RT,it}=rosterTabs(); if(it.cur==='gplan'&&tid===G.user){ return `<nav class="subtabs gp-top" aria-label="경기 운영">${gpTabButtons()}</nav>`; } /* owner 12-10: 경기 운영 is its own section; its row is 수비·공격·투수 (gp-tabs lifted by fmTabBars) */ return `<nav class="subtabs rt-tabs" aria-label="선수단 하위 메뉴">${RT.filter(([k])=>k!=='gplan').map(([k,l])=>`<button data-a="itab" data-v="roster:${k}" class="${it.cur===k?'on':''}">${l}</button>`).join('')}</nav>`; }
/* cafe 12-18 (선수 명단 UI): roster groups of one side (주전/로테이션, 백업, 부상, 군 복무, ... and the bottom 이도류 rows). A two-way player is listed once:
   in 주전 when he bats today (gpShowDepth DH), on the pitching side when he pitches, and in the bottom group only when no other group lists him. Pure view */
function rosterGroups(tid,seg,d,rv,vis,rookies){
  const posOf={}; for(const k in d.ln)posOf[d.ln[k].id]=k;
  let groups;
  if(seg==='bat'){
    const lineup=d.order||orderList(d.start,tid);
    const posf=p=>posOf[p.id]?POSS[posOf[p.id]]+(posOf[p.id]!==p.pos&&posOf[p.id]!=='DH'?`(${POSS[p.pos]})`:''):POSS[p.pos];
    groups=[['주전',lineup,posf],[entryOn()?'1군 백업':'백업',d.bench],['부상·정지·미계약',d.inj.filter(p=>!p.isP)],['군 복무',awayOf(tid).filter(p=>!p.isP&&milServing(p))],['대표팀 차출',awayOf(tid).filter(p=>!p.isP&&!milServing(p)&&!(typeof sisFlAwayOn==='function'&&sisFlAwayOn(p)))],['교육리그 파견',awayOf(tid).filter(p=>!p.isP&&!milServing(p)&&typeof sisFlAwayOn==='function'&&sisFlAwayOn(p))],['입단 예정',rookies.filter(p=>!p.isP)]];
  } else {
    const role=arr=>p=>arr===d.pen?(arr.indexOf(p)===0?'마무리':arr.indexOf(p)<4?'필승조':'추격조'):arr===d.sp?(arr.indexOf(p)+1)+'선발':posLabel(p);
    groups=[['선발 로테이션',d.sp,role(d.sp)],[entryOn()?'1군 불펜':'불펜',d.pen,role(d.pen)],['부상·정지·미계약',d.inj.filter(p=>p.isP)],['군 복무',awayOf(tid).filter(p=>p.isP&&milServing(p))],['대표팀 차출',awayOf(tid).filter(p=>p.isP&&!milServing(p)&&!(typeof sisFlAwayOn==='function'&&sisFlAwayOn(p)))],['교육리그 파견',awayOf(tid).filter(p=>p.isP&&!milServing(p)&&typeof sisFlAwayOn==='function'&&sisFlAwayOn(p))],['입단 예정',rookies.filter(p=>p.isP)]];
  }
  const other=rv==='table'?playersOf(tid).filter(p=>!!p.isP!==(seg==='pit')).map(p=>{ const o=twOther(p); return o&&rline(o)?o:p.tw&&p.tw.m==='two'&&p.tw.r?twFlat(p):null; }).filter(Boolean):[]; /* cafe 12-16: a two-way rookie with no record yet still shows on the other side's list */
  const f2all=(seg==='bat'?d.futB:d.futP).filter(vis); const sc=UI.rscope||'one';
  if(sc==='two')groups=[['2군',f2all]]; else if(sc==='ys')groups=[['육성',f2all.filter(p=>p.ys)]]; else if(sc==='all')groups=groups.concat([['2군',f2all]]); /* cafe 12-16: 육성 선수만 보기 */
  { /* cafe 12-17: the other-side row follows where the player is (1군 entry or 2군) and is left out when he is already listed (an agreed DH); its slot reads 이도류, not the stored fielding spot */
    const farmIds=new Set([...d.futB,...d.futP].map(p=>p.id)), listed=new Set(groups.flatMap(([,arr])=>arr.map(p=>p.id)));
    const show=other.filter(o=>!listed.has(o.id)&&(sc==='all'||(sc==='one')!==farmIds.has(o.id)&&!(sc==='ys'&&!o.ys)));
    for(const o of show){ const b=twReal(o); if(!o.isP&&b&&b.isP&&b.tw&&!b.tw.pos)o.pos='DH'; } /* a pitcher's bat has no fielding spot: 지명, not twFlat's default 1루 (copies only) */
    if(show.length)groups.push(['이도류 '+(seg==='pit'?'투구':'타격'),show,()=>'이도류']); }
  return {groups,f2all,sc}; }
function rosterView(){
  const tid=UI.rosterTeam??G.user; const own=tid===G.user; const t=team(tid);
  if(!own){ const {it}=rosterTabs(), bar=fmOn()?'':it.bar; if(it.cur==='dc')return dcView(tid,bar); if(it.cur==='home')return bar+clubFm(tid); if(it.cur==='staff')return bar+`<section class="ws-own club-profile-staff-view">${clubProfileStaff(tid)}</section>`; /* owner 11-27: our 구단 정보 page and the staff lists, read-only */ /* owner 11-27: other clubs use our roster tabs (개요 · 선수 명단 · 전력 구성), read-only */
    const S=publicRosterState(tid), want=it.cur==='depth'?'depth':'list'; if(S.mode!==want)UI.publicRosters={...(UI.publicRosters||{}),[tid]:{...S,mode:want}}; return bar+publicDomesticRoster(tid); }
  if(own&&(UI.trimOn||trimNeed()&&!UI.trimHidden)){ if((UI.it||{}).roster==='mil'&&!G.unemp)return `<div class="row" style="margin-bottom:8px"><button class="btn small" data-a="go" data-v="roster:list">‹ 로스터 정리로</button></div>`+milView(); return trimCard(); } /* cafe 12-08 (첼시챔스우승하자): 병역 관리 stays reachable during the March trim; enlisting frees roster spots */ /* 정리는 단일 작업 패널: 일반 선수 명단·탭이 후보 공간을 나눠 갖지 않는다. */
  const d=gpShowDepth(tid); /* agreed game-plan lineup (cafe 12-12) */
  const vis0=p=>tid===G.user||!scoutReport(p).unseen||publicP(p);
  const {it}=rosterTabs(); const rv=UI.rlayout||(UI.rview==='card'?'card':'table'); const fm=fmOn(); const bar=fm?'':it.bar; const seg=UI.seg==='pit'?'pit':'bat'; /* PC: 하위 탭은 위 두 번째 줄(rosterSubRow)에 있다 */
  const rookies=own?Object.values(G.players).filter(p=>p.team===G.user&&p.joinY>G.year):[];
  const RGRP={IF:['1B','2B','3B','SS','DH'],OF:['LF','CF','RF']}; /* home roster buttons count 내야수 (with DH) and 외야수 as groups (cafe review 11-22) */ const rposHit=(p,k)=>RGRP[k]?RGRP[k].includes(p.pos):p.pos===k;
  const pf=(UI.rpos=UI.rpos||{bat:'all',pit:'all'})[seg];
  const vis=p=>own||!scoutReport(p).unseen||publicP(p);
  const segT=`<div class="seg rseg"><button data-a="seg" data-v="bat" class="${seg==='bat'?'on':''}">야수 ${playersOf(tid).filter(p=>!p.isP&&vis0(p)).length}</button><button data-a="seg" data-v="pit" class="${seg==='pit'?'on':''}">투수 ${playersOf(tid).filter(p=>p.isP&&vis0(p)).length}</button></div>`;
  const headX=own?trimCard():'';
  const fieldC=`<section class="card"><div class="row between"><h2 class="sec">포지션 배치도</h2><span class="small muted">${own?'':'현재 능력 기준'}</span><button type="button" class="tc-i" data-a="itab" data-v="roster:dc">뎁스 차트 ›</button></div><div class="fwrap">${fieldSVG(tid,own,true)}${fposList(tid,UI.fpos||null)}</div><p class="small tipme fpl-h">자리를 누르면 그 자리에 쓸 수 있는 선수가 펼쳐집니다. 투수 자리를 누르면 투수 전원이 나옵니다.</p><p class="small muted">오른쪽 색 숫자는 현재 능력(종합)입니다. 원 숫자는 타순, +는 같은 포지션 선수 수, *는 본래 포지션이 아닌 자리입니다.${own?'':' 평가가 없는 선수는 숫자가 비어 있습니다.'}</p></section>`;
  if(it.cur==='dc')return dcView(tid,headX+bar); /* 12-19 뎁스 차트 (76b_depth_chart) */
  if(it.cur==='depth'){
    const legacy=depthCards(), FS=futSquadView(tid,legacy);
    /* owner 12-19 (뎁스 차트 third round): the park picture lives in 뎁스 차트 only; 전력 구성 gives its room to the 1군 / injury / 2군 lists and links there */
    const dcBtn='<button type="button" class="tc-i" data-a="itab" data-v="roster:dc">뎁스 차트에서 보기</button>';
    const first=csec(`1군 야수 · 벤치 · 투수진 <span class="small muted">${G.mgr[tid]?esc(G.mgr[tid].name)+' 감독':''}</span>`,UI.lufView==='field'?lineupFieldPanel(tid):UI.lufView==='rest'&&own&&typeof rrPanel==='function'?rrPanel(tid):glancePitch(tid),dcBtn+lineupFieldToggle()).replace('<section class="card">','<section class="card" data-wsl="1군 야수·투수진">');
    const mode=`<button class="tc-i" data-a="depthCards" data-v="${legacy?'list':'cards'}">${legacy?'이어 보기':'기존 보기'}</button>`;
    const switcher=`<div class="seg depth-nav${legacy?'':' depth-inline'}">${legacy?'':['1군 야수·투수진','2군 야수','2군 투수'].map((v,i)=>`<button data-a="depthJump" data-v="${v}">${i?v:'1군'}</button>`).join('')}${mode}</div>`;
    if(legacy)return headX+bar+switcher+fmCols(first.replace('data-wsl="1군 야수·투수진"','data-wsl="1군 야수·투수진" data-wsw="2"')+FS.injC)+FS.farm; /* the 1군 list takes the park card's old column: 1군 + 부상 on one page, the 2군 lists on the next */
    // One scroll per column. Keep the full card sequence on a phone.
    const content=matchMedia('(max-width:699px)').matches?first+FS.farm+FS.injC:
      `<div class="depth-stack" data-wsl="1군 · 부상">${first+FS.injC}</div><div class="depth-stack" data-wsl="2군">${FS.farm}</div>`;
    return headX+bar+switcher+content;
  }
  if(it.cur==='gplan'&&own)return headX+gpView(); /* 12-06g 경기 운영 계획 (46_game_plan) */
  if(it.cur==='plan'&&own)return headX+bar+(fmOn()?planFM():plannerCard()); /* PC: FM식 선수단 계획표(25_squad_glance.js) */
  if(it.cur==='mil'&&tid===G.user)return headX+bar+milView();
  if(it.cur==='sat'&&own)return headX+bar+satView();
  if(it.cur==='ptime'&&own)return headX+bar+ptView(); /* owner 11-27: squad status (39f_squad_status) */
  if(it.cur==='lineup')return headX+bar+lineupCard(tid);
  if(it.cur==='staff')return headX+bar+staffCard(tid);
  if(it.cur==='field')return headX+bar+fieldC;
  if(it.cur==='diag'){
    const fut=UI.diagFutures===true;
    const tabs=['1군','퓨처스 (2군)'].map((l,i)=>`<button class="tc-i${fut===!!i?' on':''}" style="margin:0" data-a="diagLevel" data-v="${i}" aria-pressed="${fut===!!i}">${l}</button>`).join('');
    return headX+bar+`<div class="row diag-lv" style="justify-content:flex-start;gap:0;flex:0 0 auto" aria-label="진단 대상">${tabs}</div>`+posDiag('bat',fut)+posDiag('pit',fut);
  }
  if(it.cur==='ent'||rv==='growth'){ const entry=it.cur==='ent', mode=entry?'entry':'growth', k=seg==='pit'?'pit':'bat', es=UI.entSort?.[k]||(k==='pit'?'era':'ops'), controls=filterBar({id:'roster-special',inline:true,reset:false,groups:entry?[{l:'선수',a:'seg',cur:seg,def:'bat',opts:[['bat','야수'],['pit','투수']]},{l:'2군 정렬',a:'entSort',cur:k+':'+es,def:k+':'+(k==='pit'?'era':'ops'),opts:ENT_SORT[k].map(([v,l])=>[k+':'+v,l])}]:[{l:'보기',a:'rviewMode',cur:rv,def:'table',opts:rosterLayoutOptions()}]});
    return `<div class="roster-special ws-own" data-roster-mode="${mode}">${headX}${bar}${controls}<div class="roster-special-body" tabindex="0" role="region" aria-label="${entry?'엔트리 편집':'성장 추이'}">${entry?entView(true):teamGrowCard()||csec('팀 성장 추이','<p class="small muted">두 달 이상 기록이 쌓이면 1군 전력과 유망주 잠재의 변화를 보여 줍니다.</p>')}</div></div>`; }
  const {groups:G0,f2all,sc}=rosterGroups(tid,seg,d,rv,vis,rookies); let groups=G0;
  const rq=''; const stf=UI.rstf||'all'; const keep=p=>vis(p)&&rosterMilKeep(p)&&(!rq||p.name.includes(rq))&&rstHit(p,stf)&&(pf==='all'||(seg==='bat'?rposHit(p,pf):(pf==='SP'?isSPr(p):!isSPr(p))));
  groups=groups.map(([g,arr,f])=>[g,arr.filter(keep),f]);
  const chipsP=seg==='bat'?[['all','전체'],['IF','내야'],['OF','외야'],...['C','1B','2B','3B','SS','LF','CF','RF'].map(k=>[k,POSS[k]])]:[['all','전체'],['SP','선발형'],['RP','불펜형']];
  const posCnt=k=>playersOf(tid).filter(p=>vis(p)&&(seg==='bat'?!p.isP&&rposHit(p,k):p.isP&&(k==='SP'?isSPr(p):!isSPr(p)))).length;
  const posOpts=chipsP.map(([k,l])=>[k,`${l}${k!=='all'?` <i class="cnt">${posCnt(k)}</i>`:''}`]);
  UI._own=own;
  const f2=f2all.filter(keep); const f2n=f2.filter(p=>!p.ys).length, ysn=f2.filter(p=>p.ys).length;
  const farmTitle=seg==='bat'?'2군 야수':'2군 투수';
  const farmCount=`${farmTitle} ${f2n}명${ysn?` · 육성 ${ysn}명`:''}`;
  const futLink=f2.length&&sc==='one'?`<div class="row r2link"><button class="btn small" data-a="rShowFarm">${farmCount} 펼치기</button><button class="btn small" data-a="rosterCard" data-v="${farmTitle}">전력 구성 ›</button></div>`:'';
  const pairAvailable=own&&!G.unemp&&rv!=='card';
  const pair=pairAvailable&&UI.rPair?.team===tid&&UI.rPair.seg===seg?UI.rPair:null;
  const preferred=rosterClassic()?'classic':'table', classic=rv==='table'&&preferred==='classic';
  const body=rv==='card'?sqCards(groups):rosterTable(groups,seg==='pit',{rate:rv==='rate',pair,classic,showFarm:sc==='all'}); /* 12-11 owner: 능력치 = same table, filters and sort, fixed rating columns */
  /* Keep the reserve link outside the horizontally scrolling table at every width. */
  const counts=own&&!G.unemp?rosterCountPanel(tid):null;
  const basis=statBasis(), customSeason=UI.rsea&&UI.rsea!=='cur'||statY()!==G.year;
  return `<div class="roster-page" data-ws-fixed>${headX}${fm?'':`<div class="roster-navigation">${it.bar}</div>`}
    <section class="card roster-list"><div class="row roster-caption roster-actions${UI.rcntMore?' counts-open':''}"${counts?' data-rcnt':''}>
    ${segT.replace('seg rseg','seg rseg rseg-cap')}
    <h2 class="sec" aria-label="${seg==='bat'?'야수':'투수'} 명단"></h2>
    <div class="roster-pager-slot" role="group" aria-label="명단 열 이동"><span class="roster-pager-label">열</span></div>
    <div class="roster-tools">${filterBar({id:'roster',quick:fm?3:1,cls:'roster-fbar',groups:[{l:'범위',a:'rscope',cur:sc,def:'one',short:true,opts:[['one','1군'],['two','2군'],['ys','육성'],['all','전체']]},{l:seg==='bat'?'포지션':'유형',a:'rpos',cur:pf,def:'all',opts:posOpts},{l:'보기',a:'rviewMode',cur:rv==='table'?preferred:rv,def:preferred,opts:rosterLayoutOptions()},{l:'상태',a:'rstf',cur:stf,def:'all',opts:RST_OPTS},rosterMilGroup(),{l:'시즌',a:'rsea',cur:UI.rsea||'cur',def:'cur',opts:[['cur',`${statY()} 시즌`],...(statY()===G.year?RSEA_RECENT.map(([k,d,l])=>[k,l]):[]),['prev',`${statY()-1} 시즌`],['car','통산']]}],extra:`<div class="roster-filter-body"><span class="small muted roster-basis">${esc(basis)}</span></div>`})}${wide()?rEditBtn():''}</div>
    ${customSeason?`<span class="roster-alt-season">${esc(basis)}</span>`:''}
    ${counts?counts.summary+rosterManage(pairAvailable&&!pair)+counts.detail:''}</div>${pair?`<div class="row rpair" role="group" aria-label="선수 비교">${rosterPairControls(pair)}</div>`:''}${body}${futLink}
    <p class="small muted">열 제목을 누르면 그 기준으로 정렬합니다(한 번 더 누르면 반대로). 종합은 현재 능력, 잠재력은 코치진·스카우트 평가입니다.${own?' 사기는 표정, 컨디션은 화살표(-5~+5), 피로는 막대(0~100)로 표시합니다.':' 다른 구단 선수의 잠재력·기분·피로는 알 수 없습니다.'} 주전과 타순은 감독이 정합니다.</p></section></div>`;
}
/* Use the same per-save edit toggle on both layouts. The mobile tab row
   and the desktop toolbar are mutually exclusive. */
function rEditBtn(cls=''){
  const own=G&&!G.unemp&&UI.tab==='roster'&&(UI.rosterTeam==null||UI.rosterTeam===G.user);
  return own&&!edrLockWhy()?edrRosBtn(cls):'';
}
function rosterLayoutOptions(){
  return [['table','목록'],['classic','클래식'],['rate','능력치'],['card','상세'],['growth','성장 추이']];
}
/* Switching desktop / touch layouts must not change the other table preference,
   the saved columns or the career. */
function rosterClassic(on){
  const desktop=fmOn(), field=desktop?'_rosterClassic':'_rosterClassicMobile';
  const key=desktop?'fronttime-roster-classic':'fronttime-roster-classic-mobile';
  if(typeof on==='boolean'){
    UI[field]=on;
    try{ if(on)localStorage.setItem(key,'1');else localStorage.removeItem(key); }catch(e){}
  }else if(UI[field]==null){
    try{ UI[field]=localStorage.getItem(key)==='1'; }catch(e){ UI[field]=false; }
  }
  return UI[field];
}
/* 12-11 owner (UI reference mockup 8): ratings at a glance. Real rating keys only (batters 6, pitchers 3); the 현재 column (overall number + yearly change) is labelled 종합 here; 잠재력 and three season stats that follow the 시즌 filter */
const RATE_KEYS={bat:['cur','pos','fut','age','cond','t_con','t_pow','t_eye','t_spd','t_def','t_vit','avg','hr','ops'],pit:['cur','pos','fut','age','cond','t_stf','t_ctl','t_sta','velo','era','ip','so']};
/* 엔트리 관리(카페 피드백 11-09v): 1군 말소·2군 콜업을 한곳에서. 엔트리는 감독 권한이라 단장은 건의(reqEntry)만, 불가 사유는 엔진 문구(upWhy) 그대로.
   2군은 올해 퓨처스 성적과 성적순 정렬 */
const ENT_SORT={bat:[['cur','종합'],['ops','OPS'],['avg','타율'],['hr','홈런'],['pa','타석']],pit:[['cur','종합'],['era','ERA'],['ip','이닝'],['k9','K/9'],['whip','WHIP']]};
function entLine(p,lvl,y){ const h=seasonTotal(p,y,lvl); if(!h||!(p.isP?h.outs:h.pa))return null; if(p.isP){ const r=pRate(h); return {h,era:r.era,ip:h.outs,k9:r.k9,whip:r.whip,t:`ERA ${r.era.toFixed(2)} · ${ipStr(h.outs)}이닝 · K/9 ${r.k9.toFixed(1)} · WHIP ${r.whip.toFixed(2)}`}; } const r=bRate(h); return {h,avg:r.avg,ops:r.ops,hr:h.hr||0,pa:h.pa,t:`타율 ${fmt3(r.avg)} · OPS ${fmt3(r.ops)} · ${h.hr||0}홈런 · ${h.pa}타석`}; }
function entView(embedded){ const on=entryOn(), pit=UI.seg==='pit', k=pit?'pit':'bat'; const y=period()==='pre'||period()==='off'&&!(G.cal&&G.day>G.cal.end)?G.year-1:G.year; const m=G.mgr[G.user];
  const sk=(UI.entSort=UI.entSort||{bat:'ops',pit:'era'})[k]; const ps=playersOf(G.user).filter(p=>!!p.isP===pit);
  const ent=playersOf(G.user).filter(p=>p.e1), e1=ps.filter(p=>p.e1).sort((a,b)=>ovr(b)-ovr(a));
  const f2=ps.filter(p=>!p.e1&&!(p.joinY>G.year)).map(p=>({p,s:entLine(p,'퓨처스',y)}));
  const sv=x=>sk==='cur'?ovr(x.p):x.s?x.s[sk]:null, low=sk==='era'||sk==='whip';
  f2.sort((a,b)=>{ const A=sv(a),B=sv(b); if(A==null||B==null)return (A==null)-(B==null)||ovr(b.p)-ovr(a.p); return low?A-B:B-A; });
  const msg=id=>UI.entMsg&&UI.entMsg.id===id?`<div class="note small">${esc(UI.entMsg.t)}</div>`:'';
  const nm=p=>`<button class="nm lnk" data-a="player" data-v="${p.id}"><span class="ent-n">${esc(p.name)} <span class="small muted">${posLabel(p)} · ${p.age}세</span></span>${abilPot(p)}</button>`; /* 선수 명단과 같은 색 꼬리표·증감·잠재력 별(카페 11-19) */
  const row1=p=>{ const s=entLine(p,'1군',y); return `<div class="item ent-r" style="cursor:default">${nm(p)}<span class="sub">${s?esc(s.t):'올해 1군 기록 없음'}${!healthy(p)?` · <b class="bad">${esc(outTxt(p))}</b>`:''}</span><div class="rt">${on?(()=>{ const b=entryBtnState(p,false), w=b.on?entryDownWarn(p):''; return `<button class="btn small" data-a="reqDown" data-v="${p.id}" ${b.on?'':'disabled'}>말소 건의</button>${b.why?`<span class="small muted ent-why">${esc(b.why)}</span>`:''}${w?`<span class="small warn ent-why">${esc(w)}</span>`:''}`; })():''}</div>${msg(p.id)}</div>`; };
  const row2=({p,s})=>{ const bs=entryBtnState(p,true), ok=bs.on; /* 12-17 QC: off mid-series too */ return `<div class="item ent-r" style="cursor:default">${nm(p)}<span class="sub">${s?`퓨처스 ${esc(s.t)}`:'올해 퓨처스 기록 없음'}${p.ys?' · 육성선수':''}</span><div class="rt">${on?`<button class="btn small${ok?' primary':''}" data-a="reqUp" data-v="${p.id}" ${ok?'':'disabled'}>콜업 건의</button>${ok?'':`<span class="small muted ent-why">${esc(bs.why)}</span>${sp2UpBtn(p)}`}`:''}</div>${msg(p.id)}</div>`; };
  const seg=`<div class="seg"><button data-a="seg" data-v="bat" class="${pit?'':'on'}">야수</button><button data-a="seg" data-v="pit" class="${pit?'on':''}">투수</button></div>`;
  const sorts=`<div class="ent-sort"><span class="small muted">정렬</span> <span class="chips" role="group" aria-label="2군 정렬">${ENT_SORT[k].map(([v,l])=>`<button data-a="entSort" data-v="${k}:${v}" class="${sk===v?'on':''}">${l}</button>`).join('')}</span></div>`; /* .chips를 바로 두면 휴대폰에서 '검색·필터 설정'으로 접힌다 */
  const intro=`<div class="ent-head"><div class="row between"><b>엔트리 관리</b><span class="pill${ent.length>=entryLimit()?' warn':''}">1군 ${on?ent.length:'-'}/${entryLimit()}</span></div>
    <p class="small tipme">${on?`1군 엔트리는 ${m?esc(m.name)+' ':''}감독이 정합니다. 단장이 <b>말소·콜업을 건의</b>하고 감독이 받아들이면 바로 바뀝니다. 말소한 선수는 10일이 지나야 다시 등록할 수 있습니다. ${hiI('1군이 꽉 찼으면 감독이 같은 쪽 선수 한 명을 내립니다. 말소한 자리는 감독이 같은 쪽(투수는 투수, 내야는 내야) 2군 선수로 먼저 채웁니다. 같은 날 다른 2군 선수를 콜업 건의하면 감독이 채운 선수 대신 그 선수가 올라갑니다.')}`:'1군 엔트리는 개막 직전부터 포스트시즌까지 운영합니다. 지금은 명단과 지난 기록만 볼 수 있습니다.'}</p>${psEntryLine()}${embedded?'':seg}</div>`;
  return `<section class="card"><div class="row between"><h2 class="sec">1군 ${pit?'투수':'야수'} ${e1.length}명</h2><span class="small muted">${y} 1군 성적</span></div>${intro}${e1.map(row1).join('')||'<p class="small muted">없습니다.</p>'}</section>
  <section class="card"><div class="row between wrapr"><h2 class="sec">2군 ${pit?'투수':'야수'} ${f2.length}명</h2><span class="small muted">${y} 퓨처스 성적순</span></div>${embedded?'':sorts}${f2.map(row2).join('')||'<p class="small muted">없습니다.</p>'}</section>`; }
function statY(){ const per=period(); return per==='season'||per==='post'||(G.cal&&G.cal.y===G.year&&G.day>G.cal.end)?G.year:G.year-1; }
/* 최근 성적(카페 11-20 마스터쉐프): 시즌 옆에 최근 1주·2주·30일. 경기별 1군 기록(p.gl, 02_records glAdd)으로 그 기간만 더한다.
   경기별 기록에 없는 값(타점·도루·승패·세이브·홀드·WAR·wRC+)은 '-'로 둔다. 2루타·3루타는 루타 합으로만 남아 장타율은 정확하고 2루타 수는 쓰지 않는다 */
const RSEA_RECENT=[['w1',7,'최근 1주'],['w2',14,'최근 2주'],['m1',30,'최근 30일']];
const rseaRecent=(season=UI.rsea)=>RSEA_RECENT.find(x=>x[0]===season)||null;
function glLine(p,days){ const L=p.gl&&p.gl.y===G.year?p.gl.g||[]:[]; const g=L.filter(x=>x[0]>G.day-days&&x[0]<=G.day); if(!g.length)return null; const s=i=>g.reduce((a,x)=>a+(+x[i]||0),0);
  if(p.isP)return {y:G.year,recent:true,lvl:'1군',g:g.length,bf:s(1),outs:s(2),so:s(3),bb:s(4),h:s(5),hr:s(6),er:s(7),r:g.every(x=>x[8]!=null)?s(8):null};
  const h=s(3),hr=s(7),tb=s(4); return {y:G.year,recent:true,lvl:'1군',g:g.length,pa:s(1),ab:s(2),h,d:Math.max(0,tb-h-3*hr),tr:0,hr,bb:s(5),so:s(6),hbp:s(8),sf:s(9),sh:s(10)}; }
function statBasis(season=UI.rsea){ { const R=rseaRecent(season); if(R)return `${R[2]} 1군 성적`; } if(season==='car')return '통산 1군 성적'; const y=rSeaY(season); return y===G.year&&period()!=='off'?`${G.year} 1군 성적`:`${y} 성적`; }
const RCOL_B=[['g','경기'],['pa','타석'],['ab','타수'],['avg','타율'],['obp','출루율'],['slg','장타율'],['ops','OPS'],['wrc','wRC+'],['hr','홈런'],['rbi','타점'],['sb','도루'],['bb','볼넷'],['so','삼진'],['bbk','볼삼비'],['war','WAR']];
const RCOL_P=[['g','경기'],['gs','선발'],['ip','이닝'],['r','실점'],['er','자책'],['era','ERA'],['whip','WHIP'],['w','승'],['l','패'],['sv','세'],['hld','홀'],['so','탈삼진'],['bb','볼넷'],['k9','K/9'],['bb9','BB/9'],['war','WAR']];
function rSeaY(season=UI.rsea){ return season==='prev'?statY()-1:statY(); }
function carLine(p,lvl){ const hs=(p.hist||[]).filter(h=>h.src!=='import'&&h.lvl===lvl&&!h.y2); if(!hs.length)return null; const t=Object.assign({},hs[0]); for(const h of hs.slice(1))addTo(t,h); t.y=hs[hs.length-1].y; t.car=true; return t; }
function rline(p,season=UI.rsea){ { const R=rseaRecent(season); if(R)return statY()===G.year?glLine(p,R[1]):null; } if(season==='car')return carLine(p,'1군')||carLine(p,'퓨처스'); const y=rSeaY(season); return seasonTotal(p,y,'1군')||seasonTotal(p,y,'퓨처스'); }
function rstat(p,k,season=UI.rsea,readOnly=false){ const h=rline(p,season); if(!h)return null;
  if(h.recent&&['war','wrc','rbi','sb','gs','w','l','sv','hld','r','cs'].includes(k)&&!(p.isP&&k==='r'))return null; if(p.isP&&k==='r'){ if(h.recent)return h.r; const x=pitRunsSeen(rRunRows(p,h)); return x?x.v:null; } /* 12-16: runs counted so far; the cell marks a partial count with * (rRunPart) */ /* 경기별 기록에 없는 값 */
  if(k==='war'){
    const base=twReal(p), other=twOther(base);
    if(other&&h.car)return sum(twRowsBoth(base).filter(([x])=>x.lvl===h.lvl&&!x.y2).map(([x,q])=>wOf(x,q)));
    if(other&&h.y!=null)return playerSeasonWar(base,h.y,h.lvl);
    return wOf(h,readOnly?{...p,pw:{...(p.pw||{})}}:p);
  }
  if(p.isP){ const r=pRate(h); return {g:h.g||0,gs:h.gs||0,ip:h.outs,era:h.outs?r.era:null,whip:h.outs?r.whip:null,w:h.w||0,l:h.l||0,sv:h.sv||0,hld:h.hld||0,er:h.er||0,so:h.so,bb:h.bb,k9:h.outs?r.k9:null,bb9:h.outs?r.bb9:null,h:h.h||0,hra:h.hr||0,fip:fipOf(h)}[k]; }
  if(k==='wrc')return h.pa?wrcPlus(h,h.y):null; const r=bRate(h); return {g:h.g||0,pa:h.pa,ab:h.ab||0,avg:h.pa?r.avg:null,obp:h.pa?r.obp:null,slg:h.pa?r.slg:null,ops:h.pa?r.ops:null,hr:h.hr,rbi:h.rbi,sb:h.sb,bb:h.bb,so:h.so,bbk:h.so?h.bb/h.so:(h.bb?9:null),h:h.h||0,d:h.d||0,r:h.r||0,cs:h.cs||0}[k]; }
function rRunRows(p,h){ return h.car?(p.hist||[]).filter(x=>x.src!=='import'&&x.lvl===h.lvl&&!x.y2):seasonRows(p.hist||[],h.y,h.lvl,false,null,false); }
function rRunPart(p,season){ const h=rline(p,season); if(!h||h.recent)return false; const x=pitRunsSeen(rRunRows(p,h)); return !!(x&&x.part); }
function rfmt(k,v,p){ if(v==null)return '-';
  if(['avg','obp','slg','ops'].includes(k)){ const s=fmt3(v); if(k==='ops'){ const c=v>=.9?'var(--good)':v>=.78?'var(--r50)':v<.62?'var(--bad)':'inherit'; return `<b style="color:${c}">${s}</b>`; } return s; }
  if(k==='era'){ const c=v<=3.3?'var(--good)':v<=4.2?'var(--r50)':v>=5.8?'var(--bad)':'inherit'; return `<b style="color:${c}">${v.toFixed(2)}</b>`; }
  if(k==='wrc'){ const c=v>=140?'var(--good)':v>=115?'var(--r50)':v<75?'var(--bad)':'inherit'; return `<b style="color:${c}">${v}</b>`; }
  if(k==='bbk')return `<span style="color:${v>=.8?'var(--good)':v<=.3?'var(--bad)':'inherit'}">${v.toFixed(2)}</span>`; if(k==='k9'||k==='bb9')return v.toFixed(1);
  if(k==='whip'||k==='fip')return v.toFixed(2); if(k==='ip')return ipStr(v); if(k==='war')return `<b style="color:${v>=3?'var(--good)':v<0?'var(--bad)':'inherit'}">${v.toFixed(1)}</b>`; return v; }
/* ===== 선수 표 열 설정: 사용자가 보이는 열과 순서를 고른다(브라우저에 저장) ===== */
const RCOL_X_B=[['h','안타'],['d','2루타'],['r','득점'],['cs','도루자']], RCOL_X_P=[['h','피안타'],['hra','피홈런'],['fip','FIP'],['arm','팔 부하']];
/* '1개월 변화' 열은 뺐다(구단주 11-17: 따로 보여 줄 필요 없음). 저장된 열 설정에 남아 있어도 rcolKeys가 없는 열로 걸러 낸다 */
const RBASE=[['cur','종합'],['sal','연봉'],['pos','포지션'],['age','나이'],['fut','잠재력'],['mor','사기'],['cond','컨디션'],['fat','피로']];
/* 능력 열: 선수 화면 스카우트 리포트와 같은 평가(우리 코치진·스카우트가 본 값). 다른 구단 선수는 담당 스카우트가 본 범위만, 못 본 선수는 '-' */
const RCOL_AB_P=[['t_stf','구위'],['t_ctl','제구'],['t_sta','체력'],['velo','구속'],['conf','평가 확신도']], RCOL_AB_B=[['t_con','컨택'],['t_pow','파워'],['t_eye','선구'],['t_spd','주력'],['t_def','수비'],['t_vit','체력'],['conf','평가 확신도']];
function rcolAll(pit){ return RBASE.map(([k,l])=>[k,k==='pos'&&pit?'역할':l]).concat(pit?RCOL_AB_P:RCOL_AB_B,pit?RCOL_P:RCOL_B,pit?RCOL_X_P:RCOL_X_B,[['ct','계약'],['org','입단'],['inj','부상']]); }
const rTool=(rp,k,p)=>scoutToolValue(p,rp,(rp.tools||[]).find(x=>x.k===k));
/* 휴대폰: 넘기기 전 첫 묶음에 종합·포지션·나이·잠재력이 함께 보이게 변화는 뒤로(카페 11-09b) */
function rcolFull(pit){ return (typeof innerWidth!=='undefined'&&innerWidth<=TWP_W?['pos','cur','cond','fat','age','fut','mor']:['age','cur','fut','pos','mor','cond','fat']) /* owner 12-13 (FM squad list): identity → ability → position → state → stats → money; phones show position right after the name */.concat(pit?['g','gs','ip','w','l','sv','hld','era','r','er','whip','so','war']:['g','pa','ab','avg','obp','slg','ops','hr','rbi','sb','war'],['sal','ct']); }
/* Device-local column state. The legacy desktop key and values stay intact. */
/* The default view leads with the most useful stat families. Full columns
   remain available as the 상세 기록 preset. Never rewrite either saved list. */
function rcolDef(pit){
  const omit=(pit?['gs','w','l','sv','hld','r','er']:['pa','obp','slg','rbi','sb']).concat('cond'); /* cafe 12-20: 컨디션 shows in the 종합 cell when its column is off (abilCell); 열 설정 turns the column back on */
  const keys=rcolFull(pit).filter(k=>!omit.includes(k));
  if(!rcolPhone())return keys;
  const first=['pos','age','cur','fut'];
  return first.concat(keys.filter(k=>!first.includes(k)));
}
function rcolPhone(){ return typeof innerWidth==='number'&&innerWidth<=TWP_W; }
function rcolStorage(){ return rcolPhone()?'danjang-rcols-phone':'danjang-rcols'; }
function rcolLoad(){
  const mode=rcolStorage();
  if(UI._rcolMode===mode&&UI.rcols)return UI.rcols;
  const cache=UI._rcolDevices=UI._rcolDevices||{}, views=UI._rviewDevices=UI._rviewDevices||{};
  if(UI._rcolMode){ cache[UI._rcolMode]=UI.rcols; views[UI._rcolMode]=UI.rview; }
  else if(UI.rcols)cache['danjang-rcols']=UI.rcols;
  if(!cache[mode])try{ const c=JSON.parse(localStorage.getItem(mode)||'null'); cache[mode]=c&&typeof c==='object'&&!Array.isArray(c)?c:{}; }catch(e){ cache[mode]={}; }
  /* 12-13 cafe: 타수 column added after 타석; saved column sets get it once (flag), later removals stay */
  { const c=cache[mode]; if(c&&!c._ab1213){ for(const [id,L] of Object.entries(c))if(Array.isArray(L)&&L.includes('pa')&&!L.includes('ab'))L.splice(L.indexOf('pa')+1,0,'ab'); c._ab1213=true; try{ localStorage.setItem(mode,JSON.stringify(c)); }catch(e){} } }
  UI._rcolMode=mode; UI.rcols=cache[mode]; UI.rview=views[mode]||{}; return UI.rcols;
}
function rcolResolve(id,all,defaults){
  const allowed=new Set(all.map(x=>x[0])), stored=rcolLoad()[id];
  const keys=Array.isArray(stored)?[...new Set(stored.filter(k=>allowed.has(k)))]:[];
  return keys.length?keys:defaults.filter(k=>allowed.has(k));
}
// The roster always shows position or pitching role. Older saved choices and
// salary presets can omit it. Use the same visible order for the list and its
// controls without changing a user's stored choices when they open a panel.
function rcolRosterOrder(selected){
  const keys=selected.slice();
  if(!keys.includes('pos'))keys.splice(Math.min(keys.indexOf('fut')+1||2,keys.length),0,'pos');
  return keys;
}
function rcolPickerKeys(C){
  const keys=rcolResolve(C.id,C.all,C.defaults);
  return C.roster?rcolRosterOrder(keys):keys;
}
function rcolControl(id,all,defaults,fixed='선수 이름과 특성'){
  const roster=['bat','pit','public:bat','public:pit'].includes(id);
  (UI._rcolConfigs=UI._rcolConfigs||{})[id]={id,all,defaults,fixed,roster};
  return `<button type="button" class="btn" data-a="rcolPick" data-v="${esc(id)}" aria-haspopup="dialog">열 설정</button>`;
}
function rcolPickerBody(C){
  const keys=rcolPickerKeys(C),labels=new Map(C.all);
  const required=k=>C.roster&&k==='pos';
  const row=(k,on,i)=>`<div class="rcol-choice"><label><input type="checkbox" data-cpick="toggle" data-v="${esc(k)}" ${on?'checked':''} ${required(k)||(on&&keys.length===1)?'disabled':''}><span>${esc(labels.get(k))}${required(k)?' · 항상 표시':''}</span></label>${on?`<span class="rcol-arrows"><button type="button" class="btn" data-cpick="move" data-v="${esc(k)}:-1" ${i?'':'disabled'} aria-label="${esc(labels.get(k))} 위로">▲</button><button type="button" class="btn" data-cpick="move" data-v="${esc(k)}:1" ${i<keys.length-1?'':'disabled'} aria-label="${esc(labels.get(k))} 아래로">▼</button></span>`:''}</div>`;
  return `<p class="rcol-help">체크한 열을 표시합니다. ▲▼로 순서를 바꿉니다. ${esc(C.fixed)}은 항상 표시하며 열은 하나 이상 선택합니다.</p><h3>보이는 열 · ${keys.length}개</h3><div class="rcol-choices">${keys.map((k,i)=>row(k,true,i)).join('')}</div><h3>숨긴 열</h3><div class="rcol-choices">${C.all.filter(([k])=>!keys.includes(k)).map(([k])=>row(k,false,0)).join('')}</div><button type="button" class="btn" data-cpick="reset">기본값으로</button>`;
}
function rcolPickerOpen(id){
  const C=UI._rcolConfigs?.[id]; if(!C)return;
  const mode=rcolStorage();
  listSheetOpen('선수 표 열 설정',rcolPickerBody(C),(action,value)=>{
    if(mode!==rcolStorage()){ listSheetClose(); return; }
    const current=UI._rcolConfigs?.[id]||C, keys=rcolPickerKeys(current);
    if(action==='reset')delete rcolLoad()[id];
    else if(action==='toggle'){
      if((current.roster&&value==='pos')||!current.all.some(([k])=>k===value))return;
      const i=keys.indexOf(value); if(i>=0){if(keys.length===1)return;keys.splice(i,1);}else keys.push(value); rcolLoad()[id]=keys;
    }else if(action==='move'){
      const split=value.lastIndexOf(':'), k=value.slice(0,split), d=+value.slice(split+1), i=keys.indexOf(k), j=i+d;
      if(![-1,1].includes(d)||i<0||j<0||j>=keys.length)return;
      [keys[i],keys[j]]=[keys[j],keys[i]]; rcolLoad()[id]=keys;
    }else return;
    rcolSave(); render(); listSheetBody(rcolPickerBody(UI._rcolConfigs?.[id]||current));
  },()=>{
    const trigger=document.querySelector(`[data-a="rcolPick"][data-v="${CSS.escape(id)}"]`);
    const panel=trigger?.closest('.fbar-p[hidden]');
    if(panel)A.fbarTog(panel.closest('.fbar').dataset.fbar);
    return trigger;
  });
}
function rvUser(){ try{ return JSON.parse(localStorage.getItem(rcolPhone()?'danjang-rviewsU-phone':'danjang-rviewsU')||'{}')||{}; }catch(e){ return UI._rvU||(UI._rvU={}); } }
function rvUserSave(U){ try{ localStorage.setItem(rcolPhone()?'danjang-rviewsU-phone':'danjang-rviewsU',JSON.stringify(U)); }catch(e){ UI._rvU=U; } }
function rcolSave(){ try{ localStorage.setItem(rcolStorage(),JSON.stringify(UI.rcols||{})); }catch(e){} }
/* cafe 12-20 (UI 통일): the roster's own column choice (bat/pit) lives in the shared column store (54c colStore 'fo-cols', colEditBtn sheet),
   one key per width as before (PC 'rt-bat', phone 'rt-m-bat'). The older device lists (danjang-rcols, danjang-rcols-phone) are copied in once
   (flag _rt1220, the 12-13 타수 fix applied); nothing is saved in the game file and no RNG. Stats tables and public rosters keep rcol* ids. */
const rtColKey=pit=>(rcolPhone()?'rt-m-':'rt-')+(pit?'pit':'bat');
function rtColMigrate(){ if(typeof colStore!=='function')return; const S=colStore(); if(S._rt1220)return;
  for(const [mode,pre] of [['danjang-rcols','rt-'],['danjang-rcols-phone','rt-m-']]){ let c=null; try{ c=JSON.parse(localStorage.getItem(mode)||'null'); }catch(e){ c=null; } if(!c||typeof c!=='object'||Array.isArray(c))continue;
    for(const id of ['bat','pit']){ const L0=c[id]; if(!Array.isArray(L0)||Array.isArray(S[pre+id]))continue; const L=L0.filter(k=>typeof k==='string'); if(!c._ab1213&&L.includes('pa')&&!L.includes('ab'))L.splice(L.indexOf('pa')+1,0,'ab'); if(L.length)S[pre+id]=L; } }
  S._rt1220=1; colSave(); }
/* set (keys) or reset (null) the roster columns; views and presets use this */
function rtColSet(pit,L){ if(typeof colStore!=='function'){ rcolLoad(); if(L)UI.rcols[pit?'pit':'bat']=L.slice(); else delete UI.rcols[pit?'pit':'bat']; rcolSave(); return; } rtColMigrate(); const S=colStore(); if(L)S[rtColKey(pit)]=L.slice(); else delete S[rtColKey(pit)]; colSave(); }
function rcolKeys(pit){ const all=rcolAll(pit); let L; if(typeof colPick==='function'){ rtColMigrate(); L=colPick(rtColKey(pit),all.map(([k,l])=>[k,l,()=>'']),rcolDef(pit),pit?'선수 명단 열 설정 · 투수':'선수 명단 열 설정 · 타자').map(d=>d[0]); } else L=rcolResolve(pit?'pit':'bat',all,rcolDef(pit)); /* rule-test evals without the shared editor */ return UI._own?L:L.filter(k=>!['ct','org'].includes(k)); }
const RT_LEFT=new Set(['name','traits','pos','ct','org','inj','conf']);
/* owner 12-13 (FM squad list): status chips (injury, foreign, rookie, roster symbols, life tags) live in their own column, never in the name cell;
   the same keys are the 상태 filter choices. Pure view. */
const RST_LIFE={'원클럽맨':['one','원','good'],'은퇴 보류':['ret','은','warn'],'은퇴 예고':['ret','은','warn'],'은퇴 유력':['ret','은','warn'],'포스팅 후보':['post','포','acc'],'FA 예정':['fa','F','warn']};
const RST_OPTS=[['all','전체'],['inj','부상·정지'],['out','이적 요청'],['unhappy','불만'],['watch','관심 선수'],['eo','연장 협상 가능'],['fan','FA 연차 근접'],['fa','FA 임박·예정'],['ext','비FA 다년계약'],['fgn','외국인'],['new','신인'],['mil','군 복무'],['ys','육성선수'],['sq3','잔류·재활군'],['lst','트레이드 매물'],['ntc','트레이드 거부권'],['nt','트레이드 불가'],['one','원클럽맨'],['ret','은퇴 관련'],['post','포스팅 후보']];
function rstList(p,pub){
  const L=[],add=(k,g,c,t)=>{ if(!L.some(x=>x.k===k))L.push({k,g,c,t}); };
  if(p.injOut>0)add('inj',`부상 ${p.injOut}일`,'bad',outTxt(p));
  else if(p.susp>G.day)add('inj',`정지 ${p.susp-G.day}일`,'bad',outTxt(p));
  if(!pub){
    if(p.wantOut||sqDemand(p))add('out','이','warn','이적을 원합니다');
    if(sqGrade(p)>=2)add('unhappy','불','warn','불만 단계 · '+sqGradeL(p));
  }
  if((G.shortlist||[]).includes(p.id))add('watch','관','info','관심 선수');
  if(p.foreign)add('fgn','외','muted',p.foreign==='아시아'?'아시아 쿼터':'외국인');
  if(isRookie(p))add('new','신','good','신인');
  if(twIs(twReal(p)))add('tw','이도','info','이도류'); /* cafe 12-18: a two-way player keeps his mark wherever he is listed (주전 DH, rotation, bottom group) */
  if(!pub){
    const t=sq3Tag(p);
    if(t)add('sq3',t.k==='rehab'?'재':'잔','warn',t.k==='rehab'?'재활군':'잔류군');
    const short={fa:'F',fan:'근',nt:'금'};
    for(const x of rosterSyms(p))add(x.k,short[x.k]||x.g,x.c||'info',x.tip);
  }
  for(const x of lifeTags(p)){
    // A conditional FA year must not look guaranteed. Public rosters omit private contract signals.
    if(x.l==='FA 예정'&&(pub||L.some(e=>e.k==='fan')))continue;
    const m=RST_LIFE[x.l];
    if(m)add(m[0],m[1],m[2],x.d?x.l+' · '+x.d:x.l);
  }
  return L;
}
function rstCell(p,pub,secondTeam=false){
  const L=rstList(p,pub);
  if(secondTeam)L.unshift({k:'second',g:'2군',c:'info',t:'2군 선수'});
  if(!L.length)return '';
  const chip=x=>`<span class="stc ${x.c}" data-status="${esc(x.k)}" data-tip="${esc(x.t)}" title="${esc(x.t)}">${esc(x.g)}</span>`;
  return `<span class="stk" aria-label="${esc(L.map(x=>x.t).join(' · '))}">${L.map(chip).join('')}</span>`;
}
function rosterSlot(p,g,pos,number){
  const starter=g==='주전'||g==='선발 로테이션';
  const short=String(pos||posLabel(p)).split('(')[0].split(/[ ·]/)[0].replace(/(루|격|익|견)수$/,'$1').replace('지명타자','지명');
  const label=short.replace(/^(\d+)선발$/,'선발$1');
  return `<td class="rtc-slot"><span class="rslot ${starter?'s0':'s1'} ${posLine(label)}" title="${esc(g+' · '+label)}">${esc(label)}</span>${number!=null?`<span class="rt-jersey">#${esc(String(number))}</span>`:''}</td>`;
}
function rosterPosition(p,pos){
  if(p.isP)return esc(pos||posLabel(p));
  const primary=POSS[p.pos]||posLabel(p), other=subsOf(p).map(k=>POSS[k]).filter(k=>k&&k!==primary);
  const full=[posLabel(p),...other].join(' · ');
  return `<span class="rt-pos" title="${esc(full)}">${esc(primary)}${other.length?` <i class="rt-sub">${esc(other.join('·'))}</i>`:''}</span>`;
}
/* cafe 12-18 (선수 명단 UI): 군 복무 제외 hides players serving in the military (the 군 복무 group); default shows them. Kept in UI like the other roster filters */
function rosterMilKeep(p){ return UI.rmil!=='hide'||!milServing(twReal(p)); }
function rosterMilGroup(){ const on=UI.rmil==='hide'; return {l:'군 복무',a:'rmil',cur:on?'hide':'show',def:'show',opts:[['show','군 복무 포함'],['hide','군 복무 제외']],chip:on?{l:'군 복무 제외',a:'rmil',v:'show'}:null}; }
function rstHit(p,v){ return !v||v==='all'||rstList(p,false).some(x=>x.k===v); }
function rosterTable(groups,pit,context){
  const ctx=context||{}, pub=!!ctx.public, season=pub?ctx.season:UI.rsea, allowed=new Set(rcolAll(pit).map(x=>x[0]));
  const rs=UI.rs||{},all=rcolAll(pit);
  const selected=pub?(ctx.keys||rcolFull(pit)).filter(k=>allowed.has(k)&&!['mor','cond','fat','arm','org'].includes(k)):ctx.rate?RATE_KEYS[pit?'pit':'bat'].filter(k=>allowed.has(k)):rcolKeys(pit);
  // Keep every saved column configuration intact. On the phone's
  // list stack age and position under the name, number under role.
  const mobile=!pub&&!fmOn();
  const overview=!pub&&!ctx.rate&&rcolPhone();
  const keys=[...rcolRosterOrder(selected),'traits'];
  const cells=overview?keys.filter(k=>k!=='pos'&&k!=='age'):keys;
  const requested=pub?ctx.sort:rs[pit?'pit':'bat'];
  const sk=requested&&(['name','no'].includes(requested.k)||keys.includes(requested.k))?requested:null;
  const lab=k=>k==='name'?'선수':k==='no'?'등번호':k==='traits'?'특성':k==='cur'&&(ctx.rate||!pub)?'종합':(all.find(x=>x[0]===k)||[k,k])[1];
  const al=k=>RT_LEFT.has(k)?'rta-l':'rta-c', th=(k,l)=>`<th data-a="${pub?'publicRosterSort':'rsort'}" data-v="${k}" class="sortable ${al(k)} rtc-${k}${sk?.k===k?' on':''}"${sk?.k===k?` aria-sort="${sk.dir<0?'descending':'ascending'}"`:''}>${l}${!overview&&sk?.k===k?(sk.dir<0?' ▼':' ▲'):''}</th>`;
  const sortKey=(key,text)=>`<button type="button" data-a="rsort" data-v="${key}" class="rt-key${sk?.k===key?' on':''}" aria-label="${lab(key)} 정렬${sk?.k===key?(sk.dir<0?' · 내림차순':' · 오름차순'):''}">${text}</button>`;
  /* cafe 12-20: the phone head follows the two-line cells (구분 over #, 선수 over 포지션·나이) */
  const idHead=overview?`<th class="rtc-slot"><span class="rt-sorts rt-sorts-v"><span class="rt-hd1">구분</span>${sortKey('no','#')}</span></th>
    <th class="rtc-name"><span class="rt-sorts rt-sorts-v">${sortKey('name','선수')}<span class="rt-sorts2">${keys.includes('pos')?sortKey('pos',pit?'역할':'포지션'):''}${keys.includes('age')?sortKey('age','나이'):''}</span></span></th>`:
    `<th class="rtc-slot">구분</th>${th('name','선수')}${th('no','#')}`;
  let stOn=true; /* 12-20: the 상태 column only when a listed player has a status chip */
  /* cafe 12-20: one ⋯ at the row end (own roster only) for call-up / send-down requests and the player screen; no extra button row.
     The items are the player screen's 감독에게 건의 entries (mgrAskItems: same conditions, greyed items tell why). */
  const actOn=!pub&&UI._own&&!ctx.pair;
  const actCell=p=>{ const L=p.team===G.user&&typeof mgrAskItems==='function'?mgrAskItems(p).filter(x=>x.a==='askUp'||x.a==='askDown'):[];
    return `<td class="rta-c rtc-act">${moreMenu([...L.map(x=>({...x,title:x.off?x.s:''})),{a:'player',v:p.id,l:'선수 정보'}],{label:`${p.name} 메뉴`,cls:'rt-act mm-fixed',bcls:'tc-i'})}</td>`; };
  const head=()=>`<tr>${idHead}${stOn?`<th class="rta-c rtc-st" title="부상·출장 정지는 남은 일수를 표시합니다. 상태에 마우스를 올리면 세부 정보를 볼 수 있습니다.">상태</th>`:''}${cells.map(k=>['traits','ct','org'].includes(k)?`<th class="${al(k)} rtc-${k}">${lab(k)}</th>`:th(k,lab(k))).join('')}${actOn?'<th class="rta-c rtc-act" aria-label="선수 메뉴"></th>':''}</tr>`;
  const row=({p,pos,g},index)=>{
    const split=mobile&&!ctx.classic&&!sk&&index>0&&allR[index-1].g!==g;
    const rp=rpv(p); const h=rline(p,season); const fut=h&&h.lvl==='퓨처스'; const mine=p.team===G.user;
    const jn=p.team!=null&&(pub?noAt(p,p.team)!=null:true)?(pub?noAt(p,p.team):jno(p)):null;
    const td=k=>td0(k).replace(/^<td(?: class="([^"]*)")?/,(m,c)=>`<td class="${al(k)} rtc-${k}${c?' '+c:''}"`);
    const td0=k=>{ switch(k){ case 'traits':return `<td>${traitRosterPreview(p)}</td>`; case 'cur':return `<td class="abtd">${pub?rchipG(rp.cur,rp.exact):abilCell(p,rp,!keys.includes('cond'))}</td>`; /* 1년 전 대비 증감(카페 11-18) */ case 'sal':return `<td class="num">${money(p.sal)}${milPayOff(p)?'<span class="rt-milpay">복무 중 지급 정지</span>':''}${!pub&&extSoon(p)?`<button class="rt-ext" data-a="extOpen" data-v="${p.id}" title="비FA 다년계약(연장 협상) 열기">연장</button>`:''}</td>`; /* 카페 11-25: 계약 마지막 해 선수는 명단 연봉 칸에서 바로 연장 협상(canExtend와 같은 조건, 휴대폰은 연봉 칸이 첫 쪽) */
      case 'pos':return `<td class="rtpos">${rosterPosition(p,pos)}</td>`; case 'age':return `<td>${p.age}</td>`; case 'fut':return `<td>${potChip(rp,p,picking)}</td>`;
      case 'mor':case 'cond':case 'fat':return `<td>${mine?playerStateIcon(p,k)+(k==='mor'?sqMark(p):''):'-'}</td>`; /* discontent grade mark (30b_squad_status) */ case 'arm':{ if(pub)return '<td>-</td>'; const r=armRatio(p), cd=consecDays(p,G.day+1); return `<td class="num ${r>=1.3?'bad':r>=1.1?'warn':''}" title="${esc(loadText(p))}">${Math.round(r*100)}%${cd>=2?` <i class="f">${cd}연투</i>`:''}</td>`; }
      case 'velo':return `<td class="num">${reportVelocity(p,rp)?.avg??'-'}</td>`; case 'conf':return `<td class="small">${esc(rp.conf||'-')}</td>`;
      case 'inj':return `<td class="small">${p.injOut>0?`${p.injOut}일 · ${dmd(G.day+p.injOut)} 복귀`:'-'}</td>`; case 'ct':return `<td class="small" title="${esc(tContract(p))}">${esc(tContract(p))}</td>`; case 'org':return `<td class="small"><span class="org">${esc(originOf(p))}</span></td>`;
      default:if(k.startsWith('t_')){ const v=rTool(rp,k.slice(2),p); return `<td>${v==null?'-':rchipG(v,rp.exact)}</td>`; } return `<td>${rfmt(k,rstat(p,k,season,pub),p)}${pit&&k==='r'&&rRunPart(p,season)?'<i class="f" title="12월 15일 업데이트 뒤 경기만 센 실점">*</i>':''}${fut&&k===(pit?'era':'ops')?' <i class="f">F</i>':''}</td>`; } };
    const picking=ctx.pair&&mine&&!pub, picked=picking&&ctx.pair.ids.includes(p.id);
    const name=`<span class="rt-player-name" title="${esc(p.name)}">${esc(p.name)}</span>`;
    const bio=overview?[keys.includes('pos')?rosterPosition(p,pos):'',keys.includes('age')?p.age+'세':''].filter(Boolean).map(v=>`<span>${v}</span>`).join(' '):'';
    const identity=overview?`<span class="rt-bio">${name}${bio?`<span class="rt-info">${bio}</span>`:''}</span>`:name;
    return `<tr class="click${split?' rt-break':''}${fut?' fut':''}${picked?' rpair-on':''}" data-rowtap tabindex="0" role="button" data-a="${picking?'rPairPick':'player'}"${picking?` aria-pressed="${picked}"`:''} data-v="${p.id}">${rosterSlot(p,g,pos,overview?jn:null)}<td class="rta-l rtc-name"><span class="pn">${pub?clubProfileAvatar(p):avImg(p)}${identity}</span></td>${overview?'':`<td class="rta-c rtc-no num">${jn??''}</td>`}${stOn?`<td class="rta-c rtc-st">${rstCell(p,pub,mobile&&UI.rscope==='all'&&g==='2군')}</td>`:''}${cells.map(td).join('')}${actOn?actCell(p):''}</tr>`; };
  const cfg=pub?(ctx.controls?`<div class="row between rcol-toolbar"><span></span>${ctx.controls}</div>`:''):ctx.rate?`<div class="row between rcp-bar"><span></span></div><p class="small muted rt-rate-leg">종합은 지금 실력, 세부는 ${pit?'구위·제구·체력':'컨택·파워·선구·주력·수비·체력'}. 색 <b class="rc" style="--c:${rcol(35)}">부족</b> <b class="rc" style="--c:${rcol(50)}">보통</b> <b class="rc" style="--c:${rcol(60)}">좋음</b> <b class="rc" style="--c:${rcol(70)}">뛰어남</b> · 기록 칸은 시즌 필터를 따릅니다</p>`:`<div class="row between rcp-bar">${UI._own?rviewBar(pit):'<span></span>'}<span class="row rcp-r">${typeof colEditBtn==='function'?colEditBtn(rtColKey(pit)):''}</span></div>`;
  const allR=[],sections=[];
  for(const [g,arr,posf] of groups){
    if((ctx.classic||ctx.showFarm)&&!sk&&arr.length){
      const label=mobile&&(g==='주전'||g==='선발 로테이션')?'1군 '+g:g;
      sections.push({g:label,start:allR.length,n:arr.length});
    }
    for(const p of arr)allR.push({p,g,pos:posf?posf(p):null});
  }
  stOn=allR.some(({p,g})=>rstCell(p,pub,mobile&&UI.rscope==='all'&&g==='2군')!=='');
  const rpC=new Map(); const rpv=p=>{ if(!rpC.has(p.id))rpC.set(p.id,pub?leagueCurrentReport(p):scoutReport(p)); return rpC.get(p.id); };
  const val=x=>{ const p=x.p; switch(sk.k){ case 'name':return p.name; case 'no':{ const j=p.team!=null?(pub?noAt(p,p.team):jno(p)):null; return j==null?null:-Number(j); } case 'pos':return p.isP&&x.pos?x.pos:posLabel(p); case 'age':return p.age; case 'cur':return rpv(p).cur; case 'fut':return rpv(p).ofp??0; case 'mor':return p.mor??60; case 'cond':return p.team===G.user?condOf(p):null; case 'fat':return p.fat||0; case 'arm':return armRatio(p); case 'sal':return p.sal; case 'inj':return p.injOut||0; case 'velo':return reportVelocity(p,rpv(p))?.avg??null; case 'conf':return -(rpv(p).sd||99); default:{ if(sk.k.startsWith('t_'))return rTool(rpv(p),sk.k.slice(2),p); const v=rstat(p,sk.k,season,pub); return v==null?null:v; } } };
  const asc=sk&&pit&&['era','whip','l','bb9','fip','hra','r','er'].includes(sk.k);
  if(sk)allR.sort((a,b)=>{ const va=val(a),vb=val(b); if(va==null&&vb==null)return 0; if(va==null)return 1; if(vb==null)return -1; const c=typeof va==='string'?va.localeCompare(vb):va-vb; let s=sk.dir<0?-c:c; if(asc)s=-s; return s; });
  const sorting=sk?`<div class="row between rt-sort"><span class="small muted">${allR.length}명 · ${lab(sk.k)} 기준 정렬</span><button class="tc-i" data-a="${pub?'publicRosterSort':'rsort'}" data-v="">기본 배치로</button></div>`:'';
  const span=cells.length+(overview?2:3)+(stOn?1:0)+(actOn?1:0);
  let body;
  if(!allR.length)body=`<tbody><tr class="rt-empty"><td colspan="${span}"><span>조건에 맞는 선수가 없습니다.</span></td></tr></tbody>`;
  else if(sections.length)body=sections.map(({g,start,n})=>{
    const heading=ctx.classic||g==='2군'?`<tr class="rt-section"><th scope="rowgroup" colspan="${span}"><span>${esc(g)} <small>${n}명</small></span></th></tr>`:'';
    return `<tbody>${heading}${allR.slice(start,start+n).map((r,i)=>row(r,start+i)).join('')}</tbody>`;
  }).join('');
  else body=`<tbody>${allR.map(row).join('')}</tbody>`;
  return cfg+sorting+`<div class="tw" data-tw-scroll tabindex="0" role="region" aria-label="선수 명단 표"><table class="sqt rt rt-slot${overview?' rt-phone':''}${ctx.classic?' rt-classic':''}"><thead>${head()}</thead>${body}</table></div>`;
}
/* rank of club tid among vs=[{t,v}] (higher v first; ties keep the list order). Shared with the depth chart's position chips (76b dcPosRank) */
function diagRankOf(vs,tid){ const s=vs.slice().sort((a,b)=>b.v-a.v); return s.findIndex(x=>x.t===tid)+1; }
function posDiag(seg,fut){
  const all=G.teams.map(t=>({t:t.id,d:diagnosisDepth(t.id,fut)}));
  const rankOf=f=>diagRankOf(all.map(x=>({t:x.t,v:f(x.d)})),G.user);
  const rc=k=>k<=3?'var(--good)':k<=7?'var(--warn)':'var(--bad)';
  const me=all.find(x=>x.t===G.user).d; const ps=me.players||playersOf(G.user);
  const line=p=>fut?seasonTotal(p,G.year,'퓨처스'):curLine(p);
  const grade=rk=>rk<=3?'강점':rk>G.teams.length-3?'약점':'보통';
  let cells;
  if(seg==='bat'){
    cells=['C','1B','2B','3B','SS','LF','CF','RF','DH'].map(pos=>{ const p=me.ln[pos]; const rk=rankOf(d=>d.ln[pos]?posScore(d.ln[pos],pos):0);
      const bk=pos==='DH'?0:ps.filter(q=>!q.isP&&q.pos===pos&&(!p||q.id!==p.id)).length; const h=p?line(p):null; const rp=p?scoutReport(p):null;
      return `<button class="dg${!fut&&UI.diagFocus===pos?' dg-focus':''}" ${fut?(p?`data-a="player" data-v="${p.id}"`: 'disabled'):`data-a="posSheet" data-v="${pos}"`} style="--rc:${rc(rk)}"><span class="dg-h"><b>${POSS[pos]}</b><i title="주전 능력 기준 리그 순위(올해 성적 순위 아님)">전력 ${rk}위</i></span><span class="dg-n">${p?esc(p.name):'빈자리'}</span><span class="dg-s">${rp?rchipG(rp.cur,rp.exact):''} ${h&&h.pa?yrTag(h)+' OPS&nbsp;'+fmt3(bRate(h).ops):''}</span><span class="dg-b ${pos!=='DH'&&bk===0?'warn':''}">${pos==='DH'?'타격 전담':bk?`백업 ${bk}명`:'백업 없음'}</span></button>`; });
  } else {
    const report=diagnosisPitch(me);
    const score=(arr,n,val)=>sum(arr.slice(0,n).map(val))/n;
    const era=arr=>{ const hs=arr.map(line).filter(h=>h&&h.outs); const o=sum(hs.map(h=>h.outs)); return o?(sum(hs.map(h=>h.er))*27/o).toFixed(2):'-'; };
    const cell=(l,rk,n,detail,j)=>`<div class="dg" style="--rc:${rc(rk)}"><span class="dg-h"><b>${l}</b><i>${j||grade(rk)}${rk?' · '+rk+'위':''}</i></span><span class="dg-n">${n}</span><span class="dg-b">${detail}</span></div>`;
    const names=arr=>arr.map(p=>esc(p.name)).join(', ')||'없음';
    const role=(key,label,n,val)=>{
      const arr=report[key], rk=rankOf(d=>score(diagnosisPitch(d)[key],n,val));
      return cell(label,rk,names(arr),arr.length?`ERA ${era(arr)}`:'배정 가능한 투수 없음',arr.length?null:'약점');
    };
    const sr=rankOf(d=>score(d.sp,5,spV)), pr=rankOf(d=>score(d.pen,5,penV));
    const {left,right}=report, balanced=left>=2&&right>=2;
    cells=[
      cell('선발진',sr,`선발 ${me.sp.length}명 · ERA ${era(me.sp)}`,`후순위 선발 ${names(me.sp.slice(3))}`,me.sp.length<5?'약점':null),
      cell('불펜',pr,`불펜 ${me.pen.length}명 · ERA ${era(me.pen)}`,'상위 5명 기준',me.pen.length<5?'약점':null),
      role('closer','마무리',1,penV),
      role('setup','셋업',3,penV),
      role('long','롱릴리프',1,spV),
      cell('좌우 균형',0,`좌완 ${left}명 · 우완 ${right}명`,balanced?'좌·우완 모두 2명 이상':left<2?'좌완 선택지 부족':'우완 선택지 부족',balanced?'강점':'약점')
    ];
  }
  return `<section class="card dg-card"><div class="row between"><h2 class="sec">${seg==='bat'?'야수':'투수'}</h2><span class="small muted">주전 기준 ${G.teams.length}개 구단 중 순위 · 초록 상위 / 노랑 중위 / 빨강 하위</span></div><div class="dgrid2">${cells.join('')}</div></section>`;
}
function playerRow(p,showTeam){
  const h=curLine(p); const rp=scoutReport(p);
  const tags=[p.foreign?`<span class="pill">${p.foreign==='아시아'?'아시아':'외국인'}</span>`:'',p.faC?`<span class="pill">${p.ext?'다년':'FA'} ${p.yrs}년</span>`:'',p.extNext?'<span class="pill good">다년 합의</span>':'',p.injOut>0?`<span class="pill bad">부상 ${p.injOut}일</span>`:'',isRookie(p)?'<span class="pill acc">신인</span>':'',(()=>{ if(p.team!==G.user)return ''; const g=sqGrade(p); if(g>=1)return `<span class="pill ${SQ_GC[g]} sq-grade" title="출전 기회 불만 단계">${esc(sqGradeL(p))}</span>`; return p.mor!=null&&p.mor<45?`<span class="pill ${moodClass(p.mor)}">${moodLabel(p.mor)}</span>`:''; })(),p.listed?'<span class="pill warn">매물</span>':'',rsymHtml(p,['fgn','inj','lst','ext'])].join(' ');
  return `<button class="item wa" data-a="player" data-v="${p.id}">${avImg(p)}<span class="nm">${esc(p.name)} <span class="small muted">${showTeam?tshort(p.team)+' · ':''}${posLabel(p)} · ${p.age}세</span> ${tags}</span><span class="sub">${esc(rp.arch)} · ${h?yrTag(h)+' ':''}${statLine(h,p)}</span><span class="rt num">${money(p.sal)}</span></button>`;
}

/* 연봉 정렬표(카페 요청 11-07): 소속 선수 전원(1군·2군·육성·군 복무·외국인) 한 해 연봉 순위. 머리글을 누르면 정렬 */
function salView(tid){ const nx=sponSeason()>G.year||(G.contract&&!G.contract.done);
  const L=Object.values(G.players).filter(p=>p.team===tid&&!(p.joinY>G.year)).map(p=>({p,s:p.sal||0,n:salNext(p)||p.sal||0,o:ovr(p),g:p.foreign?'외국인':milServing(p)?'군 복무':p.ys?'육성':isAway(p)?'대표팀':!entryOn()?'정식':p.e1?'1군':'2군'}));
  const K=UI.salSort||{k:'s',d:-1}; const f={s:x=>x.s,n:x=>x.n,o:x=>x.o,a:x=>x.p.age,name:x=>x.p.name}[K.k]||(x=>x.s); L.sort((a,b)=>{ const va=f(a), vb=f(b); return (typeof va==='string'?va.localeCompare(vb):va-vb)*K.d||b.s-a.s; });
  const tot=sum(L.map(x=>x.s)), dom=L.filter(x=>!x.p.foreign), med=(A=>A.length?A[Math.floor(A.length/2)]:0)(dom.map(x=>x.s).sort((a,b)=>a-b)), cap=capOf(sponSeason()), top40=capPay(tid);
  const th=(k,l,c)=>`<th data-a="salSort" data-v="${k}" class="sortable${c?' '+c:''}${K.k===k?' on':''}">${l}${K.k===k?(K.d<0?' ▼':' ▲'):''}</th>`;
  const rows=L.map((x,i)=>`<tr class="click" data-a="player" data-v="${x.p.id}"><td class="num">${i+1}</td><td class="sal-n"><span class="candidate-name">${avImg(x.p)}<span>${esc(x.p.name)}<small>${posLabel(x.p)} · ${x.p.age}세 · ${x.g}</small></span></span></td><td class="num"><b>${money(x.s)}</b></td>${nx?`<td class="num${x.n>x.s?' good':x.n<x.s?' bad':''}">${money(x.n)}</td>`:''}<td class="small">${esc(ctText(x.p))}</td><td class="num">${dvo(x.p)}</td><td class="num">${x.p.age}</td></tr>`).join('');
  return `<section class="card"><div class="row between"><h2 class="sec">연봉 순위 · ${G.year}</h2><span class="small muted">${L.length}명</span></div>
    <dl class="tsum"><div><dt>전체 합계</dt><dd>${money(tot)}</dd></div><div><dt>국내 상위 40명(상한 기준)</dt><dd class="${top40>cap?'bad':''}">${money(top40)} / ${money(cap)}</dd></div><div><dt>국내 평균</dt><dd>${money(Math.round(dom.length?sum(dom.map(x=>x.s))/dom.length:0))}</dd></div><div><dt>국내 중간값</dt><dd>${money(med)}</dd></div></dl>
    <div class="tw"><table class="sqt candidate-table sal-t"><thead><tr><th>#</th>${th('name','선수')}${th('s','올해 연봉','num')}${nx?th('n','다음 시즌','num'):''}<th>계약</th>${th('o','능력','num')}${th('a','나이','num')}</tr></thead><tbody>${rows}</tbody></table></div></section>`; }

/* 등번호 한 번에 바꾸기 화면 */
function noEditSheet(){ const tid=G.user; const L=playersOf(tid).filter(p=>!p.foreign||true).slice(); const grp=p=>p.isP?0:p.pos==='C'?1:['1B','2B','3B','SS'].includes(p.pos)?2:3; L.sort((a,b)=>grp(a)-grp(b)||jno(a)-jno(b)); const G4=['투수','포수','내야수','외야수·지명'];
  const D=UI.noDraft||{}; const val=p=>D[p.id]!=null?D[p.id]:jno(p); const cnt={}; for(const p of L){ const v=String(val(p)); cnt[v]=(cnt[v]||0)+1; } const ret=new Set(retNosOf(tid).map(r=>r.no));
  let html='',g=-1; for(const p of L){ if(grp(p)!==g){ g=grp(p); html+=`<div class="ne-h">${G4[g]}</div>`; } const v=String(val(p)), dup=cnt[v]>1, ch=+v!==jno(p);
    const pf=noPref(p); html+=`<label class="ne-r${dup?' dup':''}${ch?' ch':''}${String(UI.noSel)===String(p.id)?' sel':''}" data-a="noSel" data-v="${p.id}"><input class="ne-in" data-pid="${p.id}" inputmode="numeric" maxlength="2" value="${esc(v)}" autocomplete="off"><span><b>${esc(p.name)}</b><i>${posLabel(p)} · ${p.age}세${p.e1?' · 1군':''}${pf!=null&&+v!==pf?` · 선호 ${pf}번`:''}${p.noLk===tid?' · 직접 정함':''}${ch?` · 지금 ${jno(p)}번`:''}</i></span>${dup?'<em>겹침</em>':''}</label>`; }
  const FN=freeNos(tid,D), RT=new Set(FN.ret); let fh=''; for(let d=0;d<10;d++){ const c=[]; for(let n=d*10;n<d*10+10;n++){ if(FN.free.includes(n))c.push(`<button type="button" class="ne-fn" data-a="noPick" data-v="${n}" aria-label="${n}번 넣기">${n}</button>`); else if(RT.has(n))c.push(`<span class="ne-fn ret" title="결번: 쓸 수 없음" aria-label="${n}번 결번">${n}</span>`); } if(c.length)fh+=`<span class="ne-dg">${c.join('')}</span>`; }
  return `<div class="scrim" data-a="noEditClose"><div class="sheet gut ne-sheet" data-stop="1" role="dialog" aria-label="등번호 정리"><div class="sheet-head"><div><div class="eyebrow">${esc(tname(tid))}</div><h2 class="sec">등번호 한 번에 바꾸기</h2></div><button class="x" data-a="noEditClose" aria-label="닫기">×</button></div>
    <p class="small muted">번호를 고친 뒤 '모두 저장'을 누르면 한꺼번에 바뀝니다. 서로 맞바꿀 수 있고, 겹치는 번호와 영구결번(${[...ret].sort((a,b)=>a-b).join(', ')||'없음'})은 저장되지 않습니다. 직접 정한 번호는 시즌 초 자동 맞추기가 건드리지 않습니다.</p>
    <div class="ne-free" aria-label="빈 번호"><div class="ne-fh"><b>빈 번호 ${FN.free.length}개</b><span class="muted">${UI.noSel!=null&&G.players[UI.noSel]?`${esc(G.players[UI.noSel].name)}에게 넣을 번호를 누르세요`:'선수 칸을 누른 뒤 번호를 누르면 바로 들어갑니다'}</span>${FN.ret.length?'<span class="muted">줄 그은 번호는 결번</span>':''}</div><div class="ne-fg">${fh||'<span class="muted small">빈 번호가 없습니다.</span>'}</div>
    <div class="row ne-pref"><button type="button" class="btn small" data-a="noPrefFill">선호 번호로 맞추기</button><button type="button" class="btn small${G.noPrefOff?'':' on'}" data-a="noAutoTog" aria-pressed="${!G.noPrefOff}">시즌 초 자동 맞추기 ${G.noPrefOff?'끔':'켬'}</button></div></div>
    ${UI.noErr?`<p class="small bad" style="white-space:pre-line">${esc(UI.noErr)}</p>`:''}${UI.noMsg?`<p class="small good">${esc(UI.noMsg)}</p>`:''}<div class="ne-list">${html}</div>
    <div class="row ne-foot"><button class="btn small" data-a="noEditClose">취소</button><button class="btn small primary" data-a="noEditSave">모두 저장</button></div></div></div>`; }

/* 포스트시즌 엔트리 변경 가능 여부(cafe 464): 가을야구에 남은 우리 구단만. 시리즈 사이에는 변경 가능, 시리즈 중에는 변경 불가(KBO 규정) */
function psEntryLine(){ const o=typeof psEntryOpen==='function'?psEntryOpen(G.user):null; if(o==null||G.unemp||!G.ps||!(G.ps.seeds||[]).includes(G.user)||Object.values(G.ps.res||{}).some(r=>r&&r[1]===G.user))return '';
  const s=G.ps.cur, ours=s&&(s.hi===G.user||s.lo===G.user);
  return `<p class="small ps-entry ${o?'good':'warn'}" data-ps-entry="${o?'open':'locked'}"><b>포스트시즌 엔트리 ${o?'변경 가능':'변경 불가'}</b> · ${o?`${ours?`${ROUNDK[s.round]} 1차전(${dmd(s.days[0])}) 시작 전까지`:'다음 시리즈 시작 전까지'} 바꿀 수 있습니다. 시리즈 사이에는 10일 재등록 제한이 없습니다.`:`${ROUNDK[s.round]} 진행 중에는 엔트리를 바꿀 수 없습니다(부상 선수 포함). 시리즈가 끝나면 다시 열립니다.`}</p>`; }

/* 12-13 owner: FM-style status column (stacked chips, hover shows all) and position-line colours */
function posLine(l){ l=String(l||''); if(/포수|^C$/.test(l))return 'pl-c'; if(/1루|2루|3루|유격|IF/.test(l))return 'pl-if'; if(/좌익|중견|우익|OF/.test(l))return 'pl-of'; if(/지명|DH/.test(l))return 'pl-dh'; if(/선발|불펜|마무리|중계|투수/.test(l))return 'pl-p'; return ''; }
