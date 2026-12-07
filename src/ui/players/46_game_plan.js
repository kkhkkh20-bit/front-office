/* ---------- 12-06g 경기 운영 계획 (선수단 > 전력 > 경기 운영 계획). Engine: 47d_game_plan.js ----------
   The screen opens with the manager's current plan (agreed lines + his own choices). The draft lives in UI.gpD (not saved) until the GM asks the
   manager; the odds per changed line are shown before submitting. Three columns on PC (lineup | rotation + bullpen | pitching plan + agreement),
   stacked on phones. Each column scrolls inside itself so the PC page never scrolls.
   Owner 12-06: lineup and late-relief board are edited by drag and drop (PC) or tap-to-select then tap-to-place (phones, also PC).
   Drag/tap tokens: b:<pid> bench bat, s:<i> batting slot, p:<i> slot position, pen:<pid> reliever, late:a|b|cl board slot (gpAct). */
function gpDraft(){ const tid=G.user; const D=UI.gpD; if(D&&D._day===G.day&&D._tid===tid&&D._mid===(G.mgr[tid]||{}).id)return D;
  const N=gplDefault(tid); N._day=G.day; N._tid=tid; N._mid=(G.mgr[tid]||{}).id; UI.gpD=N; return N; }
const gpP=id=>G.players[id];
const gpBt=p=>p?(p.bt==='양'?'양타':p.bt==='좌'?'좌타':'우타'):'';
/* pen membership follows the rotation: 1st-team pitchers not in the rotation; new arms enter as middle relief */
function gpNorm(D){ const tid=G.user; const d=depth(tid); const pit=[...new Set([...d.sp,...d.pen].map(p=>p.id).concat(D.rot))]; const rot=new Set(D.rot), on=new Set(pit.filter(id=>!rot.has(id)));
  const P=D.pen||{cl:null,su:[],mr:[],mu:[]}; const f=a=>(a||[]).filter(id=>on.has(id)); const o={cl:on.has(P.cl)?P.cl:null,su:f(P.su),mr:f(P.mr),mu:f(P.mu)};
  const seen=new Set([o.cl,...o.su,...o.mr,...o.mu]); for(const id of pit)if(on.has(id)&&!seen.has(id))o.mr.push(id); D.pen=o; return D; }
function gpView(){ const tid=G.user; if(G.unemp)return emptyState('맡은 구단이 없습니다.'); const m=G.mgr[tid]; if(!m)return emptyState('감독이 없습니다. 감독을 먼저 선임해 주세요.');
  const D=gpNorm(gpDraft()); const chk={err:gpCheck(D,tid,gpChanged(D,tid)).err,warn:gpCheck(D,tid).warn}; const odds=chk.err.length?[]:gpOdds(D,tid); const g=gpCur(tid); const hand=UI.gpH==='L'?'L':'R', key='ln'+hand;
  const bats=actOf(tid).filter(p=>!p.isP).sort((a,b)=>ovr(b)-ovr(a)), pits=actOf(tid).filter(p=>p.isP&&healthy(p)).sort((a,b)=>spV(b)-spV(a));
  const wOf=(k,id)=>chk.warn.filter(w=>w.k===k&&w.id===id);
  const sel=(act,x,cur,opts,lab,extra)=>`<select class="gp-sel" data-list-action="${act}" data-list-x="${x}" aria-label="${esc(lab)}"${extra||''}${UI.advRun?' disabled':''}>${opts.map(([v,l])=>`<option value="${esc(String(v))}"${String(cur)===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const cur=gplDefault(tid), chg=k=>!gpSame(k,D,cur)?'<span class="gp-chg">변경</span>':g&&g.L[k]!=null?'<span class="gp-agr">합의</span>':'';
  /* two tabs (owner 12-06: "실행은 감독이 하되 플랜은 단장이"): 수비 = field positions + pitching plan, 공격 = batting order + pinch plan (phase 2) */
  const tab=['off','pit'].includes(UI.gpTab)?UI.gpTab:'def';
  const L=D[key], hd=hand==='L'?'좌':'우', selT=UI.gpSel||'';
  const tok=(t,cls,body,lab)=>`<button type="button" class="gp-tok ${cls}${selT===t?' sel':''}${selT&&gpFits(selT,t)?' tgt':''}" data-a="gpTap" data-v="${t}" data-gpd="${t}" data-gpt="${t}" draggable="true" aria-label="${esc(lab)}"${UI.advRun?' disabled':''}>${body}</button>`;
  /* 12-07 owner (FM-style, image first): face card = portrait, position/role chips on top, overall in the corner, condition arrow, name, one small line */
  const chipC=x=>x==='C'?'c':['1B','2B','3B','SS'].includes(x)?'if':['LF','CF','RF'].includes(x)?'of':x==='DH'?'dh':'p';
  const chip=x=>`<em class="gp-chip k-${chipC(x)}">${esc(x)}</em>`;
  const fitV=(p,pos)=>pos==='DH'?null:p.pos===pos?100:Math.round((pexpOf(p)||{})[pos]||0);
  const stars=v=>{ if(v==null)return '<i class="gp-st">지명타자</i>'; const n=Math.max(0,Math.min(5,Math.round(v/20))); return `<i class="gp-st ${v>=80?'good':v>=50?'warn':'bad'}" title="숙련 ${v}">${'★'.repeat(n)}${'☆'.repeat(5-n)}</i>`; };
  const arrow=p=>{ const c=typeof condOf==='function'?condOf(p):0; return c>=2?'<em class="gp-cd up" title="컨디션 좋음">↑</em>':c<=-2?'<em class="gp-cd dn" title="컨디션 나쁨">↓</em>':'<em class="gp-cd" title="컨디션 보통">→</em>'; };
  const fatD=p=>(p.fat||0)>=50?`<em class="gp-fat ${(p.fat||0)>=80?'bad':'warn'}" title="피로 ${Math.round(p.fat)}"></em>`:'';
  const arrowT=p=>{ const c=typeof condOf==='function'?condOf(p):0; return c>=2?'<em class="gp-cd up" title="컨디션 좋음">↑</em>':c<=-2?'<em class="gp-cd dn" title="컨디션 나쁨">↓</em>':''; };
  const card=(p,chips,sub,ring)=>`<span class="gp-fc${ring?' r-'+ring:''}">${avImg(p)}<span class="gp-chips">${chips||''}</span>${fatD(p)}${arrowT(p)}${healthy(p)?'':'<em class="gp-inj" title="부상">부상</em>'}</span><b>${esc(p.name)}</b>`;
  const fitR=(p,pos)=>{ const v=fitV(p,pos); return v==null?'':v>=80?'good':v>=50?'warn':'bad'; };
  const emptyF=l=>`<span class="gp-fc gp-ec"></span><b>${esc(l)}</b>`;
  /* 12-07 v3 (owner): reuse the stadium lineup board (58_lineup_field lfCard/lineupField, the Golden Glove look) — glass cards, team-color strip, face frame; drag/tap attributes ride on x.btn */
  const tcol=typeof cTeamCol==='function'?cTeamCol(tid):'#c33';
  const btnA=(t,lab,fit)=>`data-a="gpTap" data-v="${t}" data-gpd="${t}" data-gpt="${t}" draggable="true" aria-label="${esc(lab)}"${selT===t?' data-gst="sel"':selT&&gpFits(selT,t)?' data-gst="tgt"':''}${fit?` data-fit="${fit}"`:''}${UI.advRun?' disabled':''}`;
  /* 12-07 v4 (owner "그대로 따라해도 이쁘겠구만"): FM24 tactics card — bust cutout (no frame), two-tone role bar (this slot | natural spot), star row, name strip; pink circle = condition */
  const KG=x=>x==='C'?'c':['1B','2B','3B','SS'].includes(x)?'if':['LF','CF','RF'].includes(x)?'of':x==='DH'?'dh':x;
  const starH=v=>{ const n=Math.max(0,Math.min(10,Math.round((v||0)*2))); let h=''; for(let i=0;i<5;i++)h+=n>=2*i+2?'<i class="on">★</i>':n===2*i+1?'<i class="hf">★</i>':'<i>★</i>'; return `<span class="fmc-st" title="${(n/2).toFixed(1)}">${h}</span>`; };
  const abS=p=>{ const d=+dv(ovr(p)); return isFinite(d)?(d-20)/8:2.5; };
  const condI=p=>{ const c=typeof condOf==='function'?condOf(p):0; return c>=2?'<em class="fmc-cd" title="컨디션 좋음">↑</em>':c<=-2?'<em class="fmc-cd dn" title="컨디션 나쁨">↓</em>':''; };
  const barH=b=>`<span class="fmc-bar"><i class="k-${b[1]}">${esc(b[0])}</i><i class="k-${b[3]}">${esc(b[2])}</i></span>`;
  /* 12-07 v5: while the photo sheet is still loading avImg gives the grey silhouette (F6WAIT); show the generated face instead (same path as G.f6off, photos off). data-face-view stays, so faceViewRefresh swaps in the photo when it arrives */
  const faceH=p=>{ const h=avImg(p,true); if(typeof F6WAIT==='undefined'||!h.includes(F6WAIT))return h; let u=''; const o=G.f6off; try{ G.f6off=true; u=faceSVG(p)||''; }catch(e){ u=''; } finally{ G.f6off=o; } return u&&u!==F6WAIT?h.replace(F6WAIT,u).replace('<img ','<img data-face-alt="1" '):'<span class="fmc-sil"></span>'; };
  const gcard=(p,bar,tag,t,lab,fit,sv)=>p?`<button type="button" class="fmc" ${btnA(t,lab,fit)}><span class="fmc-ph">${faceH(p)}${tag!=null&&tag!==''?`<em class="fmc-no">${tag}</em>`:''}${condI(p)}${healthy(p)?'':'<em class="fmc-inj">부상</em>'}${(p.fat||0)>=50?`<em class="fmc-fat ${(p.fat||0)>=80?'bad':'warn'}" title="피로 ${Math.round(p.fat)}"></em>`:''}</span>${barH(bar)}${starH(sv==null?abS(p):sv)}<b class="fmc-nm">${esc(p.name)}</b></button>`
    :`<button type="button" class="fmc emp" ${btnA(t,lab)}><span class="fmc-ph"><span class="fmc-sil"></span></span>${barH(bar)}<span class="fmc-st"></span><b class="fmc-nm">비어 있음</b></button>`;
  const panel=(cls,inner)=>`<div class="fm-turf ${cls}" style="--tc:${tcol}">${inner}</div>`;
  /* striped pitch, baseball markings: stands beyond the fence arc, warning track, foul lines, dirt infield fan, grass diamond, base paths, mound, bases */
  const pitchSVG=()=>{ const hx=150,hy=378,b=74,q=b/Math.SQRT2,R=335,fy=hy-Math.sqrt(R*R-150*150),D=152,dq=D/Math.SQRT2;
    return `<svg class="fmp-svg" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="fmS" width="300" height="44" patternUnits="userSpaceOnUse"><rect width="300" height="22" fill="#3e7a33"/><rect y="22" width="300" height="22" fill="#346c2b"/></pattern><radialGradient id="fmV" cx="50%" cy="60%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".38"/></radialGradient></defs>`
    +`<rect width="300" height="400" fill="url(#fmS)"/>`
    +`<path d="M0,0H300V${fy.toFixed(1)}A${R},${R} 0 0 0 0,${fy.toFixed(1)}Z" fill="#17201b"/><path d="M300,${fy.toFixed(1)}A${R},${R} 0 0 0 0,${fy.toFixed(1)}" fill="none" stroke="#7a5a3c" stroke-width="7"/>`
    +`<path d="M${hx},${hy}L${hx-dq},${hy-dq}A${D},${D} 0 0 1 ${hx+dq},${hy-dq}Z" fill="#9c6e45"/>`
    +`<path d="M${hx},${hy-10}L${hx+q-9},${hy-q}L${hx},${hy-2*q+9}L${hx-q+9},${hy-q}Z" fill="url(#fmS)"/>`
    +`<g stroke="#fff" stroke-opacity=".75" stroke-width="1.2" fill="none"><path d="M${hx},${hy}L${hx-hy},0M${hx},${hy}L${hx+hy},0"/><path d="M${hx},${hy}L${hx+q},${hy-q}L${hx},${hy-2*q}L${hx-q},${hy-q}Z" stroke-opacity=".45"/></g>`
    +`<circle cx="${hx}" cy="${hy-q}" r="9" fill="#a87a50"/><rect x="${hx-4}" y="${hy-q-1}" width="8" height="2" fill="#f2efe6"/><circle cx="${hx}" cy="${hy}" r="14" fill="#9c6e45"/>`
    +[[hx+q,hy-q],[hx,hy-2*q],[hx-q,hy-q]].map(([x,y])=>`<rect x="${x-3}" y="${y-3}" width="6" height="6" fill="#f6f3ea" transform="rotate(45 ${x} ${y})"/>`).join('')
    +`<path d="M${hx-4},${hy-3}h8v4l-4,4l-4,-4Z" fill="#f6f3ea"/><rect width="300" height="400" fill="url(#fmV)"/></svg>`; };
  const FM_SPOT={CF:[50,13],LF:[13,29],RF:[87,29],SS:[37,48.5],'2B':[63,48.5],'3B':[13,62.5],'1B':[87,62.5],C:[50,87.5],DH:[13,87.5],P:[50,72]};
  const laterH=t=>`<div class="gp-later small muted" aria-disabled="true">추후 추가: ${t}</div>`;
  const autoB=`<button type="button" class="btn small gp-auto" data-a="gpAuto" title="감독이 추천하는 배치로 채웁니다"${UI.advRun?' disabled':''}>자동 배치</button>`;
  const fitOf=(p,pos)=>{ if(pos==='DH')return {t:'지명',c:''}; const v=p.pos===pos?100:Math.round((pexpOf(p)||{})[pos]||0); return {t:'숙련 '+v,c:v>=80?'good':v>=50?'warn':'bad'}; };
  const spl=p=>{ const a=p.bt==='양'?'s':(hd==='우'?p.bt==='좌':p.bt==='우')?'a':'d'; return a==='s'?'<span class="gp-sp s" title="양타: 어느 쪽 투수든 유리한 타석">양타</span>':a==='a'?`<span class="gp-sp a" title="${gpBt(p)}: ${hd}투수 상대 유리">${hd}투↑</span>`:`<span class="gp-sp d" title="${gpBt(p)}: ${hd}투수 상대 불리">${hd}투↓</span>`; };
  const inLn=new Set(L.map(x=>x[0])); const bench=bats.filter(q=>!inLn.has(q.id));
  const benchH=`<div class="gp-bench"><div class="small muted">1군 벤치 ${bench.length}명 · 끌어서 넣거나 누른 뒤 놓을 곳을 누릅니다</div><div class="gp-bl">${bench.map(q=>tok('b:'+q.id,'bn fc',card(q,chip(q.pos),`<i>${esc(POSS[q.pos]||q.pos)} · ${gpBt(q)}</i>`),`벤치 ${q.name}`)).join('')||'<span class="small muted">벤치 야수가 없습니다.</span>'}</div></div>`;
  const lnWarn=chk.warn.filter(w=>w.k===key).map(w=>`<li class="${w.bad?'bad':''}">${esc(w.t)}</li>`).join('');
  const handSeg=`<div class="seg gp-hand" role="group" aria-label="상대 선발"><button type="button" data-a="gpH" data-v="R" class="${hand==='R'?'on':''}" aria-pressed="${hand==='R'}">우투 상대 ${chg('lnR')}</button><button type="button" data-a="gpH" data-v="L" class="${hand==='L'?'on':''}" aria-pressed="${hand==='L'}">좌투 상대 ${chg('lnL')}</button></div>`;
  const tip=`<p class="small muted gp-tip">${selT?'놓을 곳을 누르세요(같은 칸을 다시 누르면 취소).':'끌어서 옮기거나, 누른 뒤 놓을 곳을 누릅니다.'}</p>`;
  const copyB=`<div class="row gp-tools"><button type="button" class="btn small" data-a="gpCopy" data-v="${hand}">${hand==='R'?'좌투 상대에도 복사':'우투 상대에도 복사'}</button></div>`;
  /* 수비: field diagram, each position is a drop target (bench player replaces, another position swaps) */
  const fieldH=`<div class="gp-lf fmp" style="--tc:${tcol}"><div class="fmp-box">${pitchSVG()}${L.map(([id,pos],i)=>{ const q=gpP(id); if(!q)return ''; const [x,y]=FM_SPOT[pos]||FM_SPOT.DH; return `<div class="fmp-at" style="left:${x}%;top:${y}%">${gcard(q,[pos,KG(pos),POSS[q.pos]||q.pos,KG(q.pos)],i+1,'f:'+pos,`${i+1}번 ${POSS[pos]} ${q.name}`,fitR(q,pos),pos==='DH'?null:fitV(q,pos)/20)}</div>`; }).join('')}</div></div>`;
  const colField=`<section class="card gp-col gp-fcol" data-wsl="수비 배치"><div class="row between gp-h"><h2 class="sec">수비 배치 ${hiI('얼굴을 다른 자리로 끌면 두 선수의 자리가 바뀌고, 오른쪽 표의 선수(행)를 자리로 끌면 그 자리 선수와 바뀝니다(타순은 그대로). 얼굴 테두리 색은 그 자리 숙련: 초록 주 포지션, 노랑 가능, 빨강 낯섦. 휴대폰은 누른 뒤 놓을 곳을 누릅니다.')}</h2>${chg(key)}${autoB}</div><div class="gp-hrow">${handSeg}${copyB}</div>${fieldH}${lnWarn?`<ul class="gp-warn small">${lnWarn}</ul>`:''}</section>`;
  /* 공격: batting order 1-9 */
  /* 12-07 owner: batting order as one vertical list 1-9 (not a 3x3 grid); FM-style compact rows, drag a row onto another or tap one then the other to swap */
  const lnRows=panel('fm-ol',L.map(([id,pos],i)=>{ const p=gpP(id), w=wOf(key,id)[0]; return p?`<button type="button" class="fmr" ${btnA('s:'+i,`${i+1}번 ${p.name}`,w?(w.bad?'bad':'warn'):'')}><b class="fmr-no">${i+1}</b><span class="fmr-ph">${faceH(p)}</span>${barH([pos,KG(pos),POSS[p.pos]||p.pos,KG(p.pos)])}<span class="fmr-nm">${esc(p.name)} <i>${gpBt(p)}</i></span>${starH(abS(p))}<span class="fmr-bd">${condI(p)}${(p.fat||0)>=50?`<em class="fmc-fat ${(p.fat||0)>=80?'bad':'warn'}" title="피로 ${Math.round(p.fat)}"></em>`:''}${healthy(p)?'':'<em class="fmc-inj">부상</em>'}${w?`<em class="fmr-w ${w.bad?'bad':'warn'}" title="${esc(w.t||'')}">!</em>`:''}</span></button>`:''; }).join(''));
  /* 12-06g2 tactics: three levels per item, the manager's default marked; one 'tac' line for the agreement */
  const TN=gpTacNat(tid), T=D.tac||TN, TIP={st:'도루 시도 빈도(자제 약 절반, 적극 약 1.7배). 8회 이후 5점 차 이상이면 시도하지 않습니다.',bu:'무사 1루·1·2루 희생번트 빈도(자제 약 1/4, 적극 약 1.8배).',ph:'대타: 자제는 7회부터 경기당 2명, 확실히 나을 때만 / 적극은 5회부터 4명까지.',pr:'대주자: 자제는 7회부터 한 번, 아주 느린 주자만 / 적극은 세 번까지, 더 자주.',hook:'선발 교체 기준 투구 수(빠르게 -12구, 길게 +10구). 빠르게는 3실점 이후 일찍, 길게는 실점으로 일찍 바꾸지 않습니다.',ibb:'1루가 비고 득점권 주자가 있을 때 강타자를 거르고 다음 타자와 승부. 상황별은 후반 접전·2아웃, 적극은 5회부터 더 넓게.',al:'정석: 병살 수비만. 상황별: 7회 이후 동점·1점 리드에 3루 주자면 내야 전진, 후반 리드 시 라인·외야 장타 방지, 9회 동점 2루 주자면 외야 전진. 적극: 5회부터 전진 수비, 더 넓게.',cl:'세이브 상황만 / 감독 성향(홈 동점 9회에 가끔) / 동점 9회 이후 늘 마무리.'};
  const tacH=(keys,title)=>`<div class="gp-tac"><div class="row between gp-h"><h2 class="sec">${title} ${hiI('경기에서 감독이 이 기준으로 작전을 냅니다. 바꾸면 작전 성향 한 항목으로 감독과 합의합니다. 점(•)은 감독 기본값입니다.')}</h2>${chg('tac')}</div>${keys.map(k=>`<div class="gp-r gp-tr"><span class="gp-lab">${esc(GP_TAC[k][0])} ${hiI(TIP[k]||'')}</span><div class="seg gp-tseg" role="group" aria-label="${esc(GP_TAC[k][0])}">${GP_TAC[k][1].map((l,i)=>`<button type="button" data-a="gpTac" data-v="${k}:${i}" class="${T[k]===i?'on':''}" aria-pressed="${T[k]===i}"${UI.advRun?' disabled':''}>${esc(l)}${TN[k]===i?'<i class="gp-dot" title="감독 기본값" aria-hidden="true">•</i>':''}</button>`).join('')}</div></div>`).join('')}</div>`;
  const PH=D.php||{R:null,L:null}, phW=chk.warn.filter(w=>w.k==='php');
  const phH=`<div class="row between gp-h"><h2 class="sec">대타 1순위 ${hiI('대타를 낼 때 감독이 먼저 고르는 선수입니다. 표의 벤치 선수를 칸으로 끌거나, 누른 뒤 칸을 누릅니다. 칸의 얼굴을 표로 끌거나 ×를 누르면 비웁니다.')}</h2>${chg('php')}</div>${panel('g2',['R','L'].map(h=>{ const p=PH[h]!=null?gpP(PH[h]):null, l=h==='R'?'우투 상대':'좌투 상대'; return `<div class="gp-pw">${gcard(p,['대타','dh',h==='R'?'우투전':'좌투전','dh'],null,'ph:'+h,`${l} 대타 1순위 ${p?p.name:''}`)}${p?`<button type="button" class="gp-x" data-a="gpPhClr" data-v="${h}" aria-label="${l} 대타 1순위 비우기"${UI.advRun?' disabled':''}>×</button>`:''}</div>`; }).join(''))}${phW.length?`<ul class="gp-warn small">${phW.map(w=>`<li>${esc(w.t)}</li>`).join('')}</ul>`:''}`;
  const colOrder=`<section class="card gp-col" data-wsl="타순"><div class="row between gp-h"><h2 class="sec">타순 ${hiI('상대 선발이 우투수면 우투 상대, 좌투수면 좌투 상대 타순으로 나갑니다. 얼굴끼리 끌면 순서가 바뀌고, 표의 벤치 선수를 끌어 넣으면 그 타순 선수와 바뀝니다(자리는 그대로). 다친 선수·쉬는 날·2군에 내려간 선수 자리는 감독이 채웁니다.')}</h2>${chg(key)}${autoB}</div>${handSeg}${lnRows}${lnWarn?`<ul class="gp-warn small">${lnWarn}</ul>`:''}${phH}${copyB}</section>`;
  /* 투수 tab: rotation sockets, bullpen role sockets, labeled under each face; everyone else is in the table */
  const P=D.pen, pcOpts=[[0,'감독에게 맡김'],...GP_PC.map(v=>[v,v+'구'])];
  const rotRow=D.rot.map((id,i)=>gcard(gpP(id),['SP','sp',`${i+1}선발`,'sp'],null,'r:'+i,`${i+1}선발`)).join('');
  const SOCK=[['su',0,'승리조 A','승리A'],['su',1,'승리조 B','승리B'],['su',2,'승리조 C','승리C'],['mu',0,'추격조 A','추격A'],['mu',1,'추격조 B','추격B'],['cl',0,'마무리','마무리']];
  const penRow=SOCK.map(([r,k,l,tg])=>{ const id=r==='cl'?P.cl:P[r][k], p=id!=null?gpP(id):null; return gcard(p,[r.toUpperCase(),r,tg,r],null,p?'pen:'+id:r==='cl'?'role:cl':'sk:'+r+'.'+k,l); }).join('');
  const colStaff=`<section class="card gp-col gp-scol" data-wsl="투수진"><div class="row between gp-h"><h2 class="sec">투수진 ${hiI('카드를 다른 카드나 빈 칸으로 끌면 서로 자리가 바뀝니다. 표의 투수(행)를 칸으로 끌어도 됩니다. 불펜 투수를 선발 칸에 놓으면 선발로 들어가고 원래 선발은 중간계투로 갑니다. 승리조 A는 7회, B는 8회, 마무리는 9회 1~3점 리드에 나갑니다. 추격조는 지거나 크게 벌어진 경기에 나갑니다. 지쳤거나 연투 제한에 걸린 투수는 감독이 대신합니다.')}</h2>${chg('rot')||chg('pen')}${autoB}</div>
    ${panel('gpit',`<div class="fm-g5">${rotRow}</div><div class="fm-g3">${penRow}</div><div class="fm-cap">승리조 A 7회 → B 8회 → 마무리 9회 · 추격조는 뒤지거나 크게 벌어진 경기</div>`)}</section>`;
  /* agreement (both tabs) */
  const rel=gpRel(m), ego=gpEgo(m);
  const oddsH=odds.length?odds.map(o=>`<li><span class="gp-ol">${esc(o.l)}</span><b class="${o.back?'good':o.fix&&o.fix.length?'warn':o.p>=GP_DIS?'good':'bad'}">${o.back?'감독 방식':o.fix&&o.fix.length?'조정해서 따름':o.p>=GP_DIS?'동의':'반대 의견 · 관계 -1'}</b>${o.fix&&o.fix.length?`<span class="small muted gp-why">${esc(o.fix.join(', '))}: 그날은 감독이 대신</span>`:''}${o.why.length?`<span class="small muted gp-why">${esc(o.why.slice(0,3).join(' · '))}</span>`:''}</li>`).join(''):'';
  const res=UI.gpRes; const resH=res?`<div class="gp-res ${res.res}"><b>${esc(m.name)} 감독 ${res.res==='agree'?'동의':res.res==='note'?'의견을 남기고 따름':res.res==='modify'?'조정해서 따름':res.res==='none'?'':'확인 필요'}</b>${res.err&&res.err.length?`<ul class="small">${res.err.map(e=>`<li>${esc(e)}</li>`).join('')}</ul>`:''}${res.lines&&res.lines.length?`<ul class="small">${res.lines.map(x=>`<li class="${x.dis?'no':'ok'}">${x.dis?'!':'✓'} ${esc(x.l)}: ${esc(x.msg)}</li>`).join('')}</ul>`:''}${res.msg?`<p class="small">${esc(res.msg)}</p>`:''}</div>`:'';
  const rev=g&&g.rev?`<div class="gp-rev small"><b>감독 수정 요청</b> ${esc(g.rev.why.join(' / '))} · ${Math.max(0,GP_REV_DAYS-(G.day-g.rev.d))}일 안에 다시 맞추지 않으면 관계가 나빠집니다(계획은 그대로).</div>`:'';
  const recent=gpRecent(30);
  const colPlan=`<div class="gs-box gs-plan"><div class="gs-h">감독과 합의 ${hiI('규칙에 맞는 계획은 감독이 그대로 따릅니다. 관계·고집·근거(능력·최근 성적·수비 숙련)에 따라 감독이 반대 의견을 말하면 관계가 조금 나빠집니다. 다쳤거나 지친 선수는 그날 감독이 다른 선수로 바꿉니다. 자주 바꾸거나 계획이 실패하면 관계가 나빠지고, 간섭이 잦으면 프런트 개입 기사가 날 수 있습니다.')}</div>
    <div class="gp-mgr small"><b>${esc(m.name)} 감독</b> · 관계 ${Math.round(rel)} · ${ego>=65?'고집 셈':ego<=35?'유연함':'보통 성향'}${m.interim?' · 대행':''}${recent?` · 최근 30일 수정 ${recent}회`:''}</div>${rev}
    ${chk.err.length?`<ul class="gp-warn small">${chk.err.map(e=>`<li class="bad">${esc(e)}</li>`).join('')}</ul>`:odds.length?`<ul class="gp-odds">${oddsH}</ul>`:`<p class="small muted">${g?'합의한 계획대로 운영 중입니다. 바꿀 항목을 고치면 감독 의견이 여기에 나옵니다.':'지금은 감독 본래 계획입니다. 바꿀 항목을 고치면 감독 의견이 여기에 나옵니다.'}</p>`}
    <div class="row gp-go"><button type="button" class="btn small primary" data-a="gpSend"${!odds.length||chk.err.length||UI.advRun?' disabled':''}>감독과 합의하기</button><button type="button" class="btn small" data-a="gpReset"${odds.length?'':' disabled'}>되돌리기</button>${g?'<button type="button" class="btn small" data-a="gpClearAll">모두 감독에게</button>':''}</div>${resH}</div>`;
  const tabB=(v,l,c)=>`<button type="button" role="tab" data-a="gpTab" data-v="${v}" class="${tab===v?'on':''}" aria-selected="${tab===v}">${l} ${c||''}</button>`;
  const tabs=`<div class="seg gp-tabs" role="tablist" aria-label="경기 운영 계획">${tabB('def','수비',chg('lnR')||chg('lnL'))}${tabB('off','공격',chg('php')||chg('tac'))}${tabB('pit','투수',chg('rot')||chg('pen')||chg('pc')||chg('late'))}</div>`;
  /* left column (FM: tactic summary boxes): 작전 성향 for this tab, 투수 운용, 감독과 합의 */
  const tacS=k=>`<div class="gs-r" title="${esc(TIP[k]||'')}"><span>${esc(GP_TAC[k][0])}</span>${sel('gpTacS',k,T[k],GP_TAC[k][1].map((l,i)=>[i,l+(TN[k]===i?' •':'')]),GP_TAC[k][0])}</div>`;
  const boxTac=`<div class="gs-box"><div class="gs-h">${tab==='off'?'공격':'수비'} 작전 ${chg('tac')}</div>${(tab==='off'?GP_TAC_OFF.filter(k=>k!=='pr'):GP_TAC_DEF.filter(k=>k!=='al')).map(tacS).join('')}<p class="gs-n">• 감독 기본값</p></div>`;
  const boxPit=tab==='pit'?`<div class="gs-box"><div class="gs-h">투수 운용 ${chg('pc')||chg('late')}</div><div class="gs-r"><span>투구 수 한도</span>${sel('gpPc','pc',D.pc||0,pcOpts,'선발 투구 수 한도')}</div><button type="button" class="gp-late${D.late?' on':''}" data-a="gpLate" aria-pressed="${!!D.late}"${UI.advRun?' disabled':''}><span class="gp-box" aria-hidden="true">${D.late?'✓':''}</span><span>7회+ 1~3점 리드: ${D.late?'승리조 A → B → 마무리':'감독에게 맡김'}</span></button></div>`:'';
  const colSide=`<section class="card gp-col gp-side" data-wsl="작전·합의">${tabs}${colPlan}${boxTac}${boxPit}${laterH(tab==='off'?'대주자 · 주루 플레이':tab==='def'?'선수별 수비 지시(시프트 · 전진/후진 수비)':'롱릴리프 · 좌타 상대 원포인트')}</section>`;
  /* squad table (FM player list): starters in slot order with a role-colored block, bench S1.., then the rest; rows drag onto the pitch/slots */
  const isP=tab==='pit', allT=UI.gpAll==='all', act=new Set(actOf(tid).map(p=>p.id)), slot=new Map();
  if(!isP){ L.forEach(([id,pos],i)=>slot.set(id,tab==='def'?{s:pos,g:chipC(pos),o:ORDER.indexOf(pos),t:'f:'+pos}:{s:(i+1)+'번',g:chipC(pos),o:i,t:'s:'+i})); let n=0; for(const q of bats)if(!slot.has(q.id))slot.set(q.id,{s:'S'+(++n),g:'bn',o:100+n,t:'b:'+q.id}); }
  else { D.rot.forEach((id,i)=>slot.set(id,{s:(i+1)+'선발',g:'sp',o:i,t:'r:'+i})); const put=(id,l,g2,o)=>{ if(id!=null&&!slot.has(id))slot.set(id,{s:l,g:g2,o,t:'pen:'+id}); };
    P.su.forEach((id,i)=>put(id,'승리'+('ABC'[i]||''),'su',10+i)); P.mu.forEach((id,i)=>put(id,'추격'+('AB'[i]||''),'mu',20+i)); put(P.cl,'마무리','cl',30); P.mr.forEach((id,i)=>put(id,'중계','mr',40+i)); }
  const pool=(allT?playersOf(tid):actOf(tid)).filter(p=>!!p.isP===isP);
  const stOf=p=>{ const h=typeof seasonTotal==='function'?seasonTotal(p,G.year,'1군'):null; if(isP)return {era:h&&h.outs?pRate(h).era:null,ip:h?h.outs||0:null,rest:p.lastApp==null?null:Math.max(0,G.day-p.lastApp)}; return {avg:h&&h.ab?h.h/h.ab:null,ops:h&&h.pa?bRate(h).ops:null}; };
  const posL=p=>{ const px=pexpOf(p)||{}; return [p.pos,...Object.keys(px).filter(k=>k!==p.pos&&k!=='DH'&&px[k]>=80).sort((a,b)=>px[b]-px[a]).slice(0,2)].filter(Boolean).join(' '); };
  const rowsD=pool.map(p=>{ const sl=act.has(p.id)?slot.get(p.id):null, st=stOf(p); return {p,sl,st,o:sl?sl.o:999,ovr:ovr(p),cond:typeof condOf==='function'?condOf(p):0,fat:p.fat||0}; });
  const SK=UI.gpSort&&UI.gpSort.k||'slot', SD=UI.gpSort&&UI.gpSort.d||1;
  const kv={slot:r=>r.o*1000-r.ovr,name:r=>r.p.name,ovr:r=>-r.ovr,cond:r=>-r.cond,fat:r=>r.fat,avg:r=>-(r.st.avg??-1),ops:r=>-(r.st.ops??-1),era:r=>r.st.era??99,ip:r=>-(r.st.ip??-1),rest:r=>-(r.st.rest??-1)};
  rowsD.sort((a,b)=>{ const f=kv[SK]||kv.slot, x=f(a), y=f(b); return (typeof x==='string'?x.localeCompare(y,'ko'):x-y)*SD||kv.slot(a)-kv.slot(b); });
  const COLS=isP?[['slot','역할'],['name','이름'],['th','좌우',1],['ovr','종합'],['cond','컨디션'],['fat','피로',1],['era','ERA',1],['ip','이닝',1],['rest','휴식',1]]:[['slot','자리'],['name','이름'],['pos','포지션'],['bt','타석',1],['ovr','종합'],['cond','컨디션'],['fat','피로',1],['avg','타율',1],['ops','OPS',1]];
  const thH=COLS.map(([k,l,x])=>`<th class="gt-${k}${x?' gt-x':''}">${['th','bt','pos'].includes(k)?esc(l):`<button type="button" data-a="gpSort" data-v="${k}">${esc(l)}${SK===k?(SD>0?'▾':'▴'):''}</button>`}</th>`).join('');
  const cell=(k,r)=>{ const p=r.p, st=r.st; switch(k){
    case 'slot': return `<span class="gt-b g-${r.sl?r.sl.g:'no'}">${r.sl?esc(r.sl.s):act.has(p.id)?'-':'2군'}</span>`;
    case 'name': return `${esc(p.name)}${healthy(p)?'':' <em class="gt-inj">부상</em>'}`;
    case 'pos': return esc(posL(p)); case 'bt': return esc(p.bt||''); case 'th': return p.th==='좌'?'좌':'우';
    case 'ovr': return String(Math.round(r.ovr));
    case 'cond': return `<span class="gt-c ${r.cond>=2?'up':r.cond<=-2?'dn':''}">${r.cond>=2?'↑':r.cond<=-2?'↓':'→'} ${r.cond>0?'+':''}${r.cond}</span>`;
    case 'fat': return `<span class="${r.fat>=80?'bad':r.fat>=50?'warn':''}">${Math.round(r.fat)}</span>`;
    case 'avg': return st.avg==null?'-':fmt3(st.avg); case 'ops': return st.ops==null?'-':fmt3(st.ops);
    case 'era': return st.era==null?'-':st.era.toFixed(2); case 'ip': return st.ip==null?'-':ipStr(st.ip); case 'rest': return st.rest==null?'-':st.rest+'일'; } return ''; };
  const grpOf=r=>isP?(r.o<10?'선발 로테이션':r.o<40?'불펜 역할':r.o<999?'중간계투':'2군'):(r.o<100?(tab==='def'?'선발 수비':'선발 타순'):r.o<999?'벤치':'2군'); let lastG=null;
  const trH=rowsD.map(r=>{ const t=r.sl&&r.sl.t, gg=SK==='slot'?grpOf(r):null, gh=gg&&gg!==lastG?`<tr class="grp"><td colspan="${COLS.length}">${gg}</td></tr>`:''; lastG=gg; return gh+`<tr class="gt-r${t?'':' off'}${!act.has(r.p.id)?' farm':''}${t&&selT===t?' sel':''}${t&&selT&&gpFits(selT,t)?' tgt':''}"${t?` data-a="gpTap" data-v="${t}" data-gpd="${t}" data-gpt="${t}" draggable="true" tabindex="0" aria-label="${esc((r.sl.s||'')+' '+r.p.name)}"`:''}>${COLS.map(([k,,x])=>`<td class="gt-${k}${x?' gt-x':''}">${cell(k,r)}</td>`).join('')}</tr>`; }).join('');
  const colTable=`<section class="card gp-col gp-tcol" data-wsl="선수단"><div class="row between gp-h"><h2 class="sec">${isP?'투수':'야수'} ${pool.length}명 ${hiI('행을 끌어 왼쪽 자리·칸에 놓거나, 행을 누른 뒤 놓을 곳을 누릅니다. 왼쪽 얼굴을 행으로 끌면 서로 바뀝니다. 머리글을 누르면 정렬됩니다. 2군 선수는 보기만 합니다(엔트리 관리에서 올립니다).')}</h2><div class="seg gp-allT" role="group" aria-label="보기 범위"><button type="button" data-a="gpAll" data-v="1" class="${allT?'':'on'}" aria-pressed="${!allT}">1군</button><button type="button" data-a="gpAll" data-v="all" class="${allT?'on':''}" aria-pressed="${allT}">전체</button></div></div><div class="tw gt-wrap"><table class="sqt rt gt"><thead><tr>${thH}</tr></thead><tbody>${trH}</tbody></table></div></section>`;
  return `<div class="gp-wrap gp-v2 ws-own"><div class="gp gp-${tab}">${colSide}${tab==='def'?colField:tab==='off'?colOrder:colStaff}${colTable}</div></div>`; }
/* which drop is legal: players onto slots/bench, positions onto positions, relievers onto the late board (and back) */
function gpFits(a,b){ const k=x=>String(x).split(':')[0]; const A0=k(a), B0=k(b); if(a===b)return false; if((A0==='b'||A0==='s')&&B0==='s')return true; if(A0==='s'&&B0==='b')return true; if((A0==='b'||A0==='f')&&B0==='f')return true; if(A0==='f'&&B0==='b')return true;
  if(A0==='p'&&B0==='p')return true; if(A0==='b'&&B0==='ph'||A0==='ph'&&(B0==='ph'||B0==='b'))return true; if(A0==='r'&&(B0==='r'||B0==='pen')||A0==='pen'&&(B0==='r'||B0==='pen'||B0==='role'||B0==='sk'))return true; if(A0==='pen'&&B0==='late'||A0==='late'&&B0==='pen'||A0==='late'&&B0==='late')return true; return false; }
function gpAct(a,b){ if(!gpFits(a,b))return; const D=gpNorm(gpDraft()), key='ln'+(UI.gpH==='L'?'L':'R'), L=D[key]; const [ka,va]=String(a).split(':'), [kb,vb]=String(b).split(':');
  if((ka==='s'||ka==='f')&&kb==='b')return gpAct(b,a);
  if(ka==='ph'||kb==='ph'){ const Q=D.php=Object.assign({R:null,L:null},D.php); if(ka==='b')Q[vb]=+va; else if(kb==='b')Q[va]=null; else { const t=Q[va]; Q[va]=Q[vb]; Q[vb]=t; } UI.gpRes=null; render(); return; }
  if(ka==='r'||kb==='r'||kb==='role'||kb==='sk'||ka==='pen'&&kb==='pen'){ gpPitAct(D,ka,va,kb,vb); UI.gpRes=null; render(); return; }
  if(kb==='f'){ const j=L.findIndex(x=>x[1]===vb); if(j<0)return; if(ka==='f'){ const i=L.findIndex(x=>x[1]===va); if(i<0)return; L[i]=[L[i][0],vb]; L[j]=[L[j][0],va]; } else { const id=+va; if(!L.some(x=>x[0]===id))L[j]=[id,vb]; } UI.gpRes=null; render(); return; }
  if(kb==='s'){ const n=+vb; if(!L[n])return; if(ka==='s'){ const j=+va, t=L[n]; L[n]=L[j]; L[j]=t; } else { const id=+va; if(!L.some(x=>x[0]===id))L[n]=[id,L[n][1]]; } }
  else if(ka==='p'&&kb==='p'){ const i=+va, j=+vb; if(!L[i]||!L[j])return; const t=L[i][1]; L[i]=[L[i][0],L[j][1]]; L[j]=[L[j][0],t]; }
  else { const P=D.pen, at=k=>k==='cl'?P.cl:P.su[k==='a'?0:1]; let slot, id; if(ka==='late'&&kb==='late'){ slot=vb; id=at(va); } else if(ka==='late'){ slot=va; id=+vb; } else { slot=vb; id=+va; } if(id==null)return; gpLateSet(P,slot,id); D.late=1; }
  UI.gpRes=null; render(); }
/* 12-07 cards: rotation slot r:i, reliever pen:id, role zone role:cl|su|mr|mu */
function gpPenAt(P,id){ return id===P.cl?['cl',0]:P.su.includes(id)?['su',P.su.indexOf(id)]:P.mr.includes(id)?['mr',P.mr.indexOf(id)]:P.mu.includes(id)?['mu',P.mu.indexOf(id)]:null; }
function gpPenOut(P,id){ P.su=P.su.filter(x=>x!==id); P.mr=P.mr.filter(x=>x!==id); P.mu=P.mu.filter(x=>x!==id); if(P.cl===id)P.cl=P.su.length?P.su.shift():null; }
function gpPitAct(D,ka,va,kb,vb){ const P=D.pen;
  if(ka==='r'&&kb==='r'){ const i=+va, j=+vb, t=D.rot[i]; D.rot[i]=D.rot[j]; D.rot[j]=t; return; }
  if(ka==='r'||kb==='r'){ const i=+(ka==='r'?va:vb), id=+(ka==='pen'?va:vb), old=D.rot[i], w=gpPenAt(P,id); if(id==null||old==null)return;
    if(w&&(w[0]==='mr'||w[0]==='mu'))P[w[0]][w[1]]=old; else { gpPenOut(P,id); P.mr.unshift(old); } D.rot[i]=id; gpNorm(D); const Q=D.pen; if(Q.cl==null&&Q.su.length)Q.cl=Q.su.shift(); return; }
  if(kb==='sk'){ const id=+va, [r,k0]=String(vb).split('.'), k=+k0, Lr=P[r], w=gpPenAt(P,id); if(!Lr||!w)return; const old=Lr[k]; /* role r, place k (승리조 A/B/C, 추격조 A/B) */
    if(w[0]===r){ if(old!=null){ Lr[w[1]]=old; Lr[k]=id; } else { Lr.splice(w[1],1); Lr.push(id); } }
    else if(old!=null){ if(w[0]==='cl')P.cl=old; else P[w[0]][w[1]]=old; Lr[k]=id; }
    else { gpPenOut(P,id); if(r==='su'&&P.su.length>=GP_SU_MAX)P.mr.unshift(P.su.pop()); P[r].push(id); } }
  else if(kb==='role'){ const id=+va, r=vb; if(!['cl','su','mr','mu'].includes(r)||gpPenAt(P,id)==null)return; if(r==='cl'){ if(P.cl===id)return; const old=P.cl; gpPenOut(P,id); if(old!=null)P.su.unshift(old); P.cl=id; } else { gpPenOut(P,id); if(r==='su'&&P.su.length>=GP_SU_MAX)P.mr.unshift(P.su.pop()); P[r].push(id); } } /* a full setup group: the new arm takes the last place, that arm goes to middle relief */
  else { const a=+va, b=+vb, wa=gpPenAt(P,a), wb=gpPenAt(P,b); if(!wa||!wb)return; const set=(w,v)=>{ if(w[0]==='cl')P.cl=v; else P[w[0]][w[1]]=v; }; set(wa,b); set(wb,a); }
  if(P.su.length>GP_SU_MAX)P.mr.unshift(...P.su.splice(GP_SU_MAX)); }
/* put reliever id on the late board slot (a = setup A, b = setup B, cl = closer); whoever held it takes id's old place */
function gpLateSet(P,slot,id){ const where=x=>x===P.cl?['cl']:P.su.includes(x)?['su',P.su.indexOf(x)]:P.mr.includes(x)?['mr']:P.mu.includes(x)?['mu']:null; const from=where(id);
  if(slot==='cl'){ const old=P.cl; if(old===id)return; if(from&&from[0]==='su'){ P.su[from[1]]=old; } else { if(from)P[from[0]]=P[from[0]].filter(x=>x!==id); if(old!=null)P.su.unshift(old); } P.cl=id; }
  else { const k=slot==='a'?0:1; const old=P.su[k]; if(old===id)return; if(from&&from[0]==='cl'){ P.cl=old!=null?old:null; if(old==null)P.su.splice(k,0,id); else P.su[k]=id; }
    else if(from&&from[0]==='su'){ P.su[from[1]]=old; P.su[k]=id; if(old==null)P.su=P.su.filter(x=>x!=null); }
    else { if(from)P[from[0]]=P[from[0]].filter(x=>x!==id); if(old!=null){ P.su[k]=id; P.mr.unshift(old); } else P.su.splice(Math.min(k,P.su.length),0,id); } }
  P.su=P.su.filter(x=>x!=null); if(P.cl==null&&P.su.length)P.cl=P.su.shift(); if(P.su.length>GP_SU_MAX)P.mr.unshift(...P.su.splice(GP_SU_MAX)); }
/* HTML5 drag and drop (PC). Touch devices use the tap path (gpTap). Registered once. */
if(typeof document!=='undefined'&&!globalThis._gpDnd){ globalThis._gpDnd=1;
  const tgt=e=>e.target&&e.target.closest?e.target.closest('[data-gpt]'):null;
  document.addEventListener('dragstart',e=>{ const el=e.target&&e.target.closest?e.target.closest('[data-gpd]'):null; if(!el)return; UI._gpDrag=el.dataset.gpd; try{ e.dataTransfer.setData('text/plain',el.dataset.gpd); e.dataTransfer.effectAllowed='move'; }catch(_){} el.classList.add('drag'); });
  document.addEventListener('dragover',e=>{ const t=tgt(e); if(t&&UI._gpDrag&&gpFits(UI._gpDrag,t.dataset.gpt)){ e.preventDefault(); t.classList.add('over'); } });
  document.addEventListener('dragleave',e=>{ const t=tgt(e); if(t)t.classList.remove('over'); });
  document.addEventListener('drop',e=>{ const t=tgt(e); const s=UI._gpDrag; if(!t||!s)return; e.preventDefault(); UI._gpDrag=null; UI.gpSel=null; gpAct(s,t.dataset.gpt); });
  document.addEventListener('dragend',()=>{ UI._gpDrag=null; document.querySelectorAll('.gp-tok.drag,[data-gpt].over').forEach(x=>x.classList.remove('drag','over')); }); }
function gpLnSet(h,i,f){ const D=gpDraft(), k='ln'+(h==='L'?'L':'R'); const L=D[k]; if(!L||!L[i])return; f(L); UI.gpRes=null; render(); }
Object.assign(A,{
  gpH(v){ UI.gpH=v==='L'?'L':'R'; UI.gpSel=null; render(); },
  gpTab(v){ UI.gpTab=['off','pit'].includes(v)?v:'def'; UI.gpSel=null; render(); },
  gpTap(v){ if(UI.advRun)return; const s=UI.gpSel; if(!s&&(/^(role|sk):/.test(v)||(/^ph:/.test(v)&&!(gpDraft().php||{})[v.slice(3)])))return; if(!s||s===v){ UI.gpSel=s===v?null:v; render(); return; } if(gpFits(s,v)){ UI.gpSel=null; gpAct(s,v); return; } UI.gpSel=v; render(); },
  gpAuto(){ if(UI.advRun)return; const tid=G.user, D=gpDraft(), N=gpNat(tid), t=UI.gpTab; if(t==='pit'){ D.rot=N.rot.slice(); D.pen=JSON.parse(JSON.stringify(N.pen)); } else { D.lnR=N.lnR.map(x=>[...x]); D.lnL=N.lnL.map(x=>[...x]); if(t==='off')D.php={R:null,L:null}; } UI.gpSel=null; UI.gpRes=null; render(); },
  gpTacS(v,el){ const k=el&&el.dataset.listX; if(k&&GP_TAC[k])A.gpTac(k+':'+v); },
  gpAll(v){ UI.gpAll=v==='all'?'all':'1'; render(); },
  gpSort(v){ const o=UI.gpSort||{k:'slot',d:1}; UI.gpSort=o.k===v?{k:v,d:-o.d}:{k:v,d:1}; render(); },
  gpPhClr(v){ const D=gpDraft(); if(v==='R'||v==='L'){ D.php=Object.assign({R:null,L:null},D.php); D.php[v]=null; } UI.gpRes=null; render(); },
  gpCopy(v){ const D=gpDraft(); const a=v==='L'?'lnL':'lnR', b=v==='L'?'lnR':'lnL'; D[b]=D[a].map(x=>[...x]); UI.gpRes=null; render(); },
  gpRot(v,el){ const D=gpDraft(), n=+(el&&el.dataset.listX), id=+v; const j=D.rot.indexOf(id); if(j>=0&&j!==n){ const t=D.rot[n]; D.rot[n]=D.rot[j]; D.rot[j]=t; } else if(j<0)D.rot[n]=id; gpNorm(D); UI.gpRes=null; render(); },
  gpRole(v,el){ const D=gpNorm(gpDraft()), id=+(el&&el.dataset.listX); const P=D.pen; P.su=P.su.filter(x=>x!==id); P.mr=P.mr.filter(x=>x!==id); P.mu=P.mu.filter(x=>x!==id);
    if(v==='cl'){ if(P.cl!=null&&P.cl!==id)P.su.unshift(P.cl); P.cl=id; } else { if(P.cl===id)P.cl=null; (P[v]||P.mr).push(id); } if(P.su.length>GP_SU_MAX)P.mr.unshift(...P.su.splice(GP_SU_MAX)); UI.gpRes=null; render(); },
  gpSuUp(v){ const D=gpDraft(), id=+v, S=D.pen.su, i=S.indexOf(id); if(i>0){ S[i]=S[i-1]; S[i-1]=id; } UI.gpRes=null; render(); },
  gpPc(v){ gpDraft().pc=+v||0; UI.gpRes=null; render(); },
  gpLate(){ const D=gpDraft(); D.late=D.late?0:1; UI.gpRes=null; render(); },
  gpTac(v){ const [k,l]=String(v).split(':'); if(!GP_TAC[k])return; const D=gpDraft(); D.tac=Object.assign(tacFix(D.tac||gpTacNat(G.user)),{[k]:clamp(+l|0,0,2)}); UI.gpRes=null; render(); },
  gpReset(){ UI.gpD=null; UI.gpRes=null; UI.gpSel=null; render(); },
  gpSend(){ if(UI.advRun){ toast('진행을 먼저 멈춰 주세요.'); return; } const D=gpNorm(gpDraft()); const r=gpSubmit(D,G.user); UI.gpRes=r; if(r.res!=='err'&&r.res!=='none'){ UI.gpD=null; const m=G.mgr[G.user]; note('감독',`경기 운영 계획: ${m?m.name+' 감독 ':''}${r.res==='agree'?'동의':r.res==='partial'?'일부 동의':'거절'} (${r.lines.filter(x=>x.ok).length}/${r.lines.length}항목)`); try{ roleSync(G.user); }catch(e){} save(); } render(); },
  gpClearAll(){ if(UI.advRun)return; const msg=gpClear(); UI.gpD=null; UI.gpRes={res:'none',err:[],lines:[],msg}; try{ roleSync(G.user); }catch(e){} save(); render(); }
});
