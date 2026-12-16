/* ===== Club figures (owner 12-03, FM club profile): three tiers of famous people per club =====
 Tiers, FM's Korean words and order: leg 전설적인 선수 (top; managers too) · sym 상징적인 인물 · fav 좋아하는 인물.
 Sources, read-only and computed on the fly (nothing stored, no migration):
 - starting lore (CLUB_LORE_FIGS via clubLoreFigs): fixed tiers, only in careers that took the lore;
 - retired players (G.ob) by their spell at the club: seasons, WAR, titles (ring members), awards, postseason series MVPs,
   retired number, hall of fame, fame;
 - managers and coaches from the permanent person ledger (G.plog): seasons in charge and titles.
 Speaking club legends (22d clubLegends) come from tiers leg and sym. Pure functions: no main RNG, no hashes needed. */
const FIG_TIERS=[['leg','전설적인 선수'],['sym','상징적인 인물'],['fav','좋아하는 인물'],['dis','싫어하는 인물']], FIG_RANK={leg:0,sym:1,fav:2,dis:3}, FIG_CAP={leg:9,sym:14,fav:6,dis:6};
/* ===== 싫어하는 인물 (owner 12-03, FM's 4th column): same rules for every club, from stored records only =====
 - left by FA for a named rival (G.plog move 'FA' + G.rivalries label): 4, severe; left by FA after 5+ seasons as a core player (ovr 68+): 3
 - left by trade after asking for one (p.treqN): 3
 - practice boycott while at the club (G.discL unpaid): 3, severe; club fines (G.discL fine): 1 each, at most 2
 - manager fired (club chronicle '감독 경질'): 2, +1 when the club finished in the bottom three that season or the one before (fan anger)
 Coming back to the club later forgives 2. Events older than DIS_FADE years drop unless severe. Score >= DIS_MIN lists the person.
 A severe case (rival FA, boycott, or score >= 4) outranks a legend tier for that club; otherwise the legend tier wins. Pure, no RNG, nothing stored. */
const DIS_MIN=3, DIS_FADE=12;
function figHistAt(p,tid){ const Y=[...new Set((p&&p.hist||[]).filter(h=>h&&h.lvl==='1군'&&h.t===tid&&!h.y2).map(h=>h.y))].sort((a,b)=>a-b); return Y; }
function figPl(id){ const p=G.players&&G.players[id]; if(p)return {p,src:'pl'}; const a=G.arch&&G.arch[id]; if(a){ let q=null; try{ q=archP(a); }catch(e){} return {p:q||a,src:'arch'}; } return {p:null,src:'gone'}; }
function figBottom(tid,y){ for(const yy of [y,y-1]){ const h=(G.history||[]).find(h=>h&&h.y===yy&&Array.isArray(h.order)); if(h){ const i=h.order.findIndex(o=>o&&o.tid===tid); if(i>=0&&i>=h.order.length-3)return true; } } return false; }
/* mvFrom (perf 12-10, from figCache): Map tid -> person keys (ledger order) with a move away from tid; other keys add nothing below */
function figMvFrom(L){ const M=new Map(); for(const key in L){ if(!key.startsWith('pl:'))continue; for(const e of L[key]||[])if(e&&e.k==='move'&&e.f!=null){ let A=M.get(e.f); if(!A)M.set(e.f,A=[]); if(A[A.length-1]!==key)A.push(key); } } return M; }
function clubDisliked(tid,mvFrom){ const out={}, T=tshort(tid), age=y=>G.year-(y??G.year);
  const add=(key,ev)=>{ if(age(ev.y)>DIS_FADE&&!ev.sev)return; const x=out[key]=out[key]||{key,ev:[],s:0,sev:false,y:ev.y}; x.ev.push(ev); x.s+=ev.v; x.sev=x.sev||!!ev.sev; x.y=Math.max(x.y,ev.y); };
  const L=G.plog&&G.plog.p||{}, RV=(G.rivalries&&G.rivalries.pairs)||{};
  let fa=null; const faMv=()=>{ if(fa)return fa; fa=new Map(); for(const m of G.moves||[])if(m&&m.t==='FA'&&m.from===tid){ const k=m.pid+'|'+m.y; if(!fa.has(k))fa.set(k,m); } return fa; }; /* perf 12-04: first FA move per player-year, built once instead of a scan of every move per FA departure */
  for(const key of mvFrom?(mvFrom.get(tid)||[]):Object.keys(L)){ if(!key.startsWith('pl:'))continue; const id=+key.slice(3), E=L[key]||[]; let back=false;
    let fp; const pOf=()=>fp||(fp=figPl(id)); /* perf 12-10: the player (archP for retired ones) is built only for FA/trade departures, once per person */
    E.forEach((e,i)=>{ if(!e||e.k!=='move'||e.f!==tid||e.t==null||e.t===tid)return; if(E.slice(i+1).some(q=>q&&q.k==='move'&&q.t===tid))back=true;
      if(e.why!=='FA'&&e.why!=='트레이드')return; const {p}=pOf(), ys=figHistAt(p,tid).filter(y=>y<=e.y).length;
      if(e.why==='FA'){ const rv=RV[rivalPair(tid,e.t)]; if(rv&&rv.label)add(key,{v:4,sev:true,y:e.y,t:`라이벌 ${tshort(e.t)}(으)로 FA 이적`});
        else { const m=faMv().get(id+'|'+e.y); const o=m?m.o:(p&&typeof ovr==='function'&&p.r?ovr(p):0); if(ys>=5&&o>=68)add(key,{v:3,y:e.y,t:`${ys}시즌 뛴 뒤 ${tshort(e.t)}(으)로 FA 이적`}); } }
      else if(e.why==='트레이드'&&p&&(p.treqN||0)>0)add(key,{v:3,y:e.y,t:'트레이드를 요구해 떠남'}); });
    if(back&&out[key])out[key].s-=2; }
  const fn={};
  for(const r of G.discL||[]){ if(!r||r.tid!==tid)continue; const key='pl:'+r.pid; if(r.unpaid)add(key,{v:3,sev:true,y:r.y,t:'훈련 거부'}); else if(r.fine&&(fn[key]=(fn[key]||0)+1)<=2)add(key,{v:1,y:r.y,t:'구단 징계'}); }
  for(const c of (G.clubHist&&G.clubHist[tid])||[]){ if(!c||!/ 감독 경질/.test(c.t||''))continue; const name=String(c.t).split(' 감독 경질')[0].trim(); if(!name)continue; const bad=figBottom(tid,c.y);
    add('mgrname:'+name,{v:bad?3:2,y:c.y,t:bad?'성적 부진 속 경질':'경질',name}); }
  const rows=[];
  for(const key in out){ const x=out[key]; if(x.s<DIS_MIN)continue; let name=null, role='선수', pos='', src='gone', pid=null, years='';
    if(key.startsWith('pl:')){ pid=+key.slice(3); const f=figPl(pid); src=f.src; name=(G.plog&&G.plog.n&&G.plog.n[key])||(f.p&&f.p.name)||null; const Y=figHistAt(f.p,tid); pos=f.p?(f.p.pos&&typeof posLabel==='function'&&f.p.r?posLabel(f.p):(f.p.pos||'')):''; if(Y.length)years=`${T} ${Y[0]===Y[Y.length-1]?Y[0]:Y[0]+'–'+Y[Y.length-1]}`;
      const ob=(G.ob||[]).find(o=>o.fid===pid); if(ob&&src!=='pl'){ src='ob'; x.ob=ob.id; if(!name)name=ob.name; if(!pos)pos=ob.pos||''; } }
    else { name=x.ev[0].name; role='감독'; pos='감독'; years=`${T} 감독 · ${x.y}년 경질`; }
    if(!name)continue;
    rows.push({id:'dis:'+key,src,key,pid,ob:x.ob,name,role,pos,tier:'dis',years:years||`${x.y}년`,sum:[...new Set(x.ev.map(e=>e.t))].join(' · '),no:null,retNo:false,hof:false,ys:null,war:null,retY:null,score:x.s,sev:x.sev||x.s>=4,y:x.y}); }
  return rows; }
const figTierL=k=>(FIG_TIERS.find(t=>t[0]===k)||[,''])[1];
/* titles won at the club while on the roster (ring members kept at the title) */
function figTitles(fid,tid){ let n=0; if(fid==null)return 0; for(const r of Object.values(G.champEvents||{}))if(r&&r.tid===tid&&Array.isArray(r.ringMembers)&&r.ringMembers.includes(fid))n++; return n; }
/* postseason big moments for the club: series MVP (KS counts 2), KS game MVP 0.5 */
function figMoments(fid,tid){ let n=0; if(fid==null)return 0; for(const Y of Object.values(G.psMvp||{})){ if(!Y)continue; for(const [rd,s] of Object.entries(Y.s||{}))if(s&&s.id===fid&&s.t===tid)n+=rd==='ks'?2:1; for(const r of Array.isArray(Y.g)?Y.g:[])if(Array.isArray(r)&&r[0]==='ks'&&r[2]===fid&&r[3]===tid)n+=.5; } return n; }
function figAw(fid){ const p=G.players&&G.players[fid]; if(p&&Array.isArray(p.aw))return p.aw; const a=G.arch&&G.arch[fid]; if(a&&Array.isArray(a.aw))return a.aw; const r=(G.legends||[]).find(r=>(r.pid??r.id)===fid); return r&&Array.isArray(r.aw)?r.aw:[]; }
/* one retired player's standing at one club; null when not a figure there */
function figObTier(o,tid,rn){ const c=o.tys?o.tys[tid]:(o.team===tid?{ys:o.ys,war:o.mineWar??o.war}:null); if(!c||!(c.ys>0))return null;
  const ys=c.ys, war=+c.war||0, row=(rn||[]).find(r=>(r.ob!=null&&r.ob===o.id)||(r.pid!=null&&r.pid===o.fid)), share=Math.min(1,ys/Math.max(1,o.seasons||ys));
  const ac=typeof hofAwardCounts==='function'?hofAwardCounts(figAw(o.fid)):{mvp:0,gg:0}, ti=figTitles(o.fid,tid), big=figMoments(o.fid,tid), fame=+o.fame||0;
  const S=war+ys*1.5+(row?25:0)+(o.hof?12:0)+ti*5+(ac.mvp*8+ac.gg*2)*share+big*6+Math.max(0,fame-60)*.3*share;
  const tier=(S>=95&&ys>=8)||(row&&o.hof&&ys>=10)?'leg':(ys>=6&&war>=15)||row||(o.hof&&ys>=8)?'sym':ys>=2&&(big>=1||(ti>=1&&ys>=3)||(fame>=70&&ys>=3)||S>=30)?'fav':null;
  return tier?{tier,S:+S.toFixed(1),ys,war:+war.toFixed(1),row,ti,big}:null; }
/* staff spells from the person ledger: {key:{n,tid:{mgr:{ys,ti,y0,y1},coach:{...}}}} */
// Only spells, the current seats and season results affect staff figures.
// The daily legend pass reads the same careers again even on days when
// nobody changes jobs. Keep one snapshot keyed by the ledger and compare
// every relevant field, including in-place edits to a past season.
const FIG_STAFF=new WeakMap();
function figStaffMemo(people,history){
  const prior=FIG_STAFF.get(people);
  const seasons=history.map(h=>[h.y,h.d,h.champ,h.order[0]?.tid]);
  if(prior&&seasons.length===prior.seasons.length&&
    seasons.every((row,i)=>row.every((v,j)=>v===prior.seasons[i][j])))return prior.staff;
  const staff=new WeakMap();
  FIG_STAFF.set(people,{seasons,staff});
  return staff;
}
function figStaffSame(prev,key,name,events,seats){
  if(!prev||prev.key!==key||prev.name!==name||prev.seats.length!==seats.length||
    prev.facts.length!==events.length*4)return false;
  for(let i=0;i<seats.length;i++)if(prev.seats[i]!==seats[i])return false;
  for(let i=0,j=0;i<events.length;i++){
    const e=events[i], f=prev.facts;
    if(e?.k!==f[j++]||e?.role!==f[j++]||e?.tid!==f[j++]||e?.d!==f[j++])return false;
  }
  return true;
}
function figStaffIdx(reuse=false){
  const L=G.plog;
  if(!L||!L.p)return {};
  const H=(G.history||[]).filter(h=>h&&h.order&&Number.isFinite(h.d)), out={};
  const memo=reuse?figStaffMemo(L.p,H):null;
  const HD=H.map((h,i)=>[h.d-30,i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]), lo=v=>{ let a=0,b=HD.length; while(a<b){ const m=(a+b)>>1; if(HD[m][0]<v)a=m+1; else b=m; } return a; };
  const inRange=(a,b)=>{ a=Number(a); b=Number(b); if(Number.isNaN(a)||Number.isNaN(b))return []; const I=[]; for(let k=lo(a);k<HD.length&&HD[k][0]<=b;k++)I.push(HD[k][1]); return I.sort((x,y)=>x-y).map(i=>H[i]); }; /* perf 12-04: same seasons as H.filter(h=>h.d-30>=a&&h.d-30<=b), in H order */
  const seats={}; for(const s in L.seat||{}){ const x=L.seat[s]; if(x&&x.key)(seats[x.key]=seats[x.key]||[]).push(s); }
  const keys=new Set([...Object.keys(L.p),...Object.keys(seats)]);
  for(const key of keys){
    if(String(key).startsWith('me:'))continue;
    const events=L.p[key]||[], current=seats[key]||[], name=L.n?.[key]||null;
    const prev=memo?.get(events);
    if(figStaffSame(prev,key,name,events,current)){
      out[key]=prev.result;
      continue;
    }
    const E=events.filter(e=>e&&(e.k==='start'||e.k==='end')&&e.role&&e.role!=='단장'), iv=[], open={};
    if(!E.length&&!current.length)continue;
    const grp=r=>r==='감독'?'mgr':'coach';
    for(const e of E){ const g=grp(e.role)+':'+e.tid; if(e.k==='start')open[g]=e.d; else { iv.push({g,a:open[g]??-Infinity,b:e.d}); delete open[g]; } }
    for(const g in open)iv.push({g,a:open[g],b:Infinity});
    for(const s of current){ const tid=+s.split(':')[0], g=(s.split(':')[1]==='mgr'?'mgr':s.split(':')[1]==='c'?'coach':null); if(!g)continue; const k=g+':'+tid; if(!iv.some(x=>x.g===k&&x.b===Infinity))iv.push({g:k,a:-Infinity,b:Infinity}); }
    for(const x of iv){ const [g,t]=x.g.split(':'), tid=+t; const Y=inRange(x.a,x.b); if(!Y.length)continue;
      const P=out[key]=out[key]||{n:name}; const T=(P[tid]=P[tid]||{}), R=T[g]=T[g]||{ys:0,ti:0,pn:0,y0:null,y1:null,now:false,ys_:{}};
      for(const h of Y){ if(R.ys_[h.y])continue; R.ys_[h.y]=1; R.ys++; if(h.champ===tid)R.ti++; if(seasonFirst(h,tid))R.pn++; /* stage 6: league firsts */ R.y0=R.y0==null?h.y:Math.min(R.y0,h.y); R.y1=R.y1==null?h.y:Math.max(R.y1,h.y); }
      if(x.b===Infinity)R.now=true;
    }
    if(memo&&L.p[key]){
      if(out[key]){
        const facts=[];
        for(const e of events)facts.push(e?.k,e?.role,e?.tid,e?.d);
        memo.set(events,{key,name,seats:current,facts,result:out[key]});
      }else if(prev)memo.delete(events);
    }
  }
  return out;
}
function figStaffTier(R,g){ if(!R)return null; if(g==='mgr'){ const S=R.ys*4+R.ti*14+R.pn*4; const tier=R.ti>=3||(R.ti>=2&&R.ys>=6)?'leg':(R.ti>=1&&R.ys>=3)||R.ys>=8||R.ti>=2?'sym':R.ti>=1||R.ys>=5?'fav':null; return tier?{tier,S}:null; }
  const S=R.ys*2+R.ti*3; const tier=R.ys>=14?'sym':R.ys>=8?'fav':null; return tier?{tier,S}:null; }
let _figC=null;
function figCache(){ const key=[G.day,G.rosterSet?.heritage?.people.length||0,(G.ob||[]).length,(G.legends||[]).length,G.plog&&G.plog.p?Object.keys(G.plog.p).length:0,(G.history||[]).length,(G.retNos||[]).length,(G.discL||[]).length,G.chronN||0].join(':');
  if(!_figC||_figC.g!==G||_figC.k!==key)_figC={g:G,k:key,m:{},staff:null,mvFrom:null}; return _figC; }
/* all figures of a club, grouped order (tier, then score), capped per tier. Read-only: never creates state. */
function clubFigures(tid){ if(tid==null||typeof G==='undefined'||!G||!team(tid))return []; const C=figCache(); if(C.m[tid])return C.m[tid];
  const L=[], T=tshort(tid);
  let lore=[]; try{ lore=typeof clubLoreFigs==='function'?clubLoreFigs(tid):[]; }catch(e){}
  lore.forEach((p,i)=>{ const ry=(String(p.career||'').match(/(\d{4})년 은퇴/)||[])[1], ends=[...String(p.career||'').matchAll(/(\d{4})(?:–(\d{4}))?/g)].map(m=>+(m[2]||m[1]));
    L.push({id:p.id,src:'lore',name:p.name,role:p.role||'선수',pos:p.pos||'',tier:p.tier,years:p.career||'',sum:p.summary||'',no:p.no??null,retNo:!!p.retiredNo,hof:false,ys:null,war:null,
      retY:ry?+ry:(ends.length?Math.max(...ends):null),score:({leg:100,sym:60,fav:30}[p.tier]||0)+(p.retiredNo?5:0)-i*.01}); });
  const rn=typeof retNosOf==='function'?retNosOf(tid):[], byKey={};
  const rosterHistory=rsHasHeritage(G,tid);
  for(const o of G.ob||[]){ if(rosterHistory&&/^obs\d+_[01]$/.test(o.fid))continue;
    let f=null; try{ f=figObTier(o,tid,rn); }catch(e){} if(!f)continue;
    const age=Number.isFinite(o.age)&&Number.isFinite(o.retY)?o.age+(G.year-o.retY):null;
    const x={id:o.id,src:'ob',ob:o.id,name:o.name,role:'선수',pos:o.pos||'',tier:f.tier,years:`${T} ${f.ys}시즌${o.retY!=null?` · ${o.retY}년 은퇴`:''}`,sum:'',no:f.row?f.row.no:(Number.isInteger(o.no)?o.no:null),
      retNo:!!f.row,hof:!!o.hof,ys:f.ys,war:f.war,ti:f.ti,big:f.big,retY:o.retY??null,age,score:f.S};
    x.sum=[f.ti?`우승 ${f.ti}회`:'',f.big?'가을 무대의 해결사':'',x.war!=null?`${T} WAR ${x.war}`:''].filter(Boolean).join(' · ');
    L.push(x); byKey[typeof o.fid==='number'?'pl:'+o.fid:'ob:'+o.id]=x; }
  if(!C.staff){ try{ C.staff=figStaffIdx(true); }catch(e){ C.staff={}; } }
  for(const key in C.staff){ const P=C.staff[key], Q=P[tid]; if(!Q||!P.n)continue;
    for(const g of ['mgr','coach']){ const R=Q[g], f=figStaffTier(R,g); if(!f)continue; const role=g==='mgr'?'감독':'코치', yrs=`${T} ${role} ${R.y0===R.y1?R.y0:R.y0+'–'+(R.now?'':R.y1)}`;
      const sum=[`${R.ys}시즌`,R.ti?`우승 ${R.ti}회`:'',R.pn&&!R.ti?`정규시즌 1위 ${R.pn}회`:''].filter(Boolean).join(' · ');
      const ob=byKey[key]; if(ob){ ob.role='선수·'+role; ob.years+=` · ${yrs}`; ob.sum=[ob.sum,`${role} ${sum}`].filter(Boolean).join(' · '); if(FIG_RANK[f.tier]<FIG_RANK[ob.tier])ob.tier=f.tier; ob.score+=f.S; continue; }
      L.push({id:'fig:'+key+':'+g,src:'staff',key,name:P.n,role,pos:role,tier:f.tier,years:yrs,sum,no:null,retNo:false,hof:false,ys:R.ys,war:null,ti:R.ti,retY:R.now?null:R.y1,score:f.S,now:R.now}); } }
  /* 싫어하는 인물: a severe case replaces a liked tier of the same person; a mild one yields to it */
  let D=[]; try{ if(!C.mvFrom)C.mvFrom=figMvFrom(G.plog&&G.plog.p||{}); D=clubDisliked(tid,C.mvFrom); }catch(e){}
  const obId=new Map(); for(const o of G.ob||[]){ const A=obId.get(o.id); if(A)A.push(o); else obId.set(o.id,[o]); } /* perf 12-10: retired players by id (was a scan of G.ob per row and per disliked person) */
  for(const d of D){ const k=d.key; const i=L.findIndex(x=>x.src==='ob'&&(obId.get(x.ob)||[]).some(o=>'pl:'+o.fid===k)||(x.src==='staff'&&x.key===k));
    if(i>=0){ if(!d.sev)continue; L.splice(i,1); } L.push(d); }
  /* where they are now */
  let seat={}; try{ const S=typeof plSeats==='function'?plSeats():{}; for(const s in S){ const x=S[s]; if(x&&x.key&&!String(x.key).startsWith('me:'))seat[x.key]=`${tshort(+s.split(':')[0])} ${plRoleL(s)}`; } }catch(e){}
  for(const x of L){ if(x.src==='ob'){ const o=(obId.get(x.ob)||[])[0]; let w=null; try{ w=o&&typeof obWhere==='function'?obWhere(o):null; }catch(e){} if(w&&['mgr','gm','coach','scout','front'].includes(w.k))x.busy=w.t; else if(w&&w.t)x.now=w.t; }
    else if(x.src==='staff'){ x.busy=seat[x.key]||null; x.now=null; }
    else if(x.src==='pl'){ const p=G.players[x.pid]; x.now=p&&p.team!=null?tshort(p.team)+' 소속':null; } }
  L.sort((a,b)=>FIG_RANK[a.tier]-FIG_RANK[b.tier]||b.score-a.score||String(a.id).localeCompare(String(b.id)));
  const n={leg:0,sym:0,fav:0,dis:0}, out=L.filter(x=>++n[x.tier]<=FIG_CAP[x.tier]);
  return (C.m[tid]=out); }
/* grouped: [[key,label,rows]] */
function clubFigGroups(tid){ const L=clubFigures(tid); return FIG_TIERS.map(([k,l])=>[k,l,L.filter(x=>x.tier===k)]); }
