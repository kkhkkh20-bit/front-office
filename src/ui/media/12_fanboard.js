/* ---------- 팬 게시판: 야구 커뮤니티식 글과 댓글 ----------
   글과 댓글은 저장하지 않는다. 사건(기사·트레이드·감독·경기·순위)과 고정 시드로 매번 같은 내용을 만든다. */
/* 우리 팬 분위기: 여론 지수 50 기준 */
/* 지명 반응: 전체 순번과 언론 순위 차이로 스틸·오버드래프트를 가른다.
   12-18 (cafe 냐옹지마): fans also know who is famous. A player with public overseas interest that year (pressOvs: US offer, or stayed after one)
   taken in round 1 draws the 'drStar' bank ("kept him from going abroad"); U-18 national team and showcase invitation widen the reach margin */
const draftFame=(p,y)=>{ const ovs=typeof pressOvs==='function'&&pressOvs(p,y); return {ovs,f:(ovs?2:0)+(p.u18>=y-1?.5:0)+(G.scw&&G.scw.y===y&&(G.scw.ids||[]).includes(p.id)?.5:0)}; };
function draftFan(p){ const d=p.draft; if(!d)return {mood:'mix',bank:'drOk',lines:[]}; /* Overall pick number: rd 0 (founding priority · territorial) is its place among the rd-0 picks; later rounds add the rd-0 picks actually made that year (they took names off the board first) and use that year's draft width instead of a fixed 10. A territorial pick is limited to home-area prospects, so it is never called a reach */
  let r0=0; try{ const D=G.draft; r0=D&&(D.y||G.year)===d.y&&D.picks?D.picks.filter(k=>k.rd===0&&k.pid>0).length:((G.dlog&&G.dlog[d.y])||[]).filter(x=>x.rd===0).length; }catch(e){}
  const n=d.rd===0?Math.max(1,d.no):(d.rd-1)*(d.nt||10)+d.no+r0; const r=p.press||n;
  const F=draftFame(p,d.y??G.year);
  const bank=F.ovs&&d.rd<=1?'drStar':r<=n-6?'drSteal':r>=n+12+F.f*10&&d.rd<=3&&!d.terr?'drReach':'drOk'; const mood=bank==='drSteal'||bank==='drStar'?'pos':bank==='drReach'?'neg':'mix';
  return {bank,mood,n,r,lines:fComments('dr'+p.id,bank,mood,{p:p.name,n,r,pos:posLabel(p)},3,G.user,fanAdj())}; }
const sn=id=>{ const p=G.players[id]; return p?p.name:''; };
/* ---- 글 만들기 ---- */
/* 연승·연패 글 쿨다운(플레이테스트 3: '3연승 실화냐'가 한 시즌에 여러 번): 최근 3주 안에 같은 쪽 3연속이 이미 있었으면 5연속 이상일 때만 다시 올린다 */
function fbStreakCool(me,n,w){ if(n>=5)return false; const gs=(G.games||[]).filter(g=>(g.home===me||g.away===me)&&g.res&&g.day<=G.day&&g.day>G.day-21).sort((a,b)=>a.day-b.day); const prev=gs.slice(0,Math.max(0,gs.length-n)); let run=0,best=0; for(const g of prev){ if((g.res==='승')===w&&g.res!=='무'){ run++; best=Math.max(best,run); } else run=0; } return best>=3; }
function fanThreads(before=Infinity,recordDaily=false){ const T=[]; const me=G.user; const fa=fanAdj();
  const add=(o)=>{ o.views=o.views||Math.floor(200+fRng(o.id+'v')()*(o.hot?9000:2600)); T.push(o); };
  for(const {thread} of galGameEditions(before))add(thread);
  /* 1-2) 포스트시즌 시리즈 결과: 올라갔는지·탈락했는지·업셋인지(정규시즌 연승·연패 글은 정규시즌 중에만) */
  try{ const P=G.ps; if(P&&P.res&&P.resD){ for(const [rd,r] of Object.entries(P.res)){ const d=P.resD[rd]; if(d==null||d<G.cal.open||(r[0]!==me&&r[1]!==me))continue;
      const won=r[0]===me, op=won?r[1]:r[0], R=ROUNDK[rd]||rd; const si=t=>{ const i=(P.seeds||[]).indexOf(t); return i<0?9:i; }; const upset=won&&si(me)>si(op); const champ=won&&rd==='ks';
      const rep=champ&&clubTitleInfo(me,G.year).def; /* 연속 우승(카페 11-28) */ const bank=champ?(rep?'psChampRe':'psChamp'):!won?'psOut':upset?'psUpset':'psAdv';
      add({id:'ps'+G.year+rd,d,cat:'경기',title:champ?(rep?`${clubTitleInfo(me,G.year).streak+1}연패!!! 한국시리즈 ${r[2]}승 ${r[3]}패`:`한국시리즈 우승!!! ${r[2]}승 ${r[3]}패`):!won?`${R} ${r[3]}승 ${r[2]}패 탈락... 올 시즌 총평`:upset?`${R} 업셋! ${tshort(op)} 잡았다 (${r[2]}승 ${r[3]}패)`:`${R} 통과! (${r[2]}승 ${r[3]}패)`,
        body:`${R}: ${tname(r[0])} ${r[2]}승 ${r[3]}패로 승리.`,tid:me,hot:true,cm:fComments('psc'+G.year+rd,bank,won?'pos':'mix',{R,O:tnick(op)},7,me,fa)}); } } }catch(e){ console.error(e); }
  /* 2) 연승·연패: 정규시즌 중에만(시즌이 끝나면 정규시즌 마지막 흐름 이야기를 계속 올리지 않는다) */
  if(period()==='season')try{ const st=streakOf(me)||''; const m=st.match(/(\d+)\s*(연승|연패)/); if(m&&+m[1]>=3&&!fbStreakCool(me,+m[1],m[2]==='연승')){ const w=m[2]==='연승'; const k=`s${G.day}`; const n=m[1]; const TT=w?[`${n}연승 실화냐`,`${n}연승 달린다`,`요즘 우리 팀 왜 이렇게 잘함? ${n}연승`,`${n}연승 기념 글`,`이 기세 언제까지 가냐 (${n}연승)`]:[`${n}연패... 다들 괜찮으세요`,`${n}연패 중 정신 승리 스레드`,`${n}연패, 뭐가 문제냐`,`오늘도 졌다 (${n}연패)`,`${n}연패 끊을 사람 구함`]; const tt=TT[Math.floor(fRng('stt'+G.year+G.day)()*TT.length)]; add({id:'st'+G.day,d:G.day,cat:'잡담',title:tt,body:'',tid:me,cm:fComments('stc'+G.day,w?'wstreak':'lstreak',w?'pos':'neg',{n:m[1]},6,me,fa),hot:true}); } }catch(e){}
  /* 3) 이번 주 순위(정규시즌 중에만) */
  if(period()==='season')try{ const wk=Math.floor(G.day/7); const order=standingsNow(); const rk=order.findIndex(x=>x.tid===me)+1; const gp=(G.sea.rec[me].w+G.sea.rec[me].l);
    if(gp>=10){ const T2=gmTrend(); const weak=T2&&T2.weak?SLOTS_S[T2.weak.k]:'';
      const sp=raceOn(), q=raceEq(me,rk), rt=sp?raceTxt(me,rk):rk+'위', bank=q<=3?'rankTop':q<=6?'rankMid':'rankLow'; /* plan stage 7: league place on the 10-club scale when split */ add({id:'rk'+wk,d:wk*7,cat:'잡담',title:q<=3?`${rt}... 올해 진짜 다르다`:q<=6?`현재 ${rt}, ${sp?'가을야구':'5강'} 가능하냐`:`${rt} 실화냐`,body:'',tid:me,cm:fComments('rkc'+wk,bank,q<=3?'pos':q<=6?'mix':'neg',{n:sp?(raceInfo(me)||{}).rank||rk:rk,pos:weak},6,me,fa)}); } }catch(e){}
  /* 4) 요즘 잘하는·못하는 우리 선수 */
  try{ const wk0=Math.floor(G.day/7); const HC=G.fanHC?.y===G.year?{w:{...G.fanHC.w}}:{w:{}};
    if(!HC.w[wk0]){ const L=playersOf(me).filter(p=>!p.isP&&p.l10&&p.l10.length>=6).map(p=>{ const a=p.l10; const ab=sum(a.map(x=>x[0])),h=sum(a.map(x=>x[1])),bb=sum(a.map(x=>x[3])),xb=sum(a.map(x=>x[5]||0)),sf=sum(a.map(x=>x[6]||0)),hp=sum(a.map(x=>x[7]||0)); return {p,ops:ab?obpOf({ab,h,bb,sf,hbp:hp})+(h+xb)/ab:0}; });
      if(L.length){ const hot=[...L].sort((a,b)=>b.ops-a.ops)[0], cold=[...L].sort((a,b)=>a.ops-b.ops)[0]; HC.w[wk0]={h:hot.ops>=.95?[hot.p.id,+hot.ops.toFixed(3)]:null,c:cold.ops<.55&&cold!==hot?[cold.p.id,+cold.ops.toFixed(3)]:null};
        const ks=Object.keys(HC.w).map(Number).sort((x,y)=>y-x); ks.slice(4).forEach(k=>delete HC.w[k]); } }
    if(recordDaily)G.fanHC={y:G.year,w:HC.w};
    for(const [wk_,e] of Object.entries(HC.w)){ const wk=+wk_; const hp=e.h&&G.players[e.h[0]], cp=e.c&&G.players[e.c[0]];
      if(hp)add({id:'hot'+wk+hp.id,d:wk*7+1,cat:'선수',title:fPick(fRng('ht'+wk),[`${hp.name} 요즘 타석만 기다리게 됨`,`${hp.name} 최근 10경기 OPS ${fmt3(e.h[1])}`,`${hp.name} 연봉 협상 걱정된다 (좋은 의미)`]),body:'',tid:me,ref:hp.id,cm:fComments('hc'+wk+hp.id,hp.foreign?'forGood':'hot','pos',{p:hp.name},5,me,fa)});
      if(cp)add({id:'cold'+wk+cp.id,d:wk*7+1,cat:'선수',title:fPick(fRng('ct'+wk),[`${cp.name} 언제 살아나냐`,`${cp.name} 최근 10경기 OPS ${fmt3(e.c[1])}...`,`${cp.name} 2군 보내야 하지 않나`]),body:'',tid:me,ref:cp.id,cm:fComments('cc'+wk+cp.id,cp.foreign?'forBad':'cold','neg',{p:cp.name},5,me,fa)}); } }catch(e){}
  /* 4-2) 우리 드래프트 총평 */
  try{ const mine=Object.values(G.players).filter(p=>p.team===G.user&&p.draft&&p.draft.y===G.year&&p.draft.rd<=3).sort((a,b)=>a.draft.rd-b.draft.rd||a.draft.no-b.draft.no);
    if(mine.length&&G.cal&&G.day>=G.cal.draft){ const sc=sum(mine.map(p=>{ const n=(p.draft.rd-1)*10+p.draft.no, r=p.press||n; return clamp((n-r)/10+(draftFame(p,p.draft.y??G.year).ovs?1:0),-1.5,1.5); }))/mine.length; const mood=sc>.25?'pos':sc<-.25?'neg':'mix';
      add({id:'dr'+G.year,d:G.cal.draft,cat:'잡담',title:`${G.year} 드래프트 우리 픽 총평: ${mine.slice(0,3).map(p=>p.name).join(', ')}`,body:mine.map(p=>`${p.draft.terr?'1차 지명'/* territorial pick has no round/number label */:(p.draft.rd===0?'우선':p.draft.rd+'R')+' '+p.draft.no+'순위'} ${p.name}(${posLabel(p)}, 언론 ${p.press||'-'}위)`).join(' / '),tid:me,ref:mine[0].id,cm:fComments('drs'+G.year,'drSum',mood,{},6,me,fa)}); } }catch(e){}
  // Keep the old IDs for PR mail and transaction receipts. AI deals appear on
  // the league board and on the two clubs' boards, never in an unrelated club.
  for(const t of (G.trades||[]).slice(-6)){
    if((t.me??me)!==me||t.d>=before||t.d>G.day)continue;
    const q=galDeskTrade(t,false); if(!q)continue;
    const leads=galDeskLog().filter(x=>x.d<=q.d&&q.sides.some(s=>s.tid===x.a&&s.players.some(p=>p.id===x.pid&&p.from===x.b)));
    const post=galDeskDeal(q,leads).thread;
    add({...post,id:post.legacy,tid:me,cat:'오피셜'});
  }
  /* 5-2) 1년 뒤 트레이드 재평가(카페 11-28): 실제 WAR로 다시 본 결과 */
  for(const t of (G.trades||[]).filter(x=>x.re&&(x.me??G.user)===G.user).slice(-4)){ const gets=(t.gi||[]).map(sn).filter(Boolean), gives=(t.go||[]).map(sn).filter(Boolean); if(!gets.length&&!gives.length)continue;
    const g=t.re.g, good=/[AB]/.test(g), bad=/[DF]/.test(g), d=t.re.d??t.d;
    add({id:'tre'+t.d+(t.gi||[]).join('.'),d,cat:'잡담',title:`[재평가] ${t.y} ${gets.join('·')} ↔ ${gives.join('·')} 트레이드 1년 뒤`,body:`데려온 선수 WAR ${t.re.wi.toFixed(1)} · 내준 선수 WAR ${t.re.wo.toFixed(1)} · 당시 평점 ${t.grade||'C'} → 재평가 ${g}`,tid:me,ref:t.gi&&t.gi[0],hot:good||bad,
      cm:fComments('tre'+t.d+gets.join(),'tradeRe',good?'pos':bad?'neg':'mix',{p:gets[0]||'',q:gives[0]||''},6,me,fa)}); }
  /* 7) 리그 소식: 감독·기록·외국인 */
  for(const w of (G.wire||[]).slice(0,60)){
    if(w.k==='감독'){ const text=String(w.t||''); if(!text)continue; const fire=!!w.x?.fire, article={id:'wire:manager:'+w.d+':'+w.tid+':'+text,d:w.d,k:'감독',t:text,b:text,v:0,tid:w.tid??null,ref:null};
      const ours=w.tid===me; add({id:'mg'+w.d+w.tid+(fire?'f':''),d:w.d,cat:'감독',title:fire?`[속보] ${text}`:`${text} 어떻게 봄?`,body:text,tid:w.tid,hot:ours,cm:newsComments(article)}); }
    else if(w.k==='기록'){ const p=w.ref!=null?G.players[w.ref]:null; const nm=p?p.name:(w.t.split(' ')[0]); add({id:'ft'+w.d+w.t.length,d:w.d,cat:'기록',title:`ㄷㄷ ${w.t}`,body:'',tid:p?p.team:null,ref:p?p.id:null,hot:true,cm:fComments('ftc'+w.d+nm,'feat','pos',{p:nm},5,p?p.team:null,0)}); }
    else if(w.k==='영구결번'&&w.x&&w.x.disc&&w.tid!==me){ const x=w.x; add({id:'rdw'+w.d+w.tid+x.n,d:w.d,cat:'기사',title:x.fx?`${w.t}… 외국인 선수 결번`:`${w.t}… WAR ${x.w}로?`,body:x.fx?`${tname(w.tid)}이(가) ${x.y}시즌을 함께한 외국인 선수 ${x.p}(WAR ${x.w})의 ${x.n}번을 구단 재량으로 결번했다.`:`${tname(w.tid)}이(가) 기준(WAR ${x.r})에 못 미친 ${x.p}(${x.y}시즌 WAR ${x.w})의 ${x.n}번을 구단 재량으로 결번했다.`,tid:w.tid,ref:w.ref,cm:retDiscComments('rdw'+w.d+w.tid+x.n,x,w.tid)}); } /* AI discretionary retirement (12-05r) */
    else if(w.k==='외국인'&&w.tid===me){ add({id:'fo'+w.d+w.t.length,d:w.d,cat:'외국인',title:w.t,body:'',tid:me,cm:fComments('foc'+w.d,'forChg','mix',{},4,me,fa)}); } }
  /* 7-2) our discretionary retired numbers (12-05r): skeptical share grows with the WAR gap */
  for(const r of (G.retNos||[]).filter(r=>r&&r.disc&&r.y>=G.year-1)){ const rd={p:r.name,n:r.no,w:r.war,y:r.ys,r:r.rw||retNoRule().war,...(r.fx?{e:r.e}:{})}, low=(r.fx?r.e:r.war/rd.r)<.65;
    add({id:'rd'+r.y+':'+r.no,d:r.d??G.day,cat:'선수',title:low?`${r.name} ${r.no}번 영구결번… 이게 맞냐`:`${r.name} ${r.no}번 구단 지정 영구결번 어떻게 봄?`,body:r.fx?`외국인 선수 · 우리 구단 ${r.ys}시즌 · WAR ${r.war} (시즌 평균 ${(+r.avg||r.war/r.ys).toFixed(1)})`:`우리 구단 ${r.ys}시즌 · WAR ${r.war} (영구결번 기준 WAR ${rd.r})`,tid:me,ref:r.pid??null,hot:low,cm:retDiscComments('rd'+r.y+':'+r.no,rd,me)}); }
  /* 8) 기사와 본문 옆 반응은 같은 엔진 경로를 사용한다. */
  for(const n of (G.news||[]).slice(0,14)){ if(n.d>=before)continue; const c=newsContext(n);
    add({id:'n'+(n.id??('legacy:'+newsContextStamp(n))),d:n.d,cat:'기사',title:`[${n.o||'기사'}] ${n.t}`,body:n.b||'',tid:c.tid,ref:n.ref,nid:n.id,cm:newsComments(n)}); }
  /* 9) 여론 투표 글(cafe 11-28, 81b_fan_polls): 2주마다 하나, 여론 정리로 끝난다 */
  try{ for(const t of fanPolls(recordDaily))add(t); }catch(e){ console.error(e); }
  /* 10) 썰 글(cafe 12-05k, 81c_fan_leaks): 공식 발표 전 카더라. 나중에 맞았는지 본문에 붙는다 */
  try{ for(const t of fanLeaks(recordDaily))add(t); }catch(e){ console.error(e); }
  const seen=new Set(); return T.filter(t=>{ if(t.d>=before||seen.has(t.id))return false; seen.add(t.id); return true; }).sort((a,b)=>b.d-a.d||(b.hot?1:0)-(a.hot?1:0)).slice(0,40); }
/* 최근 우리 트레이드 반응 두 줄 (트레이드 성사 도장에 붙인다) */
function tradeFanLines(){ const t=(G.trades||[])[G.trades.length-1]; if(!t)return []; const th=fanThreads().find(x=>x.id==='tr'+t.d+(t.gi||[]).join('.')); return th?th.cm.filter(c=>!c.re).slice(0,3):[]; }
function gameFanLines(g){ if(!g||g.day>=fanBefore())return []; const th=galGameStory(g)?.thread; return th?th.cm.filter(c=>!c.re).slice(0,2):[]; }
/* ---- 화면 ---- */
const FCAT={썰:'lk',여론:'pl',경기:'',트레이드:'tr',오피셜:'of',감독:'mg',선수:'pl',기록:'ft',외국인:'fo',잡담:'',기사:'nw'};
/* Match only posts whose template has one subject. In trades, games and
   multi-player polls ref can be just the first of several players. */
function fanThreadLink(t){
  if(t?.blind)return text=>esc(galClean(text));
  if(t?.ref==null||!(t.desk&&t.desk!=='trade')&&!/^(?:poll\d+(?:fa|pros)|(?:hot|cold)\d+)$/.test(t.fb||t.id))return lk;
  const subject=G.players[t.ref];
  if(!subject||subject.id!==t.ref)return lk;
  const context={...linkMap(),subject};
  return text=>linkify(esc(lgTxt(text)),false,context);
}
/* Fan mail can outlive the four polls kept on the board. A stored FA poll
   body has an exact player marker, while its title intentionally has none. */
function fanMailThread(m){
  if(!m.fth||G.unemp||(m.ctx?.tid!=null&&m.ctx.tid!==G.user))return null;
  try{ return fanThreads().find(t=>t.id===m.fth)||null; }catch(e){ return null; }
}
function fanMailLink(m,t){
  if(t)return fanThreadLink(t);
  if(!/^poll\d+fa$/.test(m.fth))return lk;
  const marks=[...new Set((m.body||'').match(/\u2063[\u200b\u200c]+\u2064/g))];
  if(marks.length!==1)return lk;
  const p=G.players[pnmId(marks[0])];
  return p&&p.name&&m.body.includes(pidName(p))?fanThreadLink({id:m.fth,ref:p.id}):lk;
}
function fanCommentsHTML(comments,link=lk,d=G.day){ return comments.map(c=>fanCommentH(c,link,d)).join(''); }
function fanCommentH(c,link,d){
  const persona=c.gonik==='tip'?'썰쟁이':c.club?c.club+' 팬':c.gonik?(GAL_P.find(x=>x[0]===c.gonik)||[])[1]||'고닉':'';
  const stamp=d!=null&&(d<G.day||!Number.isFinite(c.ago))?dsh(Math.max(0,d)):c.ago===0?'방금':c.ago<60?c.ago+'분 전':Math.floor(c.ago/60)+'시간 전';
  const to=c.re&&c.to?`<span class="fan-to">${esc(c.to)}에게</span>`:'';
  const anchor=Number.isInteger(c.half)?` data-half="${c.half}" tabindex="-1"`:'';
  const links=c.jump?.halves?.map(h=>`<button type="button" class="btn" data-a="galMoment" data-v="${h}|${esc(c.jump.bul)}">${galInnLabel(h)} 불판 ›</button>`).join('')||'';
  return `<div${anchor} class="fcm${c.best?' best':''}${c.re?' re':''}"><div class="fcm-h">${c.re?'<i class="fre">└</i>':''}${c.best?'<i class="fbest">베스트</i>':''}${c.inn?`<i class="gal-inn">${esc(c.inn)}</i>`:''}${c.tid!=null&&G.teams[c.tid]?badge(c.tid,12):''}<b>${esc(c.nick)}</b>${c.author?'<i class="gal-gnk">글쓴이</i>':''}${persona&&(!c.author||c.club)?`<i class="gal-gnk">${esc(persona)}</i>`:''}<span>${stamp}</span><em>추천 ${c.like}${c.dis?` · 비추 ${c.dis}`:''}</em></div>${to}<p>${link(c.t)}</p>${links?`<div class="gal-related">${links}</div>`:''}</div>`;
}
/* Suppress calculated results until the last play becomes public. Keep the league's
   ordinary feed and the club's saved articles intact. */
function fanBefore(){return typeof spoilG==='function'?spoilG()?.day??Infinity:Infinity;}
function fanClubArticles(){
  const before=fanBefore();
  const desk=galDeskFeed(before).map(x=>x.article).filter(n=>n.clubs.includes(G.user));
  return [...desk,...galGameEditions(before).map(x=>x.article),...(G.news||[]).filter(n=>!n.oth&&n.d<before)].sort((a,b)=>b.d-a.d);
}
function fanLeagueFeed(filter={}){
  const before=fanBefore(), all=!filter.c||filter.c==='all'||filter.c==='team';
  const desk=galDeskFeed(before).map(x=>x.article).filter(n=>
    (all||filter.c==='desk'||filter.c===n.c)&&(filter.tid==null||n.clubs.includes(filter.tid)));
  if(filter.c==='desk')return desk;
  const feed=kbnFeed(filter).filter(n=>n.d<before);
  const recaps=all||filter.c==='game'?galGameEditions(before).map(x=>x.article).filter(n=>filter.tid==null||n.tid===filter.tid||n.op===filter.tid):[];
  return [...recaps,...desk,...feed].sort((a,b)=>b.d-a.d);
}
function fanArticleId(n){return n.id??('legacy:'+newsContextStamp(n));}
function fanNewsControls(n,compact=false){
  const id=fanArticleId(n), open=!!UI.nco?.[id], desk=n.src==='desk';
  const preview=!compact||n.src==='recap'||desk, cs=open||preview?newsComments(n):null;
  const link=desk?fanThreadLink(n):lk;
  const nav=desk?galDeskNewsNav(n,open):n.postId?`<button class="tc-i" data-a="galHub" data-v="${esc(n.postId)}">갤러리 후기</button><button class="tc-i" data-a="galHub" data-v="${esc(n.bul)}">불판</button>`:'';
  return `<div class="fan-news-actions"><button class="ncm-b" data-a="nco" data-v="${esc(String(id))}" aria-expanded="${open}">댓글${cs?' '+cs.length:''}${open?' 접기':cs?'':' 보기'}</button>${nav}</div>${open?`<div class="fcms">${fanCommentsHTML(cs,link,n.d)}</div>`:preview&&cs?.length?`<p class="ncm1"><b>${esc(cs[0].nick)}</b> ${link(cs[0].t)}</p>`:''}`;
}
function fanFeedControls(x){
  // Use the publication snapshot for every original article. Wire items get their own stable key.
  const n=x.src==='n'?(G.news||[]).find(n=>'n'+n.id===x.id&&n.t===x.t):null;
  if(n||x.src==='recap'||x.src==='desk')return fanNewsControls(n||x,true);
  return fanNewsControls({...x,id:'feed:'+newsContextStamp(x),k:x.k||KBN_CL[x.c]||'소식'},true);
}
function fanBoard(){ const L=fanThreads(); const f=UI.fbf||'all'; const cats=['all','경기','트레이드','감독','선수','여론','썰','기사'];
  const pass=t=>f==='all'||(f==='트레이드'?(t.cat==='트레이드'||t.cat==='오피셜'):f==='선수'?(t.cat==='선수'||t.cat==='외국인'||t.cat==='기록'):t.cat===f);
  const R=L.filter(pass); const open=UI.fbo;
  const row=t=>{ const o=open===t.id, link=o?fanThreadLink(t):lk; const best=t.cm.filter(c=>c.best).length; return `<div class="fth${o?' open':''}"><button class="fth-h" data-a="fbo" data-v="${esc(t.id)}"><span class="fcat ${FCAT[t.cat]||''}">${t.cat}</span><span class="fth-t"><b>${lk(t.title)}</b> <i class="fcn">[${t.cm.length}]</i>${t.hot?'<i class="fhot">인기</i>':''}${t.leak&&t.leak.res?`<i class="fleak ${t.leak.res}">${t.leak.res==='hit'?'썰 적중':'빗나감'}</i>`:''}</span><span class="fth-m">${t.tid!=null?badge(t.tid,12):''}${esc(fNick(fRng(t.id+'w'),t.tid))} · ${(()=>{ const d=Math.max(0,t.d), y=dobj(d).y; return y!==G.year?`${y}년 ${dsh(d)}`:dsh(d); })()} · 조회 ${t.views.toLocaleString()} · 추천 ${Math.floor(t.views/40)}</span></button>
      ${o?`<div class="fth-b">${t.body?`<p class="fbody">${link(t.body)}</p>`:''}${t.ref!=null&&G.players[t.ref]?`<button class="tc-i" data-a="player" data-v="${t.ref}">${esc(G.players[t.ref].name)} 카드</button>`:''}<div class="fcms">${fanCommentsHTML(t.cm,link)}</div>${t.poll?fpollBox(t.poll,link):''}</div>`:''}</div>`; };
  return `<section class="card"><div class="row between"><h2 class="sec">팬 게시판</h2><span class="small muted">팬 여론 ${Math.round(G.pr?G.pr.fan:50)} · 글을 누르면 댓글</span></div>
    <div class="chips">${cats.map(k=>`<button data-a="fbf" data-v="${k}" class="${f===k?'on':''}">${k==='all'?'전체':k}</button>`).join('')}</div>
    ${R.length?`<div class="fboard">${R.map(row).join('')}</div>`:'<p class="small muted">아직 글이 없습니다. 경기가 시작되면 팬들이 글을 올립니다.</p>'}
    <p class="small muted">팬 게시판은 경기·트레이드·감독 선임·선수 성적·기사를 보고 팬들이 남기는 반응입니다. '썰'은 공식 발표 전에 도는 소문이라 틀릴 수도 있습니다. 팬 여론이 높을수록 우리 구단에 너그럽습니다.</p></section>`; }
/* 여론 정리 box at the end of a poll thread: bars + summary line */
function fpollBox(P,link=lk){ return `<div class="fpoll"><span class="eyebrow">여론 정리</span>${(P.bars||[]).map(([l,v,id])=>`<div class="fpoll-r"><span class="fpoll-l">${id!=null&&G.players[id]?`<button class="lnk" data-a="player" data-v="${esc(String(id))}">${esc(l)}</button>`:esc(l)}</span><span class="fpoll-b"><i style="width:${clamp(+v||0,0,100)}%"></i></span><b class="num">${v}%</b></div>`).join('')}<p class="small">${link(P.sum)}</p></div>`; }
function fanLinesHtml(L,title){ return L.length?`<div class="fanl"><span class="eyebrow">${title||'팬 반응'}</span>${L.map(c=>`<p><b>${esc(c.nick)}</b> ${lk(c.t)} <em>추천 ${c.like}</em></p>`).join('')}</div>`:''; }

