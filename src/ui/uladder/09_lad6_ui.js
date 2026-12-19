/* ===== Ladder v6 screen parts (owner 12-19 "지금 너무 허접하다": 덱을 수비 배치처럼 한눈에, 매칭은 게임이, 선수단·작전·경기는 실제 게임처럼) =====
   Pages wired by 08_lad5_ui.js (l5View): 내 덱 (depth chart) · 선수단 (roster table) · 작전 (the deck's own game plan) · 대전 (find a match ->
   pre-game -> text relay -> result, past games) · 주간 순위 (standings table) · 우승 기록.
   - ladDepthChart(e,o): one function for every deck (mine, opponent, pre-game, replay). Field from above with a box per position (header = position,
     first line = starter with batting order and that position's ability, then up to three backups who can play there, sub positions included),
     a DH box, starters 1-5 and the bullpen by role, a summary line (team/pitching/batting overall, 1st-team payroll / cap). A box opens the full
     candidate list (sortable). Kept as one function so the career depth chart (depth-chart-1219) can share or replace it later.
   - ladRosterTable(e,o): the career roster table (rosterSlot, face, overall, potential, ratings, record, pay); a row opens the career player sheet (10_lad_player.js ladPlayerSheet).
   - ladTeamView(e,o): 12-19 the career depth-chart page frame (dc-head summary, field, mound, staff, then the roster) for 내 덱 and any deck page.
   - Plan: a draft of the registered deck's plan (L6.pd). Saving sends it to the server (POST /l5/plan), which applies it to the deck only
     (FrontOfficeCore.l5DeckPlan) under the salary cap. The career G.gplan is never read for writing; 커리어 작전 다시 가져오기 copies l5Plan().
   - Games run on this device (l5Play) from the server ticket; a past game is computed again from its stored decks, seed and engine commit,
     else only the stored summary is shown. Game screens never touch the career world (cupMatch runs in its own world). */
const L6={sel:null,sort:{},rtab:'bat',pd:null,pdTab:'ln',pdHand:'R',pdSel:null,pdMsg:'',pdBad:false,m:null,mTab:'pre',gv:{},gvSel:null,away:null,awayShown:false,ctab:'mine'};
const L6_POS9=['C','1B','2B','3B','SS','LF','CF','RF','DH'];
const L6_ROLE={cl:'마무리',su:'필승조',mr:'추격조',mu:'패전조',lr:'롱릴리프'};
const l6C=()=>FrontOfficeCore;
const l6Dv=v=>{ try{ return FrontOfficeCore.dv(v); }catch(e){ return Math.round(v||0); } };
const l6Won=v=>{ try{ return FrontOfficeCore.cupWon(v); }catch(e){ return String(v); } };
const l6Rc=v=>typeof ratingChip==='function'?ratingChip(v):`<b>${esc(String(v))}</b>`;
const l6Map=e=>new Map(((e&&e.P)||[]).map(p=>[p.id,p]));
/* that position's ability: the career depth chart's posScore (batting and that spot's fielding; DH = batting) */
function l6PosAb(p,pos){ if(!p||!p.r)return 0; try{ return l6Dv(p.isP?ovr(p):posScore(p,pos)); }catch(e){ return l6Dv(ovr(p)); } }
function l6Def(p,pos){ if(!p||!p.r||pos==='DH')return null; try{ return l6Dv(defAt(JSON.parse(JSON.stringify(p)),pos)); }catch(e){ return l6Dv(p.r.def); } }
function l6Can(p,pos){ if(!p||p.isP||!p.r)return false; if(pos==='DH')return true; if(p.pos===pos)return true; const E=p.pexp||{}; return (E[pos]||0)>=50; }
/* pen role of each reliever: the deck's bp, else the career rule (1st = closer, 2nd-4th setup) */
function l6PenRoles(e){ const out=new Map(), bp=(e&&e.bp)||{}, pl=e&&e.plan&&e.plan.pen||null; (e&&e.pen||[]).forEach((id,i)=>{ let k=bp[id]; if(pl&&Array.isArray(pl.mu)&&pl.mu.includes(id))k='mu'; out.set(id,k||(i===0?'cl':i<=3?'su':'mr')); }); return out; }
function l6Pay(e){ const C=l6C(); try{ const c=C.l5Cap(e); if(c&&c.known)return c; }catch(x){} return null; }
/* ---- depth chart ---- */
function l6Cands(e,pos){ const P=l6Map(e), inLn=new Map((e.ln||[]).map(([id,p])=>[id,p]));
  if(pos==='P')return (e.P||[]).filter(p=>p.isP);
  return (e.P||[]).filter(p=>l6Can(p,pos)).sort((a,b)=>l6PosAb(b,pos)-l6PosAb(a,pos)||(inLn.has(a.id)?-1:1)); }
/* deck snapshot -> the career depth chart's data shape (76b_depth_chart.js dcData), drawn by the same dcPosBox / dcMound / dcStaff.
   Every value is the deck's own (exact, no scouting); boxes open this deck's candidate list (l6Pos), names its player sheet (l6PSheet) */
function l6DcData(e,key){ const P=l6Map(e), ln=e.ln||[], at={}, no=new Map(); ln.forEach(([id,pos],i)=>{ at[id]=pos; no.set(id,i+1); });
  const bats=(e.P||[]).filter(p=>!p.isP), pos={};
  for(const k of DC_POS){ const s0=ln.find(x=>x[1]===k), s=s0?P.get(s0[0]):null, can=p=>l6Can(p,k);
    const L=bats.filter(p=>(!s||p.id!==s.id)&&can(p)).map(p=>dcRow(p,k,'',at[p.id]||null)).sort((x,y)=>y.ab-x.ab);
    const back=L.filter(r=>!r.at||(r.at==='DH'&&k!=='DH')).slice(0,3), start=s?Object.assign(dcRow(s,k,'',k),{no:no.get(s.id)}):null;
    pos[k]={k,start,back,all:(start?[start]:[]).concat(L)}; }
  const roles=l6PenRoles(e), sp=(e.rot||[]).map(id=>P.get(id)).filter(Boolean), inLn=new Set(ln.map(x=>x[0]));
  const pen=(e.pen||[]).map(id=>P.get(id)).filter(Boolean).map(p=>({p,role:L6_ROLE[roles.get(p.id)]||'불펜'}));
  return {tid:key,own:false,hand:null,pos,sp,pen,next:sp[0]||null,nextLab:'경기 선발',out:[],bench:bats.filter(p=>!inLn.has(p.id)),ok:()=>true,act:'l6Pos',pa:'l6PSheet',pv:p=>key+':'+p.id}; }
const l6Rep=p=>({exact:true,cur:ovr(p),ofp:null,snap:1});
/* one function for every deck (mine, opponent, pre-game, replay, plan preview): summary line + the shared depth chart field and pitching staff */
function ladDepthChart(e,o){ o=o||{}; if(!e||!Array.isArray(e.P))return '<p>덱 정보가 없습니다.</p>';
  const key=o.key||'d', pay=o.pay!==false?l6Pay(e):null, ov=e.ovr||{};
  const sum=`<div class="ldc-sum" role="list"><span role="listitem">팀 종합 <b class="num">${ov.t!=null?ov.t:'-'}</b></span><span role="listitem">투수 <b class="num">${ov.p!=null?ov.p:'-'}</b></span><span role="listitem">타자 <b class="num">${ov.b!=null?ov.b:'-'}</b></span>${pay?`<span role="listitem" class="${pay.ok?'':'bad'}">1군 연봉 <b class="num">${l6Won(pay.pay)}</b> / 캡 <b class="num">${l6Won(pay.cap)}</b></span>`:''}${e.mgr&&e.mgr.name?`<span role="listitem">감독 <b>${esc(e.mgr.name)}</b></span>`:''}</div>`;
  const body=dcWithRep(l6Rep,()=>{ const D=l6DcData(e,key), note=`<div class="dc-box dc-out" style="grid-area:out"><span class="dc-h"><b>타순</b><em>${(e.ln||[]).length}명</em></span><span class="dc-r none">칸의 숫자가 타순입니다</span></div>`;
    return `<div class="dc-body"><section class="dc-field" aria-label="${esc(o.label||'수비 배치도')}"><div class="dc-park" aria-hidden="true">${lfParkSVG()}</div><div class="dc-grid">${DC_POS.map(k=>dcPosBox(D,k)).join('')}${dcMound(D)}${note}</div></section><section class="dc-staff" aria-label="투수진">${dcStaff(D)}</section></div>`; });
  return `<div class="ldc${o.compact?' compact':''}" data-ldc="${esc(key)}">${sum}${body}</div>`; }
/* sortable candidate list for one position (or all pitchers) */
function l6CandList(e,pos,key){ const L=l6Cands(e,pos), P=l6Map(e), inLn=new Map((e.ln||[]).map(([id,p],i)=>[id,[p,i]])), roles=l6PenRoles(e), rotI=new Map((e.rot||[]).map((id,i)=>[id,i]));
  const sk='c:'+key+':'+pos, s=L6.sort[sk]||{k:pos==='P'?'ovr':'ab',d:-1};
  const cols=pos==='P'?[['name','이름'],['age','나이'],['role','역할'],['ovr','능력'],['stf','구위'],['ctl','제구'],['sta','체력'],['sal','연봉']]:[['name','이름'],['age','나이'],['now','지금'],['ab','포지션 능력'],['def','수비'],['bat','타격(컨택·파워·선구)'],['sal','연봉']];
  const where=p=>pos==='P'?(rotI.has(p.id)?`${rotI.get(p.id)+1}선발`:L6_ROLE[roles.get(p.id)]||'불펜'):inLn.has(p.id)?`${inLn.get(p.id)[1+0]+1}번 ${POSS[inLn.get(p.id)[0]]||''}`:'벤치';
  const val=(p,k)=>k==='name'?p.name:k==='age'?p.age|0:k==='role'||k==='now'?where(p):k==='ab'?l6PosAb(p,pos):k==='def'?(l6Def(p,pos)??0):k==='bat'?(p.r.con+p.r.pow+p.r.eye):k==='ovr'?l6Dv(ovr(p)):k==='sal'?p.sal||0:l6Dv(p.r[k]||0);
  const rows=L.slice().sort((a,b)=>{ const x=val(a,s.k), y=val(b,s.k); return (typeof x==='string'?String(x).localeCompare(String(y),'ko'):x-y)*s.d; });
  const cell=(p,k)=>k==='name'?`<td class="tl"><button type="button" class="lnk" data-a="l6PSheet" data-v="${esc(key)}:${p.id}">${esc(p.name)}</button></td>`:k==='bat'?`<td>${l6Rc(l6Dv(p.r.con))} ${l6Rc(l6Dv(p.r.pow))} ${l6Rc(l6Dv(p.r.eye))}</td>`:k==='sal'?`<td class="num">${l6Won(p.sal||0)}</td>`:k==='age'?`<td class="num">${p.age|0}</td>`:k==='role'||k==='now'?`<td>${esc(where(p))}</td>`:k==='def'&&pos==='DH'?'<td>-</td>':`<td>${l6Rc(val(p,k))}</td>`;
  return `<div class="ldc-cand"><header class="ui-bar"><h3>${pos==='P'?'투수':esc(POSK[pos]||pos)} 후보 <small>${L.length}명</small></h3></header>
    <div class="ui-scroll" role="region" aria-label="${pos==='P'?'투수':esc(POSK[pos]||pos)} 후보 목록" tabindex="0"><table class="tbl l6-tbl"><thead><tr>${cols.map(([k,l])=>`<th${s.k===k?` aria-sort="${s.d>0?'ascending':'descending'}"`:''}><button type="button" class="th-s" data-a="l6Sort" data-v="${esc(sk)}|${k}">${l}${s.k===k?(s.d>0?' ▲':' ▼'):''}</button></th>`).join('')}</tr></thead><tbody>${rows.map(p=>`<tr>${cols.map(([k])=>cell(p,k)).join('')}</tr>`).join('')||`<tr><td colspan="${cols.length}">이 자리를 볼 수 있는 선수가 없습니다.</td></tr>`}</tbody></table></div></div>`; }
/* ---- compact roster under the team view (the career 선수 명단 look: slot badge, face, name, age, overall, potential, position, ratings,
   season line, pay). A row opens the career player sheet on this snapshot (10_lad_player.js). Potential: our own players only, from our
   scouts (same as the career); other GMs' players show 미확인. ---- */
const L6_BCOL=[['slot','구분'],['name','선수'],['age','나이'],['ovr','종합'],['pot','잠재력'],['pos','포지션'],['con','컨택'],['pow','파워'],['eye','선구'],['spd','주력'],['def','수비'],['ops','OPS'],['hr','홈런'],['war','WAR'],['sal','연봉']];
const L6_PCOL=[['slot','구분'],['name','선수'],['age','나이'],['ovr','종합'],['pot','잠재력'],['th','투구'],['stf','구위'],['ctl','제구'],['sta','체력'],['velo','구속'],['era','ERA'],['ip','이닝'],['war','WAR'],['sal','연봉']];
function l6OwnRep(p,own){ if(!own||typeof G==='undefined'||!G||!G.players)return null; const cp=G.players[p.id]; if(!cp||cp.name!==p.name||cp.team!==G.user)return null; try{ return {cp,rp:scoutReport(cp)}; }catch(e){ return null; } }
function ladRosterTable(e,o){ o=o||{}; if(!e||!Array.isArray(e.P))return ''; const key=o.key||'r', tab=L6.rtab==='pit'?'pit':'bat', own=!!o.own;
  const ln=new Map((e.ln||[]).map(([id,pos],i)=>[id,[pos,i]])), rotI=new Map((e.rot||[]).map((id,i)=>[id,i])), roles=l6PenRoles(e);
  const slot=p=>p.isP?(rotI.has(p.id)?[`${rotI.get(p.id)+1}선발`,'선발 로테이션']:[L6_ROLE[roles.get(p.id)]||'불펜','불펜']):ln.has(p.id)?[POSK[ln.get(p.id)[0]]||ln.get(p.id)[0],'주전']:[POSK[p.pos]||p.pos,'벤치'];
  const ord=p=>p.isP?(rotI.has(p.id)?rotI.get(p.id):10+(e.pen||[]).indexOf(p.id)):ln.has(p.id)?ln.get(p.id)[1]:20;
  const pr=new Map(e.P.map(p=>[p.id,l6OwnRep(p,own)])), potV=p=>{ const x=pr.get(p.id); try{ return x&&x.rp&&x.rp.ofp!=null?potVal(x.rp):-1; }catch(er){ return -1; } };
  const st=p=>p.st||{}, f3=v=>v==null?'-':Number(v).toFixed(3).replace(/^0/,'');
  const COLS=tab==='pit'?L6_PCOL:L6_BCOL, sk='r:'+key+':'+tab, s=L6.sort[sk]||{k:'slot',d:1};
  const val=(p,k)=>k==='name'?p.name:k==='slot'?ord(p):k==='pos'?(POSS[p.pos]||p.pos):k==='age'?p.age|0:k==='th'?p.th||'':k==='ovr'?l6Dv(ovr(p)):k==='pot'?potV(p):k==='sal'?p.sal||0:k==='velo'?(+p.velo||0)
    :k==='ops'?(st(p).ops??-1):k==='hr'?(st(p).hr??-1):k==='war'?(st(p).war??-99):k==='era'?-(st(p).era??99):k==='ip'?(st(p).outs??-1):l6Dv(p.r[k]||0);
  const rows=(e.P||[]).filter(p=>!!p.isP===(tab==='pit')).sort((a,b)=>{ const x=val(a,s.k), y=val(b,s.k); return (typeof x==='string'?String(x).localeCompare(String(y),'ko'):x-y)*s.d; });
  const sub=p=>{ const L=L6_POS9.filter(x=>x!=='DH'&&x!==p.pos&&l6Can(p,x)).map(x=>POSS[x]); return L.length?` <i class="rt-sub">${esc(L.join('·'))}</i>`:''; };
  const cell=(p,k)=>{ switch(k){
    case 'slot':{ const [l,g]=slot(p); return typeof rosterSlot==='function'?rosterSlot(p,g,l,p.no):`<td class="rtc-slot">${esc(l)}</td>`; }
    case 'name':return `<td class="rta-l rtc-name"><span class="pn">${avImg((l6OwnRep(p,own)||{}).cp||p)}<span class="rt-player-name" title="${esc(p.name)}">${esc(p.name)}</span>${p.tw?' <span class="ul-k">이도류</span>':''}</span></td>`;
    case 'pos':return `<td class="rta-l rtpos"><span class="rt-pos">${esc(POSS[p.pos]||p.pos||'')}${sub(p)}</span></td>`;
    case 'age':return `<td class="num">${p.age|0}</td>`; case 'th':return `<td>${esc((p.th||'우')+'투')}</td>`;
    case 'pot':{ const x=pr.get(p.id); return `<td>${x&&x.rp&&typeof potChip==='function'?potChip(x.rp,x.cp):'<span class="small muted" title="다른 단장의 선수라 잠재력을 알 수 없습니다">-</span>'}</td>`; }
    case 'sal':return `<td class="num">${l6Won(p.sal||0)}</td>`; case 'velo':return `<td class="num">${p.velo?Math.round(p.velo)+'km':'-'}</td>`;
    case 'ops':return `<td class="num">${f3(st(p).ops)}</td>`; case 'hr':return `<td class="num">${st(p).hr??'-'}</td>`; case 'war':return `<td class="num">${st(p).war!=null?Number(st(p).war).toFixed(1):'-'}</td>`;
    case 'era':return `<td class="num">${st(p).era!=null?Number(st(p).era).toFixed(2):'-'}</td>`; case 'ip':return `<td class="num">${st(p).outs!=null&&typeof ipStr==='function'?ipStr(st(p).outs):'-'}</td>`;
    default:return `<td>${l6Rc(val(p,k))}</td>`; } };
  const seg=`<div class="seg" role="group" aria-label="야수·투수"><button type="button" data-a="l6RTab" data-v="bat" class="${tab==='bat'?'on':''}" aria-pressed="${tab==='bat'}">야수 ${(e.P||[]).filter(p=>!p.isP).length}</button><button type="button" data-a="l6RTab" data-v="pit" class="${tab==='pit'?'on':''}" aria-pressed="${tab==='pit'}">투수 ${(e.P||[]).filter(p=>p.isP).length}</button></div>`;
  const yr=(e.P.find(p=>p.st&&p.st.y)||{}).st;
  return `<section class="card l6-ros"><header class="ui-bar"><h3>선수 명단</h3>${seg}<span class="small muted">${yr?esc(yr.y+' 시즌 성적'):'시즌 성적 없음'}</span><div class="ui-tools">${hiI('등록한 덱의 1군 전원입니다. 열 제목을 누르면 정렬하고, 줄을 누르면 선수 정보가 열립니다. 성적은 덱을 등록할 때의 커리어 시즌 기록입니다.'+(own?'':' 다른 단장의 선수라 잠재력은 알 수 없습니다.'))}</div></header>
    <div class="ui-scroll" role="region" aria-label="${tab==='pit'?'투수':'야수'} 명단" tabindex="0"><table class="sqt rt rt-slot l6-tbl l6-rt"><thead><tr>${COLS.map(([k,l])=>`<th class="${k==='name'?'rta-l rtc-name':k==='slot'?'rtc-slot':''}"${s.k===k?` aria-sort="${s.d>0?'ascending':'descending'}"`:''}><button type="button" class="th-s" data-a="l6Sort" data-v="${esc(sk)}|${k}">${l}${s.k===k?(s.d>0?' ▲':' ▼'):''}</button></th>`).join('')}</tr></thead>
    <tbody>${rows.map(p=>`<tr class="click" data-rowtap tabindex="0" role="button" data-a="l6PSheet" data-v="${esc(key)}:${p.id}" aria-label="${esc(p.name)} 선수 정보">${COLS.map(([k])=>cell(p,k)).join('')}</tr>`).join('')}</tbody></table></div></section>`; }
/* career club summary (76b dcRate0) on the deck's own players: plain means of current ability (ovr). 타자 = the nine starters,
   투수 = rotation .65 + bullpen .35, 팀 = 타자 .55 + 투수 .45 */
function l6Rate(e){ const P=l6Map(e), m=L=>L.length?L.reduce((a,p)=>a+ovr(p),0)/L.length:0, g=ids=>(ids||[]).map(id=>P.get(id)).filter(Boolean);
  const bat=m(g((e.ln||[]).map(x=>x[0]))), pit=m(g(e.rot).slice(0,5))*.65+m(g(e.pen))*.35; return {team:bat*.55+pit*.45,bat,pit}; }
/* the career club page frame (76b dcView): header with the summary metrics, the field and the pitching staff, the compact roster below.
   o = {key, own, badge, sub, tools, scout (the scouting line), side (ladder cards under the pitching staff)} */
function ladTeamView(e,o){ o=o||{}; if(!e||!Array.isArray(e.P))return '<p>덱 정보가 없습니다.</p>';
  const key=o.key||'d', pay=l6Pay(e), S=l6Rate(e), age=e.P.reduce((a,p)=>a+(p.age||0),0)/Math.max(1,e.P.length);
  const m=(l,v,cls,tip)=>`<div class="dc-m${cls?' '+cls:''}"${tip?` title="${esc(tip)}"`:''}><span>${l}</span><b>${v}</b></div>`;
  const help='야수 칸: 맨 위가 주전(숫자는 타순), 아래는 그 자리를 볼 수 있는 벤치 선수입니다. 주는 주 포지션, 서는 서브 포지션입니다. 숫자는 그 자리 능력(타격과 그 자리 수비)입니다. 칸을 누르면 후보 전체를 봅니다. 종합은 주전 9명과 선발 5명·불펜의 현재 능력 평균입니다(커리어 뎁스 차트와 같은 식).';
  const head=`<header class="dc-head l6-tvh"><div class="dc-club">${o.badge||''}<b class="l6-tvn">${esc(e.name||'')}</b>${o.sub?`<span class="l6-tvs">${o.sub}</span>`:''}</div>
    <div class="dc-sum">${m('팀 종합',rchip(S.team))}${m('타자',rchip(S.bat))}${m('투수',rchip(S.pit))}${pay?m('1군 연봉',l6Won(pay.pay),pay.ok?'':'bad'):''}${pay?m('샐러리캡',l6Won(pay.cap)):''}${m('평균 나이',age.toFixed(1)+'세')}${e.mgr&&e.mgr.name?m('감독',esc(e.mgr.name)):''}</div>
    <div class="dc-tools">${o.tools||''}${hiI(help)}</div></header>${o.scout?`<p class="l6-tvsc">${o.scout}</p>`:''}`;
  const body=dcWithRep(l6Rep,()=>{ const D=l6DcData(e,key), note=`<div class="dc-box dc-out" style="grid-area:out"><span class="dc-h"><b>타순</b><em>${(e.ln||[]).length}명</em></span><span class="dc-r none">칸의 숫자가 타순입니다</span></div>`;
    return `<div class="dc-body"><section class="card dc-field" aria-label="${esc(o.label||'수비 배치도')}"><div class="dc-park" aria-hidden="true">${lfParkSVG()}</div><div class="dc-grid">${DC_POS.map(k=>dcPosBox(D,k)).join('')}${dcMound(D)}${note}</div></section><div class="l6-tvr"><section class="card dc-staff" aria-label="투수진">${dcStaff(D)}</section>${o.side||''}</div></div>`; });
  return `<div class="dc-page ws-own l6-tv" data-ldc="${esc(key)}">${head}<div class="l6-tvb">${body}${ladRosterTable(e,{key,own:o.own})}</div></div>`; }
/* a box's full candidate list: the career depth chart's list sheet frame (76b dcSheet) on the deck */
function ladPosSheet(){ const S=UI.ladPos, e=S&&l6DeckOf(S.k); if(!e)return ''; const pos=S.pos==='SP'||S.pos==='RP'?'P':S.pos;
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut dc-sheet" data-stop="1" role="dialog" aria-label="후보 목록"><div class="sheet-head"><div><div class="eyebrow">${esc(e.name||'')} · 배치도</div><h2 class="sec">${pos==='P'?'투수':esc(POSK[pos]||pos)} 후보</h2></div><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>${l6CandList(e,pos,S.k)}</div></div>`; }
/* ---- 작전 (the registered deck's own plan) ---- */
function l6PdLoad(force){ const M=L5.me; if(!M||!M.e)return null; const h=M.e.h||'';
  if(!force&&L6.pd&&L6.pd.h===h)return L6.pd;
  const e=JSON.parse(JSON.stringify(M.e)), plan=JSON.parse(JSON.stringify(e.plan||{tac:{}}));
  if(!plan.lnR)plan.lnR=(e.ln||[]).map(x=>[x[0],x[1]]); if(!plan.rot)plan.rot=(e.rot||[]).slice(); if(!plan.pen){ const R=l6PenRoles(e), pe={su:[],mu:[]}; for(const [id,k] of R){ if(k==='cl')pe.cl=id; else if(k==='lr')pe.lr=id; else if(k==='su')pe.su.push(id); } plan.pen=pe; }
  L6.pd={h,e,plan,base:JSON.stringify(plan)}; L6.pdSel=null; return L6.pd; }
const l6PdDirty=()=>!!(L6.pd&&JSON.stringify(L6.pd.plan)!==L6.pd.base);
/* the deck the server would store with this plan (same pure function the server runs) */
function l6PdDeck(){ const D=L6.pd; return D?l6C().l5DeckPlan(D.e,D.plan):null; }
function l6PdCheck(){ const C=l6C(), x=l6PdDeck(); if(!x)return {ok:false,msg:'등록한 덱이 없습니다.'};
  const v=C.cupValidate(x,{}); if(!v.ok)return {ok:false,msg:v.errors[0]&&v.errors[0].msg||'구성을 확인해 주세요.'};
  const c=C.l5Cap(x); if(!c.ok)return {ok:false,msg:c.known?`1군 연봉 합계가 샐러리캡보다 ${C.cupWon(c.over)} 많아 저장할 수 없습니다.`:'연봉 기록이 없는 덱입니다.',cap:c};
  const L=x.ln||[]; if(L.some(([id,pos])=>pos==='C'&&(l6Map(x).get(id)||{}).pos!=='C'))return {ok:false,msg:'포수 자리에는 포수만 설 수 있습니다.'};
  return {ok:true,cap:c,x}; }
function l6Ln(){ const D=L6.pd; const k=L6.pdHand==='L'?'lnL':'lnR'; if(!D.plan[k])D.plan[k]=(D.plan.lnR||D.e.ln).map(x=>[x[0],x[1]]); return D.plan[k]; }
function l6PlanView(){ const C=l6C(), M=L5.me; if(!M||!M.deck)return [l5Card('작전','<p>먼저 내 덱을 등록해 주세요. 등록할 때의 커리어 경기 운영이 래더 작전의 처음 값이 됩니다.</p>')];
  if(!M.e)return [l5Card('작전','<p>덱 작전을 받는 중입니다.</p>')];
  const D=l6PdLoad(); const x=l6PdDeck()||D.e, P=l6Map(D.e), chk=l6PdCheck();
  const tabs=[['ln','타순·수비'],['pit','마운드'],['tac','작전'],['pi','선수별 지시'],['fd','수비 시프트'],['situ','상황별 지시']];
  const nav=`<nav class="seg itabs l6-ptabs no-hoist" aria-label="작전 항목">${tabs.map(([k,l])=>`<button type="button" data-a="l6PTab" data-v="${k}" class="${L6.pdTab===k?'on':''}" aria-pressed="${L6.pdTab===k}">${l}</button>`).join('')}</nav>`;
  let body='';
  const sel=(a,v,cur,opts,lab)=>`<select class="ui-ctl gp-sel" data-l6sel="${a}" data-v="${esc(String(v))}" aria-label="${esc(lab)}">${opts.map(([k,l])=>`<option value="${esc(String(k))}"${String(cur)===String(k)?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  if(L6.pdTab==='ln'){ const L=l6Ln(), inL=new Set(L.map(z=>z[0])), bench=D.e.P.filter(p=>!p.isP&&!inL.has(p.id)), s=L6.pdSel||'';
    const tok=(t,p,lab,sub)=>`<button type="button" class="l6-tok${s===t?' sel':''}" data-a="l6Tap" data-v="${t}" aria-pressed="${s===t}" aria-label="${esc(lab)}">${p?`<b>${esc(p.name)}</b>`:'<b>비어 있음</b>'}${sub||''}</button>`;
    const order=L.map(([id,pos],i)=>{ const p=P.get(id); return `<li class="l6-oi"><span class="num">${i+1}</span>${tok('f:'+pos,p,`${i+1}번 ${POSK[pos]} ${p?p.name:''}`,`<small>${esc(POSS[pos]||pos)} · 능력 ${p?l6PosAb(p,pos):'-'}</small>`)}<span class="l6-ud"><button type="button" class="btn dense" data-a="l6Ord" data-v="${i}:-1" aria-label="${i+1}번 위로" ${i===0?'disabled':''}>▲</button><button type="button" class="btn dense" data-a="l6Ord" data-v="${i}:1" aria-label="${i+1}번 아래로" ${i===8?'disabled':''}>▼</button></span></li>`; }).join('');
    const bn=bench.map(p=>tok('b:'+p.id,p,'벤치 '+p.name,`<small>${esc(POSS[p.pos]||p.pos)} · 종합 ${l6Dv(ovr(p))}</small>`)).join('')||'<p class="l5-cap">벤치 야수가 없습니다.</p>';
    const hand=`<div class="seg" role="group" aria-label="상대 선발"><button type="button" data-a="l6Hand" data-v="R" class="${L6.pdHand!=='L'?'on':''}" aria-pressed="${L6.pdHand!=='L'}">우투 상대</button><button type="button" data-a="l6Hand" data-v="L" class="${L6.pdHand==='L'?'on':''}" aria-pressed="${L6.pdHand==='L'}">좌투 상대${D.plan.lnL?'':' (우투와 같음)'}</button></div>`;
    const preview=Object.assign({},x,{ln:L.map(z=>[z[0],z[1]])});
    body=`<div class="l6-pln"><div class="l6-pcol">${hand}<p class="l5-cap">${s?'바꿀 자리나 벤치 선수를 누르세요(같은 칸을 다시 누르면 취소).':'타순 칸을 누른 뒤 다른 타순 칸(자리 맞바꾸기)이나 벤치 선수(교체)를 누릅니다.'}</p><ol class="l6-ord">${order}</ol><p class="dk-t">벤치</p><div class="l6-bn">${bn}</div></div><div class="l6-pcol">${ladDepthChart(preview,{key:'pd',compact:true,pay:false,label:'작전 미리 보기 배치도'})}</div></div>`; }
  else if(L6.pdTab==='pit'){ const pl=D.plan, rot=pl.rot||[], pits=D.e.P.filter(p=>p.isP), role=l6PenRoles(x);
    const rRow=(id,i)=>{ const p=P.get(id); return p?`<li class="l6-oi"><span class="num">${i+1}</span><b>${esc(p.name)}</b> <small>${esc(p.th||'우')}투 · 능력 ${l6Dv(ovr(p))}</small><span class="l6-ud"><button type="button" class="btn dense" data-a="l6Rot" data-v="${id}:-1" ${i===0?'disabled':''} aria-label="${esc(p.name)} 앞으로">▲</button><button type="button" class="btn dense" data-a="l6Rot" data-v="${id}:1" ${i===rot.length-1?'disabled':''} aria-label="${esc(p.name)} 뒤로">▼</button><button type="button" class="btn dense" data-a="l6Rot" data-v="${id}:x" ${rot.length<=1?'disabled':''}>불펜으로</button></span></li>`:''; };
    const penR=pits.filter(p=>!rot.includes(p.id)).map(p=>`<li class="l6-oi"><b>${esc(p.name)}</b> <small>${esc(p.th||'우')}투 · 능력 ${l6Dv(ovr(p))}</small>${sel('role',p.id,role.get(p.id)||'mr',Object.entries(L6_ROLE),p.name+' 불펜 역할')}<button type="button" class="btn dense" data-a="l6Rot" data-v="${p.id}:+" ${rot.length>=5?'disabled':''}>선발로</button></li>`).join('');
    const bats=D.e.P.filter(p=>!p.isP);
    body=`<div class="l6-pln"><div class="l6-pcol"><p class="dk-t">선발 로테이션 <small>1선발이 래더 경기 선발입니다</small></p><ol class="l6-ord">${rot.map(rRow).join('')}</ol>
      <p class="dk-t">투수 운용</p><div class="l6-frm"><label>선발 투구 수 한도 ${sel('pc',0,pl.pc||0,[[0,'감독 판단'],...[80,90,95,100,105,110,120].map(n=>[n,n+'구'])],'선발 투구 수 한도')}</label>
      <label class="l6-ck"><input type="checkbox" data-l6ck="late" ${pl.late?'checked':''}> 리드 시 후반에 필승조 지정</label>
      <label>대타 1순위(우투 상대) ${sel('php','R',(pl.php&&pl.php.R)||'',[['','감독 판단'],...bats.map(p=>[p.id,p.name])],'우투 상대 대타 1순위')}</label>
      <label>대타 1순위(좌투 상대) ${sel('php','L',(pl.php&&pl.php.L)||'',[['','감독 판단'],...bats.map(p=>[p.id,p.name])],'좌투 상대 대타 1순위')}</label></div></div>
      <div class="l6-pcol"><p class="dk-t">불펜 역할 <small>마무리·롱릴리프는 한 명씩, 필승조·패전조는 네 명까지</small></p><ol class="l6-ord">${penR}</ol></div></div>`; }
  else if(L6.pdTab==='tac'){ body=`<div class="l6-tac">${Object.entries(C.L5_TAC).map(([k,[lab,opts]])=>{ const v=(D.plan.tac||{})[k]; const cur=v===0||v===2?v:1; return `<div class="l6-tr"><span>${esc(lab)}</span><div class="seg" role="group" aria-label="${esc(lab)}">${opts.map((o,i)=>`<button type="button" data-a="l6Tac" data-v="${k}:${i}" class="${cur===i?'on':''}" aria-pressed="${cur===i}">${esc(o)}</button>`).join('')}</div></div>`; }).join('')}</div><p class="l5-cap">감독 성향은 덱에 담긴 감독(${esc(D.e.mgr&&D.e.mgr.name||'감독')})이 평소대로 판단한다는 뜻입니다.</p>`; }
  else if(L6.pdTab==='pi'){ const pi=D.plan.pi||{}, v=(id,f)=>(pi[id]||{})[f];
    const bRows=D.e.P.filter(p=>!p.isP).map(p=>`<tr><td class="tl">${esc(p.name)}</td><td>${sel('pi',p.id+':st',v(p.id,'st')??1,[[1,'감독 판단'],[2,'그린 라이트'],[0,'도루 금지']],p.name+' 도루')}</td><td>${sel('pi',p.id+':bu',v(p.id,'bu')??1,[[1,'감독 판단'],[0,'번트 금지']],p.name+' 번트')}</td><td>${sel('pi',p.id+':ap',v(p.id,'ap')??1,[[1,'보통'],[2,'적극'],[0,'신중']],p.name+' 타격')}</td></tr>`).join('');
    const pRows=D.e.P.filter(p=>p.isP).map(p=>`<tr><td class="tl">${esc(p.name)}</td><td>${sel('pi',p.id+':pc',v(p.id,'pc')||0,[[0,'감독 판단'],...[60,70,80,90,100,110].map(n=>[n,n+'구'])],p.name+' 투구 수')}</td></tr>`).join('');
    body=`<div class="l6-pln"><div class="l6-pcol"><div class="ui-scroll" role="region" aria-label="타자 지시" tabindex="0"><table class="tbl l6-tbl"><thead><tr><th>타자</th><th>도루</th><th>번트</th><th>타격</th></tr></thead><tbody>${bRows}</tbody></table></div></div><div class="l6-pcol"><div class="ui-scroll" role="region" aria-label="투수 지시" tabindex="0"><table class="tbl l6-tbl"><thead><tr><th>투수</th><th>투구 수 한도</th></tr></thead><tbody>${pRows}</tbody></table></div></div></div>`; }
  else if(L6.pdTab==='fd'){ const F=D.plan.field&&Array.isArray(D.plan.field.rules)?D.plan.field:null, base=F?F.rules[F.rules.length-1]:null;
    const forms=['auto','base','in','dp','deep','left','right','pull'], nm=k=>k==='pull'?'타석 맞춤 시프트':(typeof GP_FIELD!=='undefined'&&GP_FIELD[k])||k;
    const cur=base&&typeof gpFieldPreset==='function'?forms.find(k=>{ const p=gpFieldPreset(k); return ['id','ia','od','oa'].every(a=>p[a]===base[a]); }):'auto';
    const others=F?F.rules.slice(0,-1):[];
    body=`<p class="dk-t">평소 수비 대형</p><div class="seg l6-forms" role="group" aria-label="평소 수비 대형">${forms.map(k=>`<button type="button" data-a="l6Form" data-v="${k}" class="${cur===k?'on':''}" aria-pressed="${cur===k}">${esc(nm(k))}</button>`).join('')}</div>
      <p class="dk-t">상황별 수비 규칙 <small>${others.length}개 · 위에서부터 먼저 맞는 규칙</small></p>${others.length?`<ul class="l6-rules">${others.map((r,i)=>`<li><span>${esc((typeof GP_FIELD_CONDITIONS!=='undefined'&&GP_FIELD_CONDITIONS[r.condition])||r.condition)}</span><small>${esc(['id','ia','od','oa'].map(a=>r[a]&&r[a]!=='auto'&&typeof GP_FIELD_AXES!=='undefined'?GP_FIELD_AXES[a][1][r[a]]:'').filter(Boolean).join(' · ')||'감독 판단')}</small><button type="button" class="btn dense" data-a="l6FRule" data-v="${i}">빼기</button></li>`).join('')}</ul>`:'<p class="l5-cap">따로 정한 상황별 수비 규칙이 없습니다. 커리어 경기 운영에서 만든 규칙은 [커리어 작전 다시 가져오기]로 옮겨 옵니다.</p>'}`; }
  else { const S=D.plan.situ||[];
    body=S.length?`<ul class="l6-rules">${S.map((r,i)=>`<li><span>${esc((C.L5_TAC[r.k]||[r.k])[0])}</span><small>${esc(l6SitTxt(r))}</small><label class="l6-ck"><input type="checkbox" data-l6ck="situ:${i}" ${r.off?'':'checked'}> 사용</label><button type="button" class="btn dense" data-a="l6Situ" data-v="${i}">빼기</button></li>`).join('')}</ul><p class="l5-cap">상대 선수나 상대 선발을 지정한 규칙은 래더에서는 쓰이지 않습니다(모든 상대·모든 선발 규칙만 적용).</p>`:'<p class="l5-cap">상황별 지시가 없습니다. 커리어 경기 운영의 상황별 지시는 [커리어 작전 다시 가져오기]로 옮겨 옵니다.</p>'; }
  const dirty=l6PdDirty();
  const bar=`<div class="l6-pbar">${!chk.ok?`<div class="note bad">${esc(chk.msg)}</div>`:''}${L6.pdMsg?`<div class="note ${L6.pdBad?'bad':'good'}" role="status">${esc(L6.pdMsg)}</div>`:''}<div class="btns"><button type="button" class="btn primary" data-a="l6PSave" ${L5.busy||!dirty||!chk.ok?'disabled':''}>래더 덱에 저장</button><button type="button" class="btn" data-a="l6PUndo" ${dirty?'':'disabled'}>되돌리기</button><button type="button" class="btn" data-a="l6PCareer" ${G.unemp?'disabled':''}>커리어 작전 다시 가져오기</button></div>${chk.cap?`<p class="l5-cap">1군 연봉 ${C.cupWon(chk.cap.pay)} / 캡 ${C.cupWon(chk.cap.cap)} · 커리어 경기 운영은 바뀌지 않습니다.</p>`:''}</div>`;
  return [l5Card(`래더 작전 <small>${esc(M.deck.name)}${dirty?' · 저장 안 됨':''}</small>`,nav+`<div class="l6-pbody">${body}</div>`+bar,'래더 덱에만 저장되는 작전입니다. 커리어 경기 운영(감독과 합의한 계획)은 바뀌지 않습니다. 저장하면 다음 경기부터 이 작전으로 뜁니다. 저장할 때도 1군 연봉 합계가 샐러리캡 이하인지 봅니다.','l6-plan')]; }
function l6SitTxt(r){ const parts=[]; if(r.inn)parts.push(r.inn+'회 이후'); if(r.outs!=null&&r.outs!=='any')parts.push(r.outs+'아웃'); if(r.lead!=null&&r.lead!=='any')parts.push('점수 '+r.lead); if(r.v!=null)parts.push((l6C().L5_TAC[r.k]||[0,[]])[1][r.v]||''); return parts.filter(Boolean).join(' · ')||'조건 없음'; }
async function l6PSave(){ if(L5.busy)return; const chk=l6PdCheck(); if(!chk.ok){ L6.pdMsg=chk.msg; L6.pdBad=true; return l5Done(); }
  L5.busy=true; L6.pdMsg='저장하는 중입니다.'; L6.pdBad=false; l5Done();
  try{ const r=await ulV1Call(()=>ulNet().l5Plan(L6.pd.plan)); if(l5Ok(r)){ L5.me=Object.assign({},L5.me,{e:r.data.e,plan:r.data.plan}); L6.pd=null; l6PdLoad(true); L6.pdMsg='래더 덱에 저장했습니다. 다음 경기부터 이 작전으로 뜁니다.'; L6.pdBad=false; if(L5.me&&L5.me.pub)delete L5.dk[L5.me.pub]; }
    else { L6.pdMsg=l5Err(r,'저장하지 못했습니다.'); L6.pdBad=true; } }
  finally{ L5.busy=false; l5Done(); } }
/* ---- 대전 (match) ---- */
function l6SumOf(g,T){ const L=l5Line(g), pick=k=>g.sp&&g.sp[k]&&g.sp[k].name||''; return {w:g.dec&&g.dec.w||'',l:g.dec&&g.dec.l||'',sv:g.dec&&g.dec.sv||'',mvp:g.mvp?g.mvp.name+' '+(g.mvp.txt||''):'',spa:pick('A'),spb:pick('B'),la:L?L.a:null,lb:L?L.b:null}; }
/* one game from a ticket or a stored game: {sa,sb,inn,game} (same decks + same seed = same game) */
function l6Run(A,B,seed){ let x=null; try{ x=l5Play(A,B,{seed}); }catch(e){ console.error(e); x=null; } return x&&x.ok?x:null; }
function l6ReplaySame(stored,x){ return !!(x&&stored&&x.sa===stored.sa&&x.sb===stored.sb&&x.inn===stored.inn); }
async function l6Find(){ if(L5.busy)return; const M=L5.me; L5.busy=true; L6.m={st:'find'}; L6.mTab='pre'; L5.msg=''; l5Done();
  try{ if(!await ulV1Player()){ L6.m={st:'err',msg:'래더 서버에 연결하지 못했습니다.'}; return; }
    const r=await ulV1Call(()=>ulNet().l5Match()); if(!l5Ok(r)){ L6.m={st:'err',msg:l5Err(r,'상대를 찾지 못했습니다.')}; return; }
    const T=r.data; L6.m={st:'sim',T}; l5Done(); await new Promise(res=>setTimeout(res,30));
    const x=l6Run(T.mine,T.e,T.seed); if(!x){ L6.m={st:'err',msg:'경기를 진행하지 못했습니다. 게임을 새로 고친 뒤 다시 시도해 주세요.'}; return; }
    const g=x.game, Ln=l5Line(g), body={ticket:T.ticket,sa:g.sa,sb:g.sb,inn:g.inn,la:Ln?Ln.a:null,lb:Ln?Ln.b:null,eng:typeof teleVer==='function'?String(teleVer()).slice(0,40):'',box:l5Box(g),sum:l6SumOf(g,T)};
    L6.m={st:'pre',T,g,x,R:null,step:0,lines:String(g.log||'').split('\n')}; l5Done();
    let rr=await ulV1Call(()=>ulNet().l5Result(body));
    if(!rr.ok&&rr.status===429&&rr.data&&rr.data.error==='too_fast'){ await new Promise(res=>setTimeout(res,Math.min(11e3,(rr.data.wait|0)+300))); rr=await ulV1Call(()=>ulNet().l5Result(body)); }
    if(L6.m&&L6.m.T===T){ L6.m.R=l5Ok(rr)?rr.data:null; L6.m.rmsg=l5Ok(rr)?'':l5Err(rr,'결과를 서버에 올리지 못했습니다.'); }
    L5.tok++; Object.assign(L5,{meSt:'',boardSt:''}); if(T.opp&&T.opp.pub)delete L5.dk[T.opp.pub]; void M; }
  finally{ L5.busy=false; l5Done(); } }
/* text relay: one line per tick, skip shows the end */
function l6Tick(){ const m=L6.m; if(!m||m.st!=='live')return; clearTimeout(L6.tm); m.step=Math.min(m.lines.length,(m.step|0)+1); if(m.step>=m.lines.length){ m.st='post'; } l5Done(); if(m.st==='live')L6.tm=setTimeout(l6Tick,m.fast?60:420); }
function l6SideNames(T,role){ const a={name:(T.me&&T.me.name)||'내 덱'}, b={name:T.opp.name,nickname:T.opp.nickname}; return role==='b'?{A:b,B:a}:{A:a,B:b}; }
function l6Pre(m){ const T=m.T, g=m.g, sp=k=>g.sp&&g.sp[k]?`<b>${esc(g.sp[k].name)}</b> <small>능력 ${g.sp[k].o}</small>`:'-';
  const head=`<div class="l6-vs"><div><span>${esc((T.me&&T.me.name)||'내 덱')}</span><b class="num">${T.me.score|0}</b></div><em>VS</em><div><span>${esc(T.opp.name||'')} <small>${esc(T.opp.nickname||'')}</small></span><b class="num">${T.opp.score|0}</b></div></div>
    <div class="l6-spm"><span>선발 대결</span>${sp('A')}<em>vs</em>${sp('B')}</div>
    <p class="l5-cap">매칭: ${esc(T.match&&T.match.text||'')} 안 ${T.match?T.match.n|0:0}개 덱 중 서버가 골랐습니다 · 예상 승률 ${Math.round((T.exp||0)*100)}% · 이기면 ${l5Sgn(T.win)} · 지면 ${l5Sgn(T.lose)}${T.repeat>=2?' · 같은 상대 반복(1/5)':''}</p>
    <div class="btns"><button type="button" class="btn primary" data-a="l6Live">경기 시작(문자 중계)</button><button type="button" class="btn" data-a="l6Skip">건너뛰고 결과 보기</button></div>`;
  const side=(e,k,lab)=>`<div class="l6-side"><p class="dk-t">${esc(lab)}</p>${ladDepthChart(e,{key:k,compact:true,label:lab+' 수비 배치도'})}${l6LineupCard(e)}</div>`;
  const tabs=`<div class="seg l6-sidetab" role="group" aria-label="팀 보기"><button type="button" data-a="l6Side" data-v="a" class="${L6.mSide!=='b'?'on':''}" aria-pressed="${L6.mSide!=='b'}">우리</button><button type="button" data-a="l6Side" data-v="b" class="${L6.mSide==='b'?'on':''}" aria-pressed="${L6.mSide==='b'}">상대</button></div>`;
  return [l5Card('경기 전',head,'상대는 서버가 내 점수와 가까운 덱 가운데 무작위로 골랐습니다. 경기는 이 기기에서 서버가 준 seed로 한 번 계산합니다. 부상·피로는 없습니다.')+l5Card('양 팀 배치도',tabs+`<div class="l6-two ${L6.mSide==='b'?'l6-sb':'l6-sa'}">${side(T.mine,'ma','우리 · '+((T.me&&T.me.name)||'내 덱'))}${side(T.e,'mb','상대 · '+(T.opp.name||''))}</div>`,'','l6-twoc')]; }
function l6LineupCard(e){ const P=l6Map(e); return `<div class="ui-scroll" role="region" aria-label="라인업" tabindex="0"><table class="tbl l6-tbl l6-lu"><thead><tr><th>#</th><th>이름</th><th>자리</th><th>능력</th></tr></thead><tbody>${(e.ln||[]).map(([id,pos],i)=>{ const p=P.get(id); return p?`<tr><td class="num">${i+1}</td><td class="tl">${esc(p.name)}</td><td>${esc(POSS[pos]||pos)}</td><td>${l6Rc(l6PosAb(p,pos))}</td></tr>`:''; }).join('')}</tbody></table></div>`; }
function l6Score(m){ const g=m.g, L=l5Line(g); if(!L)return ''; const upto=m.st==='live'?m.lines.slice(0,m.step):null;
  /* during the relay only finished half innings show (row a bats first): hi = index of the half now on the field */
  let hi=-1; if(upto)for(const t of upto){ const z=/^\[(\d+)회(초|말)\]/.exec(t); if(z)hi=(z[1]-1)*2+(z[2]==='말'?1:0); }
  const cut=(v,o)=>v.map((x,j)=>2*j+o<hi?x:null);
  const ra=upto?cut(L.a,0).reduce((s,x)=>s+(x||0),0):L.ra[0], rb=upto?cut(L.b,1).reduce((s,x)=>s+(x||0),0):L.rb[0];
  return `<div class="tw"><table class="ls"><thead><tr><th></th>${Array.from({length:L.n},(_,j)=>`<th>${j+1}</th>`).join('')}<th class="key">R</th><th>H</th><th>E</th></tr></thead><tbody>${[[L.na,upto?cut(L.a,0):L.a,ra,L.ra],[L.nb,upto?cut(L.b,1):L.b,rb,L.rb]].map(([n,v,r,x])=>`<tr><td>${esc(n)}</td>${v.map(z=>`<td>${z==null?'':z}</td>`).join('')}<td class="key">${r}</td><td>${upto?'':esc(x[1])}</td><td>${upto?'':esc(x[2])}</td></tr>`).join('')}</tbody></table></div>`; }
function l6Live(m){ const ls=m.lines.slice(0,m.step).slice(-40).reverse();
  return [l5Card('경기 중 · 문자 중계',l6Score(m)+`<ol class="l6-relay" aria-live="polite">${ls.map(t=>`<li class="${/^\[\d+회/.test(t)?'inn':/홈인|홈런/.test(t)?'run':''}">${esc(t)}</li>`).join('')}</ol><div class="btns"><button type="button" class="btn" data-a="l6Fast">${m.fast?'보통 속도':'빠르게'}</button><button type="button" class="btn primary" data-a="l6Skip">건너뛰기</button></div>`,'경기 기록을 한 줄씩 보여 줍니다. 결과는 이미 정해져 서버에 올라가 있습니다.','l6-livec')]; }
/* box score, scoring plays, decisions (shared by a fresh game and a replay) */
function l6Box(g,names){ const st=g.stats||{bat:[],pit:[]};
  const bat=k=>`<div class="ui-scroll" role="region" aria-label="${esc(names[k])} 타자 기록" tabindex="0"><table class="tbl l6-tbl l6-box"><thead><tr><th>${esc(names[k])} 타자</th><th>타수</th><th>안타</th><th>홈런</th><th>타점</th><th>득점</th><th>볼넷</th><th>삼진</th></tr></thead><tbody>${st.bat.filter(x=>x.k===k).map(x=>`<tr><td class="tl">${esc(x.name)}</td><td class="num">${x.ab|0}</td><td class="num">${x.h|0}</td><td class="num">${x.hr|0}</td><td class="num">${x.rbi|0}</td><td class="num">${x.r|0}</td><td class="num">${x.bb|0}</td><td class="num">${x.so|0}</td></tr>`).join('')}</tbody></table></div>`;
  const ip=o=>`${Math.floor(o/3)}${o%3?'.'+(o%3):''}`;
  const pit=k=>`<div class="ui-scroll" role="region" aria-label="${esc(names[k])} 투수 기록" tabindex="0"><table class="tbl l6-tbl l6-box"><thead><tr><th>${esc(names[k])} 투수</th><th>이닝</th><th>피안타</th><th>볼넷</th><th>삼진</th><th>실점</th><th>자책</th><th>결과</th></tr></thead><tbody>${st.pit.filter(x=>x.k===k).map(x=>`<tr><td class="tl">${esc(x.name)}</td><td class="num">${ip(x.outs|0)}</td><td class="num">${x.h|0}</td><td class="num">${x.bb|0}</td><td class="num">${x.so|0}</td><td class="num">${x.r|0}</td><td class="num">${x.er|0}</td><td>${x.w?'승':x.l?'패':x.sv?'세이브':x.hld?'홀드':''}</td></tr>`).join('')}</tbody></table></div>`;
  const hl=(g.hl||[]).map(h=>`<li><b>${h.inn|0}회${esc(h.half||'')}</b> ${esc(h.team||'')} — ${esc((h.plays||[]).join(', '))} <small>${esc(h.score||'')}</small></li>`).join('');
  const dec=g.dec?`<div class="l6-dec"><span>승리 <b>${esc(g.dec.w||'-')}</b></span><span>패전 <b>${esc(g.dec.l||'-')}</b></span><span>세이브 <b>${esc(g.dec.sv||'-')}</b></span>${g.mvp&&g.mvp.name?`<span>수훈 <b>${esc(g.mvp.name)}</b> <small>${esc(g.mvp.txt||'')}</small></span>`:''}${g.wh&&g.wh.name?`<span>결승타 <b>${esc(g.wh.name)}</b> <small>${esc(g.wh.txt||'')}</small></span>`:''}</div>`:'';
  return {dec,hl:hl?`<ol class="l6-hl">${hl}</ol>`:'<p class="l5-cap">득점 장면이 없습니다.</p>',bat:bat('A')+bat('B'),pit:pit('A')+pit('B')}; }
function l6Post(m){ const T=m.T, g=m.g, R=m.R, res=g.sa>g.sb?'승리':g.sa<g.sb?'패배':'무승부', B=l6Box(g,{A:(T.me&&T.me.name)||'우리',B:T.opp.name||'상대'});
  const dl=R?`<div class="l5-dl"><b class="num ${R.d>0?'good':R.d<0?'bad':''}">${l5Sgn(R.d)}</b><span>내 점수 <b class="num">${R.score}</b>${R.rank?` · 이번 주 ${R.rank}위`:''}${R.f<1?' · 같은 상대 반복(1/5)':''}</span><small>상대 ${l5Sgn(R.dopp)} → ${R.opp_score}</small></div>`:m.rmsg?`<div class="note bad">${esc(m.rmsg)}</div>`:'<p class="l5-cap">결과를 올리는 중입니다.</p>';
  const tabs=[['box','박스스코어'],['hl','득점 장면'],['pit','투수 기록']];
  const nav=`<nav class="seg itabs no-hoist" aria-label="경기 기록">${tabs.map(([k,l])=>`<button type="button" data-a="l6MTab" data-v="${k}" class="${(L6.mTab==='pre'?'box':L6.mTab)===k?'on':''}">${l}</button>`).join('')}</nav>`;
  const cur=L6.mTab==='hl'?B.hl:L6.mTab==='pit'?B.pit:B.bat;
  return [l5Card('경기 결과',`<div class="l5-score"><span>${esc((T.me&&T.me.name)||'')}</span><b class="num">${g.sa} : ${g.sb}</b><span>${esc(T.opp.name||'')}</span><em class="${g.sa>g.sb?'good':g.sa<g.sb?'bad':''}">${res}${g.inn>9?` · ${g.inn}회`:''}</em></div>${dl}${l6Score(m)}${B.dec}
    <div class="btns"><button type="button" class="btn primary" data-a="l6Find" ${L5.busy?'disabled':''}>다음 대전</button><button type="button" class="btn" data-a="l5View" data-v="${esc(T.opp.pub||'')}">상대 덱 보기</button><button type="button" class="btn" data-a="l6MClose">닫기</button></div>`,'점수 변동은 Elo 식(기대 승률과 결과의 차이 × 32)입니다. 상대는 절반을 반대로 받습니다.')+l5Card('기록',nav+cur,'','l6-boxc')]; }
/* past games: stored decks + seed + engine commit -> computed again; otherwise the stored summary */
function l6GameOpen(id){ id=+id; L6.gvSel=id; const V=L6.gv; if(V[id]&&V[id].st!=='err'){ l5Done(); return; } V[id]={st:'loading'}; l5Done();
  ulV1Call(()=>ulNet().l5Game(id)).then(r=>{ if(!l5Ok(r)){ V[id]={st:'err',msg:l5Err(r,'경기를 받지 못했습니다.')}; return; } V[id]=l6GameCalc(r.data); },()=>{ V[id]={st:'err',msg:'경기를 받지 못했습니다.'}; }).finally(l5Done); }
function l6GameCalc(d){ const eng=typeof teleVer==='function'?String(teleVer()).slice(0,40):'', C=l6C(), o={st:'ok',d,full:false,why:''};
  if(!(d.a&&d.a.e&&d.b&&d.b.e))o.why='그때 덱 기록이 남아 있지 않아 요약만 보여 줍니다.';
  else if(!C.l5ReplayOk({a:d.a.e,b:d.b.e,seed:d.seed,eng:d.eng},eng))o.why='게임 엔진이 그 경기 뒤에 바뀌어 같은 경기를 다시 계산할 수 없습니다. 저장된 요약만 보여 줍니다.';
  else { const x=l6Run(d.a.e,d.b.e,d.seed); if(l6ReplaySame(d,x)){ o.full=true; o.g=x.game; } else o.why='다시 계산한 점수가 기록과 달라 저장된 요약만 보여 줍니다.'; }
  return o; }
function l6GameView(){ const V=L6.gv[L6.gvSel], back=`<div class="btns"><button type="button" class="btn" data-a="l6GClose">← 경기 목록</button></div>`;
  if(!V||V.st==='loading')return [l5Card('지난 경기',back+'<p>경기를 받아 계산하는 중입니다.</p>')]; if(V.st==='err')return [l5Card('지난 경기',back+`<div class="note bad">${esc(V.msg)}</div>`)];
  const d=V.d, my=d.role==='a'?'A':'B', nm={A:d.a.name||'도전 덱',B:d.b.name||'방어 덱'}, s=d.sum||{};
  const head=`<div class="l5-score"><span>${esc(nm.A)}</span><b class="num">${d.sa} : ${d.sb}</b><span>${esc(nm.B)}</span><em class="${d.r==='W'?'good':d.r==='L'?'bad':''}">${d.r==='W'?'승리':d.r==='L'?'패배':'무승부'} · ${d.role==='a'?'공격':'방어'}${d.inn>9?` · ${d.inn}회`:''}</em></div><p class="l5-cap">${l5Ago(d.at)} · 내 점수 ${l5Sgn(d.d)}${V.full?' · 저장된 덱·seed·엔진으로 다시 계산한 경기입니다':''}</p>`;
  if(!V.full){ const ln=s.la&&s.lb?`<div class="tw"><table class="ls"><thead><tr><th></th>${s.la.map((_,j)=>`<th>${j+1}</th>`).join('')}<th class="key">R</th></tr></thead><tbody><tr><td>${esc(nm.A)}</td>${s.la.map(x=>`<td>${x==null?'X':x}</td>`).join('')}<td class="key">${d.sa}</td></tr><tr><td>${esc(nm.B)}</td>${s.lb.map(x=>`<td>${x==null?'X':x}</td>`).join('')}<td class="key">${d.sb}</td></tr></tbody></table></div>`:'';
    return [l5Card('지난 경기',back+head+`<div class="note">${esc(V.why)}</div>`+ln+`<div class="l6-dec"><span>승리 <b>${esc(s.w||'-')}</b></span><span>패전 <b>${esc(s.l||'-')}</b></span><span>세이브 <b>${esc(s.sv||'-')}</b></span>${s.mvp?`<span>수훈 <b>${esc(s.mvp)}</b></span>`:''}</div>`)]; }
  const g=V.g, B=l6Box(g,nm), m={st:'post',g,lines:[]};
  const nav=`<nav class="seg itabs no-hoist" aria-label="경기 기록">${[['box','박스스코어'],['hl','득점 장면'],['pit','투수 기록'],['dk','양 팀 배치도']].map(([k,l])=>`<button type="button" data-a="l6MTab" data-v="${k}" class="${(L6.mTab==='pre'?'box':L6.mTab)===k?'on':''}">${l}</button>`).join('')}</nav>`;
  const cur=L6.mTab==='hl'?B.hl:L6.mTab==='pit'?B.pit:L6.mTab==='dk'?`<div class="l6-two">${[['A',d.a.e,'ga'],['B',d.b.e,'gb']].map(([k,e,kk])=>`<div class="l6-side"><p class="dk-t">${esc(nm[k])}${k===my?' (나)':''}</p>${ladDepthChart(e,{key:kk,compact:true,label:nm[k]+' 수비 배치도'})}</div>`).join('')}</div>`:B.bat;
  return [l5Card('지난 경기',back+head+l6Score(m)+B.dec)+l5Card('기록',nav+cur,'','l6-boxc')]; }
function l6GamesList(M){ const G0=(M&&M.games)||[]; if(!G0.length)return '<p class="l5-cap">아직 치른 경기가 없습니다.</p>';
  return `<div class="l5-list">${G0.map(g=>`<button type="button" class="l5-g" data-a="l6Game" data-v="${g.id|0}" ${g.id?'':'disabled'}><b class="l5-r l5-r${g.r}">${g.r==='W'?'승':g.r==='L'?'패':'무'}</b><span>${g.role==='a'?'공격':'방어'} · ${esc(g.opp.name||'내린 덱')} <small>${esc(g.opp.nickname||'')}</small></span><span class="num">${g.my}:${g.op}${g.inn>9?` (${g.inn}회)`:''}</span><b class="num ${g.d>0?'good':g.d<0?'bad':''}">${l5Sgn(g.d)}</b><small>${l5Ago(g.at)}</small></button>`).join('')}</div>`; }
function l6Sides(M){ const S=M&&M.sides; if(!S)return ''; const one=(k,lab)=>{ const x=S[k]||{}; return `<div><span>${lab}</span><b>${l5WL(x.w,x.l,x.t)}</b><small class="num ${x.d>0?'good':x.d<0?'bad':''}">${l5Sgn(x.d|0)}점</small></div>`; };
  return `<div class="l5-stats l6-sides">${one('att','이번 주 공격')}${one('def','이번 주 방어')}</div>`; }
function l6ChPage(){ l5LoadMe(); const M=L5.me, m=L6.m;
  if(L6.gvSel!=null)return l6GameView();
  if(m&&m.st==='pre')return l6Pre(m); if(m&&m.st==='live')return l6Live(m); if(m&&m.st==='post')return l6Post(m);
  const status=m&&m.st==='find'?'<p role="status">내 점수와 가까운 덱을 찾는 중입니다.</p>':m&&m.st==='sim'?`<p role="status">${esc(m.T.opp.name||'')}와(과) 경기를 계산하는 중입니다.</p>`:m&&m.st==='err'?`<div class="note bad">${esc(m.msg)}</div>`:'';
  const can=M&&M.deck, C=l6C();
  const head=!ulNet().signedIn()?'<p>덱을 등록하면 대전을 할 수 있습니다.</p>':!M?'<p>내 덱 정보를 받는 중입니다.</p>':!can?'<div class="note">대전하려면 먼저 내 덱을 등록해 주세요.</div>':
    `<div class="l5-stats"><div><span>내 점수</span><b class="num">${M.score==null?C.L5_START:M.score|0}</b></div><div><span>이번 주 순위</span><b class="num">${M.rank?M.rank+'위':'-'}</b></div><div><span>연승</span><b class="num">${M.streak|0}</b></div></div>${l6Sides(M)}`;
  const steps=C.L5_MATCH_STEPS.map(s=>'±'+s).join(' → ');
  return [l5Note()+l5Card('대전',head+status+`<div class="btns l6-go"><button type="button" class="btn primary l6-big" data-a="l6Find" ${L5.busy||!can?'disabled':''}>대전 시작</button></div><p class="l5-cap">서버가 내 점수 ${esc(steps)} 순으로 범위를 넓혀 덱 ${C.L5_MATCH_MIN}개 이상이 모이면 그 가운데 하나를 고릅니다. 최근 ${C.L5_RECENT_N}경기 상대·같은 저장의 덱·숨김·신고된 덱은 빠집니다.</p>`,'상대를 직접 고르지 않습니다. 횟수 제한은 없고, 경기 결과는 10초 간격으로 받습니다. 같은 상대와 24시간 안 세 번째 경기부터는 점수가 1/5만 움직입니다.'),
    l5Card('최근 경기 <small>누르면 다시 봅니다</small>',l6GamesList(M),'공격은 내가 시작한 경기, 방어는 다른 단장이 매칭으로 내 덱과 붙은 경기입니다. 방어 경기는 점수가 절반만 움직입니다.')]; }
/* ---- 주간 순위 (standings table) ---- */
function l6Dots(L){ return (L||[]).map(r=>`<i class="l5-dot l5-r${r}" title="${r==='W'?'승':r==='L'?'패':'무'}"></i>`).join('')||'-'; }
const l6Pct=(w,l)=>w+l?(w/(w+l)).toFixed(3).replace(/^0/,''):'-';
function l6RankRows(rows,o){ o=o||{}; const M=L5.me;
  return `<div class="ui-scroll" role="region" aria-label="${esc(o.label||'순위표')}" tabindex="0"><table class="tbl l6-tbl l6-st"><thead><tr><th>순위</th><th class="tl">덱</th><th class="tl">단장</th><th>승</th><th>패</th><th>무</th><th>승률</th><th>점수</th><th>연승</th><th>최근 10경기</th></tr></thead><tbody>${rows.map(r=>`<tr class="${M&&M.pub&&M.pub===r.pub?'me':''}"><td class="num">${r.rank!=null?r.rank:'-'}</td><td class="tl"><button type="button" class="lnk" data-a="${o.snap?'l5Snap':'l5View'}" data-v="${o.snap?`${r.week}:${r.rank}`:esc(r.pub||'')}">${l5Club(r.club,20)} ${esc(r.name||'')}</button></td><td class="tl">${esc(r.nickname||'')}</td><td class="num">${r.w|0}</td><td class="num">${r.l|0}</td><td class="num">${r.t|0}</td><td class="num">${l6Pct(r.w|0,r.l|0)}</td><td class="num"><b>${r.score|0}</b></td><td class="num">${r.streak!=null?r.streak|0:'-'}</td><td class="l6-dts">${r.last10?l6Dots(r.last10):'-'}</td></tr>`).join('')||`<tr><td colspan="10">${o.snap?'아직 경기한 덱이 없습니다.':'아직 등록된 덱이 없습니다.'}</td></tr>`}</tbody></table></div>`; }
/* 12-19 (owner "쭉 떠야지 1위부터", "본인 순위 쪽"): every registered deck by score, 50 a page; my rank row stays above the table and jumps to my page */
const l6RkPage=r=>Math.max(1,Math.ceil((r|0)/((L5.board&&L5.board.per)||50)));
function l6MyRank(M){ if(!M||!M.deck)return ''; const R=M.week_rec||{}, pg=M.rank?l6RkPage(M.rank):0;
  return `<div class="l6-myrank" role="group" aria-label="내 순위">${[M].map(x=>`<button type="button" class="l6-myr" data-a="l6RPage" data-v="me" ${pg?'':'disabled'}><span>내 순위</span><b class="num">${x.rank?x.rank+'위':'-'}</b><span>${esc(x.deck.name||'')}</span><span>점수 <b class="num">${x.score|0}</b></span><span>이번 주 ${l5WL(R.w|0,R.l|0,R.t|0)}</span><span>연승 <b class="num">${x.streak|0}</b></span>${pg?`<em>${pg}쪽으로</em>`:''}</button>`).join('')}</div>`; }
function l6Pager(B){ const p=B.page||1, n=B.pages||1; if(n<=1)return '';
  const b=(v,l,dis,lab)=>`<button type="button" class="btn dense" data-a="l6RPage" data-v="${v}" ${dis?'disabled':''} aria-label="${lab}">${l}</button>`;
  return `<nav class="l6-pager" aria-label="순위표 쪽">${b(1,'≪',p<=1,'첫 쪽')}${b(p-1,'‹ 이전',p<=1,'이전 쪽')}<span class="num">${p} / ${n}쪽</span>${b(p+1,'다음 ›',p>=n,'다음 쪽')}${b(n,'≫',p>=n,'마지막 쪽')}</nav>`; }
function l6RankPage(){ l5LoadBoard(); l5LoadMe(); const B=L5.board, M=L5.me;
  if(!B)return [l5Card('주간 순위',L5.boardSt==='err'?`<div class="note bad">${esc(L5.boardMsg||'순위를 받지 못했습니다.')}</div><div class="btns"><button type="button" class="btn" data-a="l5Reload">다시 받기</button></div>`:'<p>순위를 받는 중입니다.</p>')];
  const total=B.total!=null?B.total:(B.top||[]).length, wait=L5.boardSt==='loading'?' <small role="status">받는 중</small>':'';
  const head=`<p class="l5-week">${esc(B.label)} · 마감까지 <b>${l5Left(B.ends)}</b> · 등록 덱 <b class="num">${total|0}</b> · 이번 주 경기한 덱 <b class="num">${B.n|0}</b>${wait}</p>`;
  if(L6.rkFocus&&L5.boardSt==='ok'&&M&&M.rank&&(B.page||1)===l6RkPage(M.rank)){ L6.rkFocus=false; setTimeout(()=>{ const r=document.querySelector('.l6-st tr.me'); if(r&&r.scrollIntoView)r.scrollIntoView({block:'center'}); },0); }
  const ch=B.champ?l6RankRows([Object.assign({},B.champ,{rank:1})],{snap:true,label:'지난주 우승'}):'<p class="l5-cap">아직 끝난 주가 없습니다.</p>';
  return [l5Card('이번 주 순위',head+l6MyRank(M)+l6Pager(B)+l6RankRows(B.top||[],{label:`이번 주 순위 ${B.page||1}쪽`})+l6Pager(B),'등록한 덱 전체를 점수순으로 1위부터 보여 줍니다(동점이면 먼저 등록한 덱이 앞). 이번 주에 경기하지 않은 덱은 0승 0패로 나옵니다. 주간 우승은 이번 주에 공격이나 방어로 1경기 이상 치른 덱 가운데 1위가 받습니다. 주는 월요일 0시부터 일요일 23시 59분(한국 시간)까지이고, 주가 끝나면 모든 점수가 1000점 쪽으로 절반 돌아갑니다.','l6-rankc')+l5Card('지난주 우승',ch,'우승 당시 덱을 볼 수 있습니다.')]; }
/* ---- 내 덱 / 선수단 ---- */
function l6Away(M){ if(!M||!M.away||L6.awayShown)return ''; const a=M.away; return `<div class="note ${a.d>=0?'good':'bad'} l6-away" role="status">내가 없는 사이 방어 ${l5WL(a.w,a.l,a.t)}, ${l5Sgn(a.d)}점 <button type="button" class="btn dense" data-a="l6AwayOk">확인</button></div>`; }
function l6SquadPage(){ l5LoadMe(); const M=L5.me; if(!M||!M.deck||!M.e)return [l5Card('선수단',M&&!M.deck?'<p>먼저 내 덱을 등록해 주세요.</p>':'<p>내 덱을 받는 중입니다.</p>')];
  return [`<div class="l6-sq">${ladRosterTable(M.e,{key:'my',own:true})}</div>`]; }
const l6Sheet=()=>typeof renderSheet==='function'?renderSheet():render();
Object.assign(A,{
  l6Pos(v){ const s=String(v||''); if(!s){ UI.ladPos=null; return l6Sheet(); } const i=s.lastIndexOf(':'); UI.ladPos={k:s.slice(0,i),pos:s.slice(i+1)}; UI.ladP=null; l6Sheet(); }, /* 12-19: the career depth chart's list sheet */
  l6Sort(v){ const [k,c]=String(v||'').split('|'); const s=L6.sort[k]; L6.sort[k]={k:c,d:s&&s.k===c?-s.d:(c==='name'||c==='role'||c==='now'?1:-1)}; render(); },
  l6RTab(v){ L6.rtab=v==='pit'?'pit':'bat'; render(); },
  l6PSheet(v){ const s=String(v||''); if(!s){ UI.ladP=null; return l6Sheet(); } const i=s.lastIndexOf(':'); UI.ladP={k:s.slice(0,i),id:+s.slice(i+1)}; l6Sheet(); }, /* 12-19: the career player sheet on the deck snapshot (10_lad_player.js) */
  l6PTab(v){ L6.pdTab=String(v||'ln'); L6.pdSel=null; render(); },
  l6Hand(v){ L6.pdHand=v==='L'?'L':'R'; L6.pdSel=null; render(); },
  l6Tap(v){ const D=L6.pd; if(!D)return; const t=String(v||''), s=L6.pdSel; if(!s||s===t){ L6.pdSel=s===t?null:t; return render(); }
    const L=l6Ln(), P=l6Map(D.e), at=pos=>L.findIndex(x=>x[1]===pos), [ka,va]=s.split(':'), [kb,vb]=t.split(':');
    if(ka==='f'&&kb==='f'){ const i=at(va), j=at(vb); if(i>=0&&j>=0){ const a=L[i][0]; L[i][0]=L[j][0]; L[j][0]=a; } }
    else if((ka==='f'&&kb==='b')||(ka==='b'&&kb==='f')){ const pos=ka==='f'?va:vb, id=+(ka==='b'?va:vb), i=at(pos), p=P.get(id); if(i>=0&&p){ if(pos==='C'&&p.pos!=='C'){ L6.pdMsg='포수 자리에는 포수만 설 수 있습니다.'; L6.pdBad=true; } else { L[i][0]=id; L6.pdMsg=''; } } }
    L6.pdSel=null; render(); },
  l6Ord(v){ const [i,d]=String(v).split(':').map(Number), L=l6Ln(), j=i+d; if(j<0||j>8)return; const x=L[i]; L[i]=L[j]; L[j]=x; render(); },
  l6Rot(v){ const D=L6.pd; if(!D)return; const [id0,op]=String(v).split(':'), id=+id0, R=D.plan.rot=(D.plan.rot||[]).slice(), i=R.indexOf(id);
    if(op==='x'&&i>=0&&R.length>1)R.splice(i,1); else if(op==='+'&&i<0&&R.length<5){ R.push(id); const pe=D.plan.pen||{}; if(pe.cl===id)delete pe.cl; if(pe.lr===id)delete pe.lr; for(const k of ['su','mu'])if(Array.isArray(pe[k]))pe[k]=pe[k].filter(x=>x!==id); }
    else if((op==='-1'||op==='1')&&i>=0){ const j=i+(+op); if(j>=0&&j<R.length){ R[i]=R[j]; R[j]=id; } } render(); },
  l6Tac(v){ const D=L6.pd; if(!D)return; const [k,x]=String(v).split(':'); D.plan.tac=Object.assign({},D.plan.tac,{[k]:+x}); render(); },
  l6Form(v){ const D=L6.pd; if(!D||typeof gpFieldPreset!=='function')return; const F=D.plan.field&&Array.isArray(D.plan.field.rules)?D.plan.field:{rules:[gpFieldPreset('auto')]}; const last=F.rules[F.rules.length-1], p=gpFieldPreset(String(v));
    F.rules[F.rules.length-1]=Object.assign({},last,{id:p.id,ia:p.ia,od:p.od,oa:p.oa}); D.plan.field=JSON.parse(JSON.stringify(F)); render(); },
  l6FRule(v){ const D=L6.pd; if(!D||!D.plan.field)return; D.plan.field.rules.splice(+v,1); render(); },
  l6Situ(v){ const D=L6.pd; if(!D||!Array.isArray(D.plan.situ))return; D.plan.situ.splice(+v,1); if(!D.plan.situ.length)delete D.plan.situ; render(); },
  l6PSave(){ return l6PSave(); },
  l6PUndo(){ if(L6.pd){ L6.pd.plan=JSON.parse(L6.pd.base); L6.pdMsg=''; } render(); },
  l6PCareer(){ const D=L6.pd; if(!D||G.unemp)return; let p=null; try{ p=l6C().l5PlanClean(l5Plan(G.user),D.e); }catch(e){ p=null; } if(!p){ L6.pdMsg='커리어 경기 운영을 읽지 못했습니다.'; L6.pdBad=true; return render(); }
    const keep=D.plan; D.plan=Object.assign({},p); if(!D.plan.lnR)D.plan.lnR=keep.lnR; if(!D.plan.rot)D.plan.rot=keep.rot; if(!D.plan.pen)D.plan.pen=keep.pen;
    L6.pdMsg='지금 커리어 경기 운영을 가져왔습니다. 덱에 없는 선수 지시는 빠집니다. 저장해야 래더에 반영됩니다.'; L6.pdBad=false; render(); },
  l6Find(){ L6.gvSel=null; return l6Find(); },
  l6Live(){ const m=L6.m; if(!m||!m.g)return; m.st='live'; m.step=0; clearTimeout(L6.tm); L6.tm=setTimeout(l6Tick,200); render(); },
  l6Skip(){ const m=L6.m; if(!m||!m.g)return; clearTimeout(L6.tm); m.step=m.lines.length; m.st='post'; L6.mTab='box'; render(); },
  l6Fast(){ const m=L6.m; if(m)m.fast=!m.fast; render(); },
  l6Side(v){ L6.mSide=v==='b'?'b':'a'; render(); },
  l6MTab(v){ L6.mTab=String(v||'box'); render(); },
  l6MClose(){ clearTimeout(L6.tm); L6.m=null; render(); },
  l6Game(v){ L6.mTab='box'; return l6GameOpen(v); },
  l6GClose(){ L6.gvSel=null; render(); },
  l6AwayOk(){ L6.awayShown=true; render(); },
  l6RPage(v){ const M=L5.me, B=L5.board||{}; let p=v==='me'?(M&&M.rank?l6RkPage(M.rank):0):parseInt(v,10); if(!p)return; p=Math.min(Math.max(1,p),B.pages||p); L6.rkFocus=v==='me'; if(p===(L5.boardPage||1)&&L5.boardSt==='ok'){ render(); return; } L5.boardPage=p; L5.boardSt=''; render(); },
});
/* plan selects and checkboxes change the draft without leaving the page */
if(typeof document!=='undefined'){
  document.addEventListener('change',ev=>{ const t=ev.target; if(!t||!t.dataset)return; const D=L6.pd; if(!D)return;
    const a=t.dataset.l6sel, ck=t.dataset.l6ck;
    if(a==='pc'){ const n=+t.value; if(n)D.plan.pc=n; else delete D.plan.pc; }
    else if(a==='php'){ const k=t.dataset.v, n=t.value===''?null:+t.value; D.plan.php=Object.assign({},D.plan.php); if(n==null)delete D.plan.php[k]; else D.plan.php[k]=n; if(!Object.keys(D.plan.php).length)delete D.plan.php; }
    else if(a==='role'){ const id=+t.dataset.v, k=t.value, pe=D.plan.pen=Object.assign({su:[],mu:[]},D.plan.pen); pe.su=(pe.su||[]).filter(x=>x!==id); pe.mu=(pe.mu||[]).filter(x=>x!==id); if(pe.cl===id)delete pe.cl; if(pe.lr===id)delete pe.lr;
      if(k==='cl'){ if(pe.cl!=null&&pe.su.length<4)pe.su.unshift(pe.cl); pe.cl=id; } else if(k==='lr')pe.lr=id; else if(k==='su'){ pe.su.push(id); pe.su=pe.su.slice(-4); } else if(k==='mu'){ pe.mu.push(id); pe.mu=pe.mu.slice(-4); } }
    else if(a==='pi'){ const [id,f]=String(t.dataset.v).split(':'), n=+t.value, pi=D.plan.pi=Object.assign({},D.plan.pi), x=Object.assign({},pi[id]);
      if((f==='pc'&&!n)||(f!=='pc'&&n===1))delete x[f]; else x[f]=n; if(Object.keys(x).length)pi[id]=x; else delete pi[id]; if(!Object.keys(pi).length)delete D.plan.pi; }
    else if(ck==='late'){ if(t.checked)D.plan.late=1; else delete D.plan.late; }
    else if(ck&&ck.startsWith('situ:')){ const r=(D.plan.situ||[])[+ck.slice(5)]; if(r){ if(t.checked)delete r.off; else r.off=1; } }
    else return;
    render(); });
}
