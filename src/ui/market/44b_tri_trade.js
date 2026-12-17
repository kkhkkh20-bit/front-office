/* Three-way trade screen (삼각 트레이드, engine 16c_tri_trade). UI.tri = {a, b, legs:[{pid,to}], cash:{tid:n}, side:'u'|'a'|'b', seg:'bat'|'pit', msg, ok}.
 Pick the second AI club, add players from any of the three clubs and choose each one's destination; both AI verdicts show live (triTradeEval). */
function triClubs(){ const T=UI.tri; return [G.user,T.a,T.b]; }
function triDestBtns(p,cur){ const T=UI.tri; return triClubs().filter(t=>t!=null&&t!==p.team).map(t=>`<button class="btn small${cur===t?' primary':''}" data-a="triLeg" data-v="${p.id}:${t}" aria-pressed="${cur===t}">→ ${esc(t===G.user?'우리':tnick(team(t)))}</button>`).join(''); }
/* per-player tiers per AI club (triHintsFor, labels only, cafe 11-27): "트윈스 협상 가능 · 랜더스 관심" */
function triHintHtml(L){ if(!L||!L.length||!trHintOn())return ''; const c={keep:'bad',open:'',sell:'good',hot:'good',some:'acc',none:''};
  return `<span class="trh tri-h">${L.map(x=>`<span class="pill ${c[x.t]||''} trh-t">${esc(tnick(team(x.tid)))} ${TRH_L[x.t]}</span>`).join('')}</span>`; }
function triView(){ const T=UI.tri, U=G.user, ai=G.teams.filter(t=>t.id!==U);
  if(T.a==null||T.a===U||!team(T.a))T.a=ai[0].id; if(T.b===T.a||T.b===U||(T.b!=null&&!team(T.b)))T.b=null;
  const live=l=>{ const p=G.players[l.pid]; return p&&triClubs().includes(p.team)&&triClubs().includes(l.to)&&l.to!==p.team; }; T.legs=(T.legs||[]).filter(live);
  const head=`<div class="trade-partner"><button class="btn small" data-a="triClose">‹ 일반 트레이드</button><b>삼각 트레이드</b></div>`;
  const clubRow=(k,cur,L)=>`<div class="chips tri-clubs" role="group">${L.map(t=>`<button data-a="${k}" data-v="${t.id}" class="${cur===t.id?'on':''}" aria-pressed="${cur===t.id}">${badge(t.id,14)} ${esc(tnick(t))}</button>`).join('')}</div>`;
  const pickCard=`<section class="card" data-wsl="상대 구단"><div class="eyebrow">상대 구단 두 곳</div><p class="small muted">세 구단이 한 번에 주고받습니다. 선수는 원소속 구단에서 최종 구단으로 한 번만 옮기며, 일반·삼각 트레이드로 영입한 선수는 같은 시즌에 다시 트레이드할 수 없습니다. 두 상대 단장이 모두 받아들여야 성사됩니다.</p>
    <div class="small muted">첫째 구단</div>${clubRow('triA',T.a,ai)}<div class="small muted">둘째 구단</div>${clubRow('triB',T.b,ai.filter(t=>t.id!==T.a))}</section>`;
  if(T.b==null)return head+pickCard;
  const lbl=t=>t===U?'우리 구단':tshort(t);
  const side=T.side||'u', seg=T.seg||'bat', src=side==='a'?T.a:side==='b'?T.b:U;
  const pool=domestic(src).filter(p=>!p.foreign&&!p.ys&&!(p.joinY>G.year)&&(seg==='bat'?!p.isP:p.isP)).map(p=>({p,rp:scoutReport(p)})).sort((x,y)=>(y.rp.cur??-1)-(x.rp.cur??-1));
  const PG=pager('tri'+src+seg,pool,innerWidth<700?tradeListSize():wide()?16:8);
  let H={}; try{ H=triHintsFor(T.a,T.b,[...new Set([...T.legs.map(l=>l.pid),...PG.items.map(x=>x.p.id)])]); }catch(e){ H={}; } /* display only: hash reads under withRng, main RNG untouched */
  const legRow=l=>{ const p=G.players[l.pid]; return `<div class="tmini tri-leg">${avImg(p)}<div class="tm-id"><b>${esc(p.name)}</b><span>${esc(lbl(p.team))} · ${posLabel(p)} · ${p.age}세 · ${money(p.sal)}</span>${triHintHtml(H[p.id])}<span class="tri-dest">${triDestBtns(p,l.to)}</span></div><span class="tm-r">${rchipG(scoutReport(p).cur,scoutReport(p).exact)}</span><button class="x" data-a="triDel" data-v="${p.id}" aria-label="${esc(p.name)} 빼기">×</button></div>`; };
  const groups=triClubs().map(t=>{ const L=T.legs.filter(l=>l.to===t); return `<div><div class="eyebrow">${badge(t,14)} ${esc(lbl(t))} 받음 · ${L.length}명</div>${L.map(legRow).join('')||'<span class="small muted">없음</span>'}</div>`; }).join('');
  const cash=[T.a,T.b].map(t=>`<div class="tcash"><span class="small">${esc(tshort(t))}에 현금</span><div class="chips">${[0,100,300,500,1000].map(v=>`<button data-a="triCash" data-v="${t}:${v}" class="${((T.cash||{})[t]||0)===v?'on':''}">${v?money(v):'없음'}</button>`).join('')}</div></div>`).join('');
  let r=null; if(T.legs.length){ try{ r=triTradeEval({a:T.a,b:T.b,legs:T.legs,cash:T.cash}); }catch(e){ r={ok:false,msg:'판정 중 오류가 났습니다. 조건을 바꿔 보세요.',clubs:{}}; } }
  const verdict=r?`<div class="tri-verdict">${[T.a,T.b].map(t=>{ const c=r.clubs&&r.clubs[t]; const md=c?triMood(t,c):null; return `<div class="note ${md?{ok:'good',near:'warn',far:'bad',cond:'bad'}[md.k]:''} tri-mood tri-mood-${md?md.k:'none'}"><b>${badge(t,14)} ${esc(tshort(t))} · ${md?md.l:'판정 전'}</b>${c?` <span class="small">${esc(c.msg)}</span>`:''}</div>`; }).join('')}${!r.ok?`<div class="note warn">${esc(r.msg)}</div>`:''}</div>`:'<p class="small muted">아래 목록에서 선수를 고르고 받을 구단을 정하세요.</p>';
  const board=`<section class="card tboard tri-board" data-wsl="삼각 트레이드 안"><div class="tcols tri-cols">${groups}</div>${[T.a,T.b].map(t=>galDeskInquiryBox(t,T.legs.filter(l=>l.to===U&&G.players[l.pid]?.team===t).map(l=>l.pid))).join('')}${cash}${verdict}${T.msg?`<div class="note ${T.ok?'good':''}">${esc(T.msg)}</div>`:''}<div class="row tprop-bar"><button class="btn primary" data-a="triGo" ${r&&r.ok?'':'disabled'}>삼각 트레이드 확정</button><button class="btn" data-a="triReset">비우기</button></div></section>`;
  const prow=({p,rp})=>{ const l=T.legs.find(x=>x.pid===p.id); return `<div class="trw tri-row${l?' on':''}"><button class="mr-p" data-a="player" data-v="${p.id}">${avImg(p)}<span><b>${esc(p.name)} <small>${posLabel(p)} · ${p.age}세</small></b><i>${money(p.sal)}${tradeTags(p,src)?' · '+tradeTags(p,src):''}</i>${H[p.id]?`<i class="trh-i">${triHintHtml(H[p.id])}</i>`:''}</span></button><span class="trw-r">${rchipG(rp.cur,rp.exact)}</span><span class="tri-dest">${triDestBtns(p,l?l.to:null)}</span></div>`; };
  const poolCard=`<section class="card" data-wsl="선수 고르기"><div class="tpool-head"><div class="seg tpool-pick" role="group" aria-label="삼각 트레이드 선수 고르기">${[['u','우리'],['a',tnick(team(T.a))],['b',tnick(team(T.b))]].map(([k,l])=>`<button data-a="triSide" data-v="${k}" class="${side===k?'on':''}" aria-pressed="${side===k}">${esc(l)}</button>`).join('')}${[['bat','야수'],['pit','투수']].map(([k,l])=>`<button data-a="triSeg" data-v="${k}" class="${seg===k?'on':''}" aria-pressed="${seg===k}">${l}</button>`).join('')}</div></div>
    <p class="small muted">"→ 구단"을 누르면 그 구단으로 보내는 안에 올라갑니다. 다시 누르면 뺍니다. 외국인·육성·입단 전 선수는 제외됩니다.${trHintOn()?' 선수 옆 표시는 두 상대 구단이 그 선수를 얼마나 원하는지, 원소속 구단이 내줄 마음이 있는지입니다.':''}</p><div class="trws" data-pg="tri${src}${seg}">${PG.items.map(prow).join('')||'<p class="small muted">대상 선수가 없습니다.</p>'}</div>${PG.bar}</section>`;
  return head+pickCard+`<div class="tlay">${board}${poolCard}</div>`; }
/* QC 12-17: a club change drops only the players and cash that involve a club no longer in the deal */
function triKeep(T){ const C=[G.user,T.a,T.b].filter(t=>t!=null); T.legs=(T.legs||[]).filter(l=>{ const p=G.players[l.pid]; return p&&C.includes(p.team)&&C.includes(l.to); });
  const c={}; for(const t of [T.a,T.b])if(t!=null&&(T.cash||{})[t])c[t]=T.cash[t]; T.cash=c; T.msg=''; T.ok=false; }
Object.assign(A,{
  triOpen(){ const tid=UI.trade&&UI.trade.tid; UI.tri={a:tid!=null&&tid!==G.user?tid:null,b:null,legs:[],cash:{},side:'u',seg:'bat',msg:''}; render(); },
  triClose(){ UI.tri=null; render(); },
  triA(v){ const T=UI.tri; if(T.a===+v)return; T.a=+v; if(T.b===T.a)T.b=null; triKeep(T); render(); },
  triB(v){ const T=UI.tri; if(T.b===+v)return; T.b=+v; triKeep(T); render(); },
  triSide(v){ UI.tri.side=v; render(); },
  triSeg(v){ UI.tri.seg=v; render(); },
  triLeg(v){ const T=UI.tri, [pid,to]=String(v).split(':').map(Number), l=T.legs.find(x=>x.pid===pid); if(l&&l.to===to)T.legs=T.legs.filter(x=>x!==l); else if(l)l.to=to; else T.legs.push({pid,to}); T.msg=''; T.ok=false; render(); },
  triDel(v){ const T=UI.tri; T.legs=T.legs.filter(x=>x.pid!==+v); T.msg=''; render(); },
  triCash(v){ const T=UI.tri, [t,c]=String(v).split(':').map(Number); T.cash=Object.assign({},T.cash,{[t]:c}); T.msg=''; render(); },
  triReset(){ const T=UI.tri; T.legs=[]; T.cash={}; T.msg=''; render(); },
  triGo(){ const T=UI.tri; const r=triTradeExec({a:T.a,b:T.b,legs:T.legs,cash:T.cash}); T.msg=r.msg; T.ok=r.ok;
    if(r.ok){ T.legs=[]; T.cash={}; UI.stamp={title:'삼각 트레이드 성사',fans:(()=>{ try{ return tradeFanLines(); }catch(e){ return []; } })(),msg:r.msg,grade:r.grade}; sfx('cheer_hit',.5); sfx('confirm',.7); G.tsug=null; } else sfx('mitt',.4); save(); render(); }
});
/* confirmation document (결재), same as a two-club proposal (41_guard_boot tradeDoc) */
GUARD.triGo=function(){ const T=UI.tri; if(!T||T.b==null||!(T.legs||[]).length)return null; const U=G.user, P=id=>G.players[id], L=T.legs.filter(l=>P(l.pid)); const give=L.filter(l=>P(l.pid).team===U).map(l=>l.pid), get=L.filter(l=>l.to===U).map(l=>l.pid), cash=((T.cash||{})[T.a]||0)+((T.cash||{})[T.b]||0);
  const d=tradeDoc(T.a,give,get,cash,null); if(!d)return null; d.subj=`${tshort(T.a)}·${tshort(T.b)}와(과) 삼각 트레이드`; const cs=[T.a,T.b].filter(t=>((T.cash||{})[t]||0)>0).map(t=>`${tshort(t)} ${money(T.cash[t])}`).join(' · '); /* QC 12-17: cash per club, not just the total */
  d.lines=[`선수 이동: ${L.map(l=>`${P(l.pid).name} ${tshort(P(l.pid).team)}→${tshort(l.to)}`).join(', ')}`,cs?`구단별 현금: ${cs}`:'',...d.lines]; d.warn=(d.warn||'').replace('상대가 받아들이면','두 구단이 모두 받아들이면'); return d; };
