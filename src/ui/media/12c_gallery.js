/* ===== 야구 갤러리 화면 (owner 12-08): 구단 > 팬·언론 > 야구 갤러리 =====
   Gallery list (번호 · 말머리 · 제목 [댓글] · 글쓴이 · 작성일 · 조회 · 추천) with tabs 전체글/개념글/불판/우리 구단, 말머리 chips and a board switch
   (우리 구단 default, 리그, any club). PC (fmOn): list and post view side by side, each scrolls inside its box (no page scroll).
   Phones: compact cards; an open post shows above the list. Posts come from galPosts (81e_gallery, read-only, cached per day).
   Old fan-board links keep working: UI.fbo opens 'fb:'+id on our board inside a .fth.open box, UI.fbf (≠all) stays as a removable chip. */
const GAL_TABS=[['all','전체글'],['best','개념글'],['bul','불판'],['ours','우리 구단']];
function galBoardNow(){ const b=UI.galB, mine=!G.unemp&&G.user!=null&&!!team(G.user); if(b==='lg')return 'lg'; if(b!=null&&b!==''&&team(+b))return +b; return 'lg'; } /* owner 12-08b: 리그 갤러리가 메인 보드, 구단 갤러리는 필터 */
function galBaseOf(board){ if(board!==G.user&&!(board==='lg'&&G.user!=null&&!G.unemp))return null; try{ return fanThreads(); }catch(e){ return []; } }
function galFind(L,board,id){ let p=L.find(x=>x.id===id); if(p||!id||!String(id).startsWith('fb:'))return p||null; const base=galBaseOf(board)||[], t=base.find(x=>'fb:'+x.id===id); if(!t)return null;
  return galMk({id,d:t.d,head:GAL_CAT[t.cat]||'잡담',tid:t.tid,ref:t.ref,title:(t.cat==='썰'?'[썰] ':'')+t.title,body:t.body||'',cm:t.cm||[],hot:t.hot,views:t.views,rec:Math.floor((t.views||0)/40),poll:t.poll,leak:t.leak,fb:t.id}); }
function galWho(w){ return (w&&w.tid!=null&&G.teams[w.tid]?badge(w.tid,12):'')+(w&&w.gonik?`<b class="gal-gn" title="고닉 · ${esc((GAL_P.find(x=>x[0]===w.gonik)||[])[1]||'')}">${esc(w.nick)}</b>`:`<span class="gal-an">${esc(w&&w.nick||'ㅇㅇ')}${w&&w.ip?`<i>(${esc(w.ip)})</i>`:''}</span>`); }
function galDate(d,hm){ if(d===G.day&&hm!=null)return String(Math.floor(hm/60)).padStart(2,'0')+':'+String(hm%60).padStart(2,'0'); const y=dobj(Math.max(0,d)).y; return (y!==G.year?String(y).slice(2)+'.':'')+dsh(Math.max(0,d)); }
function galTblH(T){ return `<div class="gal-tblw"><table class="gal-tbl">${T.map((r,i)=>`<tr>${r.map(c=>i?`<td>${esc(c)}</td>`:`<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div>`; }
function galCmH(c,link){ const g=c.gonik?`<i class="gal-gnk">${esc((GAL_P.find(x=>x[0]===c.gonik)||[])[1]||'고닉')}</i>`:''; const inn=c.inn?`<i class="gal-inn">${esc(c.inn)}</i>`:'';
  return `<div class="fcm${c.best?' best':''}${c.re?' re':''}"><div class="fcm-h">${c.re?'<i class="fre">└</i>':''}${c.best?'<i class="fbest">베스트</i>':''}${inn}${c.tid!=null&&G.teams[c.tid]?badge(c.tid,12):''}<b>${esc(c.nick)}</b>${g}<span>${c.ago<60?c.ago+'분 전':Math.floor(c.ago/60)+'시간 전'}</span><em>추천 ${c.like}${c.dis?` · 비추 ${c.dis}`:''}</em></div><p>${link(c.t)}</p></div>`; }
function galPostH(p){ if(!p)return `<div class="gal-empty"><p>글을 고르면 여기에 본문과 댓글이 열립니다.</p><p class="small muted">개념글은 추천이 많이 모인 글, 불판은 우리 경기 실시간 글입니다. 고닉(고정닉) 일곱 명은 구단마다 정해져 있고 지난 예상을 기억합니다.</p></div>`;
  const V=galView(p),link=fanThreadLink(p); const pl=p.ref!=null&&G.players[p.ref]?`<button class="tc-i" data-a="player" data-v="${p.ref}">${esc(G.players[p.ref].name)} 카드</button>`:'';
  return `<article class="fth open gal-post"><header class="gal-ph"><h3><span class="gal-hd h-${esc(p.head)}">${esc(p.head)}</span>${link(p.title)}</h3><div class="gal-pm">${p.tid!=null&&G.teams[p.tid]?badge(p.tid,14):''}${galWho(p.w)}<span>${galDate(p.d)}${p.hm!=null?' '+galDate(G.day,p.hm):''}</span><span>조회 ${p.views.toLocaleString()}</span><span>추천 ${p.rec}</span><span>댓글 ${(p.cm||[]).length}</span></div></header>
    ${p.body?`<p class="fbody">${link(p.body)}</p>`:''}${p.tbl?galTblH(p.tbl):''}${pl}${p.poll?fpollBox(p.poll,link):''}
    <div class="gal-rec"><b>${p.rec}</b><span>추천</span>${p.best?'<i>개념글</i>':''}</div>
    ${V.best.length?`<div class="gal-best"><span class="eyebrow">베스트 댓글</span>${V.best.map(c=>`<div class="gal-bcm"><b>${esc(c.nick)}</b> ${link(c.t)} <em>추천 ${c.like}</em></div>`).join('')}</div>`:''}
    <div class="fcms">${V.all.map(c=>galCmH(c,link)).join('')||'<p class="small muted">아직 댓글이 없습니다.</p>'}</div></article>`; }
function galRowH(p,on,phone){ const t=`<span class="gal-hd h-${esc(p.head)}">${esc(p.head)}</span>${p.best?'<i class="gal-c">개념</i>':''}<b class="gal-tt">${esc(p.title)}</b> <i class="fcn">[${p.cmN??(p.cm||[]).length}]</i>`;
  if(phone)return `<button class="gal-card${on?' on':''}${p.tid===G.user?' me':''}" data-a="galO" data-v="${esc(p.id)}"><span class="gal-c1">${t}</span><span class="gal-c2">${galWho(p.w)} · ${galDate(p.d,p.hm)} · 조회 ${p.views.toLocaleString()} · 추천 ${p.rec}</span></button>`;
  return `<tr class="${on?'on':''}${p.tid===G.user?' me':''}" data-a="galO" data-v="${esc(p.id)}"><td class="n">${p.no}</td><td class="gal-tc">${t}</td><td class="gal-w">${galWho(p.w)}</td><td class="n">${galDate(p.d,p.hm)}</td><td class="n">${p.views.toLocaleString()}</td><td class="n">${p.rec}</td></tr>`; }
/* 목록 쪽수: 이전 · 번호(최대 10) · 다음 */
function galPager(pg,pages){ if(pages<=1)return ''; const s=Math.max(0,Math.min(pg-4,pages-10)), N=[]; for(let i=s;i<Math.min(pages,s+10);i++)N.push(`<button data-a="galP" data-v="${i}" class="${i===pg?'on':''}">${i+1}</button>`);
  return `<div class="gal-pg">${pg>0?`<button data-a="galP" data-v="${pg-1}">‹</button>`:''}${N.join('')}${pg<pages-1?`<button data-a="galP" data-v="${pg+1}">›</button>`:''}</div>`; }
function galleryView(){ if(UI.fbo){ UI.galO='fb:'+UI.fbo; UI.galB=G.user; UI.galT='all'; UI.galH='all'; UI.fbo=null; }
  const board=galBoardNow(), tab=GAL_TABS.some(x=>x[0]===UI.galT)?UI.galT:'all', head=GAL_HEADS.includes(UI.galH)?UI.galH:'all', legacy=board===G.user&&UI.fbf&&UI.fbf!=='all'?UI.fbf:null;
  const L0=galPosts(board,galBaseOf(board)); let L=galFilter(L0,tab,head);
  if(legacy){ const base=galBaseOf(board)||[], cat=id=>{ const t=base.find(x=>'fb:'+x.id===id); return t&&t.cat; }; L=L.filter(p=>{ const c=cat(p.id); return c&&(legacy==='트레이드'?(c==='트레이드'||c==='오피셜'):legacy==='선수'?['선수','외국인','기록'].includes(c):c===legacy); }); }
  const open=UI.galO?galFind(L0,board,UI.galO):null, phone=!fmOn(), per=phone?20:30, pages=Math.max(1,Math.ceil(L.length/per)), pg=clamp(UI.galP|0,0,pages-1), Lp=L.slice(pg*per,pg*per+per), bn=board==='lg'?'야구 갤러리':`${tnick(board)} 갤러리`;
  const others=(G.teams||[]).filter(t=>t.id!==G.user);
  const sw=`<div class="gal-sw"><button data-a="galB" data-v="lg" class="${board==='lg'?'on':''}">야구 갤러리</button>${G.user!=null&&!G.unemp?`<button data-a="galB" data-v="${G.user}" class="${board===G.user?'on':''}">우리 구단만</button>`:''}<select data-list-action="galB" aria-label="다른 구단 갤러리"><option value="">다른 구단…</option>${others.map(t=>`<option value="${t.id}"${board===t.id?' selected':''}>${esc(tnick(t.id))}</option>`).join('')}</select></div>`;
  const tabs=`<div class="gal-tabs" role="tablist">${GAL_TABS.map(([k,l])=>`<button role="tab" aria-selected="${tab===k}" data-a="galT" data-v="${k}" class="${tab===k?'on':''}">${l} <i>${galFilter(L0,k,'all').length}</i></button>`).join('')}</div>`;
  const heads=`<div class="chips gal-heads">${['all',...GAL_HEADS].map(k=>`<button data-a="galH" data-v="${k}" class="${head===k?'on':''}">${k==='all'?'전체':k}</button>`).join('')}${legacy?`<button data-a="fbf" data-v="${esc(legacy)}" class="on" title="필터 해제는 전체">${esc(legacy)} ✕</button>`:''}</div>`;
  const empty=`<p class="small muted gal-none">${L0.length?'이 탭에는 글이 없습니다.':'아직 글이 없습니다. 날짜를 진행하면 경기·이적·기록을 보고 글이 올라옵니다.'}</p>`;
  const list=L.length?(phone?`<div class="gal-cards">${Lp.map(p=>galRowH(p,open&&open.id===p.id,true)).join('')}</div>`:`<table class="gal-list"><thead><tr><th class="n">번호</th><th>제목</th><th>글쓴이</th><th class="n">작성일</th><th class="n">조회</th><th class="n">추천</th></tr></thead><tbody>${Lp.map(p=>galRowH(p,open&&open.id===p.id,false)).join('')}</tbody></table>`)+galPager(pg,pages):empty;
  const note=`<span class="small muted">팬 여론 ${Math.round(G.pr?G.pr.fan:50)} · 글 ${L0.length}</span>`;
  if(!phone)return `<div class="fmx fmx-fit gal-x nolink ws-own">${fxBox('gal-lb',fxHead(bn,board==='lg'?'전 구단 팬 · 유동·고닉':'이 구단 글·팬만'),`${sw}${tabs}${heads}<div class="gal-scr">${list}</div>`,note)}${fxBox('gal-pv',fxHead(open?esc(open.head)+' · '+open.no:'글 보기',open&&open.best?'개념글':''),`<div class="gal-scr">${galPostH(open)}</div>`)}</div>`;
  return `<section class="card gal-m"><div class="row between"><h2 class="sec">${bn}</h2>${note}</div>${sw}${tabs}${heads}${open?`<div class="gal-open"><button class="btn small" data-a="galO" data-v="">‹ 목록</button>${galPostH(open)}</div>`:''}${list}</section>`; }
Object.assign(A,{
  galB(v){ UI.galB=v===''||v==null?UI.galB:(v==='lg'?'lg':+v); UI.galO=null; UI.galP=0; UI.fbf='all'; render(); },
  galT(v){ UI.galT=v; UI.galO=null; UI.galP=0; render(); },
  galH(v){ UI.galH=v; UI.galP=0; render(); },
  galP(v){ UI.galP=Math.max(0,+v||0); render(); },
  galO(v){ UI.galO=v&&UI.galO!==v?v:null; UI.fbo=null; render(); }});
