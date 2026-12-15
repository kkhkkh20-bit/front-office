/* The choice is a normal content page under the existing navigation. No result is computed yet.
   12-11 owner (UI reference mockup 6): the choice sheet became a pre-game briefing. Both clubs' rank, record, streak and last five, head-to-head, the probable starters
   (same preview the game plan uses), each side's planned lineup against that starter's hand (gplDefault, AI clubs included) and bullpen ERA. Read-only: nothing is simulated or stored. */
function meBrief(x){const me=G.user,H=x.home?me:x.op,Aw=x.home?x.op:me,y=G.year,on=!!(G.sea&&G.sea.y===y);
  const tot=p=>{try{return seasonTotal(p,y,'1군')||{};}catch(e){return {};}},f3=v=>v.toFixed(3).replace(/^0/,''),ipS=o=>`${Math.floor(o/3)}${o%3?'.'+o%3:''}`,eraS=t=>t.outs?(t.er*27/t.outs).toFixed(2):'-';
  const projected=gpPrepStarters(x,me), sp={[me]:projected.ours,[x.op]:projected.theirs};
  const games=t=>on?tlOf(t):[],rec=t=>wlOf(games(t));
  const l5=t=>games(t).slice(-5).map(r=>r[0]>0?'<i class="w">승</i>':r[0]<0?'<i class="l">패</i>':'<i class="d">무</i>').join('')||'<span class="muted">-</span>';
  const hd=t=>{const r=rec(t),n=r.w+r.l+r.t;return `<div class="me-tm${t===me?' me':''}">${castBadge(t,48)}<div><b>${esc(tshort(t))}</b><span>${n?`${rankOf(t)}위 · ${r.w}승 ${r.t?r.t+'무 ':''}${r.l}패${streakOf(t)?' · '+streakOf(t):''}`:'시즌 첫 경기'}</span><span class="me-l5" aria-label="최근 5경기">최근 ${l5(t)}</span></div></div>`;};
  const h2=on?h2hOf(me,x.op):{w:0,l:0,t:0},d=dobj(x.d);
  const chips=p=>{const rp=scoutReport(p);return [['stf','구위'],['ctl','제구'],['sta','체력']].map(([k,l])=>{const v=rTool(rp,k,p);return v==null?'':`<span>${l} ${rchipG(v,rp.exact)}</span>`;}).join('');};
  const spH=t=>{const p=sp[t];if(!p)return `<div class="me-sp"><div><small>${esc(tshort(t))} 선발</small><b>미정</b></div></div>`;const s=tot(p);return `<div class="me-sp${t===me?' me':''}">${avImg(p)}<div><small>${esc(tshort(t))} 선발 · ${p.th==='좌'?'좌투':'우투'}</small><b>${esc(p.name)}</b><span>${s.outs?`${s.w||0}승 ${s.l||0}패 · 평균자책점 ${eraS(s)} · ${ipS(s.outs)}이닝`:'올해 1군 기록 없음'}</span><span class="me-rt">${chips(p)}</span></div></div>`;};
  const lu=t=>{const o=t===H?Aw:H,hand=sp[o]&&sp[o].th==='좌'?'L':'R';let L=[];try{const D=gplDefault(t);L=(hand==='L'?D.lnL:D.lnR)||[];}catch(e){L=[];}
    const rows=L.map(([id,pos],i)=>{const p=G.players[id];if(!p)return '';const s=tot(p);return `<tr><td class="no">${i+1}</td><td class="nm">${avImg(p)}<span>${esc(p.name)}<small>${p.bt==='양'?'양타':p.bt==='좌'?'좌타':'우타'}</small></span></td><td class="ps">${esc(POSS[pos]||pos)}</td><td>${s.ab?f3(s.h/s.ab):'-'}</td><td>${s.pa?s.hr||0:'-'}</td><td>${s.pa?s.rbi||0:'-'}</td></tr>`;}).join('');
    const pen=gpShowRun(()=>depth(t)).pen,pt=pen.map(tot).reduce((a,s)=>({outs:a.outs+(s.outs||0),er:a.er+(s.er||0)}),{outs:0,er:0});
    return `<section class="me-lu${t===me?' me':''}"><h3>${castBadge(t,20)} ${esc(tshort(t))} 예상 타순 <small>${hand==='L'?'좌투':'우투'} 상대</small></h3><table><thead><tr><th>#</th><th class="l">선수</th><th>위치</th><th>타율</th><th>홈런</th><th>타점</th></tr></thead><tbody>${rows||'<tr><td colspan="6" class="muted">타순 정보가 없습니다</td></tr>'}</tbody></table><p class="me-pen">불펜 평균자책점 <b>${eraS(pt)}</b>${pen[0]?` · 마무리 ${esc(pen[0].name)}`:''}</p></section>`;};
  return `<div class="me-hero">${hd(Aw)}<div class="me-vs"><small>${d.m}월 ${d.d}일 · ${esc(tshort(H))} 홈${x.ps?' · '+esc(x.ps):''}</small><b>VS</b><small>${h2.w+h2.l+h2.t?`올해 상대 전적 ${h2.w}승 ${h2.t?h2.t+'무 ':''}${h2.l}패`:'올해 첫 맞대결'}</small></div>${hd(H)}</div>
  <div class="me-grid">${lu(Aw)}<section class="me-mid"><h3>선발 맞대결</h3>${spH(Aw)}<div class="me-vs2">vs</div>${spH(H)}<p class="muted small">타순은 감독의 경기 운영 계획(상대 선발 손에 맞춘 줄) 기준이며, 경기 당일 부상·피로로 바뀔 수 있습니다.</p><button class="btn small" data-a="matchPlan">경기 준비 · 전술 회의</button>
  <div class="match-entry-choices"><button class="btn primary" data-a="matchWatch"><b>3D 중계로 보기</b><span>핵심 장면 · 주요 장면 · 전 경기 선택</span></button><button class="btn" data-a="matchSim"><b>결과만 보기</b><span>이 경기 한 경기만 빠르게 진행</span></button></div></section>${lu(H)}</div>`;}
function matchEntrySheet(){const x=nextGames(1)[0];return `<div class="scrim"><section class="sheet gut match-entry${x?' me-brief':''}" role="dialog" aria-label="경기 전 브리핑"><div class="sheet-head"><div><span class="eyebrow">경기 시작 전</span><h2 class="sec">${x?'경기 전 브리핑':'이번 경기를 어떻게 볼까요?'}</h2></div></div>${x?meBrief(x)+'<p class="muted me-note">결과를 미리 보여주지 않고 1회부터 중계합니다.</p>':'<p>예정된 우리 경기가 없습니다.</p>'}<button class="btn" data-a="matchLater">나중에 결정</button></section></div>`;}

/* 경기 전 라인업(FM 경기 전 화면처럼): 흐린 경기장 위에 포지션 그림 카드 + 오른쪽 구단색 타순 패널. 원정·홈은 위 버튼으로 바꿔 본다(기본: 우리 팀) */
const PREP_XY={C:[60,95],P:[60,73],'1B':[81,69],'2B':[73,47],SS:[47,47],'3B':[39,69],LF:[24,38],CF:[60,23],RF:[96,38],DH:[95,90]}; /* 120x100 도식 좌표(홈 60,92). 유격수·2루수 이름표가 겹치고 지명타자 이름이 오른쪽 끝에서 잘리던 위치를 조정 */
/* 경기 직전 저장값을 우선한다. 옛 경기의 현재 시즌 누계에서 임의로 한 경기만 빼지 않는다. */
function prepSeason(g,id,line,isP){let pre=g.broadcast?.players?.[id]?.pre;
 if(!pre&&line?.pre){pre={};(isP?PRE_P:PRE_B).forEach((k,i)=>pre[k]=line.pre[i]||0);}
 if(!pre&&/차전/.test(g.kind||'')){const p=G.players[id]||(G.arch?.[id]?archP(G.arch[id]):null);pre=p&&seasonTotal(p,dobj(g.day).y,'1군');} /* PS의 정규시즌 합계는 이미 끝난 확정 기록이다. */
 if(!pre)return {unknown:true};
 if(isP){const outs=pre.outs||0,er=pre.er||0;return outs||pre.g||pre.gs||er||pre.h||pre.bb||pre.hbp||pre.w||pre.l?{rec:pre.w!=null&&pre.l!=null?`${pre.w}승 ${pre.l}패`:g.special?(g.special.type==='nt'?'대회 기록':'연습경기'):'승패 기록 미보관',era:outs?(er*27/outs).toFixed(2):'-',ip:ipStr(outs),gs:pre.gs??null}:null;}
 return pre.pa?{avg:((pre.h||0)/Math.max(1,pre.ab||0)).toFixed(3).replace(/^0/,''),hr:pre.hr||0,rbi:pre.rbi??null}:null;}
/* legacy 동일일 두 경기의 순서는 저장된 gid로만 복원한다. 미래·다른 연도 기록은 쓰지 않는다. */
function prepBeforeGame(g,x){return dobj(x.day).y===dobj(g.day).y&&(x.day<g.day||(x.day===g.day&&Number.isFinite(g.gid)&&Number.isFinite(x.gid)&&x.gid<g.gid));}
function prepTeamFacts(g){if(g.broadcast?.pregame?.teams)return g.broadcast.pregame;const y=dobj(g.day).y;if((G.sea?.y??G.year)!==y)return null;
 const rows=tid=>{const L=(tlOf(tid)||[]).filter(x=>x[5]<g.day);const seen=new Set();for(const x of (G.games||[]).concat(G.gamesOff||[]).sort((a,b)=>(a.gid??0)-(b.gid??0))){if(x.day!==g.day||!prepBeforeGame(g,x)||![x.home,x.away].includes(tid)||seen.has(x.gid))continue;seen.add(x.gid);const home=x.home===tid,rs=home?x.hs:x.as,ra=home?x.as:x.hs;L.push([Math.sign(rs-ra),rs,ra,home?1:0,home?x.away:x.home,x.day]);}return L;},teams={};
 for(const t of G.teams){const L=rows(t.id),last=L.length?Math.sign(L[L.length-1][0]):0;let n=0;for(let i=L.length-1;i>=0&&Math.sign(L[i][0])===last;i--)n++;teams[t.id]={rec:wlOf(L),recent:wlOf(L.slice(-5)),streak:{s:last,n}};}const order=G.teams.map(t=>t.id).sort((a,b)=>{const A=teams[a].rec,B=teams[b].rec;return B.w/Math.max(1,B.w+B.l)-A.w/Math.max(1,A.w+A.l);});order.forEach((tid,i)=>teams[tid].rank=i+1);return {year:y,teams,h2h:wlOf(rows(g.away).filter(x=>x[4]===g.home))};}
const prepPitchText=st=>st?.unknown?'당시 시즌 기록 미보관':st?`${st.rec} · 평균자책점 ${st.era} · ${st.ip}이닝`:'시즌 첫 등판';
function matchPrepLineups(g){UI.prepAt=Date.now();if(UI.prepSideG!==g.day){UI.prepManual=false;UI.prepSide=null;}const me=G.user,def=g.special?.type==='nt'?(g.special.a.country==='KR'?'a':'h'):g.home===me?'h':'a',cur=UI.prepSide&&UI.prepSideG===g.day?UI.prepSide:def;
 const card=side=>{const tid=side==='a'?g.away:g.home,rows=castLineup(g,side,0).slice(0,9),pit=g.box[side].pit[0],col=cTeamCol(tid);
  const chip=(p,label,pos,n)=>{const xy=PREP_XY[pos]||PREP_XY.DH;return `<div class="cs-pc" style="left:${xy[0]/1.2}%;top:${xy[1]}%"${p?` data-fpid="${p.id}"`:''}>${p?avImg(p):'<span class="av ini">?</span>'}<b><em>${label}</em>${esc(p?.name||n||'')}</b></div>`;};
  const bl=id=>g.box[side].bat.find(b=>b.id===id),ps=pit?prepSeason(g,pit.id,pit,true):null,pp=pit&&(g.special?.players[pit.id]||G.players[pit.id]);
  const recT=g.special?g.kind:g.asg?'올스타전':(()=>{const r=prepTeamFacts(g)?.teams?.[tid]?.rec;return !r?'당시 전적 미보관':r.w+r.l+r.t?recStr(r):'시즌 첫 경기';})();
  const list=`<div class="cs-pl" style="--tc:${col}"><header>${castBadge(tid,40)}<div><b>${esc(tname(tid))}</b><small>${side==='a'?'원정':'홈'} · ${esc(recT)}</small></div></header><div class="cs-pl-h"><span>#</span><span>선수</span><span>포지션</span><span>타율</span><span>홈런</span><span>타점</span></div><ol>${rows.map((r,i)=>{const st=prepSeason(g,r.id,bl(r.id));const q=(g.special?.players[r.id]||G.players[r.id]);return `<li><i>${i+1}</i><b>${esc(q?.name||r.n||'')}<small>${q?esc(q.bt+'타'):''}</small></b><span>${esc(r.pos==='DH'?'지명':POSK[r.pos]||r.pos)}</span><em>${st&&!st.unknown?st.avg:'-'}</em><em>${st&&!st.unknown?st.hr:'-'}</em><em>${st&&!st.unknown?(st.rbi??'-'):'-'}</em></li>`;}).join('')}</ol>${pit?`<div class="cs-pl-sp"><span>선발투수</span><b>${esc(pp?.name||pit.n||'')}<small>${pp?esc(pp.th+'투'):''}</small></b><em>${!ps&&g.special?'첫 등판':prepPitchText(ps)}</em></div>`:''}</div>`;

  const field=`<div class="cs-pf" style="--tc:${col}"><div class="cs-pfi"><svg viewBox="0 0 120 100" aria-hidden="true"><defs><pattern id="pfs" width="10" height="100" patternUnits="userSpaceOnUse"><rect width="5" height="100" fill="#ffffff0d"/></pattern></defs><path d="M60 92 L7.7 39.7 A74 74 0 0 1 112.3 39.7 Z" class="gr"/><path d="M60 92 L7.7 39.7 A74 74 0 0 1 112.3 39.7 Z" fill="url(#pfs)"/><path d="M60 95 L35.5 68.5 A34.6 34.6 0 0 1 84.5 68.5 Z" class="dt"/><path d="M60 88 L76 72 L60 56.5 L44 72 Z" class="ig"/><path d="M60 92 L7.7 39.7 M60 92 L112.3 39.7" class="ln"/><circle cx="60" cy="73.5" r="3.2" class="md"/><rect x="58.9" y="72.4" width="2.2" height=".6" class="bs"/>${[[77,75],[60,58],[43,75]].map(([x,y])=>`<rect x="${x-1.3}" y="${y-1.3}" width="2.6" height="2.6" transform="rotate(45 ${x} ${y})" class="bs"/>`).join('')}<path d="M58.6 91.2 h2.8 v1.3 l-1.4 1.3 l-1.4 -1.3 z" class="bs"/></svg><div class="cs-pfx tl"><b>${esc(tshort(tid))}</b><span>${esc(recT)}</span></div>${pit?`<div class="cs-pfx bl"><span>선발</span><b>${esc(pp?.name||pit.n||'')}</b><span>${ps?.unknown?'당시 기록 미보관':ps?`${ps.rec} · ${ps.era}`:g.special?'첫 등판':'시즌 첫 등판'}</span></div>`:''}${rows.map((r,i)=>chip((g.special?.players[r.id]||G.players[r.id]),i+1,r.pos,r.n)).join('')}${pit?chip(pp,'P','P',pit.n):''}</div></div>`;
  /* 경기장 보기(사용자 11-18): 골든글러브 보드처럼 포지션마다 얼굴·이름·타순·현재 능력. 옛 경기라 선수가 없으면 이름만 */
  const lf=typeof lineupField==='function'?`<div class="cs-lfw">${lineupField({tid,name:tshort(tid),sub:`${side==='a'?'원정':'홈'} · ${recT}`,rows:rows.map((r,i)=>({p:(g.special?.players[r.id]||G.players[r.id]),name:r.n,pos:r.pos,no:i+1})),sp:pit?{p:pp,name:pit.n}:null,note:pit?`선발 <b>${esc(pp?.name||pit.n||'')}</b> · ${esc(ps?.unknown?'당시 기록 미보관':ps?`${ps.rec} · ${ps.era}`:g.special?'첫 등판':'시즌 첫 등판')}`:''})}</div>`:'';
  return `<section class="cs-pcard" style="${castClubStyle(tid)}" data-side="${side}"${side===cur?'':' hidden'}>${lf}${field}${list}</section>`;};
 const view=UI.prepView==='list'?'list':'field';
 return `<div class="cs-prep" data-view="${view}"><div class="cs-prep-heading"><b>선발 라인업</b><span>${esc(castVenue(g).name)} · ${dstr(g.day)} · ${castMountOptions(g).day?'주간':'야간'} 경기</span><span class="chips optrow cs-prep-view" role="group" aria-label="라인업 보기 방식">${[['field','경기장'],['list','목록']].map(([k,l])=>`<button type="button" data-a="prepView" data-v="${k}" class="${k===view?'on':''}" aria-pressed="${k===view}">${l}<span> 보기</span></button>`).join('')}</span><span class="chips optrow cs-prep-side" role="group">${['a','h'].map(sd=>`<button type="button" data-a="prepSide" data-v="${sd}:${g.day}" style="${castClubStyle(sd==='a'?g.away:g.home)}" class="${sd===cur?'on':''}" aria-pressed="${sd===cur}">${castBadge(sd==='a'?g.away:g.home,14)} ${esc(tshort(sd==='a'?g.away:g.home))}</button>`).join('')}</span></div><div class="cs-prep-teams">${card('a')}${card('h')}</div><div class="cs-prep-foot"><div class="cs-prep-talk"><span>해설</span>${matchPrepTalk(g).map(t=>`<p>${esc(t)}</p>`).join('')}</div><div class="cs-prep-go"><span class="cs-prep-stage">선수들이 경기장에 도착하고 있습니다</span><span class="cs-prep-bar"><i></i></span><button class="btn primary cs-prep-start" data-a="castStart" disabled>경기 시작</button></div></div></div>`;}
/* 경기 전 화면: 우리 팀 라인업을 보여 준 뒤 5초마다 상대 팀과 번갈아 띄운다(FM처럼). 단장이 버튼을 직접 누르면 멈춘다 */
setInterval(()=>{ try{ const c=UI.cast; if(!c||!c.pre||UI.prepManual||Date.now()-(UI.prepAt||0)<4800)return; const el=document.querySelector('#cs-3d[data-pre] .cs-pcard:not([hidden])'); const b=el&&document.querySelector(`.cs-prep-side button:not(.on)`); if(b)A.prepSide(b.dataset.v,null,null,true); }catch(e){} },500);
/* 경기 전 해설: 결과가 미리 계산돼 있으므로 이 경기 날짜 이전 기록만 쓴다(점수·결과·이날 성적 금지) */
function matchPrepTalk(g){const facts=g.asg||g.special?null:prepTeamFacts(g),A=g.broadcast?.teams?.a||tshort(g.away),H=g.broadcast?.teams?.h||tshort(g.home),out=[];
 const sp=side=>{const q=g.box[side].pit[0],p=q&&G.players[q.id];return q?`${side==='a'?A:H} ${q.n||p?.name||'선수'}(${q.th||p?.th||'우'}투)`:null;},pa=sp('a'),ph=sp('h');
 if(g.special){out.push(`${g.kind}, ${A}와(과) ${H}의 경기입니다.`);if(g.special.type==='camp')out.push('9회까지 승부가 나지 않으면 무승부로 끝납니다.');}
 else if(g.asg)out.push(`${g.asg} 나눔·드림 올스타전입니다. 기록은 정규시즌에 넣지 않습니다.`); /* 올스타전 중계(77b_all_star_hub) */
 else if(/차전/.test(g.kind||'')){
  const rn=g.kind.replace(/\s*\d+차전.*$/,''),both=x=>[x.home,x.away].includes(g.home)&&[x.home,x.away].includes(g.away),saved=g.broadcast?.pregame?.series;
  const seen=new Set(),prev=saved&&saved.round===rn?saved.games:(G.games||[]).concat(G.gamesOff||[]).filter(x=>{if(!prepBeforeGame(g,x)||!x.kind?.startsWith(rn)||!both(x))return false;const key=x.gid??x.day+':'+x.home+':'+x.away+':'+x.kind;if(seen.has(key))return false;seen.add(key);return true;}).sort((a,b)=>a.day-b.day||(a.gid??0)-(b.gid??0));
  const win=x=>x.hs>x.as?x.home:x.as>x.hs?x.away:null,wa=saved?.wins?.[g.away]??prev.filter(x=>win(x)===g.away).length,wh=saved?.wins?.[g.home]??prev.filter(x=>win(x)===g.home).length;
  out.push(`${g.kind}입니다. ${prev.length||wa||wh?`시리즈 전적 ${A} ${wa}승, ${H} ${wh}승${wa===wh?'으로 맞서 있습니다':`으로 ${wa>wh?A:H}이(가) 앞서 있습니다`}.`:/\b1차전/.test(g.kind||'')?'시리즈 첫 경기입니다.':'이전 시리즈 전적은 보관되어 있지 않습니다.'}`);
  const L=prev[prev.length-1];if(L){const w=win(L),wk=w===L.home?'h':'a',bat=(L.box?.[wk]?.bat||[]).slice().sort((a,b)=>((b.h||0)+(b.hr||0)*2+(b.rbi||0))-((a.h||0)+(a.hr||0)*2+(a.rbi||0)))[0],wp=(L.box?.[wk]?.pit||[]).find(p=>p.d==='승');out.push(`직전 경기는 ${tshort(L.away)} ${L.as} : ${L.hs} ${tshort(L.home)}${w!=null?`, ${tshort(w)} 승리`:', 무승부'}.${bat&&(bat.h||bat.rbi)?` ${bat.n} ${bat.h}안타${bat.hr?` ${bat.hr}홈런`:''}${bat.rbi?` ${bat.rbi}타점`:''}`:''}${wp?`, 승리투수 ${wp.n}`:''}.`);}
 }else if(!facts)out.push(`${dobj(g.day).y}년 경기 당시 팀 전적은 보관되어 있지 않습니다.`);
 else{const ra=facts.teams[g.away].rec,rh=facts.teams[g.home].rec,gp=r=>r.w+r.l+r.t,who=(tid,name,r)=>gp(r)?`${facts.teams[tid].rank}위 ${name}(${recStr(r)})`:`${name}(시즌 첫 경기)`;
  if(!gp(ra)&&!gp(rh))out.push(`${A}와(과) ${H}, 두 팀 모두 이번 시즌 첫 경기입니다.`);else{out.push(`${who(g.away,A,ra)}와(과) ${who(g.home,H,rh)}의 맞대결입니다.`);const form=(tid,name)=>{const t=facts.teams[tid],r=t.recent,{s,n}=t.streak;return `${name} ${r.w}승 ${r.l}패${r.t?` ${r.t}무`:''}${s&&n>=2?`(${n}연${s>0?'승':'패'})`:''}`;};out.push(`최근 5경기 ${[[g.away,A,ra],[g.home,H,rh]].filter(x=>gp(x[2])).map(x=>form(x[0],x[1])).join(', ')}.`);}
  const h=facts.h2h;out.push(h.w+h.l+h.t?`올 시즌 상대 전적은 ${A} 기준 ${recStr(h)}입니다.`:'올 시즌 두 팀의 첫 맞대결입니다.');}
 if(pa&&ph)out.push(`선발 투수는 ${pa}, ${ph}입니다.`);return out;}
/* 3D 로딩 진행(fo3d-progress)을 경기 전 화면 막대·문구에 반영. 뒤로 가지 않게 최댓값만 */
function cPrepProgress(p){const c=UI.cast,el=document.querySelector('#cs-3d[data-pre] .cs-prep-go');if(!c||!el)return;c.preAt=c.preAt||Date.now();c.prog=Math.max(c.prog||0,p);el.querySelector('.cs-prep-bar i').style.width=Math.round(c.prog*100)+'%';const mb=c.prog<.6&&globalThis.__fo3d?.mb; /* 사이트판: 받은 양(MB)도 함께 */el.querySelector('.cs-prep-stage').textContent=(c.prog>=1?'경기 준비를 마쳤습니다':c.prog>=.85?'그라운드 정비를 마치고 있습니다':c.prog>=.3?'선수들이 몸을 풀고 있습니다':'선수들이 경기장에 도착하고 있습니다')+(mb?` · ${mb}`:'');}
document.addEventListener('fo3d-progress',e=>cPrepProgress(e.detail));
/* 3D 준비 결과: 성공이면 '경기 시작' 활성(FM처럼 눌러야 시작), 실패(2D 대체)면 경기 전 화면을 닫고 기존처럼 바로 재생 */
function cPrepDone(ok){const c=UI.cast;if(!c?.pre)return;if(!ok){cPrepClose(c);return;}cPrepProgress(1);const b=document.querySelector('.cs-prep-start');if(b)b.disabled=false;
 /* 준비가 끝나면 누르지 않아도 시작한다(사용자 11-05). 라인업을 읽을 시간으로 경기 전 화면을 연 뒤 최소 6초는 보여 준다 */
 const t0=c.preAt||Date.now();setTimeout(()=>{if(UI.cast===c&&c.pre)A.castStart();},Math.max(1200,6000-(Date.now()-t0)));}
function cPrepClose(c){c.pre=0;document.getElementById('cs-3d')?.removeAttribute('data-pre');}
/* 휴대폰 중계는 화면 세로에 딱 맞춘다(사용자 11-05: 드래그하지 않게): 중계 판 위쪽부터 아래 탭바 위까지 */
function castHudPlace(cast){
 const header=cast.querySelector('.cs-top'),strip=cast.querySelector('.md-live-strip'),hud=cast.querySelector('.md-field-hud');
 const score=cast.querySelector('#md-live-score'),players=cast.querySelector('#cs-vs');
 const tracker=cast.querySelector('.md-field-track'),zone=cast.querySelector('.md-zone-map'),detail=cast.querySelector('.md-pitch-detail-body');
 const field=innerWidth>1000&&cast.dataset.view==='field';
 if(field&&score.parentElement!==hud){hud.append(players,score);tracker.querySelector('.md-field-zone').append(zone);}
 if(!field&&score.parentElement!==header){header.prepend(score);strip.append(players);detail.insertBefore(zone,detail.querySelector('.md-pitch-history'));}
 if(hud.hidden===field)hud.hidden=tracker.hidden=!field;
 cast.toggleAttribute('data-field-hud',field);
}
function castFit(){ try{ const el=document.querySelector('.cast.match-dashboard'); if(!el)return; castHudPlace(el); if(innerWidth>1000){ if(el.style.height){ el.style.height=''; el.style.minHeight=''; } return; }
  const host=el.closest('#sheet'),bn=document.querySelector('.bnav'),bh=bn&&getComputedStyle(bn).display!=='none'?bn.getBoundingClientRect().height:0;
  const room=host?host.clientHeight:innerHeight-el.getBoundingClientRect().top-bh;
  const h=Math.max(0,Math.floor(room))+'px'; if(el.style.height!==h||el.style.minHeight!=='0px'){el.style.height=h;el.style.minHeight='0px';} /* 가로 모드의 420px 최소 높이가 재생 탐색 줄을 화면 아래로 밀지 않게 */ }catch(e){} }
addEventListener('resize',castFit); setInterval(castFit,400);

/* 3D가 늦으면 기다리지 않고 기본 중계로 먼저 시작한다(사용자 11-06: 재생을 누르지 않아도 재생). 3D 준비가 끝나면 그때부터 3D로 바뀐다 */
function castStart2D(c){ if(!c||UI.cast!==c||!c.pre)return; const host=document.getElementById('cs-3d'); if(host&&host.dataset.state!=='ready'){ if(['pending','loading'].includes(host.dataset.state))host.dataset.bg='1'; /* 아직 받는 중: 진행 문구는 계속 보이고 준비되면 3D로 넘어간다 */ host.dataset.state='fallback'; if(host.parentElement){ host.parentElement.dataset.renderer='fallback'; host.parentElement.classList.remove('has-3d'); } } A.castStart(); }
