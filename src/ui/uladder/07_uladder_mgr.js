/* ===== 래더 감독 모드 화면(구단주 11-24 "레더는 감독모드로, OOTP처럼"): 직접으로 고른 경기를 타석마다 운영 =====
   엔진: 04_uladder_mgr(ulMgPeek 재실행 · ulMgAct 결정 넣기) · 06m_mgr_mode(작전 적용). 화면은 전체를 덮는 창(#ulmg) 하나:
   PC 1366x768은 세 칸(전광판·상황·대결 | 경기장·진행 | 작전·불펜·벤치·중계), 페이지는 스크롤하지 않고 칸 안만 스크롤. 휴대폰은 한 줄로 쌓는다.
   결정은 묻는 곳마다 기록되고(저장에 남음), 새로 고침해도 같은 씨앗·같은 기록으로 다시 돌려 같은 장면에서 이어 간다 */
const ULM={on:false,r:null,ord:{},pre:null,mode:'pa',tab:'',msg:'',busy:false,seen:-1,swap:-1,pick:null};
const ULM_POS=['C','1B','2B','3B','SS','LF','CF','RF','DH'];
const ULM_OUT={K:'삼진',BB:'볼넷',HBP:'몸에 맞는 공',HR:'홈런','1B':'안타','2B':'2루타','3B':'3루타',OUT:'아웃',DP:'병살',SAC:'희생번트'};
function ulmL(){ const U=uld(); return U&&U.league||null; }
function ulmRoot(){ let el=document.getElementById('ulmg'); if(!el){ el=document.createElement('div'); el.id='ulmg'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','감독 모드'); document.body.appendChild(el); } return el; }
let ulmSaveT=0; function ulmSave(){ clearTimeout(ulmSaveT); ulmSaveT=setTimeout(()=>{ try{ ulSave(); }catch(e){} },700); }
/* 멈출 곳: pa 매 타석 · half 다음 이닝 · key 득점권·후반 접전 · end 이 경기 끝(다음 직접 경기 시작 전) · all 연전 끝까지 */
function ulmStop(mode,ref){ return (i,info)=>{ if(mode==='all')return false; if(info.gi!==ref.gi)return true; if(info.pt==='pre')return true; if(mode==='pa')return true; if(mode==='end')return false;
  const h=(info.inn-1)*2+(info.top?0:1); if(mode==='half')return h!==ref.h; if(mode==='key')return h!==ref.h&&info.inn>=7&&Math.abs(info.lead)<=3||info.risp||info.inn>=8&&Math.abs(info.lead)<=2; return true; }; }
function ulmPeek(mode,ref){ const L=ulmL(); if(!L)return null; let r=null; try{ r=ulMgPeek(L,ulmStop(mode||'pa',ref||{gi:-1,h:-1})); }catch(e){ console.error(e); ULM.msg='경기를 다시 열지 못했습니다.'; return null; }
  ULM.r=r; ULM.ord={}; ULM.swap=-1; ULM.pick=null; if(r&&r.pause&&r.pause.pt==='pre'){ const m=r.pause.mine; ULM.pre={ln:m.order.map(id=>[id,m.pos[id]]),sp:m.sp}; } else ULM.pre=null; return r; }
function ulmOpen(){ const L=ulmL(); if(!L||!ulMgNeed(L))return false; ULM.on=true; ULM.msg=''; ULM.seen=-1; ulmPeek('pa'); ulmRender(); return true; }
function ulmClose(){ ULM.on=false; const el=document.getElementById('ulmg'); if(el)el.remove(); try{ render(); }catch(e){} }
/* 지금 묻는 곳에 결정을 넣고 다음 멈출 곳까지 */
function ulmSend(d,mode){ const L=ulmL(), r=ULM.r; if(!L||!r||!r.pause||ULM.busy)return; ULM.busy=true; try{ const s=r.pause, ref={gi:r.gi,h:s.pt==='pa'?s.half:-1};
    ulMgAct(L,r.key,r.gi,r.i,d&&Object.keys(d).length?d:null); ULM.mode=mode||ULM.mode; ULM.seen=s.pt==='pa'?s.pbp.length:0; ulmPeek(ULM.mode,ref); ulmSave(); }
  finally{ ULM.busy=false; } ulmRender(); }
function ulmOrders(){ const o=Object.assign({},ULM.ord); for(const k of Object.keys(o))if(o[k]===undefined)delete o[k]; return o; }
/* ---- 그림: 경기장(위치·주자·마지막 타구) ---- */
const ulmXY=(x,y)=>[x,128-y];
function ulmFieldSvg(s,me){ const D=s.dim||{lf:99,cf:122,rf:99}, pts=[]; for(let a=-45;a<=45;a+=5){ const d=fenceAt(D,a), t=a*Math.PI/180; pts.push(ulmXY(d*Math.sin(t),d*Math.cos(t)).map(v=>v.toFixed(1)).join(',')); }
  const H=ulmXY(0,0), B1=ulmXY(19.4,19.4), B2=ulmXY(0,38.8), B3=ulmXY(-19.4,19.4), P=s.P, fp=s.fpos||{};
  const fld=Object.entries(fp).map(([pos,[x,y]])=>{ const [X,Y]=ulmXY(x,y); return `<g class="ulm-f"><circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="2.6"/><text x="${X.toFixed(1)}" y="${(Y+6.5).toFixed(1)}">${POSS[pos]||pos}</text></g>`; }).join('');
  const run=[B1,B2,B3].map((b,i)=>s.base[i]?`<g class="ulm-r"><rect x="${(b[0]-3).toFixed(1)}" y="${(b[1]-3).toFixed(1)}" width="6" height="6" transform="rotate(45 ${b[0]} ${b[1]})"/><text x="${b[0].toFixed(1)}" y="${(b[1]-5).toFixed(1)}">${esc(((P[s.base[i]]||{}).n||'').slice(0,4))}</text></g>`:'').join('');
  const last=ulmLastRow(s), anim=last?ulmAnim(last):'';
  return `<svg class="ulm-fd" viewBox="-108 -4 216 140" role="img" aria-label="경기장: 수비 위치와 주자"><path class="ulm-grass" d="M${H.join(',')} L${pts.join(' L')} Z"/><path class="ulm-dirt" d="M${H.join(',')} L${B1.join(',')} L${B2.join(',')} L${B3.join(',')} Z"/>
    <line class="ulm-foul" x1="${H[0]}" y1="${H[1]}" x2="${pts[0].split(',')[0]}" y2="${pts[0].split(',')[1]}"/><line class="ulm-foul" x1="${H[0]}" y1="${H[1]}" x2="${pts[pts.length-1].split(',')[0]}" y2="${pts[pts.length-1].split(',')[1]}"/>
    ${[H,B1,B2,B3].map(b=>`<rect class="ulm-b" x="${b[0]-1.6}" y="${b[1]-1.6}" width="3.2" height="3.2" transform="rotate(45 ${b[0]} ${b[1]})"/>`).join('')}${fld}${run}${anim}</svg>`; }
/* 마지막 타석(물리 기록 r[20]): 공이 떨어진 곳·잡은 야수가 달려간 길·송구 */
function ulmLastRow(s){ const L=s.pbp||[]; for(let k=L.length-1;k>=0&&k>=ULM.seen-1;k--){ const x=L[k]; if(x&&typeof x[1]==='number')return Array.isArray(x[20])?x:null; } return null; }
function ulmAnim(row){ const q=row[20], hang=clamp((q[3]||10)/10,.5,3), [lx,ly]=ulmXY(q[4],q[5]), [sx,sy]=ulmXY(q[8]||q[4],q[9]||q[5]), H=ulmXY(0,0), air=q[7]!==6&&q[7]!==7, apex=air?Math.min(40,(q[1]||10)*.8):0;
  const mx=(H[0]+lx)/2, my=(H[1]+ly)/2-apex, dur=hang.toFixed(2), tb=q[10]?[null,ulmXY(19.4,19.4),ulmXY(0,38.8),ulmXY(-19.4,19.4),ulmXY(0,0)][q[10]]:null;
  const path=`M${H[0]},${H[1]} Q${mx.toFixed(1)},${my.toFixed(1)} ${lx.toFixed(1)},${ly.toFixed(1)}`, rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  return `<g class="ulm-play"><path class="ulm-tr" d="${path}"/>${rm?`<circle class="ulm-ball" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="1.8"/>`:`<circle class="ulm-ball" r="1.8"><animateMotion dur="${dur}s" fill="freeze" path="${path}"/></circle>`}
    ${q[6]?`<line class="ulm-run" x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}"/>`:''}${tb?`<line class="ulm-thr" x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${tb[0].toFixed(1)}" y2="${tb[1].toFixed(1)}"/>`:''}
    <text class="ulm-cap" x="0" y="134">${esc(`${q[0]}km/h · ${q[1]}° · ${['떨어짐','평범한 처리','달려가 잡음','다이빙','담장 앞','홈런 훔침','땅볼 처리','다이빙 캐치','홈런','펜스 맞음'][q[7]]||''}`)}</text></g>`; }
/* ---- 글: 전광판·대결·중계 ---- */
function ulmLine(s){ const n=Math.max(9,s.line.a.length+(s.top?1:0),s.line.h.length+(!s.top?1:0)), row=k=>{ const L=s.line[k].slice(); if((k==='a')===s.top)L.push(s.runs); return L; };
  const a=row('a'), h=row('h'), sum=L=>L.reduce((x,y)=>x+(+y||0),0), cell=(L,i)=>`<td>${L[i]!=null?L[i]:''}</td>`;
  return `<table class="ulm-ls"><tr><th></th>${Array.from({length:n},(_,i)=>`<th>${i+1}</th>`).join('')}<th>R</th></tr>${[['a',a],['h',h]].map(([k,L])=>`<tr class="${k===s.me?'me':''}"><th>${esc((s.sides[k].name||'').slice(0,6))}</th>${Array.from({length:n},(_,i)=>cell(L,i)).join('')}<td class="r">${s.score[k]}</td></tr>`).join('')}</table>`; }
function ulmBox(x){ return x?`${x.h||0}/${x.ab||0}${x.hr?` ${x.hr}HR`:''}${x.bb?` ${x.bb}BB`:''}${x.so?` ${x.so}K`:''}`:''; }
function ulmPit(x){ return x?`${Math.floor((x.outs||0)/3)}.${(x.outs||0)%3}이닝 ${x.r||0}실점 ${x.so||0}K · ${x.pc||0}구`:''; }
function ulmPlayerTxt(p){ if(!p)return ''; return p.isP?`구위 ${p.r.stf} · 제구 ${p.r.ctl} · 체력 ${p.r.sta}`:`컨택 ${p.r.con} · 파워 ${p.r.pow} · 선구 ${p.r.eye} · 주력 ${p.r.spd}`; }
function ulmMatch(s){ const bs=s.top?'a':'h', fs=s.top?'h':'a', P=s.P, b=P[s.bat], p=P[s.pit], od=P[s.od], bx=s.sides[bs].box[s.bat], px=s.sides[fs].box[s.pit];
  return `<div class="ulm-mu"><p class="dk-t">${s.inn}회${s.top?'초':'말'} · ${['무사','1사','2사'][s.outs]||'2사'} · ${s.base.some(Boolean)?[0,1,2].filter(i=>s.base[i]).map(i=>i+1).join('·')+'루':'주자 없음'}</p>
    <p><b>${esc(b?b.n:'-')}</b> <span class="muted small">${b?esc(b.bt)+'타 · '+esc(POSS[s.sides[bs].pos[s.bat]]||''):''}</span> <span class="num small">${ulmBox(bx)}</span></p><p class="small muted">${ulmPlayerTxt(b)}</p>
    <p>vs <b>${esc(p?p.n:'-')}</b> <span class="muted small">${p?esc(p.th)+'투':''}</span> <span class="num small">${ulmPit(px)}</span></p><p class="small muted">${ulmPlayerTxt(p)}${px&&px.pc>=95?' · <b class="ulm-warn">지침</b>':''}${s.mg.cold[s.pit]>0?' · 몸이 덜 풀림':''}</p>
    <p class="small muted">다음 타자 ${esc(od?od.n:'-')}</p></div>`; }
function ulmPbp(s){ const P=s.P, out=[]; let cur=-1; for(const x of s.pbp){ if(!x)continue; if(x[0]!==cur){ cur=x[0]; out.push(`<li class="h">${Math.floor(cur/2)+1}회${cur%2?'말':'초'}</li>`); }
    if(x[1]==='PC'){ out.push(`<li class="m">투수 교체: ${esc((P[x[2]]||{}).n||'')}</li>`); continue; } if(x[1]==='SB'||x[1]==='CS'){ out.push(`<li class="m">${esc((P[x[2]]||{}).n||'주자')} ${x[1]==='SB'?(RUNK[x[5]]||'도루 성공'):(x[5]==='PK'?'견제사':'도루 실패')}</li>`); continue; }
    if(typeof x[1]!=='number')continue; const b=P[x[1]], o=x[3], n=x[6]||0, bip=typeof x[17]==='string'?x[17]:'', m=x[18]&&typeof x[18]==='object'?x[18]:{};
    const t=m.ibb?'고의4구':m.sq?(m.bunt==='sac'?'스퀴즈 성공':m.bunt==='hit'?'스퀴즈 번트 안타':m.bunt==='fc'?'스퀴즈, 주자 홈 아웃':'스퀴즈 실패'):(o==='OUT'||o==='DP'||o==='1B'||o==='2B'||o==='3B'||o==='HR')&&bip?cupBipTxt(o,bip,.5,n,null):ULM_OUT[o]||o;
    out.push(`<li class="${n?'sc':''}"><b>${esc(b?b.n:'-')}</b> ${esc(t)}${n?` <span class="num">+${n}</span>`:''} <span class="muted">${x[7]}:${x[8]}</span></li>`); }
  return `<ol class="ulm-pbp" aria-label="중계">${out.reverse().slice(0,60).join('')}</ol>`; }
/* ---- 작전 칸 ---- */
const ulmChip=(a,v,on,l,dis)=>`<button type="button" class="ulm-c${on?' on':''}" data-a="${a}" data-v="${esc(String(v))}" aria-pressed="${on?'true':'false'}"${dis?' disabled':''}>${l}</button>`;
function ulmAlUi(al){ al=al||{}; return {i:al.ifIn?1:0,dp:al.dp?1:0,c:al.cin?1:0,l:al.ln?1:0,s:al.shift||0,o:al.of<0?-1:al.of>0?1:0}; }
function ulmOff(s){ const o=ULM.ord, b=s.base, my=s.sides[s.me], P=s.P, out=s.outs;
  const plays=[['','감독에게'],['sw','강공'],['tk','기다리기'],...(b[0]&&!b[1]?[['hr','히트 앤드 런'],['rh','런 앤드 히트']]:[]),...((b[0]||b[1])&&!b[2]&&out<2?[['sac','희생번트']]:[]),...(!b[2]?[['bh','기습번트']]:[]),...(b[2]&&out<2?[['sq','스퀴즈'],['ss','세이프티 스퀴즈']]:[]),['n','번트 금지']];
  const st=[['','감독에게'],...(b[0]&&!b[1]?[['2','2루 도루']]:[]),...(b[1]&&!b[2]?[['3','3루 도루']]:[]),...(b[0]&&b[1]&&!b[2]?[['d','더블 스틸']]:[]),['0','뛰지 마']];
  const bench=my.bench.map(id=>P[id]).filter(Boolean);
  return `<div class="ulm-g"><p class="dk-t">타격 작전</p><div class="ulm-cs">${plays.map(([v,l])=>ulmChip('ulmPl',v,(o.pl||'')===v,l)).join('')}</div></div>
    <div class="ulm-g"><p class="dk-t">주루</p><div class="ulm-cs">${st.map(([v,l])=>ulmChip('ulmSt',v,String(o.st??'')===v,l)).join('')}</div></div>
    <div class="ulm-g"><p class="dk-t">대타 <span class="muted small">(${esc((P[s.bat]||{}).n||'')} 대신)</span></p><div class="ulm-cs">${bench.length?bench.map(q=>ulmChip('ulmPh',q.id,o.ph===q.id,`${esc(q.n)} <small>${q.r.con}/${q.r.pow}</small>`)).join(''):'<span class="small muted">벤치 없음</span>'}</div></div>
    ${b.some(Boolean)&&bench.length?`<div class="ulm-g"><p class="dk-t">대주자</p><div class="ulm-cs">${[0,1,2].filter(i=>b[i]).map(i=>bench.map(q=>ulmChip('ulmPr',i+':'+q.id,o.pr&&o.pr[0]===i&&o.pr[1]===q.id,`${i+1}루 ${esc(q.n)} <small>주력 ${q.r.spd}</small>`)).join('')).join('')}</div></div>`:''}`; }
function ulmDef(s){ const o=ULM.ord, my=s.sides[s.me], P=s.P, al=o.al!==undefined?Object.assign(ulmAlUi(null),o.al||{}):ulmAlUi(my.al), ap=o.ap!==undefined?o.ap:s.mg.ap, hold=o.hold!==undefined?o.hold:s.mg.hold, b=s.base;
  const pen=my.pen.filter(x=>!x.used).map(x=>Object.assign({},x,{p:P[x.id]})).filter(x=>x.p).sort((x,y)=>y.ok-x.ok||x.sp-y.sp), cur=P[s.pit], cx=my.box[s.pit]||{};
  const alc=(k,v,l)=>ulmChip('ulmAl',k+':'+v,(al[k]||0)===v,l);
  return `<div class="ulm-g"><p class="dk-t">수비 위치</p><div class="ulm-cs">${alc('i',0,'내야 보통')}${alc('i',1,'내야 전진')}${alc('dp',1,'병살 위치')}${alc('c',1,'코너 전진')}${alc('l',1,'라인 수비')}</div><div class="ulm-cs">${alc('s',-1,'밀어치기 쪽')}${alc('s',0,'시프트 없음')}${alc('s',1,'당겨치기 쪽')}</div><div class="ulm-cs">${alc('o',-1,'외야 앞')}${alc('o',0,'외야 보통')}${alc('o',1,'외야 뒤')}</div></div>
    <div class="ulm-g"><p class="dk-t">투구</p><div class="ulm-cs">${ulmChip('ulmAp','',!ap,'정면 승부')}${ulmChip('ulmAp','k',ap==='k','삼진 위주')}${ulmChip('ulmAp','c',ap==='c','맞춰 잡기')}${ulmChip('ulmOne','pa2',!!o.pa2,'피해 가기')}${ulmChip('ulmOne','ibb',!!o.ibb,'고의4구')}</div>
      <div class="ulm-cs">${b[0]||b[1]?`${ulmChip('ulmHold',hold?0:1,!!hold,'주자 묶기')}${ulmChip('ulmOne','pko',!!o.pko,'견제구')}`:''}${ulmChip('ulmOne','mv',!!o.mv,`마운드 방문 <small>${s.mg.mv}번 남음</small>`,s.mg.mv<=0||s.mg.mvNow)}</div></div>
    <div class="ulm-g"><p class="dk-t">불펜 <span class="muted small">${esc(cur?cur.n:'')} ${cx.pc||0}구</span></p><div class="ulm-pen">${pen.map(x=>`<div class="ulm-pr${x.ok?'':' off'}"><span>${esc(x.p.n)} <small class="muted">${x.sp?'선발':'구원'} · 구위 ${x.p.r.stf} · 피로 ${x.p.fat}</small>${x.warm===2?' <b class="ulm-ok">준비됨</b>':x.warm===1?' <span class="ulm-warn">몸 푸는 중</span>':''}</span>${x.ok?`${x.warm?'':ulmChip('ulmWu',x.id,o.wu===x.id,'몸 풀기')}${ulmChip('ulmPc',x.id,o.pc===x.id,'교체')}`:'<small class="muted">등판 불가</small>'}</div>`).join('')||'<p class="small muted">남은 투수 없음</p>'}</div></div>
    ${my.bench.length?`<div class="ulm-g"><p class="dk-t">수비 교체</p><div class="ulm-cs">${ULM.pick==null?my.order.filter(id=>my.pos[id]!=='DH').map(id=>ulmChip('ulmDsOut',id,false,`${POSS[my.pos[id]]||my.pos[id]} ${esc((P[id]||{}).n||'')}`)).join(''):`<span class="small">${esc((P[ULM.pick]||{}).n||'')} 대신:</span> ${my.bench.map(id=>ulmChip('ulmDsIn',id,o.ds&&o.ds[1]===id,esc((P[id]||{}).n||''))).join('')}${ulmChip('ulmDsOut','',false,'취소')}`}</div></div>`:''}`; }
function ulmCoach(s){ const so=Object.assign({},s.mg.so,ULM.ord.so||{}); const row=(k,l)=>`<span class="ulm-co">${l} ${ulmChip('ulmSo',k+':a',so[k]!=='m','AI')}${ulmChip('ulmSo',k+':m',so[k]==='m','직접')}</span>`;
  return `<div class="ulm-g ulm-coach"><p class="dk-t">코치에게 맡기기 <span class="muted small">(직접: AI가 대신하지 않음)</span></p>${row('pc','투수 교체')}${row('sub','대타·대주자·대수비')}${row('run','도루·번트')}</div>`; }
/* 경기 전: 타순·수비 위치·선발 투수 */
function ulmPreHtml(s){ const E=ULM.pre, P=s.P, m=s.mine, used=new Set(E.ln.map(x=>x[0])), bench=[...m.order,...m.bench].filter(id=>!used.has(id)&&P[id]&&!P[id].inj);
  const rows=E.ln.map(([id,pos],i)=>{ const p=P[id]||{}; return `<li class="${ULM.swap===i?'sel':''}"><span class="num">${i+1}</span> ${ulmChip('ulmPreSel',i,ULM.swap===i,`${esc(p.n||'')} <small>${POSS[pos]||pos}</small>`)} <small class="muted">${p.r?`${p.r.con}/${p.r.pow}/${p.r.spd}`:''}</small> <span class="ulm-ud">${ulmChip('ulmPreUp',i,false,'▲',i===0)}${ulmChip('ulmPreDn',i,false,'▼',i===8)}</span></li>`; }).join('');
  const sps=m.rot.map(id=>P[id]).filter(p=>p&&!p.inj); /* 선발은 로테이션에서(피로를 보고 고른다) */
  return `<section class="ulm-pre"><h2 class="sec">경기 전 · ${esc(m.name)} 라인업</h2><p class="small muted">타자를 누른 뒤 다른 타자를 누르면 ${ULM.swap>=0?'수비 위치를':'타순을'} 맞바꿉니다. 벤치 선수를 누르면 고른 자리에 들어갑니다.</p>
    <div class="ulm-pre-g"><div><ol class="ulm-ln">${rows}</ol><div class="ulm-cs">${ulmChip('ulmPreMode',ULM.swapPos?0:1,!!ULM.swapPos,'수비 위치 맞바꾸기')}</div>
      <p class="dk-t">벤치</p><div class="ulm-cs">${bench.map(id=>ulmChip('ulmPreBench',id,false,`${esc(P[id].n)} <small>${POSS[P[id].pos]||P[id].pos}</small>`,ULM.swap<0)).join('')||'<span class="small muted">없음</span>'}</div></div>
    <div><p class="dk-t">선발 투수</p><div class="ulm-cs ulm-sp">${sps.map(p=>ulmChip('ulmPreSp',p.id,E.sp===p.id,`${esc(p.n)} <small>구위 ${p.r.stf} · 피로 ${p.fat}</small>`)).join('')}</div>
      <p class="dk-t">상대 ${esc(s.opp.name)}</p><p class="small">${s.opp.order.map((id,i)=>`${i+1}. ${esc((P[id]||{}).n||'')}`).join(' · ')}</p><p class="small">선발 ${esc((P[s.opp.sp]||{}).n||'')}</p></div></div>
    <div class="btns"><button class="btn primary" data-a="ulmPreGo">이 라인업으로 시작</button><button class="btn" data-a="ulmPreReset">감독 추천으로</button></div></section>`; }
function ulmDoneHtml(r){ const L=ulmL(), me=r.side==='A'?0:1; return `<section class="ulm-done"><h2 class="sec">3연전 끝</h2>${r.games.map((g,i)=>`<p>${i+1}차전 <b class="num">${g[me]}:${g[1-me]}</b> ${g[me]>g[1-me]?'승':g[me]<g[1-me]?'패':'무'}${g[2]>9?` (${g[2]}회)`:''}${ulMgPlan(L,r.key)[i]?' · 직접':' · 자동'}</p>`).join('')}<p class="small muted">결정 기록은 리그 결과에 남고, 같은 기록으로 다시 돌려 확인합니다.</p><div class="btns"><button class="btn primary" data-a="ulmCommit">결과 반영하고 계속</button></div></section>`; }
function ulmHtml(){ const r=ULM.r, L=ulmL(); if(!r||!L)return `<div class="ulm-top"><b>감독 모드</b><button class="btn small" data-a="ulmClose">닫기</button></div><p class="ulm-msg">${esc(ULM.msg||'운영할 경기가 없습니다.')}</p>`;
  const nm=r.names||[], me=r.side==='A'?0:1, series=(r.games||[]).map((g,i)=>`<span class="ulm-sg">${i+1}차전 ${g[me]}:${g[1-me]}</span>`).join('');
  const head=`<div class="ulm-top"><b class="ulm-t">감독 모드</b><span class="small">${esc(nm[me]||'')} vs ${esc(nm[1-me]||'')}${r.gi!=null?` · ${r.gi+1}차전`:''}</span>${series}<span class="ulm-sp1"></span>${r.done?'':`<button class="btn small" data-a="ulmAuto" title="남은 결정을 감독(AI)에게 맡깁니다">자동으로 마치기</button>`}<button class="btn small" data-a="ulmClose">나중에</button></div>`;
  if(r.done)return head+ulmDoneHtml(r); const s=r.pause; if(s.pt==='pre')return head+ulmPreHtml(s);
  const def=!s.off, tab=ULM.tab||(def?'def':'off');
  const go=`<div class="ulm-go"><button class="btn primary" data-a="ulmGo" data-v="pa">다음 타석</button><button class="btn" data-a="ulmGo" data-v="key" title="득점권·후반 접전에서 멈춤">중요한 순간까지</button><button class="btn" data-a="ulmGo" data-v="half">이닝 끝까지</button><button class="btn" data-a="ulmGo" data-v="end">이 경기 맡기기</button></div>`;
  const ordN=Object.keys(ulmOrders()).length;
  return head+`<div class="ulm-main"><div class="ulm-col ulm-a">${ulmLine(s)}${ulmMatch(s)}${ulmCoach(s)}</div>
    <div class="ulm-col ulm-b">${ulmFieldSvg(s)}<p class="small ulm-ord">${ordN?`지시 ${ordN}개 · '다음 타석'을 누르면 적용`:def?'수비 중 · 작전이 없으면 감독(AI)이 운영':'공격 중 · 작전이 없으면 감독(AI)이 운영'}</p>${go}${ULM.msg?`<p class="ulm-msg">${esc(ULM.msg)}</p>`:''}</div>
    <div class="ulm-col ulm-c"><div class="itabs ulm-tabs">${ulmChip('ulmTab','off',tab==='off','공격'+(s.off?' ●':''))}${ulmChip('ulmTab','def',tab==='def','수비'+(def?' ●':''))}${ulmChip('ulmTab','pbp',tab==='pbp','중계')}</div>
      ${tab==='pbp'?ulmPbp(s):tab==='off'?(s.off?ulmOff(s):'<p class="small muted">상대 공격 중입니다. 수비 작전은 \'수비\'에서.</p>'):(def?ulmDef(s):'<p class="small muted">우리 공격 중입니다. 공격 작전은 \'공격\'에서.</p>')}${tab!=='pbp'?ulmPbp(s):''}</div></div>`; }
function ulmRender(){ if(!ULM.on)return; const el=ulmRoot(); el.innerHTML=ulmHtml(); }
/* 리그 화면 카드: 다음 우리 연전의 경기별 직접/자동 */
function ulmPlanHtml(L){ try{ return ulmPlanHtml0(L); }catch(e){ console.error(e); return ''; } } /* 리그 카드가 이 칸 때문에 깨지지 않게 */
function ulmPlanHtml0(L){ const n=ulMgNext(L); if(!n)return ''; const P=ulMgPlan(L,n.key), op=L.teams[n.opp], need=ulMgNeed(L);
  return `<div class="ul-mgp"><p class="dk-t">감독 모드 · ${n.ps?'다음 시리즈':'다음 3연전'} vs ${esc(op?op.name:'')}</p><div class="ulm-cs">${Array.from({length:n.best},(_,i)=>{ const on=!!P[i], st=ulMgStarted(L,n.key,i); return `<span class="ul-mgg">${i+1}차전 ${ulmChip('ulmPlan',i+':0',!on,'자동',st)}${ulmChip('ulmPlan',i+':1',on,'직접',st)}</span>`; }).join('')}</div>${need&&ulMgBusy(L)?'<p class="small"><button class="btn small primary" data-a="ulmResume">직접 운영 이어 하기</button></p>':''}<p class="small muted">직접: 타석마다 작전·투수 교체·대타를 지시합니다. 자동: 지금처럼 감독(AI)이 치릅니다.</p></div>`; }
Object.assign(A,{
  ulmPlan(v){ const L=ulmL(), n=ulMgNext(L); if(!n)return; const [i,on]=String(v).split(':').map(Number); const m=ulMgSetPlan(L,n.key,i,on); if(m)return ulSay(m,true); ulSave(); render(); },
  ulmResume(){ if(!ulmOpen())ulSay('운영할 경기가 없습니다.',true); },
  ulmClose(){ ulmClose(); },
  ulmTab(v){ ULM.tab=v; ulmRender(); },
  ulmPl(v){ ULM.ord.pl=v||undefined; if(v==='sq'||v==='ss'||v==='sac'||v==='bh'||v==='n')ULM.ord.st=undefined; ulmRender(); },
  ulmSt(v){ ULM.ord.st=v===''?undefined:v==='d'?'d':+v; ulmRender(); },
  ulmPh(v){ ULM.ord.ph=ULM.ord.ph===+v?undefined:+v; ulmRender(); },
  ulmPr(v){ const [k,id]=String(v).split(':').map(Number); ULM.ord.pr=ULM.ord.pr&&ULM.ord.pr[0]===k&&ULM.ord.pr[1]===id?undefined:[k,id]; ulmRender(); },
  ulmAl(v){ const [k,x]=String(v).split(':'), s=ULM.r.pause, cur=ULM.ord.al!==undefined?Object.assign(ulmAlUi(null),ULM.ord.al||{}):ulmAlUi(s.sides[s.me].al), n=+x; if(k==='dp'||k==='c'||k==='l')cur[k]=cur[k]?0:1; else cur[k]=n; if(k==='i'&&n)cur.dp=0; if(k==='dp'&&cur.dp)cur.i=0; ULM.ord.al=cur; ulmRender(); },
  ulmAp(v){ ULM.ord.ap=v||null; ulmRender(); },
  ulmHold(v){ ULM.ord.hold=+v; ulmRender(); },
  ulmOne(v){ ULM.ord[v]=ULM.ord[v]?undefined:1; if(v==='ibb'&&ULM.ord.ibb)ULM.ord.pa2=undefined; if(v==='pa2'&&ULM.ord.pa2)ULM.ord.ibb=undefined; ulmRender(); },
  ulmWu(v){ ULM.ord.wu=ULM.ord.wu===+v?undefined:+v; ulmRender(); },
  ulmPc(v){ ULM.ord.pc=ULM.ord.pc===+v?undefined:+v; ulmRender(); },
  ulmDsOut(v){ ULM.pick=v===''?null:+v; ulmRender(); },
  ulmDsIn(v){ if(ULM.pick!=null)ULM.ord.ds=[ULM.pick,+v]; ULM.pick=null; ulmRender(); },
  ulmSo(v){ const [k,x]=String(v).split(':'); ULM.ord.so=Object.assign({},ULM.ord.so||{},{[k]:x}); ulmRender(); },
  ulmGo(v){ ulmSend(ulmOrders(),v||'pa'); },
  ulmAuto(){ if(!confirm('남은 결정을 모두 감독(AI)에게 맡기고 이 3연전을 끝까지 치릅니다.'))return; const r=ULM.r; if(r&&r.pause)ulmSend(null,'all'); },
  ulmCommit(){ ULM.on=false; const el=document.getElementById('ulmg'); if(el)el.remove(); return ulSim(false); },
  ulmPreSel(v){ const i=+v, E=ULM.pre; if(ULM.swap<0||ULM.swap===i){ ULM.swap=ULM.swap===i?-1:i; return ulmRender(); } const j=ULM.swap; if(ULM.swapPos){ const t=E.ln[i][1]; E.ln[i][1]=E.ln[j][1]; E.ln[j][1]=t; } else { const t=E.ln[i]; E.ln[i]=E.ln[j]; E.ln[j]=t; } ULM.swap=-1; ulmRender(); },
  ulmPreMode(v){ ULM.swapPos=+v===1; ulmRender(); },
  ulmPreUp(v){ const i=+v, E=ULM.pre; if(i>0){ const t=E.ln[i]; E.ln[i]=E.ln[i-1]; E.ln[i-1]=t; } ulmRender(); },
  ulmPreDn(v){ const i=+v, E=ULM.pre; if(i<8){ const t=E.ln[i]; E.ln[i]=E.ln[i+1]; E.ln[i+1]=t; } ulmRender(); },
  ulmPreBench(v){ const E=ULM.pre; if(ULM.swap<0)return; E.ln[ULM.swap]=[+v,E.ln[ULM.swap][1]]; ULM.swap=-1; ulmRender(); },
  ulmPreSp(v){ ULM.pre.sp=+v; ulmRender(); },
  ulmPreReset(){ const m=ULM.r.pause.mine; ULM.pre={ln:m.order.map(id=>[id,m.pos[id]]),sp:m.sp}; ULM.swap=-1; ulmRender(); },
  ulmPreGo(){ const s=ULM.r.pause, m=s.mine, E=ULM.pre, d={}; if(JSON.stringify(E.ln)!==JSON.stringify(m.order.map(id=>[id,m.pos[id]])))d.ln=E.ln; if(E.sp!==m.sp)d.sp=E.sp; ulmSend(d,'pa'); }
});
