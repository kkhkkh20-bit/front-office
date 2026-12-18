/* ===== Player profile text (owner 11-27, FM-style 역사·보고서·일대기 tabs and the 선수단 만족도 screen) =====
 Read-only and deterministic: never calls the main RNG (R/N) and never writes game state beyond the lazy, hash-seeded initPers/leadOf
 fill-ins that every screen already triggers. Wording variation uses hashes of the player id (u01/hn).
 - pfHistRows(p): one row per season per club stint (KBO 1군/2군, overseas leagues, military service), newest first, with how he joined
   (G.moves -> p.draft -> p.acq -> p.story), stats and awards. Public records, so every club's player shows them.
 - pfVerdict(p,rp): one-line headline from the scout view (scoutReport keeps the knowledge limits).
 - pfBio(p): Korean biography paragraphs from records.
 - pfHier(tid): squad hierarchy (0 팀 리더 / 1 영향력 큰 선수 / 2 영향력 있는 선수 / 3 기타): teamLeaders first, then an influence score
   (leadership charisma, tenure, squad status, age, salary, franchise tag), ranked with the player id as tie-break.
 - pfSat(p): satisfaction cells from the existing mood parts (morP/morW/morL), grievances, squad status and promises. */
const PF_HIER_L=['팀 리더','영향력 큰 선수','영향력 있는 선수','기타'];
const PF_MV={'트레이드':'트레이드','FA':'FA 계약','무적 영입':'방출 후 계약','웨이버 양수':'웨이버 영입','2차 드래프트':'2차 드래프트','보상선수':'FA 보상선수','외국인':'외국인 계약','해외 복귀':'해외 복귀','트라이아웃':'트라이아웃 입단','특별지명':'특별지명','해외 진출':'해외 진출'};
/* Korean particle after a word: pfJ('김철수','은','는') */
function pfJ(w,a,b){ const s=String(w??''), c=s.charCodeAt(s.length-1); if(c>=0xAC00&&c<=0xD7A3){ const f=(c-0xAC00)%28; if(a==='으로')return f&&f!==8?'으로':'로'; return f?a:b; } if(/[0-9]$/.test(s)){ const d=s.slice(-1); const fin='013678'.includes(d); if(a==='으로')return '2459'.includes(d)||d==='0'?'로':'으로'; return fin?a:b; } return a; }
const pfPick=(k,p,L)=>L[Math.min(L.length-1,Math.floor(u01('pf:'+k,p.id)*L.length))];
function pfMilYears(p){ const m=p&&p.mil; if(!m)return null; const a=m.from??m.pf, b=m.until??m.pu; if(a==null||b==null||m.exempt)return null; return {unit:m.unit||'',y0:dobj(a).y,y1:dobj(Math.max(a,b-1)).y,done:!!m.done,now:!m.done&&a<=G.day&&b>G.day}; }
/* how he joined club t in the season y0 (the first season of a stint) */
function pfJoin(p,t,y0,first){
  const M=(G.moves||[]).filter(m=>m.pid===p.id&&m.to===t&&m.from!==m.to&&(m.y===y0||m.y===y0-1));
  if(M.length){ const m=M[0]; return {k:PF_MV[m.t]||m.t,note:m.note||'',amt:m.amt||0}; }
  if(p.draft&&p.draft.tid===t&&(first||y0<=p.draft.y+1))return {k:'신인 지명',note:p.draft.rd!=null&&p.draft.no!=null?`${p.draft.y} ${dpkTxt(p.draft)}`:`${p.draft.y} 신인 입단`}; /* 카페 12-01 피카즈: 시작 세계 선수는 라운드·순번 기록이 없어 undefined로 보였다 */
  if(p.acq&&p.acq.tid===t&&(p.acq.y===y0||p.acq.y===y0-1))return {k:ACQ_K[p.acq.k]||'입단',note:''};
  const nm=t!=null&&G.teams[t]?tname(t):''; const st=nm?(p.story||[]).filter(s=>s.k==='move'&&(s.y===y0||s.y===y0-1)&&String(s.t).includes(nm)).pop():null;
  if(st)return {k:/트레이드/.test(st.t)?'트레이드':/FA/.test(st.t)?'FA 계약':/무적|방출/.test(st.t)?'방출 후 계약':/복귀/.test(st.t)?'해외 복귀':'이적',note:st.t};
  if(first&&p.foreign)return {k:'외국인 계약',note:''};
  if(first&&p.dev)return {k:'육성선수 입단',note:''};
  return {k:first?'입단':'이적',note:''}; }
/* card QC 12-17: a season with two clubs (mid-season trade) shows the player's own awards once, on main=true (the last club row of that year,
 preferring a 1군 row), and 우승 only on the champion club's row (t; null = none). t undefined = old whole-season call. */
function pfAwardsY(p,y,t,main){ const L=main===false?[]:(p.aw||[]).filter(a=>String(a).startsWith(String(y))).map(a=>String(a).slice(5)); for(const h of G.history||[])if(h.y===y&&h.champ!=null&&(t===undefined||t===h.champ)&&(p.hist||[]).some(r=>r.y===y&&r.lvl==='1군'&&r.t===h.champ))L.push('우승'); return L; }
/* cafe 12-02 aging notes for a season row: a skill that collapsed the winter before, the arrival medical for an overseas veteran */
function pfAgeTags(p,r){ const T=[]; for(const e of (p.agCl||[]))if(e.y+1===r.y)T.push('노쇠: '+agClTxt(e)); const a=p.arrD; if(a&&a.d>=4&&a.tid===r.t&&(a.fy??a.y)===r.y)T.push('입국 후 기량 하락'); return T; }
function pfHistRows(p){ if(!p)return [];
  const cov=impCover(p.hist), H=(p.hist||[]).filter(h=>h&&h.y!=null&&h.src!=='import'&&!cov(h)), rows=[];
  /* history QC 12-17 #3: a stint is a run of the season's rows at one club in record order, so A→B→A keeps three rows like 시즌 자세히 */
  const runs=[], last=new Map(); for(const h of H){ const ys=h.y2?`${h.y}~${h.y2}`:String(h.y), S=histSvc(p,h), ts=String(h.t)+(S?'|'+S.sv+(S.mix?'*':''):''), q=last.get(ys); if(q&&q.ts===ts)q.L.push(h); else { const n={ys,ts,t0:h.t,S,L:[h]}; runs.push(n); last.set(ys,n); } } /* cafe 12-18: a 상무 line is its own stint (club cell 상무) */
  for(const {ys,t0,S,L} of runs){ const t=t0==null?null:+t0, multi=ys.includes('~'), y=parseInt(ys,10);
    const one=L.filter(h=>h.lvl==='1군'), two=L.filter(h=>h.lvl==='퓨처스');
    const pick=one.length?one:two.length?two:L; const tot=Object.assign({},p.isP?ZP:ZB); for(const h of pick)addTo(tot,h); let war=0; try{ war=sum(pick.map(h=>warPub(h,p))); }catch(e){}
    rows.push({y,yl:multi?`${y}~${String(ys.split('~')[1]).slice(2)}`:String(y),t,lg:one.length?'1군':two.length?'2군':(pick[0]&&pick[0].lvl)||'-',h:tot,war,kbo:1,g2:sum(two.map(h=>h.g||0)),...(S?{[S.mix?'svm':'sv']:S.sv}:{})}); }
  try{ for(const h of ovsStatRows(p,1)){ const lv=ovsLvlL(h.lvl), club=ovsClubNm(h)||''; rows.push({y:+h.y,yl:String(h.y),t:null,club:club||lv,lg:lv,h,war:null,ovs:1,...(h.live?{live:1}:{})}); } }catch(e){} /* 12-17: the overseas season in progress too (진행 중) */
  if(p.prev&&!p.fkbo){ const y=p.ovpY?+p.ovpY:(H.length?Math.min(...H.map(h=>+h.y))-1:G.year-1); if(!rows.some(r=>r.ovs&&r.y===y))rows.push({y,yl:String(y),t:null,club:p.prev.c||p.prev.club||'이전 소속',lg:p.prev.lvl||'해외 리그',h:lineFill(ovpFill(Object.assign({},fCandPitLine(p,p.prev)),!!p.isP),!!p.isP,lineKey(p.id,Object.assign({},p.prev,{y}))),war:null,ovs:1,prevL:1}); } /* stat-lines 12-16: starts/decisions a rating-drawn line lacks */
  const MY=pfMilYears(p); if(MY&&String(MY.unit)!=='상무')for(let y=MY.y0;y<=Math.min(MY.y1,G.year);y++)if(!rows.some(r=>r.y===y&&r.kbo&&r.h&&(r.h.g||0)>0))rows.push({y,yl:String(y),t:null,club:'군 복무',lg:MY.unit||'현역',h:null,war:null,mil:1});
  if(p.team!=null&&!(p.joinY>G.year)&&!rows.some(r=>r.y===G.year&&r.t===p.team))rows.push({y:G.year,yl:String(G.year),t:p.team,lg:p.e1?'1군':'2군',h:null,war:null,kbo:1,now:1});
  /* retired QC 12-18 #3: a season played only in the postseason (debut in the fall) still gets a row, so its 시즌 자세히 opens */
  for(const yk in (p.psY||{})){ const y=+yk, ps=p.psY[yk], n=o=>o&&typeof o==='object'?(o.g||0)+(o.pa||0)+(o.outs||0):0; if(!Number.isInteger(y)||!ps||typeof ps!=='object'||!(n(ps)+n(ps.tw)))continue; if(rows.some(r=>r.kbo&&r.y===y)||(p.hist||[]).some(h=>h&&h.src==='import'&&h.y===y&&!h.y2))continue; rows.push({y,yl:String(y),t:ps.t??null,lg:'가을야구',h:null,war:null,kbo:1,psOnly:1}); }
  /* stints: oldest first, a new stint starts when the club changes */
  // A season only played on the archived other side must still have an entry point.
  // Its statistics belong in the side's detail table, not under the primary role's columns or totals.
  if(p.arch?.tw&&!p.twV&&typeof twOther==='function'){
    const q=twOther(p,true);
    if(q)for(const y of new Set(q.hist.filter(h=>h&&!h.y2&&Number.isInteger(h.y)).map(h=>h.y))){
      if(rows.some(r=>r.kbo&&r.y===y)||(p.hist||[]).some(h=>h&&h.src==='import'&&h.y===y&&!h.y2))continue;
      const L=pfSeasonHist(q,y), h=L.find(r=>(r.lvl||'1군')==='1군')||L[0];
      if(h){ const S=histSvc(p,h); rows.push({y,yl:String(y),t:h.t??null,lg:(h.lvl||'1군')==='1군'?'1군':'2군',h:null,war:null,kbo:1,...(S?{[S.mix?'svm':'sv']:S.sv}:{})}); }
    }
  }
  rows.sort((a,b)=>a.y-b.y||(a.kbo?1:0)-(b.kbo?1:0)); let prev=null, prevR=null, firstKbo=true;
  for(const r of rows){ const key=r.kbo?'k'+r.t+(r.sv?'|'+r.sv:''):r.mil?'mil':'o'+r.club;
    if(key!==prev){ if(r.kbo&&r.sv){ r.how={k:`${r.sv} 입대`,note:`${r.sv} 복무`}; firstKbo=false; } /* cafe 12-18 */ else if(r.kbo&&prevR&&prevR.sv&&prevR.t===r.t){ r.how={k:'전역 복귀',note:''}; firstKbo=false; } else if(r.kbo){ r.how=pfJoin(p,r.t,r.y,firstKbo&&!rows.some(x=>x.ovs&&x.y<r.y)); if(prevR&&prevR.ovs&&r.how.k==='이적'&&!p.foreign)r.how={k:'해외 복귀',note:''}; firstKbo=false; } /* QC 12-17 #5: only the stint right after an overseas one */
      else if(r.mil)r.how={k:MY&&MY.unit==='상무'?'상무 입대':'군 복무',note:MY?`${MY.unit||'현역'} 복무`:''};
      else if(r.prevL)r.how={k:'이전 소속',note:''};
      else { const m=(G.moves||[]).find(m=>m.pid===p.id&&m.t==='해외 진출'&&(m.y===r.y||m.y===r.y-1)); r.how={k:m?'해외 진출':'해외 리그',note:m?m.note:''}; } }
    if(r.kbo)r.ag=pfAgeTags(p,r); if(key!==prev)prevR=r; prev=key; }
  /* card QC 12-17: own awards on the season's last row (1군 first), 우승 on the champion club's last row of that season, 1군 first (A→B→A has two A rows) */
  /* retired QC 12-18 #4: roster-file rows join before awards are placed, so a season that only has the file line keeps its awards */
  for(const h of p.hist||[])if(h.src==='import')rows.push({y:h.y,yl:h.y2?'시작 전 통산':String(h.y),t:h.t,
    lg:h.lvl==='퓨처스'?'2군':h.lvl||'1군',h,war:null,kbo:1,imported:true});
  for(const r of rows){ if(!r.kbo||(r.imported&&r.yl==='시작 전 통산')){ r.aw=[]; continue; } const Y=rows.filter(x=>x.kbo&&x.y===r.y), Y1=Y.filter(x=>x.lg==='1군'), YT=Y.filter(x=>x.t===r.t), YT1=YT.filter(x=>x.lg==='1군'), lastT=(YT1.length?YT1:YT).slice(-1)[0]===r; r.aw=pfAwardsY(p,r.y,lastT?r.t:null,(Y1.length?Y1:Y).slice(-1)[0]===r); }
  return rows.sort((a,b)=>b.y-a.y||(b.kbo?1:0)-(a.kbo?1:0)||(b.now?1:0)-(a.now?1:0)); }
/* one season, every part (regular season 1군/2군 by club, postseason, national team, overseas) for the detail box under the table */
/* history QC 12-17 #2: the season's league lines by the 역사 table's rule (a roster-file line replaces the game line of its season and level) */
function pfSeasonHist(q,y){ const cov=impCover(q.hist); return (q.hist||[]).filter(h=>h&&h.y===y&&!h.y2&&(h.src==='import'||!cov(h))); }
function pfSeasonParts(p,y){ const L=[], reg=(q,isP)=>{ for(const h of pfSeasonHist(q,y)){ const S=histSvc(p,h); L.push({k:(h.lvl||'1군')==='1군'?'정규시즌':'2군(퓨처스)',t:h.t,...(S?{[S.mix?'svm':'sv']:S.sv}:{}),h,isP,war:h.src==='import'?null:(()=>{ try{ return warPub(h,q); }catch(e){ return null; } })()}); } };
  reg(p,!!p.isP);
  /* QC 12-17 #1: postseason batting and pitching by side, as 기록 → 포스트시즌 reads them (a two-way row keeps the other side in .tw) */
  const ps=p.psY&&p.psY[y], side=isP=>ps&&typeof ps==='object'?(ps.isP==null?(isP===!!p.isP?ps:null):psSide(ps,isP)):null, has=o=>o&&((o.pa||0)+(o.outs||0)+(o.g||0));
  const pm=side(!!p.isP); if(has(pm))L.push({k:'포스트시즌',t:ps.t??null,h:pm,isP:!!p.isP,war:null});
  let q=null; try{ q=!p.twV&&(p.tw||p.arch?.tw)&&typeof twOther==='function'?twOther(p,true):null; }catch(e){ q=null; } if(q)reg(q,!p.isP);
  const po=side(!p.isP); if(has(po))L.push({k:'포스트시즌',t:ps.t??null,h:po,isP:!p.isP,war:null});
  const ev=((p.ntcr&&p.ntcr.ev)||[]).filter(e=>String(e).startsWith(String(y)));
  if(ev.length)L.push({k:'국가대표',t:null,h:null,ev:ev.map(e=>String(e).slice(5))});
  try{ for(const h of ovsStatRows(p,1))if(+h.y===y)L.push({k:ovsLvlL(h.lvl),t:null,club:ovsClubNm(h)||'',h,war:null}); }catch(e){}
  return L; }
/* ---------- headline verdict ---------- */
function pfLevel(c,p){ const n=p.isP?'투수':'타자'; return c>=60?`리그 정상급 ${n}`:c>=56?`팀의 핵심 ${n}`:c>=52?`1군 주전급 ${n}`:c>=48?'1군 백업':c>=44?'1군과 2군을 오가는 선수':'2군 선수'; }
function pfVerdict(p,rp){ if(!p)return {t:'',c:''}; try{ rp=rp||scoutReport(p); }catch(e){ rp=null; }
  const c=rp&&typeof rp.cur==='number'&&isFinite(rp.cur)?rp.cur:null;
  if(p.prospect){ const T=rp&&rp.ofp!=null?potTierP(rp,p):null; return {t:T?`드래프트 대상 · ${T.s} 평가의 아마추어 유망주`:'드래프트 대상 아마추어 선수',c:''}; }
  if(c==null)return {t:'평가 자료가 부족한 선수',c:''};
  const pv=rp.ofp!=null?potVal(rp):null, gap=pv!=null?pv-c:0, T=pv!=null?potTierP(rp,p):null, lv=pfLevel(c,p);
  let t, cl='';
  if(p.age<=24&&gap>=3){ const s=T?({6:'국가대표급',5:'간판급',4:'주전',3:'1군'})[T.n]||'':''; t=`성장 중인 ${s?s+' ':''}유망주`; cl='good'; }
  else if(p.age<=27&&gap>=3){ t=`아직 클 여지가 있는 ${lv}`; cl='good'; }
  else if(p.age>=33||(p.age>=31&&c<52)){ t=`전성기가 지난 ${lv}`; cl=c>=52?'':'warn'; }
  else if(p.age>=28){ t=`전성기의 ${lv}`; cl=c>=56?'good':''; }
  else t=`${pfPick('vy',p,['자리를 잡아 가는','젊은'])} ${lv}`;
  if(p.foreign)t='외국인 · '+t;
  if(p.injOut>=60)t+=' · 장기 부상 중', cl='bad';
  return {t,c:cl}; }
/* ---------- biography ---------- */
function pfStatTxt(p,h,war){ if(!h)return ''; if(p.isP){ const r=pRate(h); return `${h.outs?'평균자책점 '+r.era.toFixed(2)+' · ':''}${h.w||0}승 ${h.l||0}패${h.sv?` ${h.sv}세이브`:''}${h.hld?` ${h.hld}홀드`:''}${war!=null?` · WAR ${war.toFixed(1)}`:''}`; }
  const r=bRate(h); return `타율 ${fmt3(r.avg)} · ${h.hr||0}홈런 · ${h.rbi||0}타점${war!=null?` · WAR ${war.toFixed(1)}`:''}`; }
function pfBio(p){ if(!p)return []; const out=[], nm=p.name, add=(k,t)=>{ if(t)out.push({k,t}); };
  const pre0=p.foreign?null:proPre(p,G.year), R=pfHistRows(p), K=R.filter(r=>r.kbo&&!r.now&&!r.psOnly).sort((a,b)=>a.y-b.y), pos=p.isP?(String(posLabel(p)).includes('선발')?'선발 투수':String(posLabel(p)).includes('불펜')||String(posLabel(p)).includes('마무리')?'불펜 투수':'투수'):`${posLabel(p)} 타자`.replace('타자 타자','타자');
  /* origin */
  if(p.foreign)add('origin',`${nm}${pfJ(nm,'은','는')} ${p.nat||'해외'} 출신의 외국인 ${pos}다.${p.prev&&p.prev.lvl?` 한국에 오기 전에는 ${p.prev.lvl}에서 뛰었다.`:''}`);
  else { let home=''; try{ home=areaOf(p)||p.region||''; }catch(e){ home=p.region||''; } const sch=p.school||'';
    add('origin',pfPick('o',p,[`${nm}${pfJ(nm,'은','는')} ${home?home+' 출신의 ':''}${pos}다.${sch?` ${sch}${pfJ(sch,'을','를')} ${p.college?'거쳐 대학을 졸업했다':'졸업했다'}.`:''}`,`${home?home+'에서 나고 자란 ':''}${nm}${pfJ(nm,'은','는')} ${sch?sch+'에서 야구를 익힌 ':''}${pos}다.${p.college?' 대학을 마치고 프로에 왔다.':''}`])); }
  /* entry */
  if(p.prospect)add('entry',`아직 프로 구단에 입단하지 않은 아마추어 선수로, ${G.year}년 신인 드래프트를 앞두고 있다.`);
  else if(p.draft&&p.draft.tid!=null&&G.teams[p.draft.tid])add('entry',`${p.draft.y}년 신인 드래프트에서 ${tname(p.draft.tid)}의 ${dpkTxt(p.draft)} 지명을 받아 프로에 입단했다.`);
  else if(pre0&&pre0.svc>=1&&!pre0.data)add('entry',`${pre0.S}년 이전부터 1군 무대에서 뛰었다(${pre0.S}년 전 1군 등록 ${pre0.svc}시즌).`); /* cafe 12-18: an imported regular has no recorded start, only his registered seasons */
  else if(p.dev)add('entry',`육성선수로 프로 유니폼을 입었다.`);
  else if(K.length)add('entry',`${K[0].y}년 ${tname(K[0].t)} 유니폼을 입고 ${p.foreign?'한국 무대에 데뷔했다':'프로 생활을 시작했다'}.`);
  const one=K.filter(r=>r.lg==='1군');
  if(one.length&&!p.foreign&&pre0&&pre0.svc>=1&&!pre0.data&&one[0].y>=pre0.S)add('debut',`${pre0.S}년부터 1군에서 ${new Set(one.map(r=>r.y)).size}시즌을 더 뛰었다.`); /* cafe 12-18: the first recorded season is not his 1군 debut */
  else if(one.length&&!p.foreign){ const d=(p.story||[]).find(s=>s.k==='debut'); add('debut',`1군 무대는 ${one[0].y}년에 처음 밟았다${d?`(${String(d.t).replace(/[.]$/,'')})`:''}. 지금까지 1군에서 ${new Set(one.map(r=>r.y)).size}시즌을 뛰었다.`); }
  else if(!one.length&&K.length&&!p.prospect&&!(pre0&&pre0.svc>=1))add('debut',`아직 1군 기록은 없고 2군에서 기회를 기다리고 있다.`);
  /* notable seasons + milestones */
  if(one.length>=2){ const b=[...one].sort((a,b)=>(b.war||0)-(a.war||0)||b.y-a.y)[0]; if((b.war||0)>=1.5)add('peak',pfPick('pk',p,[`가장 빛난 시즌은 ${b.y}년이다. ${tshort(b.t,b.y)}에서 ${pfStatTxt(p,b.h,b.war)}의 성적을 남겼다.`,`${b.y}년이 커리어 최고의 해로 꼽힌다(${pfStatTxt(p,b.h,b.war)}).`])); }
  const mi=(p.feats||[]).filter(x=>x.k==='mile').slice(-3), fe=(p.feats||[]).filter(x=>x.k!=='mile'&&x.k!=='ovs').slice(-2);
  if(mi.length||fe.length)add('mile',`${mi.length?`${mi.map(x=>`${x.y}년 ${x.txt}`).join(', ')}의 이정표를 세웠다.`:''}${fe.length?`${mi.length?' ':''}${fe.map(x=>`${x.y}년 ${FEATK[x.k]||x.txt}`).join(', ')} 같은 대기록도 있다.`:''}`);
  /* transfers */
  const st=[]; for(const r of K)if(r.how&&!st.some(s=>s.t===r.t&&s.y===r.y))st.push({y:r.y,t:r.t,k:r.how.k}); const mv=st.slice(1);
  const ovs=R.filter(r=>r.ovs&&!r.prevL);
  if(mv.length)add('move',`${mv.slice(-4).map(s=>`${s.y}년 ${s.k}${s.k==='이적'?'으로':pfJ(s.k,'으로','로')} ${tname(s.t)}`).join(', ')}에 합류했다.${mv.length>4?` 모두 ${new Set(st.map(s=>s.t)).size}개 구단을 거쳤다.`:''}`);
  else if(K.length&&new Set(K.map(r=>r.y)).size>=5&&!p.foreign)add('move',`한 번도 팀을 옮기지 않은 ${tshort(K[0].t)}의 원클럽맨이다.`);
  if(ovs.length){ const ys=[...new Set(ovs.map(r=>r.y))].sort((a,b)=>a-b); add('abroad',`${ys[0]}${ys.length>1?`~${ys[ys.length-1]}`:''}년에는 해외 무대(${[...new Set(ovs.map(r=>r.lg))].join('·')})에서 뛰었다.`); }
  /* national team */
  const ev=(p.ntcr&&p.ntcr.ev)||[]; if(ev.length)add('nt',`국가대표로 ${ev.slice(-3).join(', ')}${ev.length>3?` 등 ${ev.length}개 대회`:''}에 나섰다.`);
  /* awards + rings */
  const cnt={}; for(const a of p.aw||[]){ const l=String(a).slice(5); cnt[l]=(cnt[l]||0)+1; }
  const rings=(G.history||[]).filter(h=>h.champ!=null&&(p.hist||[]).some(r=>r.y===h.y&&r.lvl==='1군'&&r.t===h.champ)).map(h=>h.y);
  const AL=Object.entries(cnt).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)).slice(0,4).map(([l,n])=>`${l}${n>1?` ${n}회`:''}`);
  if(AL.length||rings.length)add('award',`${AL.length?`수상 경력은 ${AL.join(', ')}${Object.keys(cnt).length>4?' 등':''}이다.`:''}${rings.length?`${AL.length?' ':''}우승 반지는 ${rings.length}개(${rings.join(', ')})를 끼었다.`:''}`);
  /* injuries + military */
  const big=(p.injHist||[]).filter(i=>(i.days||0)>=60), MY=pfMilYears(p); let im='';
  if(big.length){ const w=[...big].sort((a,b)=>(b.days||0)-(a.days||0))[0]; let n=''; try{ n=w.k?injName(w.k):''; }catch(e){} im+=`${big.length>1?`큰 부상을 ${big.length}번 겪었고, `:''}${w.y}년${n?' '+n+'(으)로':''} ${w.days}일을 쉰 것이 가장 길었다.`; }
  if(p.injOut>0){ let n=''; try{ n=injNow(p); }catch(e){} im+=`${im?' ':''}지금은 ${n||'부상'}으로 재활 중이다.`; }
  if(MY)im+=`${im?' ':''}${MY.y0}${MY.y1>MY.y0?`~${MY.y1}`:''}년 ${MY.unit||'현역'}${MY.now?'에서 군 복무 중이다':'에서 병역을 마쳤다'}.`; else if(p.mil&&p.mil.exempt)im+=`${im?' ':''}국제대회 성적으로 병역 특례를 받았다.`;
  add('body',im);
  /* reputation now */
  if(p.retY!=null)add('now',`${p.retY}년 유니폼을 벗었다.`);
  else if(!p.prospect){ const v=pfVerdict(p); let fr=''; try{ fr=p.team!=null&&isFranchise(p)?` ${tshort(p.team)}의 프랜차이즈 스타이기도 하다.`:''; }catch(e){} add('now',`지금은 ${v.t.replace(/^외국인 · /,'')}${pfJ(v.t,'으로','로')} 평가받는다.${fr}`); }
  if(p.retY!=null||p.arch)add('arch','은퇴 후 기록 보관: 선수 기록과 수상 이력은 구단 연대기와 OB 명단에 남아 있다.');
  return out; }
/* ---------- squad hierarchy ---------- */
function pfSquad(tid){ return playersOf(tid).filter(q=>!q.prospect&&!(q.joinY>G.year)); }
function pfInfl(q,tid){ let k=null; try{ k=sqOf(q); }catch(e){} const st={key:6,reg:4,rot:2,bak:0,pro:-1}[k]??0; let ten=0; try{ ten=teamTenure(q,tid).n; }catch(e){} let fr=0; try{ fr=isFranchise(q)?3:0; }catch(e){}
  return leadOf(q).cha*.8+Math.min(ten,8)+st+(q.age>=32?3:q.age>=28?1.5:0)+((q.sal||0)>=1000?3:(q.sal||0)>=500?1.5:0)+fr-(q.foreign?1:0); }
function pfHier(tid){ const L=pfSquad(tid), M=new Map(); let lead=[]; try{ lead=teamLeaders(tid).filter(q=>L.includes(q)); }catch(e){}
  for(const q of lead)M.set(q.id,0);
  const rest=L.filter(q=>!M.has(q.id)).map(q=>({q,v:pfInfl(q,tid)})).sort((a,b)=>b.v-a.v||a.q.id-b.q.id);
  rest.forEach((x,i)=>M.set(x.q.id,i<4?1:i<12?2:3)); return M; }
/* ---------- satisfaction cells ---------- */
const PF_SAT_K={trn:['clim','dorm','mentor','fdr'],pay:['sal','hold','ext','cprom','title'],club:['ev','list','keep','iv','churn','rumor','pdw','champ','talk:care','talk:praise','talk:push','talk:ctr'],mgr:['mgr','use','mpick','mreq','pos','role','talk:promise','talk:fut']};
function pfSatW(v){ return v>=2?['매우 만족','good']:v>=.5?['만족','good']:v>-.5?['보통','']:v>-2?['아쉬움','warn']:['불만','bad']; }
function pfMorSum(p,keys){ let v=0; const P=p.morP||{};
  for(const [d,k,x] of p.morL||[])if(G.day-d<=MOR_KEEP&&keys.includes(k))v+=x||0;
  for(const k in p.morW||{}){ const [d,x]=p.morW[k]; if(G.day-d<=8&&keys.includes(k))v+=x||0; }
  return v+(keys===PF_SAT_K.trn?(P.hc||0):keys===PF_SAT_K.club?(P.res||0)+(P.chem||0)+(P.cap||0):0); }
function pfPromises(p){ const L=[]; if(p.promise&&p.promise.until>=G.day)L.push(playPromKept(p)?'출전 기회(지킴)':'출전 기회');
  const C=p.cprom; if(C&&C.tid===p.team)for(const x of C.L||[])if(x.y0<=G.year&&x.y1>=G.year){ try{ L.push(cpromLab(p,x)); }catch(e){} }
  if(sqFixOk(p))L.push(`${SQ_L[p.sqFix.k]} 보장`); if(p.postPromise>=G.year&&p.postPromiseT===p.team)L.push('포스팅 허용'); return L; }
function pfSat(p){ initPers(p); const g=p.grv||{}, m=p.mor??60, o={};
  o.prom=pfPromises(p); o.mor=[moodLabel(m),moodClass(m)];
  o.trn=p.boy>G.day?['훈련 거부','bad']:pfSatW(pfMorSum(p,PF_SAT_K.trn));
  o.pay=p.hold?['미계약','bad']:(g.sal||0)>=4?['불만','bad']:pfSatW(pfMorSum(p,PF_SAT_K.pay)-((g.sal||0)>=2?1:0));
  o.club=(p.treq&&!p.treq.done)?['이적 요청','bad']:pfSatW(pfMorSum(p,PF_SAT_K.club)-((g.prom||0)>=4?1.5:0));
  o.mgr=pfSatW(pfMorSum(p,PF_SAT_K.mgr)-((g.crit||0)>=4?1.5:0)-((g.demo||0)>=4?1:0));
  let pt=null; const per=period(), live=per==='season'||per==='post';
  if(p.injOut>0)pt=['부상','']; else if(milServing(p))pt=['군 복무','']; else { let I=null; try{ I=sqInfo(p); }catch(e){} const S=I&&I.share!=null?I.sat:null; /* rebuild 11-27: the same playing-time satisfaction as the squad 출전 시간 view (sqSat) */
    if(S)pt=[S.l,S.c];
    else if(live){ const s=oppSat(p); pt=s?[s.lv==='기다리는 중'?'약속 대기':s.lv,s.lv==='만족'?'good':s.lv==='불만'?'bad':s.lv==='아쉬움'?'warn':'']:['보통','']; }
    else pt=['비시즌','']; if(((g.pt||0)>=4||(g.up||0)>=4)&&pt[1]!=='bad')pt=['불만','warn']; }
  o.pt=pt; let gr=0; try{ gr=sqGrade(p); }catch(e){} o.all=[sqGradeL(p),SQ_GC[gr]||'']; o.g=gr; return o; }
