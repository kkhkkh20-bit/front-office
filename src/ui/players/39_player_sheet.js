/* ---------- 선수 카드와 경기 기록 ---------- */
function statTable(p){ return statTable0(p)+psTable(p); }
/* 포스트시즌 기록(모든 구단, 2026-11-12 업데이트 이후): 정규시즌 표와 따로 */
function psTable(p,bare){ const Y=p.psY; if(!Y)return ''; const ys0=Object.keys(Y).map(Number).sort((a,b)=>b-a); if(!ys0.length)return ''; const side=(o,isP)=>o&&o.isP==null?(isP===!!p.isP?o:null):psSide(o,isP); /* two-way: the other side's postseason line (row.tw) gets its own table (review #38 12-02); a row without isP is the main side */
  const keyOf=isP=>isP?'pps-p':'pps-b', wrap=h=>typeof colTableWrap==='function'?colTableWrap(h,'st-colw'):`<div class="tw">${h}</div>`;
  const tbl=(isP,head)=>{ const ys=ys0.filter(y=>side(Y[y],isP)); if(!ys.length)return ''; const tot={g:0}; for(const y of ys){ const o=side(Y[y],isP); for(const k in o)if(typeof o[k]==='number')tot[k]=(tot[k]||0)+o[k]; }
    const rows=[...(ys.length>1?[{l:'통산',o:tot,t:'',sum:1}]:[]),...ys.map(y=>({l:y,o:side(Y[y],isP),t:Y[y].t!=null&&G.teams[Y[y].t]?uiClubSeason(Y[y].t,y):''}))];
    return head+wrap(recTable(keyOf(isP),isP?PS_COLS_P:PS_COLS_B,rows,{lead:[['시즌',r=>r.l],['구단',r=>r.t]],title:isP?'포스트시즌 열 설정 · 투수':'포스트시즌 열 설정 · 타자',def:isP?PS_DEF_P:PS_DEF_B,tr:r=>r.sum?' class="st-sum"':''})); };
  /* bare: the record tab's 포스트시즌 view draws its own head (the column button sits in its .st-head) */
  const hd=(t,isP)=>recHead(t,keyOf(isP)), a=tbl(!!p.isP,bare?'':hd('포스트시즌',!!p.isP)), b=tbl(!p.isP,hd(`포스트시즌 ${p.isP?'타격':'투구'}(이도류)`,!p.isP)); return a||b?(a||(bare?'':`<div class="eyebrow">포스트시즌</div>`))+b:''; }
const psKey=p=>p.isP?'pps-p':'pps-b';
/* record tables (12-20): the shared colTable/colHead; rule-test evals of this file have no column editor: all columns, plain head (like stColTable) */
const recTable=(key,defs,rows,o)=>typeof colTable==='function'?colTable(key,defs,rows,o):`<table class="st-colt"><thead><tr>${(o.lead||[]).map(l=>`<th>${l[0]}</th>`).join('')}${defs.map(d=>`<th>${d[1]}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr${o.tr?o.tr(r):''}>${(o.lead||[]).map(l=>`<td>${l[1](r)}</td>`).join('')}${defs.map(d=>`<td>${d[2](r)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const recHead=(t,key)=>typeof colHead==='function'?colHead(t,key):`<div class="eyebrow">${t}</div>`;
/* cafe 12-19 (기록 표 통일): postseason columns, one def per column (shared column editor); defaults = the columns shown before */
const psOps=o=>{ const ob=obpOf(o) /* 정규시즌과 같은 출루율(희생플라이 분모 포함, 검수 11-17 #208) */, sl=o.ab?((o.h||0)+(o.d||0)+2*(o.tr||0)+3*(o.hr||0))/o.ab:0; return (ob+sl).toFixed(3).replace(/^0/,''); };
const psAvg=o=>o.ab?((o.h||0)/o.ab).toFixed(3).replace(/^0/,''):'-';
const PS_COLS_B=[['g','경기',r=>r.o.g],['pa','타석',r=>r.o.pa||0],['ab','타수',r=>r.o.ab||0],['avg','타율',r=>psAvg(r.o)],['h','안타',r=>r.o.h||0],['hr','홈런',r=>r.o.hr||0],['rbi','타점',r=>r.o.rbi||0],['bb','볼넷',r=>r.o.bb||0],['so','삼진',r=>r.o.so||0],['ops','OPS',r=>psOps(r.o),{key:1}]], PS_DEF_B=['g','pa','ab','avg','hr','rbi','ops'];
const PS_COLS_P=[['g','경기',r=>r.o.g],['ip','이닝',r=>ipStr(r.o.outs||0)],['wls','승-패-세',r=>`${r.o.w||0}-${r.o.l||0}${r.o.sv?`-${r.o.sv}`:''}`],['era','ERA',r=>r.o.outs?((r.o.er||0)*27/r.o.outs).toFixed(2):'-',{key:1}],['so','탈삼진',r=>r.o.so||0],['bb','볼넷',r=>r.o.bb??'-'],['h','피안타',r=>r.o.h??'-']], PS_DEF_P=['g','ip','wls','era','so'];
/* 통산 기록 범위(국사왕 11-15 #7): 1군만 · 2군 포함 · 2군만. 기본 1군만, 고른 값은 이번 접속 동안 UI에 남긴다. 2군 기록이 없는 선수는 고를 것이 없어 그대로 */
/* 시즌 통계 묶음(카페 11-17): 기록 표 먼저, 1군만·2군 포함·2군만 단추는 표 아래. 정규시즌·포스트시즌은 따로 보는 탭(OOTP처럼). 포스트시즌은 p.psY(정규시즌 hist와 따로 쌓임) */
/* lvHead: 능력 탭(카페 국사왕 11-17)은 1군만·2군 포함·2군만 단추를 제목 줄(정규시즌·포스트시즌 왼쪽)에 둬 표 높이를 더 쓴다 */
/* Fielding tab (classic records, 11-22): per season, club and position from the 1군 regular-season lines (h.fd). PO = putouts, A = assists, E = errors,
   innings from defensive outs, fielding % = (PO+A)/(PO+A+E); catchers add steals allowed, caught stealing and CS%. Career row per position at the bottom */
const FD_POS=['P','C','1B','2B','3B','SS','LF','CF','RF'];
function fdTable(p){ const rows=[]; const car={}; const hs=(p.hist||[]).filter(h=>h.lvl==='1군'&&!h.y2&&h.fd).sort((a,b)=>b.y-a.y);
  for(const h of hs)for(const pos of FD_POS){ const r=h.fd[pos]; if(!r)continue; rows.push({y:h.y,t:h.t,pos,r}); const c=car[pos]||(car[pos]={g:0,o:0,po:0,a:0,e:0,sb:0,cs:0,pb:0}); for(const k in c)c[k]+=r[k]||0; }
  if(p.rsField?.length)return rsFieldTable(p,rows);
  if(!rows.length)return '<p class="small muted keep">수비 기록이 없습니다. 수비 기록(풋아웃·어시스트·실책·수비 이닝)은 2026-11-22 업데이트 이후 치른 1군 정규시즌 경기부터 쌓입니다.</p>';
  const anyC=rows.some(x=>x.pos==='C');
  const R=[...rows.map(x=>({y:x.y,club:uiClubSeason(x.t,x.y),pos:x.pos,r:x.r})),...FD_POS.filter(pos=>car[pos]).map(pos=>({y:'통산',club:'',pos,r:car[pos],tot:1}))];
  return fdColTable(R,anyC,false)+`<p class="small muted">1군 정규시즌 · PO 풋아웃(직접 잡은 아웃) · A 어시스트(송구로 도운 아웃) · E 실책 · 2026-11-22 업데이트 이후 경기부터</p>`; }
/* 연봉·계약 표(예전 '요약' 탭): 우리 선수 관리 탭과 창단 드래프트 후보 */
function ctKvHtml(p){ return `<dl class="kv"><dt>연봉</dt><dd>${money(p.sal)}${milPayOff(p)?' · 군 복무 중 지급 정지':''}</dd><dt>계약</dt><dd>${p.extNext?`다년 합의(${p.extNext.years}년, 다음 시즌부터)`:p.faC?`${ctText(p)} · ${ctLastSeason(p)}시즌까지`:p.foreign?ctText(p):`단년 · ${ctText(p)}`}</dd>${ctMoneyKv(p)}${(()=>{ let t=''; try{ t=ctClauseTxt(p); }catch(e){} return t?`<dt>계약 조항</dt><dd>${esc(t)}</dd>`:''; })()}${p.foreign?'':`<dt>등록 연차</dt><dd>${p.svc}년 (FA 자격 ${faSvc(p)}시즌 · ${p.college?'대졸':'고졸'})</dd><dt>샐러리캡 산정</dt><dd>${franCapTxt(p)}</dd>${(()=>{ const t=faGradeEstTxt(p); return t?`<dt>FA 등급</dt><dd>${esc(t)}</dd>`:''; })()}`}</dl>`; }
/* cafe 12-17: an 이도류 (or a player with other-side rows) reads either side's season table here: 투구/타격 toggle (UI.stSide, twOther). Main side by default. Read only */
function stTwOther(p){ if(!p||p.prospect||p.twV||!p.tw||typeof twOther!=='function')return null; let o=null; try{ o=twOther(p); }catch(e){} return o&&(o.hist||[]).length?o:null; }
/* cafe 12-19: an 이도류 shows both sides by default ('A'); the toggle still narrows to one side */
function stSideOn(p){ const main=p.isP?'P':'B'; return UI.stSide&&UI.stSide.id===p.id?UI.stSide.s:p.tw&&p.tw.m==='two'?'A':main; }
function stSideBar(p,o){ const main=p.isP?'P':'B', on=stSideOn(p), two=p.tw.m==='two'; return `<div class="seg sm st-side" role="group" aria-label="기록 쪽">${(two?['A','P','B']:['P','B']).map(k=>`<button type="button" data-a="stSide" data-v="${p.id}:${k}" class="${on===k?'on':''}" aria-pressed="${on===k}">${k==='A'?'투구·타격':k==='P'?'투구':'타격'}${k!==main&&k!=='A'&&two?'(이도류)':''}</button>`).join('')}</div>`; }
function seasonStatsBlock(p,head,lvHead){ const o0=UI.cSea==='ps'||UI.cSea==='fd'?null:stTwOther(p), sb=o0?stSideBar(p,o0):'', side=o0?stSideOn(p):null, both=side==='A'; if(o0&&!both&&side!==(p.isP?'P':'B'))p=o0;
  const ps=UI.cSea==='ps', fdv=UI.cSea==='fd'&&!p.prospect, n=p.psY?Object.keys(p.psY).length:0;
  const tabs=p.prospect?'':stSeg('cSea',fdv?'fd':ps?'ps':'reg',[['reg','정규시즌'],['ps',`포스트시즌${n?` ${n}`:''}`],['fd','수비']],'시즌 구분','st-sea');
  const body=fdv?fdTable(p)+dzTable(p):ps&&!p.prospect?(n?psTable(p,true):'<p class="small muted keep">포스트시즌 기록이 없습니다. 포스트시즌 기록은 2026-11-12 업데이트 이후 치른 가을야구부터 따로 쌓입니다.</p>'):statTable0(p);
  const lv=ps||fdv?'':statLvlBar(p);
  const reg=!ps&&!fdv&&typeof colEditBtn==='function'&&/<table/.test(body); /* 12-13: own columns + sideways scroll (sticky 시즌) for the regular-season table */
  const second=both&&!ps&&!fdv?`<div class="eyebrow st-side2">${o0.isP?'투구':'타격'}(이도류)</div>`+colTableWrap(statTable0(o0),'st-colw'):''; /* cafe 12-19: 이도류 both sides */
  const ck=typeof colEditBtn!=='function'?null:reg?stColKey(p):ps&&n&&!p.prospect?psKey(p):fdv&&/<table/.test(body)?FD_KEY:null; /* cafe 12-19 (기록 표 통일): 포스트시즌·수비 views use the same column button and sideways scroll as 정규시즌 */
  /* cafe 12-20: head {t,tip} = the shared record-card title row (title, (i) note, 열 설정 at its right end); the view buttons go on the row below */
  const top=head&&typeof head==='object'?(typeof colCardHead==='function'?colCardHead(head.t,ck,head.tip):`<div class="st-head"><h3>${head.t}</h3></div>`)+(sb||tabs||(lvHead&&lv)?`<div class="st-head st-ctl">${sb}${tabs}${lvHead?lv:''}</div>`:''):`<div class="st-head">${head||''}${sb}${lvHead?lv:''}${tabs}${ck?colEditBtn(ck):''}</div>`;
  return `${top}${reg?colTableWrap(body,'st-colw'):ps||fdv?body:`<div class="tw">${body}</div>`}${second}${lvHead?'':lv}${ps||fdv?'':rsIntlHistory(p.id)}`; }
function statLvl(p){ const v=UI.cLvl||'1'; return p&&p.hist&&p.hist.some(h=>h.lvl==='퓨처스')?v:'all'; }
function statLvlBar(p){ if(!p||!p.hist||!p.hist.some(h=>h.lvl==='퓨처스'))return ''; return stSeg('cLvl',UI.cLvl||'1',[['1','1군만'],['all','2군 포함'],['2','2군만']],'기록 범위','st-lvl'); }
/* cafe 12-20 (기록 표 통일): 정규시즌/포스트시즌/수비 and 1군만/2군 포함/2군만 are one shared .seg part (same as the 투구·타격 toggle) */
function stSeg(k,cur,opts,label,cls){ return `<div class="seg sm ${cls}" role="group" aria-label="${label}">${opts.map(([v,l])=>`<button type="button" data-a="opt" data-k="${k}" data-v="${esc(String(v))}" class="${String(cur)===String(v)?'on':''}" aria-pressed="${String(cur)===String(v)}">${l}</button>`).join('')}</div>`; }
/* 아마 통산 줄의 연도(국사왕 11-17): 지명된 선수는 지명 연도(그해 9월 지명 → 다음 해 데뷔), 아직 아마추어면 올해. 예전에는 늘 올해로 찍혀 연도순 정렬 뒤 프로 선수의 올해 기록 사이에 끼었다 */
function amRowY(p){ if(p.prospect)return G.year; if(p.team==null&&!(p.hist||[]).length&&!(p.draft&&+p.draft.y)){ const Y=(p.amY||[]).map(r=>+r.y).filter(Boolean); return Y.length?Math.max(...Y):p.freeSince?+p.freeSince:G.year; } /* 지명받지 못하고 소속도 없는 선수: 마지막 아마 기록 해까지(올해까지 늘리지 않는다, 검수 11-17 #212) */ const d=p.draft&&+p.draft.y; if(d)return d; const Y=(p.amY||[]).map(r=>+r.y).filter(Boolean); if(Y.length)return Math.max(...Y); const h=(p.hist||[]).map(r=>+r.y).filter(Boolean); return h.length?Math.min(...h)-1:G.year; }
/* 아마 통산 줄(카페 11-17 "2037 아마 80경기"): 한 해 기록이 아니라 고교 3년(대학 4년) 합계라 연도를 기간(첫 학년~지명 연도)으로 적고 '고교 통산'처럼 이름 붙인다.
   지명 연도 뒤의 학년별 줄은 합계에 넣지 않는다(엔진 amProLeakFix와 같은 기준) */
/* which side an amateur stat object belongs to (pitching rows carry outs/bf, batting rows pa/ab) */
function amIsP(a,dflt){ if(!a)return !!dflt; if(a.outs!=null||a.bf!=null)return true; if(a.pa!=null||a.ab!=null)return false; return !!dflt; }
function amCareerRow(p){ const end=amRowY(p), A=(p.amY||[]).filter(r=>r&&!(r.y!=null&&+r.y>end)), Y=A.map(r=>+r.y).filter(Boolean), K=p.isP?AM_PK:AM_BK;
  const F=amYearRowsFilled(p,end), t=F.length?(({gr,tot,...o})=>o)(F[F.length-1]):p.am; /* stat-lines 12-16: rows drawn from ratings get starts/decisions; columns no row kept stay unknown */
  const y0=Y.length?Math.min(...Y):A.length>1?end-A.length+1:end;
  return Object.assign({},t,{y:y0,amRow:true,pre:p.ovsRet?'아마':(p.college?'대학':'고교')+' 통산'},y0<end?{y2:end}:{},!p.amSim||A.some(r=>r&&r.syn)?{est:1}:{}); } /* est: rows made before/without the amateur league games (10_draft amHistory, r.syn) */
/* 영입 전 해외 기록 줄의 연도(국사왕 11-17): 그 기록이 나온 해(ovpY), 없으면 KBO 첫 시즌 바로 앞 해. 예전에는 늘 '올해-1'로 찍혀, 영입 뒤 해가 지나면 KBO 시즌 사이에 끼었다 */
function prevRowY(p){ if(p.ovpY)return +p.ovpY; const h=(p.hist||[]).map(r=>+r.y).filter(Boolean); return h.length?Math.min(...h)-1:G.year-1; }
const preStatTag=()=>'<span class="small muted">시작 전 기록</span>';
/* stat-source 12-12: rows not played out in simulated games but drawn plate appearance by plate appearance from ratings (02_records simBat/simPit):
   the two seasons before the game starts (56_past_seasons, h.pre===1), farm rows of the pre-start world (48_sim_traits futBat), foreign/overseas lines
   (12_foreign, 35a/35b ovs), and amateur rows made without the amateur league (est). Totals carrying any such row are marked too. */
const ST_EST_TIP='실제 경기 시뮬레이션이 아니라 능력으로 타석·이닝 결과를 하나씩 뽑아 만든 기록입니다(게임 시작 전 시즌, 퓨처스리그를 끈 동안의 2군 기록, 해외·외국인 후보 기록, 일부 아마추어 기록). 득점·타점·도루도 추정식입니다.';
/* review 7: 'est' = the whole line is an estimate, 'mix' = real games and estimated games in one line or total (추정 포함), '' = real games only.
   h.qe: games a farm line got from the rating-drawn quick tally after the start (48_sim_traits futBat/futPit, futures league off) */
function stSrc(h){ if(!h)return ''; if((h.tot||h.sum)&&h.L){ const S=h.L.map(stSrc); return S.length&&S.every(x=>x==='est')?'est':S.some(Boolean)?'mix':''; }
  if(h.est||h.pre===1)return 'est'; if(h.lvl==='퓨처스'&&G.startY!=null&&+h.y<G.startY)return 'est'; if(h.qe>0)return h.qe>=(h.g||0)?'est':'mix'; return ''; }
const stEst=h=>stSrc(h)==='est';
const ST_MIX_TIP='실제 경기 기록과 능력으로 뽑은 추정 기록이 함께 들어 있습니다. '+'추정 부분: ';
/* owner 12-19: pre-start history and generated lines are the world's past, shown as plain records (no '추정' chip). stSrc still tells league math which lines to skip. */
const stEstTag=h=>''; const stEstTag0=h=>{ const k=stSrc(h); return k==='est'?` <span class="st-est" title="${ST_EST_TIP}">추정</span>`:k==='mix'?` <span class="st-est" title="${ST_MIX_TIP+ST_EST_TIP}">추정 포함</span>`:''; };
const preStatYear=h=>h.src==='import'&&h.y2?'시작 전 통산':h.y2?`${h.y}~${String(h.y2).slice(2)}`:h.y;
/* cafe 12-13: total rows count imported WAR like careerOf(p,true) — imported season = its WAR column (h.impWar), game season = warOf */
const stRowWar=(h,p)=>h.src==='import'?(Number.isFinite(h.impWar)?h.impWar:0):wOf(h,p);
/* Season-stats columns (owner + cafe 12-13): the player picks which columns show and their order (shared column editor, 54c_col_editor.js).
   시즌·구단 stay first; the table scrolls sideways with a sticky first column. Same cells as before, now one def per column */
const ST_WAR=(h,p)=>h.tot||h.sum?h.L.every(x=>x.src==='import'&&!Number.isFinite(x.impWar))?'-':h.war.toFixed(1):h.src==='import'&&Number.isFinite(h.impWar)?h.impWar.toFixed(1):h.pre||h.src==='import'?'-':wOf(h,p).toFixed(1);
const ST_COLS_P=[['era','ERA',h=>h.outs?pRate(h).era.toFixed(2):'-',{key:1,tip:'평균자책점: 9이닝당 자책점'}],['war','WAR',(h,p)=>ST_WAR(h,p),{key:1}],['g','경기',h=>h.g??'-'],['gs','선발',h=>h.gs??'-'],['ip','이닝',h=>ipStr(h.outs)],['r','실점',h=>pitRunsTxt(h.tot||h.sum?h.L:h),{tip:'실점: 비자책점 포함. * 표시는 실점 기록을 시작한 12월 15일 업데이트 뒤 경기만 센 값이고, 그 전 시즌만 있는 줄은 -'}],['er','자책',h=>h.er??'-',{tip:'자책점: 실책으로 난 점수는 빠짐'}],['w','승',h=>h.w??'-'],['l','패',h=>h.l??'-'],['sv','세',h=>h.sv??'-'],['hld','홀',h=>h.hld??'-'],['so','탈삼진',h=>h.so??'-'],['bb','볼넷',h=>h.bb??'-'],['h','피안타',h=>h.h??'-'],['hr','피홈런',h=>h.hr??'-'],['whip','WHIP',h=>h.outs?pRate(h).whip.toFixed(2):'-',{tip:'이닝당 출루 허용(볼넷+피안타)/이닝'}],['k9','K/9',h=>h.outs?pRate(h).k9.toFixed(1):'-',{tip:'9이닝당 탈삼진'}],['bb9','BB/9',h=>h.outs?pRate(h).bb9.toFixed(1):'-',{tip:'9이닝당 볼넷'}]];
const ST_COLS_B=[['ops','OPS',h=>h.pa?fmt3(bRate(h).ops):'-',{key:1}],['wrc','wRC+',h=>h.tot?(wrcMulti(h.L)??'-'):h.pre||h.src==='import'||h.y2||!h.pa?'-':(wrcPlus(h,h.y)??'-'),{key:1,tip:'조정 득점 창출력: 리그 평균 100, 구장 보정'}],['war','WAR',(h,p)=>ST_WAR(h,p)+(!(h.tot||h.sum)&&!h.pre&&h.src!=='import'&&warFieldSrc(h)==='old'?'<span title="DRS 집계 전 시즌: WAR 수비 몫은 이전 수비 점수">*</span>':''),{key:1}],['g','경기',h=>h.g??'-'],['pa','타석',h=>h.pa??'-'],['ab','타수',h=>h.ab??'-'],['avg','타율',h=>fmt3(bRate(h).avg)],['obp','출루율',h=>fmt3(bRate(h).obp)],['slg','장타율',h=>fmt3(bRate(h).slg)],['h','안타',h=>h.h??'-'],['d','2루타',h=>h.d??'-'],['tr','3루타',h=>h.tr??'-'],['hr','홈런',h=>h.hr??'-'],['rbi','타점',h=>h.rbi??'-'],['r','득점',h=>h.r??'-'],['sb','도루',h=>h.sb??'-'],['bb','볼넷',h=>h.bb??'-'],['so','삼진',h=>h.so??'-'],['bbk','볼삼비',h=>h.so?(h.bb/h.so).toFixed(2):'-',{tip:'볼넷÷삼진'}],['babip','BABIP',h=>babipOf(h)!=null?fmt3(babipOf(h)):'-',{tip:'인플레이 타구 타율(홈런·삼진 제외)'}]];
const stColKey=p=>p.isP?'pst-p':'pst-b';
function stColTable(p,all,lab){ const D=p.isP?ST_COLS_P:ST_COLS_B, C=typeof colPick==='function'?colPick(stColKey(p),D,null,p.isP?'시즌 통계 열 설정 · 투수':'시즌 통계 열 설정 · 타자'):D; /* rule-test evals of this file have no column editor: all columns */
  return `<table class="st-colt"><thead><tr><th>시즌</th><th class="st-club">구단</th>${C.map(d=>`<th${d[3]&&d[3].key?' class="key"':''}${d[3]&&d[3].tip?` title="${esc(d[3].tip)}"`:''}>${d[1]}</th>`).join('')}</tr></thead><tbody>${all.map(h=>`<tr${h.sum?' class="st-sum" data-season-total="'+h.y+'"':''}><td>${preStatYear(h)}</td><td class="st-club">${lab(h)}</td>${C.map(d=>`<td${d[3]&&d[3].key?' class="key"':''}>${d[2](h,p)}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
function statTable0(p){
  const lv=statLvl(p), fut=h=>h.lvl==='퓨처스';
  /* 한 해 안에서도 최신이 위(카페 11-19): 시즌 중 이적하면 옮긴 구단 줄이 위, 떠난 구단 줄이 아래. 그 위에 그해 합계 줄(두 구단 이름)을 둔다.
     합계 줄은 화면에만 있고(sum) 통산 합계(one·two)는 p.hist 원본으로만 세므로 두 번 더해지지 않는다 */
  const hi=new Map(p.hist.map((h,i)=>[h,i])), cov=impCover(p.hist), rows0=[...p.hist].filter(h=>!cov(h)&&(lv==='all'||(lv==='2')===fut(h))).sort((a,b)=>b.y-a.y||(a.lvl===b.lvl?hi.get(b)-hi.get(a):a.lvl<b.lvl?-1:1));
  const rows=[]; for(let i=0;i<rows0.length;){ let j=i; while(j<rows0.length&&rows0[j].y===rows0[i].y&&rows0[j].lvl===rows0[i].lvl&&!rows0[j].y2&&rows0[j].src!=='import'&&rows0[i].src!=='import')j++; const L=rows0.slice(i,Math.max(j,i+1));
    const ck=h=>h.t+'|'+((typeof histSvc==='function'&&histSvc(p,h)||{}).sv||''); /* cafe 12-18: a 상무 line counts as its own club */ if(L.length>1&&new Set(L.map(ck)).size>1){ const t=Object.assign({},p.isP?ZP:ZB,{y:L[0].y,lvl:L[0].lvl,sum:1,war:sum(L.map(h=>stRowWar(h,p)))}); for(const h of L)addTo(t,h); delete t.y2; delete t.t; t.L=L; rows.push(t); }
    rows.push(...L); i+=L.length; }
  const nowR=p.now&&p.now.y===G.year&&p.team==null?[Object.assign({},p.now,{y:G.year,pre:'올해 '+ovlCandLvl(p,p.now.lvl||p.prevLvl||'',1),est:1})]:[];
  const pre=lv==='2'?[]:p.fkbo?nowR:p.prev?[...nowR,Object.assign({y:prevRowY(p),pre:ovlCandLvl(p,p.prev.lvl,1)},fCandPitLine(p,p.prev),{est:1}),...(p.prev2?[Object.assign({y:prevRowY(p)-1,pre:ovlCandLvl(p,p.prev2.lvl,1)},fCandPitLine(p,p.prev2),{est:1})]:[])]:p.am&&amIsP(p.am,p.isP)===!!p.isP?[amCareerRow(p)]:[]; /* cafe 12-16: a two-way player who switched sides keeps the other side's amateur totals in p.am; they show on the two-way card, not as NaN innings here */
  if(lv!=='2'){ try{ const overseas=ovsStatRows(p,1), same=(a,b)=>a.y===b.y&&ovsCandLvlOf(a.lvl)===ovsCandLvlOf(b.lvl)&&(a.c??'')===(b.c??'')&&(a.stint??'')===(b.stint??''); for(const h of overseas){ const i=pre.findIndex(x=>same(x,h)); if(i>=0)pre.splice(i,1); pre.push(Object.assign({},h,{est:1})); } }catch(e){} } /* 해외에서 뛴 시즌(복귀 선수·KBO를 떠났다 돌아온 선수) */
  for(let i=0;i<pre.length;i++)if(pre[i].est&&!pre[i].amRow)pre[i]=lineFill(ovpFill(Object.assign({},pre[i]),p.isP),p.isP,lineKey(p.id,pre[i])); /* stat-lines 12-16: rating-drawn lines get consistent starts, decisions, runs/RBI (amateur rows: amCareerRow) */
  /* 합계는 고른 범위대로 다시 센다(국사왕 11-15 #7): 1군만 → 1군 합계, 2군만 → 2군 합계, 2군 포함 → 둘 다 */
  const one=p.hist.filter(h=>!cov(h)&&!fut(h)), two=p.hist.filter(h=>!cov(h)&&fut(h)); /* the same rows as the season table: a game season a roster file replaced is not summed again (review 12-11) */
  const mk=(L,l2)=>{ if(L.length<2)return null; const t=Object.assign({},p.isP?ZP:ZB,{tot:l2?2:1,war:sum(L.map(h=>stRowWar(h,p)))}); for(const h of L)addTo(t,h); delete t.y2; t.y='통산'; t.L=L; return t; };
  const tots=[lv!=='2'?mk(one,0):null,lv!=='1'?mk(two,1):null].filter(Boolean);
  const all=[...tots,...[...rows,...pre].sort((a,b)=>b.y-a.y)]; /* 해외 시즌도 연도 순서 안에(같은 해는 국내 기록 먼저) */ if(!all.length)return `<p class="small muted">${lv==='2'?'2군 기록이 없습니다.':lv==='1'&&two.length?'1군 기록이 없습니다. 2군 기록은 위에서 고르면 보입니다.':'기록이 없습니다.'}</p>`;
  const club=h=>h.t!=null&&G.teams[h.t]?tshort(h.t,h.y):h.tn||'이전 소속', lab=h=>lab0(h)+stEstTag(h), lab0=h=>h.src==='import'?(uiClubSeason(h.t,h.y)||esc(club(h)))+' '+preStatTag():h.tot?(h.tot===2?'2군 합계':'1군 합계'):h.sum?`${[...new Set([...h.L].reverse().map(x=>uiHistClub(p,x)||esc(club(x))))].join('/')}${h.lvl==='퓨처스'?' F':''}`:typeof h.pre==='string'?h.pre:`${uiHistClub(p,h)||'이전 소속'}${h.lvl==='퓨처스'?' F':''}`; /* pre:1은 지난 시즌 기록 표시(구단 이름 아님) */
  if(p.isP){
    return stColTable(p,all,lab);
  }
  return stColTable(p,all,lab);
}
function keyBar(p,rp,isFA,isFM){ if((p.fdPool&&G.fd)||fdHideNow(p))return fdKeyBar(p); const fsx=p.foreign&&p.team==null?fScout(p,rp):null; /* 외국인 후보: 스카우트 평가와 기록을 합친 종합 추정 */ const cur=p.fdPool?null:fsx&&fsx.raw!=null?fsx.raw:rp.cur, pot=p.fdPool?null:rp.ofp; const fg=p.fdPool?fdGrade(p):null; const sal=isFM?p.ask:isFA&&p.ask?p.ask.annual:p.sal;
  const ct=p.prospect?'드래프트 대상':p.fdPool?tContract(p):isFM?`요구 · ${Math.round(mvAdj(p.ask)/USD)}만 달러`:isFA?`FA 요구 ${p.ask?p.ask.years+'년':''}`:ctText(p);
  const box=(l,v,c,sub,st)=>`<div class="kb"><span>${l}</span><b style="color:${c}">${v}</b>${st||''}${sub?`<i>${sub}</i>`:''}</div>`;
  return `<div class="kbar">${box(fg?'추정 등급':'현재',fg?fg.g:dvG(cur,rp.exact)??'?',fg?fg.c:cur!=null?rcol(cur):'var(--muted)',fg?'스카우트 추정 · 지명 후 공개':rp.exact?'현재 능력 확인됨':fsx&&cur!=null?`종합 추정 ${fsx.lo}~${fsx.hi} · ${fsx.l}`:'추정',fg?'':currentAbilityStars({...rp,cur})+(fsx&&aRiskPill(p)?' '+aRiskPill(p):''))}${fsx?box('올해 역할',esc(rp.role||(p.isP?(isSPr(p)?'선발':'불펜'):posLabel(p))),'var(--ink)','외국인은 올해 성적으로 평가'):box('잠재력',fg?(fg.up?'↑':'-'):pot!=null?potStars(potTierP(rp,p).st):'?',pot!=null?['','var(--muted)','var(--muted)','var(--ink)','#5aa9ff','#6fe39a','#ffd166'][potTierP(rp,p).n]:'var(--muted)',pot==null?(p.fdPool?(fg&&fg.up?'성장 여지 있음':'지명 후 공개'):'알 수 없음'):pot-(cur||0)>=8?'성장 여지 큼':pot-(cur||0)>=3?'조금 더 성장':p.age>=33?'하락 시작':p.age>=29?'전성기':'거의 완성','')}${box('연봉',p.prospect?'-':money(sal||0),'#e8ecf3',ct)}</div>${valueLine(p,rp)}`; }
/* 현재 전력·잠재력 예상·구단 기여를 나눠 보여 준다. 우리 젊은 선수는 스카우트와 감독의 시각을 함께 */
/* 타자 포지션 가치: 같은 종합 능력이라도 유격·포수·2루는 귀하고 1루·지명은 흔하다. 구단들이 트레이드·FA·연봉에서 이 값으로 본다 */
function posValLine(p,rp){ if(p.isP||p.prospect||p.fdPool||hideOvr(p)||!p.r)return ''; rp=rp||leagueCurrentReport(p); if(!ovrMine(p)&&!(rp&&rp.exact))return ''; /* owner 12-12: built from the true overall, so only where our report is exact */ const b=posBest(p); const d=dv(b.v)-dvo(p);
  return `<div class="pvline small"><span class="muted">포지션 가치</span> <b class="num">${dv(b.v)}</b> <span class="muted">${POSK[b.pos]||b.pos} 기준 · 종합보다 ${d>0?'+':''}${d}</span> <span class="i" title="종합 능력은 수비를 어느 자리든 같게 칩니다. 실제로는 유격·3루·2루·중견 수비가 실점을 훨씬 크게 바꾸고, 포수·유격·2루는 쓸 만한 선수가 드뭅니다. 구단들은 트레이드·FA·연봉에서 이 포지션 가치로 봅니다. 1루·지명타자로는 누구나 옮길 수 있어 가치가 낮습니다.">?</span></div>`; }
function valueLine(p,rp){ if(p.prospect||p.fdPool||p.team==null)return ''; const L=[];
  const CW=clubWar(p,p.team,G.startY||0); const other=twOther(p), ys=other?[...new Set(CW.ys.concat(other.hist.filter(h=>h.t===p.team&&h.lvl==='1군'&&!h.y2&&h.y>=(G.startY||0)).map(h=>h.y)))]:CW.ys;
  const w=sum(ys.map(y=>playerSeasonWar(p,y,'1군',p.team))); /* 우리 구단 소속으로 낸 기록만(시즌 중 이적 전 기록 제외) */
  L.push(`<span><i>구단 기여</i>${ys.length?`${esc(tshort(p.team))} ${ys.length}시즌 · 1군 WAR <b>${w.toFixed(1)}</b>`:`${esc(tshort(p.team))} 첫 시즌`}</span>`);
  if(p.team===G.user&&!p.foreign&&p.age<=25){ if(rp.ofp!=null)L.push(`<span><i>스카우트</i>${esc(potLine(p,rp,{who:false}))}</span>`);
    try{ const d=depth(G.user); const k=pSlot(p); const st=k==='SP'?d.sp[4]:k==='RP'?d.pen[3]:d.ln[k]; const reg=[...d.start,...d.sp,...d.pen.slice(0,4)].some(x=>x.id===p.id);
      const v=reg?'주전으로 씁니다':st&&ovr(st)-ovr(p)>=6?`지금은 ${esc(st.name)}(${dvo(st)}) 뒤입니다. 1군 기용은 어렵다고 봅니다`:st?`${esc(st.name)}(${dvo(st)})와 경쟁할 수 있다고 봅니다`:'기회를 줄 수 있다고 봅니다'; L.push(`<span><i>감독</i>${v}</span>`); }catch(e){} }
  if(p.team!==G.user&&!G.unemp&&!p.foreign){ const v=mgrPlanPos(p); if(v)L.push(`<span><i>영입하면 감독</i>${esc(v)}</span>`); } /* 영입 전에 감독이 쓸 자리(커뮤니티 피드백 11-07) */
  return `<div class="vline">${L.join('')}</div>`; }
function curExBox(p,rp){ let L=null; try{ L=curExplain(p,rp); }catch(e){} return L&&L.length?`<div class="curex"><div class="eyebrow">현재 평가 근거</div><ul>${L.map(x=>`<li>${tipRest(x)}</li>`).join('')}</ul></div>`:''; }
/* 외국인 후보: 얼마나 조사했는지, 그래서 추정을 얼마나 믿을 수 있는지 한눈에 */
function foreignClubLabel(row,compact=false){
  const lvl=row.lvl==='MLB'?'미국 1군':lgName(row.lvl,true), team=OVL_C[row.lg]?.[row.c];
  const club=team&&(compact&&!OVL_C[row.lg].some((x,i)=>i!==row.c&&x[0]===team[0])?team[0]:row.club)||row.club;
  return club?club+' ('+lvl+')':lvl;
}
function foreignMarketClub(p){
  const current=foreignClubHistory(p)[0];
  return current?'<span class="foreign-market-club" style="white-space:normal">'+(current.c==null?'':ovBadge(current.lg,current.c,16)+' ')+esc(foreignClubLabel(current,true))+'</span>':esc(lgName(p.prevLvl,true));
}
/* Market list summary: recorded years per level, latest level first (cafe 12-11 다다고: "트리플A 4년 · 일본 1군 2년") */
function foreignCareerSum(p){
  const by=new Map();
  for(const r of foreignClubHistory(p)){ if(r.est||(r.y>=G.year&&r.gp!=null&&!(r.gp>0)))continue; /* only seasons with a record; this year once he has played */ const k=r.lvl==='MLB'?'미국 1군':lgName(r.lvl,true); if(!by.has(k))by.set(k,new Set()); by.get(k).add(r.y); }
  return [...by].map(([k,y])=>k+' '+y.size+'년').join(' · ');
}
function foreignCareerLine(p){
  const stints=[];
  for(const row of foreignClubHistory(p)){
    const prev=stints[stints.length-1];
    if(prev&&prev.lvl===row.lvl&&prev.c===row.c&&prev.from===row.y+1)prev.from=row.y;
    else stints.push({...row,from:row.y});
  }
  if(!stints.length)return '';
  const text=stints.map(s=>(s.from===s.y?s.y:s.from+'–'+s.y)+' '+foreignClubLabel(s)).join(' · ');
  return '<p class="small muted foreign-career"><b>해외 구단 경력</b> '+esc(text)+'</p>';
}
function fsBox(p,rp){ const f=fScout(p,rp); const st=[0,1,2,3].map(i=>`<i class="${i<=f.n?'on':''}"></i>`).join(''); const k=fwatchOn(p.id)?fwatchK(p.id):null; const U=fUnknown(p,f);
  return `<div class="fsbox ${f.cls}"><div class="fs-h"><span class="fs-st">${st}</span><b>종합 평가 신뢰도 ${fRel(f)}</b>${f.mid!=null?`<span class="fs-r">종합 추정 <b class="num">${f.lo}~${f.hi}</b></span>`:''}</div>${f.sc!=null||f.rec!=null?`<p class="small">${f.sc!=null?`스카우트 평가 <b class="num">${f.sc}</b>`:''}${f.sc!=null&&f.rec!=null?' · ':''}${f.rec!=null?`기록으로 본 수준 <b class="num">${f.rec}</b>`:''}</p>`:''}
    <dl class="kv fs-kv"><dt>현장 관찰</dt><dd>${k!=null?`관찰 명단 · 진행 ${k}%`:'관찰 명단 밖'} · 스카우트 정보 ${esc(f.l)}</dd><dt>종합 평가 신뢰도</dt><dd>${fRel(f)} · 스카우트 평가와 지난 리그 기록을 합친 범위 폭 ±${f.band??'-'}</dd><dt>미확인 항목</dt><dd>${U.length?esc(U.join(' · ')):'없음'}</dd>${typeof aRiskLv==='function'&&aRiskLv(p)?`<dt>노쇠 위험</dt><dd>${aRiskPill(p)} ${hiI(aRiskTxt(p))}</dd>`:''}</dl>
    ${foreignCareerLine(p)}<p class="small fs-why">근거: ${esc(f.why.join(' · '))}</p>${f.tip?`<p class="small">${esc(f.tip)}</p>`:''}${(()=>{ const rs=f.mid!=null?fResid(p):null; return rs!=null?`<div class="small muted fs-resid">${esc(fResidTxt(rs))}</div>`:''; })()}</div>`; }
/* 선수 비교: 담은 2~3명을 같은 시즌·같은 군 기록과 같은 평가 기준으로 나란히. 추천 순위는 매기지 않는다 */
function pcmpView(){ const P=pcmpIds().map(id=>G.players[id]); if(P.length===2)return pcmp2View(P[0],P[1]); if(P.length===1)return pcmp1View(P[0]); /* owner 11-30: 1:1 정밀 비교 */ if(!P.length)return '<p class="small muted">선수 정보 위쪽의 \'비교에 담기\'로 2~3명을 담으세요.</p>';
  const y=UI.pcSea==='prev'?statY()-1:statY(), lv=UI.pcLvl==='퓨처스'?'퓨처스':'1군'; const anyP=P.some(p=>p.isP), anyB=P.some(p=>!p.isP);
  const RP=new Map(P.map(p=>[p.id,leagueCurrentReport(p)])); const tl=(p,k)=>{ if(p.fdPool&&G.fd&&!G.fd.done){ const z=fdScoutTools(p).L.find(x=>x.k===k); return z?`<b style="color:${fdGc(z.g)}">${z.g}</b> <span class="small muted">${dv(z.raw)}</span>`:'-'; } /* 창단 드래프트 후보: 선수 정보와 같은 스카우트 추정(등급·숫자) */ const r=RP.get(p.id), v=rTool(r,k,p); return v==null?'-':rchipG(v,r.exact); };
  const H=p=>seasonTotal(p,y,lv); const small=(p,h)=>h&&(p.isP?(h.outs||0)<30:(h.pa||0)<60);
  const rows=[['구단 · 포지션 · 나이',p=>`${p.team!=null?esc(tshort(p.team)):'-'} · ${esc(posLabel(p))} · ${p.age}세`],['현재',p=>{ const cv=curView(p,RP.get(p.id)); return hideOvr(p)&&!cv.est?'?':`${rchipG(cv.v,cv.ex)}${cv.est?` <span class="small muted">${cv.lo}~${cv.hi}</span>`:''}`; }],['잠재력',p=>potChip(RP.get(p.id),p)],['평가 확신도',p=>(scoutSaved(RP.get(p.id))?'이적 당시 · ':'')+esc(RP.get(p.id).conf||'-')]];
  if(anyP)rows.push(['구위',p=>p.isP?tl(p,'stf'):'-'],['제구',p=>p.isP?tl(p,'ctl'):'-'],['체력',p=>p.isP?tl(p,'sta'):'-'],['구속',p=>{ const v=reportVelocity(p,RP.get(p.id)); return v?v.avg+'~'+v.max+'km':'-'; }]);
  if(anyB)rows.push(['컨택',p=>p.isP?'-':tl(p,'con')],['파워',p=>p.isP?'-':tl(p,'pow')],['선구',p=>p.isP?'-':tl(p,'eye')],['주력',p=>p.isP?'-':tl(p,'spd')],['수비',p=>p.isP?'-':tl(p,'def')]);
  rows.push([`${y} ${lv} 성적`,p=>{ const h=H(p); if(!h)return '<span class="muted">기록 없음</span>'; const sm=small(p,h)?' <b class="warn">적은 표본</b>':''; if(p.isP){ const r=pRate(h); return `${ipStr(h.outs||0)}이닝${sm} · ERA ${h.outs?r.era.toFixed(2):'-'} · K/9 ${h.outs?r.k9.toFixed(1):'-'} · BB/9 ${h.outs?r.bb9.toFixed(1):'-'} · WAR ${wOf(h,p).toFixed(1)}`; } const r=bRate(h); return `${h.pa}타석${sm} · 타율 ${fmt3(r.avg)} · OPS ${fmt3(r.ops)} · ${h.hr}홈런 · 볼삼비 ${h.so?(h.bb/h.so).toFixed(2):'-'} · WAR ${wOf(h,p).toFixed(1)}`; }],
    ['계약',p=>`${money(p.sal)} · ${esc(ctText(p))}`],['병역',p=>p.foreign?'해당 없음':esc(milText(p))]);
  const opt=(k,v,l,cur)=>`<button data-a="pcOpt" data-v="${k}:${v}" class="${cur?'on':''}">${l}</button>`;
  return `<div class="row wrapr"><div class="seg sm">${opt('sea','cur',`${statY()} 시즌`,UI.pcSea!=='prev')}${opt('sea','prev',`${statY()-1} 시즌`,UI.pcSea==='prev')}</div><div class="seg sm">${opt('lvl','1군','1군',lv==='1군')}${opt('lvl','퓨처스','2군',lv==='퓨처스')}</div></div>
    <div class="tw"><table class="sqt pcmp"><thead><tr><th></th>${P.map(p=>`<th><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button> <button class="tc-i" data-a="pcmpTg" data-v="${p.id}" aria-label="빼기">×</button></th>`).join('')}</tr></thead><tbody>${rows.map(([l,f])=>`<tr><td class="small muted">${l}</td>${P.map(p=>`<td>${f(p)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="small muted">같은 시즌·같은 군 기록만 나란히 둡니다(60타석·10이닝 미만은 적은 표본). ${hiI('능력은 선수 화면 스카우트 리포트와 같은 평가이고, 다른 구단 선수는 담당 스카우트가 본 범위입니다. 순위나 추천은 매기지 않습니다.')}</p>`; }
/* 리그 백분위(Baseball Savant식): 같은 시즌 1군에서 기준(타자 50타석·투수 20이닝)을 넘긴 선수 중 위치. 빨강=상위, 파랑=하위. 기록과 공개 트래킹만 쓴다 */
function pctCard(p,year){ if(hideOvr(p))return ''; const y=year??statY(); const h=seasonTotal(p,y,'1군'); const qual=h&&(p.isP?(h.outs||0)>=60:(h.pa||0)>=50); const pool=pctPool(!!p.isP,y); if(pool.length<15)return '';
  const V=pctVals(p,h); const M=p.isP?PCT_P:PCT_B; const col=v=>{ const t=(v-50)/50; const a=[59,111,182],m=[178,178,178],b=[210,59,59]; const c=t<0?a.map((x,i)=>Math.round(m[i]+(x-m[i])*-t)):b.map((x,i)=>Math.round(m[i]+(x-m[i])*t)); return `rgb(${c.join(',')})`; };
  const row=([k,l,dir,trk,src])=>{ const v=V[k]; if(v==null||!isFinite(v)||(!trk&&!qual))return `<div class="pct-r off"><span>${l}</span><span class="pct-b"></span><b>-</b><i>${trk?'':!qual?'기준 미달':src===2?'표본 부족':'타구 추적 기록 없음'}</i></div>`; const pc=pctOf(p,k,v,y); /* 보고서와 같은 계산(동률은 절반씩, 검수 11-08) */
    const fv=['oaa','drs'].includes(k)?(v>0?'+':'')+v.toFixed(1):['ops','obp','iso'].includes(k)?fmt3(v):['era','whip','run'].includes(k)?v.toFixed(2):['k9','bb9','hr9','bbp','kp','kpp','bbpp','whiffR','chaseR','zc'].includes(k)?v.toFixed(1):Math.round(v); if(pc==null)return `<div class="pct-r off"><span>${l}</span><span class="pct-b"></span><b>${fv}</b><i>비교 대상 부족</i></div>`; /* 비교 대상이 없으면 0·50을 찍지 않는다(검수 11-09zg) */ return `<div class="pct-r"><span>${l}</span><span class="pct-b"><i style="width:${pc}%;background:${col(pc)}"></i><em style="left:${pc}%;background:${col(pc)}">${pc}</em></span><b>${fv}</b><i></i></div>`; };
  const hidden=pitchStatsHidden(y);
  const n=h?(p.isP?ipStr(h.outs||0)+'이닝':(h.pa||0)+'타석'):'기록 없음'; const pt=p.isP||hidden?null:batPitchRow(p.id,y), ptN=pt?pt.n||0:0; /* pitch metrics 12-12: real pitches replace the estimate when the sample is enough */
  const recM=M.filter(x=>!x[3]&&!(hidden&&x[4]===2)&&(x[4]!==2&&x[4]!==3||V[x[0]]!=null||(x[0]==='zc'&&ptN>0))), trkM=M.filter(x=>x[3]&&!(x[0]==='whiff'&&V.whiffR!=null)&&!(x[0]==='chase'&&V.chaseR!=null));
  return `<div class="pct" data-wsl="리그 백분위"><div class="row between"><span class="eyebrow">${y} 리그 백분위</span><span class="small muted">1군 ${p.isP?'20이닝':'50타석'} 이상 ${pool.length}명 기준${qual?'':` · 이 선수는 기준 미달`}</span></div><div class="pct-g" title="실제 경기에서 쌓인 기록입니다. ${y} 정규시즌 1군만 셉니다."><b>경기 기록</b> <span class="small muted">실제 누적 · ${y} 1군 · 이 선수 ${n}${p.isP?'':' · 타구속도·강한 타구는 추적된 인플레이 타구'}${ptN?` · 헛스윙·볼 스윙·존 안 컨택은 실제 투구 ${ptN}구`:''}</span></div>${recM.map(row).join('')}${p.isP&&!hidden?pctPitchTypes(p,y):''}
    ${trkM.length?`<div class="pct-g" title="실제 기록이 없거나 표본이 부족한 항목은 선수의 현재 능력으로 추정합니다."><b>추정값</b> <span class="small muted">${y<G.year?`${y} 시즌 값이 아니라 지금(${G.year}) 능력으로 본 추정 · `:''}경기 기록이 아닌 능력 기반 추정 · 경기 결과로 바뀌지 않음</span></div>${trkM.map(row).join('')}`:''}
    <p class="small muted">숫자는 백분위(100에 가까울수록 리그 상위, 빨강), 오른쪽은 실제 값입니다. 삼진%·볼넷 허용처럼 낮을수록 좋은 항목은 뒤집어 계산했습니다. 비교 집단은 같은 시즌 1군 기준 이상 선수입니다.</p></div>`; }
/* pitch metrics 12-12: Savant pitch-type rows of a pitcher from the season pitch ledger (46f G.pitchY): usage, average velocity, whiff%,
   chase% induced and zone%, each with its league percentile among pitchers who threw that type. Below the minimum: 표본 부족. */
function pctPitchTypes(p,y){ const season=G.pitchY?.[y]||{}, row=season[p.id], peers=Object.values(season);
  const head=`<div class="pct-g" title="투구 엔진으로 치른 타석의 실제 투구를 구종별로 셉니다. ${y} 정규시즌 1군만 셉니다."><b>구종별 투구</b> <span class="small muted">실제 투구 ${row?row.n:0}구 · 백분위는 같은 구종을 던진 투수 15명 이상일 때</span></div>`;
  if(!row||!row.n)return head+'<p class="small muted keep">이 시즌에 보관된 구종별 투구 기록이 없습니다.</p>';
  const pc=v=>{ const t=(v-50)/50, a=[59,111,182],m=[178,178,178],b=[210,59,59]; return `rgb(${(t<0?a.map((x,i)=>Math.round(m[i]+(x-m[i])*-t)):b.map((x,i)=>Math.round(m[i]+(x-m[i])*t))).join(',')})`; };
  const F={usage:v=>(v*100).toFixed(1)+'%',velo:v=>v.toFixed(1),whiff:v=>(v*100).toFixed(1)+'%',chase:v=>(v*100).toFixed(1)+'%',zone:v=>(v*100).toFixed(1)+'%',csw:v=>(v*100).toFixed(1)+'%'};
  const cell=(name,k)=>{ const v=pitchTypeValue(row,name,k); if(v==null)return '<td class="ppt-na">표본 부족</td>'; const r=pitchTypePercentile(peers,name,k,v);
    return `<td><b>${F[k](v)}</b>${r==null?'<i class="ppt-pc off">비교 부족</i>':`<i class="ppt-pc" style="background:${pc(r)}">${r}</i>`}</td>`; };
  const vmaxCell=name=>{ const v=pitchTypeMax(row,name); if(v==null)return '<td class="ppt-na">표본 부족</td>'; const r=pitchTypeMaxPercentile(peers,name,v);
    return `<td><b>${v.toFixed(1)}</b>${r==null?'<i class="ppt-pc off">비교 부족</i>':`<i class="ppt-pc" style="background:${pc(r)}">${r}</i>`}</td>`; };
  const types=Object.entries(row.types||{}).sort(([,a],[,b])=>b.n-a.n);
  return head+`<div class="ppt-w"><table class="ppt"><thead><tr><th scope="col">구종</th><th scope="col">비율</th><th scope="col">구속<span>km/h</span></th><th scope="col">헛스윙%</th><th scope="col">체이스<span>유도%</span></th><th scope="col">존%</th><th scope="col">CSW%</th><th scope="col">최고<span>km/h</span></th></tr></thead><tbody>${types.map(([name,t])=>`<tr><th scope="row">${esc(name)}<span>${t.n}구</span></th>${['usage','velo','whiff','chase','zone','csw'].map(k=>cell(name,k)).join('')}${vmaxCell(name)}</tr>`).join('')}</tbody></table></div>
    <p class="small muted">비율은 전체 200구, 구속은 구종 50구, 헛스윙%는 스윙 40번, 체이스 유도%는 존 밖 공 60개, 존%는 100구, CSW%(루킹 스트라이크+헛스윙 ÷ 투구)와 최고 구속은 그 구종 50구부터 표시합니다. 업데이트 전부터 이어진 시즌의 CSW%·최고 구속은 다음 시즌부터 셉니다. 숫자 옆 색 칸은 같은 구종 투수 사이 백분위입니다.</p>`; }
/* 좌우 상대 비교(정규시즌 1군): 타자는 좌투수·우투수 상대, 투수는 좌타자·우타자 상대. 타석 수와 적은 표본을 함께 */
function splLine(a){ if(!a||!a[0])return null; const [pa,ab,h,tb,bb,so,hr,hbp=0,sac=0]=a; const obp=(h+bb+hbp)/Math.max(1,pa-sac), slg=ab?tb/ab:0; return {pa,obp,slg,ops:obp+slg,kp:so/pa*100,bbp:bb/pa*100,hr}; }
/* A roster's season lines are evidence, not extra appearances in spl/splP.
   Only group seasons here. The player history and game counters stay intact. */
function rosterRecordCard(p){
  const by=new Map();
  for(const h of p.hist||[]){
    if(h.src!=='import'||h.y2||!Number.isInteger(h.y)||!['1군','퓨처스'].includes(h.lvl))continue;
    if(!by.has(h.y))by.set(h.y,{'1군':[],'퓨처스':[]});
    by.get(h.y)[h.lvl].push(h);
  }
  if(!by.size)return '';
  const years=[...by.keys()].sort((a,b)=>b-a), pit=p.isP;
  const show=v=>Number.isFinite(v)?v:'—';
  const line=(rows,first)=>{
    const sum=k=>rows.reduce((n,h)=>n+(+h[k]||0),0);
    const load=pit?sum('outs'):sum('pa'), g=sum('g');
    const detail=[(first?'1군 ':'2군 ')+g+'경기'];
    if(pit&&rows.every(h=>!h.impBlank?.includes('gs')))detail.push('선발 '+sum('gs')+'회');
    detail.push(pit?ipStr(load)+'이닝':load+'타석');
    if(pit&&rows.every(h=>h.impMatch?.bfTotal!=null))detail.push('상대 '+rows.reduce((a,h)=>a+h.impMatch.bfTotal,0)+'명');
    if(first){
      const enough=load>=(pit?RS_MAJOR_G*3:RS_QUAL_PA);
      detail.push((pit?'규정이닝':'규정타석')+(enough?' 충족':' 미달'));
    }
    const m=rows.find(h=>h.impMatch&&Object.keys(h.impMatch).some(k=>k.startsWith('v')))?.impMatch;
    const mix=pit&&rows.find(h=>h.impMix)?.impMix;
    const pitches=mix?`<div class="rs-pitches">${mix.map(([k,u,v])=>`<span>${esc(k)} <b>${u}%</b>${v==null?'':` <small>${v}km/h</small>`}</span>`).join('')}</div>`:'';
    const info=`<p class="small">${detail.join(' · ')}</p>`;
    if(!m)return info+pitches;
    const sides=['L','R',...(!pit&&m.vUab!=null?['U']:[])];
    const cells=sides.map(c=>{
      const get=k=>m['v'+c+k], ab=get('ab'), h=get('h'), rate=get('avg')??(ab>0&&h!=null?h/ab:null);
      const name=EXL_VS_LABEL[c]+(pit?'타자':'투수');
      const stats=[show(ab),show(h),Number.isFinite(rate)?fmt3(rate):'—',show(get('hr')),show(get('bb')),show(get('so'))];
      return `<tr><th scope="row">${name}</th>${stats.map((v,i)=>`<td class="num${i===2?' strong':''}">${v}</td>`).join('')}</tr>`;
    }).join('');
    return info+`<div class="tw"><table class="sqt rt lst"><thead><tr><th>상대</th>${['타수',pit?'피안타':'안타',pit?'피타율':'타율',pit?'피홈런':'홈런','볼넷','삼진'].map(k=>`<th class="num">${k}</th>`).join('')}</tr></thead><tbody>${cells}</tbody></table></div>`+pitches;
  };
  const season=y=>{
    const lev=by.get(y), main=lev['1군'], farm=lev['퓨처스'];
    return (main.length?line(main,true):'<p class="small muted">1군 기록 없음</p>')+(farm.length?line(farm,false):'');
  };
  const year=years[0], extra=years.slice(1).filter(y=>Object.values(by.get(y)).flat().some(h=>h.impMatch||h.impMix));
  const history=extra.map(y=>`<details><summary>${y}년 기록</summary>${season(y)}</details>`).join('');
  const hasMix=pit&&[...by.values()].some(lev=>Object.values(lev).flat().some(h=>h.impMix));
  const hasVS=[...by.values()].some(lev=>Object.values(lev).flat().some(h=>h.impMatch&&Object.keys(h.impMatch).some(k=>k.startsWith('v'))));
  return `<div class="spl rs-start-stats" data-wsl="시작 전 성적" data-wsw="2">
    <div class="row between"><span class="eyebrow">시작 전 ${hasVS?'출전과 좌우 성적':'출전 기록'}${hasMix?' · 구종별 비율과 평균 구속':''}</span><b>${year}년</b></div>
    ${season(year)}${history}
    <p class="small muted">1군 ${RS_MAJOR_G}경기 기준 · ${pit?RS_MAJOR_G+'이닝':RS_QUAL_PA+'타석'}${hasVS?' · —는 기록이 없거나 비율을 낼 수 없는 항목입니다.':' · 좌우 상대 기록은 등록되지 않았습니다.'}</p>
  </div>`;
}
function recordComparisons(p){
  const past=rosterRecordCard(p);
  return past+pctCard(p)+splitCard(p,!!past);
}
function splitCard(p,imported=false){ const S=UI.splP&&p.splP?p.splP:p.spl; if(!S||(!S.L&&!S.R))return imported||(p.splP&&!UI.splP)?'':'<p class="small muted">좌우 상대 기록은 1군 경기에 출전하면 쌓입니다.</p>';
  const L=splLine(S.L), Rr=splLine(S.R); const vs=p.isP?['좌타자','우타자']:['좌투수','우투수']; const M=p.isP?[['ops','피OPS'],['kp','삼진%'],['bbp','볼넷%']]:[['ops','OPS'],['kp','삼진%'],['bbp','볼넷%']];
  const mx=k=>Math.max(k==='ops'?1:30,...[L,Rr].filter(Boolean).map(x=>x[k])); const fv=(k,v)=>k==='ops'?fmt3(v):v.toFixed(1)+'%';
  const bar=(x,k,cls)=>x?`<span class="spl-b ${cls}"><i style="width:${Math.round(x[k]/mx(k)*100)}%"></i><b>${fv(k,x[k])}</b></span>`:'<span class="spl-b"><b>-</b></span>';
  const sm=x=>x&&x.pa<40?' <b class="warn">적은 표본</b>':'';
  return `<div class="spl" data-wsl="좌우 비교"><div class="row between"><span class="eyebrow">${S.y} 좌우 상대 비교</span>${p.splP?`<button class="tc-i" data-a="splP">${UI.splP?'이번 시즌':'지난 시즌'}</button>`:''}</div>
    <div class="spl-h"><span></span><span>${vs[0]} 상대 · ${L?L.pa:0}타석${sm(L)}</span><span>${vs[1]} 상대 · ${Rr?Rr.pa:0}타석${sm(Rr)}</span></div>
    ${M.map(([k,l])=>`<div class="spl-r"><span>${l}</span>${bar(L,k,'l')}${bar(Rr,k,'r')}</div>`).join('')}
    ${(()=>{ const H=splLine(S.H), Aw=splLine(S.A), Rs=splLine(S.RS); if(!H&&!Aw&&!Rs)return ''; const rowX=(l,x)=>`<div class="spl-x"><span>${l}</span><b>${x?fmt3(x.ops):'-'}</b><span class="small muted">${x?`${x.pa}타석 · 삼진 ${x.kp.toFixed(1)}%`:''}</span></div>`; return `<div class="spl-xs"><span class="eyebrow">${p.isP?'상황별 피OPS':'상황별 OPS'}</span>${rowX('홈',H)}${rowX('원정',Aw)}${rowX('득점권',Rs)}</div>`; })()}
    <p class="small muted">실제 경기 기록입니다(능력치의 좌우 평가와 다를 수 있음). 40타석 미만은 적은 표본입니다. 실제 기용은 감독이 정합니다. 홈·원정은 이 업데이트 이후 경기부터 쌓입니다.</p></div>`; }
/* 이동 구간 추세(최근 100타석·상대 100타자 창을 옮기며): 우리 선수만 경기별 기록을 보관 */
/* 최근 W타석: 마지막에 걸친 경기는 W에 맞게 비율로 잘라 더한다(경기 통째로 더하면 102타석이 됐다). 올해 로그만(검수 11-06) */
function rollSeries(p,W){ const G0=p.gl&&p.gl.y===G.year?p.gl.g||[]:[]; const out=[]; for(let i=0;i<G0.length;i++){ let n=0,a=[0,0,0,0,0,0,0,0]; for(let j=i;j>=0&&n<W;j--){ const g=G0[j], f=g[1]>0?Math.min(1,(W-n)/g[1]):1; n+=g[1]*f; for(let k=0;k<8;k++)a[k]+=(g[k+1]||0)*f; } if(n<W-1e-9)continue; out.push({i,day:G0[i][0],a}); } return out; }
function rollCard(p){ if(p.team==null)return ''; /* 경기별 기록은 모든 구단 선수에게 남는다(사용자 11-12) */ const W=100; const L=rollSeries(p,W); const tot=sum(((p.gl&&p.gl.y===G.year&&p.gl.g)||[]).map(g=>g[1]));
  const st=seasonTotal(p,G.year,'1군'), sAll=st?(p.isP?(st.bf||0):(st.pa||0)):0, u=p.isP?'명':'타석'; const part=sAll>tot; /* 경기별 기록은 우리 구단에서 뛴 경기만 보관한다(이적 전 경기는 시즌 합계에만) */
  const scope=part?`우리 구단에서 모은 경기별 기록 ${tot}${u}(이번 시즌 전체 ${sAll}${u} 중 이적 전 기록은 경기별로 없음)`:`이번 시즌 ${tot}${u}`;
  if(L.length<2)return `<p class="small muted">이동 구간 추세: ${scope}. ${W}${u}부터 추세를 표시합니다.</p>`;
  const w=520,h=130,l=40,r=10,t=8,b=18; const n=L.length?L[L.length-1].i+1:1; const X=i=>l+(w-l-r)*i/Math.max(1,n-1);
  const chart=(vals,lo,hi,fmt,lab,ref)=>{ const Y=v=>t+(h-t-b)*(1-(clamp(v,lo,hi)-lo)/(hi-lo)); return `<p class="small">${lab}</p><svg class="ds" viewBox="0 0 ${w} ${h}" role="img" aria-label="${lab}">${[lo,(lo+hi)/2,hi].map(v=>`<line class="gr" x1="${l}" x2="${w-r}" y1="${Y(v)}" y2="${Y(v)}"></line><text class="tk" x="${l-4}" y="${Y(v)+4}" text-anchor="end">${fmt(v)}</text>`).join('')}${ref!=null?`<line class="md" x1="${l}" x2="${w-r}" y1="${Y(ref)}" y2="${Y(ref)}"></line>`:''}<polyline class="gl-l" points="${vals.map(x=>`${X(x.i).toFixed(1)},${Y(x.v).toFixed(1)}`).join(' ')}"></polyline><circle class="gl-d" cx="${X(vals[vals.length-1].i).toFixed(1)}" cy="${Y(vals[vals.length-1].v).toFixed(1)}" r="4"><title>최근 ${W}${p.isP?'명':'타석'} ${fmt(vals[vals.length-1].v)}</title></circle></svg>`; };
  const lg=lgRates(p.isP);
  if(p.isP){ const k=L.map(x=>({i:x.i,v:x.a[2]/x.a[0]*100})), bb=L.map(x=>({i:x.i,v:x.a[3]/x.a[0]*100}));
    return `<div class="roll" data-wsl="최근 추세"><span class="eyebrow">이동 구간 추세 · 최근 상대 타자 ${W}명</span>${chart(k,0,40,v=>v.toFixed(0)+'%','탈삼진율(K%)',lg.k)}${chart(bb,0,20,v=>v.toFixed(0)+'%','볼넷율(BB%)',lg.bb)}<p class="small muted">${part?scope+'. ':''}점선은 리그 평균. 기록의 오르내림은 표본·상대 영향이 크고, 능력 변화를 뜻하지는 않습니다.</p></div>`; }
  const ob=L.map(x=>({i:x.i,v:(x.a[2]+x.a[4]+x.a[7])/x.a[0]})), kp=L.map(x=>({i:x.i,v:x.a[5]/x.a[0]*100}));
  return `<div class="roll" data-wsl="최근 추세"><span class="eyebrow">이동 구간 추세 · 최근 ${W}타석</span>${chart(ob,.2,.5,v=>fmt3(v),'출루율(타석 기준)',lg.obp)}${chart(kp,0,40,v=>v.toFixed(0)+'%','삼진율(K%)',lg.k)}<p class="small muted">${part?scope+'. ':''}점선은 리그 평균. 기록의 오르내림은 표본·상대 영향이 크고, 능력 변화를 뜻하지는 않습니다.</p></div>`; }
let _lgR={k:null}; function lgRates(isP){ const k=G.day+':'+isP; if(_lgR.k===k&&_lgR.g===G)return _lgR.v; /* 다른 세이브의 평균을 쓰지 않게(검수 11-09l) */ let pa=0,h=0,bb=0,hbp=0,so=0,bf=0,pso=0,pbb=0; const src=Object.values(G.players); for(const id in (G.arch||{}))if(!G.players[id])try{ src.push(archP(G.arch[id])); }catch(e){} /* 보관(은퇴·이탈) 선수 기록도 리그 평균에(검수 11-08) */ for(const q of src){ const x=q.arch?archSeason(q.arch,G.year):seasonTotal(q,G.year,'1군'); if(!x)continue; if(q.isP){ bf+=x.bf||0; pso+=x.so||0; pbb+=x.bb||0; } else { pa+=x.pa||0; h+=x.h||0; bb+=x.bb||0; hbp+=x.hbp||0; so+=x.so||0; } }
  const v=isP?{k:bf?pso/bf*100:null,bb:bf?pbb/bf*100:null}:{obp:pa?(h+bb+hbp)/pa:null, /* 선수 선과 같게 사구 포함(검수 11-06) */k:pa?so/pa*100:null}; _lgR={k,v,g:G}; return v; }
/* 타구 분포도: 방향(자리)별 타구 비중과 안타 비율, 유형(땅볼·라인드라이브·뜬공·팝플라이) 비중. 정규시즌 1군 기록 */
const SPR_Z={LF:[-45,-15,1],CF:[-15,15,1],RF:[15,45,1],'3B':[-45,-22.5,0],SS:[-22.5,0,0],'2B':[0,22.5,0],'1B':[22.5,45,0]}; const SPR_TL={GB:'땅볼',LD:'라인드라이브',FB:'뜬공',PU:'팝플라이'};
function sprayCard(p,selected){ const S=selected||(UI.sprP&&p.sprP?p.sprP:p.spr); if(!S)return ''; const T=S.t||{}; const tot=Object.values(T).reduce((a,x)=>a+x[0],0); if(!tot)return '';
  const mix=`<div class="spr-mix">${['GB','LD','FB','PU'].map(k=>{ const x=T[k]||[0,0]; const pc=Math.round(x[0]/tot*100); return `<span style="flex:${Math.max(pc,1)}" class="spr-t ${k}" title="${SPR_TL[k]} ${x[0]}개 · 안타 ${x[1]}"><b>${SPR_TL[k]}</b> ${pc}%</span>`; }).join('')}</div>`;
  if(p.isP)return `<div class="spr" data-wsl="타구 분포"><div class="row between"><span class="eyebrow">${S.y} 맞은 타구 유형 · ${tot}개</span>${!selected&&p.sprP?`<button class="tc-i" data-a="sprP">${UI.sprP?'이번 시즌':'지난 시즌'}</button>`:''}</div>${mix}</div>`;
  const Z=S.z||{}; const zt=Object.values(Z).reduce((a,z)=>a+z[0],0)||1; const cx=170,cy=196; const pt=(r,a)=>[cx+r*Math.sin(a*Math.PI/180),cy-r*Math.cos(a*Math.PI/180)];
  const wedge=(k)=>{ const [a0,a1,of]=SPR_Z[k]; const r0=of?104:22, r1=of?180:100; const z=Z[k]||[0,0,0,0]; const sh=z[0]/zt; const p1=pt(r0,a0),p2=pt(r1,a0),p3=pt(r1,a1),p4=pt(r0,a1); const op=(.12+sh/.35*.75).toFixed(2); const mid=pt((r0+r1)/2,(a0+a1)/2);
    return `<g><path class="spr-w" d="M${p1} L${p2} A${r1} ${r1} 0 0 1 ${p3} L${p4} A${r0} ${r0} 0 0 0 ${p1} Z" style="fill-opacity:${op}"><title>${POSS[k]||k} 방향 타구 ${z[0]}개(${Math.round(sh*100)}%) · 안타 ${z[1]} · 장타 ${z[2]} · 홈런 ${z[3]}</title></path><text x="${mid[0].toFixed(1)}" y="${(mid[1]+4).toFixed(1)}" text-anchor="middle">${Math.round(sh*100)}%</text></g>`; };
  const ZO=[...Object.keys(SPR_Z),...['P','C'].filter(k=>Z[k]?.[0])]; const zr=k=>{ const z=Z[k]||[0,0,0,0]; return `<tr><td>${k==='P'?'투수':POSS[k]||k} 쪽</td><td class="num">${z[0]}</td><td class="num">${Math.round(z[0]/zt*100)}%</td><td class="num">${z[0]?Math.round(z[1]/z[0]*100)+'%':'-'}</td><td class="num">${z[2]}</td><td class="num">${z[3]}</td></tr>`; };
  const tbl=`<table class="sqt spr-z"><thead><tr><th>방향</th><th>타구</th><th>비중</th><th>안타 비율</th><th>장타</th><th>홈런</th></tr></thead><tbody>${ZO.map(zr).join('')}</tbody></table>`;
  return `<div class="spr" data-wsl="타구 분포"><div class="row between"><span class="eyebrow">${S.y} 타구 분포 · 인플레이 타구와 홈런 ${tot}개</span>${!selected&&p.sprP?`<button class="tc-i" data-a="sprP">${UI.sprP?'이번 시즌':'지난 시즌'}</button>`:''}</div>
    <div class="spr-g"><svg class="spr-f" viewBox="0 0 340 206" role="img" aria-label="수비 위치별 타구 분포">${Object.keys(SPR_Z).map(wedge).join('')}<path class="spr-l" d="M${pt(180,-45)} L${cx} ${cy} L${pt(180,45)}"></path></svg><div class="tw">${tbl}</div></div>${mix}
    <p class="small muted keep">그림은 수비 위치별 타구 비중입니다. ${Z.P?.[0]||Z.C?.[0]?'투수·포수 쪽 타구는 표에만 표시합니다. ':''}${p.bt==='좌'?'좌타자라 당겨치면 1루·우익 쪽입니다.':p.bt==='양'?'양타자는 투수에 따라 타석이 바뀝니다.':'우타자라 당겨치면 3루·좌익 쪽입니다.'}</p></div>`; }
function reportCard(p,noTools){
  const rp=rpOwnView(p,leagueCurrentReport(p)); /* 우리가 지명한 선수는 기존 우리 선수와 같은 문구(58_pot_tier) */
  if(hideOvr(p))return `<section class="card"><div class="row between"><h2 class="sec">스카우트 의견</h2><span class="small muted">${fdHideNow(p)?'우리 스카우트 추정':p.foreign&&p.team==null?`조사 단계 · ${fScout(p,rp).l}`:`${esc(rp.who)} · 정확도 ${rp.conf}${scEyeTag(p,rp)}`}</span></div>${p.foreign&&p.team==null?fsBox(p,rp):''}
    <div class="row">${(()=>{ const m=G.mgr[G.user]; if(!m||m.interim||G.unemp)return ''; const RL=mgrRolesOf(m).filter(x=>MROLE[x].bat?!p.isP:p.isP); const k=RL.find(x=>roleOk(p,x)); if(k)return `<span class="pill acc" title="${esc(`${m.name} 감독이 원하는 역할: ${MROLE[k].role}. ${roleTags(p,k)}. 기준: ${crTxt(k)}`)}">감독 야구에 맞음 · ${esc(MROLE[k].l)}</span>`;
      /* 맞지 않으면 가장 가까운 역할과 모자란 기준을 보여 준다(사용자 11-12: 기준을 직관적으로) */ const c=RL.map(x=>({x,s:roleShort(p,x)})).filter(o=>o.s<=12).sort((a,b)=>a.s-b.s)[0]; return c?`<span class="pill" title="${esc(`${m.name} 감독이 원하는 ${MROLE[c.x].l}의 기준: ${crTxt(c.x)}`)}">${esc(MROLE[c.x].l)}까지 ${esc(roleCheck(p,c.x).filter(o=>!o.ok).map(o=>o.pos?'포지션 다름':`${o.l} ${o.need-o.cur} 부족`).join(', '))}</span>`:''; })()}${(()=>{ const fv=ppFond(p,G.user); return fv&&p.team!==G.user?`<span class="pill good" title="단장이 언론 앞에서 데려오고 싶다고 말한 선수입니다. FA 때 우리 구단을 더 좋게 봅니다">우리 구단에 호감</span>`:''; })()}${p.team!=null&&team(p.team).cap===p.id?'<span class="pill good">주장</span>':''}${p.team!=null&&!p.foreign&&p.region&&team(p.team).region===p.region?`<span class="pill good" title="구단 연고 지역(${esc(p.region)}) 출신. 팬 인기가 더 오르고 FA·재계약 때 이 구단을 조금 더 원합니다">연고 출신</span>`:''}${p.team!=null&&isFranchise(p)?`<span class="pill acc">${esc(tshort(p.team))} 프랜차이즈 스타 · ${teamTenure(p,p.team).n}시즌</span>`:''}${fdHideNow(p)?`<span class="pill">예상 역할 ${esc(fdRole(p,fdEstOf(p)))}</span>`:`<span class="pill acc">${esc(rp.arch)}</span>${p.foreign?(rp.role?`<span class="pill">올해 예상 ${esc(rp.role)}</span>`:''):rp.role?`<span class="pill">장래 ${esc(rp.role)}</span>`:'<span class="pill">잠재력 판단 불가</span>'}<span class="pill ${rp.risk==='높음'?'bad':rp.risk==='낮음'?'good':''}">위험도 ${rp.risk}</span>`}${rp.eta?`<span class="pill">1군까지 약 ${rp.eta}년</span>`:''}</div>
    ${glassNote(p)}<div class="quote">${(fdHideNow(p)?[fdScoutLine(p),fdDataLine(p,G.fd.y-1)]:p.prospect?(()=>{ const V=draftView(p,rp); return [`확인된 기록: ${V.rec}`,`관찰 의견: ${V.obs}`,`성장 전망: ${V.fut}`,`위험도 ${amRisk(p,rp).lv}: ${amRisk(p,rp).txt}`,...(draftClaim(p)?[draftClaimTxt(draftClaim(p))+'. 스카우트 의견이라 틀릴 수 있습니다.']:[])]; })():rp.notes).map(n=>`<p>${esc(n)}</p>`).join('')}</div>${p.foreign?curExBox(p,rp):''}
    <p class="small muted">${p.fdPool||fdHideNow(p)?'창단 드래프트에서 지명되기 전에는 능력치를 숨깁니다. 지난 시즌 기록·나이·스카우트 의견을 참고하세요. 지명 후 현재 능력이 공개되며, 잠재력은 계속 추정치로 표시됩니다.':p.prospect?'아마추어 선수는 능력치를 알 수 없습니다. 학년별 기록과 스카우트 의견으로 판단하세요. 지명하면 우리 코치진이 능력치를 파악합니다.':'위 능력치는 스카우트 추정입니다. 조사 단계가 낮을수록 실제와 차이가 크니 지난 리그 기록과 함께 보세요. 영입하면 코치진이 정확히 파악합니다.'}</p></section>`;
  const bar=t=>{ const w=v=>Math.round((v-20)/60*100); const fut=false; /* owner 11-30: no per-ability potential */ return `<div class="tool" style="--c:${rcol(t.cur)};--c2:${rcol(t.fut)}"><span>${TOOLK[t.k]}</span>${(()=>{ const sd=rp.exact?0:(rp.sd||0)*.9, b=sd>=1.5?dvSd(t.cur,sd):0; const span=scoutBounds(dvG(t.cur,rp.exact),b); return b>=2?`<span class="small num">${span.lo}~${span.hi}</span>`:rchipG(t.cur,rp.exact); })()}<span class="track"><span class="mid"></span>${fut?`<span class="fut" style="width:${w(t.fut)}%"></span>`:''}<span class="now" style="width:${w(t.cur)}%"></span></span>${fut?'<span class="small muted">성장 예상</span>':'<span></span>'}</div>`; };
  return `<section class="card">
    <div class="row between"><h2 class="sec">스카우트 리포트</h2><span class="small muted">${esc(rp.who)}${rp.holdStop?' '+hiI(scHoldTip(rp)):''} · ${rp.exact?'잠재력 추정 ':''}정확도 ${rp.conf}${scEyeTag(p,rp)}</span></div>
    <div class="tiles">${(()=>{ const cv=curView(p,rp); return `<div class="tile"><span class="g" style="color:${rcol(cv.v)}">${dvG(cv.v,cv.ex)}</span><span class="l">${scoutSaved(rp)?'이적 당시 종합':cv.est?`예상 종합 ${cv.lo}~${cv.hi}`:'현재 종합'}</span></div>`; })()}${p.foreign?(()=>{ const cv=curView(p,rp); const pj=projKBO(p,cv.v,cv.sd); return `<div class="tile key"><span class="g" style="font-size:var(--fs-rating)">${pj?pj.mid:'?'}</span><span class="l">올해 예상 ${pj?(pj.k==='era'?'ERA':'OPS'):''}</span></div>`; })():`<div class="tile key"><span class="g" style="font-size:var(--fs-rating)">${rp.ofp!=null?potStars(potTierP(rp,p).st):'?'}</span><span class="l">잠재력 추정</span></div>`}<div class="tile"><span class="g" style="font-size:var(--fs-rating)">${rp.sd>=90?'판단 불가':rp.exact&&p.team!=null&&!p.foreign?'낮음':rp.sd>=8?'높음':rp.sd>=5?'보통':'낮음'}</span><span class="l">평가 불확실성</span></div><div class="tile"><span class="g" style="font-size:var(--fs-rating)">${p.inj>.26?'높음':p.inj>.18?'보통':'낮음'}</span><span class="l">건강 위험</span></div>${rp.eta?`<div class="tile"><span class="g" style="font-size:var(--fs-rating)">${rp.eta}년</span><span class="l">1군 도달 예상</span></div>`:''}</div>
    ${rp.role&&!p.fdPool?`<p class="small"><span class="muted">${p.foreign?'올해 예상 역할':'장래 역할'}</span> <b>${esc(potRoleTxt(p,rp))}</b></p>`:''}${curExBox(p,rp)}${!p.fdPool?(()=>{ const st=scoutTraitRead(p); return `<p class="small"><span class="muted">성향</span> ${st?`${esc(st.txt)} <span class="muted">· ${esc(st.src)} · 신뢰도 ${esc(st.conf)}</span>`:esc(mentalSum(p))}</p>`; })():''}
    ${noTools?'':`<div class="tools">${rp.tools.map(bar).join('')}</div>
    <p class="small muted">${p.foreign?'외국인 선수는 올해 기량만 평가합니다. 막대는 현재 수준입니다.':'왼쪽 숫자는 현재, 막대 끝은 스카우트가 보는 미래(추정)입니다.'}</p>`}
    ${glassNote(p)}<div class="quote">${rp.notes.map(n=>`<p>${esc(n)}</p>`).join('')}</div>
  </section>`;
}
/* cafe 12-17 (휴민): a 육성 player blocked only by a full formal roster can be swapped with one formal player (engine ysSwapUser; the same rules as the two single moves) */
function ysSwapOffer(p){ return !!p&&p.ys&&p.team===G.user&&!G.unemp&&ysUpWhy(p,G.user)===YS_FULL_WHY(); }
function ysSwapPanel(p){ const L=ysSwapCands(p.id);
  const tip='고른 정식 선수는 육성선수로 내려가고(연봉은 최저 연봉으로, 1군 엔트리에서 빠짐) '+p.name+'은(는) 정식 선수로 등록됩니다. 연봉 1억 원 이하이고 FA·다년계약이 아닌 국내 선수만 고를 수 있습니다. 가치가 낮은 선수부터 보입니다.';
  const head=`<div class="ysw-h"><b>맞바꿀 정식 선수</b>${hiI(tip)}<span class="ysw-m">${L.length}명</span></div>`;
  if(!L.length)return `<div class="ysw">${head}<p class="ysw-note bad">맞바꿀 수 있는 정식 선수가 없습니다.</p></div>`;
  return `<div class="ysw">${head}<div class="ysw-l" role="list">${L.map(q=>`<div class="ysw-r" role="listitem"><span class="ysw-n"><b>${esc(q.name)}</b> <span class="ysw-m">${esc(posLabel(q))} · ${q.age}세 · ${money(q.sal)}${q.e1?' · 1군':''}</span></span><button class="btn small" data-a="ysSwap" data-v="${p.id}:${q.id}">맞바꾸기</button></div>`).join('')}</div></div>`; }
/* cafe 12-18: a 2군 pitcher in the starter lesson cannot be called up; one button ends the lesson and sends the call-up request (sheet, entry tab, 2군 pitchers) */
function sp2UpOk(p){ return !!p&&!G.unemp&&p.team===G.user&&p.isP&&!p.e1&&!p.ys&&entryOn()&&rpPlanOf(p.team,p)==='sp2'; }
function sp2UpBtn(p){ return sp2UpOk(p)?`<button type="button" class="btn small" data-a="sp2Up" data-v="${p.id}">보직 바꾸고 1군 등록</button>`:''; }
function entryForm(p){
  const on=entryOn(); let st;
  if(p.ys)st=`<b>육성선수</b> · 정식 로스터(${ROSTER_MAX}명) 밖에서 2군 경기에 나갑니다.`;
  else if(!on)st='시즌 중이 아니라 1군 엔트리가 없습니다.';
  else if(p.e1)st=`<b>1군 등록</b> · ${p.upDay!=null?dmd(p.upDay)+' 등록':''}`;
  else { const dw=p.downDay!=null&&!reupOpen(p); /* 12-18 QC: the real re-registration rule (between postseason series: at once) */ const why=p.isP&&rpPlanOf(p.team,p)==='sp2'?'2군 선발 수업 중 · 아래 \'보직 바꾸고 1군 등록\'으로 수업을 마치고 올릴 수 있음':p.susp>G.day?`출장 정지 중 · ${dmd(Math.max(p.susp,dw?p.downDay+10:0))}부터 등록 가능`:dw?dmd(p.downDay+10)+'부터 재등록 가능':p.downDay!=null&&canUp(p)?'재등록 가능':''; st=`<b>2군</b>${p.downDay!=null?` · ${dmd(p.downDay)} 말소`:''}${why?' · '+why:''}`; } /* 콜업이 잠긴 이유를 같이(검수 11-08). 출장 정지도 버튼과 같은 기준으로, 해제일까지(검수 11-09zi) */
  const btns=[];
  const dbs=on&&p.e1?entryBtnState(p,false):null; /* 12-18 QC: off with the reason when the send-down check fails */
  if(on&&!p.ys)btns.push(p.e1?`<button class="btn small" data-a="reqDown" data-v="${p.id}" ${dbs.on?'':'disabled'}>2군 말소 요청</button>`:(sp2UpOk(p)?sp2UpBtn(p):`<button class="btn small" data-a="reqUp" data-v="${p.id}" ${canUp(p)?'':'disabled'}>1군 콜업 요청</button>`));
  const swp=p.ys&&ysSwapOffer(p);
  if(p.ys)btns.push(swp?`<button class="btn small" data-a="ysSwapPick" data-v="${p.id}" aria-expanded="${UI.ysSwapFor===p.id}">맞바꿀 정식 선수 고르기</button>`:`<button class="btn small" data-a="fromYS" data-v="${p.id}">정식 선수로 등록</button>`);
  else if(!p.foreign&&!p.faC&&p.sal<=100)btns.push(`<button class="btn small" data-a="toYS" data-v="${p.id}">육성선수로 전환</button>`);
  return `<section class="card"><span class="eyebrow">엔트리</span><p class="small">${st}</p>${swp?`<p class="ysw-note">정식 로스터 ${ROSTER_MAX}명이 꽉 찼습니다. 정식 선수 1명과 맞바꿔 등록할 수 있습니다.</p>`:''}<div class="row">${btns.join('')}</div>${dbs&&!dbs.on?`<p class="small">${esc(dbs.why)}</p>`:''}${swp&&UI.ysSwapFor===p.id?ysSwapPanel(p):''}${UI.entMsg&&UI.entMsg.id===p.id?`<div class="note">${esc(UI.entMsg.t)}</div>`:''}<p class="small muted">1군 엔트리 ${entryLimit()}명은 감독이 관리합니다. ${hiI('콜업·말소 요청은 감독 성향과 관계에 따라 거절될 수 있습니다. 말소 후 10일이 지나야 다시 콜업할 수 있습니다. 육성선수 정식 등록은 5월 1일~정규시즌 종료일이며, 포스트시즌 신규 등록은 제한됩니다.')}</p></section>`;
}
function growthCard(p){
  if(p.prospect||p.team!==G.user||!p.oh||!p.oh.length)return '';
  const pts=p.oh.map(x=>({y:x.y,v:clamp(r5(x.o+hn('gh'+x.y,p.id)*1.5),20,80)}));
  const lg=p.devLog,whyLabels={slump:'겨울 기량 퇴보','form-back':'흐트러진 폼 회복','potential-reassessment':'잠재력 기대 재평가','training-opportunity':'집중훈련 성장기회 조정',aging:'노화에 따른 변화',military:'현역 복무 중 훈련 공백',bloom:'늦게 터진 재능','meeting-focus':'결산 회의 집중 육성'},why=lg&&lg.tid===G.user&&Array.isArray(lg.reasons)?[...new Set(lg.reasons)].map(k=>whyLabels[k]).filter(Boolean):[]; const pl=lg?(lg.play>=1.08?'주전급 출전':lg.play>=1?'충분한 출전':lg.play>=.92?'출전 부족':'거의 못 뜀'):'';
  return `<section class="card"><div class="row between"><span class="eyebrow">연도별 코치진 평가</span><span class="small muted">겨울에 일부, 시즌 중 세 번(5/1·6/20·8/10) 나눠 반영</span></div>${(()=>{ const t=typeof devQText==='function'?devQText(p):''; return t?`<p class="small">${esc(t)}</p>`:''; })()}
    <div class="growth">${pts.map(x=>`<div><i style="height:${Math.max(6,(x.v-20)*1.6)}px;background:${rcol(x.v)}"></i><b>${dvG(x.v)}</b><span>${String(x.y).slice(2)}</span></div>`).join('')}</div>
    ${lg?`<p class="small muted">지난 겨울 성장 요인: ${lg.y}시즌 ${pl} · ${esc(lg.fac)}${lg.tid===G.user&&lg.manager?` · ${esc(lg.manager.name)} 감독 · ${mgrYouthWord(lg.manager.youth)}`:''}</p>`:''}${why.length?`<p class="small muted">반영 요인: ${why.map(esc).join(' · ')} ${hiI('잠재력 평가는 성장을 보장하지 않습니다. 시즌 폼이나 컨디션은 기본 기량 변화와 다릅니다.')}</p>`:''}</section>`;
}
/* 이름·등번호·얼굴 고치기 상자(pEditBox)는 72_cosmetic.js. 능력·잠재력·나이 에디터는 없앴다(구단주 결정 11-17) */
function face6Thumb(tid,i){ return face6At(tid,i); } /* 같은 얼굴 주소·자르기(77_assets_ui.js faceCut) */
/* 12-17 one career: the overseas record of a departed player who is still playing abroad */
function archOvsNow(a){ try{ return typeof ovsAbroadOf==='function'?ovsAbroadOf(a.id).find(x=>!x.back&&x.end==null)||null:null; }catch(e){ return null; } }
function archSheet(a){ const tw=sum(a.rows.concat(a.tw?.rows||[]).map(r=>r.war||0)); const f3=v=>fmt3(v), rec=archRecBlock(a); /* 12-16: the active 기록-tab season table (its 포스트시즌·수비 tabs replace the separate tables below) */
  const row=r=>a.isP?`<tr><td>${r.y}</td><td>${badge(r.t,14)} ${esc(tshort(r.t,r.y))}</td><td>${r.g||'-'}</td><td>${ipStr(r.outs||0)}</td><td>${r.outs?archLine(r).era.toFixed(2):'-'}</td><td>${r.w||0}-${r.l||0}${r.sv?` ${r.sv}세`:''}</td><td>${r.so||0}</td><td>${(r.war||0).toFixed(1)}</td></tr>`
    :(()=>{ const ab=r.ab||0, L=archLine(r); /* 현역과 같은 계산 */ return `<tr><td>${r.y}</td><td>${badge(r.t,14)} ${esc(tshort(r.t,r.y))}</td><td>${r.pa||0}</td><td>${ab}</td><td>${ab?f3(L.avg):'-'}</td><td>${r.hr||0}</td><td>${ab?f3(L.ops):'-'}</td><td>${r.sb||0}</td><td>${(r.war||0).toFixed(1)}</td></tr>`; })();
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut" data-stop="1" role="dialog" aria-label="${esc(a.name)} 기록"><div class="sheet-head"><div><span class="eyebrow">리그를 떠난 선수${a.foreign?` · ${a.foreign==='아시아'?'아시아쿼터':'외국인'}`:''}</span><h2 class="sec">${esc(a.name)}<button class="pe-b" data-a="pEditOpen" data-v="${a.id}" title="이름 바꾸기">고치기</button> <span class="small muted">${esc(a.isP?a.pos:(POSK[a.pos]||a.pos||''))} · ${a.y}년 ${a.age}세</span></h2>${UI.pEdit===a.id?pEditBox(a):''}</div><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
    ${(()=>{ const l=typeof lifeLine==='function'?lifeLine(a.id):''; return l?`<p class="small life-line"><b>${esc(l)}</b></p>`:''; })()}${a.why?`<p class="small">${esc(a.why)}</p>`:''}${(()=>{ const t=typeof famKidsTag==='function'?famKidsTag('pl:'+a.id):''; return t?`<p class="small">${t}</p>`:''; })()}<p class="small muted">1군 통산 WAR ${tw.toFixed(1)} · 마지막 소속 ${a.t!=null?esc(tshort(a.t)):'-'}. 리그를 떠나 지금 능력은 볼 수 없고, 남긴 기록만 보관합니다.${archOvsNow(a)?` 지금은 ${esc(archOvsNow(a).club||ovsLvlL(archOvsNow(a).lg))}에서 뛰고 있어 해외 시즌도 같은 표에 이어 붙입니다.`:''}</p>${archOvsNow(a)?`<div class="row"><button class="btn" data-a="ovlPlayer" data-v="${esc(String(archOvsNow(a).id))}">해외 리그 선수 정보</button></div>`:''}${rec}${archFullView(a,!!rec)||`${a.aw&&a.aw.length?`<p class="small">수상: ${a.aw.map(esc).join(' · ')}</p>`:''}${a.feats&&a.feats.length?`<p class="small">진기록: ${a.feats.map(f=>`${f.y} ${esc(f.txt)}${f.vs?` (${esc(f.vs)})`:''}`).join(' · ')}</p>`:''}
    ${rec?'':`<div class="tw"><table class="mst"><thead><tr>${a.isP?'<th>시즌</th><th>구단</th><th>경기</th><th>이닝</th><th>ERA</th><th>승-패</th><th>탈삼진</th><th>WAR</th>':'<th>시즌</th><th>구단</th><th>타석</th><th>타수</th><th>타율</th><th>홈런</th><th>OPS</th><th>도루</th><th>WAR</th>'}</tr></thead><tbody>${a.rows.slice().sort((x,y)=>x.y-y.y).map(row).join('')}</tbody></table></div>`}`}${rec?'':psTable({isP:!!a.isP,psY:a.psY})}${!rec&&a.rows.some(r=>r.fd)?`<h3 class="sec">수비 기록</h3>${fdTable({hist:a.rows.map(r=>Object.assign({lvl:'1군'},r))})}`:''}</div></div>`; } /* 보관 카드 수비 기록: 현역 '수비' 탭과 같은 표(검수 11-23) */
/* Archived (retired / departed, incl. foreigners) full view, cafe 11-29: same 역사 table as active players (with 통산·해외 rows), overseas seasons from G.abroad, and careerHub (awards, rings, feats, milestones, clubs).
   Derived at render time from G.arch / G.feats / G.abroad; nothing stored. Falls back to the plain table when the profile helpers are absent (rule-test eval). */
function archPv(a){ const q=archP(a); q.hist=q.hist.filter(h=>h.lvl==='1군'); /* drop the rookie-eligibility 2군 placeholder */ if(a.aw)q.aw=a.aw.slice();
  if(a.draft?.y!=null)q.draft={...q.draft,...a.draft};
  if(a.rsDraft)q.rsDraft={...a.rsDraft};
  if(a.school)q.school=a.school;
  const own=a.feats||[], ids=new Set(own.map(f=>f.i)), lg=(G.feats||[]).filter(x=>x.pid===a.id&&!ids.has(x.id)).map(x=>({i:x.id,y:x.y,d:x.d,k:x.k,txt:x.txt,vs:x.vs||'',n:x.n,tid:x.tid}));
  q.feats=own.concat(lg).sort((x,z)=>z.y-x.y||(z.d||0)-(x.d||0)); return q; }
/* cafe 12-20 (기록 표 통일): rec = the archived card already shows the 기록-tab season table above, so the 역사 table is not drawn twice */
function archFullView(a,rec){ if(typeof pfHistTab!=='function'||typeof careerHub!=='function'||typeof archP!=='function'||typeof pfHistRows!=='function')return '';
  try{ const q=archPv(a), qh=archRecQ(a), R=pfHistRows(qh), ys=R.map(r=>r.y), gap=[]; if(ys.length)for(let y=Math.min(...ys)+1;y<Math.max(...ys);y++)if(!ys.includes(y))gap.push(y);
    const note=gap.length?`<p class="small muted keep">${gap.join('·')}시즌: 보관된 경기 기록이 없습니다.</p>`:'';
    const cv={...q,hist:q.hist.concat(qh.hist.filter(h=>h.lvl==='퓨처스'))};
    return (rec?'':pfHistTab(qh))+note+careerHub(cv); }catch(e){ return ''; } }
/* 12-16 retired records (cafe 단장님입니다, owner: "디테일한 기록 다 보여주게 해서 히스토리로"): the archived player's season table is the
   active 기록-tab table (seasonStatsBlock/statTable0: same columns and column editor, 1군·퓨처스 filter, season sums, club badges, 포스트시즌·수비 tabs).
   View-only faces built from the archive at render time, nothing stored: 1군 rows (a.rows), 퓨처스 rows (a.fr, kept from 12-16), preStats.
   Pitcher runs allowed: a row without an r field shows '-' (older archives dropped a counted zero; r:0 is kept from 12-16), rx keeps the partial mark.
   Seasons drawn from ratings carry the 추정 tag like the active table: 1군 lines of the two years before the pre-start season (56_past_seasons pre:1,
   years < startY-1; the pre-start season itself is played), 퓨처스 lines before startY (stSrc). */
function archRecRow(r,lvl,isP,pos0){ const o=Object.assign({lvl,pos:pos0},archFull(r)); delete o.war; delete o.wn; /* stored WAR: the table recomputes it per row like the active one, and addTo would add it into the 통산 row */ if(isP&&!Object.prototype.hasOwnProperty.call(r,'r'))delete o.r; if(r.rx)o.rx=1; if(lvl==='1군'?G.startY!=null&&+o.y<G.startY-1:G.startY!=null&&+o.y<G.startY)o.est=1; return o; }
function archRecQ(a){ const q=archPv(a), pos0=q.isP?'P':a.pos; q.hist=(a.rows||[]).map(r=>archRecRow(r,'1군',q.isP,pos0)).concat(archFuturesRows(a).map(r=>archRecRow(r,'퓨처스',q.isP,pos0)),(a.preStats||[]).map(h=>({...h}))); return q; }
/* two-way: the other side (a.tw) as its own player face, like twOther but with the same row fixes and its 퓨처스 rows */
function archRecTw(a,q){ const T=a.tw; if(!T||!((T.rows||[]).length||archFuturesRows(T).length||(T.preStats||[]).length))return null; const isP=!!T.isP, pos0=isP?'P':'DH';
  const o=Object.assign({},q,{isP,pos:pos0,role:null,twV:1,hist:(T.rows||[]).map(r=>archRecRow(r,'1군',isP,pos0)).concat(archFuturesRows(T).map(r=>archRecRow(r,'퓨처스',isP,pos0)),(T.preStats||[]).map(h=>({...h})))}); delete o.psY; Object.defineProperty(o,'twBase',{value:q}); return o; }
function archRecBlock(a){ if(typeof seasonStatsBlock!=='function'||typeof statTable0!=='function'||typeof archPv!=='function'||typeof archFull!=='function')return '';
  try{ const q=archRecQ(a), o=archRecTw(a,q), tip=`리그를 떠난 선수가 남긴 시즌 기록입니다. F는 2군(퓨처스) 기록입니다.${q.hist.some(h=>h.lvl==='퓨처스')||o?.hist.some(h=>h.lvl==='퓨처스')?'':' 이 선수의 보관 자료에는 퓨처스 기록이 없습니다.'} 투수 실점이 '-'인 시즌은 실점을 따로 보관하지 않은 기록입니다.`;
    const lvO=o&&!(q.hist||[]).some(h=>h.lvl==='퓨처스')&&typeof statLvlBar==='function'?statLvlBar(o):''; /* retired QC 12-18 #2: 1군/2군 buttons when only the other side has 2군 rows; #5: the side table hides on 포스트시즌/수비 like the active card */
    const side=o&&UI.cSea!=='ps'&&UI.cSea!=='fd'?`<div class="st-head"><span class="eyebrow">${o.isP?'투구':'타격'} 기록(이도류)</span>${lvO}${typeof colEditBtn==='function'?colEditBtn(stColKey(o)):''}</div>${typeof colTableWrap==='function'?colTableWrap(statTable0(o),'st-colw'):`<div class="tw">${statTable0(o)}</div>`}`:'';
    return `<section class="card arch-rec"><div class="pf-rec-season">${seasonStatsBlock(q,{t:'시즌별 기록',tip})}${side}</div></section>`; }catch(e){ return ''; } }
/* 상단바와 메뉴를 남긴 채 상세 본문에 사용할 실제 영역을 계산한다. */
let _appFrameObserver=null,_appFrameHeader=null;
function appFrameSync(){const root=document.documentElement,head=document.querySelector('#app .fmtop,#app .top,#app .dtop'),nav=document.querySelector('#app .bnav'),side=document.querySelector('#app .fmside,#app .rail');const visible=e=>e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0;const top=visible(head)?Math.max(0,head.getBoundingClientRect().bottom):0,bottom=visible(nav)?Math.max(0,innerHeight-nav.getBoundingClientRect().top):0,left=visible(side)?Math.max(0,side.getBoundingClientRect().right):0;const z=uiZ();cssVarSet(root,'--app-header-h',top/z+'px');cssVarSet(root,'--app-footer-h',bottom/z+'px');cssVarSet(root,'--app-side-w',left/z+'px');cssVarSet(root,'--detail-height',Math.max(160,(innerHeight-top-bottom)/z)+'px');
  if(head!==_appFrameHeader&&typeof ResizeObserver!=='undefined'){_appFrameObserver?.disconnect();_appFrameHeader=head;_appFrameObserver=new ResizeObserver(()=>appFrameSync());if(head)_appFrameObserver.observe(head);}}
function sheetScrollHost(){const host=$('#sheet'),sheet=host?.querySelector('.sheet');return document.documentElement.classList.contains('detail-page-open')&&innerWidth<1100?host:sheet||host;}
function sheetScrollY(){return sheetScrollHost()?.scrollTop||0;}
function sheetScrollTo(y){const e=sheetScrollHost();if(e)e.scrollTop=y;}
function detailViewKey(sh){const label=sh.getAttribute('aria-label')||'상세';let target='';if(sh.matches('.ngt'))target=[UI.ngt?.k,UI.ngt?.id];else if(sh.matches('.negw'))target=[UI.negWin?.k,UI.negWin?.id];else if(sh.matches('.psh'))target=[UI.sheet,UI.ptab||'abil'];else if(sh.matches('.cast'))target=UI.cast?.g;else if(sh.matches('.manager-profile'))target=UI.mgrCandidate;else if(sh.matches('.cw'))target=G.cwS?.id??G.cwS?.day;else if(sh.matches('.wkres'))target=[UI.wkres?.from,UI.wkres?.to];else if(sh.matches('.iv'))target=G.iv?.id;else if(UI.person)target=UI.person;else if(UI.teamSh!=null)target=UI.teamSh;else if(UI.game!=null)target=UI.game;return JSON.stringify([label,target]);}
function detailPageSync(el){
  const sh=el&&el.querySelector('.sheet,.cast'),active=!!sh,cast=sh?.classList.contains('cast');
  const was=document.documentElement.classList.contains('detail-page-open');
  if(active&&!was)UI._detailReturn={y:scrollY,tab:UI.tab,focus:document.activeElement};
  document.documentElement.classList.toggle('detail-page-open',active);
  document.documentElement.classList.toggle('cast-page-open',!!cast); if(typeof fmBackSync==='function')fmBackSync(); /* the top-left ‹ goes back from a detail page (owner 12-04) */
  // A responsive layout pass can run while the independent school modal is open.
  if(!cast&&typeof Match3D!=='undefined'&&!document.querySelector('dialog.school-ground[open]'))Match3D.dispose();
  document.querySelectorAll('#app main.content,#app .subhead,#app .fmmain,#app .dshell>.gut').forEach(e=>{e.inert=active;});appFrameSync();
  if(active){
    const key=detailViewKey(sh);UI._detailKey=key;sh.dataset.detailKey=key;
    let history=UI._detailStack;if(!was||!history)history=UI._detailStack=[];const index=history.findIndex(x=>x.key===key);
    if(index>=0)history.length=index+1;else{history.push({key,y:0});if(history.length>24)history.shift();}
    const position=history[history.length-1];
    sh.classList.add('detail-page'); sh.setAttribute('role','region'); sh.removeAttribute('aria-modal');
    const scrim=sh.closest('.scrim'); if(scrim){scrim.classList.add('detail-page-wrap');scrim.removeAttribute('data-a');}
    const bar=document.createElement('nav');bar.className='detail-navigation';bar.setAttribute('aria-label','상세 화면 이동');
    bar.innerHTML=fmOn()&&[...document.querySelectorAll('#app [data-a="fmBack"]')].some(b=>b.getClientRects().length)?'':'<button class="btn small detail-back" data-a="detailBack">‹ 뒤로</button><span>이전 화면으로'+(touchDev()?'':' · Esc')+'</span>'; /* 12-06: the in-page back stays whenever the shell's own back button is not on screen (founding draft has its own top bar) */ /* owner 12-04: on PC the top-left ‹ (fmBack -> detailBack) goes back; the bar keeps only 이전/다음 and the card actions */
    if(!cast&&(sh.matches('.ps,.psh'))){const nav=relNav(peopleCurrent());if(nav){bar.classList.add('people-navigation');bar.insertAdjacentHTML('beforeend',nav);}}
    if(!cast&&sh.matches('.pc2-sheet')&&sh.querySelector('.pc2-pair')){
      const actions=sh.querySelector('.pc2-actions'),title=sh.querySelector('.sheet-head h2');
      if(title&&actions){
        bar.classList.add('pc2-nav');
        const back=bar.querySelector('.detail-back');
        if(back)bar.replaceChildren(back,actions);
        else bar.append(title,actions);
      }
    }
    if(fmOn()&&sh.matches('.ps-pc')){
      /* Reuse the empty people toolbar. Move the controls, never clone tabs. */
      bar.classList.add('ps-controls');
      for(const item of sh.querySelectorAll(':scope>.ps-tabs,:scope>.ps-rel'))bar.append(item);
    }
    { const qa=sh.querySelector('.pf-topnav .qacts'); if(qa){ const c=qa.cloneNode(true); c.classList.add('detail-acts'); bar.appendChild(c); } } /* PC(FM 탭)는 머리 줄(pf-topnav)을 숨기므로 면담·시장 가치·트레이드·매물·연장 버튼을 뒤로 줄 오른쪽에 둔다 */
    // On wide profiles put existing signing and watch actions beside the
    // player selector. Preserve the negotiation amount and the same handlers.
    if(fmOn()&&sh.matches('.pf-screen')&&!bar.querySelector('.detail-acts')){
      const watch=sh.querySelector('.pf-state>[data-a="fwatch"]');
      const door=sh.querySelector('.pf-state>.negdoor')||sh.querySelector('.pf-toolbar>.negdoor');
      if(door||watch){
        const row=document.createElement('div');
        row.className='qacts detail-acts pf-market-acts';
        if(watch)row.append(watch);
        if(door){
          const desc=door.querySelector('i'),label=door.querySelector('b');
          if(desc){desc.classList.add('pf-ask');row.append(desc);}
          if(label)door.replaceChildren(label);
          door.className='btn primary';
          row.append(door);
        }
        bar.append(row);
      }
    }
    if(!cast&&!sh.classList.contains('menu-sheet')&&bar.childElementCount)sh.prepend(bar); /* owner 12-04: 전체 메뉴는 아래 메뉴 단추가 곧 닫기. 뒤로 줄을 두지 않는다 */
    if(UI.stamp){ document.querySelectorAll('#app .stamp-w').forEach(x=>x.remove()); el.insertAdjacentHTML('beforeend',stampView()); }
    UI._detailPendingScroll=position.y;
    if(UI.ngt&&sh.classList.contains('ngt')&&UI._ngtY!=null){UI._detailPendingScroll=UI._ngtY;UI._ngtY=null;}
  }else if(was){
    const ret=UI._detailReturn;UI._detailReturn=null;UI._detailKey=null;UI._detailStack=null;UI._detailPendingScroll=null;
    if(UI.stamp&&!document.querySelector('.stamp-w'))$('#app').insertAdjacentHTML('beforeend',stampView());
    if(ret&&ret.tab===UI.tab){scrollTo(0,ret.y);if(ret.focus&&ret.focus.isConnected)ret.focus.focus({preventScroll:true});}
  }
}
/* 단장 실무 교육(개인 생활)에서 얻은 판단 참고: 관리 탭은 계약, 육성 탭은 훈련·연수 */
function personalAdviceBox(p,kind){const L=personalAdvice(p,kind);return L.length?`<section class="card note"><h3 class="sec">실무 교육 · 판단 참고</h3>${L.map(x=>`<p class="small">${esc(x)}</p>`).join('')}</section>`:'';}
/* 결과를 숨긴 중계 경기: 그 경기에 나온 선수의 상세 화면은 그 경기 기록을 뺀 시즌 기록으로 그린다(검수 11-07: 1회인데 그 경기 뒤 타석 홈런이 합계에 보임) */
function spoilMaskKeys(o){ return SPOIL_K.filter(k=>!['r','velo','pot'].includes(k)||Object.prototype.hasOwnProperty.call(o,k)); } /* 옛 중계 저장에 없던 필수 능력값을 undefined로 덮지 않는다. */
function spoilMask(){ const g=UI.sheet!=null&&spoilG(), p=g&&G.players[UI.sheet]; if(!p||!g.box)return ()=>{}; { const S=typeof SPOIL_SNAP!=='undefined'&&SPOIL_SNAP, o=S&&S.day===g.day&&S.y===spoilYear(g)&&S.P[p.id]; if(o){ const cur={}, L=spoilMaskKeys(o); for(const k of L){ cur[k]=p[k]; p[k]=o[k]; } return ()=>{ for(const k of L)p[k]=cur[k]; }; } } { const H=G.castHold, o=H&&H.ps&&H.gid===g.gid&&H.ps[p.id]; if(o){ const cur={}, knownPs=Object.prototype.hasOwnProperty.call(o,'psY'), L=spoilMaskKeys(o).filter(k=>spoilLite(k)&&(k!=='psY'||knownPs)); for(const k of L){ cur[k]=p[k]; p[k]=o[k]; } const un=spoilMask0(g,p,true,knownPs); return ()=>{ un(); for(const k of L)p[k]=cur[k]; }; } } /* 새로고침 뒤: 저장한 경기 전 등판·부하·부상 상태(검수 11-09zzc #3) */ return spoilMask0(g,p); }
function spoilPsMask(g,p){const find=t=>['h','a'].map(sd=>g.box[sd]&&(g.box[sd][t]||[]).find(x=>x.id===p.id)).find(Boolean);let gp=!!p.isP,q=find(gp?'pit':'bat');if(!q&&p.tw){gp=!gp;q=find(gp?'pit':'bat');} /* two-way: this game's side (review #38) */
  const Y=p.psY,y=spoilYear(g),r0=Y&&Y[y],cur=r0&&(r0.isP==null&&gp===!!p.isP?r0:psSide(r0,gp));if(!q||!cur)return ()=>{};
  const h={...cur};for(const k of gp?PS_PK:PS_BK)if(typeof h[k]==='number')h[k]=Math.max(0,h[k]-(q[k]||0));h.g=Math.max(0,(h.g||0)-1);
  if(gp){for(const [k,d] of [['w','승'],['l','패'],['sv','세'],['hld','홀']])if(q.d===d&&h[k])h[k]--;if(h.gs&&['h','a'].some(sd=>g.box[sd]?.pit?.[0]?.id===p.id))h.gs--;}
  p.psY={...Y};if(cur!==r0){const n={...r0};if(h.g)n.tw=h;else delete n.tw;p.psY[y]=n;}else if(h.g||h.tw&&h.tw.g)p.psY[y]=h;else delete p.psY[y];return ()=>{p.psY=Y;};}
function spoilMask0(g,p,keepDetail=false,knownPs=false){ /* 경기 직전 사본이 있으면 통째로 그 시점(세이브·선발·상대 타자·좌우·타구 분포·최근 등판까지, 검수 11-08) */ if(/차전/.test(g.kind||''))return knownPs?()=>{}:spoilPsMask(g,p); const q=['h','a'].map(sd=>g.box[sd]&&(g.box[sd][p.isP?'pit':'bat']||[]).find(x=>x.id===p.id)).find(Boolean); if(!q)return ()=>{};
  const details=keepDetail?null:Object.fromEntries(['spl','spr','splP','sprP'].map(k=>[k,p[k]]));if(details)for(const k in details)p[k]=undefined; /* 옛 저장에 경기 전 분포가 없으면 최종 경기 분포를 노출하지 않는다. */
  const y=dobj(g.day).y, i=p.hist.map((h,j)=>[h,j]).filter(([h])=>h.y===y&&h.lvl==='1군'&&!h.y2).map(x=>x[1]).pop(); const H0=p.hist, GL0=p.gl; if(i!=null){ const h=Object.assign({},H0[i]); for(const k in q)if(k!=='id'&&typeof q[k]==='number'&&typeof h[k]==='number')h[k]=Math.max(0,h[k]-q[k]); if(typeof h.g==='number')h.g=Math.max(0,h.g-1); if(!keepDetail)for(const k of ['dz','qb','qp','qg','qh'])delete h[k]; /* 타구 추적 집계는 경기별로 뺄 수 없어 중계 중에는 숨긴다(11-26) */ if(p.isP&&typeof h.w==='number'&&q.d==='승')h.w--; if(p.isP&&typeof h.l==='number'&&q.d==='패')h.l--; if(p.isP){ if(h.sv&&q.d==='세')h.sv--; if(h.hld&&q.d==='홀')h.hld--; if(h.gs&&['h','a'].some(sd=>g.box[sd]&&g.box[sd].pit&&g.box[sd].pit[0]&&g.box[sd].pit[0].id===p.id))h.gs--; } p.hist=H0.slice(); p.hist[i]=h; }
  if(GL0&&GL0.g&&GL0.y===y){ const has=x=>['h','a'].some(sd=>x.box&&x.box[sd]&&(x.box[sd][p.isP?'pit':'bat']||[]).some(z=>z.id===p.id)), pre=(G.games||[]).filter(x=>x!==g&&x.day===g.day&&(x.gid||0)<(g.gid||0)&&has(x)).length; let n=-1; p.gl={y,g:GL0.g.filter(r=>r[0]!==g.day||++n!==pre)}; } /* 같은 날 두 경기: 숨길 경기의 로그 한 줄만 뺀다(검수 11-09zzc #16) */ return ()=>{ p.hist=H0; p.gl=GL0;if(details)for(const k in details)p[k]=details[k]; }; }
/* 창을 다시 그려도 키보드 초점이 남게(외부 검수 11-17: 일괄 수정 창에서 그림이 늦게 와 다시 그리면 '파일 불러오기' 초점이 사라짐). 초점이 창 안 단추·입력칸이었고 다시 그린 뒤 body로 떨어졌을 때만 같은 칸에 돌려준다 */
function sheetFocusKey(el){ try{ const a=document.activeElement; if(!el||!a||a===document.body||!el.contains(a))return null; const d=a.dataset||{}, E=v=>CSS.escape(String(v)); const k=a.id?'#'+E(a.id):d.a?`[data-a="${E(d.a)}"]`+(d.v!=null?`[data-v="${E(d.v)}"]`:''):d.cosm?`[data-cosm="${E(d.cosm)}"]`:a.classList.contains('cosm-nm')&&d.id!=null?`.cosm-nm[data-id="${E(d.id)}"]`:null; if(!k)return null; let s=null; try{ if(typeof a.selectionStart==='number')s=[a.selectionStart,a.selectionEnd]; }catch(e){} return {k,s}; }catch(e){ return null; } }
function sheetFocusBack(el,f){ try{ if(!f||!el||(document.activeElement&&document.activeElement!==document.body))return; const n=el.querySelector(f.k); if(!n)return; n.focus({preventScroll:true}); if(f.s)try{ n.setSelectionRange(f.s[0],f.s[1]); }catch(e){} }catch(e){} }
/* 다른 구단 지명이 진행되는 동안(dliveTick) 열려 있는 선수 창은 다시 그리지 않고 그대로 둔다(카페 11-19: 같은 창이 껐다 켜졌다 함). 창 안 선수가 방금 지명됐으면 '○○ 구단 지명' 한 줄만 더한다 */
function sheetPickMark(){ const el=$('#sheet'), p=G&&G.players[UI.sheet]; const box=el&&el.querySelector('.sheet'); if(!box||!p||p.team==null||!p.draft||box.querySelector('.dl-picked'))return; const d=G.draft; if(!d||d.done)return; const x=d.picks.find(k=>k.pid===p.id); if(!x)return;
  const h=`<p class="note ${p.team===G.user?'good':'warn'} dl-picked" role="status">${p.team===G.user?'우리 구단':esc(tshort(p.team))} 지명 · ${dpkTxt(x)}${p.team===G.user&&typeof dlMyChip==='function'?' '+dlMyChip(p.id):''}</p>`; const hd=box.querySelector('.sheet-head'); if(hd)hd.insertAdjacentHTML('afterend',h); else box.insertAdjacentHTML('afterbegin',h); }
function renderSheet(){ if(typeof textEntryHold==='function'&&textEntryHold('renderSheet',renderSheet,true))return; return mvRun(renderSheetMv); } /* money view scope (17_scouting mvRun) */
function renderSheetMv(){ const el=$('#sheet');rememberReading(el); { const hold=UI._dlHold; UI._dlHold=0; if(hold&&UI.sheet!=null&&!UI.menu&&el&&el.querySelector('.sheet')){ sheetPickMark(); return; } } const _fk=sheetFocusKey(el); const had=el&&!!el.querySelector('.sheet');const old=el?.querySelector('.sheet,.cast'),position=UI._detailStack?.at(-1);if(old&&position&&position.key===old.dataset.detailKey)position.y=sheetScrollY(); viewMemoHold(()=>{ const un=spoilMask(); try{ renderSheet0(); } finally{ un(); } }); /* masks change player fields: no screen read memo inside the sheet */ detailPageSync(el); try{ el?.querySelectorAll('.ptabs').forEach(wsRowHint); fmTitleSync(); }catch(e){} UI._rN=(UI._rN||0)+1; try{ document.documentElement.classList.toggle('modal-open',!!(el&&el.querySelector('.scrim,.sheet'))); }catch(e){} /* 창이 열리면 뒤 화면 스크롤 잠금(아이폰에서 고정 창 터치 위치가 어긋나는 것 방지) */ try{ autoLink(el); }catch(e){} if(had){ const sh=el.querySelector('.sheet'); if(sh)sh.classList.add('noanim'); } markHints(el); try{ pfFit(); }catch(e){} try{ topTitleSync(); }catch(e){} try{ metaSync(); }catch(e){} try{ const ng=el&&el.querySelector('.sheet.ngt'); if(ng){ const k=[...ng.children].filter(c=>getComputedStyle(c).display!=='none'); ng.style.setProperty('--ng-pre',Math.max(1,k.findIndex(c=>c.classList.contains('ng-rows')))); } }catch(e){} /* 협상실 PC: 조건 줄 칸이 남은 높이를 채우게(UI 3단계 3-4) */ if(had||UI._rendering||el&&el.querySelector('.sheet,.cast,.scrim'))try{ fitWorkspaceTables(); }catch(e){} /* 창이 없었고 지금도 없으면(화면을 닫기만 하는 closeSheets) 본 화면 배치는 그대로다: 표 나누기·칸 맞추기를 다시 하지 않는다(성능 11-18) */ if(UI._detailPendingScroll!=null){sheetScrollTo(UI._detailPendingScroll);UI._detailPendingScroll=null;}restoreReading(el);panelFlowSchedule();if(UI.meet)meetWire(); try{ champSceneShow(); }catch(e){} sheetFocusBack(el,_fk); }
/* season tiles of the profile board (one side: pitcher or batter line); cafe 12-18: also drawn for a two-way player's other side (39d twAbilSubject) */
function pfSeasonTiles(p,h,totalWar,tw){ return h?(p.isP?[['ERA',h.outs?pRate(h).era.toFixed(2):'-',1],['FIP',fipOf(h)?.toFixed(2)??'-',1] /* 카페 11-11: 요약 탭까지 가지 않고 FIP를 본다 */,['WAR',totalWar.toFixed(1),1],['이닝',ipStr(h.outs)],['탈삼진',h.so],[h.sv?'세이브':h.hld?'홀드':'승',h.sv||h.hld||h.w]]
    :[['OPS',h.pa?fmt3(bRate(h).ops):'-',1],['wRC+',h.pa?(wrcPlus(h,h.y)??'-'):'-',1],['WAR',totalWar.toFixed(1),1],['타율',fmt3(bRate(h).avg)],['홈런',h.hr]]):tw?[['WAR',totalWar.toFixed(1),1]]:null; }
function renderSheet0(){
  const el=$('#sheet');
  if(!G){ el.innerHTML=''; return; }
  if(UI.matchPreview){el.innerHTML=matchEntrySheet();return;}
  if(UI.fmKeys){el.innerHTML=fmKeysSheet();return;}
  if(!UI.menu&&!UI.title&&G.stAcc&&stAccBlock()){el.innerHTML=stAccSheet();return;} /* 정원이 찬 상태에서 수락한 스태프 후보: 누구 대신 데려올지 */
  if(UI.meet&&!UI.menu&&!meetOver()&&!UI.ngt){el.innerHTML='';return;} /* 면담 중 연 연장 협상 창은 면담 위에 그리고, 닫으면 면담으로 돌아온다(피드백 11-17 연장) */
  if(UI.mgrCandidate&&!UI.menu){ el.innerHTML=mgrCandidatePage(); return; }
  if(UI.ngt&&!UI.menu){ const sc=el.querySelector('.ng-rows'); const top=sc?sc.scrollTop:0; el.innerHTML=ngtSheet(); const s2=el.querySelector('.sheet.ngt'); if(s2&&UI._ngtY!=null)s2.scrollTop=UI._ngtY; const r2=el.querySelector('.ng-rows'); if(r2)r2.scrollTop=top; const lg=el.querySelector('.ng-msgs'); if(lg)lg.scrollTop=lg.scrollHeight; return; } /* 조건 줄 스크롤은 그대로, 대화 기록은 맨 아래(계약 1단계) */
  if(UI.negWin&&!UI.menu&&G.players[UI.negWin.id]){ const sc=el.querySelector('.sheet.negw'); const y=sc?sc.scrollTop:0; el.innerHTML=negWinSheet(); const s2=el.querySelector('.sheet.negw'); if(s2&&sc)s2.scrollTop=y; return; }

  if(UI.sheet==null&&UI.game==null&&!UI.posSheet&&cwSheetOn()){ el.innerHTML=cwSheet(); const lg=el.querySelector('#mt-log'); if(lg)lg.scrollTop=lg.scrollHeight; return; } /* 동석 관람 */
  if(UI.cast&&UI.sheet==null&&!UI.menu){ const ex=el.querySelector('.cast'); if(!ex||ex.dataset.g!==String(UI.cast.g)){ el.innerHTML=castSheet(); castMount(); } return; }
  if(UI.cer&&UI.sheet==null&&!UI.menu){ el.innerHTML=cerSheet(); return; }
  if(UI.ivSh&&UI.sheet==null&&!UI.menu){ el.innerHTML=ivSheet(); return; }
  if(UI.pcmpSh&&UI.sheet==null&&!UI.menu){ el.innerHTML=`<div class="scrim" data-a="closeSheet"><div class="sheet gut pc2-sheet" data-stop="1" role="dialog" aria-label="선수 비교"><div class="sheet-head"><h2 class="sec">선수 비교</h2><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>${pcmpView()}</div></div>`; return; }
  if(UI.cmpSh&&UI.sheet==null&&!UI.menu){ el.innerHTML=`<div class="scrim" data-a="closeSheet"><div class="sheet gut" data-stop="1" role="dialog" aria-label="전력 비교"><div class="sheet-head"><h2 class="sec">전력 비교</h2><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>${cmpView()}</div></div>`; return; }
  if(UI.menu){ el.innerHTML=menuSheet(); return; }
  if(UI.teamSh!=null&&UI.sheet==null){ el.innerHTML=teamSheet(UI.teamSh); return; }
  if(UI.noEdit){ el.innerHTML=noEditSheet(); return; } /* 등번호 한 번에 바꾸기 */
  if(UI.cosm){ el.innerHTML=cosmSheet(); return; }
  if(UI.edr){ edrRenderSheet(el); return; } /* 에디터(72b_editor.js) */ /* 이름·얼굴 일괄 수정(72_cosmetic.js) */
  if(UI.myRos&&UI.sheet==null){ G.tutFlags=G.tutFlags||{}; G.tutFlags.roster=true; el.innerHTML=myRosterSheet(); return; }
  if(UI.person&&UI.sheet==null){ el.innerHTML=personSheet(UI.person); return; }
  if(UI.game!=null){ el.innerHTML=gameSheet(UI.game); return; }
  if(UI.ovBox&&UI.sheet==null){ el.innerHTML=ovzqBoxSheet(); if(UI.ovBox)return; } /* 12-19 overseas box score (16p) */
  if(UI.posSheet){ el.innerHTML=UI.posSheet.startsWith('dc:')?dcSheet(UI.posSheet.slice(3)):UI.posSheet.includes(':')?teamPosSheet(UI.posSheet):posSheet(UI.posSheet); return; } /* 12-19 뎁스 차트 candidate list (76b_depth_chart) */
  if(UI.wkres&&UI.sheet==null&&!UI.menu){ el.innerHTML=UI.title?'':wkResSheet(); return; } /* 저장된 결과 요약은 이어하기 뒤에 연다. 시작 화면의 버튼을 가리지 않는다. */
  if(UI.ladP&&UI.sheet==null&&typeof ladPlayerSheet==='function'){ el.innerHTML=ladPlayerSheet(); return; }
  if(UI.ladPos&&UI.sheet==null&&typeof ladPosSheet==='function'){ el.innerHTML=ladPosSheet(); return; } /* 12-19 ladder depth chart box: the career candidate list sheet */ /* 12-19 ladder deck player: the career player sheet on the deck snapshot (uladder/10_lad_player.js) */
  if(UI.sheet==null){ el.innerHTML=''; return; }
  if(UI.sheet!=null&&!G.players[UI.sheet]&&G.arch&&G.arch[UI.sheet]){ el.innerHTML=archSheet(G.arch[UI.sheet]); return; } /* 리그를 떠난 선수: 보관된 1군 기록 */
  const p=G.players[UI.sheet]; if(!p){UI.sheet=null; el.innerHTML=''; return;}
  const rp=leagueCurrentReport(p); const h=curLine(p); const per=period();
  const isFA=G.fa&&G.fa.open&&!G.fa.closed&&G.fa.pool.includes(p.id)&&p.team==null;
  const isFM=p.foreign&&p.team==null&&(G.fmarket||[]).includes(p.id);
  const d=G.draft; const canPick=p.prospect&&d&&!d.done&&!G.unemp&&d.picks[d.cur].tid===G.user;
  let actions='';
  if(canPick)actions=`<button class="btn primary block" data-a="pick" data-v="${p.id}">${dpkTxt(d.picks[d.cur])}로 지명 · 계약금 약 ${money(bonusOf(d.picks[d.cur].rd,d.picks[d.cur].no,p))}</button>`;
  if(p.fdPool&&G.fd&&!G.fd.done){ const fk=G.fd.picks[G.fd.cur]; actions=`<div class="row" style="gap:6px">${G.fd.open===false?`<button class="btn primary" style="flex:1" data-a="fdOpen">드래프트 시작하기 · 시작해야 지명할 수 있습니다</button>`:fk&&fk.tid===G.user&&fdManDone()?`<button class="btn" style="flex:1" disabled>${G.fd.man}라운드 직접 지명을 마쳤습니다 · 상황판에서 선택</button>`:fk&&fk.tid===G.user?`<button class="btn primary" style="flex:1" data-a="fdPick" data-v="${p.id}">${fk.rd}라운드 ${fk.no}번째로 지명</button>`:fk?`<button class="btn" style="flex:1" disabled>지금은 ${esc(tshort(fk.tid))} 차례입니다</button>`:''}<button class="btn" data-a="star" data-v="${p.id}" aria-pressed="${(G.shortlist||[]).includes(p.id)}" title="${(G.shortlist||[]).includes(p.id)?'누르면 관심을 해제합니다':'관심 선수로 표시'}">${(G.shortlist||[]).includes(p.id)?'★ 관심':'☆ 관심'}</button></div>`; }
  if(isFA)actions=''; /* 협상은 위쪽 '협상 창 열기'에서 */
  if(isFM){ const err=foreignOpen()?foreignCheck(G.user,p):'지금은 외국인 선수를 영입할 수 없습니다.'; const mid=per==='season'; const repl=mid&&fReplLeft(G.user,p.foreign)<=0;
    actions=''; }
  if(p.team!=null&&(p.team!==G.user||G.unemp)&&!p.foreign&&!(p.joinY>G.year)){ actions=G.unemp?'':tradeOpen()?`<button class="btn block" data-a="toTrade" data-v="${p.id}">트레이드 협상</button>`:'<p class="small muted">트레이드 기간이 아닙니다.</p>'; }
  if(isFree(p)&&!p.wv){ const why=G.unemp?'구단을 맡고 있지 않습니다.':freeWhy(p,G.user);
    actions=`<button class="btn primary block" data-a="signFree" data-v="${p.id}" ${why?'disabled':''}>무적 선수 계약 · 1년 연 ${money(freeAsk(p,G.user))}</button>${why?`<p class="small muted">${why}</p>`:''}`; } /* 선수 카드에서도 바로 계약(전에는 FA 화면 목록에서만 가능) */
  if(isFM)actions+=`<div class="row"><button class="btn" data-a="fwatch" data-v="${p.id}">${fwatchIntent(p.id)?'관찰 명단에서 빼기':'대체 후보 관찰 명단에 올리기'}</button>${fwatchOn(p.id)?`<span class="small muted">스카우트 현장 관찰 ${fwatchK(p.id)}% · 스카우트 단독 오차 약 ±${dvSd(rp.cur,rp.sd)} · 기록을 합친 최종 범위 ${(f=>f.mid!=null?`${f.lo}~${f.hi}`:'-')(fScout(p,rp))}(판단에는 이 범위)</span>`:''}</div>${UI.fwMsg?`<p class="small muted">${esc(UI.fwMsg)}</p>`:''}`;
  if(p.team===G.user&&!G.unemp&&!(p.joinY>G.year)){
    const parts=[];
    parts.push(entryForm(p));
    if(p.team===G.user&&!p.foreign&&(p.svc||0)>=postSvc()&&G.rolled===G.year&&!ovsBeen(p)&&!(G.posting||[]).some(x=>x.pid===p.id&&x.y===G.year&&!x.void))parts.push(`<section class="card"><div class="eyebrow">해외 진출 · 포스팅</div><p class="small">서비스 ${p.svc}년 · 빅리그 의지 ${mlbOf(p)}. 신청하면 결과 발표일에 미국·일본 프로야구 구단 제안이 오고, 계약하면 포스팅 비용을 받고 선수는 떠납니다.</p><p class="small"><b>${esc(postEstTxt(postEst(p)))}</b>${hiI('미국 스카우트가 보는 능력과 나이로 낸 범위입니다. 다른 구단도 같은 예상을 보고 포스팅을 정합니다. 실제 결과는 범위를 벗어날 수 있습니다.')}</p>${(()=>{ const w=pgoWhy(p,G.user), x=pgoOdds(p); return `<p class="small">선수 수락 가능성: <b>${pgoLv(x)}</b>${hiI('해외 진출 의지, 나이, 남은 계약 기간, 사기로 정해집니다. 다년 계약이 많이 남은 선수일수록 국내에 남고 싶어 합니다. 이미 포스팅을 요청한 선수는 바로 받아들입니다. 선수마다 겨울에 한 번만 제안할 수 있습니다.')}${w?` · ${esc(w)}`:''}</p><button class="btn small" data-a="pgoAsk" data-v="${p.id}"${w?' disabled':''}>포스팅 제안</button>`; })()}</section>`); /* 단장이 먼저 보내기(카페 문의 11-07); 12-19: the player answers the offer (61q) */
    parts.push(pfContractFrame(p).replace('<section class="card pf-ct-kv pfc">','<section class="card pf-ct-kv pfc" id="s-ext">')); /* owner 11-30: anchor on the card itself so the PC grid has no empty full-width row */ /* 11-27: 계약 frame + 계약 업무 menu (39e_profile_tabs) */ /* 카페 11-25: '요약' 탭이 빠지며 연봉·계약 표가 사라졌다. 연장 협상 단추(jump ext)가 이 표와 다년계약 칸으로 온다 */
    if(canExtend(p))parts.push(`<section class="card"><div class="eyebrow">비FA 다년계약 · ${ctText(p)}</div>${p.extCounter&&p.extCounter.until>=G.day?`<p class="small">역제안이 와 있습니다(${dsh(p.extCounter.until)}까지): ${esc(p.extCounter.terms?termsTxt(p.extCounter.terms,true):`${p.extCounter.years}년 연 ${money(p.extCounter.annual)}`)}</p>`:extNextDay(p)?`<p class="small bad">지난 제안(${dsh((p.extLast||{}).d??G.day)})은 거절됐습니다. 다음 제안은 ${dsh(extNextDay(p))}부터 할 수 있습니다.</p>`:''}${ngtDoor('ext',p)}${typeof extDlgBtn==='function'?`<div class="btns">${extDlgBtn(p,'btn')}</div>`:''}<p class="small muted">시즌 중 합의는 다음 시즌부터, 시즌이 끝난 뒤~개막 전 합의는 다가오는 시즌부터 적용됩니다. 한 선수와는 일주일에 한 번 협상할 수 있습니다.</p></section>`);
    else if(UI.ext&&UI.ext.id===p.id&&UI.ext.msg)parts.push(`<div class="note ${UI.ext.ok?'good':''}">${esc(UI.ext.msg)}</div>`);
    parts.push(stfOfferBox(p)); /* 은퇴 후 스태프 제안(39h) */ parts.push(`<div class="row" style="margin-top:14px;justify-content:flex-end;flex-wrap:wrap">${UI.confirmRel===p.id?`${(W=>W?`<p class="small bad rel-warn" role="alert" style="flex-basis:100%;text-align:right;margin:0 0 6px"><b>${esc(W.join(' '))}</b> 그래도 방출할까요?</p>`:'')(relWarn(p))}<button class="btn danger" data-a="release" data-v="${p.id}">${relWarn(p)?'그래도 방출':'정말 방출'}${relCost(p).tot?` (정산 ${money(relCost(p).tot)})`:''}</button><button class="btn" data-a="relCancel">취소</button>${(x=>x?`<p class="small warn rel-cap" style="flex-basis:100%;text-align:right">방출해도 ${x.y}시즌 연봉 ${money(x.a)}은(는) ${x.y}시즌 경쟁균형세 상한 합계(상위 40명)에 그대로 남습니다. 웨이버로 다른 구단이 데려가면 빠집니다. 트레이드 상한 여유는 늘지 않습니다.</p>`:'')(capDeadAmt(p,G.user))}`:`${!retSugWhy(p)?(UI.confirmRetSug===p.id?`<button class="btn danger" data-a="retSug" data-v="${p.id}">은퇴 권유하기 (받아들일 가능성 약 ${Math.round(retSugP(p)*100)}%)</button><button class="btn" data-a="retSugCancel">취소</button>`:`<button class="btn" data-a="retSugAsk" data-v="${p.id}" title="은퇴를 권합니다. 받아들이면 ${retSugNow()?'바로':'이번 시즌을 마치고'} 은퇴하고 남은 계약은 끝납니다. 거절하면 기분이 상합니다(한 해 한 번).">은퇴 권유</button>`):''}${!stfOfWhy(p)&&UI.confirmRetSug!==p.id&&UI.stfOf!==p.id?`<button class="btn" data-a="stfAsk" data-v="${p.id}" title="은퇴하고 코치·스카우트·프런트로 구단에 남자고 제안합니다. 자리와 연봉, 받아들일 가능성을 먼저 보여 줍니다.">은퇴 후 스태프 제안</button>`:''}<button class="btn danger" data-a="relAsk" data-v="${p.id}">방출</button>`}</div>`);
    actions=parts.join('');
  }
  const status=p.injOut>0?`<span class="pill bad">${esc(injNow(p))} · 복귀까지 약 ${p.injOut>=300?Math.round(p.injOut/30)+'개월':p.injOut+'일'} (${injRetTxt(p)})</span>`:'';
  const sq3=sq3Pill(p,true); /* 11-25 3군(잔류군) 태그: 같은 규칙으로 모든 구단 */
  const injFx=injFxText(p); const injBox=injFx.length?`<div class="injfx"><b>${p.injOut>0?'부상 · 재활 중':'부상 후유증'}</b>${injFx.map(x=>`<div class="small">${x.y}년 ${esc(x.n)}: ${esc(x.t)}</div>`).join('')}<div class="small muted">회복 중인 능력은 1군·2군 실전을 뛰면서 되찾습니다. 1년 이상 걸린 부상과 수술은 일부가 돌아오지 않을 수 있습니다.</div></div>`:'';
  const tw=twOtherSeason(p,h?.y??statY());
  const totalWar=h?(tw?playerSeasonWar(p,h.y,h.lvl):wOf(h,p)):tw?.w;
  const tiles=pfSeasonTiles(p,h,totalWar,tw);
  const statAction=label=>{ const k=({OPS:'ops',WAR:'war','wRC+':'wrc',타율:'avg',홈런:'hr',타점:'rbi',ERA:'era',이닝:'ip',탈삼진:'so',세이브:'sv',홀드:'hld',승:'w'})[label]; return k?` data-a="recGo" data-v="${p.isP?'pit':'bat'}:${k}" role="button" tabindex="0" title="리그 순위 보기"`:''; };
  const where=p.prospect?`드래프트 대상 · ${p.region}${typeof terrOrigin==='function'&&!p.foreign&&terrOrigin(p).hs&&terrOrigin(p).a!==areaOf(p)?` · 연고 ${terrOrigin(p).a}(${schNm(p.hs4School)})`:''}`:p.fdPool?`창단 드래프트 후보${p.fdFrom!=null?` · 전 ${tshort(p.fdFrom)}`:''}`:p.foreign&&p.team==null?`외국인 영입 후보 · ${p.nat}`:p.joinY>G.year?`${tname(p.team)} 입단 예정`:tname(p.team??p.faFrom);
  const pt=p.team!=null?team(p.team):null; const pst=pt?`--pt:${tpal(pt)[2]};--pt2:${tpal(pt)[3]}`:'';
  const ownP=p.team===G.user&&!G.unemp&&!(p.joinY>G.year); /* cafe 12-13: an out-of-work GM (HS director included) has no pro-club authority */ const st=careerStory(p);
  const hasM=ownP;
  const tabs=[['abil','능력'],...(hasM?[['sit','상황판'],['dev','육성']]:[]),...(!p.fdPool?[['report','보고서']]:[]),['rec','기록'],...(!p.prospect&&!p.fdPool?[['inj','부상']]:[]),...(!p.prospect&&!p.fdPool&&bxYears(p).length?[['bip','타구 분석']]:[]),...(!p.prospect&&!p.fdPool&&!isFM?[['analysis','분석']]:[]),...(st||!p.prospect&&!p.fdPool?[['story','역사']]:[]),...(!p.fdPool?[['bio','일대기']]:[]),...(hasM?[['mgmt','계약']]:[])] /* owner 11-30: 성격·관계 moved to 상황판 (FM overview), this tab is the contract only */; /* owner 11-27: 상황판 tab = squad status board (39f_squad_status) */ /* owner 11-27: 보고서·역사(경력)·일대기 tabs, 계약 frame first in 계약·관계 */ /* 능력(정보) 다음에 육성(보직·훈련·전환·연수) */
  let T=UI.ptab||'abil'; if(!tabs.some(t=>t[0]===T))T='abil'; UI.ptab=T;
  const fullProfile=!p.fdPool; /* owner 12-05: amateur prospects use the pro card frame too (39h_amateur_card) */ /* 외국인 후보도 우리 선수와 같은 상황판(모르는 능력은 범위) */
  const tabBar=`<div class="seg ptabs">${tabs.map(([k,l])=>`<button data-a="ptab" data-v="${k}" class="${T===k?'on':''}">${l}</button>`).join('')}</div>`;
  el.innerHTML=`<div class="scrim" data-a="closeSheet"><div class="sheet gut psh pf-screen${T==='abil'?' psh2':''}" style="${pst}" role="dialog" aria-modal="true" aria-label="${esc(p.name)} 선수 정보" data-stop="1" data-self-pid="${p.id}" data-self-name="${esc(p.name)}">
   ${fullProfile?'<div class="pf-topnav">':''}
   ${fullProfile?playerFullscreenHeader(p,rp,where,isFA):`   <div class="sheet-head"><div class="row" style="flex-wrap:nowrap;align-items:flex-start">${avImg(p,true)}<div><div class="eyebrow">${where}${isFA?' · FA':''}${p.foreign&&p.team!=null?` · ${p.foreign==='아시아'?'아시아쿼터':'외국인'} · ${p.nat}`:''}</div>
    <h2 class="sec" style="font-size:var(--ui-display)">${p.team!=null?`<span class="pno" title="등번호 · 선호 ${noPref(p)}번">${jno(p)}</span>`:''}${esc(p.name)}${condChip(p)}<button class="pe-b" data-a="pEditOpen" data-v="${p.id}" title="이름·얼굴·등번호 바꾸기">고치기</button>${edrBtn(p)}${glassPill(p)}</h2>${UI.pEdit===p.id?pEditBox(p):''}${p.aw&&p.aw.length?`<div class="row" style="gap:4px;margin:2px 0">${p.aw.slice(-6).map(a=>`<span class="awp">${awArt(a,18)}${esc(a)}</span>`).join('')}</div>`:''}
    <p class="pinfo keep"><b class="pinfo-pos">${posLabel(p)}</b>${!p.isP&&typeof subsOf==='function'&&subsOf(p).length?`<span class="pinfo-sub">(${subsOf(p).map(k=>POSK[k]||k).join('·')} 가능)</span>`:''} · <b>${pAgeHtml(p)}</b>${pBdHtml(p)} · ${handFull(p)} · <span class="pinfo-body" title="키·몸무게">${bodyTxt(p)}</span>${p.team!=null?` · <span class="pinfo-pref" title="시즌 초 이 번호가 비어 있으면 바꿔 답니다">선호 등번호 ${noPref(p)}번</span>`:''}${p.foreign?'':` · ${p.college?'대졸':'고졸'} · ${esc(milText(p))}`}${p.rsMlb!=null&&!p.foreign?' · 메이저 선호도 '+esc(rsMlbText(p)):''}${p.rsDraft?' · '+esc(rsDraftText(p)):p.draft?` · ${p.draft.y} ${p.draft.tid!=null&&team(p.draft.tid)?esc(tshort(p.draft.tid))+' ':''}${dpkTxt(p.draft)} 지명`:''}${p.dev?' · 육성선수 출신':''}${famText(p)?` · ${famTag(p)}`:''}${famKidsTag('pl:'+p.id)?` · ${famKidsTag('pl:'+p.id)}`:''}${pcBadge(p)}</p></div></div><button class="tc-i pcmp-b${pcmpIds().includes(p.id)?' on':''}" data-a="pcmpTg" data-v="${p.id}" title="같은 시즌·같은 군 기준으로 2~3명을 나란히 비교">${pcmpIds().includes(p.id)?'비교에서 빼기':`비교에 담기${pcmpIds().length?` (${pcmpIds().length}/3)`:''}`}</button>${pcmpIds().length>=2?'<button class="tc-i go" data-a="pcmpOpen">비교 보기</button>':''}<button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
   ${keyBar(p,rp,isFA,isFM)}${posValLine(p,rp)}${playerReadout(p,rp)}
   <div class="row">${p.fdPool||fdHideNow(p)?'':`<span class="pill acc">${esc(rp.arch)}</span>`}${rp.role&&!p.fdPool&&!fdHideNow(p)?`<span class="pill">${p.foreign?'올해 예상':'장래'} ${esc(potRoleTxt(p,rp))}</span>`:''}${franTag(p)}${status}${sq3}</div>
   ${quickActs(p)}
   ${G.unemp?'':isFA?negDoor('fa',p):isFM?negDoor('fm',p):p.team===G.user&&p.foreign&&G.contract&&!G.contract.done&&G.contract.foreignEnd.includes(p.id)&&!G.contract.foreignDrop.includes(p.id)?negDoor('fre',p):p.team===G.user&&!G.unemp&&p.draft&&p.joinY>G.year?negDoor('roo',p):''}
`}
   ${tabBar}${ownP&&T==='abil'?playerStateStrip(p):''}
   ${fullProfile?'</div>':''}
   ${p.team!=null&&recentTr(p)?`<p class="note warn" data-inline-help>${esc(tradeHoldLabel(p))}</p>`:''}
   ${T==='abil'&&typeof edrHiddenCard==='function'?edrHiddenCard(p):''}
   ${T==='abil'?`${twBar(p)}${twSecOn(p)&&!(fullProfile&&!p.prospect)?twAbilCard(p):fullProfile?(p.prospect?amOverview(p,rp):twSecOn(p)?(S=>playerProfileOverview(S.p,S.rp,S.h,S.tiles,injBox))(twAbilSubject(p)):playerProfileOverview(p,rp,h,tiles,injBox)):`
   ${traitPlayerBox(p)}${injBox}${pitcherRepertoireCard(p,rp)}${mgrOpinion(p)}${detailCard(p)}${p.isP?'':trackCard(scoutSaved(rp)?reportPlayerView(p,rp):p)}${reportCard(p)}
   ${tiles?`<section class="card pf-candidate-season"><h3>${h.y} ${h.lvl==='퓨처스'?'2군':'1군'} 공개 성적</h3><div class="pf-season-grid">${tiles.map(t=>`<div${statAction(t[0])}><span>${t[0]}</span><b>${t[1]}</b></div>`).join('')}</div></section>`:''}
   ${!p.isP?posCard(p,true,rp):''}
   ${hasM?'':growthCard(p)}
   ${p.fdPool?ctKvHtml(p):''}
   `}${!hasM&&!isFM&&!(p.team!=null&&p.team!==G.user)?actions:''}`:''}
   ${T==='dev'?devTab(p)+personalAdviceBox(p,'training'):''}
   ${T==='analysis'?savantReport.tab(p):''}
   ${T==='bip'?bipTab(p):''}
   ${T==='rec'&&p.prospect?amRecTab(p):''}${T==='rec'&&!p.prospect?`
   <div class="pf-rec-season" data-wsw="3" data-wsl="시즌·통산">${seasonStatsBlock(p,{t:'시즌별 기록',tip:'F가 붙은 줄은 2군 기록입니다.'})}${twRecCard(p)}${typeof cvRecCard==='function'?cvRecCard(p):''}</div>
   ${hideOvr(p)?pctCard(p):recordComparisons(p)}${hideOvr(p)?'':sprayCard(p)}${rollCard(p)}${playStyleStats(p)}${gameLogCard(p)}${plPopCard(p)}
   ${p.injHist.length?`<p class="small"><b>부상 이력</b> ${p.injHist.map(i=>`${i.y}년 ${i.k?esc(injName(i.k))+' ':''}${i.days}일`).join(' · ')}</p>`:''}
   `:''}
   ${T==='inj'?injuryTab(p):''}
   ${T==='story'?`
   ${p.prospect||p.fdPool?'':pfHistTab(p)+careerHub(p)+stfAptBox(p)}${personTimelineBox('pl:'+p.id)}${p.prospect||p.fdPool?'':relLikesBox('pl:'+p.id)+bondBox(p)}${st}
   `:''}
   ${T==='mgmt'?`
   <div class="pf-mgmt">${actions}</div>${personalAdviceBox(p,'contract')}
   `:''}
   ${T==='report'?(p.prospect?amReportTab(p):pfReportTab(p)):''}
   ${T==='bio'?pfBioTab(p)+(p.prospect||p.fdPool?(()=>{ try{ return rmLikeRows('pl:'+p.id).length?relLikesBox('pl:'+p.id):''; }catch(e){ return ''; } })():''):''}
   ${T==='sit'?sitTab(p,()=>p.team===G.user&&!(p.joinY>G.year)?'<div id="s-bond" class="panel-flow-group">'+bondCard(p)+'</div>':''):''}
  </div></div>`;
}
function posSheet(pos){
  const d=depth(G.user);
  if(pos==='P'){
    const li=(p,role)=>`<button class="item" data-a="player" data-v="${p.id}"><span class="nm">${role} · ${esc(p.name)} <span class="small muted">${p.age}세</span></span><span class="sub">${esc(leagueCurrentReport(p).arch)} · ${statLine(curLine(p),p)}</span><span class="rt num">${money(p.sal)}</span></button>`;
    return `<div class="scrim" data-a="closeSheet"><div class="sheet gut" data-stop="1"><div class="sheet-head"><h2 class="sec">투수진</h2><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
      <section class="card"><div class="eyebrow">선발 로테이션</div><div class="list">${d.sp.map((p,i)=>li(p,(i+1)+'선발')).join('')}</div></section>
      <section class="card"><div class="eyebrow">불펜</div><div class="list">${d.pen.map((p,i)=>li(p,i===0?'마무리':i<4?'필승조':'추격조')).join('')}</div></section></div></div>`;
  }
  const cur=d.ln[pos]; const role=p=>d.start.includes(p)?'주전':d.bench.includes(p)?'1군 백업':d.futB.includes(p)?'2군':'부상';
  const ok=p=>pos==='DH'?true:p.pos===pos||subsOf(p).includes(pos);
  const all=playersOf(G.user).filter(p=>!p.isP);
  const cands=all.filter(ok).sort((a,b)=>(b===cur)-(a===cur)||posScore(b,pos)-posScore(a,pos)).slice(0,pos==='DH'?8:99);
  const others=pos==='DH'?[]:all.filter(p=>!ok(p));
  const card=p=>{ const rp=leagueCurrentReport(p); const fitv=pos==='DH'?null:clamp(r5(defAt(p,pos)+hn('pf'+pos,p.id)*2),20,80);
    return pcard(p,{rp,on:cur&&cur.id===p.id,mark:role(p),sub:`${pos==='DH'?posLabel(p):p.pos===pos?'주 포지션':'서브 포지션'} · ${p.age}세 · ${handFull(p)}`,
      tags:pos==='DH'?'':`<span class="pill">이 자리 수비 ${dvG(fitv)}</span>`,stat:`${bLine(p)}`,foot:`<span>${esc(useText(p))}</span><button class="tc-i" data-a="player" data-v="${p.id}">프로필</button>`}); };
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut" data-stop="1">
    <div class="sheet-head"><div><div class="eyebrow">포지션 · 감독 결정</div><h2 class="sec">${POSK[pos]}</h2><p class="small muted">${pos==='DH'?'타격이 좋은 순으로 보여 줍니다.':`이 자리를 맡을 수 있는 선수 ${cands.length}명 (주 포지션·서브 포지션)`}</p></div><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
    <div class="tgrid">${cands.map(card).join('')||'<p class="small muted">이 포지션을 맡을 선수가 없습니다. 영입이 필요합니다.</p>'}</div>
    ${cands.length<=1&&pos!=='DH'?'<div class="note bad">이 포지션은 백업이 없습니다. 주전이 다치면 다른 포지션 선수가 무리해서 맡게 됩니다.</div>':''}
    ${others.length?`<details><summary class="small muted" style="cursor:pointer">이 자리를 맡기 어려운 선수 ${others.length}명 보기</summary><div class="list">${others.map(p=>`<button class="item" data-a="player" data-v="${p.id}"><span class="nm">${esc(p.name)} <span class="small muted">${POSS[p.pos]} · ${p.age}세</span></span><span class="sub">${bLine(p)}</span></button>`).join('')}</div></details>`:''}
  </div></div>`;
}
function teamPosSheet(v){
  const [tid,pos]=v.split(':'); const t=+tid; const d=depth(t);
  const arr=pos==='P'?d.sp.concat(d.pen):playersOf(t).filter(p=>!p.isP&&(p.pos===pos||subsOf(p).includes(pos)||d.ln[pos]===p)).sort((a,b)=>posScore(b,pos)-posScore(a,pos));
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut" data-stop="1"><div class="sheet-head"><div><div class="eyebrow">${tname(t)}</div><h2 class="sec">${pos==='P'?'투수진':POSK[pos]}</h2></div><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
    <section class="card"><div class="list">${arr.map(p=>playerRow(p)).join('')}</div></section></div></div>`;
}
function extForm(p){
  /* 슬라이더 범위는 에이전트 요구 수준을 기준으로 잡는다(요구액까지 올릴 수 있게) */
  const dem=y=>extDemandAll(p,y); const e=UI.ext&&UI.ext.id===p.id?UI.ext:{id:p.id,years:4,annual:round5(Math.max(p.sal,dem(4)*.92)),msg:''};
  UI.ext=e; const d=dem(e.years);
  const min=Math.max(Math.max(MIN_SAL,minSalOf(ctSeason())),round5(Math.max(Math.max(MIN_SAL,minSalOf(ctSeason())),Math.min(p.sal,d*.5)))), max=round5(Math.max(d*1.6,p.sal*1.5,min+100));
  const agk=hasAgent(p)?agRel(agentOf(p)):50; const est=round5(d*(1+(agk>=60?0:agk>=40?.03:.06)+hn('xe'+G.year,p.id)*.02));
  const ag=hasAgent(p)?agentOf(p):null;
  return `<section class="card"><div class="eyebrow">비FA 다년계약 제안 · ${ctText(p)}</div>
    ${ag?`<div class="tgm" style="margin:6px 0">${agAv(ag)}<div><b>${esc(ag.name)} 에이전트 · ${esc(ag.firm)}</b><span class="agl">${agLine(ag)}</span><span class="small muted">${esc((AG_STYLE[ag.style]||AG_STYLE.rel).d)}${agExtTestMarket(p)?' FA를 1년 앞둔 대어라 시장 평가를 받아 보려 합니다.':''}</span></div></div>`:'<p class="small muted">에이전트 없이 선수 본인과 협상합니다.</p>'}
    <label class="small" for="extA">연봉 <b class="num" id="extAv">${money(e.annual)}</b></label>
    <input type="range" id="extA" min="${min}" max="${max}" step="5" value="${e.annual}" data-a="extA" data-v="${p.id}">
    <div class="seg">${Array.from({length:EXT_YMAX},(_,i)=>i+1).map(y=>`<button data-a="extY" data-v="${p.id}:${y}" class="${e.years===y?'on':''}">${y}년</button>`).join('')}</div>
    ${(()=>{ const X=extParts(p,e.years); const ytf=Math.max(0,faSvc(p)-(p.svc||0)); const st=(period()==='season'||period()==='post')?G.year+1:sponSeason(); const en=st+e.years-1;
      return `<div class="note ext-cmp small"><div><b>이 계약</b> ${st}~${en}년 · ${e.years>ytf?`FA가 됐을 시즌 ${e.years-ytf}년 포함`:'FA 전 시즌만 묶음'} · 보장 총액 ${money(e.annual*e.years)}(부상·성장 정체에도 그대로 나감)</div><div><b>계약하지 않으면</b> FA까지 ${ytf}시즌은 해마다 연봉 협상(성적 따라 오르내림) · ${X.mLo!=null?`FA 때 에이전트가 보는 시장 평가 연 ${money(X.mLo)}~${money(X.mHi)}`:`FA 때 예상 몸값 연 ${money(X.faP??X.expFA)} 안팎`}</div></div>`; })()}
    <p class="small muted"><span id="extTot">총액 ${money(e.annual*e.years)}</span> · ${e.years}년 기준 예상 요구 연 <b>${money(est)}</b> 안팎(친분이 높을수록 정확) · 시즌 중 합의는 다음 시즌부터, 시즌이 끝난 뒤~개막 전 합의는 다가오는 시즌부터 적용됩니다. 한 선수와는 일주일에 한 번 협상할 수 있습니다.</p>
    ${e.msg?`<div class="note ${e.ok?'good':''}">${esc(e.msg)}</div>`:''}
    ${p.extCounter&&p.extCounter.until>=G.day?`<button class="btn primary" data-a="extAcc" data-v="${p.id}">역제안 수락 (${p.extCounter.years}년 연 ${money(p.extCounter.annual)})</button> `:''}<button class="btn ${p.extCounter&&p.extCounter.until>=G.day?'':'primary'}" data-a="extOffer" data-v="${p.id}">제안하기</button> ${typeof extDlgBtn==='function'?extDlgBtn(p,'btn'):''}</section>`;
}


/* FA 영입 설득 카드: 근거 2개까지, 약속(선택), 승인 가능성 */
function pitchCard(p){ if(G.unemp||team(G.user).indie)return ''; const I=pitchInfo(p.id); if(!I)return ''; const st=UI.pitch&&UI.pitch.id===p.id?UI.pitch:(UI.pitch={id:p.id,args:[],cmts:[]});
  const B=bossOf(G.user); const t=team(G.user); const od=pitchOdds(p.id,st.args,st.cmts);
  const lv=v=>v>=.7?'강함':v>=.4?'보통':v>0?'약함':'해당 없음';
  const argB=Object.entries(PITCH_ARG).map(([k,a])=>`<button class="pa${st.args.includes(k)?' on':''}" data-a="pitchArg" data-v="${k}" ${I.S[k]<=0?'disabled':''}><b>${a.l}</b><span>${a.d}</span><em>근거 ${lv(I.S[k])} · 구단주 관심 ${I.w[k]>=.9?'높음':I.w[k]>=.5?'보통':'낮음'}</em></button>`).join('');
  const cmtB=Object.entries(PITCH_CMT).map(([k,c])=>`<label class="chk"><input type="checkbox" data-a="pitchCmt" data-v="${k}" ${st.cmts.includes(k)?'checked':''}> ${c.l}</label>`).join('');
  const blocked=I.block||(!I.capOK?`샐러리캡을 넘습니다(남은 캡 ${money(I.capRoom)}).`:I.done?'이번 FA 시장에서 이미 보고했습니다.':!ownAskLeft()?ownAskNote():'');
  return `<section class="card pitch"><div class="row between"><h3 class="sec">구단주 설득: 영입 자금 요청</h3><span class="small muted">${esc(B.own.name)} 구단주 · ${OWNER[t.owner].label} · 신뢰 ${ownerTrustText(t.trust)}</span></div>
    ${I.mgrPoints?`<p class="small good">감독 동의 · 승인 가능성 최대 +${I.mgrPoints}%p · 구단주 화면과 합쳐 한 번만 적용됩니다.</p>`:''}
    <p class="small keep">요구 연봉 <b>${money(I.annual)}</b> · 요청 지원금 <b>${money(I.amt)}</b> · 지금 예산 여유 ${money(I.room)}${I.need>0?` · <b class="bad">${money(I.need)} 부족</b>`:' · 예산 안에서 가능'} · ${I.capSeason}시즌 영입 가능 보수 ${money(I.capRoom)}</p>
    <p class="small muted">${I.slot} 리그 ${I.rank}위 자리${I.gap>0?`, 지금 주전보다 능력 +${Math.round(I.gap)}`:''}. 근거를 2개까지 고르세요. 근거의 힘은 실제 기록·나이·순위로 정해지고, 구단주 성향에 맞는 근거가 잘 먹힙니다.</p>
    <div class="pag">${argB}</div>
    <div class="eyebrow" style="margin-top:6px">약속(선택) · 다음 시즌 구단주 목표에 들어갑니다</div><div class="row" style="gap:10px;flex-wrap:wrap">${cmtB}</div>
    <div class="row between" style="margin-top:8px"><span class="small">${oddsTxt(od)}</span><button class="btn primary small" data-a="pitchGo" data-v="${p.id}" ${blocked||!st.args.length?'disabled':''}>구단주에게 보고</button></div>
    ${blocked?`<p class="small bad keep">${blocked}</p>`:''}${UI.pitchMsg&&UI.pitchMsg.id===p.id?`<div class="note">${esc(UI.pitchMsg.t)}</div>`:''}</section>`; }

/* 최근 3년 한눈에: 한 해 기록의 운(컨디션·타구 운)을 걸러 보게 한다 */
function recent3(p,y){ const R=recentLines(p,y,3); if(R.length<2)return '';
  const row=x=>{ const h=x.h; if(p.isP){ const ip=h.outs/3, era=h.er*9/ip, fip=fipOf(h); const d=fip==null?null:era-fip; return `<tr><td>${x.y}</td><td>${x.lvl===1?'1군':'2군'}</td><td class="num">${era.toFixed(2)}</td><td class="num">${fip?.toFixed(2)??'-'}</td><td class="num ${d==null?'':d<=-.6?'lk':d>=.6?'ul':''}">${d==null?'-':(d>0?'+':'')+d.toFixed(2)}</td><td class="num">${ipStr(h.outs)}</td></tr>`; }
    const r=bRate(h), bp=babipOf(h)??0; /* same formula as the engine, SF in the denominator (cafe review 11-22: .273 shown for .268) */ return `<tr><td>${x.y}</td><td>${x.lvl===1?'1군':'2군'}</td><td class="num">${fmt3(r.ops)}</td><td class="num">${wrcPlus(h,x.y)??'-'}</td><td class="num">${fmt3(r.avg)}</td><td class="num">${h.hr}</td><td class="num ${bp>=.34?'lk':bp<=.27?'ul':''}">${fmt3(bp)}</td><td class="num">${h.pa}</td></tr>`; };
  return `<div class="r3"><div class="eyebrow">최근 ${R.length}년</div><table class="r3t"><thead><tr><th>시즌</th><th></th>${p.isP?'<th>ERA</th><th>FIP</th><th>ERA−FIP</th><th>이닝</th>':'<th>OPS</th><th>wRC+</th><th>타율</th><th>홈런</th><th>BABIP</th><th>타석</th>'}</tr></thead><tbody>${R.map(row).join('')}</tbody></table>
    <p class="small muted">${p.isP?'ERA−FIP가 크게 음수면 평균자책점이 탈삼진·볼넷·피홈런으로 본 기대보다 낮았던 해, 양수면 높았던 해입니다. 수비와 타구 결과의 영향을 함께 봐야 합니다.':'BABIP(인플레이 타구 안타 비율)가 .340을 넘거나 .270 아래면 리그 평균과 차이가 큰 해입니다. 타구 특성·주력·표본을 함께 봐야 합니다.'} 한 해만 튀는지, 해마다 비슷한지를 여러 시즌으로 비교해 보세요.</p></div>`; }

/* 창단 드래프트 후보: 종합 등급 대신 스카우트(툴)·데이터팀(기록) 의견을 나란히 */
function fdKeyBar(p){ const S=fdScoutTools(p); const d=fdData(p);
  const box=(l,v,sub)=>`<div class="kb"><span>${l}</span><b>${v}</b>${sub?`<i>${sub}</i>`:''}</div>`;
  return `<div class="kbar fdk">${box('스카우트 · 툴',esc(fdScoutLine(p)),`${S.ht}cm · ${S.wt}kg`)}${box('데이터팀 · 기록',esc(fdDataLine(p,G.fd.y-1)),'최근 3년 실제 기록 기준')}${(()=>{ const v=fdPotEst(p); return v==null?'':box('장래성',`<span style="color:${rcol(v)}">${GRD(v)}</span>`,`최대 예상(${fdPeakAge(p)>p.age?fdPeakAge(p)+'세 무렵 전성기':'이미 전성기'}) · 스카우트 추정${p.age<=24?' · 어려서 오차 큼':''}`); })()}${box('연봉',money(p.sal||0),tContract(p))}</div>
    <div class="fdop">${S.L.map(t=>`<span class="fdtg" style="--c:${fdGc(t.g)}">${t.l} <b>${t.g}</b> <i class="fdtv" title="스카우트 추정치(실제와 다를 수 있음)">${dv(t.raw)}</i></span>`).join('')}</div>`; }

/* 인물 이력부(91_person_ledger): 선수 시절 구단·이적·수상·은퇴·지도자/프런트 경력을 연도순으로 */
function personTimelineBox(key,title){ let L=[]; try{ L=personTimeline(key); }catch(e){} if(!L.length)return ''; const ic={play:'⚾',move:'↔',award:'★',retire:'■',start:'▶',end:'◀'};
  return `<section class="card pt-box"><h3 class="sec">${esc(title||'인물 이력')}</h3><ol class="pt-l">${L.map(x=>`<li class="pt-${x.k}"><b>${x.y}</b><span aria-hidden="true">${x.k==='play'&&x.ref?.tid!=null&&G.teams[x.ref.tid]?badge(x.ref.tid,16):ic[x.k]||''}</span><em>${esc(x.t)}</em></li>`).join('')}</ol></section>`; }
/* 휴대폰 상단 제목: 상세 창을 열면 이전 탭 이름 대신 창의 맥락(선수 이름·FA 협상·인물·구단)을 보인다(UI 3단계 3-9) */
function topTitleSync(){ if(typeof document==='undefined'||wide())return; const b=document.querySelector('header.top .clubbtn b'); if(!b)return; if(b.dataset.loc==null)b.dataset.loc=b.innerHTML;
  const sh=document.querySelector('#sheet .sheet'); let l=null;
  if(sh&&!UI.cast){ if(UI.sheet!=null&&G.players[UI.sheet])l=G.players[UI.sheet].name; else if(UI.ngt)l=UI.ngt.k==='fa'?'FA 협상':UI.ngt.k==='ext'?'연장 협상':'계약 협상'; else l=(sh.querySelector('.pf-masthead .ps-name')?.textContent||sh.querySelector('.sheet-head h2.sec,.pc-hero .pf-fm-name b,.pc-hero h2')?.textContent||sh.getAttribute('aria-label')||'').trim()||null; }
  b.innerHTML=l?esc(l):b.dataset.loc; }

// Keep imported positions visible even if there are only a few innings.
// Never turn an unknown box score or a missing start count into a zero.
function rsFieldTable(p,current){
  const lines=current.map(x=>({y:x.y,club:uiClubSeason(x.t,x.y),pos:x.pos,r:{...x.r,gs:null}}));
  for(const r of p.rsField)lines.push({y:r.y,club:esc(r.club||'시작 전'),pos:r.pos,r,past:true});
  const cat=new Map(), catcher=lines.some(x=>x.pos==='C');
  const fields=['g','gs','o','po','a','e','sb','cs','pb'];
  lines.sort((a,b)=>b.y-a.y||(b.r.o||0)-(a.r.o||0)||b.r.g-a.r.g);
  const R=[];
  for(const x of lines){
    if(!cat.has(x.pos))cat.set(x.pos,Object.fromEntries(fields.map(k=>[k,0])));
    const sum=cat.get(x.pos);
    for(const k of fields)sum[k]=sum[k]==null||x.past&&x.r[k]==null||k==='gs'&&x.r.gs==null?null:sum[k]+(x.r[k]||0);
    R.push({y:x.y,club:x.club,pos:x.pos,r:x.r,cls:x.past?'rs-fd-year':'',dash:1});
  }
  for(const k of FD_POS)if(cat.has(k))R.push({y:'합계',club:'',pos:k,r:cat.get(k),tot:1,dash:1});
  return `<p class="small muted">1군 정규시즌 · 시작 전 기록 포함 · 미입력은 – · 한 경기에서 여러 위치에 설 수 있습니다.</p>`+fdColTable(R,catcher,true,'rs-fd');
}
/* cafe 12-19 (기록 표 통일): fielding columns (shared column editor, key pfd). rows {y,club,pos,r,tot?,cls?,dash? ('–' for a missing value)};
   catcher columns only when a catcher line exists, blank on other positions. 선발 is a default only for lines that carry it (시작 전 기록) */
const FD_KEY='pfd';
function fdColTable(R,anyC,gs,cls){ const v=(x,k)=>x.r[k]??(x.dash?'–':0), cOnly=f=>x=>x.pos==='C'?f(x):'';
  const pct=x=>{ const r=x.r; if(x.dash&&![r.po,r.a,r.e].every(Number.isFinite))return '–'; const q=fdPct(r); return q==null?(x.dash?'–':'-'):fmt3(q); };
  const D=[['g','경기',x=>v(x,'g'),{tip:'수비로 나선 경기'}],['gs','선발',x=>v(x,'gs'),{tip:'선발 출장(시작 전 기록)'}],['o','이닝',x=>x.r.o==null?(x.dash?'–':ipStr(0)):ipStr(x.r.o),{tip:'수비 이닝'}],['po','PO',x=>v(x,'po'),{tip:'풋아웃: 직접 아웃을 잡은 수'}],['a','A',x=>v(x,'a'),{tip:'어시스트: 송구로 아웃을 도운 수'}],['e','E',x=>v(x,'e'),{tip:'실책'}],['pct','수비율',pct,{tip:'수비율 (PO+A)/(PO+A+E)'}],
    ...(anyC?[['sb','도루허용',cOnly(x=>v(x,'sb')),{tip:'포수: 도루 허용'}],['cs','저지',cOnly(x=>v(x,'cs')),{tip:'포수: 도루 저지'}],['csp','저지율',cOnly(x=>{ const n=(x.r.sb||0)+(x.r.cs||0); return x.r.cs!=null&&x.r.sb!=null&&n?fmt3((x.r.cs||0)/n):(x.dash?'–':'-'); }),{tip:'도루 저지율'}],['pb','포일',cOnly(x=>v(x,'pb')),{tip:'포수: 포일(놓친 공으로 주자 진루)'}]]:[])];
  const def=D.map(d=>d[0]).filter(k=>gs||k!=='gs');
  const t=recTable(FD_KEY,D,R,{lead:[['시즌',x=>x.y],['구단',x=>x.club],['포지션',x=>esc(POSK[x.pos]||(x.pos==='P'?'투수':x.pos))]],def,title:'수비 기록 열 설정',cls:'fd-t'+(cls?' '+cls:''),tr:x=>x.tot||x.cls?` class="${[x.tot?'tot st-sum':'',x.cls||''].join(' ').trim()}"`:''});
  return typeof colTableWrap==='function'?colTableWrap(t,'st-colw'):`<div class="tw">${t}</div>`; }
