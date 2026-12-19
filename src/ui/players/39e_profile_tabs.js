/* ===== Player profile tabs (owner 11-27, FM-style): 역사 table, 보고서 frame, 계약 frame + actions menu, 일대기, and the 선수단 만족도 screen.
 Text and rows come from the engine helpers in 31c_profile_story.js (deterministic, no main RNG). Knowledge limits: the report uses
 scoutReport/scoutTraitRead (other clubs' players are estimates), mental ratings only for our own players; records are public. */
const pfStarOf=v=>v==null||!isFinite(v)?'?':potStars(potStarN(v));
function pfClubCell(r){ if(r.sv)return `<span class="pfh-club">${svcBadge(r.sv)}<span>${esc(r.sv)}</span></span>`; /* cafe 12-18 */ if(r.svm)return `<span class="pfh-club" title="${esc(SVC_MIX_TIP)}">${svcBadge(r.svm)}<span>${esc(r.svm)}·</span>${r.t!=null&&G.teams[r.t]?`${badge(r.t,18)}<span>${esc(tshort(r.t,r.y))}</span>`:''}</span>`; return r.t!=null&&G.teams[r.t]?`<span class="pfh-club">${badge(r.t,18)}<span>${esc(tshort(r.t,r.y))}</span></span>`:`<span class="pfh-club"><i class="pfh-nob" aria-hidden="true"></i><span>${esc(r.club||'-')}</span></span>`; }
/* cafe 12-20 (기록 표 통일): the 역사 table is the shared record table (colTable + colTableWrap + column button), like the 기록 tab.
   Stat columns per side (key 'pfh-b' / 'pfh-p'); defaults = the columns shown before. r: {h, war, isP?} */
const pfIsP=(p,r)=>r.isP!=null?!!r.isP:!!p.isP;
const pfW=r=>r.war!=null?r.war.toFixed(1):'-';
const PFH_B=[['g','경기',r=>r.h?r.h.g||0:'-'],['pa','타석',r=>r.h?r.h.pa||0:'-'],['ab','타수',r=>r.h?r.h.ab||0:'-'],['avg','타율',r=>r.h&&r.h.pa?fmt3(bRate(r.h).avg):'-'],['hits','안타',r=>r.h?r.h.h||0:'-'],['hr','홈런',r=>r.h?r.h.hr||0:'-'],['rbi','타점',r=>r.h?r.h.rbi||0:'-'],['sb','도루',r=>r.h?r.h.sb||0:'-'],['bb','볼넷',r=>r.h?r.h.bb||0:'-'],['so','삼진',r=>r.h?r.h.so||0:'-'],['obp','출루율',r=>r.h&&r.h.pa?fmt3(bRate(r.h).obp):'-'],['slg','장타율',r=>r.h&&r.h.pa?fmt3(bRate(r.h).slg):'-'],['ops','OPS',r=>r.h&&r.h.pa?fmt3(bRate(r.h).ops):'-',{key:1}],['war','WAR',pfW,{key:1}]], PFH_DEF_B=['g','pa','ab','avg','hr','ops','war'];
const PFH_P=[['g','경기',r=>r.h?r.h.g||0:'-'],['ip','이닝',r=>r.h?ipStr(r.h.outs||0):'-'],['era','ERA',r=>r.h&&r.h.outs?pRate(r.h).era.toFixed(2):'-',{key:1}],['wls','승-패-세',r=>r.h?`${r.h.w||0}-${r.h.l||0}-${r.h.sv||0}`:'-'],['so','탈삼진',r=>r.h?r.h.so||0:'-'],['bb','볼넷',r=>r.h?r.h.bb||0:'-'],['whip','WHIP',r=>r.h&&r.h.outs?pRate(r.h).whip.toFixed(2):'-'],['war','WAR',pfW,{key:1}]], PFH_DEF_P=['g','ip','era','wls','war'];
const pfhKey=isP=>isP?'pfh-p':'pfh-b';
function pfStatCells(p,r){ const isP=pfIsP(p,r); return colKeys(pfhKey(isP),isP?PFH_P:PFH_B,isP?PFH_DEF_P:PFH_DEF_B).map(k=>(isP?PFH_P:PFH_B).find(d=>d[0]===k)).map(d=>`<td${d[3]&&d[3].key?' class="key"':''}>${d[2](r)}</td>`).join(''); }
const pfHow=r=>r.tot?'':r.imported?preStatTag():r.how?`<div class="pfh-how"><b>${esc(r.how.k)}</b>${r.how.note?`<span>${esc(r.how.note)}</span>`:''}</div>`:'<span class="muted">·</span>';
const pfLg=r=>`${esc(r.lg)}${r.sm?' <span class="muted">(상무)</span>':''}${r.now?' <span class="muted">(올해)</span>':''}${r.live?' <span class="muted">(진행 중)</span>':''}`;
const pfAw=r=>r.tot?(r.awN?`<span class="pfh-awp">수상 ${r.awN}</span>`:''):r.aw&&r.aw.length||r.ag&&r.ag.length?`<div class="pfh-aw">${(r.aw||[]).map(a=>`<span class="pfh-awp">${esc(a)}</span>`).join('')}${(r.ag||[]).map(a=>`<span class="pfh-awp pfh-ag" title="${esc(AGCL_TIP)}">${esc(a)}</span>`).join('')}</div>`:'';
function pfHistTab(p){ const R=pfHistRows(p); if(!R.length)return `<section class="card"><p class="small muted keep">${Object.values(p.psY||{}).some(h=>h?.g>0||h?.tw?.g>0)?'정규시즌 기록이 없습니다.':'아직 기록이 없습니다.'}</p></section>`;
  const sel=UI.pfHy&&UI.pfHy.id===p.id?UI.pfHy.y:null, isP=!!p.isP, key=pfhKey(isP);
  const defs=[['how','정보',pfHow],['lg','리그',pfLg],...(isP?PFH_P:PFH_B),['aw','수상',pfAw]], def=['how','lg',...(isP?PFH_DEF_P:PFH_DEF_B),'aw'];
  const rows=pfTotRows(p,R).concat(R);
  const tr=r=>r.tot?' class="st-sum pfh-tot"':` class="pfh-r${sel===r.y?' on':''}"${r.imported&&r.yl==='시작 전 통산'?'':` data-a="pfHy" data-v="${p.id}:${r.y}" tabindex="0" title="${r.y}시즌 자세히"`}`;
  const club=r=>r.tot?(r.imp?preStatTag():r.ys+'시즌'):pfClubCell(r);
  const html=colTable(key,defs,rows,{lead:[['시즌',r=>`<span class="pfh-y">${esc(r.yl)}</span>`],['구단',club]],def,title:isP?'시즌별 기록 열 설정 · 투수':'시즌별 기록 열 설정 · 타자',tr});
  return `<section class="card pfh"><div class="st-head"><h2 class="sec">시즌별 기록</h2><span class="small muted">시즌을 누르면 그해 기록을 나눠 봅니다</span>${colEditBtn(key)}</div>
   ${colTableWrap(html,'st-colw')}
   ${sel!=null?pfSeasonBox(p,sel):''}</section>`; }
/* career totals over the season rows: 1군 and overseas leagues, summed from the same rows (render only, nothing stored) */
function pfTotRows(p,R){ const out=[]; const tot=(L,k,lg)=>{ if(!L.length)return; const h=Object.assign({},p.isP?ZP:ZB); for(const r of L)addTo(h,r.h); const ys=new Set(L.filter(r=>!r.imported).map(r=>r.y)).size, W=L.some(r=>r.war!=null)?sum(L.map(r=>r.war||0)):null, awN=k==='통산'?new Set(L.flatMap(r=>(r.aw||[]).map(a=>r.y+':'+a))).size:0; /* card QC 12-17: each award once even if a season has two club rows */
    out.push({tot:1,yl:k,lg,h,war:W,ys,imp:L.some(r=>r.imported),awN}); };
  tot(R.filter(r=>r.kbo&&r.lg==='1군'&&r.h),'통산','1군'); tot(R.filter(r=>r.ovs&&r.h),'해외','해외 리그');
  return out; }
function pfSeasonBox(p,y){ const L=pfSeasonParts(p,y), mainP=!!p.isP, other=L.filter(x=>x.isP!=null&&x.isP!==mainP), main=L.filter(x=>!other.includes(x));
  /* same columns as the season table above (its column settings), without the 정보·리그·수상 columns */
  const tbl=(R,isP,cap)=>{ const D=isP?PFH_P:PFH_B, by=new Map(D.map(d=>[d[0],d])), C=colKeys(pfhKey(isP),D,isP?PFH_DEF_P:PFH_DEF_B).map(k=>by.get(k)), n=C.length;
    const body=R.map(x=>x.ev?`<tr><td>${esc(x.k)}</td><td>대한민국</td><td colspan="${n}">${x.ev.map(esc).join(' · ')}</td></tr>`
      :`<tr><td>${esc(x.k)}</td><td>${x.sv||x.svm||x.t!=null&&G.teams[x.t]?pfClubCell({t:x.t,y,sv:x.sv,svm:x.svm}):esc(x.club||'-')}</td>${C.map(d=>`<td${d[3]&&d[3].key?' class="key"':''}>${d[2]({h:x.h,war:x.war})}</td>`).join('')}</tr>`).join('');
    return `${cap?`<div class="eyebrow">${cap}</div>`:''}${colTableWrap(`<table class="st-colt"><thead><tr><th>구분</th><th>구단</th>${C.map(colTh).join('')}</tr></thead><tbody>${body}</tbody></table>`,'st-colw')}`; };
  /* QC 12-17 #1: a two-way season shows the other side (batting or pitching) in its own table, regular season and postseason */
  return `<div class="pfh-sea"><div class="row between"><h3>${y}시즌 자세히</h3><button class="tc-i" data-a="pfHy" data-v="${p.id}:x">닫기</button></div>${L.length?(main.length?tbl(main,mainP,other.length?(mainP?'투구':'타격'):''):'')+(other.length?tbl(other,!mainP,mainP?'타격(이도류)':'투구(이도류)'):''):'<p class="small muted keep">이 시즌에는 경기 기록이 없습니다.</p>'}</div>`; }
/* ---------- 보고서 ---------- */
function pfProCon(p,rp){ const pro=[], con=[], own=p.team===G.user&&!G.unemp, show=!hideOvr(p);
  if(show)for(const t of rp.tools||[]){ const l=TOOLK[t.k]; if(t.cur>=60)pro.push(t.k==='sta'||t.k==='vit'?'체력이 좋음':`${l}이(가) 뛰어남`); else if(t.cur<45)con.push(t.k==='sta'||t.k==='vit'?'체력이 약함':`${l}이(가) 약함`); }
  if(own){ const m=mentalRt(p), c=consRt(p); if(m>=62)pro.push('큰 경기에 강함'); else if(m<=38)con.push('압박감에 약함'); if(c>=62)pro.push('기복이 적음'); else if(c<=38)con.push('기복이 큼'); }
  try{ const st=scoutTraitRead(p); if(st)for(const x of st.L){ const good=x.k==='pro'?/성실/.test(x.t)&&!/않|들쭉/.test(x.t):x.k==='temp'?/흔들리지|무던/.test(x.t):x.k==='inj'?/튼튼/.test(x.t):x.k==='amb'?/욕심/.test(x.t):false; (good?pro:con).push(x.t); } }catch(e){}
  if(p.injOut>0){ let n=''; try{ n=injNow(p); }catch(e){} con.unshift(`부상 중${n?' · '+n:''}`); }
  if((p.injHist||[]).filter(i=>(i.days||0)>=120).length)con.push('큰 부상 이력');
  const ps=Object.values(p.psY||{}).map(h=>h&&h.isP==null?h:psSide(h,!!p.isP)).filter(Boolean); /* main side only (two-way rows keep the other side in h.tw, review #38) */ if(ps.length){ const t={}; for(const h of ps)for(const k in h)if(typeof h[k]==='number')t[k]=(t[k]||0)+h[k];
    if(!p.isP&&(t.pa||0)>=20){ const o=bRate(t).ops; if(o>=.85)pro.push('가을야구에 강함'); else if(o<.6)con.push('가을야구에서 약했음'); }
    if(p.isP&&(t.outs||0)>=30){ const e=pRate(t).era; if(e<=2.8)pro.push('가을야구에 강함'); else if(e>=5.5)con.push('가을야구에서 약했음'); } }
  if(own){ const D=yrDelta(p); if(D&&D.x>=3)pro.push('최근 1년 크게 성장'); else if(D&&D.x<=-3)con.push('최근 1년 능력 하락'); else if(p.age>=26&&p.age<=30&&D&&D.x<=0&&potGapEst(p)>=3)con.push('성장 정체'); }
  if(p.age>=34)con.push('노쇠 우려');
  if(!p.isP)try{ if(subsOf(p).length>=2)pro.push('여러 포지션 소화'); }catch(e){}
  try{ if(p.team!=null&&teamLeaders(p.team).includes(p))pro.push(team(p.team).cap===p.id?'주장 · 팀 리더':'팀 리더'); }catch(e){}
  return {pro:[...new Set(pro)].slice(0,6),con:[...new Set(con)].slice(0,6)}; }
function pfPosCmp(p,rp){ const own=G.unemp?null:G.user; if(own==null)return '';
  const g=p.isP?scoutPitchSlot(p,rp||scoutReport(p)):p.pos;
  const L=playersOf(own).filter(q=>!q.prospect&&!(q.joinY>G.year)&&q.isP===p.isP&&(p.isP?g==null||scoutPitchSlot(q)===g:q.pos===p.pos||subsOf(q).includes(p.pos)));
  if(p.team!==own)L.push(p); const sc=q=>{ try{ return rpOwnView(q,scoutReport(q)); }catch(e){ return null; } };
  const R=L.map(q=>({q,rp:sc(q)})).filter(x=>x.rp).sort((a,b)=>(b.rp.cur??0)-(a.rp.cur??0)||a.q.id-b.q.id).slice(0,9); if(!R.some(x=>x.q===p)){ const me=sc(p); if(me)R.push({q:p,rp:me}); }
  const lab=p.isP?(g==null?'투수':g==='SP'?'선발 투수':'불펜 투수'):POSK[p.pos]||posLabel(p);
  return `<section class="card pfr-cmp"><h3>포지션 비교 · ${esc(lab)}${p.team!==own?' <span class="small muted">우리 선수단과 비교</span>':''}</h3><div class="pfr-cmp-l">${R.map(({q,rp})=>`<button class="pfr-cmp-r${q===p?' on':''}" data-a="player" data-v="${q.id}"${q===p?' aria-current="true"':''}><span class="nm">${esc(q.name)}${q.team!==own?' <span class="small muted">(이 선수)</span>':''}</span><span class="small muted">${q.age}세</span><span class="pfr-st" title="${scoutSaved(rp)?'이적 당시 능력':'현재 능력'}">${pfStarOf(rp.cur)}</span><span class="pfr-st pot" title="잠재력">${rp.ofp!=null?potStars(potTierP(rp,q).st):'?'}</span></button>`).join('')}</div><p class="small muted keep">왼쪽 별은 현재 능력, 오른쪽 별은 잠재력(스카우트 추정)입니다.</p></section>`; }
function pfReportTab(p){ let rp; try{ rp=rpOwnView(p,scoutReport(p)); }catch(e){ rp=null; } if(!rp)return '<section class="card"><p class="small muted keep">평가 자료가 없습니다.</p></section>';
  const V=pfVerdict(p,rp), T=rp.ofp!=null?potTierP(rp,p):null, PC=pfProCon(p,rp); let role=''; try{ role=squadRole(p); }catch(e){}
  const li=(L,c)=>L.length?`<ul class="pfr-pc ${c}">${L.map(t=>`<li><i aria-hidden="true">${c==='pro'?'+':'−'}</i><span>${esc(t)}</span></li>`).join('')}</ul>`:'<p class="small muted keep">눈에 띄는 항목이 없습니다.</p>';
  return `<div class="pfr"><section class="card pfr-head"><div class="pfr-vd ${V.c}">${esc(V.t)}</div><div class="small muted">${esc(rp.who||'스카우트')}${rp.holdStop?' '+hiI(scHoldTip(rp)):''} · 정확도 ${esc(rp.conf||'-')}</div>
   <div class="pfr-stars"><div><span class="pfr-k">${scoutSaved(rp)?'이적 당시 능력':'현재 능력'}</span>${hideOvr(p)&&rp.cur==null?'?':pfStarOf(rp.cur)}<span class="pfr-tx">${rp.cur!=null?esc(curBand(rp.cur)):'판단 불가'}</span></div><div><span class="pfr-k">잠재력</span>${T?potStars(T.st):'?'}<span class="pfr-tx">${T?esc(T.l):'담당 스카우트가 없어 판단할 수 없습니다'}</span></div></div></section>
   ${prospectReviewView(p,true)}
   <div class="pfr-grid panel-flow"><section class="card"><h3>장점</h3>${li(PC.pro,'pro')}</section><section class="card"><h3>단점</h3>${li(PC.con,'con')}</section>
   <section class="card pfr-role"><h3>역할 · 포지션</h3><dl class="pfr-kv"><dt>최적 역할</dt><dd>${rp.role?esc(rp.role):'판단 불가'}</dd><dt>지금 역할</dt><dd>${esc(role||'-')}</dd><dt>포지션</dt><dd>${esc(posLabel(p))}${!p.isP&&subsOf(p).length?` (${subsOf(p).map(k=>POSK[k]||k).join('·')} 가능)`:''}</dd><dt>유형</dt><dd>${esc(rp.arch||'-')}</dd></dl></section>
   ${p.prospect||p.fdPool?'':pfPosCmp(p,rp)}</div></div>`; }
/* ---------- 계약 frame + actions menu ---------- */
function pfPayShare(p){ if(p.team==null||milPayOff(p))return null; const tot=sum(playersOf(p.team).filter(q=>!(q.joinY>G.year)).map(q=>q.sal||0)); return tot?Math.round((p.sal||0)/tot*1000)/10:null; }
function pfCtMenu(p){ if(p.team!==G.user||G.unemp||p.joinY>G.year)return '';
  const it=(l,a,why,v)=>why?`<li class="off"><button disabled aria-disabled="true">${esc(l)}</button><span class="small muted">${esc(why)}</span></li>`:`<li><button data-a="${a}" data-v="${v??p.id}">${esc(l)}</button></li>`;
  let ag=null; try{ ag=hasAgent(p)?agentOf(p):null; }catch(e){}
  const exW=canExtend(p)?'':(extWhy(p)||'지금은 연장 협상 대상이 아닙니다.');
  const salOn=typeof autoOn==='function'&&autoOn('sal');
  const rc=relCost(p);
  return `<details class="pfc-menu" data-k="pfcMenu"${UI.open&&UI.open.pfcMenu?' open':''}><summary>계약 업무</summary><ul>
   ${it('계약 협상 시작(연장)','pfExt',exW)}
   ${it(ag?`에이전트와 논의 · ${ag.name}`:'에이전트와 논의','person',ag?'':'에이전트가 없는 선수입니다. 구단과 직접 협상합니다.',ag?'agt:'+ag.id:'')}
   ${p.foreign?it('연봉 협상 운영팀 위임','handOff','외국인 선수 재계약은 외국인 시장에서 다룹니다.'):it(salOn?'연봉 협상 위임 끄기(단장 직접)':'국내 연봉 협상 운영팀 위임',salOn?'takeBack':'handOff','','sal')}
   ${it(`방출(웨이버 공시)${rc.tot?` · 정산 ${money(rc.tot)}`:''}`,'pfRel','')}
   ${it('상호 해지','pfMut','선수와 합의해 계약을 해지하는 제도는 없습니다. 방출하면 남은 연봉을 정산하고 웨이버에 공시합니다.')}
  </ul></details>`; }
function pfContractFrame(p){ const sh=pfPayShare(p); let ag=null; try{ ag=hasAgent(p)?agentOf(p):null; }catch(e){}
  const ends=p.foreign?Math.max(ctSeason(),p.fMulti||0,p.fCtY||0,p.fy||0):p.faC?ctLastSeason(p):ctSeason();
  return `<section class="card pf-ct-kv pfc"><div class="row between"><div class="eyebrow">연봉·계약</div>${pfCtMenu(p)}</div>
   <div class="pfc-top"><div><span>계약 만료</span><b>${ends}시즌</b></div><div><span>팀 연봉 대비</span><b>${milPayOff(p)?'지급 정지':sh!=null?sh+'%':'-'}</b></div><div><span>에이전트</span><b>${ag?esc(ag.name):'없음'}</b></div></div>
   ${ctKvHtml(p)}</section>`; }
/* ---------- 일대기 ---------- */
const PF_BIO_K={origin:'출신',entry:'입단',debut:'데뷔',peak:'전성기',mile:'이정표',move:'이적',abroad:'해외',nt:'국가대표',award:'수상·우승',body:'부상·병역',now:'현재',arch:'기록 보관'};
function pfBioTab(p){ const B=pfBio(p); return `<section class="card pfb"><h2 class="sec">일대기</h2>${B.length?B.map(x=>`<div class="pfb-p${x.k==='arch'?' arch':''}"><span class="pfb-k">${PF_BIO_K[x.k]||''}</span><p>${esc(x.t)}</p></div>`).join(''):'<p class="small muted keep">아직 남길 이야기가 없습니다.</p>'}<p class="small muted keep">선수 기록·이적·수상·부상·병역 기록으로 자동 작성합니다.</p></section>`; }
/* ---------- 선수단 만족도 (roster > 만족도) ---------- */
/* hover reasons (owner 11-27): each cell's title lists why — mood items of that category (moraleList), playing time vs expectation, open grievances */
function satWhy(p){ let M=[]; try{ M=moraleList(p)||[]; }catch(e){} const g=p.grv||{}, txt=L=>L.length?L.map(x=>(x.v>0?'＋ ':x.v<0?'－ ':'· ')+x.t).join('\n'):'';
  const by=keys=>M.filter(x=>keys.includes(x.k)).slice(0,5); const W={};
  W.mor=txt(M.slice(0,6))||'최근 기분에 영향을 준 일이 없습니다';
  W.trn=txt(by(PF_SAT_K.trn))||'훈련 환경에 특별한 불만이나 칭찬이 없습니다';
  W.pay=[txt(by(PF_SAT_K.pay)),p.hold?'· 연봉 미계약 상태입니다':'',(g.sal||0)>=2?'· 연봉에 대한 불만이 쌓여 있습니다':''].filter(Boolean).join('\n')||'대우에 특별한 의견이 없습니다';
  W.club=[txt(by(PF_SAT_K.club)),(p.treq&&!p.treq.done)?'· 이적을 요청했습니다':'',(g.prom||0)>=4?'· 지켜지지 않은 약속에 실망했습니다':''].filter(Boolean).join('\n')||'구단에 특별한 의견이 없습니다';
  W.mgr=[txt(by(PF_SAT_K.mgr)),(g.crit||0)>=4?'· 감독의 공개 비판에 서운합니다':'',(g.demo||0)>=4?'· 2군 강등에 불만입니다':''].filter(Boolean).join('\n')||'감독에 특별한 의견이 없습니다';
  let I=null; try{ I=sqInfo(p); }catch(e){} W.pt=p.injOut>0?'부상으로 쉬고 있습니다':milServing(p)?'군 복무 중입니다':I&&I.share!=null?`기대 출전 ${Math.round(I.exp)}% · 실제 ${Math.round(I.share)}%${(g.pt||0)>=1?`\n출전 불만이 쌓이는 중입니다`:''}`:'아직 출전 기록이 부족합니다';
  const top=M.filter(x=>x.v).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)).slice(0,4); W.all=txt(top)||'특별히 기쁘거나 서운한 일이 없습니다'; return W; }
/* owner 12-12: overall happiness first, then its reasons (출전 시간 · 대우 · 구단 · 감독 · 훈련), summary counts and main causes at the top. UI only. */
const SAT_WHY=[['pt','출전 시간'],['pay','대우'],['club','구단'],['mgr','감독'],['trn','훈련']];
function satView(){ if(G.unemp)return ''; const tid=G.user, M=pfHier(tid), L=pfSquad(tid); const c=clubChem(tid);
  const cell=(x,w)=>`<td${w?` title="${esc(w)}"`:''}><span class="sat-c ${x[1]||'mid'}"${w?` aria-label="${esc(x[0]+': '+w)}"`:''}>${esc(x[0])}</span></td>`;
  const grp=[0,1,2,3].map(k=>({k,L:L.filter(q=>M.get(q.id)===k).sort((a,b)=>(b.isP?0:1)-(a.isP?0:1)||ovr(b)-ovr(a)||a.id-b.id)})).filter(g=>g.L.length);
  const SS=new Map(L.map(q=>[q.id,pfSat(q)])), sev=x=>x&&x[1]==='bad'?2:x&&x[1]==='warn'?1:0;
  const main=S=>SAT_WHY.filter(([k])=>sev(S[k])).sort((a,b)=>sev(S[b[0]])-sev(S[a[0]])).map(([,l])=>l).slice(0,2);
  const row=q=>{ const S=SS.get(q.id), W=satWhy(q), mw=main(S); return `<tr class="sat-r${(S.g||0)>=2?' sat-bad':''}" data-a="player" data-v="${q.id}" tabindex="0"><td class="sat-nm"><b>${esc(q.name)}</b><span class="small muted">${esc(posLabel(q))} · ${q.age}세</span></td>${cell(S.all,W.all)}<td class="sat-mw">${mw.length?esc(mw.join(' · ')):'<span class="muted">-</span>'}</td>${SAT_WHY.map(([k])=>cell(S[k],W[k])).join('')}${cell(S.mor,W.mor)}<td class="sat-pr">${S.prom.length?S.prom.map(t=>`<span class="pill">${esc(t)}</span>`).join(''):'<span class="muted">-</span>'}</td></tr>`; };
  const all=[...SS.values()], nG=k=>all.filter(S=>k===2?(S.g||0)>=2:(S.g||0)===k).length;
  const cause=SAT_WHY.map(([k,l])=>[l,all.filter(S=>sev(S[k])).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
  const st=(n,l,c,t)=>`<div class="sqs-st ${c}" title="${esc(t)}"><b class="num">${n}</b><span>${esc(l)}</span></div>`;
  return `<section class="card sat sats"><div class="row between sat-h"><h2 class="sec">선수단 만족도 <span class="sqs-k">구단 생활 전반</span></h2><div class="row" style="gap:8px"><span class="small">라커룸 분위기</span>${chemLine(tid)}</div></div>
   <p class="sqs-why tipme">선수들이 구단 생활 전반에 얼마나 만족하는지와 그 이유를 보는 화면입니다. 불편한 점을 확인하고, 줄을 눌러 선수 화면에서 면담·계약으로 풀어 주세요.</p>
   <div class="sqs-sum">${st(nG(2),'불만',nG(2)?'bad':'','종합 만족도가 불만 이상인 선수')}${st(nG(1),'아쉬움',nG(1)?'warn':'','종합 만족도가 아쉬움인 선수')}${st(nG(0),'만족','good','종합 만족도가 만족인 선수')}<div class="sqs-cause"><span class="small muted">불편한 점</span>${cause.length?cause.map(([l,n])=>`<span class="pill">${esc(l)} ${n}명</span>`).join(''):'<span class="small muted">없음</span>'}</div></div>
   <div class="sat-tw"><table class="sat-t sats-t"><thead><tr><th>선수</th><th>종합 만족도</th><th>불편한 점</th>${SAT_WHY.map(([,l])=>`<th>${l}</th>`).join('')}<th>사기</th><th>약속</th></tr></thead>
   ${grp.map(g=>`<tbody><tr class="sat-g"><th scope="rowgroup" colspan="10"><span class="sat-group-label">${PF_HIER_L[g.k]} <span class="small muted">${g.L.length}명</span></span></th></tr>${g.L.map(row).join('')}</tbody>`).join('')}</table></div>
   <p class="small muted keep">대우는 연봉·계약, 구단은 구단 운영과 약속, 감독은 감독의 기용과 관계입니다. 칸에 마우스를 올리면 그렇게 느끼는 이유가 나옵니다. 팀 리더는 주장과 선수단이 따르는 고참입니다. 줄을 누르면 선수 화면이 열립니다.</p></section>`; }
Object.assign(A,{
  pfHy(v){ const [id,y]=String(v).split(':'); UI.pfHy=y==='x'||(UI.pfHy&&UI.pfHy.id===+id&&UI.pfHy.y===+y)?null:{id:+id,y:+y}; renderSheet(); },
  pfExt(){ if(UI.open)UI.open.pfcMenu=false; A.jump('ext'); },
  pfRel(v){ if(UI.open)UI.open.pfcMenu=false; A.relAsk(v); setTimeout(()=>{ const b=document.querySelector('#sheet [data-a="release"]'); if(b)b.scrollIntoView({block:'center'}); },0); },
  pfMut(){} });
/* 최근 경기별 기록 (cafe 11-28 뤼롱): last 15 1군 games, newest first, from p.gl (02_records glAdd). Public record, so every club's player shows it. */
function gameLogCard(p){ if(p.prospect||p.fdPool)return ''; const L=glRecent(p,15); const md=d=>{ const o=dobj(d); return `${o.m}월 ${o.d}일`; };
  const row=r=>{ const t=glText(p,r), o=glOpp(p,r); const opp=o!=null&&G.teams[o]?`<span class="pgl-op">vs ${badge(o,14)}${esc(tshort(o,G.year))}</span>`:'<span class="pgl-op muted">-</span>';
    const tag=t.dec?`<b class="pgl-dec d${r[10]}">${t.dec}</b>`:t.gs?'<span class="pgl-gs">선발</span>':'';
    return `<li class="pgl-r"><span class="pgl-d">${md(r[0])}</span>${opp}<span class="pgl-m">${esc(t.main)}${t.extra?` <span class="muted">(${esc(t.extra)})</span>`:''}</span>${tag}</li>`; };
  return `<section class="card pgl"><div class="row between"><h3>최근 경기별 기록</h3><span class="small muted">1군 · 최근 ${L.length}경기</span></div>${L.length?`<ul class="pgl-l">${L.map(row).join('')}</ul>`:'<p class="small muted keep">올해 1군 출장 기록이 아직 없습니다.</p>'}</section>`; }
/* 인기(스타성)·유니폼 판매 (cafe 11-28, 19c_merch_players): popularity is public, so every club's player shows it. */
function plPopCard(p){ if(p.prospect||p.fdPool||p.team==null)return ''; const P=plPopParts(p); if(!P)return '';
  let rk=null; try{ const L=merchSplit(p.team,10000); const i=L.findIndex(x=>x.p===p); if(i>=0)rk={i:i+1,n:L.length,sh:L[i].sh}; }catch(e){}
  const H=(p.mchH||[]).slice().reverse(), ch=(y,v)=>{ const pv=mchOf(p,y-1); return pv>0?` <span class="${v>=pv?'good':'bad'}">${v>=pv?'+':''}${Math.round((v/pv-1)*100)}%</span>`:''; };
  return `<section class="card ppop"><div class="row between"><h3>인기·유니폼 판매</h3><span class="small muted">성적과 별개인 스타성</span></div>
   <div class="ppop-top"><b class="ppop-v num">${P.v}</b><span>${esc(popWord(P.v))}</span>${rk?`<span class="small">${esc(tshort(p.team))} 유니폼 판매 예상 ${rk.i}위 / ${rk.n}명 · 비중 ${Math.round(rk.sh*100)}%</span>`:''}</div>
   ${P.parts.length?`<div class="ppop-f">${P.parts.map(([k,v])=>`<span class="pill${v>0?' good':v<0?' bad':''}">${esc(k)} ${v>0?'+':''}${v}</span>`).join('')}</div>`:''}
   ${H.length?`<p class="small">${H.map(([y,v])=>`${y} 판매 ${money(v)}${ch(y,v)}`).join(' · ')}</p>`:'<p class="small muted keep">시즌 결산 뒤 선수별 판매액이 기록됩니다.</p>'}</section>`; }
