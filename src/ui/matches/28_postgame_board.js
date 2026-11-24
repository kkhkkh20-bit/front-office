/* ---------- 경기 후 전광판(사용자 11-18) ----------
   "경기가 끝나면 전광판처럼 한눈에: 누가 승·패, 어느 이닝에 점수를 냈는지."
   그래픽 중계 마지막 화면, 문자 중계 끝, 경기 결과 카드, 박스스코어 맨 위(다른 구단끼리 경기 포함)에 같은 판을 쓴다.
   이닝 점수(연장·치르지 않은 9회말 X) · R/H/E/B · 승·패·세·홀 · 결승타 · 홈런(시즌 n호) · 경기 MVP · 구장·관중.
   기록은 경기 기록(g.line·g.hits·박스스코어·g.pg)만 읽는다. g.pg가 없는 옛 기록은 남은 타석 기록에서 다시 계산한다. */
const PGB_KIND={'1B':'안타','2B':'2루타','3B':'3루타','HR':'홈런','BB':'볼넷','HBP':'몸에 맞는 공','SF':'희생플라이','SAC':'희생번트','GB':'땅볼','FB':'뜬공','LD':'직선타','PU':'뜬공','OUT':'타점'};
const _pgbC=new WeakMap(); /* 경기마다 한 번만 요약(같은 경기·같은 장면 수면 다시 계산하지 않는다, 성능 11-18) */
function pgbFacts(g){ let s=g.pg; if(!s||(!s.hr&&!s.gw)){ const n=(g.pbp||[]).length, c=_pgbC.get(g); if(c&&c.pg===g.pg&&c.n===n)return c.s; try{ s=Object.assign({},s||{},pgSum(g,false)); }catch(e){ s=s||{}; } _pgbC.set(g,{pg:g.pg,n,s}); } return s; }
function pgbName(g,id){ try{ const q=['h','a'].map(k=>g.box[k]).flatMap(B=>[...(B.bat||[]),...(B.pit||[])]).find(x=>x.id===id); return (q&&q.n)||G.players[id]?.name||''; }catch(e){ return G.players[id]?.name||''; } }
function pgbSideOf(g,id){ return (g.box.a.bat||[]).some(x=>x.id===id)||(g.box.a.pit||[]).some(x=>x.id===id)?'a':'h'; }
function pgbInn(h){ return `${Math.floor(h/2)+1}회${h%2?'말':'초'}`; }
/* opts.slim: 머리(큰 점수·팀)를 빼고 이닝 표·결정 투수만(이미 점수를 크게 보여 주는 카드 안) */
function pgBoard(g,opts){ if(!g||!g.line||!g.box)return ''; opts=opts||{};
  try{
  const n=Math.max(9,g.line.a.length,g.line.h.length), cols=[...Array(n).keys()], tie=g.hs===g.as, win=tie?null:g.hs>g.as?'h':'a';
  const sum0=L=>(L||[]).reduce((a,v)=>a+(typeof v==='number'?v:0),0);
  const hasE=(g.box.h.bat||[]).some(b=>b.e!=null), E=k=>boxTeamE(g.box[k]), B=k=>(g.box[k].bat||[]).reduce((a,b)=>a+(b.bb||0)+(b.hbp||0),0);
  const H=k=>g.hits&&g.hits[k]?sum0(g.hits[k]):(g.box[k].bat||[]).reduce((a,b)=>a+(b.h||0),0);
  const tid=k=>k==='h'?g.home:g.away, R=k=>k==='h'?g.hs:g.as;
  const cell=(k,i)=>{ const v=g.line[k][i]; if(v==='X')return '<i class="pgb-x">X</i>'; if(v==null)return '<i class="pgb-no"></i>'; return `<i class="${v>0?'pgb-on':''}">${v}</i>`; };
  const nameCol=`<div class="pgb-col pgb-tcol"><i class="hd">팀</i>${['a','h'].map(k=>`<i class="tn${win===k?' w':''}${tid(k)===G.user?' me':''}" style="--tc:${pgbCol(tid(k))}">${esc(tshort(tid(k)))}</i>`).join('')}</div>`;
  const innCols=`<div class="pgb-inn" tabindex="0" aria-label="이닝별 점수">${cols.map(i=>`<div class="pgb-col${i>=9?' ex':''}"><i class="hd">${i+1}</i>${cell('a',i)}${cell('h',i)}</div>`).join('')}</div>`;
  const tot=(lab,f,cls,ti)=>`<div class="pgb-col ${cls||''}"><i class="hd"${ti?` title="${ti}"`:''}>${lab}</i>${['a','h'].map(k=>`<i>${f(k)}</i>`).join('')}</div>`;
  const totCols=`<div class="pgb-tot">${tot('R',R,'r','득점')}${tot('H',H,'','안타')}${hasE?tot('E',E,'','실책'):''}${tot('B',B,'','4사구(볼넷+몸에 맞는 공)')}</div>`;
  const grid=`<div class="pgb-grid" role="table" aria-label="이닝별 점수 전광판">${nameCol}${innCols}${totCols}</div>`;
  /* 결정 투수 */
  const S=pgbFacts(g), rec=S.rec||{}; const pits=['a','h'].flatMap(k=>(g.box[k].pit||[]).map(q=>({...q,k})));
  const recTxt=(q,d)=>{ const r=rec[q.id]; if(!r)return ''; return d==='승'||d==='패'?`${r[0]}승 ${r[1]}패${r[2]?` ${r[2]}세`:''}`:d==='세'?`시즌 ${r[2]}세이브`:`시즌 ${r[3]}홀드`; };
  const dec=(d,lab,cls)=>{ const L=pits.filter(q=>q.d===d); if(!L.length)return ''; return `<span class="pgb-d ${cls}"><em>${lab}</em>${L.map(q=>`<button data-a="player" data-v="${q.id}" style="--tc:${pgbCol(tid(q.k))}"><b>${esc(pgbName(g,q.id))}</b><small>${esc(tshort(tid(q.k)))}${recTxt(q,d)?` · ${recTxt(q,d)}`:''}</small></button>`).join('')}</span>`; };
  const decs=[dec('승','승','w'),dec('패','패','l'),dec('세','세','s'),dec('홀','홀드','hd')].filter(Boolean).join('');
  /* 결승타·홈런·MVP */
  const info=[];
  if(win){ const gw=S.gw; if(gw&&gw[1]!=null)info.push(`<span class="pgb-i"><em>결승타</em><button data-a="player" data-v="${gw[1]}"><b>${esc(pgbName(g,gw[1]))}</b></button><small>${pgbInn(gw[0])} ${esc(PGB_KIND[gw[2]]||'타점')}</small></span>`);
    else if(!S.gw&&!(g.pbp&&g.pbp.length)&&!g.pg){ const k=typeof gmKey==='function'?gmKey(g):{}; if(k.gw)info.push(`<span class="pgb-i"><em>결승</em><small>${esc(k.gw)}</small></span>`); }
    else info.push('<span class="pgb-i"><em>결승타</em><small>없음</small></span>'); }
  { let L=(S.hr||[]).map(x=>({h:x[0],id:x[1],r:x[2],n:x[3]}));
    if(!L.length&&!(g.pbp&&g.pbp.length)&&!g.pg)for(const k of ['a','h'])for(const b of g.box[k].bat||[])for(let j=0;j<(b.hr||0);j++)L.push({h:null,id:b.id,r:0,n:null}); /* 문자 기록이 지워진 옛 경기: 이닝 없이 */
    if(L.length)info.push(`<span class="pgb-i pgb-hr"><em>홈런</em>${L.map(x=>`<button data-a="player" data-v="${x.id}" style="--tc:${pgbCol(tid(pgbSideOf(g,x.id)))}"><b>${esc(pgbName(g,x.id))}</b><small>${x.h!=null?pgbInn(x.h):''}${x.r>1?` ${x.r===4?'만루':x.r+'점'}`:x.h!=null?' 솔로':''}${x.n?` · 시즌 ${x.n}호`:''}</small></button>`).join('')}</span>`); }
  { let m=null; try{ m=typeof gameMvpOf==='function'?gameMvpOf(g):null; }catch(e){}
    if(m)info.push(`<span class="pgb-i pgb-mvp"><em>경기 MVP</em><b>${esc(m.n)}</b><small>${esc(tshort(m.t))} · ${esc(m.line||'')}</small></span>`);
    else if(g.pbp&&g.pbp.length&&typeof gameMvp==='function'){ try{ const t=gameMvp(g); if(t&&t.p)info.push(`<span class="pgb-i pgb-mvp"><em>오늘의 선수</em><button data-a="player" data-v="${t.p.id}"><b>${esc(t.p.name)}</b></button></span>`); }catch(e){} } }
  const xi=Math.max(g.line.a.length,g.line.h.length);
  const meta=[(()=>{ try{ return typeof stadNameAt==='function'?stadNameAt(g.home,g.day):stadName(g.home); }catch(e){ return ''; } })(), g.day!=null?dstr(g.day):'', g.att?`관중 ${g.att.toLocaleString('ko-KR')}명${g.so?'(매진)':''}`:''].filter(Boolean).map(esc).join(' · ');
  const st=tie?'무승부':xi>9?`연장 ${xi}회 · 경기 종료`:'경기 종료';
  const tm=k=>`<div class="pgb-tm ${k}${win===k?' w':win?' l':''}" style="--tc:${pgbCol(tid(k))}">${badge(tid(k),opts.small?28:40)}<span><b>${esc(tname(tid(k)))}</b><small>${k==='a'?'원정':'홈'}${win===k?' · 승리':win?' · 패배':''}</small></span></div>`;
  const head=opts.slim?'':`<header class="pgb-head">${tm('a')}<div class="pgb-sc"><span class="pgb-led${win==='a'?' w':''}">${g.as}</span><i>:</i><span class="pgb-led${win==='h'?' w':''}">${g.hs}</span><em>${esc(st)}</em></div>${tm('h')}</header>${meta?`<div class="pgb-meta">${g.kind?`<b>${esc(g.kind)}</b> · `:''}${meta}</div>`:''}`;
  return `<section class="pgb${opts.slim?' slim':''}${opts.cls?' '+opts.cls:''}" aria-label="경기 결과 전광판">${head}${grid}${decs?`<div class="pgb-decs">${decs}</div>`:''}${info.length&&!opts.noInfo?`<div class="pgb-info">${info.join('')}</div>`:''}${opts.slim||opts.noMgr?'':pgMgrCard(g)}</section>`;
  }catch(e){ console.error(e); return typeof lineScore==='function'?lineScore(g,null):''; }
}
/* ---------- 감독의 판단(개선 기획 P0-1) ----------
   경기 기록의 사건(g.ev)과 박스스코어만 읽어, 감독이 경기 중 내린 교체·작전과 그 결과를 3줄 카드로 보여 준다.
   엔진·난수를 건드리지 않고 이미 남은 기록만 쓴다. 우리 구단 감독의 판단만 모은다 */
const PGB_MGR=/투수 교체|대타:|수비 강화|주전 휴식 교체|총력전|강판|필승조 투입|비상 계속 투구|희생번트/;
function pgMgrLog(g){
  if(!g||!g.ev||!g.box||G.user==null)return []; const mine=g.home===G.user?'h':g.away===G.user?'a':null; if(!mine)return [];
  const B=g.box[mine]||{}, who=nm=>{ const P=(B.pit||[]).find(x=>x.n&&nm.includes(x.n)); if(P)return {k:'pit',x:P}; const T=(B.bat||[]).find(x=>x.n&&nm.includes(x.n)); return T?{k:'bat',x:T}:null; };
  /* 그 이닝에 들어갈 때의 점수: 이닝 점수 누계로 센다(선수 기록만 읽고 경기 흐름은 건드리지 않는다) */
  const ln=g.line||{a:[],h:[]};
  const prev=h=>{ let a=0,b=0; for(let i=0;i<Math.floor(h/2);i++){ a+=ln.a[i]||0; b+=ln.h[i]||0; } return {a,h:b}; };
  const scoreTxt=h=>{ const s=prev(h), o=mine==='h'?(s.h-s.a):(s.a-s.h); const t=`${s.a}-${s.h}`; return o>0?`${t} 리드`:o<0?`${t} 열세`:`${t} 동점`; };
  const L=[];
  for(const e of g.ev){ if(!e||typeof e.t!=='string'||!PGB_MGR.test(e.t))continue;
    const w=who(e.t); if(!w)continue; /* 이름을 박스에서 찾지 못한 사건은 우리 쪽으로 단정하지 않는다 */
    let res='';
    if(w.k==='pit')res=`${w.x.outs?ipStr(w.x.outs):'0'}이닝 ${w.x.er||0}자책`;
    else res=`${w.x.ab||0}타수 ${w.x.h||0}안타${w.x.rbi?` ${w.x.rbi}타점`:''}`;
    L.push({inn:e.h==null?null:e.h,ctx:e.h==null?'':scoreTxt(e.h),t:e.t,res}); if(L.length>=8)break; }
  return L; }
function pgMgrCard(g){
  const L=pgMgrLog(g); if(!L.length)return '';
  return `<section class="pgb-mgr" aria-label="감독의 판단"><h3>감독의 판단 <span>${L.length}건</span></h3><ol>${L.map(x=>`<li><b>${x.inn==null?'':esc(pgbInn(x.inn))}</b><span>${esc(x.t)}${x.ctx?` <i class="pgb-mgr-c">${esc(x.ctx)}</i>`:''}</span><em>${esc(x.res)}</em></li>`).join('')}</ol><p class="pgb-mgr-n">교체와 작전은 감독 권한입니다. 결과와 근거를 여기서 봅니다.</p></section>`; }
function pgbCol(tid){ try{ const t=G.teams[tid]; return t?tpal(t)[3]:'#888'; }catch(e){ return '#888'; } }
