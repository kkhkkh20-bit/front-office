/* ===== Overseas league news (12-19) =====
   Each overseas league gets its own news feed, made like the domestic league feed (95_kbo_news): game records
   from the stored box scores (35zq), win and losing streaks, long injuries, division leader changes each week
   and the champion. No randomness at all: everything is read from games already played. Nothing runs while the
   world is built (WORLD_BUILD) or before the overseas leagues exist. Store: G.ovln = {v, seq, n:[items], s:{season
   state}}; an item is {i, d, lg, c, t, cl club index, ref domestic player id, big}. Old saves start with an empty
   feed on their next day (no migration). The domestic 해외 뉴스 screen (16f) reads it through kbnWorld. */
const OVLN={v:1,keep:240,perLg:80,recDay:3,win:[7,10,13,16],lose:[10,13,16],injD:20,minGp:20};
/* c: kr 국내 리그 출신 · lg 순위·리그 · rec 기록 · inj 부상 · mv 이적·포스팅 */
/* categories: KBN_WCATS (95_kbo_news) */
function ovlnOff(){ return WORLD_BUILD>0||!G.ovl; }
function ovlnStore(){ const N=G.ovln=G.ovln||{v:OVLN.v,seq:0,n:[],s:{}}; if(!Array.isArray(N.n))N.n=[]; if(!N.s||N.s.y!==G.year)N.s={y:G.year,last:{},st:{},ld:{},wk:null,ch:{}}; return N; }
function ovlnPrune(N){ const per={}; N.n=N.n.filter(x=>(per[x.lg]=(per[x.lg]||0)+1)<=OVLN.perLg).slice(0,OVLN.keep); }
function ovlnAdd(lg,c,t,o){ if(ovlnOff()||!lg||!t)return null; o=o||{}; const N=ovlnStore(); if(N.n.some(x=>x.t===t&&G.day-x.d<30))return null;
  const it={i:++N.seq,d:G.day,lg,c,t}; if(o.cl!=null)it.cl=o.cl; if(o.ref!=null)it.ref=o.ref; if(o.big)it.big=1;
  N.n.unshift(it); ovlnPrune(N); return it; }
const ovlnNm=(lg,i)=>{ try{ return ovlNm(lg,i)||''; }catch(e){ return ''; } };
const ovlnLbl=lg=>OVL_LBL[lg]||lg;
/* a domestic player id when the line belongs to a player the domestic game knows (a Korean player abroad) */
const ovlnRef=id=>id!=null&&G.players&&G.players[id]?id:null;
/* one game day of one league: streaks, then at most OVLN.recDay records, then long injuries */
function ovlnGames(lg,L){ const N=ovlnStore(), S=N.s.st[lg]=N.s.st[lg]||{}, rec=[];
  for(const b of L){
    for(const [me,op,mine,theirs] of [[b.h,b.a,b.rh,b.ra],[b.a,b.h,b.ra,b.rh]]){
      const k=String(me), p=S[k]||0, n=mine>theirs?(p>0?p+1:1):mine<theirs?(p<0?p-1:-1):0; S[k]=n;
      if(n>0&&OVLN.win.includes(n))ovlnAdd(lg,'rec',`${ovlnNm(lg,me)}, ${n}연승`,{cl:me,big:n>=10});
      if(n<0&&OVLN.lose.includes(-n))ovlnAdd(lg,'rec',`${ovlnNm(lg,me)}, ${-n}연패`,{cl:me}); }
    for(const s of ['h','a']){ const cl=b[s], op=b[s==='h'?'a':'h'], P=b.p[s]||[], B=b.b[s]||[];
      if(P.length===1){ const x=P[0]; if(x[2]>=27&&x[4]===0)rec.push({w:x[3]===0?100:60,t:x[3]===0?`${x[1]}(${ovlnNm(lg,cl)}), ${ovlnNm(lg,op)} 상대 노히트노런`:`${x[1]}(${ovlnNm(lg,cl)}), ${ovlnNm(lg,op)} 상대 완봉승 · ${x[7]}탈삼진`,cl,ref:ovlnRef(x[0]),big:x[3]===0}); }
      for(const x of P)if(x[7]>=14)rec.push({w:40+x[7],t:`${x[1]}(${ovlnNm(lg,cl)}), 한 경기 ${x[7]}탈삼진`,cl,ref:ovlnRef(x[0])});
      for(const x of B){ const one=x[5]-x[10]-x[11]-x[6];
        if(x[5]>=1&&x[10]>=1&&x[11]>=1&&x[6]>=1&&one>=1)rec.push({w:90,t:`${x[1]}(${ovlnNm(lg,cl)}), 사이클링 히트`,cl,ref:ovlnRef(x[0]),big:true});
        else if(x[6]>=3)rec.push({w:50+x[6]*5,t:`${x[1]}(${ovlnNm(lg,cl)}), 한 경기 홈런 ${x[6]}개`,cl,ref:ovlnRef(x[0])});
        else if(x[5]>=5)rec.push({w:45,t:`${x[1]}(${ovlnNm(lg,cl)}), 한 경기 ${x[5]}안타`,cl,ref:ovlnRef(x[0])});
        else if(x[7]>=7)rec.push({w:44,t:`${x[1]}(${ovlnNm(lg,cl)}), 한 경기 ${x[7]}타점`,cl,ref:ovlnRef(x[0])}); } }
    for(const [side,id,name,w,days] of b.ij||[])if(days>=OVLN.injD){ const cl=b[side]; ovlnAdd(lg,'inj',`${name}(${ovlnNm(lg,cl)}), ${w||'부상'}으로 ${days>=56?Math.round(days/30)+'개월':Math.round(days/7)+'주'}쯤 이탈`,{cl,ref:ovlnRef(id)}); } }
  rec.sort((x,y)=>y.w-x.w).slice(0,OVLN.recDay).forEach(r=>ovlnAdd(lg,'rec',r.t,{cl:r.cl,ref:r.ref,big:r.big})); }
/* every week in the season: a new division leader; once a season: the champion */
function ovlnWeek(lg){ const N=ovlnStore(); let T=null; try{ T=ovlTable(lg,G.year); }catch(e){} if(!T)return;
  const ps=T.S&&(T.S.gm&&T.S.gm.ps||T.S), ch=ps&&ps.ch;
  if(ch!=null&&!T.live&&!N.s.ch[lg]){ N.s.ch[lg]=1; ovlnAdd(lg,'lg',`${ovlnNm(lg,ch)}, ${G.year} ${OVL_PS[lg]||'포스트시즌'} 우승`,{cl:ch,big:true}); }
  if(!T.live||T.gp<OVLN.minGp)return; const D0=N.s.ld[lg]=N.s.ld[lg]||{};
  T.div.forEach((D,k)=>{ const top=D.L[0]; if(!top)return; const was=D0[k]; D0[k]=top.i; if(was==null||was===top.i)return;
    ovlnAdd(lg,'lg',`${ovlnNm(lg,top.i)}, ${T.div.length>1?D.nm+' ':''}선두로 올라섰습니다(${top.w}승 ${top.l}패)`,{cl:top.i}); }); }
/* daily (07_daily): read the box scores stored since the last pass, then the weekly table */
function ovlnDaily(){ if(ovlnOff())return; const N=ovlnStore();
  for(const lg of Object.keys(G.ovbx||{}))try{ const B=G.ovbx[lg]; if(!B||B.y!==G.year||!B.m)continue; const last=N.s.last[lg]??-1;
    const by=new Map(); for(const [k,b] of Object.entries(B.m))if(b&&b.d>last&&b.d<=G.day){ if(!by.has(b.d))by.set(b.d,[]); by.get(b.d).push([k,b]); }
    for(const d of [...by.keys()].sort((a,b)=>a-b)){ ovlnGames(lg,by.get(d).sort((x,y)=>x[0]<y[0]?-1:x[0]>y[0]?1:0).map(x=>x[1])); N.s.last[lg]=d; } }catch(e){}
  const wk=Math.floor(G.day/7); if(N.s.wk!==wk){ N.s.wk=wk; for(const lg of OVL_LGS)if(G.ovl[lg])try{ ovlnWeek(lg); }catch(e){} } }
/* which league a one-line wire item is about (awards, bodies, champions carry the league's name) */
function ovlnLgOf(t){ t=String(t||''); for(const lg of OVL_LGS){ const names=[OVL_LBL[lg],lgName(lg),typeof KBN_LG!=='undefined'?KBN_LG[lg]:null].filter(Boolean); if(names.some(n=>t.includes(n)))return lg; } return null; }
function ovlnWireCat(t){ return /시상|올스타|명예의 전당|우승|커미셔너|노사|협약|선수회|선수연맹|직장폐쇄|파업/.test(String(t||''))?'lg':'mv'; }
/* the feed for one league (or all): this module's items; 16f merges them with the older world items */
function ovlnFeed(f){ f=f||{}; const N=G.ovln; if(!N||!Array.isArray(N.n))return []; return N.n.filter(x=>(!f.lg||x.lg===f.lg)&&(!f.c||f.c==='all'||x.c===f.c)&&(f.cl==null||x.cl===f.cl)); }
