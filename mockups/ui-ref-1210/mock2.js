// Scratch mockup screens 6-11 (never shipped). Built from the live save (G) only; nothing invented except where marked 예시.
(function(){
const $=(s,r=document)=>r.querySelector(s);
const U=()=>G.user, TM=t=>G.teams[t], TN=t=>TM(t).city+' '+TM(t).nick, NICK=t=>TM(t).nick;
const BD=(t,sz=40)=>{try{return badge(t,sz);}catch(e){return `<span class="m2-bd" style="width:${sz}px;height:${sz}px">${TM(t).code}</span>`;}};
const P=id=>G.players[id];
const POSK={C:'포수','1B':'1루','2B':'2루','3B':'3루',SS:'유격',LF:'좌익',CF:'중견',RF:'우익',DH:'지명',SP:'선발',RP:'중계',CL:'마무리',P:'투수'};
const GRP={C:'c','1B':'if','2B':'if','3B':'if',SS:'if',LF:'of',CF:'of',RF:'of',DH:'dhx',SP:'sp',RP:'rp',CL:'rp',P:'sp'};
const chip=pos=>pos?`<span class="mk-pos ${GRP[pos]||'dhx'}">${POSK[pos]||pos}</span>`:'<span class="mk-pos dhx">교체</span>';
const face=(p,sz=40)=>{if(!p)return '';let h='';try{h=avImg(p);}catch(e){}if(typeof h==='string'&&h.includes('<'))return `<span class="m2-face" style="--s:${sz}px">${h}</span>`;if(typeof h==='string'&&h)return `<span class="m2-face" style="--s:${sz}px"><img src="${h}"></span>`;return `<span class="m2-face" style="--s:${sz}px"></span>`;};
const stars=v=>{const n=Math.max(0,Math.min(10,Math.round(((v||0)-20)/8*2)));let h='';for(let i=0;i<5;i++)h+=n>=2*i+2?'<i class="on">★</i>':n===2*i+1?'<i class="hf">★</i>':'<i>★</i>';return `<span class="m2-st">${h}</span>`;};
const lv=n=>n>=65?'top':n>=50?'hi':n>=35?'mid':'lo';
const rnum=v=>`<span class="m2-rn ${lv(v)}">${Math.round(v)}</span>`;
const form=p=>{const c=typeof condOf==='function'?condOf(p):0;return c>=2?'<b class="m2-fm up" title="컨디션 좋음">▲</b>':c<=-2?'<b class="m2-fm dn" title="컨디션 나쁨">▼</b>':'<b class="m2-fm eq" title="보통">▶</b>';};
const OV=p=>{try{return Math.round(ovr(p));}catch(e){return 0;}};
const hist=p=>(p.hist||[]).find(h=>h.y===G.year&&h.lvl==='1군')||{};
const f3=x=>isFinite(x)?x.toFixed(3).replace(/^0/,''):'-';
const avg=h=>h.ab?f3(h.h/h.ab):'-';
const era=h=>h.outs?(h.er*27/h.outs).toFixed(2):'-';
const ip=o=>o?`${Math.floor(o/3)}${o%3?'.'+o%3:''}`:'0';
const rec=t=>G.sea.rec[t]||{w:0,l:0,t:0};
const rank=t=>{const ids=Object.keys(G.sea.rec).map(Number).sort((a,b)=>{const A=rec(a),B=rec(b);return (B.w/(B.w+B.l||1))-(A.w/(A.w+A.l||1));});return ids.indexOf(t)+1;};
const gamesOf=t=>(G.games||[]).filter(g=>g.box&&(g.home===t||g.away===t)&&!g.ps).sort((a,b)=>a.day-b.day);
const won=(g,t)=>g.home===t?g.hs>g.as:g.as>g.hs;
const last5=t=>{const tl=G.sea.tl&&G.sea.tl[t];if(Array.isArray(tl)&&tl.length){return tl.slice(-5).map(x=>{const v=typeof x==='object'?(x.r??x.w??x[0]):x;return v==='W'||v===1||v===true||v==='승'?'<i class="w">승</i>':v===0||v==='D'||v==='무'?'<i class="d">무</i>':'<i class="l">패</i>';}).join('');}return gamesOf(t).slice(-5).map(g=>g.hs===g.as?'<i class="d">무</i>':won(g,t)?'<i class="w">승</i>':'<i class="l">패</i>').join('');};
const sideOf=(g,t)=>g.box.h.tid===t?g.box.h:g.box.a;
const lineupOf=t=>{const g=gamesOf(t).slice(-1)[0];return g?sideOf(g,t).lineup.map(x=>({p:P(x.id),pos:x.pos})).filter(x=>x.p):[];};
const team=t=>Object.values(G.players).filter(p=>p.team===t);
const lastS=p=>(p.lsD&&p.lsD.length?p.lsD[p.lsD.length-1]:0)||p.lastStart||0;
const nextSP=t=>{const sp=team(t).filter(p=>p.isP&&!p.injOut&&(hist(p).gs||0)>0);return sp.sort((a,b)=>lastS(a)-lastS(b))[0]||team(t).filter(p=>p.isP&&p.role==='SP')[0];};
const pitLine=p=>{const h=hist(p);return `${h.w||0}승 ${h.l||0}패 · ${era(h)} · ${ip(h.outs||0)}이닝 · 삼진 ${h.so||0}`;};
const pen=t=>{const ps=team(t).filter(p=>p.isP&&p.role!=='SP');let o=0,er=0,w=0,l=0,hd=0,sv=0;ps.forEach(p=>{const h=hist(p);o+=h.outs||0;er+=h.er||0;w+=h.w||0;l+=h.l||0;hd+=h.hld||0;sv+=h.sv||0;});return {era:o?(er*27/o).toFixed(2):'-',w,l,hd,sv};};
const strk=t=>{const gs=gamesOf(t);if(!gs.length)return '';const r=won(gs[gs.length-1],t);let n=0;for(let i=gs.length-1;i>=0&&won(gs[i],t)===r;i--)n++;return `${n}${r?'연승':'연패'}`;};
MK2={};
const host=()=>{const m=$('#app main.content')||$('#app main');return m;};
const put=(html,cls)=>{const m=host();m.innerHTML=`<div class="m2 ${cls||''}">${html}</div>`;m.scrollTop=0;};

// 6. pre-game briefing
MK2.pregame=()=>{const me=U(),nx=(nextGames(1)||[])[0];const op=nx?nx.op:((me+1)%10),home=nx?nx.home:true;
  const H=home?me:op,A=home?op:me;
  const teamHd=t=>{const r=rec(t);return `<div class="m2-th ${t===me?'me':''}">${BD(t,48)}<div><b>${TN(t)}</b><span>${rank(t)}위 · ${r.w}승 ${r.t||0}무 ${r.l}패 · ${strk(t)}</span><span class="m2-l5">최근 5경기 ${last5(t)}</span></div></div>`;};
  const lu=t=>`<table class="m2-t"><thead><tr><th>#</th><th>선수</th><th>위치</th><th>타율</th><th>홈런</th><th>타점</th><th>도루</th></tr></thead><tbody>${lineupOf(t).map((x,i)=>{const h=hist(x.p);return `<tr><td class="no">${i+1}</td><td class="nm">${face(x.p,24)}${x.p.name}<small>${x.p.bt}타</small></td><td>${chip(x.pos)}</td><td>${avg(h)}</td><td>${h.hr||0}</td><td>${h.rbi||0}</td><td>${h.sb||0}</td></tr>`;}).join('')}</tbody></table>
   <div class="m2-pen">불펜 평균자책 <b>${pen(t).era}</b> · ${pen(t).w}승 ${pen(t).l}패 · 홀드 ${pen(t).hd} · 세이브 ${pen(t).sv}</div>`;
  const sp=t=>{const p=nextSP(t);if(!p)return '';return `<div class="m2-sp">${face(p,64)}<div><small>${NICK(t)} 선발</small><b>${p.name}</b><span>${p.th}투 · ${pitLine(p)}</span><span class="m2-rr">구위 ${rnum(p.r.stf)} 제구 ${rnum(p.r.ctl)} 체력 ${rnum(p.r.sta)}</span></div></div>`;};
  const d=nx?dobj(nx.d):null;
  put(`<div class="m2-hero">${teamHd(A)}<div class="m2-vs"><small>${d?`${d.m}월 ${d.d}일`:''} · ${TM(H).city} 홈</small><b>VS</b><small>경기 전 브리핑</small></div>${teamHd(H)}</div>
  <div class="m2-g3"><section class="m2-c"><h3>${NICK(A)} 예상 라인업</h3>${lu(A)}</section>
  <section class="m2-c m2-mid"><h3>선발 맞대결</h3>${sp(A)}<div class="m2-vs2">vs</div>${sp(H)}
   <h3>우리 작전 요약</h3><ul class="m2-tac"><li><span>도루</span><b>보통</b></li><li><span>번트</span><b>자제</b></li><li><span>선발 교체</span><b>길게</b></li><li><span>대타</span><b>보통</b></li></ul><p class="m2-note">작전 값은 경기 운영 화면의 현재 설정을 그대로 보여 줍니다(목업은 예시 값).</p>
   <div class="m2-acts"><button class="m2-btn pri">경기 시작</button><button class="m2-btn">빠른 결과</button></div></section>
  <section class="m2-c"><h3>${NICK(H)} 예상 라인업</h3>${lu(H)}</section></div>`,'pre');return 1;};

// 7. game result
MK2.result=()=>{const g=gamesOf(U()).slice(-1)[0];if(!g)return 0;const hs=sideOf(g,g.home),as=sideOf(g,g.away);
  const sum=(s,k)=>s.bat.reduce((a,b)=>a+(b[k]||0),0);
  const winT=g.hs>g.as?g.home:g.away,ws=sideOf(g,winT);
  const sc=b=>(b.h||0)+(b.hr||0)*2.5+(b.rbi||0)*1.2+(b.r||0)*.6+(b.bb||0)*.4+(b.sb||0)*.5;
  const bb=[...ws.bat].sort((a,b)=>sc(b)-sc(a))[0],wp=ws.pit.find(x=>/승/.test(x.d||''));
  const pm=wp&&wp.outs>=21&&wp.er<=1;const mvp=pm?{p:P(wp.id),line:`${ip(wp.outs)}이닝 ${wp.h}피안타 ${wp.er}자책 ${wp.so}삼진`}:{p:P(bb.id),line:`${bb.ab}타수 ${bb.h}안타${bb.hr?` ${bb.hr}홈런`:''} ${bb.rbi}타점${bb.sb?` ${bb.sb}도루`:''}`};
  const L=g.line,inn=Math.max(L.h.length,L.a.length);
  const row=(t,arr,s)=>`<tr class="${t===U()?'me':''}"><td class="tn">${BD(t,20)}${NICK(t)}</td>${Array.from({length:inn},(_,i)=>`<td>${arr[i]??'x'}</td>`).join('')}<td class="r">${t===g.home?g.hs:g.as}</td><td>${sum(s,'h')}</td><td>${s.bat.reduce((a,b)=>a+(b.e||0),0)+s.pit.reduce((a,b)=>a+(b.e||0),0)}</td><td>${sum(s,'bb')}</td></tr>`;
  const bt=(t,s)=>`<section class="m2-c"><h3>${BD(t,20)} ${NICK(t)} 타자</h3><table class="m2-t sm"><thead><tr><th>선수</th><th>위치</th><th>타수</th><th>안타</th><th>홈런</th><th>타점</th></tr></thead><tbody>${s.bat.map(b=>`<tr><td class="nm">${b.n}</td><td>${chip(b.pos)}</td><td>${b.ab}</td><td>${b.h}</td><td>${b.hr}</td><td>${b.rbi}</td></tr>`).join('')}</tbody></table>
   <h4>투수</h4><table class="m2-t sm"><thead><tr><th>선수</th><th></th><th>이닝</th><th>삼진</th><th>자책</th></tr></thead><tbody>${s.pit.map(x=>`<tr><td class="nm">${x.n}</td><td>${x.d?`<span class="m2-dc ${/승/.test(x.d)?'w':/패/.test(x.d)?'l':'s'}">${x.d}</span>`:''}</td><td>${ip(x.outs)}</td><td>${x.so}</td><td>${x.er}</td></tr>`).join('')}</tbody></table></section>`;
  const d=dobj(g.day),A=g.away,H=g.home;
  const story=`${NICK(winT)}가 ${Math.max(g.hs,g.as)}:${Math.min(g.hs,g.as)}로 이겼습니다. ${mvp.p.name}이(가) ${mvp.line}로 승리를 이끌었고, ${wp?`${wp.n}이(가) 승리 투수가 됐습니다.`:''}`;
  put(`<div class="m2-score"><div class="m2-st2 ${A===U()?'me':''}">${BD(A,56)}<b>${TN(A)}</b></div><div class="m2-big"><b>${g.as}</b><i>:</i><b>${g.hs}</b><small>${d.m}월 ${d.d}일 · 경기 종료</small></div><div class="m2-st2 ${H===U()?'me':''}">${BD(H,56)}<b>${TN(H)}</b></div></div>
  <div class="m2-g2"><section class="m2-c m2-mvp">${face(mvp.p,72)}<div><small>오늘의 MVP</small><b>${mvp.p.name}</b><span>${NICK(winT)} · ${POSK[mvp.p.isP?'SP':mvp.p.pos]||''}</span><em>${mvp.line}</em></div></section>
  <section class="m2-c"><table class="m2-ls"><thead><tr><th></th>${Array.from({length:inn},(_,i)=>`<th>${i+1}</th>`).join('')}<th>R</th><th>H</th><th>E</th><th>B</th></tr></thead><tbody>${row(A,L.a,as)}${row(H,L.h,hs)}</tbody></table><p class="m2-story">${story}</p></section></div>
  <div class="m2-g2">${bt(A,as)}${bt(H,hs)}</div>
  <div class="m2-acts end"><button class="m2-btn">중계 로그 다시 보기</button><button class="m2-btn pri">계속하기</button></div>`,'res');return 1;};

// 8. squad ratings table
MK2.squad=(pit)=>{const ps=team(U()).filter(p=>!!p.isP===!!pit&&OV(p)>0).sort((a,b)=>OV(b)-OV(a)).slice(0,18);
  const BK=[['con','컨택'],['pow','파워'],['eye','선구'],['spd','주력'],['def','수비'],['vit','체력']],DK=[['rng','범위'],['arm','송구'],['fld','포구']],PK=[['stf','구위'],['ctl','제구'],['sta','체력']];
  const head=pit?PK.map(x=>x[1]):BK.map(x=>x[1]);
  const cells=p=>pit?PK.map(([k])=>`<td>${rnum(p.r[k]||0)}</td>`).join('')
     :BK.map(([k])=>`<td>${rnum(p.r[k]||0)}</td>`).join('');
  const st=p=>{const h=hist(p);return pit?`<td>${h.w||0}-${h.l||0}</td><td>${era(h)}</td><td>${h.so||0}</td>`:`<td>${avg(h)}</td><td>${h.hr||0}</td><td>${h.rbi||0}</td>`;};
  put(`<div class="m2-sq-hd"><b>선수 명단 · 능력치 보기</b><span class="m2-seg"><i class="${pit?'':'on'}">야수</i><i class="${pit?'on':''}">투수</i></span><span class="m2-legend"><span class="m2-rn lo">34</span> 부족 <span class="m2-rn mid">45</span> 보통 <span class="m2-rn hi">58</span> 좋음 <span class="m2-rn top">70</span> 뛰어남</span></div>
  <div class="m2-scroll"><table class="m2-t m2-sq"><thead><tr><th class="l">선수</th><th>위치</th><th>나이</th><th>투타</th><th>현재</th><th>잠재</th><th>폼</th>${head.map(h=>`<th class="rt">${h}</th>`).join('')}${pit?'<th>승-패</th><th>평균자책</th><th>삼진</th>':'<th>타율</th><th>홈런</th><th>타점</th>'}<th>연봉</th><th>계약</th></tr></thead>
  <tbody>${ps.map(p=>`<tr><td class="nm l">${face(p,26)}${p.name}</td><td>${chip(pit?(p.role||'SP'):p.pos)}</td><td>${p.age}</td><td>${p.th}${p.bt}</td><td>${stars(OV(p))}</td><td>${stars(p.pot)}</td><td>${form(p)}</td>${cells(p)}${st(p)}<td class="mu">${money(p.sal)}</td><td class="mu">${p.yrs?p.yrs+'년':'올해'}</td></tr>`).join('')}</tbody></table></div>
  <p class="m2-note">능력치는 우리 게임에 실제로 있는 값만 씁니다(야수 6개 · 투수 3개). 참고 게임의 클러치·도루·변화구·범위·송구 같은 칸은 우리 능력 모델에 따로 된 0~100 값이 없어 넣지 않았습니다(수비 세부는 보정값이라 표 숫자로는 맞지 않음).</p>`,'sq');return 1;};

// 9. tactics / lineup board
MK2.board=()=>{const lu=lineupOf(U());const XY={C:[50,88],'1B':[76,60],'2B':[70,40],SS:[30,40],'3B':[24,60],LF:[20,20],CF:[50,8],RF:[80,20],DH:[80,92]};
  const card=x=>{const [l,t]=XY[x.pos]||[90,90];const p=x.p;return `<div class="m2-pc" style="left:${l}%;top:${t}%">${face(p,34)}<div><b>${p.name}</b><span>${chip(x.pos)} 수비 ${rnum(p.r.def||0)} ${form(p)}</span></div></div>`;};
  const grp=(t,a,b)=>`<div class="m2-og"><h4>${t}</h4>${lu.slice(a,b).map((x,i)=>{const h=hist(x.p);return `<div class="m2-or"><b class="no">${a+i+1}</b>${face(x.p,28)}<span class="nm">${x.p.name}</span>${chip(x.pos)}<span class="mu">${avg(h)} · ${h.hr||0}홈런</span></div>`;}).join('')}</div>`;
  const pips=p=>{const f=Math.round((100-(p.fat||0))/20);let h='';for(let i=0;i<5;i++)h+=`<i class="${i<f?'on':''}"></i>`;return `<span class="m2-pip" title="체력 ${Math.round(100-(p.fat||0))}%">${h}</span>`;};
  const sp=team(U()).filter(p=>p.isP&&p.role==='SP').sort((a,b)=>OV(b)-OV(a)).slice(0,5),rp=team(U()).filter(p=>p.isP&&p.role!=='SP'&&OV(p)>0).sort((a,b)=>OV(b)-OV(a)).slice(0,8);
  const prow=(p,i,lab)=>{const h=hist(p);return `<div class="m2-pr"><b class="no">${lab||i+1}</b>${face(p,24)}<span class="nm">${p.name}</span>${pips(p)}<span class="mu">${era(h)}</span></div>`;};
  put(`<div class="m2-g3 board"><section class="m2-c"><h3>수비 배치 <small>우투 상대</small></h3><div class="m2-field">${lu.map(card).join('')}</div>
   <div class="m2-legend2"><span>${chip('SS')} 포지션</span><span>수비 ${rnum(58)}</span><span>${'<b class="m2-fm up">▲</b>'} 컨디션 좋음 <b class="m2-fm dn">▼</b> 나쁨</span></div></section>
  <section class="m2-c"><h3>타순</h3>${grp('테이블세터',0,2)}${grp('클린업',2,5)}${grp('하위 타선',5,9)}</section>
  <section class="m2-c"><h3>선발 로테이션</h3>${sp.map((p,i)=>prow(p,i)).join('')}<h3 style="margin-top:12px">불펜</h3>${rp.map((p,i)=>prow(p,i,i===0?'마':i<3?'필':'중')).join('')}<p class="m2-note">● 칸 = 남은 체력(5칸 = 100%)</p></section></div>`,'bd');return 1;};

// 10. simple save screen
MK2.save=()=>{put(`<div class="m2-save"><section class="m2-c"><h3>저장 슬롯 <button class="m2-q" title="슬롯 10개까지. 진행 중 슬롯은 하루가 지날 때마다 자동 저장됩니다.">?</button></h3>
  <div class="m2-slot on"><div><b>슬롯 1 · ${TN(U())}</b><span>${G.year}년 ${dobj(G.day).m}월 ${dobj(G.day).d}일 · ${rec(U()).w}승 ${rec(U()).l}패 · 자동 저장됨</span></div><span class="m2-tag">진행 중</span></div>
  ${[2,3].map(n=>`<div class="m2-slot"><div><b>슬롯 ${n}</b><span>비어 있음</span></div><button class="m2-btn">여기에 저장</button></div>`).join('')}
  <button class="m2-more">빈 슬롯 7개 더 보기 ▾</button></section>
  <section class="m2-c"><h3>다른 기기로 옮기기 <button class="m2-q" title="파일 하나로 내보내고, 다른 기기에서 그 파일을 불러오면 됩니다. 코드 복사는 아래 더 보기에.">?</button></h3>
  <div class="m2-two"><button class="m2-btn pri big">파일로 내보내기</button><button class="m2-btn big">파일 불러오기</button></div>
  <details class="m2-det"><summary>코드로 옮기기</summary><p>코드 만들기 · 붙여넣기 (기존 기능 그대로)</p></details>
  <details class="m2-det"><summary>자동 복원 지점 · 주요 시점마다 · 0개</summary><p>주요 시점 / 매주 / 끄기 · 지금 남기기</p></details>
  <div class="m2-acct">계정: 게스트 <button class="m2-lnk">Google로 로그인</button></div></section></div>`,'sv');return 1;};
})();
