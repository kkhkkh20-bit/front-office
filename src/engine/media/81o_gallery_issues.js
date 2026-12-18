/* ===== 야구 갤러리: 오늘의 이슈 (owner 12-17: "글이 무슨 말 하는지 모르겠음. 중심도 없고 말투만 갤러리 말투") =====
   Each day the board picks 2-4 real issues from state (FA signings, trades, wire news, injuries, results, streaks,
   standings moves, hot/cold hitters; off-season: payroll, salaries, veterans, rookies, last season, FA pool).
   Most baseball posts argue one of them with a named player/club, a number, and one stance (pro/con/analysis/joke).
   Comments answer the post's claim; a rival fan only joins when his club is part of the issue.
   Read-only: picks use galRng (withRng(rngHash('gal',...))), never the main R(); nothing is stored in G. */
const GALI_STANCE=['pro','con','ana','joke'];
const galiJ=(w,a,b)=>{ w=String(w); const c=w.charCodeAt(w.length-1); const j=c>=0xAC00&&c<=0xD7A3?(c-0xAC00)%28:0; return w+(j?a:b); }; /* 받침 조사 */
const galiNum=v=>Math.round(v*10)/10;
const galiHash=s=>{ let h=0; for(const c of String(s))h=(h*31+c.charCodeAt(0))%9973; return h; };
/* 같은 상태 안에서는 후보를 한 번만 계산한다(보드·날짜마다 다시 부르므로). 상태 지문이 바뀌면 버린다 */
let _galiM=null;
function galiMemo(key,f){ const tl=(G.sea&&G.sea.tl)||[], w=(G.wire||[])[0], k=[G.day,G.year,G.user,(G.wire||[]).length,w?w.d+':'+w.t:'',(G.lgTrades||[]).length,((G.fa&&G.fa.results)||[]).length,tl.reduce((a,x)=>a+(x?x.length:0),0),(G.games||[]).length&&G.games[0].gid].join('|');
  if(!_galiM||_galiM.G!==G||_galiM.k!==k)_galiM={G,k,m:new Map()}; const m=_galiM.m; if(!m.has(key))m.set(key,f()); return m.get(key); }
function galiTeams(){ return (G.teams||[]).map(t=>t.id).filter(t=>team(t)); }
function galiLive(p){ return p&&!p.retired&&!p.prospect&&p.team!=null&&team(p.team); }
/* 선수 사실: 이름 · 나이 · 포지션 · 성적(올해 표본이 차면 올해, 아니면 작년) 또는 연봉 */
function galiP(p){ if(!p)return {};
  const y=G.year; let h=null, yl='';
  try{ const a=seasonTotal(p,y,'1군'); if(a&&(p.isP?a.outs>=24:a.pa>=30)){ h=a; yl=period()==='season'?'올해':y+' 시즌'; } }catch(e){}
  if(!h)try{ const b=seasonTotal(p,y-1,'1군'); if(b&&(p.isP?b.outs>=24:b.pa>=30)){ h=b; yl=(y-1)+' 시즌'; } }catch(e){}
  let S='', W=null; if(h){ try{ S=yl+' '+statLine(h,p); W=warOf(h,p); }catch(e){ S=''; } }
  return {P:p.name,A:p.age,POS:posLabel(p)||(p.isP?'투수':'야수'),S,SAL:money(p.sal||0),WAR:W!=null?galiNum(W).toFixed(1):''}; }
/* 팀 기록: G.sea.tl 행 [승패부호, 득, 실, 홈, 상대, 날짜] 중 d까지 */
function galiRec(tid,d){ let w=0,l=0,t=0; for(const x of galTl(tid)){ if(x[5]>d)break; if(x[0]>0)w++; else if(x[0]<0)l++; else t++; } return {w,l,t}; }
/* team context for club news without a player: last real season rank, else this season, else payroll */
function galiTeamCtx(tid,d){ const r=galiRec(tid,d); if(r.w+r.l>=10){ const k=galiRank(tid,d); return `올해 ${k.rk}위 (${galiRecS(r)})`; }
  const h=(G.history||[]).filter(x=>x&&x.order&&x.order.some(o=>(o.w||0)+(o.l||0)>0)).slice(-1)[0], o=h&&h.order.find(o=>(o.tid??o)===tid);
  if(o)return `${h.y} 시즌 ${h.order.indexOf(o)+1}위 (${o.w||0}승 ${o.l||0}패)`; return `연봉 총액 ${money(galiPay(tid))}`; }
function galiRecS(r){ return `${r.w}승 ${r.l}패${r.t?' '+r.t+'무':''}`; }
function galiGroup(tid){ const T=galiTeams(); try{ if(typeof raceOn==='function'&&raceOn()&&typeof lg2Of==='function')return T.filter(x=>lg2Of(x)===lg2Of(tid)); }catch(e){} return T; }
function galiRank(tid,d){ const L=galiGroup(tid).map(x=>({x,r:galiRec(x,d)})).map(o=>({...o,p:o.r.w+o.r.l?o.r.w/(o.r.w+o.r.l):.5})).sort((a,b)=>b.p-a.p||b.r.w-a.r.w||a.x-b.x);
  const i=L.findIndex(o=>o.x===tid), top=L[0]; return {rk:i+1,n:L.length,gb:i>0?((top.r.w-L[i].r.w)+(L[i].r.l-top.r.l))/2:0,next:L[1]?L[1].x:null,top:top.x,gp:L[i].r.w+L[i].r.l}; }
function galiStreak(tid,d){ const L=galTl(tid).filter(x=>x[5]<=d); if(!L.length)return {n:0,d0:null}; const s=Math.sign(L[L.length-1][0]); if(!s)return {n:0,d0:null}; let n=0; for(let i=L.length-1;i>=0&&Math.sign(L[i][0])===s;i--)n++; return {n:s*n,d0:L[L.length-1][5]}; }
function galiPay(tid){ return galiMemo('pay'+tid,()=>galiPay0(tid)); }
function galiPay0(tid){ let s=0; for(const p of playersOf(tid))if(!p.retired&&!p.prospect)s+=p.sal||0; return s; }
const galiShort=(s,tid)=>{ s=galClean(s).split(/[.。]\s/)[0].replace(/[.。]$/,''); if(tid!=null&&team(tid))for(const n of [tname(tid),tshort(tid),tnick(tid)])if(n&&s.startsWith(n)){ s=s.slice(n.length).replace(/^(이\(가\)|은\(는\)|,)?\s*/,''); break; }
  if(s.length<=28)return s; const cut=s.lastIndexOf(' ',27); return s.slice(0,cut>12?cut:27); };
const galiFull=s=>{ s=galClean(s).trim(); return /[.!?…"]$/.test(s)?s:s+'.'; };
const GALI_WIRE={감독:62,단장:50,외국인:46,은퇴:48,영구결번:44,기록:52,해외:44,방출:34,징계:50,계약:52,드래프트:36,이적:40,트레이드:40,FA:38,포스트시즌:46};

/* 후보: {id,k,d0,tids,pid,sc,f,label} — 날짜 d에 이미 일어난 일만 */
function galIssueCands(d,club){ const L=galiMemo('c'+d,()=>galIssueCands0(d)); return club==null?L:L.filter(o=>o.tids.includes(club)); }
function galIssueCands0(d){ const club=null;
  const C=[], T=galiTeams(); if(!T.length)return C;
  const add=o=>{ if(!o||!o.tids.length||!o.tids.every(t=>team(t)))return; if(club!=null&&!o.tids.includes(club))return; o.f.K=o.f.K||o.label; C.push(o); };
  const c=G.cal||{}, seas=c.open!=null&&d>=c.open&&d<=c.end, seen=new Set();
  /* FA 계약 */
  for(const r of ((G.fa&&G.fa.results)||[])){ if(r.day==null||r.day>d||r.day<d-4||r.to==null)continue; const p=G.players[r.id]; if(!p||!team(r.to))continue;
    const stay=r.from===r.to, f={...galiP(p),T:tnick(r.to),F:r.from!=null&&team(r.from)?tnick(r.from):'원소속팀',M:money(r.annual||0),Y:r.years||1,TOT:money((r.annual||0)*(r.years||1))};
    f.K=`${f.Y}년 총 ${f.TOT}`; seen.add('p'+r.id);
    add({id:'fa'+r.id+':'+r.day,k:stay?'stay':'fa',d0:r.day,tids:stay||r.from==null||!team(r.from)?[r.to]:[r.to,r.from],pid:r.id,sc:56+Math.min(36,(r.annual||0)/35),f,label:`${p.name} ${stay?'잔류':'FA 이적'} (${f.T}, ${f.K})`}); }
  /* 트레이드 */
  for(const x of (G.lgTrades||[])){ if(x.d==null||x.d>d||x.d<d-4||!team(x.a)||!team(x.b))continue; const pa=G.players[(x.ag||[])[0]], pb=G.players[(x.bg||[])[0]]; if(!pa)continue;
    const fa=galiP(pa), fb=pb?galiP(pb):{}; seen.add('p'+pa.id); if(pb)seen.add('p'+pb.id);
    const f={T:tnick(x.a),O:tnick(x.b),P:fa.P,A:fa.A,POS:fa.POS,S:fa.S,Q:fb.P||(x.bn||[])[0]||'',QA:fb.A||'',QS:fb.S||'',PA:(x.an||[]).join('·'),PB:(x.bn||[]).join('·')};
    f.K=`${f.T} ${f.PA} ↔ ${f.O} ${f.PB}`;
    add({id:'tr'+x.d+':'+x.a+':'+x.b+':'+pa.id,k:'trade',d0:x.d,tids:[x.a,x.b],pid:pa.id,sc:60+4*((x.an||[]).length+(x.bn||[]).length),f,label:`${f.T}·${f.O} 트레이드 (${galiShort(f.PA)} ↔ ${galiShort(f.PB)})`}); }
  /* 와이어 뉴스 */
  for(const w of (G.wire||[]).slice(0,80)){ const base=GALI_WIRE[w.k]; if(!base||w.d==null||w.d>d||w.d<d-3)continue; let p=w.ref!=null?G.players[w.ref]:null; if(!p&&w.tid!=null&&team(w.tid))p=playersOf(w.tid).find(q=>q.name&&q.name.length>=2&&String(w.t).includes(q.name))||null; if(p&&seen.has('p'+p.id))continue;
    if((w.k==='FA'||w.k==='트레이드')&&!p)continue; const tid=w.tid!=null&&team(w.tid)?w.tid:p&&galiLive(p)?p.team:null; if(tid==null)continue; if(p)seen.add('p'+p.id);
    const f={...(p?galiP(p):{}),T:tnick(tid),H:galiShort(w.t,tid),HF:galiFull(w.t),NK:w.k}; f.K=f.H; if(!p){ f.P=f.T; f.S=galiTeamCtx(tid,d); } else if(!f.S)f.S=[f.A&&f.A+'세',f.POS,f.SAL&&'연봉 '+f.SAL].filter(Boolean).join(', ');
    add({id:'w'+w.d+':'+w.k+':'+tid+':'+(w.ref??String(w.t).length),k:['기록','포스트시즌'].includes(w.k)?'feat':['은퇴','영구결번'].includes(w.k)&&p?'bye':/논란|갈등|태업|결장|귀국|방출|징계|경질|결별|불발|무산|사과|부상|향수병/.test(w.t)?'trouble':'news',d0:w.d,tids:[tid],pid:p?p.id:null,sc:base,f,label:tnick(tid)+' '+galiShort(w.t,tid)}); }
  /* 부상 (2주 이상) */
  for(const tid of T)for(const p of playersOf(tid)){ if(seen.has('p'+p.id))continue; for(const h of (p.injHist||[]).slice(-2)){ if(h.d==null||h.d>d||h.d<d-3||!(h.days>=14))continue;
    let nm='부상'; try{ nm=injName(h.k)||nm; }catch(e){} const f={...galiP(p),T:tnick(tid),N:h.days>=60?Math.round(h.days/30)+'개월':h.days+'일',INJ:nm}; f.K=`${f.INJ} ${f.N} 이탈`;
    let war=0; try{ const sh=seasonTotal(p,G.year,'1군'); war=sh?warOf(sh,p):0; }catch(e){}
    add({id:'inj'+p.id+':'+h.d,k:'inj',d0:h.d,tids:[tid],pid:p.id,sc:24+Math.min(16,h.days/5)+Math.min(22,Math.max(war*6,(p.sal||0)/30)),f,label:`${p.name} ${f.K}`}); seen.add('p'+p.id); } }
  if(seas){
    /* 경기 결과: 어제·오늘 가장 큰 점수 차, 완봉, 하위 팀의 반란 */
    let gd=null; for(const tid of T)for(const x of galTl(tid))if(x[5]<=d&&x[5]>=d-1&&(gd==null||x[5]>gd))gd=x[5];
    if(gd!=null){ let best=null; for(const tid of T)for(const x of galTl(tid)){ if(x[5]!==gd||!(x[0]>0)||!team(x[4]))continue; const m=x[1]-x[2], rw=galiRank(tid,gd-1), rl=galiRank(x[4],gd-1);
        const up=rw.gp>=8&&rl.gp>=8&&rw.rk-rl.rk>=4, sc=32+m*3+(x[2]===0?8:0)+(up?12:0); if(!best||sc>best.sc)best={tid,x,m,sc,up}; }
      if(best){ const {tid,x}=best, o=x[4], f={W:tnick(tid),L:tnick(o),T:tnick(tid),O:tnick(o),SC:`${x[1]}:${x[2]}`,SCL:`${x[2]}:${x[1]}`,RS:x[1],RA:x[2],MG:best.m,RW:galiRecS(galiRec(tid,gd)),RL:galiRecS(galiRec(o,gd)),RK:galiRank(tid,gd).rk,RKL:galiRank(o,gd).rk};
        f.K=`${f.W} ${f.SC} ${f.L}`; add({id:'g'+gd+':'+tid+':'+o,k:best.up?'upset':x[2]===0?'shut':best.m>=6?'rout':'game',d0:gd,tids:[tid,o],pid:null,sc:best.sc,f,label:`${f.W} ${f.SC} ${f.L}`}); } }
    for(const tid of T){ const s=galiStreak(tid,d); if(Math.abs(s.n)<4||s.d0<d-1)continue; const r=galiRec(tid,d), rk=galiRank(tid,d), f={T:tnick(tid),N:Math.abs(s.n),RC:galiRecS(r),RK:rk.rk,GB:rk.gb};
      f.K=`${f.N}연${s.n>0?'승':'패'}, ${f.RC}`; add({id:'st'+tid+':'+s.d0,k:s.n>0?'wst':'lst',d0:s.d0,tids:[tid],pid:null,sc:30+6*Math.min(9,Math.abs(s.n)),f,label:`${f.T} ${f.N}연${s.n>0?'승':'패'}`}); }
    /* 순위: 1주 사이 크게 움직인 팀 · 선두 */
    let mv=null; for(const tid of T){ const a=galiRank(tid,d-7), b=galiRank(tid,d); if(b.gp<10)continue; const ch=a.rk-b.rk; if(Math.abs(ch)>=3&&(!mv||Math.abs(ch)>Math.abs(mv.ch)))mv={tid,ch,a,b}; }
    if(mv){ const f={T:tnick(mv.tid),R0:mv.a.rk,R1:mv.b.rk,RC:galiRecS(galiRec(mv.tid,d)),GB:mv.b.gb}; f.K=`${f.R0}위 → ${f.R1}위 (${f.RC})`;
      add({id:'mv'+mv.tid+':'+Math.floor(d/7),k:mv.ch>0?'up':'down',d0:d,tids:[mv.tid],pid:null,sc:30+5*Math.abs(mv.ch),f,label:`${f.T} 일주일 새 ${f.R0}위 → ${f.R1}위`}); }
    const lead=T.map(t=>({t,r:galiRank(t,d)})).filter(o=>o.r.rk===1&&o.r.gp>=6);
    for(const o of lead.slice(0,1)){ const nx=o.r.next, gb=nx!=null?galiRank(nx,d).gb:0, f={T:tnick(o.t),O:nx!=null?tnick(nx):'',RC:galiRecS(galiRec(o.t,d)),GB:gb}; f.K=`${f.RC}, 2위 ${f.O}${galiJ(f.O,'과','와')} ${gb}경기 차`;
      add({id:'ld'+o.t+':'+Math.floor(d/4),k:'lead',d0:d,tids:nx!=null?[o.t,nx]:[o.t],pid:null,sc:22+Math.min(16,gb*2),f,label:`선두 ${f.T} (${f.K})`}); }
    /* 최근 10경기 타격: 리그 최고 · 고액 연봉자 부진 (오늘 기준 l10) */
    if(d>=G.day-1){ let hot=null, cold=null; for(const tid of T){ const hc=galiMemo('hc'+tid,()=>galHotCold(tid)); if(hc.hot&&(!hot||hc.hot.ops>hot.ops))hot={...hc.hot,tid}; if(hc.cold&&(hc.cold.p.sal||0)>=150&&(!cold||(hc.cold.p.sal||0)>(cold.p.sal||0)))cold={...hc.cold,tid}; }
      if(hot&&hot.ops>=1.05){ const f={...galiP(hot.p),T:tnick(hot.tid),O10:fmt3(hot.ops)}; f.K=`최근 10경기 OPS ${f.O10}`; add({id:'hot'+hot.p.id+':'+Math.floor(d/5),k:'hot',d0:d,tids:[hot.tid],pid:hot.p.id,sc:28+Math.min(18,(hot.ops-1)*40),f,label:`${f.P} ${f.K}`}); }
      if(cold){ const f={...galiP(cold.p),T:tnick(cold.tid),O10:fmt3(cold.ops)}; f.K=`연봉 ${f.SAL}에 최근 10경기 OPS ${f.O10}`; add({id:'cold'+cold.p.id+':'+Math.floor(d/5),k:'cold',d0:d,tids:[cold.tid],pid:cold.p.id,sc:32,f,label:`${f.P} ${f.K}`}); } }
  }
  return C; }

/* 사건이 모자라는 날(비시즌·휴식일): 지금 로스터·연봉·작년 순위로 이야깃거리 */
function galIssueFallbacks(d,club){ return galiMemo('f'+d+':'+club,()=>galIssueFallbacks0(d,club)); }
/* QC 12-18: draft year is not the join year (a 2027 pick joins in 2028): say 입단 from joinY, else 지명 from the draft */
function galiJoin(p){ if(p.joinY!=null)return p.joinY+(p.joinY>G.year?'년 입단 예정':'년 입단'); if(p.draft&&p.draft.y)return p.draft.y+'년 지명'; return '입단 '+Math.max(1,(p.svc||0)+1)+'년 차'; }
function galIssueFallbacks0(d,club){
  const C=[], T=galiTeams(); if(!T.length)return C; const c=G.cal||{}, seas=c.open!=null&&d>=c.open&&d<=c.end, off=!seas, wk=Math.floor(d/7);
  const add=o=>{ if(club!=null&&!o.tids.includes(club))return; C.push(o); };
  const live=(club!=null?[club]:T).flatMap(t=>playersOf(t).filter(p=>!p.retired&&!p.prospect));
  /* 연봉 총액 */
  const pay=T.map(t=>({t,s:galiPay(t)})).sort((a,b)=>b.s-a.s||a.t-b.t);
  if(pay.length>1&&pay[0].s>0){ const hi=pay[0], lo=pay[pay.length-1], me=club!=null?pay.find(o=>o.t===club):null, rk=me?pay.indexOf(me)+1:0;
    const f={T:tnick(me?me.t:hi.t),M:money(me?me.s:hi.s),O:tnick(lo.t),M2:money(lo.s),X:lo.s>0?galiNum(hi.s/lo.s).toFixed(1):'-',RK:rk||1,N:pay.length};
    f.K=me?`연봉 총액 ${f.M}, ${f.N}개 구단 중 ${f.RK}위`:`연봉 총액 1위 ${f.T} ${f.M}, 최하위 ${f.O} ${f.M2}`;
    add({id:'pay'+(me?me.t:hi.t)+':'+wk,k:'pay',d0:d,tids:me?[me.t]:[hi.t,lo.t],pid:null,sc:off?20:12,f,label:me?`${f.T} 연봉 총액 ${f.RK}위 (${f.M})`:`연봉 총액 ${f.T} ${f.M} vs ${f.O} ${f.M2}`}); }
  /* 고액 연봉자 · 베테랑 · 막내 (날마다 돌아가며) */
  const rich=[...live].sort((a,b)=>(b.sal||0)-(a.sal||0)||a.id-b.id).slice(0,12);
  if(rich.length){ const p=rich[d%rich.length], f={...galiP(p),T:tnick(p.team)}; f.K=`${f.A}세 연봉 ${f.SAL}`; add({id:'star'+p.id+':'+d,k:'star',d0:d,tids:[p.team],pid:p.id,sc:off?19:10,f,label:`${p.name} (${f.T}, ${f.K})`}); }
  const vets=live.filter(p=>p.age>=35&&(p.sal||0)>=50).sort((a,b)=>b.age-a.age||(b.sal||0)-(a.sal||0));
  if(vets.length){ const p=vets[(d>>1)%vets.length], f={...galiP(p),T:tnick(p.team)}; f.K=`${f.A}세, 연봉 ${f.SAL}`; add({id:'vet'+p.id+':'+(d>>1),k:'vet',d0:d,tids:[p.team],pid:p.id,sc:off?18:9,f,label:`${p.name} ${f.A}세 시즌 (${f.T})`}); }
  const kids=live.filter(p=>p.age<=22).sort((a,b)=>(b.pot||0)-(a.pot||0)||a.age-b.age||a.id-b.id).slice(0,10);
  if(kids.length){ const p=kids[(d*3)%kids.length], f={...galiP(p),T:tnick(p.team),DY:galiJoin(p)}; f.K=`${f.A}세 ${f.POS}, ${f.DY}`;
    add({id:'kid'+p.id+':'+d,k:'kid',d0:d,tids:[p.team],pid:p.id,sc:off?17:8,f,label:`${f.T} 유망주 ${p.name} (${f.K})`}); }
  /* 지난 시즌 (실제 기록이 있을 때) */
  const h=(G.history||[]).filter(x=>x&&x.order&&x.order.length&&x.order.some(o=>(o.w||0)+(o.l||0)>0)).slice(-1)[0];
  /* QC 12-18: only the stored series result (h.champ) makes a champion post; a club board writes its own real finish */
  if(h&&off){ const ord=h.order.map(o=>o.tid??o).filter(t=>team(t)), ch=h.champ!=null&&team(h.champ)?h.champ:null, ru=h.runner!=null&&team(h.runner)?h.runner:null, last=ord[ord.length-1];
    const row=t=>h.order.find(o=>(o.tid??o)===t)||{}, rec=o=>`${o.w||0}승 ${o.l||0}패`, rl=row(last), me=club!=null?h.order.find(o=>(o.tid??o)===club):null;
    if(me){ const rk=ord.indexOf(club)+1, won=club===ch, f={T:tnick(club),Y:h.y,RC:rec(me),O:tnick(last),RL:rec(rl),RK:rk};
      f.K=won?`${f.Y} 우승 (정규시즌 ${rk}위, ${f.RC})`:`${f.Y} ${rk===1?'정규시즌':'시즌'} ${rk}위${club===ru?', 한국시리즈 준우승':''} (${f.RC})`;
      add({id:'lsea'+h.y+':'+club,k:won?'champ':'lsea',d0:d,tids:[club],pid:null,sc:21,f,label:`${f.T} ${f.K}`}); }
    else if(club==null&&ch!=null){ const f={T:tnick(ch),Y:h.y,RC:rec(row(ch)),O:tnick(last),RL:rec(rl),RK:ord.indexOf(ch)+1}; f.K=`${f.Y} 우승 ${f.T}, 꼴찌 ${f.O} (${f.RL})`;
      add({id:'lsea'+h.y+':'+ch,k:'champ',d0:d,tids:ch===last?[ch]:[ch,last],pid:null,sc:21,f,label:`${f.Y} 우승 ${f.T} 올해도?`}); } }
  /* FA 시장에 남은 최대어 */
  /* QC 12-18: a market FA has no team (02_offseason clears it); his board and wording follow his former club (faFrom) */
  if(G.fa&&G.fa.open&&!G.fa.closed){ const pool=(G.fa.pool||[]).map(id=>G.players[id]).filter(p=>p&&!p.retired&&p.team==null).sort((a,b)=>(b.ask0||b.sal||0)-(a.ask0||a.sal||0));
    const p=pool[0], fc=p&&p.faFrom!=null&&team(p.faFrom)?p.faFrom:null; if(fc!=null){ const f={...galiP(p),T:tnick(fc),F:tnick(fc),N:pool.length}; f.K=`FA 미계약 ${f.N}명 중 최대어`; add({id:'pool'+p.id+':'+d,k:'pool',d0:d,tids:[fc],pid:p.id,sc:30,f,label:`FA 최대어 ${p.name}(원소속 ${f.F}) 아직 미계약`}); } }
  /* 시즌 중: 선두 경쟁은 늘 있다 */
  if(seas){ for(const tid of (club!=null?[club]:[])){ const rk=galiRank(tid,d); if(rk.gp<1)continue; const f={T:tnick(tid),RK:rk.rk,RC:galiRecS(galiRec(tid,d)),GB:rk.gb}; f.K=`${f.RK}위 ${f.RC}${rk.rk>1?`, 선두와 ${f.GB}경기 차`:''}`;
    add({id:'rk'+tid+':'+d,k:'rank',d0:d,tids:[tid],pid:null,sc:15,f,label:`${f.T} ${f.K}`}); } }
  return C; }

/* 오늘의 이슈 2~4개: 점수(크기·최근성) 순, 같은 종류는 둘까지 */
function galIssues(d,club){ d=d??G.day; return galiMemo('i'+d+':'+club,()=>galIssues0(d,club)); }
function galIssues0(d,club){ let C=[]; try{ C=galIssueCands(d,club); }catch(e){ C=[]; }
  const r=galRng('iss',d,club??'lg'), adj=o=>o.sc-7*Math.max(0,d-o.d0)+r()*5;
  let L=C.map(o=>({...o,v:adj(o)})).sort((a,b)=>b.v-a.v||(a.id<b.id?-1:1));
  const out=[], per={}; const take=o=>{ const g=['wst','lst'].includes(o.k)?'streak':['up','down','lead','rank'].includes(o.k)?'rank':['rout','shut','upset'].includes(o.k)?'game':o.k; if((per[g]||0)>=(['news','fa','trade'].includes(g)?2:1)||out.some(x=>x.id===o.id))return; per[g]=(per[g]||0)+1; out.push(o); };
  for(const o of L){ if(out.length>=4)break; if(o.v>=24||out.length<2)take(o); }
  if(out.length<2){ let F=[]; try{ F=galIssueFallbacks(d,club); }catch(e){ F=[]; } F=F.map(o=>({...o,v:adj(o)})).sort((a,b)=>b.v-a.v||(a.id<b.id?-1:1)); for(const o of F){ if(out.length>=(club!=null?2:3))break; take(o); } }
  return out.slice(0,4); }

/* ---- 글 은행: k → {t:{pro,con,ana,joke}, b:{...}, P(편드는 댓글), N(까는 댓글), A(보충), J(드립 반응), X(두 팀 팬 언쟁 4줄)} ---- */
const GALI_B={
  fa:{t:{pro:['{P} {T} 간 거 잘한 계약 맞음','{T} {P} 영입 {M}이면 싸게 잡았다','{P} 데려온 {T} 프런트 오늘은 칭찬한다','{T}팬인데 {P} 계약 대만족'],
      con:['{P} {Y}년 {TOT}? 오버페이 아니냐','{A}살 {P}한테 {Y}년은 너무 길다','{T} {P} 계약 나중에 짐 된다','{P} {M}은 솔직히 많이 줬다'],
      ana:['{P} {T} 계약 정리.txt','{P} FA 계약 숫자로 보면','{P} 계약 연평균 {M} 따져 봄','{F} → {T} {P} 이적 분석'],
      joke:['{F}팬들 {P} 유니폼 어떡하냐','{P} 오늘부터 {T} 응원가 외워라','{T}팬 {P} 마킹 지금 주문함','{P} 보낸 {F}팬 상태 실시간']},
    b:{pro:['{S}. 이 정도 선수를 연 {M}에 잡은 거면 남는 장사다.','{POS} 자리 비어 있던 거 생각하면 {Y}년 {TOT} 아깝지 않음.'],
      con:['{A}살에 {Y}년 {TOT}. 마지막 두 해는 거의 연봉만 나간다고 봐야 함.','{S}. 이 성적에 연 {M}은 시장가보다 높다.'],
      ana:['{P}({A}세, {POS}) {F} → {T}. {Y}년 총 {TOT}, 연평균 {M}. {S}.','연 {M} × {Y}년. {A}세 시작이라 계약 끝나면 {A2}세.'],
      joke:['{F}에서 산 {P} 유니폼은 이제 잠옷 됨','{T} 응원가 첫 소절부터 {P} 이름 넣어 봤는데 박자가 딱 맞음']},
    P:['{S}면 {M} 값은 한다','{POS} 구멍 메운 걸로 충분함','이 정도면 {T} 프런트 일했다','{Y}년이면 전성기 끝물까지는 뽑아 먹음'],
    N:['{A}살에 {Y}년은 무리','연 {M}이면 다른 데 쓸 데 많은데','계약 마지막 해에 {A2}살이다','{S} 가지고 {TOT}은 좀'],
    A:['연평균 {M}, 총액 {TOT}. 계약 끝나면 {A2}세','{F} 입장에선 보상 선수가 관건','작년 기록만 보면 {S}'],
    J:['{F}팬 지금 잠 못 잠 ㅋㅋ','유니폼 가게만 신났네','{P} 첫 경기 박수는 받겠지'],
    X:['{P} 데려가 줘서 고맙다. {M}이면 우리는 안 줬음','못 준 거겠지 돈이 없어서 ㅋㅋ','{A}살에 {Y}년 짜리 계약 우리가 피한 거임','시즌 끝나고 {P} 기록 보고 다시 얘기하자']},
  stay:{t:{pro:['{T} {P} 잔류 잘 잡았다','{P} {T} 남는다 이게 맞지','{P} {Y}년 {TOT} 잔류 오히려 싸다','{T}팬 {P} 잔류 소식에 한시름 놓음'],
      con:['{P} 잔류 {TOT}은 좀 과하다','{T} {P} 잡느라 다른 보강은 끝난 거냐','{A}살 {P} {Y}년 잔류 불안하다','{P} 잔류보다 리빌딩이 먼저 아님?'],
      ana:['{P} 잔류 계약 숫자 정리','{P} {T} 잔류 조건 따져 봄','{P} 잔류 연평균 {M} 분석','{T} {P} 잔류 계약 계산기 돌려 봄'],
      joke:['{P} 잔류, {T} 유니폼 가게 매출 방어 성공','{P} 짐 쌌다가 다시 풂','{T}팬 {P} 잔류 기념 출석','{P} 이적설 쓴 사람들 다 어디 감']},
    b:{pro:['{S}. 다른 팀 갔으면 바로 전력 공백이었다. {Y}년 {TOT}면 됐다.','프랜차이즈 선수 지킨 게 크다. 연 {M}.'],
      con:['{A}살에 {Y}년 {TOT}. 그 돈이면 젊은 선수 둘 잡는다.','{S}. 연 {M}이면 시장에 맡겨 봤어도 됐다.'],
      ana:['{P}({A}세, {POS}) {T} 잔류. {Y}년 총 {TOT}, 연평균 {M}. {S}.','계약 끝나는 해 {A2}세. 연 {M}.'],
      joke:['구단 SNS에 짐 다시 푸는 영상 올려 달라','이적설 글 쓴 사람 이제 탈갤해야 함']},
    P:['{P} 없으면 {POS} 누가 하냐','{S}면 잡는 게 맞지','이건 돈 쓸 데 쓴 거','우리 팀 얼굴은 남아야지'],
    N:['{A}살에 {Y}년은 길다','{TOT}이면 외부 영입이 나았음','정 때문에 쓴 돈 아님?','계약 끝날 때 {A2}살이다'],
    A:['연평균 {M}. 계약 끝나는 해 {A2}세','{S}','다른 팀 오퍼가 있었는지가 관건'],
    J:['짐 싸던 손 멈춤 ㅋㅋ','이적설 쓴 사람 사과문 기다림','오늘 유니폼 가게 조용하다']},
  trade:{t:{pro:['{T} 이번 트레이드 이겼다 봄','{P} 받아 온 {T} 잘했다','{T} {PA} 영입 이건 남는 거래','{P} 오면 {T} {POS} 걱정 끝'],
      con:['{T} {PB} 내준 거 이거 맞냐','{O} 쪽이 이긴 트레이드 같은데','{P} 하나 받으려고 {PB} 보낸 거 손해','{T} 트레이드 또 퍼줬다'],
      ana:['{T}·{O} 트레이드 손익 계산.txt','{P} ↔ {Q} 트레이드 숫자로 비교','{T} {O} 트레이드 정리 (기록 포함)','{PA} ↔ {PB} 누가 이득?'],
      joke:['{O}팬들 {P} 응원가 반납해라','{P} 오늘 아침에 출근한 곳이 바뀜','{T} {O} 단장끼리 친한 거 아님?','{Q} 짐 싸는 거 보고 옴 (상상)']},
    b:{pro:['{P}({A}세) {S}. {POS} 자리 바로 채운다.','{PA} 받고 {PB} 줬다. {P} {S}. 당장 이기려면 이 거래가 맞다.','{PA} 받고 {PB} 줬다. {P} {A}세면 지금이 전성기다.'],
      con:['{Q}({QA}세) {QS}. 이 선수를 왜 보내냐.','{PB} 내주고 {PA}. {Q} {QS}. 1년 뒤에 보면 {O}{OG} 웃는다.','{PB} 내주고 {PA}. {Q} {QA}세다. 1년 뒤에 보면 {O}{OG} 웃는다.'],
      ana:['{T} 받은 선수: {PA}. {O} 받은 선수: {PB}. {P} {S} / {Q} {QS}.','{P}({A}세, {POS}) vs {Q}({QA}세). 나이 차이도 계산에 넣어야 한다.'],
      joke:['{P} 짐 싸서 버스 탔는데 어느 구장 가는지 기사님한테 물어봤을 듯','양 팀 팬 서로 응원가 가사 교환 들어감']},
    P:['{P} {S}면 당장 주전','{POS} 급했던 거 생각하면 잘함','이건 우승 노리는 거래','{PB} 쪽은 어차피 자리 없었음'],
    N:['{Q} 보낸 건 두고두고 후회함','{QS} 선수를 왜 줌','{P} 나이 {A}살이다','1년 뒤엔 {O}{OG} 이긴 거래'],
    A:['{P} {S}','{Q} {QS}','나이까지 보면 {P} {A}세, {Q} {QA}세'],
    J:['양쪽 팬 다 자기가 이겼다고 함 ㅋㅋ','트레이드 직후 갤 국룰','유니폼 가게만 웃는다'],
    X:['{P} 데려와서 고맙다 ㅋㅋ','{Q} 받아 간 우리가 이긴 건데?','{QS} 보고도 그 말 나옴?','시즌 끝나고 성적표 들고 다시 와라']},
  news:{t:{pro:['{H} 이건 잘한 결정','{T} 이번 소식 반갑다','{H} 찬성한다','{T}팬인데 이 소식 좋게 봄'],
      con:['{H} 이게 맞냐','{T} 이번 결정 이해 안 됨','{H} 반대한다','{T} 또 이상한 결정 했네'],
      ana:['{H} 정리해 봄','{H} 의미 분석.txt','{T} 소식 정리: {H}','{H} 숫자로 보면'],
      joke:['{H} 보고 든 생각','{T}팬 지금 표정 실시간','{H} ㅋㅋㅋ','오늘 {T} 갤 난리 났다']},
    b:{pro:['{HF} {T} 쪽에선 필요한 선택이었다고 봄. {P} {S}.','{HF} {P} {S}. 이 정도면 {T} 프런트가 상황은 제대로 읽었다.'],
      con:['{HF} 타이밍이 이상하다. {P} {S}인데.','{HF} {P} {S}. 이걸로 뭐가 나아지는지 모르겠음.'],
      ana:['{HF} {P} {S}.','{HF} 핵심만 보면 {T} 쪽 사정이 걸린 소식. {P} {S}.'],
      joke:['{HF} 오늘 {T} 단톡방 알림 100개 넘음','{HF} 이 소식 듣고 라면 불었다']},
    P:['{T} 이번엔 제대로 했네','{P} {S}면 기대할 만함','이건 필요했던 결정','반대하는 사람 이유가 궁금함'],
    N:['타이밍이 늦었다','{T} 이걸로는 부족함','{S} 보고도 이 결정?','결과 나오면 다시 얘기하자'],
    A:['{P} {S}','{T} 지금 상황에선 이게 최선일 수도','소식 원문: {H}'],
    J:['{T}팬 오늘 잠 다 잤다','단톡방 터짐 ㅋㅋ','기사 제목만 보고 놀람']},
  trouble:{t:{pro:['{H} 별일 아니다','{H} 호들갑 떨 일 아님','{T} 이번 일 금방 지나간다'],
      con:['{H} 이거 심각하다','{T} 이번 일 그냥 넘길 일 아님','{H} 구단 대처가 문제'],
      ana:['{H} 정리','{T} 이번 일 경과 정리','{H} 무슨 일인지 정리'],
      joke:['{H} 보고 든 생각','{T}팬 오늘 단톡방 조용함','{H} 소식에 커피 엎음']},
    b:{pro:['{HF} 시즌 길다. 이 정도 일로 흔들릴 팀 아니다.','{HF} 기사 제목만 세다.'],
      con:['{HF} 이런 일 생기면 분위기 금방 무너진다.','{HF} 구단이 먼저 설명을 해야 한다.'],
      ana:['{HF} {P} {S}.','{HF} 아직 구단 입장은 이 정도.'],
      joke:['{HF} 오늘 {T} 단톡방 알림 꺼 둠','{HF} 이 소식 보다가 라면 불었다']},
    P:['별일 아님','시즌 길다','기사 제목만 셈'],
    N:['이거 심각함','구단 대처가 늦다','분위기 걱정된다'],
    A:['원문: {HF}','{P} {S}'],
    J:['단톡방 조용','커피 엎음','알림 끔']},
  feat:{t:{pro:['{H} 이건 진짜 대단하다','{P} 기록 인정한다','{H} 박수 쳐 주자'],
      con:['{H} 대단한데 팀 성적은?','{H} 근데 운도 따랐다','{H} 기록보다 승리가 먼저'],
      ana:['{H} 의미 정리','{H} 기록 따져 봄','{P} 이번 기록 숫자로 보면'],
      joke:['{H} 기념 출석','{T}팬 오늘 단톡방 축제','{H} 보고 박수 치다 커피 쏟음']},
    b:{pro:['{HF} {P} {S}. 이건 그냥 인정해야 한다.','{HF} 시즌 내내 꾸준했다는 뜻이다.'],
      con:['{HF} 좋은 기록인데 {T} 순위가 같이 안 오르면 의미 반감.','{HF} 개인 기록은 개인 기록이고.'],
      ana:['{HF} {P}({A}세, {POS}) {S}.','{HF} {S}.'],
      joke:['{HF} 오늘 치킨은 {P} 몫으로','{HF} 기념 사진 찍다 중계 놓침']},
    P:['이건 인정','{S}면 리그 최고급','박수 쳐 주자'],
    N:['팀 성적이 먼저','기록은 기록일 뿐','운도 있었다'],
    A:['{P} {S}','원문: {H}'],
    J:['기념 출석','치킨 각','단톡방 축제']},
  bye:{t:{pro:['{P} 은퇴 그동안 수고 많았다','{T} {P} 은퇴식 제대로 해 줘라','{P} 박수 받으며 떠난다'],
      con:['{P} 은퇴 아직 이르지 않냐','{P} 1년만 더 하지','{T} {P} 대우 이게 맞냐'],
      ana:['{P} 커리어 정리','{P} 은퇴 의미 정리 ({T})','{P} 기록으로 돌아보기'],
      joke:['{P} 은퇴하면 이제 응원가 누가 부르냐','{P} 유니폼 액자 만들 사람 손','{P} 은퇴 소식에 출근길 울컥']},
    b:{pro:['{HF} {P} {S}. 이 정도면 박수 받고 떠나는 거다.','{HF} 마지막까지 {T} 유니폼이라 다행이다.'],
      con:['{HF} {A}세면 1년은 더 할 수 있었다. {S}.','{HF} 구단이 붙잡았어야 했다.'],
      ana:['{HF} {P}({A}세, {POS}) {S}.','{HF} {S}.'],
      joke:['{HF} 응원가 가사 액자로 만들 예정','{HF} 유니폼 이제 장롱 1군']},
    P:['수고 많았다','박수 받을 자격 있음','좋은 선수였다'],
    N:['1년 더 할 수 있었음','구단이 잡았어야','아직 이르다'],
    A:['{P} {S}','원문: {H}'],
    J:['응원가 액자','장롱 1군행','울컥 주의']},
  rank:{t:{pro:['{T} {RK}위 {RC} 이 정도면 선방','{T} 지금 {RK}위 나쁘지 않다','{T} {RK}위에서 더 올라간다'],
      con:['{T} {RK}위 {RC} 이게 한계냐','{T} {RK}위 만족하면 안 된다','{T} 이 성적으로 가을야구 되냐'],
      ana:['{T} 현재 {RK}위 정리 ({RC})','{T} 순위 위치 숫자로 보면','{T} {RK}위 남은 경기 계산'],
      joke:['{T}팬 순위표 보는 법: 위에서부터 안 봄','{T} {RK}위 기념 출석','{T} 순위 볼 때마다 커피 한 잔']},
    b:{pro:['{K}. 시즌 전 예상보다는 낫다.','{K}. 이 페이스 유지하면 된다.'],
      con:['{K}. 이 전력으로 이 순위면 아쉽다.','{K}. 여기서 더 처지면 끝이다.'],
      ana:['{K}.','{T} {RC}, {RK}위.'],
      joke:['{K}. 순위표는 눈 반쯤 감고 봄','{K}. 일단 오늘은 버팀']},
    P:['이 정도면 선방','더 올라감','페이스 괜찮음'],
    N:['이게 한계','더 처지면 끝','만족하면 안 됨'],
    A:['{K}','{RC}'],
    J:['커피 한 잔','눈 반쯤 감고 봄','출석']},
  inj:{t:{pro:['{P} 빠져도 {T} 버틴다','{P} 부상 그래도 대체 선수 있다','{P} {N} 쉬는 게 오히려 낫다','{T} {P} 공백 메울 수 있음'],
      con:['{P} {N} 이탈… {T} 시즌 큰일 났다','{T} {P} 부상 관리 누가 함?','{P} 또 다쳤다 이게 몇 번째냐','{T} {P} 빠지면 {POS} 누가 함?'],
      ana:['{P} 부상 공백 계산해 봄','{P} {N} 이탈 영향 분석','{T} {P} 빠진 {N} 대체 후보 정리','{P} {INJ} 공백 숫자로 보면'],
      joke:['{P} 빨리 돌아와라 이제 응원가 누구 부르냐','{T} 트레이너실 출입 기록 공개하라','{P} 부상 소식에 라면 국물 엎음','{T}팬 단체로 {P} 쾌유 기원 출석']},
    b:{pro:['{P} {S}. 공백은 아프지만 {N}이면 순위 싸움 전에는 돌아온다.','대체 선수 기회 받는 거 보는 재미도 있다.'],
      con:['{P} {INJ}, {N}. {S}인데 이게 빠진다.','{POS} 대체 자원 없는 거 다 알잖아. {N}이면 순위 떨어진다.'],
      ana:['{P}({A}세, {POS}) {INJ}, 예상 이탈 {N}. {S}.','{N} 동안 {T} 쪽이 버틸 수 있는지는 대체 선수 기록 봐야 함.'],
      joke:['{P} 쾌유 기원 출석 ㄱㄱ','오늘부터 {P} 응원가 혼자 부름']},
    P:['{N}이면 금방 옴','대체 선수 기회 받는 것도 나쁘지 않음','무리하다 더 다치는 것보단 낫다'],
    N:['{S} 선수가 빠지는데 무슨','{T} 부상 관리 진짜 문제다','{N}이면 순위 싸움 끝남'],
    A:['{P} {S}','예상 이탈 {N}','복귀 후 감각 찾는 데도 시간 걸림'],
    J:['쾌유 기원 출석','{P} 없으면 응원가 공백','트레이너 일 좀 해라']},
  rout:{t:{pro:['{W} {SC} 대승 이게 진짜 전력이다','{W} 타선 {RS}점 오늘은 인정','{W} {L} 상대 {SC} 시원했다'],
      con:['{L} {RA}점 내주고 {SC} 패배 실화냐','{L} {SCL} 진 거 투수 운용 누가 함?','{L} 이렇게 지는 날이 제일 열받음'],
      ana:['{W} {SC} {L} 경기 정리','{W} {L}전 {SC} 숫자로 보면','{W} {MG}점 차 승리 의미 분석'],
      joke:['{L}팬 {SCL} 보고 채널 돌림','{W} {RS}점 실화냐 점수판 고장 남','{L} 오늘 경기 삭제 요청']},
    b:{pro:['{SC}. {W} {RW}. 이 흐름이면 위로 간다.','{RS}점이면 누가 나와도 못 막음. {W} {RW}.'],
      con:['{L} {SCL} 패, 시즌 {RL}. 점수 차보다 내용이 더 심했다.','{RA}점 줬다. {L} {RL}. 투수 교체 타이밍 다 늦었다.'],
      ana:['{W} {SC} {L}. {MG}점 차. {W} {RW}({RK}위), {L} {RL}({RKL}위).','점수 차 {MG}점. {W} {RW}, {L} {RL}.'],
      joke:['{L}팬 지금 하이라이트도 못 봄','{SC} 야구 점수 맞냐']},
    P:['{W} {RW}면 진짜다','{RS}점 낸 타선 인정','이 기세 오래 간다'],
    N:['한 경기 대승은 의미 없다','{L} 쪽이 못한 거지 {W} 쪽이 잘한 게 아님','{W} 다음 경기 보고 말하자'],
    A:['{W} {RW}, {L} {RL}','점수 차 {MG}점','순위는 {W} {RK}위, {L} {RKL}위'],
    J:['{L}팬 오늘 조용하네 ㅋㅋ','점수판 일하느라 고생함','{SC} 보고 농구인 줄'],
    X:['{SC} 보고도 할 말 있냐 ㅋㅋ','한 경기 이겼다고 우승한 줄 알더라','{W} {RW} 순위표나 봐라','시즌 끝나고 다시 얘기하자']},
  game:{t:{pro:['{W} {SC} 승 이긴 이유 있다','{W} {L}전 {SC} 잡을 경기 잡았다','{W} {SC} 승, {RW} 흐름 좋다'],
      con:['{L} {SCL} 패 이건 잡을 수 있었다','{L} {SCL} 진 거 벤치 책임 크다','{L} {SCL} 패, {RL} 답답하다'],
      ana:['{W} {SC} {L} 경기 정리','{W} {L}전 {SC} 승부처 정리','{W} {SC} {L} 숫자로 보면'],
      joke:['{L}팬 {SCL} 보고 리모컨 던질 뻔','{W}팬 오늘 치킨 시켜도 됨 ({SC})','{L} {SCL} 패, 오늘 경기 기억 삭제']},
    b:{pro:['{SC}. {W} {RW}. 이런 경기를 잡아야 위로 간다.','점수 차 {MG}점. 이길 경기 이겼다. {W} {RK}위.'],
      con:['{L} {SCL} 패. 시즌 {RL}. {MG}점 차면 기회는 있었다.','{L} {RL}. 이런 경기 놓치면 순위 못 올라간다.'],
      ana:['{W} {SC} {L}. {W} {RW}({RK}위), {L} {RL}({RKL}위).','점수 차 {MG}점. {W} {RW}, {L} {RL}.'],
      joke:['{L}팬은 {SCL} 보고 리모컨 소파에 던짐','오늘 치킨은 {W}팬이 산다 ({SC})']},
    P:['{W} {RW}면 실력','이길 경기 이겼다','흐름 좋다'],
    N:['{MG}점 차는 운','{L} 쪽 실수가 컸다','한 경기 가지고 뭘'],
    A:['{W} {RW}, {L} {RL}','점수 {SC}','{W} {RK}위, {L} {RKL}위'],
    J:['리모컨 무사함?','치킨 각','기억 삭제 완료'],
    X:['{SC} 보고 와라 ㅋㅋ','{MG}점 차인데 뭘 그렇게 신나','{W} {RW} 순위표나 봐라','시즌 끝나고 보자']},
  shut:{t:{pro:['{W} {SC} 완봉 투수진 인정','{L} 상대 무실점 {W} 마운드 미쳤다는 말 나올 만함','{W} {SC} 영봉승 이게 투수 야구지'],
      con:['{L} 타선 {SCL} 영봉패 실화냐','{L} 0점 타선 누가 짰냐','{L} {SCL} 무득점 이건 타격코치 책임'],
      ana:['{W} {SC} 완봉 경기 정리','{L} 영봉패 원인 분석','{W} {L}전 {SC} 투수 운용 정리'],
      joke:['{L} 타선 오늘 출근 안 함','{L}팬 점수 0 보고 새로고침 10번','{W} 투수들 퇴근 빠르겠다']},
    b:{pro:['{SC}. {W} {RW}. 무실점이면 할 말 없다.','{L} 상대로 0점. {W} 마운드가 요즘 제일 안정적.'],
      con:['{L} {SCL} 영봉패. 시즌 {RL}. 점수를 못 내면 이길 방법이 없다.','0점이다. {L} {RL}.'],
      ana:['{W} {SC} {L}. {W} {RW}({RK}위), {L} {RL}({RKL}위).','무실점 승리. {W} {RW}.'],
      joke:['{L} 타자들 방망이 놓고 온 듯','{W} 포수 오늘 미트 소리만 났다']},
    P:['{W} 마운드 진짜 좋다','무실점은 운이 아님','이 투수진이면 상위권'],
    N:['{L} 타선이 못 친 거','한 경기 완봉은 표본 작음','상대가 {L}이라 가능했던 것'],
    A:['{W} {RW}, {L} {RL}','{L} 순위 {RKL}위'],
    J:['{L} 타선 행방불명','0 보고 눈 비빔','오늘 {L} 경기 시청률 걱정'],
    X:['0점 낸 팀 팬이 여기서 뭐 함 ㅋㅋ','한 경기로 우리 타선 판단하지 마라','{L} {RL}인데?','순위표는 끝에 보자']},
  upset:{t:{pro:['{W} {SC}로 {L} 잡았다 하위권 반란','{RK}위 {W}, {RKL}위 {L} 잡음 ㅋㅋ','{W} 오늘 경기력이면 순위 올라간다'],
      con:['{L} {RK}위 팀한테 {SCL} 패배 실화냐','{L} 상위권 맞냐 {W}한테 지네','{L} {SCL} 패 방심했다'],
      ana:['{W}({RK}위) {SC} {L}({RKL}위) 이변 분석','{W} {L} 잡은 경기 숫자로 보면','{L} 하위 팀에 진 이유 정리'],
      joke:['{L}팬들 순위표 다시 확인 중','{W}팬 오늘만은 1위 기분','{L} 오늘 무슨 일 있었냐']},
    b:{pro:['{SC}. {W} {RW}. 상위권한테도 안 밀린다는 거 보여 줌.','순위는 {RK}위지만 오늘은 {W}{WG} 더 잘했다.'],
      con:['{L} {RL}로 {RKL}위인데 {RK}위 팀한테 졌다. {SCL}.','이런 경기 놓치면 순위 싸움 끝까지 간다. {L} {RL}.'],
      ana:['{W} {RW}({RK}위) vs {L} {RL}({RKL}위). 결과 {SC}.','순위 차 {GAP}칸. {SC}.'],
      joke:['{W}팬 순위표 캡처해서 액자 만듦','오늘만은 {W} 1위']},
    P:['{W} 생각보다 강함','이게 야구지','순위 차이는 숫자일 뿐'],
    N:['{L} 쪽이 방심한 거','한 경기 이변일 뿐','{W} {RW} 보면 아직 멀었다'],
    A:['{W} {RK}위, {L} {RKL}위','결과 {SC}'],
    J:['순위표 거꾸로 본 줄','{L}팬 조용','오늘은 {W} 날'],
    X:['{RK}위한테 진 팀 팬 왔네 ㅋㅋ','한 판 이겼다고 순위가 바뀌냐','{SC} 보고 와라','시즌 끝나고 보자']},
  wst:{t:{pro:['{T} {N}연승 이 팀 진짜다','{T} {N}연승 {RC} 가을야구 간다','{N}연승 {T} 지금 리그 최강'],
      con:['{T} {N}연승 거품이다','{T} {N}연승인데 내용은 별로','{T} {N}연승 언제 끝날지 보자'],
      ana:['{T} {N}연승 동안 뭐가 달라졌나','{T} {N}연승 분석 ({RC})','{T} 연승 숫자로 보면'],
      joke:['{T}팬 {N}연승 동안 같은 양말 신는 중','{T} {N}연승 징크스 공유 ㄱㄱ','{T}팬 요즘 표정 관리 안 됨']},
    b:{pro:['{N}연승, 시즌 {RC}로 {RK}위. 운으로 {N}번 연속 못 이긴다.','지금 {T} 분위기면 순위 더 올라간다. {RC}.'],
      con:['{N}연승인데 상대가 다 하위권이었다. {RC}.','연승은 끝나게 돼 있다. {RK}위, {RC}.'],
      ana:['{T} {N}연승, 시즌 {RC}, {RK}위{GBT}.','{N}연승 기간 기록 보면 답 나옴. {RC}.'],
      joke:['연승 끊길까 봐 양말 안 빨고 있음','소파 같은 자리에서만 봄']},
    P:['{N}연승은 실력','{RC} 보면 답 나옴','이 팀 올해 다르다'],
    N:['연승 끝나면 바로 연패 온다','상대가 약했다','{RK}위인데 설레발 ㄴㄴ'],
    A:['{RC}, {RK}위','연승 {N}'],
    J:['양말 빨지 마라','징크스 지켜라','설레발 금지']},
  lst:{t:{pro:['{T} {N}연패지만 아직 안 끝났다','{T} {N}연패 이제 끊는다','{T} {N}연패 그래도 희망은 있다'],
      con:['{T} {N}연패… 프런트 뭐 하냐','{T} {N}연패 감독 책임이다','{T} {N}연패 {RC} 시즌 접자'],
      ana:['{T} {N}연패 원인 분석','{T} {N}연패 기간 기록 정리','{T} 연패 숫자로 보면 ({RC})'],
      joke:['{T}팬 {N}연패 기념 탈갤 선언 (내일 옴)','{T} {N}연패 징크스 깨는 법 공유','{T} 연패 끊으면 치킨 쏜다']},
    b:{pro:['{N}연패, {RC}. 그래도 {RK}위{GBT}. 아직 시즌 길다.','연패는 언젠가 끊긴다. 남은 경기가 더 많다.'],
      con:['{N}연패. 시즌 {RC}, {RK}위{GBT}. 이대로면 끝이다.','{N}경기 연속 졌는데 바뀐 게 없다. {RC}.'],
      ana:['{T} {N}연패, 시즌 {RC}, {RK}위{GBT}.','연패 기간 득실 보면 투타 다 문제. {RC}.'],
      joke:['연패 끊을 때까지 머리 안 자름','오늘부터 중계 거꾸로 앉아서 봄']},
    P:['아직 시즌 길다','연패는 끊긴다','선수들 믿자'],
    N:['{N}연패면 할 말 없음','{RC} 보고도 희망?','감독 교체 얘기 나와야 함'],
    A:['{RC}, {RK}위','연패 {N}'],
    J:['머리 언제 자를 수 있냐','탈갤 3일 천하','치킨 약속 박제']},
  up:{t:{pro:['{T} 일주일 만에 {R0}위 → {R1}위 이게 진짜','{T} 순위 {R1}위까지 올라옴 이제 시작','{T} 상승세 {RC} 무섭다'],
      con:['{T} {R1}위 올라온 거 반짝이다','{T} 순위 올라도 불안하다','{T} {R1}위 설레발 금지'],
      ana:['{T} {R0}위 → {R1}위 상승 분석','{T} 일주일 순위 변화 정리','{T} 반등 원인 숫자로 보면'],
      joke:['{T}팬 순위표 캡처 중','{T} {R1}위 기념 출석','{T}팬 요즘 순위표만 봄']},
    b:{pro:['일주일 전 {R0}위, 지금 {R1}위. {RC}.','이 흐름이면 더 올라간다. {RC}.'],
      con:['{R1}위지만 {RC}. 위 팀들이 진 덕도 크다.','순위는 오르내린다. {RC}.'],
      ana:['{R0}위 → {R1}위. 시즌 {RC}.','순위 {R0}위에서 {R1}위. {RC}.'],
      joke:['순위표 캡처해서 배경화면 함','{R1}위 찍힌 날 기념으로 치킨']},
    P:['흐름 탔다','{RC}면 진짜','이제 시작'],
    N:['반짝이다','위 팀들이 못한 것','한 주 표본'],
    A:['{R0}위 → {R1}위','{RC}'],
    J:['캡처 ㄱㄱ','배경화면 교체','오늘만 즐기자']},
  down:{t:{pro:['{T} {R1}위까지 떨어졌지만 아직 괜찮다','{T} 순위 하락 일시적이다','{T} {R1}위 그래도 반등 가능'],
      con:['{T} 일주일 만에 {R0}위 → {R1}위 추락','{T} 이러다 꼴찌 간다','{T} {R1}위 이게 실력이다'],
      ana:['{T} {R0}위 → {R1}위 하락 원인','{T} 순위 하락 숫자로 보면','{T} 일주일 성적 정리'],
      joke:['{T}팬 순위표 안 보기 운동 중','{T} 순위표 거꾸로 보면 상위권','{T}팬 오늘부터 순위 대신 날씨 봄']},
    b:{pro:['{R1}위지만 {RC}. 시즌 아직 많이 남았다.','떨어질 때 떨어지는 거고 다시 올라간다.'],
      con:['일주일 전 {R0}위였다. 지금 {R1}위. {RC}.','이 경기력이면 더 떨어진다. {RC}.'],
      ana:['{R0}위 → {R1}위. 시즌 {RC}.','하락 폭 {R0}위에서 {R1}위. {RC}.'],
      joke:['순위표 앱 지웠다','거꾸로 보면 {T} 상위권']},
    P:['아직 시즌 많이 남음','다시 올라감','일시적'],
    N:['이게 실력','더 떨어진다','{RC} 보면 답 나옴'],
    A:['{R0}위 → {R1}위','{RC}'],
    J:['순위표 안 봄','앱 삭제 ㄱㄱ','날씨나 보자']},
  lead:{t:{pro:['선두 {T} {RC} 올해 우승각','{T} 1위 독주 시작','{T} 선두 이유 있다'],
      con:['{T} 1위 오래 못 간다','{T} 선두 거품 아니냐','{O} 곧 {T} 따라잡는다'],
      ana:['선두 {T} vs 2위 {O} 비교','{T} 선두 경쟁 정리 ({RC})','1위 {T} 2위 {O} {GB}경기 차 분석'],
      joke:['{T}팬 순위표 맨 위만 봄','{O}팬 {T} 경기만 기다림','{T} 1위 기념 출석']},
    b:{pro:['{RC}, 2위 {OJ} {GB}경기 차. 이 페이스면 끝까지 간다.','{T} 지금 투타 다 된다. {RC}.'],
      con:['{GB}경기 차는 일주일이면 뒤집힌다. {T} {RC}.','2위 {O} 페이스가 더 좋다. {GB}경기 차.'],
      ana:['선두 {T} {RC}. 2위 {O}, {GB}경기 차.','{T} {RC}. 승차 {GB}.'],
      joke:['{T}팬 요즘 순위표 캡처가 취미','{O}팬 {T} 지는 날만 기다림']},
    P:['{RC}면 진짜 1위','{GB}경기 차 지킨다','올해는 다르다'],
    N:['{GB}경기 차 금방 뒤집힘','{O} 페이스가 더 좋음','설레발 금지'],
    A:['{T} {RC}','2위 {O}, {GB}경기 차'],
    J:['캡처 국룰','{O}팬 대기 중','1위 기념 출석'],
    X:['{GB}경기 차인데 벌써 우승한 줄 ㅋㅋ','쫓아오는 쪽이 할 말은 아님','{RC} 보고 와라','시즌 끝에 순위표로 얘기하자']},
  hot:{t:{pro:['{P} 최근 10경기 OPS {O10} 지금 리그 최고','{P} 요즘 타격감 진짜다','{T} {P} 미쳐 날뛰는 중이라는 말 이해됨'],
      con:['{P} 최근 10경기 반짝이다','{P} OPS {O10} 오래 못 간다','{P} 지금 페이스 거품이다'],
      ana:['{P} 최근 10경기 OPS {O10} 분석','{P} 요즘 타격 뭐가 달라졌나','{P} 최근 기록 정리 ({T})'],
      joke:['{P} 상대 투수들 지금 단톡방에 대책 회의 중','{P} 요즘 공이 수박만 하게 보인다더라','{T}팬 {P} 타석 때만 중계 봄']},
    b:{pro:['최근 10경기 OPS {O10}. {S}.','{P}({POS}) 지금 맞으면 다 넘어간다. {O10}.'],
      con:['10경기 OPS {O10}. 표본 10경기다. {S}.','이런 페이스는 원래 내려온다. {S}.'],
      ana:['{P}({A}세, {POS}) 최근 10경기 OPS {O10}. {S}.','최근 10경기 {O10}. {S}.'],
      joke:['{P} 타석 들어서면 투수 표정부터 다름','오늘도 {P} 타석에서 라면 물 끓임']},
    P:['{O10}면 진짜','{S} 보면 원래 잘함','지금 리그 최고 타자'],
    N:['10경기 표본','곧 내려옴','시즌 끝까지 봐야 함'],
    A:['최근 10경기 OPS {O10}','{S}'],
    J:['투수들 비상','수박 크기 인정','{P} 타석만 봄']},
  cold:{t:{pro:['{P} 부진해도 믿고 써야 한다','{P} 슬럼프 곧 끝난다','{P} 지금 바닥 찍었다 이제 올라감'],
      con:['{P} 연봉 {SAL}에 최근 OPS {O10} 이게 맞냐','{P} 2군 보내야 하는 거 아님?','{T} {P} 언제까지 쓸 거냐'],
      ana:['{P} 부진 원인 분석 (최근 10경기 {O10})','{P} 최근 10경기 기록 정리','{P} 연봉 대비 성적 따져 봄'],
      joke:['{P} 방망이 집에 두고 옴','{P} 타석 때 화장실 가는 사람 손','{T}팬 {P} 타석 때 눈 감고 봄']},
    b:{pro:['최근 10경기 OPS {O10}. 그래도 {S}. 커리어 보면 올라온다.','슬럼프 없는 타자 없다. 연봉 {SAL}짜리 선수는 믿어야 함.'],
      con:['연봉 {SAL}. 최근 10경기 OPS {O10}. {S}.','이 정도면 쉬게 해야 한다. 최근 10경기 {O10}.'],
      ana:['{P}({A}세, {POS}) 연봉 {SAL}, 최근 10경기 OPS {O10}. {S}.','최근 10경기 {O10}. {S}.'],
      joke:['{P} 타석 때 물 마시러 감','{P} 방망이에 부적 붙임']},
    P:['곧 올라옴','커리어 믿어라','{S}면 아직 괜찮음'],
    N:['OPS {O10} 이건 너무함','연봉 {SAL}인데','쉬게 해라'],
    A:['최근 10경기 OPS {O10}','연봉 {SAL}','{S}'],
    J:['방망이 실종','부적 효과 기대','눈 감고 봄']},
  pay:{t:{pro:['{T} 연봉 총액 {M} 돈 쓴 만큼 한다','{T} 연봉 {RK}위 이 정도면 적당','돈 많이 쓴 {T} 올해 기대해도 됨'],
      con:['{T} 연봉 총액 {M} 돈값 못 한다','연봉 1위 {T} vs 최하위 {O} 차이 {X}배 실화냐','{T} 연봉 {M} 어디에 쓴 거냐'],
      ana:['구단별 연봉 총액 정리 ({T} {M})','{T} 연봉 총액 {M} 분석','연봉 총액 순위로 올해 순위 맞히기'],
      joke:['{T} 연봉 총액 {M} 내 연봉으로 몇 년임','{T} 프런트 지갑 사정 실시간','{O} 연봉 {M2}{M2R} 버티는 법']},
    b:{pro:['{K}. 돈 쓴 팀이 결국 위로 간다.','{K}. 이 정도 투자면 가을야구는 가야 한다.'],
      con:['{K}. 문제는 그 돈이 어디 몰려 있냐다.','{K}. 고액 연봉자 몇 명이 다 먹는다.'],
      ana:['{K}. 1위와 최하위 차이 {X}배.','{K}.'],
      joke:['{K}. 계산기 두드리다 내 월급 보고 닫음','{K}. 이 숫자 보고 출근함']},
    P:['돈 쓴 팀이 결국 위','투자 없이 성적 없음','이 정도면 적당'],
    N:['돈이 다가 아님','고액 몇 명이 다 먹음','{X}배 차이인데 순위 차이는?'],
    A:['{K}','연봉 1위와 최하위 {X}배'],
    J:['계산기 고장','내 연봉 비교 금지','지갑 사정 공감']},
  star:{t:{pro:['{P} 연봉 {SAL} 그 값 한다','{T} {P} 올해도 믿는다','{P} {A}세 아직 전성기'],
      con:['{P} 연봉 {SAL} 좀 많지 않냐','{T} {P} 올해는 증명해야 한다','{P} {A}세 연봉 {SAL} 과하다'],
      ana:['{P} 연봉 {SAL} 따져 봄','{T} {P} 몸값 분석','{P}({POS}) 올해 기대치 정리'],
      joke:['{P} 연봉 {SAL} 하루에 얼마냐','{P} 연봉 들으니 출근하기 싫다','{T}팬 {P} 연봉으로 치킨 몇 마리 계산함']},
    b:{pro:['{P}({A}세, {POS}). {S}. 이 정도 선수면 {SAL} 줘야 한다.','{T}에서 {P} 빼면 {POS} 누가 하냐. 연봉 {SAL}이면 에이스 대우.'],
      con:['{P} 연봉 {SAL}. {S}. 이 돈이면 둘을 쓴다.','{A}세에 연봉 {SAL}. 올해 못 하면 부담이다.','{P}({POS}) 연봉 {SAL}. 이 돈이면 {POS} 둘을 쓴다.'],
      ana:['{P}({A}세, {POS}) 연봉 {SAL}. {S}.','{P}({A}세, {POS}) 연봉 {SAL}. 리그 고액 연봉자 중 한 명.'],
      joke:['연봉 {SAL} 하루로 나누면 내 월급 나옴','{P} 연봉 듣고 로또 삼']},
    P:['{P} 없으면 {T} 못 버팀','{S} 보면 그 값 함','에이스 대우는 해야지'],
    N:['{A}세에 그 연봉은 부담','{SAL}이면 둘 쓴다','올해 증명해야 함'],
    A:['{P} {A}세, 연봉 {SAL}','{S}'],
    J:['로또 사러 감','하루 일당 계산 금지','치킨 수 계산 끝']},
  vet:{t:{pro:['{P} {A}세 시즌 아직 할 수 있다','{T} {P} 베테랑 필요하다','{P} {A}세에도 연봉 {SAL} 받을 만함'],
      con:['{P} {A}세 이제 내려놓을 때','{T} {P} 언제까지 쓸 거냐','{A}세 {P} 연봉 {SAL} 부담이다'],
      ana:['{P} {A}세 시즌 전망','{T} 베테랑 {P} 활용법 정리','{P}({POS}) 나이 대비 기록 정리'],
      joke:['{P} 데뷔할 때 나 초등학생이었음','{P} {A}세 나보다 체력 좋음','{T}팬 {P} 은퇴 소리 나오면 귀 막음']},
    b:{pro:['{A}세. {S}. 경험은 돈으로 못 산다.','{A}세지만 {POS} 자리 젊은 애들이 아직 못 따라온다. 경험은 돈으로 못 산다.'],
      con:['{A}세에 연봉 {SAL}. {S}. 이제 젊은 선수한테 기회 줘야 한다.','{P} 자리 막고 있으면 유망주 못 큰다. {A}세.'],
      ana:['{P}({A}세, {POS}) 연봉 {SAL}. {S}.','{P}({A}세, {POS}) 연봉 {SAL}. 올해가 몇 번째 시즌일지 몰라도 나이는 못 속인다.'],
      joke:['{P} 신인 때 사진 보고 옴','{P}보다 내가 먼저 은퇴할 듯']},
    P:['경험 무시 못 함','아직 기록 괜찮음','젊은 애들이 못 이김'],
    N:['{A}세면 내려올 때','유망주 기회 막음','연봉 {SAL} 부담'],
    A:['{P} {A}세','{S}'],
    J:['체력 인정','신인 때 사진 찾음','내가 먼저 은퇴']},
  kid:{t:{pro:['{T} {P} {A}세 키워 볼 만하다','{P} 올해 1군 기회 줘야 한다','{T} 유망주 {P} 기대된다'],
      con:['{P} 아직 1군은 이르다','{T} {P} 띄우는 거 과하다','{A}세 {P} 아직 증명한 거 없다'],
      ana:['{T} 유망주 {P} 정리 ({DY})','{P}({POS}) 성장 가능성 분석','{P} {A}세 올해 쓰임새'],
      joke:['{P} {A}세 나 그 나이 때 뭐 했냐','{T}팬 {P} 등번호 유니폼 벌써 삼','{P} 1군 오면 응원가 내가 만듦']},
    b:{pro:['{P}({A}세, {POS}). {DY}. 써 봐야 큰다.','{T} {POS} 다음 세대는 {P}. 기회 주자.'],
      con:['{A}세 {P}. 아직 2군에서 더 해야 한다.','{DY}. 기대는 좋지만 1군은 다른 문제다.'],
      ana:['{P}({A}세, {POS}), {DY}. {S}.','{P}({A}세, {POS}), {DY}. 1군 기록은 아직 거의 없다.'],
      joke:['{A}세 때 나는 시험 공부했다','벌써 마킹 유니폼 주문함']},
    P:['써 봐야 큼','{A}세면 지금이 기회','다음 세대'],
    N:['아직 이르다','2군에서 더 해야','띄우지 마라'],
    A:['{P} {A}세, {DY}','{S}'],
    J:['응원가 작곡 중','마킹 완료','그 나이 때 나는…']},
  champ:{t:{pro:['{Y} 우승 {T} 올해도 강하다','{T} {Y} 우승 전력 그대로다','{T} 2연패 간다'],
      con:['{Y} 우승 {T} 올해는 어렵다','{T} 우승 다음 해 징크스 온다','{Y} 꼴찌 {O} 올해도 안 된다'],
      ana:['{Y} 시즌 순위로 올해 예상','{Y} 우승 {T} 꼴찌 {O} 정리','{T} {Y} 시즌 돌아보기'],
      joke:['{T}팬 아직도 {Y} 우승 영상 봄','{O}팬 {Y} 시즌 기억 삭제함','{T} 우승 기념품 아직 집에 있음']},
    b:{pro:['{K}. 주축이 그대로면 올해도 위에 있다.','{Y} 시즌 {RC}. 이 전력이 그대로다.'],
      con:['{K}. 우승 다음 해는 늘 어렵다.','{K}. 다른 팀들이 겨울에 더 보강했다.'],
      ana:['{K}.','{Y} 시즌 {T} {RC}, 최하위 {O} {RL}.'],
      joke:['{K}. 우승 하이라이트 100번째 보는 중','{K}. 그 시즌 얘기 아직도 함']},
    P:['주축 그대로면 강함','{RC} 팀이다','올해도 위'],
    N:['징크스 있음','다른 팀이 보강함','작년은 작년'],
    A:['{K}','{Y} 시즌 기록'],
    J:['하이라이트 무한 반복','기억 삭제 중','기념품 진열장']},
  /* QC 12-18: a club's last season when it did not win the series (no 우승 words) */
  lsea:{t:{pro:['{T} {Y} 시즌 {RK}위, 올해는 더 올라간다','{T} 올해는 {Y} 시즌보다 낫다','{T} {Y} 시즌 {RC} 발판 삼자'],
      con:['{T} {Y} 시즌 {RK}위 그대로면 올해도 답 없다','{T} {Y} 시즌 {RK}위, 겨울 보강이 부족하다','{T} {Y} 시즌 {RC} 또 반복될 듯'],
      ana:['{T} {Y} 시즌 돌아보기 ({RK}위)','{Y} 시즌 {T} {RC} 정리','{T} {Y} 시즌 숫자로 본 올해 전망'],
      joke:['{T}팬 아직도 {Y} 시즌 하이라이트 봄','{T}팬 {Y} 시즌 기억 일부 삭제함','{T} {Y} 시즌 굿즈 아직 집에 있음']},
    b:{pro:['{K}. 주축이 그대로면 올해는 더 위다.','{Y} 시즌 {RC}. 여기서 더 올라갈 전력이다.'],
      con:['{K}. 겨울에 바뀐 게 별로 없다.','{K}. 다른 팀들이 더 보강했다.'],
      ana:['{K}.','{Y} 시즌 {T} {RC}, {RK}위.'],
      joke:['{K}. 하이라이트만 100번째 보는 중','{K}. 그 시즌 얘기 아직도 함']},
    P:['주축 그대로면 올라감','{RC} 팀이다','올해는 위'],
    N:['작년은 작년','다른 팀이 보강함','그대로면 그대로'],
    A:['{K}','{Y} 시즌 기록'],
    J:['하이라이트 무한 반복','기억 삭제 중','굿즈 진열장']},
  pool:{t:{pro:['FA 최대어 {P} 아직 미계약 우리가 잡자','{P} 잡는 팀이 올해 위로 간다','{P} 지금 잡으면 싸다'],
      con:['{P} 아직 미계약인 데는 이유가 있다','{P} 몸값 너무 높게 부른다','{P} 잡으면 오버페이 각'],
      ana:['FA 시장 남은 선수 정리 (최대어 {P})','{P} 아직 미계약 이유 분석','{P}({POS}) 시장 가치 따져 봄'],
      joke:['{P} 지금 집에서 뭐 하냐','{P} 행선지 맞히기 ㄱㄱ','{P} 계약 소식 기다리다 겨울 다 감']},
    b:{pro:['{P}({A}세, {POS}). {S}. 미계약 {N}명 중 최대어.','지금 잡으면 계약 조건도 유리하다. {S}.'],
      con:['{S}. 이 나이({A}세)에 원하는 조건이 너무 높다.','아직 안 팔렸다는 게 시장 평가다. {P}.'],
      ana:['FA 미계약 {N}명. 최대어 {P}({A}세, {POS}). {S}.','{P}. {S}.'],
      joke:['행선지 맞히면 치킨','{P} 휴대폰 진동 소리 상상 중']},
    P:['잡는 팀이 이김','{S}면 데려와야','지금이 기회'],
    N:['이유가 있다','몸값 거품','{A}세면 조심'],
    A:['미계약 {N}명','{S}'],
    J:['행선지 내기 ㄱ','진동 소리 대기','겨울 끝남']}
};
const GALI_HEAD={pro:'잡담',con:'잡담',ana:'분석',joke:'잡담'};
const GALI_OPEN={pro:['','{WT}팬인데 ','솔직히 ','진지하게 '],con:['','{WT}팬인데 ','솔직히 ','진지하게 '],ana:['','{WT}팬 시점) ','중립 기어) ','팩트만) '],joke:['','{WT}팬인데 ','ㅋㅋㅋ ','아 ']};
/* Title for the i-th post of this stance. Title x opener pairs split into 3 classes by (t+o)%3 and day d uses class d%3,
   so any two of three days in a row never share a title (owner 12-17: no repeats within 3 days, even for a running issue). */
function galiTitle(B,stance,d,i,v,h=0){ const L=B.t[stance], O=GALI_OPEN[stance], c=((d%3)+3)%3, X=[];
  for(let o=0;o<O.length;o++)for(let t=0;t<L.length;t++)if((t+o)%3===c)X.push([t,o]); if(!X.length)return null;
  const s0=(h+Math.floor(d/3))%X.length; let n=0;
  for(let k=0;k<X.length;k++){ const [t,oi]=X[(s0+k)%X.length], o=O[oi], base=galiFill(L[t],v); if(!base||o.includes('{WT}')&&(base.includes('팬')||base.includes(v.WT)))continue;
    const pre=galiFill(o,v); if(pre==null)continue; if(n++===i)return pre+base; } return null; }
const GALI_DEF={pro:['그래도 {K} 보면 내 말이 맞음','{K}인데 뭐가 문제냐','반대하는 사람은 {K} 다시 봐라'],
  con:['{K} 보고도 그 말이 나옴?','그러니까 {KG} 문제라고','{K}. 이 숫자가 다 말해 줌'],
  ana:['판단은 각자. 숫자는 {K}','감정 빼고 {K}만 보자는 거임','그래서 {K} 적어 둔 거'],
  joke:['진지하게 받지 마 ㅋㅋ','농담인데 반은 진심','{K} 생각하면 웃어야 버팀']};
/* 글 하나의 빈칸: 사실 f + 파생 값(계약 만료 나이 등) */
function galiVars(f){ const v={...f}; if(f.A!=null&&f.Y!=null)v.A2=(+f.A)+(+f.Y)-1; if(f.RK!=null&&f.RKL!=null)v.GAP=Math.abs(f.RKL-f.RK); v.GBT=f.RK>1&&f.GB?`, 선두와 ${f.GB}경기 차`:''; if(f.O)v.OJ=galiJ(f.O,'과','와'); if(f.O)v.OG=galiJ(f.O,'이','가').slice(String(f.O).length); if(f.W)v.WG=galiJ(f.W,'이','가').slice(String(f.W).length); if(f.K)v.KG=galiJ(f.K,'이','가'); if(f.M2)v.M2R=galRo(f.M2).slice(f.M2.length); return v; }
const galiFill=(s,v)=>{ let bad=false; const t=String(s).replace(/\{(\w+)\}/g,(m,k)=>{ const x=v[k]; if(x==null||x==='')bad=true; return x??''; }); return bad?null:t; };
function galiPick(r,L,v){ const n=L.length, s=Math.floor(r()*n); for(let i=0;i<n;i++){ const t=galiFill(L[(s+i)%n],v); if(t)return t; } return null; }

/* QC 12-18: a post about the day's own games is written after they end (21:30~23:59, behind the 18시 불판).
   Same r() draws as before; the late minute comes from its own hashed stream. */
const GALI_AFTER=['game','rout','shut','upset','wst','lst','up','down','lead','rank'];
function galiHm(r,iss,d,id){ const gd=!!(G.cal&&G.cal.sched&&(G.cal.sched[d]||[]).length>0), h=galnHour(r,'',iss.k!=='pay'&&gd), m=Math.floor(r()*60);
  return gd&&d===iss.d0&&GALI_AFTER.includes(iss.k)?galAfterGame(galRng('ish',id)):h*60+m; }
/* 이슈 하나 → 글 n개. 입장은 돌아가며, 글쓴이 구단은 이슈 구단 위주(구단 갤러리에도 걸린다) */
function galIssuePostsFor(iss,d,n,pre,fixTid){
  const B=GALI_B[iss.k]; if(!B||n<=0)return []; const out=[], v0=galiVars(iss.f), T=galiTeams(), seen=new Set();
  const r0=galRng('isp',pre,iss.id,d), st0=Math.floor(r0()*4), per={}; n=Math.min(n,16);
  for(let j=0;j<n;j++){ const r=galRng('isp',pre,iss.id,d,j), stance=GALI_STANCE[(st0+j)%4];
    /* fans of the issue clubs write; only some analysis posts come from other clubs' fans (first-person titles stay with the right club) */
    const own=fixTid!=null?fixTid:(stance!=='ana'||r()<.6?iss.tids[j%iss.tids.length]:T[Math.floor(r()*T.length)]);
    const v={...v0,WT:tnick(own)}, i=per[stance]=(per[stance]??-1)+1, title=galiTitle(B,stance,d,i,v,galiHash(iss.id)); if(!title||seen.has(title))continue; seen.add(title);
    let body=galiPick(r,B.b[stance],v)||galiFill(v.HF?'{HF}':'{K}',v)||''; let ttl=title;
    /* a game issue read the next day: 오늘 -> 어제 */
    if(d>iss.d0&&['game','rout','shut','upset'].includes(iss.k)){ ttl=ttl.replace(/오늘/g,'어제'); body=body.replace(/오늘/g,'어제'); }
    const gk=stance==='ana'?'ana':stance==='con'?(r()<.5?'pes':'gmh'):stance==='pro'?(r()<.5?'opt':'liv'):galPick(r,['liv','old']);
    const w=r()<.55?galGonik(own,gk):{...galAnon(r),tid:own};
    const other=iss.tids.find(t=>t!==own), id=pre+d+':'+iss.id+':'+j, hot=j===0&&iss.v>=50||r()<.06;
    const cm=galIssueCm(id,iss,stance,v,own,other,w,r,hot);
    const views=Math.floor((hot?900:120)+r()*(hot?2600:900)), rec=hot?Math.floor(35+r()*80):Math.floor(r()*r()*30);
    out.push(galMk({id,d,hm:galiHm(r,iss,d,id),head:stance==='ana'&&j===0&&iss.k==='news'?'정보':GALI_HEAD[stance],
      tid:own,op:other,ref:iss.pid??undefined,w,hot,views,rec,mood:stance==='pro'?'pos':stance==='con'?'neg':'mix',title:ttl,body,iss:iss.k,issue:iss.id,stance,cm})); }
  return out; }
/* 댓글: 글의 주장에 동의 · 반박 · 보충. 상대 구단 팬은 그 구단이 이슈에 들어 있을 때만 */
const GALI_SHORT={pro:['ㄹㅇ','ㅇㅈ','반박시 니말맞'],con:['ㄹㅇ','ㅇㅇ','반박시 니말맞'],ana:['3줄요약 좀','ㅇㅇ'],joke:['ㅋㅋㅋ','ㅋㅋㅋㅋㅋㅋ']};
function galIssueCm(id,iss,stance,v,own,other,writer,r,hot){
  const B=GALI_B[iss.k]; if(r()<(hot?0:.16))return [];
  const side=stance==='con'?B.N:B.P, opp=stance==='con'?B.P:B.N, L=[];
  const line=(role,bank,parent)=>{ const t=galiPick(r,bank,v); if(t&&!L.some(x=>x[1]===t))L.push(parent==null?[role,t]:[role,t,parent]); };
  if(r()<.45)line('zero',GALI_SHORT[stance]);
  if(stance==='joke'){ line('one',B.J); line('ana',B.A); if(r()<.6)line('two',r()<.5?B.P:B.N); }
  else if(stance==='ana'){ line('one',B.P); line('two',B.N); line('author',GALI_DEF.ana,L.length-1); line('three',B.A); }
  else { line('one',side); line('two',opp); line('author',GALI_DEF[stance],L.length-1); if(r()<.7)line('ana',B.A); if(r()<.4)line('three',side); }
  const cm=galDialog(id,own,other??null,writer,L,hot);
  /* 두 구단이 걸린 이슈: 그 두 구단 팬(고닉)끼리 이 이슈를 두고 언쟁 */
  if(other!=null&&B.X&&r()<(hot?.65:.32)){ const A=galGonik(own,galPick(r,['opt','pes','liv','gmh'])), Bf=galGonik(other,galPick(r,['riv','liv','gmh'])), X=B.X.map(t=>galiFill(t,v));
    if(A.nick!==Bf.nick&&X.every(Boolean)){ const at=cm.length;
      X.forEach((t,i)=>{ const w=i%2?Bf:A; cm.push({nick:w.nick,tid:w.tid,gonik:w.gonik,t,like:Math.floor(r()*30),dis:Math.floor(r()*18),cat:'mix',ago:1,fight:true,...(i?{re:true,parent:at+i-1,to:cm[at+i-1].nick}:{})}); });
      const a=galAnon(r), last=cm.length-1; cm.push({nick:a.nick+'('+a.ip+')',tid:own,t:galPick(r,['둘이 따로 글 파라','팝콘 각','숫자 들고 싸우니까 볼 만하네','이 언쟁 시즌 끝나고 다시 보자']),like:Math.floor(10+r()*30),dis:0,cat:'mix',ago:1,re:true,parent:last,to:cm[last].nick}); } }
  cm.forEach((c,i)=>{ c.ago=1+(cm.length-i)*3; });
  return cm; }

/* 하루치 이슈 글: 리그 갤러리용(n개). 순위 높은 이슈가 글을 더 받는다 */
function galIssueDay(d,n){ const I=galIssues(d); if(!I.length||n<=0)return {I,P:[]}; const W=[.38,.27,.2,.15].slice(0,I.length), s=W.reduce((a,b)=>a+b,0);
  let left=n; const cnt=I.map((x,i)=>{ const c=Math.max(2,Math.round(n*W[i]/s)); return c; }); let tot=cnt.reduce((a,b)=>a+b,0); for(let i=cnt.length-1;tot>n&&i>=0;i--)while(tot>n&&cnt[i]>2){ cnt[i]--; tot--; }
  return {I,P:I.flatMap((x,i)=>galIssuePostsFor(x,d,cnt[i],'is',null))}; }
/* 구단 갤러리 전용: 그 구단이 걸린 이슈(없으면 구단 사정) 2개 × 글 3개, 최근 사흘 */
function galClubIssuePosts(tid,before=Infinity){ const out=[]; if(!team(tid))return out;
  for(let d=G.day;d>=Math.max(0,G.day-2);d--){ if(d>=before)continue; const I=galIssues(d,tid); for(const x of I)out.push(...galIssuePostsFor(x,d,3,'ci'+tid+':',tid)); }
  return out; }
