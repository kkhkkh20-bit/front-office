/* ===== 뉴스 허브 (owner 12-08): 스포츠 뉴스 · 야구 커뮤니티 · 구단 공식 SNS =====
   구단 > 팬·언론 첫 안쪽 탭. Three columns on PC (each scrolls inside itself, no page scroll), one column at a time on phones (chips).
   스포츠 뉴스 = the league feed (kbnFeed: league one-liners + every article), 야구 커뮤니티 = fan board threads ranked by the
   recommendation count the board already shows (views/40), 구단 공식 SNS = snsFeed (81d_club_sns: built from moves, chronicle, results). */
const HUB_COLS=[['news','스포츠 뉴스'],['comm','야구 커뮤니티'],['sns','구단 공식 SNS']];
function hubRec(t){ return t.rec!=null?t.rec:Math.floor((t.views||0)/40); }
function hubNews(n){ const L=fanLeagueFeed().slice(0,n);
  if(!L.length)return '<p class="fx-none">날짜를 진행하면 리그 소식이 쌓입니다.</p>';
  return `<div class="fx-scr hub-l">${L.map(x=>`<div class="hub-it${x.blind?' nolink':''}${x.tid===G.user||x.clubs?.includes(G.user)?' me':''}"${pAttr(x.ref)}>${x.tid!=null&&G.teams[x.tid]?badge(x.tid,18):`<span class="av ini wire-assoc">${ASSOC.s}</span>`}<div><b>${x.desk?fanThreadLink(x)(x.t):lk(x.t)}</b><span class="hub-s"><span class="pill">${esc(GAL_DESK_STAGES[x.desk]||KBN_CL[x.c]||x.k||'소식')}</span>${x.o?` ${esc(x.o)} ·`:''} ${dsh(x.d)}</span>${x.src==='recap'||x.desk?`<p class="fan-lead">${x.desk?fanThreadLink(x)(x.b):lk(x.b)}</p>`:''}${fanFeedControls(x)}</div></div>`).join('')}</div>`; }
function hubComm(n){
  const T=galPosts(G.user,fanThreads(fanBefore()),fanBefore());
  const ranked=[...T].sort((a,b)=>hubRec(b)-hubRec(a)||b.d-a.d);
  const desk=galDeskFeed(fanBefore());
  const tip=desk.find(e=>e.article.tip)?.thread;
  const away=desk.find(e=>!e.article.tip&&!e.article.clubs.includes(G.user))?.thread;
  const L=[...new Set([T.find(t=>t.desk&&t.d>=G.day-3),T.find(t=>t.articleId&&!t.desk),tip,away,T.find(t=>t.original),T.find(t=>t.retort),...ranked].filter(Boolean))].slice(0,n);
  if(!L.length)return '<p class="fx-none">아직 글이 없습니다. 경기가 시작되면 팬들이 글을 올립니다.</p>';
  return `<div class="fx-scr hub-l">${L.map((t,i)=>`<button class="hub-it hub-c" data-a="galHub" data-v="${esc(t.id)}"><i class="hub-rk">${i+1}</i><div><b><span class="gal-hd h-${esc(t.head)}">${esc(t.head)}</span> ${t.desk?'['+GAL_DESK_STAGES[t.desk]+'] ':t.retort?'[반박] ':t.original?'[후기] ':''}${esc(t.title)} <i class="fcn">[${galCount(t)}]</i>${t.hot?' <i class="fhot">인기</i>':''}</b><span class="hub-s">추천 <b>${hubRec(t).toLocaleString()}</b> · 조회 ${t.views.toLocaleString()} · ${dsh(Math.max(0,t.d))}</span></div></button>`).join('')}</div>`; }
function hubSns(n){ const L=snsFeed(G.user,n).filter(x=>x.d<fanBefore()), nm=`${tnick(G.user)} 공식`;
  if(!L.length)return '<p class="fx-none">경기·영입·감독 선임·수상 소식이 생기면 구단 공식 계정이 글을 올립니다.</p>';
  return `<div class="fx-scr hub-l">${L.map(x=>`<div class="hub-it hub-sns"${pAttr(x.ref)}>${badge(G.user,22)}<div><span class="hub-s"><b>${esc(nm)}</b> · ${dsh(x.d)}</span><p>${lk(x.t)}</p></div></div>`).join('')}</div>`; }
function newsHubView(){ if(G.unemp)return '<p class="small muted">구단을 맡으면 뉴스 허브를 볼 수 있습니다.</p>';
  const body={news:()=>hubNews(30),comm:()=>hubComm(20),sns:()=>hubSns(SNS_N)}, foot={news:fxBtn('go','league:wire','리그 뉴스'),comm:fxBtn('galHub','','야구 갤러리'),sns:fxBtn('go','club:news','우리 구단 기사')};
  if(fmOn())return `<div class="fmx fmx-fit fmx-hub nolink ws-own">${HUB_COLS.map(([k,l])=>fxBox('hub-'+k,fxHead(l,k==='comm'?'최근 후기·인기 글':k==='sns'?'@'+esc(tnick(G.user)):'리그 전체'),body[k](),foot[k])).join('')}</div>`;
  const cur=HUB_COLS.some(c=>c[0]===UI.hubC)?UI.hubC:'news';
  return `<section class="card hub-m"><div class="chips hub-tabs" role="tablist">${HUB_COLS.map(([k,l])=>`<button role="tab" data-a="hubC" data-v="${k}" class="${cur===k?'on':''}" aria-selected="${cur===k}">${l}</button>`).join('')}</div>${body[cur]()}<div class="row hub-f">${foot[cur]}</div></section>`; }
Object.assign(A,{
  hubC(v){ UI.hubC=v; render(); },
  galHub(v){ const duel=String(v).startsWith('duel:'); UI.galB=v&&!duel?G.user:'lg'; UI.galO=v||null; UI.fbo=null; UI.galP=0; UI.galLocate=!!v; UI.galT=duel?'duel':'all'; UI.galWriter=null; UI.galH='all'; UI.fbf='all'; A.go('club:fans'); UI.it=UI.it||{}; UI.it.mg_club_fans='fans'; render(); galFocus(v?'post':'start'); },
  fbHub(v){ UI.fbo=v; UI.fbf='all'; A.go('club:fans'); UI.it=UI.it||{}; UI.it.mg_club_fans='fans'; render(); }});
