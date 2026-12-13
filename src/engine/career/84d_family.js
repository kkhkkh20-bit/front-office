/* ===== Family ties (owner 12-04, FM "son of ..."): a few new amateurs each year are the son, nephew or younger brother of someone in our world =====
 Store: amateur entry e.fam / player p.fam = {k,rel}. k = the relative's person key (personNetworkKey: 'pl:<id>' for active/archived players and OBs
   with a numeric fid, 'ob:<ob id>' for the seeded early-league OBs); rel = 'father'|'uncle'|'brother'. amMat copies e.fam to the prospect.
   The older 2nd-generation draft sons (33_ob sonMake, p.father = OB id) read through famOf as rel 'father'. Old saves: a missing fam means none, nothing to migrate.
 Generation: famYear from amYearStart (Jan 1) over the freshly generated HS/college entrants; famBoot once (first played day, or the first Jan 1 of an old save)
   for the classes already in school and the current draft class (no renames there). Per pass FAM_N = 2-4 ties (mean ~2.6, about one class a year).
   The relative is drawn first, weighted to notable careers (WAR, seasons, awards, hall of fame, club legend/symbol/favourite tier); the youth is a
   same-surname entrant of a fitting age (given name differs), else a fresh entrant renamed to the relative's surname (brothers: half share the first given syllable).
   Father 60% (retired) / uncle 20% (retired) / brother 20% (active pro). Age gap father 21-45, uncle 10-45, brother 2-12. Domestic only. A relative has at most
   two kids (a brother one). All randomness inside withRng(rngHash('fam1204',...)); off in WORLD_BUILD and HSD replays: the new-game world and main RNG are unchanged.
 Effects, the same rule for every club (no RNG):
   - the relative heads the youth's 좋아하는 인물 and the youth is on the relative's list (relLikes, 84b);
   - affinity clubs: the relative is a leg/sym/fav club figure there (22e), plays there now, or works there (manager, coach, GM, scout, front office).
     FA appeal +FAM_FA (0.03, the size of a home-region tie) and, when that club drafts him, morale +FAM_MOR (4, like a GM visit).
   - news for our pick / debut, wire line for other clubs. */
const FAM_REL={father:['아들','아버지'],uncle:['조카','삼촌'],brother:['동생','형']}; /* [the youth as seen from the relative, the relative as seen from the youth] */
const FAM_GAP={father:[21,45],uncle:[10,45],brother:[2,12]}, FAM_FA=.03, FAM_MOR=4;
function famOn(){ return !(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)&&!(typeof HSD_REPLAY!=='undefined'&&HSD_REPLAY>0)&&!!(typeof G!=='undefined'&&G&&G.teams); }
function famObKey(o){ if(!o)return null; try{ return personNetworkKey(o,'ob'); }catch(e){ return null; } }
/* the tie of a player or amateur entry (new fam first, then the 11-09r OB son) */
function famOf(p){ if(!p)return null; if(p.fam&&p.fam.k&&FAM_REL[p.fam.rel])return p.fam;
  if(p.father){ const o=(G.ob||[]).find(o=>o.id===p.father), k=famObKey(o); if(k)return {k,rel:'father',old:1}; } return null; }
/* family-fix 12-13: a storyline birth (31 slBaby) did (k||0)+1 on the tie key, so 'pl:5' became 'pl:51' (one '1' per birth) and the tie vanished.
   Only repair unresolved keys with one possible person after removing trailing '1's. Multiple matches cannot identify the original relative.
   Marks kc (births = '1's stripped) on repair; idempotent, RNG-free */
function famKeyFix(){ for(const p of Object.values(G.players||{})){ const f=p&&p.fam; if(!f||typeof f.k!=='string'||!FAM_REL[f.rel]||f.kc!=null||f.b==null||famWho(f.k))continue;
    let c=f.k, i=0, match=null;
    while(/:.*1$/.test(c)&&c.length>4){
      c=c.slice(0,-1); i++;
      if(!famWho(c))continue;
      if(match){ match=null; break; }
      match={k:c,kc:i};
    }
    if(match)Object.assign(f,match);
  } }
/* who the relative is now: name, role word, card link */
function famWho(k){ if(!k||typeof k!=='string')return null; const i=k.indexOf(':'), kind=k.slice(0,i), v=k.slice(i+1);
  const obRole=o=>{ try{ const w=obWhere(o); if(w&&w.k&&w.k!=='free'&&w.t)return w.t; }catch(e){} return '은퇴 선수'; };
  if(kind==='ob'){ const o=(G.ob||[]).find(o=>o.id===v); return o?{n:o.name,r:obRole(o),link:{a:'person',v:'ob:'+o.id},ob:o}:null; }
  if(kind!=='pl')return null; const id=+v, p=G.players[id], o=(G.ob||[]).find(o=>o.fid===id)||null;
  if(p&&!p.prospect)return {n:p.name,r:p.team!=null?tshort(p.team)+' 선수':'무적 선수',link:{a:'player',v:String(id)},p,ob:o};
  const a=G.arch&&G.arch[id]; if(a)return {n:a.name,r:o?obRole(o):'은퇴 선수',link:{a:'player',v:String(id)},arch:a,ob:o};
  if(o)return {n:o.name,r:obRole(o),link:{a:'person',v:'ob:'+o.id},ob:o}; return null; }
function famWhereP(p){ return p.prospect||p.fdPool?(p.school||'아마추어'):p.team!=null?tshort(p.team):'무적'; }
/* relative key -> kids [{id,n,rel,where,link}] (players incl. prospects, and amateur entries still in school) */
let _famK=null;
function famKidsIdx(){ const L=(G.amU&&G.amU.L)||{}, sig=G.day+':'+Object.keys(G.players).length+':'+Object.keys(L).length+':'+(G.famN||0);
  if(_famK&&_famK.g===G&&_famK.sig===sig)return _famK.m; const m=new Map(), add=(k,x)=>{ if(!m.has(k))m.set(k,[]); m.get(k).push(x); };
  for(const p of Object.values(G.players)){ if(!p||(!p.fam&&!p.father))continue; const f=famOf(p); if(f)add(f.k,{id:p.id,n:p.name,rel:f.rel,where:famWhereP(p),link:{a:'player',v:String(p.id)}}); }
  for(const e of Object.values(L))if(e&&e.fam&&e.fam.k)add(e.fam.k,{id:e.id,n:e.n,rel:e.fam.rel,where:e.s||'',link:{a:'amP',v:String(e.id)},e:1});
  _famK={g:G,sig,m}; return m; }
function famKids(k){ return k?(famKidsIdx().get(k)||[]):[]; }
/* figure rows of a club that are this relative */
function famFigHit(x,k,W){ return x&&x.tier!=='dis'&&((x.src==='ob'&&W&&W.ob&&x.ob===W.ob.id)||(x.src==='staff'&&x.key===k)); }
function famLegend(k,W){ if(W&&W.ob&&W.ob.hof)return true; for(const t of G.teams){ let L=[]; try{ L=clubFigures(t.id); }catch(e){} if(L.some(x=>x.tier==='leg'&&famFigHit(x,k,W)))return true; } return false; }
/* affinity clubs [{tid,w}] (cached per day) */
let _famC=null;
function famClubs(p){ const f=famOf(p); if(!f)return []; if(!_famC||_famC.g!==G||_famC.d!==G.day)_famC={g:G,d:G.day,m:new Map()}; const ck=p.id+'|'+f.k; if(_famC.m.has(ck))return _famC.m.get(ck);
  const W=famWho(f.k), out=new Map(), add=(t,w)=>{ if(t!=null&&team(t)&&!out.has(t))out.set(t,w); };
  if(W){ if(W.p&&W.p.team!=null)add(W.p.team,'뛰는 구단');
    if(W.ob){ try{ const w=obWhere(W.ob); if(w&&w.tid!=null&&['mgr','gm','coach','scout','front'].includes(w.k))add(w.tid,'일하는 구단'); }catch(e){} }
    for(const t of G.teams){ let L=[]; try{ L=clubFigures(t.id); }catch(e){} if(L.some(x=>famFigHit(x,f.k,W)))add(t.id,'인연 깊은 구단'); } }
  const r=[...out].map(([tid,w])=>({tid,w})); _famC.m.set(ck,r); return r; }
/* FA appeal part (faAppeal, every club the same) */
function famFaPart(p,tid){ if(!p||(!p.fam&&!p.father))return null; const c=famClubs(p).find(x=>x.tid===tid); if(!c)return null; const f=famOf(p), W=famWho(f.k);
  return [`가족 인연(${FAM_REL[f.rel][1]} ${W?W.n:''} · ${c.w})`,FAM_FA]; }
/* 좋아하는 인물 rows (84b relLikes puts them first) */
function famLikeRows(k){ const out=[]; if(!k||typeof k!=='string'||k==='me')return out;
  if(k.startsWith('pl:')){ const p=G.players[+k.slice(3)], f=famOf(p); if(f){ const W=famWho(f.k); if(W)out.push({k:f.k,n:W.n,r:W.r,w:FAM_REL[f.rel][1],link:W.link,me:false}); } }
  for(const c of famKids(k))out.push({k:'pl:'+c.id,n:c.n,r:c.where,w:FAM_REL[c.rel][0],link:c.link,me:false});
  return out; }
/* ----- generation ----- */
const famSurOk=n=>typeof n==='string'&&/^[가-힣]{2,4}$/.test(n);
function famW(war,ys,aw,hof,fig){ if(!((ys||0)>=3||(war||0)>=3||fig))return 0; return .3+Math.max(0,war||0)/6+(ys||0)/5+(aw||0)*.5+(hof?4:0)+(fig||0); }
function famCands(Y){ const M=new Map(), fig={};
  try{ for(const t of G.teams)for(const x of clubFigures(t.id)){ if(x.tier==='dis')continue; const o=x.src==='ob'?(G.ob||[]).find(q=>q.id===x.ob):null, k=o?famObKey(o):x.src==='staff'?x.key:null; if(!k)continue; const v={leg:5,sym:2.5,fav:1}[x.tier]||0; if(v>(fig[k]||0))fig[k]=v; } }catch(e){}
  for(const o of G.ob||[]){ const k=famObKey(o); if(!k||M.has(k)||!famSurOk(o.name)||!Number.isFinite(o.age)||!Number.isFinite(o.retY))continue; if(typeof o.fid==='number'&&G.players[o.fid])continue;
    M.set(k,{k,n:o.name,age:o.age+(Y-o.retY),act:false,w:famW(o.war,o.seasons,o.awards,o.hof,fig[k])}); }
  for(const id of Object.keys(G.arch||{})){ const k='pl:'+id; if(M.has(k)||G.players[id])continue; const a=G.arch[id]; if(!a||a.foreign||!famSurOk(a.name)||!Number.isFinite(a.age))continue;
    const ys=new Set((a.rows||[]).map(r=>r.y)).size, war=(a.rows||[]).reduce((s,r)=>s+(r.war||0),0); M.set(k,{k,n:a.name,age:a.age+(Y-(a.y??Y)),act:false,w:famW(war,ys,(a.aw||[]).length,false,fig[k])}); }
  for(const p of Object.values(G.players)){ if(!p||p.prospect||p.fdPool||p.foreign||p.team==null||!famSurOk(p.name))continue; const k='pl:'+p.id; if(M.has(k))continue;
    let o=50; try{ o=ovr(p); }catch(e){} M.set(k,{k,n:p.name,age:p.age,act:true,w:.3+Math.max(0,o-48)/5}); }
  return [...M.values()].filter(c=>c.w>0); }
let _famGn=null;
function famRename(sur,rel,sib){ const U=nameUsedAll(), giv=rel.slice(1); if(!_famGn)_famGn=GN_ALL.slice(); const S=sib?_famGn.filter(g=>g[0]===giv[0]&&g!==giv):[];
  for(let i=0;i<60;i++){ const g=pick(S.length&&i<20?S:_famGn), m=sur+g; if(g===giv||BLOCK.has(m)||nameBad(m)||U.has(m))continue; U.add(m); return m; } return null; }
/* one pass: pool = [{o,isE,age,ren}] (o: amateur entry or prospect; ren: may be renamed) */
function famPass(Y,pool,tag){ pool=pool.filter(x=>x.o&&!x.o.fam&&!x.o.father&&famSurOk(x.isE?x.o.n:x.o.name)); if(!pool.length)return 0;
  const C=famCands(Y); if(!C.length)return 0; const kidN=new Map(); for(const [k,L] of famKidsIdx())kidN.set(k,L.length);
  return withRng(rngHash('fam1204',tag,Y,pool.length,C.length),()=>{ let made=0; const u=R(), N=2+(u<.45?1:0)+(u<.12?1:0);
    for(let i=0;i<N;i++){ const x=R(), rel=x<.6?'father':x<.8?'uncle':'brother', [g0,g1]=FAM_GAP[rel], cap=rel==='brother'?1:2;
      for(let t=0;t<8;t++){ const L=C.filter(c=>c.act===(rel==='brother')&&(kidN.get(c.k)||0)<cap); if(!L.length)break;
        let s=R()*L.reduce((a,c)=>a+c.w,0), c=L[L.length-1]; for(const q of L){ s-=q.w; if(s<=0){ c=q; break; } }
        const fit=pool.filter(y=>!y.o.fam&&c.age-y.age>=g0&&c.age-y.age<=g1), nm=y=>y.isE?y.o.n:y.o.name;
        const same=fit.filter(y=>nm(y)[0]===c.n[0]&&nm(y)!==c.n&&nm(y).slice(1)!==c.n.slice(1)); let y=same.length?pick(same):null;
        if(!y){ const R0=fit.filter(y=>y.ren); if(!R0.length)continue; y=pick(R0); const n=famRename(c.n[0],c.n,rel==='brother'&&R()<.5); if(!n)continue; y.o.n=n; }
        y.o.fam={k:c.k,rel}; kidN.set(c.k,(kidN.get(c.k)||0)+1); G.famN=(G.famN||0)+1; made++; break; } }
    return made; }); }
const famEAge=(e,Y)=>(e.c?22:18)-(e.gy-Y);
/* first pass for a career: classes already in school (and the current draft class when called on a played day). New entrants (newIds) may be renamed */
function famBoot(Y,newIds,withCls){ G.famY=Y; const L=Object.values((G.amU&&G.amU.L)||{}), nw=new Set((newIds||[]).map(String)); let n=0;
  const cls=withCls?(G.draftClass||[]).map(id=>G.players[id]).filter(p=>p&&p.prospect&&p.team==null&&!p.draft):[];
  for(let d=0;d<=3;d++){ const pool=L.filter(e=>e&&(e.c?e.gy===Y+3-d:e.gy===Y+2-d)).map(e=>({o:e,isE:true,age:famEAge(e,Y),ren:nw.has(String(e.id))}));
    for(const p of cls)if((p.college?3:2)===d)pool.push({o:p,isE:false,age:p.age,ren:false});
    n+=famPass(Y,pool,'boot'+d); }
  return n; }
/* Jan 1 (amYearStart): ties among this year's entrants */
function famYear(Y,newIds){ if(!famOn()||!amOn())return 0; if(G.famY!=null&&G.famY>=Y)return 0; if(G.famY==null)return famBoot(Y,newIds,false); G.famY=Y;
  const U=(G.amU&&G.amU.L)||{}, pool=[]; for(const id of newIds||[]){ const e=U[id]; if(e)pool.push({o:e,isE:true,age:famEAge(e,Y),ren:true}); }
  return famPass(Y,pool,'y'); }
/* first played day of a new career */
function famDaily(){ if(G.famY!=null||!famOn()||!amOn()||!G.amU||G.amU.yr==null)return; famBoot(G.year,null,true); }
/* ----- moments ----- */
function famDrafted(p,tid){ if(!famOn())return; const f=famOf(p); if(!f)return; const W=famWho(f.k); if(!W)return; const kid=FAM_REL[f.rel][0], aff=famClubs(p).find(c=>c.tid===tid);
  if(aff){ p.mor=clamp((p.mor??62)+FAM_MOR,0,100); story(p,`${FAM_REL[f.rel][1]} ${W.n}와(과) 인연 있는 ${tname(tid)}에 지명`,'draft'); }
  const t=`${famLegend(f.k,W)?'전설 ':''}${W.n}의 ${kid} ${p.name}, ${tshort(tid)} 지명`;
  if(tid===G.user&&!G.unemp){ if(f.old)return; /* 33_ob sonDrafted already wrote our pick */
    news('드래프트',t,`${W.r} ${W.n}의 ${kid} ${p.name}(${posLabel(p)})이(가) ${dpkTxt(p.draft)}로 ${tname(tid)}에 지명됐습니다.${aff?` ${W.n}와(과) 인연이 깊은 구단이라 선수도 반깁니다.`:''}`,aff?2:1,{fanW:1,ref:p.id}); }
  else wire('드래프트',t,{tid,ref:p.id}); }
function famDebut(p){ if(!famOn()||!p||(!p.fam&&!p.father))return; const f=famOf(p); if(!f)return; const W=famWho(f.k); if(!W)return; const kid=FAM_REL[f.rel][0];
  const t=`${famLegend(f.k,W)?'전설 ':''}${W.n}의 ${kid} ${p.name}, 1군 데뷔`;
  if(p.team===G.user&&!G.unemp)news('선수',t,`${W.n}의 ${kid} ${p.name}이(가) ${tname(p.team)} 유니폼을 입고 처음 1군 경기에 나섰습니다.`,1,{fanW:1,ref:p.id}); else wire('기록',t,{tid:p.team,ref:p.id}); }
