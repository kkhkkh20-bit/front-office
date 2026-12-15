/* ---------- 인물 관계도 ---------- */
const relEx=r=>r==null?null:r>=65?'smile':r<35?'angry':'flat';
const relCol=r=>r==null?'#5b6675':r>=65?'#3fbf6a':r>=45?'#e6b93b':'#e0564f';
function fanLabel(v){ return v>=70?'열광적':v>=55?'호의적':v>=40?'반신반의':v>=25?'싸늘함':'등 돌림'; }
function pressLabel(v){ return v>=70?'우호적':v>=55?'호의적':v>=40?'중립':v>=25?'비판적':'적대적'; }
function relPeople(){
  prInit(); const t=team(G.user); const B=bossOf(G.user); const m=G.mgr[G.user]; const C=G.coach?coachesOf(G.user):{};
  const top=[
    {k:'own',name:B.own.name,role:'구단주 · 모기업 회장',av:{persona:'own',pid:B.own.id,team:G.user,age:B.own.age,expr:relEx(t.trust),name:B.own.name},rel:t.trust,rl:'신뢰',lab:t.trust>=60?'두터운 신임':t.trust>=40?'지켜보는 중':t.trust>=25?'불신':'경질 검토',sub:`${OWNER[t.owner].label} · 친밀도 ${cwRapLbl(cwRap('own'))}`},
    B.ceo.self?{k:'ceo',name:B.ceo.name,role:'대표이사 사장 (겸 단장)',av:Object.assign(meAv(),{team:G.user}),rel:null,lab:'단장 겸임',sub:`예산 여유 ${money(budget().roomGoal)} · 단장이 사장을 겸함`}:{k:'ceo',name:B.ceo.name,role:'대표이사 사장',av:{persona:'staff',pid:B.ceo.id,team:G.user,age:B.ceo.age,name:B.ceo.name},rel:null,lab:'예산 창구',sub:`예산 여유 ${money(budget().roomGoal)} · 친밀도 ${cwRapLbl(cwRap('ceo'))}`}];
  const field=[];
  if(m)field.push({k:'mgr',name:m.name,role:m.interim?'감독대행':'1군 감독',av:{persona:'mgr',pid:m.id,team:G.user,age:m.age,expr:relEx(m.rel),name:m.name},rel:m.rel,rl:'관계',lab:relLabel(m.rel),sub:m.fame>=70?'스타 감독':m.ego>=70?'고집 센 편':'무난한 성격'});
  for(const r of CKEYS){ const c=C[r]; if(!c)continue; const clan=m&&c.clan===m.id;
    field.push({k:'c:'+r,name:c.name,role:CROLE[r].l,av:{persona:'coach',pid:c.id,team:G.user,age:c.age,name:c.name},rel:staffRel(c,G.user,'gm'),rl:'단장 관계',lab:clan?'감독 사단':relLabel(staffRel(c,G.user,'gm')),sub:`${staffPending(c)?'합류 후':'현재'} 지도 ${dv(effC(c,G.user,'sk',1))} · 육성 ${dv(effC(c,G.user,'dv',1))}`}); }
  for(const [kind,L] of [['scout',G.scouts||[]],['analyst',anaList()]])for(const s of L){const rel=staffRel(s,G.user,'gm');field.push({k:(kind==='scout'?'sc:':'an:')+s.id,name:s.name,role:kind==='scout'?'스카우트 · '+staffRoleLabel(kind,s.role||'am'):'데이터팀 · '+staffRoleLabel(kind,s.role),av:{persona:'staff',role:kind==='scout'?'scout':'ana',pid:s.id,team:G.user,age:s.age,name:s.name},rel,rl:'단장 관계',lab:relLabel(rel),sub:'희망 '+staffRoleLabel(kind,staffProfile(s,kind).pref)});}
  const mine=playersOf(G.user).filter(p=>!p.ys);
  const core=[...mine].sort((a,b)=>ovr(b)-ovr(a)).slice(0,6); const sad=mine.filter(p=>(p.mor??60)<40&&!core.includes(p)).sort((a,b)=>(a.mor??60)-(b.mor??60)).slice(0,4);
  const capP=G.players[team(G.user).cap]; const capL=capP&&capP.team===G.user&&!core.includes(capP)&&!sad.includes(capP)?[capP]:[];
  const pl=[...capL,...core,...sad].map(p=>({k:'p:'+p.id,name:p.name,role:`${posLabel(p)} · ${p.age}세${p.promise&&p.promise.until>=G.day?' · 약속 중':''}`,av:p,rel:Math.round(p.mor??60),rl:'기분',lab:moodLabel(p.mor??60),sub:(team(G.user).cap===p.id?'주장 · ':'')+(core.includes(p)?'핵심 전력':capL.includes(p)?'선수단 영향력':'불만 선수')}));
  const gms=G.teams.filter(x=>x.id!==G.user).map(x=>{ const g=gmOf(x.id); const ni=negInfo(x.id);
    return {k:'gm:'+x.id,name:g?g.name:'단장대행',role:`${tfull(x)} 단장`,av:g?{persona:'gm',pid:g.id,team:x.id,age:g.age,female:g.f,expr:relEx(x.rel),name:g.name}:{name:'?'},rel:x.rel,rl:'친분',lab:relLabel(x.rel),sub:`${g?GMT[g.trait].l:''}${g&&g.ob&&obOf(g.ob)&&obOf(g.ob).mine?' · 우리 구단 출신':''} · ${ni.free?'맞대결 중':`협상 ${ni.left}/${ni.cap}`}`,tid:x.id}; }).sort((a,b)=>b.rel-a.rel);
  const fan=Math.round(G.pr.fan), pr=Math.round(G.pr.press);
  const out=[
    {k:'fan',name:'팬',role:`${tfull(t)} 팬덤`,av:{persona:'staff',pid:'fan'+G.user,team:G.user,age:24,female:true,expr:relEx(fan),name:'팬'},rel:fan,rl:'여론',lab:fanLabel(fan),sub:`구단 인기 ${Math.round(t.pop*100)}`},
    {k:'press',name:'언론',role:'야구 담당 기자단',av:{persona:'agent',pid:'press'+G.user,team:G.user,age:38,expr:relEx(pr),name:'언론'},rel:pr,rl:'논조',lab:pressLabel(pr),sub:`최근 기사 ${(G.news||[]).filter(n=>n.d>=G.day-14).length}건`}];
  for(const ag of agActive()){ const cl=faLive()?agClients(ag):[]; const dl=(ag.deals&&ag.deals[G.user])||0; if(!cl.length&&!dl&&agRel(ag)===50)continue; const r=agRel(ag);
    out.push({k:'agt:'+ag.id,name:ag.name,role:`${ag.firm} · ${AG_SIZE[ag.size]}${cl.length?` · FA 고객 ${cl.length}명`:''}`,av:{persona:'agent',pid:'agt'+ag.id+ag.name,age:agAge(ag),female:!!ag.female,expr:relEx(r),name:ag.name},rel:r,rl:'친분',lab:agRelLab(r),sub:(AG_STYLE[ag.style]||AG_STYLE.rel).l+' 에이전트'}); }
  const reps=pressInit().map(r=>({k:'rep:'+r.id,name:r.name,role:`${r.outlet} 기자`,av:{persona:'agent',pid:r.id+r.name,age:r.age,female:r.female,expr:relEx(r.rel),name:r.name},rel:Math.round(r.rel),rl:'관계',lab:relLabel(r.rel),sub:`${PR_STYLE[r.style].l} · ${r.field}`}));
  return [['구단 수뇌부',top],['코치·스카우트·데이터팀',field],['선수단',pl],['다른 구단 단장',gms],['바깥',out],['기자단',reps]];
}
function relKey(x){ return x.k.startsWith('p:')?['player',x.k.slice(2)]:['person',x.k]; }
function dChip(k){ const d=relDelta(k); const pub=k==='fan'||k==='press'; return d?`<i class="rd ${d>0?'up':'dn'}">${d>0?'▲':'▼'}${pub?Math.abs(d):''}</i>`:''; } /* 사람 사이 관계는 수치 대신 방향만(사용자 11-14) */
function relCard(x){ const [a,v]=relKey(x);
  return `<button class="rp" data-a="${a}" data-v="${v}">${avImg(x.av)}<span class="rp-t"><b>${esc(x.name)}</b><i>${esc(x.role)}</i><em>${esc(x.sub||'')}</em></span>
    <span class="rp-r">${x.rel!=null?`<span class="rp-n"><b class="num" style="color:${relCol(x.rel)}">${(x.k==='fan'||x.k==='press')?x.rel:''}</b>${dChip(x.k)}</span>${relBar(x.rel)}<i>${esc(x.rl)} · ${esc(x.lab)}</i>`:`<i class="rp-tag">${esc(x.lab)}</i>`}</span></button>`; }
/* 관계 지도: 나를 가운데 두고 안쪽은 구단 사람, 바깥 오른쪽은 다른 구단 단장 */
function relMap(groups){ const by={}; for(const [,L] of groups)for(const x of L)by[x.k]=x;
  const cx=158, cy=214; const nodes=[];
  const inner=[['own',-90],['ceo',-138],['mgr',180],['c:hc',142],[ (groups[2][1][0]||{}).k,104],['fan',58],['press',-42]];
  for(const [k,deg] of inner){ const x=by[k]; if(!x)continue; const r=deg===-90?100:94; nodes.push({x,px:cx+r*1.02*Math.cos(deg*Math.PI/180),py:cy+r*1.12*Math.sin(deg*Math.PI/180),s:22}); }
  const g=groups[3][1].slice().sort((a,b)=>a.tid-b.tid); g.forEach((x,i)=>{ const dy=-184+i*(368/Math.max(1,g.length-1)); nodes.push({x,gm:1,px:cx+82+58*Math.sqrt(Math.max(0,1-(dy/196)**2)),py:cy+dy,s:18}); });
  const line=n=>`<line x1="${cx}" y1="${cy}" x2="${n.px.toFixed(1)}" y2="${n.py.toFixed(1)}" stroke="${relCol(n.x.rel)}" stroke-opacity="${n.x.rel==null?.35:.75}" stroke-width="${n.x.rel==null?1.2:1+Math.max(0,n.x.rel-30)/22}" ${n.x.rel==null?'stroke-dasharray="3 3"':''}/>`;
  const node=(n,i)=>{ const [a,v]=relKey(n.x); const src=faceSVG(n.x.av); const lab=n.x.k.startsWith('gm:')?tshort(n.x.tid):n.x.k==='c:hc'?'수석코치':n.x.k==='mgr'?'감독':n.x.k==='own'?'구단주':n.x.k==='ceo'?'사장':n.x.name;
    return `<g class="rm-n" data-a="${a}" data-v="${v}"><circle cx="${n.px.toFixed(1)}" cy="${n.py.toFixed(1)}" r="${n.s+2.5}" fill="#0f141a" stroke="${relCol(n.x.rel)}" stroke-width="2.5"/>
      ${src?`<image href="${src}" x="${(n.px-n.s).toFixed(1)}" y="${(n.py-n.s).toFixed(1)}" width="${n.s*2}" height="${n.s*2}" clip-path="url(#rmc${i})"/>`:''}
      <clipPath id="rmc${i}"><circle cx="${n.px.toFixed(1)}" cy="${n.py.toFixed(1)}" r="${n.s}"/></clipPath>
      <text x="${(n.gm?n.px+n.s+6:n.px).toFixed(1)}" y="${(n.gm?n.py+4:n.py+n.s+14).toFixed(1)}" text-anchor="${n.gm?'start':'middle'}" class="rm-l">${esc(lab)}${n.x.rel!=null?` <tspan fill="${relCol(n.x.rel)}">${['own','fan','press'].includes(n.x.k)?(n.x.rl?esc(n.x.rl)+' ':'')+n.x.rel:esc(n.x.lab||'')}</tspan>`:''}</text></g>`; }; /* 사람 사이 관계는 말로(구단주 신뢰·팬·언론 지수만 숫자) */
  const t=team(G.user);
  return `<svg class="relmap" style="max-width:570px" viewBox="-28 0 500 432" role="img" aria-label="관계 지도">
    <ellipse cx="${cx}" cy="${cy}" rx="96" ry="105" fill="none" stroke="#2a333e" stroke-dasharray="2 4"/>
    <text x="8" y="18" class="rm-g">구단 안</text><text x="392" y="18" text-anchor="end" class="rm-g">다른 구단 단장</text>
    ${nodes.map(line).join('')}
    <circle cx="${cx}" cy="${cy}" r="27" fill="${tpal(t)[0]}" stroke="#e8ecf3" stroke-width="2"/><text x="${cx}" y="${cy-2}" text-anchor="middle" class="rm-me">단장</text><text x="${cx}" y="${cy+12}" text-anchor="middle" class="rm-me2">${esc(t.city)}</text>
    ${nodes.map(node).join('')}</svg>
    <p class="small muted">선 색은 관계(초록 좋음 · 노랑 보통 · 빨강 나쁨), 굵기는 깊이입니다. 점선은 관계 지표가 없는 사람입니다. 얼굴을 누르면 인물 정보가 열립니다.</p>`; }
function relView(){ const groups=relPeople();
  const warn=[]; const t=team(G.user); const m=G.mgr[G.user];
  if(t.trust<25)warn.push(`구단주 신뢰 ${ownerTrustText(t.trust)} · ${ownerFireNotice(t)}`); if(m&&m.rel<35)warn.push(`감독과의 관계 ${relLabel(m.rel)}: 콜업·말소 요청과 운영 기조가 잘 먹히지 않습니다.`);
  const sad=groups[2][1].filter(x=>x.rel<40).length; if(sad)warn.push(`불만 선수 ${sad}명: 기분이 낮으면 경기력이 떨어집니다.`);
  const G2=groups.filter(([,L])=>L.length); const it=inTabs('relv',[['map','한눈에'],['network','내 인맥'],...G2.map(([h,L])=>[h,`${h} ${L.length}`])],'map'); /* 지도와 사람 묶음을 안쪽 탭으로 */
  const W=warn.length?`<div class="note bad">${warn.map(esc).join('<br>')}</div>`:''; const g=G2.find(([h])=>h===it.cur);
  if(it.cur==='network')return it.bar+personalNetworkUI();
  const bulk=g&&relBulkKind(g[0]);if(bulk)return it.bar+csec(g[0],relBulkGroup(bulk,g[1]),relBulkModeButton(bulk)).replace('<section class="card">','<section class="card rel-bulk-group">');
  return it.bar+(g?csec(g[0],`${g[0]==='선수단'?'<p class="small muted">이 목록은 선수 기분(사기)을 보여 줍니다. 단장 개인 친밀도와 교류 기록은 ‘내 인맥’에서 보세요.</p>':''}<div class="rpg">${g[1].map(relCard).join('')}</div>`):relText(groups,W)); }
/* owner 12-03 ("관계도 지도 촌스러우니까 글로"): the circle map became a text overview: one column per group, each person a row with role and a coloured relationship word; rows open the person card */
function relText(groups,W){ const row=x=>{ const [a,v]=relKey(x); return `<tr data-a="${a}" data-v="${v}"><td><b>${esc(x.name)}</b><span class="rt-role">${esc(x.role)}</span></td><td class="rt-r">${x.rel!=null?`<b style="color:${relCol(x.rel)}">${esc(x.lab)}</b>${dChip(x.k)}<span class="rt-l">${esc(x.rl)}${(x.k==='fan'||x.k==='press')?' '+x.rel:''}</span>`:`<span class="rt-l">${esc(x.lab)}</span>`}</td></tr>`; };
  return `${W}<div class="rel-text ws-own">${groups.filter(([,L])=>L.length).map(([h,L])=>`<section class="card rt-g"><h3>${esc(h)} <em>${L.length}</em></h3><div class="rt-sc"><table class="rt-t"><tbody>${L.map(row).join('')}</tbody></table></div></section>`).join('')}</div>`; }
/* 홈: 핵심 관계 한 줄 */
function relStrip(){ if(G.gameOver||G.unemp)return ''; const gs=relPeople(); const pick2=k=>{ for(const [,L] of gs)for(const x of L)if(x.k===k)return x; return null; };
  const L=['own','mgr','fan','press'].map(pick2).filter(Boolean); const g=gs[3][1]; if(g.length)L.push(g[0],g[g.length-1]);
  return `<section class="card relstrip"><div class="row between"><h2 class="sec">관계</h2><button class="btn small" data-a="go" data-v="club:rel">관계도</button></div>
    <div class="rs">${L.map(x=>{ const [a,v]=relKey(x); return `<button data-a="${a}" data-v="${v}">${avImg(x.av)}<b>${esc(x.k==='own'?'구단주':x.k==='mgr'?'감독':x.k==='fan'?'팬':x.k==='press'?'언론':tshort(x.tid)+' 단장')}</b><span style="color:${relCol(x.rel)}">${(x.k==='fan'||x.k==='press')?x.rel:esc(x.lab)}${dChip(x.k)}</span></button>`; }).join('')}</div></section>`; }
/* 인물 카드 시트 */
/* 같은 묶음(코치·스카우트·데이터팀, 선수단, 다른 구단 단장, 기자단 등) 안에서 이전·다음 사람으로 바로 넘긴다(카페 11-10) */
function peopleGroup(k,groups){
  if(k.startsWith('p:')){const p=G.players[+k.slice(2)];if(!p)return null;const L=p.team!=null?Object.values(G.players).filter(q=>q.team===p.team):Object.values(G.players).filter(q=>q.team==null&&!!q.prospect===!!p.prospect&&!!q.fdPool===!!p.fdPool);return ['선수 목록',L.map(p=>({k:'p:'+p.id,name:p.name}))];}
  return (groups||relPeople()).find(([,L])=>L.some(p=>p.k===k))||null;
}
/* 목록에서 열린 순서를 보관한다. 관계 수치가 변해도 면담 도중 줄이 재정렬되지 않는다. */
function peopleCapture(k,el){
  if(!el&&(UI.person||UI.sheet!=null||UI.meet)&&UI.peopleBrowse?.g===G&&UI.peopleBrowse.keys.includes(k))return;
  const group=peopleGroup(k);if(!group){UI.peopleBrowse=null;return;}
  const root=el?.closest('#app main.content')&&el.closest('.rpg,tbody,.tgrid,.cgrid,.fl,.st-list,.relmap');
  const allowed=new Set(group[1].map(p=>p.k)),keys=root?[...root.querySelectorAll('[data-a="person"],[data-a="player"]')].map(e=>e.dataset.a==='player'?'p:'+e.dataset.v:e.dataset.v).filter(k=>allowed.has(k)||k.startsWith('p:')&&!!G.players[+k.slice(2)]):[]; /* a captured player list keeps every club in its order (Codex review 12-02: next skipped other clubs) */
  const list=[...new Set(keys)];UI.peopleBrowse={g:G,label:root?'현재 목록':group[0],keys:list.includes(k)?list:group[1].map(p=>p.k)};
}
function peopleInfo(k,groups){
  const group=peopleGroup(k,groups);if(!group)return null;const by=new Map(group[1].map(p=>[p.k,p])); if(UI.peopleBrowse?.g===G)for(const x of UI.peopleBrowse.keys)if(!by.has(x)&&x.startsWith('p:')){const q=G.players[+x.slice(2)];if(q)by.set(x,{k:x,name:q.name});}
  const saved=UI.peopleBrowse,keys=saved?.g===G&&saved.keys.includes(k)?saved.keys:group[1].map(p=>p.k),L=keys.filter(k=>by.has(k)).map(k=>by.get(k)),i=L.findIndex(p=>p.k===k);
  return i>=0?{L,i,label:saved?.g===G&&saved.keys.includes(k)?saved.label:group[0]}:null;
}
function peopleCurrent(){return UI.sheet!=null?'p:'+UI.sheet:UI.person||((UI.meet?.k==='pl'?'p:':UI.meet?.k==='gm'?'gm:':'')+(UI.meet?.id??''));}
function relNav(k,gs){const info=peopleInfo(k,gs);if(!info||info.L.length<2)return '';const {L,i,label}=info;
  const button=(d,text)=>{const p=L[(i+d+L.length)%L.length];return `<button type="button" class="btn small" data-a="peopleStep" data-v="${d}" title="${text}: ${esc(p.name)}" aria-label="${text}: ${esc(p.name)}">${d<0?'‹ ':''}${text}${d>0?' ›':''}</button>`;};
  return `<nav class="ps-nav" aria-label="같은 목록 인물 이동">${button(-1,'이전')}<span class="people-position${staffPerson(k)?' nolink':''}"><span title="${esc(label)}">${esc(L[i].name)}</span><b>${i+1} / ${L.length}</b></span>${button(1,'다음')}</nav>`;
}
function peopleStep(d){
  d=+d;if(d!==1&&d!==-1)return;const k=peopleCurrent(),info=peopleInfo(k);if(!info||info.L.length<2)return;
  const next=info.L[(info.i+d+info.L.length)%info.L.length].k;UI.peopleBrowse={g:G,label:info.label,keys:info.L.map(p=>p.k)};
  if(UI.meet&&!meetOver()){
    const old=UI.meet,kind=next.startsWith('p:')?'pl':next.startsWith('gm:')?'gm':null;if(!kind)return;
    meetOpen(kind,+next.split(':')[1]);if(UI.meet!==old){UI.meet.bs=old.bs!=null&&kind==='pl'?+next.slice(2):null;UI.meet.bp=old.bp?(kind==='gm'?next:old.bp):null;UI.meet.returnDetail=old.returnDetail;UI.meet.returnY=old.returnY;}return;
  }
  const tab=UI.ptab,y=sheetScrollY();UI.relK=next;
  if(next.startsWith('p:')){A.player(next.slice(2));if(tab&&[...document.querySelectorAll('#sheet [data-a="ptab"]')].some(b=>b.dataset.v===tab)){UI.ptab=tab;renderSheet();}}
  else A.person(next);
  sheetScrollTo(y);
}
function personSheet(k){ if(String(k).startsWith('ovp:'))return ovPlayerSheet(String(k).slice(4)); if(String(k).startsWith('ovc:')){ const v=String(k).slice(4); setTimeout(()=>{ if(UI.person===k){ UI.person=null; A.ovlClub(v); } },0); return ''; } /* owner 12-03: clubs are pages now (16h_club_page.js) */ const gs=relPeople(); let x=null; for(const [,L] of gs)for(const y of L)if(y.k===k)x=y; if(!x)x=personX(k); if(!x)return '';
  const t=team(G.user); const sec=(h,b)=>b?`<div class="ps-s"><div class="eyebrow">${h}</div>${b}</div>`:'';
  const btn=(l,a,v,pri)=>`<button class="btn ${pri?'primary':''}" data-a="${a}" data-v="${v}">${l}</button>`;
  let info=x.info||'', infoPF=null, moves=[], fx=[], acts=x.acts||[], recent=''; /* infoPF: 인물 카드 틀이 있을 때 카드와 겹치는 줄을 뺀 정보 */ /* info·acts: 떠난 사람 카드(personGone) */
  if(k==='own'){ const B=bossOf(G.user); const s=goalStatus(); const w=OWNER[t.owner].w;
    info=`<p>${esc(OWNER[t.owner].msg)} ${esc(OWNTRAIT[t.owner])}</p><p class="small muted">평가 비중 · 순위 ${w[0]} · 재정 ${w[2]} · 여론 ${w[3]}</p>${s?`<p class="small">목표: ${goalRankTxt(s.rank.t,s.rank.pre)} ${s.rank.ok==null?'':s.rank.ok?'(달성 중)':'(미달)'} · 팬 여론 ${s.fan.t} 이상 ${s.fan.ok?'(달성 중)':'(미달)'}</p>`:''}<p class="small">친밀도 ${cwRapLbl(cwRap('own'))} · 관심사 ${CW_SECL[cwSec()]} · ${CW_ATT[cwAtt('own')]}${cwOrdLine()?` · ${esc(cwOrdLine())}`:''}</p>`;
    moves=['매달 말 보고: 순위, 팬 여론, 언론 논조, 예상 적자 보전을 봅니다','시즌 결산: 목표 달성 여부와 언론 논조를 크게 봅니다','홈경기 동석 초대를 받아 함께 보면 친밀도가 오릅니다(신뢰와 별개)'];
    fx=[`모기업 지원 한도가 신뢰에 따라 달라집니다. 지금 한도 ${money(supportCap(t))}`,ownerFireNotice(t)];
    recent=(G.ownerLog||[]).slice(0,3).map(o=>`<div class="ps-r"><span class="pill ${o.mood==='만족'?'good':o.mood==='관망'?'':'bad'}">${o.m}월 ${o.mood}</span> <span class="small">신뢰 ${ownerTrustText(o.trust)} (${o.delta>=0?'+':''}${o.delta})</span></div>`).join('');
    acts=[btn('구단주에게 요청','go','club:owner',1),btn('재정','go','club:fin')]; }
  else if(k==='ceo'){ const B=bossOf(G.user); const b=budget();
    info=`<p>${esc(B.ceo.car)}. 구단주의 뜻을 단장에게 전하고, 연봉·운영비 집행을 맡습니다.</p><p class="small">올해 예산 여유 <b>${money(b.roomGoal)}</b> · 지원 한도 ${money(supportCap(t))}</p>`;
    moves=['홈경기를 함께 보면 친밀도가 오르며, 승리하면 더 오릅니다. 두 달 넘게 함께 보지 않으면 조금씩 낮아집니다','친밀도가 높을수록 운영비·시설 투자 요청이 잘 통합니다. 구단주 쪽이 더 크게 작용합니다','지원 한도 자체는 구단주 신뢰를 따릅니다'];
    fx=['예산을 넘겨 쓰면 구단주 재정 평가가 나빠집니다'];
    acts=[btn('재정','go','club:fin',1),btn('구단주·목표','go','club:owner')];
    if(B.ceo.self){ const P=G.gmLeg&&G.gmLeg.pres; info=`<p>${esc(B.ceo.name)} 단장이 ${P&&P.took!=null?P.took+'년부터 ':''}대표이사(사장)를 겸하고 있습니다${P&&P.prevCeo?` (전임 ${esc(P.prevCeo.name)} 사장 퇴임)`:''}. 구단주에게 직접 보고하고 연봉·운영비 집행도 함께 맡습니다.</p><p class="small">올해 예산 여유 <b>${money(b.roomGoal)}</b> · 지원 한도 ${money(supportCap(t))}</p>`; moves=['사장 지시·동석 초대·사장 친밀도는 없습니다','지원 한도는 구단주 신뢰를 따릅니다','구단을 떠나면 그 구단에 새 사장이 옵니다']; } }
  else if(k==='mgr'){ const m=G.mgr[G.user]; const C=coachesOf(G.user); const clan=CKEYS.filter(r=>C[r]&&C[r].clan===m.id).map(r=>C[r].name);
    info=`<p class="small">${esc(m.career||'')} · ${m.age}세 · 계약 ${m.yrs}년 남음 · 연봉 ${money(m.sal)}</p><p class="small muted">${m.ego>=70?'고집이 셉니다':m.ego<=35?'유연한 편입니다':'고집은 보통입니다'} · ${m.fame>=70?'스타 감독':m.fame<=35?'인지도 낮음':'인지도 보통'} · ${m.small>=62?'작전 야구':m.small<=38?'선 굵은 야구':'작전 보통'} · ${mgrYouthWord(m.youth)}</p>${clan.length?`<p class="small">사단: ${clan.map(esc).join(', ')}</p>`:''}`;
    moves=['트레이드: 포지션별 전력이 좋아지면 오르고, 약해지거나 주전·유망주(육성형 감독)를 내주면 내려갑니다','결정 이벤트: 연패 때 감독을 믿어 주면 오르고, 출전을 약속하는 등 감독 권한에 끼어들면 내려갑니다','보강 약속: 지키면 크게 오르고, 어기면 크게 내려갑니다','운영 기조 지시: 감독이 받아들이면 조금 오르고, 거부하면 크게 내려갑니다'];
    fx=['사이가 좋으면 선수단 경기력이 조금 오르고, 나쁘면 떨어집니다','콜업·말소 요청, 운영 기조, 휴식·투수 관리 지시를 얼마나 따르는지','어느 정도 가까워지면 선수 정보에서 감독의 잠재력 예측이 보입니다','자존심이 높고 명성이 높을수록 같은 관계에서도 덜 따릅니다'];
    acts=[btn('감독·요청','go','staff:mreq',1),btn('코치진','go','staff:coach')];
    recent=(G.mail||[]).filter(x=>x.from==='감독실').slice(0,3).map(x=>`<div class="ps-r small">${dsh(x.day)} · ${esc(x.subj)}</div>`).join(''); }
  else if(k.startsWith('c:')){const ref=k.slice(2),c=coachesOf(G.user)[ref]||staffOwned('coach',ref);if(!c)return '';const r=c.role;const m=G.mgr[G.user];
    info=`<p class="small">${esc(c.car)} · ${c.age}세 · 연봉 ${money(c.sal)}</p><p>${esc(c.ax?'선수 육성을 돕는 보조 코치입니다.':CROLE[r].d)}</p><p class="small">지도력 ${dv(effC(c,G.user,'sk',1))} · 육성 ${dv(effC(c,G.user,'dv',1))}(감독 궁합 반영)</p>`;
    if(!fmOn())infoPF=`<div class="ps-duty"><span>감독 궁합 반영</span><span>지도 ${rchip(effC(c,G.user,'sk',1))}</span><span>육성 ${rchip(effC(c,G.user,'dv',1))}</span></div>`;
    moves=[c.clan&&m&&c.clan===m.id?`${m.name} 감독 사단입니다. 감독이 바뀌면 함께 떠날 수 있습니다`:'감독 사단이 아닌 구단 코치입니다'];
    fx=[c.ax?'선수 육성 보조':CROLE[r].g===2?'2군 선수 성장 속도':'1군 경기력과 성장 속도'];
    acts=[btn('코치진','go','staff:coach',fmOn())]; }
  else if(k.startsWith('gm:')){ const tid=+k.slice(3); const o=team(tid); const g=gmOf(tid); const ni=negInfo(tid); const c=gmContactView(tid);
    const gmOb=g&&g.ob&&obOf(g.ob)?`<p class="small muted">선수 시절: ${esc(tshort(obOf(g.ob).team))} ${esc(obOf(g.ob).pos)} · ${obOf(g.ob).seasons}시즌 · 통산 WAR ${obOf(g.ob).war}</p>`:'';
    infoPF=`${gmOb}<p class="small">${esc(needText(tid))}</p>`;
    info=`<p class="small">${g?`${g.age}세 · ${esc(g.car)} · ${g.since}년부터 재임`:'단장대행 체제'}${g&&g.ob?obTag(g.ob):''}</p>${gmOb}${g?`<p><span class="pill acc">${GMT[g.trait].l}</span> ${esc(GMT[g.trait].d)}</p>`:''}<p class="small">${esc(needText(tid))}</p>
      <p class="small">${ni.free?`<b style="color:#6fe39a">맞대결 중 · 남은 협상 ${ni.left}/${ni.cap}</b>`:`이번 달 남은 협상 <b>${ni.left}</b>/${ni.cap} ${ni.cap>NEG_MONTH?' · 친분 덕에 1회 추가':ni.cap<NEG_MONTH?' · 친분이 낮아 1회 줄어듦':''}`}</p>`; infoPF+=info.slice(info.lastIndexOf('<p class="small">'));
    moves=['안부 연락은 조금, 식사는 꽤 친분을 올립니다. 의리파는 더 쉽게, 강경파는 더디게 오릅니다','거래가 성사되면 오르고, 헐값 제안은 깎입니다','강경파 단장에게 한 달에 여러 번 거절당하면 조금 깎입니다'];
    fx=['친분이 높을수록 같은 선수를 더 싸게 넘깁니다','아주 가까우면 월 협상이 1회 늘고, 사이가 나쁘면 1회 줄어듭니다','사이가 서먹하면 상대가 원하는 것을 읽기 어렵습니다'];
    const tr=(G.trades||[]).filter(z=>z.with===tid).slice(-3).reverse(); recent=tr.map(z=>`<div class="ps-r small">${z.y} ${dsh(z.d)} · 보냄 ${esc(z.give.join(', ')||'없음')} ↔ 받음 ${esc(z.get.join(', ')||'없음')}</div>`).join('');
    acts=[btn('트레이드 협상','tpartnerGo',tid,1),`<button class="btn" data-a="gmCall" data-v="${tid}" ${c.call!=null&&c.call>G.day-14?'disabled':''}>안부 연락</button>`,`<button class="btn" data-a="gmMeal" data-v="${tid}" ${c.meal!=null&&c.meal>G.day-30?'disabled':''}>식사 (1천만)</button>`]; }
  else if(k.startsWith('rep:')){ const r=repById(k.slice(4)); if(r){ const O=OUTLET_DEF[r.outlet]||{};
    info=`<p class="small">${esc(r.outlet)} · ${OUTLET_LEAN[O.lean]||''} · ${esc(O.d||'')}</p><p class="small">${PR_STYLE[r.style].l}: ${esc(PR_STYLE[r.style].d)} · 주로 ${esc(r.field)} · 영향력 ${'★'.repeat(r.inf)}</p>${repActs(r)}`;
    infoPF=`${O.d?`<p class="small muted">${esc(r.outlet)}: ${esc(O.d)}</p>`:''}${repActs(r)}`;
    moves=['인터뷰 요청에 응하고 성실하게 답하면 오르고, 거절·회피하면 내려갑니다','단독을 주면 크게 오르고, 다른 매체 기자는 조금 내려갑니다'];
    fx=['친분이 높을수록 우리 기사를 호의적으로 씁니다','친분이 낮으면 언론 플레이를 거절합니다','아주 가까우면 인터뷰 때 다른 구단 동향을 귀띔해 줍니다'];
    { const own=(G.news||[]).filter(n=>n.o===r.outlet&&n.by===r.name).slice(0,3); /* 본인이 쓴 기사만. 없으면 같은 매체 기사임을 밝힌다(백로그 210) */ recent=own.length?own.map(n=>`<div class="ps-r small">${dsh(n.d)} · ${esc(n.t)}</div>`).join(''):(G.news||[]).filter(n=>n.o===r.outlet).slice(0,3).map(n=>`<div class="ps-r small">${dsh(n.d)} · ${esc(r.outlet)} 기사 · ${esc(n.t)}</div>`).join(''); }
    acts=[btn('기자 목록','go','club:media')]; } }
  else if(k==='fan'){ const g=G.goals;
    info=`<p>팬 여론 ${x.rel} · ${x.lab}. 구단 인기 ${Math.round(t.pop*100)}.</p>${g&&g.y===G.year?`<p class="small">구단주 목표: 여론 ${g.fan} 이상</p>`:''}`;
    moves=['승패와 연승·연패','트레이드·FA 평가 기사, 신인 활약, 외국인 부진','콜업 여론 같은 결정 이벤트, 팬 행사'];
    fx=['관중 수입과 광고·상품 수입','구단주 월말 평가와 시즌 목표'];
    acts=[btn('여론·기자','go','club:media',1),btn('야구 갤러리','fbOpen',''),btn('마케팅','go','club:mkt')]; }
  else if(k==='press'){ info=`<p>언론 논조 ${x.rel} · ${x.lab}.</p>`;
    moves=['우호적 기사는 논조를 올리고, 비판 기사는 내립니다','감독·선수의 불만 표출, 트레이드 평점이 기사가 됩니다'];
    fx=['스폰서(광고) 수입','시즌 결산 때 구단주 신뢰에 직접 반영'];
    recent=(G.news||[]).slice(0,3).map(n=>`<div class="ps-r small">${dsh(n.d)} · ${esc(n.o)} · ${esc(n.t)}</div>`).join('');
    acts=[btn('여론·기자','go','club:media',1)]; }
  else if(k.startsWith('agt:')){ const ag=agById(+k.slice(4)); const cl=faLive()?agClients(ag):[]; const lg=(ag.log||[]).slice(-4).reverse();
    info=`<p class="small">${esc(ag.firm)} · ${AG_SIZE[ag.size]} · ${(AG_STYLE[ag.style]||AG_STYLE.rel).l}</p><p class="small muted">${esc((AG_STYLE[ag.style]||AG_STYLE.rel).d)}</p><p class="small">우리와 계약 ${(ag.deals&&ag.deals[G.user])||0}건${cl.length?` · 이번 겨울 고객 ${cl.map(p=>esc(p.name)).join(', ')}`:''}</p>${lg.length?`<p class="small muted">최근: ${lg.map(x=>`${esc(x.t)} ${x.v>0?'↑':'↓'}`).join(' · ')}</p>`:''}`;
    infoPF=lg.length?`<p class="small muted">최근: ${lg.map(x=>`${esc(x.t)} ${x.v>0?'↑':'↓'}`).join(' · ')}</p>`:'';
    moves=['요구에 가까운 제시, 역제안 수용, 계약 성사는 친분을 올립니다','낮은 제안, 역제안 무시, 협상 결렬은 친분을 깎습니다. 대형 에이전시는 더 크게 깎습니다'];
    fx=['요구 기준(친하면 낮게)','우선 제안·라스트 룩','다른 구단 제안을 얼마나 정확히 알려 주는지'];
    acts=[cl.length?btn('협상','faOpen',cl[0].id,1):btn('FA 시장','go','transfer:fa',1)]; } /* 협상실 버튼이 정의되지 않은 id를 넘기던 문제: 이번 겨울 첫 고객의 협상실로 */
  const d=relDelta(k); /* 관계를 움직이는 것·주는 영향은 본문 대신 i 설명으로 */ const relTip=moves.length||fx.length?hiI([moves.length?'관계를 움직이는 것\n'+moves.map(s=>'· '+s).join('\n'):'',fx.length?'관계가 주는 영향\n'+fx.map(s=>'· '+s).join('\n'):''].filter(Boolean).join('\n\n')):'';
  const PF=personProfileOf(k,!fmOn()); if(PF&&k==='mgr')info=''; else if(PF&&infoPF!=null)info=infoPF; /* 감독·코치: 선수 카드와 같은 큰 사진 카드·능력 차트·세부 능력(사진·나이·계약이 카드 안에 있다) */
  const relationship=x.rel!=null?`<div class="ps-rel"><b class="num" style="color:${relCol(x.rel)}">${(x.k==='fan'||x.k==='press')?x.rel:''}</b><div>${relBar(x.rel)}<span>${esc(x.rl)} · ${esc(x.lab)}${d?` · 최근 4주 ${(k==='fan'||k==='press')?(d>0?'+':'')+d:d>0?'가까워짐':'멀어짐'}`:''}${relTip}</span></div></div>`:`<div class="ps-rel"><span class="rp-tag">${esc(x.lab)}</span>${relTip}</div>`;
  if(PF?.header){
    const tabs=personTabs(k,PF,info,recent,sec,{relationship,actions:acts.join('')});
    return `<div class="scrim" data-a="closeSheet"><div class="sheet gut ps ps-pc ps-profile" data-stop="1" role="dialog" aria-label="인물 정보">
      ${tabs}${UI.personMsg?`<p class="note">${esc(UI.personMsg)}</p>`:''}
    </div></div>`;
  }
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut ps${PF?' ps-pc':''}" data-stop="1" role="dialog" aria-label="인물 정보">
    <div class="sheet-head"><div class="row" style="flex-wrap:nowrap">${PF?'':phWrap(avImg(x.av,true),cimgKey(x.av))}<div><div class="eyebrow">${esc(x.role)}</div><h2 class="sec${staffPerson(k)?' nolink':''}">${esc(x.name)}</h2><span class="small muted">${esc(x.sub||'')}</span></div></div><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
    ${relationship}
    ${PF?personTabs(k,PF,info,recent,sec):personTop(k)+info+relLikesCard(k)+(()=>{ try{ return personTimelineBox(relPlKey(k),'경력 이력'); }catch(e){ return ''; } })()+sec('최근',recent)}
    <div class="btns">${acts.join('')}</div>${UI.personMsg?`<p class="note">${esc(UI.personMsg)}</p>`:''}</div></div>`; }


/* 감독·코치·직원 인물 카드: 긴 구역(관계·연수·경력)은 카드 안 탭으로 나눈다(UI 3단계 3-0, 구단주 11-16 "드래그 없게").
   개요 탭에 사진 카드·세부 능력·면담 버튼을 두고, 아래 동작 버튼 줄은 탭과 상관없이 늘 보인다. */
function personTabs(k,PF,info,recent,sec,stack){
  const car=(()=>{ try{ return personTimelineBox(relPlKey(k),'경력 이력'); }catch(e){ return ''; } })()+sec('최근',recent), likes=relLikesCard(k), rest=PF.rest||'';
  const T=[['main','개요'],['rel','관계·성향'],...(PF.bio?.study||rest.includes('coach-study')?[['study','구단 지원 연수']]:[]),...(car?[['car','경력']]:[])].filter(([t])=>t!=='rel'||info||likes||/staff-more|network-person-note/.test(rest));
  const cur=T.some(t=>t[0]===UI.psTab)?UI.psTab:'main';
  const tabs=`<div class="${stack?'seg ptabs':'chips'} ps-tabs" role="tablist" aria-label="인물 정보 구역">${T.map(([t,l])=>`<button type="button" role="tab" data-a="psTab" data-v="${t}" class="${t===cur?'on':''}" aria-selected="${t===cur}">${l}</button>`).join('')}</div>`;
  if(stack){
    // Keep one identity and one set of real controls on every tab. A tab
    // switches just the body. No copy of a button survives below the card.
    const bio=PF.bio,details=rest+info+likes;
    const actions=(bio?.talk||'')+stack.actions;
    const toolbar=actions?`<div class="pf-toolbar"><div class="ps-actions">${actions}</div></div>`:'';
    const feedback=bio?.feedback?`<div class="ps-feedback" role="status">${bio.feedback}</div>`:'';
    const status=`<div class="player-state-strip ps-state">${stack.relationship}${bio?.preference||''}</div>`;
    return `<div class="ps-stack${bio?' staff-bio':''}"${bio?` data-staff-id="${esc(bio.id)}" data-staff-kind="${bio.kind}"`:''}>
      <div class="pf-topnav">${PF.header}${toolbar}${feedback}${tabs}${status}</div>
      <div class="ps-body pst-${cur}">
        <div class="ps-pane" data-pst="main">${PF.html}</div>
        ${details?`<div class="ps-pane ps-staff" data-pst="rel"><section class="card ps-rel-card"><div class="ui-bar"><h3>${navIco('users')} 관계·성향</h3>${bio?.traits||''}</div>${details}</section></div>`:''}
        ${bio?.study?`<div class="ps-pane" data-pst="study">${bio.study}</div>`:''}
        ${car?`<div class="ps-pane" data-pst="car">${car}</div>`:''}
      </div>
    </div>`;
  }
  return `${tabs}
    <div class="ps-body pst-${cur}">${rest?`<div class="ps-pane ps-staff" data-pst="main rel study">${rest}</div>`:''}<div class="ps-pane" data-pst="main">${PF.html}</div>${info||likes?`<div class="ps-pane" data-pst="rel">${info}${likes}</div>`:''}${car?`<div class="ps-pane" data-pst="car">${car}</div>`:''}</div>`;
}

/* 관계 화면 사람 → 인물 이력부 키 */
function relPlKey(k){ if(k==='mgr')return plKeyMgr(G.mgr[G.user]); if(k.startsWith('c:')){ const ref=k.slice(2), c=coachesOf(G.user)[ref]||staffOwned('coach',ref); return plKeyCoach(c); } if(k.startsWith('gm:')){ const g=gmOf(+k.slice(3)); return g?'gm:'+g.id:null; } return null; }
