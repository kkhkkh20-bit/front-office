/* ===== 리그 > 리그 뉴스 · 해외 뉴스 (구단주 11-24 "살아 있는 세계") =====
 Feed data comes from 95_kbo_news (kbnFeed / kbnWorld): this module's own items + league one-liners (G.wire) + every article (G.news).
 Filters: category chips use data-a="wk" (UI.wk; an old wire kind in UI.wk still filters by that kind), team chips data-a="kbt" (UI.kbt).
 Rows link to the player (pAttr) and the club (lteamGo). PC: fmx-fit boxes, lists scroll inside boxes (no page scroll). */
const KBN_CL={pl:'선수',rec:'기록',mv:'이적',inj:'부상',inc:'사건·징계',mgr:'감독',game:'경기',lg:'협회',club:'구단',kr:'국내 리그 출신'};
const FAN_NEWS_CATS=[...KBN_CATS.slice(0,2),['desk','썰·논쟁'],...KBN_CATS.slice(2)];
function kbnFilter(){ const k=UI.wk||'', cat=FAN_NEWS_CATS.some(c=>c[0]===k)?k:'', tid=cat==='team'&&UI.kbt!=null&&UI.kbt!==''&&G.teams[UI.kbt]?+UI.kbt:null;
  let L=fanLeagueFeed({c:cat||'all',tid}); if(k&&!cat)L=L.filter(x=>x.k===k); return {L,cat,tid}; }
function kbnChips(cat,fx){ const all=fanLeagueFeed();
  const cnt=c=>c==='all'||c==='team'?all.length:all.filter(x=>c==='desk'?x.src==='desk':x.c===c).length;
  const ch=`<div class="chips${fx?' fx-chips':''} kbn-chips">${FAN_NEWS_CATS.map(([c,l])=>`<button data-a="wk" data-v="${c==='all'?'':c}" class="${(cat||'all')===c&&(c!=='all'||!UI.wk)?'on':''}">${l}${c==='team'?'':` ${cnt(c)}`}</button>`).join('')}</div>`;
  const tm=cat==='team'?`<div class="kbn-tms">${G.teams.map(t=>`<button class="kbn-tm${UI.kbt!=null&&UI.kbt!==''&&+UI.kbt===t.id?' on':''}" data-a="kbt" data-v="${t.id}" title="${esc(tname(t.id))}">${badge(t.id,20)}<span>${esc(tnick(t.id))}</span></button>`).join('')}</div>`:'';
  return ch+tm; }
function kbnRow(x,fx,side=false){ const link=x.desk?fanThreadLink(x):lk, p=x.ref!=null?G.players[x.ref]:null, tb=x.tid!=null&&G.teams[x.tid]?`<button class="kbn-b" data-a="lteamGo" data-v="${x.tid}" title="${esc(tname(x.tid))}">${badge(x.tid,fx?16:22)}</button>`:`<span class="av ini wire-assoc">${ASSOC.s}</span>`;
  return `<div class="kbn-it${x.desk?' kbn-desk':''}${x.blind?' nolink':''}${x.k==='레전드'&&x.b?' kbn-legend':''}${!G.unemp&&G.user!=null&&(x.tid===G.user||x.clubs?.includes(G.user))?' me':''}"${pAttr(x.ref)}>${tb}<div class="kbn-m"><b>${link(x.t)}</b>${x.b?`<p>${link(x.b)}</p>`:''}<span class="kbn-s"><span class="pill">${esc(GAL_DESK_STAGES[x.desk]||KBN_CL[x.c]||x.k||'소식')}</span> ${dsh(x.d)}${p&&p.team!=null&&x.tid!==p.team?` · 지금 ${esc(tshort(p.team))}`:''}</span>${side?'':fanFeedControls(x)}</div></div>`; }
function wireView(){ if(fmOn())return wireFm(); const {L,cat,tid}=kbnFilter();
  const body=cat==='team'&&tid==null?'<p class="small muted">구단을 고르면 그 구단 소식만 봅니다.</p>':L.length?(()=>{ const key='kbn'+(UI.wk||'')+(tid??''),P=pager(key,L.slice(0,300),15); return `<div class="kbn-l" data-pg="${esc(key)}">${P.items.map(x=>kbnRow(x,false)).join('')}</div>${P.bar}${kbnMore(L.length,300)}`; })():'<p class="small muted">날짜를 진행하면 모든 구단의 경기·선수·이적·부상·징계 소식이 쌓입니다.</p>';
  return csec('리그 뉴스',kbnChips(cat,false)+body,`<button class="btn small" data-a="go" data-v="league:world">해외 뉴스 ›</button>`); }
/* list end (review 4): the box header counts every item, the PC list shows the newest N -> say so at the end instead of stopping silently */
const kbnMore=(n,k,hint)=>n>k?`<div class="kbn-more">최근 ${k}건까지 보여 줍니다(전체 ${n}건). ${hint||'위 분류·구단별로 좁혀 보세요.'}</div>`:'';
function wireFm(){ const {L,cat,tid}=kbnFilter(), all=fanLeagueFeed();
  const list=cat==='team'&&tid==null?'<p class="fx-none">구단을 고르면 그 구단 소식만 봅니다.</p>':L.length?`<div class="fx-scr kbn-l">${L.slice(0,200).map(x=>kbnRow(x,true)).join('')}${kbnMore(L.length,200)}</div>`:'<p class="fx-none">날짜를 진행하면 모든 구단의 경기·선수·이적·부상·징계 소식이 쌓입니다.</p>';
  const side=(cls,t,cs,none)=>{ const S=all.filter(x=>cs.includes(x.c)); return fxBox(cls,fxHead(t,S.length?`${S.length}건`:'소식 없음'),S.length?`<div class="fx-scr kbn-l">${S.slice(0,40).map(x=>kbnRow(x,true,true)).join('')}${kbnMore(S.length,40,'리그 뉴스의 분류 칩으로 모두 볼 수 있습니다.')}</div>`:`<p class="fx-none">${none}</p>`); };
  return `<div class="fmx fmx-fit fmx-wire nolink ws-own">${fxBox('fxw-all',fxHead('리그 뉴스',`${L.length}건${cat&&cat!=='all'?' · '+esc((FAN_NEWS_CATS.find(c=>c[0]===cat)||[])[1]||''):UI.wk?' · '+esc(UI.wk):''}`),kbnChips(cat,true)+list,fxBtn('go','league:world','해외 뉴스')+fxBtn('go','transfer:moves','이적 현황')+(G.unemp||G.user==null?'':fxBtn('go','club:news','우리 구단 기사')))}${side('fxw-mv','이적·계약',['mv'],'트레이드·FA·외국인 계약 소식이 쌓입니다.')}${side('fxw-st','사건·징계·감독',['inc','mgr'],'징계·감독 거취·스태프 소식이 쌓입니다.')}</div>`; }
/* 해외 뉴스: KBO 출신 해외파(35c_ovs_feed) 먼저, 해외 리그 순위·우승, 포스팅·해외 이적 */
const WN_LGS={MLB:'미국',AAA:'3A',NPB:'일본',CPBL:'대만',LMB:'멕시'}; /* two-letter avatar labels (raw ids get rewritten to long names by the display filter) */
function worldNewsRows(c,fx,lg){ const L=kbnWorld({c,lg}); return L.map(x=>`<div class="kbn-it"${pAttr(x.ref)}><span class="av ini wire-assoc">${x.c==='kr'?'국내':x.lg?esc(WN_LGS[x.lg]||x.lg):x.c==='lg'?'해외':'이적'}</span><div class="kbn-m"><b>${lk(x.t)}</b>${x.b?`<p>${lk(x.b)}</p>`:''}<span class="kbn-s"><span class="pill">${esc((KBN_WCATS.find(z=>z[0]===x.c)||[])[1]||'')}</span> ${dsh(x.d)}</span></div></div>`); }
function worldLeaders(){ if(typeof ovlTable!=='function'||!G.ovl)return ''; const out=[];
  const winPct=r=>r.w+r.l?r.w/(r.w+r.l):0;
  for(const lg in KBN_LG){ let T=null; try{ T=ovlTable(lg,G.year)||ovlTable(lg,G.year-1); }catch(e){} if(!T)continue; const C=OVL_C[lg]; const top=T.div.flatMap(D=>D.L).sort((x,y)=>winPct(y)-winPct(x)||(y.w-y.l)-(x.w-x.l)).slice(0,3);
    out.push(`<div class="kbn-lg"><b>${esc(KBN_LG[lg])}</b>${top.map((r,i)=>`<span>${i+1}. ${esc(C[r.i]?C[r.i][0]+' '+C[r.i][1]:'')} <i>${r.w}-${r.l}</i></span>`).join('')}</div>`); }
  return out.join(''); }
/* 12-19: one league at a time, like the domestic 리그 뉴스 (95d per-league news (G.ovln): records, streaks, injuries, leaders, champions) */
const worldLgChips=(lg,every)=>`<div class="chips${fmOn()?' fx-chips':''} kbn-chips kbn-lgc">${[['','전체 리그'],...OVL_LGS.map(l=>[l,OVL_LBL[l]||l])].map(([k,l])=>`<button data-a="kwl" data-v="${k}" class="${lg===k?'on':''}">${esc(l)} ${k?every.filter(x=>x.lg===k).length:every.length}</button>`).join('')}</div>`;
function worldNewsView(){ const c=KBN_WCATS.some(z=>z[0]===UI.kwc)?UI.kwc:'all', every=kbnWorld(), lg=OVL_LGS.includes(UI.kwl)?UI.kwl:'', all=lg?every.filter(x=>x.lg===lg):every;
  const chips=worldLgChips(lg,every)+`<div class="chips${fmOn()?' fx-chips':''} kbn-chips">${KBN_WCATS.map(([k,l])=>`<button data-a="kwc" data-v="${k}" class="${c===k?'on':''}">${l} ${k==='all'?all.length:all.filter(x=>x.c===k).length}</button>`).join('')}</div>`;
  const rows=worldNewsRows(c,fmOn(),lg), none='<p class="small muted fx-none">해외 리그가 열리면(3월 말~9월) 리그마다 순위·기록·부상 소식과 국내 리그 출신 해외파 소식이 쌓입니다.</p>';
  if(fmOn())return `<div class="fmx fmx-fit fmx-world nolink ws-own">${fxBox('fxw-all',fxHead('해외 뉴스',`${rows.length}건`),chips+(rows.length?`<div class="fx-scr kbn-l">${rows.join('')}</div>`:none),fxBtn('tab','overseas','해외 리그')+fxBtn('go','league:wire','리그 뉴스'))}${fxBox('fxw-mv',fxHead('해외 리그 선두','승률 순'),`<div class="fx-scr">${worldLeaders()||'<p class="fx-none">해외 리그 기록이 아직 없습니다.</p>'}</div>`)}</div>`;
  const key='kbw'+c+lg,P=pager(key,rows,15); return csec('해외 뉴스',chips+(rows.length?`<div class="kbn-l" data-pg="${esc(key)}">${P.items.join('')}</div>${P.bar}`:none),`<button class="btn small" data-a="go" data-v="league:wire">리그 뉴스 ›</button>`)+(worldLeaders()?csec('해외 리그 선두',`<div class="kbn-lgs">${worldLeaders()}</div>`):''); }
/* from the overseas league screen: the news of the league shown there */
A.ovlnGo=function(){ UI.it=UI.it||{}; const lg=UI.it.ovls||''; UI.kwl=OVL_LGS.includes(lg)?lg:''; UI.kwc='all'; UI.tab='league'; UI.lseg='world'; render(); };
