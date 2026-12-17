/* ===== 이름·얼굴 바꾸기 화면(구단주 결정 11-17: 선수 에디터는 없고, 이름·얼굴은 바꿀 수 있게 + 대량 수정) =====
 - 선수 한 명: 선수 화면 '고치기'(이름 옆)·⋯ 메뉴 '이름·얼굴 바꾸기'·사진 연필(사진 바꾸기 창)에서 이름·등번호·얼굴 템플릿 사진·직접 넣은 사진
 - 여러 명: 설정 › 게임 설정의 '이름·얼굴 일괄 수정' 창. 구단·드래프트 대상·소속 없음·은퇴 선수 묶음, 표 안에서 이름 고치기, 얼굴 고르기, CSV/텍스트 내보내기·가져오기(미리보기 뒤 적용)
 - 얼굴 번호: 그 선수가 지금 쓰는 사진 묶음의 번호. 구단 소속 = FACE6 칸(국내·외국인·아시아쿼터 묶음은 face6Pool이 가른다, 구단 유니폼), 소속 없는 외국인 = FACE17 훈련복 칸,
   드래프트 대상(아마추어) = FACE21 칸(그 사진 묶음이 들어왔을 때만). 소속 없는 국내 선수·은퇴 선수는 템플릿 사진이 없다(직접 넣은 사진은 가능, 은퇴 선수는 이름만)
 - 배정은 얼굴 코드(77_assets_ui.js)의 저장 칸을 그대로 쓴다: G.f6(선수→칸)·G.f6r('구단:칸'→선수) · G.f17 · G.fam. 같은 구단에서 그 얼굴을 쓰던 선수는 다음 그리기에서 face6Idx가 다른 얼굴을 준다(20시즌 쉬는 얼굴 G.f6cd 규칙 그대로). 작은 그림은 faceCut(얼굴 주소)
 - 직접 넣은 사진(G.cimg 'p:id')은 이 기기 저장에만 있다. 대회 엔트리는 템플릿 얼굴(face6Src)만, 래더 덱은 사진 없이 올라가므로 서버로 가지 않는다
 - 능력·잠재력·나이·계약을 고치는 길은 없다 */
const COSM_PG=40, COSM_FACE_N=36;
/* 그 선수가 고를 수 있는 템플릿 사진 묶음: {k:'6'|'17'|'21', tid, L:[번호]} 또는 null */
function cosmFace(p){ if(!p||p.persona||p.id==null||!G||G.f6off||!G.players[p.id]||typeof FACE6==='undefined'||typeof face6Pool!=='function')return null;
  if(p.team!=null){ if(!FACE6.sheet||typeof f6T!=='function'||f6T(p.team)==null)return null; const res=new Set(); for(const k in G.f6s||{}){ const [t,i]=k.split(':'); if(G.f6s[k]&&t===String(p.team))res.add(+i); } /* 선수 출신 지도자가 쓰는 얼굴은 뺀다 */
    const L=new Set(face6Pool(p)),race=p.race&&cRaceKey(p.race);
    if(race)for(const i of portraitPresetPool(race))L.add(i);
    const picked=G.f6u?.[p.id]?G.f6?.[p.id]:null;
    if(picked!=null&&FACE6.ids[picked])L.add(picked);
    return {k:'6',tid:f6T(p.team),L:[...L].filter(i=>!res.has(i))}; }
  if(p.foreign){ if(typeof FACE17==='undefined'||!FACE17.ids)return null; const q=p.foreign==='아시아'?1:0; return {k:'17',L:FACE17.ids.map((x,i)=>i).filter(i=>FACE17.ids[i].q===q)}; }
  if(typeof FACE21!=='undefined'&&FACE21.ids&&FACE21.ids.length&&typeof amFaceOn==='function'&&amFaceOn(p))return {k:'21',L:FACE21.ids.map((x,i)=>i)};
  return null; }
const cosmIds=F=>F.k==='6'?FACE6.ids:F.k==='17'?FACE17.ids:FACE21.ids;
/* 지금 쓰는 얼굴 번호(그 묶음 기준). 아마추어 시절 사진·소속 없을 때 사진을 이어 쓰는 중이면 null */
function cosmFaceCur(p){ const F=cosmFace(p); if(!F)return null; try{
  const n=typeof portraitPresetSlot==='function'?portraitPresetSlot(p):null;
  if(n!=null)return F.k==='6'&&F.L.includes(n)?n:null;
  if(F.k==='6'&&G.f6u?.[p.id]&&G.f6?.[p.id]!=null)return G.f6[p.id];
  if(G.schoolFaces?.[p.amDep||p.id]!=null&&(F.k==='6'||F.k==='21'&&!portraitPicked(p)))return null;
  if(F.k==='6'){ if(typeof FACE21!=='undefined'&&G.fam&&G.fam[p.id])return null; if(p.foreign&&G.f17&&G.f17[p.id]!=null)return null; return face6Idx(p); }
  if(F.k==='17')return face17Idx(p); const a=amIdx(p); return a?a.c:null; }catch(e){ return null; } }
function cosmFaceErr(p,n){ const F=cosmFace(p); if(!F)return '이 선수는 고를 수 있는 템플릿 사진이 없습니다(직접 사진은 넣을 수 있음).'; n=+n; if(!Number.isInteger(n)||!F.L.includes(n))return `얼굴 번호 ${n}은(는) 이 선수에게 쓸 수 없습니다(이 선수 묶음 ${F.L.length}장: ${F.L[0]}~${F.L[F.L.length-1]} 중).`; return ''; }
/* 얼굴 번호 정하기(검사는 cosmFaceErr) */
function cosmSetFace(p,n){ const F=cosmFace(p); if(!F||cosmFaceErr(p,n))return false; n=+n;
  if(F.k==='6'){ G.f6=G.f6||{}; G.f6r=G.f6r||{}; const t=p.team, k=t+':'+n, prev=G.f6r[k]; if(prev!=null&&prev!==p.id)delete G.f6[prev]; /* 같은 구단에서 이 얼굴을 쓰던 선수는 다른 얼굴을 받는다 */
    const cur=G.f6[p.id]; if(cur!=null&&G.f6r[t+':'+cur]===p.id)delete G.f6r[t+':'+cur]; G.f6[p.id]=n; G.f6r[k]=p.id; (G.f6u=G.f6u||{})[p.id]=1; /* user-picked template wins over the school/amateur photo paths (cafe 12-02) */ if(G.f6cd)delete G.f6cd[k]; /* 사용자가 고르면 쉬는 중인 얼굴도 쓴다(배정과 같이 그 칸의 쉬는 기록을 지움). 밀려난 선수는 face6Idx가 쉬는 기간 규칙대로 새 얼굴을 고른다 */ if(G.fam)delete G.fam[p.id]; if(G.f17)delete G.f17[p.id]; }
  else if(F.k==='17'){
    (G.f17=G.f17||{})[p.id]=n;
    if(G.f6u)delete G.f6u[p.id];
  }
  else (G.fam=G.fam||{})[p.id]={k:'21',c:n};
  patchRecord('players',patchPlayerKey(p),{face:n}); patchImageSet('p:'+p.id,null);
  if(G.cimg)delete G.cimg['p:'+p.id]; if(G.cimgO)delete G.cimgO['p:'+p.id];
  return true; }
const COSM_F={cur:cosmFaceCur,err:cosmFaceErr,set:cosmSetFace};
/* 템플릿 사진 작은 그림(번호로). 못 그리면 null(번호만 보인다) */
function cosmThumb(F,n,p){ if(typeof faceCut!=='function')return null; try{ if(F.k==='6')return face6At(F.tid,n); if(F.k==='17')return faceCut({s:'f17',c:n,t:p?portraitAffiliation(p):null}); return p?faceCut(portraitAmAddress(p,n,portraitAffiliation(p))):null; }catch(e){ return null; } } /* 얼굴 주소 → 77_assets_ui.js faceCut(같은 자르기·캐시) */
function cosmOwn(p){ return !!(G.cimg?.['p:'+p.id]||patchImage('p:'+p.id)); }
/* 얼굴 고르기 칸(선수 화면 고치기 상자·사진 바꾸기 창·일괄 창 공용) */
/* cafe 12-10: who else already shows template face n (same club sheet for '6'; foreign/amateur picks by id). Read-only */
function cosmFaceUsers(F,p){ const U={}, put=(n,id)=>{ const q=G.players[id]; if(q&&id!==p.id&&U[n]==null)U[n]=q; };
  try{ if(F.k==='6'){ for(const k in G.f6r||{}){ const [t,n]=k.split(':'); if(t===String(p.team)){ const q=G.players[G.f6r[k]]; if(q&&q.team===p.team)put(+n,q.id); } } }
    else if(F.k==='17'){ for(const id in G.f17||{})put(+G.f17[id],+id); }
    else for(const id in G.fam||{}){ const a=G.fam[id]; if(a&&a.k==='21')put(+a.c,+id); } }catch(e){}
  return U; }
const cosmWho=q=>`${q.name}${q.team!=null?' · '+tname(q.team):''}`;
/* cafe 12-10: a click only selects; the preview shows now vs picked (and whose face it is) and 적용 applies */
function cosmFacePrev(p,F,cur,n,U){ const src=cosmThumb(F,n,p), q=U[n];
  const big=s=>s&&s!==F6WAIT?`<img src="${s}" alt="">`:`<span class="av ini">${n}</span>`;
  return `<div class="cosm-prev" role="group" aria-label="고른 얼굴 미리 보기"><div class="cosm-pv"><span>지금</span>${avImg(p,true)}</div><b class="cosm-arr" aria-hidden="true">→</b><div class="cosm-pv on"><span>고른 얼굴 ${n}번</span>${big(src)}</div><div class="cosm-pvt">${q?`<p class="small"><b>${esc(cosmWho(q))}</b> 선수가 쓰는 얼굴입니다.${F.k==='6'?' 적용하면 그 선수는 다른 얼굴로 바뀝니다.':' 적용하면 두 선수가 같은 얼굴을 씁니다.'}</p>`:'<p class="small muted">지금 아무도 쓰지 않는 얼굴입니다.</p>'}<div class="row"><button type="button" class="btn small primary" data-a="cosmFace" data-v="${p.id}:${n}">적용</button><button type="button" class="btn small" data-a="cosmFaceSel" data-v="${p.id}:">취소</button></div></div></div>`; }
function cosmFacePick(p,o){ o=o||{}; const F=cosmFace(p), own=cosmOwn(p), k='p:'+p.id;
  const up=o.noUp?'':`<div class="row cosm-up"><button type="button" class="btn small" data-a="phMenu" data-v="${k}">직접 사진 넣기</button>${own?`<button type="button" class="btn small" data-a="cimgDel" data-v="${k}">직접 넣은 사진 지우기</button>`:''}</div>`;
  if(!F)return `<div class="cosm-face"><p class="small muted">${p.team==null&&!p.prospect&&!p.foreign?'소속 구단이 없는 국내 선수는 템플릿 사진이 없습니다.':'이 선수가 고를 수 있는 템플릿 사진이 아직 없습니다.'}${own?' 지금은 직접 넣은 사진을 씁니다.':''}</p>${up}</div>`;
  const ids=cosmIds(F), cur=cosmFaceCur(p), age=p.age||25, more=(UI.cosmMore||{})[p.id]||COSM_FACE_N;
  /* cafe 12-17: templates of the player's race (explicit edit, else the base look) come first; by default only those are listed */
  const want=typeof faceRaceWant==='function'?faceRaceWant(p):'',same=i=>want&&faceRaceTag(F.k,i)===want?1:0,nSame=F.L.filter(same).length;
  const mixed=nSame>0&&nSame<F.L.length,all=!mixed||!!(UI.cosmRaceAll||{})[p.id],base=all?F.L:F.L.filter(i=>same(i)||i===cur);
  const L=base.slice().sort((a,b)=>(a===cur?-1:b===cur?1:0)||same(b)-same(a)||Math.abs((ids[a].a||age)-age)-Math.abs((ids[b].a||age)-age)||a-b), show=L.slice(0,more);
  const rn=CAST_RACES[want]||'',seg=mixed?`<div class="seg cosm-race" role="group" aria-label="얼굴 템플릿 범위"><button type="button" data-a="cosmRaceAll" data-v="${p.id}:0" class="${all?'':'on'}" aria-pressed="${!all}">${rn} ${nSame}장</button><button type="button" data-a="cosmRaceAll" data-v="${p.id}:1" class="${all?'on':''}" aria-pressed="${all}">전체 ${F.L.length}장</button></div>`:'';
  const shown=want&&!own&&typeof faceRaceShown==='function'?faceRaceShown(p):null,fix=shown&&shown.race&&shown.race!==want&&faceRaceBest(p,F,cosmFaceUsers(F,p))!=null;
  const fixH=fix?`<div class="cosm-race-fix" role="status"><p class="small">지금 얼굴은 <b>${CAST_RACES[shown.race]}</b> 템플릿이고, 인종 설정은 <b>${rn}</b>입니다.</p><button type="button" class="btn small" data-a="cosmRaceFix" data-v="${p.id}">인종에 맞게 얼굴 다시 고르기</button></div>`:'';
  const U=cosmFaceUsers(F,p), sel=UI.cosmSel&&UI.cosmSel.id===p.id&&F.L.includes(UI.cosmSel.n)&&UI.cosmSel.n!==cur?UI.cosmSel.n:null;
  const tiles=show.map(i=>{ const src=cosmThumb(F,i,p), q=U[i]; return `<button type="button" class="pe-face${i===cur?' on':''}${i===sel?' sel':''}${q?' used':''}" data-a="cosmFaceSel" data-v="${p.id}:${i}" title="얼굴 ${i}번 · 사진 나이 ${ids[i].a??'-'}세${q?` · 사용 중: ${esc(cosmWho(q))}`:''}" aria-label="얼굴 ${i}번${q?` · ${esc(cosmWho(q))} 사용 중`:''}"${i===cur||i===sel?' aria-pressed="true"':''}>${src&&src!==F6WAIT?`<img src="${src}" alt="" loading="lazy">`:`<span class="av ini">${i}</span>`}${q?'<em class="pe-used">사용 중</em>':''}<i>${i}</i></button>`; }).join('');
  return `<div class="cosm-face"><p class="small"><b>얼굴 템플릿</b> <span class="muted">${mixed&&!all?rn+' '+nSame:L.length}장 · ${mixed&&all?'같은 인종 먼저, 나이 가까운 순':'나이 가까운 순'} · 지금 ${cur!=null?cur+'번':portraitPresetSlot(p)!=null?'인종 설정에 맞춘 기본 사진':G.schoolFaces?.[p.amDep||p.id]!=null?'고교 사진':'아마추어·이전 사진'}${own?' · <b>직접 넣은 사진 사용 중</b>(템플릿을 고르면 지웁니다)':''}</span></p>${seg}${fixH}${sel!=null?cosmFacePrev(p,F,cur,sel,U):''}<div class="pe-faces">${tiles}</div>${L.length>show.length?`<button type="button" class="btn small" data-a="cosmMore" data-v="${p.id}">사진 더 보기 (${L.length-show.length}장 남음)</button>`:''}${up}${F.k==='6'?'<p class="small muted">같은 구단에서 그 얼굴을 쓰던 선수는 다른 얼굴로 바뀝니다.</p>':''}</div>`; }
/* 선수 화면의 고치기 상자: 이름·등번호·얼굴(능력·나이·계약은 바꾸지 않음) */
/* 고치기 상자 입력 중인 값(저장 전): 얼굴 고르기·오류 표시 등으로 다시 그려도 입력이 남게(외부 검수 11-17). 상자의 모든 입력칸(id)을 그대로 옮긴다 */
let _peGame,_peSlot,_peScope=0;
function pEditScope(){ if(_peGame!==G||_peSlot!==CUR_SLOT){_peGame=G;_peSlot=CUR_SLOT;_peScope++;} return _peScope; }
function pEditGrab(){ if(typeof document==='undefined')return; const scope=pEditScope(),b=document.querySelector('.pe-box[data-pid]'); if(!b||UI.pEdit==null||+b.dataset.pid!==UI.pEdit||+b.dataset.peScope!==scope)return; const v={}; b.querySelectorAll('input[id],select[id],textarea[id]').forEach(i=>{ v[i.id]=i.value; }); UI.pEditD={id:UI.pEdit,scope,v}; }
function pEditBox(p){ const scope=pEditScope(),e=UI.pEditErr, arch=!G.players[p.id]; pEditGrab(); const D=UI.pEditD&&UI.pEditD.id===p.id&&UI.pEditD.scope===scope?UI.pEditD.v:{};
  return `<div class="pe-box cosm-box" data-pid="${p.id}" data-pe-scope="${scope}"><label>이름<input id="pe-nm" maxlength="${COSM_NAME_MAX}" value="${esc(D['pe-nm']??p.name)}" autocomplete="off"></label>${!arch&&p.team!=null?`<label>등번호<input id="pe-no" inputmode="numeric" maxlength="2" value="${esc(D['pe-no']??String(jno(p)))}" autocomplete="off"></label>`:''}${arch?'':pEditMore(p,D)}<div class="row"><button class="btn small primary" data-a="pEditSave" data-v="${p.id}">저장</button><button class="btn small" data-a="pEditOpen" data-v="">닫기</button></div>${e?`<p class="small bad">${esc(e)}</p>`:''}
    ${arch?'':cosmFacePick(p)}${p.renamed&&p.renamed.length?`<p class="small muted">이전 이름: ${p.renamed.map(r=>esc(r.from)).join(', ')}</p>`:''}<p class="small muted">이름은 ${COSM_NAME_MAX}자까지. 기록·명단은 새 이름으로 보이고, 이미 나온 기사·소식 문장은 그대로 남습니다. 생일은 월·일만 바꿉니다(태어난 해는 나이와 함께 움직입니다). 고향을 바꾸면 고향 팀 선호도 새 고향을 따릅니다. 능력·나이·계약은 바꿀 수 없습니다. 여러 명은 설정 › 게임 설정의 ‘이름·얼굴 일괄 수정’에서 바꿉니다.</p></div>`; }
/* 사진 바꾸기 창(연필)에 넣는 템플릿 칸: 선수 키(p:id)일 때만 */
function cosmPhTpl(k){ const m=/^p:(\d+)$/.exec(String(k||'')); const p=m&&G&&G.players[+m[1]]; if(!p)return ''; const F=cosmFace(p); if(!F)return ''; return `<details class="pe-sec" open><summary>템플릿 사진 고르기</summary>${cosmFacePick(p,{noUp:true})}</details>`; }

/* ----- 일괄 창 ----- */
/* 구단 묶음은 리그 모든 구단(독립구단 고양 스톰·확장·이름 바꾼 구단 포함). 예전에는 독립구단(indie)을 빼 고양 스톰 선수를 고를 수 없었다(검수 11-17 #211) */
function cosmScopes(){ return [...G.teams.map(t=>['t:'+t.id,tshort(t.id)]),['pro','드래프트 대상'],['fa','소속 없음'],['arch','은퇴'],['all','전체']]; }
function cosmTeamTxt(p,arch){ return arch?'은퇴':p.prospect?'드래프트 대상':p.team!=null?tshort(p.team):p.foreign?'외국인 후보':'소속 없음'; }
function cosmList(sc){ const P=Object.values(G.players).filter(p=>!p.persona); let L;
  if(sc==='arch')L=Object.values(G.arch||{}).filter(a=>a&&a.id!=null&&!G.players[a.id]);
  else if(sc==='pro')L=P.filter(p=>p.prospect); else if(sc==='fa')L=P.filter(p=>p.team==null&&!p.prospect); else if(sc==='all')L=P;
  else { const tid=+String(sc).slice(2); L=P.filter(p=>p.team===tid); }
  const grp=p=>p.isP?0:p.pos==='C'?1:['1B','2B','3B','SS'].includes(p.pos)?2:3;
  L.sort((a,b)=>sc==='all'||sc==='arch'?String(a.name).localeCompare(String(b.name),'ko'):grp(a)-grp(b)||String(a.name).localeCompare(String(b.name),'ko'));
  return L; }
/* cafe 12-17: players in a list whose shown template is of another race than their setting, with the template each would get.
   Read-only plan; cosmRaceFixMany applies it. Photos taken earlier in the same plan count as used (no two players get the same pick) */
function cosmRaceFixPlan(L){ const out=[], taken={}; if(typeof faceRaceShown!=='function')return out;
  for(const q of L){ const p=G.players[q.id]; if(!p||cosmOwn(p))continue; const want=faceRaceWant(p), sh=want&&faceRaceShown(p); if(!sh||!sh.race||sh.race===want)continue;
    const F=cosmFace(p); if(!F)continue; const key=F.k==='6'?'6:'+p.team:F.k, U={...cosmFaceUsers(F,p),...(taken[key]||{})}, n=faceRaceBest(p,F,U); if(n==null)continue;
    (taken[key]=taken[key]||{})[n]=p; out.push({p,n}); }
  return out; }
function cosmRowsCsv(L){ return cosmCsv(L.map(p=>{ const arch=!G.players[p.id]; return {id:p.id,team:cosmTeamTxt(p,arch),name:p.name,face:arch?'':cosmFaceCur(p)??''}; })); }
function cosmSt(){ return UI.cosm=UI.cosm||{sc:'t:'+(G.user??(G.teams[0]||{}).id),pg:0,d:{}}; }
function cosmSheet(){ const S=cosmSt(), L=cosmList(S.sc), np=Math.max(1,Math.ceil(L.length/COSM_PG)); S.pg=Math.min(S.pg,np-1); const pageL=L.slice(S.pg*COSM_PG,(S.pg+1)*COSM_PG);
  const nCh=Object.keys(S.d).filter(id=>{ const t=cosmTarget(+id); return t&&cosmNameClean(S.d[id])!==t.o.name; }).length;
  const fp=S.face!=null&&G.players[S.face]?G.players[S.face]:null;
  const sel=`<label class="cosm-sel">묶음 <select data-cosm="sc">${cosmScopes().map(([v,l])=>`<option value="${v}"${S.sc===v?' selected':''}>${esc(l)}</option>`).join('')}</select></label><span class="small muted">${L.length}명</span>`;
  const row=p=>{ const arch=!G.players[p.id], v=S.d[p.id]!=null?S.d[p.id]:p.name, ch=cosmNameClean(v)!==p.name, F=arch?null:cosmFace(p), fc=arch?null:cosmFaceCur(p);
    const av=arch?'<span class="av ini">-</span>':avImg(p);
    return `<tr class="${ch?'ch':''}${fp&&fp.id===p.id?' on':''}"><td class="cosm-av">${arch?av:`<button type="button" class="cosm-avb" data-a="cosmPick" data-v="${p.id}" title="얼굴 고르기">${av}</button>`}</td><td><input class="cosm-nm" data-id="${p.id}" maxlength="${COSM_NAME_MAX}" value="${esc(v)}" aria-label="${esc(p.name)} 새 이름" autocomplete="off">${ch?`<span class="small muted cosm-was">지금 ${esc(p.name)}</span>`:''}</td><td class="small">${esc(cosmTeamTxt(p,arch))}${!arch&&p.team!=null?` · ${jno(p)}번`:''}<br><span class="muted">${esc(arch?(p.isP?'투수':POSK[p.pos]||p.pos||''):posLabel(p))}${p.age?` · ${p.age}세`:''}</span></td><td class="num small">${arch?'-':cosmOwn(p)?'직접 사진':fc!=null?fc+'번':F?'-':'없음'}</td><td class="num small muted">${p.id}</td></tr>`; };
  const pick=fp?`<div class="cosm-pick"><div class="row between"><b>${esc(fp.name)} 얼굴 고르기</b><button type="button" class="btn small" data-a="cosmPick" data-v="">닫기</button></div>${cosmFacePick(fp)}</div>`:'';
  const io=S.io?cosmIoHtml(S,L):'';
  return `<div class="scrim" data-a="cosmClose"><div class="sheet gut cosm-sheet" data-stop="1" role="dialog" aria-label="이름·얼굴 일괄 수정"><div class="sheet-head"><div><div class="eyebrow">게임 설정</div><h2 class="sec">이름·얼굴 일괄 수정</h2></div><button class="x" data-a="cosmClose" aria-label="닫기">×</button></div>
    <p class="small muted">이름과 얼굴 사진만 바꿉니다. 능력·나이·계약은 그대로이고, 래더·대회 덱에도 바꾼 이름이 실립니다. 직접 넣은 사진은 이 기기 저장에만 남고 서버로 보내지 않습니다.</p>
    <div class="row cosm-bar">${sel}<span class="cosm-sp"></span><button type="button" class="btn small" data-a="cosmBfOpen">사진 여러 장 넣기</button><input type="file" accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif" multiple data-cosmbf="1" hidden tabindex="-1" aria-hidden="true"><button type="button" class="btn small${S.io?' primary':''}" data-a="cosmIo">내보내기·가져오기</button>${(()=>{ const n=cosmRaceFixPlan(L).length; return n?`<button type="button" class="btn small" data-a="cosmRaceFixAll">인종에 맞게 얼굴 다시 고르기 (${n}명)</button>`:''; })()}</div>${cosmBfHtml(S,L)}
    ${S.msg?`<p class="small ${S.msgBad?'bad':'good'}" role="status" style="white-space:pre-line">${esc(S.msg)}</p>`:''}${io}${pick}
    <div class="tw cosm-tw"><table class="sqt cosm-t"><thead><tr><th>얼굴</th><th>이름</th><th>소속</th><th class="num">얼굴 번호</th><th class="num">id</th></tr></thead><tbody>${pageL.map(row).join('')||'<tr><td colspan="5" class="small muted">선수가 없습니다.</td></tr>'}</tbody></table></div>
    <div class="row cosm-foot">${np>1?`<button type="button" class="btn small" data-a="cosmPg" data-v="${S.pg-1}"${S.pg<=0?' disabled':''}>이전</button><span class="small">${S.pg+1} / ${np}</span><button type="button" class="btn small" data-a="cosmPg" data-v="${S.pg+1}"${S.pg>=np-1?' disabled':''}>다음</button>`:''}<span class="cosm-sp"></span><button type="button" class="btn small" data-a="cosmClose">닫기</button><button type="button" class="btn small primary" data-a="cosmSave"${nCh?'':' disabled'}>바꾼 이름 ${nCh}명 저장</button></div></div></div>`; }
function cosmIoHtml(S,L){ const pv=S.pv;
  const pvH=pv?`<div class="cosm-pv"><p class="small"><b>미리보기</b> · 바뀜 ${pv.chg.length}명 · 그대로 ${pv.same}줄 · 문제 ${pv.bad.length}줄</p>${pv.chg.length?`<div class="tw"><table class="sqt cosm-pvt"><thead><tr><th class="num">줄</th><th class="num">id</th><th>이름</th><th class="num">얼굴</th></tr></thead><tbody>${pv.chg.slice(0,200).map(x=>`<tr><td class="num">${x.line}</td><td class="num">${x.id}</td><td>${x.to!==x.from?`${esc(x.from)} → <b>${esc(x.to)}</b>`:esc(x.from)}</td><td class="num">${x.faceTo!=null?`${x.faceFrom??'-'} → <b>${x.faceTo}</b>`:'-'}</td></tr>`).join('')}</tbody></table></div>${pv.chg.length>200?`<p class="small muted">… 외 ${pv.chg.length-200}명</p>`:''}`:''}${pv.bad.length?`<details class="cosm-bad" open><summary class="small bad">적용하지 않는 줄 ${pv.bad.length}개</summary><ul class="small">${pv.bad.slice(0,100).map(b=>`<li>${b.line}줄: ${esc(b.why)}</li>`).join('')}</ul></details>`:''}<div class="row"><button type="button" class="btn small" data-a="cosmPvX">취소</button><button type="button" class="btn small primary" data-a="cosmApply"${pv.chg.length?'':' disabled'}>${pv.chg.length}명 적용</button></div></div>`:'';
  return `<div class="cosm-io"><div class="row"><b class="small">내보내기</b><button type="button" class="btn small" data-a="cosmExp" data-v="scope">지금 묶음 CSV 받기 (${L.length}명)</button><button type="button" class="btn small" data-a="cosmExp" data-v="all">전체 선수 CSV 받기</button><button type="button" class="btn small" data-a="cosmExp" data-v="text">지금 묶음을 아래 칸에</button></div>
    <p class="small muted">형식: id, 구단, 현재 이름, 새 이름, 얼굴 번호 (쉼표 또는 탭). '새 이름'과 '얼굴 번호'만 읽습니다. 비운 칸은 그대로 둡니다. 두 칸(id, 새 이름)이나 세 칸(id, 새 이름, 얼굴 번호)만 적어도 됩니다.</p>
    <textarea class="cosm-txt" data-cosm="txt" rows="5" placeholder="id,구단,현재 이름,새 이름,얼굴 번호">${esc(S.txt||'')}</textarea>
    <div class="row"><button type="button" class="btn small" data-a="cosmFile">파일 불러오기</button><input type="file" accept=".csv,.txt,.tsv,text/*" data-cosmfile="1" hidden tabindex="-1" aria-hidden="true"><button type="button" class="btn small primary" data-a="cosmPv">미리보기</button></div>${pvH}</div>`; }
/* 사진 여러 장 넣기(카페 12-06): 파일 이름(확장자 뺀)이 지금 묶음 선수 이름과 같으면 자동 연결(정확히 → 공백 무시), 나머지는 명단 순서 선택으로 연결.
   저장은 한 장 넣기(phApply)와 같다: 가운데(세로 사진은 위쪽 30%) 정사각형, IMG_OUT 크기, imgDown·imgEnc, G.cimg['p:id']. 파일은 이 기기 메모리에만 잠깐 둔다 */
const COSM_BF_MAX=30, COSM_BF_BYTES=25*1024*1024; let COSM_BF=[];
const cosmBfKey=n=>String(n||'').replace(/\.[^.]+$/,'').normalize('NFC').trim(), cosmBfLoose=n=>cosmBfKey(n).replace(/\s+/g,'');
function cosmBfMatch(files,L){ const ex=new Map(), lo=new Map(); for(const p of L){ if(!G.players[p.id])continue; const k=cosmBfKey(p.name); if(!ex.has(k))ex.set(k,p); const l=cosmBfLoose(p.name); if(!lo.has(l))lo.set(l,p); }
  const hit=[], un=[], used=new Set();
  for(const f of files){ const p=ex.get(cosmBfKey(f.name))||lo.get(cosmBfLoose(f.name)); if(p&&!used.has(p.id)){ used.add(p.id); hit.push({f,p}); } else un.push(f); }
  return {hit,un}; }
function cosmBfPut(f,p){ return new Promise(res=>{ const url=URL.createObjectURL(f), im=new Image(); const done=ok=>{ URL.revokeObjectURL(url); res(ok); };
  im.onload=()=>{ try{ const W0=im.naturalWidth, H0=im.naturalHeight; if(!W0||!H0)throw Error('size'); const O=IMG_OUT, side=Math.min(W0,H0), k=O/side, dw=W0*k, dh=H0*k, dx=-(dw-O)/2, dy=H0>W0?-(dh-O)*.3:-(dh-O)/2;
      const out=document.createElement('canvas'); out.width=out.height=O; const g=out.getContext('2d'); g.imageSmoothingQuality='high'; g.fillStyle='#0d1217'; g.fillRect(0,0,O,O);
      const d=imgDown(im,0,0,W0,H0,Math.max(dw,dh)); g.drawImage(d.src,d.x,d.y,d.w,d.h,dx,dy,dw,dh); const key='p:'+p.id; patchImageSet(key,null); (G.cimg=G.cimg||{})[key]=imgEnc(out); if(G.cimgO)delete G.cimgO[key]; done(true); }catch(e){ done(false); } };
  im.onerror=()=>done(false); try{ im.src=url; }catch(e){ done(false); } }); }
async function cosmBfRun(list){ const S=UI.cosm; if(!S)return; const files=[], skip=[]; for(const f of list){ if(typeof phBadType==='function'&&phBadType(f))skip.push(`${f.name}: 사진 파일이 아닙니다`); else if(f.size>COSM_BF_BYTES)skip.push(`${f.name}: ${Math.round(COSM_BF_BYTES/1048576)}MB를 넘어 건너뜁니다`); else files.push(f); }
  if(files.length>COSM_BF_MAX){ skip.push(`한 번에 ${COSM_BF_MAX}장까지입니다. ${files.length-COSM_BF_MAX}장은 건너뜁니다`); files.length=COSM_BF_MAX; }
  const m=cosmBfMatch(files,cosmList(S.sc)); let n=0; for(const x of m.hit){ if(await cosmBfPut(x.f,x.p))n++; else skip.push(`${x.f.name}: 읽지 못했습니다`); }
  COSM_BF=m.un; S.bf={pick:{},n,skip,done:m.hit.map(x=>x.p.id)}; if(n){ note('선수',`선수 사진 ${n}명을 넣었습니다.`); save(); render(); } if(UI.cosm)cosmRedraw(); }
function cosmBfSum(S){ const b=S.bf; return b?`${b.n}명 적용, ${COSM_BF.length}장 미지정`+(b.skip.length?` · 건너뜀 ${b.skip.length}장`:''):''; }
function cosmBfHtml(S,L){ const b=S.bf; if(!b)return ''; const pl=L.filter(p=>G.players[p.id]);
  const rows=COSM_BF.map((f,i)=>`<div class="cosm-bf-r"><span title="${esc(f.name)}">${esc(f.name)}</span><select data-cosmbfsel="${i}" aria-label="${esc(f.name)} 연결할 선수"><option value="">건너뜀</option>${pl.map(p=>`<option value="${p.id}"${String(b.pick[i])===String(p.id)?' selected':''}>${esc(p.name)}</option>`).join('')}</select></div>`).join('');
  return `<div class="cosm-bf" role="status"><div class="row"><b class="small">${esc(cosmBfSum(S))}</b>${COSM_BF.length?'<button type="button" class="btn small" data-a="cosmBfSeq">명단 순서로 채우기</button><button type="button" class="btn small primary" data-a="cosmBfApply">적용</button>':''}<button type="button" class="btn small" data-a="cosmBfX">닫기</button></div>${COSM_BF.length?`<div class="cosm-bf-l">${rows}</div>`:''}${b.skip.length?`<details><summary class="small bad">건너뛴 파일 ${b.skip.length}장</summary><ul class="small">${b.skip.slice(0,30).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`:''}</div>`; }
function cosmCard(){ if(!G||!G.players)return ''; return `<section class="card"><h2 class="sec">이름·얼굴 일괄 수정</h2><p class="${cfgNoteClass()}">모든 구단·드래프트 대상·은퇴 선수 이름과 얼굴 사진을 한꺼번에 바꿉니다. CSV로 내보내 고친 뒤 다시 가져올 수 있습니다(미리보기 뒤 적용). 능력·나이·계약은 바꾸지 않습니다.</p><div class="row"><button class="btn small" data-a="cosmOpen">일괄 수정 열기</button><button class="btn small" data-a="edrOpen" data-v="prof" title="구단 선수단의 이름·등번호·생일·키·몸무게·고향·학교를 한 표에서 고칩니다">선수 정보 표</button><button class="btn small" data-a="edrOpen" data-v="clubs" title="모든 구단 이름·약칭·색을 한 표에서 고칩니다">구단 표</button></div></section>`; }
function cosmDl(name,text){ try{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+text],{type:'text/csv;charset=utf-8'})); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); return true; }catch(e){ return false; } }
function cosmDraftGrab(){ const S=UI.cosm; if(!S)return; document.querySelectorAll('#sheet .cosm-nm').forEach(el=>{ const id=el.dataset.id, t=cosmTarget(+id); if(!t)return; if(el.value===t.o.name)delete S.d[id]; else S.d[id]=el.value; }); const tx=document.querySelector('#sheet .cosm-txt'); if(tx)S.txt=tx.value;
  }
function cosmRedraw(){ try{ renderSheet(); }catch(e){} }
Object.assign(A,{
  cosmOpen(v){ UI.cosm=null; const S=cosmSt(); if(v)S.sc=String(v); S.msg=''; closeSheets(); UI.cosm=S; renderSheet(); },
  cosmClose(v,el,e){ if(e&&el&&el.classList&&el.classList.contains('scrim')&&e.target&&e.target.closest&&e.target.closest('[data-stop]'))return; /* 창 안(입력칸·글자)을 누른 것은 닫지 않는다 */ UI.cosm=null; renderSheet(); render(); },
  cosmPg(v){ cosmDraftGrab(); UI.cosm.pg=Math.max(0,+v||0); cosmRedraw(); },
  cosmPick(v){ cosmDraftGrab(); UI.cosm.face=v===''||v==null?null:+v; cosmRedraw(); },
  cosmIo(){ cosmDraftGrab(); const S=UI.cosm; S.io=!S.io; S.pv=null; cosmRedraw(); },
  cosmMore(v){ UI.cosmMore=UI.cosmMore||{}; UI.cosmMore[v]=((UI.cosmMore[v])||COSM_FACE_N)+COSM_FACE_N*2; if(UI.cosm)cosmDraftGrab(); if(document.getElementById('phdlg')&&typeof phRefresh==='function')phRefresh(); cosmRedraw(); },
  cosmRaceAll(v){ const [id,on]=String(v).split(':'); if(UI.cosm)cosmDraftGrab(); pEditGrab(); (UI.cosmRaceAll=UI.cosmRaceAll||{})[id]=on==='1'; render(); cosmRedraw(); if(typeof phRefresh==='function')phRefresh(); },
  /* cafe 12-17: user-triggered re-pick of a race-matched template (pure choice, no RNG). Saved faces are never changed automatically */
  cosmRaceFix(v){ const p=G.players[+v], F=p&&cosmFace(p); if(!F)return; const n=faceRaceBest(p,F,cosmFaceUsers(F,p)); if(n==null){ toast('같은 인종의 템플릿 사진이 없습니다.'); return; }
    if(UI.cosm)cosmDraftGrab(); pEditGrab(); UI.cosmSel=null; cosmSetFace(p,n); save(); render(); cosmRedraw(); if(typeof phRefresh==='function')phRefresh(); toast(`${p.name} 얼굴을 ${n}번(${CAST_RACES[faceRaceWant(p)]})으로 바꿨습니다.`); },
  cosmRaceFixAll(){ cosmDraftGrab(); const S=UI.cosm, plan=cosmRaceFixPlan(cosmList(S.sc)); for(const x of plan)cosmSetFace(x.p,x.n);
    S.msgBad=false; S.msg=plan.length?`인종 설정과 다른 얼굴 ${plan.length}명을 같은 인종 템플릿으로 바꿨습니다.`:'바꿀 선수가 없습니다.'; if(plan.length){ note('선수',`선수 얼굴 ${plan.length}명을 인종 설정에 맞췄습니다.`); save(); render(); } cosmRedraw(); },
  cosmFaceSel(v){ const [a,b]=String(v).split(':'), id=+a, p=G.players[id]; if(!p)return; if(UI.cosm)cosmDraftGrab(); pEditGrab(); UI.cosmSel=b===''||b==null?null:{id,n:+b}; render(); cosmRedraw(); }, /* cafe 12-10: pick = select + preview; 적용 runs cosmFace */
  cosmFace(v){ const [id,n]=String(v).split(':').map(Number), p=G.players[id]; if(!p)return; const e=cosmFaceErr(p,n); if(e){ toast(e); return; } UI.cosmSel=null; if(UI.cosm)cosmDraftGrab(); pEditGrab(); /* 고치기 상자에 적던 이름·등번호는 남긴다 */
    cosmSetFace(p,n); save(); render(); cosmRedraw(); if(typeof phRefresh==='function')phRefresh(); },
  cosmSave(){ cosmDraftGrab(); const S=UI.cosm, L=Object.entries(S.d).map(([id,name])=>({id:+id,name})); const r=cosmRenameMany(L); S.msgBad=!!r.errs.length; S.msg=(r.n?`이름 ${r.n}명을 바꿨습니다.`:'바뀐 이름이 없습니다.')+(r.errs.length?'\n저장하지 못한 이름:\n'+r.errs.join('\n'):'');
    for(const x of L){ const t=cosmTarget(x.id); if(t&&cosmNameClean(x.name)===t.o.name)delete S.d[x.id]; } if(r.n){ note('선수',`선수 이름 ${r.n}명을 바꿨습니다.`); save(); render(); } cosmRedraw(); },
  cosmExp(v){ cosmDraftGrab(); const S=UI.cosm, L=v==='all'?[...cosmList('all',''),...cosmList('arch','')]:cosmList(S.sc), csv=cosmRowsCsv(L);
    if(v==='text'){ S.txt=csv; S.pv=null; cosmRedraw(); return; } const ok=cosmDl(`프런트야구_선수이름_${v==='all'?'전체':S.sc.replace(':','')}_${G.year}.csv`,csv); if(!ok){ S.txt=csv; } S.msg=ok?`${L.length}명 CSV를 내려받았습니다.`:'파일을 만들지 못해 아래 칸에 넣었습니다. 복사해 쓰세요.'; S.msgBad=!ok; cosmRedraw(); },
  cosmPv(){ cosmDraftGrab(); const S=UI.cosm, rows=cosmParse(S.txt||''); S.pv=rows.length?cosmPreview(rows,COSM_F):{chg:[],bad:[{line:0,why:'읽을 줄이 없습니다. id,새 이름 형식으로 적어 주세요.'}],same:0}; cosmRedraw(); },
  cosmBfOpen(){ const f=document.querySelector('#sheet [data-cosmbf]'); if(f)f.click(); },
  cosmBfX(){ cosmDraftGrab(); UI.cosm.bf=null; COSM_BF=[]; cosmRedraw(); },
  cosmBfSeq(){ cosmDraftGrab(); const S=UI.cosm; if(!S.bf)return; const free=cosmList(S.sc).filter(p=>G.players[p.id]), taken=new Set([...Object.values(S.bf.pick),...(S.bf.done||[])].map(String)); const q=free.filter(p=>!taken.has(String(p.id))); let j=0; COSM_BF.forEach((f,i)=>{ if(!S.bf.pick[i]&&q[j])S.bf.pick[i]=q[j++].id; }); cosmRedraw(); },
  cosmBfApply(){ cosmDraftGrab(); const S=UI.cosm; if(!S.bf)return; const jobs=[], seen=new Set(), left=[]; COSM_BF.forEach((f,i)=>{ const id=S.bf.pick[i], p=id?G.players[+id]:null; if(p&&!seen.has(p.id)){ seen.add(p.id); jobs.push({f,p}); } else left.push(f); });
    if(!jobs.length){ toast('연결할 선수를 고르세요.'); return; } (async()=>{ let n=0; const skip=S.bf.skip.slice(); for(const x of jobs){ if(await cosmBfPut(x.f,x.p))n++; else skip.push(`${x.f.name}: 읽지 못했습니다`); }
      COSM_BF=left; S.bf={pick:{},n:(S.bf.n||0)+n,skip,done:[...(S.bf.done||[]),...jobs.map(x=>x.p.id)]}; if(n){ note('선수',`선수 사진 ${n}명을 넣었습니다.`); save(); render(); } if(UI.cosm)cosmRedraw(); })(); },
  cosmFile(){ const f=document.querySelector('#sheet [data-cosmfile]'); if(f)f.click(); }, /* 파일 고르기: 키보드(Enter·Space)로도 열린다(외부 검수 11-17) */
  cosmPvX(){ cosmDraftGrab(); UI.cosm.pv=null; cosmRedraw(); },
  cosmApply(){ cosmDraftGrab(); const S=UI.cosm; if(!S.pv)return; const pv=cosmPreview(cosmParse(S.txt||''),COSM_F); /* 미리보기 뒤 화면에서 바꾼 것까지 다시 확인 */ const r=cosmApply(pv,COSM_F);
    S.pv=null; S.msgBad=!!r.errs.length; S.msg=`가져오기: 이름 ${r.names}명 · 얼굴 ${r.faces}명을 바꿨습니다.`+(pv.bad.length?` 적용하지 않은 줄 ${pv.bad.length}개.`:'')+(r.errs.length?'\n'+r.errs.join('\n'):''); if(r.names||r.faces){ note('선수',`이름·얼굴 가져오기: 이름 ${r.names}명 · 얼굴 ${r.faces}명`); save(); render(); } cosmRedraw(); } });
if(typeof document!=='undefined'){
  document.addEventListener('change',e=>{ const el=e.target; if(!el||!el.dataset||!UI.cosm)return;
    if(el.dataset.cosm==='sc'){ cosmDraftGrab(); UI.cosm.sc=el.value; UI.cosm.pg=0; UI.cosm.face=null; cosmRedraw(); }
    else if(el.dataset.cosmbf){ const L=[...(el.files||[])]; try{ el.value=''; }catch(x){} if(L.length){ cosmDraftGrab(); cosmBfRun(L); } }
    else if(el.dataset.cosmbfsel!=null){ if(UI.cosm.bf)UI.cosm.bf.pick[el.dataset.cosmbfsel]=el.value; }
    else if(el.dataset.cosmfile){ const f=el.files&&el.files[0]; if(!f)return; const r=new FileReader(); r.onload=()=>{ if(!UI.cosm)return; const t=String(r.result||'').replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n'); UI.cosm.txt=t; const tx=document.querySelector('#sheet .cosm-txt'); if(tx)tx.value=t; /* 칸에 먼저 넣는다: cosmPv의 cosmDraftGrab이 칸 값을 읽어 파일 내용을 옛 칸 값으로 덮던 문제(외부 검수 11-17) */ el.value=''; A.cosmPv(); }; r.onerror=()=>{ UI.cosm.msg='파일을 읽지 못했습니다.'; UI.cosm.msgBad=true; cosmRedraw(); }; r.readAsText(f); } });
  document.addEventListener('input',e=>{ const el=e.target; if(!UI.cosm||!el||!el.classList)return; if(el.classList.contains('cosm-nm')){ const t=cosmTarget(+el.dataset.id); if(t){ if(el.value===t.o.name)delete UI.cosm.d[el.dataset.id]; else UI.cosm.d[el.dataset.id]=el.value; } const tr=el.closest('tr'); if(tr&&t)tr.classList.toggle('ch',cosmNameClean(el.value)!==t.o.name); const b=document.querySelector('#sheet [data-a="cosmSave"]'); if(b){ const n=Object.keys(UI.cosm.d).filter(id=>{ const q=cosmTarget(+id); return q&&cosmNameClean(UI.cosm.d[id])!==q.o.name; }).length; b.disabled=!n; b.textContent=`바꾼 이름 ${n}명 저장`; } } else if(el.classList.contains('cosm-txt'))UI.cosm.txt=el.value; });
}

/* 생일(월·일)·고향 칸(22c_cosmetic cosmSetBd·cosmSetHome) */
function pEditMore(p,D){ const b=bdOf(p), hw=cosmHomeWhy(p), ar=D['pe-ar']??areaOf(p)??'', sc=D['pe-sc']??homeSchool(p)??'';
  const bd=!b?'':`<label>생일<span class="pe-bd"><input id="pe-bm" inputmode="numeric" maxlength="2" value="${esc(D['pe-bm']??String(b.m))}" aria-label="생일 월" autocomplete="off">월 <input id="pe-bdd" inputmode="numeric" maxlength="2" value="${esc(D['pe-bdd']??String(b.d))}" aria-label="생일 일" autocomplete="off">일</span></label>`;
  const home=hw?(p.foreign?'':`<p class="small muted">${esc(hw)}</p>`):`<label>고향<select id="pe-ar">${ar===''?'<option value="" selected>고르기</option>':''}${AREA.map(a=>`<option value="${esc(a.k)}"${a.k===ar?' selected':''}>${esc(a.k)}</option>`).join('')}</select></label><label>출신 학교<input id="pe-sc" maxlength="14" value="${esc(sc)}" autocomplete="off"></label>`;
  const bo=G.players[p.id]?bodyOf(p):null, body=!bo?'':`<label>키·몸무게<span class="pe-bd"><input id="pe-ht" inputmode="numeric" maxlength="3" value="${esc(D['pe-ht']??String(bo.ht))}" aria-label="키" autocomplete="off">cm <input id="pe-wt" inputmode="numeric" maxlength="3" value="${esc(D['pe-wt']??String(bo.wt))}" aria-label="몸무게" autocomplete="off">kg</span></label>`;
  const preset=cRaceKey(D['pe-race']??p.race);
  const race=!bo?'':`<label>인종 (기본 얼굴·경기 외형)<select id="pe-race">
    <option value="">기본 · ${CAST_RACES[cBaseRace(p)]}</option>
    ${Object.entries(CAST_RACES).map(([v,name])=>`<option value="${v}"${preset===v?' selected':''}>${name}</option>`).join('')}
  </select></label>`;
  const hint=race&&(cosmOwn(p)||portraitPicked(p))?'<p class="small muted">직접 넣거나 선택한 사진이 우선입니다. 인종 설정은 경기 외형에 적용됩니다.</p>':'';
  return bd+body+race+home+hint; }
