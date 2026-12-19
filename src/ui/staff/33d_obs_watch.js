/* ===== 스카우트 > 관찰 명단 (스카우트 1단계: '타구단 관심 선수' 탭을 합침) =====
   한 표에 저학년·드래프트 후보·외국인 후보·해외파·KBO 타구단 선수. 줄마다 우선순위(집중·보통·참고)를 바로 누른다.
   오른쪽은 고른 선수 리포트: 기록 대 평가, 학년 흐름, 대회별 기록, 방문 보고(날짜·스카우트·본 것). PC는 칸 안에서만 스크롤한다 */
const OBS_F=[['all','전체'],['am','저학년'],['dr','드래프트 후보'],['fo','외국인'],['ow','해외 리그'],['ov','해외파'],['kbo','국내']]; /* ow: 해외 관찰 명단(G.ovw, 12-06y) */
/* 12-06y 관찰명단: rows for ids whose player can no longer be shown still appear (they hold a slot) and can be removed */
const obsGoneRow=(k,id,n,sub,extra)=>Object.assign({k,id,av:{id:String(id),name:n},n,sub,pri:-1,obs:null,conf:'-',ev:'-',gone:1},extra||{});
const obsRowKey=(k,id)=>k+':'+String(id);
const obsId=s=>{ s=String(s); return /^\d+$/.test(s)?+s:s; };
const obsConf=sd=>sd==null||sd>=8?'낮음':sd>=5?'보통':'높음';
/* 저학년 선수를 화면용 얼굴 객체로(같은 번호라 졸업 학년 뒤에도 같은 얼굴) */
const amFaceObj=e=>({id:e.id,name:e.n,school:e.s,amDep:e.amDep,race:e.race,prospect:true,team:null,isP:!!e.P,college:!!e.c,age:(e.c?18:15)+amGrade(e,G.year)});
function obsRowsAll(){ const out=[], F=obsFollowSet(G.user), U=amPipe().L;
  for(const id of F){ const e=typeof id==='number'?U[id]:typeof id==='string'&&id[0]==='f'?amDepE(id):null; /* 일반 부원은 문자열 id(13b_am_depth): 관심 등록하면 명단에도 나와야 한다(검수 11-22) */ if(e){ const est=amEstU(e,G.user), T=amTier(est); out.push({k:'am',id,av:amFaceObj(e),n:e.n,sub:`${e.s} ${e.c?'대':'고'}${amGrade(e,G.year)} · ${e.P?'투수':POSK[e.pos]||e.pos}`,pri:obsPri(id),obs:obsCount(e),last:obsLast(e),conf:obsConf(est.sd),ev:T.t,x:e,vm:amVmTxt(e)}); continue; }
    if(typeof id==='string'){ if(id.startsWith('s:')){ out.push(obsGoneRow('am',id,id.slice(2),'관심 학교 · 스카우트가 먼저 찾습니다',{gone:0,school:1})); continue; } out.push(obsGoneRow('am',id,'일반 부원','부원 정보를 찾을 수 없습니다',{pri:obsPri(id)})); continue; } /* 12-06y: school follows and lost members also hold list slots */
    const p=G.players[id]; if(p&&p.prospect&&p.team==null){ const rp=scoutReport(p); out.push({k:'dr',id,av:p,n:p.name,sub:`${p.school||''} ${p.college?'대4':'고3'} · ${posLabel(p)}`,pri:obsPri(id),obs:obsCount(p),last:obsLast(p),conf:amConf(p,rp),ev:rp.ofp!=null?potTier(potVal(rp),rp.cur).s:'잠재력 ?',x:p,vm:p.isP?amVmTxt(p):''}); } }
  for(const w of G.fwatch||[]){ const p=G.players[w.id]; if(!p){ out.push(obsGoneRow('fo',w.id,'외국인 후보','선수 정보가 없습니다',{know:w.k||0,dk:0,w})); continue; } const rp=scoutReport(p); let f=null; try{ f=fScout(p,rp); }catch(e){} out.push({k:'fo',id:p.id,av:p,n:p.name,sub:`${p.nat||''} · ${posLabel(p)} · ${p.age}세${p.team!=null?` · ${tshort(p.team)} 계약`:''}`,pri:-1,obs:null,know:w.k,dk:w.dk||0,eta:fwatchEta(w),conf:f?fRel(f):'-',ev:rp.role||'-',x:p,w}); }
  for(const a of (G.abroad||[]).filter(a=>!a.back&&!a.foreign&&a.end==null)){ const end=(a.y1||a.y)+(a.yrs||1)-1; out.push({k:'ov',id:a.id,av:G.players[a.id]||{id:a.id,name:a.name,portraitRecord:{i:a.id,lg:a.lg,c:a.ci}},n:a.name,sub:`${lgName(a.lg)} ${a.club||''} · ${a.pos||''}`,pri:-1,obs:null,conf:'-',ev:a.from===G.user?'우리 구단 출신':a.from!=null?tshort(a.from)+' 출신':'국내 출신',ret:`${end}시즌 뒤 계약 만료`,a}); }
  try{ for(const r of ovwRows())out.push({k:'ow',id:r.id,av:{id:r.id,name:r.name,portraitRecord:ovPlayerData(r.id)?.e},n:r.name,sub:[r.lv,r.club].filter(Boolean).join(' ')+(r.st?` · ${r.st}`:''),pri:-1,obs:null,conf:'-',ev:r.live?'관찰 중':'기록 보관',ret:r.live?`${obsDay(r.since)} 등록${r.h?` · 기록 ${r.h}시즌`:''}`:`기록 보관${r.h?` · ${r.h}시즌`:''}`,live:r.live,r}); }catch(e){} /* 12-06y: the overseas list the cap counts */
  for(const id of G.pwatch||[]){ const p=G.players[id]; if(!p){ const s=(G.pwSt||{})[id]; out.push(obsGoneRow('kbo',id,s&&s.n||'관심 선수',s&&s.ret!=null?`${s.ret}년 은퇴`:'리그를 떠났습니다')); continue; } const rp=scoutReport(p); out.push({k:'kbo',id,av:p,n:p.name,sub:`${p.team==null?'FA·무소속':tshort(p.team)} · ${posLabel(p)} · ${p.age}세`,pri:-1,obs:null,conf:rp.unseen?'낮음':obsConf(rp.sd),ev:rp.role||(rp.cur!=null?`현재 ${dvG(rp.cur,rp.exact)}`:'-'),x:p}); }
  return out; }
const obsDay=d=>d==null?'-':(G.day-d<=0?'오늘':G.day-d<7?`${G.day-d}일 전`:dmd(d));
/* 명단 줄의 능력·잠재력(카페 11-18): 선수 화면 맨 위 '현재'·'잠재력'과 같은 값만 보인다(스카우트 평가가 없으면 '-', 외국인 후보는 종합 추정). 저학년·해외파는 선수 화면이 없어 '-' */
function obsRate(x){ const p=x.k==='am'||x.k==='ov'||x.k==='ow'||x.gone?null:x.x; if(!p||p.fdPool)return {cur:'<span class="muted">-</span>',pot:'<span class="muted">-</span>'};
  const rp=scoutReport(p); let c=rp.cur; if(p.foreign&&p.team==null){ try{ const f=fScout(p,rp); if(f&&f.raw!=null)c=f.raw; }catch(e){} }
  return {cur:c==null?'<span class="muted">-</span>':rchip(c),pot:rp.ofp==null?'<span class="muted">-</span>':potChip(rp,p)}; }
/* 관심 해제(카페 11-18): 담긴 곳(관심 목록·드래프트 보드·외국인 관찰·해외 관찰·KBO 관심)에서 뺀다. 해외파는 자동으로 보이는 목록이라 뺄 수 없다 */
const obsDropBtn=(x,short)=>x.k==='ov'?'':`<button class="btn small obs-drop" data-a="obsDrop" data-v="${x.k}:${x.id}" title="관찰 명단에서 뺍니다"${short?' aria-label="관심 해제"':''}>${short?'해제':'관심 해제'}</button>`;
function obsPriBtns(x){ if(x.pri<0)return ''; return `<span class="chips obs-pri" role="group" aria-label="관찰 우선순위">${[2,1,0].map(v=>`<button data-a="obsPri" data-v="${x.id}:${v}" class="${x.pri===v?'on':''}${v===2?' f':''}">${OBS_PRI_L[v]}</button>`).join('')}</span>`; }
/* 기록 대 평가: 같은 학력·투타(저학년은 같은 학년) 안 백분위 */
function obsRecVsEval(x){ try{ const has=(isP,h)=>!!h&&(isP?(h.outs||0)>0:(h.pa||h.ab||0)>0); if(x.k==='dr'){ const p=x.x; if(!has(p.isP,amAmW(p))||!Number.isFinite(amRaw(p)))return '공식 기록이 없어 기록과 평가를 비교하지 않습니다.'; const L=draftPool().filter(q=>!!q.isP===!!p.isP&&!!q.college===!!p.college&&has(q.isP,amAmW(q))&&Number.isFinite(amRaw(q))); if(L.length<8)return '같은 분류의 공식 기록 표본이 부족합니다.';
      const pct=(arr,v)=>Math.max(1,Math.round(arr.filter(a=>a>v).length/arr.length*100)); const rs=L.map(amScore), ev=L.map(q=>draftVal(scoutReport(q),q));
      const a=pct(rs,amScore(p)), b=pct(ev,draftVal(scoutReport(p),p)); return `기록 상위 ${a}% · 우리 평가 상위 ${b}%${Math.abs(a-b)>=20?` → ${a<b?'기록이 평가보다 좋습니다':'평가가 기록보다 좋습니다'}`:' → 기록과 평가가 비슷합니다'}`; }
    if(x.k==='am'){ const e=x.x, gk=(e.c?'c':'h')+amGrade(e,G.year), yy=amRecYear(), all=amProspectRows(gk).filter(r=>r.isP===!!e.P&&r.kind==='e'), own=all.find(r=>r.id===e.id); if(!own||!has(own.isP,own.h)||!Number.isFinite(amRecScore(own.isP,own.h)))return '공식 기록이 없어 기록과 평가를 비교하지 않습니다.'; const L=all.filter(r=>has(r.isP,r.h)&&Number.isFinite(amRecScore(r.isP,r.h))); if(L.length<8)return '같은 분류의 공식 기록 표본이 부족합니다.';
      const pct=(arr,v)=>Math.max(1,Math.round(arr.filter(a=>a>v).length/arr.length*100)); const me=L.find(r=>r.id===e.id); if(!me)return ''; const rs=L.map(r=>amRecScore(r.isP,r.h)), ev=L.map(r=>amEstU(r.e,G.user).v);
      return `${yy} 기록 상위 ${pct(rs,amRecScore(me.isP,me.h))}% · 우리 평가 상위 ${pct(ev,amEstU(e,G.user).v)}% (같은 학년 ${e.P?'투수':'야수'})`; } }catch(e){} return ''; }
/* 성향 평(카페 11-23): 다른 구단·드래프트 후보 선수의 프로의식·야망·예민도·부상 빈도를 스카우트 말로 */
function obsTraitHtml(p){ const s=scoutTraitRead(p); return s?`<p class="small"><b>성향(스카우트 평)</b> ${esc(s.txt)} <span class="muted">· ${esc(s.src)} · 신뢰도 ${esc(s.conf)}</span></p>`:'<p class="small muted"><b>성향</b> 담당 스카우트가 없어 들은 이야기가 없습니다.</p>'; }
function obsDetail(x){ if(!x)return `<section class="card obs-det"><p class="small muted">왼쪽에서 선수를 고르면 리포트가 여기에 나옵니다.</p></section>`;
  const go=x.gone||x.school?'':x.k==='am'?`<button class="btn small" data-a="amP" data-v="${x.id}">선수 기록</button>`:x.k==='ov'&&!x.overseas?'':x.k==='ow'||x.k==='ov'?`<button class="btn small" data-a="ovlPlayer" data-v="${esc(String(x.id))}">선수 카드</button>`:`<button class="btn small" data-a="player" data-v="${x.id}">선수 화면</button>`;
  if(x.gone||x.school){ const msg=x.school?'관심 학교는 담당 스카우트가 학교 방문 순서를 정할 때 먼저 고릅니다. 아마추어 관심 명단 80명 안에 함께 셉니다.':'선수 정보를 더 볼 수 없지만 명단 한 자리를 차지하고 있습니다. 관심 해제로 뺄 수 있습니다(날짜를 넘기면 스카우트팀이 정리합니다).';
    return `<section class="card obs-det"><div class="obs-dh">${avImg(x.av,true)}<div><h3 class="sec">${esc(x.n)}</h3><p class="small">${esc(x.sub)}</p><div class="row">${obsPriBtns(x)}${obsDropBtn(x)}</div></div></div><p class="small muted">${msg}</p></section>`; }
  const head=`<div class="obs-dh">${avImg(x.av,true)}<div><h3 class="sec">${esc(x.n)}</h3><p class="small">${esc(x.sub)}</p>${x.vm?`<p class="small"><b>${esc(x.vm)}</b></p>`:''}<div class="row">${obsPriBtns(x)}${go}${obsDropBtn(x)}</div></div></div>`;
  const L=[];
  if(x.k==='am'||x.k==='dr'){ const rv=obsRecVsEval(x); if(rv)L.push(`<p class="small"><b>기록 대 평가</b> ${esc(rv)}</p>`);
    L.push(`<p class="small"><b>학년 흐름</b> ${amTrendHtml(x.x,!!(x.k==='am'?x.x.P:x.x.isP),!!(x.k==='am'?x.x.c:x.x.college))}${x.k==='dr'?amSlTag(x.x):''}</p>`);
    const yy=amRecYear(), sp=amSplitLines(x.x,yy).concat(yy===G.year?[]:[]); if(sp.length)L.push(`<div class="small"><b>${yy} 대회별 기록</b>${sp.map(s=>`<div class="obs-sp"><span>${esc(s.n)}</span><span>${esc(s.t)}</span></div>`).join('')}</div>`);
    { const op=obsOpinions(x.x); if(op)L.push(`<p class="small"><b>두 의견</b> ${op.map(z=>`${esc(z.s.name)} 스카우트 ${esc(z.t)}`).join(' · ')}</p>`); }
    if(x.k==='dr')L.push(obsTraitHtml(x.x));
    L.push(`<p class="small"><b>평가</b> ${esc(x.ev)} · 신뢰도 ${esc(x.conf)} · 관찰 ${x.obs}회${x.last!=null?` · 마지막 ${obsDay(x.last)}`:''}</p>`);
    const lg=obsLogList(x).slice().reverse(); L.push(`<div class="obs-log"><b class="small">방문 보고</b>${lg.length?lg.map(r=>`<p class="small"><span class="muted">${dmd(r[0])} · ${esc(r[1])}</span> ${esc(r[2])}</p>`).join(''):'<p class="small muted">아직 방문 보고가 없습니다.</p>'}</div>`); }
  else if(x.k==='fo'){ let f=null; try{ f=fScout(x.x); }catch(e){} const rp=scoutReport(x.x);
    L.push(`<p class="small"><b>기록</b> ${esc(f&&f.rec||'지난 리그 기록 없음')}</p><p class="small"><b>스카우트 추정</b> ${esc(rp.role||'-')}${f&&f.mid!=null?` · 예상 ${esc(String(f.mid))}`:''} · 신뢰도 ${esc(x.conf)}</p>`);
    L.push(`<p class="small"><b>파악도</b> ${x.know}%${x.dk?` · 이번 주 +${x.dk}%`:''}${x.eta?` · 파악 완료까지 약 ${x.eta}주`:x.know>=100?' · 파악 완료':x.eta==null?' · 관찰 보류':''}</p>`);
    const un=f?fUnknown(x.x,f):[]; if(un.length)L.push(`<p class="small"><b>아직 모르는 것</b> ${esc(un.join(' · '))}</p>`); }
  else if(x.k==='ow'){ const r=x.r; L.push(`<p class="small"><b>소속</b> ${esc([r.lv,r.club].filter(Boolean).join(' ')||'-')}${r.st?` · ${esc(r.st)}`:''}</p><p class="small"><b>관찰</b> ${r.since!=null?`${dmd(r.since)}부터`:'-'}${r.h?` · 해마다 남긴 기록 ${r.h}시즌`:''}</p>`);
    L.push(`<p class="small muted">${r.live?'해외 관찰 명단 한 자리를 씁니다. 관찰한 주만큼 능력 범위가 좁아지고, 외국인 시장에 나오면 시장 관찰 명단으로 옮깁니다.':'은퇴하거나 해외 리그를 떠나 관찰 기록만 남았습니다. 해외 관찰 명단 한도에는 들지 않습니다.'}</p>`); }
  else if(x.k==='ov'){ const a=x.a; L.push(`<p class="small">${esc(a.how||'')} · ${a.y}년 출국 · ${esc(x.ret)}</p><p class="small muted">복귀 시 ${a.from===G.user?'우리 구단':'원소속 구단'} 우선 협상</p>`); }
  else { const rp=scoutReport(x.x); L.push(obsTraitHtml(x.x)); L.push(`<p class="small"><b>스카우트</b> ${esc(rp.who||'')}${rp.holdStop?' '+hiI(scHoldTip(rp)):''}</p><p class="small">${esc((rp.notes||[]).slice(0,2).join(' '))}</p><p class="small">평가 ${esc(x.ev)} · 신뢰도 ${esc(x.conf)}</p><p class="small obs-pot"><b>잠재력</b> ${potChip(rp,x.x)}</p>`); } /* 관찰 명단 합치기(11-16)에서 빠졌던 KBO 관심 선수 잠재력(스카우트 추정, 다른 목록과 같은 potChip)을 되살림 */
  return `<section class="card obs-det">${head}${L.join('')}</section>`; }
// Match the public position in the player card, including archived overseas players.
function obsPosition(x){
  if(x.gone||x.school)return '';
  const p=x.overseas?.e||(x.k==='ov'?G.players[x.id]||x.a:x.x);
  if(!p)return '';
  if(p.P||p.isP)return 'P';
  const pos=p.ps||p.pos;
  return Object.hasOwn(POSK,pos)?pos:Object.keys(POSK).find(k=>POSK[k]===pos)||'B';
}
function obsPosHit(pos,key){
  if(key==='all')return true;
  if(key==='B')return !!pos&&pos!=='P';
  if(key==='IF')return ['1B','2B','3B','SS'].includes(pos);
  if(key==='OF')return ['LF','CF','RF'].includes(pos);
  return pos===key;
}
function obsWatchPage(){ if(G.unemp){ obsPickReset(); return '<section class="card"><p class="small muted">구단을 맡고 있지 않습니다.</p></section>'; }
  const all=obsRowsAll(), f=UI.obsF||'all', pos=UI.obsPos||'all';
  const options={all:'포지션 전체',P:'투수',B:'야수',IF:'내야수',OF:'외야수',...POSK};
  const filtered=all.filter(x=>{
    if(x.k==='ow'||x.k==='ov')x.overseas=ovPlayerData(x.id);
    x.position=obsPosition(x);
    return obsPosHit(x.position,pos);
  });
  const L=filtered.filter(x=>f==='zero'?(x.k==='am'||x.k==='dr')&&!x.obs:f==='all'||x.k===f).sort((a,b)=>(b.pri-a.pri)||((b.obs??-1)-(a.obs??-1))||a.n.localeCompare(b.n));
  const cap=obsCap(G.user), fN=obsFocusN(G.user); const amL=filtered.filter(x=>x.k==='am'||x.k==='dr'); const zero=amL.filter(x=>!x.obs), low=amL.filter(x=>x.conf==='낮음');
  const sel=L.find(x=>obsRowKey(x.k,x.id)===String(UI.obsSel))||L[0]||null;
  const cnt=k=>filtered.filter(x=>k==='all'||x.k===k).length;
  const kl={am:'저학년',dr:'후보',fo:'외국인',ow:'해외 리그',ov:'해외파',kbo:'국내'}; const RC=new Map(), R=x=>{ if(!RC.has(x))RC.set(x,obsRate(x)); return RC.get(x); };
  const nameBtn=(x,phone=false)=>{
    const act=x.gone||x.school?'obsSel':x.k==='am'?'amP':x.k==='ow'||x.k==='ov'?(x.overseas?'ovlPlayer':'obsSel'):'player';
    const info=[x.sub,x.k==='ow'?(POSK[x.position]||({P:'투수',B:'야수'})[x.position]):'',phone?kl[x.k]:''].filter(Boolean).join(' · ');
    return `<button class="candidate-name" data-a="${act}" data-v="${esc(act==='obsSel'?obsRowKey(x.k,x.id):String(x.id))}">${avImg(x.av)}<span>${esc(x.n)}<small>${esc(info)}</small></span></button>`;
  };
  const report=x=>`<button class="btn small" data-a="obsSel" data-v="${esc(obsRowKey(x.k,x.id))}" aria-label="${esc(x.n)} 리포트">리포트</button>`;
  const pk=obsPickSet(), canPick=x=>x.k!=='ov', pkKey=x=>x.k+':'+x.id, pickable=L.filter(canPick), visible=new Set(pickable.map(pkKey)); UI.obsVis=[...visible];
  for(const k of pk)if(!visible.has(k))pk.delete(k);
  const allOn=visible.size>0&&[...visible].every(k=>pk.has(k));
  const ck=x=>canPick(x)?`<button class="obs-ck${pk.has(pkKey(x))?' on':''}" data-a="obsPick" data-v="${esc(pkKey(x))}" aria-pressed="${pk.has(pkKey(x))}" aria-label="${esc(x.n)} 선택"></button>`:'';
  const row=x=>`<tr class="${sel===x?'on':''}"><td class="obs-ckc">${ck(x)}</td><td>${nameBtn(x)}</td><td>${report(x)}</td><td><span class="pill">${kl[x.k]}</span></td><td class="obs-cur">${R(x).cur}</td><td class="obs-pot">${R(x).pot}</td><td>${x.pri>=0?obsPriBtns(x):x.k==='fo'?`<span class="small">파악 ${x.know}%${x.dk?` <i class="good">+${x.dk}</i>`:''}</span>`:x.k==='ov'||x.k==='ow'?`<span class="small">${esc(x.ret)}</span>`:'<span class="small muted">-</span>'}</td><td class="num">${x.obs==null?'-':x.obs?`${x.obs}회`:'<b class="bad">0회</b>'}</td><td class="small">${x.last!=null?obsDay(x.last):'-'}</td><td class="small ${x.conf==='낮음'?'warn':''}">${esc(x.conf)}</td><td class="small">${esc(x.ev)}</td><td>${obsDropBtn(x,true)}</td></tr>`;
  const warn=zero.length||low.length?`<p class="note warn small obs-warn" role="status">관찰 0회 ${zero.length}명 · 신뢰도 낮음 ${low.length}명${zero.length?` <button class="btn small" data-a="obsF" data-v="zero">0회만 보기</button>`:''}</p>`:'';
  const rows=L, pick=obsFocusPending(G.user), focusWarn=pick?`<p class="note warn small obs-warn" role="status">아마추어 담당이 줄어 기존 집중 ${pick.ids.length}명은 보통으로 관찰합니다. 계속 집중할 선수를 최대 ${cap}명 다시 골라 주세요. <button class="btn small" data-a="obsFocusDone">선택 마침</button></p>`:'';
  const sp=schSponSum(G.user);
  const rowM=x=>`<div class="obs-m${sel===x?' on':''}">${nameBtn(x,true)}<span class="small obs-mr">${R(x).cur}${R(x).pot} ${x.obs==null?'':x.obs?`관찰 ${x.obs}회 · `:'<b class="bad">관찰 0회</b> · '}${esc(x.ev)} · 신뢰도 ${esc(x.conf)}</span><div class="obs-mact">${ck(x)}${x.pri>=0?obsPriBtns(x):x.k==='fo'?`<span class="small">파악 ${x.know}%${x.dk?` (+${x.dk})`:''}</span>`:x.k==='ov'||x.k==='ow'?`<span class="small">${esc(x.ret)}</span>`:''}${report(x)}${obsDropBtn(x)}</div></div>`;
  const left=`<section class="card obs-list"><div class="row between wrapr"><h2 class="sec">관찰 명단 ${L.length}/${all.length}</h2><select data-a="obsPos" aria-label="관찰 포지션">${Object.entries(options).map(([k,v])=>`<option value="${k}"${k===pos?' selected':''}>${v}</option>`).join('')}</select><span class="small">집중 <b class="${fN>=cap?'warn':''}">${fN}/${cap}</b> <span class="muted">(아마추어 담당 ${obsScN(G.user)}명 × ${OBS_CAP_K})</span> · 연고 후원 ${sp.home}/${sp.homeAll}곳</span></div>
    <div class="chips">${OBS_F.map(([k,l])=>`<button data-a="obsF" data-v="${k}" class="${f===k?'on':''}">${l} ${cnt(k)}</button>`).join('')}</div>${pk.size?`<div class="row obs-pkbar"><span class="small">${pk.size}명 선택</span><button class="btn small" data-a="obsDropPick">선택 해제</button><button class="btn small" data-a="obsPickNone">선택 취소</button></div>`:(!wide()&&pickable.length?`<div class="row obs-pkbar"><button class="btn small" data-a="obsPickAll">전체 선택</button></div>`:'')}${focusWarn}${warn}
    ${!wide()?`<div class="obs-mlist">${rows.map(rowM).join('')||'<p class="small muted">조건에 맞는 선수가 없습니다.</p>'}</div>`:''}<div class="tw obs-scroll${wide()?'':' hide'}"><table class="sqt candidate-table obs-tbl"><thead><tr><th class="obs-ckc">${pickable.length?`<button class="obs-ck${allOn?' on':''}" data-a="obsPickAll" aria-pressed="${allOn}" aria-label="전체 선택"></button>`:''}</th><th>선수</th><th>보고</th><th>구분</th><th>능력</th><th>잠재력</th><th>우선순위</th><th class="num">관찰</th><th>마지막</th><th>신뢰도</th><th>평가</th><th>행동</th></tr></thead><tbody>${rows.map(row).join('')||`<tr><td colspan="12" class="small muted">조건에 맞는 선수가 없습니다 ${hiI("아마추어 야구 › 선수에서 ☆, 드래프트 후보 ☆, 외국인 시장 '관찰', 선수 화면 '관심 선수'로 담습니다.")}</td></tr>`}</tbody></table></div>
    ${obsCapLine(f)}<p class="small muted">집중은 담당 스카우트가 그 학교를 먼저 찾고 경기도 더 챙겨 봅니다. 관찰이 쌓일수록 평가 범위가 좁아집니다. 다른 구단도 같은 상한으로 봅니다.</p></section>`;
  return `<div class="obsw">${left}${obsDetail(sel)}</div>`; } /* cafe 12-19: no panel-flow here; its height packing put the report under the table at 6+ rows and beside it at 5 or fewer */
/* 12-06y 관찰명단: list caps in one line, counted from the same lists the table shows. The overseas cap grows with the 외국인 › 스카우트망 levels */
function obsCapLine(f){ try{ const n=ovwCount(), m=ovwMax(), lv=ovwNetN(), fw=(G.fwatch||[]).length;
  const ovTip=`해외 관찰 한도 = 15명 + 해외 스카우트망 투자 단계 합 × 5명(최대 40명). 지금 단계 합 ${lv}${m<40?`, ${Math.ceil((40-15)/5)-lv}단계 더 올리면 40명`:''}. 외국인 › 스카우트망에서 지역별로 올립니다. 은퇴·이적으로 기록만 남은 선수는 한도에 들지 않습니다.`;
  return `<p class="small obs-cap${f==='ow'||f==='fo'?'':' muted'}">해외 관찰 <b class="${n>=m?'warn':''}">${n}/${m}</b>${hiI(ovTip)} · 외국인 시장 관찰 <b class="${fw>=FW_MAX?'warn':''}">${fw}/${FW_MAX}</b>${f==='ow'?` <button class="btn small" data-a="go" data-v="transfer:net">스카우트망</button>`:''}</p>`; }catch(e){ return ''; } }
/* cafe 12-19 multi-select: row keys 'k:id' picked on the watch list (screen state only, never saved) */
function obsPickSet(){ if(!(UI.obsPick instanceof Set))UI.obsPick=new Set(); return UI.obsPick; }
function obsPickVisible(){ return Array.isArray(UI.obsVis)?UI.obsVis:[]; }
function obsPickReset(){ obsPickSet().clear(); UI.obsVis=[]; }
function obsDropOne(v){
  const key=String(v), i=key.indexOf(':'); if(i<0||G.unemp)return false;
  const k=key.slice(0,i), raw=key.slice(i+1); if(!raw)return false;
  const id=obsId(raw), selected=obsRowKey(k,id); obsPickSet().delete(key); obsPickSet().delete(selected);
  let present, drop;
  if(k==='am'||k==='dr'){ present=()=>obsFollowSet(G.user).has(id); drop=()=>amUserFollow(id,false); }
  else if(k==='fo'){ present=()=>fwatchOn(id); drop=()=>fwatchToggle(id); }
  else if(k==='ow'){ present=()=>ovwOn(id); drop=()=>fwatchToggle(id); }
  else if(k==='kbo'){ present=()=>(G.pwatch||[]).includes(id); drop=()=>pwatchToggle(id); }
  else return false;
  if(!present())return false;
  drop();
  if(present())return false;
  if(String(UI.obsSel)===selected)UI.obsSel=null;
  return true;
}
Object.assign(A,{ obsF(v){ UI.obsF=v; UI.obsSel=null; obsPickReset(); render(); }, obsSel(v){ UI.obsSel=v; render(); },
  obsFocusDone(){ obsFocusFix(G.user); if(G.obsFocusPick)delete G.obsFocusPick[G.user]; save(); render(); },
  obsDrop(v){ if(obsDropOne(v)){ toast('관찰 명단에서 뺐습니다.'); save(); } render(); },
  /* cafe 12-19: pick several rows and drop them at once */
  obsPick(v){ if(!obsPickVisible().includes(v))return; const p=obsPickSet(); p.has(v)?p.delete(v):p.add(v); render(); },
  obsPickAll(){ const p=obsPickSet(), vis=obsPickVisible(); const all=vis.length&&vis.every(k=>p.has(k)); for(const k of vis)all?p.delete(k):p.add(k); render(); },
  obsPickNone(){ obsPickSet().clear(); render(); },
  obsDropPick(){ const p=obsPickSet(), visible=new Set(obsPickVisible()); let n=0; for(const v of [...p])if(visible.has(v)&&obsDropOne(v))n++; p.clear(); if(n){ toast(n+'명을 관찰 명단에서 뺐습니다.'); save(); } else toast('뺄 선수가 없습니다.'); render(); },

  obsPri(v){ const s=String(v), j=s.lastIndexOf(':'); const id=obsId(s.slice(0,j)), e=obsSetPri(id,+s.slice(j+1)); if(e)toast(e); else amAutoChoice(id,true); save(); render(); },
  /* 12-06y: a full-list toast opens the matching filter here */
  obsOpen(v){ obsPickReset(); UI.obsPos='all'; try{ closeSheets(); }catch(e){} UI.obsF=OBS_F.some(([k])=>k===v)?v:'all'; UI.obsSel=null; UI.tab='staff'; UI.sub=UI.sub||{}; UI.sub.staff='scouts'; UI.it=UI.it||{}; UI.it.scoutpg='watch'; render(); } });
