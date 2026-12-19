/* 전체 화면 선수 프로필. 기존 리포트·경기 상태를 배치만 바꿔 표시한다. */
/* 나이 표시(구단주 11-19 생년월일): 게임 나이(연 나이) 옆에 만 나이(게임 날짜 기준)를 다를 때만 붙인다. 생년월일·만 나이는 말풍선에도.
   pBdHtml: 머리말의 '· 생년월일 2001.03.14' */
function pAgeTip(p){ const bt=typeof bdText==='function'?bdText(p):'', m=typeof manAge==='function'?manAge(p):null; return `${bt?`생년월일 ${bt} · `:''}${m!=null?`만 ${m}세 · `:''}표시 나이는 해가 바뀌면 다 함께 한 살 더하는 연 나이`; }
function pAgeHtml(p){ const m=typeof manAge==='function'?manAge(p):null; return `<span class="p-age" title="${esc(pAgeTip(p))}">${p.age}세${m!=null&&m!==p.age?` <span class="p-man">(만 ${m}세)</span>`:''}</span>`; }
function pBdHtml(p){ const bt=typeof bdText==='function'?bdText(p):''; return bt?`<span class="p-bd" data-bd="1" title="${esc(pAgeTip(p))}"> · 생년월일 ${bt}</span>`:''; }
/* 연장 협상 입구(카페 11-25): 연봉 옆에서 바로 관리 탭의 연봉·계약·다년계약 칸으로. canExtend와 같은 조건(AI 구단 선수·외국인·FA 계약 중인 선수는 없음) */
function pfExtBtn(p){ return typeof canExtend==='function'&&canExtend(p)?`<button class="tc-i pf-ext-b${extSoon(p)?' on':''}" data-a="jump" data-v="ext" title="연봉·계약과 비FA 다년계약(연장 협상) 칸 열기">연장 협상</button>`:''; }
/* club legend (12-16, 29f) and club icon (12-18, 29g) share one mark next to the name: '레전드' (his club or another club's) or
   '구단 상징' (roster file, franchise star or the automatic judgement). The ? lists the evidence */
function legBadge(p){ let on=false, home=null, I=null; try{ on=clubLegend(p); if(!on)home=legHome(p); I=clubIconOf(p); }catch(e){ return ''; }
  const why=I&&I.why.length?' 근거: '+I.why.join(', ')+'.':'', facts=I&&I.facts?' 참고: '+I.facts.join(' · ')+'.':'';
  if(on)return `<span class="pill leg-p">레전드</span>${hiI('구단 상징 선수: 트레이드·방출 대상이 아니며 원소속 구단 잔류를 선호합니다.'+why+facts)}`;
  if(I&&I.on)return `<span class="pill leg-p icon-p">구단 상징</span>${hiI(`${tname(p.team)}의 간판 선수로 봅니다.${why}${facts}${home!=null?` ${tname(home)} 레전드이기도 합니다.`:''}`)}`;
  if(home==null)return '';
  return `<span class="pill leg-p">${esc(tshort(home))} 레전드</span>${hiI(`${tname(home)} 상징 선수: FA가 되면 친정 복귀를 선호합니다.`)}`; }
function playerFullscreenHeader(p,rp,where,isFA){
  const fc=p.foreign&&p.team==null?fScout(p,rp):null; /* 외국인 후보: 종합은 추정 범위, 연봉은 요구액 */
  const cur=fc&&fc.mid!=null?`${fc.lo}~${fc.hi}`:rp.cur==null?'미확인':p.prospect?showRg(scoutShow(p,rp).cur):dvG(rp.cur,rp.exact), pot=rp.ofp==null?'미확인':potTierP(rp,p).s;
  const door=p.lad?'':isFA?negDoor('fa',p):p.foreign&&p.team==null&&(G.fmarket||[]).includes(p.id)?negDoor('fm',p):p.team===G.user&&p.foreign&&G.contract&&!G.contract.done&&G.contract.foreignEnd.includes(p.id)&&!G.contract.foreignDrop.includes(p.id)?negDoor('fre',p):p.team===G.user&&!G.unemp&&p.draft&&p.joinY>G.year?negDoor('roo',p):'';
  const portrait=p.lad?avImg(p,true):phWrap(avImg(p,true),cimgKey(p)); /* 12-19 ladder guest: no photo edit */
  const identity=p.lad?pfLadIdentity(p,where):`<div class="eyebrow">${p.foreign&&p.team==null&&!p.prospect&&!p.fdPool?'외국인 영입 후보':p.team!=null&&G.teams[p.team]?`${badge(p.team,16)} ${esc(where)}`:esc(where)}${p.foreign&&p.team!=null?' · '+(p.foreign==='아시아'?'아시아쿼터':'외국인'):''} · ${uiCountry(p.nat||(p.foreign?'미상':'한국'))}${isFA?' · FA':''}</div><h2 class="sec">${p.team!=null?`<span class="pno">${jno(p)}</span>`:''}${esc(p.name)}${legBadge(p)}${condChip(p)}<button class="pe-b ui-ctl" data-a="pEditOpen" data-v="${p.id}" title="이름·얼굴·등번호 바꾸기">고치기</button>${edrBtn(p)}${glassPill(p)}</h2><p class="pinfo keep">${posLabel(p)}${!p.isP&&subsOf(p).length?' · '+subsOf(p).map(k=>POSK[k]||k).join('·')+' 가능':''} · ${pAgeHtml(p)} · ${handFull(p)} · <span class="pf-body" title="키·몸무게">${bodyTxt(p)}</span> · ${esc(milText(p))}${p.team!=null?` · <span class="pinfo-pref" title="시즌 초 이 번호가 비어 있으면 바꿔 답니다">선호 등번호 ${noPref(p)}번</span>`:''}${(()=>{ try{ return `<span class="pf-fame-i"> · 명성 ${famePairH(p,'KBO')}</span>`; }catch(x){ return ''; } })()}${pBdHtml(p)}${pcBadge(p)}${famText(p)?` · ${famTag(p)}`:''}${famKidsTag('pl:'+p.id)?` · ${famKidsTag('pl:'+p.id)}`:''}</p>${p.ndraft?`<p class="small muted">${esc(NDRAFT[p.ndraft.kind][1])}</p>`:''}${UI.pEdit===p.id?pEditBox(p):''}`;
  const extension=p.prospect||fc||p.lad?'':pfExtBtn(p);
  const facts=`<span>${scoutSaved(rp)?'당시 종합':fc||p.prospect?'종합 추정':'현재 종합'} <b style="color:${ratingTextInk(cur)}">${cur}</b>${rp.exact&&!p.lad?yrDTag(p):''}${currentAbilityStars(fc&&fc.raw!=null?{...rp,cur:fc.raw,exact:false}:rp)}<small>${scoutSaved(rp)?'이적 당시 평가':rp.exact?'확인된 능력':'스카우트 추정'}</small></span><span>잠재력 <b title="${esc(pot)}">${rp.ofp!=null?potStars(potTierP(rp,p).st):esc(pot)}</b></span>${p.prospect?`<span>언론 순위 <b>${p.press||'-'}위</b><small>드래프트 대상</small></span>`:fc?`<span>요구 연봉 <b>${p.ask?Math.round(mvAdj(p.ask)/USD)+'만 달러':'-'}</b><small>외국인 1년</small></span>`:`<span><span class="pf-pay">연봉 <b>${money(p.sal||0)}</b></span><small class="pf-ct">${p.lad?'래더 등록 기준':esc(ctText(p))}</small>${extension}</span>`}`;
  const actions=p.lad?'':`<button class="tc-i${(UI.pcmp||[]).includes(p.id)?' on':''}" data-a="pcmpTg" data-v="${p.id}">${(UI.pcmp||[]).includes(p.id)?'비교에서 빼기':'비교에 담기'}</button>${p.team!==G.user&&!G.unemp&&!p.prospect?`<button class="tc-i" data-a="pcmpMine" data-v="${p.id}" title="우리 팀 같은 포지션 상위 2명과 나란히 봅니다">우리 팀과 비교</button>`:''}${(UI.pcmp||[]).length>=2?'<button class="tc-i" data-a="pcmpOpen">비교 보기</button>':''}`;
  return personMasthead({portrait,identity,facts,actions})+(p.lad?'':`<div class="pf-toolbar">${quickActs(p,!!extension&&!fmOn(),true)}${door}</div>${typeof plTalkNote==='function'?plTalkNote(p):''}`);
}
/* 12-17 포지션 강조 (owner: FM-style '역할 보기'). Viewing aid only: it marks rows by label, never reads or shows a rating.
   The lists mirror where the engine reads each rating for that spot (not a new estimate):
   - fielders: DSUB_PW[pos] (03b_def_sub: weight of 수비 범위 rng / 송구 강도 arm / 포구 fld in position fit and play). weight >= .25 primary, else secondary.
     + 병살 처리 primary at SS/2B (48_sim_traits dpV -> sideTraits fs.ifD -> dpF)
     + 송구 정확도 secondary at 1B/2B/3B/SS (48_sim_traits errV: infield ground-ball errors read arm+accOff for 40%)
     + 반응 속도 secondary at every spot but C (46b_bip: line drives read rngV + reaOff)
     + C: 도루 저지 (catArm -> stealTry/stealAdj) and 투수 리드 (catLead -> every pitcher's result) primary; 블로킹 secondary (catLead 15%, 48r pbBlk passed balls)
   - DH: hitting only (48r hitBaseV con .4 pow .3 eye .3; 갭 파워·BABIP·삼진 회피 are derived from those three)
   - SP: 01_rules spV (stf .45 ctl .4 sta .15), isSP (sta >= 47), 06_game starter hook (PW.l0 + sta*PW.ls); secondary 무브먼트 (02_records HR/BABIP) and 타순 세 바퀴째 (48_sim_traits ttoPen, pitch count)
   - RP: 01_rules penV (stf .55 ctl .45) + 48r recF (daily fatigue recovery); secondary 스태미나 (06_game bullpen availability limit) and 무브먼트
   - CL: penV top = closer (06_game fs.pen[0]); the 9th with a small lead is the CLUTCH window (06_game: 7회 이후 2점 차 이내) read by mentalOf (승부처) */
const PH_DS={rng:'수비 범위',arm:'송구 강도',fld:'포구'};
const PH_FIELD=['C','1B','2B','3B','SS','LF','CF','RF'];
const PH_PIT={SP:{l:'선발',n:'선발 투수',p:['스태미나','구위','제구'],s:['무브먼트','타순 세 바퀴째']},RP:{l:'중계',n:'중계 투수',p:['구위','제구','회복력'],s:['스태미나','무브먼트']},CL:{l:'마무리',n:'마무리 투수',p:['구위','제구','승부처'],s:['회복력','무브먼트']}};
function posHiKeys(k){
  if(PH_PIT[k])return {p:[...PH_PIT[k].p],s:[...PH_PIT[k].s]};
  if(k==='DH')return {p:['컨택','홈런 파워','선구안'],s:['갭 파워','BABIP','삼진 회피']};
  const W=typeof DSUB_PW!=='undefined'&&DSUB_PW[k]; if(!W)return {p:[],s:[]};
  const P=k==='C'?['도루 저지','투수 리드']:[], S=k==='C'?['블로킹']:[];
  for(const x of Object.keys(W).sort((a,b)=>W[b]-W[a]))(W[x]>=.25?P:S).push(PH_DS[x]);
  if(k==='SS'||k==='2B')P.push('병살 처리');
  if(['1B','2B','3B','SS'].includes(k))S.push('송구 정확도');
  if(k!=='C')S.push('반응 속도');
  return {p:P,s:S};
}
const posHiName=k=>PH_PIT[k]?PH_PIT[k].n:POSK[k]||k;
const posHiList=s=>s==='P'?Object.keys(PH_PIT):[...PH_FIELD,'DH'];
const posHiMain=p=>p.isP?'P':'B';
/* sides the selector offers: the player's own side, plus the other one for a two-way player (39d twShowable) */
const posHiSides=p=>[posHiMain(p),...(typeof twShowable==='function'&&twShowable(p)?[p.isP?'B':'P']:[])];
/* side whose rows are on screen now (two-way: 투수 능력 / 타자 능력 toggle) */
const posHiSide=p=>typeof twSecOn==='function'&&twSecOn(p)?(p.isP?'B':'P'):posHiMain(p);
/* public information only: the role on the roster, a bullpen role the club set, and this year's 1군 saves (never a rating) */
function posHiPitRole(q){
  if(q.role==='SP')return 'SP';
  if(q.role==='RP'){
    try{ if(q.team!=null&&bproleOf(q.team,q)==='cl')return 'CL'; }catch(e){}
    let sv=0; try{ sv=seasonTotal(q,G.year,'1군')?.sv||0; }catch(e){}
    if(sv>0&&q.team!=null){ let top=0; try{ for(const m of playersOf(q.team))if(m.isP&&m.id!==q.id)top=Math.max(top,seasonTotal(m,G.year,'1군')?.sv||0); }catch(e){} if(sv>=top)return 'CL'; }
    return 'RP';
  }
  const h=[...(q.hist||[])].reverse().find(x=>x&&(x.g||0)>0&&(x.lvl==='1군'||x.lvl==null));
  return h?(h.gs||0)*2>=h.g?'SP':(h.sv||0)>=10?'CL':'RP':'SP';
}
function posHiDefault(p,s){
  const q=s===posHiMain(p)?p:twFlat(p);
  if(s==='P')return posHiPitRole(q);
  return PH_FIELD.includes(q.pos)?q.pos:'DH';
}
function posHiKey(p){ const s=posHiSide(p), u=UI.pfFocus; if(u&&u.id===p.id){ if(u.k==='off')return null; if(posHiList(s).includes(u.k))return u.k; } return posHiDefault(p,s); }
/* class for a row label: primary 'dom role-hi', secondary 'dom role-hi2' ('dom' keeps a folded 세부 row visible) */
function posHiNone(){ return {k:null,K:{p:[],s:[]},lv:()=>0}; }
function posHiOf(p){ const k=posHiKey(p), K=k?posHiKeys(k):{p:[],s:[]}; return {k,K,lv:l=>K.p.includes(l)?1:K.s.includes(l)?2:0}; }
function posHiPicker(p){
  const k=posHiKey(p), sides=posHiSides(p);
  const opt=x=>`<option value="${x}"${x===k?' selected':''}>${esc(PH_PIT[x]?.l||POSK[x]||x)}</option>`;
  const body=sides.length>1?sides.map(s=>`<optgroup label="${s==='P'?'투수':'타자'}">${posHiList(s).map(opt).join('')}</optgroup>`).join(''):posHiList(sides[0]).map(opt).join('');
  return `<label class="pf-focus-l"><span>역할 보기</span><select class="pf-focus" data-list-action="pfFocus" data-list-x="${p.id}" aria-label="역할 보기" title="포지션·보직을 고르면 그 자리에서 경기 계산이 쓰는 능력을 강조합니다">${body}<option value="off"${k?'':' selected'}>강조 끄기</option></select></label>`;
}
/* one line under the table, the same look as the coach role note (34_staff coachRoleHiNote) */
function posHiNote(H,shown){ if(!H.k)return ''; const sp=(l,c)=>`<span class="coach-role-hi-k${c}${shown&&!shown.has(l)?' ph-off':''}"${shown&&!shown.has(l)?' title="이 선수 표에는 없는 능력"':''}>${esc(l)}</span>`;
  return `<p class="small coach-role-hi-note pos-hi-note"><b>${esc(posHiName(H.k))}</b>에게 중요한 능력: ${H.K.p.map(l=>sp(l,'')).join(' · ')}${H.K.s.length?` <span class="muted">·</span> ${H.K.s.map(l=>sp(l,' s2')).join(' · ')}`:''}${hiI('진한 노란 칸은 그 자리에서 경기 계산이 가장 많이 쓰는 능력, 옅은 칸은 함께 쓰는 능력입니다. 수비는 자리별 수비 범위·송구·포구 무게와 병살·도루 저지·투수 리드, 지명타자는 타격, 선발은 스태미나, 마무리는 접전 후반의 승부처를 봅니다. 보이는 값은 바뀌지 않습니다.')}</p>`; }
/* 12-14: rows folded under '세부' (the card shows each group's top fields by default; a role-focused row stays visible) */
const PF_DETAIL_ROWS=new Set(['BABIP','삼진 회피','번트','반응 속도','송구 정확도','병살 처리','투수 리드','견제','퀵모션']);
/* attribute columns of the profile board by side; cafe 12-18: a two-way player's other side (twFlat view) gets the same columns as a one-way player of that side */
function pfAttrCols(p){ return p.isP?[['투구'],['구종','투구 정보','성향'],['정신','체력·몸']]:[['타격','구종별 대응'],['주루','수비','성향'],['정신','체력·몸']]; }
function playerProfileOverview(p,rp,h,tiles,injBox){
  const own=p.team===G.user&&!G.unemp, state=playerState(p,rp), keys=p.isP?['stf','ctl','sta']:['con','pow','eye','spd','def','vit'];
  const isFA=p.team==null&&G.fa&&G.fa.open&&!G.fa.closed&&G.fa.pool.includes(p.id);
  const statAction=label=>{ const k=({OPS:'ops',WAR:'war','wRC+':'wrc',타율:'avg',홈런:'hr',타점:'rbi',ERA:'era',이닝:'ip',탈삼진:'so',세이브:'sv',홀드:'hld',승:'w'})[label]; return k?` data-a="recGo" data-v="${p.isP?'pit':'bat'}:${k}" role="button" tabindex="0" title="리그 순위 보기"`:''; };
  const tools=keys.map(k=>{const t=(rp.tools||[]).find(t=>t.k===k);return t?{...t,cur:scoutToolValue(p,rp,t)}:null;}).filter(Boolean);
  const shown={...rp,tools}, d=tools.length?detailOf(p,shown,true):null;
  /* 능력 변화(FM '최근 능력치 변화'처럼, 사용자 11-08): 우리 선수만. 기준 시점의 핵심 능력으로 세부 능력도 같은 식으로 다시 계산해 차이를 보인다 */
  const cmpM=own&&rp.exact&&!p.prospect&&!p.twV?'1y' /* 능력 변화 고르기·흐름 막대는 뺐다(사용자 11-16). 세부 능력 옆 화살표와 증감 숫자는 1년 전 기록 기준(카페 11-18: 지난 시즌 대비 증감) */:'off', dl=cmpM!=='off'?rmDelta(p,cmpM):null;
  const dOld=dl&&d?detailOf(p,{...shown,historicalTools:true,tools:tools.map(t=>({...t,cur:dl.r[t.k]??t.cur}))}):null; const oldV=new Map(); if(dOld)for(const g of dOld.groups)for(const r of g[1])oldV.set(g[0]+'|'+r[0],r[1]);
  const dTag=(a,b,ph)=>{ const E=ph?'<i class="pf-ar"></i>':''; if(a==null||b==null||typeof a!=='number'||typeof b!=='number')return E; const x=dv(a)-dv(b); if(Math.abs(x)<1)return E; const o=dv(b), n=dv(a); return `<i class="pf-ar ${x>0?'up':'dn'}${Math.abs(x)>=3?' big':''}" title="${dl?dmd(dl.from)+' 대비':'이전'} ${o} → 지금 ${n} (${x>0?'+':''}${x})" aria-label="${x>0?'상승':'하락'} ${Math.abs(x)}"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="${x>0?'M2 10 L10 2 M5 2 H10 V7':'M2 2 L10 10 M10 5 V10 H5'}"/></svg><b>${Math.abs(x)}</b></i>`; }; /* 에펨처럼 숫자 왼쪽 화살표, 누르거나 올리면 이전 → 지금(사용자 11-08) */
  /* 모르는 능력은 범위로(외국인 후보·확인 전 선수): 스카우트 오차(rp.sd)를 100점 척도 폭으로 바꿔 '62~70'처럼 보인다 */
  const SS=scoutShow(p,rp), fsx=SS.fc, rsd=rp.exact?0:(rp.sd||0)*.9; /* 소식함 첨부 상자와 같은 숫자(scoutShow) */
  const rg=v=>showRg(SS.rg(v));
  // Show the visible report once, including a former player's saved grade. Growth belongs in the
  // scout and manager projections, never as a second row of exact grades.
  const core=tools.map(t=>{
    const fin=Number.isFinite(t.cur), value=fin?rg(t.cur):'-'; /* 12-17 scout NaN: a broken rating shows '-' (logged once by rateViewSafe) */
    return `<div class="pr-tool pf-core-cell"><span>${TOOLK[t.k]}</span><strong class="pf-core-now${typeof value==='string'?' pf-rg':''}" style="color:${fin?ratingTextInk(value):'inherit'}">${value}</strong>${dl&&fin?dTag(t.cur,dl.r[t.k]):''}<small>${scoutSaved(rp)?'이적 당시':rp.exact?'현재':'추정'}</small></div>`;
  }).join('');
  const cols=pfAttrCols(p); /* 12-14: 성향 = words (not 1-100) */ const DET=PF_DETAIL_ROWS, detOn=!!UI.pfDet; /* ratings-1213: FM columns 기술 · 기술 · 정신/신체 */ const GLB={'체력·몸':'신체'};
  const focus=posHiNone(); /* owner 12-18: role highlight removed (it lit up defense for almost every fielder); helpers kept, nothing rendered */
  const row=([label,v,type],gn)=>{
    const numeric=!type||type==='n'||type==='i';
    const value=!type?rg(v):numeric?Math.round(v):v;
    // A mental estimate already comes formatted for the visible scale.
    const estimate=gn==='정신'&&/^\d+(?:~\d+)?$/.test(value);
    const hi=focus.lv(label);
    return profileMetric(label,value,{focus:!!hi,text:!numeric&&!estimate,plain:type==='n',absolute:type==='i',lower:type==='i',cls:[DET.has(label)?'det':'',hi===1?'role-hi':hi===2?'role-hi2':''].filter(Boolean).join(' '),
      help:attrHelp(label),delta:dOld&&!type?dTag(v,oldV.get(gn+'|'+label),true):''});
  };
  const attributes=d?cols.map(col=>`<div class="pf-attribute-column" role="group" aria-label="${col.map(name=>GLB[name]||name).join(' · ')}">${col.map(name=>{const g=d.groups.find(g=>g[0]===name);return g?`<section class="pf-attribute-group" data-group="${name}"><h3>${GLB[name]||name}</h3>${g[1].map(r=>row(r,name)).join('')}</section>`:'';}).join('')}</div>`).join(''):'<p class="small muted keep">평가 자료가 없습니다. 스카우트 관찰이 필요합니다.</p>';
  const stateRow=(l,v)=>`<div class="pf-fact"><span>${l}</span><b>${v}</b></div>`;
  const pitch=d?.pitch;
  const active=pitch?pitch.pitches.filter(x=>x.active):[];
  /* FM 상황판처럼: 왼쪽 위 인물 상자(얼굴·등번호·포지션·종합·잠재력·연봉·올해 성적 3개), 오른쪽에 장점·약점 */
  const pot=rp.ofp==null?'미확인':potTierP(rp,p).s, cur=fsx&&fsx.mid!=null?`${fsx.mid}<small class="pf-rg-s">${fsx.lo}~${fsx.hi}</small>`:rp.cur==null?'?':rg(rp.cur);
  const ph=!!portraitUploaded(p)||!!face6Src(p); /* 사용자 사진도 같은 사진 틀을 쓴다. */
  const fmCard=`<section class="card pf-fmcard${ph?' ph':''}"><div class="pf-fm-face">${avImg(p,true)}${p.lad&&p.no!=null?`<span class="pf-fm-no">${esc(String(p.no))}</span>`:''}${p.team!=null?`<span class="pf-fm-no">${jno(p)}</span><span class="pf-fm-pref pinfo-pref" title="선호 등번호: 시즌 초 이 번호가 비어 있으면 바꿔 답니다">선호 ${noPref(p)}번</span>`:''}${p.team!=null?`<span class="pf-fm-team">${badge(p.team,32)}</span>`:''}${p.lad?'':cimgBtns(cimgKey(p))}</div><div class="pf-fm-name"><b>${esc(p.name)} ${p.lad?'':`<button class="pe-b ui-ctl" data-a="pEditOpen" data-v="${p.id}" title="이름·얼굴·등번호 바꾸기">고치기</button>${edrBtn(p)}${glassPill(p)}${legBadge(p)}`}</b><span class="pf-person-facts">${uiCountry(p.nat||(p.foreign?'미상':'한국'))} · ${esc(posLabel(p))} · ${p.lad?esc(p.age+'세'):pAgeHtml(p)} · ${esc(handFull(p))}${p.lad?'':`<span class="pf-body" title="키·몸무게">${bodyTxt(p)}</span>${famText(p)?` · ${famTag(p)}`:''}${famKidsTag('pl:'+p.id)?` · ${famKidsTag('pl:'+p.id)}`:''}`}</span></div><div class="pf-fm-key"><div><span>${scoutSaved(rp)?'당시 능력':fsx?'현재 능력 추정':'현재 능력'}</span><b class="pf-fm-pot">${currentAbilityStars(fsx&&fsx.raw!=null?{...rp,cur:fsx.raw,exact:false}:rp)}</b><b class="pf-current-score" style="color:${ratingTextInk(fsx?.mid??cur)}">${cur}${rp.exact&&!p.twV&&!p.lad?yrDTag(p):''}</b><small>${scoutSaved(rp)?'이적 당시 평가':rp.exact?'확인된 능력':'스카우트 추정'}</small>${fsx&&typeof aRiskPill==='function'&&aRiskPill(p)?`<span class="pf-arisk">${aRiskPill(p)}</span>`:''}</div><div><span>잠재력</span><b class="pf-fm-pot" title="${esc(pot)}">${rp.ofp!=null?potStars(potTierP(rp,p).st):esc(pot)}</b>${(()=>{ const t=potEstShort(p,rp); return t?`<small class="pf-fm-potr num">${t}</small>`:''; })()}</div></div><div class="pf-fm-stats">${(tiles||[]).slice(0,3).map(t=>`<div${statAction(t[0])}><span>${t[0]}</span><b>${t[1]}</b></div>`).join('')||'<div><span>올해 성적</span><b>-</b></div>'}</div><div class="pf-fm-role"><b>${esc(rp.arch||posLabel(p))}</b>${rp.role?`<span>${p.foreign?'올해 역할':'장래 예상'} ${esc(potRoleTxt(p,rp))}</span>`:''}${p.lad?`<span>${esc(p.lad.deck||'')}</span>`:`<span>${!p.foreign?(p.college?'대졸':'고졸')+' · ':''}${esc(milText(p))}${p.rsDraft?' · '+esc(rsDraftText(p)):p.draft?` · ${p.draft.y} ${p.draft.tid!=null&&team(p.draft.tid)?esc(tshort(p.draft.tid))+' ':''}${dpkTxt(p.draft)} 지명`:''}</span>${(()=>{ try{ return `<span class="pf-fame">명성 ${famePairH(p,'KBO')}</span>`; }catch(x){ return ''; } })()}`}</div><div class="pf-fm-pay">${fsx?`<span>요구 연봉 <b>${p.ask?Math.round(mvAdj(p.ask)/USD)+'만 달러':'-'}</b></span><small>외국인 1년 계약</small>`:`<span>연봉 <b>${money(p.sal||0)}</b></span><small>${p.lad?'래더 등록 기준':esc(ctText(p))}</small>`}${p.lad?'':`<button class="tc-i${(UI.pcmp||[]).includes(p.id)?' on':''}" data-a="pcmpTg" data-v="${p.id}">${(UI.pcmp||[]).includes(p.id)?'비교에서 빼기':'비교에 담기'}</button>${p.team!==G.user&&!G.unemp&&!p.prospect?`<button class="tc-i" data-a="pcmpMine" data-v="${p.id}" title="우리 팀 같은 포지션 상위 2명과 나란히 봅니다">우리 팀과 비교</button>`:''}${(UI.pcmp||[]).length>=2?'<button class="tc-i" data-a="pcmpOpen">비교 보기</button>':''}`}</div></section>`;
  /* FM처럼 남는 칸을 정보로: 계약·신분(왼쪽), 경력(오른쪽). PC에서만 보인다 */
  const sy=Object.keys(p.salYr||{}).map(Number).sort((a,b)=>a-b).slice(-3), mv=[...(p.story||[])].reverse().find(s=>s.k==='move'||s.k==='draft');
  /* 계약은 왼쪽 인물 카드 아래(카페 국사왕 11-17). 오른쪽 열은 PC 1600px 이상에서 위 경력 · 아래 신분(카페 11-18, 22_full_player_profile.css 끝) */
  const ctCard=p.lad?pfLadCt(p,stateRow):`<section class="card pf-fm-info pf-ctc"><h3>계약</h3>${fsx?stateRow('요구 연봉',p.ask?Math.round(mvAdj(p.ask)/USD)+'만 달러':'-')+stateRow('계약','영입 전 · 외국인 1년'):stateRow('연봉',money(p.sal||0))+stateRow('계약',esc(ctText(p)))}${stateRow('형태',p.foreign?'외국인 계약':p.faC?(p.ext?'비FA 다년계약':'FA 계약'):'단년(연봉 협상)')}${!fsx&&ctOn(p)&&p.opt&&p.opt.until>=ctSeason()?stateRow('인센티브',money(p.opt.a)+' · '+esc(optLabel(p))+(p.opt.from!=null?' · '+p.opt.from+(p.opt.until!==p.opt.from?'~'+p.opt.until:'')+'시즌':'')):''}${(()=>{ if(fsx||p.foreign)return ''; let t=''; try{ t=termsKeepTxt(p).replace(/성과 옵션\([^)]*\)( · )?/,''); }catch(e){} return t?stateRow('계약 조항',esc(t)):''; })()}${!fsx&&!p.foreign&&p.team!=null?stateRow('샐러리캡',franCapTxt(p)):''}${!p.foreign?stateRow('FA 자격',p.svc>=faSvc(p)?'충족':`등록 ${p.svc||0}/${faSvc(p)}년`):''}${(()=>{ const t=faGradeEstTxt(p); return t?stateRow('FA 등급',esc(t)):''; })()}${sy.length>1?stateRow('연봉 추이',sy.map(y=>moneyY(p.salYr[y],y)).join(' → ')):''}${pfExtBtn(p)}</section>`;
  const infoCard=p.lad?pfLadInfo(p,stateRow):`<section class="card pf-fm-info pf-ident"><h3>신분</h3>${stateRow(p.foreign?'국적':'고향',p.foreign?uiCountry(p.nat||'-'):esc(homeTxt(p)))}${!p.foreign&&p.nat?stateRow('국적',uiCountry(p.nat)):''}${p.foreign&&p.school?stateRow('출신 학교',esc(schNm(p.school))):''}${!p.foreign?stateRow('학력',p.college?'대졸':'고졸'):''}${stateRow('투타',esc(handFull(p)))}${(()=>{ const b=bodyOf(p); return stateRow('체격',b.ht+'cm · '+b.wt+'kg'); })()}${stateRow('병역',esc(milText(p)))}${p.rsMlb!=null&&!p.foreign?stateRow('메이저 선호도',esc(rsMlbText(p))):''}${p.rsDraft?stateRow('지명·입단',esc(rsDraftText(p))):p.draft?stateRow('드래프트',p.draft.y+' '+(p.draft.terr?'1차 지명'/* territorial pick: no '우선 N순위' */:(p.draft.rd===0?'우선 ':p.draft.rd+'R ')+p.draft.no+'순위')):''}${mv?stateRow('입단·이적',esc(mv.t)):''}</section>`;
  const oh=(p.oh||[]).slice(-4), inj=p.injHist||[], aw=(p.aw||[]).slice(-3).reverse();
  const career=`<section class="card pf-fm-info pf-career"><h3>경력 <button class="tc-i" data-a="ptab" data-v="story">경력·수상 전체</button></h3>${stateRow('수상',aw.length?esc(aw.join(', ')):'없음')}${(()=>{ try{ return stateRow('명성',famePairH(p,'KBO')); }catch(x){ return ''; } })()}${stateRow('부상 이력',`<button class="lnk" data-a="ptab" data-v="inj" title="부상 기록 전체">${inj.length?inj.length+'회 · 최근 '+inj[inj.length-1].y+'년 '+inj[inj.length-1].days+'일':'없음'}</button>`)}${rp.exact&&!scoutSaved(rp)&&oh.length>1?stateRow('종합 추이',oh.map(x=>x.y%100+'년 '+dv(x.o)).join(' → ')):''}${p.use&&p.use.y===G.year&&p.use.g?stateRow('올해 기용',esc(useText(p))):''}</section>`; /* 성격은 보고서 아래(pfPersBox)에만: 경력 아래 같은 내용은 뺐다(카페 11-17) */
  /* 빈 칸을 채우는 상자들(PC): 최근 경기(왼쪽), 감독 의견(보고서), 타구·투구 지표(오른쪽), 팀 내 위치(네 번째 열) */
  const GL=((p.gl&&p.gl.y===G.year&&p.gl.g)||[]).slice(-5).reverse();
  const gameRow=g=>p.isP?`<div class="pf-gl"><span>${dsh(g[0])}</span><b>${ipStr(g[2])}이닝</b><i>${g[3]}K ${g[4]}BB ${g[8]!=null?`${g[8]}실점${g[8]!==g[7]?`(${g[7]}자책)`:''}`:`${g[7]}자책`}</i></div>`:`<div class="pf-gl"><span>${dsh(g[0])}</span><b>${g[2]}타수 ${g[3]}안타</b><i>${g[7]?g[7]+'홈런 ':''}${g[5]?g[5]+'볼넷 ':''}${g[6]?g[6]+'삼진':''}</i></div>`;
  const recent0=`<section class="card pf-fm-box pf-recent"><h3>최근 경기</h3>${GL.length?GL.map(gameRow).join(''):'<p class="small muted keep">올해 1군 출장 기록이 아직 없습니다.</p>'}</section>`;
  /* 외국인 후보: 최근 경기 대신 스카우트 조사 상자(종합 추정 범위·조사 단계·요구 연봉·관찰 명단) */
  const recent=fsx?'':recent0; /* 외국인 후보는 최근 경기가 없어 칸을 비우고 스카우트 조사 칸이 그 자리까지 쓴다 */
  const mop=own?mgrOpinion(p):'';
  const mates=p.team!=null?playersOf(p.team).filter(q=>q.isP===p.isP&&!q.prospect&&!(q.joinY>G.year)):[];
  const rankBy=f=>1+mates.filter(q=>f(q)>f(p)).length;
  function abilityRank(){
    if(own||rp.reveal)return `${rankBy(ovr)} / ${mates.length}위`;
    if(scoutSaved(rp))return '이적 당시 평가';
    if(rp.cur==null)return '평가 미확인';
    const others=mates.filter(q=>q.id!==p.id).map(q=>leagueCurrentReport(q)).filter(r=>r?.cur!=null&&!scoutSaved(r));
    const n=1+others.length, rank=1+others.filter(r=>r.cur>rp.cur).length;
    return n===mates.length?`${rank} / ${n}위`:`평가 ${n}명 중 ${rank}위`;
  }
  const teamPos=mates.length>1?`<section class="card pf-fm-box pf-teampos"><h3>팀 내 위치</h3>${stateRow(p.isP?'투수 종합 순위':'야수 종합 순위',abilityRank())}${stateRow('연봉 순위',`${rankBy(q=>q.sal||0)} / ${mates.length}위`)}${stateRow('나이 순',`${1+mates.filter(q=>q.age>p.age).length} / ${mates.length}번째`)}${p.pos&&!p.isP?stateRow('같은 포지션',`${mates.filter(q=>q.pos===p.pos).length}명`):''}${(()=>{ try{ const k=p.isP?scoutPitchSlot(p,rp):slotStartAvgOf(p), A=lgStartAvg(); return k&&A[k]!=null?stateRow(`리그 주전 평균(${SLOTK[k]})`,String(dv(A[k]))):''; }catch(e){ return ''; } })()}</section>`:'';
  const track=fmOn()&&!p.isP&&!p.lad?trackCard(scoutSaved(rp)?reportPlayerView(p,rp):p):''; /* 투수는 구속 상자와 겹친다 */
  const ST=storyPub(p).slice(-4).reverse(), storyBox=ST.length?`<section class="card pf-fm-box pf-story"><h3>최근 이력</h3>${ST.map(s=>`<div class="pf-st"><span>${s.y||''}</span><p>${esc(s.t)}</p></div>`).join('')}</section>`:'';
  /* Keep every profile section reachable at every desktop width. Only the
     contents of the four columns scroll, never the navigation or the page. */
  const traits=`<section class="traits-player" aria-label="선수 특성">${traitPlayerBody(p)}</section>`;
  const penAvailable=own&&p.isP&&!state.blocked&&!isSPr(p)?relAvail(p,G.day,false,true,bullpenPreviewMemo()):null;
  const identity=`<div class="pf-identity ui-scroll">${fmCard}${fmOn()?traits:''}${ctCard}<aside class="pf-extra">${infoCard}${teamPos}${p.lad?'':slCard(p)}${p.lad?'':career.replace(/<\/section>$/,storyBox.replace(/^<section[^>]*>/,'').replace(/<\/section>$/,'')+'</section>')}</aside></div>`;
  return `<div class="pf-overview pf-board"><aside class="pf-sidebar">${identity}
    ${p.lad?pfLadState(p,fmOn()?'':traits):`<section class="card pr-readout pf-state">${fmOn()?'':traits}<header class="ui-bar"><h3>${navIco(fsx?'search':'act')}${fsx?'스카우트 조사':'현재 상태'}</h3></header><div class="pf-status">${state.labels.map(l=>`<span class="pill${state.blocked?' bad':''}">${esc(l)}</span>`).join('')}${pcBadge(p)}${franTag(p)}${sq3Pill(p,true)}${typeof dUsTag==='function'?dUsTag(p):''}</div>${(()=>{ const u=typeof dUsInfo==='function'&&dUsInfo(p); return u?`<p class="small pf-us">${esc(u.txt)}${u.mv!=null?` 미국 진출 의지 ${u.mv}.`:''}</p>`:''; })() /* cafe 12-05: abroad intent of a draft prospect */}${pcBio(p,stateRow)}${own?`${stateRow('피로',Math.round(state.fat)+'/100')}${stateRow('기분',state.morale==null?'미확인':moodLabel(state.morale))}${(()=>{ const I=sqInfo(p); return I?`${stateRow('불만 단계',`<span class="${I.gc} sq-grade">${esc(I.gl)}</span>`)}${stateRow('동의한 위상',esc(I.l+(I.fix?'(계약 약속)':'')))}${stateRow('실제 위상',esc(I.al||'판단 전'))}${stateRow('출전 기대·최근',`${I.exp}% · ${I.share==null?'-':I.share+'%'}`)}`:''; })()}${moraleBox(p,4)}${p.isP?`${stateRow('팔 부하',Math.round(state.arm*100)+'%')}${stateRow('최근 등판',state.rest==null?'기록 없음':(state.rest===0?'오늘':state.rest+'일 전')+(state.lastPc!=null?' · '+state.lastPc+'구':''))}<p class="small muted keep">투구 부하: ${esc(loadText(p))}</p>`:''}${state.fat>45?'<p class="small bad keep">피로 누적으로 경기력 저하</p>':''}`:fsx?`${(G.fmarket||[]).includes(p.id)?negDoor('fm',p):''}${(()=>{ const e=foreignOpen()?foreignCheck(G.user,p):'지금은 외국인 선수를 영입할 수 없습니다.'; return e&&foreignOpen()&&foYBOk(p)?`<p class="small muted keep">${esc(e)} 일반 외국인 자리가 비어 있어 외국인 슬롯으로는 영입할 수 있습니다(협상 창에서 선택).</p>`:e?`<p class="small warn keep">${esc(e)}</p>`:''; })()}<button class="btn small" data-a="fwatch" data-v="${p.id}">${fwatchIntent(p.id)?'관찰 명단에서 빼기':'관찰 명단에 올리기'}</button>${stateRow('종합 추정',fsx.mid!=null?`${fsx.lo}~${fsx.hi}`:'미확인')}${stateRow('조사 단계',esc(fsx.l||'-'))}${typeof aRiskPill==='function'&&aRiskPill(p)?stateRow('노쇠 위험',aRiskPill(p)+' '+hiI(aRiskTxt(p))):''}${stateRow('출신',esc(p.nat||'-'))}<p class="small muted keep">${esc(fsx.d||'')}</p>${(()=>{ const rs=fsx.mid!=null?fResid(p):null; return rs!=null?`<p class="small muted keep pf-resid">${esc(fResidTxt(rs))}</p>`:''; })()}`:'<p class="small muted keep">상세 컨디션은 우리 구단 선수만 확인합니다.</p>'+moraleBox(p)+(isFA&&fmOn()?negDoor('fa',p):'')}${penAvailable!=null?`<p class="pf-availability ${penAvailable?'good':'warn'}">${penAvailable?'불펜 가용 조건 충족':'오늘 불펜 운용 제한'}</p>`:''}</section>`}${fmOn()&&!p.lad?recent:''}${p.lad?'':`<section class="card pf-bio"><h3>선수 정보</h3><div class="pf-dup">${stateRow('나이',p.age+'세')}</div>${!p.foreign?`<div class="pf-dup">${stateRow('고향',esc(homeTxt(p)))}</div>`:''}${!p.foreign?stateRow('학력',p.college?'대졸':'고졸'):''}${(()=>{ const b=bodyOf(p); return stateRow('체격',b.ht+'cm · '+b.wt+'kg'); })()}<div class="pf-dup">${stateRow('손잡이',handFull(p))}</div>${stateRow('병역',esc(milText(p)))}<div class="pf-dup">${stateRow('계약',esc(ctText(p)))}</div>${p.rsMlb!=null&&!p.foreign?stateRow('메이저 선호도',esc(rsMlbText(p))):''}${p.rsDraft?stateRow('지명·입단',esc(rsDraftText(p))):p.draft?stateRow('드래프트',p.draft.y+' · '+(p.draft.terr?'1차 지명'/* territorial pick: no '우선 N순위' */:(p.draft.rd===0?'우선 ':p.draft.rd+'R ')+p.draft.no+'순위')):''}</section>`}<section class="card pf-role"><h3>포지션·역할</h3><b>${posLabel(p)}</b>${!p.isP&&subsOf(p).length?`<p class="small keep">가능 포지션 ${subsOf(p).map(k=>POSK[k]||k).join(' · ')}</p>`:''}<p class="small keep">${esc(rp.arch||'평가 없음')}</p>${rp.role?`<p class="small keep"><span class="muted">${p.foreign?'올해 역할':'장래 예상'}</span> ${esc(rp.role)}</p>`:''}</section></aside>
  <main class="pf-main"><div class="pf-main-top"><section class="card pf-attributes${detOn?' det-on':''}"><div class="ui-bar pf-section-title"><h3>${navIco('list')}세부 능력 ${scEyeTag(p,rp,'')}<button class="tc-i" data-a="attrHelp" aria-label="능력치 설명" title="능력치마다 어디에 영향을 주는지">${ICO.info}</button>${d?`<button type="button" class="tc-i pf-det-b${detOn?' on':''}" data-a="pfDet" aria-pressed="${detOn}" title="BABIP·삼진 회피·반응 속도 같은 세부 칸 펼치기">세부</button>`:''}</h3>${ratingGuide()}</div>${d?posHiNote(focus,new Set(d.groups.flatMap(g=>g[1].map(r=>r[0])))):''}<div class="pf-attribute-grid${p.isP?' pit':''}">${attributes}</div>${profileHighlights(d,rsd>=1.5?rg:null)}${UI.attrHelpOpen?`<div class="note">${attrHelpList()}</div>`:''}</section>${fmOn()&&p.lad?pfLadReport(p,rp):fmOn()?(()=>{ let N=[],X=[]; try{ N=staffNotesR(p); }catch(e){} try{ X=curExplain(p,rp)||[]; }catch(e){} /* cafe 다다고 11-26: PC showed only the first 3 lines, so a foreign candidate's 적응/한국 무대 궁합 lines (the phone sheet shows them) were cut off; keep those two always */ const f=l10Text(p);
      return `<section class="card pf-report"><header class="ui-bar"><h3>${navIco('file')}보고서</h3></header>${potEstBox(p,rp)}${prospectReviewView(p)}${f?`<div class="pf-rp-form"><span>최근 폼</span><b>${f}</b></div>`:''}${N.map(x=>`<div class="pf-rp-note${glassCls(x)}"><span>${reportMark(x.w)}${esc(x.w)}</span><p>${esc(x.t)}</p></div>`).join('')}${[...X.slice(0,3),...X.slice(3).filter(t=>/^(적응|한국 무대 궁합):/.test(t))].map(t=>`<p class="pf-rp-why">${tipRest(t)}</p>`).join('')}${mop?`<div class="pf-rp-mop">${mop}</div>`:''}${pfPersBox(p)}</section>`; })():''}</div>${(()=>{ const x=fmOn()?'':potEstBox(p,rp); return x?`<section class="card pf-mobile-only pf-potx-m">${x}</section>`:''; })()}<section class="card pf-season pf-season-inline pf-mobile-only"><h3>${h?h.y+' '+(h.lvl||'1군'):'시즌'} 성적</h3>${tiles?`<div class="pf-season-grid">${tiles.map(t=>`<div${statAction(t[0])}><span>${t[0]}</span><b>${t[1]}</b></div>`).join('')}</div>`:'<p class="small muted keep">아직 경기 기록이 없습니다.</p>'}</section><section class="card pf-season-table">${p.lad?pfLadSeason(p):seasonStatsBlock(p,`<h3>${navIco('chart')}시즌 통계</h3>`,1)}${fmOn()?'':'</section>'}${p.lad?'':`<details class="pf-more" data-k="player-more:${p.id}" ${UI.open['player-more:'+p.id]?'open':''}><summary>구종·성장 추이·코치 의견 자세히 보기</summary><div class="pf-more-grid">${injBox||''}${pitcherRepertoireCard(p,rp)}${mgrOpinion(p)}${detailCard(p)}${reportCard(p,true)}${!p.isP?posCard(p,true,rp):''}${growthCard(p)}</div></details>`}${fmOn()?'</section>':''}</main>
  <aside class="pf-insights"><section class="card pf-radar"><header class="ui-bar"><h3>${navIco('search')}능력 차트</h3>${d?radarKey(rsd>=1.5,scoutSaved(rp)):''}</header>${d?radarSVG(d.radar,false,true,rsd>=1.5?rg:null,d.exact):'<p>평가 미확인</p>'}<div class="pf-core-compact"><div class="pf-core-caption">${scoutSaved(rp)?'이적 당시':'핵심 능력'} <span>${dv20()?'20–80':'100점'} · 1군 기준 ${radarReference()}</span></div><div class="pf-core-grid${p.isP?' pitcher':''}">${core||'<p>평가 미확인</p>'}</div></div></section>${pitch?`<section class="card pf-pitch-head"><header class="ui-bar"><h3>${navIco('target')}구속·사용 구종</h3><span class="small muted">경기 적용 ${pitch.activeCount}구종</span></header>${stateRow('평균',pitch.velo+' km/h')}${stateRow('최고 상한',pitch.max+' km/h')}<div class="pf-status">${active.map(x=>`<span class="pill">${esc(x.name)} ${rg(x.value)}</span>`).join('')}</div></section>`:''}${!p.isP?`<div class="pf-pos-mini">${fmOn()?posFieldBox(p,rp):posCard(p,true,rp)}</div>`:''}${track?`<div class="pf-track">${track}</div>`:''}</aside>
</div>`;
}

/* ---------- 부상 탭(카페 날두날두맥도날두 11-27): 선수 한 명의 누적 부상 기록과 몸 상태 요약 ----------
   Records (date, days out, body part, diagnosis, club) are public like a real injured list, so every club's player shows them (the 기록 tab already did).
   Body type (부상 체질) follows medReport: own players exact, other clubs/candidates are our medical staff's estimate (hospital grade noise + note). */
function injRow(p,h){ const act=p.injOut>0&&h===injEpisode(p,true)&&h.bk==null, end=h.bk??(act?G.day:h.ret??(h.d!=null?h.d+(h.days||0):null)), out=h.d!=null&&end!=null?Math.max(0,end-h.d):(h.days||0);
  return {h,act,out,left:act?p.injOut:0,part:injPartOf(h,p),name:h.k?injName(h.k):'부상',surg:!!(INJ[h.k]||{}).surg,t:injTm(p,h)}; }
function injSummary(p){ const key=h=>h.d??dnum(h.y??G.year,1,1), R=[...(p.injHist||[])].sort((a,b)=>key(a)-key(b)).map(h=>injRow(p,h)), /* by date: old saves may hold year-only records out of order */ y0=G.year-2, R3=R.filter(r=>(r.h.y??G.year)>=y0);
  const days=A=>A.reduce((a,r)=>a+r.out,0), parts={}; for(const r of R)if(r.part!=='-')parts[r.part]=(parts[r.part]||0)+1;
  const top=Object.entries(parts).sort((a,b)=>b[1]-a[1])[0]; return {R,R3,n:R.length,n3:R3.length,d:days(R),d3:days(R3),surg:R.filter(r=>r.surg).length,big:R.filter(r=>r.out>=60).length,top}; }
function injuryTab(p){ if(typeof injuryTabFM==='function')return injuryTabFM(p); return injuryTabOld(p); }
function injuryTabOld(p){ const S=injSummary(p), md=(()=>{ try{ return medReport(p); }catch(e){ return {g:'미확인',c:'',L:[],sure:false,note:''}; } })(), own=p.team===G.user&&!G.unemp, fx=injFxText(p);
  const fact=(l,v,c)=>`<div class="pf-fact"><span>${l}</span><b${c?` class="${c}"`:''}>${v}</b></div>`;
  const prone=md.c==='bad'||S.n3>=4||S.d3>=150; /* 유리몸: 체질 '부상 병동' 또는 최근 3년 부상 4회·결장 150일 이상 */
  const tags=`${prone?'<span class="pill bad">유리몸 주의</span>':md.c==='good'&&S.n3<=1?'<span class="pill good">튼튼한 몸</span>':''}${S.surg?`<span class="pill warn">수술 ${S.surg}회</span>`:''}${p.ucl?'<span class="pill warn">팔꿈치 인대 손상 이력</span>':''}`;
  const date=h=>{ if(h.d==null)return `${h.y}년`; const o=dobj(h.d); return `${o.y}.${String(o.m).padStart(2,'0')}.${String(o.d).padStart(2,'0')}`; };
  const rows=[...S.R].reverse().map(r=>`<tr${r.act?' class="inj-now"':''}><td class="num">${date(r.h)}</td><td>${esc(r.part)}</td><td>${esc(r.name)}${r.surg?' <span class="pill warn">수술</span>':''}${r.h.farm?' <span class="small muted">2군</span>':''}</td><td class="num">${r.act?`<b class="bad">재활 중</b> ${r.out}일째 · 남은 약 ${r.left}일`:r.out+'일'}</td><td>${r.t!=null?esc(tshort(r.t)):'-'}</td></tr>`).join('');
  const sum=`<section class="card inj-sum"><h3>몸 상태 요약</h3>${(()=>{ try{ return injBodyMap(p); }catch(e){ console.error(e); return ''; } })()}<div class="pf-status">${tags||'<span class="small muted">특이 사항 없음</span>'}</div>
    ${fact(own?'부상 체질':'부상 체질(추정)',`<span class="pill ${md.c}">${esc(md.g)}</span>`)}
    ${p.injOut>0?fact('현재',`${esc(injNow(p))} · 복귀까지 약 ${p.injOut}일`,'bad'):fact('현재','정상 출전 가능')}
    ${fact(`최근 3년(${G.year-2}~${G.year})`,`${S.n3}회 · ${S.d3}일 결장`,S.d3>=120?'warn':'')}
    ${fact('통산',`${S.n}회 · ${S.d}일 결장`)}
    ${fact('큰 부상(60일 이상)',S.big?S.big+'회':'없음')}
    ${fact('자주 다친 부위',S.top?`${esc(S.top[0])} ${S.top[1]}회`:'-')}
    ${fx.length?`<div class="injfx"><b>${p.injOut>0?'재활 중':'부상 후유증'}</b>${fx.map(x=>`<div class="small">${x.y}년 ${esc(x.n)}: ${esc(x.t)}</div>`).join('')}</div>`:''}
    ${!own&&md.note?`<p class="small muted keep">${esc(md.note)}. 부상 기록은 공개된 부상자 명단 기준입니다.</p>`:own?'<p class="small muted keep">우리 의무팀이 매일 보는 선수라 체질을 정확히 압니다. 결장 일수는 실제 복귀일 기준입니다.</p>':''}</section>`;
  const list=`<section class="card inj-list"><h3>부상 기록 <span class="small muted">${S.n}건</span></h3>${S.n?`<div class="tw"><table class="sqt inj-t"><thead><tr><th>날짜</th><th>부위</th><th>진단</th><th>결장</th><th>구단</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="small muted keep">기록된 부상이 없습니다.</p>'}</section>`;
  return `<div class="inj-tab">${sum}${list}</div>`; }

/* ---------- 경력·수상: 수상 연표·대기록·통산 이정표·소속 구단·드래프트를 한 화면에(이야기 탭 위쪽) ---------- */
const AWC=[['ksmvp','한국시리즈 MVP',l=>/^(?:한국시리즈 최우수선수|한국시리즈 MVP)$/.test(l)],['mvp','MVP',l=>/(^|\s)MVP/.test(l)],['roy','신인왕',l=>l.includes('신인')],['gg','골든글러브',l=>l.includes('골든글러브')],['ring','우승 반지',l=>l.includes('우승 반지')],['title','개인 타이틀',l=>TITLES.some(t=>l===t[0])],['as','올스타',l=>l.includes('올스타')],['nt','국가대표',l=>/WBC|올림픽|아시안게임|프리미어12/.test(l)],['etc','기타 수상',()=>true]];
const awCat=l=>(AWC.find(c=>c[2](l))||['etc'])[0];
/* 우승 반지: 그해 한국시리즈 우승 구단에서 1군 기록이 있으면(저장 없이 계산) */
function ringYears(p){ const other=!p.twV&&typeof twOther==='function'?twOther(p):null, seasons=(p.hist||[]).concat(other?.hist||[]);
  return (G.history||[]).filter(h=>h.champ!=null&&seasons.some(r=>r.src!=='import'&&r.y===h.y&&r.lvl==='1군'&&r.t===h.champ)).map(h=>({y:h.y,t:h.champ})); }
function careerHub(p){
  const aw=(p.aw||[]).map(l=>({y:+String(l).slice(0,4),l:String(l).slice(5)})).filter(a=>a.y);
  const rings=ringYears(p); for(const r of rings)aw.push({y:r.y,l:`${tshort(r.t,r.y)} 우승 반지`,t:r.t});
  const cnt={}; for(const a of aw){ const c=awCat(a.l); cnt[c]=(cnt[c]||0)+1; }
  const art=(a,sz)=>awArt(a.l,sz);
  const shelf=AWC.filter(c=>cnt[c[0]]).map(([k,l])=>{ const one=aw.find(a=>awCat(a.l)===k); return `<div class="ch-tro k-${k}">${art(one,34)}<b class="num">${cnt[k]}</b><span>${l}</span></div>`; }).join('');
  const ys=[...new Set(aw.map(a=>a.y))].sort((a,b)=>b-a);
  const awT=ys.length?`<ol class="ch-tl">${ys.map(y=>`<li><b class="num">${y}</b><div>${aw.filter(a=>a.y===y).map(a=>`<span class="ch-aw k-${awCat(a.l)}">${art(a,16)}${esc(a.l)}</span>`).join('')}</div></li>`).join('')}</ol>`:'<p class="small muted keep">아직 수상 기록이 없습니다.</p>';
  /* 대기록·통산 이정표: 선수 기록(p.feats), 옛 저장은 리그 연표에서 */
  const F=p.feats||(G.feats||[]).filter(x=>x.pid===p.id); const fe=F.filter(x=>x.k!=='mile'&&x.k!=='ovs'), mi=F.filter(x=>x.k==='mile');
  const fRow=x=>`<div class="ch-ft${FEATMAJ.has(x.k)?' maj':''}">${featIcon(x)}<div><b>${esc(FEATK[x.k]||'')}</b><span>${esc(x.txt)}${x.n?` · 리그 ${x.n}번째`:''}</span></div><i>${x.y}<br>${x.vs?esc(String(x.vs).split(' vs ')[0]):'시즌'}</i>${x.vs&&x.vs.includes(' vs ')?`<em>vs ${esc(x.vs.split(' vs ')[1])}</em>`:''}</div>`;
  const featBox=fe.length?`<div class="ch-fl">${fe.slice(0,24).map(fRow).join('')}</div>`:'<p class="small muted keep">아직 기록된 대기록이 없습니다.</p>';
  const c=careerOf(p,true); const K=p.isP?['w','sv','so']:['h','hr']; const val={h:c.h,hr:c.hr,w:c.w,sv:c.sv,so:c.so};
  const mile=K.map(k=>{ const got=MILE[k].filter(m=>val[k]>=m), nx=MILE[k].find(m=>val[k]<m); const when=m=>{ const f=mi.find(x=>x.txt===`통산 ${m}${MILEK[k]}`); return f?`${f.y} ${f.vs?esc(String(f.vs).split(' vs ')[0]):''}`:''; };
    return `<div class="ch-mi"><div class="ch-mi-h"><span>통산 ${MILEK[k]}</span><b class="num">${val[k]}</b></div><div class="ch-mi-b">${got.map(m=>`<span class="ch-mb on" title="${when(m)}">${m}${when(m)?`<i>${when(m)}</i>`:''}</span>`).join('')}${nx?`<span class="ch-mb nx"><u style="--w:${Math.round(val[k]/nx*100)}%"></u>${nx}<i>${nx-val[k]} 남음</i></span>`:''}</div></div>`; }).join('');
  /* 소속 구단: 시즌 기록의 구단을 이어 붙인 구간 + 이적 기록(G.moves) */
  const seg=[];
  // A player may debut in October. Use those club appearances for the timeline only.
  const stops=[...(p.hist||[])];
  for(const [year,line] of Object.entries(p.psY||{})){
    const y=Number(year), t=line?.t;
    if(!Number.isInteger(y)||y<=0||!Number.isInteger(t)||!G.teams[t]||!(line.g>0||line.tw?.g>0))continue;
    if(!stops.some(h=>h.y===y&&h.t===t&&h.lvl==='1군'&&!(h.src==='import'&&h.y2)))stops.push({y,t,lvl:'1군'});
  }
  for(const h of stops.sort((a,b)=>a.y-b.y)){ if((h.src==='import'&&h.y2)||h.t==null)continue; const L=seg[seg.length-1]; if(L&&L.t===h.t&&h.y<=L.y1+1){ L.y1=Math.max(L.y1,h.y); if(h.lvl==='1군')L.one=1; } else if(!L||L.t!==h.t||h.y>L.y1)seg.push({t:h.t,y0:h.y,y1:h.y,one:h.lvl==='1군'?1:0}); }
  if(p.team!=null&&(!seg.length||seg[seg.length-1].t!==p.team))seg.push({t:p.team,y0:p.joinY||G.year,y1:p.joinY||G.year,cur:1});
  // A transfer can precede the first statistical line at the new club.
  if(p.team!=null&&p.e1&&seg.at(-1)?.t===p.team)seg.at(-1).one=1;
  /* 12-17 one career: overseas clubs (after leaving, the current one included) join the same club path by year */
  const oseg=[]; try{ for(const h of ovsStatRows(p,1).sort((a,b)=>a.y-b.y)){ const lv=ovsCandLvlOf(h.lvl), k=lv+':'+(h.c??''), L=oseg[oseg.length-1]; if(L&&L.k===k&&h.y<=L.y1+1){ L.y1=h.y; if(h.live)L.live=1; } else oseg.push({k,lv,c:h.c,y0:h.y,y1:h.y,ovs:1,live:h.live?1:0}); } }catch(e){}
  const path=[...seg,...oseg].sort((a,b)=>a.y0-b.y0||(a.ovs?1:0)-(b.ovs?1:0));
  const clubs=path.length?`<div class="ch-cl">${path.map(s=>s.ovs?(()=>{ const lg=ovlKey(s.lv), nm=s.c!=null&&s.c>=0&&OVL_C[lg]?ovlNm(lg,s.c):''; return `<div class="ch-c ovs${s.live?' now':''}">${nm&&typeof ovBadge==='function'?ovBadge(lg,s.c,26):''}<b>${esc(nm||ovsLvlL(s.lv))}</b><span class="num">${s.y0}${s.y1>s.y0?'–'+s.y1:''}</span><i>${esc(ovsLvlL(s.lv))}${s.live?' · 진행 중':''}</i></div>`; })():`<div class="ch-c${s.t===p.team&&s===seg[seg.length-1]?' now':''}">${badge(s.t,26)}<b>${esc(tshort(s.t,s.y1))}</b><span class="num">${s.y0}${s.y1>s.y0?'–'+s.y1:''}</span>${s.one?'':'<i>2군</i>'}</div>`).join('<span class="ch-arr" aria-hidden="true"></span>')}</div>`:'';
  const MV=(G.moves||[]).filter(m=>m.pid===p.id&&m.from!==m.to).slice(0,10);
  const mvT=MV.length?MV.map(m=>`<div class="ch-mv"><span class="pill">${esc(m.t)}</span>${m.from!=null?badge(m.from,16):''}<span class="ch-ar" aria-hidden="true">→</span>${m.to!=null?badge(m.to,16)+' '+esc(tshort(m.to)):'<span class="muted">리그 밖</span>'}<i>${m.y}${m.note?' · '+esc(m.note):''}</i></div>`).join(''):(p.story||[]).filter(s=>s.k==='move').slice(-6).reverse().map(s=>`<div class="ch-mv">${s.y&&!String(s.t).startsWith(s.y+' ')?`<i>${s.y}</i>`:''}<span>${esc(s.t)}</span></div>`).join('');
  const dr=p.rsDraft?`<div class="ch-dr"><div><b>지명·입단 이력</b><span>${esc(rsDraftText(p))}</span>${p.rsDraft.y?`<button class="lnk" data-a="rsPicksGo" data-v="${p.rsDraft.y}">같은 해 지명 보기</button>`:''}${p.school?`<i>${esc(schNm(p.school))} 출신</i>`:''}</div></div>`:p.draft?`<div class="ch-dr">${p.draft.tid!=null?badge(p.draft.tid,30):''}<div><b>${p.draft.y} 신인 드래프트</b><span>${dpkTxt(p.draft)}${p.draft.tid!=null?' · '+esc(tname(p.draft.tid)):''}</span>${p.school?`<i>${schList()[p.school]?`<button class="lnk" data-a="person" data-v="hs:${esc(p.school)}">${schBadge(p.school,20)}${esc(schNm(p.school))}</button>`:esc(schNm(p.school))} 출신</i>`:''}</div></div>`:p.foreign?`<div class="ch-dr"><div><b>외국인 선수</b><span>${esc(p.nat||'')}</span></div></div>`:p.dev?'<div class="ch-dr"><div><b>육성선수 입단</b></div></div>':'';
  const head=`<div class="ch-sum"><div class="ch-sum-i"><span>1군</span><b class="num">${c.seasons.size}</b><i>시즌</i></div><div class="ch-sum-i"><span>통산 WAR</span><b class="num">${c.war.toFixed(1)}</b></div><div class="ch-sum-i"><span>${p.isP?'승·세이브':'안타·홈런'}</span><b class="num">${p.isP?c.w+'·'+c.sv:c.h+'·'+c.hr}</b></div><div class="ch-sum-i"><span>소속 구단</span><b class="num">${new Set(seg.map(s=>s.t)).size}</b><i>곳</i></div><div class="ch-sum-i"><span>대기록</span><b class="num">${fe.length}</b><i>건</i></div></div>`;
  return `<div class="ch-grid panel-flow${aw.length?'':' no-aw'}">
    <section class="card ch-top"><div class="ch-top-l"><h3>${navIco('brief')}경력 요약</h3>${head}</div><div class="ch-top-r"><h3>${navIco('trophy')}트로피 진열장</h3><div class="ch-shelf">${shelf||'<p class="small muted keep">아직 수상이 없습니다.</p>'}</div></div></section>
    ${aw.length?`<section class="card ch-aws"><h3>수상 연표</h3>${awT}</section>`:''}${(()=>{ try{ return ntCareerLine(p); }catch(e){ return ''; } })()}
    <section class="card ch-feats"><h3>${navIco('star')}대기록 <span class="small muted">${fe.length}건</span></h3>${featBox}</section>
    <section class="card ch-side"><h3>${navIco('act')}통산 이정표</h3>${p.hist.some(h=>h.src==='import')?preStatTag():''}${mile}<h3>소속 구단</h3>${clubs||'<p class="small muted keep">소속 기록이 없습니다.</p>'}${foreignCareerLine(p)}${(()=>{ const l=p.team==null&&p.retY!=null&&typeof lifeLine==='function'?lifeLine(p.id):''; return l?`<p class="small life-line"><b>${esc(l)}</b></p>`:''; })()}${mvT?`<div class="ch-mvl">${mvT}</div>`:''}${dr?`<h3>입단</h3>${dr}`:''}</section></div>`; }

/* 선수 상황판 PC 맞춤(UI 3단계 3-0): 화면 전체가 넘치면 낮은 순서부터 상자를 접는다. 접힌 내용은 위 탭에 그대로 있다. 상자 안은 스크롤해도 된다.
   그래도 넘치면(아주 낮은 창) 상자를 자르지 않고 화면 전체를 한 번에 내린다(.pf-scroll). */
/* 능력 탭 보고서 아래 성격(카페 11-17): 관리 탭(선수와의 관계 · 성향)과 같은 정보·같은 공개 범위. 우리 선수만, 감독·코치진이 본 훈련 태도로(평판 · 오차 있음) */
function pfPersBox(p){ if(!p||G.unemp||p.team!==G.user||p.joinY>G.year)return ''; if(!p.pers||p.mor==null)p={...p}; initPers(p); const r=mentalRead(p,'pro'); if(r.sd>=99)return '';
  const row=(l,k)=>`<div class="pf-fact"><span>${l}</span><b>${esc(mentalRead(p,k).t)}</b></div>`;
  return `<div class="pf-rp-pers"><h3>성격 <button class="tc-i" data-a="ptab" data-v="sit" title="상황판의 성격·관계 열기">성격·관계 보기</button></h3>${row('프로의식','pro')}${row('야망','amb')}${row('예민도','temp')}<p class="small muted keep">${esc(r.src)} · 관찰에 따른 추정이며 실제 성격과 다를 수 있습니다.</p></div>`; }
const PF_FIT_ORDER=['.pf-career','.pf-pos-mini','.pf-pitch-head','.pf-attributes .pf-trend','.pf-report .pf-rp-why','.pf-report .pf-rp-mop','.pf-ctc','.pf-ident','.pf-season-table'];
function pfFit(){ if(typeof document==='undefined')return; const o=document.querySelector('#sheet .pf-overview'),sh=o&&o.closest('.sheet'); if(!o||!sh||o.classList.contains('pf-board'))return;
  o.querySelectorAll('.pf-off').forEach(e=>e.classList.remove('pf-off')); sh.classList.remove('pf-scroll'); if(innerWidth<1100)return;
  const over=()=>o.scrollHeight>o.clientHeight+2; /* 상자 안 스크롤은 괜찮다. 화면 전체가 넘칠 때만 접는다(구단주 11-17) */
  for(const q of PF_FIT_ORDER){ if(!over())return; o.querySelectorAll(q).forEach(e=>{ if(e.getClientRects().length)e.classList.add('pf-off'); }); }
  if(over())sh.classList.add('pf-scroll'); }
if(typeof addEventListener!=='undefined'){ let t=0; addEventListener('resize',()=>{ clearTimeout(t); t=setTimeout(()=>{ try{ pfFit(); }catch(e){} },120); }); }
