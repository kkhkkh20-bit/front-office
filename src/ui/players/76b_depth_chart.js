/* ===== 12-19 depth chart (owner 12-19: "서브 포지션까지 보여 줘야 함", the roster tab opens here).
   Per fielding spot: the starter of the shown lineup (gpShowDepth: the agreed game-plan lineup, else the manager's) and up to three backups who can
   play there (main position or a learned sub position, subsOf), 1군 first, then by posScore (the engine's own position value: bat + defAt there).
   Rotation and bullpen roles are the agreed game plan's (gplDefault) for our club, the manager's natural roles (gpPenOf) for others.
   Pure view data: reads the engine, never writes G, no RNG. dcData is also read by the rule tests. ===== */
const DC_POS=['C','1B','2B','3B','SS','LF','CF','RF','DH'];
function dcState(p,act){ if(!healthy(p))return p.injOut>0?'부상':p.susp>G.day?'정지':'출전 불가'; if(milServing(p))return '군 복무'; if(isAway(p))return '차출'; if(!act.has(p.id))return p.ys?'육성':'2군'; return ''; }
const dcTier=r=>r.st===''?0:r.st==='2군'||r.st==='육성'?1:2; /* 0 = can play for the 1군 today, 1 = healthy but in the farm, 2 = out */
function dcRow(p,k,st,at){ return {p,id:p.id,ab:k==='DH'?offV(p):posScore(p,k),def:k==='DH'?null:defAt(p,k),sub:k!=='DH'&&p.pos!==k,st,at:at||null}; }
function dcData(tid,vis){
  const ok=vis||(()=>true), own=tid===G.user&&!G.unemp, d=gpShowDepth(tid), act=new Set(actOf(tid).map(p=>p.id));
  const bats=playersOf(tid).filter(p=>!p.isP&&!(p.joinY>G.year)&&ok(p)), at={}; for(const k in d.ln)at[d.ln[k].id]=k;
  const pos={};
  for(const k of DC_POS){
    const s=d.ln[k]||null, can=p=>k==='DH'||p.pos===k||subsOf(p).includes(k);
    const L=bats.filter(p=>(!s||p.id!==s.id)&&can(p)).map(p=>dcRow(p,k,dcState(p,act),at[p.id])).sort((a,b)=>dcTier(a)-dcTier(b)||b.ab-a.ab);
    /* backups: not starting elsewhere (today's DH may still move into the field), healthy; farm players only after the 1군 bench */
    const back=L.filter(r=>dcTier(r)<2&&(!r.at||r.at==='DH'&&k!=='DH')).slice(0,3);
    const start=s?Object.assign(dcRow(s,k,'',k),{rest:own&&typeof rrToday==='function'&&rrToday(k,s)==='rest'}):null;
    pos[k]={k,start,back,all:(start?[start]:[]).concat(L)};
  }
  const P=id=>id!=null&&G.players[id]&&G.players[id].team===tid?G.players[id]:null;
  const D=own?gplDefault(tid):null, R=D?D.pen:gpPenOf(d.pen);
  const sp=(D?D.rot.map(P):d.sp).filter(Boolean);
  const seen=new Set(), pen=[[R.cl,'마무리'],[R.su[1],'셋업'],[R.su[0],'승리조'],[R.su[2],'승리조'],...R.mu.map(id=>[id,'추격조']),[R.lr,'패전조'],...R.mr.map(id=>[id,'중간계투'])]
    .map(([id,role])=>({p:P(id),role})).filter(x=>x.p&&!seen.has(x.p.id)&&seen.add(x.p.id));
  let next=null; try{ next=(projStarters(tid,1)[0]||{}).sp||null; }catch(e){}
  const out=bats.filter(p=>!healthy(p)||isAway(p)).map(p=>({p,st:dcState(p,act)})), bench=d.bench.filter(p=>!p.isP&&ok(p));
  return {tid,own,hand:d.gpH||null,pos,sp,pen,next,out,bench,ok}; }
/* team summary: plain means of current ability (ovr; public for every domestic club) over the shown 1군 depth. 타자 = the nine starters,
   투수 = rotation .65 + bullpen .35, 팀 = 타자 .55 + 투수 .45 (teamRating's split). Ranks among all clubs, memoized per draw */
function dcRate0(tid){ const d=gpShowDepth(tid), m=L=>L.length?avg(L.map(ovr)):0, bat=m(Object.values(d.ln)), pit=m(d.sp.slice(0,5))*.65+m(d.pen)*.35; return [bat*.55+pit*.45,bat,pit]; }
function dcRates(){ return viewMemo('dcRates:'+G.year+':'+G.day,()=>{ const by={}; for(const t of G.teams)by[t.id]=dcRate0(t.id); return by; }); }
function dcSum(tid){ const by=dcRates(), r=by[tid]||dcRate0(tid), ids=Object.keys(by), rk=i=>1+ids.filter(t=>by[t][i]>r[i]).length;
  const act=actOf(tid), pay=sum(act.map(p=>p.sal||0)), age=act.length?avg(act.map(p=>p.age)):0; let ci=null; try{ ci=capInfo(tid); }catch(e){}
  return {team:r[0],bat:r[1],pit:r[2],rk:[rk(0),rk(1),rk(2)],n:ids.length,pay,cap:ci,age}; }
/* dc-view */
function dcVis(tid){ const own=tid===G.user&&!G.unemp, all=!own&&leagueRatingsPublic(tid); return p=>own||all||!scoutReport(p).unseen||publicP(p); }
/* DC_REP: a deck snapshot (ladder) supplies its own exact reports while it draws through dcWithRep; null = the career world */
let DC_REP=null;
function dcWithRep(rep,fn){ const o=DC_REP; DC_REP=rep; try{ return fn(); } finally{ DC_REP=o; } }
function dcRep(p){ if(DC_REP)return DC_REP(p); const rp=scoutReport(p); return p.team===G.user?rpOwnView(p,rp):leagueCurrentReport(p,rp); }
function dcAbChip(v,rp){ return rp&&rp.exact?rchipG(Math.round(v),true):rchip(null); }
function dcStar(p,rp){ if(rp&&rp.snap)return ''; const T=rp&&rp.ofp!=null?potTierP(rp,p):null; return T?`<i class="dc-pt" title="${esc(potLine(p,rp,{short:1}))}">★${T.st}</i>`:'<i class="dc-pt q" title="잠재력 판단 불가">★?</i>'; }
function dcLine(r,cls){ const p=r.p, rp=dcRep(p), tag=r.rest?'<em class="dc-tg warn">휴식</em>':r.st?`<em class="dc-tg">${esc(r.st)}</em>`:'';
  return `<span class="dc-r${cls?' '+cls:''}${r.sub?' sub':''}">${r.no?`<i class="dc-no" title="타순">${r.no}</i>`:''}<i class="dc-mk" title="${r.sub?'서브 포지션':'주 포지션'}">${r.sub?'서':'주'}</i><b class="dc-nm">${esc(p.name)}</b>${tag}${dcAbChip(r.ab,rp)}${dcStar(p,rp)}</span>`; }
const DC_AREA={LF:'lf',CF:'cf',RF:'rf',SS:'ss','2B':'b2','3B':'b3','1B':'b1',C:'c',DH:'dh'};
function dcPosBox(D,k){ const X=D.pos[k], ok=D.ok, rows=[], n=X.all.filter(r=>ok(r.p)).length;
  if(X.start&&ok(X.start.p))rows.push(dcLine(X.start,'st')); else rows.push('<span class="dc-r st none">주전 없음</span>');
  for(const r of X.back)rows.push(dcLine(r,''));
  if(!X.back.length)rows.push(`<span class="dc-r none">${k==='DH'?'대기 타자 없음':'백업 없음'}</span>`);
  return `<button type="button" class="dc-box dc-pos${X.back.length?'':' thin'}" style="grid-area:${DC_AREA[k]}" data-a="${D.act||'dcPos'}" data-v="${D.tid}:${k}" aria-label="${POSK[k]} 후보 ${n}명 전체 보기"><span class="dc-h"><b>${POSS[k]}</b><em>${n}명</em></span>${rows.join('')}</button>`; }
function dcPitLine(p,label,D,cls){ const rp=dcRep(p), st=!healthy(p)?'부상':'';
  return `<span class="dc-r${cls?' '+cls:''}"><i class="dc-rl">${esc(label)}</i><b class="dc-nm">${esc(p.name)}</b>${D.next&&D.next.id===p.id?'<em class="dc-tg good">다음</em>':''}${st?`<em class="dc-tg">${st}</em>`:''}${rchipRep(rp)}${dcStar(p,rp)}</span>`; }
function dcStaff(D){ const ok=D.ok, sp=D.sp.filter(ok), pen=D.pen.filter(x=>ok(x.p));
  const rot=`<button type="button" class="dc-box dc-rot" data-a="${D.act||'dcPos'}" data-v="${D.tid}:SP" aria-label="선발 투수 전체 보기"><span class="dc-h"><b>선발</b><em>${sp.length}명</em></span>${sp.map((p,i)=>dcPitLine(p,(i+1)+'선발',D,'')).join('')||'<span class="dc-r none">선발 없음</span>'}</button>`;
  const bp=`<button type="button" class="dc-box dc-pen" data-a="${D.act||'dcPos'}" data-v="${D.tid}:RP" aria-label="불펜 투수 전체 보기"><span class="dc-h"><b>불펜</b><em>${pen.length}명</em></span>${pen.map(x=>dcPitLine(x.p,x.role,D,'')).join('')||'<span class="dc-r none">불펜 없음</span>'}</button>`;
  const bn=`<div class="dc-box dc-bench"><span class="dc-h"><b>${entryOn()?'1군 벤치':'벤치'}</b><em>${D.bench.length}명</em></span>${D.bench.map(p=>{ const rp=dcRep(p), sb=subsOf(p); return `<button type="button" class="dc-r" data-a="${D.pa||'player'}" data-v="${D.pv?esc(D.pv(p)):p.id}"><i class="dc-rl">${esc(POSS[p.pos]||'')}${sb.length?`<small>·${esc(sb.slice(0,2).map(x=>POSS[x]).join('·'))}</small>`:''}</i><b class="dc-nm">${esc(p.name)}</b>${rchipRep(rp)}${dcStar(p,rp)}</button>`; }).join('')||'<span class="dc-r none">없음</span>'}</div>`;
  return rot+bp+bn; }
function dcOut(D){ const L=D.out.filter(x=>D.ok(x.p)); if(!L.length)return `<div class="dc-box dc-out" style="grid-area:out"><span class="dc-h"><b>이탈 야수</b><em>0명</em></span><span class="dc-r none">없음</span></div>`;
  return `<div class="dc-box dc-out" style="grid-area:out"><span class="dc-h"><b>이탈 야수</b><em>${L.length}명</em></span>${L.slice(0,3).map(x=>`<button type="button" class="dc-r" data-a="player" data-v="${x.p.id}"><i class="dc-mk">${esc(POSS[x.p.pos]||'')}</i><b class="dc-nm">${esc(x.p.name)}</b><em class="dc-tg">${esc(x.st)}</em></button>`).join('')}${L.length>3?`<span class="dc-r none">외 ${L.length-3}명</span>`:''}</div>`; }
function dcMound(D){ const p=D.next; if(!p||!D.ok(p))return `<div class="dc-box dc-p" style="grid-area:p"><span class="dc-h"><b>${D.nextLab||'다음 선발'}</b></span><span class="dc-r none">미정</span></div>`;
  return `<button type="button" class="dc-box dc-p" style="grid-area:p" data-a="${D.pa||'player'}" data-v="${D.pv?esc(D.pv(p)):p.id}" aria-label="다음 선발 ${esc(p.name)}"><span class="dc-h"><b>${D.nextLab||'다음 선발'}</b></span><span class="dc-r st"><i class="dc-rl">${p.th||''}투</i><b class="dc-nm">${esc(p.name)}</b>${rchipRep(dcRep(p))}</span></button>`; }
function dcHead(tid,S,own){
  const opt=G.teams.map(t=>`<option value="${t.id}"${t.id===tid?' selected':''}>${esc(tname(t.id))}${t.id===G.user&&!G.unemp?' (우리)':''}</option>`).join('');
  const m=(l,v,x,tip)=>`<div class="dc-m"${tip?` title="${esc(tip)}"`:''}><span>${l}</span><b>${v}</b>${x?`<em>${x}</em>`:''}</div>`;
  const rk=i=>`${S.rk[i]}위`;
  const cap=S.cap?`${money(S.cap.pay)} / ${money(S.cap.cap)}`:'-';
  const help='야수 칸: 맨 위가 주전(경기 운영 계획 라인업, 없으면 감독 라인업), 아래는 그 자리를 볼 수 있는 백업입니다. 1군 선수를 먼저, 그다음 그 자리 능력(타격과 그 자리 수비) 순입니다. 주는 주 포지션, 서는 서브 포지션(숙련 50 이상)입니다. 숫자는 그 자리 능력, ★는 잠재력 평가입니다. 칸을 누르면 후보 전체 목록이 열립니다. 종합은 1군 주전 9명과 선발 5명·불펜의 현재 능력 평균이며 순위는 전체 구단 중 순위입니다.';
  return `<header class="dc-head"><label class="dc-club">${badge(tid,20)}<select data-a="rosterTeam" aria-label="구단 선택">${opt}</select></label>
    <div class="dc-sum">${m('팀 종합',rchip(S.team),rk(0))}${m('타자',rchip(S.bat),rk(1))}${m('투수',rchip(S.pit),rk(2))}${m(entryOn()?'1군 연봉':'연봉 합계',money(S.pay),'')}${m('샐러리캡',cap,'',S.cap?'샐러리캡 계산 금액 / 상한':'')}${m('평균 나이',S.age?S.age.toFixed(1)+'세':'-','')}</div>
    <div class="dc-tools">${own?'<button type="button" class="btn" data-a="go" data-v="roster:gplan">라인업 바꾸기</button><button type="button" class="btn" data-a="itab" data-v="roster:ent">엔트리</button>':''}${hiI(help)}</div></header>`; }
function dcView(tid,pre){
  const own=tid===G.user&&!G.unemp, D=dcData(tid,dcVis(tid)), S=dcSum(tid);
  const field=`<section class="card dc-field" aria-label="야수 뎁스 차트"><div class="dc-park" aria-hidden="true">${lfParkSVG()}</div><div class="dc-grid">${DC_POS.map(k=>dcPosBox(D,k)).join('')}${dcMound(D)}${dcOut(D)}</div></section>`;
  const staff=`<section class="card dc-staff" aria-label="투수진">${dcStaff(D)}</section>`;
  return `<div class="dc-page ws-own" data-dc="${tid}">${pre||''}${dcHead(tid,S,own)}<div class="dc-body">${field}${staff}</div></div>`; }
/* 12-19 lineup board (owner: other clubs' 라인업 shows the defence at a glance). Shared part, reused by the club page 라인업 tab and the
   pregame / next-opponent fields:
   - dcLineupBoard(tid,o) -> the depth chart's field grid with one box per position: batting order no., starter name, that position's ability
     (posScore, DH = offV; same visibility as the depth chart), sub-position mark, and the starting pitcher on the mound.
     o = {rows:[{p,pos,no}], sp:player, note:html} ; default rows = the manager's shown lineup (gpShowDepth) and next starter (projStarters).
   - dcAbH(p,pos) -> that ability as a chip (html) for lineupField cards (x.ovH). Read-only, no RNG. */
function dcAbH(p,pos){ if(!p||!pos||pos==='P'||!G.players[p.id])return undefined; try{ const r=scoutReport(p); if(!r||r.cur==null)return undefined; return rchipG(Math.round(dcRow(p,pos,'',0).ab),r.exact!==false); }catch(e){ return undefined; } } /* same visibility as the card's own number (lfOvr: scoutReport cur); hidden stays '-' */
function dcLineupRows(tid){ const d=gpShowDepth(tid), order=d.order||orderList(d.start,tid), posOf={}; for(const k in d.ln)posOf[d.ln[k].id]=k;
  let sp=null; try{ sp=(projStarters(tid,1)[0]||{}).sp||null; }catch(e){} if(!sp)sp=(d.sp||[])[0]||null;
  return {rows:order.map((p,i)=>({p,pos:posOf[p.id]||p.pos,no:i+1})),sp}; }
function dcLineupBoard(tid,o){ o=o||{}; const L=o.rows?o:dcLineupRows(tid), ok=o.ok||dcVis(tid), by={};
  for(const r of L.rows||[])if(r&&r.p&&DC_AREA[r.pos])by[r.pos]=r;
  const box=k=>{ const r=by[k]; if(!r)return `<div class="dc-box dc-pos dc-lub" style="grid-area:${DC_AREA[k]}"><span class="dc-h"><b>${POSS[k]}</b></span><span class="dc-r st none">없음</span></div>`;
    const p=r.p, see=ok(p), rw=dcRow(p,k,'',0), rp=see?dcRep(p):null, st=dcState(p,{has:()=>true});
    return `<button type="button" class="dc-box dc-pos dc-lub" style="grid-area:${DC_AREA[k]}" data-a="player" data-v="${p.id}" aria-label="${r.no?r.no+'번 ':''}${esc(POSK[k]||k)} ${esc(p.name)}"><span class="dc-h"><b>${POSS[k]}</b><em>${r.no?r.no+'번':''}</em></span><span class="dc-r st${rw.sub?' sub':''}"><i class="dc-mk" title="${rw.sub?'서브 포지션':'주 포지션'}">${rw.sub?'서':'주'}</i><b class="dc-nm">${esc(p.name)}</b>${st?`<em class="dc-tg">${esc(st)}</em>`:''}${see?dcAbChip(rw.ab,rp):rchip(null)}</span></button>`; };
  const sp=L.sp, mound=sp?`<button type="button" class="dc-box dc-p" style="grid-area:p" data-a="player" data-v="${sp.id}" aria-label="선발 ${esc(sp.name)}"><span class="dc-h"><b>선발</b><em>${esc(sp.th||'')}투</em></span><span class="dc-r st"><b class="dc-nm">${esc(sp.name)}</b>${ok(sp)?rchipRep(dcRep(sp)):rchip(null)}</span></button>`:'<div class="dc-box dc-p" style="grid-area:p"><span class="dc-h"><b>선발</b></span><span class="dc-r none">미정</span></div>';
  return `<div class="dc-lu" data-dc-lu="${tid}"><div class="dc-park" aria-hidden="true">${lfParkSVG()}</div><div class="dc-grid">${DC_POS.map(box).join('')}${mound}${o.note?`<div class="dc-box dc-lun" style="grid-area:out">${o.note}</div>`:''}</div></div>`; }
/* full candidate list for one box (shared sheet, sortable). v = 'tid:pos', pos one of DC_POS / SP / RP */
function dcSheet(v){ const [ts,k]=String(v).split(':'), tid=+ts; if(!G.teams.some(t=>t.id===tid))return '';
  const own=tid===G.user&&!G.unemp, D=dcData(tid,dcVis(tid)), ok=D.ok, act=new Set(actOf(tid).map(p=>p.id)), y=G.year;
  const line=p=>{ const h0=seasonTotal(p,y,'1군'); const h=(p.isP?h0&&h0.outs:h0&&h0.pa)?h0:null; if(!h)return '-'; return p.isP?`ERA ${pRate(h).era.toFixed(2)} · ${ipStr(h.outs)}이닝`:`${fmt3(bRate(h).avg)} · OPS ${fmt3(bRate(h).ops)} · ${h.hr}홈런`; };
  const ctEnd=p=>{ try{ return ctInfo(p)||p.foreign||(p.yrs||1)>1?String(ctLastSeason(p)):'단년'; }catch(e){ return '-'; } };
  const potV=rp=>{ try{ return potVal(rp); }catch(e){ return null; } };
  let rows, title, cols;
  const nameCol={k:'name',l:'이름',v:r=>r.p.name,f:r=>`<button type="button" class="lnk" data-a="player" data-v="${r.p.id}">${esc(r.p.name)}</button>`,cls:'stk'};
  const base=[{k:'age',l:'나이',v:r=>r.p.age},
    {k:'sal',l:'연봉',v:r=>r.p.sal||0,f:r=>money(r.p.sal||0)},{k:'ct',l:'계약 끝',v:r=>ctEnd(r.p),f:r=>`<span title="${esc(tContract(r.p))}">${esc(ctEnd(r.p))}</span>`},
    {k:'st',l:'상태',v:r=>r.lab,f:r=>r.lab?`<span class="dc-tg${r.lab.includes('주전')||/선발$/.test(r.lab)||r.lab==='마무리'?' good':''}">${esc(r.lab)}</span>`:'-'}];
  if(k==='SP'||k==='RP'){
    const role={}; D.sp.forEach((p,i)=>role[p.id]=(i+1)+'선발'); D.pen.forEach(x=>{ if(!role[x.p.id])role[x.p.id]=x.role; });
    const L=playersOf(tid).filter(p=>p.isP&&!(p.joinY>G.year)&&ok(p)), isSP=p=>/선발$/.test(role[p.id]||'')||!role[p.id]&&isSPr(p);
    rows=L.filter(p=>k==='SP'?isSP(p):!isSP(p)).map(p=>{ const rp=dcRep(p), st=dcState(p,act); return {p,rp,pot:potV(rp),lab:role[p.id]||st||'1군 대기'}; });
    title=k==='SP'?'선발 투수':'불펜 투수';
    cols=[nameCol,...base.slice(0,1),{k:'role',l:'역할',v:r=>posLabel(r.p)},{k:'cur',l:'능력',v:r=>r.rp.exact?r.rp.cur:null,f:r=>rchipRep(r.rp)},{k:'pot',l:'잠재',v:r=>r.pot,f:r=>potChip(r.rp,r.p)},
      {k:'rec',l:'기록',v:r=>{ const h=seasonTotal(r.p,y,'1군'); return h&&h.outs?-pRate(h).era:null; },f:r=>line(r.p)},...base.slice(1)];
  } else {
    const X=D.pos[k]; if(!X)return '';
    rows=X.all.filter(r=>ok(r.p)).map(r=>{ const rp=dcRep(r.p); return {...r,rp,pot:potV(rp),lab:r===X.start?(r.rest?'주전 · 휴식 예정':'주전'):r.at?(r.at==='DH'?'지명 주전':'다른 자리 주전'):r.st||(X.back.includes(r)?'백업':'1군 대기')}; });
    title=`${POSK[k]} 후보`;
    cols=[nameCol,...base.slice(0,1),{k:'pos',l:'포지션',v:r=>POSS[r.p.pos]||r.p.pos,f:r=>`${esc(POSS[r.p.pos]||r.p.pos)}${subsOf(r.p).length?`<span class="small muted"> · ${subsOf(r.p).map(x=>POSS[x]).join('·')}</span>`:''}`},
      {k:'ab',l:k==='DH'?'타격':'이 자리 능력',v:r=>r.ab,f:r=>`${dcAbChip(r.ab,r.rp)}${r.sub?' <i class="dc-mk sub" title="서브 포지션">서</i>':''}`},
      ...(k==='DH'?[]:[{k:'def',l:'수비',v:r=>r.def,f:r=>r.rp.exact?esc(String(dv(r.def))):'-'}]),
      {k:'pot',l:'잠재',v:r=>r.pot,f:r=>potChip(r.rp,r.p)},{k:'rec',l:'타격 기록',v:r=>{ const h=seasonTotal(r.p,y,'1군'); return h&&h.pa?bRate(h).ops:null; },f:r=>line(r.p)},...base.slice(1)];
  }
  UI.ls=UI.ls||{}; if(!UI.ls.dc||!cols.some(c=>c.k===UI.ls.dc.k))UI.ls.dc={k:k==='SP'||k==='RP'?'cur':'ab',dir:-1};
  const tbl=stbl('dc',cols,rows,{def:UI.ls.dc}).replace(/data-a="lsort"/g,'data-a="dcSort"');
  const links=own?`<div class="row dc-links"><button type="button" class="btn" data-a="go" data-v="roster:gplan">라인업·투수 역할 바꾸기</button><button type="button" class="btn" data-a="itab" data-v="roster:ent">엔트리 관리</button></div>`:'';
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut dc-sheet" data-stop="1"><div class="sheet-head"><div><div class="eyebrow">${esc(tname(tid))} · 뎁스 차트</div><h2 class="sec">${title} ${rows.length}명</h2></div><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
    ${links}${rows.length?tbl:'<p class="small muted">이 자리를 맡을 수 있는 선수가 없습니다.</p>'}</div></div>`; }
Object.assign(A,{
  dcPos(v){ UI.sheet=null; UI.game=null; UI.posSheet='dc:'+v; renderSheet(); },
  dcSort(v){ const k=String(v).split(':')[1]; const c=UI.ls&&UI.ls.dc; UI.ls=UI.ls||{}; UI.ls.dc={k,dir:c&&c.k===k?-c.dir:(['name','pos','role','st','ct'].includes(k)?1:-1)}; renderSheet(); }
});
