/* ===== 래더 3D 중계 지휘(구단주 12-02 "레더 직접 운용기능 빼고. 3d그래픽안에서 할수있는것으로 해") =====
   Our ladder series games play in the normal broadcast (21_cast) instead of the old full-screen manager window. The game record and both decks' players are lent
   to the career world only while the broadcast is open, as NON-enumerable keys (G.games.ul, G.teams.ul0/ul1, G.players[offset id], G.mgr.ul0/ul1): saves, loops
   and JSON never see them, and ulcBack removes them on close. At our asks (pbp row = info.k) the broadcast pauses and a small strip over the 3D field offers the
   manager orders; an order goes through ulMgAct, the series is re-run from its seed (ulMgCast, 04_uladder_mgr) and the broadcast continues from that row with the
   new record (rows before it are identical). No order = AI, the same game as auto. */
const ULC={lent:null,tm:0,n:0};
const ULC_STOPS=[['pa','매 타석'],['key','중요할 때'],['off','안 멈춤']];
function ulcL(){ const U=uld(); return U&&U.league||null; }
function ulcStop(){ const U=uld(), v=U&&U.cs; return v==='pa'||v==='off'?v:'key'; }
/* ---- lend / return the ladder game to the career world ---- */
function ulcBack(){ const X=ULC.lent; ULC.lent=null; if(!X)return; const W=X.G, own=(o,k)=>{ const d=o&&Object.getOwnPropertyDescriptor(o,k); return d&&!d.enumerable; };
  if(!W)return; for(const id of X.p)if(own(W.players,id))delete W.players[id]; for(const k of X.t){ if(own(W.teams,k))delete W.teams[k]; if(W.mgr&&own(W.mgr,k))delete W.mgr[k]; } if(own(W.games,'ul'))delete W.games.ul; }
/* a deck player id (offset k*1e6) that a career player already uses: move ours to a free id everywhere in the lent copy (ids are large, no other value matches) */
function ulcRemap(cap){ const own=id=>Object.prototype.propertyIsEnumerable.call(G.players,id), M=new Map(); let n=4e9;
  for(const p of cap.P)if(own(p.id)){ while(own(n)||G.players[n])n++; M.set(p.id,n++); } if(!M.size)return cap;
  const walk=o=>{ if(Array.isArray(o)){ for(let i=0;i<o.length;i++){ const v=o[i]; if(typeof v==='number'&&M.has(v))o[i]=M.get(v); else if(v&&typeof v==='object')walk(v); } return; }
    for(const k of Object.keys(o)){ let v=o[k]; if(typeof v==='number'&&M.has(v))v=M.get(v); else if(v&&typeof v==='object')walk(v); const k2=/^[0-9]+$/.test(k)&&M.has(+k)?String(M.get(+k)):k; if(k2!==k)delete o[k]; o[k2]=v; } };
  walk(cap.rec); walk(cap.P); return cap; }
function ulcLend(cap){ ulcBack(); ulcRemap(cap); const rec=cap.rec, def=(o,k,v)=>Object.defineProperty(o,k,{value:v,enumerable:false,configurable:true,writable:true});
  const h0=rec.home, a0=rec.away, map=new Map([[h0,'ul0'],[a0,'ul1']]), tk=t=>map.has(t)?map.get(t):t, X={G,p:[],t:['ul0','ul1']};
  rec.home='ul0'; rec.away='ul1'; rec.gid=9e8+(++ULC.n); /* a fresh id per record: caches keyed by game id never mix two versions */
  for(const k of ['h','a'])if(rec.box&&rec.box[k])rec.box[k].tid=tk(rec.box[k].tid);
  for(const it of rec.incidents||[])for(const q of it.participants||[])q.team=tk(q.team);
  for(const p of cap.P){ const d=Object.getOwnPropertyDescriptor(G.players,p.id); if(d&&d.enumerable)continue; p.team=tk(p.team); if(!Array.isArray(p.hist))p.hist=[]; /* deck players carry no career lines; broadcast cards read them */ def(G.players,p.id,p); X.p.push(p.id); }
  cap.T.forEach((t,j)=>{ if(!t)return; const k=j?'ul1':'ul0'; t.id=k; def(G.teams,k,t); if(G.mgr&&cap.M[j])def(G.mgr,k,cap.M[j]); });
  def(G.games,'ul',rec); ULC.lent=X; }
/* ---- open / gate / decide ---- */
/* the run reached our series with games to watch: open the broadcast (true) or hand the rest to the AI (false) */
function ulcHold(L){ const u=ulMgNeed(L); if(!u)return false; if(ulMgCur(L)>=0&&ulcOpen())return true; ulMgLogs(L,u.key).fin=1; return false; }
function ulcOpen(){ const L=ulcL(); if(!L)return false; const gi=ulMgCur(L); if(gi<0)return false; let r=null; try{ r=ulMgCast(L,gi); }catch(e){ console.error(e); }
  if(!r){ ulSay('경기를 열지 못했습니다.',true); return false; } ulcLend(r.cap);
  const k0=r.at>0&&r.asks.length?r.asks[0][1]:0; /* resumed game (decisions already in): start at the first open ask */
  UI.sheet=null; UI.posSheet=null; UI.game=null; UI.menu=false; UI.castRet=null;
  UI.cast={g:'ul',k:k0,play:true,pre:1,spd:UI.castSpd||castDef().spd,mode:'all',hold:0,ul:{key:r.key,gi,side:r.side,best:r.best,asks:r.asks,done:r.at-1,games:r.games,names:r.names,at:null,s:null,pick:''}};
  render(); return true; }
/* castLoop asks before row k: pause at our open ask on this row (stop setting) */
function ulcGate(c,k){ const u=c&&c.ul; if(!u||u.end)return false;
  if(u.at){ if(u.at[1]===k)u.done=Math.max(u.done,u.at[0]); ulcClear(); } /* resumed with the broadcast's own play button = carry on */
  const m=ulcStop(); let a=null; for(const q of u.asks){ if(q[0]<=u.done||q[1]!==k)continue; if(m==='off'||m==='key'&&!(q[3]||q[4]>=7&&Math.abs(q[5])<=3)){ u.done=q[0]; continue; } a=q; break; }
  if(!a)return false; const L=ulcL(); let s=null; try{ s=L&&ulMgSnapAt(L,u.gi,a[0]); }catch(e){ console.error(e); } if(!s){ u.done=a[0]; return false; }
  u.at=a; u.s=s; u.pick=''; c.play=false; try{ cDraw(k,0); }catch(e){} /* show the coming batter and situation, not the last play */ const pb=document.getElementById('cs-play'); if(pb)pb.textContent='재생'; ulcDraw(); ulcTimer(8000); return true; }
function ulcClear(){ const u=UI.cast&&UI.cast.ul; clearTimeout(ULC.tm); if(u){ u.at=null; u.s=null; u.pick=''; } const el=document.getElementById('ulc'); if(el){ el.hidden=true; el.innerHTML=''; } }
function ulcTimer(ms){ clearTimeout(ULC.tm); const el=document.getElementById('ulc'); if(el)el.classList.toggle('ulc-run',!!ms); if(ms)ULC.tm=setTimeout(()=>{ const c=UI.cast; if(c&&c.ul&&c.ul.at&&!c.ul.pick)ulcGo(); },ms); }
function ulcGo(){ const c=UI.cast; if(!c||!c.ul)return; const u=c.ul; if(u.at)u.done=Math.max(u.done,u.at[0]); ulcClear(); if(c.pre)return; c.play=true; const pb=document.getElementById('cs-play'); if(pb)pb.textContent='일시정지'; CT.tok++; CT.run=false; castLoop(); }
function ulcDo(d){ const c=UI.cast, u=c&&c.ul, a=u&&u.at, L=ulcL(); if(!a||!L)return; let r=null; try{ if(ulMgAct(L,u.key,u.gi,a[0],d))r=ulMgCast(L,u.gi); }catch(e){ console.error(e); }
  if(!r){ toast('지시를 넣지 못했습니다.'); return ulcGo(); } ulSave(); ulcLend(r.cap); u.asks=r.asks; u.games=r.games; ulcGo(); }
/* end of the broadcast: mark the game watched; next game or result */
function ulcEnd(c){ const u=c&&c.ul, L=ulcL(); if(!u||!L)return;
  // Visiting the end card again can replace its DOM. Restore the controls
  // on every visit, while marking the match as watched exactly once.
  if(!u.end){ u.end=1; ulcClear(); try{ ulMgSeen(L,u.key,u.gi,u.games?.length); ulSave(); }catch(e){} }
  const nx=ulMgCur(L), el=document.getElementById('ulc'); if(!el)return; el.hidden=false; el.classList.remove('ulc-run');
  const lab=nx>=0?`${nx+1}차전 ▶`:'결과 반영', act=nx>=0?'ulcNext':'ulcCommit'; el.innerHTML=`<button type="button" class="ulc-b ulc-go" data-a="${act}">${lab}</button>`;
  /* the end card's own buttons are the better place once it is up (no button floating over the result) */
  let n=0; const put=()=>{ if(UI.cast!==c)return; const go=document.querySelector('#cs-endcard:not([hidden]) .cs-prep-go'); if(go){ if(!go.querySelector('[data-a="'+act+'"]'))go.insertAdjacentHTML('afterbegin',`<button type="button" class="btn primary ulc-endb" data-a="${act}">${lab}</button>`); el.hidden=true; return; } if(++n<15)setTimeout(put,250); }; put(); }
/* shift on the field (owner 12-03): an alignment order at one of our defensive asks stays on our side's fs.align (06m mgPA) until another order, so the last
   order at or before row k sets it. Only while we field (same half parity as that ask). Returns the infield turn in engine degrees (46c bpStart), 0 = none */
function ulcShiftAt(g,k){ const c=UI.cast, u=c&&c.ul; if(!u||!g||g!==G.games[c.g]||!(k>=0))return 0; const P=g.pbp||[]; let j=k; while(P[j]&&typeof P[j][1]!=='number'&&P[j][0]===(P[k]||[])[0])j++; /* steal/pitching-change rows: the PA they belong to */ const x=P[j]; if(!x||typeof x[1]!=='number'||x[0]!==(P[k]||[])[0])return 0;
  const L=ulcL(), D=((L&&L.mgl&&L.mgl[u.key]||{})[u.gi]||{}).d||{}; let s=0, half=null;
  for(const q of u.asks||[]){ if(q[2]||q[1]>k)continue; const d=D[q[0]]; if(!d||d.al===undefined)continue; const r=g.pbp[q[1]]; if(!r)continue; half=r[0]; const A=mgAlign(d.al); s=A&&A.shift||0; }
  if(!s||half==null||x[0]%2!==half%2)return 0; const b=G.players[x[1]], p=G.players[x[2]]; return b&&p?(bipSide(b,p)==='R'?-1:1)*s*12:0; }
/* ---- the strip over the 3D field ---- */
const ulcB=(a,v,l,on,t)=>`<button type="button" class="ulc-b${on?' on':''}" data-a="${a}" data-v="${esc(String(v))}"${t?` title="${esc(t)}"`:''}>${l}</button>`;
function ulcNm(s,id){ const p=s.P[id]; return esc(p?p.n:''); }
function ulcMain(s){ const my=s.sides[s.me], b=s.base, out=[];
  if(s.off){ if(my.bench.length)out.push(ulcB('ulcPick','ph','대타',0,'벤치 타자'));
    if(my.bench.length&&b.some(Boolean))out.push(ulcB('ulcPick','pr','대주자'));
    if(s.outs<2&&!(b[0]&&b[1]&&b[2]))out.push(ulcB('ulcDo','bunt','번트'));
    if(b[0]&&!b[1]||b[1]&&!b[2])out.push(ulcB('ulcDo','st','도루')); }
  else { if(my.pen.some(x=>x.ok&&!x.used))out.push(ulcB('ulcPick','pc','투수 교체',0,ulcNm(s,s.pit)));
    out.push(ulcB('ulcDo','ibb','고의4구'));
    const sh=!!(my.al&&my.al.shift); out.push(ulcB('ulcDo','shift',sh?'시프트 해제':'시프트',sh)); }
  out.push(ulcB('ulcGo','','▶',0,'그대로 진행'), ulcB('ulcStopNext','',esc((ULC_STOPS.find(x=>x[0]===ulcStop())||ULC_STOPS[1])[1]),0,'멈추는 때'));
  return out.join(''); }
function ulcSub(s,pick){ const my=s.sides[s.me], P=s.P, back=ulcB('ulcPick','','←',0,'뒤로');
  if(pick==='ph')return back+my.bench.map(id=>{ const p=P[id]; return p?ulcB('ulcPh',id,`${esc(p.n)} <small>${p.r.con}/${p.r.pow}</small>`):''; }).join('');
  if(pick==='pr'){ const on=[0,1,2].filter(i=>s.base[i]); if(on.length>1&&!/^pr[0-2]$/.test(pick))return back+on.map(i=>ulcB('ulcPick','pr'+i,`${i+1}루 ${ulcNm(s,s.base[i])}`)).join(''); return ulcSub(s,'pr'+on[0]); }
  if(/^pr[0-2]$/.test(pick)){ const i=+pick[2]; return back+my.bench.map(id=>{ const p=P[id]; return p?ulcB('ulcPr',i+':'+id,`${esc(p.n)} <small>주력 ${p.r.spd}</small>`):''; }).join(''); }
  if(pick==='pc')return back+my.pen.filter(x=>x.ok&&!x.used).map(x=>{ const p=P[x.id]; return p?ulcB('ulcPc',x.id,`${esc(p.n)} <small>${x.sp?'선발':'구원'} ${p.r.stf}</small>`):''; }).join('');
  return ulcMain(s); }
function ulcDraw(){ const c=UI.cast, u=c&&c.ul, s=u&&u.s, el=document.getElementById('ulc'); if(!el||!s)return; el.hidden=false; el.innerHTML=`<div class="ulc-row" role="group" aria-label="작전">${u.pick?ulcSub(s,u.pick):ulcMain(s)}</div>`; }
/* ---- league page card: watch the next series in the broadcast, how often to stop ---- */
function ulcPlanHtml(L){ try{ const n=ulMgNext(L); if(!n)return ''; const on=ulMgDirect(L,n.key), op=L.teams[n.opp], st=ulcStop(), need=ulMgNeed(L), cur=need&&ulMgCur(L);
  return `<div class="ulc-card"><span class="ulc-t">vs ${esc(op?op.name:'')} · 3D 지휘</span>${ulcB('ulcWatch',on?0:1,on?'켬':'끔',on)}${on?ULC_STOPS.map(([k,l])=>ulcB('ulcStopSet',k,l,st===k)).join(''):''}${on&&need&&cur>=0&&ulMgBusy(L)?ulcB('ulcResume','','이어 보기',1):''}</div>`; }
  catch(e){ console.error(e); return ''; } }
Object.assign(A,{
  ulcWatch(v){ const L=ulcL(); if(!L)return; const m=ulMgWatch(L,+v===1); if(m)return ulSay(m,true); ulSave(); render(); },
  ulcStopSet(v){ const U=uld(); if(!U)return; U.cs=v==='pa'||v==='off'?v:'key'; ulSave(); if(UI.cast&&UI.cast.ul)ulcDraw(); else render(); },
  ulcStopNext(){ const i=ULC_STOPS.findIndex(x=>x[0]===ulcStop()); A.ulcStopSet(ULC_STOPS[(i+1)%ULC_STOPS.length][0]); ulcTimer(0); },
  ulcResume(){ if(!ulcOpen())ulSay('이어 볼 경기가 없습니다.',true); },
  ulcPick(v){ const u=UI.cast&&UI.cast.ul; if(!u||!u.s)return; u.pick=v||''; ulcTimer(0); ulcDraw(); },
  ulcGo(){ ulcGo(); },
  ulcDo(v){ const u=UI.cast&&UI.cast.ul, s=u&&u.s; if(!s)return; const b=s.base;
    if(v==='bunt')return ulcDo({pl:b[2]&&s.outs<2?'sq':b[0]||b[1]?'sac':'bh'});
    if(v==='st')return ulcDo({st:b[0]&&!b[1]?2:3});
    if(v==='ibb')return ulcDo({ibb:1});
    if(v==='shift'){ const my=s.sides[s.me], sh=!!(my.al&&my.al.shift); return ulcDo({al:{s:sh?0:1}}); } },
  ulcPh(v){ ulcDo({ph:+v}); },
  ulcPr(v){ const [i,id]=String(v).split(':').map(Number); ulcDo({pr:[i,id]}); },
  ulcPc(v){ ulcDo({pc:+v}); },
  ulcNext(){ A.castClose(true); if(!ulcOpen())render(); },
  ulcCommit(){ const L=ulcL(); A.castClose(true); if(!L)return; const u=ulMgNeed(L); if(u)ulMgLogs(L,u.key).fin=1; ulSave(); return ulSim(false); }
});
