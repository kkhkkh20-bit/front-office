/* ===== 12-19 depth chart, second round (owner 12-19: own tab right after 선수 명단, no DH cell, 1군 only, one cell per player, movable).
   - Eight fielding cells laid on the park at the real spots (DC_SPOT, lfParkSVG units). The 1군 fielders (actOf) only; every one sits in exactly one
     cell: his main position by default (dcHome), else the cell the user put him in. Order inside a cell is the depth order, the first card is the 주전.
   - Default order inside a cell: today's starter there (shown lineup, gpShowDepth), then healthy before out, then that spot's ability (posScore).
   - Moves (own club only): PC drag, or tap a player then tap a cell / player (phones). Saved as G.dcOrd={t:club id,o:{pos:[ids]}}; [기본 배치로] deletes it.
     Old saves have no G.dcOrd = default placement, so nothing to migrate; a value for another club or a broken value is ignored on read (never rewritten).
   - The engine has no per-position backup priority: pinch hitters, defensive subs and injury replacements are picked by fit each game
     (47_mgr_style phSub / defSub / dfxPlan). So the saved order is display only; the sim never reads it, AI clubs show the same default rule.
   - Rotation and bullpen roles: the agreed game plan's (gplDefault) for our club, the manager's natural roles (gpPenOf) for others.
   - dcData reads the engine and never writes G, no RNG; dcMove / dcOrdReset are the only writers of G.dcOrd. Also drawn by the ladder (09_lad6_ui l6DcData). ===== */
const DC_POS=['C','1B','2B','3B','SS','LF','CF','RF'];
const DC_LU=['C','1B','2B','3B','SS','LF','CF','RF','DH']; /* lineup board (dcLineupBoard): a lineup keeps its DH */
function dcState(p,act){ if(!healthy(p))return p.injOut>0?'부상':p.susp>G.day?'정지':'출전 불가'; if(milServing(p))return '군 복무'; if(isAway(p))return '차출'; if(!act.has(p.id))return p.ys?'육성':'2군'; return ''; }
const dcTier=r=>r.st===''?0:r.st==='2군'||r.st==='육성'?1:2; /* 0 = can play for the 1군 today, 1 = healthy but in the farm, 2 = out */
function dcRow(p,k,st,at){ const sub=k!=='DH'&&p.pos!==k; return {p,id:p.id,ab:k==='DH'?offV(p):posScore(p,k),def:k==='DH'?null:defAt(p,k),sub,off:sub&&!subsOf(p).includes(k),st,at:at||null}; }
/* main position, else (no such cell) the spot he fields best */
function dcHome(p){ if(DC_POS.includes(p.pos))return p.pos; let b='1B',v=-1e9; for(const k of DC_POS){ const x=defAt(p,k); if(x>v){ v=x; b=k; } } return b; }
function dcOrdOf(tid){ const o=G.dcOrd; return o&&typeof o==='object'&&o.t===tid&&o.o&&typeof o.o==='object'?o.o:null; }
/* bats -> {pos:[rows]} in depth order. o.saved = {pos:[ids]} (first listing of an id wins), o.at = id -> lineup spot, o.no = id -> batting no., o.st = p -> state tag */
function dcCells(bats,o){ o=o||{}; const sv=o.saved, at=o.at||{}, no=o.no||{}, stOf=o.st||(()=>''), cell={}, rank={}, C={};
  if(sv)for(const k of DC_POS){ const L=Array.isArray(sv[k])?sv[k]:[]; L.forEach((id,i)=>{ const s=String(id); if(!(s in cell)){ cell[s]=k; rank[s]=i; } }); }
  for(const k of DC_POS)C[k]=[];
  for(const p of bats){ const s=String(p.id), k=cell[s]||dcHome(p), r=dcRow(p,k,stOf(p),at[p.id]); r.no=no[p.id]||null; r.rk=s in rank?rank[s]:null; C[k].push(r); }
  const key=(a,b,k)=>(a.rk==null)-(b.rk==null)||(a.rk!=null?a.rk-b.rk:0)||(b.at===k)-(a.at===k)||dcTier(a)-dcTier(b)||b.ab-a.ab||String(a.id).localeCompare(String(b.id));
  for(const k of DC_POS)C[k].sort((a,b)=>key(a,b,k));
  return C; }
function dcData(tid,vis){
  const ok=vis||(()=>true), own=tid===G.user&&!G.unemp, d=gpShowDepth(tid), one=actOf(tid), act=new Set(one.map(p=>p.id));
  const bats=one.filter(p=>!p.isP&&!(p.joinY>G.year)&&ok(p)), at={}, no={}; for(const k in d.ln)at[d.ln[k].id]=k;
  let ord=null; try{ ord=d.order||orderList(d.start,tid); }catch(e){} (ord||[]).forEach((p,i)=>{ if(p)no[p.id]=i+1; });
  const sv=own?dcOrdOf(tid):null, cells=dcCells(bats,{saved:sv,at,no,st:p=>dcState(p,act)});
  if(own&&typeof rrToday==='function')for(const k of DC_POS)for(const r of cells[k])if(r.at&&r.at!=='DH'){ try{ r.rest=rrToday(r.at,r.p)==='rest'; }catch(e){} }
  const P=id=>id!=null&&G.players[id]&&G.players[id].team===tid?G.players[id]:null;
  const D=own?gplDefault(tid):null, R=D?D.pen:gpPenOf(d.pen);
  const sp=(D?D.rot.map(P):d.sp).filter(Boolean);
  const seen=new Set(), pen=[[R.cl,'마무리'],[R.su[1],'셋업'],[R.su[0],'승리조'],[R.su[2],'승리조'],...R.mu.map(id=>[id,'추격조']),[R.lr,'패전조'],...R.mr.map(id=>[id,'중간계투'])]
    .map(([id,role])=>({p:P(id),role})).filter(x=>x.p&&!seen.has(x.p.id)&&seen.add(x.p.id));
  let next=null; try{ next=(projStarters(tid,1)[0]||{}).sp||null; }catch(e){}
  return {tid,own,hand:d.gpH||null,cells,sp,pen,next,ok,edit:own,saved:!!sv}; }
/* move one of our 1군 fielders into cell k before player `before` (null = last). Saves every cell's order (the whole board the user saw);
   saved players now in the 2군 keep their cell (listed after the 1군 ones) and come back to it. Own club only; true when G.dcOrd changed */
function dcMove(tid,id,k,before){ if(tid!==G.user||G.unemp||!DC_POS.includes(k))return false; const p=G.players[id]; if(!p||p.team!==tid||p.isP)return false;
  const D=dcData(tid), L={}; let found=false;
  for(const c of DC_POS)L[c]=D.cells[c].map(r=>r.p.id).filter(x=>{ if(String(x)===String(p.id)){ found=true; return false; } return true; });
  if(!found)return false;
  const i=before==null?-1:L[k].findIndex(x=>String(x)===String(before)); if(i<0)L[k].push(p.id); else L[k].splice(i,0,p.id);
  const old=dcOrdOf(tid)||{}, here=new Set(DC_POS.flatMap(c=>L[c].map(String)));
  for(const c of DC_POS)for(const x of Array.isArray(old[c])?old[c]:[]){ const q=G.players[x]; if(q&&q.team===tid&&!q.isP&&!here.has(String(q.id))){ here.add(String(q.id)); L[c].push(q.id); } }
  G.dcOrd={t:tid,o:L}; return true; }
function dcOrdReset(tid){ if(!G.dcOrd||typeof G.dcOrd!=='object'||G.dcOrd.t!==tid)return false; delete G.dcOrd; return true; }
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
/* card spots in the park picture's units (lfParkSVG viewBox 160 x 100; home 80,93 · 1st 101,72 · 2nd 80,51 · 3rd 59,72 · mound 80,71).
   Cells hang from the spot (centre top); the mound card is centred on the rubber. Phones move a few spots in CSS (--x / --y) */
const DC_SPOT={LF:[30,13],CF:[80,2],RF:[130,13],SS:[60,35],'2B':[100,35],'3B':[44,57],'1B':[116,57],C:[80,80],P:[80,71]};
const dcAt=k=>{ const s=DC_SPOT[k]; return `--x:${(s[0]/1.6).toFixed(2)}%;--y:${s[1]}%`; };
function dcCard(D,k,r,i){ const p=r.p, rp=dcRep(p), sel=D.edit&&D.sel!=null&&String(D.sel)===String(p.id);
  const tag=r.rest?'<em class="dc-tg warn">휴식</em>':r.st?`<em class="dc-tg">${esc(r.st)}</em>`:'';
  const mk=r.sub?(r.off?'외':'서'):'주', mkT=r.sub?(r.off?'익히지 않은 포지션':'서브 포지션'):'주 포지션';
  const act=D.edit?`data-a="dcPick" data-v="${D.tid}:${k}:${p.id}" draggable="true" aria-pressed="${sel}"`:`data-a="${D.pa||'player'}" data-v="${D.pv?esc(D.pv(p)):p.id}"`;
  return `<button type="button" class="dc-pc${i?'':' st'}${r.sub?' sub':''}${r.off?' off':''}${sel?' sel':''}" data-id="${esc(String(p.id))}" ${act} aria-label="${esc(POSK[k]||k)} ${i?(i+1)+'번째':'주전'} ${esc(p.name)}">${i?'':`<span class="dc-fc">${avImg(p)}</span>`}${r.no?`<i class="dc-no" title="타순">${r.no}</i>`:''}${r.sub?`<i class="dc-mk" title="${mkT}">${mk}</i>`:''}<b class="dc-nm">${esc(p.name)}</b>${tag}${dcAbChip(r.ab,rp)}</button>`; }
function dcCellH(D,k){ const L=(D.cells[k]||[]).filter(r=>D.ok(r.p)), a=D.edit?'dcCell':D.act||'dcPos', v=`${D.tid}:${k}`;
  return `<div class="dc-cell${L.length?'':' empty'}${D.edit&&D.sel!=null?' tgt':''}" style="${dcAt(k)}" data-dcp="${k}" data-a="${a}" data-v="${esc(v)}" role="group" aria-label="${esc(POSK[k])} ${L.length}명"><button type="button" class="dc-h" data-a="${a}" data-v="${esc(v)}" aria-label="${esc(POSK[k])} ${D.edit&&D.sel!=null?'칸으로 옮기기':'후보 전체 보기'}"><b>${POSS[k]}</b><em>${L.length}</em></button>${L.map((r,i)=>dcCard(D,k,r,i)).join('')||'<span class="dc-r none">없음</span>'}</div>`; }
function dcMound(D){ const p=D.next, lab=D.nextLab||'다음 선발';
  if(!p||!D.ok(p))return `<div class="dc-mnd" style="${dcAt('P')}"><span class="dc-h"><b>${lab}</b></span><span class="dc-r none">미정</span></div>`;
  return `<button type="button" class="dc-mnd" style="${dcAt('P')}" data-a="${D.pa||'player'}" data-v="${D.pv?esc(D.pv(p)):p.id}" aria-label="${lab} ${esc(p.name)}"><span class="dc-fc">${avImg(p)}</span><span class="dc-mt"><em>${lab}</em><b class="dc-nm">${esc(p.name)}</b></span>${rchipRep(dcRep(p))}</button>`; }
/* the field: park picture, eight cells and the mound (career depth chart and every ladder deck) */
function dcFieldH(D,label){ return `<div class="dc-fld${D.edit?' edit':''}" data-dc-tid="${esc(String(D.tid))}" aria-label="${esc(label||'야수 뎁스 차트')}"><div class="dc-park" aria-hidden="true">${lfParkSVG()}</div>${DC_POS.map(k=>dcCellH(D,k)).join('')}${dcMound(D)}</div>`; }
function dcPitLine(p,label,D,cls){ const rp=dcRep(p), st=!healthy(p)?'부상':'';
  return `<span class="dc-r${cls?' '+cls:''}"><i class="dc-rl">${esc(label)}</i><b class="dc-nm">${esc(p.name)}</b>${D.next&&D.next.id===p.id?'<em class="dc-tg good">다음</em>':''}${st?`<em class="dc-tg">${st}</em>`:''}${rchipRep(rp)}${dcStar(p,rp)}</span>`; }
function dcStaff(D){ const ok=D.ok, sp=D.sp.filter(ok), pen=D.pen.filter(x=>ok(x.p));
  const rot=`<button type="button" class="dc-box dc-rot" data-a="${D.act||'dcPos'}" data-v="${D.tid}:SP" aria-label="선발 투수 전체 보기"><span class="dc-h"><b>선발</b><em>${sp.length}명</em></span>${sp.map((p,i)=>dcPitLine(p,(i+1)+'선발',D,'')).join('')||'<span class="dc-r none">선발 없음</span>'}</button>`;
  const bp=`<button type="button" class="dc-box dc-pen" data-a="${D.act||'dcPos'}" data-v="${D.tid}:RP" aria-label="불펜 투수 전체 보기"><span class="dc-h"><b>불펜</b><em>${pen.length}명</em></span>${pen.map(x=>dcPitLine(x.p,x.role,D,'')).join('')||'<span class="dc-r none">불펜 없음</span>'}</button>`;
  return rot+bp; }
function dcHead(tid,S,own,D,o){ o=o||{};
  const opt=G.teams.map(t=>`<option value="${t.id}"${t.id===tid?' selected':''}>${esc(tname(t.id))}${t.id===G.user&&!G.unemp?' (우리)':''}</option>`).join('');
  const m=(l,v,x,tip)=>`<div class="dc-m"${tip?` title="${esc(tip)}"`:''}><span>${l}</span><b>${v}</b>${x?`<em>${x}</em>`:''}</div>`;
  const rk=i=>`${S.rk[i]}위`;
  const cap=S.cap?`${money(S.cap.pay)} / ${money(S.cap.cap)}`:'-';
  const help='1군 야수만 주 포지션 칸에 한 번씩 나옵니다. 칸 맨 위 선수가 주전이고 아래로 백업 순서입니다. 서는 서브 포지션(숙련 50 이상), 외는 익히지 않은 포지션에 둔 선수이고(휴대폰은 이름 색), 작은 숫자는 오늘 타순, 오른쪽 숫자는 그 자리 능력입니다.'
    +(own?' PC에서는 선수를 끌어 다른 칸이나 같은 칸의 다른 순서로 옮기고, 휴대폰에서는 선수를 누른 뒤 옮길 칸이나 선수를 누릅니다. 바꾼 순서는 저장되며 [기본 배치로]를 누르면 주 포지션 기본 배치로 돌아갑니다. 이 순서는 보기용이며 경기 중 대타·대수비는 감독이 그날 상황에 맞춰 고릅니다.':' 칸 이름을 누르면 그 자리 후보 전체가 열립니다.')
    +' 종합은 1군 주전 9명과 선발 5명·불펜의 현재 능력 평균이며 순위는 전체 구단 중 순위입니다.';
  const sel=own&&UI.dcSel!=null&&G.players[UI.dcSel]&&G.players[UI.dcSel].team===tid?G.players[UI.dcSel]:null;
  const tools=own?`${sel?`<span class="dc-selb"><b>${esc(sel.name)}</b><button type="button" class="btn" data-a="player" data-v="${sel.id}">선수 정보</button><button type="button" class="btn" data-a="dcPick" data-v="cancel">취소</button></span>`:''}<button type="button" class="btn" data-a="dcReset"${D&&D.saved?'':' disabled'}>기본 배치로</button><button type="button" class="btn" data-a="go" data-v="roster:gplan">라인업 바꾸기</button>`:'';
  return `<header class="dc-head">${o.noPick?'':`<label class="dc-club">${badge(tid,20)}<select data-a="rosterTeam" aria-label="구단 선택">${opt}</select></label>`}
    <div class="dc-sum">${m('팀 종합',rchip(S.team),rk(0))}${m('타자',rchip(S.bat),rk(1))}${m('투수',rchip(S.pit),rk(2))}${m(entryOn()?'1군 연봉':'연봉 합계',money(S.pay),'')}${m('샐러리캡',cap,'',S.cap?'샐러리캡 계산 금액 / 상한':'')}${m('평균 나이',S.age?S.age.toFixed(1)+'세':'-','')}</div>
    <div class="dc-tools">${tools}${hiI(help)}</div></header>`; }
/* o.noPick: the club page draws its own club head (no club picker here) */
function dcView(tid,pre,o){ o=o||{};
  const own=tid===G.user&&!G.unemp, D=dcData(tid,dcVis(tid)), S=dcSum(tid);
  if(own){ if(UI.dcSel!=null&&!DC_POS.some(k=>D.cells[k].some(r=>String(r.id)===String(UI.dcSel))))UI.dcSel=null; D.sel=UI.dcSel; } else D.edit=false;
  const field=`<section class="card dc-field" aria-label="야수 뎁스 차트">${dcFieldH(D)}</section>`;
  const staff=`<section class="card dc-staff" aria-label="투수진">${dcStaff(D)}</section>`;
  return `<div class="dc-page ws-own${o.cls?' '+o.cls:''}" data-dc="${tid}">${pre||''}${dcHead(tid,S,own,D,o)}<div class="dc-body">${field}${staff}</div></div>`; }
const DC_AREA={LF:'lf',CF:'cf',RF:'rf',SS:'ss','2B':'b2','3B':'b3','1B':'b1',C:'c',DH:'dh'}; /* lineup board grid areas (99_depth_chart_1219.css .dc-grid) */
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
  return `<div class="dc-lu" data-dc-lu="${tid}"><div class="dc-park" aria-hidden="true">${lfParkSVG()}</div><div class="dc-grid">${DC_LU.map(box).join('')}${mound}${o.note?`<div class="dc-box dc-lun" style="grid-area:out">${o.note}</div>`:''}</div></div>`; }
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
    const L=actOf(tid).filter(p=>p.isP&&!(p.joinY>G.year)&&ok(p)) /* 1군 only, like the chart */, isSP=p=>/선발$/.test(role[p.id]||'')||!role[p.id]&&isSPr(p);
    rows=L.filter(p=>k==='SP'?isSP(p):!isSP(p)).map(p=>{ const rp=dcRep(p), st=dcState(p,act); return {p,rp,pot:potV(rp),lab:role[p.id]||st||'1군 대기'}; });
    title=k==='SP'?'선발 투수':'불펜 투수';
    cols=[nameCol,...base.slice(0,1),{k:'role',l:'역할',v:r=>posLabel(r.p)},{k:'cur',l:'능력',v:r=>r.rp.exact?r.rp.cur:null,f:r=>rchipRep(r.rp)},{k:'pot',l:'잠재',v:r=>r.pot,f:r=>potChip(r.rp,r.p)},
      {k:'rec',l:'기록',v:r=>{ const h=seasonTotal(r.p,y,'1군'); return h&&h.outs?-pRate(h).era:null; },f:r=>line(r.p)},...base.slice(1)];
  } else {
    const X=D.cells[k]; if(!X)return ''; const where={}; for(const c of DC_POS)D.cells[c].forEach((r,i)=>{ where[r.id]=[c,i]; });
    /* this cell's players in depth order, then the other 1군 fielders who can play here (main or learned sub position) */
    const L=X.concat(DC_POS.filter(c=>c!==k).flatMap(c=>D.cells[c]).filter(r=>r.p.pos===k||subsOf(r.p).includes(k)).map(r=>Object.assign(dcRow(r.p,k,r.st,r.at),{no:r.no})));
    rows=L.filter(r=>ok(r.p)).map(r=>{ const rp=dcRep(r.p), w=where[r.id]||[k,0], lab=w[0]===k?(w[1]===0?(r.rest?'주전 · 휴식 예정':'주전'):'백업 '+w[1]):POSS[w[0]]+' 칸'; return {...r,rp,pot:potV(rp),lab:r.st?lab+' · '+r.st:lab}; });
    title=`${POSK[k]} 후보`;
    cols=[nameCol,...base.slice(0,1),{k:'pos',l:'포지션',v:r=>POSS[r.p.pos]||r.p.pos,f:r=>`${esc(POSS[r.p.pos]||r.p.pos)}${subsOf(r.p).length?`<span class="small muted"> · ${subsOf(r.p).map(x=>POSS[x]).join('·')}</span>`:''}`},
      {k:'ab',l:k==='DH'?'타격':'이 자리 능력',v:r=>r.ab,f:r=>`${dcAbChip(r.ab,r.rp)}${r.sub?` <i class="dc-mk sub" title="${r.off?'익히지 않은 포지션':'서브 포지션'}">${r.off?'외':'서'}</i>`:''}`},
      ...(k==='DH'?[]:[{k:'def',l:'수비',v:r=>r.def,f:r=>r.rp.exact?esc(String(dv(r.def))):'-'}]),
      {k:'pot',l:'잠재',v:r=>r.pot,f:r=>potChip(r.rp,r.p)},{k:'rec',l:'타격 기록',v:r=>{ const h=seasonTotal(r.p,y,'1군'); return h&&h.pa?bRate(h).ops:null; },f:r=>line(r.p)},...base.slice(1)];
  }
  UI.ls=UI.ls||{}; if(!UI.ls.dc||!cols.some(c=>c.k===UI.ls.dc.k))UI.ls.dc={k:k==='SP'||k==='RP'?'cur':'ab',dir:-1};
  const tbl=stbl('dc',cols,rows,{def:UI.ls.dc}).replace(/data-a="lsort"/g,'data-a="dcSort"');
  const links=own?`<div class="row dc-links"><button type="button" class="btn" data-a="go" data-v="roster:gplan">라인업·투수 역할 바꾸기</button><button type="button" class="btn" data-a="itab" data-v="roster:ent">엔트리 관리</button></div>`:'';
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut dc-sheet" data-stop="1"><div class="sheet-head"><div><div class="eyebrow">${esc(tname(tid))} · 뎁스 차트</div><h2 class="sec">${title} ${rows.length}명</h2></div><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
    ${links}${rows.length?tbl:'<p class="small muted">이 자리를 맡을 수 있는 선수가 없습니다.</p>'}</div></div>`; }
/* moves (own club): tap a player to pick him, then tap another player (goes before him) or a cell (goes last); PC also drags.
   UI.dcSel = picked player id (view state only) */
function dcMoveUi(id,k,before){ UI.dcSel=null; if(dcMove(G.user,id,k,before))save(); render(); }
Object.assign(A,{
  dcPos(v){ UI.sheet=null; UI.game=null; UI.posSheet='dc:'+v; renderSheet(); },
  dcSort(v){ const k=String(v).split(':')[1]; const c=UI.ls&&UI.ls.dc; UI.ls=UI.ls||{}; UI.ls.dc={k,dir:c&&c.k===k?-c.dir:(['name','pos','role','st','ct'].includes(k)?1:-1)}; renderSheet(); },
  dcPick(v){ if(v==='cancel'){ UI.dcSel=null; render(); return; } const [ts,k,id]=String(v).split(':'); if(+ts!==G.user||G.unemp)return A.player(id);
    const s=UI.dcSel; if(s==null){ UI.dcSel=id; render(); return; } if(String(s)===String(id)){ UI.dcSel=null; render(); return; } dcMoveUi(s,k,id); },
  dcCell(v){ const [ts,k]=String(v).split(':'); if(UI.dcSel!=null&&+ts===G.user&&!G.unemp)return dcMoveUi(UI.dcSel,k,null); A.dcPos(v); },
  dcReset(){ UI.dcSel=null; if(dcOrdReset(G.user)){ save(); toast('주 포지션 기본 배치로 돌렸습니다'); } render(); }
});
/* PC drag: a card onto a card (before it, or after it past its middle) or onto a cell (last). Own club only (draggable cards) */
if(typeof document!=='undefined'){
  const dcZone=e=>e.target&&e.target.closest?e.target.closest('.dc-fld.edit .dc-cell[data-dcp]'):null;
  const dcClr=()=>{ for(const x of document.querySelectorAll('.dc-cell.over,.dc-pc.drag'))x.classList.remove('over','drag'); };
  document.addEventListener('dragstart',e=>{ const c=e.target&&e.target.closest?e.target.closest('.dc-fld.edit .dc-pc[draggable="true"]'):null; if(!c)return; UI.dcDrag=c.dataset.id; c.classList.add('drag'); try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain','dc:'+c.dataset.id); }catch(x){} });
  document.addEventListener('dragover',e=>{ if(UI.dcDrag==null)return; const z=dcZone(e); if(!z)return; e.preventDefault(); try{ e.dataTransfer.dropEffect='move'; }catch(x){} if(!z.classList.contains('over')){ dcClr(); z.classList.add('over'); const d=document.querySelector('.dc-pc[data-id="'+CSS.escape(String(UI.dcDrag))+'"]'); if(d)d.classList.add('drag'); } });
  document.addEventListener('drop',e=>{ if(UI.dcDrag==null)return; const z=dcZone(e); if(!z)return; e.preventDefault(); const id=UI.dcDrag; UI.dcDrag=null; dcClr();
    const c=e.target.closest('.dc-pc'); let before=null;
    if(c&&c.dataset.id!==String(id)){ const r=c.getBoundingClientRect(); if(e.clientY<r.top+r.height/2)before=c.dataset.id; else{ let n=c.nextElementSibling; while(n&&!(n.classList&&n.classList.contains('dc-pc')))n=n.nextElementSibling; if(n&&n.dataset.id===String(id)){ n=n.nextElementSibling; while(n&&!(n.classList&&n.classList.contains('dc-pc')))n=n.nextElementSibling; } before=n?n.dataset.id:null; } }
    else if(c)return;
    const p=G.players[id]; if(p)dcMoveUi(p.id,z.dataset.dcp,before==null?null:(G.players[before]||{}).id); });
  document.addEventListener('dragend',()=>{ UI.dcDrag=null; dcClr(); });
}
