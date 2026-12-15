/* ---------- 해외 리그(MLB·트리플A·NPB, 기타 CPBL·멕시코리그): KBO 출신 해외파 · 순위 · 역대 우승 · 진출 기록 ----------
   경기를 돌리지 않는 가벼운 리그(35a_ovs_league). 화면은 읽기만 한다(만들기는 날짜 진행 때) */
const ovsAwPills=(L,lg)=>(L&&L.aw||[]).map(k=>`<span class="pill warn">${esc(ovsAwNm(k,lg))}</span>`).join(' ');
function ovlView(){ if(!G.ovl||OVL_LGS.some(l=>!G.ovl[l]))return csec('해외 리그','<p class="small muted">날짜를 진행하면 해외 리그 기록을 불러옵니다.</p>');
  { const I=UI.it=UI.it||{}, o=I.ovlv; if(['MLB','AAA','NPB'].includes(o)){ I.ovlv='stand'; I.ovls=o; } else if(o==='etc'){ I.ovlv='stand'; I.ovls=I.ovle==='LMB'?'LMB':'CPBL'; } else if(o==='champ'){ I.ovlv='stand'; I.ovlh='hist'; } } /* 예전 탭(리그별 5개·역대 우승) → 리그별 한 탭(해외 리그 허브 11-21) */
  const t=inTabs('ovlv',[['stand','리그별'],['world','세계 선수'],['top','주목 선수'],['alum','국내 리그 출신'],['moves','진출 기록']],'stand');
  if(t.cur==='stand')return t.bar+ovlHubView();
  if(t.cur==='avail'){ UI.it.ovlv='stand'; return t.bar+ovlHubView(); } /* 영입 가능 선수 탭은 스카우트 > 영입 집중으로 합침(owner 12-01) */
  if(t.cur==='top')return t.bar+ovlTopView();
  if(t.cur==='world')return t.bar+ovlWorldView(); /* 세계척도 P2·P3: 해외 구단 주목 선수(16d_world_view) */
  if(t.cur==='moves')return t.bar+abroadView();
  return t.bar+ovlAlumView(); }
/* 해외 리그 허브(사용자 11-21): 리그를 고르고 순위·주요 선수·기록 순위·우승 역대. 경기를 새로 돌리지 않고 있는 기록(G.ovl·해외파·후보·세계 주목 선수)만 읽는다 */
const OVL_TABS=[['MLB',lgName('MLB')],['AAA','트리플A'],['NPB',lgName('NPB')],['CPBL',lgName('CPBL')],['LMB','멕시코리그']];
function ovlHubView(){ const e=inTabs('ovls',OVL_TABS,'MLB'), lg=e.cur, s=inTabs('ovlh',[['stand','순위'],['games','경기 결과'],['ps','포스트시즌'],['clubs','구단·선수단'],['pl','주요 선수'],['rec','기록 순위'],['hist','우승·역대']],'stand');
  return e.bar+ovlHubHead(lg)+s.bar+(s.cur==='games'?ovlGamesView(lg):s.cur==='ps'?ovlBracketView(lg):s.cur==='clubs'?ovlClubsView(lg):s.cur==='pl'?ovlPlView(lg):s.cur==='rec'?ovlRecView(lg):s.cur==='hist'?ovlHistView(lg):ovlStandView(lg)); }
function ovlHubHead(lg){ const L=G.ovl[lg], y=G.year, fr=ovlFrac(y), h=(L.h||[])[0], nA=new Set(Object.values(ovlAlumMap(lg,y)).flat().map(a=>a.id)).size;
  const st=L.cur&&L.cur.y===y?(fr>0?`${y} 시즌 ${fr<1?`진행 중 ${Math.round(fr*100)}%`:'정규시즌 끝'}`:`${y} 시즌 개막 전`):`${y} 시즌`;
  return `<p class="small ovh-hd"><b>${esc(OVL_LBL[lg])}</b> ${OVL_C[lg].length}개 구단 · 팀당 ${OVL_G[lg]}경기 · 리그 명성 ${lgFame(lg)}${hiI('리그 명성(0~100): '+lgFameTxt()+'. 명성이 높은 리그의 선수일수록 낮은 리그로 옮기기를 꺼립니다.')} · ${st}${ovsPlateOn(lg,y)?' · 경기 누적 기록':''}${h?` · ${h.y} 우승 ${esc(ovlNm(lg,h.ch))}`:''} · 국내 리그 출신 ${nA}명${hiI(OVL_HELP[lg]||'')}</p>`; }
/* 선수 이름·나이(주목 선수·리그 허브 공통). r.pool 해외 후보군 · r.wps 세계 주목 선수 · r.abr 해외파 · 그 밖은 외국인 시장 선수 */
function ovlWho(r){ if(r.pool||r.wps)return {av:{id:r.id,name:r.name,age:r.age,isP:r.isP,foreign:'용병'},age:r.age}; if(!r.abr){ const p=G.players[r.id]; return {av:p,age:p.age}; } const a=(G.abroad||[]).find(z=>String(z.id)===String(r.id))||{}; let pj=null; try{ pj=a.pj?JSON.parse(a.pj):null; }catch(e){}
  const av=G.players[a.id]||pj||{id:a.id,name:a.name,age:a.age,isP:a.isP,foreign:a.foreign}; return {av,age:a.foreign?a.age+(G.year-a.y):av.age}; }
const ovlLnk=r=>`<button class="lnk" data-a="ovlPlayer" data-v="${esc(String(r.id))}">${esc(r.name)}</button>`;
function ovlClubsView(lg){const counts=Object.fromEntries(OVL_C[lg].map((_,c)=>[c,ovClubPlayers(lg,c,G.year).length]));return ovlFreeView(lg)+csec(`${esc(OVL_LBL[lg])} 구단·선수단`,`<p class="small muted">구단을 선택하면 전체 선수단과 공개 시즌 기록을 볼 수 있습니다. 능력은 스카우트가 파악한 범위로 표시합니다. 직접 보고 관찰 명단에 올린 선수는 스카우트 > 영입 집중에 함께 나옵니다. <button class="lnk" data-a="rfOpen" data-v="1">영입 집중 열기 ›</button></p><div class="ov-club-browser">${OVL_C[lg].map((c,i)=>{const r=ovlTeamRec(lg,i,G.year);return `<button class="ov-club-entry" data-a="ovlClub" data-v="${lg}:${i}"><b>${ovBadge(lg,i,28)}${esc(ovlNm(lg,i))}</b><span>${r?`${r.dn} · ${r.rk}위 · ${r.w}승 ${r.l}패`:esc(OVL_LBL[lg])}</span><small>선수단 ${counts[i]||0}명 · 선수 보기 →</small></button>`;}).join('')}</div>`);}
/* 영입 가능 선수(owner 12-01, 카페 응애박 "해외리그 선수 일일이 물어봐야 하나"): 모든 해외 리그 공개 선수를 한 표에서, 스카우트가 조사한 선수 위주로 거른다.
   상태는 문의 판정(ovqRosterWhy)과 같은 기준: FA, 원 구단 방출 동의 기간(ovrOpportunityActive), 그 밖은 불가 사유. 화면은 읽기만 한다(난수·상태 변경 없음) */
const OVAV_LG=[['all','전체'],['MLB',lgName('MLB')],['AAA','트리플A'],['NPB',lgName('NPB')],['CPBL',lgName('CPBL')],['LMB','멕시코리그']];
function ovAvF(){ const f=UI.ovAv=UI.ovAv||{}; for(const [k,v] of Object.entries({lg:'all',kind:'all',st:'open',sc:0,will:0}))if(f[k]==null)f[k]=v; return f; }
function ovlAvailView(){ const f=ovAvF(), seg=(k,opts)=>`<div class="seg" role="group">${opts.map(([v,l])=>`<button type="button" data-a="ovAv" data-v="${k}:${v}" class="${String(f[k])===String(v)?'on':''}" aria-pressed="${String(f[k])===String(v)}">${l}</button>`).join('')}</div>`;
  let pool=ovPublicRows().filter(e=>e.lg&&OVL_C[e.lg]&&(f.lg==='all'||e.lg===f.lg)&&(f.kind==='all'||!!e.P===(f.kind==='P')));
  const rows=[]; let hidden=0;
  for(const e of pool){ let why=''; try{ why=ovqRosterWhy(e); }catch(x){ why='확인할 수 없습니다.'; } const fa=!!(e.fa||(e.ct&&e.ct.y<=0)), rel=!fa&&!why&&ovrOpportunityActive(e);
    if(f.st==='open'&&why)continue; if(f.st==='fa'&&!fa)continue; if(f.st==='rel'&&!rel)continue; /* cafe 12-03 다다고: overseas clubs' transfer-review windows in one place */
    const q=ovClubRosterPerson({id:e.i,name:e.n,pos:wpsPos(e),isP:!!e.P,age:e.a},G.year); if(f.sc&&!q.S?.overall){ hidden++; continue; } if(f.will&&!(q.W&&q.W.v>=f.will))continue;
    rows.push({e,q,why,fa,rel}); }
  const hi=r=>r.q.S?.overall?.hi??-1; rows.sort((a,b)=>Number(!!a.why)-Number(!!b.why)||Number(!a.q.S?.overall)-Number(!b.q.S?.overall)||hi(b)-hi(a)||(b.q.W?.v||0)-(a.q.W?.v||0)); const N=80, shown=rows.slice(0,N);
  const st=r=>r.fa?'<span class="pill acc">FA</span>':r.rel?`<span class="pill good">이적 검토 · ${dmd(r.e.kop.end)}까지</span>`:r.why?`<span class="pill warn" title="${esc(r.why)}">불가</span>`:'<span class="pill">문의 가능</span>';
  const ask=r=>{ if(r.why)return '<span class="muted">—</span>'; try{ return usdT(ovqRosterQuote(r.e)); }catch(x){ return '<span class="muted">—</span>'; } };
  const row=r=>`<tr data-ov-player="${esc(String(r.e.i))}"><td>${ovClubRosterName(r.q)}</td><td>${ovqTeamBtn(r.e.lg,r.e.c,ovlNm(r.e.lg,r.e.c))} <span class="small muted">${esc(OVL_LBL[r.e.lg]||'')}</span></td><td><span class="pp">${esc(r.q.pos||'—')}</span></td><td>${Number.isFinite(r.e.a)?r.e.a:'—'}</td><td>${r.q.S?.overall?`<span class="ov-public-rating">${r.q.S.overall.lo}~${r.q.S.overall.hi}</span>`:'<span class="muted">미조사</span>'}</td><td class="ov-will-cell">${r.q.W?`<span class="pill ${r.q.W.cls}" title="${esc(kboWillTxt(r.q.W))}">${esc(r.q.W.l)} ${r.q.W.v}</span>`:'<span class="muted">—</span>'}</td><td>${st(r)}</td><td>${ask(r)}</td></tr>`;
  const filt=`<div class="ov-roster-filters ov-public-filters">${seg('lg',OVAV_LG)}${seg('kind',[['all','전체'],['B','타자'],['P','투수']])}${seg('st',[['open','지금 문의 가능'],['fa','FA만'],['rel','이적 검토 중'],['all','전체']])}${seg('will',[[0,'한국행 전체'],[30,'반반 이상'],[50,'긍정적 이상']])}${seg('sc',[[0,'조사 안 된 선수 포함'],[1,'스카우트 조사 선수만']])}</div>`;
  const body=shown.length?`<div class="ov-roster-scroll ov-public-scroll" role="region" tabindex="0" aria-label="영입 가능 선수 표"><table class="tbl rt ov-roster-table ov-public-table"><thead><tr><th scope="col">선수</th><th scope="col">소속</th><th scope="col">포지션</th><th scope="col">나이</th><th scope="col">종합 추정</th><th scope="col">한국행</th><th scope="col">상태</th><th scope="col">예상 요구</th></tr></thead><tbody>${shown.map(row).join('')}</tbody></table></div>`:'<p class="small muted">조건에 맞는 선수가 없습니다.</p>';
  const note=`<p class="small muted">${rows.length}명${rows.length>N?` 중 종합 추정 상위 ${N}명`:''}${f.sc&&hidden?` · 스카우트가 아직 조사하지 않은 ${hidden}명은 숨김(스카우트 배치판에서 그 리그에 스카우트를 보내면 보입니다)`:''}. 'FA'와 '이적 검토'(원 구단이 기한까지 무상 방출에 동의한 선수)는 이적료 없이 바로 문의할 수 있고, 예상 요구는 한국행 의향을 반영한 금액입니다. 스카우트가 조사한 선수를 먼저 보여 줍니다. 선수를 누르면 문의·관찰 화면으로 갑니다.</p>`;
  return csec('영입 가능 선수 · 해외 리그 전체','<div class="ovav">'+filt+body+note+'</div>'); }
/* 리그 전체 FA·방출 선수 한곳에(카페 12-01 응애박: "해외리그 fa 선수는 일일이 들어가봐야 하나요"). 구단 화면의 'FA·방출만'과 같은 기준(ovClubRosterPerson.free) */
function ovlFreeView(lg){ const L=[]; OVL_C[lg].forEach((_,c)=>{ for(const p of ovClubPlayers(lg,c,G.year)){ const q=ovClubRosterPerson(p,G.year); if(q.free)L.push({q,c}); } });
  const hi=x=>x.q.S?.overall?.hi??-1; L.sort((a,b)=>hi(b)-hi(a)||(b.q.W?.v||0)-(a.q.W?.v||0));
  const row=({q,c})=>`<tr data-ov-player="${esc(String(q.id))}"><td>${ovClubRosterName(q)}</td><td>${ovqTeamBtn(lg,c,ovlNm(lg,c))}</td><td><span class="pp">${esc(q.pos||'—')}</span></td><td>${Number.isFinite(q.displayAge)?q.displayAge:'—'}</td><td>${q.S?.overall?`<span class="ov-public-rating">${q.S.overall.lo}~${q.S.overall.hi}</span>`:'<span class="muted">—</span>'}</td><td class="ov-will-cell"><span class="pill ${q.W.cls}" title="${esc(kboWillTxt(q.W))}">${esc(q.W.l)} ${q.W.v}</span></td></tr>`;
  return csec(`${esc(OVL_LBL[lg])} FA·방출 선수 <em>${L.length}명</em>`,L.length?`<div class="ovav ov-roster-scroll ov-public-scroll" role="region" tabindex="0" aria-label="FA·방출 선수 표"><table class="tbl rt ov-roster-table ov-public-table"><thead><tr><th scope="col">선수</th><th scope="col">소속</th><th scope="col">포지션</th><th scope="col">나이</th><th scope="col">종합 추정</th><th scope="col">한국행</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></div><p class="small muted">계약이 끝났거나 원 구단이 풀어 준 선수입니다. 이적료 없이 데려올 수 있습니다. 종합 추정이 높은 순입니다.</p>`:'<p class="small muted">지금 이 리그에 FA·방출 선수가 없습니다.</p>'); }
/* 경기 결과(owner 12-01 해외 리그 경기 단위, 엔진 35k): 최근 경기일마다 점수·선발투수. 예전 방식 시즌이면 안내만 */
function ovlGamesView(lg){ const L=G.ovl&&G.ovl[lg], gm=L&&L.cur&&L.cur.y===G.year&&L.cur.gm; if(!gm&&!(L&&L.cur&&L.cur.y===G.year))return csec(`${esc(OVL_LBL[lg])} 경기 결과`,'<p class="small muted">이번 시즌 일정을 모두 마쳤습니다. 다음 시즌 개막(3월 27일)부터 다시 경기를 치릅니다.</p>'); if(!gm)return csec(`${esc(OVL_LBL[lg])} 경기 결과`,'<p class="small muted">이 시즌은 예전 방식(시즌 예상 성적)으로 진행 중입니다. 다음 시즌 개막부터 해외 리그도 경기 단위로 치릅니다.</p>');
  const nm=id=>{ if(id==null)return ''; const e=wpsGet(id); return e?e.n:''; }, tm=c=>`<button class="lnk" data-a="ovlClub" data-v="${lg}:${c}">${esc(ovlNm(lg,c))}</button>`;
  const days=gm.last.map(D=>`<div class="ovg-day"><h4>${dstr(D.d)}</h4><div class="ovg-list">${D.g.map(g0=>{ const x=Array.isArray(g0)?{h:g0[0],a:g0[1],rh:g0[2],ra:g0[3],sh:g0[4],sa:g0[5]}:g0, hw=x.rh>x.ra; return `<div class="ovg-g"><span class="${hw?'':'w'}">${tm(x.a)}</span><b class="num">${x.ra} : ${x.rh}</b><span class="${hw?'w':''}">${tm(x.h)}</span><small class="muted">선발 ${esc(nm(x.sa)||'—')} · ${esc(nm(x.sh)||'—')}</small></div>`; }).join('')}</div></div>`).join('');
  const gp=gm.W[0]+gm.Lo[0]; return csec(`${esc(OVL_LBL[lg])} 경기 결과`,(days||'<p class="small muted">아직 경기가 없습니다. 개막(3월 27일)부터 매일 경기를 치릅니다.</p>')+`<p class="small muted">구단당 ${gp}/${OVL_G[lg]}경기. 원정 : 홈 순서이고, 이긴 팀을 밝게 표시합니다. 각 구단의 실제 라인업·선발 로테이션·불펜으로 경기를 치릅니다.</p>`); }
/* 해외 리그 포스트시즌 대진표(owner 12-01, 농구 FM류 대진표 참고): 시즌 마감 때 남긴 시리즈 기록(H.br, 35a ovlPlayRun)을 왼쪽 리그 → 가운데 결승 ← 오른쪽 리그로 */
const OVL_BR={MLB:{n:5,cols:[[0,1],[2,3],[4]],nm:['와일드카드','디비전시리즈','챔피언십시리즈'],side:['AL','NL']},NPB:{n:2,cols:[[0],[1]],nm:['퍼스트 스테이지','파이널 스테이지'],side:OVL_D.NPB},
  LMB:{n:3,cols:[[0,1],[2]],nm:['지구 준결승','지구 결승'],side:['북부','남부']},AAA:{n:1,cols:[[0]],nm:['리그 결승'],side:['IL','PCL']},CPBL:{n:1,cols:[[0]],nm:['플레이오프'],side:['','']}};
function ovlBracketView(lg){ const L=G.ovl&&G.ovl[lg], H=((L&&L.h)||[]).filter(h=>h.br&&h.br.length); const C=OVL_BR[lg];
  if(!H.length)return csec(`${esc(OVL_LBL[lg])} 포스트시즌`,'<p class="small muted">아직 기록된 대진이 없습니다. 이번 시즌을 마치면 포스트시즌 대진표가 남습니다.</p>');
  const ys=H.map(h=>h.y), yt=inTabs('ovlbr'+lg,ys.slice(0,5).map(y=>[String(y),String(y)]),String(ys[0])), h=H.find(x=>String(x.y)===yt.cur)||H[0], br=h.br, fin=br[br.length-1];
  const seed=i=>{ const k=(h.po||[]).indexOf(i); return k>=0?(lg==='CPBL'?k:k%Math.max(1,Math.ceil(h.po.length/2)))+1:''; }; /* CPBL: one table, seeds 1-3 */
  const box=(x0,nm)=>{ const x=Array.isArray(x0)?{a:x0[0],b:x0[1],w:x0[2]?x0[1]:x0[0],s:x0[3]}:x0; if(!x)return '<div class="obr-m empty"></div>'; const [wa,wb]=String(x.s||'').split('-'); const row=(t,won,sc)=>`<div class="obr-t${won?' w':''}"><span><em class="obr-sd">${seed(t)}</em>${esc(ovlNm(lg,t))}</span><b>${sc??''}</b></div>`;
    return `<div class="obr-m">${nm?`<i>${nm}</i>`:''}${row(x.a,x.w===x.a,x.w===x.a?wa:wb)}${row(x.b,x.w===x.b,x.w===x.b?wa:wb)}</div>`; };
  const side=k=>{ const base=C.n*k, single=lg==='CPBL'; if(single&&k===1)return ''; return `<div class="obr-side${k?' r':''}"><h4>${esc(C.side[k]||'')}</h4><div class="obr-cols">${(k?C.cols.slice().reverse():C.cols).map((col,ci)=>{ const ri=k?C.cols.length-1-ci:ci; return `<div class="obr-col"><span class="obr-rn">${esc(C.nm[ri])}</span>${col.map(j=>box(br[base+j])).join('')}</div>`; }).join('')}</div></div>`; };
  const center=`<div class="obr-fin"><span class="eyebrow">${h.y} 챔피언</span><b class="obr-ch">${esc(ovlNm(lg,h.ch))}</b><span class="obr-rn">${esc(OVL_PS[lg])}</span>${box(fin)}</div>`;
  return yt.bar+csec(`${h.y} ${esc(OVL_LBL[lg])} 포스트시즌`,`<div class="obr${lg==='CPBL'?' one':''}">${side(0)}${center}${side(1)}</div><p class="small muted">오른쪽 숫자는 시리즈 승수, 이름 앞 작은 숫자는 시드입니다. 정규시즌 성적과 선수단 전력으로 치른 결과입니다.</p>`); }
/* 리그 한 곳의 기록 선수: ovlTopPool(해외파·외국인 후보·해외 후보군) + 전체 리그 선수단. NPB 2군은 뺀다 */
function ovlLgPool(lg){ const P=ovlTopPool(), K=l=>l==='NPB 2군'?'':ovlKey(l), R=P.R.filter(r=>K(r.lvl)===lg), seen=new Set(R.map(r=>String(r.id)));
  for(const e of [...ovPublicRows(),...(G.ovr?.A||[])]){ if(seen.has(String(e.i)))continue; const l=ovrYearLine(e,P.y,lg,!!P.last); if(!l||K(l.lvl)!==lg)continue;
    seen.add(String(e.i)); R.push({id:e.i,wps:1,name:e.n,isP:!!e.P,pos:wpsPos(e),age:e.a,tag:e.rr?'리그 선수':'세계 주목',lvl:l.lvl,club:l.c!=null?ovlNm(lg,l.c):OVL_LBL[lg],h:l}); }
  return Object.assign({},P,{R}); }
const ovlTagC=t=>t==='KBO 출신'||t==='국내 리그 출신'?'acc':'good';
/* 주요 선수: 타자·투수 카드. 공개 기록 가치(ovsVal) 순 */
function ovlPlView(lg){ const P=ovlLgPool(lg), N=30, C={};
  for(const r of P.R)C[r.tag]=(C[r.tag]||0)+1;
  const side=isP=>{ const L=P.R.filter(r=>r.isP===isP).map(r=>({r,v:ovsVal(r.h,isP)})).sort((a,b)=>b.v-a.v), S=L.slice(0,N);
    const cells=r=>{ const h=r.h; if(isP){ const s=pRate(h); return [h.g||0,ipStr(h.outs||0),h.outs?s.era.toFixed(2):'-',h.so||0,h.outs?s.whip.toFixed(2):'-']; } const s=bRate(h); return [h.g||0,h.pa||0,fmt3(s.avg),h.hr||0,fmt3(s.ops)]; };
    const head=isP?['경기','이닝','ERA','삼진','WHIP']:['경기','타석','타율','홈런','OPS'];
    return `<div class="am-lc"><div class="am-lc-h">${isP?'투수':'타자'} ${L.length}명${L.length>N?` <span class="small muted">기록 상위 ${N}명</span>`:''}</div>${S.length?`<table class="am-lt ovh-pt"><thead><tr><th>선수</th>${head.map(h=>`<th class="num">${h}</th>`).join('')}</tr></thead><tbody>${S.map(({r})=>{ const w=ovlWho(r); return `<tr><td class="n">${ovlLnk(r)}${r.tag==='세계 주목'?'':` <span class="pill ${ovlTagC(r.tag)}">${esc(r.tag)}</span>`}<span class="am-sc">${w.age??'-'}세 · ${esc(r.pos)} · ${esc(r.club||'')}</span></td>${cells(r).map(c=>`<td class="num">${c}</td>`).join('')}</tr>`; }).join('')}</tbody></table>`:'<p class="small muted am-none">기록 없음</p>'}</div>`; };
  const cnt=Object.entries(C).map(([t,n])=>`${esc(t)} ${n}`).join(' · ');
  return csec(`${P.y} ${esc(OVL_LBL[lg])} 주요 선수`,`<p class="small muted ovh-note">${P.last?'시즌 초반이라 지난 시즌 기록 · ':''}기록이 있는 선수만(${cnt||'없음'}). 선수 이름과 시즌 기록은 공개 정보입니다.</p><div class="am-grid ovh-pg">${side(false)}${side(true)}</div>`); }
/* 기록 순위: 부문별 5위까지(KBO 기록 화면처럼). 비율 기록은 최소 타석·이닝(진행 비율만큼). 가벼운 기록 줄(ovpLineE)에는 타점·득점·승·세이브가 없어 그 부문은 없다 */
const OVL_RC=[['타율',0,h=>h.ab?h.h/h.ab:0,fmt3,1],['출루율',0,h=>bRate(h).obp,fmt3,1],['OPS',0,h=>bRate(h).ops,fmt3,1],['홈런',0,h=>h.hr||0],['안타',0,h=>h.h||0],['도루',0,h=>h.sb||0],
  ['평균자책',1,h=>-pRate(h).era,v=>(-v).toFixed(2),1],['WHIP',1,h=>-pRate(h).whip,v=>(-v).toFixed(2),1],['탈삼진',1,h=>h.so||0],['이닝',1,h=>h.outs||0,ipStr]];
function ovlRecView(lg){ const P=ovlLgPool(lg);
  const card=([t,isP,f,fm,q])=>{ const L=P.R.filter(r=>!!r.isP===!!isP&&(!q||(isP?(r.h.outs||0)>=P.minOuts:(r.h.pa||0)>=P.minPA))).map(r=>({r,v:f(r.h)})).filter(x=>q||x.v>0).sort((a,b)=>b.v-a.v).slice(0,5);
    return `<div class="am-lc"><div class="am-lc-h">${t}</div>${L.length?`<table class="am-lt"><tbody>${L.map(({r,v},i)=>`<tr><td class="r">${i+1}</td><td class="n">${ovlLnk(r)} <span class="am-sc">${esc(r.club||'')}</span></td><td class="num">${fm?fm(v):v}</td></tr>`).join('')}</tbody></table>`:'<p class="small muted am-none">기록 없음</p>'}</div>`; };
  return csec(`${P.y} ${esc(OVL_LBL[lg])} 기록 순위`,`<p class="small muted ovh-note">${P.last?'시즌 초반이라 지난 시즌 기록 · ':''}리그 선수단 전체와 해외파·후보군의 공개 시즌 기록을 집계합니다. 비율 기록은 ${P.minPA}타석·${ipStr(P.minOuts)}이닝 이상.</p><div class="am-lg ovh-lg">${OVL_RC.map(card).join('')}</div>`); }
/* 우승·역대: 최근 10시즌 우승·준우승·정규시즌 최고 승률, 최다 우승, KBO 출신 시상 */
function ovlHistView(lg){ const H=G.ovl[lg].h||[], g=OVL_G[lg], C={};
  const best=h=>{ let i=0; h.w.forEach((w,k)=>{ if(w>h.w[i])i=k; }); return i; };
  const rows=H.map(h=>{ C[h.ch]=(C[h.ch]||0)+1; const b=best(h); return `<tr><td>${h.y}</td><td><b>${ovqTeamBtn(lg,h.ch,ovlNm(lg,h.ch),h.y)}</b> <span class="small muted">${esc(h.sr||'')}</span><span class="small muted ovh-sub">준우승 ${ovqTeamBtn(lg,h.ru,ovlNm(lg,h.ru),h.y)}</span></td><td>${ovqTeamBtn(lg,b,ovlNm(lg,b),h.y)}<span class="small muted ovh-sub">${h.w[b]}승 ${g-h.w[b]}패${b===h.ch?' · 통합 우승':''}</span></td></tr>`; }).join('');
  const most=Object.entries(C).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([i,n])=>`${esc(ovlNm(lg,+i))} ${n}회`).join(' · ');
  const AW=[]; for(const a of G.abroad||[])for(const l of a.lines||[]){ if((l.aw||[]).length&&l.lvl!=='NPB 2군'&&ovlKey(l.lvl)===lg)AW.push({a,l}); } AW.sort((x,z)=>z.l.y-x.l.y);
  const aw=AW.length?`<div class="eyebrow">국내 리그 출신 시상</div><ul class="ovh-aw small">${AW.slice(0,12).map(({a,l})=>`<li>${l.y} <button class="lnk" data-a="ovlPlayer" data-v="${a.id}">${esc(a.name)}</button> ${ovsAwPills(l,lg)}${ovsClubNm(l)?` <span class="muted">${esc(ovsClubNm(l))}</span>`:''}</li>`).join('')}</ul>`:'';
  return csec(`${esc(OVL_LBL[lg])} 우승·역대${hiI(`최근 ${OVL_KEEP}시즌까지 남깁니다. 정규시즌 1위는 리그 전체 최다승 구단입니다.`)}`,H.length?`<div class="tbl-wrap"><table class="tbl ovh-ht"><thead><tr><th>시즌</th><th>${esc(OVL_PS[lg])} 우승 · 준우승</th><th>정규시즌 1위</th></tr></thead><tbody>${rows}</tbody></table></div><p class="small muted">최다 우승 · ${most}</p>${aw}`:emptyState('아직 끝난 시즌이 없습니다.')+aw); }
/* 주목 선수: 게임이 기록을 쌓는 선수(KBO 출신 해외파·외국인 후보·관찰 명단)의 리그별 TOP 10. 공개 기록만 보인다(ovlTop) */
function ovlTopView(){ const pools=OVL_TABS.map(([lg])=>ovlLgPool(lg)),seen=new Set(),P={...pools[0],R:pools.flatMap(p=>p.R).filter(r=>{const key=r.id+':'+r.lvl+':'+(r.h?.c??'');if(seen.has(key))return false;seen.add(key);return true;})}, K=[['MLB',lgName('MLB')],['AAA','트리플A'],['NPB',lgName('NPB')],['etc','기타']], BB={}; for(const [k] of K)BB[k]=ovlTop(k,P);
  const lt=inTabs('ovlt',K.map(([k,l])=>[k,`${l} ${BB[k].bat.length+BB[k].pit.length}`]),K.map(([k])=>k).sort((a,b)=>(BB[b].bat.length+BB[b].pit.length)-(BB[a].bat.length+BB[a].pit.length))[0]), B=BB[lt.cur];
  const who=ovlWho;
  const tg=r=>`<span class="pill${r.tag==='KBO 출신'||r.tag==='국내 리그 출신'?' acc':r.tag==='관찰 중'||ovqWatched(r.id)?' good':''}">${esc(ovqWatched(r.id)&&r.tag!=='관찰 중'?r.tag+' · 관찰':r.tag)}</span>`;
  const clubC=r=>{ const q=r.h||{}; return q.c!=null&&q.c>=0&&r.lvl!=='NPB 2군'&&OVL_C[ovlKey(r.lvl)]?ovqTeamBtn(r.lvl,q.c,r.club):esc(r.club); };
  const row=(r,i,cells)=>{ const w=who(r); return `<tr${rowTap('ovlPlayer',r.id,r.name)}><td>${i+1}</td><td class="ovt-n"><span class="pm-n">${ovPlayerData(r.id)?ovPortrait(ovPlayerData(r.id).e,false):'<span class="av ini">'+esc(r.name.slice(0,1))+'</span>'}<span><b>${esc(r.name)}</b><i>${w.age??'-'}세 · ${esc(r.pos)} · ${clubC(r)}</i></span></span></td><td>${tg(r)}</td>${cells.map((c,k)=>`<td${k===0?' class="key"':''}>${c}</td>`).join('')}<td class="ovq-td">${ovqBtns(r.id,'ovq-tbl')}</td></tr>`; };
  const tb=(ttl,head,L,cell,none)=>csec(ttl,L.length?`<div class="tw ovt-w"><table class="tbl ovt-t"><thead><tr><th>#</th><th>선수</th><th>구분</th>${head.map(h=>`<th>${h}</th>`).join('')}<th>할 일</th></tr></thead><tbody>${L.map((r,i)=>row(r,i,cell(r))).join('')}</tbody></table></div>`:`<div class="muted ovt-e">${none}</div>`);
  const bat=tb(`타자 TOP 10 <span class="small muted">${B.minPA}타석 이상</span>`,['OPS','타율','홈런','타석'],B.bat,r=>[fmt3(r.s.ops),fmt3(r.s.avg),r.h.hr||0,r.h.pa],'기준 타석을 채운 타자가 없습니다.');
  const pit=tb(`투수 TOP 10 <span class="small muted">${ipStr(B.minOuts)}이닝 이상</span>`,['ERA','이닝','삼진','WHIP'],B.pit,r=>[r.s.era.toFixed(2),ipStr(r.h.outs),r.h.so||0,r.s.whip.toFixed(2)],'기준 이닝을 채운 투수가 없습니다.');
  const note=`<div class="note ovt-h">${B.last?`시즌 초반이라 ${B.y} 시즌 기록입니다.`:`${B.y} 시즌 진행 중 기록입니다.`} 리그 선수단과 해외파·후보군의 공개 기록을 집계합니다.${hiI('기록이 있는 선수만 순위에 오릅니다. 해외 후보군은 트리플A·일본 프로야구·대만 프로야구 등에서 뛰며 해마다 기록을 쌓다가 외국인 시장에 나오는 선수입니다. 기록은 시장 화면과 같은 공개 기록이고, 다른 구단도 똑같이 봅니다. 관찰 등록을 하면 해외 소식에 먼저 오르고, 외국인 시장에 나오면 시장 관찰 명단으로 옮깁니다. 영입 문의는 미국 프로야구 밖에서 뛰는 선수를 외국인 시장으로 불러 영입 협상 창을 엽니다. 겨울 시장(12월 1일~)과 시즌 중 교체 기간(8월 15일까지, 교체 횟수가 남았을 때)에 기간마다 3번까지 할 수 있고, 다른 구단도 같은 조건으로 문의합니다.')}</div>`;
  return lt.bar+note+bat+pit; }
function ovlYears(lg){ const L=G.ovl[lg]; const S=new Set([...(L.cur?[L.cur.y]:[]),...(L.h||[]).map(h=>h.y)]); return [...S].sort((a,b)=>b-a); }
const OVL_HELP={MLB:'30개 구단, 팀당 162경기. 지구 1위 3팀과 승률 상위 3팀이 리그마다 가을야구에 나갑니다(와일드카드 3전 2승 → 디비전 5전 3승 → 챔피언십 7전 4승 → 미국 챔피언십 시리즈). 구단 전력은 해마다 조금씩 바뀝니다.',
  AAA:'30개 구단, 팀당 150경기. 인터서부 리그(IL) 20개·퍼시픽코스트리그(PCL) 10개 구단이고, 구단마다 미국 프로야구 구단 하나의 산하입니다. 리그마다 두 지구 1위가 3전 2승으로 리그 우승을 가리고, 두 리그 우승팀이 단판 트리플A 챔피언십을 치릅니다.',
  NPB:'12개 구단, 팀당 143경기. 리그마다 3위까지 일본 플레이오프(1위는 1승을 안고 시작)를 거쳐 일본 챔피언십에서 맞붙습니다. 구단 전력은 해마다 조금씩 바뀝니다.',
  CPBL:'6개 구단, 팀당 120경기. 2·3위가 5전 3승으로 겨루고, 이긴 팀이 1위와 대만 챔피언십(7전 4승)를 치릅니다.',
  LMB:'20개 구단(북부·남부 10개씩), 팀당 90경기. 지구마다 4위까지 7전 4승으로 지구 우승을 가리고, 두 지구 우승팀이 카리브 챔피언십에서 맞붙습니다.'};
function ovlStandView(lg){ const ys=ovlYears(lg), nm=OVL_LBL[lg]; if(!ys.length)return csec(nm,emptyState('기록이 없습니다.'));
  const yt=inTabs('ovly'+lg,ys.map(y=>[String(y),String(y)]),String(ys[0])); const y=+yt.cur; const T=ovlTable(lg,y); if(!T)return yt.bar;
  const S=T.S, AL=ovlAlumMap(lg,y), pct=r=>r.w+r.l?fmt3(r.w/(r.w+r.l)):'-', g=OVL_G[lg], hi=UI.ovlHi;
  const head=T.live?(T.gp?`정규시즌 진행 중 · 팀당 ${T.gp}경기(${g}경기 중)`:`${y} 시즌 개막 전 · 3월 말 개막`)+(T.gp>=g?' · 포스트시즌은 시즌을 마치면 발표':''):`${OVL_PS[lg]} <b>${esc(ovlNm(lg,S.ch))}</b> ${esc(S.sr||'')} · 준우승 ${esc(ovlNm(lg,S.ru))} · PS 가을야구`;
  const pnL=lg==='LMB'?'지구 우승':lg==='CPBL'?'결승':'리그 우승';
  const card=d=>{ const rows=d.L.map((r,i)=>{ const A=AL[r.i]||[]; const tag=T.live?'':S.ch===r.i?' <span class="pill warn">우승</span>':(S.pn||[]).includes(r.i)?` <span class="pill acc">${pnL}</span>`:(S.po||[]).includes(r.i)?' <span class="pill">PS</span>':'';
      return `<tr class="${A.length?'me':''}${hi===lg+':'+r.i?' hl':''}"><td class="r">${i+1}</td><td class="n">${ovqTeamBtn(lg,r.i,ovlNm(lg,r.i),y)}${tag}${lg==='AAA'?`<span class="am-sc">${esc(OVL_C.MLB[r.i][1])} 산하</span>`:''}</td><td class="num">${r.w+r.l}</td><td class="num">${r.w}</td><td class="num">${r.l}</td><td class="num key">${pct(r)}</td><td class="num">${i?r.gb.toFixed(1):'-'}</td>${S.gm?`<td class="num ${r.rs-r.ra>0?'good':r.rs-r.ra<0?'bad':''}">${r.rs-r.ra>0?'+':''}${r.rs-r.ra}</td>`:''}<td class="num">${A.length||''}</td></tr>`; }).join('');
    const al=d.L.flatMap(r=>(AL[r.i]||[]).map(a=>`<button class="lnk" data-a="ovlPlayer" data-v="${a.id}">${esc(a.name)}</button> <span class="muted">${esc(OVL_C[lg][r.i][1])}</span>`));
    return `<div class="am-lc"><div class="am-lc-h">${esc(d.nm)}</div><table class="am-lt am-st ovh-st"><thead><tr><th class="r">#</th><th>구단</th><th class="num">경기</th><th class="num">승</th><th class="num">패</th><th class="num">승률</th><th class="num">차</th>${S.gm?'<th class="num" title="득점-실점">득실</th>':''}<th class="num" title="그 시즌 이 구단에서 뛴 국내 리그 출신 선수">국내</th></tr></thead><tbody>${rows}</tbody></table>${al.length?`<p class="small ovh-al">국내 리그 출신 · ${al.join(' · ')}</p>`:''}</div>`; };
  return yt.bar+csec(`${y} ${esc(nm)} 순위`,`<p class="small">${head}</p><div class="am-grid${T.div.length>2?' am-g3':''} ovh-sg">${T.div.map(card).join('')}</div>`); }
/* KBO 출신 해외파: 지금 해외에 있는 선수(국내 선수·KBO를 떠난 외국인·관찰하던 후보) */
function ovlAlumView(){ const FT=inTabs('ovla',[['all','전체'],['mine','우리 구단 출신'],['kr','국내 선수'],['fo','외국인']],'all'), f=FT.cur, ft=FT.bar;
  const A=(G.abroad||[]).filter(a=>!a.back&&a.end==null&&(f==='all'||f==='mine'&&a.from===G.user||f==='kr'&&!a.foreign&&!a.cand||f==='fo'&&(a.foreign||a.cand)));
  const fr=ovlFrac(G.year), cur=a=>a.cur&&a.cur.y===G.year&&fr>0?ovsCurPart(a,fr):null;
  const rk=a=>(a.from===G.user?0:10)+(a.lg==='MLB'?0:a.lg==='NPB'?1:3)+(a.foreign||a.cand?4:0);
  const L=A.map(a=>({a,c:cur(a),l:(a.lines||[]).slice(-1)[0]})).sort((x,y)=>rk(x.a)-rk(y.a)||(y.l?ovsVal(y.l,y.a.isP):0)-(x.l?ovsVal(x.l,x.a.isP):0));
  const row=({a,c,l})=>{ const y1=a.y1??a.y+1, h=c||l, hc=h&&h.c!=null&&h.c>=0&&OVL_C[ovlKey(h.lvl)];
    const tr=hc?ovlTeamRec(h.lvl,h.c,h.y):a.ci!=null&&a.ci>=0?ovlTeamRec(a.lg,a.ci,h?h.y:G.year):null;
    const ln=h?`<span class="small">${h.y}${h.live?' 진행 중':''} ${esc(ovsLvlL(h.lvl))} · ${lineTxt(h,a.isP)}</span>${h.aw?` ${ovsAwPills(h,ovlKey(h.lvl))}`:''}${h.x?`<span class="small muted">시즌 중 ${esc(ovsLvlL(h.x.lvl))} · ${lineTxt(h.x,a.isP)}</span>`:''}`:`<span class="small muted">${y1>G.year?`${y1} 시즌부터 뜁니다`:'시즌 기록 집계 전'}</span>`;
    const tm=tr?`<span class="small muted">팀 ${tr.w}승 ${tr.l}패 · ${esc(tr.dn)} ${tr.rk}위${tr.ch?' · 우승':tr.pn?' · 결승 진출':tr.po?' · 가을야구':''}</span>`:'';
    const mv=(a.mv||[]).slice(-1)[0], mvT=mv&&mv.y>=G.year-1?`<span class="small muted">${mv.y} ${esc(mv.f)} → ${esc(mv.t)} 이적</span>`:'';
    const club=rsWorldOpening(a)?rsIntlTeam(a):hc&&h.lvl==='트리플A'?`<b>${ovqTeamBtn('트리플A',h.c,ovsClubNm(h))}</b> (트리플A · ${esc(a.club||a.lg)} 산하)`:`<b>${a.ci!=null&&a.ci>=0&&OVL_C[ovlKey(a.lg)]?ovqTeamBtn(a.lg,a.ci,a.club||a.lg):esc(a.club||a.lg)}</b>${a.club&&a.club!==a.lg?` (${esc(lgName(a.lg))})`:''}`;
    const act=a.foreign||a.cand?ovqRowActs(a.id):'';
    return `<div class="abr" data-a="ovlPlayer" data-v="${a.id}" role="button" tabindex="0">${a.from!=null?badge(a.from,26):''}<div><b>${esc(a.name)} <span class="small muted">${esc(a.pos)}${a.foreign?' · 외국인':''}${a.cand?' · 관찰했던 후보':''}</span></b>
      <span class="small">${club}${(()=>{ try{ return r40PillH(r40AbrStatus(a,h)); }catch(x){ return ''; } })()}</span>${mvT}${ln}${tm}${ovsBackTag(a)?`<span class="small"><b>${esc(ovsBackTag(a))}</b></span>`:ovsCtTxt(a)?`<span class="small muted">${esc(ovsCtTxt(a))}</span>`:''}${act}</div></div>`; };
  const list=csec(`국내 리그 출신 해외파 ${A.length}명${hiI('해외로 간 국내 선수, 리그를 떠나 해외에서 뛰는 외국인, 우리가 관찰하다 놓친 후보의 해외 성적입니다. 국내 리그 출신 외국인·관찰했던 후보는 미국 프로야구 밖에서 뛰면 영입 문의로 외국인 시장에 부를 수 있고, 국내 선수가 돌아오면 이 화면 위에 복귀 협상이 보입니다. 미국 프로야구 구단 소속이라도 실력이 모자라면 산하 트리플A에서 뜁니다. 시즌 중에는 지금까지의 기록이고, 시즌을 마치면 확정됩니다. 해외 기록은 외국인 영입·복귀 협상에서 우리와 다른 구단이 똑같이 참고합니다.')}`,
    ft+ovqBackList()+(L.length?`<div class="abl">${L.map(row).join('')}</div>`:emptyState('해외에서 뛰는 국내 리그 출신 선수가 없습니다.')));
  return list+`<div class="ovs-side">${ovsSumCard()}${ovsFeedCard()}</div>`; } /* 작업 화면 두 칸(PC는 나란히, 휴대폰은 칸 넘김): 해외파 목록 · 시즌 요약과 소식 */
/* 해외파 시즌 요약(사용자 11-17): 국내 선수 해외파의 리그별 인원 · 부문 1위 · 소속 구단 순위. 이름을 누르면 인물 카드 */
function ovsSumCard(){ const S=ovsSeasonSum(), nmB=a=>`<button class="lnk" data-a="ovlPlayer" data-v="${a.id}">${esc(a.name)}</button>`;
  const chip=(l,n)=>`<span class="ovs-chip${n?'':' muted'}"><b>${n}</b>${l}</span>`;
  const ld=(l,r,v)=>r?`<div class="ovs-ld"><span class="small muted">${l}</span>${nmB(r.a)}<b>${v}</b></div>`:'';
  const lds=[ld('홈런',S.hrL,S.hrL&&S.sb(S.hrL,'hr')+'개'),ld('OPS',S.opsL,S.opsL&&fmt3(bRate(S.opsL.l).ops)),ld('ERA',S.eraL,S.eraL&&pRate(S.eraL.l).era.toFixed(2)),ld('탈삼진',S.soL,S.soL&&S.sb(S.soL,'so')+'개')].join('');
  const LV=[['MLB',lgName('MLB')],['NPB',lgName('NPB')],['트리플A','트리플A']], seen=new Set();
  const rows=S.R.filter(r=>LV.some(([k])=>k===r.lv)).sort((x,z)=>LV.findIndex(([k])=>k===x.lv)-LV.findIndex(([k])=>k===z.lv)||(z.tr?z.tr.w-z.tr.l:-99)-(x.tr?x.tr.w-x.tr.l:-99)).map(r=>{ const k=r.lv+':'+(r.l.c??r.a.id); const on=S.R.filter(z=>z.lv===r.lv&&r.l.c!=null&&z.l.c===r.l.c); if(seen.has(k))return ''; seen.add(k); const tr=r.tr;
    return `<tr><td>${esc(r.lv==='트리플A'?'AAA':r.lv)}</td><td class="ovs-cl">${esc(ovsClubNm(r.l)||r.a.club||r.lv)}<span>${(on.length?on:[r]).map(z=>nmB(z.a)).join(' ')}</span></td><td>${tr?`${tr.w}-${tr.l}`:'-'}</td><td class="ovs-rk">${tr?`${esc(tr.dn)} ${tr.rk}위${tr.ch?' · 우승':tr.pn?' · 결승':tr.po?' · 가을야구':''}`:'-'}</td></tr>`; }).join('');
  const hd=S.live?(S.fr>0?`${S.y} 시즌 진행 중(${Math.round(S.fr*100)}%)`:`${S.y} 시즌`):`${S.y} 시즌 최종`;
  return csec(`해외파 시즌 요약${hiI('해외에서 뛰는 국내 선수(포스팅·해외 FA·아마추어 직행)만 셉니다. 시즌 중에는 지금까지의 기록입니다. 이름을 누르면 인물 카드가 열립니다.')}`,
    `<p class="small muted">${hd} · 국내 선수 ${S.R.length}명</p><div class="ovs-chips">${chip(lgName('MLB'),S.n.MLB)}${chip(lgName('NPB'),S.n.NPB)}${chip('트리플A',S.n.AAA)}${chip('기타',S.n.etc)}</div>`+(lds?`<div class="ovs-lds">${lds}</div>`:'')+(rows?`<div class="tbl-wrap"><table class="tbl ovs-st"><thead><tr><th>리그</th><th>구단 · 해외파</th><th>승-패</th><th>순위</th></tr></thead><tbody>${rows}</tbody></table></div>`:emptyState('올해 해외에서 뛰는 국내 선수가 없습니다.'))); }
/* 해외파 소식(사용자 11-17): 매주 홈런·무실점·콜업·강등·부상·올스타·시상. 저장은 최근 40건 */
function ovsFeedCard(){ const F=G.ovsFeed||[];
  const it=x=>{const roster=!abrOf(x.id)&&!!wpsGet(x.id),a=roster?'ovlPlayer':'person',v=roster?String(x.id):'abr:'+x.id;return `<li data-a="${a}" data-v="${esc(v)}" role="button" tabindex="0"${x.p>=7?' class="hot"':''}><span class="small muted">${x.y!==G.year?x.y+' ':''}${esc(dmd(x.d))}</span><span>${esc(x.t)}</span></li>`;};
  return csec(`해외파 소식${hiI('해외파의 홈런·무실점·콜업·강등·부상·올스타·시상 소식입니다. 리그를 떠난 외국인과 관찰했던 후보의 콜업·홈런·시즌 활약·한국행 추진도 전합니다. 우리 구단 출신과 관찰 선수를 우선하며, 최근 40건을 보관합니다.')}`,F.length?`<ul class="ovs-feed">${F.map(it).join('')}</ul>`:emptyState('시즌이 시작되면 해외파 소식이 쌓입니다.')); }
/* ----- 해외 활성화 5: 줄마다 할 수 있는 일(관찰 등록/해제 · 영입 문의 · 복귀 협상 · 구단 순위) ----- */
const ovqWatched=id=>{ try{ return ovwOn(id)||fwatchOn(id); }catch(e){ return false; } };
function ovqWhyShort(w){ w=String(w||''); if(!w)return ''; const y=w.match(/(\d{4})년부터/); return /12월 1일/.test(w)&&/교체/.test(w)?'교체 소진 · 12월 1일부터':/12월 1일/.test(w)?'12월 1일부터 문의':/개막 뒤/.test(w)?'시즌 중 교체 기간에 문의':y?`${y[1]}년부터 문의`:/MLB|미국 프로야구에서/.test(w)?'미국 프로야구에서 뛰는 중':/세라/.test(w)?'나이 많음':/보류권/.test(w)?'다른 구단 보류권':/시즌을 마친 뒤/.test(w)?'첫 해외 시즌 뒤':/다음 겨울/.test(w)?'다음 겨울에 문의':'문의 불가'; }
function ovqBtns(id,cls){ if(G.unemp)return ''; let t=null, why='', sys=''; try{ t=ovqTarget(id); why=t?ovqWhy(G.user,id):''; sys=t?ovqSysWhy(G.user,id):''; }catch(e){ return ''; } if(!t)return ''; /* owner 11-28: only league/office rules grey the button; the player's own reasons come back as his answer */
  const on=fwatchIntent(id), v=esc(String(t.id)), ask=t.k==='mkt'?'영입 협상':'영입 문의';
  /* fgn-guide 12-12: inquiries left in this window next to the button (display only; OVQ.per decides). None left: the button is disabled and the reason stays visible */
  let lim='', none=false; if(t.k!=='mkt'){ try{ if(!ovqWindowWhy(G.user,t.kind)){ const q=ovqLimitInfo(); none=q.left<=0; lim=`<span class="ovq-left${none?' bad':''}">남은 문의 ${Math.max(0,q.left)}/${q.max} · 초기화 ${esc(q.reset)}</span>`; } }catch(e){} }
  const inquiry=`<button class="tc-i ovq-b${sys?' off':''}" data-a="ovqAsk" data-v="${v}"${none?' disabled':''} title="${esc(sys||(why?'선수 측에 한국행 의사를 묻습니다':t.k==='mkt'?'외국인 영입 협상 창을 엽니다':'외국인 시장으로 불러 영입 협상 창을 엽니다'))}">${ask}</button>${lim}`;
  return `<span class="ovq-acts${cls?' '+cls:''}"><button class="tc-i ovq-b${on?' on':''}" data-a="ovwT" data-v="${v}" aria-pressed="${on}" title="${on?'관찰을 그만둡니다':'관찰 명단에 올립니다'}">${on?'관찰 해제':'관찰 등록'}</button>${inquiry}</span>`; }
function ovqRowActs(id){ const b=ovqBtns(id); if(!b)return ''; let w=''; try{ w=ovqWhy(G.user,id); if(/해외 영입 문의를 \d+번 모두/.test(w))w=''; }catch(e){} /* the count line (ovqBtns) already says it */ return `<span class="ovq-row">${b}${w?`<span class="small muted">${esc(ovqWhyShort(w))}</span>`:''}</span>`; }
function ovqTeamBtn(lvl,c,label,y){ const k=ovlKey(lvl); if(!OVL_C[k]||c==null||c<0||lvl==='NPB 2군')return esc(label||''); return `<button class="lnk ovq-tm" data-a="ovlClub" data-v="${k}:${c}${y!=null?':'+y:''}" title="${esc(ovlNm(k,c))} 구단 정보">${ovBadge(k,c,20)}${esc(label||ovlNm(k,c))}</button>`; }
/* 돌아오는 국내 선수: 원소속 우선협상(우리 구단) 또는 자유계약으로 풀린 해외 복귀 선수 */
/* fmkorea 12-03 pjunon: when a posted player comes back. Contract years are public; a player stuck below the big-league level can be released early */
function ovsCtTxt(a){ if(!a||a.back||a.end!=null||a.foreign||a.cand||a.from==null||!(a.yrs>0))return ''; const y1=a.y1??a.y+1, n=G.year-y1+1, endY=y1+a.yrs-1, last=(a.lines||[]).slice(-1)[0], low=!!(last&&last.lvl!==a.lg);
  return `계약 ${a.yrs}년${n>=1?` 중 ${Math.min(n,a.yrs)}년째`:''} · ${endY}시즌 뒤 만료${low?' · 빅리그 자리를 못 잡아 계약 중에도 방출돼 일찍 돌아올 수 있음':''}`; }
function ovqBackList(){ if(G.unemp)return ''; const R=[]; for(const a of G.abroad||[]){ if(!a.back||a.foreign||a.cand)continue; const p=G.players[a.id]; if(!p||p.team!=null)continue;
    if(p.retAsk&&p.retFrom===G.user){ const e=(G.evs||[]).find(x=>x.k==='ovsback'&&!x.done&&x.data&&x.data.pid===p.id); R.push({a,p,t:`${ovsRetPost(p)?'포스팅 · 원소속 보류권':'해외 FA · 원소속 우선협상'} · 요구 ${p.retAsk.yrs}년 연 ${money(p.retAsk.sal)}`,b:`<button class="tc-i ovq-b" data-a="ngtOpen" data-v="ret:${p.id}">협상 테이블</button>`+(e&&e.mid!=null?`<button class="tc-i ovq-b" data-a="openMail" data-v="${esc(String(e.mid))}">복귀 소식</button>`:'')}); }
    else if(!p.retAsk&&p.freeSince!=null&&a.backY>=G.year-1)R.push({a,p,t:`자유계약 선수 · ${p.retMin?`복귀 요구액 근처 ${money(p.retMin.sal)} 이상`:'누구나 계약 가능'}`,b:`<button class="tc-i ovq-b" data-a="go" data-v="transfer:free">영입 협상</button>`}); }
  if(!R.length)return ''; return `<div class="ovq-back"><div class="eyebrow">국내 복귀 협상</div>${R.map(x=>`<div class="abr" data-a="ovlPlayer" data-v="${x.a.id}" role="button" tabindex="0">${x.a.from!=null?badge(x.a.from,26):''}<div><b>${esc(x.p.name)} <span class="small muted">${esc(x.a.pos)} · ${x.p.age}세 · ${esc(x.a.lg)} ${(x.a.lines||[]).length}시즌</span></b><span class="small">${esc(x.t)}</span><span class="ovq-row">${x.b}</span></div></div>`).join('')}</div>`; }
/* 해외파 한 줄(인물 창·선수 기록 공통): 연도 · 수준 · 구단 · 기록 · 시상. 시즌 중 오르내린 다른 수준(x)은 뒤에 붙인다 */
function ovsLineRow(a,l){ const one=q=>`${esc(ovsLvlL(q.lvl))}${ovsClubNm(q)?` · ${esc(ovsClubNm(q))}`:''}: ${lineTxt(q,a.isP)}`;
  return `${l.y}${l.live?' 진행 중':''} ${one(l)}${l.aw?' '+ovsAwPills(l,ovlKey(l.lvl)):''}${l.x?` / ${one(l.x)}`:''}`; }
