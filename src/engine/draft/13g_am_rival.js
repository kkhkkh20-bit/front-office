/* ===== School rivalries 학교 라이벌리 (owner 12-04) =====
 Rivals:
  - traditional (AMRV_T): fixed same-city/region pairs of high schools and universities (real school names, no people). A school may have up to 2.
  - new rivals (emergent): two schools that met in a national-tournament final or semifinal twice within 3 seasons (years differ <= 2) in the last
    AMRV_E_WIN seasons. Derived on demand from G.amH finals (ch) + G.amRv.m (semis/finals recorded live); each school keeps at most AMRV_E_MAX,
    picked greedily by the latest meeting (deterministic). Traditional pairs are never duplicated as new rivals.
 Stored (only once a live season has a rival game; old saves start empty, no migration): G.amRv={r:{'A|B':{w:[A,B,T],s:[y,A,B,T],L:[[d,ra,rb,tag,inn,left]...4]}},m:[[y,k,a,b,'s'|'f']...]}
  key names sorted (A<B), w all-time, s this season, L last meetings (left = schools left in the tournament round: 2 final, 4 semi, 0 league).
 Effects (every school the same, AI and HS director alike; only in live seasons (S.live) and never in world build, so the new-game world is unchanged; no main R()):
  - rivalry game: each side gets a hashed focus swing uniform in [-AMRV_BAB,+AMRV_BAB] on in-play hit odds for that game (mean 0, rngHash per school/day).
  - school pride: last finished season's rival record (sign of W-L per rival, sum clamped to -1..1) shifts freshman school choice by AMRV_PR in
    amPickSchool's level exponent (about one school-level point) and the HS director recruiting appeal (hsdAppeal) by AMRV_HSD.
  - HS director: season goal '라이벌 ○○고 이기기' (G.hsDir.rvG={y,n,r}); judged Sep 1: beat (more wins) -> parent discontent -AMRV_G_OK, else +AMRV_G_NO.
 News (season caps via amCap on the live season): results of notable rival games (final/semi/close/extra innings) AMRV_NEWS, tournament previews AMRV_PRE.
 Pro bonds: BOND_SRC 'schrival' (라이벌 학교 출신) for pros from rival schools whose school years overlapped (birth years within 2, university 3);
  same cap logic as 84d rivals: at most 2 per player, greedy by closeness, symmetric. First meeting of such a pair in a 1군 game makes a capped story. */
const AMRV_T=[
  ['덕수고','장충고'],['경기고','서울고'],['휘문고','배재고'],['충암고','신일고'],['선린인터넷고','성남고'],['중앙고','배명고'],
  ['인천고','동산고'],['유신고','장안고'],['강릉고','원주고'],
  ['대전고','충남고'],['세광고','청주고'],['북일고','공주고'],
  ['군산상일고','전주고'],['광주제일고','동성고'],['진흥고','효천고'],
  ['경북고','대구고'],['포항제철고','경주고'],['부산고','경남고'],['개성고','부산공고'],['마산고','마산용마고'],
  ['고려대','연세대'],['동국대','한양대'],['건국대','성균관대'],['경희대','홍익대'],['인하대','단국대'],['한남대','중부대'],['원광대','우석대'],['영남대','계명대'],['동아대','경성대']];
const AMRV_BAB=.006, AMRV_PR=.05, AMRV_HSD=.08, AMRV_NEWS=6, AMRV_PRE=3, AMRV_E_MAX=2, AMRV_E_WIN=10, AMRV_G_OK=4, AMRV_G_NO=2, AMRV_BD_MAX=2;
const AMRV_CROWD=['양교 동문이 관중석을 메웠습니다','응원단 맞대결도 뜨거웠습니다','졸업생 선배들이 단체로 찾았습니다','학교 앞 상가에도 현수막이 걸렸습니다'];
function amRvOn(){ return !(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)&&!!G&&!G.amRvOff; }
const amRvPK=(a,b)=>a<b?a+'|'+b:b+'|'+a;
const amRvLv=n=>{ try{ return bondSchLv(n); }catch(e){ return null; } };
const amRvTN=k=>k==='ct'?AM_COLT.n:((AM_TOURS().find(t=>t.k===k)||{}).n||'전국대회');
const amRvRd=left=>left===2?'결승':left===4?'4강':left===8?'8강':'';
/* meetings in finals/semis per pair (finals from the league history, semis/finals recorded live) */
let _amRvE=null;
function amRvIdx(){ const H=G.amH||[], M=(G.amRv&&G.amRv.m)||[], sig=G.year+':'+H.length+':'+(H.length?H[H.length-1].y:0)+':'+M.length;
  if(_amRvE&&_amRvE.g===G&&_amRvE.sig===sig)return _amRvE;
  const T=new Map(), add=(a,b,t)=>{ for(const [x,y] of [[a,b],[b,a]]){ let L=T.get(x); if(!L)T.set(x,L=[]); if(!L.some(r=>r.n===y))L.push({n:y,t}); } };
  for(const [a,b] of AMRV_T)add(a,b,'t');
  const ev=new Map(), put=(y,k,a,b)=>{ if(!a||!b||a===b||y<G.year-AMRV_E_WIN)return; const pk=amRvPK(a,b); let L=ev.get(pk); if(!L)ev.set(pk,L=new Map()); L.set(y+':'+k,y); };
  for(const h of H)for(const k in h.ch||{}){ const x=h.ch[k]; if(x)put(h.y,k,x[0],x[1]); }
  for(const x of M)put(x[0],x[1],x[2],x[3]);
  const cand=[]; for(const [pk,L] of ev){ const ys=[...L.values()].sort((a,b)=>a-b); let hit=false; for(let i=0;i+1<ys.length;i++)if(ys[i+1]-ys[i]<=2)hit=true; if(!hit)continue; const [a,b]=pk.split('|'); if((T.get(a)||[]).some(r=>r.n===b))continue; cand.push({a,b,last:ys[ys.length-1],n:ys.length}); }
  cand.sort((x,y)=>y.last-x.last||y.n-x.n||(x.a+x.b<y.a+y.b?-1:1));
  const ne=n=>(T.get(n)||[]).filter(r=>r.t==='e').length; for(const c of cand){ if(ne(c.a)>=AMRV_E_MAX||ne(c.b)>=AMRV_E_MAX)continue; add(c.a,c.b,'e'); }
  return _amRvE={g:G,sig,T}; }
/* rivals of a school: [{n, t:'t' traditional | 'e' new}] */
function amRvOf(n){ return (amRvIdx().T.get(n)||[]).slice(); }
function amRvIs(a,b){ if(!a||!b||a===b)return null; return (amRvIdx().T.get(a)||[]).find(r=>r.n===b)||null; }
function amRvSt(){ const R=G.amRv||(G.amRv={r:{},m:[]}); R.r=R.r||{}; R.m=R.m||[]; return R; }
/* head-to-head seen from school a: {w,l,t, sw,sl,st (season sy), L:[{d,me,op,tag,inn,left}]} */
function amRvH2H(a,b){ const pk=amRvPK(a,b), o=G.amRv&&G.amRv.r&&G.amRv.r[pk], me=pk.startsWith(a+'|')?0:1, op=1-me;
  if(!o)return {w:0,l:0,t:0,sy:null,sw:0,sl:0,st:0,L:[],n:0};
  return {w:o.w[me],l:o.w[op],t:o.w[2],sy:o.s?o.s[0]:null,sw:o.s?o.s[1+me]:0,sl:o.s?o.s[1+op]:0,st:o.s?o.s[3]:0,n:o.w[0]+o.w[1]+o.w[2],
    L:(o.L||[]).map(x=>({d:x[0],me:me?x[2]:x[1],op:me?x[1]:x[2],tag:x[3],inn:x[4],left:x[5]||0}))}; }
/* ---------- game hooks (13_amateur_league) ---------- */
/* focus swing for both sides of a rival game: [home, away] or null */
function amRvMv(S,g,d){ if(!S||!S.live||!amRvOn()||!amRvIs(g.h,g.a))return null;
  const f=n=>Math.round(((rngHash('amrv',S.y,d,n)>>>0)/4294967296*2-1)*AMRV_BAB*1e5)/1e5; return [f(g.h),f(g.a)]; }
function amRvLeft(S,m){ if(!m||!m.t)return 0; const T=S.tour&&S.tour[m.t]; return T?T.cur.filter(Boolean).length:0; }
function amRvGame(S,g,d,m){ if(!S||!S.live||!amRvOn())return; const rv=amRvIs(g.h,g.a); if(!rv)return;
  const R=amRvSt(), pk=amRvPK(g.h,g.a), a=pk.split('|')[0], b=a===g.h?g.a:g.h, ra=a===g.h?g.hs:g.as, rb=a===g.h?g.as:g.hs, left=amRvLeft(S,m);
  const o=R.r[pk]||(R.r[pk]={w:[0,0,0],s:[S.y,0,0,0],L:[]}); if(!o.s||o.s[0]!==S.y)o.s=[S.y,0,0,0];
  const i=g.w===a?0:g.w===b?1:2; o.w[i]++; o.s[1+i]++; o.L.push([d,ra,rb,m.t||0,g.inn,left]); if(o.L.length>4)o.L.shift();
  const close=Math.abs(ra-rb)<=1||g.inn>9; if(!(left===2||left===4||close))return; if(!amCap(S,'rv',AMRV_NEWS))return;
  const ev=m.t?`${amRvTN(m.t)} ${amRvRd(left)||'경기'}`:m.lvl==='col'?'U-리그':'주말리그', crowd=AMRV_CROWD[(rngHash('amrvc',S.y,d,pk)>>>0)%AMRV_CROWD.length];
  const W=i===2?null:i===0?a:b, L=W===a?b:a, ws=W===a?ra:rb, ls=W===a?rb:ra;
  const t=W?`${rv.t==='e'?'새 라이벌':'라이벌전'} ${W} ${ws}:${ls} ${L} · ${ev}${g.inn>9?` ${g.inn}회`:''} · ${crowd}`:`${rv.t==='e'?'새 라이벌':'라이벌전'} ${a} ${ra}:${rb} ${b} 무승부 · ${ev}`;
  const hv=W||a, h=amRvH2H(hv,hv===a?b:a); wire('아마',t+` (통산 ${hv} ${h.w}승 ${h.l}패${h.t?` ${h.t}무`:''})`); }
/* after a tournament round (amTourAdvance): record semis/finals, preview rival semis/final */
function amRvTour(S,T,row,nx){ if(!S||!S.live||!amRvOn()||!T)return; const R=amRvSt(), left=nx.length*2;
  if(left===2||left===4)for(const x of row){ if(x[1]==null)continue; R.m.push([S.y,T.k,x[0],x[1],left===2?'f':'s']); } if(R.m.length>150)R.m.splice(0,R.m.length-150);
  if(T.ch||!(nx.length===2||nx.length===4))return;
  for(let i=0;i<nx.length;i+=2){ const a=nx[i], b=nx[i+1]; if(!a||!b)continue; const rv=amRvIs(a,b); if(!rv)continue; if(!amCap(S,'rvp',AMRV_PRE))continue; const h=amRvH2H(a,b), dd=T.days[T.rd.length];
    wire('아마',`${T.n} ${nx.length===2?'결승':'4강'} ${rv.t==='e'?'새 라이벌':'라이벌전'} 예고: ${a} vs ${b}${dd!=null?` (${dmd(dd)})`:''} · 통산 ${h.n?`${h.w}승 ${h.l}패${h.t?` ${h.t}무`:''}`:'첫 맞대결'}`); } }
/* ---------- school pride -> freshman recruiting ---------- */
const amRvPrY=()=>dobj(G.day).m>=9?G.year:G.year-1; /* the last finished (or just finished) season */
function amRvPride(n){ if(!amRvOn()||!G.amRv||!G.amRv.r)return 0; const Y=amRvPrY(); let v=0;
  for(const r of amRvOf(n)){ const h=amRvH2H(n,r.n); if(h.sy!==Y)continue; v+=Math.sign(h.sw-h.sl); } return clamp(v,-1,1); }
const amRvPrW=n=>{ const p=amRvPride(n); return p?p*AMRV_PR:0; }; /* amPickSchool exponent (level/20 units) */
/* ---------- HS director season goal ---------- */
function amRvGoalWhy(n){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; if(!amRvIs(J.n,n))return '우리 학교의 라이벌이 아닙니다.';
  const g=J.rvG; if(g&&g.y===G.year)return '올해 목표는 이미 정했습니다.'; if(dobj(G.day).m>=9)return '올 시즌이 끝났습니다. 내년 목표는 1월부터 정합니다.'; { const h=amRvH2H(J.n,n); if(h.sy===G.year&&h.sw+h.sl+h.st>0)return '올해 이미 맞붙었습니다. 첫 맞대결 전에 정합니다.'; } return ''; }
function amRvGoalSet(n){ const w=amRvGoalWhy(n); if(w)return w; const J=hsDir(); J.rvG={y:G.year,n,r:null}; J.log.push({y:G.year,t:`시즌 목표: 라이벌 ${n} 이기기`}); return ''; }
function amRvSeasonEnd(S){ if(!S||!S.live||!amRvOn())return; const J=hsDir(), g=J&&J.rvG; if(!g||g.y!==S.y||g.r!=null)return;
  const h=amRvH2H(J.n,g.n), met=h.sy===S.y&&h.sw+h.sl+h.st>0, okd=met&&h.sw>h.sl; g.r=okd?1:0;
  const d0=J.dis; J.dis=clamp((J.dis||0)+(okd?-AMRV_G_OK:AMRV_G_NO),0,100);
  J.log.push({y:S.y,t:`시즌 목표 ${okd?'달성':'실패'}: 라이벌 ${g.n} ${met?`${h.sw}승 ${h.sl}패${h.st?` ${h.st}무`:''}`:'맞대결 없음'}`});
  try{ mail(J.n,`시즌 목표 ${okd?'달성':'실패'} · 라이벌 ${g.n}`,`${S.y} 시즌 ${g.n}전 ${met?`${h.sw}승 ${h.sl}패${h.st?` ${h.st}무`:''}`:'맞대결이 없었습니다'}.\n학부모 불만 ${d0} → ${J.dis}.`,{kind:'경력'}); }catch(e){} }
/* upcoming rival games of the live season within n days (read-only: league days on a copy, tournaments from the current bracket) */
function amRvSoon(S,n){ if(!S||S.y!==G.year||S.done)return []; const out=[], S2=Object.assign({},S);
  for(let d=G.day+1;d<=G.day+n;d++){ const L=[]; try{ amLgGames(S2,d,L); }catch(e){ break; } for(const g of L){ const rv=amRvIs(g.h,g.a); if(rv)out.push({d,a:g.h,b:g.a,t:rv.t,ev:g.lvl==='col'?'U-리그':'주말리그'}); } }
  for(const T of Object.values(S.tour||{})){ if(T.ch)continue; const dd=T.days[T.rd.length]; if(dd==null||dd<G.day||dd>G.day+n)continue; const left=T.cur.filter(Boolean).length;
    for(let i=0;i<T.cur.length;i+=2){ const a=T.cur[i], b=T.cur[i+1]; const rv=a&&b&&amRvIs(a,b); if(rv)out.push({d:dd,a,b,t:rv.t,ev:`${T.n} ${amRvRd(left)||''}`.trim()}); } }
  return out.sort((x,y)=>x.d-y.d||(x.a<y.a?-1:1)); }
/* rival games played in the last n days (from the stored meetings) */
function amRvRecent(n){ const R=G.amRv&&G.amRv.r; if(!R)return []; const out=[];
  for(const pk in R){ const [a,b]=pk.split('|'); for(const x of R[pk].L||[]){ if(x[0]<G.day-n||x[0]>G.day)continue; out.push({d:x[0],a,b,ra:x[1],rb:x[2],tag:x[3],inn:x[4],left:x[5]||0,t:(amRvIs(a,b)||{}).t||'t'}); } }
  return out.sort((x,y)=>y.d-x.d||(x.a<y.a?-1:1)); }
/* ---------- pro bonds: 라이벌 학교 출신 ---------- */
let _amRvB=null;
function amRvBondIdx(){ const sig=bondSig()+':'+amRvIdx().sig; if(_amRvB&&_amRvB.g===G&&_amRvB.sig===sig)return _amRvB.m;
  const I=bondIdx(), by=new Map(); for(const [id,m] of I.me){ let L=by.get(m.s); if(!L)by.set(m.s,L=[]); L.push(id); }
  const cand=[]; const seen=new Set();
  for(const [s,L] of by){ for(const r of amRvOf(s)){ const pk=amRvPK(s,r.n); if(seen.has(pk))continue; seen.add(pk); const M=by.get(r.n); if(!M)continue; const lv=I.me.get(L[0]).lv, gap=lv==='hs'?2:3;
      for(const ia of L)for(const ib of M){ const ma=I.me.get(ia), mb=I.me.get(ib), dy=Math.abs(ma.by-mb.by); if(dy>gap)continue; const p=G.players[ia], q=G.players[ib]; if(!p||!q)continue;
        cand.push({a:Math.min(ia,ib),b:Math.max(ia,ib),s:dy*2+(bondPG(p)===bondPG(q)?0:3)+Math.abs((p.pot||0)-(q.pot||0))*.1}); } } }
  const m=new Map(), n=id=>(m.get(id)||[]).length;
  for(const c of cand.sort((x,y)=>x.s-y.s||x.a-y.a||x.b-y.b)){ if(n(c.a)>=AMRV_BD_MAX||n(c.b)>=AMRV_BD_MAX)continue; for(const [x,y] of [[c.a,c.b],[c.b,c.a]]){ let L=m.get(x); if(!L)m.set(x,L=[]); L.push(y); } }
  _amRvB={g:G,sig,m}; return m; }
function amRvBonds(p){ if(!p||p.foreign)return []; const I=bondIdx(), me=I.me.get(p.id); if(!me)return [];
  return (amRvBondIdx().get(p.id)||[]).map(id=>{ const q=G.players[id], mq=I.me.get(id); return q&&mq?{k:'schrival',id:'pl:'+q.id,pid:q.id,n:q.name,why:`${me.s}·${mq.s} 라이벌 학교 출신`,link:{a:'player',v:String(q.id)}}:null; }).filter(Boolean); }
try{ BOND_SRC.push(amRvBonds); BOND_L.schrival='라이벌 학교 출신'; if(!BOND_ORD.includes('schrival'))BOND_ORD.splice(BOND_ORD.indexOf('riv')+1,0,'schrival'); BD_CAP.u.srv=2; BD_CAP.a.srv=2; }catch(e){}
/* first 1군 meeting of a rival-school pair in a season: both appeared in the same game (storyGame runs per player; the home side is seen first) */
let _amRvD=null;
function amRvProMeet(p,day,opp){ if(!bondOn()||!p||p.team==null||p.foreign||opp==null||period()!=='season')return;
  if(!_amRvD||_amRvD.g!==G||_amRvD.d!==day)_amRvD={g:G,d:day,s:new Set()}; _amRvD.s.add(p.team+':'+p.id);
  for(const id of amRvBondIdx().get(p.id)||[]){ const q=G.players[id]; if(!q||q.team!==opp||!_amRvD.s.has(opp+':'+q.id))continue;
    const me=(p.team===G.user||q.team===G.user)&&!G.unemp; if(!me&&Math.max(ovr(p),ovr(q))<58)continue; if(!bondEvTake('srv',me,'s'+relPK('pl:'+p.id,'pl:'+q.id)))continue;
    const I=bondIdx(), sp=I.me.get(p.id).s, sq=I.me.get(q.id).s, lv=bondSchLv(sp)==='hs'?'고교':'대학', u=q.team===G.user?q:p, o=u===p?q:p, su=u===p?sp:sq, so=u===p?sq:sp;
    const t=`${lv} 시절 라이벌 ${su} vs ${so} 출신 맞대결: ${u.name}·${o.name}`;
    withRng(rngHash('amrvpro',p.id,q.id,day),()=>{ if(me)news('선수',t,`${dmd(day)} ${tshort(u.team)}의 ${u.name}(${posLabel(u)})과 ${tshort(o.team)}의 ${o.name}(${posLabel(o)})이 1군에서 만났습니다. ${su}·${so}는 ${lv} 야구의 오랜 라이벌입니다.`,0,{ref:u.id,tid:u.team}); else wire('선수',t,{tid:p.team,ref:p.id}); }); } }
(function(){ try{ const f=storyGame; storyGame=function(p,x,day,opp){ const r=f.apply(this,arguments); try{ amRvProMeet(p,day,opp); }catch(e){} return r; }; }catch(e){} })();
