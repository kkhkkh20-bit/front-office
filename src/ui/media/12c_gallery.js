/* ===== 야구 갤러리 화면 (owner 12-08): 구단 > 팬·언론 > 야구 갤러리 =====
   Gallery list (번호 · 말머리 · 제목 [댓글] · 글쓴이 · 작성일 · 조회 · 추천) with tabs 전체글/개념글/불판/우리 구단, 말머리 chips and a board switch
   (우리 구단 default, 리그, any club). PC (fmOn): list and post view side by side, each scrolls inside its box (no page scroll).
   Phones: compact cards; an open post shows above the list. Posts come from galPosts (81e_gallery, read-only, cached per day).
   Old fan-board links keep working: UI.fbo opens 'fb:'+id on our board inside a .fth.open box, UI.fbf (≠all) stays as a removable chip. */
const GAL_TABS=[['all','전체글'],['best','개념글'],['duel','썰·논쟁'],['bul','불판'],['chat','뻘글'],['ours','우리 구단']];
const GAL_DUEL_HEADS=['이적설','썰쟁이','거래 평가','구단 대결','갤 분쟁','기타 썰'];
function galBoardNow(){ const b=UI.galB; if(b==='lg')return 'lg'; if(b!=null&&b!==''&&team(+b))return +b; return 'lg'; } /* owner 12-08b: 리그 갤러리가 메인 보드, 구단 갤러리는 필터 */
function galBaseOf(board){ if(board!==G.user&&!(board==='lg'&&G.user!=null&&!G.unemp))return null; try{ return fanThreads(fanBefore()); }catch(e){ return []; } }
function galFind(L,board,id){ let p=L.find(x=>x.id===id||x.legacy&&'fb:'+x.legacy===id); if(p||!id||!String(id).startsWith('fb:'))return p||null; const base=galBaseOf(board)||[], t=base.find(x=>'fb:'+x.id===id)||galGameEditions(fanBefore()).find(x=>x.article.postId===id)?.thread; if(!t)return null;
  return galMk({id,d:t.d,head:GAL_CAT[t.cat]||'잡담',tid:t.tid,ref:t.ref,title:(t.cat==='썰'?'[썰] ':'')+t.title,body:t.body||'',cm:t.cm||[],hot:t.hot,views:t.views,rec:Math.floor((t.views||0)/40),poll:t.poll,leak:t.leak,fb:t.id,op:t.op,w:t.w,hm:t.hm,articleId:t.articleId,bulId:t.bulId,replies:t.replies}); }
function galWho(w){ return (w&&w.tid!=null&&G.teams[w.tid]?badge(w.tid,12):'')+(w&&w.gonik?`<b class="gal-gn" title="고닉 · ${esc(w.gonik==='tip'?'썰쟁이':(GAL_P.find(x=>x[0]===w.gonik)||[])[1]||'')}">${esc(w.nick)}</b>`:`<span class="gal-an">${esc(w&&w.nick||'ㅇㅇ')}${w&&w.ip?`<i>(${esc(w.ip)})</i>`:''}</span>`); }
function galDate(d,hm){ if(d===G.day&&hm!=null)return String(Math.floor(hm/60)).padStart(2,'0')+':'+String(hm%60).padStart(2,'0'); const y=dobj(Math.max(0,d)).y; return (y!==G.year?String(y).slice(2)+'.':'')+dsh(Math.max(0,d)); }
function galStamp(p,full=false){
  if(p.self&&p.d===G.day)return '방금';
  return full?galDate(p.d)+(p.hm!=null?' '+galDate(G.day,p.hm):''):galDate(p.d,p.hm);
}
function galTblH(T){ return `<div class="gal-tblw"><table class="gal-tbl">${T.map((r,i)=>`<tr>${r.map(c=>i?`<td>${esc(c)}</td>`:`<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div>`; }
function galRelated(p,L){
  if(p.desk)return galDeskRelated(p);
  if(p.duelLink){
    const next=L.find(t=>t.id===p.duelLink);
    return next?`<nav class="gal-related" aria-label="두 팬의 논쟁"><button type="button" class="btn ui-multi" data-a="galJump" data-v="${esc(next.id)}">${p.retort?'원글':'반박 글'} · ${esc(next.title)} ›</button></nav>`:'';
  }
  const other=p.original||p.follow;
  const linked=other&&L.find(q=>q.id===other);
  const recap=p.bul?L.find(q=>q.bulId===p.id):null;
  const storyId=p.articleId||recap?.articleId;
  const n=storyId&&galGameEditions(fanBefore()).find(x=>x.article.id===storyId)?.article;
  const jump=(id,title,action='galJump')=>`<button type="button" class="btn ui-multi" data-a="${action}" data-v="${esc(id)}">${esc(title)} ›</button>`;
  const next=p.gamePost&&L.some(q=>q.id===p.gamePost)?jump(p.gamePost,'이 경기의 갤러리 후기'):linked?jump(other,(p.original?'원글 · ':'후기 · ')+linked.title):recap?jump(recap.id,'갤러리 후기'):p.bulId&&L.some(q=>q.id===p.bulId)?jump(p.bulId,'이닝별 불판'):'';
  return n||next?`<nav class="gal-related" aria-label="이어서 읽기">${next}${n?jump(n.id,'경기 기사와 댓글','galArticle'):''}</nav>`:'';
}
/* A single, optional exchange per post stays with the open career. Neither saved fan
   sentiment nor the engine's shared cached posts are edited by a reader. */
const galReaderTalk=new WeakMap();
function galCount(p){ return (p.cmN??p.cm?.length??0)+(galReaderTalk.get(G)?.get(p.id)?.length||0); }
function galCanAnswer(p){
  // A reader can revisit an earlier guess but cannot make one once the name is public.
  return !p.blind||!p.related?.some(x=>x.tag==='decode');
}
function galReplyBox(p,link){
  if(!p.replies?.length)return '';
  const mine=galReaderTalk.get(G)?.get(p.id);
  if(!mine&&!galCanAnswer(p))return '';
  const actions=p.replies.map(([q],i)=>`<button type="button" class="btn ui-multi" data-a="galReply" data-v="${i}">${esc(q)}</button>`).join('');
  return `<section class="gal-reply" tabindex="-1" aria-label="나도 한마디">
    <div class="row between"><strong>나도 한마디</strong><span class="small muted">이번 플레이에서만 표시</span></div>
    ${mine?`<div class="fcms" aria-live="polite">${fanCommentsHTML(mine,link)}</div>`:`<div class="gal-choices">${actions}</div>`}
  </section>`;
}
function galMorePosts(p,L){
  if(!fmOn()||p.tbl||p.cm?.length>3)return '';
  const skip=new Set([p.id,p.original,p.follow]);
  const others=galFilter(L,UI.galT,UI.galH).filter(q=>!skip.has(q.id)&&q.cmN>0);
  const next=[...new Set([...others.filter(q=>q.head===p.head),...others])].slice(0,3);
  if(!next.length)return '';
  return `<nav class="gal-more" aria-label="같은 갤러리의 다른 글"><span class="eyebrow">이어서 볼 글</span>
    ${next.map(q=>`<button type="button" data-a="galJump" data-v="${esc(q.id)}">
      <span class="gal-hd h-${esc(q.head)}">${esc(q.head)}</span>${esc(q.title)} <i class="fcn">[${galCount(q)}]</i>
    </button>`).join('')}</nav>`;
}
function galPostH(p,L=[]){ if(!p)return galHighlights(L);
  const V=galView(p),link=fanThreadLink(p); const pl=p.ref!=null&&G.players[p.ref]?`<button class="tc-i" data-a="player" data-v="${p.ref}">${esc(G.players[p.ref].name)} 카드</button>`:'';
  return `<article class="fth open gal-post${p.blind?' nolink':''}" tabindex="-1" data-post="${esc(p.id)}"><header class="gal-ph"><h3><span class="gal-hd h-${esc(p.head)}">${esc(p.head)}</span>${link(p.title)}</h3><div class="gal-pm">${p.tid!=null&&p.w.tid==null&&G.teams[p.tid]?badge(p.tid,14):''}${galWho(p.w)}<span>${galStamp(p,true)}</span><span>조회 ${p.views.toLocaleString()}</span><span>추천 ${p.rec}</span><span>댓글 ${galCount(p)}</span></div></header>
    ${p.body?`<p class="fbody">${link(p.body)}</p>`:''}${p.tbl?galTblH(p.tbl):''}${pl}${p.poll?fpollBox(p.poll,link):''}
    ${galTipByline(p)}${galRelated(p,L)}<div class="gal-rec"><b>${p.rec}</b><span>추천</span>${p.best?'<i>개념글</i>':''}</div>
    ${galReplyBox(p,link)}
    ${V.best.length&&V.all.length>6?`<div class="gal-best"><span class="eyebrow">베스트 댓글</span>${V.best.map(c=>`<div class="gal-bcm"><b>${esc(c.nick)}</b> ${link(c.t)} <em>추천 ${c.like}</em></div>`).join('')}</div>`:''}
    <div class="fcms">${fanCommentsHTML(V.all,link,p.d)||'<p class="small muted">아직 댓글이 없습니다.</p>'}</div>${galMorePosts(p,L)}</article>`; }
function galRowH(p,on,phone){ const mine=(p.tid===G.user||p.clubs?.includes(G.user))&&galBoardNow()==='lg'; const t=`<span class="gal-hd h-${esc(p.head)}">${esc(p.head)}</span>${p.best?'<i class="gal-c">개념</i>':''}<b class="gal-tt">${p.retort?'[반박] ':p.desk?`<span class="gal-stage">[${esc(GAL_DESK_STAGES[p.desk])}]</span> `:p.original&&!String(p.title).startsWith('[후기]')?'[후기] ':''}${esc(p.title)}</b> <i class="fcn">[${galCount(p)}]</i>`;
  if(phone)return `<button aria-pressed="${!!on}" class="gal-card${on?' on':''}${mine?' me':''}" data-a="galO" data-v="${esc(p.id)}"><span class="gal-c1">${t}</span><span class="gal-c2">${galWho(p.w)} · ${galStamp(p)} · 조회 ${p.views.toLocaleString()} · 추천 ${p.rec}</span></button>`;
  return `<tr class="${on?'on':''}${mine?' me':''}" data-a="galO" data-v="${esc(p.id)}"><td class="n">${p.no}</td><td class="gal-tc"><button type="button" class="gal-title" aria-pressed="${!!on}">${t}</button></td><td class="gal-w">${galWho(p.w)}</td><td class="n">${galStamp(p)}</td><td class="n">${p.views.toLocaleString()}</td><td class="n">${p.rec}</td></tr>`; }
/* 목록 쪽수: 이전 · 번호(최대 10) · 다음 */
function galPager(pg,pages){ if(pages<=1)return ''; const s=Math.max(0,Math.min(pg-4,pages-10)), N=[]; for(let i=s;i<Math.min(pages,s+10);i++)N.push(`<button data-a="galP" data-v="${i}" class="${i===pg?'on':''}">${i+1}</button>`);
  return `<div class="gal-pg">${pg>0?`<button data-a="galP" data-v="${pg-1}">‹</button>`:''}${N.join('')}${pg<pages-1?`<button data-a="galP" data-v="${pg+1}">›</button>`:''}</div>`; }
function galleryView(){ if(UI.fbo){ UI.galO='fb:'+UI.fbo; UI.galB=G.user; UI.galT='all'; UI.galH='all'; UI.galLocate=true; UI.fbo=null; }
  const board=galBoardNow(), tab=GAL_TABS.some(x=>x[0]===UI.galT)?UI.galT:'all', head=(tab==='duel'?GAL_DUEL_HEADS:GAL_HEADS).includes(UI.galH)?UI.galH:'all', legacy=board===G.user&&UI.fbf&&UI.fbf!=='all'?UI.fbf:null;
  const L0=galBoardPosts(board); let L=galFilter(L0,tab,head);
  const writer=tab==='duel'&&head==='썰쟁이'&&board==='lg'?galTipTable(fanBefore()).find(z=>z.i===UI.galWriter):null;
  if(writer)L=L.filter(p=>p.tip?.by===writer.i||p.tip?.rival===writer.i);
  if(legacy){ const base=galBaseOf(board)||[], cat=id=>{ const t=base.find(x=>'fb:'+x.id===id); return t&&t.cat; }; L=L.filter(p=>{ const c=cat(p.id); return c&&(legacy==='트레이드'?(c==='트레이드'||c==='오피셜'):legacy==='선수'?['선수','외국인','기록'].includes(c):c===legacy); }); }
  const issues=['all','best'].includes(tab)&&!legacy&&!writer?galIssueChips(board,L0):[];
  if(UI.galI&&issues.some(x=>x.id===UI.galI))L=L.filter(p=>p.issue===UI.galI); else UI.galI=null;
  const open=UI.galO?galFind(L0,board,UI.galO):null, phone=!fmOn(), per=phone?20:30;
  if(UI.galLocate){ UI.galP=Math.max(0,Math.floor(L.findIndex(q=>q.id===UI.galO)/per)); UI.galLocate=false; }
  const pages=Math.max(1,Math.ceil(L.length/per)), pg=clamp(UI.galP|0,0,pages-1), Lp=L.slice(pg*per,pg*per+per), bn=board==='lg'?'야구 갤러리':`${tnick(board)} 갤러리`;
  const others=(G.teams||[]).filter(t=>t.id!==G.user);
  const sw=`<div class="gal-sw"><button data-a="galB" data-v="lg" class="${board==='lg'?'on':''}">야구 갤러리</button>${G.user!=null&&!G.unemp?`<button data-a="galB" data-v="${G.user}" class="${board===G.user?'on':''}">우리 구단만</button>`:''}<select data-list-action="galB" aria-label="다른 구단 갤러리"><option value="">다른 구단…</option>${others.map(t=>`<option value="${t.id}"${board===t.id?' selected':''}>${esc(tnick(t.id))}</option>`).join('')}</select></div>`;
  const tabs=`<div class="seg gal-tabs no-hoist" role="tablist" aria-label="갤러리 글 모아 보기">${GAL_TABS.map(([k,l])=>`<button role="tab" aria-selected="${tab===k}" data-a="galT" data-v="${k}" class="${tab===k?'on':''}">${l} <i>${galFilter(L0,k,'all').length}</i></button>`).join('')}</div>`;
  const kinds=tab==='chat'?['잡담','질문','짤']:tab==='duel'?GAL_DUEL_HEADS.filter(k=>L0.some(p=>p.debate===k)):GAL_HEADS;
  const compose=tab==='chat'?galWriteBox(board):tab==='duel'&&board==='lg'&&['all','썰쟁이'].includes(head)?galTipScorecard(writer):'';
  const heads=`<div class="chips gal-heads">${['all',...kinds].map(k=>`<button data-a="galH" data-v="${k}" class="${head===k?'on':''}">${k==='all'?'전체':k}</button>`).join('')}${legacy?`<button data-a="fbf" data-v="${esc(legacy)}" class="on" title="필터 해제는 전체">${esc(legacy)} ✕</button>`:''}</div>`;
  const iss=issues.length?`<div class="chips gal-iss" role="group" aria-label="오늘의 이슈"><span class="eyebrow">오늘의 이슈</span>${issues.map(x=>`<button type="button" data-a="galI" data-v="${esc(x.id)}" aria-pressed="${UI.galI===x.id}" class="${UI.galI===x.id?'on':''}" title="${esc(x.label)}">${esc(x.label)} <i>${x.n}</i></button>`).join('')}</div>`:'';
  const empty=`<p class="small muted gal-none">${L0.length?'이 탭에는 글이 없습니다.':'아직 글이 없습니다. 날짜를 진행하면 경기·이적·기록을 보고 글이 올라옵니다.'}</p>`;
  const list=L.length?(phone?`<div class="gal-cards">${Lp.map(p=>galRowH(p,open&&open.id===p.id,true)).join('')}</div>`:`<table class="gal-list"><thead><tr><th class="n">번호</th><th>제목</th><th>글쓴이</th><th class="n">작성일</th><th class="n">조회</th><th class="n">추천</th></tr></thead><tbody>${Lp.map(p=>galRowH(p,open&&open.id===p.id,false)).join('')}</tbody></table>`)+galPager(pg,pages):empty;
  const note=`<span class="small muted">${phone?'가상 팬 · ':''}팬 여론 ${Math.round(G.pr?G.pr.fan:50)} · 글 ${L0.length}</span>`;
  if(!phone)return `<div class="fmx fmx-fit gal-x nolink ws-own">${fxBox('gal-lb',fxHead(esc(bn),board==='lg'?'전 구단 팬 · 유동·고닉':'구단 소식과 상대 팬 반응'),`${sw}${tabs}${heads}${iss}<div class="gal-scr">${compose}${list}</div>`,note)}${fxBox('gal-pv',fxHead(open?esc(open.head)+' · '+(open.no||'경기 후기'):'지금 갤러리',open?open.best?'개념글':'':'가상 팬 게시판'),`<div class="gal-scr">${galPostH(open,open?L0:L)}</div>`)}</div>`;
  return `<section class="card gal-m"><div class="row between"><h2 class="sec">${esc(bn)}</h2>${note}</div>${sw}${tabs}${heads}${iss}${compose}${open?`<div class="gal-open"><button class="btn small" data-a="galO" data-v="">‹ 목록</button>${galPostH(open,L0)}</div>`:''}${list}</section>`; }
/* Short, authored prompts let a reader start a conversation with the simulated
   crowd. Nothing is sent, saved, ranked in the news hub or used for club PR. */
const galMyPosts=new WeakMap();
function galPersonalPosts(board){
  if(G.unemp||G.user==null||board!==G.user&&board!=='lg')return [];
  const before=fanBefore();
  return (galMyPosts.get(G)||[]).filter(p=>p.tid===G.user&&p.d>=G.day-2&&p.d<=G.day&&p.d<before);
}
/* owner 12-17: the day's real issues (81o galIssues) as list filters, with the number of posts about each */
function galIssueChips(board,L0){ const d=Math.min(G.day,fanBefore()-1); if(d<0)return []; let I=[]; try{ I=galIssues(d,board==='lg'?undefined:board); }catch(e){ I=[]; }
  return I.map(x=>({id:x.id,label:x.label,n:L0.filter(p=>p.issue===x.id).length})).filter(x=>x.n>0); }
function galBoardPosts(board){
  const all=galPosts(board,galBaseOf(board),fanBefore()), own=galPersonalPosts(board);
  return own.length?[...own,...all].sort((a,b)=>b.d-a.d||b.hm-a.hm):all;
}
function galWriteOptions(board){
  if(G.unemp||G.user==null||board!==G.user&&board!=='lg'||G.day>=fanBefore())return [];
  const prefix='mychat:'+G.user+':'+G.day+':', posted=galPersonalPosts(board);
  const options=galStarters(G.day).map((q,i)=>({...q,id:prefix+i}));
  const t=galGameEditions(fanBefore())[0]?.thread;
  if(t&&G.day-t.d<=2){
    const date=t.d===G.day?'오늘':t.d===G.day-1?'어제':'그제';
    const label=date+' '+tnick(t.op)+'전';
    const [title,a,b,c]=[
      [label+' 한 줄 요약해 줄 사람',t.body,'진짜 한 줄이네','마침표 뒤에 감정은 각자 넣자'],
      [label+' 하이라이트 몇 회부터 볼까?',t.replies[0][1],'리모컨 들고 대기 중','돌려 보다가 나도 같이 처음부터 보는 중'],
      [label+' 안 본 가족한테 뭐라고 전하지?',t.body,'아버지한테 보냈는데 이미 아신대','나도 방금 아버지한테 영상 받음']
    ][G.day%3];
    options.unshift({id:prefix+'game',head:'질문',title,gamePost:'fb:'+t.id,lines:[['ana',a],['one',b,0],['liv',c,1]]});
  }
  return options.filter(q=>!posted.some(p=>p.id===q.id));
}
function galWriteBox(board){
  const options=galWriteOptions(board);
  return options.length?`<details class="gal-write"><summary>뻘글 쓰기</summary>
    <div class="gal-reply"><span>한 줄을 고르면 가상 팬들이 답합니다. 이번 플레이에서만 보입니다.</span>
      <div class="gal-choices">${options.map(q=>`<button class="btn ui-multi" type="button" data-a="galWrite" data-v="${esc(q.id)}">${esc(q.title)}</button>`).join('')}</div>
    </div></details>`:'';
}
function galWritePost(id,el){
  if(UI.galT!=='chat')return;
  const board=galBoardNow(), q=galWriteOptions(board).find(p=>p.id===id);
  if(!q)return;
  const tid=G.user, w={nick:'나',tid}, r=galRng('reader',id);
  const cm=galDialog(id,tid,null,null,q.lines).map(c=>({...c,ago:0}));
  const p=galMk({id,tid,d:G.day,hm:1439,w,head:q.head,title:q.title,gamePost:q.gamePost,cm,nz:'fill',
    views:35+Math.floor(r()*90),rec:1+Math.floor(r()*8),no:'내 글',self:true});
  galMyPosts.set(G,[p,...galPersonalPosts(board)]);
  // Commit this choice before the shell remembers the previous disclosure state.
  el?.closest('details.gal-write')?.removeAttribute('open');
  UI.galH='all';UI.galP=0;UI.galO=id;UI.fbf='all';UI.fbo=null;
  render();galFocus('post');
}

Object.assign(A,{
  galWrite:galWritePost,
  galB(v){ UI.galI=null; UI.galB=v===''||v==null?UI.galB:(v==='lg'?'lg':+v); UI.galO=null; UI.galP=0; UI.galWriter=null; UI.fbf='all'; render(); galFocus('start'); },
  galI(v){ UI.galI=UI.galI===v?null:v; UI.galO=null; UI.galP=0; render(); galFocus('start'); },
  galT(v){ UI.galI=null; UI.galWriter=null; UI.galT=v; UI.galH='all'; UI.fbf='all'; UI.galO=null; UI.galP=0; render(); galFocus('start'); },
  galH(v){ UI.galWriter=null; UI.galH=v; UI.galO=null; UI.galP=0; render(); galFocus('start'); },
  galP(v){ UI.galP=Math.max(0,+v||0); UI.galO=null; render(); galFocus('list'); },
  galO(v){ const last=UI.galO; UI.galO=v&&UI.galO!==v?v:null; UI.fbo=null; render(); galFocus(UI.galO?'post':'list',last); },
  galJump(v){
    const b=galBoardNow(), list=galBoardPosts(b);
    if(!galFilter(list,UI.galT,UI.galH).some(q=>q.id===v)){ UI.galT='all'; UI.galH='all'; }
    UI.galWriter=null;UI.fbf='all'; UI.galO=v; UI.galLocate=true; render(); galFocus('post');
  },
  galReply(v){
    const b=galBoardNow(),p=galFind(galBoardPosts(b),b,UI.galO);
    if(!p||!galCanAnswer(p)||!Number.isInteger(+v)||!p.replies?.[+v])return;
    const saved=galReaderTalk.get(G)||new Map();
    if(saved.has(p.id))return;
    const [q,a,rebuttal,tid=p.op]=p.replies[+v];
    const me={nick:'나',tid:G.unemp?null:G.user,t:q,ago:0,like:0};
    if(p.blind){
      const guess=galTips(fanBefore()).find(x=>x.n===p.tip.n)?.guesses?.[+v];
      if(guess)me.guess=guess.name;
    }
    const reply={...p.w,t:a,ago:0,like:0,author:true,re:true,parent:0,to:me.nick};
    const exchange=[me,reply];
    if(rebuttal&&(p.blind||tid!=null&&G.teams[tid])){
      const other=p.cm.find(c=>!c.author&&c.tid===tid&&c.gonik)||galGonik(tid,'liv');
      exchange.push({nick:other.nick,tid,club:tnick(tid),t:rebuttal,ago:0,like:0,re:true,parent:1,to:reply.nick});
    }
    saved.set(p.id,exchange);galReaderTalk.set(G,saved);
    render();
    const box=document.querySelector('main .gal-post .gal-reply');
    if(box){box.scrollIntoView({block:'nearest'});box.focus({preventScroll:true});}
  },
  galMoment(v){
    const [number,id]=String(v).split('|'),half=Number(number);
    if(!id?.startsWith('bul')||!Number.isInteger(half)||half<0)return;
    A.galHub(id);
    const item=document.querySelector(`main .gal-post .fcm[data-half="${half}"]`);
    if(!item)return;
    item.scrollIntoView({block:'center'});
    item.focus({preventScroll:true});
  },
  galArticle(v){
    if(String(v).startsWith('desk:'))return galDeskOpenArticle(v);
    const i=fanClubArticles().findIndex(n=>n.id===v);
    if(i<0){toast('이 경기의 기사가 남아 있지 않습니다.');return;}
    UI.nk=''; (UI.pg||={}).news=Math.floor(i/8); (UI.nco||={})[v]=true; A.go('club:news');
    const b=[...document.querySelectorAll('.newslist [data-a="nco"]')].find(x=>x.dataset.v===v);
    if(b){ b.focus({preventScroll:true}); b.closest('.news').scrollIntoView({block:'start'}); }
  }});

function galHighlights(L){
  const picks=[L.find(q=>q.articleId&&!q.desk),L.find(q=>q.desk),L.find(q=>q.original),L.find(q=>q.bul),L.find(q=>!q.nz&&!q.bul&&!q.articleId&&q.best)];
  const rows=[...new Set([...picks,...L.filter(q=>q.cmN>0)].filter(Boolean))].slice(0,4);
  if(!rows.length)return '<p class="gal-empty">제목을 누르면 본문과 댓글이 열립니다.</p>';
  return `<div class="gal-highlights">${rows.map(t=>`<button type="button" class="gal-feature" data-a="galJump" data-v="${esc(t.id)}">
    <span class="hub-s">${t.desk?esc(GAL_DESK_STAGES[t.desk]):t.bul?'이닝별 불판':t.articleId?'경기 후기':t.original?'뻘글의 결말':t.best?'개념글':esc(t.head)} · ${galStamp(t)} · 댓글 ${galCount(t)}</span>
    <strong>${esc(t.title)}</strong>${t.body?`<span>${esc(t.body)}</span>`:''}
    ${t.cm?.[0]?`<span class="gal-quote">${esc(t.cm[0].nick)}　${esc(t.cm[0].t)}</span>`:''}</button>`).join('')}</div>`;
}
function galFocus(where,last){
  if(where==='start'){
    const board=document.querySelector('main .gal-m');
    if(board)wsTarget(board.closest('.ws-scroll')||board.closest('main'),null);
    else for(const pane of document.querySelectorAll('main .gal-x .gal-scr'))wsTarget(pane,null);
    return;
  }
  const post=where==='post';
  const node=post?document.querySelector('.gal-post'):[...document.querySelectorAll('[data-a="galO"]')].find(x=>x.dataset.v===last)||document.querySelector('[data-a="galO"]');
  if(!node)return;
  const pane=node.closest('.gal-scr');
  if(pane&&pane.scrollHeight>pane.clientHeight)wsTarget(pane,post?null:node);
  else node.scrollIntoView({block:post?'start':'nearest'});
  (node.querySelector('.gal-title')||node).focus({preventScroll:true});
}
