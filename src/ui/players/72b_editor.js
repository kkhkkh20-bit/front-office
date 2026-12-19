/* ===== In-game editor screens (owner 12-06, phase 1; engine 22f_editor) =====
 - Entry: player page '편집' (next to 고치기) and 설정 › 게임 설정 › 규칙 '에디터' card (team grid, club, edit log). Hidden while edrWhy() (어려움) is non-empty.
 - First open in a save shows a confirm explaining that an edited save can never go to the ladder (G.cfg.edrAck; confirming alone does not taint the save).
 - One sheet (#sheet, UI.edr = {v:'p'|'grid'|'team'|'log', id, tid, g:'B'|'P', msg, bad}). Rating inputs are on the display scale (dv); unchanged inputs are not sent,
   changed ones are converted back to the internal 20-80 value (edrUnDv) and go through edrPlayer/edrGrid/edrTeam (clamp, log, sticky flag). The sheet scrolls inside (no PC page scroll). */
const EDR_BK=['con','pow','eye','spd','def','vit'], EDR_PK=['stf','ctl','sta'];
function edrUnDv(v){ v=+v; if(!Number.isFinite(v))return NaN; if(dv20())return clamp(v-50+DV_K,20,80); const C=FrontOfficeCore; let lo=20,hi=80; if(v<=C.dvRaw(lo))return lo; if(v>=C.dvRaw(hi))return hi; for(let i=0;i<40;i++){ const m=(lo+hi)/2; if(C.dvRaw(m)<v)lo=m; else hi=m; } return Math.round((lo+hi)/2*10)/10; }
const edrDvS=x=>String(dv(x));
// One pencil opens the same window from a profile or toolbar. The player's table row is in Tools.
function edrBtn(p){
  if(!p||!G||!G.players[p.id]||edrLockWhy())return '';
  return `<button class="pe-b edr-b" data-a="edrOpen" data-v="pp:${p.id}" title="이 선수의 능력·계약·소속 편집">✎ 편집</button>`;
}
function edrLogHtml(n){ const L=Array.isArray(G.editLog)?G.editLog:[]; if(!L.length)return '<p class="small muted">아직 편집 기록이 없습니다.</p>'; return `<ol class="edr-log sch-raw">${L.slice(0,n||L.length).map(x=>`<li><span class="ticker">${String(x.y).slice(2)}년 ${typeof dsh==='function'?dsh(x.d):x.d}</span> ${x.k==='cosm'?'<em class="muted">(편집 표시 없음)</em> ':''}${esc(x.t)}</li>`).join('')}</ol>`; }
function edrStatus(){ const e=G&&G.edited; if(!e)return '<p class="small">이 저장은 편집 기록이 없습니다. 래더 등록·프런트컵 신청을 할 수 있습니다.</p>'; if(typeof editorUsed==='function'&&!editorUsed(G))return '<p class="small">로스터 파일로 시작하며 적용한 편집만 있습니다. 참가 규칙을 지키면 래더 등록·프런트컵 신청을 할 수 있지만, 여기서 능력·계약·명단을 고치면 할 수 없습니다.</p>'; /* owner 12-16 */ return `<p class="small bad">이 저장은 ${e.y?e.y+'년 ':''}${typeof dsh==='function'&&e.d!=null?dsh(e.d)+'에 ':''}처음 편집했습니다(편집 ${e.n|0}회). ${esc(typeof editedBlock==='function'&&editedBlock()||EDITED_MSG)}</p>`; }
function edrCard(){ if(!G||!G.players)return ''; const why=edrWhy();
  return `<section class="card edr-card"><h2 class="sec">에디터</h2><button class="btn small" data-a="edrOpen" data-v="patch">패치 파일</button>${why?`<p class="small muted">${esc(why)}</p>`:`<p class="${cfgNoteClass()}">선수 능력·잠재력·나이·포지션·계약(연봉·기간·옵션·외국인 재계약 연차)·소속과 구단 재정(자금·세 예산·구단주 신뢰·모기업 지원·티켓 가격)을 직접 바꿉니다. 쉬움·보통에서 능력·계약·재정 등을 고치면 편집 표시가 붙습니다. 선수단 파일에서 변경을 적용해도 편집 표시가 붙습니다. 꾸미기 화면에서 이름과 외형만 바꾸면 래더 참가 자격을 유지합니다.</p><div class="row edr-cbtn"><button class="btn small" data-a="edrOpen" data-v="grid">선수 능력 표</button><button class="btn small" data-a="edrOpen" data-v="team">구단 편집</button><button class="btn small" data-a="edrOpen" data-v="log">편집 기록</button></div>`}${edrStatus()}${G.editLog&&G.editLog.length?`<details class="mfold"><summary>최근 편집 ${Math.min(5,G.editLog.length)}건</summary>${edrLogHtml(5)}</details>`:''}</section>`; }
/* views that open on every difficulty without the first-use confirm (owner 12-13 roster-edit: profile/club identity never marks the save) */
const EDR_FREE=['patch','prof','clubs','sch','ovl','db']; /* 12-19 stage e: 'db' 번호 목록·점검 is read-only (72y_uid_db) */ /* cafe 12-17: school names are display-only, so they open at every difficulty like 구단 표 */
function edrSt(){ return UI.edr||(UI.edr={v:'home',tid:G.user,g:'B',msg:'',bad:false}); }
// Validation and apply results must remain visible when optional help is hidden.
const edrMsgH=S=>S.msg?`<div class="small ${S.bad?'bad':'good'} edr-msg sch-raw" role="status">${esc(S.msg)}</div>`:'';
const edrSel=(attr,cur,opts)=>`<select data-edr="${attr}">${opts.map(([v,l])=>`<option value="${esc(String(v))}"${String(v)===String(cur)?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
function edrAckView(){ return `<div class="edr-ack"><p><b>능력·계약 등을 고친 저장은 래더에 등록할 수 없습니다.</b></p><ul class="small"><li>선수단 파일에서 변경을 적용하거나 능력·잠재력·나이·포지션·계약·소속·구단 재정을 실제로 바꾸면 그때부터 이 저장에 편집 표시가 붙고, 이 표시는 지울 수 없습니다.</li><li>편집 표시가 붙은 저장은 래더 등록·자동 참가·프런트컵 신청을 할 수 없고, 서버도 거절합니다. 파일·코드로 옮기거나 가져와도 표시는 그대로 따라갑니다.</li><li>개별 화면에서 이름·구단 이름·색이나 우리 구단 티켓 가격만 바꾸면 래더 참가 자격을 유지합니다. 난이도를 어려움으로 올리면 에디터는 닫힙니다.</li></ul><div class="row edr-foot"><button class="btn primary" data-a="edrAck">알겠습니다, 에디터 열기</button><button class="btn" data-a="edrClose">닫기</button></div></div>`; }
/* contract section (phase 2, owner 12-08): domestic salary / multi-year / years left / club option / opt-out / service years; foreign salary / last season / re-sign years. Cap lines show the rule state now */
const edrNumIn=(k,v,l,extra)=>`<label>${l}<input data-edr="${k}" inputmode="numeric" value="${v}" data-o="${v}" autocomplete="off"${extra||''}></label>`;
function edrCapLine(p){ const tid=p.team; let t='';
  try{ if(p.foreign==='용병'){ const f=fYBInfo(tid,foreignOf(tid),sponSeason()); t=`외국인 3명 총액 ${money(f.tot)} / 한도 ${money(f.cap)}(재계약 연차 가산 포함)`; }
    else if(p.foreign==='아시아')t=`아시아쿼터 상한 ${money(asiaReCap(p))}`;
    else { const ci=capInfo(tid); t=`구단 연봉 총액 ${money(ci.pay)} / 샐러리캡 ${money(ci.cap)}`; } }catch(e){}
  const W=edrCapWarn(p); return `<p class="small muted keep edr-wide">${esc(t)}</p>${W.map(w=>`<p class="small bad keep edr-wide">${esc(w)}</p>`).join('')}`; }
function edrCtView(p){ if(p.team==null)return '<p class="small muted">소속 구단이 없어 계약은 고칠 수 없습니다.</p>';
  const sal=edrNumIn('sal',p.sal||0,'연봉(백만 원)');
  if(p.foreign){ const b=edrFBase(p), e=edrFEnd(p);
    return sal+`<label>계약 마지막 시즌${edrSel('fEnd',e,[b,b+1,b+2].map(y=>[y,y+'년'+(y>b?' (다년)':'')]))}</label>`+edrNumIn('rsy',p.rsy||0,'재계약 연차(년)')+edrCapLine(p); }
  const multi=!!p.faC, co=p.cOpt&&!p.cOpt.used?p.cOpt.y:0;
  return sal+`<label class="chk"><input type="checkbox" data-edr="multi" data-o="${multi?1:0}"${multi?' checked':''}>다년 계약</label>`+edrNumIn('yrs',p.yrs||0,'남은 계약(년)')
    +`<label>구단 옵션${edrSel('copt',co,[0,1,2,3].map(y=>[y,y?y+'년':'없음']))}</label>`+(p.pOut&&!p.pOut.used?`<label class="chk"><input type="checkbox" data-edr="poutOff">옵트아웃 조항 삭제(${p.pOut.y}시즌 뒤)</label>`:'')
    +edrNumIn('svc',p.svc||0,`FA 등록 연수(자격 ${faSvc(p)}년)`)+edrCapLine(p); }
/* 12-10 injury section: proneness, current injury (recover / days left), chronic part flags, history records to delete */
function edrInjView(p){ const H=edrInjHistory(p); const g=injGlass(p);
  const parts=[...new Set([...injChronicParts(p),...H.filter(h=>h.d!=null&&!injPartInferred(h)).map(h=>injPartOf(h,p))].filter(x=>x&&x!=='몸'))], other=edrInjParts().filter(x=>!parts.includes(x));
  const cur=(p.injOut||0)>0?`<label class="chk"><input type="checkbox" data-edr="injClear">부상 회복(${esc(injNow(p))})</label>${edrNumIn('injDays',p.injOut,'남은 부상 기간(일)')}`:p.pain?`<label class="chk"><input type="checkbox" data-edr="injClear">부상 회복(${esc(edrInjState(p))})</label>`:'<span class="small muted">지금 다친 곳 없음</span>';
  const dg=durGrade(p.inj??.14);
  const chr=`<fieldset class="edr-subs edr-chr"><legend>만성 부위</legend>${parts.map(pt=>`<label class="chk"><input type="checkbox" data-edr-chr="${esc(pt)}" data-o="${injChronic(p,pt)?1:0}"${injChronic(p,pt)?' checked':''}>${esc(pt)}</label>`).join('')||'<span class="small muted">기록된 부위 없음</span>'}<label>다른 부위 만성 지정<select data-edr="chrAdd" data-o=""><option value="">고르지 않음</option>${other.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select></label></fieldset>`;
  const L=[...H].reverse().slice(0,40);
  const hist=`<div class="edr-ih">${L.map(h=>`<label class="chk"><input type="checkbox" data-edr-del="${esc(String(h.id))}">${esc(`${h.y??''}년 ${h.k?injName(h.k):'부상'} · ${h.days||0}일 · ${injPartOf(h,p)}${injPartInferred(h)?'(추정)':''}${h.chr?' · 만성':''}${h.edrActive?' · 치료 중':''}`)}</label>`).join('')||'<span class="small muted">부상 기록이 없습니다.</span>'}</div>${H.length>L.length?`<p class="small muted">최근 ${L.length}건만 보입니다.</p>`:''}`;
  return `<h3 class="edr-h">부상 ${g.lv?`<span class="pill ${g.lv>=2?'bad':'warn'}">${INJ_GLASS_L[g.lv]}</span>`:''}</h3><div class="edr-grid2">${edrNumIn('inj',edrInjV(p),`부상 체질(${EDR_INJ_MIN}~${EDR_INJ_MAX}, 지금 ${dg[0]})`)}${cur}</div>${chr}<p class="small muted edr-wide">부상 체질은 낮을수록 튼튼합니다(보통 14 안팎, 24 넘으면 잔부상 체질). 지울 부상 기록에 표시하면 재발 위험·만성 판정·유리몸 평가에서 빠집니다.</p>${hist}`; }
function edrPView(S){ const p=G.players[S.id]; if(!p)return '<p class="small muted">선수를 찾을 수 없습니다.</p>';
  const K=p.isP?EDR_PK:EDR_BK, rk=K.filter(k=>p.r&&p.r[k]!=null);
  const rat=rk.map(k=>`<label>${esc(EDR_RL[k]||k)}<input data-edr="r.${k}" inputmode="numeric" value="${edrDvS(p.r[k])}" data-o="${edrDvS(p.r[k])}" autocomplete="off"></label>`).join('')+`<label>잠재력<input data-edr="pot" inputmode="numeric" value="${edrDvS(p.pot||20)}" data-o="${edrDvS(p.pot||20)}" autocomplete="off"></label>`;
  const subs=p.isP?'':`<fieldset class="edr-subs"><legend>가능 포지션</legend>${POS_F.filter(k=>k!==p.pos).map(k=>`<label class="chk"><input type="checkbox" data-edr-sub="${k}"${subsOf(p).includes(k)?' checked':''}>${esc(POSK[k]||k)}</label>`).join('')}</fieldset>`;
  const ct=edrCtView(p);
  const mvWhy=edrMoveWhy(p,p.team==null?G.user:null)||'';
  const mv=`<div class="edr-mv row">${edrSel('to',p.team==null?'fa':p.team,[['fa','소속 없음(자유계약)'],...G.teams.map(t=>[t.id,tfull(t)])])}<button class="btn small" data-a="edrMove" data-v="${p.id}">소속 옮기기</button></div>${p.foreign||p.prospect?`<p class="small muted">${esc(mvWhy)}</p>`:''}`;
  return `<div class="edr-p"><div class="edr-who"><span class="edr-photo"></span><div><b>${esc(p.name)}</b><span class="small muted">${esc(p.team!=null?tfull(p.team):'소속 없음')} · ${esc(posLabel(p))} · OVR ${dv(ovr(p))}</span></div></div>
    <div class="edr-grid2"><label>이름<input data-edr="name" maxlength="${typeof COSM_NAME_MAX!=='undefined'?COSM_NAME_MAX:12}" value="${esc(p.name)}" data-o="${esc(p.name)}" autocomplete="off"></label><label>나이<input data-edr="age" inputmode="numeric" value="${p.age}" data-o="${p.age}" autocomplete="off"></label>${p.foreign?`<label>국적<input data-edr="nat" maxlength="12" value="${esc(p.nat||'')}" data-o="${esc(p.nat||'')}" autocomplete="off"></label>`:p.prospect?'':`<label>출신 학교<input data-edr="school" maxlength="20" value="${esc(p.school||'')}" data-o="${esc(p.school||'')}" placeholder="예: 별마루고" autocomplete="off"></label><label>고향<select data-edr="home" data-o="${esc(areaOf(p)||'')}">${(AREA_K.includes(areaOf(p))?AREA_K:['',...AREA_K]).map(v=>`<option value="${esc(v)}"${(areaOf(p)||'')===v?' selected':''}>${esc(v||'-')}</option>`).join('')}</select></label><label>학력<select data-edr="edu" data-o="${p.college?'대졸':'고졸'}">${['고졸','대졸'].map(v=>`<option${(p.college?'대졸':'고졸')===v?' selected':''}>${v}</option>`).join('')}</select></label>`}
    <label>던지는 손${edrSel('th',p.th,EDR_TH.map(x=>[x,x]))}</label>${p.isP?`<label>투구 유형${edrSel('dl',DELIVERY_LABEL[pitchDelivery(p)],Object.values(DELIVERY_LABEL).map(x=>[x,x]))}</label>`:''}${p.isP?'':`<label>치는 손${edrSel('bt',p.bt,EDR_BT.map(x=>[x,x]))}</label><label>주 포지션${edrSel('pos',p.pos,EDR_POS.map(k=>[k,POSK[k]||k]))}</label>`}
    <label>사기<input data-edr="mor" inputmode="numeric" value="${Math.round(p.mor??50)}" data-o="${Math.round(p.mor??50)}" autocomplete="off"></label></div>
    ${subs}<h3 class="edr-h">능력치 <span class="small muted">(${dv20()?'20-80':'100점'} 표기, ${edrDvS(20)}~${edrDvS(80)})</span></h3><div class="edr-grid2 edr-rat">${rat}</div>${p.tw&&p.tw.r?`<h3 class="edr-h">${p.isP?'타자':'투수'} 능력치 <span class="small muted">(투타겸업·이도류의 다른 쪽)</span></h3><div class="edr-grid2 edr-rat">${(p.isP?EDR_BK:EDR_PK).filter(k=>p.tw.r[k]!=null).map(k=>`<label>${esc(EDR_RL[k]||k)}<input data-edr="twr.${k}" inputmode="numeric" value="${edrDvS(p.tw.r[k])}" data-o="${edrDvS(p.tw.r[k])}" autocomplete="off"></label>`).join('')}<label>잠재력<input data-edr="twpot" inputmode="numeric" value="${edrDvS(p.tw.pot||20)}" data-o="${edrDvS(p.tw.pot||20)}" autocomplete="off"></label></div>`:''}
    ${edrInjView(p)}${typeof affEditorH==='function'?affEditorH(p):''}
    <h3 class="edr-h">계약</h3><div class="edr-grid2">${ct}</div>
    <h3 class="edr-h">소속</h3>${mv}</div>`; }
function edrGridView(S){ const tid=S.tid??G.user, g=S.g==='P'?'P':'B', K=g==='P'?EDR_PK:EDR_BK;
  const L=Object.values(G.players).filter(p=>p.team===tid&&!!p.isP===(g==='P')&&p.r).sort((a,b)=>ovr(b)-ovr(a));
  const row=p=>`<tr data-id="${p.id}"><td class="edr-nm"><button class="lnk" data-a="edrOpen" data-v="p:${p.id}">${esc(p.name)}</button><span class="small muted">${esc(p.isP?(p.role||'P'):(POSK[p.pos]||p.pos))} · ${p.age}세</span></td>${K.map(k=>p.r[k]==null?'<td>-</td>':`<td><input class="edr-n" data-k="${k}" inputmode="numeric" value="${edrDvS(p.r[k])}" data-o="${edrDvS(p.r[k])}" aria-label="${esc(p.name)} ${esc(EDR_RL[k]||k)}" autocomplete="off"></td>`).join('')}<td><input class="edr-n" data-k="pot" inputmode="numeric" value="${edrDvS(p.pot||20)}" data-o="${edrDvS(p.pot||20)}" aria-label="${esc(p.name)} 잠재력" autocomplete="off"></td><td class="num">${dv(ovr(p))}</td></tr>`;
  return `<div class="row edr-bar">${edrSel('gt',tid,G.teams.map(t=>[t.id,tfull(t)]))}<div class="chips">${[['B','타자'],['P','투수']].map(([v,l])=>`<button data-a="edrG" data-v="${v}" class="${g===v?'on':''}">${l}</button>`).join('')}</div><span class="small muted">${L.length}명 · ${dv20()?'20-80':'100점'} 표기</span></div>
    <div class="edr-tw"><table class="tbl edr-t"><thead><tr><th>선수</th>${K.map(k=>`<th>${esc(EDR_RL[k]||k)}</th>`).join('')}<th>잠재력</th><th>종합</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></div>`; }
function edrTeamView(S){ const tid=S.tid??G.user, t=G.teams[tid]; const P=tpal(t), b3=typeof b3Of==='function'?b3Of(tid):null;
  const col=(k,i,l)=>`<label>${l}<input type="color" data-edr="${k}" value="${esc(String((t.logo&&t.logo[k])||P[i]).toLowerCase())}" data-o="${esc(String((t.logo&&t.logo[k])||P[i]).toLowerCase())}"></label>`;
  const num=(k,v,l)=>`<label>${l}<input data-edr="${k}" inputmode="numeric" value="${Math.round(v)}" data-o="${Math.round(v)}" autocomplete="off"></label>`;
  return `<div class="row edr-bar">${edrSel('tt',tid,G.teams.map(x=>[x.id,tfull(x)]))}</div>
    <h3 class="edr-h">이름·색 <span class="small muted">(편집 표시 없음)</span></h3><div class="edr-grid2"><label>별칭<input data-edr="nick" maxlength="10" value="${esc(t.nick)}" data-o="${esc(t.nick)}" autocomplete="off"></label><label>표시 이름<input data-edr="disp" maxlength="14" value="${esc(t.disp||'')}" data-o="${esc(t.disp||'')}" autocomplete="off"></label><label>약칭<input data-edr="abbr" maxlength="6" value="${esc(t.abbr||'')}" data-o="${esc(t.abbr||'')}" autocomplete="off"></label>${col('c1',0,'주색')}${col('c2',1,'보조색')}${col('c3',2,'바탕색')}</div>
    <h3 class="edr-h">돈 <span class="small muted">(백만 원)</span></h3><div class="edr-grid2">${num('cash',t.cash||0,'구단 자금')}${b3?num('sign',b3Left(tid,'s'),'영입 예산 남은 금액')+num('pay',b3Left(tid,'p'),'연봉 예산 남은 금액')+num('ops',b3Left(tid,'o'),'운영비 남은 금액'):'<span class="small muted">올해 예산이 아직 없습니다.</span>'}</div>
    <h3 class="edr-h">구단주·모기업·티켓</h3><div class="edr-grid2">${num('trust',t.trust??50,'구단주 신뢰(0~100)')}${t.indie?'<span class="small muted">독립 구단: 모기업 지원 없음</span>':num('sup',ownershipSupportPct(t,sponSeason()),'모기업 지원 수준(%)')}${edrPriceSel(t)}</div>${edrClubMoneyView(tid,t,num)}`; }
/* owner 12-12: the rest of the club money for any club, plus club presets and undo */
/* 영구결번 (cafe 12-12): list with lift buttons + add row; club-history numbers are view-only */
function edrRetNoView(tid){ const L=edrRetNoList(tid);
  return `<div class="edr-rn">${L.length?L.map(r=>`<span class="chip">${r.no}번 ${esc(r.name||'')}${r.lore?' <span class="edt-g">구단 역사</span>':` <button class="btn dense" data-a="edrRnDel" data-v="${tid}:${r.no}" aria-label="${r.no}번 영구결번 해제">해제</button>`}</span>`).join(''):'<span class="edt-g">아직 없습니다.</span>'}</div>
    <div class="row edr-rn-add"><label>번호<input data-rn="no" inputmode="numeric" maxlength="2" autocomplete="off"></label><label>선수 이름<input data-rn="name" maxlength="14" autocomplete="off"></label><button class="btn dense" data-a="edrRnAdd" data-v="${tid}">영구결번 지정</button></div>
    <span class="edt-g">지정한 번호는 이 구단 선수가 더는 달 수 없고, 지금 단 선수는 다른 번호로 바뀝니다. 구단 지정 결번(10년 2명) 한도와는 따로입니다.</span>`; }
function edrClubMoneyView(tid,t,num){ const M=edrClubMoney(tid), gl=G.goals&&G.goals.y===G.year&&tid===G.user&&!G.unemp?G.goals:null, FS=M.fac, last=edrStack()[0];
  const hint=s=>`<span class="edt-g">${s}</span>`;
  return `<h3 class="edr-h">빚·스폰서·구단주 목표</h3><div class="edr-grid2">
    <div>${num('debt',M.debt,'빚(백만 원)')}${hint('줄이거나 0으로 갚아 없앨 수만 있습니다. 빚이 있으면 매년 이자를 냅니다.')}</div>
    <div>${num('tpop',M.tpop,'구단 인기·팬층(0~160)')}${hint('100이 보통. 관중·스폰서 가치·상품 판매에 영향을 줍니다.')}</div>
    ${(()=>{ const ov=ownershipView(tid)||{}, s0=G.ownership&&G.ownership.clubs[tid], hp=s0?s0.parent.health:ownershipParent(t).health;
      return `<div><label>${t.indie?'투자사':'모기업'} 이름<input data-edr="pName" maxlength="20" value="${esc(ov.parent||'')}" data-o="${esc(ov.parent||'')}" autocomplete="off"></label>${hint('뉴스·구단 정보에 나오는 이름입니다. 2~20자.')}</div>
    <div>${num('pHealth',hp,(t.indie?'투자사':'모기업')+' 재무 건전성(20~95)')}${hint('낮으면(60 이하) 매각·경영 위기 사건이, 높으면(50 이상) 다른 구단 인수 사건이 생길 수 있습니다.')}</div>`; })()}
    <div>${num('sponX',M.sponX,'스폰서 수입 배율(%)')}${hint(`${EDR_SPONX[0]}~${EDR_SPONX[1]}%. 올해 스폰서 수입 ${M.spon!=null?money(M.spon):'-'}에 곱합니다.`)}</div>
    ${(()=>{ const B=bossPeek(tid), txt=(k,v,l,m)=>`<label>${l}<input data-edr="${k}" maxlength="${m}" value="${esc(String(v??""))}" data-o="${esc(String(v??""))}" autocomplete="off"></label>`; /* cafe 12-16: owner and CEO name (cosmetic) and age */
      return `<div>${txt("oName",B.own.name,"구단주 이름",10)}${num("oAge",B.own.age,"구단주 나이")}</div>${B.ceo&&!B.ceo.self?`<div>${txt("cName",B.ceo.name,"대표이사 이름",10)}${num("cAge",B.ceo.age,"대표이사 나이")}</div>`:""}`; })()}
    <div><label>구단주 성향<select data-edr="owner" data-o="${esc(t.owner||'')}">${Object.entries(OWNER).map(([k,o])=>`<option value="${k}"${k===t.owner?' selected':''}>${esc(o.label)}</option>`).join('')}</select></label>${hint('구단주 평가에서 성적·수익·인기 중 무엇을 무겁게 보는지 정합니다.')}</div>
    ${gl?`<div>${num('gRank',gl.rank,'올해 순위 목표')}${num('gFan',gl.fan,'팬 여론 목표')}${hint('구단주 월간·시즌 평가의 기준입니다.')}</div>`:''}
    <div class="edr-money-ro"><b>샐러리캡 여유 ${money(M.room)}</b>${hint(`올해 상한 ${money(M.cap)} − 국내 선수 연봉 ${money(M.pay)}. 선수 연봉을 고치면 바뀝니다.`)}</div></div>
    <h3 class="edr-h">시설 단계</h3>${FS?`<div class="edr-grid2">${FACK.map(k=>`<div>${num('fac.'+k,facLvN(FS.it[k],k),`${FACI[k].l}(0~${facMax(k)})`)}${hint(esc(FACI[k].d||''))}</div>`).join('')}</div>`:hint('이 구단의 시설 정보가 아직 없습니다.')}
    <h3 class="edr-h">영구결번</h3>${edrRetNoView(tid)}
    <h3 class="edr-h">구단 설정</h3><div class="row edr-pre"><button class="btn" data-a="edrClubPresetA" data-v="even">${EDR_CPRESETS.even}</button><button class="btn" data-a="edrClubPresetA" data-v="boost">${esc(tnick(tid))} ${EDR_CPRESETS.boost}</button><button class="btn" data-a="edrClubPresetA" data-v="cut">${esc(tnick(tid))} ${EDR_CPRESETS.cut}</button>${edrAgeBtn()}${last?`<button class="btn" data-a="edrUndoA">되돌리기: ${esc(last.label)}</button>`:''}</div>
    ${hint('전력 평준화: 모든 구단 능력치를 리그 평균 쪽으로 절반 당깁니다. 약팀 보강·전력 감소: 이 구단 선수 능력치를 평균 +3·−3 합니다. 되돌리기는 게임을 다시 불러오기 전까지 쓸 수 있습니다.')}`; }
/* 학교 이름 (cafe 12-16): pick a school, type a display name (edrSchName); blank or 원래 이름 reverts. .sch-raw keeps original names in this view. */
function edrSchView(S){ const L=edrSchList(); if(!L.some(x=>x.n===S.sch))S.sch=L.length?L[0].n:''; const cur=L.find(x=>x.n===S.sch), ren=L.filter(x=>x.to);
  const opt=x=>`<option value="${esc(x.n)}"${x.n===S.sch?' selected':''}>${esc(x.n)}${x.to?' → '+esc(x.to):''}</option>`;
  const grp=c=>AREA.map(a=>{ const xs=L.filter(x=>x.c===c&&x.area===a.k); return xs.length?`<optgroup label="${c?'대학':'고교'} · ${esc(a.k)}">${xs.map(opt).join('')}</optgroup>`:''; }).join('');
  return `<div class="sch-raw edr-sch"><h3 class="edr-h">학교 이름${hq('화면에 보이는 이름만 바뀝니다. 선수 출신교·1차 지명 권역·학교 인맥 같은 규칙은 원래 학교 그대로입니다. 편집 표시가 붙지 않습니다.','학교 이름')}</h3>
    <div class="edr-grid2"><label>학교<select data-edr="schPick">${grp(0)}${grp(1)}</select></label><label>새 이름(2~12자)<input data-edr="schTo" maxlength="12" autocomplete="off" value="${esc(cur?cur.to:'')}" placeholder="${esc(cur?cur.n:'')}"></label></div>
    <div class="row edr-pre"><button class="btn primary" data-a="edrSchSet">이름 바꾸기</button>${cur&&cur.to?`<button class="btn" data-a="edrSchSet" data-v="${esc(cur.n)}">원래 이름으로</button>`:''}</div>
    ${cur?edrSchLogoView(cur.n):''}
    <h3 class="edr-h">바꾼 학교 ${ren.length}곳</h3>${ren.length?`<ul class="edr-sch-l">${ren.map(x=>`<li><span>${esc(x.n)} → <b>${esc(x.to)}</b></span><button class="btn dense" data-a="edrSchSet" data-v="${esc(x.n)}">되돌리기</button></li>`).join('')}</ul>`:'<p class="small">아직 바꾼 학교가 없습니다.</p>'}${(()=>{ const lg=L.filter(x=>x.lg); return lg.length?`<h3 class="edr-h">로고를 바꾼 학교 ${lg.length}곳</h3><ul class="edr-sch-l">${lg.map(x=>`<li><span>${schBadge(x.n,24)}${esc(x.n)}</span><button class="btn dense" data-a="edrSchLgReset" data-v="${esc(x.n)}">원래 로고로</button></li>`).join('')}</ul>`:''; })()}${edrKeepRow()}</div>`; }
/* cafe 12-18 (다다고): edits stay in this save; a 내 로스터 copy carries them into a new game (one help line on both pages) */
const EDR_KEEP_TIP='고친 학교·해외 구단의 이름과 로고는 이 저장에만 남습니다. 새 게임에서도 쓰려면 쉬움·보통 난이도에서 에디터 › 엑셀로 고치기 › 선수 정보 파일(고칠 범위: 리그 전체)의 ‘내 로스터에 사본 저장’을 누른 뒤, 새 게임 › 로스터 모드에서 그 로스터를 고르세요. 진행 중인 다른 저장에는 파일 받기 › 내 로스터에서 ‘학교 이름·로고’와 ‘해외 구단명·선수·경력’을 골라 가져옵니다.';
const edrKeepRow=()=>`<div class="row edr-pre edr-keep"><span>새 게임에서도 쓰기</span>${hq(EDR_KEEP_TIP,'새 게임에서도 쓰기')}</div>`;
/* 학교 로고 (cafe 12-17): the club logo picker (상징·주색·보조색·바탕색·글자·이미지) for the picked school; edrSchLogo saves it. */
function edrSchLogoView(n){ return edrLogoEd({L0:schLogoOf(n),pal:schLogoPal(n),code:schLogoCode(n,schLogoOf(n)),badge:schBadge(n,56),src:o=>schLogoSrc(n,30,o),id:n,a:'edrSchLg',d:'schlg',title:'학교 로고',
  help:'프로 구단 로고처럼 상징·색·글자를 고르거나 이미지를 올립니다. 드래프트·학교 화면·선수 정보·유니폼처럼 이 학교 로고가 나오는 곳이 모두 바뀝니다. 편집 표시가 붙지 않습니다.'}); }
/* Shared logo picker (school and overseas club logos, cafe 12-17). o.a = action prefix (a, aImg, aReset); o.d = data attribute for colours/letters/upload. */
function edrLogoEd(o){ const L0=o.L0, L=L0||{}, P=o.pal, up=!!L.img, cur=L.emb||'글자';
  return `<h3 class="edr-h">${esc(o.title)}${hq(o.help,o.title)}</h3>
    <div class="lg-ed edr-sch-lg"><div class="row wrapr">${o.badge}<span class="small">${up?'올린 이미지를 로고로 씁니다. 상징을 고르려면 이미지를 지우세요.':L0?'바꾼 로고를 씁니다. 원래 로고로 버튼으로 언제든 되돌립니다.':'지금은 원래 로고입니다. 상징·색·글자를 고르면 바로 바뀝니다.'}</span></div>
    <div class="lg-emb" role="group" aria-label="${esc(o.title)} 상징">${LOGO_EMB.map(k=>{ const src=o.src({emb:k,img:null}); return `<button class="lg-e${L0&&!up&&cur===k?' on':''}" data-a="${o.a}" data-v="${esc(k)}" title="${esc(k)}"><img src="${src}" width="30" height="30" alt="" aria-hidden="true"><i>${esc(k)}</i></button>`; }).join('')}</div>
    <div class="row wrapr lg-col"><label>주색 <input type="color" data-${o.d}="c1" value="${P[0]}"></label><label>보조색 <input type="color" data-${o.d}="c2" value="${P[1]}"></label><label>바탕색 <input type="color" data-${o.d}="c3" value="${P[2]}"></label><label>글자 <input type="text" data-${o.d}="code" value="${esc(o.code)}" maxlength="3" style="width:4.5em" aria-label="로고 글자(한글·영문·숫자 3자)" autocomplete="off"></label></div>
    <div class="row wrapr lg-col"><label class="btn">이미지 올리기<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-${o.d}img="1" hidden></label>${up?`<button class="btn" data-a="${o.a}Img">이미지 지우기</button>`:''}${L0?`<button class="btn" data-a="${o.a}Reset" data-v="${esc(o.id)}">원래 로고로</button>`:''}</div></div>`; }
/* 해외 구단 이름·로고 (cafe 12-17 김응삼): pick an overseas league club; edrOvlName saves 구단명·별칭·약칭·구장명 (G.rsIntl),
   the shared logo picker saves the logo through edrOvlLogo (G.ovLogo). */
function edrOvlNameView(cur){ const e=ovlExtOf(G,cur.lg,cur.c)||{}, base=OVL_C[cur.lg][cur.c], disp=G.rsIntl?.clubs?.[cur.lg]?.[cur.c]||'';
  const f=(k,l,n,v,ph)=>`<label>${l}<input data-edr="${k}" maxlength="${n}" autocomplete="off" value="${esc(v)}" placeholder="${esc(ph)}"></label>`;
  return `<h3 class="edr-h">구단 이름${hq('화면에 보이는 이름만 바뀝니다. 해외 리그 순위표·구단 화면·선수 정보·스카우트의 해외 구단 교류에 함께 나옵니다. 구단명을 비우면 도시와 별칭을, 약칭을 비우면 구단명의 마지막 단어를 씁니다. 같은 리그에 같은 이름이나 약칭은 쓸 수 없습니다. 편집 표시가 붙지 않습니다.','구단 이름')}</h3>
    <div class="edr-grid2">${f('ovlDisp','구단명(48자)',48,disp,base[0]+' '+(e.nick||base[1]))}${f('ovlNick','별칭(10자)',10,e.nick||'',base[1])}${f('ovlAbbr','약칭(6자)',6,e.abbr||'',ovlNick(cur.lg,cur.c))}${f('ovlStad','구장명(16자)',16,e.stad||'','없음')}</div>
    <div class="row edr-pre"><button class="btn primary" data-a="edrOvlNm">이름 바꾸기</button>${cur.ren?`<button class="btn" data-a="edrOvlNmReset" data-v="${esc(cur.k)}">원래 이름으로</button>`:''}</div>`; }
function edrOvlView(S){ const L=edrOvlList(); if(!L.some(x=>x.k===S.ovl))S.ovl=L.length?L[0].k:''; const cur=L.find(x=>x.k===S.ovl), done=L.filter(x=>x.lgo), ren=L.filter(x=>x.ren);
  const grp=Object.keys(OVL_C).map(lg=>`<optgroup label="${esc(OVL_LBL[lg]||lg)}">${L.filter(x=>x.lg===lg).map(x=>`<option value="${esc(x.k)}"${x.k===S.ovl?' selected':''}>${esc(x.n)}${x.ren?' · 이름 바꿈':''}${x.lgo?' · 로고 바꿈':''}</option>`).join('')}</optgroup>`).join('');
  const lo=cur&&ovLogoOf(cur.lg,cur.c);
  return `<div class="edr-sch"><div class="edr-grid2"><label>해외 구단<select data-edr="ovlPick">${grp}</select></label></div>
    ${cur?edrOvlNameView(cur):''}
    ${cur?edrLogoEd({L0:lo,pal:ovLogoPal(cur.lg,cur.c),code:ovLogoCode(cur.lg,cur.c,lo),badge:ovBadge(cur.lg,cur.c,56),src:o=>ovLogoSrc(cur.lg,cur.c,30,o),id:cur.k,a:'edrOvlLg',d:'ovllg',title:'해외 구단 로고',
      help:'해외 리그 구단 로고를 상징·색·글자로 고르거나 이미지를 올립니다. 해외 리그 순위표·구단 화면·선수 정보·스카우트의 해외 구단 교류처럼 이 구단 배지가 나오는 곳이 모두 바뀝니다. 편집 표시가 붙지 않습니다.'}):''}
    ${ren.length?`<h3 class="edr-h">이름을 바꾼 해외 구단 ${ren.length}곳</h3><ul class="edr-sch-l">${ren.map(x=>`<li><span>${esc(x.n0)} → <b>${esc(x.n)}</b> <span class="small">${esc(x.lg0)}</span></span><button class="btn dense" data-a="edrOvlNmReset" data-v="${esc(x.k)}">되돌리기</button></li>`).join('')}</ul>`:''}
    ${done.length?`<h3 class="edr-h">로고를 바꾼 해외 구단 ${done.length}곳</h3><ul class="edr-sch-l">${done.map(x=>`<li><span>${ovBadge(x.lg,x.c,24)}${esc(x.n)} <span class="small">${esc(x.lg0)}</span></span><button class="btn dense" data-a="edrOvlLgReset" data-v="${esc(x.k)}">원래 로고로</button></li>`).join('')}</ul>`:''}${edrKeepRow()}</div>`; }
function edrPriceSel(t){ const cur=t.stad?t.stad.price:1; return `<label>티켓 가격<select data-edr="price" data-o="${cur}">${PRICE.map((x,i)=>`<option value="${i}"${i===cur?' selected':''}>${esc(x.l)}</option>`).join('')}</select></label>`; }
/* hard games: only the display-only pages stay reachable (cafe 12-17: 학교 이름 could not be found on 어려움) */
function edrFreeNav(S){ return `<nav class="subtabs edr-nav" aria-label="에디터">${[['clubs','구단 표'],['sch','학교 이름·로고'],['ovl','해외 구단 이름·로고']].map(([v,l])=>`<button data-a="edrOpen" data-v="${v}" class="${S.v===v?'on':''}"${S.v===v?' aria-current="page"':''}>${l}</button>`).join('')}</nav>`; }
function edrSheet(){ const S=edrSt(); const ack=!!(G.cfg&&G.cfg.edrAck), why=edrWhy();
  /* roster-easy 12-12: home cards + 더 보기 replace the nine-tab row (72g_editor_easy) */
  const xl=S.v==='excel'||S.v==='bulk', free=EDR_FREE.includes(S.v)&&S.v!=='patch';
  const body=S.v==='patch'?patchEditorView(S):free?(S.v==='prof'?prfView(S):S.v==='sch'?edrSchView(S):S.v==='ovl'?edrOvlView(S):S.v==='db'?uidDbView(S):clbView(S)):why?`<p class="small bad">${esc(why)}</p>`:!ack?edrAckView():S.v==='rs'?rsRestartView(S):S.v==='home'?edrHomeView():S.v==='more'?edrMoreView(S):S.v==='tbl'?edtView(S):S.v==='trade'?edtrView(S):S.v==='wiz'?wzView(S):S.v==='p'?edrPView(S):S.v==='team'?edrTeamView(S):S.v==='sch'?edrSchView(S):S.v==='log'?`${edrStatus()}${edrLogHtml()}`:S.v==='photo'?pbView(S):xl?edrXlHead(S)+(S.v==='excel'?exlView(S):exlBulkView(S)):S.v==='staff'?patchStaffView(S):S.v==='identity'?patchClubView(S):edrGridView(S);
  const apply=free?(S.v==='prof'?prfFoot(S):S.v==='sch'||S.v==='ovl'||S.v==='db'?'':clbFoot(S)):why||!ack?'':S.v==='tbl'?edtFoot(S):['p','grid','team'].includes(S.v)?`<div class="row edr-foot"><button class="btn primary" data-a="edrApply">바꾼 값 적용</button><span class="small muted">바꾼 칸만 적용합니다. 범위를 넘는 값은 가장 가까운 값으로 맞춥니다.</span></div>`:'';
  return `<div class="scrim" data-a="edrClose"><div class="sheet gut edr-sheet" data-stop="1" role="dialog" aria-modal="true" aria-label="에디터"><div class="sheet-head"><div><div class="eyebrow">${S.v==='patch'?'파일 불러오기·내보내기':free?'에디터 · 모든 난이도':'에디터 · 쉬움·보통 난이도 전용'}</div><h2 class="sec">${free?esc(S.v==='prof'?'선수 정보 표':S.v==='sch'?'학교 이름·로고':S.v==='ovl'?'해외 구단 이름·로고':S.v==='db'?'번호 목록·점검':'구단 표'):'에디터'}</h2></div><button class="x" data-a="edrClose" aria-label="닫기">×</button></div>
    ${ack&&!why?edrNav(S):why&&G.cfg&&G.cfg.hard?edrFreeNav(S):''}${edrMsgH(S)}<div class="edr-body">${body}</div>${apply}</div></div>`; }
// The original forms keep pending values only in native controls. A background
// render (including a completed save) must not replace an unchanged form.
const EDR_FORMS=new WeakMap();
function edrRenderSheet(el){
  const S=UI.edr, html=edrSheet();
  if(!['p','team','grid'].includes(S.v)){ el.innerHTML=html; return; }
  const key=[S.v,S.tid,S.id,S.g].join(':'), msg=edrMsgH(S), base=msg?html.replace(msg,''):html;
  let old=EDR_FORMS.get(el.firstElementChild);
  if(old&&old.game===G&&old.state===S&&old.key===key&&old.base===base){
    if(old.msg!==msg){
      el.querySelector('.edr-msg')?.remove();
      if(msg)el.querySelector('.edr-body')?.insertAdjacentHTML('beforebegin',msg);
      old.msg=msg;
    }
  }else{
    el.innerHTML=html;
    old={game:G,state:S,key,msg,base};
    EDR_FORMS.set(el.firstElementChild,old);
  }
  // A late portrait replaces its placeholder without invalidating a native input.
  const slot=S.v==='p'&&el.querySelector('.edr-who .edr-photo');
  if(slot){
    const face=avImg(G.players[S.id]);
    if(old.face!==face){ slot.innerHTML=face; old.face=face; }
  }
}
const edrQ=s=>document.querySelector('#sheet '+s);
/* changed value of [data-edr=k] or undefined */
function edrVal(k){ const el=edrQ(`[data-edr="${k}"]`); if(!el)return undefined; if(el.type==='checkbox')return el.checked||undefined; return el.value!==(el.dataset.o??el.value)?el.value:undefined; }
function edrRedraw(){ try{ renderSheet(); }catch(e){} }
function edrSay(r,okMsg){ const S=edrSt(); S.bad=!!r.err||!!(r.warn&&r.warn.length); S.msg=r.err||(okMsg+(r.warn&&r.warn.length?'\n주의: '+r.warn.join('\n주의: '):'')); if(!r.err&&(r.n||r.txt)){ save(); render(); } edrRedraw(); }
Object.assign(A,{
  edrRnAdd(v){ const q=k=>edrQ(`[data-rn="${k}"]`); const r=edrRetNo(+v,{no:q('no')?q('no').value:'',name:q('name')?q('name').value:''}); edrSay(r.err?r:{n:1,txt:r.txt},r.txt||''); },
  edrRnDel(v){ const [tid,no]=String(v).split(':').map(Number); const r=edrRetNo(tid,{del:no}); edrSay(r.err?r:{n:1,txt:r.txt},r.txt||''); },

  edrOpen(v){ if(edrWhy()&&!EDR_FREE.includes(v)){ if(G.cfg&&G.cfg.hard&&(v==null||v===''||v==='home'||v==='more'))v='clubs'; else { toast(edrWhy()); return; } } /* hard: the editor button opens the display-only pages (cafe 12-17) */ const s=String(v||'home'); if(s.startsWith('pp:')&&typeof A.edrPP==='function'){ A.edrPP(+s.slice(3)); return; } /* owner 12-12: player editor = modal over the player sheet (72i) */ const S=edrSt(); const keep=UI.edr; if(UI.sheet!=null||UI.menu)closeSheets(); UI.edr=keep||S; const E=UI.edr; E.msg=''; E.bad=false;
    if(s.startsWith('p:')){ E.v='p'; E.id=+s.slice(2); const p=G.players[E.id]; if(p&&p.team!=null)E.tid=p.team; }
    else if(s.startsWith('tbl:')){ /* pencil shortcut: that player's row in the table */ const p=G.players[+s.slice(4)]; E.v='tbl'; if(p&&(p.team!=null||isFree(p))){ const T=edtSt(E), to=p.team??EDT_FA; if(T.tid!==to&&edtCount(T.pend)){ E.msg='표에 적용하지 않은 칸이 있어 그 구단 표를 그대로 열었습니다. 적용하거나 되돌린 뒤 다시 눌러 주세요.'; E.bad=true; } else { T.tid=to; T.g=p.isP?'P':'B'; T.focus=p.id; T.hit=p.id; } } }
    else if(s==='xl'){ E.v='bulk'; const t=E.tb&&E.tb.tid; if(E.bulkTid==null||(t!=null&&t!==EDT_FA))E.bulkTid=t!=null&&t!==EDT_FA?t:E.tid??G.user; }
    else if(s==='wiz'){ E.v='wiz'; E.wz=null; }
    else E.v=['home','more','tbl','trade','grid','team','log','excel','bulk','photo','rs','staff','identity','sch','patch',...EDR_FREE].includes(s)?s:'home'; if(E.tid==null||!G.teams[E.tid])E.tid=G.user; renderSheet();
    if(E.v==='tbl'&&E.tb&&E.tb.focus!=null){ const id=E.tb.focus; E.tb.focus=null; const row=document.querySelector(`#sheet [data-row="${id}"]`); if(row){ try{ row.scrollIntoView({block:'center'}); }catch(e){} row.classList.add('edt-hit'); const c=row.querySelector('[data-tc]'); if(c)c.focus({preventScroll:true}); } }
    if(E.v==='excel'&&G.cfg?.edrAck)exlLoad().then(codec=>{if(!codec&&!E.msg&&!E.exlPreview)exlMessage(E,EXL_FALLBACK,true);}); },
  edrClose(v,el,e){ if(e&&el&&el.classList&&el.classList.contains('scrim')&&e.target&&e.target.closest&&e.target.closest('[data-stop]'))return; const ret=UI.edr&&UI.edr.ret; UI.edr=null; if(ret&&ret.sheet!=null&&G.players[ret.sheet])UI.sheet=ret.sheet; /* top-bar lock: back to the player sheet it was opened from */ renderSheet(); render(); },
  edrAck(){ G.cfg=G.cfg||{}; G.cfg.edrAck=true; save(); edrRedraw(); if(edrSt().v==='excel')exlLoad(); },
  edrG(v){ edrSt().g=v==='P'?'P':'B'; edrRedraw(); },
  edrSchLg(v){ const n=edrSt().sch, r=edrSchLogo(n,{emb:v}); edrSay(r,r.n?'적용했습니다: '+r.txt:'바뀐 값이 없습니다.'); },
  edrSchLgImg(){ const n=edrSt().sch, r=edrSchLogo(n,{img:null}); edrSay(r,r.n?'로고 이미지를 지웠습니다.':'바뀐 값이 없습니다.'); },
  edrSchLgReset(v){ const n=v||edrSt().sch, r=edrSchLogo(n,null); edrSay(r,r.n?'원래 로고로 되돌렸습니다.':'바뀐 값이 없습니다.'); },
  edrOvlLg(v){ const k=edrSt().ovl, r=edrOvlLogo(k,{emb:v}); edrSay(r,r.n?'적용했습니다: '+r.txt:'바뀐 값이 없습니다.'); },
  edrOvlLgImg(){ const k=edrSt().ovl, r=edrOvlLogo(k,{img:null}); edrSay(r,r.n?'로고 이미지를 지웠습니다.':'바뀐 값이 없습니다.'); },
  edrOvlNm(){ const k=edrSt().ovl, P={}; for(const [f,a] of [['disp','ovlDisp'],['nick','ovlNick'],['abbr','ovlAbbr'],['stad','ovlStad']]){ const el=edrQ(`[data-edr="${a}"]`); if(el)P[f]=el.value; } const r=edrOvlName(k,P); edrSay(r,r.n?'적용했습니다: '+r.txt:'바뀐 값이 없습니다.'); },
  edrOvlNmReset(v){ const r=edrOvlName(v||edrSt().ovl,null); edrSay(r,r.n?'원래 이름으로 되돌렸습니다.':'바뀐 값이 없습니다.'); },
  edrOvlLgReset(v){ const k=v||edrSt().ovl, r=edrOvlLogo(k,null); edrSay(r,r.n?'원래 로고로 되돌렸습니다.':'바뀐 값이 없습니다.'); },
  ovlLogoEdit(v){ A.edrOpen('ovl'); if(UI.edr&&UI.edr.v==='ovl'){ UI.edr.ovl=String(v); renderSheet(); } }, /* overseas club page → editor logo page with that club picked */
  edrSchSet(v){ const S=edrSt(), n=v||S.sch, el=edrQ('[data-edr="schTo"]'), to=v?'':(el?el.value:''); const r=edrSchName(n,to); edrSay(r,r.n?'적용했습니다: '+r.txt:'바뀐 값이 없습니다.'); },
  edrMove(v){ const el=edrQ('[data-edr="to"]'); if(!el)return; const r=edrMove(+v,el.value); edrSay(r,r.txt?'옮겼습니다: '+r.txt:''); },
  edrApply(){ const S=edrSt(); let r={err:'',n:0};
    if(S.v==='p'){ const p=G.players[S.id]; if(!p)return; const P={}; const nm=edrVal('name'); if(nm!==undefined)P.name=nm; for(const k of ['nat','school','home','edu']){ const x=edrVal(k); if(x!==undefined)P[k]=k==='school'&&!String(x).trim()?'없음':x; } /* 국적·출신 학교·학력 (cafe 12-12) */
      for(const k of ['age','mor','sal','yrs','svc','rsy']){ const x=edrVal(k); if(x!==undefined)P[k]=x; } for(const k of ['th','bt','pos']){ const el=edrQ(`[data-edr="${k}"]`); if(el&&el.value!==p[k])P[k]=el.value; } { const el=edrQ('[data-edr="dl"]'); if(el&&p.isP&&el.value!==DELIVERY_LABEL[pitchDelivery(p)])P.dl=el.value; }
      { const el=edrQ('[data-edr="multi"]'); if(el&&el.checked!==(el.dataset.o==='1'))P.multi=el.checked; } { const el=edrQ('[data-edr="copt"]'); if(el&&+el.value!==(p.cOpt&&!p.cOpt.used?p.cOpt.y:0))P.copt=+el.value; } { const el=edrQ('[data-edr="fEnd"]'); if(el&&+el.value!==edrFEnd(p))P.fEnd=+el.value; } if(edrVal('poutOff'))P.poutOff=true;
      if(edrVal('injClear'))P.injClear=true; for(const k of ['inj','injDays']){ const x=edrVal(k); if(x!==undefined)P[k]=x; }
      { const C={}; document.querySelectorAll('#sheet [data-edr-chr]').forEach(el=>{ if(el.checked!==(el.dataset.o==='1'))C[el.dataset.edrChr]=el.checked; }); const ad=edrQ('[data-edr="chrAdd"]'); if(ad&&ad.value)C[ad.value]=true; if(Object.keys(C).length)P.injChr=C; }
      { const D=[...document.querySelectorAll('#sheet [data-edr-del]')].filter(el=>el.checked).map(el=>el.dataset.edrDel); if(D.length)P.injDel=D; } const R1={}; for(const k in p.r){ const x=edrVal('r.'+k); if(x!==undefined)R1[k]=edrUnDv(x); } if(Object.keys(R1).length)P.r=R1; { const x=edrVal('pot'); if(x!==undefined)P.pot=edrUnDv(x); } if(p.tw&&p.tw.r){ const R2={}; for(const k in p.tw.r){ const x=edrVal('twr.'+k); if(x!==undefined)R2[k]=edrUnDv(x); } if(Object.keys(R2).length)P.twr=R2; const x=edrVal('twpot'); if(x!==undefined)P.twpot=edrUnDv(x); } /* cafe 12-07: two-way players edit both sides */
      if(!p.isP){ const want=[...document.querySelectorAll('#sheet [data-edr-sub]')].filter(el=>el.checked).map(el=>el.dataset.edrSub); const pos=P.pos||p.pos; if(want.filter(k=>k!==pos).sort().join()!==subsOf(p).filter(k=>k!==pos).sort().join())P.subs=want; }
      for(const k of ['age','mor','sal','yrs','svc','rsy','inj','injDays'])if(P[k]!==undefined&&!Number.isFinite(+P[k])){ r={err:'숫자 칸을 확인해 주세요.'}; break; }
      if(!r.err)r=edrPlayer(S.id,P); }
    else if(S.v==='grid'){ const rows=[]; document.querySelectorAll('#sheet .edr-t tr[data-id]').forEach(tr=>{ const x={id:+tr.dataset.id,r:{}}; let on=false; tr.querySelectorAll('input.edr-n').forEach(el=>{ if(el.value===el.dataset.o)return; on=true; const v=edrUnDv(el.value); if(el.dataset.k==='pot')x.pot=v; else x.r[el.dataset.k]=v; }); if(on)rows.push(x); });
      r=rows.some(x=>Object.values(x.r).some(v=>!Number.isFinite(v))||(x.pot!==undefined&&!Number.isFinite(x.pot)))?{err:'숫자가 아닌 칸이 있습니다.',n:0}:edrGrid(rows); if(!r.err)r.msgN=r.n; }
    else if(S.v==='team'){ const P={}; for(const k of ['nick','disp','abbr','c1','c2','c3','cash','sign','pay','ops','trust','sup','debt','tpop','sponX','pName','pHealth','oName','oAge','cName','cAge','gRank','gFan',...FACK.map(k=>'fac.'+k)]){ const x=edrVal(k); if(x!==undefined)P[k]=x; } { const el=edrQ('[data-edr="owner"]'); if(el&&el.value!==el.dataset.o)P.owner=el.value; } { const el=edrQ('[data-edr="price"]'); if(el&&el.value!==el.dataset.o)P.price=+el.value; } r=edrTeam(S.tid??G.user,P); }
    edrSay(r,r.err?'':(S.v==='grid'?(r.n?`선수 ${r.n}명의 능력치를 바꿨습니다.`:'바뀐 값이 없습니다.'):(r.n?'적용했습니다: '+(r.txt||''):'바뀐 값이 없습니다.'))); } });
if(typeof document!=='undefined'){
  document.addEventListener('change',e=>{ const el=e.target; if(!el||!el.dataset||!UI.edr)return; const k=el.dataset.edr; if(k==='gt'||k==='tt'){ UI.edr.tid=+el.value; UI.edr.msg=''; edrRedraw(); } else if(k==='schPick'){ UI.edr.sch=el.value; UI.edr.msg=''; edrRedraw(); }
    else if(k==='ovlPick'){ UI.edr.ovl=el.value; UI.edr.msg=''; edrRedraw(); }
    else if(el.dataset.schlg){ const n=UI.edr.sch, f=el.dataset.schlg, r=edrSchLogo(n,{[f]:el.value}); edrSay(r,r.n?(f==='code'?'로고 글자를 바꿨습니다.':'로고 색을 바꿨습니다.'):'바뀐 값이 없습니다.'); }
    else if(el.dataset.schlgimg){ const file=el.files&&el.files[0], n=UI.edr.sch, world=G; try{ el.value=''; }catch(x){} /* same crop step as a club logo (logoCrop) */
      if(file&&n)logoCrop(file,{pair:true,title:schNm(n)+' 로고 자르기',done:({large,small})=>{ if(G!==world||!UI.edr)return; const r=edrSchLogo(n,{img:large,imgSmall:small}); edrSay(r,r.n?'로고 이미지를 바꿨습니다.':'바뀐 값이 없습니다.'); }}); }
    else if(el.dataset.ovllg){ const k=UI.edr.ovl, f=el.dataset.ovllg, r=edrOvlLogo(k,{[f]:el.value}); edrSay(r,r.n?(f==='code'?'로고 글자를 바꿨습니다.':'로고 색을 바꿨습니다.'):'바뀐 값이 없습니다.'); }
    else if(el.dataset.ovllgimg){ const file=el.files&&el.files[0], k=UI.edr.ovl, world=G; try{ el.value=''; }catch(x){} const [lg,c]=String(k||'').split(':');
      if(file&&k)logoCrop(file,{pair:true,title:ovlNm(lg,+c)+' 로고 자르기',done:({large,small})=>{ if(G!==world||!UI.edr)return; const r=edrOvlLogo(k,{img:large,imgSmall:small}); edrSay(r,r.n?'로고 이미지를 바꿨습니다.':'바뀐 값이 없습니다.'); }}); } }); }
