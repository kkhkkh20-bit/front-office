/* ---------- 협상 테이블(FM 계약 협상 화면, 계약 1단계 2026-11-17) ----------
   PC 3칸: 왼쪽 선수 보고서(시장 가치·지금 계약·별·우리 예산/상한) · 가운데 조건 줄(잠금 · −/+ · 값 · 요구) · 오른쪽 에이전트 대화 기록과 역제안 카드.
   제안하기를 눌러야 답이 온다(트레이드 수정 제안과 같은 주고받기). 한 번 주고받으면 1라운드, 성향별 한도를 넘기면 에이전트가 접는다(42_agents ctGate).
   FA: 역할 약속·기간·계약금·연봉·옵션·조항 / 비FA 다년: 기간·계약금·연봉·옵션·조항 / 연봉 협상: 연봉만 */
const NGT_K={fa:'FA 계약',ext:'비FA 다년계약',sal:'연봉 협상',ret:'해외 복귀 계약'};
const ngtSim=N=>N&&(N.k==='sal'||N.k==='ret'); /* 계약금·옵션·조항·약속이 없는 협상(연봉 협상, 해외 복귀 cafe 11-30) */
function ngtExtDem(p,y,po){ const c=postCost(p,y,po||0).c; return c?round5(extDemandAll(p,y)*(1+c)):extDemandAll(p,y); } /* 12-17: same premium as extJudge for winters a deal without a posting clause blocks */
/* 에이전트가 말하는 요구(비FA는 친분이 낮을수록 부풀려 말한다) */
function ngtDemand(N){ const p=G.players[N.id];
  if(N.k==='fa')return termsDemand(p,'fa',{annual:faWantA(p),years:p.ask.years});
  if(N.k==='ret'){ const y=N.T.years||((p.retAsk||{}).yrs)||1; return {years:y,annual:ovsRetWant(p,y),bonus:0,opt:0,role:null,ntc:false}; }
  if(N.k==='ext'){ const y=Math.max(N.T.years||1,typeof extMinY==='function'?extMinY(p)||1:1); /* fill-to-demand meets the agent minimum (Codex review 12-02: a 1-year draft burned a negotiation turn) */ const d=ngtExtDem(p,y,N.T.pm&&N.T.pm.po); const ag=hasAgent(p)?agentOf(p):null; const k=ag?agRel(ag):50; const est=round5(d*(1+(k>=60?0:k>=40?.03:.06)+hn('xe'+G.year,p.id)*.02)); return termsDemand(p,'ext',{annual:Math.max(est,extHeldFloor(p,y)),years:y}); }
  const n=salNeg(N.id); return {years:1,annual:n?n.ask:p.sal,bonus:0,opt:0,role:null,ntc:false}; }
const ngtClean=T=>{ const X={...T}; delete X.ov; return X; };
// Keep generated offers within the current guarantee. A manager's own edit is kept as entered.
function ngtExtDraft(p,y,ask){ return Math.max(extHeldFloor(p,y),Math.max(Math.max(MIN_SAL,minSalOf(ctSeason())),round5(Math.max(Math.max(MIN_SAL,minSalOf(ctSeason())),ask*.94)))); }
function ngtOpen(k,id){ const p=G.players[id]; if(!p)return; let T;
  if(k==='fa'){ const o=G.fa&&G.fa.offers[id], u=UI.offer&&UI.offer.id===id?UI.offer:null; /* 조건 추가는 지금 넣어 둔 제시(입력 중인 값 → 낸 제시)에서 시작한다. 요구대로 채우기는 따로 누를 때만(겨울 리뷰 12-02) */
    if(!u&&o&&o.terms)T={...o.terms}; else { const s=u||o; const D=termsDemand(p,'fa',{annual:faWantA(p),years:p.ask.years}); T=s&&s.annual>0&&s.years>0?{...D,years:s.years,annual:s.annual,bonus:0,opt:0,role:null,ntc:false}:D; } }
  else if(k==='ext'){ const ec=p.extCounter&&p.extCounter.until>=G.day&&p.extCounter.terms?p.extCounter:null; /* 기한이 지난 역제안은 기본값으로 쓰지 않는다(검수 11-09s) */ const y=ec?ec.years:p.age<=29?4:p.age<=32?3:2; T=ec?{...ec.terms}:{...termsDemand(p,'ext',{annual:ngtExtDem(p,y),years:y}),role:null}; if(!ec)T.annual=ngtExtDraft(p,y,T.annual); }
  else if(k==='ret'){ const q=p.retAsk; if(!q||p.retFrom!==G.user)return; const c=q.ng&&q.ng.ctr; T={years:c?c.yrs:q.yrs,annual:c?c.sal:q.sal,bonus:0,opt:0,role:null,ntc:false}; }
  else { const n=salNeg(id); T={years:1,annual:n?(n.cur??n.off):p.sal,bonus:0,opt:0,role:null,ntc:false}; }
  T=ngtClean(T); const sim=k==='sal'||k==='ret'; if(!sim&&!T.optC)T.optC=optCrit(p); if(!sim)T.pm={...(T.pm||{})};
  UI.ngt={k,id,T,msg:null,ed:false,lk:k==='fa'&&G.fa&&G.fa.offers[id]?(G.fa.offers[id].lock||[]).slice():[],tab:'terms'}; renderSheet(); }
/* 기간을 바꿨을 때: 금액을 직접 고치지 않았으면 새 기간 기준으로 다시 잡고(요구대로 채웠으면 새 요구로), 고쳤으면 그대로 두고 알린다 */
function ngtYears(N,y){ const p=G.players[N.id]; const T=N.T; T.years=y; if(N.k==='ret'){ if(!N.ed)T.annual=ovsRetWant(p,y); else N.kept=true; return; } if(N.k!=='ext')return;
  if(T.pm&&T.pm.po&&!postClauseOk(p,y,T.pm.po))T.pm={...T.pm,po:0}; /* a clause year must lie inside the new term, including the demand shortcut */
  if(N.ed==='dem'){ const D=ngtDemand(N); Object.assign(T,{bonus:D.bonus,annual:D.annual,opt:D.opt}); N.kept=false; return; }
  if(!N.ed){ const D=termsDemand(p,'ext',{annual:ngtExtDem(p,y,T.pm&&T.pm.po),years:y}); Object.assign(T,{bonus:D.bonus,opt:D.opt,annual:ngtExtDraft(p,y,D.annual)}); N.kept=false; return; }
  N.kept=true; }
function ngtSeasons(N){ const now=(G.rolled===G.year&&G.day>=KD(11,1))||period()==='pre'; const st=N.k==='ext'?(now?ctSeason():G.year+1):sponSeason(); return [st,st+(N.T.years||1)-1]; } /* 다년계약 시작 시즌은 실제 저장(14_salary extOffer)과 같은 기준(검수 11-08: 한국시리즈 뒤~결산 전 표시가 한 해 이름) */
function ngtMil(N){ const p=G.players[N.id]; if(p.foreign||N.k==='sal')return ''; const m=p.mil; const free=milFree(p), srv=!!(m&&m.until&&m.until>G.day); if(!free&&!srv)return '';
  const [s0,s1]=ngtSeasons(N); const due=G.year+Math.max(0,27-p.age); const inK=free&&due<=s1;
  return `<div class="ng-mil small"><b>병역${hq('복무(1년 6개월) 중에도 계약 연수는 줄어듭니다. 복무하는 동안 연봉은 예산·상한 합계에서 빠지고, 그 시즌은 FA 등록 시즌으로 치지 않습니다.','병역')}</b> ${esc(milText(p))}${inK?` · 계약 기간(${s0}~${s1}) 안에 입대해야 합니다`:''}</div>`; }
/* 이 조건을 냈을 때의 상한 결재(13_roster capOwnerCheck): 엔진의 FA·다년계약·연봉 협상 판정과 같은 함수 */
function ngtCapC(N){ const p=G.players[N.id], T=N.T; if(!p||p.foreign)return null; try{ if(N.k==='fa')return faCapCheck(p,{annual:T.annual,years:T.years,terms:T}); if(N.k==='ext')return extCapCheck(p,T.annual,T.bonus,T.years); if(N.k==='ret')return ovsRetCapCheck(p,Math.round(T.annual),T.years); return salCapCheck(p,salNeg(N.id),Math.round(T.annual)); }catch(e){ return null; } }
function ngtStep(v){ return v>=3000?50:v>=1000?20:v>=300?10:5; }
/* 자물쇠: 잠근 조건은 에이전트가 역제안에서 바꾸지 않는다(표시와 역제안 제약만, 분위기 벌점 없음) */
const NGT_LKI='<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
const NGT_ULI='<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5 7V5a3 3 0 0 1 5.8-1" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
function ngtLkBtn(N,f,l){ if(ngtSim(N))return ''; const on=(N.lk||[]).includes(f); return `<button class="ng-lk${on?' on':''}" data-a="ngtLock" data-v="${f}" aria-pressed="${on}" aria-label="${l} ${on?'잠금 풀기':'잠그기'}" title="${on?'잠금: 에이전트가 이 조건은 바꾸지 않습니다':'잠그면 역제안에서 이 조건을 바꾸지 않습니다'}">${on?NGT_LKI:NGT_ULI}</button>`; }
function ngtRows(N,D){ const p=G.players[N.id]; const T=N.T; const R=[];
  const row=(f,l,sub,ctl,dem,ok)=>`<div class="ngr ${ok==null?'':ok?'ok':'lo'}${(N.lk||[]).includes(f)?' lk':''}">${ngtLkBtn(N,f,l)}<div class="ngl">${hqLab(l,sub)}</div><div class="ngc${ctl.seg?' seg':''}">${ctl.h}</div><div class="ngd">${dem}</div></div>`;
  const mrow=(f,l,sub)=>{ const v=T[f]||0, d=D[f]||0; const ok=v>=d; const st=ngtStep(Math.max(v,d,100));
    return row(f,l,sub,{h:`<button class="ngb" data-a="ngtSet" data-v="${f}:${-st}" aria-label="${l} 내리기">−</button>${contractMoneyInput('ngt',f,l,v)}<button class="ngb" data-a="ngtSet" data-v="${f}:${st}" aria-label="${l} 올리기">+</button>`},
      d?`<span class="pill ${ok?'good':'warn'}">요구 ${money(d)}</span>`:f==='opt'?'<span class="small muted">요구 없음</span>':'',d?ok:null); };
  if(N.k==='ret'){ const q=p.retAsk||{}, cap=Math.max(1,ovsRetYrsCap(p)); R.push(row('years','계약 기간',{v:`최대 ${cap}년`,t:`${p.age}세라 최대 ${cap}년 · 짧을수록 연봉 요구가 높고 길수록 낮습니다`},{seg:1,h:Array.from({length:cap},(_,i)=>i+1).map(y=>`<button data-a="ngtSet" data-v="years:=${y}" class="${T.years===y?'on':''}">${y}년</button>`).join('')},`<span class="pill">처음 요구 ${q.yrs||1}년</span>`,true)); }
  if(!ngtSim(N)){ const ys=N.k==='fa'?[1,2,3,4,5,6]:Array.from({length:EXT_YMAX},(_,i)=>i+1); /* 비FA 다년 1~10년(구단주 11-21: KBO에 기간 상한 없음). 베테랑은 1+1·2+1(구단 연장 옵션)도 흔하다 */ const ok=N.k==='fa'?T.years>=D.years:T.years>=extMinY(p);
    R.push(row('years','계약 기간',N.k==='fa'?{t:'FA 기간은 길수록 선수가 좋아합니다',v:ngtFaRqHint(N).replace(/^ · /,'')}:'기간에 따라 요구액이 바뀝니다',{seg:1,h:ys.map(y=>`<button data-a="ngtSet" data-v="years:=${y}" class="${T.years===y?'on':''}">${y}년</button>`).join('')},N.k==='fa'?`<span class="pill ${ok?'good':'warn'}">요구 ${D.years}년</span>`:extMinY(p)?`<span class="pill ${ok?'good':'warn'}">최소 ${extMinY(p)}년</span>`:'',ok));
    if(N.k==='fa')R.push(mrow('bonus','계약금','계약할 때 한 번에 지급 · 상한에는 연평균으로 반영')); else R.push(`<div class="ngr ok"><div class="ngl">${hqLab('계약금',{v:'없음',t:'비FA 다년계약은 계약금이 없습니다(규약상 신인·FA만). 연봉과 옵션으로 정합니다.'})}</div></div>`); }
  const perf=N.k==='sal'?salBasis(p):null;
  R.push(mrow('annual','연봉',N.k==='ret'?`${T.years||1}년 기준 요구 · 구단 애착이 높을수록 조금 덜 줘도 받아들입니다`:N.k==='sal'?{v:`기존 ${money(p.sal)} · 구단 산정안 ${money(salNeg(N.id)?.off??p.sal)}<br>직전 시즌 ${perf.h?'WAR '+perf.war.toFixed(1):'1군 기록 없음'} · ${esc(perf.band)}`}:'매 시즌 지급'));
  if(!ngtSim(N)){ const c=T.optC||optCrit(p), K=optKinds(p), oc=OPT_CRIT[c];
    R.push(`<div class="ngr ok${(N.lk||[]).includes('opt')?' lk':''}">${ngtLkBtn(N,'opt','옵션')}<div class="ngl">${hqLab('옵션',`연간 최대 금액 · ${oc[2]} 달성 때만 지급 · ${N.k==='ext'?'비FA 다년은 보통 총액의 10~30%':'보통 연봉의 10~20%'} · 선수는 보장액의 ${Math.round(optV({optC:c},D)*100)}% 가치로 봅니다`)}</div><div class="ngc"><button class="ngb" data-a="ngtSet" data-v="opt:${-ngtStep(Math.max(T.opt||0,100))}" aria-label="옵션 내리기">−</button>${contractMoneyInput('ngt','opt','옵션',T.opt||0)}<button class="ngb" data-a="ngtSet" data-v="opt:${ngtStep(Math.max(T.opt||0,100))}" aria-label="옵션 올리기">+</button></div><div class="ngd"><span class="small muted">요구 없음</span></div><div class="ng-chips" role="group" aria-label="옵션 종류">${K.map(k=>`<button class="chip${k===c?' on':''}" data-a="ngtSet" data-v="optC:=${k}"><em>${OPT_GRP[OPT_CRIT[k][3]]}</em> ${esc(OPT_CRIT[k][2])}</button>`).join('')}</div></div>`);
    { const ys=T.years||1; R.push(row('cOpt','구단 연장 옵션','보장 기간 뒤 구단이 같은 연봉으로 더 쓸지 고릅니다 · 선수는 싫어해 연 3.5%씩 더 요구',{seg:1,h:[0,1,2].map(n=>`<button data-a="ngtSet" data-v="cOpt:=${n}" class="${(T.cOpt||0)===n?'on':''}">${n?'+'+n+'년':'없음'}</button>`).join('')},'<span class="small muted">요구 없음</span>',true));
      const pm=N.k==='fa'?1:pOutMin(p,ngtSeasons(N)[0]); const po=[0,...Array.from({length:Math.min(3,ys-1)},(_,i)=>i+1).filter(n=>n>=pm)];
      if(ys>=2&&po.length===1&&N.k==='ext')R.push(`<div class="ngr ok"><div class="ngl"><b>선수 옵트아웃</b><i>FA 자격(등록 ${faSvc(p)}시즌) 전에는 옵트아웃해도 FA로 나갈 수 없어 넣을 수 없습니다. ${pm}년 이상 계약부터 가능합니다.</i></div></div>`);
      if(ys>=2&&po.length>1)R.push(row('pOut','선수 옵트아웃',`정한 시즌 뒤 선수가 FA로 나갈 수 있습니다 · 선수에게 유리해 요구액이 줄어듭니다${N.k==='ext'?' · FA 자격이 생기는 해부터':''}`,{seg:1,h:po.map(n=>`<button data-a="ngtSet" data-v="pOut:=${n}" class="${(T.pOut||0)===n?'on':''}">${n?n+'년 뒤':'없음'}</button>`).join('')},'<span class="small muted">요구 없음</span>',true)); }
    if(D.ntc||T.ntc||ovr(p)>=60)R.push(row('ntc','트레이드 거부권','있으면 계약 기간 동안 이 선수를 트레이드할 수 없습니다',{seg:1,h:`<button data-a="ngtSet" data-v="ntc:=0" class="${!T.ntc?'on':''}">없음</button><button data-a="ngtSet" data-v="ntc:=1" class="${T.ntc?'on':''}">부여</button>`},D.ntc?`<span class="pill ${T.ntc?'good':'warn'}">요구</span>`:'<span class="small muted">요구 없음</span>',!D.ntc||T.ntc)); }
  if(N.k==='ext')R.push(ngtPostRow(N,p));
  return R.join(''); }
/* 포스팅 특약(12-17, 61p): 계약 N년차 겨울부터 선수가 포스팅을 요청할 수 있다. 막는 겨울이 없으면(짧은 계약·자격 밖) 줄을 보이지 않는다 */
function ngtPostRow(N,p){ const T=N.T, ys=T.years||1, sy=ngtSeasons(N)[0], ns=postClauseNs(p,ys,sy); if(!ns.length)return ''; const po=postClauseOk(p,ys,(T.pm||{}).po,sy)?T.pm.po:0;
  const c0=postCost(p,ys,0,sy), c=postCost(p,ys,po,sy), pct=v=>Math.round(v*100);
  const help=`계약서 조항입니다. 정한 해 겨울부터 선수가 포스팅을 요청할 수 있고, 거절하면 특약을 어기는 것이라 특약이 사라지고 기분이 크게 떨어집니다. 특약이 없으면 남은 계약이 2시즌 이상인 동안 포스팅을 요청하지 않습니다. 트레이드해도 이어집니다. 해외 진출 의지 ${postAmbTxt(c0.lv)}${c0.lv?` · 특약 없이 ${postFreeYears(p,sy)}년 이하 계약이면 요구 그대로`:''}`;
  const dem=c0.no?`<span class="pill ${po?'good':'bad'}">특약 요구</span>`:c0.c>0?`<span class="pill ${c.c<c0.c?'good':'warn'}">${po&&!c.c?'요구 충족':`없으면 연봉 +${pct(c0.c)}%`}</span>`:'<span class="small muted">요구 없음</span>';
  const btn=(v,l)=>`<button data-a="ngtSet" data-v="pm.po:=${v}" class="${po===v?'on':''}">${l}</button>`;
  return `<div class="ngr ${c.no?'lo':c.c?'':'ok'}"><div class="ngl">${hqLab('포스팅 특약',{v:po?`${po}년차 시즌 뒤 겨울부터 요청 가능`:'없음 · 계약 중 포스팅 요청 안 함',t:help})}</div><div class="ngc seg">${btn(0,'없음')}${ns.map(n=>btn(n,`${n}년차~`)).join('')}</div><div class="ngd">${dem}</div></div>`; }
/* 약속 탭(계약 2단계): 역할 · 출전량 · 다음 시즌 보강 · 포스팅 허락(비FA 다년만). 계약서 밖 구두 약속이라 잠금이 없고, 시즌 결산 때 확인한다(61 cpromSeason) */
function ngtPromRows(N,D){ const p=G.players[N.id]; const T=N.T, P=T.pm||{}, V=D.pv||{}; const R=[]; const pc=v=>`<span class="pill ${v>0?'good':''}">가치 +${(Math.round(v*1000)/10).toFixed(1).replace(/\.0$/,'')}%</span>`;
  const row=(l,sub,seg,dem,ok,extra)=>`<div class="ngr ${ok==null?'':ok?'ok':'lo'}"><div class="ngl">${hqLab(l,sub)}</div><div class="ngc seg">${seg}</div><div class="ngd">${dem}</div>${extra||''}</div>`;
  const btn=(f,v,l,on)=>`<button data-a="ngtSet" data-v="${f}:=${v}" class="${on?'on':''}">${l}</button>`;
  if(N.k==='fa'){ const L=roleSet(p); R.push(row('역할',T.role===0?'지키지 못하면 매달 선수 기분 하락':'요구보다 낮추면 크게 깎습니다',L.map((l,i)=>btn('role',i,l,T.role===i)).join(''),`<span class="pill ${T.role<=D.role?'good':'warn'}">요구 ${L[D.role]}</span>`,T.role<=D.role)); }
  else R.push(row('역할',T.role===0?'지키지 못하면 매달 선수 기분 하락':'계약 기간 첫 2시즌 확인',btn('role',-1,'약속 없음',T.role!==0)+btn('role',0,roleSet(p)[0],T.role===0),pc(T.role===0?V.rl||0:0),null));
  { const K=PM_PT[pmKind(p)], c=pmPtC(p,P.ptc); const lv=[0,1,2].map(i=>btn('pm.pt',i,i?pmPtTxt(c,K[c][i-1]):'없음',(P.pt||0)===i)).join('');
    R.push(row('출전량',`시즌 끝에 1군 기록으로 확인 · 부상으로 빠진 만큼 기준을 낮춥니다`,lv,pc(P.pt>0?(V.pt||[])[P.pt-1]||0:0),null,`<div class="ng-chips" role="group" aria-label="출전 기준">${Object.keys(K).map(k=>`<button class="chip${k===c?' on':''}" data-a="ngtSet" data-v="pm.ptc:=${k}">${PM_PTL[k]} 기준</button>`).join('')}</div>`)); }
  R.push(row('다음 시즌 보강',`그 자리에 1군급(능력 ${PM_SG_MIN}+) 선수를 데려와야 합니다 · 다음 시즌 끝에 확인`,btn('pm.sg','','없음',!P.sg)+Object.keys(PM_SG).map(k=>btn('pm.sg',k,PM_SG[k].replace(' 투수',''),P.sg===k)).join(''),pc(P.sg?V.sg||0:0),null));
  R.push(ctwPmMore(p,P,V,'ngtSet',pmStartY(N.k,p))); /* start timing · preferred position (54b, 12-12) */
  const v=pmVal(T,D); return `${R.join('')}<p class="small muted ng-pmn">약속은 계약서에 없는 구두 약속입니다. 약속 가치 합계 +${(Math.round(v*1000)/10)}%(최대 8%). 어기면 선수 기분과 에이전트 친분이 떨어지고, 에이전트는 다음 협상에서 이를 기억합니다.</p>`; }
/* 요구 대비 지금 조건(정확한 숫자 대신 말로). 제안하기 전에는 판정하지 않고 '제안서' 상태만 알려 준다 */
function ngtGap(N,D){ const p=G.players[N.id]; let r;
  if(N.k==='fa'){ const P=ngtPrev(N); if(P&&P.r!=null)return [P.brk||P.st==='bad'||P.st==='far'?'bad':P.st==='counter'?'warn':'good',faPreviewTxt(P)]; r=offScore({annual:termsVal(N.T,D),years:N.T.years})/(faWantFor(p,G.user)*.97); } /* FA: 엔진과 같은 표로 예상 반응(수락 가능·역제안 예상·분위기 하락·결렬 위험) */
  else if(N.k==='ret'){ const y=N.T.years||1, a=Math.round(N.T.annual||0), w=ovsRetWant(p,y); return a>=w?['good','요구 수준입니다']:a>=w*.95?['warn','요구에 조금 못 미칩니다 · 애착이 높으면 받아들입니다']:a>=w*.8?['warn','요구와 차이가 있습니다 · 역제안이 올 수 있습니다']:['bad','요구와 차이가 큽니다']; }
  else if(N.k==='ext'){ if(N.T.years<extMinY(p))return ['bad',`에이전트가 최소 ${extMinY(p)}년 계약을 요구합니다`]; if(postCost(p,N.T.years||1,(N.T.pm||{}).po||0).no)return ['bad','포스팅 특약 없이는 이 기간 계약을 하지 않겠다고 합니다']; { const ys=N.T.years||1, fl=extFloor(p,ys); if(fl&&(N.T.annual||0)<fl&&extHeld(p))return ['bad',fl>=p.sal?`계약이 남아 있어 지금 연봉(${money(p.sal)}) 아래로는 연장하지 않습니다`:`계약이 남아 있어 연 ${money(fl)}(최대 ${EXT_VOL_CUT*100}% 삭감) 아래로는 받지 않습니다`]; if(fl&&(N.T.annual||0)<fl)return ['bad',fl>=p.sal?`${ys}년 보장으로는 지금 연봉(${money(p.sal)}) 아래로 받지 않습니다${p.age>=31?' · 기간을 늘리면 조금 낮춰 받습니다':''}`:extFloor(p,1)>=p.sal?`${ys}년 보장이면 연 ${money(fl)}(지금보다 ${Math.round((1-fl/p.sal)*100)}% 낮음)까지 받습니다`:`감액 한도(연 ${money(fl)}) 아래입니다`]; } /* 카페 11-21: '지금 이상' 고정 규칙 대신 보장 기간 할인(extWill) */ r=termsVal(N.T,D)/termsVal(D,D); } else { return salOfferHint(p,salNeg(N.id),N.T.annual); } /* same rules as salOffer (week lock included, QC 12-17 #4) */
  return r>=1?['good','요구 수준입니다']:r>=.9?['warn','요구에 조금 못 미칩니다']:r>=.75?['bad','요구와 차이가 큽니다']:['bad','요구와 차이가 매우 큽니다']; }
/* FA 제안 전 예상 반응(21_block_agents faPreview): 화면에 보이는 요구·분위기만으로 */
/* owner 12-04 KBO re-qualification: the next FA comes 4 seasons after this signing; a shorter deal leaves him our reserve until then */
function ngtFaRqHint(N){ try{ if(!faRqOn())return ''; const rq=stoveY()+4, end=ngtSeasons(N)[1]; return end<rq?` · 계약이 끝나도 ${rq}년까지는 FA가 아니라 우리 구단 보류 선수로 남습니다`:''; }catch(e){ return ''; } }
function ngtPrev(N){ if(!N||N.k!=='fa')return null; try{ return faPreview(N.id,{annual:N.T.annual,years:N.T.years,terms:ngtClean(N.T)}); }catch(e){ return null; } }
const ngtMoodLab=m=>m>=70?'좋음':m>=50?'보통':m>=35?'냉랭':m>=FA_CLOSE_MOOD?'결렬 직전':'결렬';
/* 다시 제안할 수 있는 날과 그 규칙(접음 14일 · 결렬 45일+14일 · 원소속 유예 14일) */
function ngtReopenTxt(N,R){ const p=G.players[N.id]; if(R.st==='closed'){ if(N.k!=='fa'||!G.fa||G.fa.closed)return '이 에이전트는 이번 겨울 더 이상 우리와 협상하지 않습니다.'; const n=G.fa.neg&&G.fa.neg[p.id]; return `${dmd(faReopenDay(p.id))}부터 다시 제안할 수 있습니다. 결렬 규칙: FA 시장 개장 45일 뒤(${dsh(G.fa.openDay+45)})이면서 마지막 협상 14일 뒤(${n&&n.lastD!=null?dsh(n.lastD+14):'-'}).`; }
  if(R.next==null)return ''; const ng=N.k==='fa'&&G.fa&&G.fa.neg&&G.fa.neg[p.id]; if(R.st==='grace'||(ng&&ng.grace!=null&&ng.grace===R.next))return `${dmd(R.next)}부터 다시 제안할 수 있습니다. 원소속 구단 유예: 결렬 대신 ${CT_COOL_DAYS}일 협상 중단(이번 겨울 한 번). 다시 결렬되면 45일+14일 규칙이 적용됩니다.`;
  if(R.st==='days'||N.k==='ext'&&p.extNg&&p.extNg.fk==='days'&&p.extNg.fold===R.next)return `첫 제안 뒤 ${CT_ROUND_DAYS}일 안에 마무리하지 못해 협상이 접혔습니다. ${dmd(R.next)}부터 새 협상으로 다시 제안할 수 있습니다.`;
  return `${dmd(R.next)}부터 다시 제안할 수 있습니다(협상 접음: ${CT_COOL_DAYS}일 뒤 다시 열림).`; }
/* 라운드 상태(FA: G.fa.neg · 비FA: p.extNg) */
function ngtRound(N){ const p=G.players[N.id]; if(N.k==='sal')return null; if(N.k==='ret'){ const q=p.retAsk; if(!q)return null; const S=ovsRetNeg(p); return {S,RM:RET_ROUNDS,n:S.n||0,cool:null,last:(S.n||0)===RET_ROUNDS-1,end:q.exp??null}; } const S=N.k==='fa'?(G.fa&&G.fa.neg&&G.fa.neg[p.id])||{}:p.extNg||{}; const ag=hasAgent(p)||N.k==='fa'?agentOf(p):null; const RM=N.k==='fa'?agRoundsMax(p):ctRoundsMax(ag);
  const cool=S.fold!=null&&S.fold>G.day?S.fold:null, back=!cool&&S.d0!=null&&G.day-S.d0>CT_ROUND_DAYS&&(S.rounds||0)>0?S.d0+CT_ROUND_DAYS+1+CT_COOL_DAYS:null, expired=N.k!=='fa'&&back!=null&&back>G.day; /* same as ctGate/ctExpire (Codex long play 12-02: expired window still offered a proposal; cafe 12-18: show the reopen day, reopen after the wait) */
  return {S,RM,n:back!=null&&!expired?0:S.rounds||0,cool,expired,next:expired?back:cool,fk:expired||cool&&S.fk==='days'?'days':null,last:!cool&&!expired&&back==null&&(S.rounds||0)===RM-1,end:S.d0!=null&&back==null?S.d0+CT_ROUND_DAYS:null}; }
/* submit button: why it is off and from when it works again (cafe 12-18: '협상 기한 지남' had no date and never came back) */
function ngtSubmitBtn(N,R,o){ const cool=o.cool, off=o.closed||cool||o.salLock||R&&R.expired, nx=R&&R.next;
  const lab=R&&R.fk==='days'&&nx?`협상 기한 지남 · ${dmd(nx)}부터 다시 제안`:cool?`제안 ${dsh(cool)}부터`:R&&R.last?'제안(마지막 라운드)':'제안';
  return `<button class="btn primary" data-a="ngtSubmit"${off?' disabled':''}${R&&R.fk==='days'&&nx?` title="첫 제안 뒤 ${CT_ROUND_DAYS}일 안에 마무리하지 못해 협상이 접혔습니다. ${CT_COOL_DAYS}일 뒤 새 협상으로 다시 제안할 수 있습니다."`:''}>${lab}</button>`; }
/* 제안 결과 줄: 합의·역제안·거절·검토 중·결렬·접음과 다음에 할 수 있는 일 */
function ngtResOf(N){ const p=G.players[N.id]; if(N.res){ if(N.k==='fa'&&N.res.st==='wait'&&!(G.fa&&G.fa.offers&&G.fa.offers[N.id]))return null; /* 철회한 제안은 '검토 중'이 아니다(검수 11-09r) */ return N.res; }
  if(N.k==='ext'){ const Rd=ngtRound(N); if(Rd&&Rd.fk==='days'&&Rd.next)return {st:'days',next:Rd.next}; } /* cafe 12-18: window fold, before or after the engine settles it */
  if(N.k==='ext'&&p.extLast&&G.day-p.extLast.d<=6){ const c=p.extCounter&&p.extCounter.until>=G.day; const nx=extNextDay(p); if(p.extLast.st==='counter'&&c)return {st:'counter'}; if(nx)return {st:'fold',next:nx}; }
  if(N.k==='ext'){ const nx=extNextDay(p); if(nx)return {st:'fold',next:nx}; } /* a folded talk keeps saying when it reopens */
  if(N.k==='fa'){ const n=G.fa&&G.fa.neg&&G.fa.neg[p.id]; if(n&&n.closed&&!faReopenOk(p.id))return {st:'closed'}; if(n&&n.fold!=null&&n.fold>G.day)return {st:n.grace===n.fold?'grace':'fold',next:n.fold}; }
  return null; }
function ngtResHtml(N){ const R=ngtResOf(N); if(!R)return ''; const nx=ngtReopenTxt(N,R);
  const M={ok:['good','합의',R.sub||'계약이 확정됐습니다.'],
    counter:['warn','역제안','에이전트의 수정 제안입니다. 카드에서 수락·거절하거나 조건을 고쳐 제안하세요. 같은 조건으로 다시 제안해도 수락합니다.'],
    no:['bad','거절',N.k==='sal'?'선수가 요구액을 조금 낮춰 답했습니다. 그 금액이면 바로 합의됩니다.':'조건을 바꿔 다시 제안할 수 있습니다.'],
    market:['bad','거절 · FA 시장을 보겠다고 합니다',nx],
    fold:['bad','에이전트가 협상을 접었습니다',nx||'잠시 뒤 다시 제안할 수 있습니다.'],
    days:['bad','협상 기한 지남',nx],
    cool:['bad','지금은 협상하지 않습니다',nx],
    locked:['bad','이번 주 협상은 끝났습니다',N.k==='sal'?'요구액 이상이면 지금도 바로 합의됩니다. 더 낮게 부르려면 다음 주에 다시 하세요.':nx],
    wait:['warn','검토 중 · 아직 계약 아님',R.shop?`선수가 시장 반응을 보고 ${dsh(R.shop)}쯤 답합니다. 결과는 소식으로 알려 드립니다.`:'다른 구단 조건과 비교해 결정합니다. 사인하면(또는 다른 구단으로 가면) 소식으로 알려 드립니다.'],
    closed:['bad','협상 결렬',nx],
    grace:['bad','결렬 직전 · 원소속 구단이라 한 번 더 기회',nx],
    funds:['bad','FA 계약 자금 부족','제안을 보내지 못했습니다. 협상 라운드·분위기는 바뀌지 않았습니다. 계약금을 줄여 연봉으로 옮기거나 구단주에게 FA 자금을 요청하세요.'],
    owner:['bad','구단주 결재 거절','선수에게 내밀지 못했습니다(라운드·분위기는 그대로). 조건을 낮추거나 연봉이 많은 선수를 먼저 정리하세요.']};
  const m=M[R.st]; if(!m)return ''; return `<div class="ng-res ${m[0]}"><b>${m[1]}</b>${m[2]?`<span>${esc(m[2])}</span>`:''}</div>`; }
/* 지금 걸린 역제안(FA neg.counter · 비FA extCounter · 연봉 협상은 선수가 낮춰 부른 요구액) */
function ngtCtr(N){ const p=G.players[N.id]; if(N.ctrNo)return null;
  if(N.k==='fa'){ const c=G.fa&&G.fa.neg&&G.fa.neg[p.id]&&G.fa.neg[p.id].counter; return c?{terms:c.terms||{years:c.years,annual:c.annual,bonus:0,opt:0},until:null}:null; }
  if(N.k==='ret'){ const c=p.retAsk&&p.retAsk.ng&&p.retAsk.ng.ctr; return c?{terms:{years:c.yrs,annual:c.sal,bonus:0,opt:0},until:p.retAsk.exp??null}:null; }
  if(N.k==='ext'){ const c=p.extCounter&&p.extCounter.until>=G.day?p.extCounter:null; return c?{terms:c.terms||{years:c.years,annual:c.annual,bonus:0,opt:0},until:c.until}:null; }
  const n=salNeg(N.id); return n&&n.st==='open'&&n.cur!=null&&n.ask>n.cur?{terms:{years:1,annual:n.ask,bonus:0,opt:0},until:null}:null; }
/* 역제안 카드: 우리 조건과 바뀐 항목만 줄로 보여 준다(트레이드 수정 제안 카드와 같은 모양) */
function ngtCtrCard(N,C){ const p=G.players[N.id]; const T=N.T, X=C.terms; const L=[]; const mv=(l,a,b)=>{ if((a||0)!==(b||0))L.push(`<li><b>${l}</b> ${money(a||0)} → <em>${money(b||0)}</em></li>`); };
  if((T.years||1)!==(X.years||1))L.push(`<li><b>계약 기간</b> ${T.years}년 → <em>${X.years}년</em></li>`); mv('계약금',T.bonus,X.bonus); mv('연봉',T.annual,X.annual); mv('옵션',T.opt,X.opt);
  if((T.cOpt||0)!==(X.cOpt||0))L.push(`<li><b>구단 연장 옵션</b> ${T.cOpt?'+'+T.cOpt+'년':'없음'} → <em>${X.cOpt?'+'+X.cOpt+'년':'없음'}</em></li>`);
  if(N.k==='fa'&&X.role!=null&&T.role!==X.role)L.push(`<li><b>역할 약속</b> ${roleSet(p)[T.role]||'-'} → <em>${roleSet(p)[X.role]}</em></li>`); if(!!T.ntc!==!!X.ntc)L.push(`<li><b>트레이드 거부권</b> ${T.ntc?'부여':'없음'} → <em>${X.ntc?'부여':'없음'}</em></li>`);
  const k=(N.lk||[]).length; return `<div class="ctr ng-ctr"><span class="eyebrow">에이전트 역제안${C.until?` · ${dsh(C.until)}까지 유효`:''}</span><div class="ctr-o"><p>${esc(N.k==='sal'?`연봉 ${money(X.annual)}`:termsTxt(X,true))}</p>${L.length?`<ul class="ng-diff">${L.join('')}</ul>`:'<span class="small muted">지금 제안서와 같은 조건입니다.</span>'}${k?`<span class="small muted">잠근 조건 ${k}개는 그대로 두었습니다.</span>`:''}<div class="row"><button class="btn small primary" data-a="ngtCounter">수락</button><button class="btn small" data-a="ngtCtrNo">거절</button><button class="btn small" data-a="ngtCtrEdit">고쳐서 다시 제안</button></div></div></div>`; }
/* 대화 기록: FA는 협상 기록(G.fa.neg.log), 비FA는 p.extNg.log, 연봉 협상은 협상 기록(salNeg.log). 첫 줄(요구 조건)은 저장하지 않고 다시 만든다 */
function ngtMsgs(N,D,ag){ const p=G.players[N.id]; let L=[];
  if(N.k==='fa'){ const n=G.fa&&G.fa.neg&&G.fa.neg[p.id]; L=n?n.log.slice():[]; } else if(N.k==='ext')L=(p.extNg&&p.extNg.log||[]).slice(); else if(N.k==='ret')L=(p.retAsk&&p.retAsk.ng&&p.retAsk.ng.log||[]).slice(); else L=((salNeg(N.id)||{}).log||[]).slice();
  const open=N.k==='sal'?`구단 산정안은 ${money((salNeg(p.id)||{}).off||p.sal)}입니다. ${ag?'저희는':'저는'} ${money(D.annual)}은 받아야 한다고 봅니다.`:`${ag?'의뢰인이 원하는 조건입니다.':'제가 원하는 조건입니다.'} ${termsTxt(D,true)}${D.role===0?` · ${roleSet(p)[0]}`:''}${D.ntc?' · 트레이드 거부권':''}.${N.k==='ext'&&agExtTestMarket(p)?' 시장 평가를 받아 보고 싶은 몫까지 넣었습니다.':''}`;
  const who=ag?esc(ag.name):esc(p.name); const mem=ag?agMemTxt(ag,G.user):''; /* 지난 협상 기억(계약 2단계) */
  const line=x=>x.w==='구단'?`<div class="ngm me"><i>우리 제안${x.acc?' · 역제안 수락':''}${x.lk&&x.lk.length?` · 잠금 ${x.lk.length}`:''} <s>${dsh(x.d)}</s></i>${esc(x.tm?termsTxt(x.tm,true):x.t?x.t:x.a!=null?`${x.y?x.y+'년 ':''}연 ${money(x.a)}`:'')}</div>`:`<div class="ngm ag${x.k==='fold'?' bad':''}"><i>${who} <s>${dsh(x.d)}</s></i>${esc(x.t)}</div>`;
  const tail=N.msg?`<div class="ngm sys"><i>운영팀</i>${esc(N.msg)}</div>`:'';
  return `${mem?`<div class="ngm ag"><i>${who} · 지난 협상</i>${esc(mem)}</div>`:''}<div class="ngm ag"><i>${who}</i>${esc(open)}</div>${L.map(line).join('')}${tail}`; }
/* Show the same maximum cash compensation and the same salary assessment
   that faFundsCheck will use when an offer is submitted. */
function ngtFinOffer(N,p){
  const annual=N.T.annual,bonus=N.T.bonus||0,comp=faCompMax(p,G.user),need=annual+bonus+comp;
  const avg=N.T.annual+Math.round(bonus/Math.max(1,N.T.years||1));
  const s=ngtSeasons(N)[0], PX=postCapOut(G.user,s);
  const bids=faOpenBids(G.user,p.id),W=capPayWith(G.user,p.id,avg,s,PX.ids.size?PX.ids:null,bids);
  const left=b3Left(G.user,'s',p.id), r=team(G.user).b3;
  const limit=r&&r.fy===s?b3PayrollLimit(r):null;
  // Settlement includes pending postings. The owner alone may assume departure.
  const counted=PX.ids.size?capPayWith(G.user,p.id,avg,s,null,bids):W;
  return {annual,bonus,comp,need,PX,W,counted,left,limit,bids};
}
function ngtFinStrip(F){
  if(F?.limit==null||F.left==null)return '';
  const pending=F.counted!==F.W;
  const line=(label,v,neg)=>`<span title="${money(Math.abs(v))} ${v<0?neg:'여유'}">${label} <b class="${v<0?'bad':''}">${v<0?money(-v)+' '+neg:'이내'}</b></span>`;
  const after=F.left-F.need;
  const bill=`연봉 ${money(F.annual)} + 계약금 ${money(F.bonus)} + 최대 보상금 ${money(F.comp)}`;
  return `<div class="ng-fin-check" role="status" aria-live="polite" title="첫해 ${bill}">
    <strong>첫해 ${money(F.need)} 사용 <small>${bill}</small>${F.bids?.length?` · 다른 제안 ${F.bids.length}건 반영`:''}</strong><span class="ng-transfer">계약 후 이적자금 <b class="${after<0?'bad':'good'}">${after<0?money(-after)+' 부족':money(after)}</b></span>${line(pending?'연봉 한도(심사)':'연봉 한도',Math.floor(F.limit-F.W.tot),'부족')}${line(pending?'상한(잔류 시)':'상한',Math.floor(F.counted.cap-F.counted.tot),'초과')}</div>`;
}
function ngtWageDelta(N){
  const p=G.players[N.id],s=sponSeason();
  if(!p||p.foreign||ngtSeasons(N)[0]!==s)return 0;
  if(N.k==='fa'||N.k==='ret')return N.T.annual;
  return b3RenewChange(p,N.k==='sal'?Math.max(N.T.annual,salCutFloor(p)):N.T.annual,s);
}
function ngtWageStrip(N){
  const p=G.players[N.id];
  if(!p||p.foreign||!['sal','ext','ret'].includes(N.k))return '';
  const now=signFunds(G.user),delta=ngtWageDelta(N),bonus=N.T.bonus||0,left=now-delta-bonus;
  const floor=N.k==='sal'?salCutFloor(p):0;
  const change=ngtSeasons(N)[0]!==sponSeason()?'다음 시즌부터 적용':N.T.annual<floor?`감액 한도 미달 · 최소 ${money(floor)} 반영`:`${N.k==='sal'?'예산 대비 ':''}연봉 차액 ${delta>0?'+':''}${money(delta)}`;
  return `<div class="ng-fin-check" role="status" aria-live="polite"><strong>${change}${bonus?` · 계약금 ${money(bonus)}`:''}</strong><span>이적자금 <b class="${left<0?'bad':''}">${money(now)} → ${left<0?money(-left)+' 부족':money(left)}</b></span></div>`;
}
/* 12-18 (cafe peppsi): re-signing our own FA or extending our player and the 영입 예산 cannot pay it -> one line to the owner's 내부 FA 잔류 request */
function ngtKeepGap(N,p,F){ if(!p||p.foreign||G.unemp||team(G.user).indie||!b3Of(G.user))return 0; let need=0,left=0;
  if(N.k==='fa'){ if(p.faFrom!==G.user||!F||F.left==null)return 0; need=F.need; left=F.left; }
  else if(N.k==='ext'){ left=signFunds(G.user); need=ngtWageDelta(N)+(N.T.bonus||0); }
  else return 0;
  return need>left?Math.round(need-Math.max(0,left)):0; }
function ngtKeepLink(N,p,F){ const gap=ngtKeepGap(N,p,F); if(!(gap>0))return ''; const why=keepWhyNot(p), lim=ownAskLeft()?'':ownAskNote();
  const tip=`구단주 › 미팅 › '내부 FA 잔류 자금 요청'에서 이 선수 몫(요구 연봉 ${money(keepAmt(p))})을 요청합니다. 다른 자금 요청과 같은 횟수 제한(한 시즌 3번, 45일 간격)을 씁니다. 승인되면 영입 예산에 들어가고, 기한 안에 이 선수와 재계약하지 못하면 돌려받고 구단주 신뢰가 떨어집니다.`;
  return `<div class="ng-keep" role="status"><span>이적자금 <b class="bad">${money(gap)} 부족</b>${why||lim?` · ${esc(why||lim)}`:''}</span><button class="btn" data-a="ngtKeepAsk"${why||lim?' disabled':''}>구단주에게 잔류 자금 요청</button><button type="button" class="hi-i" aria-label="설명 보기" data-tip="${esc(tip)}">?</button></div>`; }
function ngtBudgetRows(N,b,F){
  const bonus=N.T.bonus||0, comp=F?.comp??0, annual=F?.annual??ngtWageDelta(N), need=bonus+comp+annual;
  const s=F?F.left:b3Left(G.user,'s'), left=s??b.roomGoal, lab=s==null?'예산 여유':'현재 이적자금';
  const details=[annual?`${F?'첫해 연봉':'연봉 차액'} ${money(annual)}`:'',bonus?`계약금 ${money(bonus)}`:'계약금 없음',comp?`최대 현금 보상 ${money(comp)}`:'',
    need>0?left<need?`${money(need-left)} 부족`:`계약 후 ${money(left-need)} 남음`:''].filter(Boolean);
  const limit=F?.limit;
  const sign=`<div><i>${lab}</i><b class="num">${money(left)}</b><em class="${need>0&&need>left?'bad':''}">${details.join(' · ')}</em></div>`;
  if(limit==null)return sign;
  const gap=Math.floor(limit-F.W.tot);
  return sign+`<div><i>계약 후 연봉 예산</i><b class="num ${gap<0?'bad':''}">${money(Math.abs(gap))} ${gap<0?'부족':'남음'}</b><em>상위 40명 기준 · 예산 ${money(limit)}${F.PX.amt>0?` · 심사에서만 포스팅 신청자 제외 · 심사액 ${money(F.W.tot)}`:''}</em></div>`;
}
function ngtLevyRow(X,cc){
  const status=cc?.hard?'승인 불가':cc?.small||cc?.grant||cc?.ordered?'승인 범위':cc?`승인 가능성 ${capPLabel(cc.p)}`:`제재금 약 ${money(X.tax)}`;
  const title=cc?.hard?'구단주 허용 한도 초과':cc?'구단주 결재':'상한 초과';
  const info=[X.exempt?`포스팅 복귀 ${money(X.exempt)} 면제`:'',X.taxable?`결산까지 유지하면 ${X.n}회째 초과로 ${money(X.tax)}(${Math.round(capRate(X.n)*100)}%) 납부`:'과세 대상 없음',X.pen?'다음 해 1라운드 지명 9단계 하락':''].filter(Boolean);
  return `<div><i>${title}</i><b class="num ${cc?.hard?'bad':'warn'}">${status}</b><em>${info.join(' · ')}</em></div>`;
}
/* 왼쪽 선수 보고서 */
function ngtReport(N,D,F){ const p=G.players[N.id]; const T=N.T; const b=budget(); let rp=null; try{ rp=scoutReport(p); }catch(e){}
  const ask=Math.round(termsEq(D,D)); let v=ask, XB=null; if(N.k==='ext'){ try{ const x=extParts(p,T.years||1); v=x.faP??x.expFA; if(x.ytf>0&&x.expFA<v*.9)XB={b:x.expFA,ytf:Math.min(x.ytf,T.years||1),y:T.years||1}; if(x.mLo!=null)XB=Object.assign(XB||{},{lo:x.mLo,hi:x.mHi,n:x.mN}); }catch(e){} } /* 12-05b playtest (ovr 63 shown 시장가 1.45억): 시장가 is the FA market price (same mktPrice as FA asks); the reserve-clause blend for pre-FA years is shown apart as the contract basis */ const lo=XB&&XB.lo!=null?XB.lo:round5(v*.9), hi=XB&&XB.hi!=null?XB.hi:round5(v*1.1); /* 12-19: extension = the agent's market range (extRange) */ /* 카페 11-21: 다년계약의 '시장 가치'는 요구액(지금 연봉 하한)이 아니라 예상 FA 시장가 ±10% */
  const stars=`<div class="ng-st"><span><i>현재</i>${rp?(()=>{ try{ return currentAbilityStars(rp); }catch(e){ return '-'; } })():'-'}</span><span><i>잠재</i>${potChipP(p)||'-'}</span></div>`;
  const tot=(T.bonus||0)+T.annual*(T.years||1); const capAvg=T.annual+Math.round((T.bonus||0)/(T.years||1));
  if(N.k==='sal'){ const sb=salBasis(p); const d=T.annual-p.sal; const cc=ngtCapC(N); return `<aside class="ng-rep"><div class="ng-sum">
    <div><i>지금 연봉 · 계약</i><b class="num">${money(p.sal)}</b><em>${esc(ctText(p))}</em></div>${stars}
    <div><i>직전 시즌</i><b>${sb.h?`WAR ${sb.war.toFixed(1)}`:'1군 기록 없음'}</b><em>${esc(sb.band)} · 산정안 인상 기준 +${sb.cap}%</em></div>
    <div><i>인상률</i><b class="num ${d>0?'warn':''}">${d>=0?'+':''}${p.sal?Math.round(d/p.sal*100):0}%</b><em>${money(p.sal)} → ${money(T.annual)}</em></div>
    <div><i>현재 이적자금</i><b class="num">${money(signFunds(G.user))}</b><em>${dobj(G.day).m<=3&&G.day>KD(1,10)?'1월 31일 마감 · 미합의면 구단 마지막 제시액으로 확정':(p.svc||0)>=ARB_SVC?'1월 10일까지 안 되면 연봉조정 신청 가능':'연봉조정 신청 대상 아님'}</em></div>
    ${cc?`<div><i>${cc.hard?'구단주 허용 한도 초과':'구단주 결재 필요'}</i><b class="num ${cc.hard?'bad':'warn'}">${cc.hard?'승인 불가':`승인 가능성 ${capPLabel(cc.p)}`}</b><em>${cc.s}시즌 상위 40명 연봉이 상한을 ${money(cc.over)} 넘습니다</em></div>`:''}</div></aside>`; }
  const [s0]=ngtSeasons(N); const PX=F?F.PX:N.k==='ret'&&!p.foreign?postCapOut(G.user,s0):null; const EX=!F&&N.k==='ext'&&!p.foreign?extCapPay(G.user,p.id,capAvg,s0,s0===sponSeason()?faOpenBids(G.user):[]):null; /* 12-17: the same projection as the extension approval (extCapCheck) */ const W=F?.counted??(EX?{tot:EX.tot,cap:capOf(s0),s:s0}:capPayWith(G.user,p.id,p.foreign?null:capAvg,s0)); const over=W.tot-W.cap;
  const cc=(F?F.W.tot>F.W.cap:over>0)?ngtCapC(N):null; const X=over>0?capTaxEst(over,G.user,s0):null;
  return `<aside class="ng-rep"><div class="ng-sum">
    <div><i>${N.k==='ext'&&XB&&XB.lo!=null?`에이전트가 보는 시장 평가 ${hiI(EXT_RANGE_HELP)}`:'시장 가치(운영팀 추정)'}</i><b class="num">연 ${money(lo)}~${money(hi)}</b><em>${N.k==='fa'?`${p.faGrade}등급 FA · 관심 구단 ${Object.keys(G.fa.ai[p.id]||{}).length}곳`:`${XB&&XB.lo!=null?(XB.n>=2?`비슷한 값을 낼 구단 ${XB.n}곳`:'경쟁 구단 적음'):'예상 FA 시장가 기준'}${ask>hi?' · 요구는 지금 연봉 기준이라 더 높습니다':''}${XB&&XB.b!=null?` · 이 계약 기준액 연 ${money(XB.b)}(${XB.ytf>=XB.y?'계약 기간 전체가 FA 전이라 보류권 연봉 기준':`FA 전 ${XB.ytf}시즌은 보류권 연봉 기준`})`:''}`}</em></div>
    <div><i>지금 연봉 · 계약</i><b class="num">${money(p.faPrevSal&&N.k==='fa'?p.faPrevSal:p.sal)}</b><em>${N.k==='fa'?`원소속 ${esc(tshort(p.faFrom))}`:esc(ctText(p))}</em></div>${stars}
    <div><i>적용 시즌 · 보장 총액</i><b class="num">${ngtSeasons(N).join('~')} · ${money(tot)}</b><em>${T.opt?`옵션 포함 최대 ${money(tot+T.opt*(T.years||1))}`:'옵션 없음'}</em></div>
    ${ngtCashRow(T,s0,p.foreign?null:capAvg)}
    <div><i>${W.s}시즌 상한 합계(계약 후)</i><b class="num ${over>0?'bad':''}">${money(W.tot)}</b><em>상한 ${money(W.cap)}${over>0?` · ${money(over)} 초과`:` · 여유 ${money(Math.floor(-over))}`} · 상한 반영 연 ${money(capAvg)}${PX?.amt>0?' · 포스팅 신청자가 남는 경우입니다. 이적이 확정되면 다시 계산합니다.':''}${EX?.X.n>0?` · 올 시즌 뒤 FA 예정 ${EX.X.n}명(${money(EX.X.amt)}) 제외`:''}</em></div>
    ${X?ngtLevyRow(X,cc):''}
    ${ngtBudgetRows(N,b,F)}
    ${N.k==='fa'&&faCompTxt(p)?`<div><i>영입 보상</i><em>${esc(faCompTxt(p))}</em></div>`:''}</div></aside>`; }
/* 연도별 현금 지출(접는 줄): 계약금은 합의 때 바로(지금 결산 연도), 연봉은 계약 시즌마다, 옵션은 달성할 때만. 상한 반영액(연봉 + 계약금 ÷ 기간)은 따로 적는다(외부 검수 11-17: 3칸 협상 화면에서 빠짐) */
function ngtCashRow(T,s0,capAvg){ if(!T||(T.years||1)<2&&!(T.bonus>0))return ''; let cy=[]; try{ cy=ctCashYears(T,s0); }catch(e){ return ''; } if(!cy.length)return '';
  const row=x=>`<li><span class="num">${x.y}</span><b class="num">${money(x.v)}</b><em>${[x.bon?`계약금 ${money(x.bon)}`:'',x.sal?`연봉 ${money(x.sal)}`:'',T.opt>0&&x.sal?`옵션(달성 시) 최대 +${money(T.opt)}`:'',capAvg!=null&&x.y>=s0?`상한 반영 ${money(capAvg)}`:''].filter(Boolean).join(' · ')}</em></li>`;
  return `<details class="ng-cash"><summary><i>연도별 지출</i><b class="num">${cy.map(x=>money(x.v)).join(' / ')}</b></summary><ul>${cy.map(row).join('')}</ul><p class="small muted">${T.bonus>0?`계약금은 합의 때 바로 지급이 확정되어 영입 예산에서 빠지고 현금은 ${sponSeason()}년 결산에 반영됩니다. `:''}연봉은 ${s0}시즌부터${T.opt>0?' · 옵션은 달성한 해에만 더 나갑니다':''}${capAvg!=null?' · 상한 반영액은 연봉에 계약금을 기간으로 나눠 더한 값':''}</p></details>`; }
/* 오른쪽 에이전트 칸 */
function ngtChat(N,D){ const p=G.players[N.id]; const ag=hasAgent(p)||N.k==='fa'?agentOf(p):null; const fn=N.k==='fa'&&G.fa&&G.fa.neg?G.fa.neg[p.id]:null; const R=ngtRound(N); const C=ngtCtr(N);
  const expr=fn?(fn.counter?'flat':fn.hot||fn.deal?'smile':fn.mood<40?'angry':null):null; const st=ag?(AG_STYLE[ag.style]||AG_STYLE.rel):null; const pf=ag?agPref(ag):null;
  const head=`<div class="ng-agc">${ag?agAv(ag,expr):avImg(p)}<div><b>${ag?esc(ag.name):esc(p.name)+' 본인'}</b><span class="small muted">${ag?`<button class="lnk" data-a="agSel" data-v="${ag.id}">${esc(ag.firm)}</button> · ${esc(st.l)} · 경력 ${ag.exp||1}년 · 친분 ${agRelLab(agRel(ag))}`:'에이전트 없이 직접 협상합니다 · 수수료 없음'}</span>${ag&&N.k!=='sal'?`<span class="small muted ng-fee">수수료는 선수가 냅니다(${agFee(ag)}%, 상한 ${AG_FEE_CAP}%). 그래서 ${AG_PREF_L[pf]}을(를) 먼저 챙깁니다.</span>`:!ag&&N.k!=='sal'?'<span class="small muted ng-fee">요구가 소박한 대신 원소속 구단 정을 크게 봅니다.</span>':''}</div></div>`;
  const left=R?Math.max(0,R.RM-Math.min(R.n,R.RM)):0; const md=fn?fn.mood:N.k==='fa'?faMood0(p):null; const mc=md==null?'':md>=60?'good':md>=35?'warn':'bad';
  const rc=R&&(R.cool||(R.expired?R.next:null)); /* window fold not settled yet counts as stopped too (12-18) */
  const rd=R?`<div class="ng-rdw"><div class="ng-kpi"><div class="ng-kp ${rc?'bad':left<=1?'warn':''}"><i>남은 제안 횟수</i><b class="num">${rc?'중단':`${left}회`}</b><em>${rc?`${dsh(rc)}부터 다시`:`${R.RM}회 중 ${Math.min(R.n,R.RM)}회 사용${R.end!=null?` · ${dsh(R.end)}까지`:''}`}</em></div>${md!=null?`<div class="ng-kp ${mc}"><i>협상 분위기</i><b class="num">${md} · ${ngtMoodLab(md)}</b><em>${FA_CLOSE_MOOD} 아래로 내려가면 결렬</em><span class="gauge"><i style="width:${md}%;background:var(--${mc})"></i></span></div>`:''}</div>${R.last?'<div class="ng-rd small"><span class="warn">다음 제안이 마지막입니다</span></div>':''}</div>`:'<div class="ng-rd small"><span>한 주에 한 번 제시</span></div>';
  return `<aside class="ng-chat${N.chatOpen?' open':''}">${head}${rd}<div class="ng-msgs" aria-live="polite">${ngtMsgs(N,D,ag)}</div><button class="ng-more small" data-a="ngtChat">${N.chatOpen?'대화 접기':'대화 전체 보기'}</button>${C?ngtCtrCard(N,C):''}</aside>`; }
/* 협상 왼쪽 선수 카드(owner 12-01, 농구 FM류 협상 화면 참고): 능력·유형·성격·기분·원하는 조건·부상 */
function ngtPlayer(N,D){ const p=G.players[N.id]; if(!p)return ''; try{ initPers(p); }catch(e){} const rp=scoutReport(p), r=(k,l)=>`<div><dt>${l}</dt><dd>${esc(mentalRead(p,k).t)}</dd></div>`;
  let sty=''; try{ sty=RF_STY_L[rfStyleOf(p.r,!!p.isP,p.isP?(isSPr(p)?'SP':'RP'):null)]||''; }catch(e){}
  const mor=p.mor??60, ml=mor>=75?'좋음':mor>=55?'보통':mor>=40?'불만':'나쁨', inj=(p.injHist||[]).filter(h=>h&&h.y>=G.year-2).length;
  const want=D&&D.annual?`${D.years?D.years+'년 · ':''}연 ${money(D.annual)}${D.bonus?` · 계약금 ${money(D.bonus)}`:''}`:'-';
  return `<section class="ng-pl"><div class="ng-pl-h">${avImg(p)}<div><b>${esc(p.name)}</b><span class="small muted">${esc(posLabel(p))} · ${p.age}세${(p.isP?p.th:p.bt)?` · ${esc(p.isP?p.th:p.bt)}${p.isP?'투':'타'}`:''}</span></div></div>
    <dl class="ng-pl-d"><div><dt>현재 · 잠재</dt><dd>${rchipRep(rp)}</dd></div>${sty?`<div><dt>유형</dt><dd>${esc(sty)}</dd></div>`:''}<div><dt>원하는 조건</dt><dd>${esc(want)}</dd></div><div><dt>지금 계약</dt><dd>${money(p.sal)} · ${esc(ctText(p))}</dd></div></dl>
    <h4>성격 · 기분</h4><dl class="ng-pl-d">${r('pro','성실함')}${r('amb','야망')}${r('loy','충성')}${r('temp','기질')}<div><dt>지금 기분</dt><dd class="${mor>=55?'good':mor<40?'bad':''}">${ml}</dd></div></dl>
    ${inj?`<p class="small warn">최근 2시즌 부상 ${inj}번</p>`:''}<p class="small muted">성격은 스카우트·코치가 파악한 만큼만 보입니다. 충성이 높으면 우리 구단에 남는 쪽을, 야망이 높으면 돈과 우승을 더 봅니다.</p></section>`; }
const EXT_RANGE_HELP='에이전트가 FA 시장에서 받을 수 있다고 보는 연봉 범위입니다. 하단은 시장이 차가울 때, 상단은 여러 구단이 경쟁 입찰할 때의 값입니다. 비슷한 값을 낼 구단이 많고 FA가 멀수록 범위가 넓어집니다. 시장 평가를 원하는 젊은 선수는 상단 쪽을, 보장을 원하는 베테랑은 하단 쪽이나 그 아래를 요구합니다.';
function ngtExtBasis(p,years){
  const x=extParts(p,years), m=Math.round((x.mkt-1)*100);
  const market=x.faP??x.expFA, fl=extFloor(p,years), d=ngtExtDem(p,years), rg=x.mLo!=null?`시장 평가 연 <b>${money(x.mLo)}~${money(x.mHi)}</b>`:`예상 FA 시장가 연 <b>${money(market)}</b>`;
  // Service years affect the offer, not the player's estimated FA price.
  const base=x.ytf>0&&market!==x.expFA?` · 이 계약 기준액 연 <b>${money(x.expFA)}</b>`:'';
  let minimum='';
  if(extHeld(p)){
    const why=fl<p.sal?`자진 삭감 한도 ${EXT_VOL_CUT*100}%`:'남은 계약의 연봉 보장';
    minimum=`<p class="small">${years}년 계약 시 연봉 하한 <b>${money(fl)}</b> · ${why}</p>`;
  }else if(fl&&d<=fl){
    const cut=fl<p.sal?(extFloor(p,1)>=p.sal?` − ${years}년 보장 할인 ${Math.round((1-fl/p.sal)*100)}%`:'의 감액 한도'):'';
    minimum=`<p class="small">${years}년 하한 연 <b>${money(fl)}</b> = 지금 연봉 ${money(p.sal)}${cut} · 요구액은 이 하한을 기준으로 합니다.</p>`;
  }
  return `<div class="ng-why"><span class="eyebrow">요구액 근거 · 전력분석팀</span>
    <p class="small">${x.ytf?`FA까지 ${x.ytf}시즌`:'지금 FA 자격'} · FA 시장 분위기 <b>${faMktLabel(x.mkt)}</b>(${m>=0?'+':''}${m}%) · ${rg}${base}</p>
    <p class="small muted keep">${x.why.map(esc).join(' · ')}</p>${minimum}</div>`;
}
function ngtSheet(){ const N=UI.ngt; const p=G.players[N.id]; if(!p)return ''; const D=ngtDemand(N); const T=N.T;
  const fn=N.k==='fa'&&G.fa&&G.fa.neg?G.fa.neg[p.id]:null; const [gc,gt]=ngtGap(N,D); const R=ngtRound(N); const C=ngtCtr(N);
  const closed=fn&&fn.closed&&!(N.k==='fa'&&faReopenOk(p.id)); /* 다시 열 수 있는 날이 되면 제안 버튼을 살린다 */
  const cool=R&&R.cool; const salLock=N.k==='sal'&&salWeekLocked(salNeg(N.id),T.annual);
  const tot=(T.bonus||0)+T.annual*(T.years||1); const nAI=N.k==='fa'?Object.keys(G.fa.ai[p.id]||{}).length:0; const dl=N.k==='fa'?faDL():null;
  const F=N.k==='fa'&&!p.foreign?ngtFinOffer(N,p):null;
  const allLk=!ngtSim(N)&&['annual','bonus'].every(f=>(N.lk||[]).includes(f));
  return `<div class="scrim" data-a="ngtClose"><div class="sheet gut ngt ngt3 ctw" data-stop="1" role="dialog" aria-label="계약 협상">
    <div class="sheet-head"><div class="ng-h">${avImg(p)}<div><span class="eyebrow">${NGT_K[N.k]} · ${esc(posLabel(p))} · ${p.age}세</span><h2 class="sec">${esc(p.name)}</h2><span class="small muted">${N.k==='ret'&&p.retAsk?`${esc(p.retAsk.lg||'해외')} ${p.retAsk.n||''}년 뒤 복귀 · ${ovsRetPost(p)?`포스팅 · 보류권이 있어 우리 구단과만 계약 · 기한 ${dsh(p.retAsk.exp)} 넘기면 구단안 1년 연 ${money(ovsRetImpSal(p))}`:`해외 FA · 원소속 우선협상 · 기한 ${dsh(p.retAsk.exp)}`}`:N.k==='fa'?`${p.faGrade}등급 FA · 관심 구단 ${nAI}곳 · 마감 ${dsh(dl)}(D-${Math.max(0,dl-G.day)})`:`지금 연봉 ${money(p.sal)} · ${ctText(p)}`}${!p.foreign&&N.k!=='sal'?` · ${esc(milText(p))}`:''}</span></div></div><button class="x" data-a="ngtClose" aria-label="닫기">×</button></div>
    ${ngtResHtml(N)}
    <div class="ng3 ctw3">
      <div class="ctw-l">${ctwHeadInfo(N.k,p,N)}${ngtChat(N,D)}<details class="ctw-pl"><summary>선수 성격 · 기분</summary>${ngtPlayer(N,D)}</details></div>
      <div class="ng-right ctw-m"><section class="ng-mid"><h3 class="ctw-h">조건</h3>
        ${N.k==='ext'?ngtExtBasis(p,T.years):''}
        ${ngtMil(N)}${p.postPromise&&p.team===G.user?`<div class="ng-mil small"><b>포스팅 약속</b> ${p.postPromise}년 포스팅 허락을 약속했습니다. 이 계약을 맺어도 약속은 남습니다.</div>`:''}
        <div class="ng-rows">${ngtRows(N,D)}</div>
        <div class="ng-kept">${N.k==='ext'&&N.kept?`<div class="note warn small">기간을 바꿨지만 직접 정한 금액은 그대로 두었습니다. ${T.years}년 기준 요구는 ${esc(termsTxt(D,true))}입니다.</div>`:''}</div>
        <div class="ng-tot ng-gap ${gc}"><span><i>제안서</i><b class="num">${N.k==='sal'?money(T.annual):`${T.years}년 총 ${money(tot)}`}</b></span><span><i>요구 대비</i><b>${gt}</b></span>${allLk?'<span class="small warn">금액을 모두 잠갔습니다. 모자라면 에이전트가 풀 잠금을 알려 줍니다.</span>':''}${N.k==='fa'?`<span class="small muted">${esc(agCtxTxt(p,nAI,dl)||'아직 다른 구단 제안은 없습니다.')}</span>`:''}</div>
      </section>
      ${ngtReport(N,D,F)}</div>
      <aside class="ctw-r">${ctwRight(N,D)}</aside>
    </div>
    ${N.k==='fa'&&!closed&&G.day>=G.fa.openDay?faRivalHtml(p,false):''}
    <div class="ng-acts">
      ${F?ngtFinStrip(F):ngtWageStrip(N)}${ngtKeepLink(N,p,F)}
      ${closed?`<span class="note bad small">에이전트가 협상을 끝냈습니다. ${esc(ngtReopenTxt(N,{st:'closed'}))}</span>`:''}
      <button class="btn" data-a="ngtDemand"${closed?' disabled':''}>요구대로 채우기</button>${N.k==='fa'&&!closed&&G.day>=G.fa.openDay&&(()=>{ try{ const V=faRivalView(p.id); return V&&!V.dBeats; }catch(e){ return false; } })()?'<button class="btn" data-a="ngtBeat" title="요구 묶음 모양 그대로, 다른 구단 최고 조건보다 앞서는 금액으로 채웁니다(결재·예산은 제안할 때 확인)">다른 구단 넘기기</button>':''}${N.k==='fa'&&G.fa.offers[p.id]?'<button class="btn danger" data-a="ngtWithdraw">제안 철회</button>':''}
      <button class="btn ng-close" data-a="ngtClose">닫기</button>
      <button class="btn" data-a="ngtCounter"${C&&!closed?'':' disabled'}>역제안 수락</button>
      ${ngtSubmitBtn(N,R,{closed,cool,salLock})}</div></div></div>`; }
function ngtSet(v){ const N=UI.ngt; if(!N)return; const [f,x]=v.split(':'); const T=N.T;
  if(x[0]==='='&&f.startsWith('pm.')){ const k=f.slice(3), raw=x.slice(1), p=G.players[N.id]; const P=T.pm={...(T.pm||{})}; if(ctwPmSet(P,p,k,raw,pmStartY(N.k,p))){} else if(k==='ptc')P.ptc=pmPtC(p,raw); else if(k==='sg')P.sg=PM_SG[raw]?raw:''; else if(k==='pt'||k==='po')P[k]=clamp(Math.round(+raw)||0,0,k==='pt'?2:EXT_YMAX);
    P.ptc=pmPtC(p,P.ptc); P.n=P.pt>0?pmPtN(p,P.ptc,P.pt):0; if(!P.sg)delete P.sg; return; } /* 약속 탭 */
  if(x[0]==='='){ const raw=x.slice(1); if(f==='optC'){ if(OPT_CRIT[raw])T.optC=raw; return; } const val=+raw; if(f==='role'&&val<0){ T.role=null; return; } if(f==='ntc')T.ntc=!!val; else if(f==='years'){ ngtYears(N,val); if(N.k==='ext')N.msg=null; } else T[f]=val; }
  else { T[f]=Math.max(f==='annual'?Math.max(MIN_SAL,minSalOf(ctSeason())):0,Math.round((T[f]||0)+(+x))||0); N.ed=true; N.kept=false; }
  if(T.pOut&&(T.pOut>=(T.years||1)||(N.k==='ext'&&T.pOut<pOutMin(G.players[N.id],ngtSeasons(N)[0]))))T.pOut=0; /* 옵트아웃은 계약 기간 안쪽, 비FA는 FA 자격이 생기는 해부터 */
  if(f==='bonus'||f==='opt')T[f]=Math.max(0,Math.round(T[f]||0)); }
function ngtLock(f){ const N=UI.ngt; if(!N)return; const L=N.lk=N.lk||[]; const i=L.indexOf(f); if(i>=0)L.splice(i,1); else L.push(f); }
function ngtSubmit(fromSalaryCounter=false){ const N=UI.ngt; if(!N||!(N.k==='sal'&&fromSalaryCounter)&&!contractMoneyValid())return; const p=G.players[N.id]; const T=ngtClean(N.T); const lk=(N.lk||[]).slice(); N.ctrNo=false;
  if(N.k==='fa'){ if(faOutBlocked(G.user,p)){ N.msg=`이번 겨울 다른 구단 FA는 ${faCapN()}명까지만 영입할 수 있습니다(${ASSOC.s} 규약 제173조).`; return; }
    { const cc=ngtCapC(N); if(cc&&!cc.ok){ N.msg=cc.msg; N.res={st:'owner'}; return; } } /* 협상이 열리기 전에 미리 넣는 조건도 결재부터 */
    if(G.day<G.fa.openDay){ const D=termsDemand(p,'fa',{annual:faWantA(p),years:p.ask.years}); G.fa.offers[p.id]={annual:Math.round(termsVal(T,D)),years:T.years,terms:T,lock:lk}; N.msg=dmd(G.fa.openDay)+' 협상이 열리면 에이전트가 답합니다. 조건은 미리 넣어 두었습니다.'; return; }
    const n0=negOf(p.id).log.length; const r=faNegotiate(p.id,{annual:T.annual,years:T.years,terms:T,lock:lk}); UI.faMsg={id:p.id,t:r.msg}; if(p.team===G.user){ UI.ngt=null; UI.stamp={title:'FA 계약',msg:r.msg}; return; } if(r.owner){ N.msg=r.msg; N.res={st:r.funds?'funds':'owner'}; return; } N.msg=negOf(p.id).log.length>n0?null:r.msg.replace(/^[^:]+: /,''); N.res=r.st?{st:r.st,shop:r.shop,next:r.st==='fold'||r.st==='cool'||r.st==='grace'?negOf(p.id).fold:null}:null; return; }
  if(N.k==='ret'){ const r=ovsRetOffer(p,T.annual,T.years); if(r.st==='ok'){ UI.ngt=null; UI.stamp={title:'해외 복귀 계약',msg:r.msg}; return; } N.msg=r.msg; N.res={st:r.st==='na'?'closed':r.st==='fold'?'no':r.st}; return; }
  if(N.k==='ext'){ const r=offerExtension(p.id,T.annual,T.years,false,T,lk); N.msg=r.st==='owner'||r.st==='na'?r.msg:null; N.res=r.st?{st:r.st,next:r.next??(p.extLast||{}).next}:null; if(r.ok){ UI.stamp={title:'다년계약 합의',msg:`${p.name} · ${termsTxt(T,true)} · ${r.now?'바로 적용':'다음 시즌부터 적용'}`}; UI.ngt=null; } return; }
  const cc0=ngtCapC(N); const n=salNeg(N.id); const r=salOffer(p.id,T.annual); if(cc0&&!cc0.ok&&r===cc0.msg){ N.msg=r; N.res={st:'owner'}; return; } UI.ctMsg=r; const sn=salNeg(p.id)||{};
  if(n&&!/이번 주에는/.test(r)){ const L=n.log=n.log||[]; L.push({d:G.day,w:'구단',a:Math.round(T.annual)},{d:G.day,w:'에이전트',t:r.replace(/^[^:]+: /,'')}); if(L.length>8)L.splice(0,L.length-8); } else N.msg=r.replace(/^[^:]+: /,''); /* 연봉 협상 대화 기록(그 겨울 협상이 끝나면 함께 지워진다) */
  if(sn.st==='ok'){ UI.stamp={title:'연봉 합의',msg:`${p.name} · ${money(p.newSal??T.annual)}`}; UI.ngt=null; } else N.res={st:/이번 주에는/.test(r)?'locked':'no'}; }
function ngtCounter(){ const N=UI.ngt; const p=G.players[N.id]; N.ctrNo=false;
  if(N.k==='fa'){ const cc=faCapCheck(p,(G.fa&&G.fa.neg&&G.fa.neg[p.id]||{}).counter); if(cc&&!cc.ok){ N.msg=cc.msg+' 역제안은 그대로 둡니다.'; N.res={st:'owner'}; return; } const r=faAcceptCounter(p.id); UI.faMsg={id:p.id,t:r}; N.msg=r; if(p.team===G.user){ UI.ngt=null; UI.stamp={title:'FA 계약',msg:r}; } else N.res={st:'wait'}; return; }
  if(N.k==='sal'){ const C=ngtCtr(N); if(!C)return; N.T.annual=C.terms.annual; ngtSubmit(true); return; /* accept these exact stored terms, not the amount still in the offer input */ }
  if(N.k==='ret'){ const r=ovsRetCounterOk(p); if(r.st==='ok'){ UI.ngt=null; UI.stamp={title:'해외 복귀 계약',msg:r.msg}; return; } N.msg=r.msg; N.res={st:r.st==='na'?'closed':r.st==='fold'?'no':r.st}; return; }
  const c=p.extCounter; if(!c)return; const r=offerExtension(p.id,c.annual,c.years,true,c.terms||null); N.msg=r.st==='owner'?r.msg:null; N.res=r.st?{st:r.st,next:r.next}:null; if(r.ok){ UI.stamp={title:'다년계약 합의',msg:`${p.name} · ${c.terms?termsTxt(c.terms,true):`${c.years}년 연 ${money(c.annual)}`} · ${r.now?'바로 적용':'다음 시즌부터 적용'}`}; UI.ngt=null; } }
/* 역제안 거절: 카드를 내리고 지금 제안서로 돌아간다(에이전트 쪽 조건은 지운다) */
function ngtCtrNo(){ const N=UI.ngt; const p=G.players[N.id]; if(N.k==='fa'){ const n=G.fa&&G.fa.neg&&G.fa.neg[p.id]; if(n&&n.counter){ n.counter=null; n.log.push({d:G.day,w:'구단',t:'역제안 거절',a:null}); } } else if(N.k==='ext')delete p.extCounter; else if(N.k==='ret'&&p.retAsk&&p.retAsk.ng)p.retAsk.ng.ctr=null; N.ctrNo=true; N.res=null; N.msg='역제안을 거절했습니다. 조건을 바꿔 다시 제안할 수 있습니다.'; }
/* 역제안을 바탕으로 고치기: 카드 조건을 제안서로 옮긴다(그대로 내면 수락과 같다) */
function ngtCtrEdit(){ const N=UI.ngt; const C=ngtCtr(N); if(!C)return; N.T={...N.T,...ngtClean(C.terms)}; if(N.k!=='sal'&&!N.T.optC)N.T.optC=optCrit(G.players[N.id]); N.ed=true; N.kept=false; N.msg='역제안 조건을 제안서로 옮겼습니다. 고쳐서 제안하세요.'; }
/* 입구 버튼: 지금 우리 제안 요약 */
function ngtDoor(k,p){ const o=k==='fa'?G.fa.offers[p.id]:null; const ag=hasAgent(p)?agentOf(p):null;
  const cur=o?(o.terms?termsTxt(o.terms,true):`${o.years}년 연 ${money(o.annual)}`)+(o.rej?' (선수가 거절함)':''):null;
  return `<button class="mt-door" data-a="ngtOpen" data-v="${k}:${p.id}">${ag?agAv(ag):avImg(p)}<span><b>협상</b><i>${ag?`${esc(ag.name)} 에이전트 · ${esc(ag.firm)}`:`${esc(p.name)} 본인과 협상`}</i><i>${cur?`지금 우리 제안: ${esc(cur)}`:k==='fa'?`요구 ${p.ask.years}년 연 ${money(p.ask.annual)} 수준`:'기간 · 계약금 · 연봉 · 옵션을 정해 제안합니다'}</i></span><em>›</em></button>`; }
