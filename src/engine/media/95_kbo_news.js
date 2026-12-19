/* ===== 리그 뉴스·해외 뉴스: 살아 있는 리그 (구단주 11-24) =====
 Owner: "other clubs' player news must appear just like ours; learn the world through KBO news and overseas news; every person acts".
 - One league feed (kbnFeed) = this module's own items (G.kbn.n) + existing league one-liners (G.wire) + every article (G.news, user club and others).
 - Generators below run for EVERY club with the same rule (user club included). User-club items stay in the league feed only;
   the user's inbox / G.news / press-fan indexes are untouched, except bench-clear rulings, which also mail the user when his player is involved.
 - Everything is read from real state (box scores, injuries, standings, AI trade block, overseas tables). Text variants and the bench-clear
   ruling use withRng(rngHash('kbn',...)) only: no main R() calls. All generators are off during WORLD_BUILD (new-game world unchanged).
 - Bench-clear rulings have real effects: suspension (p.susp, the same field lineups/depth/game engine already respect), KBO fine on the club
   ledger (ledger 'etc'), mood, and the club's own conduct rule (93b_fines 'late') when that club has one: same function for every club.
 - Storage: G.kbn={v,seq,n:[],w:[],s:{}}; n keeps 260 items within 400 days, w (overseas) 60 items; s is per-season scratch state, reset on a new year.
   Old saves: created lazily, no migration, no randomness. */
const KBN={keep:260,wKeep:60,days:400,hs:[15,20,25,30,35,40],cold:28};
const KBN_CATS=[['all','전체'],['team','구단별'],['pl','선수'],['rec','기록'],['mv','이적'],['inj','부상'],['inc','사건·징계']];
const KBN_WCATS=[['all','전체'],['kr','국내 리그 출신'],['lg','순위·리그'],['rec','기록'],['inj','부상'],['mv','이적·포스팅']]; /* 12-19: per-league overseas news (95d) adds 기록·부상 */
function kbnOff(){ return typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0; }
function kbnH(...a){ return rngHash('kbn',...a)/4294967296; }
function kbnPick(L,...a){ return L[Math.floor(kbnH(...a)*L.length)%L.length]; }
function kbnStore(){ const K=G.kbn=G.kbn||{v:1,seq:0,n:[],w:[],s:{}}; if(!K.n)K.n=[]; if(!K.w)K.w=[]; if(!K.s||K.s.y!==G.year)K.s={y:G.year,tk:{},hs:{},cz:{},inj:{},hot:{},ru:{},db:[],wm:{}}; return K; }
function kbnPrune(L,keep){ const lim=G.day-KBN.days; let i=L.length; while(i>0&&L[i-1].d<lim)i--; L.length=Math.min(i,keep); }
/* c: pl 선수 · rec 기록 · mv 이적 · inj 부상 · inc 사건·징계 · mgr 감독 · game 경기 · lg 협회·리그 · club 구단 */
function kbnAdd(c,t,o){ if(kbnOff())return null; o=o||{}; const K=kbnStore(); if(K.n.some(x=>x.t===t&&G.day-x.d<30))return null;
  const it={i:++K.seq,d:G.day,c,t}; if(o.b)it.b=o.b; if(o.tid!=null)it.tid=o.tid; if(o.ref!=null)it.ref=o.ref; if(o.x)it.x=o.x;
  K.n.unshift(it); kbnPrune(K.n,KBN.keep); return it; }
function kbnWAdd(c,t,o){ if(kbnOff())return null; o=o||{}; const K=kbnStore(); if(K.w.some(x=>x.t===t))return null;
  const it={i:++K.seq,d:G.day,c,t}; if(o.b)it.b=o.b; if(o.ref!=null)it.ref=o.ref; if(o.lg)it.lg=o.lg; K.w.unshift(it); kbnPrune(K.w,KBN.wKeep); return it; }
const kbnTn=t=>{ try{ return tshort(t); }catch(e){ return ''; } };
const kbnNm=p=>`${p.name}(${kbnTn(p.team)})`;
function kbnRo(w){ w=String(w||''); const c=w.charCodeAt(w.length-1)-0xAC00; return c>=0&&c<11172&&c%28!==0&&c%28!==8?w+'으로':w+'로'; }

/* ---------- per game (playDay, right after applyGame; every regular-season game) ---------- */
function kbnGame(day,h,a,g){ if(kbnOff()||!g||!g.S||period()!=='season')return; const K=kbnStore(), S=K.s;
  const res={h:g.score.h>g.score.a?1:g.score.h<g.score.a?-1:0}; res.a=-res.h;
  for(const sd of ['h','a']){ const tid=sd==='h'?h:a, opp=sd==='h'?a:h, r=res[sd], prev=S.tk[tid]||0, st=r>0?(prev>0?prev+1:1):r<0?(prev<0?prev-1:-1):0; S.tk[tid]=st;
    if(tid!==G.user&&[5,8,12].includes(Math.abs(st))){ const n=Math.abs(st), w=st>0; /* the user club gets the same at 5/8/12 from prAfterGame */
      kbnAdd('game',w?kbnPick([`${kbnTn(tid)}, ${n}연승 질주`,`멈추지 않는 ${kbnTn(tid)}, ${n}연승`],'stw',day,tid):kbnPick([`${kbnTn(tid)} ${n}연패 수렁`,`${kbnTn(tid)}, 끝 모를 ${n}연패`],'stl',day,tid),{tid,b:`${tname(tid)}이(가) ${kbnTn(opp)}전 ${w?'승리':'패배'}로 ${n}${w?'연승':'연패'}${w?'을 달렸습니다':'에 빠졌습니다'}.`}); } }
  const ms=g.score.h-g.score.a; if(Math.abs(ms)>=10&&h!==G.user&&a!==G.user&&kbnH('blow',day,h,a)<.6){ const w=ms>0?h:a, l=ms>0?a:h; kbnAdd('game',`${kbnTn(w)} 타선 대폭발, ${kbnTn(l)}에 ${Math.abs(ms)}점 차 대승`,{tid:w,b:`${Math.max(g.score.h,g.score.a)}-${Math.min(g.score.h,g.score.a)}.`}); }
  for(const sd of ['h','a']){ const s=g.S[sd], tid=sd==='h'?h:a, opp=sd==='h'?a:h, oppSide=sd==='h'?'a':'h'; if(!s||!s.box)continue;
    for(const [id,x] of s.box){ const p=G.players[id]; if(!p||!x)continue;
      if(!p.isP&&(x.ab||0)>0){ const n=(x.h||0)>0?(S.hs[id]||0)+1:0; if(n)S.hs[id]=n; else delete S.hs[id]; const c=(x.h||0)>0?0:(S.cz[id]||0)+x.ab; if(c)S.cz[id]=c; else delete S.cz[id];
        if(n&&KBN.hs.includes(n))kbnAdd(n>=25?'rec':'pl',`${p.name}(${kbnTn(tid)}), ${n}경기 연속 안타`,{tid,ref:id,b:`${kbnTn(opp)}전에서 ${x.ab}타수 ${x.h}안타. ${n>=25?'리그 역대 기록에 다가서고 있습니다.':'방망이가 뜨겁습니다.'}`});
        if(c>=KBN.cold&&c-x.ab<KBN.cold&&ovr(p)>=55)kbnAdd('pl',`${p.name}(${kbnTn(tid)}), ${c}타수 연속 무안타 침묵`,{tid,ref:id,b:'주전 타자의 침묵이 길어지고 있습니다.'}); }
      if(tid===G.user)continue; /* user-club single-game feats already reach the feed through milestones() / feats */
      if(!p.isP&&(x.hr||0)>=3)kbnAdd('rec',`${p.name}(${kbnTn(tid)}), 한 경기 ${x.hr}홈런 폭발`,{tid,ref:id,b:`${kbnTn(opp)}전에서 홈런 ${x.hr}개를 몰아쳤습니다.`});
      if(p.isP&&(x.so||0)>=12)kbnAdd('rec',`${p.name}(${kbnTn(tid)}), 탈삼진 ${x.so}개 쇼`,{tid,ref:id,b:`${kbnTn(opp)} 타선을 상대로 ${ipStr(x.outs||0)}이닝 동안 삼진 ${x.so}개를 잡았습니다.`});
      if(p.isP&&s.sp&&id===s.sp.id&&(x.outs||0)>=27&&(x.h||0)===0&&g.score[oppSide]===0&&[...s.box].every(([pid,b])=>pid===id||!G.players[pid]?.isP||((b.outs||0)+(b.bf||0)+(b.h||0))===0))kbnAdd('rec',`${p.name}(${kbnTn(tid)}) 노히트노런 대기록`,{tid,ref:id,b:`${kbnTn(opp)}전 9이닝 무안타 무실점.`}); }
    /* rookie debut: drafted last year, first 1군 game this season (any club) */
    for(const [id] of s.box){ const p=G.players[id]; if(!p||!p.draft||p.draft.y!==G.year-1||S.db.includes(id))continue; S.db.push(id); if(p.draft.rd<=2)kbnAdd('pl',`${p.draft.rd}라운드 신인 ${p.name}(${kbnTn(tid)}), 1군 데뷔`,{tid,ref:id,b:`${G.year-1} 신인 드래프트 ${p.draft.rd}라운드 ${p.draft.no||''}순위로 입단한 ${p.age}세 ${posLabel(p)}이(가) ${kbnTn(opp)}전에서 첫 1군 경기를 치렀습니다.`}); } }
  let inc=null; try{ inc=gameIncidents(day,h,a,g); }catch(e){} if(inc&&inc.length){ const bc=inc.find(x=>x.kind==='bench'); if(bc)kbnBench(day,h,a,g,bc); try{ incRulings(day,h,a,g,inc); }catch(e){ console.error(e); } } } /* 93b_incidents: triggers from the game itself, ejections and fines */

/* ---------- 벤치 클리어링 → 협회 상벌위원회 (same rule for every club) ----------
 The incident is the one the match screen already shows (gameIncidents, 93b_incidents: triggered by the game's own plays). The ruling grows with the
 hotter player's temperament: 0 = argument only (no penalty), 1 = ejection + KBO fine, 2 = scuffle: suspension + fines + club fine. */
const KBN_BC={fine1:100,fine2:300,club:300,games:[3,5]};
function kbnBenchPlan(day,h,a,g,ev){ const row=g&&g.pbp&&g.pbp[ev.k]; if(!row)return null; const bat=G.players[ev.bat??row[1]], pit=G.players[ev.pit??row[2]]; if(!bat||!pit)return null;
  [bat,pit].forEach(p=>{ try{ initPers(p); }catch(e){} }); const tp=p=>(p.pers&&p.pers.temp)||10; const hot=tp(bat)>=tp(pit)?bat:pit, cool=hot===bat?pit:bat;
  return withRng(rngHash('kbn','bc',day,h,a,ev.k),()=>{ const u=R(), pf=clamp(.12+(tp(hot)-10)*.03,.06,.4), pe=clamp(.3+(tp(hot)-10)*.02,.15,.55);
    const lv=u<pf?2:u<pf+pe?1:0, n=KBN_BC.games[0]+Math.floor(R()*(KBN_BC.games[1]-KBN_BC.games[0]+1)); return {bat,pit,hot,cool,lv,n}; }); }
function kbnBcWhy(ev,bat,pit){ const k=ev&&ev.trig; return k==='retal'?`홈런 직후 ${pit.name}의 공이 ${bat.name}의 몸에 맞자`:k==='repeat'?`${bat.name}이(가) 이날 팀의 두 번째 몸에 맞는 공을 맞자`:k==='brush'?`홈런 직후 ${pit.name}의 몸쪽 깊은 공에 ${bat.name}이(가) 항의하자`:k==='slide'?`${bat.name}의 거친 슬라이딩에 ${pit.name}이(가) 항의하자`:`${pit.name}의 몸쪽 공 뒤 ${bat.name}이(가) 항의하자`; }
function kbnBench(day,h,a,g,ev){ if(kbnOff())return null; const P=kbnBenchPlan(day,h,a,g,ev); if(!P)return null; try{ rivEv(h,a,'bc'); }catch(e){} /* rivalry score (84e) */ const {hot,cool,lv,n,pit,bat}=P, vs=`${kbnTn(h)}-${kbnTn(a)}전`, A=ASSOC.s;
  const why=kbnBcWhy(ev,bat,pit), ej=!(g&&typeof incStayed==='function'&&incStayed(g,ev.k,hot.id)); /* review8 12-12 #4: fielding after the incident counts as playing on */ /* ejected only when the game shows he did not play again */
  if(lv===0){ const t0=`${vs} 벤치 클리어링… 큰 충돌 없이 마무리`; kbnAdd('inc',t0,{tid:hot.team,ref:hot.id,b:`${why} 양 팀 선수들이 쏟아져 나왔지만 몸싸움 없이 정리됐습니다. ${A}는 추가 징계를 하지 않기로 했습니다.`}); try{ incLog({k:'bc',lv:0,tid:hot.team,opp:cool.team,pid:hot.id,t:t0}); }catch(e){} return P; }
  const base=Math.max(hot.susp||0,day);
  if(lv===2){ hot.susp=base+gDays(n)+1; hot.mor=clamp((hot.mor??60)-8,0,100); cool.mor=clamp((cool.mor??60)-3,0,100); }
  else hot.mor=clamp((hot.mor??60)-3,0,100);
  const f1=lv===2?KBN_BC.fine2:KBN_BC.fine1, club=lv===2?KBN_BC.club:0;
  if(club)try{ incidentCost(hot.team,club,{ho:'KPBA 제재금'}); }catch(e){} /* 12-17: outside 운영비 (19_budget incidentCost) */
  let own=0; try{ if(fineTier(hot.team,'late'))own=fineCase(hot.team,hot,'late','벤치 클리어링',fineFor(hot.team,'late',0),false); }catch(e){}
  const pen=lv===2?`출장정지 ${n}경기와 제재금 ${fineWon(f1)}`:`제재금 ${fineWon(f1)}`;
  try{ story(hot,`${G.year} 벤치 클리어링 · ${A} ${pen}`,'inj'); }catch(e){}
  const t=lv===2?`${A} 상벌위, ${kbnNm(hot)}에 ${n}경기 출장정지`:ej?`${kbnNm(hot)} 퇴장… ${A} 제재금 ${fineWon(f1)}`:`${kbnNm(hot)} 벤치 클리어링… ${A} 제재금 ${fineWon(f1)}`;
  const b=`${vs}에서 ${why} 충돌이 벌어졌습니다.${ej?` ${hot.name}은(는) 그 자리에서 퇴장당했습니다.`:''} ${A} 상벌위원회는 ${hot.name}에게 ${pen}${club?`, ${tname(hot.team)}에 구단 제재금 ${fineWon(club)}`:''}을(를) 부과했습니다.${own?` 구단은 내규에 따라 벌금 ${fineWon(own)}을(를) 따로 매겼습니다.`:''}`;
  kbnAdd('inc',t,{tid:hot.team,ref:hot.id,b,x:{bc:lv,n:lv===2?n:0}}); try{ incLog({k:'bc',lv,ej:ej?1:0,tid:hot.team,opp:cool.team,pid:hot.id,t,n:lv===2?n:0,f:f1}); }catch(e){}
  try{ wire('징계',t,{tid:hot.team,ref:hot.id}); }catch(e){}
  if(hot.team===G.user||cool.team===G.user){ const mine=hot.team===G.user?hot:cool; try{ mail('운영팀',`벤치 클리어링: ${mine.name}`,`${b}\n\n${mine===hot?(lv===2?`${mine.name}은(는) ${dmd(hot.susp)}부터 다시 뛸 수 있습니다. 엔트리와 라인업은 자동으로 비워집니다.`:'출전에는 문제가 없습니다.'):'우리 선수는 징계를 받지 않았습니다.'}`,{kind:'징계',cat:'squad',ref:mine.id}); }catch(e){} }
  return P; }

/* ---------- daily (after the day's games) ---------- */
function kbnDaily(day){ if(kbnOff()||!G.teams)return; const K=kbnStore(), S=K.s, o=dobj(day);
  /* injuries and returns: 14+ day injuries of 1군 regulars-level (ovr 50+) or ovr 60+ players, every club */
  for(const id in S.inj){ const p=G.players[id]; if(!p||!(p.injOut>0)){ if(p&&p.team!=null&&p.team===S.inj[id][1])kbnAdd('inj',`${kbnNm(p)}, 부상 털고 복귀`,{tid:p.team,ref:p.id,b:`${kbnRo(S.inj[id][2]||'부상')} ${day-S.inj[id][0]}일 동안 빠졌던 ${p.name}이(가) 돌아왔습니다.`}); delete S.inj[id]; } }
  for(const p of Object.values(G.players)){ if(!(p.injOut>=14)||p.team==null||S.inj[p.id]||p.injOut>300)continue; const t={id:p.team}; if(!(p.e1&&ovr(p)>=50||ovr(p)>=60))continue; let nm=''; try{ const I=INJ[p.injK]; nm=(I&&I.n)||p.injK||''; }catch(e){} S.inj[p.id]=[day,t.id,nm];
    kbnAdd('inj',`${kbnNm(p)}, ${nm?kbnRo(nm)+' ':''}${p.injOut>=60?'장기 이탈':'전열 이탈'}`,{tid:t.id,ref:p.id,b:`${posLabel(p)} ${p.name}이(가) 약 ${p.injOut}일 동안 뛰지 못합니다.`}); }
  /* trade rumors and their outcome: AI trade block (aiListed) is the real intention */
  for(const id in S.ru){ const p=G.players[id], r=S.ru[id]; if(!p||r.done)continue; if(p.team!==r.tid){ r.done=1; kbnAdd('mv',p.team!=null?`루머가 현실로: ${p.name}, ${kbnTn(r.tid)}에서 ${kbnRo(kbnTn(p.team))}`:`${p.name}, ${kbnTn(r.tid)}와 결별`,{tid:p.team??r.tid,ref:p.id,b:`${dmd(r.d)} 트레이드설이 나왔던 선수입니다.`}); } }
  if(period()==='season'&&o.w===2){ const L=G.teams.filter(t=>t.id!==G.user).flatMap(t=>playersOf(t.id).filter(p=>p.aiListed&&!S.ru[p.id])).sort((x,y)=>ovr(y)-ovr(x)).slice(0,2);
    const why={deadline:'트레이드 마감을 앞두고 정리 대상에 올랐다는 이야기',rebuild:'재건을 택한 구단이 비싼 베테랑을 내놓았다는 이야기'};
    for(const p of L){ S.ru[p.id]={tid:p.team,d:day}; kbnAdd('mv',`[트레이드설] ${kbnTn(p.team)}, ${p.name} 카드 만지작`,{tid:p.team,ref:p.id,b:`${p.age}세 ${posLabel(p)} ${p.name}을(를) 두고 ${why[p.aiWhy]||'다른 구단과 카드를 맞춰 보고 있다는 이야기'}가 나옵니다.`}); } }
  /* manager hot seat: same threshold the mid-season firing uses (bottom two, 40+ games, under .420), every club incl. the user's */
  if(period()==='season'&&o.w===1){ const st=standingsNow(); st.forEach((x,i)=>{ if(i<st.length-2)return; const r=G.sea.rec[x.tid], m=G.mgr&&G.mgr[x.tid]; if(!r||!m||m.act||S.hot[x.tid]||r.w+r.l<40||r.w/(r.w+r.l)>=.42)return; S.hot[x.tid]=day;
    kbnAdd('mgr',`${kbnTn(x.tid)} ${m.name} 감독, 거취 논란`,{tid:x.tid,b:`${r.w}승 ${r.l}패로 ${i+1}위. 구단 안팎에서 감독 교체 이야기가 나오기 시작했습니다.`}); }); }
  if(o.d===1)try{ kbnWorldMonth(o); }catch(e){} }

/* ---------- overseas leagues: leaders monthly, champions when the season closes ---------- */
const KBN_LG={MLB:'미국 프로야구',NPB:'일본 프로야구',CPBL:'대만 프로야구',LMB:'멕시코 리그'}; /* display names (fictional-league wording, owner 11-24); keys stay ovl league ids */
function kbnWorldMonth(o){ if(typeof ovlTable!=='function'||!G.ovl)return; const K=kbnStore();
  for(const lg in KBN_LG){ const T=ovlTable(lg,G.year); if(!T)continue; const nm=i=>ovlNm(lg,i);
    if(T.live&&o.m>=5&&o.m<=9){ const best=T.div.flatMap(D=>D.L).sort((x,y)=>(y.w-y.l)-(x.w-x.l))[0]; if(best&&best.w+best.l>=20)kbnWAdd('lg',`${KBN_LG[lg]} ${o.m}월 순위: ${nm(best.i)} 승률 1위(${best.w}승 ${best.l}패)`,{lg}); }
    else if(!T.live&&T.S&&T.S.ch!=null&&K.s.wm[lg]!==G.year){ K.s.wm[lg]=G.year; if(!(G.wire||[]).some(w=>w.k==='해외'&&w.t.includes(nm(T.S.ch))))kbnWAdd('lg',`${G.year} ${KBN_LG[lg]} 우승: ${nm(T.S.ch)}`,{lg}); } } }

/* ---------- feeds (read only) ---------- */
const KBN_WK={트레이드:'mv',FA:'mv',외국인:'mv',이적:'mv',계약:'mv',방출:'mv',웨이버:'mv','2차 드래프트':'mv',루머:'mv',에이전트:'mv',드래프트:'mv',부상:'inj',징계:'inc',사건:'inc',기록:'rec',영구결번:'rec',포스트시즌:'rec',선수:'pl',은퇴:'pl',감독:'mgr',코치:'mgr',스태프:'mgr',단장:'mgr',리그:'lg',협회:'lg',해외:'mv'};
const KBN_NK={선수:'pl',기록:'rec',트레이드:'mv',경기:'game',분석:'game',구단:'club',리그:'lg',팬:'club'};
function kbnCatOf(k,t,nk){ t=String(t||''); if(/징계|출장정지|제재금|파문|벤치 클리어링|퇴장|음주|물의/.test(t))return 'inc'; if(/부상|이탈|복귀|재활/.test(t)&&!/FA|트레이드/.test(t))return 'inj'; return (nk?KBN_NK[k]:KBN_WK[k])||(nk?'club':'club'); }
function kbnFeed(f){ f=f||{}; const K=kbnStore(), out=[], seen=new Set(), add=x=>{ if(seen.has(x.t))return; seen.add(x.t); out.push(x); };
  for(const x of K.n)add({src:'k',id:'k'+x.i,d:x.d,c:x.c,t:x.t,b:x.b||'',tid:x.tid??null,ref:x.ref??null});
  for(const w of G.wire||[])if(w.k!=='해외'&&w.k!=='아마')add({src:'w',id:'w'+w.d+w.t,d:w.d,c:kbnCatOf(w.k,w.t,false),k:w.k,t:w.t,b:w.k==='레전드'?(w.x?.legendBody||''):'',tid:w.tid??null,ref:w.ref??null});
  for(const n of G.news||[])if(n.k!=='팬')add({src:'n',id:'n'+n.id,d:n.d,c:kbnCatOf(n.k,n.t,true),k:n.k,t:n.t,b:n.b||'',tid:n.tid??(n.oth?null:G.user),ref:n.ref??null,o:n.o});
  out.sort((x,y)=>y.d-x.d); return out.filter(x=>(!f.c||f.c==='all'||f.c==='team'||x.c===f.c)&&(f.tid==null||x.tid===f.tid||(x.ref!=null&&G.players[x.ref]&&G.players[x.ref].team===f.tid&&x.tid==null))); }
function kbnWorld(f){ f=f||{}; const K=kbnStore(), out=[], seen=new Set(), add=x=>{ if(seen.has(x.t))return; seen.add(x.t); out.push(x); };
  const lgOf=t=>{ try{ return ovlnLgOf(t); }catch(e){ return null; } }, key=l=>l&&OVL_LGS.includes(l)?l:lgOf(l);
  for(const x of G.ovsFeed||[]){ const a=(G.abroad||[]).find(z=>z.id===x.id); add({id:'o'+x.d+x.id+x.t,d:x.d,c:'kr',lg:a?key(a.lg):null,t:x.t,b:'',ref:a&&G.players[a.id]?a.id:null,pr:x.p||0}); }
  for(const w of G.wire||[])if(w.k==='해외'){ let c='mv'; try{ c=ovlnWireCat(w.t); }catch(e){} add({id:'w'+w.d+w.t,d:w.d,c,lg:lgOf(w.t),t:w.t,b:'',ref:w.ref??null,tid:w.tid??null,pr:5}); }
  for(const x of K.w)add({id:'k'+x.i,d:x.d,c:x.c,lg:x.lg||lgOf(x.t),t:x.t,b:x.b||'',ref:x.ref??null,pr:1});
  try{ for(const x of ovlnFeed())add({id:'v'+x.i,d:x.d,c:x.c,lg:x.lg,cl:x.cl,t:x.t,b:'',ref:x.ref??null,pr:x.big?4:2,big:!!x.big}); }catch(e){} /* 12-19 per-league news (95d) */
  out.sort((x,y)=>y.d-x.d||(y.c==='kr')-(x.c==='kr')||y.pr-x.pr); return out.filter(x=>(!f.c||f.c==='all'||x.c===f.c)&&(!f.lg||x.lg===f.lg)); }
