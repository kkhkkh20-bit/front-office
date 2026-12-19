/* ===== 12-19 depth chart, third round (owner 12-19: own tab right after 선수 명단, no DH cell, 1군 only, one cell per player, movable, cards on the real spots).
   - The field is one picture (dcParkSVG) with eight position cells, the mound and two pitcher groups on it. Spots are in the picture's units (DC_GEO: a
     wide 16:10 layout and a narrow one for phones / narrow ladder panels); the stage keeps the picture's aspect, so the % spots sit exactly on the drawing.
   - Fielding cells: the 1군 fielders (actOf) only (an 이도류 bats as twBatOpts gives him: batting face, ready or why not); every one sits in exactly one cell: his main position by default (dcHome), else the cell the user put
     him in. Order inside a cell is the depth order, the first card is the 주전; the field shows him and two backups (DC_SHOW), the cell's list has all.
     An 이도류 (stored as a pitcher) also bats: once among the pitchers and once in his batting position's cell (dcBat).
   - Pitcher groups: 선발 로테이션 (the agreed plan's rotation, gplDefault; the manager's for other clubs) and 불펜 핵심 (closer, setup, two 승리조).
   - Own club: PC drag, or tap a player then tap a cell / player (phones); '−' takes a player out of the chart, '+ 추가' puts a 1군 player back.
     Saved as G.dcOrd={t:club id,o:{pos|SP|RP:[ids]},x:[fielders taken out]}; [기본 배치로] deletes it. Old saves have no G.dcOrd = default placement,
     so nothing to migrate; a value for another club or a broken value is ignored on read (never rewritten).
   - The engine has no per-position backup priority: pinch hitters, defensive subs and injury replacements are picked by fit each game
     (47_mgr_style phSub / defSub / dfxPlan), and the batting order is the game plan's (경기 운영). So the chart is a plan for display: the sim never reads
     it, it changes no lineup or entry, and AI clubs show the same default rule. Its team scores (dcPlanRate) and the position rank chips (dcPosRank)
     follow the plan at once.
   - dcData reads the engine and never writes G, no RNG; dcMove / dcDrop / dcOrdReset are the only writers of G.dcOrd. Also drawn by the ladder (09_lad6_ui l6DcData). ===== */
const DC_POS=['C','1B','2B','3B','SS','LF','CF','RF'], DC_PG=['SP','RP'];
const DC_LU=['C','1B','2B','3B','SS','LF','CF','RF','DH']; /* lineup board (dcLineupBoard): a lineup keeps its DH */
const DC_SHOW=3, DC_REPL=20; /* cards per cell on the field (starter + two backups); an empty spot counts as replacement level in the plan scores */
function dcState(p,act){ if(!healthy(p))return p.injOut>0?'부상':p.susp>G.day?'정지':'출전 불가'; if(milServing(p))return '군 복무'; if(isAway(p))return '차출'; if(!act.has(p.id))return p.ys?'육성':'2군'; return ''; }
const dcTier=r=>r.st===''?0:r.st==='2군'||r.st==='육성'?1:2; /* 0 = can play for the 1군 today, 1 = healthy but in the farm, 2 = out */
function dcRow(p,k,st,at){ const sub=k!=='DH'&&p.pos!==k; return {p,id:p.id,ab:k==='DH'?offV(p):posScore(p,k),def:k==='DH'?null:defAt(p,k),sub,off:sub&&!subsOf(p).includes(k),st,at:at||null}; }
/* main position, else (no such cell) the spot he fields best */
function dcHome(p){ if(DC_POS.includes(p.pos))return p.pos; let b='1B',v=-1e9; for(const k of DC_POS){ const x=defAt(p,k); if(x>v){ v=x; b=k; } } return b; }
/* the batting side of a 1군 player: fielders as they are, an 이도류 (stored as a pitcher, 47_two_way) as his batting view at p.tw.pos.
   Cafe 12-19: the one-cell rule's only exception: an 이도류 shows once among the pitchers and once in his batting position's cell. Read-only copy */
function dcBat(p){ if(!p.isP)return p; return typeof twIs==='function'&&twIs(p)&&p.tw.r?twFlat(p):null; }
const dcBatOk=p=>!!p&&(!p.isP||typeof twIs==='function'&&twIs(p));
function dcOrdOf(tid){ const o=G.dcOrd; return o&&typeof o==='object'&&o.t===tid&&o.o&&typeof o.o==='object'?o.o:null; }
function dcOrdX(tid){ const x=dcOrdOf(tid)?G.dcOrd.x:null; return new Set(Array.isArray(x)?x.map(String):[]); }
/* bats -> {pos:[rows]} in depth order. o.saved = {pos:[ids]} (first listing of an id wins), o.x = ids taken out, o.at = id -> lineup spot,
   o.no = id -> batting no., o.st = p -> state tag. Default order: the lineup starter at that spot, other lineup players, then 1군-ready, ability */
function dcCells(bats,o){ o=o||{}; const sv=o.saved, x=o.x||new Set(), at=o.at||{}, no=o.no||{}, stOf=o.st||(()=>''), cell={}, rank={}, C={};
  if(sv)for(const k of DC_POS){ const L=Array.isArray(sv[k])?sv[k]:[]; L.forEach((id,i)=>{ const s=String(id); if(!(s in cell)){ cell[s]=k; rank[s]=i; } }); }
  for(const k of DC_POS)C[k]=[];
  for(const p of bats){ const s=String(p.id); if(x.has(s))continue; const k=cell[s]||dcHome(p), r=dcRow(p,k,stOf(p),at[p.id]); r.no=no[p.id]||null; r.rk=s in rank?rank[s]:null; C[k].push(r); }
  const key=(a,b,k)=>(a.rk==null)-(b.rk==null)||(a.rk!=null?a.rk-b.rk:0)||(b.at===k)-(a.at===k)||!!b.at-!!a.at||dcTier(a)-dcTier(b)||b.ab-a.ab||String(a.id).localeCompare(String(b.id));
  for(const k of DC_POS)C[k].sort((a,b)=>key(a,b,k));
  return C; }
/* pitcher groups: rows {p,id,role}. Default = the rotation and the bullpen core: the first four by role (마무리, 셋업, 승리조/필승조), with their roles;
   a saved list (o.SP / o.RP) replaces it, keeping only 1군 pitchers (one group each, SP first), labelled by place (n선발 / 마무리, 셋업, 승리조) */
function dcGroups(sp,pen,sv,one){ const role=(k,i)=>k==='SP'?(i+1)+'선발':i===0?'마무리':i===1?'셋업':'승리조', pri=r=>({'마무리':0,'셋업':1,'승리조':2,'필승조':2})[r]??3;
  const dRP=pen.map((x,i)=>[x,i]).sort((a,b)=>pri(a[0].role)-pri(b[0].role)||a[1]-b[1]).slice(0,4).map(a=>a[0]);
  const okP=new Set((one||[]).filter(p=>p.isP&&!(p.joinY>G.year)).map(p=>String(p.id))), seen=new Set(), R={}, fresh=p=>p&&!seen.has(String(p.id))&&seen.add(String(p.id));
  for(const k of DC_PG){ const L=sv&&Array.isArray(sv[k])?sv[k].map(id=>G.players[id]).filter(p=>p&&okP.has(String(p.id))):null;
    R[k]=L?L.filter(fresh).map((p,i)=>({p,id:p.id,role:role(k,i)})):k==='SP'?sp.filter(fresh).map((p,i)=>({p,id:p.id,role:role(k,i)})):dRP.filter(x=>fresh(x.p)).map(x=>({p:x.p,id:x.p.id,role:x.role})); }
  return R; }
/* o.plain: ignore the saved plan (league-wide default scores); o.lite: skip the next-starter / rest look-ups */
function dcData(tid,vis,o){ o=o||{};
  const ok=vis||(()=>true), own=tid===G.user&&!G.unemp, d=gpShowDepth(tid), one=actOf(tid), act=new Set(one.map(p=>p.id));
  /* 이도류: the engine's batting candidates (47_two_way twBatOpts: batting face, can he bat next game, why not) */
  const tw=new Map(); if(typeof twBatOpts==='function')try{ for(const x of twBatOpts(tid)||[])if(x&&x.p&&x.face)tw.set(x.p.id,x); }catch(e){}
  const bats=one.filter(p=>dcBatOk(p)&&!(p.joinY>G.year)&&ok(p)).map(p=>p.isP&&tw.has(p.id)?tw.get(p.id).face:dcBat(p)).filter(Boolean), at={}, no={}; for(const k in d.ln)at[d.ln[k].id]=k;
  let ord=null; try{ ord=d.order||orderList(d.start,tid); }catch(e){} (ord||[]).forEach((p,i)=>{ if(p)no[p.id]=i+1; });
  const sv=own&&!o.plain?dcOrdOf(tid):null, x=sv?dcOrdX(tid):new Set(), st=p=>{ const w=p.twV&&tw.get(p.id); return w?(w.ready?'':w.why||'휴식'):dcState(p,act); }, cells=dcCells(bats,{saved:sv,x,at,no,st});
  const out=bats.filter(p=>x.has(String(p.id))).map(p=>{ const r=dcRow(p,dcHome(p),st(p),at[p.id]); r.no=no[p.id]||null; return r; });
  if(own&&!o.lite&&typeof rrToday==='function')for(const k of DC_POS)for(const r of cells[k])if(r.at&&r.at!=='DH'){ try{ r.rest=rrToday(r.at,r.p)==='rest'; }catch(e){} }
  const P=id=>id!=null&&G.players[id]&&G.players[id].team===tid?G.players[id]:null;
  const D=own?gplDefault(tid):null, R=D?D.pen:gpPenOf(d.pen);
  const sp=(D?D.rot.map(P):d.sp).filter(Boolean);
  const seen=new Set(), pen=[[R.cl,'마무리'],[R.su[1],'셋업'],[R.su[0],'승리조'],[R.su[2],'승리조'],...R.mu.map(id=>[id,'추격조']),[R.lr,'패전조'],...R.mr.map(id=>[id,'중간계투'])]
    .map(([id,role])=>({p:P(id),role})).filter(x=>x.p&&!seen.has(x.p.id)&&seen.add(x.p.id));
  let next=null; if(!o.lite)try{ next=(projStarters(tid,1)[0]||{}).sp||null; }catch(e){}
  return {tid,own,hand:d.gpH||null,cells,out,sp,pen,grp:dcGroups(sp,pen,sv,one),next,ok,edit:own,saved:!!sv}; }
/* writers (own club only). Every write saves the whole board the user saw; saved players now in the 2군 keep their place (after the 1군 ones) and
   come back to it; `skip` stays out */
function dcKeep(tid,L,old,keys,okq,skip){ const here=new Set(keys.flatMap(c=>L[c].map(String)));
  for(const c of keys)for(const x of Array.isArray(old[c])?old[c]:[]){ const q=G.players[x]; if(q&&q.team===tid&&okq(q)&&String(q.id)!==String(skip)&&!here.has(String(q.id))){ here.add(String(q.id)); L[c].push(q.id); } } }
function dcBoard(D,keys,skip){ const L={}; for(const c of keys)L[c]=(DC_PG.includes(c)?D.grp[c]:D.cells[c]).map(r=>r.p.id).filter(x=>String(x)!==String(skip)); return L; }
function dcSave(tid,L,X){ const o=Object.assign({},dcOrdOf(tid)||{},L); G.dcOrd={t:tid,o,x:[...X]}; return true; }
/* move player `id` into cell / group k before player `before` (null = last). A fielder taken out comes back this way. True when G.dcOrd changed */
function dcMove(tid,id,k,before){ if(tid!==G.user||G.unemp)return false; const p=G.players[id], pit=DC_PG.includes(k); if(!p||p.team!==tid||!(pit||DC_POS.includes(k)))return false;
  if(pit?!p.isP:!dcBatOk(p))return false; if(!actOf(tid).includes(p)||p.joinY>G.year)return false;
  const D=dcData(tid), old=dcOrdOf(tid)||{}, X=dcOrdX(tid), keys=pit?DC_PG:DC_POS, L=dcBoard(D,keys,p.id);
  const i=before==null?-1:L[k].findIndex(x=>String(x)===String(before)); if(i<0)L[k].push(p.id); else L[k].splice(i,0,p.id);
  dcKeep(tid,L,old,keys,pit?(q=>q.isP):dcBatOk,null); if(!pit)X.delete(String(p.id));
  return dcSave(tid,L,X); }
/* take player `id` out of cell / group k ('−'). Fielders go to G.dcOrd.x (out of every cell until '+ 추가'); pitchers simply leave the group */
function dcDrop(tid,k,id){ if(tid!==G.user||G.unemp)return false; const pit=DC_PG.includes(k); if(!pit&&!DC_POS.includes(k))return false;
  const D=dcData(tid), s=String(id), cur=pit?D.grp[k]:D.cells[k]; if(!cur.some(r=>String(r.id)===s))return false;
  const old=dcOrdOf(tid)||{}, X=dcOrdX(tid), keys=pit?DC_PG:DC_POS, L=dcBoard(D,keys,s);
  dcKeep(tid,L,old,keys,pit?(q=>q.isP):dcBatOk,s); if(!pit)X.add(s);
  return dcSave(tid,L,X); }
function dcOrdReset(tid){ if(!G.dcOrd||typeof G.dcOrd!=='object'||G.dcOrd.t!==tid)return false; delete G.dcOrd; return true; }
/* team scores: plain means of current ability (ovr; public for every domestic club) over the chart. 타자 = the eight cells' first cards,
   투수 = rotation (five) .65 + bullpen core (four) .35, empty places count DC_REPL; 팀 = 타자 .55 + 투수 .45 (teamRating's split).
   Every club's default chart is ranked (memoized per draw); our own plan is put in its place, so taking a player out changes the scores and ranks at once */
function dcPlanRate(D){ const g=D.grp||dcGroups(D.sp||[],D.pen||[],null,null), top=k=>{ const r=(D.cells[k]||[])[0]; return r?ovr(r.p):DC_REPL; };
  const pad=(L,n)=>{ const v=L.map(r=>ovr(r.p)); while(v.length<n)v.push(DC_REPL); return avg(v); };
  const bat=avg(DC_POS.map(top)), pit=pad(g.SP.slice(0,5),5)*.65+pad(g.RP,4)*.35; return [bat*.55+pit*.45,bat,pit]; }
function dcRate0(tid){ return dcPlanRate(dcData(tid,null,{plain:1,lite:1})); }
function dcRates(){ return viewMemo('dcRates3:'+G.year+':'+G.day,()=>{ const by={}; for(const t of G.teams)by[t.id]=dcRate0(t.id); return by; }); }
function dcSum(tid,D){ const by=dcRates(), r=D?dcPlanRate(D):(by[tid]||dcRate0(tid)), ids=Object.keys(by), rk=i=>1+ids.filter(t=>t!==String(tid)&&by[t][i]>r[i]).length;
  const act=actOf(tid), pay=sum(act.map(p=>p.sal||0)), age=act.length?avg(act.map(p=>p.age)):0; let ci=null; try{ ci=capInfo(tid); }catch(e){}
  return {team:r[0],bat:r[1],pit:r[2],rk:[rk(0),rk(1),rk(2)],n:ids.length,pay,cap:ci,age}; }
/* position rank chips: the 포지션 진단 numbers (each club's diagnosis lineup, posScore at that spot, ranked by diagRankOf) with this chart's first
   card in the viewed club's place (an empty cell = 0) */
function dcPosVals(){ return viewMemo('dcPosV:'+G.year+':'+G.day,()=>{ const by={}; for(const t of G.teams){ const d=diagnosisDepth(t.id,false), v={}; for(const k of DC_POS)v[k]=d.ln[k]?posScore(d.ln[k],k):0; by[t.id]=v; } return by; }); }
function dcPosRank(D,k){ const by=dcPosVals(), top=(D.cells[k]||[])[0]; return diagRankOf(G.teams.map(t=>({t:t.id,v:t.id===D.tid?(top?top.ab:0):(by[t.id]||{})[k]||0})),D.tid); }
const dcRkC=rk=>rk<=3?'good':rk<=7?'warn':'bad'; /* posDiag's colours: 1-3 green, 4-7 yellow, lower red */
/* dc-view */
function dcVis(tid){ const own=tid===G.user&&!G.unemp, all=!own&&leagueRatingsPublic(tid); return p=>own||all||!scoutReport(p).unseen||publicP(p); }
/* DC_REP: a deck snapshot (ladder) supplies its own exact reports while it draws through dcWithRep; null = the career world */
let DC_REP=null;
function dcWithRep(rep,fn){ const o=DC_REP; DC_REP=rep; try{ return fn(); } finally{ DC_REP=o; } }
function dcRep(p){ if(DC_REP)return DC_REP(p); const rp=scoutReport(p); return p.team===G.user?rpOwnView(p,rp):leagueCurrentReport(p,rp); }
function dcAbChip(v,rp){ return rp&&rp.exact?rchipG(Math.round(v),true):rchip(null); }
function dcStar(p,rp){ if(rp&&rp.snap)return ''; const T=rp&&rp.ofp!=null?potTierP(rp,p):null; return T?`<i class="dc-pt" title="${esc(potLine(p,rp,{short:1}))}">★${T.st}</i>`:'<i class="dc-pt q" title="잠재력 판단 불가">★?</i>'; }
/* field geometry in the picture's units: w = wide (PC, 160 x 100), n = narrow (phones and narrow ladder panels, 100 x 186). Home plate (hx,hy),
   base distance b (1st hx+b,hy-b · 2nd hx,hy-2b · 3rd hx-b,hy-b · rubber about hx,hy-b), fence radius R from home.
   spot = the top centre of each card: outfielders on the grass arc (left-centre, centre, right-centre), SS / 2B on the dirt between the bases,
   3B / 1B beside their bases, C behind the plate, the next starter small on the rubber, the pitcher groups in the foul ground */
const DC_GEO={
  w:{W:160,H:100,hx:80,hy:80,b:16,R:72,spot:{CF:[80,6],LF:[46,22],RF:[114,22],SS:[59,42],'2B':[101,42],'3B':[47,62],'1B':[113,62],C:[80,82],P:[80,61],SP:[17,70],RP:[143,70]}},
  n:{W:100,H:186,hx:50,hy:106,b:16,R:104,spot:{CF:[50,2],LF:[17,14],RF:[83,14],SS:[27,44],'2B':[73,44],'3B':[17,78],'1B':[83,78],C:[50,108],P:[50,86],SP:[25,142],RP:[75,142]}}};
const dcAt=k=>{ const w=DC_GEO.w, n=DC_GEO.n, a=w.spot[k], b=n.spot[k]; return `--x:${(a[0]/w.W*100).toFixed(2)}%;--y:${(a[1]/w.H*100).toFixed(2)}%;--xn:${(b[0]/n.W*100).toFixed(2)}%;--yn:${(b[1]/n.H*100).toFixed(2)}%`; };
/* the park for one layout, drawn in the same units as the spots (stretched with the stage, which keeps this aspect) */
let dcSeq=0;
function dcParkSVG(m){ const g=DC_GEO[m], {W,H,hx,hy,b,R}=g, u='dcp'+m+(++dcSeq), q=R/Math.SQRT2, d=Math.min(q,hx), f=n=>+n.toFixed(2);
  const fan=r=>{ const dd=Math.min(r/Math.SQRT2,hx), ly=hy-dd; if(dd<r/Math.SQRT2-.01){ const fy=hy-Math.sqrt(r*r-hx*hx); return `M${hx} ${hy} L${f(hx-dd)} ${f(ly)} L${f(hx-dd)} ${f(fy)} A${r} ${r} 0 0 1 ${f(hx+dd)} ${f(fy)} L${f(hx+dd)} ${f(ly)} Z`; } return `M${hx} ${hy} L${f(hx-dd)} ${f(ly)} A${r} ${r} 0 0 1 ${f(hx+dd)} ${f(ly)} Z`; };
  const dl=b*1.5, base=(x,y)=>`<rect x="${f(x-1.3)}" y="${f(y-1.3)}" width="2.6" height="2.6" fill="#fff" transform="rotate(45 ${f(x)} ${f(y)})"/>`;
  return `<div class="dc-park ${m}" aria-hidden="true"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><radialGradient id="${u}G" cx="50%" cy="85%" r="80%"><stop offset="0" stop-color="#3f9a4e"/><stop offset="1" stop-color="#1c4d2a"/></radialGradient><linearGradient id="${u}D" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98450"/><stop offset="1" stop-color="#7e5229"/></linearGradient><pattern id="${u}S" width="10" height="${H}" patternUnits="userSpaceOnUse"><rect width="5" height="${H}" fill="#fff" opacity=".05"/></pattern></defs>
    <path d="${fan(R+3)}" fill="#6b4a2a" opacity=".9"/><path d="${fan(R)}" fill="url(#${u}G)"/><path d="${fan(R)}" fill="url(#${u}S)"/>
    <path d="M${hx} ${hy+3} L${f(hx-dl)} ${f(hy-dl+3)} Q${hx} ${f(hy-2*dl)} ${f(hx+dl)} ${f(hy-dl+3)} Z" fill="url(#${u}D)"/><path d="M${hx} ${hy-3} L${hx+b-3} ${hy-b} L${hx} ${hy-2*b+3} L${hx-b+3} ${hy-b} Z" fill="#3a8a47"/><ellipse cx="${hx}" cy="${hy-b}" rx="3.2" ry="2.4" fill="#a9733f"/>
    <path d="M${hx} ${hy} L${f(hx-d)} ${f(hy-d)} M${hx} ${hy} L${f(hx+d)} ${f(hy-d)}" stroke="#f3f1e4" stroke-width=".5"/>${base(hx+b,hy-b)}${base(hx,hy-2*b)}${base(hx-b,hy-b)}<path d="M${hx-1.3} ${hy-.6} h2.6 v1.2 l-1.3 1.2 l-1.3 -1.2 z" fill="#fff"/></svg></div>`; }
/* one player line. Own club: a row (drag handle) with the pick button and '−'; elsewhere one button (player info / deck sheet) */
function dcLine(D,k,r,i,inner,label){ const p=r.p, sel=D.edit&&D.sel!=null&&String(D.sel)===String(p.id), cls=`dc-pc${i?'':' st'}${r.sub?' sub':''}${r.off?' off':''}${sel?' sel':''}${DC_PG.includes(k)?' dc-r pr':''}`;
  if(!D.edit)return `<button type="button" class="${cls}" data-id="${esc(String(p.id))}" data-a="${D.pa||'player'}" data-v="${D.pv?esc(D.pv(p)):p.id}" aria-label="${esc(label)}">${inner}</button>`;
  return `<div class="${cls}" data-id="${esc(String(p.id))}" draggable="true"><button type="button" class="dc-pb" data-a="dcPick" data-v="${D.tid}:${k}:${p.id}" aria-pressed="${sel}" aria-label="${esc(label)}">${inner}</button><button type="button" class="dc-x" data-a="dcDrop" data-v="${D.tid}:${k}:${p.id}" title="이 자리에서 빼기" aria-label="${esc(p.name)} 빼기">−</button></div>`; }
function dcCard(D,k,r,i){ const p=r.p, rp=dcRep(p);
  const tag=r.rest?'<em class="dc-tg warn">휴식</em>':r.st?`<em class="dc-tg">${esc(r.st)}</em>`:'';
  const mk=r.off?'외':'서', mkT=r.off?'익히지 않은 포지션':'서브 포지션';
  const inner=`${i?'':`<span class="dc-fc">${avImg(p)}</span>`}${r.no?`<i class="dc-no" title="타순">${r.no}</i>`:''}${r.sub?`<i class="dc-mk" title="${mkT}">${mk}</i>`:''}<b class="dc-nm">${esc(p.name)}</b>${p.twV?`<i class="dc-mk dc-twm${r.st?' dc-twn':''}" title="이도류: 투수 쪽에도 나옵니다${r.st?' · 다음 경기 타석 불가('+esc(r.st)+')':''}">투</i>`:tag}${dcAbChip(r.ab,rp)}`;
  return dcLine(D,k,r,i,inner,`${POSK[k]||k} ${i?(i+1)+'번째':'주전'} ${p.name}`); }
function dcCellH(D,k){ const L=(D.cells[k]||[]).filter(r=>D.ok(r.p)), a=D.edit?'dcCell':D.act||'dcPos', v=`${D.tid}:${k}`, more=L.length-DC_SHOW, rk=D.rank?dcPosRank(D,k):0;
  const chip=!rk?'':D.own?`<button type="button" class="dc-rk ${dcRkC(rk)}" data-a="dcDiag" data-v="${k}" title="이 자리 주전 능력의 리그 순위 · 누르면 포지션 진단" aria-label="${esc(POSK[k])} 리그 ${rk}위, 포지션 진단 열기">${rk}위</button>`:`<i class="dc-rk ${dcRkC(rk)}" title="이 자리 주전 능력의 리그 순위">${rk}위</i>`;
  return `<div class="dc-cell${L.length?'':' empty'}${D.edit&&D.sel!=null?' tgt':''}" style="${dcAt(k)}" data-dcp="${k}" data-a="${a}" data-v="${esc(v)}" role="group" aria-label="${esc(POSK[k])} ${L.length}명"><div class="dc-h"><button type="button" class="dc-hb" data-a="${a}" data-v="${esc(v)}" aria-label="${esc(POSK[k])} ${D.edit&&D.sel!=null?'칸으로 옮기기':'후보 전체 보기'}"><b>${POSS[k]}</b></button>${chip}<em>${L.length}</em>${D.edit?`<button type="button" class="dc-add${UI.dcAdd===v?' on':''}" data-a="dcAddOpen" data-v="${esc(v)}" title="이 자리에 선수 넣기" aria-label="${esc(POSK[k])}에 선수 추가">+</button>`:''}</div>`
    +`${L.slice(0,DC_SHOW).map((r,i)=>dcCard(D,k,r,i)).join('')||'<span class="dc-r none">없음</span>'}${more>0?`<button type="button" class="dc-more" data-a="${D.edit?'dcPos':a}" data-v="${esc(v)}" data-more="${more}">외 ${more}명</button>`:''}</div>`; }
function dcMound(D){ const p=D.next, lab=D.nextLab||'다음 선발';
  if(!p||!D.ok(p))return '';
  return `<button type="button" class="dc-mnd" style="${dcAt('P')}" data-a="${D.pa||'player'}" data-v="${D.pv?esc(D.pv(p)):p.id}" title="${lab}" aria-label="${lab} ${esc(p.name)}"><span class="dc-fc">${avImg(p)}</span><span class="dc-mt"><em>${lab}</em><b class="dc-nm">${esc(p.name)}</b></span></button>`; }
function dcGroupH(D,k){ const g=(D.grp||dcGroups(D.sp||[],D.pen||[],null,null))[k].filter(r=>D.ok(r.p)), a=D.edit?'dcCell':D.act||'dcPos', v=`${D.tid}:${k}`, lab=k==='SP'?'선발 로테이션':'불펜 핵심';
  const row=(r,i)=>{ const p=r.p, rp=dcRep(p), st=!healthy(p)?'<em class="dc-tg">부상</em>':'', nx=D.next&&D.next.id===p.id;
    return dcLine(D,k,r,1,`<i class="dc-rl${nx?' nx':''}"${nx?' title="다음 선발"':''}>${esc(r.role)}</i><span class="dc-fc">${avImg(p)}</span><b class="dc-nm">${esc(p.name)}</b>${st}${rchipRep(rp)}`,`${r.role}${nx?' 다음 선발':''} ${p.name}`); };
  return `<div class="dc-pg dc-${k==='SP'?'rot':'pen'}${D.edit&&D.sel!=null?' tgt':''}" style="${dcAt(k)}" data-dcp="${k}" data-a="${a}" data-v="${esc(v)}" role="group" aria-label="${lab} ${g.length}명"><div class="dc-h"><button type="button" class="dc-hb" data-a="${a}" data-v="${esc(v)}" aria-label="${lab} ${D.edit&&D.sel!=null?'으로 옮기기':'전체 보기'}"><b>${lab}</b></button><em>${g.length}</em>${D.edit?`<button type="button" class="dc-add${UI.dcAdd===v?' on':''}" data-a="dcAddOpen" data-v="${esc(v)}" title="투수 넣기" aria-label="${lab}에 투수 추가">+</button>`:''}</div>`
    +`${g.map(row).join('')||'<span class="dc-r none">없음</span>'}</div>`; }
/* the field: park picture (both layouts; the field's width picks one), eight cells, the mound and the pitcher groups (career depth chart and every ladder deck) */
/* owner 12-19: '+' opens this list beside the cell (o.pop), not a sheet that outlives the tab */
function dcAddPop(D){ if(!D.edit||!UI.dcAdd)return ''; const [ts,k]=String(UI.dcAdd).split(':'); return +ts===D.tid?dcAddSheet(D.tid,k,{pop:1}):''; }
function dcFieldH(D,label){ return `<div class="dc-fld${D.edit?' edit':''}" data-dc-tid="${esc(String(D.tid))}" aria-label="${esc(label||'뎁스 차트')}"><div class="dc-stage">${dcParkSVG('w')}${dcParkSVG('n')}${DC_POS.map(k=>dcCellH(D,k)).join('')}${dcMound(D)}${DC_PG.map(k=>dcGroupH(D,k)).join('')}${dcAddPop(D)}</div></div>`; }
function dcHead(tid,S,own,D,o){ o=o||{};
  const opt=G.teams.map(t=>`<option value="${t.id}"${t.id===tid?' selected':''}>${esc(tname(t.id))}${t.id===G.user&&!G.unemp?' (우리)':''}</option>`).join('');
  const m=(l,v,x,tip)=>`<div class="dc-m"${tip?` title="${esc(tip)}"`:''}><span>${l}</span><b>${v}</b>${x?`<em>${x}</em>`:''}</div>`;
  const rk=i=>`${S.rk[i]}위`;
  const cap=S.cap?`${money(S.cap.pay)} / ${money(S.cap.cap)}`:'-';
  const help='1군 야수는 주 포지션 칸에 한 번씩 나옵니다. 칸 맨 위가 주전이고 아래 두 명이 백업 순서입니다(나머지는 칸 이름을 누르면 보입니다). 서는 서브 포지션(숙련 50 이상), 외는 익히지 않은 포지션이고, 작은 숫자는 오늘 타순, 오른쪽 숫자는 그 자리 능력입니다. 칸 이름 옆 순위는 그 자리 주전 능력의 리그 순위입니다.'
    +(own?' PC에서는 선수를 끌어 옮기고, 휴대폰에서는 선수를 누른 뒤 옮길 칸이나 선수를 누릅니다. −는 그 자리에서 빼고, + 추가로 1군 선수를 넣습니다. 바꾼 배치는 저장되고 팀 점수·순위에 바로 반영되며 [기본 배치로]로 되돌립니다. 이 배치는 계획용이라 실제 라인업·엔트리는 바뀌지 않습니다. 타순과 지명타자는 경기 운영에서 정하고, 경기 중 대타·대수비는 감독이 그날 상황에 맞춰 고릅니다.':' 칸 이름을 누르면 그 자리 후보 전체가 열립니다. ‹ ›나 키보드 ←/→로 다른 구단을 넘겨 봅니다.')
    +' 팀 종합은 각 칸 주전 8명과 선발 5명·불펜 핵심 4명의 현재 능력 평균이며 순위는 전체 구단 중 순위입니다.';
  const sel=own&&UI.dcSel!=null&&G.players[UI.dcSel]&&G.players[UI.dcSel].team===tid?G.players[UI.dcSel]:null;
  const tools=own?`${sel?`<span class="dc-selb"><b>${esc(sel.name)}</b><button type="button" class="btn" data-a="player" data-v="${sel.id}">선수 정보</button><button type="button" class="btn" data-a="dcPick" data-v="cancel">취소</button></span>`:''}<button type="button" class="btn" data-a="dcReset"${D&&D.saved?'':' disabled'}>기본 배치로</button><button type="button" class="btn" data-a="go" data-v="roster:gplan">라인업 바꾸기</button>`:'';
  const plan=own&&D&&D.saved?'<em class="dc-plan" title="넣고 뺀 계획 기준 점수입니다. 실제 라인업·엔트리는 바뀌지 않습니다.">계획</em>':'';
  return `<header class="dc-head">${o.noPick?'':`<div class="dc-club"><button type="button" class="dc-arw" data-a="dcTeam" data-v="-1" aria-label="이전 구단" title="이전 구단 (←)">‹</button><label>${badge(tid,20)}<select data-a="rosterTeam" aria-label="구단 선택">${opt}</select></label><button type="button" class="dc-arw" data-a="dcTeam" data-v="1" aria-label="다음 구단" title="다음 구단 (→)">›</button></div>`}
    <div class="dc-sum">${plan}${m('팀 종합',rchip(S.team),rk(0))}${m('타자',rchip(S.bat),rk(1))}${m('투수',rchip(S.pit),rk(2))}${m(entryOn()?'1군 연봉':'연봉 합계',money(S.pay),'')}${m('샐러리캡',cap,'',S.cap?'샐러리캡 계산 금액 / 상한':'')}${m('평균 나이',S.age?S.age.toFixed(1)+'세':'-','')}</div>
    <div class="dc-tools">${tools}${hiI(help)}</div></header>`; }
/* o.noPick: the club page draws its own club head (no club picker here) */
function dcView(tid,pre,o){ o=o||{};
  const own=tid===G.user&&!G.unemp, D=dcData(tid,dcVis(tid)); D.rank=true;
  if(own){ if(UI.dcSel!=null&&![...DC_POS.map(k=>D.cells[k]),...DC_PG.map(k=>D.grp[k])].some(L=>L.some(r=>String(r.id)===String(UI.dcSel))))UI.dcSel=null; D.sel=UI.dcSel; } else D.edit=false;
  const S=dcSum(tid,own?D:null);
  return `<div class="dc-page ws-own${o.cls?' '+o.cls:''}" data-dc="${tid}">${pre||''}${dcHead(tid,S,own,D,o)}<div class="dc-body"><section class="card dc-field" aria-label="뎁스 차트">${dcFieldH(D)}</section></div></div>`; }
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
function dcSheet(v){ if(String(v).startsWith('add:')){ const [,a,b]=String(v).split(':'); return dcAddSheet(+a,b); } const [ts,k]=String(v).split(':'), tid=+ts; if(!G.teams.some(t=>t.id===tid))return '';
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
    /* this cell's players in depth order, then the other 1군 fielders who can play here (main or learned sub position), taken-out ones as 빠짐 */
    const L=X.concat(DC_POS.filter(c=>c!==k).flatMap(c=>D.cells[c]).concat(D.out).filter(r=>r.p.pos===k||subsOf(r.p).includes(k)).map(r=>Object.assign(dcRow(r.p,k,r.st,r.at),{no:r.no})));
    rows=L.filter(r=>ok(r.p)).map(r=>{ const rp=dcRep(r.p), w=where[r.id], lab=!w?'빠짐':w[0]===k?(w[1]===0?(r.rest?'주전 · 휴식 예정':'주전'):'백업 '+w[1]):POSS[w[0]]+' 칸'; return {...r,rp,pot:potV(rp),lab:r.st?lab+' · '+r.st:lab}; });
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
/* '+ 추가' list for one cell / group (own club): 1군 players not in it. Fielders taken out first, then the ones in other cells (picking one moves him);
   pitchers outside both groups first, then the other group's */
function dcAddSheet(tid,k,o){ if(tid!==G.user||G.unemp)return ''; const D=dcData(tid), pit=DC_PG.includes(k); if(!pit&&!DC_POS.includes(k))return '';
  const lab=pit?(k==='SP'?'선발 로테이션':'불펜 핵심'):POSK[k];
  let rows;
  if(pit){ const o=k==='SP'?'RP':'SP', inK=new Set(D.grp[k].map(r=>String(r.id))), inO=new Set(D.grp[o].map(r=>String(r.id))), act=new Set(actOf(tid).map(p=>p.id));
    rows=actOf(tid).filter(p=>p.isP&&!(p.joinY>G.year)&&!inK.has(String(p.id))).map(p=>({p,v:ovr(p),chip:rchipRep(dcRep(p)),lab:inO.has(String(p.id))?(o==='SP'?'선발 로테이션':'불펜 핵심'):posLabel(p),now:inO.has(String(p.id)),st:dcState(p,act)}));
  } else { const where={}; for(const c of DC_POS)D.cells[c].forEach(r=>{ where[r.id]=c; });
    rows=D.out.concat(DC_POS.filter(c=>c!==k).flatMap(c=>D.cells[c])).map(r=>{ const x=dcRow(r.p,k,r.st,r.at), rp=dcRep(r.p); return {p:r.p,v:x.ab,chip:dcAbChip(x.ab,rp),lab:where[r.id]?POSS[where[r.id]]+' 칸':'빠짐',now:!!where[r.id],st:r.st,mk:x.sub?(x.off?'외':'서'):''}; }); }
  rows.sort((a,b)=>(a.mk==='외')-(b.mk==='외')||a.now-b.now||b.v-a.v); /* owner 12-19: players who can play the spot first */
  const li=r=>`<button type="button" class="dc-ad" data-a="dcAdd" data-v="${tid}:${k}:${r.p.id}"><span class="dc-fc">${avImg(r.p)}</span><b class="dc-nm">${esc(r.p.name)}</b>${r.mk?`<i class="dc-mk${r.mk==='외'?' off':''}">${r.mk}</i>`:''}<em class="dc-tg${r.now?'':' good'}">${esc(r.lab)}</em>${r.st?`<em class="dc-tg">${esc(r.st)}</em>`:''}${r.chip}</button>`;
  const list=rows.length?`<div class="dc-adl">${rows.map(li).join('')}</div>`:'<p class="small muted">더 넣을 1군 선수가 없습니다.</p>';
  if(o&&o.pop)return `<div class="dc-pop" style="${dcAt(k)}" data-stop="1" role="dialog" aria-label="${esc(lab)}에 추가"><div class="dc-pop-h"><b>${esc(lab)}에 넣기</b><button type="button" class="dc-x" data-a="dcAddClose" aria-label="닫기">×</button></div>${list}</div>`;
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut dc-sheet dc-addsh" data-stop="1"><div class="sheet-head"><div><div class="eyebrow">${esc(tname(tid))} · 뎁스 차트</div><h2 class="sec">${esc(lab)}에 추가</h2></div><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
    ${rows.length?`<div class="dc-adl">${rows.map(li).join('')}</div>`:'<p class="small muted">더 넣을 1군 선수가 없습니다.</p>'}</div></div>`; }
/* moves (own club): tap a player to pick him, then tap another player (goes before him) or a cell (goes last); PC also drags.
   UI.dcSel = picked player id (view state only) */
function dcMoveUi(id,k,before){ UI.dcSel=null; if(dcMove(G.user,id,k,before))save(); render(); }
/* ‹ › / ←→: the club list in the picker's order, wrapping round */
function dcTeamStep(d){ const ids=G.teams.map(t=>t.id), cur=UI.rosterTeam??G.user, i=ids.indexOf(cur), n=ids[((i<0?0:i)+d+ids.length)%ids.length]; UI.dcSel=null; UI.rosterTeam=n; render(); }
Object.assign(A,{
  dcPos(v){ UI.sheet=null; UI.game=null; UI.posSheet='dc:'+v; renderSheet(); },
  dcSort(v){ const k=String(v).split(':')[1]; const c=UI.ls&&UI.ls.dc; UI.ls=UI.ls||{}; UI.ls.dc={k,dir:c&&c.k===k?-c.dir:(['name','pos','role','st','ct'].includes(k)?1:-1)}; renderSheet(); },
  dcPick(v){ if(v==='cancel'){ UI.dcSel=null; render(); return; } const [ts,k,id]=String(v).split(':'); if(+ts!==G.user||G.unemp)return A.player(id);
    const s=UI.dcSel; if(s==null){ UI.dcSel=id; render(); return; } if(String(s)===String(id)){ UI.dcSel=null; render(); return; } dcMoveUi(s,k,id); },
  dcCell(v){ const [ts,k]=String(v).split(':'); if(UI.dcSel!=null&&+ts===G.user&&!G.unemp)return dcMoveUi(UI.dcSel,k,null); A.dcPos(v); },
  dcDrop(v){ const [ts,k,id]=String(v).split(':'); UI.dcSel=null; if(+ts===G.user&&dcDrop(G.user,k,id))save(); render(); },
  dcAddOpen(v){ UI.dcSel=null; UI.posSheet=null; UI.dcAdd=UI.dcAdd===String(v)?null:String(v); render(); },
  dcAddClose(){ UI.dcAdd=null; render(); },
  dcAdd(v){ const [ts,k,id]=String(v).split(':'); UI.dcAdd=null; UI.posSheet=null; renderSheet(); if(+ts===G.user)dcMoveUi(id,k,null); else render(); },
  dcReset(){ UI.dcSel=null; if(dcOrdReset(G.user)){ save(); toast('기본 배치로 돌렸습니다'); } render(); },
  dcTeam(v){ dcTeamStep(+v<0?-1:1); },
  dcDiag(k){ if(!DC_POS.includes(k))return; UI.posSheet=null; UI.rosterTeam=null; UI.diagFutures=false; UI.diagFocus=k; UI.it=UI.it||{}; UI.it.roster='diag'; UI.tab='roster'; render();
    try{ requestAnimationFrame(()=>{ const el=document.querySelector('.dg.dg-focus'); if(el)el.scrollIntoView({block:'nearest'}); }); }catch(e){} }
});
if(typeof document!=='undefined'){
  /* PC drag: a card onto a card (before it, or after it past its middle) or onto a cell / group (last). Own club only (draggable cards) */
  const dcZone=e=>e.target&&e.target.closest?e.target.closest('.dc-fld.edit :is(.dc-cell,.dc-pg)[data-dcp]'):null;
  const dcClr=()=>{ for(const x of document.querySelectorAll('.dc-cell.over,.dc-pg.over,.dc-pc.drag'))x.classList.remove('over','drag'); };
  document.addEventListener('dragstart',e=>{ const c=e.target&&e.target.closest?e.target.closest('.dc-fld.edit .dc-pc[draggable="true"]'):null; if(!c)return; UI.dcDrag=c.dataset.id; c.classList.add('drag'); try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain','dc:'+c.dataset.id); }catch(x){} });
  document.addEventListener('dragover',e=>{ if(UI.dcDrag==null)return; const z=dcZone(e); if(!z)return; e.preventDefault(); try{ e.dataTransfer.dropEffect='move'; }catch(x){} if(!z.classList.contains('over')){ dcClr(); z.classList.add('over'); const d=document.querySelector('.dc-pc[data-id="'+CSS.escape(String(UI.dcDrag))+'"]'); if(d)d.classList.add('drag'); } });
  document.addEventListener('drop',e=>{ if(UI.dcDrag==null)return; const z=dcZone(e); if(!z)return; e.preventDefault(); const id=UI.dcDrag; UI.dcDrag=null; dcClr();
    const c=e.target.closest('.dc-pc'); let before=null;
    if(c&&c.dataset.id!==String(id)){ const r=c.getBoundingClientRect(); if(e.clientY<r.top+r.height/2)before=c.dataset.id; else{ let n=c.nextElementSibling; while(n&&!(n.classList&&n.classList.contains('dc-pc')))n=n.nextElementSibling; if(n&&n.dataset.id===String(id)){ n=n.nextElementSibling; while(n&&!(n.classList&&n.classList.contains('dc-pc')))n=n.nextElementSibling; } before=n?n.dataset.id:null; } }
    else if(c)return;
    const p=G.players[id]; if(p)dcMoveUi(p.id,z.dataset.dcp,before==null?null:(G.players[before]||{}).id); });
  document.addEventListener('dragend',()=>{ UI.dcDrag=null; dcClr(); });
  /* ← / → step through the clubs on the depth chart tab (not while typing, in a list box or with a sheet open) */
  document.addEventListener('keydown',e=>{ if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    if(typeof G==='undefined'||!G||UI.title||UI.tab!=='roster'||UI.posSheet||UI.sheet!=null||UI.menu||UI.game!=null||UI.cast)return;
    const t=e.target; if(t&&t.closest&&t.closest('input,select,textarea,[contenteditable]:not([contenteditable="false"]),[role="slider"],[role="listbox"],[role="combobox"]'))return;
    if(!document.querySelector('.dc-page .dc-arw'))return; e.preventDefault(); dcTeamStep(e.key==='ArrowLeft'?-1:1); });
}
