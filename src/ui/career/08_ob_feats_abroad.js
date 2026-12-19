/* ---------- OB·레전드 ---------- */
function obOf(id){ return id&&G.ob?G.ob.find(o=>o.id===id):null; }
/* 마지막 현역 번호와 결번은 다를 수 있다. 구단·번호가 명시된 결번 이력을 먼저 쓴다. */
function obRetNoText(o){ const L=[],seen=new Set(),add=(tid,no)=>{ if(tid==null||!Number.isInteger(no))return; const k=tid+':'+no; if(!seen.has(k)){ seen.add(k); L.push(`${tshort(tid)} ${no}번 영구결번`); } };
  for(const r of o.retNos||[])add(r.tid,r.no);
  for(const t of G.teams)for(const r of retNosOf(t.id))if((o.id!=null&&r.ob===o.id)||(r.pid!=null&&r.pid===o.fid))add(t.id,r.no);
  return L.length?L.join(' / '):o.retNo&&o.no!=null?`${o.no}번 영구결번`:''; }
function obTag(id){ const o=obOf(id); if(!o)return ''; const rn=obRetNoText(o), k=rn?` · ${esc(rn)}`:o.hof?' · 명예의 전당':(o.fame||0)>=70?' · 레전드':''; /* 레전드 출신을 이름만으로 알아보기 어렵다(카페 11-09c) */ return obMine(o)?` <span class="pill good">우리 구단 출신${k}</span>`:` <span class="pill">${esc(tshort(o.team))} 출신${k}</span>`; }
function obAv(ob,w,big){ return avImg(obAvO(ob,w),big); }
function obAvO(ob,w){
  if(w.k==='front')return {persona:'staff',role:'front',pid:'fob'+ob.id,fid:ob.fid,team:w.tid,age:ob.age,name:ob.name};
  if(w.k==='hs'){
    const entry=Object.entries(G.schools||{}).find(([,s])=>s.coach?.ob===ob.id);
    if(entry)return schCoachAvO(entry[0],entry[1].coach);
  }
  if(w.k==='abroad'){
    const f=G.fob?.find(x=>x.o===ob.id),j=f?.j;
    if(j&&['mgr','bc','pc'].includes(j.r))return portraitForeignStaff(j.lg,j.c,j.r,{n:f.n,a:f.a,sy:j.y},f);
  }
  const per=w.k==='mgr'?'mgr':w.k==='coach'?'coach':w.k==='gm'?'gm':w.k==='scout'||w.k==='front'?'staff':ob.path==='media'?'agent':'staff'; const pid='obv'+ob.id+per; G.obFace=G.obFace||{}; G.obFace[pid]=ob.fid;
  return {persona:per,pid,team:w.tid??null,age:ob.age,name:ob.name}; }
function obFrontWhy(o,w=obWhere(o)){
  if(G.unemp||!obMine(o))return '소속 구단 변경';
  if(w.k==='free'&&obcAway(o))return '야구를 떠나 있음';
  if(!(w.k==='free'&&o.path==='front'||w.k==='front'&&w.tid!==G.user&&o.path!=='media'))return '활동 상태 변경';
  return frtOn()?frtObWhy(o):'';
}
function obFrontButton(o,w){
  const why=obFrontWhy(o,w);
  const label=frtOn()?'프런트 후보로':w.k==='free'?'프런트로 채용':'우리 프런트로';
  return `<button class="btn small" data-a="obAct" data-v="${esc(o.id)}:front"${why?' disabled':''}>${why||label}</button>`;
}
function obView(){ obInit(); const t=team(G.user); const RN=[...playerReservedNos(G.user)].sort((a,b)=>a.no-b.no); /* cafe 12-05 (다다고): club wall missed numbers retired before the game started (club lore); same list as the league view */
  const wall=(`<div class="row"><button class="btn small" data-a="retiredGo">전체 구단 영구결번 보기</button></div>`)+(RN.length?`<div class="rnw">${RN.map(r=>`<div class="rn"><b>${r.no}</b><span>${esc(r.name)}</span><i>${r.preset?'시작 전 지정':r.y+'년 지정'}${r.disc?' · 구단 지정':''}</i></div>`).join('')}</div>`:`<p class="small muted">아직 영구결번이 없습니다. 우리 구단에서 ${retWarT()>=60?10:8}시즌 이상 뛰고 WAR ${retWarT()} 이상(불펜은 ${RET_PEN.sv}세이브·${RET_PEN.hld}홀드)을 남긴 선수가 은퇴하면 지정할 수 있습니다.</p>`);
  const cand=retNoCands();
  const candH=cand.length?`<div class="eyebrow" style="margin-top:10px">영구결번 후보</div>${cand.map(({r,i})=>`<div class="obr"><b class="num">${r.no}</b><span><b>${esc(r.name)}</b><i>${r.pos} · ${r.y}년 은퇴 · 우리 구단 ${r.mine.ys}시즌 WAR ${r.mine.war}${r.mine.ovs?` (해외 ${r.mine.ovs} 포함)`:''}${retPenMet(r.mine)?` · <b>${esc(retPenWhy(r.mine))}</b>`:''}</i></span><button class="btn small primary" data-a="retNo" data-v="${i}">영구결번 지정</button></div>`).join('')}`:'';
  const dc=retDiscCands(), indie=!!(t&&t.indie), dg={love:'팬 지지',ok:'무난',weak:'논란'}; /* discretionary retirement (cafe 12-05) */
  const discH=dc.length?`<div class="eyebrow" style="margin-top:10px">구단 지정 영구결번</div><p class="small muted">기준에 못 미쳐도 우리 구단에서 ${RET_DISC.ys}시즌 이상 뛴 선수는 구단 재량으로 지정할 수 있습니다(WAR ${+retDiscFloor(RET_DISC.ys,retNoRule()).toFixed(1)} 이상, ${RET_DISC.ysLong}시즌 이상이면 ${+retDiscFloor(RET_DISC.ysLong,retNoRule()).toFixed(1)} 이상). 비용 ${money(RET_DISC.cash)}, ${RET_DISC.win}년에 ${RET_DISC.cap}명까지. 외국인 선수는 우리 구단 ${RET_DISC.fx.ys}시즌 이상, 시즌 평균 WAR ${+retDiscFgnLine(retNoRule(),null).need.toFixed(1)} 이상이면 됩니다(MVP·골든글러브·우승은 최대 ${Math.round(RET_DISC.fx.soft*100)}%까지 완화).</p>${dc.map(({r,i,b,c})=>`<div class="obr"><b class="num">${b.no}</b><span><b>${esc(r.name)}</b><i>${r.pos} · ${r.y}년 은퇴 · ${b.fx?'외국인 · ':''}우리 구단 ${b.ys}시즌 WAR ${(+b.war).toFixed(1)}${b.fx?` (평균 ${(b.war/b.ys).toFixed(1)})`:''}${c.ok?` · ${dg[c.grade]}: ${esc(retDiscFxText(c.grade,indie))}`:` · ${esc(c.why)}`}</i></span><button class="btn small${c.ok&&c.grade!=='weak'?' primary':''}" data-a="retNoDisc" data-v="p${esc(String(r.pid))}" ${c.ok?'':'disabled'}>${c.ok&&c.grade==='weak'&&!indie?'구단주 반대에도 지정':'구단 지정'}</button></div>`).join('')}`:'';
  const mine=G.ob.filter(obMine).map(o=>({o,w:obWhere(o),m:obMineC(o)})).sort((a,b)=>(b.o.retNo?1:0)-(a.o.retNo?1:0)||b.m.war-a.m.war||b.o.war-a.o.war);
  const mgrC=new Set(obMgrCands().map(o=>o.id));
  const act=(o,w)=>obLateCerOk(o)?`<button class="btn small primary" data-a="obCer" data-v="${esc(String(o.id))}" title="은퇴식을 열지 않고 보낸 선수: 다음 시즌 개막 전까지 같은 비용으로">은퇴식 열기 (${money(obLateCerCost(o))})</button>`:act0(o,w); const act0=(o,w)=>{ if(w.k==='free'||w.k==='wait'&&o.path==='media'){ if(mgrC.has(o.id))return `<button class="btn small primary" data-a="obAct" data-v="${o.id}:mgr">감독 후보로</button>`; if(obcAway(o))return ''; /* away from baseball (33c): no coach/scout/front hire, same lists as AI clubs */
      if(w.k==='free'&&(o.path==='coach'||o.path==='media'&&o.my>=3))return `<button class="btn small primary" data-a="obAct" data-v="${o.id}:coach">코치로 영입</button>`;
      if(w.k==='free'&&o.path==='scout')return `<button class="btn small primary" data-a="obAct" data-v="${o.id}:scout" ${scCount()>=scoutMax()?'disabled':''}>스카우트로 영입</button>`;
      if(w.k==='free'&&o.path==='front')return obFrontButton(o,w); }
    if(w.k==='front'&&w.tid!==G.user&&o.path!=='media')return obFrontButton(o,w); return ''; };
  const row=({o,w,m})=>`<div class="obc" data-a="person" data-v="ob:${o.id}" role="button" tabindex="0">${obAv(o,w)}<div class="obc-t"><b>${esc(o.name)}${obRetNoText(o)?` <span class="pill acc">${esc(obRetNoText(o))}</span>`:''}${o.hof?' <span class="pill warn">명예의 전당</span>':''}</b>
      <i>${esc(o.pos)} · ${o.retY}년 은퇴 · ${o.age}세 · 우리 구단 ${m.ys}시즌${m.war?` · WAR ${m.war}`:''}</i>
      <span class="obc-w ${w.k}">${esc(w.t)}${w.k==='coach'||w.k==='mgr'?` · 지도자 ${o.cy}년차`:w.k==='scout'||w.k==='front'?` · ${o.sy+o.fy}년차`:''}</span>
      <em>${esc(obcPathLine(o,w))}${o.aim?` · ${o.aim==='mgr'?'감독':'단장'}을 꿈꿈`:''}${o.bond>=20?' · 구단과 각별함':''}</em></div><div class="obc-a">${act(o,w)}</div></div>`;
  const league=G.ob.map(o=>({o,w:obWhere(o)})).filter(x=>(x.w.k==='mgr'||x.w.k==='gm'||x.w.k==='coach')&&x.w.tid!==G.user).sort((a,b)=>({gm:0,mgr:1,coach:2}[a.w.k]-{gm:0,mgr:1,coach:2}[b.w.k])||(obMine(b.o)?1:0)-(obMine(a.o)?1:0));
  return csec('영구결번',wall+candH+discH)
    +csec(`${tfull(t)} 출신 OB ${mine.length}명`,(mine.length?`<div class="obg">${mine.map(row).join('')}</div>`:'<p class="small muted">아직 기록된 OB가 없습니다.</p>')+`<p class="small muted">은퇴한 선수는 지도자, 스카우트, 프런트, 해설위원의 길을 갑니다. 유튜버, 사설 코치·아카데미, 독립·사회인·유소년 지도자가 되거나 야구를 떠나 제2의 직업을 찾는 사람도 있고, 그중 일부는 몇 년 뒤 지도자로 돌아옵니다. 지도자 경력이 쌓이면 감독 후보가 되고, 프런트·스카우트 경력이 쌓이면 다른 구단 단장이 되기도 합니다. 우리 구단 출신이 다른 구단 단장이 되면 첫 친분이 높게 시작합니다. 은퇴식을 열어 주거나 구단에 남겨 둔 선수는 훗날 돌아올 가능성이 커집니다.</p>`)
    +csec('리그의 OB 출신 지도자·단장',league.length?`<div class="obg">${league.slice(0,24).map(({o,w})=>`<div class="obc" data-a="person" data-v="ob:${o.id}" role="button" tabindex="0">${obAv(o,w)}<div class="obc-t"><b>${esc(o.name)}${obMine(o)?' <span class="pill good">우리 구단 출신</span>':''}</b><i>${esc(tshort(o.team))} ${esc(o.pos)} 출신 · 통산 WAR ${o.war}</i><span class="obc-w ${w.k}">${esc(w.t)}</span></div></div>`).join('')}</div>`:'<p class="small muted">아직 없습니다.</p>')+fobSec(); }
/* foreign OBs back home (35n): coaches, scouts and agents in their own leagues */
function fobSec(){ const L=(G.fob||[]).slice().sort((a,b)=>(b.t===G.user)-(a.t===G.user)||(!!b.j)-(!!a.j)||b.ry-a.ry||b.w-a.w); if(!L.length)return '';
  const can=f=>G.players[f.p]||(G.arch&&G.arch[f.p]);
  const row=f=>`<div class="obc"${can(f)?` data-a="player" data-v="${esc(String(f.p))}" role="button" tabindex="0"`:''}><span class="av ini" aria-hidden="true">${esc(String(f.n||'?').slice(0,1))}</span><div class="obc-t"><b>${esc(f.n)}${f.t===G.user?' <span class="pill good">우리 구단 출신</span>':''}</b><i>${esc(f.ps)} · ${f.t!=null&&team(f.t)?esc(tshort(f.t))+' ':''}${f.ys}시즌 · WAR ${f.w} · ${f.ry}년 은퇴 · ${f.a}세</i><span class="obc-w ${f.j?'coach':'free'}">${esc(lifeLine(f.p).replace(/^\d+년 은퇴 · /,''))}</span>${(f.h||[]).length>1?`<em>${esc(fobHist(f))}</em>`:''}</div></div>`;
  return csec(`고국으로 돌아간 외국인 OB ${L.length}명`,`<div class="obg">${L.slice(0,24).map(row).join('')}</div><p class="small muted">국내 리그에서 뛴 외국인 선수 가운데 일부는 고국 리그의 코치·스카우트나 해외 에이전시 에이전트가 됩니다. 오래 뛴 선수는 국내에 남거나 몇 해 뒤 돌아와 외국인 지도자 후보로 나옵니다. 해외 리그 구단 화면의 주요 인물에서도 볼 수 있습니다.</p>`); }

/* ---------- 진기록 ---------- */
const FEATI={cyc:'◎',hr4:'4',hr3:'3',h6:'6',h5:'5',rbi8:'타',pg:'P',nh:'N',tnh:'N',k15:'K',cg0:'완',r20:'20',hs:'연',mile:'★',s3030:'30',s4040:'40',hr50:'50',h200:'200',avg400:'.4',tcB:'3',tcP:'3',w20:'20',sv40:'40',k200:'K',era0:'0',era1:'1',srec:'신',ovs:'해',hrc:'연',gs:'만',wohr:'끝',woh:'끝',hr40:'40',s330:'3'};
/* cafe 12-05 rename: team feats (no player) stored the club name as text when they happened. Show the club's name for that year (tshort(tid,y): renamed clubs show the new name, in-game rebrands keep the old one) */
function ftName(x){ return x.pid==null&&x.tid!=null&&team(x.tid)?tshort(x.tid,x.y):x.name; }
function ftTxt(x){ let t=x.txt||''; if(x.pid==null&&x.name&&t.startsWith(x.name))t=ftName(x)+t.slice(x.name.length); return t.startsWith(FEATK[x.k])?t.slice(FEATK[x.k].length).trim():t; }
function featView(){ const F=G.feats||[]; const f=UI.ftf||'all'; const yr=UI.fy||'all';
  const ys=[...new Set(F.map(x=>x.y))].sort((a,b)=>b-a);
  const L=F.filter(x=>(yr==='all'||x.y===+yr)&&(f==='all'||f==='mine'&&x.tid===G.user||f==='maj'&&x.maj||f==='g'&&FEATG[x.k]==='g'||f==='s'&&!FEATG[x.k]||f==='m'&&x.k==='mile'));
  const SB=G.sbest||{}; const sbl=[['hr','홈런',v=>v],['rbi','타점',v=>v],['h','안타',v=>v],['sb','도루',v=>v],['avg','타율',v=>fmt3(v)],['w','승',v=>v],['sv','세이브',v=>v],['so','탈삼진',v=>v],['era','평균자책점',v=>(+v).toFixed(2)]];
  const best=`<div class="sbbest">${sbl.filter(([k])=>SB[k]).map(([k,l,fm])=>{ const b=SB[k]; const p=G.players[b.pid]; return `<div class="sb"${p?` data-a="player" data-v="${b.pid}" role="button" tabindex="0"`:''}><i>시즌 최다 ${l}${k==='era'?'(최저)':k==='avg'?'(최고)':''}</i><b class="num">${fm(b.v)}</b><span>${b.tid!=null?badge(b.tid,13):''} ${esc(b.name)} · ${b.y}</span></div>`; }).join('')}</div>`;
  const cnt={}; for(const x of F.filter(x=>x.y===G.year))cnt[x.k]=(cnt[x.k]||0)+1;
  const row=x=>{ const p=x.pid!=null?G.players[x.pid]:null; const ob=!p&&x.pid!=null&&G.ob?G.ob.find(o=>o.fid===x.pid):null;
    return `<div class="ft ${x.maj?'maj':''} ${x.tid===G.user?'me':''}"${p?` data-a="player" data-v="${x.pid}" role="button" tabindex="0"`:goneAttr(x.pid,ob)}>${featIcon(x)}${p?avImg(p):x.tid!=null?badge(x.tid,30):''}<div><b>${esc(ftName(x))}${x.tid!=null&&p?` <span class="small muted">${esc(tshort(x.tid))}</span>`:''}${!p&&x.pid!=null?` <span class="small muted">${ob?'은퇴':'리그 떠남'}</span>`:''}</b><span><em class="pill ${x.maj?'acc':''}">${FEATK[x.k]}</em> ${esc(ftTxt(x))}${x.n?` <span class="small muted">· 리그 ${x.n}번째</span>`:''}</span></div><i>${x.y}<br>${x.vs?esc(x.vs.split(' vs ')[0]):'시즌'}</i></div>`; };
  return csec('리그 단일 시즌 최고 기록',best+'<p class="small muted">2025시즌부터 이 리그에서 나온 기록입니다. 깨지면 "시즌 신기록"으로 남습니다.</p>')
   +csec(`대기록 연표 · ${F.length}건`,`<div class="chips">${[['all','전체'],['maj','대기록'],['mine','우리 팀'],['g','경기'],['s','시즌'],['m','통산 이정표']].map(([k,l])=>`<button data-a="featF" data-v="${k}" class="${f===k?'on':''}">${l}</button>`).join('')}</div>
      <div class="chips">${['all',...ys].map(y=>`<button data-a="featY" data-v="${y}" class="${String(yr)===String(y)?'on':''}">${y==='all'?'전 시즌':y}</button>`).join('')}</div>
      ${Object.keys(cnt).length?`<p class="small muted">${G.year}시즌: ${Object.entries(cnt).map(([k,n])=>`${FEATK[k]} ${n}`).join(' · ')}</p>`:''}
      <div class="ftl">${L.slice(0,150).map(row).join('')||'<p class="small muted">조건에 맞는 기록이 없습니다.</p>'}</div>`); }

/* ---------- 해외파 · 대체 외국인 관찰 ---------- */
function lineTxt(h,isP){ if(!h)return '-'; if(isP){ const e=h.outs?h.er*27/h.outs:0; return `${ipStr(h.outs)}이닝 · ERA ${e.toFixed(2)} · ${h.so}K`; } const r=bRate(h); return `${h.pa}타석 · 타율 ${fmt3(r.avg)} · ${h.hr}홈런 · OPS ${fmt3(r.ops)}`; }
function fwatchBox(asia){ const W=(G.fwatch||[]).map(w=>({w,p:G.players[w.id]})).filter(x=>x.p&&(x.p.foreign==='아시아')===asia);
  const n=(G.fwatch||[]).length;
  return `<section class="card fwbox"><div class="row between"><h2 class="sec">대체 후보 관찰 명단</h2><span class="small muted">${n}/8명</span></div>
    ${W.length?`<div class="fwl">${W.map(({w,p})=>{ const rp=scoutReport(p); return `<div class="fw" data-a="player" data-v="${p.id}" role="button" tabindex="0">${avImg(p)}<div><b>${esc(p.name)} <span class="small muted">${esc(p.nat)} · ${p.age}세 · ${posLabel(p)}</span>${w.auto?' <span class="pill">스카우트 추천</span>':''}</b>
      <span class="small">${p.now&&p.now.y===G.year?`올해 ${esc(p.now.lvl||'')} ${lineTxt(p.now,p.isP)}`:`지난 시즌 ${esc(ovlCandLvl(p))} ${lineTxt(p.prev,p.isP)}`}</span>
      <span class="fwk"><i style="width:${w.k}%"></i></span><em>현장 관찰 ${w.k}%${w.dk?` (이번 주 +${w.dk}%${fwatchEta(w)?`, 완료까지 약 ${fwatchEta(w)}주`:''})`:''} · ${(()=>{ const f=fScout(p,rp); return f.mid!=null?`종합 추정 ${f.lo}~${f.hi} · 평가 신뢰도 ${fRel(f)}`:'평가 전'; })()}${(()=>{ const cv=curView(p,rp); const pj=cv.v!=null?projKBO(p,cv.v,cv.sd):null; return pj?` · 올해 예상 ${pj.k==='era'?'ERA':'OPS'} ${pj.mid}`:''; })()} · ${money(p.ask)}</em>${(()=>{ const same=foreignOf(G.user).filter(q=>q.foreign===p.foreign&&(asia||q.isP===p.isP)).sort((a,b)=>ovr(a)-ovr(b))[0]; const n=fInterest(p); const bits=[]; const fx=fScout(p,rp); if(same&&fx.mid!=null){ const d=fx.mid-dvo(same); /* 화면 점수끼리 */ bits.push(`우리 ${esc(same.name)}(${dvo(same)})보다 ${d>0?'+':''}${d}`); } if(n)bits.push(`<b class="${n>=2?'bad':''}">${n}개 구단 관심</b>`); { const rn=fRumorN(p,G.user); if(rn)bits.push(`<b class="warn">다른 구단 관찰 ${rn}</b>`); } /* 사용자 11-17: AI 관찰 소문 */ return bits.length?`<span class="small fw-cmp">${bits.join(' · ')}</span>`:''; })()}</div><button class="tc-i" data-a="fwatch" data-v="${p.id}">빼기</button></div>`; }).join('')}</div>`
      :`<p class="small muted">아래 후보의 "관찰"을 누르면 명단에 올라갑니다.</p>`}
    <p class="small muted tipme">관찰 중인 후보는 매주 스카우트 보고가 쌓여 평가 오차가 줄어듭니다(해외 스카우트망 단계와 파견 스카우트 능력이 높을수록 빠름). 시장 후보가 바뀔 때도 사라지지 않습니다. 외국인 시장은 10개 구단이 함께 씁니다. 다른 구단이 먼저 계약하면 사라지고, 여러 구단이 노리는 선수는 몸값이 오릅니다. 시즌 중에는 빅리그 콜업이나 일본 계약으로도 빠질 수 있습니다. 우리 외국인이 부상이나 부진에 빠지면 스카우트팀장이 같은 유형의 관찰 후보를 올려 줍니다.</p></section>`; }
function abroadView(){ const A=G.abroad||[]; const f=UI.abf||'all';
  const L=A.filter(a=>f==='all'||f==='mine'&&a.from===G.user||f==='kr'&&!a.foreign&&!a.cand||f==='fo'&&(a.foreign||a.cand));
  const mine=domestic(G.user).map(p=>({p,m:mlbOf(p)})).filter(x=>x.p.age<=33&&ovr(x.p)>=56&&x.m>=35).sort((a,b)=>b.m-a.m).slice(0,8);
  const row=a=>{ const last=a.lines[a.lines.length-1]; const yrs=(a.back?a.backY:G.year)-(a.y1??a.y+1)+1; /* 첫 해외 시즌(y1)이 1년차: 1월에 떠나 그해 뛴 선수가 0년차로 보이던 문제(검수 11-08) */
    return `<div class="abr" data-a="person" data-v="abr:${a.id}" role="button" tabindex="0">${a.from!=null?badge(a.from,26):''}<div><b>${esc(a.name)} <span class="small muted">${esc(a.pos)}${a.foreign?` · 외국인`:''}</span></b>
      <span class="small">${a.y}년 ${esc(lgTxt(a.how))} → <b>${esc(a.club)}${a.club!==a.lg?`(${lgName(a.lg)})`:''}</b>${a.yrs?` ${a.yrs}년 ${usdKw(a.amt*a.yrs)}`:''}${a.fee?` · 포스팅 비용 ${money(a.fee)}`:''}${(a.mv||[]).map(m=>` · ${m.y} ${esc(m.f)}→${esc(m.t)} 이적`).join('')}</span>
      ${a.lines.length?`<span class="small muted">${a.lines.slice(-3).map(l=>ovsLineRow(a,l)).join('<br>')}</span>`:''}</div>
      <span class="pill ${a.back?'good':a.foreign||a.cand?'':'acc'}">${a.back?`${a.backY} 복귀`:a.end!=null?`${a.end} 은퇴`:a.cand?'관찰했던 후보':a.how==='KBO 퇴단'?'국내 리그 출신':a.foreign?'역수출':`해외 ${Math.max(0,yrs)}년차`}</span></div>`; };
  return csec('우리 선수의 해외 진출 의지',mine.length?`<div class="mlbl">${mine.map(({p,m})=>`<div class="mlb" data-a="player" data-v="${p.id}" role="button" tabindex="0">${avImg(p)}<div><b>${esc(p.name)} <span class="small muted">${posLabel(p)} · ${p.age}세 · 서비스 ${p.svc}년</span></b>
      <span class="fwk"><i style="width:${m}%;background:${postWant(p)?'#ff8a5b':'#e6b93b'}"></i></span><em>의지 ${m}${postWant(p)&&!ovsBeen(p)&&!postDone(p)?(postProt(p)?' · 다년 계약 중이라 포스팅을 요청하지 않음':(p.svc||0)>=postSvc()?' · 비시즌에 포스팅을 요청할 수 있음':' · 자격을 채우면 포스팅을 요청할 수 있음'):''}${postClause(p)?` · ${postClauseTxt(p)}`:''} · ${p.svc>=9?'해외 FA 가능':ovsBeen(p)?'포스팅 대상 아님(해외 이력)':p.svc>=postSvc()?(postDone(p)?'구단 주도 포스팅만 가능(FA 계약 이력)':'포스팅 자격 있음'):`포스팅까지 ${postSvc()-p.svc}년`}${p.svc>=postSvc()&&!ovsBeen(p)?(E=>` · 미국 프로야구 관심 ${E.lv} · 포스팅 비용 약 ${postUsd(E.fee[0],E.fee[1])}`)(postEst(p)):''}${p.postPromise?` · ${p.postPromise}년 포스팅 약속`:''}</em></div></div>`).join('')}</div>`:'<p class="small muted">해외 진출 의지가 눈에 띄는 선수가 없습니다.</p>')
    +`<p class="small muted">야망이 큰 선수일수록 의지가 높고, 활약할 때 언론이 "미국 프로야구 스카우트 집결" 같은 기사를 내면 더 오릅니다. 실력이 좋을수록 해외 구단이 부르니 의지가 낮아도 요청합니다. 서비스 ${postSvc()}년부터 구단 동의로 포스팅, 9년부터 해외 FA가 가능합니다. 포스팅이 성사되면 계약 보장액에 따라 포스팅 비용(2,500만 달러까지 20%, 다음 2,500만 달러 17.5%, 그 이상 15%)을 받습니다.</p>`
    +csec(`해외파 · 역수출 ${A.length}명`,`<div class="chips">${[['all','전체'],['mine','우리 구단 출신'],['kr','국내 선수'],['fo','외국인 역수출']].map(([k,l])=>`<button data-a="abf" data-v="${k}" class="${f===k?'on':''}">${l}</button>`).join('')}</div>
      <div class="abl">${L.map(row).join('')||'<p class="small muted">아직 해외로 나간 선수가 없습니다.</p>'}</div>`); }

